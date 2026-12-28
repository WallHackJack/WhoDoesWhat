local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")

-- Client-flavor differences live here so shared data and views stay free of
-- scattered version checks. Classic Era is the 1.x client family.
--
-- World of Warcraft: Forever starts from the Classic Era baseline, so it counts
-- as Era for everything below unless a Forever-specific flag says otherwise.
--
-- It is told apart by interface version alone, because its project id does not
-- hold still: the 1.60.1 beta first reported WOW_PROJECT_MAINLINE, then (build
-- 70170) a bare 18 with no WOW_PROJECT_FOREVER constant to compare against.
-- Forever numbers from 16001 (1.60.1); Classic Era sits at 115xx, TBC at 205xx
-- and retail past 120000, so 16000-19999 is Forever's alone.
local interfaceVersion = select(4, GetBuildInfo())
local isForever = interfaceVersion >= 16000 and interfaceVersion < 20000
local isClassicEra = isForever or WOW_PROJECT_ID == WOW_PROJECT_CLASSIC
-- Forever removed every talent that grants or improves a raid buff: Kings is
-- baseline for every paladin, Sanctuary is gone, and nothing improves Might,
-- Wisdom, Fortitude, Mark of the Wild or Thorns.
local buffTalents = not isForever

-- Whether aura reads are hidden from addons right now. Under the Midnight
-- restrictions (Retail, and WoW Forever) they return secret values or nil, and
-- the server decides when -- combat, instances, encounters -- so this asks the
-- client each time instead of guessing from combat state. Always false on a
-- client without C_Secrets.
local ShouldAurasBeSecret = C_Secrets and C_Secrets.ShouldAurasBeSecret
function WhoDoesWhat:AurasSecret()
    return ShouldAurasBeSecret ~= nil and ShouldAurasBeSecret() == true
end

-- Cooldowns have their own switch. It covers spells: item cooldowns stay
-- readable by Blizzard's Forever documentation, so the Buff Checklist's swipes
-- ask each value instead (IsSecret).
local ShouldCooldownsBeSecret = C_Secrets and C_Secrets.ShouldCooldownsBeSecret
function WhoDoesWhat:CooldownsSecret()
    return ShouldCooldownsBeSecret ~= nil and ShouldCooldownsBeSecret() == true
end

-- Is the client hiding combat data right now? For paths that read something
-- without a switch of its own -- range, which the bars grey and glow from --
-- and so have to go on whether we are in the restricted state at all.
--
-- NOT C_Secrets.HasSecretRestrictions(): that answers "is this a client that
-- can restrict", which on Forever is true in an empty field out of combat. It
-- would have greyed every range check on the bars permanently. The honest
-- signal is the switches that actually flip.
function WhoDoesWhat:CombatDataSecret()
    return self:AurasSecret() or self:CooldownsSecret()
end

-- Can this client compile secure snippets at all?
--
-- The 1.60.1 Forever beta ships a Blizzard_RestrictedAddOnEnvironment whose
-- RestrictedExecution calls `loadstring_untainted`, which does not exist in
-- that build: every Execute, WrapScript and _onenter body -- in any addon --
-- errors before a line of it runs. Where that is the case the views wire up
-- plain handlers instead, which cost the in-combat behaviour the snippets were
-- there for and nothing else.
--
-- Asked once, and by looking for the missing piece rather than by version:
-- this is a bug to be fixed, not a property of the client, and the day the
-- build is fixed this passes and the secure paths come back untouched.
--
-- `loadstring_untainted` is exactly what RestrictedExecution reaches for and
-- does not find, so its absence IS the broken state. Tested rather than
-- running a snippet because a failed snippet prints its error from inside
-- Blizzard's secure path, where our pcall catches the failure but cannot stop
-- the client reporting it -- a probe that works would announce itself as a bug
-- every session.
local snippetsWork

function WhoDoesWhat:SecureSnippetsWork()
    if snippetsWork == nil then
        -- Scoped to Forever on purpose: a client that has never had this
        -- global and compiles snippets perfectly well (any Classic build)
        -- must not be dragged onto the fallback path by its absence.
        snippetsWork = not isForever or loadstring_untainted ~= nil
    end
    return snippetsWork
end

-- Is this particular value one the client will not let us look at? The switches
-- above say what is hidden in general; this asks about the value in hand, which
-- is the only reliable question for an API whose secrecy follows no switch we
-- can see. UnitInRange on Forever is the case in point: it hands back secret
-- booleans in an empty field, out of combat, with nothing forced -- and merely
-- testing one for truth is the error.
local issecretvalue = issecretvalue
function WhoDoesWhat:IsSecret(value)
    return issecretvalue ~= nil and issecretvalue(value) == true
end

-- Has this paladin trained a blessing yet? `greater` asks about the Greater
-- version instead of the single-target one.
--
-- Inferred from their level rather than shared over the addon channel: the
-- level is on the roster for everyone in the group, and a paladin running no
-- addon at all is exactly the case this has to get right.
--
-- Anything unknown answers true -- no level data for this client, a paladin we
-- hold no unit for (someone out of the group, a fake raider), or a level the
-- client will not let us read. An unknown is not a "cannot", and refusing to
-- plan a blessing on a guess would be worse than planning one that fizzles.
-- Memoised: the plan asks this for every paladin against every blessing, and
-- UnitForPlayer walks the roster to answer. Levels only move on a ding or a
-- roster change, which is what clears it.
local levelCache = {}

function WhoDoesWhat:PaladinLevel(name)
    local cached = levelCache[name]
    if cached ~= nil then return cached or nil end
    local unit = name and self:UnitForPlayer(name)
    local level = unit and UnitLevel(unit)
    if self:IsSecret(level) or not level or level <= 0 then level = nil end
    levelCache[name] = level or false
    return level
end

local levelWatcher = CreateFrame("Frame")
levelWatcher:RegisterEvent("GROUP_ROSTER_UPDATE")
levelWatcher:RegisterEvent("UNIT_LEVEL")
levelWatcher:RegisterEvent("PLAYER_LEVEL_UP")
levelWatcher:SetScript("OnEvent", function()
    if next(levelCache) then levelCache = {} end
end)

function WhoDoesWhat:PaladinKnowsBuff(name, key, greater)
    local levels = self.ClientFeatures.paladinBuffLevels
    local needed = levels and levels[key]
        and (greater and levels[key].greater or levels[key].normal)
    if not needed then return true end
    local level = self:PaladinLevel(name)
    if not level then return true end
    return level >= needed
end

-- Should tooltips carry the spell and item ids (ItemTooltipExtensions.lua)?
-- On by default on Forever, where its data tables are still being filled in and
-- every unfamiliar consumable needs both ids looked up; off everywhere else,
-- where they are just noise on a tooltip. The setting is tri-state on purpose:
-- unset means "whatever suits this client", and the checkbox writes an explicit
-- true or false that then holds on either.
function WhoDoesWhat:ShowTooltipIds()
    local setting = self.db and self.db.profile.settings.tooltipIds
    if setting == nil then return isForever end
    return setting == true
end

local PALADIN_BUFF_TALENTS_TBC = {
    { key = "might",     tab = 3, tier = 1, column = 2 },
    { key = "wisdom",    tab = 1, tier = 4, column = 3 },
    { key = "kings",     tab = 2, tier = 3, column = 1 },
    { key = "sanctuary", tab = 2, tier = 5, column = 2 },
}

local PALADIN_BUFF_TALENTS_CLASSIC = {
    { key = "wisdom",    tab = 1, tier = 4, column = 3 },
    { key = "kings",     tab = 2, tier = 3, column = 1 },
    { key = "sanctuary", tab = 2, tier = 5, column = 2 },
    { key = "might",     tab = 3, tier = 1, column = 2 },
}

WhoDoesWhat.ClientFeatures = {
    isClassicEra = isClassicEra,
    isForever = isForever,
    -- Forever brings over Retail's in-combat addon restrictions: combat data
    -- reads come back hidden mid-fight, so views built on it step aside rather
    -- than show a pre-pull snapshot as if it were live.
    combatRestrictions = isForever,
    -- Characters have a first and a last name, which UnitName hands back in
    -- the realm slot: a player key reads "First-Last" rather than
    -- "Name-Realm" (Core.lua's ShortName).
    twoPartNames = isForever,
    -- False where the client blocks addons from taking the Main Tank mark off
    -- someone (ClearPartyAssignment, Forever): a stale mark there is pointed
    -- out for a person to remove (RaidMenuExtensions.lua).
    clearMainTank = not isForever,
    -- False where pets cannot take raid buffs (Forever: no blessing, shout,
    -- Mark or scroll lands on one), so no pet is planned, tracked or listed.
    petBuffs = not isForever,
    -- False where the Warrior Shout Bar and its Settings tab are switched off
    -- (Forever, for now: in-combat aura reads come back hidden).
    warriorShoutBar = not isForever,
    -- True where a rogue poison sits on a weapon beside a stone or oil, read
    -- per weapon from C_Item.GetWeaponEnchantInfo (Forever).
    separatePoisons = isForever,
    -- False where no talent affects a raid buff: nothing about buff talents is
    -- scanned, shared, weighed or shown on that client.
    buffTalents = buffTalents,
    misdirectAssignments = not isClassicEra,
    paladinBuffTalents = not buffTalents and {}
        or isClassicEra and PALADIN_BUFF_TALENTS_CLASSIC
        or PALADIN_BUFF_TALENTS_TBC,
    -- The level each blessing is trained at, by Data.lua's blessing key, so a
    -- paladin is never handed one they cannot cast yet. `greater` is the
    -- Greater (raid-wide) version. A missing entry means "no idea", which gates
    -- nothing -- the same rule the buff tracking uses for unknowns.
    --
    -- Forever only for now. Classic and TBC want the same treatment and their
    -- numbers are not in here yet; until they are, those clients gate on
    -- talents alone, exactly as they did before.
    paladinBuffLevels = isForever and {
        might = { normal = 4, greater = 52 },
        wisdom = { normal = 14, greater = 54 },
        kings = { normal = 20, greater = 60 },
    } or nil,
    -- Paladin blessing keys from Data.lua that this client does not have.
    -- Forever has no Salvation at all, and Blessing of Light was removed at
    -- launch (official development notes, 2026-11-02).
    removedPaladinBuffs = isForever and {
        sanctuary = true,
        salv = true,
        light = true,
    } or {},
    -- nil on Forever: Improved Healthstone is gone, so there are no ranks to
    -- scan, share or show.
    warlockHealthstone = not isForever and (isClassicEra and {
        nameKey = "HEALTHSTONE_MAJOR",
        lifeByTalentRank = { [0] = 1200, [1] = 1320, [2] = 1440 },
        -- Each Improved Healthstone rank conjures a distinct item.
        talentRankByItemId = { [9421] = 0, [19012] = 1, [19013] = 2 },
    } or {
        nameKey = "HEALTHSTONE_MASTER",
        lifeByTalentRank = { [0] = 2080, [1] = 2288, [2] = 2496 },
        talentRankByItemId = { [22103] = 0, [22104] = 1, [22105] = 2 },
    }) or nil,
    -- Forever removes Curse of Shadow and lets Elements cover all magic, as TBC does.
    warlockCurseSpellIds = isClassicEra and {
        reck = 11717,     -- Curse of Recklessness (Rank 4)
        elements = 11722, -- Curse of the Elements (Rank 3)
        shadow = not isForever and 17937 or nil, -- Curse of Shadow (Rank 2)
        tongues = 11719,  -- Curse of Tongues (Rank 2)
    } or {
        reck = 27226,     -- Curse of Recklessness (Rank 5)
        elements = 27228, -- Curse of the Elements (Rank 4)
        tongues = 11719,  -- Curse of Tongues (Rank 2; TBC adds no rank)
    },
    -- The Debuffs section's other boss debuffs, highest rank on this client.
    -- Demoralizing Roar shares Demoralizing Shout's slot (they don't stack).
    raidDebuffSpellIds = isClassicEra and {
        huntersMark = 14325, -- Hunter's Mark (Rank 4)
        scorpidSting = 14277, -- Scorpid Sting (Rank 4)
        demoShout = 11556,   -- Demoralizing Shout (Rank 5)
        demoRoar = 9898,     -- Demoralizing Roar (Rank 5)
        thunderClap = 11581, -- Thunder Clap (Rank 6)
        -- Forever keeps the debuff (now 40s; judging no longer eats the seal).
        judgementWisdom = 20355, -- Judgement of Wisdom (Rank 3)
    } or {
        huntersMark = 14325, -- Hunter's Mark (Rank 4; TBC adds no rank)
        scorpidSting = 3043, -- Scorpid Sting (TBC's single rank)
        demoShout = 25203,   -- Demoralizing Shout (Rank 7)
        demoRoar = 26998,    -- Demoralizing Roar (Rank 6)
        thunderClap = 25264, -- Thunder Clap (Rank 7)
        judgementWisdom = 27164, -- Judgement of Wisdom (Rank 4)
    },
    -- Forever only: Recklessness lost its attack power and shares Faerie
    -- Fire's -505 armor, so the two don't stack and either class fills the
    -- one armor-debuff slot. Era and TBC keep them as separate debuffs.
    faerieFireSpellId = isForever and 9907 or nil, -- Faerie Fire (Rank 4)

    -- Shaman totems for the Totems section, highest rank on this client, by
    -- Data.lua's totem key. A missing key is a totem this client doesn't have:
    -- Wrath of Air and Totem of Wrath are TBC's, and Forever removed Tranquil
    -- Air (its development notes, October 2026).
    shamanTotemSpellIds = isClassicEra and {
        strengthOfEarth = 25361, -- Rank 5
        stoneskin = 10408,       -- Rank 6
        tremor = 8143,
        searing = 10438,         -- Rank 6
        flametongue = 16387,     -- Rank 4
        frostResistance = 10479, -- Rank 3
        magma = 10587,           -- Rank 4
        manaSpring = 10497,      -- Rank 4
        healingStream = 10463,   -- Rank 5
        fireResistance = 10538,  -- Rank 3
        poisonCleansing = 8166,
        diseaseCleansing = 8170,
        windfury = 10614,        -- Rank 3
        graceOfAir = 25359,      -- Rank 3
        tranquilAir = not isForever and 25908 or nil,
        natureResistance = 10601, -- Rank 3
        grounding = 8177,
        windwall = 15112,        -- Rank 3
    } or {
        strengthOfEarth = 25528, -- Rank 6
        stoneskin = 25509,       -- Rank 8
        tremor = 8143,
        totemOfWrath = 30706,
        searing = 25533,         -- Rank 7
        flametongue = 25557,     -- Rank 5
        frostResistance = 25560, -- Rank 4
        magma = 25552,           -- Rank 5
        manaSpring = 25570,      -- Rank 5
        healingStream = 25567,   -- Rank 6
        fireResistance = 25563,  -- Rank 4
        poisonCleansing = 8166,
        diseaseCleansing = 8170,
        windfury = 25587,        -- Rank 5
        graceOfAir = 25359,      -- Rank 3 (TBC adds no rank)
        wrathOfAir = 3738,
        tranquilAir = 25908,
        natureResistance = 25574, -- Rank 4
        grounding = 8177,
        windwall = 25577,        -- Rank 4
    },
    -- Forever made the buff totems reach every raid member within 30 yards of
    -- the totem, not just the shaman's party: Windfury, Flametongue, Strength
    -- of Earth, Grace of Air and the three resistance totems (development
    -- notes, October 15 2026). The rest (Mana Spring, Healing Stream,
    -- Stoneskin, Tremor...) still reach the party only. Elsewhere every totem
    -- is party-only. Totem keys from Data.lua.
    raidWideTotems = isForever and {
        windfury = true, flametongue = true, strengthOfEarth = true, graceOfAir = true,
        fireResistance = true, frostResistance = true, natureResistance = true,
    } or {},

    -- Highest Greater Blessing ranks available in Classic Era.
    paladinBuffSpellIds = isClassicEra and {
        might = 25916,
        light = 25890,
        wisdom = 25918,
        sanctuary = 25899,
    } or {},
    -- Highest single-target Blessing ranks available in Classic Era.
    paladinNormalBuffSpellIds = isClassicEra and {
        might = 25291,
        light = 19979,
        wisdom = 25290,
        sanctuary = 20914,
    } or {},

    -- Stable CC keys from Data.lua that this client does not have.
    excludedCCSpells = isClassicEra and {
        cyclone = true,
    } or {},

    -- Use the highest rank known to this client for icons and tooltips.
    ccSpellIds = isClassicEra and {
        roots = 9853,   -- Entangling Roots (Rank 6)
        wyvern = 24133, -- Wyvern Sting (Rank 3)
    } or {},
}
