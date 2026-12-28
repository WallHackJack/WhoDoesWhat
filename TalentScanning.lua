local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local L = select(2, ...).L

-- LibClassicInspector caches other players' talents from two sources, and only
-- these two: inspecting people who are in range, and broadcasts from players
-- who run the library themselves. It never relays what it knows about a third
-- party, and there is no way to request data, so anyone out of range who isn't
-- running the library stays unknown. The library decides on its own when to
-- inspect and when to broadcast. WDW consumes what arrives, feeding group
-- members' detected specs into the role auto-assignment below; when this
-- particular client performed the live inspect, WDW also shares the compact
-- conclusion with the group (see Sync:ReportTalentObservation).
--
-- The library refuses to load on clients outside Classic/TBC/Wotlk, so
-- LibStub returns nil there rather than erroring.
local Inspector = LibStub("LibClassicInspector", true)

-- Forever answers UnitIsPlayer with a SECRET boolean for units it will not let
-- a tainted addon identify -- "targettarget" while loot is rolling is the case
-- in point -- and the library's UNIT_INVENTORY_CHANGED handler tests that
-- answer for truth, which is itself the error (and blames WhoDoesWhat, since
-- our load is what tainted the path). Libs/ is read-only, so the handler is
-- overlaid here instead: it hangs off the library's frame by event name and is
-- looked up at fire time, so replacing it is enough.
--
-- A unit the client won't identify is one the library could do nothing with
-- anyway -- it caches inventory for OTHER players -- so an unreadable answer
-- drops the event. INSPECT_READY tests the same way one line up, but only for
-- a unit we just inspected by GUID; it is left alone unless it starts erroring.
if Inspector and Inspector.frame and Inspector.frame.UNIT_INVENTORY_CHANGED then
    local frame = Inspector.frame
    local original = frame.UNIT_INVENTORY_CHANGED
    function frame:UNIT_INVENTORY_CHANGED(event, unit, ...)
        if unit and (WhoDoesWhat:IsSecret(UnitIsPlayer(unit))
            or WhoDoesWhat:IsSecret(UnitIsUnit(unit, "player"))) then
            return
        end
        return original(self, event, unit, ...)
    end
end

-- Forever: the library's inspect queue inspects your target every second and
-- keys its cache on UnitGUID, which Forever hands back SECRET for a unit
-- outside your group inside an instance; the first `guid == cached.guid` then
-- throws, every tick. Every queue inspect asks lib:CanInspect first, so that
-- is where an unidentifiable unit is turned away. The queue itself has to keep
-- running: its nearby raid inspects are most of what Forever's INSPECT_READY
-- reader below gets to read in a battleground.
if Inspector and Inspector.CanInspect then
    local original = Inspector.CanInspect
    function Inspector:CanInspect(unitorguid, ...)
        if WhoDoesWhat:IsSecret(unitorguid) then return false end
        if type(unitorguid) == "string" and not unitorguid:find("^Player%-")
            and (WhoDoesWhat:IsSecret(UnitGUID(unitorguid))
                or WhoDoesWhat:IsSecret(UnitIsPlayer(unitorguid))) then
            return false
        end
        return original(self, unitorguid, ...)
    end
end

-- The same SECRET UnitGUID breaks the queue's other half: each tick it turns a
-- queued GUID back into a unit token with lib:PlayerGUIDToUnitToken, which
-- walks player, group, target, focus, mouseover, nameplates and their targets
-- comparing `UnitGUID(unit) == guid`. In a battleground (Alterac Valley was
-- the report) an enemy target answers SECRET, and that comparison throws --
-- blamed on WhoDoesWhat, every tick while the queue is non-empty. Every caller
-- inside the library looks the method up on `lib` at call time, so replacing
-- it here covers them all. Same walk, same order, but a unit whose GUID the
-- client won't show is simply not a match, and the search moves on.
if Inspector and Inspector.PlayerGUIDToUnitToken then
    local GUIDIsPlayer = C_PlayerInfo and C_PlayerInfo.GUIDIsPlayer
    local IsSecret = WhoDoesWhat.IsSecret
    local NEAR_UNITS = { "target", "focus", "mouseover" }
    local NEAR_TARGET_UNITS = { "targettarget", "focustarget", "mouseovertarget" }

    local function UnitHasGUID(unit, guid)
        local ok, unitGuid = pcall(UnitGUID, unit)
        if not ok or IsSecret(WhoDoesWhat, unitGuid) then return false end
        return unitGuid == guid
    end

    function Inspector:PlayerGUIDToUnitToken(guid)
        if type(guid) ~= "string" or IsSecret(WhoDoesWhat, guid) then return nil end
        if GUIDIsPlayer and not GUIDIsPlayer(guid) then return nil end
        if UnitHasGUID("player", guid) then return "player" end
        if IsInGroup() and IsGUIDInGroup(guid) then
            if IsInRaid() then
                for i = 1, 40 do
                    if UnitHasGUID("raid" .. i, guid) then return "raid" .. i end
                end
            else
                for i = 1, 4 do
                    if UnitHasGUID("party" .. i, guid) then return "party" .. i end
                end
            end
        end
        for _, unit in ipairs(NEAR_UNITS) do
            if UnitHasGUID(unit, guid) then return unit end
        end
        if GetCVar("nameplateShowFriends") == "1" or GetCVar("nameplateShowEnemies") == "1" then
            local plates = GetNamePlates and GetNamePlates()
            for _, plate in ipairs(plates or {}) do
                -- TBC Anniversary 2.5.6: a plate's token can be stale, and
                -- UnitExists/UnitGUID throw on it rather than answer nil.
                local unit = plate.namePlateUnitToken
                    or (plate.UnitFrame and plate.UnitFrame.unit)
                    or plate.unitToken
                if type(unit) == "string" and unit ~= "" then
                    local ok, exists = pcall(UnitExists, unit)
                    if ok and not IsSecret(WhoDoesWhat, exists) and exists
                        and UnitHasGUID(unit, guid) then
                        return unit
                    end
                end
            end
        end
        for _, unit in ipairs(NEAR_TARGET_UNITS) do
            if UnitHasGUID(unit, guid) then return unit end
        end
        return nil
    end
end

-- The library's addon-message prefix, needed only by the raw logging below.
local INSPECTOR_PREFIX = "LCIV1"

-- WDW role id per talent tab, indexed by the library's specIndex (the tab
-- with the most points), keyed by the uppercase english class token. Tab
-- order is the TBC talent-frame order.
--
-- Inherently undetectable from a spec: warlock_firetank, druid_dreamstate
-- and custom roles -- those only ever arrive by hand, and
-- AutoAssignDetectedRole is built to leave them alone. Feral tanks and cat
-- DPS share one tree, so the guess here is always cat DPS; on Forever a marker
-- talent can settle it (VARIANT_ROLES), and otherwise OnTalentsReady recovers
-- the tank from tank cues (WDW feral-tank role / TANK flag / MAINTANK) before
-- auto-assigning, and a manual correction to Feral Tank sticks anyway.
local SPEC_ROLES = {
    WARRIOR = { "warrior_arms", "warrior_fury", "warrior_prot" },
    PALADIN = { "paladin_holy", "paladin_prot", "paladin_ret" },
    HUNTER  = { "hunter_bm", "hunter_mm", "hunter_surv" },
    ROGUE   = { "rogue_assassin", "rogue_combat", "rogue_sub" },
    PRIEST  = { "priest_disc", "priest_holy", "priest_shadow" },
    SHAMAN  = { "shaman_ele", "shaman_enh", "shaman_resto" },
    MAGE    = { "mage_arcane", "mage_fire", "mage_frost" },
    WARLOCK = { "warlock_affl", "warlock_demo", "warlock_destro" },
    DRUID   = { "druid_balance", "druid_feral_dps", "druid_resto" },
}

-- What a marker talent (see TRAIT_MARKERS) turns a tree's role into. A
-- marker only refines the tree the points already picked: Divine Precision on
-- a Retribution paladin who dipped into Holy says nothing about their role.
-- Holy Shock does (holyShock, set in TraitTreePoints): a Retribution paladin
-- reaching that far into Holy is a Shockadin.
local VARIANT_ROLES = {
    paladin_holy = { shockadin = "paladin_shockadin" },
    paladin_ret = { holyShock = "paladin_shockadin" },
    priest_disc = { smite = "priest_smite" },
    druid_feral_dps = { cat = "druid_feral_dps", bear = "druid_feral_tank" },
}

local function DetectedRoleFor(playerKey, class, specIndex, variant)
    local detected = class and specIndex and SPEC_ROLES[class] and SPEC_ROLES[class][specIndex]
    local refined = variant and VARIANT_ROLES[detected] and VARIANT_ROLES[detected][variant]
    if refined then return refined end

    -- Feral druids (cat DPS and bear tank) share the Feral Combat tree. Keep
    -- the tank interpretation when the board or Blizzard already says tank.
    if detected == "druid_feral_dps" then
        if WhoDoesWhat.db.profile.assignments[playerKey] == "druid_feral_tank"
            or (UnitGroupRolesAssigned and UnitGroupRolesAssigned(playerKey) == "TANK")
            -- A mark we can't remove can outlive the tank role, so it is no
            -- evidence there: it would turn a cat pick straight back to bear.
            or (WhoDoesWhat.ClientFeatures.clearMainTank
                and WhoDoesWhat:IsMainTank(playerKey)) then
            detected = "druid_feral_tank"
        end
    end

    return detected
end

-- Which WDW roles a talent spread reads as -- normally one, but a feral druid
-- gets both: cat and bear share the Feral Combat tree, so the points genuinely
-- cannot tell them apart and showing one icon would be picking a side -- unless
-- a Forever marker talent already did.
local function RolesForSpec(class, specIndex, variant)
    local id = class and specIndex and SPEC_ROLES[class] and SPEC_ROLES[class][specIndex]
    if not id then return nil end
    local refined = variant and VARIANT_ROLES[id] and VARIANT_ROLES[id][variant]
    if refined then return { refined } end
    if id == "druid_feral_dps" then return { id, "druid_feral_tank" } end
    return { id }
end

-- WoW Forever has no Era talent API (Compat.lua stubs it empty), so the library
-- counts nobody as having spent a point. Its talents are one Retail-style trait
-- tree with one shared point pool, but the three Era trees are still laid out
-- side by side in it: four columns each, 600 apart, with a far wider gap
-- between trees (druid, mage and paladin alike: 1020-2820, 5020-6820,
-- 9080-10880). So a node's tree is which band its x falls in, and the bands
-- are split at the two widest gaps -- read from the layout rather than
-- hard-coded, so a class with a different spacing still splits.
--
-- Our own tree is the active config. Anyone else's is the inspect config,
-- which holds whoever was inspected last and is read the moment INSPECT_READY
-- names them (see the watcher at the bottom of this file).
local USES_TRAIT_TREE = WhoDoesWhat.ClientFeatures.isForever
local INSPECT_CONFIG_ID = Constants and Constants.TraitConsts
    and Constants.TraitConsts.INSPECT_TRAIT_CONFIG_ID or -1
-- Fewer nodes than this on one side of a gap is a stray, not a talent tree.
local MIN_TREE_NODES = 5

-- Forever builds that read as the wrong role by points alone, each told by one
-- talent nobody in the other role would take, keyed by the spell its trait
-- definition grants (an id, so any client language matches) -> the variant
-- VARIANT_ROLES maps. Holy-spell hit is worthless to a healer, so Divine
-- Precision (Holy) and Holy Precision (Discipline) mean a Shockadin and a Smite
-- priest; Power in Light, which only buffs Smite, sits in Discipline's first
-- row where a healer may still pass through it, so it is not used. Natural
-- Reaction (dodge, rage when dodging) is bear-only, Shifting Power (Cat Form
-- only) is cat-only; a druid with both, or neither, is left to the tank cues.
local TRAIT_MARKERS = {
    -- TODO(beta dump): replace the placeholder keys with the spell ids.
    [-1] = "shockadin", -- Divine Precision
    [-2] = "smite", -- Holy Precision
    [-3] = "bear", -- Natural Reaction
    [-4] = "cat", -- Shifting Power
}

-- The one marker variant among a tree's purchased nodes, or nil for none or
-- for two that disagree.
local function TraitVariant(configID, nodes)
    if not (C_Traits.GetEntryInfo and C_Traits.GetDefinitionInfo) then return nil end
    local variant
    for _, node in ipairs(nodes) do
        if (node.ranksPurchased or 0) > 0 then
            for _, entryID in ipairs(node.entryIDs or {}) do
                local entry = C_Traits.GetEntryInfo(configID, entryID)
                local definition = entry and entry.definitionID
                    and C_Traits.GetDefinitionInfo(entry.definitionID)
                local found = definition and TRAIT_MARKERS[definition.spellID]
                if found then
                    if variant and variant ~= found then return nil end
                    variant = found
                end
            end
        end
    end
    return variant
end

-- Holy Shock, by name: its Forever trait spell id isn't known, and a name
-- from the Era spell matches in any client language.
local HOLY_SHOCK = GetSpellInfo(20473) or "Holy Shock"

-- Whether any purchased node grants the talent named `name`.
local function TraitPurchased(configID, nodes, name)
    if not (C_Traits.GetEntryInfo and C_Traits.GetDefinitionInfo) then return false end
    for _, node in ipairs(nodes) do
        if (node.ranksPurchased or 0) > 0 then
            for _, entryID in ipairs(node.entryIDs or {}) do
                local entry = C_Traits.GetEntryInfo(configID, entryID)
                local definition = entry and entry.definitionID
                    and C_Traits.GetDefinitionInfo(entry.definitionID)
                if definition and (definition.overrideName == name
                    or (definition.spellID and GetSpellInfo(definition.spellID)) == name) then
                    return true
                end
            end
        end
    end
    return false
end

local function TraitTreePoints(configID)
    if not (C_ClassTalents and C_ClassTalents.GetActiveConfigID and C_Traits) then
        return nil
    end
    configID = configID or C_ClassTalents.GetActiveConfigID()
    local config = configID and C_Traits.GetConfigInfo(configID)
    local treeID = config and config.treeIDs and config.treeIDs[1]
    if not treeID then return nil end

    local nodes = {}
    for _, nodeID in ipairs(C_Traits.GetTreeNodes(treeID) or {}) do
        local info = C_Traits.GetNodeInfo(configID, nodeID)
        if info and info.posX then nodes[#nodes + 1] = info end
    end
    if #nodes == 0 then return nil end
    table.sort(nodes, function(a, b) return a.posX < b.posX end)

    -- The two widest gaps are the two tree boundaries. Measuring a column step
    -- instead broke on the first stray node: the paladin tree has one at 5030
    -- beside the 5020 column, which made the "step" 10 and every column its own
    -- tree. The boundaries (~2200) dwarf any gap inside a tree (600, or 1200
    -- past an empty column), so the widest two are the right two regardless.
    --
    -- A boundary must also leave a real tree on either side. The hunter tree
    -- has a node at 102800 (beside the 10280 column, a zero too many), and the
    -- 91920 gap in front of it otherwise wins: all of Beast Mastery and
    -- Marksmanship became one tree and every hunter read as Beast Mastery.
    local first, second -- node indices that start the second and third trees
    local firstGap, secondGap = 0, 0
    for i = MIN_TREE_NODES + 1, #nodes - MIN_TREE_NODES + 1 do
        local gap = nodes[i].posX - nodes[i - 1].posX
        if gap > firstGap then
            second, secondGap = first, firstGap
            first, firstGap = i, gap
        elseif gap > secondGap then
            second, secondGap = i, gap
        end
    end
    -- Fewer than three distinct columns is a layout we don't understand; say
    -- nothing rather than guess a spec from it.
    if not (first and second and secondGap > 0) then return nil end
    if first > second then first, second = second, first end

    local points = { 0, 0, 0 }
    for i, node in ipairs(nodes) do
        local tab = i < first and 1 or i < second and 2 or 3
        points[tab] = points[tab] + (node.ranksPurchased or 0)
    end
    points.variant = TraitVariant(configID, nodes)
    -- Retribution in the lead (SpecFromPoints' rule) with Holy Shock bought:
    -- a Shockadin. Only a paladin's tree has Holy Shock.
    if points[3] > points[1] and points[3] > points[2]
        and TraitPurchased(configID, nodes, HOLY_SHOCK) then
        points.variant = "holyShock"
    end
    return points
end

-- The library's rule: the tree with the most points, first tree on a tie.
local function SpecFromPoints(points)
    local specIndex, mostPoints, spent = nil, 0, 0
    for i = 1, 3 do
        local n = points and points[i] or 0
        spent = spent + n
        if n > mostPoints then specIndex, mostPoints = i, n end
    end
    return specIndex, spent
end

-- guid -> per-tree points from the last inspect of that player on Forever.
-- Session-only, like the library's own cache: the inspect config is gone the
-- moment someone else is inspected, so this is the only place it survives.
local inspectedPoints = {}

-- The same for players outside the group, read only because the tooltip asked
-- (the "scan players outside your group" setting). Kept apart so a stranger
-- who later joins is still inspected and auto-assigned as a group member.
-- strangerAsked is guid -> when we last asked, for throttling and for telling
-- our own inspects from anyone else's.
local strangerPoints = {}
local strangerAsked = {}

-- Per-tree points for any player, from whichever source this client has:
-- the trait tree on Forever, the library everywhere else.
local function TalentPoints(guid)
    if USES_TRAIT_TREE then
        local points = guid == UnitGUID("player") and TraitTreePoints()
            or inspectedPoints[guid] or strangerPoints[guid]
        if not points then return nil end
        return points[1], points[2], points[3], points.variant
    end
    return Inspector:GetTalentPoints(guid)
end

-- Forever: your other spec group's points, read from that group's own trait
-- config. nil without a second group or with nothing spent in it.
local function OwnOffspecPoints()
    local SI = C_SpecializationInfo
    if not (SI and SI.GetCombatConfigIDForSpecGroup and GetNumSpecGroups
        and GetNumSpecGroups() > 1) then
        return nil
    end
    local configID = SI.GetCombatConfigIDForSpecGroup(SI.GetActiveSpecGroup() == 1 and 2 or 1)
    local points = configID and TraitTreePoints(configID)
    if not points or points[1] + points[2] + points[3] <= 0 then return nil end
    return points
end

local function SpecializationFor(guid)
    if USES_TRAIT_TREE then
        local t1, t2, t3 = TalentPoints(guid)
        return SpecFromPoints(t1 and { t1, t2, t3 })
    end
    return Inspector:GetSpecialization(guid)
end

-- Ask for an inspect, answering like the library's DoInspect (1 sent now,
-- 2 queued, 0 refused). Forever inspects at any distance -- two rogues across
-- the world read fine -- but DoInspect still demands the Era ~28 yard
-- CheckInteractDistance, so there we go straight to NotifyInspect behind only
-- Blizzard's own CanInspect.
local function RequestInspect(unit)
    if not USES_TRAIT_TREE then return Inspector:DoInspect(unit) end
    if not (UnitExists(unit) and UnitIsConnected(unit)) then return 0 end
    if CanInspect and not CanInspect(unit, false) then return 0 end
    -- An open Inspect window shows whoever was inspected last; don't swap
    -- someone else in under it.
    if InspectFrame and InspectFrame:IsShown() then return 0 end
    NotifyInspect(unit)
    return 1
end

-- Inspect a player outside the group for the unit tooltip. Throttled twice
-- over, because hovering through a crowd asks for one per player: at most one
-- inspect every STRANGER_INTERVAL, and a player we already asked about is not
-- asked again for STRANGER_RETRY (an answer usually arrives in a second; the
-- retry is for one that never did). Never in combat, and group members are
-- left to the group path, which also auto-assigns them.
local STRANGER_INTERVAL = 1.5
local STRANGER_RETRY = 60
local lastStrangerInspect = 0

function WhoDoesWhat:RequestStrangerInspect(unit)
    if not (USES_TRAIT_TREE or Inspector) or InCombatLockdown() then return end
    local guid = UnitGUID(unit)
    if not guid or self:IsSecret(guid) or guid == UnitGUID("player")
        or IsGUIDInGroup(guid) then
        return
    end
    local now = GetTime()
    local asked = strangerAsked[guid]
    if asked and now - asked < STRANGER_RETRY then return end
    if now - lastStrangerInspect < STRANGER_INTERVAL then return end
    local sent = RequestInspect(unit)
    if sent and sent ~= 0 then
        strangerAsked[guid] = now
        lastStrangerInspect = now
    end
end

-- What the Members window shows in its Talents column: the per-tab point
-- spread the library has cached for this unit, and the role(s) that spread
-- reads as. nil while nothing has been seen -- an out-of-range player who
-- doesn't run the library themselves stays unknown until someone gets close.
-- `offspec` asks for their other talent group instead: nil on a client
-- without dual spec (the library answers nothing for group 2). Forever's
-- inspect carries only the active tree, so there it is your own second group
-- or what another WDW user sent over sync.
function WhoDoesWhat:GetTalentSnapshot(unit, offspec)
    local guid = Inspector and unit and UnitExists(unit) and UnitGUID(unit)
    if not guid then return nil end
    local t1, t2, t3, variant, specIndex
    if offspec and USES_TRAIT_TREE then
        local p = guid == UnitGUID("player") and OwnOffspecPoints()
            or self:GetSyncedOffspec(self:UnitKey(unit))
        if not p then return nil end
        t1, t2, t3 = p[1], p[2], p[3]
        specIndex = SpecFromPoints(p)
    elseif offspec then
        local active = Inspector:GetActiveTalentGroup(guid)
        if not active then return nil end
        local group = active == 1 and 2 or 1
        t1, t2, t3 = Inspector:GetTalentPoints(guid, group)
        specIndex = t1 and Inspector:GetSpecialization(guid, group)
    else
        t1, t2, t3, variant = TalentPoints(guid)
    end
    if not (t1 and t2 and t3) or t1 + t2 + t3 <= 0 then return nil end
    specIndex = specIndex or SpecializationFor(guid)
    local _, class = UnitClass(unit)
    -- Tree names come along for the ride: the window shows the role the spread
    -- reads as, and keeps the raw "Holy 5 / Protection 0 / Retribution 46" for
    -- the tooltip, where a bare 5/0/46 would need the reader to know tab order.
    local specNames = nil
    if class and SPEC_ROLES[class] then
        specNames = {}
        for i = 1, 3 do
            specNames[i] = Inspector:GetSpecializationName(class, i, true)
        end
    end
    return {
        points = { t1, t2, t3 },
        specNames = specNames,
        roleIds = RolesForSpec(class, specIndex, variant),
    }
end

-- True when this unit's talents have been read and nothing is spent -- told
-- apart from never read, which GetTalentSnapshot's nil covers too. Judged by
-- points, not level, so a talent point handed out early still counts.
function WhoDoesWhat:UnitTalentsReadEmpty(unit)
    local guid = (USES_TRAIT_TREE or Inspector) and unit and UnitExists(unit)
        and UnitGUID(unit)
    if not guid then return false end
    local t1, t2, t3 = TalentPoints(guid)
    return t1 ~= nil and t1 + t2 + t3 == 0
end

-- The same shape for a fake raider (FakeRaid.lua), which has no unit to
-- inspect: the spread a max-level player of their roster spec would carry --
-- the spec tree minus 20, 20 in the next tree over. Read from the ROSTER spec,
-- not the board, so reassigning a fake by hand still disagrees with its
-- "talents" the way it would for a real player.
function WhoDoesWhat:GetFakeTalentSnapshot(name)
    local fm = self.FakeRaid and self.FakeRaid.BY_NAME[name]
    local ids = fm and SPEC_ROLES[fm.class]
    if not ids then return nil end
    local specIndex = fm.role == "druid_feral_tank" and 2 or nil
    for i, id in ipairs(ids) do
        if id == fm.role then specIndex = i end
    end
    if not specIndex then return nil end

    local total = (GetMaxPlayerLevel and GetMaxPlayerLevel() or 70) - 9
    local points = { 0, 0, 0 }
    points[specIndex] = total - 20
    points[specIndex % 3 + 1] = 20
    local specNames = nil
    if Inspector then
        specNames = {}
        for i = 1, 3 do
            specNames[i] = Inspector:GetSpecializationName(fm.class, i, true)
        end
    end
    return {
        points = points,
        specNames = specNames,
        roleIds = RolesForSpec(fm.class, specIndex),
    }
end

-- The roles a talent spread can actually name. Anything outside this set --
-- warlock_firetank, druid_dreamstate, custom roles -- is a hand-made call the
-- points can neither confirm nor contradict, so it must never be reported as
-- disagreeing with the scan; there is no rescan that would ever settle it.
local DETECTABLE_ROLES = { druid_feral_tank = true }
for _, ids in pairs(SPEC_ROLES) do
    for _, id in ipairs(ids) do DETECTABLE_ROLES[id] = true end
end
for _, refined in pairs(VARIANT_ROLES) do
    for _, id in pairs(refined) do DETECTABLE_ROLES[id] = true end
end

-- Can a talent spread say anything at all about this role? The roster-issue
-- pass (ActionItems.lua) asks before it lets the scan argue with anything: a
-- role the points can't name must not put a warning on the row, either way.
--
-- There used to be a TalentsContradictRole(unit, roleId) beside this, answering
-- "does the last scan disagree with the board" in one call. The roster pass
-- replaced it: it compares the scan against the group flag as well, and blames
-- whichever of the three is the odd one out, so a single yes/no against the
-- board alone can no longer decide anything on its own.
--
-- Either way the disagreement is a stale board, not a bug: AutoAssignDetectedRole
-- deliberately lets a first sighting lose to an existing assignment, so a role
-- picked before anyone could inspect them stays put even once the talents say
-- otherwise -- which is exactly what the warning is for.
function WhoDoesWhat:TalentsCanJudgeRole(roleId)
    return (roleId and DETECTABLE_ROLES[roleId]) and true or false
end

-- Players we've asked the library to re-inspect and not yet heard back on, as
-- playerKey -> the time the request goes stale. An inspect can simply never
-- answer (they walked out of range, we're in combat, they logged), so entries
-- expire rather than leaving a Rescan button dead for the rest of the raid.
local rescanPending = {}
local RESCAN_TIMEOUT = 10

function WhoDoesWhat:IsTalentRescanPending(playerKey)
    local expiry = rescanPending[playerKey]
    if not expiry then return false end
    if GetTime() >= expiry then
        rescanPending[playerKey] = nil
        return false
    end
    return true
end

-- One player's RescanUtilityTalents: replay whatever is cached right now, then
-- ask for a fresh inspect. The inspect lands async through TALENTS_READY, which
-- clears the pending mark and repaints; the timer covers the case where it
-- never lands at all.
function WhoDoesWhat:RescanPlayerTalents(unit, playerKey)
    if not (Inspector and self.db and unit and UnitExists(unit)) then return end
    local guid = UnitGUID(unit)
    if not guid then return end

    local isSelf = guid == UnitGUID("player")
    if isSelf or (Inspector:GetLastCacheTime(guid) or 0) ~= 0 then
        self:OnTalentsReady("TALENTS_READY", guid, false, not isSelf)
    end
    -- Our own talents come from the client directly; there is nothing to
    -- inspect and so nothing to wait for.
    if not isSelf then
        rescanPending[playerKey] = GetTime() + RESCAN_TIMEOUT
        RequestInspect(unit)
        C_Timer.After(RESCAN_TIMEOUT + 0.1, function()
            self:RefreshMembersView()
            self:RefreshBoardViews()
        end)
    end
    -- Members explicitly, not through RequestFullRefresh: the Rescan button
    -- lives on that window and has to go grey the instant it's pressed, and the
    -- request path collapses repaints for up to half a second.
    self:RefreshMembersView()
    self:RefreshBoardViews()
end

-- The four talents that decide which paladin should carry which blessing,
-- located by their fixed grid position: tab (1 Holy, 2 Protection,
-- 3 Retribution), tier (row, top = 1) and column (left = 1). ClientFeatures
-- selects the Classic Era or TBC layout.
--
-- We read ranks by (tier, column) rather than a talent index because the
-- native GetTalentInfo(tab, i) index order is NOT stable on this client
-- (NovaRaidCompanion sorts by row/column for the same reason). LibClassicInspector
-- assumes native order == its static-table order and reads ranks positionally,
-- so on the Anniversary client its cached ranks land under the wrong talent (a
-- paladin's Kings point surfaced under a neighbour). Coordinates are order-proof.
--
-- The 1-point talents (Kings, Sanctuary) *grant* their blessing outright (no
-- talent = can't cast it); the multi-rank ones improve a baseline blessing.
-- Salvation and Light have no talent.
local PALADIN_BUFF_TALENTS = WhoDoesWhat.ClientFeatures.paladinBuffTalents
local BUFF_TALENTS = WhoDoesWhat.ClientFeatures.buffTalents
-- Improved Healthstone (0-2): Demonology, first row, first column.
local WARLOCK_HEALTHSTONE_TALENT = { tab = 2, tier = 1, column = 1 }

-- Read one talent's rank straight from the client's native talent API, found
-- by its (tier, column) so the unstable index order doesn't matter. isInspect
-- selects the inspected unit's data (the inspection LibClassicInspector just
-- performed is still current when it fires TALENTS_READY) vs the local
-- player's own. Returns 0 if the talent isn't found.
local function NativeRankAt(t, isInspect, group)
    -- +10 headroom: the native list can have nil gaps with a real talent past
    -- the reported count (NRC guards the same way); nil entries are skipped.
    for i = 1, (GetNumTalents(t.tab, isInspect) or 0) + 10 do
        local name, _, row, column, rank = GetTalentInfo(t.tab, i, isInspect, nil, group)
        if name and row == t.tier and column == t.column then
            return rank or 0
        end
    end
    return 0
end

-- The local player's own rank in a talent found by NAME, across every tree.
-- Returns the rank and whether a talent of that name exists at all, so a caller
-- that HIDES something on a zero rank can tell "not talented" apart from "no
-- such talent on this client" and stay quiet in the second case.
--
-- By name rather than by (tier, column) because the caller -- the buffing bar,
-- asking whether a talent-granted aura is actually granted -- is matching a
-- SPELL name it already holds, and a talent that grants a spell carries that
-- spell's name. Both strings come from this client, so it is locale-proof, and
-- unlike a coordinate it cannot be quietly wrong when a tree is laid out
-- differently than we assumed (which is exactly how the first cut of this
-- failed). Callers cache the answer: it only changes on a respec.
-- Called plainly, with none of the isInspect/isPet/group arguments the scans
-- above pass: this only ever asks about the player's own current spec, that is
-- the form the client answers reliably here, and a group index it doesn't like
-- comes back as a nil name for every talent -- which reads as "no such talent"
-- and would quietly wave the aura through.
--
-- Forever has none of that API (Compat.lua answers it empty), so there the same
-- question goes to the active trait tree: a node's entry names the spell it
-- grants through its definition. Still by name, which matters twice over on a
-- client that moved talents around -- Trueshot Aura sits in Marksmanship's
-- fourth row there, not its seventh.
local function TraitRankByName(talentName)
    if not (C_ClassTalents and C_ClassTalents.GetActiveConfigID and C_Traits
        and C_Traits.GetEntryInfo and C_Traits.GetDefinitionInfo) then
        return 0, false
    end
    local configID = C_ClassTalents.GetActiveConfigID()
    local config = configID and C_Traits.GetConfigInfo(configID)
    local treeID = config and config.treeIDs and config.treeIDs[1]
    if not treeID then return 0, false end

    for _, nodeID in ipairs(C_Traits.GetTreeNodes(treeID) or {}) do
        local node = C_Traits.GetNodeInfo(configID, nodeID)
        for _, entryID in ipairs(node and node.entryIDs or {}) do
            local entry = C_Traits.GetEntryInfo(configID, entryID)
            local definition = entry and entry.definitionID
                and C_Traits.GetDefinitionInfo(entry.definitionID)
            local spellName = definition and definition.spellID
                and GetSpellInfo(definition.spellID)
            if definition and (spellName == talentName
                or definition.overrideName == talentName) then
                return node.ranksPurchased or 0, true
            end
        end
    end
    return 0, false
end

--@do-not-package@
local devNamespace = select(2, ...)
-- /run WhoDoesWhat:DumpTraitTree() - TEMPORARY developer tool: every node of a
-- Forever trait tree (position, node id, rank, and each entry's definition,
-- spell id and spell name) in a copy window. Our own tree, or pass a unit
-- ("target") to inspect someone and dump theirs when INSPECT_READY lands.
function WhoDoesWhat:DumpTraitTree(unit)
    local function Dump(configID, label)
        local config = configID and C_Traits.GetConfigInfo(configID)
        local treeID = config and config.treeIDs and config.treeIDs[1]
        if not treeID then
            self:Print("No trait tree for " .. label .. " (config " .. tostring(configID) .. ").")
            return
        end
        local nodes = {}
        for _, nodeID in ipairs(C_Traits.GetTreeNodes(treeID) or {}) do
            local node = C_Traits.GetNodeInfo(configID, nodeID)
            if node and node.posX then nodes[#nodes + 1] = node end
        end
        table.sort(nodes, function(a, b)
            if a.posX ~= b.posX then return a.posX < b.posX end
            return a.posY < b.posY
        end)
        local lines = { string.format("%s: config %s, tree %s, %d nodes, build %s",
            label, tostring(configID), tostring(treeID), #nodes, (GetBuildInfo())) }
        for _, node in ipairs(nodes) do
            for _, entryID in ipairs(node.entryIDs or {}) do
                local entry = C_Traits.GetEntryInfo(configID, entryID)
                local definition = entry and entry.definitionID
                    and C_Traits.GetDefinitionInfo(entry.definitionID)
                local spellID = definition and definition.spellID
                lines[#lines + 1] = string.format(
                    "x%d y%d node %d %d/%d entry %d def %s spell %s %s",
                    node.posX, node.posY, node.ID, node.ranksPurchased or 0,
                    node.maxRanks or 0, entryID, tostring(entry and entry.definitionID),
                    tostring(spellID), tostring(spellID and GetSpellInfo(spellID)
                        or definition and definition.overrideName))
            end
        end
        -- Kept in saved variables too, so a /reload hands it to the repo side.
        self.db.global.traitDump = self.db.global.traitDump or {}
        self.db.global.traitDump[label] = lines
        devNamespace.UI.ShowCopyText("WhoDoesWhatTraitDump", "Trait tree: " .. label,
            table.concat(lines, "\n"))
    end

    if not unit or UnitIsUnit(unit, "player") then
        Dump(C_ClassTalents.GetActiveConfigID(), UnitName("player"))
        return
    end
    local guid, label = UnitGUID(unit), UnitName(unit)
    local watch = CreateFrame("Frame")
    watch:RegisterEvent("INSPECT_READY")
    watch:SetScript("OnEvent", function(_, _, readyGUID)
        if readyGUID ~= guid then return end
        watch:UnregisterAllEvents()
        Dump(INSPECT_CONFIG_ID, label)
    end)
    NotifyInspect(unit)
end
--@end-do-not-package@

function WhoDoesWhat:GetOwnTalentRankByName(talentName)
    if not talentName then return 0, false end
    if USES_TRAIT_TREE then return TraitRankByName(talentName) end
    for tab = 1, (GetNumTalentTabs() or 3) do
        for i = 1, (GetNumTalents(tab) or 0) + 10 do
            local name, _, _, _, rank = GetTalentInfo(tab, i)
            if name == talentName then return rank or 0, true end
        end
    end
    return 0, false
end

-- Save a paladin's buff-talent ranks under their name key. Ranks are read from
-- the client's native talent API by (tier, column) -- see PALADIN_BUFF_TALENTS
-- for why the library's positional cache can't be trusted on this client.
--
-- Only a fresh inspect (isInspect) or the local player exposes correct native
-- data; a cache replay (roster sweep, broadcast) has nothing live to read, so
-- we skip rather than overwrite good data with zeros. Runs on every inspect of
-- a paladin, so a respec's re-scan overwrites the old numbers.
function WhoDoesWhat:ScanPaladinBuffTalents(guid, playerKey, isInspect)
    if not BUFF_TALENTS then return end
    if not (isInspect or guid == UnitGUID("player")) then return end

    local group = GetActiveTalentGroup(isInspect) or 1
    local ranks = {}
    for _, t in ipairs(PALADIN_BUFF_TALENTS) do
        ranks[t.key] = NativeRankAt(t, isInspect, group)
    end
    self.db.profile.paladinBuffTalents[playerKey] = ranks
end

-- A paladin's buff-talent ranks ({ might, wisdom, kings, sanctuary }), or nil
-- while their talents haven't been seen yet. A provisional PallyPower import
-- also has _source="pallypower"; this native scan replaces the whole table,
-- removing that tag and solidifying the result.
--
-- Where no talent affects a blessing every paladin is fully known already, so
-- nobody waits on a scan and every blessing weighs the same for everyone.
local NO_BUFF_TALENTS = {}
function WhoDoesWhat:GetPaladinBuffTalents(playerName)
    if not BUFF_TALENTS then return NO_BUFF_TALENTS end
    return self.db and self.db.profile.paladinBuffTalents[playerName] or nil
end

function WhoDoesWhat:ScanWarlockHealthstoneTalent(guid, playerKey, isInspect)
    if not self.WarlockHealthstone then return end
    if not (isInspect or guid == UnitGUID("player")) then return end

    local group = GetActiveTalentGroup(isInspect) or 1
    self.db.profile.warlockHealthstoneTalents[playerKey] =
        NativeRankAt(WARLOCK_HEALTHSTONE_TALENT, isInspect, group)
end

function WhoDoesWhat:GetWarlockHealthstoneTalent(playerName)
    if not self.WarlockHealthstone then return nil end
    return self.db and self.db.profile.warlockHealthstoneTalents[playerName] or nil
end

-- Every improvement rank this class supplies, read out of one talent group.
-- nil when the class supplies none.
--
-- A gated buff -- one with a `requiredTalent`, meaning Divine Spirit -- stores
-- `false` for a spec that never spent the point granting the spell. That is a
-- different answer from an unimproved 0: a shadow priest with no Divine Spirit
-- cannot cast it at all, where a 0/2 priest casts it plain.
--
-- gatedOnly restricts the read to those buffs, which is all the offspec pass
-- wants: a druid's inactive Improved Mark rank tells you nothing, because they
-- will buff you out of the spec they are standing in. A nil group is the
-- offspec pass on a player who has no second talent group -- every gated buff
-- reads `false` there, which is the true answer and the same one a second spec
-- without the talent would give.
local function CoreBuffRanksForGroup(self, class, isInspect, group, gatedOnly)
    local ranks
    for key, buff in pairs(self.StatusBarChecks) do
        local talent = buff.improvedTalent
        if talent and string.upper(buff.className) == class
            and (buff.requiredTalent or not gatedOnly) then
            ranks = ranks or {}
            if buff.requiredTalent and (group == nil
                or NativeRankAt(buff.requiredTalent, isInspect, group) == 0) then
                ranks[key] = false
            else
                ranks[key] = NativeRankAt(talent, isInspect, group)
            end
        end
    end
    return ranks
end

-- Save the improvement rank for any raid-wide buff supplied by this class.
-- As with paladin ranks, only the local player or a fresh inspect has native
-- talent data in the right order; WDW sync carries each provider's own rank
-- to the rest of the group.
--
-- Both talent groups are read where the client has two, but only for the
-- gated buffs, and the second one lands under `offspec` so the active spec
-- stays the plain number every existing reader expects. The question it
-- answers is "could this priest supply Divine Spirit at all", which a raid
-- with one disc-offspec shadow priest cannot answer from the active spec.
function WhoDoesWhat:ScanCoreBuffTalents(guid, playerKey, class, isInspect)
    if not BUFF_TALENTS then return end
    if not (isInspect or guid == UnitGUID("player")) then return end

    local active = GetActiveTalentGroup(isInspect) or 1
    local ranks = CoreBuffRanksForGroup(self, class, isInspect, active) or {}
    local groups = GetNumTalentGroups
        and (GetNumTalentGroups(isInspect) or 1) or 1
    ranks.offspec = CoreBuffRanksForGroup(self, class, isInspect,
        groups > 1 and (active == 1 and 2 or 1) or nil, true)
    self.db.profile.coreBuffTalents[playerKey] = ranks
end

-- The improvement rank this player's *active* spec supplies, or nil when they
-- haven't been scanned -- and also nil when the scan says that spec cannot
-- cast the buff, which every caller of this one wants to read as "no rank".
-- Callers that must tell those two apart use GetCoreBuffTalentSpecs.
function WhoDoesWhat:GetCoreBuffTalent(playerName, buffKey)
    if not BUFF_TALENTS then return nil end
    local ranks = self.db and self.db.profile.coreBuffTalents[playerName]
    return ranks and ranks[buffKey] or nil
end

-- What the scan says about one player and one talent-improved buff, in their
-- active spec and in their other talent group. Each value is
--   nil    -- not scanned (or, for the offspec, not a gated buff)
--   false  -- scanned, and that spec cannot cast the buff at all
--   number -- the improvement rank that spec supplies
function WhoDoesWhat:GetCoreBuffTalentSpecs(playerName, buffKey)
    if not BUFF_TALENTS then return nil, nil end
    local ranks = self.db and self.db.profile.coreBuffTalents[playerName]
    if not ranks then return nil, nil end
    return ranks[buffKey], ranks.offspec and ranks.offspec[buffKey]
end

-- Manual "/wdw rescan". Talent data only becomes current when
-- the library inspects a provider in range or receives their broadcast, so this
-- forces a fresh inspect of reachable providers and replays cached data at once.
-- Out-of-range providers keep their last-known ranks until they come closer.
local function RescanUtilityTalents(self, wantedClasses, label)
    if not (Inspector and self.db) then return end

    local units = {}
    if IsInRaid() then
        for i = 1, GetNumGroupMembers() do units[#units + 1] = "raid" .. i end
    else
        units[1] = "player"
        for i = 1, GetNumSubgroupMembers() do units[#units + 1] = "party" .. i end
    end

    local playerGUID = UnitGUID("player")
    local total, inRange = 0, 0
    for _, unit in ipairs(units) do
        local class = UnitExists(unit) and select(2, UnitClass(unit))
        if class and wantedClasses[class] then
            total = total + 1
            local guid = UnitGUID(unit)

            -- Re-run the pipeline from cache first: this resyncs role
            -- detection (which reads fine from the library's spec totals) and,
            -- for the local player, re-reads buff talents from the client
            -- directly. Other players' buff talents can't be read without a
            -- live inspect, so those refresh via the RequestInspect below instead.
            -- Gated on a real cache time so an uncached provider isn't touched.
            if guid == playerGUID or (Inspector:GetLastCacheTime(guid) or 0) ~= 0 then
                self:OnTalentsReady("TALENTS_READY", guid, false, guid ~= playerGUID)
            end

            -- Force a fresh inspect where the provider is reachable; the result
            -- lands async and repaints through the normal TALENTS_READY path.
            if guid ~= playerGUID and RequestInspect(unit) ~= 0 then
                inRange = inRange + 1
            end
        end
    end

    if total == 0 then
        self:Print(L.RESCAN_NO_PROVIDERS)
    else
        self:LogOperation(string.format(
            "Rescanning %d %s%s (%d in range, refreshing now).",
            total, label, total == 1 and "" or "s", inRange))
    end
end

function WhoDoesWhat:RescanBuffingTalents()
    RescanUtilityTalents(self,
        { PALADIN = true, DRUID = true, PRIEST = true }, "buff provider")
    self:RefreshMembersView()
    self:RefreshBoardViews()
end

-- Both flags are test scaffolding for the talent sync and are off during normal
-- play: the library keeps caching either way, these only control chat spam. In a
-- raid each would print a line per player per inspect, and again on every 60s
-- rebroadcast, so neither is usable with a group of any size.
--
-- LOG_TALENTS   - a line whenever talent data lands for a player.
-- LOG_TALENT_COMMS - a line for raw library traffic, kept or discarded. Useful
--                    only when telling "nobody broadcast" apart from "it
--                    arrived and the library rejected it".
WhoDoesWhat.LOG_TALENTS = false
WhoDoesWhat.LOG_TALENT_COMMS = false

-- Each player's talent points as last seen this session ({ t1, t2, t3 }).
-- Levelling only ever adds points; a respec or a dual-spec swap takes some
-- away from a tree, which is how the two are told apart.
-- ponytail: session-only, so a swap made across a reload reads as levelling
-- and leaves a manual pick alone; save it beside talentSpecs if that bites.
local lastPoints = {}

local function TreeLostPoints(playerName, points)
    local before = lastPoints[playerName]
    if points then lastPoints[playerName] = points end
    if not (before and points) then return false end
    for i = 1, 3 do
        if (tonumber(points[i]) or 0) < (tonumber(before[i]) or 0) then return true end
    end
    return false
end

-- Keep a player's assigned role in step with their detected talents:
--   - no assignment yet -> fill it with the detection
--   - the assignment is still our own previous detection (db.profile
--     .talentSpecs) and the detected spec changed (a respec, or levelling
--     points tipping the lead tree) -> follow it
--   - a respec or dual-spec swap (a tree lost points since we last saw
--     them) -> follow it, even over a manual pick
--   - anything else -> hands off: an assignment that differs from our last
--     detection was a manual pick, a custom role, or synced from a client
--     that inspected them in range, and levelling never overrides it.
--
-- Quieter than SetAssignedRole -- no group-chat announcement, because talent
-- data for a whole raid lands in a burst and 25 auto-assignments must not
-- spam the raid. The blizzard side does follow along though (role flag,
-- main-tank demote, promote-tank arrow via SyncBlizzardRoleState): it only
-- fires on a first detection or an actual respec, never on the repeated
-- broadcasts of an unchanged spec, so it stays rare. Gated on having the
-- rights to touch Blizzard group state -- in a raid that means assist, in a
-- party the lead (your own flag is always yours); without it the assignment
-- still saves, just without touching group state.
function WhoDoesWhat:AutoAssignDetectedRole(playerName, detectedRoleId, isReplay, points)
    local profile = self.db.profile
    local lastDetected = profile.talentSpecs[playerName]
    -- A replay re-reads what the library already had; it is not new evidence.
    -- Disagreeing with our last recorded detection means our cache is behind
    -- someone else's firsthand report of a respec -- believing it would read as
    -- "they respecced back", flip the board to the old role and broadcast it,
    -- which is how a respecced raider got dragged back and stuck there.
    -- A replay with nothing recorded yet still counts (the rejoin catch).
    if isReplay and lastDetected ~= nil and detectedRoleId ~= lastDetected then
        return
    end
    local respecced = TreeLostPoints(playerName, points) and detectedRoleId ~= lastDetected
    profile.talentSpecs[playerName] = detectedRoleId

    local current = profile.assignments[playerName]
    if current == detectedRoleId then return end
    -- An assignment this client's last detection put there follows every new
    -- detection. One that differs from it came from a person (a manual pick, a
    -- custom role) or the synced master copy, and only a respec or dual-spec
    -- swap (a tree lost points) replaces it. Levelling never does: each point
    -- spent can tip the lead tree (5/5/0 -> 5/6/0) or add a Forever marker
    -- talent, and those used to read as a respec and overwrite the pick.
    -- A first detection (lastDetected == nil, no points seen before) never
    -- overrides: "I finally saw their talents" is no evidence the board is
    -- wrong, and two clients with different caches would otherwise tug the
    -- player between their guesses.
    if current ~= nil and current ~= lastDetected and not respecced then return end

    profile.assignments[playerName] = detectedRoleId
    local _, role = self:FindRoleById(detectedRoleId)
    -- Always go through the Blizzard-side sync: it decides internally whether
    -- this client is the elected writer (write now), or merely permitted
    -- (record an issue row to click), or neither (do nothing). Detecting a
    -- respec is exactly when we want the flag corrected immediately, so no
    -- caller-side gate -- two clients scanning the same newcomer still can't
    -- fight, because only one of them is elected. See BlizzardRoleWriter.
    self:SyncBlizzardRoleState(playerName, role)
    self:LogOperation(playerName .. (current and " respecced: now " or " detected: ")
        .. (role and role.name or detectedRoleId) .. ".")
    -- On TBC, a fresh Affliction warlock gets Curse of the Elements handed to
    -- them (setting-gated). The assignment helper is a no-op on Classic Era.
    if detectedRoleId == "warlock_affl" then
        self.Assign.AutoPlaceAfflictionElements(playerName)
    end
    self:PushPlayerBuffToPallyPower(playerName)
    -- Covers the sync path too: talent points arriving from another client
    -- never touch the inspect cache the Talents column reads, but they do
    -- settle a role, which can take the row off the list entirely. Requested
    -- rather than forced because the roster sweep can auto-assign many players
    -- in one loop.
    self:RequestFullRefresh()
end

-- The initial WDW HELLO carries only these three derived totals, not a role or
-- the full talent grid. Receivers run the same class/tab mapping as the normal
-- LibClassicInspector path and feed it through the same override-safe updater.
function WhoDoesWhat:GetOwnTalentTreePoints()
    local guid = UnitGUID("player")
    if not (guid and (USES_TRAIT_TREE or Inspector)) then return nil end
    local t1, t2, t3, variant = TalentPoints(guid)
    if not (t1 and t2 and t3) or t1 + t2 + t3 <= 0 then return nil end
    -- Forever's offspec rides along for other WDW clients' tooltips: an
    -- inspect there carries no spec groups, so this is their only source.
    -- ponytail: sent with the join HELLO only; an offspec edited mid-group
    -- reaches others on their next join.
    local off = USES_TRAIT_TREE and OwnOffspecPoints()
    return { t1, t2, t3, variant = variant,
        offspec = off and { off[1], off[2], off[3] } or nil }
end

function WhoDoesWhat:ApplySyncedTalentTreePoints(playerName, class, points)
    if type(playerName) ~= "string" or not SPEC_ROLES[class] or type(points) ~= "table" then
        return
    end

    local specIndex, mostPoints = nil, 0
    for i = 1, 3 do
        local n = tonumber(points[i])
        if not n or n < 0 or n ~= math.floor(n) then return end
        if n > mostPoints then
            specIndex, mostPoints = i, n
        end
    end

    local detected = DetectedRoleFor(playerName, class, specIndex, points.variant)
    if detected and mostPoints > 0 then
        self:AutoAssignDetectedRole(playerName, detected, nil, points)
        self.Assign.EnsureAutoRows(self.Assign.SectionByKey("tank"))
    end
end

-- Fired for anyone the library has cached, which includes strangers we happen
-- to mouse over. Optionally logs the data, then feeds group members into the
-- role auto-detection above.
-- isReplay marks our own re-reads of the library's cache (roster sweep, rescan
-- buttons) as opposed to the library telling us something new. The library's
-- own callback never passes it: an inspect and a player's self-broadcast are
-- both firsthand, only isInspect tells those two apart. See
-- AutoAssignDetectedRole for why a replay must not claim a respec.
function WhoDoesWhat:OnTalentsReady(event, guid, isInspect, isReplay)
    local _, class, _, _, _, name, realm = GetPlayerInfoByGUID(guid)
    local sync = isInspect and self:GetModule("Sync", true)
    local boardWasClean = sync and sync:IsBoardClean()

    -- Points land in tab order (1-3); specIndex is whichever tab has the most.
    local specIndex, pointsSpent = SpecializationFor(guid)
    -- variant is the Forever marker talent, if any (TRAIT_MARKERS).
    local t1, t2, t3, variant = TalentPoints(guid)

    if self.LOG_TALENTS then
        local specName = class and specIndex and Inspector:GetSpecializationName(class, specIndex)
        self:Print(string.format(
            "Talents received: %s - %s (%d/%d/%d%s) [%s, %s]",
            name or guid,
            specName or "unknown",
            t1 or 0, t2 or 0, t3 or 0,
            variant and (", " .. variant) or "",
            isInspect and "inspected" or "synced from another player",
            IsGUIDInGroup(guid) and "in group" or "not in group"
        ))
    end

    -- Auto-assignment is for group members only (assignments are group
    -- business; the cache also covers strangers). Ourselves included, so solo
    -- testing works. pointsSpent == 0 means a fresh respec that hasn't
    -- re-spent yet, or a low-level character -- no spec to read either way.
    -- A stranger the tooltip asked about gets their tooltip line first:
    -- off Forever, the library's own cache is where their talents land.
    if strangerAsked[guid] then self:AddStrangerTooltipLine(guid) end
    if not (name and self.db) then return end
    if not (IsGUIDInGroup(guid) or guid == UnitGUID("player")) then return end

    -- Keyed through a unit wherever there is one, like every other key
    -- (WhoDoesWhat:UnitKey): on Forever the GUID lookup's name and realm are
    -- not the two-part "First-Last" the board uses, so a detection filed
    -- under them never reaches anyone's row.
    local unit = guid == UnitGUID("player") and "player"
        or (UnitTokenFromGUID and UnitTokenFromGUID(guid))
    local key = unit and self:UnitKey(unit)
        or ((realm and realm ~= "") and (name .. "-" .. realm) or name)

    -- Their data arrived, so a hand-pressed Rescan on this player is answered
    -- and the Talents column has something new to say. The repaint for this --
    -- and for whatever the class branches below scan -- is one pass at the end
    -- of the function. It used to happen here AND again per class branch, so an
    -- inspect of a paladin, druid or priest repainted WDW Status twice, which
    -- is most of what made this function the most expensive thing profiled.
    rescanPending[key] = nil

    local detected = DetectedRoleFor(key, class, specIndex, variant)

    if detected and (pointsSpent or 0) > 0 then
        self:AutoAssignDetectedRole(key, detected, isReplay, t1 and { t1, t2, t3 })
        self.Assign.EnsureAutoRows(self.Assign.SectionByKey("tank"))
    end

    -- First-scan main-tank sweep: a player whose WDW role is a tank but who
    -- isn't MAINTANK yet gets the promote arrow. Anyone who could actually
    -- promote them drives it (CanPromoteMainTank -- leader or assistant, NOT
    -- the single flag-writer), only in a raid; StartPromoteWatch is idempotent
    -- per player, so the 60s talent rebroadcast that re-runs this won't re-nag
    -- once they're pending or promoted.
    if self:CanPromoteMainTank() and self:IsMarkedTank(key)
        and not self:IsMainTank(key) then
        self:StartPromoteWatch(key)
    end

    -- Paladins additionally get their buff talents read out, feeding the
    -- paladin-buff dropdown preferences and auto-assign in the main view, plus
    -- the shared raider tooltip that spells the ranks out.
    if class == "PALADIN" then
        self:ScanPaladinBuffTalents(guid, key, isInspect)
    elseif class == "WARLOCK" then
        self:ScanWarlockHealthstoneTalent(guid, key, isInspect)
    elseif class == "DRUID" or class == "PRIEST" then
        self:ScanCoreBuffTalents(guid, key, class, isInspect)
    end

    -- Requested, not forced: this runs once PER PLAYER. SyncRosterTalents calls
    -- it for all 40 in one loop, and an inspect fires it for every stranger who
    -- walks into range, so repainting here directly stalled zone-in and made
    -- crowds stutter.
    self:RequestFullRefresh()

    -- LibClassicInspector's true flag means this client just inspected the
    -- player in range. Share only that firsthand evidence; cache replays and
    -- the library's own messages use false and must never become hearsay.
    if sync and guid ~= UnitGUID("player") then
        if t1 and t2 and t3 then
            local profile = self.db.profile
            sync:ReportTalentObservation(
                key, class, { t1, t2, t3, variant = variant },
                class == "PALADIN" and profile.paladinBuffTalents[key] or nil,
                class == "WARLOCK" and profile.warlockHealthstoneTalents[key] or nil,
                (class == "DRUID" or class == "PRIEST")
                    and profile.coreBuffTalents[key] or nil,
                boardWasClean)
        end
    end
end

-- Registered at load rather than in OnInitialize so the callback is live
-- before the first sweep the library runs on entering the world.
if Inspector then
    Inspector.RegisterCallback("WhoDoesWhat", "TALENTS_READY", function(...)
        WhoDoesWhat:OnTalentsReady(...)
    end)
else
    WhoDoesWhat:Print(L.TALENTS_UNAVAILABLE)
end

-- Stable player key for a unit: "Name" same-realm, "Name-Realm" foreign.
-- Matches the keying used by db.profile.assignments (UnitMenuExtensions.lua).
local function GetUnitKey(unit)
    local name, realm = UnitName(unit)
    if name and realm and realm ~= "" then
        return name .. "-" .. realm
    end
    return name
end

-- Rejoin catch. TALENTS_READY only fires when talent data *arrives*, so a
-- kicked-and-reinvited player -- whose talents the library still has cached
-- -- would sit unscanned and unflagged until their next rebroadcast. On
-- roster changes, sweep the group and replay the OnTalentsReady pipeline for
-- everyone the cache already covers (running it for an *uncached* member
-- would honestly-but-wrongly record a paladin as rank 0 across the board,
-- hence the cache-time gate; the local player's talents come from the client
-- itself, so no gate). Also re-applies the blizzard role flag when the group
-- state lost it: a kick resets the flag, and AutoAssignDetectedRole won't
-- restore it because the detection hasn't changed.
function WhoDoesWhat:SyncRosterTalents()
    if not (Inspector and self.db) then return end

    local units = {}
    if IsInRaid() then
        for i = 1, GetNumGroupMembers() do
            units[#units + 1] = "raid" .. i
        end
    else
        units[1] = "player"
        for i = 1, GetNumSubgroupMembers() do
            units[#units + 1] = "party" .. i
        end
    end

    for _, unit in ipairs(units) do
        local guid = UnitGUID(unit)
        if guid then
            local cachedAt = Inspector:GetLastCacheTime(guid)
            if guid == UnitGUID("player") or (cachedAt and cachedAt ~= 0) then
                self:OnTalentsReady("TALENTS_READY", guid, false,
                    guid ~= UnitGUID("player"))
            end
        end
    end

    -- No Blizzard-flag reconcile here any more. Replaying the cache is about
    -- WDW's own board; pushing everyone's flag on every roster event is the
    -- automation that kept overwriting players from a board that hadn't caught
    -- up. A kick still resets the flag, and that now shows up as an issue on
    -- their Members row rather than being repaired behind your back.
end

-- Joins fire GROUP_ROSTER_UPDATE in bursts, so the sweep runs once, a beat
-- after the burst settles.
local rosterSync = CreateFrame("Frame")
rosterSync:RegisterEvent("GROUP_ROSTER_UPDATE")
local rosterSyncPending = false
rosterSync:SetScript("OnEvent", function()
    if rosterSyncPending then return end
    rosterSyncPending = true
    C_Timer.After(1, function()
        rosterSyncPending = false
        WhoDoesWhat:SyncRosterTalents()
    end)
end)

-- There used to be a PLAYER_REGEN_ENABLED sweep here re-applying flags that
-- combat had blocked. It was another automatic board -> flag push, so it went
-- with the rest: a write blocked by combat is now simply not made, and the
-- difference waits as an issue on their Members row.

-- The library never fires TALENTS_READY for the local player (INSPECT_READY
-- skips "player", and their own talent events only set an internal flag), so
-- nothing above ever scans us. Cover it directly: on login, a respec, or a
-- dual-spec swap, replay the pipeline for our own GUID -- important on the
-- Anniversary client where swapping spec changes which blessings we can cast.
-- pcall-guarded RegisterEvent because the dual-spec events don't exist on
-- every build (the library guards them the same way).
local selfSync = CreateFrame("Frame")
selfSync:RegisterEvent("PLAYER_ENTERING_WORLD")
selfSync:RegisterEvent("CHARACTER_POINTS_CHANGED")
pcall(selfSync.RegisterEvent, selfSync, "PLAYER_TALENT_UPDATE")
pcall(selfSync.RegisterEvent, selfSync, "ACTIVE_TALENT_GROUP_CHANGED")
-- Forever's trait tree reports changes through these instead; the LIST one
-- fires once its configs finish loading at login, which may be after
-- PLAYER_ENTERING_WORLD has already read an empty tree.
pcall(selfSync.RegisterEvent, selfSync, "TRAIT_CONFIG_UPDATED")
pcall(selfSync.RegisterEvent, selfSync, "TRAIT_CONFIG_LIST_UPDATED")
selfSync:SetScript("OnEvent", function()
    local guid = UnitGUID("player")
    -- OnTalentsReady uses the library unguarded, and every other caller checks
    -- it loaded first; keep that invariant here too.
    if Inspector and guid then
        WhoDoesWhat:OnTalentsReady("TALENTS_READY", guid, false)
    end
end)

-- Forever's inspects. The library still inspects group members there (for their
-- gear), but it runs in Classic Era mode and never reads or reports inspected
-- talents, so we read the inspect config ourselves the moment INSPECT_READY
-- names whose it is -- before anyone else's inspect replaces it -- and replay
-- the pipeline as a firsthand inspect, which also shares it over WDW sync.
-- Group members only: that is all auto-assignment and sync ever look at. Not
-- in combat, where Forever may hand back secret values the band arithmetic
-- cannot touch; the library re-inspects on its own schedule afterwards.
if USES_TRAIT_TREE and Inspector then
    local inspectWatch = CreateFrame("Frame")
    inspectWatch:RegisterEvent("INSPECT_READY")
    inspectWatch:SetScript("OnEvent", function(_, _, guid)
        if not guid or guid == UnitGUID("player") or InCombatLockdown() then
            return
        end
        if not IsGUIDInGroup(guid) then
            -- A stranger the tooltip asked about. Display only: never the
            -- pipeline, which is group business.
            if not strangerAsked[guid] then return end
            strangerPoints[guid] = TraitTreePoints(INSPECT_CONFIG_ID)
            WhoDoesWhat:AddStrangerTooltipLine(guid)
            return
        end
        local points = TraitTreePoints(INSPECT_CONFIG_ID)
        -- false, not nil, for a tree we could not read: the ticker below
        -- skips anyone with an entry, so they are not re-inspected forever.
        inspectedPoints[guid] = points or false
        if not points then
            if WhoDoesWhat.LOG_TALENTS then
                local config = C_Traits.GetConfigInfo(INSPECT_CONFIG_ID)
                WhoDoesWhat:Print(string.format(
                    "Inspect of %s: could not read their talent tree (config %s).",
                    select(6, GetPlayerInfoByGUID(guid)) or guid,
                    config and tostring(config.name) or "missing"))
            end
            return
        end
        WhoDoesWhat:OnTalentsReady("TALENTS_READY", guid, true)
    end)

    -- Nor will the library ask for those inspects: in Classic Era mode it only
    -- inspects a group member it holds no gear for, and it fills that in from
    -- UNIT_INVENTORY_CHANGED without inspecting anyone -- so apart from your
    -- target, a party member is never inspected at all. Ask for them here, one
    -- per tick, only for members we have no points for yet -- wherever they
    -- are, since Forever has no inspect range (RequestInspect). A member the
    -- client refuses (offline, say) is passed over rather than holding up the
    -- rest. Idle once everyone is read; a later respec reaches us through WDW
    -- sync or the Members row's Rescan.
    --
    -- An inspect the client sends can still never answer: the server drops
    -- it, another addon's inspect replaces it, or INSPECT_READY lands in combat
    -- and the watcher above ignores it. Such a member stays unread, and a scan
    -- that always restarts at raid1 would ask for them every tick and never
    -- reach anyone listed after them -- in a 40-man that froze detection for
    -- most of the raid. So each member asked waits ASK_RETRY seconds before
    -- being asked again, and the scan resumes after whoever it asked last.
    local ASK_RETRY = 30
    local askedAt = {}
    local nextSlot = 1
    C_Timer.NewTicker(3, function()
        if not IsInGroup() or InCombatLockdown() then return end
        WhoDoesWhat.Profiling.Begin("talents.askinspect")
        local raid = IsInRaid()
        local count = raid and GetNumGroupMembers() or GetNumSubgroupMembers()
        local playerGUID = UnitGUID("player")
        local now = GetTime()
        if nextSlot > count then nextSlot = 1 end
        for step = 0, count - 1 do
            local i = (nextSlot - 1 + step) % count + 1
            local unit = (raid and "raid" or "party") .. i
            local guid = UnitGUID(unit)
            if guid and not WhoDoesWhat:IsSecret(guid) and guid ~= playerGUID
                and inspectedPoints[guid] == nil
                and now - (askedAt[guid] or -ASK_RETRY) >= ASK_RETRY
                and RequestInspect(unit) ~= 0 then
                askedAt[guid] = now
                nextSlot = i + 1
                if WhoDoesWhat.LOG_TALENTS then
                    WhoDoesWhat:Print("Requesting inspect of "
                        .. WhoDoesWhat:UnitKey(unit) .. ".")
                end
                WhoDoesWhat.Profiling.End("talents.askinspect")
                return
            end
        end
        WhoDoesWhat.Profiling.End("talents.askinspect")
    end)
end

-- OnTalentsReady alone can't tell us whether a broadcast arrived, because the
-- library drops a message silently on any of several checks before it fires
-- TALENTS_READY - most easily hit being an unresolvable sender or a class the
-- client hasn't cached yet.
--
-- The library registers the prefix itself, so this only observes. A plain
-- frame keeps the diagnostic self-contained; the addon doesn't embed AceEvent.
local commLogger = CreateFrame("Frame")
commLogger:RegisterEvent("CHAT_MSG_ADDON")
commLogger:SetScript("OnEvent", function(_, _, prefix, text, channel, sender)
    -- Every addon message from every addon lands here: counted, as the work
    -- after this is one compare.
    WhoDoesWhat.Profiling.Begin("talents.commlog")
    WhoDoesWhat.Profiling.End("talents.commlog")
    if prefix ~= INSPECTOR_PREFIX or not WhoDoesWhat.LOG_TALENT_COMMS then
        return
    end
    WhoDoesWhat:Print(string.format(
        "|cff888888Talent broadcast from %s over %s (%d bytes)|r",
        tostring(sender), tostring(channel), #(text or "")
    ))
end)
