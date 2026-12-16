local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- Totem model for the Totems section (Views/Sections/ShamanTotemsSection.lua):
-- each shaman holds one totem per element, stored on the board as
-- db.profile.totemAssignments[shaman] = { earth, fire, water, air, spot }.
-- Model only, like Assignments.lua; nothing here makes frames.
--
-- Where a totem reaches decides how Auto shares them out:
--   - Forever: the buff totems reach every raider within 30 yards of the
--     totem (ClientFeatures.raidWideTotems), so one Windfury covers everyone
--     standing near it and a second shaman should drop Grace of Air instead.
--     A fight where the raid splits up needs a second set, which is what the
--     spots are for: shamans in spot B get their own copy of every raid-wide
--     totem.
--   - Classic Era and TBC: every totem reaches the shaman's party only, so
--     each shaman drops the best totems for their own party, and a party
--     without melee gets no melee totems.

local A = WhoDoesWhat.Assign
local ELEMENTS = WhoDoesWhat.TotemElements
local TOTEMS = WhoDoesWhat.ShamanTotems
local BY_KEY = WhoDoesWhat.TotemByKey
local RAID_WIDE = next(WhoDoesWhat.ClientFeatures.raidWideTotems) ~= nil

local SPOTS = { "A", "B" }

local function Store()
    return WhoDoesWhat.db.profile.totemAssignments
end

local function SpotOf(entry)
    return entry and entry.spot == "B" and "B" or "A"
end

-- Enhancement first: they stand in melee, where Windfury and Strength of
-- Earth belong, so Auto hands them those. Then Elemental (Totem of Wrath on
-- TBC), Restoration, and shamans with no role yet.
local ROLE_ORDER = { shaman_enh = 1, shaman_ele = 2, shaman_resto = 3 }

local function RoleRank(name)
    return ROLE_ORDER[WhoDoesWhat:GetAssignedRole(name)] or 4
end

local function Shamans()
    local names = A.MembersOfClass("Shaman")
    table.sort(names, function(a, b)
        local ra, rb = RoleRank(a), RoleRank(b)
        if ra ~= rb then return ra < rb end
        return a < b
    end)
    return names
end

-- The shamans as the section lists them: spot A, then spot B, each in Auto's
-- order. Returns the list and whether anyone is in spot B.
local function ShamanRows()
    local store = Store()
    local rows, anyB = {}, false
    for _, spot in ipairs(SPOTS) do
        for _, name in ipairs(Shamans()) do
            if SpotOf(store[name]) == spot then
                rows[#rows + 1] = name
                if spot == "B" then anyB = true end
            end
        end
    end
    return rows, anyB
end

-- Whether the shaman's party has anyone who swings a weapon (the same melee
-- test the warrior shouts use). Unknown (a fake raider, a roster mid-change)
-- counts as yes, so Auto never drops Windfury on a guess.
local function PartyHasMelee(shaman)
    local names = {}
    if IsInRaid() then
        local subgroups, mine = {}, nil
        for i = 1, GetNumGroupMembers() do
            local _, _, subgroup = GetRaidRosterInfo(i)
            local name = WhoDoesWhat:UnitKey("raid" .. i)
            if name then
                subgroups[name] = subgroup
                if name == shaman then mine = subgroup end
            end
        end
        if not mine then return true end
        for name, subgroup in pairs(subgroups) do
            if subgroup == mine then names[#names + 1] = name end
        end
    else
        for _, m in ipairs(A.GetEligibleMembers(nil)) do names[#names + 1] = m.name end
    end
    for _, name in ipairs(names) do
        local m = A.FindMember(name)
        if m and WhoDoesWhat:WantsBattleShout(m) then return true end
    end
    return false
end

-- The first totem of an element that suits this shaman. `taken` is the set of
-- totem keys already down where this one would reach: the shaman's spot when
-- totems are raid-wide, the shaman's own picks when they're party-only.
local function PickTotem(element, shaman, taken, partyMelee)
    for _, record in ipairs(TOTEMS[element]) do
        local fits = not record.situational
            and not (record.requiresRole
                and WhoDoesWhat:GetAssignedRole(shaman) ~= record.requiresRole)
            and not (record.raidWide and taken[record.key])
            and not (record.blocks and taken[record.blocks])
            and not (record.melee and not partyMelee)
        if fits then return record.key end
    end
end

-- Fill shamans' totems by priority. With `onlyNames` set, only those shamans
-- are filled, around everyone else's current picks (a shaman who just joined);
-- without it every shaman's four totems are redone.
local function AutoAssignTotems(onlyNames)
    local store = Store()
    local shamans = Shamans()
    if #shamans == 0 then
        if not onlyNames then WhoDoesWhat:Print(L.TOTEMS_AUTO_NO_SHAMANS) end
        return
    end

    -- What's already down in each spot, from the shamans Auto leaves alone.
    local takenBySpot = { A = {}, B = {} }
    if onlyNames then
        for _, name in ipairs(shamans) do
            local entry = store[name]
            if entry and not onlyNames[name] then
                for _, element in ipairs(ELEMENTS) do
                    if entry[element] then takenBySpot[SpotOf(entry)][entry[element]] = true end
                end
            end
        end
    end

    local parts = {}
    for _, name in ipairs(shamans) do
        if not onlyNames or onlyNames[name] then
            local entry = store[name] or {}
            store[name] = entry
            local taken = RAID_WIDE and takenBySpot[SpotOf(entry)] or {}
            local partyMelee = RAID_WIDE or PartyHasMelee(name)
            local picked = {}
            for _, element in ipairs(ELEMENTS) do
                local key = PickTotem(element, name, taken, partyMelee)
                entry[element] = key
                if key then
                    taken[key] = true
                    picked[#picked + 1] = key
                end
            end
            parts[#parts + 1] = name .. " -> " .. (#picked > 0 and table.concat(picked, ", ") or "nothing")
        end
    end
    if #parts > 0 then
        WhoDoesWhat:LogOperation("Totems auto-assigned: " .. table.concat(parts, "; ") .. ".")
    end
end

-- Roster housekeeping (Assignments.lua's ReconcileRosterAssignments, on the
-- elected housekeeper): drop shamans who left, give new ones their totems.
local function ReconcileTotems()
    if not WhoDoesWhat:CanEditAssignments() then return end
    local store = Store()
    local present = {}
    for _, name in ipairs(Shamans()) do present[name] = true end
    for name in pairs(store) do
        if not present[name] then
            store[name] = nil
            WhoDoesWhat:LogOperation("Totems unassigned: " .. name .. " is no longer in the group.")
        end
    end
    local newcomers
    for name in pairs(present) do
        if not store[name] then
            newcomers = newcomers or {}
            newcomers[name] = true
        end
    end
    if newcomers then AutoAssignTotems(newcomers) end
end

local function GetTotem(shaman, element)
    local entry = Store()[shaman]
    return entry and entry[element]
end

local function GetSpot(shaman)
    return SpotOf(Store()[shaman])
end

local function SetTotem(shaman, element, key)
    if not WhoDoesWhat:RequireEditPermission() then return end
    local store = Store()
    local entry = store[shaman] or {}
    store[shaman] = entry
    entry[element] = key
    WhoDoesWhat:LogOperation("Totems: " .. shaman .. " " .. element .. " -> " .. (key or "none") .. ".")
    WhoDoesWhat:RefreshMainAssignmentsView()
end

local function SetSpot(shaman, spot)
    if not WhoDoesWhat:RequireEditPermission() then return end
    local store = Store()
    local entry = store[shaman] or {}
    store[shaman] = entry
    entry.spot = spot == "B" and "B" or nil
    WhoDoesWhat:LogOperation("Totems: " .. shaman .. " moved to spot " .. (spot == "B" and "B" or "A") .. ".")
    WhoDoesWhat:RefreshMainAssignmentsView()
end

local function TotemName(key, strings)
    local record = BY_KEY[key]
    if not record then return key end
    return WhoDoesWhat:DataText(record, "name", strings or L)
end

-- What's wrong with this shaman's totems, as one tooltip text, or nil.
local function TotemWarning(shaman)
    local store = Store()
    local entry = store[shaman]
    if not entry then return nil end
    local spot = SpotOf(entry)
    local lines = {}
    for _, element in ipairs(ELEMENTS) do
        local record = BY_KEY[entry[element] or ""]
        if record then
            if record.requiresRole
                and WhoDoesWhat:GetAssignedRole(shaman) ~= record.requiresRole then
                lines[#lines + 1] = L.TOTEM_WARN_TALENT:format(record.name)
            end
            -- Who else drops something that clashes where this one reaches:
            -- the same raid-wide totem (they don't stack), or the totem this
            -- one can't share a weapon with.
            for other, otherEntry in pairs(store) do
                local sameScope = RAID_WIDE and other ~= shaman and SpotOf(otherEntry) == spot
                    and A.FindMember(other) ~= nil
                if sameScope and record.raidWide then
                    for _, e in ipairs(ELEMENTS) do
                        if otherEntry[e] == record.key then
                            lines[#lines + 1] = Fill(L.TOTEM_WARN_DUPLICATE,
                                { totem = record.name, name = WhoDoesWhat:LabelName(other) })
                        end
                    end
                end
                if record.blocks and (sameScope or other == shaman) then
                    for _, e in ipairs(ELEMENTS) do
                        if otherEntry[e] == record.blocks then
                            lines[#lines + 1] = Fill(L.TOTEM_WARN_BLOCKS,
                                { totem = record.name, other = TotemName(record.blocks) })
                        end
                    end
                end
            end
        end
    end
    if #lines == 0 then return nil end
    return table.concat(lines, "\n")
end

-- A shaman's whispered job: their totems in bar order, and their spot when
-- the raid is split. A function of the recipient's strings.
local function TotemWhisper(shaman)
    local entry = Store()[shaman]
    if not entry then return nil end
    local keys = {}
    for _, element in ipairs(ELEMENTS) do
        if entry[element] then keys[#keys + 1] = entry[element] end
    end
    if #keys == 0 then return nil end
    local _, anyB = ShamanRows()
    local spot = SpotOf(entry)
    return function(S)
        local names = {}
        for i, key in ipairs(keys) do names[i] = TotemName(key, S) end
        local labels = table.concat(names, ", ")
        if anyB then labels = Fill(S.TOTEM_WHISPER_SPOT, { totems = labels, spot = spot }) end
        return Fill(S.WHISPER_STATIC, { labels = labels, section = S.SECTION_TOTEMS })
    end
end

local function CollectTotemWhispers()
    local out = {}
    for _, name in ipairs((ShamanRows())) do
        local msg = TotemWhisper(name)
        if msg then out[#out + 1] = { name = name, msg = msg } end
    end
    return out
end

WhoDoesWhat.Totems = {
    RAID_WIDE = RAID_WIDE,
    ShamanRows = ShamanRows,
    GetTotem = GetTotem,
    GetSpot = GetSpot,
    SetTotem = SetTotem,
    SetSpot = SetSpot,
    TotemName = TotemName,
    TotemWarning = TotemWarning,
    TotemWhisper = TotemWhisper,
    CollectTotemWhispers = CollectTotemWhispers,
    AutoAssignTotems = AutoAssignTotems,
    Reconcile = ReconcileTotems,
}
