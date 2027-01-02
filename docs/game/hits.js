// What a hit by the player looks like on the enemy, for every spec: there is no sound, so the eye has to get it. Every hit of something pressed shows, a channeled spell's included; an auto attack shows small, a critical hit large.
// Nothing for bleeds, poisons and other damage over time, nor for what totems, auras and pets do. Blows with a look of their own (Execute, a cat's two-point crits) are in blows.js.
// A new ability needs a line in LOOK; without one it gets its spec's plain look (PLAIN). One flat picture over the fight, under the bars.
(function (G) {
'use strict';
const R = REPLAY, { cl, ease, hash } = R, TAU = Math.PI * 2;
const FIRE = '#ff7a2a', FROST = '#8fd8ff', ARCANE = '#c77dff', NATURE = '#8be04a', SHADOW = '#a04dff', HOLY = '#ffe08a', STORM = '#8fb8ff', MOON = '#a9b8ff', STEEL = '#e9edf5', RED = '#ff4a2a';
// name: [kind, color, size]. cut = a blade, claw = a paw, bite = jaws, stab = a thrust, slam = something blunt, shot = an arrow, burst = a spell
const LOOK = {
  Melee: ['cut', STEEL, .55],
  // warriors, paladins, shamans
  Bloodthirst: ['cut', '#ff3b4a', 1.15], 'Heroic Strike': ['cut', '#ffb04a', 1.1], Cleave: ['cut', '#ffb04a', 1.25], Overpower: ['cut', '#ffe27a', 1.05], 'Spearing Strike': ['stab', '#ffd9a0', 1.05], Retaliation: ['cut', '#ffb27a', .9], Hamstring: ['cut', STEEL, .7], Whirlwind: ['cut', '#ffb870', 1], Revenge: ['cut', '#ff8a4a', 1.1], 'Mocking Blow': ['cut', '#ffd9a0', .8],
  Pummel: ['slam', STEEL, .7], Intercept: ['slam', '#ffd9a0', .9], 'Shield Slam': ['slam', '#ffd76a', 1.2], 'Shield Bash': ['slam', STEEL, .8], 'Thunder Clap': ['slam', '#9fc8ff', .9],
  'Holy Strike': ['cut', HOLY, 1.2], 'Seal of Command': ['cut', '#ffb04a', 1], 'Seal of Righteousness': ['burst', HOLY, .6], 'Judgement of Command': ['slam', '#fff0b8', 1.1], 'Judgement of Righteousness': ['burst', HOLY, 1], 'Hammer of Wrath': ['slam', HOLY, 1.1], Exorcism: ['burst', HOLY, 1.1], 'Holy Wrath': ['burst', HOLY, 1],
  Stormstrike: ['cut', '#9fc0ff', 1.2], 'Windfury Weapon': ['cut', '#8fdcff', 1.2], 'Windfury Totem': ['cut', '#bfe9ff', .8], 'Flame Lash': ['burst', FIRE, .5], 'Lightning Strike': ['burst', STORM, .7], 'Ancient Power': ['burst', ARCANE, .4], 'Prism of Duality': ['burst', NATURE, .55],
  'Earth Shock': ['burst', '#b8e04a', .9], 'Flame Shock': ['burst', FIRE, .9], 'Frost Shock': ['burst', FROST, .9], 'Fire Nova': ['burst', FIRE, 1], 'Lightning Bolt': ['burst', STORM, 1], 'Chain Lightning': ['burst', STORM, 1.05],
  // rogues
  Hemorrhage: ['cut', '#ff3b4a', 1.05], Shank: ['stab', STEEL, .9], Eviscerate: ['stab', '#ff5a3a', 1.3], Ambush: ['stab', '#ff5a3a', 1.3], Backstab: ['stab', '#ffb04a', 1.1], 'Ghostly Strike': ['cut', '#c9b8ff', 1.05], 'Sinister Strike': ['cut', '#ffb04a', 1], Kick: ['slam', STEEL, .7], 'Death Mark': ['burst', '#ff3a55', 1.5],
  // druids
  Shred: ['claw', '#ff8a3a', 1.1], Claw: ['claw', '#ffb04a', .95], Rake: ['claw', RED, 1], Ravage: ['claw', RED, 1.3], 'Ferocious Bite': ['bite', RED, 1.25], Pounce: ['claw', '#ffb04a', 1], Maul: ['claw', '#ffb04a', 1.25], Swipe: ['claw', '#ffd9a0', .95], Lacerate: ['claw', RED, 1.05], 'Primal Bite': ['bite', '#ff8a3a', 1.15],
  Wrath: ['burst', NATURE, .9], Starfire: ['burst', MOON, 1.25], Moonfire: ['burst', MOON, .95], Hurricane: ['burst', '#cfe6ff', .45],
  // mages, warlocks, priests
  'Arcane Blast': ['burst', ARCANE, 1.05], 'Arcane Wrath': ['burst', ARCANE, 1.25], 'Arcane Missiles': ['burst', ARCANE, .6], 'Arcane Explosion': ['burst', ARCANE, .9], Pyroblast: ['burst', FIRE, 1.4], Fireball: ['burst', FIRE, 1.15], 'Fire Blast': ['burst', FIRE, 1], Scorch: ['burst', FIRE, .85], Flamestrike: ['burst', FIRE, 1], 'Cone of Cold': ['burst', FROST, .95], Frostbolt: ['burst', FROST, 1.05], 'Frost Nova': ['burst', FROST, .9], Blizzard: ['burst', FROST, .45],
  'Shadow Bolt': ['burst', SHADOW, 1.15], 'Death Coil': ['burst', '#6fe08a', 1.1], 'Drain Life': ['burst', '#7be08b', .5], 'Rain of Fire': ['burst', FIRE, .5],
  'Mind Blast': ['burst', SHADOW, 1.15], 'Shadow Word: Death': ['burst', '#d04dff', 1.25], 'Mind Flay': ['burst', SHADOW, .6], Smite: ['burst', HOLY, 1], 'Holy Fire': ['burst', '#ffb84a', 1.1], 'Holy Nova': ['burst', HOLY, .9],
  // hunters
  'Auto Shot': ['shot', STEEL, .6], 'Arcane Shot': ['shot', ARCANE, 1], 'Multi-Shot': ['shot', '#ffd9a0', 1], 'Aimed Shot': ['shot', '#ffb04a', 1.3], 'Sniper Shot': ['shot', '#ffb04a', 1.35], 'Steady Shot': ['shot', '#ffd9a0', .95], Volley: ['shot', '#ffd9a0', .5], 'Raptor Strike': ['cut', '#ffb04a', 1.05], 'Wing Clip': ['cut', STEEL, .7], 'Explosive Trap': ['burst', FIRE, 1.1],
  // what everybody has in the bags
  'Goblin Sapper Charge': ['burst', FIRE, 1.2],
};
const AUTO = new Set(['Melee', 'Auto Shot']), SMALL = new Set(['Windfury Totem', 'Flame Lash', 'Lightning Strike', 'Ancient Power', 'Prism of Duality']); // nobody pressed these: no flash, no jolt
const CHANNELED = new Set(['Mind Flay', 'Drain Life', 'Hurricane', 'Rain of Fire', 'Blizzard', 'Volley', 'Arcane Missiles']); // their ticks are the press at work
const NEVER = /Poison|Aura$|^(Cannon Fire|Damage Sigmoid|Cloud of Chained Essence|Execute|Lightning Shield|Searing Totem|Magma Totem)$/, BOMB = /Dynamite|Grenade|Bomb|Sapper/, PLAIN = { melee: ['cut', '#ffb04a', 1], tank: ['cut', '#ffb04a', 1], ranged: ['burst', ARCANE, 1], healer: ['burst', HOLY, .9] }, CRIT = '#ffd04a';

// How it looks, or null if it doesn't show. `form`: a cat and a bear have claws, no blade.
G.lookOf = (o, form) => {
  if (o.tick && !CHANNELED.has(o.name) || NEVER.test(o.name)) return null;
  const q = LOOK[o.name] || (BOMB.test(o.name) ? ['burst', FIRE, 1] : PLAIN[G.spec.role]);
  return q[0] === 'cut' && (form === 'cat' || form === 'bear') ? ['claw', q[1], q[2]] : q;
};
// The screen jolts, but never instead of a stronger jolt that is still going on (a boss's).
G.jolt = (g, k) => { const s = g.shake; if (!s || g.now - s.at > .35 || s.k <= k) g.shake = { at: g.now, k }; };
// A canvas over the fight, under the bars
G.sheet = (id) => { const cv = document.createElement('canvas'); cv.id = id; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; const over = document.getElementById('over'); over.parentNode.insertBefore(cv, over); return cv; };
// Where a hit shows on the screen, and how many pixels a yard is there.
// Who fights with a weapon (tanks and druids too) has all of them in one fixed place, whatever the boss and the camera: halfway from the middle of the screen, where their own figure stands, to the refusals above the resource bar (says.js), so it follows that bar.
// Only what hits somebody other than the target is a little to the side of it.
// Casters and hunters: the middle of what one sees of the enemy (a tall one's head is above the screen and its feet are under the bars), pulled towards the middle of the screen, most of the way for the target, half of it for the others.
const TEXT = .05 /* how far the refusals are above it */, YARD = .04; // of the screen's height
const fixed = (g) => { const power = document.getElementById('power'); let y = 0, at = -1e9; return (u) => { const H = innerHeight, now = performance.now(); if (now - at > 400) { at = now; y = (H * .5 + cl(power.offsetTop - H * TEXT, H * .45, H * .75)) / 2; } return { x: innerWidth / 2 + (u === g.P.foe ? 0 : (u % 2 ? 1 : -1) * H * .13), y, px: H * YARD }; }; };
G.close = () => /melee|tank/.test(G.spec.role);
G.spotter = (g, view) => (G.close() ? fixed(g) : (u) => {
  const q = G.ctx && G.ctx.u[u]; if (!q) return null; const o = g.F.units[u], low = view.lift(o), tall = view.tall(o), W = innerWidth, H = innerHeight, mine = u === g.P.foe, pull = mine ? .8 : .5, at = (y) => view.proj(q.x, low + y, q.z), a = at(tall * .5), b = at(tall * .5 + 1), head = at(tall)[1], feet = at(0)[1];
  if (!a[2]) return mine ? { x: W / 2, y: H * .35, px: H * .03 } : null; // behind the camera
  const y = head < H * .6 && feet > 0 ? (Math.max(head, H * .04) + Math.min(feet, H * .62)) / 2 : a[1]; return { x: R.lerp(a[0], W / 2, pull), y: R.lerp(y, H * .35, pull), px: cl(Math.abs(a[1] - b[1]), H * .025, 90) };
});
// A blade's path: thin at both ends, white in the middle of the cut, with a dark rim so that it shows on a pale floor as well
G.blade = (c) => (x, y, ang, len, w, from, to, col, a, bend = .12) => { if (to <= from) return; const at = (k, side) => { const s = (k - .5) * len, bow = (1 - (2 * k - 1) ** 2), off = bow * len * bend + side * w * Math.sin(Math.PI * cl((k - from) / (to - from))); return [x + Math.cos(ang) * s - Math.sin(ang) * off, y + Math.sin(ang) * s + Math.cos(ang) * off]; };
  const op = c.globalCompositeOperation; for (const [m, ink, z, how] of [[1.45, '#14060c', a * .5, 'source-over'], [1, col, a * .85, 'source-over'], [.42, '#fff', a, op]]) { c.globalCompositeOperation = how; c.globalAlpha = z; c.fillStyle = ink; c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(...at(from + (to - from) * i / 12, m)); for (let i = 12; i >= 0; i--) c.lineTo(...at(from + (to - from) * i / 12, -m)); c.fill(); } };

// The resource bar, what is on it (combo points and the like) and the cooldown squares feel a hit too: k pixels, for a sixth of a second. Never instead of a stronger one that is still going on.
G.nudge = () => { let at = -1e9, was = 0; return (k) => { const now = performance.now(); if (now - at < 170 && k < was) return; at = now; was = k; const a = Math.random() * 6.3, x = Math.cos(a) * k, y = Math.sin(a) * k, to = (n) => `${(x * n).toFixed(1)}px ${(y * n).toFixed(1)}px`, steps = { translate: ['0 0', to(1), to(-.7), to(.35), '0 0'] }; for (const e of document.querySelectorAll('#power, #bars .slot.watch')) { if (e.nudged) e.nudged.cancel(); e.nudged = e.animate(steps, 170); } }; };

G.hits = (g, view) => {
  const cv = G.sheet('hits'), c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), spot = G.spotter(g, view), blade = G.blade(c); const nudge = G.nudge(), near = G.close(); let felt = null, list = [], W = 0, H = 0, n = 0, drew = false;
  g.hears.push((kind, o) => {
    if (kind === 'reset' || kind === 'again') { list = []; felt = null; return; }
    const feel = (k) => { if (!felt || felt.at !== g.now || felt.k < k) felt = { at: g.now, k }; }; if (kind === 'hit' && o.name === 'Execute') feel(o.big ? 6 : 4);
    if (kind === 'twin') { feel(6); list = list.filter((q) => q.at !== g.now || q.name !== o.name || q.u !== o.u); return; } // blows.js has a larger one for it
    if (kind !== 'hit') return; const q = G.lookOf(o, g.P.form); if (!q) return;
    const small = AUTO.has(o.name) || SMALL.has(o.name) || CHANNELED.has(o.name); feel(small ? o.big ? 1.6 : 1 : o.big ? 5 : 2.5); list.push({ at: g.now, u: o.u, name: o.name, kind: q[0], col: q[1], k: q[2] * (o.big ? 1.3 : 1), small, big: !!o.big, seed: ++n }); if (list.length > 24) list.shift();
    if (o.big && !small && !still.matches) G.jolt(g, .14);
  });
  const glow = (x, y, r, col, a) => { const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, '#fff'); f.addColorStop(.25, col); f.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = f; if (near) c.globalCompositeOperation = 'source-over'; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'lighter'; }; // over their own figure it lies on the floor, where added light would wash out
  const ring = (x, y, r, w, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  // Sparks thrown out of it; `way`: mostly in that direction
  const sparks = (q, x, y, px, s, many, far, way) => { const e = cl(s / .36); if (e >= 1) return; c.lineCap = 'round'; for (let i = 0; i < many; i++) { const a = way === undefined ? hash(q.seed * 3 + i) * TAU : way + (hash(q.seed * 3 + i) - .5) * 1.5, d = px * far * (.35 + hash(q.seed + i * 7)) * ease(e), z = px * .55 * (1 - e), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d + 160 * s * s; c.globalAlpha = 1 - e; c.strokeStyle = i % 3 ? q.col : '#fff'; c.lineWidth = 2.2 * (1 - e) + .5; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(a) * z, Y - Math.sin(a) * z); c.stroke(); } };
  const KINDS = {
    cut(q, x, y, px, s, lead, tail, m) { const L = px * 5 * q.k; blade(x, y, (q.big ? 1.1 : .5 + .6 * hash(q.seed)) * m, L, L * .055, tail, lead, q.big ? CRIT : q.col, (1 - tail) * .9); if (q.big && !q.small) blade(x, y, -.75 * m, L * .8, L * .04, tail, ease(cl((s - .05) / .08)), q.col, (1 - tail) * .8); },
    claw(q, x, y, px, s, lead, tail, m) { const L = px * 4.6 * q.k, ang = (.8 + .3 * hash(q.seed)) * m; for (let i = -1; i < 2; i++) { const e = s - (i + 1) * .012, off = i * L * .15; if (e > 0) blade(x - Math.sin(ang) * off, y + Math.cos(ang) * off, ang, L * (i ? .82 : 1), L * .032, tail, ease(cl(e / .07)), q.big ? CRIT : q.col, (1 - tail) * .95); } },
    bite(q, x, y, px, s, lead, tail) { const L = px * 4.6 * q.k, gap = L * .3 * (1 - ease(cl(s / .09))) + L * .04, a = 1 - tail, col = q.big ? CRIT : q.col; for (const side of [-1, 1]) { c.globalAlpha = a; for (let i = -2; i < 3; i++) { const X = x + i * L * .17, Y = y + side * (gap + L * .2 - Math.abs(i) * L * .03), h = L * (i % 2 ? .22 : .15), w = L * .06; c.fillStyle = col; c.beginPath(); c.moveTo(X - w, Y); c.lineTo(X + w, Y); c.lineTo(X, Y - side * h); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X - w * .45, Y); c.lineTo(X + w * .45, Y); c.lineTo(X, Y - side * h * .8); c.fill(); } } },
    stab(q, x, y, px, s, lead, tail, m) { const L = px * 4.4 * q.k, a = -Math.PI / 2 + m * (.45 + .4 * hash(q.seed)); blade(x - Math.cos(a) * L * .25, y - Math.sin(a) * L * .25, a, L, L * .05, tail, lead, q.big ? CRIT : q.col, 1 - tail, 0); if (s > .04) for (let i = 0; i < 4; i++) blade(x + Math.cos(a) * L * .2, y + Math.sin(a) * L * .2, a + .8 + i * TAU / 8, L * .5, L * .018, 0, 1, q.col, cl(1 - s / .2), 0); },
    slam(q, x, y, px, s) { const r = px * 2.2 * q.k, e = cl(s / .28), a = 1 - e; ring(x, y, r * (.35 + .9 * ease(e)), 1 + px * .22 * a, q.big ? CRIT : q.col, a * .55); for (let i = 0; i < 4; i++) blade(x, y, .4 + hash(q.seed) + i * TAU / 8, r * (1.2 + .8 * ease(e)), r * .07 * a, 0, 1, q.col, a, 0); },
    shot(q, x, y, px, s, lead, tail, m, y0) { const X0 = W / 2, a = Math.atan2(y - y0, x - X0) || -Math.PI / 2, L = px * 4 * q.k; blade(x - Math.cos(a) * L * .4, y - Math.sin(a) * L * .4, a, L, L * .035, tail, lead, q.big ? CRIT : q.col, 1 - tail, 0); const e = cl(s / .24); if (!q.small || q.big) ring(x, y, px * q.k * (.4 + 1.3 * ease(e)), 1 + px * .1 * (1 - e), q.col, 1 - e); },
    burst(q, x, y, px, s) { // a flare that comes apart into four, and rays of uneven length
      const r = px * 2.7 * q.k, e = cl(s / .34), a = 1 - e, go = ease(e), dim = still.matches ? .35 : q.small ? .6 : .9; glow(x, y, r * (.6 + .5 * go), q.col, a * dim); if (!q.small) for (let i = 0; i < 4; i++) { const w = (i + hash(q.seed + i)) * TAU / 4, d = r * .75 * go; glow(x + Math.cos(w) * d, y + Math.sin(w) * d, r * .5 * (1 - .5 * e), q.col, a * dim * .6); }
      ring(x, y, r * (.3 + .9 * go), 1 + px * .1 * a, q.col, a * .4); const rays = q.small ? 2 : q.big ? 5 : 3; for (let i = 0; i < rays; i++) blade(x, y, hash(q.seed) * 3 + (i + .5 * hash(q.seed * 3 + i)) * Math.PI / rays, r * (1.1 + .9 * hash(q.seed + i * 5)) * (q.big ? 1.25 : .9) * (.6 + .5 * go), r * .05 * a, 0, 1, q.big ? CRIT : q.col, a, 0);
    },
  };
  function draw() {
    if (felt) { if (g.now - felt.at < .1 && !still.matches) nudge(felt.k * Math.max(.7, H / 1080)); felt = null; } // here and not as it is heard: Rewind goes through many hits at once
    if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; } if (drew) c.clearRect(0, 0, W, H); drew = false; const now = g.now; list = list.filter((q) => now - q.at < .4); if (!list.length) return; c.globalCompositeOperation = 'lighter';
    for (const q of list) {
      const s = now - q.at, at = G.ctx.u[q.u], p = spot(q.u); if (!p || s < 0 || !near && G.sight(at.x, at.z) < .1) continue; drew = true;
      // They land close together, never quite on the same place.
      const px = p.px, wide = px * (q.small && q.kind !== 'burst' ? 1.3 : .6), x = p.x + (hash(q.seed * 5) - .5) * wide, y = p.y + (hash(q.seed * 7) - .5) * wide, m = hash(q.seed * 1.7) < .5 ? 1 : -1, lead = ease(cl(s / .07)), tail = ease(cl((s - .07) / .23));
      if (!q.small && q.kind !== 'burst' && s < .15) glow(x, y, px * (q.big ? 3 : 1.9) * q.k, q.col, (1 - s / .15) * (still.matches ? .2 : q.big ? .65 : .4));
      KINDS[q.kind](q, x, y, px, s, lead, tail, m, H * .62);
      if (!still.matches && (!q.small || q.big)) sparks(q, x, y, px, s, q.small ? 5 : q.big ? 18 : 8, (q.small ? 2 : q.big ? 4.5 : 3) * q.k, q.kind === 'shot' ? -Math.PI / 2 : undefined);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  return { draw, get list() { return list; } };
};
})(globalThis.GAME);
