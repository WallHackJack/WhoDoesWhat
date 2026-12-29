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
// The cap at five points, by attack power: fitted to the 150 capped ones in the logs, most
// within 4%. Critical strike raises it too, but the log doesn't tell it.
const capOf = (power, lit) => 2000 + 0.95 * (power || 2050) + (lit ? 190 : 0);
// What three Hemorrhages in the window make it: nearly always the cap.
const ENOUGH = 3;
// Judged by the share of the most, with some allowance for luck.
const LEVELS = [0.7, 0.85, 0.95];

const known = new WeakMap();
// Every Death Mark: [{ t, points, energy, landed, burst, most, share, judged, rank, capped, stored,
// bleeds: [{ name, share, ticks, amount, lost }], hemos, ... }]. `rank` is null where it can't be judged.
WDW.deathMarks = function (look) {
  if (!known.has(look)) known.set(look, all(look));
  return known.get(look);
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
      cap: capOf(kept.power, look.isUp(["Elune's Light"], 'self', 'anyone', c.t)) };
  });
  // A rogue whose own capped ones came out lower or higher has a cap of their own.
  const seen = marks.filter((m) => m.points && m.landed !== null && m.stored > m.burst * 1.02 + 30).map((m) => m.burst / (m.cap * CAPS[m.worth])).sort((a, b) => b - a);
  const own = !seen.length ? 1 : seen.length > 1 && seen[1] > seen[0] * 0.95 ? Math.min(1.1, (seen[0] + seen[1]) / 2) : Math.max(0.94, Math.min(1.1, seen[0]));
  const share = (names, on, by, within) => length(cross(look.up(names, on, by), within)) / (length(within) || 1);
  return marks.map((m) => {
    // Where a finisher can't count for five, the most is what it can.
    const top = m.lent ? 4 : 5, most = Math.max(m.burst, m.cap * own * CAPS[top]), limit = most * CAPS[m.worth] / CAPS[top];
    const capped = m.landed !== null && m.stored > m.burst * 1.02 + 30 && m.burst > limit * 0.93, got = m.burst / most;
    const hemo = share(['Hemorrhage'], m.on || 'boss', 'me', m.within), span = length(m.within) || 1;
    const bleeds = BLEEDS.map((name) => {
      const up = share([name], m.on || 'boss', 'me', m.within), s = m.sums[name] || { times: 0, amount: 0, crits: 0 }, missed = (1 - up) * span / WDW.BLEED_TICKS[name];
      return { name, up, ticks: s.times, crits: s.crits, amount: s.amount, lost: missed > 0.15 ? storedOf(m.worth, name, missed * (mean(name) || (s.times ? s.amount / s.times : 0))) : 0 };
    });
    const hemos = look.casts(['Hemorrhage']).filter((c) => c.t > m.t && c.t <= m.within[0][1]).length, landedHemos = (m.sums.Hemorrhage || { times: 0 }).times;
    const at5 = m.worth ? m.stored / m.worth * top : 0, room = Math.max(0, most - m.burst);
    // About what each lack took off, in damage of the mark. Nothing can cost more than there was room for.
    const less = (n) => (m.landed === null || m.away > 1.5 || (capped && m.worth === top) ? 0 : Math.min(room, n));
    for (const b of bleeds) b.lost = less(b.lost);
    // Half of what bad luck with criticals took is given back.
    const judged = Math.min(1, got + Math.max(0, Math.min(m.usual, limit) / most - got) / 2);
    const excused = m.landed === null || !m.points || m.away > 1.5;
    return { ...m, most, capped, bleeds, hemos, landedHemos, hemo, slice: share(['Slice and Dice'], 'self', 'me', m.within), share: got, judged,
      full: m.worth >= top, exact: capped && m.worth === top, burstLost: { points: less(Math.min(at5, most) - m.burst), hemos: less(Math.max(0, ENOUGH - landedHemos) * storedOf(m.worth, 'Hemorrhage', mean('Hemorrhage'))),
        hemo: hemo < 0.97 ? less((1 - hemo) * bleeds.reduce((sum, b) => sum + storedOf(m.worth, b.name, b.amount), 0) * 0.4) : 0 },
      rank: excused ? null : LEVELS.filter((from) => judged >= from).length,
      crits: Object.entries(m.sums).filter(([name]) => DIRECT.test(name)).reduce(([n, of], [, s]) => [n + s.crits, of + s.times], [0, 0]) };
  });
}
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

// ---------------------------------------------------------------------------
// What pointing at one shows
// ---------------------------------------------------------------------------

const times = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const WORDS = ['Poor', 'Fine', 'Good', 'Perfect'], LETTERS = ['F', 'C', 'A', 'S'];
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

WDW.markName = (m) => (m.landed === null ? 'Never went off' : `${m.rank === null ? 'Not judged' : WORDS[m.rank]}: ${whole(m.burst)} damage`);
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
    const letter = m.rank === null ? 'B' : LETTERS[m.rank];
    out.append(el('div', `mark-sum q-${letter}`, el('strong', '', percent(m.share)), el('span', '', `of ${m.exact ? '' : 'about '}${whole(m.most)}, the most it could do`)), bar, names);
  }
  row(good(m.full), 'Combo points', `${m.points} of 5` + (m.lent ? `, counted as ${m.worth}` : ''), m.full ? 0 : m.burstLost.points);
  for (const b of m.bleeds) row(good(b.up >= 0.97), b.name, b.up ? `up ${percent(b.up)}, ${times(b.ticks, 'tick')}` + (b.crits ? `, ${b.crits} crit` : '') : 'not up', b.lost);
  row(good(m.hemo >= 0.97), 'Hemorrhage debuff', m.hemo ? `up ${percent(m.hemo)}` : 'not up', m.burstLost.hemo);
  row(good(m.landedHemos >= ENOUGH || m.capped), 'Hemorrhages inside', `${m.hemos} cast` + (m.landedHemos < m.hemos ? `, ${m.landedHemos} hit` : ''), m.capped ? 0 : m.burstLost.hemos);
  row('', 'Slice and Dice', m.slice ? `up ${percent(m.slice)}` : 'not up');
  row('', 'Weapon hits', `${times((m.sums.Melee || { times: 0 }).times, 'swing')}` + (m.crits[1] ? `, ${m.crits[0]} of ${m.crits[1]} crit` : ''));
  if (m.energy !== null) row('', 'Energy when pressed', String(m.energy));
  out.append(rows);
  const helped = boosts(look, m);
  out.append(el('div', 'mark-boosts', el('span', '', 'Consumables and buffs'), ...(helped.length ? helped.map(([name, face, pressed]) => { const pic = face(); return el('span', 'boost', ...(pic ? [pic] : []), name + (pressed ? ', used inside' : '')); }) : [el('span', 'none', 'none running')])));
  const [worst] = m.exact ? [] : causes(m);
  const say = m.landed === null ? 'The target died or the fight ended before it went off.'
    : m.away > 1.5 ? `The target couldn't be hit for ${m.away.toFixed(1)} of the ${WINDOW} seconds, so it isn't judged.`
    : m.capped ? `Hit its cap for ${m.points} combo point${m.points === 1 ? '' : 's'}: ${whole(m.stored - m.burst)} more was stored than it could deal.` + (m.full ? '' : ' Five points raise the cap.')
    : worst ? `Cost the most: ${worst[0]}, about ${whole(worst[1])} damage.` + (m.judged > m.share + 0.03 ? ' Few criticals too, and half of that is forgiven.' : '')
    : m.judged > m.share + 0.02 ? 'Nothing was missing, but few of the hits were criticals. Half of that is forgiven.' : m.rank === 3 ? 'Nothing was missing.' : 'Bleeds and points were there: more strikes inside would have filled it.';
  out.append(el('p', 'mark-say', say), el('p', 'note', `Pressed at ${clock(m.t)}${m.landed === null ? '' : `, went off at ${clock(m.landed)}. ${m.exact ? '' : 'The most is worked out from attack power. '}Losses are estimates.`}${m.lent ? ' With Power Overwhelming a finisher is free but counts for one point fewer, so the most is lower.' : ''}`));
  return [out];
};
})(globalThis.WDW = globalThis.WDW || {});
