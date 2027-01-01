// What the Replay tab plays, read out of a combat log file: where everybody stood, who hit whom,
// and what everyone cast, had on them and pressed, for each pull of a boss that has a replay.
//
// raid.js hands `WDW.replayReader` every line. What a pull needs begins a few seconds before it and
// ends a few after, so its lines are held on to until then and read in one go (`read`), and only
// what comes of that stays, on the pull, as `replay`: numbers in columns (`tight`), which take a
// tenth of the room. `WDW.wholeReplay` makes of those what the player takes: see `R.pull` in
// docs/replay/core.js. Kept apart from the raid itself (kept.js), so that opening a raid doesn't
// wait for it.
//
// This is the engine's own build/extract.py in the page's language. Change the two together.
(function (WDW) {
'use strict';

const BEFORE = 4, AFTER = 4, HELD = 6000, SHORTEST = 10;
const num = (s) => +s || 0, two = (n) => Math.round(n * 100) / 100, isBad = (s) => s !== 'nil' && s !== '0';

function split(line, start) {
  if (!line.includes('"')) return line.slice(start).trim().split(',');
  const parts = line.slice(start).trim().split('"');
  let comma = false;
  for (let i = 1; i < parts.length; i += 2) if (parts[i].includes(',')) { parts[i] = parts[i].replace(/,/g, '\0'); comma = true; }
  const out = parts.join('').split(',');
  return comma ? out.map((f) => (f.includes('\0') ? f.replace(/\0/g, ',') : f)) : out;
}

// `timeOf` tells when a line was written.
WDW.replayReader = function (timeOf) {
  let held = [], mine = null;
  function over() {
    const { pull, lines } = mine;
    mine = null;
    if (pull.end === null || pull.end - pull.at < SHORTEST) return;
    try { const got = read(lines, pull); if (got) pull.replay = tight(got); } catch (e) { console.error('No replay for this pull', e); }
  }
  return {
    line(line, start) {
      if (mine) {
        mine.lines.push([line, start]);
        // Asking each line for its time is slow, and after the pull a few seconds more or less don't matter.
        if (mine.pull.end !== null && mine.lines.length % 20 === 0 && timeOf(line) > mine.pull.end + AFTER) over();
      }
      held.push([line, start]);
      if (held.length > HELD * 2) held = held.slice(-HELD);
    },
    begin(pull) {
      if (mine) over();
      if (!WDW.hasReplay(pull.enc)) return;
      let from = held.length;
      while (from > 0 && pull.at - timeOf(held[from - 1][0]) < BEFORE) from--;
      mine = { pull, lines: held.slice(from) };
    },
    // The file ends here. A pull that goes on in the next one waits for that.
    done() { if (mine && mine.pull.end !== null) over(); },
  };

  function read(lines, pull) {
    const len = two(pull.end - pull.at), events = [];
    for (const [line, start] of lines) {
      const at = timeOf(line);
      if (at === null || /^(?:ENCOUNTER|ZONE|MAP|WORLD|COMBAT_LOG)/.test(line.slice(start, start + 12))) continue;
      const t = two(at - pull.at);
      if (t > len + AFTER) break;
      events.push([t, line.startsWith('COMBATANT', start) ? [line.slice(start)] : split(line, start)]);
    }
    return pullOf(events, len, pull);
  }
};

// The log has these by what they do; this is what is on the bottle.
const BOTTLES = { 9512: 'Thistle Tea', 17531: 'Major Mana Potion', 17530: 'Superior Mana Potion', 11903: 'Greater Mana Potion', 2023: 'Mana Potion' };
const MISSED = { ABSORB: 'Absorbed', DODGE: 'Dodge', PARRY: 'Parry', BLOCK: 'Block', IMMUNE: 'Immune', MISS: 'Miss', RESIST: 'Resist', DEFLECT: 'Deflect', EVADE: 'Evade', REFLECT: 'Reflect' };
const BEAR = new Set(['Maul', 'Swipe', 'Mangle (Bear)', 'Lacerate', 'Growl']), CAT = new Set(['Shred', 'Rake', 'Rip', 'Claw', 'Ferocious Bite']);
const MELEE = new Set(['Fury', 'Arms', 'Retribution', 'Enhancement', 'Combat', 'Assassination', 'Subtlety', 'Feral']), HEALS = new Set(['Restoration', 'Holy', 'Discipline']);
const DOTS = new Set(['Rip', 'Rake', 'Rupture', 'Garrote', 'Rend', 'Deep Wound', 'Hemorrhage', 'Corruption', 'Shadow Word: Pain', 'Moonfire', 'Insect Swarm', 'Serpent Sting', 'Flame Shock', 'Bane of Agony', 'Siphon Life', 'Devouring Plague', 'Wrack', 'Deadly Poison IV', 'Pyroblast', 'Ignite']);
const PROCS = new Set(['Missile Barrage', 'Eye of the Beast', 'Analyzing Weaknesses', 'Snowdrift']), PROC_IDS = new Set(['20424']);
const CHANNELS = new Set(['Arcane Missiles', 'Penance', 'Mind Flay', 'Drain Life', 'Drain Mana', 'Drain Soul', 'Blizzard', 'Rain of Fire', 'Hurricane', 'Volley', 'Tranquility', 'Evocation', 'Hellfire']);
const FINISHERS = new Set(['Eviscerate', 'Slice and Dice', 'Rip', 'Ferocious Bite', 'Rupture', 'Kidney Shot', 'Expose Armor', 'Envenom', 'Maim']);
const ORDER = { tank: 0, melee: 1, ranged: 2, healer: 3 };

// Rows [t, x, y, facing, health share], no closer together than `step` unless the health moved.
function track(rows, step, len) {
  const out = [];
  for (const q of [...rows].sort((a, b) => a[0] - b[0])) {
    if (q[0] > len + 3) break;
    const r = [q[0], Math.round(q[1] * 10) / 10, Math.round(q[2] * 10) / 10, two(q[3]), Math.round(q[4] / q[5] * 1000) / 1000], last = out.at(-1), same = (a, b) => a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[4] === b[4];
    if (last && r[0] - last[0] < step && r[4] === last[4]) continue;
    if (last && r[0] === last[0]) out[out.length - 1] = r;
    else if (out.length > 1 && same(last, r) && same(out.at(-2), r)) out[out.length - 1] = r;
    else out.push(r);
  }
  return out;
}

// The one friend a fight is about: Ala'ro, whom the raid has to heal. Everybody else on the raid's
// side is left out, and so are the raid's own pets and trinkets (0x100: a player's), which now
// and then pass for enemies.
const FRIEND = '-250073-';

function pullOf(ev, LEN, pull) {
  const known = {}, info = new Map(), names = {}, melee = {}, bears = {}, cats = {}, units = new Map(), tame = new Set(), tracks = new Map(), add = (all, key) => { all[key] = (all[key] || 0) + 1; };
  for (const [t, a] of ev) {
    if (a.length === 1) {
      const m = /,(\d{4}),\[((?:\(\d+,\d+,\d+\),?)*)\]/.exec(a[0]), name = m && WDW.classOf(+m[1]);
      if (!name) continue;
      const talents = [...m[2].matchAll(/\((\d+),\d+,(\d+)\)/g)].map((q) => [+q[1], +q[2]]);
      info.set(a[0].split(',')[1], { cls: name, spec: WDW.specOf(name, talents) || WDW.CLASSES[name].trees[0][1], worn: a[0].slice(a[0].lastIndexOf('[') + 1).split(']')[0].split(',') });
      continue;
    }
    if (a.length < 9) continue;
    if (a.length > 10 && BOTTLES[a[9]]) a[10] = BOTTLES[a[9]];
    if (a[0].startsWith('SPELL_AURA') && a[10]) known[a[9]] = a[10];
    if (a[0] === 'SPELL_CAST_SUCCESS') { if (BEAR.has(a[10])) add(bears, a[1]); if (CAT.has(a[10])) add(cats, a[1]); }
    for (const i of [1, 5]) {
      const g = a[i];
      if (g.startsWith('Player-')) names[g] = a[i + 1];
      else if (Number(a[i + 2]) & 0x100) tame.add(g);
      else if ((g.startsWith('Creature') || g.startsWith('Vehicle')) && (!(Number(a[i + 2]) & 0x10) || g.includes(FRIEND)) && !units.has(g)) units.set(g, { name: a[i + 1], npc: +g.split('-')[5], max: 0, first: t, last: t });
      if (units.has(g)) units.get(g).last = Math.max(units.get(g).last, t);
    }
    if (a[0] === 'SWING_DAMAGE' && units.has(a[1])) add(melee, a[5]);
    for (const i of [9, 12]) {
      if (a.length <= i + 17 || (a[i] !== a[1] && a[i] !== a[5]) || !/-.*-/.test(a[i])) continue;
      const max = num(a[i + 3]), x = num(a[i + 14]), y = num(a[i + 15]);
      if (max && (x || y)) { if (!tracks.has(a[i])) tracks.set(a[i], []); tracks.get(a[i]).push([t, x, y, num(a[i + 17]), num(a[i + 2]), max]); }
      if (units.has(a[i])) units.get(a[i]).max = Math.max(units.get(a[i]).max, max);
      break;
    }
  }
  // The raid
  const people = [], blows = [...info.keys()].reduce((sum, g) => sum + (melee[g] || 0), 0) || 1;
  for (const [g, one] of info) {
    if (!names[g] || !tracks.has(g)) continue;
    const spec = one.cls === 'Druid' && one.spec === 'Feral' && (bears[g] || 0) > (cats[g] || 0) ? 'Guardian' : one.spec;
    const role = spec === 'Protection' || spec === 'Guardian' || (melee[g] || 0) / blows > 0.25 ? 'tank' : HEALS.has(spec) ? 'healer' : MELEE.has(spec) ? 'melee' : 'ranged';
    people.push([g, { name: names[g].split('-')[0], cls: one.cls, spec, role, max: Math.trunc(Math.max(...tracks.get(g).map((q) => q[5]))), at: track(tracks.get(g), 0.2, LEN) }]);
  }
  people.sort((a, b) => ORDER[a[1].role] - ORDER[b[1].role]);
  if (!people.length) return null;
  const raid = people.map((p) => p[1]), idx = new Map(people.map(([g], i) => [g, i]));
  const dies = new Map(), dead = new Map(), by = new Map();
  for (const e of ev) { const g = e[1][1]; if (e[1].length > 9) { if (!by.has(g)) by.set(g, []); by.get(g).push(e); } }
  for (const [t, a] of ev) {
    if (!/^(?:UNIT_DIED|UNIT_DESTROYED|PARTY_KILL)$/.test(a[0])) continue;
    if (units.has(a[5])) { if (!dies.has(a[5])) dies.set(a[5], t); }
    else if (a[0] === 'UNIT_DIED' && idx.has(a[5]) && a.at(-1) === '0') { const i = idx.get(a[5]); if (!dead.has(i)) dead.set(i, []); dead.get(i).push([t, 999]); }
  }
  for (const [i, all] of dead) {
    const g = people[i][0];
    for (const d of all) {
      const up = [...(by.get(g) || []).filter(([t, a]) => t > d[0] + 1 && a[0].startsWith('SPELL_CAST')), ...ev.filter(([t, a]) => t > d[0] + 1 && a[0] === 'SPELL_RESURRECT' && a[5] === g)].map((e) => e[0]);
      if (up.length) d[1] = Math.min(...up);
    }
    raid[i].dead = all;
  }
  // The enemies: whoever has a place in the log, the boss's namesakes and the largest first.
  const words = new Set(pull.boss.toLowerCase().match(/[\p{L}\p{N}_]{4,}/gu) || []);
  const isBoss = (u) => u.max > 100000 && [...words].some((w) => u.name.toLowerCase().includes(w));
  const foes = [...units].filter(([g, u]) => tracks.has(g) && u.max > 50 && !tame.has(g)).sort(([g, u], [h, v]) => isBoss(v) - isBoss(u) || v.max - u.max || tracks.get(g)[0][0] - tracks.get(h)[0][0]);
  // The bosses in the order their fight counts them in: twins are as large as each other. One that hasn't come yet when the pull ends keeps its place.
  const order = ((WDW.REPLAYS || {})[pull.enc] || {}).units || [], found = order.map((name) => { const i = foes.findIndex(([, u]) => u.name === name); return i < 0 ? null : foes.splice(i, 1)[0]; }), friend = foes.findIndex(([g]) => g.includes(FRIEND));
  while (found.length && !found.at(-1)) found.pop();
  const late = found.map((f, i) => f || [order[i], { name: order[i], npc: 0, max: 1, first: LEN + 30, last: LEN + 30 }]);
  if (friend >= 0) foes.push(foes.splice(friend, 1)[0]);
  foes.unshift(...late);
  const uix = new Map(foes.map(([g], i) => [g, i]));
  const enemies = foes.map(([g, u]) => { const at = track(tracks.get(g) || [], 0.1, LEN); return { name: u.name, npc: u.npc, max: Math.trunc(u.max), at, from: Math.min(at.length ? at[0][0] : u.first, u.first), to: dies.has(g) ? dies.get(g) : u.last, died: dies.has(g) }; });
  for (const [i, e] of enemies.entries()) if (!e.at.length) { const near = (enemies.find((o) => o.at.length) || { at: [[0, 0, 0]] }).at[0]; e.at = [[(tracks.get(foes[i][0]) || [[LEN + 30]])[0][0], near[1], near[2], 0, 1]]; }
  const who = (g) => (idx.has(g) ? idx.get(g) : uix.has(g) ? -1 - uix.get(g) : null);
  const spells = [], places = new Map(), spell = (n) => { if (!places.has(n)) { places.set(n, spells.length); spells.push(n); } return places.get(n); };

  // Blows, heals, and what the enemies cast
  const hits = [], heals = [], hurt = [], casts = [], summons = [], chase = [], spared = [], eyes = new Map(), pets = new Map();
  for (const [, a] of ev) {
    if (a[0] === 'SPELL_SUMMON' && idx.has(a[1])) pets.set(a[5], a[1]);
    for (const i of [9, 12]) if (a.length > i + 1 && idx.has(a[i + 1]) && (a[i].startsWith('Pet-') || a[i].startsWith('Creature'))) pets.set(a[i], a[i + 1]);
  }
  const ownerOf = (g) => idx.get(g) ?? idx.get(pets.get(g));
  for (const [t, a] of ev) {
    const e = a[0];
    if (t < -3 || t > LEN + 0.4 || a.length < 9) continue;
    const swing = e.startsWith('SWING'), name = swing ? 'Melee' : a[10] || '', s = a[1], d = a[5];
    if (e === 'SPELL_DAMAGE' || e === 'SPELL_PERIODIC_DAMAGE' || e === 'RANGE_DAMAGE' || e === 'SWING_DAMAGE' || e === 'DAMAGE_SHIELD') {
      const o = swing ? 28 : 31, amount = Math.trunc(num(a[o])), from = ownerOf(s);
      if (from !== undefined && uix.has(d)) {
        const school = swing ? 1 : Number(a[11]) || 0;
        hits.push([t, from, amount - Math.max(0, Math.trunc(num(a[o + 2]))), [64, 32, 16, 8, 4, 2, 1].find((k) => school & k) || 1, (swing ? 0 : e === 'SPELL_PERIODIC_DAMAGE' || e === 'DAMAGE_SHIELD' ? 2 : 1) + (idx.has(s) ? 0 : 4), isBad(a[o + 7]) ? 1 : 0, spell(name), uix.get(d)]);
      }
      // Raiders hurt each other only while one of them is mind controlled.
      if (idx.has(d) && s !== d) hurt.push([t, idx.get(d), amount, spell(name), 0, uix.get(s) ?? -1]);
    } else if (e === 'ENVIRONMENTAL_DAMAGE' && idx.has(d)) {
      hurt.push([t, idx.get(d), Math.trunc(num(a[29])), spell(a[28]), 0, -1]);
    } else if (e === 'SPELL_INSTAKILL' && idx.has(d)) {
      hurt.push([t, idx.get(d), 0, spell(name), 'Killed', uix.get(s) ?? -1]);
    } else if ((e === 'SWING_MISSED' || e === 'SPELL_MISSED' || e === 'RANGE_MISSED') && idx.has(d) && uix.has(s)) {
      const how = a[swing ? 9 : 12];
      hurt.push([t, idx.get(d), 0, spell(name), MISSED[how] || how, uix.get(s)]);
    } else if (e === 'SPELL_ABSORBED') {
      // What a shield took counts as healing by whoever put it up. A swing has no spell of its own here, so count from the end, as fights.js does.
      const n = a.length, from = ownerOf(a[n - 10]), did = Math.trunc(num(a[n - 3]));
      if (from !== undefined && did > 0) spared.push([t, from, did, spell(a[n - 5])]);
    } else if ((e === 'SPELL_HEAL' || e === 'SPELL_PERIODIC_HEAL') && !idx.has(d)) {
      // Healing on a friend who isn't in the raid (Ala'ro) or on a pet: nobody the player draws a heal on, so only for the meter.
      const from = ownerOf(s), did = Math.trunc(num(a[31])) - Math.trunc(num(a[33]));
      if (from !== undefined && did > 0) spared.push([t, from, did, spell(name)]);
    } else if ((e === 'SPELL_HEAL' || e === 'SPELL_PERIODIC_HEAL') && idx.has(d)) {
      const from = ownerOf(s), did = Math.trunc(num(a[31])) - Math.trunc(num(a[33]));
      if (from === undefined) continue;
      if (did > 0) heals.push([t, from, idx.get(d), did, spell(name), ...(isBad(a[35]) ? [1] : [])]);
    }
    // Whom a unit's beam goes after (Sonya's statues): it casts at an unseen marker, which then fixates on a raider in nobody's name.
    if (e === 'SPELL_CAST_SUCCESS' && uix.has(s) && name === '[DNT] Line of Sight tracker') eyes.set(d, uix.get(s));
    if (e === 'SPELL_CAST_SUCCESS' && idx.has(d) && !uix.has(s) && eyes.has(a[12])) chase.push([t, eyes.get(a[12]), idx.get(d)]);
    if (uix.has(s) && (e === 'SPELL_CAST_START' || e === 'SPELL_CAST_SUCCESS') && !name.includes('[DNT]')) casts.push([t, e.endsWith('START') ? 'start' : 'done', name, uix.get(s), who(d)]);
    if (uix.has(s) && e === 'SPELL_SUMMON' && uix.has(d)) summons.push([t, 'summon', name, uix.get(s), -1 - uix.get(d)]);
  }

  // Buffs and debuffs. A raider's on an enemy has an eighth value, the times it was put up again.
  const biggest = Math.max(0, ...enemies.map((e) => e.max)), main = enemies.map((u, i) => (u.max >= biggest * 0.12 || i === 0 ? i : -1)).filter((i) => i >= 0), isMain = new Set(main);
  const on = new Map(), again = new Map();
  let auras = [];
  // The log may name what was on at the pull only later: `wholeReplay` looks it up then.
  const nameOf = (id) => known[id] || '#' + id;
  for (const [g, i] of idx) {
    const worn = info.get(g).worn;
    for (let k = 0; k + 2 < worn.length; k += 3) { const name = nameOf(worn[k + 1]); on.set(`${i}|${name}|${worn[k]}`, { who: i, name, by: worn[k], from: -99, bad: 0, steps: [] }); }
  }
  const codeOf = (g) => who(g) ?? 99;
  for (const [t, a] of ev) {
    if (!a[0].startsWith('SPELL_AURA_') || a.length < 13) continue;
    const w = who(a[5]);
    if (w === null || (w < 0 && !isMain.has(-1 - w) && !uix.has(a[1]) && !(idx.has(a[1]) && DOTS.has(a[10])))) continue;
    const key = `${w}|${a[10]}|${a[1]}`, kind = a[0].slice(11), bad = a[12] === 'DEBUFF' ? 1 : 0, n = /^\d+$/.test(a[13] || '') ? +a[13] : 0;
    if (kind.startsWith('BROKEN')) continue;
    let one = on.get(key);
    if (kind === 'REMOVED') {
      on.delete(key);
      const more = again.get(key);
      again.delete(key);
      if (t > -3.5) auras.push([w, a[10], one ? one.from : -99, t, (one && one.bad) || bad, codeOf(a[1]), one ? one.steps : [], ...(more ? [more] : [])]);
      continue;
    }
    if (!one) on.set(key, one = { who: w, name: a[10], by: a[1], from: kind === 'APPLIED' ? t : -99, bad, steps: [] });
    one.bad = bad;
    if (n) one.steps.push([t, n]);
    if ((kind === 'REFRESH' || kind === 'APPLIED_DOSE') && w < 0 && idx.has(a[1])) { if (!again.has(key)) again.set(key, []); again.get(key).push(t); }
  }
  for (const [key, q] of on) auras.push([q.who, q.name, q.from, 999, q.bad, codeOf(q.by), q.steps, ...(again.has(key) ? [again.get(key)] : [])]);
  auras = auras.filter((q) => q[2] < LEN + 0.2);

  // What everyone pressed: [who, from, to, name, how it went, amount, the raider it was for]
  const press = [];
  for (const g of [...people.map((p) => p[0]), ...main.map((i) => foes[i][0])]) {
    const w = who(g), mine = (by.get(g) || []).filter(([, a]) => a.length > 10 && a[0].startsWith('SPELL')), out = [];
    // The first of theirs from `t` on.
    const since = (t) => { let lo = 0, hi = mine.length; while (lo < hi) { const m = (lo + hi) >> 1; if (mine[m][0] < t) lo = m + 1; else hi = m; } return lo; };
    const ends = (t, wait, name, self) => { for (let i = since(t + wait); i < mine.length; i++) { const [q, b] = mine[i]; if (q > t + wait && b[0] === 'SPELL_AURA_REMOVED' && b[10] === name && (!self || b[5] === g)) return q; } return t; };
    let start = null;
    for (const [t, a] of mine) {
      const n = a[10];
      if (!a[0].startsWith('SPELL_CAST_S') || PROCS.has(n) || PROC_IDS.has(a[9]) || n.includes('[DNT]') || t < -3 || t >= LEN) continue;
      if (a[0].endsWith('START')) {
        if (start) out.push([start[0], Math.min(t, start[0] + 1.5), start[1], 4]);
        start = [t, n];
        continue;
      }
      if (start && start[1] === n && t - start[0] < 10.5) { out.push([start[0], t, n, 0]); start = null; continue; }
      const last = out.at(-1);
      if (CHANNELS.has(n) && w >= 0) {
        if (n === 'Arcane Missiles' || n === 'Penance') { if (last && last[2] === n && t - last[1] < 1.2) last[1] = t; else out.push([t, t, n, 0]); continue; }
        const e = ends(t, 0.05, n);
        out.push([t, e - t < 12 ? e : t, n, 0]);
        continue;
      }
      if (last && last[2] === n && t - last[1] < 0.5) continue;
      let e = t;
      // A boss's own channel: his own buff, or a ticking spell by the same name.
      if (w < 0) { e = ends(t, 0.4, n, true); if (e - t >= 20) e = t; }
      out.push([t, e, n, 0]);
    }
    if (start) out.push([start[0], Math.min(LEN, start[0] + 1.5), start[1], 4]);
    const inOrder = (a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0) || a[3] - b[3];
    out.sort(inOrder);
    for (const q of out) {
      const [s, e, n, k] = q;
      if (k === 4 || w < 0) { q.push(0); continue; }
      const channel = CHANNELS.has(n);
      let got = [], amount = 0;
      for (let i = since(s - 0.1); i < mine.length; i++) {
        const [t, a] = mine[i], f = a[0];
        if (t > e + 2.4) break;
        if (!(e - 0.02 <= t || channel) || !a[10].startsWith(n)) continue;
        if (f === 'SPELL_DAMAGE' || f === 'SPELL_HEAL' || f === 'RANGE_DAMAGE' || (channel && (f === 'SPELL_PERIODIC_DAMAGE' || f === 'SPELL_PERIODIC_HEAL'))) got.push([t, Math.trunc(num(a[31])), isBad(f.includes('DAMAGE') ? a[38] : a[35])]);
        else if (f === 'SPELL_MISSED' || f === 'RANGE_MISSED') got.push([t, 0, null]);
      }
      if (got.length) {
        if (!channel) got = got.filter((h) => h[0] - got[0][0] < 0.06);
        q[3] = got.every((h) => h[2] === null) ? 3 : got.some((h) => h[2]) ? 2 : 1;
        amount = got.reduce((sum, h) => sum + h[1], 0);
      }
      q.push(amount);
    }
    for (const q of out) if (w >= 0 && q[3] !== 4) for (let i = since(q[0] - 0.1); i < mine.length && mine[i][0] <= q[1] + 0.05; i++) {
      const b = mine[i][1];
      if (b[10] === q[2] && idx.has(b[5]) && ((b[0] === 'SPELL_CAST_SUCCESS' && b[5] !== g) || b[0] === 'SPELL_HEAL')) { q.push(idx.get(b[5])); break; }
    }
    // A boss's channel that shows only by its ticks: on most of the raid right after the cast, and
    // gone within eight seconds. Marked by a 1.
    if (w < 0) {
      for (const q of [...out]) {
        if (q[3] === 4) continue;
        let end = q[1];
        const all = new Set();
        for (let i = since(q[1] - 0.05); i < mine.length && mine[i][0] < q[1] + 30; i++) {
          const [z, b] = mine[i];
          if (b[0] !== 'SPELL_PERIODIC_DAMAGE' || b[10] !== q[2] || !idx.has(b[5])) continue;
          if (z - end > 1.6) break;
          end = z;
          all.add(b[5]);
        }
        if (all.size >= raid.length * 0.6 && end - q[1] > 1.5 && end - q[1] < 8) out.push([q[1], Math.min(end, LEN), q[2], 0, 0, 1]);
      }
      out.sort((a, b) => a[0] - b[0]);
    }
    for (const q of out) press.push([w, ...q]);
  }

  // Energy, rage or mana, and combo points
  const power = raid.map((r) => ({ k: r.cls === 'Warrior' || r.spec === 'Guardian' ? 1 : r.cls === 'Rogue' || r.spec === 'Feral' ? 3 : 0, at: [], max: [], cp: [[-3, 0]] }));
  for (const [t, a] of ev) {
    if (a.length < 11 || t < -3 || t > LEN + 0.5) continue;
    const i = [9, 12].find((k) => a.length > k + 15 && idx.has(a[k]) && (a[k] === a[1] || a[k] === a[5]));
    if (!i) continue;
    const who = idx.get(a[i]), [k, v0, m0, c0] = a.slice(i + 10, i + 14).map((x) => x.split('|')[0]), d = k === '1' ? 10 : 1; let w = power[who];
    if (k === '1' && w.k !== 1 && raid[who].cls === 'Druid') (w.rage = w.rage || { at: [], max: [[-3, num(m0) / 10]] }).at.push([t, num(v0) / 10]);
    // A druid has a power for each form: the ones that aren't their spec's own (rage is kept above).
    if (k !== String(w.k) && (raid[who].cls !== 'Druid' || (k !== '0' && k !== '3'))) continue;
    if (k !== String(w.k)) { w.more = w.more || []; w = w.more.find((q) => q.k === +k) || (w.more.push({ k: +k, at: [], max: [] }), w.more.at(-1)); }
    const v = num(v0) / d, m = num(m0) / d, c = num(c0) / d;
    if (!w.max.length || w.max.at(-1)[1] !== m) w.max.push([t, m]);
    if (a[0].includes('ENERGIZE') && a.at(-2) === k && num(a.at(-4)) >= 5 && w.at.length && k !== '1') w.at.push([t, Math.max(0, v - num(a.at(-4)))]);
    w.at.push([t, v]);
    if (a[0] === 'SPELL_CAST_SUCCESS' && c) w.at.push([t, Math.max(0, v - c)]);
  }
  // The log gives the net change in points, so on a new enemy the count starts over; `lost` went to waste.
  const L = ev.filter(([, a]) => a.length > 13 && idx.has(a[1]) && (a[0] === 'SPELL_ENERGIZE' || a[0] === 'SPELL_CAST_SUCCESS' || a[0] === 'SPELL_MISSED'));
  const cast = new Set(L.filter(([, a]) => a[0] === 'SPELL_CAST_SUCCESS').map(([, a]) => a[10])), gives = new Set(L.filter(([, a]) => a[0] === 'SPELL_ENERGIZE' && a.at(-2) === '4' && cast.has(a[10])).map(([, a]) => a[10]));
  const missKey = (t, a) => `${a[1]}|${a[10]}|${t.toFixed(1)}`, missed = new Set(L.filter(([, a]) => a[0] === 'SPELL_MISSED').map(([t, a]) => missKey(t, a))), target = {}, last = {};
  for (const [i, [t, a]] of L.entries()) {
    const g = a[1], w = power[idx.get(g)], { cp } = w, n = cp.at(-1)[1];
    const swap = (d) => { if (n > 0) (w.lost = w.lost || []).push([t, n]); cp.push([t, a[10] === 'Mutilate' ? 2 : 1]); target[g] = d; };
    const isCast = ([, b]) => b[0] === 'SPELL_CAST_SUCCESS' && b[1] === g && b[10] === a[10];
    if (t > LEN + 0.5) break;
    if (a[0] === 'SPELL_ENERGIZE' && a.at(-2) === '4') {
      if (gives.has(a[10])) {
        const c = L.slice(i, i + 40).find((e) => e[0] - t < 0.15 && isCast(e)) || L.slice(Math.max(0, i - 60), i).findLast((e) => t - e[0] < 0.6 && isCast(e)), d = c ? c[1][5] : target[g];
        last[g] = t;
        if (d !== target[g] && target[g]) { swap(d); continue; }
        target[g] = d;
      }
      cp.push([t, Math.max(0, Math.min(5, n + Math.round(num(a.at(-4)))))]);
    }
    if (a[0] !== 'SPELL_CAST_SUCCESS') continue;
    if (gives.has(a[10]) && target[g] && a[5] !== target[g] && uix.has(a[5]) && Math.abs((last[g] ?? -9) - t) > 0.15 && !missed.has(missKey(t, a)) && !L.slice(i, i + 30).some(([q, b]) => q - t < 0.6 && b[0] === 'SPELL_ENERGIZE' && b[1] === g && b[10] === a[10])) swap(a[5]);
    if (FINISHERS.has(a[10])) { if ((a[22] || '').includes('|')) cp.push([t, Math.trunc(num(a[23].split('|')[1]))]); cp.push([t, 0]); }
  }
  for (const w of power) {
    const out = [];
    for (const [t, v] of w.at) {
      const x = [t, Math.round(v)];
      if (out.length > 1 && out.at(-1)[1] === x[1] && out.at(-2)[1] === x[1]) out[out.length - 1] = x; else out.push(x);
    }
    w.at = out;
    if (w.cp.length < 2) delete w.cp;
  }
  for (const [i, e] of enemies.entries()) e.idle = !hits.some((h) => h[7] === i) && !hurt.some((h) => h[5] === i);
  return { name: pull.boss, kill: false, len: LEN, units: enemies, raid, spells, hits, heals, hurt, casts, summons, ...(chase.length && { chase }), spared, auras, press, power };
}
WDW.replayParts = { pullOf, split };

// ---------------------------------------------------------------------------
// Small enough to keep
// ---------------------------------------------------------------------------

// A pull as columns of whole numbers. A column of times holds how long after the one before each is.
const TICKS = 50, COARSE = 20;
const away = (all, by) => { let last = 0; return all.map((v) => { const now = Math.round(v * by), step = now - last; last = now; return step; }); };
const back = (all, by) => { let sum = 0; return all.map((v) => (sum += v) / by); };
const column = (rows, i) => rows.map((r) => r[i]);

// The rows of a path that a straight line between the others wouldn't show: off by more than `far`
// yards, or facing another way.
function thin(rows, far, turn = 0.35) {
  if (rows.length < 3) return rows;
  const keep = [0];
  const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let i = 0; i < rows.length - 1;) {
    let j = i + 1;
    grow: for (let k = i + 2; k < rows.length && k - i < 120; k++) {
      const a = rows[i], b = rows[k], span = b[0] - a[0] || 1;
      const swing = Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3]));
      for (let m = i + 1; m < k; m++) {
        const r = rows[m], s = (r[0] - a[0]) / span;
        if (Math.hypot(r[1] - a[1] - (b[1] - a[1]) * s, r[2] - a[2] - (b[2] - a[2]) * s) > far || angle(r[3], a[3] + swing * s) > turn) break grow;
      }
      j = k;
    }
    keep.push(j);
    i = j;
  }
  return keep.map((i) => rows[i]);
}
// A path and a health line, each with its own times.
function pathOf(rows, far, fine) {
  const path = thin(rows, far), health = [];
  for (const r of rows) { const h = Math.round(r[4] * fine); if (!health.length || health.at(-1)[1] !== h) health.push([r[0], h]); }
  return [away(column(path, 0), COARSE), away(column(path, 1), 5), away(column(path, 2), 5), away(path.map((r) => r[3] / Math.PI * 16), 1), away(column(health, 0), COARSE), away(column(health, 1), 1)];
}
function rowsOf([t, x, y, f, ht, h], fine) {
  const T = back(t, COARSE), X = back(x, 5), Y = back(y, 5), F = back(f, 16 / Math.PI), HT = back(ht, COARSE), H = back(h, fine), out = [];
  const times = [...new Set([...T, ...HT])].sort((a, b) => a - b);
  let i = 0, k = 0;
  for (const at of times) {
    while (i < T.length - 1 && T[i + 1] <= at) i++;
    while (k < HT.length - 1 && HT[k + 1] <= at) k++;
    const j = Math.min(i + 1, T.length - 1), s = T[j] > T[i] ? Math.max(0, (at - T[i]) / (T[j] - T[i])) : 0;
    out.push([at, X[i] + (X[j] - X[i]) * s, Y[i] + (Y[j] - Y[i]) * s, at < T[j] ? F[i] : F[j], H[k]]);
  }
  return out;
}
// Power moves by itself between two presses, so only what a line between the others is off by counts.
function levels(rows, slack) {
  const out = [];
  for (const [i, r] of rows.entries()) {
    const a = out.at(-1), b = rows[i + 1];
    if (a && b && b[0] > a[0] && r[0] > a[0] && b[0] > r[0] && Math.abs(r[1] - a[1] - (b[1] - a[1]) * (r[0] - a[0]) / (b[0] - a[0])) <= slack) continue;
    out.push(r);
  }
  return [away(column(out, 0), COARSE), away(column(out, 1), 1)];
}
const unlevel = ([t, v]) => { const T = back(t, COARSE), V = back(v, 1); return T.map((at, i) => [at, V[i]]); };

function tight(D) {
  const names = [], at = new Map(), nameOf = (n) => { if (!at.has(n)) { at.set(n, names.length); names.push(n); } return at.get(n); };
  // What a blow is: its spell, school and kind go together.
  const kinds = [], kindAt = new Map(), kindOf = (h) => { const key = `${h[6]}|${h[3]}|${h[4]}`; if (!kindAt.has(key)) { kindAt.set(key, kinds.length); kinds.push([nameOf(D.spells[h[6]]), h[3], h[4]]); } return kindAt.get(key); };
  const spans = (rows, i, j) => [away(column(rows, i), TICKS), rows.map((r) => Math.round((r[j] - r[i]) * TICKS))], ways = ['start', 'done'];
  const auras = [...D.auras].sort((a, b) => a[2] - b[2]);
  const out = { v: 1, len: D.len,
    raid: D.raid.map((r) => [r.name, r.cls, r.spec, r.role, r.max, ...(r.dead ? [r.dead] : [])]), paths: D.raid.map((r) => pathOf(r.at, 0.4, 100)),
    units: D.units.map((u) => [u.name, u.npc, u.max, u.from, u.to, +u.died, +u.idle]), ways: D.units.map((u) => pathOf(u.at, u.idle ? 2 : 0.25, 1000)),
    kinds, hits: D.raid.map((_, i) => { const mine = D.hits.filter((h) => h[1] === i); return [away(column(mine, 0), COARSE), mine.map(kindOf), mine.map((h) => h[2] * 2 + h[5]), column(mine, 7)]; }),
    heals: D.raid.map((_, i) => { const mine = D.heals.filter((h) => h[1] === i); return [away(column(mine, 0), COARSE), mine.map((h) => nameOf(D.spells[h[4]])), mine.map((h) => h[3] * 2 + (h[5] ? 1 : 0)), column(mine, 2)]; }),
    hurt: [away(column(D.hurt, 0), TICKS), column(D.hurt, 1), column(D.hurt, 2), D.hurt.map((h) => nameOf(D.spells[h[3]])), D.hurt.map((h) => (h[4] ? nameOf(h[4]) + 1 : 0)), column(D.hurt, 5)],
    casts: [away(column(D.casts, 0), TICKS), D.casts.map((c) => ways.indexOf(c[1])), D.casts.map((c) => nameOf(c[2])), column(D.casts, 3), D.casts.map((c) => (c[4] === null ? 99 : c[4]))],
    summons: D.summons.map((s) => [s[0], nameOf(s[2]), s[3], s[4]]), ...(D.chase && { chase: D.chase }),
    ...(D.spared && { spared: [away(column(D.spared, 0), COARSE), column(D.spared, 1), column(D.spared, 2), D.spared.map((h) => nameOf(D.spells[h[3]]))] }),
    auras: [column(auras, 0), auras.map((a) => nameOf(a[1])), ...spans(auras, 2, 3), column(auras, 4), column(auras, 5)],
    steps: auras.flatMap((a, i) => (a[6].length > 0 ? [[i, away(column(a[6], 0), COARSE), column(a[6], 1)]] : [])), again: auras.flatMap((a, i) => (a[7] ? [[i, away(a[7], COARSE)]] : [])),
    power: D.power.map((w) => { const kept = (q) => [q.k, q.max, levels(q.at, Math.max(1, ...column(q.max, 1)) * (q.k === 0 ? 0.02 : 0.03))]; return [...kept(w), ...(w.cp || w.rage || w.lost || w.more ? [w.cp ? unzip(w.cp) : 0, w.rage ? [w.rage.max, levels(w.rage.at, 3)] : 0, w.lost || 0] : []), ...(w.more ? [w.more.map(kept)] : [])]; }) };
  const pressers = [...new Set(column(D.press, 0))];
  out.press = pressers.map((w) => { const mine = D.press.filter((p) => p[0] === w); return [w, ...spans(mine, 1, 2), mine.map((p) => nameOf(p[3])), column(mine, 4), column(mine, 5), mine.map((p) => (p[6] === undefined ? 99 : p[6]))]; });
  out.names = names;
  return out;
}
// Energy from presses alone: what was left after each one, then up ten a second to what the next one had.
function energyOf(presses, len) {
  const at = [], max = [];
  for (const [i, p] of presses.entries()) {
    const left = Math.max(0, p.energy - (p.cost || 0)), next = presses[i + 1], full = p.t + ((next ? next.energy : p.cap) - left) / 10;
    if (p.t < -3 || p.t > len) continue;
    if (!max.length || max.at(-1)[1] !== p.cap) max.push([p.t, p.cap]);
    at.push([p.t, p.energy], [p.t, left]);
    if (full > p.t && full < (next ? next.t : len)) at.push([full, next ? next.energy : p.cap]);
  }
  return at.length ? { k: 3, max, at } : null;
}
const unzip = (rows) => [away(column(rows, 0), COARSE), column(rows, 1)];

// Back to what the player takes. `about` is what the raid knows of it, { name, kill },
// and `spells` the abilities its log named, by number. `casts` are the presses of the pull's `detail`.
WDW.wholeReplay = function (c, about, spells = {}, pressed = []) {
  const N = c.names.map((n) => (n[0] === '#' ? spells[n.slice(1)] || n : n)), S = [], places = new Map(), spell = (n) => { if (!places.has(n)) { places.set(n, S.length); S.push(N[n]); } return places.get(n); }, inTime = (a, b) => a[0] - b[0];
  const raid = c.raid.map(([name, cls, spec, role, max, dead], i) => ({ name, cls, spec, role, max, at: rowsOf(c.paths[i], 100), ...(dead && { dead }), color: WDW.CLASSES[cls].color, icon: WDW.specIcon(cls, spec),
    body: { Druid: { Feral: 'cat', Guardian: 'bear', Balance: 'owl' }[spec], Warrior: 'plate', Paladin: 'plate', Hunter: 'mail', Shaman: 'mail', Rogue: 'leather' }[cls] || 'robe' }));
  const units = c.units.map(([name, npc, max, from, to, died, idle], i) => ({ name, npc, max, from, to, died: !!died, idle: !!idle, at: rowsOf(c.ways[i], 1000) }));
  const hits = c.hits.flatMap(([t, k, n, u], i) => { const T = back(t, COARSE); return T.map((at, j) => { const [name, school, kind] = c.kinds[k[j]]; return [at, i, n[j] >> 1, school, kind, n[j] & 1, spell(name), u[j]]; }); }).sort(inTime);
  const heals = c.heals.flatMap(([t, k, n, on], i) => { const T = back(t, COARSE); return T.map((at, j) => [at, i, on[j], n[j] >> 1, spell(k[j]), ...(n[j] & 1 ? [1] : [])]); }).sort(inTime);
  const hurt = back(c.hurt[0], TICKS).map((at, j) => [at, c.hurt[1][j], c.hurt[2][j], spell(c.hurt[3][j]), c.hurt[4][j] ? N[c.hurt[4][j] - 1] : 0, c.hurt[5][j]]);
  const spared = c.spared && back(c.spared[0], COARSE).map((at, j) => [at, c.spared[1][j], c.spared[2][j], spell(c.spared[3][j])]); // raids read before the meter don't have it
  const casts = back(c.casts[0], TICKS).map((at, j) => [at, c.casts[1][j] ? 'done' : 'start', N[c.casts[2][j]], c.casts[3][j], c.casts[4][j] === 99 ? null : c.casts[4][j]]);
  const from = back(c.auras[2], TICKS), auras = from.map((at, j) => [c.auras[0][j], N[c.auras[1][j]], at, Math.round((at + c.auras[3][j] / TICKS) * 100) / 100, c.auras[4][j], c.auras[5][j], []]);
  for (const [i, t, n] of c.steps) auras[i][6] = back(t, COARSE).map((at, j) => [at, n[j]]);
  for (const [i, t] of c.again) auras[i][7] = back(t, COARSE);
  const press = c.press.flatMap(([w, t, d, n, how, amount, on]) => back(t, TICKS).map((at, j) => [w, at, at + d[j] / TICKS, N[n[j]], how[j], amount[j], ...(on[j] === 99 ? [] : [on[j]])]));
  const power = c.power.map(([k, max, at, cp, rage, lost, more]) => ({ k, max, at: unlevel(at), ...(more && { more: more.map(([k, max, at]) => ({ k, max, at: unlevel(at) })) }), ...(cp && { cp: back(cp[0], COARSE).map((q, j) => [q, cp[1][j]]) }), ...(rage && { rage: { max: rage[0], at: unlevel(rage[1]) } }), ...(lost && { lost }) }));
  // Raids read before a druid's other powers were kept have no energy for a cat who counts as a bear: their presses tell it.
  for (const [i, w] of power.entries()) if (raid[i].cls === 'Druid' && w.k !== 3 && !(w.more || []).some((q) => q.k === 3)) {
    const cat = energyOf(pressed.filter((p) => p.who.split('-')[0] === raid[i].name && p.energy !== null && p.energy !== undefined), c.len);
    if (cat) w.more = [...(w.more || []), cat];
  }
  return { ...about, len: c.len, raid, units, spells: S, hits, heals, hurt, casts, summons: c.summons.map(([t, n, u, on]) => [t, 'summon', N[n], u, on]), ...(c.chase && { chase: c.chase }), ...(spared && { spared }), auras: auras.filter((a) => a[1][0] !== '#'), press, power };
};
WDW.replayParts.tight = tight;
})(globalThis.WDW = globalThis.WDW || {});
