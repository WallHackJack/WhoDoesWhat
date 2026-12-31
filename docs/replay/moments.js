// Signature moments on the beat bar: what every class's own show is made of (moment-<class>.js, see MOMENTS.md). Optional: without this file the bar is as before.
(function (R) {
'use strict';
const { cl, ease } = R, hash = R.fight.hash, TAU = Math.PI * 2, made = R.madeMoments = R.madeMoments || [];
// R.moment is in every moment file's first line too, so the order they load in doesn't matter.
R.moment = (cls, spec, make) => made.push([cls, spec, make]);
const WORDS = ['Perfect!', 'Excellent!', 'Very good!', 'Okay', 'Weak', 'Poor'], TINT = ['#e268a8', '#ff8a2a', '#b36bff', '#4a8dff', '#4ecb5a', '#8d97a8'], FONT = 'px Philosopher,Georgia,serif';
const K = R.momentKit = {
  cl, ease, hash, TAU, WORDS, TINT,
  // which of the six words a value earns: five limits, best first; up = false when less is better. 0 = Perfect!, 5 = Poor
  rank: (v, limits, up = true) => { const k = limits.findIndex((s) => up ? v >= s : v <= s); return k < 0 ? 5 : k; },
  // the end of a moment, s seconds after it: icon, number and a second one, the word stamped under them. word: ' ' = none. col: another color than the rank's. small: one quiet line, for what happens all the time
  stamp(c, b, s, { icon, txt, sub, k = 3, word, X, lift = 0, hold = 1.7, small = false, col = TINT[k] }) { if (s < 0 || s > hold) return; const x = X === undefined ? b.lx + b.lw * .6 : X, fade = cl((hold - s) * 3);
    if (small) { c.save(); c.globalAlpha = fade; const f = b.wide ? 15 : 13, y = b.ly + 34 - (b.still ? 0 : ease(cl(s / .2)) * 4); c.font = `700 ${f}${FONT}`; const t = txt + (sub ? '  ' + sub : ''), w = c.measureText(t).width; b.icon(c, icon, x - w / 2 - 20, y - 12, 15); b.say(c, t, x - w / 2, y, col, f, 'left', 4); c.restore(); return; }
    const f = (b.wide ? 27 : 21) + (k < 3 ? 3 - k : 0) * 1.5, z = f * 1.2, pop = b.still ? 1 : 1 + (5 - k) * .28 * (1 - ease(cl(s / .16))), y = b.wide ? b.y + b.h / 2 - lift : b.ly;
    c.save(); c.globalAlpha = fade; c.translate(x, y - f * .55 + (k > 4 && !b.still ? ease(s) * 7 : 0)); c.scale(pop, pop); c.font = `700 ${f}${FONT}`; const tw = c.measureText(txt).width; c.font = `700 ${f * .75}${FONT}`; const sw = sub ? c.measureText(sub).width + 8 : 0, x0 = -(z + 6 + tw + sw) / 2; b.icon(c, icon, x0, -z / 2, z); b.say(c, txt, x0 + z + 6, f * .34, col, f, 'left', 6); if (sub) b.say(c, sub, x0 + z + 14 + tw, f * .34, '#fff', f * .75, 'left', 5); c.restore();
    const w = b.still ? 1 : cl((s - .1) / .16); if (w <= 0) return; c.save(); c.globalAlpha = fade * w; c.translate(x, y + f * .78); c.rotate(k < 4 ? -.045 : 0); const p = 1 + (5 - k) * .25 * (1 - ease(w)); c.scale(p, p); if (k < 3) { c.shadowColor = col; c.shadowBlur = 16; } b.say(c, word || WORDS[k], 0, f * .3, col, f * .95, 'center', 7); c.restore(); },
  // frames that jump out from the panel's edge
  rings(c, b, s, col, n = 3, far = 28) { if (b.still || s < 0) return; for (let j = 0; j < n; j++) { const q = cl((s - j * .09) / .6); if (q <= 0 || q >= 1) continue; const o = ease(q) * far; c.globalAlpha = 1 - q; c.strokeStyle = j % 2 ? '#fff' : col; c.lineWidth = 6 * (1 - q) + .5; c.beginPath(); c.roundRect(b.x - o, b.y - o, b.w + o * 2, b.h + o * 2, 8 + o); c.stroke(); } c.globalAlpha = 1; },
  // drops or sparks from one spot; k = 0 to 1 is how far along they are
  bits(c, x, y, k, n, seed, far, col, size, drop = 26) { if (k <= 0 || k >= 1) return; c.fillStyle = col; c.globalAlpha = 1 - k; c.beginPath(); for (let j = 0; j < n; j++) { const a = hash(seed + j) * TAU, d = far * (.35 + .65 * hash(seed + j * 3 + 1)) * ease(k), s = size * (1 - k * .8) * (.5 + hash(seed + j * 7)), X = x + Math.cos(a) * d * 1.6, Y = y + Math.sin(a) * d * .75 + k * k * drop; c.moveTo(X + s, Y); c.arc(X, Y, s, 0, TAU); } c.fill(); c.globalAlpha = 1; },
  // a shake s seconds after a blow: [dx, dy]
  jolt: (s, a, len = .3) => s < 0 || s >= len ? [0, 0] : [Math.sin(s * 88) * a * (1 - s / len) ** 2, Math.cos(s * 71) * a * .7 * (1 - s / len) ** 2],
  // paint the whole panel, top color to bottom color
  fill(c, b, a, top, low = top) { if (a <= 0) return; const g = c.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, top); g.addColorStop(1, low); c.globalAlpha = a; c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h); c.globalAlpha = 1; },
  // a flash that dies down within len seconds
  flash(c, b, s, len, a, col) { if (b.still || s < 0 || s >= len) return; c.globalAlpha = a * (1 - s / len); c.fillStyle = col; c.fillRect(b.x, b.y, b.w, b.h); c.globalAlpha = 1; },
  // a buff's stacks as [[t, n], ...], and what they are at t: { n, was (before that), since }
  steps: (a, first = 1) => [[a.from, first], ...a.n], levelAt: (l, t) => { let k = -1; while (k + 1 < l.length && l[k + 1][0] <= t) k++; return { n: k < 0 ? 0 : l[k][1], was: k > 0 ? l[k - 1][1] : 0, since: k < 0 ? 0 : t - l[k][0] }; },
  last: (l, t, get = (q) => q.t) => { let k = l.length - 1; while (k >= 0 && get(l[k]) > t) k--; return k; },
  total: (l) => l.reduce((n, h) => n + h.amt, 0),
  // everything they did to enemies, in order: { t, amt, crit, name, unit }
  allHits: (me) => me.every || (me.every = R.fight.D.hits.filter((h) => h[1] === me.i && h[2] > 0).map((h) => ({ t: h[0], amt: h[2], crit: h[5], name: R.fight.D.spells[h[6]], unit: h[7] }))),
  // health of raider i at t, 0 to 1
  health: (i, t) => R.fight.at(R.fight.raid[i].g, t).h,
  // did they die between a and b
  died: (me, a, b) => me.dies.some((d) => d >= a - .3 && d <= b + .3),
};
// Everything of one raider in one: beat.js asks once and then draws it.
R.momentsOf = (me, base) => { const l = []; for (const [cls, spec, make] of made) if ((cls === '*' || cls === me.cls) && (!spec || spec === me.spec || Array.isArray(spec) && spec.includes(me.spec))) try { const m = make(me, K); if (m && m.spans && m.spans.length) l.push(m); } catch (e) { console.warn('moment', cls, spec, e); }
  if (!l.length) return {}; const badge = l.find((m) => m.badge), on = (m, t) => m.spans.some(([a, z]) => t >= a && t < z), each = (f) => (c, t, b) => { if (base[f]) { c.save(); base[f](c, t, b); c.restore(); } for (const m of l) if (m[f] && on(m, t)) { c.save(); c.globalAlpha = 1; try { m[f](c, t, b); } catch (e) { console.warn('moment', e); m[f] = null; } c.restore(); c.globalAlpha = 1; } };
  return { under: each('under'), over: each('over'), shake: (t) => { let [x, y, z = 0] = base.shake ? base.shake(t) || [0, 0] : [0, 0]; for (const m of l) if (m.shake && on(m, t)) { const s = m.shake(t) || [0, 0]; x += s[0]; y += s[1]; z += s[2] || 0; } return [x, y, z]; }, mute: new Set(l.flatMap((m) => m.mute || [])), badge: badge ? badge.badge : null, quiet: (t) => l.some((m) => !m.small && on(m, t)) }; };
})(globalThis.REPLAY);
