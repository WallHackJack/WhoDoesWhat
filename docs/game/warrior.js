// What every warrior in the game shares: rage, stances, swings with two weapons, and the abilities that need no
// talent. A spec (fury.js) adds its own abilities and says what its talents give. There is no talent tree to see:
// picking the spec picks the build.
// Costs, cooldowns, stances and rage are the game's own data (github.com/wowsims/forever). Damage, critical and
// glancing hits were worked out from one Fury warrior's combat log, on bosses and after their armor, Battle Shout included.
(function (G) {
'use strict';
const BATTLE = 'Battle Stance', DEFENSIVE = 'Defensive Stance', BERSERKER = 'Berserker Stance', ZERK = [BERSERKER], rnd = () => .9 + Math.random() * .2;
const SHOUT = 1.06; // what Battle Shout adds to every hit (its 163 attack power on top of about 2,300)
// Rage: a main hand swing gives 3.46 for each second of its speed, an off hand swing half of that, a critical one twice.
const RAGE = 3.46, HURT = .0123; // and this for each point of a spell's damage taken from a boss; a weapon's gives half
const WEAPON = /^(Melee|Forceful Kick|Fan of Knives|Furious Smash|Crystal Breaker)$/; // hits with a weapon or a fist
const LEAST = .2, EXECUTE = (extra) => (600 + 15 * extra) * .78; // 600 and 15 for each point of rage left, less the boss's armor

// Beside what specs.js says of an ability: stance: the ones it can be used in; pressed in another one it changes to one of them first, as the usual macros do, so no bar has buttons for stances. next: goes off with the next main hand swing. low: only under 20% health. near: not closer than this many yards.
G.WARRIOR = {
  'Heroic Strike': { art: 11567, cost: 15, foe: 1, gcd: false, next: 1, hit: 363, says: 'Next melee', lit: (P) => P.blow === 'Heroic Strike' },
  'Cleave': { art: 20569, cost: 20, foe: 1, gcd: false, next: 1, hit: 290, two: 1, says: 'Next melee', lit: (P) => P.blow === 'Cleave' },
  'Whirlwind': { art: 1680, cost: 25, cd: 10, foe: 1, far: 8, stance: ZERK, use: (g) => g.war.whirl() },
  'Execute': { art: 20662, cost: 15, foe: 1, low: 1, stance: [BATTLE, BERSERKER], lit: (P) => P.low, use: (g) => g.war.execute() },
  'Overpower': { art: 11585, cost: 5, cd: 5, foe: 1, stance: [BATTLE], dodged: 1, lit: (P) => !!P.dodged, use: (g) => { g.P.dodged = null; g.war.hit('Overpower', 268, { sure: true, more: .5 }); } },
  'Rend': { art: 1777, cost: 10, foe: 1, stance: [BATTLE, DEFENSIVE], use: (g) => g.war.rend() },
  'Hamstring': { art: 7373, cost: 10, foe: 1, stance: [BATTLE, BERSERKER], use: (g) => g.war.hit('Hamstring', 38) },
  'Sunder Armor': { art: 11597, cost: 15, foe: 1, use: (g) => g.war.sunder() },
  'Pummel': { art: 6554, cost: 10, cd: 10, foe: 1, stance: ZERK, use: (g) => g.war.hit('Pummel', 42) },
  'Battle Shout': { art: 11551, cost: 10, hush: 1, use: (g) => g.buff('Battle Shout', 180) },
  'Bloodrage': { art: 2687, cd: 60, gcd: false, hush: 1, use: (g) => g.war.bloodrage() },
  'Berserker Rage': { art: 18499, cd: 30, stance: ZERK, hush: 1, fearless: 1, use: (g) => { g.buff('Berserker Rage', 10); if (g.war.T.berserker) g.war.gain(g.war.T.berserker); } },
  'Recklessness': { art: 1719, cd: 1800, stance: ZERK, hush: 1, use: (g) => g.buff('Recklessness', 15) },
  'Retaliation': { art: 14251, cd: 900, stance: [BATTLE], hush: 1, use: (g) => g.war.retaliate() },
  'Charge': { art: 11578, cd: 15, foe: 1, far: 25, near: 8, gcd: false, stance: [BATTLE], opener: 1, use: (g) => { g.war.dash(); g.war.gain(15); } },
  'Intercept': { art: 11305, cost: 10, cd: 30, foe: 1, far: 25, near: 8, gcd: false, stance: ZERK, use: (g) => { g.war.dash(); g.war.hit('Intercept', 55); } },
  [BATTLE]: { art: 2457, cd: 1, gcd: false, group: 'stance', hush: 1, lit: (P) => P.stance === BATTLE, use: (g) => g.war.stand(BATTLE) },
  [DEFENSIVE]: { art: 71, cd: 1, gcd: false, group: 'stance', hush: 1, lit: (P) => P.stance === DEFENSIVE, use: (g) => g.war.stand(DEFENSIVE) },
  [BERSERKER]: { art: 2458, cd: 1, gcd: false, group: 'stance', hush: 1, lit: (P) => P.stance === BERSERKER, use: (g) => g.war.stand(BERSERKER) },
  Enrage: { art: 12880 }, Flurry: { art: 16959 }, // never pressed: for their pictures
  'Mighty Rage Potion': { icon: 'inv_potion_41', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => { g.war.gain(45 + Math.random() * 30); g.buff('Mighty Rage Potion', 20); } },
};
G.STANCES = [BATTLE, DEFENSIVE, BERSERKER];

// The warrior's rules for a fight: what specs.js calls sim(g, s). T: what the talents give, see fury.js.
G.warrior = (g, T, { deal, miss, units, raid, me }) => {
  const W = g.war = { T }, on = (n) => g.P.buffs[n], any = Math.random, up = (u) => g.up(units[u]);
  const hear = (kind, o) => { for (const f of g.hears) f(kind, o); };
  let drip = null, back = 0, calm = 0, angry = 0;
  W.gain = (n) => { g.P.rage = Math.max(0, Math.min(100, g.P.rage + n)); };
  W.pay = (n) => { g.P.hp = Math.max(1, g.P.hp - n); };
  W.bloodrage = () => { W.pay(338); W.gain(10); drip = { n: 10, next: g.t + 1 }; g.buff('Bloodrage', 10); };
  W.retaliate = () => { back = 30; g.buff('Retaliation', 15); };
  const hate = (name, u) => { if (T.hate && g.tank && T.hate[name]) g.tank.mine(u, T.hate[name]); }; // threat beyond the damage, for a tank
  const crit = () => (on('Recklessness') ? 1 : T.crit + (g.P.stance === BERSERKER ? .03 : 0) + G.kitCrit(g.P));
  const might = () => (on('Battle Shout') ? 1 : 1 / SHOUT) * (on('Death Wish') ? 1.2 : 1) * (on('Enrage') ? 1 + angry : 1) * (1 + G.kitMight(g.P)) * (on('Mighty Rage Potion') ? 1.03 : 1) * (g.P.stance === DEFENSIVE ? .9 : 1);

  // ---- what a hit sets off ----
  // Flurry: three faster swings after a critical hit. Deep Wounds: 60% of the weapon over 12 seconds, what is left rolls into the next.
  const struck = (u, big, main = true, spends = false) => {
    const f = on('Flurry'); if (big && T.flurry) g.buff('Flurry', 15, 3); else if (f && spends && --f.n <= 0) delete g.P.buffs.Flurry;
    if (big && T.deep) { const w = g.wounds[u], q = w.deep, left = q ? q.n * q.ticks : 0; w.deep = { name: 'Deep Wound', from: g.t, to: g.t + 12.05, next: q ? q.next : g.t + 3, every: 3, ticks: 4, n: (left + (main ? 82 : 58)) / 4 }; }
  };
  const windfury = (u) => { if (g.windfury() && any() < .2) { const big = any() < crit(); deal(u, 290 * might() * rnd() * (big ? 2 : 1), 'Windfury Totem', { extra: true, big }); W.gain(RAGE * T.speed[0] * (big ? 2 : 1)); struck(u, big); } };
  const dodged = () => { g.P.dodged = { from: g.t, to: g.t + 5 }; };
  // One hit of an ability on whom the player fights, or on `u`: false if it missed. Few do, with the hit from talents and gear.
  W.hit = (name, n, { sure, more = 0, main = true, u = g.P.foe, quiet } = {}) => {
    g.act(); if (any() < (sure ? .01 : .035)) { const dodge = !sure && any() < .5; miss(u, name, dodge ? 'Dodge' : 'Miss'); if (dodge) dodged(); if (!quiet) W.gain((g.paid || 0) * .8); return false; }
    const big = any() < crit() + more; deal(u, n * might() * rnd() * (big ? T.hard : 1), name, { big }); struck(u, big, main); hate(name, u); if (main) windfury(u); return true;
  };
  const beside = (u, most, far) => g.foes().filter((q) => q.i !== u && g.far(q.i) <= far).slice(0, most).map((q) => q.i);
  W.beside = beside;
  W.whirl = () => { const u = g.P.foe; [u, ...beside(u, 3, 8 + G.boss.reach - 5)].forEach((q, i) => { W.hit('Whirlwind', (i ? 1 : T.whirl) * 262, { u: q, quiet: i }); W.hit('Whirlwind', (i ? 1 : T.whirl) * 128, { u: q, main: false, quiet: true }); }); };
  W.execute = () => { if (W.hit('Execute', EXECUTE(g.P.rage))) g.P.rage = 0; }; // a miss keeps what is left
  W.rend = () => { g.act(); g.wounds[g.P.foe].rend = { name: 'Rend', from: g.t, to: g.t + 21.05, next: g.t + 3, every: 3, n: 62 * T.rend * might() }; };
  W.sunder = () => { hate('Sunder Armor', g.P.foe); const w = g.wounds[g.P.foe]; g.act(); w.sunder = { from: g.t, to: g.t + 30, n: Math.min(5, (w.sunder ? w.sunder.n : 0) + 1) }; };
  // A stance is a buff without an end, as in a log. It keeps 10 rage and what Improved Tactical Mastery adds.
  W.stand = (s) => { const P = g.P; for (const n of G.STANCES) delete P.buffs[n]; g.buff(P.stance = s, 1e9); P.rage = Math.min(P.rage, 10 + T.keep); };
  // The stance an ability has to change to first, or '': the spec's usual one if it goes there.
  const turn = (a) => { const home = T.stance || BERSERKER; return !a.stance || a.stance.includes(g.P.stance) ? '' : a.stance.includes(home) ? home : a.stance[0]; };
  // Charge and Intercept: straight at them until in reach
  W.dash = () => { const P = g.P, o = g.state(units[P.foe], g.t), dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, G.boss.reach - 1.5); P.run = { x: o.x + dx / d * r, z: o.z + dz / d * r, v: 28 }; };

  // ---- white hits ----
  const wild = () => { const q = on('Reckless Swings'); if (q) { W.gain(5); if (--q.n <= 0) delete g.P.buffs['Reckless Swings']; } };
  // Heroic Strike or Cleave in place of a main hand swing: paid now, not when it was pressed
  const blow = (a, u) => { const P = g.P, { name } = a; g.paid = g.cost(a); hear('press', { name, kind: 'rage', energy: P.rage, cost: g.paid, points: 0, u }); P.rage -= g.paid; W.hit(name, a.hit); if (a.two) for (const q of beside(u, 1, G.boss.reach + 3)) W.hit(name, a.hit, { u: q, quiet: true }); hear('pressed', { name }); g.went.push({ name, no: false, at: g.now }); if (g.went.length > 8) g.went.shift(); wild(); };
  const swing = (k, u) => {
    const P = g.P, main = k === 'mh', i = +!main, a = main && P.blow && G.ABILITIES[P.blow]; if (main) P.blow = ''; if (a && P.rage >= g.cost(a)) { blow(a, u); return true; }
    const r = any(), front = !g.behind(u), hits = T.miss; if (r < hits) { miss(u, 'Melee', 'Miss'); return true; } if (r < hits + (front ? .1 : .02)) { const parry = front && any() < .5; miss(u, 'Melee', parry ? 'Parry' : 'Dodge'); if (!parry) dodged(); return true; }
    // the rest is glancing (40%), critical or plain: one roll, as in game
    const q = any(), sure = on('Recklessness') || g.P.sure, glance = !sure && q < .4, big = sure || !glance && q < .4 + crit(); deal(u, T.white[i] * might() * rnd() * (glance ? (main ? .76 : .62) : big ? 2 : 1), 'Melee', { big });
    W.gain(RAGE * T.speed[i] * (main ? 1 : .5 * T.off) * (big ? 2 : 1)); if (any() < T.wrath) W.gain(1); struck(u, big, main, true); wild(); if (main) windfury(u); if (any() < .025) W.gain(10); /* his armor's set bonus */ return true;
  };

  return { crit, might, swing, swings: () => ({ hands: [['mh', T.speed[0]], ['oh', T.speed[1]]].slice(0, T.speed.length), quick: on('Flurry') ? 1 + T.flurry : 1 }),
    reset(P) { drip = null; back = calm = 0; P.blow = ''; P.dodged = null; P.low = false; P.stance = g.carry ? g.carry.was.stance : T.stance || BERSERKER; P.buffs[P.stance] = { from: g.t, to: 1e9 }; P.buffs['Battle Shout'] = { from: g.t, to: 100 }; },
    speed: () => (on('Bloodthirst') ? 1.1 : 1), fearless: () => on('Berserker Rage'),
    // Beyond target, range, cooldown and rage
    why(a) {
      const P = g.P, u = P.foe; if (G.STANCES.includes(a.name) && P.stance === a.name) return 'You are in it already';
      if (a.opener && g.fighting()) return "You can't do that while in combat"; if (a.dodged && !P.dodged) return 'Only after your target dodges'; if (a.needs) { const no = a.needs(P, g); if (no) return no; }
      // stances have a second of cooldown among themselves: the last half of it the press waits
      const wait = turn(a) && g.left(turn(a)); if (wait > 0) return wait < .5 ? ' ' : 'Stance is not ready yet'; if (u < 0 || !up(u)) return ''; if (a.low && g.life(units[u]) > LEAST) return 'Only below 20% health'; return a.near && g.far(u) < a.near + G.boss.reach - 5 ? 'Target too close' : '';
    },
<<<<<<< HEAD
    look(a) { const no = this.why(a); return !no || no === ' ' || /^Stance/.test(no) || G.STANCES.includes(a.name) ? '' : /close/.test(no) ? 'far' : 'no'; },
    // First the stance, which costs the rage it can't keep: if too little is left the stance is changed and the ability wants another press.
    // Heroic Strike and Cleave wait for the next swing; a second press takes them back.
    press(a) { const to = turn(a); if (to) { g.fire(G.ABILITIES[to]); if (g.P.rage < g.cost(a)) { g.error = { s: 'Not enough rage left after changing stance', cost: g.cost(a), at: performance.now() }; return true; } } if (!a.next) return false; const P = g.P; P.blow = P.blow === a.name ? '' : a.name; if (g.t >= 0) P.auto = true; return true; },
=======
    look(a) { const no = this.why(a); return !no || G.STANCES.includes(a.name) ? '' : /close/.test(no) ? 'far' : 'no'; },
    // Heroic Strike and Cleave wait for the next swing. Pressed again they go on waiting (sim.js); the other one takes their place.
    press(a) { if (!a.next) return false; const P = g.P; P.blow = a.name; if (g.t >= 0) P.auto = true; return true; },
>>>>>>> origin/main
    // What a hit on the player does and gives. Plate takes more off a weapon's hit than the leather these were measured on (a guess).
    guard(n, by) {
      const P = g.P, blade = WEAPON.test(by); n *= (blade && !T.plate ? .78 : 1) * (P.stance === BERSERKER ? 1.1 : P.stance === DEFENSIVE ? .9 : 1) * (on('Death Wish') ? 1.05 : 1) * (on('Recklessness') ? 1.2 : 1);
      if (T.plate) n = T.plate(n, by, g);
      W.gain(n * HURT * (blade ? .5 : 1)); if (T.enrage && any() < .3) { angry = T.enrage; g.buff('Enrage', 12); }
      if (blade && on('Retaliation') && back > 0 && up(0) && g.far(0) <= G.boss.reach && !g.high(0)) { back--; const big = any() < crit(); deal(0, 228 * might() * rnd() * (big ? 2 : 1), 'Retaliation', { big }); } return n;
    },
    tick(t) {
      const P = g.P; if (drip && t >= drip.next) { W.gain(1); drip.next++; if (--drip.n <= 0) drip = null; } if (T.calm && g.fighting() && t >= calm) { calm = t + 5; W.gain(T.calm); }
      if (P.dodged && t > P.dodged.to) P.dodged = null; if (P.blow && P.rage < g.cost(G.ABILITIES[P.blow])) P.blow = ''; P.low = P.foe >= 0 && up(P.foe) && !g.over && g.life(units[P.foe]) <= LEAST;
    },
    late(t) { g.wounds.forEach((w, u) => { for (const k of ['deep', 'rend']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += 3; if (q.ticks) q.ticks--; if (g.here(u)) deal(u, q.n, q.name, { tick: true, extra: true }); if (q.ticks === 0) { delete w[k]; continue; } } if (t > q.to) delete w[k]; } if (w.sunder && t > w.sunder.to) delete w.sunder; }); },
    running: (w) => ({ Rend: w.rend, 'Sunder Armor': w.sunder, ...g.P.buffs }) };
};
G.warriorReady = (P) => [P.low && ['Execute', 'Execute', '#ff4a3a', null], P.dodged && ['Overpower', 'Overpower', '#7fa8f0', P.dodged], P.buffs['Reckless Swings'] && ['Swings give 5 more rage', 'Reckless Swings', '#ff8a5a', P.buffs['Reckless Swings']]].filter(Boolean);
})(globalThis.GAME);
