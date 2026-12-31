// Going back: Ctrl+Z, or the Rewind button, puts the whole fight to 6 seconds earlier. Nothing in a boss's or a spec's file has to know of it.
// The fight isn't copied. What went into it is written down (each step's length, the keys, the presses, the seed of its luck: a few dozen bytes a step), and going back plays all of that again
// from the pull up to that moment, without drawing. So a boss or a spec may keep its state wherever it likes, on two conditions, which hold for Again as well:
//   reset() sets everything back that the fight changes, and only what is in the fight decides it: no clock, nothing drawing has worked out. Math.random is fine, it is seeded in here (but don't keep it under another name while a file loads).
// Whatever is changed from outside a step (whom one has as target, where one faces) is noticed by itself if it is a plain value on g.P.
(function (G) {
'use strict';
const BACK = 6, HOLD = .7, SLOW = .6, KEYS = ['fwd', 'back', 'left', 'right', 'jump'], DEEP = ['press', 'stop', 'tab'];
// One Math.random for good, so that a file which keeps it under another name gets the seeded one too.
const chance = Math.random; let lucky = null; Math.random = () => (lucky ? lucky() : chance());
const plain = (v) => v === null || typeof v !== 'object' && typeof v !== 'function';

// also: { look: the camera, each() = called after each step it goes over again, done() = it is back }. Gives { go(), times: how often, pace(dt): how fast the fight runs just after it }.
G.rewind = (g, also) => {
  const { reset, step, look } = g; let seed = 1, inside = 0, n = 0, dts, ts, ks, cams, notes, seen = {}, hovered, still = 0, back = 0;
  // mulberry32: the same seed, the same luck
  const luck = () => { let t = seed = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const run = (f, ...a) => { if (inside) return f(...a); inside++; lucky = luck; try { return f(...a); } finally { lucky = null; inside--; } };
  const note = (...q) => notes.push([n, ...q]), look1 = () => { const P = g.P, o = {}; for (const k in P) if (plain(P[k])) o[k] = P[k]; return o; };
  // What has changed on the player since the last step ended
  const sync = () => { const P = g.P; let o = null; for (const k in P) if (plain(P[k]) && P[k] !== seen[k] && !(P[k] !== P[k] && seen[k] !== seen[k])) (o = o || {})[k] = P[k]; if (o) { note('P', o); Object.assign(seen, o); } }, seenNow = () => { seen = look1(); };
  const more = (a) => { const b = new a.constructor(a.length * 2); b.set(a); return b; };

  g.reset = () => { if (inside) return reset(); const s = seed = chance() * 4294967296 | 0; n = 0; dts = new Float64Array(8192); ts = new Float32Array(8192); ks = new Uint8Array(8192); cams = new Float32Array(16384); notes = [[0, 'seed', s]]; hovered = undefined; still = back = 0; run(reset); seenNow(); };
  g.step = (dt, keys) => {
    if (inside) return step(dt, keys); sync(); if (n === dts.length) { dts = more(dts); ts = more(ts); ks = more(ks); cams = more(cams); }
    dts[n] = dt; ks[n] = KEYS.reduce((s, k, i) => s | (keys[k] ? 1 << i : 0), 0); cams[n * 2] = also.look.yaw; cams[n * 2 + 1] = also.look.pitch; n++; run(step, dt, keys); ts[n - 1] = g.t; seenNow(); if (g.turn) g.renew(); // a fight at the dummies is over (dummies.js): everything starts over from here, this too
  };
  for (const name of DEEP) { const f = g[name]; if (!f) continue; g[name] = (...a) => { if (inside) return f(...a); if (name === 'press' && a[0] === 'Rewind') return go(); sync(); if (name === 'press' && g.hovered !== hovered) note('over', hovered = g.hovered); note(name, ...a); const o = run(f, ...a); seenNow(); return o; }; g[name].bare = f; }

  const from = () => (g.P.dead ? g.P.dead.t : g.t), can = () => n > 0 && g.over !== 'won';
  g.look = (a) => (a.name === 'Rewind' ? can() ? '' : 'no' : look(a));
  function go() {
    if (inside || !can()) return false; const was = from(), to = was - BACK; let end = n; while (end > 0 && ts[end - 1] > to) end--;
    const over = g.hovered, keys = {}; g.hovered = undefined; notes = notes.filter((q) => q[0] <= end && !(q[0] === end && q[1] !== 'seed')); let i = 0;
    const told = () => { for (; i < notes.length && notes[i][0] === n; i++) { const [, what, ...a] = notes[i]; if (what === 'seed') { seed = a[0]; if (!n && !i) run(reset); } else if (what === 'P') Object.assign(g.P, a[0]); else if (what === 'over') g.hovered = a[0]; else run(g[what].bare, ...a); } };
    try { for (n = 0; n < end; n++) { told(); const k = ks[n]; KEYS.forEach((name, i) => { keys[name] = k >> i & 1; }); run(step, dts[n], keys); also.each(); if (api.probe) api.probe(n + 1); } told(); } finally { g.hovered = over; }
    note('over', hovered = g.hovered); note('seed', seed = chance() * 4294967296 | 0); // from here on luck falls anew
    if (!end) also.look.yaw = g.P.f; else { also.look.yaw = cams[end * 2]; also.look.pitch = cams[end * 2 + 1]; } g.error = null; seenNow(); back++; still = HOLD + SLOW; also.done(); sign(was - g.t); return true;
  }
  const mark = document.createElement('div'); mark.id = 'rewound'; mark.setAttribute('role', 'status'); document.getElementById('hud').append(mark);
  const sign = (s) => { mark.textContent = `${Math.max(1, Math.round(s))} seconds back`; mark.className = ''; void mark.offsetWidth; mark.className = 'on'; };
  const api = { go, can, get times() { return back; }, get size() { return n; }, get seed() { return seed; }, /* for checks */ pace(dt) { if (still <= 0) return 1; still -= dt; return still > SLOW ? 0 : Math.max(.15, 1 - still / SLOW); } }; return api;
};
})(globalThis.GAME);
