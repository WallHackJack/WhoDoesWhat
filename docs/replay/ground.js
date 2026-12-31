// What the raid's own area spells leave on the floor: a patch where the spell is, for as long as it runs, each with its own look. Drawn before what the boss does, so that stays on top.
// Spells around the caster lie where the caster stood. For a spell aimed at the ground the log doesn't say where, so its patch lies in the middle of what it hit: a guess. If it hit nothing there is no patch.
(function (R) {
'use strict';
const { cl, ease } = R, F = R.fight, { D, raid, units, hash } = F, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// look, reach in yards, strength; at: where it lies; lasts: seconds, else to its last hit; hit: what the log calls its damage; from: when it begins; every: seconds between ticks
const KINDS = {
  Consecration: { look: 'holy', r: 8, a: 1, lasts: 8, at: 'self', every: 1 },
  'Cloud of Chained Essence': { look: 'venom', r: 6, a: .95, lasts: 20, at: 'self', buff: true, every: 2 }, // Essence of Eranikus
  Hurricane: { look: 'storm', r: 9, a: .9, spin: 1.5, every: 1, long: 10.3 }, Blizzard: { look: 'ice', r: 8, a: .9, every: 1, long: 8.3 }, Volley: { look: 'arrows', r: 8, a: .8, every: 1, long: 6.3 },
  'Rain of Fire': { look: 'fire', r: 8, a: .9, from: 'end', every: 2, long: 8.3 }, Flamestrike: { look: 'fire', r: 6, a: .9, from: 'end', every: 2, long: 8.3 },
  Hellfire: { look: 'fire', r: 8, a: .8, at: 'self', hit: 'Hellfire Effect', every: 1, long: 15.3 }, 'Explosive Trap': { look: 'fire', r: 7, a: .75, from: 'hit', at: 'self', every: 2, long: 22.5 }, 'Magma Totem': { look: 'magma', r: 7, a: .5, from: 'end', at: 'self', every: 2, long: 40.5 },
};
const list = [], hits = {}, idOf = {}; for (const n in KINDS) { idOf[D.spells.indexOf(KINDS[n].hit || n)] = n; } delete idOf[-1];
for (const h of D.hits) { const n = idOf[h[6]]; if (n && raid[h[1]]) (hits[h[1] + n] = hits[h[1] + n] || []).push(h); }
raid.forEach((r, i) => { for (const name in KINDS) {
  const k = KINDS[name], casts = k.buff ? D.auras.filter((a) => a[0] === i && a[1] === name && a[5] === i).map((a) => [a[2], a[2], a[3]]) : D.press.filter((p) => p[0] === i && p[3] === name && p[4] !== 4).map((p) => [p[1], p[2]]); if (!casts.length) continue;
  casts.sort((a, b) => a[0] - b[0]); const own = hits[i + name] || [];
  casts.forEach((c, n) => { const start = k.from === 'end' || k.at === 'self' && k.lasts ? c[1] : c[0], next = casts[n + 1] ? casts[n + 1][k.lasts ? 1 : 0] : 1e9; let from = start, to = Math.min(start + (k.lasts || 0), next), x, z;
    if (k.buff) to = Math.min(c[2], next);
    const mine = k.lasts ? [] : own.filter((h) => h[0] >= start - .05 && h[0] < next && h[0] < start + (k.from === 'hit' ? 60 : k.long)); if (!k.lasts) { if (!mine.length) return; if (k.from === 'hit') from = mine[0][0]; to = Math.min(next, from + k.long, mine[mine.length - 1][0] + .25); }
    if (k.at === 'self') { const p = F.at(r.g, c[1] > c[0] && !k.lasts ? mine[0][0] : c[1]); x = p.x; z = p.z; }
    else { let w = 0; x = z = 0; for (const h of mine) { const u = units[h[7]], p = u && F.at(u.g, h[0]); if (!p) continue; const m = 1 / Math.max(1, u.reach || 1) ** 2; x += p.x * m; z += p.z * m; w += m; } if (!w) return; x /= w; z /= w; } // a big boss says less about the spot than a small one
    if (!(to > from) || !isFinite(x + z)) return; list.push({ k, i, x, z, from, to, seed: hash(from + i), turn: hash(from + i * .37) * TAU }); });
} });
if (!list.length) return; list.sort((a, b) => a.from - b.from); const longest = list.reduce((m, q) => Math.max(m, q.to - q.from), 0);

// ---- the pictures, painted once ----
const arts = {}, wavy = (r, n, s) => { const p = new Path2D(); for (let j = 0; j < 140; j++) { const a = j / 140 * TAU, q = r + Math.sin(a * n + s) * 4 + Math.sin(a * (n * 2 + 3) + s * 2) * 3 + Math.sin(a * 31) * 1.5; p.lineTo(Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; };
const pool = (c, p, mid, rim, line) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 184); g.addColorStop(0, mid); g.addColorStop(.72, mid); g.addColorStop(1, rim); c.fillStyle = g; c.fill(p); c.strokeStyle = '#0a122466'; c.lineWidth = 8; c.stroke(p); c.strokeStyle = line; c.lineWidth = 4.5; c.stroke(p); };
const cracks = (c, seed, out, core) => { const p = new Path2D(); for (let j = 0; j < 9; j++) { let a = j / 9 * TAU + hash(j + seed) * .5, x = Math.cos(a) * 12, y = Math.sin(a) * 12; p.moveTo(x, y); for (let q = 0; q < 6; q++) { a += (hash(j * 7 + q + seed) - .5) * 1.1; x += Math.cos(a) * 27; y += Math.sin(a) * 27; if (Math.hypot(x, y) > 166) break; p.lineTo(x, y); if (q === 2) { p.lineTo(x + Math.cos(a + 1) * 22, y + Math.sin(a + 1) * 22); p.moveTo(x, y); } } } c.strokeStyle = out; c.lineWidth = 12; c.stroke(p); c.strokeStyle = core; c.lineWidth = 4; c.stroke(p); };
const blobs = (c, n, seed, cols, a, s0, s1) => { for (let j = 0; j < n; j++) { const w = hash(j + seed) * TAU, r = Math.sqrt(hash(j + seed + .3)) * 160, s = s0 + hash(j + seed + .6) * s1; c.globalAlpha = a; c.fillStyle = cols[j % cols.length]; c.beginPath(); c.ellipse(Math.cos(w) * r, Math.sin(w) * r, s, s * .6, w, 0, 7); c.fill(); } c.globalAlpha = 1; };
const PAINT = {
  holy(c) { pool(c, wavy(178, 5, 1), '#ffd35c99', '#ffb52acc', '#fff0b8'); cracks(c, 0, '#ff9a1e80', '#fff6d0'); },
  venom(c) { const p = wavy(174, 6, 2); pool(c, p, '#3fae5a99', '#2f8f4ecc', '#b4f59a'); c.save(); c.clip(p); blobs(c, 26, 3, ['#7fe07a', '#2c8a52', '#b8f59a'], .3, 14, 26); c.restore(); },
  storm(c) { c.globalAlpha = .9; pool(c, wavy(176, 4, 0), '#4a8ae08c', '#2f6cc8bf', '#d4e8ffd9'); c.globalAlpha = 1; for (let j = 0; j < 15; j++) { const r = 30 + j * 9.6, a = j * 2.4; c.strokeStyle = j % 3 ? '#e4f2ffb3' : '#8fc0ffcc'; c.lineWidth = 3 + hash(j) * 4; c.beginPath(); c.arc(0, 0, r, a, a + .8 + hash(j + .4) * .9); c.stroke(); } },
  ice(c) { const p = wavy(176, 7, 1); pool(c, p, '#a9dcffa6', '#6fb8f0cc', '#ffffff'); c.save(); c.clip(p); blobs(c, 22, 7, ['#ffffff', '#d5efff'], .4, 8, 18); c.restore(); c.strokeStyle = '#ffffffd9'; c.lineWidth = 4; for (let j = 0; j < 7; j++) { const w = hash(j + 2) * TAU, r = 40 + hash(j + 5) * 100, s = 13 + hash(j) * 10; for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3 + j; c.beginPath(); c.moveTo(Math.cos(w) * r - Math.cos(a) * s, Math.sin(w) * r - Math.sin(a) * s); c.lineTo(Math.cos(w) * r + Math.cos(a) * s, Math.sin(w) * r + Math.sin(a) * s); c.stroke(); } } },
  arrows(c) { pool(c, wavy(174, 5, 3), '#a06ad04d', '#a06ad080', '#e2bcffd9'); for (let j = 0; j < 26; j++) { const w = hash(j + 1) * TAU, r = Math.sqrt(hash(j + 1.3)) * 155, x = Math.cos(w) * r, y = Math.sin(w) * r, a = -.9 + (hash(j) - .5) * .5, ex = x + Math.cos(a) * 24, ey = y + Math.sin(a) * 24; for (const [col, lw] of [['#1a1020', 8], ['#c99a5e', 4]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); } c.strokeStyle = '#f0dcff'; c.lineWidth = 7; c.beginPath(); c.moveTo(ex - Math.cos(a) * 8, ey - Math.sin(a) * 8); c.lineTo(ex, ey); c.stroke(); } },
  fire(c) { const p = wavy(176, 6, 4); pool(c, p, '#3a140aa6', '#ff6a1fbf', '#ffc060'); c.save(); c.clip(p); blobs(c, 30, 11, ['#ff7a24', '#ffb03a', '#c43a12'], .32, 10, 24); c.restore(); cracks(c, 5, '#ff5a1480', '#ffd27a'); },
  magma(c) { pool(c, wavy(174, 6, 4), '#ff6a1f40', '#ff6a1f99', '#ffa04a'); cracks(c, 9, '#ff4a1059', '#ffb45ab3'); },
};
const art = (n) => { if (arts[n]) return arts[n]; const k = document.createElement('canvas'); k.width = k.height = 384; const c = k.getContext('2d'); c.translate(192, 192); c.lineCap = c.lineJoin = 'round'; PAINT[n](c); return arts[n] = k; };

// ---- what moves over it: [how many, draw one]. u runs 0 to 1 over each one's life, then it comes down or up somewhere else ----
const RATE = { holy: [6, .55], venom: [12, .3], storm: [16, .5], ice: [16, 1.1], arrows: [0, 1], fire: [9, .8], magma: [4, .5] };
const over = (q, s, a, kit) => { const n = q.k.look, rain = q.k.look === 'fire' && q.k === KINDS['Rain of Fire'], [many, rate] = RATE[n], r = q.k.r; for (let j = 0; j < many; j++) {
  const w = s * rate + hash(q.seed * 9 + j), turn = Math.floor(w), u = w - turn, d = r * .92 * Math.sqrt(hash(q.seed + j * 3 + turn)), b = hash(q.seed * 2 + j * 5 + turn) * TAU, x = q.x + Math.cos(b) * d, z = q.z + Math.sin(b) * d, up = Math.sin(u * Math.PI);
  if (n === 'holy') kit.glow.put(x, .3 + u * 2.4, z, .55, '#ffe08a', a * .7 * up);
  else if (n === 'venom') kit.dust.put(x + Math.sin(s + j) * .4, .5 + u * 1.6, z, 2.4 + u * 1.6, j % 3 ? '#5fc46a' : '#a8ef8c', a * .3 * up);
  else if (n === 'storm') { const c = b + s * 2.6; kit.dust.put(q.x + Math.cos(c) * d, .5 + hash(j) * 3, q.z - Math.sin(c) * d, .5 + hash(j + .5) * .5, '#dcecff', a * .7 * up); }
  else if (n === 'ice') { const y = 9 * (1 - u / .8); if (y > 0) for (let m = 0; m < 3; m++) kit.glow.put(x, y + m * .5, z, .8 - m * .18, m ? '#9fd4ff' : '#ffffff', a * .8 * cl(u * 6)); else kit.glow.put(x, .3, z, 1.6, '#cfeaff', a * .6 * (1 - (u - .8) / .2)); }
  else if (rain && j < 7) { const y = 11 * (1 - u / .8); if (y > 0) for (let m = 0; m < 4; m++) kit.glow.put(x + m * .12, y + m * .6, z, 1.3 - m * .22, m ? '#ff7a24' : '#ffe0a0', a * .85 * cl(u * 6)); else kit.glow.put(x, .4, z, 2.6, '#ff8a2a', a * .7 * (1 - (u - .8) / .2)); }
  else kit.glow.put(x, .3 + u * 2.2, z, .9 * (1 - u * .5), j % 2 ? '#ff7a24' : '#ffc04a', a * .6 * up); } };

let scene = null, sheets = [], maps = {}; const sheet = (T, n, look) => { while (sheets.length <= n) { const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1 })); m.renderOrder = 1; scene.add(m); sheets.push(m); } const m = sheets[n]; if (!maps[look]) { maps[look] = new T.CanvasTexture(art(look)); maps[look].colorSpace = T.SRGBColorSpace; maps[look].anisotropy = 4; } if (m.material.map !== maps[look]) { const first = !m.material.map; m.material.map = maps[look]; if (first) m.material.needsUpdate = true; } return m; };
R.patches = (t, pick, kit) => {
  if (kit.three && scene !== kit.three) { scene = kit.three; sheets = []; maps = {}; }
  const now = []; for (const q of list) { if (q.from > t) break; if (t < q.to + .35 && q.from > t - longest - 1) now.push(q); }
  // Two of a kind in the same spot would only turn to mud: the first is drawn, and the next shows as that one fades. The picked raider's own comes first.
  const life = (q) => ease(cl((t - q.from) / .3)) * (1 - cl((t - q.to + .25) / .6)), seen = []; now.sort((a, b) => (b.i === pick) - (a.i === pick) || a.from - b.from);
  for (const q of now) { q.show = life(q); for (const o of seen) if (o.k.look === q.k.look && Math.hypot(o.x - q.x, o.z - q.z) < 6) q.show = Math.min(q.show, 1 - o.show); if (q.show > .01) seen.push(q); }
  const calm = 1 / Math.sqrt(Math.max(1, seen.length / 4)); let n = 0; // many at once: each a little fainter
  for (const q of seen) { const { k } = q, s = t - q.from, grow = ease(cl(s / .3)), tick = still ? 0 : 1 - ease(cl((s % k.every) / .6)), a = k.a * (pick === q.i ? 1 : .85 * calm) * q.show * (.86 + .14 * tick), r = k.r * (.6 + .4 * grow), turn = q.turn + (still ? 0 : (k.spin || 0) * s);
    if (kit.three) { const m = sheet(kit.T, n, k.look); m.visible = true; m.position.set(q.x, .025 + n * .002, q.z); m.rotation.y = turn; m.scale.set(r, 1, r); m.material.opacity = a; n++; }
    else { const c = kit.flat, [x, y] = kit.proj(q.x, 0, q.z), [x1, y1] = kit.proj(q.x + r, 0, q.z), w = Math.hypot(x1 - x, y1 - y) * 192 / 178; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-turn); c.drawImage(art(k.look), -w, -w, w * 2, w * 2); c.restore(); }
    if (!still) over(q, s, a, kit); }
  if (kit.three) for (; n < sheets.length; n++) sheets[n].visible = false;
};
R.patches.list = list; // for checks
})(globalThis.REPLAY);
