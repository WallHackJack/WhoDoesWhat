// Elder Tangleclaw: an old furbolg shaman, blue-grey fur, a dark muzzle, bone and gold round his neck, vines through his claws.
// With him: four horned totems, the Raging Rumblers (rock adds) and the crown of a water bubble.
(function (R) {
'use strict';
const { ease, cl, env, hash } = R, PI = Math.PI;
const swing = (a, b) => ({ times: [-.32, -.18, -.08, .02, .12, .28], pose(p, s, len, mix) { mix(p, a, env(s, -.36, -.14, -.1, .02)); mix(p, b, env(s, -.09, .02, .1, .4)); } });
R.models.elder = {
  reach: 6.6, tall: 11.5, scale3d: 1.42, stride: 9, idle: 3.307, grow: 1.42, show2d: 1.45, px: 264,
  rest(t, b) {
    const walk = cl(b.v / 4), ph = b.d * .68, br = Math.sin(t * 1.9);
    return { y: Math.abs(Math.sin(ph)) * .22 * walk, lean: .14 + .16 * walk, bow: .14, breath: br * .016, twist: Math.sin(ph) * .12 * walk, look: Math.sin(t * .95) * .08, up: .2 + br * .03, jaw: .16 + br * .04, r: .3 - Math.sin(ph) * .75 * walk, l: .3 + Math.sin(ph) * .75 * walk, re: .6, le: .6, ro: .28, lo: .28, step: Math.sin(ph) * .75 * walk, sway: Math.sin(t * .95) * .02, spark: 0 };
  },
  acts: {
    swipeL: swing({ l: 1.7, lo: 1.1, le: .8, twist: .6 }, { l: 1.2, lo: -.25, le: .2, twist: -.6, lean: .34, jaw: .5 }),
    swipeR: swing({ r: 1.7, ro: 1.1, re: .8, twist: -.6 }, { r: 1.2, ro: -.25, re: .2, twist: .6, lean: .34, jaw: .5 }),
    // Chain Lightning: paws apart in front of him while it gathers, then both thrust out
    gather: { rank: 2, loop: 1.2, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { r: 1, l: 1, ro: .5, lo: .5, re: .3 + Math.sin(s * 15.7) * .06, le: .3 - Math.sin(s * 15.7) * .06, lean: -.06, bow: 0, up: .3, jaw: .45, look: 0, spark: 1, twist: Math.sin(s * 5.236) * .08 }, env(s, -.1, .5, len - .15, len)); } },
    bolt: { rank: 3, times: [-.12, .03, .14, .32], pose(p, s, len, mix) { mix(p, { r: 1.65, l: 1.65, ro: -.05, lo: -.05, re: 0, le: 0, lean: .42, up: .1, jaw: .8, spark: 1 }, env(s, -.12, .02, .16, .5)); } },
    // Summon Totem and Totemic Resurgence: both paws up, then into the ground
    summon: { rank: 4, times: [-.75, -.45, -.15, .03, .25, .55], pose(p, s, len, mix) { mix(p, { lean: -.2, bow: -.12, r: 2.8, l: 2.8, re: .4, le: .4, ro: .25, lo: .25, up: .55, jaw: .85, spark: .8 }, env(s, -.95, -.4, -.12, 0)); mix(p, { y: -.8, lean: .72, bow: .2, r: 1, l: 1, re: .1, le: .1, ro: .35, lo: .35, jaw: .6, spark: 1 }, env(s, -.1, .03, .35, .85)); } },
    die: { rank: 9, times: [.1, .3, .5, .7, .9, 1.1, 1.35], pose(p, s, len, mix) { const k = ease(s / 1.3); mix(p, { y: -1.7, lean: 1.38, r: 2.2, l: 1.8, re: .3, le: .5, ro: .6, lo: .7, jaw: .6, up: .5, step: .1, bow: .1, breath: 0, sway: 0, twist: 0, spark: 0 }, k * k); } },
  },
  above: { pose(p) { p.up = Math.min(1.1, (p.up || 0) * .4 + .45 + (p.lean || 0)); p.jaw = Math.max(.35, p.jaw || 0); }, model(y) { y.root.traverse((q) => { if (q.isMesh && y.tone.has(q.material.color.getHexString())) q.material.color.set('#8fb4d6'); }); y.ears.forEach((e, i) => { e.scale.setScalar(1.7); e.rotation.x = (i ? -1 : 1) * 1.3; e.rotation.z = .5; }); } },
  build(TH, K) { const { T, V, fur, ball, mesh, spike, mat, glowing, group, put, tube, cone, cyl, plate, rough, ico, ring } = K;
  const main = '#9dbad6', pale = '#dce9f4', deep = '#7896b8', slate = mat('#474a5a', { roughness: .6 }), nose = mat('#1d1d27', { roughness: .3 }), ivory = mat('#efe0b8', { roughness: .45 }), gold = mat('#d8a63a', { metalness: .45, roughness: .35 }), maw = mat('#d2521a', { roughness: .6, emissive: '#5a1604', emissiveIntensity: .6 }), throat = mat('#3a0d08'), tongue = mat('#f08030', { roughness: .4 }), eye = glowing('#7fe4ff', 2), hide = mat('#6b4128', { roughness: .9 }), vine = mat('#4f8f35', { roughness: .8 }), leaf = mat('#7cc04a', { side: 2 }), red = mat('#a53a2c', { roughness: .85, side: 2 });
  const root = new T.Group(), body = group(root, 0, 3, 0), tone = new Set(['9dbad6', '7896b8']);
  body.add(fur(ball(1.55, 1.35, 1.55), .5, deep)); put(body, ring(1.72, .2), hide, 0, .35, 0, PI / 2, 0, 0).scale.set(1, 1, 1.4); put(body, ico(.4, 0), gold, 1.85, .3, 0);
  put(body, plate([[-.75, 0], [.75, 0], [.6, -1.9], [0, -2.3], [-.6, -1.9]], .1), red, 1.75, .1, 0, 0, PI / 2, 0); put(body, plate([[-.3, 0], [.3, 0], [.22, -1.4], [-.22, -1.4]], .1), gold, 1.88, -.1, 0, 0, PI / 2, 0);
  const chest = group(body, .1, .8, 0);
  const trunk = fur(ball(1.7, 1.95, 2, 30), .6, main); trunk.position.set(.3, 1.15, 0); chest.add(trunk);
  const hump = fur(ball(1.55, 1.35, 2.15, 30), .85, deep, 12, 7); hump.position.set(-.25, 2.3, 0); chest.add(hump);
  const bib = fur(ball(.85, 1.2, 1.15, 18), .6, pale, 9, 8); bib.position.set(1.35, 1, 0); chest.add(bib);
  // what an elder wears: straps, beads and teeth round the neck, feathers down his back
  for (let i = 0; i < 13; i++) { const a = (i - 6) * .3, x = .45 + Math.cos(a) * 1.95, z = Math.sin(a) * 2.35, y = 1.72 - Math.cos(a) * .5; if (i % 2) put(chest, ico(.24, 1), gold, x, y, z); else { const q = put(chest, spike([V(0, 0, 0), V(.12, -.45, 0), V(.38, -.85, 0)], .19), ivory, x, y, z); q.rotation.y = -a; } }
  for (let i = -2; i < 3; i++) { const q = put(chest, plate([[0, 0], [.3, -.5], [.24, -1.6], [0, -2.2], [-.24, -1.6], [-.3, -.5]], .05, true), i % 2 ? red : ivory, -1.7, 2.9 - Math.abs(i) * .25, i * .62); q.rotation.set(0, PI / 2, 0); q.rotateX(-.55); q.rotateZ(i * .16); put(chest, ico(.2, 1), gold, -1.75, 2.95 - Math.abs(i) * .25, i * .62); }
  // head: long muzzle, open mouth, tall ears
  const head = group(chest, 1.7, 2.4, 0); head.add(fur(ball(1.02, .92, 1, 22), .32, main, 9)); const brow = fur(ball(.72, .42, .72, 18), .3, '#e6f0f7', 8); brow.position.set(.28, .62, 0); head.add(brow);
  const ruff = fur(ball(.8, 1.15, 1.35, 20), .8, pale, 10, 7); ruff.position.set(-.6, -.1, 0); head.add(ruff);
  put(head, ball(.95, .42, .55), slate, 1.12, .1, 0, 0, 0, -.1); put(head, ball(.62, .3, .4), slate, 1.5, .24, 0); put(head, ball(.26, .24, .34), nose, 2.06, .22, 0);
  const ears = [1, -1].map((s) => { const e = group(head, -.15, .72, s * .72); e.rotation.set(s * .5, 0, .15); const o = put(e, cone(.38, 1.35, 8), slate, 0, .5, 0); o.scale.x = .5; const f = put(e, cone(.24, 1.05, 8), mat('#a9a1b5'), .1, .46, 0); f.scale.x = .5; put(e, ring(.13, .045, 14), gold, .1, .1, s * .32); return e; });
  for (const s of [1, -1]) { put(head, ball(.34, .12, .3, 12), slate, .82, .56, s * .45, s * .4, 0, -.2); put(head, ball(.13, .11, .14, 10), eye, .92, .42, s * .44); for (const [x, h] of [[1.9, .55], [1.45, .4], [1.05, .32]]) put(head, cone(.1, h, 7), ivory, x, -.24 - h * .3, s * (.34 + (1.9 - x) * .16), PI, 0, 0); }
  const jaw = group(head, .45, -.28, 0); put(jaw, ball(.92, .26, .5), slate, .62, -.22, 0); put(jaw, ball(.8, .14, .4), maw, .62, -.06, 0); put(jaw, ball(.55, .1, .2), tongue, .72, .06, 0); put(head, ball(.4, .3, .4), throat, .55, -.2, 0);
  for (const s of [1, -1]) for (const [x, h] of [[1.36, .62], [1, .36], [.7, .3]]) put(jaw, cone(.1, h, 7), ivory, x, h * .35, s * (.28 + (1.36 - x) * .2));
  const beard = fur(ball(.42, .5, .4, 14), .6, pale, 8, 7); beard.position.set(.35, -.55, 0); jaw.add(beard);
  const sparks = [];
  const arm = (s) => {
    const a = group(chest, .35, 2.05, s * 1.95), up = fur(ball(.78, 1.25, .78), .5, deep); up.position.y = -.8; a.add(up); put(a, ring(.86, .13), hide, 0, -1.15, 0, PI / 2, 0, 0);
    const el = group(a, 0, -1.85, 0), lo = fur(ball(.88, 1.2, .88), .55, main); lo.position.y = -.7; el.add(lo); for (const y of [-1.25, -1.5]) put(el, ring(.86, .12), y < -1.3 ? gold : hide, 0, y, 0, PI / 2, 0, 0);
    const coil = []; for (let i = 0; i < 14; i++) coil.push([Math.cos(i * 1.05) * 1.22, -.05 - i * .15, Math.sin(i * 1.05) * 1.22]); put(el, tube(coil, [.12, .1, .05], 6), vine); for (let i = 1; i < 14; i += 2) put(el, plate([[0, 0], [.2, .22], [0, .62], [-.2, .22]], .03, true), leaf, coil[i][0] * 1.08, coil[i][1], coil[i][2] * 1.08, hash(i) * 2, i * 2, .8);
    const hand = group(el, 0, -2, 0); put(hand, ball(.7, .55, .78), slate);
    for (let i = 0; i < 4; i++) { const t = i > 2, z = t ? -s * .72 : (i - 1) * .48; put(hand, ball(.2, .42, .2, 9), slate, t ? .1 : .4, -.4, z, 0, 0, .35); put(hand, spike([V(0, 0, 0), V(.2, -.6, 0), V(.62, -1.15, 0)], .17), ivory, t ? .15 : .5, -.65, z); }
    const sp = put(hand, ico(.55, 0), glowing('#8fe2ff', 3), .7, -1, 0); sp.castShadow = false; sparks.push(sp); return { a, el };
  };
  const leg = (s) => { const l = group(body, -.1, -.5, s * .95), th = fur(ball(.85, 1.15, .82), .5, deep); th.position.y = -.75; l.add(th); put(l, ball(.95, .38, .64), slate, .35, -2.12, 0); for (let i = -1; i < 2; i++) put(l, cone(.13, .5, 7), ivory, 1.3, -2.2, i * .38, 0, 0, -1.6); return l; };
  const AR = arm(1), AL = arm(-1), LR = leg(1), LL = leg(-1);
  return { root, tone, ears, pose(p, t = 0) {
    body.position.y = 3 + (p.y || 0); body.rotation.set(p.sway || 0, 0, -(p.lean || 0)); chest.rotation.set(0, p.twist || 0, -(p.bow || 0)); chest.scale.setScalar(1 + (p.breath || 0)); head.rotation.set(0, p.look || 0, p.up || 0); jaw.rotation.z = -(p.jaw || 0);
    AR.a.rotation.set(-(p.ro || 0), 0, p.r || 0); AR.el.rotation.z = p.re || 0; AL.a.rotation.set(p.lo || 0, 0, p.l || 0); AL.el.rotation.z = p.le || 0; LR.rotation.z = (p.step || 0) + (p.lean || 0) * .8; LL.rotation.z = -(p.step || 0) + (p.lean || 0) * .8;
    sparks.forEach((q, i) => { q.visible = p.spark > .05; q.scale.setScalar(Math.max(.01, p.spark || 0) * (.8 + .3 * Math.sin(t * 31 + i * 2))); q.rotation.set(t * 9, t * 13, i); });
  } };
  },
};

// The totems: one carving, four elements. A face on both sides, so no camera only sees its back.
const totem = (c, light, top) => ({
  reach: 2.7, tall: 6.8, scale3d: 1.25, still: true, px: 150, idle: 2,
  rest: (t) => ({ up: 1, spin: t * PI, glow: 1 + Math.sin(t * PI) * .2, tip: 0, sink: 0, puff: 0 }),
  acts: {
    rise: { rank: 3, times: [.05, .2, .35, .5], pose(p, s) { const k = cl(s / .5); p.up = s < 0 ? .02 : .02 + .98 * ease(k) * (1 + .18 * Math.sin(k * PI)); p.glow = 2; } },
    pulse: { rank: 2, times: [-.25, 0, .15, .35], pose(p, s, len, mix) { mix(p, { puff: 1, glow: 2.4 }, env(s, -.4, 0, .08, .5)); } },
    die: { rank: 9, times: [.05, .25, .45, .7], pose(p, s) { const k = cl(s / .7); p.tip = k * k * 1.45; p.glow = 1 - k; p.sink = k * .25; } },
  },
  build(TH, K) { const { T, V, mat, glowing, group, put, plate, spike, cyl, cone, ball, ico, ring, rough, box } = K;
    const wood = mat('#94704a', { roughness: .9 }), dark = mat('#5b412b', { roughness: .95 }), pale = mat('#c9a06c', { roughness: .85 }), horn = mat('#d9c08c', { roughness: .5 }), band = mat('#6e4a2c'), lit = glowing(light, 1.8), hue = mat(c, { roughness: .6 }), stone = mat('#6d6a68', { flatShading: true });
    const root = new T.Group(), g = group(root), glow = [lit];
    for (let i = 0; i < 7; i++) { const a = i * .9; put(root, rough(ico(.42 + (i % 3) * .1, 1), .2), stone, Math.cos(a) * 1.15, .15, Math.sin(a) * 1.15); }
    put(g, rough(cyl(.72, .9, 3.6, 14), .035, 5), wood, 0, 1.8, 0); put(g, cyl(.86, .78, .5, 14), pale, 0, 3.6, 0); put(g, cyl(.95, .95, .18, 14), hue, 0, 3.92, 0); put(g, cyl(1, .92, .24, 14), hue, 0, .42, 0);
    for (const s of [1, -1]) { // the carved face, front and back
      const f = group(g); f.rotation.y = s > 0 ? 0 : PI; put(f, box(.42, .26, 1.35), dark, .66, 3.05, 0, 0, 0, -.2); put(f, box(.5, 1.05, .34), pale, .72, 2.5, 0, 0, 0, .12); put(f, ball(.26, .22, .36), pale, .98, 2.02, 0); put(f, box(.3, .3, .95), dark, .72, 1.6, 0); for (const z of [-.3, 0, .3]) put(f, cone(.1, .28, 5), horn, .88, 1.68, z, PI, 0, 0);
      for (const z of [-.36, .36]) put(f, ball(.1, .13, .2, 10), lit, .78, 2.78, z); put(f, ring(.42, .055, 24), lit, .93, .98, 0, 0, PI / 2, 0); put(f, box(.05, .7, .07), lit, .93, .98, 0); put(f, box(.05, .07, .7), lit, .93, .98, 0);
    }
    for (const s of [1, -1]) { // horns up, plank wings out
      put(g, spike([V(0, 3.45, s * .7), V(0, 3.4, s * 1.45), V(0, 4, s * 1.95), V(0, 4.95, s * 1.75)], .36), horn); put(g, ring(.36, .1, 14), band, 0, 3.42, s * 1.05, 0, 0, 0); put(g, ring(.31, .08, 14), hue, 0, 3.6, s * 1.62, .8, 0, 0);
      for (let i = 0; i < 4; i++) { const q = put(g, plate([[0, -.16], [1.35 - i * .2, -.24], [1.5 - i * .2, 0], [1.35 - i * .2, .24], [0, .16]], .1), i % 2 ? hue : pale, 0, 2.35 - i * .34, s * .6); q.rotation.y = -s * PI / 2; q.rotateZ(.45 - i * .24); }
    }
    const crown = group(g, 0, 4.25, 0); top(K, crown, lit, hue);
    return { root, pose(p) { g.scale.set(1 + (p.puff || 0) * .1, Math.max(.01, p.up), 1 + (p.puff || 0) * .1); root.rotation.z = -(p.tip || 0); g.position.y = -(p.sink || 0) * 2; crown.rotation.y = p.spin || 0; crown.scale.setScalar(1 + (p.puff || 0) * .6); for (const m of glow) m.emissiveIntensity = 1.8 * p.glow; } };
  },
});
R.models.earth = totem('#4f9a34', '#7dff4e', ({ put, ico, cone, rough }, g, lit, hue) => { put(g, rough(ico(.55, 1), .2), hue); for (let i = 0; i < 5; i++) put(g, cone(.2, .9, 5), lit, Math.cos(i * 1.257) * .45, .3, Math.sin(i * 1.257) * .45, Math.sin(i * 1.257) * .5, 0, -Math.cos(i * 1.257) * .5); });
R.models.fire = totem('#c23a1c', '#ff6a22', ({ put, cone, ball }, g, lit, hue) => { put(g, ball(.7, .22, .7), hue, 0, -.1, 0); put(g, cone(.42, 1.5, 7), lit, 0, .7, 0); for (let i = 0; i < 5; i++) put(g, cone(.24, .95, 6), lit, Math.cos(i * 1.257) * .42, .4, Math.sin(i * 1.257) * .42, Math.sin(i * 1.257) * -.3, 0, Math.cos(i * 1.257) * .3); });
R.models.water = totem('#2f78c4', '#58c4ff', ({ put, ball, ring }, g, lit, hue) => { put(g, ball(.5, .5, .5, 16), lit, 0, .35, 0); put(g, ring(.85, .09, 24), lit, 0, .35, 0, PI / 2 + .35, 0, 0); put(g, ring(.85, .07, 24), hue, 0, .35, 0, PI / 2 - .5, .3, 0); });
R.models.wind = totem('#8a55cf', '#d59bff', ({ put, tube, ball }, g, lit, hue) => { for (let k = 0; k < 3; k++) { const q = []; for (let i = 0; i < 9; i++) { const a = i * .5 + k * 2.094, r = .2 + i * .1; q.push([Math.cos(a) * r, -.1 + i * .14, Math.sin(a) * r]); } put(g, tube(q, [.05, .14, .03], 6), k ? lit : hue); } });

// Raging Rumbler: loose rocks held together by nothing but a bad temper. No legs: layered torso, shoulders, belly stones and rubble all float apart, two flames on a small head, steel bracers round a glowing band.
R.models.rumbler = {
  reach: 2.7, tall: 5.6, scale3d: 1.15, stride: 8, px: 120, idle: 1.53,
// hands up, a hard bob, leaning into the way it goes; t counts the beat, two to a turn
  rest(t, b) { const w = cl(b.v / 3), a = t * 2.053 + b.d * PI / 8, q = a * 2; return { t: a, bob: Math.abs(Math.sin(a)) * .8 + Math.sin(a * 4) * .08, roll: Math.sin(q) * .11, r: 2.25 + Math.sin(q) * .3, l: 2.25 + Math.sin(q + 2.2) * .3, rl: Math.sin(q + .9) * .35, ll: Math.sin(q + 3.1) * .35, out: .12, lean: .08 + w * .17, twist: Math.sin(q + .6) * .16, up: 0, drag: Math.sin(q) * .15 * w, fall: 0 }; },
  acts: {
    hit: { times: [-.2, -.05, .05, .25], pose(p, s, len, mix) { mix(p, { r: 3, l: 2.8, lean: -.2, bob: 1.1 }, env(s, -.35, -.13, -.09, 0)); mix(p, { r: .95, l: .85, lean: .45, bob: 0 }, env(s, -.08, .02, .1, .4)); } },
    // it gathers itself from rubble, and ends as rubble
    rise: { rank: 3, times: [.05, .2, .35, .55, .75], pose(p, s) { p.fall = 1 - cl(s / .85); } },
    die: { rank: 9, times: [.05, .2, .35, .55, .8], pose(p, s) { p.fall = cl(s / .7); } },
  },
  // seen from above: arms reaching forward, more air between the rocks, darker stone
  above: { pose(p) { p.up = 1; p.r = Math.max(1.1, p.r - .6); p.l = Math.max(1.1, p.l - .6); }, model(y) { y.spread.k = 1; ['#8f7a5c', '#76634a', '#5e4e3a'].forEach((c, i) => y.rock[i].color.set(c)); } },
  build(TH, K) { const { T, group, put, rough, ico, ball, cyl, cone, mat, glowing } = K, rock = ['#c79a66', '#ad8252', '#8f6a43'].map((c) => mat(c, { flatShading: true, roughness: .95 })), steel = mat('#566070', { flatShading: true, metalness: .35, roughness: .5 }), rivet = mat('#a3adba', { roughness: .4 }), band = mat('#ff7a1c', { emissive: '#ff4a08', emissiveIntensity: .95 }), flame = mat('#ff9a2e', { emissive: '#ff5a0c', emissiveIntensity: 1.3 }), eye = glowing('#ffe9a0', 2.6);
    const root = new T.Group(), g = group(root), bits = [], lights = [], spread = { k: 0 }; g.scale.setScalar(.62);
    // a slab: a flat many-sided stone, wider at one end
    const slab = (dx, h, dz, top, n, salt) => { const q = new T.CylinderGeometry(top, 1, h, n, 1).toNonIndexed(), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = .88 + hash(Math.round(Math.atan2(Z, X) * 9) + salt + (Y > 0 ? 3 : 0)) * .24; p.setXYZ(i, X * dx * k, Y + Math.sin(Z * 2 + salt) * .06, Z * dz * k); } q.computeVertexNormals(); return q; };
    const lump = (x, y, z, salt) => { const q = rough(ico(1, 1), .2, 2.1 + salt * .37); q.scale(x, y, z); return q; };
    // a stone that floats on its own: up and down a little, and to the ground when it all falls apart
    const stone = (par, geo, m, x, y, z, low = .4, rx = 0, ry = 0, rz = 0) => { const h = group(par, x, y, z); put(h, geo, m, 0, 0, 0, rx, ry, rz); bits.push({ h, par, x, y, z, low, i: bits.length }); return h; };
    const chest = group(g, 0, 4.4, 0);
    { const h = stone(chest, slab(1, .72, 1.35, 1.25, 9, 1), rock[1], 0, -.85, 0, .5); put(h, slab(1.25, .68, 1.8, 1.08, 9, 2), rock[0], .05, .6, 0, 0, .2); put(h, slab(1.3, .62, 1.95, .92, 9, 3), rock[1], 0, 1.17, 0, 0, -.1); put(h, slab(1.15, .55, 1.7, .62, 9, 4), rock[0], -.05, 1.68, 0); }
    stone(chest, slab(.62, .4, .9, 1.25, 7, 5), rock[2], .1, -1.75, 0, .3); stone(chest, slab(.42, .28, .6, 1.2, 7, 6), rock[1], 0, -2.3, 0, .2); stone(chest, lump(.34, .24, .38, 7), rock[2], .05, -2.85, .05, .25);
    for (const s of [1, -1]) stone(chest, lump(.8, .52, .8, s > 0 ? 1 : 2), rock[s > 0 ? 0 : 1], -.1, 1.75, s * 2.1, .5, -s * .35).wide = s * .72; stone(chest, lump(.2, .16, .2, 4), rock[1], -.7, 2.5, 1.3, .15); stone(chest, lump(.17, .15, .19, 5), rock[2], .4, -2, 1.5, .15);
    const head = stone(chest, lump(.5, .42, .54, 3), rock[0], .5, 2.2, 0, .4); for (const s of [1, -1]) { lights.push(put(head, ball(.13, .1, .13, 8), eye, .45, .1, s * .22)); const f = put(head, cone(.2, 1.2, 5), flame, -.1, .85, s * .3, 0, 0, .16); f.castShadow = false; lights.push(f); }
    // an arm hangs in the air beside the body: upper block, bracer, a long heavy fist
    const arm = (s) => { const a = group(g, .25, 5.1, s * 3); stone(a, slab(.82, 1.15, .8, .66, 7, 8), rock[0], 0, -.1, 0, .6, 0, 0, .3); const c = stone(a, cyl(.92, .98, .32, 6), steel, 0, -.86, 0, 1); put(c, cyl(.98, .9, .32, 6), steel, 0, -.92, 0); lights.push(put(c, cyl(.86, .86, .66, 6), band, 0, -.46, 0)); for (const y of [0, -.92]) for (let i = 0; i < 6; i++) put(c, ico(.13, 0), rivet, Math.cos(i * 1.047 + .5) * .98, y, Math.sin(i * 1.047 + .5) * .98);
      stone(a, slab(.9, 1.3, .88, .98, 7, 9), rock[1], .08, -2.8, 0, .6, 0, .2, .14); stone(a, slab(.66, 1.05, .7, 1.25, 7, 10), rock[2], .35, -4.05, 0, .45, 0, 0, .32); return a; };
    const AR = arm(1), AL = arm(-1), drag = group(g); [[.85, .5, .75, 11, 1, .3, .25, 1.05], [.75, .62, .8, 12, 2, -.55, .3, -.75], [.55, .4, .5, 13, 0, .85, .2, -.55], [.3, .22, .3, 14, 1, -1.2, .15, .5]].forEach(([x, y, z, n, m, X, Y, Z]) => stone(drag, lump(x, y, z, n), rock[m], X, Y, Z, Y));
    // how far each stone floats over until it touches the next one, in the order they were made; every one keeps its own time
    const ARM = [[0, -.35, 0], [0, .3, 0], [0, .7, 0], [-.15, .85, 0]], TO = [[0, -.3, 0], [-.1, .75, 0], [.1, .55, 0], [0, .65, 0], [.1, -.65, -.8], [.1, -.65, .8], [.5, -.8, .7], [-.2, 1.2, -.2], [-.4, -.75, 0], ...ARM, ...ARM, [-.2, .1, -.8], [.9, 0, 1], [-1.1, .1, -.2], [1.2, .15, .5]];
    const drift = (q, A) => { const n = spread.k || hash(q.i * 3 + 1) > .5 ? 2 : 1, w = Math.sin(A * n + q.i * 2.4), k = w > 0 ? w * w * (3 - 2 * w) * .85 : w * .22; return TO[q.i].map((d, j) => d * k + Math.sin(A * 2 + q.i * (1.9 + j * .8)) * .1); };
    return { root, rock, spread, pose(p) { const F = p.fall || 0, w = 1 - ease(F), lift = p.bob || 0;
      chest.position.y = 4.4 + lift * w; chest.rotation.set((p.roll || 0) * w, (p.twist || 0) * w, -(p.lean || 0) * w); for (const [a, s, r, up] of [[AR, 1, p.r, p.rl], [AL, -1, p.l, p.ll]]) { a.position.set(.25 + spread.k * .3, 5.1 + (lift * .9 + (up || 0) - .5) * w, s * (3 + spread.k * 1.1)); a.rotation.set(-s * (p.out || 0) * w, 0, r * w); } drag.position.x = (p.drag || 0) * w; head.rotation.z = (p.up || 0) * .75;
      for (const q of bits) { const f = ease(cl(F * 1.35 - (q.i % 5) * .07)), [dx, dy, dz] = drift(q, p.t || 0), a = q.i * 2.1, out = q.par === drag ? .25 : .75; q.h.position.set(q.x + dx * (1 - f) + Math.cos(a) * f * out, q.y + dy * (1 - f) + (q.low - (q.par === drag ? 0 : q.par.position.y) - q.y) * f, q.z + (dz + (q.h.wide || 0) * spread.k) * (1 - f) + Math.sin(a) * f * out); if (q.h !== head) { const e = q.i ? 1 - f : 0; q.h.rotation.set(Math.sin(a) * f * .6 + Math.sin((p.t || 0) * 2 + q.i) * .13 * e, Math.sin((p.t || 0) * 2 + q.i * 2) * .16 * e, Math.cos(a) * f * .6); } }
      for (const l of lights) l.scale.setScalar(Math.max(.01, 1 - F * 1.3)); } };
  },
};
// The water round somebody's feet: the bubble itself is an effect, since pictures from above can't be seen through.
R.models.bubble = {
  reach: 3.1, tall: 6.6, scale3d: 1, still: true, px: 130, idle: 1.5,
  rest: (t) => ({ a: t * 4.19 / 5, k: 1 }), acts: { die: { rank: 9, times: [.05, .2], pose(p, s) { p.k = 1 - cl(s / .3) * .95; } } },
  build(TH, K) { const { T, group, put, ring, ico, mat, cone } = K, root = new T.Group(), g = group(root), w = mat('#3fa4ec', { roughness: .1, emissive: '#0f4f9c', emissiveIntensity: .6 }), f = mat('#d8f3ff', { roughness: .2, emissive: '#4a90c0', emissiveIntensity: .4 }), drops = [];
    put(g, ring(2.45, .3, 40), w, 0, .2, 0, PI / 2, 0, 0); put(g, ring(2.75, .13, 40), f, 0, .1, 0, PI / 2, 0, 0); for (let i = 0; i < 15; i++) { const a = i * .4189, q = put(g, cone(.24, .9, 6), i % 3 ? w : f, Math.cos(a) * 2.5, .5, Math.sin(a) * 2.5); q.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); drops.push([q, i]); }
    return { root, pose(p) { g.rotation.y = p.a; g.scale.setScalar(Math.max(.02, p.k)); for (const [q, i] of drops) q.scale.y = .8 + .5 * Math.sin(p.a * 5 + i * 1.7); } };
  },
};
})(globalThis.REPLAY);
