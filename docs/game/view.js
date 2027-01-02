// The fight in 3D from behind the player, with the replay's own room, enemies, raiders and effects (../replay/).
(function (G) {
'use strict';
const R = REPLAY, T = THREE, { cl, ease, lerp, hash } = R, PI = Math.PI;
G.view = (cv, g) => {
  const F = R.fight, { units, raid } = F, me = g.me;
  const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.debug.checkShaderErrors = false; /* asking for them makes the page wait for each */
  const SC = T.ShaderChunk; if (!SC.fog_vertex.includes('vOut')) { SC.fog_pars_vertex = SC.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec2 vOut;'); SC.fog_vertex = SC.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vOut = (transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition).xz;'); SC.fog_fragment = SC.fog_fragment.replace('gl_FragColor.rgb = mix', 'fogFactor = max(fogFactor, smoothstep(98., 127., length(vOut)));gl_FragColor.rgb = mix'); }
  // In a replay walls, rocks and trees between the camera and the middle of the room sink away. Here the camera stays inside (reach), so all of it stands: it is told that the camera is in the middle.
  // Most bosses' files do that for their own room; `stands` = [x, z] does it here; Sonya's camera can leave her platform, so there it is as in the replay.
  const MIDDLE = { position: { x: 0, y: 0, z: 0 } }, stand = (x, z) => scene.traverse((m) => { if (!m.isMesh || !Object.hasOwn(m, 'onBeforeRender') || m.calm) return; const f = m.onBeforeRender, eye = { position: new T.Vector3(x, 0, z) }; m.onBeforeRender = (r, s, c) => { eye.matrixWorldInverse = c.matrixWorldInverse; f(r, s, eye); }; });
  if (G.fogReady) G.fogReady(); const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 400), arena = R.arena(scene, gl), Q = arena.Q; scene.background = new T.Color(Q.fog); if (G.boss.stands) stand(...G.boss.stands); scene.fog = new T.Fog(Q.fog, 60, 170); gl.toneMappingExposure = Q.exposure || 1.05;
  const marks = R.marks(scene, 90), glow = R.motes(scene, 7000, true), dust = R.motes(scene, 6000, false), SIZE = 1.05, v3 = new T.Vector3();
  const bodies = {}, bodyOf = (u) => { if (bodies[u.i]) return bodies[u.i]; const m = R.models[u.model]; R.fewFur = 6; const o = m.build(T, R.K, u); R.fewFur = 0; o.root.scale.setScalar((m.scale3d || 1) * u.scale * (g.minor(u) ? .6 : 1)); scene.add(o.root); if (!u.i) { o.skins = new Map(); o.root.traverse((m) => { if (m.isMesh) for (const q of [].concat(m.material)) if (!o.skins.has(q)) { o.skins.set(q, q.opacity); q.transparent = true; } }); } return bodies[u.i] = o; };
  const figs = raid.map((r) => { const f = R.figure(r); f.body = r.body; f.g.scale.setScalar(r.body === 'bear' ? SIZE * 1.23 : SIZE); scene.add(f.g); return f; });
  // Stealth: the player's whole figure in one see-through paint, the same from near and far, without a shadow. It comes and goes in a quarter of a second.
  const VEIL = .3; let paint = null, seen = 1, lately = 0; const thin = (f, on) => { if (!f.cloak || !!f.thin === on) return; f.thin = on; if (on && !paint) { let skin; f.g.traverse((m) => { if (m.isMesh && m.material.vertexColors) skin = m.material; }); paint = skin.clone(); Object.assign(paint, { transparent: true, depthWrite: false, forceSinglePass: true, onBeforeCompile: skin.onBeforeCompile }); } f.cloak(on ? paint : null); f.g.traverse((m) => { if (on) { m.shade = m.castShadow; m.castShadow = false; } else if (m.shade) m.castShadow = true; }); };
  const sneak = (f, on) => { const now = performance.now(), d = Math.min(.1, (now - lately) / 1000) * (1 - VEIL) / .25; lately = now; seen = on ? Math.max(VEIL, seen - d) : Math.min(1, seen + d); thin(f, seen < 1); if (paint) paint.opacity = seen; };
  // P.body = another figure for the player (cat, bear, owl), built when it is first needed
  const wardrobe = { [raid[me].body]: figs[me] };
  const dress = (body) => { let f = wardrobe[body]; if (!f) { f = wardrobe[body] = R.figure({ ...raid[me], body }); f.body = body; f.g.scale.setScalar(body === 'bear' ? SIZE * 1.23 : SIZE); scene.add(f.g); } if (figs[me] !== f) { figs[me].g.visible = false; f.g.visible = true; figs[me] = f; } };
  const spare = () => 0, floor = G.hints.floor(marks), kit = { marks: G.hints.under(marks, G.boss), glow, dust, much: .6, label: spare, flat: null, three: scene, T, proj: null, ball: spare, chunk: spare, spike: spare };
  const fog = G.fog ? G.fog(scene, arena) : null, own = G.boss.view(g, { scene, arena, marks: floor, glow, dust, raid, units }), advice = G.hints.words(g); // fog.js hides what is far off in the shadow phase
  const ours = G.spec.view ? G.spec.view(g, { scene, marks, glow, dust, figs, raid, units, SIZE }) : null; const gore = G.gore(g, scene), bombs = G.bombView(g, { scene, marks, glow, dust }); const flash = new T.PointLight('#8fd8ff', 0, 60, 1.6); scene.add(flash);
  let W = 1, H = 1; const look = { yaw: 0, pitch: .34, dist: G.boss.dist || 17, x: 0, y: 0, z: 0, d: G.boss.dist || 17 };

  // What the ranged raiders send at the enemies.
  function bolts(t, ctx) {
    for (const q of g.fx) { const p = ctx.p[q.i], o = ctx.u[q.u], u = (t - q.t) / .3 + .15, c = raid[q.i].color; if (u < 1) for (let i = 0; i < 4; i++) { const w = u - i * .06; if (w > 0) glow.put(lerp(p.x, o.x, w), lerp(2.2, 4 + (q.u ? 0 : F.lift(0, t)), w) + Math.sin(w * PI) * .6, lerp(p.z, o.z, w), .9 - i * .18, c, .8 - i * .18); } else if (u < 1.5) glow.put(o.x, 4 + (q.u ? 0 : F.lift(0, t)), o.z, 2.2 * (1.5 - u) * 2, c, .4); }
  }

  // things on an enemy by the player: the mark, and the blood of the bleeds
  function mine(t, ctx) { g.wounds.forEach((w, u) => { const b = ctx.u[u]; if (!b || !g.up(units[u])) return; if (w.mark) { const k = (t - w.mark.from) / 6; marks.put(b.x, b.z, 5.2, 1, '#ff3a55', .9, .3); marks.put(b.x, b.z, 5.2, 0, '#c01838', .5, k); } if (w.rupture || w.garrote) for (let i = 0; i < 5; i++) { const q = (t * .9 + i / 5) % 1, a = i * 2.1; glow.put(b.x + Math.cos(a) * 1.3, 4.5 * (1 - q), b.z + Math.sin(a) * 1.3, .4, '#ff2030', .7); } }); }

  // The player's own face for their frame: one picture of the figure alone, taken from the front before the fight is drawn over it.
  // One for each figure they have worn: a druid's cat and bear have faces of their own.
  const faces = {}, HEAD = { cat: [.85, 1.22, 3.9], bear: [.85, 1.14, 4.9], owl: [.3, 2.2, 4.6] }; let drawn = 0; function shoot() {
    const N = 192, who = figs[me], f = who.g, k = f.scale.y, [fore, up, off] = HEAD[who.body] || [0, who.tall < 2.5 ? who.tall * .72 : 2.62, 3.6], eye = new T.PerspectiveCamera(21, 1, .1, 60), was = [scene.background, gl.toneMappingExposure], pr = gl.getPixelRatio(), a = g.P.f - .45, x = f.position.x + Math.cos(g.P.f) * fore * k, y = f.position.y + up * k, z = f.position.z - Math.sin(g.P.f) * fore * k, out = document.createElement('canvas'); out.width = out.height = N;
    const mark = (on) => { f.traverse((o) => (on ? o.layers.enable(1) : o.layers.disable(1))); scene.traverse((o) => { if (o.isLight) { if (on) o.layers.enable(1); else o.layers.disable(1); } }); };
    mark(true); eye.layers.set(1); eye.position.set(x + Math.cos(a) * off, y + .15, z - Math.sin(a) * off); eye.lookAt(x, y, z); scene.background = new T.Color('#33244f'); gl.toneMappingExposure *= 1.5;
    gl.setViewport(0, 0, N / pr, N / pr); gl.render(scene, eye); out.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - N, N, N, 0, 0, N, N); gl.setViewport(0, 0, W, H); [scene.background, gl.toneMappingExposure] = was; mark(false); return out;
  }

  // Once the fight is won, what the enemies had in the air is gone in half a second.
  let left = 1; for (const m of [marks, glow, dust]) { const put = m.put; m.put = (...a) => { if (left < 1) { if (left <= 0) return; a[5] = (a[5] ?? 1) * left; } put.apply(m, a); }; }
  const lift = (i, t) => (g.over === 'won' ? F.lift(i, g.won) * (1 - ease((g.now - g.ended) / .35)) : F.lift(i, t));

  function draw(dt, dry) { // dry = all but the picture itself
    const t = G.boss.endless ? g.t : Math.min(g.t, F.LEN - .5), P = g.P, cam3 = look, dead = P.dead, sinceEnd = g.over === 'won' ? g.now - g.ended : -1;
    const ctx = { u: units.map((u) => g.state(u, t)), p: raid.map((r, i) => (i === me ? { x: P.x, z: P.z, f: P.f, h: P.hp / P.max, d: P.d, v: P.v } : { x: g.mates[i].x, z: g.mates[i].z, f: g.mates[i].f, h: g.mates[i].hp, d: g.mates[i].d, v: g.mates[i].v })) };
    dress(P.body || raid[me].body); marks.start(); glow.start(); dust.start();
    for (const u of units) { const b = ctx.u[u.i], seen = u.i ? 1 : b.seen * (g.veil ?? 1), on = F.here(u, t) && seen > .01; if (!on) { if (bodies[u.i]) bodies[u.i].root.visible = false; continue; } const o = bodyOf(u); o.root.visible = true; if (o.skins && o.was !== seen) { o.was = seen; o.skins.forEach((a, q) => { q.opacity = a * seen; }); }
      o.root.position.set(b.x, (u.i ? -2.5 * cl(t - u.dies - .5) : 0) + lift(u.i, t), b.z); o.root.rotation.y = b.f; o.pose(F.pose(u, t, b), t, b); if (g.up(u) || u.i && !u.idle && !g.minor(u) && !G.boss.plain?.test(u.name)) { const picked = P.foe === u.i, arm = g.reach({}, u.i), r = arm > 0 ? arm : u.reach * .85; /* how far away melee still hits it; in the air nobody does */ marks.put(b.x, b.z, r, 1, '#ff3b30', (picked ? .95 : .45) * seen, picked ? .3 : .14); if (picked) for (let i = 0; i < 3; i++) glow.put(b.x + Math.cos(b.f) * (r + .2 + i * .5), .2, b.z - Math.sin(b.f) * (r + .2 + i * .5), 1.2 - i * .3, '#ff4a38', .7 * seen); } }
    raid.forEach((r, i) => {
      const f = figs[i], p = ctx.p[i], you = i === me, m = you ? P : g.mates[i], fell = m.dead ? t - m.dead.t : you && P.lying ? 9 : -1, hang = g.hang && g.hang(i), y = hang ? G.ground(p.x, p.z) + hang.y : you ? P.y : G.ground(p.x, p.z), walk = cl(p.v / 4), ph = p.d * 1.6, gone = Math.max(0, t - m.last), wait = m.next === undefined ? 9 : m.next, act = gone < .45 ? 1 - ease(gone / .45) : 0, over = sinceEnd, hop = over > .6 && !m.dead ? Math.abs(Math.sin((over + i * .37) * 5)) * .8 : 0;
      if (you) { if (fell >= 0) { seen = 1; thin(f, false); } else sneak(f, !!P.stealth); } f.g.visible = !(hang && hang.inside);
      if (fell >= 0) { const k = cl(fell / .24), sunk = m.dead ? G.sunk(fell) : 0; if (sunk === null || hang && m.dead) f.g.visible = false; /* only bones are left (gore.js) */ f.g.position.set(p.x, y + .4 * k + Math.sin(k * PI) * .3 - sunk, p.z); f.g.rotation.set(0, p.f, 1.5 * k, 'YXZ'); if (f.pose) f.pose(t, { i, walk: 0, step: 0, act: 0, over: -1, fell, wait: 9, gone: 9 }); return; }
      f.g.rotation.set(0, p.f, 0); f.g.position.set(p.x, y + hop + Math.abs(Math.sin(ph)) * .1 * walk, p.z); f.top.rotation.z = -(.1 * walk + .22 * act);
      if (f.tail) { f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph * 1.2 + (j % 3 ? PI : 0)) * .8 * walk + (j < 2 ? act * 1.1 : 0); }); f.tail.rotation.y = Math.sin(t * 2.4) * .5; } else f.legs.forEach((l, j) => { l.rotation.z = Math.sin(ph + j * PI) * .8 * walk; });
      if (f.pose) f.pose(t, { i, walk, step: ph, act, over, fell: -1, wait, gone: Math.min(gone, 9), ...(m.melee || you && /melee|tank/.test(G.spec.role) ? {} : { cast: { back: you ? (P.casting ? cl((t - P.casting.from) / .4) : 0) : wait < .4 ? 1 - wait / .4 : 0, out: act } }) }); if (f.near) f.near(cam, H * gl.getPixelRatio());
      if (you) {  marks.put(p.x, p.z, 1.3, 1, r.color, .8, .16, 0, { y }); }
      else marks.put(p.x, p.z, .95, 1, r.color, .55, .12, 0, { y }); if (m.root > t && !hang) marks.put(p.x, p.z, 2.6, 3, '#ff4fd8', 1);
    });
    if (g.t > -1.2) try { if (sinceEnd >= 0) left = 1 - cl(sinceEnd / .5); F.effects(sinceEnd >= 0 ? Math.min(t, g.won) : t, ctx, kit); } catch (e) { if (!draw.said) console.error(draw.said = e); }
    if (G.boss.finale) left = 1; own.draw(t, ctx); advice(); left = 1; bolts(t, ctx); mine(t, ctx); if (ours) ours.draw(t, ctx); bombs.draw(t); gore(g.t, ctx); marks.end(); glow.end(); dust.end(); scene.fog.near = 60; scene.fog.far = 170; if (arena.more) arena.more(t, ctx);
    const tint = F.tint(t), dark = tint && g.over !== 'won' ? tint[1] : 0; arena.hemi.intensity = Q.sky[2] * (1 - dark * .75); arena.sun.intensity = Q.sun[1] * (1 - dark * 1.2);
    // the camera hangs behind the player's shoulders and never goes under the floor
    const at = api.eye || P /* onlook.js */, near = 1 - Math.exp(-dt * 18); look.x = lerp(look.x, at.x, near); look.z = lerp(look.z, at.z, near); look.y = lerp(look.y, at.y, 1 - Math.exp(-dt * 10)); look.d = lerp(look.d, look.dist, 1 - Math.exp(-dt * 12)); const c = Math.cos(look.yaw), s = -Math.sin(look.yaw), h = 2.7; let d = look.d; if (look.pitch < 0) d = Math.min(d, (h - .5) / Math.sin(-look.pitch)); if (own.reach) d = own.reach(look, c, s, d);
    let sx = 0, sy = 0; for (const e of [g.shake && { t: g.shake.at, k: g.shake.k, now: g.now }, ...F.shakes.filter((e) => !(e.t > g.won && g.over === 'won')).map((e) => ({ t: e.t, k: e.k || 1, now: t }))]) if (e) { const q = e.now - e.t; if (q >= 0 && q < .6) { sx += Math.sin(q * 70) * .3 * e.k * (1 - q / .6); sy += Math.cos(q * 83) * .3 * e.k * (1 - q / .6); } }
    cam.position.set(look.x - c * Math.cos(look.pitch) * d + sx, look.y + h + Math.sin(look.pitch) * d + sy, look.z - s * Math.cos(look.pitch) * d); cam.lookAt(look.x + sx * .6, look.y + h + .6, look.z); cam.updateMatrixWorld();
    const worn = P.body || raid[me].body; if (faces[worn]) api.portrait = faces[worn]; else if (!dry && ++drawn > 2 && seen === 1 && !P.stealth && !P.dead && t - P.last > .5) api.portrait = faces[worn] = shoot(); // not see-through, not in mid-swing, not lying down
    if (fog) fog(g, look, cam, H * gl.getPixelRatio()); arena.view(MIDDLE); if (!dry) gl.render(scene, cam); G.ctx = ctx;
  }
  // Before the first picture: every enemy's model is built, and the browser makes all shaders beside the page instead of one after the other while it waits. One that can't say when a shader is ready gets a breath between them (as in stage.js).
  const warm = async () => {
    const rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), had = new Set(); for (const u of units) if (!had.has(u.model)) { had.add(u.model); if (!bodies[u.i]) { bodyOf(u).root.visible = false; await rest(0); } }
    draw(0, true); gl.compile(scene, cam); thin(figs[me], true); gl.compile(scene, cam); thin(figs[me], false); const all = gl.info.programs, end = performance.now() + 8000; while (performance.now() < end && !all.every((p) => p.isReady())) await rest(15); for (const p of all.slice()) { const t = performance.now(); p.getUniforms(); if (performance.now() - t > 8) await rest(4); }
  };
  // The place on the floor under a point of the screen. Looking over the edge of it gives one far off in that direction.
  const pick = (sx, sy) => { v3.set(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(cam).sub(cam.position).normalize(); const at = (y) => { const k = v3.y < -.01 ? Math.min(90, (y - cam.position.y) / v3.y) : 90; return [cam.position.x + v3.x * k, cam.position.z + v3.z * k]; }; let p = at(g.P.y); for (let i = 0; i < 4; i++) p = at(G.ground(...p)); return p; };
  const api = { draw, warm, look, gl, scene, pick, portrait: null, eye: null, proj(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; }, lift: (u) => (u.i ? 0 : lift(0, Math.min(g.t, F.LEN - .5))), tall: (u) => u.tall * (g.minor(u) ? .6 : 1),
    size(w, h) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio, 1.5)); gl.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, h * .13, w, h); for (const s of [glow, dust]) s.m.uniforms.h.value = h * gl.getPixelRatio(); } };
  return api;
};
})(globalThis.GAME);
