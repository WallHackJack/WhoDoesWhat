local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI


-- ---------------------------------------------------------------------------
-- "Promote this player" highlight: a bobbing checkmark plus an animated glow,
-- both anchored to a raid member's row in the Raid tab of the social frame,
-- since we can't promote for them. Several tanks can be pending at once (a
-- fresh raid scan turns up all its main tanks together), so each pending
-- player gets their OWN mark+glow and the raid window stays open until the
-- LAST of them is promoted.
--
-- The reverse runs through the same machinery where the client won't let an
-- addon remove the mark (ClientFeatures.clearMainTank): a main tank whose role
-- is no longer a tank gets a red glow and an X until somebody demotes them.
-- ---------------------------------------------------------------------------

local promoteWatcher = CreateFrame("Frame")
local pendingPromotes = {} -- player name -> "promote" (tank awaiting MAINTANK) or "demote"
local highlights = {}      -- player name -> { mark = frame, glow = frame } shown now
local highlightPool = {}   -- released highlight pairs, reused for the next tank
local lastKlaxon           -- GetTime() of the last promote ping, to coalesce bursts

-- Forever's raid page: the Raid tab of the Social window (SocialUIFrame), whose
-- member rows are unnamed buttons listed in view.players, each carrying its
-- raid unit. Nil on clients that still have the Friends window's Raid tab. The
-- rows are pooled: every UpdateContents releases them all and hands them out
-- again, so a row is only that player's until the next one.
function WhoDoesWhat:SocialRaidView()
    return SocialUIFrame and SocialUIFrame.RaidFrame
end

local function FindSocialRow(view, playerName)
    for _, row in ipairs(view.players or {}) do
        if row.unit and row:IsVisible()
            and WhoDoesWhat:UnitKey(row.unit) == playerName then
            return row
        end
    end
end

-- Find the Raid-tab row for a player. Blizzard_RaidUI names the member rows
-- RaidGroupButton<i> where i is the player's raid roster index (the
-- RaidGroup<g>Slot<s> frames are just empty layout slots), so look the index
-- up in the roster and grab that button. Returns nil when the player isn't in
-- the raid or their row isn't currently shown.
local function FindRaidMemberButton(playerName)
    local view = WhoDoesWhat:SocialRaidView()
    if view and view:IsVisible() then return FindSocialRow(view, playerName) end
    for i = 1, MAX_RAID_MEMBERS or 40 do
        if WhoDoesWhat:UnitKey("raid" .. i) == playerName then
            local btn = _G["RaidGroupButton" .. i]
            if btn and btn:IsVisible() then
                return btn
            end
            return nil
        end
    end
    return nil
end

local BOB_DISTANCE = 10 -- how far right the mark swings, and back
local BOB_PERIOD = 1    -- seconds for one swing there and back
local MARK_SIZE = 40
-- The shield art has about 9px of empty space each side at MARK_SIZE; this
-- overlap spends it, so the shield itself starts right at the row's edge.
local MARK_OFFSET = -10

-- The bare silver shield Blizzard's group manager uses, on a padded square. Classic
-- Era has no such art and takes the ringed tank icon, which fills its square.
local function SetShieldArt(texture)
    local atlas, size = "GM-icon-role-tank", MARK_SIZE
    if not (C_Texture and C_Texture.GetAtlasInfo and C_Texture.GetAtlasInfo(atlas)) then
        atlas, size = nil, 26
    end
    texture:SetSize(size, size)
    if atlas then
        texture:SetAtlas(atlas)
    else
        WhoDoesWhat:ApplyStatusCheckIcon(texture, { wowRoleIcon = "tank",
            icon = WhoDoesWhat.BasicWowRoles.tank.iconIdType1 })
    end
end

-- Build one mark+glow pair; StyleHighlight says which way it reads. The mark is
-- a check or X drawn over a tank shield, on a
-- gentle horizontal bounce ("this row here"); the glow is
-- the quest-log row highlight, tinted and ADD-blended so it stretches
-- cleanly over a wide list row and pulses. Both live in their own HIGH-strata
-- frames at the lowest levels: above the Raid window (MEDIUM), but under other
-- windows opened over it, such as TradeSkillMaster's, which are HIGH too.
local function CreateHighlight()
    local a = CreateFrame("Frame", nil, UIParent)
    a:SetFrameStrata("HIGH")
    a:SetFrameLevel(0)
    a:SetSize(MARK_SIZE, MARK_SIZE)
    local bob = CreateFrame("Frame", nil, a)
    bob:SetFrameLevel(1)
    bob:SetSize(MARK_SIZE, MARK_SIZE)
    bob:SetPoint("CENTER")
    a.verdict = bob:CreateTexture(nil, "OVERLAY", nil, 1)
    a.verdict:SetSize(24, 24)
    a.verdict:SetPoint("CENTER")
    local shield = bob:CreateTexture(nil, "OVERLAY")
    shield:SetPoint("CENTER")
    SetShieldArt(shield)
    -- Moved by hand, off the clock: a bouncing Translation animation drew the
    -- mark far to the right for a frame as it turned round.
    a:SetScript("OnUpdate", function()
        bob:SetPoint("CENTER", BOB_DISTANCE / 2
            * (1 - math.cos(2 * math.pi * (GetTime() % BOB_PERIOD) / BOB_PERIOD)), 0)
    end)
    a:Hide()

    local g = CreateFrame("Frame", nil, UIParent)
    g:SetFrameStrata("HIGH")
    g:SetFrameLevel(0)
    local gt = g:CreateTexture(nil, "OVERLAY")
    gt:SetAllPoints(g)
    gt:SetTexture("Interface\\QuestFrame\\UI-QuestTitleHighlight")
    gt:SetBlendMode("ADD")
    gt:SetDesaturated(true)
    g.texture = gt
    local gag = g:CreateAnimationGroup()
    gag:SetLooping("BOUNCE")
    local pulse = gag:CreateAnimation("Alpha")
    pulse:SetFromAlpha(0.25)
    pulse:SetToAlpha(1)
    pulse:SetDuration(0.5)
    pulse:SetSmoothing("IN_OUT")
    g.anim = gag
    g:Hide()

    return { mark = a, glow = g }
end

-- Promote: the ready check's green check, green glow. Demote: its red X, red
-- glow. Set on every show, since pooled pairs change hands.
local function StyleHighlight(h, kind)
    local glow = h.glow.texture
    local demote = kind == "demote"
    h.mark.verdict:SetTexture(demote and "Interface\\RaidFrame\\ReadyCheck-NotReady"
        or "Interface\\RaidFrame\\ReadyCheck-Ready")
    if demote then
        glow:SetVertexColor(1, 0.1, 0.1)
    else
        glow:SetVertexColor(0.1, 1, 0.1)
    end
end

-- Frames can't be destroyed, so retire a highlight to the pool (stop, hide,
-- unanchor) instead of leaking a new pair per tank across a session.
local function ReleaseHighlight(h)
    h.button = nil
    h.mark:Hide()
    h.mark:ClearAllPoints()
    h.glow.anim:Stop()
    h.glow:Hide()
    h.glow:ClearAllPoints()
    highlightPool[#highlightPool + 1] = h
end

-- Drop a single player's highlight (they got promoted, or we're stopping).
local function HideHighlight(playerName)
    local h = highlights[playerName]
    if h then
        highlights[playerName] = nil
        ReleaseHighlight(h)
    end
end

local function ShowHighlight(playerName, btn, attempt)
    WhoDoesWhat:LogRolePromotion("Raid row resolved",
        "player=" .. tostring(playerName),
        "attempt=" .. tostring(attempt),
        "button=" .. tostring(btn:GetName()))
    local h = highlights[playerName]
    if not h then
        h = tremove(highlightPool) or CreateHighlight()
        highlights[playerName] = h
    end
    StyleHighlight(h, pendingPromotes[playerName])
    -- Keep addon frames outside Blizzard's protected RaidFrame tree; parenting
    -- them to a raid row taints a later in-combat show.
    h.button = btn
    local a = h.mark
    a:ClearAllPoints()
    a:SetPoint("LEFT", btn, "RIGHT", MARK_OFFSET, 0)
    a:Show()
    local g = h.glow
    g:ClearAllPoints()
    g:SetPoint("TOPLEFT", btn, "TOPLEFT", -6, 3)
    g:SetPoint("BOTTOMRIGHT", btn, "BOTTOMRIGHT", 6, -3)
    g:Show()
    g.anim:Play()
end

-- Point at a visible raid row without loading or opening Blizzard's Raid UI.
-- Addon-driven panel opens can taint a later native in-combat RaidFrame:Show,
-- so the leader opens the Raid tab and this watcher notices its rows.
function WhoDoesWhat:MarkRaidMember(playerName)
    if not C_Timer then return end

    local delays = { 0.1, 0.5, 1.0 }
    local function try(attempt)
        if not pendingPromotes[playerName] then return end -- promoted / cancelled meanwhile
        local btn = FindRaidMemberButton(playerName)
        if btn then
            ShowHighlight(playerName, btn, attempt)
        elseif attempt < #delays then
            C_Timer.After(delays[attempt + 1], function() try(attempt + 1) end)
        else
            self:LogRolePromotion("Raid row unresolved",
                "player=" .. tostring(playerName),
                "attempts=" .. tostring(attempt),
                "button1Exists=" .. tostring(_G["RaidGroupButton1"] ~= nil))
            self:LogUiBuilding("Main tank mark: no visible raid-tab row for " .. tostring(playerName)
                .. " (RaidGroupButton1 exists: " .. tostring(_G["RaidGroupButton1"] ~= nil) .. ")")
        end
    end
    C_Timer.After(delays[1], function() try(1) end)
end

-- Tear the whole flow down without touching Blizzard's protected panel state.
function WhoDoesWhat:StopPromoteWatch()
    for name in pairs(pendingPromotes) do pendingPromotes[name] = nil end
    for name in pairs(highlights) do HideHighlight(name) end
    promoteWatcher:UnregisterAllEvents()
end

-- Retire a pending tank once they're promoted -- or once they stop being a
-- tank at all (role changed, or they left the raid and their assignment was
-- pruned), so a since-departed tank can't hold the window open forever. A
-- pending demotion ends the opposite way: mark gone, or a tank again.
function WhoDoesWhat:PrunePromoteWatch()
    if not next(pendingPromotes) then return end
    for name, kind in pairs(pendingPromotes) do
        local isMain, isTank = self:IsMainTank(name), self:IsMarkedTank(name)
        local waiting
        if kind == "demote" then
            waiting = isMain and not isTank
        else
            waiting = isTank and not isMain
        end
        if not waiting then
            pendingPromotes[name] = nil
            HideHighlight(name)
        end
    end
    if not next(pendingPromotes) then self:StopPromoteWatch() end
end

-- Roster watcher: as tanks get promoted, drop each one's highlight. Rows can
-- shift index as the roster changes, so re-point whoever is still waiting.
promoteWatcher:SetScript("OnEvent", function()
    WhoDoesWhat:PrunePromoteWatch()
    for name in pairs(pendingPromotes) do
        WhoDoesWhat:MarkRaidMember(name)
    end
end)

-- UIParent-owned highlights do not inherit the raid row's visibility, so
-- mirror it without modifying the protected row or RaidFrame hierarchy.
local rowPollElapsed = 0
promoteWatcher:SetScript("OnUpdate", function(_, elapsed)
    rowPollElapsed = rowPollElapsed + elapsed
    if rowPollElapsed < 0.25 then return end
    rowPollElapsed = 0
    for name in pairs(pendingPromotes) do
        local h = highlights[name]
        if not (h and h.button) then
            local btn = FindRaidMemberButton(name)
            if btn then ShowHighlight(name, btn, "poll") end
        end
    end
    for _, h in pairs(highlights) do
        local visible = h.button and h.button:IsVisible()
        if visible and not h.mark:IsShown() then
            h.mark:Show()
            h.glow:Show()
            h.glow.anim:Play()
        elseif not visible and h.mark:IsShown() then
            h.mark:Hide()
            h.glow.anim:Stop()
            h.glow:Hide()
        end
    end
end)

-- Audible "action required" ping (raid-warning klaxon). Coalesced: a sweep
-- that turns up three unpromoted tanks at once is ONE piece of news, and
-- three overlapping raid warnings is just noise.
local function PlayKlaxon()
    if PlaySound and SOUNDKIT
        and (not lastKlaxon or GetTime() - lastKlaxon > 1) then
        lastKlaxon = GetTime()
        PlaySound(SOUNDKIT.RAID_WARNING)
    end
end

-- Add a tank to the "please promote this player to main tank" flow. The leader
-- opens Blizzard's Raid tab; we point at the row once it becomes visible and
-- watch the roster until promotion. Idempotent per player -- a tank
-- already pending, or already MAINTANK, is a no-op, so the 60s talent
-- rebroadcast that re-runs the scan won't re-nag or replay the klaxon.
function WhoDoesWhat:StartPromoteWatch(playerName)
    -- Same master opt-out as the role flags (Settings > General): a raid that
    -- has told WDW to keep its hands off Blizzard group state doesn't want the
    -- klaxon and the mark either. Guarded here rather than at each caller so
    -- both the direct tank-role set and the first-scan sweep are covered.
    if not self:ManagesBlizzardRoles() then return end
    local mainTank = self:IsMainTank(playerName)
    local pending = pendingPromotes[playerName] and true or false
    self:LogRolePromotion("Promotion watch",
        "player=" .. tostring(playerName),
        "mainTank=" .. tostring(mainTank),
        "pending=" .. tostring(pending),
        "combat=" .. tostring(InCombatLockdown()))
    if mainTank then return end -- already main tank
    if pending then return end -- already waiting on them

    pendingPromotes[playerName] = "promote"

    self:LogRolePromotion("Raid window observed",
        "shown=" .. tostring(FriendsFrame and FriendsFrame:IsShown()),
        "selectedTab=" .. tostring(FriendsFrame and FriendsFrame.selectedTab),
        "raidButton1Exists=" .. tostring(_G["RaidGroupButton1"] ~= nil))
    PlayKlaxon()
    self:MarkRaidMember(playerName)
    promoteWatcher:RegisterEvent("GROUP_ROSTER_UPDATE")
end

-- Point out a main tank who no longer has a tank role, for a person to demote.
-- Silent in combat: a mid-fight swap is often swapped back, and the row stays
-- marked for afterwards.
function WhoDoesWhat:StartDemoteWatch(playerName)
    if not self:ManagesBlizzardRoles() then return end
    if pendingPromotes[playerName] then return end
    pendingPromotes[playerName] = "demote"
    self:LogRolePromotion("Demotion watch", "player=" .. tostring(playerName))
    if not InCombatLockdown() then PlayKlaxon() end
    self:MarkRaidMember(playerName)
    promoteWatcher:RegisterEvent("GROUP_ROSTER_UPDATE")
end

-- Catch up on every tank already waiting. Both the normal entry points are
-- EDGE-triggered -- a watch starts when this client sets a tank role, or when a
-- talent scan lands -- and neither fires when OUR OWN rank changes. So an
-- assistant promoted after the tanks were assigned had an empty pending set and
-- saw nothing on opening the Raid tab, indefinitely: opening the tab only draws
-- pending entries, it never discovers them.
--
-- Idempotent through the two Start functions, so a tank already pending or already
-- promoted costs nothing and never re-klaxons.
function WhoDoesWhat:SweepPromoteWatch()
    if not self.db then return end
    if not self:CanPromoteMainTank() then return end
    for _, name in ipairs(self:GroupMemberNames()) do
        if self:IsMarkedTank(name)
            and not self:IsMainTank(name) then
            self:StartPromoteWatch(name)
        elseif not self.ClientFeatures.clearMainTank and self:GetAssignedRole(name)
            and not self:IsMarkedTank(name) and self:IsMainTank(name) then
            self:StartDemoteWatch(name)
        end
    end
end

-- Watch the one transition that leaves the flow stranded: gaining the rank
-- that lets us promote. Only on the false -> true edge, so the sweep isn't
-- paying for a roster walk on every GROUP_ROSTER_UPDATE -- and that event
-- fires on every UnitSetRole anyone makes.
local rankWatcher = CreateFrame("Frame")
local couldPromote = false
rankWatcher:RegisterEvent("GROUP_ROSTER_UPDATE")
rankWatcher:RegisterEvent("PLAYER_ENTERING_WORLD")
rankWatcher:SetScript("OnEvent", function()
    local now = WhoDoesWhat.db and WhoDoesWhat:CanPromoteMainTank() or false
    if now and not couldPromote then
        WhoDoesWhat:SweepPromoteWatch()
    end
    couldPromote = now
end)


-- ---------------------------------------------------------------------------
-- Main Tank from a click. Scripts may not set or clear the mark, but a real
-- click on a secure button may run Blizzard's own /mt and /mtoff on someone.
-- (Secure buttons also have a "maintank" action; on Forever it did nothing in
-- game where /mtoff worked.) A secure button locks whatever window holds it
-- (and whatever it is anchored to) against hiding or moving in combat, so ours
-- belongs to no window: one invisible button on UIParent, laid over the ordinary
-- button under the mouse by screen position, and put away before combat starts.
-- ---------------------------------------------------------------------------

local clicker

local function ReleaseClicker()
    local target = clicker.target
    if not target then return end
    clicker.target = nil
    target:UnlockHighlight()
    if target:IsEnabled() then target:SetButtonState("NORMAL") end
    clicker:Hide()
end

local function PlaceClicker()
    local target = clicker.target
    local scale = target:GetEffectiveScale() / clicker:GetEffectiveScale()
    clicker:SetFrameStrata(target:GetFrameStrata())
    clicker:SetFrameLevel(target:GetFrameLevel() + 5)
    clicker:SetSize(target:GetWidth() * scale, target:GetHeight() * scale)
    clicker:ClearAllPoints()
    clicker:SetPoint("BOTTOMLEFT", UIParent, "BOTTOMLEFT",
        target:GetLeft() * scale, target:GetBottom() * scale)
end

local function CreateClicker()
    clicker = CreateFrame("Button", "WhoDoesWhatMainTankClicker", UIParent,
        "SecureActionButtonTemplate")
    clicker:Hide()
    -- Both edges: a secure button obeys ActionButtonUseKeyDown. Setting or
    -- clearing twice is harmless.
    clicker:RegisterForClicks("LeftButtonUp", "LeftButtonDown")
    -- Resolved at the click, so a roster that moved since the hover can't send
    -- it to whoever now holds that raid slot.
    clicker:SetScript("PreClick", function(self)
        if InCombatLockdown() then return end
        local name, action
        if self.target then name, action = self.target.mainTankAsk() end
        local unit = name and action and WhoDoesWhat:UnitForPlayer(name)
        -- The slash words are translated; the globals hold the client's own.
        local command = action == "set" and (SLASH_MAINTANKON1 or "/mt")
            or (SLASH_MAINTANKOFF1 or "/mtoff")
        self:SetAttribute("macrotext1", unit and (command .. " [@" .. unit .. "]"))
        self:SetAttribute("type1", unit and "macro" or "none")
    end)
    clicker:SetScript("OnMouseDown", function(self)
        if self.target then self.target:SetButtonState("PUSHED") end
    end)
    clicker:SetScript("OnMouseUp", function(self)
        if self.target then self.target:SetButtonState("NORMAL") end
    end)
    -- Follows its button through a scroll or a repaint, and leaves with it.
    clicker:SetScript("OnUpdate", function(self)
        if InCombatLockdown() or not self.target then return end
        if self.target:IsVisible() and self.target:IsEnabled()
            and self.target:IsMouseOver() then
            PlaceClicker()
        else
            ReleaseClicker()
        end
    end)
    clicker:RegisterEvent("PLAYER_REGEN_DISABLED")
    clicker:SetScript("OnEvent", ReleaseClicker)
    UI.AddTooltip(clicker, function(self, tooltip)
        if self.target then return self.target.mainTankTip(self.target, tooltip) end
    end)
end

-- Make an ordinary button set or clear someone's Main Tank mark. `ask` returns
-- the player's key and "set" or "clear"; `tip` fills the tooltip, as UI.AddTooltip.
function WhoDoesWhat:AttachMainTankClick(button, ask, tip)
    button.mainTankAsk, button.mainTankTip = ask, tip
    UI.AddTooltip(button, tip)
    button:HookScript("OnEnter", function(self)
        if InCombatLockdown() or not self:IsEnabled() then return end
        if not clicker then CreateClicker() end
        ReleaseClicker()
        clicker.target = self
        PlaceClicker()
        clicker:Show()
        self:LockHighlight()
    end)
end


-- ---------------------------------------------------------------------------
-- Role column on the Friends window's Raid tab rows. Blizzard's row reads Name | Level | Class;
-- out of combat the Level fontstring is stretched across both the Level and
-- Class columns and shows the member's role icon and role name instead (a
-- question mark and their class name when the board has no role for them),
-- nudged right a little so it clears the name. It keeps Blizzard's own
-- colouring: class colour, red when dead, grey when offline.
--
-- The Class button's text is only hidden, never changed -- dragging it spawns
-- a class pullout titled with that text. Regions only: no new frames and
-- nothing re-parented (see the taint note in ShowHighlight). Combat gets
-- Blizzard's layout back, since RaidGroupFrame_Update keeps writing level
-- numbers into these rows through a fight.
-- ---------------------------------------------------------------------------

local LEVEL_WIDTH, LEVEL_HEIGHT, LEVEL_GAP = 23, 8, 2 -- Blizzard_RaidUI.xml
local ROLE_COLUMN_SHIFT = 8 -- ~10% further right; the right edge stays put
local ROLE_COLUMN_WIDTH = 75 - ROLE_COLUMN_SHIFT -- Level (23) + gap (2) + Class (50)
local ROLE_ICON_SIZE = 11
local UNKNOWN_ICON = 134400 -- INV_Misc_QuestionMark

local roleColumnInstalled = false
local taken = {}   -- row index -> true while the row wears the role column
local painted = {} -- row index -> text we last wrote into its Level string

-- Same name(-realm) key the board's assignments are stored under.
local function RosterKey(unit)
    local name, realm = UnitName(unit)
    if name and realm and realm ~= "" then
        return name .. "-" .. realm
    end
    return name
end

local function RoleColumnText(unit)
    local key = RosterKey(unit)
    local roleId = key and WhoDoesWhat:GetAssignedRole(key)
    if roleId then
        local _, role = WhoDoesWhat:FindRoleById(roleId)
        if role and role.name then
            local icon = role.icon and (WhoDoesWhat:RoleIconMarkup(role.icon, ROLE_ICON_SIZE) .. " ") or ""
            return icon .. role.name
        end
    end
    return WhoDoesWhat:RoleIconMarkup(UNKNOWN_ICON, ROLE_ICON_SIZE) .. " " .. (UnitClass(unit) or "")
end

-- Level hangs off the Name string; only the x offset changes.
local function AnchorLevel(i, level, x)
    level:ClearAllPoints()
    level:SetPoint("LEFT", _G["RaidGroupButton" .. i .. "Name"], "RIGHT", x, 0)
end

-- `force` rewrites the text even when it matches what we last painted, for
-- the paths where Blizzard has just overwritten it with a level.
local function PaintRow(i, force)
    local level = _G["RaidGroupButton" .. i .. "Level"]
    local class = _G["RaidGroupButton" .. i .. "Class"]
    if not (level and class and class.text) then return end
    if not taken[i] then
        taken[i] = true
        AnchorLevel(i, level, LEVEL_GAP + ROLE_COLUMN_SHIFT)
        level:SetSize(ROLE_COLUMN_WIDTH, 14)
        level:SetJustifyH("LEFT")
        class.text:SetAlpha(0)
        force = true
    end
    local text = RoleColumnText("raid" .. i)
    if force or painted[i] ~= text then
        level:SetText(text)
        painted[i] = text
    end
end

local function RestoreRow(i)
    local level = _G["RaidGroupButton" .. i .. "Level"]
    local class = _G["RaidGroupButton" .. i .. "Class"]
    taken[i], painted[i] = nil, nil
    if not (level and class and class.text) then return end
    AnchorLevel(i, level, LEVEL_GAP)
    level:SetSize(LEVEL_WIDTH, LEVEL_HEIGHT)
    level:SetJustifyH("CENTER")
    local lvl = UnitLevel("raid" .. i)
    level:SetText(lvl and lvl > 0 and lvl or "")
    class.text:SetAlpha(1)
end

local function PaintRoleColumn(force)
    if not (roleColumnInstalled and WhoDoesWhat.db) or InCombatLockdown() then return end
    if not IsInRaid() then return end
    for i = 1, GetNumGroupMembers() do
        PaintRow(i, force)
    end
end

-- The same column on Forever's Social window rows, whose CharacterLevel and
-- CharacterClass strings sit side by side like the ones above. Nothing is
-- written onto Blizzard's row; what we changed is kept here, by row.
local SOCIAL_LEVEL_WIDTH = 20 -- RaidFrameSocialView.xml
local SOCIAL_ROLE_WIDTH = 82  -- Level (20) + gap (2) + Class (60)

local socialInstalled = false
local socialTaken = {} -- row -> text we last wrote into its CharacterLevel

local function PaintSocialRows(force)
    local view = WhoDoesWhat:SocialRaidView()
    if not (socialInstalled and WhoDoesWhat.db and view:IsVisible())
        or InCombatLockdown() or not IsInRaid() then return end
    for _, row in ipairs(view.players or {}) do
        local level, class = row.CharacterLevel, row.CharacterClass
        if row.unit and level and class then
            if not socialTaken[row] then
                level:SetWidth(SOCIAL_ROLE_WIDTH)
                level:SetWordWrap(false)
                class:SetAlpha(0)
            end
            local text = RoleColumnText(row.unit)
            if force or socialTaken[row] ~= text then
                level:SetText(text)
                socialTaken[row] = text
            end
        end
    end
end

local function RestoreSocialRows()
    for row in pairs(socialTaken) do
        local lvl = row.unit and UnitLevel(row.unit)
        row.CharacterLevel:SetWidth(SOCIAL_LEVEL_WIDTH)
        row.CharacterLevel:SetWordWrap(true)
        row.CharacterLevel:SetText(lvl and lvl > 0 and lvl or "")
        row.CharacterClass:SetAlpha(1)
        socialTaken[row] = nil
    end
end

-- UpdateContents has just dealt the rows out again: rewrite the levels it put
-- in them and move each highlight to wherever its player landed.
local function OnSocialRowsRebuilt()
    PaintSocialRows(true)
    for name, h in pairs(highlights) do
        local btn = FindRaidMemberButton(name)
        if not btn then
            h.button = nil -- the watcher hides it, and looks again
            h.mark:Hide()
            h.glow:Hide()
        else
            ShowHighlight(name, btn, "rebuilt")
        end
    end
end

local function InstallSocialColumn()
    local view = WhoDoesWhat:SocialRaidView()
    if socialInstalled or not (view and view.UpdateContents) then return end
    socialInstalled = true
    hooksecurefunc(view, "UpdateContents", OnSocialRowsRebuilt)
    PaintSocialRows(true)
end

-- Board edits (roles, syncs, talent scans) ride RefreshBoardViews, which can
-- fire at 10Hz; a hidden Raid tab costs one visibility check, and a shown one
-- only rewrites rows whose text actually changed. OnShow catches up on edits
-- made while it was closed.
function WhoDoesWhat:RefreshRaidMenuRoles()
    PaintSocialRows(false)
    if not (RaidFrame and RaidFrame:IsVisible()) then return end
    PaintRoleColumn(false)
end

local function InstallRoleColumn()
    if roleColumnInstalled or type(RaidGroupFrame_Update) ~= "function" then return end
    roleColumnInstalled = true
    hooksecurefunc("RaidGroupFrame_Update", function() PaintRoleColumn(true) end)
    hooksecurefunc("RaidGroupFrame_UpdateLevel", function(id)
        local i = tonumber(id)
        if i and taken[i] and not InCombatLockdown() then PaintRow(i, true) end
    end)
    if RaidFrame then
        RaidFrame:HookScript("OnShow", function() PaintRoleColumn(true) end)
    end
    PaintRoleColumn(true)
end

-- Blizzard_RaidUI is load-on-demand: it arrives the first time the Raid tab
-- opens. PLAYER_REGEN_DISABLED still runs before the lockdown starts, so the
-- rows are handed back while that's allowed.
local roleColumnWatcher = CreateFrame("Frame")
roleColumnWatcher:RegisterEvent("ADDON_LOADED")
roleColumnWatcher:RegisterEvent("PLAYER_REGEN_DISABLED")
roleColumnWatcher:RegisterEvent("PLAYER_REGEN_ENABLED")
roleColumnWatcher:SetScript("OnEvent", function(_, event, addon)
    if event == "ADDON_LOADED" then
        InstallSocialColumn()
        if addon == "Blizzard_RaidUI" or type(RaidGroupFrame_Update) == "function" then
            InstallRoleColumn()
        end
    elseif event == "PLAYER_REGEN_DISABLED" then
        for i in pairs(taken) do RestoreRow(i) end
        RestoreSocialRows()
    else
        PaintSocialRows(true)
        PaintRoleColumn(true)
    end
end)
