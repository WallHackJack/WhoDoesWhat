// How much damage the teammates do. In a pull out of a log they do what the log says; here is what that leaves open:
//   someone who fills in for another (G.fillWith) hits as hard as their own spec would where the other one stood, and the made-up practice raids do what the middle raider of each spec does;
//   someone the log has dead, but who lives in this game, fights on: like the one of their role who hit most just then, at their own strength;
//   Damage "Top parsers" (how.damage 'top') lifts everybody to what only 1 in 20 of their spec reach on that boss, "Player best performance" ('own') to the best they themselves did on it in any raid kept
//   in the visitor's browser (how.bests, from G.bests in pull.js). Who has no other kill of it there goes by how they compare with the usual on the other bosses, on average, but no higher than the top; who isn't known at all
//   stays as in the log. Whoever did more in the log keeps that, but for those who fill in: by their own best they do that and no more. It goes with any choice of mechanics (how.mates).
// A boss has the health they had without any of the last two, so a raid that does better kills sooner. The player's own damage is not touched, it is their spec's file.
//
// Where the numbers come from: the statistics Warcraft Logs shows everybody for the last two weeks of December 2026, the middle and the 95th percentile of each spec on these six bosses,
// rounded to one number a spec and two a boss and role. That is off by 5% on average, 18% at most.
(function (G) {
'use strict';
// What the middle one does a second, over all six bosses
const USUAL = {
  Druid: { Balance: 484, Feral: 477, Guardian: 276 }, Hunter: { BeastMastery: 485, Marksmanship: 493, Survival: 498 }, Mage: { Arcane: 491, Fire: 486, Frost: 357 }, Paladin: { Protection: 220, Retribution: 468 }, Priest: { Shadow: 522 },
  Rogue: { Assassination: 571, Combat: 504, Subtlety: 629 }, Shaman: { Elemental: 479, Enhancement: 499 }, Warlock: { Affliction: 570, Demonology: 506, Destruction: 482 }, Warrior: { Arms: 491, Fury: 478, Protection: 237 },
};
// [how much of that on this boss, how many times as much the 95th percentile is]
const HERE = {
  3345: { tank: [1, 1.6], melee: [1, 1.45], ranged: [1, 1.4] }, // Gharalis and Kathris: no statistics looked up, so this is a guess
  3346: { tank: [1.19, 1.58], melee: [1.34, 1.45], ranged: [1.04, 1.42] }, // three kills of one guild, the second numbers are a guess
  3486: { tank: [1.45, 1.57], melee: [1.11, 1.45], ranged: [1.05, 1.43] }, 3487: { tank: [.7, 1.58], melee: [.9, 1.4], ranged: [.85, 1.42] }, 3489: { tank: [1.2, 1.6], melee: [1.01, 1.53], ranged: [1.15, 1.42] },
  3488: { tank: [1.5, 1.2], melee: [1.9, 1.12], ranged: [1.9, 1.12] }, // a guess: what it takes to beat him before he goes berserk at 8:30, as raids that kill him do
  3485: { tank: [1, 1.6], melee: [.81, 1.45], ranged: [.9, 1.42] }, // as Amethrax below; how far the best go beyond that is a guess
  3490: { tank: [.77, 1.51], melee: [.98, 1.29], ranged: [.93, 1.28] }, 3491: { tank: [.96, 1.73], melee: [1.11, 1.45], ranged: [1.13, 1.39] }, 3484: { tank: [1.07, 1.6], melee: [1.2, 1.45], ranged: [1.2, 1.4] }, /* from three kills of our own, set against the same raiders on the other bosses, not from the statistics */ 1084: { tank: [1.11, 1.55], melee: [.92, 1.53], ranged: [.93, 1.59] },
};
const MOST = 8; // nobody's hits grow by more than this
// { usual, best } a second, or null for healers and what isn't known
G.expects = (cls, spec, role, enc) => { const n = (USUAL[cls] || {})[spec], q = (HERE[enc] || {})[role]; return n && q ? { usual: n * q[0], best: n * q[0] * q[1] } : null; };

// What somebody is to do on this boss, or 0 = no more than in the log
const aim = (r, enc, damage, bests) => {
  const e = G.expects(r.cls, r.spec, r.role, enc); if (!e) return 0; if (damage === 'top') return e.best; if (damage !== 'own') return 0;
  const l = (bests || {})[[r.name, r.cls, r.spec].join('|')]; if (!l) return 0; const here = l[enc]; if (here && here[2].length > 1) return here[0];
  let k = 0, n = 0; for (const id in l) { const q = +id !== enc && l[id][0] && G.expects(r.cls, r.spec, r.role, +id); if (q) { k += l[id][0] / q.usual; n++; } } return Math.max(here ? here[0] : 0, n ? Math.min(e.best, e.usual * k / n) : 0);
};
// How many times as much as an even share the other healers heal, where somebody plays a healer (healing.js). There is no more to heal than what hits the raid, so it is never much: the top a fifth more,
// and by their own best as much more as that was above this log, up to the same.
const FIFTH = 1.2;
G.mending = (P, enc, { damage, bests } = {}) => P.raid.map((r, i) => {
  if (r.role !== 'healer' || r.made && damage !== 'top') return 1; if (damage === 'top') return FIFTH; if (damage !== 'own') return 1;
  const q = ((bests || {})[[r.name, r.cls, r.spec].join('|')] || {})[enc]; let n = 0; for (const h of P.heals || []) if (h[1] === i && h[0] <= P.len) n += h[3]; return q && n ? Math.max(1, Math.min(FIFTH, q[1] * P.len / n)) : 1;
});

const times = (hits, by) => hits.map((h) => { const k = by[h[1]]; if (!k || k === 1) return h; const q = h.slice(); q[2] = Math.max(1, Math.round(h[2] * k)); return q; });
const sums = (hits, n, len) => { const s = Array(n).fill(0); for (const h of hits) if (h[0] <= len) s[h[1]] += h[2]; return s; };

// The hits of the pull as the raid that is there would do them; the boss's health is made of these.
G.level = (P, enc) => {
  // What somebody did before they changed role (crew.js) is still part of the health, so it is measured by itself.
  const old = P.hits.filter((h) => h[8] === 2), now = old.length ? P.hits.filter((h) => h[8] !== 2) : P.hits, did = sums(now, P.raid.length, P.len), was = sums(old, P.raid.length, P.len);
  const before = times(old, P.raid.map((r, i) => { const b = r.before, q = r.made && b && was[i] && G.expects(b.cls, b.spec, b.role, enc); return q ? q.usual * P.len / was[i] : 1; }));
  const after = times(now, P.raid.map((r, i) => {
    const own = G.expects(r.cls, r.spec, r.role, enc); if (!own || !did[i]) return 1;
    if (r.made) return own.usual * (r.spare || 1) * P.len / did[i];
    const old = r.was && (r.was !== r.spec || r.wasCls !== r.cls) && G.expects(r.wasCls, r.was, r.role, enc); return old ? own.usual / old.usual : 1;
  }));
  return old.length ? before.concat(after).sort((a, b) => a[0] - b[0]) : after;
};

// And with what this game changes about them: `lives` = the log's deaths don't count, `damage` = everybody at the top or at their own best.
G.rally = (P, hits, enc, { me, lives, damage, bests, pool }) => {
  const n = P.raid.length, len = P.len; let all = hits;
  if (lives) {
    const gone = P.raid.map((r) => (r.dead || []).map((d) => [d[0], Math.min(d[1], len)]).filter((d) => d[1] - d[0] > 1)), down = (i, t) => gone[i].some((d) => t >= d[0] && t < d[1]), did = sums(hits, n, len), up = gone.map((l) => len - l.reduce((s, d) => s + d[1] - d[0], 0)), more = [];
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
  const to = P.raid.map((r, i) => (i === me ? 0 : aim(r, enc, damage, bests))); if (!to.some(Boolean)) return all;
  // A raid this good is done sooner, and what counts is what they do until then: so when that is and how much more each has to do are worked out in turns.
  const S = G.spec, mine = S.role !== 'healer' && G.expects(S.cls, S.spec, S.role, enc), you = mine ? mine.usual : 0; let T = len, by = [];
  for (let k = 0; k < 6; k++) {
    const did = sums(all, n, T); by = P.raid.map((r, i) => { return to[i] && did[i] ? Math.min(MOST, Math.max(damage === 'own' && r.was ? 0 : 1, to[i] * (r.spare || 1) * T / did[i])) : 1; });
    let sum = 0, end = len; for (const h of all) { if (h[1] !== me) sum += h[2] * by[h[1]]; if (sum + you * h[0] >= pool) { end = h[0]; break; } } T = (T + Math.max(60, Math.min(len, end))) / 2;
  }
  return times(all, by);
};
})(globalThis.GAME = globalThis.GAME || {});
