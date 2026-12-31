// A training dummy: a post with a sack of straw on it, a target painted on both sides. The boss's is a bigger one in armor and a horned helmet. Everything looks along +x (kit3d.js).
(function (R) {
'use strict';
const PI = Math.PI, { sin, cos } = Math, env = (s, a, b, c, d) => R.cl((s - a) / (b - a)) * R.cl((d - s) / (d - c));
const cloth = (T, base, seed) => { const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { c.fillStyle = i % 8 ? '#0000001a' : '#ffffff14'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i, 256, 2); } for (let i = 0; i < 26; i++) { const h = (n) => { const s = sin(n * 12.9898 + seed) * 43758.5; return s - Math.floor(s); }; c.fillStyle = i % 2 ? '#3a220e22' : '#fff0c018'; c.beginPath(); c.ellipse(h(i) * 256, h(i + .3) * 256, 14 + h(i + .6) * 30, 8 + h(i + .8) * 18, h(i) * 3, 0, 7); c.fill(); } const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; };
const target = (T) => { const k = document.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'); [['#b3261c', 62], ['#efe3c6', 48], ['#b3261c', 34], ['#efe3c6', 20], ['#b3261c', 9]].forEach(([col, r]) => { c.fillStyle = col; c.beginPath(); c.arc(64, 64, r, 0, 7); c.fill(); }); c.strokeStyle = '#4a2a14'; c.lineWidth = 3; for (const [a, b, d, e] of [[30, 40, 52, 30], [84, 88, 98, 72], [44, 92, 58, 84]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; };
const make = (big) => ({
  reach: big ? 2.2 : 1.5, tall: big ? 5 : 3.5,
  rest: (t) => ({ lean: sin(t * 1.3) * .012, roll: sin(t * .9) * .014, turn: 0 }),
  acts: { // for the opening screen; in the yard u.sway does it
    hit: { times: [0, .3, .6], pose(p, s) { if (s > 0) p.lean += -.34 * Math.exp(-s * 2.6) * cos(s * 11); } },
    spin: { times: [0, .8, 1.6], pose(p, s, len) { if (s > 0) { p.turn += R.ease(s / 1.5) * PI * 2; p.roll += .1 * sin(s * 9) * Math.exp(-s * 1.5); } } },
  },
  build(T, K, u) {
    const root = new T.Group(), { put, group, mat, cyl, box, ball, cone, ring, rough } = K, wood = mat('#7a5230', { roughness: .95 }), dark = mat('#4d321c', { roughness: 1 }), sack = new T.MeshStandardMaterial({ map: cloth(T, big ? '#a8834c' : '#c9a468', (u.i || 0) * 3), roughness: 1 }), rope = mat('#d8c08a', { roughness: 1 }), straw = mat('#e3c25a', { roughness: 1, flatShading: true }), disc = new T.MeshStandardMaterial({ map: target(T), roughness: .9, transparent: true }), iron = mat('#6d7480', { roughness: .42, metalness: .7 }), brass = mat('#c08a35', { roughness: .4, metalness: .6 }), S = big ? 1.42 : 1;
    // the foot stays, the rest rocks on it
    for (const r of [0, PI / 2]) put(root, box(1.9 * S, .2 * S, .3 * S), dark, 0, .1 * S, 0, 0, r + PI / 4, 0); put(root, cyl(.24 * S, .3 * S, .35 * S, 8), dark, 0, .3 * S, 0);
    const top = group(root, 0, .3 * S, 0), g = group(top); g.scale.setScalar(S); put(g, cyl(.13, .15, 1.2, 8), wood, 0, .5, 0);
    const body = put(g, rough(ball(.52, .78, .6, 20), .05, 3), sack, 0, 1.45, 0); body.scale.x = .92; put(g, ring(.5, .05, 24), rope, 0, 1.12, 0, PI / 2).scale.y = 1.12; put(g, ring(.42, .045, 24), rope, 0, 1.98, 0, PI / 2);
    // arms, tied sacks at their ends, straw out of every hole
    put(g, cyl(.085, .1, 2.5, 7), wood, 0, 1.78, 0, PI / 2); const tuft = (x, y, z, ax, az, n = 7, l = .42) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; put(g, cone(.035, l * (.8 + .4 * sin(i * 5)), 4), straw, x + cos(a) * .05, y + sin(a) * .05, z, ax + sin(a) * .5, 0, az + cos(a) * .5); } };
    for (const s of [1, -1]) { put(g, rough(cyl(.17, .24, .85, 9), .06, 4), sack, 0, 1.78, s * .78, PI / 2 * s); put(g, ring(.18, .035, 16), rope, 0, 1.78, s * 1.16); tuft(0, 1.78, s * 1.32, PI / 2 * s, 0); }
    tuft(0, .82, 0, PI, 0, 9, .5);
    for (const s of [1, -1]) { const d = new T.Mesh(new T.CircleGeometry(.4, 24), disc); d.position.set(s * .53, 1.5, 0); d.rotation.y = s * PI / 2; g.add(d); }
    const head = put(g, rough(ball(.35, .4, .36, 16), .05, 4), sack, 0, 2.42, 0); put(g, ring(.24, .04, 16), rope, 0, 2.08, 0, PI / 2);
    // a stitched face
    const ink = mat('#2b1a0e'); for (const s of [1, -1]) for (const r of [.7, -.7]) put(g, box(.03, .17, .035), ink, .335, 2.5, s * .13, r, 0, 0); put(g, box(.03, .03, .26), ink, .345, 2.29, 0); for (let i = -1; i < 2; i++) put(g, box(.035, .09, .025), ink, .345, 2.29, i * .09);
    if (big) { // armor over the sack
      put(g, new T.SphereGeometry(.44, 18, 9, 0, PI * 2, 0, PI * .5), iron, 0, 2.52, 0); put(g, ring(.44, .05, 24), brass, 0, 2.53, 0, PI / 2); put(g, box(.07, .36, .09), iron, .43, 2.42, 0); for (const s of [1, -1]) { g.add(K.mesh(K.spike([[0, 2.68, s * .36], [0, 2.86, s * .72], [.05, 3.3, s * .86], [.12, 3.62, s * .72]].map((p) => K.V(...p)), .11), mat('#e9dcc0', { roughness: .6 }))); const p = put(g, new T.SphereGeometry(.4, 14, 7, 0, PI * 2, 0, PI * .55), iron, 0, 1.86, s * .66, s * .5); p.scale.set(1, .85, 1.05); put(g, ring(.39, .04, 20), brass, 0, 1.84, s * .66, PI / 2 + s * .5); put(g, cone(.07, .34, 6), brass, 0, 2.28, s * .8, s * .5); }
      put(g, ring(.55, .09, 24), mat('#5a3420'), 0, 1.02, 0, PI / 2).scale.y = 1.1; put(g, box(.08, .24, .28), brass, .53, 1.02, 0); // a shield on one arm, a sword on the other
      const sh = put(g, cyl(.52, .52, .09, 20), mat('#8c2f22', { roughness: .8 }), .2, 1.62, 1.36, 0, 0, PI / 2 - .05); put(sh, ring(.52, .05, 24), iron, 0, 0, 0, PI / 2); put(sh, ball(.15, .12, .15, 12), brass, 0, -.06, 0); put(g, box(.07, 1.5, .17), iron, .12, 2.4, -1.36, 0, 0, -.12); put(g, box(.12, .09, .5), brass, .02, 1.68, -1.36);
    }
    root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    return { root, pose(p) { const q = u.sway, k = q ? q.k * .34 : 0; top.rotation.set((p.roll || 0) - (q ? sin(q.a) * -k : 0), p.turn || 0, (p.lean || 0) - (q ? cos(q.a) * k : 0)); head.rotation.z = -k * .6; } };
  },
});
R.models = R.models || {}; R.models.dummy = make(false); R.models.bigdummy = make(true);
})(globalThis.REPLAY);
