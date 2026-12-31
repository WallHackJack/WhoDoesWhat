// Chillhowl, Barrow Deeps: what is special about this fight.
REPLAY.setup = (F) => {
'use strict';
const { cl, ease, lerp, env, hash } = REPLAY, { raid, at, units, spot, done, starts, begun, volleys, mean, hurtBy } = F, PI = Math.PI, boss = units[0];

// Boulders: the log only says who was hit. One that hurt nobody lands on the nearest clear floor to whoever stood in front of him.
const face = (t) => boss.at.reduce((a, q) => Math.abs(q[0] - t) < Math.abs(a[0] - t) ? q : a)[3];
const boulders = done('Snowlder Toss').map((t) => { const b = at(boss.g, t), f = face(t); let best = null; raid.forEach((r, i) => { const p = spot(i, t), d = Math.hypot(p.x - b.x, p.z - b.z), a = Math.atan2(-(p.z - b.z), p.x - b.x) - f, off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d > 9 && (!best || off < best.off)) best = { off, x: p.x, z: p.z, d }; }); return Object.assign({ t, land: t + cl(best.d / 16, 1.3, 2.1), hits: [] }, best); });
for (const h of hurtBy('Snowlder Toss')) if (h[2] > 0) { const b = boulders.findLast((q) => q.t < h[0] - .9); if (b) { b.hits.push(h); b.land = h[0]; Object.assign(b, mean(b.hits)); } }
for (const b of boulders) if (!b.hits.length) { const ps = raid.map((_, i) => spot(i, b.land)), o = at(boss.g, b.land); let best = null; for (let r = 0; r < 26 && !best; r += 1) for (let a = 0; a < 6.28; a += .26) { const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (Math.hypot(x, z) > 30 || Math.hypot(x - o.x, z - o.z) < 10 || ps.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue; best = [x, z]; break; } if (best) [b.x, b.z] = best; }
const spikes = volleys('Stalagmite Upheaval', .25, 9.5);
const smash = done('Furious Smash').map((t, i) => Object.assign({ t, s: begun('Furious Smash', t) }, at(boss.g, t))), squall = done('Frigid Squall').map((t, i) => ({ t, e: starts('Furious Smash').find((q) => q > t) || t + 6 })), rime = done('Rime Slam').map((t, i) => ({ t, s: begun('Rime Slam', t) }));
const melee = hurtBy('Melee').map((h) => h[0]).filter((t, i, a) => !i || t - a[i - 1] > .3), tank = raid.findIndex((r) => r.role === 'tank');

// The painted floor again in 3D, laid over the ground and cut to the room.
const carpet = (K, scene, size, ox, oz, edge, draw) => { const T = K.T, k = document.createElement('canvas'), c = k.getContext('2d'); k.width = k.height = 2048; c.scale(2048 / size, 2048 / size); c.translate(size / 2 - ox, size / 2 - oz); c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 360; i++) { const a = i / 180 * PI, d = edge(a); c.lineTo(Math.cos(a) * d, -Math.sin(a) * d); } c.clip(); draw(c); const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const g = new T.PlaneGeometry(size, size); g.rotateX(-PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); m.position.set(ox, .02, oz); m.receiveShadow = true; scene.add(m); };
// Tall things between the camera and the fight sink out of the way, as the engine's own walls do. list: [{ g, a }], a = the angle they stand at.
const sinking = (K, scene, yaw, list) => { let ca = yaw, cd = 90; const eye = K.put(scene, K.box(.01, .01, .01), K.mat('#000000'), 0, -6, 0); eye.castShadow = false; eye.frustumCulled = false; eye.onBeforeRender = (r, s, cam) => { ca = Math.atan2(-cam.position.z, cam.position.x); cd = Math.hypot(cam.position.x, cam.position.z); }; return () => { for (const o of list) o.g.scale.y = lerp(1, .13, ease((Math.cos(o.a - ca) - .1) / .45) * ease((cd - 12) / 12)); }; };
// How far it is from the middle to a circle round (x, z).
const round = (x, z, r) => (a) => { const ux = Math.cos(a), uz = -Math.sin(a), b = x * ux + z * uz; return b + Math.sqrt(Math.max(0, b * b - x * x - z * z + r * r)); };

// The den, from the raid's map: snow between great frozen tree trunks, open to the west and south, and in the east steps up to a stone terrace with the gate behind it.
const ROCK = [60.5,60,59.5,59.5,60.5,61.5,63,58,53,53,51,51,51.5,59.5,64,71,75.5,94,104,104,104,104,104,104,104,104,104,104,104,104,104,100,99.5,94.5,92,89,83,85.5,90,104,101.5,82,69.5,60.5,54,49,45,42,40,38,37,36,35,34.5,34.5,34.5,35,36,37,38,40,42,45,49,54,60.5,62.5,61.5,62.5,62,61.5,61.5], TX0 = -70, TX1 = 16, TZ = 34.8, GATE = -18, trunks = [[1, -36, 9], [52, 18, 11], [32, 23, 6], [-55, 8, 13]];
const den = (a) => { const q = ((a / (2 * PI)) % 1 + 1) % 1 * 72, i = Math.floor(q), ux = Math.cos(a), uz = -Math.sin(a), w = lerp(ROCK[i % 72], ROCK[(i + 1) % 72], q - i); if (uz > .05) { const x = ux / uz * TZ; if (x > TX0 && x < TX1) return Math.min(74 / uz, ux > .01 ? TX1 / ux : 1e9, ux < -.01 ? TX0 / ux : 1e9); } return w; };
const terrace = (c) => { c.save(); const cols = ['#8f959f', '#9aa1ab', '#848a95', '#a3a9b2']; c.fillStyle = '#7f8591'; c.fillRect(TX0 - 2, TZ, TX1 - TX0 + 4, 46); c.strokeStyle = '#3b4250'; c.lineWidth = .35;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const x = TX0 + i * 8 + (j % 2) * 3, z = TZ + 6 + j * 7.4; c.fillStyle = cols[Math.floor(hash(i * 7 + j) * 4)]; c.beginPath(); c.moveTo(x + .3, z + .3); c.lineTo(x + 7.6, z + .5 + hash(i + j) * .6); c.lineTo(x + 7.5, z + 7); c.lineTo(x + .2 + hash(i) * .6, z + 6.9); c.closePath(); c.fill(); c.stroke(); }
  for (let i = 0; i < 3; i++) { c.fillStyle = ['#b5bcc8', '#a4abb8', '#949ba9'][i]; c.fillRect(TX0 - 2, TZ + i * 2, TX1 - TX0 + 4, 2); c.strokeRect(TX0 - 2, TZ + i * 2, TX1 - TX0 + 4, 2); }
  for (let i = 0; i < 70; i++) { c.fillStyle = '#e6f1fccc'; c.beginPath(); c.ellipse(TX0 + hash(i) * 86, TZ + 1 + hash(i + 3) ** 2 * 36, 1 + hash(i + 5) * 3.4, .6 + hash(i + 7) * 1.4, 0, 0, 7); c.fill(); } c.restore(); };

return {
  bars: [0],
  hue: { 'Rime Slam': '#58c8e8', 'Furious Smash': '#ff5a3c', 'Frigid Squall': '#7aa8ff', 'Snowlder Toss': '#d5e4f5' },
  casts: [...rime.map((q) => ({ unit: 0, name: 'Rime Slam', from: q.s, to: q.t })), ...smash.map((q) => ({ unit: 0, name: 'Furious Smash', from: q.s, to: q.t })), ...squall.map((q) => ({ unit: 0, name: 'Frigid Squall', from: q.t, to: q.e, channel: true })), ...boulders.filter((_, i) => !(i % 2)).map((q) => ({ unit: 0, name: 'Snowlder Toss', from: q.t - .5, to: q.t + 1.5 }))],
  marks: squall.map((q) => ({ name: 'Frigid Squall', from: q.t, to: q.e })), // stretches marked on the timeline
  shakes: smash.map((q) => ({ t: q.t, k: 1 })),
  unit: (u) => u.i ? null : { model: 'yeti', acts: [...melee.map((t, i) => ({ act: i % 2 ? 'swipeR' : 'swipeL', t })), ...done('Stalagmite Upheaval').map((t) => ({ act: 'heave', t })), ...rime.map((q) => ({ act: 'slam', t: q.t })), ...boulders.map((q, i) => ({ act: i % 2 ? 'throwL' : 'throwR', t: q.t })), ...squall.map((q) => ({ act: 'roar', t: q.t, to: q.e })), ...smash.map((q) => ({ act: 'smash', t: q.t }))] },
  // how high an enemy is off the ground: he leaps for the Smash
  lift: (u, t) => u ? 0 : smash.reduce((m, e) => Math.max(m, t > e.s + .3 && t < e.t ? 8 * Math.sin((t - e.s - .3) / (e.t - e.s - .3) * PI) : 0), 0),
  tint: (t) => ['#14306e', squall.reduce((a, q) => Math.max(a, env(t, q.t, q.t + 1.2, q.e, q.e + 1.3)), 0) * .3],
  // the room; anything left out keeps its default, which is this snowy den
  room: { door: null, snow: true, edge: den, floor: ['#a3c0e4', '#95b3da', '#87a6cf', '#7998c3'], pool: null, crystals: [.12, .62, 5.95], walls: ['#1c2436', '#2a3448', '#3b475e', '#55637c', '#7483a0'], yaw: 2.35,
    paintFloor: terrace,
    paint(c) { // the trunks: bark in ridges, roots, snow on top; and the front of the gate
      for (const [n, [x, z, r]] of trunks.entries()) { c.fillStyle = '#0a162f66'; c.beginPath(); c.arc(x + 1.2, z + 1.6, r * 1.02, 0, 7); c.fill(); for (const [k, col, dent] of [[1.05, '#1d2c48', .16], [.88, '#2c4166', .1], [.7, '#3f5a86', .08], [.48, '#dcebfb', .1]]) { c.fillStyle = col; c.strokeStyle = '#070d1a'; c.lineWidth = .35; c.beginPath(); for (let j = 0; j <= 60; j++) { const b = j / 60 * 2 * PI, q = r * k * (1 - dent * .5 + dent * Math.pow(Math.abs(Math.sin(b * 3.5 + n)), 2) + (hash(j % 60 + n * 9) - .5) * .05); c.lineTo(x + Math.cos(b) * q, z + Math.sin(b) * q); } c.closePath(); c.fill(); if (k > 1) c.stroke(); } }
      c.fillStyle = '#4a5162'; c.strokeStyle = '#070d1a'; c.lineWidth = .5; c.fillRect(TX0, 66, TX1 - TX0, 9); c.strokeRect(TX0, 66, TX1 - TX0, 9); c.fillStyle = '#e6f1fc'; c.fillRect(TX0 + 1, 69, TX1 - TX0 - 2, 5); c.fillStyle = '#141a28'; c.fillRect(GATE - 6, 65.5, 12, 4); for (const w of [-1, 1]) for (const o of [9, 24]) { c.fillStyle = '#79829a'; c.fillRect(GATE + w * o - 2.5, 63, 5, 5); c.strokeRect(GATE + w * o - 2.5, 63, 5, 5); } },
    dress(scene, K) { const T = K.T, tall = [], st = K.mat('#7c8494', { flatShading: true }), dk = K.mat('#525a6b', { flatShading: true }), sn = K.mat('#e9f3fd', { roughness: .9 }), ice = K.mat('#a9d4f2', { roughness: .25, emissive: '#1d5f92', emissiveIntensity: .5 });
      const bark = [K.mat('#2b3f62', { flatShading: true }), K.mat('#3a5480', { flatShading: true })]; for (const [n, [x, z, r]] of trunks.entries()) { const g = K.group(scene, x, 0, z), h = 22; const geo = new T.CylinderGeometry(r * .62, r * .92, h, 26, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), b = Math.atan2(Z, X), k = .86 + .2 * Math.pow(Math.abs(Math.sin(b * 3.5 + n + p.getY(i) * .03)), 2); p.setX(i, X * k); p.setZ(i, Z * k); } geo.computeVertexNormals(); K.put(g, geo, bark[0], 0, h / 2 - .5, 0); K.put(g, K.rough(K.cyl(r * .6, r * .62, 1.2, 20), .08, 1), sn, 0, h - .2, 0);
        for (let i = 0; i < 7; i++) { const b = (i + hash(i + n) * .5) / 7 * 2 * PI, c1 = Math.cos(b), s1 = Math.sin(b); K.put(g, K.tube([[c1 * r * .6, 5, s1 * r * .6], [c1 * r * .86, 1.8, s1 * r * .86], [c1 * r * 1.12, -.3, s1 * r * 1.12]], [r * .17, r * .15, r * .05], 7), bark[i % 2]); if (i % 2) K.put(g, K.ball(r * .24, .5, r * .2, 12), sn, c1 * r * .8, 2.9, s1 * r * .8, 0, -b, 0); } tall.push({ g, a: Math.atan2(-z, x) }); }
      // steps, terrace and gate
      const L = TX1 - TX0, mid = (TX0 + TX1) / 2, g = K.group(scene, mid, 0, 0); for (let i = 0; i < 3; i++) K.put(g, K.box(L + 4, .7, 44 - i * 2), i % 2 ? st : dk, 0, .3 + i * .7, TZ + 22 + i); for (let i = 0; i < 16; i++) K.put(g, K.box(4.9, .16, 6.6), i % 3 ? st : sn, (hash(i) - .5) * (L - 8), 2.1, TZ + 9 + hash(i + 4) * 18);
      const f = K.group(scene, GATE, 2, 68); K.put(f, K.box(68, 20, 6), dk, 0, 9, 3); K.put(f, K.box(72, 2.4, 9), st, 0, 19.6, 2); K.put(f, K.rough(K.box(71, 1.8, 8.6, 8, 1, 2), .06, 1), sn, 0, 21.4, 2); K.put(f, K.box(11, 14, 1), K.mat('#0d1220'), 0, 6.5, -.4); K.put(f, new T.TorusGeometry(6.4, 1.3, 7, 18, PI), ice, 0, 8, -1); for (const w of [1, -1]) { K.put(f, K.cyl(1.3, 1.6, 8, 8), ice, w * 6.4, 4, -1); for (const o of [13, 27]) { K.put(f, K.box(5, 18, 4), st, w * o, 8.6, -1.4); K.put(f, K.box(6, 1.6, 5), dk, w * o, .6, -1.4); K.put(f, K.rough(K.box(5.4, 1.2, 4.6, 3, 1, 3), .1, 1), sn, w * o, 18, -1.4); } } K.put(f, K.ico(1.8, 0), ice, 0, 15.6, -1); for (let i = 0; i < 17; i++) K.put(f, K.cone(.45, 1.6 + hash(i) * 2.6, 6), ice, (i - 8) * 4.1, 17.4, -2.4, PI, 0, 0);
      const glow = new T.PointLight('#8fd0ff', 420, 40, 1.8); glow.position.set(GATE, 9, 60); scene.add(glow); tall.push({ g: f, a: Math.atan2(-68, GATE) });
      return sinking(K, scene, 2.35, tall); } },
  effects(t, ctx, { marks, glow, dust, ball, chunk, spike, much, label }) {
    const b = ctx.u[0], hx = b.x + Math.cos(b.f) * 2, storm = squall.reduce((a, q) => Math.max(a, env(t, q.t, q.t + 1.2, q.e, q.e + 1.3)), 0);
    // Frigid Squall: a 35 yard whirl that drags everything in, with a Blizzard inside it
    if (storm > .01) {
      for (let i = 0; i < 1500 * much; i++) { const sp = .32 + hash(i) * .3, u = (t * sp + hash(i + .3)) % 1, r = 35 * Math.pow(1 - u, .8) + 1.5, a = hash(i + .6) * 6.283 + u * 4.6 + t * .5, y = .4 + hash(i + .8) * 5 * (1 - u * .5) + u * 2.4, q = Math.min(1, u * 5) * storm; for (let j = 0; j < 2; j++) { const aa = a - j * .035, rr = r + j * .5; dust.put(b.x + Math.cos(aa) * rr, y, b.z + Math.sin(aa) * rr, .34 - j * .1, i % 3 ? '#e9f4ff' : '#9fc4ff', q * (.8 - j * .3)); } }
      for (let i = 0; i < 220; i++) { const u = (t * 1.6 + hash(i + .11)) % 1, r = Math.sqrt(hash(i + .22)) * 33, a = hash(i + .33 + Math.floor(t * 1.6 + hash(i + .11))) * 6.283; glow.put(b.x + Math.cos(a) * r + u * 2, 15 * (1 - u), b.z + Math.sin(a) * r, .5, '#a8d4ff', .55 * storm); }
      marks.put(b.x, b.z, 35, 3, '#7fb2ff', .3 * storm); marks.put(b.x, b.z, 35, 1, '#bcd9ff', .8 * storm, .22);
      for (let i = 0; i < 3; i++) { const u = 1 - (t * .5 + i / 3) % 1; marks.put(b.x, b.z, 35 * u, 1, '#d6e8ff', .5 * storm * Math.min(1, (1 - u) * 4), .5); }
    }
    // Furious Smash: 20 yards, then the snowdrift it leaves until the end
    for (const q of smash) {
      if (t > q.s && t < q.t) marks.put(q.x, q.z, 20, 0, '#ff4a2b', ease((t - q.s) * 6), (t - q.s) / (q.t - q.s));
      const s = t - q.t; if (s >= 0) {
        marks.put(q.x, q.z, 20.4, 2, '#5fc4f0', .72, ease(s * 3) * 1.1, t);
        if (s < 1) { marks.put(q.x, q.z, 27, 4, '#ffffff', 1.2 * (1 - s), ease(s * 1.15)); marks.put(q.x, q.z, 22, 3, '#c9ecff', (.8 * (1 - s))); }
        if (s < 2.2) for (let i = 0; i < 420; i++) { const a = hash(i) * 6.283, v = 6 + hash(i + .2) * 15, r = v * s / (1 + s * .6), y = (3 + hash(i + .5) * 13) * s - 9 * s * s; if (y > -.2) dust.put(q.x + Math.cos(a) * r, y, q.z + Math.sin(a) * r, .5 + hash(i + .6) * 1.1, '#eef6ff', .9 * (1 - s / 2.2)); }
        for (let i = 0; i < 34; i++) { const a = hash(i + q.t) * 6.283 + t * .06, r = Math.sqrt(hash(i + .4)) * 19; dust.put(q.x + Math.cos(a) * r, .7 + Math.sin(t + i) * .3, q.z + Math.sin(a) * r, 5, '#d9efff', .1 * ease(s)); }
      }
    }
    // Rime Slam
    for (const q of rime) { const p = ctx.p[tank]; if (t > q.s && t < q.t) { for (let i = 0; i < 26; i++) { const u = (t * 1.7 + hash(i)) % 1, a = hash(i + .3) * 6.283; glow.put(b.x + Math.cos(b.f) * 2.5 + Math.cos(a) * 3.5 * (1 - u), 9.5 + Math.sin(a) * 2.5 * (1 - u), b.z - Math.sin(b.f) * 2.5 + Math.sin(a * 2) * 2 * (1 - u), .6, '#7fe0ff', u); } glow.put(b.x + Math.cos(b.f) * 2.5, 9.8, b.z - Math.sin(b.f) * 2.5, 5 * ease((t - q.s) / .9), '#4fc3f0', .6); marks.put(p.x, p.z, 3.4, 0, '#59d4ff', .9, (t - q.s) / (q.t - q.s)); }
      const s = t - q.t; if (s >= 0 && s < .9) { marks.put(p.x, p.z, 8, 4, '#a5ecff', 1.2 * (1 - s / .9), ease(s * 1.5)); for (let i = 0; i < 90; i++) { const a = hash(i + q.t) * 6.283, v = 4 + hash(i + .4) * 11; glow.put(p.x + Math.cos(a) * v * s, 1.2 + (2 + hash(i + .6) * 8) * s - 10 * s * s, p.z + Math.sin(a) * v * s, .7, '#9be8ff', 1 - s / .9); } glow.put(p.x, 1.8, p.z, 9 * (1 - s), '#bff2ff', (1 - s / .9)); } }
    // Snowlder Toss
      boulders.forEach((q, i) => { const u = (t - q.t) / (q.land - q.t), o = at(boss.g, q.t);
      if (t > q.t - .6 && u < 1) { const k = cl(u), sx = o.x + Math.cos(b.f) * 1.5, sz = o.z - Math.sin(b.f) * 1.5; ball(i, lerp(sx, q.x, k), lerp(9.5, .8, k) + Math.sin(k * PI) * 9 - (u < 0 ? 3 * cl(-u * 3) : 0), lerp(sz, q.z, k), 1.75 * ease((t - q.t + .6) / .35), t); if (u > 0) { marks.put(q.x, q.z, 5, 0, '#ff5a36', ease((t - q.t) * 5), k); for (let j = 1; j < 14; j++) { const w = k - j * .012; if (w > 0) dust.put(lerp(sx, q.x, w), lerp(9.5, .8, w) + Math.sin(w * PI) * 9 + (hash(j) - .5), lerp(sz, q.z, w) + (hash(j + .5) - .5), 1.8 - j * .08, '#f0f7ff', .4 - j * .025); } } }
      if (!q.hits.length && t > q.land && t < q.land + 1.6) label('Hit nobody', q.x, q.z, t - q.land);
      const s = t - q.land; if (s >= 0 && s < 2.4) { for (let j = 0; j < 18; j++) { const a = hash(j + i * 9) * 6.283, v = 3 + hash(j + .3) * 7, y = (4 + hash(j + .6) * 7) * s - 11 * s * s; chunk(q.x + Math.cos(a) * v * Math.min(s, .95), Math.max(.15, y), q.z + Math.sin(a) * v * Math.min(s, .95), (.25 + hash(j + .8) * .45) * (1 - ease((s - 1.6) / .8)), s < .95 ? s * 8 + j : j); } if (s < 1.1) { marks.put(q.x, q.z, 7, 4, '#ffffff', 1.1 * (1 - s / 1.1), ease(s * 1.6)); for (let j = 0; j < 120; j++) { const a = hash(j) * 6.283, v = 3 + hash(j + .3) * 9; dust.put(q.x + Math.cos(a) * v * s, .4 + (2 + hash(j + .6) * 8) * s - 8 * s * s, q.z + Math.sin(a) * v * s, .7 + hash(j + .1) * 1.2, '#f2f8ff', .8 * (1 - s / 1.1)); } } } });
    // Stalagmite Upheaval: nothing warns of it in the game (Jack), so nothing does here
    for (const q of spikes) { const s = t - q.t; if (s < 0 || s > 2.6) continue; const up = ease(s / .13) * (1 + .15 * Math.exp(-s * 6) * Math.sin(s * 30)) * (1 - ease((s - 1.7) / .8));
      for (let i = 0; i < 11; i++) { const a = i * 2.4 + q.t, r = i ? 1 + (i % 5) * .75 : 0, h = i ? 2 + hash(i + q.t) * 2.4 : 5.6; spike(q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, Math.sin(a) * r * .13, -Math.cos(a) * r * .13, 1 + h * .12, Math.max(.001, h * up)); }
      if (s < .8) { marks.put(q.x, q.z, 6.5, 4, '#cdb0ff', 1.2 * (1 - s / .8), ease(s * 2)); for (let i = 0; i < 60; i++) { const a = hash(i) * 6.283, v = 2 + hash(i + .3) * 6; glow.put(q.x + Math.cos(a) * v * s, (4 + hash(i + .5) * 9) * s - 11 * s * s, q.z + Math.sin(a) * v * s, .55, '#c9b2ff', 1 - s / .8); } } }
  },
};
};
