// The fight in 3D from behind the player, with the replay's own room, enemies, raiders and effects (../replay/).
(function (G) {
'use strict';
const R = REPLAY, T = THREE, { cl, ease, lerp, hash } = R, PI = Math.PI;
G.view = (cv, g) => {
  const F = R.fight, { units, raid } = F, me = g.me;
  const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping;
  const SC = T.ShaderChunk; if (!SC.fog_vertex.includes('vOut')) { SC.fog_pars_vertex = SC.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_vertex = SC.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vOut = (transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition).xz;'); SC.fog_fragment = SC.fog_fragment.replace('gl_FragColor.rgb = mix', 'fogFactor = max(fogFactor, smoothstep(98., 127., length(vOut)));gl_FragColor.rgb = mix'); }
  G.fogReady(); const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 400), arena = R.arena(scene, gl), Q = arena.Q; scene.background = new T.Color(Q.fog); scene.fog = new T.Fog(Q.fog, 60, 170); gl.toneMappingExposure = Q.exposure || 1.05;
  const marks = R.marks(scene, 90), glow = R.motes(scene, 7000, true), dust = R.motes(scene, 6000, false), SIZE = 1.05, v3 = new T.Vector3();
  const bodies = {}, bodyOf = (u) => { if (bodies[u.i]) return bodies[u.i]; const m = R.models[u.model]; R.fewFur = 6; const o = m.build(T, R.K, u); R.fewFur = 0; o.root.scale.setScalar((m.scale3d || 1) * u.scale * (u.name === 'Spirit of Vengeance' ? .6 : 1)); scene.add(o.root); if (!u.i) { o.skins = new Map(); o.root.traverse((m) => { if (m.isMesh) for (const q of [].concat(m.material)) if (!o.skins.has(q)) { o.skins.set(q, q.opacity); q.transparent = true; } }); } return bodies[u.i] = o; };
  const figs = raid.map((r) => { const f = R.figure(r); f.body = r.body; f.g.scale.setScalar(r.body === 'bear' ? SIZE * 1.23 : SIZE); scene.add(f.g); return f; });
  // the player's own skin fades in stealth; no other figure shares it
  const skins = new Map(); figs[me].g.traverse((m) => { if (!m.isMesh) return; const own = (q) => { if (!skins.has(q)) skins.set(q, q.clone()); return skins.get(q); }; m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material); });
  const spare = () => 0, kit = { marks, glow, dust, much: .6, label: spare, flat: null, three: scene, T, proj: null, ball: spare, chunk: spare, spike: spare }, V = '#a04dff', KN = '#efe4ff';
  const knife = (x, y, z, dx, dz, a, size = 1) => { for (let j = 0; j < 5; j++) glow.put(x - dx * j * .32, y, z - dz * j * .32, (.75 - j * .11) * size, j ? '#b46bff' : KN, a * (1 - j * .17)); };
  const fog = G.fog(scene, arena); // hides what is far off in the shadow phase (fog.js)
  const flash = new T.PointLight('#8fd8ff', 0, 60, 1.6); scene.add(flash);
  let W = 1, H = 1; const look = { yaw: 0, pitch: .34, dist: 17, x: 0, y: 0, z: 0, d: 17 };

  // What the game aims itself: her Barrages, her Fan and the pools, drawn as in the replay.
  function hers(t, ctx) {
    const b = ctx.u[0];
    for (const q of g.barrages) { if (!q.set || t < q.s) continue; const s = t - q.t, u = (t - q.s) / (q.t - q.s);
      if (u < 1) { marks.put(q.x, q.z, 10, 0, '#e04dff', ease(u * 8), u); for (let i = 0; i < 70; i++) { const a = i * 2.4 + t * 9, r = 1.8 + (i % 7) * .5 * (1 + u); knife(b.x + Math.cos(a) * r, 2 + (i % 5) * 1.1, b.z + Math.sin(a) * r, -Math.sin(a), Math.cos(a), .5 * u, .8); } if (t - q.s < .5) { const w = 1 - (t - q.s) / .5; glow.put(q.x, 4, q.z, 12 * w, '#e9d4ff', w); } }
      if (s >= 0 && s < .75) { for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 * 3 + hash(i) * .3, r = 1.5 + Math.min(1, s / (.28 + hash(i + .2) * .2)) * (6 + hash(i + .5) * 4.2); knife(q.x + Math.cos(a) * r, lerp(4.5, .4, cl(s * 2.4)), q.z + Math.sin(a) * r, Math.cos(a), Math.sin(a), 1 - s / .75, 1.2); } marks.put(q.x, q.z, 11.5, 4, '#e6a8ff', 1.3 * (1 - s / .75), ease(s * 2.2)); }
      if (s >= .4 && s < 2.2) for (let i = 0; i < 20; i++) { const w = cl((s - .4) / 1.8 * 1.4 - hash(i) * .4), c = hash(i + q.t) * 6.283; dust.put(q.x + Math.cos(c + w) * 1.6, .8 + hash(i + .6) * 5 + w * 3.5, q.z + Math.sin(c + w) * 1.6, 1.9, '#4a1a90', .55 * Math.sin(w * PI)); }
      if (s >= 0) { marks.put(q.x, q.z, 5.8, 2, '#5a1fb0', .85, ease(s * 2.2), t, { light: '#c88bff' }); for (let i = 0; i < 8; i++) { const w = (t * .22 + hash(i + q.t)) % 1, a = hash(i + .3 + q.t) * 6.283 + t * .2, r = Math.sqrt(hash(i + .6)) * 5; dust.put(q.x + Math.cos(a) * r, .3 + w * 2.2, q.z + Math.sin(a) * r, 1.2, '#2a0d54', .35 * Math.sin(w * PI)); if (i < 4) glow.put(q.x + Math.sin(a) * r, .3 + w * 3, q.z + Math.cos(a) * r, .45, V, .6 * Math.sin(w * PI)); } } }
    for (const q of g.fans) { if (!q.gone || q.off) continue; const s = t - q.t, w = t - q.s; if (w >= 0 && w < .9 && q.from) for (const p of [q.from, q]) { const fade = 1 - w / .9; for (let i = 0; i < 36; i++) { const a = hash(i + q.t) * 6.283, v = (.6 + hash(i + .4) * 3.4) * (.35 + ease(w * 2)); dust.put(p.x + Math.cos(a) * v, .9 + hash(i + .6) * 7 + w * 2, p.z + Math.sin(a) * v, 2.6 * (1 - w * .5), i % 3 ? '#4a1a90' : '#8f4cf5', .8 * fade); } marks.put(p.x, p.z, 4.5, 4, V, .8 * (1 - cl(w / .5)), ease(w * 2.4)); }
      if (s >= 0 && s < .8) { marks.put(q.x, q.z, 11, 4, '#ff6a8a', 1.2 * (1 - s / .8), ease(s * 2)); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 + hash(i) * .08, r = 1 + Math.min(1, s / .34) * (8.6 + hash(i + .3) * 1.6); knife(q.x + Math.cos(a) * r, 3.6 - cl(s / .34) * 2.6, q.z + Math.sin(a) * r, Math.cos(a), Math.sin(a), 1 - cl((s - .3) / .5), 1.25); } } }
    for (const q of g.fx) { const p = ctx.p[q.i], o = ctx.u[q.u], u = (t - q.t) / .3 + .15, c = raid[q.i].color; if (u < 1) for (let i = 0; i < 4; i++) { const w = u - i * .06; if (w > 0) glow.put(lerp(p.x, o.x, w), lerp(2.2, 4, w) + Math.sin(w * PI) * .6, lerp(p.z, o.z, w), .9 - i * .18, c, .8 - i * .18); } else if (u < 1.5) glow.put(o.x, 4, o.z, 2.2 * (1.5 - u) * 2, c, .4); }
    for (const q of g.spheres) { const p = ctx.p[q.who], u = (t - q.t) / (q.to - q.t), s = t - q.to; if (u > 0 && u < 1) for (let i = 0; i < 8; i++) { const w = u - i * .05; if (w > 0) glow.put(lerp(q.x, p.x, w), lerp(4, 2.6, w), lerp(q.z, p.z, w), 1.9 - i * .18, i ? V : '#f0d8ff', 1 - i * .11); } if (s > 0 && s < .3) glow.put(p.x, 2.6, p.z, 4 * (1 - s / .3), V, .8); }
    // whoever a statue is after
    for (const q of g.calls) if (q.set && t < q.e) { const p = ctx.p[q.who]; marks.put(p.x, p.z, 2.4, 1, '#7cc4ff', .9, .25); }
  }
  // things on an enemy by the player: the mark, and the blood of the bleeds
  function mine(t, ctx) { g.wounds.forEach((w, u) => { const b = ctx.u[u]; if (!b || !g.up(units[u])) return; if (w.mark) { const k = (t - w.mark.from) / 6; marks.put(b.x, b.z, 5.2, 1, '#ff3a55', .9, .3); marks.put(b.x, b.z, 5.2, 0, '#c01838', .5, k); } if (w.rupture || w.garrote) for (let i = 0; i < 5; i++) { const q = (t * .9 + i / 5) % 1, a = i * 2.1; glow.put(b.x + Math.cos(a) * 1.3, 4.5 * (1 - q), b.z + Math.sin(a) * 1.3, .4, '#ff2030', .7); } }); }

  // The player's own face for their frame: one picture of the figure alone, taken from the front before the fight is drawn over it.
  let drawn = 0; function shoot() {
    const N = 192, f = figs[me].g, eye = new T.PerspectiveCamera(21, 1, .1, 60), was = [scene.background, gl.toneMappingExposure], pr = gl.getPixelRatio(), a = g.P.f - .45, y = f.position.y + 2.62 * SIZE, out = document.createElement('canvas'); out.width = out.height = N;
    const mark = (on) => { f.traverse((o) => (on ? o.layers.enable(1) : o.layers.disable(1))); scene.traverse((o) => { if (o.isLight) { if (on) o.layers.enable(1); else o.layers.disable(1); } }); };
    mark(true); eye.layers.set(1); eye.position.set(f.position.x + Math.cos(a) * 3.6, y + .15, f.position.z - Math.sin(a) * 3.6); eye.lookAt(f.position.x, y, f.position.z); scene.background = new T.Color('#33244f'); gl.toneMappingExposure *= 1.5;
    gl.setViewport(0, 0, N / pr, N / pr); gl.render(scene, eye); out.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - N, N, N, 0, 0, N, N); gl.setViewport(0, 0, W, H); [scene.background, gl.toneMappingExposure] = was; mark(false); return out;
  }

  function draw(dt) {
    const t = Math.min(g.t, F.LEN - .5), P = g.P, cam3 = look, dead = P.dead, sinceEnd = g.over === 'won' ? g.now - g.ended : -1;
    const ctx = { u: units.map((u) => g.state(u, t)), p: raid.map((r, i) => (i === me ? { x: P.x, z: P.z, f: P.f, h: P.hp / P.max, d: P.d, v: P.v } : { x: g.mates[i].x, z: g.mates[i].z, f: g.mates[i].f, h: g.mates[i].hp, d: g.mates[i].d, v: g.mates[i].v })) };
    marks.start(); glow.start(); dust.start();
    for (const u of units) { const b = ctx.u[u.i], seen = u.i ? 1 : b.seen * (g.veil ?? 1), on = F.here(u, t) && seen > .01; if (!on) { if (bodies[u.i]) bodies[u.i].root.visible = false; continue; } const o = bodyOf(u); o.root.visible = true; if (o.skins && o.was !== seen) { o.was = seen; o.skins.forEach((a, q) => { q.opacity = a * seen; }); }
      o.root.position.set(b.x, u.i ? -2.5 * cl(t - u.dies - .5) : 0, b.z); o.root.rotation.y = b.f; o.pose(F.pose(u, t, b), t, b); if (g.up(u) || u.i && !/Guardian|Spirit/.test(u.name)) { const picked = P.foe === u.i, r = u.reach * .85; marks.put(b.x, b.z, r, 1, '#ff3b30', (picked ? .95 : .45) * seen, picked ? .3 : .14); if (picked) for (let i = 0; i < 3; i++) glow.put(b.x + Math.cos(b.f) * (r + .2 + i * .5), .2, b.z - Math.sin(b.f) * (r + .2 + i * .5), 1.2 - i * .3, '#ff4a38', .7 * seen); } }
    raid.forEach((r, i) => {
      const f = figs[i], p = ctx.p[i], you = i === me, m = you ? P : g.mates[i], fell = m.dead ? t - m.dead.t : -1, y = you ? P.y : G.ground(p.x, p.z), walk = cl(p.v / 4), ph = p.d * 1.6, gone = Math.max(0, t - m.last), wait = m.next === undefined ? 9 : m.next, act = gone < .45 ? 1 - ease(gone / .45) : 0, over = sinceEnd, hop = over > .6 && !m.dead ? Math.abs(Math.sin((over + i * .37) * 5)) * .8 : 0;
      if (fell >= 0) { const k = cl(fell / .24); f.g.position.set(p.x, y + .4 * k + Math.sin(k * PI) * .3, p.z); f.g.rotation.set(0, p.f, 1.5 * k, 'YXZ'); if (f.pose) f.pose(t, { i, walk: 0, step: 0, act: 0, over: -1, fell, wait: 9, gone: 9 }); return; }
      f.g.rotation.set(0, p.f, 0); f.g.position.set(p.x, y + hop + Math.abs(Math.sin(ph)) * .1 * walk, p.z); f.top.rotation.z = -(.1 * walk + .22 * act);
      if (f.tail) { f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph * 1.2 + (j % 3 ? PI : 0)) * .8 * walk + (j < 2 ? act * 1.1 : 0); }); f.tail.rotation.y = Math.sin(t * 2.4) * .5; } else f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph + j * PI) * .8 * walk; });
      if (f.pose) f.pose(t, { i, walk, step: ph, act, over, fell: -1, wait, gone: Math.min(gone, 9), ...(m.melee || you ? {} : { cast: { back: wait < .4 ? 1 - wait / .4 : 0, out: act } }) }); if (f.near) f.near(cam, H * gl.getPixelRatio());
      if (you) { const a = P.stealth ? .38 : 1; if (f.shown !== a) { f.shown = a; skins.forEach((q, old) => { q.transparent = a < 1 || old.transparent; q.opacity = old.opacity * a; q.depthWrite = old.depthWrite; q.needsUpdate = true; }); } marks.put(p.x, p.z, 1.3, 1, '#fff468', .8, .16, 0, { y }); }
      else marks.put(p.x, p.z, .95, 1, r.color, .55, .12, 0, { y }); if (m.root > t) marks.put(p.x, p.z, 2.6, 3, '#ff4fd8', 1);
    });
    if (g.t > -1.2) try { F.effects(t, ctx, kit); } catch (e) { if (!draw.said) console.error(draw.said = e); }
    hers(t, ctx); mine(t, ctx); marks.end(); glow.end(); dust.end(); if (arena.more) arena.more(t, ctx);
    const tint = F.tint(t), dark = tint && g.over !== 'won' ? tint[1] : 0; arena.hemi.intensity = Q.sky[2] * (1 - dark * .75); arena.sun.intensity = Q.sun[1] * (1 - dark * 1.2);
    // the camera hangs behind the player's shoulders and never goes under the floor
    const near = 1 - Math.exp(-dt * 18); look.x = lerp(look.x, P.x, near); look.z = lerp(look.z, P.z, near); look.y = lerp(look.y, P.y, 1 - Math.exp(-dt * 10)); look.d = lerp(look.d, look.dist, 1 - Math.exp(-dt * 12)); const c = Math.cos(look.yaw), s = -Math.sin(look.yaw), h = 2.7; let d = look.d; if (look.pitch < 0) d = Math.min(d, (h - .5) / Math.sin(-look.pitch));
    let sx = 0, sy = 0; for (const e of [g.shake && { t: g.shake.at, k: g.shake.k, now: g.now }, ...F.shakes.map((e) => ({ t: e.t, k: e.k || 1, now: t }))]) if (e) { const q = e.now - e.t; if (q >= 0 && q < .6) { sx += Math.sin(q * 70) * .3 * e.k * (1 - q / .6); sy += Math.cos(q * 83) * .3 * e.k * (1 - q / .6); } }
    cam.position.set(look.x - c * Math.cos(look.pitch) * d + sx, look.y + h + Math.sin(look.pitch) * d + sy, look.z - s * Math.cos(look.pitch) * d); cam.lookAt(look.x + sx * .6, look.y + h + .6, look.z); cam.updateMatrixWorld();
    if (!api.portrait && ++drawn > 2) api.portrait = shoot();
    fog(g, look, cam, H * gl.getPixelRatio()); arena.view(cam); gl.render(scene, cam); G.ctx = ctx;
  }
  const api = { draw, look, gl, scene, portrait: null, proj(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; }, tall: (u) => u.tall * (u.name === 'Spirit of Vengeance' ? .6 : 1),
    size(w, h) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio, 1.5)); gl.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, h * .13, w, h); for (const s of [glow, dust]) s.m.uniforms.h.value = h * gl.getPixelRatio(); } };
  return api;
};
})(globalThis.GAME);
