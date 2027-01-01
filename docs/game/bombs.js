// Abilities aimed at a place on the floor, and the bombs anybody can have on their bars (G.KIT in specs.js). Read for every spec, right after caster.js.
// An ability with aim: { far, r } (yards): its button, or its key, puts a circle on the floor under the mouse; a click or the same key again lets it go there, Escape or a right click takes it back (G.aimer, called by boot.js).
//   g.press(name, { x, z }) does the same without a mouse; without a place it goes to the target. cast, moves: as in caster.js. use(g, points, { x, z }).
// Another spec's spell can use it as it is: only `aim` is needed.
//
// The numbers, from 110 throws and 80 sapper charges in the raids' logs of Dec 26 to 30, and the cooldowns as github.com/wowsims/forever has them from the game's files:
//   Dynamite: cast in 1 second, no global cooldown, 30 yards, all within 5 yards, 340 to 460 (417 on average with the raid's debuffs up), about 15 yards a second through the air.
//   Sapper: at once, no global cooldown, all within 10 yards, 450 to 750 (553 on average, after what is resisted), and 375 to 625 to oneself (419 on average).
//   Both crit about one time in seven for half as much again. All bombs wait a minute after any of them, the sapper five minutes after itself.
// Guesses: that both end stealth, and that a bomb on the floor doesn't reach what flies.
(function (G) {
'use strict';
const CRIT = .15, FLY = 15, SAPPER = 'Goblin Sapper Charge', dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// Round a spec's rules, as caster.js does it
G.bombs = (g, s, rules) => {
  const air = [], bursts = []; let n = 0;
  const spot = (on) => { if (on && typeof on === 'object') return on; const u = g.F.units[g.P.foe]; return u && g.up(u) ? g.state(u, g.t) : { x: g.P.x + Math.cos(g.P.f) * 10, z: g.P.z - Math.sin(g.P.f) * 10 }; };
  const blow = (name, at, r, hit, wide) => { const l = g.foes().filter((u) => !g.high(u.i) && dist(g.state(u, g.t), at) < r + u.reach * .85); if (l.length && !g.fighting()) g.begin(); for (const u of l) { const big = Math.random() < CRIT + G.sure(g.P); s.deal(u.i, hit * (1 - wide + Math.random() * wide * 2) * (big ? 1.5 : 1), name, { big }); } };
  g.bombs = {
    air, bursts, spot,
    toss(name, on) { const P = g.P, q = spot(on), d = dist(P, q); g.act(); air.push({ name, t: g.t, to: g.t + Math.max(.15, d / FLY), fx: P.x, fy: P.y, fz: P.z, x: q.x, z: q.z, far: d, n: n++ }); },
    sapper() { const P = g.P; g.act(); g.show(); bursts.push({ t: g.t, x: P.x, z: P.z, r: 10, n: n++ }); g.shake = { at: g.now, k: .7 }; blow(SAPPER, { x: P.x, z: P.z }, 10, 553, .25); s.wound(419 * (.75 + Math.random() * .5), SAPPER); },
  };
  return {
    ...rules,
    reset(P) { air.length = bursts.length = n = 0; if (rules.reset) rules.reset(P); },
    why(a, on) { if (a.aim) { if (g.marching()) return 'Not yet'; if (!(on && on.any) && dist(g.P, spot(on)) > a.aim.far) return 'Out of range'; } return rules.why ? rules.why(a, on) : ''; },
    tick(t, dt) {
      for (let i = air.length; i--;) { const q = air[i]; if (t < q.to) continue; air.splice(i, 1); bursts.push({ t, x: q.x, z: q.z, r: 5, n: q.n }); if (!g.over) blow(q.name, q, 5, 417, .15); }
      while (bursts.length && t - bursts[0].t > 2) bursts.shift(); if (rules.tick) rules.tick(t, dt);
    },
  };
};

// ---- what one sees of them ----
const FIRE = ['#fff6d0', '#ffd64a', '#ff8f24', '#d9421a', '#6d5a53'], TAU = Math.PI * 2;
G.bombView = (g, { scene, marks, glow, dust }) => {
  const T = THREE, { hash, cl, lerp, ease } = REPLAY, sticks = [];
  const stick = () => { const o = new T.Group(), red = new T.MeshStandardMaterial({ color: '#d8281c', roughness: .6 }), paper = new T.MeshStandardMaterial({ color: '#f2dfae', roughness: .8 }), put = (a, b, h, m, x, y, z) => { const q = new T.Mesh(new T.CylinderGeometry(a, b, h, 8), m); q.position.set(x, y, z); o.add(q); }; for (const [x, z] of [[-.17, -.1], [.17, -.1], [0, .2]]) put(.17, .17, 1.05, red, x, 0, z); put(.4, .4, .2, paper, 0, 0, 0); put(.04, .04, .4, paper, 0, .7, 0); scene.add(o); return o; };
  const ring = (x, z, r, style, color, a, k) => marks.put(x, z, r, style, color, a, k, 0, { y: G.ground(x, z) + .05 });
  function draw(t) {
    const q = g.aiming; if (q) { const c = q.bad ? '#ff3a2a' : '#7dff8a'; ring(q.x, q.z, q.r, 1, c, .95, .28); ring(q.x, q.z, .5, 1, c, .9, .6); if (q.bad) ring(g.P.x, g.P.z, q.far, 1, c, .35, 0); }
    sticks.forEach((o) => { o.visible = false; });
    g.bombs.air.forEach((b, i) => { const at = (s) => { const k = cl((s - b.t) / (b.to - b.t)); return [lerp(b.fx, b.x, k), lerp(b.fy + 2.2, G.ground(b.x, b.z) + .4, k) + Math.sin(k * Math.PI) * (1.6 + b.far * .12), lerp(b.fz, b.z, k)]; }, [x, y, z] = at(t), o = sticks[i] || (sticks[i] = stick()); o.visible = true; o.position.set(x, y, z); o.rotation.set(t * 9 + b.n, b.n, t * 7); glow.put(x, y + .6, z, 1.1, '#ffb43c', .9); for (let j = 1; j < 8; j++) { const s = t - j * .022; if (s < b.t) break; const [X, Y, Z] = at(s); dust.put(X, Y + .3, Z, .35 + j * .05, '#8d8580', .3 * (1 - j / 8)); } ring(b.x, b.z, 5, 1, '#ff8f24', .5, .08); });
    for (const b of g.bombs.bursts) {
      const s = t - b.t, big = b.r > 6, last = big ? 1.5 : .9, h = (n) => hash(b.n * 17.3 + n * 1.91), y = G.ground(b.x, b.z); if (s < 0 || s > last) continue; const u = s / last;
      if (s < .15) { const f = 1 - s / .15; glow.put(b.x, y + 1.6, b.z, b.r * 1.5, FIRE[1], f); glow.put(b.x, y + 1.6, b.z, b.r * .8, '#ffffff', f); }
      if (s < .5) ring(b.x, b.z, b.r, 4, FIRE[1], 1 - s / .5, ease(s / .4)); if (s < .6) ring(b.x, b.z, b.r, 3, FIRE[2], (1 - s / .6) * .8);
      for (let j = 0, N = big ? 46 : 20; j < N; j++) { const a = j * 2.4 + h(j), o = (1 - (1 - u) ** 3) * b.r * (.15 + .8 * h(j + 40)), up = .5 + h(j + 80) * 1.2 + u * (big ? 5 : 2.6) * h(j + 20), k = 1 - u ** 1.6, c = FIRE[Math.min(4, Math.floor(u * 4 + h(j + 9)))], x = b.x + Math.cos(a) * o, z = b.z + Math.sin(a) * o; if (u < .55) glow.put(x, y + up, z, (big ? 2.3 : 1.7) * k, c, .75 * (1 - u / .55)); dust.put(x, y + up + .4, z, (big ? 1.6 : 1.1) * k, '#6d5f58', .5 * k * Math.min(1, u * 5)); }
      for (let j = 0, N = big ? 30 : 14; j < N; j++) { const a = h(j + 100) * TAU, w = 3 + h(j + 130) * b.r, Y = 1 + s * (6 + 7 * h(j + 160)) - 14 * s * s; if (Y > 0) glow.put(b.x + Math.cos(a) * s * w, y + Y, b.z + Math.sin(a) * s * w, .6 * (1 - u), j % 3 ? '#ffb43c' : '#ffffff', 1 - u); }
    }
  }
  return { draw };
};

// ---- aiming with the mouse ----
// take(name): a button was pressed: true = that was for aiming, nothing else to do. let() = let it go at the mouse, off() = take it back, on = one is being aimed, update() once a frame.
G.aimer = (g, view) => {
  let name = '', mx = innerWidth / 2, my = innerHeight / 2; addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, true); addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; }, true);
  const api = {
    get on() { return !!name; }, off() { name = ''; g.aiming = null; },
    update() { if (!name) return; if (g.P.dead || g.over) return api.off(); const { far, r } = G.ABILITIES[name].aim, [x, z] = view.pick(mx, my); g.aiming = { x, z, r, far, bad: dist(g.P, { x, z }) > far }; },
    let() { const n = name; api.update(); const q = g.aiming; if (!q) return; const at = { x: q.x, z: q.z }; if (!q.bad) api.off(); g.press(n, at); }, // too far off: it says so, and one can go on aiming
    take(n) { const a = G.ABILITIES[n]; if (name && name === n) { api.let(); return true; } api.off(); if (!a || !a.aim || g.over) return false; const no = g.why(a, { any: true }); if (no && no !== ' ') return false; name = n; api.update(); return true; },
  };
  return api;
};
})(globalThis.GAME = globalThis.GAME || {});
