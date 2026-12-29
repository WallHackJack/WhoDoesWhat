local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local L = select(2, ...).L
local Fill = select(2, ...).Fill

-- The consume ledger: which consumables each raider uses in an instance, what
-- they were worth, and which boss attempt they went into, so a wipe has a
-- price. Saved account-wide in db.global.consumeLedger, so each raider's
-- history builds up raid after raid:
--   raids[]  one per instance per day: { key, zone, day,
--            prices = { [item] = copper }, trash = uses,
--            attempts = { { boss, at, kill, uses } } }
--   totals   lifetime, by raider: { [item] = count, copper = n }
-- where `uses` is { [raider] = { [item] = count } }. An item is priced once
-- per raid, the first time it turns up in it.
--
-- Step one: the local player's own uses, which their client reports even
-- mid-fight on a restricted client (Forever).
-- Step two: other raiders. Each WhoDoesWhat user sends their own numbers to
-- the group (USES, after each pull and after trash fights), and those replace
-- whatever we had for them. Raiders without the addon are credited from a
-- buff scan out of combat: a flask, elixir or scroll that appears, or is
-- renewed, counts once, charged to whoever cast it. The buff scan can't run
-- where the client hides auras (Forever in instances), so there only addon
-- users are counted.
-- Raiders without the addon also have their healing potions, healthstones
-- and explosives read off Blizzard's damage meter after each pull, at one use
-- per item per pull: the meter gives amounts, not casts, so it's a floor.
-- And each pull notes the elixirs and scrolls that a death took off a raider
-- (flasks and weapon stones and oils survive death), priced as the wipe's
-- lost buffs; they all still count toward what each raider spent. The Consumes tab
-- (Views/ConsumesView.lua) shows all of it.

-- Uses this soon before a pull count toward that pull: the pre-pot.
local PREPULL_SECONDS = 20
-- A buff whose end moved out by at least this much was drunk again.
local RENEW_SECONDS = 60
-- How long after a pull's start a raider's numbers for it are still taken.
local ATTEMPT_MATCH_SECONDS = 2 * 60 * 60

-- Use-spell -> item, for every tracked consumable; the same for just the
-- ones that leave a buff (the buff scan's list); and items whose spell
-- hasn't loaded yet (GET_ITEM_INFO_RECEIVED finishes them).
local spellToItem, buffToItem, pendingItems = {}, {}, {}
-- Flasks, which survive a death, so a wipe doesn't cost them.
local flaskItems = {}
-- The pull whose damage meter is still to be read once combat ends.
local pendingMeter
-- The boss attempt in progress, and this raid's uses since the last pull
-- ({ at, who, item }), which the next pull claims if they are recent enough.
local attempt, recent = nil, {}
-- What we last sent of our own between-pulls uses, so an unchanged pile
-- isn't sent again.
local lastTrashSent

-- The whole ledger's switch (General settings, /wdw consumes on|off). Off,
-- nothing is recorded, sent or taken in; what is saved stays.
function WhoDoesWhat:ConsumeLedgerEnabled()
    return self.db ~= nil and self.db.profile.settings.consumeLedger ~= false
end

-- `quiet`: the settings checkbox, which shows the change itself.
function WhoDoesWhat:SetConsumeLedgerEnabled(enabled, quiet)
    self.db.profile.settings.consumeLedger = enabled == true
    if not enabled then attempt, lastTrashSent = nil, nil; wipe(recent) end
    self:LogUiBuilding("Consume ledger " .. (enabled and "enabled." or "disabled."))
    if not quiet then
        self:Print(enabled and L.LEDGER_TURNED_ON or L.LEDGER_TURNED_OFF)
    end
end

local function MapItems(ids, buff)
    for _, id in ipairs(ids or {}) do
        local _, spellId = GetItemSpell(id)
        if spellId then
            spellToItem[spellId] = id
            if buff then buffToItem[spellId] = id end
            pendingItems[id] = nil
        else
            pendingItems[id] = buff and "buff" or true
            if C_Item and C_Item.RequestLoadItemDataByID then
                C_Item.RequestLoadItemDataByID(id)
            end
        end
    end
end

local function BuildSpellMap()
    MapItems(WhoDoesWhat.CombatConsumables)
    MapItems(WhoDoesWhat.HealthstoneItems)
    MapItems(WhoDoesWhat.CrystalItems)
    -- Weapon stones, oils and poisons: our own uses (and other addon users'),
    -- toward what was spent. Never a buff the scan or a death sees, since a
    -- weapon enchant shows on nobody's auras and survives dying.
    local weapon = {}
    for _, entry in ipairs(WhoDoesWhat.WeaponEnchantItems or {}) do
        if not WhoDoesWhat.ConsumeIgnored[entry[1]] then weapon[#weapon + 1] = entry[1] end
    end
    MapItems(weapon)
    for _, lists in ipairs({ WhoDoesWhat.StatElixirItems or {},
        WhoDoesWhat.ScrollItems or {}, WhoDoesWhat.ElixirItems or {} }) do
        for _, ids in pairs(lists) do MapItems(ids, true) end
    end
    -- Auras that aren't the item's use-spell (Forever's Phalanx).
    for auraId, itemId in pairs(WhoDoesWhat.ConsumableAuraItems) do
        spellToItem[auraId] = itemId
        buffToItem[auraId] = itemId
    end
    for _, lists in ipairs({ WhoDoesWhat.StatElixirItems or {}, WhoDoesWhat.ElixirItems or {} }) do
        for _, id in ipairs(lists.flask or {}) do flaskItems[id] = true end
    end
end

local function Changed()
    if WhoDoesWhat.RefreshConsumesView then WhoDoesWhat:RefreshConsumesView() end
end

-- TSM's market value, else Auctionator's price, else nil (a conjured
-- healthstone). ConsumePriceAs prices one item as another, and ConsumeReagents
-- as what it is turned in for, once all of that has a price.
local function MarketPrice(itemId)
    local reagents = WhoDoesWhat.ConsumeReagents[itemId]
    if reagents then
        local copper = 0
        for _, reagent in ipairs(reagents) do
            local price = MarketPrice(reagent[1])
            if not price or price <= 0 then return nil end
            copper = copper + price * reagent[2]
        end
        return copper
    end
    local id = WhoDoesWhat.ConsumePriceAs[itemId] or itemId
    if TSM_API and TSM_API.GetCustomPriceValue then
        local ok, value = pcall(TSM_API.GetCustomPriceValue, "dbmarket", "i:" .. id)
        if ok and type(value) == "number" then return value end
    end
    local api = Auctionator and Auctionator.API and Auctionator.API.v1
    if api and api.GetAuctionPriceByItemID then
        local ok, value = pcall(api.GetAuctionPriceByItemID, "WhoDoesWhat", id)
        if ok and type(value) == "number" then return value end
    end
end

-- The ledger's own price: an item without one counts as nothing.
local function PriceOf(itemId)
    return MarketPrice(itemId) or 0
end

-- The same price for a view that has to tell an unknown one (nil) from free.
function WhoDoesWhat:GetItemPrice(itemId)
    local price = MarketPrice(itemId)
    return price and price > 0 and price or nil
end

local function Ledger()
    local global = WhoDoesWhat.db.global
    global.consumeLedger = global.consumeLedger or { raids = {}, totals = {} }
    return global.consumeLedger
end

-- This instance's record for today, made on first use. Nil outside a raid or
-- dungeon: the ledger is for group content.
local function CurrentRaid()
    local inInstance, kind = IsInInstance()
    if not inInstance or (kind ~= "raid" and kind ~= "party") then return nil end
    local zone = GetInstanceInfo()
    if not zone or WhoDoesWhat:IsSecret(zone) then return nil end
    local day = date("%Y-%m-%d")
    local key = day .. " " .. zone
    local raids = Ledger().raids
    local raid = raids[#raids]
    if not raid or raid.key ~= key then
        raid = { key = key, zone = zone, day = day, prices = {}, trash = {}, attempts = {} }
        raids[#raids + 1] = raid
    end
    -- Raiders who send their own numbers, and the buffs last seen on the
    -- rest ({ [who] = { [spell] = expiration } }). Saved, so a /reload
    -- doesn't count every flask in the raid again.
    raid.senders = raid.senders or {}
    raid.seen = raid.seen or {}
    return raid
end

local function Price(raid, itemId)
    if raid.prices[itemId] == nil then raid.prices[itemId] = PriceOf(itemId) end
    return raid.prices[itemId]
end

-- Price what `raid` holds at nothing, now that it may have a price: an item no
-- scan had seen, or one an older version couldn't price (jujus, the Blasted
-- Lands buffs). The raiders' lifetime totals gain the difference.
local function FillMissingPrices(raid)
    local filled = {}
    for itemId, price in pairs(raid.prices) do
        if price == 0 then
            local now = PriceOf(itemId)
            if now > 0 then filled[itemId] = now end
        end
    end
    if not next(filled) then return end
    for itemId, price in pairs(filled) do raid.prices[itemId] = price end
    local totals = Ledger().totals
    local function AddUses(uses)
        for who, items in pairs(uses or {}) do
            local mine = totals[who]
            for itemId, count in pairs(items) do
                if mine and filled[itemId] then
                    mine.copper = mine.copper + count * filled[itemId]
                end
            end
        end
    end
    AddUses(raid.trash)
    for _, a in ipairs(raid.attempts) do AddUses(a.uses) end
end

-- A raider's lifetime totals move by `count` of `itemId`.
local function AddTotal(raid, who, itemId, count)
    local totals = Ledger().totals
    local mine = totals[who] or { copper = 0 }
    totals[who] = mine
    mine[itemId] = (mine[itemId] or 0) + count
    if mine[itemId] <= 0 then mine[itemId] = nil end
    mine.copper = math.max(0, mine.copper + count * Price(raid, itemId))
end

local function Add(uses, who, itemId, count)
    local items = uses[who] or {}
    uses[who] = items
    items[itemId] = (items[itemId] or 0) + count
    if items[itemId] <= 0 then items[itemId] = nil end
    if not next(items) then uses[who] = nil end
end

-- Replace what `uses` holds for `who` with `items`, moving their lifetime
-- totals by the difference, so the same numbers sent twice count once.
local function SetUses(raid, uses, who, items)
    local old = uses[who] or {}
    for itemId, count in pairs(items) do
        local delta = count - (old[itemId] or 0)
        if delta ~= 0 then AddTotal(raid, who, itemId, delta) end
    end
    for itemId, count in pairs(old) do
        if items[itemId] == nil then AddTotal(raid, who, itemId, -count) end
    end
    uses[who] = next(items) and items or nil
end

-- One use of `itemId` by `who` (a roster key): into the boss attempt under
-- way, else the raid's between-pulls pile, and the raider's lifetime totals.
-- `noPrepull` keeps it out of the next pull's pre-pot window (a buff found by
-- the scan, which may have been drunk long before).
local function Record(who, itemId, noPrepull)
    local raid = CurrentRaid()
    if not raid then return end
    if attempt then
        Add(attempt.uses, who, itemId, 1)
    else
        Add(raid.trash, who, itemId, 1)
        if not noPrepull then
            local now = GetTime()
            for i = #recent, 1, -1 do
                if now - recent[i].at > PREPULL_SECONDS then table.remove(recent, i) end
            end
            recent[#recent + 1] = { at = now, who = who, item = itemId }
        end
    end
    AddTotal(raid, who, itemId, 1)
    Changed()
end

function WhoDoesWhat:RecordConsumeUse(who, itemId)
    if self:ConsumeLedgerEnabled() then Record(who, itemId) end
end

-- ---------------------------------------------------------------------------
-- Sharing our own numbers (USES)
-- ---------------------------------------------------------------------------

local function Copy(items)
    local out = {}
    for k, v in pairs(items or {}) do out[k] = v end
    return out
end

local function Signature(items)
    local ids = {}
    for id in pairs(items or {}) do ids[#ids + 1] = id end
    table.sort(ids)
    for i, id in ipairs(ids) do ids[i] = id .. "x" .. items[id] end
    return table.concat(ids, ",")
end

-- Our between-pulls pile, and the pull `a` when given. Every pile is sent
-- whole, so a lost or repeated message never skews anyone's count.
local function SendOwnUses(a)
    if not WhoDoesWhat:ConsumeLedgerEnabled() then return end
    local raid = CurrentRaid()
    if not raid then return end
    local me = WhoDoesWhat:PlayerKey()
    local trash = Copy(raid.trash[me])
    local signature = raid.key .. ":" .. Signature(trash)
    if not a and signature == lastTrashSent then return end
    lastTrashSent = signature
    local msg = { t = "USES", zone = raid.zone, trash = trash }
    if a then
        msg.pull = { boss = a.boss, enc = a.encounter, at = a.at, items = Copy(a.uses[me]) }
    end
    WhoDoesWhat:GetModule("Sync"):SendConsumeUses(msg)
end

-- A received pile, checked: item ids to counts, nothing else.
local function CleanItems(items)
    if type(items) ~= "table" then return nil end
    local out, n = {}, 0
    for id, count in pairs(items) do
        if type(id) ~= "number" or type(count) ~= "number" then return nil end
        count = math.floor(count)
        if count > 0 and count < 1000 and not WhoDoesWhat.ConsumeIgnored[id] then
            out[id] = count
        end
        n = n + 1
        if n > 200 then return nil end
    end
    return out
end

-- The pull a raider's numbers belong to: our latest of the same boss.
local function MatchAttempt(raid, pull)
    local now = time()
    for i = #raid.attempts, 1, -1 do
        local a = raid.attempts[i]
        if now - (a.at or 0) > ATTEMPT_MATCH_SECONDS then return nil end
        if (pull.enc and a.encounter == pull.enc)
            or (not pull.enc and type(pull.boss) == "string" and a.boss == pull.boss) then
            return a
        end
    end
end

-- Another raider's own numbers (Sync.lua hands USES here). Their word beats
-- the buff scan's guess, so they're left out of the scan from now on.
function WhoDoesWhat:ReceiveConsumeUses(sender, msg)
    if not self:ConsumeLedgerEnabled() or sender == self:PlayerKey() then return end
    local raid = CurrentRaid()
    if not raid or msg.zone ~= raid.zone then return end
    local trash = CleanItems(msg.trash)
    if not trash then return end
    raid.senders[sender] = true
    raid.seen[sender] = nil
    SetUses(raid, raid.trash, sender, trash)
    if type(msg.pull) == "table" then
        local items = CleanItems(msg.pull.items)
        local a = items and MatchAttempt(raid, msg.pull)
        if a then SetUses(raid, a.uses, sender, items) end
    end
    Changed()
end

-- ---------------------------------------------------------------------------
-- The buff scan, for raiders without the addon
-- ---------------------------------------------------------------------------

local GetBuffDataByIndex = C_UnitAuras and C_UnitAuras.GetBuffDataByIndex

local function ForEachBuff(unit, fn)
    for i = 1, 40 do
        local spellId, expiration, source
        if GetBuffDataByIndex then
            local aura = GetBuffDataByIndex(unit, i)
            if not aura then return end
            spellId, expiration, source = aura.spellId, aura.expirationTime, aura.sourceUnit
        else
            local name, _, _, _, _, exp, src, _, _, id = UnitBuff(unit, i)
            if not name then return end
            spellId, expiration, source = id, exp, src
        end
        if not WhoDoesWhat:IsSecret(spellId) then fn(spellId, expiration, source) end
    end
end

-- Every group member's unit; `withPlayer` adds "player" outside a raid
-- (where it isn't one of the party tokens).
local function GroupUnits(withPlayer)
    local units = {}
    if IsInRaid() then
        for i = 1, GetNumGroupMembers() do units[#units + 1] = "raid" .. i end
    else
        if withPlayer then units[1] = "player" end
        for i = 1, GetNumSubgroupMembers() do units[#units + 1] = "party" .. i end
    end
    return units
end

local function KeyOf(unit)
    local who = UnitExists(unit) and WhoDoesWhat:UnitKey(unit)
    if who and not WhoDoesWhat:IsSecret(who) then return who end
end

local function ScanBuffs()
    if not WhoDoesWhat:ConsumeLedgerEnabled() or WhoDoesWhat:AurasSecret() then return end
    local raid = CurrentRaid()
    if not raid then return end
    local me = WhoDoesWhat:PlayerKey()
    for _, unit in ipairs(GroupUnits()) do
        local who = UnitExists(unit) and WhoDoesWhat:UnitKey(unit)
        if who and not WhoDoesWhat:IsSecret(who) and who ~= me
            and not raid.senders[who] then
            local seen = raid.seen[who] or {}
            raid.seen[who] = seen
            local now = {}
            ForEachBuff(unit, function(spellId, expiration, source)
                local itemId = buffToItem[spellId]
                if not itemId then return end
                if WhoDoesWhat:IsSecret(expiration) then expiration = nil end
                expiration = (expiration and expiration > 0) and expiration or 0
                now[spellId] = expiration
                local last = seen[spellId]
                if last == nil or (expiration > 0 and expiration - last >= RENEW_SECONDS) then
                    local caster = source and not WhoDoesWhat:IsSecret(source)
                        and UnitExists(source) and WhoDoesWhat:UnitKey(source)
                    local credit = (caster and not WhoDoesWhat:IsSecret(caster)
                        and (UnitInRaid(source) or UnitInParty(source))) and caster or who
                    -- Our own casts and a sender's are already counted.
                    if credit ~= me and not raid.senders[credit] then
                        Record(credit, itemId, true)
                    end
                end
            end)
            raid.seen[who] = now
        end
    end
end

-- ---------------------------------------------------------------------------
-- What a death costs
-- ---------------------------------------------------------------------------

-- Everyone's consumable buffs at the pull, flasks left out: { [who] = { item } }.
-- Empty where the client hides auras.
local function WornAtPull()
    local worn = {}
    if WhoDoesWhat:AurasSecret() then return worn end
    for _, unit in ipairs(GroupUnits(true)) do
        local who = KeyOf(unit)
        if who then
            local items = {}
            ForEachBuff(unit, function(spellId)
                local itemId = buffToItem[spellId]
                if itemId and not flaskItems[itemId] then items[itemId] = 1 end
            end)
            if next(items) then worn[who] = items end
        end
    end
    return worn
end

-- Who lies dead as the pull ends loses what they wore into it.
local function NoteDeaths(a)
    if not a.worn then return end
    local lost = {}
    for who, items in pairs(a.worn) do
        local unit = WhoDoesWhat:UnitForPlayer(who)
        if unit and UnitIsDeadOrGhost(unit) then lost[who] = items end
    end
    a.lost = next(lost) and lost or nil
    a.worn = nil
end

-- ---------------------------------------------------------------------------
-- Blizzard's damage meter, for raiders without the addon
-- ---------------------------------------------------------------------------

local METER_CURRENT = Enum and Enum.DamageMeterSessionType
    and Enum.DamageMeterSessionType.Current or 1
local METER_TYPES = {
    Enum and Enum.DamageMeterType and Enum.DamageMeterType.HealingDone or 2,
    Enum and Enum.DamageMeterType and Enum.DamageMeterType.DamageDone or 0,
}

-- The fight just ended, read once combat is over (the meter is secret in
-- combat). Each tracked potion, healthstone or explosive that shows up in a
-- raider's spells counts once for the pull, unless it was counted already.
local function ReadMeter(a)
    local meter = C_DamageMeter
    if not (meter and meter.GetCombatSessionFromType
        and meter.GetCombatSessionSourceFromType) then return end
    local raid = CurrentRaid()
    if not raid then return end
    local me = WhoDoesWhat:PlayerKey()
    local byGuid = {}
    for _, unit in ipairs(GroupUnits(true)) do
        local who, guid = KeyOf(unit), UnitGUID(unit)
        if who and guid and not WhoDoesWhat:IsSecret(guid) then byGuid[guid] = who end
    end
    a.meter = a.meter or {}
    local IsSecret = WhoDoesWhat.IsSecret
    for _, kind in ipairs(METER_TYPES) do
        local ok, session = pcall(meter.GetCombatSessionFromType, METER_CURRENT, kind)
        if ok and type(session) == "table" and not IsSecret(WhoDoesWhat, session.combatSources) then
            for _, source in ipairs(session.combatSources or {}) do
                local guid = source.sourceGUID
                local who = guid and not IsSecret(WhoDoesWhat, guid) and byGuid[guid]
                if who and who ~= me and not raid.senders[who] then
                    local ok2, detail = pcall(meter.GetCombatSessionSourceFromType,
                        METER_CURRENT, kind, guid)
                    if ok2 and type(detail) == "table" then
                        for _, spell in ipairs(detail.combatSpells or {}) do
                            local spellId = spell.spellID
                            local itemId = spellId and not IsSecret(WhoDoesWhat, spellId)
                                and spellToItem[spellId]
                            if itemId and not buffToItem[spellId] then
                                local seen = a.meter[who] or {}
                                a.meter[who] = seen
                                if not seen[itemId] then
                                    seen[itemId] = true
                                    Add(a.uses, who, itemId, 1)
                                    AddTotal(raid, who, itemId, 1)
                                end
                            end
                        end
                    end
                end
            end
        end
    end
    Changed()
end

local function ReadPendingMeter()
    local a = pendingMeter
    if not a or InCombatLockdown() then return end
    pendingMeter = nil
    ReadMeter(a)
end

-- ---------------------------------------------------------------------------
-- Pulls
-- ---------------------------------------------------------------------------

local function OnEncounterStart(encounterId, boss)
    local raid = CurrentRaid()
    if not raid then return end
    -- Last look at the raid's buffs before the fight hides or changes them.
    ScanBuffs()
    if WhoDoesWhat:IsSecret(boss) then boss = nil end
    if WhoDoesWhat:IsSecret(encounterId) then encounterId = nil end
    attempt = { boss = boss or "?", encounter = encounterId, at = time(), uses = {},
        worn = WornAtPull() }
    raid.attempts[#raid.attempts + 1] = attempt
    local now = GetTime()
    for _, use in ipairs(recent) do
        if now - use.at <= PREPULL_SECONDS then
            Add(raid.trash, use.who, use.item, -1)
            Add(attempt.uses, use.who, use.item, 1)
        end
    end
    wipe(recent)
end

local function OnEncounterEnd(success)
    local ended = attempt
    attempt = nil
    if not ended then return end
    ended.kill = success == 1 or nil
    NoteDeaths(ended)
    -- A moment for the last potion's cast to land, then tell the group, and
    -- read the meter once combat lets go of it.
    pendingMeter = ended
    C_Timer.After(2, function()
        SendOwnUses(ended)
        ReadPendingMeter()
    end)
    Changed()
end

local watcher = CreateFrame("Frame")
watcher:RegisterEvent("PLAYER_LOGIN")
watcher:RegisterEvent("GET_ITEM_INFO_RECEIVED")
watcher:RegisterUnitEvent("UNIT_SPELLCAST_SUCCEEDED", "player")
watcher:RegisterEvent("ENCOUNTER_START")
watcher:RegisterEvent("ENCOUNTER_END")
watcher:RegisterEvent("PLAYER_REGEN_ENABLED")
watcher:RegisterEvent("READY_CHECK")
watcher:SetScript("OnEvent", function(_, event, ...)
    if event == "PLAYER_LOGIN" then
        BuildSpellMap()
    elseif event == "GET_ITEM_INFO_RECEIVED" then
        local id = ...
        if pendingItems[id] then MapItems({ id }, pendingItems[id] == "buff") end
    elseif not WhoDoesWhat:ConsumeLedgerEnabled() then
        return
    elseif event == "UNIT_SPELLCAST_SUCCEEDED" then
        local _, _, spellId = ...
        if not spellId or WhoDoesWhat:IsSecret(spellId) then return end
        local itemId = spellToItem[spellId]
        if itemId then Record(WhoDoesWhat:PlayerKey(), itemId) end
    elseif event == "ENCOUNTER_START" then
        OnEncounterStart(...)
    elseif event == "ENCOUNTER_END" then
        OnEncounterEnd((select(5, ...)))
    elseif event == "PLAYER_REGEN_ENABLED" then
        -- After a trash fight: share our pile if it changed, and look at buffs
        -- again now they're readable.
        if not attempt then
            C_Timer.After(3, function()
                if attempt or InCombatLockdown() then return end
                ReadPendingMeter()
                SendOwnUses(nil)
                ScanBuffs()
            end)
        end
    elseif event == "READY_CHECK" then
        ScanBuffs()
    end
end)

-- ---------------------------------------------------------------------------
-- Reading it back (the Consumes tab, /wdw consumes, announcements)
-- ---------------------------------------------------------------------------

-- Every saved raid, oldest first.
function WhoDoesWhat:GetConsumeRaids()
    return self.db and Ledger().raids or {}
end

-- One raid, added up:
--   pulls[]   { n, boss, kill, copper, lost (copper of buffs deaths took),
--               top (who spent most), topCopper }
--   trash     copper between pulls
--   spenders[] { who, copper, count, items = { [item] = count } }, dearest first
--   copper    the raid's total; lost, the deaths' total
-- Anything saved without a price is priced first, if it has one by now.
function WhoDoesWhat:SummarizeConsumeRaid(raid)
    FillMissingPrices(raid)
    local sum = { pulls = {}, trash = 0, spenders = {}, copper = 0, lost = 0 }
    local byWho = {}
    local function Cost(uses)
        local total, perWho = 0, {}
        for who, items in pairs(uses or {}) do
            for item, count in pairs(items) do
                if not WhoDoesWhat.ConsumeIgnored[item] then
                    local s = byWho[who] or { who = who, copper = 0, count = 0, items = {} }
                    byWho[who] = s
                    local copper = count * (raid.prices[item] or 0)
                    total = total + copper
                    perWho[who] = (perWho[who] or 0) + copper
                    s.copper = s.copper + copper
                    s.count = s.count + count
                    s.items[item] = (s.items[item] or 0) + count
                end
            end
        end
        return total, perWho
    end
    local function LostCost(lost)
        local total = 0
        for _, items in pairs(lost or {}) do
            for item in pairs(items) do
                total = total + Price(raid, item)
            end
        end
        return total
    end
    for i, a in ipairs(raid.attempts) do
        local copper, perWho = Cost(a.uses)
        local top, topCopper = nil, 0
        for who, c in pairs(perWho) do
            if c > topCopper then top, topCopper = who, c end
        end
        local lost = LostCost(a.lost)
        sum.pulls[i] = { n = i, boss = a.boss, kill = a.kill, copper = copper,
            lost = lost, top = top, topCopper = topCopper, ongoing = a == attempt }
        sum.copper = sum.copper + copper
        sum.lost = sum.lost + lost
    end
    sum.trash = Cost(raid.trash)
    sum.copper = sum.copper + sum.trash
    for _, s in pairs(byWho) do sum.spenders[#sum.spenders + 1] = s end
    table.sort(sum.spenders, function(a, b)
        if a.copper ~= b.copper then return a.copper > b.copper end
        return a.who < b.who
    end)
    return sum
end

-- A raider's lifetime totals: { copper, [item] = count }, or nil.
function WhoDoesWhat:ConsumeLifetime(who)
    return self.db and Ledger().totals[who]
end

-- Plain "12g 30s 5c" for chat, which takes no coin icons.
function WhoDoesWhat:FormatCopperPlain(copper)
    copper = math.floor(copper or 0)
    local g, s, c = math.floor(copper / 10000), math.floor(copper / 100) % 100, copper % 100
    if g > 0 then return s > 0 and ("%dg %ds"):format(g, s) or ("%dg"):format(g) end
    if s > 0 then return ("%ds"):format(s) end
    return ("%dc"):format(c)
end

local function AnnounceChannel()
    if IsInGroup(LE_PARTY_CATEGORY_INSTANCE) then return "INSTANCE_CHAT" end
    if IsInRaid() then return "RAID" end
    if IsInGroup() then return "PARTY" end
end

-- `kind`: "wipes" (each wipe and what it cost, buffs lost included) or
-- "spenders" (the raid's five dearest). Says it in our own chat frame when
-- solo. Returns false when there was nothing to say.
function WhoDoesWhat:AnnounceConsumes(raid, kind)
    if not raid then return false end
    local S = self:ChatLocale()
    local sum = self:SummarizeConsumeRaid(raid)
    local lines = {}
    if kind == "wipes" then
        local total = 0
        for _, p in ipairs(sum.pulls) do
            if not p.kill and not p.ongoing then
                local cost = p.copper + p.lost
                total = total + cost
                lines[#lines + 1] = Fill(S.LEDGER_ANNOUNCE_WIPE, { n = p.n, boss = p.boss,
                    cost = self:FormatCopperPlain(cost) })
            end
        end
        if #lines == 0 then return false end
        table.insert(lines, 1, Fill(S.LEDGER_ANNOUNCE_WIPES, { zone = raid.zone,
            cost = self:FormatCopperPlain(total) }))
    else
        for i = 1, math.min(5, #sum.spenders) do
            local s = sum.spenders[i]
            lines[#lines + 1] = Fill(S.LEDGER_ANNOUNCE_SPENDER, { n = i,
                name = self:DisplayName(s.who), cost = self:FormatCopperPlain(s.copper) })
        end
        if #lines == 0 then return false end
        table.insert(lines, 1, Fill(S.LEDGER_ANNOUNCE_SPENDERS, { zone = raid.zone,
            cost = self:FormatCopperPlain(sum.copper) }))
    end
    local channel = AnnounceChannel()
    for _, line in ipairs(lines) do
        if channel then SendChatMessage(line, channel) else self:Print(line) end
    end
    return true
end

-- /wdw consumes: open the Consumes tab, or say where to turn it on.
function WhoDoesWhat:PrintConsumeLedger()
    if not self.db.profile.settings.consumesTab then
        self:Print(L.LEDGER_TAB_HIDDEN)
        return
    end
    if self.ShowMainTab then
        self:ShowMainTab("consumes", true)
        return
    end
    local raids = Ledger().raids
    local raid = raids[#raids]
    if not raid then
        self:Print(L.LEDGER_EMPTY)
        return
    end
    local sum = self:SummarizeConsumeRaid(raid)
    self:Print(Fill(L.LEDGER_RAID, { raid = raid.key }))
    for _, p in ipairs(sum.pulls) do
        self:Print(Fill(L.LEDGER_ATTEMPT, { n = p.n, boss = p.boss,
            result = p.kill and L.LEDGER_KILL or L.LEDGER_WIPE,
            cost = GetMoneyString(p.copper) }))
    end
    self:Print(L.LEDGER_TRASH:format(GetMoneyString(sum.trash)))
    for i = 1, math.min(5, #sum.spenders) do
        self:Print(Fill(L.LEDGER_SPENDER, { name = self:DisplayName(sum.spenders[i].who),
            cost = GetMoneyString(sum.spenders[i].copper) }))
    end
end
