// The fight itself: the player, the boss's mechanics, the teammates. No drawing here (view.js, hud.js).
// The boss goes through the log's fight on the log's clock; what hits whom is worked out live. What one boss does is in a file of its own (sonya.js, chillhowl.js).
(function (G) {
'use strict';
const R = REPLAY, { cl, ease, lerp } = R, PI = Math.PI, TAU = PI * 2, any = (l) => l[Math.random() * l.length | 0], off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const RUN = 7, LEAD = 3, NEAR = 6;
// Healers gave whoever had been hit some 100 to 350 health a second.

G.sim = (plan, how) => {
  const F = R.fight, { units, raid, D } = F, me = plan.me, boss = units[0], flawless = how.mates === 'flawless', random = how.aims === 'random';
  const B = G.boss, REACH = B.reach, baseActs = boss.acts.slice(); let b = null; // b = the boss's own side of the fight, from its file
  const g = { plan, how, F, me, hears: [] }, hear = (kind, o) => { for (const f of g.hears) f(kind, o); }; // what grade.js and mark.js follow the player by
  let hitAt = 0;
  const say = (s) => { g.error = { s, at: performance.now() }; }, went = (name, no) => { if (no) for (let i = g.went.length - 1; i >= 0; i--) { const q = g.went[i]; if (q.name !== name) continue; if (!q.no || g.now - q.at > 4) break; q.no = no; q.at = q.again = g.now; return; } /* failing again shakes the crossed-out icon already there */ g.went.push({ name, no, at: g.now }); if (g.went.length > 8) g.went.shift(); }, alive = (i) => !g.mates[i].dead, tell = (o) => { o.at = g.now; g.floats.push(o); if (g.floats.length > 80) g.floats.shift(); };
  const pos = (i) => (i === me ? g.P : g.mates[i]);

  g.reset = () => {
    hitAt = 0; g.t = -LEAD; g.now = 0; g.over = null; g.floats = []; g.went = []; g.error = null; g.fx = []; g.dealt = units.map(() => 0); g.done = raid.map(() => 0); g.wounds = units.map(() => ({}));
    boss.acts = baseActs.slice(); boss.dies = 1e9;
    g.mates = raid.map((r, i) => { const p = F.at(r.g, 0); return { i, x: p.x, z: p.z, ox: 0, oz: 0, f: p.f, d: 0, v: 0, hp: 1, hurt: 0, dead: null, last: -9, next: 9, root: -99, fly: null, melee: r.role === 'tank' || r.role === 'melee' }; });
    // the player starts where the one they stand in for did, but close enough to her to open right away
    const s = F.at(raid[me].g, -1), o = F.at(boss.g, 0); let dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz) || 1; dx *= NEAR / d; dz *= NEAR / d; let x = o.x + dx, z = o.z + dz; [x, z] = b.keep(x, z, 3.5);
    g.P = { x, z, y: 0, vy: 0, f: Math.atan2(-(o.z - z), o.x - x), d: 0, v: 0, hp: 7178, max: 7178, energy: 100, points: 0, buffs: {}, ills: {}, cds: {}, gcd: -99, stealth: false, hidden: 0, foe: 0, auto: false, mh: 0, oh: 0, last: -9, used: {}, pushed: null, knife: false, safe: -99, root: -99, dead: null, air: false };
    g.nextHeal = 0; b.reset(); g.queued = null; g.shake = null; g.boss = bossAt(-1); hear('reset');
  };

  // ---- where the boss is ----
  const bossAt = (t) => { const p = F.at(boss.g, t); p.seen = F.seen(boss, t); return b.where(t, p); };

  g.state = (u, t) => (u.spot ? u.spot : u.i ? Object.assign(F.at(u.g, t), { seen: 1 }) : g.boss);
  g.up = (u, t = g.t) => (u.i === 0 ? g.over !== 'won' && !b.away(t) && g.boss.seen > .5 : F.here(u, t) && t >= u.from && b.up(u, t));
  g.foes = () => units.filter((u) => u.model && !u.hide && !b.minor(u) && g.up(u));
  g.life = (u) => cl(1 - g.dealt[u.i] / (plan.pool[u.i] || 1), u.i ? .01 : 0, 1);

  // ---- damage by the player ----
  // Sizes, crits and how often things go off: his own pulls of her on Dec 28 (Hemorrhage 402 and 26% crits, a Rupture tick 194, a Garrote tick 249, both 27%, Death Mark 3,200).
  const crit = () => .255 + (g.P.buffs["Elune's Light"] ? .1 : 0) + (g.P.buffs["Blackhand's Breadth"] ? .05 : 0), might = () => 1 + (g.P.buffs['Major Frenzy Potion'] ? .05 : 0), roll = () => .9 + Math.random() * .2;
  const deal = (u, n, name, { big = false, tick = false, extra = false } = {}) => {
    n = Math.round(n * b.takes(u)); if (n < 1) return;
    g.dealt[u] += n; g.done[me] += n; const w = g.wounds[u], m = w.mark; if (m && !extra) m.sum = Math.min(m.cap, m.sum + n * .12 * 1.2 * m.n * (name === 'Rupture' || name === 'Garrote' ? 2 : 1));
    tell({ u, n, name, big, tick, mine: true }); hear('hit', { u, n, name, big, tick, extra });
  };
  const miss = (u, name, how) => { tell({ u, word: how, name, mine: true }); hear('miss', { u, name }); };
  const poison = (u) => { if (Math.random() < .11) { const big = Math.random() < .13; deal(u, 124 * roll() * (big ? 1.5 : 1), 'Instant Poison VI', { big, extra: true }); } if (Math.random() < .3) { const w = g.wounds[u]; w.deadly = { n: Math.min(5, (w.deadly ? w.deadly.n : 0) + 1), to: g.t + 12, next: w.deadly ? w.deadly.next : g.t + 3, from: g.t }; } };
  const behind = (u) => { const b = g.state(units[u], g.t); return off(Math.atan2(-(g.P.z - b.z), g.P.x - b.x), b.f) > PI / 2; }, facing = (u) => { const b = g.state(units[u], g.t); return off(Math.atan2(-(b.z - g.P.z), b.x - g.P.x), g.P.f) < PI / 2; };
  const far = (u) => { const b = g.state(units[u], g.t); return Math.hypot(b.x - g.P.x, b.z - g.P.z); };
  g.reach = (a) => (a.far && a.far > 5 ? a.far + REACH - 5 : REACH); g.far = far;
  const act = () => { g.P.last = g.t; };
  Object.assign(g, {
    land(name) { const u = g.P.foe; act(); if (Math.random() < .03) { miss(u, name, Math.random() < .5 ? 'Miss' : 'Dodge'); g.energy(g.paid * .8 | 0); return false; } return true; },
    strike(name, n, o = {}) { const u = g.P.foe; act(); if (!o.sure && !g.land(name)) return false; const big = Math.random() < crit(); g.hold = null; deal(u, n * might() * roll() * (big ? 2 : 1), name, { big }); if (!o.school) poison(u); return true; },
    bleed(key, name, len, every, n) { g.wounds[g.P.foe][key] = { name, from: g.t, to: g.t + len + .05, next: g.t + every, every, n: n * might() }; },
    mark(key, len) { g.wounds[g.P.foe][key] = { from: g.t, to: g.t + len }; },
    deathMark(n, cap) { act(); g.wounds[g.P.foe].mark = { from: g.t, to: g.t + 6, n, sum: 0, cap: cap * (g.P.buffs["Elune's Light"] ? 1.08 : 1) * might() }; },
    gain(n) { g.P.points = Math.min(5, g.P.points + n); }, spent() { g.P.points = Math.random() < .6 ? 1 : 0; }, energy(n) { hear('energy', { n, over: Math.max(0, g.P.energy + n - 100) }); g.P.energy = cl(g.P.energy + n, 0, 100); },
    buff(name, len) { g.P.buffs[name] = { from: g.t, to: g.t + len }; }, heal(n, name = '', by = '') { const was = g.P.hp; g.P.hp = Math.min(g.P.max, g.P.hp + n); tell({ me: true, n: Math.round(n), heal: true }); if (g.P.hp > was) hear('heal', { n: g.P.hp - was, name, by }); },
    hide(name, len) { g.queued = null; /* a press that was still waiting must not break it */ if (name === 'Vanish') { g.P.safe = g.t + 1; /* in his logs hits in the first second leave stealth alone */ g.P.root = -99; delete g.P.ills['Trap of Night']; } g.P.stealth = name; g.P.hidden = g.t + len; g.P.auto = false; }, show() { g.P.stealth = false; },
    refresh(but) { for (const n in g.P.cds) if (n !== but && G.ABILITIES[n] && G.ABILITIES[n].art && !/Shadowmeld|Elune|Breadth|Potion|Charge|Dynamite/.test(n)) delete g.P.cds[n]; },
  });
  // Why something can't be pressed now, or ''
  g.why = (a) => {
    const P = g.P, t = g.t, w = P.foe >= 0 && units[P.foe]; if (P.dead) return 'You are dead'; if (a.dagger) return 'Must have a Dagger equipped in the main hand'; if (a.no) return a.no; if (a.count && (P.used[a.name] || 0) >= a.count) return 'No charges remain';
    if (g.left(a.name) > 0 && !(a.name === 'Stealth' && P.stealth)) return 'Ability is not ready yet'; if (a.gcd !== false && P.gcd > t) return ' '; if (a.calm && t >= 0 && !P.stealth) return "You can't do that while in combat";
    if (a.foe) { if (!w || !g.up(w)) return 'You have no target'; if (a.open && !P.stealth && !(a.name === 'Garrote' || a.name === 'Ambush' ? P.buffs['Ghostly Strike'] : 0)) return 'Must be in Stealth'; if (a.ends && !P.points) return 'That ability requires combo points'; }
    if (P.energy < g.cost(a)) return 'Not enough energy'; if (a.foe) { if (far(P.foe) > g.reach(a)) return 'Out of range'; if (!facing(P.foe)) return 'Target needs to be in front of you'; if (a.back && !behind(P.foe)) return 'You must be behind your target'; }
    return '';
  };
  // How its button looks: 'no' = can't be used at all now, 'far' = out of range, 'off' = wrong side or not facing, 'poor' = energy, '' = ready (or only waiting for its cooldown)
  g.look = (a) => {
    const P = g.P, w = P.foe >= 0 && units[P.foe]; if (P.dead || g.over || a.dagger || a.no || a.count && (P.used[a.name] || 0) >= a.count || a.calm && g.t >= 0 && !P.stealth) return 'no';
    if (a.foe && (!w || !g.up(w)) || a.open && !P.stealth && !(a.name === 'Garrote' && P.buffs['Ghostly Strike']) || a.ends && !P.points) return 'no'; if (a.foe && far(P.foe) > g.reach(a)) return 'far';
    return P.energy < g.cost(a) ? 'poor' : a.foe && (!facing(P.foe) || a.back && !behind(P.foe)) ? 'off' : '';
  };
  g.cost = (a) => (a.cost || 0) - (a.ends && g.P.knife ? 10 : 0);
  g.left = (name) => { const a = G.ABILITIES[name], c = g.P.cds[a && a.group || name]; return c ? Math.max(0, c.to - g.t) : 0; };
  g.press = (name) => {
    const a = G.ABILITIES[name], P = g.P; if (!a || g.over) return; const no = g.why(a);
    if (no) { if (no === ' ' && P.gcd - g.t < .5) { g.queued = { name, t: g.t }; return; } const why = no === ' ' ? 'Ability is not ready yet' : no; say(why); went(name, why); return; }
    went(name, false); const early = a.foe && !a.hush && g.t < 0; if (early) g.t = 0; // opening on her starts the fight
    g.paid = g.cost(a); hear('press', { name, energy: P.energy, cost: g.paid, points: P.points, u: a.foe ? P.foe : -1 }); P.energy -= g.paid; if (a.ends) P.knife = false; if (a.gcd !== false) P.gcd = g.t + 1; if (a.cd) P.cds[a.group || a.name] = { from: g.t, to: g.t + a.cd }; if (a.count) P.used[name] = (P.used[name] || 0) + 1;
    if (a.immune) { act(); miss(P.foe, name, 'Immune'); } else { g.ABIL = a; a.use(g, P.points); }
    if (a.open && P.buffs['Ghostly Strike'] && !P.stealth) delete P.buffs['Ghostly Strike'];
    if (a.foe && !a.hush) { P.stealth = false; P.auto = true; }
    hear('pressed', { name });
  };
  g.tab = () => { const l = g.foes().sort((a, b) => far(a.i) - far(b.i)); if (!l.length) return; g.P.foe = l[(l.findIndex((u) => u.i === g.P.foe) + 1) % l.length].i; };

  // ---- damage to the player and the others ----
  const HEALS = { Priest: 'Flash Heal', Paladin: 'Flash of Light', Druid: 'Regrowth', Shaman: 'Healing Wave' }; // what a healer heals with, for death.js
  const wound = (n, by, crush) => { const P = g.P, guard = 'Greater Shadow Protection Potion'; if (P.dead || g.over === 'won') return;
    if (P.buffs[guard] && B.dark && B.dark.test(by)) { const q = Math.min(n, P.shield); P.shield -= q; n -= q; if (P.shield < 1) delete P.buffs[guard]; if (n < 1) { tell({ me: true, word: 'Absorb', name: by }); return; } }
    P.hp = Math.max(0, P.hp - n); if (g.t >= P.safe) P.stealth = false; hear('hurt', { n, name: by, by: B.from && B.from[by] }); if (P.hp > 0) tell({ me: true, n: Math.round(n), name: by, big: crush }); /* death.js draws the blow that kills */ else { P.dead = { t: g.t, by }; P.auto = false; g.over = 'lost'; g.ended = g.now; } };
  const wrong = (i, share, by, mine) => { const m = g.mates[i]; if (m.dead || flawless && !mine) return; tell({ mate: i, n: Math.round(share * raid[i].max), name: by, big: true }); if (!random && !mine) return; m.hurt += share; if (m.hurt >= 1) { if (random) m.dead = { t: g.t }; else m.hurt = .95; } };
  // Thrown away from a place: `far` yards in `time` seconds, through the air
  const thrown = (q, far, time, a = Math.atan2(-(g.P.z - q.z), g.P.x - q.x)) => { const P = g.P; if (P.dead || P.root > g.t) return; P.pushed = { a, t: g.t, time, v: far / time / .8 }; P.vy = 12 * time; P.air = true; };
  const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r, living = () => raid.map((_, i) => i).filter((i) => (i === me ? !g.P.dead : alive(i)));
  // The raiders who get it wrong: those of the log, or in a random fight as many, whoever is closest.
  const clumsy = (q, n) => (random ? living().filter((i) => i !== me && raid[i].role !== 'tank').sort((a, b) => Math.hypot(g.mates[a].x - q.x, g.mates[a].z - q.z) - Math.hypot(g.mates[b].x - q.x, g.mates[b].z - q.z)).slice(0, n) : q.bad);

  function mechanics(t) {
    const P = g.P; b.tick(t);
    for (const k in P.ills) { const q = P.ills[k]; if (t >= q.to) delete P.ills[k]; else if (q.next && t >= q.next) { q.next += q.every || 3; wound(q.n * roll(), k); } }
    // the healers
    if (!P.dead && P.hp < P.max) { if (P.hp < P.max * .85 && !g.nextHeal) g.nextHeal = t + (P.hp < P.max * .4 ? 2 : 3) + Math.random() * 2; if (g.nextHeal && t >= g.nextHeal && !(b.busy && b.busy(t))) { g.nextHeal = 0; const h = any(living().filter((i) => i !== me && raid[i].role === 'healer')); if (h !== undefined) g.heal(950 * roll(), HEALS[raid[h].cls], raid[h].name); } }
  }


  // ---- the others: the log's way, but out of what is bad if they know better ----
  function teammates(t, dt) {
    const bad = b.dangers(t); // [{ q: a place, r: how near is bad, bad: who stays in it all the same, soft, anyhow: also out of it in a fight with the log's mistakes }]
    const calm = flawless || random, heed = calm ? bad : bad.filter((h) => h.anyhow), round = b.round ? b.round(t) : []; // round: small things to walk round, [{ q, r, free: who walks over it }]
    for (const m of g.mates) {
      const i = m.i; if (i === me) continue; const l = F.at(raid[i].g, t); if (!flawless && !random && F.down(i, t)) { if (!m.dead) m.dead = { t }; } else if (!random && m.dead) m.dead = null;
      if (m.dead) { m.v = 0; continue; }
      if (m.root > t) { m.v = 0; m.ox = m.x - l.x; m.oz = m.z - l.z; m.hurt = Math.max(0, m.hurt - .07 * dt); m.hp = cl((flawless || random ? .55 + .45 * (F.down(i, t) ? 1 : l.h) : l.h) - m.hurt); continue; }
      if (m.fly) { if (t < m.fly.t + 1.2) { m.ox += m.fly.x * dt; m.oz += m.fly.z * dt; } else m.fly = null; }
      let x = l.x, z = l.z, wx = 0, wz = 0, run = false; const cx = l.x + m.ox, cz = l.z + m.oz; if (m.lure && (t > m.lure.to || m.lure.q.shut)) m.lure = null;
      if (m.lure) { wx = m.lure.q.x - cx; wz = m.lure.q.z - cz; run = true; }
      else for (const h of heed) { let dx = cx - h.q.x, dz = cz - h.q.z, d = Math.hypot(dx, dz); if (d < .1) { dx = Math.cos(i * 2.4); dz = Math.sin(i * 2.4); d = 1; } if (h.bad.includes(i)) { if (d > h.r * .45 && d < 40) { wx -= dx / d; wz -= dz / d; run = true; } } else if (d < h.r) { const e = b.edge(cx, cz); if (e) { dx -= e[0] * d * 1.2; dz -= e[1] * d * 1.2; d = Math.hypot(dx, dz) || 1; } wx += dx / d; wz += dz / d; run = true; } }
      if (run) { const n = Math.hypot(wx, wz) || 1; m.ox += wx / n * 8 * dt; m.oz += wz / n * 8 * dt; }
      else if (!m.fly && (m.ox || m.oz)) { const o = Math.hypot(m.ox, m.oz), k = Math.max(0, 1 - 5 * dt / (o || 1)), nx = l.x + m.ox * k, nz = l.z + m.oz * k; if (!heed.some((h) => !h.bad.includes(i) && Math.hypot(nx - h.q.x, nz - h.q.z) < h.r + .3)) { m.ox *= k; m.oz *= k; } }
      if (m.ox || m.oz) {
        if (!m.fly) for (const h of round) if (!(m.lure && m.lure.q === h.q) && !h.free.includes(i)) { const dx = l.x + m.ox - h.q.x, dz = l.z + m.oz - h.q.z, d = Math.hypot(dx, dz) || .01; if (d < h.r) { const k = Math.min(h.r - d, 14 * dt), s = d < h.r - .1 ? 5 * dt : 0; m.ox += dx / d * k - dz / d * s; m.oz += dz / d * k + dx / d * s; } }
        x = l.x + m.ox; z = l.z + m.oz; const [X, Z] = b.keep(x, z, 1.5, l); if (X !== x || Z !== z) { x = X; z = Z; m.ox = x - l.x; m.oz = z - l.z; }
      }
      const step = Math.hypot(x - m.x, z - m.z), v = step / (dt || 1e-3); m.v = lerp(m.v, Math.min(v, 14), Math.min(1, dt * 12)); m.d += Math.min(step, 1);
      const face = m.v > 2.5 && step > .001 ? Math.atan2(-(z - m.z), x - m.x) : l.f; m.f = R.turn(m.f, face, Math.min(1, dt * 12)); m.x = x; m.z = z; m.hurt = Math.max(0, m.hurt - .07 * dt);
      if (b.stepped) b.stepped(m, t);
      m.hp = calm ? cl((.55 + .45 * (F.down(i, t) ? 1 : l.h)) - m.hurt) : cl(l.h - m.hurt);
    }
    // what they do to the enemies, as in the log
    const l = plan.hits; for (; hitAt < l.length && l[hitAt][0] <= t; hitAt++) { const h = l[hitAt], m = g.mates[h[1]]; if (m.dead) continue; g.dealt[h[7]] += h[2]; g.done[h[1]] += h[2]; if (!(h[4] & 2)) { m.last = h[0]; const u = units[h[7]]; if (!m.melee && F.here(u, t)) g.fx.push({ kind: 'bolt', t: h[0], i: h[1], u: h[7] }); } }
    for (const m of g.mates) m.next = 9; for (let k = hitAt; k < l.length && l[k][0] < t + .4; k++) if (!(l[k][4] & 2)) { const m = g.mates[l[k][1]]; m.next = Math.min(m.next, l[k][0] - t); }
    g.fx = g.fx.filter((q) => t - q.t < .5);
  }

  // ---- the player ----
  function player(dt, keys) {
    const P = g.P, t = g.t; if (P.dead) { P.v = 0; return; } let fx = 0, fz = 0; const c = Math.cos(P.f), s = -Math.sin(P.f), fwd = keys.fwd - keys.back, side = keys.right - keys.left;
    if (P.pushed) { const k = Math.min(1, (t - P.pushed.t) / P.pushed.time); if (k >= 1) P.pushed = null; else { fx = Math.cos(P.pushed.a) * P.pushed.v * (1 - k * .4); fz = -Math.sin(P.pushed.a) * P.pushed.v * (1 - k * .4); } }
    else if (P.root < t && (fwd || side)) { const n = Math.hypot(fwd, side), sp = (fwd < 0 ? 4.5 : RUN) * (P.buffs.Sprint ? 1.7 : 1) * (P.stealth && !P.buffs.Sprint ? .8 : 1); fx = (c * fwd - s * side) / n * sp; fz = (s * fwd + c * side) / n * sp; if (P.stealth === 'Shadowmeld') P.stealth = false; }
    // A jump keeps going where it was going: half the speed it began with, half what the keys said in its first 0.2 seconds.
    if (P.pushed) P.leap = null; else if (P.leap) { const q = P.leap; if (q.dt < .2) { q.dt += dt; q.sx += fx * dt; q.sz += fz * dt; } const k = Math.min(1, q.dt / .2) / 2, n = q.dt || 1; fx = lerp(q.x, q.sx / n, k); fz = lerp(q.z, q.sz / n, k); }
    const own = Math.hypot(fx, fz), drag = b.drag(t); if (drag) { fx += drag[0]; fz += drag[1]; }
    let [x, z] = b.keep(P.x + fx * dt, P.z + fz * dt, 0);
    if (G.ground(x, z) > P.y + 1) { x = P.x; z = P.z; } const step = Math.hypot(x - P.x, z - P.z); P.v = drag ? own : step / (dt || 1); P.back = fwd < 0; P.d += step * (fwd < 0 ? -1 : 1); P.x = x; P.z = z; const y = G.ground(x, z);
    if (keys.jump && !P.air && P.root < t) { P.vy = 8.6; P.leap = { x: fx, z: fz, dt: 0, sx: 0, sz: 0 }; } keys.jump = false; if (P.vy > 0 || P.y > y + .35) { P.air = true; P.y += P.vy * dt; P.vy -= 24 * dt; if (P.y <= y && P.vy < 0) { P.y = y; P.vy = 0; P.air = false; P.leap = null; } } else { P.y = y; P.vy = 0; P.air = false; P.leap = null; }
    P.energy = Math.min(100, P.energy + 10 * dt); if (P.stealth && t > P.hidden) P.stealth = false; for (const k in P.buffs) if (t >= P.buffs[k].to) delete P.buffs[k];
    if (P.foe >= 0 && !g.up(units[P.foe])) { const away = P.foe; if (away !== 0 || g.over) { P.foe = 0; } } if (g.queued && P.gcd <= t) { const q = g.queued; g.queued = null; if (t - q.t < .5) g.press(q.name); }
    // auto attack, both hands
    const quick = P.buffs['Slice and Dice'] ? 1.3 : 1, can = P.auto && t >= 0 && !(P.stealth && t < P.safe) && P.foe >= 0 && g.up(units[P.foe]) && far(P.foe) <= REACH && facing(P.foe);
    if (can) P.stealth = false; if (can) for (const [k, every, n] of [['mh', 2.6, 236], ['oh', 1.5, 65]]) if (t >= P[k]) { P[k] = t + every / quick; act(); const q = Math.random(), front = !behind(P.foe); if (q < (k === 'oh' ? .13 : .08)) miss(P.foe, 'Melee', 'Miss'); else if (q < (front ? .22 : .1)) miss(P.foe, 'Melee', front && Math.random() < .6 ? 'Parry' : 'Dodge'); else { const big = Math.random() < crit(); deal(P.foe, n * might() * roll() * (big ? 2 : 1), 'Melee', { big }); poison(P.foe); if (Math.random() < .025) g.energy(20); /* his armor's set bonus */ if (k === 'mh' && shaman && Math.random() < .2) { const big = Math.random() < .4; deal(P.foe, 326 * roll() * (big ? 1.9 : 1), 'Windfury Totem', { extra: true, big }); } } }
    P.next = can ? Math.min(P.mh, P.oh) - t : 9;
  }
  const shaman = raid.some((r, i) => i !== me && r.cls === 'Shaman' && r.role !== 'ranged');
  function wounds(t) {
    g.wounds.forEach((w, u) => { const up = units[u] && (u === 0 ? !g.over : F.here(units[u], t)); for (const k of ['rupture', 'garrote']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (up) { const big = Math.random() < crit() + .01; deal(u, q.n * (w.hemo ? 1.4 : 1) * (.96 + Math.random() * .08) * (big ? 2 : 1), q.name, { tick: true, big }); } } if (t > q.to) delete w[k]; }
      if (w.deadly) { if (t >= w.deadly.next) { w.deadly.next += 3; if (up) deal(u, 29 * w.deadly.n * roll(), 'Deadly Poison IV', { tick: true, extra: true }); } if (t > w.deadly.to) delete w.deadly; } if (w.hemo && t > w.hemo.to) delete w.hemo;
      if (w.mark && t >= w.mark.to) { const m = w.mark; delete w.mark; if (up && m.sum) deal(u, m.sum, 'Death Mark', { extra: true, big: m.sum > m.cap * .8 }); } });
  }

  g.step = (dt, keys) => {
    g.now += dt; g.dt = dt; g.t += dt; const t = g.t; if (g.over === 'won') { player(dt, keys); teammates(Math.min(t, D.len - 2), dt); return; }
    g.boss = bossAt(t); player(dt, keys); if (g.over !== 'lost') mechanics(t); teammates(t, dt); wounds(t);
    if (g.dealt[0] >= plan.pool[0] && !g.over && t > 5) { g.over = 'won'; g.ended = g.now; g.won = t; boss.dies = t; boss.acts.push({ act: 'die', t, w: [0, 99] }); b.won(); g.P.auto = false; }
    if (!g.over && t > D.len - 2) { g.over = 'lost'; g.ended = g.now; }
  };
  // What she is casting: { name, from, to, color }
  g.cast = () => { const t = g.t, l = [...b.casts(t), ...F.casts.filter((q) => q.unit === 0)].find((q) => t >= q.from && t < q.to && q.to - q.from > .25); return l && !g.over ? { ...l, color: B.colors[l.name] || '#8a5cff' } : null; };
  b = B.sim(g, { wound, wrong, thrown, near, living, clumsy, pos, tell, roll, any, off, alive, flawless, random });
  Object.assign(g, { ill: b.ill, lit: b.lit, minor: b.minor }); g.reset(); return g;
};
})(globalThis.GAME);
