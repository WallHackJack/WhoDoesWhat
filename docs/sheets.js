// What matters for each spec: the bars the Tempo tab draws and the marks a pull is graded
// on. Another spec is another entry in SHEETS; the page needs nothing else. The two here are
// the first ones, with the marks every spec shares; specs.js has all the others.
//
// Bars: { name, on: 'boss' | 'self', spells }           something kept up
//             `maybe` hides it in a fight where nobody had it
//             `holds` puts a debuff's bars and the hits that make it in one row, `tuck` draws a proc in the row of the press it is for, if there is one
//             `optional` hides it in a fight where this raider never pressed it
//       { name, spells, cooldown, resets, lasts }       something pressed; `lasts` names its buff
// Marks: { key, name, weight, zero, full, show, get(look, within, kit), fix(mark) }
// Strikes: the hits worth a look one by one, { spell, name, all(look) } giving
//       [{ t, burst, crit, rank, has }], rank being 0 to 3, or null where any time is as good.
//       `zero` earns nothing and `full` everything. The numbers start from SixtySim's
//       (sixtysim.com) three-minute fights and what its top players press a minute, then
//       leave room for bosses that move. They are a first try, not a verdict.
(function (WDW) {
'use strict';

const { spans: { cross, length, inside, settled } } = WDW;
const percent = (n) => Math.round(n * 100) + '%';
const minute = (n) => n.toFixed(1) + ' a minute';
const clock = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
Object.assign(WDW, { percent, clock });

// `grace` is how long it may take to get it going.
const kept = (key, name, spell, weight, zero, full, grace = 4, by = 'me', on = 'boss') => ({
  key, name, weight, zero, full, show: percent,
  get(look, all) {
    const within = settled(all, grace);
    const spells = [].concat(spell);
    return { value: look.share(spells, on, by, within), counted: look.counted(spells, on, by, within), hole: look.hole(look.up(spells, on, by), within) };
  },
  fix: (m) => `${name} was missing ${percent(1 - m.value)} of the time.` + (m.hole ? ` Longest gap: ${clock(m.hole[0])} to ${clock(m.hole[1])}.` : ''),
});
// `unless` names a buff that makes pressing it pointless, `only(look, kit)` says who it is for.
// A finisher that was dodged: its points are still there, so it wasn't one.
WDW.wasted = (look, c) => !!c.failed && WDW.FINISHER.test(look.name(c.spell));
// `rebuild`: seconds more than the swap itself (WDW.SWITCH) it takes after a change of main target, as points stay behind.
const rate = (key, name, spell, weight, zero, full, fix, { grace = 2, unless, only, rebuild = 0 } = {}) => ({
  key, name, weight, zero, full, show: minute, fix: (m) => `${fix} You got ${m.value.toFixed(1)} a minute, and ${full} is full marks.${m.swaps ? ' The time to build new points after each change of target is not counted.' : ''}`,
  get(look, all, kit) {
    if (only && !only(look, kit)) return null;
    const time = look.paced(all), within = unless ? WDW.spans.without(time, look.up([unless], 'self', 'anyone')) : time;
    if (length(within) < 20) return null;
    const asked = length(settled(within, grace)), swaps = rebuild ? cross(within, WDW.spans.union([...look.switches.map(([, to]) => [to, to + rebuild]), ...look.swaps.map(([from, to]) => [from, to + rebuild])])) : [];
    const value = look.casts([].concat(spell)).filter((c) => inside(within, c.t) && !WDW.wasted(look, c)).length / Math.max(Math.min(20, asked), asked - length(swaps)) * 60;
    return swaps.length ? { value, swaps: swaps.length } : value;
  },
});
const capped = (weight) => ({
  key: 'capped', name: 'Energy wasted', weight, zero: 0.15, full: 0.02, show: percent,
  get: (look, within) => ({ value: length(cross(look.capped, within)) / length(within), hole: cross(look.capped, within).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0] }),
  fix: (m) => `You sat on full energy about ${percent(m.value)} of the time.` + (m.hole ? ` The longest was ${Math.round(m.hole[1] - m.hole[0])} seconds, at ${clock(m.hole[0])}.` : ''),
});
// Big buttons and potions, used out of how often they were ready.
const big = (weight, list) => ({
  key: 'big', name: 'Potions and big cooldowns', weight, zero: 0.25, full: 1, show: percent,
  get(look, within, kit) {
    let used = 0, possible = 0;
    const missed = [];
    for (const { name, spells, cooldown, resets, shared, ifSeen } of [...list, ...WDW.trinketsOn(look, list)]) {
      if (ifSeen && !(kit && spells.some((s) => kit.has(s)))) continue;
      const u = look.uses(spells, cooldown, resets, shared);
      used += u.used;
      possible += u.possible;
      if (u.possible > u.used) missed.push(`${name} (${u.used} of ${u.possible})`);
    }
    return possible ? { value: used / possible, missed } : null;
  },
  fix: (m) => `There was room for more: ${m.missed.join(', ')}.`,
});

// Potions share one cooldown, whichever is drunk.
const POTIONS = [...new Set(Object.values(WDW.SPELLS).filter(([, name, , kind]) => (!kind || kind === 'b') && /Potion/.test(name)).map(([, name]) => name))];
// The log's own names for them, by spell: "Restore Mana" is a Major Mana Potion.
WDW.potionSpells = Object.keys(WDW.SPELLS).filter((id) => POTIONS.includes(WDW.SPELLS[id][1])).map(Number);
WDW.runeSpells = Object.keys(WDW.SPELLS).filter((id) => /Rune$/.test(WDW.SPELLS[id][1]) && !WDW.SPELLS[id][3]).map(Number);
// Healthstones and runes lock each other out for two minutes, apart from potions.
WDW.LOCKOUT = 120;
WDW.stoneSpells = Object.keys(WDW.SPELLS).filter((id) => /Healthstone$/.test(WDW.SPELLS[id][1])).map(Number);

const ELUNE = { name: "Elune's Light", spells: ["Elune's Light"], cooldown: 180, lasts: ["Elune's Light"], ifSeen: true };
const TEA = { name: 'Thistle Tea', spells: ['Restore Energy'], cooldown: 300, always: true };
const FRENZY = { name: 'Combat potion', spells: ['Major Frenzy Potion', 'Superior Frenzy Potion', 'Mighty Rage', 'Great Rage', 'Restore Mana'], cooldown: 120, lasts: ['Major Frenzy Potion', 'Superior Frenzy Potion', 'Mighty Rage', 'Great Rage'], potion: true, shared: WDW.potionSpells };
const BREADTH = { name: "Blackhand's Breadth", spells: ["Blackhand's Breadth"], cooldown: 300, ifSeen: true, marksBoss: true };

// How far the first presses follow the guide's opener: the longest run of its steps in
// order, taking the earliest presses that make it. A potion counts wherever it falls.
function followed(look, steps) {
  const pressed = look.mine.filter((c) => c.t > -25 && c.t < 25).map((c) => look.name(c.spell));
  const fits = (i, j) => !steps[i].any && steps[i].spells.includes(pressed[j]);
  const table = Array.from({ length: steps.length + 1 }, () => new Array(pressed.length + 1).fill(0));
  for (let i = steps.length - 1; i >= 0; i--) for (let j = pressed.length - 1; j >= 0; j--) table[i][j] = fits(i, j) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  // Which presses those were: [step, press].
  const hit = [];
  steps.forEach((step, i) => { const j = step.any ? pressed.findIndex((spell) => step.spells.includes(spell)) : -1; if (j >= 0) hit.push([i, j]); });
  for (let i = 0, j = 0; i < steps.length && j < pressed.length;) {
    if (fits(i, j)) { hit.push([i, j]); i++; j++; }
    else if (table[i][j + 1] > table[i + 1][j]) j++; else i++;
  }
  return { share: hit.length / steps.length, hit };
}
WDW.followed = followed;
const opener = (weight, steps) => ({
  key: 'opener', name: 'Opener', weight, zero: 0.3, full: 1, show: percent,
  get: (look) => { const f = followed(look, steps); return { value: f.share, skipped: steps.filter((s, i) => !f.hit.some(([a]) => a === i)).map((s) => s.name) }; },
  fix: (m) => `Late, missing or out of order in the first 25 seconds: ${m.skipped.join(', ')}.`,
});

// ---------------------------------------------------------------------------
// The last seconds of a boss
// ---------------------------------------------------------------------------

// About as long as it takes to build five points again, from our logs: with less than that
// left there is no better finisher to come, so any points are the right ones to spend.
const LAST = 10;
// Seconds until what a press was aimed at died, or Infinity. A press on themselves goes by the
// end of the fight, where that was a kill.
WDW.left = function (look, c) {
  const boss = look.bosses.find((b) => b.guid === c.on), end = boss && boss.died !== undefined ? boss.died : look.detail.kill ? look.detail.seconds : Infinity;
  return end < c.t - 1 ? Infinity : Math.max(0, end - c.t);
};
WDW.isLast = (look, c) => c.points > 0 && WDW.left(look, c) <= LAST;
// Letting these fall off then costs nothing; what was still up counts as before.
const upToTheEnd = (mark, spell, on) => ({ ...mark, get(look, within, kit) {
  const { seconds, kill } = look.detail;
  return mark.get(look, kill ? cross(within, WDW.spans.union([[0, seconds - LAST], ...look.up([spell], on, 'me')])) : within, kit);
} });
// The first seconds after the raid went over to another boss aren't asked about: what was up stayed behind.
const swapped = (mark) => ({ ...mark, get: (look, within, kit) => mark.get(look, WDW.spans.without(within, look.swaps), kit) });
// Finishers that take a while to pay, by how long they last with 1 to 5 points.
const SLOW = { 'Slice and Dice': [13, 17, 22, 26, 30], Rupture: [14, 16, 18, 20, 22], Rip: [12, 12, 12, 12, 12] };
// Those pressed with the boss nearly dead, which died with most of it unused:
// [{ name, t, left }]. Its health, 8% or less, is how the raider could tell.
WDW.tooLate = function (look) {
  const out = [];
  if (!look.detail.kill) return out;
  const health = (b, t) => (b.hp.filter(([at]) => at <= t).at(-1) || [0, 1])[1];
  for (const c of look.casts(Object.keys(SLOW))) {
    const name = look.name(c.spell), left = WDW.left(look, c), target = look.bosses.find((b) => b.guid === c.on);
    if (c.t < 0 || c.failed || !c.points || left > 8 || left >= SLOW[name][Math.min(5, c.points) - 1] * 0.5) continue;
    const alive = target ? [target] : look.bosses.filter((b) => b.hp.length && !(b.died < c.t));
    if (!alive.length || Math.min(...alive.map((b) => health(b, c.t))) > 0.08) continue;
    // It had run out and there was still a little time to use it.
    if (name === 'Slice and Dice' && left > 4 && !look.isUp([name], 'self', 'me', c.t - 0.3)) continue;
    out.push({ name, t: c.t, left });
  }
  return out;
};
// Energy a tea had no room for. Only for those who drank one.
const tea = (weight) => ({
  key: 'tea', name: 'Thistle Tea wasted', weight, zero: 60, full: 20, show: (v) => `${Math.round(v)} energy`,
  get(look) {
    const all = look.casts(TEA.spells).filter((c) => c.t >= 0).map((c) => ({ t: c.t, ...WDW.overfilled(look, c) })).filter((d) => d.given);
    return all.length ? { value: all.reduce((sum, d) => sum + d.over, 0) / all.length, drunk: all } : null;
  },
  fix: (m) => { const worst = [...m.drunk].sort((a, b) => b.over - a.over)[0]; return `Drink Thistle Tea with 20 energy or less. At ${clock(worst.t)}, ${worst.over} of its ${worst.given} went over the cap.`; },
});
// A mana potion drunk too near full. Only there when it happened, and as heavy as what was lost.
WDW.spiltMana = (weight) => ({
  key: 'spilt', name: 'Mana potion wasted', weight, zero: 0, full: -1, show: (v) => `${v.toLocaleString('en-US')} mana`,
  get(look) {
    const bad = look.casts(WDW.potionSpells).filter((c) => c.t >= 0).map((c) => ({ t: c.t, ...WDW.overMana(look, c) })).filter((d) => d.bad);
    return bad.length ? { value: bad.reduce((sum, d) => sum + d.over, 0), weight: weight * Math.min(1, bad.reduce((sum, d) => sum + d.lost, 0)), bad } : null;
  },
  fix: (m) => { const worst = [...m.bad].sort((a, b) => b.lost - a.lost)[0]; return `Drink mana potions once there is room for all of it. At ${clock(worst.t)}, ${worst.over.toLocaleString('en-US')} of its ${worst.given.toLocaleString('en-US')} mana went over full.`; },
});
// A finisher put over a stronger one of their own, which is gone at once: a full one ruined
// costs half the weight, one that was nearly over or nearly as strong little. The mark is only as
// heavy as what was lost, so it can never lift a grade.
const RUINED = 0.6;
const weaker = (weight, spells) => ({
  key: 'weaker', name: 'Weaker over a stronger one', weight, zero: 0, full: -1, show: (v) => `${Math.max(0, v)}x`,
  get(look) {
    const bad = look.casts(spells).filter((c) => c.t >= 0 && !c.failed && c.cut && c.cut.left > WDW.CUT && c.cut.lost > 0).map((c) => ({ t: c.t, name: look.name(c.spell), points: c.points, ...c.cut }));
    return bad.length ? { value: bad.length, weight: weight / 2 * Math.min(2, bad.reduce((sum, b) => sum + Math.min(1, b.lost / RUINED), 0)), bad } : null;
  },
  fix: (m) => { const [b, ...rest] = [...m.bad].sort((x, y) => y.lost - x.lost); return `Never put a weaker ${b.name} over a stronger one. At ${clock(b.t)}, ${b.points} point${b.points === 1 ? '' : 's'} replaced ${b.was} with ${Math.round(b.left)} seconds left.${rest.length ? ` Again at ${rest.sort((x, y) => x.t - y.t).slice(0, 3).map((x) => clock(x.t)).join(', ')}.` : ''}`; },
});
// A bleed put up again before it ran out, unless a weaker one over a stronger already costs more. How
// early makes no difference: a good while early wastes a press, the last moments a tick (Jack).
const clipped = (weight) => ({
  key: 'clipped', name: 'Bleeds cut short', weight, zero: 0, full: -1, show: (v) => `${Math.max(0, v)}x`,
  get(look, within) {
    const bad = look.casts(Object.keys(WDW.CLIPS)).filter((c) => c.t >= 0 && !c.failed && inside(within, c.t) && c.cut && !(c.cut.left > WDW.CUT && c.cut.lost > 0)).map((c) => ({ t: c.t, name: look.name(c.spell), ...c.cut }));
    return bad.length ? { value: bad.length, weight: Math.min(weight, bad.reduce((sum, b) => sum + b.clip, 0)), bad } : null;
  },
  fix: (m) => { const [b] = [...m.bad].sort((x, y) => y.clip - x.clip || x.left - y.left), names = [...new Set(m.bad.map((x) => x.name))].map((n) => { const k = m.bad.filter((x) => x.name === n).length; return `${k} ${n}${k === 1 ? '' : 's'}`; }); return `Let a bleed run out before you put it up again, or the tick it was on is lost. ${m.bad.length > 1 ? `${names.join(names.length > 2 ? ', ' : ' and ')} went up early, like the` : 'You cut off the'} ${b.name} at ${clock(b.t)}, with ${b.left.toFixed(1)} seconds left.`; },
});
// Never use Claw (Jack). It costs little: in our logs a Claw did 90 to 100% of the damage a Shred does
// for the same energy. Half a point for each, whatever else was done.
const claws = (weight) => ({
  key: 'claws', name: 'Claws', weight, zero: 0, full: -1, show: (v) => `${Math.max(0, v)}x`,
  get(look, within) {
    const bad = look.casts(['Claw']).filter((c) => c.t >= 0 && inside(within, c.t));
    return bad.length ? { value: bad.length, weight: Math.min(weight, bad.length / 2), bad } : null;
  },
  fix: (m) => `Never use Claw: get behind the target and Shred. ${m.bad.length === 1 ? 'There was one' : `There were ${m.bad.length}`}, at ${m.bad.slice(0, 4).map((c) => clock(c.t)).join(', ')}${m.bad.length > 4 ? ' and on' : ''}.`,
});
// Every druid has one, whatever else they do, and somebody could always use it (Jack). Only the
// first is asked for once mana has had time to run down.
const INNERVATE = { name: 'Innervate', spells: ['Innervate'], cooldown: 360, always: true };
// Doing damage, it is only asked of a druid (`needed`) where one of the raid's healers ran low
// with half a minute or more left: most top parses give none, and lose nothing by it.
const ranLow = (look) => Object.entries(look.detail.mana || {}).some(([who, m]) => who !== look.who && /Restoration|Holy|Discipline/.test((look.detail.spec || {})[who] || '')
  && m.at.some(([t, now]) => t < look.detail.seconds - 30 && now / m.cap < 0.4));
const innervate = (weight, needed) => ({
  key: 'innervate', name: 'Innervate', weight, zero: 0, full: 1, show: percent,
  get(look) {
    if (needed && !look.casts(INNERVATE.spells).length && !ranLow(look)) return null;
    const u = look.uses(INNERVATE.spells, INNERVATE.cooldown), time = length(look.alive), due = Math.min(u.possible, Math.max(1, Math.ceil((time - 90) / INNERVATE.cooldown)));
    return u.possible ? { value: Math.min(1, u.used / due), used: u.used, due } : null;
  },
  fix: (m) => (m.used ? `There was time for ${m.due} Innervates, and you gave ${m.used}.` : 'Innervate somebody. It was ready and nobody got it: a healer is best, from when their mana is under half.'),
});
// One button of its own, by how often it was pressed out of how often it could have been (Jack).
// Every raider with it is asked, so `ifSeen` ones count from the first time they are seen to press it.
const pressed = (weight, bar, full = 1) => ({
  key: 'pressed-' + bar.name, name: bar.name, weight, zero: 0, full, show: percent,
  get(look, within, kit) {
    if (bar.ifSeen && !(kit && bar.spells.some((s) => kit.has(s)))) return null;
    const u = look.uses(bar.spells, bar.cooldown);
    return u.possible ? { value: Math.min(1, u.used / u.possible), used: u.used, possible: u.possible } : null;
  },
  fix: (m) => `${m.used ? `You used ${bar.name} ${m.used === 1 ? 'once' : `${m.used} times`}` : `You never used ${bar.name}`}, and there was time for ${m.possible}.`,
});
// Every druid learns it, and it works in every form. It is for taking less damage, so half as
// often as it was ready is full marks.
const BARKSKIN = { name: 'Barkskin', spells: ['Barkskin'], cooldown: 60, lasts: ['Barkskin'], always: true };
const bark = (weight) => pressed(weight, BARKSKIN, 0.5);
// What each Clearcasting went to: { from, to, c, good }, `good` null where it can't be told or
// where it went to a bear's press. Best on what costs or gives the most (Jack).
const FREED = ['Shred', 'Ferocious Bite', 'Hurricane'];
WDW.freed = (look) => look.auras(['Clearcasting'], 'self', 'anyone').filter((a) => a.to > 0).map((a) => {
  const c = look.mine.findLast((x) => Math.abs(x.t - a.to) < 0.35), bear = c && (look.isUp(['Dire Bear Form', 'Bear Form'], 'self', 'anyone', c.t - 0.05) || ['Maul', 'Swipe', 'Lacerate', 'Primal Bite', 'Demoralizing Roar'].includes(look.name(c.spell)));
  return { from: Math.max(0, a.from), to: Math.min(look.detail.seconds, a.to), c, good: c ? (bear ? null : FREED.includes(look.name(c.spell))) : a.to - a.from > 14 ? false : null };
});
const freed = (weight) => ({
  key: 'freed', name: 'Clearcasting well spent', weight, zero: 0, full: 1, show: percent,
  get(look) { const all = WDW.freed(look).filter((f) => f.good !== null); return all.length ? { value: all.filter((f) => f.good).length / all.length, bad: all.filter((f) => !f.good).map((f) => [f.to, f.c ? look.name(f.c.spell) : 'nothing']) } : null; },
  fix: (m) => `Spend Clearcasting on Shred, Ferocious Bite or Hurricane. It went to ${m.bad.slice(0, 3).map(([t, name]) => `${name} at ${clock(t)}`).join(', ')}${m.bad.length > 3 ? ` and ${m.bad.length - 3} more` : ''}.`,
});
const lastPoints = (weight, spell) => ({
  key: 'last', name: 'Points spent as the boss dies', weight, zero: 0, full: 1, show: percent,
  get(look) {
    const late = WDW.tooLate(look), good = look.casts([spell]).filter((c) => c.t >= 0 && !c.failed && WDW.isLast(look, c)).length;
    return late.length + good ? { value: good / (late.length + good), late } : null;
  },
  fix: (m) => `With the boss nearly dead, ${spell} at any combo points. ${m.late.slice(0, 2).map((l) => `${l.name} at ${clock(l.t)} had only ${Math.max(1, Math.round(l.left))} second${Math.round(l.left) > 1 ? 's' : ''} left to pay off`).join(', and ')}.`,
});

// ---------------------------------------------------------------------------
// Subtlety rogue
// ---------------------------------------------------------------------------

const SUB_OPENER = [
  { name: 'Major Frenzy Potion', any: true, spells: ['Major Frenzy Potion', 'Superior Frenzy Potion', 'Mighty Rage'] },
  { name: 'Ghostly Strike', spells: ['Ghostly Strike'] }, { name: 'Garrote', spells: ['Garrote'] },
  { name: 'Shank', spells: ['Shank'] }, { name: 'Rupture', spells: ['Rupture'] },
  { name: 'Hemorrhage', spells: ['Hemorrhage'] }, { name: 'Premeditation', spells: ['Premeditation'] },
  { name: 'Death Mark', spells: ['Death Mark'] }];
const subtlety = {
  key: 'subtlety', className: 'Rogue', specs: ['Subtlety'], title: 'Subtlety Rogue', role: 'damage', melee: true,
  strikes: { spell: 'Death Mark', name: 'Death Mark hits', all: (look) => WDW.deathMarks(look), caps: (look) => WDW.markCaps(look), tip: (look, m) => ({ name: WDW.markName(m), line: WDW.markLine(m), draw: () => WDW.markTip(look, m) }) },
  opener: SUB_OPENER,
  // From the first press of it to the first Death Mark going off: { from, to, amount }.
  opened(look) {
    const parts = [...SUB_OPENER, ELUNE, BREADTH].flatMap((s) => s.spells), first = look.casts(parts).find((c) => c.t >= 0), mark = WDW.deathMarks(look).find((m) => m.landed !== null);
    return first && mark && mark.landed - first.t < 40 ? { from: first.t, to: mark.landed, amount: mark.burst, spell: 'Death Mark', until: "the first Death Mark's damage" } : null;
  },
  bars: [
    { name: 'Garrote', on: 'boss', spells: ['Garrote'], says: 'Orange is a critical tick' },
    { name: 'Rupture', on: 'boss', spells: ['Rupture'], says: 'Orange is a critical tick' },
    { name: 'Hemorrhage', on: 'boss', spells: ['Hemorrhage'], presses: true, says: 'Your bleeds do 40% more while it is up. Every line is one Hemorrhage, orange if it was critical' },
    { name: 'Slice and Dice', on: 'self', spells: ['Slice and Dice'], says: 'Not graded: guides disagree on it for Death Mark builds' },
    { name: 'Death Mark', spells: ['Death Mark'], cooldown: 10, window: 6 },
    { name: 'Shank', spells: ['Shank'], cooldown: 10, resets: ['Preparation'] },
    { name: 'Ghostly Strike', spells: ['Ghostly Strike'], cooldown: 20, resets: ['Preparation'] },
    { name: 'Premeditation', spells: ['Premeditation'], cooldown: 120, resets: ['Preparation'], core: true },
    { name: 'Vanish', spells: ['Vanish'], cooldown: 210, resets: ['Preparation'], core: true },
    { name: 'Preparation', spells: ['Preparation'], cooldown: 600, core: true },
    ELUNE, BREADTH, FRENZY, TEA,
  ],
  marks: [
    // Four more seconds after a swap: with them the same test rogue gets the pace on the Battalion, in two and in three minutes, that it has on one boss.
    rate('marks', 'Death Marks', 'Death Mark', 20, 2.5, 5.4, 'Press Death Mark more often.', { grace: 8, rebuild: 4 }),
    WDW.markDamage(24, 0.65, 0.95), WDW.markDuds(25),
    swapped(kept('garrote', 'Garrote', 'Garrote', 13, 0.6, 0.97)),
    swapped(upToTheEnd(kept('rupture', 'Rupture', 'Rupture', 12, 0.55, 0.9, 8), 'Rupture', 'boss')),
    swapped(kept('hemorrhage', 'Hemorrhage', 'Hemorrhage', 10, 0.6, 0.95)),
    // With energy free it isn't asked for (Jack): a Hemorrhage hits for about 470 more there, and Death
    // Mark's ten seconds leave time enough to build its points without the extra one.
    rate('shank', 'Shanks', 'Shank', 10, 3, 5.3, 'Press Shank as soon as it is ready.', { unless: 'Power Overwhelming' }),
    capped(8),
    big(10, [ELUNE, FRENZY, TEA, { name: 'Premeditation', spells: ['Premeditation'], cooldown: 120, resets: ['Preparation'] }]),
    lastPoints(5, 'Eviscerate'), tea(3), weaker(25, ['Rupture', 'Slice and Dice']), clipped(8),
    opener(5, SUB_OPENER),
  ],
};

// ---------------------------------------------------------------------------
// Feral cat
// ---------------------------------------------------------------------------

// Whether nothing was bleeding on what a press hit, whoever's bleed it might have been. Totems can't.
WDW.unbled = (detail, c) => !!c.on && !WDW.unbleedable(detail, c.on) && !detail.auras.some((a) => a.on === c.on && a.from <= c.t + 0.05 && a.to >= c.t - 0.05 && WDW.BLEEDS.includes(detail.spells[a.spell]));

// Every Ferocious Bite: [{ t, points, energy, rip, burst, crit, safe, good }]. The
// rule is five points and three seconds of Rip left, which is graded, and 70 energy (40 on
// Clearcasting), which hardly anybody waits for and so is only shown. As the boss dies any is good.
WDW.bites = function (look) {
  const bursts = look.detail.hits.filter((h) => h.who === look.who && h.spell === 'Ferocious Bite');
  return look.casts(['Ferocious Bite']).filter((c) => c.t >= 0 && !c.failed).map((c) => {
    const { t, points, energy, cost, on } = c, last = WDW.isLast(look, c), stone = !!on && WDW.unbleedable(look.detail, on);
    const rip = Math.max(0, ...look.auras(['Rip'], on || 'boss', 'me').filter((a) => a.from <= t && a.to >= t).map((a) => a.to - t));
    const clear = look.isUp(['Clearcasting'], 'self', 'anyone', t - 0.1), hit = bursts.find((h) => Math.abs(h.t - t) < 0.6);
    return { t, points, energy, rip, clear, stone, dry: !last && WDW.unbled(look.detail, c), burst: hit ? hit.amount : 0, crit: !!hit && hit.crit, last, safe: last || (points >= 5 && (stone || rip >= 3)), good: last || (points >= 5 && (stone || rip >= 3) && (energy === null || energy >= (clear ? 40 : cost ? 70 : 0))) };
  });
};
// Both take 505 armor, and only one of them counts: in our logs swings on Sonya hit exactly
// as hard with both on as with either, five Sunders under them each time.
WDW.LESS_ARMOR = { name: 'Faerie Fire / CoR', spells: ['Faerie Fire', 'Curse of Recklessness'], each: true, afar: true, says: 'Faerie Fire or Curse of Recklessness. They take the same armor and do not add up, so either one counts' };
// Damage a second over these stretches, adds and all.
WDW.rateOver = rateOver;
function rateOver(look, spans) {
  const dps = look.detail.dps[look.who] || [];
  let sum = 0;
  for (const [a, b] of spans) for (let s = Math.floor(a); s < b; s++) sum += (dps[s] || 0) * (Math.min(b, s + 1) - Math.max(a, s));
  return length(spans) ? sum / length(spans) : 0;
}
// Every time a cat left the form for Hurricane: { from, to, rate, usual, worth }. It runs from the
// last press as a cat to the form being back, dips and all, and `rate` is the damage a second
// over that and the few seconds of getting going again. `usual` is the same over the rest of their
// time on the boss. Where it did at least as well it was the right thing to do (Jack).
// A Claw does about 0.72 of a Shred's damage, for three quarters of its energy.
const CLAW = 0.75;
const clawed = (weight) => {
  const mark = rate('shred', 'Shreds', ['Shred', 'Claw'], weight, 6, 15, ''), few = rate('shred', '', 'Claw', weight, 6, 15, '');
  return { ...mark,
    get(look, within, kit) {
      const all = mark.get(look, within, kit), some = few.get(look, within, kit), count = (name) => look.casts([name]).filter((c) => inside(within, c.t)).length;
      return all === null ? null : { value: all - some * (1 - CLAW), shreds: count('Shred'), claws: count('Claw') };
    },
    fix: (m) => `Shred more. You got ${m.value.toFixed(1)} a minute, and ${mark.full} is full marks.${m.claws ? ` That is ${m.shreds} Shred${m.shreds === 1 ? '' : 's'} and ${m.claws} Claw${m.claws === 1 ? '' : 's'}, a Claw being worth three quarters of a Shred.` : ''}` };
};
const CAT_PRESSES = ['Shred', 'Rake', 'Rip', 'Shifting Power', 'Ferocious Bite', 'Claw', 'Ravage'], BACK = 4, DIP = 6;
WDW.hops = function (look) {
  if (look.hopped) return look.hopped;
  const { seconds } = look.detail, forms = look.up(['Dire Cat Form', 'Cat Form'], 'self', 'anyone'), cats = look.casts(CAT_PRESSES), out = [];
  for (const c of look.casts(['Hurricane']).filter((c) => c.t >= 0)) {
    if (out.length && c.t < out.at(-1).to) continue;
    const last = cats.findLast((x) => x.t < c.t), held = look.auras(['Hurricane'], 'self', 'me').find((a) => Math.abs(a.from - c.t) < 0.5);
    const from = Math.max(0, c.t - DIP, last ? last.t + 1 : 0), back = forms.find(([a, b]) => a > c.t && b - a > 2), died = look.dead.find(([a]) => a > c.t);
    const to = Math.min(seconds, back ? back[0] : Infinity, died ? died[0] : Infinity, held ? held.to + 30 : c.t + 40);
    out.push({ from, to: Math.max(to, c.t) });
  }
  const wide = (h) => [h.from, Math.min(seconds, h.to + BACK)], usual = rateOver(look, WDW.spans.without(look.spans, WDW.spans.union(out.map(wide))));
  return look.hopped = out.map((h) => { const rate = rateOver(look, [wide(h)]); return { ...h, rate, usual, worth: usual > 0 && rate >= usual }; });
};
// The same for those who need no other form for it: { from, to, rate, usual, worth } for every
// stretch of nothing but area spells, from the first press to the next of anything else, with up
// to three idle seconds on either side. It has to hit two enemies or more.
const AREA = ['Hurricane', 'Volley', 'Blizzard', 'Rain of Fire', 'Hellfire', 'Flamestrike', 'Arcane Explosion', 'Explosive Trap', 'Frost Trap', 'Cone of Cold', 'Blast Wave', 'Frost Nova', 'Holy Wrath'], IDLE = 3;
// Frost Traps by whom they slowed, in the same shape as what burns: the ice lasts half a minute
// from the first to step on it. There is no damage to it.
WDW.frosted = function (look) {
  if (look.iced) return look.iced;
  const all = look.casts(['Frost Trap']).map((c) => ({ t: c.t, spell: 'Frost Trap', last: c.t, hits: 0, crits: 0, amount: 0, foes: new Set() }));
  for (const a of look.detail.auras) {
    if (a.by !== look.who || look.name(a.spell) !== 'Frost Trap' || a.on === look.who) continue;
    let one = all.findLast((g) => g.t <= a.from + 0.1 && a.from - g.t < 92);
    if (!one) { one = { t: a.from - 1, spell: 'Frost Trap', last: 0, hits: 0, crits: 0, amount: 0, foes: new Set() }; all.push(one); all.sort((x, y) => x.t - y.t); }
    one.foes.add(a.on);
    one.hits = one.foes.size;
    one.first = Math.min(one.first ?? a.from, a.from);
    one.last = Math.max(one.last, a.to);
  }
  return look.iced = all;
};
WDW.sweeps = function (look) {
  if (look.swept) return look.swept;
  const { seconds } = look.detail, all = look.mine.filter((c) => c.t >= 0 && !WDW.SPELLS[c.spell] && look.name(c.spell) !== 'Auto Shot').sort((a, b) => a.t - b.t), laid = [...look.detail.ground[look.who] || [], ...WDW.frosted(look)], out = [];
  let done = 0;
  all.forEach((c, i) => {
    const name = look.name(c.spell), began = Math.max(0, Math.min(c.begun, c.t)), next = all[i + 1] ? Math.max(c.t, Math.min(all[i + 1].begun, all[i + 1].t)) : seconds;
    const g = laid.find((x) => x.spell === name && Math.abs(x.t - c.t) < 0.3), held = WDW.CHANNELS.includes(name) && look.auras([name], 'self', 'me').find((a) => Math.abs(a.from - c.t) < 0.6);
    const ends = Math.min(next, Math.max(c.t + 1.5, held ? held.to : WDW.CHANNELS.includes(name) && g ? g.last : 0));
    if (AREA.includes(name)) {
      const from = Math.max(began - IDLE, Math.min(began, done)), to = Math.min(next, ends + IDLE), last = out.at(-1), foes = g ? g.foes.size : 0, trap = name === 'Explosive Trap' && g && g.hits ? [g] : [], iced = name === 'Frost Trap' && foes > 1;
      if (last && from - last.to < 0.5) { last.to = to; last.foes = Math.max(last.foes, foes); last.traps.push(...trap); last.iced = last.iced || iced; } else out.push({ from, to, foes, traps: trap, iced });
    }
    done = ends;
  });
  const usual = rateOver(look, WDW.spans.without(WDW.spans.without(look.spans, look.elsewhere), WDW.spans.union(out.map((h) => [h.from, h.to]))));
  return look.swept = out.map((h) => { // A trap goes on burning while they shoot: that counts for the press as well. Slowing a pack is for the raid, whatever it does for damage.
    const after = h.traps.reduce((n, g) => n + g.amount * Math.max(0, Math.min(1, (g.last - Math.max(h.to, g.first)) / (g.last - g.first || 1))), 0), rate = rateOver(look, [[h.from, h.to]]) + after / (h.to - h.from || 1);
    return { ...h, rate, usual, worth: h.iced || (usual > 0 && h.foes > 1 && rate >= usual) };
  });
};
// Whichever of the two fits how they fought, and when it was worth it.
WDW.trips = (look) => (look.casts(CAT_PRESSES).length < 8 ? WDW.sweeps(look) : WDW.hops(look));
WDW.worthIt = (look) => WDW.spans.union(WDW.trips(look).filter((h) => h.worth).map((h) => [h.from, h.to]));
// What time as a bear was: { bear, spared, tanked, lost, usual }. Enough of a tank's work (Jack) is
// losing three quarters of a full health bar a minute as a bear, half a bar in all, and half as much again
// as the raider in the middle of the raid lost meanwhile, with a few blows landed. Where everybody is hurt a lot
// a bear's armor hides the last of these, so half a minute of it with eight blows landed a minute does too. What the log says of
// everybody's health is enough for it, so raids read long ago have it too. It goes by the fight, not by each
// stretch: who tanked in it isn't asked about a taunt that came to nothing.
// `spared` is what a cat isn't asked about: with the tanking, the seconds to get going again as well.
// Without it only somebody who was a bear for most of the fight is spared, or for under 15 seconds in all,
// to live through something; for the rest it was time lost.
const TANKS = { rate: 0.75, all: 0.5, times: 1.5, blows: 3, steady: 8, from: 30 }, AGAIN = 4, BRIEF = 15;
WDW.asBear = function (look) {
  if (look.bearing) return look.bearing;
  const { detail } = look, { seconds, health = {} } = detail, bear = cross(look.up(WDW.BEAR_FORMS, 'self', 'anyone'), look.alive), long = length(bear);
  const lost = (who, when) => { const all = health[who] || []; let sum = 0; for (let i = 1; i < all.length; i++) if (all[i][1] < all[i - 1][1] && inside(when, all[i][0])) sum += all[i - 1][1] - all[i][1]; return sum; };
  const others = Object.keys(health).filter((who) => who !== look.who).map((who) => [who, length(cross(bear, WDW.look(detail, who).alive))]).filter(([, time]) => time > long / 2).map(([who, time]) => lost(who, bear) / time * 60).sort((a, b) => a - b);
  const mine = long ? lost(look.who, bear) : 0, rate = long ? mine / long * 60 : 0, usual = others[Math.floor(others.length / 2)] || 0, blows = ((((detail.tally || {})[look.who] || {}).taken || {}).Melee || [0])[0];
  const tanked = mine >= TANKS.all && rate >= TANKS.rate && blows >= TANKS.blows && (rate >= usual * TANKS.times || (long >= TANKS.from && blows / long * 60 >= TANKS.steady)), known = (health[look.who] || []).length > 1;
  const spared = tanked ? WDW.spans.union(bear.map(([a, b]) => [a, Math.min(seconds, b + AGAIN)])) : !known || long < BRIEF || long > length(look.alive) / 2 ? bear : [];
  return look.bearing = { bear, spared, tanked, lost: mine, rate, usual };
};
WDW.BEAR_FORMS = ['Dire Bear Form', 'Bear Form'];
// Whether any of these moments fell in such a stretch.
WDW.catTanking = (look, times) => look.casts(CAT_PRESSES).length >= 8 && WDW.asBear(look).tanked && times.some((t) => inside(WDW.asBear(look).bear, t));
// For the marks that go by the whole fight: the same raider, with no time to press anything while tanking.
WDW.offDuty = function (look) {
  const b = WDW.asBear(look);
  if (!b.tanked) return look;
  return look.offDuty ??= Object.assign(Object.create(look), { spans: WDW.spans.without(look.spans, b.spared), cappedSpans: null });
};
const CAT_OPENER = [
  { name: 'Ravage', spells: ['Ravage', 'Shred', 'Pounce'] }, { name: 'Rake', spells: ['Rake'] },
  { name: 'Combat potion', any: true, spells: FRENZY.spells }, { name: 'Shred', spells: ['Shred'] },
  { name: 'Rip', spells: ['Rip'] }, { name: 'Shifting Power', spells: ['Shifting Power'] }];
const aside = (mark) => ({ ...mark, get: (look, within, kit) => mark.get(WDW.offDuty(look), within, kit) });
const cat = {
  key: 'cat', className: 'Druid', specs: ['Feral', 'Guardian'], title: 'Feral Cat', role: 'damage', melee: true,
  short: 'Too little time as a cat to grade.',
  strikes: { spell: 'Ferocious Bite', name: 'Bites', low: true, all: (look) => WDW.bites(look).map((b) => ({ ...b, rank: b.good ? 3 : b.safe ? 1 : 0,
    has: [`${b.points} points`, b.energy === null ? 'free' : `${b.energy} energy${b.clear ? ' on Clearcasting' : ''}`, b.rip ? `${b.rip.toFixed(1)} seconds of Rip left` : b.stone ? 'on a totem, which can\'t bleed' : b.dry ? 'nothing bleeding on the target, where any bleed would add 10 to 16%' : 'no Rip up', ...(b.last ? ['the boss about to die'] : [])] })) },
  opener: CAT_OPENER,
  // Time as a bear isn't a cat's to answer for where it was spent tanking, and not a Hurricane that was worth it either.
  whole: (look) => (look.casts(CAT_PRESSES).length < 8 ? [] : WDW.spans.without(look.spans, WDW.asBear(look).spared)),
  within: (look) => WDW.spans.without(cat.whole(look), WDW.worthIt(look)),
  // The same with the first seconds after tanking in it, for who was going again at once.
  prompt: (look) => (WDW.asBear(look).tanked && look.casts(CAT_PRESSES).length >= 8 ? WDW.spans.without(look.spans, WDW.spans.union([...WDW.asBear(look).bear, ...WDW.worthIt(look)])) : []),
  bars: [
    { name: 'Rip', on: 'boss', spells: ['Rip'] },
    // 10 to 16% by druid in our logs, told from 39 Bites with no bleed on the target, with points,
    // attack power and energy evened out. No sign of more critical hits.
    { name: 'Ferocious Bite', spells: ['Ferocious Bite'], ticks: true, wants: { spells: ['Ferocious Bite'], last: true }, says: 'Red where nothing was bleeding on the target: with a bleed on it, anyone\'s, a Bite hits 10 to 16% harder. As the boss dies any Bite is fine' },
    { name: 'Rake', on: 'boss', spells: ['Rake'] },
    { name: 'Shifting Power', spells: ['Shifting Power'], cooldown: 8, says: 'A red border where it gave more energy than there was room for' },
    // In our logs Shred and Claw hit for 12 to 16% more with any bleed on the target, whoever's it
    // is, with attack power and slaying potions evened out. Probably 3% a point of a talent.
    { name: 'Shred', spells: ['Shred'], ticks: true, wants: { spells: ['Shred'] }, says: 'Red where nothing was bleeding on the target: with a bleed on it, anyone\'s, a Shred hits up to about 15% harder' },
    { name: 'Claw', spells: ['Claw'], ticks: true, optional: true, says: 'All red: each should have been a Shred, from behind the target. A Claw costs 45 energy and does about 72% of the damage of a Shred, which costs 60' },
    { name: 'Clearcasting', on: 'self', spells: ['Clearcasting'], proc: true, freed: true },
    { ...WDW.LESS_ARMOR, on: 'boss', by: 'anyone' },
    { name: 'Dire Bear Form', on: 'self', spells: ['Dire Bear Form', 'Bear Form'], proc: true, says: "Time as a bear isn't graded where they took enough to have been tanking. Otherwise a cat's work is still asked for" },
    ELUNE, BREADTH, FRENZY, TEA,
    INNERVATE, BARKSKIN,
  ],
  marks: [
    upToTheEnd(kept('rip', 'Rip', 'Rip', 22, 0.45, 0.86, 8), 'Rip', 'boss'),
    kept('rake', 'Rake', 'Rake', 15, 0.5, 0.89),
    rate('shift', 'Shifting Powers', 'Shifting Power', 18, 2.5, 6.5, 'Shift for energy more often.', { grace: 5, unless: 'Power Overwhelming' }),
    clawed(14), claws(8),
    { key: 'bites', name: 'Bites at the right time', weight: 4, zero: 0.2, full: 0.85, show: percent,
      get: (look, within) => { const all = WDW.bites(look).filter((b) => inside(within, b.t)); return all.length ? { value: all.filter((b) => b.safe).length / all.length, bad: all.filter((b) => !b.safe) } : null; },
      // One with nothing bleeding has no Rip up either, so it is counted here already.
      fix: (m) => { const dry = m.bad.filter((b) => b.dry).length; return `Bite at 5 points, and only with 3 seconds of Rip left. Off at ${m.bad.slice(0, 4).map((b) => clock(b.t)).join(', ')}.${dry ? ` ${dry === 1 ? 'One' : dry} had nothing bleeding on the target.` : ''}`; } },
    capped(8),
    aside(big(10, [ELUNE, FRENZY, TEA])),
    { ...kept('faerie', WDW.LESS_ARMOR.name, WDW.LESS_ARMOR.spells, 4, 0.6, 0.97, 8, 'anyone') },
    lastPoints(5, 'Ferocious Bite'), tea(3), innervate(4, true), freed(3), weaker(25, ['Rip']), clipped(8),
    { ...opener(5, CAT_OPENER), get: (look) => (WDW.asBear(look).tanked && WDW.asBear(look).bear.some(([a]) => a < 25) ? null : opener(5, CAT_OPENER).get(look)) },
  ],
};


// What a pull was good for besides its grade: [{ name, line }]. `best` is the raider's night so
// far as tempo.js sums it up: { burst, score } over the other pulls, and `spent`: every row here used up.
WDW.medals = function (sheet, look, grade, best) {
  const out = [], give = (name, line) => out.push({ name, line }), mark = (key) => (grade ? grade.marks.find((m) => m.key === key) : null) || { value: -1 };
  const missed = (look.detail.tally[look.who] || { missed: {} }).missed, { seconds } = look.detail;
  if (sheet.key === 'subtlety') {
    const all = WDW.deathMarks(look), top = Math.max(0, ...all.map((m) => m.burst));
    let run = 0, longest = 0;
    for (const m of all) longest = Math.max(longest, run = m.rank === 3 ? run + 1 : 0);
    if (longest >= 4) give('Executioner', `${longest} perfect Death Marks in a row`);
    if (top && top > best.burst && best.pulls) give('Big one', `The hardest Death Mark of the night for this raider: ${top.toLocaleString()}`);
    if (mark('garrote').value >= 0.95 && mark('rupture').value >= 0.9) give('Bled dry', 'Garrote and Rupture hardly ever fell off');
  } else if (sheet.key === 'cat') {
    if (mark('rip').value >= 0.85 && mark('rake').value >= 0.85) give('Bled dry', 'Rip and Rake hardly ever fell off');
    if (mark('shift').value >= 6) give('Shapeshifter', `${mark('shift').value.toFixed(1)} Shifting Powers a minute`);
    if (WDW.bites(look).filter((b) => b.good && b.points >= 5).length >= 2) give('Big teeth', 'Two or more perfect Ferocious Bites');
  } else {
    const all = sheet.strikes ? sheet.strikes.all(look) : [], top = Math.max(0, ...all.map((m) => m.burst));
    if (top && top > best.burst && best.pulls) give('Big one', `This raider's hardest ${sheet.strikes.spell} of the night: ${top.toLocaleString()}`);
    if (sheet.flawless !== false && all.length >= 5 && all.every((m) => m.rank === 3)) give('Flawless', `All ${all.length} ${sheet.strikes.name} at the right time`);
    for (const [name, key, from, line] of sheet.medals || []) if (mark(key).value >= from) give(name, line);
  }
  if (!grade) return out;
  if (mark('busy').value >= 0.95) give('Never idle', `Casting ${percent(mark('busy').value)} of the time`);
  if (mark('opener').value === 1) give('By the book', "Every step of the guide's opener");
  if (mark('capped').value >= 0 && mark('capped').value < 0.01) give('Not a drop', 'Hardly any energy wasted');
  if (mark('big').value === 1 && best.spent) give('Empty pockets', 'Every potion and big cooldown used as often as there was time for');
  if (sheet.melee && !missed.PARRY && look.mine.length > 25) give('Always behind it', 'Nothing was parried');
  const [light, potion] = [look.up(["Elune's Light"], 'self', 'anyone'), look.up(FRENZY.lasts, 'self', 'anyone')];
  if (length(cross(light, potion)) >= 10) give('All at once', "Elune's Light and a potion together");
  if (best.pulls && grade.score > best.score) give('Personal best', 'Best grade of the night for this raider');
  if (!look.deaths.length && !look.held.some((h) => h.spell === 'Divine Intervention') && new Set(look.detail.deaths.map((d) => d.who)).size >= 8 && look.detail.deaths.at(-1).t > seconds - 60) give('Still standing', 'Alive at the end when most were not');
  return out;
};

WDW.SHEETS = [subtlety, cat];
// What specs.js builds its sheets from.
WDW.marks = { kept, rate, capped, big, opener, upToTheEnd, lastPoints, tea, weaker, clipped, innervate, pressed, bark, BARKSKIN, INNERVATE, ELUNE, TEA, FRENZY, BREADTH };

// ---------------------------------------------------------------------------
// The whole raid's bars
// ---------------------------------------------------------------------------

// Pressed when they're needed, not whenever they're ready, so only how often is shown.
const SAVED = ['Vanish', 'Evasion', 'Last Stand', 'Shield Wall', "Templar's Bulwark"];
// Big buttons of every class and some trinkets: [name, cooldown, how long its buff lasts when
// that isn't logged]. A raider is only asked about ones they were seen to press. Cooldowns
// are the game's where known and the shortest wait in our logs otherwise.
WDW.COOLDOWNS = [["Elune's Light", 180], ['Eureka!', 120], ['Power Infusion', 180], ['Inner Focus', 180], ['Amplify Curse', 180], ['Rapid Fire', 180],
  ['Bestial Wrath', 120, 18], ['Rage of the Farseer', 180], ['Lightning Mastery', 120], ["Nature's Swiftness", 180], ['Mana Tide Totem', 300, 12], ['Innervate', 360],
  ['Blade Flurry', 120], ['Cold Blood', 180], ['Adrenaline Rush', 300], ['Vanish', 210], ['Premeditation', 120], ['Evasion', 210], ['Arcane Power', 180], ['Presence of Mind', 180],
  ['Evocation', 480], ['Death Wish', 180], ['Recklessness', 1800], ['Last Stand', 180, 20], ['Shield Wall', 900], ['Divine Favor', 120], ["Templar's Bulwark", 280], ['Barkskin', 60],
  ['Analyzing Weaknesses', 360], ['Eye of the Beast', 330], ['Serenity', 360], ['Talisman of Ascendance', 60] /* so far only in /game */, ['Damage Sigmoid', 300], ['Burst of Knowledge', 360], ['Juju Flurry', 60] /* only /game has it: no log does */, ["Blackhand's Breadth", 300]]
  .map(([name, cooldown, window]) => ({ name, saved: SAVED.includes(name), spells: [name], cooldown, window, lasts: [name], resets: ['Vanish', 'Premeditation', 'Evasion'].includes(name) ? ['Preparation'] : [] }));
// The ones that are a raider's own business: not on the page for the whole raid.
WDW.SMALL_COOLDOWNS = ['Vanish', 'Premeditation', 'Evasion', 'Amplify Curse', 'Inner Focus', 'Presence of Mind', 'Evocation', 'Barkskin'];
// Potions drunk for damage or healing done, not to get health or mana back.
WDW.combatPotions = WDW.potionSpells.filter((id) => /Frenzy|Spellblasting|Mender|Rage Potion/.test(WDW.SPELLS[id][1]));
WDW.cooldownsOf = (kit) => WDW.COOLDOWNS.filter((c) => kit && kit.has(c.name));

// Debuffs a raid wants on its boss. `any` are ones that do the same job.
// `afar`: put up from range, so it can be kept on a boss no weapon reaches.
WDW.RAID_DEBUFFS = [
  { name: 'Sunder Armor', spells: ['Sunder Armor'], stacks: 5 },
  { name: 'Expose Armor', spells: ['Expose Armor'] },
  WDW.LESS_ARMOR,
  { name: 'Curse of the Elements', spells: ['Curse of the Elements'], afar: true },
  { name: 'Judgement of Wisdom', spells: ['Judgement of Wisdom'], byDamage: true, wanted: true },
  { name: 'Judgement of Light', spells: ['Judgement of Light'], byDamage: true },
  { name: 'Shadow Weaving', spells: ['Shadow Weaving'], stacks: 5, afar: true },
  { name: 'Shadow Vulnerability', spells: ['Shadow Vulnerability'], afar: true },
  { name: 'Fire Vulnerability', spells: ['Fire Vulnerability'], stacks: 5, afar: true },
  { name: "Winter's Chill", spells: ["Winter's Chill"], stacks: 5, afar: true },
  { name: 'Demoralized', spells: ['Demoralizing Roar', 'Demoralizing Shout'], says: 'Roar or Shout' },
  { name: 'Thunder Clap', spells: ['Thunder Clap'] },
  { name: 'Gift of Arthas', spells: ['Gift of Arthas'] },
  { name: "Hunter's Mark", spells: ["Hunter's Mark"], afar: true },
];
// Buffs that come and go in a fight, by how many raiders have them.
WDW.RAID_BUFFS = [
  { name: 'Windfury Totem', on: 'raid', spells: ['Windfury Totem'], says: 'While the totem stands' },
  { name: 'Leader of the Pack', spells: ['Leader of the Pack'] },
  { name: 'Battle Shout', spells: ['Battle Shout'] },
  // Ranged attack power only: nobody else's hits get anything from it.
  { name: 'Trueshot Aura', spells: ['Trueshot Aura'], only: 'Hunter', says: 'On hunters: it only adds ranged attack power' },
  { name: 'Moonkin Aura', spells: ['Moonkin Aura'] },
  { name: 'Power Infusion', spells: ['Power Infusion'], single: true },
  { name: 'Innervate', spells: ['Innervate'], single: true },
  { name: 'Pain Suppression', spells: ['Pain Suppression'], single: true },
  { name: 'Blessing of Protection', spells: ['Blessing of Protection'], single: true },
];
})(globalThis.WDW = globalThis.WDW || {});
