// The boss on the opening screen: the replays' own 3D model, alone in the dark, breathing and now and then showing what it does.
// The player's own character stands before the boss (hero), in the figure they have in the fight, and does what their kind does: blows, a spell, a shot, and a cheer. Both are fitted to the room over the boss's name, see `lay`.
// G.stage(canvas, load, glow) gives { show(boss), hero(spec, look), begin(), end() }: nothing is loaded before begin(), so the menu comes first, and a boss is only shown once its shaders are ready, which the browser does beside the page. Without WebGL the canvas stays empty and the menu works all the same.
(function (G) {
'use strict';
const SHOWS = { // act: [seconds before, seconds it is held]; the colors of its light, and what drifts through the air
  sonya: { model: 'sonya', acts: [['veil', .2, 2.2], ['slashR', .5, 0], ['fan', .6, 0]], key: '#e9dcff', rim: '#c04dff', floor: '#6a2ac0', air: '#d58aff', rise: .5, turn: -.95, size: 2.75, high: 1.2 },
  khalith: { model: 'khalith', acts: [['hiss', .6, 0], ['spin', .3, 2.4]], key: '#ffe9d2', rim: '#ff7a1c', floor: '#7a3a12', air: '#f2e2c4', rise: -.35, turn: -.95, size: 3.6 },
  sayaad: { model: 'darlissa', acts: [['kiss', .7, 0], ['wrap', .3, 2], ['nova', 2.3, 0], ['lure', .8, 0]], key: '#ffe0ee', rim: '#ff4f9a', floor: '#6a1f4c', air: '#ffc4e0', rise: -.3, turn: -.95, size: 3.4 },
  kathris: { model: 'banshee', acts: [['wail', .1, 1.8], ['haunt', 1.2, 0], ['tether', .3, 2.4]], key: '#e6f8ff', rim: '#4fd6ff', floor: '#1f6a8a', air: '#a8ecff', rise: .6, turn: -.95, size: 3.6 },
  chillhowl: { model: 'yeti', acts: [['roar', .4, 2.4], ['slam', 1.1, 0]], key: '#f2f8ff', rim: '#4fb4ff', floor: '#2a6ab8', air: '#e8f6ff', rise: -1.1, turn: -.95, size: 3.5 },
  onyxia: { model: 'onyxia', acts: [['roar', 1.2, 2.2], ['flame', 2, 1.2], ['buffet', 1, 0]], key: '#ffe3c4', rim: '#ff5a1c', floor: '#8a2a10', air: '#ff9a4a', rise: 1, turn: -.95, size: 6.8 },
  dellynar: { model: 'archmage', acts: [['channel', .3, 2.4], ['burst', .7, 0], ['portal', .3, 2.4]], key: '#ece6ff', rim: '#8f6bff', floor: '#4a35c0', air: '#c9a8ff', rise: .7, turn: -.95, size: 2.75 },
  umbrinoth: { model: 'pitlord', acts: [['rain', .3, 2.4], ['slash', 1.5, 0], ['mark', .7, 0]], key: '#f2ffe0', rim: '#7dff2a', floor: '#2f6a14', air: '#b6ff6a', rise: .9, turn: -.95, size: 2.9 },
  amethrax: { model: 'amethrax', acts: [['breaker', .9, 0], ['draw', .3, 2.4], ['burst', 2.4, 0]], key: '#efe4ff', rim: '#b04dff', floor: '#5a2aa8', air: '#d9a0ff', rise: .5, turn: -.95, size: 3.4 },
  sylvestris: { model: 'sylvestris', acts: [['charge', 2.6, 0], ['fan', .8, 0], ['rain', .8, 0]], key: '#eaf0ff', rim: '#57c8ff', floor: '#24508a', air: '#cfe0ff', rise: -.3, turn: -.95, size: 3.2 },
  'well-of-sorrow': { model: 'well', acts: [['power', .3, 2.4], ['flood', 1.9, 0], ['swipeR', .5, 0], ['weep', .8, 0]], key: '#eaf8ff', rim: '#3fd0e8', floor: '#1d6a50', air: '#9dffb0', rise: -.3, turn: -.95, size: 3.6 },
  priestess: { model: 'priestess', acts: [['sky', .9, 0], ['float', .3, 2.4], ['cast', .7, 0]], key: '#eef4ff', rim: '#58c0ff', floor: '#2a4a9a', air: '#cfe6ff', rise: .5, turn: -.95, size: 3 },
  dummies: { model: 'bigdummy', acts: [['hit', .3, .6], ['spin', .2, 1.6]], key: '#ffe9c4', rim: '#ffb04a', floor: '#7a5426', air: '#ffd98a', rise: .4, turn: -.95, size: 2.9 },
  council: { model: 'baelin', acts: [['bear', .3, 2.4], ['roar', .7, 0], ['cat', .3, 2.4]], key: '#fff0dc', rim: '#4fe07a', floor: '#2a6a44', air: '#c8f08a', rise: .4, turn: -.95, size: 3.4 },
  gharalis: { model: 'sailback', acts: [['scream', .6, 2.2], ['gorge', .4, 2.2], ['maul', .8, 0]], key: '#fff0dc', rim: '#2fb8e8', floor: '#1d6472', air: '#7fd8e8', rise: .5, turn: -.95, size: 4.4 },
  nythus: { model: 'dreamdragon', acts: [['dream', .3, 2.6], ['breath', 2.6, 0], ['root', .9, 0], ['bolt', 1.8, 0]], key: '#fff3d2', rim: '#3dffa0', floor: '#1f6a42', air: '#a6ffcf', rise: .5, turn: -.95, size: 3.1 },
  'wild-king': { model: 'king', acts: [['cast', .9, 0], ['spider', .4, 2.4], ['raven', .4, 2.4], ['lizard', .4, 2.4]], key: '#eafff0', rim: '#4fe08a', floor: '#1f6a42', air: '#a8ffc8', rise: -.4, turn: -.95, size: 3.1 },
  alaro: { model: 'minderel', acts: [['cast', .8, 0], ['channel', .3, 2.4], ['sweep', .6, 0]], key: '#eef4ff', rim: '#7fc4ff', floor: '#2f6f96', air: '#cfe8ff', rise: .5, turn: -.95, size: 3.4 },
  'ancient-of-decay': { model: 'decay', acts: [['putrefy', .2, 2.4], ['breath', .9, .4], ['strike', .9, 0]], key: '#f2ffd8', rim: '#a8d61c', floor: '#4a5a1a', air: '#d8ee6a', rise: .4, turn: -.95, size: 3 },
  bandalar: { model: 'druid', acts: [['slash', .8, 0], ['force', .4, 2.6], ['wrath', 1.7, 0], ['roots', 2.6, 0]], key: '#fff0dc', rim: '#7fe04a', floor: '#3a5a1c', air: '#ffd9a0', rise: .6, turn: -.6, size: 3.5 },
  stillwind: { model: 'tracker', acts: [['multi', .5, 2.2], ['wind', 3.1, 0], ['slash', .5, 0], ['arm', .7, 0]], key: '#f0f7ff', rim: '#4fc4ff', floor: '#2a5f9a', air: '#eaf8ff', rise: .4, turn: -.95, size: 3.3 },
  gloomlurker: { model: 'gloomlurker', acts: [['wail', .6, 0], ['mists', .3, 2.6], ['blow', .8, 0]], key: '#eef5ea', rim: '#7fd8c0', floor: '#3a5a4c', air: '#c6dcd6', rise: .4, turn: -.95, size: 3.4 },
  'time-lost-battalion': { model: 'hunter', acts: [['brand', .5, 0], ['demon', .3, 3.4], ['kindle', .8, 0]], key: '#ffeccc', rim: '#8dff3a', floor: '#3a6a1c', air: '#ffcf6a', rise: .4, turn: -.95, size: 3.3 },
  tangleclaw: { model: 'elder', acts: [['summon', 1.1, 0], ['gather', .4, 2.4], ['swipeR', .5, 0]], key: '#ffe6c8', rim: '#5fe07a', floor: '#6a4a26', air: '#ffb46a', rise: .6, turn: -.95, size: 3.9 },
};
// The player's character as if it were a boss's model. `r` = the raider, as ../replay/figures.js wants one.
const FIGURES = ['raiders.js', 'fig-kit.js', 'fig-alliance.js', 'fig-horde.js', 'fig-weapons.js', 'fig-plate.js', 'fig-cloth.js', 'fig-forms.js', 'fig-priest.js', 'figures.js'].map((f) => '../replay/' + f), HIGH = 6; // how tall a human is here; the camera stays the same for all, so a gnome is small
const hero = (T, R, r) => {
  const archer = r.cls === 'Hunter', caster = !archer && (r.role === 'healer' || r.role === 'ranged'), root = new T.Group(), cl = (x) => Math.max(0, Math.min(1, x)); let age = 0, last = 0, turn = 0, seen = -1, at = 0; // `turn` = how many acts there have been; `at` = when this one comes
  // A hunter's figure asks R.hunter how the bow is held, which is the fight's to say: only lent here.
  const lent = (fn, hold) => { if (!archer) return fn(); const was = R.hunter; R.hunter = { hold }; try { return fn(); } finally { R.hunter = was; } };
  const f = lent(() => R.figure(r), null); f.g.scale.setScalar(HIGH / 2.9); root.add(f.g);
  const pose = (p, t) => {
    age += last ? Math.min(.05, t - last) : 0; last = t; const q = p.q ?? 99, of = { i: 0, walk: 0, step: 0, act: 0, over: -1, fell: -1, wait: 9, gone: 9 }; if (p.act && turn !== seen) { seen = turn; at = Math.round((age - q) * 50) / 50; }
    if (p.act === 'cheer') of.over = .6 + .35 * Math.min(cl(q / .35), cl((p.held - q) / .35)); else if (caster) of.cast = R.figKit.casting([0, 1.9].map((s) => [at + s - 1.2, at + s, at + s + .12]), age);
    else if (p.act) { const blows = [0, .6, 1.3].map((s) => Math.round((at + s) * 100) / 100), next = blows.find((b) => b > age); of.gone = Math.min(9, age - (blows.findLast((b) => b <= age) ?? -99)); of.wait = next === undefined ? 9 : next - age; }
    lent(() => f.pose(age, of), () => { const gone = of.gone, draw = of.wait < .9 ? cl(1 - of.wait / .55) : 0; return { up: p.act ? Math.min(cl((q + 1.1) / .4), cl((p.held - q) / .5)) : 0, draw, gone, wait: of.wait, armed: gone > .14 }; });
  };
  const act = (name) => ({ pose: (p, q, held) => Object.assign(p, { act: name, q, held }) });
  return { root, pose, shared: true, acts: { deed: act('deed'), cheer: act('cheer') }, count: (n) => { turn = n; } };
};
const ofHero = (r) => ({ hero: r, acts: [['deed', 1.2, 2.6], ...(r.cls === 'Hunter' ? [] : [['cheer', .2, 1.8]])], turn: -.6 });
G.stage = (cv, load, glow) => {
  const $ = (id) => document.getElementById(id); let spot, tint;
  let gl = null, scene, cam, air, lights, floor, asked = 0, over = false, W = 0, H = 0; const now = { boss: null, hero: null }, want = { boss: null, hero: null }; const made = {}, mouse = { x: 0, y: 0, a: 0, b: 0 }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = () => globalThis.REPLAY, move = (e) => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; };
  const soft = (T, stops) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([a, s]) => g.addColorStop(a, s)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); };
  const size = () => { if (!gl) return; W = innerWidth; H = innerHeight; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); cam.aspect = W / H; };
  // Where the two stand: their feet on the line over the boss's name, the boss on the left and as large as the room over it lets it be, the player on the right over the gear (#hero). A boss's `size` says how much wider than tall it is, `high` how far it rises over its own height.
  // The player has the same size in this world whoever the boss is, and the boss its own beside them, a little less than true for the giants. So the camera goes out for a large one: `view` glides to what fits (`one` = yards a pixel at the boss), and what is lit glides with it.
  const FOV = 2 * Math.tan(Math.PI / 12), NEAR = .12, TOP = 14, HUMAN = 3.05 /* as in the fight (view.js) */, FAR = 47 /* the floor, its light and what drifts are made for a camera this far off, and grow with it */; let view = null;
  const lay = (dt) => {
    const b = now.boss, c = cv.getBoundingClientRect(), box = $('boss').getBoundingClientRect(), me = $('hero').getBoundingClientRect(), feet = $('line').getBoundingClientRect().top - c.top, room = Math.min(Math.max(120, feet - TOP), box.width / 1.4);
    const px = room * (2.75 / (b ? b.s.size : 2.75)) ** .7 / (b && b.s.high || 1), you = Math.max(room * .16, Math.min(room * .36, px / ((b ? b.tall : 10) / HUMAN) ** .8)), fit = { one: Math.log(HUMAN / you), room, feet, mid: box.left - c.left + box.width * .4, me: me.left - c.left + me.width / 2 };
    const k = still || !view ? 1 : 1 - Math.exp(-dt * 5); view = view || { ...fit }; for (const n in fit) view[n] += (fit[n] - view[n]) * k; if (b) for (const [o, n] of [[lights.key, 'key'], [lights.rim, 'rim'], [lights.side, 'key'], [floor.material, 'floor'], [air.material, 'air']]) o.color.lerp(tint.set(b.s[n]), k);
    const one = Math.exp(view.one), far = one * H / FOV, near = one * (1 - NEAR), high = view.room * one, K = far / FAR, l = lights.key;
    floor.scale.setScalar(K); air.scale.setScalar(K); air.material.size = .3 * K; l.position.set(14, 20, 12).multiplyScalar(K); Object.assign(l.shadow.camera, { left: -16 * K, right: 16 * K, top: 20 * K, bottom: -8 * K, near: K, far: 70 * K }); l.shadow.camera.updateProjectionMatrix();
    cam.far = far * 3; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.position.set(0, high * .62, far); cam.lookAt(0, high * .5, 0); cam.updateMatrixWorld(); const y = spot.set(0, 0, far * NEAR).project(cam).y; cam.setViewOffset(W, H, W / 2 - view.mid, (1 - y) / 2 * H - view.feet, W, H); cam.updateProjectionMatrix();
    return { far, high, boss: { x: 0, z: 0, k: b ? px * HUMAN / you / b.tall : 1 }, hero: { x: (view.me - view.mid) * near, z: far * NEAR, k: HUMAN * (1 - NEAR) / HIGH } };
  };
  const build = async () => {
    await load('../replay/three.min.js'); await load('../replay/kit3d.js'); await rest(); if (over) return;
    const T = THREE; gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); gl.debug.checkShaderErrors = false; /* asking for them is a wait of its own */ gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, .5, 200); const dir = (c, k, x, y, z) => { const l = new T.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); return l; };
    spot = new T.Vector3(); tint = new T.Color(); lights = { key: dir('#fff', 2.3, 14, 20, 12), rim: dir('#fff', 5, -16, 12, -12), side: dir('#fff', 1.1, -4, 6, 20), sky: new T.HemisphereLight('#8a86b8', '#120a1c', .8) }; scene.add(lights.sky);
    const k = lights.key; k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -16, right: 16, top: 20, bottom: -8, near: 1, far: 70 }); k.shadow.bias = -.0006; k.shadow.normalBias = .06;
    floor = new T.Mesh(new T.CircleGeometry(20, 48), new T.MeshStandardMaterial({ roughness: .75, transparent: true, alphaMap: soft(T, [[0, '#fff'], [.45, '#999'], [1, '#000']]) })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const n = 240, at = new Float32Array(n * 3); for (let i = 0; i < n; i++) { at[i * 3] = (Math.random() - .5) * 34; at[i * 3 + 1] = Math.random() * 22; at[i * 3 + 2] = (Math.random() - .5) * 30; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); air = new T.Points(g, new T.PointsMaterial({ size: .3, map: soft(T, [[0, '#fff'], [.3, '#fffa'], [1, '#fff0']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); scene.add(air);
    gl.capabilities.getMaxAnisotropy(); await rest(); size(); addEventListener('resize', size); addEventListener('mousemove', move); requestAnimationFrame(frame);
  };
  let was = 0, ready = null, begin; const begun = new Promise((ok) => { begin = ok; }), rest = () => new Promise((ok) => (globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 250 }) : setTimeout(ok, 50)));
  const breath = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // A model left behind goes, all but the last one: people go back and forth.
  const tidy = (last) => { for (const id in made) { const q = made[id]; if (q === now.boss || q === now.hero || q === last || id === want.boss || id === want.hero) continue; delete made[id]; scene.remove(q.o.root); q.o.root.traverse((m) => { if (!m.geometry) return; m.geometry.dispose(); if (q.o.shared) return; /* the raiders' paint is one for all */ for (const k of [].concat(m.material)) { for (const n in k) if (k[n] && k[n].isTexture) k[n].dispose(); k.dispose(); } }); } };
  // A picture of it as it stands now, for the time the fight loads: it takes the canvas's place, and CSS moves it while the page is busy.
  const still2d = () => { if (!now.boss || !cv.classList.contains('there')) return; try { gl.render(scene, cam); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.id = 'scene'; c.className = 'there still'; c.setAttribute('aria-hidden', 'true'); cv.before(c); } catch (e) { console.warn(e); } };
  const frame = (ms) => {
    if (over) return; if (!still) requestAnimationFrame(frame); const both = [now.boss, now.hero].filter(Boolean); if (!both.length) { was = ms; return; } const dt = Math.min(.05, (ms - was) / 1000), t = ms / 1000; was = ms;
    const at = lay(dt), mix = (p, q, k) => { if (k > 0) for (const n in q) p[n] = (p[n] || 0) + (q[n] - (p[n] || 0)) * k; }; mouse.a += (mouse.x - mouse.a) * Math.min(1, dt * 4); mouse.b += (mouse.y - mouse.b) * Math.min(1, dt * 4);
    for (const w of both) {
      const { m, o, s } = w, b = { v: 0, d: 0 }, p = m.rest(t, b), here = s.hero ? at.hero : at.boss, side = s.hero ? 1 : -1; w.t += dt;
      // One of its acts as it comes in, and another every nine seconds
      const [act, lead, held] = s.acts[w.n % s.acts.length], q = w.t - lead; if (o.count) o.count(w.n); if (!still) m.acts[act].pose(p, q, held, mix); if (q > held + 7.5) { w.t = 0; w.n++; }
      o.pose(p, t, b); w.age += dt; const come = still ? 1 : R().ease(w.age / .5); // each comes in from its own side, and they look at each other
      o.root.rotation.y = (s.hero ? -Math.PI - s.turn : s.turn) + Math.sin(t * .25 + side) * .1 + mouse.a * .5 + (1 - come) * .8 * side; o.root.position.set(here.x + (1 - come) * at.high * .5 * side, 0, here.z); o.root.scale.setScalar((m.scale3d || 1) * here.k);
    }
    cam.position.set(0, at.high * (.62 + mouse.b * .25), at.far); cam.lookAt(0, at.high * .5, 0);
    const a = air.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + (now.boss ? now.boss.s.rise : .4) * dt * (1 + i % 3); if (y > 22) y = 0; if (y < 0) y = 22; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * .6 + i) * dt * .35); } a.needsUpdate = true;
    gl.render(scene, cam);
  };
  // One boss at a time, however fast somebody clicks: a second one begun, or a model thrown away, while three.js waits for shaders leaves it waiting for good.
  // Each is finished once begun and kept for a moment, then the one asked for last is next.
  let busy = false; const heroes = {}, showOf = (id) => (heroes[id] ? ofHero(heroes[id]) : SHOWS[id]), wanted = (id) => id === want.boss || id === want.hero; const read = {}, model = (id) => (read[id] = read[id] || load(`${G.BOSSES[id] && G.BOSSES[id].home || `../replay/fights/${id}/`}model.js`).catch((e) => { delete read[id]; throw e; }));
  const make = async (id) => {
    const s = showOf(id); if (s.hero) await Promise.all(FIGURES.map((f) => load(f))); else await model(id); await rest(); if (over || !wanted(id)) return; const o = s.hero ? hero(THREE, R(), s.hero) : R().models[s.model].build(THREE, R().K, {}), m = s.hero ? { tall: HIGH, rest: () => ({}), acts: o.acts } : R().models[s.model]; o.root.scale.setScalar(m.scale3d || 1); o.root.visible = false; await rest(); if (over) return; scene.add(o.root);
    // Not its compileAsync: that throws where nobody can catch it, and never ends, if anything is thrown away meanwhile.
    gl.compile(o.root, cam, scene); for (let i = 0; i < 300 && !over && !gl.info.programs.every((p) => p.isReady()); i++) await breath(10);
    // A browser that can't say when a shader is ready makes the page wait at its first use: one at a time then, with a breath between.
    for (const p of gl.info.programs.slice()) { if (over) return; p.getUniforms(); await breath(16); } made[id] = { id, m, o, s, tall: m.tall };
  };
  const bad = new Set(), due = () => ['boss', 'hero'].find((k) => want[k] && want[k] !== (now[k] && now[k].id) && !bad.has(want[k]));
  const work = async () => {
    if (busy) return; busy = true; bad.clear();
    try {
      await begun; await (ready = ready || build());
      for (let k; !over && gl && (k = due());) {
        const id = want[k], s = showOf(id); if (s && !made[id]) try { await make(id); } catch (e) { console.warn('The boss cannot be shown', e); bad.add(id); } if (over) return; if (want[k] !== id) continue; if (!made[id]) { bad.add(id); if (now[k]) now[k].o.root.visible = false; now[k] = null; continue; }
        const last = now[k]; if (last) last.o.root.visible = false; const w = now[k] = Object.assign(made[id], { t: 0, n: 0, age: 0 }); w.o.root.visible = true;
        if (k === 'boss') glow(id); tidy(last); if (still) requestAnimationFrame(frame);
      }
      if (now.boss || now.hero) cv.classList.add('there');
    } catch (e) { console.warn('The boss cannot be shown', e); } finally { busy = false; if (!now.boss) glow(want.boss); }
  };
  // The one who was there stays until the next is ready.
  const ask = (k, id) => { want[k] = id; if (!now[k] && k === 'boss') glow(id); work(); };
  return {
    show(boss) { ask('boss', boss.kin || boss.id); },
    hero(S, { race, sex }) { const id = `${S.id}, ${race}, ${sex}`; heroes[id] = { name: 'You', cls: S.cls, spec: S.spec, role: S.role, color: S.color, race, sex }; ask('hero', id); },
    state: () => ({ want: want.boss, now: now.boss && now.boss.id, hero: now.hero && now.hero.id, seen: Object.keys(made).filter((id) => made[id].o.root.visible && !heroes[id]), kept: Object.keys(made) }),
    begin: () => rest().then(begin),
    // The fight draws with a context of its own, and a browser has only a few.
    end() { if (over) return; over = true; if (gl) still2d(); removeEventListener('resize', size); removeEventListener('mousemove', move); if (gl) { gl.dispose(); gl.forceContextLoss(); } if (globalThis.REPLAY) R().models = {}; cv.remove(); },
  };
};
})(globalThis.GAME = globalThis.GAME || {});
