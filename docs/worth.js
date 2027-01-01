// What everything was worth to the whole fight, in damage a second. What an ability did is counted, so its share is exact. What a consumable or a big cooldown added is inside those numbers
// already and can only be estimated: from the damage done while it was up and what its text says it does (EFFECTS).
(function (WDW) {
'use strict';
// might: that much more damage. crit: that much more chance of a critical hit. haste: white hits come that much faster, cast: spells do. power: attack power. spell: spell damage. energy, rage, points: what they give at once (or over their time), worth what
// the abilities made of theirs. next: only the next one of these is a sure critical hit. only: which damage gains, 'direct' = nothing over time, 'pet'. len: how long, where the log doesn't say.
const EFFECTS = {
  "Elune's Light": { crit: .1, len: 15 }, "Blackhand's Breadth": { crit: .05, len: 20 }, 'Analyzing Weaknesses': { crit: .05, len: 20 }, 'Recklessness': { crit: 1, len: 15 }, 'Combustion': { crit: .1, len: 15, only: /^(Fire|Pyro|Scorch|Flamestrike|Blast Wave|Ignite)/ },
  'Death Wish': { might: .2, len: 30 }, 'Arcane Power': { might: .3, len: 15 }, 'Power Infusion': { might: .2, len: 15 }, 'Eureka!': { might: .1, len: 8, only: 'direct' }, 'Bestial Wrath': { might: .5, len: 18, only: 'pet' },
  'Eye of the Beast': { hit: .07, len: 20, only: 'direct' },
  'Rapid Fire': { haste: .4, len: 15 }, 'Blade Flurry': { haste: .2, len: 15 }, 'Rage of the Farseer': { haste: .3, len: 25 }, 'Lightning Mastery': { haste: .25, len: 15, only: /^(Chain )?Lightning/ },
  'Thistle Tea': { energy: 100 }, 'Restore Energy': { energy: 100 }, 'Adrenaline Rush': { energy: 150, len: 15 }, 'Bloodrage': { rage: 20 }, 'Premeditation': { points: 2 },
  'Cold Blood': { next: /^(Sinister Strike|Backstab|Ambush|Eviscerate|Mutilate)$/ }, 'Swift Judgement': { again: /^Judgement of/ },
  'Mighty Rage Potion': { rage: 60, power: 120, len: 20 }, 'Major Frenzy Potion': { power: 80, len: 30 }, 'Superior Frenzy Potion': { power: 56, len: 30 }, 'Greater Frenzy Potion': { power: 40, len: 30 }, 'Frenzy Potion': { power: 28, len: 30 },
  'Major Spellblasting Potion': { spell: 47, len: 30 }, 'Superior Spellblasting Potion': { spell: 33, len: 30 },
};
const WHITE = /^(Melee|Auto Shot|Windfury (Weapon|Totem)|Instant Poison.*|Flametongue.*|Flame Lash|Seal of .*)$/, PET = /\(.+\)$/;
const TICKS = /^(Rip|Rake|Rupture|Garrote|Rend|Deep Wounds?|Corruption|Shadow Word: Pain|Moonfire|Insect Swarm|Serpent Sting|Bane of Agony|Curse of Agony|Siphon Life|Devouring Plague|Wrack|Deadly Poison.*|Ignite|Hurricane|Blizzard|Volley|Consecration|Rain of Fire|Mind Flay|Drain .*)$/;
const RAGE = { Bloodthirst: 30, 'Mortal Strike': 30, Whirlwind: 25, Cleave: 20, 'Heroic Strike': 15, Slam: 15, 'Shield Slam': 20, Execute: 15, Hamstring: 10, Revenge: 5, Overpower: 5, Rend: 10, Maul: 10, Swipe: 15 }; // the log doesn't say what they cost
// Spells whose critical hits do half again, and not twice as much
const MILD = ['arcane', 'fire', 'affliction', 'demonology'];
const MID = 2050, WEAPON = 800; // usual attack power, and what the weapon itself is worth in it
const percent = (n) => Math.round(n * 100) + '%', whole = (n) => Math.round(n).toLocaleString('en-US');

// { all: the raider's damage a second, of(names) = what those did, { n, dps, share }, rest(names) = [[name, dps]] of what none of them is, gave(names) = what those presses added, { dps, line } or null }
WDW.worth = (look, sheet) => {
  const { detail, who } = look, { seconds } = detail, tally = Object.entries((detail.tally[who] || { damage: {} }).damage).map(([name, [times, n, crits]]) => ({ name, times, n, crits: crits || 0 })), total = tally.reduce((s, q) => s + q.n, 0), rate = detail.dps[who] || [], casts = look.mine;
  const nameOf = (c) => (WDW.SPELLS[c.spell] || [])[1] || look.name(c.spell), is = (hit, names) => names.some((n) => WDW.comesOf(hit, n));
  const sum = (f) => tally.reduce((s, q) => s + (f(q) ? q.n : 0), 0), within = (a, b) => { let n = 0; for (let s = Math.max(0, Math.floor(a)); s < Math.min(rate.length, b); s++) n += (rate[s] || 0) * Math.max(0, Math.min(b, s + 1) - Math.max(a, s)); return n; };
  const able = (q) => q.crits > 0 || q.times < 8 && !TICKS.test(q.name), share = (f) => (total ? sum(f) / total : 0), more = MILD.includes(sheet.key) ? .5 : 1, arms = sheet.melee || sheet.className === 'Hunter' || sheet.role === 'tank';
  const gains = (only) => (q) => !only ? true : only === 'pet' ? PET.test(q.name) : only === 'direct' ? !TICKS.test(q.name) && !PET.test(q.name) : only.test(q.name);
  const spent = (kind) => { if (kind === 'rage') { const all = tally.filter((q) => RAGE[q.name]), cost = all.reduce((s, q) => s + (TICKS.test(q.name) ? q.times / 7 : q.times) * RAGE[q.name], 0); return cost ? all.reduce((s, q) => s + q.n, 0) / cost : 0; } const paid = casts.filter((c) => c.t >= 0 && !c.failed && (kind === 'points' ? WDW.FINISHER.test(look.name(c.spell)) && c.points > 0 : c.cost > 0 && c.cap <= 200)), names = new Set(paid.map((c) => look.name(c.spell))), cost = paid.reduce((s, c) => s + (kind === 'points' ? c.points : c.cost), 0); return cost ? sum((q) => is(q.name, [...names]) || (kind !== 'points' && WDW.FINISHER.test(q.name))) / cost : 0; };
  const one = (c, name) => {
    const e = (detail.effects || {})[name] || EFFECTS[name]; if (!e) return null; const t = c.t, aura = e.len && (detail.auras || []).find((a) => a.on === who || a.by === who ? [name, name.replace(/ Potion$/, '')].includes(look.name(a.spell)) && Math.abs(a.from - t) < 1.5 : false), from = Math.max(0, t), to = Math.min(seconds, aura ? aura.to : t + (e.len || 0), ...look.dead.map(([a]) => a).filter((a) => a > t)), did = e.len ? within(from, to) : 0, says = []; let n = 0;
    const part = gains(e.only), add = (k, text) => { n += k; says.push(text); };
    if (e.might) add(did * share(part) * e.might / (1 + e.might), `${percent(e.might)} more damage`);
    if (e.hit) add(did * share(part) * e.hit / (1 + e.hit), `${percent(e.hit)} more chance to hit`);
    if (e.crit) { const hits = tally.filter((q) => able(q) && part(q)), all = hits.reduce((s, q) => s + q.n, 0) || 1, usual = hits.reduce((s, q) => s + q.n * Math.min(1, q.crits / Math.max(1, q.times)), 0) / all, base = Math.max(0, usual - e.crit * (total ? did / total : 0)), gain = Math.min(e.crit, 1 - base); add(did * all / (total || 1) * gain * more / (1 + (base + gain) * more), e.crit >= 1 ? 'only critical hits' : `${percent(e.crit)} more critical hits`); }
    if (e.haste) add(did * share((q) => (e.only ? part(q) : WHITE.test(q.name))) * e.haste / (1 + e.haste), e.only ? 'faster casts' : `white hits ${percent(e.haste)} faster`);
    if (e.power && arms) { let now = MID; for (const [at, p] of (detail.power || {})[who] || []) if (at <= t + 2) now = p; add(did * share((q) => !PET.test(q.name)) * e.power / (now + WEAPON), `${e.power} attack power`); }
    if (e.spell) { const k = total ? did / total : 0; add(tally.reduce((s, q) => s + (PET.test(q.name) || WHITE.test(q.name) ? 0 : q.times * k * e.spell * (TICKS.test(q.name) ? .17 : .75) * (1 + q.crits / Math.max(1, q.times) * more)), 0), `${e.spell} spell damage`); }
    if (e.energy) { const got = WDW.overfilled(look, c), k = e.len ? e.energy * (to - from) / e.len : got ? got.given - got.over : e.energy; add(k * spent('energy'), `${Math.round(k)} energy`); }
    if (e.rage && spent('rage')) add(e.rage * spent('rage'), `${e.rage} rage`);
    if (e.points) add(e.points * spent('points'), `${e.points} combo points`);
    if (e.next) { const hit = casts.find((x) => x.t >= t && x.t < t + 60 && e.next.test(look.name(x.spell)) && !x.failed), q = hit && tally.find((q) => q.name === look.name(hit.spell)); if (hit && hit.crit && q) add(hit.crit / 2 * (1 - Math.min(1, Math.max(0, q.crits - 1) / Math.max(1, q.times - 1))), 'one sure critical hit'); }
    if (e.again) { const all = tally.filter((q) => e.again.test(q.name)), times = all.reduce((s, q) => s + q.times, 0); if (times) add(all.reduce((s, q) => s + q.n, 0) / times, 'one more Judgement'); }
    return says.length ? { n, says, secs: to - from, did } : null;
  };
  return {
    all: total / seconds, total,
    of: (names) => { const n = sum((q) => is(q.name, names)); return { n, dps: n / seconds, share: total ? n / total : 0 }; },
    rest: (names) => tally.filter((q) => q.n > 0 && !is(q.name, names)).sort((a, b) => b.n - a.n).map((q) => [q.name, q.n / seconds]),
    gave(names) {
      const all = casts.filter((c) => c.t < seconds && (names.includes(nameOf(c)) || names.includes(c.spell) || names.includes(look.name(c.spell)))).map((c) => one(c, nameOf(c))).filter((q) => q && (q.n > 0 || q.secs > 0)); if (!all.length) return null;
      const n = all.reduce((s, q) => s + q.n, 0), did = all.reduce((s, q) => s + q.did, 0), secs = all.reduce((s, q) => s + q.secs, 0); if (!(n > 0)) return null;
      const a = n / seconds; return { dps: a, line: `${all.length > 1 ? `${all.length} times: ` : ''}${[...new Set(all.flatMap((q) => q.says))].join(' and ')}${did ? `, over ${Math.round(secs)} seconds in which ${whole(did)} damage was done` : ''}. That is about ${whole(n)} damage, or ${a >= 9.95 ? whole(a) : a.toFixed(1)} a second over the whole fight` };
    },
  };
};
})(globalThis.WDW = globalThis.WDW || {});
