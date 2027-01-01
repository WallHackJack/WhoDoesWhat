// Casts, channels and the player's cast bar for every spec that has them. A spec names this file in its `files` and ends its sim(g, s) with `return G.caster(g, s, rules)`, rules = what it would have given back itself.
//
// An ability can have (each a value or a function of g):
//   cast: seconds, 0 = at once. channel: { time, ticks }: it goes off at the start, then tick(g, n) for each tick, n from 1. moves: running doesn't stop it.
//   begin(g, c) as it starts, cut(g, c) if it is stopped short. When a cast is through, use() gets its target back even if the player has chosen another one since.
//   What can be pressed during a cast: only what has gcd: false. Another spell cuts a channel short.
// rules can have: still(c) = a reason to stop this cast or ''. calm(name) = the share of hits taken that leave this cast alone. haste() makes casts quicker too.
// P.casting = { name, from, to, time, channel, on, foe } meanwhile. g.spans = [{ name, from, to, channel }]: every cast that went off and every channel that ended. g.casted = the last cast that went off.
// g.stop() = stop casting (true if there was something to stop). g.castTime(a) = seconds now. Others hear 'casting' and 'cut' (g.hears).
// Mana comes back through the spec's powers: gain: G.regen({ spirit, share, flat }) = spirit a second, only `share` of it for five seconds after something was paid for, and flat always.
(function (G) {
'use strict';
const EARLY = .45, PUSH = .5, of = (v, ...l) => (typeof v === 'function' ? v(...l) : v || 0);
G.regen = ({ spirit = 0, share = 0, flat = 0 }) => (P, t) => of(flat, P, t) + of(spirit, P, t) * (t - P.spent < 5 ? of(share, P, t) : 1);
G.caster = (g, s, rules) => {
<<<<<<< HEAD
  const all = G.ABILITIES, haste = () => (rules.haste ? rules.haste() : 1) * (g.hasty ? g.hasty() : 1), time = (a) => of(a.cast, g) / haste(), moving = (P) => P.going || P.air || !!P.pushed || !!P.run, takes = (a) => !!a.channel || time(a) > 0; let last = null;
=======
  const all = G.ABILITIES, haste = () => (rules.haste ? rules.haste() : 1) * g.hurry(), time = (a) => of(a.cast, g) / haste(), moving = (P) => P.going || P.air || !!P.pushed || !!P.run, takes = (a) => !!a.channel || time(a) > 0; let last = null;
>>>>>>> origin/main
  for (const n in all) { const a = all[n]; if (!a.use) a.use = () => 0; if ((a.cast || a.channel) && !a.says) a.says = () => (a.channel ? `Channeled (${+(of(a.channel, g).time / haste()).toFixed(1)} sec)` : time(a) > 0 ? `${+time(a).toFixed(2)} sec cast` : 'Instant'); }
  const tell = (kind, o) => { for (const f of g.hears) f(kind, o); }, end = (c, bad) => { const P = g.P; P.casting = null; P.busy = 0; last = { ...c, at: g.now, bad }; };
  const stop = (why = 'Interrupted') => { const c = g.P.casting; if (!c) return false; end(c, c.channel && why === 'Interrupted' ? '' : why); if (c.channel) g.spans.push({ name: c.name, from: c.from, to: g.t, channel: true }); else g.P.gcd = Math.min(g.P.gcd, g.t); if (c.a.cut) c.a.cut(g, c); tell('cut', { name: c.name, channel: c.channel, why }); return true; };
  g.stop = stop; g.castTime = time; g.spans = [];
  // ---- the cast bar ----
  let e = null, was = '';
  g.castbar = (picture) => {
    if (!e) { e = document.createElement('div'); e.id = 'mycast'; e.innerHTML = '<i></i><div><s></s><u></u><p></p><em></em></div>'; document.getElementById('hud').append(e); }
    const c = g.P.dead ? null : g.P.casting, q = c || (last && g.now - last.at < .5 && g.now >= last.at ? last : null); e.style.opacity = c ? 1 : q ? 1 - (g.now - q.at) * 2 : 0; if (!q) return;
    const left = Math.max(0, q.to - g.t), k = c ? Math.min(1, c.channel ? left / c.time : 1 - left / c.time) : q.channel && !q.bad ? 0 : 1, [bar, spark, text, sec] = e.lastChild.children;
    if (was !== q.name) { was = q.name; const u = picture(q.name); e.firstChild.style.backgroundImage = u ? `url(${u})` : ''; } e.className = q.bad ? 'bad' : c ? (c.channel ? 'channel' : '') : 'done'; bar.style.width = spark.style.left = k * 100 + '%'; text.textContent = q.bad || q.name; sec.textContent = c ? left.toFixed(1) : '';
  };
  return {
    ...rules,
    reset(P) { P.casting = null; P.spent = -99; P.going = false; g.spans.length = 0; g.casted = last = null; if (rules.reset) rules.reset(P); },
    why(a, on) {
      const P = g.P, c = P.casting; if (c && (a.gcd !== false || takes(a)) && (!c.channel || a.name === c.name || c.to - g.t < EARLY)) return c.to - g.t < EARLY ? ' ' : 'Another action is in progress';
      if (!a.moves && takes(a) && moving(P)) return "Can't do that while moving"; return rules.why ? rules.why(a, on) : '';
    },
    press(a, on) {
      if (rules.press && rules.press(a, on)) return true; const P = g.P, t = g.t; if (P.casting && (a.gcd !== false || takes(a))) stop();
      if (a.channel) { const h = of(a.channel, g), len = h.time / haste(); g.fire(a, on); const c = P.casting = { name: a.name, a, on, foe: P.foe, from: t, to: t + len, time: len, channel: true, ticks: h.ticks, every: len / h.ticks, n: 0 }; P.busy = c.to; if (a.begin) a.begin(g, c); tell('casting', c); return true; }
      const len = time(a); if (!(len > 0)) return false;
      const c = P.casting = { name: a.name, a, on, foe: P.foe, from: t, to: t + len, time: len, channel: false }; P.busy = c.to; if (a.gcd !== false) P.gcd = t + (a.gcd || g.gcd()); if (a.foe && !a.hush) P.stealth = false; if (a.begin) a.begin(g, c); tell('casting', c); return true;
    },
    paid(a) { if (g.paid > 0 && g.kind(a) === 'mana') g.P.spent = g.t; if (rules.paid) rules.paid(a); },
    moved(own) { const P = g.P, c = P.casting; P.going = own > .1; if (c && !c.a.moves && moving(P)) stop(); if (rules.moved) rules.moved(own); },
    // A hit holds a cast up by half a second and costs a channel a quarter. Damage over time does neither.
    guard(n, by) {
      if (rules.guard) n = rules.guard(n, by); const P = g.P, c = P.casting; if (n < 1 || !c || P.ills[by] || Math.random() < (rules.calm ? rules.calm(c.name) : 0)) return n;
      if (c.channel) c.to -= c.time / 4; else c.to = Math.min(g.t + c.time, c.to + PUSH); P.busy = c.to; return n;
    },
    tick(t, dt) {
      const P = g.P, c = P.casting;
      const gone = c && rules.still && rules.still(c); if (c && c.a.foe && !g.up(g.F.units[c.foe])) stop('Your target is gone'); else if (gone) stop(gone);
      else if (c && c.channel) { while (P.casting === c && c.n < c.ticks && t >= c.from + (c.n + 1) * c.every - .001 && c.from + (c.n + 1) * c.every <= c.to + .02) { c.n++; const foe = P.foe; P.foe = c.foe; if (c.a.tick) c.a.tick(g, c.n, c); P.foe = foe; } if (P.casting === c && t >= c.to) { end(c, ''); g.spans.push({ name: c.name, from: c.from, to: t, channel: true }); } }
      else if (c && t >= c.to) {
        const no = g.cost(c.a) > P[g.kind(c.a)] ? `Not enough ${g.kind(c.a)}` : ''; if (no) { stop(no); g.error = { s: no, at: performance.now() }; }
        else { end(c, ''); g.casted = c; g.spans.push({ name: c.name, from: c.from, to: t, channel: false }); const foe = P.foe; P.foe = c.foe; g.fire(c.a, c.on, false); if (foe !== c.foe && foe >= 0) P.foe = foe; g.act(); }
      }
      if (rules.tick) rules.tick(t, dt);
    },
  };
};
})(globalThis.GAME = globalThis.GAME || {});
