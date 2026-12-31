// What priests add to the beat bar. How it works: ENGINE.md, "Class extras".
REPLAY.spec('Priest', (me) => {
  const { i, len: LEN } = me, { D, at, raid } = REPLAY.fight, done = me.presses.filter((p) => p.res !== 4), marks = new Map(), mark = (p, m) => marks.set(p, { ...m, ...marks.get(p) }), fmt = (n) => n.toLocaleString('en-US');
  const DIRECT = ['Heal', 'Lesser Heal', 'Flash Heal', 'Greater Heal', 'Prayer of Healing', 'Penance', 'Divine Grace', 'Holy Nova'], healed = Object.fromEntries([...DIRECT, 'Prayer of Mending'].map((n) => [n, me.heals(n)])), mine = (n) => D.auras.filter((a) => a[5] === i && a[1] === n), shields = mine('Power Word: Shield'), aegis = mine('Divine Aegis'), mends = me.pressed('Prayer of Mending'), flays = me.hits('Mind Flay');
  const dispels = new Set(['Dispel Magic', 'Cure Disease', 'Abolish Disease']);
  for (const p of done) {
    // Mind Flay ticks three times: said only when it was cut short
    if (p.name === 'Mind Flay') { const n = flays.filter((h) => h.t > p.s + .05 && h.t <= p.e + .1).length; if (n && n < 3 && p.e < LEN - .5) mark(p, { tag: n + '/3' }); continue; }
    // How much a shield can take
    if (p.name === 'Power Word: Shield') { const a = shields.find((a) => (p.to === undefined || a[0] === p.to) && (Math.abs(a[2] - p.e) < .15 || a[6].some((s) => Math.abs(s[0] - p.e) < .15))), s = a && (a[6].findLast((s) => s[0] <= p.e + .15) || a[6][0]); if (s) mark(p, { note: { text: fmt(s[1]), color: '#ffe9a0' } }); continue; }
    // How many raiders a Prayer of Mending went on to heal, until the next one
    if (p.name === 'Prayer of Mending') { const next = mends[mends.indexOf(p) + 1], n = healed[p.name].filter((h) => h.t > p.e && h.t <= (next ? next.e : LEN)).length; if (n) mark(p, { tag: n + '' }); continue; }
    // What a dispel took off, by its icon; red when there was nothing left to take off
    if (dispels.has(p.name) && p.to !== undefined) { const a = D.auras.find((a) => a[0] === p.to && a[4] && a[1] !== 'Weakened Soul' && Math.abs(a[3] - p.e) < .2); if (a) mark(p, { color: '#6fe08a', icon: a[1] }); else if (p.name !== 'Abolish Disease') mark(p, { bad: true }); continue; }
    if (!DIRECT.includes(p.name) || !p.amt || p.res === 3) continue;
    const long = p.name === 'Penance', got = healed[p.name].filter((h) => h.t >= p.s - .05 && h.t <= p.e + (long ? .4 : .1)), did = got.reduce((n, h) => n + h.amt, 0), over = 1 - did / p.amt;
    if (p.name === 'Prayer of Healing') { const n = new Set(got.map((h) => h.to)).size; if (n) mark(p, { tag: n + '' }); }
    else if (p.to !== undefined && raid[p.to] && did > 0) {
      // A raider nearly dead who got this heal: gold, with the health they had left
      const h = at(raid[p.to].g, (long ? p.s : p.e) - .12).h; if (h > 0 && h < .3) mark(p, { color: '#ffd23c', tag: Math.max(1, Math.round(h * 100)) + '%' });
      const a = aegis.find((a) => a[0] === p.to && Math.abs(a[2] - p.e) < .2 && a[6].length); if (a) mark(p, { note: { text: '+' + fmt(a[6][0][1]), color: '#ffe9a0' } });
    }
    // what of it was too much
    if (over >= .3) mark(p, { note: { text: `${Math.min(100, Math.round(over * 100))}% over`, color: '#98a4b8' } });
  }
  const spells = [...new Set(done.map((p) => p.name))], tint = { 'Power Infusion': '#ffe08a', 'Eureka!': '#6fd0f0', Serenity: '#7fe0b0', 'Burst of Knowledge': '#7fa8ff', 'Eye of the Beast': '#e0584a', 'Analyzing Weaknesses': '#5fb0e0' };
  // A holy priest heals on as a spirit for fifteen seconds; the log has a second death where that ends
  const spirit = me.dies.flatMap((d) => { const e = me.dies.find((q) => q > d + 1 && q < d + 16); return e ? [{ from: d, to: e, color: '#fff0b0' }] : []; });
  return { marks, procs: [...me.procs('Inner Focus', { by: spells.filter((n) => n !== 'Inner Focus' && n !== 'Power Infusion'), color: '#8fd0ff' }), ...me.procs('Revelation', { by: [...new Set(done.filter((p) => p.amt > 0).map((p) => p.name))], color: '#ffe08a' })],
    windows: [...Object.entries(tint).flatMap(([n, color]) => me.auras(n).filter((q) => q.to - q.from < 45).map((q) => ({ from: q.from, to: q.to, color }))), ...spirit],
    squares: me.spec === 'Shadow' ? { shared: { 'Shadow Weaving': 15 }, waits: { 'Eureka!': 120, 'Psychic Scream': 30, 'Fear Ward': 180 }, first: ['Shadow Word: Pain', 'Devouring Plague', 'Shadow Weaving', 'Mind Blast', 'Shadow Word: Death', 'Inner Focus', 'Power Infusion', 'Eureka!', 'Fade'] } : { waits: { 'Pain Suppression': 180, Serenity: 360, 'Burst of Knowledge': 360, 'Eureka!': 120, 'Fear Ward': 180, 'Psychic Scream': 30 }, buffs: ['Divine Grace', 'Mindtap', 'Second Wind'], first: ['Penance', 'Power Infusion', 'Inner Focus', 'Pain Suppression', 'Serenity', 'Burst of Knowledge', 'Divine Grace', 'Mindtap', 'Second Wind', 'Eureka!', 'Fade'] } };
});
