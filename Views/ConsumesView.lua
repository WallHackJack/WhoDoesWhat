local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- Consumes page (the main window's Consumes tab): the consume ledger
-- (ConsumeLedger.lua) for one saved raid.
--
-- Along the top, the ledger's on/off switch, Import (ConsumesImportView.lua),
-- the raid picker and the two announce buttons. Under them, one card per fight: its name, kill or wipe and
-- cost on the left, and on the right what the raid used in it as rows of
-- item icons, dearest first, each with its count beneath ("x100"). Clicking a
-- card opens it to show each raider's share the same way, and what deaths
-- cost. The first card, open from the start, is the whole raid. Display only:
-- the numbers come from the ledger's own records.

local MARGIN = 12
local TOP_H = 40
local SCROLLBAR_W = UI.SCROLLBAR_W

local CARD_H = 64          -- a closed fight card
local CARD_GAP = 6
local INFO_W = 230         -- the card's left column: name, result, cost
local ICON = 40            -- a fight's item icons
local ICON_GAP = 8
local ICON_ROW_H = 58      -- from one row of them to the next, counts included
local SUB_H = 34           -- a raider's row inside an open card
local SUB_ICON = 28
local SUB_GAP = 6
local ICONS_RIGHT = 36     -- room kept clear to the right of the icons
local SUB_NAME_W = 150
local SUB_COST_W = 90

local NO_FACE = "Interface\\Icons\\INV_Misc_Bone_HumanSkull_01"

local GOLD = { 1, 0.82, 0 }
local GREY = { 0.62, 0.62, 0.62 }
local WHITE = { 1, 1, 1 }
local GREEN = { 0.30, 0.85, 0.35 }
local RED = { 1, 0.32, 0.28 }
local BLUE = { 0.45, 0.65, 1 }

local page -- the built page, once the tab has been opened
local Refresh_ -- Refresh, for the cards built before it is defined

local function Raids()
    return WhoDoesWhat:GetConsumeRaids()
end

-- The raid on show: the one picked, else the latest.
local function SelectedRaid()
    local raids = Raids()
    if page.raidIndex and raids[page.raidIndex] then return raids[page.raidIndex], page.raidIndex end
    return raids[#raids], #raids
end

-- Gold and silver only, to the nearest silver; coppers show just for what costs
-- too little for that.
local function Money(copper)
    copper = math.floor(copper or 0)
    local silver = math.floor(copper / 100 + 0.5) * 100
    return GetMoneyString(silver > 0 and silver or copper, true)
end

local itemIcon = (C_Item and C_Item.GetItemIconByID) or GetItemIcon
local function ItemIcon(id)
    return itemIcon(id) or "Interface\\Icons\\INV_Misc_QuestionMark"
end

-- The item's quality colour, for the ring round its icon.
local function QualityColor(id)
    local quality = C_Item and C_Item.GetItemQualityByID and C_Item.GetItemQualityByID(id)
    local c = quality and ITEM_QUALITY_COLORS and ITEM_QUALITY_COLORS[quality]
    if c then return c.r, c.g, c.b end
    return 0.4, 0.4, 0.4
end

local function ClassColor(who)
    local unit = WhoDoesWhat:UnitForPlayer(who)
    local class = unit and select(2, UnitClass(unit))
    local c = class and RAID_CLASS_COLORS and RAID_CLASS_COLORS[class]
    if c then return c.r, c.g, c.b end
    return 1, 1, 1
end

-- `uses` ({ [who] = { [item] = count } }) added up across raiders (or for
-- just `onlyWho`), dearest first: { id, count, copper }.
local function ItemTotals(raid, uses, onlyWho)
    local byItem = {}
    for who, items in pairs(uses or {}) do
        if not onlyWho or who == onlyWho then
            for id, count in pairs(items) do
                if not WhoDoesWhat.ConsumeIgnored[id] then byItem[id] = (byItem[id] or 0) + count end
            end
        end
    end
    local list = {}
    for id, count in pairs(byItem) do
        list[#list + 1] = { id = id, count = count, copper = count * (raid.prices[id] or 0) }
    end
    table.sort(list, function(a, b)
        if a.copper ~= b.copper then return a.copper > b.copper end
        if a.count ~= b.count then return a.count > b.count end
        return a.id < b.id
    end)
    return list
end

-- Each raider in `uses`, dearest first: { who, copper }.
local function RaiderTotals(raid, uses)
    local list = {}
    for who, items in pairs(uses or {}) do
        local copper
        for id, count in pairs(items) do
            if not WhoDoesWhat.ConsumeIgnored[id] then
                copper = (copper or 0) + count * (raid.prices[id] or 0)
            end
        end
        if copper then list[#list + 1] = { who = who, copper = copper } end
    end
    table.sort(list, function(a, b)
        if a.copper ~= b.copper then return a.copper > b.copper end
        return a.who < b.who
    end)
    return list
end

-- ---------------------------------------------------------------------------
-- Pools: every refresh hands frames out again from the top.
-- ---------------------------------------------------------------------------

local function NewPool(make)
    return { free = {}, used = {}, make = make }
end

local function Take(pool)
    local obj = table.remove(pool.free) or pool.make()
    pool.used[#pool.used + 1] = obj
    obj:ClearAllPoints()
    obj:Show()
    return obj
end

local function ReleaseAll(pool)
    for _, obj in ipairs(pool.used) do
        obj:Hide()
        pool.free[#pool.free + 1] = obj
    end
    wipe(pool.used)
end

-- An item icon with a quality ring and its count; hovering shows the item
-- and what it cost, a click goes through to the card under it.
local function MakeIcon()
    local b = CreateFrame("Button", nil, page.content)
    b.ring = b:CreateTexture(nil, "BACKGROUND")
    b.ring:SetPoint("TOPLEFT", -1, 1)
    b.ring:SetPoint("BOTTOMRIGHT", 1, -1)
    b.ring:SetColorTexture(1, 1, 1, 1)
    b.tex = b:CreateTexture(nil, "ARTWORK")
    b.tex:SetAllPoints()
    b.tex:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    b.count = b:CreateFontString(nil, "OVERLAY", "NumberFontNormal")
    b:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
        if GameTooltip.SetItemByID then
            GameTooltip:SetItemByID(self.itemId)
        else
            GameTooltip:SetHyperlink("item:" .. self.itemId)
        end
        GameTooltip:AddLine(" ")
        GameTooltip:AddLine(Fill(L.LEDGER_ICON_TIP, { count = self.n, cost = Money(self.copper) }),
            1, 1, 1)
        GameTooltip:Show()
    end)
    b:SetScript("OnLeave", function() GameTooltip:Hide() end)
    b:SetScript("OnClick", function(self)
        local card = self.card
        local click = card and card:GetScript("OnClick")
        if click then click(card) end
    end)
    return b
end

-- The mark beside a raider whose own numbers never reached us.
local function MakeWarning()
    local w = CreateFrame("Frame", nil, page.content)
    w:SetSize(16, 16)
    local tex = w:CreateTexture(nil, "ARTWORK")
    tex:SetAllPoints()
    tex:SetTexture(UI.WARNING_ICON)
    w:EnableMouse(true)
    w:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
        GameTooltip:SetText(L.LEDGER_PARTIAL_TITLE:format(WhoDoesWhat:DisplayName(self.who)))
        GameTooltip:AddLine(page.raid.fromLog and L.LEDGER_PARTIAL_LOG_TIP
            or L.LEDGER_PARTIAL_TIP, 1, 1, 1, true)
        GameTooltip:Show()
    end)
    w:SetScript("OnLeave", function() GameTooltip:Hide() end)
    return w
end

-- `big`: a fight's icon, with "x100" under it; otherwise a raider's, with
-- the count on its corner.
local function PlaceIcon(card, entry, x, y, big)
    local b = Take(page.icons)
    b:SetParent(card)
    b:SetFrameLevel(card:GetFrameLevel() + 2)
    b.card, b.itemId, b.n, b.copper = card, entry.id, entry.count, entry.copper
    local size = big and ICON or SUB_ICON
    b:SetSize(size, size)
    b:SetPoint("TOPLEFT", card, "TOPLEFT", x, -y)
    b.tex:SetTexture(ItemIcon(entry.id))
    b.ring:SetVertexColor(QualityColor(entry.id))
    b.count:ClearAllPoints()
    if big then
        b.count:SetFontObject("GameFontHighlightSmall")
        b.count:SetPoint("TOP", b, "BOTTOM", 0, -2)
        b.count:SetText("x" .. entry.count)
    else
        b.count:SetFontObject("NumberFontNormal")
        b.count:SetPoint("BOTTOMRIGHT", b, "BOTTOMRIGHT", 2, -1)
        b.count:SetText(entry.count > 1 and entry.count or "")
    end
end

local function Text(parent, font, color, x, y, text)
    local fs = Take(page.texts)
    fs:SetParent(parent)
    fs:SetFontObject(font)
    fs:SetTextColor(unpack(color or WHITE))
    fs:SetJustifyH("LEFT")
    fs:SetWordWrap(false)
    fs:SetWidth(0)
    fs:SetPoint("TOPLEFT", parent, "TOPLEFT", x, -y)
    fs:SetText(text)
    return fs
end

-- "+N more", standing in for the icons a capped list leaves out; hovering
-- names them, a click goes through to the card under it.
local function MakeMore()
    local b = CreateFrame("Button", nil, page.content)
    b.text = b:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    b.text:SetPoint("LEFT", 2, 0)
    b.text:SetTextColor(unpack(GREY))
    b:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
        GameTooltip:SetText(self.text:GetText())
        for i = self.from, #self.list do
            local entry = self.list[i]
            GameTooltip:AddDoubleLine(("|T%s:14|t %s x%d"):format(ItemIcon(entry.id),
                GetItemInfo(entry.id) or "?", entry.count), Money(entry.copper), 1, 1, 1, 1, 1, 1)
        end
        GameTooltip:Show()
    end)
    b:SetScript("OnLeave", function() GameTooltip:Hide() end)
    b:SetScript("OnClick", function(self)
        local click = self.card:GetScript("OnClick")
        if click then click(self.card) end
    end)
    return b
end

-- Icons from `x` to `right`, wrapping onto as many rows as they need, or onto
-- `maxRows` with the last two places given to "+N more". Returns the height the
-- rows after the first add.
local function IconRows(card, list, x, y, right, big, maxRows)
    local size, gap = big and ICON or SUB_ICON, big and ICON_GAP or SUB_GAP
    local step = size + gap
    local rowStep = big and ICON_ROW_H or step
    local perRow = math.max(1, math.floor((right - x + gap) / step))
    local rows, shown = math.max(1, math.ceil(#list / perRow)), #list
    if maxRows and rows > maxRows then
        rows, shown = maxRows, math.max(0, perRow * maxRows - 2)
    end
    local function Spot(i)
        return x + (i - 1) % perRow * step, y + math.floor((i - 1) / perRow) * rowStep
    end
    for i = 1, shown do
        local ix, iy = Spot(i)
        PlaceIcon(card, list[i], ix, iy, big)
    end
    if shown < #list then
        local more = Take(page.mores)
        more:SetParent(card)
        more:SetFrameLevel(card:GetFrameLevel() + 2)
        more.card, more.list, more.from = card, list, shown + 1
        more:SetSize(size * 2 + gap, size)
        local mx, my = Spot(shown + 1)
        more:SetPoint("TOPLEFT", card, "TOPLEFT", mx, -my)
        more.text:SetText(Fill(L.LEDGER_MORE_ITEMS, { count = #list - shown }))
    end
    return (rows - 1) * rowStep
end

local function MakeCard()
    local card = CreateFrame("Button", nil, page.content)
    card.bg = card:CreateTexture(nil, "BACKGROUND")
    card.bg:SetAllPoints()
    card.accent = card:CreateTexture(nil, "BORDER")
    card.accent:SetPoint("TOPLEFT")
    card.accent:SetPoint("BOTTOMLEFT")
    card.accent:SetWidth(3)
    card.hover = card:CreateTexture(nil, "HIGHLIGHT")
    card.hover:SetAllPoints()
    card.hover:SetColorTexture(1, 1, 1, 0.04)
    card.arrow = card:CreateTexture(nil, "OVERLAY")
    card.arrow:SetSize(12, 12)
    return card
end

-- The face beside pull `key`: a creature display id, or false for the skull. Each
-- pull keeps its own texture and is drawn once, since the client takes a moment
-- to draw one and a refresh would blank it again.
local function PlaceFace(card, key, display)
    local face = page.faces[key]
    if not face then
        face = page.content:CreateTexture(nil, "ARTWORK")
        face:SetSize(CARD_H, CARD_H)
        page.faces[key] = face
    end
    face:SetParent(card)
    face:ClearAllPoints()
    face:SetPoint("TOPLEFT", card, "TOPLEFT", 3, 0)
    face:Show()
    if face.display == display then return end
    face.display = display
    if display then
        SetPortraitTextureFromCreatureDisplayID(face, display)
    else
        face:SetTexture(NO_FACE)
    end
end

-- ---------------------------------------------------------------------------
-- One fight
-- ---------------------------------------------------------------------------

-- `fight`: { key, title, result, resultColor, accent, copper, lost, lostBy, uses,
-- maxRows (of icons, nil for no limit), face (a creature display id to show, or
-- false for a boss without one; nil for no picture at all) }
local function DrawFight(fight, y, width)
    local raid = page.raid
    local card = Take(page.cards)
    local open = page.expanded[fight.key]
    card:SetPoint("TOPLEFT", page.content, "TOPLEFT", 0, -y)
    card:SetWidth(width)
    card.bg:SetColorTexture(1, 1, 1, open and 0.07 or 0.035)
    card.accent:SetColorTexture(unpack(fight.accent))
    card.arrow:SetTexture(open and "Interface\\Buttons\\UI-MinusButton-Up"
        or "Interface\\Buttons\\UI-PlusButton-Up")
    local left = fight.face ~= nil and CARD_H or 0
    card.arrow:SetPoint("TOPLEFT", 10 + left, -12)
    if fight.face ~= nil then PlaceFace(card, fight.key, fight.face) end
    card:SetScript("OnClick", function()
        page.expanded[fight.key] = not page.expanded[fight.key]
        Refresh_()
    end)

    local title = Text(card, "GameFontNormalLarge", WHITE, 28 + left, 9, fight.title)
    title:SetWidth(INFO_W - 36)
    local result = Text(card, "GameFontNormalSmall", fight.resultColor, 28 + left, 34,
        fight.result)
    local cost = Text(card, "GameFontHighlight", GOLD, 0, 0, Money(fight.copper))
    cost:ClearAllPoints()
    cost:SetPoint("LEFT", result, "RIGHT", 10, 0)

    local h = CARD_H
    local list = ItemTotals(raid, fight.uses)
    if #list == 0 then
        Text(card, "GameFontHighlightSmall", GREY, INFO_W + left, 22, L.LEDGER_NOTHING_USED)
    else
        h = h + IconRows(card, list, INFO_W + left, 6, width - ICONS_RIGHT, true,
            fight.maxRows)
    end

    if open then
        h = h + 4
        local rule = Take(page.rules)
        rule:SetParent(card)
        rule:SetPoint("TOPLEFT", card, "TOPLEFT", 28, -h)
        rule:SetPoint("TOPRIGHT", card, "TOPRIGHT", -12, -h)
        h = h + 6
        local raiders = RaiderTotals(raid, fight.uses)
        if #raiders == 0 then
            Text(card, "GameFontHighlightSmall", GREY, 28, h + 6, L.LEDGER_NO_SPENDERS)
            h = h + SUB_H
        end
        for i, r in ipairs(raiders) do
            local top = h
            local name = Text(card, "GameFontHighlight", WHITE, 28, h + 11,
                WhoDoesWhat:DisplayName(r.who))
            name:SetTextColor(ClassColor(r.who))
            name:SetWidth(SUB_NAME_W - 8)
            if WhoDoesWhat:ConsumesArePartial(raid, r.who) then
                local warn = Take(page.warnings)
                warn:SetParent(card)
                warn:SetFrameLevel(card:GetFrameLevel() + 2)
                warn:SetPoint("TOPLEFT", card, "TOPLEFT", 9, -(h + 9))
                warn.who = r.who
            end
            Text(card, "GameFontHighlightSmall", GOLD, 28 + SUB_NAME_W, h + 12, Money(r.copper))
            h = h + SUB_H + IconRows(card, ItemTotals(raid, fight.uses, r.who),
                28 + SUB_NAME_W + SUB_COST_W, h + 3, width - ICONS_RIGHT, false)
            if i % 2 == 0 then
                local stripe = Take(page.stripes)
                stripe:SetParent(card)
                stripe:SetPoint("TOPLEFT", card, "TOPLEFT", 6, -top)
                stripe:SetPoint("BOTTOMRIGHT", card, "TOPRIGHT", -6, -h)
            end
        end
        if fight.lost and fight.lost > 0 then
            local names = {}
            for who in pairs(fight.lostBy or {}) do
                names[#names + 1] = WhoDoesWhat:DisplayName(who)
            end
            table.sort(names)
            local line = Text(card, "GameFontHighlightSmall", RED, 28, h + 6,
                Fill(L.LEDGER_LOST_LINE, { cost = Money(fight.lost),
                    names = table.concat(names, ", ") }))
            line:SetWidth(width - 40)
            line:SetWordWrap(true)
            h = h + math.max(SUB_H, line:GetStringHeight() + 12)
        end
        h = h + 4
    end
    card:SetHeight(h)
    return y + h + CARD_GAP
end

-- ---------------------------------------------------------------------------
-- Refresh
-- ---------------------------------------------------------------------------

local function SectionTitle(y, text)
    local fs = Text(page.content, "GameFontNormal", GOLD, 2, y, text)
    local rule = Take(page.rules)
    rule:SetParent(page.content)
    rule:SetPoint("LEFT", fs, "RIGHT", 8, 0)
    rule:SetPoint("RIGHT", page.content, "RIGHT", -4, 0)
    return y + 22
end

local function Refresh()
    if not page then return end
    local enabled = WhoDoesWhat:ConsumeLedgerEnabled()
    page.toggle:SetChecked(enabled)
    page.offNote:SetShown(not enabled)
    page.import:SetShown(enabled)
    page.raidDD:Sync()

    ReleaseAll(page.cards)
    for _, face in pairs(page.faces) do face:Hide() end
    ReleaseAll(page.icons)
    ReleaseAll(page.mores)
    ReleaseAll(page.warnings)
    ReleaseAll(page.texts)
    ReleaseAll(page.rules)
    ReleaseAll(page.stripes)
    local width = math.max(400, page.content:GetWidth() - 4)
    local raid = SelectedRaid()
    page.raid = raid
    UI.SetEnabled(raid ~= nil, page.announceWipes, page.announceSpenders)
    if not raid then
        Text(page.content, "GameFontNormal", GREY, 2, 12, L.LEDGER_EMPTY_PAGE)
        UI.SetScrollHeight(page.scroll, 40)
        return
    end
    -- Opened cards are per raid; the whole-raid card starts open.
    if page.expandedRaid ~= raid.key then
        page.expandedRaid, page.expanded = raid.key, { raid = true }
    end

    local sum = WhoDoesWhat:SummarizeConsumeRaid(raid)
    local y = 8
    Text(page.content, "GameFontNormalHuge", WHITE, 2, y, raid.zone)
    Text(page.content, "GameFontHighlightSmall", GREY, 2, y + 30, raid.day)
    -- The raid's total, big, on the right.
    local total = Text(page.content, "GameFontNormalHuge", GOLD, 0, 0, Money(sum.copper))
    total:ClearAllPoints()
    total:SetPoint("TOPRIGHT", page.content, "TOPRIGHT", -6, -y)
    local sub = Text(page.content, "GameFontHighlightSmall", GREY, 0, 0,
        Fill(L.LEDGER_TOTAL_SUB, { trash = Money(sum.trash), lost = Money(sum.lost) }))
    sub:ClearAllPoints()
    sub:SetPoint("TOPRIGHT", page.content, "TOPRIGHT", -6, -(y + 30))
    y = y + 56

    -- The whole raid: every fight and the trash between them, merged. What was used
    -- between pulls shows only here.
    y = SectionTitle(y, L.LEDGER_SPENDERS)
    local all = {}
    local function Merge(uses)
        for who, items in pairs(uses or {}) do
            local mine = all[who] or {}
            all[who] = mine
            for id, count in pairs(items) do mine[id] = (mine[id] or 0) + count end
        end
    end
    for _, a in ipairs(raid.attempts) do Merge(a.uses) end
    Merge(raid.trash)
    y = DrawFight({ key = "raid", title = L.LEDGER_WHOLE_RAID,
        result = Fill(L.LEDGER_RAIDERS_COUNT, { count = #sum.spenders }), resultColor = GREY,
        accent = GOLD, copper = sum.copper, uses = all,
        maxRows = page.expanded.raid and 2 or 1 }, y, width)

    y = y + 8
    y = SectionTitle(y, L.LEDGER_FIGHTS)
    if #raid.attempts == 0 then
        Text(page.content, "GameFontHighlightSmall", GREY, 4, y + 2, L.LEDGER_NO_PULLS)
        y = y + 22
    end
    -- Faces only where we know some of this raid's; its others get a skull.
    local faces = {}
    if SetPortraitTextureFromCreatureDisplayID then
        for _, a in ipairs(raid.attempts) do
            faces[a] = WhoDoesWhat.BossDisplays[a.encounter]
        end
    end
    local anyFace = next(faces) ~= nil
    for i, a in ipairs(raid.attempts) do
        local p = sum.pulls[i]
        local face
        if anyFace then face = faces[a] or false end
        local resultText, color
        if p.ongoing then
            resultText, color = L.LEDGER_IN_PROGRESS, BLUE
        elseif p.kill then
            resultText, color = L.LEDGER_KILL_CAP, GREEN
        else
            resultText, color = L.LEDGER_WIPE_CAP, RED
        end
        y = DrawFight({ key = "pull" .. i, title = i .. ". " .. p.boss,
            result = resultText, resultColor = color, accent = color,
            copper = p.copper, lost = p.lost, lostBy = a.lost, uses = a.uses,
            face = face }, y, width)
    end

    UI.SetScrollHeight(page.scroll, y + 12)
end
Refresh_ = Refresh

-- Repaint if the page is up, at most twice a second: a pull's worth of
-- potions lands in bursts.
function WhoDoesWhat:RefreshConsumesView()
    if not (page and page:IsVisible()) or page.refreshQueued then return end
    page.refreshQueued = true
    C_Timer.After(0.5, function()
        page.refreshQueued = nil
        if page:IsVisible() then Refresh() end
    end)
end

-- Put `raid` (one of GetConsumeRaids') on show.
function WhoDoesWhat:SelectConsumeRaid(raid)
    if not page then return end
    local raids = Raids()
    for i, r in ipairs(raids) do
        if r == raid then page.raidIndex = i ~= #raids and i or nil end
    end
    Refresh()
end

-- ---------------------------------------------------------------------------
-- Build
-- ---------------------------------------------------------------------------

function WhoDoesWhat:BuildConsumesPage(parent)
    local f = CreateFrame("Frame", nil, parent)
    f:SetAllPoints(parent)
    page = f
    f.expanded = {}

    -- The switch first, at the top, so the whole ledger can be turned off
    -- from where it's read.
    local toggle = UI.CreateCheckbox(f, L.LEDGER_TOGGLE, L.GENERAL_CONSUME_LEDGER,
        L.GENERAL_CONSUME_LEDGER_TIP, function(self)
            WhoDoesWhat:SetConsumeLedgerEnabled(self:GetChecked() == true, true)
            Refresh()
        end)
    toggle:SetPoint("TOPLEFT", MARGIN, -10)
    f.toggle = toggle

    local offNote = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    offNote:SetPoint("LEFT", toggle.label, "RIGHT", 10, 0)
    offNote:SetText(L.LEDGER_OFF_NOTE)
    offNote:SetTextColor(unpack(RED))
    f.offNote = offNote

    -- In the off note's place, since there is nothing to import into while off.
    local import = UI.CreateTextButton(f, L.LEDGER_IMPORT_BUTTON, L.LEDGER_IMPORT_TITLE,
        L.LEDGER_IMPORT_TIP, function() WhoDoesWhat:ShowConsumesImport() end)
    import:SetPoint("LEFT", toggle.label, "RIGHT", 14, 0)
    f.import = import

    local announceSpenders = UI.CreateTextButton(f, L.LEDGER_ANNOUNCE_SPENDERS_BUTTON,
        L.LEDGER_ANNOUNCE_SPENDERS_BUTTON, L.LEDGER_ANNOUNCE_SPENDERS_TIP, function()
            if not WhoDoesWhat:AnnounceConsumes(SelectedRaid(), "spenders") then
                WhoDoesWhat:Print(L.LEDGER_NOTHING_TO_ANNOUNCE)
            end
        end)
    announceSpenders:SetPoint("TOPRIGHT", -(MARGIN + SCROLLBAR_W), -10)
    f.announceSpenders = announceSpenders

    local announceWipes = UI.CreateTextButton(f, L.LEDGER_ANNOUNCE_WIPES_BUTTON,
        L.LEDGER_ANNOUNCE_WIPES_BUTTON, L.LEDGER_ANNOUNCE_WIPES_TIP, function()
            if not WhoDoesWhat:AnnounceConsumes(SelectedRaid(), "wipes") then
                WhoDoesWhat:Print(L.LEDGER_NOTHING_TO_ANNOUNCE)
            end
        end)
    announceWipes:SetPoint("RIGHT", announceSpenders, "LEFT", -6, 0)
    f.announceWipes = announceWipes

    -- Newest raid first. Picking the newest follows new raids as they start.
    local raidDD = UI.CreateDropdown(f, "WhoDoesWhatConsumesRaidDD", 230,
        function()
            local raids, list = Raids(), {}
            for i = #raids, math.max(1, #raids - 30), -1 do
                list[#list + 1] = { value = i, label = raids[i].key }
            end
            if #list == 0 then list[1] = { value = 0, label = L.LEDGER_NO_RAIDS } end
            return list
        end,
        function()
            local _, index = SelectedRaid()
            return index
        end,
        function(value)
            f.raidIndex = value ~= #Raids() and value or nil
            Refresh()
        end)
    raidDD:SetPoint("RIGHT", announceWipes, "LEFT", 0, -2)
    f.raidDD = raidDD

    local rule = f:CreateTexture(nil, "ARTWORK")
    rule:SetColorTexture(unpack(WhoDoesWhat.Theme.goldDivider))
    rule:SetHeight(1)
    rule:SetPoint("TOPLEFT", MARGIN, -TOP_H)
    rule:SetPoint("TOPRIGHT", -MARGIN, -TOP_H)

    local scroll, content = UI.CreateScroll(f, "WhoDoesWhatConsumesScroll")
    scroll:SetPoint("TOPLEFT", MARGIN, -(TOP_H + 1))
    scroll:SetPoint("BOTTOMRIGHT", -(MARGIN + SCROLLBAR_W), 0)
    UI.InsetScrollBar(scroll, 8)
    f.scroll, f.content = scroll, content

    f.cards = NewPool(MakeCard)
    f.faces = {}
    f.icons = NewPool(MakeIcon)
    f.mores = NewPool(MakeMore)
    f.warnings = NewPool(MakeWarning)
    f.texts = NewPool(function() return content:CreateFontString(nil, "OVERLAY") end)
    -- Shading behind every other raider's row.
    f.stripes = NewPool(function()
        local t = content:CreateTexture(nil, "BACKGROUND", nil, 1)
        t:SetColorTexture(1, 1, 1, 0.06)
        return t
    end)
    f.rules = NewPool(function()
        local t = content:CreateTexture(nil, "ARTWORK")
        t:SetColorTexture(1, 1, 1, 0.08)
        t:SetHeight(1)
        return t
    end)

    f:SetScript("OnShow", Refresh)
    -- Item icons and qualities come in from the server a moment after first
    -- asked for.
    f:RegisterEvent("GET_ITEM_INFO_RECEIVED")
    f:SetScript("OnEvent", function() WhoDoesWhat:RefreshConsumesView() end)
    -- The content's width is only known once it has been laid out.
    scroll:HookScript("OnSizeChanged", function() WhoDoesWhat:RefreshConsumesView() end)
    WhoDoesWhat:LogUiBuilding("Building consumes content.")
    Refresh()
end
