// How a warrior's blows look: cuts on the enemy, every Execute a heavy one that grows with its damage (the same measure
// as in the replays, ../replay/slashes.js: 400 is the least, 3,200 the most), the ring of a Whirlwind, and what
// Recklessness and Death Wish do to the edges of the screen. With `claws` (a cat) only its two-point blows show: both paws, crossed. One flat picture over the fight, under the bars.
(function (G) {
'use strict';
const R = REPLAY, { cl, ease } = R, TAU = Math.PI * 2, hard = (n) => cl((n - 400) / 2800);
// [color, size, how it goes: from and to in turns of the arm]
const CUTS = { Bloodthirst: ['#ff3b4a', 1.15], 'Heroic Strike': ['#ffb04a', 1.1], Cleave: ['#ffb04a', 1.25], Overpower: ['#ffe27a', 1.05], 'Spearing Strike': ['#ffd9a0', 1.05], Retaliation: ['#ffb27a', .9], Hamstring: ['#e9edf5', .7], 'Holy Strike': ['#ffd76a', 1.2], 'Seal of Command': ['#ffb04a', 1], 'Judgement of Command': ['#fff0b8', 1.1], Pummel: ['#e9edf5', .7], 'Windfury Totem': ['#bfe9ff', .9], 'Windfury Weapon': ['#8fdcff', 1.2], Stormstrike: ['#9fc0ff', 1.2], Melee: ['#e9edf5', .55] };

G.blows = (g, view, claws = false) => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), { hash } = g.F; cv.id = 'blows'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; const over = document.getElementById('over'); over.parentNode.insertBefore(cv, over);
  let cuts = [], big = [], rakes = [], spin = -9, rush = -9, W = 0, H = 0, n = 0, drew = false;
  g.hears.push((kind, o) => {
    if (kind === 'reset' || kind === 'again') { cuts = []; big = []; rakes = []; spin = rush = -9; return; }
    if (claws) { if (kind === 'twin') { rakes.push({ at: g.now, u: o.u, k: o.name === 'Ravage' ? 1.3 : o.name === 'Shred' ? 1.1 : .95, seed: ++n }); if (rakes.length > 4) rakes.shift(); if (!still.matches) g.shake = { at: g.now, k: .3 }; } return; }
    if (kind === 'pressed') { if (o.name === 'Whirlwind') spin = g.now; if (o.name === 'Charge' || o.name === 'Intercept') rush = g.now; return; }
    if (kind !== 'hit' || o.tick) return;
    if (o.name === 'Execute') { const k = hard(o.n); big.push({ at: g.now, u: o.u, k, seed: ++n }); g.shake = { at: g.now, k: still.matches ? 0 : .15 + 1.05 * k * k }; if (big.length > 6) big.shift(); }
    else if (CUTS[o.name]) { cuts.push({ at: g.now, u: o.u, q: CUTS[o.name], big: o.big, seed: ++n }); if (cuts.length > 24) cuts.shift(); if (o.big && o.name === 'Bloodthirst' && !still.matches) g.shake = { at: g.now, k: .14 }; }
  });
  // Where an enemy's middle is on the screen, and how many pixels a yard is there.
  const spot = (u) => { const q = G.ctx && G.ctx.u[u]; if (!q) return null; const tall = view.tall(g.F.units[u]), a = view.proj(q.x, tall * .55, q.z), b = view.proj(q.x, tall * .55 + 1, q.z); return a[2] ? { x: a[0], y: a[1], px: Math.min(90, Math.abs(a[1] - b[1])) } : null; };
  // A blade's path: thin at both ends, white in the middle of the cut
  const blade = (x, y, ang, len, w, from, to, col, a) => { if (to <= from) return; const at = (k, side) => { const s = (k - .5) * len, bow = (1 - (2 * k - 1) ** 2), off = bow * len * .12 + side * w * Math.sin(Math.PI * cl((k - from) / (to - from))); return [x + Math.cos(ang) * s - Math.sin(ang) * off, y + Math.sin(ang) * s + Math.cos(ang) * off]; };
    for (const [m, ink, z] of [[1, col, a * .55], [.45, '#fff', a]]) { c.globalAlpha = z; c.fillStyle = ink; c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(...at(from + (to - from) * i / 12, m)); for (let i = 12; i >= 0; i--) c.lineTo(...at(from + (to - from) * i / 12, -m)); c.fill(); } };
  function edges(t) {
    const on = (b) => { const q = g.P.buffs[b]; return q ? cl((t - q.from) * 6) * cl((q.to - t) * 3) : 0; }, wild = on('Recklessness'), wish = on('Death Wish'); if (!wild && !wish || g.over) return false;
    const k = Math.floor(g.now * 22), fit = still.matches ? 0 : .3 + .7 * hash(k * 3 + 1) ** 2, a = Math.max(wild * (.5 + .4 * fit), wish * (.3 + (still.matches ? 0 : .08 * Math.sin(g.now * 5)))), dx = wild * fit * (hash(k) - .5) * 60, dy = wild * fit * (hash(k + 7) - .5) * 40, r = Math.hypot(W, H) / 2, q = c.createRadialGradient(W / 2 + dx, H / 2 + dy, r * (wild ? .6 : .7), W / 2 + dx, H / 2 + dy, r); q.addColorStop(0, '#a0000000'); q.addColorStop(1, wild ? '#d01018' : '#7a0a10'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(0, 0, W, H);
    if (wild && !still.matches) { c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const s = hash(k * 5 + i), side = i % 2 ? 1 : 0, y = hash(k * 9 + i * 3) * H, L = 40 + 160 * s, x = side ? W : 0; c.globalAlpha = wild * .35 * s; c.strokeStyle = i % 3 ? '#ff3b2a' : '#ff9a6a'; c.lineWidth = 1 + 3 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (side ? -L : L), y + (hash(i + k) - .5) * 60); c.stroke(); } }
    return true;
  }
  function draw() {
    if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; } if (drew) c.clearRect(0, 0, W, H); drew = false; const now = g.now, soft = still.matches; cuts = cuts.filter((q) => now - q.at < .3); big = big.filter((q) => now - q.at < 1); c.globalCompositeOperation = 'source-over'; if (edges(g.t)) drew = true;
    c.globalCompositeOperation = 'lighter';
    for (const q of cuts) { const s = now - q.at, p = spot(q.u); if (!p || G.sight(G.ctx.u[q.u].x, G.ctx.u[q.u].z) < .1) continue; drew = true; const m = hash(q.seed * 1.7) < .5 ? 1 : -1, ang = (q.big ? 1.1 : .5 + .6 * hash(q.seed)) * m, L = p.px * 5 * q.q[1] * (q.big ? 1.3 : 1), lead = ease(cl(s / .07)), tail = ease(cl((s - .06) / .22)); blade(p.x + (hash(q.seed * 5) - .5) * p.px * 2, p.y + (hash(q.seed * 7) - .5) * p.px * 1.5, ang, L, L * .055, tail, lead, q.big ? '#ffd04a' : q.q[0], (1 - tail) * .9); }
    rakes = rakes.filter((q) => now - q.at < .6);
    for (const q of rakes) { const s = now - q.at, p = spot(q.u); if (!p) continue; drew = true; p.y = cl(p.y, H * .28, H * .5); /* a tall boss's middle is off the top of the screen */ const L = p.px * 7.5 * q.k, m = hash(q.seed) < .5 ? 1 : -1, burst = cl(1 - s / .2);
      if (burst > 0) { const r = p.px * 6 * q.k, f = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#ffb04a'); f.addColorStop(1, '#ff300000'); c.globalAlpha = burst * (soft ? .3 : .75); c.fillStyle = f; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
      for (const [side, late] of [[m, 0], [-m, .08]]) for (let i = -1; i < 2; i++) { const e = s - late - (i + 1) * .012; if (e < 0) continue; const ang = side * .95, off = i * L * .13; blade(p.x - Math.sin(ang) * off, p.y + Math.cos(ang) * off, ang, L * (i ? .85 : 1), L * .022, ease(cl((e - .2) / .28)), ease(cl(e / .07)), side === m ? '#ff4a2a' : '#ffb02a', 1); }
      if (!soft) for (let i = 0; i < 26; i++) { const a = hash(q.seed * 3 + i) * TAU, v = p.px * (9 + 16 * hash(q.seed + i * 7)) * q.k, e = cl(s / .5), d = v * s * (1 - e * .4), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d + 300 * s * s, z = p.px * .5 * (1 - e); c.globalAlpha = 1 - e; c.strokeStyle = i % 3 ? '#ffb04a' : '#fff'; c.lineWidth = 2.5 * (1 - e) + .5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(a) * z, y - Math.sin(a) * z); c.stroke(); } }
    for (const q of big) { const s = now - q.at, life = .34 + .5 * q.k, p = spot(q.u); if (!p || s > life + .15) continue; drew = true; const k = q.k, m = hash(q.seed) < .5 ? 1 : -1, L = p.px * (8 + 7 * k), gash = [[m * 1.05, 1, 0], ...(k > .2 ? [[-m * .85, .85 + .2 * k, .05]] : []), ...(k > .6 ? [[m * .08, 1.25, .1]] : [])];
      const burst = cl(1 - s / .16); if (burst > 0) { const r = p.px * (3 + 5 * k), f = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); f.addColorStop(0, '#fff'); f.addColorStop(.3, '#ff5a3a'); f.addColorStop(1, '#ff200000'); c.globalAlpha = burst * (soft ? .35 : .5 + .4 * k); c.fillStyle = f; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
      for (const [ang, len, late] of gash) { const e = s - late; if (e < 0) continue; blade(p.x, p.y, ang, L * len, L * (.045 + .03 * k), ease(cl((e - life * .45) / (life * .55))), ease(cl(e / .06)), '#ff2424', 1); }
      // blood, thrown out along the cuts
      if (!soft) { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#c4101c'; for (let i = 0; i < 14 + 40 * k; i++) { const a = hash(q.seed * 3 + i) * TAU, v = p.px * (5 + 13 * k) * (.3 + hash(q.seed + i * 7)), e = cl(s / life); c.globalAlpha = 1 - e; const z = p.px * (.1 + .16 * hash(i * 3)) * (1 - e * .5); c.beginPath(); c.arc(p.x + Math.cos(a) * v * s, p.y + Math.sin(a) * v * s + 700 * s * s * .5, z, 0, TAU); c.fill(); }
        if (k > .55 && s < .28) { const r = Math.hypot(W, H) / 2, f = c.createRadialGradient(W / 2, H / 2, r * .55, W / 2, H / 2, r); f.addColorStop(0, '#ff000000'); f.addColorStop(1, '#ff1a1a'); c.globalAlpha = (1 - s / .28) * (k - .3); c.fillStyle = f; c.fillRect(0, 0, W, H); } c.globalCompositeOperation = 'lighter'; } }
    const s = now - spin; if (s >= 0 && s < .42) { drew = true; const lead = ease(cl(s / .26)) * TAU * 1.15, tail = ease(cl((s - .1) / .32)) * TAU * 1.15, P = g.P; for (const [r, w, col, a] of [[8, 10, '#ffb870', .55], [7.4, 4, '#fff', .8], [5, 5, '#ffd9a0', .35]]) { c.globalAlpha = a * (1 - s / .42); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); let pen = false; for (let i = 0; i <= 40; i++) { const an = P.f + tail + (lead - tail) * i / 40, [x, y, ok] = view.proj(P.x + Math.cos(an) * r, P.y + 2, P.z - Math.sin(an) * r); if (!ok) { pen = false; continue; } if (pen) c.lineTo(x, y); else c.moveTo(x, y); pen = true; } c.stroke(); } }
    const d = now - rush; if (d >= 0 && d < .45 && !soft) { drew = true; c.strokeStyle = '#fff'; for (let i = 0; i < 26; i++) { const a = hash(i * 3 + rush) * TAU, q = (d * 3 + hash(i)) % 1, r0 = Math.max(W, H) * (.25 + .35 * q); c.globalAlpha = .28 * (1 - d / .45); c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r0 * 1.3, H / 2 + Math.sin(a) * r0 * 1.3); c.stroke(); } }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  return { draw };
};
})(globalThis.GAME);
