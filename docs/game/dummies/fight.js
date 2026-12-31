// The training yard: a walled clearing with four rings of packed earth, a fire in the middle and what lies about in such a place. No fight is in here (../dummies.js).
REPLAY.setup = (F) => {
'use strict';
const { hash, ease } = REPLAY, { units } = F, YARD = GAME.yard, PI = Math.PI, TAU = PI * 2, HUES = ['#d9b36a', '#7fb0e8', '#8fce6a', '#e2654a'];
const BIG = 'Boss Dummy', facing = (i) => units[i].at[0][3];
// everything painted on the ground, in yards
const paint = (c) => {
  const blot = (x, z, r, col, a) => { const g = c.createRadialGradient(x, z, 0, x, z, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x - r, z - r, 2 * r, 2 * r); };
  c.fillStyle = '#5d7038'; c.fillRect(-60, -60, 120, 120); for (let i = 0; i < 260; i++) blot((hash(i) - .5) * 100, (hash(i + .4) - .5) * 100, 3 + hash(i + .7) * 7, ['#748a45', '#46582a', '#8a8450', '#55692f'][i % 4], '66');
  // trodden paths from the fire to each ring, and the rings
  c.lineCap = 'round'; for (const [x, z] of YARD.pads) for (const [w, a] of [[6, '40'], [4.2, '66'], [2.6, '77']]) { c.strokeStyle = '#94764a' + a; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(x * .5 + z * .08, z * .5 - x * .08, x, z); c.stroke(); } blot(0, 0, 10, '#94764a', 'dd');
  YARD.pads.forEach(([x, z, r], n) => {
    blot(x, z, r * 1.7, '#8d6f45', 'ee'); c.fillStyle = '#a58455'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = r * (1 + (hash(i + n * 50) - .5) * .05); c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); } c.fill(); for (let i = 0; i < 40; i++) { const a = hash(i + n) * TAU, q = Math.sqrt(hash(i + n + .3)) * r * .9; blot(x + Math.cos(a) * q, z + Math.sin(a) * q, .6 + hash(i) * 1.6, i % 2 ? '#6f5431' : '#c4a471', '66'); }
    c.strokeStyle = HUES[n]; c.globalAlpha = .75; c.lineWidth = .28; c.beginPath(); c.arc(x, z, r - .7, 0, TAU); c.stroke(); c.globalAlpha = 1;
    for (let i = 0; i < 60; i++) { const a = hash(i * 3 + n) * TAU, q = Math.sqrt(hash(i + .9)) * r * .85, b = hash(i + .2) * PI; c.strokeStyle = i % 2 ? '#e3c25a99' : '#b8963c99'; c.lineWidth = .06; c.beginPath(); c.moveTo(x + Math.cos(a) * q, z + Math.sin(a) * q); c.lineTo(x + Math.cos(a) * q + Math.cos(b) * .5, z + Math.sin(a) * q + Math.sin(b) * .5); c.stroke(); } });
};
return {
  bars: units.map((u) => u.i), facing, unit: (u) => ({ model: u.name === BIG ? 'bigdummy' : 'dummy', scale: u.name === BIG ? 1 : /Trash|Add/.test(u.name) ? .86 : 1, acts: [] }),
  room: { seed: 7, edge: YARD.edge, rim: 'trees', calm: .1, rise: 5, pool: null, crystals: [], stones: false, floor: ['#6b7d42', '#5d7038', '#4f612f', '#5a4a2c'], leaves: ['#1f4a26', '#3b7a35', '#86ad4a'], trunk: '#5a4028', rock: ['#5a5a55', '#8d9180'], walls: ['#2a3a1c', '#31431f', '#3a4d25', '#45592c', '#526936'], outside: ['#223018', '#28381c', '#1c2814'], sky: ['#cfe3ff', '#5d5a3a', 1.35], sun: ['#ffe9c0', 2.7], fog: '#a9bfc4', back: '#a9bfc4',
    paint,
    dress(scene, K) {
      const { T, put, group, mat, cyl, box, ball, cone, ring } = K, wood = mat('#7d5733', { roughness: 1 }), dark = mat('#4b331d', { roughness: 1 }), iron = mat('#7a828e', { roughness: .45, metalness: .6 }), hay = mat('#d6b552', { roughness: 1, flatShading: true }), stone = mat('#7c7a72', { roughness: 1, flatShading: true });
      const k = document.createElement('canvas'); k.width = k.height = 2048; const c = k.getContext('2d'); c.scale(2048 / 96, 2048 / 96); c.translate(48, 48); paint(c); const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
      const ground = new T.Mesh(new T.PlaneGeometry(96, 96), new T.MeshStandardMaterial({ map, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); ground.rotation.x = -PI / 2; ground.position.y = .02; ground.receiveShadow = true; scene.add(ground);
      // the palisade: stakes side by side along the edge, two rails behind them
      const spots = []; for (let a = 0; a < TAU;) { const r = YARD.edge(a) - .6; spots.push([Math.cos(a) * r, -Math.sin(a) * r, a]); a += .78 / r; }
      const stake = new T.CylinderGeometry(.3, .36, 3.4, 7); stake.translate(0, 1.7, 0); const tip = new T.ConeGeometry(.3, .7, 7); tip.translate(0, 3.75, 0); const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();
      for (const [geo, m] of [[stake, wood], [tip, dark]]) { const l = new T.InstancedMesh(geo, m, spots.length); spots.forEach(([x, z], i) => l.setMatrixAt(i, m4.compose(v3.set(x, -.2, z), q4.setFromEuler(e3.set((hash(i) - .5) * .09, i, (hash(i + .5) - .5) * .09)), s3.set(1, .88 + hash(i + .2) * .26, 1)))); l.castShadow = l.receiveShadow = true; l.frustumCulled = false; scene.add(l); }
      // a banner behind every ring with as many stripes as there are kinds of trouble in it, bales and barrels beside it
      YARD.pads.forEach(([x, z, r], n) => {
        const out = Math.atan2(z, x), at = (d, off) => [x + Math.cos(out) * d - Math.sin(out) * off, z + Math.sin(out) * d + Math.cos(out) * off], turn = -out + PI, cloth = mat(HUES[n], { roughness: .95, side: T.DoubleSide }), pale = mat('#f0e6cc', { side: T.DoubleSide });
        for (const s of [1, -1]) { const g = group(scene, ...(([a, b]) => [a, 0, b])(at(r + 2.6, s * 4))); g.rotation.y = turn; put(g, cyl(.11, .15, 7, 7), dark, 0, 3.5, 0); put(g, cyl(.07, .07, 2, 6), dark, .1, 6.6, 0, PI / 2); const f = put(g, box(.05, 3.4, 1.6), cloth, .16, 4.9, 0); f.rotation.z = .03; for (let i = 0; i <= n; i++) put(g, box(.06, .22, 1.1), pale, .19, 5.9 - i * .5, 0); put(g, ball(.17, .22, .17, 10), iron, 0, 7.1, 0); }
        [[r + 3.4, 0], [r + 3.8, 2], [r + 3.5, 1, 1.35], [r + 1.2, -r * .9]].forEach(([d, off, y = 0], i) => { const [a, b] = at(d, off), g = group(scene, a, y, b); g.rotation.y = turn + (hash(i + n) - .5) * .7; put(g, box(1.3, 1.3, 2), hay, 0, .65, 0); for (const s of [.5, -.5]) put(g, box(1.34, 1.34, .08), dark, 0, .65, s); });
        [[r + 2.2, -2.4], [r + 3.2, -2.1]].forEach(([d, off]) => { const [a, b] = at(d, off), g = group(scene, a, 0, b); put(g, cyl(.55, .55, 1.5, 12), wood, 0, .75, 0); for (const y of [.35, 1.15]) put(g, ring(.56, .05, 20), iron, 0, y, 0, PI / 2); });
        { const [a, b] = at(r * .2, r + 2.6), g = group(scene, a, 0, b); g.rotation.y = turn + PI / 2; for (const s of [1.4, -1.4]) put(g, cyl(.09, .12, 2.2, 6), dark, 0, 1.1, s); for (const y of [.7, 1.8]) put(g, cyl(.06, .06, 3, 6), wood, .06, y, 0, PI / 2); for (let i = 0; i < 4; i++) { const w = group(g, .22, .1, -1 + i * .66); w.rotation.z = -.1; put(w, box(.05, 1.9, .14), iron, 0, 1.25, 0); put(w, box(.1, .08, .42), dark, 0, .5, 0); } }
      });
      // the fire in the middle, logs to sit on
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; put(scene, K.rough(K.ico(.32, 1), .2, 4), stone, Math.cos(a) * 1.25, .16, Math.sin(a) * 1.25, i, i); } for (let i = 0; i < 5; i++) { const a = i * 1.257; put(scene, cyl(.11, .15, 1.5, 6), dark, Math.cos(a) * .3, .5, Math.sin(a) * .3, Math.sin(a) * -.7, 0, Math.cos(a) * .7); } for (const a of [.3, 2.9]) put(scene, cyl(.34, .36, 2.6, 9), wood, Math.cos(a) * 3.9, .32, Math.sin(a) * 3.9, PI / 2, 0, a);
      const l = new T.PointLight('#ff8a3a', 40, 16, 1.8); l.position.set(0, 1.8, 0); scene.add(l);
    } },
  effects(t, ctx, { glow, dust }) {
    for (let i = 0; i < 16; i++) { const u = (t * .9 + hash(i)) % 1, a = hash(i + .3) * TAU, r = .5 * (1 - u) * hash(i + .6); glow.put(Math.cos(a) * r, .3 + u * 2.1, Math.sin(a) * r, 1.3 * (1 - u * .8), i % 3 ? '#ff7a22' : '#ffd060', .75 * (1 - u)); } for (let i = 0; i < 7; i++) { const u = (t * .16 + i / 7) % 1; dust.put(Math.sin(i * 3 + t * .3) * u * 1.4, 2.2 + u * 7, Math.cos(i * 2) * u + u * 1.5, 1 + u * 2.4, '#8f8c88', .16 * ease(u * 5) * (1 - u)); }
  },
};
};
