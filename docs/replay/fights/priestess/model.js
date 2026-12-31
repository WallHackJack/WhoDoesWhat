// Anara Chillwind, the Priestess of the Eclipse, and the stars and voids her marks leave behind.
(function (R) {
'use strict';
// A night elf, dressed by what is asked for: o = { skin, hair, armor, trim, cloth, glow, robe, cape, beard, hood, hairLong, male, crown, pads(chest,s), extra(parts) }.
// Hands take weapons. Raw size: 4 tall; faces +x; z+ is the right hand.
function elf(T, K, o) {
  const { V, ball, mesh, group, put, tube, mat, glowing, flat, plate, cyl, cone, ring } = K;
  const skin = mat(o.skin, { roughness: .6 }), hair = mat(o.hair, { roughness: .5 }), shine = mat(o.hair2 || o.hair, { roughness: .4 }), armor = mat(o.armor, { roughness: .42, metalness: .35 }), trim = mat(o.trim, { roughness: .3, metalness: .5 }), cloth = mat(o.cloth, { roughness: .85, side: T.DoubleSide }), eye = flat(o.eye || '#e8fbff'), dark = mat('#1a1626', { roughness: .8 }), glow = glowing(o.glow, .75), boot = mat(o.boot || o.trim, { roughness: .6 });
  const lathe = (pts, sx = 1, sz = 1) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 22); g.scale(sx, 1, sz); return g; };
  const root = new T.Group(), hip = group(root, 0, 1.9, 0), chest = group(hip, 0, .12, 0), M = o.male ? 1.18 : 1;
  // hips, waist and breastplate
  put(hip, ball(.33, .27, .42, 18), o.robe ? cloth : armor); put(hip, ring(.36, .06), trim, 0, .16, 0, Math.PI / 2).scale.set(.95, 1.15, 1);
  put(chest, lathe([[.3, 0], [.27, .28], [.36, .62], [.43, .85], [.36, 1.08], [.14, 1.2]], .88, 1.12 * M), armor);
  if (!o.male) for (const s of [1, -1]) put(chest, ball(.17, .17, .19, 14), armor, .23, .76, s * .17);
  put(chest, ring(.35, .045), trim, .02, .98, 0, Math.PI / 2, 0, 0).scale.set(1, 1.2 * M, 1); put(chest, cyl(.12, .16, .4), skin, .02, 1.25, 0);
  put(chest, ball(.09, .12, .07, 10), glow, .37, .98, 0); for (const s of [1, -1]) { const g = put(chest, tube([[.36, .95, 0], [.36, .72, s * .16], [.3, .35, s * .3]], [.035, .03, .02], 6), trim); g.castShadow = false; }
  // head: big enough to read, with the long ears and brows
  const head = group(chest, .05, 1.62, 0); put(head, ball(.36, .42, .34, 22), skin); put(head, ball(.2, .17, .2, 14), skin, .13, -.3, 0); put(head, cone(.05, .16, 6), skin, .37, -.04, 0, 0, 0, -.25); put(head, ball(.035, .022, .06, 8), mat(o.lips || '#5b2b5e'), .325, -.2, 0);
  for (const s of [1, -1]) {
    put(head, ball(.05, .05, .085, 10), eye, .315, .05, s * .15); put(head, ball(.05, .035, .11, 8), dark, .295, .055, s * .155);
    put(head, tube([[.36, .11, s * .06], [.33, .2, s * .27], [.12, .4, s * .66]], [.045, .04, .006], 6), hair);
    const ear = put(head, tube([[-.02, .02, s * .3], [-.14, .16, s * .72], [-.34, .42, s * 1.24]], [.13, .12, .008], 8), skin); ear.scale.x = .8;
    if (o.paint) for (let i = 0; i < 3; i++) put(head, tube([[.33 - i * .025, .02 - i * .03, s * (.1 + i * .06)], [.35 - i * .035, -.12 - i * .01, s * (.12 + i * .06)], [.26 - i * .035, -.25 + i * .03, s * (.12 + i * .05)]], [.012, .02, .004], 5), mat(o.paint));
  }
  // hair: a cap and a mane of heavy strands
  if (!o.hood) {
    put(head, ball(.41, .42, .4, 20), hair, -.07, .1, 0);
    const L = o.hairLong || 1.5; for (let i = 0; i < 15; i++) { const a = -1.75 + i * .25, z = Math.sin(a) * .36, x = -.1 - Math.cos(a) * .3, l = L * (.8 + .3 * Math.abs(Math.cos(i * 2.1))); put(head, tube([[x * .25 + .05, .47, z * .5], [x * 1.15, .22, z * 1.15], [x * 1.3 - .06, -.35, z * 1.3], [x * 1.4 - .16, -.35 - l * .6, z * (1.45 + .1 * (i % 3))], [x * 1.3 - .1, -.35 - l, z * 1.2]], [.07, .13, .13, .11, .015], 7), i % 3 ? hair : shine); }
    for (const s of [1, -1]) put(head, tube([[.16, .46, s * .08], [.3, .3, s * .3], [.22, -.1, s * .39], [.2, -.7, s * .4], [.24, -1.15, s * .32]], [.06, .09, .09, .08, .01], 7), shine);
  }
  if (o.beard) for (let i = -3; i < 4; i++) put(head, tube([[.27 - Math.abs(i) * .05, -.2, i * .085], [.42 - Math.abs(i) * .05, -.6, i * .1], [.36, -1.25 + Math.abs(i) * .17, i * .06]], [.07, .1, .01], 7), i % 2 ? hair : shine);
  const limb = (s) => {
    const a = group(chest, 0, .98, s * .5 * M), up = put(a, tube([[0, .05, 0], [0, -.35, 0], [0, -.72, 0]], [.16 * M, .14 * M, .11 * M]), o.sleeve ? cloth : skin), el = group(a, 0, -.72, 0); up.name = 'arm';
    put(el, tube([[0, .04, 0], [0, -.3, 0], [0, -.62, 0]], [.12, .15, .1]), o.sleeve ? cloth : armor); put(el, ring(.14, .03, 14), trim, 0, -.12, 0, Math.PI / 2); put(el, ring(.115, .03, 14), trim, 0, -.52, 0, Math.PI / 2);
    if (o.sleeve) put(el, lathe([[.13, .05], [.2, -.3], [.36, -.62]]), cloth);
    const hand = group(el, 0, -.72, 0); put(hand, ball(.11, .13, .1, 12), skin); for (let i = 0; i < 3; i++) put(hand, ball(.045, .1, .04, 6), skin, .05, -.1, (i - 1) * .06);
    // shoulder plates, three deep, the top one swept to a point
    if (!o.bare) for (let i = 0; i < 3; i++) { const g = new T.SphereGeometry(.33 - i * .045, 16, 8, 0, 6.3, 0, 1.45), q = put(a, g, i % 2 ? trim : armor, 0, .07 - i * .1, s * (.04 + i * .07), s * (.55 + i * .28)); q.scale.set(1.05, .8, 1.15); q.material.side = T.DoubleSide; }
    if (!o.bare) put(a, tube([[0, .2, s * .12], [-.08, .42, s * .38], [-.18, .8, s * .55]], [.13, .09, .005], 7), trim);
    return { a, el, hand };
  }, R = limb(1), L = limb(-1);
  const leg = (s) => { const l = group(hip, 0, -.1, s * .2), k = group(l, 0, -.85, 0); put(l, tube([[0, .08, 0], [.03, -.4, 0], [0, -.87, 0]], [.21, .19, .13]), o.robe ? cloth : mat(o.legs || o.cloth)); put(k, tube([[0, .06, 0], [-.03, -.35, 0], [0, -.82, 0]], [.14, .16, .11]), boot); put(k, ring(.16, .035, 14), trim, -.01, -.1, 0, Math.PI / 2); put(k, ball(.13, .15, .12, 10), trim, .05, .02, 0); put(k, ball(.25, .11, .13, 12), boot, .1, -.86, 0); return { l, k }; }, A = leg(1), B = leg(-1);
  // robe or war skirt
  const skirt = group(hip); if (o.robe) { const g = lathe([[.3, .12], [.42, -.25], [.6, -1.05], [.82, -1.88], [.78, -1.9]]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 9) * .07 * Math.max(0, -y); p.setXYZ(i, x * k, y, z * k); } g.computeVertexNormals(); put(skirt, g, cloth); put(skirt, ring(.8, .05, 30), trim, 0, -1.84, 0, Math.PI / 2); for (const s of [0, 1]) put(skirt, plate([[-.17, 0], [.17, 0], [.23, -1.62], [0, -1.86], [-.23, -1.62]], .03), s ? cloth : armor, s ? -.44 : .42, .08, 0, 0, Math.PI / 2, 0).rotation.set(0, Math.PI / 2, 0); skirt.children[2].rotation.set(0, Math.PI / 2, 0, 'YXZ'); skirt.children[2].rotation.x = -.24; skirt.children[3].visible = false; }
  else for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, g = group(skirt, Math.cos(a) * .3, .08, Math.sin(a) * .38); g.rotation.y = -a + Math.PI / 2; const q = put(g, plate([[-.2, 0], [.2, 0], [.22, -.5], [0, -.85], [-.22, -.5]], .04), i % 2 ? cloth : armor, 0, 0, 0); q.rotation.x = -.22; }
  // cape: a sheet that hangs, sways and streams back
  let cape = null, base = null; if (o.cape) { const g = new T.PlaneGeometry(1, 1, 8, 9); cape = put(chest, g, mat(o.cape, { roughness: .9, side: T.DoubleSide })); base = g.attributes.position.clone(); }
  const parts = { root, hip, chest, head, R, L, A, B, skirt, cape, skin, hair, armor, trim, cloth, glow, eye };
  if (o.extra) o.extra(parts);
  parts.pose = (p, t = 0) => {
    hip.position.y = 1.9 + (p.y || 0); hip.rotation.set(p.sway || 0, p.spin || 0, -(p.lean || 0) * .45); chest.rotation.set(0, p.twist || 0, -(p.lean || 0) * .55 + (p.breath || 0)); head.rotation.set(p.tilt || 0, p.look || 0, p.up || 0);
    R.a.rotation.set(-(p.ro || 0), p.ry || 0, p.r || 0); R.el.rotation.set(0, 0, p.re || 0); R.hand.rotation.set(0, 0, p.rh || 0); L.a.rotation.set(p.lo || 0, p.ly || 0, p.l || 0); L.el.rotation.set(0, 0, p.le || 0); L.hand.rotation.set(0, 0, p.lh || 0);
    const st = (p.step || 0) * (o.robe ? .4 : 1), sp = p.astride || 0, si = p.sit || 0; for (const [g, s] of [[A, 1], [B, -1]]) { g.l.rotation.set(-s * (sp + .06), 0, s * st + si + (p.lean || 0) * .45); g.k.rotation.z = -Math.max(0, -s * st) * 1.1 - si * 1.3 - (p.kneel || 0) * (o.robe ? .5 : 1); }
    skirt.rotation.z = -st * .05; if (o.robe) skirt.scale.set(1 + Math.abs(st) * .25, 1, 1);
    if (cape) { const q = cape.geometry.attributes.position, blow = (p.blow || 0) + .12; for (let i = 0; i < q.count; i++) { const u = base.getX(i), v = .5 - base.getY(i), w = Math.sin(u * 11 + v * 2) * .07 * v + Math.sin(t * 2.2 + v * 4 + u * 3) * .07 * v; q.setXYZ(i, -.3 - v * (.25 + blow * 1.9) - v * v * blow * .5 - w, 1.08 - v * (2.65 - blow * .9), u * (.95 + v * .95)); } q.needsUpdate = true; cape.geometry.computeVertexNormals(); }
  };
  return parts;
}
// The way they stand, walk and fall: shared by every elf. The last picture of the fall is far off in time, so the dead stay down.
const elfRest = (t, b, k = 1) => { const w = Math.min(1, b.v / 4), ph = b.d * .8, br = Math.sin(t * 1.9); return { y: Math.abs(Math.sin(ph)) * .08 * w - .02, lean: .04 + .2 * w, breath: br * .018, twist: Math.sin(ph) * .15 * w, look: Math.sin(t * .95) * .1 * (1 - w), up: .03, r: .22 - Math.sin(ph) * .6 * w, l: .22 + Math.sin(ph) * .6 * w, re: .45, le: .45, ro: .22, lo: .22, step: Math.sin(ph) * .65 * w, blow: .3 * w + br * .02 }; };
const elfDie = { rank: 9, times: [.15, .4, .7, 1, 1.35, 150], pose(p, s, len, mix) { const { ease } = REPLAY; mix(p, { y: -.75, kneel: 1.4, sit: .3, lean: .5, up: -.4, r: .2, l: .3, re: .3, le: .3, step: 0, blow: .1 }, ease(s / .5)); mix(p, { y: -1.62, lean: 2.9, kneel: .1, sit: 0, r: 1.4, l: 2.2, ro: .6, lo: .7, up: .2, twist: .3 }, ease((s - .45) / .8)); } };
const hash = R.hash;
const SW = { swing: { rank: 1, times: [-.4, -.2, -.05, .05, .2, .42], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { r: 2.5, re: .5, ro: .5, twist: -.45, lean: -.05, step: .2 }, env(s, -.5, -.2, -.12, .02)); mix(p, { r: .95, re: .1, ro: 0, twist: .5, lean: .3, step: .45 }, env(s, -.1, .03, .12, .5)); } },
  // a spell at somebody: the free hand draws back, then flings it
  cast: { rank: 2, times: [-1.2, -.6, -.1, .06, .35], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { l: 1.3, le: 1.5, lo: .6, r: .9, re: .7, ro: .5, twist: .4, lean: -.08, orb: 1 }, env(s, -1.6, -1.1, -.12, .03)); mix(p, { l: 1.55, le: .05, lo: 0, twist: -.45, lean: .2, step: .3, orb: .4 }, env(s, -.08, .04, .2, .6)); } },
  // a spell on the whole sky: both arms up
  sky: { rank: 3, times: [-2.2, -1.5, -.8, -.1, .1, .5], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { l: 2.75, r: 2.75, le: .25, re: .25, lo: .55, ro: .55, up: .45, lean: -.14, y: .35 + Math.sin(s * 5) * .04, blow: .5, orb: 1, halo: 1 }, env(s, -2.6, -1.7, -.1, .12)); mix(p, { l: 1.1, r: 1.1, le: .1, re: .1, lo: .9, ro: .9, lean: .2, y: .1, blow: .7 }, env(s, -.05, .1, .3, 1)); } },
  // the long channel: she floats with her arms wide
  float: { rank: 2, loop: 3.307, times: [0, 1, 2, 3], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { l: .5, r: .5, le: .35, re: .35, lo: 1.35 + Math.sin(s * 1.9) * .08, ro: 1.35 + Math.sin(s * 1.9) * .08, up: .3, lean: -.1, y: .75 + Math.sin(s * 1.9) * .1, step: .12, twist: 0, look: 0, blow: .55, orb: .7, halo: 1 }, env(s, -.2, .6, len - .5, len + .3)); } } };
// after the eclipse everything she does has its dark picture too
const night = (o) => ({ ...o, pose(p, s, len, mix) { o.pose(p, s, len, mix); p.dark = 1; } }), acts = { ...SW, die: { ...elfDie, pose(p, s, len, mix) { elfDie.pose(p, s, len, mix); p.dark = 1; } } }; for (const k in SW) acts[k + 'D'] = night(SW[k]);
acts.eclipse = { rank: 0, loop: 3.307, times: [0, 1, 2, 3], pose(p, s) { p.dark = Math.max(p.dark || 0, REPLAY.ease(s / 4)); p.halo = Math.max(p.halo || 0, REPLAY.env(s, 0, 1.5, 3, 5)); } };
R.models.priestess = {
  reach: 5.6, tall: 11.6, scale3d: 2.5, stride: 7.85, idle: 3.307, px: 236, grow: 1.2, show2d: 1.38,
  rest(t, b) { const p = elfRest(t, b); return { ...p, r: .75 + p.r * .25, re: .5, ro: .3, dark: 0, orb: 0, halo: 0, t }; },
  acts,
  above: { pose(p) { p.up = (p.up || 0) + .3; p.lean = (p.lean || 0) - .12; p.flat = 1; } },
  build(T, K) {
    let G = {}; const e = elf(T, K, { skin: '#f0c9cc', hair: '#3d4aa6', hair2: '#5a69cf', armor: '#c9d4ee', trim: '#eef3ff', cloth: '#f2f5ff', cape: '#a9b9ee', glow: '#58c0ff', eye: '#f2fcff', paint: '#a01f38', lips: '#77506e', robe: true, sleeve: true, hairLong: 1.7, extra(q) {
      const { put, tube, cyl, ball, group, ring, mat, glowing, flat, plate, V, cone } = K, silver = mat('#dfe8fb', { roughness: .25, metalness: .6 });
      // the wide silver tiara of the portrait
      put(q.head, plate([[-.36, .02], [-.3, .17], [-.12, .2], [0, .34], [.12, .2], [.3, .17], [.36, .02], [0, -.05]], .05), silver, .3, .2, 0, 0, Math.PI / 2, 0); put(q.head, ball(.05, .09, .06, 10), q.glow, .4, .32, 0); for (const s of [1, -1]) put(q.head, tube([[.32, .3, s * .3], [.05, .42, s * .42], [-.3, .72, s * .55]], [.05, .05, .005], 6), silver);
      // staff with a moon in a crescent
      const st = group(q.R.hand, .02, 0, 0); st.rotation.z = -1.25; put(st, cyl(.045, .05, 3.5, 8), silver, 0, .2, 0); const top = group(st, 0, 2.05, 0);
      const c2 = []; for (let i = 0; i <= 20; i++) { const a = 2.35 + i / 20 * 4.72; c2.push([Math.cos(a) * .56, .25 + Math.sin(a) * .56]); } for (let i = 20; i >= 0; i--) { const a = 2.45 + i / 20 * 4.52; c2.push([Math.cos(a) * .44, .36 + Math.sin(a) * .46]); } put(top, plate(c2, .07), silver, 0, 0, -.035); G.moon = put(top, ball(.2, .2, .2, 18), q.glow, 0, .33, 0); G.st = st;
      // the moon at her back, which goes black with a burning rim
      const h = group(q.chest, -.62, 1.75, 0); G.halo = h; G.disc = put(h, cyl(.8, .8, .05, 36), flat('#dbe8ff'), 0, 0, 0, 0, 0, Math.PI / 2); G.disc.castShadow = false; G.rim = put(h, ring(.9, .055, 44), glowing('#58c0ff', .9), 0, 0, 0, 0, Math.PI / 2, 0); G.rays = group(h); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = put(G.rays, cone(.06, i % 2 ? .28 : .5, 4), G.rim.material, 0, Math.cos(a) * 1.1, Math.sin(a) * 1.1); r.rotation.x = a; }
      for (let i = 0; i < 6; i++) { const a = hash(i) * 6.28, r = .15 + hash(i + .5) * .45; const m = put(h, cyl(.07 + hash(i + .2) * .1, .07 + hash(i + .2) * .1, .06, 12), flat('#b4c8ee'), -0, Math.cos(a) * r, Math.sin(a) * r, 0, 0, Math.PI / 2); (G.seas = G.seas || []).push(m); m.castShadow = false; }
      G.orb = put(q.L.hand, ball(.3, .3, .3, 16), q.glow, 0, -.35, 0); G.orb.castShadow = false;
    } });
    const C = (m, a, b) => { const x = new T.Color(a), y = new T.Color(b); return (k) => { m.color.copy(x).lerp(y, k); if (m.emissive && m.emissiveIntensity && m !== e.armor && m !== e.cloth && m !== e.cape.material) m.emissive.copy(m.color); }; }, set = [C(e.cloth, '#f2f5ff', '#4a2f80'), C(e.armor, '#c9d4ee', '#6d5aa8'), C(e.cape.material, '#a9b9ee', '#3a1f66'), C(e.glow, '#58c0ff', '#b04dff'), C(G.rim.material, '#58c0ff', '#b04dff'), C(G.disc.material, '#dbe8ff', '#0a0214'), ...G.seas.map((m) => C(m.material, '#b4c8ee', '#0a0214')), C(e.eye, '#f2fcff', '#e9b8ff')];
    return { root: e.root, pose(p, t = 0) { e.pose(p, t); for (const f of set) f(p.dark || 0); G.st.rotation.z = -(p.r || 0) - (p.re || 0) + (p.lean || 0) * .5; G.orb.scale.setScalar(Math.max(.01, p.orb || 0) * (1 + Math.sin(t * 9) * .08)); G.halo.scale.setScalar(1 + (p.halo || 0) * .45); G.rays.rotation.x = t * .25; G.halo.rotation.z = (p.flat || 0) * 1.1; G.halo.position.set(-.62 - (p.flat || 0) * .75, 1.75, 0); } };
  },
};
})(globalThis.REPLAY);
