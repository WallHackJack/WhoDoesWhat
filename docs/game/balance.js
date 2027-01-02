// The Balance druid, as a moonkin: talents, how hard the spells hit, Eclipse, Nature's Grace, bars. All that druids share is in druid.js, the bars begin as the cat's caster bar (feral.js).
// The numbers were measured on one moonkin in thirteen boss kills of one evening (Dec 29): averages of what landed without a crit, crits and misses out of 2,000 hits, cast times
// from begin to end, mana before and after each cast. Raid debuffs and buffs are in them already. What is a guess says so.
(function (G) {
'use strict';
const { cl, lerp, hash } = REPLAY;
const M = {
  hp: 7078, mana: 6034, gain: 62, innervate: 152, // mana a second in a fight, Blessing of Wisdom in it, Judgement of Wisdom not (sim.js); what Innervate adds
  miss: .06, beast: .07, // Eye of the Beast: 7% more to hit
  aura: .03, // the moonkin's own aura
  grace: { cast: 1.1, gcd: 1.22, len: 3 }, // Nature's Grace after a crit: casts a tenth quicker, the global cooldown 1.23 seconds
  clear: .045, // Omen of Clarity: the chance for each second a spell takes to cast without talents (15% a Starfire, 9% a Wrath, 7.5% an instant)
  calm: .7, // a guess: how often a hit leaves a cast alone (Nature's Focus)
};
// Average of a plain hit, chance of a crit in Moonkin Form. A crit does twice as much, damage over time too.
const HIT = { Starfire: [1542, .24], Wrath: [665, .39], Moonfire: [330, .31], 'Moonfire tick': [231, .31], 'Insect Swarm': [195, .23], Hurricane: [209, .21] };

// The standard Balance build: Improved Wrath and Improved Starfire take half a second off each, so Wrath takes 1.5 and Starfire 3. Moonfire lasts 15 seconds and Insect Swarm 16.
// Eclipse, Nature's Grace, Omen of Clarity, the crits for double damage and Moonkin Form are below; the rest is in the averages.
const T = G.druidTalents({ 'Naturalist': 0 });
// As a cat or bear it hits for about half of what a Feral does. A guess: nobody did it in the logs.
const K = .5, AP = 1000, H = {
  shred: 533 * K, claw: 302 * K, ravage: 778 * K, swipe: 83 * K, rake: () => 76 + .061 * AP, raked: () => 42 + .065 * AP, rip: (n) => 19 + 31.9 * n + .0114 * Math.min(n, 4) * AP, bite: (n) => (102 + 181 * n + .037 * n * AP) * .75, spell: 1.1, heal: 1,
};

const up = (g, n) => g.P.buffs[n], moons = (g) => (up(g, 'Eclipse') ? up(g, 'Eclipse').n : 0);
// haste() (the global cooldown) divides cast times too, so this puts them right.
const slow = (s) => (g) => s * (up(g, "Nature's Grace") ? M.grace.gcd / M.grace.cast : 1);
const lands = (g, u, name) => { if (Math.random() >= M.miss - (up(g, 'Eye of the Beast') ? M.beast : 0)) return true; g.miss(u, name, 'Resist'); return false; };
// One hit of a spell. A crit brings Nature's Grace, but damage over time and Hurricane don't.
// SHARE: how much of extra spell damage each gets: the classic game's numbers, by cast time.
const SHARE = { Starfire: 1, Wrath: .571, Moonfire: .15, 'Moonfire tick': .13, 'Insect Swarm': .158, Hurricane: .03 };
const hit = (g, u, name, sp = G.kitSpell(g.P)) => { const [m, crit] = HIT[name], n = m + sp * SHARE[name], big = Math.random() < g.odds(crit); g.deal(u, n * g.might(name) * g.roll() * (big ? 2 : 1), name, { big }); if (big) g.buff("Nature's Grace", M.grace.len); };
const omen = (g, s) => { if (Math.random() < M.clear * s) g.buff('Clearcasting', 15); };
const sky = (g, kind) => { const p = g.state(g.F.units[g.P.foe], g.t); g.skies.push({ kind, t: g.t, x: p.x, z: p.z, u: g.P.foe }); };

// What the buttons say: the site's texts were read on a rogue, without a moonkin's spell power and talents.
const N = (name, times = 1) => (HIT[name][0] * times).toLocaleString('en-US');
const spell = (o) => ({ human: 1, power: 'mana', foe: 1, far: 30, clear: 1, ...o });
const A = { ...G.druidSpells(T, H),
  'Moonkin Form': { art: 24858, power: 'mana', cost: (g) => (g.P.form === 'owl' ? 0 : 435), use: (g) => g.shift(g.P.form === 'owl' ? '' : 'owl'), lit: (P) => P.form === 'owl', hush: 1 },
  // Each one gives two charges of Eclipse, four at most.
  'Wrath': spell({ art: 9912, about: `About ${N('Wrath')} Nature damage. The next 2 Starfires are half a second quicker, 4 at most.`, cost: 120, cast: slow(1.5), use: (g) => { const n = Math.min(4, moons(g) + 2), u = g.P.foe, P = g.P, p = g.state(g.F.units[u], g.t); if (moons(g) > 2) g.spilt += moons(g) - 2; if (n === 4 && moons(g) < 4) g.full = g.t; g.buff('Eclipse', 15, n); g.phases.push([g.t, n]); g.act(); g.flight.push({ u, sp: G.kitSpell(P), x: P.x + Math.cos(P.f) * .8, z: P.z - Math.sin(P.f) * .8, y: P.y + 2.4, far: Math.hypot(p.x - P.x, p.z - P.z) || 1, k: 0 }); } }),
  // Half a second quicker with a charge of Eclipse, which it uses up.
  'Starfire': spell({ art: 9876, about: `About ${N('Starfire')} Arcane damage. Half a second quicker with a charge of Eclipse, which it uses up.`, cost: 315, cast: (g) => slow(moons(g) ? 2.5 : 3)(g), use: (g) => { g.act(); const n = moons(g), b = up(g, 'Eclipse'); if (n > 1) { b.n = n - 1; g.phases.push([g.t + .001, n - 1]); } else if (n) delete g.P.buffs.Eclipse; sky(g, n ? 'star' : 'pale'); if (lands(g, g.P.foe, 'Starfire')) hit(g, g.P.foe, 'Starfire'); omen(g, 3.5); } }),
  'Moonfire': spell({ art: 9835, about: `About ${N('Moonfire')} Arcane damage, then ${N('Moonfire tick')} every 3 sec for 15 sec: ${N('Moonfire tick', 5)} more.`, cost: 375, use: (g) => { g.act(); if (lands(g, g.P.foe, 'Moonfire')) { sky(g, 'moon'); hit(g, g.P.foe, 'Moonfire'); g.dot('moonfire', 'Moonfire', 15, 3, HIT['Moonfire tick'][0] + G.kitSpell(g.P) * SHARE['Moonfire tick'], { crit: true }); } omen(g, 1.5); } }),
  'Insect Swarm': spell({ art: 24977, about: `About ${N('Insect Swarm')} Nature damage every 2 sec for 16 sec: ${N('Insect Swarm', 8)} in all.`, cost: 160, use: (g) => { g.act(); if (lands(g, g.P.foe, 'Insect Swarm')) g.dot('swarm', 'Insect Swarm', 16, 2, HIT['Insect Swarm'][0] + G.kitSpell(g.P) * SHARE['Insect Swarm'], { crit: true }); omen(g, 1.5); } }),
  'Hurricane': spell({ art: 439440, about: `About ${N('Hurricane')} Nature damage a second to every enemy within 10 yards of your target, for 10 sec. Stand still while it lasts.`, cost: 1495, channel: (g) => ({ time: slow(10)(g) * (up(g, "Nature's Grace") ? M.grace.cast : 1), ticks: 10 }), begin: (g) => { const p = g.state(g.F.units[g.P.foe], g.t); g.storm = { t: g.t, x: p.x, z: p.z, to: g.t + 10.1 }; }, cut: (g) => { g.storm = null; },
    tick: (g) => { if (!g.storm) return; const [m, crit] = HIT.Hurricane, n = m + G.kitSpell(g.P) * SHARE.Hurricane; g.around(g.storm, 10, 99, (u) => { const big = Math.random() < g.odds(crit); g.deal(u, n * g.might('Hurricane') * g.roll() * (big ? 2 : 1), 'Hurricane', { tick: true, big }); }); omen(g, .7); } }),
  'Eclipse': { art: 408255, no: 'It comes with Wrath' }, "Nature's Grace": { art: 1250320, no: 'It comes with a crit' },
};

// His caster bar. What only a cat or a bear can use makes room for the moonkin's own, and the side buttons get the two spells pressed most.
const KEYS = { KeyR: 'Insect Swarm', 's-KeyB': 'Entangling Roots', KeyZ: 'Moonkin Form', 's-Digit1': 'Demonic Rune', 's-Digit3': 'Major Spellblasting Potion', 's-Digit4': 'Talisman of Ascendance', 's-Digit5': 'Eye of the Beast', M5: 'Starfire', M4: 'Wrath', M3: 'Insect Swarm' };
const BARS = G.DRUID.bars.map(([n, k]) => [KEYS[k] ?? n, k]); BARS[39] = ['Rebirth', ''];
const WATCH = [['Moonfire', 'Insect Swarm', 'Starfire', "Nature's Grace", 'Clearcasting', 'Faerie Fire', 'Barkskin', 'Innervate'], ["Elune's Light", 'Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast', 'Major Mana Potion', 'Demonic Rune', 'Moonkin Form', 'Tranquility', 'Rebirth']];

G.SPECS.balance = G.druidSpec({
  id: 'balance', idle: ['Remove Curse', "Nature's Grasp", 'Revive', 'Gift of the Wild', 'Hibernate', 'Travel Form', 'Aquatic Form', 'Growl', 'Challenging Roar', 'Thorns', 'Major Frenzy Potion', 'Juju Flurry'], woes: { 'Starfire': 'Lost star', 'Moonfire': 'New moon' }, spec: 'Balance', role: 'ranged', body: 'leather', near: 25, hp: M.hp, mana: M.mana, gain: (P) => M.gain + (P.buffs.Innervate ? M.innervate : 0),
  abilities: A, bars: BARS, big: ['Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast'], pages: structuredClone(G.DRUID.pages), watch: WATCH, dots: [['moonfire', 9835], ['swarm', 24977], ['faerie', 9907], ['rip', 9896], ['rake', 9904], ['roar', 9898]],
  ready: (P) => { const b = P.buffs, e = b.Eclipse; return [e && [`${e.n} quicker Starfire${e.n > 1 ? 's' : ''}`, 'Starfire', '#cfc8ff', e], b.Clearcasting && ['The next spell is free', 'Clearcasting', '#7fd8ff', b.Clearcasting], b["Nature's Grace"] && ['Everything casts quicker', "Nature's Grace", '#7be08b', b["Nature's Grace"]], P.form !== 'owl' && ['You are not a moonkin', 'Moonkin Form', '#ff5a3c', null]].filter(Boolean); },
  grade: { kit: new Set(["Elune's Light", 'Eye of the Beast', 'Innervate', 'Insect Swarm']), gear: [], wounds: { moonfire: 'Moonfire', swarm: 'Insect Swarm', faerie: 'Faerie Fire' }, detail: (x) => detail(G.moonGame, x) },
  sim(g, s) {
    G.moonGame = g; g.odds = (n) => n + (g.P.form === 'owl' ? 0 : -M.aura) + G.kitCrit(g.P);
    const own = {
      reset() { g.flight = []; g.skies = []; g.phases = []; g.spilt = 0; g.full = -99; },
      haste: () => (up(g, "Nature's Grace") ? M.grace.gcd : 1), calm: (name) => (name === 'Wrath' || name === 'Starfire' ? M.calm : 0),
      // Wrath flies at 20 yards a second; whether it hits shows when it is there.
      tick(t, dt) {
        for (const q of g.flight) { const u = g.F.units[q.u]; if (!g.up(u)) { q.done = true; continue; } const p = g.state(u, t), d = Math.hypot(p.x - q.x, p.z - q.z), n = 20 * dt; q.k = 1 - d / q.far; if (d <= n + u.reach * .5) { q.done = true; if (lands(g, q.u, 'Wrath')) hit(g, q.u, 'Wrath', q.sp); omen(g, 2); } else { q.x += (p.x - q.x) / d * n; q.z += (p.z - q.z) / d * n; } }
        g.flight = g.flight.filter((q) => !q.done); g.skies = g.skies.filter((q) => t - q.t < .8);
      },
      running: (w) => ({ 'Insect Swarm': w.swarm, Starfire: g.P.buffs.Eclipse, "Nature's Grace": g.P.buffs["Nature's Grace"], 'Eye of the Beast': g.P.buffs['Eye of the Beast'], 'Moonkin Form': null }),
    };
    const odds = (name) => g.odds(HIT[name] ? HIT[name][1] : .15), might = () => 1 + G.kitMight(g.P);
    return G.druidSim(g, s, { talents: T, start: 'owl', crit: odds, might, own });
  },
  view: (g, v) => ({ draw: (t, ctx) => draw(g, t, ctx, v) }),
  hud: (g, o) => moonRow(g, o),
});

// The grade reads Eclipse's charges and when a cast began as a log has them.
const detail = (g, x) => {
  const z = g.zero || 0; for (const a of x.auras) if (a.on === 'You' && x.spells[a.spell] === 'Eclipse') { a.steps = g.phases.filter(([t]) => t - z >= a.from - .1 && t - z <= a.to).map(([t, n]) => [t - z, n]); if (!a.steps.length) a.steps = [[a.from, 2]]; }
  x.form = { You: 0 }; // the form is known from the first second on
  G.mageDetail(g)(x);
};

// ---- what only a moonkin shows ----
function draw(g, t, ctx, { glow, marks }) {
  const P = g.P;
  for (const q of g.flight) { const p = ctx.u[q.u]; if (!p) continue; const y = lerp(q.y, 3.6, cl(q.k)), d = Math.hypot(p.x - q.x, p.z - q.z) || 1, X = (p.x - q.x) / d, Z = (p.z - q.z) / d; for (let i = 0; i < 11; i++) { const w = i / 11, a = t * 10 + i * .8, r = .4 * w; glow.put(q.x - X * i * .3 - Z * Math.cos(a) * r, y + Math.sin(a) * r, q.z - Z * i * .3 + X * Math.cos(a) * r, 1.35 * (1 - w * .75), i % 3 === 1 ? '#e6ff9a' : '#7be04a', .34 * (1 - w)); } glow.put(q.x, y, q.z, .45, '#ffffff', .6); }
  // Starfire falls as a star, Moonfire stands as a pillar of light
  for (const q of g.skies) {
    const s = t - q.t, p = ctx.u[q.u] || q, k = cl(s / .16), out = 1 - cl((s - .16) / .6);
    if (q.kind === 'moon') { for (let i = 0; i < 16; i++) glow.put(p.x, i * .8, p.z, 1.9 * (1 - i * .03), i % 2 ? '#c9b8ff' : '#8f7bff', .34 * (1 - s / .8)); marks.put(p.x, p.z, 1.5 + s * 5, 1, '#b9a4ff', 1 - s / .8, .2); continue; }
    const c = q.kind === 'star' ? '#bcd0ff' : '#7f93b8', y = 1.5 + 17 * (1 - k); if (s < .22) for (let i = 0; i < 12; i++) glow.put(p.x - i * .22, y + i * .8, p.z, 1.9 * (1 - i / 13), i ? c : '#ffffff', .6 * (1 - i / 13));
    if (s > .14) { for (let i = 0; i < 18; i++) { const a = i * 2.4, r = (1 - out) * (2 + hash(i) * 3.4); glow.put(p.x + Math.cos(a) * r, 2.2 + Math.sin(i * 1.7) * r * .5, p.z + Math.sin(a) * r, 1.1 * out, i % 3 ? c : '#ffffff', .8 * out); } marks.put(p.x, p.z, 1 + (1 - out) * 6, 1, c, out, .15); }
  }
  g.wounds.forEach((w, u) => { const p = ctx.u[u]; if (!p || !w.swarm || !g.up(g.F.units[u])) return; for (let i = 0; i < 12; i++) { const a = t * (1.6 + hash(i)) + i * 2.1, r = 1.3 + hash(i + 4) * 1.3; glow.put(p.x + Math.cos(a) * r, 1.2 + hash(i + 8) * 3 + Math.sin(t * 5 + i) * .3, p.z + Math.sin(a * 1.1) * r, .28, i % 2 ? '#a8d84a' : '#e0e87a', .75); } });
  if (P.dead) return;
  // as many moons as there are charges circle them; the fourth sends a ring out
  const n = moons(g), top = P.y + 3.5; for (let i = 0; i < n; i++) { const a = t * 1.3 + i * Math.PI / 2, x = P.x + Math.cos(a) * 1.25, z = P.z + Math.sin(a) * 1.25; glow.put(x, top, z, .8, '#a9a0ff', .55); glow.put(x, top, z, .34, '#ffffff', .9); }
  const s = (t - g.full) / .7; if (s >= 0 && s < 1) { marks.put(P.x, P.z, 1 + 7 * (1 - (1 - s) ** 3), 1, '#cfc8ff', 1 - s, .2, 0, { y: P.y }); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 1 + s * 3; glow.put(P.x + Math.cos(a) * r, P.y + 1 + hash(i) * 3 + s * 2, P.z + Math.sin(a) * r, .7 * (1 - s), i % 2 ? '#cfc8ff' : '#ffe9b0', .9 * (1 - s)); } }
  if (up(g, "Nature's Grace")) for (let i = 0; i < 10; i++) { const u = (t * 1.1 + i / 10) % 1, a = i * 2.4 + t; glow.put(P.x + Math.cos(a) * .9, P.y + u * 3, P.z + Math.sin(a) * .9, .42 * (1 - u), '#7be08b', .8 * (1 - u)); }
  // what is being cast gathers between their claws
  const c = P.casting; if (c && (c.name === 'Wrath' || c.name === 'Starfire')) { const k = cl((t - c.from) / (c.to - c.from || 1)), [one, two] = c.name === 'Wrath' ? ['#7be04a', '#e6ff9a'] : ['#a9b8ff', '#ffffff']; for (let i = 0; i < 9; i++) { const a = t * 5 + i * .7, r = 1.1 * (1 - k * .6); glow.put(P.x + Math.cos(P.f) * .9 + Math.cos(a) * r, P.y + 2.2 + Math.sin(a * 1.7) * .4, P.z - Math.sin(P.f) * .9 + Math.sin(a) * r, .3 + k * .35, i % 2 ? one : two, .5); } }
}
// Over the mana: Eclipse as four moons. A charge lights one, a Starfire puts one out; they blink in the last three seconds.
function moonRow(g, { $, make }) {
  const css = make('style', document.head), row = document.createElement('div'); row.id = 'moons'; $('power').prepend(row);
  css.textContent = '#moons{display:flex;justify-content:center;gap:calc(var(--p)*.5);margin:0 0 calc(var(--p)*.32)}#moons i{width:calc(var(--p)*1.05);height:calc(var(--p)*1.05);border-radius:50%;border:2px solid #000;outline:max(2px,calc(2.5px*var(--s))) solid #5b6086;outline-offset:-1px;background:radial-gradient(circle at 60% 60%,#171a33,#05060e);box-shadow:inset 2px 2px 5px #000}#moons i.on{outline-color:#d9d2ff;background:radial-gradient(circle at 68% 34%,#b9b4dc 0 9%,#0000 10%),radial-gradient(circle at 36% 62%,#c3bee4 0 13%,#0000 14%),radial-gradient(circle at 35% 30%,#fff,#e6e0ff 45%,#8d86d8);box-shadow:0 0 13px #a9a0ff}#mycast{--castat:648px}#moons.full i{box-shadow:0 0 18px #d9d2ff}#moons.late i.on{animation:wane .4s infinite alternate}@keyframes wane{to{opacity:.35}}@media (prefers-reduced-motion:reduce){#moons i{animation:none!important}}';
  for (let i = 0; i < 4; i++) make('i', row); let was = '';
  return { update(t) { const b = g.P.buffs.Eclipse, n = moons(g), late = !!b && b.to - t < 3, key = n + '|' + late; if (key === was) return; was = key; [...row.children].forEach((e, i) => e.classList.toggle('on', i < n)); row.classList.toggle('full', n === 4); row.classList.toggle('late', late); } };
}
})(globalThis.GAME);
