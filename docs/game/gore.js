// What a fight leaves on the floor, as in the replays (F.stains in ../replay/raidfx.js, heaps in ../replay/view3d.js): blood of whoever is hurt, which stays to the end, a pool under whoever dies, and the bones of dead raiders.
// The replays know the whole fight beforehand, here it is only seen as it happens: each picture looks at what has changed since the last one. Every stain has its time, so after Again or Rewind those still to come are simply taken away. The fight itself knows nothing of this.
// A boss's file says with blood: (unit) => color, or null for nothing, what its enemies bleed; else it goes by their names. The blood round the player's own body is death.js's.
(function (G) {
'use strict';
const R = REPLAY, T = THREE, { cl, ease, hash } = R, PI = Math.PI, MOST = 400, SIZE = .8;
const SINKS = 1.9, BONES = 2.4; // seconds after a raider's death: the body sinks into the floor, the bones are there
// the colors of raidfx.js: sap, water, slime, light, grit (the 1) for what has no blood
const RED = '#c4141c', DRY = /Dummy|Totem|Effigy|Cannon|Gallows|Trap|^Wind$|Tomb|Cocoon|Egg/, KINDS = [[/Amethrax/, '#8f5bd0', 1], [/Basaltus|Rumbler|Elemental|Golem/, '#7d746a', 1], [/Infernal|Umbrinoth/, '#6fc52a'], [/^Ancient|Treant|Bramble|Nythus|Sapling|Fung/, '#5c9a2c'], [/Well of Sorrow|Tear|Waters|Gharalis/, '#2a86b4'], [/Khalith|Arrax|Broodweaver|Gloomlurker|Foglurker/, '#7fae2e'], [/Soul|Spirit|Avatar|Image|wraith|Void|Horror|Haunted|^Kathris/, '#7d68cf']];
const kindOf = (u) => { const q = G.boss.blood && G.boss.blood(u); if (q !== undefined) return q && [0, q, 0]; return DRY.test(u.name) ? null : KINDS.find((k) => k[0].test(u.name)) || [0, RED, 0]; };

// a big round skull on crossed bones, in one piece
const pile = () => {
  const parts = [], tint = (g, col) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(col); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); parts.push(g); };
  const bone = (x, y, z, a, l, up = 0) => { const place = (g) => g.rotateZ(up).rotateY(a).translate(x, y, z); tint(place(new T.CylinderGeometry(.13, .13, l * 2, 6).rotateZ(PI / 2)), '#e6dcc3'); for (const e of [-1, 1]) for (const f of [-1, 1]) tint(place(new T.IcosahedronGeometry(.2, 1).translate(e * l, 0, f * .15)), '#efe6d0'); };
  bone(0, .2, 0, .5, 1.25); bone(.1, .3, .1, -.7, 1.2, .1); bone(-.2, .42, -.1, 1.7, 1.05, -.12); bone(.7, .2, .9, 2.3, .6); bone(-.8, .2, .8, .2, .5);
  tint(new T.SphereGeometry(.68, 14, 10).scale(1.05, .95, .95).translate(0, 1.15, 0), '#f6efdd'); tint(new T.BoxGeometry(.5, .42, .72).translate(.42, .68, 0), '#efe6d0'); tint(new T.ConeGeometry(.09, .2, 4).translate(.72, .88, 0), '#1a1414');
  for (const e of [-1, 1]) tint(new T.SphereGeometry(.2, 10, 8).scale(.6, 1.1, 1).translate(.62, 1.14, e * .27), '#1a1414'); for (const e of [-.18, 0, .18]) tint(new T.BoxGeometry(.04, .24, .04).translate(.68, .6, e), '#3a302a');
  const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(parts.reduce((n, p) => n + p.attributes[k].array.length, 0)); let o = 0; for (const p of parts) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, 3)); } return g;
};

// How far a dead raider's body has sunk, in yards; null once it is gone.
G.sunk = (s) => (s > BONES + .2 ? null : 2.2 * ease((s - SINKS) / .7));

G.gore = (g, scene) => {
  const { F, me } = g, { units, raid } = F, m4 = new T.Matrix4(), q4 = new T.Quaternion(), turn = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), slope = new T.Vector3(), col = new T.Color(), kinds = units.map(kindOf);
  // one batch for each of the six splatters, in the order they fell
  const sets = F.splats().map((k) => { const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const m = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, transparent: true, opacity: .86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 }), MOST); m.setColorAt(0, col.set('#fff')); m.frustumCulled = false; m.renderOrder = 1; m.count = 0; scene.add(m); return { m, l: [], wet: [] }; });
  const heap = new T.InstancedMesh(pile(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), raid.length); heap.castShadow = true; heap.frustumCulled = false; heap.count = 0; scene.add(heap);
  const lay = (q, i, k) => { const s = q.l[i], r = s.r * k * 1.17; q.m.setMatrixAt(i, m4.compose(v3.set(s.x, s.y + .06 + i % 8 * .002, s.z), q4.copy(s.lean).multiply(turn.setFromAxisAngle(up, s.turn)), s3.set(r, 1, r))); q.m.instanceMatrix.needsUpdate = true; };
  const ink = (q, i) => { q.m.setColorAt(i, col.set(q.l[i].col)); q.m.instanceColor.needsUpdate = true; };
  let was = -99, n = 0, full = new Map(), died = new Map(), shown = new Map(), got = [], last = [], high = [], crits = [];
  const cell = (s) => Math.round(s.x / 1.7) + ',' + Math.round(s.z / 1.7);
  // `most`: no more than so many on one spot
  function put(t, x, z, r, [, color, grit], most) {
    const y = G.ground(x, z), s = { t, x, y, z, r: r * SIZE, col: color, most }; if (most) { const k = cell(s), c = full.get(k) || 0; if (c >= most) return; full.set(k, c + 1); }
    const h = hash(++n * 1.37 + t), e = .5, q = sets[grit ? 5 : Math.floor(hash(h * 91 + t) * 5)]; s.turn = h * 6.283; slope.set(G.ground(x - e, z) - G.ground(x + e, z), 2 * e, G.ground(x, z - e) - G.ground(x, z + e)).normalize(); s.lean = new T.Quaternion().setFromUnitVectors(up, slope);
    if (q.l.length === MOST) { q.l.shift(); q.wet = []; q.l.forEach((_, i) => { lay(q, i, 1); ink(q, i); }); } q.l.push(s); q.wet.push(q.l.length - 1); ink(q, q.l.length - 1);
  }
  const pool = (t, x, z, r, kind, drops) => { put(t, x, z, r, kind); for (let j = 0; j < drops; j++) { const a = j * 6.283 / drops + hash(j + t) * .9, far = r * (.95 + hash(j * 3 + t) * .5); put(t, x + Math.cos(a) * far, z + Math.sin(a) * far, r * (.14 + hash(j + t * 1.7) * .18), kind); } };
  // the fight has gone back, or begun anew
  function back(t) { full = new Map(); for (const q of sets) { q.l = q.l.filter((s) => s.t <= t); q.wet = q.l.map((_, i) => i); q.l.forEach((s, i) => { ink(q, i); if (s.most) full.set(cell(s), (full.get(cell(s)) || 0) + 1); }); } for (const m of [died, shown]) for (const [k, at] of m) if (at > t) m.delete(k); got = []; last = []; high = []; crits = []; }
  // from one of those on it: between the two, at the edge of its body
  function drip(t, u, b, p, big) { const far = Math.hypot(p.x - b.x, p.z - b.z) || 1, d = Math.max(far * .5, Math.min(u.reach * .85, far - 2)) / far, h = ++n, a = hash(h * 3.1 + u.i) * 6.283, off = (.3 + Math.min(3, .9 + u.reach * .16)) * hash(h * 5.7); put(t, b.x + (p.x - b.x) * d + Math.cos(a) * off, b.z + (p.z - b.z) * d + Math.sin(a) * off, (big ? 1.25 : .75) + hash(h) * .6, kinds[u.i], 5); }
  g.hears.push((kind, o) => { if (kind === 'hit' && o.big && !o.tick && o.name !== 'Melee' && crits.length < 4) crits.push([g.t, o.u]); });

  return (t, ctx) => {
    if (t < was) back(t); was = t;
    // enemies: a stain for every so much of their health, and one for each critical hit of the player's
    for (const u of units) {
      const kind = kinds[u.i], b = ctx.u[u.i]; if (!kind || u.hide || !b) continue; const now = g.dealt[u.i], all = g.plan.pool[u.i] || 0;
      if (now > (last[u.i] ?? now) && g.up(u)) { got[u.i] = (got[u.i] || 0) + now - last[u.i]; if (all && got[u.i] >= all / (u.main ? 170 : 5)) { got[u.i] = 0; const on = raid.map((_, i) => i).filter((i) => raid[i].role !== 'healer' && (i === me ? !g.P.dead && g.P.foe === u.i : !g.mates[i].dead) && Math.hypot(ctx.p[i].x - b.x, ctx.p[i].z - b.z) < 45); if (on.length) drip(t, u, b, ctx.p[on[Math.floor(hash(++n * 2.3 + t) * on.length)]], hash(n) < .3); } } last[u.i] = now;
      const k = u.i + ':' + u.from; if (u.dies <= t && u.dies > u.from && !died.has(k)) { died.set(k, t); if (t - u.dies < 1) pool(t, b.x, b.z, Math.min(8, Math.max(1.6, u.reach * 1.15)), kind, 4); }
    }
    for (const [at, i] of crits) if (t - at < .3 && kinds[i] && ctx.u[i] && g.up(units[i])) drip(t, units[i], ctx.u[i], ctx.p[me], true); crits = [];
    // raiders: whoever has lost an eighth of their health, and whoever dies
    let bones = 0; raid.forEach((r, i) => {
      const p = ctx.p[i], d = (i === me ? g.P : g.mates[i]).dead, h = d ? 0 : p.h, top = high[i] = Math.max(high[i] ?? h, h);
      if (!d && top - h >= .12 && g.over !== 'won') { high[i] = h; const a = hash(++n * 7.3 + i) * 6.283, off = .6 + hash(n) * 1.6; put(t, p.x + Math.cos(a) * off, p.z + Math.sin(a) * off, Math.min(1.5, .5 + (top - h) * 1.6), [0, RED, 0], 2); } else if (d || h > top - .001) high[i] = h;
      if (!d) { died.delete('r' + i); shown.delete(i); return; } if (!died.has('r' + i)) { died.set('r' + i, t); if (i !== me && t - d.t < 1) pool(t, p.x, p.z, 4, [0, RED, 0], 7); }
      const hang = g.hang && g.hang(i); if (hang ? hang.inside : t - d.t < BONES) return; if (!shown.has(i)) shown.set(i, t - d.t > BONES + 1 && !hang ? t - 1 : t); // up in a web (khalith.js) they fall out of it
      const s = t - shown.get(i), k = (s >= .35 ? 1 : ease(s / .2) * (1 + .25 * Math.sin(cl((s - .1) / .25) * PI))) * .88; heap.setMatrixAt(bones++, m4.compose(v3.set(p.x, G.ground(p.x, p.z) + .02, p.z), q4.setFromAxisAngle(up, p.f), s3.setScalar(k + .001)));
    });
    heap.count = bones; heap.visible = bones > 0; if (bones) heap.instanceMatrix.needsUpdate = true;
    for (const q of sets) { q.m.count = q.l.length; q.m.visible = q.l.length > 0; q.wet = q.wet.filter((i) => { const s = t - q.l[i].t; lay(q, i, F.spread(s)); return s < .3; }); }
  };
};
})(globalThis.GAME);
