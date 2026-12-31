// What being the tank adds to a fight, for every spec whose role is 'tank' (prot.js) and every boss. Without such a player none of this runs and the boss walks the log's way.
// The boss stands on whoever has the most threat, faces them and follows them, so the player takes him where they like and his cones go where they turn him. His own moves (a blink, a charge, a flight) stay in his file.
// The others keep to the places of the log as they are to the boss, wherever he is now. His swings are rolled here against the player's dodge, parry, block and armor.
//
// What a boss's file says about it: tank: {
//   blows: { 'Khalith': { every: 2, n: 3000 } }  = who hits the tank, by name: how often, how hard before armor. Whoever is in it is led by threat, unless own: true (adds with a will of their own) or led: false.
//   magic: /Rime Slam/ = names armor does nothing against. raw: /Crystal Breaker/ = g's wound() gets these before the tank's armor; all else it gets is what a raider in leather took.
//   heal: 1 = how much of the healing the tank gets here. front: 40 = his cone in front reaches this far, so the others stay out of it.
// } and in sim(): led(t) = false while he goes the log's way though he is up. holds(u, t) = true while he stands and stares (casts() do that by themselves).
// What a boss's file calls: g.base(t) instead of F.at(boss.g, t) = where he stands without his own moves. g.holder(u) = who has enemy u. g.tanks() = the living tanks, the player too. g.tank = null, or
//   hit(u, n, name, { magic, sure }) = a hit on the tank before armor that can be dodged, parried and blocked, free(i, n) = a hit on a raider who shouldn't have him, taunted(u, t) = the last taunt of the player on u.
// What the spec gives back in sim() for it: table() = { miss, dodge, parry, block, crit, crush }, met(how, u) = what became of a swing, armor = what is left of a hit after it, value = what a block takes off, threat() = what all threat is multiplied by.
(function (G) {
'use strict';
const PULL = { melee: 1.1, ranged: 1.3, healer: 1.3, tank: 1.1 }, WALK = 8.5, THEIRS = .75, TANKS = 2.4;
const turn = (a, b, most) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-most, Math.min(most, d)); };

G.tank = (g, b, s, { units, raid, me, calm, F, wound, tell, living, hear, reach }) => {
  const B = G.boss, X = B.tank || {}, L = [], T = { lost: 0, had: 0, all: 0 }, mates = raid.map((_, i) => i).filter((i) => i !== me), any = Math.random;
  const says = (u) => (X.blows || {})[u.name], led = (u) => { const q = says(u); return q && !q.own && q.led !== false && !u.live; };
  const pos = (i) => (i === me ? g.P : g.mates[i]), alive = (i) => (i === me ? !g.P.dead : !g.mates[i].dead), on = (u, k) => { const w = g.wounds[u] && g.wounds[u][k]; return w && w.to > g.t; };
  let th, who, forced, due, busy, shift, pool, casts;
  const there = (u, t) => (u.i ? F.here(u, t) && t >= u.from && b.up(u, t) : !b.away(t) && !(b.high && b.high(u, t)) && !(b.led && !b.led(t)));
  T.reset = () => { th = units.map(() => raid.map(() => 0)); who = units.map(() => me); forced = units.map(() => null); due = units.map(() => 0); L.length = 0; T.taunts = units.map(() => -99); T.lost = T.had = T.all = 0; T.alert = null; busy = -99; pool = 0; T.soak = 0; T.raw = false; shift = raid.map(() => ({ x: 0, z: 0, a: 0, side: 0 })); casts = raid.map(() => 0); for (const u of units) if (u.i && led(u)) u.spot = null;
    // with a second tank, that one has whoever else is led
    const other = mates.find((i) => raid[i].role === 'tank'); for (const u of units) if (u.i && other !== undefined) who[u.i] = other; };
  T.holder = (u = 0) => who[u]; T.threat = (u, i) => th[u][i]; T.top = (u = 0) => Math.max(...th[u]); T.taunted = (u) => T.taunts[u];

  // ---- threat ----
  const add = (u, i, n) => { th[u][i] = Math.max(0, th[u][i] + n); };
  T.mine = (u, n) => { if (n <= 0 || u < 0) return; busy = g.t; add(u, me, n * s.threat()); };
  T.theirs = (i, u, n) => {
    const r = raid[i].role; if (r === 'healer' || g.t < (calm ? 4 : 2)) return; add(u, i, n * (r === 'tank' ? TANKS : THEIRS));
    // who knows better holds back while the tank is at it, and a second tank doesn't take him away
    const most = r === 'tank' ? .85 : calm ? 1 : 0; if (most && who[u] === me && g.t - busy < 6) th[u][i] = Math.min(th[u][i], Math.max(600, th[u][me] * most));
  };
  // Taunt: as much threat as the most hated has, and he comes over for a while at least
  T.taunt = (u, len = 3, equal = true) => { if (equal) th[u][me] = Math.max(th[u][me], T.top(u)); who[u] = me; forced[u] = { i: me, to: g.t + len }; T.taunts[u] = busy = g.t; if (b.grab) b.grab(units[u]); };
  T.give = (u, i, len = 3) => { th[u][i] = Math.max(th[u][i], T.top(u) * 1.02); who[u] = i; forced[u] = { i, to: g.t + len }; };
  const choose = (u, t) => {
    const f = forced[u], l = living(); if (f && t < f.to && alive(f.i)) { who[u] = f.i; return; } forced[u] = null;
    if (!alive(who[u])) who[u] = l.slice().sort((a, c) => th[u][c] - th[u][a])[0] ?? me;
    for (const i of l) if (i !== who[u] && th[u][i] > th[u][who[u]] * PULL[raid[i].role] + 400) who[u] = i;
  };
  const mind = (t, dt) => {
    let off = null; for (const u of units) { if (!says(u) || u.live || !g.up(u) || !there(u, t)) continue; choose(u.i, t); const w = who[u.i]; if (raid[w].role !== 'tank') off = off || u; if (!u.i && t > 2) { T.all += dt; if (raid[w].role === 'tank') T.had += dt; } }
    if (off) { T.lost += dt; T.alert = { u: off.i, i: who[off.i] }; const o = mates.find((i) => raid[i].role === 'tank' && alive(i)); if (T.lost > 5 && o !== undefined) T.give(off.i, o); } else { T.lost = 0; T.alert = null; }
  };

  // ---- where he goes ----
  T.led = (u, t) => !!L[u] && L[u].on;
  T.base = (u, t) => { const q = L[u]; return q && q.on ? { ...F.at(units[u].g, t), x: q.x, z: q.z, f: q.f, d: q.d, v: q.v, h: 1 } : F.at(units[u].g, t); };
  T.move = (t, dt) => {
    for (const u of units) {
      if (!led(u)) continue; if (u.i && !(F.here(u, t) && t >= u.from)) { u.spot = null; L[u.i] = null; continue; }
      let q = L[u.i]; const up = there(u, t) && g.over !== 'won'; if (!q || !up) { const p = u.i || !g.boss || !q ? F.at(u.g, t) : g.boss; q = L[u.i] = { x: p.x, z: p.z, f: p.f, d: p.d || 0, v: 0, on: false }; if (!up) { if (u.i) u.spot = null; continue; } } q.on = true;
      const h = pos(who[u.i]), dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || .01, r = b.size ? b.size(u) : reach, stare = t < 0 || b.holds && b.holds(u, t) || [...b.casts(t), ...F.casts].some((c) => (c.unit || 0) === u.i && t >= c.from && t < c.to && c.to - c.from > .25) || (g.wounds[u.i].stun && g.wounds[u.i].stun.to > t);
      let v = 0; if (!stare) { if (d > r - .6) q.go = true; if (d < r - 2) q.go = false; if (q.go) { v = Math.min(WALK * (b.quick ? b.quick(u) : 1), (d - r + 2.2) / (dt || 1)); const [x, z] = b.keep(q.x + dx / d * v * dt, q.z + dz / d * v * dt, 1.5); q.x = x; q.z = z; } if (d > 1.2) q.f = turn(q.f, Math.atan2(-dz, dx), 5 * dt); }
      q.v = v; q.d += v * dt; if (u.i) u.spot = Object.assign(u.spot || {}, { x: q.x, z: q.z, f: q.f, d: q.d, v: q.v, h: 1, seen: 1 });
    }
  };
  // His own moves may have put him elsewhere: he goes on from there.
  T.settle = (p) => { const q = L[0]; if (q && q.on) { q.x = p.x; q.z = p.z; q.f = p.f; } return p; };

  // ---- the others: where the log has them, moved along with him ----
  T.place = (i, l, t, dt) => {
    const r = raid[i].role, m = shift[i], q = g.boss, o = F.at(units[0].g, t), holds = units.find((u) => says(u) && !u.live && who[u.i] === i && L[u.i] && L[u.i].on); if (t < 0) return l;
    // another tank who has someone stands where they took him
    if (holds && r === 'tank') { m.at = m.at || { x: g.mates[i].x - g.mates[i].ox, z: g.mates[i].z - g.mates[i].oz }; m.x = m.at.x - l.x; m.z = m.at.z - l.z; const e = L[holds.i]; return { ...l, x: m.at.x, z: m.at.z, f: Math.atan2(-(e.z - m.at.z), e.x - m.at.x) }; } m.at = null;
    let x = l.x, z = l.z, f = l.f; const near = r === 'melee' || r === 'tank', on = L[0] && L[0].on && g.over !== 'won';
    if (on) {
      const X0 = l.x - o.x, Z0 = l.z - o.z, d = Math.hypot(X0, Z0);
      if (near && d < reach + 5) { // beside or behind him, as in the log
        const a = Math.atan2(-Z0, X0) - o.f; let c = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(c) < 1.9) c = (c < 0 ? -1 : 1) * (1.9 + (i % 3) * .25); const w = q.f + c; x = q.x + Math.cos(w) * d; z = q.z - Math.sin(w) * d; f = Math.atan2(-(q.z - z), q.x - x); m.gx = x - l.x; m.gz = z - l.z;
      } else {
        const wx = q.x - o.x, wz = q.z - o.z, far = Math.hypot(wx - (m.gx || 0), wz - (m.gz || 0)); if (far > 9) m.go = true; if (m.go) { m.gx = wx; m.gz = wz; if (Math.hypot(m.x - wx, m.z - wz) < .5) m.go = false; }
        // out of his front, but not at once
        if (X.front && t > 3) { const px = l.x + m.x, pz = l.z + m.z, dx = px - q.x, dz = pz - q.z, e = Math.hypot(dx, dz), c = Math.atan2(-dz, dx) - q.f, k = Math.atan2(Math.sin(c), Math.cos(c)); if (e < X.front && Math.abs(k) < .95 && e > 4) { m.late = (m.late || 0) + dt; if (m.late > 1.2) { const w = q.f + (k < 0 ? -1 : 1) * 1.05; m.gx = q.x + Math.cos(w) * e - l.x; m.gz = q.z - Math.sin(w) * e - l.z; m.go = false; } } else m.late = 0; }
        if (Math.hypot(m.x, m.z) > 2) f = Math.atan2(-(q.z - z - m.z), q.x - x - m.x);
      }
    } else m.gx = m.gz = 0;
    const gx = (m.gx || 0) - m.x, gz = (m.gz || 0) - m.z, n = Math.hypot(gx, gz), k = n ? Math.min(1, (near ? 9 : 7) * dt / n) : 0; m.x += gx * k; m.z += gz * k; if (!m.x && !m.z) return { ...l, f };
    const [kx, kz] = b.keep(l.x + m.x, l.z + m.z, 1.5, l); return { ...l, x: kx, z: kz, f };
  };

  // ---- his swings ----
  T.hit = (u, n, name, o = {}) => {
    const c = s.table(u), front = g.facing(u), r = any(); let k = 0; const say = (word, how) => { tell({ me: true, word, name }); s.met(how, u); hear('met', { how, name, u }); return 0; };
    if (g.P.dead || g.over) return 0; n *= .92 + any() * .16; if (on(u, 'demo')) n *= .8; let soak = 0, big = false;
    if (o.magic) { if (any() < .06) return say('Resist', 'miss'); }
    else if (!o.sure) {
      if (r < (k += c.miss)) return say('Miss', 'miss'); if (r < (k += c.dodge)) return say('Dodge', 'dodge'); if (front && r < (k += c.parry)) return say('Parry', 'parry'); if (front && r < (k += c.block)) { soak = s.value; s.met('block', u); hear('met', { how: 'block', name, u }); }
      else if (r < (k += c.crit)) { n *= 2; big = true; } else if (name === 'Melee' && r < k + c.crush) { n *= 1.5; big = true; } }
    if (!soak) hear('met', { how: big ? 'big' : 'hit', name, u }); T.soak = soak; T.raw = true; T.by = u; wound(n, name, big); T.raw = false; T.soak = 0; return n;
  };
  // Somebody without a shield has him
  T.free = (i, n) => { const m = g.mates[i]; if (i === me || m.dead) return; const share = n * .62 / Math.max(3000, raid[i].max || 6400); m.hurt += share; tell({ mate: i, n: Math.round(share * raid[i].max), name: 'Melee', big: true }); if (m.hurt >= 1 || m.hp <= .02) { m.dead = { t: g.t, kept: true }; hear('lostone', { i }); } };
  const swings = (t) => {
    for (const u of units) {
      const q = says(u); if (!q || q.own || u.live || t < .3) continue; const w = who[u.i], e = u.i ? u.spot : g.boss, p = pos(w), r = b.size ? b.size(u) : reach;
      if (!e || !g.up(u) || !there(u, t) || Math.hypot(e.x - p.x, e.z - p.z) > r + 1 || b.holds && b.holds(u, t) || g.wounds[u.i].stun && on(u.i, 'stun') || b.casts(t).some((c) => (c.unit || 0) === u.i && t >= c.from && t < c.to)) { due[u.i] = Math.max(due[u.i], t + .35); continue; }
      if (t < due[u.i]) continue; due[u.i] = t + q.every * (.95 + any() * .1) * (on(u.i, 'clap') ? 1.2 : 1); if (w === me) T.hit(u.i, q.n * (b.rage ? b.rage(u, t) : 1), 'Melee'); else if (raid[w].role !== 'tank') T.free(w, q.n);
    }
  };
  // The healers have the tank. What they can give lasts for a tank who does their part: it is worked out from how hard this boss hits.
  const HEAL = { Priest: 'Greater Heal', Paladin: 'Flash of Light', Druid: 'Healing Touch', Shaman: 'Healing Wave' }, hard = Object.values(X.blows || {}).filter((q) => !q.own).reduce((n, q) => Math.max(n, q.n / q.every), 1200);
  const healers = mates.filter((i) => raid[i].role === 'healer'), RATE = 240 + hard * .22 * (X.heal || 1);
  const heals = (t, dt) => {
    const P = g.P; pool = Math.min(7000, (t < 0 ? 7000 : pool) + RATE * dt * (healers.length ? healers.filter(alive).length / healers.length : 0)); if (P.dead || t < 0) return; if (b.busy && b.busy(t)) return;
    for (const i of healers) {
      if (!alive(i) || g.mates[i].root > t) continue; const low = P.hp / P.max; if (t < casts[i]) continue; if (casts[i] && low < .93) { const n = Math.min((low < .5 ? 2100 : 1100) * (.9 + any() * .2), Math.max(250, pool)); pool -= n; g.heal(n, HEAL[raid[i].cls], raid[i].name); casts[i] = 0; } if (!casts[i]) { if (P.hp / P.max < .93) casts[i] = t + (low < .5 ? 1.5 : 2.4) + any() * .6; else casts[i] = 0; } else casts[i] = 0;
    }
  };
  T.tick = (t, dt) => { mind(t, dt); swings(t); heals(t, dt); };
  return T;
};
})(globalThis.GAME);
