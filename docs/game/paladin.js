// What all paladins share: seals, judgements, echoes, auras, Consecration, the other spells, and the one weapon they swing. A spec's file (retribution.js) says what its talents give,
// how hard it hits and lays out the bars. Nobody picks talents in the game.
//
// Measured on two Retribution paladins in the combat log of Dec 29, 12 bosses each (2,072 seconds):
//   A seal lasts 30 seconds and takes a global cooldown. Command: 42% of swings strike again as Holy damage. Righteousness: every swing does a little.
//   Echoes (the talent Unsealed Wrath): a swing under Command, Righteousness, Wisdom or Light leaves an echo of that seal, three at most, 15 seconds. The first swing under another seal spends them all: each has the
//     chance its seal has (114 times three echoes of Command: none 22 times, one 56, two 29, three 7), and begins an echo of the new one. Holy Strike and Windfury neither leave nor spend any.
//   Judgement isn't on the global cooldown and leaves the seal on. Under Command or Righteousness it does damage; under the Crusader, Wisdom or Light it leaves a debuff for 40 seconds, which the paladin's own blows renew. One at a time for each paladin.
//   The Crusader's makes Holy damage 14% greater (it adds a fixed amount, this is what that came to). Other paladins in the raid keep Wisdom up (sim.js), so the Crusader's is the player's.
//   Costs are mana before and after the press. A log writes down the base cost, which is higher.
//   Vengeance: 3% more for each critical hit, five at most, 30 seconds.
// Guesses: what Seal of the Crusader, Light and Wisdom do to one's own swings (from the tooltips), the heals, the auras' share of a hit, Divine Shield's cost, and who counts as undead or a demon (UNHOLY).
//
// T, from the spec: hit (what each blow does without a crit, all debuffs up), speed (seconds between swings), crit, seals: how often a seal strikes, echo: echoes at all, vengeance: a stack's share, back: mana from each Judgement.
(function (G) {
'use strict';
const COMMAND = 'Seal of Command', RIGHT = 'Seal of Righteousness', CRUSADE = 'Seal of the Crusader', WISDOM = 'Seal of Wisdom', LIGHT = 'Seal of Light', JUSTICE = 'Seal of Justice';
G.SEALS = [COMMAND, RIGHT, CRUSADE, WISDOM, LIGHT, JUSTICE];
const ECHO = { [COMMAND]: 'Echo of Command', [RIGHT]: 'Echo of Righteousness', [WISDOM]: 'Echo of Wisdom', [LIGHT]: 'Echo of Light' }; G.ECHOES = ECHO;
const LEFT = { [CRUSADE]: ['crusader', 'Judgement of the Crusader'], [WISDOM]: ['wisdom', 'Judgement of Wisdom'], [LIGHT]: ['light', 'Judgement of Light'] }, MARKS = Object.values(LEFT).map((q) => q[0]);
const AURAS = ['Devotion Aura', 'Retribution Aura', 'Concentration Aura', 'Shadow Resistance Aura'];
const WEAPON = /^(Melee|Forceful Kick|Fan of Knives|Furious Smash|Crystal Breaker|Vicious Bite|Whelp Bite)$/; // hits with a weapon, a fist or teeth
// Exorcism and Holy Wrath only work on undead and demons. A boss's file can also say it of a unit itself: unholy: true. Kathris, her souls and Gharalis are from the log.
const UNHOLY = /Kathris|Gharalis|Fragmented Soul|^Darlissa|^Ravus|Sayaad|Umbrinoth|Felguard|Infernal|Succubus|Felhunter|Imp$|Skelet|Ghoul|Undead|Demon/;
G.unholy = (u) => !!u && (u.unholy ?? UNHOLY.test(u.name));
const CRUSADER = 1.14, HOLY = new Set([COMMAND, RIGHT, 'Judgement of Command', 'Judgement of Righteousness', 'Consecration', 'Hammer of Wrath', 'Exorcism', 'Holy Wrath', 'Holy Shock']);

const seal = (name, art, cost) => ({ art, cost, hush: 1, lit: (P) => P.seal === name, use: (g) => g.pal.seal(name) }), aura = (name, art, about) => ({ art, hush: 1, about, lit: (P) => P.aura === name, use: (g) => g.pal.aura(name) });
const forbidden = (P) => (P.ills.Forbearance ? 'You have Forbearance' : '');
// Beside what specs.js says of an ability: low: only under 20% health. unholy: only on undead and demons. needs(P, g): a reason against it, or ''.
G.paladinSpells = () => ({
  'Judgement': { art: 20271, cost: 80, cd: 8, foe: 1, far: 10, gcd: false, needs: (P) => (P.seal ? '' : 'You need a seal'), use: (g) => g.pal.judge() },
  'Holy Strike': { art: 10333, cost: 15, cd: 10, foe: 1, use: (g) => g.pal.hit('Holy Strike') },
  'Consecration': { art: 10952, cost: 302, cd: 8, use: (g) => g.pal.consecrate() },
  'Hammer of Wrath': { art: 24239, cost: 253, cd: 6, foe: 1, far: 30, low: 1, lit: (P) => P.low, use: (g) => { g.pal.throws.push({ t: g.t, u: g.P.foe, x: g.P.x, y: g.P.y, z: g.P.z }); g.pal.hit('Hammer of Wrath', { sure: true }); } },
  'Exorcism': { art: 10314, cost: 182, cd: 15, foe: 1, far: 30, unholy: 1, use: (g) => g.pal.hit('Exorcism', { sure: true, times: 1.5 }) },
  'Holy Wrath': { icon: 'spell_holy_auraoflight', cost: 480, cd: 60, cast: 2, about: '814 Holy damage to all undead and demons within 20 yards. Casting it starts the wait for your next swing over.', use: (g) => { for (const u of g.foes()) if (G.unholy(u) && g.far(u.i) < 20 + u.reach * .85) g.pal.hit('Holy Wrath', { u: u.i, sure: true, times: 1.5 }); } },
  [COMMAND]: seal(COMMAND, 17528, 185), [RIGHT]: seal(RIGHT, 12809, 177), [CRUSADE]: seal(CRUSADE, 20303, 140), [WISDOM]: seal(WISDOM, 20355, 178), [LIGHT]: seal(LIGHT, 20340, 178),
  'Hammer of Justice': { art: 10308, cost: 86, cd: 60, foe: 1, far: 10, immune: 1, holds: 6 },
  'Flash of Light': { icon: 'spell_holy_flashheal', cost: 123, cast: 1.5, hush: 1, about: 'Heals you for about 550.', use: (g) => g.heal(550 * g.roll(), 'Flash of Light') },
  'Holy Light': { art: 10329, cost: 510, cast: 2.5, hush: 1, about: 'Heals you for about 1,650.', use: (g) => g.heal(1650 * g.roll(), 'Holy Light') },
  'Lay on Hands': { art: 10310, cd: 1200, hush: 1, about: 'Heals you completely. Takes all your mana and gives back 550.', use: (g) => { g.heal(g.P.max, 'Lay on Hands'); g.P.mana = 0; g.give('mana', 550); } },
  'Divine Shield': { art: 1020, cost: 95, cd: 300, hush: 1, fearless: 1, needs: forbidden, use: (g) => { g.buff('Divine Shield', 12); g.pal.forbear(); g.pal.freed(true); } },
  'Blessing of Protection': { art: 10278, cost: 60, cd: 180, hush: 1, needs: forbidden, about: 'No weapon can hurt you for 10 seconds, but you can\'t swing or strike either. Cannot be used with Forbearance.', use: (g) => { g.buff('Blessing of Protection', 10); g.pal.forbear(); } },
  'Blessing of Freedom': { art: 1044, cost: 80, cd: 20, hush: 1, about: 'Frees you from roots, and none can hold you for 10 seconds.', use: (g) => { g.buff('Blessing of Freedom', 10); g.pal.freed(); } },
  'Cleanse': { art: 4987, cost: 95, hush: 1, needs: (P) => (Object.values(P.ills).some((q) => q.magic || q.disease || q.poison) ? '' : 'Nothing to dispel'), use: (g) => { const k = Object.keys(g.P.ills).find((n) => g.P.ills[n].magic || g.P.ills[n].disease || g.P.ills[n].poison); delete g.P.ills[k]; } },
  'Devotion Aura': aura('Devotion Aura', 10293, 'You take a little less from weapons. One aura at a time.'), 'Retribution Aura': aura('Retribution Aura', 10301, 'Whoever strikes you takes 20 Holy damage. One aura at a time.'),
  'Concentration Aura': aura('Concentration Aura', 19746, 'Hits often leave your casts alone. One aura at a time.'), 'Shadow Resistance Aura': aura('Shadow Resistance Aura', 19896, 'You take less Shadow damage. One aura at a time.'),
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.give('mana', 1350 + Math.random() * 900), hush: 1 },
  'Demonic Rune': { icon: 'inv_misc_rune_04', cd: 120, gcd: false, count: 5, use: (g) => g.give('mana', 900 + Math.random() * 600), hush: 1 },
  // Not to press: what these look like
  'Echo of Command': { art: 1311703, no: ' ' }, 'Echo of Righteousness': { art: 12809, no: ' ' }, 'Echo of Wisdom': { art: 1328206, no: ' ' }, 'Echo of Light': { art: 1328198, no: ' ' }, 'Vengeance': { art: 20050, no: ' ' },
});

// The paladin's rules for a fight: what specs.js calls sim(g, s), without casts and mana (caster.js).
G.paladinRules = (g, T, { deal, miss, units, raid, me }) => {
  const any = Math.random, on = (n) => g.P.buffs[n], up = (u) => u >= 0 && g.up(units[u]), shaman = raid.some((r, i) => i !== me && r.cls === 'Shaman' && r.role !== 'ranged'), W = g.pal = { T };
  const crit = () => T.crit + G.kitCrit(g.P), full = 1 + 5 * (T.vengeance || 0), stacks = () => (on('Vengeance') ? on('Vengeance').n : 0);
  const might = () => (1 + stacks() * (T.vengeance || 0)) / full * (1 + G.kitMight(g.P)) * (on('Divine Shield') ? .5 : 1), holy = (u, name) => (HOLY.has(name) && !g.wounds[u].crusader ? 1 / CRUSADER : 1);
  // Somebody judged by the player counts as judged for everybody
  const judged = g.judged; g.judged = (u) => !!(g.wounds[u] && g.wounds[u].wisdom) || judged(u);

  // ---- hits ----
  const grows = (big) => { if (big && T.vengeance) g.buff('Vengeance', 30, Math.min(5, stacks() + 1)); };
  const land = (u, name, n, { times = 2, ...o } = {}) => { const big = any() < crit(); deal(u, n * might() * holy(u, name) * (.92 + any() * .16) * (big ? times : 1), name, { ...o, big }); grows(big); return big; };
  // What a blow with the weapon can set off: a shaman's Windfury, the weapon's own fire, and the judgement on them goes on
  const struck = (u) => {
    for (const k of MARKS) { const q = g.wounds[u][k]; if (q) { q.to = g.t + 40; if (k === 'light' && any() < .5) g.heal(61, 'Judgement of Light'); } }
    if (shaman && any() < .2) land(u, 'Windfury Totem', T.hit.windfury, { extra: true }); if (any() < .08) land(u, 'Flame Lash', T.hit.flame, { extra: true, times: 1.5 });
  };
  const slip = (u, name) => { const r = any(), how = r < .005 ? 'Miss' : r < .035 ? 'Dodge' : r < .1 && !g.behind(u) ? 'Parry' : ''; if (how) miss(u, name, how); return !!how; };
  // One press: false if it missed
  W.hit = (name, { u = g.P.foe, sure, times } = {}) => { g.act(); if (!sure && slip(u, name)) return false; land(u, name, T.hit[name], { times }); if (!sure) struck(u); return true; };
  const strikes = (u, name) => { // what a seal does with a swing
    if (any() > (T.seals[name] ?? 1)) return false; if (name === WISDOM) g.give('mana', 90); else if (name === LIGHT) g.heal(94, LIGHT); else if (T.hit[name]) { land(u, name, T.hit[name]); if (name === COMMAND) struck(u); } return true;
  };

  // ---- seals, echoes, judgements ----
  W.seal = (name) => { const P = g.P; for (const n of G.SEALS) delete P.buffs[n]; P.seal = name; g.buff(name, 30); };
  W.aura = (name) => { const P = g.P; for (const n of AURAS) delete P.buffs[n]; P.aura = name; P.buffs[name] = { from: g.t, to: 1e9 }; };
  // { seal, name, n } of the echoes there are
  W.echo = () => { for (const s in ECHO) { const q = on(ECHO[s]); if (q) return { seal: s, name: ECHO[s], n: q.n, to: q.to }; } return null; };
  // Changed seals: the next swing spends what is there
  W.ripe = () => { const e = W.echo(); return !!e && !!g.P.seal && g.P.seal !== e.seal; };
  const release = (u) => { const e = W.echo(); let hits = 0; for (let i = 0; i < e.n; i++) if (strikes(u, e.seal)) { hits++; W.falls.push({ t: g.t + i * .11, u, seal: e.seal, n: e.n, i }); } delete g.P.buffs[e.name]; W.last = { at: g.now, n: e.n, hits, seal: e.seal }; if (W.falls.length > 24) W.falls.splice(0, 12); };
  const swung = (u) => {
    const P = g.P, s = P.seal; if (!s) return; if (T.echo && W.ripe()) release(u); strikes(u, s); if (T.echo && ECHO[s]) g.buff(ECHO[s], 15, Math.min(3, (on(ECHO[s]) ? on(ECHO[s]).n : 0) + 1));
  };
  W.judge = () => {
    const P = g.P, u = P.foe, s = P.seal; g.act(); if (T.back) g.give('mana', T.back * (s === COMMAND || s === RIGHT ? 1 : .75)); const q = LEFT[s];
    if (q) { for (const k of MARKS) for (const w of g.wounds) delete w[k]; g.wounds[u][q[0]] = { name: q[1], from: g.t, to: g.t + 40 }; W.brand = { t: g.t, u, seal: s }; return; }
    W.brand = { t: g.t, u, seal: s }; if (s === COMMAND || s === RIGHT) land(u, s.replace('Seal', 'Judgement'), T.hit[s.replace('Seal', 'Judgement')]); if (s === COMMAND) struck(u);
  };
  W.forbear = () => { g.P.ills.Forbearance = { from: g.t, to: g.t + 60, art: 25771 }; };
  W.freed = (all) => { const P = g.P; g.free(); for (const k in P.ills) if (k !== 'Forbearance' && !P.ills[k].bare && (all || /Root|Trap|Web|Brambles|Vine/.test(k))) delete P.ills[k]; };

  // ---- Consecration: a place on the floor, once a second for eight ----
  // The first four in it take all of it, the rest the lesser part, as the tooltip says.
  W.consecrate = () => { const P = g.P; g.act(); W.ground = { x: P.x, z: P.z, from: g.t, to: g.t + 8, next: g.t + 1 }; };
  const burn = (t) => { const q = W.ground; if (!q) return; while (q.next <= t && q.next <= q.to + .01) { q.next += 1; let n = 0; for (const u of g.foes()) { const p = g.state(u, t); if (g.high(u.i) || Math.hypot(p.x - q.x, p.z - q.z) > 8 + u.reach * .85) continue; if (!g.fighting()) g.begin(); const k = n++ < 4 ? 1 : .3, big = any() < crit(); deal(u.i, T.hit.Consecration * k * might() * holy(u.i, 'Consecration') * (.95 + any() * .1) * (big ? 1.5 : 1), 'Consecration', { big, tick: true }); } } if (t > q.to) W.ground = null; };

  // ---- the swing ----
  const quick = () => (g.P.seal === CRUSADE ? 1.4 : 1);
  const swing = (k, u) => {
    W.every = T.speed / quick(); if (slip(u, 'Melee')) return true; const q = any(), glance = q < .42, big = !glance && q < .42 + crit(); // one roll, as in game
    deal(u, T.hit.Melee * might() * (.92 + any() * .16) * (glance ? .63 : big ? 2.07 : 1) * (g.P.seal === CRUSADE ? 1.1 / 1.4 : 1), 'Melee', { big }); grows(big); struck(u); swung(u); return true;
  };
  const shut = () => on('Blessing of Protection');

  return { crit, might, swing, swings: () => (g.P.casting && !g.P.casting.a.moves || shut() ? null : { hands: [['mh', T.speed]], quick: quick() }),
    reset(P) { W.ground = null; W.falls = []; W.throws = []; W.brand = W.last = null; W.every = T.speed; P.low = false; P.seal = T.seal || ''; P.aura = ''; if (P.seal) g.buff(P.seal, 30); W.aura(T.aura || AURAS[0]); },
    why(a) {
      const P = g.P, u = P.foe; if (a.needs) { const no = a.needs(P, g); if (no) return no; } if (a.foe && !a.immune && shut() && !(a.far > 10)) return "Can't attack while protected"; if (AURAS.includes(a.name) && P.aura === a.name) return 'It is on already'; if (!a.foe || !up(u)) return '';
      return a.low && g.life(units[u]) > .2 ? 'Only below 20% health' : a.unholy && !G.unholy(units[u]) ? 'Only on undead and demons' : '';
    },
    look(a) { return this.why(a) && !AURAS.includes(a.name) ? 'no' : ''; },
    after(a) { if (a.cast && !a.moves) g.P.mh = g.t + T.speed / quick(); }, // a real cast starts the swing over
    fearless: () => !!on('Divine Shield'), calm: () => (g.P.aura === 'Concentration Aura' ? .35 : 0),
    guard(n, by) {
      const blade = WEAPON.test(by), P = g.P, dark = G.boss.dark; if (on('Divine Shield') || blade && on('Blessing of Protection')) return 0;
      if (blade && P.aura === 'Retribution Aura' && up(0) && g.far(0) <= G.boss.reach) deal(0, 20, 'Retribution Aura', { extra: true });
      return n * (blade ? (T.plate ?? .78) * (P.aura === 'Devotion Aura' ? .96 : 1) : P.aura === 'Shadow Resistance Aura' && (dark ? dark.test(by) : /^Shadow/.test(by)) ? .86 : 1);
    },
    tick(t) {
      const P = g.P; if (P.seal && !P.buffs[P.seal]) P.seal = ''; if (on('Blessing of Freedom') && P.root > t) W.freed(); if (on('Divine Shield') && P.root > t) W.freed(true); P.low = up(P.foe) && !g.over && g.life(units[P.foe]) <= .2; burn(t); W.throws = W.throws.filter((q) => t - q.t < 1);
    },
    late(t) { for (const w of g.wounds) for (const k of [...MARKS, 'stun']) if (w[k] && t > w[k].to) delete w[k]; },
    running: (w) => ({ 'Judgement': w.crusader || w.wisdom || w.light, 'Consecration': W.ground, ...g.P.buffs }) };
};
// Procs beside the bar
G.paladinReady = (P, g = G.game) => { const e = g && g.pal && g.pal.echo(), ripe = e && g.pal.ripe(); return [P.low && ['Under 20% health', 'Hammer of Wrath', '#ffd23c', null], e && e.n === 3 && !ripe && ['3 echoes: change seals', e.name, '#ffb04a', P.buffs[e.name]], g && g.t > 0 && !P.seal && ['No seal', 'Seal of Command', '#ff4a3a', null]].filter(Boolean); };

// ---- in the room: holy ground, hammers ----
const HUE = { [COMMAND]: '#ffb04a', [RIGHT]: '#9fd4ff', [WISDOM]: '#7fa8ff', [LIGHT]: '#ffe9b0', [CRUSADE]: '#ffce6a', [JUSTICE]: '#e8e0c8' }; G.SEALHUE = HUE;
G.paladinView = (g, { scene, marks, glow, units }) => {
  const T = THREE, { cl, hash, lerp } = REPLAY, still = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
  // the floor, painted once: gold with cracks of light
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.translate(256, 256); { const f = c.createRadialGradient(0, 0, 0, 0, 0, 246); f.addColorStop(0, '#ffdc7a90'); f.addColorStop(.75, '#ffc04a70'); f.addColorStop(.96, '#ffb52ad0'); f.addColorStop(1, '#ffb52a00'); c.fillStyle = f; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.fill(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#fff3c4'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 236, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 200, 0, 7); c.stroke();
    for (const [w, col] of [[11, '#ff9a1e70'], [4, '#fffbe6']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let j = 0; j < 11; j++) { let a = j / 11 * TAU + hash(j) * .5, x = Math.cos(a) * 16, y = Math.sin(a) * 16; c.moveTo(x, y); for (let q = 0; q < 6; q++) { a += (hash(j * 7 + q) - .5) * 1.1; const X = x + Math.cos(a) * 33, Y = y + Math.sin(a) * 33; if (Math.hypot(X, Y) > 194) break; x = X; y = Y; c.lineTo(x, y); } } c.stroke(); } }
  const skin = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), floor = new T.Mesh(new T.CircleGeometry(8, 48), skin); floor.rotation.x = -Math.PI / 2; floor.visible = false; floor.renderOrder = 2; scene.add(floor);
  // hammers of light: the head is the group's middle, the handle goes down from it
  const pool = [], head = new T.BoxGeometry(1.7, .95, .95), band = new T.BoxGeometry(.28, 1.1, 1.1), shaft = new T.CylinderGeometry(.12, .15, 2.9, 8);
  const hammer = (n) => { while (pool.length <= n) { const o = new T.Group(); o.m = new T.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }); o.w = new T.MeshBasicMaterial({ color: '#fffbe6', transparent: true, toneMapped: false, fog: false }); o.add(new T.Mesh(head, o.m)); for (const x of [-.5, .5]) { const b = new T.Mesh(band, o.w); b.position.x = x; o.add(b); } const s = new T.Mesh(shaft, o.w); s.position.y = -1.7; o.add(s); scene.add(o); pool.push(o); } return pool[n]; };
  return { draw(t, ctx) {
    const W = g.pal, q = W.ground; let n = 0;
    floor.visible = !!q; if (q) { const a = cl((t - q.from) * 5) * cl((q.to - t) * 2), y = G.ground(q.x, q.z); floor.position.set(q.x, y + .06, q.z); floor.rotation.z = q.from; const grow = still ? 1 : .3 + .7 * REPLAY.ease(cl((t - q.from) / .25)); floor.scale.setScalar(grow); const beat = (t - q.from) % 1; skin.opacity = a * (.75 + .25 * (1 - beat)); marks.put(q.x, q.z, 8 * grow, 1, '#ffe08a', .8 * a, .05, 0, { y });
      for (let j = 0; j < 26; j++) { const k = t * .6 + hash(j), i = Math.floor(k), u = k - i, d = 7.6 * Math.sqrt(hash(j * 3 + i)), b = hash(j * 5 + i) * TAU; glow.put(q.x + Math.cos(b) * d, y + .2 + u * 3, q.z + Math.sin(b) * d, .5, '#ffe08a', a * .8 * Math.sin(u * Math.PI)); } }
    const mid = (u) => { const p = ctx.u[u], w = units[u]; return p && { x: p.x, z: p.z, y: Math.max(2, Math.min(7, w.tall * .6)) + (u ? 0 : REPLAY.fight.lift(0, t)) }; };
    const show = (x, y, z, size, color, a, rx, ry, rz) => { const o = hammer(n++); o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(size); o.m.color.set(color); o.m.opacity = o.w.opacity = a; };
    // spent echoes: one hammer after the other comes down on them from the player's side
    for (const f of W.falls) { const s = t - f.t; if (s < -.15 || s > .55) continue; const p = mid(f.u); if (!p) continue; const all = f.n === 3, big = (all ? 1.15 : .85) + f.i * .12, a = Math.atan2(g.P.z - p.z, g.P.x - p.x) + (f.i - 1) * .7, r = Math.min(3, units[f.u].reach * .5), X = p.x + Math.cos(a) * r, Z = p.z + Math.sin(a) * r, col = HUE[f.seal];
      if (s < .22) { const k = still ? 1 : cl((s + .15) / .15) ** 2; show(X, p.y + 7 * (1 - k), Z, big, col, cl((s + .15) * 12) * (1 - cl((s - .08) / .14)), 0, Math.PI / 2 - a, .9 * (1 - k)); }
      if (s >= 0) { const k = 1 - cl(s / .5); glow.put(X, p.y, Z, 5 * big * k, col, .8 * k); marks.put(p.x, p.z, units[f.u].reach * .5 + s * 12 * big, 1, col, k, 0); for (let j = 0; j < 12; j++) { const b = hash(j + f.t) * TAU, d = s * (8 + 8 * hash(j + 3)); glow.put(X + Math.cos(b) * d, p.y + (hash(j + 7) - .2) * d * .9 - s * s * 12, Z + Math.sin(b) * d, .7 * k, j % 3 ? col : '#fff', k); } } }
    // Hammer of Wrath spins over to them
    for (const h of W.throws) { const s = t - h.t, p = mid(h.u); if (s < 0 || !p) continue; const len = .22, k = s / len; if (k < 1) show(lerp(h.x, p.x, k), lerp(h.y + 2.4, p.y, k) + Math.sin(k * 3.14) * 1.2, lerp(h.z, p.z, k), 1.1, '#ffd23c', 1, 0, Math.atan2(-(p.z - h.z), p.x - h.x), -k * 11); else { const e = 1 - cl((s - len) / .4); glow.put(p.x, p.y, p.z, 7 * e, '#ffd23c', .8 * e); for (let j = 0; j < 12; j++) { const b = hash(j + h.t) * TAU, d = (s - len) * 14; glow.put(p.x + Math.cos(b) * d, p.y + (hash(j) - .4) * d, p.z + Math.sin(b) * d, .8 * e, '#fff0b8', e); } } }
    // a Judgement flares up over them in the seal's color
    const b = W.brand; if (b && t >= b.t && t - b.t < .6) { const s = t - b.t, p = mid(b.u), k = 1 - s / .6; if (p) { for (let j = 0; j < 20; j++) { const y = p.y + 4 - j * .45; glow.put(p.x, y, p.z, 1.5 * k, HUE[b.seal], k); } for (let j = -4; j < 5; j++) glow.put(p.x + Math.sin(g.P.f) * j * .5, p.y + 1.6, p.z + Math.cos(g.P.f) * j * .5, 1.5 * k, HUE[b.seal], k); } }
    // in Divine Shield they stand in a bubble of light
    if (g.P.buffs['Divine Shield'] && !g.P.dead) for (let j = 0; j < 60; j++) { const y = 1 - 2 * (j + .5) / 60, r = Math.sqrt(1 - y * y), a = j * 2.4 + (still ? 0 : t); glow.put(g.P.x + Math.cos(a) * r * 2.3, g.P.y + 1.9 + y * 2.3, g.P.z + Math.sin(a) * r * 2.3, .6, '#ffe08a', .55); }
    for (; n < pool.length; n++) pool[n].visible = false;
  } };
};

// ---- on screen: the swing, the seal and its echoes ----
// #swing: the wait for the next swing, since that is when echoes are made and spent. The dark part at its end is as long as a global cooldown: a seal changed later than its start can't be changed again before the swing.
// Left the seal that is on, with the seconds it has left. Over the bar three hammers, one lit for each echo; they shake in the color of the old seal once the next swing will spend them.
G.paladinHud = (g, { $, make }) => {
  make('style', document.head).textContent = '#hud{--castat:668px}#swing{left:50%;transform:translateX(-50%);bottom:calc((577px - var(--low)*1px)*var(--s));width:max(230px,calc(420px*var(--s)));height:max(20px,calc(28px*var(--s)));box-sizing:border-box;border:1px solid #000;outline:1px solid #a58a52;background:#0b0714e0;filter:drop-shadow(0 2px 5px #000c)}#swing s{position:absolute;inset:0 auto 0 0;background:linear-gradient(#ffe9a8,#e8b23c 45%,#9a6a14)}#swing u{position:absolute;inset:0 0 0 auto;background:#0005;border-left:1px solid #fff8}#swing.off{opacity:.55}#swing i{position:absolute;right:calc(100% + 5px);top:50%;transform:translateY(-50%);height:max(32px,calc(46px*var(--s)));aspect-ratio:1;border:1px solid #000;outline:1px solid #a58a52;background:#1a1226 center/112%}#swing i.none{outline:2px solid #ff3a2a;filter:grayscale(1)}#swing i b{position:absolute;inset:auto 0 1px;text-align:center}#swing p,#swing em{position:absolute;inset:0 7px;margin:0;display:flex;align-items:center}#swing em{justify-content:flex-end}#swing p,#swing em,#swing i b{font:700 max(12px,calc(16px*var(--s)))/1 Philosopher,serif;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000,0 0 2px #000;white-space:nowrap}#echoes{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);display:flex;gap:calc(10px*var(--s))}#echoes svg{width:max(26px,calc(38px*var(--s)));height:max(26px,calc(38px*var(--s)));overflow:visible;--c:#ffb04a}#echoes path{fill:#1a1226d0;stroke:#a58a5299;stroke-width:1.6;stroke-linejoin:round}#echoes .on path{fill:var(--c);stroke:#fff6d8}#echoes .on{filter:drop-shadow(0 0 5px var(--c))}#echoes.three .on{filter:drop-shadow(0 0 9px var(--c)) brightness(1.25)}@keyframes ripe{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg) translateY(-3px)}}@keyframes fell{0%{transform:scale(1)}30%{transform:translateY(-12px) scale(1.7) rotate(20deg);opacity:1}100%{transform:translateY(-60px) scale(1.2) rotate(70deg);opacity:0}}@media (prefers-reduced-motion:no-preference){#echoes.ripe .on{animation:ripe .22s infinite}#echoes .fell{animation:fell .5s}}';
  const bar = make('div', $('hud')); bar.id = 'swing'; bar.innerHTML = `<s></s><u></u><i><b></b></i><p></p><em></em><div id="echoes">${'<svg viewBox="0 0 24 24"><path d="M5 2h14v8h-5v12h-4V10H5z"/></svg>'.repeat(3)}</div>`; const [fill, zone, icon, text, left, box] = bar.children, pips = [...box.children], sec = icon.firstChild; let pic = null, fell = null;
  bar.tipOf = () => ['Next swing', [], g.pal.T.echo ? 'Swings make echoes of the seal that is on, up to three. Change to another seal and the next swing spends them all.' : 'The wait until you swing again.']; box.hidden = !g.pal.T.echo;
  return { update(t) {
    const P = g.P, W = g.pal, e = W.echo(), ripe = W.ripe(), rest = P.mh - t, every = W.every, far = P.foe < 0 || !g.up(g.F.units[P.foe]) ? 'No target' : g.far(P.foe) > g.reach({}, P.foe) ? 'Too far' : !g.facing(P.foe) ? 'Turn to it' : '', word = P.dead ? '' : !P.auto || t < 0 ? '' : far || (ripe ? `${e.n} ${e.n > 1 ? 'echoes' : 'echo'} with this swing` : e && e.n === 3 ? 'Change seals' : '');
    bar.hidden = !!P.dead; bar.className = !P.auto || far ? 'off' : ''; fill.style.width = REPLAY.cl(1 - rest / every) * 100 + '%'; zone.style.width = Math.min(1, g.gcd() / every) * 100 + '%'; left.textContent = rest > 0 && P.auto ? rest.toFixed(1) : ''; if (text.textContent !== word) text.textContent = word;
    if (pic !== P.seal) { pic = P.seal; const u = G.art(pic || COMMAND); icon.style.backgroundImage = u ? `url(${u})` : ''; icon.className = pic ? '' : 'none'; } const q = P.buffs[P.seal]; sec.textContent = q ? Math.ceil(q.to - t) : ''; sec.style.color = q && q.to - t < 5 ? '#ff8a7a' : '';
    const n = e ? e.n : 0; box.classList.toggle('ripe', ripe); box.classList.toggle('three', n === 3); const spent = W.last !== fell && W.last; fell = W.last; pips.forEach((p, i) => { if (spent && i < spent.n) { p.style.setProperty('--c', HUE[spent.seal]); p.classList.remove('fell'); void p.getBoundingClientRect(); p.classList.add('fell'); setTimeout(() => p.classList.remove('fell'), 500); } p.classList.toggle('on', i < n); if (n && !spent) p.style.setProperty('--c', HUE[e.seal]); });
  } };
};
})(globalThis.GAME);
