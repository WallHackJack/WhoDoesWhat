// What paladins add to the beat bar. How it works: ENGINE.md, "Class extras".
REPLAY.spec('Paladin', (me) => {
  const healer = me.spec === 'Holy', tank = me.spec === 'Protection', D = REPLAY.fight.D, until = (t) => Math.min(t, me.len), marks = new Map(), HEALS = ['Flash of Light', 'Holy Light', 'Holy Shock'];
  const BIG = { "Templar's Bulwark": '#ffe08a', 'Divine Shield': '#ffe08a', "Elune's Light": '#9fc4ff', 'Superior Spellblasting Potion': '#a884e8', 'Major Spellblasting Potion': '#a884e8' }, HUE = { Command: '#e8a94a', Righteousness: '#7fb8d8', Wisdom: '#6f9be0' };
  const had = (l, t) => { const a = l.find((a) => a.from < t - .02 && a.to >= t - .25), q = a && a.n.findLast((q) => q[0] < t - .02); return a ? q ? q[1] : 1 : 0; };
  // Swings under one seal build its echoes, up to three, and changing to another seal spends them: the change says how many.
  const echoes = healer ? [] : Object.keys(HUE).map((e) => [e, me.auras('Echo of ' + e, true)]);
  for (const p of me.presses) if (p.name.startsWith('Seal of ')) for (const [e, l] of echoes) { const n = p.name !== 'Seal of ' + e && had(l, p.s); if (n) marks.set(p, { icon: 'Echo of ' + e, tag: String(n), color: HUE[e] }); }
  if (healer) {
    // Infusion of Light quickens every Holy Light in its 15 seconds. Light's Vigil goes off by the next Holy Shock on whoever has it.
    const infused = me.auras('Infusion of Light', true); for (const p of me.pressed('Holy Light')) if (had(infused, p.s)) marks.set(p, { icon: 'Infusion of Light', color: '#ffd9a8' });
    const vigils = D.auras.filter((a) => a[5] === me.i && a[1] === "Light's Vigil"); for (const p of me.pressed('Holy Shock')) if (vigils.some((a) => a[0] === p.to && Math.abs(p.e - a[3]) < .3)) marks.set(p, { icon: "Light's Vigil", color: '#ffe08a' });
  }
  // Beads: the echoes, or a tank's charges of Holy Shield, which starts with four.
  const count = (all, first) => { const l = all.flatMap((a) => [[Math.max(-9, a.from), first], ...a.n, [a.to, 0]].map((q) => [q[0], q[1], a])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), on = new Map(); return l.map(([t, n, a]) => { on.set(a, n); return [t, Math.max(...on.values())]; }); };
  const shield = tank ? me.auras('Holy Shield', true) : [], echo = echoes.flatMap((q) => q[1]), sworn = tank ? me.auras('Shieldsworn', true) : [];
  return {
    marks, pips: shield.length ? { max: 4, color: '#ffc04a', steps: count(shield, 4) } : !tank && echo.length ? { max: 3, color: '#e8a94a', full: '#ffe08a', steps: count(echo, 1) } : null,
    procs: [...me.procs('Divine Favor', { by: HEALS, color: '#ffd23c' }), ...me.procs('Revelation', { by: HEALS, color: '#ffd23c' }), ...(healer ? me.procs('Infusion of Light', { color: '#ffd9a8' }) : [])],
    windows: Object.keys(BIG).flatMap((n) => me.auras(n, true).map((a) => ({ from: a.from, to: until(a.to), color: BIG[n] }))),
    // Shieldsworn, from Holy Strike, is what sets off Holy Shield: kept up, so it has a square of its own.
    squares: { waits: { Judgement: 8, 'Swift Judgement': 60, "Light's Vigil": 10, "Templar's Bulwark": 280, 'Divine Shield': 300, 'Lay on Hands': 1200 },
      first: ['Judgement', 'Holy Strike', 'Consecration', 'Holy Shock', 'Holy Shield', "Light's Vigil", 'Divine Favor', 'Swift Judgement', "Templar's Bulwark", 'Divine Shield', 'Lay on Hands', 'Hammer of Wrath', "Elune's Light"], extra: sworn.length ? [{ name: 'Shieldsworn', spans: sworn.map((a) => [a.from, a.to]) }] : [] },
  };
});
