// What it takes to make each consumable on WoW Forever: item id -> [how many one craft makes,
// seconds it takes, profession, [reagent, how many], ...]. No profession is a quest turn-in.
// Reagents that are made themselves (oils, bars, powders) have a line of their own. From
// CraftInfoAnywhere's Forever recipes, with cast times, and the reagents checked, against
// Wowhead's Forever pages on Dec 29 2026. The six Crystal Charges per turn-in and three jujus
// per turn-in are the Classic numbers. An oil counts as five, one for each weapon it does. What isn't here, nobody makes.
(function (WDW) {
WDW.RECIPES = {
  118: [1, 3, 'First Aid', [3371, 1], [2678, 1], [2447, 1]], // Minor Healing Potion
  858: [1, 3, 'First Aid', [3371, 1], [2678, 2], [2450, 1]], // Lesser Healing Potion
  929: [1, 3, 'First Aid', [3372, 1], [2692, 1], [2453, 1]], // Healing Potion
  1710: [1, 3, 'First Aid', [3372, 1], [2692, 3], [3357, 1]], // Greater Healing Potion
  2454: [1, 3, 'Alchemy', [2449, 1], [765, 1], [3371, 1]], // Elixir of Minor Strength
  2455: [1, 3, 'Alchemy', [785, 1], [2447, 1], [3371, 1]], // Minor Mana Potion
  2456: [1, 3, 'Alchemy', [785, 2], [2447, 1], [3371, 1]], // Minor Rejuvenation Potion
  2458: [1, 3, 'Alchemy', [2449, 2], [2447, 1], [3371, 1]], // Elixir of Minor Fortitude
  2459: [1, 3, 'Alchemy', [2452, 1], [2450, 1], [3371, 1]], // Swiftness Potion
  2842: [1, 3, 'Mining', [2775, 1]], // Silver Bar
  2862: [1, 5.125, 'Blacksmithing', [2835, 1]], // Rough Sharpening Stone
  2863: [1, 5.125, 'Blacksmithing', [2836, 1]], // Coarse Sharpening Stone
  2871: [1, 5.125, 'Blacksmithing', [2838, 1]], // Heavy Sharpening Stone
  3239: [1, 5.125, 'Blacksmithing', [2835, 1]], // Rough Weightstone
  3240: [1, 5.125, 'Blacksmithing', [2836, 1]], // Coarse Weightstone
  3241: [1, 5.125, 'Blacksmithing', [2838, 1]], // Heavy Weightstone
  3383: [1, 3, 'Alchemy', [785, 1], [2450, 2], [3371, 1]], // Elixir of Wisdom
  3385: [1, 3, 'Alchemy', [785, 1], [3820, 1], [3371, 1]], // Lesser Mana Potion
  3387: [1, 3, 'Alchemy', [8839, 2], [8845, 1], [8925, 1]], // Limited Invulnerability Potion
  3388: [1, 3, 'Alchemy', [2453, 2], [2450, 2], [3372, 1]], // Lesser Troll's Blood Elixir
  3390: [1, 3, 'Alchemy', [3355, 1], [2452, 1], [3372, 1]], // Elixir of Lesser Agility
  3575: [1, 3, 'Mining', [2772, 1]], // Iron Bar
  3824: [2, 3, 'Alchemy', [3818, 4], [3369, 4], [3372, 1]], // Shadow Oil
  3825: [1, 5, 'Alchemy', [3355, 1], [3821, 1], [3372, 1]], // Elixir of Lesser Fortitude
  3826: [1, 5, 'Alchemy', [3357, 1], [2453, 1], [3372, 1]], // Troll's Blood Elixir
  3827: [1, 5, 'Alchemy', [3820, 1], [3356, 1], [3372, 1]], // Mana Potion
  3829: [2, 5, 'Alchemy', [3358, 4], [3819, 2], [3372, 1]], // Frost Oil
  3860: [1, 3, 'Mining', [3858, 1]], // Mithril Bar
  3928: [1, 3, 'First Aid', [8925, 1], [3713, 1], [8838, 1]], // Superior Healing Potion
  4377: [1, 5.125, 'Engineering', [2838, 1]], // Heavy Blasting Powder
  4390: [3, 8, 'Engineering', [3575, 1], [4377, 1], [4306, 1]], // Iron Grenade
  4404: [5, 5.125, 'Engineering', [2842, 1]], // Silver Contact
  4623: [1, 5, 'Alchemy', [3858, 1], [3821, 1], [3372, 1]], // Lesser Stoneshield Potion
  5631: [1, 3, 'Alchemy', [5635, 1], [2450, 1], [3371, 1]], // Rage Potion
  5633: [1, 3, 'Alchemy', [5637, 1], [3356, 1], [3372, 1]], // Great Rage Potion
  5634: [1, 3, 'Alchemy', [6370, 2], [3820, 1], [3372, 1]], // Free Action Potion
  5997: [1, 3, 'Alchemy', [765, 1], [2447, 1], [3371, 1]], // Elixir of Minor Defense
  6048: [1, 3, 'Alchemy', [3369, 1], [3356, 1], [3372, 1]], // Shadow Protection Potion
  6049: [1, 3, 'Alchemy', [4402, 1], [6371, 1], [3372, 1]], // Fire Protection Potion
  6050: [1, 3, 'Alchemy', [3819, 1], [3821, 1], [3372, 1]], // Frost Protection Potion
  6051: [1, 3, 'Alchemy', [2453, 1], [2452, 1], [3371, 1]], // Holy Protection Potion
  6052: [1, 3, 'Alchemy', [3357, 1], [3820, 1], [3372, 1]], // Nature Protection Potion
  6149: [1, 3, 'Alchemy', [3358, 1], [3821, 1], [3372, 1]], // Greater Mana Potion
  6370: [1, 5, 'Alchemy', [6358, 2], [3371, 1]], // Blackmouth Oil
  6371: [2, 5, 'Alchemy', [6359, 2], [3371, 1]], // Fire Oil
  6373: [1, 3, 'Alchemy', [6371, 2], [3356, 1], [3372, 1]], // Elixir of Fire Power
  7676: [1, 3, 'Cooking', [2452, 1], [159, 1]], // Thistle Tea
  7964: [1, 5.125, 'Blacksmithing', [7912, 1]], // Solid Sharpening Stone
  7965: [1, 5.125, 'Blacksmithing', [7912, 1]], // Solid Weightstone
  8410: [1, 0, '', [8391, 3], [8392, 2], [8393, 1]], // R.O.I.D.S.
  8411: [1, 0, '', [8392, 3], [8393, 2], [8394, 1]], // Lung Juice Cocktail
  8412: [1, 0, '', [8393, 3], [8396, 2], [8392, 1]], // Ground Scorpok Assay
  8423: [1, 0, '', [8394, 10], [8396, 2]], // Cerebral Cortex Compound
  8424: [1, 0, '', [8396, 10], [8391, 2]], // Gizzard Gum
  8949: [1, 3, 'Alchemy', [3820, 1], [3821, 1], [3372, 1]], // Elixir of Agility
  8951: [1, 3, 'Alchemy', [3355, 1], [3821, 1], [3372, 1]], // Elixir of Defense
  8956: [1, 3, 'Alchemy', [4625, 1], [3821, 1], [8925, 1]], // Oil of Immolation
  9030: [1, 3, 'Alchemy', [7067, 1], [3821, 1], [8925, 1]], // Restorative Potion
  9036: [1, 3, 'Alchemy', [3358, 1], [8831, 1], [8925, 1]], // Magic Resistance Potion
  9088: [1, 3, 'Alchemy', [8836, 1], [8839, 1], [8925, 1]], // Gift of Arthas
  9155: [1, 3, 'Alchemy', [8839, 1], [3821, 1], [8925, 1]], // Arcane Elixir
  9179: [1, 3, 'Alchemy', [8839, 1], [3358, 1], [8925, 1]], // Elixir of Greater Intellect
  9187: [1, 3, 'Alchemy', [8838, 1], [3821, 1], [8925, 1]], // Elixir of Greater Agility
  9206: [1, 3, 'Alchemy', [8838, 1], [8846, 1], [8925, 1]], // Elixir of Greater Strength
  9224: [1, 3, 'Alchemy', [8846, 1], [8845, 1], [8925, 1]], // Potion of Demon Slaying
  9264: [1, 3, 'Alchemy', [8845, 2], [8925, 1]], // Elixir of Shadow Power
  10505: [1, 8, 'Engineering', [7912, 2]], // Solid Blasting Powder
  10507: [2, 8, 'Engineering', [10505, 1], [4306, 1]], // Solid Dynamite
  10560: [1, 8, 'Engineering', [3860, 1], [4338, 1], [10505, 1]], // Unstable Trigger
  10646: [1, 25, 'Engineering', [4338, 1], [10505, 3], [10560, 1]], // Goblin Sapper Charge
  11371: [1, 3, 'Mining', [11370, 8]], // Dark Iron Bar
  11566: [6, 0, '', [11188, 10], [11186, 10]], // Crystal Charge
  12190: [1, 3, 'Alchemy', [8831, 3], [8925, 1]], // Dreamless Sleep Potion
  12217: [1, 3, 'Cooking', [12037, 1], [4402, 1], [2692, 1]], // Dragonbreath Chili
  12359: [1, 3, 'Mining', [10620, 1]], // Thorium Bar
  12404: [1, 8, 'Blacksmithing', [12365, 1]], // Dense Sharpening Stone
  12450: [3, 0, '', [12430, 3]], // Juju Flurry
  12451: [3, 0, '', [12431, 3]], // Juju Power
  12455: [3, 0, '', [12432, 3]], // Juju Ember
  12457: [3, 0, '', [12434, 3]], // Juju Chill
  12458: [3, 0, '', [12433, 3]], // Juju Guile
  12459: [3, 0, '', [12435, 3]], // Juju Escape
  12460: [3, 0, '', [12436, 3]], // Juju Might
  12643: [1, 8, 'Blacksmithing', [12365, 1]], // Dense Weightstone
  13423: [2, 3, 'Alchemy', [13422, 1], [3372, 1]], // Stonescale Oil
  13442: [1, 3, 'Alchemy', [8846, 2], [8925, 1]], // Mighty Rage Potion
  13443: [1, 3, 'Alchemy', [8838, 1], [8839, 1], [8925, 1]], // Superior Mana Potion
  13444: [1, 3, 'Alchemy', [13463, 2], [13467, 1], [8925, 1]], // Major Mana Potion
  13445: [1, 3, 'Alchemy', [13423, 2], [8838, 1], [8925, 1]], // Elixir of Greater Defense
  13446: [1, 3, 'First Aid', [8925, 1], [3713, 3], [13464, 1]], // Major Healing Potion
  13452: [1, 3, 'Alchemy', [13465, 2], [13466, 2], [8925, 1]], // Elixir of the Mongoose
  13453: [1, 3, 'Alchemy', [8846, 2], [13466, 2], [8925, 1]], // Elixir of Brute Force
  13454: [1, 3, 'Alchemy', [13463, 2], [13465, 1], [8925, 1]], // Greater Arcane Elixir
  13455: [1, 3, 'Alchemy', [13423, 3], [10620, 1], [8925, 1]], // Greater Stoneshield Potion
  13456: [1, 3, 'Alchemy', [7070, 1], [13463, 1], [8925, 1]], // Greater Frost Protection Potion
  13457: [1, 3, 'Alchemy', [7068, 1], [13463, 1], [8925, 1]], // Greater Fire Protection Potion
  13458: [1, 3, 'Alchemy', [7067, 1], [13463, 1], [8925, 1]], // Greater Nature Protection Potion
  13459: [1, 3, 'Alchemy', [3824, 1], [13463, 1], [8925, 1]], // Greater Shadow Protection Potion
  13461: [1, 3, 'Alchemy', [11176, 1], [13463, 1], [8925, 1]], // Greater Arcane Protection Potion
  13462: [1, 3, 'Alchemy', [13467, 2], [13466, 2], [8925, 1]], // Purification Potion
  13506: [1, 25, 'Alchemy', [13423, 30], [13465, 10], [13468, 1], [8925, 1]], // Flask of Petrification
  13510: [1, 25, 'Alchemy', [8846, 20], [13423, 6], [13468, 1], [8925, 1]], // Flask of the Titans
  13511: [1, 25, 'Alchemy', [13463, 20], [13467, 6], [13468, 1], [8925, 1]], // Flask of Distilled Wisdom
  13512: [1, 25, 'Alchemy', [13463, 20], [13465, 6], [13468, 1], [8925, 1]], // Flask of Supreme Power
  13513: [1, 25, 'Alchemy', [13467, 20], [13465, 6], [13468, 1], [8925, 1]], // Flask of Chromatic Resistance
  15992: [1, 8, 'Engineering', [12365, 2]], // Dense Blasting Powder
  15993: [3, 8, 'Engineering', [15994, 1], [12359, 3], [15992, 3], [14047, 3]], // Thorium Grenade
  15994: [1, 8, 'Engineering', [12359, 3], [14047, 1]], // Thorium Widget
  16005: [3, 8, 'Engineering', [15994, 2], [11371, 1], [15992, 3], [14047, 3]], // Dark Iron Bomb
  17708: [1, 3, 'Alchemy', [3819, 2], [3358, 1], [3372, 1]], // Elixir of Frost Power
  18253: [1, 3, 'Alchemy', [10286, 1], [13464, 4], [13463, 4], [18256, 1]], // Major Rejuvenation Potion
  18262: [1, 8, 'Blacksmithing', [7067, 2], [12365, 3]], // Elemental Sharpening Stone
  18588: [1, 5.125, 'Engineering', [4306, 1], [10505, 1], [260801, 1]], // Ez-Thro Dynamite II
  18641: [2, 8, 'Engineering', [15992, 2], [14047, 3]], // Dense Dynamite
  19440: [3, 3, 'First Aid', [19441, 1]], // Powerful Anti-Venom
  20002: [1, 3, 'Alchemy', [13463, 2], [13464, 1], [8925, 1]], // Greater Dreamless Sleep Potion
  20007: [1, 3, 'Alchemy', [13463, 1], [13466, 2], [8925, 1]], // Mageblood Elixir
  20008: [1, 3, 'Alchemy', [13467, 2], [13465, 2], [10286, 2], [8925, 1]], // Living Action Potion
  20744: [5, 5, 'Enchanting', [3371, 1], [10940, 1], [17034, 1]], // Minor Wizard Oil
  20745: [5, 5, 'Enchanting', [3372, 1], [11083, 1], [17034, 2]], // Minor Mana Oil
  20746: [5, 5, 'Enchanting', [3372, 1], [11137, 1], [17035, 2]], // Lesser Wizard Oil
  20747: [5, 5, 'Enchanting', [8831, 1], [8925, 1], [11176, 1]], // Lesser Mana Oil
  20748: [5, 5, 'Enchanting', [14344, 2], [8831, 3], [18256, 1]], // Brilliant Mana Oil
  20749: [5, 5, 'Enchanting', [14344, 2], [4625, 3], [18256, 1]], // Brilliant Wizard Oil
  20750: [5, 5, 'Enchanting', [16204, 3], [4625, 2], [8925, 1]], // Wizard Oil
  21546: [1, 3, 'Alchemy', [6371, 3], [4625, 3], [8925, 1]], // Elixir of Holy Power
  241650: [1, 3, 'Alchemy', [8925, 1], [13466, 1], [730, 1]], // Major Discolored Healing Potion
  246948: [1, 3, 'Alchemy', [3819, 4], [8846, 1], [3372, 1]], // Distilled Firewater
  247754: [1, 3, 'Alchemy', [2447, 1], [3371, 1]], // Minor Arcane Elixir
  249430: [1, 5, 'Alchemy', [3372, 1], [249424, 2]], // Magenta Dye
  249726: [1, 5, 'Mining', [249426, 2], [3857, 1]], // Azerothium Bar
  250328: [1, 3, 'Alchemy', [13463, 3], [8846, 1], [8925, 1]], // Elixir of Cunning
  250329: [1, 3, 'Alchemy', [13464, 2], [8838, 2], [8925, 1]], // Elixir of the Phalanx
  250330: [1, 3, 'Alchemy', [785, 2], [2453, 1], [3371, 1]], // Minor Cleric's Elixir
  250331: [1, 3, 'Alchemy', [3356, 2], [3357, 2], [3372, 1]], // Lesser Cleric's Elixir
  250332: [1, 3, 'Alchemy', [3819, 2], [4625, 2], [3372, 1]], // Cleric's Elixir
  250333: [1, 3, 'Alchemy', [8836, 2], [8831, 1], [8925, 1]], // Greater Cleric's Elixir
  250334: [1, 3, 'Alchemy', [3821, 4], [3372, 1]], // Elixir of Fortitude
  250335: [1, 3, 'Alchemy', [8838, 3], [8925, 1]], // Elixir of Greater Fortitude
  250336: [1, 3, 'Alchemy', [13464, 3], [13463, 1], [8925, 1]], // Elixir of Wicked Regeneration
  250337: [1, 3, 'Alchemy', [13463, 3], [13465, 2], [8925, 1]], // Elixir of the Owl
  250338: [1, 3, 'Alchemy', [13463, 3], [13464, 2], [8925, 1]], // Elixir of Sages
  250339: [1, 3, 'Alchemy', [785, 2], [3371, 1]], // Minor Mageblood Elixir
  250340: [1, 3, 'Alchemy', [3356, 3], [3371, 1]], // Lesser Mageblood Elixir
  250341: [1, 3, 'Alchemy', [8839, 2], [8836, 1], [8925, 1]], // Greater Mageblood Elixir
  250342: [1, 3, 'Alchemy', [3356, 4], [3372, 1]], // Lesser Arcane Elixir
  250343: [1, 3, 'Alchemy', [13464, 3], [8838, 1], [8925, 1]], // Elixir of Nature Power
  250344: [1, 3, 'Alchemy', [2449, 2], [2447, 1], [3371, 1]], // Elixir of Minor Spirit
  250345: [1, 3, 'Alchemy', [3355, 2], [785, 1], [3371, 1]], // Elixir of Lesser Spirit
  250346: [1, 3, 'Alchemy', [3358, 3], [3356, 1], [3372, 1]], // Elixir of Spirit
  250347: [1, 3, 'Alchemy', [8836, 2], [8831, 2], [8925, 1]], // Elixir of Greater Spirit
  250348: [1, 3, 'Alchemy', [13463, 2], [8846, 1], [8925, 1]], // Elixir of the Whale
  250349: [1, 3, 'Alchemy', [3355, 3], [3821, 1], [3372, 1]], // Elixir of Strength
  250350: [1, 3, 'Alchemy', [8846, 2], [8845, 1], [8925, 1]], // Elixir of Ferocity
  250351: [1, 3, 'Alchemy', [8846, 2], [8839, 1], [8925, 1]], // Elixir of the Grizzly
  250353: [1, 3, 'Alchemy', [3356, 3], [3372, 1]], // Elixir of Lesser Intellect
  250354: [1, 3, 'Alchemy', [3358, 3], [3372, 1]], // Elixir of Intellect
  250932: [1, 3, 'Alchemy', [765, 1], [2447, 1], [3371, 1]], // Minor Spellblasting Potion
  250933: [1, 3, 'Alchemy', [785, 1], [765, 2], [3371, 1]], // Lesser Spellblasting Potion
  250934: [1, 3, 'Alchemy', [3355, 1], [3369, 1], [3371, 1]], // Spellblasting Potion
  250935: [1, 3, 'Alchemy', [3356, 2], [3818, 1], [3372, 1]], // Greater Spellblasting Potion
  250936: [1, 3, 'Alchemy', [3819, 2], [3358, 2], [3372, 1]], // Superior Spellblasting Potion
  250937: [1, 3, 'Alchemy', [13463, 2], [13465, 1], [8925, 1]], // Major Spellblasting Potion
  250938: [1, 3, 'Alchemy', [2449, 1], [765, 1], [3371, 1]], // Minor Frenzy Potion
  250939: [1, 3, 'Alchemy', [2450, 1], [2449, 2], [3371, 1]], // Lesser Frenzy Potion
  250940: [1, 3, 'Alchemy', [3818, 2], [2450, 2], [3372, 1]], // Frenzy Potion
  250941: [1, 3, 'Alchemy', [4625, 3], [3818, 2], [3372, 1]], // Greater Frenzy Potion
  250942: [1, 3, 'Alchemy', [8839, 3], [4625, 2], [8925, 1]], // Superior Frenzy Potion
  250943: [1, 3, 'Alchemy', [13466, 2], [8839, 2], [8925, 1]], // Major Frenzy Potion
  250944: [1, 3, 'Alchemy', [785, 2], [2453, 1], [3371, 1]], // Minor Mender's Potion
  250945: [1, 3, 'Alchemy', [3356, 2], [3357, 2], [3372, 1]], // Lesser Mender's Potion
  250946: [1, 3, 'Alchemy', [3819, 2], [4625, 2], [3372, 1]], // Mender's Potion
  250947: [1, 3, 'Alchemy', [8836, 2], [8831, 1], [8925, 1]], // Greater Mender's Potion
  250948: [1, 3, 'Alchemy', [8838, 2], [8836, 1], [8925, 1]], // Superior Mender's Potion
  250949: [1, 3, 'Alchemy', [13463, 2], [8838, 1], [8925, 1]], // Major Mender's Potion
  250954: [1, 3, 'Alchemy', [4625, 2], [3819, 2], [8925, 1]], // Potion of Elemental Purging
  250955: [1, 3, 'Alchemy', [8846, 2], [13466, 2], [18256, 1]], // Potion of Beast Slaying
  260796: [1, 12.5, 'Engineering', [4234, 1], [249430, 1]], // No Slip SAF-T Padding
  260798: [1, 12.5, 'Engineering', [4377, 2], [2592, 1], [260796, 1]], // SAF-T Jumbo Dynamite
  260801: [1, 25, 'Engineering', [4404, 1], [249428, 1]], // EZ-Thro Fireproof Fuse
  260813: [1, 60, 'Engineering', [12359, 1], [249726, 1]], // SAF-T Tube
  260814: [1, 60, 'Engineering', [15992, 2], [14047, 3], [260813, 1]], // SAF-T Clever Dynamite
  260815: [1, 60, 'Engineering', [12359, 2], [249429, 1]], // EZ-Thro Shell
  260816: [1, 60, 'Engineering', [15994, 1], [12359, 3], [15992, 3], [14047, 3], [260815, 1]], // EZ-Thro Thorium Grenade
  274273: [1, 3, 'Alchemy', [248822, 1], [248821, 12], [13464, 9], [18256, 1]], // Flask of Natural Accuracy
  274274: [1, 3, 'Alchemy', [248822, 1], [248821, 18], [13465, 6], [18256, 1]], // Flask of Natural Aggression
  274275: [1, 3, 'Alchemy', [248822, 1], [248823, 12], [13463, 9], [18256, 1]], // Flask of Natural Precision
  274276: [1, 3, 'Alchemy', [248822, 1], [248823, 18], [13467, 6], [18256, 1]], // Flask of Natural Swiftness
  // Food. One a craft and three seconds each, as Classic's cooking has it.
  13928: [1, 3, 'Cooking', [13755, 1], [3713, 1]], // Grilled Squid
  13932: [1, 3, 'Cooking', [13760, 1]], // Poached Sunscale Salmon
  13935: [1, 3, 'Cooking', [13889, 1], [3713, 1]], // Baked Salmon
  249870: [1, 3, 'Cooking', [8766, 1], [13465, 2]], // Sage's Tea
  249876: [1, 3, 'Cooking', [8766, 1], [3713, 4], [8146, 1]], // Wicked Smoothie
  250069: [1, 3, 'Cooking', [12203, 3], [3713, 3]], // Flank au Poivre
  250070: [1, 3, 'Cooking', [3730, 3], [3713, 3]], // Bear Bruscitti
  250075: [1, 3, 'Cooking', [12184, 3], [3713, 4]], // Prehistoric Pulled Raptor
  250081: [1, 3, 'Cooking', [7974, 3], [3713, 4]], // Clam Linguine
};
// Everything that gets gathered, bought or looted: item id -> [name, icon, group].
WDW.MATERIALS = {
  159: ["Refreshing Spring Water", 'inv_drink_07', 'Odds & Ends'],
  730: ["Murloc Eye", 'inv_misc_eye_01', 'Odds & Ends'],
  765: ["Silverleaf", 'inv_misc_herb_10', 'Herbs'],
  785: ["Mageroyal", 'inv_jewelry_talisman_03', 'Herbs'],
  2447: ["Peacebloom", 'inv_misc_flower_02', 'Herbs'],
  2449: ["Earthroot", 'inv_misc_herb_07', 'Herbs'],
  2450: ["Briarthorn", 'inv_misc_root_01', 'Herbs'],
  2452: ["Swiftthistle", 'inv_misc_herb_04', 'Herbs'],
  2453: ["Bruiseweed", 'inv_misc_herb_01', 'Herbs'],
  2592: ["Wool Cloth", 'inv_fabric_wool_01', 'Odds & Ends'],
  2678: ["Mild Spices", 'inv_misc_food_wheat_02', 'Odds & Ends'],
  2692: ["Hot Spices", 'inv_misc_food_legion_dalapenopepper', 'Odds & Ends'],
  2772: ["Iron Ore", 'inv_ore_iron_01', 'Ore & Stone'],
  2775: ["Silver Ore", 'inv_stone_16', 'Ore & Stone'],
  2835: ["Rough Stone", 'inv_stone_06', 'Ore & Stone'],
  2836: ["Coarse Stone", 'inv_stone_09', 'Ore & Stone'],
  2838: ["Heavy Stone", 'inv_stone_12', 'Ore & Stone'],
  3355: ["Wild Steelbloom", 'inv_misc_flower_01', 'Herbs'],
  3356: ["Kingsblood", 'inv_misc_herb_03', 'Herbs'],
  3357: ["Liferoot", 'inv_misc_root_02', 'Herbs'],
  3358: ["Khadgar's Whisker", 'inv_misc_herb_08', 'Herbs'],
  3369: ["Grave Moss", 'inv_misc_dust_02', 'Herbs'],
  3371: ["Empty Vial", 'inv_potion_84', 'Vials'],
  3372: ["Leaded Vial", 'inv_potion_85', 'Vials'],
  3713: ["Soothing Spices", 'inv_misc_food_vendor_rice', 'Odds & Ends'],
  3818: ["Fadeleaf", 'inv_misc_herb_12', 'Herbs'],
  3819: ["Wintersbite", 'inv_misc_flower_03', 'Herbs'],
  3820: ["Stranglekelp", 'inv_misc_herb_11', 'Herbs'],
  3821: ["Goldthorn", 'inv_misc_herb_15', 'Herbs'],
  3857: ["Coal", 'inv_ore_tin_01', 'Ore & Stone'],
  3858: ["Mithril Ore", 'inv_ore_mithril_02', 'Ore & Stone'],
  4234: ["Heavy Leather", 'inv_misc_leatherscrap_07', 'Odds & Ends'],
  4306: ["Silk Cloth", 'inv_fabric_silk_01', 'Odds & Ends'],
  4338: ["Mageweave Cloth", 'inv_fabric_mageweave_01', 'Odds & Ends'],
  4402: ["Small Flame Sac", 'inv_misc_organ_06', 'Odds & Ends'],
  4625: ["Firebloom", 'inv_misc_herb_19', 'Herbs'],
  5635: ["Sharp Claw", 'inv_misc_monsterclaw_03', 'Odds & Ends'],
  5637: ["Large Fang", 'inv_misc_bone_08', 'Odds & Ends'],
  6358: ["Oily Blackmouth", 'inv_misc_monsterhead_04', 'Odds & Ends'],
  6359: ["Firefin Snapper", 'inv_misc_monsterhead_01', 'Odds & Ends'],
  7067: ["Elemental Earth", 'inv_ore_iron_01', 'Odds & Ends'],
  7068: ["Elemental Fire", 'spell_fire_fire', 'Odds & Ends'],
  7070: ["Elemental Water", 'inv_potion_03', 'Odds & Ends'],
  7912: ["Solid Stone", 'inv_stone_10', 'Ore & Stone'],
  8391: ["Snickerfang Jowl", 'inv_misc_food_16', 'Turn-Ins'],
  8392: ["Blasted Boar Lung", 'inv_misc_organ_06', 'Turn-Ins'],
  8393: ["Scorpok Pincer", 'inv_misc_birdbeck_02', 'Turn-Ins'],
  8394: ["Basilisk Brain", 'inv_misc_organ_03', 'Turn-Ins'],
  8396: ["Vulture Gizzard", 'inv_misc_organ_05', 'Turn-Ins'],
  8831: ["Purple Lotus", 'inv_misc_herb_17', 'Herbs'],
  8836: ["Arthas' Tears", 'inv_misc_herb_13', 'Herbs'],
  8838: ["Sungrass", 'inv_misc_herb_18', 'Herbs'],
  8839: ["Blindweed", 'inv_misc_herb_14', 'Herbs'],
  8845: ["Ghost Mushroom", 'inv_mushroom_08', 'Herbs'],
  8846: ["Gromsblood", 'inv_misc_herb_16', 'Herbs'],
  8925: ["Crystal Vial", 'inv_potion_86', 'Vials'],
  10286: ["Heart of the Wild", 'inv_misc_herb_08', 'Odds & Ends'],
  10620: ["Thorium Ore", 'inv_ore_thorium_02', 'Ore & Stone'],
  10940: ["Strange Dust", 'inv_enchant_duststrange', 'Odds & Ends'],
  11083: ["Soul Dust", 'inv_enchant_dustsoul', 'Odds & Ends'],
  11137: ["Vision Dust", 'inv_enchant_dustvision', 'Odds & Ends'],
  11176: ["Dream Dust", 'inv_enchant_dustdream', 'Odds & Ends'],
  11186: ["Red Power Crystal", 'inv_misc_gem_ruby_03', 'Turn-Ins'],
  11188: ["Yellow Power Crystal", 'inv_misc_gem_topaz_02', 'Turn-Ins'],
  11370: ["Dark Iron Ore", 'inv_ore_mithril_01', 'Ore & Stone'],
  12037: ["Mystery Meat", 'inv_misc_food_67', 'Odds & Ends'],
  12365: ["Dense Stone", 'inv_misc_stonetablet_07', 'Ore & Stone'],
  12430: ["Frostsaber E'ko", 'inv_stone_01', 'Turn-Ins'],
  12431: ["Winterfall E'ko", 'inv_stone_01', 'Turn-Ins'],
  12432: ["Shardtooth E'ko", 'inv_stone_01', 'Turn-Ins'],
  12433: ["Wildkin E'ko", 'inv_stone_01', 'Turn-Ins'],
  12434: ["Chillwind E'ko", 'inv_stone_01', 'Turn-Ins'],
  12435: ["Ice Thistle E'ko", 'inv_stone_01', 'Turn-Ins'],
  12436: ["Frostmaul E'ko", 'inv_stone_01', 'Turn-Ins'],
  13422: ["Stonescale Eel", 'inv_misc_fish_11', 'Odds & Ends'],
  13463: ["Dreamfoil", 'inv_misc_herb_dreamfoil', 'Herbs'],
  13464: ["Golden Sansam", 'inv_misc_herb_sansamroot', 'Herbs'],
  13465: ["Mountain Silversage", 'inv_misc_herb_mountainsilversage', 'Herbs'],
  13466: ["Plaguebloom", 'inv_misc_herb_plaguebloom', 'Herbs'],
  13467: ["Icecap", 'inv_misc_herb_icecap', 'Herbs'],
  13468: ["Black Lotus", 'inv_misc_herb_blacklotus', 'Herbs'],
  14047: ["Runecloth", 'inv_fabric_purplefire_01', 'Odds & Ends'],
  14344: ["Large Brilliant Shard", 'inv_enchant_shardbrilliantlarge', 'Odds & Ends'],
  16204: ["Illusion Dust", 'inv_enchant_dustillusion', 'Odds & Ends'],
  17034: ["Maple Seed", 'inv_misc_food_02', 'Odds & Ends'],
  17035: ["Stranglethorn Seed", 'inv_misc_food_02', 'Odds & Ends'],
  18256: ["Imbued Vial", 'inv_potion_87', 'Vials'],
  19441: ["Huge Venom Sac", 'inv_misc_organ_04', 'Odds & Ends'],
  248821: ["Demonsage", 'inv_misc_herb_heartblossom', 'Herbs'],
  248822: ["Death Lotus", 'inv_nulllotus_void', 'Herbs'],
  248823: ["Marefoil", 'item_herbc', 'Herbs'],
  249424: ["Rosecap", 'inv_misc_herb_talandrasrose', 'Herbs'],
  249426: ["Pitchblende", 'inv_ore_elethium_nugget', 'Ore & Stone'],
  249428: ["Pristine Hide", 'inv_leatherworking_90_leatherhide', 'Odds & Ends'],
  249429: ["Pristine Scale", 'inv_misc_monsterscales_09', 'Odds & Ends'],
  3730: ["Big Bear Meat", 'item_3730', 'Odds & Ends'],
  7974: ["Zesty Clam Meat", 'item_7974', 'Odds & Ends'],
  8146: ["Wicked Claw", 'item_8146', 'Odds & Ends'],
  8766: ["Morning Glory Dew", 'item_8766', 'Odds & Ends'],
  12184: ["Raptor Flesh", 'item_12184', 'Odds & Ends'],
  12203: ["Red Wolf Meat", 'item_12203', 'Odds & Ends'],
  13755: ["Raw Winter Squid", 'item_13755', 'Odds & Ends'],
  13760: ["Raw Sunscale Salmon", 'item_13760', 'Odds & Ends'],
  13889: ["Raw Whitescale Salmon", 'item_13889', 'Odds & Ends'],
};
})(globalThis.WDW = globalThis.WDW || {});
