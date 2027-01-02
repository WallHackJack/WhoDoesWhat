// The grade on mechanics, beside the main one and no part of it (Jack): avoidable damage the player took, and what was put on or aimed at them, whether it would have hurt them or the raid (awards.js).
// G.avoid(g) gives { report(handled): null or { score, n, hits, rows: [{ name, n, hits }], can, handled } }, G.avoid.lines(that) says it in words.
// Only what a raider could have got out of counts: circles, cones, puddles and waves. Left out is what hits everybody or whoever it is put on, what has to be stood in, and all that comes through a tank's own rules (tank.js), which is a tank's job.
// Blows of adds that run after somebody count as well (Jack): one can run from them, kill them or bring them to a tank. What adds throw from afar doesn't.
// A new boss needs a line in CAN, or only what is aimed at the player is graded on it. In it: spells = the names, as the player is hurt by them. tank = those of them a tank has to take. but: (g, o) => true = not this time, it was on the player themselves.
(function (G) {
'use strict';
const mine = (l, g) => (l || []).some((q) => q.who === g.me && q.hit && Math.abs(g.t - q.to) < .3);
const CAN = {
  alaro: { spells: ['Lucent Beam', 'Lunar Rage', 'Berserk', 'Blackthorne Sentinel', 'Druid of the Talon', 'Druid of the Claw'] },
  amethrax: { spells: ['Crystal Breaker', 'Unstable Amethyst'], tank: ['Crystal Breaker'] },
  bandalar: { spells: ['Wild Slash', "Heaven's Wrath", 'Treant'], but: (g, o) => o.name === "Heaven's Wrath" && mine(g.clouds, g) },
  // the Blizzard isn't here: it pays to stay in for a while
  chillhowl: { spells: ['Furious Smash', 'Snowlder Toss', 'Stalagmite Upheaval'], but: (g, o) => o.name === 'Stalagmite Upheaval' && (g.spikes || []).some((q) => mine(q.up, g)) },
  council: { spells: ['Hurricane', 'Treant'] },
  'ancient-of-decay': { spells: ['Spore Explosion', 'Rotting Breath'] },
  dellynar: { spells: ['Arcane Cascade', 'Inexorable Advance', 'Overflowing Mana'] },
  gharalis: { spells: ['Rotting Spit', 'Boiling Water'] },
  kathris: { spells: ['Shadow Vent'] },
  nythus: { spells: ['Breath of Decay'], tank: ['Breath of Decay'] },
  onyxia: { spells: ['Flame Breath', 'Breath', 'Tail Sweep', 'Cleave', 'Wing Buffet', 'Lava Eruption', 'Blast Nova', 'Ignite Weapon', 'Whelp Bite'], tank: ['Flame Breath', 'Cleave', 'Wing Buffet', 'Ignite Weapon'] },
  // the Singularity pulls at everybody all along (a tick); only its heart is to be kept away from
  priestess: { spells: ['Starfall', 'Lunar Cascade', 'Gravity Well', 'Collapsing Star', 'Umbral Collapse', 'Lunar Expulsion', 'Umbral Expulsion', 'Singularity'], tank: ['Lunar Expulsion', 'Umbral Expulsion'], but: (g, o) => o.name === 'Singularity' && o.tick || o.name === 'Lunar Cascade' && g.open /* nobody hides from it */ },
  sayaad: { spells: ['Wicked Discharge'] },
  sonya: { spells: ['Shadow Barrage', 'Shadow Pool', 'Fan of Knives', 'Mark of the Raven', 'Forceful Kick'], tank: ['Forceful Kick'] },
  stillwind: { spells: ['Multi-Shot', 'Freezing Arrow', 'Freezing Trap', 'Burning Blade', 'Howling Wind', 'Falling'] },
  sylvestris: { spells: ['Rain of Arrows'] },
  tangleclaw: { spells: ['Raging Rumbler'] },
  'time-lost-battalion': { spells: ['Fel Fire', 'Chaotic Attack', 'Boulder Toss', 'Prismatic Aegis', 'Huntress', 'Dryad', 'Treant Sapling'] },
  umbrinoth: { spells: ['Legion Flame', 'Hellfire', 'Phase Explosion', 'Leeching Strike', 'Bite'], tank: ['Leeching Strike', 'Bite'] },
  'well-of-sorrow': { spells: ['Corrupted Tear'] },
  'wild-king': { spells: ['Savage Slam', 'Assimilation', 'Detonate'] },
};
// 100 with none of it. Each full health bar of it in a fight of LONG seconds leaves three quarters of the grade; in a longer one there is more to get out of. Under SHORT it counts as that long.
const LEFT = .75, LONG = 150, SHORT = 90;
// What was handled is up to two fifths of the grade, all of that from five mechanics on; the whole of it where nothing is avoidable. A single one that went wrong isn't a zero.
const PART = .4, MANY = 5, whole = (n) => Math.round(n).toLocaleString('en-US');

G.avoid = (g) => {
  const can = CAN[G.boss.kin || G.boss.id];
  let rows; const clear = () => { rows = new Map(); }; clear();
  g.hears.push((kind, o) => {
    if (kind === 'reset') return clear();
    if (!can || kind !== 'hurt' || g.t < 0 || !can.spells.includes(o.name) || g.tank && (g.tank.raw || (can.tank || []).includes(o.name)) || can.but && can.but(g, o)) return;
    const q = rows.get(o.name) || { name: o.name, n: 0, hits: 0 }; q.n += Math.min(o.n, g.P.max); /* some blows do a million */ q.hits++; rows.set(o.name, q); });
  return { report(handled) {
    const list = [...rows.values()].sort((a, b) => b.n - a.n), n = list.reduce((s, q) => s + q.n, 0), time = Math.max(SHORT, g.over === 'won' ? g.won : g.P.dead ? g.P.dead.t : g.time());
    const { done, all } = handled, hurt = 100 * LEFT ** (n / g.P.max * LONG / time), dealt = 100 * (done + 1) / (all + 1), part = can ? PART * Math.min(1, all / MANY) : 1; if (!can && !all) return null;
    return { score: hurt * (1 - part) + dealt * part, n: Math.round(n), hits: list.reduce((s, q) => s + q.hits, 0), rows: list.map((q) => ({ ...q, n: Math.round(q.n) })), can: !!can, handled };
  } };
};
// [[name, line, 'good' or 'bad' or '']]. Fights kept before version 181 have no `handled`.
G.avoid.lines = (q) => { const h = q.handled, left = h ? h.all - h.done : 0; return [
  ...(q.can === false ? [] : [['Avoidable damage', q.hits ? `${whole(q.n)} taken: ${q.rows.map((r) => `${r.name} ${whole(r.n)}${r.hits > 1 ? ` (${r.hits} hits)` : ''}`).join(', ')}` : 'None', q.hits ? 'bad' : 'good']]),
  ...(h && h.all ? [[h.title || 'Mechanics', `${h.done} of ${h.all} aimed at you handled${h.what ? `: ${h.what}` : ''}`, left ? '' : 'good']] : []), ...(left ? [['Went wrong', h.failed, 'bad']] : []),
  ...(h && h.lost ? [['Held or in fear', `${h.lost} seconds${h.held.startsWith('Held') ? '' : `: ${h.held}`}. Not graded`, '']] : [])]; };
})(globalThis.GAME);
