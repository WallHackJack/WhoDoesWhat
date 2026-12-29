local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local L = select(2, ...).L
local Locale = select(2, ...).Locale
local features = WhoDoesWhat.ClientFeatures

WhoDoesWhat.DisconnectedGridRowColors = {
    { r = 0.48, g = 0.48, b = 0.48, a = 0.16 },
    { r = 0.30, g = 0.30, b = 0.30, a = 0.14 },
}

-- Define the structured TBC classes, their roles, and colors
-- Add this directly to your Roles.lua or where WhoDoesWhat.Classes is declared
WhoDoesWhat.Classes = {
    {
        name = "Warrior", labelKey = "CLASS_WARRIOR", pluralKey = "CLASS_WARRIOR_PLURAL",
        labelClass = "WARRIOR",
        classIcon = 135328, -- FileDataID for class_warrior
        colorHex = "C69B6D",
        colorRGB = { r = 0.78, g = 0.61, b = 0.43 },
        gridRowColors = {
            { r = 0.78, g = 0.61, b = 0.43, a = 0.12 },
            { r = 0.78, g = 0.61, b = 0.43, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_FURY", icon = 132347, id = "warrior_fury", wowRole = "dps" },
            { nameKey = "ROLE_ARMS", icon = 132355, id = "warrior_arms", wowRole = "dps" },  -- Ability_Warrior_SavageBlow (Mortal Strike)
            { nameKey = "ROLE_TANK", icon = 132341, id = "warrior_prot", wowRole = "tank" }
        },
        categories = {
            { nameKey = "ROLE_DPS",  icon = 135328, id = "cat_warrior_dps",  allSubRoles = { "warrior_fury", "warrior_arms" } }, -- class icon
            { nameKey = "ROLE_TANK", icon = 132341, id = "cat_warrior_tank", allSubRoles = { "warrior_prot" } }
        }
    },
    {
        name = "Paladin", labelKey = "CLASS_PALADIN", pluralKey = "CLASS_PALADIN_PLURAL",
        labelClass = "PALADIN",
        classIcon = 626003, -- FileDataID for ClassIcon_Paladin
        colorHex = "F48CBA",
        colorRGB = { r = 0.96, g = 0.55, b = 0.73 },
        gridRowColors = {
            { r = 0.96, g = 0.55, b = 0.73, a = 0.12 },
            { r = 0.96, g = 0.55, b = 0.73, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_TANK", icon = 135893, id = "paladin_prot", wowRole = "tank" },
            { nameKey = "ROLE_HOLY", icon = 135907, id = "paladin_holy", wowRole = "healer" },
            { nameKey = "ROLE_RETRIBUTION", icon = 135873, id = "paladin_ret", wowRole = "dps" }
        }
    },
    {
        name = "Hunter", labelKey = "CLASS_HUNTER", pluralKey = "CLASS_HUNTER_PLURAL",
        labelClass = "HUNTER",
        classIcon = 626000, -- FileDataID for ClassIcon_Hunter
        colorHex = "AAD372",
        colorRGB = { r = 0.67, g = 0.83, b = 0.45 },
        gridRowColors = {
            { r = 0.67, g = 0.83, b = 0.45, a = 0.12 },
            { r = 0.67, g = 0.83, b = 0.45, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_BEAST_MASTERY", icon = 132164, id = "hunter_bm", wowRole = "dps" },
            { nameKey = "ROLE_SURVIVAL", icon = 132215, id = "hunter_surv", wowRole = "dps" },
            { nameKey = "ROLE_MARKSMANSHIP", icon = 132222, id = "hunter_mm", wowRole = "dps" } -- Ability_Marksmanship
        },
        categories = {
            { nameKey = "ROLE_DPS",  icon = 626000, id = "cat_hunter_dps",  allSubRoles = { "hunter_bm", "hunter_surv", "hunter_mm" } } -- class icon
        }
    },
    {
        name = "Rogue", labelKey = "CLASS_ROGUE", pluralKey = "CLASS_ROGUE_PLURAL",
        labelClass = "ROGUE",
        classIcon = 626005, -- FileDataID for ClassIcon_Rogue
        colorHex = "FFF468",
        colorRGB = { r = 1.00, g = 0.96, b = 0.41 },
        gridRowColors = {
            { r = 1.00, g = 0.96, b = 0.41, a = 0.12 },
            { r = 1.00, g = 0.96, b = 0.41, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_COMBAT", icon = 132306, id = "rogue_combat", wowRole = "dps" },          -- Ability_Rogue_SliceDice
            { nameKey = "ROLE_ASSASSINATION", icon = 132292, id = "rogue_assassin", wowRole = "dps" }, -- Ability_Rogue_Eviscerate
            { nameKey = "ROLE_SUBTLETY", icon = 132320, id = "rogue_sub", wowRole = "dps" }            -- Ability_Stealth
        },
        categories = {
            { nameKey = "ROLE_DPS", icon = 626005, id = "cat_rogue_dps", allSubRoles = { "rogue_combat", "rogue_assassin", "rogue_sub" } } -- class icon
        }
    },
    {
        name = "Priest", labelKey = "CLASS_PRIEST", pluralKey = "CLASS_PRIEST_PLURAL",
        labelClass = "PRIEST",
        classIcon = 626004, -- FileDataID for ClassIcon_Priest
        colorHex = "FFFFFF",
        colorRGB = { r = 1.00, g = 1.00, b = 1.00 },
        gridRowColors = {
            { r = 1.00, g = 1.00, b = 1.00, a = 0.12 },
            { r = 1.00, g = 1.00, b = 1.00, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_DISCIPLINE", icon = 135987, id = "priest_disc", wowRole = "healer" }, -- Spell_Holy_WordFortitude
            { nameKey = "ROLE_HOLY", icon = 135920, id = "priest_holy", wowRole = "healer" },       -- Spell_Holy_HolyBolt
            { nameKey = "ROLE_SHADOW", icon = 136207, id = "priest_shadow", wowRole = "dps" }    -- Spell_Shadow_ShadowWordPain
        }
    },
    {
        name = "Shaman", labelKey = "CLASS_SHAMAN", pluralKey = "CLASS_SHAMAN_PLURAL",
        labelClass = "SHAMAN",
        classIcon = 626006, -- FileDataID for ClassIcon_Shaman
        colorHex = "0070DD",
        colorRGB = { r = 0.00, g = 0.44, b = 0.87 },
        gridRowColors = {
            { r = 0.00, g = 0.44, b = 0.87, a = 0.12 },
            { r = 0.00, g = 0.44, b = 0.87, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_ELEMENTAL", icon = 136048, id = "shaman_ele", wowRole = "dps" },    -- Spell_Nature_Lightning
            { nameKey = "ROLE_ENHANCEMENT", icon = 132314, id = "shaman_enh", wowRole = "dps" },  -- Ability_Shaman_Stormstrike
            { nameKey = "ROLE_RESTORATION", icon = 136043, id = "shaman_resto", wowRole = "healer" } -- Spell_Nature_HealingWaveGreater
        }
    },
    {
        name = "Mage", labelKey = "CLASS_MAGE", pluralKey = "CLASS_MAGE_PLURAL",
        labelClass = "MAGE",
        classIcon = 626001, -- FileDataID for ClassIcon_Mage
        colorHex = "3FC7EB",
        colorRGB = { r = 0.25, g = 0.78, b = 0.92 },
        gridRowColors = {
            { r = 0.25, g = 0.78, b = 0.92, a = 0.12 },
            { r = 0.25, g = 0.78, b = 0.92, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_ARCANE", icon = 135932, id = "mage_arcane", wowRole = "dps" }, -- Spell_Holy_MagicalSentry
            { nameKey = "ROLE_FIRE", icon = 135810, id = "mage_fire", wowRole = "dps" },     -- Spell_Fire_FireBolt02
            { nameKey = "ROLE_FROST", icon = 135846, id = "mage_frost", wowRole = "dps" }    -- Spell_Frost_FrostBolt02
        },
        categories = {
            { nameKey = "ROLE_DPS", icon = 626001, id = "cat_mage_dps", allSubRoles = { "mage_arcane", "mage_fire", "mage_frost" } } -- class icon
        }
    },
    {
        name = "Warlock", labelKey = "CLASS_WARLOCK", pluralKey = "CLASS_WARLOCK_PLURAL",
        labelClass = "WARLOCK",
        classIcon = 626007, -- FileDataID for ClassIcon_Warlock
        colorHex = "8788EE",
        colorRGB = { r = 0.53, g = 0.53, b = 0.93 },
        gridRowColors = {
            { r = 0.53, g = 0.53, b = 0.93, a = 0.12 },
            { r = 0.53, g = 0.53, b = 0.93, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_AFFLICTION", icon = 136145, id = "warlock_affl", wowRole = "dps" },   -- Spell_Shadow_DeathCoil
            { nameKey = "ROLE_DEMONOLOGY", icon = 136172, id = "warlock_demo", wowRole = "dps" },    -- Spell_Shadow_Metamorphosis
            { nameKey = "ROLE_DESTRUCTION", icon = 136186, id = "warlock_destro", wowRole = "dps" }, -- Spell_Shadow_RainOfFire
            { nameKey = "ROLE_WARLOCK_TANK", icon = 135817, id = "warlock_firetank", wowRole = "tank" } -- Spell_Fire_Immolation
        },
        categories = {
            { nameKey = "ROLE_DPS",  icon = 626007, id = "cat_warlock_dps",  allSubRoles = { "warlock_affl", "warlock_demo", "warlock_destro" } }, -- class icon
            { nameKey = "ROLE_TANK", icon = 135817, id = "cat_warlock_tank", allSubRoles = { "warlock_firetank" } }
        }
    },
    {
        name = "Druid", labelKey = "CLASS_DRUID", pluralKey = "CLASS_DRUID_PLURAL",
        labelClass = "DRUID",
        classIcon = 625999, -- FileDataID for ClassIcon_Druid
        colorHex = "FF7C0A",
        colorRGB = { r = 1.00, g = 0.49, b = 0.04 },
        gridRowColors = {
            { r = 1.00, g = 0.49, b = 0.04, a = 0.12 },
            { r = 1.00, g = 0.49, b = 0.04, a = 0.06 },
        },
        roles = {
            { nameKey = "ROLE_FERAL_DPS", icon = 132115, id = "druid_feral_dps", wowRole = "dps" },  -- Ability_Druid_CatForm
            { nameKey = "ROLE_FERAL_TANK", icon = 132276, id = "druid_feral_tank", wowRole = "tank" }, -- Ability_Racial_BearForm
            { nameKey = "ROLE_BALANCE", icon = 136096, id = "druid_balance", wowRole = "dps" },       -- Spell_Nature_StarFall
            { nameKey = "ROLE_RESTORATION", icon = 136041, id = "druid_resto", wowRole = "healer" },     -- Spell_Nature_HealingTouch
            { nameKey = "ROLE_DREAMSTATE", icon = 132123, id = "druid_dreamstate", wowRole = "healer" }  -- Ability_Druid_Dreamstate
        }
    }
}

-- Additional tank roles live in the normal class metadata so every role
-- picker and lookup sees the same definitions. Only the three raid-encounter
-- roles are TBC-specific; the paladin tank split is shared.
for _, classInfo in ipairs(WhoDoesWhat.Classes) do
    -- A hunter who stands in melee. Spec-wise it is the three specs (same
    -- blessing order); what it says is where they stand, which is the one
    -- thing the raid can't read off a talent tree -- and what puts them inside
    -- a Battle Shout (BattleShoutWantedByRole below). It wears Raptor Strike's
    -- icon to say so. Not on Forever, where the talent tree does say it:
    -- Survival is the melee spec there, and takes the shout itself.
    if classInfo.name == "Hunter" and not features.isForever then
        table.insert(classInfo.roles,
            { nameKey = "ROLE_MELEE_HUNTER", icon = "Interface\\Icons\\Ability_MeleeDamage", id = "hunter_melee", wowRole = "dps" })
        table.insert(classInfo.categories[1].allSubRoles, "hunter_melee")
    end
    -- Forever's damage builds inside the Holy and Discipline trees. Talent
    -- detection reads a Shockadin from Holy Shock on a Retribution-led
    -- paladin (TalentScanning.lua); the rest are set by hand.
    if features.isForever and classInfo.name == "Paladin" then
        table.insert(classInfo.roles,
            { nameKey = "ROLE_SHOCKADIN", icon = "Interface\\Icons\\Spell_Holy_SearingLight", id = "paladin_shockadin", wowRole = "dps" })
    elseif features.isForever and classInfo.name == "Priest" then
        table.insert(classInfo.roles,
            { nameKey = "ROLE_SMITE", icon = "Interface\\Icons\\Spell_Holy_HolySmite", id = "priest_smite", wowRole = "dps" })
    end
    if classInfo.name == "Paladin" then
        classInfo.roles[1].nameKey = "ROLE_MAIN_TANK"
        table.insert(classInfo.roles, 2,
            { nameKey = "ROLE_THREAT_TANK", icon = 135911, id = "paladin_prot_trash", wowRole = "tank" })  -- Spell_Holy_GreaterBlessingofSanctuary
    elseif not features.isClassicEra then
        if classInfo.name == "Hunter" then
            table.insert(classInfo.roles,
                { nameKey = "ROLE_HUNTER_TANK", icon = 132164, id = "hunter_tank", wowRole = "tank" })
        elseif classInfo.name == "Mage" then
            table.insert(classInfo.roles,
                { nameKey = "ROLE_MAGE_TANK", icon = 135846, id = "mage_tank", wowRole = "tank" })
        elseif classInfo.name == "Druid" then
            table.insert(classInfo.roles, 4,
                { nameKey = "ROLE_BOOMKIN_TANK", icon = 136096, id = "druid_balance_tank", wowRole = "tank" })
        end
    end
end

-- Paladin Raid Buffs Metadata. spellId defaults to the TBC max-rank Greater
-- Blessing and is overridden below for clients with different ranks.
WhoDoesWhat.PaladinBuffs = {
    salv = {
        icon = "Interface\\Icons\\Spell_Holy_GreaterBlessingofSalvation",
        iconId = 135910,
        name_shortKey = "BLESSING_SALVATION_SHORT",
        name_longKey = "BLESSING_SALVATION",
        normalNameKey = "BLESSING_SALVATION_FULL",
        greaterNameKey = "BLESSING_SALVATION_GREATER",
        spellId = 25895, -- Greater Blessing of Salvation
        normalSpellId = 1038 -- Blessing of Salvation
    },
    kings = {
        icon = "Interface\\Icons\\Spell_Magic_GreaterBlessingofKings",
        iconId = 135993,
        name_shortKey = "BLESSING_KINGS_SHORT",
        name_longKey = "BLESSING_KINGS",
        normalNameKey = "BLESSING_KINGS_FULL",
        greaterNameKey = "BLESSING_KINGS_GREATER",
        spellId = 25898, -- Greater Blessing of Kings
        normalSpellId = 20217 -- Blessing of Kings
    },
    might = {
        icon = 135908, -- Spell_Holy_GreaterBlessingofKings (Greater Might in this client)
        iconId = 135908,
        name_shortKey = "BLESSING_MIGHT_SHORT",
        name_longKey = "BLESSING_MIGHT",
        normalNameKey = "BLESSING_MIGHT_FULL",
        greaterNameKey = "BLESSING_MIGHT_GREATER",
        spellId = 27141, -- Greater Blessing of Might (Rank 3)
        normalSpellId = 27140 -- Blessing of Might (Rank 7)
    },
    light = {
        icon = "Interface\\Icons\\Spell_Holy_PrayerOfHealing02",
        iconId = 135943,
        name_shortKey = "BLESSING_LIGHT_SHORT",
        name_longKey = "BLESSING_LIGHT",
        normalNameKey = "BLESSING_LIGHT_FULL",
        greaterNameKey = "BLESSING_LIGHT_GREATER",
        spellId = 27145, -- Greater Blessing of Light (Rank 2)
        normalSpellId = 27144 -- Blessing of Light (Rank 4)
    },
    wisdom = {
        icon = 135912, -- Spell_Holy_GreaterBlessingofWisdom
        iconId = 135912,
        name_shortKey = "BLESSING_WISDOM_SHORT",
        name_longKey = "BLESSING_WISDOM",
        normalNameKey = "BLESSING_WISDOM_FULL",
        greaterNameKey = "BLESSING_WISDOM_GREATER",
        spellId = 27143, -- Greater Blessing of Wisdom (Rank 3)
        normalSpellId = 27142 -- Blessing of Wisdom (Rank 6)
    },
    sanctuary = {
        icon = "Interface\\Icons\\Spell_Holy_GreaterBlessingofSanctuary",
        iconId = 135911,
        name_shortKey = "BLESSING_SANCTUARY_SHORT",
        name_longKey = "BLESSING_SANCTUARY",
        normalNameKey = "BLESSING_SANCTUARY_FULL",
        greaterNameKey = "BLESSING_SANCTUARY_GREATER",
        spellId = 27169, -- Greater Blessing of Sanctuary (Rank 2)
        normalSpellId = 27168 -- Blessing of Sanctuary (Rank 5)
    }
}

for key, spellId in pairs(features.paladinBuffSpellIds) do
    WhoDoesWhat.PaladinBuffs[key].spellId = spellId
end
for key, spellId in pairs(features.paladinNormalBuffSpellIds) do
    WhoDoesWhat.PaladinBuffs[key].normalSpellId = spellId
end
for _, buff in pairs(WhoDoesWhat.PaladinBuffs) do
    buff.normalIcon = GetSpellTexture(buff.normalSpellId) or buff.icon
    -- The full names, "Blessing of Might" and "Greater Blessing of Might", are
    -- the spells' own (ClientText in the client's language).
    buff.normalNameSpell = buff.normalSpellId
    buff.greaterNameSpell = buff.spellId
end

-- The paladin's two self-buffs the Buffing Bar can drive: the aura they're
-- running and, while tanking, Righteous Fury. Display order is the order the
-- aura swapper's picker lays them out in, within each row.
--
-- Ids are the BASE rank of each spell, on purpose. Casts go out as rank-less
-- names so the client picks the highest rank known, and a base rank is the one
-- id that never changes between Classic Era and TBC; only the localized name
-- and icon are read off it. Concentration (Holy) and Sanctity (Retribution)
-- are talent-granted and Crusader Aura is TBC-only at level 62, so the view
-- filters this list down to what the paladin actually knows.
WhoDoesWhat.PaladinAuras = {
    { key = "devotion",      spellId = 465,   name_shortKey = "AURA_DEVOTION_SHORT" },
    { key = "retribution",   spellId = 7294,  name_shortKey = "AURA_RETRIBUTION_SHORT" },
    { key = "concentration", spellId = 19746, name_shortKey = "AURA_CONCENTRATION_SHORT" },
    -- `resist` splits the situational school auras onto their own row in the
    -- buffing bar's aura picker.
    { key = "fireResist",    spellId = 19891, name_shortKey = "AURA_FIRE_SHORT", resist = true },
    { key = "frostResist",   spellId = 19888, name_shortKey = "AURA_FROST_SHORT", resist = true },
    { key = "shadowResist",  spellId = 19876, name_shortKey = "AURA_SHADOW_SHORT", resist = true },
    -- `talent` marks an aura a TALENT grants outright, so a paladin who didn't
    -- spec for it can't cast it -- and the client's spell database knows its
    -- name either way, so the buffing bar has to ask the talent tree instead of
    -- a name lookup. Sanctity Aura is the only one: Concentration Aura is
    -- trained, and its talent only improves it.
    { key = "sanctity",      spellId = 20218, name_shortKey = "AURA_SANCTITY_SHORT", talent = true },
}
if not features.isClassicEra then
    -- Crusader Aura arrived with TBC (level 62, mounted speed).
    table.insert(WhoDoesWhat.PaladinAuras,
        { key = "crusader", spellId = 32223, name_shortKey = "AURA_CRUSADER_SHORT" })
end
-- Resolve names and icons off the ids, dropping anything this client's spell
-- database doesn't know rather than carrying a nameless entry into the bar.
local knownAuras = {}
for _, aura in ipairs(WhoDoesWhat.PaladinAuras) do
    aura.name = GetSpellInfo(aura.spellId)
    aura.icon = GetSpellTexture(aura.spellId)
    if aura.name then knownAuras[#knownAuras + 1] = aura end
end
WhoDoesWhat.PaladinAuras = knownAuras

-- Hunter aspects for the Buff Checklist's aspect swapper, base-rank ids for
-- the same reason as the auras above; names and icons resolved at load, and
-- the view keeps only the ones in your spellbook.
WhoDoesWhat.HunterAspects = {
    { key = "hawk",    spellId = 13165 },
    { key = "monkey",  spellId = 13163 },
    { key = "cheetah", spellId = 5118 },
    { key = "pack",    spellId = 13159 },
    { key = "wild",    spellId = 20043 },
    { key = "beast",   spellId = 13161 },
}
if not features.isClassicEra then
    -- Aspect of the Viper arrived with TBC.
    table.insert(WhoDoesWhat.HunterAspects, { key = "viper", spellId = 34074 })
end
local knownAspects = {}
for _, aspect in ipairs(WhoDoesWhat.HunterAspects) do
    aspect.name = GetSpellInfo(aspect.spellId)
    aspect.icon = GetSpellTexture(aspect.spellId)
    if aspect.name then knownAspects[#knownAspects + 1] = aspect end
end
WhoDoesWhat.HunterAspects = knownAspects

-- Mage and warlock armors for the Buff Checklist's armor swapper: one runs at
-- a time. Base-rank ids like the aspects; `replaces` names an option a later
-- spell supersedes (Ice Armor is Frost Armor from level 30 on, Demon Armor is
-- Demon Skin), so the swapper doesn't offer both once you know the newer one.
WhoDoesWhat.MageArmors = {
    { key = "frost",  spellId = 168 },                      -- Frost Armor
    { key = "ice",    spellId = 7302, replaces = "frost" }, -- Ice Armor
    { key = "mage",   spellId = 6117 },                     -- Mage Armor
    { key = "molten", spellId = 30482 },                    -- Molten Armor (TBC)
}
WhoDoesWhat.WarlockArmors = {
    { key = "demonSkin",  spellId = 687 },                           -- Demon Skin
    { key = "demonArmor", spellId = 706, replaces = "demonSkin" },   -- Demon Armor
    { key = "fel",        spellId = 28176 },                         -- Fel Armor (TBC)
}
-- A warlock's demons for the Buff Checklist's demon swapper: the summon spell,
-- and the creature id the summoned pet's GUID carries, which is how the
-- checklist tells which one is out whatever the client's language.
WhoDoesWhat.WarlockDemons = {
    { key = "imp",        spellId = 688,   npcId = 416 },   -- Summon Imp
    { key = "voidwalker", spellId = 697,   npcId = 1860 },  -- Summon Voidwalker
    { key = "succubus",   spellId = 712,   npcId = 1863 },  -- Summon Succubus
    { key = "incubus",    spellId = 713,   npcId = 185317 }, -- Summon Incubus (Forever)
    { key = "felhunter",  spellId = 691,   npcId = 417 },   -- Summon Felhunter
    { key = "felguard",   spellId = 30146, npcId = 17252 }, -- Summon Felguard (TBC)
}
-- Demonic Sacrifice, for the checklist's demon slot: a warlock who sacrificed
-- the demon their spec wants is not missing a pet.
--   auras  the buff each demon leaves on you, by spell id -> WarlockDemons key
--          (an incubus leaves the succubus's)
--   right  per role, the demons guides sacrifice, the usual one first. Any
--          other is flagged. A role not listed (the tank, or none set) takes
--          any sacrifice.
--   either the usual one depends on the build (imp Shadow, succubus Fire), so
--          the tooltip names both where `right` lists both.
--   pact   the talent that keeps the buff with a second demon out, so its
--          owner should still have one.
-- Forever swapped the effects round. Imp (now Shadow) and succubus (now Fire)
-- kept their buff ids; voidwalker (now mana) and felhunter (now health) traded
-- theirs, per the client's own Demonic Sacrifice text. Its `right` list is
-- from Wowhead's Forever guides, 2026-12: Affliction sacrifices the imp;
-- Demonology the succubus (Fire build) or the imp (Shadow build, which Icy
-- Veins prefers); Destruction
-- the succubus, though theforeverguides.com says the imp, so both pass there.
-- Elsewhere the succubus is Shadow and the imp Fire, and the damage demons pass
-- for every damage spec.
WhoDoesWhat.DemonicSacrifice = {
    spellId = 18788,
    auras = {
        [18789] = "imp",
        [18790] = features.isForever and "felhunter" or "voidwalker", -- health
        [18791] = "succubus",
        [18792] = features.isForever and "voidwalker" or "felhunter", -- mana
        [35701] = "felguard", -- TBC
    },
    right = features.isForever and {
        warlock_affl = { "imp" },
        warlock_demo = { "succubus", "imp" },
        warlock_destro = { "succubus", "imp" },
    } or {
        warlock_affl = { "succubus", "imp", "felguard" },
        warlock_demo = { "succubus", "imp", "felguard" },
        warlock_destro = { "succubus", "imp", "felguard" },
    },
    either = features.isForever,
    pact = features.isForever and { key = "demonicPact", talent = true,
        spell = { name = GetSpellInfo(425464) or "Demonic Pact" } } or nil,
}
-- Gathering trackers for the Buff Checklist's tracking swapper, any class:
-- one runs at a time, and shows as a buff while it does.
WhoDoesWhat.TrackingSpells = {
    { key = "herbs",    spellId = 2383 },  -- Find Herbs
    { key = "minerals", spellId = 2580 },  -- Find Minerals
    { key = "fish",     spellId = 43308 }, -- Find Fish
}
-- Names and icons off the ids, dropping any spell this client doesn't have.
for _, listKey in ipairs({ "MageArmors", "WarlockArmors", "WarlockDemons", "TrackingSpells" }) do
    local known = {}
    for _, armor in ipairs(WhoDoesWhat[listKey]) do
        armor.name = GetSpellInfo(armor.spellId)
        armor.icon = GetSpellTexture(armor.spellId)
        if armor.name then known[#known + 1] = armor end
    end
    WhoDoesWhat[listKey] = known
end

-- A shaman's weapon imbues, offered in the Buff Checklist's weapon pickers
-- beside the oils and stones. Base-rank ids, cast rank-less by name like the
-- auras above; the view keeps only the ones in your spellbook.
--
-- `enchantIDs` are what GetWeaponEnchantInfo reports on the weapon, every
-- rank, so the checklist can tell which imbue actually landed (a second cast
-- goes to the off hand whatever you meant). Out of order in places; that's
-- how the game numbers them. TBC's, from Wowhead and checked in game.
WhoDoesWhat.ShamanImbues = {
    { key = "windfury", spellId = 8232, enchantIDs = {
        283,  -- Rank 1
        284,  -- Rank 2
        525,  -- Rank 3
        1669, -- Rank 4
        2636, -- Rank 5
    } },
    { key = "flametongue", spellId = 8024, enchantIDs = {
        5,    -- Rank 1
        4,    -- Rank 2
        3,    -- Rank 3
        523,  -- Rank 4
        1665, -- Rank 5
        1666, -- Rank 6
        2634, -- Rank 7
    } },
    { key = "frostbrand", spellId = 8033, enchantIDs = {
        2,    -- Rank 1
        12,   -- Rank 2
        524,  -- Rank 3
        1667, -- Rank 4
        1668, -- Rank 5
        2635, -- Rank 6
    } },
    { key = "rockbiter", spellId = 8017, enchantIDs = {
        3023, -- Rank 1
        3026, -- Rank 2
        3028, -- Rank 3
        3031, -- Rank 4
        3034, -- Rank 5
        3037, -- Rank 6
        3040, -- Rank 7
        3043, -- Rank 8
        3020, -- Rank 9
        -- Forever's, ranks 1 to 7 (the other imbues kept their ids)
        29, 6, 1, 503, 1663, 683, 1664,
    } },
}
local knownImbues = {}
for _, imbue in ipairs(WhoDoesWhat.ShamanImbues) do
    imbue.name = GetSpellInfo(imbue.spellId)
    imbue.icon = GetSpellTexture(imbue.spellId)
    if imbue.name then knownImbues[#knownImbues + 1] = imbue end
end
WhoDoesWhat.ShamanImbues = knownImbues

-- Omen of Clarity: a druid self-buff the talent of the same name grants
-- (Restoration, tier 3, column 3), so the checklist asks the talent tree.
WhoDoesWhat.OmenOfClarity = {
    spellId = 16864,
    name = GetSpellInfo(16864) or "Omen of Clarity",
    icon = GetSpellTexture(16864),
}

-- Inner Fire: every priest's own armor buff, gone on death or used up.
WhoDoesWhat.InnerFire = {
    spellId = 588,
    name = GetSpellInfo(588) or "Inner Fire",
    icon = GetSpellTexture(588),
}

-- A mage's mana gems, lowest first: the conjure spell and the gem it makes,
-- for the Buff Checklist's gem swapper. `name` is the conjure spell's (what the
-- menu casts); `icon` is the gem's, since the menu and grid show gems.
WhoDoesWhat.ManaGems = {
    { key = "agate",   spellId = 759,   itemId = 5514 },  -- Conjure Mana Agate
    { key = "jade",    spellId = 3552,  itemId = 5513 },  -- Conjure Mana Jade
    { key = "citrine", spellId = 10053, itemId = 8007 },  -- Conjure Mana Citrine
    { key = "ruby",    spellId = 10054, itemId = 8008 },  -- Conjure Mana Ruby
    { key = "emerald", spellId = 27101, itemId = 22044 }, -- Conjure Mana Emerald (TBC)
}
do
    local GetIcon = GetItemIcon or C_Item.GetItemIconByID
    local known = {}
    for _, gem in ipairs(WhoDoesWhat.ManaGems) do
        gem.name = GetSpellInfo(gem.spellId)
        gem.icon = GetIcon(gem.itemId) or GetSpellTexture(gem.spellId)
        if gem.name then known[#known + 1] = gem end
    end
    WhoDoesWhat.ManaGems = known
end

-- Shadowform: a Shadow talent, and lost on death like Inner Fire.
WhoDoesWhat.Shadowform = {
    spellId = 15473,
    name = GetSpellInfo(15473) or "Shadowform",
    icon = GetSpellTexture(15473),
}

-- Trueshot Aura: a Marksmanship talent (tier 7 column 2; row 4 column 2 on
-- Forever), so like Omen of Clarity the checklist asks the talent tree whether
-- this hunter has it -- by name, so neither position is relied on.
WhoDoesWhat.TrueshotAura = {
    spellId = 19506,
    name = GetSpellInfo(19506) or "Trueshot Aura",
    icon = GetSpellTexture(19506),
}

-- Righteous Fury: a 30 minute self-buff (not a toggle on these clients), so it
-- can quietly lapse mid-raid on a tanking paladin.
WhoDoesWhat.RighteousFury = {
    spellId = 25780,
    name = GetSpellInfo(25780) or "Righteous Fury",
    icon = GetSpellTexture(25780),
}

-- The warrior shouts the Shout Bar watches (Views/WarriorShoutBarView.lua),
-- in display order.
--
-- Ids are the BASE rank of each shout, like the paladin auras above: a base
-- rank is the one id that never changes between Classic Era and TBC, and only
-- the localized name and icon are read off it. Commanding Shout arrived with
-- TBC, so Classic Era carries one shout and the bar shows one icon.
--
-- `everyone` is who the shout is FOR. Battle Shout is attack power, so it
-- goes to the roles that want it (WantsBattleShout below); Commanding Shout
-- is health, which nobody in the group turns down.
WhoDoesWhat.WarriorShouts = {
    { key = "battleShout", spellId = 6673, name_shortKey = "SHOUT_BATTLE_SHORT" },
}
if not features.isClassicEra then
    table.insert(WhoDoesWhat.WarriorShouts,
        { key = "commandingShout", spellId = 469, name_shortKey = "SHOUT_COMMANDING_SHORT",
          everyone = true })
end
-- Resolve names and icons off the ids, dropping anything this client's spell
-- database doesn't know rather than carrying a nameless shout into the bar.
local knownShouts = {}
for _, shout in ipairs(WhoDoesWhat.WarriorShouts) do
    shout.name = GetSpellInfo(shout.spellId)
    shout.icon = GetSpellTexture(shout.spellId)
    if shout.name then knownShouts[#knownShouts + 1] = shout end
end
WhoDoesWhat.WarriorShouts = knownShouts

-- Temporary weapon enchant items the Buff Checklist's weapon picker offers,
-- by item id. Curated rather than detected: the item database files oils,
-- stones and poisons under different classes, and the obvious generic bucket
-- (Item Enhancement) also holds permanent armor kits. Only ids found in your
-- bags are ever listed, so one this client doesn't have is simply never seen.
--
-- Each is { item id, enchant id, edge }: the enchant id is what
-- GetWeaponEnchantInfo reports once it is on the weapon, so the checklist can
-- say which one is running. From each item's use-spell on Wowhead (TBC).
-- `edge` is "sharp" or "blunt" for a stone that only takes on that kind of
-- weapon (its tooltip says so); nil takes on any. Elemental and Consecrated
-- Sharpening Stones say "melee weapon" / "target weapon", so they stay nil.
WhoDoesWhat.WeaponEnchantItems = {
    -- Wizard oils
    { 20744, 2623 }, -- Minor Wizard Oil
    { 20746, 2626 }, -- Lesser Wizard Oil
    { 20750, 2627 }, -- Wizard Oil
    { 20749, 2628 }, -- Brilliant Wizard Oil
    { 22522, 2678 }, -- Superior Wizard Oil
    { 23123, 2685 }, -- Blessed Wizard Oil
    -- Mana oils
    { 20745, 2624 }, -- Minor Mana Oil
    { 20747, 2625 }, -- Lesser Mana Oil
    { 20748, 2629 }, -- Brilliant Mana Oil
    { 22521, 2677 }, -- Superior Mana Oil
    -- Proc oils
    { 3824, 25 }, -- Shadow Oil
    { 3829, 26 }, -- Frost Oil
    -- Sharpening stones
    { 2862, 40, "sharp" }, -- Rough Sharpening Stone
    { 2863, 13, "sharp" }, -- Coarse Sharpening Stone
    { 2871, 14, "sharp" }, -- Heavy Sharpening Stone
    { 7964, 483, "sharp" }, -- Solid Sharpening Stone
    { 12404, 1643, "sharp" }, -- Dense Sharpening Stone
    { 18262, 2506 }, -- Elemental Sharpening Stone
    { 23122, 2684 }, -- Consecrated Sharpening Stone
    { 23528, 2712, "sharp" }, -- Fel Sharpening Stone
    { 23529, 2713, "sharp" }, -- Adamantite Sharpening Stone
    -- Weightstones
    { 3239, 19, "blunt" }, -- Rough Weightstone
    { 3240, 20, "blunt" }, -- Coarse Weightstone
    { 3241, 21, "blunt" }, -- Heavy Weightstone
    { 7965, 484, "blunt" }, -- Solid Weightstone
    { 12643, 1703, "blunt" }, -- Dense Weightstone
    { 28420, 2954, "blunt" }, -- Fel Weightstone
    { 28421, 2955, "blunt" }, -- Adamantite Weightstone
    -- Sunwell weapon coatings
    { 34538, 3265 }, -- Blessed Weapon Coating
    { 34539, 3266 }, -- Righteous Weapon Coating
}

-- Rogue poisons, the same shape. Listed apart because Forever puts one on a
-- weapon beside a stone or oil, so the Buff Checklist gives them their own
-- slot there; everywhere else they join the list above.
WhoDoesWhat.PoisonItems = {
    { 6947, 323 }, -- Instant Poison
    { 6949, 324 }, -- Instant Poison II
    { 6950, 325 }, -- Instant Poison III
    { 8926, 623 }, -- Instant Poison IV
    { 8927, 624 }, -- Instant Poison V
    { 8928, 625 }, -- Instant Poison VI
    { 21927, 2641 }, -- Instant Poison VII
    { 2892, 7 }, -- Deadly Poison
    { 2893, 8 }, -- Deadly Poison II
    { 8984, 626 }, -- Deadly Poison III
    { 8985, 627 }, -- Deadly Poison IV
    { 20844, 2630 }, -- Deadly Poison V
    { 22053, 2642 }, -- Deadly Poison VI
    { 22054, 2643 }, -- Deadly Poison VII
    { 10918, 703 }, -- Wound Poison
    { 10920, 704 }, -- Wound Poison II
    { 10921, 705 }, -- Wound Poison III
    { 10922, 706 }, -- Wound Poison IV
    { 22055, 2644 }, -- Wound Poison V
    { 3775, 22 }, -- Crippling Poison
    { 3776, 603 }, -- Crippling Poison II
    { 5237, 35 }, -- Mind-numbing Poison
    { 6951, 23 }, -- Mind-numbing Poison II
    { 9186, 643 }, -- Mind-numbing Poison III
    { 21835, 2640 }, -- Anesthetic Poison
}
for _, pair in ipairs(WhoDoesWhat.PoisonItems) do
    table.insert(WhoDoesWhat.WeaponEnchantItems, pair)
end

-- Poison item -> the spell that makes it and what it takes ({ item, count }),
-- for PoisonCrafting.lua. From the client's own spell tables: Classic Era
-- 1.15.9 and Forever 1.60.1 agree, TBC 2.5.6 takes different reagents.
WhoDoesWhat.PoisonRecipes = features.isClassicEra and {
    [6947] = { spell = 8681, reagents = { { 2928, 1 }, { 3371, 1 } } }, -- Instant Poison
    [6949] = { spell = 8687, reagents = { { 2928, 3 }, { 3372, 1 } } }, -- Instant Poison II
    [6950] = { spell = 8691, reagents = { { 8924, 1 }, { 3372, 1 } } }, -- Instant Poison III
    [8926] = { spell = 11341, reagents = { { 8924, 2 }, { 8925, 1 } } }, -- Instant Poison IV
    [8927] = { spell = 11342, reagents = { { 8924, 3 }, { 8925, 1 } } }, -- Instant Poison V
    [8928] = { spell = 11343, reagents = { { 8924, 4 }, { 8925, 1 } } }, -- Instant Poison VI
    [2892] = { spell = 2835, reagents = { { 5173, 1 }, { 3372, 1 } } }, -- Deadly Poison
    [2893] = { spell = 2837, reagents = { { 5173, 2 }, { 3372, 1 } } }, -- Deadly Poison II
    [8984] = { spell = 11357, reagents = { { 5173, 3 }, { 8925, 1 } } }, -- Deadly Poison III
    [8985] = { spell = 11358, reagents = { { 5173, 5 }, { 8925, 1 } } }, -- Deadly Poison IV
    [20844] = { spell = 25347, reagents = { { 5173, 7 }, { 8925, 1 } } }, -- Deadly Poison V
    [10918] = { spell = 13220, reagents = { { 2930, 1 }, { 5173, 1 }, { 3372, 1 } } }, -- Wound Poison
    [10920] = { spell = 13228, reagents = { { 2930, 1 }, { 5173, 2 }, { 3372, 1 } } }, -- Wound Poison II
    [10921] = { spell = 13229, reagents = { { 8923, 1 }, { 5173, 2 }, { 8925, 1 } } }, -- Wound Poison III
    [10922] = { spell = 13230, reagents = { { 8923, 2 }, { 5173, 2 }, { 8925, 1 } } }, -- Wound Poison IV
    [3775] = { spell = 3420, reagents = { { 2930, 1 }, { 3371, 1 } } }, -- Crippling Poison
    [3776] = { spell = 3421, reagents = { { 8923, 3 }, { 8925, 1 } } }, -- Crippling Poison II
    [5237] = { spell = 5763, reagents = { { 2928, 1 }, { 2930, 1 }, { 3371, 1 } } }, -- Mind-numbing Poison
    [6951] = { spell = 8694, reagents = { { 2928, 4 }, { 2930, 4 }, { 3372, 1 } } }, -- Mind-numbing Poison II
    [9186] = { spell = 11400, reagents = { { 8924, 2 }, { 8923, 2 }, { 8925, 1 } } }, -- Mind-numbing Poison III
} or {
    [6947] = { spell = 8681, reagents = { { 2928, 1 }, { 3371, 1 } } }, -- Instant Poison
    [6949] = { spell = 8687, reagents = { { 2928, 1 }, { 3372, 1 } } }, -- Instant Poison II
    [6950] = { spell = 8691, reagents = { { 8924, 2 }, { 3372, 1 } } }, -- Instant Poison III
    [8926] = { spell = 11341, reagents = { { 8924, 1 }, { 8925, 1 } } }, -- Instant Poison IV
    [8927] = { spell = 11342, reagents = { { 8924, 2 }, { 8925, 1 } } }, -- Instant Poison V
    [8928] = { spell = 11343, reagents = { { 8924, 2 }, { 8925, 1 } } }, -- Instant Poison VI
    [21927] = { spell = 26892, reagents = { { 2931, 1 }, { 8925, 1 } } }, -- Instant Poison VII
    [2892] = { spell = 2835, reagents = { { 5173, 1 }, { 3372, 1 } } }, -- Deadly Poison
    [2893] = { spell = 2837, reagents = { { 5173, 2 }, { 3372, 1 } } }, -- Deadly Poison II
    [8984] = { spell = 11357, reagents = { { 5173, 1 }, { 8925, 1 } } }, -- Deadly Poison III
    [8985] = { spell = 11358, reagents = { { 5173, 2 }, { 8925, 1 } } }, -- Deadly Poison IV
    [20844] = { spell = 25347, reagents = { { 5173, 2 }, { 8925, 1 } } }, -- Deadly Poison V
    [22053] = { spell = 26969, reagents = { { 2931, 1 }, { 8925, 1 } } }, -- Deadly Poison VI
    [22054] = { spell = 27282, reagents = { { 2931, 1 }, { 8925, 1 } } }, -- Deadly Poison VII
    [10918] = { spell = 13220, reagents = { { 2930, 1 }, { 3372, 1 } } }, -- Wound Poison
    [10920] = { spell = 13228, reagents = { { 2930, 1 }, { 5173, 1 }, { 3372, 1 } } }, -- Wound Poison II
    [10921] = { spell = 13229, reagents = { { 8923, 1 }, { 8925, 1 } } }, -- Wound Poison III
    [10922] = { spell = 13230, reagents = { { 8923, 1 }, { 5173, 1 }, { 8925, 1 } } }, -- Wound Poison IV
    [22055] = { spell = 27283, reagents = { { 8923, 2 }, { 8925, 1 } } }, -- Wound Poison V
    [3775] = { spell = 3420, reagents = { { 2930, 1 }, { 3371, 1 } } }, -- Crippling Poison
    [3776] = { spell = 3421, reagents = { { 8923, 1 }, { 8925, 1 } } }, -- Crippling Poison II
    [5237] = { spell = 5763, reagents = { { 2928, 1 }, { 3371, 1 } } }, -- Mind-numbing Poison
    [6951] = { spell = 8694, reagents = { { 8923, 1 }, { 3372, 1 } } }, -- Mind-numbing Poison II
    [9186] = { spell = 11400, reagents = { { 8923, 1 }, { 8925, 1 } } }, -- Mind-numbing Poison III
    [21835] = { spell = 26786, reagents = { { 2931, 1 }, { 5173, 1 }, { 8925, 1 } } }, -- Anesthetic Poison
}

-- Forever's Firestones and Spellstones, the same shape: an imbue of their own
-- that sits beside a wizard oil the way a poison does, so a warlock's weapon
-- gets a slot for one. Kept out of the list above: elsewhere they are off-hand
-- items, and a conjured stone is nothing spent. Enchant ids are from each
-- stone's use-spell on Wowhead. `creates` are the conjure spells' first ranks.
WhoDoesWhat.WarlockStones = features.isForever and {
    creates = { 6366, 2362 }, -- Create Firestone, Create Spellstone
    items = {
        { 1254, 1803 },  -- Lesser Firestone
        { 13699, 1823 }, -- Firestone
        { 13700, 1824 }, -- Greater Firestone
        { 13701, 1825 }, -- Major Firestone
        { 5522, 8059 },  -- Spellstone
        { 13602, 8060 }, -- Greater Spellstone
        { 13603, 8061 }, -- Major Spellstone
    },
} or nil

-- Windfury's temporary weapon enchants, by the enchant id GetWeaponEnchantInfo
-- returns: what a weapon kept bare for Windfury counts as covered by.
WhoDoesWhat.WindfuryEnchantIDs = {
    -- Windfury Totem
    1783, -- Rank 1
    563,  -- Rank 2
    564,  -- Rank 3
    2638, -- Rank 4
    2639, -- Rank 5
    -- Windfury Weapon (the shaman's own)
    283,  -- Rank 1
    284,  -- Rank 2
    525,  -- Rank 3
    1669, -- Rank 4
    2636, -- Rank 5
}

-- Buff food for the Buff Checklist's food picker, by item id: the raid-worthy
-- ones from Wowhead's consumables guides. Curated rather than read off the
-- tooltip, which took English text, loaded item data, and the words "well fed"
-- (Skullfish Soup says "enlightened" instead). Classic's list works on both
-- clients; TBC's is added on TBC.
WhoDoesWhat.BuffFoodItems = {
    13928, -- Grilled Squid
    20452, -- Smoked Desert Dumplings
    13931, -- Nightfin Soup
    18254, -- Runn Tum Tuber Surprise
    21023, -- Dirge's Kickin' Chimaerok Chops
    13813, -- Blessed Sunfruit Juice
    13810, -- Blessed Sunfruit
}
-- Drinks whose buff is an alcohol slot of its own on Classic Era. On TBC they
-- compete with food instead, so there they join the food list.
WhoDoesWhat.AlcoholItems = {
    18284, -- Kreeg's Stout Beatdown
    18269, -- Gordok Green Grog
    21151, -- Rumsey Rum Black Label
    17048, -- Rumsey Rum
    21114, -- Rumsey Rum Dark
    20709, -- Rumsey Rum Light (buff 25037)
}
-- Not "Well Fed": the food check matches these by spell id (BuffTracking's
-- `itemSpells`, the item's use-spell). On TBC the drinks join them. The two
-- Argent Dawn sunfruits are sat-down food whose use-spell is only the 30
-- seconds of eating; the 10-minute stat buff is a second spell it triggers,
-- listed in the food check's `buffSpellIds`.
local INSTANT_FOOD_ITEMS = {
    13813, -- Blessed Sunfruit Juice
    13810, -- Blessed Sunfruit
}
WhoDoesWhat.TBCBuffFoodItems = {
    33052, -- Fisherman's Feast
    27667, -- Spicy Crawdad
    27660, -- Talbuk Steak
    34411, -- Hot Apple Cider
    27651, -- Buzzard Bites
    30155, -- Clam Bar
    31672, -- Mok'Nathal Shortribs
    27662, -- Feltail Delight
    27666, -- Golden Fish Sticks
    27657, -- Blackened Basilisk
    31673, -- Crunchy Serpent
    27665, -- Poached Bluefish
    27655, -- Ravager Dog
    27664, -- Grilled Mudfish
    27659, -- Warp Burger
    27658, -- Roasted Clefthoof
    33872, -- Spicy Hot Talbuk
    33825, -- Skullfish Soup
    27663, -- Blackened Sporefish
    33867, -- Broiled Bloodfin
    33866, -- Stormchops
}
-- Buff food offered only on Forever, in two parts: what Era cannot obtain at
-- all (a picker row for an item that does not exist on the client never
-- resolves), and the Classic cooking book, which Era can cook but gains
-- nothing from. Forever puts a Well Fed buff on cooked food that buffed
-- nothing on Era, so the whole book is worth offering there -- while on Era
-- and TBC this list stays the raid-worthy food, levelling food being noise in
-- a picker aimed at a raid night.
--
-- The cooking half is every recipe on Wowhead's Classic cooking list, by the
-- item it creates, in skill order, minus the ones already listed above.
-- Deliberately inclusive: a picker only ever offers what is already in your
-- bags, so an id that turns out to buff nothing costs a row nobody picks,
-- while a missing id costs food the checklist cannot see. Thistle Tea is the
-- one cooking product left out -- it restores energy and is not food.
--
-- Nothing has to be added alongside these. Forever gives each food a Well Fed
-- spell of its own, but they all carry the same name, and the food check keys
-- on the name (see its auraSpellIds) -- so an item is recognised once eaten
-- whether or not its own spell id was ever written down.
WhoDoesWhat.ForeverBuffFoodItems = {
    249865, -- Peace Tea (healing power and experience gained)
    263509, -- Skywall Souffle (same Well Fed aura as Herb Baked Egg, 1248406)
    250077, -- Twice-Spiced Raptor Slice (Well Fed, 1248421)
    267341, -- Sweetpaw Jam (buff 1294007: move speed in Hyjal, experience)
    -- From Wowhead's Forever experience-food list (news 382928):
    249866, -- Royal Tea
    249867, -- Root Tea
    249868, -- Triage Tea
    249869, -- Sunny Tea
    249870, -- Sage's Tea
    249871, -- Venomous Smoothie
    249872, -- Slimy Smoothie
    249873, -- Mrrggl Smrrthle
    249874, -- Calcified Smoothie
    249875, -- Spicy Smoothie
    249876, -- Wicked Smoothie
    250065, -- Savory Stag Sliders
    250066, -- Soaring Pamplona
    250067, -- Bat Hachee
    250068, -- Savory Turtle Stew
    250069, -- Flank au Poivre
    250070, -- Bear Bruscitti
    250071, -- Steaming Stag Steak
    250072, -- Swiftstrike Steak
    250073, -- Raging Raptor Ribs
    250074, -- Bear Brisket
    250075, -- Prehistoric Pulled Raptor
    250076, -- Raptor Rouladen
    250078, -- Giant Scrambled Eggs
    250079, -- Tasty Raptor Bites
    250080, -- Breakfast Omelette
    263512, -- Pincer Bites
    274971, -- Briny Seafood Stew
    274976, -- Plain Ol' Paletusk
    286152, -- Plated Armorfish
    8957, -- Spinefin Halibut
    2679, -- Charred Wolf Meat
    2681, -- Roasted Boar Meat
    787, -- Slitherskin Mackerel
    6290, -- Brilliant Smallfish
    6888, -- Herb Baked Egg
    12224, -- Crispy Bat Wing
    17197, -- Gingerbread Cookie
    2680, -- Spiced Wolf Meat
    5472, -- Kaldorei Spider Kabob
    5473, -- Scorpid Surprise
    2888, -- Beer Basted Boar Ribs
    5474, -- Roasted Kodo Meat
    17198, -- Egg Nog
    6890, -- Smoked Bear Meat
    724, -- Goretusk Liver Pie
    2684, -- Coyote Steak
    4592, -- Longjaw Mud Snapper
    5095, -- Rainbow Fin Albacore
    5476, -- Fillet of Frenzy
    5477, -- Strider Stew
    5525, -- Boiled Clams
    6316, -- Loch Frenzy Delight
    3220, -- Blood Sausage
    733, -- Westfall Stew
    2683, -- Crab Cake
    2687, -- Dry Pork Ribs
    3662, -- Crocolisk Steak
    21072, -- Smoked Sagefish
    2682, -- Cooked Crab Claw
    6657, -- Savory Deviate Delight
    3663, -- Murloc Fin Soup
    5478, -- Dig Rat Stew
    5526, -- Clam Chowder
    1017, -- Seasoned Wolf Kabob
    1082, -- Redridge Goulash
    4593, -- Bristle Whisker Catfish
    5479, -- Crispy Lizard Tail
    2685, -- Succulent Pork Ribs
    3666, -- Gooey Spider Cake
    3726, -- Big Bear Steak
    5480, -- Lean Venison
    3664, -- Crocolisk Gumbo
    3727, -- Hot Lion Chops
    5527, -- Goblin Deviled Clams
    12209, -- Lean Wolf Steak
    3665, -- Curiously Tasty Omelet
    3728, -- Tasty Lion Steak
    20074, -- Heavy Crocolisk Stew
    3729, -- Soothing Turtle Bisque
    4457, -- Barbecued Buzzard Wing
    4594, -- Rockscale Cod
    6038, -- Giant Clam Scorcho
    8364, -- Mithril Headed Trout
    10841, -- Goldthorn Tea
    12210, -- Roast Raptor
    12212, -- Jungle Stew
    12213, -- Carrion Surprise
    12214, -- Mystery Stew
    13851, -- Hot Wolf Ribs
    21217, -- Sagefish Delight
    12215, -- Heavy Kodo Stew
    -- (not Dragonbreath Chili: its buff stacks with Well Fed, MeleeExtras)
    17222, -- Spider Sausage
    6887, -- Spotted Yellowtail
    12216, -- Spiced Chili Crab
    12218, -- Monster Omelet
    13927, -- Cooked Glossy Mightfish
    13930, -- Filet of Redgill
    16766, -- Undermine Clam Chowder
    18045, -- Tender Wolf Steak
    13929, -- Hot Smoked Bass
    13932, -- Poached Sunscale Salmon
    238637, -- Prowler Steak
    238638, -- Filet o' Flank
    238639, -- Sunrise Omelette
    13933, -- Lobster Stew
    13934, -- Mightfish Steak
    13935, -- Baked Salmon
    238641, -- Specklefin Feast
    238642, -- Grand Lobster Banquet
    232436, -- Darkclaw Bisque
    232438, -- Smoked Redgill
    250081, -- Clam Linguine
    287973, -- Tender Wolf Steak (account-bound copy)
    287974, -- Grilled Squid (account-bound copy)
    268912, -- Expiring Crab Cake
    268913, -- Expiring Crocolisk Steak
    -- Not cooked, but their tooltips say Well Fed on Forever too
    16971, -- Clamlette Surprise
    7806, -- Lollipop
    7807, -- Candy Bar
    7808, -- Chocolate Square
    11584, -- Cactus Apple Surprise
    20516, -- Bobbing Apple
    21254, -- Winter Veil Cookie
}
if features.isForever then
    local food = WhoDoesWhat.BuffFoodItems
    for _, id in ipairs(WhoDoesWhat.ForeverBuffFoodItems) do
        food[#food + 1] = id
    end
    -- Rumsey Rum Dark's account-bound copy
    table.insert(WhoDoesWhat.AlcoholItems, 287972)
end

if not features.isClassicEra then
    local food = WhoDoesWhat.BuffFoodItems
    for _, id in ipairs(WhoDoesWhat.TBCBuffFoodItems) do
        food[#food + 1] = id
    end
    for _, id in ipairs(WhoDoesWhat.AlcoholItems) do
        food[#food + 1] = id
        INSTANT_FOOD_ITEMS[#INSTANT_FOOD_ITEMS + 1] = id
    end
end

-- Battle and guardian elixirs for the Buff Checklist's two elixir pickers, by
-- item id, TBC only: Classic Era has no elixir categories to fill. A flask
-- fills both slots, so it is offered in both lists and its aura satisfies
-- both. Curated for the same reason as the weapon list -- the item data
-- doesn't say battle or guardian. The checklist and the elixir status bars
-- resolve each item's use-spell at runtime and match auras against that, so
-- no spell ids live here.
--
-- Categories checked against Wowhead's TBC tooltips ("Battle Elixir.",
-- "Guardian Elixir.", "Counts as both"). Left out on purpose: the low-level
-- ones, utility elixirs that fill a slot with nothing a raid wants (Water
-- Walking, Flask of Petrification), and the Blade's Edge
-- Unstable Flasks.
if not features.isClassicEra then
    -- Pet food that leaves a hunter's pet Well Fed (Kibler's Bits, Sporeling
    -- Snack), for the pet section's food picker.
    WhoDoesWhat.PetBuffFoodItems = { 33874, 27656 }
    WhoDoesWhat.ElixirItems = {
        battle = {
            -- Major Agility, Mastery, Major Strength, Healing Power, Adept's,
            -- Major Firepower, Major Shadow Power, Major Frost Power,
            -- Onslaught, Fel Strength, Bloodberry (Sunwell Plateau only)
            22831, 28104, 22824, 22825, 28103, 22833, 22835, 22827, 28102,
            31679, 34537,
            -- Demonslaying, Mongoose, Giants, Greater Arcane, Arcane, Brute
            -- Force, Greater Firepower, Shadow Power, Frost Power, Greater
            -- Agility, Agility
            9224, 13452, 9206, 13454, 9155, 13453, 21546, 9264, 17708,
            9187, 8949,
            -- Winterfall Firewater, R.O.I.D.S., Ground Scorpok Assay, Juju
            -- Power, Juju Might
            12820, 8410, 8412, 12451, 12460,
        },
        guardian = {
            -- Draenic Wisdom, Major Mageblood, Major Defense, Major Fortitude,
            -- Ironskin, Earthen, Empowerment
            32067, 22840, 22834, 32062, 32068, 32063, 22848,
            -- Gift of Arthas, Major Troll's Blood, Mageblood, Superior
            -- Defense, Greater Defense, Greater Intellect, Sages, Fortitude
            9088, 20004, 20007, 13445, 8951, 9179, 13447, 3825,
            -- Spirit, Sheen and Swiftness of Zanza, Lung Juice Cocktail,
            -- Cerebral Cortex Compound, Gizzard Gum, Juju Guile, Juju Ember,
            -- Juju Chill
            20079, 20080, 20081, 8411, 8423, 8424, 12458, 12455, 12457,
        },
        flask = {
            -- Relentless Assault, Blinding Light, Mighty Restoration, Pure
            -- Death, Fortification, Chromatic Wonder
            22854, 22861, 22853, 22866, 22851, 33208,
            -- Shattrath: Relentless Assault, Blinding Light, Mighty
            -- Restoration, Pure Death, Fortification, Supreme Power (TK, SSC,
            -- Hyjal, BT and Sunwell only)
            32901, 35717, 32899, 35716, 32898, 32900,
            -- Supreme Power, Distilled Wisdom, Titans, Chromatic Resistance
            13512, 13511, 13510, 13513,
        },
    }
    -- The Bloodmyst Isle crystals (Vitality, Insight, Ferocity) for the Buff
    -- Checklist's crystal picker: one slot between the three. They take no
    -- elixir slot, and Bloodmyst is TBC's.
    WhoDoesWhat.CrystalItems = { 23985, 23986, 23989 }
end

-- Scrolls of Agility, Strength and Protection for the Buff Checklist's scroll
-- pickers, by item id, lowest rank first. Ranks I-IV are Classic's, V is TBC's
-- and VI is Wrath's; a rank a client doesn't have simply never turns up in
-- anyone's bags. Their auras share a name with the Elixir of Agility's and
-- friends, so the checklist tells them apart by spell id.
WhoDoesWhat.ScrollItems = {
    agility = { 3012, 1477, 4425, 10309, 27498, 33457 },
    strength = { 954, 2289, 4426, 10310, 27503, 33462 },
    protection = { 3013, 1478, 4421, 10305, 27500, 33459 },
}
-- Classic Era and Forever have no battle/guardian elixirs: one buff per stat,
-- so a scroll and an elixir of the same stat share a Buff Checklist slot.
-- These are the elixirs that join each stat's scrolls there.
if features.isClassicEra then
    local scrolls = WhoDoesWhat.ScrollItems
    scrolls.stamina = { 1180, 1711, 4422, 10307 }
    scrolls.intellect = { 955, 2290, 4419, 10308 }
    scrolls.spirit = { 1181, 1712, 4424, 10306 }
    WhoDoesWhat.StatElixirItems = {
        -- Lion's Strength, Ogre's Strength, Giants, Juju Power, and
        -- Forever's own Elixir of Strength and the Grizzly (also in twoPercent)
        strength = { 2454, 3391, 9206, 12451, 250349, 250351 },
        -- Forever's "2%" elixirs, a slot of their own: the Whale, the
        -- Mongoose and the Grizzly (each also fills its stat's slot)
        twoPercent = { 250348, 13452, 250351 },
        -- Forever's Minor, Lesser, plain and Greater Spirit, which share the
        -- spirit scrolls' slot (and Divine Spirit's: CoreRaidBuffs.spirit)
        spirit = { 250344, 250345, 250346, 250347 },
        -- Minor, Lesser, plain and Greater Agility, the Mongoose
        agility = { 2457, 3390, 8949, 9187, 13452 },
        -- Minor, plain, Greater and Superior Defense, and Forever's Phalanx
        -- (armor and max health, so it is in health too)
        protection = { 5997, 3389, 8951, 13445, 250329 },
        -- Max health, a slot of its own: Minor Fortitude, Fortitude (Lesser
        -- Fortitude on Forever), Phalanx, and Forever's own Fortitude and
        -- Greater Fortitude
        health = { 2458, 3825, 250329, 250334, 250335 },
        -- Wisdom, Greater Intellect
        intellect = { 3383, 9179 },
        -- Winterfall Firewater, Juju Might
        attackPower = { 12820, 12460 },
        -- Arcane, Greater Arcane
        spellPower = { 9155, 13454 },
        -- Firepower, Greater Firepower
        firePower = { 6373, 21546 },
        -- Shadow Power
        shadowPower = { 9264 },
        -- Frost Power
        frostPower = { 17708 },
        -- Mageblood Potion, Forever's Greater Mageblood
        manaRegen = { 20007, 250341 },
        -- Gift of Arthas, for tanks (the checklist only; no status row)
        giftOfArthas = { 9088 },
        -- The Blasted Lands buffs, one at a time: R.O.I.D.S., Lung Juice
        -- Cocktail, Ground Scorpok Assay, Cerebral Cortex Compound, Gizzard Gum
        blastedLands = { 8410, 8411, 8412, 8423, 8424 },
        -- Titans, Distilled Wisdom, Supreme Power, Chromatic Resistance
        flask = { 13510, 13511, 13512, 13513 },
    }
    if features.isForever then
        -- Forever's Minor, Lesser, plain and Greater Cleric's Elixir, for healers
        WhoDoesWhat.StatElixirItems.healing = { 250330, 250331, 250332, 250333 }
        -- Forever's Natural flasks: Accuracy, Aggression, Precision, Swiftness
        local flask = WhoDoesWhat.StatElixirItems.flask
        for _, id in ipairs({ 274273, 274274, 274275, 274276 }) do
            flask[#flask + 1] = id
        end
        -- Forever's other elixirs, one listing per stat they give (at most two:
        -- the checklist's alsoCategory). Each one's buff is its use-spell.
        for category, ids in pairs({
            strength = { 250350, 13453 }, -- Ferocity, Brute Force
            agility = { 250328, 250350 }, -- Cunning, Ferocity
            stamina = { 13453 }, -- Brute Force
            -- Cunning, the Owl, Lesser and plain Intellect, the Sages, Juju Guile
            intellect = { 250328, 250337, 250353, 250354, 13447, 12458 },
            -- "Elixir of Sages", the Whale, and the older "Elixir of the Sages"
            spirit = { 250338, 250348, 13447 },
            twoPercent = { 250337, 250338 }, -- the Owl, Elixir of Sages
            attackPower = { 246948 }, -- Distilled Firewater
            spellPower = { 247754, 250342 }, -- Minor and Lesser Arcane
            -- Minor and Lesser Mageblood, Wicked Regeneration
            manaRegen = { 250339, 250340, 250336 },
        }) do
            local list = WhoDoesWhat.StatElixirItems[category] or {}
            WhoDoesWhat.StatElixirItems[category] = list
            for _, id in ipairs(ids) do list[#list + 1] = id end
        end
        -- Era's Greater Firepower id is the Elixir of Holy Power there.
        WhoDoesWhat.StatElixirItems.firePower = { 6373 }
        WhoDoesWhat.StatElixirItems.holyPower = { 21546 }
        WhoDoesWhat.StatElixirItems.naturePower = { 250343 }
    end
end
-- The Blasted Lands buffs and what each is handed in for (the Blasted Lands
-- tab), in the game's stat order. Bloodmage Drazial takes the first three,
-- Bloodmage Lynnore the last two. Reagents are { item, count }, read off each
-- repeatable quest on Wowhead 2026-12-28, the same on Forever and Classic Era.
-- Every one gives 25 of its stat for an hour. All five share a one hour
-- cooldown (SpellCategory 103) and only one buff can be up; each item is
-- unique, so you carry at most one of each.
local blastedLandsBuffs = {
    { key = "strength", item = 8410, statKey = "CHECKLIST_STAT_STRENGTH", -- R.O.I.D.S.
      reagents = { { 8391, 3 }, { 8392, 2 }, { 8393, 1 } } },
    { key = "agility", item = 8412, statKey = "CHECKLIST_STAT_AGILITY", -- Ground Scorpok Assay
      reagents = { { 8393, 3 }, { 8396, 2 }, { 8392, 1 } } },
    { key = "stamina", item = 8411, statKey = "CHECKLIST_STAT_STAMINA", -- Lung Juice Cocktail
      reagents = { { 8392, 3 }, { 8393, 2 }, { 8394, 1 } } },
    { key = "intellect", item = 8423, statKey = "CHECKLIST_STAT_INTELLECT", -- Cerebral Cortex Compound
      reagents = { { 8394, 10 }, { 8396, 2 } } },
    { key = "spirit", item = 8424, statKey = "CHECKLIST_STAT_SPIRIT", -- Gizzard Gum
      reagents = { { 8396, 10 }, { 8391, 2 } } },
}
-- Nil where the tab isn't offered: on TBC these are battle and guardian elixirs.
WhoDoesWhat.BlastedLandsBuffs = features.isClassicEra and blastedLandsBuffs or nil
-- Their reagents, in the order the tab's total lists them: Snickerfang Jowl,
-- Blasted Boar Lung, Scorpok Pincer, Basilisk Brain, Vulture Gizzard.
WhoDoesWhat.BlastedLandsReagents = { 8391, 8392, 8393, 8394, 8396 }

-- What the tab's Auto picks for each role, best first: the first is the prepop
-- and is carried too, the second is carried for the hour after. This is the
-- table to edit.
do
    local agility, strength = { "agility", "strength" }, { "strength", "agility" }
    local caster = { "intellect", "spirit" }
    local plateTank, agilityTank = { "stamina", "strength" }, { "stamina", "agility" }
    local casterTank = { "stamina", "intellect" }
    -- Strength gives a bow nothing.
    local ranged = { "agility", "intellect" }
    WhoDoesWhat.BlastedLandsByRole = {
        warrior_fury = strength, warrior_arms = strength, warrior_prot = plateTank,
        paladin_ret = strength, paladin_holy = caster, paladin_shockadin = caster,
        paladin_prot = plateTank, paladin_prot_trash = plateTank,
        hunter_bm = ranged, hunter_mm = ranged,
        hunter_surv = features.isForever and agility or ranged, -- Forever's melee spec
        hunter_melee = agility, hunter_tank = agilityTank,
        rogue_combat = agility, rogue_assassin = agility, rogue_sub = agility,
        priest_disc = caster, priest_holy = caster, priest_shadow = caster,
        priest_smite = caster,
        shaman_ele = caster, shaman_resto = caster, shaman_enh = strength,
        mage_arcane = caster, mage_fire = caster, mage_frost = caster, mage_tank = casterTank,
        warlock_affl = { "intellect", "stamina" }, warlock_demo = { "intellect", "stamina" },
        warlock_destro = { "intellect", "stamina" }, warlock_firetank = casterTank,
        druid_feral_dps = agility, druid_feral_tank = agilityTank,
        druid_balance = caster, druid_balance_tank = casterTank,
        druid_resto = caster, druid_dreamstate = caster,
    }
    -- For a custom role or none marked: the class's role to read instead, by
    -- group role where the custom role has one, else `dps`.
    WhoDoesWhat.BlastedLandsFallback = {
        Warrior = { dps = "warrior_fury", tank = "warrior_prot" },
        Paladin = { dps = "paladin_ret", tank = "paladin_prot", healer = "paladin_holy" },
        Hunter = { dps = "hunter_mm", tank = "hunter_tank" },
        Rogue = { dps = "rogue_combat" },
        Priest = { dps = "priest_shadow", healer = "priest_holy" },
        Shaman = { dps = "shaman_ele", healer = "shaman_resto" },
        Mage = { dps = "mage_frost", tank = "mage_tank" },
        Warlock = { dps = "warlock_affl", tank = "warlock_firetank" },
        Druid = { dps = "druid_feral_dps", tank = "druid_feral_tank", healer = "druid_resto" },
    }
end

-- Attack power elixirs that give melee attack power only, nothing to a bow. Juju
-- Might, the other one, raises both (Mod Ranged Attack Power on its spell).
WhoDoesWhat.MeleeOnlyElixirs = {
    [12820] = true, -- Winterfall Firewater
    [246948] = true, -- Distilled Firewater
}
WhoDoesWhat.JUJU_MIGHT = 12460

-- The elixirs (by the checklist's categories) you have to stand up to use, so one
-- used while eating costs you the food buff. Every other elixir, flask and Zanza
-- potion can be drunk sitting. Read off each use-spell's "allow while sitting"
-- flag in the client data (SpellMisc, Attributes_0 0x8000000), which agrees on
-- Forever 1.60.1, TBC 2.5.6 and Era 1.15.9.
WhoDoesWhat.StandingElixirs = {
    [12451] = true, -- Juju Power
    [12460] = true, -- Juju Might
    [12458] = true, -- Juju Guile
    [12455] = true, -- Juju Ember
    [12457] = true, -- Juju Chill
    [9088] = true, -- Gift of Arthas
    [8410] = true, -- R.O.I.D.S.
    [8411] = true, -- Lung Juice Cocktail
    [8412] = true, -- Ground Scorpok Assay
    [8423] = true, -- Cerebral Cortex Compound
    [8424] = true, -- Gizzard Gum
}

-- Consumable auras whose spell id isn't the item's use-spell (GetItemSpell),
-- so the checklist can't find them by resolving the item: aura id -> item id.
WhoDoesWhat.ConsumableAuraItems = {
    [1250984] = 250349, -- Elixir of Strength (Forever)
    [1250920] = 250329, -- Elixir of the Phalanx (Forever)
}

-- Consumables used mid-fight, for the consume ledger (ConsumeLedger.lua),
-- which also counts every Buff Checklist elixir, flask, scroll and juju, and
-- everything in Raid Prep. Each is matched by its use-spell; an id a client
-- lacks is simply never seen.
WhoDoesWhat.CombatConsumables = {
    -- Mana: Minor, Lesser, plain, Greater, Superior, Major, Super, Fel
    2455, 3385, 3827, 6149, 13443, 13444, 22832, 31677,
    -- Healing: Minor, Lesser, plain, Greater, Superior, Major, Super
    118, 858, 929, 1710, 3928, 13446, 22829,
    -- Minor and Major Rejuvenation, Dark Rune, Demonic Rune
    2456, 18253, 20520, 12662,
    -- Rage, Great Rage, Mighty Rage
    5631, 5633, 13442,
    -- Limited Invulnerability, Free Action, Swiftness, Restorative,
    -- Purification, Magic Resistance
    3387, 5634, 2459, 9030, 13462, 9036,
    -- Protection: Shadow, Fire, Frost, Holy, Nature, then the Greater Frost,
    -- Fire, Nature, Shadow, Holy and Arcane
    6048, 6049, 6050, 6051, 6052, 13456, 13457, 13458, 13459, 13460, 13461,
    -- Goblin Sapper Charge, Dense Dynamite, Thorium and Iron Grenade, Oil of
    -- Immolation
    10646, 18641, 15993, 4390, 8956,
    -- Whipper Root Tuber, Night Dragon's Breath
    11951, 11952,
    -- Lesser and Greater Stoneshield, Living Action, Dreamless Sleep and Greater
    -- Dreamless Sleep, Flask of Petrification
    4623, 13455, 20008, 12190, 20002, 13506,
    -- Juju Flurry, Juju Escape, Thistle Tea, Powerful Anti-Venom
    12450, 12459, 7676, 19440,
    -- Crystal Restore, Force, Ward, Yield, Charge, Spire
    11562, 11563, 11564, 11565, 11566, 11567,
    -- Stratholme and Anthion's Holy Water, Dark Iron Bomb, Arcane Bomb
    13180, 22151, 16005, 16040,
    -- TBC: Haste, Destruction, Ironshield
    22838, 22839, 22849,
}
-- Longer buffs the Buff Checklist has no slot for, which a death takes too:
-- Demonslaying, Beast Slaying, Elemental Purging, Juju Ember and Chill, the
-- Spirit, Sheen and Swiftness of Zanza, Weak, Strong and Mighty Troll's Blood,
-- Bogling Root, Dragonbreath Chili.
WhoDoesWhat.ConsumeBuffItems = {
    9224, 250955, 250954, 12455, 12457, 20079, 20080, 20081, 3382, 3388, 3826, 5206,
    12217,
}
-- The most one use can show on the damage meter, to tell two potions in a fight
-- from one. From a Forever combat log for the Major Healing Potion (they can crit
-- there: 3135 seen) and the runes (up to 962), and the rest scaled to match.
WhoDoesWhat.ConsumeMostPerUse = {
    -- Healing: Minor, Lesser, plain, Greater, Superior, Major, Super
    [118] = 170, [858] = 340, [929] = 670, [1710] = 1100, [3928] = 1700, [13446] = 3300,
    [22829] = 4700,
    [20520] = 1300, [12662] = 1300, -- Dark Rune, Demonic Rune
}
-- Consumables that hurt whoever uses them, so the meter shows them as damage
-- taken: Dark Rune, Demonic Rune.
WhoDoesWhat.ConsumeHurtsUser = { [20520] = true, [12662] = true }
-- Consumables that can't be sold, so the auction house has no price for them.
-- Priced as another item: a Demonic Rune is a Dark Rune's worth to whoever
-- drinks it, and Winterspring's turn-in gives three jujus for three E'ko.
WhoDoesWhat.ConsumePriceAs = {
    [12662] = 20520, -- Demonic Rune -> Dark Rune
    [12450] = 12430, -- Juju Flurry -> Frostsaber E'ko
    [12451] = 12431, -- Juju Power -> Winterfall E'ko
    [12455] = 12432, -- Juju Ember -> Shardtooth E'ko
    [12457] = 12434, -- Juju Chill -> Chillwind E'ko
    [12458] = 12433, -- Juju Guile -> Wildkin E'ko
    [12459] = 12435, -- Juju Escape -> Ice Thistle E'ko
    [12460] = 12436, -- Juju Might -> Frostmaul E'ko
}
-- Priced as what they are turned in for: item -> { { reagent, count }, ... },
-- with `makes` where one turn-in gives several.
WhoDoesWhat.ConsumeReagents = {
    -- Crystal Charge: Red and Yellow Power Crystals (Wowhead, Forever's quest 4385)
    [11566] = { { 11186, 10 }, { 11188, 10 }, makes = 6 },
}
for _, buff in ipairs(blastedLandsBuffs) do
    WhoDoesWhat.ConsumeReagents[buff.item] = buff.reagents
end
-- Left out of the ledger, in raids already saved too: on Forever, rogue
-- poisons, which a rogue makes for next to nothing.
WhoDoesWhat.ConsumeIgnored = {}
if features.isForever then
    for _, entry in ipairs(WhoDoesWhat.PoisonItems) do
        WhoDoesWhat.ConsumeIgnored[entry[1]] = true
    end
end

-- The bosses' faces, for the Consumes tab: encounter id -> creature display id,
-- which SetPortraitTextureFromCreatureDisplayID draws. Encounter ids are the ones
-- ENCOUNTER_START gives.
WhoDoesWhat.BossDisplays = {
    -- The Barrow Deeps
    [3483] = 144287, [3484] = 144670, [3485] = 105317, [3486] = 145087, [3487] = 142070,
    [3488] = 144614, [3489] = 144154, [3490] = 142071, [3491] = 141938,
    -- Hyjal Summit (not known: 3341, 3342 and 3347)
    [3337] = 136071, [3338] = 140148, [3339] = 136165, [3340] = 140306, [3343] = 136167,
    [3344] = 137771, [3345] = 138177, [3346] = 136184, [3348] = 137726, [3349] = 139553,
}

-- The Buff Checklist's Raid Prep section: the on-use consumables to have in
-- your bags. Forever only so far; Classic Era and TBC need their own lists.
--
-- One icon each, in this order. `items` are best first: with nothing picked,
-- right-click uses the first one held. `drink` only words the tooltip, and
-- `onSelf` aims it at you whatever you target. `keepColor` leaves an icon too
-- dark to read in grey or red its own colours when you have none. Item ids are from the client's
-- 1.60.1 item table.
WhoDoesWhat.RaidPrepSlots = features.isForever and {
    -- Major, Superior, Greater, plain, Lesser, Minor (every potion list here)
    { key = "mana", nameKey = "PREP_MANA", drink = true,
      items = { 13444, 13443, 6149, 3827, 3385, 2455 } },
    -- Dark, Demonic
    { key = "rune", nameKey = "PREP_RUNE", keepColor = true, items = { 20520, 12662 } },
    { key = "frenzy", nameKey = "PREP_FRENZY", drink = true,
      items = { 250943, 250942, 250941, 250940, 250939, 250938 } },
    { key = "spellblasting", nameKey = "PREP_SPELLBLASTING", drink = true,
      items = { 250937, 250936, 250935, 250934, 250933, 250932 } },
    { key = "mender", nameKey = "PREP_MENDER", drink = true,
      items = { 250949, 250948, 250947, 250946, 250945, 250944 } },
    -- Mighty Rage, Great Rage, Rage
    { key = "rage", nameKey = "PREP_RAGE", drink = true, items = { 13442, 5633, 5631 } },
    -- Greater, Lesser
    { key = "stoneshield", nameKey = "PREP_STONESHIELD", drink = true, items = { 13455, 4623 } },
    -- Major Discolored sits after Major: it takes some of the health back
    { key = "healing", nameKey = "PREP_HEALING", drink = true,
      items = { 13446, 241650, 3928, 1710, 929, 858, 118 } },
    -- Healthstones Major to Minor, talented ones first in each rank, then
    -- Whipper Root Tuber, Night Dragon's Breath
    { key = "healthstone", nameKey = "PREP_HEALTHSTONE",
      items = { 19013, 19012, 9421, 19011, 19010, 5510, 19009, 19008, 5509,
          19007, 19006, 5511, 19005, 19004, 5512, 11951, 11952 } },
    { key = "thistleTea", nameKey = "PREP_THISTLE_TEA", drink = true, items = { 7676 } },
    { key = "flurry", nameKey = "PREP_FLURRY", onSelf = true, items = { 12450 } },
    -- Dense, SAF-T Clever, EZ-Thro II, Solid, SAF-T Jumbo, Heavy, SAF-T,
    -- EZ-Thro, Coarse, Rough; then Goblin Sapper Charge, which also hurts you,
    -- so it is never the first choice; then Dark Iron Bomb, Thorium Grenade,
    -- EZ-Thro Thorium Grenade
    { key = "explosives", nameKey = "PREP_EXPLOSIVES",
      items = { 18641, 260814, 18588, 10507, 260798, 4378, 260792, 6714, 4365, 4358,
          10646, 16005, 15993, 260816 } },
    { key = "crystalCharge", nameKey = "PREP_CRYSTAL_CHARGE", items = { 11566 } },
    { key = "demonSlaying", nameKey = "PREP_DEMON_SLAYING", drink = true, items = { 9224 } },
    { key = "beastSlaying", nameKey = "PREP_BEAST_SLAYING", drink = true, items = { 250955 } },
    -- Spell damage against elementals
    { key = "elementalPurging", nameKey = "PREP_ELEMENTAL_PURGING", drink = true,
      items = { 250954 } },
    -- Magic Resistance (50 to every school for 3 minutes), Minor (25). It
    -- shares the potions' 2 minute cooldown; the jujus below don't.
    { key = "magicResist", nameKey = "PREP_MAGIC_RESIST", drink = true, items = { 9036, 3384 } },
    -- 15 Fire or Frost resistance for 10 minutes
    { key = "jujuEmber", nameKey = "PREP_JUJU_EMBER", onSelf = true, items = { 12455 } },
    { key = "jujuChill", nameKey = "PREP_JUJU_CHILL", onSelf = true, items = { 12457 } },
    -- Stratholme's, Anthion's
    { key = "holyWater", nameKey = "PREP_HOLY_WATER", items = { 13180, 22151 } },
} or nil

-- Which of those each role gets: before the "|", what it needs; after it, what
-- is only offered. With none in your bags at level 60 either kind gets the red
-- X, but only a needed one turns the Raid Prep bar red. This is the table to
-- edit.
--
-- "Needs" is what the role's Wowhead Forever guide lists, read 2026-12-28
-- (wowhead.com/forever/guide/classes/<class>/<spec>/enchants-consumables-pve-dps,
-- -tank or -healer). Never needed, listed or not: healthstones (a warlock
-- makes them), and the ones only some raids want (slaying, purging,
-- resistance, holy water). No guide lists Juju Flurry or Crystal Charge. Every role needs explosives
-- and is offered Juju Flurry, whatever its guide says.
-- A role with no guide of its own read copies its nearest neighbour.
do
    local RESIST = " magicResist jujuEmber jujuChill" -- every role
    local PHYSICAL = " flurry crystalCharge demonSlaying beastSlaying holyWater" .. RESIST
    local CASTER = " flurry crystalCharge elementalPurging holyWater" .. RESIST
    local rogue = "frenzy thistleTea explosives | healing healthstone" .. PHYSICAL
    local hunter = "mana rune frenzy explosives | healing healthstone"
    local caster = "mana rune spellblasting explosives | healing healthstone" .. CASTER
    local warlock = "mana rune spellblasting healing explosives | healthstone" .. CASTER
    local paladinTank = "mana rune spellblasting stoneshield healing explosives | healthstone"
        .. PHYSICAL
    local healer = "mana rune mender explosives | healing healthstone flurry" .. RESIST
    WhoDoesWhat.RaidPrepByRole = {
        warrior_fury = "rage explosives | frenzy healing healthstone" .. PHYSICAL,
        warrior_arms = "rage healing explosives | frenzy healthstone" .. PHYSICAL,
        warrior_prot = "rage stoneshield healing explosives | frenzy healthstone" .. PHYSICAL,
        paladin_holy = "mana rune explosives | mender healing healthstone flurry" .. RESIST,
        paladin_ret = "mana rune spellblasting healing explosives | frenzy healthstone" .. PHYSICAL,
        paladin_prot = paladinTank,
        paladin_prot_trash = paladinTank,   -- no guide
        paladin_shockadin = caster,  -- no guide
        hunter_bm = hunter .. PHYSICAL,
        hunter_mm = hunter .. PHYSICAL,
        hunter_surv = hunter .. PHYSICAL,   -- Forever's melee spec
        rogue_combat = rogue,
        rogue_assassin = rogue,             -- no guide
        rogue_sub = rogue,                  -- no guide
        priest_holy = healer,
        priest_disc = healer,
        priest_shadow = "mana rune spellblasting healing explosives | healthstone" .. CASTER,
        priest_smite = caster,       -- no guide
        shaman_ele = caster,
        shaman_enh = "mana rune explosives | frenzy healing healthstone" .. PHYSICAL,
        shaman_resto = healer,
        mage_arcane = caster,
        mage_fire = caster,
        mage_frost = caster,                  -- no guide
        warlock_affl = warlock,
        warlock_demo = warlock,             -- no guide
        warlock_destro = warlock,
        warlock_firetank = warlock .. " stoneshield", -- no guide
        -- The game refuses Juju Flurry in a shapeshift form.
        druid_feral_dps = "mana rune rage thistleTea explosives | frenzy healing healthstone"
            .. PHYSICAL,
        druid_feral_tank = "rage stoneshield healing explosives"
            .. " | rune thistleTea frenzy healthstone" .. PHYSICAL,
        druid_balance = caster,
        druid_resto = healer,
        druid_dreamstate = healer, -- no guide
    }
    -- For a custom role or none marked: the class's role to read instead, by
    -- group role where the custom role has one.
    WhoDoesWhat.RaidPrepFallback = {
        Warrior = { dps = "warrior_fury", tank = "warrior_prot" },
        Paladin = { dps = "paladin_ret", tank = "paladin_prot", healer = "paladin_holy" },
        Hunter = { dps = "hunter_mm" },
        Rogue = { dps = "rogue_combat" },
        Priest = { dps = "priest_shadow", healer = "priest_holy" },
        Shaman = { dps = "shaman_ele", healer = "shaman_resto" },
        Mage = { dps = "mage_frost" },
        Warlock = { dps = "warlock_affl", tank = "warlock_firetank" },
        Druid = { dps = "druid_feral_dps", tank = "druid_feral_tank", healer = "druid_resto" },
    }
end

-- The Raid Prep items that can be used sitting, so they don't interrupt eating
-- (the flag StandingElixirs is read from). Everything else in the section
-- stands you up.
WhoDoesWhat.SittingPrepItems = {}
for _, id in ipairs({
    13444, 13443, 6149, 3827, 3385, 2455, -- Mana potions
    13446, 241650, 3928, 1710, 929, 858, 118, -- Healing potions
    13442, 5633, 5631, -- Rage potions
    11951, 11952, 7676, -- Whipper Root, Night Dragon's Breath, Thistle Tea
    9224, 250955, 250954, -- Demon Slaying, Beast Slaying, Elemental Purging
    9036, 3384, -- Magic Resistance
}) do
    WhoDoesWhat.SittingPrepItems[id] = true
end

-- How long, in seconds, the buff from each Buff Checklist item lasts. Used when
-- you use one while auras are hidden (Forever's combat restrictions): the
-- checklist cannot read the buff, so it starts the timer itself.
-- Listed by kind, then the items that differ from it. These are Era numbers,
-- because only Forever hides auras. Once a buff has been read with auras
-- visible, the checklist keeps that duration (db.global.buffDurations) and
-- uses it in place of these.
-- ponytail: kind defaults, not one row per item; any wrong one is fixed by
-- the first readable sighting of that buff.
WhoDoesWhat.ConsumableDurations = {
    weapon = 30 * 60, poison = 30 * 60, food = 15 * 60, alcohol = 15 * 60,
    elixir = 60 * 60, flask = 2 * 60 * 60, scroll = 30 * 60, crystal = 30 * 60,
    items = {
        [12451] = 30 * 60, -- Juju Power
        [12460] = 30 * 60, -- Juju Might
        [12820] = 20 * 60, -- Winterfall Firewater
        [9155] = 30 * 60, -- Arcane Elixir
        [6373] = 30 * 60, -- Elixir of Firepower
        [9264] = 30 * 60, -- Elixir of Shadow Power
        [17708] = 30 * 60, -- Elixir of Frost Power
        [9088] = 30 * 60, -- Gift of Arthas
        [23122] = 60 * 60, -- Consecrated Sharpening Stone
        [23123] = 60 * 60, -- Blessed Wizard Oil
    },
}
if features.isForever then
    -- Both Firewaters, since Forever's 2026-12-14 hotfix.
    WhoDoesWhat.ConsumableDurations.items[12820] = 30 * 60
    WhoDoesWhat.ConsumableDurations.items[246948] = 30 * 60
end
-- Warlock stones: 2 hours by a player guide, not seen in game yet.
for _, pair in ipairs(WhoDoesWhat.WarlockStones and WhoDoesWhat.WarlockStones.items or {}) do
    WhoDoesWhat.ConsumableDurations.items[pair[1]] = 2 * 60 * 60
end

-- Forever's Cozy Sleeping Bag: 1% experience per stack, up to 3, until 60.
-- ponytail: item id is Season of Discovery's bag, assumed reused on Forever;
-- check it against the bag in hand.
WhoDoesWhat.SleepingBag = features.isForever and { spellId = 429959, itemId = 211527 } or nil

-- Forever's Camp Tent (Leatherworking): pitching it leaves a rested debuff
-- until it can be pitched again.
WhoDoesWhat.CampingTent = features.isForever and { itemId = 279978, debuffSpellId = 1229451 } or nil

-- Forever's Arcane Censer: using it gives its buff.
WhoDoesWhat.ArcaneCenser = features.isForever and { itemId = 275730, spellId = 1297774 } or nil

-- Small extras for tanks and physical damage. Each is off on the checklist
-- until its `setting` is turned on, or accepted from the prompt on entering a
-- raid with some in your bags (asked once per character, `extrasAsked`).
WhoDoesWhat.MeleeExtras = {
    -- +1 physical damage for 10 minutes
    { key = "boglingRoot", itemId = 5206, spellId = 5665,
      setting = "buffChecklistBoglingRoot", nameKey = "CHECKLIST_TRACK_BOGLING_ROOT" },
    -- A fire damage proc on melee hits, 10 minutes; not Well Fed, so it stacks.
    -- `elixirs`: while its buff is up, the checklist also offers these stat
    -- elixir slots (StatElixirItems), Firepower and Arcane, where the proc
    -- scales with fire and spell damage. That is Classic Era only: Forever's
    -- 2026-12-22 hotfix ended it there (drop the isForever test to bring the
    -- slots back), and TBC, which has no stat slots anyway, did in patch 2.2.
    { key = "dragonbreathChili", itemId = 12217, spellId = 15852,
      setting = "buffChecklistDragonbreathChili", nameKey = "CHECKLIST_TRACK_DRAGONBREATH_CHILI",
      elixirs = not features.isForever and { firePower = true, spellPower = true } or nil },
}

-- Forever's account-wide pet collection (Retail's C_PetJournal), for the
-- Buff Checklist's companion pet icon. nil where there is none.
WhoDoesWhat.CompanionJournal = features.isForever and C_PetJournal
    and C_PetJournal.SummonPetByGUID and C_PetJournal or nil

-- Raid-wide status bars beyond paladin blessings. Auras are listed by one spell
-- id per name (`auraSpellIds`), resolved to the client's own name at runtime:
-- names are rank-independent and cover both the single-target and group
-- versions.
-- Core coverage is players-only unless a check explicitly includes hunter
-- pets. Target filters are defaults that each check's cog options may change.
WhoDoesWhat.CoreRaidBuffOrder = {
    "gift", "fortitude", "intellect", "shadowProtection", "food",
}
WhoDoesWhat.ManaExcludedClasses = { Warrior = true, Rogue = true }
-- Legacy palette values remain readable so existing profiles migrate cleanly;
-- new color-picker choices are stored directly as RGB.
WhoDoesWhat.StatusBarBackgrounds = {
    default = { nameKey = "COLOR_DEFAULT" },
    red = { nameKey = "COLOR_RED", colorRGB = { r = 0.85, g = 0.15, b = 0.15 } },
    orange = { nameKey = "COLOR_ORANGE", colorRGB = { r = 0.95, g = 0.45, b = 0.10 } },
    yellow = { nameKey = "COLOR_YELLOW", colorRGB = { r = 0.95, g = 0.80, b = 0.10 } },
    green = { nameKey = "COLOR_GREEN", colorRGB = { r = 0.15, g = 0.80, b = 0.25 } },
    blue = { nameKey = "COLOR_BLUE", colorRGB = { r = 0.20, g = 0.50, b = 0.95 } },
    purple = { nameKey = "COLOR_PURPLE", colorRGB = { r = 0.65, g = 0.30, b = 0.90 } },
    gray = { nameKey = "COLOR_GRAY", colorRGB = { r = 0.55, g = 0.55, b = 0.60 } },
}
WhoDoesWhat.CoreRaidBuffs = {
    fortitude = {
        nameKey = "CHECK_FORTITUDE",
        descriptionKey = "CHECK_FORTITUDE_TIP",
        icon = "Interface\\Icons\\Spell_Holy_PrayerOfFortitude",
        auraSpellIds = {
            1243,  -- Power Word: Fortitude
            21562, -- Prayer of Fortitude
        },
        className = "Priest",
        colorRGB = { r = 225 / 255, g = 1, b = 202 / 255 }, -- #E1FFCA
        defaultHunterPets = true,
        improvedTalent = {
            nameKey = "TALENT_IMPROVED_FORTITUDE",
            tab = 1, tier = 2, column = 2, maxRank = 2,
        },
    },
    gift = {
        nameKey = "CHECK_GIFT", nameSpell = 21849, -- Gift of the Wild
        gridNameKey = "CHECK_GIFT_GRID",
        alertNameKey = "CHECK_GIFT_ALERT", alertNameSpell = 1126, -- Mark of the Wild
        descriptionKey = "CHECK_GIFT_TIP",
        icon = "Interface\\Icons\\Spell_Nature_GiftoftheWild",
        auraSpellIds = {
            1126,  -- Mark of the Wild
            21849, -- Gift of the Wild
        },
        className = "Druid",
        defaultHunterPets = true,
        improvedTalent = {
            nameKey = "TALENT_IMPROVED_MARK",
            tab = 3, tier = 1, column = 2, maxRank = 5,
        },
    },
    food = {
        nameKey = "CHECK_FOOD",
        gridNameKey = "CHECK_FOOD_GRID", gridNameSpell = 19705, -- Well Fed
        descriptionKey = "CHECK_FOOD_TIP",
        icon = 136000, -- Spell_Misc_Food
        auraSpellIds = {
            19705, -- Well Fed
            43722, -- Enlightened (TBC Skullfish Soup)
            -- Forever gives each food its own Well Fed spell rather than the one
            -- shared aura -- but all of them are NAMED "Well Fed", and these ids
            -- exist only to resolve a name (BuildNameMap). So any one of the
            -- three covers every food on that client and the list does not grow
            -- per food; a scan of the id range they sit in turned up exactly one
            -- name across the lot. They are kept as the three confirmed by
            -- eating them, and as cover should a later food break the pattern.
            1249927, -- Well Fed (Peace Tea)
            1248420, -- Well Fed (Spiced Wolf Meat)
            1248406, -- Well Fed (Herb Baked Egg)
            1294007, -- Sweetpaw Jam: its name is unconfirmed, so listed in case
            -- it is not "Well Fed".
        },
        itemSpells = INSTANT_FOOD_ITEMS,
        -- Matched by spell id rather than name. The Argent Dawn sunfruits'
        -- buffs, which their use-spells trigger once eaten (a healer's cheap
        -- Spirit food, so it was whispering people who had eaten). Aura id
        -- -> the item it came from, for the grid's tooltip.
        buffSpellIds = {
            [18141] = 13813, -- Blessed Sunfruit Juice: +10 Spirit, 10 min
            [18125] = 13810, -- Blessed Sunfruit: +10 Strength, 10 min
            -- "Increased Stamina", not "Well Fed", on Forever too.
            [25661] = 21023, -- Dirge's Kickin' Chimaerok Chops: +25 Stamina, 15 min
        },
        colorRGB = { r = 1, g = 0.82, b = 0 },
        defaultHunterPets = not features.isClassicEra,
        -- Nobody casts this one for you, so "Glow when responsible" has no
        -- class to key on. It watches the local player's own row instead --
        -- and their pet's, since the owner is who feeds it.
        selfSupplied = true,
        -- Everybody eats; the one targeting question is whether pets do. And
        -- nobody outside the raid feeds you, so there is no caster to flag.
        hiddenOptions = {
            onlyManaUsers = true, onlyTanks = true, flagOutsideRaid = true,
        },
    },
    shadowProtection = {
        nameKey = "CHECK_SHADOW",
        gridNameKey = "CHECK_SHADOW_GRID",
        -- The raid callout spells it out: "Shadow 18/25" reads as anything.
        announceNameKey = "CHECK_SHADOW_ANNOUNCE",
        announceNameSpell = 27683, -- Prayer of Shadow Protection
        descriptionKey = "CHECK_SHADOW_TIP",
        icon = "Interface\\Icons\\Spell_Shadow_AntiShadow",
        auraSpellIds = {
            976,   -- Shadow Protection
            27683, -- Prayer of Shadow Protection
        },
        className = "Priest",
        colorRGB = { r = 109 / 255, g = 60 / 255, b = 129 / 255 }, -- #6D3C81
    },
    intellect = {
        nameKey = "CHECK_INTELLECT",
        gridNameKey = "CHECK_INTELLECT_GRID",
        alertNameKey = "CHECK_INTELLECT_ALERT", alertNameSpell = 1459, -- Arcane Intellect
        descriptionKey = "CHECK_INTELLECT_TIP",
        icon = "Interface\\Icons\\Spell_Holy_ArcaneIntellect",
        auraSpellIds = {
            1459,  -- Arcane Intellect
            23028, -- Arcane Brilliance
        },
        className = "Mage",
        excludedClasses = WhoDoesWhat.ManaExcludedClasses,
        defaultOnlyManaUsers = true,
    },
}

-- Divine Spirit. On Classic Era and Forever it has no talent data (Era has no
-- talent to improve it and Forever none at all), and it shares one slot with
-- the spirit scrolls and elixirs, so any of them fills the row (`itemSpells`).
--
-- The one check whose class cannot universally cast it. Divine Spirit is
-- itself a talent -- a shadow priest who never spent that point has no such
-- spell -- so `requiredTalent` names the point that grants it, alongside the
-- `improvedTalent` that only makes it better. Everything downstream that
-- treats "is a Priest" as "can cast it" has to ask about the talent instead,
-- which is why the scan reads both talent groups (see ScanCoreBuffTalents):
-- a priest whose offspec has Divine Spirit is a real answer to "who can buff
-- this", just a slower one than a priest already carrying it.
do
    WhoDoesWhat.CoreRaidBuffs.spirit = {
        nameKey = "CHECK_SPIRIT", nameSpell = 14752, -- Divine Spirit
        gridNameKey = "CHECK_SPIRIT_GRID",
        alertNameKey = "CHECK_SPIRIT_ALERT", alertNameSpell = 14752, -- Divine Spirit
        descriptionKey = "CHECK_SPIRIT_TIP",
        icon = "Interface\\Icons\\Spell_Holy_PrayerofSpirit",
        auraSpellIds = {
            14752, -- Divine Spirit
            27681, -- Prayer of Spirit
        },
        className = "Priest",
        colorRGB = { r = 152 / 255, g = 214 / 255, b = 1 }, -- #98D6FF
        -- Spirit and the spell power off it are worth nothing to a warrior or
        -- a rogue, so the default targets match Arcane Intellect's.
        defaultOnlyManaUsers = true,
        improvedTalent = {
            nameKey = "TALENT_IMPROVED_DIVINE_SPIRIT",
            tab = 1, tier = 5, column = 4, maxRank = 2,
        },
        requiredTalent = {
            nameKey = "TALENT_DIVINE_SPIRIT", nameSpell = 14752,
            tab = 1, tier = 5, column = 3,
        },
    }
    if features.isClassicEra then
        local spirit = WhoDoesWhat.CoreRaidBuffs.spirit
        -- ponytail: Era's Divine Spirit is still a talent, so every priest
        -- counts as a caster there; give it Era's talent position if that matters.
        spirit.improvedTalent, spirit.requiredTalent = nil, nil
        local items = {}
        for _, list in ipairs({ WhoDoesWhat.ScrollItems.spirit,
            WhoDoesWhat.StatElixirItems.spirit }) do
            for _, id in ipairs(list) do items[#items + 1] = id end
        end
        spirit.itemSpells = items
    end
    table.insert(WhoDoesWhat.CoreRaidBuffOrder, 3, "spirit")
end

-- Every ordered tracking group available to WDW Status and the Buffing Grid.
WhoDoesWhat.StatusBarCheckOrder = {
    "actionItems", "pallyPower", "paladinBuffs", "gift",
    "fortitude", "intellect", "shadowProtection",
}
if WhoDoesWhat.CoreRaidBuffs.spirit then
    table.insert(WhoDoesWhat.StatusBarCheckOrder, 6, "spirit")
end
WhoDoesWhat.StatusBarChecks = {}
-- A class's raid buff is always a buff, and who it is for is part of the buff:
-- its definition already says whether pets and non-mana classes count. None of
-- that is worth a setting. Food, which no class casts, keeps them.
local CLASS_BUFF_HIDDEN_OPTIONS = {
    negative = true, onlyManaUsers = true, onlyTanks = true, hunterPets = true,
}
for _, key in ipairs(WhoDoesWhat.CoreRaidBuffOrder) do
    local buff = WhoDoesWhat.CoreRaidBuffs[key]
    if buff.className then buff.hiddenOptions = CLASS_BUFF_HIDDEN_OPTIONS end
    WhoDoesWhat.StatusBarChecks[key] = buff
end
local paladinInfo, shamanInfo
for _, classInfo in ipairs(WhoDoesWhat.Classes) do
    if classInfo.name == "Paladin" then paladinInfo = classInfo end
    if classInfo.name == "Shaman" then shamanInfo = classInfo end
end
WhoDoesWhat.StatusBarChecks.paladinBuffs = {
    nameKey = "CHECK_PALADIN_BUFFS",
    descriptionKey = "CHECK_PALADIN_BUFFS_TIP",
    icon = paladinInfo.classIcon,
    colorRGB = paladinInfo.colorRGB,
    className = "Paladin",
    customCoverage = true,
    -- Its bars are one per paladin, which the combined-row option folds up.
    perPaladinRows = true,
    defaultHunterPets = true,
    gridOptionDisabled = true,
    hiddenOptions = {
        negative = true,
        bestAvailable = true,
        onlyManaUsers = true,
        onlyTanks = true,
    },
}
WhoDoesWhat.StatusBarChecks.pallyPower = {
    nameKey = "CHECK_PALLYPOWER",
    descriptionKey = "CHECK_PALLYPOWER_TIP",
    customOptions = "pallyPower",
    gridOptionDisabled = true,
}
-- Not a buff at all: the roster-issue count from ActionItems.lua (roles waiting
-- to be set, group roles that disagree, tanks not promoted), which the Members
-- window draws one warning icon per member from. It rides the status rows
-- because it answers the same question they do -- "is anything left to do
-- before the pull" -- and it's the first thing you want answered, so it leads
-- the default order. Shown ON by default: an addon that quietly collects action
-- items nobody is told about isn't worth the pass over the roster.
--
-- The key stays `actionItems` after the Action Items window merged into the
-- Members window: it is what saved options and `statusBarOrder` are stored
-- under, and renaming it would silently reset both.
WhoDoesWhat.StatusBarChecks.actionItems = {
    nameKey = "CHECK_ACTION_ITEMS",
    descriptionKey = "CHECK_ACTION_ITEMS_TIP",
    -- The group-role tank shield, the same one the Action Items dropdowns
    -- draw. `icon` is the fallback for clients without the micro role atlas,
    -- spelled out rather than read from BasicWowRoles: that table is defined
    -- further down this file.
    wowRoleIcon = "tank",
    icon = "Interface\\Icons\\INV_Shield_06",
    customOptions = "actionItems",
    gridOptionDisabled = true,
    defaultEnabled = true,
}
WhoDoesWhat.StatusBarChecks.thorns = {
    nameKey = "CHECK_THORNS", nameSpell = 467, -- Thorns
    descriptionKey = "CHECK_THORNS_TIP",
    icon = "Interface\\Icons\\Spell_Nature_Thorns",
    auraSpellIds = {
        467, -- Thorns
    },
    className = "Druid",
    colorRGB = { r = 129 / 255, g = 77 / 255, b = 24 / 255 }, -- #814D18
    defaultOnlyTanks = true,
    -- "Only for tanks" means everyone while the group has no tank at all.
    partyWhenNoTank = true,
    -- Off the Buff Grid until turned on from the Buffs page.
    defaultGrid = false,
    -- Like the other class buffs, less "Only for tanks": thorns on whoever is
    -- taking the hits is the usual ask, but not the only one.
    hiddenOptions = { negative = true, onlyManaUsers = true, hunterPets = true },
    improvedTalent = {
        nameKey = features.isClassicEra and "TALENT_IMPROVED_THORNS" or "TALENT_BRAMBLES",
        tab = 1, tier = 3, column = 1, maxRank = 3,
    },
}
-- Healthstones in raiders' bags, which only their own WDW can see: each client
-- tells the group whether it holds one (Sync.lua, STONE), so a warlock handing
-- them out one by one knows who still needs one. A raider without WDW is
-- unknown and left out of the count (`holds` answers nil).
WhoDoesWhat.HealthstoneItems = {
    5512, 19004, 19005,  -- Minor
    5511, 19006, 19007,  -- Lesser
    5509, 19008, 19009,  -- Healthstone
    5510, 19010, 19011,  -- Greater
    9421, 19012, 19013,  -- Major
    22103, 22104, 22105, -- Master (TBC)
}
WhoDoesWhat.StatusBarChecks.healthstone = {
    nameKey = "HEALTHSTONES_ROW",
    descriptionKey = "CHECK_HEALTHSTONE_TIP",
    icon = 135230, -- INV_Stone_04
    className = "Warlock",
    holds = function(name) return WhoDoesWhat:HoldsHealthstone(name) end,
    gridOptionDisabled = true,
    hiddenOptions = {
        negative = true, onlyManaUsers = true, hunterPets = true,
        flagOutsideRaid = true,
    },
}
WhoDoesWhat.StatusBarChecks.dead = {
    nameKey = "CHECK_DEAD",
    descriptionKey = "CHECK_DEAD_TIP",
    icon = 132331,
    colorRGB = { r = 0.46, g = 0.48, b = 0.52 },
    -- The one check corpses don't drop out of mid-fight; counting them is the
    -- point of it (see IgnoredWhileDead in Assignments.lua).
    countsDead = true,
    defaultNegative = true,
    defaultHideComplete = true,
    defaultHideColumnComplete = true,
    defaultSaturatedStyle = "x",
    gridOptionDisabled = true,
    -- A corpse is whoever it is; there is nobody to narrow it down to.
    hiddenOptions = { onlyManaUsers = true, onlyTanks = true, hunterPets = true },
}
if not features.isClassicEra then
    WhoDoesWhat.StatusBarChecks.sated = {
        nameKey = "CHECK_SATED",
        descriptionKey = "CHECK_SATED_TIP",
        icon = 136090, -- Spell_Nature_Sleep
        auraSpellIds = {
            57724, -- Sated
            57723, -- Exhaustion
        },
        harmful = true,
        defaultNegative = true,
        defaultHideComplete = true,
        defaultHideColumnComplete = true,
        defaultSaturatedStyle = "check",
        colorRGB = shamanInfo.colorRGB,
        className = "Shaman",
        -- Bloodlust lands on pets too, and a shadowfiend summoned after the
        -- cast is exactly the kind of straggler the partial glow is for, so
        -- this check counts every pet rather than the hunters' alone.
        defaultHunterPets = true,
        allPets = true,
        -- Out of combat the useful list is who is still Sated (nobody can lust
        -- them yet); mid-fight it's who the lust missed. See FlagsTheCovered.
        flagMissingInCombat = true,
        -- Being a shaman does not make you responsible for other people's
        -- Sated: the debuff is the cooldown, not a job left undone. What IS
        -- worth a shaman's attention is a lust that reached almost everybody
        -- (see partialGlow in StatusBarsView).
        partialGlow = true,
        -- Everyone the lust reaches counts, pets included: no Targets section.
        hiddenOptions = {
            responsibleGlow = true,
            onlyManaUsers = true, onlyTanks = true, hunterPets = true,
        },
    }
end
-- The two elixir slots, TBC only like ElixirItems. Matched by spell id rather
-- than aura name (see `elixirCategory` in BuffTracking): elixir auras collide
-- by name with scrolls, and a flask has to fill both rows at once. Like food,
-- nobody drinks one for you.
if WhoDoesWhat.ElixirItems then
    local ELIXIR_HIDDEN_OPTIONS = {
        onlyManaUsers = true, onlyTanks = true, hunterPets = true,
        flagOutsideRaid = true,
    }
    WhoDoesWhat.StatusBarChecks.battleElixir = {
        nameKey = "CHECK_BATTLE_ELIXIR",
        descriptionKey = "CHECK_BATTLE_ELIXIR_TIP",
        icon = 134873,
        elixirCategory = "battle",
        colorRGB = { r = 119 / 255, g = 183 / 255, b = 40 / 255 }, -- #77B728
        selfSupplied = true,
        hiddenOptions = ELIXIR_HIDDEN_OPTIONS,
    }
    WhoDoesWhat.StatusBarChecks.guardianElixir = {
        nameKey = "CHECK_GUARDIAN_ELIXIR",
        descriptionKey = "CHECK_GUARDIAN_ELIXIR_TIP",
        icon = 134823,
        elixirCategory = "guardian",
        colorRGB = { r = 208 / 255, g = 94 / 255, b = 156 / 255 }, -- #D05E9C
        selfSupplied = true,
        hiddenOptions = ELIXIR_HIDDEN_OPTIONS,
    }
end
-- Classic Era's alcohol slot: one drink buff at a time, stacking with food (on
-- TBC the drinks count as food instead). Each drink's buff is its use-spell.
if features.isClassicEra then
    WhoDoesWhat.StatusBarChecks.alcohol = {
        nameKey = "CHECK_ALCOHOL",
        descriptionKey = "CHECK_ALCOHOL_TIP",
        icon = (GetItemIcon or C_Item.GetItemIconByID)(21151), -- Rumsey Rum Black Label
        itemSpells = WhoDoesWhat.AlcoholItems,
        colorRGB = { r = 0.80, g = 0.52, b = 0.20 },
        selfSupplied = true,
        defaultScope = "raid",
        -- Like the elixirs: nobody drinks one for you.
        hiddenOptions = {
            onlyManaUsers = true, onlyTanks = true, hunterPets = true,
            flagOutsideRaid = true,
        },
    }
end
-- Classic Era's elixir rows, one per stat (StatElixirItems) where TBC has
-- battle and guardian: each stat's elixirs and scrolls fill it, and each asks
-- only the raiders that stat is for (StatElixirWants, shared with the Buff
-- Checklist's slots). Matched by spell id like the TBC rows (`itemSpells`).
-- `statCategory` keeps them off the checklist's list of status checks: it
-- draws these as its own slots, with pickers.
local STAT_ELIXIR_ROWS = {
    { category = "strength", nameKey = "CHECK_ELIXIR_STRENGTH", item = 9206,
      color = { r = 0.78, g = 0.24, b = 0.20 } },
    { category = "agility", nameKey = "CHECK_ELIXIR_AGILITY", item = 9187,
      color = { r = 0.47, g = 0.72, b = 0.16 } },
    { category = "attackPower", nameKey = "CHECK_ELIXIR_ATTACK_POWER", item = 12460,
      color = { r = 0.85, g = 0.45, b = 0.12 } },
    { category = "twoPercent", nameKey = "CHECK_ELIXIR_TWO_PERCENT", item = 13452,
      color = { r = 0.60, g = 0.42, b = 0.25 } },
    { category = "protection", nameKey = "CHECK_ELIXIR_ARMOR", item = 13445,
      color = { r = 0.55, g = 0.55, b = 0.62 } },
    { category = "health", nameKey = "CHECK_ELIXIR_HEALTH", item = 3825,
      color = { r = 0.82, g = 0.37, b = 0.61 } },
    { category = "spellPower", nameKey = "CHECK_ELIXIR_SPELL_POWER", item = 13454,
      color = { r = 0.62, g = 0.36, b = 0.90 } },
    -- One bar for the school elixirs, which stack with each other: a raider
    -- counts once per school they want (a mage twice, for fire and frost), so
    -- its total can pass the raid's size. Each part is matched on its own.
    { category = "schoolPower", nameKey = "CHECK_ELIXIR_SCHOOL_POWER",
      item = features.isForever and 6373 or 21546,
      color = { r = 0.95, g = 0.38, b = 0.10 },
      parts = {
          { category = "firePower", nameKey = "CHECKLIST_STAT_FIRE_POWER" },
          { category = "shadowPower", nameKey = "CHECKLIST_STAT_SHADOW_POWER" },
          { category = "frostPower", nameKey = "CHECKLIST_STAT_FROST_POWER" },
      } },
    -- Forever's Cleric's Elixirs (StatElixirItems.healing); dropped elsewhere.
    { category = "healing", nameKey = "CHECK_ELIXIR_HEALING", item = 250333,
      color = { r = 0.95, g = 0.90, b = 0.55 }, forever = true },
    -- A double-up while a mage is here: Arcane Intellect covers it.
    { category = "intellect", nameKey = "CHECK_ELIXIR_INTELLECT", item = 9179,
      color = { r = 0.25, g = 0.55, b = 0.95 }, supersededBy = "intellect" },
    { category = "manaRegen", nameKey = "CHECK_ELIXIR_MANA_REGEN", item = 20007,
      color = { r = 0.20, g = 0.40, b = 0.85 } },
    { category = "flask", nameKey = "CHECK_FLASK", item = 13512,
      color = { r = 0.80, g = 0.70, b = 0.30 } },
    { category = "blastedLands", nameKey = "CHECK_ELIXIR_BLASTED_LANDS", item = 8410,
      color = { r = 0.70, g = 0.30, b = 0.25 } },
}
for i = #STAT_ELIXIR_ROWS, 1, -1 do
    local row = STAT_ELIXIR_ROWS[i]
    if row.forever and not features.isForever then
        table.remove(STAT_ELIXIR_ROWS, i)
    elseif row.category == "schoolPower" and features.isForever then
        -- Forever's own school elixirs
        row.parts[#row.parts + 1] =
            { category = "naturePower", nameKey = "CHECKLIST_STAT_NATURE_POWER" }
        row.parts[#row.parts + 1] =
            { category = "holyPower", nameKey = "CHECKLIST_STAT_HOLY_POWER" }
    end
end
if WhoDoesWhat.StatElixirItems then
    local function Physical(m)
        return m.classInfo.name == "Hunter" or WhoDoesWhat:WantsBattleShout(m)
    end
    local function Tank(m) return WhoDoesWhat:IsMarkedTank(m.name) end
    -- A caster damage role of one of `classes`; with no role marked, a mage
    -- or warlock is taken as one and anyone else isn't.
    local function CasterDps(classes)
        return function(m)
            if not classes[m.classInfo.name] or WhoDoesWhat:WantsBattleShout(m) then
                return false
            end
            local roleId = WhoDoesWhat:GetAssignedRole(m.name)
            local _, role
            if roleId then _, role = WhoDoesWhat:FindRoleById(roleId) end
            if role then return role.wowRole == "dps" end
            return m.classInfo.name == "Mage" or m.classInfo.name == "Warlock"
        end
    end
    WhoDoesWhat.StatElixirWants = {
        -- Melee only: hunters just as Survival (Forever) or Melee Hunter,
        -- the roles that want Battle Shout.
        strength = function(m) return WhoDoesWhat:WantsBattleShout(m) end,
        agility = Physical,
        attackPower = function(m)
            return (Physical(m) or Tank(m)) and not WhoDoesWhat:IsRangedHunter(m)
        end,
        twoPercent = function() return true end,
        protection = Tank,
        health = function() return true end,
        spellPower = CasterDps({
            Mage = true, Warlock = true, Priest = true, Druid = true,
            Shaman = true, Paladin = true,
        }),
        firePower = CasterDps({ Mage = true, Warlock = true }),
        shadowPower = CasterDps({ Warlock = true, Priest = true }),
        frostPower = CasterDps({ Mage = true }),
        -- Forever only: Elemental shamans and Balance druids.
        naturePower = CasterDps({ Shaman = true, Druid = true }),
        -- Forever only: Smite priests and Shockadins, not Shadow priests.
        holyPower = function(m)
            local roleId = WhoDoesWhat:GetAssignedRole(m.name)
            return roleId == "priest_smite" or roleId == "paladin_shockadin"
        end,
        -- A healer role; with no role marked, a priest is taken as one.
        healing = function(m)
            local roleId = WhoDoesWhat:GetAssignedRole(m.name)
            local _, role
            if roleId then _, role = WhoDoesWhat:FindRoleById(roleId) end
            if role then return role.wowRole == "healer" end
            return m.classInfo.name == "Priest"
        end,
        intellect = function(m) return not WhoDoesWhat.ManaExcludedClasses[m.classInfo.name] end,
        manaRegen = function(m) return not WhoDoesWhat.ManaExcludedClasses[m.classInfo.name] end,
        flask = function() return true end,
        -- One of the five suits every role.
        blastedLands = function() return true end,
    }
    local itemIcon = GetItemIcon or C_Item.GetItemIconByID
    for _, row in ipairs(STAT_ELIXIR_ROWS) do
        local items, parts, wants = {}, nil, WhoDoesWhat.StatElixirWants[row.category]
        for _, list in ipairs({
            WhoDoesWhat.ScrollItems[row.category] or {},
            WhoDoesWhat.StatElixirItems[row.category] or {},
        }) do
            for _, id in ipairs(list) do items[#items + 1] = id end
        end
        -- The check's own key matches any part (the grid's cell); each part is
        -- tracked under its own key too, which the bar counts.
        if row.parts then
            parts = {}
            for _, part in ipairs(row.parts) do
                local partItems = WhoDoesWhat.StatElixirItems[part.category] or {}
                for _, id in ipairs(partItems) do items[#items + 1] = id end
                parts[#parts + 1] = {
                    key = "elixir_" .. part.category, nameKey = part.nameKey,
                    itemSpells = partItems,
                    wants = WhoDoesWhat.StatElixirWants[part.category],
                }
            end
            wants = function(m)
                for _, part in ipairs(parts) do
                    if part.wants(m) then return true end
                end
                return false
            end
        end
        WhoDoesWhat.StatusBarChecks["elixir_" .. row.category] = {
            nameKey = row.nameKey,
            descriptionKey = "CHECK_STAT_ELIXIR_TIP",
            icon = itemIcon(row.item),
            itemSpells = items,
            parts = parts,
            supersededBy = row.supersededBy,
            statCategory = row.category,
            wants = wants,
            colorRGB = row.color,
            selfSupplied = true,
            defaultScope = "raid",
            hiddenOptions = {
                onlyManaUsers = true, onlyTanks = true, hunterPets = true,
                flagOutsideRaid = true,
            },
        }
    end
end
if not features.isClassicEra then
    WhoDoesWhat.StatusBarChecks.drumsUsed = {
        nameKey = "CHECK_DRUMS",
        descriptionKey = "CHECK_DRUMS_TIP",
        icon = 133854, -- INV_Misc_Ear_Human_01
        -- Two spells share the name; whichever this client has resolves it.
        auraSpellIds = {
            51120,  -- Tinnitus
            369770, -- Tinnitus
        },
        harmful = true,
        defaultNegative = true,
        defaultHideComplete = true,
        defaultHideColumnComplete = true,
        defaultSaturatedStyle = "check",
        colorRGB = { r = 0.78, g = 0.14, b = 0.10 },
        -- Everyone in the party counts: no Targets section.
        hiddenOptions = { onlyManaUsers = true, onlyTanks = true, hunterPets = true },
    }
end

-- The status bars' short form, for the clients with a bar per elixir (Classic
-- Era and Forever; nil elsewhere, and the bars then have no More bar). Folded,
-- each entry of StatusBarFolds draws its checks as one bar counting an elixir
-- per raider who wants it, and StatusBarFoldHidden's checks are left out.
-- `statKey` is what the merged bar's tooltip calls that elixir next to a name.
if WhoDoesWhat.StatElixirItems then
    local physical = WhoDoesWhat.StatusBarChecks.elixir_attackPower
    local caster = WhoDoesWhat.StatusBarChecks.elixir_spellPower
    local mana = WhoDoesWhat.StatusBarChecks.elixir_manaRegen
    local defense = WhoDoesWhat.StatusBarChecks.elixir_protection
    WhoDoesWhat.StatusBarFolds = {
        { key = "foldPhysical", nameKey = "FOLD_PHYSICAL",
          icon = physical.icon, colorRGB = physical.colorRGB, parts = {
              { key = "elixir_strength", statKey = "CHECKLIST_STAT_STRENGTH" },
              { key = "elixir_agility", statKey = "CHECKLIST_STAT_AGILITY" },
              { key = "elixir_attackPower", statKey = "CHECKLIST_STAT_ATTACK_POWER" },
          } },
        { key = "foldCaster", nameKey = "FOLD_CASTER",
          icon = caster.icon, colorRGB = caster.colorRGB, parts = {
              { key = "elixir_spellPower", statKey = "CHECKLIST_STAT_SPELL_POWER" },
              -- Names its own schools (Fire Power) rather than this.
              { key = "elixir_schoolPower", statKey = "CHECK_ELIXIR_SCHOOL_POWER" },
          } },
        { key = "foldMana",
          nameKey = features.isForever and "FOLD_HEALING_MANA" or "FOLD_MANA",
          icon = mana.icon, colorRGB = mana.colorRGB, parts = {
              { key = "elixir_healing", statKey = "CHECKLIST_STAT_HEALING" }, -- Forever only
              { key = "elixir_intellect", statKey = "CHECKLIST_STAT_INTELLECT" },
              { key = "elixir_manaRegen", statKey = "CHECKLIST_STAT_MANA_REGEN" },
          } },
        { key = "foldDefense", nameKey = "FOLD_DEFENSE",
          icon = defense.icon, colorRGB = defense.colorRGB, parts = {
              { key = "elixir_protection", statKey = "CHECKLIST_STAT_ARMOR" },
              { key = "elixir_health", statKey = "CHECKLIST_STAT_HEALTH" },
          } },
    }
    WhoDoesWhat.StatusBarFoldHidden = { elixir_blastedLands = true, alcohol = true }
end

-- No talent improves any raid buff on this client, so no check carries one:
-- every rank scan, provider list and "best available" option keys off it.
if not features.buffTalents then
    for _, definition in pairs(WhoDoesWhat.StatusBarChecks) do
        definition.improvedTalent = nil
        definition.requiredTalent = nil
    end
end

WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "thorns"
WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "food"
if WhoDoesWhat.StatusBarChecks.alcohol then
    WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "alcohol"
end
if WhoDoesWhat.ElixirItems then
    WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "battleElixir"
    WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "guardianElixir"
end
if WhoDoesWhat.StatElixirItems then
    for _, row in ipairs(STAT_ELIXIR_ROWS) do
        WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] =
            "elixir_" .. row.category
    end
end
if not features.isClassicEra then
    WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "sated"
    WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "drumsUsed"
end
WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "healthstone"
WhoDoesWhat.StatusBarCheckOrder[#WhoDoesWhat.StatusBarCheckOrder + 1] = "dead"

for _, key in ipairs(WhoDoesWhat.StatusBarCheckOrder) do
    local definition = WhoDoesWhat.StatusBarChecks[key]
    if definition.defaultEnabled == nil then definition.defaultEnabled = true end
    if definition.gridOptionDisabled then
        definition.defaultGrid = false
    elseif definition.defaultGrid == nil then
        definition.defaultGrid = true
    end
end

-- Which per-check options a check offers, in one place: the Buff Tracking
-- options panel shows exactly these, and GetStatusBarCheckOptions ignores a
-- saved value for any option a check does not offer, so nothing can apply that
-- cannot be seen. Options missing from this table (bar, grid, scope) are
-- offered by every check.
--
-- Each rule:
--   offered   function(definition): whether the check has the option at all.
--             A definition can also opt out of any option by name through its
--             `hiddenOptions`.
--   parent    another option this one refines: shown only while that one is
--             shown and switched on.
--   shown     function(definition, options): whether it is worth showing given
--             the check's other current options. Settings-page only; the
--             saved value is kept while it is out of view.
--   aliases   older saved keys for the same setting, ignored along with it.
--
-- A custom check (one with `customOptions`) replaces the coverage options with
-- its own short list, which is why most rules start from Coverage.
local function Coverage(definition) return not definition.customOptions end
local function CustomStack(name)
    return function(definition) return definition.customOptions == name end
end
local function HasClass(_, options) return options.requiredClass ~= false end
local function Positive(_, options) return not options.negative end
local function HasGrid(definition)
    return Coverage(definition) and not definition.gridOptionDisabled
end
local function HasImprovedTalent(definition)
    return Coverage(definition) and definition.improvedTalent ~= nil
end

WhoDoesWhat.StatusBarOptionRules = {
    display = { offered = Coverage },
    barColor = { offered = Coverage, aliases = { "backgroundColor", "background" } },
    -- Every built-in check already names its class. Kept for custom checks,
    -- which set `requiredClassOption` to let the player pick one.
    requiredClass = {
        offered = function(definition)
            return Coverage(definition) and definition.requiredClassOption == true
        end,
    },
    combinePaladinBars = {
        offered = function(definition) return definition.perPaladinRows == true end,
    },
    bestAvailable = { offered = HasImprovedTalent, aliases = { "includeUnimproved" } },
    anyInCombat = { offered = HasImprovedTalent, parent = "bestAvailable" },
    -- What matters is who cast it, not how well, so any positive check.
    flagOutsideRaid = { offered = Coverage, shown = Positive },
    -- Keyed on the check's class; a self-supplied check (food) is always
    -- your own job, so it offers the glow without one.
    responsibleGlow = {
        offered = Coverage,
        shown = function(definition, options)
            return Positive(definition, options)
                and (HasClass(definition, options) or definition.selfSupplied)
        end,
    },
    -- Only where the class cannot all cast it (`requiredTalent`, Divine Spirit).
    offspecResponsible = {
        offered = function(definition)
            return Coverage(definition) and definition.requiredTalent ~= nil
        end,
        parent = "responsibleGlow",
    },
    -- Only where the check asks for it: "most of them have it" suits a
    -- raid-wide cast, not a buff applied one raider at a time.
    partialGlow = { offered = function(definition) return definition.partialGlow == true end },
    partialGlowOnlyClass = {
        offered = function(definition) return definition.partialGlow == true end,
        parent = "partialGlow", shown = HasClass,
    },
    hideBarUnavailable = { offered = Coverage, shown = HasClass },
    hideColumnUnavailable = { offered = HasGrid, shown = HasClass },
    negative = { offered = Coverage },
    hideComplete = { offered = Coverage },
    saturatedStyle = {
        offered = Coverage,
        shown = function(_, options) return options.negative end,
    },
    hideColumnComplete = { offered = HasGrid },
    onlyManaUsers = { offered = Coverage },
    onlyTanks = { offered = Coverage },
    hunterPets = {
        offered = function(definition)
            return features.petBuffs and Coverage(definition)
        end,
    },

    hideWhenSynced = { offered = CustomStack("pallyPower"), aliases = { "onlyDesynced" } },
    hideWhenInactive = { offered = CustomStack("pallyPower") },
    assignmentIssuesGlow = { offered = CustomStack("pallyPower") },

    hideWhenClear = { offered = CustomStack("actionItems") },
    hideWhenSolo = { offered = CustomStack("actionItems") },
    hideWhenNotYours = { offered = CustomStack("actionItems") },
    actionItemsGlow = { offered = CustomStack("actionItems") },
}

-- Whether a check has an option at all, whatever its other options are.
function WhoDoesWhat:StatusBarOptionOffered(definition, option)
    if definition.hiddenOptions and definition.hiddenOptions[option] then
        return false
    end
    local rule = self.StatusBarOptionRules[option]
    return not rule or not rule.offered or rule.offered(definition)
end

-- Whether the settings page should show an option for this check right now.
function WhoDoesWhat:StatusBarOptionShown(key, option)
    local definition = self.StatusBarChecks[key]
    if not definition or not self:StatusBarOptionOffered(definition, option) then
        return false
    end
    local rule = self.StatusBarOptionRules[option]
    if not rule then return true end
    local options = self:GetStatusBarCheckOptions(key)
    if rule.parent and not (options[rule.parent]
        and self:StatusBarOptionShown(key, rule.parent)) then
        return false
    end
    return not rule.shown or rule.shown(definition, options) and true or false
end

-- Resolved check options per key, and the resolved order list.
--
-- Both are pure functions of saved settings plus the static definitions, but
-- resolving one set of options walks ~25 defaulting branches and loops
-- self.Classes to validate requiredClass -- and the status view asks for them
-- around twenty times per repaint, at up to 10Hz in a 40-man.
--
-- Invalidated explicitly rather than per frame, because there is exactly one
-- writer (StoreStatusBuffOption in Views/Settings/BuffTrackingSettings.lua) and a settings edit has
-- to show up in the same frame it is made. Anything that ever writes these
-- settings outside that funnel must call InvalidateStatusBarCheckCache.
--
-- Both are handed out shared, so callers must treat them as read-only. They
-- all do: every caller reads fields or iterates, none assigns or reorders.
local statusOptionsCache, statusOrderCache = {}, nil

function WhoDoesWhat:InvalidateStatusBarCheckCache()
    wipe(statusOptionsCache)
    statusOrderCache = nil
end

-- Saved order is a full list, so a check this version added isn't in it. Such
-- a key lands directly after whichever check precedes it in the default order
-- above, rather than at the end: a new bar the default order puts under
-- Fortitude belongs under Fortitude for someone who reordered their rows too,
-- and appending it to the bottom of their list hid it below the row they were
-- most likely to compare it against. Falls back to the end when the neighbour
-- it follows isn't in the saved list either.
function WhoDoesWhat:GetStatusBarCheckOrder()
    if statusOrderCache then return statusOrderCache end
    local saved = self.db.profile.settings.statusBarOrder
    local order, seen = {}, {}
    for _, key in ipairs(saved or {}) do
        if self.StatusBarChecks[key] and not seen[key] then
            order[#order + 1] = key
            seen[key] = true
        end
    end
    for index, key in ipairs(self.StatusBarCheckOrder) do
        if not seen[key] then
            local after, at = self.StatusBarCheckOrder[index - 1], nil
            for position, existing in ipairs(order) do
                if existing == after then
                    at = position
                    break
                end
            end
            table.insert(order, (at or #order) + 1, key)
            seen[key] = true
        end
    end
    statusOrderCache = order
    return order
end

function WhoDoesWhat:GetStatusBarCheckOptions(key)
    local cached = statusOptionsCache[key]
    if cached then return cached end
    local definition = self.StatusBarChecks[key]
    if not definition then return nil end
    local all = self.db.profile.settings.statusBarChecks
    local saved = all and all[key] or {}
    -- An option this check does not offer resolves to its default: a value
    -- saved before it stopped being offered would otherwise keep applying with
    -- no way to see or change it. See StatusBarOptionRules.
    local offered = {}
    for option, value in pairs(saved) do offered[option] = value end
    for option, rule in pairs(self.StatusBarOptionRules) do
        if not self:StatusBarOptionOffered(definition, option) then
            offered[option] = nil
            for _, alias in ipairs(rule.aliases or {}) do offered[alias] = nil end
        end
    end
    saved = offered
    local bar = saved.bar
    if bar == nil then bar = saved.enabled end -- old settings-page key
    if bar == nil then bar = definition.defaultEnabled end
    local grid = saved.grid
    if grid == nil then grid = definition.defaultGrid == true end
    if definition.gridOptionDisabled then grid = false end
    local hunterPets = saved.hunterPets
    if hunterPets == nil then hunterPets = definition.defaultHunterPets == true end
    local onlyManaUsers = saved.onlyManaUsers
    if onlyManaUsers == nil then
        onlyManaUsers = definition.defaultOnlyManaUsers == true
    end
    local onlyTanks = saved.onlyTanks
    if onlyTanks == nil then onlyTanks = definition.defaultOnlyTanks == true end
    local negative = saved.negative
    if negative == nil then negative = definition.defaultNegative == true end
    local bestAvailable = saved.bestAvailable
    if bestAvailable == nil and saved.includeUnimproved ~= nil then
        bestAvailable = not saved.includeUnimproved
    end
    if bestAvailable == nil then bestAvailable = true end
    -- Sub-option of "best available". Once the pull is under way -- or in a
    -- battleground, where the roster is strangers and rebuffing is a luxury --
    -- a weaker buff is the answer, so the check stops asking for the best one.
    local anyInCombat = saved.anyInCombat
    if anyInCombat == nil then anyInCombat = true end
    -- A buff cast by somebody outside the raid is stripped the moment a boss
    -- is pulled, so by default it counts as missing however good it looked.
    -- Nonsense on a debuff, and inert in a party or a dungeon. Off outright
    -- where a check hides the option (food, elixirs: you supply your own).
    local flagOutsideRaid = saved.flagOutsideRaid ~= false
        and self:StatusBarOptionOffered(definition, "flagOutsideRaid")
    local requiredClass = saved.requiredClass
    if requiredClass == nil then requiredClass = definition.className or false end
    if requiredClass then
        local valid
        for _, classInfo in ipairs(self.Classes) do
            if classInfo.name == requiredClass then
                valid = true
                break
            end
        end
        if not valid then requiredClass = definition.className or false end
    end
    local barColor = saved.barColor
    if barColor == nil then barColor = saved.backgroundColor end
    if barColor == false then
        barColor = nil
    elseif type(barColor) ~= "table" or type(barColor.r) ~= "number"
        or type(barColor.g) ~= "number"
        or type(barColor.b) ~= "number" then
        barColor = nil
        local legacy = self.StatusBarBackgrounds[saved.background]
        if legacy then barColor = legacy.colorRGB end
    end
    local display = saved.display
    if display ~= "percent" and display ~= "missing" and display ~= "fraction"
        and display ~= "applied" then display = "default" end
    local hideBarUnavailable = requiredClass
        and saved.hideBarUnavailable ~= false or false
    local hideColumnUnavailable = requiredClass
        and saved.hideColumnUnavailable ~= false or false
    local hideComplete = saved.hideComplete
    if hideComplete == nil then
        hideComplete = definition.defaultHideComplete == true
    end
    local hideColumnComplete = saved.hideColumnComplete
    if hideColumnComplete == nil then
        hideColumnComplete = definition.defaultHideColumnComplete == true
    end
    local saturatedStyle = saved.saturatedStyle
    if saturatedStyle ~= "hide" and saturatedStyle ~= "x"
        and saturatedStyle ~= "check" then
        saturatedStyle = definition.defaultSaturatedStyle or "check"
    end
    local hideWhenSynced = saved.hideWhenSynced
    if hideWhenSynced == nil then
        hideWhenSynced = saved.onlyDesynced == true
    end
    local hideWhenInactive = saved.hideWhenInactive
    if hideWhenInactive == nil then hideWhenInactive = true end
    -- Action Items' pair, mirroring the two above: whether a clear list still
    -- gets a row, and whether the row survives being ungrouped (where there is
    -- nothing to check and never will be until you join something).
    local hideWhenClear = saved.hideWhenClear == true
    local hideWhenSolo = saved.hideWhenSolo
    if hideWhenSolo == nil then hideWhenSolo = true end
    -- Default ON: a raider with no rights over anyone's role but their own
    -- can't act on a list of other people's, so by default they aren't shown
    -- one. Off restores the honest-count-without-a-glow behaviour.
    local hideWhenNotYours = saved.hideWhenNotYours ~= false
    -- Only offered on class-based and self-supplied checks (see
    -- responsibleGlow in hiddenOptions and selfSupplied above); the status
    -- view still decides whether the local player is the one on the hook.
    local responsibleGlow = saved.responsibleGlow ~= false
    -- Sub-option of the one above, and only on a check whose class cannot all
    -- cast it (`requiredTalent` -- Divine Spirit). On, a priest carrying the
    -- talent in their inactive spec alone is still the one being asked: a
    -- respec is a real answer where nobody else in the raid has it at all.
    -- Off, only the spec they are actually in counts.
    local offspecResponsible = saved.offspecResponsible ~= false
    -- The other glow rule, offered only where a check opts in (`partialGlow`
    -- in this file): fires on the last few stragglers rather than on any gap
    -- at all. Its "only as <class>" sub-option is off by default -- everyone
    -- benefits from seeing that a lust missed people, only a shaman can fix
    -- it, and which of those you want is a matter of taste.
    local partialGlow = saved.partialGlow ~= false
    local partialGlowOnlyClass = saved.partialGlowOnlyClass == true
    -- Shared, so callers must treat it as read-only (they all do -- every one
    -- reads fields off it and none assigns).
    local options = {
        bar = bar,
        grid = grid,
        scope = saved.scope or definition.defaultScope or "always",
        display = display,
        hideComplete = hideComplete,
        hideColumnComplete = hideColumnComplete,
        bestAvailable = bestAvailable,
        flagOutsideRaid = flagOutsideRaid,
        anyInCombat = anyInCombat,
        onlyManaUsers = onlyManaUsers,
        onlyTanks = onlyTanks,
        hunterPets = hunterPets,
        negative = negative,
        saturatedStyle = saturatedStyle,
        requiredClass = requiredClass,
        hideBarUnavailable = hideBarUnavailable,
        hideColumnUnavailable = hideColumnUnavailable,
        barColor = barColor,
        combinePaladinBars = saved.combinePaladinBars == true,
        responsibleGlow = responsibleGlow,
        offspecResponsible = offspecResponsible,
        partialGlow = partialGlow,
        partialGlowOnlyClass = partialGlowOnlyClass,
        hideWhenSynced = hideWhenSynced,
        hideWhenInactive = hideWhenInactive,
        assignmentIssuesGlow = saved.assignmentIssuesGlow ~= false,
        hideWhenClear = hideWhenClear,
        hideWhenSolo = hideWhenSolo,
        hideWhenNotYours = hideWhenNotYours,
        actionItemsGlow = saved.actionItemsGlow ~= false,
    }
    statusOptionsCache[key] = options
    return options
end

-- Warlock raid curses metadata, using the highest rank available on this
-- client. Classic Era keeps Curse of Shadow separate; TBC and Forever fold its
-- schools into Curse of the Elements.
local curseSpellIds = features.warlockCurseSpellIds
WhoDoesWhat.WarlockCurses = {
    reck = {
        icon = "Interface\\Icons\\Spell_Shadow_UnholyStrength",
        name_shortKey = "CURSE_RECKLESSNESS_SHORT",
        name_longKey = "CURSE_RECKLESSNESS",
        name_longSpell = curseSpellIds.reck,
        spellId = curseSpellIds.reck
    },
    elements = {
        icon = "Interface\\Icons\\Spell_Shadow_ChillTouch",
        name_shortKey = "CURSE_ELEMENTS_SHORT",
        name_longKey = "CURSE_ELEMENTS",
        name_longSpell = curseSpellIds.elements,
        spellId = curseSpellIds.elements
    }
}
if curseSpellIds.shadow then
    WhoDoesWhat.WarlockCurses.shadow = {
        icon = "Interface\\Icons\\Spell_Shadow_CurseOfAchimonde",
        name_shortKey = "CURSE_SHADOW_SHORT",
        name_longKey = "CURSE_SHADOW",
        name_longSpell = curseSpellIds.shadow,
        spellId = curseSpellIds.shadow,
    }
end
WhoDoesWhat.WarlockCurses.tongues = {
    icon = "Interface\\Icons\\Spell_Shadow_CurseOfTounges",
    name_longKey = "CURSE_TONGUES",
    name_longSpell = curseSpellIds.tongues,
    spellId = curseSpellIds.tongues,
}

-- The Debuffs section's non-curse boss debuffs, shaped like the curse
-- records. demoRoar is the druid's take on demoShout's slot.
local debuffSpellIds = features.raidDebuffSpellIds
local function DebuffRecord(icon, nameKey, spellId)
    return { icon = icon, name_longKey = nameKey, name_longSpell = spellId, spellId = spellId }
end
WhoDoesWhat.RaidDebuffs = {
    huntersMark = DebuffRecord("Interface\\Icons\\Ability_Hunter_SniperShot",
        "HUNTERS_MARK", debuffSpellIds.huntersMark),
    scorpidSting = DebuffRecord("Interface\\Icons\\Ability_Hunter_CriticalShot",
        "SCORPID_STING", debuffSpellIds.scorpidSting),
    demoShout = DebuffRecord("Interface\\Icons\\Ability_Warrior_WarCry",
        "DEMORALIZING_SHOUT", debuffSpellIds.demoShout),
    demoRoar = DebuffRecord("Interface\\Icons\\Ability_Druid_DemoralizingRoar",
        "DEMORALIZING_ROAR", debuffSpellIds.demoRoar),
    thunderClap = DebuffRecord("Interface\\Icons\\Spell_Nature_ThunderClap",
        "THUNDER_CLAP", debuffSpellIds.thunderClap),
    judgementWisdom = DebuffRecord("Interface\\Icons\\Spell_Holy_RighteousnessAura",
        "JUDGEMENT_WISDOM", debuffSpellIds.judgementWisdom),
}

-- Forever's druid stand-in for Curse of Recklessness (ClientFeatures says
-- why); nil elsewhere. Shaped like a curse record so the same fields read.
local faerieFireSpellId = features.faerieFireSpellId
WhoDoesWhat.FaerieFire = faerieFireSpellId and {
    icon = "Interface\\Icons\\Spell_Nature_FaerieFire",
    name_longKey = "FAERIE_FIRE",
    name_longSpell = faerieFireSpellId,
    spellId = faerieFireSpellId,
} or nil

-- Shaman totems for the Totems section, one list per element in the order the
-- totem bar shows them. Each list is in priority order: Auto gives a shaman
-- the first totem that fits (Assignments' AutoAssignTotems says what fits).
--   key          stable id, stored on the board and synced
--   melee        only melee want it (Auto skips it for a party with none)
--   situational  a fight-specific pick (resistances, cleansing): never Auto's
--   requiresRole the shaman must hold this role for Auto to pick it
--   raidWide     reaches every raider within 30 yards, not just the party
--                (Forever; ClientFeatures.raidWideTotems), so one per spot
--                is enough and a second copy is wasted
--   blocks       a buff that can't sit beside this one (Windfury Totem and
--                Flametongue Totem are both weapon procs)
-- Totems this client doesn't have (no spell id) are left out.
local totemSpellIds = features.shamanTotemSpellIds
local raidWideTotems = features.raidWideTotems
WhoDoesWhat.TotemElements = { "earth", "fire", "water", "air" }
WhoDoesWhat.TotemElementInfo = {
    earth = { nameKey = "TOTEM_ELEMENT_EARTH", icon = "Interface\\Icons\\INV_Elemental_Primal_Earth" },
    fire = { nameKey = "TOTEM_ELEMENT_FIRE", icon = "Interface\\Icons\\INV_Elemental_Primal_Fire" },
    water = { nameKey = "TOTEM_ELEMENT_WATER", icon = "Interface\\Icons\\INV_Elemental_Primal_Water" },
    air = { nameKey = "TOTEM_ELEMENT_AIR", icon = "Interface\\Icons\\INV_Elemental_Primal_Air" },
}
do
    local byElement = {
        earth = {
            { key = "strengthOfEarth", icon = "Interface\\Icons\\Spell_Nature_EarthBindTotem",
                nameKey = "TOTEM_STRENGTH_OF_EARTH", melee = true },
            { key = "stoneskin", icon = "Interface\\Icons\\Spell_Nature_StoneSkinTotem",
                nameKey = "TOTEM_STONESKIN" },
            { key = "tremor", icon = "Interface\\Icons\\Spell_Nature_TremorTotem",
                nameKey = "TOTEM_TREMOR", situational = true },
        },
        fire = {
            { key = "totemOfWrath", icon = "Interface\\Icons\\Spell_Fire_TotemOfWrath",
                nameKey = "TOTEM_WRATH", requiresRole = "shaman_ele" },
            { key = "searing", icon = "Interface\\Icons\\Spell_Fire_SearingTotem",
                nameKey = "TOTEM_SEARING" },
            { key = "flametongue", icon = "Interface\\Icons\\Spell_Nature_GuardianWard",
                nameKey = "TOTEM_FLAMETONGUE", melee = true, blocks = "windfury" },
            { key = "frostResistance", icon = "Interface\\Icons\\Spell_FrostResistanceTotem_01",
                nameKey = "TOTEM_FROST_RESISTANCE", situational = true },
            { key = "magma", icon = "Interface\\Icons\\Spell_Fire_SelfDestruct",
                nameKey = "TOTEM_MAGMA", situational = true },
        },
        water = {
            { key = "manaSpring", icon = "Interface\\Icons\\Spell_Nature_ManaRegenTotem",
                nameKey = "TOTEM_MANA_SPRING" },
            { key = "healingStream", icon = "Interface\\Icons\\INV_Spear_04",
                nameKey = "TOTEM_HEALING_STREAM" },
            { key = "fireResistance", icon = "Interface\\Icons\\Spell_FireResistanceTotem_01",
                nameKey = "TOTEM_FIRE_RESISTANCE", situational = true },
            { key = "poisonCleansing", icon = "Interface\\Icons\\Spell_Nature_PoisonCleansingTotem",
                nameKey = "TOTEM_POISON_CLEANSING", situational = true },
            { key = "diseaseCleansing", icon = "Interface\\Icons\\Spell_Nature_DiseaseCleansingTotem",
                nameKey = "TOTEM_DISEASE_CLEANSING", situational = true },
        },
        air = {
            { key = "windfury", icon = "Interface\\Icons\\Spell_Nature_Windfury",
                nameKey = "TOTEM_WINDFURY", melee = true, blocks = "flametongue" },
            { key = "graceOfAir", icon = "Interface\\Icons\\Spell_Nature_InvisibilityTotem",
                nameKey = "TOTEM_GRACE_OF_AIR", melee = true },
            { key = "wrathOfAir", icon = "Interface\\Icons\\Spell_Nature_SlowingTotem",
                nameKey = "TOTEM_WRATH_OF_AIR" },
            { key = "tranquilAir", icon = "Interface\\Icons\\Spell_Nature_Brilliance",
                nameKey = "TOTEM_TRANQUIL_AIR" },
            { key = "natureResistance", icon = "Interface\\Icons\\Spell_Nature_NatureResistanceTotem",
                nameKey = "TOTEM_NATURE_RESISTANCE", situational = true },
            { key = "grounding", icon = "Interface\\Icons\\Spell_Nature_GroundingTotem",
                nameKey = "TOTEM_GROUNDING", situational = true },
            { key = "windwall", icon = "Interface\\Icons\\Spell_Nature_EarthBind",
                nameKey = "TOTEM_WINDWALL", situational = true },
        },
    }
    local totems, list = {}, {}
    for _, element in ipairs(WhoDoesWhat.TotemElements) do
        totems[element] = {}
        for _, record in ipairs(byElement[element]) do
            local spellId = totemSpellIds[record.key]
            if spellId then
                record.element = element
                record.spellId = spellId
                record.nameSpell = spellId
                record.raidWide = raidWideTotems[record.key] or nil
                totems[element][#totems[element] + 1] = record
                list[#list + 1] = record
            end
        end
    end
    -- element -> priority-ordered records; TotemByKey for lookups by stored key.
    WhoDoesWhat.ShamanTotems = totems
    WhoDoesWhat.ShamanTotemList = list
    WhoDoesWhat.TotemByKey = {}
    for _, record in ipairs(list) do WhoDoesWhat.TotemByKey[record.key] = record end
end

-- nil where the client has no Improved Healthstone; every healthstone feature
-- (scan, sync, header icons, tooltips) checks this table first.
local healthstoneClient = WhoDoesWhat.ClientFeatures.warlockHealthstone
WhoDoesWhat.WarlockHealthstone = healthstoneClient and {
    icon = "Interface\\Icons\\INV_Stone_04",
    talent = "Improved Healthstone",
    maxRank = 2,
    nameKey = healthstoneClient.nameKey,
    lifeByTalentRank = healthstoneClient.lifeByTalentRank,
    talentRankByItemId = healthstoneClient.talentRankByItemId,
} or nil

-- TBC crowd-control spells offered by the CC Assignments section, listed in
-- class order (the dropdown draws a divider on each class change). spellId is
-- the max TBC rank and is the single source of truth for a spell: it drives
-- both the hover tooltip and the icon (resolved at runtime via GetSpellIcon),
-- so a wrong id shows up as a "?" instead of a plausible-looking mistake.
-- `id` is the stable DB key -- renaming a spell must never orphan saved data.
--
-- Deliberately omitted: AoE fears (Psychic Scream, Howl of Terror,
-- Intimidating Shout) and short stuns/interrupts (Hammer of Justice, Gouge,
-- Counterspell) -- they're not the kind of thing you assign a target to.
-- Shamans have no assignable CC in TBC.
local ccSpells = {
    { id = "polymorph",   nameKey = "CC_POLYMORPH", class = "Mage",    spellId = 12826 }, -- Rank 4
    { id = "banish",      nameKey = "CC_BANISH", class = "Warlock", spellId = 18647 }, -- Rank 2
    { id = "fear",        nameKey = "CC_FEAR", class = "Warlock", spellId = 6215 },  -- Rank 3
    { id = "seduction",   nameKey = "CC_SEDUCTION", class = "Warlock", spellId = 6358 },  -- Succubus pet ability
    { id = "enslave",     nameKey = "CC_ENSLAVE_DEMON", class = "Warlock", spellId = 11726 }, -- Rank 3
    { id = "shackle",     nameKey = "CC_SHACKLE_UNDEAD", class = "Priest",  spellId = 10955 }, -- Rank 3
    { id = "mindcontrol", nameKey = "CC_MIND_CONTROL", class = "Priest",  spellId = 10912 }, -- Rank 3
    { id = "cyclone",     nameKey = "CC_CYCLONE", class = "Druid",   spellId = 33786 },
    { id = "hibernate",   nameKey = "CC_HIBERNATE", class = "Druid",   spellId = 18658 }, -- Rank 3
    { id = "roots",       nameKey = "CC_ENTANGLING_ROOTS", class = "Druid",  spellId = 26989 }, -- Rank 7
    { id = "freezetrap",  nameKey = "CC_FREEZING_TRAP", class = "Hunter",  spellId = 14311 }, -- Rank 3
    { id = "wyvern",      nameKey = "CC_WYVERN_STING", class = "Hunter",  spellId = 27068 }, -- Rank 4
    { id = "scatter",     nameKey = "CC_SCATTER_SHOT", class = "Hunter",  spellId = 19503 },
    { id = "sap",         nameKey = "CC_SAP", class = "Rogue",   spellId = 11297 }, -- Rank 3
    { id = "blind",       nameKey = "CC_BLIND", class = "Rogue",   spellId = 2094 },
    { id = "kidneyshot",  nameKey = "CC_KIDNEY_SHOT", class = "Rogue",   spellId = 8643 },  -- Rank 2
    { id = "turnundead",  nameKey = "CC_TURN_UNDEAD", class = "Paladin", spellId = 10326 }, -- Rank 3
    { id = "repentance",  nameKey = "CC_REPENTANCE", class = "Paladin", spellId = 20066 },
    { id = "disarm",      nameKey = "CC_DISARM", class = "Warrior", spellId = 676 },
}

WhoDoesWhat.CCSpells = {}
for _, spell in ipairs(ccSpells) do
    if not features.excludedCCSpells[spell.id] then
        spell.spellId = features.ccSpellIds[spell.id] or spell.spellId
        spell.nameSpell = spell.spellId -- the spellbook's name (ClientText)
        WhoDoesWhat.CCSpells[#WhoDoesWhat.CCSpells + 1] = spell
    end
end

-- Fast lookup for a CC spell by its stable id. Built at load: the list never
-- changes at runtime, so this needs no init hook.
WhoDoesWhat.CCSpellsById = {}
for _, spell in ipairs(WhoDoesWhat.CCSpells) do
    WhoDoesWhat.CCSpellsById[spell.id] = spell
end

-- Icon for a spell id, taken from the client's own spell data so one id drives
-- both a row's icon and its tooltip. Returns the "?" icon when this client
-- doesn't know the id, which makes a bad id visible rather than silent.
function WhoDoesWhat:GetSpellIcon(spellId)
    local tex = spellId and GetSpellTexture and GetSpellTexture(spellId)
    return tex or 134400 -- INV_Misc_QuestionMark
end

-- Raid target markers in skull-first order (the order tanks usually claim
-- them). index is the client's raid target index (SetRaidTarget /
-- UI-RaidTargetingIcon_<index> texture).
WhoDoesWhat.RaidTargetMarkers = {
    { index = 8, nameKey = "MARKER_SKULL" },
    { index = 7, nameKey = "MARKER_CROSS" },
    { index = 6, nameKey = "MARKER_SQUARE" },
    { index = 5, nameKey = "MARKER_MOON" },
    { index = 4, nameKey = "MARKER_TRIANGLE" },
    { index = 3, nameKey = "MARKER_DIAMOND" },
    { index = 2, nameKey = "MARKER_CIRCLE" },
    { index = 1, nameKey = "MARKER_STAR" },
}

-- Basic WoW Roles Metadata with dual icon choices. blizzRole is the client's
-- role token (UnitGroupRolesAssigned / GetMicroIconForRole vocabulary).
WhoDoesWhat.BasicWowRoles = {
    dps = {
        nameKey = "WOW_ROLE_DPS",
        blizzRole = "DAMAGER",
        iconType1 = "Interface\\Icons\\INV_Sword_39",
        iconIdType1 = 132415,
        iconType2 = "Interface\\Icons\\Spell_Fire_Firebolt",
        iconIdType2 = 135804
    },
    tank = {
        nameKey = "WOW_ROLE_TANK",
        blizzRole = "TANK",
        iconType1 = "Interface\\Icons\\INV_Shield_06",
        iconIdType1 = 134944,
        iconType2 = "Interface\\Icons\\Ability_Warrior_DefensiveStance",
        iconIdType2 = 132341
    },
    healer = {
        nameKey = "WOW_ROLE_HEALER",
        blizzRole = "HEALER",
        iconType1 = "Interface\\Icons\\Spell_Holy_LayOnHands",
        iconIdType1 = 135928,
        iconType2 = "Interface\\Icons\\Spell_Holy_HealingFocus",
        iconIdType2 = 135914
    }
}

-- Inline texture-escape markup for a wow role ("dps"/"tank"/"healer"): the
-- client's micro role atlas icons (shield/plus/sword, as seen in the default
-- Set Role menu). Falls back to our icon files if the atlas API is missing.
function WhoDoesWhat:GetWowRoleIconMarkup(key, size)
    local meta = self.BasicWowRoles[key]
    if not meta then return "" end
    size = size or 14
    if GetMicroIconForRole and CreateAtlasMarkup then
        return CreateAtlasMarkup(GetMicroIconForRole(meta.blizzRole), size, size)
    end
    return "|T" .. meta.iconType1 .. ":" .. size .. ":" .. size .. ":0:0|t"
end

-- Texture twin of GetWowRoleIconMarkup, for status checks that draw their icon
-- into a texture rather than a string. A check may name a `wowRoleIcon` to wear
-- the client's micro role atlas -- the same shield/plus/sword the group-role
-- dropdowns use -- instead of an icon file. Atlas art is already trimmed, so
-- only the file path takes the usual inset TexCoord; the reset matters because
-- one shared texture (the options panel's header) switches between checks.
function WhoDoesWhat:ApplyStatusCheckIcon(texture, definition)
    local meta = definition.wowRoleIcon
        and self.BasicWowRoles[definition.wowRoleIcon]
    if meta and GetMicroIconForRole and texture.SetAtlas then
        texture:SetAtlas(GetMicroIconForRole(meta.blizzRole))
        return
    end
    texture:SetTexture(definition.icon)
    texture:SetTexCoord(0.07, 0.93, 0.07, 0.93)
end

-- ---------------------------------------------------------------------------
-- Role icons
--
-- A role's `icon` is normally a texture (FileDataID or path). A custom role may
-- instead pick one of the client's micro role icons -- the same shield/plus/
-- sword the group-role dropdowns wear -- which are ATLASES, not files, and so
-- cannot be handed to SetTexture or to a |T...|t escape. Those are stored as
-- the string "role:tank" / "role:healer" / "role:dps" and resolved through the
-- two helpers below, which fall back to our own icon files on a client without
-- the atlas API (the same fallback GetWowRoleIconMarkup makes).
--
-- Anything that draws a role icon must go through these rather than touching
-- `icon` directly, or a role wearing a micro icon renders blank.
-- ---------------------------------------------------------------------------

local ROLE_ICON_PREFIX = "role:"

-- The wow-role key behind a "role:*" icon, or nil for an ordinary texture.
function WhoDoesWhat:RoleIconKey(icon)
    if type(icon) ~= "string" then return nil end
    local key = icon:match("^" .. ROLE_ICON_PREFIX .. "(%a+)$")
    return key and self.BasicWowRoles[key] and key or nil
end

function WhoDoesWhat:MakeRoleIcon(wowRoleKey)
    return ROLE_ICON_PREFIX .. wowRoleKey
end

-- Inline markup for a role icon, whichever kind it is.
function WhoDoesWhat:RoleIconMarkup(icon, size)
    if not icon then return "" end
    size = size or 14
    local key = self:RoleIconKey(icon)
    if key then return self:GetWowRoleIconMarkup(key, size) end
    return "|T" .. icon .. ":" .. size .. ":" .. size .. ":0:0|t"
end

-- Draw a role icon into a texture. Atlas art is already trimmed, so the usual
-- inset TexCoord is reset for it -- pooled row textures switch between kinds.
function WhoDoesWhat:SetRoleIconTexture(texture, icon)
    local key = self:RoleIconKey(icon)
    local meta = key and self.BasicWowRoles[key]
    if meta and GetMicroIconForRole and texture.SetAtlas then
        texture:SetAtlas(GetMicroIconForRole(meta.blizzRole))
        return
    end
    texture:SetTexCoord(0, 1, 0, 1)
    texture:SetTexture(meta and meta.iconIdType1 or icon)
end

-- Canonical full ordering of all six paladin buffs. Partial PaladinBuffDefaults
-- orders are backfilled from this before default bans move below the divider,
-- and the main assignments view lists its buff rows in this order.
WhoDoesWhat.CanonicalBuffOrder = { "salv", "kings", "might", "wisdom", "light", "sanctuary" }

-- Blessings placed below the role editor's END divider by default. Blizzard-
-- role bans also cover custom roles; role-id bans capture class/spec defaults.
-- Users can promote any of these above the divider in a saved customization.
WhoDoesWhat.PaladinBuffBansByWowRole = {
    tank = { salv = true },
}
WhoDoesWhat.PaladinBuffBansByRole = {
    warrior_fury = { wisdom = true },
    warrior_arms = { wisdom = true },
    warrior_prot = { wisdom = true },
    rogue_combat = { wisdom = true },
    rogue_assassin = { wisdom = true },
    rogue_sub = { wisdom = true },
    paladin_holy = { might = true },
    priest_disc = { might = true },
    priest_holy = { might = true },
    priest_shadow = { might = true },
    priest_smite = { might = true },
    paladin_shockadin = { might = true },
    shaman_ele = { might = true },
    shaman_resto = { might = true },
    mage_arcane = { might = true },
    mage_fire = { might = true },
    mage_frost = { might = true },
    mage_tank = { might = true },
    warlock_affl = { might = true },
    warlock_demo = { might = true },
    warlock_destro = { might = true },
    warlock_firetank = { might = true },
    druid_balance = { might = true },
    druid_balance_tank = { might = true },
    druid_resto = { might = true },
    druid_dreamstate = { might = true },
}

-- Which roles want Battle Shout on them (the `wantsBattleShout` field every
-- role entry ends up carrying, attached in PopulateRolesAndCategories).
--
-- The default is derived from the Might bans directly above: a role that wants
-- Blessing of Might wants attack power, and a role that bans Might has no use
-- for a shout either. Only the roles that disagree with that reading are
-- listed here -- which is the hunters, the one group whose answer is about
-- where they stand rather than what they cast. A ranged hunter is outside the
-- shout's radius, so counting them as missing it would leave the bar glowing
-- at something nobody can fix; their pet, standing on the boss, is squarely
-- inside it. `hunter_melee` exists to say the hunter is in there with it; on
-- Forever, where that role is gone, a Survival hunter is the one in melee.
WhoDoesWhat.BattleShoutWantedByRole = {
    hunter_bm = false,
    hunter_surv = features.isForever,
    hunter_mm = false,
    hunter_tank = false,
    hunter_melee = true,
    hunter_pets = true,
    non_raider = false,
}

-- Fallback while a player's role is still unset or undetected: their class.
-- Spelled out rather than derived from the role table, because the two classes
-- whose roles disagree with each other -- Hunter (melee vs ranged) and Druid
-- (feral vs caster) -- need opposite answers, and a majority rule that landed
-- on both by accident would be a rule nobody could read.
WhoDoesWhat.BattleShoutWantedByClass = {
    Warrior = true, Paladin = true, Rogue = true, Shaman = true, Druid = true,
    Hunter = false, Priest = false, Mage = false, Warlock = false,
}

WhoDoesWhat.HunterPetBuffOrder = { "might", "kings", "light" }

-- Default paladin buff priority orders, grouped so many roles can share one
-- order without repeating it. Nearly every role now spells out all six buffs
-- so the bottom slots are deliberate too: casters and healers end
-- ..Sanctuary, Might (Might dead last -- they swing a wand at best) and
-- tank defaults end ..Salvation, where role bans place it below the divider
-- and exclude it from assignment. Partial lists are still backfilled by
-- PopulateRolesAndCategories. Keyed by role id, since class+wowRole can't
-- disambiguate (e.g. Druid Balance vs Feral DPS are both dps but want
-- different orders). Applied into RolesAndCategories on init.
WhoDoesWhat.PaladinBuffDefaults = {
    {
        -- Melee: Light over Wisdom (no mana bar worth feeding).
        order = { "salv", "might", "kings", "light", "wisdom", "sanctuary" },
        roles = { "warrior_fury", "warrior_arms", "rogue_combat", "rogue_assassin", "rogue_sub" },
    },
    {
        -- Casters (Elemental included): Sanctuary 5th, Might last.
        order = { "salv", "kings", "wisdom", "light", "sanctuary", "might" },
        roles = { "mage_arcane", "mage_fire", "mage_frost", "warlock_affl", "warlock_demo",
            "warlock_destro", "druid_balance", "priest_shadow", "shaman_ele" },
    },
    {
        -- Physical-leaning mana hybrids: Might stays high. On Forever the
        -- ranged hunters leave: Might is melee attack power only, so it does
        -- nothing for a shot, and they take Kings then Wisdom instead. A
        -- Survival hunter stays -- that is Forever's melee spec.
        order = { "salv", "might", "kings", "wisdom", "light", "sanctuary" },
        roles = features.isForever and { "hunter_surv", "shaman_enh" }
            or { "hunter_bm", "hunter_surv", "hunter_mm", "shaman_enh" },
    },
    {
        order = { "salv", "kings", "might", "wisdom", "light", "sanctuary" },
        roles = { "druid_feral_dps" },
    },
    {
        order = { "salv", "might", "kings", "wisdom", "light", "sanctuary" },
        roles = { "paladin_ret" },
    },
    -- Tanks: Salvation is listed last here, then removed by the role ban.
    {
        order = { "kings", "might", "light", "wisdom", "sanctuary", "salv" },
        roles = { "druid_feral_tank" },
    },
    {
        order = { "kings", "might", "light", "sanctuary", "wisdom", "salv" },
        roles = { "warrior_prot" },
    },
    {
        order = { "kings", "wisdom", "light", "sanctuary", "might", "salv" },
        roles = { "paladin_prot" },
    },
    {
        order = { "kings", "wisdom", "sanctuary", "light", "might", "salv" },
        roles = { "warlock_firetank" },
    },
    -- Healers: Sanctuary 5th, Might last (they don't swing anything). On
    -- Forever only the druids keep Kings first: their Spirit makes it worth
    -- more than Wisdom, and the priests and paladins run dry without it.
    {
        order = { "kings", "wisdom", "salv", "light", "sanctuary", "might" },
        roles = features.isForever and { "druid_resto", "druid_dreamstate" }
            or { "paladin_holy", "priest_holy", "priest_disc", "druid_resto", "druid_dreamstate" },
    },
    {
        order = { "wisdom", "kings", "salv", "light", "sanctuary", "might" },
        roles = features.isForever
            and { "shaman_resto", "paladin_holy", "priest_holy", "priest_disc" }
            or { "shaman_resto" },
    },
    -- Pets want the physical top-ups, then Light.
    {
        order = WhoDoesWhat.HunterPetBuffOrder,
        roles = { "hunter_pets" },
    },
}

if not features.isClassicEra then
    table.insert(WhoDoesWhat.PaladinBuffDefaults, {
        order = { "salv", "kings", "wisdom", "light", "sanctuary", "might" },
        roles = { "mage_tank", "druid_balance_tank" },
    })
    table.insert(WhoDoesWhat.PaladinBuffDefaults, {
        order = { "salv", "might", "kings", "wisdom", "light", "sanctuary" },
        roles = { "hunter_tank" },
    })
end

if not features.isForever then
    table.insert(WhoDoesWhat.PaladinBuffDefaults, {
        order = { "salv", "might", "kings", "wisdom", "light", "sanctuary" },
        roles = { "hunter_melee" },
    })
else
    -- Ranged hunters: Kings, then Wisdom for the mana, Might last (it is
    -- melee attack power only and never reaches a shot).
    table.insert(WhoDoesWhat.PaladinBuffDefaults, {
        order = { "salv", "kings", "wisdom", "light", "sanctuary", "might" },
        roles = { "hunter_bm", "hunter_mm" },
    })
    -- Shockadin and Smite deal Holy spell damage: the caster order.
    table.insert(WhoDoesWhat.PaladinBuffDefaults, {
        order = { "salv", "kings", "wisdom", "light", "sanctuary", "might" },
        roles = { "paladin_shockadin", "priest_smite" },
    })
end

table.insert(WhoDoesWhat.PaladinBuffDefaults, {
    order = { "kings", "sanctuary", "wisdom", "light", "might", "salv" },
    roles = { "paladin_prot_trash" },
})

-- Blessings this client doesn't have leave the metadata, every default order
-- and every role ban, so no picker, rule menu, grid row or plan ever offers them.
for key in pairs(features.removedPaladinBuffs) do
    WhoDoesWhat.PaladinBuffs[key] = nil
    for _, bansByRole in ipairs({ WhoDoesWhat.PaladinBuffBansByWowRole,
        WhoDoesWhat.PaladinBuffBansByRole }) do
        for roleId, bans in pairs(bansByRole) do
            bans[key] = nil
            if not next(bans) then bansByRole[roleId] = nil end
        end
    end
    local orders = { WhoDoesWhat.CanonicalBuffOrder, WhoDoesWhat.HunterPetBuffOrder }
    for _, defaults in ipairs(WhoDoesWhat.PaladinBuffDefaults) do
        orders[#orders + 1] = defaults.order
    end
    for _, order in ipairs(orders) do
        for i = #order, 1, -1 do
            if order[i] == key then table.remove(order, i) end
        end
    end
end

-- The hunter-pet pseudo-role: never assignable and never customizable --
-- every hunter's pet simply carries it. Assignments.lua derives one virtual
-- pet per hunter for the paladin-buff math (demand votes, grid rows, the
-- PallyPower bridge); there is nothing to set anywhere. Lives OUTSIDE the
-- Hunter role/category lists so no Set Role menu or Role Preferences page
-- ever offers it, but is registered in RolesAndCategories (like Non-raider
-- below) so a stale assignment synced from an old client still resolves to
-- an icon and a sane buff order.
WhoDoesWhat.HUNTER_PET_ROLE_ID = "hunter_pets"
WhoDoesWhat.HunterPetRole = {
    nameKey = "ROLE_HUNTER_PETS",
    icon = 132179, -- Ability_Hunter_MendPet
    id = WhoDoesWhat.HUNTER_PET_ROLE_ID,
    wowRole = "dps",
}

-- The Non-raider pseudo-role: marks a group member as sitting out (bench,
-- standby, carried alt). Assignable to ANY class from the unit right-click
-- menu; non-raiders drop out of the paladin-buff machinery -- no demand
-- votes, no buff dropdowns/pools (the class-filtered roster skips them), no
-- row in the buff grid. Its pseudo-class deliberately lives OUTSIDE
-- WhoDoesWhat.Classes: every loop over Classes (Role Preferences, the class
-- role lists, custom-role registration) never sees it.
WhoDoesWhat.NON_RAIDER_ROLE_ID = "non_raider"
WhoDoesWhat.NonRaiderClass = {
    name = "Non-raider", labelKey = "ROLE_NON_RAIDER",
    colorHex = "909090",
    roles = {},
}
WhoDoesWhat.NonRaiderRole = {
    nameKey = "ROLE_NON_RAIDER",
    icon = 136090, -- Spell_Nature_Sleep ("zzz")
    id = WhoDoesWhat.NON_RAIDER_ROLE_ID,
    wowRole = false, -- no Blizzard role flag to sync
}

-- Fast lookup table populated on load
WhoDoesWhat.RolesAndCategories = {}

-- Expand a (possibly partial) buff order into all six buffs: keep the given order,
-- then append any buffs it omits in canonical (CanonicalBuffOrder) order.
function WhoDoesWhat:BackfillBuffOrder(partial)
    local seen, full = {}, {}
    for _, key in ipairs(partial or {}) do
        if self.PaladinBuffs[key] and not seen[key] then
            seen[key] = true
            full[#full + 1] = key
        end
    end
    for _, key in ipairs(self.CanonicalBuffOrder) do
        if not seen[key] then
            seen[key] = true
            full[#full + 1] = key
        end
    end
    return full
end

function WhoDoesWhat:PopulateRolesAndCategories()
    self.RolesAndCategories = {}
    for _, classInfo in ipairs(self.Classes) do
        for _, role in ipairs(classInfo.roles) do
            local entry = {}
            for k, v in pairs(role) do
                entry[k] = v
            end
            entry.classInfo = classInfo
            self.RolesAndCategories[role.id] = entry
        end
        if classInfo.categories then
            for _, cat in ipairs(classInfo.categories) do
                local entry = {}
                for k, v in pairs(cat) do
                    entry[k] = v
                end
                entry.classInfo = classInfo
                self.RolesAndCategories[cat.id] = entry
            end
        end
    end
    -- Register the hunter-pet pseudo-role for id lookups, before the buff
    -- defaults attach below so its pet-only order lands on it. Not in
    -- the Hunter role list, so no role menu ever sees it.
    for _, classInfo in ipairs(self.Classes) do
        if classInfo.name == "Hunter" then
            local petRole = {}
            for k, v in pairs(self.HunterPetRole) do
                petRole[k] = v
            end
            petRole.classInfo = classInfo
            self.RolesAndCategories[petRole.id] = petRole
        end
    end

    -- Attach the shared default buff orders onto their role entries, backfilled so
    -- each one lists all six buffs. The full order is built once per group and
    -- shared across its roles (the customizer copies before mutating).
    for _, group in ipairs(self.PaladinBuffDefaults) do
        local fullOrder = self:BackfillBuffOrder(group.order)
        for _, roleId in ipairs(group.roles) do
            local entry = self.RolesAndCategories[roleId]
            if entry then
                entry.buffOrder = fullOrder
            else
                self:LogUiBuilding("PaladinBuffDefaults: unknown role id " .. tostring(roleId))
            end
        end
    end

    -- Register the Non-raider pseudo-role for the id lookups (FindRoleById,
    -- role icons, Members page rows). Not in Classes, so nothing above -- and
    -- no class role list -- ever offers it; the unit menu adds it by hand.
    local nonRaider = {}
    for k, v in pairs(self.NonRaiderRole) do
        nonRaider[k] = v
    end
    nonRaider.classInfo = self.NonRaiderClass
    self.RolesAndCategories[nonRaider.id] = nonRaider

    -- Register custom roles inside their assigned class's role list, appended
    -- after the regular roles and never collapsed into categories. They wear
    -- their class's icon -- a built-in role's icon says which spec it is, and a
    -- custom role has no spec to name, so the class is the most it can honestly
    -- claim. It beats the "?" these used to carry, which said nothing at all in
    -- lists that show nothing else about the role. They default to the
    -- canonical buff order.
    --
    -- There are two lists, and which one a role picker sees is the whole point:
    --
    --   classInfo.libraryRoles  the local profile's customRoles -- your own
    --                           roles, whole definitions: name, class, group
    --                           role, icon and blessing order.
    --   classInfo.raidRoles     db.profile.raidCustomRoles -- the shared board's
    --                           published copies, carrying their own buff order.
    --
    -- classInfo.customRoles (what every role picker reads) is the published
    -- list followed by whatever the library still holds privately. Offering the
    -- private ones is safe because assigning one publishes it first
    -- (EnsureRoleIsShareable), which is what keeps "a role somebody is assigned"
    -- and "a role every client can resolve" the same set.
    --
    -- A published role shares its id with the library entry it came from, so
    -- the raid version deliberately overwrites it in RolesAndCategories: the
    -- board is authoritative for anything the plan is computed from. The
    -- library window looks its rows up in LibraryRoles instead.
    local classByName = {}
    for _, classInfo in ipairs(self.Classes) do
        classInfo.customRoles = nil
        classInfo.libraryRoles = nil
        classInfo.raidRoles = nil
        classByName[classInfo.name] = classInfo
    end
    self.LibraryRoles = {}

    local function RegisterCustomRole(cr, listKey, registry)
        local classInfo = classByName[cr.class]
        if not classInfo then
            self:LogUiBuilding("Custom role '" .. tostring(cr.name)
                .. "' skipped: unknown class " .. tostring(cr.class))
            return
        end
        local entry = {
            name = cr.name,
            -- A saved icon is one the user picked out of CustomRoleIconChoices;
            -- without one the class icon stands in, so a role nobody has bothered
            -- to decorate still says which class it belongs to.
            icon = cr.icon or classInfo.classIcon,
            id = cr.id,
            isCustom = true,
            wowRole = cr.wowRole or false,
            classInfo = classInfo,
        }
        if cr.order then
            -- A custom role owns its blessing order outright: the role is
            -- yours, and it needs a full definition before it ever reaches the
            -- board. Built-in roles are the ones with nothing local to edit.
            entry.ownOrder = self:BackfillBuffOrder(cr.order)
            local allowed = math.floor(tonumber(cr.allowed) or #entry.ownOrder)
            entry.ownAllowed = math.max(0, math.min(allowed, #entry.ownOrder))
        end
        self.RolesAndCategories[cr.id] = entry
        if registry then registry[cr.id] = entry end
        classInfo[listKey] = classInfo[listKey] or {}
        table.insert(classInfo[listKey], entry)
    end

    local profile = self.db and self.db.profile
    for _, cr in ipairs(profile and profile.customRoles or {}) do
        RegisterCustomRole(cr, "libraryRoles", self.LibraryRoles)
    end
    for _, cr in ipairs(profile and profile.raidCustomRoles or {}) do
        RegisterCustomRole(cr, "raidRoles", nil)
    end

    -- Published first, then the library entries not published yet. Deduped by
    -- id, because publishing copies a library role rather than renaming it.
    for _, classInfo in ipairs(self.Classes) do
        local merged, seen = nil, {}
        for _, role in ipairs(classInfo.raidRoles or {}) do
            merged = merged or {}
            merged[#merged + 1] = role
            seen[role.id] = true
        end
        for _, role in ipairs(classInfo.libraryRoles or {}) do
            if not seen[role.id] then
                merged = merged or {}
                merged[#merged + 1] = role
            end
        end
        classInfo.customRoles = merged
    end

    -- Apply the board's buff orders. Every entry on raidCustomRoles carries one,
    -- whether it is a published custom role or an override of a built-in role or
    -- category, and it is the ONLY place an order can deviate from the defaults
    -- -- there is no local store any more, so two clients holding the same board
    -- cannot compute different blessing plans.
    --
    -- A category fans its order out to every sub-role, since the plan is only
    -- ever computed for concrete roles. Categories are applied first and direct
    -- role overrides second, so overriding Mage DPS and then Frost on top of it
    -- leaves Frost with the more specific of the two.
    local function ApplyOrder(entry, def)
        if not entry then return end
        entry.raidOrder = self:BackfillBuffOrder(def.order)
        local allowed = math.floor(tonumber(def.allowed) or #entry.raidOrder)
        entry.raidAllowed = math.max(0, math.min(allowed, #entry.raidOrder))
        entry.isRaid = true
    end

    local board = profile and profile.raidCustomRoles or {}
    for _, def in ipairs(board) do
        local entry = self.RolesAndCategories[def.id]
        if entry and entry.allSubRoles then
            ApplyOrder(entry, def)
            for _, subId in ipairs(entry.allSubRoles) do
                ApplyOrder(self.RolesAndCategories[subId], def)
            end
        end
    end
    for _, def in ipairs(board) do
        local entry = self.RolesAndCategories[def.id]
        if entry and not entry.allSubRoles then
            ApplyOrder(entry, def)
        elseif not entry then
            self:LogUiBuilding("Raid role override for unknown id " .. tostring(def.id))
        end
    end

    -- Attach `wantsBattleShout` to every entry, last so custom and raid roles
    -- are registered and get one too. A custom role has no Might ban to read,
    -- so it falls through to its class's answer -- the same guess the shout
    -- bar makes for a player whose role is not set yet.
    for roleId, entry in pairs(self.RolesAndCategories) do
        local wanted = self.BattleShoutWantedByRole[roleId]
        if wanted == nil then
            local bans = self.PaladinBuffBansByRole[roleId]
            if bans then
                wanted = not bans.might
            elseif entry.isCustom then
                wanted = self.BattleShoutWantedByClass[entry.classInfo
                    and entry.classInfo.name]
            else
                wanted = true
            end
        end
        entry.wantsBattleShout = wanted and true or false
    end

    self:LogUiBuilding("Roles and categories lookup table populated.")
end

-- Does this member want Battle Shout on them? Takes a roster member (the
-- { name, classInfo, isPet } shape Assignments.lua hands out) and answers from
-- their assigned role, falling back to their class while the role is unset or
-- unresolved (one synced from a client carrying a role this one doesn't know).
-- A hunter pet has no assignment of its own -- nothing is assignable to it --
-- so it reads the pet pseudo-role's answer directly.
function WhoDoesWhat:WantsBattleShout(m)
    local roleId = m.isPet and self.HUNTER_PET_ROLE_ID
        or self:GetAssignedRole(m.name)
    local entry = roleId and self.RolesAndCategories[roleId]
    if entry then return entry.wantsBattleShout end
    return self.BattleShoutWantedByClass[m.classInfo and m.classInfo.name]
        or false
end

-- A Forever hunter who shoots: Beast Mastery, Marksmanship or no role yet, where
-- Survival is the melee spec. The Firewaters do nothing for them, nor for the
-- pet, which follows the higher of the hunter's melee and ranged attack power.
function WhoDoesWhat:IsRangedHunter(m)
    return features.isForever and not m.isPet and m.classInfo.name == "Hunter"
        and not self:WantsBattleShout(m) and not self:IsMarkedTank(m.name)
end

-- Is this item a Firewater, and are you a hunter it does nothing for?
function WhoDoesWhat:IsElixirUselessToYou(id)
    if not id or not self.MeleeOnlyElixirs[id] then return false end
    local member = self.Assign.FindMember(self:PlayerKey())
    return member ~= nil and self:IsRangedHunter(member)
end

-- Check if a role ID is a category
function WhoDoesWhat:IsRoleACategory(roleId)
    local entry = self.RolesAndCategories[roleId]
    if entry and entry.allSubRoles then
        return true
    end
    return false
end

-- Check if a role ID is a category that wraps exactly one sub-role
function WhoDoesWhat:IsRoleASingleRoleCategory(roleId)
    if self:IsRoleACategory(roleId) then
        local entry = self.RolesAndCategories[roleId]
        if entry and #entry.allSubRoles == 1 then
            return true
        end
    end
    return false
end

-- ---------------------------------------------------------------------------
-- Buff orders
--
-- Three sources, most specific first (GetEffectiveBuffSetup):
--
--   entry.raidOrder   an override on the shared board, whether of a built-in
--                     role, a category, or a published custom role. Applied
--                     onto the role entries by PopulateRolesAndCategories, so
--                     by the time anything reads an order it is already there.
--   entry.ownOrder    a custom role's own stored setup. The role is yours and
--                     needs a full definition before it ever reaches the board.
--   defaults          PaladinBuffDefaults, backfilled to all six blessings,
--                     with the role's banned blessings below the divider.
--
-- What is deliberately absent is a per-profile override of a BUILT-IN role.
-- That used to exist (db.profile.roleCustomizations) and meant a raid could
-- hold as many blessing plans as it had clients; the store is gone and Core.lua
-- drops it on load. A built-in role is changed by overriding it for the raid,
-- or by copying it into a custom role of your own.
-- ---------------------------------------------------------------------------

local function PartitionBannedBuffs(order, banned)
    local allowed, blocked = {}, {}
    for _, key in ipairs(order) do
        local target = banned and banned[key] and blocked or allowed
        target[#target + 1] = key
    end
    local allowedCount = #allowed
    for _, key in ipairs(blocked) do allowed[#allowed + 1] = key end
    return allowed, allowedCount
end

local function FirstBuffs(order, count)
    local allowed = {}
    for i = 1, count do allowed[i] = order[i] end
    return allowed
end

-- The combined default role-id and Blizzard-role bans for a role/category.
-- A clone doesn't need its source's bans looked up here: cloning copies the
-- source's resolved order AND divider into the new role's own stored setup, so
-- the boundary comes across with it.
function WhoDoesWhat:GetBannedPaladinBuffs(roleId)
    local entry = self.RolesAndCategories[roleId]
    if not entry then return nil end
    if entry.allSubRoles then
        return self:GetBannedPaladinBuffs(entry.allSubRoles[1])
    end
    local byRole = self.PaladinBuffBansByRole[entry.id]
    local byWowRole = self.PaladinBuffBansByWowRole[entry.wowRole]
    if not byRole and not byWowRole then return nil end
    local banned = {}
    for key in pairs(byRole or {}) do banned[key] = true end
    for key in pairs(byWowRole or {}) do banned[key] = true end
    return banned
end

-- Full default order plus the number of entries above the END divider.
function WhoDoesWhat:GetDefaultBuffSetup(roleId)
    local _, entry = self:FindRoleById(roleId)
    if not entry then return nil end
    if entry.allSubRoles then
        return self:GetDefaultBuffSetup(entry.allSubRoles[1])
    end
    return PartitionBannedBuffs(
        self:BackfillBuffOrder(entry.buffOrder or self.CanonicalBuffOrder),
        self:GetBannedPaladinBuffs(entry.id))
end

-- Allowed portion of the default order (the assignment model's input).
function WhoDoesWhat:GetDefaultBuffOrder(roleId)
    local order, allowedCount = self:GetDefaultBuffSetup(roleId)
    return order and FirstBuffs(order, allowedCount) or nil
end

-- Full effective order plus divider position, most specific first: the board's
-- override, then a custom role's own stored order, then the defaults. A
-- category answers from its own override if it has one, and from its first
-- sub-role's setup if it does not.
function WhoDoesWhat:GetEffectiveBuffSetup(roleId)
    local _, entry = self:FindRoleById(roleId)
    if not entry then return nil end
    if entry.raidOrder then
        return entry.raidOrder, entry.raidAllowed
    end
    if entry.ownOrder then
        return entry.ownOrder, entry.ownAllowed
    end
    if entry.allSubRoles then
        return self:GetEffectiveBuffSetup(entry.allSubRoles[1])
    end
    return self:GetDefaultBuffSetup(entry.id)
end

-- Whether the RAID is overriding this role, directly or through its category.
function WhoDoesWhat:IsRoleOverridden(roleId)
    local entry = self.RolesAndCategories[roleId]
    return (entry and entry.raidOrder) ~= nil
end

-- Whether this role carries a blessing order of its own -- i.e. it is a custom
-- role somebody has tuned. Deliberately NOT true for a built-in role the raid
-- happens to be overriding: the Roles window is your own library, and what one
-- raid is doing tonight is not a property of the role.
function WhoDoesWhat:HasOwnBuffOrder(roleId)
    local entry = self.RolesAndCategories[roleId]
    return (entry and entry.ownOrder) ~= nil
end

-- Effective allowed order for assignment computation.
function WhoDoesWhat:GetEffectiveBuffOrder(roleId)
    local order, allowedCount = self:GetEffectiveBuffSetup(roleId)
    return order and FirstBuffs(order, allowedCount) or nil
end

-- A custom role is only well-formed with all three of a name, an owning class,
-- and a group role -- "unassigned" used to be allowed and is deliberately gone.
-- Without a wowRole the role can't drive the Blizzard group-role flag, and a
-- main tank switched onto one can't be recognised as no-longer-a-tank, so the
-- main-tank mark sticks until somebody clears it by hand. Enforced here as well
-- as in the editor so the invariant doesn't depend on which caller wrote it.
-- Returns nil (and explains) when the arguments don't satisfy it.
local function ValidateCustomRole(self, name, className, wowRole)
    if type(name) ~= "string" or strtrim(name) == "" then
        self:Print(L.CUSTOM_ROLE_NEEDS_NAME)
        return nil
    end
    if type(className) ~= "string" or className == "" then
        self:Print(L.CUSTOM_ROLE_NEEDS_CLASS)
        return nil
    end
    if not self.BasicWowRoles[wowRole] then
        self:Print(L.CUSTOM_ROLE_NEEDS_GROUP_ROLE)
        return nil
    end
    return strtrim(name)
end

-- The icons a custom role of this class may wear, in the order the picker shows
-- them: the class icon (the default, and always first), that class's own
-- built-in role icons, then the three micro group-role icons the rest of the UI
-- already uses. Deliberately a short curated list rather than the client's full
-- macro-icon set -- the point is to tell two custom roles apart at a glance,
-- not to browse thousands of textures. Deduped, because a class's category
-- icons reuse its class icon.
--
-- className may be nil (create mode before a class is picked); the role icons
-- are offered on their own until one is.
function WhoDoesWhat:CustomRoleIconChoices(className)
    local choices, seen = {}, {}
    local function Add(icon, label)
        if not icon or seen[icon] then return end
        seen[icon] = true
        choices[#choices + 1] = { icon = icon, label = label }
    end
    for _, classInfo in ipairs(self.Classes) do
        if classInfo.name == className then
            Add(classInfo.classIcon, classInfo.label)
            for _, role in ipairs(classInfo.roles) do
                Add(role.icon, role.name)
            end
            break
        end
    end
    for _, key in ipairs({ "tank", "healer", "dps" }) do
        Add(self:MakeRoleIcon(key), self.BasicWowRoles[key].name)
    end
    return choices
end

-- Store only a deliberate choice: an icon equal to the class default is saved
-- as nil, so the role keeps following its class rather than freezing a copy of
-- whatever the class icon happened to be.
function WhoDoesWhat:NormalizeCustomRoleIcon(className, icon)
    if not icon then return nil end
    for _, classInfo in ipairs(self.Classes) do
        if classInfo.name == className then
            return icon ~= classInfo.classIcon and icon or nil
        end
    end
    return icon
end

-- Mint a custom-role id. The counter alone keeps ids unique within a profile;
-- the random block is what keeps them unique BETWEEN profiles, which matters
-- because a published role is keyed by this id on every client in the raid.
-- Core.lua re-keys pre-1.0.7 counter-only ids once on load.
function WhoDoesWhat:NewCustomRoleId()
    local profile = self.db.profile
    profile.customRoleCounter = (profile.customRoleCounter or 0) + 1
    return string.format("custom_%06x_%d", math.random(0, 0xFFFFFF),
        profile.customRoleCounter)
end

-- Create a new custom role with the given display name, owning class (by
-- name), group role, and optional picked icon; persist and register it. Returns
-- the new RolesAndCategories entry, or nil when the arguments are incomplete.
function WhoDoesWhat:CreateCustomRole(name, className, wowRole, icon, buffOrder, allowedCount)
    name = ValidateCustomRole(self, name, className, wowRole)
    if not name then return nil end
    local profile = self.db.profile
    local id = self:NewCustomRoleId()
    buffOrder = self:BackfillBuffOrder(buffOrder)
    allowedCount = math.floor(tonumber(allowedCount) or #buffOrder)
    table.insert(profile.customRoles, { id = id, name = name, class = className,
        wowRole = wowRole, icon = self:NormalizeCustomRoleIcon(className, icon),
        order = { unpack(buffOrder) },
        allowed = math.max(0, math.min(allowedCount, #buffOrder)) })
    self:PopulateRolesAndCategories()
    return self.RolesAndCategories[id]
end

-- Clone a built-in role (or category) into a new custom role of the same class,
-- carrying its name, icon, group role and its whole blessing setup -- order and
-- divider both -- so the copy starts out behaving exactly like its source. This
-- is how you get a second Frost Mage: built-in roles themselves can't be
-- edited, only overridden for the raid or copied into something of your own.
function WhoDoesWhat:CloneRoleToCustom(roleId)
    local classInfo, role = self:FindRoleById(roleId)
    if not role or not classInfo or role.isCustom then
        self:Print(L.CUSTOM_ROLE_CANT_COPY)
        return nil
    end
    -- A category has no single icon or group role of its own; take them from the
    -- sub-role its defaults already come from.
    local source = role
    if role.allSubRoles then
        source = self.RolesAndCategories[role.allSubRoles[1]] or role
    end
    local order, allowed = self:GetEffectiveBuffSetup(roleId)
    return self:CreateCustomRole(L.CUSTOM_ROLE_COPY_NAME:format(role.name), classInfo.name,
        source.wowRole or "dps", source.icon, order, allowed)
end

-- Update an existing custom role's whole definition. Returns false when the new
-- values are incomplete, leaving the stored role untouched.
function WhoDoesWhat:UpdateCustomRole(roleId, name, wowRole, icon, buffOrder, allowedCount)
    for _, cr in ipairs(self.db.profile.customRoles) do
        if cr.id == roleId then
            local valid = ValidateCustomRole(self, name, cr.class, wowRole)
            if not valid then return false end
            cr.name = valid
            cr.wowRole = wowRole
            cr.icon = self:NormalizeCustomRoleIcon(cr.class, icon)
            buffOrder = self:BackfillBuffOrder(buffOrder)
            allowedCount = math.floor(tonumber(allowedCount) or #buffOrder)
            cr.order = { unpack(buffOrder) }
            cr.allowed = math.max(0, math.min(allowedCount, #buffOrder))
            break
        end
    end
    self:PopulateRolesAndCategories()
    -- An unpublished role's order feeds nothing shared, but a published one's
    -- library copy is what the next raid gets; repaint either way.
    self:RefreshMainAssignmentsView()
    self:RefreshBoardViews()
    return true
end

-- The local profile's stored definition for a custom role id, or nil. Callers
-- that want what a role LOOKS like should use RolesAndCategories instead; this
-- is for the raw saved fields, where an unset icon is meaningfully nil.
function WhoDoesWhat:FindLocalCustomRole(roleId)
    for _, cr in ipairs(self.db.profile.customRoles) do
        if cr.id == roleId then return cr end
    end
    return nil
end

-- Delete a custom role along with any saved customization for it.
function WhoDoesWhat:DeleteCustomRole(roleId)
    local profile = self.db.profile
    for i, cr in ipairs(profile.customRoles) do
        if cr.id == roleId then
            table.remove(profile.customRoles, i)
            break
        end
    end
    self:PopulateRolesAndCategories()
end

-- ---------------------------------------------------------------------------
-- The raid's custom roles (db.profile.raidCustomRoles)
--
-- A published custom role is a complete definition -- name, class, group role,
-- buff order and divider -- copied onto the shared board, where it is group
-- strategy exactly like paladinBuffRules: synced as STATE.customRoles, edited
-- under the same assignment permission, cleared on leave.
--
-- Publishing exists because the board already syncs role IDS. Without the
-- definition beside them, a raider assigned "custom_a41f0c_2" resolves to
-- nothing on everybody else's client: their blessing order silently falls back
-- to the canonical one, guarantee rules scoped by group role skip them, and
-- IsMarkedTank stops seeing a custom tank. The list is the missing half of a
-- reference the board was already making.
--
-- Edits land here and nowhere else. The library entry the role was published
-- from is left untouched, so it stays a reusable template rather than
-- something one raid night's edits quietly rewrite.
-- ---------------------------------------------------------------------------

-- Bounded because the whole list rides in every board snapshot. Well past any
-- real raid's needs; it exists so a stuck loop can't inflate the payload.
local MAX_RAID_CUSTOM_ROLES = 20

function WhoDoesWhat:GetRaidCustomRoles()
    return self.db.profile.raidCustomRoles
end

-- The published definition for a role id, plus its index, or nil.
function WhoDoesWhat:FindRaidCustomRole(roleId)
    for i, cr in ipairs(self:GetRaidCustomRoles()) do
        if cr.id == roleId then return cr, i end
    end
    return nil
end

-- Copy a local custom role onto the board, freezing its current effective buff
-- setup into the published definition. Idempotent: a role already on the list
-- is left as it is, because the raid's copy outranks the publisher's template.
-- Returns true when the role is on the list afterwards.
-- A board entry describes a custom role when it carries the role's identity;
-- an entry with only an id and an order is an override of a built-in role or
-- category, whose name, class, icon and group role come from the built-in.
function WhoDoesWhat:IsRaidCustomRoleDef(def)
    return def ~= nil and def.name ~= nil
end

local function RoomOnBoard(self)
    local list = self:GetRaidCustomRoles()
    if #list < MAX_RAID_CUSTOM_ROLES then return list end
    self:Print(L.CUSTOM_ROLE_LIST_FULL:format(MAX_RAID_CUSTOM_ROLES))
    return nil
end

function WhoDoesWhat:PublishCustomRole(roleId)
    if self:FindRaidCustomRole(roleId) then return true end
    local source = self:FindLocalCustomRole(roleId)
    if not source then
        self:LogUiBuilding("PublishCustomRole: no local custom role " .. tostring(roleId))
        return false
    end
    local list = RoomOnBoard(self)
    if not list then return false end
    local order, allowed = self:GetEffectiveBuffSetup(roleId)
    order = order or self.CanonicalBuffOrder
    table.insert(list, {
        id = source.id,
        name = source.name,
        class = source.class,
        wowRole = source.wowRole or false,
        icon = source.icon,
        order = { unpack(order) },
        allowed = allowed or #order,
    })
    self:PopulateRolesAndCategories()
    self:LogOperation("Custom role '" .. source.name .. "' added to the raid.")
    return true
end

-- Put a built-in role or category on the board so the raid can retune its
-- blessing order. Seeded from that role's defaults, so adding one changes
-- nothing until somebody edits it. Only the id and the order are stored:
-- everything else about a built-in role is the same on every client.
function WhoDoesWhat:PublishRoleOverride(roleId)
    if self:FindRaidCustomRole(roleId) then return true end
    local _, role = self:FindRoleById(roleId)
    if not role or role.isCustom then
        self:LogUiBuilding("PublishRoleOverride: not a built-in role " .. tostring(roleId))
        return false
    end
    local list = RoomOnBoard(self)
    if not list then return false end
    -- FindRoleById resolves a one-role category to the role itself, so take the
    -- id the caller asked for rather than the resolved entry's: overriding
    -- "Warrior Tank" should read as that category on the board.
    local order, allowed = self:GetEffectiveBuffSetup(roleId)
    order = order or self.CanonicalBuffOrder
    table.insert(list, {
        id = roleId,
        order = { unpack(order) },
        allowed = allowed or #order,
    })
    self:PopulateRolesAndCategories()
    self:LogOperation("Role '" .. role.name .. "' overridden for the raid.")
    return true
end

-- Rewrite a published role in place. Only the board copy changes.
-- An override entry has no identity to rewrite, so name/wowRole/icon are
-- ignored for one and only the order is stored.
function WhoDoesWhat:UpdateRaidCustomRole(roleId, name, wowRole, icon, buffOrder, allowedCount)
    local def = self:FindRaidCustomRole(roleId)
    if not def then return false end
    buffOrder = self:BackfillBuffOrder(buffOrder)
    allowedCount = math.floor(tonumber(allowedCount) or #buffOrder)
    if self:IsRaidCustomRoleDef(def) then
        local valid = ValidateCustomRole(self, name, def.class, wowRole)
        if not valid then return false end
        def.name = valid
        def.wowRole = wowRole
        def.icon = self:NormalizeCustomRoleIcon(def.class, icon)
    end
    def.order = { unpack(buffOrder) }
    def.allowed = math.max(0, math.min(allowedCount, #buffOrder))
    self:PopulateRolesAndCategories()
    -- Before the repaint, so the drift check sees the post-send tables.
    self:PushGroupBuffsToPallyPower()
    self:RefreshMainAssignmentsView()
    self:RefreshBoardViews()
    return true
end

-- Everyone currently assigned to a role id. The row's confirm prompt counts
-- them; removal clears them.
function WhoDoesWhat:PlayersAssignedToRole(roleId)
    local names = {}
    for player, id in pairs(self.db.profile.assignments) do
        if id == roleId then names[#names + 1] = player end
    end
    table.sort(names)
    return names
end

-- The unit token for a group member's name, so a role change can sync the
-- Blizzard group-role flag the way the unit menu does. Nil when they can't be
-- resolved; the assignment itself still writes fine without one.
function WhoDoesWhat:UnitForPlayer(name)
    if not name then return nil end
    local function Key(unit)
        local unitName, realm = UnitName(unit)
        if unitName and realm and realm ~= "" then
            return unitName .. "-" .. realm
        end
        return unitName
    end
    if IsInRaid() then
        for i = 1, GetNumGroupMembers() do
            if Key("raid" .. i) == name then return "raid" .. i end
        end
        return nil
    end
    if Key("player") == name then return "player" end
    for i = 1, GetNumSubgroupMembers() do
        if Key("party" .. i) == name then return "party" .. i end
    end
    return nil
end

-- Take a role off the raid list, clearing it from anyone still assigned to it.
-- Leaving them on it would put them back in the state this whole list exists to
-- prevent -- holding a role id nobody else can resolve -- so they go back to no
-- role instead. Routed through SetAssignedRole so the Blizzard group-role flag
-- and any main-tank mark come off with it.
-- Removing an OVERRIDE only puts that role back on its defaults -- the role
-- itself is built in and still exists, so nobody loses an assignment. Removing
-- a custom role deletes the only definition of it the raid has, which is why
-- that path clears everyone who was on it.
function WhoDoesWhat:RemoveRaidCustomRole(roleId)
    local def, index = self:FindRaidCustomRole(roleId)
    if not def then return end
    local isCustom = self:IsRaidCustomRoleDef(def)
    local assigned = isCustom and self:PlayersAssignedToRole(roleId) or {}
    local label = isCustom and tostring(def.name)
        or (select(2, self:FindRoleById(roleId)) or {}).name or roleId
    table.remove(self:GetRaidCustomRoles(), index)
    self:PopulateRolesAndCategories()
    for _, name in ipairs(assigned) do
        self:SetAssignedRole(name, nil, self:UnitForPlayer(name), true)
    end
    -- An override coming off puts its raiders back on the default order.
    self:PushGroupBuffsToPallyPower()
    self:LogOperation((isCustom and "Custom role '" or "Override of '")
        .. label .. "' removed from the raid"
        .. (#assigned > 0 and (", clearing " .. #assigned .. " assignment"
            .. (#assigned == 1 and "" or "s")) or "") .. ".")
end

-- Clear the whole list, one role at a time so each one's assignments are
-- cleared too. Returns how many roles came off.
function WhoDoesWhat:ClearRaidCustomRoles()
    local list = self:GetRaidCustomRoles()
    local removed = #list
    while #list > 0 do
        self:RemoveRaidCustomRole(list[1].id)
    end
    return removed
end

-- Whether assigning this role is safe for the rest of the raid to resolve, and
-- publish it if it isn't yet. Solo, nothing needs publishing: the library is
-- what pickers offer and nobody else is reading. Returns false only when the
-- role can't be made shareable, having already said why.
function WhoDoesWhat:EnsureRoleIsShareable(roleId)
    if not roleId or not IsInGroup() then return true end
    -- Fake Raid is solo tooling, so IsInGroup already covers it: nothing is
    -- listening and the library entry resolves fine on the only client there is.
    local entry = self.RolesAndCategories[roleId]
    if not entry or not entry.isCustom or entry.isRaid then return true end
    if not self:CanEditAssignments() then
        self:Print(L.CUSTOM_ROLE_NOT_IN_RAID:format(tostring(entry.name)))
        return false
    end
    return self:PublishCustomRole(roleId)
end

-- Sort rank for a player's assigned role WITHIN their class, so same-role
-- players clump when a list is ordered class > role > name. The rank is the
-- role's position in the class's own role list (class-definition order, e.g.
-- Warrior Fury/Arms/Tank), with custom roles after the built-ins and anything
-- roleless/unresolved sorted last. Class ordering is handled by the caller.
function WhoDoesWhat:RoleSortRank(playerName)
    local roleId = self:GetAssignedRole(playerName)
    if not roleId then return math.huge end
    local classInfo = self.RolesAndCategories[roleId] and self.RolesAndCategories[roleId].classInfo
    if not classInfo then return math.huge end
    for i, role in ipairs(classInfo.roles) do
        if role.id == roleId then return i end
    end
    if classInfo.customRoles then
        for i, role in ipairs(classInfo.customRoles) do
            if role.id == roleId then return 100 + i end
        end
    end
    return math.huge
end

-- Instantly find a role or category by ID
function WhoDoesWhat:FindRoleById(roleId)
    local entry = self.RolesAndCategories[roleId]
    if not entry then
        self:LogUiBuilding("FindRoleById: Failed to find role/category with ID: " .. tostring(roleId))
        return nil, nil
    end

    -- Keep the functionality of a category returning a single role if the length of allSubRoles is 1
    if self:IsRoleASingleRoleCategory(roleId) then
        return self:FindRoleById(entry.allSubRoles[1])
    end

    return entry.classInfo, entry
end

-- A class's name as the player reads it, from the English name that saved
-- settings and synced data key it by ("Priest").
function WhoDoesWhat:ClassLabel(className)
    for _, classInfo in ipairs(self.Classes) do
        if classInfo.name == className then return classInfo.label end
    end
    if className == self.NonRaiderClass.name then return self.NonRaiderClass.label end
    return className
end

-- ---------------------------------------------------------------------------
-- Display text
-- ---------------------------------------------------------------------------

-- The text fields a record here may carry as a string key instead:
-- `nameKey = "ROLE_FURY"` is filled in as `name` in the player's Language.
-- Keys, not text, because this file loads before that Language is known; and
-- kept after, so a whisper can read the same record in someone else's.
local TEXT_FIELDS = {
    "name", "name_short", "name_long", "normalName", "greaterName", "description",
    "gridName", "alertName", "announceName", "label", "shortLabel", "title", "noun", "plural",
}

-- A field that is an official game name can say where the client keeps it:
-- `nameSpell = 12826` (the spell's name) or `labelClass = "MAGE"` (the class's).
-- On screen that name always wins over WDW's translation, so it reads exactly
-- as the spellbook and every other window do, whatever Language is picked. A
-- message goes to somebody else's screen, so it uses the client's name only
-- when it is written in the client's language; otherwise, or where this
-- client lacks the spell, the key's translation stands.
local function ClientText(record, field)
    local spellId = record[field .. "Spell"]
    if spellId then return (GetSpellInfo(spellId)) end
    local classToken = record[field .. "Class"]
    if classToken then
        return LOCALIZED_CLASS_NAMES_MALE and LOCALIZED_CLASS_NAMES_MALE[classToken]
    end
end

local function LocalizeRecord(record)
    if not record then return end
    for _, field in ipairs(TEXT_FIELDS) do
        local key = record[field .. "Key"]
        if key then record[field] = ClientText(record, field) or L[key] end
    end
end

-- Arrays of records files after this one define while they load
-- (Assignments.lua's sections), filled in along with the ones here.
local laterRecords = {}

-- Have LocalizeData fill `records` too. Call at file scope.
function WhoDoesWhat:LocalizeOnInit(records)
    laterRecords[#laterRecords + 1] = records
end

-- Fill every record's display text from its keys. Called once, from
-- OnInitialize, straight after the Language is settled and before anything
-- (PopulateRolesAndCategories first) copies a name out of these tables.
function WhoDoesWhat:LocalizeData()
    for _, classInfo in ipairs(self.Classes) do
        LocalizeRecord(classInfo)
        for _, role in ipairs(classInfo.roles) do LocalizeRecord(role) end
        for _, category in ipairs(classInfo.categories or {}) do
            LocalizeRecord(category)
        end
    end
    LocalizeRecord(self.NonRaiderClass)
    LocalizeRecord(self.NonRaiderRole)
    LocalizeRecord(self.HunterPetRole)
    LocalizeRecord(self.WarlockHealthstone)
    LocalizeRecord(self.FaerieFire)
    for _, list in ipairs({ self.PaladinAuras, self.WarriorShouts, self.CCSpells,
        self.RaidTargetMarkers, self.ShamanTotemList }) do
        for _, record in ipairs(list) do LocalizeRecord(record) end
    end
    for _, map in ipairs({ self.PaladinBuffs, self.StatusBarBackgrounds,
        self.WarlockCurses, self.RaidDebuffs, self.BasicWowRoles, self.TotemElementInfo }) do
        for _, record in pairs(map) do LocalizeRecord(record) end
    end
    for _, check in pairs(self.StatusBarChecks) do
        LocalizeRecord(check)
        LocalizeRecord(check.improvedTalent)
        LocalizeRecord(check.requiredTalent)
    end
    for _, records in ipairs(laterRecords) do
        for _, record in ipairs(records) do LocalizeRecord(record) end
    end
end

-- One of a record's text fields in `strings` -- a whisper's or chat's
-- (WhisperLocale, ChatLocale) rather than the player's own. A record with no
-- key for it (a custom role, named by whoever made it) reads as it is. `L`
-- itself is the player's screen, where the client's names always win.
function WhoDoesWhat:DataText(record, field, strings)
    local key = record[field .. "Key"]
    if not key then return record[field] end
    local client = (strings == L or Locale:IsClientLanguage(strings))
        and ClientText(record, field)
    return client or strings[key]
end
