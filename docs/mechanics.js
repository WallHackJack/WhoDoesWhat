// What each boss does, as bars on the Tempo tab: debuffs on the raid, the boss's own phases,
// its casts and its adds, and which add is the one to kill while it lives. The names are the
// combat log's. A boss that isn't in MECHANICS still gets every debuff it put on anybody and
// everything it summoned, only without a word on what they do.
//
// Rows: { kind, name, spells, says, ... }
//   on    a debuff (or, with `helps`, a gift) on raiders. `self` for one the log says raiders
//         put on themselves; `each` gives every raider a row, as tall as its stacks out of `each`.
//   boss  something on the boss or an add of its own.
//   cast  a tick for every time one went off, and with `stop` for every time one was begun.
//         `theirs` ones show in a raider's own chart where they hit that raider.
//   phase the boss is out of reach (from PHASES, added by itself).
//   add   something that spawns: up from its spawn to its death. `lasts` for one that never dies.
// `key` rows show in every raider's own chart too, not only in the raid's.
(function (WDW) {
'use strict';

const row = (kind) => (name, says = '', more = {}) => ({ kind, name, spells: [name], says, ...more });
const on = row('on'), boss = row('boss'), cast = row('cast'), add = row('add');
const key = { key: true }, self = { self: true }, theirs = { theirs: true };

// Adds that are the main target while they live, by encounter. Grades and uptimes follow.
const FOCUS = { 3486: ['Fire Totem', 'Water Totem', 'Wind Totem', 'Earth Totem'], 3490: ['Avatar of Vengeance'] };
// Those that live too short for bleeds and curses to be worth keeping on them: while one is up
// nothing is asked of anybody, on it or on the boss.
const BRIEF = { 3486: 'Totems' };

// Those the raid goes back and forth between, one main target at a time (Jack, of Ala'ro's two
// Huntresses). The boss of the fight isn't asked about until the last of them is dead.
const TURNS = { 3342: ['Huntress Sylandris', 'Huntress Aelandra'], 3345: ['Gharalis the Abyssal', 'Kathris'] };

// Those who take turns as well, but overlap and are held by different tanks: what is on any of them
// counts all along. Only what a rogue leaves behind with each change isn't held against them (Jack).
const SWAPS = { 3339: ['Basaltus', 'Vaelorian', 'Astraea'] };
// When the raid went over to the next of them.
WDW.swapsOf = (detail) => (SWAPS[detail.enc] ? turnsOf(detail, SWAPS[detail.enc]).filter((f) => f.from).map((f) => f.from) : []);

// Adds the raid has to turn to while others stay on the boss, so they are named in the main target
// row and that is all: grades still go by the boss (Jack, of Onyxia's guards).
const VISITS = { 1084: { name: 'Onyxian Lair Guard', short: 'Lair Guards', says: 'Those with weapons go to them. Spells and arrows still reach Onyxia, so what is kept on a target is judged on her' } };
WDW.visitsOf = function (detail) {
  // The short-lived ones: a tank has no business leaving the boss for them, and nothing that works
  // over time does anything to them (Jack; in three pulls every poison, bleed and Ignite was IMMUNE).
  if (detail.enc in BRIEF) {
    const all = WDW.focusOf(detail).filter((f) => f.brief).sort((a, b) => a.from - b.from), boss = (WDW.bossesOf(detail)[0] || { name: 'the boss' }).name;
    return WDW.spans.union(all.map((f) => [f.from, f.to])).map(([from, to]) => {
      const here = all.filter((f) => f.from >= from && f.to <= to);
      return { name: BRIEF[detail.enc], short: BRIEF[detail.enc], from, to, faces: [...new Set(here.map((f) => f.name))].filter((name) => FACES[name]),
        says: `${here.map((f) => `${f.name} ${clock(f.from)} to ${clock(f.to)}`).join(', ')}. They are immune to bleeds, poisons and other damage over time, and tanks stay on ${boss}. Nobody loses anything for what is on ${boss} meanwhile` };
    });
  }
  const v = VISITS[detail.enc], all = v ? [...detail.foes.values()].filter((f) => f.name === v.name).map((f) => ({ from: Math.max(0, f.from), to: f.died ?? detail.seconds, died: f.died })) : [];
  return WDW.spans.union(all.map((f) => [f.from, f.to])).map(([from, to]) => {
    const here = all.filter((f) => f.from >= from && f.to <= to), dead = here.filter((f) => f.died !== undefined).map((f) => clock(f.died)).sort();
    return { name: v.name, short: v.short, from, to, says: `${here.length} up from ${clock(from)}${dead.length ? `, killed at ${dead.join(' and ')}` : ''}${dead.length < here.length ? `, ${dead.length ? here.length - dead.length : 'none'} ${dead.length ? 'not ' : ''}killed` : ''}. ${v.says}` };
  });
};

// Bosses that share their health and take turns being untouchable (99% less damage while the aura
// is on them): whoever hasn't got it is the main target, and with it on neither, both are, where
// what is kept on either counts (Jack, of Sylvestris and Stormwraith).
const TOGETHER = { 3340: { aura: "Elune's Grace", names: ['Sylvestris Dusksong', 'Stormwraith'] } };

WDW.unbleedable = (detail, guid) => detail.enc in BRIEF && FOCUS[detail.enc].includes((detail.foes.get(guid) || {}).name);

// Adds with a picture of their own (art/adds, by creature id), taken with the game's screenshots.
const FACES = {
  "Ala'ro": 250073, 'Archer': 264137, 'Avatar of Vengeance': 261108, 'Blackthorne Sentinel': 256481, 'Corrupted Tear': 264891, 'Druid of the Claw': 256478, 'Dryad': 263298, 'Earth Totem': 267484, 'Fire Totem': 267487, 'Fragmented Soul': 256819, 'Guardian Effigy': 272552, 'Huntress': 264133, 'Huntress Aelandra': 254160, 'Huntress Sylandris': 254161, 'Mist-Forgotten Horror': 257495, 'Onyxian Lair Guard': 267197, 'Onyxian Warder': 12129, 'Onyxian Whelp': 11262, 'Silken Tomb': 256746, 'Spirit of Vengeance': 264530, 'Treant': 249823, 'Treant Sapling': 264138, 'Water Totem': 267488, 'Wind Totem': 267489,
};

// The stretches of a fight when the boss itself is out of reach for everybody, by encounter.
// `during` names debuffs that are up for as long, or `casts` what the boss casts only then,
// again within `every` seconds. `before` and `after` are the most seconds it takes the boss to
// get away and the raid to be back on it: that much of the time out of reach belongs to it too.
// `tells` is what it does to the raid, for the hover text, and `ticks` marks each of its casts.
// `turns` is the wait for the boss once the last of the encounter's TURNS is dead.
// What marks a phase needs no row of its own in MECHANICS.
const PHASES = {
  1084: [{ name: 'Air phase', casts: ['Fireball'], every: 30, before: 12, after: 6, says: 'She is in the air, out of reach of weapons' }],
  3342: [{ name: 'No main target', turns: true, says: 'Both Huntresses are dead and Elder Minderel is not here yet' }],
  3487: [
    { name: 'Orb phase', casts: ['Inexorable Advance'], every: 12, before: 2, after: 6, says: 'He teleports away and sends orbs through the room', tells: 'Inexorable Advance: run to the other side', ticks: 'A wave of orbs sets off' },
    { name: 'Beaten', casts: ['Time Stop', 'Open Portal'], every: 20, before: 0, after: 6, says: 'He is beaten and opens a portal', tells: 'Time Stop holds the whole raid' },
  ],
  3490: [{ name: 'Shadow phase', during: ['Deepening Shadows'], before: 3, after: 6, says: 'The lights are out and she is out of reach', tells: 'Deepening Shadows hurts the whole raid every second' }],
};

const MECHANICS = {
  // Onyxia
  1084: [
    add('Onyxian Whelp', 'They come in waves in the air phase'), add('Onyxian Lair Guard', 'Tank and kill', key), add('Onyxian Warder'),
    boss('Breath', 'The deep breath across the room', key), cast('Flame Breath', 'Fire in front of her'), on('Engulfing Flames', 'Burning from the deep breath'),
    on('Bellowing Roar', 'Fear on the whole raid'), cast('Blast Nova', "The Lair Guards' explosion"), cast('Tail Sweep', 'Knocks back whoever stands behind her', theirs), cast('Knock Away', 'On the tank', theirs), cast('Wing Buffet', 'Knocks back whoever is in front', theirs),
  ],
  // Chillhowl
  3491: [
    boss('Frigid Squall', 'Pulls everyone in for 10 seconds, then a ground smash', key), on('Blizzard', 'Damage while the Squall pulls you in'),
    on('Bitter Cold', 'Stacks on the tank for the whole fight, and Rime Slam hits harder for each', { stacks: 17 }), cast('Rime Slam', 'Hits the tank, harder with every Bitter Cold'),
    on('Snowdrift', 'Standing in the snow'), cast('Stalagmite Upheaval', 'Two random raiders and everyone within 5 yards'), cast('Snowlder Toss', 'A boulder to step away from'), cast('Furious Smash', 'After each Squall: be out of 20 yards'),
  ],
  // Well of Sorrow
  3483: [
    on('Power Overwhelming', 'Everything you press is free and your haste climbs, but so does the damage you take. A dead Tear’s puddle takes it off', { helps: true, each: 40, self: true, key: true }),
    add('Corrupted Tear', 'Each leaves a puddle that takes Power Overwhelming off', key),
    cast('Merciless Flood', 'Frost damage to the whole raid'), cast('Hydraulic Press', 'A heavy hit on the tank'),
  ],
  // Khalith the Dreadspinner
  3489: [
    on('Fixate', 'Khalith walks after this raider: keep away from him', key), add('Coiled Gallows', 'Somebody is in the cocoon: break it', key),
    on('Ruinous Blight', 'Poison on everyone: cleanse it'), cast('Dreadful Pierce', 'A heavy hit on the tank'),
  ],
  // Amethrax
  3484: [
    on('Geode Pulse', 'Arcane damage to the whole raid'), on('Jagged Wounds', 'Crystal Breaker hits harder for each: swap tanks', { self: true, stacks: 3 }), cast('Crystal Breaker', 'Everyone in front of him'),
    cast('Amethyst Attunement', 'The small crystals fly in and leave an Unstable Amethyst', key), cast('Amethyst Expulsion', 'Small crystals fly out and leave an Unstable Amethyst', key), on('Unstable Amethyst', 'Standing too close to the big crystal'),
  ],
  // Elder Tangleclaw
  3486: [
    add('Fire Totem', 'Pulses fire, harder every time: kill it first', { ...key, hue: '#d9512c' }), add('Wind Totem', 'He swings faster and faster while it stands', { ...key, hue: '#a678e0' }), add('Water Totem', 'Locks raiders in bubbles', { ...key, hue: '#3f93d4' }), add('Earth Totem', 'Calls Raging Rumblers', { ...key, hue: '#5f9e3d' }), add('Raging Rumbler', 'The rock adds: four with each Earth Totem and one more every 5 seconds, until it dies and takes them all with it. The number is how many are up', { ...key, brood: 'Earth Totem', hue: '#b58a55' }),
    cast('Totemic Resurgence', 'All four totems at once, at 30%', key), boss('Furious Assault', "His attack speed from the Wind Totem", { on: 'Elder Tangleclaw', stacks: 21 }), on('Crushing Waters', 'In a bubble: break it'), cast('Chain Lightning', 'Jumps to anyone within 5 yards'),
  ],
  // Del'lynar Songwood
  3487: [
    boss('Arcane Cascade', 'The images channel: get 8 yards away', key), on('Arcane Vulnerability', 'From taking an Arcane Orb: the next one hurts far more', key), cast('Arcane Orb', 'Up to three raiders can soak it for the rest'),
    on('Runic Tempest', 'Hurts everyone within 5 yards: move out', key), on('Overflowing Mana', 'Standing in the puddles'),
  ],
  // Torment of the Sayaad
  3485: [
    on('Primal Attraction', 'Mind controlled until hit down to half health', key), boss('Love Crazed', 'Ravus and Darlissa too close together, or somebody reached them', key), on('Out With a Bang', 'Explodes after 6 seconds: carry it out', key),
    on('Wicked Discharge', 'Standing in the circles left behind'), cast('Passion Nova', 'Both at once, within 30 yards'), cast('Ravish', 'A heavy hit on the tanks'),
  ],
  // Sonya Darkhallow
  3490: [
    add('Avatar of Vengeance', 'The main target while it lives: Sonya takes 99% less damage', { ...key, hue: '#a33fd0' }), boss('Assimilate', 'Sonya is stunned and takes more damage: burn her', { helps: true, key: true }),
    on('Mark of the Raven', "An owl's beam: put a pillar between you", key), on('Trap of Night', 'Stepped on a rune and rooted', self),
    on('Fan of Knives', 'Bleeding for 15 seconds'), on('Shadow Strike', 'The tank loses nearly all armor'), cast('Shadow Barrage', 'Three in every darkness: run 15 yards out'), on('Shadow Pool', 'Standing in a pool'),
    add('Spirit of Vengeance', "Can't be killed, and leaves with the Avatar", { lasts: true }),
  ],
  // Bandalar, Summit Guardian
  3337: [
    boss('Force of Nature', 'Calls seven Treants', key), add('Treant', 'Gather and cleave them', key), on("Heaven's Wrath", 'Lightning strikes 10 yards around you when it ends', { ...key, bombs: true }), on('Entangling Roots', 'Rooted: dispel it'), cast('Wild Slash', 'Everyone in front of him'),
  ],
  // Old Gloomlurker
  3338: [
    add('Mist-Forgotten Horror', 'Hurts the whole raid until it dies: find it', { key: true, lasts: true }), boss('Renewing Fog', '', { on: 'Mist-Forgotten Horror' }), cast('Gruesome Wail', 'Damage to the raid'), cast('Mournful Blow', 'On the tank'),
  ],
  // Gharalis the Abyssal
  3345: [
    on('Boiling Scream', 'Damage over 30 seconds on everyone'), on('Vicious Bite', 'A bleed on the tank: swap'), on('Reeking Miasma', 'Hurts those near you: jump in the water', key), on('Rotting Spit', 'Standing in the pool'),
    boss('Unstable Possession', 'He takes 20% more damage', { helps: true, key: true }), on('Piercing Wail', 'The fight is over'),
  ],
  // Kathris the Haunted
  3346: [
    boss('Soul Tether', 'Souls walk in: kill them before they reach her', key), add('Fragmented Soul', 'Each that lives gives everyone Malady', key), on('Malady', 'For every soul that got through', { stacks: 8 }),
    { ...on('Soul Rip', 'A soul will leave you'), key: true }, on('Fractured Soul', 'Your soul is out', self), boss('Haunt', 'Pulses damage on everyone', key), cast('Shriek', 'Silences for 6 seconds: interrupt it', { stop: true }),
    on('Shrouding Bolt', 'The next one on this tank hurts twice as much'), on('Tortured Mind'), on('Aura of Fear', 'Running in fear'), on('Shadow Vent', 'Standing in a puddle'),
  ],
  // Priestess of the Eclipse
  3341: [
    on('Lunar Mark', 'Leaves a Collapsing Star where it is dispelled', key), on('Umbral Mark', 'Leaves an Umbral Collapse where it is dispelled', key), on('Lunar Fire', 'Hurts everyone within 20 yards when it ends'), on('Umbral Fire', 'Hurts everyone within 20 yards when it ends'),
    on('Collapsing Star', 'Slowed beside the star'), on('Umbral Collapse', 'Being pulled in'), boss('Astral Bulwark', 'Hitting her drains your mana: stop', key), boss('Lunar Cascade', 'Damage and three knockbacks', key), cast('Starfall', 'Arcane damage around the room'),
  ],
  // The Restoration of Ala'ro
  3342: [
    add('Huntress Sylandris', 'Makes every other add hit harder: kill first', key), add('Huntress Aelandra', 'Makes every other add hit harder: kill first', key), boss('Lunar Rage', 'A huge hit beside a Huntress: run', key),
    add('Druid of the Talon', "Debilitates Ala'ro until it dies"), add('Druid of the Claw'), add('Blackthorne Sentinel'), on('Lucent Beam', 'Standing in the beam'),
    on('Moonfire', 'From Elder Minderel'), on('Faerie Fire', 'Less armor: swap tanks'), { ...on('Prismatic Affliction', 'Bloom, Wither or Enfeeble: dispel it'), spells: ['Bloom', 'Wither', 'Enfeeble'] }, on('Cyclonic Winds', 'Caught by the tornado: it can be dodged, so the time stunned is graded'),
  ],
  // Tracker Stillwind
  3343: [
    boss('Frosted Armaments', 'His blade chills', key), boss('Fiery Armaments', 'His blade burns everyone near the tank', key), boss('Enrage', 'At 15%: finish him', key), boss('Multi-Shot', 'A cone: move out of it', key),
    on('Serrated Barb', 'Six raiders bleed'), on('Chilling Blade', 'Stacks on the tank', { stacks: 4 }), on('Pierce Armor', 'The tank loses 75% armor: swap'), cast('Freezing Arrow', 'Traps under three raiders'), cast('Howling Wind', 'Pushes everyone to the edge', key),
  ],
  // Ancient of Decay
  3344: [
    boss('Putrefaction', 'Mushrooms come up where you stood: move', key), { ...cast('Spore Explosion', 'The mushrooms go off') }, on('Mycosis', 'A disease: cleanse it', { self: true, key: true }), on('Spore-Scarred', 'More nature damage taken for each', { self: true, stacks: 3 }),
    on('Rotting Breath', 'Less healing on the tank: swap', { stacks: 2 }), cast('Putrid Strike', 'On the tank'),
  ],
  // Time-Lost Battalion
  3339: [
    boss('Metamorphosis', 'Vaelorian turns into a demon', key), boss('Prismatic Aegis', "Break Astraea's shield", key), on('Fel Kindling', 'Hurts those near you: dispel it', key), on('Fel Fire', 'Standing in the fire'), on('Chaos Brand', 'On the tank'),
    cast('Boulder Toss', 'Step out of its way'), cast('Avalanche Wave', 'Throws the raid in the air'), on('Curse of the Mountain', 'Rooted: decurse'), on('Arcane Bloom', 'Dispelling it hurts those near you'), on('Phasic Rend', 'Explodes on the raid when it ends', { stacks: 2 }),
    add('Archer'), add('Huntress'), add('Dryad'), add('Treant Sapling'), add('Breath Stalker'), add('Arcane Bloom Stalker'), on('Slow Poison', 'From the Dryads'),
  ],
  // Sylvestris and Stormwraith
  3340: [
    boss("Elune's Grace", 'Takes 99% less damage: hit the other one', key), boss('Lightning Aura', '', key), on('Ruination', 'A curse: decurse it', key), on('Storm Leap', 'Slowed'), on('Rain of Arrows', 'Standing in the arrows'), on('Rupture', 'A bleed on the tank', { stacks: 2 }), cast('Ricochet', 'Jumps to those near you'), cast('Charged Shot', 'Knocks the tank back'),
  ],
  // Council of Thorns
  3347: [
    boss('Dire Cat Form', 'Baelin tears at his tank', key), boss('Dire Bear Form', 'Baelin roars', key), boss('Stun', 'Baelin takes 25% more damage', { helps: true, key: true }), boss('Empowering Roar', 'All four hit 10% harder for each', { stacks: 2 }), cast('Tranquility', 'Interrupt it', { stop: true, key: true }),
    on('Emerald Weakness', 'Too close to Elder Sendariel: less healing', self), on('Astral Weakness', 'Too close to Lady Starsong: more arcane and nature damage', self), on('Mass Insect Swarm', 'A poison: cleanse it', key), on('Arcane Weakness', 'Standing in a puddle'), on('Moonfire'), on('Rake', 'On the tank'), cast('Starsurge'),
  ],
  // Nythus the Dreambound
  3348: [
    boss('Dreamless Waking', 'He is stunned and takes double damage', { helps: true, key: true }), on('Unstable Dream', 'Haste and mana for everyone', { helps: true, self: true, key: true }),
    { ...on('Crushing Brambles', 'Stunned for 3 seconds and rooted until the brambles die', key), name: 'Rooted by Brambles', hue: '#6fae4a' }, on('Breath of Decay', 'More nature damage on the tank: swap', { stacks: 2 }), cast('Emerald Lightning', 'Starts at the farthest raider'),
  ],
  // The Wild King
  3349: [
    boss('Dread Raven Form', '', key), boss('Spider Form', '', key), boss('Thunder Lizard Form', '', key), boss('Wild Form', 'All at once until the end', key), boss('Dreamfall', 'Damage to the whole raid from here on', key), boss('Convoke the Spirits', 'A Wild Spirit every 8 seconds from here on', key),
    on('Fixate', 'A Wild Spirit is after this raider: keep it 10 yards off', key), add('Silken Tomb', 'Free whoever is inside', { lasts: true }), on('Dreadful Screech', 'Running in fear'), on('Malignancy', 'A poison: cleanse it', key), on('Assimilation', 'Standing in a pool, which heals him', self),
    on('Dire Laceration', 'Half healing on the tank', { stacks: 2 }), on('Savage Slam', 'Stunned where he landed'), cast('Chain Lightning', 'Jumps, harder each time'), cast('Cosmic Wrath'),
  ],
};

// The log's Dazed is from being hit in the back by anything.
const DULL = /^Dazed$/;
// Whoever put something on a raider, when it wasn't a raider or a pet.
const FOE = /^(?:Creature|Vehicle|GameObject)-|^0*$/;

// The adds to kill first in this fight, each { guid, name, unit, from, to, died }, and once for
// each of its turns where the raid goes back and forth between them (`turn`).
WDW.focusOf = (detail) => (TOGETHER[detail.enc] ? togetherOf(detail, TOGETHER[detail.enc]) : TURNS[detail.enc] ? turnsOf(detail, TURNS[detail.enc]) : [...detail.foes].filter(([, foe]) => (FOCUS[detail.enc] || []).includes(foe.name))
  .map(([guid, foe]) => ({ guid, ...foe, brief: detail.enc in BRIEF, to: foe.died ?? detail.seconds, unit: detail.units.get(guid) })));

function togetherOf(detail, { aura, names }) {
  const { without } = WDW.spans, shut = (guid) => detail.auras.filter((a) => a.on === guid && detail.spells[a.spell] === aura).map((a) => [a.from, a.to]);
  const all = [...detail.foes].filter(([guid, foe]) => names.includes(foe.name) && detail.units.get(guid));
  // A log that says nothing of the aura leaves them as any two bosses.
  if (!all.some(([guid]) => shut(guid).length)) return [];
  const free = all.flatMap(([guid, foe]) => without([[0, detail.seconds]], shut(guid)).filter(([a, b]) => b - a > 1).map(([from, to]) => ({ guid, ...foe, unit: detail.units.get(guid), brief: false, turn: true, shared: true, spawned: 0, from, to, died: undefined })));
  // Nobody has to go anywhere for one that comes to join the other.
  for (const f of free) f.joins = f.from === 0 || free.some((x) => x !== f && x.from < f.from - 0.5 && x.to > f.from + 0.5);
  return free.sort((a, b) => a.from - b.from);
}

// Which of `names` most of the raid is on, by whom they swing at and what they cast at. Somebody
// is it from the pull until the last one dies. A few seconds of cleaving the other is no turn.
const LEAD = 4;
function turnsOf(detail, names) {
  const all = [...detail.foes].filter(([guid, foe]) => names.includes(foe.name) && detail.units.get(guid)).map(([guid, foe]) => ({ guid, ...foe, unit: detail.units.get(guid), on: [] }));
  if (!all.length) return [];
  const end = Math.max(...all.map((f) => f.died ?? detail.seconds)), aimed = new Map(all.map((f) => [f.guid, detail.casts.filter((c) => c.on === f.guid && c.t >= 0)]));
  const swings = new Set(all.flatMap((f) => Object.keys(f.unit.from)));
  for (const f of all) for (let t = 0; t < end; t++) {
    const who = new Set([...Object.keys(f.unit.from).filter((w) => f.unit.from[w].some(([a, b]) => a <= t + 1 && b >= t)), ...aimed.get(f.guid).filter((c) => !swings.has(c.who) && c.t > t - 1 && c.t <= t + 2).map((c) => c.who)]);
    f.on.push(t < (f.died ?? detail.seconds) ? who.size : -1);
  }
  const most = (t) => all.reduce((a, b) => (b.on[t] > a.on[t] ? b : a)), start = [...Array(Math.ceil(end)).keys()].find((t) => most(t).on[t] > 1) ?? 0;
  const turns = [{ f: most(start), from: 0 }];
  let lead = null;
  for (let t = start; t < end; t++) {
    const { f } = turns.at(-1), other = most(t);
    if (other === f || other.on[t] <= f.on[t]) { lead = null; continue; }
    if (!lead || lead.f !== other) lead = { f: other, from: t };
    if (f.on[t] < 0) lead.from = Math.max(f.died, turns.at(-1).from);
    if (f.on[t] < 0 || t - lead.from >= LEAD) { turns.push(lead); lead = null; }
  }
  return turns.map(({ f: { on, ...f }, from }, i) => {
    const to = turns[i + 1] ? turns[i + 1].from : end;
    return { ...f, brief: false, turn: true, spawned: f.from, from, to, died: f.died !== undefined && to >= f.died - 0.01 ? f.died : undefined };
  });
}

// Massive hits somebody can take for the others, and what that spares them. Each one the log
// proves is worth a point, up to SOAK_MOST in a fight; nobody loses any for not soaking.
const SOAKS = {
  'Shadow Strike': 'it takes nearly all of a tank’s armor', 'Cosmic Wrath': 'about 6,700 damage on a tank', 'Chain Lightning': 'about 3,500 damage, and it jumps on',
  'Arcane Orb': 'each of the first three to step in spares every raider about 1,500 damage',
};
const SOAK_MOST = 3;
WDW.soaksOf = (detail, who) => (detail.soaks || []).filter((s) => SOAKS[s.spell] && (!who || s.who === who));
WDW.soakPoints = (detail, who) => Math.min(SOAK_MOST, WDW.soaksOf(detail, who).length);

// What takes a raider out of their own hands, and how. Nothing can be pressed then, so that
// time is marked through all their rows and isn't graded. Short ones pass without a mark.
const HELD = {
  'Primal Attraction': 'Mind controlled', 'Crushing Waters': 'Caught in a bubble', 'Dreadful Screech': 'Running in fear', 'Bellowing Roar': 'Running in fear',
  'Cyclonic Winds': 'Stunned', 'Savage Slam': 'Stunned', 'Hammer of Justice': 'Stunned by a mind controlled paladin',
  'Divine Intervention': 'Out of the fight',
};
const HELD_LEAST = 3.9;
// Anybody can step out of the way of these (Jack), so the time they take is graded like any other.
const DODGED = ['Cyclonic Winds'];
// Khalith's web leaves nothing on the raider in the log. They can't press anything from when he
// starts on it until the web is broken.
const WEB = 'Coiled Gallows';
const webbed = (detail, who) => {
  const casts = detail.doings.filter((c) => !c.begun && detail.spells[c.spell] === WEB), webs = [...detail.foes.values()].filter((f) => f.name === WEB).sort((a, b) => a.from - b.from);
  return casts.flatMap((c, i) => {
    if (c.on !== who) return [];
    // The first web seen after each cast is that raider's. Without a line for its end, that is
    // the last hit on it, or their next press.
    const start = detail.doings.findLast((d) => d.begun && d.spell === c.spell && d.guid === c.guid && d.t <= c.t && c.t - d.t < 6), web = webs.find((f) => f.from >= c.t && (!casts[i + 1] || f.from < casts[i + 1].t));
    const free = web ? [web.died ?? web.to] : [], pressed = detail.casts.filter((x) => x.who === who && x.t > c.t + 1).map((x) => x.t), dead = detail.deaths.filter((d) => d.who === who && d.t > c.t).map((d) => d.t);
    return [{ from: start ? start.t : c.t, to: Math.min(detail.seconds, ...free, ...pressed, ...dead), spell: WEB, says: 'Caught in a web' }];
  });
};
// What a raider can still act under, so it is only marked through their rows and the time is
// graded like any other: a boss or an add after them and nobody else, a root, or a bomb. Jack calls
// these stretches through every row swim lanes.
const MARKED = {
  Fixate: { name: 'Fixated', look: 'chased', says: 'it is after this raider' },
  "Heaven's Wrath": { name: "Heaven's Wrath", look: 'chased wrath', says: 'lightning strikes everyone within 10 yards of this raider when it ends' },
  'Reeking Miasma': { name: 'Reeking Miasma', look: 'chased miasma', says: 'it hurts everyone near this raider until they jump in the water' },
  // Nobody pressed anything in the first three seconds of any of 24 in the Dec 29 log.
  'Crushing Brambles': { name: 'Rooted', look: 'chased rooted', says: 'stuck in the Crushing Brambles, and stunned for the first 3 seconds' },
  'Power Overwhelming': { name: 'Power Overwhelming', look: 'chased power', says: 'everything they press is free, and their haste and the damage they take keep climbing', graded: 'Graded, but full energy wastes nothing then' },
  // Kathris has this one herself, and it is on everybody to deal with.
  'Soul Tether': { name: 'Soul Tether', look: 'chased tether', says: 'souls walk to Kathris, and have to die before they reach her', boss: true },
};
WDW.markedOf = (detail, who) => (who ? Object.entries(MARKED).flatMap(([spell, m]) => union(detail.auras.filter((a) => (m.boss ? FOE.test(a.on) : a.on === who) && detail.spells[a.spell] === spell).map((a) => [Math.max(0, a.from), Math.min(a.to, detail.seconds)])).map(([from, to]) => ({ ...m, from, to }))) : []);
// [{ from, to, spell, says }] for one raider.
WDW.heldOf = (detail, who) => [...webbed(detail, who), ...detail.auras.filter((a) => a.on === who && HELD[detail.spells[a.spell]] && Math.min(a.to, detail.seconds) - Math.max(0, a.from) >= HELD_LEAST)
  // The log can leave out the end of a Divine Intervention: whoever presses something is out of it.
  .map((a) => (detail.spells[a.spell] !== 'Divine Intervention' ? a : { ...a, to: Math.min(a.to, ...detail.casts.filter((c) => c.who === who && c.t > a.from + 0.5).map((c) => c.t)) })).filter((a) => a.to - Math.max(0, a.from) >= HELD_LEAST)
  .map((a) => ({ from: Math.max(0, a.from), to: Math.min(a.to, detail.seconds), spell: detail.spells[a.spell], says: HELD[detail.spells[a.spell]], graded: DODGED.includes(detail.spells[a.spell]) }))]
  // Two at once are marked one after the other.
  .sort((a, b) => a.from - b.from).reduce((all, h) => { const from = Math.max(h.from, all.length ? all.at(-1).to : 0); return h.to - from > 0.3 ? [...all, { ...h, from }] : all; }, []);

// When the boss was off somewhere, each { name, says, from, to }.
const phases = new WeakMap();
WDW.phasesOf = function (detail) {
  if (phases.has(detail)) return phases.get(detail);
  const { union, without } = WDW.spans, away = without([[0, detail.seconds]], WDW.look(detail, '').open), out = [];
  const bosses = new Set(WDW.bossesOf(detail).map((b) => b.guid));
  for (const p of PHASES[detail.enc] || []) {
    const seen = [];
    if (p.turns) {
      const { focus, open } = WDW.look(detail, ''), last = focus.at(-1), next = last && last.died !== undefined && open.find(([a]) => a > last.died);
      if (next && next[0] - last.died > 1.5) out.push({ name: p.name, says: p.says, from: last.died, to: next[0], ticks: [] });
      continue;
    }
    if (p.during) seen.push(...union(detail.auras.filter((a) => p.during.includes(detail.spells[a.spell]) && !FOE.test(a.on)).map((a) => [a.from, a.to])));
    else for (const { t } of detail.doings.filter((c) => bosses.has(c.guid) && p.casts.includes(detail.spells[c.spell])).sort((a, b) => a.t - b.t)) {
      if (seen.length && t - seen.at(-1)[1] < p.every) seen.at(-1)[1] = t; else seen.push([t, t]);
    }
    for (const [a, b] of seen) {
      const left = away.find(([c, d]) => c < a && d > a), back = away.find(([c, d]) => c <= b && d > b);
      const from = left ? Math.max(left[0], a - p.before) : a, to = back ? Math.min(back[1], b + p.after) : b;
      if (to - from > 3) out.push({ name: p.name, says: p.says, tells: p.tells, from, to, ticks: p.ticks ? detail.doings.filter((c) => !c.begun && bosses.has(c.guid) && p.casts.includes(detail.spells[c.spell]) && c.t >= from && c.t <= to).map((c) => c.t).filter((t, i, all) => !i || t - all[i - 1] > 1) : [], tick: p.ticks });
    }
  }
  out.sort((a, b) => a.from - b.from).forEach((p, i) => { if (out[i + 1]) p.to = Math.min(p.to, out[i + 1].from); });
  phases.set(detail, out);
  return out;
};

// The rows for a fight: what the table says of it, or all there is to say of a new boss.
function rowsOf(detail) {
  const off = (PHASES[detail.enc] || []).map((p) => ({ kind: 'phase', name: p.name, spells: [], says: p.says, key: true }));
  off.push({ kind: 'soak', name: 'Soaked', spells: [], says: `Massive hits somebody took for the others. Each adds a point to their grade, up to ${SOAK_MOST} a fight` });
  if (MECHANICS[detail.enc]) return [...off, ...MECHANICS[detail.enc]];
  const debuffs = new Set(detail.auras.filter((a) => (detail.foes.has(a.by) || /^0*$/.test(a.by)) && !FOE.test(a.on) && a.on !== 'raid').map((a) => detail.spells[a.spell]));
  const adds = new Set([...detail.foes.values()].filter((f) => f.called).map((f) => f.name));
  return [...off, ...[...adds].map((name) => add(name)), ...[...debuffs].filter((name) => name && !DULL.test(name)).map((name) => on(name))];
}

// ---------------------------------------------------------------------------
// Drawing, with tempo.js's own pieces
// ---------------------------------------------------------------------------

const { el, clock } = WDW, { union } = WDW.spans;
const some = (names, most = 8) => (names.length > most ? `${names.slice(0, most).join(', ')} and ${names.length - most} more` : names.join(', '));
const people = (list, most) => some([...new Set(list)].map((who) => WDW.displayName(who)), most);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const long = (a, b) => plural(Math.max(1, Math.round(b - a)), 'second');

// Its picture at every time it came: [[t, what it says, whom or how many]]. Those too close for a
// picture each share one, with how many raiders or adds that was.
function stamped(box, look, r, times, face = () => WDW.spellPicture([r.name, ...r.spells])) {
  const { piece, iconed, railWidth } = WDW.pieces, { seconds } = look.detail, groups = [];
  if (!face()) return;
  for (const x of [...times].filter(([t]) => t <= seconds).sort((a, b) => a[0] - b[0])) {
    const last = groups.at(-1);
    if (last && (x[0] - last[0][0]) / seconds * railWidth() < 28) last.push(x); else groups.push([x]);
  }
  for (const g of groups) {
    const press = piece('press', Math.max(0, g[0][0]), undefined, seconds, r.name, some(g.map(([, says]) => says), 6)), count = typeof g[0][2] === 'number' ? g.at(-1)[2] : new Set(g.map(([, , whom]) => whom)).size;
    iconed(press);
    press.append(face(), count > 1 ? el('b', 'sent', String(count)) : '');
    box.append(press);
  }
}
// Bombs on several raiders that go off together: for each time, { t, others, by }, with everybody
// hit past their own, and for each carrier whom theirs hit, as { who, far, sure }. A raider hit
// once more than their own bomb explains was hit by the nearest other carrier, twice more by the
// two nearest. Sure when exactly that many were in range and both places were just seen. In the
// early Dec 29 raid that explains all 41 hits: it reached whoever stood 10.0 yards away, not 10.1.
const BLAST = 10.05, FRESH = 0.5;
const blasts = new WeakMap();
WDW.blastsOf = function (detail) {
  if (blasts.has(detail)) return blasts.get(detail);
  const all = detail.bombs || [], out = [];
  // One who dies with it on sets nothing off.
  for (const b of all) if (b.left && all.some((h) => !h.left && Math.abs(h.t - b.t) < 1.5) && !(out.length && b.t - out.at(-1).t < 1.5)) out.push({ t: b.t });
  for (const one of out) {
    const near = all.filter((b) => Math.abs(b.t - one.t) < 1.5), hits = near.filter((b) => !b.left);
    // Where a carrier's own hit put them beats what was last seen of them.
    const carriers = [...new Set(near.filter((b) => b.left).map((b) => b.on))].map((on) => hits.find((h) => h.on === on && h.x) || near.find((b) => b.left && b.on === on));
    one.by = new Map(carriers.map((c) => [c.on, []]));
    one.others = [];
    for (const who of new Set(hits.map((h) => h.on))) {
      const mine = hits.filter((h) => h.on === who), extra = mine.length - (one.by.has(who) ? 1 : 0), at = mine.find((h) => h.x);
      for (let i = 0; i < extra; i++) one.others.push(who);
      if (extra < 1) continue;
      const from = carriers.filter((c) => c.on !== who).map((c) => ({ c, far: at && c.x ? Math.hypot(c.x - at.x, c.y - at.y) : NaN })).sort((x, y) => (Number.isNaN(x.far) ? 1e9 : x.far) - (Number.isNaN(y.far) ? 1e9 : y.far));
      const known = from.length <= extra || from.every((x) => !Number.isNaN(x.far)), inside = from.filter((x) => x.far <= BLAST).length;
      from.slice(0, extra).forEach(({ c, far }) => one.by.get(c.on).push({ who, far, sure: from.length <= extra || (known && inside === extra && at.old < FRESH && c.old < FRESH) }));
    }
  }
  blasts.set(detail, out);
  return out;
};
// The number beside each: for the whole raid all the others hit, or with `who` those hit by theirs.
function splashed(look, r, who) {
  const { detail } = look;
  return WDW.blastsOf(detail).filter((one) => !who || one.by.has(who)).map((one) => {
    const hit = who ? one.by.get(who) : one.others, n = hit.length, aura = aurasOf(detail, r).find((a) => Math.abs(a.to - one.t) < 1.5 && (!who || a.on === who)), from = aura ? aura.from : one.t;
    const told = who ? hit.map((h) => WDW.displayName(h.who) + (Number.isNaN(h.far) ? '' : ` (${Math.round(h.far)} yards away)`) + (h.sure ? '' : ', probably')) : [...one.by].map(([c, list]) => `${WDW.displayName(c)}: ${list.length ? list.map((h) => WDW.displayName(h.who) + (h.sure ? '' : ' (probably)')).join(', ') : 'nobody'}`);
    const node = WDW.pieces.piece('splash ' + (n > 1 ? 'bad' : n ? 'some' : 'good'), from, undefined, detail.seconds, n ? (who ? `${plural(n, 'other raider')} hit` : `${plural(n, 'hit')} on others`) : 'Nobody else hit',
      `At ${clock(one.t)}${told.length ? ': ' + told.join('; ') : ''}${n ? '. Worked out from where everybody stood, as the log only names the boss' : ''}`);
    // Clear of the picture where the bar is shorter than it, and in front of it near the end.
    if (from / detail.seconds > 0.8) Object.assign(node.style, { left: 'auto', right: `calc(${(100 - from / detail.seconds * 100).toFixed(2)}% + 6px)` });
    else node.style.paddingLeft = `max(34px, calc(${((one.t - from) / detail.seconds * 100).toFixed(2)}% + 6px))`;
    node.append(el('b', '', String(n), el('span', '', who || n === 1 ? ' hit' : ' hits')));
    return node;
  });
}
// When an aura came, and came again.
const comes = (a) => [Math.max(0, a.from), ...(a.again || [])];
// How long that one lasted, or that it was put on again.
const ran = (a, t) => (t > a.from + 0.01 && t > 0 ? `again at ${clock(t)}` : `${clock(a.from)} to ${clock(a.to)}, ${long(a.from, a.to)}`);
// A bar with pictures on it leaves them the top fifth.
const LOW = 0.8;
// More stacks than this come too fast to number each.
const FEW = 9;

// Bars as tall as how many of `spans` ([from, to, what]) run at once.
function piled(box, look, spans, className, most, tell) {
  const { piece } = WDW.pieces, { seconds } = look.detail, edges = [...new Set(spans.flatMap(([a, b]) => [a, b]))].sort((a, b) => a - b);
  const steps = [];
  for (let i = 1; i < edges.length; i++) {
    const [a, b] = [edges[i - 1], edges[i]], now = spans.filter(([c, d]) => c <= a && d >= b);
    // A blink between two is no step of its own.
    if (now.length && b > a) steps.push([a, b, now]);
  }
  const top = most || Math.max(...steps.map(([, , now]) => now.length));
  for (const [a, b, now] of steps) {
    const node = piece(className, a, b, seconds, ...tell(a, b, now));
    node.style.height = Math.max(25, Math.min(1, now.length / top) * 100) * LOW + '%';
    box.append(node);
  }
}

const aurasOf = (detail, r) => detail.auras.filter((a) => r.spells.includes(detail.spells[a.spell]) && (r.kind === 'boss' ? detail.foes.has(a.on) && FOE.test(a.by) && (!r.on || detail.foes.get(a.on).name === r.on)
  : !FOE.test(a.on) && a.on !== 'raid' && (FOE.test(a.by) || (r.self && a.by === a.on))));

// One raider's own time under something, as tall as its stacks where they count.
function ownLane(look, r, who, label) {
  const { piece, track, lane, colored } = WDW.pieces, { detail } = look, { seconds } = detail, box = colored(track(look, r.helps ? 'help' : 'foe'), r);
  const mine = aurasOf(detail, r).filter((a) => a.on === who), most = r.each || r.stacks;
  let top = 1;
  if (!mine.length) return null;
  for (const a of mine) for (const [i, [from, n]] of (most ? a.steps : [[a.from, 1]]).entries()) {
    const to = most && a.steps[i + 1] ? a.steps[i + 1][0] : a.to, node = piece('up', from, to, seconds, r.name, `${clock(a.from)} to ${clock(a.to)}, ${long(a.from, a.to)}` + (most ? `, at ${plural(n, 'stack')} here` : ''));
    top = Math.max(top, n);
    if (most) { node.classList.add('step'); node.style.height = (most > FEW ? 45 + 55 * Math.min(1, n / most) : Math.max(20, Math.min(1, n / most) * 100)) * LOW + '%'; }
    box.append(node);
  }
  stamped(box, look, r, mine.flatMap((a) => (most && most <= FEW ? a.steps.map(([t, n]) => [t, `${plural(n, 'stack')} at ${clock(t)}`, n]) : comes(a).map((t) => [t, ran(a, t), '']))));
  if (r.bombs) box.append(...splashed(look, r, who));
  return lane(label || r.name, most ? plural(top, 'stack') : plural(mine.length, 'time'), box, r.says, r.spells);
}

// When something was summoned, in whole seconds of the server's clock: the end of its guid says so.
// Null where a guid isn't the game's own.
const born = (guid) => { const id = /^(?:Creature|Vehicle)-.*-([0-9A-F]{10})$/.exec(guid); return id ? parseInt(id[1].slice(-6), 16) & 0x7fffff : null; };
// Those another add calls for as long as it stands: [[from, to]]. The log first names one when it
// first hits or is hit, seconds late, so its guid counts from its parent's; and they go when it goes.
function broodOf(detail, r) {
  const parents = [...detail.foes].filter(([, f]) => f.name === r.brood);
  return [...detail.foes].filter(([, f]) => f.name === r.name).map(([guid, f]) => {
    const [id, parent] = parents.filter(([, p]) => p.from <= f.from + 1).sort((a, b) => b[1].from - a[1].from)[0] || [], after = parent && born(guid) !== null && born(id) !== null ? born(guid) - born(id) : -1;
    const from = after >= 0 && after <= f.from - parent.from + 1.5 ? Math.min(f.from, parent.from + after) : f.from;
    return [from, Math.max(f.died ?? (parent ? parent.died ?? detail.seconds : f.to), from + 0.5), f];
  }).sort((a, b) => a[0] - b[0]);
}
function broodLane(look, r) {
  const { piece, track, lane, colored, railWidth } = WDW.pieces, { detail } = look, { seconds } = detail, spans = broodOf(detail, r);
  if (!spans.length) return [];
  const box = colored(track(look, 'spawned crowd'), r), up = (t) => spans.filter(([a, b]) => a <= t && b > t).length, times = [...new Set(spans.map(([a]) => a))], most = Math.max(...times.map(up));
  piled(box, look, spans, 'up', 0, (a, b, now) => [r.name, `${now.length} up, ${clock(a)} to ${clock(b)}`]);
  // Every new count where there is room, and always the last before they go.
  let next = Infinity;
  for (const t of times.reverse()) {
    const x = t / seconds * railWidth();
    if (next - x < 18) continue;
    const count = el('b', 'sent count', String(up(t)));
    count.style.left = `${t / seconds * 100}%`;
    box.append(count);
    next = x;
  }
  return [lane(r.name, `${most} at most`, box, r.says, r.spells)];
}

// An add's picture.
WDW.addFace = (name, size) => WDW.picture('../adds/' + FACES[name], '', size);
function faced(name) {
  const img = WDW.picture('../adds/' + FACES[name], '', 20);
  img.classList.add('spell');
  return img;
}

const DRAW = {
  soak(look, r, who) {
    const { piece, track, lane } = WDW.pieces, { detail } = look, all = WDW.soaksOf(detail, who), box = track(look, 'help');
    if (!all.length) return [];
    // Several who stepped into the same one share a mark.
    const marks = [];
    for (const s of all) {
      const last = marks.at(-1);
      if (last && !s.into && last.spell === s.spell && s.t - last.t < 6) last.names.push(WDW.displayName(s.who));
      else marks.push({ ...s, names: [WDW.displayName(s.who)] });
    }
    for (const s of marks) {
      const press = piece('press', s.t, undefined, detail.seconds, s.spell, `${s.into ? `Into ${s.names[0]}’s ${s.into}` : `Soaked by ${s.names.join(', ')}`} at ${clock(s.t)}: ${SOAKS[s.spell]}`);
      WDW.pieces.iconed(press);
      press.append(WDW.spellPicture(s.spell));
      box.append(press);
    }
    return [lane(r.name, plural(all.length, 'hit') + (who ? `, +${WDW.soakPoints(detail, who)} on the grade` : ''), box, r.says)];
  },
  phase(look, r) {
    const { piece, track, lane } = WDW.pieces, all = WDW.phasesOf(look.detail).filter((p) => p.name === r.name), box = track(look, 'phase');
    if (!all.length) return [];
    for (const p of all) box.append(piece('off', p.from, p.to, look.detail.seconds, p.name, `${clock(p.from)} to ${clock(p.to)}, ${long(p.from, p.to)}.` + (p.tells ? ` ${p.tells}.` : '')), ...p.ticks.map((t) => piece('press', t, undefined, look.detail.seconds, p.name, `${p.tick} at ${clock(t)}`)));
    return [lane(r.name, plural(all.length, 'time'), box, r.says)];
  },
  on(look, r) {
    const { track, lane, colored } = WDW.pieces, { detail } = look, auras = aurasOf(detail, r), box = colored(track(look, r.helps ? 'help' : 'foe'), r);
    if (!auras.length) return [];
    const wearers = [...new Set(auras.map((a) => a.on))];
    const at = (a, t) => a.steps.filter(([s]) => s <= t + 0.01).at(-1)?.[1] || 1;
    piled(box, look, auras.map((a) => [a.from, Math.max(a.to, a.from + 0.3), a]), 'up', 0, (a, b, now) => [r.name,
      `${clock(a)} to ${clock(b)}, on ${r.stacks ? some(now.map(([, , x]) => `${WDW.displayName(x.on)} (${at(x, a)})`)) : people(now.map(([, , x]) => x.on))}`]);
    stamped(box, look, r, auras.flatMap((a) => comes(a).map((t) => [t, `${WDW.displayName(a.on)} ${ran(a, t)}`, a.on])));
    if (r.bombs) box.append(...splashed(look, r));
    const all = lane(r.name, plural(wearers.length, 'raider'), box, r.says, r.spells);
    return r.each ? [all, ...wearers.sort().map((who) => ownLane(look, r, who, WDW.pieces.named(who)))] : [all];
  },
  boss(look, r) {
    const { piece, track, lane, colored } = WDW.pieces, { detail } = look, auras = aurasOf(detail, r), box = colored(track(look, r.helps ? 'help' : 'phase'), r);
    if (!auras.length) return [];
    if (r.stacks) for (const a of auras) a.steps.forEach(([from, n], i) => {
      const node = piece('up step', from, (a.steps[i + 1] || [a.to])[0], detail.seconds, r.name, `${plural(n, 'stack')} on ${detail.foes.get(a.on).name} at ${clock(from)}`);
      node.style.height = Math.max(20, Math.min(1, n / r.stacks) * 100) * LOW + '%';
      box.append(node);
    });
    const spans = union(auras.map((a) => [a.from, a.to]));
    if (!r.stacks) for (const [a, b] of spans) box.append(piece('up', a, b, detail.seconds, r.name, `${clock(a)} to ${clock(b)}, ${long(a, b)}, on ${some([...new Set(auras.filter((x) => x.from < b && x.to > a).map((x) => detail.foes.get(x.on).name))])}`));
    const name = (a) => detail.foes.get(a.on).name;
    stamped(box, look, r, auras.flatMap((a) => (r.stacks && r.stacks <= FEW ? a.steps.map(([t, n]) => [t, `${plural(n, 'stack')} on ${name(a)} at ${clock(t)}`, n]) : comes(a).map((t) => [t, `${name(a)} ${ran(a, t)}`, a.on]))));
    return [lane(r.name, plural(spans.length, 'time'), box, r.says, r.spells)];
  },
  // With `who`, only the casts that hit that raider.
  cast(look, r, who) {
    const { piece, track, lane, colored, iconed, railWidth } = WDW.pieces, { detail } = look, all = detail.doings.filter((c) => r.spells.includes(detail.spells[c.spell]) && (!who || (c.hit || []).includes(who)));
    // Begun casts matter where stopping them is the point; it is known by nothing coming of them.
    const ticks = [];
    for (const c of all.filter((c) => c.begun === !!r.stop)) if (!ticks.length || c.t - ticks.at(-1).t > 0.4) ticks.push(c);
    if (!ticks.length) return [];
    const done = (c) => all.some((x) => !x.begun && x.guid === c.guid && x.t >= c.t && x.t < c.t + 6), box = colored(track(look, 'phase'), r);
    const tells = (c) => `${clock(c.t)}` + (detail.foes.has(c.guid) ? ` from ${detail.foes.get(c.guid).name}` : '') + (r.stop ? (done(c) ? ', and it went off' : ', and it never went off') : '')
      + (who ? '' : (c.hit ? `, hit ${people(c.hit)}` : '') + (c.missed ? `${c.hit ? ' but' : ','} missed ${people(c.missed)}` : ''));
    const pictured = !!WDW.spellPicture([r.name, ...r.spells]), groups = [];
    // Casts too close together for a picture each share one, with their number on it.
    for (const c of ticks) {
      const last = groups.at(-1);
      if (pictured && last && (c.t - last[0].t) / detail.seconds * railWidth() < 28) last.push(c);
      else groups.push([c]);
    }
    for (const g of groups) {
      const press = piece('press' + (r.stop && !g.some(done) ? ' stopped' : ''), g[0].t, undefined, detail.seconds, r.name, g.length > 1 ? `${g.length} casts, at ${g.map(tells).join(g.some((c) => c.hit) ? '; ' : ', ')}` : `At ${tells(g[0])}`);
      if (pictured) {
        iconed(press);
        press.append(WDW.spellPicture([r.name, ...r.spells]), g.length > 1 ? el('b', 'sent', String(g.length)) : '');
      }
      box.append(press);
    }
    // Whom it hit most often, the raid over.
    const struck = {};
    if (r.theirs && !who) for (const c of ticks) for (const name of c.hit || []) struck[name] = (struck[name] || 0) + 1;
    const most = Object.entries(struck).sort((x, y) => y[1] - x[1]).map(([name, n]) => `${WDW.displayName(name)} ${n}`);
    return [lane(r.name, r.stop ? `${ticks.filter((c) => !done(c)).length} of ${ticks.length} stopped` : plural(ticks.length, 'time'), box, r.says + (most.length ? `. Hit: ${some(most, 20)}` : ''), r.spells)];
  },
  add(look, r) {
    if (r.brood) return broodLane(look, r);
    const { piece, track, lane, colored } = WDW.pieces, { detail } = look, all = [...detail.foes.values()].filter((f) => f.name === r.name).sort((a, b) => a.from - b.from);
    if (!all.length) return [];
    // One that nobody was seen to kill lasted at least until it was last seen.
    const spans = all.map((f) => [f.from, Math.max(f.died ?? f.to, f.from + 0.5), f]), box = colored(track(look, 'spawned'), r);
    piled(box, look, spans, 'up', 0, (a, b, now) => [r.name, (now.length > 1 ? `${now.length} up, ${clock(a)} to ${clock(b)}` : `Up ${clock(now[0][0])} to ${clock(now[0][1])}`)
      + (now.length === 1 ? (now[0][2].died === undefined ? r.lasts ? '' : ', not killed' : `, killed in ${long(now[0][0], now[0][1])}`) : '')]);
    let last = -9;
    if (!FACES[r.name]) for (const [from] of spans) { if (from - last > 1) box.append(piece('spawn', from, undefined, detail.seconds, r.name, `${spans.filter(([a]) => a >= from && a <= from + 1).length > 1 ? spans.filter(([a]) => a >= from && a <= from + 1).length + ' spawn' : 'Spawns'} at ${clock(from)}`)); last = from; }
    if (FACES[r.name]) stamped(box, look, r, spans.map(([from], i) => [from, `Spawns at ${clock(from)}`, 'add ' + i]), () => faced(r.name));
    const dead = all.filter((f) => f.died !== undefined);
    if (all.length <= 12) for (const f of dead) {
      const skull = piece('skull', f.died, undefined, detail.seconds, r.name, `Died at ${clock(f.died)}, after ${long(f.from, f.died)}`);
      skull.append(WDW.picture('inv_misc_bone_humanskull_01', '', 14));
      box.append(skull);
    }
    return [lane(FACES[r.name] ? el('div', 'label ability', faced(r.name), r.name) : r.name, r.lasts ? plural(all.length, 'spawn') : `${dead.length} of ${all.length} killed`, box, r.says, r.spells)];
  },
};

// The raid's rows, or with `who` only what touched that raider and what everybody plays around.
WDW.mechanicLanes = function (look, who) {
  const out = [];
  for (const r of rowsOf(look.detail)) {
    if (!who) out.push(...DRAW[r.kind](look, r));
    else if (r.kind === 'soak') out.push(...DRAW.soak(look, r, who));
    else if (r.kind === 'on') out.push(ownLane(look, r, who));
    else if (r.theirs) out.push(...DRAW.cast(look, r, who));
    else if (r.key) out.push(...DRAW[r.kind](look, r));
  }
  return out.filter(Boolean);
};

// The health of the add to kill first, over the boss's own, with its spawn and death marked.
WDW.focusOverlay = function (look, box, svg) {
  const { piece } = WDW.pieces, { seconds } = look.detail, out = [];
  // One health for both, which is the boss's own line.
  if (look.focus.some((f) => f.shared)) return look.stages.map((s) => el('p', '', `${s.names.join(' and ')}: the main target${s.names.length > 1 ? 's' : ''} ${clock(s.from)} to ${clock(s.to)}.`));
  const once = look.focus.filter((f) => !f.turn || f === look.focus.findLast((x) => x.guid === f.guid)).map((f) => (f.turn ? { ...f, from: f.spawned } : f));
  const [main] = look.bosses;
  for (const f of once) {
    if (f.unit && f.unit !== main && f.unit.hp.length) {
      const points = [[f.from, 1], ...f.unit.hp, [f.to, f.died === undefined ? f.unit.hp.at(-1)[1] : 0]].map(([t, y]) => `${(t / seconds * 1000).toFixed(1)},${((1 - y) * 100).toFixed(1)}`);
      box.querySelector('svg').append(svg('g', { class: 'focus' }, svg('path', { class: 'fill', d: `M${(f.from / seconds * 1000).toFixed(1)},100 L${points.join(' L')} L${(f.to / seconds * 1000).toFixed(1)},100 Z` }), svg('path', { class: 'line', d: `M${points.join(' L')}` })));
    }
    // Bosses that swap in and out neither spawn nor die on the way.
    if (WDW.bossesOf(look.detail).includes(f.unit)) {
      out.push(el('p', 'note key', el('span', '', el('i', f.unit === main ? 'health' : 'focus'), `${f.name}: the main target ${look.main(f.unit).map(([a, b]) => `${clock(a)} to ${clock(b)}`).join(' and ')}`)));
      continue;
    }
    const left = f.unit && f.unit.hp.length ? Math.round(f.unit.hp.at(-1)[1] * 100) : 100, end = f.died === undefined ? `not killed, ${left}% left` : `killed at ${clock(f.died)}, after ${long(f.from, f.died)}`;
    box.append(piece('spawn', f.from, undefined, seconds, f.name, `Spawns at ${clock(f.from)}`));
    if (f.died !== undefined) {
      const skull = piece('skull', f.died, undefined, seconds, f.name, `Died at ${clock(f.died)}, after ${long(f.from, f.died)}`);
      skull.append(WDW.picture('inv_misc_bone_humanskull_01', '', 14));
      box.append(skull);
    }
    const turns = look.focus.filter((x) => x.turn && x.guid === f.guid).map((x) => `${clock(x.from)} to ${clock(x.to)}`);
    if (!f.brief) out.push(el('p', 'note key', el('span', '', el('i', 'focus'), turns.length ? `${f.name}: the main target ${turns.join(' and ')}, ${end}` : `${f.name}: the main target from ${clock(f.from)}, ${end}`)));
  }
  if (look.brief.length) out.push(el('p', 'note key', el('span', '', el('i', 'focus'), `${BRIEF[look.detail.enc]}: the main target ${look.brief.map(([a, b]) => `${clock(a)} to ${clock(b)}`).join(', ')}`)));
  return out;
};
})(globalThis.WDW = globalThis.WDW || {});
