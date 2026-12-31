// A rogue's Death Marks: what each stored, the most it could have done, and what it lacked.
// It stores the rogue's own weapon hits for six seconds and bleeds at twice the rate, then
// deals that up to a cap. Checked on 620 of them in our logs: 369 came out within 6 damage
// of STORED below, and nearly all the rest had run into the cap. Poison, Windfury's extra
// hit and everybody else's damage aren't stored.
(function (WDW) {
'use strict';

const { length, cross } = WDW.spans;
const el = (...all) => WDW.el(...all);
const percent = (n) => Math.round(n * 100) + '%', clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const whole = (n) => Math.round(n).toLocaleString();
const WINDOW = 6, BLEEDS = ['Garrote', 'Rupture'];
const DIRECT = /^(?:Melee|Hemorrhage|Ghostly Strike|Shank|Eviscerate|Backstab|Ambush|Sinister Strike|Kick)$/;
// The share of a hit stored for each combo point: the 12% the game gives, and a fifth more
// that every Subtlety rogue in the logs had.
const STORED = 0.144;
const storedOf = (points, name, amount) => (BLEEDS.includes(name) ? 2 : DIRECT.test(name) ? 1 : 0) * STORED * points * amount;
// The caps in the ability's text by points, as shares of the one at five.
const CAPS = [0, 0.28, 0.46, 0.64, 0.82, 1];
// The cap at five points: a base and attack power, times one plus the chance to crit. Fitted
// to 131 capped ones in the logs: half within 1%, nine in ten within 3%. The log has agility,
// gear and stones at the pull and every buff since, but no crit chance, so its size here is
// the fit's, and only the differences mean something. It is read as the mark goes off.
const STONE = 2506, BASE = 2302.5, PER_POWER = 0.371;
// What Grace of Air gives, the 10% of Blessing of Kings with it, by the attack power that comes at once.
const AIRY = 84;
const capOf = (power, crit) => (BASE + PER_POWER * power) * (1 + crit / 100);
// Before the log gave stats, by attack power alone.
const roughCap = (power, lit) => 2000 + 0.95 * (power || 2050) + (lit ? 190 : 0);
// What moves it in a fight: [name, spells, attack power, crit].
const MOVES = [["Elune's Light", ["Elune's Light"], 0, 10], ['Leader of the Pack', ['Leader of the Pack'], 0, 5], ['Moonkin Aura', ['Moonkin Aura'], 0, 3],
  ['Major Frenzy Potion', ['Major Frenzy Potion'], 80, 0], ['Potion of Beast Slaying', ['Potion of Beast Slaying'], 140, 0]];
const stepAt = (steps, t) => { let now = 0; for (const [from, n] of steps || []) if (from <= t) now = n; else break; return now; };
// The cap at that moment and what of it came from where, or null without the stats for it.
function capAt(look, t) {
  const { detail, who } = look, stats = detail.stats && detail.stats[who], steps = detail.power && detail.power[who];
  if (!stats || !stats.agility || !steps) return null;
  const gear = detail.gear[who] || [], stones = gear.filter((g) => g[3] === STONE).length, weapons = Math.max(gear.filter((g) => g[2] === 1900).length, stepAt((detail.holy[who] || {}).up, t)), holy = stepAt((detail.holy[who] || {}).up, t);
  const on = MOVES.filter(([, spells]) => look.isUp(spells, 'self', 'anyone', t));
  const power = (stepAt(steps, t) || steps[0][1]), beast = on.some(([name]) => name === 'Potion of Beast Slaying') ? 140 : 0;
  // The agility is the pull's: a Grace of Air dropped or lost since then moves it.
  const graced = WDW.totemUp(detail, 'Grace of Air Totem'), grace = (at) => (graced.some(([a, b]) => at >= a && at < b) ? 1 : 0), agility = stats.agility + AIRY * (grace(t) - grace(0));
  const crit = 3.28 + agility / 34.9 + stats.crit / 14 + 2 * stones + on.reduce((sum, [, , , c]) => sum + c, 0), cap = capOf(power + beast, crit);
  const from = on.map(([name, , ap, c]) => [name, cap - capOf(power + beast - ap, crit - c)]);
  if (grace(t)) from.push(['Grace of Air', cap - capOf(power + beast - AIRY, crit - AIRY / 34.9)]);
  if (holy) from.push([holy > 1 ? 'both Crusaders' : 'Crusader', cap - capOf(power + beast - 100 * holy, crit)]);
  if (stones) from.push([`${stones === 1 ? 'an elemental sharpening stone' : 'elemental sharpening stones'}`, cap - capOf(power + beast, crit - 2 * stones)]);
  // The same with what a rogue can bring up themselves.
  const lack = MOVES.filter(([name]) => (name === "Elune's Light" || name === 'Major Frenzy Potion') && !on.some(([n]) => n === name));
  const best = capOf(power + beast + lack.reduce((sum, [, , ap]) => sum + ap, 0) + 100 * (weapons - holy), crit + lack.reduce((sum, [, , , c]) => sum + c, 0) + 2 * (2 - stones));
  const missing = [...lack.map(([name]) => name), ...(holy < weapons ? [holy ? 'the second Crusader' : weapons > 1 ? 'both Crusaders' : 'Crusader'] : []), ...(stones < 2 ? ['elemental sharpening stones'] : [])];
  return { cap, power, from, best, missing };
}
// What three Hemorrhages in the window make it: nearly always the cap.
const ENOUGH = 3;
// Judged by the share of the most, with some allowance for luck.
const LEVELS = [0.7, 0.85, 0.95];
// Its color: Warcraft Logs' own, from the percent of the most it did, by Jack's steps.
WDW.TIERS = [[98, 'pink'], [95, 'orange'], [80, 'purple'], [60, 'blue'], [20, 'green'], [0, 'grey']];
const tierOf = (share) => WDW.TIERS.find(([from]) => Math.round(share * 100) >= from)[1];

const known = new WeakMap(), scales = new WeakMap();
// Every Death Mark: [{ t, points, energy, landed, burst, most, share, judged, rank, capped, stored,
// bleeds: [{ name, share, ticks, amount, lost }], hemos, ... }]. `rank` is null where it can't be judged.
WDW.deathMarks = function (look) {
  if (!known.has(look)) known.set(look, all(look));
  return known.get(look);
};
// The cap through the whole fight, for five points or what Power Overwhelming lets them count
// for: [[from, to, cap]].
WDW.markCaps = function (look) {
  if (!WDW.deathMarks(look).length || !capAt(look, 0)) return [];
  const out = [], own = scales.get(look) || 1;
  for (let t = 0; t < look.detail.seconds; t += 0.5) {
    if (look.dead.some(([a, b]) => t >= a && t < b)) continue;
    const cap = capAt(look, t).cap * own * (look.isUp(['Power Overwhelming'], 'self', 'anyone', t) ? CAPS[4] : 1), last = out.at(-1), to = Math.min(look.detail.seconds, t + 0.5);
    if (last && last[1] === t && Math.abs(last[2] - cap) < 12) last[1] = to; else out.push([t, to, cap]);
  }
  return out;
};
function all(look) {
  const { detail } = look, tally = (detail.tally[look.who] || { damage: {} }).damage;
  const mean = (name) => (tally[name] ? tally[name][1] / tally[name][0] : 0);
  const marks = look.casts(['Death Mark']).filter((c) => c.t >= 0 && !c.failed).map((c) => {
    const kept = detail.marks.find((m) => m.who === look.who && Math.abs(m.t - c.t) < 0.01) || { hits: [], power: 0 }, burst = kept.landed === undefined ? 0 : kept.amount;
    const to = Math.min(detail.seconds, kept.landed ?? c.t + WINDOW), within = [[c.t, to]];
    const sums = {};
    for (const [, name, amount, crit] of kept.hits) { const s = sums[name] = sums[name] || { times: 0, amount: 0, crits: 0 }; s.times++; s.amount += amount; if (crit) s.crits++; }
    const stored = Object.entries(sums).reduce((sum, [name, s]) => sum + storedOf(c.worth || c.points, name, s.amount), 0);
    // The same hits, each for what that ability did on average over the fight.
    const usual = Object.entries(sums).reduce((sum, [name, s]) => sum + storedOf(c.worth || c.points, name, s.times * mean(name)), 0);
    const target = detail.units.get(c.on), reach = target ? cross(target.melee, look.alive) : look.alive;
    return { t: c.t, points: c.points, worth: c.worth || c.points, lent: !!c.worth, energy: c.energy, on: c.on, landed: kept.landed ?? null, burst, stored, usual, sums, within, away: length(within) - length(cross(within, reach)),
      ...(({ cap, ...stand }) => ({ cap, stand: stand.power ? stand : null }))(capAt(look, Math.max(c.t, to - 0.4)) || { cap: roughCap(kept.power, look.isUp(["Elune's Light"], 'self', 'anyone', c.t)) }) };
  });
  // A rogue whose own capped ones came out lower or higher has a cap of their own.
  const seen = marks.filter((m) => m.points && m.landed !== null && m.stored > m.burst * 1.02 + 30).map((m) => m.burst / (m.cap * CAPS[m.worth])).sort((a, b) => b - a);
  const near = seen.filter((r) => r > seen[0] * 0.95), own = !seen.length ? 1 : Math.max(0.94, Math.min(1.1, near[Math.floor(near.length / 2)]));
  scales.set(look, own);
  const share = (names, on, by, within) => length(cross(look.up(names, on, by), within)) / (length(within) || 1);
  const phases = WDW.phasesOf(detail);
  const leaves = (m, ends) => { const target = detail.units.get(m.on), whole = [[m.t, Math.min(ends, detail.seconds)]]; return phases.some((p) => p.from > m.t && p.from <= ends) || (target && length(whole) - length(cross(whole, target.melee)) > 0.5); };
  return marks.map((m) => {
    // Where a finisher can't count for five, the most is what it can.
    const top = m.lent ? 4 : 5;
    let most = Math.max(m.burst, m.cap * own * CAPS[top]);
    const limit = most * CAPS[m.worth] / CAPS[top];
    const capped = m.landed !== null && m.stored > m.burst * 1.02 + 30 && m.burst > limit * 0.93;
    // One that ran into its cap tells the cap itself.
    if (capped && m.worth === top) most = m.burst;
    const got = m.burst / most;
    const hemo = share(['Hemorrhage'], m.on || 'boss', 'me', m.within), span = length(m.within) || 1;
    const bleeds = BLEEDS.map((name) => {
      const up = share([name], m.on || 'boss', 'me', m.within), s = m.sums[name] || { times: 0, amount: 0, crits: 0 }, missed = (1 - up) * span / WDW.BLEED_TICKS[name];
      return { name, up, ticks: s.times, crits: s.crits, amount: s.amount, lost: missed > 0.15 ? storedOf(m.worth, name, missed * (mean(name) || (s.times ? s.amount / s.times : 0))) : 0 };
    });
    const hemos = look.casts(['Hemorrhage']).filter((c) => c.t > m.t && c.t <= m.within[0][1]).length, landedHemos = (m.sums.Hemorrhage || { times: 0 }).times;
    const at5 = m.worth ? m.stored / m.worth * top : 0, room = Math.max(0, most - m.burst);
    // About what each lack took off, in damage of the mark. Nothing can cost more than there was room for.
    const less = (n) => (m.landed === null || (capped && m.worth === top) ? 0 : Math.min(room, n));
    for (const b of bleeds) b.lost = less(b.lost);
    // Half of what bad luck with criticals took is given back.
    const judged = Math.min(1, got + Math.max(0, Math.min(m.usual, limit) / most - got) / 2);
    // One that never went off: its target died first or left, or the rogue died, or it ended and
    // took nothing. With not even its end in the log and the target still there, there is no
    // telling: whoever recorded the log stood too far away for a while.
    const victim = detail.units.get(m.on), ends = m.t + WINDOW + 0.5, dies = Math.min(victim && victim.died >= m.t - 0.1 ? victim.died : Infinity, detail.kill ? detail.seconds : Infinity);
    const never = m.landed !== null || !m.points ? null : look.dead.some(([a]) => a >= m.t && a <= Math.min(ends, dies)) ? 'own' : dies <= ends ? 'died' : detail.auras.some((a) => a.by === look.who && a.on === m.on && look.name(a.spell) === 'Death Mark' && a.to > m.t && a.to <= ends) ? 'gone' : leaves(m, ends) ? 'left' : 'unseen';
    // Out of reach for part of it is no excuse (Jack).
    const excused = m.landed === null || !m.points;
    return { ...m, never, left: dies - m.t, most, scale: own * CAPS[m.worth], capped, bleeds, hemos, landedHemos, hemo, slice: share(['Slice and Dice'], 'self', 'me', m.within), share: got, judged,
      full: m.worth >= top, exact: capped && m.worth === top, burstLost: { points: less(Math.min(at5, most) - m.burst), hemos: less(Math.max(0, ENOUGH - landedHemos) * storedOf(m.worth, 'Hemorrhage', mean('Hemorrhage'))),
        hemo: hemo < 0.97 ? less((1 - hemo) * bleeds.reduce((sum, b) => sum + storedOf(m.worth, b.name, b.amount), 0) * 0.4) : 0 },
      tier: excused ? null : tierOf(got),
      rank: excused ? null : LEVELS.filter((from) => judged >= from).length,
      crits: Object.entries(m.sums).filter(([name]) => DIRECT.test(name)).reduce(([n, of], [, s]) => [n + s.crits, of + s.times], [0, 0]) };
  });
}
// For the boss replays (replay/spec-rogue.js), which have no stats to work out a cap with: every Death
// Mark of the replay's raiders as [raider, pressed, went off or null, damage, the most, its own cap, ran
// into it, how good 0 to 3 or null]. `raid` is the replay's, whose names lack the realm.
WDW.marksFor = function (detail, raid) {
  const all = [...new Set(detail.marks.map((m) => m.who))];
  return raid.flatMap((r, i) => {
    const mine = all.filter((who) => who.split('-')[0] === r.name);
    return mine.length !== 1 ? [] : WDW.deathMarks(WDW.look(detail, mine[0])).filter((m) => m.points).map((m) => {
      const limit = m.capped ? m.burst : m.most * CAPS[m.worth] / CAPS[m.lent ? 4 : 5];
      return [i, m.t, m.landed, m.burst, Math.round(m.most), Math.round(limit), +m.capped, m.rank];
    });
  });
};
// What took the most off it: [what, about how much].
const causes = (m) => [
  [`${m.points} combo point${m.points === 1 ? '' : 's'}, not 5`, m.full ? 0 : m.burstLost.points],
  ...m.bleeds.map((b) => [b.up ? `${b.name} up only ${percent(b.up)} of the time` : `no ${b.name}`, b.lost]),
  [m.landedHemos ? `only ${m.landedHemos} Hemorrhage${m.landedHemos === 1 ? '' : 's'} inside` : 'no Hemorrhage inside', m.burstLost.hemos],
  ['bleeds ticking without the Hemorrhage debuff', m.burstLost.hemo],
].filter(([, n]) => n >= 40).sort((a, b) => b[1] - a[1]);

// The grade: how near the most they came, on average.
WDW.markDamage = (weight, zero, full) => ({
  key: 'heft', name: 'Death Mark damage', weight, zero, full, show: percent,
  get(look) {
    const all = WDW.deathMarks(look).filter((m) => m.rank !== null);
    if (!all.length) return null;
    const why = {};
    for (const m of all) if (m.rank < 3) { const [first] = causes(m); if (first) { const key = /combo/.test(first[0]) ? 'too few combo points' : /Hemorrhages? inside/.test(first[0]) ? 'fewer than three Hemorrhages in the six seconds' : /Garrote/.test(first[0]) ? 'Garrote running out' : /Rupture/.test(first[0]) ? 'Rupture running out' : 'the Hemorrhage debuff missing'; why[key] = (why[key] || 0) + first[1]; } }
    const [most] = Object.entries(why).sort((a, b) => b[1] - a[1]);
    return { value: all.reduce((sum, m) => sum + m.judged, 0) / all.length, why: most && most[0], bad: [...all].filter((m) => m.rank < 2).sort((a, b) => a.judged - b.judged).slice(0, 3).map((m) => m.t).sort((a, b) => a - b) };
  },
  fix: (m) => `Get more into each Death Mark's six seconds${m.why ? `. What cost the most: ${m.why}` : ''}.${m.bad.length ? ` The weakest: ${m.bad.map(clock).join(', ')}.` : ''}`,
});

// One whose target died, left or couldn't be hurt did nothing at all: heavily charged, however good
// the others were (Jack).
WDW.markDuds = (weight) => ({
  key: 'duds', name: 'Death Marks that never went off', weight, zero: 0, full: -1, show: (v) => `${v}x`,
  get(look) {
    const bad = WDW.deathMarks(look).filter((m) => ['died', 'left', 'gone'].includes(m.never));
    return bad.length ? { value: bad.length, weight: weight / 2 * Math.min(2, bad.length), bad } : null;
  },
  fix: (m) => `Eviscerate when the target is about to die or leave: a Death Mark does nothing unless it can still be hurt ${WINDOW} seconds later. ${m.bad.length === 1 ? 'The one' : 'Those'} at ${m.bad.slice(0, 3).map((b) => clock(b.t)).join(', ')} never went off.`,
});

// ---------------------------------------------------------------------------
// What pointing at one shows
// ---------------------------------------------------------------------------

const times = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const BOOSTS = ["Elune's Light", "Blackhand's Breadth", 'Bloodlust', 'Heroism', 'Blood Fury', 'Berserking', 'Eureka!', 'Rumination'];
// Consumables and big buffs working in those six seconds: [name, picture, used inside].
function boosts(look, m) {
  const found = new Map(), [[from, to]] = m.within;
  const add = (name, face, pressed) => { if (!found.has(name)) found.set(name, [name, face, pressed]); else if (pressed) found.get(name)[2] = true; };
  const itemOf = (id) => { const item = WDW.SPELLS[id]; return item && (!item[3] || item[1] === 'Dragonbreath Chili') ? item : null; };
  const named = (id) => { const item = itemOf(id); if (item) return [item[1], () => WDW.picture(item[2], item[1], 18)]; const name = look.name(id); return BOOSTS.includes(name) ? [name, () => WDW.spellPicture(name, 18)] : null; };
  for (const a of look.detail.auras) if (a.on === look.who && a.from < to && a.to > from) { const n = named(a.spell); if (n) add(...n, false); }
  for (const c of look.mine) if (c.t >= from && c.t <= to) { const n = named(c.spell); if (n) add(...n, true); }
  return [...found.values()];
}

// Its parts for the bar: what of the stored damage came from where.
const PARTS = [['Garrote', ['Garrote']], ['Rupture', ['Rupture']], ['Hemorrhage', ['Hemorrhage']], ['Melee', ['Melee']]];
const COLORS = { Garrote: '#8f1d1d', Rupture: '#d94848', Hemorrhage: '#f08a4b', Melee: '#d9d4c7', Other: '#8d7bd6' };
function partsOf(m) {
  const parts = PARTS.map(([name]) => [name, storedOf(m.worth, name, (m.sums[name] || { amount: 0 }).amount)]);
  const other = Object.entries(m.sums).filter(([name]) => !PARTS.some(([n]) => n === name)).map(([name, s]) => [name, storedOf(m.worth, name, s.amount)]).filter(([, n]) => n);
  return [...parts, ['Other', other.reduce((sum, [, n]) => sum + n, 0), other.map(([name]) => name)]].filter(([, n]) => n > m.stored * 0.005);
}

WDW.markName = (m) => (m.never === 'unseen' ? 'Not in the log' : m.landed === null ? 'Never went off' : `${whole(m.burst)} damage`);
WDW.markLine = (m) => (m.landed === null ? `Pressed at ${clock(m.t)}` : `${percent(m.share)} of about ${whole(m.most)}. Pressed at ${clock(m.t)} with ${m.points} combo points. ` + m.bleeds.map((b) => `${b.name} up ${percent(b.up)}, ${times(b.ticks, 'tick')}`).join('. ') + `. ${times(m.hemos, 'Hemorrhage')}. Slice and Dice up ${percent(m.slice)}`);
WDW.markTip = function (look, m) {
  const out = el('div', 'mark-tip'), rows = el('div', 'mark-rows'), lossy = m.landed !== null && causes(m).length > 0;
  if (!lossy) rows.classList.add('whole');
  const row = (state, name, value, lost = 0) => rows.append(el('i', state), el('span', '', name), el('span', state === 'bad' ? 'low' : '', value), el('em', '', lost >= 40 ? `\u2212${whole(lost)}` : ''));
  const good = (ok) => (ok ? 'good' : 'bad');
  if (m.landed !== null) {
    const parts = partsOf(m), all = parts.reduce((sum, [, n]) => sum + n, 0) || 1, bar = el('div', 'mark-bar'), names = el('div', 'mark-parts');
    for (const [name, n] of parts) {
      const part = el('i'), key = el('span', '', el('i'), `${name === 'Other' ? 'Strikes' : name} ${percent(n / all)}`);
      part.style.width = n / all * m.share * 100 + '%';
      part.style.background = key.firstChild.style.background = COLORS[name];
      bar.append(part);
      names.append(key);
    }
    out.append(el('div', `mark-sum q-${m.tier || 'grey'}`, el('strong', '', percent(m.share)), el('span', '', `of ${m.exact ? '' : 'about '}${whole(m.most)}, the most it could do`)), bar, names);
  }
  row(good(m.full), 'Combo points', `${m.points} of 5` + (m.lent ? `, counted as ${m.worth}` : ''), m.full ? 0 : m.burstLost.points);
  for (const b of m.bleeds) row(good(b.up >= 0.97), b.name, b.up ? `up ${percent(b.up)}, ${times(b.ticks, 'tick')}` + (b.crits ? `, ${b.crits} crit` : '') : 'not up', b.lost);
  row(good(m.hemo >= 0.97), 'Hemorrhage debuff', m.hemo ? `up ${percent(m.hemo)}` : 'not up', m.burstLost.hemo);
  row(good(m.landedHemos >= ENOUGH || m.capped), 'Hemorrhages inside', `${m.hemos} cast` + (m.landedHemos < m.hemos ? `, ${m.landedHemos} hit` : ''), m.capped ? 0 : m.burstLost.hemos);
  row('', 'Slice and Dice', m.slice ? `up ${percent(m.slice)}` : 'not up');
  row('', 'Weapon hits', `${times((m.sums.Melee || { times: 0 }).times, 'swing')}` + (m.crits[1] ? `, ${m.crits[0]} of ${m.crits[1]} crit` : ''));
  if (m.stand && m.landed !== null && m.worth) {
    const line = WDW.markCaps(look), caps = line.map(([, , cap]) => cap), s = m.scale;
    row('', 'Its cap', `${m.capped ? '' : 'about '}${whole(m.capped ? m.burst : m.cap * s)}`);
    row('', 'Attack power', whole(m.stand.power));
    if (caps.length) row('', 'Cap over the fight', `${whole(Math.min(...caps))} to ${whole(Math.max(...caps))}`);
    if (m.stand.missing.length) row('', 'Highest it could go', `about ${whole(m.stand.best * s)}`);
  }
  if (m.energy !== null) row('', 'Energy when pressed', String(m.energy));
  out.append(rows);
  const helped = boosts(look, m);
  out.append(el('div', 'mark-boosts', el('span', '', 'Consumables and buffs'), ...(helped.length ? helped.map(([name, face, pressed]) => { const pic = face(); return el('span', 'boost', ...(pic ? [pic] : []), name + (pressed ? ', used inside' : '')); }) : [el('span', 'none', 'none running')])));
  if (m.stand && m.landed !== null && m.worth) {
    const from = m.stand.from.filter(([, n]) => n * m.scale >= 10).sort((a, b) => b[1] - a[1]);
    out.append(el('div', 'mark-boosts', el('span', '', 'What raised the cap'), ...(from.length ? from.map(([name, n]) => el('span', 'boost', `${name} +${whole(n * m.scale)}`)) : [el('span', 'none', 'nothing extra')])));
    if (m.stand.missing.length) out.append(el('div', 'mark-boosts', el('span', '', 'Would raise it more'), ...m.stand.missing.map((name) => el('span', 'boost', name))));
  }
  const [worst] = m.exact ? [] : causes(m);
  const say = m.landed === null ? (m.never === 'died' ? `The target died ${m.left.toFixed(1)} seconds after the press, before it went off. All of it was lost.` : m.never === 'own' ? "You died before it went off, so it isn't judged." : m.never === 'left' ? 'The target left before it went off. All of it was lost.' : m.never === 'unseen' ? "It may well have gone off: whoever recorded this log was too far away to see it, so its damage isn't known." : "The target couldn't be hurt when it went off. All of it was lost.")
    : m.capped ? `Hit its cap for ${m.points} combo point${m.points === 1 ? '' : 's'}: ${whole(m.stored - m.burst)} more was stored than it could deal.` + (m.full ? '' : ' Five points raise the cap.')
    : worst ? `Cost the most: ${worst[0]}, about ${whole(worst[1])} damage.` + (m.judged > m.share + 0.03 ? ' Few criticals too, and half of that is forgiven.' : '')
    : m.judged > m.share + 0.02 ? 'Nothing was missing, but few of the hits were criticals. Half of that is forgiven.' : m.rank === 3 ? 'Nothing was missing.' : 'Bleeds and points were there: more strikes inside would have filled it.';
  const far = m.landed !== null && m.away > 1.5 ? ` The target was out of reach for ${m.away.toFixed(1)} of the ${WINDOW} seconds.` : '';
  out.append(el('p', 'mark-say', say + far), el('p', 'note', `Pressed at ${clock(m.t)}${m.landed === null ? '' : `, went off at ${clock(m.landed)}. ${m.exact ? '' : 'The cap is worked out from attack power, gear and buffs, mostly within 2%. '}Losses are estimates.`}${m.lent ? ' With Power Overwhelming a finisher is free but counts for one point fewer, so the most is lower.' : ''}`));
  return [out];
};
})(globalThis.WDW = globalThis.WDW || {});
