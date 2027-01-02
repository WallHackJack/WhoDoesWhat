// Raid frames for healers, over the action bars in the middle: hud: (g, h) => G.healFrames(g, h) in the spec's file. They show healing.js's side of the fight (g.H).
// A spec's heals over time (`hots`, specs.js) have places of their own along the bottom, always in the same order: the picture, the seconds left, and a bar in the heal's color that runs out. In the last three seconds the number turns yellow.
// Point at somebody and press a heal's key, or click them and press it: the click chooses them until another one is clicked, a second click lets go.
(function (G) {
'use strict';
G.healFrames = (g, { $, make, tagged, raid, num, spell }) => {
  const H = g.H, me = g.me, box = $('raid'), n = raid.length, rows = Math.ceil(n / 5), cells = [], HOTS = G.spec.hots || [], NAMED = new Set(HOTS.map((q) => q[0])), flat = rows > 3;
  box.classList.add('heal'); box.classList.toggle('timed', !!HOTS.length); box.classList.toggle('flat', flat); box.classList.toggle('dense', rows > 5); /* forty people: rows low enough to stay under the bars above them */ box.style.setProperty('--rows', rows); document.getElementById('stage').classList.add('healing');
  H.order.forEach((i, k) => {
    if (k % 5 === 0) make('div', box, 'group'); const e = make('div', box.lastChild, 'one'), c = { i, e, was: '', on: '' }; e.style.setProperty('--c', raid[i].color); e.classList.toggle('me', i === me);
    c.fill = make('span', e, 'fill'); c.lost = make('span', e, 'lost'); c.come = make('span', e, 'come'); c.ward = make('span', e, 'ward'); if (raid[i].role === 'tank') { const q = make('img', e, 'tank'); q.src = '../art/ui/tank.webp'; q.alt = ''; }
    tagged(make('span', e, 'nm'), i); c.gap = make('span', e, 'gap'); c.good = make('span', e, 'good'); c.ills = make('span', e, 'ills'); if (HOTS.length) { const l = make('span', e, 'hots'); c.hots = HOTS.map(([name, art, color]) => { const e = make('i', l), q = { name, e, bar: make('b', e), n: make('u', e), was: '' }; e.style.setProperty('--h', color); e.style.backgroundImage = `url(${spell(art)})`; return q; }); } cells.push(c);
    e.addEventListener('pointerenter', () => { g.hovered = i; }); e.addEventListener('pointerleave', () => { if (g.hovered === i) g.hovered = undefined; });
    e.addEventListener('pointerdown', (q) => { if (q.button || g.P.dead) return; /* then it is onlook.js's */ q.preventDefault(); if (!H.dead(i)) g.P.friend = g.P.friend === i ? undefined : i; });
  });
  const icons = (into, list) => { while (into.children.length > list.length) into.lastChild.remove(); list.forEach((q, k) => { let e = into.children[k]; if (!e) { e = make('i', into); make('b', e); make('u', e); } if (e.dataset.a !== String(q.art)) { e.dataset.a = q.art; e.style.backgroundImage = `url(${spell(q.art)})`; } const left = Math.max(0, q.to - g.t), len = q.to - q.from; e.firstChild.style.background = len < 1e5 ? `conic-gradient(#000b ${360 - left / len * 360}deg,#0000 0)` : ''; const s = q.pile || (q.n && !q.bad ? q.n : q.bad && !q.plain && G.endless(q) ? '∞' : q.bare ? '' : left < 60 && q.bad ? Math.ceil(left) : ''); if (e.lastChild.textContent !== String(s)) e.lastChild.textContent = s; e.classList.toggle('magic', !!q.magic); }); };
  // One of those places: empty, or how long it still runs
  const timed = (c, on, t) => { for (const h of c.hots || []) { const q = on && on[h.name], left = q ? q.to - t : 0, key = q ? Math.ceil(left * 5) : ''; if (key === h.was) continue; h.was = key; h.e.classList.toggle('on', !!q); h.e.classList.toggle('late', !!q && left < 3); if (!q) continue; h.bar.style.width = Math.min(1, left / (q.to - q.from)) * 100 + '%'; const s = String(Math.ceil(left)); if (h.n.textContent !== s) h.n.textContent = s; } };
  function update(t) {
    for (const c of cells) {
      const { i } = c, dead = H.dead(i), k = H.share(i), max = H.max(i), come = dead ? 0 : Math.min(1 - k, H.coming(i) / max), l = Object.values(g.on[i]), ward = l.reduce((s, q) => s + (q.left || 0), 0) / max, far = !dead && H.far(i) > 40, ills = i === me ? Object.values(g.P.ills).map((q) => ({ ...q, n: 0, pile: G.pileOf(q), bad: 1 })) : g.ill(i, t).map((art) => ({ art, from: 0, to: 1e6, bad: 1, plain: 1 }));
      const key = [Math.round(k * 200), Math.round(come * 100), Math.round(ward * 100), dead, far, g.P.friend === i, g.hovered === i].join(); if (key !== c.was) {
        c.was = key; c.fill.style.width = k * 100 + '%'; c.lost.style.left = k * 100 + '%'; c.come.style.left = k * 100 + '%'; c.come.style.width = come * 100 + '%'; c.ward.style.width = Math.min(1, ward) * 100 + '%'; const gone = Math.round(max * (1 - k));
        c.gap.textContent = dead ? (i === me && g.P.spared > t ? 'Spirit' : 'Dead') : gone > max * .03 ? '-' + num(gone) : ''; c.e.className = 'one' + (i === me ? ' me' : '') + (dead ? ' dead' : k < .35 ? ' dire' : k < .65 ? ' low' : '') + (far ? ' far' : '') + (g.P.friend === i ? ' chosen' : '') + (g.hovered === i ? ' over' : ''); }
      timed(c, dead ? null : g.on[i], t); if (dead) { icons(c.good, []); icons(c.ills, []); c.e.classList.remove('lift'); continue; }
      const bad = [...ills, ...l.filter((q) => q.bad)]; icons(c.good, l.filter((q) => q.mine && !NAMED.has(q.name))); icons(c.ills, bad.slice(0, 3)); c.e.classList.toggle('lift', bad.some((q) => q.magic));
    }
  }
  g.hovered = undefined; return { own: true, update, aim: () => undefined };
};
})(globalThis.GAME);
