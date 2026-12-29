// What happened inside each fight, out of a combat log file: who had which buff or debuff
// when, who cast what, and the damage. raid.js hands it every line and says when a pull
// starts and ends; each pull then carries a `detail` for the Tempo and Stats tabs:
//   { seconds, spells: { [id] = name },
//     units:  Map(guid -> { guid, name, max, damage, died, hp: [[t, share]],
//           melee: [[from, to]] }),   when raiders' weapons reached it
//     auras:  [{ on, by, spell, from, to, steps: [[t, stacks]] }],
//     casts:  [{ t, who, spell, energy, cap, cost, points }],   t under 0 for just before the pull
//     hits:   [{ t, who, spell, amount, crit }],   the few spells in KEEP_HITS
//     gains:  [{ t, who, amount }],   energy given by anything but time
//     dps:    { [who] = [damage in each second] },
//     deaths: [{ t, who }],
//     last:   { [who] = { [spell] = seconds before the pull } },
//     tally:  { [who] = { damage, healing, taken, interrupts, dispels } } }
// Times are seconds from the pull. A player goes by the name the log uses, which is what
// raid.js piles by, and a creature by its guid.
(function (WDW) {
'use strict';

const EVENTS = /^(?:SPELL_(?:CAST_SUCCESS|ENERGIZE|AURA_(?:APPLIED|REMOVED|REFRESH)|DAMAGE|PERIODIC_DAMAGE|HEAL|PERIODIC_HEAL|INTERRUPT|DISPEL)|SWING_DAMAGE|RANGE_DAMAGE|DAMAGE_SHIELD|UNIT_DIED)(?:_DOSE)?,/;
// Casts this long before a pull were for it, as in raid.js.
const PREPULL = 20;
// Nothing here has a longer cooldown than Rebirth's half hour.
const REMEMBER = 1800;
// Only one of a shaman's air totems stands at a time, for five minutes at most.
const AIR = /^(?:Windfury|Grace of Air|Grounding|Windwall|Nature Resistance|Tranquil Air|Sentry) Totem$|^Totemic Call$/;
const TOTEM_SECONDS = 300;
// A boss no weapon has reached for this long was out of reach.
const AWAY = 4;
WDW.WINDFURY = 10614;

// A line's fields; a quoted name may hold a comma.
function split(line, start) {
  if (!/"[^",]*,[^"]*"/.test(line)) return line.slice(start).replace(/"/g, '').trim().split(',');
  const out = [];
  let from = start, quoted = false;
  for (let i = start; i <= line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (i === line.length || (line[i] === ',' && !quoted)) { out.push(line.slice(from, i).replace(/"/g, '').trim()); from = i + 1; }
  }
  return out;
}

// Spells whose every hit matters on its own.
const KEEP_HITS = /^(?:Death Mark|Ferocious Bite|Eviscerate)$/;

const isPlayer = (guid) => guid.startsWith('Player-');
const isCreature = (guid) => guid.startsWith('Creature-') || guid.startsWith('Vehicle-');

// What a player did, by spell: { [spell name] = [times, total, crits] }.
const blank = () => ({ damage: {}, healing: {}, taken: {}, interrupts: 0, dispels: 0 });
function count(into, name, amount, crit) {
  const mine = into[name] = into[name] || [0, 0, 0];
  mine[0]++;
  mine[1] += amount;
  if (crit) mine[2]++;
}

WDW.fightReader = function () {
  const spells = {}, owners = {};
  // Everyone's buffs and debuffs right now, fights or not: on -> "by spell" -> aura.
  const open = new Map(), totems = new Map();
  let recent = [], pull = null, started = 0, detail = null;

  const idOf = (guid, name) => (isPlayer(guid) ? name : guid);
  const tallyOf = (who) => detail.tally[who] = detail.tally[who] || blank();

  function close(on, key, at) {
    const mine = open.get(on), aura = mine && mine.get(key);
    if (!aura) return;
    mine.delete(key);
    if (detail) keep(on, aura, at);
  }
  function keep(on, aura, at) {
    const from = Math.max(0, aura.from - started), to = at - started;
    if (to <= from) return;
    detail.auras.push({ on, by: aura.by, spell: aura.spell, from, to,
      steps: aura.steps.map(([t, n]) => [Math.max(0, t - started), n]) });
  }
  function put(on, by, spell, at, stacks) {
    if (!open.has(on)) open.set(on, new Map());
    const mine = open.get(on), key = by + ' ' + spell, aura = mine.get(key);
    if (!aura) mine.set(key, { by, spell, from: at, steps: [[at, stacks || 1]] });
    else if (stacks && aura.steps.at(-1)[1] !== stacks) aura.steps.push([at, stacks]);
  }

  // A creature being fought, from the health its line carries.
  function unit(guid, name, t, hp, max) {
    let u = detail.units.get(guid);
    if (!u) detail.units.set(guid, u = { guid, name, max: 0, damage: 0, hp: [], melee: [] });
    if (max > 0) {
      u.max = Math.max(u.max, max);
      if (!u.hp.length || t - u.hp.at(-1)[0] >= 1) u.hp.push([t, hp / max]);
    }
    return u;
  }

  function damage(f, at) {
    // Melee lines have no spell, so what follows sits three fields earlier.
    const swing = f[0] === 'SWING_DAMAGE', base = swing ? 28 : 31, t = at - started;
    const amount = (+f[base] || 0) + (+f[base + 6] || 0), crit = f[base + 7] === '1';
    const name = swing ? 'Melee' : f[10];
    if (swing && isCreature(f[1]) && f[10] && isPlayer(f[10])) owners[f[1]] = f[10];
    if (isPlayer(f[5])) {
      if (!isPlayer(f[1])) count(tallyOf(f[6]).taken, name, amount, crit);
      return;
    }
    if (!isCreature(f[5])) return;
    // A melee line's health is the attacker's.
    const u = unit(f[5], f[6], t, swing ? 0 : +f[14], swing ? 0 : +f[15]);
    if (!isPlayer(f[1])) return;
    if (swing) {
      const last = u.melee.at(-1);
      if (last && t - last[1] <= AWAY) last[1] = t; else u.melee.push([t, t + 0.5]);
    }
    u.damage += amount;
    const second = Math.max(0, Math.floor(t)), rate = detail.dps[f[2]] = detail.dps[f[2]] || [];
    rate[second] = (rate[second] || 0) + amount;
    if (KEEP_HITS.test(name)) detail.hits.push({ t, who: f[2], spell: name, amount, crit });
    count(tallyOf(f[2]).damage, name, amount, crit);
  }

  function cast(f, at) {
    const who = f[2], spell = +f[9];
    if (AIR.test(f[10])) {
      const old = totems.get(who);
      if (old) { close('raid', who + ' ' + WDW.WINDFURY, Math.min(at, old + TOTEM_SECONDS)); totems.delete(who); }
      if (spell === WDW.WINDFURY || /^Windfury/.test(f[10])) { put('raid', who, WDW.WINDFURY, at); totems.set(who, at); }
    }
    // Energy (3) and combo points (4) as they were when it was pressed.
    const kinds = (f[22] || '').split('|'), now = (f[23] || '').split('|');
    const energy = kinds.indexOf('3'), points = kinds.indexOf('4'), part = (field) => (energy < 0 ? null : +(f[field] || '').split('|')[energy] || 0);
    const mine = { at, who, spell, energy: part(23), cap: part(24), cost: part(25), points: points < 0 || now[points] === undefined ? null : +now[points] };
    recent.push(mine);
    if (detail) detail.casts.push({ ...mine, t: at - started });
  }

  return {
    wants: (line, start) => EVENTS.test(line.slice(start, start + 32)),
    line(line, start, at) {
      const f = split(line, start), kind = f[0];
      if (kind === 'UNIT_DIED') {
        // The last field marks one only playing dead.
        if (f[9] === '1') return;
        const on = idOf(f[5], f[6]);
        for (const key of [...(open.get(on) || new Map()).keys()]) close(on, key, at);
        if (detail && isPlayer(f[5])) detail.deaths.push({ t: at - started, who: on });
        else if (detail && detail.units.has(on)) detail.units.get(on).died = at - started;
        return;
      }
      if (kind.startsWith('SPELL_AURA')) {
        if (!isPlayer(f[5]) && !isCreature(f[5])) return;
        spells[f[9]] = f[10];
        const on = idOf(f[5], f[6]), by = idOf(f[1], f[2]);
        if (kind === 'SPELL_AURA_REMOVED') close(on, by + ' ' + f[9], at);
        else put(on, by, +f[9], at, kind.endsWith('_DOSE') ? +f[13] : 0);
        return;
      }
      if (kind === 'SPELL_CAST_SUCCESS') {
        if (!isPlayer(f[1])) return;
        spells[f[9]] = f[10];
        return cast(f, at);
      }
      if (!detail) return;
      if (kind === 'SPELL_ENERGIZE') {
        // amount, wasted, power type
        if (isPlayer(f[5]) && f[33] === '3') detail.gains.push({ t: at - started, who: f[6], amount: +f[31] });
      } else if (kind === 'SPELL_INTERRUPT' || kind === 'SPELL_DISPEL') {
        if (isPlayer(f[1])) tallyOf(f[2])[kind === 'SPELL_DISPEL' ? 'dispels' : 'interrupts']++;
      } else if (kind.endsWith('HEAL')) {
        if (isPlayer(f[1])) count(tallyOf(f[2]).healing, f[10], Math.max(0, +f[31] - +f[33]), f[35] === '1');
      } else damage(f, at);
    },
    begin(into, at) {
      pull = into;
      started = at;
      recent = recent.filter((c) => at - c.at < REMEMBER);
      detail = { seconds: 0, spells, units: new Map(), auras: [], casts: [], hits: [], gains: [], dps: {}, deaths: [], last: {}, tally: {} };
      for (const c of recent) {
        if (at - c.at <= PREPULL) detail.casts.push({ ...c, t: c.at - at });
        (detail.last[c.who] = detail.last[c.who] || {})[c.spell] = at - c.at;
      }
    },
    // What a raider wore as the pull began, which the log lists then. One that ended out of
    // sight is still open here and is dropped; one put on out of sight is added.
    worn(who, auras, nameOf, at) {
      const mine = open.get(who) || new Map(), now = new Set(auras.map((a) => a[1]));
      for (const [key, aura] of mine) if (!now.has(aura.spell) && aura.from < at - 1) mine.delete(key);
      const known = new Set([...mine.values()].map((a) => a.spell));
      for (const [by, spell] of auras) if (!known.has(spell)) put(who, nameOf(by), spell, at);
    },
    end(at) {
      if (!detail) return;
      detail.seconds = at - started;
      for (const [who, since] of totems) if (at - since > TOTEM_SECONDS) {
        close('raid', who + ' ' + WDW.WINDFURY, since + TOTEM_SECONDS);
        totems.delete(who);
      }
      // What is still on goes on after the fight, and may do into the next.
      for (const [on, mine] of open) {
        if (isCreature(on) && !detail.units.has(on)) continue;
        for (const aura of mine.values()) keep(on, aura, at);
      }
      // A creature left behind is done with: the next pull has its own.
      for (const on of [...open.keys()]) if (isCreature(on)) open.delete(on);
      pull.detail = detail;
      pull = detail = null;
    },
  };
};

// The creatures that are the fight, most damage first: everything with a health bar in the
// biggest one's league that people really hit.
WDW.bossesOf = function (detail) {
  const units = [...detail.units.values()].sort((a, b) => b.damage - a.damage);
  if (!units.length) return [];
  const max = Math.max(...units.filter((u) => u.damage > units[0].damage / 10).map((u) => u.max));
  return units.filter((u) => u.max >= max * 0.4 && u.damage > units[0].damage / 10);
};
})(globalThis.WDW = globalThis.WDW || {});
