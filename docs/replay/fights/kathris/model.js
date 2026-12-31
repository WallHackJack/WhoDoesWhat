// Kathris the Haunted: the banshee herself, and the souls she pulls out of people.
(function (R) {
'use strict';
const { cl, ease, env } = R;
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
// A Fragmented Soul: somebody's ghost, pulled out of them and walking to her.
R.models.soul = {
  reach: 2.1, tall: 5.2, scale3d: 1.25, stride: 6, idle: 3.307, px: 84,
  rest(t, b) { const w = cl(b.v / 3), s = Math.sin(t * 1.9 + b.d * .5); return { y: .35 + s * .12, lean: .06 + .22 * w, r: .4 + s * .1 + .85 * w, l: .4 - s * .1 + .75 * w, wave: t * 1.9, trail: .1 + w * .5, up: 0, size: 1 }; },
  acts: {
    born: { rank: 2, times: [.05, .3, .6, .9], pose(p, s, len, mix) { mix(p, { size: .15, y: -.6 }, 1 - ease(s / .7)); mix(p, { r: 2.6, l: 2.6, up: .5, lean: -.25, y: 1 }, env(s, .1, .5, .7, 1.4)); } },
    die: { rank: 9, times: [.1, .4, .8], pose(p, s, len, mix) { mix(p, { y: 2, r: 2.8, l: 2.8, up: .7, lean: -.3, size: .35, trail: 1 }, ease(s / 1)); } },
  },
  build(TH, K) { const { T, V, ball, flat, group, put, plate, tube, spike } = K;
    const g1 = new T.MeshStandardMaterial({ color: '#dff4ff', emissive: '#6fb6e0', emissiveIntensity: .75, transparent: true, opacity: .82, side: T.DoubleSide }), g2 = new T.MeshStandardMaterial({ color: '#8fd0f5', emissive: '#3c8ec8', emissiveIntensity: .8, transparent: true, opacity: .6, side: T.DoubleSide }), dark = flat('#12324e'), eye = flat('#c8fbff');
    const root = group(), body = group(root, 0, 1.7, 0), st = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = group(body, Math.cos(a) * .3, 0, -Math.sin(a) * .3); h.rotation.y = a; const f = group(h); put(f, plate([[-.2, 0], [.2, 0], [.3, -.8], [.05, -1.05], [-.08, -1.5], [-.28, -.85]], .03), i % 2 ? g1 : g2, 0, 0, 0, 0, Math.PI / 2, 0); st.push({ f, a, i }); }
    put(body, ball(.42, .75, .5), g1, 0, .45, 0); put(body, ball(.36, .3, .62), g2, 0, 1, 0);
    const head = group(body, .08, 1.5, 0); put(head, ball(.42, .5, .42), g1); put(head, ball(.26, .33, .27), dark, .2, -.03, 0); for (const s of [1, -1]) { put(head, ball(.07, .09, .07, 8), eye, .43, .04, s * .13); for (let j = 0; j < 3; j++) put(head, spike([V(0, .2, s * .36), V(-.2, .4 + j * .1, s * .7), V(-.45 - j * .12, .75 + j * .16 - .2, s * (.95 - j * .16))], .09), g1); }
    put(head, spike([V(-.2, .3, 0), V(-.6, .3, 0), V(-1, -.05, 0)], .3), g2);
    const arm = (s) => { const a = group(body, 0, 1.02, s * .52); put(a, tube([[0, 0, 0], [.05, -.55, 0], [.12, -1.15, 0]], [.17, .14, .05]), g1); return a; }, A = arm(1), B = arm(-1);
    return { root, pose(p) { body.scale.setScalar(p.size || 1); body.position.y = 1.7 + (p.y || 0); body.rotation.z = -(p.lean || 0); head.rotation.z = p.up || 0; A.rotation.set(-.35, 0, p.r || 0); B.rotation.set(.35, 0, p.l || 0); for (const q of st) q.f.rotation.z = .14 + Math.sin((p.wave || 0) + q.i * 2) * .1 - Math.cos(q.a) * (p.trail || 0); } };
  },
};
})(globalThis.REPLAY);
