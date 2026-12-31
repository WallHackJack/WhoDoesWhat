// Tools for the raiders' 3D figures: shapes, paint, and the oven that melts a hundred small shapes into one per joint, so 40 raiders stay cheap to draw.
(function (R) {
'use strict';
const T = THREE, K = R.figKit = {}, V = (p) => new T.Vector3(p[0], p[1], p[2]);
// ---- paint: a color, or a color that runs into `to` from the shape's lowest point to its highest ----
const paint = (kind) => (c, to) => ({ kind, c: new T.Color(c), to: to ? new T.Color(to) : null });
K.matte = paint('matte'); K.metal = paint('metal'); K.cloth = paint('cloth'); K.glow = paint('glow'); // cloth shows from both sides, glow is not lit
K.shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString(); // darker or lighter
K.mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
// ---- shapes: all centered on 0 unless said otherwise ----
K.ball = (r, x = 1, y = 1, z = 1, n = 14) => new T.SphereGeometry(r, K.low ? (r > .25 ? 8 : 5) : n, K.low ? (r > .25 ? 6 : 3) : Math.max(6, Math.round(n * .7))).scale(x, y, z);
K.cyl = (top, bottom, h, n = 12) => K.low ? new T.CylinderGeometry(top, bottom, h, Math.min(n, Math.max(top, bottom) > .2 ? 7 : 4), 1, Math.max(top, bottom) < .2) : new T.CylinderGeometry(top, bottom, h, n);
K.cone = (r, h, n = 10) => new T.ConeGeometry(r, h, K.low ? Math.min(n, r > .2 ? 7 : 4) : n);
K.box = (x, y, z) => new T.BoxGeometry(x, y, z);
K.ring = (r, thick, n = 18, m = 7, arc = Math.PI * 2) => new T.TorusGeometry(r, thick, K.low ? 3 : m, K.low ? Math.min(n, 8) : n, arc); // lies in the x-y plane
K.gem = (r, n = 0) => new T.OctahedronGeometry(r, n);
// a box with rounded edges
K.slab = (x, y, z, b = .04) => { if (K.low) return new T.BoxGeometry(x, y, z); b = Math.min(b, x * .49, y * .49, z * .49); const s = new T.Shape(), X = x / 2 - b, Y = y / 2 - b; s.moveTo(-X, -Y); s.lineTo(X, -Y); s.lineTo(X, Y); s.lineTo(-X, Y); s.closePath(); return new T.ExtrudeGeometry(s, { depth: z - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 }).translate(0, 0, -(z / 2 - b)); };
// a flat piece cut from a sheet: `pts` = its outline in x, y; soft = curve through the points; bevel gives it an edge (a blade: thick .02, bevel .05)
K.sheet = (pts, thick = .05, bevel = 0, soft = false) => { if (K.low) { thick += bevel; bevel = 0; soft = soft && pts.length < 5; } const s = new T.Shape(); if (soft) { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), true).getPoints(pts.length * 5); s.setFromPoints(c.map((p) => new T.Vector2(p.x, p.y))); } else s.setFromPoints(pts.map(([x, y]) => new T.Vector2(x, y))); return new T.ExtrudeGeometry(s, { depth: thick, curveSegments: 8, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }).translate(0, 0, -thick / 2); };
// turned on a lathe round y: pts = [[radius, height], ...] from the bottom up
K.lathe = (pts, n = 16) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(1e-4, r), y)), K.low ? Math.min(n, 9) : n);
// a strand along a curve through `pts`, as thick as `r` says (a number, or a list from the first end to the last). flat < 1 makes it a ribbon. For hair, braids, horns, tusks, tails, vines.
K.lock = (pts, r, flat = 1, n = 7, steps = 10) => { if (K.low) { n = 3; steps = Math.min(steps, 3); }
  const curve = new T.CatmullRomCurve3(pts.map(V)), f = curve.computeFrenetFrames(steps, false), list = Array.isArray(r) ? r : [r, r], pos = [], idx = [];
  for (let i = 0; i <= steps; i++) { const u = i / steps, p = curve.getPointAt(u), q = u * (list.length - 1), a = Math.min(list.length - 1, q | 0), b = Math.min(list.length - 1, a + 1), w = list[a] + (list[b] - list[a]) * (q - a); for (let j = 0; j < n; j++) { const k = j / n * Math.PI * 2, c = Math.cos(k) * w, s = Math.sin(k) * w * flat; pos.push(p.x + f.normals[i].x * c + f.binormals[i].x * s, p.y + f.normals[i].y * c + f.binormals[i].y * s, p.z + f.normals[i].z * c + f.binormals[i].z * s); } }
  for (let i = 0; i < steps; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  for (const [ring, turn] of [[0, 1], [steps, 0]]) { const c = curve.getPointAt(ring ? 1 : 0), m = pos.length / 3; pos.push(c.x, c.y, c.z); for (let j = 0; j < n; j++) { const a = ring * n + j, b = ring * n + (j + 1) % n; turn ? idx.push(m, b, a) : idx.push(m, a, b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// move the points of a shape yourself: fn(point) changes point.x, .y, .z
K.bend = (g, fn) => { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
// ---- putting them together ----
K.put = (g, geo, mat, pos, rot, size) => { const m = new T.Mesh(geo); m.userData.paint = mat; if (pos) m.position.fromArray(pos); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); if (size) typeof size === 'number' ? m.scale.setScalar(size) : m.scale.fromArray(size); g.add(m); return m; };
K.group = (g, pos, rot, size) => { const q = new T.Group(); if (pos) q.position.fromArray(pos); if (rot) q.rotation.set(rot[0], rot[1], rot[2]); if (size) typeof size === 'number' ? q.scale.setScalar(size) : q.scale.fromArray(size); g.add(q); return q; };
K.both = (fn) => { fn(1); fn(-1); }; // right side (z > 0), then left
K.hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
K.pick = (list, seed) => list[Math.min(list.length - 1, Math.floor(K.hash(seed) * list.length))];

// ---- the oven ----
let mats = null; const matOf = (kind) => { mats = mats || { matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), cloth: new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: 2 }), metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: .38, roughness: .34 }), glow: new T.MeshBasicMaterial({ vertexColors: true }) }; for (const k of ['matte', 'cloth', 'metal']) mats[k].onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .17;'); }; /* a little light of their own, so they stand out in dark rooms */ return mats[kind]; };
// Everything inside `g` becomes one mesh for each kind of paint; `size` = [x, y, z] stretches it (that is how one suit of armor fits a gnome and a tauren).
// For the simple shape: what is too small to see from afar is left out
const tiny = (m) => { if (!K.low) return false; const g = m.geometry; g.computeBoundingSphere(); const q = m.matrixWorld.elements, k = Math.cbrt(Math.abs(m.matrixWorld.determinant())); return g.boundingSphere.radius * (k || Math.hypot(q[0], q[1], q[2])) < .125 && !m.userData.keep; };
K.bake = (g, size = [1, 1, 1]) => {
  g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert().premultiply(new T.Matrix4().makeScale(size[0], size[1], size[2])), by = {}, m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), col = new T.Color(); let tris = 0;
  g.traverse((m) => { if (m.isMesh && m.userData.paint) !tiny(m) && (by[m.userData.paint.kind] = by[m.userData.paint.kind] || []).push(m); });
  const out = []; for (const kind in by) { const pos = [], nor = [], colr = [], idx = [];
    for (const m of by[kind]) { const geo = m.geometry, p = geo.attributes.position, n = geo.attributes.normal, base = pos.length / 3, { c, to } = m.userData.paint; m4.multiplyMatrices(inv, m.matrixWorld); n3.getNormalMatrix(m4); const flip = m4.determinant() < 0; let lo = 1e9, hi = -1e9; if (to) for (let i = 0; i < p.count; i++) { const y = p.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); col.copy(c); if (to) col.lerp(to, (p.getY(i) - lo) / (hi - lo || 1)); colr.push(col.r, col.g, col.b); }
      const ix = geo.index, len = ix ? ix.count : p.count; for (let i = 0; i < len; i += 3) { const a = base + (ix ? ix.getX(i) : i), b = base + (ix ? ix.getX(i + 1) : i + 1), d = base + (ix ? ix.getX(i + 2) : i + 2); flip ? idx.push(a, d, b) : idx.push(a, b, d); } geo.dispose(); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); q.setIndex(idx); tris += idx.length / 3; const m = new T.Mesh(q, matOf(kind)); m.castShadow = kind !== 'glow'; out.push(m); }
  g.clear(); out.forEach((m) => g.add(m)); g.userData.tris = tris; return g; };

// ---- the welder: a whole figure becomes one mesh, its joints the bones, so it takes one draw instead of 25 (and one more for its shadow) ----
// Every corner belongs to one joint and stays stiff on it. `aKind` tells the paint: 0 matte, 1 metal, 2 glow.
let hide = null, ghost = null, mask = null; const KIND = { matte: 0, cloth: 0, metal: 1, glow: 2 };
const skin = () => { if (hide) return hide; hide = new T.MeshStandardMaterial({ vertexColors: true, roughness: .76, side: T.DoubleSide, shadowSide: T.BackSide }); ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: T.BackSide });
  hide.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind;varying float vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vKind > .5) { roughnessFactor = .34; metalnessFactor = .38; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vKind > 1.5) { totalEmissiveRadiance += diffuseColor.rgb; diffuseColor.rgb = vec3(0.); } else totalEmissiveRadiance += diffuseColor.rgb * .17;'); }; return hide; };
const solid = (a) => { const g = new T.BufferGeometry(), four = new Uint16Array(a.n * 4), one = new Float32Array(a.n * 4); for (let i = 0; i < a.n; i++) { four[i * 4] = a.bone[i]; one[i * 4] = 1; } const i8 = (l) => Int8Array.from(l, (x) => Math.round(x * 127)), u8 = (l) => Uint8Array.from(l, (x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(a.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(i8(a.nor), 3, true)); g.setAttribute('color', new T.BufferAttribute(Float32Array.from(a.col), 3)); g.setAttribute('aKind', new T.BufferAttribute(Float32Array.from(a.kind), 1)); g.setAttribute('skinIndex', new T.BufferAttribute(four, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(one, 4)); g.setIndex(a.idx); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.4, 0), 4); return g; };
// One heap of corners out of a figure's joints, each corner with the number of its joint
const heap = (root) => { const a = { n: 0, pos: [], nor: [], col: [], bone: [], kind: [], idx: [], bones: [] }, gone = []; root.traverse((m) => { if (!m.isMesh) a.bones.push(m); }); const nr = new Map(a.bones.map((b, i) => [b, i]));
  root.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position, b = nr.get(m.parent), k = KIND[Object.keys(mats).find((q) => mats[q] === m.material)], base = a.n; for (const [l, q] of [[a.pos, p], [a.nor, g.attributes.normal], [a.col, g.attributes.color]]) for (const x of q.array) l.push(x); for (let i = 0; i < p.count; i++) { a.bone.push(b); a.kind.push(k); } for (const i of g.index.array) a.idx.push(base + i); a.n += p.count; gone.push(m); }); gone.forEach((m) => { m.parent.remove(m); m.geometry.dispose(); }); return a; };
// `simple` is the same figure built with K.low: same joints, in the same order
K.weld = (root, simple) => { const a = heap(root), b = heap(simple); if (a.bones.length !== b.bones.length) throw Error('joints differ'); root.updateMatrixWorld(true);
  // only joints that carry something move corners
  const used = [...new Set([...a.bone, ...b.bone])], to = new Map(used.map((q, i) => [q, i])); for (const h of [a, b]) h.bone = h.bone.map((q) => to.get(q)); const bones = used.map((q) => a.bones[q]);
  const bs = new T.Skeleton(bones, bones.map(() => new T.Matrix4())), make = (q, m) => { const o = new T.SkinnedMesh(solid(q), m); o.boundingSphere = o.geometry.boundingSphere; o.bind(bs, new T.Matrix4()); root.add(o); return o; }, full = make(a, skin()), far = make(b, hide); far.castShadow = true;
  // `cloak`: another, see-through paint for the whole figure (fig-priest.js). A copy that only marks the depth goes first, so no insides show through.
  let paint = null, close = true, back = null; const show = (near) => { close = near; full.visible = near; far.material = near ? ghost : paint || hide; if (back) { back[0].visible = !!paint && near; back[1].visible = !!paint && !near; } }; show(true);
  const cloak = (m) => { paint = m; if (m && !back) { mask = mask || new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); back = [full, far].map((q) => { const o = new T.SkinnedMesh(q.geometry, mask); o.boundingSphere = q.boundingSphere; o.bind(bs, new T.Matrix4()); o.renderOrder = 50; root.add(o); return o; }); } full.material = m || hide; full.renderOrder = far.renderOrder = m ? -1 : 0; show(close); };
  return { show, cloak, full: a.idx.length / 3, lite: b.idx.length / 3 }; };
})(globalThis.REPLAY = globalThis.REPLAY || {});
