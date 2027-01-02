// The sums behind the Tempo and Stats tabs, on a fight's `detail` (fights.js): when
// something was up, when it was pressed and could have been, and what a pull was worth.
// Spans are [[from, to], ...] in seconds from the pull, sorted and apart from each other.
(function (WDW) {
'use strict';

const union = (spans) => {
  const out = [];
  for (const [a, b] of [...spans].sort((x, y) => x[0] - y[0])) {
    if (b <= a) continue;
    const last = out.at(-1);
    if (last && a <= last[1] + 0.05) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
};
const cross = (one, two) => {
  const out = [];
  for (const [a, b] of one) for (const [c, d] of two) if (Math.min(b, d) > Math.max(a, c)) out.push([Math.max(a, c), Math.min(b, d)]);
  return union(out);
};
const without = (spans, holes) => {
  let left = spans;
  for (const [c, d] of holes) left = left.flatMap(([a, b]) => [[a, Math.min(b, c)], [Math.max(a, d), b]].filter(([x, y]) => y > x));
  return left;
};
// The same with a few seconds let go at the start, and after any long wait: nobody has
// everything up the moment they arrive.
const settled = (spans, grace) => spans.map(([a, b], i) => [i && a - spans[i - 1][1] < 10 ? a : a + grace, b]).filter(([a, b]) => b > a);
const length = (spans) => spans.reduce((sum, [a, b]) => sum + b - a, 0);
const inside = (spans, t) => spans.some(([a, b]) => t >= a && t <= b);
Object.assign(WDW, { spans: { union, cross, without, settled, length, inside } });

// Cast once and then held, for as long as what they leave on someone lasts.
// Penance logs a cast for each of its bolts: the presses are what comes after a pause.
const BOLTS = ['Penance'];
WDW.pressed = (casts, nameOf) => { const last = {}; return casts.filter((c) => { const name = nameOf(c), before = last[name]; last[name] = c.t; return !BOLTS.includes(name) || before === undefined || c.t - before > 3; }); };
WDW.CHANNELS = ['Mind Flay', 'Wrack', 'Hurricane', 'Blizzard', 'Rain of Fire', 'Hellfire', 'Volley', 'Drain Life', 'Drain Soul', 'Drain Mana', 'Evocation', 'Tranquility'];

// Potions of every kind share this.
WDW.POTION_SECONDS = 120;

// Their cooldowns start as the buff is used up, not at the press: no two in six logs came
// sooner than that, and Amplify Curse came to the tenth of a second. Combustion is by Classic's rule.
WDW.HELD = ['Presence of Mind', "Nature's Swiftness", 'Inner Focus', 'Cold Blood', 'Divine Favor', 'Amplify Curse', 'Combustion'];

// What a shift or a Thistle Tea gave: { given, over }, or null. `over` is what there was no
// room for. A tea always fills it, so what went over is what the raider still had.
const FILLS = { 'Shifting Power': 0, Shank: 0, 'Restore Energy': 20 };
WDW.overfilled = function (look, c) {
  const name = look.name(c.spell), gain = FILLS[name] !== undefined && look.detail.gains.find((g) => g.who === c.who && g.spell === c.spell && Math.abs(g.t - c.t) < 0.3);
  return gain ? { given: Math.round(gain.amount + gain.over), over: Math.round(gain.over), bad: gain.over > FILLS[name] } : null;
};

// What a mana potion gives on average, by the game's text: from a quarter less to a quarter more.
// None of the 430 in six logs gave more than that, so they don't have critical effects.
WDW.MANA_POTIONS = { 17531: 1800, 17530: 1200, 11903: 800, 2023: 520 };
// What went over full mana as one was drunk: { given, over, lucky, lost, bad }, or null. `lucky` is
// the part that was only too much because it gave more than usual, and counts for half (Jack).
// `lost` is a share of a usual potion.
WDW.overMana = function (look, c) {
  const usual = WDW.MANA_POTIONS[c.spell], got = usual && look.detail.drank.find((g) => g.who === c.who && g.spell === c.spell && Math.abs(g.t - c.t) < 0.3);
  if (!got) return null;
  const given = got.amount + got.over, lucky = Math.min(got.over, Math.max(0, given - usual)), lost = (got.over - lucky / 2) / usual;
  return { given: Math.round(given), over: Math.round(got.over), lucky: Math.round(lucky), lost, bad: lost >= 0.2 };
};

// How much of the raid's damage went into enemies while one of these was on them (Jack, of a paladin's
// judgements): { share, on, all, missed: [[name, damage without it]] }, most first. `by` is whose, or
// anybody's; `guid` one enemy alone; `when` the spans that count. When the damage was done comes from
// the enemies' health, which every raid has.
WDW.damageUnder = function (detail, spells, { by, guid, when = [[0, detail.seconds]] } = {}) {
  let on = 0, all = 0;
  const missed = {};
  for (const u of detail.units.values()) {
    if (!u.damage || (guid && u.guid !== guid)) continue;
    // A stretch for every loss of health. Healed or grown full again is no damage.
    const hp = u.hp, drops = [];
    for (let i = 1; i < hp.length; i++) if (hp[i][1] < hp[i - 1][1]) drops.push([hp[i - 1][0], hp[i][0], hp[i - 1][1] - hp[i][1]]);
    // What it had lost when first seen, unless it came that way.
    if (hp.length && hp[0][1] < 1 && (1 - hp[0][1] + drops.reduce((n, d) => n + d[2], 0)) * u.max <= u.damage * 1.1) drops.push([Math.max(0, hp[0][0] - 1), hp[0][0] + 0.01, 1 - hp[0][1]]);
    if (hp.length && u.died > hp.at(-1)[0]) drops.push([hp.at(-1)[0], u.died, hp.at(-1)[1]]);
    if (!drops.length) drops.push([hp.length ? hp[0][0] : 0, Math.max(u.died ?? 0, (hp.length ? hp.at(-1)[0] : detail.seconds)) + 0.5, 1]);
    const sum = drops.reduce((n, d) => n + d[2], 0) || 1, up = union(detail.auras.filter((a) => a.on === u.guid && (!by || a.by === by) && spells.includes(detail.spells[a.spell])).map((a) => [a.from, a.to]));
    for (const [a, b, lost] of drops) {
      const wide = Math.max(0.01, b - a), did = u.damage * lost / sum * length(cross([[a, a + wide]], when)) / wide, under = did * (length(cross(cross(up, when), [[a, a + wide]])) / (length(cross([[a, a + wide]], when)) || 1));
      all += did; on += under;
      missed[u.name] = (missed[u.name] || 0) + did - under;
    }
  }
  return { share: all ? on / all : 0, on, all, missed: Object.entries(missed).filter(([, n]) => n > all * 0.02).sort((x, y) => y[1] - x[1]) };
};

// What a new press replaces outright: in six logs the new one always lasted its own full time
// from the press, and what was left of the old one was lost. Seconds each lasts at the least,
// by points for what spends them; what a raider's own last where they run out counts first.
const REPLACED = { 'Slice and Dice': [13, 17, 22, 26, 30], Rupture: [14, 16, 18, 20, 22], Rip: [12, 12, 12, 12, 12], Garrote: 18, Rake: 9, Rend: 21,
  Corruption: 18, 'Siphon Life': 30, 'Bane of Agony': 24, 'Shadow Word: Pain': 18, 'Devouring Plague': 24, 'Serpent Sting': 15, 'Insect Swarm': 14 };
WDW.CUT = 3;
// Bleeds that start counting to their next tick anew when put up again, so that what had passed of the
// last one is lost: true of all but Lacerate in nine logs. What one costs in grade points (`clipped`):
// a tick of a finisher is worth more.
const CLIPS = WDW.CLIPS = { Rip: 1, Rupture: 1, Rake: 0.5, Garrote: 0.5, Rend: 0.5 };
// A report from Warcraft Logs lacks the totems put down before a pull, so whose Windfury it was then
// has to be told from the rest: who had another air totem up, whose Totemic Call brought it back, and
// who puts one down at all. `likely` says why, where it can be told.
WDW.ownWindfury = function (result) {
  const seen = (d) => d.auras.filter((a) => a.on === 'raid' && a.spell === WDW.WINDFURY), known = new Set();
  const details = result.pulls.map((p) => p.detail).filter(Boolean);
  for (const d of details) for (const a of seen(d)) if (a.likely) { a.by = ''; delete a.likely; }
  for (const d of details) for (const a of seen(d)) if (a.by) known.add(a.by);
  for (const d of details) for (const a of seen(d).filter((x) => !x.by)) {
    const name = (c) => d.spells[c.spell], shamans = Object.keys(result.classes).filter((who) => result.classes[who] === 'Shaman' && d.casts.some((c) => c.who === who));
    const could = shamans.filter((who) => !d.totems.some((x) => x.who === who && x.slot === 'Air' && x.name !== 'Windfury Totem' && Math.min(x.to, a.to) - Math.max(x.t, a.from) > 8));
    const habit = could.filter((who) => known.has(who)), called = a.from > 5 ? could.filter((who) => d.casts.some((c) => c.who === who && name(c) === 'Totemic Call' && c.t > a.from - 8 && c.t < a.from + 0.5)) : [];
    const [who, why] = could.length === 1 ? [could[0], shamans.length === 1 ? 'the only shaman there' : 'the only shaman without another air totem up']
      : habit.length === 1 ? [habit[0], 'the only one of the shamans there who puts it down where this raid shows it' + (called.length === 1 && called[0] === habit[0] ? ', and it came back right after their Totemic Call' : '')]
        : called.length === 1 ? [called[0], 'it came back right after their Totemic Call'] : [];
    if (who) { a.by = who; a.likely = why; }
  }
};

// Tells every press of those what it cut off: `cut` is { left, was, full, lost }: seconds, points, how
// long the old one lasted in all, and the share of it that went with a weaker one put over it.
WDW.markCuts = function (pulls) {
  const seen = {}, runs = [], worthOf = (c) => c.worth || c.points || 0;
  const keyOf = (name, c) => `${c.who} ${name} ${Array.isArray(REPLACED[name]) ? worthOf(c) : ''}`, leastOf = (name, c) => (Array.isArray(REPLACED[name]) ? REPLACED[name][worthOf(c) - 1] : REPLACED[name]);
  for (const { detail } of pulls) if (detail) {
    const pressed = {};
    for (const c of detail.casts) {
      const name = detail.spells[c.spell];
      if (!c.failed && REPLACED[name]) (pressed[c.who + name] = pressed[c.who + name] || []).push(c);
    }
    for (const a of detail.auras) {
      const name = detail.spells[a.spell], self = name === 'Slice and Dice';
      if (!REPLACED[name] || !pressed[a.by + name] || (self && a.on !== a.by)) continue;
      const mine = pressed[a.by + name].filter((c) => (self || c.on === a.on) && c.t >= a.from - 0.4 && c.t < a.to + 0.2).sort((x, y) => x.t - y.t), last = mine.filter((c) => c.t < a.to - 1).at(-1);
      if (!last) continue;
      const lasted = a.to - last.t, least = leastOf(name, last), key = keyOf(name, last);
      if (a.to < detail.seconds - 0.3 && lasted > least * 0.9 && lasted < least * 1.6) { const all = seen[key] = seen[key] || {}, n = Math.round(lasted); all[n] = (all[n] || 0) + 1; }
      for (let i = 1; i < mine.length; i++) runs.push([name, mine[i - 1], mine[i]]);
    }
  }
  for (const [name, old, c] of runs) {
    const usual = Object.entries(seen[keyOf(name, old)] || {}).sort((a, b) => b[1] - a[1])[0], full = usual ? +usual[0] : leastOf(name, old), left = old.t + full - c.t;
    // These last whole seconds to the hundredth, so a bleed cut by any less than that wasn't.
    if (left <= (CLIPS[name] ? 0.15 : 0.5)) continue;
    // Rip and Rupture tick for less with fewer points; Slice and Dice is the same but shorter.
    const [was, now] = [worthOf(old), worthOf(c)], byPoints = Array.isArray(REPLACED[name]) && now < was;
    c.cut = { left, clip: CLIPS[name], was: Array.isArray(REPLACED[name]) ? old.points : 0, full,
      lost: !byPoints ? 0 : name === 'Slice and Dice' ? Math.max(0, left - leastOf(name, c)) / full : left / full * (1 - now / was) };
  }
  for (const { detail } of pulls) if (detail) {
    const sure = WDW.SURE.map((s) => s.name);
    for (const who of new Set(detail.casts.filter((c) => sure.includes(detail.spells[c.spell])).map((c) => c.who)))
      for (const x of WDW.clashes(WDW.look(detail, who))) if (x.late) x.late.clash = x.why;
  }
};

// What makes every hit critical, or the next one, and so wastes what only gives critical strikes
// (Jack, of Elune's Light). `lasts` is 0 where it goes with the next hit.
const CRITS = { "Elune's Light": 15, 'Analyzing Weaknesses': 20, "Blackhand's Breadth": 20 };
WDW.SURE = [{ name: 'Recklessness', lasts: 15, wastes: Object.keys(CRITS), why: 'abilities critical' },
  { name: 'Cold Blood', lasts: 0, wastes: ["Elune's Light"], why: 'the next hit critical' }, { name: 'Divine Favor', lasts: 0, wastes: ["Elune's Light"], why: 'the next heal critical' }];
// Every one of those against each such buff they pressed: { name, buff, t, share, late }. `share`
// is how much of it was wasted and `late` the press to blame, the later of the two. What the
// fight left no room to keep apart isn't held against anyone: share 0.
WDW.clashes = function (look) {
  const end = look.alive.length ? look.alive.at(-1)[1] : 0;
  const lasted = (name, t) => { const a = [...look.auras([name], 'self', 'anyone'), ...look.auras([name], 'boss', 'me')].find((x) => Math.abs(x.from - t) < 1.5); return a && a.to; };
  const ready = (name, first, need) => look.uses([name], WDW.COOLDOWNS.find((x) => x.name === name).cooldown).ready.some(([a, b]) => b >= first.t - 0.5 && first.t - Math.max(a, 5) >= need);
  return WDW.SURE.flatMap((s) => look.casts([s.name]).flatMap((c) => {
    const from = s.lasts ? c.t : look.spent(c), to = s.lasts ? lasted(s.name, c.t) || c.t + s.lasts : from;
    return s.wastes.flatMap((buff) => {
      const lights = look.casts([buff]).map((x) => {
        const over = lasted(buff, x.t) || x.t + CRITS[buff];
        // The first critical strike ends this one, so what it had left is what was wasted.
        return { c: x, t: x.t, to: buff === 'Analyzing Weaknesses' && s.lasts && over > c.t ? x.t + CRITS[buff] : over };
      });
      if (!lights.length) return [];
      const over = (l) => (s.lasts ? (Math.min(to, l.to) - Math.max(from, l.t)) / s.lasts : from >= l.t && from <= l.to ? 1 : 0);
      const light = lights.reduce((a, b) => (over(b) > over(a) ? b : a)), share = Math.min(1, over(light)), made = { name: s.name, buff, t: c.t, share: 0, late: null };
      if (share < 0.15) return [made];
      // Apart: the later one after the earlier has ended, or the earlier one that much sooner.
      const lit = light.t <= c.t, [first, second] = lit ? [light, { t: c.t, to }] : [{ t: c.t, to }, light];
      const after = end - first.to >= Math.max(3, second.to - second.t), before = ready(lit ? buff : s.name, first, first.to - (lit && !s.lasts ? from : second.t));
      return [after || before ? { ...made, share, late: lit ? c : light.c, why: `${s.name} makes ${s.why} anyway, so ${buff} adds next to nothing` } : made];
    });
  }));
};

// Your own that hurt by themselves. They go on while nobody can reach the boss, so there
// they count for a raider, and their absence doesn't count against one.
WDW.LASTING = ['Garrote', 'Rupture', 'Rip', 'Rake', 'Rend', 'Deep Wound', 'Lacerate', 'Deadly Poison III', 'Deadly Poison IV', 'Deadly Poison V', 'Serpent Sting', 'Immolation Trap', 'Moonfire', 'Insect Swarm', 'Flame Shock',
  'Corruption', 'Immolate', 'Bane of Agony', 'Bane of Doom', 'Curse of Agony', 'Curse of Doom', 'Siphon Life', 'Shadow Word: Pain', 'Devouring Plague', 'Pyroblast', 'Ignite'];
// Put up from a distance.
WDW.FAR_OFF = ['Corruption', 'Immolate', 'Bane of Agony', 'Bane of Doom', 'Curse of Agony', 'Curse of Doom', 'Siphon Life', 'Shadow Word: Pain', 'Devouring Plague', 'Vampiric Embrace', 'Serpent Sting', 'Moonfire', 'Insect Swarm',
  'Faerie Fire', 'Curse of Recklessness', 'Curse of the Elements', 'Curse of Shadow', "Hunter's Mark"];
WDW.farOff = (names, on) => on === 'boss' && names.every((n) => WDW.FAR_OFF.includes(n));
WDW.lasts = (names, on) => on === 'boss' && names.every((n) => WDW.LASTING.includes(n));

// Seconds to get to a new main target.
const SWITCH = WDW.SWITCH = 5;
// While a raider has one of these everything is free, so sitting on full energy wastes none.
const FREE = ['Power Overwhelming'];

// When anybody alive was under 80% health, so that a heal had somewhere to go. What was last
// known of a raider holds for ten seconds. Null where nothing is known of anybody.
const wounds = new WeakMap();
WDW.hurting = function (detail) {
  if (!wounds.has(detail)) {
    const all = Object.entries(detail.health || {}), out = [];
    for (const [who, known] of all) out.push(...cross(union(known.flatMap(([t, share], i) => (share > 0 && share < 0.8 ? [[Math.max(0, t), Math.min(detail.seconds, t + 10, i + 1 < known.length ? known[i + 1][0] : Infinity)]] : [])).filter(([a, b]) => b > a)), WDW.look(detail, who).alive));
    wounds.set(detail, all.length ? union(out) : null);
  }
  return wounds.get(detail);
};
const looks = new WeakMap();
// One raider's view of one fight. Everything is worked out when first asked for.
// When a raider was channeling area damage: { g, from, to }.
WDW.channeled = function (look) {
  if (look.channels) return look.channels;
  const all = (look.detail.ground || {})[look.who] || [];
  return look.channels = all.filter((g) => ['Hurricane', 'Volley', 'Blizzard', 'Rain of Fire', 'Hellfire'].includes(g.spell)).map((g) => {
    const buff = look.auras([g.spell], 'self', 'me').find((a) => Math.abs(a.from - g.t) < 0.5), to = buff ? buff.to : g.hits ? g.last : g.t;
    return { g, from: Math.max(0, g.t), to: Math.min(to, look.detail.seconds) };
  }).filter((c) => c.to - c.from > 0.5);
};
WDW.look = function (detail, who) {
  if (!looks.has(detail)) looks.set(detail, new Map());
  const known = looks.get(detail);
  if (!known.has(who)) known.set(who, new Look(detail, who));
  return known.get(who);
};

class Look {
  constructor(detail, who) {
    this.detail = detail;
    this.who = who;
    // An add everybody has to turn to is the boss for as long as it lives (mechanics.js).
    this.focus = WDW.focusOf(detail);
    this.bosses = [...new Set([...WDW.bossesOf(detail), ...this.focus.filter((f) => !f.brief).map((f) => f.unit).filter(Boolean)])];
    // Short-lived ones: nobody is asked to keep anything up on them, nor on the boss meanwhile.
    this.brief = union(this.focus.filter((f) => f.brief).map((f) => [f.from, f.to]));
    this.name = (id) => detail.spells[id];
    this.mine = detail.casts.filter((c) => c.who === who);
    this.dead = this.deadSpans();
    // Mind controlled, stunned or running in fear (mechanics.js): nothing to answer for.
    this.held = WDW.heldOf(detail, who);
    this.marked = WDW.markedOf(detail, who);
    this.lost = union([...this.dead, ...this.held.filter((h) => !h.graded).map((h) => [h.from, h.to])]);
    // When a boss was in reach of a weapon, and when this raider was alive to hit it.
    const between = (reach) => without(union(this.bosses.flatMap((b) => cross(reach(b), this.main(b)))), [...this.brief.map(([, to]) => [to, to + SWITCH]), ...this.switches]);
    const near = between((b) => b.melee), swung = length(union(this.bosses.flatMap((b) => b.from[who] || [])));
    this.open = near;
    // Casts still reach some that no weapon can, like Onyxia in the air: what is put up from
    // afar can be kept up then, by whoever hardly swung a weapon. How fast they press isn't
    // asked for, with adds about and fire to run from.
    this.afar = union([...near, ...between((b) => b.shot || [])]);
    this.far = !!who && swung < length(without(near, this.lost)) * 0.15;
    // Busy with something else's weapon range, by their own melee: no time to answer for
    // what is on the boss.
    const boss = new Set(this.bosses), mine = this.bosses.flatMap((b) => cross(b.from[who] || [], this.main(b)));
    const other = [...detail.units.values()].flatMap((u) => (boss.has(u) || this.focus.some((f) => f.unit === u) ? without(u.from[who] || [], this.main(u)) : u.from[who] || []));
    this.adds = without(without(union(other), union(mine)), this.brief).filter(([a, b]) => b - a > 3);
    this.spans = without(without(this.open, this.lost), this.adds);
    this.afarSpans = without(without(this.afar, this.lost), this.adds);
  }
  // In weapon range and swinging: { boss: spans, other: spans on something else, wait }. A blow, landed or
  // not, is good for as long as this raider's next swing usually takes and a little more.
  get swinging() {
    if (this.swingSpans) return this.swingSpans;
    const all = this.detail.blows[this.who] || [], white = all.filter(([t, , swing]) => swing && t >= 0).map(([t]) => t), waits = white.slice(1).map((t, i) => t - white[i]).filter((w) => w > 0.1).sort((a, b) => a - b);
    const wait = Math.max(2.6, Math.min(5, (waits[Math.floor(waits.length / 2)] || 0) * 1.3)), bosses = new Set(this.bosses.map((b) => b.guid));
    const over = (mine) => { const out = []; for (const [t] of mine) { const last = out.at(-1), to = Math.min(this.detail.seconds, t + wait); if (t < 0) continue; if (last && t - last[1] <= 1) last[1] = Math.max(last[1], to); else out.push([Math.max(0, t), to]); } return cross(out, this.alive); };
    const boss = over(all.filter(([, on]) => bosses.has(on)));
    return this.swingSpans = { boss, other: without(over(all.filter(([, on]) => !bosses.has(on))), boss), wait };
  }
  // The time it takes to get to another main target; the pull itself is no swap.
  get switches() {
    return union(this.focus.filter((f) => !f.brief).flatMap((f) => [...(f.joins || !f.from ? [] : [[f.from, f.from + SWITCH]]), ...(f.died === undefined ? [] : [[f.died, f.died + SWITCH]])]));
  }
  // The same where the bosses overlap and nothing else is left out of account for it.
  get swaps() { return this.swapped ??= union(WDW.swapsOf(this.detail).map((t) => [t, t + SWITCH])); }
  // Whose turn it is where they take turns or share it: { from, to, names }.
  get stages() {
    const turns = this.focus.filter((f) => f.turn), edges = [...new Set(turns.flatMap((f) => [f.from, f.to]))].sort((a, b) => a - b);
    return edges.slice(1).map((to, i) => ({ from: edges[i], to, on: turns.filter((f) => f.from <= edges[i] && f.to >= to) })).filter((s) => s.on.length && s.to > s.from).map((s) => ({ from: s.from, to: s.to, names: s.on.map((f) => f.name), units: s.on.map((f) => f.unit) }));
  }
  // When this boss is the one to be on.
  main(boss) {
    const own = this.focus.filter((f) => f.unit === boss).map((f) => [f.from, f.to]);
    return own.length ? own : without([[0, this.detail.seconds]], this.focus.map((f) => [f.from, f.to]));
  }
  get seconds() { return length(this.spans); }
  // `within`, and the time a raider stayed on the boss with a short-lived main target up:
  // presses are counted there, uptimes aren't, and time on the target itself is neither.
  paced(within) {
    if (!this.brief.length) return within;
    const own = [], other = [];
    for (const u of this.detail.units.values()) (this.bosses.includes(u) ? own : other).push(...(u.from[this.who] || []));
    const off = without(union(other), union(own)).filter(([a, b]) => b - a > 3);
    return union([...within, ...without(without(cross(this.brief, union(this.bosses.flatMap((b) => b.melee))), this.lost), off)]);
  }
  // Casters show what they are on by what they cast at: three seconds or more of nothing but
  // something else is time on adds, as melee swings are for the rest.
  get elsewhere() {
    const on = [], off = [], bosses = new Set(this.bosses.map((b) => b.guid)), join = (spans) => union(spans.map(([a, b]) => [a, b + 1.5]));
    for (const c of this.mine) if (c.t >= 0 && c.on) (bosses.has(c.on) ? on : off).push([Math.max(0, c.begun - 1), c.t + 1.5]);
    return without(join(off), join(on)).filter(([a, b]) => b - a > 3);
  }
  // Alive and in their own hands.
  get alive() { return without([[0, this.detail.seconds]], this.lost); }
  // Casting, channeling or waiting out the global cooldown, a second for those who live on energy.
  get active() {
    if (this.activeSpans) return this.activeSpans;
    const channels = this.detail.auras.filter((a) => a.by === this.who && WDW.CHANNELS.includes(this.name(a.spell))).map((a) => [a.from, a.to]);
    // Rain of Fire leaves no buff to go by, only its damage, up to the next press.
    for (const g of this.detail.ground[this.who] || []) if (WDW.CHANNELS.includes(g.spell) && g.hits && g.t >= 0) {
      const next = this.mine.find((c) => c.t > g.t + 0.1);
      channels.push([g.t, Math.max(g.t, Math.min(g.last, next ? next.begun : Infinity))]);
    }
    return this.activeSpans = cross(union([...this.mine.filter((c) => c.t >= 0).map((c) => [Math.max(0, c.begun), Math.max(c.t, c.begun + (c.energy === null ? 1.5 : 1)) + 0.1]), ...channels]), this.alive);
  }
  // When a holy priest healed on as a spirit after dying, fifteen seconds at most. Its end is a second
  // death in the log; in the last seconds of a pull their heals tell instead.
  get spirits() {
    if (this.redeemed) return this.redeemed;
    const { detail: { seconds, deaths, casts }, who } = this;
    return this.redeemed = deaths.filter((d) => d.who === who && (d.spirit || (d.t + 15.5 > seconds && this.mine.some((c) => c.t > d.t + 0.5 && /Heal|Prayer of|^Renew$/.test(this.name(c.spell)))
      && !casts.some((c) => c.t > d.t && ((c.to && c.to === who && this.name(c.spell) === 'Rebirth') || (c.who === who && /Soulstone/.test(this.name(c.spell)))))))).map((d) => [d.t, Math.min(seconds, d.t + 15)]);
  }
  deadSpans() {
    const { detail, who } = this;
    return union(detail.deaths.filter((d) => d.who === who).map(({ t }) => {
      const back = this.mine.find((c) => c.t > t + (this.spirits.some(([a]) => a === t) ? 16 : 1));
      return [t, back ? back.t : detail.seconds];
    }));
  }
  get deaths() { return this.detail.deaths.filter((d) => d.who === this.who); }
  // Presses of any of `names` (or spell ids), the ones just before the pull included.
  casts(names) { return this.mine.filter((c) => names.includes(this.name(c.spell)) || names.includes(c.spell)); }
  // When a buff or debuff of these names was on: `on` is 'self', 'boss', or a guid; `by`
  // is 'me' or 'anyone'. On 'boss' only counts while that boss is the one to be on.
  auras(names, on, by) {
    const targets = on === 'self' ? [this.who] : on === 'boss' ? this.bosses.map((b) => b.guid) : [on];
    const found = this.detail.auras.filter((a) => targets.includes(a.on) && names.includes(this.name(a.spell)) && (by !== 'me' || a.by === this.who));
    if (on !== 'boss' || this.focus.every((f) => f.brief)) return found;
    return found.flatMap((a) => cross([[a.from, a.to]], this.main(this.bosses.find((b) => b.guid === a.on))).map(([from, to]) => {
      const before = a.steps.filter(([t]) => t <= from).at(-1);
      return { ...a, from, to, steps: [...(before ? [[from, before[1]]] : []), ...a.steps.filter(([t]) => t > from && t < to)] };
    }));
  }
  // Theirs, and the same from somebody who then pressed it over theirs: a boss has one of each,
  // and the last to press it owns it from there on.
  passed(names) {
    const mine = this.auras(names, 'boss', 'me');
    return this.auras(names, 'boss', 'anyone').filter((a) => a.by === this.who || mine.some((m) => m.on === a.on && this.name(m.spell) === this.name(a.spell) && a.from >= m.from));
  }
  // Everything this raider put on a boss.
  get onBosses() { return this.detail.auras.filter((a) => a.by === this.who && this.bosses.some((b) => b.guid === a.on)); }
  up(names, on, by) { return union(this.auras(names, on, by).map((a) => [a.from, a.to])); }
  isUp(names, on, by, t) { return this.auras(names, on, by).some((a) => a.from <= t + 0.05 && a.to >= t); }
  // The part of the fight that what these are up for is a share of.
  counted(names, on, by, within = this.spans) {
    const up = this.up(names, on, by);
    if (length(within) && WDW.lasts(names, on)) within = union([...within, ...without(cross(up, this.alive), this.open)]);
    if (length(within) && this.far && WDW.farOff(names, on)) within = union([...within, ...without(without(this.afarSpans, this.open), this.elsewhere)]);
    return within;
  }
  // Share of `within` that these were up, or null when there was no such time.
  share(names, on, by, within = this.spans) {
    const time = this.counted(names, on, by, within), all = length(time);
    return all ? length(cross(this.up(names, on, by), time)) / all : null;
  }
  // When any of these was last pressed before the pull, in seconds before it.
  before(names) {
    const last = this.detail.last[this.who] || {};
    return Math.min(Infinity, ...Object.keys(last).filter((id) => names.includes(this.name(id)) || names.includes(+id)).map((id) => last[id]));
  }
  // Whether these are all talents or trinkets they didn't have in this pull (`WDW.findLacks`).
  lacks(names) { const none = (this.detail.lacks || {})[this.who]; return !!none && names.length > 0 && names.every((n) => none.has(n)); }
  // When a press began its cooldown: most at once, but some only as what they gave is used up.
  spent(c) {
    const held = WDW.HELD.includes(this.name(c.spell)) && this.detail.auras.find((a) => a.on === this.who && a.spell === c.spell && a.from <= c.t + 0.3 && a.to > c.t);
    return held ? held.to : c.t;
  }
  // How often something with a cooldown was used and could have been: { used, possible,
  // ready: spans it sat ready, idle: the same with the boss away or not }. A long one is ready with the boss away too; an attack isn't. Using it sooner than its cooldown (Preparation) is fine.
  // `shared` are others on the same cooldown, whose uses leave less room for these.
  uses(names, cooldown, resets = [], shared = null) {
    if (this.lacks(names)) return { used: 0, possible: 0, ready: [], idle: [], casts: [], all: [] };
    const { spans: within } = this, casts = this.casts(names), all = shared ? this.casts([...names, ...shared]) : casts;
    const before = this.before(shared ? [...names, ...shared] : names);
    const end = within.length ? within.at(-1)[1] : 0;
    // In time order: when it became ready again.
    const free = resets.length ? this.casts(resets).map((c) => c.t) : [];
    const ready = [];
    let at = Math.max(0, cooldown - before), possible = 0, pressed = -before;
    for (const c of [...all.filter((c) => c.t >= 0), { t: this.detail.seconds }]) {
      // What was reset before the last press did nothing for the cooldown that press began.
      const { t } = c, reset = free.find((f) => f > pressed && f < at && f < t);
      if (reset !== undefined) at = Math.max(0, reset);
      if (t > at) ready.push([at, t]);
      pressed = t;
      at = (c.spell === undefined ? t : this.spent(c)) + cooldown;
    }
    // Pressing it when it's ready and the boss is there, given a few seconds to start and
    // enough of the fight left to matter.
    const pre = all.some((c) => c.t < 0) ? 1 : 0, left = cooldown < 60 ? 10 : 20;
    for (let t = Math.max(within.length ? within[0][0] + 3 : 0, cooldown - before); ; t += cooldown) {
      const span = within.find(([, b]) => b > t);
      if (!span) break;
      t = Math.max(t, span[0]);
      if (t >= end - left) break;
      possible++;
    }
    const used = casts.length;
    return { used, possible: Math.max(used, possible + pre - (all.length - used)), ready: cross(union(ready), cooldown < 60 ? within : this.alive), idle: cross(union(ready), this.alive), casts, all };
  }
  // Seconds spent at full energy, which is energy wasted. It isn't logged, so it is worked
  // out from what each press left behind, ten a second and what else gave energy.
  get capped() {
    if (this.cappedSpans) return this.cappedSpans;
    const casts = this.mine.filter((c) => c.energy !== null && c.cap >= 100 && c.t >= 0), out = [];
    for (let i = 1; i < casts.length; i++) {
      const a = casts[i - 1], b = casts[i];
      if (b.energy < b.cap || b.t - a.t > 30) continue;
      const got = this.detail.gains.filter((g) => g.who === this.who && g.t >= a.t + 0.05 && g.t < b.t - 0.05).reduce((sum, g) => sum + g.amount, 0);
      // Pressing again a global cooldown later wastes nothing that could be helped.
      const full = a.t + Math.max(1.1, (b.cap - (a.energy - a.cost + got)) / 10);
      if (b.t > full) out.push([full, b.t]);
    }
    return this.cappedSpans = without(cross(union(out), this.spans), this.up(FREE, 'self', 'anyone'));
  }
  get damage() { return Object.values((this.detail.tally[this.who] || { damage: {} }).damage).reduce((sum, d) => sum + d[1], 0); }
  // The biggest hole in `spans` during the fight: [from, to].
  hole(spans, within = this.spans) {
    return without(within, spans).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0] || null;
  }
}
WDW.Look = Look;

// ---------------------------------------------------------------------------
// Grades
// ---------------------------------------------------------------------------

WDW.LETTERS = [[95, 'S'], [85, 'A'], [70, 'B'], [55, 'C'], [40, 'D'], [0, 'F']];
WDW.letter = (score) => WDW.LETTERS.find(([from]) => Math.round(score) >= from)[1];

// The sheets for a raider's spec: one, or two for a druid who may be a cat and a bear by turns.
WDW.sheetsFor = (className, spec) => WDW.SHEETS.filter((s) => s.className === className && s.specs.includes(spec));
// The one for a raider's own spec: a Guardian is graded as a bear, though the cat's comes first.
WDW.sheetFor = (className, spec) => { const all = WDW.sheetsFor(className, spec); return (spec === 'Guardian' && all.find((s) => s.key === 'bear')) || all[0]; };

// One pull graded: { score, letter, marks: [{ ...metric, value, points, lost }] }, or null
// for one too short to say anything about.
const SHORTEST = 45;
WDW.grade = function (sheet, detail, who, kit) {
  const grade = gradeOne(sheet, detail, who, kit), other = grade && WDW.otherForm(sheet, detail, who, kit);
  return other && other.instead ? null : grade;
};
// A druid who was both a cat and a tanking bear in one fight did two jobs by halves, and only the one done
// better counts (Jack: don't punish hybrids), unless the other took over three quarters of it. Gives
// { sheet, grade, own, instead } for the other form, or null where there was none; `instead` if only that counts.
const MOSTLY = 0.75;
WDW.otherForm = function (sheet, detail, who, kit) {
  if (sheet.key !== 'cat' && sheet.key !== 'bear') return null;
  const look = WDW.look(detail, who);
  if (!WDW.asBear(look).tanked) return null;
  const twin = WDW.SHEETS.find((s) => s.key === (sheet.key === 'cat' ? 'bear' : 'cat')), own = gradeOne(sheet, detail, who, kit), grade = gradeOne(twin, detail, who, kit);
  if (!own || !grade) return null;
  const lower = own.score < grade.score || (own.score === grade.score && sheet.key === 'cat');
  return { sheet: twin, grade, own, instead: lower && own.seconds <= (own.seconds + grade.seconds) * MOSTLY };
};
function gradeOne(sheet, detail, who, kit) {
  let best = gradeOver(sheet, detail, who, kit);
  const prompt = sheet.prompt && length(sheet.prompt(WDW.look(detail, who))) ? gradeOver({ ...sheet, within: sheet.prompt }, detail, who, kit) : null;
  if (prompt && (!best || prompt.score > best.score)) best = prompt;
  // Leaving out area damage that was worth it (sheets.js) is there to help, never to cost.
  if (!sheet.whole || !WDW.worthIt(WDW.look(detail, who)).length) return best;
  const whole = gradeOver({ ...sheet, within: sheet.whole }, detail, who, kit);
  return !best || (whole && whole.score > best.score) ? whole : best;
}
function gradeOver(sheet, detail, who, kit) {
  const look = WDW.look(detail, who), within = sheet.within ? sheet.within(look) : look.spans;
  // Not there, or only for the first moments of it.
  const seconds = length(look.paced(within));
  if (!length(within) || seconds < SHORTEST || look.mine.filter((c) => c.t >= 0).length < 3) return null;
  const marks = sheet.marks.map((mark) => {
    const got = mark.get(look, within, kit);
    if (got === null || got === undefined) return null;
    const { value, ...more } = typeof got === 'object' ? got : { value: got };
    if (value === null || Number.isNaN(value)) return null;
    const points = Math.max(0, Math.min(1, (value - mark.zero) / (mark.full - mark.zero)));
    return { ...mark, ...more, value, points };
  }).filter(Boolean);
  const weight = marks.reduce((sum, m) => sum + m.weight, 0);
  for (const m of marks) { m.of = m.weight / weight * 100; m.lost = m.of * (1 - m.points); }
  // How it was played, then a little up or down for what they came with (ready.js).
  const played = 100 - marks.reduce((sum, m) => sum + m.lost, 0), ready = WDW.readyAt(sheet, detail, who);
  const before = Math.max(0, Math.min(100, played + (ready ? ready.points : 0)));
  // And up for the big hits they took for others (mechanics.js).
  const score = Math.min(100, before + WDW.soakPoints(detail, who));
  return { score, letter: WDW.letter(score), marks, seconds, played, ready: ready ? before - played : 0, soaked: score - before };
}

// The spec a raider played in a pull, when talents were swapped during the night: `usual`, unless
// that pull's talents say otherwise. A druid in Feral talents who never clawed or mauled was
// still doing their usual job.
WDW.specIn = function (detail, who, usual) {
  const spec = (detail.spec || {})[who];
  if (!spec || spec === usual || (spec === 'Feral' && usual === 'Guardian')) return usual;
  return spec === 'Feral' && !detail.casts.some((c) => c.who === who && c.t >= 0 && (WDW.BEAR.includes(c.spell) || WDW.CAT.includes(c.spell))) ? usual : spec;
};
// Buttons that come from talents. Whoever swapped talents lacks the ones they never pressed with
// the talents of the pull: `detail.lacks`, { who: Set(name) }.
const TALENTED = ['Swiftmend', 'Wild Growth', "Nature's Swiftness", 'Insect Swarm', 'Primal Bite', 'Mana Tide Totem', 'Riptide', 'Lightning Mastery', 'Rage of the Farseer', 'Holy Shock', 'Divine Favor', 'Holy Shield',
  "Templar's Bulwark", 'Death Wish', 'Bloodthirst', 'Mortal Strike', 'Shield Slam', 'Last Stand', 'Concussion Blow', 'Cold Blood', 'Mutilate', 'Blade Flurry', 'Adrenaline Rush', 'Hemorrhage', 'Death Mark', 'Premeditation', 'Preparation', 'Ghostly Strike',
  'Bestial Wrath', 'Intimidation', 'Power Infusion', 'Inner Focus', 'Penance', 'Pain Suppression', 'Prayer of Mending', 'Mind Flay', 'Arcane Power', 'Presence of Mind', 'Combustion', 'Blast Wave', 'Ice Barrier', 'Cold Snap', 'Amplify Curse', 'Siphon Life', 'Conflagrate', 'Shadowburn'];
// Every press of these in our logs was with that item on.
const TRINKETS = { "Blackhand's Breadth": 13965, Serenity: 272439, 'Damage Sigmoid': 272437, 'Eye of the Beast': 13968, 'Analyzing Weaknesses': 272438, 'Burst of Knowledge': 11832 };
// On-use trinkets worn in this pull and not in the list already: asked of whoever wore one,
// pressed or not (Jack).
WDW.trinketsOn = function (look, list) {
  const worn = new Set((look.detail.gear[look.who] || []).map(([item]) => item));
  return WDW.COOLDOWNS.filter((c) => worn.has(TRINKETS[c.name]) && !list.some((x) => x.name === c.name));
};
WDW.findLacks = function (pulls) {
  const pressed = {}, all = pulls.map((p) => p.detail).filter(Boolean);
  for (const d of all) for (const who in d.spec) {
    const mine = pressed[who] = pressed[who] || {}, had = mine[d.spec[who]] = mine[d.spec[who]] || new Set();
    for (const c of d.casts) if (c.who === who) had.add(d.spells[c.spell]);
  }
  for (const d of all) d.lacks = Object.fromEntries(Object.keys(d.spec).filter((who) => Object.keys(pressed[who]).length > 1).map((who) => [who, new Set(TALENTED.filter((name) => !pressed[who][d.spec[who]].has(name)))]));
  // And a trinket that wasn't on: it can't be put on in a fight.
  for (const d of all) for (const who in d.gear) {
    const worn = new Set((d.gear[who] || []).map(([item]) => item)), off = worn.size > 1 ? Object.keys(TRINKETS).filter((name) => !worn.has(TRINKETS[name]) && !d.casts.some((c) => c.who === who && d.spells[c.spell] === name)) : [];
    if (off.length) d.lacks[who] = new Set([...d.lacks[who] || [], ...off]);
  }
};

// Buffs no list at the pull has, where a Warcraft Logs report shows nothing of them in the fight.
const UNLISTED_BUFFS = ['Battle Shout', 'Trueshot Aura', 'Leader of the Pack', 'Moonkin Aura'];
WDW.unsaid = (look, spells, on) => !!look.detail.gaps && on === 'self' && spells.some((s) => UNLISTED_BUFFS.includes(s)) && !look.up(spells, 'self', 'anyone').length;

// What each raider pressed at any time that night, by name: a racial or trinket nobody
// saw them use is one they may not have.
WDW.kits = function (pulls) {
  const kits = {};
  // A trinket they wore counts as theirs, even if it was never pressed all night (Jack).
  for (const { detail } of pulls) if (detail) for (const who in detail.gear) for (const name in TRINKETS) if ((detail.gear[who] || []).some(([item]) => item === TRINKETS[name])) (kits[who] = kits[who] || new Set()).add(name);
  for (const { detail } of pulls) if (detail) {
    for (const c of detail.casts) (kits[c.who] = kits[c.who] || new Set()).add(detail.spells[c.spell]);
    // A Warcraft Logs report has no presses from between fights, only what they left.
    if (detail.gaps) for (const a of detail.auras) if (a.on === a.by) (kits[a.on] = kits[a.on] || new Set()).add(detail.spells[a.spell]);
  }
  return kits;
};

// When one of these totems stood, whoever's it was. Totems reach the whole raid on Forever, not
// only the shaman's group: attack power in our logs rises for everybody nearby as one goes down.
// They leave no buff in the log, so who was within their 30 yards can't be told.
WDW.totemUp = (detail, name) => WDW.spans.union(detail.totems.filter((x) => x.name === name && x.to > 0).map((x) => [Math.max(0, x.t), Math.min(detail.seconds, x.to)]).filter(([a, b]) => b > a));
})(globalThis.WDW = globalThis.WDW || {});
