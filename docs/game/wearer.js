// How hard the player hits or heals: one number that everything they do is multiplied by. Four choices (G.gear.choose):
//   bis = the best there is. top = geared like the best tenth of the guild, guild = like its average: how much better than the average raider of their own spec each guildmate's gear is, so it goes for every spec, also one that nobody in the guild plays.
//   log = as the raider of the same spec did in the chosen log: a careful player does about the damage a second that they did while alive (SCRIPT, what a careful script does in this game on that boss). Healers, whose healing goes by what there is to heal, get that raider's gear instead.
// G.gear.people() = [{ id, name, cls, own, sets: { spec: { at, gear } } }] out of the raids kept in this browser. Nothing about a raider leaves it. What gear gives is in gear-stats.js, read once it is needed.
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
  Guardian: { kind: 'claw', str: 2, crit: 20, rest: 1276, p: 284, c: 5.9, w: 770, hit: 2.5, haste: 0, bis: 1.2 }, // one raider's gear; bis is a guess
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
// What a careful script, which keeps to the guides, does a second with each spec on each boss of this game with f = 1 (Jan 2 2027), by encounter, in the order of PLAYED; half of each number is how the spec and the boss come out as a whole.
// Tanks: 1.35 times the middle raider's (level.js), about what the others come to. Never less than 1.1 times: on some bosses with adds or shields the script is worse than a player.
const PLAYED = 'Shadow Balance Subtlety Feral Fury Arcane Enhancement Marksmanship Retribution Affliction'.split(' '), SCRIPT = {
  1084: [680, 646, 582, 547, 520, 712, 622, 608, 572, 646],
  3337: [830, 816, 921, 814, 778, 871, 991, 741, 929, 802],
  3338: [770, 803, 965, 841, 743, 794, 939, 689, 875, 728],
  3339: [723, 714, 880, 743, 733, 746, 909, 653, 771, 639],
  3340: [628, 619, 747, 662, 657, 611, 710, 510, 741, 592],
  3341: [783, 755, 968, 802, 728, 830, 862, 685, 787, 743],
  3342: [462, 417, 495, 521, 473, 549, 471, 445, 514, 444],
  3343: [739, 791, 914, 805, 694, 748, 794, 670, 852, 686],
  3344: [870, 806, 973, 849, 844, 939, 905, 752, 891, 789],
  3345: [768, 773, 906, 787, 762, 770, 919, 693, 904, 698],
  3346: [778, 714, 798, 698, 724, 797, 766, 673, 802, 712],
  3347: [619, 694, 758, 641, 604, 686, 789, 627, 702, 629],
  3348: [821, 798, 1019, 865, 750, 833, 972, 671, 940, 768],
  3349: [722, 709, 959, 829, 758, 712, 915, 623, 864, 661],
  3483: [1096, 1123, 1355, 1227, 1170, 1152, 1317, 874, 1126, 995],
  3484: [814, 734, 923, 806, 766, 815, 957, 709, 851, 758],
  3485: [689, 666, 743, 665, 598, 570, 720, 520, 733, 633],
  3486: [714, 610, 793, 762, 764, 554, 1013, 528, 909, 568],
  3487: [777, 778, 882, 802, 817, 761, 889, 606, 888, 729],
  3488: [744, 717, 843, 790, 739, 632, 922, 637, 839, 683],
  3489: [708, 691, 678, 604, 596, 723, 784, 622, 677, 653],
  3490: [494, 476, 567, 508, 487, 492, 554, 424, 523, 467],
  3491: [815, 797, 929, 821, 779, 831, 880, 710, 861, 773],
};
const script = (S, enc) => { const mid = G.expects(S.cls, S.spec, S.role, enc); return Math.max((SCRIPT[enc] || [])[PLAYED.indexOf(S.spec)] || 1.35 * mid, 1.1 * mid); };
// What has its own damage whoever throws it. Death Mark adds up hits that were already counted.
const SAME = /Poison|Dynamite|Sapper|Grenade|Death Mark|Retribution Aura|Potion|Healthstone|Cannon Fire|Damage Sigmoid|Flame Lash|Lightning Strike|Ancient Power|Prism of Duality|Cloud of Chained Essence|Behemoth Bones/;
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

// Whose gear can be measured, and by which spec's numbers
const ALIKE = { Arms: 'Fury', Combat: 'Subtlety', Assassination: 'Subtlety' }, likeness = (cls, spec) => (cls === 'Paladin' && spec !== 'Retribution' || cls === 'Shaman' && spec !== 'Enhancement' ? null : SPECS[ALIKE[spec] || spec]);

let asked = null;
G.gear = {
  // { f, name: whose, rate: what they did a second in the log, lacks: why it is average gear instead }. P = the pull of the log as it was, raid = its id (none: a practice pull), seat = whose place is taken
  async choose(kind, S, { P, enc, raid, seat }) {
    const Q = SPECS[S.spec]; if (!Q) return { f: 1 }; if (kind === 'bis') return { f: Q.bis };
    if (kind === 'log') {
      const same = raid ? P.raid.map((r, i) => i).filter((i) => P.raid[i].cls === S.cls && P.raid[i].spec === S.spec) : [], did = (i) => { const gone = (P.raid[i].dead || []).reduce((s, d) => s + Math.max(0, Math.min(d[1], P.len) - Math.min(d[0], P.len)), 0); return P.hits.reduce((s, h) => s + (h[1] === i && h[0] <= P.len ? h[2] : 0), 0) / Math.max(20, P.len - gone); };
      const i = same.includes(seat) ? seat : same.sort((a, b) => did(b) - did(a))[0]; if (i === undefined) return { ...await G.gear.choose('guild', S, {}), lacks: raid ? `No ${WDW.specName(S.cls, S.spec)} in this log, so the guild's average:` : "No log here, so the guild's average:" };
      const r = P.raid[i]; if (S.role !== 'healer') { const rate = did(i), well = script(S, enc); return rate > 0 && well ? { f: cl(rate / well, .5, 1.6), name: r.name, rate } : { f: 1, name: r.name }; }
      const row = (await G.askPacks('gear', raid)).find(([who, cls, sets]) => cls === r.cls && sets[r.spec] && (called(who) === r.name || who === r.name || who.split('-')[0] === r.name)); return row ? { f: factor(Q, sum(Q, row[2][r.spec], await stats())), name: r.name } : { f: 1, lacks: `The log has no gear of ${r.name}:` };
    }
    const T = await stats(), l = []; for (const p of await G.gear.people()) { const [spec] = Object.keys(p.sets).filter((k) => likeness(p.cls, k)).sort((a, b) => p.sets[b].at - p.sets[a].at); if (spec) { const q = likeness(p.cls, spec); l.push(factor(q, sum(q, p.sets[spec].gear, T))); } }
    if (!l.length) return { f: 1, lacks: 'No raids of your guild here yet:' }; l.sort((a, b) => b - a); const best = kind === 'top' ? l.slice(0, Math.ceil(l.length / 10)) : l; return { f: Math.min(Q.bis, best.reduce((s, f) => s + f, 0) / best.length) };
  },
  // What so much more attack power (or spell damage, healing: `p`), and so many percent more crits and hits come to for a spec, as a number to multiply by
  more: (S, { p = 0, c = 0, hit = 0 }) => { const Q = SPECS[S.spec]; return Q ? factor(Q, { p: Q.p + p, c: Q.c + c, w: Q.w, hit: Q.hit + hit, haste: Q.haste }) : 1; },
  // By how much a hit or heal of this name changes
  by: (how, g) => (name) => (SAME.test(name) ? 1 : (how && how.gear && how.gear.f || 1) * (g ? G.trinkets.might(g) : 1)), // read at each hit: gear can be changed in the middle of a fight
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
