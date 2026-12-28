local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill
local K = WhoDoesWhat.SectionKit

-- Movable compact status-bars view of paladin and core raid-buff coverage:
--
--   [role icon] [Paladin name                     % / check]
--               [dark red ---------------------------> paladin pink]
--   [buff icon] [Fortitude                        % / check]
--   [   PP    ] [sync status]
--
-- It shares the Paladin Buffing Bar's small window chrome and Alt-drag
-- behavior, but is display-only. Coverage comes from the same active plan and
-- aura state as the Paladin Buffs section.

local view

local INSET = 3
local PAD = 4
local TITLE_H = 12
local CONTENT_TOP = INSET + TITLE_H + 3
local ROW_H = 19
-- Rows sit three levels above the window rather than the default one, so the
-- highlight styles that draw behind a row have a level of their own to sit at
-- that is still above the window's backdrop.
local ROW_LEVEL = 3
local ICON_SIZE = 18
-- The square a row's icon sits on. Matches K.CreatePallyPowerBadge's own
-- backing so every row's icon column is the same grey.
local ICON_BG_COLOR = { 0.28, 0.28, 0.3, 1 }
local BAR_H = 18
local EMPTY_ICON_SIZE = math.floor(BAR_H * 0.8 + 0.5)
local MIN_W = 90
local RESIZE_MIN_W = 68
-- Only reached if the setting is missing; the profile default in Core.lua is
-- the real answer and is this same narrowest-allowed width.
local DEFAULT_W = RESIZE_MIN_W
local HIDE_NAMES_W = 105
local ULTRA_COMPACT_W = 115
local HANDLE_W = 4
local READY_ICON = "Interface\\RaidFrame\\ReadyCheck-Ready"
local NOT_READY_ICON = "Interface\\RaidFrame\\ReadyCheck-NotReady"
local LCG = LibStub("LibCustomGlow-1.0", true)
WhoDoesWhat:LocalizeOnInit(WhoDoesWhat.StatusBarFolds or {})

-- Under /wdw perf, the glow library's per-frame animation script on a glow
-- just started, timed as `section`. The library is read-only, so its script is
-- wrapped from out here; nothing happens while profiling is off.
local timedGlowScripts = setmetatable({}, { __mode = "k" })
local function TimeGlow(glow, section)
    if not (glow and WhoDoesWhat.Profiling.IsEnabled()) then return end
    local script = glow:GetScript("OnUpdate")
    if not script or timedGlowScripts[script] then return end
    local function timed(...)
        WhoDoesWhat.Profiling.Begin(section)
        script(...)
        WhoDoesWhat.Profiling.End(section)
    end
    timedGlowScripts[timed] = true
    glow:SetScript("OnUpdate", timed)
end
-- Tooltip name lists: long enough to be worth reading, short enough not to
-- cover the screen while a pull is starting. Past this many the rest collapse
-- into a count. One global number rather than a per-check option -- it is a
-- property of how much tooltip you want to read, not of any one buff.
local DEFAULT_TOOLTIP_NAMES = 10
local function TooltipNameLimit()
    return WhoDoesWhat.db.profile.settings.statusBarTooltipNames
        or DEFAULT_TOOLTIP_NAMES
end
local TOOLTIP_ANCHORS = {
    LEFT = true, RIGHT = true, ABOVE = true, BELOW = true,
}

local function StatusBarsAnchor()
    return WhoDoesWhat.db.profile.settings.overviewAnchor or "TOPLEFT"
end

local function IsRightAnchor(anchor)
    return string.find(anchor, "RIGHT", 1, true) ~= nil
end

local function IsBottomAnchor(anchor)
    return string.find(anchor, "BOTTOM", 1, true) ~= nil
end

local paladinClass
local classColors = {}
local classByName = {}
for _, classInfo in ipairs(WhoDoesWhat.Classes) do
    classColors[classInfo.name] = classInfo.colorRGB
    classByName[classInfo.name] = classInfo
    if classInfo.name == "Paladin" then
        paladinClass = classInfo
    end
end

local function CoverageColor(correct, total, endpoint)
    if total == 0 then return 0.4, 0.4, 0.4 end
    local t = math.min((correct / total) / 0.8, 1)
    endpoint = endpoint or paladinClass.colorRGB
    return 0.35 + (endpoint.r - 0.35) * t,
        0.04 + (endpoint.g - 0.04) * t,
        0.08 + (endpoint.b - 0.08) * t
end

local function SavePosition()
    if not view then return end
    local anchor = StatusBarsAnchor()
    local pos = UI.SavePoint(view, anchor)
    if pos then
        WhoDoesWhat.db.profile.settings.overviewPos = {
            x = pos.x, y = pos.y, anchor = anchor,
        }
    end
end

local function LoadPosition()
    local settings = WhoDoesWhat.db.profile.settings
    local p = settings.overviewPos
    local anchor = StatusBarsAnchor()
    view:ClearAllPoints()
    if p and p.x and p.y then
        -- Migrate either coordinate format used by the discarded scale grip.
        if p.screenPixels then
            local scale = view:GetEffectiveScale()
            p.x, p.y = p.x / scale, p.y / scale
            p.screenPixels = nil
        elseif settings.overviewScale then
            p.x = p.x * settings.overviewScale
            p.y = p.y * settings.overviewScale
        end
        local oldAnchor = p.anchor or "TOPLEFT"
        if IsRightAnchor(oldAnchor) ~= IsRightAnchor(anchor) then
            p.x = p.x + (IsRightAnchor(anchor) and view:GetWidth()
                or -view:GetWidth())
        end
        if IsBottomAnchor(oldAnchor) ~= IsBottomAnchor(anchor) then
            p.y = p.y + (IsBottomAnchor(anchor) and -view:GetHeight()
                or view:GetHeight())
        end
        p.anchor = anchor
        p.x, p.y = UI.ClampPoint(view, anchor, p.x, p.y)
        view:SetPoint(anchor, UIParent, "BOTTOMLEFT", p.x, p.y)
    else
        -- No saved position: dead centre. This is where the Status Bars page's
        -- Defaults button puts the window, and a fresh install should land in
        -- the same place that button describes.
        view:SetPoint(anchor, UIParent, "CENTER", 0, 0)
    end
    settings.overviewScale = nil
end

local function AttachAltDrag(region)
    UI.AttachDrag(region, view)
end

-- ---------------------------------------------------------------------------
-- Announce (shift-right-click)
-- ---------------------------------------------------------------------------
--
-- One chat line per bar: the count, what it is, and who is still missing it.
-- Names truncate the same way the tooltip's do -- it is the same question
-- asked out loud, so it answers to the same setting.
--
-- Debuffs never announce. "Here is everyone who is NOT poisoned" is a list
-- nobody needs read into raid chat, and the useful direction is already the
-- bar's own colour.

-- Every line WDW says out loud signs itself, the way its whispers already do
-- (MassWhisper), so a raider reading raid chat knows which addon is talking --
-- and which one to go and get. Everything below takes `S`, the strings the
-- line is written in: raid chat's (ChatLocale), or a whisper recipient's.

-- Chat cuts a message at 255 bytes; stop short so the "and N more" tail always
-- survives, and leave room for the signature (CHAT_TAGGED) on top of that.
local ANNOUNCE_BUDGET = 240 - 32
-- A burst of SendChatMessage risks the server throttle, so several paladin
-- lines go out spaced apart. Same value the assignment mass-mail uses.
local ANNOUNCE_STAGGER = 0.25

-- Chat has no class colour and no room for realm tags. A pet goes by its own
-- name, which is what a buffer has to target, with its owner behind it to find
-- it next to; while the pet can't be seen, by its owner's name alone.
local function AnnounceName(name, S)
    local owner = name:match("^(.+)'s Pet$")
    if not owner then return WhoDoesWhat:ShortName(name) end
    local petName = WhoDoesWhat:GetPetName(owner)
    owner = WhoDoesWhat:ShortName(owner)
    if not petName then return S.ANNOUNCE_PET:format(owner) end
    return Fill(S.ANNOUNCE_PET_NAMED,
        { pet = petName:match("^([^%-]+)") or petName, owner = owner })
end

-- A class's name in `S`, singular or plural, by its English name.
local function ClassText(className, plural, S)
    local classInfo = classByName[className]
    if not classInfo then return className end
    return WhoDoesWhat:DataText(classInfo, plural and "plural" or "label", S)
end

-- A pet cannot read a whisper; its owner can, and the owner is who feeds or
-- buffs it either way.
local function WhisperTarget(entry)
    if entry.isPet then
        local owner = entry.name:match("^(.-)'s Pet$")
        if owner then return owner end
    end
    return entry.name
end

-- Somebody there is to whisper: not a fake raider (nobody is behind the name)
-- and not the local player (you already know).
local function CanWhisper(name)
    if not name or name == WhoDoesWhat:PlayerKey() then return false end
    local member = WhoDoesWhat.Assign.FindMember(name)
    return not (member and member.isFake)
end

-- Who to lean on about this check: the class it requires, narrowed to the ones
-- actually best placed to fix it. Named in the raid announce and whispered by
-- Shift-Left-Click, so both say the same thing about whose job this is.
--
-- Two narrowings, both the difference between a useful nudge and an annoying
-- one. A provider the scan says cannot cast it at all (a shadow priest who
-- never took Divine Spirit) is dropped outright. Then, where the buff has an
-- improvement talent, only the highest rank anybody here actually carries is
-- kept -- asking the rank-0 priest to re-cast over the rank-2 one's Fortitude
-- is asking for the wrong buff.
--
-- Unscanned ranks sort as -1, below every real rank, so they are used only when
-- nothing better is known about anybody; a check with no talent at all leaves
-- every provider tied, which whispers the whole class.
--
-- Nobody is filtered for being unreachable here: the announce names the raid's
-- providers whoever they are, yourself included, and it is the whisper that
-- then drops the ones there is no point sending to.
--
-- The second return says whether either narrowing actually picked somebody
-- out: an improved rank on top, or a spec that cannot cast it dropped. Without
-- that the list is just the whole class, which the announce leaves unsaid.
local function SuppliersForCheck(key, definition, options)
    local className = options.requiredClass or definition.className
    if not className or definition.selfSupplied then return {}, false end
    local best, candidates, dropped = nil, {}, false
    for _, name in ipairs(WhoDoesWhat.Assign.MembersOfClass(className)) do
        local rank = WhoDoesWhat:GetCoreBuffTalentSpecs(name, key)
        -- `false` is "scanned, and this spec cannot cast it".
        if rank ~= false then
            local value = type(rank) == "number" and rank or -1
            candidates[#candidates + 1] = { name = name, rank = value }
            if best == nil or value > best then best = value end
        else
            dropped = true
        end
    end
    local out = {}
    for _, candidate in ipairs(candidates) do
        if candidate.rank == best then out[#out + 1] = candidate.name end
    end
    table.sort(out)
    return out, dropped or (best or 0) > 0
end

-- `summary` followed by "-- Missing: <names>", the names as far as fit with an
-- "and N more" tail for the rest. nil when there is nobody left to name. A
-- finished bar is never announced at all (see canAnnounce), and inside a
-- combined paladin bar a paladin who is done has no line of their own.
local function AnnounceLine(summary, names, S)
    if #names == 0 then return nil end
    local limit = TooltipNameLimit()
    local budget = ANNOUNCE_BUDGET - #summary - 16
    local shown, used = {}, 0
    for _, name in ipairs(names) do
        if #shown >= limit then break end
        local text = AnnounceName(name, S)
        if used + #text + 2 > budget then break end
        used = used + #text + 2
        shown[#shown + 1] = text
    end
    local rest = #names - #shown
    local body = table.concat(shown, ", ")
    if rest > 0 then
        local more = S.ANNOUNCE_AND_MORE:format(rest)
        body = #shown > 0 and (body .. " " .. more) or more
    end
    return Fill(S.COVERAGE_MISSING, { summary = summary, names = body })
end

-- Shared with the paladin buff mail (Core.lua), so every line WDW sends out
-- about a check reads the same whichever window sent it.
local MAX_NAMED_MISSING = WhoDoesWhat.MAX_NAMED_MISSING

local function CoverageSummary(label, applied, total, S)
    return WhoDoesWhat:CoverageSummary(label, applied, total, S)
end

-- "Hewmongus (Might, Wisdom) -- 18/25 Applied (72%)". Which blessing each
-- raider is missing is deliberately left out -- the paladin knows their own
-- assignment, and naming it per raider turns one line into five.
local function AnnouncePaladinLine(paladin, coverage, S)
    local blessings = {}
    for _, buff in ipairs(paladin.buffs or {}) do
        local definition = WhoDoesWhat.PaladinBuffs[buff.key]
        blessings[#blessings + 1] = definition
            and WhoDoesWhat:DataText(definition, "name_short", S) or buff.key
    end
    local seen, names = {}, {}
    for _, cell in ipairs(coverage.missing or {}) do
        if not seen[cell.target] then
            seen[cell.target] = true
            names[#names + 1] = cell.target
        end
    end
    local label = AnnounceName(paladin.name, S)
    if #blessings > 0 then
        label = Fill(S.ANNOUNCE_PALADIN,
            { paladin = label, blessings = table.concat(blessings, ", ") })
    end
    local summary = CoverageSummary(label, coverage.correct, coverage.total, S)
    if #names == 0 or #names > MAX_NAMED_MISSING then return summary end
    return AnnounceLine(summary, names, S)
end

-- Recomputed at click time rather than read off the painted row: a combined
-- paladin bar carries one flattened list, and this wants it split back apart
-- per paladin. A click can afford the model call that a repaint could not.
local function AnnounceLines(row, S)
    local lines = {}
    if row.fold then
        -- A line per unfinished elixir, so each says who is missing which.
        for _, part in ipairs(row.fold.parts) do
            local coverage = part.coverage
            for _, line in ipairs(AnnounceLines({ buffKey = part.key,
                flagged = coverage.flagged, correct = coverage.correct,
                total = coverage.total }, S)) do
                lines[#lines + 1] = line
            end
        end
    elseif row.isPaladinRow then
        local Assign = WhoDoesWhat.Assign
        local plan = Assign.GetActivePaladinBuffPlan()
        local options = WhoDoesWhat:GetStatusBarCheckOptions("paladinBuffs")
        local _, _, byPaladin =
            Assign.ComputePaladinBuffCoverage(plan, options.hunterPets)
        for _, paladin in ipairs(Assign.ComputePaladinBuffSummary(plan)) do
            local coverage = byPaladin[paladin.name]
            -- The combined bar speaks for every paladin; one paladin's own row
            -- speaks only for them. Either way a paladin whose blessings are
            -- all up is skipped rather than announced as finished.
            if coverage and coverage.correct < coverage.total
                and (row.paladinName == nil
                    or row.paladinName == paladin.name) then
                local line = AnnouncePaladinLine(paladin, coverage, S)
                if line then lines[#lines + 1] = line end
            end
        end
    elseif row.buffKey then
        local definition = WhoDoesWhat.StatusBarChecks[row.buffKey]
        local names, named = {}, {}
        for _, entry in ipairs(row.flagged or {}) do
            -- Once each: a parted check (School Power) lists a mage per school.
            if not named[entry.name] then
                named[entry.name] = true
                names[#names + 1] = entry.name
            end
        end
        -- Nothing missing, nothing to say. The summary always has a number to
        -- print, so without this a finished check would announce itself as
        -- "25/25 Applied" where the old bare name list came out empty and sent
        -- nothing at all.
        if #names == 0 then return lines end
        local label = row.buffKey
        if definition then
            label = definition.announceNameKey
                and WhoDoesWhat:DataText(definition, "announceName", S)
                or WhoDoesWhat:DataText(definition, "name", S)
        end
        local line = CoverageSummary(label, row.correct or 0, row.total or 0, S)
        -- Named as what they are: after a forwards-counting fraction, a bare
        -- list behind a colon could as easily be read as the ones who have it.
        if #names <= MAX_NAMED_MISSING then
            line = AnnounceLine(line, names, S)
        end
        -- Who can fix it, on the same line -- but only when that is news. "Int
        -- missing -- Mages: <every mage>" tells the raid nothing it did not
        -- know; "Fortitude -- Priest: <the one with Improved>" does.
        if definition then
            local options = WhoDoesWhat:GetStatusBarCheckOptions(row.buffKey)
            local suppliers, narrowed =
                SuppliersForCheck(row.buffKey, definition, options)
            if narrowed and #suppliers > 0 then
                local className = options.requiredClass or definition.className
                local shown = {}
                for _, name in ipairs(suppliers) do
                    shown[#shown + 1] = AnnounceName(name, S)
                end
                line = Fill(S.ANNOUNCE_SUPPLIERS, { line = line,
                    class = ClassText(className, #shown > 1, S),
                    names = table.concat(shown, ", ") })
            end
        end
        lines[1] = line
    end
    return lines
end

local function SendAnnounce(lines, S)
    if #lines == 0 then return end
    local channel = IsInRaid() and "RAID" or (IsInGroup() and "PARTY" or nil)
    for i, line in ipairs(lines) do
        local text = S.CHAT_TAGGED:format(line)
        if not channel then
            -- Solo it has nowhere to go, but seeing it is how you check the
            -- wording before a raid does -- signature included, since that is
            -- part of what the raid would read.
            WhoDoesWhat:Print(text)
        elseif i == 1 then
            SendChatMessage(text, channel)
        else
            C_Timer.After((i - 1) * ANNOUNCE_STAGGER, function()
                SendChatMessage(text, channel)
            end)
        end
    end
end

-- The row as of right now rather than as of its last repaint. The backstop
-- sweep can be a few seconds behind, and a whisper telling somebody to eat
-- after they already have is worse than no whisper, so the group is rescanned
-- on the click. Paladin rows recompute from live state inside the whisper and
-- announce builders, so the rescan alone is enough for them; a core check
-- carries its own counts, which are rebuilt here.
local function FreshRow(row)
    WhoDoesWhat.BuffTracking:RefreshAll()
    if not row.buffKey and not row.fold then return row end
    local _, _, coverages = WhoDoesWhat.Assign.ComputeCoreRaidBuffCoverage()
    if row.fold then
        local parts = {}
        for _, part in ipairs(row.fold.parts) do
            for _, coverage in ipairs(coverages) do
                if coverage.key == part.key then
                    parts[#parts + 1] = { key = part.key,
                        statKey = part.statKey, coverage = coverage }
                end
            end
        end
        return { fold = { definition = row.fold.definition, parts = parts } }
    end
    for _, coverage in ipairs(coverages) do
        if coverage.key == row.buffKey then
            return {
                buffKey = row.buffKey,
                flagged = coverage.flagged,
                correct = coverage.correct,
                total = coverage.total,
            }
        end
    end
    return row
end

local function AnnounceRow(row)
    -- State rows (PallyPower, Action Items) have an optionsKey but no
    -- coverage, so they fall out here along with the debuffs.
    if not row or not row.canAnnounce then return end
    local S = WhoDoesWhat:ChatLocale()
    SendAnnounce(AnnounceLines(FreshRow(row), S), S)
end

-- ---------------------------------------------------------------------------
-- Whisper (Shift-Left-Click a row)
-- ---------------------------------------------------------------------------

-- A merged bar's whispers: one to each raider, naming every elixir they lack.
local function FoldWhispers(fold)
    local out, checksByName = {}, {}
    for _, part in ipairs(fold.parts) do
        local definition = WhoDoesWhat.StatusBarChecks[part.key]
        for _, entry in ipairs(part.coverage.flagged) do
            local name = entry.name
            local checks = checksByName[name]
            if not checks and CanWhisper(name) then
                checks = {}
                checksByName[name] = checks
                out[#out + 1] = { name = name, bare = true, msg = function(S)
                    local names = {}
                    for _, check in ipairs(checks) do
                        names[#names + 1] = WhoDoesWhat:DataText(check, "name", S)
                    end
                    return S.WHISPER_CHECK_YOURS:format(table.concat(names, ", "))
                end }
            end
            -- Once each: School Power lists a mage per school.
            if checks and checks[#checks] ~= definition then
                checks[#checks + 1] = definition
            end
        end
    end
    return out
end

-- What one row's whisper says, as MassWhisper entries.
--
-- Three shapes, because three different people can fix a row. A paladin row
-- reuses the Paladin Buffs section's own message verbatim, so a paladin hears
-- the same words whichever window nudged them. A self-supplied check (food)
-- has no provider to lean on, so everyone still missing it hears about it. And
-- everything else goes to the class that supplies it, carrying the same list
-- the raid announce would have carried.
local function RowWhispers(row)
    if row.fold then return FoldWhispers(row.fold) end
    local Assign = WhoDoesWhat.Assign
    if row.isPaladinRow then
        local all = Assign.CollectPaladinBuffWhispers()
        if not row.paladinName then return all end
        local out = {}
        for _, entry in ipairs(all) do
            if entry.name == row.paladinName then out[#out + 1] = entry end
        end
        return out
    end
    if not row.buffKey then return {} end
    local definition = WhoDoesWhat.StatusBarChecks[row.buffKey]
    if not definition then return {} end
    local options = WhoDoesWhat:GetStatusBarCheckOptions(row.buffKey)

    -- Per person, which of them is on the list: the hunter themselves, their
    -- pet (TBC pets eat too), or both -- so one whisper can say which.
    local missing, seen = {}, {}
    for _, entry in ipairs(row.flagged or {}) do
        local name = WhisperTarget(entry)
        if not seen[name] then
            seen[name] = {}
            missing[#missing + 1] = name
        end
        seen[name][entry.isPet and "pet" or "self"] = true
    end
    if #missing == 0 then return {} end

    local out = {}
    if definition.selfSupplied then
        for _, name in ipairs(missing) do
            if CanWhisper(name) then
                local who = seen[name]
                -- Worded in the recipient's language (MassWhisper).
                local function msg(S)
                    local check = WhoDoesWhat:DataText(definition, "name", S)
                    if who.self and who.pet then
                        return Fill(S.WHISPER_CHECK_BOTH,
                            { check = check, petCheck = check:lower() })
                    elseif who.pet then
                        return S.WHISPER_CHECK_PET:format(check)
                    end
                    return S.WHISPER_CHECK_YOURS:format(check)
                end
                out[#out + 1] = { name = name, bare = true, msg = msg }
            end
        end
        return out
    end
    -- The announce's own line, minus the supplier clause naming the person
    -- reading it: one wording for a check wherever it turns up. It names who
    -- is missing the buff, so a pet stays a pet here rather than folding into
    -- its owner the way the recipients above do.
    local flagged = {}
    for _, entry in ipairs(row.flagged or {}) do
        flagged[#flagged + 1] = entry.name
    end
    local function msg(S)
        local line = CoverageSummary(WhoDoesWhat:DataText(definition, "name", S),
            row.correct or 0, row.total or 0, S)
        if #flagged <= MAX_NAMED_MISSING then
            line = AnnounceLine(line, flagged, S) or line
        end
        return line
    end
    for _, name in ipairs(SuppliersForCheck(row.buffKey, definition, options)) do
        if CanWhisper(name) then
            out[#out + 1] = { name = name, bare = true, msg = msg }
        end
    end
    return out
end

local function WhisperRow(row)
    if not row or not row.canAnnounce then return end
    local whispers = RowWhispers(FreshRow(row))
    if #whispers == 0 then return end
    WhoDoesWhat.Assign.MassWhisper(whispers)
end


-- Modified clicks anywhere in the window are shortcuts to the buff views;
-- plain clicks stay with the rows themselves (the PallyPower row opens the
-- diff view). A row carries the check it draws (optionsKey), which is what
-- splits the two right-click shortcuts: on a row they act on that check, off
-- one they act on the window.
--
-- Shift-Right-Click opens the settings, matching the Paladin Bar, and the row
-- announce lives on the same chord over a row. Announce All is gone with the
-- header percentage it went with: "tell the raid about every check at once" is
-- a wall of text nobody asked twice for, and it sat on the shortcut a window
-- wants for its own settings.
--
-- Over a row the shift pair is the two ways to chase a buff -- quietly to the
-- people who can fix it, or out loud to the raid. The PallyPower row has
-- nothing to announce, so its Shift-Right-Click opens PallyPower's own
-- blessings window (`/pp blessings`) instead.
local function StatusBarsClick(self, button)
    local key = self and self.optionsKey
    if button == "RightButton" then
        if IsAltKeyDown() then
            if key and self.fold then
                -- Several checks, so the page that lists them all.
                WhoDoesWhat:OpenAddonSettingsView("Buffs")
            elseif key then
                WhoDoesWhat:OpenBuffTrackingOptions(key)
            end
        elseif IsShiftKeyDown() then
            if key == "pallyPower" then
                WhoDoesWhat:TogglePallyPowerBlessings()
            elseif key then
                AnnounceRow(self)
            else
                WhoDoesWhat:OpenAddonSettingsView("Status Bars")
            end
        end
    elseif button == "LeftButton" and IsShiftKeyDown() then
        if key then
            WhisperRow(self)
        else
            WhoDoesWhat:OpenBuffingGridView()
        end
    end
end

-- Shared with the Paladin Bar and the Shout Bar (WallhackUiKit.lua): the gold
-- shortcut hints are drawn a point below the body font everywhere.
local function AddHintLine(shortcut, action)
    UI.AddTooltipHint(GameTooltip, shortcut, action)
end

-- Same double-line shortcut layout the minimap button uses, grouped by
-- modifier: Alt does things to the window, Shift does things with what is in
-- it. The row shortcuts used to be listed here too, which meant reading four
-- lines about rows to find the two about the thing under the cursor -- they
-- live on the rows' own tooltips now, where they apply.
local function AddShortcutTooltipLines()
    GameTooltip:AddLine(" ")
    AddHintLine(L.HINT_SHIFT_LEFT_CLICK, L.MINIMAP_BUFFING_GRID)
    AddHintLine(L.HINT_SHIFT_RIGHT_CLICK, L.MINIMAP_SETTINGS)
end

local function RoleIcon(name)
    local roleId = WhoDoesWhat:GetAssignedRole(name)
    if roleId then
        local _, role = WhoDoesWhat:FindRoleById(roleId)
        if role and role.icon then return role.icon end
    end
    return paladinClass and paladinClass.classIcon
end

-- ---------------------------------------------------------------------------
-- Repaint skips
-- ---------------------------------------------------------------------------
--
-- This view repaints in full on every buff-tracking notify -- up to 10Hz in a
-- 40-man -- but most of what it paints does not move between those repaints.
-- Icons, names and row positions only change when a bar is added, removed or
-- reordered; what actually changes is the bar value, its colour and the
-- progress label.
--
-- Widget setters are C calls, and the positioning ones dirty the frame's
-- layout, so re-applying an unchanged value is not free. These remember what
-- was last applied and skip the call when it has not moved. The cached value
-- lives on the widget, so a pooled row that is hidden and re-shown keeps it --
-- which is correct: hiding a frame does not discard its texture or its point.
local function SetTextCached(fontString, text)
    if fontString.paintedText == text then return end
    fontString.paintedText = text
    fontString:SetText(text)
end

local function SetTextureCached(texture, path)
    if texture.paintedTexture == path then return end
    texture.paintedTexture = path
    texture:SetTexture(path)
end

-- Rows are stacked from the top of the content area, so a row's position is
-- entirely its offset. Re-pointing every row on every repaint was invalidating
-- the whole frame's layout several times a second for no visual change.
local function SetRowOffsetCached(row, offset)
    if row.paintedOffset == offset then return end
    row.paintedOffset = offset
    row:ClearAllPoints()
    row:SetPoint("TOPLEFT", view, "TOPLEFT", INSET + PAD, -offset)
end

-- The styles LibCustomGlow does not cover: a backing plate that shows as a
-- border, and the pair of arrows a nameplate wears on its sides when it has
-- your threat. The plate goes *behind* the row rather than on top of it, so it
-- never sits over the icon or the text, and two highlighted neighbours merge
-- into one band instead of stacking into a double-width line.
local OUTLINE_TH = 1
local ARROW_W = 12
-- The wings sit in the window's margin, and at the old 2px they read as part
-- of the row's border rather than as something pointing at it.
local ARROW_GAP = 6
local PULSE_SECONDS = 0.6
local PULSE_MIN_ALPHA = 0.2
-- The bob is a position change only: the wings drift out and back in and never
-- fade, so the row stays equally readable at both ends of the swing.
local BOB_SECONDS = 0.7
local BOB_PX = 5
-- Wings beside a bar's square icon, as a share of the icon's bordered height.
local WING_ICON_SCALE = 0.75
-- Extra reach on each side of the two button-glow styles, so the halo clears
-- the row by a pixel rather than sitting right on its edge.
local GLOW_PAD = 1

-- One colour for every style, so the setting is "what colour is the highlight"
-- rather than one answer per effect. The default is LibCustomGlow's own yellow,
-- which is what the spinning styles were already drawn in.
-- Only reached if the setting is somehow missing -- the profile default in
-- Core.lua is the real answer, and this is the same amber.
local DEFAULT_HIGHLIGHT_COLOR = { r = 0.949, g = 0.71, b = 0 }

function WhoDoesWhat:GetStatusBarHighlightColor()
    local c = WhoDoesWhat.db.profile.settings.statusBarHighlightColor
        or DEFAULT_HIGHLIGHT_COLOR
    return c.r, c.g, c.b
end

-- Every style is drawn in a colour the caller names, so the one set of looks
-- serves the status bars, the shout bar and the buffing bar without any of
-- them owning the palette. `color` is an {r,g,b} table -- the shape the profile
-- saves -- or nil for the status bars' own setting.
local function ResolveColor(color)
    if color then return color.r, color.g, color.b end
    return WhoDoesWhat:GetStatusBarHighlightColor()
end

-- LibCustomGlow wants {r,g,b,a}, and it keeps the table it is handed on the
-- running effect and reads it again later -- so this hands out a fresh one
-- rather than a shared table that would recolour effects already up.
local function HighlightColor(color)
    local r, g, b = ResolveColor(color)
    return { r, g, b, 1 }
end

-- The nameplate side arrows are atlas art, and not every client that runs
-- this addon has that atlas. Where it is missing, the spellbook page arrows
-- stand in: they have shipped since vanilla and read the same way at 12px.
local ARROW_ATLASES = {
    left = { "nameplates-target-arrow-left", "NamePlate-Target-Arrow-Left" },
    right = { "nameplates-target-arrow-right", "NamePlate-Target-Arrow-Right" },
}
local ARROW_FALLBACK = {
    left = "Interface\\Buttons\\UI-SpellbookIcon-NextPage-Up",
    right = "Interface\\Buttons\\UI-SpellbookIcon-PrevPage-Up",
}

local function SetArrowArt(tex, side)
    local info = C_Texture and C_Texture.GetAtlasInfo
    if info then
        for _, atlas in ipairs(ARROW_ATLASES[side]) do
            if info(atlas) then
                tex:SetAtlas(atlas)
                return
            end
        end
    end
    -- The page arrows point outward from their own frame, so each one takes
    -- the file for the opposite side to end up pointing at the row.
    tex:SetTexture(ARROW_FALLBACK[side])
end

-- Parented to the row's parent rather than the row, one frame level below it:
-- a child frame always draws above its parent's own textures, so the only way
-- to get underneath the bar is to be its sibling. Rows sit at ROW_LEVEL above
-- the window precisely to leave that level free. Anchoring is unaffected by
-- parentage, so the plate still tracks the row.
local function EnsurePlate(frame)
    local plate = frame.wdwPlate
    if plate then return plate end

    plate = CreateFrame("Frame", nil, frame:GetParent())
    plate:SetPoint("TOPLEFT", frame, "TOPLEFT", -OUTLINE_TH, OUTLINE_TH)
    if frame.iconHost then
        -- An icon host is exactly the box to ring, and it changes size with the
        -- bar's icon size setting, so it is followed rather than measured.
        plate:SetPoint("BOTTOMRIGHT", frame, "BOTTOMRIGHT", OUTLINE_TH, -OUTLINE_TH)
    else
        -- Bottom-anchored to the bar's height rather than the row's: a row is a
        -- pixel taller than the bar it draws, and squaring the plate off on the
        -- row would leave a fatter band under the bar than over it.
        plate:SetPoint("BOTTOMRIGHT", frame, "TOPRIGHT",
            OUTLINE_TH, -(math.min(BAR_H, frame:GetHeight()) + OUTLINE_TH))
    end

    plate.fill = plate:CreateTexture(nil, "BACKGROUND")
    plate.fill:SetAllPoints()

    local pulse = plate:CreateAnimationGroup()
    pulse:SetLooping("BOUNCE")
    local fade = pulse:CreateAnimation("Alpha")
    fade:SetDuration(PULSE_SECONDS)
    fade:SetFromAlpha(1)
    fade:SetToAlpha(PULSE_MIN_ALPHA)
    plate.pulse = pulse

    plate:Hide()
    frame.wdwPlate = plate
    return plate
end

local function StartPlate(frame, pulsing, color)
    local plate = EnsurePlate(frame)
    plate:SetFrameLevel(math.max(0, frame:GetFrameLevel() - 1))
    plate.fill:SetColorTexture(ResolveColor(color))
    plate.pulse:Stop()
    plate:SetAlpha(1)
    plate:Show()
    if pulsing then plate.pulse:Play() end
end

local function StopPlate(frame)
    local plate = frame.wdwPlate
    if not plate then return end
    plate.pulse:Stop()
    plate:Hide()
end

-- Each wing is its own frame so the bob can be a Translation on the frame --
-- animating a bare texture needs SetTarget, which not every client this addon
-- runs on has.
local function EnsureWings(frame)
    local overlay = frame.wdwHighlight
    if overlay then return overlay end

    overlay = CreateFrame("Frame", nil, frame)
    overlay:SetAllPoints(frame)
    overlay:SetFrameLevel(frame:GetFrameLevel() + 4)

    overlay.wings = {}
    for _, side in ipairs({ "left", "right" }) do
        local wing = CreateFrame("Frame", nil, overlay)
        local tex = wing:CreateTexture(nil, "OVERLAY")
        tex:SetAllPoints()
        SetArrowArt(tex, side)
        wing.tex = tex

        local bob = wing:CreateAnimationGroup()
        bob:SetLooping("BOUNCE")
        local move = bob:CreateAnimation("Translation")
        move:SetDuration(BOB_SECONDS)
        move:SetOffset(side == "left" and -BOB_PX or BOB_PX, 0)
        move:SetSmoothing("IN_OUT")
        wing.bob = bob

        overlay.wings[side] = wing
    end
    -- Outside the row on both sides: the row itself is already full of text,
    -- and this is the empty margin the nameplate arrows would use.
    overlay.wings.left:SetPoint("RIGHT", overlay, "LEFT", -ARROW_GAP, 0)
    overlay.wings.right:SetPoint("LEFT", overlay, "RIGHT", ARROW_GAP, 0)

    local pulse = overlay:CreateAnimationGroup()
    pulse:SetLooping("BOUNCE")
    local fade = pulse:CreateAnimation("Alpha")
    fade:SetDuration(PULSE_SECONDS)
    fade:SetFromAlpha(1)
    fade:SetToAlpha(PULSE_MIN_ALPHA)
    overlay.pulse = pulse

    overlay:Hide()
    frame.wdwHighlight = overlay
    return overlay
end

-- `only` names the single side to show, or is nil for the pair.
local function StartWings(frame, motion, only, color)
    local overlay = EnsureWings(frame)
    -- Wings are square and track the row's height, which changes with the
    -- window's scale, so size them at start rather than once at creation.
    local height = frame:GetHeight()
    -- Beside a square icon the full height reads taller than the icon itself.
    if frame.iconHost then height = height * WING_ICON_SCALE end
    height = math.max(8, math.floor(height + 0.5))
    local r, g, b = ResolveColor(color)
    for side, wing in pairs(overlay.wings) do
        wing:SetShown(only == nil or only == side)
        wing:SetSize(ARROW_W, height)
        wing.tex:SetVertexColor(r, g, b)
        wing.bob:Stop()
        if motion == "bob" then wing.bob:Play() end
    end
    overlay.pulse:Stop()
    overlay:SetAlpha(1)
    overlay:Show()
    if motion == "pulse" then overlay.pulse:Play() end
end

local function StopWings(frame)
    local overlay = frame.wdwHighlight
    if not overlay then return end
    overlay.pulse:Stop()
    for _, wing in pairs(overlay.wings) do wing.bob:Stop() end
    overlay:Hide()
end

-- Spinning dashes are spaced around the row's perimeter, so a fixed count that
-- looks right at 220px reads as a handful of lonely specks at 500px, and a
-- fixed loop time means the same lap over a longer track -- the dashes race
-- away as the window widens. Count comes from the perimeter and the loop time
-- comes from the perimeter too, which holds the dashes at one speed in pixels
-- per second whatever the window is doing.
local SPIN_SPACING = 9
local SPIN_LENGTH_RATIO = 0.3
local SPIN_SPEED = 38
-- The ceiling is a cost, not a look: every dash is a texture the library
-- re-points twice a frame, so a very wide window spreads them a little rather
-- than putting eighty more of them on each highlighted row.
local SPIN_MIN_N, SPIN_MAX_N = 16, 80

local function StartSpin(frame, color)
    local width, height = frame:GetSize()
    local perimeter = 2 * (width + height)
    local n = math.floor(perimeter / SPIN_SPACING + 0.5)
    n = math.max(SPIN_MIN_N, math.min(SPIN_MAX_N, n))
    local length = math.max(3,
        math.floor(perimeter / n * SPIN_LENGTH_RATIO + 0.5))
    LCG.PixelGlow_Start(frame, HighlightColor(color), n, SPIN_SPEED / perimeter,
        length, 1, nil, nil, nil, nil, 4)
    TimeGlow(frame._PixelGlow, "glow.spin")
end

-- LibCustomGlow's button glow is the spell-activation art plus a ring of
-- marching ants. The ants are the only part of it that keeps moving, so the
-- still version is the same effect with them hidden. The library installs the
-- script that crawls them when it takes a frame from its pool and not when it
-- re-uses one already on the row, so whatever we do to that script has to be
-- redone on every start (below). Frame level 0 puts the whole thing at the
-- row's own level, under every child frame the row draws its icon and its
-- text on.
--
-- The ants are a flipbook, and the frequency sets how often it steps (the
-- library waits 0.0025 / frequency seconds a frame). Lower is calmer.
local GLOW_ANTS_FREQUENCY = 0.2

-- That every-frame script is Lua per glow per frame -- a dozen glows at 60fps
-- is ~700 calls a second (/wdw perf glow.button) -- so it comes off every glow
-- we start. A still glow needs nothing: its ants are hidden and the script
-- only re-set an alpha. A moving glow gets its ants stepped by the client
-- instead, through a FlipBook animation over the same sheet: 22 cells of 48px
-- on the 256px IconAlertAnts sheet, five to a row. Not at the pace the
-- library's numbers say (a cell per 0.25 / frequency * 0.01 seconds, the whole
-- sheet in under 0.3s): Blizzard's stepper throws away the frame it advances
-- on, so in game the ants step about every other frame, and the flipbook at
-- the nominal pace looked twice too fast. ANTS_SECONDS is the knob.
--
-- Lost with the script: the library dims a glow to half over a cooldown past
-- 3 seconds, which only a mana gem on the Buff Checklist ever had.
local ANTS_CELLS, ANTS_CELL_PX, ANTS_PER_ROW = 22, 48, 5
-- One trip round the sheet; higher is slower.
local ANTS_SECONDS = 0.6

-- The library's script, kept from the first glow it starts: the fallback for
-- a client with no FlipBook animation.
local libraryAntsUpdate = nil

-- The client-run flipbook on this glow's ants, made once per pooled glow frame
-- and kept on it; nil where the client can't make one.
local function AntsFlipbook(glow)
    if glow.wdwAnts ~= nil then return glow.wdwAnts or nil end
    glow.wdwAnts = false
    local group = glow.ants.CreateAnimationGroup and glow.ants:CreateAnimationGroup()
    if not group then return nil end
    local ok, anim = pcall(group.CreateAnimation, group, "FlipBook")
    if not (ok and anim and anim.SetFlipBookFrames and anim.SetFlipBookFrameWidth) then
        return nil
    end
    anim:SetFlipBookRows(math.ceil(ANTS_CELLS / ANTS_PER_ROW))
    anim:SetFlipBookColumns(ANTS_PER_ROW)
    anim:SetFlipBookFrames(ANTS_CELLS)
    anim:SetFlipBookFrameWidth(ANTS_CELL_PX)
    anim:SetFlipBookFrameHeight(ANTS_CELL_PX)
    anim:SetDuration(ANTS_SECONDS)
    group:SetLooping("REPEAT")
    glow.wdwAnts = group
    return group
end

local function StartButtonGlow(frame, animated, color)
    LCG.ButtonGlow_Start(frame, HighlightColor(color), GLOW_ANTS_FREQUENCY, 0)
    local glow = frame._ButtonGlow
    if not glow then return end
    -- Set again on every glow the library takes from its pool, so taken off
    -- again on every start rather than once per frame.
    local script = glow:GetScript("OnUpdate")
    if script and not timedGlowScripts[script] then
        libraryAntsUpdate = libraryAntsUpdate or script
    end
    local flipbook = animated and AntsFlipbook(glow)
    if flipbook then
        glow:SetScript("OnUpdate", nil)
        if not flipbook:IsPlaying() then
            glow.ants:SetTexCoord(0, 1, 0, 1)
            flipbook:Play()
        end
    elseif animated then
        if not script and libraryAntsUpdate then
            glow:SetScript("OnUpdate", libraryAntsUpdate)
        end
        TimeGlow(glow, "glow.button")
    else
        glow:SetScript("OnUpdate", nil)
        if glow.wdwAnts then glow.wdwAnts:Stop() end
    end
    glow.ants:SetShown(animated)
    -- The library sizes this at a flat 1.4x of the frame it is handed and takes
    -- no argument for more. A status row is short, so 1.4x of it is a thinner
    -- halo than the same effect wears on a square action button; the extra
    -- reach is re-anchored on afterwards. The art inside is sized from the
    -- frame by the library's own animation, which re-reads it as it finishes.
    local w, h = frame:GetSize()
    glow:ClearAllPoints()
    glow:SetPoint("TOPLEFT", frame, "TOPLEFT",
        -(w * 0.2 + GLOW_PAD), h * 0.2 + GLOW_PAD)
    glow:SetPoint("BOTTOMRIGHT", frame, "BOTTOMRIGHT",
        w * 0.2 + GLOW_PAD, -(h * 0.2 + GLOW_PAD))
    glow.ants:SetSize((w * 1.4 + GLOW_PAD * 2) * 0.85,
        (h * 1.4 + GLOW_PAD * 2) * 0.85)
end

-- The row highlight ("some of these are missing") as a set of named looks, so
-- the effect is a setting rather than a hard-coded call. Each entry starts and
-- stops exactly one effect; the frame remembers which style is running so
-- changing the setting restarts it in place instead of leaving the old
-- animation attached. Names are string keys, read through
-- HighlightStyleLabel once the player's Language is known.
local HIGHLIGHT_STYLES = {
    spin = {
        labelKey = "HIGHLIGHT_SPIN",
        Start = StartSpin,
        Stop = function(r) LCG.PixelGlow_Stop(r) end,
    },
    glow = {
        labelKey = "HIGHLIGHT_GLOW",
        Start = function(r, c) StartButtonGlow(r, false, c) end,
        Stop = function(r) LCG.ButtonGlow_Stop(r) end,
    },
    flash = {
        labelKey = "HIGHLIGHT_SPINNING_GLOW",
        Start = function(r, c) StartButtonGlow(r, true, c) end,
        Stop = function(r) LCG.ButtonGlow_Stop(r) end,
    },
    outline = {
        labelKey = "HIGHLIGHT_OUTLINE",
        Start = function(r, c) StartPlate(r, false, c) end,
        Stop = StopPlate,
    },
    outlinePulse = {
        labelKey = "HIGHLIGHT_PULSING_OUTLINE",
        Start = function(r, c) StartPlate(r, true, c) end,
        Stop = StopPlate,
    },
    none = {
        labelKey = "HIGHLIGHT_NONE",
        Start = function() end,
        Stop = function() end,
    },
}
local HIGHLIGHT_STYLE_ORDER = {
    "spin", "glow", "flash", "outline", "outlinePulse",
}

-- Nine wing styles is three motions against three choices of which side wears
-- them, and writing them out is nine near-identical entries. Built instead, in
-- the order they read in the dropdown: each motion, then that motion on one
-- side at a time.
local WING_MOTIONS = {
    { key = "arrows", labelKey = "HIGHLIGHT_WINGS" },
    { key = "arrowsPulse", labelKey = "HIGHLIGHT_PULSING_WINGS", motion = "pulse" },
    { key = "arrowsBob", labelKey = "HIGHLIGHT_BOBBING_WINGS", motion = "bob" },
}
local WING_SIDES = {
    {},
    { key = "Left", sideKey = "HIGHLIGHT_LEFT_SIDE", side = "left" },
    { key = "Right", sideKey = "HIGHLIGHT_RIGHT_SIDE", side = "right" },
}
for _, kind in ipairs(WING_MOTIONS) do
    for _, side in ipairs(WING_SIDES) do
        local key = kind.key .. (side.key or "")
        HIGHLIGHT_STYLES[key] = {
            labelKey = kind.labelKey,
            sideKey = side.sideKey,
            -- Drawn out beside the frame, so a surface without room to either
            -- side of each icon (the Buff Checklist's grid) can leave these out.
            wings = true,
            Start = function(r, c)
                StartWings(r, kind.motion, side.side, c)
            end,
            Stop = StopWings,
        }
        table.insert(HIGHLIGHT_STYLE_ORDER, key)
    end
end
table.insert(HIGHLIGHT_STYLE_ORDER, "none")
-- Anything saved under a key that has since been dropped falls back to this.
local DEFAULT_HIGHLIGHT_STYLE = "flash"

function WhoDoesWhat:GetStatusBarHighlightStyles()
    return HIGHLIGHT_STYLES, HIGHLIGHT_STYLE_ORDER, DEFAULT_HIGHLIGHT_STYLE
end

-- A style's name as the dropdowns show it: "Pulsing wings (right)".
function WhoDoesWhat:HighlightStyleLabel(key)
    local style = HIGHLIGHT_STYLES[key] or HIGHLIGHT_STYLES[DEFAULT_HIGHLIGHT_STYLE]
    local label = L[style.labelKey]
    return style.sideKey and L[style.sideKey]:format(label) or label
end

-- The styles are drawn for a status row, whose art lives on child frames above
-- it: a glow parented to the row sits under that art, and a plate one level
-- down sits under the row. A bar's square button draws its icon on itself, so
-- the same glow lands over the icon, and the plate lands under the button's
-- black edge, cut to a row's height.
--
-- The host is what a bar highlights instead: an empty sibling exactly over the
-- button, whose icon and edge sit inside it, a level under the button, with a
-- free level under that
-- for the plate. The glows draw beneath the icon, the plate rings the edge, and
-- the dashes and wings, which draw levels above whatever they are given, still
-- come out on top. It mirrors the button's shown state. Call it when the button
-- is made: raising a secure button's level is refused in combat.
function WhoDoesWhat:CreateIconHighlightHost(btn)
    local parent = btn:GetParent()
    local base = parent:GetFrameLevel()
    btn:SetFrameLevel(base + 3)
    local host = CreateFrame("Frame", nil, parent)
    host:SetAllPoints(btn)
    host:SetFrameLevel(base + 2)
    host.iconHost = true
    -- Every style measures its frame as it starts, so a new icon size would
    -- leave a running one drawn for the old: it is rebuilt at the new size.
    host:SetScript("OnSizeChanged", function(self)
        local style = self.glowStyle
        if not style then return end
        HIGHLIGHT_STYLES[style].Stop(self)
        HIGHLIGHT_STYLES[style].Start(self, self.glowColor)
    end)
    local function Mirror() host:SetShown(btn:IsShown()) end
    hooksecurefunc(btn, "Show", Mirror)
    hooksecurefunc(btn, "Hide", Mirror)
    hooksecurefunc(btn, "SetShown", Mirror)
    Mirror()
    btn.highlightHost = host
    return host
end

-- Style and colour are both read at start and baked into the running effect,
-- so a change to either has to tear the old one down -- hence the pair of
-- stamps on the frame rather than just the style name.
local function ColorStamp(color)
    if not color then return "" end
    return color.r .. "," .. color.g .. "," .. color.b
end

-- `styleKey` names one specific style rather than the saved one: the settings
-- preview uses it, and so does any bar that keeps its own style setting.
-- `color` is an {r,g,b} table, or nil for the status bars' own colour.
function WhoDoesWhat:ApplyStatusBarHighlight(frame, shown, styleKey, color)
    if not LCG then return end
    if not styleKey then
        styleKey = WhoDoesWhat.db.profile.settings.statusBarHighlightStyle
    end
    if not HIGHLIGHT_STYLES[styleKey] then
        styleKey = DEFAULT_HIGHLIGHT_STYLE
    end
    local stamp = ColorStamp(color)
    local running = frame.glowStyle
    if running and (not shown or running ~= styleKey
        or frame.glowColorStamp ~= stamp) then
        HIGHLIGHT_STYLES[running].Stop(frame)
        frame.glowStyle, frame.glowColorStamp, frame.glowColor = nil, nil, nil
    end
    if shown and not frame.glowStyle then
        HIGHLIGHT_STYLES[styleKey].Start(frame, color)
        frame.glowStyle, frame.glowColorStamp, frame.glowColor = styleKey, stamp, color
    end
end

-- Every style is sized and coloured for the row it sits on at the moment it
-- starts, so a drag that is still moving would have to tear them all down and
-- build them again each frame. They go away for the length of the drag instead
-- and come back once the width has settled. `glowWanted` is what the last
-- repaint asked for, kept so the resume knows which rows to light again.
local highlightsSuspended = false

local function SetRowGlow(row, shown)
    row.glowWanted = shown or nil
    WhoDoesWhat:ApplyStatusBarHighlight(row, shown and not highlightsSuspended)
end

local function RefreshRowGlows()
    if not view then return end
    local function apply(row)
        WhoDoesWhat:ApplyStatusBarHighlight(row, false)
        if row.glowWanted and not highlightsSuspended then
            WhoDoesWhat:ApplyStatusBarHighlight(row, true)
        end
    end
    for _, row in ipairs(view.rows or {}) do apply(row) end
    for _, row in pairs(view.stateRows or {}) do apply(row) end
end

-- The colour picker's live preview: restart whatever is running so it picks
-- the new colour up on the way back in.
function WhoDoesWhat:RefreshStatusBarHighlights()
    RefreshRowGlows()
end

local function SuspendRowGlows(suspend)
    if highlightsSuspended == suspend then return end
    highlightsSuspended = suspend
    RefreshRowGlows()
end

-- ---------------------------------------------------------------------------
-- Row tooltips
-- ---------------------------------------------------------------------------

-- Names are shown the way the raid says them: no realm suffix, and a hunter
-- pet by its own name with its owner behind it.
local function ShortTargetName(name)
    return WhoDoesWhat:DisplayName(name)
end

local function ColoredName(name, classInfo)
    return "|cff" .. ((classInfo and classInfo.colorHex) or "FFFFFF")
        .. ShortTargetName(name) .. "|r"
end

-- Tooltip icon size, shared by the blessing icon and the pet marker so a pet
-- line reads as one strip of icons rather than two mismatched ones.
local TOOLTIP_ICON = 14

-- The header line is drawn in the larger header font, so its icon is sized to
-- that rather than to the name lines below it.
local TOOLTIP_HEADER_ICON = 16

-- A hunter pet carries its owner's class colour and (on the blessing rows) a
-- name that is the pet's own, so nothing in the line says "pet" by itself.
-- This marker does: it rides directly after the blessing icon, or in front of
-- the name on the rows that have no icon of their own. Empty for everyone
-- else, so call sites can concatenate it unconditionally.
local function PetIconMarkup(isPet)
    if not isPet then return "" end
    local role = WhoDoesWhat.HunterPetRole
    return role and WhoDoesWhat:RoleIconMarkup(role.icon, TOOLTIP_ICON) or ""
end

local function LocalPlayerKey()
    return WhoDoesWhat:PlayerKey()
end

local function IsLocalPlayerName(name)
    return name ~= nil and name == LocalPlayerKey()
end

-- The local player's class as WhoDoesWhat names it ("Priest"). A character
-- can't change class mid-session, so this is resolved once.
local localClassName
local function LocalClassName()
    if localClassName == nil then
        local _, token = UnitClass("player")
        localClassName = false
        for _, classInfo in ipairs(WhoDoesWhat.Classes) do
            if token and classInfo.name:upper() == token then
                localClassName = classInfo.name
                break
            end
        end
    end
    return localClassName
end

-- Flagged lists mix raiders with hunter pets, which ride in as "Owner's Pet".
-- A pet counts as its owner's own row, since the owner is who feeds it.
local function IsLocalPlayerEntry(entry)
    return IsLocalPlayerName(entry.name:match("^(.+)'s Pet$") or entry.name)
end

-- "Glow when responsible": the local player's class is the one that supplies
-- this buff and somebody in the group is still without it. Where the check
-- only counts the best available rank, the raid's top-rank provider is the one
-- being asked -- a weaker caster overwriting them would not move the bar, so
-- their row stays quiet.
local function ResponsibleForCheck(key, definition, options, coverage)
    if not options.responsibleGlow or options.negative then return false end
    if not WhoDoesWhat:StatusBarOptionOffered(definition, "responsibleGlow") then
        return false
    end
    -- Food and its like: nobody else can cast it for you, so there is no class
    -- to be. Responsibility is simply still being on the list yourself -- or
    -- your pet being, which is the same errand.
    if definition.selfSupplied then
        for _, entry in ipairs(coverage.flagged or {}) do
            if IsLocalPlayerEntry(entry) then return true end
        end
        return false
    end
    -- The check's "Requires Class" is the whole definition of whose job this
    -- is; clearing it leaves nobody in particular on the hook.
    if not options.requiredClass
        or options.requiredClass ~= LocalClassName() then
        return false
    end
    if coverage.total == 0 or coverage.correct >= coverage.total then
        return false
    end
    -- On a gated check being the class is not enough -- the talent that grants
    -- the spell is what puts you on the hook, and a shadow priest who never
    -- took Divine Spirit cannot cast it however many people are missing it.
    -- "Allow offspec responsibility" decides whether the talent sitting in
    -- your other spec still counts: on by default, because a respec is a real
    -- answer in a raid where nobody has it in the spec they are standing in.
    local mine
    if definition.requiredTalent then
        local offspec
        mine, offspec =
            WhoDoesWhat:GetCoreBuffTalentSpecs(LocalPlayerKey(), key)
        if mine == false then
            -- Not while somebody can simply cast it: they are already the one
            -- glowing, and asking a second priest to respec on top of that is
            -- noise. Only when the raid's whole answer is a respec.
            if not options.offspecResponsible or coverage.mainProvider
                or type(offspec) ~= "number" then
                return false
            end
            mine = offspec
        end
    end
    if coverage.bestRank == nil then return true end
    if mine == nil then
        mine = WhoDoesWhat:GetCoreBuffTalent(LocalPlayerKey(), key)
    end
    return type(mine) == "number" and mine >= coverage.bestRank
end

-- "Glow when some missing": a different question from responsibility. The
-- check has almost landed -- a lust that reached all but a couple of raiders,
-- because they were dead when it went out and have been brezzed since, or
-- because a shadowfiend was summoned after it. Below the threshold nothing has
-- happened yet and a glow would only nag; at full coverage there is nothing
-- left to cast. In between is the one cast worth telling somebody about.
local PARTIAL_GLOW_RATIO = 0.8

local function PartialGlowForCheck(definition, options, coverage)
    if not definition.partialGlow or not options.partialGlow then return false end
    if coverage.total == 0 or coverage.correct >= coverage.total then
        return false
    end
    if coverage.correct / coverage.total < PARTIAL_GLOW_RATIO then return false end
    -- Off by default: anyone can see that a lust missed people, but only the
    -- class that supplies it can answer, so the narrow reading is offered too.
    if options.partialGlowOnlyClass then
        return options.requiredClass ~= false
            and options.requiredClass == LocalClassName()
    end
    return true
end

-- A hunter pet rides the paladin plan as a warrior; colour it as its owner's
-- class instead, which is how the rest of the UI shows pets.
local function TargetClassInfo(target, planClassName)
    if target:match("'s Pet$") then return classByName.Hunter end
    return planClassName and classByName[planClassName] or nil
end

local function ProgressHex(correct, total, negative)
    if total == 0 then return "999999" end
    if negative and correct == 0 or (not negative and correct >= total) then
        return "4dff4d"
    end
    if negative and correct >= total or (not negative and correct == 0) then
        return "ff4d4d"
    end
    return "ffd133"
end

-- Only the numbers that carry the state are coloured -- how many are done and
-- the percentage -- so "of N" stays white and the eye lands on the two that
-- matter.
local function AddProgressLine(correct, total, negative)
    local percent = total > 0 and math.floor(correct / total * 100 + 0.5) or 0
    local hex = "|cff" .. ProgressHex(correct, total, negative)
    GameTooltip:AddLine(Fill(L.STATUS_PROGRESS, { applied = hex .. correct .. "|r",
        total = total, percent = hex .. percent .. "%|r" }), 1, 1, 1)
end

-- Where a best-rank requirement is in force, one number can't tell the story:
-- somebody carrying a weaker Fortitude is in a different place from somebody
-- carrying none. The headline keeps the fraction; the lines under it are plain
-- head counts of who is still owed a cast, since those are shortfalls rather
-- than progress and a second denominator only muddies the first. Three ways to
-- fall short, each its own line: too weak a cast, a cast from somebody the
-- raid loses on the pull, and nothing at all.
local function AddSplitProgressLines(correct, anyCorrect, outside, total)
    local percent = math.floor(correct / total * 100 + 0.5)
    GameTooltip:AddLine("|cff4dff4d" .. Fill(L.STATUS_BEST_BUFF,
        { applied = correct, total = total, percent = percent }) .. "|r", 1, 1, 1)
    local weaker = anyCorrect - correct - outside
    if weaker > 0 then
        GameTooltip:AddLine("|cffffd133" .. L.STATUS_WEAKER_BUFF:format(weaker)
            .. "|r", 1, 1, 1)
    end
    if outside > 0 then
        GameTooltip:AddLine("|cff909090" .. L.STATUS_UNKNOWN_BUFF:format(outside)
            .. "|r", 1, 1, 1)
    end
    if anyCorrect < total then
        GameTooltip:AddLine("|cffff4d4d" .. L.STATUS_MISSING_BUFF:format(
            total - anyCorrect) .. "|r", 1, 1, 1)
    end
end

-- Your own row leads the list. A truncated list of two dozen names is a poor
-- way to answer "do I still need to eat", and on a self-supplied check that is
-- the only question the row asks. Everyone else keeps roster order.
local function SelfFirst(entries)
    local mine, rest = {}, {}
    for _, entry in ipairs(entries) do
        local bucket = IsLocalPlayerEntry(entry) and mine or rest
        bucket[#bucket + 1] = entry
    end
    if #mine == 0 then return entries end
    -- Owner above pet, whichever order the roster walk found them in.
    table.sort(mine, function(a, b) return not a.isPet and b.isPet == true end)
    for _, entry in ipairs(rest) do mine[#mine + 1] = entry end
    return mine
end

-- The actionable end of every tooltip: who still needs attention. `Format`
-- turns one entry into its line, so the paladin rows can lead with the
-- blessing icon while the raid-buff rows are just names.
local function AddEntryLines(entries, Format)
    local limit = TooltipNameLimit()
    local shown = #entries < limit and #entries or limit
    for i = 1, shown do
        local text, right = Format(entries[i])
        if right then
            GameTooltip:AddDoubleLine(text, right, 1, 1, 1, 0.6, 0.6, 0.6)
        else
            GameTooltip:AddLine(text, 1, 1, 1)
        end
    end
    if shown < #entries then
        GameTooltip:AddLine(L.AND_MORE:format(#entries - shown),
            0.6, 0.6, 0.6)
    end
end

-- The people to ask for this buff: the best-talented casters still in the
-- group, or everyone of the class while no ranks have been scanned. The rank
-- rides along so a raid-wide 0/2 is obvious; the full breakdown of who has
-- what stays in the Buffing Grid's column headers.
--
-- Providers arrive main-spec first and rank-descending within that, so the
-- first available one with a known rank is the caster to ask -- and whether
-- that caster is a main-spec or an offspec entry decides which of the two
-- pools the rest of the list is drawn from. A priest who would have to respec
-- for Divine Spirit is never listed alongside one who has it now, however good
-- their inactive spec looks.
local function AddProviderLines(key, definition)
    local talent = definition.improvedTalent
    if not talent then return end
    local providers = WhoDoesWhat.Assign.ComputeCoreBuffProviders(key)
    local best, bestOffspec
    for _, provider in ipairs(providers) do
        if provider.available and provider.rank ~= nil then
            best, bestOffspec = provider.rank, provider.offspec == true
            break
        end
    end
    local classInfo = classByName[definition.className]
    local matches = {}
    for _, provider in ipairs(providers) do
        if provider.available and provider.rank == best
            and (provider.offspec == true) == bestOffspec then
            matches[#matches + 1] = provider.name
        end
    end
    -- Nobody has spent a point, so every caster of the class is the same cast.
    -- A column of names all reading (0/5) says less than the class name does.
    -- Never on the offspec pool: there "any Priest" is exactly what it is not.
    if best == 0 and not bestOffspec and #matches > 1 then
        GameTooltip:AddLine("|cff" .. ((classInfo and classInfo.colorHex)
            or "FFFFFF") .. L.STATUS_ANY_CLASS:format(classInfo and classInfo.label
            or definition.className) .. "|r", 1, 1, 1)
        return
    end
    local rankText = best and (" |cff909090" .. Fill(bestOffspec
        and L.STATUS_RANK_OFFSPEC or L.STATUS_RANK, { rank = best, max = talent.maxRank })
        .. "|r") or ""
    for _, name in ipairs(matches) do
        GameTooltip:AddLine(ColoredName(name, classInfo) .. rankText, 1, 1, 1)
    end
end

local function FillCoreTooltip(row)
    local definition = row.buffKey and WhoDoesWhat.StatusBarChecks[row.buffKey]
    if not definition then return end
    -- The bar's own icon leads its tooltip, so the tooltip and the row under
    -- the cursor are obviously the same thing at a glance.
    local icon = definition.icon and ("|T" .. definition.icon .. ":"
        .. TOOLTIP_HEADER_ICON .. ":" .. TOOLTIP_HEADER_ICON
        .. ":0:0|t ") or ""
    GameTooltip:SetText(icon .. definition.name, 1, 1, 1)
    -- With nobody present to cast it there is no progress to report and no
    -- point naming everyone who lacks it: the missing class is the whole
    -- story, and the check sits out of the raid's total coverage entirely.
    if row.unavailableClass then
        GameTooltip:AddLine(L.STATUS_UNAVAILABLE:format(
            WhoDoesWhat:ClassLabel(row.unavailableClass)), 1, 0.45, 0.2, true)
        GameTooltip:AddLine(L.STATUS_NOT_COUNTED, 0.6, 0.6, 0.6, true)
        return
    end
    AddProviderLines(row.buffKey, definition)
    GameTooltip:AddLine(" ")
    -- Nothing in the group matches this check's target filters, so a 0 of 0
    -- count would say less than the words do.
    if row.total == 0 then
        GameTooltip:AddLine(L.STATUS_NO_TARGETS, 0.6, 0.6, 0.6)
        return
    end
    local split = row.anyCorrect ~= nil and row.anyCorrect > row.correct
    if split then
        AddSplitProgressLines(row.correct, row.anyCorrect,
            row.outside or 0, row.total)
        -- The counts are their own summary; a gap keeps them from reading as
        -- the first entries of the name list under them.
        GameTooltip:AddLine(" ")
    else
        -- Colored to agree with the list under it rather than with the bar:
        -- for every check but mid-fight Sated these are the same thing, and
        -- there a full count is the good end, not the saturated one.
        AddProgressLine(row.correct, row.total, not row.flaggedAreMissing)
    end

    local flagged = row.flagged or {}
    if #flagged == 0 then
        -- The count above is already green; this line is just the words for it.
        -- Which emptiness this is follows the list, not the check's polarity:
        -- a debuff that lists the people missing it is empty when everyone has
        -- it (see flaggedAreMissing in Assignments.lua).
        GameTooltip:AddLine(row.flaggedAreMissing and L.STATUS_EVERYONE_HAS_IT
            or L.STATUS_NOBODY_HAS_IT, 0.6, 0.6, 0.6)
    else
        if split then
            -- Nothing beats nothing: the unbuffed lead the list, so a truncated
            -- one names the people who actually need a cast.
            table.sort(flagged, function(a, b)
                if (a.unoptimal == true) ~= (b.unoptimal == true) then
                    return b.unoptimal == true
                end
                return a.name < b.name
            end)
        end
        flagged = SelfFirst(flagged)
        local maxRank = definition.improvedTalent
            and definition.improvedTalent.maxRank
        AddEntryLines(flagged, function(entry)
            local right
            if entry.part then
                -- Which of a parted check's buffs this line is (Frost Power).
                right = L[entry.part]
            elseif entry.outside then
                -- The distinction that matters: this one is not weak, it is
                -- temporary. It goes away by itself when the boss is pulled.
                right = L.STATUS_OUTSIDE_RAID
            elseif entry.unoptimal then
                right = entry.rank and maxRank
                    and Fill(L.STATUS_WEAKER_RANK, { rank = entry.rank, max = maxRank })
                    or L.STATUS_WEAKER
            end
            local pet = PetIconMarkup(entry.isPet)
            if pet ~= "" then pet = pet .. " " end
            return pet .. ColoredName(entry.name, entry.classInfo), right
        end)
    end
end

-- A merged bar: the count for each elixir in it, then a line per raider with
-- the ones they lack on the right, where School Power names its schools.
local function FillFoldTooltip(row)
    local fold = row.fold
    GameTooltip:SetText("|T" .. fold.definition.icon .. ":" .. TOOLTIP_HEADER_ICON
        .. ":" .. TOOLTIP_HEADER_ICON .. ":0:0|t " .. fold.definition.name, 1, 1, 1)
    GameTooltip:AddLine(" ")
    AddProgressLine(row.correct, row.total)
    local missing, byName = {}, {}
    for _, part in ipairs(fold.parts) do
        local coverage = part.coverage
        GameTooltip:AddDoubleLine(coverage.name, "|cff"
            .. ProgressHex(coverage.correct, coverage.total)
            .. coverage.correct .. "/" .. coverage.total .. "|r", 0.8, 0.8, 0.8)
        for _, entry in ipairs(coverage.flagged) do
            local raider = byName[entry.name]
            if not raider then
                raider = { name = entry.name, classInfo = entry.classInfo, stats = {} }
                byName[entry.name] = raider
                missing[#missing + 1] = raider
            end
            raider.stats[#raider.stats + 1] = L[entry.part or part.statKey]
        end
    end
    GameTooltip:AddLine(" ")
    if #missing == 0 then
        GameTooltip:AddLine(L.STATUS_EVERYONE_HAS_IT, 0.6, 0.6, 0.6)
        return
    end
    -- Whoever lacks the most leads, so a truncated list keeps them.
    table.sort(missing, function(a, b)
        if #a.stats ~= #b.stats then return #a.stats > #b.stats end
        return a.name < b.name
    end)
    AddEntryLines(SelfFirst(missing), function(raider)
        return ColoredName(raider.name, raider.classInfo),
            table.concat(raider.stats, ", ")
    end)
end

local function FillPaladinTooltip(row)
    if row.paladinName then
        GameTooltip:SetText(WhoDoesWhat:RoleIconMarkup(
            row.roleIcon or paladinClass.classIcon, 16)
            .. " " .. ColoredName(row.paladinName, paladinClass), 1, 1, 1)
    else
        GameTooltip:SetText(WhoDoesWhat.StatusBarChecks.paladinBuffs.name, 1, 1, 1)
    end
    if row.awaitingTalents then
        GameTooltip:AddLine(L.STATUS_AWAITING_TALENTS_TIP, 1, 0.55, 0, true)
    end
    GameTooltip:AddLine(" ")
    AddProgressLine(row.correct, row.total)

    local missing = row.missing or {}
    if row.total == 0 then
        GameTooltip:AddLine(L.STATUS_NO_BLESSINGS, 0.6, 0.6, 0.6)
    elseif #missing == 0 then
        GameTooltip:AddLine(L.STATUS_ALL_BLESSINGS_UP, 0.6, 0.6, 0.6)
    else
        AddEntryLines(missing, function(entry)
            local buff = WhoDoesWhat.PaladinBuffs[entry.key]
            return "|T" .. buff.icon .. ":" .. TOOLTIP_ICON .. ":"
                .. TOOLTIP_ICON .. ":0:0|t" .. PetIconMarkup(entry.isPet)
                .. " " .. ColoredName(entry.target, entry.classInfo),
                entry.isGreater and buff.name_long
                    or L.STATUS_LESSER:format(buff.name_long)
        end)
    end
end

-- Which side of the hovered bar a tooltip opens on. Left and right track the
-- hovered row so the tooltip lines up with the bar it describes; above and
-- below clear the whole window, which keeps a tall tooltip off the other bars.
local function TooltipAnchor()
    local saved = WhoDoesWhat.db.profile.settings.statusBarTooltipAnchor
    return TOOLTIP_ANCHORS[saved] and saved or "LEFT"
end

-- Who the whisper is going to, for the row's own tooltip: nobody should have to
-- press it to find out whether it reaches the priests or the people standing
-- there unfed. One recipient is named outright, in their class colour like
-- every other name WDW prints -- "Whisper Buffers" is only worth saying when
-- there is more than one of them to name.
--
-- nil when there is nobody to send to, so the row doesn't offer a shortcut
-- that would do nothing. Cheap on purpose: an open tooltip is rebuilt on every
-- repaint, which rides the buff-tracking notify.
local function WhisperName(name)
    local member = WhoDoesWhat.Assign.FindMember(name)
    return ColoredName(name, member and member.classInfo)
end

local function WhisperLabel(row)
    if row.fold then return L.STATUS_WHISPER_ALL end
    if row.isPaladinRow then
        if row.paladinName then
            return L.STATUS_WHISPER_NAME:format(WhisperName(row.paladinName))
        end
        return L.STATUS_WHISPER_BUFFERS
    end
    local definition = row.buffKey and WhoDoesWhat.StatusBarChecks[row.buffKey]
    if not definition then return nil end
    -- Nobody casts food for you, so the nudge goes to everyone still without
    -- it rather than to a provider there isn't one of.
    if definition.selfSupplied then
        return #(row.flagged or {}) > 0 and L.STATUS_WHISPER_ALL or nil
    end
    local options = WhoDoesWhat:GetStatusBarCheckOptions(row.buffKey)
    local targets = {}
    for _, name in ipairs(SuppliersForCheck(row.buffKey, definition, options)) do
        if CanWhisper(name) then targets[#targets + 1] = name end
    end
    if #targets == 0 then return nil end
    if #targets == 1 then return L.STATUS_WHISPER_NAME:format(WhisperName(targets[1])) end
    return L.STATUS_WHISPER_BUFFERS
end

-- Where anything this window hovers puts its tooltip: beside the window on the
-- side with room, or above/below it. The title strip shares it with the rows so
-- the whole window's tooltips arrive from one direction instead of the strip's
-- appearing over the bars it is sitting on top of.
local function PlaceTooltip(frame)
    GameTooltip:SetOwner(frame, "ANCHOR_NONE")
    GameTooltip:ClearAllPoints()
    local anchor = TooltipAnchor()
    if anchor == "RIGHT" then
        GameTooltip:SetPoint("TOPLEFT", frame, "TOPRIGHT", 6, 0)
    elseif anchor == "ABOVE" then
        GameTooltip:SetPoint("BOTTOMLEFT", view, "TOPLEFT", 0, 6)
    elseif anchor == "BELOW" then
        GameTooltip:SetPoint("TOPLEFT", view, "BOTTOMLEFT", 0, -6)
    else
        GameTooltip:SetPoint("TOPRIGHT", frame, "TOPLEFT", -6, 0)
    end
end

local function ShowRowTooltip(frame)
    PlaceTooltip(frame)
    frame:FillTooltip()
    -- Every row that knows which check it draws carries the shortcuts that act
    -- on it, after its own content and grouped by modifier like the window's:
    -- Alt moves or configures, Shift chases the buff.
    if frame.optionsKey then
        GameTooltip:AddLine(" ")
        AddHintLine(L.HINT_ALT_DRAG, L.HINT_MOVE)
        AddHintLine(L.HINT_ALT_RIGHT_CLICK, L.MINIMAP_SETTINGS)
        if frame.canAnnounce then
            GameTooltip:AddLine(" ")
            local whisper = WhisperLabel(frame)
            if whisper then
                AddHintLine(L.HINT_SHIFT_LEFT_CLICK, whisper)
            end
            AddHintLine(L.HINT_SHIFT_RIGHT_CLICK, L.STATUS_ANNOUNCE)
        elseif frame.optionsKey == "pallyPower"
            and WhoDoesWhat:PallyPowerInstalled() then
            GameTooltip:AddLine(" ")
            AddHintLine(L.HINT_SHIFT_RIGHT_CLICK, L.PALLYBAR_PP_BLESSINGS)
        end
    end
    GameTooltip:Show()
end

local function HideRowTooltip(frame)
    if GameTooltip:GetOwner() == frame then GameTooltip:Hide() end
end

-- Progress text stays right-aligned regardless of the fill position.
local function LayoutProgressLabel(row)
    if row.correct == nil then return end

    -- A check whose required class is absent is not "0% done", it is
    -- unanswerable. Kept visible only because its bar opted out of hiding, so
    -- it reports why instead of showing a percentage nobody can move.
    local unavailable = row.total == 0 or row.unavailableClass ~= nil
    local complete = not unavailable and row.correct >= row.total
    row.name:ClearAllPoints()
    row.name:SetPoint("LEFT", row.status, "LEFT", 2, 0)
    row.name:SetShown(view:GetWidth() >= HIDE_NAMES_W)
    row.initial:SetShown(row.isPaladin and view:GetWidth() < HIDE_NAMES_W)

    if row.colorPreview then
        row.completeIcon:Hide()
        row.percent:SetText("...")
        row.percent:Show()
        row.percent:ClearAllPoints()
        row.percent:SetPoint("RIGHT", row.status, "RIGHT", -3, 0)
        row.name:SetPoint("RIGHT", row.percent, "LEFT", -4, 0)
        return
    end

    if complete or unavailable then
        row.completeIcon:ClearAllPoints()
        row.completeIcon:SetSize(14, unavailable and 14 or math.floor(14 * 0.8 + 0.5))
        row.completeIcon:SetPoint("RIGHT", row.status, "RIGHT", -2, 0)
        local completeTexture = row.negative and row.saturatedStyle == "x"
            and NOT_READY_ICON or READY_ICON
        row.completeIcon:SetTexture(unavailable
            and ((row.awaitingTalents or row.unavailableClass)
                and WhoDoesWhat.WARNING_ICON or NOT_READY_ICON)
            or completeTexture)
        row.completeIcon:Show()
        -- The missing class goes where the percentage would have been; at
        -- ultra-compact widths the warning icon carries it alone.
        if row.unavailableClass and view:GetWidth() >= ULTRA_COMPACT_W then
            row.percent:SetText(L.STATUS_NO_CLASS:format(WhoDoesWhat:ClassLabel(row.unavailableClass)))
            row.percent:Show()
            row.percent:ClearAllPoints()
            row.percent:SetPoint("RIGHT", row.completeIcon, "LEFT", -3, 0)
            row.name:SetPoint("RIGHT", row.percent, "LEFT", -4, 0)
        else
            row.percent:Hide()
            row.name:SetPoint("RIGHT", row.completeIcon, "LEFT", -4, 0)
        end
        return
    end

    row.completeIcon:Hide()
    local ratio = row.total > 0 and row.correct / row.total or 0
    if row.display == "missing" then
        row.percent:SetText(tostring(row.total - row.correct))
    elseif row.display == "fraction" then
        row.percent:SetText(row.correct .. "/" .. row.total)
    elseif row.display == "applied" then
        row.percent:SetText(tostring(row.correct))
    else
        row.percent:SetText(math.floor(ratio * 100 + 0.5) .. "%")
    end
    row.percent:Show()
    row.percent:ClearAllPoints()
    row.percent:SetPoint("RIGHT", row.status, "RIGHT", -3, 0)
    row.name:SetPoint("RIGHT", row.percent, "LEFT", -4, 0)
end

-- PallyPower and Action Items are not coverage bars: each is one line of state
-- plus a click that opens the window which fixes it. They share the builder,
-- the layout and the three visual buckets below --
--   "inactive"  grey text, no icon   (PallyPower absent / you're not grouped)
--   "ok"        green text + check   (in sync / nothing to fix)
--   "attention" orange text + warning, and the row becomes clickable
-- -- so only the icon, the tooltip wording and the target window differ. A
-- type with `alwaysOpens` is clickable in every bucket: PallyPower's opens the
-- Blessings page, which is worth reaching whether or not anything is wrong.
local STATE_ROW_TYPES = {
    pallyPower = {
        titleKey = "STATUS_PP_TITLE",
        openHintKey = "STATUS_PP_OPEN",
        alwaysOpens = true,
        Open = function() WhoDoesWhat:OpenPallyPowerDiffView() end,
        CreateIcon = function(row)
            return K.CreatePallyPowerBadge(row, ICON_SIZE)
        end,
    },
    actionItems = {
        titleKey = "CHECK_ACTION_ITEMS",
        -- The window that fixes these used to be Action Items; it merged into
        -- the Members window, which is where the same rows live now. The check
        -- keeps its own key -- it is what the saved options and the bar order
        -- are stored under.
        openHintKey = "STATUS_ACTION_ITEMS_OPEN",
        Open = function() WhoDoesWhat:OpenMembersView() end,
        CreateIcon = function(row)
            local icon = row:CreateTexture(nil, "ARTWORK")
            icon:SetSize(ICON_SIZE, ICON_SIZE)
            WhoDoesWhat:ApplyStatusCheckIcon(icon,
                WhoDoesWhat.StatusBarChecks.actionItems)
            return icon
        end,
    },
}

local function LayoutStateRow(row)
    local width = view:GetWidth()
    row.inactiveMark:SetShown(width < MIN_W and row.bucket == "inactive")
    if row.bucket == "attention" then
        row.statusText:SetText(width < MIN_W and tostring(row.count)
            or row.shortLabel)
        row.statusText:Show()
    elseif width < MIN_W then
        row.statusText:Hide()
    else
        row.statusText:SetText(row.label)
        row.statusText:Show()
    end
end

local function CreateRow(index)
    local row = CreateFrame("Frame", nil, view)
    row:SetSize(view:GetWidth() - INSET * 2 - PAD * 2, ROW_H)
    row:SetFrameLevel(view:GetFrameLevel() + ROW_LEVEL)
    -- A mouse-enabled row swallows what the window behind it would have
    -- handled, so it carries the Alt-drag and shift-click shortcuts itself.
    AttachAltDrag(row)
    row:SetScript("OnMouseUp", StatusBarsClick)
    row.FillTooltip = function(self)
        if self.fold then
            FillFoldTooltip(self)
        elseif self.isPaladinRow then
            FillPaladinTooltip(self)
        else
            FillCoreTooltip(self)
        end
    end
    row:SetScript("OnEnter", ShowRowTooltip)
    row:SetScript("OnLeave", HideRowTooltip)

    -- The icon rides its own child frame rather than sitting straight on the
    -- row. The styles that draw behind the row draw behind the row's *frames*;
    -- a texture on the row itself is below them, which left the glow washing
    -- out the icon while it sat correctly behind everything else.
    local iconHost = CreateFrame("Frame", nil, row)
    iconHost:SetSize(ICON_SIZE, ICON_SIZE)
    iconHost:SetPoint("TOPLEFT", 0, 0)
    row.iconHost = iconHost

    -- The bar half of the row has an opaque background and the icon half did
    -- not, so anything drawn behind the row showed through around the icon and
    -- stopped dead at the bar. Chrome, not highlight: it stays this grey
    -- whatever colour the highlight is set to, and it is the grey the
    -- PallyPower badge already sits on, so the icon column reads as one column.
    local iconBg = iconHost:CreateTexture(nil, "BACKGROUND")
    iconBg:SetAllPoints()
    iconBg:SetColorTexture(unpack(ICON_BG_COLOR))

    local icon = iconHost:CreateTexture(nil, "ARTWORK")
    icon:SetAllPoints()
    icon:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    row.icon = icon

    local initial = iconHost:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    -- A box a little wider than the icon, so Forever's two initials
    -- (NameInitials) are never clipped to one.
    local bleed = WhoDoesWhat:InitialsBleed()
    initial:SetPoint("LEFT", icon, "LEFT", -bleed, 0)
    initial:SetPoint("RIGHT", icon, "RIGHT", bleed, 0)
    initial:SetJustifyH("CENTER")
    initial:SetWordWrap(false)
    local font, size = initial:GetFont()
    if font then initial:SetFont(font, size + WhoDoesWhat:InitialsFontOffset(), "OUTLINE") end
    initial:SetTextColor(paladinClass.colorRGB.r,
        paladinClass.colorRGB.g, paladinClass.colorRGB.b)
    initial:Hide()
    row.initial = initial

    local status = CreateFrame("StatusBar", nil, row)
    status:SetHeight(BAR_H)
    status:SetPoint("TOPLEFT", icon, "TOPRIGHT", 0, 0)
    status:SetPoint("TOPRIGHT", row, "TOPRIGHT", 0, 0)
    status:SetStatusBarTexture("Interface\\Buttons\\WHITE8x8")
    status:SetMinMaxValues(0, 1)
    local background = status:CreateTexture(nil, "BACKGROUND")
    background:SetAllPoints()
    background:SetColorTexture(0.025, 0.025, 0.035, 1)
    row.background = background
    row.status = status

    local name = status:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    name:SetJustifyH("LEFT")
    name:SetWordWrap(false)
    font, size = name:GetFont()
    if font then name:SetFont(font, size, "OUTLINE") end
    row.name = name

    local percent = status:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    font, size = percent:GetFont()
    if font then percent:SetFont(font, size, "OUTLINE") end
    row.percent = percent

    local completeIcon = status:CreateTexture(nil, "OVERLAY")
    completeIcon:SetSize(14, math.floor(14 * 0.8 + 0.5))
    completeIcon:SetTexture(READY_ICON)
    completeIcon:Hide()
    row.completeIcon = completeIcon

    view.rows[index] = row
    return row
end

local function CreateStateRow(key)
    local kind = STATE_ROW_TYPES[key]
    local row = CreateFrame("Button", nil, view)
    row:SetSize(view:GetWidth() - INSET * 2 - PAD * 2, ROW_H)
    row:SetFrameLevel(view:GetFrameLevel() + ROW_LEVEL)
    row.optionsKey = key
    -- Same as the bar rows: a mouse-enabled row swallows the drag the window
    -- behind it would have handled, so it has to carry Alt-drag itself.
    AttachAltDrag(row)
    row:RegisterForClicks("LeftButtonUp")
    row:SetScript("OnClick", function(self)
        -- Shift-left-click belongs to the window shortcut below and Alt to the
        -- drag, so a plain click is the only one that opens anything.
        if IsShiftKeyDown() or IsAltKeyDown() then return end
        if self.bucket == "attention" or kind.alwaysOpens then kind.Open() end
    end)
    row:SetScript("OnMouseUp", StatusBarsClick)
    row.FillTooltip = function(self)
        GameTooltip:SetText(L[kind.titleKey], 1, 1, 1)
        if self.bucket == "ok" then
            GameTooltip:AddLine(self.label or "", 0.3, 1, 0.3, true)
        else
            GameTooltip:AddLine(self.label or "", 1, 0.55, 0, true)
        end
        if self.bucket == "attention" or kind.alwaysOpens then
            GameTooltip:AddLine(L[kind.openHintKey], 0.8, 0.8, 0.8, true)
        end
    end
    row:SetScript("OnEnter", ShowRowTooltip)
    row:SetScript("OnLeave", HideRowTooltip)
    local highlight = row:CreateTexture(nil, "HIGHLIGHT")
    highlight:SetAllPoints()
    highlight:SetColorTexture(1, 1, 1, 0.04)
    row.highlight = highlight

    -- Same reason as the bar rows: the badge goes on a child frame so the
    -- styles that draw behind the row stay behind it, on the same grey square,
    -- so the icon column is opaque the whole way down the window. The
    -- PallyPower badge brings a backing of its own in this colour; the Action
    -- Items one is a bare icon and was letting the glow through around it.
    local iconHost = CreateFrame("Frame", nil, row)
    iconHost:SetSize(ICON_SIZE, ICON_SIZE)
    iconHost:SetPoint("TOPLEFT", 0, 0)
    row.iconHost = iconHost

    local iconBg = iconHost:CreateTexture(nil, "BACKGROUND")
    iconBg:SetAllPoints()
    iconBg:SetColorTexture(unpack(ICON_BG_COLOR))

    local badge = kind.CreateIcon(iconHost)
    badge:SetPoint("TOPLEFT", 0, 0)

    local body = CreateFrame("Frame", nil, row)
    body:SetHeight(BAR_H)
    body:SetPoint("TOPLEFT", badge, "TOPRIGHT", 0, 0)
    body:SetPoint("TOPRIGHT", row, "TOPRIGHT", 0, 0)
    local bodyBg = body:CreateTexture(nil, "BACKGROUND")
    bodyBg:SetAllPoints()
    bodyBg:SetColorTexture(0.07, 0.07, 0.085, 1)

    local icon = body:CreateTexture(nil, "ARTWORK")
    icon:SetSize(14, 14)
    icon:SetPoint("LEFT", 3, 0)
    row.stateIcon = icon

    local inactiveMark = body:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    inactiveMark:SetPoint("CENTER", icon, "CENTER", 0, 0)
    inactiveMark:SetText("-")
    inactiveMark:SetTextColor(0.5, 0.5, 0.5)
    inactiveMark:Hide()
    row.inactiveMark = inactiveMark

    local status = body:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    status:SetHeight(BAR_H)
    status:SetPoint("LEFT", icon, "RIGHT", 2, 0)
    status:SetJustifyH("RIGHT")
    status:SetWordWrap(false)
    row.statusText = status

    return row
end

-- The two state providers. Each returns the bucket plus the two strings the
-- row draws: `label` at full width, `shortLabel` once the count is the only
-- thing that fits.
local function PallyPowerRowState(paladinCount)
    -- The count is only returned once there is something to count; the
    -- inactive answers ("No Paladins") carry no third value at all.
    local ppState, ppText, ppDiffCount = K.GetPallyPowerState(paladinCount)
    local count = ppDiffCount or 0
    return {
        bucket = ppState == "synced" and "ok"
            or ppState == "inactive" and "inactive" or "attention",
        label = ppText,
        count = count,
        shortLabel = (count == 1 and L.STATUS_ISSUES_ONE or L.STATUS_ISSUES_MANY):format(count),
    }
end

local function ActionItemsRowState()
    -- Ungrouped is "inactive", not "clear": solo there is no group role to
    -- disagree with and nobody to promote, so the checks this row summarizes
    -- mostly can't fail, and a green tick for that says nothing. Short-circuits
    -- before GetRosterIssues, which does still report a roleless solo player.
    if not IsInGroup() then
        return { bucket = "inactive", label = L.STATUS_NOT_GROUPED, count = 0 }
    end
    local count, actionable = WhoDoesWhat:CountActionItems()
    if count == 0 then
        return { bucket = "ok", label = L.STATUS_NOTHING_TO_FIX, count = 0 }
    end
    return {
        bucket = "attention",
        label = (count == 1 and L.STATUS_ACTIONS_ONE or L.STATUS_ACTIONS_MANY):format(count),
        count = count,
        shortLabel = L.STATUS_TO_FIX:format(count),
        -- Nothing here is yours to set: the row still reports the count, but
        -- it doesn't pulse about it.
        actionable = actionable > 0,
    }
end

local function StatusCheckInScope(scope)
    if scope == "raid" then return IsInRaid() end
    if scope == "party" then
        return not IsInRaid() and GetNumSubgroupMembers() > 0
    end
    return true
end

-- The bar at the bottom that folds and unfolds the list, drawn like the Buff
-- Checklist's Raid Prep bar. Only where the client has StatusBarFolds, and only
-- while folding would change what is on show.
local FOLD_BAR_H = 12
local FOLD_BAR_GAP = 1
local FOLD_ARROW = 10

local function EnsureFoldBar()
    if view.foldBar then return view.foldBar end
    local bar = CreateFrame("Button", nil, view)
    bar:SetHeight(FOLD_BAR_H)
    bar:SetFrameLevel(view:GetFrameLevel() + ROW_LEVEL)
    bar:RegisterForClicks("LeftButtonUp")
    local fill = bar:CreateTexture(nil, "BACKGROUND")
    fill:SetAllPoints()
    fill:SetColorTexture(unpack(WhoDoesWhat.Theme.window.titleBarColor))
    local highlight = bar:CreateTexture(nil, "HIGHLIGHT")
    highlight:SetAllPoints()
    highlight:SetColorTexture(1, 1, 1, 0.12)
    bar.label = bar:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    bar.label:SetPoint("CENTER", FOLD_ARROW / 2, 0)
    bar.arrow = bar:CreateTexture(nil, "ARTWORK")
    bar.arrow:SetSize(FOLD_ARROW, FOLD_ARROW)
    bar.hidden = {}
    AttachAltDrag(bar)
    bar:SetScript("OnClick", function(self)
        -- Shift-click is the window's shortcut (StatusBarsClick), Alt the drag.
        if IsShiftKeyDown() or IsAltKeyDown() then return end
        local settings = WhoDoesWhat.db.profile.settings
        settings.statusBarsUnfolded = not settings.statusBarsUnfolded
        -- The bar moves with the list, so its tooltip may no longer be under
        -- the mouse.
        GameTooltip:Hide()
        WhoDoesWhat:RefreshStatusBarsView()
        if self:IsVisible() and self:IsMouseOver() then self:GetScript("OnEnter")(self) end
    end)
    bar:SetScript("OnMouseUp", StatusBarsClick)
    bar:SetScript("OnEnter", function(self)
        PlaceTooltip(self)
        GameTooltip:SetText(L.STATUS_FOLD_TITLE, 1, 1, 1)
        GameTooltip:AddLine(L.STATUS_FOLD_TIP, 0.6, 0.6, 0.6, true)
        if #self.hidden > 0 then
            GameTooltip:AddLine(" ")
            GameTooltip:AddLine(L.STATUS_FOLD_HIDDEN, 1, 0.82, 0)
            for _, coverage in ipairs(self.hidden) do
                GameTooltip:AddDoubleLine(coverage.name,
                    coverage.correct .. "/" .. coverage.total, 1, 1, 1, 0.6, 0.6, 0.6)
            end
        end
        GameTooltip:AddLine(" ")
        AddHintLine(L.HINT_LEFT_CLICK, WhoDoesWhat.db.profile.settings.statusBarsUnfolded
            and L.CHECKLIST_COLLAPSE or L.CHECKLIST_EXPAND)
        AddHintLine(L.HINT_ALT_DRAG, L.HINT_MOVE)
        AddShortcutTooltipLines()
        GameTooltip:Show()
    end)
    bar:SetScript("OnLeave", function() GameTooltip:Hide() end)
    view.foldBar = bar
    return bar
end

local function PaintFoldBar(offset, unfolded, hidden)
    local bar = EnsureFoldBar()
    bar.hidden = hidden
    if bar.paintedOffset ~= offset then
        bar.paintedOffset = offset
        bar:ClearAllPoints()
        bar:SetPoint("TOPLEFT", view, "TOPLEFT", INSET + PAD, -offset)
        bar:SetPoint("TOPRIGHT", view, "TOPRIGHT", -(INSET + PAD), -offset)
    end
    if bar.paintedUnfolded ~= unfolded then
        bar.paintedUnfolded = unfolded
        bar.label:SetText(unfolded and L.STATUS_FOLD_LESS or L.STATUS_FOLD_MORE)
        bar.arrow:SetTexture(unfolded and "Interface\\Buttons\\Arrow-Up-Up"
            or "Interface\\Buttons\\Arrow-Down-Up")
        -- The art sits off-centre in its texture (UI.CreateArrowButton's nudge).
        bar.arrow:ClearAllPoints()
        bar.arrow:SetPoint("RIGHT", bar.label, "LEFT", -3,
            FOLD_ARROW * (unfolded and 2 or -4) / 12)
    end
    bar:Show()
end

local function ApplyResizeBounds()
    if view.SetResizeBounds then
        view:SetResizeBounds(RESIZE_MIN_W, 1)
    elseif view.SetMinResize then
        view:SetMinResize(RESIZE_MIN_W, 1)
    end
end

local function LayoutHeader()
    -- Centred: with the coverage percentage gone the strip carries one thing,
    -- and a lone label hugging the left edge of a window this narrow read as an
    -- afterthought. No addon badge in front of it -- at the TITLE_H this strip
    -- is, an icon small enough to fit was too small to read, and the strip
    -- growing to suit one is not a trade worth making. The tooltip signs the
    -- window instead.
    view.titleText:Show()
    view.titleText:SetText(view:GetWidth() < ULTRA_COMPACT_W
        and L.STATUS_TITLE_SHORT or L.STATUS_TITLE)
    view.titleText:ClearAllPoints()
    view.titleText:SetPoint("CENTER", 0, 0)
end

local function LayoutResizeHandle()
    if not view or not view.resizeHandle then return end
    local left = IsRightAnchor(StatusBarsAnchor())
    local handle, line = view.resizeHandle, view.resizeHandleLine
    handle:ClearAllPoints()
    line:ClearAllPoints()
    if left then
        handle:SetHitRectInsets(-6, -4, 0, 0)
        handle:SetPoint("TOPLEFT", 1, -(INSET + TITLE_H + 2))
        handle:SetPoint("BOTTOMLEFT", 1, INSET + 1)
        line:SetPoint("LEFT", 2, 0)
    else
        handle:SetHitRectInsets(-4, -6, 0, 0)
        handle:SetPoint("TOPRIGHT", -1, -(INSET + TITLE_H + 2))
        handle:SetPoint("BOTTOMRIGHT", -1, INSET + 1)
        line:SetPoint("RIGHT", -2, 0)
    end
end

local function ResizeEdge()
    return IsRightAnchor(StatusBarsAnchor()) and "LEFT" or "RIGHT"
end

local function EnsureView()
    if view then return view end

    view = CreateFrame("Frame", "WhoDoesWhatStatusBars", UIParent, "BackdropTemplate")
    view:SetFrameStrata("MEDIUM")
    UI.MakeMovable(view, {
        OnStop = function()
            SavePosition()
            LoadPosition()
        end,
    })
    view:SetResizable(true)
    ApplyResizeBounds()
    view:SetBackdrop({
        bgFile = "Interface\\Buttons\\WHITE8x8",
        edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
        tile = false, edgeSize = 16,
        insets = { left = INSET, right = INSET, top = INSET, bottom = INSET },
    })
    local fill, edge = WhoDoesWhat.Theme.statusBarsFill, WhoDoesWhat.Theme.mainBorder
    view:SetBackdropColor(fill[1], fill[2], fill[3], fill[4])
    view:SetBackdropBorderColor(edge[1], edge[2], edge[3])
    view:SetScript("OnMouseUp", StatusBarsClick)

    local title = CreateFrame("Frame", nil, view)
    title:SetHeight(TITLE_H)
    title:SetPoint("TOPLEFT", INSET, -INSET)
    title:SetPoint("TOPRIGHT", -INSET, -INSET)
    view.title = title
    -- The fill is the window's, not the strip's: a child frame draws above
    -- its parent's backdrop, which laid the header over the gold edge. On
    -- the window's BACKGROUND it sits over the fill and under the edge
    -- (BORDER).
    local titleBg = view:CreateTexture(nil, "BACKGROUND", nil, 1)
    titleBg:SetAllPoints(title)
    titleBg:SetColorTexture(unpack(WhoDoesWhat.Theme.window.titleBarColor))
    local titleText = title:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    titleText:SetPoint("LEFT", 5, 0)
    titleText:SetText(L.STATUS_TITLE)
    view.titleText = titleText
    AttachAltDrag(title)
    title:SetScript("OnMouseUp", StatusBarsClick)
    title:SetScript("OnEnter", function(self)
        PlaceTooltip(self)
        -- Signed like the Paladin Bar's: a loose window on a busy screen, and
        -- this is the one place it can say whose it is.
        GameTooltip:SetText("|T" .. WhoDoesWhat.ADDON_ICON .. ":16:16:0:0|t "
            .. L.STATUS_WINDOW_TITLE, 1, 1, 1)
        GameTooltip:AddLine(" ")
        AddHintLine(L.HINT_ALT_DRAG, L.HINT_MOVE)
        AddHintLine(L.HINT_ALT_DRAG_EDGE, L.STATUS_RESIZE)
        AddShortcutTooltipLines()
        GameTooltip:Show()
    end)
    title:SetScript("OnLeave", function() GameTooltip:Hide() end)

    -- A quiet edge resize handle fits the flat status-bar style better
    -- than the chat window's diagonal corner grip.
    local handle = CreateFrame("Button", nil, view)
    handle:SetWidth(HANDLE_W)
    view.resizeHandle = handle
    local handleLine = handle:CreateTexture(nil, "ARTWORK")
    handleLine:SetSize(2, 28)
    handleLine:SetColorTexture(0.35, 0.35, 0.35, 0.8)
    view.resizeHandleLine = handleLine
    LayoutResizeHandle()
    local highlight = handle:CreateTexture(nil, "HIGHLIGHT")
    highlight:SetAllPoints()
    highlight:SetColorTexture(1, 1, 1, 0.06)
    local function ShowResizeTooltip(self)
        local width = math.floor(view:GetWidth() + 0.5)
        if self.tooltipWidth == width then return end
        self.tooltipWidth = width
        GameTooltip:SetOwner(self, IsRightAnchor(StatusBarsAnchor())
            and "ANCHOR_LEFT" or "ANCHOR_RIGHT")
        GameTooltip:ClearLines()
        GameTooltip:SetText(L.STATUS_RESIZE_TITLE, 1, 1, 1)
        GameTooltip:AddLine(L.STATUS_RESIZE_WIDTH:format(width), 1, 0.82, 0)
        AddHintLine(L.HINT_ALT_DRAG, L.STATUS_RESIZE)
        GameTooltip:Show()
    end
    local function FinishResize(self)
        if not view.resizing then return end
        view.resizing = nil
        view:StopMovingOrSizing()
        WhoDoesWhat.db.profile.settings.overviewWidth = view:GetWidth()
        SavePosition()
        LoadPosition()
        -- Last, so the styles are rebuilt against the width the window ended
        -- on rather than the one it passed through on the way there.
        SuspendRowGlows(false)
    end
    handle:SetScript("OnMouseDown", function(self, button)
        if button ~= "LeftButton" or not IsAltKeyDown() then return end
        view:StartSizing(ResizeEdge())
        view.resizing = true
    end)
    handle:SetScript("OnUpdate", function(self)
        -- Every frame while the window is up: timed in case that adds up.
        WhoDoesWhat.Profiling.Begin("statusbars.handle")
        if view.resizing and not IsAltKeyDown() then
            FinishResize(self)
        elseif view.resizing then
            ShowResizeTooltip(self)
        end
        WhoDoesWhat.Profiling.End("statusbars.handle")
    end)
    handle:SetScript("OnMouseUp", function(self, button)
        FinishResize(self)
        StatusBarsClick(self, button)
    end)
    handle:SetScript("OnEnter", function(self)
        handleLine:SetColorTexture(0.8, 0.8, 0.8, 1)
        self.tooltipWidth = nil
        ShowResizeTooltip(self)
    end)
    handle:SetScript("OnLeave", function()
        handleLine:SetColorTexture(0.35, 0.35, 0.35, 0.8)
        GameTooltip:Hide()
        handle.tooltipWidth = nil
    end)

    local emptyCheck = view:CreateTexture(nil, "OVERLAY")
    emptyCheck:SetSize(EMPTY_ICON_SIZE, EMPTY_ICON_SIZE)
    emptyCheck:SetTexture(READY_ICON)
    emptyCheck:Hide()
    view.emptyCheck = emptyCheck
    view.rows = {}
    view.stateRows = {}
    view:SetScript("OnSizeChanged", function(self)
        LayoutHeader()
        local rowW = self:GetWidth() - INSET * 2 - PAD * 2
        for _, row in ipairs(self.rows) do
            row:SetWidth(rowW)
            if row:IsShown() then LayoutProgressLabel(row) end
        end
        for _, row in pairs(self.stateRows) do
            row:SetWidth(rowW)
            if row:IsShown() then LayoutStateRow(row) end
        end
        if self.resizing then
            -- Mid-drag: park them until the width stops moving.
            SuspendRowGlows(true)
        else
            -- Any other width change (the settings slider, a profile load)
            -- lands here already settled, so rebuild at the new size.
            RefreshRowGlows()
        end
    end)

    view:RegisterEvent("GROUP_ROSTER_UPDATE")
    -- "Consider all in combat and BGs" changes what counts as covered without
    -- a single aura moving, so the bars have to be told when it flips.
    view:RegisterEvent("PLAYER_REGEN_DISABLED")
    view:RegisterEvent("PLAYER_REGEN_ENABLED")
    view:RegisterEvent("PLAYER_ENTERING_WORLD")
    view:SetScript("OnEvent", function(self)
        if self:IsShown() then WhoDoesWhat:RefreshStatusBarsView() end
    end)
    return view
end

function WhoDoesWhat:RefreshStatusBarsView()
    if not view or not view:IsShown() then return end
    local buffPlan = self.Assign.GetActivePaladinBuffPlan()
    local summary = self.Assign.ComputePaladinBuffSummary(buffPlan)
    local paladinOptions = self:GetStatusBarCheckOptions("paladinBuffs")
    local paladinCorrect, paladinTotal, coverageByPaladin =
        self.Assign.ComputePaladinBuffCoverage(buffPlan,
            paladinOptions.hunterPets)
    local _, coreTotal, coreCoverage = self.Assign.ComputeCoreRaidBuffCoverage()
    local colorPreviewMode = self.statusBarColorPreviewKey ~= nil
    local displayed = {}
    local coreCoverageByKey = {}
    for _, coverage in ipairs(coreCoverage) do
        coreCoverageByKey[coverage.key] = coverage
    end

    local paladinPreview = colorPreviewMode
        and (paladinOptions.bar
            or self.statusBarColorPreviewKey == "paladinBuffs")
    local paladinInScope = StatusCheckInScope(paladinOptions.scope)
    local paladinRequiredAvailable = not paladinOptions.requiredClass
        or self.Assign.HasMemberOfClass(paladinOptions.requiredClass)
    local paladinAvailable = paladinRequiredAvailable
        or not paladinOptions.hideBarUnavailable
    local showPaladinBars = paladinPreview
        or (paladinOptions.bar and paladinInScope and paladinAvailable)
    -- Same rule as the core checks: coverage only counts while the class that
    -- supplies it is actually here.
    local normalPaladinBars = paladinOptions.bar
        and paladinInScope and paladinRequiredAvailable
    -- Missing blessings for one paladin, greater-first: a lapsed class Greater
    -- is a single cast that fixes several raiders, so it leads the tooltip.
    local function MissingBlessings(paladinName)
        local coverage = coverageByPaladin[paladinName]
        local plan = buffPlan or {}
        local greater = plan.greaterByPaladin
            and plan.greaterByPaladin[paladinName]
        local entries = {}
        for _, cell in ipairs(coverage and coverage.missing or {}) do
            local className = plan.targetClass
                and plan.targetClass[cell.target]
            entries[#entries + 1] = {
                target = cell.target,
                key = cell.key,
                classInfo = TargetClassInfo(cell.target, className),
                isPet = cell.target:match("'s Pet$") ~= nil,
                isGreater = greater ~= nil and className ~= nil
                    and greater[className] == cell.key,
            }
        end
        table.sort(entries, function(a, b)
            if a.isGreater ~= b.isGreater then return a.isGreater end
            if a.target ~= b.target then return a.target < b.target end
            return a.key < b.key
        end)
        return entries
    end

    -- A paladin is responsible for their own bar only; the combined bar is the
    -- whole raid's blessings, so any paladin owns a gap in it.
    local paladinGlow = paladinOptions.responsibleGlow
        and paladinOptions.requiredClass ~= false
        and paladinOptions.requiredClass == LocalClassName()
    local paladinEntries = {}
    if paladinOptions.combinePaladinBars then
        local coverage = { correct = paladinCorrect, total = paladinTotal }
        local complete = paladinTotal > 0 and paladinCorrect >= paladinTotal
        if (paladinPreview or paladinTotal > 0) and showPaladinBars
            and (paladinPreview or not (paladinOptions.hideComplete and complete)) then
            local definition = self.StatusBarChecks.paladinBuffs
            local missing = {}
            for _, paladin in ipairs(summary) do
                for _, entry in ipairs(MissingBlessings(paladin.name)) do
                    missing[#missing + 1] = entry
                end
            end
            paladinEntries[#paladinEntries + 1] = {
                name = definition.name,
                icon = definition.icon,
                paladinRow = true,
                missing = missing,
                glow = paladinGlow and not complete and paladinTotal > 0,
                coverage = coverage,
                display = paladinOptions.display,
                colorPreview = paladinPreview,
                barColor = paladinOptions.barColor,
                colorRGB = paladinClass.colorRGB,
            }
        end
    else
        for _, paladin in ipairs(summary) do
            local coverage = coverageByPaladin[paladin.name]
                or { correct = 0, total = 0 }
            local complete = coverage.total > 0
                and coverage.correct >= coverage.total
            -- A paladin with nothing assigned has no coverage to report, and a
            -- 0/0 bar is a row that can never move. With a lot of paladins
            -- that's several rows of nothing, so they never get one.
            if showPaladinBars
                and (paladinPreview
                    or (coverage.total > 0
                        and not (paladinOptions.hideComplete and complete))) then
                paladinEntries[#paladinEntries + 1] = {
                    name = paladin.name,
                    icon = RoleIcon(paladin.name),
                    isPaladin = true,
                    paladinRow = true,
                    paladinName = paladin.name,
                    missing = MissingBlessings(paladin.name),
                    glow = paladinGlow and not complete
                        and coverage.total > 0
                        and IsLocalPlayerName(paladin.name),
                    awaitingTalents =
                        (self.db.profile.settings.pallyBuffSource or "wdw")
                            == "wdw" and paladin.awaitingTalents,
                    coverage = coverage,
                    display = paladinOptions.display,
                    colorPreview = paladinPreview,
                    barColor = paladinOptions.barColor,
                    colorRGB = paladinClass.colorRGB,
                }
            end
        end
    end
    -- Both state rows are computed up front: their own visibility options are
    -- phrased in terms of the state ("hide when synced", "hide when clear"), so
    -- there is nothing to decide before knowing it.
    local pallyPowerOptions = self:GetStatusBarCheckOptions("pallyPower")
    local actionItemsOptions = self:GetStatusBarCheckOptions("actionItems")
    local stateData = {
        pallyPower = PallyPowerRowState(#summary),
        -- Skipped outright when the row is switched off. It walks the whole
        -- roster, and this function repaints on every buff-tracking notify.
        actionItems = actionItemsOptions.bar and ActionItemsRowState() or nil,
    }
    -- One core check's row, or nil while its options keep it off the window.
    local function CoreEntry(key)
        local coverage = coreCoverageByKey[key]
        if not coverage then return nil end
        local options = self:GetStatusBarCheckOptions(key)
        local colorPreview = colorPreviewMode
            and (options.bar or self.statusBarColorPreviewKey == key)
        local inScope = StatusCheckInScope(options.scope)
        local complete = coverage.total > 0
            and coverage.correct >= coverage.total
        -- "Hide bar when debuff missing" is only about the empty end
        -- of a debuff: full saturation is never a reason to hide it.
        local resolved = options.negative and coverage.correct == 0
            or (not options.negative and complete)
        -- A fully debuffed row is hidden only by its own style option.
        local saturatedHidden = options.negative and complete
            and options.saturatedStyle == "hide"
        local available = coverage.available
            or not options.hideBarUnavailable
        if not (colorPreview or (options.bar and inScope and available
            and coverage.total > 0 and not saturatedHidden
            and not (options.hideComplete and resolved))) then
            return nil
        end
        local buff = WhoDoesWhat.StatusBarChecks[key]
        return {
            name = coverage.name,
            icon = coverage.icon,
            buffKey = key,
            flagged = coverage.flagged,
            -- The class normally, the talent that grants the buff
            -- where the class is present without it.
            unavailableClass = not coverage.available
                and coverage.unavailableName or nil,
            glow = ResponsibleForCheck(key, buff, options, coverage)
                or PartialGlowForCheck(buff, options, coverage),
            coverage = coverage,
            display = options.display,
            colorPreview = colorPreview,
            barColor = options.barColor,
            colorRGB = buff.colorRGB or classColors[buff.className],
            negative = options.negative,
            saturatedStyle = options.saturatedStyle,
        }
    end

    -- One bar for a fold's checks (StatusBarFolds), or nil with fewer than two
    -- to merge. A finished check still counts here even if it hides its own bar
    -- when complete, so the total holds still as elixirs go up; the merged bar
    -- hides once every check in it would.
    local function FoldEntry(definition)
        local parts, correct, total, glow, hide = {}, 0, 0, false, true
        local display
        for _, part in ipairs(definition.parts) do
            local coverage = coreCoverageByKey[part.key]
            local options = coverage and self:GetStatusBarCheckOptions(part.key)
            if coverage and options.bar and not options.negative
                and coverage.total > 0 and StatusCheckInScope(options.scope) then
                parts[#parts + 1] = { key = part.key, statKey = part.statKey,
                    coverage = coverage }
                correct = correct + coverage.correct
                total = total + coverage.total
                display = display or options.display
                hide = hide and options.hideComplete
                glow = glow or ResponsibleForCheck(part.key,
                    self.StatusBarChecks[part.key], options, coverage)
            end
        end
        if #parts < 2 then return nil end
        return {
            name = definition.name,
            icon = definition.icon,
            fold = { key = definition.key, definition = definition, parts = parts },
            glow = glow,
            coverage = { correct = correct, total = total },
            display = display,
            colorRGB = definition.colorRGB,
        }, hide and correct >= total
    end

    -- Folding stands aside for the colour preview, which paints every bar.
    local canFold = self.StatusBarFolds ~= nil and not colorPreviewMode
    local unfolded = self.db.profile.settings.statusBarsUnfolded and true or false
    local foldable, foldHidden, foldEntryByKey = false, {}, {}
    if canFold then
        for _, definition in ipairs(self.StatusBarFolds) do
            local entry, finished = FoldEntry(definition)
            if entry then
                entry.finished = finished
                foldable = foldable or not finished
                for _, part in ipairs(entry.fold.parts) do
                    foldEntryByKey[part.key] = entry
                end
            end
        end
    end

    local showState = {}
    for _, key in ipairs(self:GetStatusBarCheckOrder()) do
        if key == "paladinBuffs" then
            for _, entry in ipairs(paladinEntries) do
                displayed[#displayed + 1] = entry
            end
        elseif key == "pallyPower" then
            local bucket = stateData.pallyPower.bucket
            showState.pallyPower = pallyPowerOptions.bar
                and StatusCheckInScope(pallyPowerOptions.scope)
                and not (pallyPowerOptions.hideWhenSynced and bucket == "ok")
                and not (pallyPowerOptions.hideWhenInactive
                    and bucket == "inactive")
            if showState.pallyPower then
                displayed[#displayed + 1] = { stateRow = "pallyPower" }
            end
        elseif key == "actionItems" then
            local state = stateData.actionItems
            local bucket = state and state.bucket
            showState.actionItems = actionItemsOptions.bar
                and StatusCheckInScope(actionItemsOptions.scope)
                and not (actionItemsOptions.hideWhenClear and bucket == "ok")
                and not (actionItemsOptions.hideWhenSolo
                    and bucket == "inactive")
                -- Only ever suppresses a row that's REPORTING work. A clear
                -- list is `ok`, and hiding that is hideWhenClear's job.
                and not (actionItemsOptions.hideWhenNotYours
                    and bucket == "attention"
                    and state.actionable == false)
            if showState.actionItems then
                displayed[#displayed + 1] = { stateRow = "actionItems" }
            end
        elseif foldEntryByKey[key] and not unfolded then
            -- At its first check's place in the order.
            local entry = foldEntryByKey[key]
            if not entry.placed and not entry.finished then
                displayed[#displayed + 1] = entry
            end
            entry.placed = true
        else
            local entry = CoreEntry(key)
            local hides = entry and canFold and self.StatusBarFoldHidden[key]
            foldable = foldable or hides or false
            if hides and not unfolded then
                foldHidden[#foldHidden + 1] = entry.coverage
            elseif entry then
                displayed[#displayed + 1] = entry
            end
        end
    end
    local showEmptyCheck = #displayed == 0 and not foldable
    local rowsH = (#displayed + (showEmptyCheck and 1 or 0)) * ROW_H
    local contentH = rowsH + (foldable and FOLD_BAR_GAP + FOLD_BAR_H or 0)
    ApplyResizeBounds()
    -- Only when the window actually changes shape. SetSize fires OnSizeChanged,
    -- which re-widths and re-lays out every row, and LoadPosition re-anchors the
    -- whole frame with a clamp calculation -- all of it was running on every
    -- repaint, though the shape only moves when a bar appears or disappears (or
    -- the width setting changes). A user drag writes overviewWidth on release,
    -- so a resize still lands here; skipping during the drag also stops this
    -- fighting the drag, which it previously did.
    local wantW = math.max(self.db.profile.settings.overviewWidth or DEFAULT_W,
        RESIZE_MIN_W)
    local wantH = CONTENT_TOP + contentH + PAD + INSET
    if view.paintedW ~= wantW or view.paintedH ~= wantH then
        view.paintedW, view.paintedH = wantW, wantH
        view:SetSize(wantW, wantH)
        LayoutHeader()
        if not view.moving and not view.resizing then LoadPosition() end
    end

    if foldable then
        PaintFoldBar(CONTENT_TOP + rowsH + FOLD_BAR_GAP, unfolded, foldHidden)
    elseif view.foldBar then
        view.foldBar:Hide()
    end

    -- The two state rows draw identically off their bucket; only who is
    -- allowed to be nagged by the glow differs. PallyPower's assignments are
    -- the assistants' to push, so only they see it glow. Action Items goes
    -- finer: `state.actionable` is false when every outstanding item belongs to
    -- someone else, so a raider with no rights over anyone's role but their own
    -- still gets an honest count and no pulsing.
    local stateGlow = {
        pallyPower = pallyPowerOptions.assignmentIssuesGlow
            and self:IsRaidAssistant(),
        actionItems = actionItemsOptions.actionItemsGlow,
    }
    for key in pairs(STATE_ROW_TYPES) do
        if showState[key] then
            local row = view.stateRows[key] or CreateStateRow(key)
            view.stateRows[key] = row
            local state = stateData[key]
            row.bucket, row.label = state.bucket, state.label
            row.count, row.shortLabel = state.count, state.shortLabel
            local glow = stateGlow[key] and state.bucket == "attention"
                and state.actionable ~= false or false
            row.highlight:SetAlpha(glow and 1 or 0)
            local index
            for i, entry in ipairs(displayed) do
                if entry.stateRow == key then index = i break end
            end
            SetRowOffsetCached(row, CONTENT_TOP + (index - 1) * ROW_H)
            SetRowGlow(row, glow)

            -- Every line below is decided by the bucket alone, and the bucket
            -- changes far more rarely than this view repaints.
            if row.paintedBucket ~= state.bucket then
                row.paintedBucket = state.bucket
                local attention = state.bucket == "attention"
                row.stateIcon:ClearAllPoints()
                row.stateIcon:SetSize(attention and 12 or 14, attention and 12 or 14)
                row.statusText:ClearAllPoints()
                if state.bucket == "inactive" then
                    row.stateIcon:SetPoint("LEFT", 3, 0)
                    row.stateIcon:Hide()
                    row.statusText:SetPoint("LEFT", 4, 0)
                    row.statusText:SetPoint("RIGHT", -3, 0)
                    row.statusText:SetTextColor(0.6, 0.6, 0.6)
                elseif state.bucket == "ok" then
                    row.stateIcon:SetTexture(READY_ICON)
                    row.stateIcon:SetPoint("RIGHT", -3, 0)
                    row.stateIcon:Show()
                    row.statusText:SetPoint("LEFT", 3, 0)
                    row.statusText:SetPoint("RIGHT", row.stateIcon, "LEFT", -2, 0)
                    row.statusText:SetTextColor(0.3, 1, 0.3)
                else
                    row.stateIcon:SetTexture(self.WARNING_ICON)
                    row.stateIcon:SetPoint("RIGHT", -3, 0)
                    row.stateIcon:Show()
                    row.statusText:SetPoint("LEFT", 3, 0)
                    row.statusText:SetPoint("RIGHT", row.stateIcon, "LEFT", -3, 0)
                    row.statusText:SetTextColor(1, 0.55, 0)
                end
            end
            LayoutStateRow(row)
            row:Show()
        elseif view.stateRows[key] then
            SetRowGlow(view.stateRows[key], false)
            view.stateRows[key]:Hide()
        end
    end

    local normalIndex = 0
    for displayIndex, entry in ipairs(displayed) do
        if not entry.stateRow then
            normalIndex = normalIndex + 1
            local row = view.rows[normalIndex] or CreateRow(normalIndex)
            local coverage = entry.coverage
            SetTextureCached(row.icon, entry.icon)
            SetTextCached(row.name, entry.awaitingTalents
                and L.STATUS_AWAITING_TALENTS:format(entry.name) or entry.name)
            SetTextCached(row.initial,
                entry.isPaladin and WhoDoesWhat:NameInitials(entry.name) or "")
            row.isPaladin = entry.isPaladin
            row.isPaladinRow = entry.paladinRow
            row.paladinName = entry.paladinName
            row.roleIcon = entry.paladinName and entry.icon or nil
            row.buffKey = entry.buffKey
            row.fold = entry.fold
            row.optionsKey = entry.buffKey
                or (entry.paladinRow and "paladinBuffs" or nil)
                or (entry.fold and entry.fold.key or nil)
            row.flagged = entry.flagged
            row.flaggedAreMissing = coverage.flaggedAreMissing
            row.unavailableClass = entry.unavailableClass
            row.missing = entry.missing
            row.awaitingTalents = entry.awaitingTalents
            row.colorPreview = entry.colorPreview
            row.negative = entry.negative
            -- Nothing worth announcing about a debuff, nor about a bar that
            -- has already filled -- "everyone has it" is what the green bar
            -- and its tick are already saying.
            row.canAnnounce = not entry.negative and coverage.total > 0
                and coverage.correct < coverage.total
            row.saturatedStyle = entry.saturatedStyle or "check"
            row.correct = coverage.correct
            row.anyCorrect = coverage.anyCorrect
            row.total = coverage.total
            row.display = entry.display
            if not row.display or row.display == "default" then
                row.display = self.db.profile.settings.overviewDefaultDisplay
                    or "percent"
            end
            row.status:SetMinMaxValues(0, entry.colorPreview and 1
                or math.max(coverage.total, 1))
            row.status:SetValue(entry.colorPreview and 1 or coverage.correct)
            if entry.barColor then
                row.status:SetStatusBarColor(entry.barColor.r,
                    entry.barColor.g, entry.barColor.b)
            else
                row.status:SetStatusBarColor(CoverageColor(
                    entry.colorPreview and 1 or coverage.correct,
                    entry.colorPreview and 1 or coverage.total, entry.colorRGB))
            end
            -- The background colour is a constant and CreateRow already set it.
            SetRowOffsetCached(row, CONTENT_TOP + (displayIndex - 1) * ROW_H)
            row:Show()
            LayoutProgressLabel(row)
            -- Started after Show so a freshly pooled row's glow animation
            -- begins on a visible frame.
            SetRowGlow(row, entry.glow and not entry.colorPreview)
            -- Rebuild in place so a tooltip left open while buffs land keeps
            -- showing the live list rather than the state it opened on.
            if GameTooltip:IsShown() and GameTooltip:GetOwner() == row then
                ShowRowTooltip(row)
            end
        end
    end
    for i = normalIndex + 1, #view.rows do
        SetRowGlow(view.rows[i], false)
        view.rows[i]:Hide()
    end

    view.emptyCheck:ClearAllPoints()
    view.emptyCheck:SetPoint("TOP", view, "TOP", 0,
        -(CONTENT_TOP + (ROW_H - EMPTY_ICON_SIZE) / 2))
    -- Nothing to show because everything is covered reads as ready; nothing
    -- to show because there is nothing trackable does not.
    view.emptyCheck:SetTexture(paladinTotal + coreTotal > 0
        and READY_ICON or NOT_READY_ICON)
    view.emptyCheck:SetShown(showEmptyCheck)
end

function WhoDoesWhat:SetStatusBarsAnchor(anchor)
    if anchor ~= "TOPLEFT" and anchor ~= "TOPRIGHT"
        and anchor ~= "BOTTOMLEFT" and anchor ~= "BOTTOMRIGHT" then return end
    local settings = self.db.profile.settings
    local oldAnchor = settings.overviewAnchor or "TOPLEFT"
    if not view and settings.overviewPos and not settings.overviewPos.anchor then
        settings.overviewPos.anchor = oldAnchor
    end
    settings.overviewAnchor = anchor
    if not view then return end
    SavePosition()
    LayoutResizeHandle()
    LoadPosition()
    self:RefreshStatusBarsView()
end

-- Everything the Status Bars settings page owns. Per-check options are the
-- Buff Tracking page's and are left alone.
local RESET_SETTINGS = {
    "overviewEnabled", "overviewAnchor", "overviewDefaultDisplay",
    "overviewWidth", "statusBarTooltipAnchor", "statusBarTooltipNames",
    "statusBarHighlightStyle", "statusBarHighlightColor", "statusBarsUnfolded",
}

function WhoDoesWhat:ResetStatusBarSettings()
    local settings = self.db.profile.settings
    -- Straight from the profile defaults rather than from a second list of
    -- values here, so the button and a fresh install cannot disagree.
    local defaults = self.db.defaults and self.db.defaults.profile
        and self.db.defaults.profile.settings or {}
    for _, key in ipairs(RESET_SETTINGS) do
        local value = defaults[key]
        if type(value) == "table" then
            local copy = {}
            for k, v in pairs(value) do copy[k] = v end
            settings[key] = copy
        else
            settings[key] = value
        end
    end
    -- Dropped rather than centred by hand: with no saved position LoadPosition
    -- puts the window in the middle of the screen, which is the one place the
    -- button promises.
    settings.overviewPos = nil
    if view then
        view:SetWidth(settings.overviewWidth)
        LayoutResizeHandle()
        LoadPosition()
    end
    self:UpdateStatusBarsViewVisibility()
end

-- Where combat data is hidden mid-fight (ClientFeatures.combatRestrictions),
-- the bars could only show the pre-pull snapshot, so they hide for the fight.
-- Tracked from the events rather than InCombatLockdown(), which still reads
-- false inside PLAYER_REGEN_DISABLED.
local hideInCombat = WhoDoesWhat.ClientFeatures.combatRestrictions
local inCombat = false

function WhoDoesWhat:UpdateStatusBarsViewVisibility()
    if not self.db.profile.settings.overviewEnabled
        or (hideInCombat and inCombat) then
        if view then view:Hide() end
        return
    end
    EnsureView():Show()
    self:RefreshStatusBarsView()
end

local loader = CreateFrame("Frame")
loader:RegisterEvent("PLAYER_ENTERING_WORLD")
if hideInCombat then
    loader:RegisterEvent("PLAYER_REGEN_DISABLED")
    loader:RegisterEvent("PLAYER_REGEN_ENABLED")
end
loader:SetScript("OnEvent", function(_, event)
    if event ~= "PLAYER_ENTERING_WORLD" then
        inCombat = event == "PLAYER_REGEN_DISABLED"
        WhoDoesWhat:UpdateStatusBarsViewVisibility()
        return
    end
    inCombat = InCombatLockdown()
    WhoDoesWhat:UpdateStatusBarsViewVisibility()
    C_Timer.After(2, function() WhoDoesWhat:UpdateStatusBarsViewVisibility() end)
end)
