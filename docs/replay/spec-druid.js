// What druids add to the beat bar. How it works: ENGINE.md, "Class extras". The rules are the site's own (docs/sheets.js, docs/specs.js).
(function (R) {
'use strict';
const ALL = ['Shred', 'Claw', 'Rake', 'Rip', 'Ravage', 'Ferocious Bite', 'Maul', 'Swipe', 'Lacerate', 'Primal Bite', 'Mangle', 'Starfire', 'Wrath', 'Moonfire', 'Insect Swarm', 'Hurricane', 'Healing Touch', 'Regrowth', 'Rejuvenation', 'Lifebloom', 'Swiftmend', 'Wild Growth', 'Faerie Fire', 'Remove Curse', 'Abolish Poison', 'Demoralizing Roar', 'Entangling Roots', 'Barkskin', 'Innervate'];
const CAT = ['Claw', 'Rake', 'Rip'], CLEAR = '#7fd8ff', BLEEDS = ['Rip', 'Rake', 'Pounce Bleed', 'Lacerate', 'Rend', 'Deep Wounds', 'Deep Wound', 'Garrote', 'Rupture'];
R.spec('Druid', (me) => {
  const d = duel(me), clear = me.procs('Clearcasting', { by: ALL, lasts: 15, color: CLEAR }), out = { procs: clear, marks: d.marks, windows: d.windows({ "Elune's Light": '#b9a4ff', 'Frenzied Regeneration': '#c0502f', Barkskin: '#8a6a3a' }) };
  // free on a cat's cheaper abilities is a waste: it belongs on Shred, Ferocious Bite or Hurricane
  for (const q of clear) if (q.by && CAT.includes(q.by.name)) d.mark(q.by, { bad: true });
  out.procs = [...clear, ...me.procs("Nature's Swiftness", { by: ['Healing Touch', 'Regrowth', 'Rebirth', 'Wrath', 'Entangling Roots', 'Hurricane'], color: '#69d08a' })];
  if (me.spec === 'Balance') { out.near = true;
    // each Wrath gives two charges, each Starfire takes one
    const lit = me.procs('Eclipse', { lasts: 0, color: '#f0c04a' }).map((q) => ({ ...q, n: [[q.from, 2], ...q.n] })); out.procs.push(...lit, ...me.procs("Nature's Grace", { lasts: 0, color: '#7be08b' }));
    if (lit.length) for (const p of me.pressed('Starfire')) if (me.during(lit, p.s)) d.mark(p, { color: '#f0c04a' }); else if (p.s > 0) d.mark(p, { bad: true });
  }
  const bled = (u, t) => R.fight.D.auras.some((a) => a[0] === -1 - u && BLEEDS.includes(a[1]) && a[2] <= t + .05 && a[3] >= t - .05), stone = (u) => u < 0 || /Totem/.test(R.fight.units[u].name);
  for (const p of me.pressed('Claw')) d.mark(p, { bad: true });
  for (const p of me.pressed('Shred', 'Ferocious Bite')) { if (p.res === 3) continue; const u = d.target(p); if (stone(u)) continue; if (!bled(u, p.e) && (p.name === 'Shred' || !d.dying(p))) d.mark(p, { bad: true });
    // a Bite wants five points and three more seconds of Rip, unless the enemy is about to die
    if (p.name === 'Ferocious Bite' && !d.dying(p)) { const rip = me.on('Rip').find((a) => a.unit === u && a.from <= p.e && a.to >= p.e), n = d.points(p); if (n && n < 5 || rip && rip.to - p.e < 3) d.mark(p, { bad: true }); } }
  d.finishers(); d.early({ Rip: [12, 12, 12, 12, 12], Rake: 9 }); d.spilt('Shifting Power', 40, 0); d.spilt('Thistle Tea', 100, 20);
  const torn = me.on('Lacerate'); if (torn.length) { out.pips = { max: 5, color: '#c73a26', full: '#ff5a3c', steps: beads(me, torn) }; for (const p of me.pressed('Lacerate')) { const a = torn.find((q) => q.from <= p.e + .3 && q.to > p.e && q.unit === d.target(p)); if (a) d.mark(p, { tag: String(Math.min(5, me.count(a, p.e + .3))), color: me.count(a, p.e + .3) >= 5 ? '#ff5a3c' : undefined }); } }
  // how many a Wild Growth healed
  const grown = me.heals('Wild Growth'); for (const p of me.pressed('Wild Growth')) { const n = new Set(grown.filter((h) => h.t > p.e - .1 && h.t < p.e + 7.5).map((h) => h.to)).size; if (n > 1) d.mark(p, { tag: String(n), color: '#7be08b' }); }
  const big = ["Elune's Light", 'Innervate', 'Barkskin', "Blackhand's Breadth"];
  // Jack: a cat's on the left, a bear's on the right. What both use stays in between.
  const form = ['Feral', 'Guardian'].includes(me.spec) ? [['Rip', 'Rake', 'Shifting Power', 'Faerie Fire', 'Dash', 'Thistle Tea', 'Restore Energy'], ['Lacerate', 'Primal Bite', 'Growl', 'Frenzied Regeneration']] : null;
  out.squares = { split: form, stacks: { Lacerate: 5 }, waits: { 'Primal Bite': 6, 'Frenzied Regeneration': 180, 'Damage Sigmoid': 300, 'Thistle Tea': 300, "Blackhand's Breadth": 300, Swiftmend: 12, 'Wild Growth': 8, Dash: 300 }, lasts: { Lacerate: 15 },
    first: { Feral: ['Shifting Power', "Elune's Light", 'Thistle Tea', "Blackhand's Breadth", 'Innervate', 'Barkskin', 'Dash'], Guardian: ['Primal Bite', 'Frenzied Regeneration', 'Barkskin', "Elune's Light", 'Damage Sigmoid', 'Innervate', 'Shifting Power'], Restoration: ['Swiftmend', 'Wild Growth', "Nature's Swiftness", ...big] }[me.spec] || big };
  return out;
});

// Lacerate's beads count on the enemy the druid is on, as its square does (targetOf in main.js): halfway between two hits they are on the next one.
const beads = (me, torn) => {
  const hits = R.fight.D.hits.filter((h) => h[1] === me.i && h[4] < 2).sort((a, b) => a[0] - b[0]), turns = hits.flatMap((h, k) => !k ? [[-9, h[7]]] : h[7] !== hits[k - 1][7] ? [[(h[0] + hits[k - 1][0]) / 2, h[7]]] : []);
  const on = (t) => { const q = turns.findLast((x) => x[0] <= t), a = q && torn.find((x) => x.unit === q[1] && x.from <= t && x.to > t); return a ? Math.min(5, me.count(a, t)) : 0; }, steps = [];
  for (const t of [...turns.map((q) => q[0]), ...torn.flatMap((q) => [q.from, q.to, ...q.n.map((x) => x[0])])].sort((a, b) => a - b)) { const n = on(t); if (n !== (steps.length ? steps.at(-1)[1] : 0)) steps.push([t, n]); }
  return steps;
};
// ---- The same text in spec-druid.js, spec-rogue.js and spec-warrior.js (each is loaded on its own): combo points a press spent, bleeds put up too early, energy over the cap, two things that waste each other.
const duel = (me) => {
  const { D, units } = R.fight, S = D.spells, marks = new Map(), mark = (p, q) => marks.set(p, { ...marks.get(p), ...q }), direct = D.hits.filter((h) => h[1] === me.i && h[4] < 2), debuffs = D.auras.filter((a) => a[5] === me.i && a[0] < 0), cp = (me.power || {}).cp || [], seen = new Map();
  const find = (p) => { const h = direct.find((q) => q[0] >= p.e - .06 && q[0] < p.e + .5 && S[q[6]] === p.name); if (h) return h[7]; const a = debuffs.find((q) => q[1] === p.name && (Math.abs(q[2] - p.e) < .35 || (q[7] || []).some((f) => Math.abs(f - p.e) < .35))); if (a) return -1 - a[0]; let b = null; for (const q of direct) if (!b || Math.abs(q[0] - p.e) < Math.abs(b[0] - p.e)) b = q; return b ? b[7] : -1; };
  const target = (p) => { if (!seen.has(p)) seen.set(p, find(p)); return seen.get(p); }, dying = (p) => { const u = target(p), end = u >= 0 && units[u].died ? units[u].to : D.kill ? me.len : 1e9; return end - p.e <= 10; };
  // The log's own count, just before it went to nothing. Free ones have none, and the count worked out from the gains can be one short: 0 = not sure.
  const points = (p) => { const k = cp.findIndex((q, j) => j && !q[1] && cp[j - 1][1] > 0 && Math.abs(q[0] - p.e) < .16); return k > 0 && Math.abs(cp[k - 1][0] - cp[k][0]) < .06 ? cp[k - 1][1] : 0; };
  return { marks, mark, target, dying, points,
    finishers: () => { for (const p of me.presses) if (p.res < 3) { const n = points(p); if (n) mark(p, { tag: String(n) }); } },
    windows: (all) => Object.entries(all).flatMap(([n, color]) => me.auras(n).filter((q) => q.from > -5).map((q) => ({ from: q.from, to: Math.min(q.to, me.len), color }))),
    // stacks of one thing as beads; `first` = how many it starts with
    stacks: (spans, max, color, full, first = 1) => { const steps = []; for (const q of spans) { steps.push([q.from, first]); for (const s of q.n) if (s[0] >= q.from) steps.push([s[0], Math.min(max, s[1])]); if (!spans.some((o) => o !== q && o.from <= q.to + .05 && o.to > q.to)) steps.push([q.to, 0]); } return { max, color, full, steps: steps.sort((a, b) => a[0] - b[0]) }; },
    // A bleed put up while the old one still ran loses a tick, or worse. How long each lasts: what theirs mostly did where they ran out, or else the shortest it can be.
    early: (full0) => { for (const n in full0) { const all = me.pressed(n).filter((p) => p.res !== 3).map((p) => ({ p, u: target(p), n: points(p) })), least = (x) => (Array.isArray(full0[n]) ? full0[n][(x.n || 5) - 1] : full0[n]), ran = {}, mine = debuffs.filter((a) => a[1] === n);
      for (const a of mine) if (a[3] < me.len - .3) { const x = all.findLast((q) => q.u === -1 - a[0] && q.p.e >= a[2] - .4 && q.p.e < a[3] - 1); if (!x) continue; const s = a[3] - x.p.e; if (s > least(x) * .9 && s < least(x) * 1.6) { const k = x.n + '|' + Math.round(s); ran[k] = (ran[k] || 0) + 1; } }
      const lasts = (x) => { const l = Object.entries(ran).filter(([k]) => k.startsWith(x.n + '|')).sort((a, b) => b[1] - a[1])[0]; return l ? +l[0].split('|')[1] : least(x); };
      all.forEach((x, k) => { const o = all.slice(0, k).findLast((q) => q.u === x.u); if (o && !dying(x.p) && mine.some((a) => -1 - a[0] === x.u && a[2] <= o.p.e + .4 && a[3] > x.p.e - .2) && o.p.e + lasts(o) - x.p.e > .15) mark(x.p, { bad: true }); }); } },
    // The log has energy just before and just after a gain.
    spilt: (n, given, slack) => { const w = me.power; if (!w || w.k !== 3) return; for (const p of me.pressed(n)) { const M = (w.max.findLast((m) => m[0] <= p.e + .05) || w.max[0] || [0, 100])[1], k = w.at.findIndex((q, j) => j && Math.abs(q[0] - p.e) < .1 && q[1] - w.at[j - 1][1] >= 5 && q[0] - w.at[j - 1][0] < .06); if (k > 0 && w.at[k][1] >= M - 1 && w.at[k - 1][1] + given - M > slack) mark(p, { bad: true }); } },
    clash: (a, others) => { const up = (n, t) => me.auras(n).some((q) => q.from <= t && q.to > t); for (const p of me.pressed(a)) if (others.some((n) => up(n, p.e))) mark(p, { bad: true }); for (const p of me.pressed(...others)) if (up(a, p.e)) mark(p, { bad: true }); },
  };
};
})(globalThis.REPLAY);
