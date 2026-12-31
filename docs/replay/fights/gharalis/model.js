// Gharalis the Abyssal, a rotten proto-drake, and Kathris, who has been wearing him.
(function (R) {
'use strict';
const { cl, ease, env } = R, PI = Math.PI;
// Gharalis: a plagued proto-drake. Bone snout, mossy skull with a crown of horns, torn maroon wings, and her cold light where his insides were.
R.models.drake = {
  reach: 11, tall: 10.5, scale3d: 1.17, stride: 13, idle: 3.307, px: 300,
  rest(t, b) {
    const w = cl(b.v / 5), ph = b.d * .48, s = Math.sin(t * 1.9), c = Math.sin(t * .95);
    return { y: s * .08 + Math.abs(Math.sin(ph)) * .2 * w, lean: .04 * s, roll: c * .02, neck: .1 + s * .04, neck2: -.05, head: -.06 - s * .03, look: c * .1, jaw: .16 + s * .05, tongue: s * .2, wing: .28 + s * .07 + Math.sin(ph * 2) * .15 * w, fold: .55, sweep: .12, tail: c * .3, tailup: .12, step: Math.sin(ph) * .6 * w, crouch: 0, lit: 1, wave: t * 1.9 };
  },
  acts: {
    biteL: { times: [-.35, -.15, 0, .1, .32], pose(p, s, len, mix) { mix(p, { neck: .75, neck2: .4, head: -.35, look: .45, jaw: .95, lean: .08 }, env(s, -.45, -.18, -.12, 0)); mix(p, { neck: -.5, neck2: -.35, head: -.1, look: -.25, jaw: .05, lean: -.18, wing: .75 }, env(s, -.1, .03, .1, .5)); } },
    biteR: { times: [-.35, -.15, 0, .1, .32], pose(p, s, len, mix) { mix(p, { neck: .75, neck2: .4, head: -.35, look: -.45, jaw: .95, lean: .08 }, env(s, -.45, -.18, -.12, 0)); mix(p, { neck: -.5, neck2: -.35, head: -.1, look: .25, jaw: .05, lean: -.18, wing: .75 }, env(s, -.1, .03, .1, .5)); } },
    // Vicious Bite: the whole beast goes into it, and shakes
    maul: { rank: 3, times: [-.6, -.3, -.08, .05, .25, .45, .7], pose(p, s, len, mix) { mix(p, { neck: 1, neck2: .6, head: -.55, jaw: 1.15, lean: .3, wing: 1.1, fold: .1, y: .6 }, env(s, -.8, -.35, -.12, .02)); mix(p, { neck: -.85, neck2: -.5, head: .05, jaw: .12, lean: -.32, wing: .9, fold: .2, look: Math.sin(s * 26) * .5, roll: Math.sin(s * 26) * .1 }, env(s, -.08, .04, .55, 1)); } },
    // Rotting Spit: swallows it up for three seconds, then heaves it out over the raid
    gorge: { rank: 2, loop: 1.2, times: [0, 1, 2, 3], pose(p, s, len, mix) { const g = Math.sin(s * 5.236); mix(p, { neck: .85 + g * .1, neck2: .55 - g * .15, head: -.75 + g * .1, jaw: .55 + g * .25, lean: .16, wing: .6 + g * .1, fold: .4, tailup: .4, swell: .6 + g * .4 }, env(s, -.2, .5, len - .12, len + .05)); } },
    spit: { rank: 3, times: [-.05, .1, .3, .55, .9], pose(p, s, len, mix) { const g = Math.abs(Math.sin(s * 9)); mix(p, { neck: .05, neck2: -.1, head: .3 + g * .12, jaw: 1.2, tongue: .9, lean: -.12, wing: .9, look: Math.sin(s * 7) * .4, swell: .2 }, env(s, -.1, .06, .8, 1.3)); } },
    scream: { rank: 4, loop: 1.2, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { neck: .7, neck2: .35, head: .2, jaw: 1.25 + Math.sin(s * 31.4) * .06, tongue: .7 + Math.sin(s * 26.2) * .2, lean: .2, wing: 1.05 + Math.sin(s * 5.236) * .16, fold: 0, sweep: -.15, y: .7, look: Math.sin(s * 5.236) * .22, tailup: .5 }, env(s, -.3, .3, len - .05, len + .45)); } },
    reek: { rank: 2, times: [-.4, -.1, .1, .4, .8], pose(p, s, len, mix) { mix(p, { neck: .5, neck2: .3, head: -.5, jaw: .1, swell: 1, wing: .2, fold: .8 }, env(s, -.7, -.15, -.08, .04)); mix(p, { neck: -.15, neck2: -.1, head: .35, jaw: 1.1, wing: 1, fold: .1, look: Math.sin(s * 6) * .55, lean: -.1 }, env(s, -.05, .1, .7, 1.2)); } },
    // she has left him: an empty carcass, and what is dragged up again when she comes back
    limp: { rank: 6, loop: 3, times: [0, 1], pose(p, s, len, mix) { mix(p, { y: -2.05, crouch: 1, lean: -.05, roll: .1, neck: -.8, neck2: -.32, head: .55, look: .5, jaw: .55, tongue: -.6, wing: -.1, fold: .3, sweep: .1, tail: .5, tailup: -.12, step: 0, lit: 0, swell: 0 }, ease((s + .1) / 1.1) * (1 - ease((s - len + 1.1) / 1.2))); } },
    die: { rank: 9, times: [.1, .5, 1, 1.4], pose(p, s, len, mix) { mix(p, { y: -2.25, crouch: 1, lean: -.05, roll: .16, neck: -.86, neck2: -.34, head: .6, look: .5, jaw: .8, tongue: -.8, wing: -.16, fold: .15, sweep: .1, tail: .5, tailup: -.15, step: 0, lit: 0, swell: 0 }, ease(s / 1.2)); } },
  },
  above: { pose(p) { p.lit = Math.max(p.lit || 0, 0); } },
  build(TH, K) { const { T, V, ball, mat, glowing, group, put, plate, tube, cone, spike, rough } = K, D2 = T.DoubleSide;
    const hide = mat('#7fa04a', { flatShading: true, emissive: '#1d2a0c', emissiveIntensity: .5 }), moss = mat('#5a7d38', { flatShading: true }), dark = mat('#37482f', { flatShading: true }), bone = mat('#d9cba4', { roughness: .55 }), bone2 = mat('#a8966c'), horn = mat('#b9c477', { roughness: .5 }), flesh = mat('#a4545f'), rot = mat('#5b2b3b'), maw = mat('#2a0c16'), tooth = mat('#f3ead0', { roughness: .4 }), claw = mat('#33302a'),
      web = mat('#8c2544', { side: D2, emissive: '#4a0c22', emissiveIntensity: .5 }), web2 = mat('#6a1838', { side: D2, emissive: '#360818', emissiveIntensity: .5 }), core = glowing('#22b4ee', .8), eye = glowing('#2fd0ff', 1.6), sac = glowing('#a6e03a', .55);
    const root = group(), body = group(root, 0, 3.6, 0), lights = [core, eye].map((m) => [m, m.emissiveIntensity]);
    // the trunk: hide over the back, bare ribs below, and her light between them
    put(body, rough(ball(2.35, 1.35, 1.5, 26), .06, 2.2), hide, 0, .35, 0); put(body, rough(ball(1.55, 1.25, 1.65, 22), .07, 2.4), moss, 1.15, .45, 0); put(body, rough(ball(1.5, 1.1, 1.25, 20), .07, 2.4), hide, -1.5, .3, 0);
    put(body, ball(1.9, .95, 1.18), core, .3, -.4, 0);
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = 1.75 - i * .58, r = 1 - Math.abs(i - 2) * .08; put(body, spike([V(x, .35, s * 1.38 * r), V(x + .1, -.45, s * 1.56 * r), V(x + .22, -1.15, s * 1.02 * r), V(x + .3, -1.42, s * .2)], .17), bone); }
    for (let i = 0; i < 5; i++) put(body, ball(.42, .2, .5, 12), bone2, 1.9 - i * .72, -1.38 + Math.abs(i - 2) * .06, 0);
    for (let i = 0; i < 7; i++) { const x = 2 - i * .68, h = 1 + Math.sin(i / 6 * PI) * .75; put(body, spike([V(x, 1.35, 0), V(x - .2, 1.6 + h * .5, 0), V(x - .75, 1.5 + h, 0)], .24), i % 2 ? horn : bone); }
    for (let i = 0; i < 16; i++) { const a = R.hash(i) * 6.283, x = -1.9 + R.hash(i + .4) * 3.8; put(body, ball(.28 + R.hash(i + .7) * .25, .14, .28, 8), i % 4 ? dark : flesh, x, .35 + Math.abs(Math.cos(a * .4)) * 1.12, Math.sin(a) * 1.05, 0, 0, 0); }
    // neck: two joints, throat sac, hanging skin
    const n1 = group(body, 2.05, .85, 0); put(n1, tube([[-.5, -.1, 0], [.5, .12, 0], [1.6, .35, 0]], [1.22, .98, .82], 12), hide); put(n1, tube([[-.3, -.55, 0], [.7, -.4, 0], [1.6, -.15, 0]], [.8, .72, .62], 10), bone2); const crop = put(n1, ball(.8, .62, .72), sac, .9, -.55, 0);
    for (let i = 0; i < 3; i++) put(n1, spike([V(i * .62 - .1, 1.0 - i * .02, 0), V(i * .62 - .3, 1.5, 0), V(i * .62 - .8, 1.95, 0)], .2), i % 2 ? bone : horn);
    const n2 = group(n1, 1.6, .3, 0); put(n2, tube([[-.2, 0, 0], [.6, .1, 0], [1.4, .12, 0]], [.85, .74, .72], 12), moss); put(n2, tube([[0, -.42, 0], [.7, -.35, 0], [1.3, -.3, 0]], [.55, .5, .45], 10), bone2); for (const s of [1, -1]) for (let i = 0; i < 3; i++) put(n2, ball(.2, .2, .1, 8), core, .25 + i * .4, -.12, s * (.72 - i * .02));
    const head = group(n2, 1.45, .15, 0); head.scale.setScalar(1.24);
    // skull: green above, a heavy bare bone snout in front
    put(head, rough(ball(1.02, .82, 1.02, 20), .07, 3), hide, .15, .25, 0); put(head, rough(ball(1.25, .5, .72, 20), .05, 3), bone, 1.35, .02, 0); put(head, ball(.62, .44, .62, 16), bone, 2.2, -.05, 0); put(head, ball(1, .16, .3, 12), hide, 1.2, .46, 0);
    for (const s of [1, -1]) {
      put(head, rough(ball(.55, .28, .34, 14), .1, 4), moss, .62, .72, s * .58, s * .35, 0, -.25); put(head, ball(.27, .2, .16, 12), maw, .82, .4, s * .78); put(head, ball(.2, .15, .15, 12), eye, .87, .4, s * .84);
      put(head, ball(.16, .11, .09, 10), rot, 2.45, .2, s * .36); put(head, ball(.42, .26, .24, 12), hide, .3, -.2, s * .85); put(head, ball(.2, .26, .1, 10), core, -.12, -.12, s * .97);
      // the crown: long horns sweeping back, shorter ones on the cheeks
      put(head, spike([V(-.1, .8, s * .3), V(-.45, 1.7, s * .5), V(-1.1, 2.45, s * .62)], .3), horn); put(head, spike([V(-.3, .62, s * .72), V(-.9, 1.2, s * 1.15), V(-1.8, 1.55, s * 1.4)], .3), horn); put(head, spike([V(-.35, .15, s * .92), V(-1, .3, s * 1.45), V(-1.75, .3, s * 1.7)], .25), bone); put(head, spike([V(-.2, -.3, s * .85), V(-.6, -.5, s * 1.2), V(-1.1, -.75, s * 1.3)], .18), horn);
      put(head, spike([V(1.25, .42, s * .25), V(1.2, .7, s * .3), V(1.0, .95, s * .32)], .13), horn);
      for (let i = 0; i < 6; i++) { const x = .75 + i * .32, q = i === 4 ? 1.7 : 1 + (i % 2) * .35; put(head, cone(.1, .42 * q, 6), tooth, x + .1, -.42 - .12 * q, s * (.6 - Math.max(0, i - 3) * .1), PI); }
    }
    put(head, spike([V(-.3, .95, 0), V(-.75, 1.8, 0), V(-1.5, 2.3, 0)], .26), bone); put(head, plate([[0, 0], [-.4, 1.1], [-1.2, 1.7], [-1.5, .7], [-1, -.1]], .05), web, -.15, .85, -.02); // the red skin between the horns
    const jaw = group(head, .35, -.38, 0); put(jaw, ball(1.35, .26, .62, 18), bone, 1, -.22, 0); put(jaw, ball(1.15, .16, .46, 14), maw, 1.02, -.02, 0); put(jaw, spike([V(2, -.3, 0), V(2.35, -.55, 0), V(2.5, -1, 0)], .2), bone); put(jaw, rough(ball(.5, .3, .72, 14), .1, 3), hide, .05, -.12, 0);
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const q = i === 5 ? 1.9 : 1 + ((i + 1) % 2) * .4; put(jaw, cone(.095, .4 * q, 6), tooth, .55 + i * .32, .1 + .1 * q, s * (.52 - Math.max(0, i - 3) * .1)); }
    const tongue = group(jaw, .7, .05, 0); put(tongue, tube([[0, 0, 0], [.8, .1, 0], [1.6, .02, .08], [2.2, -.28, .16]], [.24, .25, .2, .07], 8), flesh); put(tongue, tube([[1.6, .02, .06], [2.05, -.1, -.14], [2.35, -.4, -.24]], [.14, .1, .03], 7), flesh);
    // wings: an arm, a hand, four fingers and torn skin. They lie in the x-z plane and turn at the shoulder and the wrist.
    const skinned = (pts, m) => { const g = plate(pts, .05); g.rotateX(PI / 2); return g; };
    const wing = (s) => { const sh = group(body, 1.1, 1.15, s * 1.15), a = group(sh), z = (v) => v * s;
      put(a, tube([[0, 0, 0], [.3, .15, z(1.2)], [.55, .1, z(2.5)]], [.48, .36, .28]), moss); put(a, rough(ball(.62, .5, .62, 14), .1, 3), hide);
      const m1 = skinned([[.1, 0], [.45, z(1.2)], [.55, z(2.5)], [-1.7, z(3.3)], [-1.3, z(2.5)], [-2.2, z(2)], [-1.7, z(1.4)], [-2.35, z(.7)], [-1.6, 0]]); put(a, m1, web2, 0, 0, 0);
      const w = group(a, .55, .1, s * 2.5); put(w, ball(.34, .34, .34, 12), moss); put(w, spike([V(.1, .1, 0), V(.7, .3, z(.1)), V(1.05, -.1, z(.15))], .16), claw);
      const tips = [[.7, 4.6], [-1.2, 4.7], [-2.7, 3.7], [-3.1, 2]]; for (const [x, q] of tips) put(w, tube([[0, 0, 0], [x * .45 + .25, .12, z(q * .5)], [x, 0, z(q)]], [.2, .13, .04], 7), bone);
      const web1 = skinned([[0, 0], [.55, z(2.3)], [.7, z(4.6)], [-.35, z(3.7)], [-.6, z(4)], [-1.2, z(4.7)], [-1.5, z(3.5)], [-2, z(3.55)], [-2.7, z(3.7)], [-2.3, z(2.7)], [-3.1, z(2)], [-2.25, z(.8)]]); put(w, web1, web, 0, 0, 0);
      a.scale.setScalar(1.3); return { sh, a, w }; };
    const WR = wing(1), WL = wing(-1);
    const leg = (s) => { const l = group(body, -.75, -.1, s * 1.15); put(l, rough(ball(.95, 1.25, .75, 18), .07, 2.6), hide, .15, -.55, s * .15); const k = group(l, .45, -1.35, s * .15); put(k, tube([[0, .1, 0], [-.35, -.6, 0], [-.3, -1.35, 0]], [.52, .4, .32]), dark); put(k, spike([V(-.4, -.3, 0), V(-.85, -.2, 0), V(-1.2, .1, 0)], .16), horn); const f = group(k, -.25, -1.5, 0); put(f, ball(.6, .3, .52, 14), moss, .15, -.1, 0); for (let i = -1; i < 2; i++) { put(f, tube([[.3, 0, i * .25], [.9, .02, i * .48], [1.3, -.12, i * .58]], [.22, .19, .13], 7), moss); put(f, cone(.13, .55, 7), claw, 1.55, -.18, i * .64, 0, -i * .2, -PI / 2 - .25); } return { l, k, f }; };
    const LR = leg(1), LL = leg(-1);
    // tail: seven joints, spiked, bare bone at the end
    const tail = []; let at = group(body, -2.5, .25, 0); for (let i = 0; i < 6; i++) { const r = .95 - i * .135, L = .92; put(at, tube([[.25, 0, 0], [-.5, 0, 0], [-L - .1, 0, 0]], [r, r * .94, r - .1], 10), i < 4 ? (i % 2 ? moss : hide) : bone2); for (const s of i > 3 ? [1, -1] : [0]) put(at, spike([V(-.3, r * (s ? .2 : .8), s * r * .7), V(-.6, r + .15, s * (r + .25)), V(-1.1, r + .4, s * (r + .5))], .16), i % 2 ? bone : horn); tail.push(at); at = group(at, -L, 0, 0); } put(at, spike([V(.1, 0, 0), V(-.6, .05, 0), V(-1.5, .3, 0)], .26), bone); for (const s of [1, -1]) put(at, spike([V(0, 0, s * .1), V(-.4, .1, s * .8), V(-1.1, .3, s * 1.25)], .2), bone);
    const wrap = (g, sw, up, f, s) => { g.a.rotation.set(-s * up, -s * sw, 0); g.w.rotation.set(s * up * .35, -s * f, 0); };
    return { root, pose(p) {
      body.position.y = 3.6 + (p.y || 0); body.rotation.set(p.roll || 0, 0, (p.lean || 0)); n1.rotation.set(0, (p.look || 0) * .4, p.neck || 0); n2.rotation.set(0, (p.look || 0) * .4, p.neck2 || 0); head.rotation.set(0, (p.look || 0) * .5, p.head || 0); jaw.rotation.z = -(p.jaw || 0) * .7; tongue.rotation.set(0, Math.sin((p.wave || 0) * 2) * .12, (p.tongue || 0) * .35);
      wrap(WR, p.sweep || 0, p.wing || 0, p.fold || 0, 1); wrap(WL, p.sweep || 0, p.wing || 0, p.fold || 0, -1);
      tail.forEach((g, i) => { g.rotation.set(0, (p.tail || 0) * .34 * Math.cos(i * .55 - (p.wave || 0) * .5), i ? (p.tailup || 0) * .28 : -.2 - (p.tailup || 0) * .3); });
      const st = p.step || 0, cr = p.crouch || 0; LR.l.rotation.set(cr * -.75, 0, st - (p.lean || 0) - cr * .3); LL.l.rotation.set(cr * .75, 0, -st - (p.lean || 0) - cr * .3); LR.k.rotation.z = -Math.max(0, -st) * .5 + cr * 1.2; LL.k.rotation.z = -Math.max(0, st) * .5 + cr * 1.2;
      crop.scale.setScalar(1 + (p.swell || 0) * .55); sac.emissiveIntensity = .35 + (p.swell || 0) * 1.6; for (const [m, k] of lights) { m.emissiveIntensity = k * (p.lit === undefined ? 1 : p.lit); m.color.set(p.lit < .5 ? '#1c2b30' : '#22b4ee'); }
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
