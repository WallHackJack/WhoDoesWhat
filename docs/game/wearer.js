// Whose gear the player wears: one raider's out of the raids kept in this browser, or the best there is (BiS). It makes everything the player does hit or heal harder or softer by one number.
// G.gear.people() = [{ id, name, cls, own, sets: { spec: { at, gear } } }], the visitor's characters (wdw.mine) first, then the guild's; G.gear.of(person, spec) = { f, from } (from: the spec the gear was worn in); G.gear.bis(spec) = the same for BiS.
// Nothing about a raider leaves the browser. What gear gives is in gear-stats.js, read once it is needed.
//
// The number is this gear's hits against those of the gear behind the game's own numbers (SPECS: for Subtlety one rogue's, for the others the average raider's of that spec in the logs the numbers are from):
//   (rest + p + w) x crits x hit x haste. p = attack power, spell power or healing from gear; rest = the power that buffs, talents and the body itself give, the same for everyone (measured: what the logs had minus p);
//   w = what a hit has without any of it: the weapon, or a spell's own damage in points of power. Checked against the attack and spell power that the logs write down for every raider.
// bis = the best the same sum gets out of what the ten highest raiders of each spec on Warcraft Logs wore (Jan 1 2027, two Hyjal bosses), the best piece for each place: their gear's numbers, not their names.
// Not counted: set bonuses, procs, random suffixes, health and armor.
(function (G) {
'use strict';
const SPECS = {
  Fury: { kind: 'swing', str: 2, crit: 20, two: 1, rest: 1647, p: 359.19, c: 7.13, w: 655.07, hit: 6.56, haste: 0.02, bis: 1.22 },
  Protection: { kind: 'swing', str: 2, crit: 20, rest: 1484, p: 351, c: 5.51, w: 638.1, hit: 6.52, haste: 0, bis: 1.23 },
  Subtlety: { kind: 'swing', str: 1, agi: 1, crit: 29, two: 1, rest: 1504, p: 447.8, c: 11.4, w: 692.7, hit: 8.5, haste: 0, bis: 1.13 },
  Feral: { kind: 'claw', str: 2, agi: 1, crit: 20, rest: 1762, p: 512.82, c: 12.45, w: 770, hit: 3.53, haste: 0, bis: 1.18 },
  Balance: { kind: 'spell', of: ['arc', 'nat'], part: .5, rest: 238, p: 428.68, c: 7.98, w: 400, hit: 5.89, haste: 0.89, bis: 1.1 },
  Restoration: { kind: 'heal', rest: 0, p: 485.16, c: 2.99, w: 800, hit: 0.08, haste: 0.01, bis: 1.26 },
  Arcane: { kind: 'spell', of: ['arc'], full: 1, rest: 254, p: 351.82, c: 5.34, w: 380, hit: 6.8, haste: 0, bis: 1.2 },
  Holy: { kind: 'heal', rest: 0, p: 584.95, c: 3.49, w: 1500, hit: 0, haste: 0, bis: 1.17 },
  Shadow: { kind: 'spell', of: ['shad'], rest: 278, p: 380.52, c: 3.5, w: 500, hit: 8.58, haste: 0, bis: 1.18 },
  Marksmanship: { kind: 'shot', agi: 2, crit: 53, rest: 1690, p: 625.98, c: 9.53, w: 456.18, hit: 5.59, haste: 0, bis: 1.24 },
  Affliction: { kind: 'spell', of: ['shad'], rest: 272, p: 415.99, c: 4.11, w: 150, hit: 4.79, haste: 0, bis: 1.25 },
  Retribution: { kind: 'swing', str: 2, crit: 20, rest: 1758, p: 334.44, c: 5.23, w: 787.7, hit: 5.38, haste: 0.03, bis: 1.2 },
  Enhancement: { kind: 'swing', str: 2, crit: 20, rest: 1904, p: 300.76, c: 8.8, w: 815.24, hit: 4.46, haste: 0, bis: 1.11 },
};
// What has its own damage whoever throws it. Death Mark adds up hits that were already counted.
const SAME = /Poison|Dynamite|Sapper|Grenade|Death Mark|Retribution Aura|Potion|Healthstone/;
const MAIN = 15, OFF = 16, SHOT = 17, KINGS = 1.1, CRITS = .33 /* how often everything crits anyway */, KEEP = 'wdw.game-gear', LAST = 12, VERSION = document.currentScript.src.split('?')[1] || '';
const read = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, cl = (v, a, b) => Math.min(b, Math.max(a, v));
// As WDW.displayName has it: "First-Last-Normal-US" or "Name-Realm-US"
const called = (who) => { const p = who.split('-'); return /^(Normal|PvP|Roleplay|RoleplayPvP|RP|RPPvP)$/i.test(p[2] || '') ? `${p[0]} ${p[1]}` : p[0]; };

let table = null; const stats = () => table || (table = (async () => {
  await new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'gear-stats.js?' + VERSION; e.onload = ok; e.onerror = () => { table = null; no(new Error('could not load gear-stats.js')); }; document.body.append(e); });
  const { keys, items, enchants } = G.gearStats, open = (s) => { const m = new Map(); let id = 0; for (const q of s.split(' ')) { const [, d, rest] = q.match(/^([0-9a-z]+)(.*)$/), o = {}; id += parseInt(d, 36); for (const [, k, n] of rest.matchAll(/([A-Q])(-?\d*)/g)) o[keys[k.charCodeAt(0) - 65]] = n ? +n : 1; m.set(id, o); } return m; };
  return { items: open(items), enchants: open(enchants) };
})());

// What a set of gear comes to for a spec
const sum = (S, gear, T) => {
  const t = {}, add = (o) => { for (const k in o) if (k !== 'dps') t[k] = (t[k] || 0) + o[k]; }, w = (i) => 14 * ((gear[i] && T.items.get(gear[i][0]) || {}).dps || 0) / 10, n = (k) => t[k] || 0;
  for (const [item, enchant] of gear) { add(T.items.get(item)); if (enchant) add(T.enchants.get(enchant)); }
  const body = S.kind !== 'spell' && S.kind !== 'heal', p = body ? KINGS * ((S.str || 0) * n('str') + (S.agi || 0) * n('agi')) + n(S.kind === 'shot' ? 'rap' : 'ap') + (S.kind === 'claw' ? n('fap') : 0) : S.kind === 'heal' ? n('heal') : n('sp') + S.of.reduce((s, k) => s + n(k), 0) * (S.part || 1);
  return { p, c: n('crit') / 14 + KINGS * (body ? n('agi') / S.crit : n('int') / 59), w: S.kind === 'swing' ? (S.two && w(OFF) ? .8 * w(MAIN) + .2 * w(OFF) : w(MAIN)) : S.kind === 'shot' ? w(SHOT) : S.w, hit: n('hit') / 10, haste: n('haste') / 10 };
};
const factor = (S, q) => {
  const body = S.kind !== 'spell' && S.kind !== 'heal', more = body || S.full ? 1 : .5 /* what a crit adds */, hit = S.kind === 'heal' ? 0 : cl((q.hit - S.hit) / 100 * (S.kind === 'spell' ? 1 : .8), -.08, .06);
  return cl((S.rest + q.p + q.w) / (S.rest + S.p + S.w) * (1 + more * (CRITS + (q.c - S.c) / 100)) / (1 + more * CRITS) * (1 + hit) * (1 + (q.haste - S.haste) / 100 * .8), .5, 1.6);
};

let asked = null;
G.gear = {
  has: (spec) => !!SPECS[spec], bis: (spec) => ({ f: (SPECS[spec] || { bis: 1 }).bis }),
  // Their newest gear of that spec, else the newest of another
  from: (p, spec) => (p.sets[spec] ? spec : Object.keys(p.sets).sort((a, b) => p.sets[b].at - p.sets[a].at)[0]),
  async of(p, spec) { const from = G.gear.from(p, spec), S = SPECS[spec]; return !from || !S ? null : { f: factor(S, sum(S, p.sets[from].gear, await stats())), from }; },
  // By how much a hit or heal of this name changes
  by: (how) => { const f = how && how.gear && how.gear.f || 1; return (name) => (SAME.test(name) ? 1 : f); },
  people: () => asked || (asked = (async () => {
    let mine = []; try { const l = JSON.parse(read('wdw.mine')); if (Array.isArray(l)) mine = l.filter((n) => typeof n === 'string'); } catch (_) { }
    const { guild, last, all } = await G.guildRaids(LAST), theirs = mine.flatMap((n) => all.filter((r) => (r.who || []).includes(n)).slice(0, LAST / 2)), list = [...new Set([...last, ...theirs])].sort((a, b) => b.at - a.at), ofGuild = new Set(last);
    const key = JSON.stringify([VERSION, guild, mine, list.map((r) => [r.id, r.opened])]); try { const old = JSON.parse(read(KEEP)); if (old.key === key) return old.people; } catch (_) { }
    const seen = new Map(); for (const r of list) try {
      for (const [who, cls, sets] of await G.askPacks('gear', r.id)) {
        const name = called(who), own = mine.includes(name), id = `${cls} ${who}`; if (!WDW.CLASSES[cls] || !own && !ofGuild.has(r)) continue; if (!seen.has(id)) seen.set(id, { id, name, cls, own, sets: {} });
        const p = seen.get(id); for (const spec in sets) if (!p.sets[spec]) p.sets[spec] = { at: r.at, gear: sets[spec] };
      }
    } catch (e) { console.warn(e); }
    const people = [...seen.values()].sort((a, b) => b.own - a.own || a.name.localeCompare(b.name)); try { localStorage.setItem(KEEP, JSON.stringify({ key, people })); } catch (_) { } return people;
  })().catch((e) => { asked = null; throw e; })),
};
})(globalThis.GAME = globalThis.GAME || {});
