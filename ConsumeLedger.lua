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
-- mid-fight on a restricted client (Forever), and the buffs they walked in
-- with, drunk before the raid.
-- Step two: other raiders. Each WhoDoesWhat user sends their own numbers to
-- the group (USES, after each pull and after trash fights), and those replace
-- whatever we had for them. Raiders without the addon are pieced together:
--   their casts, wherever the client shows them: always on Era and TBC, never
--     in a fight on Forever;
--   a buff scan while auras are readable (on Forever, out of combat): a flask,
--     elixir, scroll or potion buff that appears, or is renewed, counts once,
--     charged to whoever cast it;
--   Blizzard's damage meter after each fight: healing potions, healthstones,
--     explosives, and Dark and Demonic Runes by the damage they do to their
--     user. The meter gives amounts, not casts, so it's a floor.
-- What none of those can see on Forever is a mana potion, or a buff shorter
-- than the fight it was drunk in (a Frenzy Potion's 30 seconds). Details reads
-- the same meter, and the combat log is closed to addons there. The log file
-- does have it all, so Tools/ReadCombatLog hands that over between sessions,
-- and the web page in docs/ as text to paste into the tab's Import window
-- (Views/ConsumesImportView.lua). See "The combat log" below.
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
-- Aura -> item for everything the buff scan counts: buffToItem's, plus the
-- potions that leave a short buff, which a death isn't charged for.
local auraToItem = {}
-- Item -> its use-spell. Two items can share one (the two Firewaters), and then
-- spellToItem knows only the last.
local itemSpell = {}
-- Flasks, which survive a death, so a wipe doesn't cost them.
local flaskItems = {}
-- The pull whose damage meter is still to be read once combat ends.
local pendingMeter
-- The boss attempt in progress, and this raid's uses since the last pull
-- ({ at, who, item }), which the next pull claims if they are recent enough.
local attempt, recent = nil, {}
-- When the latest pull ran, on GetTime's clock: { raid, a, from, to }.
local fight
-- When each raider was last seen casting an item ({ [who] = { [item] = at } }),
-- so the scan doesn't count the buff it left again.
local castAt = {}
-- Other raiders' casts counted since combat began, which the damage meter's
-- reading of a trash fight leaves out.
local combatCasts = {}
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
    if not enabled then attempt, fight, lastTrashSent = nil, nil, nil; wipe(recent) end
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
            auraToItem[spellId] = id
            itemSpell[id] = spellId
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
    -- Whatever the Raid Prep section offers is counted, without listing it twice.
    for _, slot in ipairs(WhoDoesWhat.RaidPrepSlots or {}) do MapItems(slot.items) end
    MapItems(WhoDoesWhat.ConsumeBuffItems, true)
    MapItems(WhoDoesWhat.AlcoholItems, true)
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
        auraToItem[auraId] = itemId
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
        return math.floor(copper / (reagents.makes or 1) + 0.5)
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

-- Every tracked consumable's price as text for the web page (docs/prices.js reads
-- it): "WDWPRICES1 2026-12-29 118=5 929=78", in copper. nil with no prices at all.
function WhoDoesWhat:ExportConsumePrices()
    local ids = {}
    for itemId in pairs(itemSpell) do ids[#ids + 1] = itemId end
    table.sort(ids)
    local out = { "WDWPRICES1", date("%Y-%m-%d") }
    for _, itemId in ipairs(ids) do
        local price = self:GetItemPrice(itemId)
        if price then out[#out + 1] = ("%d=%d"):format(itemId, math.floor(price + 0.5)) end
    end
    return out[3] and table.concat(out, " ") or nil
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
    -- Raiders who send their own numbers.
    raid.senders = raid.senders or {}
    raid.seen = nil -- older versions'; now Seen below
    return raid
end

-- The consumable buffs already counted on each raider: { [spell] = the time()
-- it ends, or minus the time() we saw it while its end isn't known (0 in older
-- versions) }. Saved, and shared by every raid, so neither
-- a /reload nor walking into the next raid counts the same flask again.
local function Seen(who)
    local ledger = Ledger()
    ledger.seen = ledger.seen or {}
    local seen = ledger.seen[who] or {}
    ledger.seen[who] = seen
    return seen
end

-- The same, less what has run out. A buff that is merely missing (they are out
-- of range, or a ghost) stays: it is the same one when it shows up again.
local function LiveSeen(who)
    local seen, now = Seen(who), time()
    for spellId, ends in pairs(seen) do
        if ends > 0 and ends <= now then seen[spellId] = nil end
    end
    return seen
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

-- One use of `itemId` by `who` (a roster key), into the pull it was for: the one
-- under way, or the last one if it was used during that. Else the raid's
-- between-pulls pile. And always the raider's lifetime totals.
-- `at` is when it was used, by GetTime; nil for a buff the scan can't date, which
-- may have been drunk long before and so is never a pre-pot.
local function Record(who, itemId, at)
    local raid = CurrentRaid()
    if not raid then return end
    local now = GetTime()
    if attempt and (not at or at >= fight.from - PREPULL_SECONDS) then
        Add(attempt.uses, who, itemId, 1)
    elseif not attempt and at and fight and fight.raid == raid
        and at >= fight.from - PREPULL_SECONDS and at <= fight.to then
        Add(fight.a.uses, who, itemId, 1)
    else
        Add(raid.trash, who, itemId, 1)
        if at and not attempt then
            for i = #recent, 1, -1 do
                if now - recent[i].at > PREPULL_SECONDS then table.remove(recent, i) end
            end
            if now - at <= PREPULL_SECONDS then
                recent[#recent + 1] = { at = at, who = who, item = itemId }
            end
        end
    end
    AddTotal(raid, who, itemId, 1)
    Changed()
end

-- `who` was seen casting `spellId`. Nothing if it isn't a tracked item's.
local function RecordCast(who, spellId)
    local itemId = spellToItem[spellId]
    if not itemId then return end
    castAt[who] = castAt[who] or {}
    castAt[who][itemId] = GetTime()
    Add(combatCasts, who, itemId, 1)
    Record(who, itemId, GetTime())
end

function WhoDoesWhat:RecordConsumeUse(who, itemId)
    if self:ConsumeLedgerEnabled() then Record(who, itemId, GetTime()) end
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
    SetUses(raid, raid.trash, sender, trash)
    if type(msg.pull) == "table" then
        local items = CleanItems(msg.pull.items)
        local a = items and MatchAttempt(raid, msg.pull)
        if a then SetUses(raid, a.uses, sender, items) end
    end
    Changed()
end

-- ---------------------------------------------------------------------------
-- The buff scan, for our own prepops and raiders without the addon
-- ---------------------------------------------------------------------------

local GetBuffDataByIndex = C_UnitAuras and C_UnitAuras.GetBuffDataByIndex

local function ForEachBuff(unit, fn)
    for i = 1, 40 do
        local spellId, expiration, source, duration
        if GetBuffDataByIndex then
            local aura = GetBuffDataByIndex(unit, i)
            if not aura then return end
            spellId, expiration, source = aura.spellId, aura.expirationTime, aura.sourceUnit
            duration = aura.duration
        else
            local name, _, _, _, dur, exp, src, _, _, id = UnitBuff(unit, i)
            if not name then return end
            spellId, expiration, source, duration = id, exp, src, dur
        end
        if not WhoDoesWhat:IsSecret(spellId) then fn(spellId, expiration, source, duration) end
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

-- A readable number above zero, else nil.
local function Known(value)
    if not WhoDoesWhat:IsSecret(value) and value and value > 0 then return value end
end

-- Who put a buff there, when that is someone in the group we can name.
local function CasterKey(source)
    if WhoDoesWhat:IsSecret(source) or not source or not UnitExists(source) then return nil end
    if not (UnitIsUnit(source, "player") or UnitInRaid(source) or UnitInParty(source)) then
        return nil
    end
    return KeyOf(source)
end

local function ScanUnit(raid, unit)
    local who, me = KeyOf(unit), WhoDoesWhat:PlayerKey()
    if not who or (who ~= me and raid.senders[who]) then return end
    local seen = LiveSeen(who)
    ForEachBuff(unit, function(spellId, expiration, source, duration)
        local itemId = auraToItem[spellId]
        if not itemId then return end
        expiration, duration = Known(expiration), Known(duration)
        local ends = expiration and time() + (expiration - GetTime()) or 0
        local last = seen[spellId]
        if last then
            -- One of the two sightings had no end time to compare: the same buff,
            -- unless this one began after we first saw the other.
            if ends == 0 then return end
            if last <= 0 and (last == 0 or not duration
                    or ends - duration <= -last + RENEW_SECONDS) then
                seen[spellId] = ends
                return
            end
            if last > 0 and ends - last < RENEW_SECONDS then return end
        end
        seen[spellId] = ends > 0 and ends or -time()
        local caster = CasterKey(source)
        -- Our own buff from someone out of sight isn't ours to pay for.
        if who == me and not caster then return end
        local credit = caster or who
        -- What we put on others was counted as we cast it, and a sender counts
        -- their own.
        if (credit == me and who ~= me) or (credit ~= me and raid.senders[credit]) then return end
        local at = expiration and duration and expiration - duration
        local cast = castAt[credit] and castAt[credit][itemId]
        if cast and (not at or math.abs(cast - at) < 5) then return end
        Record(credit, itemId, at)
    end)
end

-- Every group member's, or just the unit tokens in `only`.
local function ScanBuffs(only)
    if not WhoDoesWhat:ConsumeLedgerEnabled() or WhoDoesWhat:AurasSecret() then return end
    local raid = CurrentRaid()
    if not raid then return end
    for _, unit in ipairs(GroupUnits(true)) do
        if not only or only[unit] then ScanUnit(raid, unit) end
    end
end

-- Is this the one token GroupUnits lists the unit under? Events fire once for
-- each token a unit goes by.
local function IsGroupToken(unit)
    if IsInRaid() then return unit:match("^raid%d+$") ~= nil end
    return unit == "player" or unit:match("^party%d$") ~= nil
end

-- Buffs changed out of combat: look at those units a moment later, which
-- catches a pre-pot before the fight hides it.
local changedUnits
local function QueueScan(unit)
    if InCombatLockdown() or not IsInInstance() or not IsGroupToken(unit) then return end
    if changedUnits then changedUnits[unit] = true; return end
    changedUnits = { [unit] = true }
    C_Timer.After(1, function()
        local units = changedUnits
        changedUnits = nil
        ScanBuffs(units)
    end)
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
local METER_KIND = Enum and Enum.DamageMeterType or {}
local METER_DAMAGE_TAKEN = METER_KIND.DamageTaken or 7
local METER_TYPES = { METER_KIND.HealingDone or 2, METER_KIND.DamageDone or 0, METER_DAMAGE_TAKEN }

-- The newest fight the meter holds: its id, and its length in seconds if known.
local function LatestSession()
    local meter = C_DamageMeter
    if not (meter and meter.GetAvailableCombatSessions) then return nil end
    local ok, sessions = pcall(meter.GetAvailableCombatSessions)
    if not ok or type(sessions) ~= "table" or WhoDoesWhat:IsSecret(sessions) then return nil end
    local id, seconds
    for _, session in ipairs(sessions) do
        local sessionId = session.sessionID
        if sessionId and not WhoDoesWhat:IsSecret(sessionId) and (not id or sessionId > id) then
            id, seconds = sessionId, Known(session.durationSeconds)
        end
    end
    return id, seconds
end

-- How many of `itemId` an amount on the meter takes, at least: by what one can
-- do, and never more than its two minute cooldown leaves room for.
local function UsesIn(itemId, amount, seconds)
    local most = WhoDoesWhat.ConsumeMostPerUse[itemId]
    amount = Known(amount)
    if not (most and amount and seconds) then return 1 end
    return math.max(1, math.min(math.ceil(amount / most), 1 + math.floor(seconds / 120)))
end

-- The fight just ended, read once combat is over (the meter is secret in
-- combat), for everyone who doesn't send their own numbers:
-- { [who] = { [item] = uses } }.
local function MeterUses(raid, seconds)
    local meter, found = C_DamageMeter, {}
    if not (meter and meter.GetCombatSessionFromType
        and meter.GetCombatSessionSourceFromType) then return found end
    local me = WhoDoesWhat:PlayerKey()
    local byGuid = {}
    for _, unit in ipairs(GroupUnits(true)) do
        local who, guid = KeyOf(unit), UnitGUID(unit)
        if who and guid and not WhoDoesWhat:IsSecret(guid) then byGuid[guid] = who end
    end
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
                            -- Damage taken is only a use when it's the rune's own.
                            if itemId and not buffToItem[spellId]
                                and (kind ~= METER_DAMAGE_TAKEN
                                    or WhoDoesWhat.ConsumeHurtsUser[itemId]) then
                                found[who] = found[who] or {}
                                found[who][itemId] = math.max(found[who][itemId] or 0,
                                    UsesIn(itemId, spell.totalAmount, seconds))
                            end
                        end
                    end
                end
            end
        end
    end
    return found
end

-- Bring `uses` up to what the meter shows, beyond what `counted` already has.
local function AddMeterUses(raid, uses, counted, seconds)
    for who, items in pairs(MeterUses(raid, seconds)) do
        for itemId, count in pairs(items) do
            local more = count - (counted[who] and counted[who][itemId] or 0)
            if more > 0 then
                Add(uses, who, itemId, more)
                AddTotal(raid, who, itemId, more)
            end
        end
    end
    Changed()
end

local function ReadMeter(a)
    local raid = CurrentRaid()
    if not raid then return end
    local id, seconds = LatestSession()
    raid.meterSession = id
    AddMeterUses(raid, a.uses, a.uses, seconds)
end

-- A trash fight, once each: the same one can still be the newest at the end of
-- the next bit of combat, or after a /reload.
local function ReadTrashMeter()
    local raid = CurrentRaid()
    if not raid then return end
    local id, seconds = LatestSession()
    if not id or id == raid.meterSession then return end
    raid.meterSession = id
    AddMeterUses(raid, raid.trash, combatCasts, seconds)
end

local function ReadPendingMeter()
    local a = pendingMeter
    if not a or InCombatLockdown() then return end
    pendingMeter = nil
    ReadMeter(a)
end

-- ---------------------------------------------------------------------------
-- The combat log, read outside the game
-- ---------------------------------------------------------------------------

-- Tools/ReadCombatLog.ps1 turns WoW's log files into an addon of their own,
-- WhoDoesWhat_CombatLog, which holds one global:
--   WhoDoesWhatCombatLog = { version = 1, raids = { { zone,
--       pulls = { { enc, at = time(), uses } }, trash = uses, worn = uses,
--       early = uses, enchants } } }
-- where `uses` is { [name] = { [spell] = casts } }. It lists every spell the raid
-- cast; which of them are consumables is decided here. `worn` is the buffs people
-- had on at a pull that the log never saw them cast: drunk before it started, or
-- a juju, which the game leaves out of the log. `enchants` is
-- { [name] = { [temporary weapon enchant] = weapons } } at their first pull, and
-- `early` what they cast before it: a stone or oil that isn't in `early` was put on
-- before the log started. A pull may also name its `boss`.
--
-- The web page (docs/raid.js) makes the same table from a log file or a Warcraft
-- Logs report, as text; ReadImport below takes that apart.
local LOG_VERSION = 1
-- How far the log's clock and ours may differ on when a pull began.
local LOG_MATCH_SECONDS = 60

-- A log's "First-Last-Normal-US" or "Name-Realm-US" as a roster key.
local function LogKey(name)
    if WhoDoesWhat.ClientFeatures.isForever then return name:match("^[^-]+%-[^-]+") or name end
    local first, realm = name:match("^([^-]+)%-([^-]+)")
    if not first or realm == GetNormalizedRealmName() then return first or name end
    return first .. "-" .. realm
end

-- Add the consumables in a log's `uses` to `into`, by raider.
local function AddLogUses(into, uses, map)
    for name, spells in pairs(uses or {}) do
        local who = LogKey(name)
        for spellId, count in pairs(spells) do
            local itemId = map[spellId]
            if itemId and not WhoDoesWhat.ConsumeIgnored[itemId] then
                -- A flask outlives a death, so one worn all night is one flask.
                if map == auraToItem and flaskItems[itemId] then count = 1 end
                Add(into, who, itemId, count)
            end
        end
    end
end

-- The weapon stones and oils put on before the log started.
local function AddEarlyEnchants(into, logRaid)
    for name, enchants in pairs(logRaid.enchants or {}) do
        local early = logRaid.early and logRaid.early[name] or {}
        for _, entry in ipairs(WhoDoesWhat.WeaponEnchantItems or {}) do
            local itemId, spellId = entry[1], itemSpell[entry[1]]
            local more = (enchants[entry[2]] or 0) - (spellId and early[spellId] or 0)
            if spellId and more > 0 and not WhoDoesWhat.ConsumeIgnored[itemId] then
                Add(into, LogKey(name), itemId, more)
            end
        end
    end
end

-- The saved raid a log's raid is, with its pulls: raid, { [pull] = attempt }.
-- They are the same raid if they share a pull.
local function MatchLogRaid(logRaid)
    local raids = Ledger().raids
    for i = #raids, 1, -1 do
        local found = {}
        for _, pull in ipairs(logRaid.pulls or {}) do
            for _, a in ipairs(raids[i].attempts) do
                if (a.encounter == pull.enc or a.boss == pull.boss)
                    and math.abs((a.at or 0) - pull.at) <= LOG_MATCH_SECONDS then
                    found[pull] = a
                    break
                end
            end
        end
        if next(found) then return raids[i], found end
    end
end

-- Correct a saved raid from the log. For each raider and item, whichever knows of
-- more uses wins whole, so doing it again changes nothing. Returns how many uses
-- that added, and the raid; nil if no saved raid is the log's. Items with the same
-- use-spell are one item here, under whichever of them the raider's own numbers name.
local function ApplyLogRaid(logRaid)
    local raid, found = MatchLogRaid(logRaid)
    if not raid then return nil end
    -- Each pile of the saved raid, with what the log has for it.
    local logTrash = {}
    local piles = { { uses = raid.trash, log = logTrash } }
    AddLogUses(logTrash, logRaid.trash, spellToItem)
    AddLogUses(logTrash, logRaid.worn, auraToItem)
    AddEarlyEnchants(logTrash, logRaid)
    for _, pull in ipairs(logRaid.pulls) do
        local a, log = found[pull], logTrash
        if a then
            log = {}
            piles[#piles + 1] = { uses = a.uses, log = log }
        end
        AddLogUses(log, pull.uses, spellToItem)
    end
    -- Attempts the log has no pull for keep what they have, but it still counts.
    local logged = {}
    for _, pile in ipairs(piles) do logged[pile.uses] = true end
    for _, a in ipairs(raid.attempts) do
        if not logged[a.uses] then piles[#piles + 1] = { uses = a.uses, log = {} } end
    end

    local function Shared(itemId) return spellToItem[itemSpell[itemId]] or itemId end
    local inLog, inLedger, named = {}, {}, {}
    for _, pile in ipairs(piles) do
        for who, items in pairs(pile.log) do
            for itemId, count in pairs(items) do Add(inLog, who, Shared(itemId), count) end
        end
        for who, items in pairs(pile.uses) do
            for itemId, count in pairs(items) do
                Add(inLedger, who, Shared(itemId), count)
                Add(named, who, itemId, count)
            end
        end
    end
    local added = 0
    for who, items in pairs(inLog) do
        local replace = {} -- { [shared item] = the item to save it as }
        for shared, count in pairs(items) do
            local more = count - (inLedger[who] and inLedger[who][shared] or 0)
            if more >= 0 then
                added = added + more
                local best, most = shared, 0
                for itemId, n in pairs(named[who] or {}) do
                    if Shared(itemId) == shared and n > most then best, most = itemId, n end
                end
                replace[shared] = best
            end
        end
        for _, pile in ipairs(piles) do
            local new = {}
            for itemId, count in pairs(pile.uses[who] or {}) do
                if not replace[Shared(itemId)] then new[itemId] = count end
            end
            for itemId, count in pairs(pile.log[who] or {}) do
                local as = replace[Shared(itemId)]
                if as then new[as] = (new[as] or 0) + count end
            end
            SetUses(raid, pile.uses, who, new)
        end
    end
    raid.fromLog = true
    return added, raid
end

local function ApplyCombatLog()
    local log = WhoDoesWhatCombatLog
    if type(log) ~= "table" or log.version ~= LOG_VERSION
        or not WhoDoesWhat:ConsumeLedgerEnabled() then return end
    for _, logRaid in ipairs(log.raids or {}) do
        local added = ApplyLogRaid(logRaid)
        if added and added > 0 then
            WhoDoesWhat:Print(Fill(L.LEDGER_FROM_LOG, { zone = logRaid.zone, count = added }))
        end
    end
    Changed()
end

local IMPORT_PREFIX = "!WDW1!"

-- "1:17531=3,2367=1;2:..." as { [name] = { [id] = count } }.
local function ReadUses(text, names)
    local uses = {}
    for number, list in text:gmatch("(%d+):([%d=,]+)") do
        local who = names[tonumber(number)]
        if who then
            uses[who] = uses[who] or {}
            for id, count in list:gmatch("(%d+)=(%d+)") do
                uses[who][tonumber(id)] = tonumber(count)
            end
        end
    end
    return uses
end

-- The web page's text (docs/raid.js, importLines) as the raids of a log table, or
-- nil if it isn't that, or not all of it. It is only ever read, never run.
local function ReadImport(text)
    text = text:gsub("%s+", "")
    if text:sub(1, #IMPORT_PREFIX) ~= IMPORT_PREFIX then return nil end
    local LibDeflate = LibStub("LibDeflate")
    local packed = LibDeflate:DecodeForPrint(text:sub(#IMPORT_PREFIX + 1))
    local plain = packed and LibDeflate:DecompressDeflate(packed)
    if not plain or not plain:find("\nEND$") then return nil end
    local raids, names, raid = {}, {}, nil
    for line in plain:gmatch("[^\n]+") do
        local f = { strsplit("\t", line) }
        local kind = f[1]
        if kind == "WDW" then
            if tonumber(f[2]) ~= LOG_VERSION then return nil end
        elseif kind == "N" then
            for i = 2, #f do names[i - 1] = f[i] end
        elseif kind == "R" then
            raid = { zone = f[2], pulls = {} }
            raids[#raids + 1] = raid
        elseif raid and kind == "P" then
            raid.pulls[#raid.pulls + 1] = { enc = tonumber(f[2]), at = tonumber(f[3]) or 0,
                boss = f[4], uses = ReadUses(f[5] or "", names) }
        elseif raid and kind == "T" then raid.trash = ReadUses(f[2] or "", names)
        elseif raid and kind == "W" then raid.worn = ReadUses(f[2] or "", names)
        elseif raid and kind == "E" then raid.early = ReadUses(f[2] or "", names)
        elseif raid and kind == "X" then raid.enchants = ReadUses(f[2] or "", names)
        end
    end
    return raids
end

-- Correct the saved raids from the web page's text (the Import window). Returns
-- whether any of it could be used, what to tell the player, and the raid to show.
function WhoDoesWhat:ImportConsumes(text)
    if not self:ConsumeLedgerEnabled() then return false, L.LEDGER_OFF_NOTE end
    local raids = ReadImport(text)
    if not raids then return false, L.LEDGER_IMPORT_BAD end
    local lines, shown = {}, nil
    for _, logRaid in ipairs(raids) do
        local added, raid = ApplyLogRaid(logRaid)
        shown = raid or shown
        local line = not added and L.LEDGER_IMPORT_NO_RAID
            or added == 0 and L.LEDGER_IMPORT_NOTHING_NEW or L.LEDGER_IMPORT_ADDED
        lines[#lines + 1] = Fill(line, { raid = raid and raid.key or logRaid.zone, count = added })
    end
    Changed()
    return shown ~= nil, table.concat(lines, "\n"), shown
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
    fight = { raid = raid, a = attempt, from = now }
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
    fight.to = GetTime()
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
watcher:RegisterEvent("PLAYER_ENTERING_WORLD")
watcher:RegisterEvent("UNIT_SPELLCAST_SUCCEEDED")
watcher:RegisterEvent("UNIT_AURA")
watcher:RegisterEvent("ENCOUNTER_START")
watcher:RegisterEvent("ENCOUNTER_END")
watcher:RegisterEvent("PLAYER_REGEN_DISABLED")
watcher:RegisterEvent("PLAYER_REGEN_ENABLED")
watcher:RegisterEvent("READY_CHECK")
watcher:SetScript("OnEvent", function(_, event, ...)
    if event == "PLAYER_LOGIN" then
        BuildSpellMap()
        -- A while, for the items' spells to load.
        C_Timer.After(10, ApplyCombatLog)
        -- Buffs that ran out since, on people we may never see again.
        for who in pairs(Ledger().seen or {}) do
            if not next(LiveSeen(who)) then Ledger().seen[who] = nil end
        end
    elseif event == "GET_ITEM_INFO_RECEIVED" then
        local id = ...
        if pendingItems[id] then MapItems({ id }, pendingItems[id] == "buff") end
    elseif not WhoDoesWhat:ConsumeLedgerEnabled() then
        return
    elseif event == "UNIT_SPELLCAST_SUCCEEDED" then
        local unit, _, spellId = ...
        if not spellId or WhoDoesWhat:IsSecret(spellId) or not spellToItem[spellId] then return end
        local me = WhoDoesWhat:PlayerKey()
        if unit == "player" then
            RecordCast(me, spellId)
        elseif IsGroupToken(unit) then
            local raid, who = CurrentRaid(), KeyOf(unit)
            if raid and who and who ~= me and not raid.senders[who] then
                RecordCast(who, spellId)
            end
        end
    elseif event == "UNIT_AURA" then
        QueueScan((...))
    elseif event == "PLAYER_ENTERING_WORLD" then
        -- What everyone walked in with. A few seconds, for the buffs to load.
        C_Timer.After(5, function() ScanBuffs() end)
    elseif event == "PLAYER_REGEN_DISABLED" then
        wipe(combatCasts)
    elseif event == "ENCOUNTER_START" then
        OnEncounterStart(...)
    elseif event == "ENCOUNTER_END" then
        OnEncounterEnd((select(5, ...)))
    elseif event == "PLAYER_REGEN_ENABLED" then
        -- After a trash fight: share our pile if it changed, and look at buffs
        -- again now they're readable.
        -- One look right away, before the shorter potion buffs run out.
        ScanBuffs()
        if not attempt then
            C_Timer.After(3, function()
                if attempt or InCombatLockdown() then return end
                ReadPendingMeter()
                ReadTrashMeter()
                ScanBuffs()
                SendOwnUses(nil)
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

-- Did `who` never send their own numbers for this raid? Then it holds only what we
-- could see of them, without their mana potions and the like, unless a combat log
-- has filled those in since (raid.fromLog).
function WhoDoesWhat:ConsumesArePartial(raid, who)
    return who ~= self:PlayerKey() and not (raid.senders and raid.senders[who])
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
