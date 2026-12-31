// A raid warning, like the game's: a big shout in the middle of the screen with a raider's name in their class color.
// A fight lists them as `warns: [{ t, who, text, color, last }]`: who = the raider, text = the word above the name, last = seconds it stays (2.2).
// main.js calls R.warn(c, t, box) with every picture, box = { x, y, w, k, still }: the middle, the width it may use, how much it shows.
(function (R) {
'use strict';
const { cl, ease } = R, F = R.fight, { raid } = F, list = (F.warns || []).filter((w) => raid[w.who]).sort((a, b) => a.t - b.t), face = 'Philosopher,Georgia,serif';
R.warn = (c, t, { x, y, w, k = 1, still }) => {
  const now = list.findLast((q) => q.t <= t); if (!now || k < .02) return; const s = t - now.t, stay = now.last || 2.2; if (s > stay) return;
  const name = raid[now.who].name, word = (now.text || '').toUpperCase(), out = cl((stay - s) / .45), slam = still ? 1 : 1 + 1.1 * (1 - ease(s / .16)) + (s > .16 ? .08 * Math.exp(-(s - .16) * 9) * Math.cos((s - .16) * 26) : 0);
  let z = cl(w * .085, 30, 62); c.save(); c.font = `700 ${z}px ${face}`; z *= Math.min(1, w * .8 / c.measureText(name).width); c.font = `700 ${z}px ${face}`; const wide = Math.max(c.measureText(name).width, z * 3.2) * .8 + z;
  const bar = ease(s / .2), g = c.createLinearGradient(x - wide, 0, x + wide, 0); g.addColorStop(0, '#04070d00'); g.addColorStop(.28, '#04070d96'); g.addColorStop(.72, '#04070d96'); g.addColorStop(1, '#04070d00'); c.globalAlpha = k * out * bar; c.fillStyle = g; c.fillRect(x - wide * bar, y - z * 1.16, wide * 2 * bar, z * 1.9);
  c.fillStyle = now.color || '#ff7a1c'; for (const d of [-1.16, .7]) c.fillRect(x - wide * .55 * bar, y + z * d, wide * 1.1 * bar, 2);
  c.globalAlpha = k * out * cl(s / .08); c.translate(x, y); c.scale(slam, slam); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#04070d';
  const put = (text, dy, size, col) => { c.font = `700 ${size}px ${face}`; c.lineWidth = size * .17; c.strokeText(text, 0, dy); c.fillStyle = col; c.fillText(text, 0, dy); }; put(word, -z * .6, z * .44, now.color || '#ff7a1c'); put(name, z * .38, z, raid[now.who].color); c.restore();
};
})(globalThis.REPLAY);
