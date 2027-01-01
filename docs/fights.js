// What happened inside each fight, out of a combat log file: who had which buff or debuff
// when, who cast what, and the damage. raid.js hands it every line and says when a pull
// starts and ends; each pull then carries a `detail` for the Tempo and Stats tabs:
//   { seconds, spells: { [id] = name },
//     units:  Map(guid -> { guid, name, max, damage, died, hp: [[t, share]],
//           melee: [[from, to]],   when raiders' weapons reached it
//           shot: [[from, to]],    when raiders were casting at it
//           from: { [who] = [[from, to]] } }),   and each raider's own
//     auras:  [{ on, by, spell, from, to, steps: [[t, stacks]] }],
//     casts:  [{ t, who, spell, on, begun, energy, cap, cost, points }],   t under 0 for just before the pull
//     hits:   [{ t, who, spell, amount, crit }],   the few spells in KEEP_HITS
//     gains:  [{ t, who, amount }],   energy given by anything but time
//     health: { [who] = [[t, share]] },   how full each raider was, 0 to 1
//     mana:   { [who] = { cap, at: [[t, mana, cost]], got: [[t, spell, amount]] } },   `got` is what came all at once
//     form, aspect, pact: { [who] = second },                  from when theirs is known (WDW.FORMS); not there: the log can't tell
//     ground: { [who] = [{ t, spell, last, hits, crits, amount, foes }] },   each press of what hits an area (GROUND) with all it did
//     rage:   { [who] = [[t, rage, cost]] },   out of 100 on every line that has it; null when they lived on something else
//     dropped: [{ t, who, points }],   combo points left on a living target by building on another
//     dps:    { [who] = [damage in each second] },
//     deaths: [{ t, who, hits, spirit }],   the last few hits, and `spirit` for a priest who healed on a while as one
//     last:   { [who] = { [spell] = seconds before the pull } },
//     wore:   { [who] = [spell] },   gear: { [who] = [[item, level, enchant, oil or stone]] },   as it began
//     tally:  { [who] = blank() below },
//     enc:    the encounter's number,
//     foes:   Map(guid -> { name, from, to, died, called }),   every creature not a raider's own, first and
//             last seen; `called` when another of them summoned it
//     totems: [{ who, name, spell, slot, t, to, why, moved: [t] }],   `t` under 0 for one from before the pull
//     soaks: [{ t, who, spell, into }],   big hits taken for others, `into` a totem or themselves
//     doings: [{ t, guid, spell, begun }] }   what those cast, `begun` for the start of a cast
// Times are seconds from the pull. A player goes by the name the log uses, which is what
// raid.js piles by, and a creature by its guid. Pets and totems count for their owner.
(function (WDW) {
'use strict';

// Del'lynar's Arcane Orb: thrown, and landing on whoever steps into it.
const ORB = 1295752, ORB_HIT = 1295764;
// Bandalar's, on three raiders at a time.
const BOMB = { enc: 3337, spell: "Heaven's Wrath" };
// What takes something off a raider, or off an enemy.
WDW.DISPELS = ['Abolish Poison', 'Cure Poison', 'Cleanse', 'Purify', 'Dispel Magic', 'Remove Curse', 'Remove Lesser Curse', 'Cure Disease', 'Abolish Disease', 'Purge'];
const EVENTS = /^(?:SPELL_(?:CAST_(?:SUCCESS|START)|ENERGIZE|MISSED|AURA_(?:APPLIED|REMOVED|REFRESH)|SUMMON|DAMAGE|PERIODIC_DAMAGE|HEAL|PERIODIC_HEAL|INTERRUPT|DISPEL|ABSORBED|INSTAKILL)|ENVIRONMENTAL_DAMAGE|SWING_(?:DAMAGE|MISSED)|SWING_DAMAGE_LANDED(?=,C)|RANGE_(?:DAMAGE|MISSED)|DAMAGE_SHIELD|UNIT_DIED)(?:_DOSE)?,/;
// Casts this long before a pull were for it, as in raid.js.
const PREPULL = 20;
// Nothing here has a longer cooldown than Rebirth's half hour.
const REMEMBER = 1800;
// Only one of a shaman's air totems stands at a time, for five minutes at most.
const TOTEMS = {};
for (const [slot, seconds, names] of [['Air', 300, 'Windfury,Grace of Air,Windwall,Nature Resistance,Tranquil Air,Sentry'], ['Air', 45, 'Grounding'], ['Earth', 300, 'Strength of Earth,Stoneskin,Tremor'], ['Earth', 45, 'Earthbind'], ['Earth', 15, 'Stoneclaw'],
  ['Fire', 55, 'Searing'], ['Fire', 20, 'Magma'], ['Fire', 300, 'Frost Resistance,Flametongue'], ['Water', 300, 'Mana Spring,Healing Stream,Fire Resistance,Poison Cleansing,Disease Cleansing'], ['Water', 12, 'Mana Tide']])
  for (const name of names.split(',')) TOTEMS[name + ' Totem'] = [slot, seconds];
const AIR = /^(?:Windfury|Grace of Air|Grounding|Windwall|Nature Resistance|Tranquil Air|Sentry) Totem$|^Totemic Recall$/;
// No class has both.
const CURES = new RegExp(`^(?:${WDW.DISPELS.join('|')})$`);
// What hits an area: how soon after the press its damage can come, and for how long.
const GROUND = { Consecration: [0.6, 10.7], Hurricane: [0.6, 10.7], Volley: [0.6, 10.7], Blizzard: [0.6, 10.7], 'Rain of Fire': [0.6, 10.7], Hellfire: [0.6, 15.7], Flamestrike: [-0.1, 10], 'Arcane Explosion': [-0.1, 1.5],
  // It waits up to a minute for someone to step on it, then burns for twenty seconds.
  'Explosive Trap': [0, 82],
  // All at once.
  'Cone of Cold': [-0.1, 1], 'Blast Wave': [-0.1, 1], 'Frost Nova': [-0.1, 1], 'Holy Wrath': [-0.1, 1], 'Holy Nova': [-0.1, 1], 'Cloud of Chained Essence': [0, 22] };
// The cloud logs a press for every pulse as well, under this number.
const PULSE = 1300240;
// Its damage goes by another name.
const areaOf = (name) => (name === 'Hellfire Effect' ? 'Hellfire' : name);
const TOTEM_SECONDS = 300, CRUSADER = 15;
// A judgement hits by its seal's name.
const FLIES = 4, comesOf = (hit, cast) => hit === cast || (cast === 'Judgement' && /^Judgement of/.test(hit));
// A boss no weapon has reached for this long was out of reach.
const AWAY = 4;
WDW.WINDFURY = 10614;
// Its hits, and how many swings in a row without one mean it was gone: about one in twelve sets it off.
const WINDFURY_PROC = 10610, DRY = 55;

// Bleeds and poisons whose critical ticks are marked, and the seconds between ticks. Every tick
// rolls its own; none is critical for good.
WDW.BLEEDS = ['Rip', 'Rake', 'Pounce Bleed', 'Lacerate', 'Rend', 'Deep Wounds', 'Deep Wound', 'Garrote', 'Rupture'];
WDW.BLEED_TICKS = { Garrote: 3, Rupture: 2, Rip: 2, Rake: 3, Lacerate: 3, Rend: 3,
  'Serpent Sting': 3, 'Deadly Poison III': 3, 'Deadly Poison IV': 3, 'Deadly Poison V': 3 };

// Power Overwhelming, on the Well of Sorrow.
const ALL_FREE = 1293537;
// Ways for a press to come to nothing.
const MISSES = ['MISS', 'DODGE', 'PARRY', 'IMMUNE', 'EVADE', 'RESIST', 'DEFLECT', 'REFLECT'];

// A line's fields; a quoted name may hold a comma.
function split(line, start) {
  const parts = line.slice(start).trim().split('"');
  for (let i = 1; i < parts.length; i += 2) if (parts[i].includes(',')) parts[i] = parts[i].replace(/,/g, '\0');
  const out = parts.join('').split(',');
  return line.includes('"') && out.some((f) => f.includes('\0')) ? out.map((f) => f.replace(/\0/g, ',')) : out;
}

// Spells whose every hit matters on its own.
const KEEP_HITS = /^(?:Death Mark|Ferocious Bite|Eviscerate|Execute|Mortal Strike|Shield Slam|Pyroblast|Ice Lance|Starfire|Mind Blast|Shadow Bolt|Conflagrate|Lightning Bolt|Chain Lightning|Aimed Shot|Multi-Shot|Raptor Strike|Hammer of Wrath|Judgement of (?:Command|Righteousness|Fury)|Primal Bite|Lacerate)$/;
Object.assign(WDW, { KEEP_HITS, comesOf: (hit, cast) => comesOf(hit, cast), FLIES, GROUND }); // the game writes its own fights down the same way (game/grade.js)

// Big ones cast on somebody, where it matters on whom.
const GIVEN = WDW.GIVEN = /^(?:Cure Poison|Abolish Poison|Cleanse|Purify|Dispel Magic|Remove Curse|Remove Lesser Curse|Cure Disease|Abolish Disease|Innervate|Power Infusion|Pain Suppression|Lay on Hands|Light's Vigil|Fear Ward|Rebirth|Divine Intervention|Contingency Plan|Blessing of (?:Protection|Freedom|Sacrifice))$/;

// What spends combo points, all of them.
const FINISHER = WDW.FINISHER = /^(?:Death Mark|Rupture|Eviscerate|Slice and Dice|Kidney Shot|Expose Armor|Rip|Ferocious Bite)$/;
// What builds combo points, and those that give two.
const BUILDER = /^(?:Hemorrhage|Sinister Strike|Backstab|Ghostly Strike|Garrote|Shank|Cheap Shot|Gouge|Ambush|Premeditation|Mutilate|Claw|Rake|Shred|Ravage|Pounce|Mangle.*)$/, TWO = /^(?:Boot Knife|Cheap Shot|Premeditation|Ambush)$/;
// A holy priest's spirit lasts this long after they die, and then "dies" again.
const SPIRIT = 15;

const isPlayer = (guid) => guid.startsWith('Player-');
const isCreature = (guid) => guid.startsWith('Creature-') || guid.startsWith('Vehicle-');

// What a player did, by spell: { [spell name] = [times, total, crits] }. `missed` has how
// theirs failed ({ PARRY: 3 }), `stopped` and `cleansed` the spells they put an end to, `to`
// the damage by who took it, and `spilled` the combo points, energy and healing there was no room for,
// `mended` who they healed, by spell: { [target] = { [spell name] = [healed, over, absorbed] } }, pets
// under '' as one. `over` that healing by spell, and `shields` what each of a raider's shields took, on anybody.
const blank = () => ({ damage: {}, healing: {}, over: {}, shields: {}, mended: {}, taken: {}, missed: {}, stopped: {}, cleansed: {}, to: {}, spilled: { points: 0, energy: 0, healing: 0 } });
function mend(tally, guid, name, spell, healed, over, held) {
  const on = isPlayer(guid) ? name : '', all = tally.mended[on] = tally.mended[on] || {}, one = all[spell] = all[spell] || [0, 0, 0];
  one[0] += healed; one[1] += over; one[2] += held;
}
// A pull's `detail` before anything happens in it.
// What raids read by an older page lack, oldest change first. The browser keeps what was read, not
// the log, so whatever the page wants from now on isn't in those until their log is read again.
// ADD A LINE HERE whenever a log is read differently and the page shows it: a new field, or a new
// spell collected here or in raid.js or wcl.js. Not for a change that only draws or grades what
// was there already. Every raid read before the line then says "Needs reimport", so put changes
// that come together in one line. `v` goes up by one, `what` finishes "It lacks", and `spells` are
// the abilities whose own row lacks something, if it is about those.
WDW.READINGS = [
  { v: 1, what: 'how many enemies traps, Cone of Cold, Frost Nova, Cleave, Whirlwind and the like hit', spells: ['Explosive Trap', 'Cone of Cold', 'Blast Wave', 'Frost Nova', 'Holy Wrath', 'Holy Nova', 'Cloud of Chained Essence', 'Whirlwind', 'Cleave', 'Swipe', 'Fire Nova', 'Chain Lightning', 'Thunder Clap', "Smokey's Lighter", 'Greater Cryoblast'] },
  { v: 2, what: 'healing by target' },
  // Only a log file can give those, and only for the bosses there is one for.
  { v: 3, what: 'boss replays', replays: true },
];
WDW.READING = WDW.READINGS.at(-1).v;
// Whether a raid read as `v` lacks a line of it. `bosses` are the encounters in it.
const isLacking = (line, v, fromReport, bosses) => line.v > v && !(line.replays && (fromReport || !bosses.some(WDW.hasReplay)));
WDW.isBehind = (v, fromReport, bosses) => WDW.READINGS.some((line) => isLacking(line, v, fromReport, bosses));
// The reading a raid was made by. Those of the first two hours didn't say so.
WDW.readingOf = function (result) {
  if (result.reading !== undefined) return +result.reading || 0;
  const details = result.pulls.map((p) => p.detail).filter(Boolean);
  if (details.some((d) => Object.values(d.tally).some((t) => Object.keys(t.mended || {}).length))) return 2;
  return details.some((d) => d.casts.some((c) => c.foes)) ? 1 : 0;
};
// The lines of READINGS it lacks. One with no fights at all, as from an old link, isn't asked.
WDW.lacking = (result) => { const v = WDW.readingOf(result); return result.pulls.some((p) => p.detail) ? WDW.READINGS.filter((r) => isLacking(r, v, WDW.fromReport(result), result.pulls.map((p) => p.enc))) : []; };
const emptyDetail = () => ({ seconds: 0, units: new Map(), auras: [], casts: [], hits: [], blows: {}, breaths: {}, taps: {}, gusts: [], still: [], gains: [], drank: [], marks: [], crits: [], power: {}, holy: {}, stats: {}, rage: {}, ground: {}, mana: {}, health: {}, dropped: [], form: {}, aspect: {}, pact: {}, dps: {}, deaths: [], last: {}, wore: {}, gear: {}, tally: {}, foes: new Map(), soaks: [], totems: [], doings: [] });
// One kept from an older page, with whatever it lacks there but empty. A new part of a detail
// belongs in emptyDetail, or raids kept before it can't be shown.
WDW.wholeDetail = (detail) => ({ ...emptyDetail(), ...detail,
  tally: Object.fromEntries(Object.entries(detail.tally || {}).map(([who, t]) => [who, { ...blank(), ...t }])) });
const LAST_HITS = 6;
// Blows that only land in weapon range: with white swings they tell when a raider was in it.
const WEAPON = /^(Sinister Strike|Hemorrhage|Mutilate|Backstab|Shank|Ghostly Strike|Garrote|Eviscerate|Heroic Strike|Cleave|Whirlwind|Mortal Strike|Bloodthirst|Execute|Overpower|Slam|Shield Slam|Revenge|Sunder Armor|Hamstring|Reckless Swings|Spearing Strike|Stormstrike|Holy Strike|Shred|Claw|Rake|Ravage|Ferocious Bite|Maul|Swipe|Lacerate|Primal Bite|Kick|Pummel|Shield Bash|Windfury (?:Weapon|Totem))$/;
const stretch = (spans, t) => {
  const last = spans.at(-1);
  if (last && t - last[1] <= AWAY) last[1] = t; else spans.push([t, t + 0.5]);
};
function count(into, name, amount, crit) {
  const mine = into[name] = into[name] || [0, 0, 0];
  mine[0]++;
  mine[1] += amount;
  if (crit) mine[2]++;
}

// A raider's gear out of a COMBATANT_INFO line: [[item, level, enchant, oil or stone]] by slot.
WDW.gearIn = (line) => [...line.matchAll(/\((\d+),(\d+),\((?:(\d+),(\d+),\d+)?\),\([^)]*\),\([^)]*\)\)/g)].map((m) => m.slice(1, 5).map((n) => +n || 0));

const FLASK = 7200, ELIXIR = 3600, isFlask = (spell) => (WDW.SPELLS[spell] || [])[3] === 'f';
// Could someone have had this on at a pull without the log saying so? Only one of those the
// list leaves out, put on before the log began. Warcraft Logs has nothing before a fight.
// Forms that damage casters should stay in. The pull's own list never names them, so one put on
// before the log began shows only once it ends.
// Hunters' aspects are the same: `keptOf` says which of the two a spell is, kept in detail.form
// and detail.aspect. A warlock's sacrificed demon, detail.pact, is known the same way.
WDW.PACTS = ['Burning Shadow', 'Touch of Fire', 'Fel Stamina', 'Fel Energy'];
const SHAPES = /^(?:Dire Bear|Bear|Cat) Form$/, BEARISH = /^(?:Maul|Swipe|Lacerate|Primal Bite)$/, CATTISH = /^(?:Shred|Claw|Rake|Rip|Ferocious Bite)$/;
WDW.FORMS = { 15473: 'Shadowform', 24858: 'Moonkin Form' };
const HAWK = 14322, keptOf = (spell, name) => (WDW.FORMS[spell] ? 'form' : /^Aspect of the /.test(name) ? 'aspect' : WDW.PACTS.includes(name) || name === 'Demonic Sacrifice' ? 'pact' : null);
// Critical strikes tell too: 200% in Shadowform, 150% out of it, in every pull that shows both.
const SHADOW_HITS = ['Mind Blast', 'Mind Flay', 'Shadow Word: Pain', 'Shadow Word: Death', 'Devouring Plague'], SHADOWFORM = 15473;
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
function inShadowform(hits) {
  const all = Object.values(hits).flatMap(([plain, crits]) => (plain.length < 3 ? [] : crits.map((n) => n / middle(plain))));
  if (all.length < 4) return null;
  const by = middle(all);
  return by > 1.85 && by < 2.15 ? true : by > 1.35 && by < 1.65 ? false : null;
}
WDW.mayHide = (detail, spell) => WDW.UNLISTED.includes(spell) && detail.since < (isFlask(spell) ? FLASK : ELIXIR);

// `gaps` is for Warcraft Logs, which keeps nothing from between fights: whatever ends or is
// renewed in a fight without having started in it was there from the pull.
WDW.fightReader = function (gaps = false) {
  const spells = {}, owners = {}, names = {}, points = {}, held = {}, fallen = new Set(), lying = new Map(), up = new Map(), listed = new Set();
  // The player a pet or totem belongs to, by name.
  const ownerOf = (guid) => names[owners[guid]];
  // Everyone's buffs and debuffs right now, fights or not: on -> "by spell" -> aura.
  // `met` is each of those seen in this pull so far: with Crusader on both weapons a second one
  // ends that nobody saw begin, and that one wasn't there from the pull.
  const open = new Map(), met = new Set(), totems = new Map(), stood = new Map();
  // Attack power as each raider's own lines last gave it, and Crusader: how many are up, since when.
  const might = {}, holy = {}, hitAt = new WeakMap();
  // Who the log has shown changing form, and earlier pulls that couldn't tell.
  const shaped = new Set(), untold = [], pacts = {};
  let bites = {};
  let first = null, recent = [], begun = {}, hurt = {}, procs = [], swings = [], swinging = [], pull = null, started = 0, detail = null, seen = {}, orb = null, marking = {}, cured = null;

  const idOf = (guid, name) => (isPlayer(guid) ? name : guid);
  const tallyOf = (who) => detail.tally[who] = detail.tally[who] || blank();

  function close(on, key, at) {
    if (gaps && detail && at > started && !met.has(on + ' ' + key)) had(on, key);
    const mine = open.get(on), aura = mine && mine.get(key);
    if (!aura) return;
    mine.delete(key);
    if (detail) keep(on, aura, at);
  }
  function keep(on, aura, at) {
    const from = Math.max(0, aura.from - started), to = at - started;
    if (to <= from) return;
    detail.auras.push({ on, by: aura.by, spell: aura.spell, from, to,
      steps: aura.steps.map(([t, n]) => [Math.max(0, t - started), n]), ...(aura.again && aura.again.length && { again: aura.again.filter((t) => t > started).map((t) => t - started) }) });
  }
  // It was already there at the pull. `key` is "by spell", and a name may have spaces.
  function had(on, key) {
    const cut = key.lastIndexOf(' ');
    if (cut > 0) put(on, key.slice(0, cut), +key.slice(cut + 1), started);
  }
  // The first the log shows of someone's form or aspect: one that ends had been on all along.
  function formed(kept, who, spell, kind, at) {
    if (shaped.has(kept + ' ' + who)) return;
    shaped.add(kept + ' ' + who);
    if (kind === 'SPELL_AURA_REMOVED') {
      if (!gaps) for (const past of untold) if (at - past.at < 6 * 3600 && past.detail[kept][who] === undefined) {
        past.detail[kept][who] = 0;
        past.detail.auras.push({ on: who, by: who, spell, from: 0, to: past.detail.seconds, steps: [[0, 1]] });
      }
      if (detail) { detail[kept][who] = 0; if (!(open.has(who) && open.get(who).has(who + ' ' + spell))) put(who, who, spell, started); }
    } else if (detail) detail[kept][who] = Math.max(0, at - started);
  }
  // A demon given up where the log couldn't see it: the buff ends, or comes into sight with no
  // press, after the log had it off. No telling then for the pulls since. In one raid it was gone
  // for seven pulls that way, and their damage says it was on.
  function pacted(who, kind, at) {
    const last = pacts[who], gone = kind === 'SPELL_AURA_REMOVED', off = last && !last.up && !gaps;
    if (gone && off && detail && started > last.at) put(who, who, 18789, started);
    const hidden = off ? untold.filter((p) => p.at > last.at && p.detail.pact[who] !== undefined).map((p) => [p.detail, p.detail.pact[who]]) : [];
    for (const [past] of hidden) delete past.pact[who];
    pacts[who] = { at, up: !gone, hidden };
  }
  // The press comes just after the buff in the log: then it had been off, as it seemed.
  function sacrificed(who, at) {
    const last = pacts[who];
    if (last && last.up && at - last.at < 1.5) for (const [past, from] of last.hidden) past.pact[who] = from;
  }
  function put(on, by, spell, at, stacks) {
    if (!open.has(on)) open.set(on, new Map());
    const mine = open.get(on), key = by + ' ' + spell, aura = mine.get(key);
    if (gaps) met.add(on + ' ' + key);
    if (!aura) mine.set(key, { by, spell, from: at, steps: [[at, stacks || 1]] });
    else if (stacks && aura.steps.at(-1)[1] !== stacks) aura.steps.push([at, stacks]);
  }

  // A creature being fought, from the health its line carries.
  function unit(guid, name, t, hp, max) {
    let u = detail.units.get(guid);
    if (!u) detail.units.set(guid, u = { guid, name, max: 0, damage: 0, hp: [], melee: [], shot: [], from: {} });
    if (max > 0) {
      u.max = Math.max(u.max, max);
      if (!u.hp.length || t - u.hp.at(-1)[0] >= 1) u.hp.push([t, hp / max]);
    }
    return u;
  }

  const blow = (who, t, on, swing) => (detail.blows[who] = detail.blows[who] || []).push([t, on, swing]);
  // The last few things that hurt a raider, for when they die of them.
  function struck(f, t, spell, amount) {
    const hits = hurt[f[6]] = hurt[f[6]] || [];
    hits.push({ t, spell, by: f[2] === 'nil' || f[1] === f[5] ? '' : f[2], amount });
    if (hits.length > LAST_HITS) hits.shift();
  }
  function reached(u, who, t) {
    stretch(u.melee, t);
    stretch(u.from[who] = u.from[who] || [], t);
  }
  // A Warcraft Logs report lists every white swing by itself (SWING_SEEN, wcl.js), and the damage
  // only of those its owner was near enough to. Where it has both, the swing is what counts.
  const told = (who, t) => t - seen[who] < 0.15;
  function swung(f, t) {
    if (!isPlayer(f[1]) || !isCreature(f[5])) return;
    seen[f[2]] = t;
    // One that missed says nothing about the reach, and that comes just after it.
    swinging.push([unit(f[5], f[6], t, 0, 0), f[2], t]);
    swings.push([t, f[2]]);
    blow(f[2], t, f[5], true);
  }
  const settle = (t) => { while (swinging.length && t - swinging[0][2] > 0.15) reached(...swinging.shift()); };
  function damage(f, at) {
    // Melee lines have no spell, so what follows sits three fields earlier.
    const swing = f[0] === 'SWING_DAMAGE', base = swing ? 28 : 31, t = at - started;
    const amount = (+f[base] || 0) + (+f[base + 6] || 0), crit = f[base + 7] === '1';
    const name = swing ? 'Melee' : f[10];
    const mine = isPlayer(f[1]);
    if (!mine && swing && f[10] && isPlayer(f[10])) owners[f[1]] = f[10];
    const who = mine ? f[2] : ownerOf(f[1]);
    if (isPlayer(f[5])) {
      if (mine && f[1] === f[5] && WDW.BLASTS.includes(+f[9])) blasted(f, t, amount);
      // From anybody: mind controlled raiders hit the others, some of a boss's spells hit in the
      // name of whoever has them, and its adds can count as a raider's (Fragmented Soul).
      count(tallyOf(f[6]).taken, swing && who ? `Melee (${mine ? 'raiders' : f[2]})` : name, amount, crit);
      return struck(f, t, name, amount);
    }
    if (!isCreature(f[5])) return;
    // A melee line's health is the attacker's.
    const u = unit(f[5], f[6], t, swing ? 0 : +f[14], swing ? 0 : +f[15]);
    if (!who) return;
    if (swing && mine && !told(who, t)) reached(u, who, t);
    if (+f[9] === WINDFURY_PROC) {
      detail.gusts.push([t, who]);
      if (gaps) procs.push([t, who]);
    }
    if (swing && !(mine && told(who, t))) swings.push([t, who]);
    if (mine && ((swing && !told(who, t)) || (f[0] === 'SPELL_DAMAGE' && WEAPON.test(name)))) blow(who, t, f[5], swing);
    if (!mine && name === 'Magma Totem' && down.has(who) && down.get(who).Fire) down.get(who).Fire.last = at;
    u.damage += amount;
    const second = Math.max(0, Math.floor(t)), rate = detail.dps[who] = detail.dps[who] || [];
    rate[second] = (rate[second] || 0) + amount;
    const to = tallyOf(who).to;
    to[f[5]] = (to[f[5]] || 0) + amount;
    if (mine && KEEP_HITS.test(name) && !(name === 'Lacerate' && f[0] === 'SPELL_PERIODIC_DAMAGE')) detail.hits.push({ t, who, spell: name, amount, crit });
    const tick = f[0] === 'SPELL_PERIODIC_DAMAGE';
    if (mine && SHADOW_HITS.includes(name)) ((bites[who] = bites[who] || {})[name] = bites[who][name] || [[], []])[crit ? 1 : 0].push(amount);
    if (mine && crit && tick && WDW.BLEED_TICKS[name]) detail.crits.push({ t, who, spell: name, on: f[5], amount });
    if (mine && !swing && !tick) landed(who, name, f[5], t, amount, crit);
    if (mine && WDW.BLASTS.includes(+f[9])) blasted(f, t, amount, crit);
    if (mine && !swing && !tick && +f[9] === WDW.CHILI_PROC) breathed(f, t).hits.push([f[6], amount, crit]);
    if (mine && GROUND[areaOf(name)]) burned(who, areaOf(name), f[5], t, amount, crit);
    if (mine && marking[who]) stored(marking[who], f[5], t, name, amount, crit);
    count(tallyOf(who).damage, mine ? name : `${name} (${f[2]})`, amount, crit);
  }

  // The Dragonbreath Chili's fire goes off by itself and reaches everyone in front at once.
  function breathed(f, t) {
    const mine = detail.breaths[f[2]] = detail.breaths[f[2]] || [], last = mine.at(-1);
    if (!last || t - last.t > 0.3 || last.on.has(f[5])) mine.push({ t, hits: [], not: [], self: 0, on: new Set() });
    mine.at(-1).on.add(f[5]);
    return mine.at(-1);
  }
  // What an explosive did, on its press: { hits: [[name, amount, crit]], not: [[name, how]], self }.
  function blasted(f, t, amount, crit, how) {
    const press = detail.casts.findLast((c) => c.who === f[2] && c.spell === +f[9] && t - c.t < 3);
    if (!press) return;
    const all = press.blast = press.blast || { hits: [], not: [], self: 0 };
    if (f[1] === f[5]) all.self += amount;
    else if (how) all.not.push([f[6], how]);
    else all.hits.push([f[6], amount, crit ? 1 : 0]);
  }

  // The press a hit came from, to mark it if critical: the first still on its way, or for what
  // hits many or hits on and on, the one that hit just now. Those keep their biggest and how many.
  function landed(who, name, on, t, amount, crit) {
    let waiting = null, latest = null, same = null;
    for (let i = detail.casts.length - 1; i >= 0; i--) {
      const c = detail.casts[i];
      if (c.t < t - FLIES) break;
      if (c.who !== who || c.failed || !comesOf(name, spells[c.spell])) continue;
      latest = latest || c;
      const hit = hitAt.get(c);
      if (!hit) waiting = c; else if (!same && t - hit.t < 0.4 && !hit.on.has(on)) same = c;
    }
    const c = same || waiting || latest;
    if (!c) return;
    if (!hitAt.has(c)) hitAt.set(c, { t, on: new Set() });
    c.foes = hitAt.get(c).on.add(on).size;
    if (!crit) return;
    c.crit = Math.max(c.crit || 0, amount);
    c.crits = (c.crits || 0) + 1;
  }

  // What a rogue does to a target with their Death Mark on it, until it goes off (marks.js).
  function stored(mark, on, t, name, amount, crit) {
    if (on !== mark.on || t - mark.t > 8 || mark.landed !== undefined) return;
    if (name === 'Death Mark') { mark.landed = t; mark.amount = amount; }
    else mark.hits.push([t, name, amount, crit ? 1 : 0]);
  }

  // Attack power stands on a raider's own presses and swings, when they changed.
  function strength(f, at) {
    const swing = f[0] === 'SWING_DAMAGE';
    if (!(swing ? f[9] === f[1] : (f[0] === 'SPELL_CAST_SUCCESS' || f[0] === 'SWING_SEEN') && f[12] === f[1])) return;
    const now = +f[swing ? 13 : 16];
    if (!now || might[f[2]] === now) return;
    might[f[2]] = now;
    if (detail) (detail.power[f[2]] = detail.power[f[2]] || []).push([at - started, now]);
  }
  // Crusader goes off for each weapon by itself: a second one started while the first is up
  // is the other weapon's, a renewed one the same weapon's.
  function crusader(who, kind, at) {
    const was = holy[who] && at - holy[who].at < CRUSADER + 1 ? holy[who].up : 0, gone = kind === 'SPELL_AURA_REMOVED';
    const up = gone ? Math.max(0, was - 1) : kind === 'SPELL_AURA_APPLIED' ? Math.min(2, was + 1) : Math.max(1, was);
    holy[who] = { up, at: gone && holy[who] ? holy[who].at : at };
    if (!detail) return;
    const all = detail.holy[who] = detail.holy[who] || { procs: [], up: was ? [[0, was]] : [] };
    if (!gone) all.procs.push(at - started);
    if (up !== was) all.up.push([at - started, up]);
  }

  // Every totem that stands, by shaman and element: there is one of each at a time.
  const down = new Map();
  function gone(who, slot, at, why) {
    const mine = down.get(who), one = mine && mine[slot];
    if (!one) return;
    delete mine[slot];
    stoodFor(one, at, why);
  }
  function stoodFor(one, at, why) {
    // The log never says that one ran out. Magma Totem has two lengths, by talent.
    const long = TOTEMS[one.name][1], end = one.at + (one.name === 'Magma Totem' && one.last - one.at > long + 1 ? 40 : long);
    if (!detail || Math.min(end, at) <= started) return;
    detail.totems.push({ who: one.who, name: one.name, spell: one.spell, slot: TOTEMS[one.name][0], t: one.at - started, to: Math.min(end, at) - started, why: end < at ? 'ran out' : why, moved: one.moved.filter((t) => t >= started).map((t) => t - started) });
  }
  function planted(f, at) {
    const who = f[2], name = f[10], kind = TOTEMS[name];
    if (name === 'Totemic Recall') for (const slot of Object.keys(down.get(who) || {})) gone(who, slot, at, 'taken back with Totemic Recall');
    else if (name === 'Totemic Call') for (const one of Object.values(down.get(who) || {})) one.moved.push(at);
    else if (kind) {
      gone(who, kind[0], at, `made way for ${(down.get(who) || {})[kind[0]]?.name === name ? 'a new one' : name}`);
      if (!down.has(who)) down.set(who, {});
      down.get(who)[kind[0]] = { who, name, spell: +f[9], at, last: at, moved: [] };
    }
  }

  // A shaman's Windfury is gone, by now at the latest.
  function fell(who, at) {
    const since = totems.get(who);
    if (since === undefined) return;
    close('raid', who + ' ' + WDW.WINDFURY, Math.min(at, since + TOTEM_SECONDS));
    totems.delete(who);
  }

  // The other side: who was there from when to when, and what they cast (mechanics.js).
  // How full a raider was, whenever a line about them says so: a hit or a heal they took, or
  // something they pressed. Kept where it moved by a hundredth or more.
  function health(f, t) {
    const landed = f[0] === 'SWING_DAMAGE_LANDED', at = landed ? 9 : 12, on = landed || /_(?:DAMAGE|HEAL)$/.test(f[0]) ? 5 : f[0] === 'SPELL_CAST_SUCCESS' || f[0] === 'SWING_SEEN' ? 1 : 0;
    if (!on || f[0] === 'SWING_DAMAGE' || !isPlayer(f[on]) || (f[at] && f[at] !== f[on])) return;
    const most = +f[at + 3];
    if (!most) return;
    const all = detail.health[f[on + 1]] = detail.health[f[on + 1]] || [], share = Math.round(+f[at + 2] / most * 100) / 100;
    if (!all.length || all.at(-1)[1] !== share) all.push([t, share]);
  }
  function witness(f, t) {
    const kind = f[0];
    for (const [guid, name] of [[f[1], f[2]], [f[5], f[6]]]) {
      if (!guid || !isCreature(guid) || isPlayer(owners[guid] || '')) continue;
      const foe = detail.foes.get(guid);
      if (foe) foe.to = t; else detail.foes.set(guid, { name, from: t, to: t, died: undefined, called: false });
    }
    // Up and about, which what they leave behind doesn't show.
    if (kind === 'SPELL_DAMAGE') up.set(f[5], t);
    if (kind.startsWith('SPELL_CAST') || kind === 'SWING_DAMAGE') up.set(f[1], t);
    if (kind === 'SWING_DAMAGE') up.set(f[5], t);
    bomb(f, t);
    if (!detail.foes.has(f[1])) return;
    soaked(f, t);
    // Whom a cast hit, on the cast; `missed` are those it didn't get.
    if ((kind === 'SPELL_DAMAGE' || kind === 'SPELL_MISSED') && isPlayer(f[5])) {
      const cast = detail.doings.findLast((d) => !d.begun && d.guid === f[1] && t - d.t < 2.5 && spells[d.spell] === f[10]), into = kind === 'SPELL_DAMAGE' || f[12] === 'ABSORB' ? 'hit' : 'missed';
      if (cast && !(cast[into] = cast[into] || []).includes(f[6])) cast[into].push(f[6]);
    }
    if (kind === 'SPELL_SUMMON' && detail.foes.has(f[5])) detail.foes.get(f[5]).called = true;
    if (kind === 'SPELL_CAST_SUCCESS' || kind === 'SPELL_CAST_START') {
      spells[f[9]] = f[10];
      detail.doings.push({ t, guid: f[1], spell: +f[9], begun: kind === 'SPELL_CAST_START', ...(isPlayer(f[5]) && { on: f[6] }) });
    }
  }

  // What goes off around those who carry it (mechanics.js): each raider it left (`left`) and each
  // hit, with where that raider stood in yards and for how long that had been known. The game
  // names the boss for all of the hits, so where they stood is all that tells whose was whose.
  function bomb(f, t) {
    if (detail.enc !== BOMB.enc) return;
    const about = f[12] && (f[12] === f[5] ? f[6] : f[12] === f[1] ? f[2] : ''), x = +f[26], y = +f[27];
    if (about && isPlayer(f[12]) && x && y) stood.set(about, { t, x, y });
    if (f[10] !== BOMB.spell || !isPlayer(f[5])) return;
    const left = f[0] === 'SPELL_AURA_REMOVED';
    if (!left && f[0] !== 'SPELL_DAMAGE' && f[0] !== 'SPELL_MISSED') return;
    const spot = stood.get(f[6]);
    (detail.bombs = detail.bombs || []).push({ t, on: f[6], left, ...(spot && { x: spot.x, y: spot.y, old: t - spot.t }) });
  }

  // A hit meant for somebody else that went into a raider's Grounding Totem, or that a raider
  // stepped into: only what the log shows landing there.
  function soaked(f, t) {
    if (f[0] === 'SPELL_CAST_SUCCESS' && f[6] === 'Grounding Totem' && ownerOf(f[5])) detail.soaks.push({ t, who: ownerOf(f[5]), spell: f[10], into: f[6] });
    else if (f[0] === 'SPELL_CAST_SUCCESS' && +f[9] === ORB) orb = { t, at: f[5], took: [] };
    // Whoever the orb was thrown at is hit last. More than three on its way spare nobody more.
    else if (+f[9] === ORB_HIT && (f[0] === 'SPELL_DAMAGE' || f[0] === 'SPELL_MISSED') && orb && t - orb.t < 6 && isPlayer(f[5]) && f[5] !== orb.at && !orb.took.includes(f[5]) && orb.took.length < 3) {
      orb.took.push(f[5]);
      detail.soaks.push({ t, who: f[6], spell: f[10] });
    }
  }

  // Consecration burns once a second for eight, Hurricane once a second while channeled, the first time a second after the press, so what comes
  // sooner is still the one before.
  const laid = (t, spell) => ({ t, spell, last: t, hits: 0, crits: 0, amount: 0, foes: new Set() });
  function burned(who, spell, on, t, amount, crit) {
    const [soon, late] = GROUND[spell];
    const all = detail.ground[who] = detail.ground[who] || [];
    let one = all.findLast((g) => g.spell === spell && g.t <= t - soon && t - g.t < late);
    // Put down just before the pull.
    if (!one) { one = laid(t - Math.max(0, soon), spell); all.push(one); all.sort((a, b) => a.t - b.t); }
    one.hits++;
    one.first = one.first ?? t;
    one.last = t;
    one.amount += amount;
    if (crit) one.crits++;
    one.foes.add(on);
  }

  // Mana (0) the same way, at most once a second unless it was spent.
  function mana(f, t) {
    if (f[0].startsWith('SWING') && f[0] !== 'SWING_DAMAGE') return;
    const from = f[0].startsWith('SWING') ? 9 : 12, kinds = f[from + 10], who = kinds && isPlayer(f[from]) && names[f[from]];
    if (!who) return;
    const i = kinds.split('|').indexOf('0'), part = (field) => +(f[field] || '').split('|')[i] || 0, cap = i < 0 ? 0 : part(from + 12);
    if (!cap) return;
    const all = detail.mana[who] = detail.mana[who] || { cap: 0, at: [], got: [] }, cost = f[0] === 'SPELL_CAST_SUCCESS' ? part(from + 13) : 0, last = all.at.at(-1);
    all.cap = Math.max(all.cap, cap);
    if (last && !cost && t - last[0] < 1) return;
    all.at.push([Math.round(t * 10) / 10, part(from + 11), cost]);
  }
  // Mana that comes all at once, from a bottle and the like.
  const MANA = /^(?:Restore Mana|Dark Rune|Demonic Rune|Replenish Mana|Rejuvenation Potion|Lay on Hands)$/;

  // Rage (1), in tenths in the log, as it stood on this line for whoever the line describes.
  function rage(f, t) {
    const from = f[0].startsWith('SWING') ? 9 : 12, who = f[from + 10] && isPlayer(f[from]) && names[f[from]], kinds = f[from + 10];
    if (!who || !kinds) return;
    const i = kinds.split('|').indexOf('1'), all = detail.rage[who];
    if (i < 0) { if (all && all.at(-1)[1] !== null) all.push([t, null, 0]); return; }
    const part = (field) => +(f[field] || '').split('|')[i] || 0, cap = part(from + 12);
    if (!cap) return;
    const now = Math.round(part(from + 11) / cap * 100), cost = f[0] === 'SPELL_CAST_SUCCESS' ? Math.round(part(from + 13) / cap * 100) : 0, last = all && all.at(-1);
    if (last && !cost && last[1] !== null && last[1] - last[2] === now) return;
    (detail.rage[who] = all || []).push([t, now, cost]);
  }

  function cast(f, at) {
    const who = f[2], spell = +f[9];
    if (f[10].startsWith('Totemic') || TOTEMS[f[10]]) planted(f, at);
    if (AIR.test(f[10])) {
      fell(who, at);
      if (spell === WDW.WINDFURY || /^Windfury/.test(f[10])) { put('raid', who, WDW.WINDFURY, at); totems.set(who, at); }
    }
    // Energy (3) and combo points (4) as they were when it was pressed.
    const kinds = (f[22] || '').split('|'), now = (f[23] || '').split('|');
    // A free one logs only one of the two; its points are the ones given since.
    const energy = kinds.indexOf('3'), combo = now[kinds.indexOf('4')], part = (field) => (energy < 0 ? null : +(f[field] || '').split('|')[energy] || 0);
    const since = begun[who] && begun[who].spell === spell && at - begun[who].at < 12 ? begun[who].at : at;
    const mine = { at, who, spell, begun: since, on: isCreature(f[5]) ? f[5] : '', energy: part(23), cap: part(24), cost: part(25), points: combo === undefined ? points[who] || 0 : +combo };
    // Whoever else it was cast on.
    if (GIVEN.test(f[10]) && isPlayer(f[5]) && f[5] !== f[1]) mine.to = f[6];
    if (combo !== undefined) points[who] = +combo;
    if (FINISHER.test(f[10])) {
      // While everything is free the log leaves the points out, and one stays behind: with five
      // on the target Rupture lasts and Death Mark stores as with four, every time in our logs.
      const free = combo === undefined && mine.points > 0 && [...(open.get(who) || new Map()).values()].some((a) => a.spell === ALL_FREE);
      if (free) { mine.worth = Math.max(1, mine.points - 1); mine.kept = 1; }
      points[who] = free ? 1 : 0;
    }
    if (BUILDER.test(f[10]) && mine.on && (!held[who] || held[who].on !== mine.on)) held[who] = { on: mine.on, at, was: held[who] && held[who].on };
    // What it cured can be logged just ahead of the press.
    if (cured && cured.who === who && cured.spell === spell && cured.on === f[5] && at - cured.at < 0.2) { mine.cured = cured.names; cured = null; }
    recent.push(mine);
    if (detail && GROUND[f[10]] && spell !== PULSE) (detail.ground[who] = detail.ground[who] || []).push(laid(at - started, f[10]));
    if (detail && f[10] === 'Death Mark') detail.marks.push(marking[who] = { t: at - started, who, on: mine.on, power: +f[16] || 0, hits: [] });
    if (detail && mine.on && detail.units.has(mine.on)) stretch(detail.units.get(mine.on).shot, at - started);
    if (detail) detail.casts.push({ ...mine, t: at - started, begun: since - started });
  }

  return {
    wants: (line, start) => EVENTS.test(line.slice(start, start + 32)),
    line(line, start, at) { this.fields(split(line, start), at); },
    // The same from a line's fields, which wcl.js makes up from its events.
    fields(f, at) {
      const kind = f[0];
      first = first ?? at;
      if (isPlayer(f[1])) names[f[1]] = f[2];
      // What a shield took, for whoever put it up. The blow's own spell is missing from a swing,
      // so the end is where to count from: caster, flags, shield, how much, of how much, critical.
      if (kind === 'SPELL_ABSORBED') {
        const n = f.length, by = isPlayer(f[n - 10]) ? f[n - 9] : ownerOf(f[n - 10]);
        if (detail && by) { count(tallyOf(by).shields, f[n - 5], +f[n - 3] || 0, false); mend(tallyOf(by), f[5], f[6], f[n - 5], 0, 0, +f[n - 3] || 0); }
        return;
      }
      // What kills at once has no damage to it, and a fall has no spell.
      if (kind === 'SPELL_INSTAKILL') { if (detail && isPlayer(f[5])) struck(f, at - started, f[10], 0); return; }
      if (kind === 'ENVIRONMENTAL_DAMAGE') { if (detail && isPlayer(f[5])) { count(tallyOf(f[6]).taken, f[28], +f[29] || 0, false); struck(f, at - started, f[28], +f[29] || 0); } return; }
      if (isPlayer(f[1])) strength(f, at);
      if (detail) { rage(f, at - started); mana(f, at - started); health(f, at - started); }
      // Only read for what the one hit has left.
      if (kind === 'SWING_DAMAGE_LANDED') return;
      if (detail) witness(f, at - started);
      if (detail && swinging.length) settle(at - started);
      if (kind === 'SWING_SEEN') { if (detail) swung(f, at - started); return; }
      if (kind === 'UNIT_DIED') {
        // The last field marks one only playing dead.
        if (f[9] === '1') {
          // Bosses that fall together lie there like that until the last one does: no points to lose.
          if (isCreature(f[5])) { fallen.add(f[5]); if (detail && !lying.has(f[5])) lying.set(f[5], at - started); }
          return;
        }
        const on = idOf(f[5], f[6]);
        // Flasks survive it.
        for (const [key, aura] of [...(open.get(on) || new Map())]) if (!isFlask(aura.spell)) close(on, key, at);
        if (isPlayer(f[5])) { fell(on, at); for (const slot of Object.keys(down.get(on) || {})) gone(on, slot, at, 'gone when they died'); points[on] = 0; }
        else { fallen.add(on); for (const who in held) if (held[who].on === on) points[who] = 0; }
        if (detail && isPlayer(f[5])) {
          const t = at - started, before = detail.deaths.find((d) => d.who === on && Math.abs(t - d.t - SPIRIT) < 0.5);
          if (before) before.spirit = true; else detail.deaths.push({ t, who: on, hits: (hurt[on] || []).filter((h) => t - h.t < 12) });
          hurt[on] = [];
        }
        // Warcraft Logs doesn't say which only play dead.
        else if (gaps && detail) lying.set(on, at - started);
        else if (detail) {
          if (detail.units.has(on)) detail.units.get(on).died = at - started;
          if (detail.foes.has(on)) detail.foes.get(on).died = at - started;
        }
        return;
      }
      if (kind.startsWith('SPELL_AURA')) {
        if (!isPlayer(f[5]) && !isCreature(f[5])) return;
        spells[f[9]] = f[10];
        const on = idOf(f[5], f[6]), by = idOf(f[1], f[2]);
        if (f[9] === '20007' || f[9] === 20007) crusader(on, kind, at);
        if (f[1] === f[5] && isPlayer(f[1]) && keptOf(f[9], f[10]) === 'pact') pacted(on, kind, at);
        if (f[1] === f[5] && isPlayer(f[1]) && keptOf(f[9], f[10])) formed(keptOf(f[9], f[10]), on, +f[9], kind, at);
        if (kind === 'SPELL_AURA_REMOVED') close(on, by + ' ' + f[9], at);
        else {
          if (gaps && detail && !kind.startsWith('SPELL_AURA_APPLIED') && !met.has(on + ' ' + by + ' ' + f[9])) had(on, by + ' ' + f[9]);
          put(on, by, +f[9], at, kind.endsWith('_DOSE') ? +f[13] : 0);
          // What a boss puts on again, unless it does so all the time (mechanics.js).
          // The same for what a raider leaves on a creature without a press, like Gift of Arthas.
          if (kind === 'SPELL_AURA_REFRESH' && (!isPlayer(f[1]) || isCreature(f[5]))) {
            const aura = open.get(on).get(by + ' ' + f[9]), all = aura.again = aura.again || [];
            if (at - (aura.latest || aura.from) > 3) all.push(at);
            aura.latest = at;
          }
        }
        return;
      }
      if (kind === 'SPELL_SUMMON') {
        if (isPlayer(f[1])) owners[f[5]] = f[1];
        return;
      }
      if (kind === 'SPELL_CAST_START') { if (isPlayer(f[1])) begun[f[2]] = { spell: +f[9], at }; return; }
      if (kind === 'SPELL_CAST_SUCCESS') {
        if (+f[9] === 18788) sacrificed(idOf(f[1], f[2]), at);
        if (!isPlayer(f[1])) { // An enemy with a raider for an owner is still an enemy: the log says so of a boss's adds.
        if (f[13] && isPlayer(f[13]) && !(+f[3] & 0x40)) owners[f[1]] = f[13]; return; }
        spells[f[9]] = f[10];
        return cast(f, at);
      }
      // amount, wasted, power type
      if (kind === 'SPELL_ENERGIZE' && f[33] === '4') {
        // Building on someone new throws away the points on the last one, and the log gives
        // the difference: 4 points, then 1 on somebody else, is -3.
        const who = f[6], amount = +f[31], wasted = +f[32] || 0, gives = TWO.test(f[10]) ? 2 : 1, on = held[who], last = on && (at - on.at < 0.3 ? on.was : on.on);
        if (amount < 0) {
          points[who] = gives;
          if (detail && last && !fallen.has(last)) detail.dropped.push({ t: at - started, who, points: gives - amount });
        } else points[who] = Math.min(5, (points[who] || 0) + amount);
        if (detail && isPlayer(f[5])) tallyOf(who).spilled.points += wasted;
        return;
      }
      if (!detail) return;
      if (kind === 'SPELL_ENERGIZE') {
        if (f[33] === '0' && f[10] === 'Life Tap') (detail.taps[f[6]] = detail.taps[f[6]] || []).push([at - started, +f[31], +f[32] || 0]);
        if (f[33] === '0' && MANA.test(f[10]) && detail.mana[f[6]]) detail.mana[f[6]].got.push([at - started, +f[9], +f[31]]);
        if (isPlayer(f[5]) && f[33] === '3') tallyOf(f[6]).spilled.energy += +f[32] || 0;
        if (isPlayer(f[5]) && f[33] === '0' && WDW.MANA_POTIONS[f[9]]) detail.drank.push({ t: at - started, who: f[6], amount: +f[31], over: +f[32] || 0, spell: +f[9] });
        if (isPlayer(f[5]) && f[33] === '3') detail.gains.push({ t: at - started, who: f[6], amount: +f[31], over: +f[32] || 0, spell: +f[9] });
      } else if (kind === 'SPELL_INTERRUPT' || kind === 'SPELL_DISPEL') {
        const who = isPlayer(f[1]) ? f[2] : ownerOf(f[1]);
        if (who) count(tallyOf(who)[kind === 'SPELL_DISPEL' ? 'cleansed' : 'stopped'], f[13], 0, false);
        if (kind === 'SPELL_DISPEL' && who === f[2] && CURES.test(f[10])) {
          // Abolish Poison goes on curing for eight seconds, Abolish Disease for twenty.
          const press = detail.casts.findLast((c) => c.who === who && c.spell === +f[9] && (isCreature(f[5]) ? c.on === f[5] : !c.on && (c.to || who) === f[6]) && at - started - c.t < (f[10] === 'Abolish Disease' ? 20.6 : f[10] === 'Abolish Poison' ? 8.6 : 1));
          if (press) (press.cured = press.cured || []).push(f[13]); else if (cured && cured.who === who && cured.on === f[5] && at - cured.at < 0.2) cured.names.push(f[13]); else cured = { who, spell: +f[9], on: f[5], names: [f[13]], at };
        }
      } else if (kind.endsWith('_MISSED')) {
        if (!isPlayer(f[1]) || !isCreature(f[5])) return;
        if (kind === 'SWING_MISSED') swinging = swinging.filter(([, who]) => who !== f[2]);
        const missed = tallyOf(f[2]).missed, how = f[kind === 'SWING_MISSED' ? 9 : 12];
        missed[how] = (missed[how] || 0) + 1;
        if ((kind === 'SWING_MISSED' && !told(f[2], at - started)) || (kind === 'SPELL_MISSED' && WEAPON.test(f[10]))) blow(f[2], at - started, f[5], kind === 'SWING_MISSED');
        if (WDW.BLASTS.includes(+f[9])) return blasted(f, at - started, 0, false, how);
        if (kind === 'SPELL_MISSED' && +f[9] === WDW.CHILI_PROC) return void breathed(f, at - started).not.push([f[6], how]);
        if (kind !== 'SPELL_MISSED' || !MISSES.includes(how)) return;
        // The press it belongs to, a few seconds back for what flies. A finisher keeps its points.
        const press = detail.casts.findLast((c) => c.who === f[2] && c.spell === +f[9] && at - started - c.t < 3), latest = press && !press.failed && press.on === f[5];
        if (!latest) return;
        press.failed = how;
        if (FINISHER.test(f[10])) points[f[2]] = press.points;
      } else if (kind.endsWith('HEAL')) {
        if (isPlayer(f[1])) { count(tallyOf(f[2]).healing, f[10], Math.max(0, +f[31] - +f[33]), f[35] === '1'); const mine = tallyOf(f[2]), over = +f[33] || 0; mine.spilled.healing += over; mend(mine, f[5], f[6], f[10], Math.max(0, +f[31] - over), over, 0); mine.over[f[10]] = (mine.over[f[10]] || 0) + over; if (kind === 'SPELL_HEAL') landed(f[2], f[10], f[5], at - started, +f[31] || 0, f[35] === '1' || f[35] === 1); }
      } else damage(f, at);
    },
    begin(into, at) {
      pull = into;
      started = at;
      hurt = {};
      procs = [];
      swings = [];
      swinging = [];
      seen = {};
      orb = null;
      marking = {};
      bites = {};
      lying.clear();
      up.clear();
      if (gaps) { shaped.clear(); open.clear(); met.clear(); fallen.clear(); totems.clear(); down.clear(); }
      // One that ran out where the log couldn't see.
      for (const mine of open.values()) for (const [key, aura] of mine) if (WDW.UNLISTED.includes(aura.spell) && at - aura.from > (isFlask(aura.spell) ? FLASK : ELIXIR) + 600) mine.delete(key);
      recent = recent.filter((c) => at - c.at < REMEMBER);
      stood.clear();
      detail = { ...emptyDetail(), gaps, since: gaps ? 0 : at - (first ?? at), spells, enc: into.enc };
      for (const who in might) detail.power[who] = [[0, might[who]]];
      for (const who in holy) if (holy[who].up && at - holy[who].at < CRUSADER) detail.holy[who] = { procs: [], up: [[0, holy[who].up]] };
      for (const c of recent) {
        if (at - c.at <= PREPULL) detail.casts.push({ ...c, t: c.at - at, begun: c.begun - at });
        (detail.last[c.who] = detail.last[c.who] || {})[c.spell] = at - c.at;
      }
    },
    // What a raider wore as the pull began, which the log lists then. One that ended out of
    // sight is still open here and is dropped; one put on out of sight is added. Some are
    // never listed (Battle Shout, forms, auras), so those stay.
    worn(who, auras, nameOf, at, gear, stats) {
      if (stats) detail.stats[who] = stats;
      detail.wore[who] = auras.map((a) => a[1]);
      detail.gear[who] = gear;
      const mine = open.get(who) || new Map(), now = new Set(auras.map((a) => a[1]));
      for (const id of now) listed.add(id);
      for (const [key, aura] of mine) if (listed.has(aura.spell) && !now.has(aura.spell) && aura.from < at - 1) mine.delete(key);
      const known = new Set([...mine.values()].map((a) => a.spell));
      for (const [by, spell] of auras) if (!known.has(spell)) put(who, nameOf(by), spell, at);
    },
    // Something pressed so many seconds before the pull, known only by what it left.
    before(who, spell, seconds) {
      detail.casts.push({ at: started - seconds, t: -seconds, begun: -seconds, who, spell, on: '', energy: null, cap: null, cost: null, points: 0 });
      (detail.last[who] = detail.last[who] || {})[spell] = seconds;
    },
    end(at) {
      if (!detail) return;
      detail.seconds = at - started;
      settle(Infinity);
      // One that lay down and never got up again was beaten there.
      for (const [on, t] of lying) {
        const foe = detail.foes.get(on);
        if (!foe || up.get(on) > t + 3) continue;
        foe.died = foe.died ?? t;
        if (detail.units.has(on)) detail.units.get(on).died = foe.died;
      }
      for (const [who, since] of totems) if (at - since > TOTEM_SECONDS) fell(who, at);
      for (const mine of down.values()) for (const one of Object.values(mine)) stoodFor(one, at, 'stood to the end');
      // A totem put down before the pull shows only by what it does: its hits, joined up
      // unless those who had it swung on and on for nothing in between.
      const lucky = new Set(procs.map(([, who]) => who)), swung = swings.filter(([, who]) => lucky.has(who)).map(([t]) => t);
      const dry = (from, to) => swung.filter((t) => t > from && t < to).length >= DRY;
      const spans = [];
      for (const [t] of procs) {
        const last = spans.at(-1);
        if (last && !dry(last[1], t)) last[1] = t; else spans.push([dry(0, t) ? t : 0, t]);
      }
      if (spans.length && !dry(spans.at(-1)[1], at - started)) spans.at(-1)[1] = at - started;
      const seen = detail.auras.filter((a) => a.spell === WDW.WINDFURY).map((a) => [a.from, a.to]);
      if (spans.length) spells[WDW.WINDFURY] = 'Windfury Totem';
      for (const [a, b] of spans) {
        const free = Math.min(b, ...seen.filter(([, to]) => to > a).map(([from]) => from), ...[...totems.values()].map((t) => t - started));
        if (free - a > 5) detail.auras.push({ on: 'raid', by: '', spell: WDW.WINDFURY, from: a, to: free, steps: [[a, 1]] });
      }
      // What is still on goes on after the fight, and may do into the next.
      for (const [on, mine] of open) {
        if (isCreature(on) && !detail.units.has(on)) continue;
        for (const aura of mine.values()) keep(on, aura, at);
      }
      // A creature left behind is done with: the next pull has its own.
      for (const on of [...open.keys()]) if (isCreature(on)) open.delete(on);
      // The few that list leaves out, where the log saw them.
      for (const a of detail.auras) if (a.from <= 0 && detail.wore[a.on] && WDW.UNLISTED.includes(a.spell) && !detail.wore[a.on].includes(a.spell)) detail.wore[a.on].push(a.spell);
      // When someone swung on and on under a totem without one of its hits, it wasn't reaching them.
      const stood = detail.auras.filter((a) => a.spell === WDW.WINDFURY);
      for (const who of new Set(swings.map(([, who]) => who))) {
        const mine = swings.filter(([t, by]) => by === who && stood.some((a) => t >= a.from && t <= a.to)).map(([t]) => t), edges = [0, ...detail.gusts.filter((g) => g[1] === who).map(([t]) => t), detail.seconds];
        for (let i = 1; i < edges.length; i++) if (mine.filter((t) => t > edges[i - 1] && t < edges[i]).length >= DRY) detail.still.push([edges[i - 1], edges[i], who]);
      }
      // Only Death Marks ask for it.
      // Forms: known from here on once seen. Until then only the critical strikes can say.
      // One put on by a press was off until then. Without one it may only have come into sight.
      for (const kept of ['form', 'aspect', 'pact']) for (const who in detail[kept]) {
        const from = detail[kept][who];
        if (from && detail.casts.some((c) => c.who === who && keptOf(c.spell, spells[c.spell]) === kept && Math.abs(from - c.t) < 1)) detail[kept][who] = 0;
      }
      for (const one of shaped) { const cut = one.indexOf(' '), kept = one.slice(0, cut), who = one.slice(cut + 1); if (detail[kept][who] === undefined) detail[kept][who] = 0; }
      // Quick Shots come only from the Hawk: none of about 400 in our logs came while it was known to be off.
      for (const a of [...detail.auras]) if (a.from > 0 && spells[a.spell] === 'Quick Shots' && !detail.auras.some((b) => b.on === a.on && spells[b.spell] === 'Aspect of the Hawk')) {
        spells[HAWK] = 'Aspect of the Hawk';
        detail.aspect[a.on] = 0;
        detail.auras.push({ on: a.on, by: a.on, spell: HAWK, from: 0, to: detail.seconds, steps: [[0, 1]] });
      }
      for (const who in bites) if (detail.form[who] === undefined) {
        const on = inShadowform(bites[who]);
        if (on !== null) detail.form[who] = 0;
        if (on) { spells[SHADOWFORM] = 'Shadowform'; detail.auras.push({ on: who, by: who, spell: SHADOWFORM, from: 0, to: detail.seconds, steps: [[0, 1]] }); }
      }
      // The pull's list leaves out bears and cats, so one never seen changing was in it all along.
      if (gaps) {
        const inIt = new Set(detail.auras.filter((a) => SHAPES.test(spells[a.spell])).map((a) => a.on));
        for (const c of detail.casts) {
          const shape = c.t >= 0 && !inIt.has(c.who) && (BEARISH.test(spells[c.spell]) ? 9634 : CATTISH.test(spells[c.spell]) ? 768 : 0);
          if (!shape) continue;
          inIt.add(c.who);
          spells[shape] = shape === 768 ? 'Cat Form' : 'Dire Bear Form';
          detail.auras.push({ on: c.who, by: c.who, spell: shape, from: 0, to: detail.seconds, steps: [[0, 1]] });
        }
      }
      untold.push({ detail, at: started });
      for (const who in detail.power) if (!detail.marks.some((m) => m.who === who)) delete detail.power[who];
      pull.detail = detail;
      pull = detail = null;
    },
  };
};

// The creatures that are the fight, most damage first: everything with a health bar in the
// biggest one's league that people really hit.
WDW.bossesOf = function (detail) {
  const units = [...detail.units.values()].sort((a, b) => b.damage - a.damage);
  if (!units.length) return [];
  const max = Math.max(...units.filter((u) => u.damage > units[0].damage / 10).map((u) => u.max));
  return units.filter((u) => u.max >= max * 0.4 && u.damage > units[0].damage / 10);
};
// A boss pulled and reset is no fight: a wipe within ten seconds, or within twenty with
// hardly anything pressed. Tempo, Stats and the kept grades leave these out; what was
// used up in one is still gone, so Consumes counts it.
const AT_ONCE = 10, SOON = 20, FEW = 4;
WDW.wasReset = function (pull) {
  const { detail } = pull;
  if (pull.kill) return false;
  // The shortest ones aren't even asked for on Warcraft Logs (wcl.js).
  if (!detail) return Number.isFinite(pull.seconds) && pull.seconds < AT_ONCE;
  if (detail.seconds >= SOON) return false;
  const casts = detail.casts.filter((c) => c.t >= 0), raiders = Math.max(Object.keys(detail.gear).length, new Set(casts.map((c) => c.who)).size, 1);
  return detail.seconds < AT_ONCE || casts.length / raiders < FEW;
};
WDW.fightsOnly = (result) => ({ ...result, pulls: result.pulls.filter((p) => !WDW.wasReset(p)), resets: result.pulls.filter(WDW.wasReset) });
})(globalThis.WDW = globalThis.WDW || {});
