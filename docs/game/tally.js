// What the raid did and took, for the meter in the report at the end (ending.js): G.tally(g) gives { sheets(): [{ id, name, word, rows: [{ i, n, line }], note }], deaths(): [{ i, t, by }], length() }.
// Damage, and with a healer healing too, are counted by the fight itself (g.done, g.mended). What isn't played out for a damage dealer or a tank comes from the pull: the others' healing, and what hit them there.
(function (G) {
'use strict';
G.tally = (g) => {
  const { raid } = g.F, { me, plan } = g, S = plan.names || []; let took, own, last;
  const add = (o, name, n) => { if (n > 0) o[name] = (o[name] || 0) + n; }, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const clear = () => { took = raid.map(() => ({})); own = {}; last = []; }; clear();
  g.hears.push((kind, o) => {
    if (kind === 'reset') clear(); else if (!g.fighting() && !g.over) return;
    else if (kind === 'hurt') add(took[me], o.name, o.n); else if (kind === 'struck') { add(took[o.i], o.name, o.n); last[o.i] = o.name; } else if (kind === 'healed' && g.H) add(own, o.name, o.n); else if (kind === 'heal' && !o.by && !g.H) add(own, o.name, o.n); });
  const fell = (i, t) => (i === me ? g.P.dead ? g.P.dead.t : 1e9 : g.mates[i].dead ? g.mates[i].dead.t : 1e9) >= t;
  const length = () => Math.max(1, g.over === 'won' ? g.won : g.P.dead ? g.P.dead.t : g.time());
  // By the log, for whoever isn't a healer: what hit the others there, but for what the boss's file aims itself
  const live = typeof G.boss.live === 'function' ? G.boss.live(g.how.mates === 'flawless' || g.how.aims === 'random') : G.boss.live;
  const hits = () => { const all = took.map((o) => ({ ...o })); if (!g.H && !G.boss.endless) for (const h of plan.hurt || []) if (h[0] >= 0 && h[0] <= length() && h[1] !== me && h[2] > 0 && !(live && live.test(S[h[3]])) && fell(h[1], h[0])) add(all[h[1]], S[h[3]], h[2]); return all; };
  const heals = () => { if (g.H) return g.mended.slice(); const all = raid.map(() => 0); all[me] = sum(own); for (const h of plan.heals || []) if (h[0] >= 0 && h[0] <= length() && h[1] !== me && fell(h[1], h[0])) all[h[1]] += h[3]; return all; };
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, n]) => `${name} ${Math.round(n).toLocaleString('en-US')}`).join(', ');
  const rows = (list, line = () => '') => list.map((n, i) => ({ i, n, line: line(i) })).filter((q) => q.n > 0).sort((a, b) => b.n - a.n);
  // Who died and of what, first to last. A raider the log has dead is dead here unless somebody plays a healer.
  const deaths = () => { const l = []; if (g.P.dead) l.push({ i: me, t: g.P.dead.t, by: g.P.dead.by }); g.mates.forEach((m, i) => { if (i !== me && m.dead) l.push({ i, t: m.dead.t, by: m.dead.by || last[i] || '' }); }); return l.filter((q) => q.t <= length() + .1).sort((a, b) => a.t - b.t); };
  function sheets() {
    const l = [{ id: 'damage', name: 'Damage', rows: rows(g.done) }, { id: 'healing', name: 'Healing', rows: rows(heals()), note: !g.H && !(plan.heals || []).length && !G.boss.endless ? 'Nobody else\'s healing is counted in a practice pull.' : '' }], hit = hits();
    l.push({ id: 'taken', name: 'Taken', rows: rows(hit.map(sum), (i) => top(hit[i])) });
    if (g.tank) { const u = g.P.foe >= 0 ? g.P.foe : 0; l.unshift({ id: 'threat', name: 'Threat', rows: rows(raid.map((_, i) => g.tank.threat(u, i))) }); }
    const mine = g.H ? Object.entries(own).sort((a, b) => b[1] - a[1]) : G.live.shares ? G.live.shares().filter((q) => q[1] > 0) : []; if (mine.length) l.push({ id: 'mine', name: 'Yours', rows: mine.map(([name, n]) => ({ name, n })) });
    return l;
  }
  return { sheets, deaths, length };
};
})(globalThis.GAME);
