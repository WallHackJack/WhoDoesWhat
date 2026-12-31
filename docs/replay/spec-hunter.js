// What hunters add to the beat bar. How it works: ENGINE.md, "Class extras".
REPLAY.spec('Hunter', (me) => {
  const BIG = { 'Rapid Fire': '#e0452c', "Elune's Light": '#9fc4ff', 'Eye of the Beast': '#e2a070', 'Analyzing Weaknesses': '#e2a070', 'Superior Frenzy Potion': '#d06a4a' };
  const SHOTS = ['Aimed Shot', 'Multi-Shot', 'Arcane Shot', 'Sniper Shot', 'Summon Hawk', 'Auto Shot', 'Concussive Shot'];
  const until = (t) => Math.min(t, me.len), hawks = me.pressed('Summon Hawk').map((p) => p.e), arcane = me.pressed('Arcane Shot').map((p) => p.e);
  // Each hawk stays 18 seconds, two at the most: beads count them, and their square runs down the last one called.
  const out = (t) => hawks.filter((h) => h <= t && h + 18 > t).length, spans = hawks.map((h, k) => [h, Math.min(h + 18, hawks[k + 1] ?? 1e9)]);
  return {
    // Rapid Killing goes into the next shot, Expose Prey into a Mongoose Bite. Quick Shots just runs.
    procs: [...me.procs('Rapid Killing', { by: SHOTS, lasts: 20, color: '#e8506a' }), ...me.procs('Expose Prey', { by: ['Mongoose Bite'], color: '#ff7a4a' }), ...me.procs('Quick Shots', { color: '#69b0c4' })],
    // Bestial Wrath is on the pet, whom the pull leaves out: 18 seconds.
    windows: [...me.pressed('Bestial Wrath').map((p) => ({ from: p.e, to: until(p.e + 18), color: '#d0404c' })), ...Object.keys(BIG).flatMap((n) => me.auras(n, true).map((a) => ({ from: a.from, to: until(a.to), color: BIG[n] })))],
    pips: hawks.length ? { max: 2, color: '#b884e8', full: '#d9a8ff', steps: [...new Set(hawks.flatMap((h) => [h, h + 18]))].sort((a, b) => a - b).map((t) => [t, Math.min(2, out(t))]) } : null,
    squares: {
      waits: { 'Arcane Shot': 4.5, 'Aimed Shot': 7, 'Strider Kick': 8, 'Raptor Strike': 6, 'Mongoose Bite': 5, Intimidation: 60, 'Immolation Trap': 18, 'Explosive Trap': 18, 'Concussive Shot': 12 },
      first: ['Aimed Shot', 'Arcane Shot', 'Sniper Shot', 'Raptor Strike', 'Mongoose Bite', 'Bestial Wrath', 'Rapid Fire', 'Intimidation', "Elune's Light", 'Volley'],
      // Aimed Shot, Multi-Shot and Strider Kick share a cooldown, and so do Arcane Shot and Summon Hawk, and the two fire traps.
      together: { 'Aimed Shot': ['Multi-Shot', 'Strider Kick'], 'Explosive Trap': ['Immolation Trap'] }, hide: hawks.length ? ['Arcane Shot'] : [],
      extra: hawks.length ? [{ name: 'Summon Hawk', spans, wait: 6, used: [...hawks, ...arcane].sort((a, b) => a - b) }] : [],
    },
  };
}, { hide: ['Auto Shot'] }); // drawn as small circles, like swings
