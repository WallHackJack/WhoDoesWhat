// Elder Minderel, his Huntresses, druids and sentinels, and Ala'ro, the white bear the raid heals.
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
    put(head, ball(.1, .1, .13, 10), eye, .47, .17, s * .27); const br = put(head, ball(.2, .06, .15, 10), skin, .4, .315, s * .27); br.rotation.set(s * (o.gentle ? .3 : -.45), 0, -.3);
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
// A moonglaive: a ring with three hooked blades, lying in its own xy plane.
function glaive(K, parent, metal, glow, s = 1) { const { group, put, ring, plate, ball } = K, g = group(parent); g.scale.setScalar(s); put(g, ring(.24, .055, 20), metal); put(g, ball(.09, .09, .06, 10), glow); for (let i = 0; i < 3; i++) { const q = group(g); q.rotation.z = i * 2.094; put(q, plate([[.2, -.12], [.55, -.2], [.95, .02], [1.12, .42], [.82, .2], [.5, .12], [.2, .16]], .05), metal, 0, 0, -.025); put(q, ball(.05, .05, .05, 8), glow, .55, -.02, 0); } return g; }
// Clear crystal that closes round somebody.
function crystals(K, parent, r, h) { const { T, group, put, cone, cyl } = K, g = group(parent), m = new T.MeshStandardMaterial({ color: '#8fdcff', emissive: '#1f7fd0', emissiveIntensity: .55, roughness: .08, transparent: true, opacity: .62, flatShading: true, depthWrite: false }); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = i < 4 ? r * .35 : r * (.75 + .25 * R.hash(i)), l = i < 4 ? h * (.85 + .2 * R.hash(i)) : h * (.35 + .4 * R.hash(i + .5)), c = put(g, cone(l * .2, l, 6), m, Math.cos(a) * q, l * .46, Math.sin(a) * q, Math.sin(a) * q * .22, a, -Math.cos(a) * q * .22); c.castShadow = false; } return (k) => { g.visible = k > .02; g.scale.set(.6 + .4 * k, Math.max(.01, k), .6 + .4 * k); }; }
const frozen = { rank: 6, loop: 3, times: [0], pose(p, s, len, mix) { const k = REPLAY.env(s, -.05, .3, len - .25, len + .05); mix(p, { ice: 1, breath: 0, twist: 0, look: 0, step: 0, lean: -.05, up: .1, r: .5, l: .5, re: 1.6, le: 1.6, ro: .1, lo: .1 }, k); } };
const swing = (k) => ({ rank: 1, times: [-.4, -.2, -.05, .05, .2, .42], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, k ? { r: 2.6, re: .6, ro: .4, twist: -.5, step: .2 } : { r: .9, re: .9, ro: 1.3, twist: -.8, step: -.2 }, env(s, -.5, -.2, -.12, .02)); mix(p, k ? { r: .9, re: .1, ro: 0, twist: .55, lean: .32, step: .5 } : { r: 1.35, re: .1, ro: -.3, twist: .75, lean: .2, step: .45 }, env(s, -.1, .03, .12, .5)); } });
const cast = { rank: 2, times: [-1.2, -.6, -.1, .06, .35], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { l: 2.6, le: .3, lo: .35, r: .9, re: .7, ro: .4, lean: -.1, up: .3, orb: 1 }, env(s, -1.6, -1.1, -.12, .03)); mix(p, { l: 1.45, le: .05, lo: .1, twist: -.35, lean: .22, step: .3, orb: .5 }, env(s, -.08, .04, .2, .6)); } };
const channel = { rank: 1, loop: 3.307, times: [0, 1, 2], pose(p, s, len, mix) { mix(p, { l: 1.5, r: 1.5, le: .12, re: .12, lo: .22, ro: .22, lean: .1 + Math.sin(s * 1.9) * .03, up: .1, orb: 1, step: .2, twist: 0, look: 0 }, REPLAY.env(s, -.1, .5, len - .2, len + .3)); } };

R.models.minderel = {
  reach: 5.4, tall: 11.4, scale3d: 2.5, stride: 7.85, idle: 3.307, px: 216,
  rest(t, b) { const p = elfRest(t, b); return { ...p, r: .75 + p.r * .25, re: .5, ro: .3, orb: 0, ice: 0 }; },
  acts: { swing: swing(1), sweep: swing(0), cast, channel, frozen, die: elfDie },
  above: { pose(p) { p.up = (p.up || 0) + .3; p.lean = (p.lean || 0) - .1; } },
  build(T, K) {
    let st, orb, ice; const e = elf(T, K, { skin: '#b79ad0', hair: '#dfeee4', hair2: '#b6d6c4', armor: '#8a6a45', trim: '#b7d86a', cloth: '#4d8a55', cape: '#3f6f48', glow: '#66ff9a', eye: '#ffe27a', robe: true, sleeve: true, beard: true, male: true, hairLong: 1.35, extra(q) {
      const { put, tube, ball, group, cone, plate, mat, spike, V, ico } = K, bark = mat('#7c5a3a', { roughness: .95 }), leaf = mat('#8fd05a'), leaf2 = mat('#5fae4c'), bone = mat('#e6d6b0');
      // antlers, thorn briars on the shoulders and a cloak of leaves
      for (const s of [1, -1]) { put(q.head, tube([[.02, .4, s * .2], [-.12, .8, s * .5], [-.02, 1.25, s * .72], [.12, 1.6, s * .62]], [.085, .075, .055, .005], 8), bone); put(q.head, tube([[-.1, .75, s * .47], [.2, .95, s * .6], [.4, 1.25, s * .62]], [.055, .045, .004], 7), bone); put(q.head, tube([[-.04, 1.15, s * .69], [-.2, 1.4, s * .95], [-.18, 1.7, s * 1.08]], [.05, .04, .004], 7), bone);
        const a = s > 0 ? q.R.a : q.L.a; put(a, tube([[-.3, .1, 0], [-.05, .36, s * .12], [.28, .2, s * .25], [.1, 0, s * .42], [-.25, .12, s * .35]], [.05, .08, .075, .07, .02], 8), bark); for (let i = 0; i < 6; i++) put(a, cone(.055, .36, 5), q.trim, -.2 + i * .09, .32 - Math.abs(i - 2) * .05, s * (.05 + .07 * i), s * .6, 0, .5 - i * .25); for (let i = 0; i < 9; i++) put(a, plate([[0, 0], [.1, -.14], [0, -.42], [-.1, -.14]], .015), i % 2 ? leaf : leaf2, Math.cos(i * .7) * .28, .05 - (i % 3) * .06, s * (.1 + Math.sin(i * .7) * .25), .3 * s, i, 0); }
      for (let i = 0; i < 26; i++) { const u = (i % 5 - 2) / 2, r = Math.floor(i / 5); put(q.chest, plate([[0, .08], [.13, -.14], [0, -.52], [-.13, -.14]], .015), (i + r) % 2 ? leaf : leaf2, -.42 - r * .045, 1 - r * .17, u * (.36 + r * .05), 0, -Math.PI / 2, 0).rotation.set(0, -Math.PI / 2 + u * .5, u * .2); }
      // a living staff that holds a green light
      st = group(q.R.hand, .02, 0, 0); put(st, tube([[0, -1.9, 0], [.06, -.9, .04], [-.05, 0, 0], [.05, 1, -.04], [0, 1.75, 0]], [.05, .075, .065, .085, .1], 8), bark); for (let i = 0; i < 4; i++) { const a = i * 1.57; put(st, tube([[0, 1.7, 0], [Math.cos(a) * .32, 2, Math.sin(a) * .32], [Math.cos(a) * .36, 2.4, Math.sin(a) * .36], [Math.cos(a) * .08, 2.75, Math.sin(a) * .08]], [.07, .055, .045, .005], 7), bark); put(st, plate([[0, 0], [.1, .12], [0, .38], [-.1, .12]], .015), leaf, Math.cos(a) * .38, 2.2, Math.sin(a) * .38, 0, -a, -.5); } put(st, ico(.21, 1), q.glow, 0, 2.18, 0);
      orb = put(q.L.hand, ball(.26, .26, .26, 14), q.glow, 0, -.34, 0); orb.castShadow = false; ice = crystals(K, q.root, 1.25, 4.6);
    } });
    return { root: e.root, pose(p, t = 0) { e.pose(p, t); st.rotation.z = -(p.r || 0) - (p.re || 0) + (p.lean || 0) * .5 - .1; orb.scale.setScalar(Math.max(.01, p.orb || 0) * (1 + Math.sin(t * 9) * .08)); ice(p.ice || 0); } };
  },
};
// The two Huntresses differ in their hair, as in their portraits.
const huntress = (hair, hair2, cape) => ({
  reach: 4.9, tall: 8.8, scale3d: 2.05, stride: 7.85, idle: 3.307, px: 176,
  rest(t, b) { const p = elfRest(t, b); return { ...p, r: .45 + p.r * .7, re: .95, ro: .35, blade: 1, turn: 0 }; },
  acts: { swing: swing(0), swing2: swing(1),
    hurl: { rank: 2, times: [-.4, -.15, .02, .15, .4], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { r: 1.2, re: .9, ro: 1.5, twist: -.95, lean: -.05, step: -.25 }, env(s, -.55, -.2, -.08, .04)); mix(p, { r: 1.5, re: .05, ro: -.1, twist: .75, lean: .28, step: .5 }, env(s, -.05, .06, .18, .55)); p.blade = 1 - env(s, .02, .05, .55, .75); } },
    aim: { ...cast, rank: 3 },
    gather: { rank: 4, loop: 1.2, times: [0, 1], pose(p, s, len, mix) { mix(p, { y: -.3, kneel: .5, sit: .35, lean: .25, r: 1.9, re: 1.1, ro: .2, l: 1.9, le: 1.1, lo: .2, up: -.1, turn: s * 9, look: 0, twist: 0, step: .2 }, REPLAY.env(s, -.1, .6, len - .15, len)); } },
    rage: { rank: 5, loop: .75, times: [0, 1, 2, 3, 4, 5], pose(p, s, len, mix) { const k = REPLAY.env(s, -.05, .2, len - .3, len); mix(p, { r: 1, re: .1, ro: 1.25, l: 1, le: .1, lo: 1.25, lean: .1, y: .12, step: .25, blow: .6, look: 0, twist: 0 }, k); p.spin = -s * 8.378 * (k > .5 ? 1 : 0); p.turn = s * 20; } },
    die: elfDie },
  above: { pose(p) { p.up = (p.up || 0) + .35; p.lean = (p.lean || 0) - .1; p.flat = 1; } },
  build(T, K) {
    let g; const e = elf(T, K, { skin: '#e7c3c6', hair, hair2, armor: '#c3bcc9', trim: '#a8557a', cloth: '#7f4f86', legs: '#6a5a78', boot: '#8d8296', cape, glow: '#7fd0ff', hairLong: 1.2, paint: '#3e2350', extra(q) {
      const { put, tube, mat, group } = K, steel = mat('#dbe6f5', { roughness: .2, metalness: .65 }), dark = mat('#4b3b63'); put(q.head, tube([[.36, .2, 0], [.25, .3, .28], [-.12, .38, .44]], [.03, .035, .02], 6), dark); put(q.head, tube([[.36, .2, 0], [.25, .3, -.28], [-.12, .38, -.44]], [.03, .035, .02], 6), dark);
      const w = group(q.R.hand, .08, -.12, 0); g = glaive(K, w, steel, q.glow, .95); g.userData.w = w; const sh = glaive(K, q.chest, steel, q.glow, .55); sh.position.set(-.5, .6, 0); sh.rotation.y = Math.PI / 2;
    } });
    return { root: e.root, pose(p, t = 0) { e.pose(p, t); const k = Math.max(.01, p.blade === undefined ? 1 : p.blade); g.scale.setScalar(.95 * k); g.rotation.z = p.turn || 0; g.userData.w.rotation.x = p.flat ? 1.35 : .2; } };
  },
});
R.models.aelandra = huntress('#3a46a0', '#5563cc', '#56609f'); R.models.sylandris = huntress('#6f9a5f', '#93b97c', '#5c7f54');
R.models.sentinel = {
  reach: 3.3, tall: 6.9, scale3d: 1.62, stride: 7.85, idle: 3.307, px: 104,
  rest(t, b) { const p = elfRest(t, b); return { ...p, r: .5 + p.r * .7, re: .9, ice: 0 }; },
  acts: { swing: { ...swing(0), times: [-.35, -.12, .05, .3] }, frozen, die: { ...elfDie, times: [.2, .6, 1, 1.35] } },
  above: { pose(p) { p.up = (p.up || 0) + .35; p.lean = (p.lean || 0) - .1; } },
  build(T, K) {
    let ice; const e = elf(T, K, { skin: '#e3b9cb', hair: '#2f98a8', hair2: '#52bdc6', armor: '#7e8f86', trim: '#d6c07c', cloth: '#3f6f4e', legs: '#4c5a50', boot: '#5b4a3c', cape: '#35604a', glow: '#8affc0', paint: '#5f8a2c', hairLong: 1.1, extra(q) { const { put, plate, mat, cyl, group, tube } = K, w = group(q.R.hand, .05, 0, 0); w.rotation.z = 1.35; put(w, cyl(.04, .04, 1.1, 7), q.trim); for (const s of [1, -1]) { const b = put(w, plate([[-.08, 0], [.12, .06], [.24, .55], [.1, 1.1], [.04, .6], [-.08, .3]], .04), mat('#dfeaf2', { roughness: .2, metalness: .6 }), 0, .5 * s, -.02); if (s < 0) b.rotation.z = Math.PI; } put(q.chest, tube([[-.35, .2, -.5], [-.5, .7, 0], [-.35, 1.25, .5]], [.04, .06, .04], 6), q.trim); ice = crystals(K, q.root, 1, 4); } });
    return { root: e.root, pose(p, t = 0) { e.pose(p, t); ice(p.ice || 0); } };
  },
};
// Druid of the Talon: hooded in crow feathers, with a beak, arms that are wings.
R.models.talon = {
  reach: 3.9, tall: 7.4, scale3d: 1.68, stride: 7.85, idle: 3.307, px: 116,
  rest(t, b) { const p = elfRest(t, b); return { ...p, orb: 0 }; },
  acts: { swing: { ...swing(1), times: [-.35, -.12, .05, .3] }, channel, die: { ...elfDie, times: [.2, .6, 1, 1.35] } },
  above: { pose(p) { p.up = (p.up || 0) + .25; p.ro = (p.ro || 0) + .35; p.lo = (p.lo || 0) + .35; } },
  build(T, K) {
    let orb; const e = elf(T, K, { skin: '#a98bc6', hair: '#5f58a0', armor: '#6b5a94', trim: '#d8b45c', cloth: '#6a62b0', cape: '#574fa0', glow: '#b06bff', eye: '#ffd24a', robe: true, sleeve: true, bare: true, hood: true, extra(q) {
      const { put, plate, mat, ball, spike, V, cone } = K, f = [mat('#7a72bc'), mat('#a49be0'), mat('#5a5296')], horn = mat('#e2b04a', { roughness: .4 }), quill = (l, w) => plate([[0, 0], [w, -l * .3], [w * .7, -l * .8], [0, -l], [-w * .7, -l * .8], [-w, -l * .3]], .02);
      put(q.head, ball(.46, .47, .44, 18), f[2], -.09, .08, 0); put(q.head, spike([V(.28, .16, 0), V(.62, .12, 0), V(.8, -.22, 0)], .17), horn); for (let i = -3; i < 4; i++) put(q.head, quill(.75, .1), f[(i + 9) % 3], -.1 - Math.abs(i) * .05, .5 - Math.abs(i) * .07, i * .1, 0, 0, 0).rotation.set(i * .25, Math.PI / 2, 2.2, 'ZYX');
      for (const s of [1, -1]) { const a = s > 0 ? q.R : q.L; for (let i = 0; i < 6; i++) put(a.a, quill(.75 + i * .05, .13), f[i % 3], -.12, -.02 - i * .13, s * .1, 0, Math.PI / 2, 0).rotation.set(s * .25, Math.PI / 2 - s * .2, -.35 * s); for (let i = 0; i < 5; i++) put(a.el, quill(.9 - i * .08, .12), f[(i + 1) % 3], -.14, -.05 - i * .13, 0, 0, Math.PI / 2, 0).rotation.set(0, Math.PI / 2 + .2, -.2); for (let i = 0; i < 7; i++) put(q.chest, quill(.5, .12), f[i % 3], Math.cos(i * .5) * .3 - .02, 1.12, s * (.12 + Math.sin(i * .5) * .4), 0, 0, 0).rotation.set(-s * .6, -i * .5 * s, 0); }
      orb = put(q.L.hand, ball(.22, .22, .22, 12), q.glow, 0, -.3, 0);
    } });
    return { root: e.root, pose(p, t = 0) { e.pose(p, t); orb.scale.setScalar(Math.max(.01, p.orb || 0) * (1 + Math.sin(t * 11) * .1)); } };
  },
};
const claws = { clawR: { times: [-.35, -.15, .03, .2, .4], pose(p, s, len, mix) { const { env } = REPLAY; mix(p, { fR: 1.5, kR: .5, fr: .35, y: .1, look: .3, jaw: .35 }, env(s, -.45, -.15, -.1, .02)); mix(p, { fR: .75, kR: 0, fr: -.12, bend: -.25, look: -.3, jaw: .5 }, env(s, -.08, .03, .12, .5)); } },
  roar: { rank: 3, times: [-.5, 0, .5, 1, 1.6], pose(p, s, len, mix) { mix(p, { pitch: .95, y: 1.05, fR: 1.5 + Math.sin(s * 6) * .15, fL: 1.35 - Math.sin(s * 6) * .15, fo: .45, kR: .3, kL: .3, hR: 0, hL: -.1, nk: -.3, up: .1, jaw: .85, look: Math.sin(s * 8) * .1 }, REPLAY.env(s, -.7, -.05, 1.3, 2.1)); } } };
R.models.claw = {
  reach: 5, tall: 6.1, scale3d: 1.42, stride: 11.42, idle: 3.307, px: 150, rest: beastRest,
  acts: { ...claws, die: { ...beastDie, times: [.2, .6, 1, 1.35] } }, above: { pose(p) { p.up = (p.up || 0) + .15; } },
  build(T, K) { const b = beast(T, K, { bear: true, fur: '#a97c58', dark2: '#4fae9c', mane: '#8a6245', light: '#d9b98f', dark: '#5e3f2c', eye: '#ffcf3a', shag: .3, extra(q) { const { put, ball, ring, mat, cone } = K, gold = mat('#e2b04e', { roughness: .3, metalness: .5 }); for (const s of [1, -1]) { put(q.front, ball(.5, .42, .34, 16), gold, .1, .62, s * .95); put(q.front, cone(.12, .55, 7), gold, .1, 1.05, s * 1.12, s * .5); for (let i = 0; i < 3; i++) put(q.front, ball(.34 - i * .05, .06, .09, 10), mat('#7b4a92'), .1, .35 - i * .18, s * (1.3)); } } }); return { root: b.root, pose(p) { b.pose(p); } }; },
};
// Ala'ro: a huge white bear, lying drained until the raid has healed him.
R.models.alaro = {
  reach: 10.5, tall: 13, scale3d: 2.9, stride: 11.42, idle: 3.307, px: 270, grow: 1.25, show2d: 1.44, still: true, rest: beastRest,
  acts: { ...claws, weak: { rank: 2, loop: 6.614, times: [0, 1, 2], pose(p, s, len, mix) { const br = Math.sin(s * .95); mix(p, { y: -1.28 + br * .03, fR: 1.42, fL: 1.35, fo: .12, kR: .1, kL: .1, hR: 1.2, hL: 1.25, ho: .25, jR: -1.9, jL: -1.9, nk: -.55, up: .25 + br * .03, look: -.15, tilt: .12, jaw: .08, breath: br * .035 }, 1 - REPLAY.ease((s - len + 3) / 3)); } }, die: beastDie },
  above: { pose(p) { p.up = (p.up || 0) + .6; p.nk = (p.nk || 0) + .1; } }, // head up, or he is all back
  build(T, K) { const few = R.fewFur; R.fewFur = 0; const b = beast(T, K, { bear: true, fur: '#ffffff', light: '#ffffff', gentle: true, dark: '#8d97a3', mane: '#ffffff', eye: '#4fc4ff', shag: .36, claw: '#3a3a46', extra(q) { const { put, tube, mat, ball } = K, sc = mat('#a9b4c2'); for (const s of [1, -1]) for (let i = 0; i < 2; i++) put(q.head, tube([[.2 - i * .18, .5, s * .3], [.1 - i * .18, .42, s * .5], [.05 - i * .18, .15, s * .58]], [.01, .03, .005], 5), sc); } }); R.fewFur = few; return { root: b.root, pose(p) { b.pose(p); } }; },
};
})(globalThis.REPLAY);
