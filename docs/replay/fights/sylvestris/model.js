// Sylvestris Dusksong, a moon-elf archer, and Stormwraith, the storm saber she ends up riding.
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
// A great beast on four legs. o = { fur, light, dark, eye, len, shag, bear, stripe, saddle, armor, mane, teeth, tail }. Raw size: 2.9 at the shoulder; faces +x.
function beast(T, K, o) {
  const { V, fur, ball, mesh, spike, group, put, tube, mat, glowing, flat, cone, cyl, plate, ring } = K, S = o.shag || .3, skin = mat(o.dark, { roughness: .7 }), nose = mat('#15121c', { roughness: .4 }), bone = mat('#efe6cf', { roughness: .4 }), claw = mat(o.claw || '#2a2733', { roughness: .4 }), eye = flat(o.eye), maw = mat('#4a1020'), W = o.bear ? 1.25 : 1;
  const root = new T.Group(), body = group(root, 0, 2.1, 0), front = group(body, 1, .1, 0), back = group(body, -1.05, 0, 0), puff = (par, x, y, z, a, b, c, col = o.fur, len = S) => { const f = fur(ball(a, b, c, 24), len, col); f.position.set(x, y, z); par.add(f); return f; };
  puff(front, 0, .05, 0, 1.05, .98 * W, .82 * W); puff(body, -.1, -.02, 0, 1.25, .8 * W, .72 * W, o.fur); puff(back, 0, .02, 0, .95, .88 * W, .76 * W); puff(front, -.15, .62 * W, 0, .8, .5, .55 * W, o.dark2 || o.fur, S * 1.2); puff(body, -.05, -.42 * W, 0, 1.1, .5, .52 * W, o.light);
  const neck = group(front, .75, .45, 0); puff(neck, .25, .12, 0, .72, .66 * W, .6 * W, o.mane || o.fur, S * 1.5);
  const head = group(neck, .85, .35, 0); puff(head, 0, .05, 0, .56, .5, .52 * W, o.fur, S * .55); puff(head, o.bear ? .62 : .5, -.12, 0, o.bear ? .5 : .36, .25, .3, o.light, S * .28); put(head, ball(.13, .1, .15, 10), nose, o.bear ? 1.13 : .88, -.02, 0);
  const jaw = group(head, .25, -.26, 0); put(jaw, ball(o.bear ? .62 : .46, .11, .25, 14), skin, .34, -.06, 0); put(jaw, ball(o.bear ? .5 : .36, .05, .18, 12), maw, .36, .03, 0);
  for (const s of [1, -1]) {
    put(head, ball(.1, .1, .13, 10), eye, .47, .17, s * .27); const br = put(head, ball(.2, .06, .15, 10), skin, .4, .315, s * .27); br.rotation.set(s * -.45, 0, -.3);
    if (o.bear) puff(head, -.25, .45, s * .43, .13, .2, .17, o.fur, S * .4); else { const e = put(head, cone(.27, .8, 7), o.earMat || skin, -.1, .68, s * .4, s * .38, 0, .25); e.scale.x = .5; const n = put(head, cone(.17, .55, 7), mat(o.light), -.03, .64, s * .4, s * .38, 0, .25); n.scale.x = .5; }
    if (o.teeth) put(head, spike([V(.68, -.18, s * .19), V(.78, -.6, s * .22), V(.66, -1.05, s * .2)], .085), bone); else put(head, cone(.05, .24, 6), bone, .8, -.33, s * .17, Math.PI);
    put(jaw, cone(.045, .2, 6), bone, .68, .08, s * .15);
    if (!o.bear) for (let i = 0; i < 3; i++) put(head, tube([[.6, -.08 - i * .05, s * .25], [.66, -.02 - i * .1, s * .7], [.5, .04 - i * .14, s * 1.05]], [.015, .012, .002], 4), bone);
  }
  const legs = []; for (const [x, s, par] of [[.15, 1, front], [.15, -1, front], [-.1, 1, back], [-.1, -1, back]]) { const f = par === front, l = group(par, x, -.25, s * .56 * W), k = group(l, f ? .05 : -.12, -.85, 0); puff(l, 0, -.35, 0, f ? .42 : .52, .72, .34 * W, o.fur, S * .7); puff(k, 0, -.3, 0, .26 * W, .58, .25 * W, o.fur, S * .5); const paw = group(k, .1, -.86, 0); puff(paw, .06, 0, 0, .36 * W, .2, .3 * W, o.sock || o.light, S * .3); for (let i = -1; i < 2; i++) { const c = put(paw, cone(.06, .34, 6), claw, .5 * W, -.05, i * .17 * W, 0, 0, -1.9); c.scale.set(1, W, 1); } legs.push({ l, k, paw }); }
  const tail = []; let at = group(back, -.85, .3, 0); for (let i = 0; i < (o.bear ? 1 : 6); i++) { tail.push(at); puff(at, -.22, 0, 0, o.bear ? .25 : .38, .1 + (i > 3 ? .05 : 0), .1 + (i > 3 ? .05 : 0), i > 3 ? o.dark2 || o.fur : o.fur, S * .7); at = group(at, -.45, 0, 0); }
  // stripes that glow
  const lit = o.stripe ? glowing(o.stripe, 1) : null; if (lit) for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const x = 1.35 - i * .48, w = (i < 2 || i > 4 ? .87 : .8) * W + S * .55, par = body; put(par, tube([[x, .8 * W, s * w * .35], [x - .14, .55, s * w * .78], [x + .06, .3, s * w * .95], [x - .12, 0, s * w * 1.0], [x + .02, -.3, s * w * .86]], [.012, .06, .05, .045, .006], 5), lit).castShadow = false; }
  const parts = { root, body, front, back, neck, head, jaw, legs, tail, lit, puff, skin }; if (o.extra) o.extra(parts);
  parts.pose = (p) => {
    body.position.y = 2.1 + (p.y || 0); body.rotation.set(p.roll || 0, p.twist || 0, p.pitch || 0); front.rotation.set(0, p.bend || 0, p.fr || 0); back.rotation.set(0, -(p.bend || 0), p.bk || 0); const q = 1 + (p.breath || 0); front.scale.set(q, q, q);
    neck.rotation.set(0, (p.look || 0) * .5, p.nk || 0); head.rotation.set(p.tilt || 0, (p.look || 0) * .5, p.up || 0); jaw.rotation.z = -(p.jaw || 0);
    const w = [p.fR, p.fL, p.hR, p.hL], k = [p.kR, p.kL, p.jR, p.jL]; legs.forEach((g, i) => { const s = i % 2 ? -1 : 1; g.l.rotation.set(-s * ((i < 2 ? p.fo : p.ho) || 0), 0, (w[i] || 0) - (p.pitch || 0) * .9); g.k.rotation.z = (k[i] || 0) - (i > 1 ? 0 : 0); g.paw.rotation.z = -(w[i] || 0) * .5 - (k[i] || 0) * .6; });
    tail.forEach((g, i) => { g.rotation.set(0, (p.ts || 0) * (.25 + i * .08), i ? -.1 + (p.tc || 0) * .2 : .5 + (p.tu || 0)); }); if (lit) lit.emissiveIntensity = .8 + (p.volt || 0) * 2.5;
  };
  return parts;
}
const beastRest = (t, b, slow = 1) => { const w = Math.min(1, b.v / 3), ph = b.d * .55, s = Math.sin, br = s(t * 1.9); return { y: Math.abs(s(ph)) * .12 * w, breath: br * .02, pitch: s(ph) * .05 * w, bend: s(ph) * .08 * w, nk: -.05 - .15 * w, up: .05 + br * .03, look: s(t * .95) * .22 * (1 - w), jaw: .06, fR: s(ph) * .7 * w + .02, fL: s(ph + .6 + 2.5 * (1 - w * .6)) * .7 * w, hR: s(ph + 3.3) * .7 * w, hL: s(ph + 3.9) * .7 * w, kR: -Math.max(0, s(ph + 1.4)) * .8 * w, kL: -Math.max(0, s(ph + 2)) * .8 * w, jR: -Math.max(0, s(ph + 4.6)) * .6 * w, jL: -Math.max(0, s(ph + 5.2)) * .6 * w, ts: s(t * 1.9), tc: s(t * .95) * .5, volt: 0 }; };
const beastDie = { rank: 9, times: [.15, .4, .7, 1, 1.35, 150], pose(p, s, len, mix) { const k = REPLAY.ease(s / 1.25); mix(p, { roll: 1.45, y: -1.35, nk: -.35, up: -.2, jaw: .35, fR: .5, fL: .3, hR: -.5, hL: -.3, kR: -.3, kL: -.4, fo: .1, ts: .2, tu: -.4, breath: 0, volt: -.35 }, k * k); } };
// The moon bow: grip at the origin, limbs along z, shooting along -y.
function moonbow(K, parent, glow) {
  const { V, group, put, tube, mat, cyl, cone, ball, plate } = K, wood = mat('#b9c7dd', { roughness: .3, metalness: .5 }), gold = mat('#d8a94a', { roughness: .3, metalness: .6 }), g = group(parent, 0, -.06, 0), tilt = group(g);
  for (const s of [1, -1]) { put(tilt, tube([[0, 0, 0], [0, -.16, s * .5], [0, .1, s * 1.05], [0, .5, s * 1.35], [0, .42, s * 1.68]], [.07, .1, .085, .06, .01], 8), wood); put(tilt, tube([[0, -.1, s * .3], [0, -.42, s * .62], [0, -.55, s * 1]], [.07, .06, .005], 7), gold); put(tilt, ball(.08, .08, .08, 10), glow, 0, .02, s * .95); }
  put(tilt, cyl(.075, .075, .34), gold, 0, 0, 0, Math.PI / 2);
  const rod = () => put(tilt, cyl(.014, .014, 1, 5), glow), s1 = rod(), s2 = rod(), arrow = group(tilt), up = V(0, 1, 0), d = V();
  put(arrow, cyl(.028, .028, 1.7, 6), wood, 0, -.55, 0); put(arrow, cone(.09, .3, 6), glow, 0, -1.5, 0, Math.PI); for (const r of [0, 1.57]) put(arrow, plate([[-.1, 0], [.1, 0], [.1, .32], [0, .22], [-.1, .32]], .012), glow, 0, .02, 0, 0, r, 0);
  const span = (m, a, b) => { d.subVectors(b, a); const l = d.length(); m.scale.set(1, l, 1); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, d.normalize()); };
  return (pull, nocked, turn, roll) => { const n = V(0, .42 + pull, 0); span(s1, V(0, .44, 1.62), n); span(s2, V(0, .44, -1.62), n); arrow.position.y = .42 + pull; arrow.visible = nocked > .3; g.rotation.set(turn * 1.45, 0, 0); tilt.rotation.y = roll; };
}
const DRAW = { twist: -1.2, look: 1.15, l: .1, lo: 1.5, le: 0, r: .35, ro: 1.45, re: 2.35, hang: 0, lean: 0, step: .22, tilt: 0 };
const RIDE = { y: 1.42, astride: .95, sit: .75, step: 0, lean: .12, blow: .28, ride: 1 }; // up in the saddle: his back is some 7 yards off the ground
const on = (o) => ({ ...o, pose(p, s, len, mix) { mix(p, RIDE, 1); p.step = 0; const y = p.y; o.pose(p, s, len, mix); Object.assign(p, { y, astride: .95, sit: .75, step: 0 }); } });
const shoot = { rank: 2, times: [-.5, -.25, -.05, .06, .25], pose(p, s, len, mix) { const { env, ease } = REPLAY, k = env(s, -.65, -.4, .15, .5); mix(p, DRAW, k); p.pull = .62 * ease((s + .5) / .4) * (s < 0 ? 1 : Math.exp(-s * 14) * Math.cos(s * 50)) * k; p.nock = s < 0 ? k : 0; mix(p, { ro: 1.75, re: 1.2 }, env(s, 0, .06, .15, .5)); } };
const charge = { rank: 4, times: [-3.4, -2.2, -1, -.1, .05, .2, .5], pose(p, s, len, mix) { const { env, ease } = REPLAY, k = env(s, -3.9, -3.3, .35, .8); mix(p, { ...DRAW, lean: -.08 }, k); p.pull = (.3 + .5 * ease((s + 3.6) / 3.2) + Math.sin(s * 40) * .012) * (s < 0 ? 1 : Math.exp(-s * 12) * Math.cos(s * 45)) * k; p.nock = s < 0 ? k : 0; mix(p, { lean: -.4, ro: 1.9, re: .8, lo: 1.8 }, env(s, 0, .05, .2, .7)); } };
const fan = { rank: 3, times: [-1.5, -.8, -.1, .06, .3], pose(p, s, len, mix) { const { env, ease } = REPLAY, k = env(s, -1.9, -1.4, .2, .6); mix(p, { ...DRAW, tilt: 0 }, k); p.pull = .7 * ease((s + 1.6) / 1.2) * (s < 0 ? 1 : 0) * k; p.nock = s < 0 ? k : 0; p.rollBow = .8 * k; mix(p, { ro: 1.8, re: .9 }, env(s, 0, .06, .2, .6)); } };
const rain = { rank: 3, times: [-.6, -.3, -.05, .08, .35], pose(p, s, len, mix) { const { env, ease } = REPLAY, k = env(s, -.8, -.45, .25, .7); mix(p, { ...DRAW, lo: 2.35, ro: 1, up: .5, lean: -.25 }, k); p.pull = .7 * ease((s + .6) / .45) * (s < 0 ? 1 : 0) * k; p.nock = s < 0 ? k : 0; } };
R.models.sylvestris = {
  reach: 5.2, grow: 1.24, show2d: 1.36, tall: 10.2, scale3d: 2.35, stride: 7.85, idle: 3.307, px: 210,
  rest(t, b) { const p = elfRest(t, b); return { ...p, l: .5 + p.l * .4, le: .75, lo: .35, hang: 1, pull: 0, nock: 0, rollBow: 0, ride: 0, astride: 0, sit: 0 }; },
  acts: { shoot, fan, charge, rain,
    ride: { rank: 1, loop: 3.307, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, RIDE, REPLAY.ease((s + .25) / .5)); } }, shootR: on(shoot), fanR: on(fan), chargeR: on(charge), rainR: on(rain), die: elfDie },
  above: { pose(p) { p.up = (p.up || 0) + .35; if (!p.ride) p.lean = (p.lean || 0) - .1; p.rollBow = 1.15; if (p.hang > .5) { p.l = 1.3; p.hang = .1; p.lo = .25; } } },
  build(T, K) {
    let bow; const e = elf(T, K, { skin: '#e0aa9c', hair: '#4450a8', hair2: '#6673d0', armor: '#6ba47f', trim: '#ecc777', cloth: '#3f7f78', legs: '#8a6f5c', boot: '#7a5a42', cape: '#5a7fc0', glow: '#3fb8ff', hairLong: 1.55, extra(q) {
      bow = moonbow(K, q.L.hand, q.glow); const { put, tube, cyl, cone, ball, group } = K;
      put(q.head, tube([[.33, .24, 0], [.24, .3, .27], [-.1, .34, .43]], [.03, .03, .02], 6), q.trim); put(q.head, tube([[.33, .24, 0], [.24, .3, -.27], [-.1, .34, -.43]], [.03, .03, .02], 6), q.trim); put(q.head, ball(.05, .08, .05, 8), q.glow, .37, .27, 0);
      const qv = group(q.chest, -.42, .75, .1); qv.rotation.x = .45; put(qv, cyl(.17, .12, 1.15, 10), q.armor); put(qv, K.ring(.17, .035, 14), q.trim, 0, .55, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i * 1.05; put(qv, cyl(.018, .018, .5, 5), q.trim, Math.cos(a) * .09, .75, Math.sin(a) * .09); put(qv, cone(.06, .2, 4), q.glow, Math.cos(a) * .09, 1, Math.sin(a) * .09); }
    } });
    return { root: e.root, pose(p, t) { e.pose(p, t); bow(p.pull || 0, p.nock || 0, p.hang || 0, p.rollBow || 0); } };
  },
};
const cat = (o) => ({ rank: 2, ...o });
R.models.stormwraith = {
  reach: 8.2, tall: 9.6, scale3d: 2.25, stride: 11.42, idle: 3.307, px: 270, grow: 1.22, show2d: 1.4,
  rest(t, b) { const p = beastRest(t, b); return { ...p, armor: 0 }; },
  acts: {
    clawR: cat({ times: [-.4, -.2, -.05, .05, .2, .4], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { fR: 1.5, kR: .5, fr: .35, y: .1, look: .3, jaw: .35 }, env(s, -.45, -.15, -.1, .02)); mix(p, { fR: .75, kR: 0, fr: -.12, bend: -.25, look: -.3, jaw: .5 }, env(s, -.08, .03, .12, .5)); } }),
    clawL: cat({ times: [-.4, -.2, -.05, .05, .2, .4], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { fL: 1.5, kL: .5, fr: .35, y: .1, look: -.3, jaw: .35 }, env(s, -.45, -.15, -.1, .02)); mix(p, { fL: .75, kL: 0, fr: -.12, bend: .25, look: .3, jaw: .5 }, env(s, -.08, .03, .12, .5)); } }),
    rend: cat({ rank: 3, times: [-.55, -.3, -.08, .05, .25, .5], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { pitch: .55, y: .35, fR: 1.6, fL: 1.5, kR: .3, kL: .3, hR: -.3, hL: -.3, jaw: .7, up: .2, volt: .5 }, env(s, -.65, -.25, -.1, .03)); mix(p, { pitch: -.12, y: -.25, fR: .9, fL: .85, jaw: .8, nk: -.3, volt: .7 }, env(s, -.08, .04, .2, .6)); } }),
    leap: cat({ rank: 5, loop: 1, times: [.2], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { pitch: .1, fR: 1.35, fL: 1.2, kR: .15, kL: .15, hR: -1.15, hL: -1.25, jR: -.1, jL: -.1, jaw: .6, tu: -.4, nk: .1, volt: .9 }, env(s, -.12, .06, len - .06, len + .06)); } }),
    land: cat({ rank: 5, times: [.02, .15, .35, .6], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { y: -.6, pitch: -.1, fR: .7, fL: .6, kR: -.8, kL: -.8, hR: .5, hL: .5, jR: -.7, jL: -.7, jaw: .7, nk: -.25, up: .3, volt: 1 }, env(s, -.02, .05, .2, .8)); } }),
    roar: cat({ rank: 4, times: [-.4, 0, .4, .8, 1.3], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { pitch: .22, nk: .45, up: .35, jaw: .85, look: Math.sin(s * 9) * .08, volt: .9, tu: .4, breath: .04, fR: .1, fL: -.1 }, env(s, -.6, -.1, 1, 1.6)); } }),
    die: beastDie },
  above: { pose(p) { p.up = (p.up || 0) + .15; p.volt = Math.max(p.volt || 0, .2); } },
  build(T, K) {
    const b = beast(T, K, { fur: '#7d8cc9', dark2: '#525fa6', light: '#dbe4ff', dark: '#4a5488', eye: '#7fe9ff', stripe: '#1fb4ff', shag: .24, mane: '#6675b8', teeth: true, extra(q) {
      // the saddle she rides him in later, his collar and his moon-silver faceplate
      const { group, put, ball, ring, mat, tube, plate, glowing, cone } = K, silver = mat('#c3cfe6', { roughness: .3, metalness: .55 }), gold = mat('#d8a94a', { roughness: .3, metalness: .55 }), hide = mat('#7b3f8f', { roughness: .8 }), gem = glowing('#1fa8ff', .9), sad = group(q.body, .1, .55, 0);
      put(sad, ball(1, .52, .92, 22), hide, -.05, .02, 0); put(sad, ball(.55, .3, .5, 16), silver, -.05, .42, 0); put(sad, ball(.18, .34, .42, 14), silver, -.55, .62, 0); put(sad, ball(.13, .26, .2, 12), gold, .48, .62, 0);
      for (const s of [1, -1]) { const f = put(sad, plate([[-.6, 0], [.6, 0], [.5, -.95], [0, -1.35], [-.5, -.95]], .05), hide, 0, .05, s * .92, s * -.1); f.scale.z = 1; const e = put(sad, ring(.17, .035, 14), gold, .1, -1, s * 1.04); e.rotation.y = 0; put(sad, ball(.09, .09, .05, 10), gem, 0, -.55, s * 1.03); }
      const col = group(q.neck, .05, .05, 0); put(col, ring(.86, .13, 26), silver, 0, 0, 0, 0, Math.PI / 2, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(col, cone(.09, .4, 6), silver, .02, Math.cos(a) * 1.08, Math.sin(a) * 1.08, a).rotation.set(a, 0, 0); }
      const fp = group(q.head, .2, .5, 0); fp.rotation.z = -.38; put(fp, plate([[-.35, .26], [.05, .3], [.42, .06], [.5, 0], [.42, -.06], [.05, -.3], [-.35, -.26]], .06), silver, 0, 0, 0, Math.PI / 2, 0, 0); put(fp, ball(.1, .06, .1, 10), gem, .05, .05, 0);
    } });
    return { root: b.root, pose(p) { b.pose(p); } };
  },
};
})(globalThis.REPLAY);
