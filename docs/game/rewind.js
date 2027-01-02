// Going back: the Rewind button (F4), or Ctrl+Z, puts the whole fight to 6 seconds earlier. Nothing in a boss's or a spec's file has to know of it.
// The fight isn't copied. What went into it is written down (each step's length, the keys, the presses, the seed of its luck: a few dozen bytes a step), and going back plays all of that again
// from the pull up to that moment, without drawing. So a boss or a spec may keep its state wherever it likes, on two conditions, which hold for Again as well:
//   reset() sets everything back that the fight changes, and only what is in the fight decides it: no clock, nothing drawing has worked out. Math.random is fine, it is seeded in here (but don't keep it under another name while a file loads).
// Whatever is changed from outside a step (whom one has as target, where one faces) is noticed by itself if it is a plain value on g.P.
(function (G) {
'use strict';
const BACK = 6, KEYS = ['fwd', 'back', 'left', 'right', 'jump'], DEEP = ['press', 'stop', 'tab', 'change'];
// One Math.random for good, so that a file which keeps it under another name gets the seeded one too.
const chance = Math.random; let lucky = null; Math.random = () => (lucky ? lucky() : chance());
const plain = (v) => v === null || typeof v !== 'object' && typeof v !== 'function';

// also: { look: the camera, from() = it is about to go back, each() = called after each step it goes over again, done() = it is back, late() = may a press still take back the end of a fight at the dummies?, more() = one did }. Gives { go(), times: how often, waiting: the fight stands still until something is pressed, start(), hold(): it stands still from now on in the same way, whatever is pressed, until free(): then a press starts it },
// and for the dummies: over = the fight has ended and stands still, next() = on to the next one.
// A press of an ability starts it by itself; boot.js calls start() for the other keys.
G.rewind = (g, also) => {
  const { reset, step, look } = g; let seed = 1, inside = 0, n = 0, dts, ts, ks, cams, notes, seen = {}, hovered, back = 0, waiting = false, want = null, gone = 0, locked = false, over = false, begun = null /* how the raid played when this try began: g.change */;
  // mulberry32: the same seed, the same luck
  const luck = () => { let t = seed = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const run = (f, ...a) => { if (inside) return f(...a); inside++; lucky = luck; try { return f(...a); } finally { lucky = null; inside--; } };
  const note = (...q) => notes.push([n, ...q]), look1 = () => { const P = g.P, o = {}; for (const k in P) if (plain(P[k])) o[k] = P[k]; return o; };
  // What has changed on the player since the last step ended
  const sync = () => { const P = g.P; let o = null; for (const k in P) if (plain(P[k]) && P[k] !== seen[k] && !(P[k] !== P[k] && seen[k] !== seen[k])) (o = o || {})[k] = P[k]; if (o) { note('P', o); Object.assign(seen, o); } }, seenNow = () => { seen = look1(); };
  const more = (a) => { const b = new a.constructor(a.length * 2); b.set(a); return b; };

  const mark = document.createElement('div'), hint = document.createElement('small'); const ANY = 'Press anything to go on'; hint.textContent = ANY; mark.append('', hint); mark.id = 'rewound'; mark.setAttribute('role', 'status'); document.getElementById('hud').append(mark);
  const start = (quiet) => { if (waiting && !locked) { waiting = false; mark.className = quiet === true ? '' : 'off'; } };
  g.reset = () => { if (inside) return reset(); const s = seed = chance() * 4294967296 | 0; n = 0; dts = new Float64Array(8192); ts = new Float32Array(8192); ks = new Uint8Array(8192); cams = new Float32Array(16384); notes = [[0, 'seed', s]]; hovered = undefined; back = 0; begun = { ...g.how }; waiting = over = locked = false; want = null; hint.textContent = ANY; mark.className = ''; run(reset); seenNow(); };
  g.step = (dt, keys) => {
    if (inside) return step(dt, keys); if (over) return; if (want && g.why(G.ABILITIES[want[0]], want[1]) !== ' ') g.press(...want); sync(); if (n === dts.length) { dts = more(dts); ts = more(ts); ks = more(ks); cams = more(cams); }
    dts[n] = dt; ks[n] = KEYS.reduce((s, k, i) => s | (keys[k] ? 1 << i : 0), 0); cams[n * 2] = also.look.yaw; cams[n * 2 + 1] = also.look.pitch; n++; run(step, dt, keys); ts[n - 1] = g.t; seenNow(); if (g.turn) { if (g.shut()) over = true; else g.renew(); } // a fight at the dummies is over (dummies.js)
  };
  // The press that ends the waiting counts. If only the global cooldown is in its way, it goes off as soon as that is over.
  const first = (name, on) => { start(); const a = G.ABILITIES[name]; if (!a || g.over) return false; if (a.aid && g.H) on = g.H.who(on); if (g.why(a, on) !== ' ') return false; want = [name, on]; return true; };
  // A press just as a fight at the dummies ends: it wasn't over for the player, so it isn't.
  const still = (name, on) => { const a = G.ABILITIES[name]; if (!a || !also.late || !also.late()) return false; if (a.aid && g.H) on = g.H.who(on); if (g.why(a, on)) return false; over = false; g.open(); also.more(); return true; };
  for (const name of DEEP) { const f = g[name]; if (!f) continue; g[name] = (...a) => { if (inside) return f(...a); if (over && a[0] !== 'Rewind' && !(name === 'press' && still(...a))) return; if (name === 'press') { if (a[0] === 'Rewind') return go(); if (locked) return; want = null; if (waiting && first(...a)) return; } sync(); if (name === 'press' && g.hovered !== hovered) note('over', hovered = g.hovered); note(name, ...a); const o = run(f, ...a); seenNow(); return o; }; g[name].bare = f; }

  const from = () => (over ? g.zero + g.time() : g.P.dead ? g.P.dead.t : g.over === 'won' ? g.won : g.t), can = () => n > 0;
  g.look = (a) => (a.name === 'Rewind' ? can() ? '' : 'no' : look(a));
  function go() {
    if (inside || locked || !can()) return false; if (also.from) also.from(); const was = from(), to = was - BACK; over = false; let end = n; while (end > 0 && ts[end - 1] > to) end--;
    const under = g.hovered, keys = {}, set = { ...g.how }; g.hovered = undefined; notes = notes.filter((q) => q[0] <= end && !(q[0] === end && q[1] !== 'seed')); let i = 0;
    const told = () => { for (; i < notes.length && notes[i][0] === n; i++) { const [, what, ...a] = notes[i]; if (what === 'seed') { seed = a[0]; if (!n && !i) { g.change.bare(begun); run(reset); } } else if (what === 'P') Object.assign(g.P, a[0]); else if (what === 'over') g.hovered = a[0]; else run(g[what].bare, ...a); } };
    try { for (n = 0; n < end; n++) { told(); const k = ks[n]; KEYS.forEach((name, i) => { keys[name] = k >> i & 1; }); run(step, dts[n], keys); also.each(); if (api.probe) api.probe(n + 1); } told(); } finally { g.hovered = under; }
    sync(); g.change.bare(set); note('change', set); note('over', hovered = g.hovered); note('seed', seed = chance() * 4294967296 | 0); // from here on luck falls anew
    if (!end) also.look.yaw = g.P.f; else { also.look.yaw = cams[end * 2]; also.look.pitch = cams[end * 2 + 1]; } g.error = null; seenNow(); back++; want = null; gone = (waiting ? gone : 0) + was - g.t; waiting = true; also.done(); mark.firstChild.data = `${Math.max(1, Math.round(gone))} seconds back`; mark.className = 'on'; return true;
  }
  // An ability is being dragged (hud.js)
  const hold = () => { if (locked || over || g.over || g.P.dead) return; if (!waiting) { gone = 0; waiting = true; mark.firstChild.data = 'Paused'; } locked = true; mark.className = 'on'; hint.textContent = 'Drop it on another button to swap, or off the bars to remove it'; }, free = () => { locked = false; hint.textContent = ANY; };
  const api = { go, can, hold, free, get times() { return back; }, get size() { return n; }, get seed() { return seed; }, /* for checks */ get waiting() { return waiting; }, start, get over() { return over; }, next() { over = false; g.renew(); } }; return api;
};
})(globalThis.GAME);
