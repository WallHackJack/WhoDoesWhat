// Gharalis the Abyssal, a rotten six-legged sailback, and Kathris, who has been wearing him.
(function (R) {
'use strict';
const { cl, ease, env } = R, PI = Math.PI;
// Gharalis (Jack: "like a dimetrodon or a dinosaur that looks like a crocodile, with a webbed dorsal fin"): long and low on six stout legs, green above and purple below, a wide bare snout full of teeth,
// horns laid back over the neck, a torn maroon sail between tall spines, and her cold light in his eyes and throat. Drawn after his picture in the game.
R.models.sailback = {
  reach: 13.5, tall: 12.4, scale3d: 1.58, stride: 9.5, idle: 3.307, px: 300,
  rest(t, b) {
    const w = cl(b.v / 5), s = Math.sin(t * 1.9), c = Math.sin(t * .95);
    return { x: 0, y: s * .05, lean: .012 * s, roll: c * .015, neck: -.04 + s * .025, neck2: 0, head: .03 - s * .02, look: c * .1, jaw: .2 + s * .05, tongue: s * .2, sail: 1 + s * .015, tilt: c * .02, tail: c * .5, tailup: .04, step: b.d / 9.5 * PI * 2, walk: w, crouch: 0, lit: 1, wave: t * 1.9 };
  },
  acts: {
    biteL: { times: [-.35, -.15, 0, .1, .32], pose(p, s, len, mix) { mix(p, { x: -.35, neck: .3, neck2: .15, head: .1, look: .5, jaw: 1.15 }, env(s, -.45, -.18, -.12, 0)); mix(p, { x: .55, neck: -.05, neck2: -.08, head: -.04, look: -.3, jaw: 0, roll: .06 }, env(s, -.1, .03, .1, .5)); } },
    biteR: { times: [-.35, -.15, 0, .1, .32], pose(p, s, len, mix) { mix(p, { x: -.35, neck: .3, neck2: .15, head: .1, look: -.5, jaw: 1.15 }, env(s, -.45, -.18, -.12, 0)); mix(p, { x: .55, neck: -.05, neck2: -.08, head: -.04, look: .3, jaw: 0, roll: -.06 }, env(s, -.1, .03, .1, .5)); } },
    // Vicious Bite: the whole beast goes into it, and shakes
    maul: { rank: 3, times: [-.6, -.3, -.08, .05, .25, .45, .7], pose(p, s, len, mix) { mix(p, { x: -.9, lean: .2, y: .3, neck: .35, neck2: .2, head: .15, jaw: 1.45, sail: 1.1, tailup: .3 }, env(s, -.8, -.35, -.12, .02)); mix(p, { x: 1.1, lean: -.03, neck: .05, neck2: -.05, head: 0, jaw: .06, look: Math.sin(s * 26) * .6, roll: Math.sin(s * 26) * .12, tilt: -Math.sin(s * 26) * .12 }, env(s, -.08, .04, .55, 1)); } },
    // Rotting Spit: brings it up for three seconds, then heaves it out over the raid
    gorge: { rank: 2, loop: 1.2, times: [0, 1, 2, 3], pose(p, s, len, mix) { const g = Math.sin(s * 5.236); mix(p, { x: -.4 + g * .15, neck: .12 + g * .1, neck2: -.1 - g * .08, head: -.12 + g * .1, jaw: .5 + g * .25, y: .1 + g * .12, tailup: .15, swell: .6 + g * .4 }, env(s, -.2, .5, len - .12, len + .05)); } },
    spit: { rank: 3, times: [-.05, .1, .3, .55, .9], pose(p, s, len, mix) { const g = Math.abs(Math.sin(s * 9)); mix(p, { x: .5, lean: .12, y: .1, neck: .3, neck2: .15, head: .12 + g * .1, jaw: 1.45, tongue: .7, look: Math.sin(s * 7) * .4, swell: .2 }, env(s, -.1, .06, .8, 1.3)); } },
    scream: { rank: 4, loop: 1.2, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { x: -.3, lean: .24, y: .35, neck: .35, neck2: .2, head: .15, jaw: 1.5 + Math.sin(s * 31.4) * .06, tongue: .6 + Math.sin(s * 26.2) * .2, sail: 1.13 + Math.sin(s * 31.4) * .015, tilt: Math.sin(s * 26.2) * .025, look: Math.sin(s * 5.236) * .22, tailup: .4 }, env(s, -.3, .3, len - .05, len + .45)); } },
    reek: { rank: 2, times: [-.4, -.1, .1, .4, .8], pose(p, s, len, mix) { mix(p, { x: -.5, y: .2, neck: .2, neck2: -.1, head: -.2, jaw: 0, swell: 1 }, env(s, -.7, -.15, -.08, .04)); mix(p, { x: .4, neck: .05, neck2: .05, head: .1, jaw: 1.3, look: Math.sin(s * 6) * .6 }, env(s, -.05, .1, .7, 1.2)); } },
    // she has left him: an empty carcass, and what is dragged up again when she comes back
    limp: { rank: 6, loop: 3, times: [0, 1], pose(p, s, len, mix) { mix(p, { x: 0, y: -1.05, crouch: 1, lean: -.02, roll: .14, neck: -.02, neck2: 0, head: 0, look: .45, jaw: .5, tongue: -.3, sail: .8, tilt: .5, tail: .8, tailup: -.02, walk: 0, lit: 0, swell: 0 }, ease((s + .1) / 1.1) * (1 - ease((s - len + 1.1) / 1.2))); } },
    die: { rank: 9, times: [.1, .5, 1, 1.4], pose(p, s, len, mix) { mix(p, { x: 0, y: -1.1, crouch: 1, lean: -.02, roll: .16, neck: -.02, neck2: 0, head: 0, look: .5, jaw: .6, tongue: -.3, sail: .7, tilt: .7, tail: .8, tailup: -.02, walk: 0, lit: 0, swell: 0 }, ease(s / 1.2)); } },
  },
  // From straight above a sail is a line: in the pictures for 2D it leans over so that one sees it, and his snout is held up a little.
  above: { pose(p) { p.tilt = .86 + (p.tilt || 0) * .3; p.neck = Math.max(p.neck, -.05) + .08; p.head += .12; } },
  build(TH, K) { const { T, V, ball, mat, glowing, group, put, tube, cone, spike, rough } = K, D2 = T.DoubleSide, hash = R.hash, col = (h) => new T.Color(h);
    // Skin with its colors in the shape: dark below, green above, and dark cracks and blotches between the scales
    const dye = (g, low, high, y0, y1, spots = .8) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new T.Color(), l = col(low), h = col(high), d = col('#16261c'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 3.1 + Math.sin(z * 2.7 + y) * 1.7) * Math.cos(y * 3.3 + z * 1.9 + Math.sin(x * 2.3) * 1.3); c.copy(l).lerp(h, ease(cl((y - y0) / (y1 - y0) + n * .16))).lerp(d, spots * ease(cl(1.15 - Math.abs(n) * 5 + Math.max(0, n - .6)))); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const hide = mat('#ffffff', { vertexColors: true, roughness: .75, emissive: '#1a2a10', emissiveIntensity: .35 }), spine = mat('#4e6a4c', { roughness: .55, emissive: '#142012', emissiveIntensity: .4 }), horn = mat('#7c9459', { roughness: .5 }), bone = mat('#cfc09c', { roughness: .55 }), bone2 = mat('#a3916f'), belly = mat('#7d5a52'), tooth = mat('#f6ead6', { roughness: .4 }), claw = mat('#5b3a5e', { roughness: .35 }), flesh = mat('#a4545f'), maw = mat('#2a0c16'), pit = mat('#3a1f1a'),
      web = new T.MeshStandardMaterial({ vertexColors: true, side: D2, roughness: .85, emissive: '#4a1018', emissiveIntensity: .3 }), core = glowing('#22b4ee', .8), eye = glowing('#2fd0ff', 1.8), sac = glowing('#b04de0', .35), PURPLE = '#41395c', GREEN = '#6d824b', MID = '#3c5a3c';
    const root = group(), all = group(root, -.8, 0, 0), body = group(all, 0, 2.12, 0), lights = [core, eye].map((m) => [m, m.emissiveIntensity]), hull = (parent, g, x, y, z, low = PURPLE, high = GREEN, y0 = -1.1, y1 = .9) => put(parent, dye(rough(g, .035, 2.4), low, high, y0, y1), hide, x, y, z);
    // The trunk: shoulders, middle and hips in one long low line, a pale belly near the ground
    hull(body, ball(3.7, 1.35, 1.85, 64), -.3, 0, 0); hull(body, ball(1.75, 1.42, 1.95, 48), 1.75, .05, 0); hull(body, ball(1.6, 1.4, 1.95, 48), -.55, .1, 0); hull(body, ball(1.7, 1.3, 1.75, 48), -2.75, 0, 0); put(body, ball(3.6, .55, 1.5, 24), belly, -.3, -1.05, 0);

    // A sheet of torn skin between two spines: a = [foot, tip], both [x, y]; ragged on top, with a hole here and there
    const sheet = (a, b, hi, seed, holes) => { const s = new T.Shape(), at = (u, h) => { const x = a[0][0] + (b[0][0] - a[0][0]) * u, y = a[0][1] + (b[0][1] - a[0][1]) * u, X = a[1][0] + (b[1][0] - a[1][0]) * u, Y = a[1][1] + (b[1][1] - a[1][1]) * u; return [x + (X - x) * h, y + (Y - y) * h]; }, n = 9, top = [];
      for (let i = 0; i <= n; i++) { const u = i / n, sag = 1 - Math.sin(u * PI) * .2; top.push(at(u, (hi[0] + (hi[1] - hi[0]) * u) * sag * (1 - (i % n ? hash(seed + i * 1.7) * .2 : 0)))); } s.moveTo(...at(0, 0)); s.lineTo(...at(1, 0)); for (let i = n; i >= 0; i--) s.lineTo(...top[i]);
      for (let k = 0; k < holes; k++) { const [x, y] = at(.3 + hash(seed + k * 3.1) * .4, .38 + hash(seed + k * 5.3) * .22), r = .1 + hash(seed + k) * .13, h = new T.Path(); for (let j = 0; j < 7; j++) { const w = -j / 7 * 6.283, q = r * (.7 + hash(seed + j + k * 9) * .7); h[j ? 'lineTo' : 'moveTo'](x + Math.cos(w) * q * .8, y + Math.sin(w) * q * 1.4); } s.holes.push(h); }
      const g = new T.ShapeGeometry(s), p = g.attributes.position, c = new Float32Array(p.count * 3), q = new T.Color(), low = col('#651a34'), high = col('#a3603f'), base = Math.min(a[0][1], b[0][1]), far = Math.max(a[1][1], b[1][1]); for (let i = 0; i < p.count; i++) { q.copy(low).lerp(high, cl((p.getY(i) - base) / (far - base) * 1.15 - .1)); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
    // Spines [foot x, foot y, tip x, tip y] with the skin between them, on `parent`
    const fan = (parent, list, thick, seed, holes = 0, bare = .9) => { list.forEach(([x, y, X, Y], i) => { const k = thick * (.7 + (Y - y) * .1); put(parent, spike([V(x, y - .25, 0), V(x + (X - x) * .3, y + (Y - y) * .38, 0), V(x + (X - x) * .62, y + (Y - y) * .7, 0), V(X, Y, 0)], k), spine); if (i) { const p = list[i - 1], k = put(parent, sheet([[p[0], p[1] - .2], [p[2], p[3]]], [[x, y - .2], [X, Y]], [bare, bare], seed + i * 11, i % 2 ? holes : holes >> 1), web); k.receiveShadow = false; } }); };
    const sail = group(body, 0, 1.05, 0); fan(sail, [[2.75, -.05, 3.5, 1.7], [1.95, .15, 2.95, 3.3], [1.1, .28, 1.75, 5.1], [.2, .32, -.05, 5.45], [-.75, .3, -1.35, 5], [-1.75, .2, -2.75, 3.6], [-2.85, .05, -4, 2.15], [-3.7, -.15, -4.7, 1.25]], .17, 3, 2);

    // Six legs, stout as pillars, standing out from the body; the feet stay on the ground whatever the body does
    const legs = []; for (const [n, x] of [2.15, -.45, -2.95].entries()) for (const s of [1, -1]) { const g = group(all), L = 2; put(g, dye(rough(ball(1.02, 1.15, .88, 26), .06, 2.6), MID, GREEN, -.8, .7), hide, 0, -.35, 0); put(g, dye(tube([[0, -.6, 0], [.1, -1.25, 0], [0, -L, 0]], [.88, .72, .66], 14), PURPLE, MID, -2, -.7), hide);
      const f = group(all); put(f, dye(rough(ball(.85, .4, .72, 18), .05, 3), PURPLE, MID, -.25, .45), hide, .1, .3, 0); for (let i = -1; i < 2; i++) { put(f, ball(.42, .27, .24, 12), belly, .78, .22, i * .42, 0, -i * .28, 0); put(f, ball(.27, .2, .19, 12), claw, 1.13, .2, i * .52, 0, -i * .28, -.15); } f.rotation.y = -s * (n === 2 ? .35 : .18); legs.push({ g, f, x, s, n, L, off: (n + (s > 0 ? 0 : 1)) % 2 * PI, hip: V(), foot: V(), way: V() }); }

    // Skin and long spines folded back along the shoulders
    for (const s of [1, -1]) { const fl = group(body, 2.2, .75, s * 1.45); fl.rotation.set(-s * .85, s * .22, 0); fan(fl, [[.6, -.1, -.1, 1.5], [-.1, 0, -1.7, 2], [-.75, -.1, -2.9, 1.15]], .13, 40 + s, 0, .7); }
    const n1 = group(body, 2.75, -.2, 0); hull(n1, ball(1.25, 1.12, 1.45, 36), .15, 0, 0); put(n1, ball(1.1, .45, 1, 16), belly, .2, -.8, 0); const crop = put(n1, ball(.75, .5, .8), sac, .4, -.72, 0);
    const n2 = group(n1, .8, -.1, 0); hull(n2, ball(1, .98, 1.3, 32), .1, 0, 0); const head = group(n2, .72, 0, 0); head.scale.setScalar(1.12);
    // The skull: a green brow and cheeks behind, and a wide bare snout in front, blunt as a toad's and long as a crocodile's
    hull(head, ball(1.2, .82, 1.3, 40), .3, .22, 0, '#4b5870', GREEN, -.5, .45); put(head, rough(ball(1.45, .56, 1.02, 26), .05, 3), bone, 1.6, .06, 0); put(head, rough(ball(.72, .47, .92, 20), .05, 3), bone, 2.6, -.02, 0); put(head, dye(rough(ball(1.05, .3, .6, 18), .05, 3), GREEN, '#93ab62', 0, .3, .3), hide, 1.15, .5, 0); put(head, ball(1.9, .2, .8, 16), maw, 1.35, -.28, 0); put(head, ball(1.2, .16, .62, 14), core, .95, -.36, 0);
    for (const s of [1, -1]) {
      put(head, dye(rough(ball(.62, .26, .36, 16), .08, 4), MID, '#9db56c', -.1, .2, .3), hide, .95, .72, s * .66, s * .3, s * .1, -.16); put(head, ball(.36, .2, .22, 12), pit, 1.06, .48, s * .82); put(head, ball(.23, .15, .17, 12), eye, 1.16, .48, s * .92);
      put(head, ball(.23, .15, .1, 12), pit, 2.55, .34, s * .5, s * .7, 0, 0); put(head, dye(rough(ball(.75, .6, .4, 16), .06, 3), '#4b5870', MID, -.3, .4), hide, .25, -.2, s * 1.06);
      // horns: two small ones on the brow, a pair reaching far back over the sail's foot, and one out from each cheek
      put(head, spike([V(.75, .8, s * .42), V(.62, 1.5, s * .5), V(.85, 2.05, s * .5)], .17), horn); put(head, spike([V(.2, .75, s * .55), V(-.5, 1.7, s * .85), V(-1.2, 3, s * 1), V(-2, 4.6, s * 1.05)], .27), horn); put(head, spike([V(.1, .3, s * 1.15), V(-.45, .55, s * 1.75), V(-1.05, 1.5, s * 2.05)], .21), horn);
      for (let i = 0; i < 8; i++) { const x = .75 + i * .32, q = [1, 1.5, .9, 1.35, 1, .8, 1.25, .8][i], z = (i < 5 ? .97 : .97 - (i - 4) ** 2 * .05) - .03; put(head, cone(.1, .42 * q, 6), tooth, x, -.28 - .14 * q, s * z, PI + s * .1); }
    }
    const jaw = group(head, .3, -.42, 0); put(jaw, rough(ball(1.55, .3, 1, 24), .05, 3), bone2, 1.25, -.2, 0); put(jaw, rough(ball(.62, .32, .86, 18), .06, 3), bone, 2.45, -.2, 0); put(jaw, ball(1.5, .14, .78, 16), maw, 1.3, .04, 0); put(jaw, dye(rough(ball(.7, .42, 1.12, 16), .06, 3), '#4b5870', MID, -.3, .4), hide, .1, -.1, 0);
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) put(jaw, cone(.095, .36 * (1 + (i % 2) * .4), 6), tooth, .7 + i * .33, .16, s * (.9 - Math.max(0, i - 3) ** 2 * .06)); put(jaw, spike([V(2.6, .02, s * .55), V(2.98, .2, s * .68), V(3.02, .75, s * .72)], .17), tooth); }
    const tongue = group(jaw, .7, .12, 0); put(tongue, tube([[0, 0, 0], [.8, .1, 0], [1.6, .04, 0], [2, -.05, 0]], [.4, .42, .34, .12], 10), flesh);

    // The tail: five joints, the sail going on along it, and pairs of spikes on its sides
    const tail = [], R0 = [1.22, .98, .74, .52, .34, .16]; let at = group(body, -4, -.25, 0); for (let i = 0; i < 5; i++) { const r = R0[i], q = R0[i + 1], L = .98; put(at, dye(tube([[.45, 0, 0], [-L / 2, 0, 0], [-L - .08, 0, 0]], [r * 1.02, (r + q) / 2, q], 16), '#7d6a66', MID, -r * .7, r * .35), hide); const f = group(at); fan(f, [[.12, r * .75, -.5, r + [1.35, 1.1, .95, .9, .8][i]], [-L + .1, q * .8, -L - .55, q + [1.1, .95, .9, .8, .6][i]]], .1, 70 + i * 5, 0, .66); if (i % 2) for (const s of [1, -1]) put(at, spike([V(-.2, r * .35, s * r * .75), V(-.55, r * .75, s * (r + .4)), V(-1.15, r + .45, s * (r + .75))], .13), spine); tail.push({ g: at, f }); at = group(at, -L, 0, 0); } put(at, spike([V(.12, 0, 0), V(-.4, .02, 0), V(-1, .12, 0)], .17), spine);
    const DOWN = V(0, -1, 0), low = 2.12;
    return { root, pose(p) {
      const st = p.step || 0, w = p.walk || 0, cr = p.crouch || 0; body.position.set(p.x || 0, low + (p.y || 0) + Math.abs(Math.sin(st)) * .07 * w, 0); body.rotation.set(p.roll || 0, Math.sin(st) * .035 * w, p.lean || 0); body.updateMatrix();
      n1.rotation.set(0, (p.look || 0) * .4, p.neck || 0); n2.rotation.set(0, (p.look || 0) * .35, p.neck2 || 0); head.rotation.set(0, (p.look || 0) * .4, p.head || 0); jaw.rotation.z = -(p.jaw || 0) * .5; tongue.rotation.set(0, Math.sin((p.wave || 0) * 2) * .1, (p.tongue || 0) * .3);
      sail.scale.y = p.sail || 1; sail.rotation.x = p.tilt || 0; tail.forEach(({ g, f }, i) => { g.rotation.set(0, (p.tail || 0) * .22 * Math.cos(i * .5 - (p.wave || 0) * .5) - Math.sin(st - i * .6) * .07 * w, i ? (p.tailup || 0) * .3 : .1 + (p.tailup || 0) * .4); f.rotation.x = (p.tilt || 0) * .9; f.scale.y = p.sail || 1; });
      for (const l of legs) { const a = st + l.off, go = Math.cos(a) * .75 * w, up = Math.max(0, -Math.sin(a)) * .5 * w; l.hip.set(l.x, -.05, l.s * 1.35).applyMatrix4(body.matrix); l.foot.set(l.x + .12 + go + (l.n - 1) * -.25 * cr, up, l.s * (2.05 + cr * .75)); l.f.position.copy(l.foot); l.f.rotation.z = -up * .5; l.g.position.copy(l.hip); l.way.copy(l.foot).setY(up + .3).sub(l.hip); l.g.scale.set(1, Math.max(.4, l.way.length() / l.L), 1); l.g.quaternion.setFromUnitVectors(DOWN, l.way.normalize()); }
      crop.scale.setScalar(.8 + (p.swell || 0) * .75); sac.emissiveIntensity = .12 + (p.swell || 0) * 1.5; const on = p.lit === undefined ? 1 : p.lit; for (const [m, k] of lights) { m.emissiveIntensity = k * on; m.color.set(on < .5 ? '#1c2b30' : '#22b4ee'); }
    } };
  },
};
// Kathris: a banshee with wind-torn hair, a white collar, a ripped cheek and no feet.
R.models.banshee = {
  reach: 6.1, tall: 11.6, scale3d: 1.42, stride: 12, idle: 3.307, px: 210,
  rest(t, b) {
    const w = cl(b.v / 5), s = Math.sin(t * 1.9), c = Math.cos(t * .95);
    return { y: .75 + s * .16, lean: .05 + .38 * w, bow: 0, turn: c * .05, up: .05, look: 0, jaw: .16 + s * .04, r: .55 + s * .06, l: .55 - s * .06, ro: .75, lo: .75, re: .75, le: .75, claw: .3, hair: .25 + s * .1 + w * .5, blow: s * .12, trail: .12 + w * .42, wave: t * 1.9, flare: 0 };
  },
  acts: {
    clawR: { times: [-.35, -.15, 0, .1, .3], pose(p, s, len, mix) { mix(p, { r: 2.6, ro: .9, re: .8, turn: -.5, claw: .9 }, env(s, -.45, -.2, -.12, .02)); mix(p, { r: 1.1, ro: -.3, re: .1, turn: .6, lean: .32, jaw: .4, claw: .1 }, env(s, -.1, .03, .1, .45)); } },
    clawL: { times: [-.35, -.15, 0, .1, .3], pose(p, s, len, mix) { mix(p, { l: 2.6, lo: .9, le: .8, turn: .5, claw: .9 }, env(s, -.45, -.2, -.12, .02)); mix(p, { l: 1.1, lo: -.3, le: .1, turn: -.6, lean: .32, jaw: .4, claw: .1 }, env(s, -.1, .03, .1, .45)); } },
    // gathers it between her hands, then pushes it out
    bolt: { rank: 2, times: [-1.3, -.7, -.15, .05, .2, .5], pose(p, s, len, mix) { mix(p, { r: 1.75, l: 1.75, ro: -.1, lo: -.1, re: 1.5, le: 1.5, lean: -.14, up: .1, claw: .8, hair: .7, y: 1.1 }, env(s, -1.6, -1.1, -.12, .02)); mix(p, { r: 1.6, l: 1.6, ro: .05, lo: .05, re: 0, le: 0, lean: .4, jaw: .7, claw: 0, hair: 1, trail: .45 }, env(s, -.1, .04, .22, .7)); } },
    // curls up, then throws everything wide
    haunt: { rank: 3, times: [-1.2, -.6, -.1, .1, .4, .9], pose(p, s, len, mix) { mix(p, { r: 1.2, l: 1.2, ro: -.55, lo: -.55, re: 2, le: 2, lean: .35, up: -.35, bow: .3, y: .3, hair: 0 }, env(s, -1.5, -.8, -.1, .06)); mix(p, { r: .35, l: .35, ro: 2, lo: 2, re: .3, le: .3, lean: -.3, up: .45, jaw: .95, hair: 1.15, y: 2, flare: 1, claw: 0 }, env(s, -.08, .1, .55, 1.3)); } },
    whisper: { rank: 2, times: [-.4, -.1, .2, .6], pose(p, s, len, mix) { mix(p, { r: 2.1, ro: .2, re: 1.6, l: 1.5, lo: .35, le: .1, turn: .25, up: -.1, jaw: .4, hair: .8, claw: 0 }, env(s, -.6, -.1, .4, 1)); } },
    // held: a scream with the head thrown back
    wail: { rank: 5, loop: 2.4, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { r: .3, l: .3, ro: 1.95, lo: 1.95, re: .35 + Math.sin(s * 15.7) * .06, le: .35 - Math.sin(s * 15.7) * .06, lean: -.22, bow: -.18, up: .55, jaw: 1, look: Math.sin(s * 5.236) * .14, hair: 1.2 + Math.sin(s * 10.47) * .1, y: 1.9, flare: 1, claw: 0 }, env(s, -.4, .25, len - .1, len + .4)); } },
    // held: both hands haul on the threads she has on people's souls
    tether: { rank: 1, loop: 2.4, times: [0, 1, 2, 3, 4, 5], pose(p, s, len, mix) { const q = Math.sin(s * 2.618); mix(p, { r: 1.45 + q * .3, l: 1.45 - q * .3, ro: .3, lo: .3, re: .7 - q * .45, le: .7 + q * .45, turn: q * .2, up: .3, jaw: .6, hair: .9, y: 1.7 + q * .15, flare: .6, claw: .8 }, env(s, -.3, .7, len - .3, len + .5)); } },
    die: { rank: 9, times: [.1, .35, .6, .9, 1.3], pose(p, s, len, mix) { mix(p, { lean: -.35, up: .7, jaw: 1, r: .4, l: .4, ro: 2, lo: 2, hair: 1.2, y: 2.2 }, env(s, -.05, .25, .4, .9)); mix(p, { y: -2.1, lean: 1.15, bow: .4, up: -.1, r: 2.5, l: 2.2, ro: .5, lo: .7, re: .2, le: .3, hair: -.25, trail: -.3, jaw: .3, flare: .9 }, ease((s - .4) / .95)); } },
  },
  above: { pose(p) { p.up = Math.max(p.up || 0, 0) * .4 + .5; p.ro = Math.max(p.ro, .5); p.lo = Math.max(p.lo, .5); } },
  build(TH, K) { const { T, V, ball, mat, glowing, flat, group, put, plate, tube, cone, spike } = K, D2 = T.DoubleSide;
    const skin = mat('#b4e2e4', { roughness: .5, emissive: '#2a6672', emissiveIntensity: .4 }), shadeS = mat('#35606e'), hairA = mat('#9dbbe8', { emissive: '#30507e', emissiveIntensity: .4 }), hairB = mat('#cfe0ff', { emissive: '#5a7cc0', emissiveIntensity: .5 }), hairC = mat('#6c8fcc', { emissive: '#1c3560', emissiveIntensity: .5 }),
      white = mat('#eef6fb', { side: D2, emissive: '#6fa2b5', emissiveIntensity: .25 }), teal = mat('#5fa9ba', { side: D2, emissive: '#1b5968', emissiveIntensity: .4 }), deep = mat('#2c6a80', { side: D2, emissive: '#0d3440', emissiveIntensity: .5 }), wisp = new T.MeshStandardMaterial({ color: '#8fe6ff', emissive: '#2fa8dc', emissiveIntensity: .9, transparent: true, opacity: .45, side: D2, depthWrite: false }),
      maw = mat('#2a0c14'), tooth = mat('#d9d3b8'), eye = flat('#25d4ff'), gem = glowing('#48e6ff', 1.6), nail = mat('#24404e');
    const root = group(), body = group(root, 0, 3.1, 0);
    // the gown: a bell of long torn strips in three layers, thinning into mist
    const strips = [], hem = (n, r0, len, w, m, y, off) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * 6.283, L = len * (.78 + R.hash(i * 3.1 + n) * .42), g = group(body, Math.cos(a) * r0, y, -Math.sin(a) * r0); g.rotation.y = a; const f = group(g); const q = plate([[-w, 0], [w, 0], [w * 1.75, -L * .55], [w * 1.2, -L * .72], [w * .9, -L * .93], [w * .25, -L * .74], [-w * .3, -L], [-w * .9, -L * .7], [-w * 1.75, -L * .58]], .05); put(f, q, m, 0, 0, 0, 0, Math.PI / 2, 0); strips.push({ f, i, a, k: n }); } };
    hem(9, .5, 2.9, .3, wisp, -.2, .3); hem(10, .55, 2.75, .32, deep, .05, .5); hem(11, .62, 2.35, .31, teal, .15, 0); hem(9, .66, 1.7, .32, white, .22, .5);
    const chest = group(body, 0, .15, 0);
    put(chest, ball(.62, .85, .6), teal, 0, .5, 0); put(chest, ball(.78, .72, .82), white, .02, 1.25, 0); put(chest, ball(.5, .62, .4), teal, .42, 1.05, 0); put(chest, ball(.3, .5, .2), white, .68, 1.1, 0);
    put(chest, new T.TorusGeometry(.62, .09, 8, 24), gem, 0, .12, 0, Math.PI / 2); put(chest, ball(.16, .2, .16, 10), gem, .86, 1.42, 0);
    // the stiff white collar standing round her neck
    for (const s of [1, -1]) { put(chest, plate([[0, 0], [.75, .1], [1.25, 1.15], [.62, .95], [.1, .75]], .07), white, -.35, 1.6, s * .28, s * -.5, s * -.35 + (s > 0 ? 0 : 0), .12); put(chest, plate([[0, 0], [.9, .15], [.5, 1.25], [-.1, .9]], .07), white, -.62, 1.55, s * .1, s * .15, s * 1.15, 0); }
    put(chest, new T.CylinderGeometry(.21, .3, .7, 12), skin, .12, 2.02, 0, 0, 0, -.15);
    const head = group(chest, .22, 2.72, 0);
    put(head, ball(.54, .74, .5), skin, 0, .06, 0); put(head, ball(.34, .38, .31), skin, .24, -.34, 0); put(head, spike([V(.47, .2, 0), V(.66, .02, 0), V(.72, -.17, 0), V(.5, -.2, 0)], .085), skin);
    for (const s of [1, -1]) {
      put(head, ball(.19, .15, .17, 14), shadeS, .4, .1, s * .22, 0, 0, s * 0); put(head, ball(.13, .085, .12, 12), eye, .49, .1, s * .225, s * -.3);
      put(head, plate([[0, 0], [.4, .2], [.36, .25], [0, .06]], .04), shadeS, .52, .2, s * .08, 0, s > 0 ? -1.15 : 1.15, 0);
      put(head, ball(.13, .1, .13, 10), skin, .36, -.13, s * .33); put(head, ball(.13, .17, .05, 10), maw, .24, -.4, s * .29);
      put(head, cone(.13, .75, 7), skin, -.1, .06, s * .75, s * 1.25, 0, s * .1);
    }
    const jaw = group(head, .2, -.36, 0); put(jaw, ball(.32, .2, .25), skin, .13, -.17, 0); put(jaw, ball(.13, .16, .11), skin, .32, -.27, 0); put(jaw, ball(.24, .13, .16), maw, .24, -.01, 0); for (let i = 0; i < 6; i++) { put(jaw, cone(.03, .12, 5), tooth, .45 - Math.abs(i - 2.5) * .05, 0, (i - 2.5) * .05); put(head, cone(.03, .12, 5), tooth, .62 - Math.abs(i - 2.5) * .05, -.32, (i - 2.5) * .05, Math.PI); }
    // hair: a great mane blown back and up, in locks that move by themselves
    put(head, ball(.62, .55, .6), hairA, -.18, .25, 0); const locks = [];
    for (let i = 0; i < 34; i++) { const u = i / 33, row = i % 3, a = (u - .5) * 3.5, g = group(head, -.18, .28, 0), L = 1.55 + R.hash(i + .4) * 1.05 - Math.abs(a) * .12, z = Math.sin(a), y = Math.cos(a); g.rotation.x = 0; put(g, spike([V(-.1, y * .3, z * .4), V(-.45 - row * .12, y * (.85 - row * .15) + .1, z * .95), V(-1.1 - row * .2, y * (1.1 - row * .32) + .15, z * 1.32), V(-.85 * L - row * .3, y * (1.5 - row * .5) * L * .55, z * L * .86)], .27 - row * .02), [hairA, hairB, hairC][(i + row) % 3]); locks.push({ g, i }); }
    const arm = (s) => { const a = group(chest, .02, 1.62, s * .72); put(a, ball(.34, .3, .36), white, 0, .02, s * .06); put(a, tube([[0, 0, 0], [0, -.55, 0], [0, -1.05, 0]], [.2, .17, .14]), skin); put(a, ball(.24, .42, .24), teal, 0, -.4, 0);
      const e = group(a, 0, -1.05, 0); put(e, tube([[0, 0, 0], [0, -.5, 0], [0, -.95, 0]], [.14, .13, .1]), skin); const sl = []; for (let i = 0; i < 6; i++) { const g = group(e, 0, -.1, 0); g.rotation.y = i / 6 * 6.283; put(g, plate([[-.13, 0], [.13, 0], [.34, -.95], [.08, -.75], [-.1, -1.25], [-.3, -.85]], .04), i % 2 ? white : teal, .13, 0, 0, 0, Math.PI / 2, 0); g.children[0].rotation.order = 'YXZ'; g.children[0].rotation.x = -.3; sl.push(g); }
      const h = group(e, 0, -1.02, 0), fs = []; put(h, ball(.15, .17, .17, 12), skin); for (let i = 0; i < 4; i++) { const f = group(h, i ? .05 : .1, -.08, (i - 1.5) * .1); put(f, tube([[0, 0, 0], [.05, -.25, 0], [.02, -.48, 0]], [.05, .045, .03], 6), skin); put(f, cone(.045, .32, 6), nail, .02, -.6, 0, Math.PI); f.rotation.x = -(i - 1.5) * .22; fs.push(f); } return { a, e, fs }; };
    const AR = arm(1), AL = arm(-1);
    return { root, pose(p) {
      body.position.y = 3.1 + (p.y || 0); body.rotation.set(0, 0, -(p.lean || 0)); chest.rotation.set(0, p.turn || 0, -(p.bow || 0)); head.rotation.set(0, p.look || 0, p.up || 0); jaw.rotation.z = -(p.jaw || 0) * .75; jaw.position.y = -.4 - (p.jaw || 0) * .16;
      for (const q of locks) q.g.rotation.set(Math.sin((p.wave || 0) + q.i) * .05, 0, -(p.hair || 0) * .55 + .1 + Math.sin((p.wave || 0) + q.i * 1.7) * .06);
      for (const q of strips) q.f.rotation.z = .3 + (p.flare || 0) * .34 + Math.sin((p.wave || 0) + q.i * 1.9 + q.k) * .08 - Math.cos(q.a) * (p.trail || 0);
      AR.a.rotation.set(-(p.ro || 0), 0, p.r || 0); AL.a.rotation.set(p.lo || 0, 0, p.l || 0); AR.e.rotation.z = p.re || 0; AL.e.rotation.z = p.le || 0; for (const A of [AR, AL]) for (const f of A.fs) f.rotation.z = (p.claw || 0);
    } };
  },
};
})(globalThis.REPLAY);
