// What being the tank adds to a fight, for every spec whose role is 'tank' (prot.js) and every boss. Without such a player none of this runs and the boss walks the log's way.
// The boss stands on whoever has the most threat, faces them and follows them, so the player takes him where they like and his cones go where they turn him. His own moves (a blink, a charge, a flight) stay in his file.
// The others keep to the places of the log as they are to the boss, wherever he is now. His swings are rolled here against the player's dodge, parry, block and armor.
//
// What a boss's file says about it: tank: {
//   blows: { 'Khalith': { every: 2, n: 3000 } }  = who hits the tank, by name: how often, how hard before armor. Whoever is in it is led by threat, unless own: true (adds with a will of their own) or led: false.
//   slams: { 'Rime Slam': { by: 'Chillhowl', every: 10, n: 2605, magic: true, first: 6 } } (name: if two do the same) = what else falls on whoever has him, every so many seconds.
//   magic: /Rime Slam/ = names armor does nothing against. raw: /Crystal Breaker/ = g's wound() gets these before the tank's armor; all else it gets is what a raider in leather took.
//   In sim(): soft(u) = how many times as hard his weapons hit just now (armor torn open). caught(i) = raider i can't be hit or followed just now (in a web). fast(u) = he swings that much faster. grab(u) = the player taunted an add.
//   swapped(u) = another tank is meant to have him just now, so that time isn't held against the player.
//   lies: true = when he is away he lies where he fell. mine(u) = the file moves u.spot itself while u isn't up, home(u, t) = where the log has u, if F.at doesn't say it.
//   flank: [1.3, 1.85] = the raid stands this far off his nose, in radians, for one whose tail hits too.
//   heal: 1 = how much of the healing the tank gets here. front: 40 = his cone in front reaches this far, so the others stay out of it.
// } and in sim(): led(t) = false while he goes the log's way though he is up. holds(u, t) = true while he stands and stares (casts() do that by themselves).
// What a boss's file calls: g.base(t) instead of F.at(boss.g, t) = where he stands without his own moves. g.holder(u) = who has enemy u. g.tanks() = the living tanks, the player too. g.tank = null, or
//   swap(u, i) = tank i takes u over now (a debuff), hit(u, n, name, { magic, sure }) = a hit on the tank before armor that can be dodged, parried and blocked, free(i, n) = a hit on a raider who shouldn't have him, sweep(name, angle, yards, share) = what his cone in front takes off everybody else in it, burn(i, share, name) = the same for one, lose(u) = whoever has him loses all threat, taunted(u, t) = the last taunt of the player on u.
// What the spec gives back in sim() for it: table() = { miss, dodge, parry, block, crit, crush }, met(how, u) = what became of a swing, armor = what is left of a hit after it, value = what a block takes off, threat() = what all threat is multiplied by, tended = how many times as much healing as a warrior with a shield gets (1).
(function (G) {
'use strict';
const PULL = { melee: 1.1, ranged: 1.3, healer: 1.3, tank: 1.1 }, WALK = 8.5, THEIRS = .75, TANKS = 2.4;
const turn = (a, b, most) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-most, Math.min(most, d)); };

G.tank = (g, b, s, { units, raid, me, F, wound, tell, living, hear, reach }) => {
  const B = G.boss, X = B.tank || {}, M = Math.max(0, units.findIndex((u) => (X.blows || {})[u.name] && !u.live)), // the one the raid's places go by
    L = [], T = { lost: 0, had: 0, all: 0, spoilt: 0, fell: 0 }, mates = raid.map((_, i) => i).filter((i) => i !== me), any = Math.random;
  const says = (u) => (X.blows || {})[u.name], led = (u) => { const q = says(u); return q && !q.own && q.led !== false && !u.live; };
  const pos = (i) => (i === me ? g.P : g.mates[i]), alive = (i) => (i === me ? !g.P.dead : !g.mates[i].dead) && !(b.caught && b.caught(i)), on = (u, k) => { const w = g.wounds[u] && g.wounds[u][k]; return w && w.to > g.t; };
  let wiped, born, th, who, forced, due, busy, shift, pool, casts, slams;
  const there = (u, t) => (u.i ? F.here(u, t) && t >= u.from && b.up(u, t) : (b.lies || !b.away(t)) && !(b.high && b.high(u, t)) && !(b.led && !b.led(t)));
  T.reset = () => { wiped = units.map(() => -99); th = units.map(() => raid.map(() => 0)); who = units.map(() => me); born = units.map(() => null); forced = units.map(() => null); due = units.map(() => 0); slams = Object.entries(X.slams || {}).map(([name, q]) => ({ ...q, name: q.name || name, next: q.first ?? q.every * .7 })); L.length = 0; T.taunts = units.map(() => -99); T.lost = T.had = T.all = T.spoilt = T.fell = 0; T.alert = null; busy = -99; pool = 0; T.soak = 0; T.raw = false; shift = raid.map(() => ({ x: 0, z: 0, a: 0, side: 0 })); casts = raid.map(() => 0); for (const u of units) if (u.i && led(u)) u.spot = null;
    // with a second tank, that one has whoever else is led
    const other = mates.find((i) => raid[i].role === 'tank'); for (const u of units) if (u.i && u.i !== M && other !== undefined) who[u.i] = other; };
  T.holder = (u = M) => who[u]; T.threat = (u, i) => th[u][i]; T.top = (u = M) => Math.max(...th[u]); T.taunted = (u) => T.taunts[u];

  // ---- threat ----
  const add = (u, i, n) => { th[u][i] = Math.max(0, th[u][i] + n); };
  T.mine = (u, n) => { if (n <= 0 || u < 0) return; busy = g.t; add(u, me, n * s.threat()); };
  T.theirs = (i, u, n) => {
    const r = raid[i].role; if (born[u] === null) born[u] = g.t; if (r === 'healer' || g.t < Math.max(0, born[u]) + (g.flawless ? 4 : 2)) return; add(u, i, n * (r === 'tank' ? TANKS : THEIRS));
    // who knows better holds back while the tank is at it, and a second tank doesn't take him away
    const most = r === 'tank' ? .85 : g.flawless ? 1 : 0; const has = who[u]; if (most && has !== i && (has === me ? g.t - busy < 6 : raid[has].role === 'tank' && g.flawless)) th[u][i] = Math.min(th[u][i], Math.max(has === me ? 600 : 380, th[u][has] * most));
  };
  // Taunt: as much threat as the most hated has, and he comes over for a while at least
  T.taunt = (u, len = 3, equal = true) => { if (equal) th[u][me] = Math.max(th[u][me], T.top(u)); who[u] = me; forced[u] = { i: me, to: g.t + len }; T.taunts[u] = busy = g.t; if (b.grab) b.grab(units[u]); };
  T.give = (u, i, len = 3) => { th[u][i] = Math.max(th[u][i], T.top(u) * 1.02); who[u] = i; forced[u] = { i, to: g.t + len }; };
  // Two tanks change over because of what a boss's blow left on one: no grade is lost while the other has him.
  T.swap = (u, i) => { T.give(u, i, 6); wiped[u] = g.t; if (i === me) busy = g.t; };
  // His threat is wiped (a boss's own move): he turns to the most hated of the others until somebody taunts. Another tank does after two seconds, and neither that nor the player's way back costs any grade.
  T.lose = (u = M) => { const t = g.t; if (t - wiped[u] < 1) return; wiped[u] = t; const w = who[u], l = mates.filter((i) => alive(i) && i !== w && raid[i].role !== 'tank').sort((a, c) => th[u][c] - th[u][a]); th[u][w] = 0; for (const i of mates) if (raid[i].role === 'tank') th[u][i] = 0; forced[u] = null; if (l.length) { who[u] = l[0]; th[u][l[0]] = Math.max(th[u][l[0]], 1500); } hear('wiped', { u, i: who[u] }); };
  const choose = (u, t) => {
    const f = forced[u], l = living().filter(alive); if (f && t < f.to && alive(f.i)) { who[u] = f.i; return; } forced[u] = null;
    if (!alive(who[u])) who[u] = l.slice().sort((a, c) => th[u][c] - th[u][a])[0] ?? me;
    for (const i of l) if (i !== who[u] && th[u][i] > th[u][who[u]] * PULL[raid[i].role] + 400) who[u] = i;
  };
  const mind = (t, dt) => {
    let off = null; for (const u of units) { if (!says(u) || u.live || !g.up(u) || !there(u, t)) continue; choose(u.i, t); const w = who[u.i]; if (raid[w].role !== 'tank') off = off || u; if (u.i === M && t > 2 && !g.P.dead && !(b.swapped && b.swapped(u)) && !(who[M] !== me && (t - wiped[M] < 12 || wiped[M] > 0 && raid[who[M]].role === 'tank'))) { T.all += dt; if (w === me) T.had += dt; } }
    if (off) { T.lost += dt; T.alert = { u: off.i, i: who[off.i] }; const o = mates.find((i) => raid[i].role === 'tank' && alive(i)); if (T.lost > (t - wiped[off.i] < 12 ? 2 : 5) && o !== undefined) T.give(off.i, o); } else { T.lost = 0; T.alert = null; }
  };

  // ---- where he goes ----
  T.led = (u, t) => !!L[u] && L[u].on;
  T.base = (u, t) => { const q = L[u]; if (q && !q.on && q.from && t < q.from.t + q.from.len) { const p = F.at(units[u].g, t), k = Math.max(0, Math.min(1, (t - q.from.t) / q.from.len)), w = k * k * (3 - 2 * k); return { ...p, x: q.from.x + (p.x - q.from.x) * w, z: q.from.z + (p.z - q.from.z) * w, f: turn(q.from.f, p.f, w * 3.2) }; } return q && q.on ? { ...F.at(units[u].g, t), x: q.x, z: q.z, f: q.f, d: q.d, v: q.v, h: 1 } : F.at(units[u].g, t); };
  T.move = (t, dt) => {
    for (const u of units) {
      if (!led(u)) continue; const own = b.mine && b.mine(u); if (u.i && !(F.here(u, t) && t >= u.from)) { if (!own) u.spot = null; L[u.i] = null; continue; }
      let q = L[u.i]; const up = there(u, t) && g.over !== 'won'; if (!q || !up) { const p = own && u.spot || (u.i || !g.boss || !q ? F.at(u.g, t) : g.boss); const way = q && q.on && !up ? { x: q.x, z: q.z, f: q.f, t, len: 3 } : q && !up ? q.from : null; q = L[u.i] = { x: p.x, z: p.z, f: p.f, d: p.d || 0, v: 0, on: false, from: way }; if (!up) { if (u.i && !own) u.spot = null; continue; } } q.on = true;
      const h = pos(who[u.i]), dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || .01, r = b.size ? b.size(u) : reach, stare = t < 0 || !T.top(u.i) ||  b.holds && b.holds(u, t) || [...b.casts(t), ...F.casts].some((c) => (c.unit || 0) === u.i && t >= c.from && t < c.to && c.to - c.from > .25) || (g.wounds[u.i].stun && g.wounds[u.i].stun.to > t);
      let v = 0; if (!stare) { if (d > r - .6) q.go = true; const stop = Math.min(r - 2, Math.max(4, r * .7)); if (d < stop) q.go = false; if (q.go) { v = Math.min(WALK, (d - stop + .2) / (dt || 1)); const [x, z] = b.keep(q.x + dx / d * v * dt, q.z + dz / d * v * dt, 1.5); q.x = x; q.z = z; } if (d > 1.2) q.f = turn(q.f, Math.atan2(-dz, dx), 5 * dt); }
      q.v = v; q.d += v * dt; if (u.i) u.spot = Object.assign(u.spot || {}, { x: q.x, z: q.z, f: q.f, d: q.d, v: q.v, h: 1, seen: 1 });
    }
  };
  // His own moves may have put him elsewhere: he goes on from there.
  T.settle = (p) => { const q = L[0]; if (q && q.on) { q.x = p.x; q.z = p.z; q.f = p.f; } return p; };

  // ---- the others: where the log has them, moved along with him ----
  const near1 = (l, t) => units.filter((u) => led(u) && L[u.i] && L[u.i].on).map((u) => { const p = F.at(u.g, t); return { i: u.i, d: Math.hypot(p.x - l.x, p.z - l.z) }; }).sort((a, c) => a.d - c.d).map((q) => q.i)[0] ?? M; // of two bosses, the one they stand by
  T.place = (i, l, t, dt) => {
    const r = raid[i].role, m = shift[i], by = B.turns ? b.next() : B.pair ? near1(l, t) : M, q = L[by], o = b.home ? b.home(by, t) : F.at(units[by].g, t), holds = units.find((u) => says(u) && !u.live && who[u.i] === i && L[u.i] && L[u.i].on); if (t < 0) return l;
    // another tank who has someone stands where they took him
    if (holds && r === 'tank') { m.at = m.at || { x: g.mates[i].x - g.mates[i].ox, z: g.mates[i].z - g.mates[i].oz }; m.x = m.at.x - l.x; m.z = m.at.z - l.z; const e = L[holds.i]; return { ...l, x: m.at.x, z: m.at.z, f: Math.atan2(-(e.z - m.at.z), e.x - m.at.x) }; } m.at = null;
    let x = l.x, z = l.z, f = l.f; const near = r === 'melee' || r === 'tank', on = q && q.on && g.over !== 'won';
    if (on) {
      const X0 = l.x - o.x, Z0 = l.z - o.z, d = Math.hypot(X0, Z0);
      if (near && d < reach + 5) { // beside or behind him, as in the log
        const a = Math.atan2(-Z0, X0) - o.f; let c = Math.atan2(Math.sin(a), Math.cos(a)); const [lo, hi] = X.flank || [1.9, 9]; if (Math.abs(c) < lo) c = (c < 0 ? -1 : 1) * (lo + (i % 3) * .2); if (Math.abs(c) > hi) c = (c < 0 ? -1 : 1) * (hi - (i % 3) * .15); const w = q.f + c; x = q.x + Math.cos(w) * d; z = q.z - Math.sin(w) * d; f = Math.atan2(-(q.z - z), q.x - x); m.gx = x - l.x; m.gz = z - l.z;
      } else {
        const wx = q.x - o.x, wz = q.z - o.z, far = Math.hypot(wx - (m.gx || 0), wz - (m.gz || 0)); if (far > 9) m.go = true; if (m.go) { m.gx = wx; m.gz = wz; if (Math.hypot(m.x - wx, m.z - wz) < .5) m.go = false; }
        // out of his front, but not at once
        if (X.front && t > 3) { const px = l.x + m.x, pz = l.z + m.z, dx = px - q.x, dz = pz - q.z, e = Math.hypot(dx, dz), c = Math.atan2(-dz, dx) - q.f, k = Math.atan2(Math.sin(c), Math.cos(c)); if (e < X.front && e > 4 && (Math.abs(k) < .95 || X.flank && Math.abs(k) > X.flank[1] + .15)) { m.late = (m.late || 0) + dt; if (m.late > 1.2) { const w = q.f + (k < 0 ? -1 : 1) * (Math.abs(k) < .95 ? 1.05 : X.flank[1]); m.gx = q.x + Math.cos(w) * e - l.x; m.gz = q.z - Math.sin(w) * e - l.z; m.go = false; } } else m.late = 0; }
        if (Math.hypot(m.x, m.z) > 2) f = Math.atan2(-(q.z - z - m.z), q.x - x - m.x);
      }
    } else m.gx = m.gz = 0;
    const gx = (m.gx || 0) - m.x, gz = (m.gz || 0) - m.z, n = Math.hypot(gx, gz), k = n ? Math.min(1, (near ? 9 : 7) * dt / n) : 0; m.x += gx * k; m.z += gz * k; if (!m.x && !m.z) return { ...l, f };
    const [kx, kz] = b.keep(l.x + m.x, l.z + m.z, 1.5, l); return { ...l, x: kx, z: kz, f };
  };

  // ---- his swings ----
  T.hit = (u, n, name, o = {}) => {
    const c = s.table(u), front = g.facing(u), r = any(); let k = 0; const say = (word, how) => { tell({ me: true, word, name }); s.met(how, u); hear('met', { how, name, u }); return 0; };
    if (g.P.dead || g.over) return 0; n *= .92 + any() * .16; if (on(u, 'demo') || on(u, 'roar')) n *= .8; if (b.soft && !o.magic) n *= b.soft(u); let soak = 0, big = false;
    if (o.magic) { if (any() < .06) return say('Resist', 'miss'); }
    else if (!o.sure) {
      if (r < (k += c.miss)) return say('Miss', 'miss'); if (r < (k += c.dodge)) return say('Dodge', 'dodge'); if (front && r < (k += c.parry)) return say('Parry', 'parry'); if (front && r < (k += c.block)) { soak = s.value; s.met('block', u); hear('met', { how: 'block', name, u }); }
      else if (r < (k += c.crit)) { n *= 2; big = true; } else if (name === 'Melee' && r < k + c.crush) { n *= 1.5; big = true; } }
    if (!soak) hear('met', { how: big ? 'big' : 'hit', name, u }); T.soak = soak; T.raw = true; T.by = u; wound(n, name, big); T.raw = false; T.soak = 0; return n;
  };
  const harmed = (i, n, name) => { g.H.hurt(i, n, name); if (g.mates[i].dead && !g.P.dead) { T.fell++; hear('lostone', { i }); } };
  // Somebody without a shield has him
  T.free = (i, n) => { const m = g.mates[i]; if (i === me || m.dead) return; harmed(i, n * .45, 'Melee'); };
  T.burn = (i, share, name) => { const m = g.mates[i]; if (i === me || m.dead) return; if (!g.P.dead) T.spoilt++; harmed(i, share * raid[i].max, name); };
  T.sweep = (name, a, far, share) => { const e = g.boss; for (const m of g.mates) { if (m.i === me || m.dead || raid[m.i].role === 'tank') continue; const dx = m.x - e.x, dz = m.z - e.z, w = Math.atan2(-dz, dx) - e.f; if (Math.hypot(dx, dz) < far && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < a) T.burn(m.i, share, name); } };
  const swings = (t) => {
    for (const u of units) {
      const q = says(u); if (!q || q.own || u.live || t < .3) continue; const w = who[u.i], e = u.i ? u.spot : g.boss, p = pos(w), r = b.size ? b.size(u) : reach;
      if (!e || !g.up(u) || !there(u, t) || Math.hypot(e.x - p.x, e.z - p.z) > r + 1 || b.holds && b.holds(u, t) || g.wounds[u.i].stun && on(u.i, 'stun') || b.casts(t).some((c) => (c.unit || 0) === u.i && t >= c.from && t < c.to)) { due[u.i] = Math.max(due[u.i], t + .35); continue; }
      if (t < due[u.i]) continue; due[u.i] = t + q.every / (b.fast ? b.fast(u) : 1) * (.95 + any() * .1) * (on(u.i, 'clap') ? 1.2 : 1); if (w === me) T.hit(u.i, q.n, 'Melee'); else if (raid[w].role !== 'tank') T.free(w, q.n);
    }
  };
  const slam = (t) => {
    for (const q of slams) { if (t < q.next) continue; const u = units.find((w) => w.name === q.by && !w.live && g.up(w) && there(w, t)), e = u && (u.i ? u.spot : g.boss), w = u && who[u.i], p = u && pos(w); if (!e || Math.hypot(e.x - p.x, e.z - p.z) > (b.size ? b.size(u) : reach) + 1 || b.holds && b.holds(u, t)) { q.next = t + .5; continue; } q.next = t + q.every * (.92 + any() * .16); if (w === me) T.hit(u.i, q.n, q.name, q); else if (raid[w].role !== 'tank') T.free(w, q.n); }
  };
  // The healers have the tank. What they can give lasts for a tank who does their part: it is worked out from how hard this boss hits.
  const HEAL = { Priest: 'Greater Heal', Paladin: 'Flash of Light', Druid: 'Healing Touch', Shaman: 'Healing Wave' }, hard = Object.values(X.blows || {}).filter((q) => !q.own).reduce((n, q) => Math.max(n, q.n / q.every), 1000) + Object.values(X.slams || {}).reduce((n, q) => n + q.n * 2 / q.every, 0);
  const healers = mates.filter((i) => raid[i].role === 'healer'), RATE = 80 + hard * .17 * (X.heal || 1);
  const heals = (t, dt) => {
    const P = g.P; pool = Math.min(7000, (t < 0 ? 7000 : pool) + RATE * (s.tended || 1) * (g.plan.tend || 1) * dt * (healers.length ? healers.filter(alive).length / healers.length : 0)); if (P.dead || t < 0) return; if (b.busy && b.busy(t)) return;
    for (const i of healers) {
      if (!alive(i) || g.mates[i].root > t || !casts[i] && (g.H.busy(i) || g.purse[i] < 1000)) continue; const low = P.hp / P.max; if (t < casts[i]) continue; if (casts[i] && low < .93) { const n = Math.min((low < .5 ? 2100 : 1100) * (.9 + any() * .2), Math.max(250, pool)); pool -= n; g.purse[i] -= n; g.H.heal(me, n, HEAL[raid[i].cls], { by: i }); casts[i] = 0; } if (!casts[i]) { if (P.hp / P.max < .93) casts[i] = t + ((low < .5 ? 1.5 : 2.4) + any() * .6) / (X.heal || 1), g.wait[i] = casts[i] + .1; else casts[i] = 0; } else casts[i] = 0;
    }
  };
  // For the grade (grade.js): nine tenths of the time with him is good, all of it is full; every raider his cones hit or whom he killed off you costs.
  T.grade = () => (T.all < 5 ? null : .6 * Math.max(0, Math.min(1, (T.had / T.all - .7) / .28)) + .4 * Math.max(0, 1 - T.spoilt * .08 - T.fell * .3));
  T.tips = () => [T.fell && `${T.fell} ${T.fell > 1 ? 'raiders' : 'raider'} died to an enemy you should have had. Taunt as soon as one turns away.`, T.spoilt > 2 && `Your raid was hit ${T.spoilt} times by what the tank turns away from them.`, T.all > 5 && T.had / T.all < .95 && `Somebody else had the boss ${Math.round((1 - T.had / T.all) * 100)}% of the time.`].filter(Boolean).slice(0, 1);
  T.tick = (t, dt) => { mind(t, dt); if (g.P.dead) for (const u of units) if (who[u.i] === me) { /* whom mind() has nothing to say about: out of reach, or with a will of their own */ const l = living().filter(alive); who[u.i] = l.find((i) => raid[i].role === 'tank') ?? l[0] ?? me; } swings(t); slam(t); heals(t, dt); };
  return T;
};
})(globalThis.GAME);
