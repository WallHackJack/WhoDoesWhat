// What warriors add to the beat bar. How it works: ENGINE.md, "Class extras".
(function (R) {
'use strict';
R.spec('Warrior', (me) => {
  const { units, at, LEN } = R.fight, d = duel(me), out = { marks: d.marks, procs: [
    ...me.procs('Bloodthrill', { by: ['Overpower'], color: '#7fa8f0' }), ...me.procs('Victorious', { by: ['Victory Rush'], color: '#ffd23c' }) ],
    windows: d.windows({ Recklessness: '#ff4a3a', 'Death Wish': '#c2371b', "Elune's Light": '#b9a4ff', 'Shield Wall': '#8fb4d8', 'Last Stand': '#e0b25a' }) };
  // Recklessness already makes everything critical
  d.clash('Recklessness', ["Elune's Light", "Blackhand's Breadth"]); if (me.spec === 'Arms') d.early({ Rend: 21 });
  if (me.spec === 'Protection') out.pips = d.stacks(me.auras('Shield Block', true), 2, '#8fb4d8', '#cfe6ff', 2);
  else {
    const swings = me.auras('Reckless Swings', true).map((q) => ({ ...q, n: [[q.from, 4], ...q.n], color: '#e07a4a', by: null, lasts: 0 })); out.procs.push(...swings);
    const flurry = me.auras('Flurry', true), sweep = me.auras('Sweeping Strikes', true);
    if (flurry.length) out.pips = d.stacks(flurry, 3, '#e0c36a', '#ffe28a', 3); else if (sweep.length) out.pips = d.stacks(sweep, 5, '#d98a4a', '#ffb060', 5);
    // under 20% health: time to Execute
    const on = new Set(me.hits('Execute').map((h) => h.unit)); for (const u of on) { const g = units[u].g, end = Math.min(units[u].dies, LEN); let from = -1; for (let t = Math.max(0, units[u].from); t < end; t += .25) if (at(g, t).h <= .2) { from = t; break; } if (from >= 0 && R.fight.bars.includes(u)) out.windows.push({ from, to: end, color: '#d8352b' }); }
  }
  out.squares = { waits: { 'Mortal Strike': 6, 'Spearing Strike': 15, 'Reckless Swings': 15, 'Sweeping Strikes': 30, Slam: 10, 'Shield Wall': 900, 'Damage Sigmoid': 300, "Blackhand's Breadth": 300 }, hide: ['Charge', 'Intercept', 'Shield Bash'],
    first: { Fury: ['Bloodthirst', 'Whirlwind', 'Reckless Swings', 'Death Wish', 'Recklessness', "Elune's Light", "Blackhand's Breadth", 'Berserker Rage'], Arms: ['Mortal Strike', 'Overpower', 'Spearing Strike', 'Sweeping Strikes', 'Recklessness', "Elune's Light", "Blackhand's Breadth", 'Slam'], Protection: ['Shield Slam', 'Shield Block', 'Revenge', 'Shield Wall', 'Last Stand', 'Recklessness', "Elune's Light", 'Bloodrage'] }[me.spec] || [] };
  return out;
});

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
