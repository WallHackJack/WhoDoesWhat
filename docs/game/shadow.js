// The Shadow priest. What all priests share (Fade, Inner Focus, Inner Fire, mana potions) is in priest.js.
// The build is the one github.com/wowsims/forever takes, 14 points in Discipline, 3 in Holy, 34 in Shadow (00530200103-3-50042201251312051). Nobody picks talents in the game; what they do is in here:
//   Mind Blast every 6 seconds, Shadow Word: Pain 24 instead of 18, each tick of Mind Flay a third harder than the one before, a fifth more range, Shadow Weaving (3% a stack, five of them),
//   Devouring Plague at half price and on to others when its victim dies, Shadow Word: Death with 30% more crits under 20% health, Inner Focus.
// The numbers were measured on two Shadow priests in thirteen boss kills of one evening (Dec 29): averages of what landed without a crit, crits and misses out of 5,600 hits, cast times, cooldowns,
// mana before and after each cast. The raid's own debuffs and buffs are in them. What is a guess says so.
(function (G) {
'use strict';
const { cl, hash } = REPLAY;
const M = {
  hp: 5730, mana: 6400,
  regen: { spirit: 50, share: .5, flat: 11 }, // 36 a second while casting, Blessing of Wisdom in it, Judgement of Wisdom not (sim.js). How it splits is a guess
  miss: .03, beast: .07, // Eye of the Beast: 7% more to hit
  form: 1.1, weave: .03, leech: .1, // Shadowform; a stack of Shadow Weaving; Vampiric Embrace heals the group by this share of the damage, oneself by twice that
  back: .18, // of their health is what Shadow Word: Death costs them: 30% by its text, but Shadow resistance takes some of it and the logs show 15 to 21%
  calm: .7, // a guess: how often a hit leaves a cast alone
  early: .3, shield: 900, // the shield's size is a guess
};
// Average of a plain hit in Shadowform without Shadow Weaving, and the chance of a crit. A crit does twice as much in Shadowform, half as much again out of it, damage over time too.
const HIT = { 'Mind Blast': [1040, .15], 'Shadow Word: Death': [1035, .12], 'Shadow Word: Pain': [345, .12], 'Devouring Plague': [242, .12], 'Mind Flay': [342, .135] }, RAMP = 1.35;
const DOTS = { pain: ['Shadow Word: Pain', 24, 3], plague: ['Devouring Plague', 24, 3] };

const T = { healing: .85, quick: 0, calm: M.calm, litany: 0, cheap: () => 1 }, P0 = G.priestSpells(T);
const up = (g, n) => g.P.buffs[n], dark = (g) => !!up(g, 'Shadowform'), stacks = (g, u) => { const w = g.wounds[u] && g.wounds[u].weave; return w ? w.n : 0; };
const lands = (g, u, name) => { g.act(); if (Math.random() >= M.miss - (up(g, 'Eye of the Beast') ? M.beast : 0)) { weave(g, u); return true; } g.miss(u, name, 'Resist'); return false; };
const weave = (g, u) => { const w = g.wounds[u], n = Math.min(5, stacks(g, u) + 1); w.weave = { name: 'Shadow Weaving', from: w.weave ? w.weave.from : g.t, to: g.t + 15, n }; g.woven.push([u, g.t, n]); };
// One hit, and what Vampiric Embrace and Devouring Plague give back of it. Healing is shown once a second, not for each hit.
// SHARE: how much of extra spell damage each gets, the classic game's numbers.
const SHARE = { 'Mind Blast': .429, 'Shadow Word: Death': .429, 'Shadow Word: Pain': .167, 'Devouring Plague': .1, 'Mind Flay': .15 };
const hit = (g, u, name, { k = 1, crit = 0, tick = false, sp } = {}) => {
  const [m, odds] = HIT[name], n = m + (sp ?? G.kitSpell(g.P)) * SHARE[name], big = Math.random() < odds + crit + G.kitCrit(g.P), d = n * k * (1 + M.weave * stacks(g, u)) * (dark(g) ? 1 : 1 / M.form) * (1 + G.kitMight(g.P)) * g.roll() * (big ? dark(g) ? 2 : 1.5 : 1), kissed = g.wounds[u].embrace;
  g.deal(u, d, name, { big, tick }); if (name === 'Devouring Plague') g.P.leech += d; if (!kissed) return;
  g.P.leech += d * M.leech * 2; const five = Math.floor(g.me / 5) * 5; for (let i = five; i < five + 5; i++) { const m = i !== g.me && g.mates[i]; if (m && !m.dead && g.H) g.H.heal(i, d * M.leech, 'Vampiric Embrace', { quiet: true }); }
};
const rot = (g, key, u = g.P.foe, to = 0) => { const [name, len, every] = DOTS[key]; g.wounds[u][key] = { name, from: g.t, to: to || g.t + len + .05, next: g.t + every, every, sp: G.kitSpell(g.P) }; };
const show = (g, kind, u = g.P.foe) => g.sights.push({ kind, t: g.t, u });
const leave = (g) => { delete g.P.buffs.Shadowform; };

// half: Shadowform takes half off the price of Shadow spells. Devouring Plague costs half of that again.
const shadow = (n, o) => ({ base: n, cost: (g) => Math.round(dark(g) ? n / 2 : n), ...o }), harm = (n, o) => shadow(n, { foe: 1, far: 36, ...o });
// Holy spells end Shadowform as they begin. They only heal the priest: no raid frames here as the healers have.
const mend = (name, art, n, cost) => ({ art, cost, base: cost, cast: 1.5, hush: 1, begin: leave, use: (g) => { const big = Math.random() < .15 + G.sure(g.P); g.heal(n * g.roll() * (big ? 1.5 : 1), name); } });
const A = {
  ...Object.fromEntries(['Inner Focus', 'Inner Fire', 'Major Mana Potion', 'Dark Rune'].map((n) => [n, P0[n]])),
  'Shadowform': { art: 15473, cost: (g) => (dark(g) ? 0 : 550), hush: 1, use: (g) => { if (dark(g)) leave(g); else { g.buff('Shadowform', 1e9); show(g, 'form'); } }, lit: (P) => !P.buffs.Shadowform },
  'Mind Blast': harm(350, { art: 10947, cast: 1.5, cd: 6, use: (g) => { const u = g.P.foe; if (!lands(g, u, 'Mind Blast')) return; show(g, 'blast'); hit(g, u, 'Mind Blast', { crit: g.P.focused ? .25 : 0 }); } }),
  'Shadow Word: Pain': harm(470, { art: 10894, use: (g) => { if (lands(g, g.P.foe, 'Shadow Word: Pain')) { rot(g, 'pain'); show(g, 'pain'); } } }),
  'Devouring Plague': harm(492, { art: 19280, use: (g) => { if (lands(g, g.P.foe, 'Devouring Plague')) { rot(g, 'plague'); show(g, 'plague'); } } }),
  // Who it doesn't kill hits back.
  'Shadow Word: Death': harm(340, { art: 1309636, cd: 18, use: (g) => { const u = g.P.foe, q = g.F.units[u], low = g.life(q) <= .2; if (!lands(g, u, 'Shadow Word: Death')) return; show(g, 'death'); hit(g, u, 'Shadow Word: Death', { crit: (g.P.focused ? .25 : 0) + (low ? M.early : 0) }); if (g.up(q)) g.recoil(); } }),
  'Mind Flay': harm(205, { art: 18807, far: 24, channel: () => ({ time: 3, ticks: 3 }), begin: (g, c) => { if (lands(g, c.foe, 'Mind Flay')) g.flays.push({ u: c.foe, from: g.t, c }); else g.stop(''); }, tick: (g, n) => hit(g, g.P.foe, 'Mind Flay', { k: RAMP ** (n - 1), tick: true }) }),
  'Vampiric Embrace': harm(40, { art: 15290, use: (g) => { if (lands(g, g.P.foe, 'Vampiric Embrace')) { g.mark('embrace', 30); show(g, 'embrace'); } } }),
  'Psychic Scream': shadow(210, { art: 10890, cd: 30, says: 'Instant, 8 yards around you', use: (g) => { g.act(); show(g, 'scream', -1); for (const u of g.foes()) if (g.far(u.i) < 8 + u.reach * .5) { if (u.live) g.wounds[u.i].stun = { from: g.t, to: g.t + 8 }; else g.miss(u.i, 'Psychic Scream', 'Immune'); } } }),
  'Fade': shadow(275, { art: 10942, cd: 30, hush: 1, use: P0.Fade.use }), // what it does is in threat.js
  'Power Word: Shield': { art: 10901, base: 500, cost: 500, cd: 4, hush: 1, use: (g) => { g.buff('Power Word: Shield', 30); g.P.ward = M.shield; g.P.ills['Weakened Soul'] = { from: g.t, to: g.t + 15, art: 6788 }; } },
  'Flash Heal': mend('Flash Heal', 10917, 1075, 380), 'Greater Heal': { ...mend('Greater Heal', 10965, 2210, 655), cast: 3 },
  'Dispel Magic': { art: 988, base: 248, cost: 248, hush: 1, use: (g) => { for (const k of ills(g).slice(0, 2)) delete g.P.ills[k]; } },
  'Shadow Weaving': { art: 15258, no: 'It comes with every Shadow spell that lands' },
};
const ills = (g) => Object.keys(g.P.ills).filter((k) => g.P.ills[k].magic);

const WATCH = [['Mind Blast', 'Shadow Word: Pain', 'Devouring Plague', 'Shadow Word: Death', 'Vampiric Embrace', 'Mind Flay', 'Inner Focus', "Elune's Light"], ['Fade', 'Power Word: Shield', 'Psychic Scream', 'Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast', 'Major Mana Potion', 'Dark Rune']];
// Nobody's own layout: what is pressed most is on 1 to 4, round W, A, S and D and on the side buttons; shield, Fade and potions are where the Holy priest has them (rogue.js says how keys are written).
const BARS = [
  ['Flash Heal', 's-KeyQ'], ['Greater Heal', 's-KeyE'], ['Dispel Magic', 's-KeyR'], ['Psychic Scream', 's-KeyF'], ['Inner Fire', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['Major Spellblasting Potion', 's-Digit3'], ['Talisman of Ascendance', 's-Digit4'], ['Shadowform', 'Digit5'], ['Eye of the Beast', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Shadow Word: Pain', 'KeyQ'], ['Devouring Plague', 'KeyE'], ['Shadow Word: Death', 'KeyR'], ['Vampiric Embrace', 'KeyF'], ['Mind Blast', 'Digit1'], ['Mind Flay', 'Digit2'], ['Shadow Word: Death', 'Digit3'], ['Power Word: Shield', 'Digit4'], ['', 's-M5'], ['Mind Blast', 'M5'], ['', 's-M3'], ['Shadow Word: Death', 'M3'],
  ['Inner Focus', 'KeyZ'], ['', 's-KeyZ'], ["Elune's Light", 'KeyC'], ['', 's-KeyC'], ['Major Mana Potion', 'KeyV'], ['Dark Rune', 's-KeyV'], ['Fade', 'KeyB'], ['', 's-KeyB'], ['Shadow Word: Pain', 's-M4'], ['Mind Flay', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Major Mana Potion', ''], ['Dark Rune', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''], ['', ''],
];

const physical = (by) => !(G.boss.dark && G.boss.dark.test(by)) && !/Blizzard|Snowdrift|Geode Pulse|Unstable Amethyst|Shadow Word/.test(by);
const rules = (g, s) => { const base = G.priestRules(g, s, T); return { ...base,
  crit: (name) => (HIT[name] ? HIT[name][1] : .15) + G.kitCrit(g.P), might: () => 1 + G.kitMight(g.P), calm: () => M.calm,
  reset(P) { base.reset(P); P.buffs.Shadowform = { from: -60, to: 1e9 }; P.ward = 0; P.leech = 0; P.sip = 0; g.sights = []; g.flays = []; g.woven = []; g.sick = []; },
  why(a) { if (a.name === 'Power Word: Shield' && g.P.ills['Weakened Soul']) return 'A more powerful shield has just been there'; if (a.name === 'Dispel Magic' && !ills(g).length) return 'Nothing to dispel'; return ''; },
  // Shadowform takes 15% off what is physical, Inner Fire's armor about a tenth; then the shield.
  guard(n, by) { const P = g.P; if (physical(by)) n *= (dark(g) ? .85 : 1) * (up(g, 'Inner Fire') ? 1 : 1.1); if (up(g, 'Power Word: Shield')) { const q = Math.min(n, P.ward); P.ward -= q; n -= q; if (P.ward < 1) delete P.buffs['Power Word: Shield']; } return n; },
  tick(t, dt) {
    base.tick(t, dt); const P = g.P;
    g.wounds.forEach((w, u) => { const unit = g.F.units[u]; for (const k in DOTS) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (g.here(u)) hit(g, u, q.name, { tick: true, sp: q.sp }); } if (t > q.to && w[k] === q) delete w[k]; } if (w.weave && t > w.weave.to) delete w.weave; if (w.plague && g.up(unit)) { const p = g.state(unit, t); g.sick[u] = { to: w.plague.to, x: p.x, z: p.z }; } });
    // The plague leaves the dead for two others within ten yards, for as long as it had left.
    g.sick.forEach((q, u) => { if (g.up(g.F.units[u])) { if (!g.wounds[u].plague) delete g.sick[u]; return; } delete g.sick[u]; if (q.to - t < 3 || g.over) return; let n = 0; for (const v of g.foes()) { if (n > 1 || g.wounds[v.i].plague) continue; const p = g.state(v, t); if (Math.hypot(p.x - q.x, p.z - q.z) < 10 + v.reach * .5) { n++; rot(g, 'plague', v.i, q.to); show(g, 'plague', v.i); } } });
    if (t >= P.sip) { P.sip = t + 1; if (P.leech >= 1 && !P.dead && P.hp < P.max) g.heal(P.leech, 'Vampiric Embrace'); P.leech = 0; }
    g.sights = g.sights.filter((q) => t - q.t < 1);
  },
  running: (w) => ({ 'Shadow Word: Pain': w.pain, 'Devouring Plague': w.plague, 'Vampiric Embrace': w.embrace, 'Inner Focus': up(g, 'Inner Focus'), "Elune's Light": up(g, "Elune's Light"), 'Eye of the Beast': up(g, 'Eye of the Beast'), 'Power Word: Shield': up(g, 'Power Word: Shield') }),
}; };

// The grade reads when a cast began, how long each Mind Flay was held and Shadow Weaving's stacks as a log has them.
const detail = (g, x) => {
  const z = g.zero || 0, on = (u) => `Creature-0-${u}`; x.form = { You: 0 };
  for (const a of x.auras) if (x.spells[a.spell] === 'Shadow Weaving' && a.by === 'You') { a.steps = g.woven.filter(([u, t]) => on(u) === a.on && t - z >= a.from - .1 && t - z <= a.to).map(([, t, n]) => [t - z, n]); if (!a.steps.length) a.steps = [[a.from, 1]]; }
  for (const c of x.casts) { const q = g.spans.findLast((q) => !q.channel && q.name === c.name && Math.abs(q.to - z - c.t) < .2); if (q) c.begun = q.from - z; }
  for (const q of g.flays) { const from = q.from - z, done = g.spans.find((o) => o.channel && o.from === q.from), to = Math.min(x.seconds, (done ? done.to : g.t) - z); if (from > -.01 && from < to) { x.spells['Mind Flay'] = 'Mind Flay'; x.auras.push({ on: on(q.u), by: 'You', spell: 'Mind Flay', from, to, steps: [[from, 1]] }); } }
};

G.SPECS.shadow = {
  id: 'shadow', idle: ['Major Frenzy Potion', 'Juju Flurry'], woes: { 'Mind Blast': 'Mind blank', 'Shadow Word: Death': 'Lost for words' }, cls: 'Priest', spec: 'Shadow', role: 'ranged', body: 'robe', race: 'Night Elf', hp: M.hp, near: 21, power: 'mana', powers: { mana: { max: M.mana, start: M.mana, gain: (P, t) => G.regen(M.regen)(P, t), label: 'Mana' } },
  abilities: A, bars: BARS, big: ['Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast'], watch: WATCH, files: ['caster.js'], dots: [['pain', 10894], ['plague', 19280], ['embrace', 15290], ['weave', 15258]],
  ready: (P) => { const g = G.shadowGame, u = P.foe >= 0 && g && g.F.units[P.foe]; return [!P.buffs.Shadowform && ['You are not in Shadowform', 'Shadowform', '#ff5a3c', null], u && g.up(u) && g.life(u) <= .2 && g.left('Shadow Word: Death') <= 0 && ['30% more likely to crit', 'Shadow Word: Death', '#ff6a8a', null]].filter(Boolean); },
  grade: { kit: new Set(['Inner Focus', "Elune's Light", 'Eye of the Beast', 'Vampiric Embrace']), gear: [], wounds: { pain: 'Shadow Word: Pain', plague: 'Devouring Plague', embrace: 'Vampiric Embrace', weave: 'Shadow Weaving' }, detail: (x) => detail(G.shadowGame, x) },
  sim(g, s) { G.shadowGame = g; g.recoil = () => s.wound(g.P.max * M.back * (.9 + Math.random() * .2), 'Shadow Word: Death'); return G.caster(g, s, rules(g, s)); },
  view: (g, v) => look(g, v), hud: (g, o) => pips(g, o),
};

// ---- what only a Shadow priest shows ----
const PURPLE = '#9a4dff', PINK = '#e06aff', DEEP = '#4c1d8c', SICK = '#8fbf3a';
const look = (g, { glow, dust, marks, figs }) => {
  // Shadowform is the replays' violet shade (../replay/fig-priest.js), which asks the fight how far each raider is in it: for the player the game says so.
  const F = REPLAY.fight, was = F.shadow; let k = 1, last = 0;
  const shade = (t, p) => { const f = figs[g.me], P = g.P, dt = Math.min(.1, Math.abs(t - last)); last = t; k = cl(k + (dark(g) && !P.dead ? dt : -dt) * 3); F.shadow = () => k; try { REPLAY.priest.shade(t, g.me, f, p, { glow, dust, size: f.g.scale.y }); } finally { F.shadow = was; } if (f.dim && P.stealth) f.paint.set(k, .38, t); };
  return { draw(t, ctx) {
    const P = g.P, hand = (s) => [P.x + Math.cos(P.f) * .9 + Math.sin(P.f) * s, P.y + 2.3, P.z - Math.sin(P.f) * .9 + Math.cos(P.f) * s]; shade(t, { x: P.x, z: P.z, f: P.f });
    // damage over time: violet wisps for Pain, a green swarm for the plague, a red thread to the priest for the embrace
    g.wounds.forEach((w, u) => { const p = ctx.u[u], unit = g.F.units[u]; if (!p || !g.up(unit)) return; const r = Math.min(4, 1 + unit.reach * .35);
      if (w.pain) for (let i = 0; i < 9; i++) { const q = (t * .45 + hash(i)) % 1, a = i * 2.4 + t * .8; glow.put(p.x + Math.cos(a) * r, .4 + q * 5, p.z + Math.sin(a) * r, .8 * (1 - q), i % 3 ? PURPLE : PINK, .55 * Math.sin(q * Math.PI)); }
      if (w.plague) for (let i = 0; i < 9; i++) { const a = t * (1.2 + hash(i)) + i * 2.1, q = r * (.7 + hash(i + 4) * .6); glow.put(p.x + Math.cos(a) * q, 1 + hash(i + 8) * 3.4 + Math.sin(t * 4 + i) * .3, p.z + Math.sin(a * 1.1) * q, .34, i % 2 ? SICK : '#c8e07a', .7); }
      if (w.embrace && !P.dead) for (let i = 0; i < 7; i++) { const q = (t * .7 + i / 7) % 1, e = Math.sin(q * Math.PI); glow.put(p.x + (P.x - p.x) * q, 2.6 + (P.y + 1.8 - 2.6) * q + e * 1.6, p.z + (P.z - p.z) * q, .32, '#ff4a6a', .6 * e); } });
    for (const q of g.sights) {
      const s = t - q.t, out = 1 - cl(s / .8), p = q.u < 0 ? { x: P.x, z: P.z } : ctx.u[q.u]; if (!p) continue;
      if (q.kind === 'blast') { for (let i = 0; i < 22; i++) { const a = i * 2.4, r = (1 - out) * (1.5 + hash(i) * 3); glow.put(p.x + Math.cos(a) * r, 3.4 + Math.sin(i * 1.7) * r * .7, p.z + Math.sin(a) * r, 1.5 * out, i % 3 ? PURPLE : '#ffffff', .8 * out); } marks.put(p.x, p.z, 1 + (1 - out) * 5, 1, PURPLE, out, .15); }
      else if (q.kind === 'death') { for (let i = 0; i < 16; i++) glow.put(p.x + (hash(i) - .5) * .7, 9 - 8 * cl(s / .18) + i * .5, p.z + (hash(i + 3) - .5) * .7, 1.5 * out, i % 2 ? '#ff3a5a' : DEEP, .7 * out); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = (1 - out) * 3.4; glow.put(p.x + Math.cos(a) * r, 2.5 + Math.sin(i) * r * .5, p.z + Math.sin(a) * r, 1.1 * out, '#ff6a8a', .7 * out); } }
      else if (q.kind === 'scream') { marks.put(p.x, p.z, 1 + 7 * (1 - out ** 3), 1, PINK, out, .2, 0, { y: P.y }); for (let i = 0; i < 20; i++) { const a = i * .314, r = 8 * (1 - out ** 3); dust.put(p.x + Math.cos(a) * r, P.y + 1.4, p.z + Math.sin(a) * r, 1.4, DEEP, .6 * out); } }
      else if (q.kind === 'form') for (let i = 0; i < 24; i++) { const a = i * 2.4 + s * 5, r = 1.6 * out; glow.put(P.x + Math.cos(a) * r, P.y + hash(i) * 4, P.z + Math.sin(a) * r, 1, i % 2 ? PURPLE : DEEP, out); }
      else for (let i = 0; i < 12; i++) { const a = i * 2.4 + s * 4, r = 2.6 * out; glow.put(p.x + Math.cos(a) * r, 1 + hash(i) * 3.5, p.z + Math.sin(a) * r, .8 * out, q.kind === 'plague' ? SICK : q.kind === 'embrace' ? '#ff4a6a' : PINK, .8 * out); }
    }
    if (P.dead) return; if (up(g, 'Power Word: Shield')) for (let i = 0; i < 12; i++) { const a = i * .524 + t * .8, y = Math.sin(i * 1.9 + t) * 1.3, r = Math.sqrt(Math.max(0, 2.9 - y * y)); glow.put(P.x + Math.cos(a) * r, P.y + 1.8 + y, P.z + Math.sin(a) * r, .55, '#ffe9b0', .45); }
    const c = P.casting; if (!c || c.a.aim) return; const n = cl((t - c.from) / (c.to - c.from || 1)), light = c.a.begin === leave, p = c.channel && ctx.u[c.foe];
    // Mind Flay: three ropes wind from the hands to the head, brighter with each tick
    if (p) { const [x, y, z] = hand(0), d = Math.hypot(p.x - x, p.z - z) || 1, X = (p.x - x) / d, Z = (p.z - z) / d, N = Math.min(60, Math.round(d * 2.4)), to = 3.4; for (let i = 0; i <= N; i++) { const q = i / N, w = Math.sin(q * Math.PI), a = q * 11 - t * 13 + i % 3 * 2.1, r = .42 * w; glow.put(x + (p.x - x) * q - Z * Math.cos(a) * r, y + (to - y) * q + Math.sin(a) * r, z + (p.z - z) * q + X * Math.cos(a) * r, .62 + n * .4, i % 3 ? PURPLE : PINK, .5 + n * .35); } for (let i = 0; i < 6; i++) { const a = t * 6 + i; glow.put(p.x + Math.cos(a) * .9, to + Math.sin(a * 1.6) * .6, p.z + Math.sin(a) * .9, 1 + n, i % 2 ? PURPLE : DEEP, .5); } return; }
    for (const s of [.55, -.55]) { const [x, y, z] = hand(s); for (let i = 0; i < 6; i++) { const a = t * 6 * Math.sign(s) + i * 1.05, r = .8 * (1 - n * .7); glow.put(x + Math.cos(a) * r, y + Math.sin(a * 1.3) * r * .6, z + Math.sin(a) * r, .4 + n * .6, light ? i % 2 ? '#ffe08a' : '#fff8dc' : i % 2 ? PURPLE : PINK, .7); } }
  } };
};
// Over the mana: Shadow Weaving on the target, five of them. They blink in the last three seconds.
function pips(g, { $, make }) {
  const css = make('style', document.head), row = document.createElement('div'); row.id = 'weave'; $('power').prepend(row);
  css.textContent = '#weave{display:flex;justify-content:center;gap:calc(var(--p)*.42);margin:0 0 calc(var(--p)*.32)}#weave i{width:calc(var(--p)*.92);height:calc(var(--p)*.92);border-radius:50%;border:2px solid #000;outline:max(2px,calc(2.5px*var(--s))) solid #5d4380;outline-offset:-1px;background:radial-gradient(circle at 60% 60%,#1c1030,#07040c);box-shadow:inset 2px 2px 5px #000}#weave i.on{outline-color:#c79bff;background:radial-gradient(circle at 35% 30%,#f0d8ff,#9a4dff 42%,#3a0f7a);box-shadow:0 0 12px #8a3dff}#weave.late i.on{animation:fray .4s infinite alternate}@keyframes fray{to{opacity:.35}}@media (prefers-reduced-motion:reduce){#weave i{animation:none!important}}';
  for (let i = 0; i < 5; i++) make('i', row); let was = '';
  return { update(t) { const w = g.P.foe >= 0 && g.wounds[g.P.foe] && g.wounds[g.P.foe].weave, n = w ? w.n : 0, late = !!w && w.to - t < 3, key = n + '|' + late; if (key === was) return; was = key; [...row.children].forEach((e, i) => e.classList.toggle('on', i < n)); row.classList.toggle('late', late); } };
}
})(globalThis.GAME);
