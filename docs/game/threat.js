// A boss whose tank loses their threat: whom he goes for then, and how the raid gets him back. For any boss's file (amethrax.js uses it):
//   const threat = g.threat = G.threat(g, { ...kit, keep, busy, main });   in its sim(); kit = what sim.js gives it
//     keep(x, z, m) = its own; busy(t): he is casting and stands still; main(): the tank who has him when nothing has happened (the log's)
//   reset() in its reset(); lead(t, p) at the end of where(): moves and turns p while he is after somebody; tick(t) in its tick().
//   chase() among its dangers(): tanks run after him.
//   threat.lose(from, { prey, room }): the tank's threat is gone now. prey = whom the log says he went for (or -1), room = seconds until the next time, if that is known.
//   threat.who = the raider he is loose on, or -1. threat.holder() = whom he looks at: that raider, or whichever tank has him.
// There is no table of threat (the player as a tank has one: tank.js, g.tank, and then nothing here runs). Whom he picks is luck, leaning on the damage done so far. What drops threat (SLIP) is a chance to be left alone:
// pressed while he comes, he picks somebody else; pressed shortly before, he may not pick that one at all. Teammates do it too.
// From three Amethrax kills: he swings at the next one 1.2 to 2.4 seconds after, for about 2,000 on cloth or leather, then every 2 seconds. Taunt came every 8 seconds, Growl every 10, 1 in 12 missed. A lone tank had him back after 0.8 to 3.8 seconds.
// The chances in SLIP, how much damage counts and what a tank does without a taunt are guesses.
(function (G) {
'use strict';
const SLIP = { Feint: .65, Cower: .65, Disengage: .65, Fade: .75, Shadowmeld: .85, Vanish: 1, 'Feign Death': .95, Invisibility: 1 }, BEFORE = 6; // pressed up to so many seconds before he looks for somebody
const OWN = { Rogue: ['Feint', 10], Hunter: ['Feign Death', 30], Priest: ['Fade', 30], Druid: ['Cower', 10] }; // what teammates have for it: name, cooldown
// What a tank wins him back with: name, cooldown, how near. The first is the taunt proper; the others are for when it is on cooldown or missed, or, with one tank and the next loss coming before the taunt is back, instead of it.
const TOOLS = { Warrior: [['Taunt', 8, 30], ['Mocking Blow', 120, 12], ['Challenging Shout', 600, 18]], Druid: [['Growl', 10, 30], ['Challenging Roar', 600, 18]], Paladin: [['Hand of Reckoning', 8, 30], ['Righteous Defense', 15, 40]] };
const SWING = 2000, EVERY = 2, RUN = 12, NEAR = 8.5, TIRED = 7; // TIRED: so long without any of those, and the tank has him back by hitting him

G.threat = (g, { wound, wrong, living, pos, tell, flawless, keep, busy, main }) => {
  const { me, F } = g, raid = F.raid, tanks = raid.map((r, i) => i).filter((i) => raid[i].role === 'tank'), T = { who: -1 }, far = (i) => Math.hypot(pos(i).x - g.boss.x, pos(i).z - g.boss.z), rnd = (a, b) => a + Math.random() * (b - a);
  let q, has, at, used, pressed, struck; // at: where he is while he isn't on the log's way
  T.reset = () => { q = null; has = -1; at = null; used = {}; pressed = null; T.who = -1; };
  g.hears.push((kind, o) => { if (kind !== 'press' || !SLIP[o.name] || g.tank) return; pressed = { name: o.name, t: g.t }; if (T.who === me) slip(me, o.name); });
  const own = (i) => (raid[i].cls === 'Druid' && raid[i].spec !== 'Feral' ? null : OWN[raid[i].cls]);
  const free = (i, name) => g.t >= ((used[i] || {})[name] || -99), spend = (i, name, cd) => { (used[i] = used[i] || {})[name] = g.t + cd; };
  // Whom he goes for: not a tank, not somebody hidden
  function pick(not = -1) {
    const l = g.targets().filter((i) => i !== not && !tanks.includes(i) && !(i === me && (g.P.stealth || g.P.spared > g.t))); if (!l.length) return -1; const all = l.reduce((s, i) => s + g.done[i], 0) / l.length || 1, w = l.map((i) => .12 + (g.done[i] / all) ** 1.5); let r = Math.random() * w.reduce((a, b) => a + b, 0); return l[w.findIndex((n) => (r -= n) <= 0)] ?? l[0];
  }
  function go(i) {
    T.who = i; q.hits = 0; q.next = Math.max(q.next, g.t + 1); q.slip = null; if (i < 0) return;
    if (i === me) { tell({ me: true, word: 'He is after you', name: 'Threat', big: true }); const n = struck = { n: 0 }; g.asked('Aggro', { to: g.t + 6, one: true, ok: () => n.n < 2 }); }
    else { const o = own(i); if (o && free(i, o[0]) && (flawless || Math.random() < .5)) q.slip = g.t + rnd(.5, 1.3); tell({ mate: i, word: 'Aggro', name: 'Threat' }); }
  }
  function slip(i, name) {
    const ok = Math.random() < SLIP[name], say = (word) => tell(i === me ? { me: true, word, name, big: true } : { mate: i, word, name }); if (!ok) { say(`${name} failed`); return; } say(name); const k = pick(i); if (k >= 0) go(k); else if (i === me) back(); }
  const back = (i = main(), name) => { has = i; T.who = -1; q = null; if (name) tell({ mate: i, word: name, name, big: true }); };
  T.holder = () => (T.who >= 0 ? T.who : has >= 0 && living().includes(has) ? has : main());
  T.lose = (from, { prey = -1, room = 99 } = {}) => {
    if (g.tank) { g.tank.lose(0); return; } const t = g.t, was = T.holder(), l = living().filter((i) => tanks.includes(i)); q = { t, next: t + rnd(1.2, 2.4), room, was, ready: {} };
    // the one who has just been thrown needs a moment longer than the other
    for (const i of l) q.ready[i] = t + (flawless ? rnd(.9, 2.2) : rnd(.9, 3.4)) + (i === from && l.length > 1 ? 1.6 : 0);
    if (prey < 0 || !living().includes(prey) || tanks.includes(prey)) prey = pick(); if (prey === me && pressed && t - pressed.t < BEFORE && Math.random() < SLIP[pressed.name]) { tell({ me: true, word: pressed.name, name: pressed.name }); prey = pick(me); } go(prey);
  };
  // The tank who had him takes him back from the other one once their own taunt is ready, so that they don't both carry wounds.
  function swap(t) { const m = main(); if (has < 0 || has === m || !living().includes(m)) { has = -1; return; } const [name, cd, r] = (TOOLS[raid[m].cls] || TOOLS.Warrior)[0]; if (t > T.at + 2.5 && free(m, name) && far(m) < r) { spend(m, name, cd); if (Math.random() > 1 / 12) { tell({ mate: m, word: name, name }); has = -1; } } }
  T.tick = (t) => {
    if (g.tank || g.over === 'won') return; if (!q) { if (has >= 0) swap(t); return; }
    if (T.who >= 0 && !living().includes(T.who)) go(pick()); const w = T.who; if (q.slip && t >= q.slip) { const [name, cd] = own(w); q.slip = null; spend(w, name, cd); slip(w, name); }
    // his blows
    if (T.who >= 0 && t >= q.next && !busy(t) && far(T.who) < NEAR + 2.5) { q.next = t + EVERY; q.hits++; const i = T.who, n = SWING * rnd(.85, 1.15);
      if (i === me) { const P = g.P, melee = G.spec.role === 'melee', luck = P.buffs.Evasion ? .75 : melee ? .2 : .06; if (P.spared > t || Math.random() < luck) tell({ me: true, word: 'Dodge', name: 'Melee' }); else { struck.n++; wound(n, 'Melee', true); } }
      else if (Math.random() < (raid[i].role === 'melee' ? .2 : .06)) tell({ mate: i, word: 'Dodge', name: 'Melee' }); else wrong(i, n / (g.H ? Math.min(6500, raid[i].max) : raid[i].max), 'Melee', true); }
    // the tanks
    const l = tanks.filter((i) => living().includes(i)); if (!l.length) return; for (const i of l) { if (t < q.ready[i]) continue; const all = TOOLS[raid[i].cls] || TOOLS.Warrior, can = all.filter(([n, , r]) => free(i, n) && far(i) < r), spare = l.length === 1 && can.length > 1 && q.t + q.room < t + all[0][1] - .5, o = spare ? can[1] : can[0]; if (!o) { if (t > q.t + TIRED && far(i) < 14 || t > q.t + TIRED + 3) { back(i); return; } continue; }
      spend(i, o[0], o[1]); g.mates[i].last = t; if (Math.random() < 1 / 12) { tell({ mate: i, word: `${o[0]} missed`, name: o[0] }); q.ready[i] = t + 1.5; continue; } T.at = t; back(i, o[0]); return; }
  };
  // For its dangers(): the tanks run after him
  T.chase = () => (g.tank || T.who < 0 || !q || g.t < q.t + 1.6 ? [] : tanks.filter((i) => i !== me).map((i) => ({ q: g.boss, r: 18, bad: [i], only: i, anyhow: true })));
  // Where he is while he is after somebody: beside the log's way, there and back at a run
  T.lead = (t, p) => {
    if (g.tank || !used) return p; const w = T.who >= 0 && q && t > q.t + .4 ? pos(T.who) : null, dt = g.dt || 0; if (!at && w) at = { x: g.boss.x, z: g.boss.z };
    if (at) { const [tx, tz] = w ? [w.x, w.z] : [p.x, p.z], dx = tx - at.x, dz = tz - at.z, d = Math.hypot(dx, dz), k = busy(t) ? 0 : Math.min((w ? RUN : RUN * 1.25) * dt, Math.max(0, d - (w ? NEAR * .7 : 0))); let x = at.x + dx / (d || 1) * k, z = at.z + dz / (d || 1) * k; if (w) [x, z] = keep(x, z, 4);
      const n = Math.hypot(x - at.x, z - at.z); T.d += n; at.x = p.x = x; at.z = p.z = z; p.v = n / (dt || 1); if (!w && d - k < .05) at = null; } if (T.d) p.d = (p.d || 0) + T.d;
    const f = T.holder(); if (!busy(t) && (w || has >= 0) && f >= 0) { const a = Math.atan2(-(pos(f).z - p.z), pos(f).x - p.x); T.f = T.f === undefined ? p.f : T.f; T.f = REPLAY.turn(T.f, a, Math.min(1, dt * 7)); p.f = T.f; } else if (T.f !== undefined) { T.f = REPLAY.turn(T.f, p.f, Math.min(1, dt * 7)); if (Math.abs(Math.atan2(Math.sin(T.f - p.f), Math.cos(T.f - p.f))) < .05) T.f = undefined; else p.f = T.f; }
    return p;
  };
  const again = T.reset; if (!g.holder) g.holder = (u = 0) => (g.tank ? g.tank.holder(u) : T.holder()); T.reset = () => { again(); T.d = 0; T.f = undefined; T.at = -99; }; return T;
};
})(globalThis.GAME = globalThis.GAME || {});
