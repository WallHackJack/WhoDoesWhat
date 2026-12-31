// Onyxia, her whelps and her Lair Guards. The dragons are one body: a skin pulled over a spine that is worked out anew for every pose, with wings stretched between their fingers and legs that find the ground.
(function (R) {
'use strict';
const { cl, ease, env, lerp } = R, PI = Math.PI, sin = Math.sin, cos = Math.cos;

// ---- a skin over a curve: points and [half width, half height] at each ----
function skin(T, mat, n, sides, tint) {
  const N = (n + 1) * (sides + 1), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2), ix = [], c = new T.Color();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j, a = j / sides * PI * 2; tint(c, sin(a), i / n, i); col.set([c.r, c.g, c.b], k * 3); uv.set([j / sides * 6, i / n * 30], k * 2); if (i < n && j < sides) ix.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const V = () => new T.Vector3(), t = V(), side = V(), up = V(), rings = [];
  for (let i = 0; i <= n; i++) rings.push({ q: V(), s: V(), u: V(), w: 0, h: 0, t: V() });
  const cr = (a, b, d, e, u) => .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
  return { m, rings, set(P, rad) {
    const L = P.length - 1; for (let i = 0; i <= n; i++) { const f = Math.min(L - 1e-6, i / n * L), a = f | 0, u = f - a, A = P[Math.max(0, a - 1)], B = P[a], D = P[a + 1], E = P[Math.min(L, a + 2)], r = rings[i], r0 = rad[a], r1 = rad[a + 1], e = u * u * (3 - 2 * u); r.q.set(cr(A[0], B[0], D[0], E[0], u), cr(A[1], B[1], D[1], E[1], u), cr(A[2], B[2], D[2], E[2], u)); r.w = lerp(r0[0], r1[0], e); r.h = lerp(r0[1], r1[1], e); }
    for (let i = 0; i <= n; i++) { const r = rings[i]; t.subVectors(rings[Math.min(n, i + 1)].q, rings[Math.max(0, i - 1)].q).normalize(); if (!i) side.crossVectors(t, up.set(0, 1, 0)).normalize(); else side.addScaledVector(t, -side.dot(t)).normalize(); up.crossVectors(side, t); r.s.copy(side); r.u.copy(up); r.t.copy(t);
      for (let j = 0; j <= sides; j++) { const a = j / sides * PI * 2, k = (i * (sides + 1) + j) * 3, s = sin(a), y = s < -.5 ? r.h * (1 + .05 * (i % 2)) : r.h, w = cos(a) * r.w; pos[k] = r.q.x + side.x * w + up.x * s * y; pos[k + 1] = r.q.y + side.y * w + up.y * s * y; pos[k + 2] = r.q.z + side.z * w + up.z * s * y; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (sides + 1), b = a + sides, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); } } };
}
// A limb of length 1 along y, with its radius given from top to bottom; `lay` puts it between two points.
const limb = (T, prof, mat, n = 10) => { const pts = [], L = prof.length - 1, M = 14; for (let i = 0; i <= M; i++) { const u = i / M, f = Math.min(L - 1e-6, u * L), a = f | 0, r = lerp(prof[a], prof[a + 1], ease(f - a)), cap = r > .06 ? Math.sqrt(1 - Math.pow(Math.max(0, 1 - Math.min(u, 1 - u) / .1), 2)) : 1; pts.push(new T.Vector2(Math.max(.001, r * cap), i === 0 ? -.05 : i === M ? 1.05 : u)); } const m = new T.Mesh(new T.LatheGeometry(pts, n), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
const lay = (() => { let y, d; return (m, a, b) => { y = y || a.clone().set(0, 1, 0); d = d || a.clone(); d.subVectors(b, a); const l = d.length() || 1e-3; m.position.copy(a); m.quaternion.setFromUnitVectors(y, d.multiplyScalar(1 / l)); m.scale.set(1, l, 1); }; })();
// The middle joint of a leg or arm from a to b, bent towards `dir`.
const knee = (a, b, l1, l2, dir, out) => { const d = out.subVectors(b, a), l = Math.min(d.length(), (l1 + l2) * .999); if (d.length() > l) b.copy(a).addScaledVector(d.clone().normalize(), l); const k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = b.clone().sub(a).normalize(), w = dir.clone().addScaledVector(u, -dir.dot(u)).normalize(); return out.copy(a).addScaledVector(u, k).addScaledVector(w, h); };
// Overlapping scales, as a relief.
const scales = (T) => { const s = 128, k = document.createElement('canvas'); k.width = k.height = s; const c = k.getContext('2d'); c.fillStyle = '#777'; c.fillRect(0, 0, s, s); for (let y = 4; y >= -1; y--) for (let x = -1; x < 5; x++) { const X = x * 32 + (y & 1 ? 16 : 0), Y = y * 32, g = c.createRadialGradient(X + 16, Y + 8, 2, X + 16, Y + 8, 26); g.addColorStop(0, '#fff'); g.addColorStop(.75, '#999'); g.addColorStop(1, '#222'); c.fillStyle = g; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X, Y + 34, X + 16, Y + 40); c.quadraticCurveTo(X + 32, Y + 34, X + 32, Y); c.fill(); } const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

// Parts that never move against each other become one mesh for each material: a head of forty pieces is then drawn in ten strokes. `one` puts everything that is only lit, not glowing, into a single piece with its colors painted on.
const fuse = (T, root, one) => { const groups = []; root.traverse((g) => { if (g !== root && g.isGroup) groups.push(g); }); let paint = null; for (const g of groups) { const by = new Map(); for (const m of g.children) { if (!m.isMesh || m.children.length || m.keep) continue; const k = one && m.material.isMeshStandardMaterial ? 'one' : m.material; if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  for (const [k, l] of by) { if (l.length < 2) continue; const pos = [], nor = [], uv = [], col = [], c = new T.Color(); for (const m of l) { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), n = q.attributes.position.count; c.copy(m.material.color); if (m.material.emissive) c.add(new T.Color(m.material.emissive).multiplyScalar(m.material.emissiveIntensity)); for (const v of q.attributes.position.array) pos.push(v); for (const v of q.attributes.normal.array) nor.push(v); if (q.attributes.uv) for (const v of q.attributes.uv.array) uv.push(v); else for (let i = 0; i < n * 2; i++) uv.push(0); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); g.remove(m); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (k === 'one') { q.setAttribute('color', new T.Float32BufferAttribute(col, 3)); paint = paint || new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }); } const o = new T.Mesh(q, k === 'one' ? paint : k); o.castShadow = o.receiveShadow = l.some((m) => m.castShadow); g.add(o); } } };

// ---- a dragon ----
// c: colors and sizes; the pose moves its spine, wings and legs
function dragon(T, K, c) {
  const { V, ball, mesh, spike, mat, tube, group, put } = K, root = new T.Group(), bump = c.small ? null : scales(T), std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .58, metalness: .08 }, o));
  const hide = std({ vertexColors: true, bumpMap: bump, bumpScale: 3 }), dark = std({ color: c.back, bumpMap: bump, bumpScale: 1.5 }), horn = std({ color: c.horn, roughness: .4 }), fin = std({ color: c.fin, roughness: .45, emissive: c.fin, emissiveIntensity: .18 }), claw = std({ color: c.claw, roughness: .35 }), tooth = std({ color: '#f3e2b4', roughness: .4 }), gum = std({ color: '#7a1f2c' }), eye = new T.MeshBasicMaterial({ color: c.eye }), pit = new T.MeshBasicMaterial({ color: '#14060a' }), maw = new T.MeshBasicMaterial({ color: '#3a0a08' });
  const A = new T.Color(c.back), B = new T.Color(c.flank), C = new T.Color(c.belly), n = c.small ? 26 : 84, sides = c.small ? 9 : 20;
  const body = skin(T, hide, n, sides, (q, s, u, i) => { if (s < -.42) q.copy(C).multiplyScalar(i % 2 ? .78 : 1.05); else q.copy(B).lerp(A, cl(s * 1.1 + .25)).multiplyScalar(.9 + .2 * R.hash(i * 3.7 + Math.round(s * 9))); }); root.add(body.m);
  // the sail along the back: spines with skin between them
  const F0 = c.small ? 2 : 5, F1 = n - 2, gap = c.small ? 4 : 4, sg = new T.BufferGeometry(), sp = new Float32Array((F1 - F0 + 1) * 6), si = []; for (let i = 0; i < F1 - F0; i++) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setIndex(si);
  const sail = new T.Mesh(sg, std({ color: c.web, side: T.DoubleSide, roughness: .8, emissive: c.web, emissiveIntensity: .12 })); sail.frustumCulled = false; sail.castShadow = true; root.add(sail); const spines = []; for (let i = F0; i <= F1; i += gap) { const m = limb(T, [1, .8, .5, .04], fin, 6); root.add(m); spines.push([i, m]); }
  const finH = (u) => (c.sail || 1) * (.25 + 1.35 * Math.pow(sin(cl((u - .3) / .66) * PI), .7) + .55 * sin(cl(u / .42) * PI));

  // the head, facing +x from the back of the skull
  const head = new T.Group(); root.add(head); const hs = c.head || 1; head.scale.setScalar(hs);
  const skull = tube([[-.5, -.1, 0], [.5, .2, 0], [1.5, .22, 0], [2.5, -.02, 0], [3.5, -.2, 0], [4.15, -.32, 0]], [.75, 1.12, 1.05, .72, .62, .3], c.small ? 8 : 14); skull.scale(1, .82, 1); head.add(mesh(skull, dark)); put(head, ball(.55, .42, .56, 12), dark, 3.75, -.2, 0);
  const jaw = group(head, .45, -.42, 0); { const j = tube([[-.3, .05, 0], [.8, -.18, 0], [2, -.2, 0], [3.2, -.05, 0]], [.75, .82, .6, .3], c.small ? 8 : 12); j.scale(1, .55, 1); put(jaw, j, dark); put(jaw, ball(1.55, .09, .52, 12), gum, 1.4, .16, 0); }
  put(head, ball(1.5, .1, .55, 12), maw, 2, -.55, 0); const tongue = put(jaw, tube([[.2, .25, 0], [1.4, .3, 0], [2.5, .42, 0]], [.28, .24, .05], 7), gum);
  for (const s of [1, -1]) {
    put(head, ball(.3, .22, .16, 12), eye, 1.55, .5, s * .86, s * -.3, 0, -.12); if (!c.small) put(head, ball(.07, .2, .06, 8), pit, 1.66, .51, s * 1.02, 0, 0, -.1);
    put(head, tube([[.6, .75, s * .75], [1.6, .84, s * .92], [2.5, .42, s * .62]], [.2, .26, .06], 7), dark); // brow
    put(head, ball(.19, .15, .1, 8), std({ color: c.nostril || c.fin, emissive: c.fin, emissiveIntensity: .5 }), 3.95, .08, s * .36);
    const tn = c.small ? 4 : 8; for (let i = 0; i < tn; i++) { const x = 1.5 + i * 2.6 / tn, l = i === tn - 2 ? .75 : .34 + .16 * (i % 2); put(head, new T.ConeGeometry(.1, l, 6), tooth, x, -.5 - l * .38, s * (.72 - i / tn * .36), PI, 0, 0); if (i < tn - 1) put(jaw, new T.ConeGeometry(.085, l * .8, 6), tooth, x - .4, .2 + l * .2, s * (.6 - i / tn * .36)); }
    // the great horns, and the fan of spines behind the jaw
    put(head, spike([V(.1, .7, s * .6), V(-1.1, 1.35, s * 1.05), V(-2.5, 1.55, s * 1.35), V(-3.9, 2.35, s * 1.35)], .42), horn);
    if (!c.small) { const fan = [[-1.5, 1, 1.9], [-1.9, .2, 2.05], [-1.7, -.7, 1.75]], b0 = V(.3, 0, s * .85), sh = []; fan.forEach(([x, y, z], i) => { put(head, spike([b0.clone().add(V(0, .3 - i * .35, 0)), V(x * .5, y * .6, s * z * .72), V(x, y, s * z)], .13), fin); }); for (let i = 0; i < 2; i++) sh.push(.3, 0, s * .85, fan[i][0] * .85, fan[i][1] * .85, s * fan[i][2] * .85, fan[i + 1][0] * .85, fan[i + 1][1] * .85, s * fan[i + 1][2] * .85); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(sh), 3)); fg.computeVertexNormals(); put(head, fg, sail.material);
      put(jaw, spike([V(.7, -.3, s * .55), V(.4, -.8, s * .75), V(-.1, -1.2, s * .8)], .16), fin); put(head, spike([V(.75, .85, s * .35), V(.1, 1.6, s * .4), V(-.9, 2.3, s * .35)], .16), fin); }
  }
  if (!c.small) { put(head, spike([V(3.45, .2, 0), V(3.85, .85, 0), V(4.1, 1.35, 0), V(4.05, 1.95, 0)], .36), horn); put(jaw, spike([V(2.6, -.2, 0), V(2.75, -.65, 0), V(2.6, -1.15, 0)], .22), horn); put(head, spike([V(.7, .95, 0), V(-.1, 1.8, 0), V(-1.2, 2.55, 0)], .17), fin); }

  // wings: arm, fingers and the skin between them
  const web = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .72, emissive: c.web, emissiveIntensity: .16 }), G = c.small ? 3 : 7, PN = 5, W1 = new T.Color(c.web), W2 = new T.Color(c.edge), wing = (s) => {
    const N = PN * (G + 1) * (G + 1), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), ix = [], q = new T.Color(); for (let k = 0; k < PN; k++) for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) { const a = (k * (G + 1) + i) * (G + 1) + j, v = j / G; q.copy(W1).lerp(W2, cl(v * v * .9 + (Math.abs(i / G - .5) > .45 ? .25 : 0))).multiplyScalar(.8 + .45 * sin(i / G * PI)); col.set([q.r, q.g, q.b], a * 3); if (i < G && j < G) ix.push(a, a + 1, a + G + 1, a + 1, a + G + 2, a + G + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix); const m = new T.Mesh(g, web); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m);
    const arm = limb(T, [.62, .75, .5, .42], dark), fore = limb(T, [.45, .5, .36, .34], dark), fing = [0, 1, 2, 3, 4].map((i) => { const f = limb(T, [i > 3 ? .16 : .3, .2, .15, .04], c.small ? dark : fin, 7); root.add(f); return f; }), hook = mesh(spike([V(0, 0, 0), V(.7, .7, 0), V(1.6, .7, 0)], .28), horn); root.add(arm, fore, hook);
    // shoulder, elbow, wrist, five tips, the skin's last hold on the body: [forward, up, out], open and folded
    const OPEN = [[0, 0, 0], [-1.6, 1.2, 4.4], [2.2, 1.7, 9], [.4, .6, 17.4], [-5.4, .2, 16], [-8.8, 0, 11.8], [-9.2, 0, 7.2], [-7.6, -.2, 3.2], [-6.4, -.6, .5]], SHUT = [[0, 0, 0], [-3.4, 3.6, 2.6], [1.8, 5.8, 4.4], [-10.5, 4.6, 6.8], [-10, 2.8, 5.8], [-9, 1.4, 4.8], [-7.6, .5, 3.8], [-6.6, 0, 2.2], [-6, -.4, .6]], pts = OPEN.map(() => V()), up = V(), PX = [[2, 3, 2, 4], [2, 4, 2, 5], [2, 5, 2, 6], [2, 6, 1, 7], [1, 7, 0, 8]];
    return (place, p) => { OPEN.forEach((o, i) => { const f = SHUT[i], k = p.fold, x = lerp(o[0], f[0], k), y = lerp(o[1], f[1], k), z = lerp(o[2], f[2], k), a = (p.flap || 0) * (.55 + .45 * z / 17) + (p.tip || 0) * Math.max(0, z / 17 - .35); pts[i].set(c.shoulder[0] + x + (p.sweep || 0) * z * .3, c.shoulder[1] + y * cos(a) + z * sin(a), s * (c.shoulder[2] + z * cos(a) - y * sin(a))); place(pts[i]); });
      lay(arm, pts[0], pts[1]); lay(fore, pts[1], pts[2]); for (let i = 0; i < 5; i++) lay(fing[i], pts[i > 3 ? 1 : 2], pts[3 + i]); hook.position.copy(pts[2]); hook.rotation.set(0, 0, .4);
      let a = 0; const bil = (.75 * (1 - p.fold) + .3) - (p.belly || 0); for (const [a0, a1, b0, b1] of PX) for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) { const u = i / G, h = sin(u * PI), v = j / G * (1 - .2 * h), P = pts[a0], Q = pts[a1], X = pts[b0], Y = pts[b1]; for (let d = 0; d < 3; d++) pos[a * 3 + d] = lerp(lerp(P.getComponent(d), Q.getComponent(d), v), lerp(X.getComponent(d), Y.getComponent(d), v), u); pos[a * 3 + 1] -= bil * h * v; a++; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  }, wings = [wing(1), wing(-1)];

  // legs: they always find the ground, or hang back in the air
  const leg = (front, s) => { const k = front ? .86 : 1, th = limb(T, [.5 * k, 1.15 * k, 1.25 * k, .62 * k], dark, 12), sh = limb(T, [.62 * k, .72 * k, .5 * k, .42 * k], dark, 10), foot = new T.Group(); root.add(th, sh, foot); put(foot, ball(.95 * k, .42, .75 * k, 12), dark, .3, .32, 0); for (let i = -1; i < 2; i++) { put(foot, ball(.62 * k, .24, .24, 8), dark, 1.05 * k, .26, i * .5 * k, 0, -i * .28, 0); put(foot, spike([V(1.4 * k, .3, i * .62 * k), V(1.95 * k, .34, i * .72 * k), V(2.3 * k, .02, i * .76 * k)], .17), claw); }
    const a = V(), b = V(), j = V(), dir = V(front ? -1 : 1, .25, s * .35);
    return (place, p) => { const w = p.walk || 0, ph = (p.ph || 0) + (front === (s > 0) ? 0 : PI), base = front ? 3.7 : -3.6, air = p.air || 0, sw = (front && s > 0 ? p.clawR : front ? p.clawL : 0) || 0; a.set(front ? 3 : -3.6, -.5, s * 1.6); place(a);
      b.set(base + cos(ph) * 1.9 * w, .1 + Math.max(0, -sin(ph)) * 1.2 * w, s * (2.5 + (front ? 0 : .3))); if (air > 0) { const h = V(front ? 1.6 : -6.6, front ? -3.4 : -2.6, s * 1.9); place(h); b.lerp(h, air); } if (sw) { const h = V(7.6, 1.6 + sin(p.arc || 0) * 2, s * 2.2 - sin(p.arc || 0) * 3); place(h); b.lerp(h, sw); }
      knee(a, b, 3.1 * k, 3 * k, dir, j); lay(th, a, j); lay(sh, j, b); foot.position.copy(b); foot.rotation.set(0, 0, -air * 1.1 + sw * .5); }; }, legs = c.small ? [leg(false, 1), leg(false, -1)] : [leg(true, 1), leg(true, -1), leg(false, 1), leg(false, -1)];

  if (tongue) tongue.keep = true; fuse(T, root, c.small); if (c.small) root.traverse((m) => { if (m.isMesh && m !== body.m && m.material !== web) m.castShadow = false; }); // a whelp's shadow is its body and wings
  const v = V(), q4 = new T.Quaternion(), e3 = new T.Euler(), tip = V(), base = V();
  return { root, mats: { hide, dark, horn, fin, web, sail: sail.material, claw }, pose(p) {
    const py = c.high + (p.y || 0); e3.set(p.roll || 0, p.turn || 0, -(p.lean || 0), 'YZX'); q4.setFromEuler(e3); const place = (o) => { o.applyQuaternion(q4); o.y += py; o.x += p.x || 0; return o; };
    const pts = [], rad = [], add = (o, r) => { pts.push([o.x, o.y, o.z]); rad.push(r); };
    // tail, from its root backwards
    const tl = []; { let x = -5.2, y = -.25, z = 0, pit = -.12 + (p.tUp || 0), yaw = 0; for (let i = 0; i < c.tail; i++) { tl.push(place(v.set(x, y, z)).clone()); const l = c.tailStep; pit += (p.tCurl || 0) + .02 * i * (1 - (p.air || 0)); yaw += (p.tYaw || 0) + (p.wag || 0) * sin((p.wph || 0) - i * .55) * .13; x -= l * cos(pit) * cos(yaw); y += l * sin(pit); z += l * cos(pit) * sin(yaw); } if (!(p.air > .5) && !c.small) tl.forEach((o, i) => { o.y = Math.max(o.y, .75 - i / c.tail * .5); }); }
    tl.reverse().forEach((o, i) => { const k = (i + .15) / c.tail; add(o, [c.fat * lerp(.08, 1.35, Math.pow(k, 1.15)), c.fat * lerp(.1, 1.45, Math.pow(k, 1.15))]); });
    const br = 1 + (p.breath || 0); for (const [x, y, w, h] of [[-3.4, .05, 2.05, 2.1], [-1, .15, 1.95, 2.05], [1.6, .2, 2.4 * br, 2.6 * br], [3.7, .35, 2 * br, 2.35 * br]]) add(place(v.set(x, y, 0)).clone(), [w * c.fat, h * c.fat]);
    // neck
    { let x = 5.1, y = .95, z = 0, pit = p.nUp, yaw = p.nYaw || 0; const N = c.neck; for (let i = 0; i < N; i++) { const k = i / (N - 1); x += c.neckStep * cos(pit) * cos(yaw) * (i ? 1 : .2); y += c.neckStep * sin(pit) * (i ? 1 : .2); z -= c.neckStep * cos(pit) * sin(yaw) * (i ? 1 : .2); add(place(v.set(x, y, z)).clone(), [c.fat * lerp(1.45, .72, Math.pow(k, .7)), c.fat * lerp(1.75, .8, Math.pow(k, .7))]); pit += p.nCurl; yaw += p.nBend || 0; }
      const a = pts[pts.length - 1]; head.position.set(a[0], a[1], a[2]); head.rotation.set(p.hr || 0, (p.nYaw || 0) + (p.nBend || 0) * N + (p.hy || 0) + (p.turn || 0), p.hp || 0, 'YZX'); }
    body.set(pts, rad); jaw.rotation.z = -(p.jaw || 0); tongue.rotation.z = (p.jaw || 0) * .25;
    for (let i = F0; i <= F1; i++) { const r = body.rings[i], k = i - F0, near = Math.abs(((k / gap) % 1) - .5) * 2, h = finH(i / n) * c.fat * (.5 + .4 * near); base.copy(r.q).addScaledVector(r.u, r.h * .93); tip.copy(base).addScaledVector(r.u, h).addScaledVector(r.t, -h * .55); sp.set([base.x, base.y, base.z, tip.x, tip.y, tip.z], k * 6); } sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
    for (const [i, m] of spines) { const r = body.rings[i], h = finH(i / n) * c.fat * 1.08; base.copy(r.q).addScaledVector(r.u, r.h * .85); tip.copy(base).addScaledVector(r.u, h).addScaledVector(r.t, -h * .62); lay(m, base, tip); m.scale.x = m.scale.z = .1 + h * .09; }
    for (const w of wings) w(place, p); for (const l of legs) l(place, p);
  } };
}

// ---- Onyxia ----
const flap = (ph) => ({ flap: .12 + sin(ph) * .5, tip: cos(ph) * .5, belly: -sin(ph + 1.2) * .7 }); // the tips trail behind the arms
const AIR = (t) => ({ ...flap(t * 3.93), y: 1.4 - sin(t * 3.93) * .55, air: 1, walk: 0, fold: 0, lean: -.32, nUp: .3, nCurl: -.16, hp: -.3, tUp: -.2, tCurl: .02, wag: .8, sweep: 0 });
const FLY = (t) => ({ ...AIR(t), lean: .02, nUp: .16, nCurl: -.03, hp: -.1, tUp: .02, tCurl: 0 });
const up = (p, s, mix) => { if (!p.air) mix(p, AIR(s), 1); }; // for the 2D pictures, which know nothing of the flight
R.models.onyxia = {
  reach: 15, grow: 1.32, show2d: 1.32, px: 340, tall: 12, stride: 13, idle: 4,
  rest(t, b) { const w = cl(b.v / 4), ph = b.d / 13 * PI * 2, br = sin(t * PI / 2); return { y: br * .1 + Math.abs(sin(ph)) * .2 * w, x: 0, lean: 0, turn: 0, roll: 0, breath: .02 + br * .03, nUp: .95 - .3 * w + br * .03, nCurl: -.26 + .05 * w, nYaw: sin(t * PI / 4) * .05, nBend: 0, hp: -.25 + br * .03, hy: 0, hr: 0, jaw: .16 + br * .04, tUp: 0, tCurl: 0, tYaw: 0, wag: 1, wph: t * PI / 2 + ph, fold: .72 - .1 * w, flap: .06 + br * .03, tip: 0, belly: 0, sweep: 0, air: 0, walk: w, ph, clawR: 0, clawL: 0, arc: 0 }; },
  acts: {
    fly: { loop: 1.6, times: [0, 1, 2, 3, 4, 5, 6, 7], pose(p, s, len, mix) { const w = cl((p.walk || 0) * 2), q = AIR(s), f = FLY(s); for (const k in f) q[k] = lerp(q[k], f[k], w); mix(p, q, env(s, -.4, .6, len - .5, len + .4)); } },
    // the deep breath: low over the floor, mouth wide open
    deep: { rank: 6, loop: 1.6, times: [0, 1, 2, 3, 4, 5], pose(p, s, len, mix) { up(p, s, mix); mix(p, { ...FLY(s), flap: .05 + sin(s * 3.93) * .3, nUp: -.05, nCurl: -.13, hp: -1.05 + sin(s * 7.85) * .05, jaw: 1, lean: .1 }, env(s, -.5, .1, len - .4, len)); } },
    inhale: { rank: 5, times: [-4.6, -3.4, -2.2, -1, -.3], pose(p, s, len, mix) { up(p, s, mix); const k = cl((s + 4.9) / 4); mix(p, { nUp: .95 + .15 * k, nCurl: -.16, hp: .35 * k, jaw: .3 + .55 * k + sin(s * 23) * .03 * k, breath: .05 + .17 * k, lean: -.5 }, env(s, -4.9, -3.9, -.4, .1)); } },
    spit: { rank: 5, times: [-1.1, -.5, -.16, 0, .14, .38], pose(p, s, len, mix) { up(p, s, mix); mix(p, { nUp: 1.05, nCurl: -.2, hp: .15, jaw: .45, breath: .12 }, env(s, -1.6, -.7, -.2, .02)); mix(p, { nUp: .02, nCurl: -.05, hp: -.42, jaw: 1, breath: -.02 }, env(s, -.12, .03, .22, .7)); } },
    bite: { times: [-.4, -.2, -.05, .06, .22, .42], pose(p, s, len, mix) { mix(p, { nUp: 1.25, nCurl: -.34, hp: -.1, jaw: .7, x: -.5 }, env(s, -.55, -.2, -.14, .02)); mix(p, { nUp: .28, nCurl: -.17, hp: -.55, jaw: .2, x: .9, hr: .25, lean: .06 }, env(s, -.12, .02, .1, .5)); } },
    cleave: { rank: 2, times: [-.45, -.25, -.08, .02, .12, .3, .5], pose(p, s, len, mix) { mix(p, { clawR: 1, arc: 1.4, lean: -.2, roll: -.12, y: .5, nUp: 1.1, nYaw: -.35, jaw: .8, fold: .4, flap: .3 }, env(s, -.65, -.28, -.12, .02)); mix(p, { clawR: 1, arc: lerp(1.4, -1, cl((s + .1) / .22)), lean: .1, roll: .12, nUp: .6, nYaw: .4, jaw: .9, fold: .5 }, env(s, -.12, 0, .16, .6)); } },
    tail: { rank: 3, times: [-.5, -.28, -.12, 0, .12, .28, .5], pose(p, s, len, mix) { mix(p, { tYaw: .13, turn: -.12, wag: .2, fold: .5 }, env(s, -.8, -.35, -.25, -.05)); mix(p, { tYaw: lerp(.13, -.19, ease((s + .25) / .5)), turn: lerp(-.12, .22, ease((s + .25) / .5)), wag: 0, fold: .5, jaw: .6 }, env(s, -.28, -.2, .25, .9)); } },
    buffet: { rank: 4, times: [-.8, -.45, -.18, -.04, .08, .3, .6], pose(p, s, len, mix) { mix(p, { fold: 0, flap: .95, tip: .25, lean: -.28, y: .5, nUp: 1.1, jaw: .7, sweep: -.2 }, env(s, -1, -.45, -.2, .02)); mix(p, { fold: 0, flap: -.3, tip: -.3, sweep: .55, lean: -.12, belly: .9, nUp: .5, jaw: 1, hp: -.2 }, env(s, -.16, .03, .2, .9)); } },
    // the cast is two seconds of drawing breath; the fire follows
    flame: { rank: 4, times: [-1.7, -1.2, -.6, -.2, .02, .3, .7, 1.05, 1.4], pose(p, s, len, mix) { const k = cl((s + 2) / 1.7); mix(p, { nUp: 1.35, nCurl: -.27, hp: .1 + .15 * k, jaw: .25 + .35 * k, breath: .05 + .15 * k, x: -.7, lean: -.08, fold: .55, flap: .25 }, env(s, -2, -1.1, -.22, .02)); mix(p, { nUp: .42, nCurl: -.16, hp: -.38, nYaw: sin(s * 5) * .22, jaw: 1.05, breath: -.02, x: .7, fold: .5, flap: .2 }, env(s, -.18, .05, 1.1, 1.6)); } },
    roar: { rank: 5, times: [-1.1, -.5, -.1, .15, .45, .8, 1.2, 1.7], pose(p, s, len, mix) { mix(p, { nUp: .3, nCurl: -.1, hp: -.8, y: -.8, fold: .8, jaw: .1, breath: .15 }, env(s, -1.4, -.6, -.4, 0)); mix(p, { nUp: 1.3, nCurl: -.09, hp: .75, nYaw: sin(s * 3) * .15, hr: sin(s * 31) * .05, jaw: 1.15, fold: 0, flap: .6 + sin(s * 12) * .06, tip: .2, lean: -.2, y: .4, breath: .08, tUp: .12 }, env(s, -.3, .12, 1.7, 2.5)); } },
    knock: { rank: 3, times: [-.4, -.18, -.02, .1, .28, .5], pose(p, s, len, mix) { mix(p, { clawL: 1, arc: 1.5, lean: -.22, roll: .14, y: .4, nYaw: .4, jaw: .6 }, env(s, -.6, -.25, -.12, .02)); mix(p, { clawL: 1, arc: -.3, lean: .12, roll: -.1, nUp: .7, nYaw: -.3, jaw: 1, x: .6 }, env(s, -.1, .02, .2, .6)); } },
    die: { rank: 9, times: [.15, .5, .8, 1.1, 1.4, 1.8, 2.2], pose(p, s, len, mix) { mix(p, { nUp: 1.35, nCurl: -.05, hp: .8, jaw: 1.1, fold: .1, flap: .7, lean: -.15 }, env(s, 0, .5, .7, 1.3)); mix(p, { y: -3.6, roll: .3, nUp: -.12, nCurl: -.03, nYaw: .35, nBend: .06, hp: -.08, hy: .3, hr: .5, jaw: .55, fold: .22, flap: -.2, tip: -.25, tYaw: .05, wag: 0, breath: -.04, walk: 0 }, Math.pow(ease((s - .5) / 1.3), 1.6)); } },
  },
  above: { pose(p) { p.jaw = Math.max(p.jaw, .1); }, model(o) { const m = o.mats; m.hide.color.set('#ffffff'); m.hide.color.multiplyScalar(1.25); m.dark.color.set('#584a66'); m.web.emissiveIntensity = .3; m.fin.emissiveIntensity = .45; m.horn.color.set('#cfcbe6'); } },
  build: (T, K) => dragon(T, K, { back: '#3f3546', flank: '#5a4657', belly: '#cf8a55', horn: '#b9b6cf', fin: '#8f62dc', web: '#6a45c4', edge: '#33205e', claw: '#d8c9b0', eye: '#ffb81f', nostril: '#5a2ae0', high: 6, fat: 1.18, tail: 10, tailStep: 1.75, neck: 6, neckStep: 1.5, head: 1.5, shoulder: [2.6, 1.9, 1.5] }),
};
// ---- her whelps: the same body, small, orange and green eyed ----
R.models.whelp = {
  reach: 1.9, grow: 1.65, show2d: 1.65, px: 100, tall: 2.6, scale3d: .17, still: true, idle: .6,
  rest(t) { const ph = t * PI * 2 / .6; return { ...flap(ph), flap: .1 + sin(ph) * .75, y: 4 + sin(ph) * -.8, x: 0, lean: -.4, air: 1, fold: .12, nUp: .85, nCurl: -.3, hp: -.15, jaw: .25, tUp: -.35, tCurl: .06, tYaw: 0, wag: 1.2, wph: t * 5, breath: 0, roll: 0, turn: 0, walk: 0 }; },
  acts: { nip: { times: [-.12, 0, .14], pose(p, s, len, mix) { mix(p, { nUp: 1.1, jaw: .9, x: -1.5 }, env(s, -.3, -.12, -.1, 0)); mix(p, { nUp: .1, nCurl: -.1, jaw: .1, x: 3.5, lean: -.1 }, env(s, -.1, .02, .06, .3)); } },
    die: { rank: 9, times: [.2, .6], pose(p, s, len, mix) { mix(p, { y: -4, roll: 2.4, fold: .5, flap: .9, nUp: -.1, jaw: .6, wag: 0 }, ease(s / .7)); } } },
  above: { model(o) { o.mats.hide.color.multiplyScalar(1.4); o.mats.dark.color.set('#5b4338'); } },
  build: (T, K) => dragon(T, K, { small: true, back: '#33261f', flank: '#5c3b22', belly: '#f08c2c', horn: '#e8b765', fin: '#e8952c', web: '#e07a20', edge: '#7a2c10', claw: '#e8d6b0', eye: '#58ff7a', high: 5.5, fat: 1.2, tail: 6, tailStep: 1.9, neck: 4, neckStep: 1.3, head: 1.75, sail: .8, shoulder: [2.4, 1.9, 1.5] }),
};

// ---- a Lair Guard: a black drakonid in red and gold plate, with a sword it sets on fire ----
R.models.guard = {
  reach: 4.4, grow: 1.3, show2d: 1.3, px: 190, tall: 8, scale3d: 1.25, stride: 6, idle: 3,
  rest(t, b) { const w = cl(b.v / 4), ph = b.d / 6 * PI * 2, br = sin(t * PI * 2 / 3); return { y: Math.abs(sin(ph)) * .15 * w, lean: .22 + .12 * w, twist: sin(ph) * .14 * w, breath: br * .02, hp: -.05 + br * .03, jaw: .12, step: sin(ph) * w, lift: cos(ph) * w, hx: 1.9, hy: .3 + br * .06, hz: 1.7, sa: 1.05, sy: .25, tail: sin(t * PI * 2 / 3) * .12, fire: 0, roll: 0 }; },
  acts: {
    slash: { times: [-.4, -.2, -.05, .06, .24], pose(p, s, len, mix) { mix(p, { hx: .2, hy: 3, hz: 1.7, sa: 2.5, twist: -.5, lean: .05, jaw: .5 }, env(s, -.5, -.2, -.13, .02)); mix(p, { hx: 2.9, hy: .4, hz: .1, sa: -.35, twist: .5, lean: .45, jaw: .3 }, env(s, -.12, .02, .1, .45)); } },
    ignite: { rank: 2, times: [-1.4, -.7, 0, .4], pose(p, s, len, mix) { mix(p, { hx: 2.2, hy: 2.6, hz: .5, sa: 1.57, sy: 0, lean: 0, hp: .3, jaw: .6, fire: cl((s + 1.6) / 1.6) }, env(s, -1.9, -1.2, .3, .7)); } },
    burn: { rank: -1, loop: 1, times: [0, 1], pose(p, s, len, mix) { mix(p, { fire: 1 }, env(s, -.1, .1, len - .1, len)); } },
    nova: { rank: 3, times: [-4, -2.5, -1, -.2, .05, .35], pose(p, s, len, mix) { const k = cl((s + 5) / 4.6); mix(p, { y: -.7, lean: .62, hx: 1.7, hy: -.9, hz: 1.2, sa: -.9, hp: -.4, breath: .03 + .06 * k + sin(s * 40) * .012 * k, fire: k, jaw: .4 }, env(s, -4.9, -4, -.15, 0)); mix(p, { y: .5, lean: -.3, hx: .4, hy: 3.2, hz: 2.4, sa: 1.9, hp: .6, jaw: 1, fire: 1 }, env(s, -.12, .04, .35, .9)); } },
    die: { rank: 9, times: [.2, .5, .8, 1.1], pose(p, s, len, mix) { mix(p, { y: -1.7, lean: 1.35, hx: 2.8, hy: 1.4, sa: .1, hp: .5, jaw: .6, fire: 0, step: .4 }, Math.pow(ease(s / 1), 1.6)); } },
  },
  above: { pose(p) { p.hp = (p.hp || 0) + .3; } },
  build(T, K) {
    const { V, ball, mesh, spike, mat, tube, group, put, plate, cyl, box, rough } = K, root = new T.Group(), hide = mat('#4c3a40', { roughness: .6 }), pale = mat('#c9b08a'), red = mat('#a81f1c', { metalness: .15, roughness: .38 }), gold = mat('#e5b34a', { metalness: .2, roughness: .32 }), cloth = mat('#7a1416', { side: T.DoubleSide }), claw = mat('#efe3c6'), eye = new T.MeshBasicMaterial({ color: '#ffd23a' }), steel = mat('#dbe4f0', { metalness: .1, roughness: .25, emissive: '#ff5a10', emissiveIntensity: 0 });
    const hip = group(root, 0, 2.7, 0); put(hip, ball(.85, .7, .8), hide); put(hip, cyl(.95, .85, .4, 16), gold, 0, .15, 0); put(hip, ball(.32, .32, .14, 12), red, .95, .15, 0, 0, PI / 2, 0); for (const [x, z, r] of [[.75, 0, 0], [-.55, 0, PI]]) put(hip, plate([[-.55, 0], [.55, 0], [.4, -1.9], [0, -2.2], [-.4, -1.9]], .06), cloth, x, .05, z, 0, PI / 2, 0);
    const tail = []; { let q = hip; for (let i = 0; i < 5; i++) { const g = group(q, i ? -.82 : -.4, i ? 0 : -.1, 0); const r = .55 - i * .1; put(g, tube([[.15, 0, 0], [-.4, 0, 0], [-.95, 0, 0]], [r, r * .95, Math.max(.05, r - .1)], 10), hide); put(g, spike([V(-.3, r * .8, 0), V(-.5, r + .3, 0), V(-.8, r + .42, 0)], .13), gold); tail.push(g); q = g; } }
    const chest = group(hip, 0, .5, 0); put(chest, ball(.95, 1.25, 1.1), hide, 0, .75, 0); put(chest, ball(1.12, 1.05, 1.28, 20), red, .08, 1.05, 0); put(chest, tube([[1.18, 1.75, -.75], [1.3, 1.1, 0], [1.18, 1.75, .75]], [.1, .16, .1], 8), gold); put(chest, tube([[1.1, .45, 0], [1.3, 1.1, 0], [.95, 1.95, 0]], [.08, .13, .08], 8), gold);
    const neck = put(chest, tube([[.1, 1.6, 0], [.7, 2.2, 0], [1.25, 2.5, 0]], [.72, .55, .48], 12), hide), head = group(chest, 1.25, 2.55, 0); put(chest, tube([[.55, 1.55, 0], [1.05, 2.05, 0], [1.5, 2.3, 0]], [.5, .4, .32], 10), pale);
    { const s = tube([[-.3, .05, 0], [.3, .15, 0], [.95, 0, 0], [1.75, -.12, 0]], [.45, .58, .42, .24], 12); s.scale(1, .82, 1); put(head, s, hide); } const jaw = group(head, .15, -.25, 0); { const s = tube([[-.1, 0, 0], [.7, -.08, 0], [1.45, .02, 0]], [.4, .34, .14], 10); s.scale(1, .55, 1); put(jaw, s, pale); }
    for (const s of [1, -1]) { put(head, ball(.13, .1, .07, 8), eye, .62, .27, s * .44); put(head, spike([V(1.45, .05, s * .12), V(1.55, .35, s * .14), V(1.5, .6, s * .14)], .09), claw); put(head, spike([V(0, .35, s * .35), V(-.6, .75, s * .55), V(-1.3, .8, s * .75)], .19), claw); put(jaw, spike([V(.2, -.05, s * .3), V(0, -.3, s * .42), V(-.35, -.42, s * .45)], .1), claw); for (let i = 0; i < 4; i++) put(head, new T.ConeGeometry(.05, .2, 5), claw, .75 + i * .25, -.32, s * (.33 - i * .05), PI, 0, 0); }
    // shoulder plates: red shells with a gold rim that ends in points
    for (const s of [1, -1]) { const g = group(chest, -.05, 1.75, s * 1.35); g.rotation.x = s * .35; put(g, new T.SphereGeometry(1, 18, 10, 0, PI * 2, 0, PI * .55), red).scale.set(1.05, .75, .95); put(g, new T.TorusGeometry(.98, .11, 8, 22), gold, 0, -.08, 0, PI / 2, 0, 0).scale.set(1.05, .95, 1); for (let i = 0; i < 3; i++) put(g, spike([V(-.5 + i * .5, .45, s * .5), V(-.55 + i * .5, 1, s * .9), V(-.75 + i * .5, 1.55, s * 1)], .17), gold); }
    const parts = [1, -1].map((s) => { const q = { ua: limb(T, [.4, .5, .42, .3], hide), fa: limb(T, [.4, .5, .42, .28], red), th: limb(T, [.45, .62, .6, .36], hide), sh: limb(T, [.38, .45, .28, .25], hide), hand: mesh(ball(.34, .3, .34, 10), hide), foot: new T.Group(), s }; root.add(q.ua, q.fa, q.th, q.sh, q.hand, q.foot); put(q.foot, ball(.55, .2, .4, 10), hide, .2, .18, 0); for (let i = -1; i < 2; i++) put(q.foot, spike([V(.55, .18, i * .24), V(.85, .22, i * .28), V(1.05, .02, i * .3)], .1), claw); return q; });
    const sword = new T.Group(); root.add(sword); put(sword, cyl(.1, .1, 1.5, 8), mat('#3a2418'), 0, 0, 0); put(sword, ball(.18, .18, .18, 8), gold, 0, -.8, 0); put(sword, box(1.1, .22, .3), gold, 0, .8, 0); const bl = plate([[-.34, 0], [.34, 0], [.42, 2.4], [.62, 3.1], [0, 4.6], [-.36, 3.2]], .1); put(sword, bl, steel, 0, .85, -.05);
    fuse(T, root);
    const a = V(), b = V(), j = V(), m = V(), dl = V(-.5, -.6, .6), dr = V(-.5, -.6, -.6), kd = V(1, .2, 0);
    return { root, steel, pose(p) {
      hip.position.y = 2.7 + (p.y || 0); hip.rotation.set(p.roll || 0, (p.twist || 0) * .3, -(p.lean || 0) * .5); chest.rotation.set(0, (p.twist || 0) * .7, -(p.lean || 0) * .7); chest.scale.setScalar(1 + (p.breath || 0)); head.rotation.z = (p.hp || 0) + (p.lean || 0) * .8; jaw.rotation.z = -(p.jaw || 0); tail.forEach((g, i) => g.rotation.set(0, (p.tail || 0) * (1 + i * .3), i ? .1 : .55 - (p.lean || 0) * .5)); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
      // both hands on the hilt
      m.set(p.hx, 4 + p.hy + (p.y || 0) * .5, p.hz - .8); const cs = cos(p.sa), sn = sin(p.sa), dir = V(cs, sn, -(p.sy || 0)).normalize(); sword.position.copy(m); sword.quaternion.setFromUnitVectors(V(0, 1, 0), dir); steel.emissiveIntensity = 2.2 * (p.fire || 0);
      for (const q of parts) { a.set(0, 1.55, q.s * 1.25); chest.localToWorld(a).applyMatrix4(inv); b.copy(m).addScaledVector(dir, q.s * .42); knee(a, b, 1.75, 1.75, q.s > 0 ? dl : dr, j); lay(q.ua, a, j); lay(q.fa, j, b); q.hand.position.copy(b);
        const st = p.step * q.s, li = Math.max(0, (p.lift || 0) * q.s); a.set(0, -.15, q.s * .55); hip.localToWorld(a).applyMatrix4(inv); b.set(st * 1.4 + (q.s > 0 ? -.35 : .45), .15 + li * .5, q.s * .85); knee(a, b, 1.6, 1.5, kd, j); lay(q.th, a, j); lay(q.sh, j, b); q.foot.position.copy(b); q.foot.position.y -= .12; }
    } };
  },
};
})(globalThis.REPLAY);
