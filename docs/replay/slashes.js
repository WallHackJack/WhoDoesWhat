// Weapon hits: a slash right by whoever swings, in both views, instead of a shot that flies. Optional: without this file raidfx.js draws every hit as before.
// raidfx.js hands over the hits (`takes`) and calls `run` once a frame; view2d.js calls `flat` after the enemies and raiders, so a big boss doesn't cover them.
(function (R) {
'use strict';
const { cl, ease } = R, F = R.fight, { D, raid, units, slice, hash } = F, PI = Math.PI, X = R.slashes = {};
// how a hit looks: [kind, color, size]. cut: one sweep. heavy: from overhead. wide: a long sweep. twin: two that cross. stab: a thrust. claw: three marks. bite: jaws. round: all the way round. shield: a push. touch: only a flicker on the enemy, for what a weapon, totem or thorn does by itself.
const WHITE = '#e9edf5', HOLY = '#ffd95e', RED = '#ff4a3a', LOOK = {
  Melee: ['cut', WHITE, .82], 'Windfury Totem': ['cut', '#bfe9ff', .95], 'Windfury Weapon': ['twin', '#8fdcff', 1.1], Retaliation: ['cut', '#ffb27a', .9],
  'Sinister Strike': ['cut', '#ffe27a', 1.05], Hemorrhage: ['cut', RED, 1.1], 'Ghostly Strike': ['cut', '#c9a4ff', 1.05], Eviscerate: ['heavy', '#ff6a3a', 1.15], Mutilate: ['twin', '#8be04e', 1.1], Backstab: ['stab', '#ffe27a', 1.15], Ambush: ['stab', '#c98bff', 1.3], Shank: ['stab', WHITE, 1], Gouge: ['stab', WHITE, .9], Kick: ['stab', WHITE, .9], 'Cheap Shot': ['stab', '#ffe27a', 1], Rupture: ['cut', RED, 1], Garrote: ['cut', RED, 1], 'Blade Flurry': ['cut', '#ffc24a', .95], Riposte: ['cut', '#ffe27a', 1],
  'Heroic Strike': ['heavy', '#ffb04a', 1.05], Cleave: ['wide', '#ffb04a', 1.1], 'Mortal Strike': ['heavy', RED, 1.25], Slam: ['heavy', '#ffd9a0', 1.2], Execute: ['heavy', '#ff2f2f', 1.35], Bloodthirst: ['cut', '#ff3b4a', 1.2], Whirlwind: ['round', '#ffd9a0', 1.1], Overpower: ['cut', '#ffe27a', 1.1], Revenge: ['cut', '#ff9a5a', 1.05], 'Victory Rush': ['cut', '#ffd23c', 1.1], 'Spearing Strike': ['stab', '#ffd9a0', 1.25], 'Raging Blow': ['twin', RED, 1.2], Rend: ['cut', RED, 1], Hamstring: ['cut', WHITE, .9], Pummel: ['stab', WHITE, .9], 'Mocking Blow': ['cut', WHITE, 1], 'Shield Slam': ['shield', '#cfe0ff', 1.15], 'Shield Bash': ['shield', '#cfe0ff', 1], Devastate: ['cut', '#ffd9a0', 1.05], 'Sunder Armor': ['cut', '#d9c2a0', 1],
  Claw: ['claw', '#ffb04a', 1], Rake: ['claw', RED, 1.05], Shred: ['claw', '#ff7a3a', 1.2], Ravage: ['claw', '#ff7a3a', 1.35], Rip: ['claw', RED, 1.1], 'Ferocious Bite': ['bite', '#ffd23c', 1.2], Bite: ['bite', WHITE, .8], Maul: ['claw', '#ffb04a', 1.25], Swipe: ['claw', '#ffd9a0', 1.15], Mangle: ['claw', RED, 1.2], Pounce: ['claw', '#ffb04a', 1.1],
  Stormstrike: ['twin', '#5fb4ff', 1.2], 'Lava Lash': ['cut', '#ff7a2a', 1.15],
  'Holy Strike': ['heavy', HOLY, 1.1], 'Crusader Strike': ['cut', HOLY, 1.1], 'Seal of Command': ['heavy', HOLY, 1.05], 'Raptor Strike': ['cut', '#a8e06a', 1], 'Wing Clip': ['cut', WHITE, .9], 'Mongoose Bite': ['stab', '#a8e06a', 1] };
const TOUCH = new Set(['Attack', 'Flametongue Attack', 'Flame Lash', 'Instant Poison VI', 'Fatal Wound', 'Deep Wound', 'Seal of Righteousness', 'Seal of Fury', 'Lightning Strike', 'Magma Totem', 'Fire Nova', 'Holy Shield', 'Thorium Shield Spike', 'Sigmoid Revenge', 'Fire Shield', 'Ancient Power', 'Rumination', 'Intercept Stun', "Yjn'raathma, Sword of the Still Wind", 'Bulwark of Lost Seasons', 'Perfected Form', 'Crystal Charge']);
const SCHOOL = { 1: '#fff2d8', 2: '#ffd95e', 4: '#ff7a2a', 8: '#7be04a', 16: '#6fd0ff', 32: '#a04dff', 64: '#e08bff' };
const look = D.spells.map((n) => LOOK[n] || (TOUCH.has(n) || /^Instant Poison/.test(n) ? ['touch'] : null)), MELEE = D.spells.indexOf('Melee'), close = raid.map((r) => r.role === 'melee' || r.role === 'tank'), pets = raid.map((r) => !close[raid.indexOf(r)] && /^(?:Hunter|Warlock|Priest|Mage)$/.test(r.cls));
// Ticks stay a small flicker in raidfx.js. What a pet did (it isn't drawn) shows on the enemy.
X.takes = (h) => !!look[h[6]] && !(h[4] & 2) && h[4] < 4;

// Every swing once, however many it hit: [t, raider, look, crit, enemy, turn].
const swings = [], touches = []; { const seen = new Map(), count = raid.map(() => 0);
  for (const h of D.hits) { if (!X.takes(h) || units[h[7]].hide) continue; let l = look[h[6]]; const i = h[1]; if (l[0] === 'touch' || (pets[i] && /^(?:Melee|Claw|Bite)$/.test(D.spells[h[6]]))) { touches.push(h); continue; }
    const id = i + ':' + h[6], old = seen.get(id); if (old && h[0] - old[0] < .06) { old[3] = old[3] || !!h[5]; continue; }
    if (h[6] === MELEE) { const s = F.shape(i, h[0]), b = s ? s[1] : raid[i].body; if (b === 'cat' || b === 'bear') l = ['claw', '#fff2dc', .85]; }
    const s = [h[0], i, l, !!h[5], h[7], count[i]++]; seen.set(id, s); swings.push(s); } }

const FROM = -.08, HIT = .06, OVER = .27, crowd = raid.length > 24 ? .55 : raid.length > 12 ? .75 : 1;
// The strokes of one swing, in the raider's own measure: 1 = arm's length. arc: a crescent from angle a to b, r out, w thick, tilted; line: a thrust or a straight cut.
const strokes = (kind, turn) => { const d = turn % 2 ? 1 : -1, lean = .3 + .35 * hash(turn * 1.7);
  switch (kind) {
    case 'cut': return [{ a: -1.1 * d, b: 1.1 * d, r: 1, w: .3, tilt: lean * d }];
    case 'heavy': return [{ a: 1.35, b: -.7, r: 1.08, w: .42, tilt: d < 0 ? 1.25 : PI - 1.25, flat: d }];
    case 'wide': return [{ a: -1.75 * d, b: 1.75 * d, r: 1.05, w: .4, tilt: .12 * d }];
    case 'round': return [{ a: 0, b: 6.6 * d, r: 1.1, w: .36, tilt: 0 }];
    case 'twin': return [{ a: -1, b: 1, r: 1, w: .28, tilt: .75, x: .7 }, { a: 1, b: -1, r: 1, w: .28, tilt: -.75, x: -.7, late: .05 }];
    case 'stab': return [{ line: 1, r0: .45, r: 1.3, w: .13 }];
    case 'claw': return [-1, 0, 1].map((k) => ({ a: -.85 * d, b: .85 * d, r: 1 + k * .2, w: .12, tilt: .55 * d, late: (k + 1) * .012 }));
    case 'bite': return [{ a: 1.15, b: .08, r: 1, w: .26, tilt: 1.45 }, { a: -1.15, b: -.08, r: 1, w: .26, tilt: 1.45 }];
    case 'shield': return [{ a: -.62, b: .62, r: .92, w: .34, tilt: .1, push: .35 }];
  } return []; };
// how much of a stroke shows s seconds from the hit: where it starts and ends, and how bright
const part = (q, s0) => { const s = s0 - (q.late || 0); if (s <= FROM || s >= OVER) return null; const lead = q.push ? 1 : ease(cl((s - FROM) / (HIT - FROM))), tail = q.push ? 0 : .75 * ease(cl((s - .02) / (OVER - .02))); return lead - tail < .02 ? null : { lead, tail, k: (1 - cl((s - HIT) / (OVER - HIT))) ** 1.3 * (q.push ? cl((s - FROM) / .06) : 1), out: q.push ? q.push * ease(cl((s + .02) / .2)) : 0 }; };
const each = (t, pick, fn) => { for (const w of slice(swings, t - OVER - .06, t - FROM)) { const [at, i, l, crit, u, turn] = w; if (F.down(i, t) && F.fell(i, t) > .05) continue; const sel = pick === i ? 1 : pick >= 0 ? .4 : .85, auto = D.spells[MELEE] && l[2] < .9; if (pick !== i && auto && hash(at * 7 + i) > crowd) continue; fn(w, t - at, sel * (auto && !crit ? .75 : 1), l[2] * (crit ? 1.22 : 1), strokes(l[0], turn), crit ? '#ffd04a' : l[1]); } };

// ---- 3D: every slash of the moment in one mesh, lit up where the blade is ----
const MOST = 9000; let mesh = null, scene = null, pos, col, n = 0; const tones = new Map();
const setup = (T, sc) => { scene = sc; const g = new T.BufferGeometry(), A = (a) => { const b = new T.BufferAttribute(a, 3); b.setUsage(T.DynamicDrawUsage); return b; }; pos = new Float32Array(MOST * 3); col = new Float32Array(MOST * 3); g.setAttribute('position', A(pos)); g.setAttribute('color', A(col)); mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); mesh.frustumCulled = false; mesh.renderOrder = 6; sc.add(mesh); tones.clear(); };
const tone = (T, c) => { let v = tones.get(c); if (!v) { const q = new T.Color(c); tones.set(c, v = [q.r, q.g, q.b]); } return v; };
const point = (p, v, a) => { if (n >= MOST) return; pos.set(p, n * 3); col[n * 3] = v[0] * a; col[n * 3 + 1] = v[1] * a; col[n * 3 + 2] = v[2] * a; n++; };
const strip = (rows) => { for (let j = 0; j + 1 < rows.length; j++) for (let e = 0; e + 1 < rows[j].length; e++) for (const [r, c] of [[j, e], [j + 1, e], [j, e + 1], [j + 1, e], [j + 1, e + 1], [j, e + 1]]) point(...rows[r][c]); };
const reach = (i, t) => { const s = F.shape(i, t), b = s ? s[1] : raid[i].body; return b === 'bear' ? [3.5, 2.5] : b === 'cat' ? [3.1, 1.6] : [raid.length > 24 ? 2.7 : 3.1, raid.length > 24 ? 2.2 : 2.6]; };

// The raiders' figures can say how they strike a blow (`cut`: which hand, from above, across or a thrust) and how tall they are; then the slash follows the weapon.
const figure = (i, t) => { const f = R.figOf && !F.shape(i, t) && R.figOf(raid[i]); return f || null; };
const follow = (f, i, at, kind, list) => { if (!f || !f.cut || !/^(?:cut|heavy|stab)$/.test(kind)) return list; const q = f.cut(i, at); if (!q) return list; const l = strokes(q.how === 'over' ? 'heavy' : q.how === 'thrust' ? 'stab' : 'cut', q.left ? 1 : 2); if (q.how === 'across') l[0].tilt *= -.7; /* those blades start high and end level */ return l; };

X.run = (t, ctx, pick, kit) => { const { glow, T } = kit; if (kit.three) { if (scene !== kit.three) setup(T, kit.three); n = 0; }
  each(t, pick, ([at, i, l, crit], s, sel, size, list, c) => { const p = ctx.p[i], f3 = kit.three ? figure(i, t) : null, up = f3 && f3.tall ? f3.tall * f3.g.scale.y : 0, [L, H] = up ? [up * .75, up * .6] : reach(i, t), len = L * size, y = H + (F.raised ? F.raised(i, t) : 0), fx = Math.cos(p.f), fz = -Math.sin(p.f), sx = -fz, sz = fx;
    if (kit.three) { const v = tone(T, c), w1 = tone(T, '#ffffff');
      for (const q of follow(f3, i, at, l[0], list)) { const m = part(q, s); if (!m) continue; const N = q.line ? 8 : Math.ceil(9 + Math.abs(q.b - q.a) * 5), ct = Math.cos(q.tilt || 0), st = Math.sin(q.tilt || 0), rows = [];
        for (let j = 0; j <= N; j++) { const f = m.tail + (m.lead - m.tail) * j / N, thick = Math.sin(PI * Math.min(1, .06 + .94 * j / N)) ** .8, a = m.k * sel * (.25 + .75 * j / N);
          const on = (r, off) => q.line ? [p.x + fx * r * len + sx * (.12 * len) , y - .15 + off, p.z + fz * r * len + sz * (.12 * len)] : (() => { const A = q.a + (q.b - q.a) * f, k = (r + m.out) * len, side = Math.sin(A) * k; return [p.x + fx * Math.cos(A) * k + sx * side * ct, y + side * st, p.z + fz * Math.cos(A) * k + sz * side * ct]; })();
          if (q.line) { const r = q.r0 + (q.r - q.r0) * f, h = q.w * len * Math.sin(PI * Math.min(1, .04 + .9 * j / N)); rows.push([[on(r, h), v, 0], [on(r, 0), w1, a], [on(r, -h), v, 0]]); }
          else rows.push([[on(q.r + .05, 0), v, 0], [on(q.r, 0), w1, a], [on(q.r - q.w * thick * .35, 0), v, a * .8], [on(q.r - q.w * thick, 0), v, 0]]); }
        strip(rows);
        for (let j = Math.ceil(N * .25); j <= N; j++) { const e = rows[j][1][0], w = hash(at * 5 + j * 1.3), o = Math.max(0, s) * (3 + w * 6), back = rows[Math.max(0, j - 1)][1][0], h = Math.hypot(e[0] - back[0], e[1] - back[1], e[2] - back[2]) || 1; glow.put(e[0] + (e[0] - back[0]) / h * o * .5 + fx * o * .3, e[1] + (e[1] - back[1]) / h * o * .5 + (w - .5) * o * .5, e[2] + (e[2] - back[2]) / h * o * .5 + fz * o * .3, (.45 + .5 * w) * (crit ? 1.35 : 1), j % 3 ? c : '#ffffff', m.k * sel * (.35 + .65 * j / N)); } } }
    // sparks where it lands
    if (s >= 0 && s < .3) { const k = 1 - s / .3, d = Math.min(len * 1.05, 3.6), m = crit ? 9 : l[2] < .9 ? 3 : 5, Y = kit.three ? y : .4; for (let j = 0; j < m; j++) { const a = hash(at * 3 + j) * 6.283, o = ease(s / .3) * (.7 + hash(j + at) * (crit ? 1.9 : 1.1)); glow.put(p.x + fx * d + sx * Math.cos(a) * o + fx * o * .5, Y + Math.sin(a) * o * .8, p.z + fz * d + sz * Math.cos(a) * o + fz * o * .5, (crit ? .6 : .42) * (.5 + k * .5), c, k * sel * .9); } } });
  for (const h of slice(touches, t - .28, t)) { const u = units[h[7]], b = ctx.u[h[7]], s = t - h[0], k = 1 - s / .28, sel = pick === h[1] ? .9 : .35, w = Math.min(2.4, u.reach * .4), p = ctx.p[h[1]]; if (pick !== h[1] && hash(h[0] * 7 + h[1]) > crowd) continue; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1, r = Math.min(u.reach * .5, d), x = b.x + dx / d * r + (hash(h[0] + .3) - .5) * w, z = b.z + dz / d * r + (hash(h[0] + .6) - .5) * w, y = Math.max(1.2, u.tall * .28) + F.lift(h[7], t); for (let j = 0; j < 4; j++) { const a = hash(j + h[0]) * 6.283; glow.put(x + Math.cos(a) * s * 4, y + Math.sin(a) * s * 4, z, .7 * (h[5] ? 1.4 : 1) * (.5 + k * .5), SCHOOL[h[3]] || SCHOOL[1], k * sel); } }
  if (kit.three) { mesh.geometry.setDrawRange(0, n); mesh.visible = n > 0; mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.color.needsUpdate = true; } };

// ---- 2D: the same strokes flat round the raider's disc. rad(i) = how big it is drawn ----
X.flat = (c, t, ctx, pick, proj, rad) => { c.save(); c.lineCap = c.lineJoin = 'round';
  each(t, pick, ([when, i], s, sel, size, list, col) => { const p = ctx.p[i], [x, y] = proj(p.x, 0, p.z), [x1, y1] = proj(p.x + Math.cos(p.f), 0, p.z - Math.sin(p.f)), q0 = rad(i), len = q0 * 1.9 * size ** .7, go = s >= 0 && s < .3 ? (1 - ease(s / .3)) * q0 * .45 : 0; c.save(); c.translate(x, y); c.rotate(Math.atan2(y1 - y, x1 - x)); c.translate(go, 0);
    for (const q of list) { const m = part(q, s); if (!m) continue; c.save(); const path = new Path2D(), edge = new Path2D(), dots = [], N = 14, at = (j) => m.tail + (m.lead - m.tail) * j / N;
      if (q.line || q.x) { // a thrust straight ahead, or one of two cuts that cross
        const L0 = q.line ? q.r0 * len : -.62 * len, L1 = q.line ? q.r * len : .62 * len, w = q.w * len * (q.line ? .8 : .5), a = L0 + (L1 - L0) * m.tail, b = L0 + (L1 - L0) * m.lead, mid = a + (b - a) * .65; if (q.x) { c.translate(len * .8, 0); c.rotate(PI / 2 + q.x); } path.moveTo(a, 0); path.quadraticCurveTo(mid, -w, b, 0); path.quadraticCurveTo(mid, w, a, 0); edge.moveTo(a + (b - a) * .3, 0); edge.lineTo(b, 0); for (let j = 4; j <= N; j += 2) dots.push([a + (b - a) * j / N, 0, 1, 0]); m.from = [a, 0, b, 0]; }
      else { const [A, B] = q.flat ? [-.8 * q.flat, .8 * q.flat] : [q.a, q.b], ang = (j) => A + (B - A) * at(j), r = (q.r + m.out) * len; for (let j = 0; j <= N; j++) { const k = ang(j), v = [Math.cos(k) * r, Math.sin(k) * r]; path[j ? 'lineTo' : 'moveTo'](...v); if (j >= N * .3) edge[edge.on ? 'lineTo' : 'moveTo'](...v), edge.on = 1; } for (let j = N; j >= 0; j--) { const k = ang(j), e = r - q.w * .72 * len * Math.sin(PI * j / N) ** .8; path.lineTo(Math.cos(k) * e, Math.sin(k) * e); } path.closePath(); const way = Math.sign(B - A); for (let j = 3; j <= N; j++) { const k = ang(j); dots.push([Math.cos(k) * r, Math.sin(k) * r, Math.cos(k) * .6 - Math.sin(k) * way, Math.sin(k) * .6 + Math.cos(k) * way]); } const k0 = ang(0), k1 = ang(N); m.from = Math.abs(B - A) > 4 ? null : [Math.cos(k0) * r, Math.sin(k0) * r, Math.cos(k1) * r, Math.sin(k1) * r]; }
      let paint = col; if (m.from) { paint = c.createLinearGradient(...m.from); paint.addColorStop(0, col + '00'); paint.addColorStop(.35, col + '90'); paint.addColorStop(.75, col + 'f0'); paint.addColorStop(1, '#ffffff'); }
      c.globalAlpha = Math.min(1, m.k * sel); if (i === pick) { c.shadowColor = col; c.shadowBlur = q0 * .5; } c.fillStyle = paint; c.fill(path); c.strokeStyle = m.from ? paint : '#ffffff'; c.lineWidth = Math.max(1, q0 * .08); c.stroke(edge); c.shadowBlur = 0;
      dots.forEach(([dx, dy, vx, vy], j) => { const w = hash(when * 5 + j * 1.3), o = Math.max(0, s) * q0 * (1 + w * 4), z = q0 * (.05 + .07 * w); c.globalAlpha = m.k * sel * (.4 + .6 * j / dots.length); c.fillStyle = j % 3 ? col : '#ffffff'; c.beginPath(); c.arc(dx + vx * o, dy + vy * o + (w - .5) * o * .6, z, 0, 7); c.fill(); }); c.restore(); }
    c.restore(); }); c.restore(); };
})(globalThis.REPLAY);
