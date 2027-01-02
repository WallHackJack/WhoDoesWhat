// After the player's death the fight goes on, and one watches it: the camera stays on them for some seconds, then glides over to the nearest raider who lives, and from them to the next once they have died too.
// A click in the raid frames goes to whoever it is on; to the place where they died if they have, and there it stays until the next click.
// Too far for a glide: it fades to black and back. A click, or Tab, goes to the next one right away (right button, Shift+Tab: the one before). The player's own bars are away meanwhile (.down in death.css).
// The fight knows nothing of this; only the camera does (view.eye). When the whole raid is down, death.js takes over where the last one fell.
// G.onlook(g, view, { again(), back(), busy() = leave the camera's direction alone }) gives { on, update(dt), next(way), last() = where the last one fell, redo() = what the button that goes back says }.
(function (G) {
'use strict';
const R = REPLAY, { ease, lerp } = R, STAY = 4.5, GLIDE = 1.9, FAR = 45, DARK = .45; // seconds on whoever has died, seconds of a glide, how many yards are too many for one, seconds until all is black
G.onlook = (g, view, { again, back, busy }) => {
  const { me } = g, { raid, units } = g.F, stage = document.getElementById('stage'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, make = (tag, into, id) => { const e = document.createElement(tag); if (id) e.id = id; into.append(e); return e; };
  const dark = make('div', stage, 'blackout'), box = make('div', stage, 'onlook'), title = make('b', box), line = make('p', box), row = make('div', box); box.hidden = true; box.setAttribute('role', 'status');
  const press = (f, main) => { const b = make('button', row); b.type = 'button'; if (main) b.className = 'main'; b.addEventListener('click', () => { b.blur(); f(); }); return b; }, redo = press(back, true); press(again).textContent = 'Again';
  let o = null, said = ''; // who = on whom, s = for how long, go = { from, k, yaw } while it glides, fade = { who, s } while it goes dark
  const dead = (i) => (i === me ? g.P.dead : g.mates[i].dead), spot = (i) => { const p = i === me ? g.P : g.mates[i]; return { x: p.x, y: i === me ? p.y : G.ground(p.x, p.z), z: p.z }; }, apart = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  const clear = () => { if (!o) return; o = null; edge(-1); view.eye = null; said = ''; box.hidden = true; dark.className = ''; stage.classList.remove('down'); };
  g.hears.push((kind) => { if (kind === 'reset' || kind === 'again') clear(); });
  // Whoever is watched has a white edge in the raid frames (data-eye: hud.js and frames.js write their classes anew all the time).
  const raids = document.getElementById('raid'), cell = (i) => raids.querySelector(`[data-raider="${i}"]`); let seen = -1;
  const edge = (i) => { if (i === seen) return; for (const e of raids.querySelectorAll('[data-eye]')) delete e.dataset.eye; seen = i; const e = i >= 0 && cell(i); if (e) e.dataset.eye = ''; };
  raids.addEventListener('pointerdown', (e) => { const c = e.target.closest('[data-raider]'); if (e.button || !c || !o || g.over || stage.classList.contains('paused')) return; e.preventDefault(); const i = +c.dataset.raider; goes(i); o.held = !!dead(i); });
  const goes = (i) => { o.held = false; if (i === o.who && !o.fade) return; const at = view.eye || spot(o.who); if (still || apart(at, spot(i)) > FAR) { o.fade = { who: i, s: 0 }; dark.className = 'on'; } else { o.fade = null; dark.className = ''; o.who = i; o.s = 0; o.fell = false; o.go = { from: at, k: 0, yaw: view.look.yaw }; } };
  const lives = () => raid.map((_, i) => i).filter((i) => i !== me && !dead(i)), last = () => { let i = me; if (!lives().length) for (const m of g.mates) if (m.i !== me && m.dead && m.dead.t > dead(i).t) i = m.i; return i; };
  const redoes = () => (g.P.dead && g.t - g.P.dead.t > 3 ? 'Back before my death' : 'Back 6 seconds');
  // towards the boss, from behind whom one watches
  const yaw = (p) => { const u = units[0], b = g.up(u) && g.state(u, g.t); return b && apart(b, p) > 3 ? Math.atan2(-(b.z - p.z), b.x - p.x) : null; };
  const clock = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
  function words() {
    const now = o.fade ? o.fade.who : o.who, who = raid[now], key = now + '|' + !!dead(now) + o.held + redoes(); if (key === said) return; said = key;
    if (raids.classList.contains('heal')) box.style.bottom = `${Math.round(innerHeight - raids.getBoundingClientRect().top + 10)}px`; /* a healer's frames are in the middle: over them */
    redo.textContent = redoes();
    title.textContent = now === me ? 'You died' : who.name; title.style.color = now === me ? '' : who.color; line.textContent = now === me ? g.P.dead.by ? `Killed by ${g.P.dead.by}` : '' : dead(now) ? `${dead(now).by ? `Killed by ${dead(now).by}` : 'Died'} at ${clock(dead(now).t)}` : 'Watching. Click for the next raider';
  }
  return {
    get on() { return !!o && !g.over; }, redo: redoes,
    last() { const i = last(); if (i !== o.who || o.fade) goes(i); return spot(i); },
    next(way) { if (!o) return; const l = g.H.order.filter((i) => i !== me && !dead(i)), now = o.fade ? o.fade.who : o.who, all = g.H.order, n = all.length; for (let k = 1, i = all.indexOf(now); k <= n; k++) { const j = all[(i + way * k + n * k) % n]; if (l.includes(j)) { if (j !== now) goes(j); return; } } },
    update(dt) {
      if (!g.P.dead) return; if (!o) { o = { who: me, s: 0, fell: true, held: false, go: null, fade: null }; stage.classList.add('down'); }
      box.hidden = !!g.over; o.s += dt; edge(g.over ? -1 : o.fade ? o.fade.who : o.who); if (o.held && !o.fade && !dead(o.who)) o.held = o.fell = false; // raised again
      if (o.fade) { o.fade.s += dt; if (o.fade.s >= DARK) { const i = o.fade.who, p = view.eye = spot(i), a = yaw(p); o.who = i; o.s = 0; o.fell = false; o.go = o.fade = null; Object.assign(view.look, p); if (a !== null && !busy()) view.look.yaw = a; dark.className = ''; } }
      else if (!o.fell && dead(o.who)) { o.fell = true; o.s = 0; }
      else if (o.fell && !o.held && o.s > STAY && g.over !== 'lost') { const at = spot(o.who), l = lives().sort((a, b) => apart(spot(a), at) - apart(spot(b), at)); if (l.length) goes(l[0]); }
      const p = spot(o.who); if (o.go) { const q = o.go; q.k = Math.min(1, q.k + dt / GLIDE); const k = ease(q.k); view.eye = { x: lerp(q.from.x, p.x, k), y: lerp(q.from.y, p.y, k), z: lerp(q.from.z, p.z, k) }; if (busy()) q.yaw = null; const a = yaw(p); if (q.yaw !== null && a !== null) view.look.yaw = R.turn(q.yaw, a, k); if (q.k >= 1) o.go = null; } else view.eye = p;
      if (!g.over) words();
    },
  };
};
})(globalThis.GAME);
