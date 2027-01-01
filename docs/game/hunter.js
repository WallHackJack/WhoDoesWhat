// What all hunters share: Auto Shot, their shots and arrows in flight, traps, aspects, Feign Death and the cat. A spec's file (marksman.js) says which
// talents it has, adds its own shots and lays out the bars. Nobody picks talents in the game: `hunterTalents` turns a spec's into fixed bonuses.
// The sizes, crits, costs, cast times and gaps are from ten Marksmanship hunters in eleven combat logs (7,600 Auto Shots, 1,300 Aimed Shots, 650 Sniper Shots).
//
// Auto Shot goes on by itself every 2.83 seconds, also while an Aimed or Sniper Shot is being cast. For its last half second the hunter has to stand still; moving then puts it off, it doesn't lose it.
// Nothing of this can be shot at an enemy nearer than 8 yards from its edge. Up close they swing a weapon.
//
// A shot: shot: 1 = needs that distance, spends Rapid Killing and an arrow of Sniper Shot's longer reach.
// Guesses: what Rapid Killing adds (20%), how fast arrows fly, how near an enemy sets off a trap, the cat's share of its log's damage, that nothing hurts the cat, that boss debuffs others keep up are in the sizes already.
(function (G) {
'use strict';
const R = REPLAY, { cl, lerp, hash } = R;
const H = G.HUNTER = {
  hp: 6400, mana: 6200, crit: .215, times: 2, regen: 24, more: 10, // mana a second in a fight with Blessing of Wisdom and Mana Spring, and what Rapid Recuperation adds while Serpent Sting is new (28 against 18 in the logs); Judgement of Wisdom is in sim.js
  every: 2.83, wind: .5, near: 8, fly: 55,
  auto: 465, arcane: 455, multi: 400, sting: 250, volley: 183, lash: 165, cat: { swing: 76, claw: 66, crit: .2, every: 1, clawed: 2.1, run: 10 },
};
// The numbers are for one point.
G.hunterTalents = (has) => { const n = (k) => has[k] || 0; return { cheap: 1 - .02 * n('Efficiency'), times: H.times + .06 * n('Mortal Shots'), quick: n('Deadly Aspects') ? .1 : 0, recover: !!n('Rapid Recuperation'), killing: n('Rapid Killing') ? 1.2 : 1, rapid: n('Rapid Killing') ? 180 : 300 }; };

const on = (g, k) => g.P.buffs[k], might = (g, u = g.P.foe) => (on(g, 'Aspect of the Hawk') ? 1 : .96) * (on(g, 'Trueshot Aura') ? 1 : .97) * (u >= 0 && (g.wounds[u].hmark || g.given(u).some((q) => q.name === "Hunter's Mark")) ? 1.025 : 1) * (1 + G.kitMight(g.P));
const haste = (g) => (on(g, 'Quick Shots') ? 1.3 : 1) * (on(g, 'Rapid Fire') ? 1.4 : 1), slow = (s) => (g) => s / haste(g), cost = (n) => (g) => Math.round(n * g.talents.cheap);
// Sniper Shot's gift: ten more yards for three shots. An ability's `far` is read by everybody, so it is a getter; g is the fight that is on.
let now = null; const range = (n) => ({ get far() { return n + (now && now.P && now.P.buffs['Sniper Shot'] ? 10 : 0); } }), shot = (n, o) => Object.defineProperties({ foe: 1, shot: 1, ...o }, Object.getOwnPropertyDescriptors(range(n)));
const hit = (g, u, name, base, { times = g.talents.times, crit = H.crit + G.kitCrit(g.P), ...o } = {}) => { const big = Math.random() < crit; g.deal(u, base * (o.might || 1) * (.9 + Math.random() * .2) * (big ? times : 1), name, { ...o, big }); return big; };
// Off it goes: what it will do is settled as it leaves the bow. An odd one makes the weapon's enchantment flare up.
const loose = (g, name, base, u = g.P.foe, look = name) => {
  const P = g.P, p = g.state(g.F.units[u], g.t), far = Math.hypot(p.x - P.x, p.z - P.z) || 1, k = might(g, u) * (name !== 'Auto Shot' && on(g, 'Rapid Killing') ? g.talents.killing : 1); g.act();
  g.arrows.push({ name: look, u, from: g.t, to: g.t + cl(far / H.fly, .1, .8), x: P.x, y: P.y + 2.2, z: P.z, seed: g.t, land() { hit(g, u, name, base, { might: k }); if (Math.random() < .08) hit(g, u, 'Flame Lash', H.lash, { times: 1.5, extra: true }); } });
};
const near = (g, q, r, f) => { for (const u of g.foes()) { const p = g.state(u, g.t); if (!g.high(u.i) && Math.hypot(p.x - q.x, p.z - q.z) < r + u.reach * .85) f(u); } };
const lay = (kind, len, go) => (g) => { g.traps = g.traps.filter((q) => q.shut || q.kind !== kind); g.traps.push({ kind, len, go, t: g.t, x: g.P.x, z: g.P.z }); };

G.hunterSpells = () => ({
  // Not through the global cooldown and never pressed twice: it turns the shooting on and off (press() below).
  'Auto Shot': shot(35, { art: 75, gcd: false, hush: 1, says: 'Every 2.8 sec', about: 'Shoots by itself until turned off. Stand still for the last half second before each shot. Goes on during Aimed Shot and Sniper Shot.', lit: (P) => P.auto && !P.stealth }),
  'Arcane Shot': shot(35, { art: 14287, cost: cost(189), cd: 4.5, use: (g) => loose(g, 'Arcane Shot', H.arcane) }),
  'Multi-Shot': shot(35, { art: 2643, cost: cost(239), cd: 6, group: 'volley', cast: slow(.5), use(g) { const P = g.P, at = g.state(g.F.units[P.foe], g.t), l = g.foes().filter((u) => { const p = g.state(u, g.t); return u.i !== P.foe && Math.hypot(p.x - at.x, p.z - at.z) < 10 + u.reach * .85 && g.far(u.i) < g.reach(this, u.i); }).sort((a, b) => g.far(a.i) - g.far(b.i)).slice(0, 2); for (const u of [P.foe, ...l.map((u) => u.i)]) loose(g, 'Multi-Shot', H.multi, u); } }),
  'Serpent Sting': shot(35, { art: 13555, cost: cost(230), use(g) { const u = g.P.foe; g.act(); g.dot('sting', 'Serpent Sting', 15, 3, H.sting * might(g), { crit: H.crit + G.kitCrit(g.P), times: g.talents.times }); g.stung[u] = g.t + 15; g.arrows.push({ name: 'Serpent Sting', u, from: g.t, to: g.t + .4, x: g.P.x, y: g.P.y + 2.2, z: g.P.z, seed: g.t }); if (g.talents.recover) g.buff('Rapid Recuperation', 15); } }),
  'Volley': { art: 2480, cost: 490, cd: 30, foe: 1, far: 35, channel: { time: 6, ticks: 6 }, begin(g) { const p = g.state(g.F.units[g.P.foe], g.t); g.rain = { x: p.x, z: p.z, from: g.t }; }, tick: (g) => near(g, g.rain, 8, (u) => hit(g, u.i, 'Volley', H.volley, { might: might(g, u.i) })) },
  "Hunter's Mark": { art: 14325, cost: cost(60), foe: 1, far: 100, hush: 1, use: (g) => { g.mark('hmark', 120); g.wounds[g.P.foe].hmark.name = "Hunter's Mark"; } },
  'Concussive Shot': shot(35, { art: 5116, cost: cost(138), cd: 12, immune: 1 }), 'Tranquilizing Shot': shot(35, { art: 19801, cost: cost(270), cd: 20, immune: 1, hush: 1 }),
  'Rapid Fire': { art: 3045, cost: 100, cd: 180, gcd: false, hush: 1, use: (g) => g.buff('Rapid Fire', 15) },
  // One trap in 30 seconds, whichever. They lie where the hunter stands and wait there for a minute.
  'Explosive Trap': { art: 4068, cost: 520, cd: 30, group: 'trap', hush: 1, about: 'Lies at your feet. The first enemy who comes near sets it off: 433 Fire damage to all within 10 yards, then 35 every 2 seconds for 20 seconds.', use: lay('Explosive Trap', 20, (g, q) => near(g, q, 10, (u) => hit(g, u.i, 'Explosive Trap', 433, { times: 1.5 }))) },
  'Immolation Trap': { art: 10448, cost: 245, cd: 30, group: 'trap', hush: 1, about: 'Lies at your feet. Burns the first enemy who comes near for 690 Fire damage over 15 seconds.', use: lay('Immolation Trap', 0, (g, q, u) => { g.wounds[u.i].burn = { name: 'Immolation Trap', from: g.t, to: g.t + 15.05, next: g.t + 3, every: 3, n: 138, own: true, crit: H.crit, times: 1.5 }; }) },
  'Frost Trap': { art: 10230, cost: 60, cd: 30, group: 'trap', hush: 1, about: 'Lies at your feet and turns to ice for 30 seconds. Bosses are immune, and nothing in this game is slowed by it.', use: lay('Frost Trap', 30, () => 0) },
  'Freezing Trap': { art: 14311, cost: 100, cd: 30, group: 'trap', foe: 1, far: 30, immune: 1, holds: 6, about: 'Freezes your target for 6 seconds. Bosses are immune.' },
  'Raptor Strike': { art: 11585, cost: 100, cd: 6, foe: 1, use: (g) => g.strike('Raptor Strike', 390) }, 'Wing Clip': { art: 2974, cost: 80, foe: 1, use: (g) => g.strike('Wing Clip', 51) },
  'Disengage': { art: 11303, cost: 100, cd: 5, foe: 1, hush: 1, about: 'Lowers your threat on an enemy in melee range and stops the shooting.', use: (g) => { g.P.auto = false; } },
  'Feign Death': { art: 5384, cd: 30, hush: 1, says: 'Until you move or act', about: 'You lie down as if dead. Enemies nearly always lose interest in you.', use: (g) => { if (g.stop) g.stop(); g.hide('Feign Death', 360); } },
  // The Hawk is always on by itself but while the Cheetah is; that ends with the next attack or when pressed again.
  'Aspect of the Hawk': { art: 14322, no: ' ' },
  'Aspect of the Cheetah': { art: 5118, cost: 40, hush: 1, about: 'You run 30% faster, but a hit dazes you. The Hawk comes back by itself with your next attack, or when you press this again.', lit: (P) => !!P.buffs['Aspect of the Cheetah'], use: (g) => aspect(g, 'Aspect of the Cheetah') },
  'Trueshot Aura': { art: 20906, no: ' ' },
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.give('mana', 1350 + Math.random() * 900), hush: 1 },
  'Demonic Rune': { icon: 'inv_misc_rune_04', cd: 120, gcd: false, count: 5, use: (g) => g.give('mana', 900 + Math.random() * 600), hush: 1 },
  // Not to press: what these buffs look like
  'Quick Shots': { art: 1311703, no: ' ' }, 'Rapid Killing': { art: 415407, no: ' ' }, 'Rapid Recuperation': { art: 1242512, no: ' ' },
});
const ASPECTS = ['Aspect of the Hawk', 'Aspect of the Cheetah'], aspect = (g, name) => { for (const n of ASPECTS) if (n !== name) delete g.P.buffs[n]; g.buff(name, 1e7); }, hawk = (g) => aspect(g, 'Aspect of the Hawk');

// What a spec's sim(g, s) gives back, but for casts and mana (caster.js).
G.hunterRules = (g, T, { units, me }) => {
  now = g; g.talents = T; const P = () => g.P, tell = (kind, o) => { for (const f of g.hears) f(kind, o); }, AUTO = () => G.ABILITIES['Auto Shot'];
  const close = (u) => g.far(u) < g.reach({ far: H.near }, u), lying = () => P().stealth === 'Feign Death', rise = () => { if (lying()) g.show(); };
  // ---- the bow: how it is held, for the figures (../replay/figures.js asks R.hunter) ----
  const hold = (i, t) => {
    const you = i === me, m = you ? P() : g.mates[i], gone = t - m.last, c = you && m.casting, wait = you ? (m.wind ? m.wind - t : 9) : m.next ?? 9; let draw = cl(1 - wait / .5); if (c && gone > .15) draw = Math.max(draw, .35 + .65 * cl((t - c.from) / (c.to - c.from || 1)));
    return { up: draw > 0 || gone < 1.6 ? 1 : cl(1 - (gone - 1.6) / .5), draw, gone, wait, armed: gone > .14 };
  };
  R.hunter = { hold, takes: () => false, arrows() { } };

  // ---- Auto Shot ----
  function shoot(t) {
    const p = P(), u = p.foe, free = p.auto && t >= 0 && !g.over && !p.stealth && !(p.fled > t) && !(p.held && t < p.held.to) && !(p.casting && p.casting.channel) && u >= 0 && g.up(units[u]) && g.far(u) <= g.reach(AUTO(), u) && !close(u) && g.facing(u);
    const still = !p.going && !p.air && !p.pushed && !p.run; p.late = !!p.auto && free && !still && t >= p.shot - H.wind;
    if (!free || !still) { p.wind = 0; return; } if (!g.fighting()) g.begin(); if (!p.wind && t >= p.shot - H.wind) p.wind = Math.max(p.shot, t + H.wind); if (!p.wind || t < p.wind) return;
    if (on(g, 'Aspect of the Cheetah')) hawk(g); p.wind = 0; p.shot = t + H.every / haste(g); tell('press', { name: 'Auto Shot', kind: 'mana', energy: p.mana, cost: 0, points: 0, u }); loose(g, 'Auto Shot', H.auto); tell('pressed', { name: 'Auto Shot', own: true });
    if (on(g, 'Aspect of the Hawk') && Math.random() < T.quick) g.buff('Quick Shots', 12);
  }

  // ---- the cat: it goes for whatever its hunter shoots at and comes back when there is nothing to do ----
  const C = H.cat; function cat(t, dt) {
    const c = g.cat, p = P(), u = p.foe, prey = c.on >= 0 && g.up(units[c.on]) && !g.high(c.on) && !g.over ? c.on : -1; if (p.auto && u >= 0 && u !== prey && g.up(units[u]) && !g.high(u)) { c.on = u; } else if (prey < 0) c.on = -1;
    let x = p.x - Math.cos(p.f + .7) * 3, z = p.z + Math.sin(p.f + .7) * 3, stop = .4; if (c.on >= 0 && !p.dead) { const q = g.state(units[c.on], t); x = q.x; z = q.z; stop = Math.max(1.5, g.reach({}, c.on) - 2.6); if (Math.hypot(x - c.x, z - c.z) < stop + 4) { const a = q.f + Math.PI + .5; x += Math.cos(a) * stop; z -= Math.sin(a) * stop; stop = .5; } } // behind it, a little to the side
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), s = d > stop ? Math.min(C.run * dt, d - stop) : 0; if (s > 0) { const [X, Z] = g.keep(c.x + dx / d * s, c.z + dz / d * s, .8); c.d += Math.hypot(X - c.x, Z - c.z); c.x = X; c.z = Z; c.f = R.turn(c.f, Math.atan2(-dz, dx), Math.min(1, dt * 12)); } c.v = s / (dt || 1);
    if (c.on < 0 || p.dead || t < 0 || !g.fighting()) return; const q = g.state(units[c.on], t); if (Math.hypot(q.x - c.x, q.z - c.z) > g.reach({}, c.on) + .5) return; if (c.v < 1) c.f = R.turn(c.f, Math.atan2(-(q.z - c.z), q.x - c.x), Math.min(1, dt * 12));
    const bite = (name, n) => { c.last = t; if (Math.random() < .08) return; hit(g, c.on, name, n, { times: 2, crit: C.crit + G.kitCrit(p) * .5, tick: true, extra: true }); }; if (t >= c.next) { c.next = t + C.every; bite('Melee (Cat)', C.swing); } if (t >= c.claw) { c.claw = t + C.clawed; bite('Claw (Cat)', C.claw); }
  }

  return {
    crit: (name) => H.crit + G.kitCrit(P()), might: () => 1 + G.kitMight(P()),
    reset(p) { g.arrows = []; g.traps = []; g.stung = {}; g.rain = null; g.cat = { x: p.x - Math.cos(p.f + .7) * 3, z: p.z + Math.sin(p.f + .7) * 3, f: p.f, d: 0, v: 0, on: -1, next: 0, claw: 0, last: -9 }; Object.assign(p, { shot: 0, wind: 0, late: false, daze: -9 }); for (const n of ['Aspect of the Hawk', 'Trueshot Aura']) p.buffs[n] = { from: -60, to: 1e7 }; },
    why: (a) => (a.shot && P().foe >= 0 && g.up(units[P().foe]) && close(P().foe) ? 'Target too close' : ''), look: (a) => (a.shot && close(P().foe) ? 'far' : ''),
    press(a) { if (a.name !== 'Feign Death') rise(); if (on(g, 'Aspect of the Cheetah') && (a.foe && !a.hush || a.name === 'Aspect of the Cheetah')) { hawk(g); if (!a.foe) return true; } if (a.name !== 'Auto Shot') return false; P().auto = !P().auto; return true; },
    after(a) { if (!a.shot) return; const b = P().buffs, far = b['Sniper Shot']; if (far && a.name !== 'Sniper Shot' && --far.n < 1) delete b['Sniper Shot']; if (a.name !== 'Serpent Sting') delete b['Rapid Killing']; },
    speed: () => (P().daze > g.t ? .5 : on(g, 'Aspect of the Cheetah') ? 1.3 : 1), moved(own) { if (own > .1 || P().air) rise(); },
    guard(n) { if (n >= 1 && on(g, 'Aspect of the Cheetah')) { P().daze = g.t + 4; P().ills.Dazed = { from: g.t, to: g.t + 4, art: 5116 }; } return n; },
    swings: () => (P().foe >= 0 && close(P().foe) ? { hands: [['mh', 3.3, 250, .08]] } : null),
    tick(t, dt) {
      P().lying = lying(); shoot(t); cat(t, dt); const fly = g.arrows; g.arrows = []; for (const q of fly) { if (t < q.to) g.arrows.push(q); else if (q.land && g.up(units[q.u])) q.land(); }
      for (const q of g.traps) { if (!q.shut && t > q.t + 1) near(g, q, 2.5, (u) => { if (q.shut) return; q.shut = t; q.next = t + 2; q.go(g, q, u); }); else if (q.shut && q.kind === 'Explosive Trap' && t >= q.next && t <= q.shut + q.len + .05) { q.next += 2; near(g, q, 10, (u) => hit(g, u.i, 'Explosive Trap', 35, { times: 1.5, tick: true })); } } g.traps = g.traps.filter((q) => (q.shut ? t < q.shut + Math.max(1, q.len) : t < q.t + 60));
      // somebody dies of or with the sting on them: the next shot hits harder
      for (const u in g.stung) if (t > g.stung[u]) delete g.stung[u]; else if (+u && !g.up(units[u])) { delete g.stung[u]; g.buff('Rapid Killing', 20); }
    },
    late(t) { if (P().auto && P().wind) P().next = P().wind - t; for (const w of g.wounds) for (const k of ['hmark', 'stun']) if (w[k] && t > w[k].to) delete w[k]; },
    running: (w) => { const b = P().buffs; return { 'Serpent Sting': w.sting, "Hunter's Mark": w.hmark, 'Rapid Fire': b['Rapid Fire'], 'Quick Shots': b['Quick Shots'], 'Rapid Killing': b['Rapid Killing'], 'Sniper Shot': b['Sniper Shot'], "Elune's Light": b["Elune's Light"], "Blackhand's Breadth": b["Blackhand's Breadth"], 'Major Frenzy Potion': b['Major Frenzy Potion'] }; },
  };
};
// The grade reads when a cast was begun and what a channel covered as a log has it.
G.hunterDetail = (g) => (x) => {
  const z = g.zero || 0; for (const c of x.casts) { const q = g.spans.findLast((q) => !q.channel && q.name === c.name && Math.abs(q.to - z - c.t) < .2); if (q) c.begun = q.from - z; }
  for (const q of g.spans) { const from = q.from - z; if (q.channel && from > -.01 && from < x.seconds) { x.spells[q.name] = q.name; x.auras.push({ on: 'You', by: 'You', spell: q.name, from, to: Math.min(q.to - z, x.seconds), steps: [[from, 1]] }); } }
};

// ---- on screen ----
const LOOKS = { 'Auto Shot': ['#f4e9cf', 1, 6], 'Aimed Shot': ['#ffd45a', 1.3, 12], 'Multi-Shot': ['#ffb066', 1, 7], 'Arcane Shot': ['#d58bff', 1.2, 11], 'Sniper Shot': ['#ffffff', 1.7, 26], 'Serpent Sting': ['#7fe04a', 1, 9] }, FIRE = { 'Explosive Trap': '#ff7a1e', 'Immolation Trap': '#ffb23c', 'Frost Trap': '#8fd8ff' };
G.hunterView = (g, { scene, marks, glow, figs, raid, units, SIZE = 1.05 }) => {
  const T = THREE, me = g.me, pool = [], wood = new T.MeshStandardMaterial({ color: '#b98a52', roughness: .7 }), steel = new T.MeshStandardMaterial({ color: '#dfe6ee', roughness: .4 }), long = new T.CylinderGeometry(.05, .05, 2.2, 6), tip = new T.ConeGeometry(.16, .45, 6), vane = new T.BoxGeometry(.5, .4, .03);
  const arrow = (n) => { while (pool.length <= n) { const o = new T.Group(), put = (geo, m, x, rx, rz) => { const q = new T.Mesh(geo, m); q.position.x = x; q.rotation.set(rx, 0, rz); o.add(q); }; o.feather = new T.MeshStandardMaterial({ side: 2, roughness: .8 }); put(long, wood, -1.3, 0, Math.PI / 2); put(tip, steel, -.1, 0, -Math.PI / 2); for (let j = 0; j < 3; j++) put(vane, o.feather, -2.2, j * Math.PI / 3, 0); o.rotation.order = 'YZX'; scene.add(o); pool.push(o); } return pool[n]; };
  const cat = R.figure({ ...raid[me], name: 'Cat', cls: 'Druid', spec: 'Feral', race: 'Night Elf', role: 'melee', body: 'cat' }); cat.g.scale.setScalar(SIZE * .8); scene.add(cat.g); let sparks = [];
  return { draw(t, ctx) {
    const P = g.P, c = g.cat; let n = 0; const dart = (a, b, color, size) => { if (n > 40) return; const o = arrow(n++), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]; o.visible = true; o.position.set(...a); o.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))); o.scale.setScalar(size); o.feather.color.set(color); };
    for (const q of g.arrows) { const [color, size, tail] = LOOKS[q.name] || LOOKS['Auto Shot'], p = ctx.u[q.u]; if (!p) continue; const u = units[q.u], X = p.x - Math.cos(p.f) * 0 + (hash(q.seed) - .5) * Math.min(2, u.reach * .3), Z = p.z + (hash(q.seed + .4) - .5) * Math.min(2, u.reach * .3), Y = Math.max(1.2, u.tall * (.3 + hash(q.seed + .7) * .2)) + (q.u ? 0 : R.fight.lift(0, t)), far = Math.hypot(X - q.x, Z - q.z), arc = q.name === 'Sniper Shot' ? 0 : Math.min(2.2, far * .06);
      const at = (w) => [lerp(q.x, X, w), lerp(q.y, Y, w) + Math.sin(cl(w) * Math.PI) * arc, lerp(q.z, Z, w)], w = cl((t - q.from) / (q.to - q.from)), a = at(w); dart(a, at(w - .06), color, size); for (let j = 1; j < tail; j++) { const v = w - j * .025; if (v > 0) { const e = at(v); glow.put(e[0], e[1], e[2], (1 - j / tail) * size, color, .5 * (1 - j / tail)); } } if (w > .8 && !sparks.some((e) => e.seed === q.seed && e.u === q.u)) sparks.push({ t: q.to, x: X, y: Y, z: Z, color, size, seed: q.seed, u: q.u }); }
    sparks = sparks.filter((q) => t - q.t < .3 && t > q.t - 1); for (const q of sparks) { const s = t - q.t; if (s < 0) continue; glow.put(q.x, q.y, q.z, (q.size * 2.6) * (1 - s / .3), q.color, .8 * (1 - s / .3)); for (let j = 0; j < 6; j++) { const a = hash(j + q.seed) * 6.28; glow.put(q.x + Math.cos(a) * s * 9, q.y + Math.sin(a) * s * 9, q.z + Math.sin(a * 3) * s * 5, .45, q.color, 1 - s / .3); } }
    // Volley: arrows out of the sky on the place it was called down on
    if (P.casting && P.casting.name === 'Volley' && g.rain) { const { x, z } = g.rain, s = t - g.rain.from; marks.put(x, z, 8, 1, '#d58bff', .8, .15); for (let j = 0; j < 22; j++) { const k = s * 1.9 + hash(j), i = Math.floor(k), u = k - i, a = hash(j + i * 7) * 6.28, r = 8 * Math.sqrt(hash(j * 3 + i)), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = Math.max(.3, 22 * (1 - u * 1.5)); if (u < .85) dart([X, y, Z], [X - .25, y + 1, Z], '#d58bff', 1); } }
    for (; n < pool.length; n++) pool[n].visible = false;
    for (const q of g.traps) { const color = FIRE[q.kind], y = G.ground(q.x, q.z); if (!q.shut) { marks.put(q.x, q.z, 1.1, 1, color, .9, .35, 0, { y }); glow.put(q.x, y + .3, q.z, .7 + Math.sin(t * 5) * .15, color, .7); continue; }
      const s = t - q.shut; if (s < .5) { marks.put(q.x, q.z, 10 * Math.sqrt(s * 2), 1, color, 1 - s * 2, .3, 0, { y }); for (let j = 0; j < 26; j++) { const a = j * 2.4, r = s * 16 * hash(j); glow.put(q.x + Math.cos(a) * r, y + 1 + hash(j + 5) * 9 * s, q.z + Math.sin(a) * r, 2.4 * (1 - s * 2), color, .9); } } if (q.len) { const a = cl((q.len - s) * 1.5); marks.put(q.x, q.z, 10, 1, color, .7 * a, .2 * a, 0, { y }); if (q.kind === 'Explosive Trap') for (let j = 0; j < 16; j++) { const u = (t * (.7 + hash(j) * .6) + hash(j + 9)) % 1, b = j * 2.4, r = 10 * Math.sqrt(hash(j + 3)); glow.put(q.x + Math.cos(b) * r, y + u * 2.4, q.z + Math.sin(b) * r, 1.1 * (1 - u), j % 2 ? '#ffb23c' : '#ff5a1e', .7 * (1 - u) * a); } } }
    // the sting drips off them
    g.wounds.forEach((w, u) => { const b = ctx.u[u]; if (!w.sting || !b || !g.up(units[u])) return; for (let i = 0; i < 4; i++) { const q = (t * .8 + i / 4) % 1, a = i * 2.1 + u; glow.put(b.x + Math.cos(a) * 1.3, 4.5 * (1 - q), b.z + Math.sin(a) * 1.3, .4, '#7fe04a', .7); } });
    cat.g.visible = !P.dead; cat.g.position.set(c.x, G.ground(c.x, c.z), c.z); cat.g.rotation.set(0, c.f, 0); const over = g.over === 'won' ? g.now - g.ended : -1; cat.pose(t, { i: me, walk: cl(c.v / 4), step: c.d * 1.6, act: 0, over, fell: -1, wait: c.on >= 0 && c.v < 1 ? Math.max(0, c.next - t) : 9, gone: Math.min(9, t - c.last) });
  } };
};
// Over the mana: when the next Auto Shot leaves. Red = the half second to stand still for; the bar turns red all over while running holds a shot up.
G.hunterHud = (g, { $, make, view }) => {
  make('style', document.head).textContent = '#autoshot{position:relative;height:calc(var(--p)*.44);margin:0 6px calc(var(--p)*.3);border:2px solid #000;outline:max(1px,calc(2px*var(--s))) solid #7d6229;outline-offset:-1px;background:#0c0a08;overflow:hidden}#autoshot i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#fff3cf,#c9a45a)}#autoshot u{position:absolute;inset:0 0 0 auto;background:#ff3b2a66;border-left:2px solid #ff5a44}#autoshot.now i{background:linear-gradient(#fff,#ffd45a)}#autoshot.late{background:#7a1208;outline-color:#ff5a44}#autoshot.off{opacity:.35}#scope{position:absolute;left:0;top:0;border-radius:50%;border:3px solid #d8ffe2;box-shadow:0 0 0 2px #04070d,inset 0 0 0 2px #04070d;pointer-events:none;background:linear-gradient(#d8ffe2,#d8ffe2) 50% 0/2px 34% no-repeat,linear-gradient(#d8ffe2,#d8ffe2) 50% 100%/2px 34% no-repeat,linear-gradient(#d8ffe2,#d8ffe2) 0 50%/34% 2px no-repeat,linear-gradient(#d8ffe2,#d8ffe2) 100% 50%/34% 2px no-repeat}#scope.set{border-color:#ff4a3a}';
  const bar = document.createElement('div'); bar.id = 'autoshot'; $('power').prepend(bar); const fill = make('i', bar), zone = make('u', bar), scope = make('div', $('hud')); scope.id = 'scope'; scope.hidden = true; bar.tipOf = () => ['Auto Shot', [], 'Fills up to the next shot. Stand still while it is in the red part.'];
  return { update(t) {
    const P = g.P, every = H.every / haste(g), due = P.wind || Math.max(P.shot, t + (P.late ? H.wind : 0)), k = P.late ? 1 - H.wind / every : cl(1 - (due - t) / every); fill.style.width = k * 100 + '%'; zone.style.width = H.wind / every * 100 + '%'; bar.className = !P.auto || P.dead ? 'off' : P.late ? 'late' : P.wind ? 'now' : '';
    // Sniper Shot looks through a scope that closes in on its target
    const c = P.casting, p = c && c.name === 'Sniper Shot' && G.ctx && G.ctx.u[c.foe]; scope.hidden = !p; if (!p) return; const u = g.F.units[c.foe], [x, y, ok] = view.proj(p.x, view.lift(u) + view.tall(u) * .5, p.z), q = cl((t - c.from) / (c.to - c.from)), r = 26 + 90 * (1 - q) ** 1.5; scope.hidden = !ok; scope.className = c.to - t < .3 ? 'set' : ''; scope.style.cssText = `width:${r * 2}px;height:${r * 2}px;transform:translate(${x - r}px,${y - r}px);opacity:${.25 + .7 * q}`;
  } };
};
Object.assign(G.HUNTER, { on, haste, slow, cost, shot, loose });
})(globalThis.GAME);
