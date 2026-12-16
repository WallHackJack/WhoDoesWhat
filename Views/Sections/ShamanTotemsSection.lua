local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- Totems section, in Shaman blue: one row per shaman in the group, each with
-- their four totems in totem-bar order (Earth, Fire, Water, Air):
--
--   [role] Name   [A]  [earth][fire][water][air]  (!) [mail]
--
-- Clicking a totem picks another of that element from a menu. On Forever,
-- where the buff totems reach the whole raid within 30 yards, the [A]/[B]
-- button sets which spot of the fight the shaman covers; spot B shamans are
-- listed after spot A's and get their own copy of every raid-wide totem from
-- Auto. Elsewhere every totem is party-only and the spot button is hidden.
--
-- The model (storage, Auto's priority rules, warnings, whispers) is
-- TotemAssignments.lua. Header buttons: mass-mail and Auto.

local A = WhoDoesWhat.Assign
local K = WhoDoesWhat.SectionKit
local T = WhoDoesWhat.Totems

local ELEMENTS = WhoDoesWhat.TotemElements
local TOTEMS = WhoDoesWhat.ShamanTotems
local BY_KEY = WhoDoesWhat.TotemByKey
local ELEMENT_INFO = WhoDoesWhat.TotemElementInfo

local TOTEM_SIZE = 20
local TOTEM_GAP = 4
local SPOT_BTN_W = 24

-- One menu frame serves every totem button; `menuTarget` says whose and which.
local totemMenu
local menuTarget = {}

local function InitTotemMenu(_, level)
    local shaman, element = menuTarget.shaman, menuTarget.element
    if not shaman then return end
    local current = T.GetTotem(shaman, element)

    local title = UIDropDownMenu_CreateInfo()
    title.text = ELEMENT_INFO[element].name
    title.isTitle = true
    title.notCheckable = true
    UIDropDownMenu_AddButton(title, level)

    local dividerDone = false
    for _, record in ipairs(TOTEMS[element]) do
        -- Fight-specific totems sit under a divider: Auto never picks them.
        if record.situational and not dividerDone then
            UI.AddDropdownDivider(level)
            dividerDone = true
        end
        local info = UIDropDownMenu_CreateInfo()
        info.text = "|T" .. record.icon .. ":16:16:0:0|t " .. record.name
            .. (record.raidWide and (" |cff909090" .. L.TOTEM_RAID_WIDE_NOTE .. "|r") or "")
        info.checked = current == record.key
        info.func = function()
            T.SetTotem(shaman, element, record.key)
            CloseDropDownMenus()
        end
        UIDropDownMenu_AddButton(info, level)
    end

    UI.AddDropdownDivider(level)
    local none = UIDropDownMenu_CreateInfo()
    none.text = L.MENU_NONE
    none.checked = current == nil
    none.func = function()
        T.SetTotem(shaman, element, nil)
        CloseDropDownMenus()
    end
    UIDropDownMenu_AddButton(none, level)
end

local function OpenTotemMenu(button, shaman, element)
    if not WhoDoesWhat:CanEditAssignments() then return end
    if not totemMenu then
        totemMenu = CreateFrame("Frame", "WhoDoesWhatTotemMenu", UIParent, "UIDropDownMenuTemplate")
    end
    menuTarget.shaman, menuTarget.element = shaman, element
    UIDropDownMenu_Initialize(totemMenu, InitTotemMenu, "MENU")
    ToggleDropDownMenu(1, nil, totemMenu, button, 0, 0)
end

-- The totem's game tooltip, or the element's name on an empty slot.
local function TotemTooltip(self, tooltip)
    local key = self.shaman and T.GetTotem(self.shaman, self.element)
    local record = key and BY_KEY[key]
    if record then
        tooltip:SetHyperlink("spell:" .. record.spellId)
        if record.raidWide then
            tooltip:AddLine(L.TOTEM_RAID_WIDE_TIP, 0.6, 0.8, 1, true)
        end
    else
        tooltip:SetText(ELEMENT_INFO[self.element].name, unpack(UI.TOOLTIP_TITLE))
        tooltip:AddLine(L.TOTEM_EMPTY, 0.6, 0.6, 0.6, true)
    end
    if WhoDoesWhat:CanEditAssignments() then
        tooltip:AddLine(L.TOTEM_CLICK_TO_PICK, 0.5, 0.5, 0.5, true)
    end
    return true
end

-- Pooled row #index, filled by Refresh.
local function GetRow(f, index)
    local state = f.totemSection
    local row = state.rows[index]
    if row then return row end

    local box = state.box
    row = CreateFrame("Frame", nil, box)
    row:SetFrameLevel(box:GetFrameLevel() + 1)
    row:SetSize(box:GetWidth() - UI.BOX_PAD * 2, UI.ROW_H)
    row:SetPoint("TOPLEFT", UI.BOX_PAD, -(UI.BOX_PAD + UI.SECTION_TITLE_H + (index - 1) * UI.ROW_H))
    UI.AddRowBackground(box, row, index)

    local mailBtn = K.CreateMailButton(row, function()
        local name = row.shaman
        local msg = name and T.TotemWhisper(name)
        if msg then return name, msg end
    end)
    mailBtn:SetPoint("RIGHT", row, "RIGHT", -K.ROW_END_PAD, 0)
    row.mailBtn = mailBtn

    local warn = UI.CreateWarningIcon(row)
    warn:SetPoint("RIGHT", mailBtn, "LEFT", -4, 0)
    row.warnIcon = warn

    -- Totems, right to left from the warning icon: Air nearest it.
    row.totems = {}
    local anchor, anchorPoint, gap = warn, "LEFT", -6
    for i = #ELEMENTS, 1, -1 do
        local element = ELEMENTS[i]
        local btn = UI.CreateBareIconButton(row, ELEMENT_INFO[element].icon, TOTEM_SIZE,
            TotemTooltip, nil, function(self) OpenTotemMenu(self, row.shaman, element) end)
        btn.element = element
        btn:SetPoint("RIGHT", anchor, anchorPoint, gap, 0)
        anchor, anchorPoint, gap = btn, "LEFT", -TOTEM_GAP
        row.totems[element] = btn
    end

    local spotBtn = UI.CreateTextButton(row, "A", L.TOTEM_SPOT_TITLE, L.TOTEM_SPOT_TIP, function()
        if not row.shaman then return end
        T.SetSpot(row.shaman, T.GetSpot(row.shaman) == "B" and "A" or "B")
    end)
    spotBtn:SetWidth(SPOT_BTN_W)
    spotBtn:SetPoint("RIGHT", anchor, "LEFT", -8, 0)
    row.spotBtn = spotBtn

    local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    label:SetPoint("LEFT", 6, 0)
    label:SetPoint("RIGHT", spotBtn, "LEFT", -4, 0)
    label:SetJustifyH("LEFT")
    label:SetWordWrap(false)
    row.label = label

    state.rows[index] = row
    return row
end

local function Refresh(f)
    local state = f.totemSection
    local editable = WhoDoesWhat:CanEditAssignments()
    local shamans = T.ShamanRows()

    for i, name in ipairs(shamans) do
        local row = GetRow(f, i)
        row.shaman = name
        local spot = T.GetSpot(name)
        row.label:SetText(A.PlayerTextWithRole(name, K.DROPDOWN_ICON_SIZE))

        row.spotBtn:SetShown(T.RAID_WIDE)
        row.spotBtn:SetText(spot)
        row.spotBtn:SetEnabled(editable)

        local count = 0
        for _, element in ipairs(ELEMENTS) do
            local btn = row.totems[element]
            btn.shaman = name
            local record = BY_KEY[T.GetTotem(name, element) or ""]
            if record then
                count = count + 1
                btn.icon:SetTexture(record.icon)
                btn.icon:SetDesaturated(false)
                btn.icon:SetAlpha(1)
            else
                btn.icon:SetTexture(ELEMENT_INFO[element].icon)
                btn.icon:SetDesaturated(true)
                btn.icon:SetAlpha(0.35)
            end
        end

        local warning = T.TotemWarning(name)
        row.warnIcon.tooltipText = warning
        row.warnIcon:SetShown(warning ~= nil)
        row.mailBtn:SetShown(editable)
        row.mailBtn:SetEnabled(count > 0)
        row.mailBtn.icon:SetDesaturated(count == 0)
        row:Show()
    end
    for i = #shamans + 1, #state.rows do
        state.rows[i].shaman = nil
        state.rows[i]:Hide()
    end

    local empty = #shamans == 0
    state.emptyHint:SetShown(empty)
    state.box:SetHeight(UI.BOX_PAD + UI.SECTION_TITLE_H
        + (empty and UI.EMPTY_ROWS_H or #shamans * UI.ROW_H) + UI.BOX_PAD)
    K.LayoutSections(f)

    state.autoBtn:SetShown(editable)
    state.autoBtn:SetEnabled(not empty)
    state.autoBtn.disabledReason = empty and L.SHAMANS_NONE or nil
    UI.SetSectionTitleColor(state.box,
        not empty and state.box.titleColor or { 0.5, 0.5, 0.5 })
    UI.LayoutHeaderChain(state.box)
end

local function Build(f)
    local chrome = K.CreateSectionChrome(f, {
        title = L.SECTION_TOTEMS,
        stack = K.STACK_ASSIGN_LEFT,
        tintClass = "Shaman",
        mailCollect = T.CollectTotemWhispers,
    })
    local box = chrome.box

    local autoBtn = UI.CreateTextButton(box, L.CURSES_AUTO, L.CURSES_AUTO_TITLE,
        T.RAID_WIDE and L.TOTEMS_AUTO_FOREVER_TIP or L.TOTEMS_AUTO_TIP,
        function()
            if not WhoDoesWhat:RequireEditPermission() then return end
            T.AutoAssignTotems()
            WhoDoesWhat:RefreshMainAssignmentsView()
        end)
    K.ChainHeaderButton(chrome, autoBtn)

    f.totemSection = {
        box = box,
        autoBtn = autoBtn,
        emptyHint = UI.CreateEmptyHint(box),
        rows = {},
    }
    f.totemSection.emptyHint:SetText(L.SHAMANS_NONE)
    f.totemSection.emptyHint:Hide()
    box:SetHeight(UI.BOX_PAD + UI.SECTION_TITLE_H + UI.EMPTY_ROWS_H + UI.BOX_PAD)
end

WhoDoesWhat.SectionViews.ShamanTotems = { Build = Build, Refresh = Refresh }
