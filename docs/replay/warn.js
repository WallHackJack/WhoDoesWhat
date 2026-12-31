// A raid warning, like the game's: a big shout in the middle of the screen with a raider's name in their class color.
// A fight lists them as `warns: [{ t, who, text, color, last }]`: who = the raider, text = the word above the name, last = seconds it stays (2.2). `small: true` = for what happens all the time: smaller, gone sooner (1.3), and it makes way for a big one.
// Without a raider it is about the boss, like a boss mod's: `{ t, until, text, color }` shouts the text and counts the seconds down to `until`, with a bar that runs out.
// main.js calls R.warn(c, t, box) with every picture, box = { x, y, w, k, still }: the middle, the width it may use, how much it shows.
(function (R) {
'use strict';
const { cl, ease } = R, F = R.fight, { raid } = F, list = (F.warns || []).filter((w) => raid[w.who] || w.until > w.t && w.until < 1e8).sort((a, b) => a.t - b.t), face = 'Philosopher,Georgia,serif';
const count = (c, q, t, { x, y, w, k, still }) => { const s = t - q.t, left = q.until - t, word = q.text.toUpperCase(), n = Math.max(0, Math.ceil(left - .001)), tick = left > 0 ? n - left : -left /* since the number changed */, out = cl((.5 + left) / .4), col = q.color || '#ff7a1c', slam = still ? 1 : 1 + .9 * (1 - ease(s / .16)), bar = ease(s / .2);
  let z = cl(w * .06, 24, 46); c.save(); c.font = `700 ${z}px ${face}`; z *= Math.min(1, w * .8 / c.measureText(word).width); c.font = `700 ${z}px ${face}`; const wide = c.measureText(word).width * .72 + z, g = c.createLinearGradient(x - wide, 0, x + wide, 0); g.addColorStop(0, '#04070d00'); g.addColorStop(.28, '#04070da0'); g.addColorStop(.72, '#04070da0'); g.addColorStop(1, '#04070d00');
  c.globalAlpha = k * out * bar; c.fillStyle = g; c.fillRect(x - wide * bar, y - z * 1.1, wide * 2 * bar, z * 2.75); const half = wide * .62; c.fillStyle = '#04070d'; c.fillRect(x - half - 2, y + z * 1.32 - 2, half * 2 + 4, z * .16 + 4); c.fillStyle = col; c.fillRect(x - half, y + z * 1.32, half * 2 * cl(left / (q.until - q.t)), z * .16);
  c.translate(x, y); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#04070d'; const put = (text, dy, size, fill, big) => { c.save(); c.translate(0, dy); c.scale(big, big); c.font = `700 ${size}px ${face}`; c.lineWidth = size * .17; c.strokeText(text, 0, 0); c.fillStyle = fill; c.fillText(text, 0, 0); c.restore(); };
  put(word, -z * .12, z, col, slam); if (left > 0) put(String(n), z * 1.08, z * 1.1, n <= 2 ? '#ffd100' : '#ffffff', still ? 1 : 1 + .45 * (1 - ease(tick / .2))); c.restore(); };
R.warn = (c, t, { x, y, w, k = 1, still }) => {
  const stays = (q) => q.until ? q.until - q.t + .5 : q.last || (q.small ? 1.3 : 2.2), now = list.findLast((q) => q.t <= t && !q.small && t - q.t < stays(q)) || list.findLast((q) => q.t <= t); if (!now || k < .02) return; const s = t - now.t, stay = stays(now); if (s > stay) return; if (now.until) return count(c, now, t, { x, y, w, k, still });
  const name = raid[now.who].name, word = (now.text || '').toUpperCase(), out = cl((stay - s) / .45), slam = still ? 1 : 1 + (now.small ? .35 : 1.1) * (1 - ease(s / .16)) + (s > .16 ? .08 * Math.exp(-(s - .16) * 9) * Math.cos((s - .16) * 26) : 0);
  let z = now.small ? cl(w * .05, 20, 36) : cl(w * .085, 30, 62); c.save(); c.font = `700 ${z}px ${face}`; z *= Math.min(1, w * .8 / c.measureText(name).width); c.font = `700 ${z}px ${face}`; const wide = Math.max(c.measureText(name).width, z * 3.2) * .8 + z;
  const bar = ease(s / .2), g = c.createLinearGradient(x - wide, 0, x + wide, 0); g.addColorStop(0, '#04070d00'); g.addColorStop(.28, '#04070d96'); g.addColorStop(.72, '#04070d96'); g.addColorStop(1, '#04070d00'); c.globalAlpha = k * out * bar; c.fillStyle = g; c.fillRect(x - wide * bar, y - z * 1.16, wide * 2 * bar, z * 1.9);
  c.fillStyle = now.color || '#ff7a1c'; for (const d of [-1.16, .7]) c.fillRect(x - wide * .55 * bar, y + z * d, wide * 1.1 * bar, 2);
  c.globalAlpha = k * out * cl(s / .08); c.translate(x, y); c.scale(slam, slam); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#04070d';
  const put = (text, dy, size, col) => { c.font = `700 ${size}px ${face}`; c.lineWidth = size * .17; c.strokeText(text, 0, dy); c.fillStyle = col; c.fillText(text, 0, dy); }; put(word, -z * .6, z * .44, now.color || '#ff7a1c'); put(name, z * .38, z, raid[now.who].color); c.restore();
};
})(globalThis.REPLAY);
