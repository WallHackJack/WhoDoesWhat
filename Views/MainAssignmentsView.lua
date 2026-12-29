local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- Main /wdw window: one window of fixed width, one tab per page. Dragging its
-- bottom edge makes it taller.
--
--   Members  Blessings  Assignments  Buff Grid  Calculator  Blasted Lands  Settings   Logs  About
--
-- This file owns the window, its tab row and the two board pages, Blessings and
-- Assignments. Every other page is built by its own view file (BuildMembersPage
-- and friends). Every page is built the first time its tab is opened and
-- repaints itself whenever it comes back on screen. The old per-page openers
-- (OpenMembersView, OpenAddonSettingsView...) open this window on their tab
-- through ShowMainTab.
--
-- Both board pages are laid out like a Settings section: a title strip (the
-- permission picker hard right, where Settings has Reset) over a well, the
-- sections flat on it under divider headings. Blessings, in Paladin pink,
-- splits its well: its sections in a narrow column on the left, the PallyPower
-- panel (PallyPowerDiffView.lua) on the right. Assignments is two columns in
-- one scroll area, each section headed and striped in its class's colour. Every
-- section is hard-coded in its own file under Views/Sections/ (registered on
-- WhoDoesWhat.SectionViews as Build/Refresh pairs, built from the shared
-- primitives in Views/SectionKit.lua) and names the column it sits in:
--
--   Blessings     PaladinBuffsSection  Source of Truth + Buffing Rules
--                 CustomRolesSection   the raid's shared + overridden roles
--   Assignments   WarlockCursesSection fixed row per curse          (left)
--                 ShamanTotemsSection  one row per shaman, 4 totems (left)
--                 TankSection          one auto row per marked tank (right)
--                 MisdirectSection     one auto row per hunter
--                 CCSection            user-grown rows (the template for
--                                      future sections -- see its header)
--
-- Sections are anchor-chained within their column, so one that changes height
-- pushes the ones under it down on its own. A page's sections are built with
-- it; every built section refreshes whenever either board page is up. The
-- model -- section defs, member/text helpers, whisper collectors, demand math,
-- auto-assigns, and storage -- lives in Assignments.lua.

local A = WhoDoesWhat.Assign
local K = WhoDoesWhat.SectionKit
local Sync = WhoDoesWhat:GetModule("Sync")

local mainFrame = nil

local SCROLLBAR_W = UI.SCROLLBAR_W
-- Fixed width: wide enough for the widest page (Members, the Buff Grid) inside
-- the tab panel. WINDOW_H is the height every page gets unless it asks for more
-- (SetMainPageHeight); pages taller than the panel scroll.
local WINDOW_W = 900
local WINDOW_H = 560
-- Page key -> the content height that page asked for.
local pageHeights = {}
-- The height the bottom edge was dragged to, kept on every tab until /reload.
-- Nil until then, and again once it is dragged back to the shortest.
local draggedHeight = nil

local SETTINGS_ICON = "|T" .. UI.GEAR_ICON .. ":14:14:0:0|t "
local ISSUE_MARKUP = " |T" .. UI.WARNING_ICON .. ":14:14:0:0|t"

-- Page backgrounds over the window's blue panel. The roster-style pages sit on
-- near-black, which their class-tinted rows were picked against and read muddy
-- on blue, and Logs reads better on it too. Settings sits on it around its own
-- section tabs, whose pages are slate. About stays on the panel's own blue.
local THEME = WhoDoesWhat.Theme
local PAGE_DARK = THEME.pageDark
local PAGE_COLORS = {
    members = PAGE_DARK, blessings = PAGE_DARK, assignments = PAGE_DARK,
    grid = PAGE_DARK, calculator = PAGE_DARK, logs = PAGE_DARK, settings = PAGE_DARK,
    consumes = PAGE_DARK, blasted = PAGE_DARK,
}

-- The two board pages, by page key. `title` heads the page in gold; `palette`
-- (panel, border, well, rows, accent; Theme.lua) otherwise keeps the Settings
-- slate and navy, and page-wide rows and heading accent override the sections'
-- own class tints. `sections` lists what the page
-- builds, in anchor-chain order within each column.
local BOARD_PAGES = {
    blessings = { titleKey = "BOARD_BLESSINGS", palette = THEME.blessings,
        sections = { "PaladinBuffs", "CustomRoles" } },
    assignments = { titleKey = "BOARD_ASSIGNMENTS",
        sections = { "WarlockCurses", "ShamanTotems", "Tank", "Misdirect", "CC" } },
}

-- Geometry. The title strip sits above each page's well. Blessings' sections
-- keep the compact Paladin Buffs minimum on the left of a split well, with a
-- gap of the panel between its two halves. Assignments' two columns fill its
-- well's width: the narrow one for Warlocks, the wide one for the busy dynamic
-- rows.
local HEADER_H = 34
local WELL_INSET = 10
local STACK_TOP = 10
local SPLIT_SECTION_W = 330
local SPLIT_LEFT_W = SPLIT_SECTION_W + 8 + SCROLLBAR_W
local SPLIT_GAP = 8
local LEFT_COLUMN_W = 340
local RIGHT_COLUMN_W = 440
local COLUMN_GAP = 10

-- ---------------------------------------------------------------------------
-- Editing-permission strip (Permissions.lua)
-- ---------------------------------------------------------------------------

-- The raid leader's editing-permission picker. Level 1 lists the four modes;
-- "One assistant" opens a level-2 list of the raid's current assistants
-- (UIDROPDOWNMENU_MENU_VALUE pattern). Selection goes through
-- SetPermissionMode, which announces, repaints, and lets the sync poll carry
-- the new rule to everyone.
local PERMISSION_OPTIONS = {
    { mode = "leader", textKey = "PERM_LEADER" },
    { mode = "assistant", textKey = "PERM_ONE_ASSISTANT", hasArrow = true },
    { mode = "assists", textKey = "PERM_ALL_ASSISTANTS" },
    { mode = "everyone", textKey = "PERM_EVERYONE" },
}

local function InitPermissionsDropdown(_, level)
    local perms = WhoDoesWhat:GetPermissions()

    if level == 2 and UIDROPDOWNMENU_MENU_VALUE == "assistant" then
        local found = 0
        for i = 1, GetNumGroupMembers() do
            local _, rank, _, _, _, classToken = GetRaidRosterInfo(i)
            local name = WhoDoesWhat:UnitKey("raid" .. i)
            if rank == 1 and name then
                found = found + 1
                local color = classToken and RAID_CLASS_COLORS[classToken]
                local info = UIDropDownMenu_CreateInfo()
                info.text = color and ("|c" .. color.colorStr .. name .. "|r") or name
                info.checked = (perms.mode == "assistant" and perms.assistant == name)
                info.func = function()
                    WhoDoesWhat:SetPermissionMode("assistant", name)
                    CloseDropDownMenus()
                end
                UIDropDownMenu_AddButton(info, level)
            end
        end
        if found == 0 then
            local info = UIDropDownMenu_CreateInfo()
            info.text = "|cff909090" .. L.PERM_NO_ASSISTANTS .. "|r"
            info.notCheckable = true
            info.disabled = true
            UIDropDownMenu_AddButton(info, level)
        end
        return
    end

    for _, opt in ipairs(PERMISSION_OPTIONS) do
        local info = UIDropDownMenu_CreateInfo()
        info.text = L[opt.textKey]
        if opt.hasArrow then
            info.hasArrow = true
            info.value = "assistant"
            info.keepShownOnClick = true
            info.checked = (perms.mode == "assistant")
            info.func = function() end -- picking happens in the submenu
        else
            info.checked = (perms.mode == opt.mode)
            info.func = function()
                WhoDoesWhat:SetPermissionMode(opt.mode)
            end
        end
        UIDropDownMenu_AddButton(info, level)
    end
end

-- The strip at the right of a board page's title: the raid leader gets the
-- picker dropdown, every other raid member a note: the rule if they may edit
-- under it, otherwise just "Read Only Mode". Hidden outside raids -- parties
-- and solo are always open, nothing to say.
local function UpdatePermissionStrip(dd, note)
    if not IsInRaid() then
        dd:Hide()
        note:Hide()
        return
    end
    -- Rule stood down (battleground, or the leader doesn't run the addon):
    -- everyone edits, and the note says why -- the picker would be a lie.
    local openReason = WhoDoesWhat:PermissionsOpenReason()
    if openReason then
        dd:Hide()
        note:SetText("|cff909090" .. L.PERM_EVERYONE_BECAUSE:format(openReason) .. "|r")
        note:Show()
        return
    end
    if UnitIsGroupLeader("player") then
        UIDropDownMenu_SetText(dd, L.PERM_EDITING:format(WhoDoesWhat:PermissionModeLabel()))
        dd:Show()
        note:Hide()
    else
        dd:Hide()
        note:SetText("|cff909090" .. (WhoDoesWhat:CanEditAssignments()
            and L.PERM_EDITING:format(WhoDoesWhat:PermissionModeLabel())
            or L.PERM_READ_ONLY) .. "|r")
        note:Show()
    end
end

-- ---------------------------------------------------------------------------
-- Refresh coordinator + window
-- ---------------------------------------------------------------------------

local function UpdateVersionWarning(f)
    local current = Sync:GetReportedAddonVersion()
    local newer = Sync:GetNewerAddonVersions()
    if #newer == 0 then
        f.versionWarn.tooltipText = nil
        f.versionWarn:Hide()
        return
    end
    local reports = {}
    for _, peer in ipairs(newer) do
        reports[#reports + 1] = Fill(L.VERSION_PEER_REPORT,
            { name = peer.name, version = peer.version })
    end
    f.versionWarn.tooltipText = Fill(L.VERSION_NEWER_WARNING,
        { version = current, reports = table.concat(reports, "; ") })
    f.versionWarn:Show()
end

-- The tab row's own state: the Members count and its warning, and whether Logs
-- and Consumes are on offer.
--
-- The warning is a PROMPT, so it follows what this client may actually fix, not
-- the raw total. An unpermitted raider still sees an honest "Members (23)" if
-- they go looking -- nothing flags at them about roles that are the leader's to
-- set. Nothing about the count makes the tab unselectable either: opening it to
-- confirm "nothing to fix" is a legitimate thing to want before a pull.
local function UpdateTabs(f)
    local count, actionable = WhoDoesWhat:CountActionItems()
    -- "25 Raiders - 3 (!)": the group's size and kind, then how many issues it
    -- has. Solo, it is just "Members". A fake raid (solo-only) reads as the
    -- raid it simulates, counted off the roster that folds the fakes in.
    local label = L.TAB_MEMBERS
    if WhoDoesWhat:IsFakeRaidEnabled() then
        label = L.TAB_RAIDERS:format(#WhoDoesWhat:GetGroupMembers(nil))
    elseif IsInRaid() then
        label = L.TAB_RAIDERS:format(GetNumGroupMembers())
    elseif IsInGroup() then
        label = L.TAB_PARTY_MEMBERS:format(GetNumGroupMembers())
    end
    f:SetTabLabel("members", label .. (count > 0 and (" - " .. count) or "")
        .. (actionable > 0 and ISSUE_MARKUP or ""))
    -- Asking for the logs directly (/wdw log) shows the tab for the rest of the
    -- session even with the setting off; otherwise the setting decides.
    f:SetTabShown("logs", f.logsRequested
        or WhoDoesWhat.db.profile.settings.showLogsButton)
    -- Hidden while the ledger is tested (Settings > Test + Dev).
    f:SetTabShown("consumes", WhoDoesWhat.db.profile.settings.consumesTab)
    -- The row doesn't wrap: with every optional tab up, this one goes short.
    if WhoDoesWhat.BlastedLandsBuffs then
        f:SetTabLabel("blasted", L.TAB_BLASTED_LANDS)
        if f:GetTabRowWidth() > WINDOW_W then
            f:SetTabLabel("blasted", L.TAB_BLASTED_LANDS_SHORT)
        end
    end
    UpdateVersionWarning(f)
end

-- Repaint the board pages built so far: their permission strips, then every
-- section (each owns its rows, warnings, header buttons and height), then the
-- header mail buttons' enabled states. Mail visibility settles first (cheap,
-- no collectors) so every section lays out its header chain against it.
--
-- Section rows carry dropdowns, so a repaint holds while a menu is open and
-- runs once it closes (HoldRepaintWhileMenuOpen, ViewRefresh.lua).
local RefreshBoard
local function FlushHeldBoard()
    WhoDoesWhat:RefreshMainAssignmentsView()
end

function RefreshBoard(f)
    if WhoDoesWhat:HoldRepaintWhileMenuOpen("mainBoard", FlushHeldBoard) then
        return
    end
    for _, strip in ipairs(f.permissionStrips) do
        UpdatePermissionStrip(strip.dd, strip.note)
    end
    K.UpdateHeaderMailVisibility(f)
    for _, section in ipairs(f.sections) do
        section.Refresh(f)
    end
    K.UpdateHeaderMailButtons(f)
end

-- Whether a board page is the one on screen.
local function BoardVisible(f)
    for key in pairs(BOARD_PAGES) do
        if f.pages[key]:IsVisible() then return true end
    end
    return false
end

-- Top and bottom edge shadows across one panel of a well, over its scroll area.
local function AddWellShadows(well, scroll, left, right)
    local level = scroll:GetFrameLevel() + 20
    local topEdge = UI.CreateEdgeShadow(well, level, true)
    topEdge:SetPoint("TOPLEFT", left, "TOPLEFT")
    topEdge:SetPoint("TOPRIGHT", right, "TOPRIGHT")
    local bottomEdge = UI.CreateEdgeShadow(well, level, false)
    bottomEdge:SetPoint("BOTTOMLEFT", left, "BOTTOMLEFT")
    bottomEdge:SetPoint("BOTTOMRIGHT", right, "BOTTOMRIGHT")
    -- Its arrows otherwise sit right at the ends, under the shadows.
    UI.InsetScrollBar(scroll, 12)
end

local function FillColor(texture, color)
    texture:SetColorTexture(color[1], color[2], color[3], color[4] or 1)
end

-- One column of flat sections, registered on f.stacks under `key`: a frame
-- `width` wide hung from the scroll content at `anchorX` (the content's TOP
-- plus that offset), which the sections' boxes stack in.
local function AddStack(f, key, content, scroll, anchorX, width, palette)
    local frame = CreateFrame("Frame", nil, content)
    frame:SetSize(width, 1)
    frame:SetPoint("TOP", content, "TOP", anchorX, -STACK_TOP)
    f.stacks[key] = {
        boxes = {}, frame = frame, scroll = scroll, top = STACK_TOP, flat = true,
        accent = palette.accent, rowColors = palette.rows,
    }
end

-- A board page, laid out like a Settings section: a bordered panel in the
-- page's colours, the title strip across its top with the permission picker
-- where Settings has Reset, and below it the well its sections sit in.
local function BuildBoardPage(f, page, key)
    local spec = BOARD_PAGES[key]
    local palette = spec.palette or {}
    WhoDoesWhat:LogUiBuilding("Building the " .. spec.titleKey .. " page.")

    local panel = CreateFrame("Frame", nil, page, UI.TEMPLATE)
    panel:SetAllPoints(page)
    panel:SetBackdrop(UI.BACKDROP)
    panel:SetBackdropColor(unpack(palette.panel or THEME.panelSlate))
    local edge = palette.border or THEME.subTabs.panelBorder
    panel:SetBackdropBorderColor(edge[1], edge[2], edge[3])

    -- ---- Title strip ----
    local header = CreateFrame("Frame", nil, panel)
    header:SetPoint("TOPLEFT", WELL_INSET, -WELL_INSET)
    header:SetPoint("TOPRIGHT", -WELL_INSET, -WELL_INSET)
    header:SetHeight(HEADER_H)
    local title = header:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
    title:SetPoint("CENTER", 0, 3)
    title:SetText(L[spec.titleKey])
    title:SetTextColor(THEME.gold[1], THEME.gold[2], THEME.gold[3])

    -- Editing-permission picker, hard right: the raid leader sees the picker,
    -- other raid members a read-only note, and outside raids both hide
    -- (UpdatePermissionStrip decides each refresh). One per page.
    local permDD = UI.CreateMenuDropdown(header, "WhoDoesWhatPermissionsDD_" .. key, 170)
    -- The template overhangs ~15px past each side of its visible box.
    permDD:SetPoint("RIGHT", header, "RIGHT", 15, 1)
    UIDropDownMenu_Initialize(permDD, InitPermissionsDropdown)
    permDD:Hide()
    local permNote = header:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    permNote:SetPoint("RIGHT", header, "RIGHT", 0, 3)
    permNote:Hide()
    f.permissionStrips[#f.permissionStrips + 1] = { dd = permDD, note = permNote }

    -- ---- Well ----
    local well = CreateFrame("Frame", nil, panel)
    well:SetPoint("TOPLEFT", WELL_INSET, -(WELL_INSET + HEADER_H))
    well:SetPoint("BOTTOMRIGHT", -WELL_INSET, WELL_INSET)
    local wellColor = palette.well or THEME.pageWell
    local scroll, content = UI.CreateScroll(well, "WhoDoesWhatBoardScroll_" .. key)

    if key == "blessings" then
        -- Split: the sections' column on the left, the PallyPower panel right.
        local leftFill = well:CreateTexture(nil, "BACKGROUND")
        leftFill:SetPoint("TOPLEFT")
        leftFill:SetPoint("BOTTOMLEFT")
        leftFill:SetWidth(SPLIT_LEFT_W)
        local rightFill = well:CreateTexture(nil, "BACKGROUND")
        rightFill:SetPoint("TOPLEFT", SPLIT_LEFT_W + SPLIT_GAP, 0)
        rightFill:SetPoint("BOTTOMRIGHT")
        FillColor(leftFill, wellColor)
        FillColor(rightFill, wellColor)

        scroll:SetPoint("TOPLEFT")
        scroll:SetPoint("BOTTOMLEFT")
        scroll:SetWidth(SPLIT_LEFT_W - SCROLLBAR_W)
        AddStack(f, K.STACK_BLESSINGS, content, scroll, 0, SPLIT_SECTION_W, palette)
        AddWellShadows(well, scroll, leftFill, leftFill)

        local right = CreateFrame("Frame", nil, well)
        right:SetPoint("TOPLEFT", SPLIT_LEFT_W + SPLIT_GAP, 0)
        right:SetPoint("BOTTOMRIGHT")
        WhoDoesWhat:BuildPallyPowerDiffPanel(right)
    else
        -- Two columns in one scroll area, centred as a pair across the well
        -- (the scrollbar gutter included). The pair is kept narrow enough that
        -- centring it that way still leaves its right edge inside the scroll
        -- area, which clips anything past it.
        local fill = well:CreateTexture(nil, "BACKGROUND")
        fill:SetAllPoints()
        FillColor(fill, wellColor)

        scroll:SetPoint("TOPLEFT")
        scroll:SetPoint("BOTTOMRIGHT", -SCROLLBAR_W, 0)
        local pairW = LEFT_COLUMN_W + COLUMN_GAP + RIGHT_COLUMN_W
        local pairCentre = SCROLLBAR_W / 2
        AddStack(f, K.STACK_ASSIGN_LEFT, content, scroll,
            pairCentre - pairW / 2 + LEFT_COLUMN_W / 2, LEFT_COLUMN_W, palette)
        AddStack(f, K.STACK_ASSIGN_RIGHT, content, scroll,
            pairCentre + pairW / 2 - RIGHT_COLUMN_W / 2, RIGHT_COLUMN_W, palette)
        AddWellShadows(well, scroll, well, well)
    end

    local SV = WhoDoesWhat.SectionViews
    for _, name in ipairs(spec.sections) do
        if name ~= "Misdirect" or WhoDoesWhat.ClientFeatures.misdirectAssignments then
            local section = SV[name]
            f.sections[#f.sections + 1] = section
            section.Build(f)
        end
    end

    -- Every time the page comes up, whether by tab or by the window opening.
    page:HookScript("OnShow", function() RefreshBoard(f) end)
end

-- The height the selected page gets on its own, before any dragging.
local function PageWindowHeight(f)
    -- The window's chrome above and below a page: title bar, tab row, the
    -- panel's border and the page's inset in it (UI.AddTabs).
    local chromeH = f.tabTop + UI.TAB_H - UI.TAB_LIP + UI.INSET + 20
    local request = pageHeights[f.selectedPage]
    return math.max(WINDOW_H, request and (request + chromeH) or 0)
end

-- Size the window to the selected page's request, or to the height it was
-- dragged to when that is taller. It resizes from the top: the
-- window is re-anchored by its top-left first, so the title bar and the tab row
-- hold still and only the bottom edge moves. Never below WINDOW_H, and never
-- past the bottom of the screen -- the page scrolls beyond that.
local function ApplyWindowHeight(f)
    if f.resizing then return end -- the drag has it; its end applies this
    local height = math.max(PageWindowHeight(f), draggedHeight or 0)
    local top, left = f:GetTop(), f:GetLeft()
    if top and left then
        f:ClearAllPoints()
        f:SetPoint("TOPLEFT", UIParent, "BOTTOMLEFT", left, top)
        height = math.min(height, top)
    end
    f:SetHeight(math.max(WINDOW_H, height))
end

-- How far the bottom edge can be dragged: from the page's own height down to
-- the bottom of the screen.
local function DragBounds(f)
    local top = f:GetTop() or WINDOW_H
    local least = math.max(WINDOW_H, math.min(PageWindowHeight(f), top))
    return least, math.max(least, top)
end

local function OnDragged(f)
    local height = f:GetHeight()
    draggedHeight = height > DragBounds(f) + 1 and height or nil
    ApplyWindowHeight(f)
end

-- Build the window once and reuse it: the chrome and the tab row. Every page is
-- built the first time it is opened -- the board pages here, the rest by their
-- own views.
local function EnsureMainFrame()
    if mainFrame then return mainFrame end

    -- The icon rides inside the title as a texture escape, so icon, name and
    -- version stamp stay one centred string.
    local f = UI.CreateWindow("WhoDoesWhatMainFrame", WINDOW_W, WINDOW_H,
        "|T" .. WhoDoesWhat.ADDON_ICON .. ":16:16:0:0|t WhoDoesWhat", {
            version = true,
            titleBarColor = THEME.window.titleBarColor,
            borderColor = THEME.mainBorder,
        })
    f.closeButton:SetHitRectInsets(4, 4, 4, 4)
    local versionWarn = UI.CreateWarningIcon(f)
    versionWarn:SetPoint("LEFT", f.titleText, "RIGHT", 4, 0)
    f.versionWarn = versionWarn
    mainFrame = f

    -- What the board pages share as they are built (SectionKit reads these).
    f.stacks, f.sections, f.headerMail, f.permissionStrips = {}, {}, {}, {}

    local function ViewPage(builder)
        return function(page) WhoDoesWhat[builder](WhoDoesWhat, page) end
    end
    local function BoardPage(key)
        return function(page) BuildBoardPage(f, page, key) end
    end
    -- Left to right, then the right-hand run from the window's right edge
    -- inward: About is outermost.
    local pages = UI.AddTabs(f, {
        { label = L.TAB_MEMBERS, page = "members", tooltip = L.TAB_MEMBERS_TIP,
            build = ViewPage("BuildMembersPage") },
        { label = L.TAB_BLESSINGS, page = "blessings", tooltip = L.TAB_BLESSINGS_TIP,
            build = BoardPage("blessings") },
        { label = L.TAB_ASSIGNMENTS, page = "assignments",
            tooltip = L.TAB_ASSIGNMENTS_TIP,
            build = BoardPage("assignments") },
        { label = L.TAB_BUFF_GRID, page = "grid", tooltip = L.TAB_BUFF_GRID_TIP,
            build = ViewPage("BuildBuffingGridPage") },
        { label = L.TAB_CALCULATOR, page = "calculator",
            tooltip = L.TAB_CALCULATOR_TIP,
            build = ViewPage("BuildCurseCalculatorPage") },
        { label = L.TAB_CONSUMES, page = "consumes", tooltip = L.TAB_CONSUMES_TIP,
            hidden = true,
            build = ViewPage("BuildConsumesPage") },
        { label = L.TAB_BLASTED_LANDS, page = "blasted", tooltip = L.TAB_BLASTED_LANDS_TIP,
            hidden = not WhoDoesWhat.BlastedLandsBuffs,
            build = ViewPage("BuildBlastedLandsPage") },
        { label = SETTINGS_ICON .. L.TAB_SETTINGS, page = "settings",
            build = ViewPage("BuildAddonSettingsPage") },
        { label = L.TAB_ABOUT, page = "about", right = true, tooltip = L.TAB_ABOUT_TIP,
            build = ViewPage("BuildAboutPage") },
        { label = L.TAB_LOGS, page = "logs", right = true, hidden = true,
            tooltip = L.TAB_LOGS_TIP,
            build = ViewPage("BuildSyncLogPage") },
    }, { initial = "members", colors = THEME.tabs })
    for key, color in pairs(PAGE_COLORS) do UI.SetTabPageColor(pages[key], color) end

    UI.AddBottomResize(f, L.MAIN_RESIZE_TIP, DragBounds, OnDragged)
    f:OnTabSelected(function() ApplyWindowHeight(f) end)
    f:HookScript("OnShow", ApplyWindowHeight)
    f:HookScript("OnShow", UpdateTabs)
    UpdateTabs(f)

    -- Keep names' class colors and the warnings honest while the window is
    -- open (an assigned player leaving the group turns gray, etc.).
    f:RegisterEvent("GROUP_ROSTER_UPDATE")
    f:SetScript("OnEvent", function(self)
        if not self:IsShown() then return end
        UpdateTabs(self)
        if BoardVisible(self) then RefreshBoard(self) end
    end)

    return f
end

-- Repaint if the window is up: the tab row always, the board only while one of
-- its pages is on screen - they repaint themselves when they come back. Called
-- from outside the view when something board-relevant changes (setters, sync,
-- role assignments in UnitMenu).
function WhoDoesWhat:RefreshMainAssignmentsView()
    if not (mainFrame and mainFrame:IsShown()) then return end
    UpdateTabs(mainFrame)
    if BoardVisible(mainFrame) then RefreshBoard(mainFrame) end
    self:RefreshBlastedLandsView() -- its Auto follows your role
end

-- A page asks for the height its content needs (nil: the default). The window
-- grows or shrinks to it while that page is the one on screen.
function WhoDoesWhat:SetMainPageHeight(key, height)
    if pageHeights[key] == height then return end
    pageHeights[key] = height
    if mainFrame and mainFrame.selectedPage == key then
        ApplyWindowHeight(mainFrame)
    end
end

-- Just the tab row, for a page whose change moves the Members count without
-- touching the board.
function WhoDoesWhat:RefreshMainTabs()
    if mainFrame and mainFrame:IsShown() then UpdateTabs(mainFrame) end
end

-- Open the main window on a tab, by page key. Asking for the tab that is
-- already up closes the window, as every opener used to close its own window;
-- asking for any other tab switches to it. `stayOpen` switches without ever
-- closing, for an opener that also picks something inside the page.
--
-- Returns whether the window is open on that tab afterwards.
function WhoDoesWhat:ShowMainTab(key, stayOpen)
    local f = EnsureMainFrame()
    if key == "logs" and not f.logsRequested then
        f.logsRequested = true
        UpdateTabs(f)
    end
    if f:IsShown() and f.selectedPage == key and not stayOpen then
        self:LogUiBuilding("Main window open on " .. key .. ", closing it.")
        f:Hide()
        return false
    end
    self:LogUiBuilding("Opening main window on " .. key .. "...")
    f:SelectTab(key)
    f:Show()
    f:Raise()
    return true
end

-- Toggle the main window on its opening page, Members.
function WhoDoesWhat:OpenMainAssignmentsView()
    self:ShowMainTab("members")
end
