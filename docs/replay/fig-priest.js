// Priests in their two other shapes. Killed, they rise as an angel, half as big again, and heal on until the form ends (F.spirit, core.js). In Shadowform they are a violet shade of themselves (F.shadow).
// Both are the raider's own figure in another paint (`cloak`), so race, robe, hood and staff stay. Hooks: figures-priest-hooks.py.
(function (R) {
'use strict';
const T = THREE, K = R.figKit, PI = Math.PI, cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
const X = R.priest = {};
// ---- paint: `k` = how far into the form, `a` = how solid ----
const LOOK = {
  angel: 'vec3 c = vKind > 1.5 ? outgoingLight * 1.25 : mix(outgoingLight * 1.25, vec3(1., .9, .62) * (.3 + lum * 1.05), vKind > .5 ? .05 : .45); c += rim * vec3(1., .7, .2) * .7; float a = uA * mix(.8, 1., rim) * smoothstep(-.1, .75, vP.y);',
  shade: 'vec3 c = vKind > 1.5 ? vec3(.86, .5, 1.) * 1.5 : mix(vec3(.02, .004, .05), vec3(.25, .075, .46), min(1., lum * 1.4)); c += rim * vec3(.46, .13, .95) * .95; float a = uA * mix(.78, 1., rim) * mix(.25, 1., smoothstep(0., .8, vP.y + .16 * sin(vP.z * 9. + uT * 2.6) * sin(vP.x * 8. - uT * 1.9)));' };
K.cloak = (kind) => { const u = { uK: { value: 1 }, uA: { value: 1 }, uT: { value: 0 } }, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide, transparent: true, depthWrite: false }); m.forceSinglePass = true;
  m.onBeforeCompile = (q) => { Object.assign(q.uniforms, u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind;varying float vKind;varying vec3 vP;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvKind = aKind; vP = transformed;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind;varying vec3 vP;uniform float uK, uA, uT;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vKind > .5) { roughnessFactor = .34; metalnessFactor = .38; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vKind > 1.5) { totalEmissiveRadiance += diffuseColor.rgb; diffuseColor.rgb = vec3(0.); } else totalEmissiveRadiance += diffuseColor.rgb * .17;')
      .replace('#include <opaque_fragment>', `{ float lum = dot(outgoingLight, vec3(.3, .59, .11)), rim = pow(1. - abs(dot(normalize(vViewPosition), normalize(normal))), 2.); ${LOOK[kind]} outgoingLight = mix(outgoingLight, c, uK); diffuseColor.a = mix(1., a, uK); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'cloak-' + kind; m.set = (k, a, t) => { u.uK.value = k; u.uA.value = a; u.uT.value = t; }; return m; };

// ---- wings: two joints a side, feathers in three rows. top = the joint they hang on, y = shoulder height ----
X.wings = (top, y, z) => { const white = '#fffdf4', gold = '#f1cf84', parts = [];
  const quill = (g, u, v, turn, l, w, x, n) => { K.put(g, K.sheet([[-w * .28, 0], [-w * .5, l * .5], [-w * .4, l * .84], [0, l], [w * .3, l * .86], [w * .42, l * .5], [w * .28, 0]], .025), K.matte(white, n ? '#f7e6bd' : gold), [u, v, x], [0, 0, turn]); if (!K.low && !n) K.put(g, K.box(.026, l * .8, .06), K.matte('#c9973a'), [u - Math.sin(turn) * l * .4, v + Math.cos(turn) * l * .4, x], [0, 0, turn]); };
  const row = (g, a, b, n, turn, l, w, x, tip) => { for (let i = 0; i < n; i++) { const k = i / (n - 1); quill(g, lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(turn[0], turn[1], k), lerp(l[0], l[1], k), w, x + i * .004, tip); } }; // turn: 0 = up, PI = down, more = outwards
  for (const s of [1, -1]) { const arm = K.group(top, [-.2 * z, y, s * .13 * z]), near = K.group(arm), hand = K.group(arm, [0, .82, s * 1.05]), flip = [0, -s * PI / 2, 0]; const a = K.group(near, null, flip, [1, 1, 1]), b = K.group(hand, null, flip, [1, 1, 1]);
    row(a, [.1, .02], [1.02, .74], 8, [PI + .02, PI + .3], [1, 1.75], .27, .05); row(a, [.08, .05], [1.02, .8], 7, [PI + .02, PI + .3], [.62, 1.02], .25, 0, 1); row(a, [.08, .1], [1, .84], 6, [PI, PI + .3], [.34, .52], .22, -.05, 1); K.put(a, K.lock([[0, 0, 0], [.35, .42, 0], [.75, .76, 0], [1.06, .84, 0]], [.075, .1, .1, .085], 1, 7, 8), K.matte(white));
    row(b, [.02, -.05], [1.12, .3], 9, [PI + .32, PI * 1.5 + .28], [1.8, 1.45], .25, .05); row(b, [.02, 0], [1.05, .32], 8, [PI + .32, PI * 1.5 + .2], [1.08, .82], .23, 0, 1); row(b, [.02, .03], [.95, .34], 6, [PI + .3, PI * 1.5 + .1], [.55, .42], .2, -.05, 1); K.put(b, K.lock([[0, 0, 0], [.4, .22, 0], [.85, .34, 0], [1.2, .33, 0]], [.085, .08, .06, .03], 1, 7, 8), K.matte(white));
    parts.push({ s, arm, near, hand }); }
  return { parts, bake() { let n = 0; for (const p of parts) for (const g of [p.near, p.hand]) { K.bake(g); n += g.userData.tris; } return n; },
    // open 0..1: folded behind the back to spread; beat = a stroke on top of the slow one, for a spell
    move(t, open, beat) { const w = Math.sin(t * 2.3), late = Math.sin(t * 2.3 - .8); for (const { s, arm, hand } of parts) { const up = lerp(-.75, .1 + .17 * w + .22 * beat, open), back = lerp(1.25, .42 - .1 * w - .2 * beat, open); arm.rotation.set(-s * up, -s * back, 0); hand.rotation.set(-s * lerp(-1.5, .02 + .16 * late + .1 * beat, open), -s * lerp(.5, .16 - .1 * late, open), 0); } } }; };
X.halo = (g) => { const h = K.group(g, [-.08, .86, 0], [0, 0, -.16]); K.put(h, K.ring(.36, .032, 30, 6), K.glow('#ffe695'), null, [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; K.put(h, K.gem(.05), K.glow('#fff6cf'), [Math.cos(a) * .36, 0, Math.sin(a) * .36], null, [1, 1.5, 1]); } };

// ---- the angel in the scene ----
const RISE = .9, FADE = 1, made = new Map(); let now = null; // begins this long after the fall; fades this long at the end
X.angelOf = (r) => { const f = made.get(r); return f && f.g.visible ? f : null; };
// one raider at t; `room` = { scene, size (of the usual figures), glow, dust, marks, cam, px }
const BIG = 1.45; // times a raider's size
X.spirit = (t, i, room) => { const F = R.fight, r = F.raid[i]; if (r.cls !== 'Priest' || !r.dead.length) return; const d = r.dead.find((q) => q[3] && t >= q[0] + RISE && t < Math.min(q[1], q[3] + FADE)); let f = made.get(r); if (f && now !== room.scene) f = null; if (!d) { if (f) f.g.visible = false; return; }
  if (!f) { now = room.scene; f = R.figure(Object.assign({}, r, { body: 'angel', of: r })); f.g.scale.setScalar(room.size * BIG); room.scene.add(f.g); made.set(r, f); f.paint = K.cloak('angel'); f.cloak(f.paint); }
  const p = F.at(r.g, d[0]), s = t - d[0] - RISE, up = ease(s / 1.3), end = cl((t - d[3]) / FADE), y = lerp(-.9, 1.7, up) + Math.sin(t * 1.5 + i) * .28 * up + end * end * 5, c = R.deeds ? K.casting(R.deeds(i).casts, t) : { out: 0 }, near = F.at(r.g, t);
  f.g.visible = true; f.g.position.set(p.x, y, p.z); f.g.rotation.set(0, lerp(p.f, near.f, up), 0); f.g.scale.setScalar(room.size * lerp(1, BIG, up) * (1 - .25 * end)); f.top.rotation.z = 0; const see = .93 * ease(s / .5) * (1 - ease(end)); f.g.visible = see > .1; f.paint.set(1, see, t);
  f.pose(t, { i, walk: 0, step: 0, act: 0, over: -1, fell: -1, wait: 9, gone: 9 }); f.wings.move(t, ease((s - .35) / 1) * (1 - .4 * end), c.out); f.near(room.cam, room.px);
  const { glow, marks } = room, k = up * (1 - end), z = room.size / 1.75; if (s < 1) for (let j = 0; j < 26; j++) { const a = j * 2.4, q = cl(s - K.hash(j) * .25); glow.put(p.x + Math.cos(a) * (.6 + q * 2.2), .3 + q * (3 + K.hash(j + .5) * 8), p.z + Math.sin(a) * (.6 + q * 2.2), 1.3 * (1 - s), '#ffe9a6', .8 * (1 - s)); }
  marks.put(p.x, p.z, 2.6 * z, 2, '#ffe08a', .3 * k, .16); for (let j = 0; j < 22; j++) { const q = (t * .32 + K.hash(j * 1.3)) % 1, a = j * 2.399 + t * .4; glow.put(p.x + Math.cos(a) * (1.7 - q * .8) * z, y - .4 + q * 4.4 * z, p.z + Math.sin(a) * (1.7 - q * .8) * z, .5, '#ffefb8', .55 * k * Math.sin(q * PI)); }
  if (end > 0) for (let j = 0; j < 24; j++) { const a = j * 2.4; glow.put(p.x + Math.cos(a) * (1 + end * 2.5), y + K.hash(j) * 5 * z + end * 2, p.z + Math.sin(a) * (1 + end * 2.5), .8, '#fff3c4', .8 * Math.sin(end * PI)); } };

// ---- the shade ----
X.shade = (t, i, f, p, room) => { if (!f.cloak) return; const k = R.fight.shadow(i, t); if (k <= .01) { if (f.dim) { f.cloak(null); f.dim = false; } return; } f.paint = f.paint || K.cloak('shade'); if (!f.dim) { f.cloak(f.paint); f.dim = true; } f.paint.set(k, .95, t + i);
  const { glow, dust } = room, z = room.size / 1.75, y = f.g.position.y; // smoke that curls off the hem and the shoulders, a few sparks in it
  for (let j = 0; j < 15; j++) { const q = (t * (.38 + .2 * K.hash(j + i)) + K.hash(j * 1.7 + i)) % 1, a = j * 2.399 + i + Math.sin(t * .7 + j) * .5 + q * 1.6, low = j % 3, r = (low ? 1.05 + q * .75 : .55 + q * .5) * z; dust.put(p.x + Math.cos(a) * r, y + (low ? .15 + q * 1.9 : 2.9 + q * 1.9) * z, p.z + Math.sin(a) * r, (.55 + q * .85) * z, j % 2 ? '#2b0d52' : '#4c1d8c', .8 * k * Math.sin(q * PI)); if (j % 4 === 0) glow.put(p.x + Math.cos(a) * r * 1.1, y + (.4 + q * 4) * z, p.z + Math.sin(a) * r * 1.1, .42, '#b05cff', .7 * k * Math.sin(q * PI)); } };
})(globalThis.REPLAY = globalThis.REPLAY || {});
