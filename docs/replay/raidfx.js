// What the raid does, the same in every fight: spells, swings, heals and shields. Both views draw these their own way.
(function (R) {
'use strict';
const { cl, ease, lerp } = R, F = R.fight, { D, S, raid, units, slice, hash } = F, PI = Math.PI;
const SCHOOL = { 1: '#fff2d8', 2: '#ffd95e', 4: '#ff7a2a', 8: '#7be04a', 16: '#6fd0ff', 32: '#a04dff', 64: '#e08bff' };
const CHANNEL = new Set(['Mind Flay', 'Drain Life', 'Drain Soul', 'Drain Mana'].map(S).filter((i) => i >= 0)), SKY = new Set(['Moonfire', 'Starfall', 'Hurricane', 'Blizzard'].map(S).filter((i) => i >= 0)), HOLYFLOOR = S('Consecration'), CLAP = S('Thunder Clap');
// In a big raid only some of the hits are drawn, or nobody could see the boss.
const busy = raid.length > 12 ? raid.length > 24 ? .3 : .5 : 1, skip = (h) => busy < 1 && hash(h[0] * 7 + h[1]) > busy * (h[5] ? 1.6 : 1);
// ---- when spells leave ----
// Worked out once per fight from the presses in the log: for every raider the casts [begun, sent, held until], the blows, all deeds and the hard hits taken; for every hit and heal how long its spell is in the air.
// A spell that hurts at once in the log (no flight there) gets a quick one, so it still leaves when the cast bar runs out. What nobody pressed (Ignite, trinkets, ticks of Renew) doesn't fly.
const after = (l, t, k) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if ((k === undefined ? l[m] : l[m][1]) <= t) a = m + 1; else b = m; } return a; }; // how many of l were at or before t
const HELD = new Set(['Mind Flay', 'Drain Life', 'Drain Soul', 'Drain Mana', 'Arcane Missiles', 'Blizzard', 'Hurricane', 'Rain of Fire', 'Hellfire', 'Penance', 'Tranquility', 'Volley', 'Mind Sear', 'Evocation']), BEAM = /^(Mind Flay|Drain )/;
let known = null;
const deeds = () => { const F = R.fight, D = F.D; if (known && known.F === F) return known; const air = new Map(), per = F.raid.map(() => ({ casts: [], blows: [], hits: [], hurt: [], press: new Map(), all: [], did: new Set() })); known = { F, air, per };
  for (const p of D.press) { const m = per[p[0]]; if (!m) continue; const q = { s: p[1], e: p[2], name: p[3], cut: p[4] === 4, to: p[6], air: null, first: 1e9, held: HELD.has(p[3]) && p[2] - p[1] > .5 }; m.all.push(q); if (!m.press.has(q.name)) m.press.set(q.name, []); m.press.get(q.name).push(q); }
  const from = (m, name, t, most, to) => { const l = m.press.get(name) || []; for (let n = l.length - 1; n >= 0; n--) { const q = l[n]; if (to !== undefined && q.to !== undefined && q.to !== null && q.to >= 0 && q.to !== to) continue; if (q.held ? t >= q.s && t <= q.e + 1 : !q.cut && q.e <= t + .06 && t - q.e < most) return q; } return null; }, beside = (m, t) => m.all.find((q) => !q.cut && !q.held && Math.abs(q.e - t) < .12);
  for (const h of D.hits) { const m = per[h[1]]; if (!m || h[4] > 3) continue; const name = D.spells[h[6]], blow = R.slashes && R.slashes.takes(h), tick = h[4] & 2; m.did.add(name); if (!tick) m.hits.push(h[0]); if (blow) { m.blows.push(h[0]); const q = from(m, name, h[0], .5); if (q) q.blow = true; continue; }
    const q = from(m, name, h[0], 1.7) || (tick ? null : beside(m, h[0])); if (!q || tick && !q.held) { if (!tick) air.set(h, 0); continue; } const a = F.at(F.raid[h[1]].g, h[0]), b = F.at(F.units[h[7]].g, h[0]), d = Math.hypot(a.x - b.x, a.z - b.z);
    const fly = q.held ? Math.max(.2, Math.min(Math.max(.3, Math.min(.95, d / 32)), h[0] - q.s - .1)) : h[0] - q.e > .25 ? h[0] - q.e : d > 10 ? .16 : .1; air.set(h, fly); if (h[0] < q.first) { q.first = h[0]; q.air = fly; } }
  for (const h of D.heals) { const m = per[h[1]]; if (!m) continue; const name = D.spells[h[4]] || h[4], q = from(m, name, h[0], .3, h[2]) || from(m, name, h[0], .06); m.did.add(name); air.set(h, q ? .24 : 0); if (q && h[0] < q.first) { q.first = h[0]; q.air = .24; } }
  for (const h of D.hurt) if (per[h[1]] && h[2] > F.raid[h[1]].max * .12) per[h[1]].hurt.push(h[0]);
  for (const m of per) { const l = []; for (const q of m.all) { if (q.blow || q.cut && !q.held) continue; const slow = q.e - q.s > .3; if (q.held) { const r = BEAM.test(q.name) && q.first < 1e9 ? Math.max(q.s + .1, q.first - .7) : q.s + .15; if (q.e > r) l.push([q.s - .2, r, q.e]); continue; } if (q.air === null && !slow && !m.did.has(q.name) && !(q.to >= 0)) continue; const r = q.air === null ? q.e : q.first - q.air; l.push([Math.min(slow ? q.s : 1e9, r - .42), r, r]); }
    l.sort((a, b) => a[1] - b[1]); for (const c of l) { const p = m.casts[m.casts.length - 1]; if (p && c[1] - p[2] < .2) p[2] = Math.max(p[2], c[2]); else m.casts.push(c); } }
  return known; };
R.deeds = (i) => deeds().per[i];
R.airtime = (h) => deeds().air.get(h); // seconds in the air before it lands; 0: nothing flies
// where a spell leaves: the tip of the staff if there is one, else the chest
const airOf = (h, old) => { const a = R.airtime && R.airtime(h); return a === undefined ? old : a; }, leaves = (i, p, x, z) => { const m = R.muzzle && R.muzzle(i); if (!m) return [p.x, 3.2, p.z]; const d = Math.hypot(x - p.x, z - p.z) || 1, k = Math.min(m[0], d * .5) / d; return [p.x + (x - p.x) * k, m[1], p.z + (z - p.z) * k]; };
R.raidFx = function (t, ctx, pick, { marks, glow, ...more }) {
  const ps = ctx.p;
  // the raid's own spells
  const crowd = slice(D.hits, t - .3, t + .1).length, soft = pick < 0 ? Math.min(1, 7 / Math.max(1, crowd)) : 1; // many hits at once would add up to a white blob
  for (const h of slice(D.hits, t - .45, t + 1.75)) {
    const r = raid[h[1]], p = ps[h[1]], c = SCHOOL[h[3]], u = units[h[7]], b = ctx.u[h[7]], hx = b.x + Math.cos(b.f) * u.reach * .28, hz = b.z - Math.sin(b.f) * u.reach * .28, d = Math.hypot(p.x - b.x, p.z - b.z), s = t - h[0], sel = pick < 0 ? .35 + .65 * soft : pick === h[1] ? 1 : Math.min(.35, 3 / Math.max(1, crowd)), big = h[5] ? 1.5 : 1, wide = Math.min(2.4, u.reach * .4), ty = Math.max(1.2, u.tall * (.29 + hash(h[0]) * .2)) + F.lift(h[7], t), sx = hx + (hash(h[0] + .3) - .5) * wide, sz = hz + (hash(h[0] + .6) - .5) * wide;
    if (R.hunter && R.hunter.takes(h)) continue;
    if (R.slashes && R.slashes.takes(h)) continue;
    if (u.hide || h[4] > 3 || h[1] !== pick && skip(h)) continue;
    if (h[6] === HOLYFLOOR) { if (s > -.4 && s < .45) marks.put(p.x, p.z, 8, 3, '#ffc93c', .22 * sel * (1 - Math.abs(s) * 2)); continue; }
    if (h[6] === CLAP && s > 0 && s < .5) marks.put(p.x, p.z, 8, 4, '#9fd4ff', 1 - s * 2, ease(s * 2.4));
    if (CHANNEL.has(h[6]) && s > -.7 && s < .3) { const a = leaves(h[1], p, sx, sz); for (let i = 0; i < 26; i++) { const u = (i / 26 + t * 1.6) % 1, w = Math.sin(u * 14 + t * 9) * .3; glow.put(lerp(a[0], sx, u) + w, lerp(a[1], ty, u) + w, lerp(a[2], sz, u), .75, c, .5 * sel); } continue; }
    const air = airOf(h, d > 10 ? cl(d / 32, .3, .95) : .1); if (h[4] & 2 || !air) { if (s >= 0 && s < .4) glow.put(sx, ty + s * 2, sz, .9, c, .55 * sel * (1 - s / .4)); continue; }
    if (SKY.has(h[6])) { if (s > -.18 && s < .4) for (let i = 0; i < 18; i++) glow.put(sx, ty + i * 1.1, sz, 1.4 * big, '#bcd2ff', .55 * sel * (1 - cl(s / .4)) * cl((s + .18) * 9)); continue; }
    if (d > 10) { const D2 = air, u = (s + D2) / D2, a = leaves(h[1], p, sx, sz); if (u > 0 && u < 1) for (let i = 0; i < 11; i++) { const w = u - i * .022; if (w > 0) glow.put(lerp(a[0], sx, w), lerp(a[1], ty, w) + Math.sin(w * PI) * 1.6 * Math.min(1, D2 / .4), lerp(a[2], sz, w), (1.7 - i * .12) * big, i ? c : '#ffffff', (1 - i * .08) * sel); } if (s >= 0 && s < .35) { glow.put(sx, ty, sz, (4.4 - s * 7) * big, c, (1 - s / .35) * sel); for (let i = 0; i < 9; i++) { const a = hash(i + h[0]) * 6.283; glow.put(sx + Math.cos(a) * s * 8, ty + Math.sin(a) * s * 8, sz + Math.sin(a * 3) * s * 5, .55, c, (1 - s / .35) * sel); } } }
    else if (s > -.1 && s < .24) { const a0 = Math.atan2(b.z - p.z, b.x - p.x), dir = hash(h[0]) > .5 ? 1 : -1; for (let i = 0; i < 15; i++) { const w = i / 14, lead = cl((s + .1) / .17); if (w > lead) continue; const a = a0 + dir * (w - .5) * 2; glow.put(p.x + Math.cos(a) * 3.1, 1.9 + dir * (w - .5) * 2.4, p.z + Math.sin(a) * 3.1, (.45 + .75 * Math.sin(w * PI)) * big, h[5] ? '#ffd04a' : h[3] === 1 ? r.color : c, .85 * sel * (1 - cl(s / .24))); } }
  }
  if (R.hunter) R.hunter.arrows(t, ctx, pick, { marks, glow, ...more });
  if (R.slashes) R.slashes.run(t, ctx, pick, { marks, glow, ...more });
  for (const h of slice(D.heals, t - .8, t + .7)) { if (h[3] < 90) continue; const p = ps[h[2]], o = ps[h[1]], s = t - h[0], sel = pick < 0 || pick === h[1] || pick === h[2] ? 1 : .35;
    const air = airOf(h, .55), a = h[1] !== h[2] && s < 0 && s > -air && leaves(h[1], o, p.x, p.z); if (a) for (let i = 0; i < 7; i++) { const u = (s + air) / air - i * .03; if (u > 0) glow.put(lerp(a[0], p.x, u), lerp(a[1], 3, u) + Math.sin(u * PI) * 2.4, lerp(a[2], p.z, u), 1.1 - i * .1, '#c8ff9a', .7 * sel); }
    if (s >= 0 && s < .8) for (let i = 0; i < 9; i++) { const a = hash(i + h[0]) * 6.283; glow.put(p.x + Math.cos(a) * 1.1, .4 + s * 4 + hash(i) * 1.4, p.z + Math.sin(a) * 1.1, .55, '#d6ff8a', .8 * sel * (1 - s / .8)); } }
  // a puff of light when somebody changes shape
  raid.forEach((r, i) => { const q = F.shape(i, t), back = q ? null : F.shape(i, t - .6), s = q ? t - q[2] : back ? t - back[3] : 9; if (s < 0 || s > .6 || t < 1) return; const p = ps[i]; for (let j = 0; j < 18; j++) { const a = j / 18 * 6.283, k = ease(s / .6); glow.put(p.x + Math.cos(a) * (1 + k * 2.6), .8 + hash(j) * 3 * (1 - k * .4), p.z + Math.sin(a) * (1 + k * 2.6), 1.5 * (1 - k * .5), r.color, .8 * (1 - k)); } });
  // Power Word: Shield
  for (const a of D.auras) if (a[1] === 'Power Word: Shield' && a[0] >= 0 && a[2] <= t && a[3] > t) { const p = ps[a[0]]; for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283 + t; glow.put(p.x + Math.cos(q) * 1.7, 2 + Math.sin(q * 2 + t * 2) * .9, p.z + Math.sin(q) * 1.7, .5, '#ffe9a6', .4); } }
};

// ---- what stays on the ground ----
// Everybody who is hurt leaves a splatter, bright and flat like in a cartoon, and it stays to the end of the fight. The whole list is worked out once, by time, so any moment shows what had fallen by then.
// Things that don't bleed leave what fits them: sap, water, slime, light, grit. A fight can say so itself: F.blood = (unit) => color, or null for nothing.
const RED = '#c4141c', DRY = /Totem|Effigy|Cannon|Gallows|Trap|^Wind$|Tomb|Cocoon|Egg/, KINDS = [[/Amethrax/, '#8f5bd0', 1], [/Basaltus|Rumbler|Elemental|Golem/, '#7d746a', 1], [/Infernal|Umbrinoth/, '#6fc52a'], [/^Ancient|Treant|Bramble|Nythus|Sapling|Fung/, '#5c9a2c'], [/Well of Sorrow|Tear|Waters|Gharalis/, '#2a86b4'], [/Khalith|Arrax|Broodweaver|Gloomlurker|Foglurker/, '#7fae2e'], [/Soul|Spirit|Avatar|Image|wraith|Void|Horror|Haunted|^Kathris/, '#7d68cf']];
const kindOf = (u) => { if (F.blood) { const q = F.blood(u); if (q !== undefined) return q && [0, q, 0]; } return DRY.test(u.name) ? null : KINDS.find((k) => k[0].test(u.name)) || [0, RED, 0]; };
let stains = null; F.stains = () => { if (stains) return stains; const all = [], { at, LEN } = F, full = new Map();
  const put = (t, x, z, r, col, grit, most) => { if (t > LEN + 3 || !(r > 0)) return; if (most) { const k = Math.round(x / 1.7) + ',' + Math.round(z / 1.7), n = full.get(k) || 0; if (n >= most) return; full.set(k, n + 1); } const h = hash(all.length * 1.37 + t); all.push({ t, x, z, r, col, turn: h * 6.283, shape: grit ? 5 : Math.floor(hash(h * 91 + t) * 5) }); };
  for (const u of units) { const kind = u.hide ? null : kindOf(u); if (!kind) continue; const l = D.hits.filter((h) => h[7] === u.i && (h[4] & 3) !== 2 && h[2] > 0), sum = l.reduce((a, h) => a + h[2], 0), each = sum / Math.min(u.main ? 170 : 5, Math.max(1, l.length / 3)); let got = 0;
    for (const h of l) { got += h[2]; if (got < each) continue; got = 0; // between the two: at the edge of the body on the side the blow came from, or just before the attacker who stands closer in, and a little to any side of that
      const p = at(u.g, h[0]), q = at(raid[h[1]].g, h[0]), far = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = Math.max(far * .5, Math.min(u.reach * .85, far - 2)) / far, a = hash(h[0] * 3.1 + u.i) * 6.283, off = (.3 + Math.min(3, .9 + u.reach * .16)) * hash(h[0] * 5.7 + h[1]);
      put(h[0] + .12, p.x + (q.x - p.x) * d + Math.cos(a) * off, p.z + (q.z - p.z) * d + Math.sin(a) * off, (h[5] ? 1.25 : .75) + hash(h[0]) * .6, kind[1], kind[2], 5); }
    if (u.dies < 1e8) { const p = at(u.g, u.dies), big = Math.min(8, Math.max(1.6, u.reach * 1.15)); put(u.dies + .25, p.x, p.z, big, kind[1], kind[2]); for (let j = 0; j < 4; j++) { const a = hash(u.i + j * .7 + u.dies) * 6.283; put(u.dies + .3, p.x + Math.cos(a) * big * 1.15, p.z + Math.sin(a) * big * 1.15, big * (.18 + hash(j + u.i) * .2), kind[1], kind[2]); } } }
  for (const h of D.hurt) { const part = h[2] / raid[h[1]].max; if (part < .12) continue; const p = at(raid[h[1]].g, h[0]), a = hash(h[0] * 7.3 + h[1]) * 6.283, d = .6 + hash(h[0] + h[1]) * 1.6; put(h[0] + .12, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, Math.min(1.5, .5 + part * 1.6), RED, 0, 2); }
  raid.forEach((q, i) => q.dead.forEach((d) => { const p = at(q.g, d[0]); put(d[0] + .01, p.x, p.z, 5.6, RED); for (let j = 0; j < 7; j++) { const a = j * .9 + hash(i + j) * .8, m = 4.9 + hash(i * 3 + j) * 3.2; put(d[0] + .04 + j * .02, p.x + Math.cos(a) * m, p.z + Math.sin(a) * m, .55 + hash(j + i * 1.7) * 1, RED); } }));
  return stains = all.sort((a, b) => a.t - b.t); };
// six splatters in grey, to be tinted: a fat blob with runners and loose drops, dark rim, one light patch; the last is grit
let shapes = null; F.splats = () => shapes || (shapes = [0, 1, 2, 3, 4, 5].map((n) => { const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = k.height = 256; c.translate(128, 128); const h = (i) => hash(n * 37.3 + i * 1.91), p = new Path2D();
  if (n === 5) for (let i = 0; i < 26; i++) { const a = h(i) * 6.283, d = Math.sqrt(h(i + 40)) * 96, q = 5 + h(i + 80) * 15 * (1.2 - d / 110), x = Math.cos(a) * d, y = Math.sin(a) * d; for (let j = 0; j <= 5; j++) p[j ? 'lineTo' : 'moveTo'](x + Math.cos(a + j * 1.257) * q * (.8 + h(i + j) * .4), y + Math.sin(a + j * 1.257) * q * (.8 + h(i + j) * .4)); p.closePath(); }
  else { const m = [9, 7, 11, 6, 8][n], pt = []; for (let i = 0; i < m * 2; i++) { const a = i / m * Math.PI, d = i % 2 ? 50 + h(i) * 12 : 58 + h(i) ** 2 * 58; pt.push([Math.cos(a) * d, Math.sin(a) * d, a, d]); } const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...mid(pt[m * 2 - 1], pt[0])); pt.forEach((q, i) => p.quadraticCurveTo(q[0], q[1], ...mid(q, pt[(i + 1) % (m * 2)]))); p.closePath();
    for (let i = 0; i < m * 2; i += 2) { const [, , a, d] = pt[i], tip = d * .74, e = Math.min(108, d + 4 + h(i + 60) * 14), q = 3 + h(i + 20) * 9; if (h(i + 7) < .5) continue; if (d > 84) { p.moveTo(Math.cos(a) * tip + q, Math.sin(a) * tip); p.arc(Math.cos(a) * tip, Math.sin(a) * tip, q * 1.2, 0, 7); } p.moveTo(Math.cos(a) * e + q, Math.sin(a) * e); p.arc(Math.cos(a) * e, Math.sin(a) * e, q, 0, 7); } }
  c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#5a5a5a'; c.stroke(p); c.fillStyle = '#c4c4c4'; c.fill(p); c.save(); c.clip(p); c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.arc(-2, -2, 38, 3.5, 4.5); c.stroke(); c.beginPath(); c.arc(-2, -2, 38, 4.8, 4.95); c.stroke(); c.restore(); return k; }));
const tinted = new Map(); F.splat = (n, col) => { const id = n + col; let k = tinted.get(id); if (!k) { const g = F.splats()[n]; k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'); c.drawImage(g, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'destination-in'; c.drawImage(g, 0, 0); tinted.set(id, k); } return k; };
// how many had fallen by t, and how far one has spread: quick, a little too far, then back
F.fallen = (t) => { const l = F.stains(); let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m].t <= t) lo = m + 1; else hi = m; } return lo; };
F.spread = (s) => s >= .3 ? 1 : ease(s / .16) * (1 + .22 * Math.sin(cl((s - .1) / .2) * PI));
// where somebody's bones lie at t, and for how long: from when the body is gone until they are back on their feet
F.bones = (i, t) => { const d = raid[i].dead.find((d) => t >= d[0] + 2.4 && t < d[1]); return d ? { s: t - d[0] - 2.4, at: d[0] } : null; };
})(globalThis.REPLAY);
