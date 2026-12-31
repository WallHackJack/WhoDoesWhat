// The fight in 3D, with three.js.
(function (R) {
'use strict';
const T = THREE, { cl, ease, lerp } = R, F = R.fight, { D, LEN, last, raid, units, own, healed, boxes, hash, down } = F, PI = Math.PI;
R.view3d = function (cv) {
// ---- the scene ----
const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
// The world ends about 130 yards out: whatever comes near that melts into the background, so no edge shows however far out the camera goes.
  const SC = T.ShaderChunk; if (!SC.fog_vertex.includes('vOut')) { SC.fog_pars_vertex = SC.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_vertex = SC.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vOut = (transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition).xz;'); SC.fog_fragment = SC.fog_fragment.replace('gl_FragColor.rgb = mix', 'fogFactor = max(fogFactor, smoothstep(98., 127., length(vOut)));gl_FragColor.rgb = mix'); }
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 1, 400); const arena = R.arena(scene, gl), Q = arena.Q; scene.background = new T.Color(Q.fog); scene.fog = new T.Fog(Q.fog, 85, 190); if (Q.exposure) gl.toneMappingExposure = Q.exposure;
const texts = [], marks = R.marks(scene, 90), glow = R.sprites(scene, 7000, true), dust = R.sprites(scene, 6000, false);
// one body for each enemy, made when it first shows up
const bodies = {}, bodyOf = (u) => { if (bodies[u.i]) return bodies[u.i]; const m = R.models[u.model]; R.fewFur = u.main ? 0 : 6; const o = m.build(T, R.K, u); R.fewFur = 0; const sc = (m.scale3d || 1) * u.scale; o.root.scale.setScalar(sc); scene.add(o.root); return bodies[u.i] = o; };
const figs = raid.map((r) => { const f = R.figure(r); f.body = r.body; f.g.scale.setScalar(r.body === 'bear' ? 2.15 : raid.length > 24 ? 1.5 : 1.75); scene.add(f.g); return f; });
const others = {}, figOf = (i, t) => { const s = F.shape(i, t), r = raid[i]; let f = figs[i]; if (s) { const k = i + s[1]; f = others[k] || (others[k] = (() => { const q = R.figure(Object.assign({}, r, { body: s[1] })); q.body = s[1]; q.g.scale.setScalar(raid.length > 24 ? 1.5 : 1.75); scene.add(q.g); return q; })()); } for (const q of [figs[i], ...['cat', 'bear', 'owl', 'wolf'].map((b) => others[i + b])]) if (q && q !== f) q.g.visible = false; return f; };
const rockG = new T.IcosahedronGeometry(1, 2); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .88 + .16 * Math.sin(x * 5 + y * 7) * Math.cos(z * 6 + x * 3); p.setXYZ(i, x * k, y * k, z * k); } rockG.computeVertexNormals(); }
const snow = new T.MeshStandardMaterial({ color: '#e8f1fa', roughness: .9, flatShading: true }), iceM = new T.MeshStandardMaterial({ color: '#8b93ff', emissive: '#4a34d8', emissiveIntensity: .75, roughness: .12, flatShading: true });
const balls = [], ballOf = (i) => { while (balls.length <= i) { const m = new T.Mesh(rockG, snow.clone()); m.castShadow = true; m.visible = false; scene.add(m); balls.push(m); } return balls[i]; };
const tones = new Map(), tone = (c) => { let q = tones.get(c); if (!q) tones.set(c, q = new T.Color(c)); return q; };
const bits = new T.InstancedMesh(rockG, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, flatShading: true }), 160); bits.castShadow = true; bits.frustumCulled = false; scene.add(bits);
const spG = new T.ConeGeometry(.55, 1, 6); spG.translate(0, .5, 0); const cones = new T.InstancedMesh(spG, new T.MeshStandardMaterial({ color: '#ffffff', emissive: Q.spikeGlow || '#241a66', emissiveIntensity: .75, roughness: .2, flatShading: true }), 140); cones.castShadow = true; cones.frustumCulled = false; scene.add(cones);
const flash = new T.PointLight('#8fd8ff', 0, 60, 1.6); scene.add(flash);
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();

let bit = 0, co = 0; const tuck = (m, from, n) => { m4.makeScale(0, 0, 0); for (let i = from; i < n; i++) m.setMatrixAt(i, m4); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
const kit = { marks, glow, dust, much: 1,
  label: (...v) => texts.push(v), flat: null, three: scene, T, proj: null,
  ball(i, x, y, z, s, t, col) { const m = ballOf(i); m.material.color.set(tone(col || '#e8f1fa')); m.visible = true; m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(t * 5, 0, t * 4); },
  chunk(x, y, z, s, r, col) { if (bit < 160) { bits.setColorAt(bit, tone(col || '#e8f1fa')); m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(r, r * 1.7, 0)), s3.setScalar(s)); bits.setMatrixAt(bit++, m4); } },
  spike(x, z, rx, rz, w, h, col) { if (co < 140) { cones.setColorAt(co, tone(col || '#8b93ff')); m4.compose(v3.set(x, -.1, z), q4.setFromEuler(e3.set(rx, 0, rz)), s3.set(w, h, w)); cones.setMatrixAt(co++, m4); } } };
const effects = (t, ctx, pick) => { bit = co = 0; for (const m of balls) m.visible = false; F.effects(t, ctx, kit); R.raidFx(t, ctx, pick, kit); tuck(bits, bit, 160); tuck(cones, co, 140); };
let yaw = Q.yaw === undefined ? 2.35 : Q.yaw, PITCH = .8, view = boxes(yaw), { DX, DZ } = view; const TANV = Math.tan(17 * PI / 180); // from the northwest, since he faces north and west for most of the pull
let W = 1, H = 1, padT = 0, padB = 0;
// Rocks and walls between the camera and the fight sink away. They go by where the camera rests, not by where it is, so the intro's sweep and the crowd's moves don't make them grow and shrink.
const rest = Object.create(cam, { position: { value: new T.Vector3(), writable: true } }), calm = (o) => { const f = o.onBeforeRender; if (o.calm || !Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) return; o.calm = true; o.onBeforeRender = function (r, s, c, ...q) { return f.call(this, r, s, c === cam ? rest : c, ...q); }; }; scene.traverse(calm);
function frameUp(t, fit, still, left, low, focus, zoom, pull) {
  const q = view.at(t, fit);
  const useH = Math.max(.3, (H - padT - padB - low) / H), w = q[1] - q[0] + 9, d = q[3] - q[2] + 4; let dist = cl(Math.max(w / (2 * TANV * (W - left) / H), (d * Math.sin(PITCH) + 6) / (2 * TANV * useH)) + d * .3, 38, 190) / zoom, pitch = PITCH; const u0 = (q[0] + q[1]) / 2, v0 = (q[2] + q[3]) / 2 - 2; let x = u0 * DZ + v0 * DX, z = -u0 * DX + v0 * DZ, y = 0, roll = 0, dx = DX, dz = DZ;
  if (pull && pull.k > 0) { x = lerp(x, pull.x, pull.k); z = lerp(z, pull.z, pull.k); }
  if (focus && focus.k > 0) { const k = focus.k; x = lerp(x, focus.x, k); z = lerp(z, focus.z, k); y = (focus.y || 1.5) * k; dist = Math.exp(lerp(Math.log(dist), Math.log(focus.r / TANV * 1.05), k)); pitch = lerp(PITCH, focus.pitch === undefined ? .42 : focus.pitch, k); roll = focus.sway || 0; if (focus.front !== undefined) { const off = Math.atan2(Math.sin(focus.front - yaw), Math.cos(focus.front - yaw)), a = yaw + cl(off, -(focus.round || 1), focus.round || 1) * k; dx = Math.cos(a); dz = -Math.sin(a); } }
  let sx = 0, sy = 0; if (!still) for (const e of F.shakes) { const s = t - e.t, k = .7 * (e.k || 1); if (s >= 0 && s < .7) { sx += Math.sin(s * 70) * k * (1 - s / .7) ** 2; sy += Math.cos(s * 83) * k * (1 - s / .7) ** 2; } }
  cam.position.set(x + sx + dx * Math.cos(pitch) * dist, Math.sin(pitch) * dist + sy + y, z + dz * Math.cos(pitch) * dist); cam.lookAt(x + sx * .6, y + sy * .6, z); if (roll) cam.rotateZ(roll); cam.setViewOffset(W, H, -left / 2, (padB + low - padT) / 2, W, H); cam.updateMatrixWorld(); rest.position.set(DX * 80, 40, DZ * 80).lerp(cam.position, focus && focus.dead || 0);
  cam.near = Math.max(1, Math.min(12, dist * .03)); cam.far = Math.max(400, dist * 2 + 320); cam.updateProjectionMatrix(); scene.fog.near = Math.max(50, dist) * 1.15; scene.fog.far = Math.max(50, dist) * 2.6;
}

function draw(t, ctx, { pick, fit, still, left = 0, low = 0, focus, zoom = 1, pull }) {
  const over = D.kill ? t - LEN : -1, ps = ctx.p; texts.length = 0;
  frameUp(t, fit, still, left, low, focus, zoom, pull); marks.start(); glow.start(); dust.start();
  for (const u of units) { const on = F.here(u, t); if (!on) { if (bodies[u.i]) bodies[u.i].root.visible = false; continue; } const o = bodyOf(u), b = ctx.u[u.i], end = u.dies < 1e8 ? cl(t - u.dies) : 0; o.root.visible = true; o.root.position.set(b.x, F.lift(u.i, t) - (u.main ? 0 : 2.5 * cl((t - u.dies - .5))), b.z); o.root.rotation.y = b.f; o.pose(F.pose(u, t, b), t, b);
    const r = u.reach * .85; marks.put(b.x, b.z, r, 1, '#ff3b30', (u.main ? .8 : .55) * (1 - end), u.main ? .28 : .14); if (u.main && end < 1) for (let i = 0; i < 3; i++) glow.put(b.x + Math.cos(b.f) * (r + .2 + i * .5), .2, b.z - Math.sin(b.f) * (r + .2 + i * .5), 1.5 - i * .35, '#ff4a38', .8 * (1 - end)); }
  if (Q.snow) for (let i = 0; i < 620; i++) { const s = 2.2 + hash(i) * 2.5, y = 24 - ((t * s + hash(i + .5) * 26) % 26), a = hash(i + .2) * 130 - 65, z = hash(i + .7) * 108 - 54; dust.put(a + Math.sin(t * .7 + i) * 1.5, y, z, .16 + hash(i + .3) * .16, '#ffffff', .75 * cl(y / 2)); }
  ps.forEach((p, i) => {
    const f = figOf(i, t), r = raid[i], walk = cl(p.v / 4), ph = p.d * 1.35, hit = Math.max(last(own[i], t), last(healed[i], t)), s = t - hit, act = s < .45 ? 1 - ease(s / .45) : 0, next = own[i].find((q) => q > t) || 1e9, wind = next - t < .22 ? 1 - (next - t) / .22 : 0, hop = over > .6 ? Math.abs(Math.sin((over + i * .37) * 5)) * .9 : 0, hurt = ctx.stung[i];
    const pull = F.dragged ? F.dragged(i, t) : 0;
    if (ctx.alone >= 0 && i !== ctx.alone && Math.hypot(p.x - ps[ctx.alone].x, p.z - ps[ctx.alone].z) < 2.6) { f.g.visible = false; return; } // nobody stands on the body while it is watched
    const s0 = F.fell(i, t); if (s0 >= 0) { const k = cl(s0 / .5), flop = k * k * (1 + (k >= 1 ? .06 * Math.exp(-(s0 - .5) * 8) * Math.cos((s0 - .5) * 30) : 0)); f.g.visible = true; f.g.position.set(p.x, .5 * k + Math.sin(k * PI) * .9 - 1.6 * ease((s0 - 3) / 1), p.z); f.g.rotation.set(0, p.f, 1.5 * flop, 'YXZ'); f.top.rotation.z = .25 * Math.sin(k * PI); if (f.armR) { f.armR.rotation.z = 2.6 * k; f.armL.rotation.z = 2.2 * k; } f.legs.forEach((l, j) => { l.rotation.z = (j % 2 ? .35 : -.15) * k; }); marks.put(p.x, p.z, 2.6 * k + .01, 3, '#7a0f0f', .7 * k * (1 - ease((s0 - 3) / 1))); if (s0 > .35 && s0 < 1) for (let j = 0; j < 14; j++) { const a = j * .45, q = (s0 - .35) * 5; dust.put(p.x + Math.cos(a) * (1.5 + q), .6, p.z + Math.sin(a) * (1.5 + q), .9, '#cfc6b6', .5 * (1 - (s0 - .35) / .65)); } return; }
    f.g.rotation.z = 0; const idle = t < r.wake || down(i, t); f.g.visible = !idle; if (idle) { marks.put(p.x, p.z, 1.75, 1, '#8b95a6', .85, .22); return; }
    f.g.position.set(p.x, (F.raised ? F.raised(i, t) : 0) + hop + Math.abs(Math.sin(ph)) * .12 * walk, p.z); f.g.rotation.y = p.f; f.top.rotation.z = -(.12 * walk + .25 * act + (hurt ? -.3 : 0) + .18 * pull * walk) + (over > .6 ? .1 : 0);
    if (f.tail) { f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph * 1.2 + (j % 3 ? PI : 0)) * .8 * walk + (j < 2 ? act * 1.1 : 0); }); f.tail.rotation.y = Math.sin(t * 2.4) * .5; f.top.rotation.z = act * .28; f.top.position.x = act * .4; }
    else { f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph + j * PI) * .8 * walk; }); const ranged = f.body === 'robe' || f.body === 'owl', left = Math.floor(hit * 7) % 2 && r.cls === 'Rogue'; f.armR.rotation.z = over > .6 ? 2.8 : ranged ? .55 + act * 1.2 + wind * .5 : (left ? .5 : .4 + wind * 2 + act * 1.2); f.armL.rotation.z = over > .6 ? 2.6 : ranged ? .3 + act * 1.5 + wind * .5 : r.role === 'tank' ? 1.1 : left ? .4 + wind * 2 + act * 1.2 : .5; if (!act && !wind) f.armL.rotation.z -= Math.sin(ph) * .5 * walk; }
    if (f.orb) { const [x, z] = [p.x + Math.cos(p.f) * 1 + Math.sin(p.f) * .8, p.z - Math.sin(p.f) * 1 + Math.cos(p.f) * .8]; glow.put(x, 4.6, z, 1.2 + act * 2.2, f.glow, .45 + act * .5); }
    const sel = i === pick; marks.put(p.x, p.z, sel ? 2.4 : 1.55, 1, r.color, sel ? 1 : .8, sel ? .3 : .17); if (sel) marks.put(p.x, p.z, 4.5, 3, r.color, .55 + Math.sin(t * 4) * .1);
  });
  effects(t, ctx, pick); marks.end(); glow.end(); dust.end(); if (arena.more) arena.more(t, ctx);
  const tint = F.tint(t), dark = tint ? tint[1] : 0; arena.hemi.intensity = Q.sky[2] * (1 - dark * .8); arena.sun.intensity = Q.sun[1] * (1 - dark * 1.2); arena.cm.emissiveIntensity = 1.4 + Math.sin(t * 1.3) * .2 + dark * 3; let fl = 0, fx = 0, fz = 0; for (const e of F.shakes) { const s = t - e.t; if (s >= 0 && s < .5) { fl += 1600 * (e.k || 1) * .45 * (1 - s * 2); const b = e.x === undefined ? ctx.u[0] : e; fx = b.x; fz = b.z; } } flash.intensity = fl; flash.position.set(fx, 5, fz);
  arena.view(rest); gl.render(scene, cam);
}
return { draw, turn(dx, dy) { yaw -= dx * .008; PITCH = cl(PITCH + dy * .005, .32, 1.4); view = boxes(yaw); ({ DX, DZ } = view); }, order: (a, b) => (a.x - b.x) * DX + (a.z - b.z) * DZ, tall: raid.map((r) => r.body === 'cat' ? 3.7 : 5.6), labels: texts, tallOf: (u) => u.tall, get scale() { return 10; },
  proj(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; },
  size(w, h, dpr, t, b) { W = w; H = h; padT = t; padB = b; gl.setPixelRatio(Math.min(dpr, 1.75)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); for (const s of [glow, dust]) s.m.uniforms.h.value = H * gl.getPixelRatio(); } };
};
})(globalThis.REPLAY);