// What the raid does, the same in every fight: spells, swings, heals and shields. Both views draw these their own way.
(function (R) {
'use strict';
const { cl, ease, lerp } = R, F = R.fight, { D, S, raid, units, slice, hash } = F, PI = Math.PI;
const SCHOOL = { 1: '#fff2d8', 2: '#ffd95e', 4: '#ff7a2a', 8: '#7be04a', 16: '#6fd0ff', 32: '#a04dff', 64: '#e08bff' };
const CHANNEL = new Set(['Mind Flay', 'Drain Life', 'Drain Soul', 'Drain Mana'].map(S).filter((i) => i >= 0)), SKY = new Set(['Moonfire', 'Starfall', 'Hurricane', 'Blizzard'].map(S).filter((i) => i >= 0)), HOLYFLOOR = S('Consecration'), CLAP = S('Thunder Clap');
// In a big raid only some of the hits are drawn, or nobody could see the boss.
const busy = raid.length > 12 ? raid.length > 24 ? .3 : .5 : 1, skip = (h) => busy < 1 && hash(h[0] * 7 + h[1]) > busy * (h[5] ? 1.6 : 1);
R.raidFx = function (t, ctx, pick, { marks, glow }) {
  const ps = ctx.p;
  // the raid's own spells
  const crowd = slice(D.hits, t - .3, t + .1).length, soft = pick < 0 ? Math.min(1, 7 / Math.max(1, crowd)) : 1; // many hits at once would add up to a white blob
  for (const h of slice(D.hits, t - .45, t + 1)) {
    const r = raid[h[1]], p = ps[h[1]], c = SCHOOL[h[3]], u = units[h[7]], b = ctx.u[h[7]], hx = b.x + Math.cos(b.f) * u.reach * .28, hz = b.z - Math.sin(b.f) * u.reach * .28, d = Math.hypot(p.x - b.x, p.z - b.z), s = t - h[0], sel = pick < 0 ? .35 + .65 * soft : pick === h[1] ? 1 : Math.min(.35, 3 / Math.max(1, crowd)), big = h[5] ? 1.5 : 1, wide = Math.min(2.4, u.reach * .4), ty = Math.max(1.2, u.tall * (.29 + hash(h[0]) * .2)) + F.lift(h[7], t), sx = hx + (hash(h[0] + .3) - .5) * wide, sz = hz + (hash(h[0] + .6) - .5) * wide;
    if (u.hide || h[4] > 3 || h[1] !== pick && skip(h)) continue;
    if (h[6] === HOLYFLOOR) { if (s > -.4 && s < .45) marks.put(p.x, p.z, 8, 3, '#ffc93c', .22 * sel * (1 - Math.abs(s) * 2)); continue; }
    if (h[6] === CLAP && s > 0 && s < .5) marks.put(p.x, p.z, 8, 4, '#9fd4ff', 1 - s * 2, ease(s * 2.4));
    if (CHANNEL.has(h[6]) && s > -.7 && s < .3) { for (let i = 0; i < 26; i++) { const u = (i / 26 + t * 1.6) % 1, w = Math.sin(u * 14 + t * 9) * .3; glow.put(lerp(p.x, sx, u) + w, lerp(3, ty, u) + w, lerp(p.z, sz, u), .75, c, .5 * sel); } continue; }
    if (h[4] & 2) { if (s >= 0 && s < .4) glow.put(sx, ty + s * 2, sz, .9, c, .55 * sel * (1 - s / .4)); continue; }
    if (SKY.has(h[6])) { if (s > -.18 && s < .4) for (let i = 0; i < 18; i++) glow.put(sx, ty + i * 1.1, sz, 1.4 * big, '#bcd2ff', .55 * sel * (1 - cl(s / .4)) * cl((s + .18) * 9)); continue; }
    if (d > 10) { const D2 = cl(d / 32, .3, .95), u = (s + D2) / D2; if (u > 0 && u < 1) for (let i = 0; i < 11; i++) { const w = u - i * .022; if (w > 0) glow.put(lerp(p.x, sx, w), lerp(3.2, ty, w) + Math.sin(w * PI) * 1.6, lerp(p.z, sz, w), (1.7 - i * .12) * big, i ? c : '#ffffff', (1 - i * .08) * sel); } if (s >= 0 && s < .35) { glow.put(sx, ty, sz, (4.4 - s * 7) * big, c, (1 - s / .35) * sel); for (let i = 0; i < 9; i++) { const a = hash(i + h[0]) * 6.283; glow.put(sx + Math.cos(a) * s * 8, ty + Math.sin(a) * s * 8, sz + Math.sin(a * 3) * s * 5, .55, c, (1 - s / .35) * sel); } } }
    else if (s > -.1 && s < .24) { const a0 = Math.atan2(b.z - p.z, b.x - p.x), dir = hash(h[0]) > .5 ? 1 : -1; for (let i = 0; i < 15; i++) { const w = i / 14, lead = cl((s + .1) / .17); if (w > lead) continue; const a = a0 + dir * (w - .5) * 2; glow.put(p.x + Math.cos(a) * 3.1, 1.9 + dir * (w - .5) * 2.4, p.z + Math.sin(a) * 3.1, (.45 + .75 * Math.sin(w * PI)) * big, h[5] ? '#ffd04a' : h[3] === 1 ? r.color : c, .85 * sel * (1 - cl(s / .24))); } }
  }
  for (const h of slice(D.heals, t - .8, t + .7)) { if (h[3] < 90) continue; const p = ps[h[2]], o = ps[h[1]], s = t - h[0], sel = pick < 0 || pick === h[1] || pick === h[2] ? 1 : .35;
    if (h[1] !== h[2] && s < 0 && s > -.55) for (let i = 0; i < 7; i++) { const u = (s + .55) / .55 - i * .03; if (u > 0) glow.put(lerp(o.x, p.x, u), 3 + Math.sin(u * PI) * 3, lerp(o.z, p.z, u), 1.1 - i * .1, '#c8ff9a', .7 * sel); }
    if (s >= 0 && s < .8) for (let i = 0; i < 9; i++) { const a = hash(i + h[0]) * 6.283; glow.put(p.x + Math.cos(a) * 1.1, .4 + s * 4 + hash(i) * 1.4, p.z + Math.sin(a) * 1.1, .55, '#d6ff8a', .8 * sel * (1 - s / .8)); } }
  // a puff of light when somebody changes shape
  raid.forEach((r, i) => { const q = F.shape(i, t), back = q ? null : F.shape(i, t - .6), s = q ? t - q[2] : back ? t - back[3] : 9; if (s < 0 || s > .6 || t < 1) return; const p = ps[i]; for (let j = 0; j < 18; j++) { const a = j / 18 * 6.283, k = ease(s / .6); glow.put(p.x + Math.cos(a) * (1 + k * 2.6), .8 + hash(j) * 3 * (1 - k * .4), p.z + Math.sin(a) * (1 + k * 2.6), 1.5 * (1 - k * .5), r.color, .8 * (1 - k)); } });
  // Power Word: Shield
  for (const a of D.auras) if (a[1] === 'Power Word: Shield' && a[0] >= 0 && a[2] <= t && a[3] > t) { const p = ps[a[0]]; for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283 + t; glow.put(p.x + Math.cos(q) * 1.7, 2 + Math.sin(q * 2 + t * 2) * .9, p.z + Math.sin(q) * 1.7, .5, '#ffe9a6', .4); } }
};
})(globalThis.REPLAY);
