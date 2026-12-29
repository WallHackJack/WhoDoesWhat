local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- Blasted Lands page (the main window's Blasted Lands tab, Classic Era and
-- Forever): what to farm or buy for the buffs you want.
--
-- You can carry one of each buff's item, so a raid's worth is one used at the
-- turn-in (the prepop) plus up to five in the bags. A row for each: the
-- prepop's dropdown, then a checkbox per buff, with the reagents it is handed
-- in for and what they cost. Under them, everything picked added up,
-- against what your bags hold. A buff picked both ways is turned in twice and
-- counts twice.
--
-- Picks are per character. Auto keeps them on your role's
-- (BlastedLandsByRole, Data.lua) until you change one yourself. Prices are the
-- consume ledger's (GetItemPrice); an item without one is named, never
-- counted as free.

local MARGIN = 12
local ROW_H = 34
local ICON = 24
local TOTAL_ICON = 34
local REAGENT_X = 390      -- the reagents column
local REAGENT_STEP = 74    -- an icon, its "x10" and a gap
local TOTAL_STEP = 112     -- an icon, its "20/20", a tick and a gap
local DIM = 0.4            -- a row that isn't picked

local GREY = { 0.62, 0.62, 0.62 }
local RED = { 1, 0.32, 0.28 }
local GREEN = { 0.30, 0.85, 0.35 }
local WHITE = { 1, 1, 1 }
local TICK = " |TInterface\\RaidFrame\\ReadyCheck-Ready:16:16|t"
local GOLD = { 1, 0.82, 0 }
local NONE = "none"

local page -- the built page, once the tab has been opened

local itemIcon = (C_Item and C_Item.GetItemIconByID) or GetItemIcon

local function Money(copper)
    return GetMoneyString(math.floor(copper), true)
end

local function BuffByKey(key)
    for _, buff in ipairs(WhoDoesWhat.BlastedLandsBuffs) do
        if buff.key == key then return buff end
    end
end

-- ---------------------------------------------------------------------------
-- Picks
-- ---------------------------------------------------------------------------

-- Your role for Auto: the one set or detected, else (or for a custom role)
-- the class's nearest. Returns the picks and the name to show for them.
local function AutoRole()
    local roles = WhoDoesWhat.BlastedLandsByRole
    local roleId = WhoDoesWhat:GetAssignedRole(WhoDoesWhat:PlayerKey())
    local _, role
    if roleId then _, role = WhoDoesWhat:FindRoleById(roleId) end
    if role then
        local id = role.allSubRoles and role.allSubRoles[1] or role.id
        if roles[id] then return roles[id], role.name end
    end
    local _, token = UnitClass("player")
    local class = WhoDoesWhat.Assign.GetClassInfoByToken(token)
    local byGroupRole = class and WhoDoesWhat.BlastedLandsFallback[class.name]
    if not byGroupRole then return nil end
    local id = role and byGroupRole[role.wowRole or ""] or byGroupRole.dps
    return roles[id], role and role.name or class.label
end

-- What is picked: the prepop's key (or "none"), and { [key] = true } for the
-- ones carried.
local function Picks()
    local saved = WhoDoesWhat.db.char.blastedLands
    if not saved.auto then return saved.prepop, saved.carry end
    local best = AutoRole()
    local carry = {}
    for _, key in ipairs(best or {}) do carry[key] = true end
    return best and best[1] or NONE, carry
end

-- Change the picks by hand: Auto goes off, keeping what it had picked.
local function EditPicks(change)
    local saved = WhoDoesWhat.db.char.blastedLands
    local prepop, carry = Picks()
    saved.prepop, saved.carry, saved.auto = prepop, carry, false
    change(saved)
end

-- ---------------------------------------------------------------------------
-- Costs
-- ---------------------------------------------------------------------------

-- What `reagents` ({ item, count } each) cost: the copper of those with a
-- price, and the items without one.
local function CostOf(reagents)
    local copper, unpriced = 0, {}
    for _, reagent in ipairs(reagents) do
        local price = WhoDoesWhat:GetItemPrice(reagent[1])
        if price then
            copper = copper + price * reagent[2]
        else
            unpriced[#unpriced + 1] = reagent[1]
        end
    end
    return copper, unpriced
end

-- A cost as text: "No price" with nothing priced, "12g + ?" with only some.
local function SetCost(text, reagents)
    local copper, unpriced = CostOf(reagents)
    if #reagents > 0 and #unpriced == #reagents then
        text:SetText(L.BLASTED_NO_PRICE)
        text:SetTextColor(unpack(RED))
    else
        text:SetText(#unpriced > 0 and L.BLASTED_PART_PRICE:format(Money(copper)) or Money(copper))
        text:SetTextColor(unpack(GOLD))
    end
    return unpriced
end

-- Everything to bring, one entry per reagent.
local function TotalReagents(prepop, carry)
    local counts = {}
    local function Add(buff)
        for _, reagent in ipairs(buff.reagents) do
            counts[reagent[1]] = (counts[reagent[1]] or 0) + reagent[2]
        end
    end
    local first = BuffByKey(prepop)
    if first then Add(first) end
    for _, buff in ipairs(WhoDoesWhat.BlastedLandsBuffs) do
        if carry[buff.key] then Add(buff) end
    end
    local list = {}
    for _, id in ipairs(WhoDoesWhat.BlastedLandsReagents) do
        if counts[id] then list[#list + 1] = { id, counts[id] } end
    end
    return list
end

-- ---------------------------------------------------------------------------
-- Widgets
-- ---------------------------------------------------------------------------

local function NewText(parent, font, color)
    local text = parent:CreateFontString(nil, "OVERLAY", font)
    text:SetJustifyH("LEFT")
    text:SetWordWrap(false)
    if color then text:SetTextColor(unpack(color)) end
    return text
end

-- An item icon with "x3" beside it; hovering shows the item and, for a
-- reagent, its price each.
local function MakeIcon(parent, size, font)
    local b = CreateFrame("Frame", nil, parent)
    b:SetSize(size, size)
    b:EnableMouse(true)
    b.tex = b:CreateTexture(nil, "ARTWORK")
    b.tex:SetAllPoints()
    b.tex:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    b.count = NewText(b, font)
    b.count:SetPoint("LEFT", b, "RIGHT", 5, 0)
    b:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
        if GameTooltip.SetItemByID then
            GameTooltip:SetItemByID(self.itemId)
        else
            GameTooltip:SetHyperlink("item:" .. self.itemId)
        end
        if self.isReagent then
            local price = WhoDoesWhat:GetItemPrice(self.itemId)
            local c = price and GOLD or RED
            GameTooltip:AddLine(price and L.BLASTED_PRICE_EACH:format(Money(price))
                or L.BLASTED_NO_PRICE, c[1], c[2], c[3])
        end
        GameTooltip:Show()
    end)
    b:SetScript("OnLeave", function() GameTooltip:Hide() end)
    return b
end

local function SetIcon(b, id, count)
    b.itemId, b.isReagent = id, count ~= nil
    b.tex:SetTexture(itemIcon(id) or "Interface\\Icons\\INV_Misc_QuestionMark")
    b.count:SetText(count and ("x" .. count) or "")
    b:Show()
end

-- Lay `reagents` out over a run of icons, hiding the spare ones.
local function SetReagents(icons, reagents)
    for i, b in ipairs(icons) do
        local reagent = reagents[i]
        if reagent then SetIcon(b, reagent[1], reagent[2]) else b:Hide() end
    end
end

-- The total's icons: how many of each your bags hold out of what is needed,
-- never past it, green with a tick once there is enough.
local function SetTotals(icons, total)
    SetReagents(icons, total)
    for i, reagent in ipairs(total) do
        local needed = reagent[2]
        local held = math.min(GetItemCount(reagent[1]) or 0, needed)
        local enough = held >= needed
        local text = icons[i].count
        text:SetText(held .. "/" .. needed .. (enough and TICK or ""))
        text:SetTextColor(unpack(enough and GREEN or WHITE))
    end
end

-- A row at `y`: its stripe, three reagent icons and the cost on the right.
local function MakeRow(parent, y, index)
    local row = CreateFrame("Frame", nil, parent)
    row:SetHeight(ROW_H)
    row:SetPoint("TOPLEFT", MARGIN, -y)
    row:SetPoint("TOPRIGHT", -MARGIN, -y)
    local stripe = row:CreateTexture(nil, "BACKGROUND")
    stripe:SetAllPoints()
    local color = WhoDoesWhat.Theme.wellRows[index % 2 + 1]
    stripe:SetColorTexture(color[1], color[2], color[3], 0.6)
    -- What fades while the row isn't picked.
    row.detail = CreateFrame("Frame", nil, row)
    row.detail:SetAllPoints()
    row.icons = {}
    for i = 1, 3 do
        local b = MakeIcon(row.detail, ICON, "GameFontHighlight")
        b:SetPoint("LEFT", REAGENT_X + (i - 1) * REAGENT_STEP, 0)
        row.icons[i] = b
    end
    row.cost = NewText(row.detail, "GameFontHighlight")
    row.cost:SetPoint("RIGHT", -10, 0)
    return row
end

local function MakeHeading(parent, y, text)
    local heading = NewText(parent, "GameFontNormal", GOLD)
    heading:SetPoint("TOPLEFT", MARGIN, -y)
    heading:SetText(text)
    local rule = parent:CreateTexture(nil, "ARTWORK")
    rule:SetColorTexture(unpack(WhoDoesWhat.Theme.goldDivider))
    rule:SetHeight(1)
    rule:SetPoint("LEFT", heading, "RIGHT", 8, 0)
    rule:SetPoint("RIGHT", parent, "TOPRIGHT", -MARGIN, -(y + 6))
end

-- ---------------------------------------------------------------------------
-- Refresh
-- ---------------------------------------------------------------------------

local function ItemNames(ids)
    local names = {}
    for i, id in ipairs(ids) do names[i] = GetItemInfo(id) or ("item " .. id) end
    return table.concat(names, ", ")
end

local function Refresh()
    if not page then return end
    local saved = WhoDoesWhat.db.char.blastedLands
    local prepop, carry = Picks()

    page.auto:SetChecked(saved.auto)
    local _, roleName = AutoRole()
    page.auto.label:SetText(roleName and L.BLASTED_AUTO_FOR:format(roleName) or L.BLASTED_AUTO)

    page.prepopDD:Sync()
    local first = BuffByKey(prepop)
    page.prepopRow.detail:SetShown(first ~= nil)
    if first then
        SetReagents(page.prepopRow.icons, first.reagents)
        SetCost(page.prepopRow.cost, first.reagents)
    end

    for _, row in ipairs(page.rows) do
        local buff = row.buff
        local on = carry[buff.key] == true
        row.check:SetChecked(on)
        row.detail:SetAlpha(on and 1 or DIM)
        SetIcon(row.icon, buff.item)
        row.name:SetText(GetItemInfo(buff.item) or L[buff.statKey])
        SetReagents(row.icons, buff.reagents)
        SetCost(row.cost, buff.reagents)
    end

    local total = TotalReagents(prepop, carry)
    SetTotals(page.totalIcons, total)
    page.empty:SetShown(#total == 0)
    page.totalCost:SetShown(#total > 0)
    local unpriced = SetCost(page.totalCost, total)
    if #unpriced == 0 then
        page.priceNote:SetText("")
    elseif not TSM_API and not Auctionator then
        page.priceNote:SetText(L.BLASTED_NO_SOURCE)
    else
        page.priceNote:SetText(L.BLASTED_UNPRICED:format(ItemNames(unpriced)))
    end
end

-- Repaint if the page is up: your role or bags changed, or an item's name came in.
function WhoDoesWhat:RefreshBlastedLandsView()
    if page and page:IsVisible() then Refresh() end
end

-- ---------------------------------------------------------------------------
-- Build
-- ---------------------------------------------------------------------------

local function StatLabel(buff)
    return L.BLASTED_STAT:format(L[buff.statKey])
end

function WhoDoesWhat:BuildBlastedLandsPage(parent)
    local f = CreateFrame("Frame", nil, parent)
    f:SetAllPoints(parent)
    page = f

    local intro = NewText(f, "GameFontHighlightSmall", GREY)
    intro:SetWordWrap(true)
    intro:SetPoint("TOPLEFT", MARGIN, -10)
    intro:SetPoint("TOPRIGHT", -MARGIN, -10)
    intro:SetText(L.BLASTED_INTRO)

    f.auto = UI.CreateCheckbox(f, L.BLASTED_AUTO, L.BLASTED_AUTO, L.BLASTED_AUTO_TIP,
        function(self)
            if self:GetChecked() then
                WhoDoesWhat.db.char.blastedLands.auto = true
            else
                EditPicks(function() end)
            end
            Refresh()
        end)
    f.auto:SetPoint("TOPLEFT", MARGIN, -42)

    local y = 78
    MakeHeading(f, y, L.BLASTED_PREPOP)
    y = y + 20
    local row = MakeRow(f, y, 1)
    f.prepopRow = row
    f.prepopDD = UI.CreateDropdown(row, "WhoDoesWhatBlastedLandsPrepopDD", 260,
        function()
            local list = { { value = NONE, label = L.BLASTED_PREPOP_NONE } }
            for _, buff in ipairs(WhoDoesWhat.BlastedLandsBuffs) do
                list[#list + 1] = { value = buff.key,
                    label = Fill(L.BLASTED_PREPOP_CHOICE, {
                        name = GetItemInfo(buff.item) or L[buff.statKey],
                        stat = StatLabel(buff) }) }
            end
            return list
        end,
        function() return (Picks()) end,
        function(value)
            EditPicks(function(saved) saved.prepop = value end)
            Refresh()
        end)
    -- The template overhangs its visible box by about 15px.
    f.prepopDD:SetPoint("LEFT", -11, -2)
    y = y + ROW_H + 14

    MakeHeading(f, y, L.BLASTED_CARRY)
    y = y + 20
    f.rows = {}
    for i, buff in ipairs(WhoDoesWhat.BlastedLandsBuffs) do
        row = MakeRow(f, y, i)
        row.buff = buff
        UI.AddRowCheckbox(row, nil, StatLabel(buff), L.BLASTED_CARRY_TIP, function(self)
            local on = self:GetChecked() and true or nil
            EditPicks(function(saved) saved.carry[buff.key] = on end)
            Refresh()
        end)
        row.icon = MakeIcon(row.detail, ICON, "GameFontHighlight")
        row.icon:SetPoint("LEFT", 34, 0)
        -- It sits over the row, which is a click target for the checkbox.
        row.icon:SetScript("OnMouseUp", function() f.rows[i].check:Click() end)
        row.name = NewText(row.detail, "GameFontHighlight")
        row.name:SetPoint("LEFT", row.icon, "RIGHT", 8, 0)
        local stat = NewText(row.detail, "GameFontHighlightSmall", GREY)
        stat:SetPoint("LEFT", row.name, "RIGHT", 8, 0)
        stat:SetText(StatLabel(buff))
        f.rows[i] = row
        y = y + ROW_H
    end
    y = y + 14

    MakeHeading(f, y, L.BLASTED_TOTAL)
    y = y + 24
    f.totalIcons = {}
    for i = 1, #WhoDoesWhat.BlastedLandsReagents do
        local b = MakeIcon(f, TOTAL_ICON, "GameFontNormalLarge")
        b:SetPoint("TOPLEFT", MARGIN + 4 + (i - 1) * TOTAL_STEP, -y)
        f.totalIcons[i] = b
    end
    f.empty = NewText(f, "GameFontHighlight", GREY)
    f.empty:SetPoint("TOPLEFT", MARGIN + 4, -(y + 10))
    f.empty:SetText(L.BLASTED_NOTHING)
    f.totalCost = NewText(f, "GameFontNormalHuge")
    f.totalCost:SetPoint("RIGHT", f, "TOPRIGHT", -(MARGIN + 10), -(y + TOTAL_ICON / 2))
    y = y + TOTAL_ICON + 8
    f.priceNote = NewText(f, "GameFontHighlightSmall", RED)
    f.priceNote:SetWordWrap(true)
    f.priceNote:SetPoint("TOPLEFT", MARGIN + 4, -y)
    f.priceNote:SetPoint("TOPRIGHT", -MARGIN, -y)

    f:SetScript("OnShow", Refresh)
    -- Item names come in from the server a moment after first asked for.
    f:RegisterEvent("GET_ITEM_INFO_RECEIVED")
    f:RegisterEvent("BAG_UPDATE_DELAYED") -- the total's bag counts
    f:SetScript("OnEvent", function(self)
        if self.queued or not self:IsVisible() then return end
        self.queued = true
        C_Timer.After(0.2, function()
            self.queued = nil
            WhoDoesWhat:RefreshBlastedLandsView()
        end)
    end)
    WhoDoesWhat:LogUiBuilding("Building Blasted Lands content.")
    Refresh()
end
