// The consumables this page can name: use-spell -> [item id, name, icon, kind].
// Kind: "b" leaves a buff (worn at a pull = drunk earlier), "f" is a flask (one
// lasts the night, deaths included), "w" goes on a weapon, "" is used on the spot.
// Only what the page shows depends on this. The text it makes for WhoDoesWhat
// carries every spell, and the addon picks the consumables out with Data.lua.
// Spells and icons are as Wowhead lists them for WoW Forever.
(function (WDW) {
WDW.SPELLS = {
  437: [2455, "Minor Mana Potion", "inv_potion_70", ""],
  438: [3385, "Lesser Mana Potion", "inv_potion_71", ""],
  439: [118, "Minor Healing Potion", "inv_potion_49", ""],
  440: [858, "Lesser Healing Potion", "inv_potion_50", ""],
  441: [929, "Healing Potion", "inv_potion_51", ""],
  673: [5997, "Elixir of Minor Defense", "inv_potion_63", "b"],
  2023: [3827, "Mana Potion", "inv_potion_72", ""],
  2024: [1710, "Greater Healing Potion", "inv_potion_52", ""],
  2367: [2454, "Elixir of Minor Strength", "inv_potion_56", "b"],
  2370: [2456, "Minor Rejuvenation Potion", "inv_potion_02", ""],
  2378: [2458, "Elixir of Minor Fortitude", "inv_potion_42", "b"],
  2379: [2459, "Swiftness Potion", "inv_potion_95", ""],
  2828: [2862, "Rough Sharpening Stone", "inv_stone_sharpeningstone_01", "w"],
  2829: [2863, "Coarse Sharpening Stone", "inv_stone_sharpeningstone_02", "w"],
  2830: [2871, "Heavy Sharpening Stone", "inv_stone_sharpeningstone_03", "w"],
  3112: [3239, "Rough Weightstone", "inv_stone_weightstone_01", "w"],
  3113: [3240, "Coarse Weightstone", "inv_stone_weightstone_02", "w"],
  3114: [3241, "Heavy Weightstone", "inv_stone_weightstone_03", "w"],
  3160: [3390, "Elixir of Lesser Agility", "inv_potion_92", "b"],
  3166: [3383, "Elixir of Wisdom", "inv_potion_06", "b"],
  3169: [3387, "Limited Invulnerability Potion", "inv_potion_62", ""],
  3222: [3388, "Lesser Troll's Blood Elixir", "inv_potion_79", "b"],
  3223: [3826, "Troll's Blood Elixir", "inv_potion_80", "b"],
  3593: [3825, "Elixir of Lesser Fortitude", "inv_potion_43", "b"],
  3594: [3824, "Shadow Oil", "inv_potion_23", "w"],
  3595: [3829, "Frost Oil", "inv_potion_20", "w"],
  4042: [3928, "Superior Healing Potion", "inv_potion_53", ""],
  4068: [4390, "Iron Grenade", "inv_misc_bomb_08", ""],
  4941: [4623, "Lesser Stoneshield Potion", "inv_potion_67", ""],
  5665: [5206, "Bogling Root", "inv_misc_herb_07", "b"],
  5720: [5509, "Healthstone", "inv_stone_04", ""],
  5723: [5510, "Greater Healthstone", "inv_stone_04", ""],
  6262: [5512, "Minor Healthstone", "inv_stone_04", ""],
  6263: [5511, "Lesser Healthstone", "inv_stone_04", ""],
  6612: [5631, "Rage Potion", "inv_potion_24", ""],
  6613: [5633, "Great Rage Potion", "inv_potion_21", ""],
  6615: [5634, "Free Action Potion", "inv_potion_04", ""],
  7233: [6049, "Fire Protection Potion", "inv_potion_16", ""],
  7239: [6050, "Frost Protection Potion", "inv_potion_13", ""],
  7242: [6048, "Shadow Protection Potion", "inv_potion_44", ""],
  7245: [6051, "Holy Protection Potion", "inv_potion_09", ""],
  7254: [6052, "Nature Protection Potion", "inv_potion_06", ""],
  7844: [6373, "Elixir of Fire Power", "inv_potion_55", "b"],
  8091: [3013, "Scroll of Protection", "inv_scroll_07", "b"],
  8094: [1478, "Scroll of Protection II", "inv_scroll_07", "b"],
  8095: [4421, "Scroll of Protection III", "inv_scroll_07", "b"],
  8096: [955, "Scroll of Intellect", "inv_scroll_01", "b"],
  8097: [2290, "Scroll of Intellect II", "inv_scroll_01", "b"],
  8098: [4419, "Scroll of Intellect III", "inv_scroll_01", "b"],
  8099: [1180, "Scroll of Stamina", "inv_scroll_07", "b"],
  8100: [1711, "Scroll of Stamina II", "inv_scroll_07", "b"],
  8101: [4422, "Scroll of Stamina III", "inv_scroll_07", "b"],
  8112: [1181, "Scroll of Spirit", "inv_scroll_01", "b"],
  8113: [1712, "Scroll of Spirit II", "inv_scroll_01", "b"],
  8114: [4424, "Scroll of Spirit III", "inv_scroll_01", "b"],
  8115: [3012, "Scroll of Agility", "inv_scroll_02", "b"],
  8116: [1477, "Scroll of Agility II", "inv_scroll_02", "b"],
  8117: [4425, "Scroll of Agility III", "inv_scroll_02", "b"],
  8118: [954, "Scroll of Strength", "inv_scroll_02", "b"],
  8119: [2289, "Scroll of Strength II", "inv_scroll_02", "b"],
  8120: [4426, "Scroll of Strength III", "inv_scroll_02", "b"],
  9512: [7676, "Thistle Tea", "inv_drink_milk_05", ""],
  9900: [7964, "Solid Sharpening Stone", "inv_stone_sharpeningstone_04", "w"],
  9903: [7965, "Solid Weightstone", "inv_stone_weightstone_04", "w"],
  10667: [8410, "R.O.I.D.S.", "inv_stone_15", "b"],
  10668: [8411, "Lung Juice Cocktail", "inv_drink_12", "b"],
  10669: [8412, "Ground Scorpok Assay", "inv_misc_dust_02", "b"],
  10692: [8423, "Cerebral Cortex Compound", "inv_potion_32", "b"],
  10693: [8424, "Gizzard Gum", "inv_misc_food_30", "b"],
  11328: [8949, "Elixir of Agility", "inv_potion_93", "b"],
  11334: [9187, "Elixir of Greater Agility", "inv_potion_94", "b"],
  11348: [13445, "Elixir of Greater Defense", "inv_potion_66", "b"],
  11349: [8951, "Elixir of Defense", "inv_potion_65", "b"],
  11350: [8956, "Oil of Immolation", "inv_potion_11", ""],
  11359: [9030, "Restorative Potion", "inv_potion_01", ""],
  11364: [9036, "Magic Resistance Potion", "inv_potion_120", ""],
  11371: [9088, "Gift of Arthas", "inv_potion_28", "b"],
  11390: [9155, "Arcane Elixir", "inv_potion_30", "b"],
  11396: [9179, "Elixir of Greater Intellect", "inv_potion_10", "b"],
  11405: [9206, "Elixir of Greater Strength", "inv_potion_59", "b"],
  11406: [9224, "Potion of Demon Slaying", "inv_potion_27", "b"],
  11474: [9264, "Elixir of Shadow Power", "inv_potion_48", "b"],
  11732: [9421, "Major Healthstone", "inv_stone_04", ""],
  11903: [6149, "Greater Mana Potion", "inv_potion_73", ""],
  12174: [10309, "Scroll of Agility IV", "inv_scroll_02", "b"],
  12175: [10305, "Scroll of Protection IV", "inv_scroll_07", "b"],
  12176: [10308, "Scroll of Intellect IV", "inv_scroll_01", "b"],
  12177: [10306, "Scroll of Spirit IV", "inv_scroll_01", "b"],
  12178: [10307, "Scroll of Stamina IV", "inv_scroll_07", "b"],
  12179: [10310, "Scroll of Strength IV", "inv_scroll_02", "b"],
  12419: [10507, "Solid Dynamite", "inv_misc_bomb_06", ""],
  13241: [10646, "Goblin Sapper Charge", "spell_fire_selfdestruct", ""],
  15239: [11566, "Crystal Charge", "inv_misc_gem_opal_01", ""],
  15700: [11951, "Whipper Root Tuber", "inv_misc_food_55", ""],
  15822: [12190, "Dreamless Sleep Potion", "inv_potion_83", ""],
  15852: [12217, "Dragonbreath Chili", "inv_drink_17", "b"],
  16138: [12404, "Dense Sharpening Stone", "inv_stone_sharpeningstone_05", "w"],
  16321: [12459, "Juju Escape", "inv_misc_monsterscales_17", ""],
  16322: [12450, "Juju Flurry", "inv_misc_monsterscales_17", ""],
  16323: [12451, "Juju Power", "inv_misc_monsterscales_11", "b"],
  16325: [12457, "Juju Chill", "inv_misc_monsterscales_09", "b"],
  16326: [12455, "Juju Ember", "inv_misc_monsterscales_15", "b"],
  16327: [12458, "Juju Guile", "inv_misc_monsterscales_13", "b"],
  16329: [12460, "Juju Might", "inv_misc_monsterscales_07", "b"],
  16622: [12643, "Dense Weightstone", "inv_stone_weightstone_05", "w"],
  16666: [12662, "Demonic Rune", "inv_misc_rune_04", ""],
  // Both Firewaters cast this, under the old one's name; taken for the one alchemists make.
  17038: [246948, "Distilled Firewater", "inv_potion_92", "b"],
  17291: [13180, "Stratholme Holy Water", "inv_potion_75", ""],
  17528: [13442, "Mighty Rage Potion", "inv_potion_41", ""],
  17530: [13443, "Superior Mana Potion", "inv_potion_74", ""],
  17531: [13444, "Major Mana Potion", "inv_potion_76", ""],
  17534: [13446, "Major Healing Potion", "inv_potion_54", ""],
  17537: [13453, "Elixir of Brute Force", "inv_potion_40", "b"],
  17538: [13452, "Elixir of the Mongoose", "inv_potion_32", "b"],
  17539: [13454, "Greater Arcane Elixir", "inv_potion_109", "b"],
  17540: [13455, "Greater Stoneshield Potion", "inv_potion_69", ""],
  17543: [13457, "Greater Fire Protection Potion", "inv_potion_24", ""],
  17544: [13456, "Greater Frost Protection Potion", "inv_potion_20", ""],
  17546: [13458, "Greater Nature Protection Potion", "inv_potion_22", ""],
  17548: [13459, "Greater Shadow Protection Potion", "inv_potion_23", ""],
  17549: [13461, "Greater Arcane Protection Potion", "inv_potion_83", ""],
  17550: [13462, "Purification Potion", "inv_potion_31", ""],
  17624: [13506, "Flask of Petrification", "inv_potion_26", ""],
  17626: [13510, "Flask of the Titans", "inv_potion_62", "f"],
  17627: [13511, "Flask of Distilled Wisdom", "inv_potion_97", "f"],
  17628: [13512, "Flask of Supreme Power", "inv_potion_41", "f"],
  17629: [13513, "Flask of Chromatic Resistance", "inv_potion_48", "f"],
  19769: [15993, "Thorium Grenade", "inv_misc_bomb_08", ""],
  19784: [16005, "Dark Iron Bomb", "inv_misc_bomb_05", ""],
  21920: [17708, "Elixir of Frost Power", "inv_potion_76", "b"],
  22729: [18253, "Major Rejuvenation Potion", "inv_potion_47", ""],
  22756: [18262, "Elemental Sharpening Stone", "inv_stone_02", "w"],
  22789: [18269, "Gordok Green Grog", "inv_drink_03", "b"],
  22790: [18284, "Kreeg's Stout Beatdown", "inv_drink_05", "b"],
  23000: [18588, "Ez-Thro Dynamite II", "inv_misc_bomb_03", ""],
  23063: [18641, "Dense Dynamite", "inv_misc_bomb_06", ""],
  23468: [19004, "", "inv_stone_04", ""],
  23469: [19005, "", "inv_stone_04", ""],
  23470: [19006, "", "inv_stone_04", ""],
  23471: [19007, "", "inv_stone_04", ""],
  23472: [19008, "", "inv_stone_04", ""],
  23473: [19009, "", "inv_stone_04", ""],
  23474: [19010, "", "inv_stone_04", ""],
  23475: [19011, "", "inv_stone_04", ""],
  23476: [19012, "", "inv_stone_04", ""],
  23477: [19013, "", "inv_stone_04", ""],
  23786: [19440, "Powerful Anti-Venom", "inv_drink_14", ""],
  24360: [20002, "Greater Dreamless Sleep Potion", "inv_potion_83", ""],
  24363: [20007, "Mageblood Elixir", "inv_potion_137", "b"],
  24364: [20008, "Living Action Potion", "inv_potion_07", ""],
  24382: [20079, "Spirit of Zanza", "inv_potion_30", "b"],
  24383: [20081, "Swiftness of Zanza", "inv_potion_31", "b"],
  24417: [20080, "Sheen of Zanza", "inv_potion_29", "b"],
  25117: [20744, "Minor Wizard Oil", "inv_poison_mindnumbing", "w"],
  25118: [20745, "Minor Mana Oil", "inv_potion_98", "w"],
  25119: [20746, "Lesser Wizard Oil", "inv_potion_103", "w"],
  25120: [20747, "Lesser Mana Oil", "inv_potion_99", "w"],
  25121: [20750, "Wizard Oil", "inv_potion_104", "w"],
  25122: [20749, "Brilliant Wizard Oil", "inv_potion_105", "w"],
  25123: [20748, "Brilliant Mana Oil", "inv_potion_100", "w"],
  25722: [21114, "Rumsey Rum Dark", "inv_drink_04", "b"],
  25804: [21151, "Rumsey Rum Black Label", "inv_drink_04", "b"],
  27869: [20520, "Dark Rune", "spell_shadow_sealofkings", ""],
  28495: [22829, "Super Healing Potion", "inv_potion_131", ""],
  28499: [22832, "Super Mana Potion", "inv_potion_137", ""],
  28507: [22838, "Haste Potion", "inv_potion_108", ""],
  28508: [22839, "Destruction Potion", "inv_potion_107", ""],
  28515: [22849, "Ironshield Potion", "inv_potion_133", ""],
  28891: [23122, "Consecrated Sharpening Stone", "inv_stone_sharpeningstone_02", "w"],
  28898: [23123, "Blessed Wizard Oil", "inv_potion_26", "w"],
  1231578: [241650, "Major Discolored Healing Potion", "inv_potion_40", ""],
  1245244: [247754, "Minor Arcane Elixir", "inv_potion_106", "b"],
  1250918: [250328, "Elixir of Cunning", "inv_potion_166", "b"],
  1250920: [250329, "Elixir of the Phalanx", "trade_alchemy_dpotion_a25", "b"],
  1250922: [250330, "Minor Cleric's Elixir", "trade_alchemy_dpotion_a17", "b"],
  1250924: [250331, "Lesser Cleric's Elixir", "inv_potion_128", "b"],
  1250925: [250332, "Cleric's Elixir", "inv_potion_139", "b"],
  1250926: [250333, "Greater Cleric's Elixir", "inv_potion_150", "b"],
  1250928: [250334, "Elixir of Fortitude", "inv_potion_44", "b"],
  1250931: [250335, "Elixir of Greater Fortitude", "inv_potion_45", "b"],
  1250932: [250336, "Elixir of Wicked Regeneration", "trade_alchemy_dpotion_a22", "b"],
  1250940: [250337, "Elixir of the Owl", "inv_potion_164", "b"],
  1250941: [250338, "Elixir of Sages", "inv_potion_165", "b"],
  1250942: [250339, "Minor Mageblood Elixir", "trade_alchemy_dpotion_a12", "b"],
  1250944: [250340, "Lesser Mageblood Elixir", "inv_potion_126", "b"],
  1250948: [250341, "Greater Mageblood Elixir", "inv_potion_168", "b"],
  1250971: [250342, "Lesser Arcane Elixir", "inv_potion_107", "b"],
  1250972: [250343, "Elixir of Nature Power", "inv_potion_97", "b"],
  1250974: [250344, "Elixir of Minor Spirit", "inv_potion_113", "b"],
  1250976: [250345, "Elixir of Lesser Spirit", "inv_potion_114", "b"],
  1250978: [250346, "Elixir of Spirit", "inv_potion_115", "b"],
  1250979: [250347, "Elixir of Greater Spirit", "inv_potion_116", "b"],
  1250981: [250348, "Elixir of the Whale", "inv_potion_163", "b"],
  1250984: [250349, "Elixir of Strength", "inv_potion_58", "b"],
  1250985: [250350, "Elixir of Ferocity", "inv_potion_161", "b"],
  1250986: [250351, "Elixir of the Grizzly", "inv_potion_160", "b"],
  1250988: [250353, "Elixir of Lesser Intellect", "inv_potion_43", "b"],
  1250989: [250354, "Elixir of Intellect", "inv_potion_44", "b"],
  1251919: [250932, "Minor Spellblasting Potion", "trade_alchemy_dpotion_d14", ""],
  1251922: [250933, "Lesser Spellblasting Potion", "inv_misc_potionsetc", ""],
  1251923: [250934, "Spellblasting Potion", "inv_potiond_2", ""],
  1251924: [250935, "Greater Spellblasting Potion", "inv_potionf_4", ""],
  1251931: [250936, "Superior Spellblasting Potion", "inv_misc_potiona2", ""],
  1251932: [250937, "Major Spellblasting Potion", "inv_potione_4", ""],
  1251933: [250938, "Minor Frenzy Potion", "trade_alchemy_dpotion_d12", ""],
  1251935: [250939, "Lesser Frenzy Potion", "inv_misc_potionsetf", ""],
  1251936: [250940, "Frenzy Potion", "inv_potiond_3", ""],
  1251937: [250941, "Greater Frenzy Potion", "inv_potionf_1", ""],
  1251938: [250942, "Superior Frenzy Potion", "inv_misc_potiona6", ""],
  1251940: [250943, "Major Frenzy Potion", "inv_potione_6", ""],
  1251942: [250944, "Minor Mender's Potion", "trade_alchemy_dpotion_d13", ""],
  1251944: [250945, "Lesser Mender's Potion", "inv_misc_potionsete", ""],
  1251945: [250946, "Mender's Potion", "inv_potiond_6", ""],
  1251946: [250947, "Greater Mender's Potion", "inv_potionf_3", ""],
  1251947: [250948, "Superior Mender's Potion", "inv_misc_potiona3", ""],
  1251948: [250949, "Major Mender's Potion", "inv_potione_2", ""],
  1252558: [250954, "Potion of Elemental Purging", "inv_alchemy_80_potion02blue", "b"],
  1252559: [250955, "Potion of Beast Slaying", "inv_alchemy_80_potion02yellow", "b"],
  1269264: [260798, "SAF-T Jumbo Dynamite", "inv_misc_bomb_06", ""],
  1269282: [260814, "SAF-T Clever Dynamite", "inv_misc_bomb_06", ""],
  1269330: [260816, "EZ-Thro Thorium Grenade", "inv_misc_bomb_08", ""],
  1293740: [274273, "Flask of Natural Accuracy", "inv_potionc_5", "f"],
  1293741: [274274, "Flask of Natural Aggression", "inv_potionc_1", "f"],
  1293742: [274275, "Flask of Natural Precision", "inv_potionc_3", "f"],
  1293743: [274276, "Flask of Natural Swiftness", "inv_potionc_4", "f"],
  1310077: [21546, "Elixir of Holy Power", "inv_potion_62", "b"],
  // Food, by the buff it leaves: no log has the eating, only the buff, at a pull (see FOOD below).
  1225778: [238637, "Prowler Steak", "inv_misc_food_84_roastclefthoof", "b"],
  1225779: [238638, "Filet o' Flank", "inv_misc_food_88_ravagernuggets", "b"],
  1225780: [238639, "Sunrise Omelette", "inv_misc_food_35", "b"],
  1248406: [250081, "Clam Linguine", "inv_misc_bowl_01", "b"], // or Savory Turtle Stew: Stamina
  1248420: [250069, "Flank au Poivre", "inv_misc_food_meat_cooked_06", "b"], // or Swiftstrike Steak: Agility
  1248421: [250075, "Prehistoric Pulled Raptor", "inv_misc_food_124_skewer", "b"], // or Bat Hachee, Soaring Pamplona: Intellect
  1248422: [250070, "Bear Bruscitti", "inv_misc_food_legion_fighterchow", "b"], // or Steaming Stag Steak, Smoked Desert Dumplings: Strength
  1249519: [13932, "Poached Sunscale Salmon", "inv_misc_fish_19", "b"], // or Mightfish Steak: Attack Power
  1249520: [13935, "Baked Salmon", "inv_misc_fish_20", "b"], // or Lobster Stew: Spell Damage
  1249523: [13928, "Grilled Squid", "inv_misc_fish_13", "b"], // or Hot Smoked Bass: Critical Strike
  1249926: [249876, "Wicked Smoothie", "inv_drink_15_color04", "b"], // Spirit
  1249927: [249870, "Sage's Tea", "inv_drink_15", "b"], // Healing
  1294007: [267341, "Sweetpaw Jam", "inv_misc_bowl_01", "b"], // Movement speed
  18125: [13810, "Blessed Sunfruit", "inv_misc_food_41", "b"],
  18141: [13813, "Blessed Sunfruit Juice", "inv_drink_16", "b"],
  25661: [21023, "Dirge's Kickin' Chimaerok Chops", "inv_misc_food_65", "b"],
};
// What the addon files under Special (Data.lua's ConsumeSpecial): explosives, crystals,
// holy water, Oil of Immolation, Dragonbreath Chili and Juju Flurry.
WDW.SPECIAL = [18641, 260814, 18588, 10507, 260798, 4378, 260792, 6714, 4365, 4358, 10646, 16005,
  15993, 260816, 4390, 16040, 8956, 11562, 11563, 11564, 11565, 11566, 11567, 13180, 22151, 12217, 12450];
// What goes off among the enemies, by spell; Smokey's Lighter and Greater
// Cryoblast from items among them; the last is the paladins' Holy Hand Grenade.
WDW.BLASTS = [4068, 12419, 13241, 15239, 17283, 1302309, 19769, 19784, 23000, 23063, 1269264, 1269282, 1269330, 1317268];
// Uncommon items, which get a green ring.
WDW.UNCOMMON = [18262, 20520, 12662, 274273, 274274, 274275, 274276];

// Food's buffs. On Forever a buff is one stat, shared by every food that raises it, so a log
// tells neither which food it was nor how strong. The ones in SPELLS stand for the cheapest
// of the best cooked food for that stat; the feast's (1225782), armor's (1319311) and two old
// ones that raise several stats at once have no food to go by, so those aren't counted as used.
WDW.FOOD = [1248406, 1248420, 1248421, 1248422, 1249519, 1249520, 1249523, 1249926, 1249927, 1294007, 1225778, 1225779, 1225780, 18125, 18141, 25661,
  1225782, 1319311, 19705, 24870];
// The stat, for the ones many foods share.
WDW.FOOD_STAT = { 1248406: 'Stamina', 1248420: 'Agility', 1248421: 'Intellect', 1248422: 'Strength', 1249519: 'Attack Power', 1249520: 'Spell Damage', 1249523: 'Critical Strike', 1249926: 'Spirit', 1249927: 'Healing' };
// The slaying potions, which run out too soon to count as lost to a death.
WDW.NEVER_LOST = [9224, 250955, 250954];
// "special", "use" or "buff" (flasks, stones and oils too).
WDW.kindOf = (spell) => (WDW.SPECIAL.includes(WDW.SPELLS[spell][0]) ? 'special' : WDW.SPELLS[spell][3] ? 'buff' : 'use');
// On Forever the list of buffs worn at a pull never holds these, however plainly they are on:
// only the log's lines for gaining and losing them tell (checked against six logs).
WDW.UNLISTED = [11349, 11364, 11390, 17548, 24363, 25722, 1250924, 1250925, 1250926, 1250932, 1250941, 1250948, 1250971, 1250981, 1250984, 1250985,
  1251932, 1251938, 1251940, 1252558, 1252559, 1293742, 1310077];
// Would a death take it? Flasks, stones and oils all survive one.
WDW.losable = (spell) => !!WDW.SPELLS[spell] && WDW.SPELLS[spell][3] === 'b' && !WDW.NEVER_LOST.includes(WDW.SPELLS[spell][0]);
// Temporary weapon enchant -> the use-spell of the stone or oil that puts it on.
WDW.ENCHANTS = {
  2623: 25117, // Minor Wizard Oil
  2626: 25119, // Lesser Wizard Oil
  2627: 25121, // Wizard Oil
  2628: 25122, // Brilliant Wizard Oil
  2685: 28898, // Blessed Wizard Oil
  2624: 25118, // Minor Mana Oil
  2625: 25120, // Lesser Mana Oil
  2629: 25123, // Brilliant Mana Oil
  25: 3594, // Shadow Oil
  26: 3595, // Frost Oil
  40: 2828, // Rough Sharpening Stone
  13: 2829, // Coarse Sharpening Stone
  14: 2830, // Heavy Sharpening Stone
  483: 9900, // Solid Sharpening Stone
  1643: 16138, // Dense Sharpening Stone
  2506: 22756, // Elemental Sharpening Stone
  2684: 28891, // Consecrated Sharpening Stone
  19: 3112, // Rough Weightstone
  20: 3113, // Coarse Weightstone
  21: 3114, // Heavy Weightstone
  484: 9903, // Solid Weightstone
  1703: 16622, // Dense Weightstone
};
})(globalThis.WDW = globalThis.WDW || {});
