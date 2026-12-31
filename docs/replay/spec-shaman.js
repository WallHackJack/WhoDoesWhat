// What shamans add to the beat bar. How it works: ENGINE.md, "Class extras".
(() => {
// Element and seconds of every totem, as on the class pages (docs/fights.js).
const TOTEMS = {}; for (const [slot, sec, l] of [['Air', 300, 'Windfury,Grace of Air,Windwall,Nature Resistance,Tranquil Air,Sentry'], ['Air', 45, 'Grounding'], ['Earth', 300, 'Strength of Earth,Stoneskin,Tremor'], ['Earth', 45, 'Earthbind'], ['Earth', 15, 'Stoneclaw'], ['Fire', 55, 'Searing'], ['Fire', 20, 'Magma'], ['Fire', 300, 'Frost Resistance,Flametongue'], ['Water', 300, 'Mana Spring,Healing Stream,Fire Resistance,Poison Cleansing,Disease Cleansing'], ['Water', 12, 'Mana Tide']]) for (const n of l.split(',')) TOTEMS[n + ' Totem'] = [slot, sec];
const SHOCKS = ['Earth Shock', 'Flame Shock', 'Frost Shock'], BOLTS = ['Lightning Bolt', 'Chain Lightning'], FREE = [...SHOCKS, 'Fire Nova', ...BOLTS], HEALS = ['Healing Wave', 'Lesser Healing Wave', 'Chain Heal', 'Riptide'];
const BIG = { 'Rage of the Farseer': '#ff9a3c', 'Lightning Mastery': '#5aa8ff', "Elune's Light": '#9fc4ff', 'Eye of the Beast': '#e2a070', 'Analyzing Weaknesses': '#e2a070', 'Superior Frenzy Potion': '#d06a4a', 'Superior Spellblasting Potion': '#a884e8', 'Major Spellblasting Potion': '#a884e8' };

REPLAY.spec('Shaman', (me) => {
  const melee = me.spec === 'Enhancement', D = REPLAY.fight.D, until = (t) => Math.min(t, me.len), marks = new Map(), charges = me.auras('Maelstrom Weapon', true);
  if (melee) {
    // Earth Shock or a bolt takes the boost Stormstrike left on the enemy.
    for (const a of me.on('Stormstrike')) { const p = me.pressed('Earth Shock', ...BOLTS).findLast((p) => p.e > a.from && a.to - p.e > -.12 && a.to - p.e < .35); if (p) marks.set(p, { icon: 'Stormstrike', color: '#6f9be0' }); }
    // Every bolt says how many charges it was cast with. Five make it instant; with fewer it came too soon, unless it opened the fight.
    for (const p of me.pressed('Lightning Bolt')) { const a = charges.find((a) => a.from < p.s - .02 && a.to >= p.s - .25), q = a && a.n.findLast((q) => q[0] < p.s - .02), n = a ? q ? q[1] : 1 : 0; marks.set(p, n > 4 ? { tag: '5', color: '#8fb0ff' } : { tag: String(n), bad: n > 0 && p.s >= 3 }); }
  }
  // A Chain Heal heals half as much again on somebody who has Riptide.
  if (me.spec === 'Restoration') for (const p of me.pressed('Chain Heal')) if (D.auras.some((a) => a[0] === p.to && a[1] === 'Riptide' && a[2] <= p.e && a[3] > p.e)) marks.set(p, { icon: 'Riptide', color: '#4ac0d8' });

  // Totems: one of an element at a time, until it runs out, makes way for another, is recalled or its shaman dies.
  const put = me.presses.filter((p) => TOTEMS[p.name] || p.name === 'Totemic Recall'), stood = [];
  for (const p of put) { const k = TOTEMS[p.name]; if (!k) continue; const next = put.find((q) => q.s > p.s && (q.name === 'Totemic Recall' || TOTEMS[q.name][0] === k[0]));
    const long = p.name === 'Magma Totem' && D.hits.some((h) => h[1] === me.i && D.spells[h[6]] === p.name && h[0] > p.s + 21 && h[0] < p.s + 40.5) ? 40 : k[1]; // Magma: 20 or 40 seconds, by talent
    stood.push({ name: p.name, slot: k[0], from: p.s, to: Math.min(p.s + long, next ? next.s : 1e9, me.dies.find((d) => d > p.s) ?? 1e9) }); }
  // Windfury from before the pull shows only by its hits, and whose it was only where there is one shaman.
  if (D.raid.filter((r) => r.cls === 'Shaman').length === 1) { const first = Math.min(...stood.filter((q) => q.slot === 'Air').map((q) => q.from), 1e9), l = D.hits.filter((h) => D.spells[h[6]] === 'Windfury Totem' && h[0] < first); if (l.length) stood.push({ name: 'Windfury Totem', slot: 'Air', from: -99, to: first < 1e9 ? first : l[l.length - 1][0] > me.len - 10 ? 999 : l[l.length - 1][0] + 5 }); }
  // One square a totem, those that stood longest first; room for four.
  const by = new Map(); for (const q of stood.sort((a, b) => a.from - b.from)) { if (!by.has(q.name)) by.set(q.name, []); by.get(q.name).push([q.from, q.to]); }
  const time = (l) => l.reduce((n, [a, b]) => n + until(b) - Math.max(0, a), 0), totems = [...by].sort((a, b) => time(b[1]) - time(a[1])).slice(0, 4).map(([name, spans]) => ({ name, spans }));

  // Beads: Maelstrom Weapon, or the globes of Water Shield, which starts with three.
  const beads = (l, first) => l.flatMap((a) => [[Math.max(-9, a.from), a.n.length && a.from < 0 ? a.n[0][1] + (first > 1 ? 1 : 0) : first], ...a.n, [a.to, 0]]).sort((a, b) => a[0] - b[0]), water = me.auras('Water Shield', true);
  return {
    marks, pips: melee ? { max: 5, color: '#5f86d8', full: '#b9d0ff', steps: beads(charges, 1) } : water.length ? { max: 3, color: '#4ac0d8', steps: beads(water, 3) } : null,
    procs: [...me.procs('Clearcasting', { by: FREE, lasts: 15, color: '#7fd8ff' }), ...me.procs('Revelation', { by: [...FREE, ...HEALS], color: '#ffd23c' }), ...me.procs("Nature's Swiftness", { by: [...HEALS, ...BOLTS], color: '#6fd08a' })],
    windows: [...Object.keys(BIG).flatMap((n) => me.auras(n, true).map((a) => ({ from: a.from, to: until(a.to), color: BIG[n] }))), ...me.pressed('Mana Tide Totem').map((p) => ({ from: p.e, to: until(p.e + 12), color: '#4a9fd0' }))],
    squares: { waits: { 'Frost Shock': 6, Riptide: 8, 'Lightning Mastery': 120, 'Rage of the Farseer': 180, 'Mana Tide Totem': 300 }, first: ['Stormstrike', 'Earth Shock', 'Fire Nova', 'Riptide', 'Rage of the Farseer', 'Lightning Mastery', 'Mana Tide Totem', "Nature's Swiftness", "Elune's Light"], together: { 'Earth Shock': ['Flame Shock', 'Frost Shock'] }, extra: totems },
  };
}, { hide: ['Maelstrom Ready!', 'Call of the Elements'] });
})();
