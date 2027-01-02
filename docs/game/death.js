// The player's death: the skull on the killing hit and blood (fall), and a second later, at the right, what killed them, how they did (marks) and their last 10 seconds (R.deathRows and R.doom of ../replay/deaths.js).
// The fight goes on, onlook.js has the camera. Only when the whole raid is down (begin), as in the replays: a held blow, slow motion and WASTED, with the same report. The buttons are boot.js's and are there at once.
(function (G) {
'use strict';
const R = REPLAY, { cl, ease, lerp, hash } = R, BACK = 10, ROW = 25, HEAD = 100, MARKS = 47, AFTER = .9 /* seconds from the blow to the report */, stage = document.getElementById('stage'), fmt = (n) => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
// grade = grade.js's, mechanics() = what avoid.js says
G.death = (g, view, hud, grade, mechanics) => {
  const { units } = g.F, still = matchMedia('(prefers-reduced-motion:reduce)').matches, waste = el('div', '', el('b', '', 'WASTED')), box = el('section'), c = document.getElementById('over').getContext('2d'); waste.id = 'wasted'; waste.setAttribute('aria-hidden', 'true'); box.id = 'deaths'; box.setAttribute('aria-label', 'Death report');
  document.getElementById('shade').before(waste, box);
  // everything that hurt or healed the player, newest last: { t, name, by, n: below 0 for a hit, x: 1, h: the health it left }
  let rows = [], d = null /* the death */, w = null /* the wipe */, parts = [], shown = 0, blood = null, facts = null /* the line of marks */, told = 0, open = false;
  g.hears.push((kind, o) => { if (kind === 'reset' || kind === 'again') return clear(); if (kind !== 'hurt' && kind !== 'heal') return; rows.push({ t: g.t, name: o.name, by: o.by || (kind === 'hurt' ? units[0].name : ''), n: kind === 'hurt' ? -Math.round(o.n) : Math.round(o.n), x: 1, h: g.P.hp / g.P.max }); while (rows.length && rows[0].t < g.t - BACK - 1) rows.shift(); });
  function clear() { rows = []; if (!d) return; if (w) view.look.dist = view.look.d = w.dist; d = w = null; g.veil = 1; stage.classList.remove('dead'); waste.className = ''; close(); if (blood) for (const m of blood) m.visible = false; }

  const icon = (name) => { const e = el('i'), u = hud.picture(name); if (u) e.style.backgroundImage = `url(${u})`; else { e.className = 'none'; e.textContent = '?'; } return e; }, minus = (n) => el('b', 'bad', '−' + fmt(n)), plus = (n) => el('b', 'good', '+' + fmt(n));
  const close = () => { open = false; box.classList.remove('on'); };
  // How the player did up to their death: [name, what, class]
  function marks() {
    const s = Math.max(1, d.t), M = G.spec.meter, n = M && M.mine ? M.mine(g) : g.done[g.me], q = grade.shown && grade.shown(), m = mechanics(), of = (x, name) => (x ? [name, el('b', 'q-' + WDW.letter(x.score), WDW.letter(x.score), el('small', '', String(Math.round(x.score))))] : null);
    return [of(q, 'Grade'), of(m, 'Mechanics'), [M && M.word === 'healing' ? 'Healing/s' : 'Damage/s', el('b', '', fmt(n / s))], ['Lived', el('b', '', `${Math.floor(d.t / 60)}:${String(Math.floor(d.t % 60)).padStart(2, '0')}`)]].filter(Boolean);
  }
  const tell = () => facts.replaceChildren(...marks().map(([name, what]) => el('div', '', what, el('span', '', name))));
  function build() {
    const { kill, before } = d, took = before.reduce((s, r) => s + Math.max(0, -r.n), -kill.n), got = before.reduce((s, r) => s + Math.max(0, r.n), 0);
    // down to the boss's frame if that is below it, else to the meter; on a small screen the fight needs the room
    const top = 58, small = innerWidth <= 760, rect = (id) => document.getElementById(id).getBoundingClientRect(), boss = rect('target'), low = small ? 0 : !w && boss.height && boss.right > innerWidth - 340 ? Math.min(boss.top, rect('meter').top) - 10 : rect('meter').top - 10, most = cl(Math.floor((low - top - HEAD - MARKS) / ROW), 0, 15);
    const head = el('header', '', icon(kill.name), el('p', '', 'Killed by'), el('h2', '', kill.name), el('p', '', minus(-kill.n), '  ' + kill.by), el('div', 'sum', el('span', '', `Last ${BACK} seconds`), el('span', '', minus(took), '  ', ...(got ? [plus(got)] : []))));
    facts = el('div', 'marks'); tell(); told = d.s;
    const list = el('ol', '', ...(most < 2 ? [] : R.deathRows(before, most)).map((q) => {
      if (q.rest) return el('li', '', el('time'), el('span'), el('span', '', `${q.rest} smaller`), el('span', '', ...(q.took ? [minus(q.took)] : []), ' ', ...(q.got ? [plus(q.got)] : [])));
      const bar = el('u'); bar.style.width = cl(q.h * 100, 0, 100) + '%'; return el('li', q.n < 0 ? 'dmg' : 'heal', bar, el('time', '', d.t - q.t < .05 ? '0.0' : '−' + (d.t - q.t).toFixed(1)), icon(q.name), el('span', '', q.name + (q.x > 1 ? ` ×${q.x}` : ''), ' ', el('small', '', q.by === kill.by ? '' : q.by)), q.n < 0 ? minus(-q.n) : plus(q.n)); }));
    box.replaceChildren(head, facts, list); box.style.top = top + 'px'; parts = [head, facts, ...list.children]; shown = 0; open = d.s; box.classList.add('on');
  }
  function gore() {
    if (!blood) { const T = THREE; blood = []; for (let j = 0; j < 8; j++) { const map = new T.CanvasTexture(g.F.splat(j % 5, '#c4141c')); map.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 2; view.scene.add(m); blood.push(m); } }
    const P = g.P; blood.forEach((m, j) => { const a = j * .9 + hash(j + d.t) * .8, far = j ? 2.6 + hash(j * 3 + d.t) * 2 : 0, x = P.x + Math.cos(a) * far, z = P.z + Math.sin(a) * far; m.position.set(x, G.ground(x, z) + .06 + j * .004, z); m.rotation.y = a * 7; m.size = j ? .4 + hash(j + d.t * 1.7) * .7 : 3; m.visible = true; });
  }
  return {
    get on() { return !!w; }, get fallen() { return !!d; },
    // For the report at the end (ending.js): the blow and at most so many rows of what came before it
    report: (most) => (d ? { kill: d.kill, t: d.t, back: BACK, took: d.before.reduce((s, r) => s + Math.max(0, -r.n), -d.kill.n), got: d.before.reduce((s, r) => s + Math.max(0, r.n), 0), rows: R.deathRows(d.before, most) } : null),
    fall() {
      const t = g.P.dead.t, kill = rows.pop() || { t, name: g.P.dead.by || '', by: units[0].name, n: 0, x: 1, h: 0 }; d = { s: 0, t, kill, before: rows.slice().reverse().filter((r) => r.t >= t - BACK) };
      g.went.length = 0; g.floats = g.floats.filter((f) => !f.me); try { gore(); } catch (e) { console.error(e); }
    },
    // at = where the last one fell
    begin(at) {
      const L = view.look, b = g.state(units[0], g.t), seen = g.up(units[0]); w = { s: 0, dist: L.dist, yaw: L.yaw, pitch: L.pitch, d: L.d, to: seen ? Math.atan2(-(b.z - at.z), b.x - at.x) : L.yaw, near: seen && Math.hypot(b.x - at.x, b.z - at.z) < G.boss.reach + 1.5 };
      stage.classList.add('dead'); waste.className = 'on'; if (open === false) build();
    },
    // How fast the fight goes on around the body: nearly still for the blow, slow, then on as before.
    pace() { if (!w) return 1; const s = w.s; return s < .22 ? .06 : s < 2.6 ? lerp(.06, .42, ease((s - .22) / .4)) : lerp(.42, 1, ease((s - 2.6) / .7)); },
    // `dt` is real time. The camera comes down from the side that has whoever did it behind the body.
    update(dt) {
      if (!d) return; d.s += dt; if (blood) for (const m of blood) { const s = d.s, k = s >= .3 ? 1 : ease(s / .16) * (1 + .22 * Math.sin(cl((s - .1) / .2) * Math.PI)); m.scale.setScalar(Math.max(.01, m.size * k)); }
      if (!w && g.over) { if (open !== false) close(); } else if (open === false && d.s > AFTER) build(); // a win has its own card
      if (open !== false) { const n = Math.floor((d.s - open) / .05) + 1; if (n > shown) { shown = n; parts.forEach((p, j) => p.classList.toggle('in', j < n)); } if (d.s - told > .5) { told = d.s; tell(); } }
      if (!w) return; w.s += dt; const s = w.s, L = view.look, k = ease((s - .15) / 1.3); if (w.near) g.veil = 1 - .75 * k; // she would hide the body
      if (!still) { L.yaw = R.turn(w.yaw, w.to, k) + (Math.sin(s * .6) * .1 + s * .012) * k; L.pitch = lerp(w.pitch, .5, k); L.dist = L.d = lerp(w.d, 13 - 2 * ease(s / 4), k); }
    },
    // The blow itself, over the body: skull, picture and number, drawn after the other numbers.
    draw() {
      if (!d || d.s > 4) return; const s = d.s, P = g.P, z = cl(innerHeight * .075, 38, 74), [x0, y0] = view.proj(P.x, P.y + 2.2, P.z), y = Math.max(y0 - 24 - Math.min(s, 1.5) * 22, z * 2), tx = '−' + fmt(-d.kill.n), big = z * (still ? 1 : 1 + .95 * (1 - ease(s / .16))), x = x0 + z * .9 + (still || s > .5 ? 0 : Math.sin(s * 75) * 9 * (1 - s / .5)), w = tx.length * z * .27, pic = hud.image(d.kill.name);
      c.save(); c.globalAlpha = cl((4 - s) * 2.2); if (pic) { c.fillStyle = '#04070d'; c.fillRect(x - w - z - 2, y - z * .8 - 2, z * .85 + 4, z * .85 + 4); c.drawImage(pic, x - w - z, y - z * .8, z * .85, z * .85); } R.doom(c, x - w - z * 2.05, y - z * .36, z, still ? 9 : s);
      c.font = `700 ${big}px Philosopher,Georgia,serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#04070ddd'; c.strokeText(tx, x, y); c.fillStyle = s < .1 && !still ? '#fff' : '#ff3b2a'; c.fillText(tx, x, y); c.restore();
    },
  };
};
})(globalThis.GAME);
