// What warlocks add to the beat bar. How it works: ENGINE.md, "Class extras".
REPLAY.spec('Warlock', (me) => {
  const { len: LEN } = me, done = me.presses.filter((p) => p.res !== 4), marks = new Map(), mark = (p, m) => marks.set(p, { ...m, ...marks.get(p) }), mana = me.power && me.power.k === 0 ? me.power.at : [];
  const dots = ['Corruption', 'Bane of Agony', 'Siphon Life'].map((n) => me.on(n)), wracks = me.on('Wrack'), knows = dots.filter((l) => l.length).length;
  for (const p of done) {
    // What a Life Tap gave back: the log has their mana before and after it at the same moment
    if (p.name === 'Life Tap') { const v = mana.filter((q) => Math.abs(q[0] - p.e) < .06).map((q) => q[1]), got = v.length ? Math.max(...v) - Math.min(...v) : 0; if (got > 50) mark(p, { note: { text: '+' + got.toLocaleString('en-US'), color: '#6fb0ff' } }); }
    // Wrack makes their Corruption, Bane of Agony and Siphon Life tick twice as fast: said only when not all of them were up
    if (p.name === 'Wrack') { const w = wracks.find((q) => Math.abs(q.from - p.s) < .3), up = w ? dots.filter((l) => l.some((q) => q.unit === w.unit && q.from <= p.s + .1 && q.to > p.s + .5)).length : knows; if (up < knows) mark(p, { bad: !up, tag: `${up}/${knows}` }); }
  }
  // Shadow and Flame: each half is a buff of its own in the log
  const tint = { 'Power Infusion': '#ffe08a', 'Eureka!': '#6fd0f0', 'Eye of the Beast': '#e0584a', 'Analyzing Weaknesses': '#5fb0e0' }, half = (n, color) => me.auras(n, true).filter((q) => q.from > -50 && me.spec === 'Destruction').map((q) => ({ from: q.from, to: Math.min(q.to, LEN), color }));
  return { marks, procs: [...me.procs('Shadow Trance', { by: ['Shadow Bolt'], lasts: 10, color: '#b48cff' }), ...me.procs('Amplify Curse', { by: ['Bane of Agony', 'Bane of Doom', 'Curse of Weakness', 'Curse of Recklessness'], color: '#6fd0c8' }), ...me.procs('Decimation', { by: ['Soul Fire'], color: '#ff8a4a' }), ...me.procs('Revelation', { by: [...new Set(done.filter((p) => p.amt > 0).map((p) => p.name))], color: '#ffe08a' })],
    windows: [...Object.entries(tint).flatMap(([n, color]) => me.auras(n).filter((q) => q.to - q.from < 45).map((q) => ({ from: q.from, to: q.to, color }))), ...half('Shadow', '#a060e0'), ...half('Flame', '#ff7a3a')],
    squares: { waits: { Conflagrate: 10, Shadowburn: 15, 'Soul Fire': 60, 'Shadow Ward': 30, 'Eureka!': 120 }, buffs: ['Life Tap'], first: ['Life Tap', 'Conflagrate', 'Shadowburn', 'Amplify Curse', 'Eureka!', 'Soul Fire', 'Death Coil'], lasts: { Immolate: 15 }, shared: me.spec === 'Demonology' ? { 'Demonic Brand': 10 } : {} } };
});
