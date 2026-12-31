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
const LEAST = .2, EXECUTE = (extra) => (600 + 15 * extra) * .78; // 600 and 15 for each point of rage left, less the boss's armor

// stance: the ones it can be used in. next: goes off with the next main hand swing. low: only under 20% health.
G.WARRIOR = {
  'Heroic Strike': { art: 11567, cost: 15, foe: 1, gcd: false, next: 1, hit: 363 },
  'Cleave': { art: 20569, cost: 20, foe: 1, gcd: false, next: 1, hit: 290, two: 1 },
  'Whirlwind': { art: 1680, cost: 25, cd: 10, foe: 1, far: 8, stance: ZERK, use: (g) => g.war.whirl() },
  'Execute': { art: 20662, cost: 15, foe: 1, low: 1, stance: [BATTLE, BERSERKER], use: (g) => g.war.execute() },
  'Overpower': { art: 11585, cost: 5, cd: 5, foe: 1, stance: [BATTLE], needs: ['Overpower ready', 'Only after your target dodges'], use: (g) => { delete g.P.buffs['Overpower ready']; g.war.hit('Overpower', 268, { sure: true, crit: .5 }); } },
  'Rend': { art: 1777, cost: 10, foe: 1, stance: [BATTLE, DEFENSIVE], use: (g) => g.war.rend() },
  'Hamstring': { art: 7373, cost: 10, foe: 1, stance: [BATTLE, BERSERKER], use: (g) => g.war.hit('Hamstring', 38) },
  'Sunder Armor': { art: 11597, cost: 15, foe: 1, use: (g) => g.war.sunder() },
  'Pummel': { art: 6554, cost: 10, cd: 10, foe: 1, stance: ZERK, use: (g) => g.war.hit('Pummel', 42) },
  'Battle Shout': { art: 11551, cost: 10, hush: 1, use: (g) => g.war.buff('Battle Shout', 180) },
  'Bloodrage': { art: 2687, cd: 60, gcd: false, hush: 1, use: (g) => { g.war.pay(338); g.war.gain(10, 'Bloodrage'); g.war.drip = { n: 10, next: g.t + 1 }; g.war.buff('Bloodrage', 10); } },
  'Berserker Rage': { art: 18499, cd: 30, stance: ZERK, hush: 1, use: (g) => { g.war.buff('Berserker Rage', 10); if (g.war.T.berserker) g.war.gain(g.war.T.berserker, 'Berserker Rage'); } },
  'Recklessness': { art: 1719, cd: 1800, stance: ZERK, hush: 1, use: (g) => g.war.buff('Recklessness', 15) },
  'Retaliation': { art: 14251, cd: 900, stance: [BATTLE], hush: 1, use: (g) => { g.war.buff('Retaliation', 15); g.war.back = 30; } },
  'Charge': { art: 11578, cd: 15, foe: 1, far: 25, near: 8, gcd: false, stance: [BATTLE], opener: 1, use: (g) => { g.war.dash('Charge'); g.war.gain(15, 'Charge'); } },
  'Intercept': { art: 11305, cost: 10, cd: 30, foe: 1, far: 25, near: 8, gcd: false, stance: ZERK, use: (g) => { g.war.dash('Intercept'); g.war.hit('Intercept', 55); } },
  [BATTLE]: { art: 2457, cd: 1, gcd: false, group: 'stance', hush: 1, use: (g) => g.war.stand(BATTLE) },
  [DEFENSIVE]: { art: 71, cd: 1, gcd: false, group: 'stance', hush: 1, use: (g) => g.war.stand(DEFENSIVE) },
  [BERSERKER]: { art: 2458, cd: 1, gcd: false, group: 'stance', hush: 1, use: (g) => g.war.stand(BERSERKER) },
  'Mighty Rage Potion': { icon: 'inv_potion_41', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => { g.war.gain(45 + Math.random() * 30, 'Mighty Rage'); g.war.buff('Mighty Rage Potion', 20); } },
};
G.STANCES = [BATTLE, DEFENSIVE, BERSERKER];

// The warrior's side of a fight. T: what the talents give, see fury.js. do_: deal(u, n, name, o) and miss(u, name, how) of the fight.
G.warrior = (g, T, { deal, miss, hear }) => {
  const W = { T, stance: BERSERKER, next: '', drip: null, back: 0, whirls: 0 }, P = () => g.P, on = (n) => g.P.buffs[n], shaman = g.F.raid.some((r, i) => i !== g.me && r.cls === 'Shaman' && r.role !== 'ranged');
  W.reset = () => { W.stance = BERSERKER; W.next = ''; W.drip = null; W.back = 0; W.nextTired = 5; g.P.rage = 0; g.P.mh = g.P.oh = 0; };
  W.gain = (n, name = '') => { const p = P(), was = p.rage; p.rage = Math.max(0, Math.min(100, was + n)); if (name) hear('energy', { n, over: Math.max(0, was + n - 100), name }); };
  W.buff = (name, len) => { P().buffs[name] = { from: g.t, to: g.t + len }; };
  W.pay = (n) => { P().hp = Math.max(1, P().hp - n); };
  W.crit = () => (on('Recklessness') ? 1 : T.crit + (W.stance === BERSERKER ? .03 : 0) + (on("Elune's Light") ? .1 : 0) + (on("Blackhand's Breadth") ? .05 : 0));
  W.might = () => (on('Battle Shout') ? 1 : 1 / SHOUT) * (on('Death Wish') ? 1.2 : 1) * (on('Enrage') ? 1 + W.angry : 1) * (on('Major Frenzy Potion') ? 1.05 : 1) * (on('Mighty Rage Potion') ? 1.03 : 1) * (W.stance === DEFENSIVE ? .9 : 1);
  W.haste = () => (on('Flurry') ? 1 + T.flurry : 1);
  // What a hit on the player does to them, and what it gives. Plate takes more off a weapon's hit than the leather these were measured on.
  const WEAPON = /^(Melee|Kick|Fan of Knives|Shadow Barrage|Smash|Shank|Cleave)$/;
  W.takes = (n, by) => n * (WEAPON.test(by) ? .78 : 1) * (W.stance === BERSERKER ? 1.1 : W.stance === DEFENSIVE ? .9 : 1) * (on('Death Wish') ? 1.05 : 1) * (on('Recklessness') ? 1.2 : 1);
  W.hurt = (n, by) => { const blow = WEAPON.test(by), boss = g.boss && Math.hypot(g.boss.x - P().x, g.boss.z - P().z); W.gain(n * HURT * (blow ? .5 : 1)); if (T.enrage && Math.random() < .3) W.enrage(T.enrage);
    if (blow && on('Retaliation') && W.back > 0 && boss <= G.boss.reach && g.up(g.F.units[0])) { W.back--; const big = Math.random() < W.crit(); deal(0, 228 * W.might() * rnd() * (big ? 2 : 1), 'Retaliation', { big }); } };
  W.enrage = (k) => { W.angry = k; W.buff('Enrage', 12); };

  // ---- what a hit sets off ----
  // Flurry: three faster swings after a critical hit. Deep Wounds: 60% of the weapon over 12 seconds, what is left rolls into the next.
  const struck = (u, big, main = true, spends = false) => {
    const p = P(), f = on('Flurry'); if (big && T.flurry) { W.buff('Flurry', 15); on('Flurry').n = 3; } else if (f && spends && --f.n <= 0) delete p.buffs.Flurry;
    if (big && T.deep) { const w = g.wounds[u], q = w.deep, left = q ? q.n * q.ticks : 0; w.deep = { name: 'Deep Wound', from: g.t, to: g.t + 12.05, next: q ? q.next : g.t + 3, ticks: 4, n: (left + (main ? 82 : 58)) / 4 }; }
  };
  const windfury = (u) => { if (shaman && Math.random() < .2) { const big = Math.random() < W.crit(); deal(u, 290 * W.might() * rnd() * (big ? 2 : 1), 'Windfury Totem', { extra: true, big }); W.gain(RAGE * T.speed[0] * (big ? 2 : 1)); struck(u, big); } };
  // One hit of an ability on whom the player fights, or on `u`: false if it missed. Only 1 in 40 does, against a boss, with the hit from talents and gear.
  W.hit = (name, n, { sure, crit = 0, main = true, u = P().foe, quiet } = {}) => {
    P().last = g.t; if (Math.random() < (sure ? .01 : .035)) { const dodge = !sure && Math.random() < .5; miss(u, name, dodge ? 'Dodge' : 'Miss'); if (dodge) W.buff('Overpower ready', 5); if (!quiet) W.gain((g.paid || 0) * .8); return false; }
    const big = Math.random() < W.crit() + crit; deal(u, n * W.might() * rnd() * (big ? T.hard : 1), name, { big }); struck(u, big, main); if (main) windfury(u); return true;
  };
  const beside = (u, most, far) => g.foes().filter((q) => q.i !== u && g.far(q.i) <= far).slice(0, most).map((q) => q.i);
  W.whirl = () => { const u = P().foe; W.whirled = g.now; [u, ...beside(u, 3, 8 + G.boss.reach - 5)].forEach((q, i) => { W.hit('Whirlwind', (i ? 1 : T.whirl) * 262, { u: q, quiet: i }); W.hit('Whirlwind', (i ? 1 : T.whirl) * 128, { u: q, main: false, quiet: true }); }); };
  W.execute = () => { const p = P(), extra = p.rage; if (!W.hit('Execute', EXECUTE(extra))) return; p.rage = 0; };
  W.rend = () => { const w = g.wounds[P().foe]; P().last = g.t; w.rend = { name: 'Rend', from: g.t, to: g.t + 21.05, next: g.t + 3, n: 62 * T.rend * W.might() }; };
  W.sunder = () => { const w = g.wounds[P().foe]; P().last = g.t; w.sunder = { from: g.t, to: g.t + 30, n: Math.min(5, (w.sunder ? w.sunder.n : 0) + 1) }; };
  // A stance keeps 10 rage and what Improved Tactical Mastery adds.
  W.stand = (s) => { W.stance = s; P().rage = Math.min(P().rage, 10 + T.keep); };
  // Charge and Intercept: straight at them, about 25 yards a second, until in reach.
  W.dash = () => { const u = g.F.units[P().foe]; W.rush = { u, t: g.t }; };
  W.move = (dt) => { const q = W.rush, p = P(); if (!q) return null; const o = g.state(q.u, g.t), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if (d <= G.boss.reach - 1.2 || g.t - q.t > 1.4 || p.dead || !g.up(q.u)) { W.rush = null; return null; } p.f = Math.atan2(-dz, dx); const v = Math.min(28, (d - G.boss.reach + 1.3) / dt); return [dx / d * v, dz / d * v]; };

  // ---- every frame ----
  W.can = () => { const p = P(); return p.auto && g.t >= 0 && p.foe >= 0 && g.up(g.F.units[p.foe]) && g.far(p.foe) <= G.boss.reach && g.facing(p.foe); };
  const swing = (k, i) => {
    const p = P(), u = p.foe, main = !i, name = 'Melee'; p[k] = g.t + T.speed[i] / W.haste(); p.last = g.t; const a = main && W.next && G.ABILITIES[W.next];
    if (a && p.rage >= g.cost(a)) { const n = W.next; W.next = ''; g.paid = g.cost(a); p.rage -= g.paid; hear('press', { name: n, energy: p.rage + g.paid, cost: g.paid, points: 0, u }); W.hit(n, a.hit); if (a.two) for (const q of beside(u, 1, G.boss.reach + 3)) W.hit(n, a.hit, { u: q, quiet: true }); hear('pressed', { name: n }); wild(); return; }
    if (main) W.next = ''; const r = Math.random(), front = !g.behind(u), off = T.off * (k === 'oh' ? 1 : 0) || 1;
    if (r < T.miss) { miss(u, name, 'Miss'); return; } if (r < T.miss + (front ? .1 : .02)) { const parry = front && Math.random() < .5; miss(u, name, parry ? 'Parry' : 'Dodge'); if (!parry) W.buff('Overpower ready', 5); return; }
    // the rest is glancing (40%), critical or plain: one roll, as in game
    const q = Math.random(), sure = on('Recklessness'), glance = !sure && q < .4, big = sure || !glance && q < .4 + W.crit(); deal(u, T.white[i] * W.might() * rnd() * (glance ? (i ? .62 : .76) : big ? 2 : 1), name, { big });
    W.gain(RAGE * T.speed[i] * (i ? .5 * off : 1) * (big ? 2 : 1)); if (Math.random() < T.wrath) W.gain(1); struck(u, big, main, true); wild(); if (main) windfury(u); if (Math.random() < .025) W.gain(10); // that last one is a set's bonus
  };
  const wild = () => { const q = on('Reckless Swings'); if (q) { W.gain(5); if (--q.n <= 0) delete P().buffs['Reckless Swings']; } };
  W.swings = () => { const p = P(), can = W.can(); if (can) { if (g.t >= p.mh) swing('mh', 0); if (g.t >= p.oh && g.up(g.F.units[p.foe])) swing('oh', 1); } p.next = can ? Math.min(p.mh, p.oh) - g.t : 9; };
  W.tick = () => {
    const t = g.t; if (W.drip && t >= W.drip.next) { W.gain(1); W.drip.next++; if (--W.drip.n <= 0) W.drip = null; }
    if (T.calm && t > 0 && t >= (W.calm || 0)) { W.calm = t + 5; W.gain(T.calm); }
    if (W.next) { const a = G.ABILITIES[W.next]; if (P().rage < g.cost(a) || P().dead) W.next = ''; }
    g.wounds.forEach((w, u) => { for (const k of ['deep', 'rend']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += 3; if (q.ticks) q.ticks--; if (g.up(g.F.units[u])) deal(u, q.n * (k === 'deep' ? 1 : rnd()), q.name, { tick: true, extra: true }); if (q.ticks === 0) { delete w[k]; continue; } } if (t > q.to) delete w[k]; } });
  };

  // ---- pressing ----
  // Why something can't be used, beyond range, cooldown and cost.
  W.why = (a) => {
    if (a.stance && !a.stance.includes(W.stance)) return `Must be in ${a.stance.map((s) => s.replace(' Stance', '')).join(' or ')} Stance`;
    if (a.opener && g.t >= 0) return "You can't do that while in combat"; if (a.needs && !on(a.needs[0])) return a.needs[1]; if (G.STANCES.includes(a.name) && W.stance === a.name) return ' ';
    if (a.low && P().foe >= 0 && g.life(g.F.units[P().foe]) > LEAST) return 'Only below 20% health'; if (a.near && P().foe >= 0 && g.far(P().foe) < a.near + G.boss.reach - 5) return 'Target too close'; return '';
  };
  // Heroic Strike and Cleave wait for the next swing; a second press takes them back.
  W.queue = (name) => { W.next = W.next === name ? '' : name; P().auto = true; };
  return W;
};
})(globalThis.GAME);
