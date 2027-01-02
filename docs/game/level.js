// How much the teammates do. Everybody but the player does what the chosen percentile (how.parse: 99, 95, 80, 50 or 10) of their spec does on that boss: tanks, damage dealers, those who fill in for another
// (G.fillWith), those who changed role (crew.js) and the made-up practice raids alike. When they hit is as in the log. It goes with any choice of mechanics (how.mates).
// Healers heal that much more or less than the middle one (G.mending). Their bit of damage stays as in the log.
//   Someone the log has dead, but who lives in this game, fights on: like the one of their role who hit most just then.
// A boss has the health the raid of the log took off them, or what the middle raider of each spec would for fill-ins and practice raids, so a better raid kills sooner. The player's own damage is not touched, it is their spec's file.
//
// Where the numbers come from: the statistics Warcraft Logs shows everybody for the last two weeks of December 2026, those five percentiles of each spec on every boss here,
// boiled down to one number a spec and five a boss and role. That is off by 6% on average, 46% at most (but for Demonology on 3347).
(function (G) {
'use strict';
// What the middle one does a second, over all bosses; healers: heals
const USUAL = {Priest: {Holy: 486, Shadow: 552, Discipline: 451}, Warrior: {Protection: 254, Fury: 509, Arms: 524}, Warlock: {Destruction: 513, Demonology: 547, Affliction: 601}, Shaman: {Restoration: 398, Enhancement: 534, Elemental: 518}, Rogue: {Subtlety: 666, Combat: 534, Assassination: 604}, Druid: {Balance: 520, Restoration: 511, Guardian: 299, Feral: 516}, Paladin: {Retribution: 512, Protection: 242, Holy: 393}, Mage: {Frost: 380, Fire: 521, Arcane: 526}, Hunter: {Survival: 524, Marksmanship: 523, BeastMastery: 521}};
const PARSES = [99, 95, 80, 50, 10];
// How many times as much each of these does on this boss
const HERE = {
  3345: { tank: [1.92, 1.61, 1.28, 1, 0.68], melee: [1.58, 1.45, 1.27, 1.08, 0.73], ranged: [1.51, 1.39, 1.24, 1.07, 0.72], healer: [1.8, 1.52, 1.25, 1, 0.67] },
  3346: { tank: [1.69, 1.34, 1.04, 0.82, 0.57], melee: [1.69, 1.44, 1.17, 0.94, 0.65], ranged: [1.62, 1.45, 1.23, 0.99, 0.65], healer: [1.5, 1.28, 1.04, 0.81, 0.52] },
  3484: { tank: [1.76, 1.45, 1.15, 0.9, 0.61], melee: [1.67, 1.51, 1.31, 1.1, 0.73], ranged: [1.6, 1.47, 1.3, 1.09, 0.73], healer: [1.66, 1.44, 1.25, 1.07, 0.8] },
  3485: { tank: [2.16, 1.67, 1.31, 1.07, 0.8], melee: [1.61, 1.31, 1.03, 0.8, 0.51], ranged: [1.45, 1.26, 1.04, 0.84, 0.53], healer: [1.94, 1.66, 1.41, 1.2, 0.88] },
  3486: { tank: [2.52, 2.09, 1.68, 1.33, 0.89], melee: [1.74, 1.5, 1.26, 1.04, 0.75], ranged: [1.63, 1.41, 1.19, 0.98, 0.68], healer: [1.58, 1.36, 1.14, 0.96, 0.71] },
  3487: { tank: [1.26, 1.02, 0.81, 0.64, 0.45], melee: [1.31, 1.17, 1.01, 0.84, 0.57], ranged: [1.26, 1.13, 0.98, 0.8, 0.49], healer: [1.43, 1.26, 1.08, 0.91, 0.64] },
  3488: { tank: [2.84, 2.63, 2.32, 2.04, 1.68], melee: [2.14, 2, 1.84, 1.66, 1.42], ranged: [1.99, 1.83, 1.69, 1.54, 1.3], healer: [2.03, 1.9, 1.72, 1.57, 1.22] },
  3489: { tank: [2.13, 1.76, 1.41, 1.1, 0.64], melee: [1.66, 1.44, 1.19, 0.95, 0.6], ranged: [1.7, 1.53, 1.32, 1.08, 0.7], healer: [1.71, 1.51, 1.3, 1.09, 0.77] },
  3490: { tank: [1.29, 1.07, 0.88, 0.71, 0.5], melee: [1.31, 1.19, 1.06, 0.92, 0.68], ranged: [1.19, 1.11, 0.99, 0.87, 0.65], healer: [1.62, 1.47, 1.29, 1.11, 0.82] },
  3491: { tank: [1.91, 1.54, 1.17, 0.89, 0.59], melee: [1.74, 1.52, 1.27, 1.04, 0.72], ranged: [1.63, 1.47, 1.28, 1.06, 0.7], healer: [1.77, 1.53, 1.31, 1.1, 0.81] },
  3483: { tank: [2.71, 2.22, 1.75, 1.37, 0.93], melee: [2.51, 2.2, 1.84, 1.49, 1.01], ranged: [2.24, 1.97, 1.66, 1.36, 0.93], healer: [2.86, 2.5, 2.11, 1.75, 1.29] },
  3337: { tank: [2.65, 2.24, 1.83, 1.51, 1.11], melee: [2.13, 1.94, 1.71, 1.46, 1.04], ranged: [2.24, 2.05, 1.82, 1.55, 1.07], healer: [1.6, 1.36, 1.11, 0.89, 0.58] },
  3338: { tank: [2.41, 1.97, 1.52, 1.12, 0.54], melee: [1.93, 1.69, 1.41, 1.12, 0.75], ranged: [1.77, 1.53, 1.26, 1.01, 0.64], healer: [2.03, 1.71, 1.34, 1.04, 0.69] },
  3339: { tank: [1.77, 1.47, 1.19, 0.95, 0.65], melee: [1.52, 1.38, 1.2, 1.01, 0.67], ranged: [1.45, 1.32, 1.15, 0.95, 0.57], healer: [1.58, 1.36, 1.12, 0.9, 0.59] },
  3340: { tank: [2.15, 1.82, 1.48, 1.2, 0.87], melee: [1.85, 1.68, 1.46, 1.23, 0.81], ranged: [1.69, 1.55, 1.37, 1.16, 0.76], healer: [1.55, 1.34, 1.12, 0.91, 0.62] },
  3341: { tank: [1.95, 1.56, 1.22, 0.96, 0.65], melee: [1.85, 1.63, 1.37, 1.07, 0.5], ranged: [1.6, 1.45, 1.25, 1.02, 0.53], healer: [1.7, 1.45, 1.19, 0.93, 0.57] },
  3342: { tank: [1.73, 1.46, 1.2, 0.97, 0.68], melee: [1.5, 1.33, 1.13, 0.91, 0.51], ranged: [1.48, 1.31, 1.11, 0.9, 0.58], healer: [1.85, 1.61, 1.34, 1.09, 0.74] },
  3343: { tank: [2.15, 1.77, 1.39, 1.08, 0.7], melee: [1.76, 1.6, 1.4, 1.16, 0.73], ranged: [1.6, 1.46, 1.27, 1.05, 0.64], healer: [1.82, 1.59, 1.35, 1.11, 0.76] },
  3344: { tank: [2.1, 1.71, 1.27, 0.92, 0.55], melee: [1.9, 1.69, 1.4, 1.07, 0.64], ranged: [1.84, 1.63, 1.37, 1.08, 0.67], healer: [1.5, 1.25, 0.92, 0.62, 0.31] },
  3347: { tank: [2.86, 2.38, 1.89, 1.43, 0.8], melee: [2.1, 1.88, 1.63, 1.36, 0.94], ranged: [2.59, 2.27, 1.9, 1.52, 0.91], healer: [1.88, 1.66, 1.42, 1.18, 0.81] }, // without Demonology for the last two of ranged: half of its raiders do next to nothing there
  3348: { tank: [2.17, 1.84, 1.52, 1.26, 0.94], melee: [2.24, 2.06, 1.83, 1.59, 1.15], ranged: [1.91, 1.77, 1.58, 1.34, 0.78], healer: [1.95, 1.75, 1.52, 1.27, 0.9] },
  3349: { tank: [2.11, 1.79, 1.48, 1.23, 0.9], melee: [1.94, 1.78, 1.58, 1.36, 0.96], ranged: [1.66, 1.49, 1.29, 1.08, 0.76], healer: [1.55, 1.35, 1.14, 0.93, 0.65] },
  1084: { tank: [1.88, 1.59, 1.29, 1.03, 0.7], melee: [1.49, 1.31, 1.1, 0.86, 0.38], ranged: [1.58, 1.37, 1.13, 0.87, 0.44], healer: [0.97, 0.83, 0.68, 0.53, 0.31] },
};
// A boss without numbers of its own yet: the average over those that have them
const AVERAGE = {}; { const all = Object.values(HERE); for (const role of Object.keys(all[0])) AVERAGE[role] = PARSES.map((_, i) => all.reduce((s, h) => s + h[role][i], 0) / all.length); }
const MOST = 8; // nobody's hits grow by more than this
const expects = (cls, spec, role, enc, parse) => { const n = (USUAL[cls] || {})[spec], q = (HERE[enc] || (WDW.REPLAYS[enc] ? AVERAGE : {}))[role], k = PARSES.indexOf(+parse); return n && q ? n * q[k < 0 ? 3 : k] : 0; };
// What one of them does a second at that percentile, 50 without one; 0 for healers and what isn't known
G.expects = (cls, spec, role, enc, parse) => (role === 'healer' ? 0 : expects(cls, spec, role, enc, parse));
// How many times as much as the middle one each healer heals. The others get 1.
G.mending = (P, enc, { parse } = {}) => P.raid.map((r) => (r.role !== 'healer' ? 1 : (expects(r.cls, r.spec, 'healer', enc, parse) / expects(r.cls, r.spec, 'healer', enc)) || 1));

const times = (hits, by) => hits.map((h) => { const k = by[h[1]]; if (!k || k === 1) return h; const q = h.slice(); q[2] = Math.max(1, Math.round(h[2] * k)); return q; });
const sums = (hits, n, len) => { const s = Array(n).fill(0); for (const h of hits) if (h[0] <= len) s[h[1]] += h[2]; return s; };

// The hits of the pull as the raid that is there would do them; the boss's health is made of these.
G.level = (P, enc) => {
  // What somebody did before they changed role (crew.js) is still part of the health, so it is measured by itself.
  const old = P.hits.filter((h) => h[8] === 2), now = old.length ? P.hits.filter((h) => h[8] !== 2) : P.hits, did = sums(now, P.raid.length, P.len), was = sums(old, P.raid.length, P.len);
  const before = times(old, P.raid.map((r, i) => { const b = r.before, q = r.made && b && was[i] && G.expects(b.cls, b.spec, b.role, enc); return q ? q * P.len / was[i] : 1; }));
  const after = times(now, P.raid.map((r, i) => {
    const own = G.expects(r.cls, r.spec, r.role, enc); if (!own || !did[i]) return 1;
    if (r.made) return own * P.len / did[i];
    const old = r.was && (r.was !== r.spec || r.wasCls !== r.cls) && G.expects(r.wasCls, r.was, r.role, enc); return old ? own / old : 1;
  }));
  return old.length ? before.concat(after).sort((a, b) => a[0] - b[0]) : after;
};

// And with those who live in this game though the log has them dead for a while
G.rally = (P, hits, me) => {
  const n = P.raid.length, len = P.len, gone = P.raid.map((r) => (r.dead || []).map((d) => [d[0], Math.min(d[1], len)]).filter((d) => d[1] - d[0] > 1)); let all = hits;
  {
    const down = (i, t) => gone[i].some((d) => t >= d[0] && t < d[1]), did = sums(hits, n, len), up = gone.map((l) => len - l.reduce((s, d) => s + d[1] - d[0], 0)), more = [];
    const of = P.raid.map(() => []); for (const h of hits) of[h[1]].push(h);
    P.raid.forEach((r, i) => {
      if (i === me || r.role === 'healer' || of[i].length < 5) return; let k = 0;
      for (const [a, b] of gone[i]) {
        const l = P.raid.map((q, j) => j).filter((j) => j !== i && P.raid[j].role === r.role && did[j] && !gone[j].some((d) => d[0] < b && d[1] > a)).sort((x, y) => did[y] - did[x]); const j = l[0]; if (j === undefined) continue;
        const rate = did[i] / up[i] / (did[j] / up[j]); for (const h of of[j]) if (h[0] >= a && h[0] < b) { const o = of[i][k++ % of[i].length]; more.push([h[0], i, Math.max(1, Math.round(h[2] * rate)), o[3], o[4], h[5], o[6], h[7]]); }
      }
    });
    if (more.length) all = hits.concat(more).sort((a, b) => a[0] - b[0]);
  }
  return all;
};

// Everybody's hits brought to the percentile: { hits, end: about when the boss falls, alone: when the others would have him down without the player, not before the end of the pull }. hits go as far as `len`. `pool` = all the health there is, gone[i] = when raider i is dead: [[from, to]].
// A better raid is done sooner, and what counts is what they do until then: so when that is and how much more or less each has to do are worked out in turns. Time spent dead isn't made up for.
G.even = (P, hits, enc, { me, parse, pool, len, gone }) => {
  const S = G.spec, n = P.raid.length, you = G.expects(S.cls, S.spec, S.role, enc), to = P.raid.map((r, i) => (i === me ? 0 : G.expects(r.cls, r.spec, r.role, enc, parse))); let T = Math.min(len, P.len), by = [], end = len;
  const there = (i, t) => Math.max(10, t - gone[i].reduce((s, d) => s + Math.max(0, Math.min(d[1], t) - d[0]), 0));
  for (let k = 0; k < 9; k++) {
    const did = sums(hits, n, T); by = P.raid.map((r, i) => (to[i] && did[i] ? Math.min(MOST, to[i] * there(i, T) / did[i]) : 1));
    let sum = 0; end = 0; for (const h of hits) { if (h[0] > len) break; if (h[1] !== me) sum += h[2] * by[h[1]]; if (sum + you * h[0] >= pool) { end = h[0]; break; } }
    if (!end) end = len + Math.max(0, pool - sum - you * len) / (sum / len + you); T = (T + Math.max(60, Math.min(len, end))) / 2;
  }
  const out = times(hits, by), all = out.reduce((s, h) => s + (h[1] !== me && h[0] <= len ? h[2] : 0), 0); return { hits: out, by, end, alone: Math.max(len, len * pool / (all || 1)) };
};
// When raider i is dead in the pull; who is when it ends stays so
G.gone = (P, lives) => P.raid.map((r) => (lives ? [] : (r.dead || []).map((d) => [d[0], d[1] >= P.len - 1 ? 1e9 : d[1]])));
})(globalThis.GAME = globalThis.GAME || {});
