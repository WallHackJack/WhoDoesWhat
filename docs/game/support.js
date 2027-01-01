// What the others of the raid do for the player: a druid's Faerie Fire, a shaman's Windfury and Strength of Earth, a warrior's Battle Shout and so on. Used three times:
//   the roster of guild members is picked for it (G.fillWith in pull.js), the opening screen says who brings what and what nobody does (G.supports), and the fight goes by it (G.support, in sim.js).
// Every spec's damage was measured in raids that had nearly all of it (combat logs of Dec 26 to 28, 31 boss pulls: Leader of the Pack 99% of the time, Windfury always, Battle Shout 85%, a Blessing of Might 83%,
// Curse of the Elements 72%, Faerie Fire 61%). So with it a hit does what it always did here, and without it less: nothing is counted twice. Only the Moonkin Aura was rare there, so it alone is added on top.
// How much: attack power was about 2,030 in those raids (with the weapon as good as 2,900); Battle Shout 163 of it, Blessing of Might 112, Strength of Earth 42 to 102. Faerie Fire's 505 armor on a boss that has five Sunders already
// and about 3,700 to begin with (a guess from the old game) is 7% of a blow. Sunder Armor itself is only shown, not counted: nobody can put it up for a rogue whose raid has no warrior.
(function (G) {
'use strict';
const spec = (cls, not) => (r) => r.cls === cls && !(not && not.test(r.spec)), bear = (r) => r.cls === 'Druid' && /Feral|Guardian/.test(r.spec);
// name; who brings it; for = whom it helps (arms: fights with weapons, bow: hunters, magic: casters, mend: healers); less = the share of a hit that is missing without it, of: what kind of hits; more = what it adds; mana a second;
// own = a player who sees to it alone; foe = it is on the enemy, n stacks; wish = what it is worth to the roster; kind = what the guild lacks without it
const LIST = [
  { name: 'Windfury Totem', by: spec('Shaman', /Elemental/), for: ['arms'], own: spec('Shaman'), wish: 120, kind: 'an Enhancement or Restoration shaman' },
  { name: 'Strength of Earth Totem', by: spec('Shaman'), for: ['arms'], own: spec('Shaman'), less: .03, of: 'weapon', wish: 60, kind: 'a shaman' },
  { name: 'Battle Shout', by: spec('Warrior'), for: ['arms'], own: spec('Warrior'), less: .055, of: 'weapon', wish: 100, kind: 'a warrior' },
  { name: 'Faerie Fire', by: spec('Druid', /Restoration/), for: ['arms', 'bow'], own: spec('Druid'), less: .07, of: 'blow', foe: 1, wish: 120, kind: 'a Feral or Balance druid' },
  { name: 'Greater Blessing of Might', by: spec('Paladin'), for: ['arms'], own: spec('Paladin'), less: .04, of: 'weapon', wish: 60, kind: 'a paladin' },
  { name: 'Leader of the Pack', by: bear, for: ['arms', 'bow'], own: bear, less: .02, of: 'weapon', wish: 30, kind: 'a Feral or Guardian druid' },
  { name: 'Curse of the Elements', by: spec('Warlock'), for: ['magic'], own: spec('Warlock'), less: 1 - 1 / 1.1, of: 'magic', foe: 1, wish: 120, kind: 'a warlock' },
  { name: 'Judgement of Wisdom', by: spec('Paladin'), for: ['magic', 'bow'], own: () => false, foe: 1, wish: 100, kind: 'a paladin' }, // its mana is in sim.js
  { name: 'Moonkin Aura', by: (r) => r.spec === 'Balance', for: ['magic'], own: (r) => r.spec === 'Balance', more: .02, of: 'magic', wish: 40, kind: 'a Balance druid' },
  { name: 'Mana Spring Totem', by: spec('Shaman'), for: ['magic', 'mend'], own: spec('Shaman'), mana: 5, wish: 50, kind: 'a shaman' },
  { name: 'Greater Blessing of Wisdom', by: spec('Paladin'), for: ['magic', 'mend'], own: spec('Paladin'), mana: 7, wish: 50, kind: 'a paladin' },
  // for the raid as a whole
  { name: 'Sunder Armor', by: spec('Warrior'), for: [], foe: 1, n: 5 }, { name: 'Shadow Weaving', by: (r) => r.spec === 'Shadow', for: [], foe: 1, n: 5 }, { name: "Hunter's Mark", by: spec('Hunter'), for: [], foe: 1 },
];
const fights = (S) => (S.role === 'healer' ? 'mend' : S.cls === 'Hunter' ? 'bow' : S.role === 'ranged' ? 'magic' : 'arms');
// What this spec wants from others
const wants = (S) => { const k = fights(S); return LIST.filter((q) => q.for.includes(k) && !q.own(S)); };
G.supportWishes = (S) => (S ? wants(S).map((q) => [q.wish, q.by]) : []);
// For the opening screen: [{ name, kind, who: the raiders who bring it }], `me` = whose place the player takes
G.supports = (raid, me, S) => wants(S).map(({ name, by, kind }) => ({ name, kind, by, who: raid.filter((r, i) => i !== me && by(r)) })).filter((q) => q.who.length || q.name !== 'Moonkin Aura'); // rare, so nobody misses it

// What no weapon does: armor and attack power mean nothing to it. Bleeds tick past armor but go by attack power.
const MAGIC = /Poison|Flame|Fire|Frost|Shock|Lightning|Seal|Judg|Holy|Consecr|Exorcism|Hammer of|Aura|Arcane|Sting|Dynamite|Sapper|Grenade|Crystal|Moonfire|Wrath|Hurricane|Ancient|Searing|Magma|Explosive|Immolation/, LATER = 'Death Mark'; // that one adds up what the others did, so it has its share already
G.support = (g, { raid, me, units }, endless) => {
  const S = G.spec, mine = wants(S), by = LIST.map((q) => raid.map((_, i) => i).filter((i) => i !== me && q.by(raid[i]))), START = { 'Sunder Armor': 2, 'Shadow Weaving': 4, "Hunter's Mark": 1 };
  // Who keeps it up right now: somebody who can and lives. Totems and shouts reach the whole raid here.
  const giver = (q) => by[LIST.indexOf(q)].find((i) => !g.mates[i].dead), named = (name) => LIST.find((q) => q.name === name), helps = (name) => endless || giver(named(name)) !== undefined;
  const faerie = (q, u) => q.name === 'Faerie Fire' && !!g.wounds[u].faerie; // the player's own
  return {
    helps, windfury: () => !endless && giver(named('Windfury Totem')) !== undefined,
    // On the player now, from others: [{ name, by: the raider }]
    aided: () => (endless ? [] : mine.filter((q) => !q.foe).map((q) => ({ name: q.name, by: giver(q) })).filter((q) => q.by !== undefined)),
    // On an enemy, from others: [{ name, n, by }]. Sunders and Shadow Weaving come one by one.
    given(u) { if (endless || g.t < 1 || u && !units[u].main) return []; return LIST.filter((q) => q.foe).map((q) => { const i = giver(q), from = START[q.name] ?? 3; return i === undefined || g.t < from ? null : { name: q.name, by: i, ...(q.n && { n: Math.min(q.n, 1 + Math.floor((g.t - from) / 1.5)) }) }; }).filter(Boolean); },
    // How much of a hit is left without what is missing. 1 with everything.
    share(u, name, tick) {
      if (endless || name === LATER) return 1; const magic = fights(S) === 'magic' || fights(S) === 'mend' || MAGIC.test(name) && name !== 'Windfury Totem'; let k = 1;
      for (const q of LIST) { if (!q.of || (q.of === 'magic') !== magic || q.of === 'blow' && tick || !q.for.includes(fights(S))) continue; if (q.own(S) && q.name !== 'Faerie Fire') continue; const is = giver(q) !== undefined || faerie(q, u); if (q.less && !is) k *= 1 - q.less; if (q.more && is) k *= 1 + q.more; } return k;
    },
    mana: () => (endless || !S.powers.mana ? 0 : mine.reduce((s, q) => s + (q.mana && giver(q) === undefined ? q.mana : 0), 0)),
  };
};
})(globalThis.GAME = globalThis.GAME || {});
