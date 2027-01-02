// The Protection warrior, the first tank: his own abilities, the bars, and what the standard build gives. What every tank shares is in tank.js.
// The build is the one github.com/wowsims/forever calls balanced (04-05050005-050530120301021351), its numbers are the game's own:
//   Arms: Deflection 4 (4% parry). Fury: Cruelty 5, Unbridled Wrath 5 (60%), Enrage 5
//   Protection: Shield Specialization 5 (5% block, 5 rage a block), Anticipation 5, Improved Revenge 3 (60%), Last Stand, Master of Defense 2 (5 rage a dodge or parry), Defiance 3 (20% threat),
//     Vanguard (Charge in Defensive Stance), Improved Shield Wall 2 (11 minutes sooner), Concussion Blow, Focused Rage 3 (3 less rage), Bastion 5 (10% damage), Shield Slam
// Costs, cooldowns and the threat beyond the damage are that data's as well (Sunder Armor's is the old game's, 261). Damage, how often he dodges, parries, blocks and is crushed, and what armor leaves
// of a hit come from the combat logs of seven warrior tanks. Guesses: the weapon's speed, how much a boss's magic is resisted.
(function (G) {
'use strict';
const DEF = 'Defensive Stance', BATTLE = 'Battle Stance', W = G.WARRIOR, HOLD = [DEF], ALL = 15;
const LEFT = .4, LEATHER = .6, RESISTED = .85; // of a hit after armor; of one that was measured on leather; of magic
const TALENTS = { crit: .2, hard: 2, enrage: .1, wrath: .6, off: 1, whirl: 1, rend: .82, keep: 0, miss: .09, speed: [2.4], white: [240], stance: DEF,
  hate: { 'Heroic Strike': 145, Cleave: 50, 'Shield Slam': 254, 'Sunder Armor': 261, 'Shield Bash': 25 },
  plate(n, by, g) { const X = G.boss.tank || {}, T = g.tank, P = g.P, raw = T.raw || X.raw && X.raw.test(by); n *= X.magic && X.magic.test(by) ? RESISTED : raw ? LEFT : LEATHER; if (P.buffs['Greater Stoneshield Potion']) n *= .91; if (P.buffs['Shield Wall']) n *= .4; return Math.max(0, n - (T.soak || 0)); } };
const near = (g, r) => g.foes().filter((u) => g.far(u.i) <= r + (G.boss.reach || 5) - 5 && !g.high(u.i)), shut = (P) => (P.revenge ? '' : 'Only after you block, dodge or parry'), SIDE = [BATTLE, DEF];
const OWN = {
  'Heroic Strike': { ...W['Heroic Strike'], hit: 410 }, 'Cleave': { ...W.Cleave, hit: 313 }, 'Charge': { ...W.Charge, stance: SIDE },
  'Shield Slam': { art: 23925, cost: 20, cd: 6, foe: 1, use: (g) => g.war.hit('Shield Slam', 810) },
  'Revenge': { art: 11601, cost: 5, cd: 5, foe: 1, stance: HOLD, needs: shut, lit: (P) => !!P.revenge, use: (g) => { const u = g.P.foe, was = g.done[g.me]; g.P.revenge = null; if (g.war.hit('Revenge', 615)) g.tank.mine(u, (g.done[g.me] - was) * 1.25); } }, // 2.25 times its damage as threat
  'Shield Block': { art: 2565, cost: 10, cd: 5, gcd: false, stance: HOLD, hush: 1, use: (g) => g.buff('Shield Block', 7, 2) },
  'Taunt': { art: 355, cd: 8, foe: 1, gcd: false, hush: 1, stance: HOLD, use: (g) => g.tank.taunt(g.P.foe) },
  'Mocking Blow': { art: 20560, cost: 10, cd: 120, foe: 1, stance: [BATTLE], use: (g) => { const u = g.P.foe; if (g.war.hit('Mocking Blow', 100)) g.tank.taunt(u, 6, false); } },
  'Challenging Shout': { art: 1161, cost: 5, cd: 600, hush: 1, use: (g) => { for (const u of near(g, ALL)) g.tank.taunt(u.i, 6, false); } },
  'Demoralizing Shout': { art: 11556, cost: 10, hush: 1, use: (g) => { for (const u of near(g, ALL)) { g.wounds[u.i].demo = { from: g.t, to: g.t + 45 }; g.tank.mine(u.i, 43); } } },
  'Thunder Clap': { art: 11581, cost: 20, cd: 6, stance: SIDE, hush: 1, use: (g) => { for (const u of near(g, 8).slice(0, 4)) if (g.war.hit('Thunder Clap', 156, { u: u.i, main: false, quiet: true })) g.wounds[u.i].clap = { from: g.t, to: g.t + 30 }; } },
  'Shield Bash': { art: 1672, cost: 10, cd: 12, foe: 1, stance: SIDE, use: (g) => g.war.hit('Shield Bash', 48) },
  'Concussion Blow': { art: 12809, cost: 10, cd: 45, foe: 1, use: (g) => { const u = g.P.foe; g.act(); if (!g.F.units[u].live) g.miss(u, 'Concussion Blow', 'Immune'); else g.wounds[u].stun = { from: g.t, to: g.t + 5 }; } },
  'Last Stand': { art: 12975, cd: 180, gcd: false, hush: 1, use: (g) => { const P = g.P, n = Math.round(P.max * .3); P.stood = { n, to: g.t + 20 }; P.max += n; g.buff('Last Stand', 20); g.heal(n, 'Last Stand'); } },
  'Shield Wall': { art: 871, cd: 900, stance: HOLD, hush: 1, use: (g) => g.buff('Shield Wall', 12) },
  'Greater Stoneshield Potion': { icon: 'inv_potion_69', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => g.buff('Greater Stoneshield Potion', 120) },
};
const LESS = { 'Heroic Strike': 3, Cleave: 3, Execute: 3, Overpower: 3, Rend: 3, Hamstring: 3, 'Sunder Armor': 3, Pummel: 3, 'Shield Slam': 3, Revenge: 3, 'Mocking Blow': 3, 'Thunder Clap': 3, 'Shield Bash': 3, 'Concussion Blow': 3, Whirlwind: 3, 'Challenging Shout': 3 };
const A = {}; for (const [n, a] of Object.entries({ ...W, ...OWN })) A[n] = { ...a, ...(a.cost && { cost: Math.max(0, a.cost - (LESS[n] || 0)) }), ...(n === 'Shield Wall' && { cd: 240 }) };
const WATCH = [['Bloodrage', 'Taunt', 'Shield Block', 'Shield Slam', 'Revenge', 'Thunder Clap', 'Last Stand', 'Shield Wall'], ['Challenging Shout', 'Battle Shout', 'Demoralizing Shout', 'Sunder Armor', 'Greater Stoneshield Potion', "Blackhand's Breadth", 'Cannonball Runner', 'Enrage', 'Juju Flurry', 'Concussion Blow']];
// Ours, as Fury's are laid out: what is pressed most on the side buttons, the shield, Taunt and Sunder Armor round W, what saves him on the numbers, and what takes him out of Defensive Stance with the rare things.
const BARS = [
  ['Thunder Clap', 's-KeyQ'], ['Mocking Blow', 's-KeyE'], ['Shield Bash', 's-KeyR'], ['Cleave', 's-KeyF'], ['Major Healthstone', 's-Digit1'], ['Healing Potion', 's-Digit2'], ['Greater Stoneshield Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Challenging Shout', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Shield Block', 'KeyQ'], ['Taunt', 'KeyE'], ['Heroic Strike', 'KeyR'], ['Sunder Armor', 'KeyF'], ['Last Stand', 'Digit1'], ['Shield Wall', 'Digit2'], ['Bloodrage', 'Digit3'], ["Elune's Light", 'Digit4'], ['Berserker Rage', 's-M5'], ['Shield Slam', 'M5'], ['Charge', 's-M3'], ['Heroic Strike', 'M3'],
  ['Concussion Blow', 'KeyZ'], ['Overpower', 's-KeyZ'], ['Rend', 'KeyC'], ['', 's-KeyC'], ['Demoralizing Shout', 'KeyV'], ['Battle Shout', 's-KeyV'], ['Shadowmeld', 'KeyB'], ['Retaliation', 's-KeyB'], ['Intercept', 's-M4'], ['Revenge', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Mighty Rage Potion', ''], ['Greater Shadow Protection Potion', ''], ['Major Frenzy Potion', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''],
  ['Execute', 'KeyX'], ['Recklessness', 's-KeyX'],
];
// As in fury.js; '' = one of the buttons over the bars.
const MOVED = [["Elune's Light", 'KeyX', ''], ['Mocking Blow', 's-M5', 's-KeyE'], ['Cleave', 'KeyF', 's-KeyF'], ['Sunder Armor', 'KeyC', 'KeyF'], ['Thunder Clap', 'KeyZ', 's-KeyQ'], ['Berserker Rage', 'Digit4', 's-M5'], ["Elune's Light", '', 'Digit4'], ['Execute', 's-WU', 'KeyX'], ['Recklessness', 'Digit5', 's-KeyX'], ['Challenging Shout', 's-KeyB', 'Digit5'],
  ['Retaliation', '', 's-KeyB'], ['Concussion Blow', 's-KeyZ', 'KeyZ'], ['Overpower', '', 's-KeyZ'], ['Rend', 'KeyB', 'KeyC'], ['Shadowmeld', 's-WD', 'KeyB']];
G.SPECS.prot = {
  id: 'prot', cls: 'Warrior', spec: 'Protection', role: 'tank', body: 'plate', race: 'Night Elf', hp: 9600, gcd: 1.5, power: 'rage', powers: { rage: { max: 100, start: 0, label: 'Rage' } },
  abilities: A, bars: BARS, gone: G.STANCES, moved: MOVED, big: ['Greater Stoneshield Potion', "Blackhand's Breadth", 'Cannonball Runner'], watch: WATCH, files: ['blows.js'], called: { 'Mighty Rage Potion': 'Mighty Rage' }, pics: { 'Windfury Totem': 10610 }, woes: { Taunt: 'No taunt' },
  dots: [['sunder', 11597], ['demo', 11556], ['clap', 11581], ['rend', 1777]],
  ready: (P) => [P.lost && ['He is after someone else', 'Taunt', '#ff4a3a', null], P.revenge && ['Revenge', 'Revenge', '#ffb14a', P.revenge], ...G.warriorReady(P).filter((q) => q[1] !== 'Overpower' || P.stance === BATTLE)].filter(Boolean),
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [[13965, 0, 0, 0]], wounds: { rend: 'Rend', sunder: 'Sunder Armor', demo: 'Demoralizing Shout', clap: 'Thunder Clap' } },
  sim(g, s) {
    const w = G.warrior(g, TALENTS, s), { reset, tick, late, running } = w, on = (n) => g.P.buffs[n];
    return Object.assign(w, {
      reset(P) { reset.call(w, P); P.revenge = null; P.stood = null; P.lost = false; },
      tick(t, dt) { tick.call(w, t, dt); const P = g.P; if (P.revenge && t > P.revenge.to) P.revenge = null; P.lost = !!(g.tank && g.tank.alert); if (P.stood && t > P.stood.to) { P.max -= P.stood.n; P.hp = Math.min(P.hp, P.max); P.stood = null; } },
      late(t) { late.call(w, t); for (const q of g.wounds) for (const k of ['demo', 'clap', 'stun']) if (q[k] && t > q[k].to) delete q[k]; },
      running: (q) => ({ ...running.call(w, q), 'Demoralizing Shout': q.demo, 'Thunder Clap': q.clap }),
      // ---- the tank's side, tank.js ----
      value: 120, threat: () => (g.P.stance === DEF ? 2.16 : .8),
      table: () => { const up = on('Shield Block'); return { miss: .08, dodge: .15, parry: .11, block: .32 + (up ? .75 : 0), crit: .02, crush: .07 }; },
      met(how) {
        const P = g.P; if (how !== 'dodge' && how !== 'parry' && how !== 'block') return; P.revenge = { from: g.t, to: g.t + 5 }; g.war.gain(5); const q = on('Shield Block'); if (how === 'block' && q && --q.n <= 0) delete P.buffs['Shield Block'];
      },
    });
  },
  hud: (g, { view }) => ({ update: G.blows(g, view).draw }),
  meter: { title: 'Threat', word: 'damage', rows: (g) => g.F.raid.map((_, i) => [g.tank.threat(g.P.foe >= 0 ? g.P.foe : 0, i), i]), mine: (g) => g.done[g.me] },
};
})(globalThis.GAME);
