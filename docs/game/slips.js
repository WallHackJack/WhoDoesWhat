// Raiders who get mechanics wrong by themselves (Mechanics: "A few slips" and "Many slips", settings.js), with no log needed. They know what to do, as the flawless ones do, and now and then somebody is too late or doesn't see it.
// g.slips = 0, or how likely somebody in the middle of something gets it wrong (RATES); everybody is a little better or worse at it than that, anew each try. Tanks don't, or every fight would end with them.
// What a boss's file has to do: nothing for most of what it gives in dangers(). Whoever is in one when it comes up may slip on it, once for each:
//   dare: { at } = they stand where they are until it lands, and are put into its `bad`, so give the very list the blow goes by (q.bad), not a copy. Or the blow goes by where people stand, which is as good.
//   anything else = they are some seconds late to leave; dare: { soak, every, by, r } is done to them here, else the boss's file does it.
//   slip: { key, at } = the same by hand: what tells this one from the next if q is made anew each time or is a raider's place, and until when they stay. slip: false = nobody slips on it here (the file sees to it, or nobody could tell).
// For mistakes that are no place on the floor: g.often(p) = the chance p of a mistake, more of it with many slips; g.astray = mistakes are to be made by the game's own luck (slips, or the log's mistakes with random targets), not at the log's times; g.asleep(i, u) in aims() = raider i is slow to go for the add u.
// With slips the lists of who got it wrong in the log (`bad` in the plan's rows) are empty at the start of a try.
(function (G) {
'use strict';
const RATES = { slips: .15, sloppy: .3 }, USUAL = .15, LATE = [1.5, 3.5], FORGET = 3;
G.slipping = (mates) => RATES[mates] || 0;
G.slips = (g, { raid, me }) => {
  let seen, skill; const all = raid.map((_, i) => i), can = (i) => i !== me && raid[i].role !== 'tank';
  g.often = (p) => (g.slips ? Math.min(.9, p * g.slips / USUAL) : p);
  // Has raider i not noticed yet that there is an enemy u to go for? Only some are slow about it, for some seconds.
  g.asleep = (i, u) => { if (!g.slips || !can(i)) return false; const k = `${u.i}:${u.from}`; let to = seen[i].get(k); if (to === undefined) seen[i].set(k, to = Math.random() < g.slips * 2 * skill[i] ? u.from + 5 + Math.random() * 7 : 0); return g.t < to; };
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  function reset() {
    seen = all.map(() => new Map()); skill = all.map(() => .5 + Math.random());
    for (const l of Object.values(g.plan)) if (Array.isArray(l)) for (const q of l) if (q && Array.isArray(q.bad)) { q.said = q.said || q.bad; q.bad = g.slips ? [] : q.said.slice(); }
  }
  // Does raider i stay in danger h for now?
  function stays(i, h, t) {
    if (!g.slips || h.slip === false || !can(i) || h.only !== undefined && h.only !== i || g.over) return false;
    const d = h.dare || {}, key = h.slip ? h.slip.key : d.key !== undefined ? d.key : h.q, m = g.mates[i]; if (key === undefined || t < 0) return false;
    let q = seen[i].get(key); if (q && t > q.last + FORGET) q = null; const at = h.slip ? h.slip.at : d.at, p = h.from ? h.from(m.x, m.z) : h.q;
    if (!q) {
      if (h.bad.includes(i) || m.fly || m.root > t || dist(m, p) > h.r) return false;
      q = { last: t, to: -1, next: t + (d.every || 1) }; seen[i].set(key, q); if (Math.random() > g.slips * skill[i]) return false;
      q.to = at !== undefined ? at : t + LATE[0] + Math.random() * (LATE[1] - LATE[0]); if (!m.lure) m.lure = { q: { x: m.x, z: m.z }, to: q.to };
    }
    q.last = t; if (t > q.to) return false;
    if (at !== undefined && !h.bad.includes(i)) h.bad.push(i);
    if (d.every && d.by && t >= q.next && dist(m, p) < d.r) { q.next = t + d.every; g.H.hurt(i, d.soak * (.74 + Math.random() * .26), d.by); }
    return true;
  }
  return { reset, stays };
};
})(globalThis.GAME = globalThis.GAME || {});
