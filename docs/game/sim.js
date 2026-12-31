// The fight itself: the player, the boss's mechanics, the teammates. No drawing here (view.js, hud.js).
// The boss goes through the log's fight on the log's clock; what hits whom is worked out live.
(function (G) {
'use strict';
const R = REPLAY, { cl, ease, lerp } = R, PI = Math.PI, TAU = PI * 2, any = (l) => l[Math.random() * l.length | 0], off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const MX = -10, MZ = 12, RIM = 51.5, SEAM = 1.832, FLAT = PI - .2, RI = 35.8, IX = MX - 2; // the platform and its two ramps, as in replay/fights/sonya/fight.js
const ramp = (x, z) => Math.hypot(x - IX, z - MZ) > RI && Math.abs(Math.atan2(z - MZ, x - MX)) > SEAM;
G.ground = (x, z) => (ramp(x, z) ? -8 * cl((Math.abs(Math.atan2(z - MZ, x - MX)) - SEAM) / (FLAT - SEAM)) : 0);
const BLAST = 10, POOL = 5.8, FAN = 10.5, BEAM = 3.5, REACH = 6.5, RUN = 7, LEAD = 6;
const CAST = { 'Shadow Barrage': '#e04dff', 'Enveloping Shadows': '#6a4dff', 'Fan of Knives': '#ff4a5e', 'Forceful Kick': '#ffb14a', 'Shadow Strike': '#b04dff' };

G.sim = (plan, how) => {
  const F = R.fight, { units, raid, D } = F, me = plan.me, boss = units[0], flawless = how.mates === 'flawless', random = how.aims === 'random';
  const avatar = units.find((u) => u.name === 'Avatar of Vengeance'), statues = units.filter((u) => u.name === 'Guardian Effigy');
  const gone = D.casts.filter((c) => c[2] === 'Assimilate' && c[1] === 'done').map((c) => c[0])[0] || 1e9, baseActs = boss.acts.slice(), traps = R.traps, late = traps.map((w) => w.traps.map((q) => q.late));
  const g = { plan, how, F, me };
  let hitAt = 0;
  const say = (s) => { g.error = { s, at: performance.now() }; }, went = (name, no) => { g.went.push({ name, no, at: g.now }); if (g.went.length > 8) g.went.shift(); }, alive = (i) => !g.mates[i].dead, tell = (o) => { o.at = g.now; g.floats.push(o); if (g.floats.length > 80) g.floats.shift(); };
  const pos = (i) => (i === me ? g.P : g.mates[i]);

  g.reset = () => {
    hitAt = 0; g.t = -LEAD; g.now = 0; g.over = null; g.floats = []; g.went = []; g.error = null; g.fx = []; g.dealt = units.map(() => 0); g.done = raid.map(() => 0); g.wounds = units.map(() => ({}));
    boss.acts = baseActs.slice(); boss.dies = 1e9; R.rays.length = 0; traps.forEach((w, k) => w.traps.forEach((q, n) => { q.late = late[k][n]; }));
    g.mates = raid.map((r, i) => { const p = F.at(r.g, 0); return { i, x: p.x, z: p.z, ox: 0, oz: 0, f: p.f, d: 0, v: 0, hp: 1, hurt: 0, dead: null, last: -9, next: 9, melee: r.role === 'tank' || r.role === 'melee' }; });
    // the player starts where the one they stand in for did, but never on top of the boss
    const s = F.at(raid[me].g, -1), b = F.at(boss.g, 0); let dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < 22) { dx *= 22 / d; dz *= 22 / d; } let x = b.x + dx, z = b.z + dz; { const r = Math.hypot(x - MX, z - MZ), k = Math.min(1, 48 / r); x = MX + (x - MX) * k; z = MZ + (z - MZ) * k; }
    g.P = { x, z, y: 0, vy: 0, f: Math.atan2(-(b.z - z), b.x - x), d: 0, v: 0, hp: 7178, max: 7178, energy: 100, points: 0, buffs: {}, ills: {}, cds: {}, gcd: -99, stealth: 'Stealth', hidden: 1e9, foe: 0, auto: false, mh: 0, oh: 0, last: -9, used: {}, pushed: null, root: -99, dead: null, air: false };
    g.barrages = plan.blasts.map((q) => ({ ...q, set: false })); g.fans = plan.fans.map((q) => ({ ...q, set: false })); g.kicks = plan.kicks.map((q) => ({ ...q })); g.calls = plan.rays.map((q) => ({ ...q }));
    g.nextHeal = 0; g.poolAt = 0; g.gnaw = 0; g.queued = null; g.shake = null; g.boss = bossAt(-1);
  };
  const night = (t) => plan.nights.find((q) => t >= q.t && t < q.e);
  g.night = night;

  // ---- where the boss is ----
  function bossAt(t) {
    const p = F.at(boss.g, t), n = night(t); p.seen = F.seen(boss, t);
    for (const q of g.barrages || []) if (q.set && t >= q.s && t < q.t + 3) { p.x = q.x; p.z = q.z; p.v = 0; p.seen = 1 - ease((t - q.t - .4) / 1.6); if (t < q.t + 2) return p; }
    if (n) return p;
    for (const q of g.fans || []) if (q.set && t >= q.s && t < q.t + 4) { const k = t < q.t + .5 ? 1 : Math.max(0, 1 - (t - q.t - .5) * 16 / (Math.hypot(q.x - p.x, q.z - p.z) || 1)); p.x = lerp(p.x, q.x, k); p.z = lerp(p.z, q.z, k); }
    return p;
  }
  g.state = (u, t) => (u.i ? Object.assign(F.at(u.g, t), { seen: 1 }) : g.boss);
  g.up = (u, t = g.t) => (u.i === 0 ? !(night(t) || g.over === 'won') && g.boss.seen > .5 : F.here(u, t) && u.name !== 'Guardian Effigy' && t < gone && t >= u.from);
  g.foes = () => units.filter((u) => u.model && !u.hide && g.up(u));
  g.life = (u) => (u.i === avatar?.i ? cl(1 - g.dealt[u.i] / (plan.pool[u.i] || 1), .01, 1) : cl(1 - g.dealt[u.i] / (plan.pool[u.i] || 1), u.i ? .01 : 0, 1));

  // ---- damage by the player ----
  const crit = () => .35 + (g.P.buffs["Elune's Light"] ? .1 : 0) + (g.P.buffs["Blackhand's Breadth"] ? .05 : 0), might = () => 1 + (g.P.buffs['Major Frenzy Potion'] ? .05 : 0), roll = () => .9 + Math.random() * .2;
  const deal = (u, n, name, { big = false, tick = false, extra = false } = {}) => {
    if (u === 0 && avatar && g.t > avatar.from && g.t < gone) n *= .01; n = Math.round(n); if (n < 1) return;
    g.dealt[u] += n; g.done[me] += n; const w = g.wounds[u], m = w.mark; if (m && !extra) m.sum = Math.min(m.cap, m.sum + n * .12 * 1.2 * m.n * (name === 'Rupture' || name === 'Garrote' ? 2 : 1));
    tell({ u, n, name, big, tick, mine: true });
  };
  const miss = (u, name, how) => tell({ u, word: how, name, mine: true });
  const poison = (u) => { if (Math.random() < .2) { const big = Math.random() < .3; deal(u, 134 * roll() * (big ? 1.5 : 1), 'Instant Poison VI', { big, extra: true }); } if (Math.random() < .3) { const w = g.wounds[u]; w.deadly = { n: Math.min(5, (w.deadly ? w.deadly.n : 0) + 1), to: g.t + 12, next: w.deadly ? w.deadly.next : g.t + 3, from: g.t }; } };
  const behind = (u) => { const b = g.state(units[u], g.t); return off(Math.atan2(-(g.P.z - b.z), g.P.x - b.x), b.f) > PI / 2; }, facing = (u) => { const b = g.state(units[u], g.t); return off(Math.atan2(-(b.z - g.P.z), b.x - g.P.x), g.P.f) < PI / 2; };
  const far = (u) => { const b = g.state(units[u], g.t); return Math.hypot(b.x - g.P.x, b.z - g.P.z); };
  g.reach = (a) => (a.far && a.far > 5 ? a.far : REACH); g.far = far;
  const act = () => { g.P.last = g.t; };
  Object.assign(g, {
    land(name) { const u = g.P.foe; act(); if (Math.random() < .03) { miss(u, name, Math.random() < .5 ? 'Miss' : 'Dodge'); g.energy(g.ABIL.cost * .8 | 0); return false; } return true; },
    strike(name, n, o = {}) { const u = g.P.foe; act(); if (!o.sure && !g.land(name)) return false; const big = Math.random() < crit(); g.hold = null; deal(u, n * might() * roll() * (big ? 2 : 1), name, { big }); if (!o.school) poison(u); return true; },
    bleed(key, name, len, every, n) { g.wounds[g.P.foe][key] = { name, from: g.t, to: g.t + len + .05, next: g.t + every, every, n: n * might() }; },
    mark(key, len) { g.wounds[g.P.foe][key] = { from: g.t, to: g.t + len }; },
    deathMark(n, cap) { act(); g.wounds[g.P.foe].mark = { from: g.t, to: g.t + 6, n, sum: 0, cap: cap * (g.P.buffs["Elune's Light"] ? 1.08 : 1) * might() }; },
    gain(n) { g.P.points = Math.min(5, g.P.points + n); }, spent() { g.P.points = Math.random() < .6 ? 1 : 0; }, energy(n) { g.P.energy = cl(g.P.energy + n, 0, 100); },
    buff(name, len) { g.P.buffs[name] = { from: g.t, to: g.t + len }; }, heal(n) { g.P.hp = Math.min(g.P.max, g.P.hp + n); tell({ me: true, n: Math.round(n), heal: true }); },
    hide(name, len) { g.P.stealth = name; g.P.hidden = g.t + len; g.P.auto = false; }, show() { g.P.stealth = false; },
    refresh(but) { for (const n in g.P.cds) if (n !== but && G.ABILITIES[n] && G.ABILITIES[n].art && !/Shadowmeld|Elune|Breadth|Potion|Charge|Dynamite/.test(n)) delete g.P.cds[n]; },
  });
  // Why something can't be pressed now, or ''
  g.why = (a) => {
    const P = g.P, t = g.t, w = P.foe >= 0 && units[P.foe]; if (P.dead) return 'You are dead'; if (a.dagger) return 'Must have a Dagger equipped in the main hand'; if (a.no) return a.no; if (a.count && (P.used[a.name] || 0) >= a.count) return 'No charges remain';
    if (g.left(a.name) > 0 && !(a.name === 'Stealth' && P.stealth)) return 'Ability is not ready yet'; if (a.gcd !== false && P.gcd > t) return ' '; if (a.calm && t >= 0 && !P.stealth) return "You can't do that while in combat";
    if (a.foe) { if (!w || !g.up(w)) return 'You have no target'; if (a.open && !P.stealth && !(a.name === 'Garrote' || a.name === 'Ambush' ? P.buffs['Ghostly Strike'] : 0)) return 'You must be in Stealth'; if (a.ends && !P.points) return 'That ability requires combo points'; }
    if (a.cost && P.energy < a.cost) return 'Not enough energy'; if (a.foe) { if (far(P.foe) > g.reach(a)) return 'Out of range'; if (!facing(P.foe)) return 'Target needs to be in front of you'; if (a.back && !behind(P.foe)) return 'You must be behind your target'; }
    return '';
  };
  g.left = (name) => { const a = G.ABILITIES[name], c = g.P.cds[a && a.group || name]; return c ? Math.max(0, c.to - g.t) : 0; };
  g.press = (name) => {
    const a = G.ABILITIES[name], P = g.P; if (!a || g.over) return; const no = g.why(a);
    if (no) { if (no !== ' ') { say(no); went(name, true); } else if (P.gcd - g.t < .5) g.queued = { name, t: g.t }; return; }
    went(name, false); const early = a.foe && !a.hush && g.t < 0; if (early) g.t = 0; // opening on her starts the fight
    P.energy -= a.cost || 0; if (a.gcd !== false) P.gcd = g.t + 1; if (a.cd) P.cds[a.group || a.name] = { from: g.t, to: g.t + a.cd }; if (a.count) P.used[name] = (P.used[name] || 0) + 1;
    if (a.immune) { act(); miss(P.foe, name, 'Immune'); } else { g.ABIL = a; a.use(g, P.points); }
    if (a.open && P.buffs['Ghostly Strike'] && !P.stealth) delete P.buffs['Ghostly Strike'];
    if (a.foe && !a.hush) { P.stealth = false; P.auto = true; }
  };
  g.tab = () => { const l = g.foes().sort((a, b) => far(a.i) - far(b.i)); if (!l.length) return; g.P.foe = l[(l.findIndex((u) => u.i === g.P.foe) + 1) % l.length].i; };

  // ---- damage to the player and the others ----
  const wound = (n, by, crush) => { const P = g.P; if (P.dead || g.over === 'won') return; P.hp -= n; P.stealth = false; tell({ me: true, n: Math.round(n), name: by, big: crush }); if (P.hp <= 0) { P.hp = 0; P.dead = { t: g.t, by }; P.auto = false; g.over = 'lost'; g.ended = g.now; } };
  const wrong = (i, share, by) => { const m = g.mates[i]; if (m.dead || flawless) return; tell({ mate: i, n: Math.round(share * raid[i].max), name: by, big: true }); if (!random) return; m.hurt += share; if (m.hurt >= 1) m.dead = { t: g.t }; };
  const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r, living = () => raid.map((_, i) => i).filter((i) => (i === me ? !g.P.dead : alive(i)));
  // The raiders who get it wrong: those of the log, or in a random fight as many, whoever is closest.
  const clumsy = (q, n) => (random ? living().filter((i) => i !== me && raid[i].role !== 'tank').sort((a, b) => Math.hypot(g.mates[a].x - q.x, g.mates[a].z - q.z) - Math.hypot(g.mates[b].x - q.x, g.mates[b].z - q.z)).slice(0, n) : q.bad);

  // A beam burns the clumsy as often as it did in the log; then they get out of it.
  function mechanics(t) {
    const P = g.P;
    for (const q of g.barrages) {
      if (!q.set && t >= q.s - .05) { q.set = true; if (random) { const p = pos(any(living())); q.x = p.x; q.z = p.z; } q.bad = flawless ? [] : clumsy(q, q.bad.length); boss.acts.push({ act: 'barrage', t: q.s, to: q.t + .15 }); }
      if (!q.hit && t >= q.t) { q.hit = true; if (near(P, q, BLAST)) wound(3535 * roll(), 'Shadow Barrage', true); for (const i of q.bad) wrong(i, .55, 'Shadow Barrage'); g.shake = { at: g.now, k: .55 }; }
      if (q.hit && t > q.t + 1 && near(P, q, POOL) && t >= (g.poolAt || 0) || q.hit && g.poolAt > t + 2) { g.poolAt = t + 1; if (near(P, q, POOL)) wound(420 * roll(), 'Shadow Barrage'); }
    }
    for (const q of g.fans) {
      if (!q.set && t >= q.s - 1.2) { q.set = true; if (random) { const l = living().filter((i) => raid[i].role !== 'tank'), p = pos(any(l.length ? l : [me])); q.x = p.x; q.z = p.z; } q.bad = flawless ? [] : clumsy(q, q.bad.length); boss.acts.push({ act: 'fan', t: q.t }); q.from = F.at(boss.g, q.s - .1); }
      if (!q.hit && t >= q.t) { q.hit = true; if (near(P, q, FAN)) { wound(2100 * roll(), 'Fan of Knives', true); if (!P.dead) P.ills['Fan of Knives'] = { from: t, to: t + 15, next: t + 3, art: 1292396 }; } for (const i of q.bad) wrong(i, .32, 'Fan of Knives'); }
    }
    for (const q of g.kicks) if (!q.hit && t >= q.t) { q.hit = true; const b = g.boss, d = Math.hypot(P.x - b.x, P.z - b.z), a = Math.atan2(-(P.z - b.z), P.x - b.x); if (d < 8 && off(a, b.f) < 1) { wound(1300 * roll(), 'Forceful Kick', true); P.pushed = { a, t, v: 24 }; P.vy = 9; } }
    for (const q of g.calls) {
      if (!q.set && t >= q.t) { q.set = true; const w = random || q.who < 0 ? any(living().filter((i) => raid[i].role !== 'tank').concat(random ? [] : [])) : q.who; q.who = w === undefined ? me : w; const p = pos(q.who); q.x = p.x; q.z = p.z; q.path = []; q.bad = flawless ? [] : clumsy(q, q.bad.length); q.s = q.t + 3; q.e = q.s + 10; if (q.who === me) P.ills['Mark of the Raven'] = { from: t, to: q.e, art: 1310753, long: 13 };
        R.rays.push({ u: q.u, s: q.s, e: q.e, who: q.who, end: (at) => q.path[cl(Math.round((at - q.s) * 20), 0, q.path.length - 1)] || { x: q.x, z: q.z } }); }
      if (q.set && t >= q.s && t < q.e) { const gone = q.who === me ? P.dead : g.mates[q.who].dead, p = pos(q.who); if (!gone) { const d = Math.hypot(p.x - q.x, p.z - q.z), k = Math.min(1, 4 * g.dt / (d || 1)); if (d > .3) { q.x += (p.x - q.x) * k; q.z += (p.z - q.z) * k; } } const n = Math.round((t - q.s) * 20); while (q.path.length <= n) q.path.push({ x: q.x, z: q.z });
        if (t >= (q.burn || q.s)) { q.burn = t + 1; if (near(P, q, BEAM)) wound(1700 * roll(), 'Mark of the Raven', true); for (const i of q.bad) if (q.burns > 0 && near(g.mates[i], q, BEAM + 1.5)) { q.burns--; wrong(i, .26, 'Mark of the Raven'); } if (random && q.burns <= 0) q.bad = []; } }
    }
    const n = night(t); if (n && t >= (g.gnaw || 0) || g.gnaw > t + 2) { g.gnaw = t + 1; if (n) wound(140, 'Deepening Shadows'); }
    const w = traps.find((q) => t >= q.from + .8 && t < q.to - .6); if (w && !P.air && P.root < t) for (const q of w.traps) if (q.late < 9 && near(P, q, 1.3)) { q.late = 1e9; wound(3000 * roll(), 'Trap of Night', true); P.root = t + 3; /* what a trap does is by feel: no log has one going off */ P.ills['Trap of Night'] = { from: t, to: t + 3, art: 1305350 }; }
    for (const k in P.ills) { const q = P.ills[k]; if (t >= q.to) delete P.ills[k]; else if (q.next && t >= q.next) { q.next += 3; wound(640 * roll(), k); } }
    // the healers
    if (!P.dead && P.hp < P.max) { P.hp = Math.min(P.max, P.hp + 90 * g.dt); if (P.hp < P.max * .8 && !g.nextHeal) g.nextHeal = t + 1.1 + Math.random() * 1.3; if (g.nextHeal && t >= g.nextHeal) { g.nextHeal = 0; if (living().some((i) => i !== me && raid[i].role === 'healer')) g.heal(1500 * roll()); } }
  }

  // ---- the others: the log's way, but out of what is bad if they know better ----
  function teammates(t, dt) {
    const bad = []; for (const q of g.barrages) if (q.set && t < q.t) bad.push({ q, r: BLAST + 1.5, bad: q.bad }); else if (q.hit) bad.push({ q, r: POOL + .7, bad: [] });
    for (const q of g.fans) if (q.set && t < q.t) bad.push({ q, r: FAN + 1, bad: q.bad }); for (const q of g.calls) if (q.set && t < q.e) bad.push({ q, r: BEAM + 2.5, bad: q.bad, soft: t < q.s });
    for (const m of g.mates) {
      const i = m.i; if (i === me) continue; const l = F.at(raid[i].g, t); if (!flawless && !random && F.down(i, t)) { if (!m.dead) m.dead = { t }; } else if (!random && m.dead) m.dead = null;
      if (m.dead) { m.v = 0; continue; }
      const steer = flawless || random; let x = l.x, z = l.z;
      if (steer) {
        let wx = 0, wz = 0, run = false; const cx = l.x + m.ox, cz = l.z + m.oz;
        for (const h of bad) { let dx = cx - h.q.x, dz = cz - h.q.z, d = Math.hypot(dx, dz); if (d < .1) { dx = Math.cos(i * 2.4); dz = Math.sin(i * 2.4); d = 1; } if (h.bad.includes(i)) { if (d > h.r * .45 && d < 40) { wx -= dx / d; wz -= dz / d; run = true; } } else if (d < h.r) { const c = Math.hypot(cx - MX, cz - MZ); if (c > 42) { dx -= (cx - MX) / c * d * 1.2; dz -= (cz - MZ) / c * d * 1.2; d = Math.hypot(dx, dz) || 1; } wx += dx / d; wz += dz / d; run = true; } }
        if (run) { const n = Math.hypot(wx, wz) || 1; m.ox += wx / n * 8 * dt; m.oz += wz / n * 8 * dt; }
        else { const o = Math.hypot(m.ox, m.oz), k = o ? Math.max(0, 1 - 5 * dt / o) : 0, nx = l.x + m.ox * k, nz = l.z + m.oz * k; if (!bad.some((h) => !h.bad.includes(i) && Math.hypot(nx - h.q.x, nz - h.q.z) < h.r + .3)) { m.ox *= k; m.oz *= k; } }
        x = l.x + m.ox; z = l.z + m.oz; const r = Math.hypot(x - MX, z - MZ); if (r > 50 && Math.hypot(l.x - MX, l.z - MZ) < 50) { x = MX + (x - MX) * 50 / r; z = MZ + (z - MZ) * 50 / r; m.ox = x - l.x; m.oz = z - l.z; }
      }
      const step = Math.hypot(x - m.x, z - m.z), v = step / (dt || 1e-3); m.v = lerp(m.v, Math.min(v, 14), Math.min(1, dt * 12)); m.d += Math.min(step, 1);
      const face = m.v > 2.5 && step > .001 ? Math.atan2(-(z - m.z), x - m.x) : l.f; m.f = R.turn(m.f, face, Math.min(1, dt * 12)); m.x = x; m.z = z; m.hurt = Math.max(0, m.hurt - .07 * dt);
      m.hp = steer ? cl((.55 + .45 * (F.down(i, t) ? 1 : l.h)) - m.hurt) : l.h;
    }
    // what they do to the enemies, as in the log
    const l = plan.hits; for (; hitAt < l.length && l[hitAt][0] <= t; hitAt++) { const h = l[hitAt], m = g.mates[h[1]]; if (m.dead) continue; g.dealt[h[7]] += h[2]; g.done[h[1]] += h[2]; if (!(h[4] & 2)) { m.last = h[0]; const u = units[h[7]]; if (!m.melee && F.here(u, t)) g.fx.push({ kind: 'bolt', t: h[0], i: h[1], u: h[7] }); } }
    for (const m of g.mates) m.next = 9; for (let k = hitAt; k < l.length && l[k][0] < t + .4; k++) if (!(l[k][4] & 2)) { const m = g.mates[l[k][1]]; m.next = Math.min(m.next, l[k][0] - t); }
    g.fx = g.fx.filter((q) => t - q.t < .5);
  }

  // ---- the player ----
  function player(dt, keys) {
    const P = g.P, t = g.t; if (P.dead) { P.v = 0; return; } let fx = 0, fz = 0; const c = Math.cos(P.f), s = -Math.sin(P.f), fwd = keys.fwd - keys.back, side = keys.right - keys.left;
    if (P.pushed) { const k = Math.min(1, (t - P.pushed.t) / .6); if (k >= 1) P.pushed = null; else { fx = Math.cos(P.pushed.a) * P.pushed.v * (1 - k * .4); fz = -Math.sin(P.pushed.a) * P.pushed.v * (1 - k * .4); } }
    else if (P.root < t && (fwd || side)) { const n = Math.hypot(fwd, side), sp = (fwd < 0 ? 4.5 : RUN) * (P.buffs.Sprint ? 1.7 : 1) * (P.stealth && !P.buffs.Sprint ? .8 : 1) * (night(t) ? 1 : 1); fx = (c * fwd - s * side) / n * sp; fz = (s * fwd + c * side) / n * sp; if (P.stealth === 'Shadowmeld') P.stealth = false; }
    let x = P.x + fx * dt, z = P.z + fz * dt; const r = Math.hypot(x - MX, z - MZ); if (r > RIM) { x = MX + (x - MX) * RIM / r; z = MZ + (z - MZ) * RIM / r; }
    for (const u of statues) { const p = F.at(u.g, t), d = Math.hypot(x - p.x, z - p.z); if (d < 3.2) { x = p.x + (x - p.x) * 3.2 / (d || 1); z = p.z + (z - p.z) * 3.2 / (d || 1); } }
    if (G.ground(x, z) > P.y + 1) { x = P.x; z = P.z; } const step = Math.hypot(x - P.x, z - P.z); P.v = step / (dt || 1); P.back = fwd < 0; P.d += step * (fwd < 0 ? -1 : 1); P.x = x; P.z = z; const y = G.ground(x, z);
    if (keys.jump && !P.air && P.root < t) { P.vy = 8.6; } keys.jump = false; if (P.vy > 0 || P.y > y + .35) { P.air = true; P.y += P.vy * dt; P.vy -= 24 * dt; if (P.y <= y && P.vy < 0) { P.y = y; P.vy = 0; P.air = false; } } else { P.y = y; P.vy = 0; P.air = false; }
    P.energy = Math.min(100, P.energy + 10 * dt); if (P.stealth && t > P.hidden) P.stealth = false; for (const k in P.buffs) if (t >= P.buffs[k].to) delete P.buffs[k];
    if (P.foe >= 0 && !g.up(units[P.foe])) { const away = P.foe; if (away !== 0 || g.over) { P.foe = 0; } } if (g.queued && P.gcd <= t) { const q = g.queued; g.queued = null; if (t - q.t < .5) g.press(q.name); }
    // auto attack, both hands
    const quick = P.buffs['Slice and Dice'] ? 1.3 : 1, can = P.auto && t >= 0 && !P.stealth && P.foe >= 0 && g.up(units[P.foe]) && far(P.foe) <= REACH && facing(P.foe);
    if (can) for (const [k, every, n] of [['mh', 2.6, 210], ['oh', 1.5, 57]]) if (t >= P[k]) { P[k] = t + every / quick; act(); const q = Math.random(), front = !behind(P.foe); if (q < (k === 'oh' ? .13 : .08)) miss(P.foe, 'Melee', 'Miss'); else if (q < (front ? .22 : .1)) miss(P.foe, 'Melee', front && Math.random() < .6 ? 'Parry' : 'Dodge'); else { const big = Math.random() < crit(); deal(P.foe, n * might() * roll() * (big ? 2 : 1), 'Melee', { big }); poison(P.foe); if (k === 'mh' && shaman && Math.random() < .2) deal(P.foe, 330 * roll(), 'Melee', { extra: true }); } }
    P.next = can ? Math.min(P.mh, P.oh) - t : 9;
  }
  const shaman = raid.some((r, i) => i !== me && r.cls === 'Shaman' && r.role !== 'ranged');
  function wounds(t) {
    g.wounds.forEach((w, u) => { const up = units[u] && (u === 0 ? !g.over : F.here(units[u], t)); for (const k of ['rupture', 'garrote']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (up) deal(u, q.n * (w.hemo ? 1.4 : 1) * (.96 + Math.random() * .08), q.name, { tick: true }); } if (t > q.to) delete w[k]; }
      if (w.deadly) { if (t >= w.deadly.next) { w.deadly.next += 3; if (up) deal(u, 43 * w.deadly.n * roll(), 'Deadly Poison IV', { tick: true, extra: true }); } if (t > w.deadly.to) delete w.deadly; } if (w.hemo && t > w.hemo.to) delete w.hemo;
      if (w.mark && t >= w.mark.to) { const m = w.mark; delete w.mark; if (up && m.sum) deal(u, m.sum, 'Death Mark', { extra: true, big: m.sum > m.cap * .8 }); } });
  }

  g.step = (dt, keys) => {
    g.now += dt; g.dt = dt; g.t += dt; const t = g.t; if (g.over === 'won') { player(dt, keys); teammates(Math.min(t, D.len - 2), dt); return; }
    g.boss = bossAt(t); player(dt, keys); if (g.over !== 'lost') mechanics(t); teammates(t, dt); wounds(t);
    if (g.dealt[0] >= plan.pool[0] && !g.over && t > 5) { g.over = 'won'; g.ended = g.now; g.won = t; boss.dies = t; boss.acts.push({ act: 'die', t, w: [0, 99] }); R.rays.length = 0; g.P.auto = false; }
    if (!g.over && t > D.len - 2) { g.over = 'lost'; g.ended = g.now; }
  };
  // What she is casting: { name, from, to, color }
  g.cast = () => { const t = g.t, l = [...g.barrages.filter((q) => q.set).map((q) => ({ name: 'Shadow Barrage', from: q.s, to: q.t })), ...g.fans.map((q) => ({ name: 'Fan of Knives', from: Math.min(q.t - .4, q.s + .4), to: q.t })), ...F.casts.filter((q) => q.unit === 0)].find((q) => t >= q.from && t < q.to && q.to - q.from > .25); return l && !g.over ? { ...l, color: CAST[l.name] || '#8a5cff' } : null; };
  g.reset(); return g;
};
})(globalThis.GAME);
