// The Tempo and Stats sheets of every spec but the first two, which are in sheets.js along
// with what the parts of a sheet mean.
//
// What to keep up and in what order comes from Icy Veins' WoW Forever guides. Full marks are
// what the best tenth or so of 780 graded pulls in our own logs managed (Dec 23 to 28 2026),
// or a little above it where few played the spec, and never more than its cooldown allows.
// Nobody in them was a Fire mage or a Survival hunter, and Holy paladins, Demonology and
// Destruction warlocks and Assassination rogues were one or two people, so those are guesses.
//
// Healers are graded on their whole time alive and on habits only: how much there was to
// heal is not theirs to choose.
(function (WDW) {
'use strict';

const { percent, clock, marks: { kept, rate, capped, big, opener, upToTheEnd, lastPoints, tea, weaker, clipped, innervate, pressed, bark, BARKSKIN, INNERVATE, ELUNE, TEA, FRENZY, BREADTH }, spans: { union, cross, without, settled, length, inside } } = WDW;

// ---------------------------------------------------------------------------
// Marks more than one of them uses
// ---------------------------------------------------------------------------

const knows = (...spells) => (look, kit) => !!kit && spells.some((s) => kit.has(s));
// Something worn, whoever put it there. `own` leaves it out for those never seen with it.
const worn = (key, name, spells, weight, zero, full, { grace = 4, own, told } = {}) => {
  const mark = kept(key, name, spells, weight, zero, full, grace, 'anyone', 'self');
  // `told`: a kind the pull's list leaves out, only asked for from when the log can tell.
  if (told) return { ...mark, get: (look, within) => { const from = look.detail[told][look.who]; return from === undefined ? null : mark.get(look, cross(within, [[from, look.detail.seconds]])); } };
  return { ...mark, get: (look, within) => (own && !look.up([].concat(spells), 'self', 'anyone').length ? null : mark.get(look, within)) };
};
// Battle Shout: the pull's list leaves it out, so a Warcraft Logs report where nothing happened to
// it in the fight can't say whether they had it.
const shout = (weight) => {
  const mark = worn('shout', 'Battle Shout', 'Battle Shout', weight, 0.6, 0.98);
  return { ...mark, get: (look, within) => (WDW.unsaid(look, ['Battle Shout'], 'self') ? null : mark.get(look, within)) };
};
// The form to stay in while alive, from when the log can tell. Three seconds are free after a
// death, as long as putting it back on is the first thing they do. Nor is a short break to heal
// held against anyone: Ala'ro has to be healed, and the forms don't allow it.
const formless = (look, name) => {
  const from = look.detail.form[look.who];
  if (from === undefined) return null;
  const heals = Object.keys((look.detail.tally[look.who] || {}).healing || {}).filter((s) => !['Vampiric Embrace', 'Devouring Plague', 'Leader of the Pack'].includes(s));
  return without(cross(settled(look.alive, 3), [[from, look.detail.seconds]]), look.up([name], 'self', 'anyone'))
    .filter(([a, b]) => b - a > 1.5 && !(b - a < 15 && look.casts(heals).some((c) => c.t >= a && c.t <= b + 0.5)));
};
const inForm = (key, name, weight, zero, full) => ({
  key, name, weight, zero, full, show: percent,
  get(look) {
    const out = formless(look, name), all = out && cross(settled(look.alive, 3), [[look.detail.form[look.who], look.detail.seconds]]);
    return out && length(all) > 5 ? { value: 1 - length(out) / length(all), out } : null;
  },
  fix: (m) => (m.value < 0.02 ? `You were never in ${name}.` : `You were out of ${name} for ${Math.round(length(m.out))} seconds, from ${m.out.slice(0, 3).map(([a]) => clock(a)).join(', ')}.`),
});
const form = (name, says) => ({ ...onSelf(name), out: (look) => formless(look, name), says });
// Kept on the boss by anybody: a raid job, so it is worth little to any one of them.
const shared = (key, name, spells, weight, zero, full, grace = 12) => kept(key, name, spells, weight, zero, full, grace, 'anyone');
// Only for those who press it more than twice in the pull.
const usedAtAll = (mark, spell) => ({ ...mark, get: (look, within, kit) => (look.casts([spell]).length > 2 ? mark.get(look, within, kit) : null) });
// Only for those who know the spell.
const ifKnown = (mark, ...spells) => ({ ...mark, get: (look, within, kit) => (knows(...spells)(look, kit) ? mark.get(look, within, kit) : null) });

const busy = (weight, zero = 0.55, full = 0.94) => ({
  key: 'busy', name: 'Always casting', weight, zero, full, show: percent,
  get(look, within) {
    const all = settled(within, 2);
    return length(all) ? { value: length(cross(look.active, all)) / length(all), hole: look.hole(look.active, all) } : null;
  },
  fix: (m) => `You were casting ${percent(m.value)} of the time.` + (m.hole && m.hole[1] - m.hole[0] > 3 ? ` The longest wait was ${Math.round(m.hole[1] - m.hole[0])} seconds, at ${clock(m.hole[0])}.` : ''),
});
// A warlock's: which of the waits were for mana, with the health to Life Tap (Jack). Told, not
// charged for again.
const tapping = (mark) => ({
  ...mark,
  get(look, within) {
    const got = mark.get(look, within), mana = (look.detail.mana || {})[look.who], full = (look.detail.health || {})[look.who] || [];
    if (!got || !mana) return got;
    const last = (list, t) => list.findLast(([at]) => at <= t), left = (t) => { const m = last(mana.at, t); return m ? (m[1] - m[2]) / mana.cap : 1; }, health = (t) => (last(full, t) || [0, 1])[1];
    const dry = without(settled(within, 2), look.active).filter(([a, b]) => b - a > 1.5 && left(a + 0.3) < 0.1 && health(a + 0.5) >= 0.5).map(([a, b]) => ({ t: a, long: b - a, health: health(a + 0.5) }));
    return { ...got, dry };
  },
  fix(m) {
    const all = [...(m.dry || [])].sort((a, b) => b.long - a.long), [worst] = all, total = all.reduce((sum, d) => sum + d.long, 0);
    if (total < 3) return mark.fix(m);
    const same = m.hole && Math.abs(m.hole[0] - worst.t) < 0.5;
    return mark.fix(same ? { ...m, hole: null } : m) + ` ${same ? 'The longest wait' : 'One wait'} was ${Math.round(worst.long)} seconds, at ${clock(worst.t)}, with hardly any mana and ${percent(worst.health)} health: Life Tap there.` + (all.length > 1 ? ` Waits like that came to ${Math.round(total)} seconds.` : '');
  },
});
// The share of a sheet's strikes that came at the right time.
const timely = (weight, name, zero, full, fix) => ({
  key: 'timely', name, weight, zero, full, show: percent,
  get(look, within) {
    const all = this.strikes.all(look).filter((s) => inside(within, s.t));
    return all.length ? { value: all.filter((s) => s.rank === 3).length / all.length, bad: all.filter((s) => s.rank < 3).map((s) => s.t) } : null;
  },
  fix: (m) => `${fix} Off at ${m.bad.slice(0, 4).map(clock).join(', ')}${m.bad.length > 4 ? ` and ${m.bad.length - 4} more` : ''}.`,
});
// When the boss was at a fifth of its health or less.
const nearlyDead = (look) => {
  const boss = look.bosses[0], low = boss && boss.hp.find(([, share]) => share <= 0.2);
  return low ? cross([[low[0], boss.died ?? look.detail.seconds]], look.main(boss)) : [];
};
// What gives way to Execute under a fifth of the boss's health: only counted before that.
const untilExecute = (mark) => ({ ...mark, get: (look, within, kit) => mark.get(look, without(within, nearlyDead(look)), kit) });
const finish = (spell, weight, zero, full) => ({
  key: 'finish', name: `${spell}s at the end`, weight, zero, full, show: (n) => n.toFixed(1) + ' a minute',
  get(look, all) {
    const within = cross(all, nearlyDead(look));
    return length(within) < 10 ? null : look.casts([spell]).filter((c) => inside(within, c.t)).length / length(within) * 60;
  },
  fix: (m) => `Under 20% health, press ${spell} more. You got ${m.value.toFixed(1)} a minute, and ${m.full} is full marks.`,
});
// Blows taken a minute; under this it was someone else's turn to tank.
const tanked = (look) => { const t = look.detail.tally[look.who]; return !!t && (t.taken.Melee || [0])[0] / (length(look.alive) || 1) * 60 >= 8; };
const often = (name) => `Press ${name} more often.`, ready = (name) => `Press ${name} as soon as it is ready.`;

// ---------------------------------------------------------------------------
// The time a sheet answers for
// ---------------------------------------------------------------------------

const casting = (look) => without(look.spans, look.elsewhere);
const alive = (look) => look.alive;
const outOf = (spells) => (look) => without(look.spans, look.up(spells, 'self', 'anyone'));

// ---------------------------------------------------------------------------
// Strikes
// ---------------------------------------------------------------------------

const buffStacks = (look, name, t) => Math.max(0, ...look.auras([name], 'self', 'anyone').filter((a) => a.from <= t && a.to >= t).map((a) => (a.steps.filter(([at]) => at <= t).at(-1) || [0, 1])[1]));
WDW.buffStacks = buffStacks;
// Every cast of `spell` with the hit it made. `judge(look, cast)` says { rank, has }; without
// one any time is as good. `hit` is what it lands as, if that has another name. What a cast uses up is gone by its end, so look just before it began.
const strikes = (spell, name, judge, hit = spell) => ({
  spell, name,
  all(look) {
    const hits = look.detail.hits.filter((h) => h.who === look.who && [].concat(hit).includes(h.spell)), used = new Set();
    return look.casts([spell]).filter((c) => c.t >= 0 && !WDW.wasted(look, c)).map((c) => {
      const mine = hits.find((h) => !used.has(h) && h.t >= c.t - 0.2 && h.t < c.t + 4);
      if (mine) used.add(mine);
      return { t: c.t, points: c.points, burst: mine ? mine.amount : 0, crit: !!mine && mine.crit, rank: null, has: [], ...(judge ? judge(look, c, c.begun - 0.05) : {}) };
    });
  },
});
const withBuff = (buff, need = 1, word = buff) => (look, c, t) => {
  const n = buffStacks(look, buff, t);
  return { rank: n >= need ? 3 : n ? 1 : 0, has: [need > 1 ? `${n} of ${need} ${word}` : n ? `${word} up` : `no ${word}`] };
};
const eviscerates = (need) => strikes('Eviscerate', 'Eviscerates', (look, c) => {
  const slice = look.isUp(['Slice and Dice'], 'self', 'anyone', c.t);
  const last = WDW.isLast(look, c);
  return { rank: last || (c.points >= need && slice) ? 3 : c.points >= need - 1 && slice ? 2 : c.points >= need - 1 || slice ? 1 : 0, has: [`${c.points} points`, slice ? 'Slice and Dice up' : 'no Slice and Dice', ...(last ? ['the boss about to die'] : [])] };
});

// ---------------------------------------------------------------------------
// Bars more than one of them uses
// ---------------------------------------------------------------------------

const BLASTING = ['Minor', 'Lesser', '', 'Greater', 'Superior', 'Major'].flatMap((size) => ['Spellblasting', "Mender's"].map((kind) => `${size} ${kind} Potion`.trim()));
const POTION = { name: 'Potion', spells: WDW.potionSpells, cooldown: WDW.POTION_SECONDS, lasts: BLASTING, potion: true, icons: true };
const RUNE = { name: 'Rune', spells: WDW.runeSpells, shared: WDW.stoneSpells, cooldown: WDW.LOCKOUT, icons: true, ifSeen: true };
// Every press of a main button without a cooldown, for those seen using it.
const every = (name, spells = [name], more) => ({ name, spells, ticks: true, ifSeen: true, ...more });
const press = (name, cooldown, more) => ({ name, spells: [name], cooldown, lasts: [name], ...more });
const own = (name, cooldown, more) => press(name, cooldown, { ifSeen: true, ...more });
const saved = (name, cooldown) => own(name, cooldown, { saved: true });
// Kept for the fight that needs it, but one it was ready for and never pressed in still shows (Jack).
const RECKLESS = own('Recklessness', 1800, { saved: true, burst: true });
const onBoss = (name, more) => ({ name, on: 'boss', spells: [name], ...more });
const anyones = (name, spells = [name], more) => ({ name, on: 'boss', by: 'anyone', spells, says: "Anyone's counts", ...more });
const onSelf = (name, more) => ({ name, on: 'self', spells: [name], ...more });
const proc = (name, says, more) => onSelf(name, { proc: true, counted: true, says, ...more });
const step = (name, ...spells) => ({ name, spells: spells.length ? spells : [name] });
const potionStep = { name: 'Potion', any: true, spells: [...FRENZY.spells, ...BLASTING] };
const FAERIE = { ...WDW.LESS_ARMOR, on: 'boss', by: 'anyone' }, SUNDER = anyones('Sunder Armor', ['Sunder Armor', 'Expose Armor'], { says: "Anyone's, or Expose Armor" });
const DEMO = anyones('Demoralized', ['Demoralizing Shout', 'Demoralizing Roar'], { each: true, named: ['Demoralizing', 'Demoralizing Shout or Roar'], says: "Anyone's counts" });
const EUREKA = own('Eureka!', 120), BEAST = own('Eye of the Beast', 330), WEAKNESSES = own('Analyzing Weaknesses', 360);

const sheets = [];
const sheet = (key, className, specs, title, role, parts) => {
  const made = { key, className, specs: [].concat(specs), title, role, ...parts };
  for (const m of made.marks) m.strikes = made.strikes;
  sheets.push(made);
};

// ---------------------------------------------------------------------------
// Warriors
// ---------------------------------------------------------------------------

const RAGE = own('Bloodrage', 60);
sheet('fury', 'Warrior', 'Fury', 'Fury Warrior', 'damage', {
  melee: true, within: outOf(['Defensive Stance']), short: 'Too short to grade, or spent in Defensive Stance.',
  strikes: strikes('Execute', 'Executes'),
  bars: [
    press('Bloodthirst', 6, { lasts: [] }), press('Whirlwind', 8), press('Reckless Swings', 15), every('Heroic Strike', ['Heroic Strike', 'Cleave'], { says: 'Cleave too', optional: true }),
    onSelf('Flurry', { says: 'Three faster swings after a critical hit' }), onSelf('Battle Shout'), SUNDER,
    own('Death Wish', 180), RECKLESS, RAGE, ELUNE, BREADTH, FRENZY,
  ],
  marks: [
    // Icy Veins: under 20% Execute goes first below 2,000 attack power, but Whirlwind stays on top.
    untilExecute(rate('bloodthirst', 'Bloodthirsts', 'Bloodthirst', 20, 2.5, 6.6, 'Save 30 rage for Bloodthirst as it comes back.')),
    rate('whirlwind', 'Whirlwinds', 'Whirlwind', 20, 2, 6, ready('Whirlwind')),
    finish('Execute', 14, 5, 28),
    rate('reckless', 'Reckless Swings', 'Reckless Swings', 10, 1, 3.6, 'Reckless Swings pays for the rest: press it when short on rage.'),
    shout(8),
    worn('flurry', 'Flurry', 'Flurry', 6, 0.4, 0.75, { own: true }),
    big(16, [own('Death Wish', 180), RAGE, ELUNE, FRENZY]),
  ],
  medals: [['Whirling', 'whirlwind', 6, 'Hardly a Whirlwind missed']],
});
sheet('arms', 'Warrior', 'Arms', 'Arms Warrior', 'damage', {
  melee: true, within: outOf(['Defensive Stance']), short: 'Too short to grade, or spent in Defensive Stance.',
  strikes: strikes('Mortal Strike', 'Mortal Strikes'),
  bars: [
    press('Mortal Strike', 6, { lasts: [] }), press('Overpower', 5), proc('Bloodthrill', 'Overpower is ready', { tuck: 'Overpower' }), onBoss('Rend', { says: 'Swings at a rended target set off Bloodthrill, a free Overpower' }),
    press('Spearing Strike', 15), press('Slam', 10), press('Whirlwind', 10), { name: 'Execute', spells: ['Execute'], ticks: true, says: 'Under 20% health' },
    every('Heroic Strike', ['Heroic Strike', 'Cleave'], { says: 'Cleave too', optional: true }), onBoss('Deep Wound'), onSelf('Battle Shout'), own('Sweeping Strikes', 30, { saved: true }), RECKLESS, RAGE, ELUNE, BREADTH, FRENZY,
  ],
  marks: [
    // Icy Veins: under 20% never wait for Mortal Strike's rage, and Slam comes after Execute.
    untilExecute(rate('mortal', 'Mortal Strikes', 'Mortal Strike', 20, 3, 7.2, 'Save 30 rage for Mortal Strike as it comes back.')),
    kept('rend', 'Rend', 'Rend', 16, 0.55, 0.86), clipped(8),
    rate('overpower', 'Overpowers', 'Overpower', 14, 1.2, 4.7, 'Every Bloodthrill is a cheap Overpower.'),
    rate('spearing', 'Spearing Strikes', 'Spearing Strike', 10, 2, 3.9, 'Spearing Strike gives rage: press it whenever it is ready and rage is under 80.'),
    untilExecute(rate('slam', 'Slams', 'Slam', 8, 1, 3.5, 'Fit in more Slams while you can stand still.')),
    finish('Execute', 10, 6, 16),
    shout(6),
    big(12, [RAGE, ELUNE, FRENZY]),
  ],
  medals: [['Open wound', 'rend', 0.95, 'Rend hardly ever fell off']],
});
sheet('warriortank', 'Warrior', 'Protection', 'Protection Warrior', 'tank', {
  melee: true, strikes: strikes('Shield Slam', 'Shield Slams'),
  bars: [
    press('Shield Slam', 6), press('Revenge', 5), press('Shield Block', 5, { says: 'Each bar is how long one lasted: two blocks, or seven seconds' }), every('Heroic Strike', ['Heroic Strike', 'Cleave'], { says: 'Cleave too', optional: true }),
    { ...SUNDER, presses: true }, anyones('Thunder Clap'), DEMO, onBoss('Rend', { optional: true }), onSelf('Battle Shout'),
    saved('Last Stand', 180), saved('Shield Wall', 900), RAGE, ELUNE, POTION,
  ],
  marks: [
    rate('slam', 'Shield Slams', 'Shield Slam', 20, 3.5, 8, ready('Shield Slam')),
    rate('revenge', 'Revenges', 'Revenge', 16, 2.5, 8.4, 'Revenge comes first whenever it lights up.', { only: tanked }),
    rate('block', 'Shield Blocks', 'Shield Block', 14, 3, 9.5, 'Keep Shield Block rolling while you are being hit.', { only: tanked }),
    shared('sunder', 'Sunder Armor', ['Sunder Armor', 'Expose Armor'], 14, 0.75, 0.98),
    shared('clap', 'Thunder Clap', 'Thunder Clap', 12, 0.25, 0.9),
    shared('demo', 'Demoralized', ['Demoralizing Shout', 'Demoralizing Roar'], 4, 0.2, 0.88),
    shout(6),
    big(8, [RAGE, ELUNE, POTION]),
  ],
  medals: [['Brick wall', 'block', 9.5, 'Shield Block as often as it was ready'], ['Dulled', 'clap', 0.95, 'Thunder Clap hardly ever fell off']],
});

// ---------------------------------------------------------------------------
// Rogues
// ---------------------------------------------------------------------------

const SLICE = onSelf('Slice and Dice'), POISON = onBoss('Deadly Poison', { spells: ['Deadly Poison IV', 'Deadly Poison V', 'Deadly Poison III'], stacks: 5 });
const COLD = own('Cold Blood', 180);
sheet('combat', 'Rogue', 'Combat', 'Combat Rogue', 'damage', {
  melee: true, strikes: eviscerates(5),
  bars: [every('Sinister Strike', ['Sinister Strike', 'Backstab']), SLICE, press('Shank', 8), POISON, onBoss('Garrote', { optional: true }), own('Adrenaline Rush', 300), own('Blade Flurry', 120), COLD, ELUNE, EUREKA, BREADTH, FRENZY, TEA],
  marks: [
    upToTheEnd(worn('slice', 'Slice and Dice', 'Slice and Dice', 22, 0.55, 0.93, { grace: 8 }), 'Slice and Dice', 'self'), lastPoints(5, 'Eviscerate'), tea(3), weaker(25, ['Rupture', 'Slice and Dice']), clipped(8),
    rate('sinister', 'Combo builders', ['Sinister Strike', 'Backstab'], 18, 11, 22, 'Press Sinister Strike more.'),
    rate('shank', 'Shanks', 'Shank', 13, 2.5, 6.5, ready('Shank'), { unless: 'Power Overwhelming' }),
    timely(12, 'Eviscerates at 5 points', 0.2, 0.85, 'Eviscerate at 5 points, with Slice and Dice up.'),
    capped(12),
    big(18, [own('Adrenaline Rush', 300), own('Blade Flurry', 120), COLD, ELUNE, EUREKA, FRENZY, TEA]),
  ],
  medals: [['Sliced', 'slice', 0.94, 'Slice and Dice hardly ever fell off']],
});
sheet('assassination', 'Rogue', 'Assassination', 'Assassination Rogue', 'damage', {
  melee: true, strikes: eviscerates(3),
  bars: [every('Mutilate'), SLICE, press('Shank', 10), onSelf('Venom', { says: 'From Shank' }), POISON, onBoss('Garrote', { optional: true }), COLD, ELUNE, EUREKA, BREADTH, FRENZY, TEA, saved('Vanish', 210)],
  marks: [
    upToTheEnd(worn('slice', 'Slice and Dice', 'Slice and Dice', 20, 0.5, 0.93, { grace: 8 }), 'Slice and Dice', 'self'), lastPoints(5, 'Eviscerate'), tea(3), weaker(25, ['Rupture', 'Slice and Dice']), clipped(8),
    rate('mutilate', 'Mutilates', 'Mutilate', 20, 6, 12.5, 'Press Mutilate more.'),
    rate('eviscerate', 'Eviscerates', 'Eviscerate', 12, 3, 8, 'Spend your points: Eviscerate more.'),
    timely(10, 'Eviscerates with Slice and Dice', 0.2, 0.85, 'Eviscerate at 3 points or more, with Slice and Dice up.'),
    rate('shank', 'Shanks', 'Shank', 12, 2.2, 5.2, ready('Shank'), { unless: 'Power Overwhelming' }),
    capped(12),
    big(14, [COLD, ELUNE, EUREKA, FRENZY, TEA]),
  ],
  medals: [['Sliced', 'slice', 0.94, 'Slice and Dice hardly ever fell off']],
});

// ---------------------------------------------------------------------------
// Hunters
// ---------------------------------------------------------------------------

// Some of them fight hand to hand, and are asked for that instead.
const upClose = (look) => look.casts(['Raptor Strike', 'Strider Kick']).length / (length(look.alive) || 1) * 60 >= 3, afar = (look) => !upClose(look);
// The Wild gives the raid Nature resistance, as against the Wild King: a job, not a mistake.
const ASPECTS = ['Aspect of the Hawk', 'Aspect of the Beast', 'Aspect of the Wild'];
const STUNG = onBoss('Serpent Sting'), HUNTING = [{ name: 'Aspect of the Hawk or Beast', on: 'self', spells: ASPECTS, each: true, named: ['Aspects', 'attack aspect'], told: 'aspect', says: 'Hawk for shooting, Beast hand to hand, Wild for the raid against Nature damage' }, anyones("Hunter's Mark")];
const SHOTS = [every('Auto Shot'), proc('Quick Shots', 'Faster shots, from the Hawk')];
const PACE = own('Rapid Fire', 180), MARKED = shared('mark', "Hunter's Mark", "Hunter's Mark", 6, 0.4, 0.97), STING = (weight) => kept('sting', 'Serpent Sting', 'Serpent Sting', weight, 0.45, 0.93);
// Hand to hand it is only asked of those who use it at all.
const STUNG_AFAR = (weight) => { const mark = STING(weight); return { ...mark, get: (look, within, kit) => (upClose(look) && look.casts(['Serpent Sting']).length < 3 ? null : mark.get(look, within, kit)) }; };
const ASPECT = worn('aspect', 'Aspect of the Hawk or Beast', ASPECTS, 6, 0.6, 0.98, { told: 'aspect' }), AUTO = rate('auto', 'Auto Shots', 'Auto Shot', 8, 10, 23, 'Leave room for Auto Shot between the others, and stand still for it.', { only: afar });
const HAND = [rate('raptor', 'Raptor Strikes', 'Raptor Strike', 14, 3, 7, ready('Raptor Strike'), { only: upClose }), rate('kick', 'Strider Kicks', 'Strider Kick', 10, 2.5, 6, ready('Strider Kick'), { only: (look) => upClose(look) && look.casts(['Strider Kick']).length > 0 }),
  rate('mongoose', 'Mongoose Bites', 'Mongoose Bite', 8, 1, 4.2, ready('Mongoose Bite'), { only: upClose })];
const HAND_BARS = [['Raptor Strike', 6], ['Strider Kick', 8], ['Mongoose Bite', 5]].map(([name, cooldown]) => own(name, cooldown, { optional: true }));
const AIMED = strikes('Aimed Shot', 'Aimed Shots');
// One cooldown for the two (never within six seconds of each other in our logs), and Strider Kick's too.
const VOLLEYS = ['Aimed Shot', 'Multi-Shot'], VOLLEY = own('Aimed and Multi-Shot', 7, { spells: VOLLEYS, shared: ['Strider Kick'], volley: true });
const VOLLEYED = (weight, full) => rate('aimed', 'Aimed and Multi-Shots', VOLLEYS, weight, 1.5, full, 'They share a cooldown: press one of the two whenever it is ready.', { only: afar });
sheet('beastmastery', 'Hunter', 'BeastMastery', 'Beast Mastery Hunter', 'damage', {
  within: casting, strikes: AIMED,
  bars: [VOLLEY, ...SHOTS, press('Summon Hawk', 6), STUNG, ...HAND_BARS, ...HUNTING, own('Bestial Wrath', 120, { window: 18 }), PACE, own('Intimidation', 60), ELUNE, BREADTH, FRENZY],
  marks: [
    rate('hawk', 'Summon Hawks', 'Summon Hawk', 20, 2.5, 6.8, 'Keep two hawks out: call one whenever it is ready.', { only: knows('Summon Hawk') }), STUNG_AFAR(16),
    VOLLEYED(14, 6.3), AUTO, ...HAND, MARKED, ASPECT,
    big(18, [own('Bestial Wrath', 120), PACE, ELUNE, FRENZY]),
  ],
  medals: [['Falconer', 'hawk', 7.4, 'A hawk nearly every time one was ready']],
});
sheet('marksmanship', 'Hunter', 'Marksmanship', 'Marksmanship Hunter', 'damage', {
  within: casting, strikes: AIMED,
  bars: [VOLLEY, own('Sniper Shot', 18), press('Arcane Shot', 4.5), ...SHOTS, STUNG, ...HAND_BARS, ...HUNTING, PACE, ELUNE, BREADTH, FRENZY],
  marks: [
    rate('sniper', 'Sniper Shots', 'Sniper Shot', 16, 1, 2.9, ready('Sniper Shot'), { only: knows('Sniper Shot') }),
    VOLLEYED(16, 5.6), STUNG_AFAR(16),
    rate('arcane', 'Arcane Shots', 'Arcane Shot', 12, 3, 8.6, ready('Arcane Shot'), { only: afar }), AUTO, ...HAND, MARKED, ASPECT,
    big(16, [PACE, ELUNE, FRENZY]),
  ],
  medals: [['One shot', 'sniper', 2.9, 'Sniper Shot nearly every time it was ready']],
});
sheet('survival', 'Hunter', 'Survival', 'Survival Hunter', 'damage', {
  within: casting, strikes: strikes('Raptor Strike', 'Raptor Strikes'),
  bars: [...HAND_BARS, VOLLEY, own('Summon Hawk', 6), ...SHOTS, STUNG, onBoss('Immolation Trap'), ...HUNTING, PACE, ELUNE, BREADTH, FRENZY],
  marks: [
    ...HAND, STING(16), ifKnown(kept('trap', 'Immolation Trap', 'Immolation Trap', 8, 0.05, 0.6), 'Immolation Trap'),
    rate('hawk', 'Summon Hawks', 'Summon Hawk', 14, 2.5, 7.4, ready('Summon Hawk'), { only: knows('Summon Hawk') }),
    VOLLEYED(14, 5.6), AUTO, MARKED, ASPECT,
    big(14, [PACE, ELUNE, FRENZY]),
  ],
});

// ---------------------------------------------------------------------------
// Mages
// ---------------------------------------------------------------------------

const PYRO = strikes('Pyroblast', 'Pyroblasts', (look, c, t) => (c.t < 3 ? { rank: 3, has: ['the opener'] } : withBuff('Heating Up', 3)(look, c, t)));
const SCORCHED = anyones('Improved Scorch', ['Fire Vulnerability'], { stacks: 5, says: "Anyone's Scorches count" });
const EVOCATION = saved('Evocation', 480), GEM = own('Replenish Mana', 120, { name: 'Mana gem' }), ARCANE = own('Arcane Power', 180), PRESENCE = own('Presence of Mind', 180);
// It is gone eighteen seconds after the first one, whatever is cast on top, so what counts is
// how soon the stacks are back: this is the average of them out of four.
const BLASTED = {
  key: 'blast', name: 'Arcane Blast stacks', weight: 14, zero: 0.2, full: 0.52, show: (n) => (n * 4).toFixed(1) + ' of 4',
  get(look, all, kit) {
    // Fire spells for a filler (some with most points in Arcane do) leave no room for it.
    if (!knows('Arcane Blast')(look, kit) || look.casts(['Arcane Blast']).length <= look.casts(['Fireball', 'Scorch']).length) return null;
    const within = settled(all, 6), [spell] = look.auras(['Arcane Blast'], 'self', 'anyone').map((a) => a.spell);
    return length(within) ? { value: look.detail.auras.filter((a) => a.on === look.who && a.spell === spell).reduce((n, a) => n + a.steps.reduce((m, [from, stacks], i) => m + Math.min(4, stacks) * length(cross([[from, (a.steps[i + 1] || [a.to])[0]]], within)), 0), 0) / 4 / length(within) } : null;
  },
  fix: (m) => `Arcane Blast averaged ${(m.value * 4).toFixed(1)} of its 4 stacks. When it runs out, cast it four times again soon.`,
};
const HEATING = proc('Heating Up', 'Three stacks make Pyroblast instant', { stacks: 3, tuck: 'Pyroblast' }), FREED = proc('Clearcasting', 'Your next spell is free');
const MISSILES = [every('Arcane Missiles'), proc('Missile Barrage', 'Arcane Missiles are quick and cheap', { tuck: 'Arcane Missiles', wait: 1 })];
sheet('arcane', 'Mage', 'Arcane', 'Arcane Mage', 'damage', {
  within: casting, strikes: PYRO,
  bars: [HEATING, press('Fire Blast', 6), every('Scorch', ['Scorch'], { optional: true }), { ...SCORCHED, maybe: true }, onBoss('Ignite'), onSelf('Arcane Blast', { stacks: 4, presses: true }), ...MISSILES, own('Arcane Wrath', 10), FREED, ARCANE, PRESENCE, EUREKA, BEAST, WEAKNESSES, POTION, GEM, EVOCATION],
  marks: [
    busy(20), rate('fireblast', 'Fire Blasts', 'Fire Blast', 16, 4, 8.3, 'Fire Blast heats up Pyroblast: press it whenever it is ready.'),
    rate('pyroblast', 'Pyroblasts', 'Pyroblast', 14, 1.4, 4, 'More Heating Up means more Pyroblasts.'),
    timely(8, 'Pyroblasts at 3 Heating Up', 0.6, 1, 'Wait for the third stack of Heating Up.'), BLASTED,
    rate('wrath', 'Arcane Wraths', 'Arcane Wrath', 8, 1, 4.4, ready('Arcane Wrath'), { only: knows('Arcane Wrath') }),
    big(16, [ARCANE, PRESENCE, EUREKA, POTION]),
  ],
  medals: [['Overheated', 'pyroblast', 4, 'Four Pyroblasts a minute or more']],
});
sheet('fire', 'Mage', 'Fire', 'Fire Mage', 'damage', {
  within: casting, strikes: PYRO,
  bars: [HEATING, press('Fire Blast', 6), every('Scorch'), SCORCHED, every('Fireball'), onBoss('Ignite'), onSelf('Arcane Blast', { stacks: 4, presses: true }), FREED, own('Combustion', 180), ARCANE, PRESENCE, EUREKA, BEAST, WEAKNESSES, POTION, GEM, EVOCATION],
  marks: [
    busy(22), rate('fireblast', 'Fire Blasts', 'Fire Blast', 16, 4, 8.3, 'Fire Blast heats up Pyroblast: press it whenever it is ready.'),
    rate('pyroblast', 'Pyroblasts', 'Pyroblast', 18, 1.4, 4, 'More Heating Up means more Pyroblasts.'),
    timely(8, 'Pyroblasts at 3 Heating Up', 0.6, 1, 'Wait for the third stack of Heating Up.'),
    shared('scorch', 'Improved Scorch', 'Fire Vulnerability', 14, 0.6, 0.97), { ...BLASTED, weight: 8 },
    big(16, [own('Combustion', 180), ARCANE, PRESENCE, EUREKA, POTION]),
  ],
  medals: [['Overheated', 'pyroblast', 4, 'Four Pyroblasts a minute or more']],
});
sheet('frost', 'Mage', 'Frost', 'Frost Mage', 'damage', {
  within: casting, strikes: strikes('Ice Lance', 'Ice Lances', withBuff('Fingers of Frost')),
  bars: [proc('Fingers of Frost', 'Ice Lance hits as if they were frozen', { stacks: 2, tuck: 'Ice Lance', loose: true }), every('Frostbolt'), anyones("Winter's Chill", ["Winter's Chill"], { stacks: 5 }), ...MISSILES, onSelf('Ice Barrier'), onSelf('Frigid Power', { says: 'From Ice Barrier' }),
    EUREKA, BEAST, POTION, GEM, EVOCATION],
  marks: [
    busy(24), rate('frostbolt', 'Frostbolts', 'Frostbolt', 24, 7, 13.6, 'Frostbolt is the filler for everything: cast it more.'),
    shared('chill', "Winter's Chill", "Winter's Chill", 14, 0.45, 0.92), ifKnown(worn('frigid', 'Frigid Power', 'Frigid Power', 12, 0.6, 0.98), 'Ice Barrier'),
    timely(8, 'Ice Lances on Fingers of Frost', 0.3, 0.95, 'Ice Lance is for Fingers of Frost.'),
    big(12, [EUREKA, POTION]),
  ],
  medals: [['Deep freeze', 'chill', 0.92, "Winter's Chill hardly ever fell off"]],
});

// ---------------------------------------------------------------------------
// Warlocks
// ---------------------------------------------------------------------------

const CURSES = ['Curse of the Elements', 'Curse of Recklessness', 'Curse of Weakness', 'Curse of Tongues', 'Curse of Shadow'];
// It does damage, but the guides keep it for running and the last seconds, so it is only shown where pressed.
const COIL = every('Death Coil', ['Death Coil'], { optional: true });
const CURSE = { name: 'Curse on the boss', on: 'boss', spells: CURSES, each: true, named: ['Curses', 'curse of theirs'], passed: true, says: 'Paler where another warlock cast the same one over it' }, BANES = ['Bane of Agony', 'Bane of Doom'];
// Someone with no curse to look after hardly casts one.
const CURSED = { ...kept('curse', 'Curse on the boss', CURSES, 8, 0.5, 0.98, 10), get(look, within) { const up = union(look.passed(CURSES).map((a) => [a.from, a.to])), all = look.counted(CURSES, 'boss', 'me', settled(within, 10)), share = length(all) ? length(cross(up, all)) / length(all) : 0; return share >= 0.15 ? { value: share, hole: look.hole(up, within) } : null; } }, AMPLIFY = own('Amplify Curse', 180), WARLOCK = [EUREKA, BEAST, WEAKNESSES, POTION];
// The demon given up for 15% more damage. Dying ends it, and calling another takes ten seconds,
// so only time before a first death counts. No row for those the log never shows doing it.
const PACT = ['Burning Shadow', 'Touch of Fire'];
const pactTime = (look) => { const from = look.detail.pact[look.who]; return from === undefined ? null : cross(settled(look.alive, 5), [[from, Math.min(look.detail.seconds, ...look.dead.map(([a]) => a))]]); };
const pactless = (look) => { const all = pactTime(look); return all && without(all, look.up(PACT, 'self', 'anyone')).filter(([a, b]) => b - a > 1.5); };
const SACRIFICE = { ...onSelf('Demonic Sacrifice', { spells: PACT, told: 'pact' }), out: pactless, over: pactTime, says: '15% more Shadow damage from an Imp, or Fire from a Succubus. Red is time without it, up to their first death, which ends it' };
const SACRIFICED = { key: 'pact', name: 'Demonic Sacrifice', weight: 10, zero: 0.3, full: 0.98, show: percent,
  get(look) { const all = pactTime(look), out = pactless(look); return all && length(all) > 5 ? { value: 1 - length(out) / length(all), out } : null; },
  fix: (m) => (m.value < 0.02 ? 'You had no Demonic Sacrifice on: it is 15% more damage.' : `You were without Demonic Sacrifice for ${Math.round(length(m.out))} seconds, from ${m.out.slice(0, 3).map(([a]) => clock(a)).join(', ')}.`) };
sheet('affliction', 'Warlock', 'Affliction', 'Affliction Warlock', 'damage', {
  within: casting,
  strikes: strikes('Shadow Bolt', 'Shadow Bolts', withBuff('Shadow Trance')),
  bars: [onBoss('Corruption'), { name: 'Bane of Agony', on: 'boss', spells: BANES, each: true, named: ['Banes', 'bane of theirs'] }, onBoss('Siphon Life', { ifSeen: true }), onBoss('Wrack', { proc: true, presses: true, says: 'The filler: stop it for anything above' }), CURSE, proc('Shadow Trance', undefined, { tuck: 'Shadow Bolt' }), SACRIFICE, COIL, AMPLIFY, ...WARLOCK],
  marks: [
    kept('corruption', 'Corruption', 'Corruption', 18, 0.55, 0.96, 6), kept('bane', 'Bane of Agony', BANES, 20, 0.55, 0.96, 6),
    ifKnown(kept('siphon', 'Siphon Life', 'Siphon Life', 14, 0.55, 0.95, 8), 'Siphon Life'), tapping(busy(20, 0.6, 0.96)), CURSED, SACRIFICED,
    { key: 'nightfall', name: 'Shadow Trances used', weight: 8, zero: 0.4, full: 1, show: percent,
      get(look) {
        const all = look.auras(['Shadow Trance'], 'self', 'anyone').filter((a) => a.to < look.detail.seconds - 2), bolts = look.casts(['Shadow Bolt']), wasted = all.filter((a) => !bolts.some((c) => Math.abs(c.t - a.to) < 0.5));
        return all.length ? { value: 1 - wasted.length / all.length, wasted } : null;
      },
      fix: (m) => `Shadow Trance went to waste at ${m.wasted.slice(0, 4).map((a) => clock(a.from)).join(', ')}: it is a free, instant Shadow Bolt.` },
    big(12, [AMPLIFY, EUREKA, POTION]),
  ],
  // Insomnia is for the same Shadow Bolts, and Jack likes it better.
  flawless: false,
  medals: [['Slow death', 'corruption', 0.96, 'Corruption hardly ever fell off'], ['Insomnia', 'nightfall', 1, 'Not one Shadow Trance wasted']],
});
sheet('demonology', 'Warlock', 'Demonology', 'Demonology Warlock', 'damage', {
  within: casting, strikes: strikes('Shadow Bolt', 'Shadow Bolts'),
  bars: [{ name: 'Bane on the boss', on: 'boss', spells: BANES, each: true, named: ['Banes', 'bane of theirs'], says: 'Doom is worth more if the boss lives a minute, Agony if not' }, onBoss('Corruption'), onBoss('Immolate', { ifSeen: true }), CURSE, every('Searing Pain', ['Searing Pain'], { optional: true }), anyones('Demonic Brand', ['Demonic Brand'], { says: 'From Searing Pain, on what your demon attacks' }), SACRIFICE, COIL, AMPLIFY, ...WARLOCK],
  marks: [
    kept('bane', 'Bane on the boss', BANES, 20, 0.5, 0.95, 6), kept('corruption', 'Corruption', 'Corruption', 16, 0.5, 0.88, 6), ifKnown(kept('immolate', 'Immolate', 'Immolate', 10, 0.5, 0.92, 6), 'Immolate'),
    shared('brand', 'Demonic Brand', 'Demonic Brand', 10, 0.15, 0.85, 8), tapping(busy(26, 0.6, 0.96)), CURSED, SACRIFICED, big(12, [AMPLIFY, EUREKA, POTION]),
  ],
});
sheet('destruction', 'Warlock', 'Destruction', 'Destruction Warlock', 'damage', {
  within: casting, strikes: strikes('Conflagrate', 'Conflagrates'),
  bars: [press('Conflagrate', 10), onBoss('Immolate'), press('Shadowburn', 15, { lasts: [] }), onSelf('Shadow and Flame', { spells: ['Shadow', 'Flame'], says: 'From Conflagrate and Shadowburn' }), every('Incinerate'), onBoss('Corruption'), { name: 'Bane on the boss', on: 'boss', spells: BANES, each: true, named: ['Banes', 'bane of theirs'], says: 'Doom is worth more if the boss lives a minute, Agony if not' }, CURSE,
    SACRIFICE, COIL, AMPLIFY, ...WARLOCK],
  marks: [
    kept('immolate', 'Immolate', 'Immolate', 18, 0.45, 0.93, 6), rate('conflagrate', 'Conflagrates', 'Conflagrate', 16, 2, 5.4, 'Conflagrate whenever it is ready and Immolate is up.'),
    kept('bane', 'Bane on the boss', BANES, 12, 0.45, 0.95, 6), usedAtAll(kept('corruption', 'Corruption', 'Corruption', 10, 0.45, 0.95, 6), 'Corruption'),
    rate('shadowburn', 'Shadowburns', 'Shadowburn', 10, 1.4, 3.6, ready('Shadowburn')), tapping(busy(22, 0.6, 0.96)), CURSED, SACRIFICED, big(12, [AMPLIFY, EUREKA, POTION]),
  ],
});

// ---------------------------------------------------------------------------
// Priests
// ---------------------------------------------------------------------------

const HEALS = every('Heal', ['Greater Heal', 'Heal', 'Lesser Heal', 'Flash Heal'], { says: 'Greater, Lesser and Flash Heals too' });
const FOCUS = own('Inner Focus', 180), INFUSION = own('Power Infusion', 180), FIRE = onSelf('Inner Fire'), SERENITY = own('Serenity', 360), KNOWLEDGE = own('Burst of Knowledge', 360);
sheet('shadow', 'Priest', 'Shadow', 'Shadow Priest', 'damage', {
  within: casting,
  strikes: strikes('Mind Blast', 'Mind Blasts', (look, c) => {
    const pain = look.isUp(['Shadow Word: Pain'], 'boss', 'me', c.t), plague = look.isUp(['Devouring Plague'], 'boss', 'me', c.t);
    return { rank: c.t < 6 ? 3 : pain && plague ? 3 : pain ? 2 : plague ? 1 : 0, has: [pain ? 'Shadow Word: Pain up' : 'no Shadow Word: Pain', plague ? 'Devouring Plague up' : 'no Devouring Plague'] };
  }),
  opener: [step('Mind Blast'), step('Shadow Word: Pain'), step('Devouring Plague'), step('Shadow Word: Death'), step('Vampiric Embrace'), step('Mind Blast'), step('Mind Flay')],
  bars: [press('Mind Blast', 7.5), press('Shadow Word: Death', 18), onBoss('Shadow Word: Pain'), onBoss('Devouring Plague'), onBoss('Mind Flay', { proc: true, presses: true, says: 'The filler' }),
    anyones('Shadow Weaving', ['Shadow Weaving'], { stacks: 5 }), onBoss('Vampiric Embrace'), form('Shadowform', '10% more Shadow damage, and critical strikes for double instead of half as much again. Red is time alive without it'), FOCUS, EUREKA, BEAST, WEAKNESSES, POTION, RUNE],
  marks: [
    inForm('form', 'Shadowform', 25, 0.6, 0.98),
    kept('pain', 'Shadow Word: Pain', 'Shadow Word: Pain', 20, 0.6, 0.97, 6), kept('plague', 'Devouring Plague', 'Devouring Plague', 16, 0.5, 0.95, 8),
    rate('blast', 'Mind Blasts', 'Mind Blast', 18, 3, 6.9, ready('Mind Blast')), rate('death', 'Shadow Word: Deaths', 'Shadow Word: Death', 10, 1.2, 3.2, 'Shadow Word: Death hurts, but it hurts them more.'),
    busy(18, 0.6), shared('embrace', 'Vampiric Embrace', 'Vampiric Embrace', 4, 0, 0.4), big(10, [FOCUS, EUREKA, POTION]), opener(4, [step('Mind Blast'), step('Shadow Word: Pain'), step('Devouring Plague'), step('Shadow Word: Death'), step('Mind Blast')]),
  ],
  medals: [['Word of pain', 'pain', 0.97, 'Shadow Word: Pain hardly ever fell off']],
});

// A healer is graded on what is always theirs to choose (Jack): time casting, what they keep on
// themselves, and cooldowns and potions. Never on how much of a spell they cast, since how much
// there was to heal differs from fight to fight. What gives mana back is only asked for where
// mana ran under half, and from when there was room for it. A buff is only asked of those the
// log has ever shown with it or pressing it.
// Waiting only counts while somebody was hurt: a good healer rightly waits when nobody is.
const tending = (weight, zero, full) => ({
  key: 'tending', name: 'Casting when someone is hurt', weight, zero, full, show: percent,
  get(look, within) {
    const all = settled(within, 2), did = cross(look.active, all), hurt = WDW.hurting(look.detail), idle = without(all, look.active), waited = hurt ? cross(idle, hurt) : idle;
    return length(all) ? { value: length(did) / (length(did) + length(waited) || 1), hole: [...waited].sort((a, b) => b[1] - b[0] - a[1] + a[0])[0] } : null;
  },
  fix: (m) => `You were casting ${percent(m.value)} of the time that somebody was under 80% health.` + (m.hole && m.hole[1] - m.hole[0] > 3 ? ` The longest wait was ${Math.round(m.hole[1] - m.hole[0])} seconds, at ${clock(m.hole[0])}.` : ''),
});
const GIVES_MANA = ['Potion', 'Mana Tide Totem', 'Burst of Knowledge', 'Serenity'];
const reserves = (weight, list) => ({
  ...big(weight, list), zero: 0,
  get(look, within, kit) {
    const mana = (look.detail.mana || {})[look.who], left = mana && mana.at.length > 4 ? mana.at.map(([t, now, cost]) => [t, (now - (cost || 0)) / mana.cap]) : null;
    const from = !left ? 0 : left.some(([, n]) => n < 0.5) ? left.find(([, n]) => n < 0.7)[0] : Infinity, end = within.length ? within.at(-1)[1] : 0, missed = [];
    let used = 0, possible = 0;
    for (const { name, spells, cooldown, resets, shared, ifSeen } of [...list, ...WDW.trinketsOn(look, list)]) {
      if (ifSeen && !(kit && spells.some((s) => kit.has(s)))) continue;
      const u = look.uses(spells, cooldown, resets, shared), room = GIVES_MANA.includes(name) ? Math.max(0, Math.ceil((end - 20 - from) / cooldown)) : Infinity, could = Math.max(u.used, Math.min(u.possible, room));
      used += u.used;
      possible += could;
      if (could > u.used) missed.push(`${name} (${u.used} of ${could})`);
    }
    return possible ? { value: used / possible, missed } : null;
  },
});
const ownBuff = (key, name, weight, zero, full) => {
  const mark = worn(key, name, name, weight, zero, full);
  return { ...mark, get: (look, within, kit) => (look.up([name], 'self', 'anyone').length || knows(name)(look, kit) ? mark.get(look, within, kit) : null) };
};
sheet('discipline', 'Priest', 'Discipline', 'Discipline Priest', 'healer', {
  within: alive,
  bars: [{ name: 'Penance', spells: ['Penance'], ticks: true }, { name: 'Power Word: Shield', spells: ['Power Word: Shield'], ticks: true }, HEALS, { name: 'Prayer of Healing', spells: ['Prayer of Healing'], ticks: true, optional: true }, own('Prayer of Mending', 10), every('Renew'), FIRE, INFUSION, FOCUS, SERENITY, KNOWLEDGE, POTION, RUNE, saved('Pain Suppression', 180)],
  marks: [
    tending(60, 0.4, 0.84), ownBuff('fire', 'Inner Fire', 15, 0.5, 0.98), reserves(25, [INFUSION, FOCUS, POTION]),
  ],
});
sheet('holypriest', 'Priest', 'Holy', 'Holy Priest', 'healer', {
  within: alive,
  bars: [HEALS, { name: 'Prayer of Healing', spells: ['Prayer of Healing'], ticks: true, optional: true }, press('Prayer of Mending', 10, { lasts: [] }), { name: 'Renew', spells: ['Renew'], ticks: true }, every('Power Word: Shield', ['Power Word: Shield'], { optional: true }), FIRE, INFUSION, FOCUS, SERENITY, KNOWLEDGE, POTION, RUNE],
  marks: [
    tending(60, 0.35, 0.7), ownBuff('fire', 'Inner Fire', 15, 0.5, 0.98), reserves(25, [INFUSION, FOCUS, POTION]),
  ],
});

// ---------------------------------------------------------------------------
// Druids
// ---------------------------------------------------------------------------

// Wrath can come before the dots, as they were ending when a crit sped things up, or after them. Both
// are done, and both leave the same short gap in the dots.
const STARRY = [step('Insect Swarm'), step('Moonfire'), { ...step('Wrath'), any: true }, step('Starfire')];
sheet('balance', 'Druid', 'Balance', 'Balance Druid', 'damage', {
  within: casting, strikes: strikes('Starfire', 'Starfires', withBuff('Eclipse')),
  opener: STARRY,
  bars: [proc('Eclipse', 'From Wrath: quicker Starfires', { stacks: 4, tuck: 'Starfire' }), every('Wrath'), onBoss('Moonfire'), onBoss('Insect Swarm'), FAERIE, proc('Clearcasting', 'Your next spell is free'), form('Moonkin Form', 'Red is time alive without it. Shown, not graded'), ELUNE, BEAST, POTION, RUNE, INNERVATE, BARKSKIN],
  marks: [
    kept('moonfire', 'Moonfire', 'Moonfire', 18, 0.4, 0.85, 6), kept('swarm', 'Insect Swarm', 'Insect Swarm', 18, 0.45, 0.88, 6),
    timely(12, 'Starfires on Eclipse', 0.5, 1, 'Cast Wrath first: Starfire needs a charge of Eclipse.'), busy(28, 0.55, 0.94), shared('faerie', WDW.LESS_ARMOR.name, WDW.LESS_ARMOR.spells, 4, 0.5, 0.97),
    big(16, [ELUNE, POTION]), innervate(4, true), opener(4, STARRY),
  ],
  medals: [['Stargazer', 'timely', 1, 'Every Starfire on Eclipse']],
});
const BEAR = WDW.BEAR_FORMS;
const bearing = (look) => (look.casts(['Maul', 'Lacerate', 'Swipe', 'Primal Bite']).length < 8 ? [] : cross(look.spans, look.up(BEAR, 'self', 'anyone')));
const lacerates = (look) => look.auras(['Lacerate'], 'boss', 'me');
const lacerated = (look, t) => Math.max(0, ...lacerates(look).filter((a) => a.from <= t && a.to >= t).map((a) => (a.steps.filter(([at]) => at <= t).at(-1) || [0, 1])[1]));
// Where Lacerate ran out on a living boss that this bear was on for the last while, as a bear,
// and so could have pressed it, with none of theirs on another boss: [{ t, stacks }].
const dropped = (look) => lacerates(look).filter((a) => {
  const boss = look.bosses.find((b) => b.guid === a.on), end = Math.min(look.detail.seconds, boss && boss.died !== undefined ? boss.died : Infinity);
  return a.to < end - 1.5 && length(cross(bearing(look), [[a.to - 6, a.to]])) >= 5
    && !lacerates(look).some((o) => o.on !== a.on && o.from < a.to && o.to > a.to - 6);
}).map((a) => ({ t: a.to, stacks: a.steps.at(-1)[1] }));
sheet('bear', 'Druid', ['Guardian', 'Feral'], 'Feral Bear', 'tank', {
  melee: true, short: 'Too little time as a bear to grade.',
  within: bearing,
  // A press hits for a fifth of the weapon more with every stack, so building up is only fine.
  strikes: strikes('Lacerate', 'Lacerates', (look, c, t) => { const n = lacerated(look, t); return { rank: n >= 5 ? 3 : 1, has: [`${n} of 5 stacks before it`] }; }),
  bars: [onBoss('Lacerate', { stacks: 5, presses: true, drops: dropped, holds: true }), own('Primal Bite', 6), { name: 'Maul', spells: ['Maul'], ticks: true }, every('Swipe', ['Swipe'], { optional: true }), DEMO, FAERIE, ELUNE, own('Damage Sigmoid', 300), INNERVATE, BARKSKIN, saved('Frenzied Regeneration', 180), POTION],
  marks: [
    { key: 'lacerate', name: 'Lacerate at 5 stacks', weight: 24, zero: 0.25, full: 0.92, show: percent,
      get(look, within) {
        const all = settled(within, 10), five = union(lacerates(look).flatMap((a) => a.steps.map(([t, n], i) => [t, (a.steps[i + 1] || [a.to])[0], n])).filter(([, , n]) => n >= 5));
        return length(all) ? { value: length(cross(five, all)) / length(all), fell: dropped(look) } : null;
      },
      fix: (m) => `Get Lacerate to 5 stacks and keep it there. It was at 5 for ${percent(m.value)} of the time.` + (m.fell.length ? ` It fell off at ${m.fell.slice(0, 3).map((d) => `${clock(d.t)} (${d.stacks})`).join(', ')}${m.fell.length > 3 ? ` and ${m.fell.length - 3} more` : ''}.` : '') },
    // In our logs a Lacerate at 5 stacks hits for 85% of a Primal Bite, at 15 rage to its 20, so
    // what counts is that one of them is pressed.
    rate('fill', 'Lacerates, Bites and Swipes', ['Lacerate', 'Swipe', 'Primal Bite'], 28, 14, 31, 'Never let a press go by: Lacerate, or Swipe at several.'),
    rate('bite', 'Primal Bites', 'Primal Bite', 5, 1.5, 6, 'A Primal Bite now and then is a little better than another Lacerate.', { only: knows('Primal Bite') }),
    rate('maul', 'Mauls', 'Maul', 18, 7, 20, 'Maul whenever you have 35 rage or more.', { only: tanked }),
    shared('demo', 'Demoralized', ['Demoralizing Shout', 'Demoralizing Roar'], 4, 0.2, 0.88), shared('faerie', WDW.LESS_ARMOR.name, WDW.LESS_ARMOR.spells, 8, 0.4, 0.97), big(8, [ELUNE, POTION]), innervate(4, true), bark(4),
  ],
  medals: [['Mauled', 'maul', 20, 'Twenty Mauls a minute or more']],
});
const NATURE = own("Nature's Swiftness", 180);
sheet('restodruid', 'Druid', 'Restoration', 'Restoration Druid', 'healer', {
  within: alive,
  bars: [{ name: 'Rejuvenation', spells: ['Rejuvenation'], ticks: true }, { name: 'Regrowth', spells: ['Regrowth'], ticks: true }, press('Swiftmend', 13), own('Wild Growth', 8), proc('Clearcasting', 'Your next spell is free: Wild Growth is the dearest'), onBoss('Insect Swarm', { optional: true }), FAERIE,
    INNERVATE, NATURE, SERENITY, KNOWLEDGE, BARKSKIN, POTION, RUNE],
  marks: [
    tending(60, 0.35, 0.78), reserves(12, [POTION]), innervate(8), pressed(8, NATURE), bark(4),
  ],
});

// ---------------------------------------------------------------------------
// Paladins
// ---------------------------------------------------------------------------

const SEALS = ['Command', 'Righteousness', 'Fury', 'Wisdom', 'Light', 'the Crusader', 'Justice'].map((s) => 'Seal of ' + s);
const JUDGED = WDW.JUDGED = ['Judgement of Wisdom', 'Judgement of the Crusader', 'Judgement of Light'];
// Judged by damage, not time: on whatever the raid is hitting, whichever judgement it is (Jack).
const judging = (weight, zero, full, by) => ({
  key: 'judged', name: 'Damage on a judged target', weight, zero, full, show: percent,
  get(look, within) {
    // A few seconds to get the first one up.
    const got = WDW.damageUnder(look.detail, JUDGED, { by: by === 'me' ? look.who : undefined, when: without(look.alive, [[0, 6]]) });
    return got.all && length(within) ? { value: got.share, missed: got.missed, all: got.all } : null;
  },
  fix: (m) => `Keep a judgement on whatever the raid is hitting: ${percent(1 - m.value)} of its damage went into something without ${by === 'me' ? 'one of yours' : 'one'}.` + (m.missed.length ? ` Most of that was on ${m.missed[0][0]}.` : ''),
});
const SEAL = { name: 'Seal up', on: 'self', spells: SEALS, each: true, named: ['Seals', 'seal'] };
const GROUND = own('Consecration', 8, { ground: true }), WRATH = { name: 'Hammer of Wrath', spells: ['Hammer of Wrath'], ticks: true, says: 'Under 20% health' };
const SEALED = (weight) => worn('seal', 'Seal up', SEALS, weight, 0.6, 0.98), JUDGES = rate('judgement', 'Judgements', 'Judgement', 18, 3.5, 7.4, ready('Judgement'));
const FAVOR = own('Divine Favor', 120);
sheet('retribution', 'Paladin', 'Retribution', 'Retribution Paladin', 'damage', {
  melee: true, strikes: strikes('Hammer of Wrath', 'Hammers of Wrath'),
  bars: [WRATH, press('Judgement', 8), SEAL, onSelf('Echo of Command', { proc: true, stacks: 3, says: 'From swings with Seal of Command up' }), press('Holy Strike', 10, { says: 'Six seconds for a Protection paladin' }), GROUND, own('Holy Shock', 10), onSelf('Vengeance', { stacks: 5 }), FAVOR, ELUNE, BREADTH, POTION],
  marks: [
    JUDGES, rate('strike', 'Holy Strikes', 'Holy Strike', 18, 2.8, 5.9, ready('Holy Strike')), rate('consecration', 'Consecrations', 'Consecration', 16, 2.2, 6.7, ready('Consecration')),
    SEALED(10), finish('Hammer of Wrath', 10, 1.5, 8.5), worn('vengeance', 'Vengeance', 'Vengeance', 6, 0.6, 0.97, { own: true }), judging(8, 0.3, 0.9),
    rate('shock', 'Holy Shocks', 'Holy Shock', 8, 2, 5.4, ready('Holy Shock'), { only: (look) => look.casts(['Holy Shock']).length >= 3 }), big(12, [FAVOR, ELUNE, POTION]),
  ],
  medals: [['Order in court', 'judgement', 7.4, 'A Judgement every time it was ready']],
});
sheet('paladintank', 'Paladin', 'Protection', 'Protection Paladin', 'tank', {
  melee: true, strikes: strikes('Judgement', 'Judgement hits', null, ['Judgement of Righteousness', 'Judgement of Fury', 'Judgement of Command']),
  bars: [press('Judgement', 8), SEAL, press('Holy Strike', 6), onSelf('Shieldsworn', { says: 'From Holy Strike: it sets off Holy Shield' }), own('Holy Shield', 10), GROUND, { ...WRATH, optional: true }, onSelf('Righteous Fury', { says: "Shown, not graded: it isn't always in the log" }), own('Swift Judgement', 60), saved("Templar's Bulwark", 280), ELUNE, POTION],
  marks: [
    rate('strike', 'Holy Strikes', 'Holy Strike', 18, 2.8, 6.2, ready('Holy Strike')), { ...JUDGES, full: 6.4 }, rate('consecration', 'Consecrations', 'Consecration', 16, 2.5, 6.5, 'Keep Consecration under the boss.'),
    rate('shield', 'Holy Shields', 'Holy Shield', 14, 2, 5.4, ready('Holy Shield'), { only: (look, kit) => tanked(look) && knows('Holy Shield')(look, kit) }), worn('shieldsworn', 'Shieldsworn', 'Shieldsworn', 10, 0.45, 0.85, { own: true }), SEALED(8),
    judging(8, 0.3, 0.9), big(12, [own('Swift Judgement', 60), POTION]),
  ],
  medals: [['Holy ground', 'consecration', 7, 'Consecration nearly every time it was ready']],
});
sheet('holypaladin', 'Paladin', 'Holy', 'Holy Paladin', 'healer', {
  within: alive,
  bars: [{ name: 'Flash of Light', spells: ['Flash of Light'], ticks: true }, { name: 'Holy Light', spells: ['Holy Light'], ticks: true }, proc('Infusion of Light', 'A quicker Holy Light', { tuck: 'Holy Light', loose: true }), own('Holy Shock', 10), own("Light's Vigil", 10), SEAL, FAVOR, SERENITY, KNOWLEDGE, POTION, RUNE],
  marks: [
    tending(60, 0.25, 0.54), judging(12, 0.1, 0.8, 'me'), reserves(25, [FAVOR, POTION]),
  ],
});

// ---------------------------------------------------------------------------
// Shamans
// ---------------------------------------------------------------------------

const FARSEER = own('Rage of the Farseer', 180), MASTERY = own('Lightning Mastery', 120), SHOCKED = (weight) => kept('flame', 'Flame Shock', 'Flame Shock', weight, 0.45, 0.93, 6);
// Windfury standing, whoever's it is: one is enough. Not asked of a shaman beside another who has it.
const STANDS = (weight) => ({
  key: 'windfury', name: 'Windfury Totem up', weight, zero: 0.3, full: 0.95, show: percent,
  get(look, within) {
    // The two can't stand together, so waiting for a hit that Grounding Totem then took is no gap.
    const waits = look.detail.totems.filter((x) => x.who === look.who && x.name === 'Grounding Totem').flatMap((x) => {
      const took = look.detail.soaks.filter((h) => h.who === look.who && h.into === x.name && h.t >= x.t && h.t <= x.to + 0.5).at(-1);
      return took ? [[x.t, Math.min(x.to, took.t + 2)]] : [];
    });
    const all = WDW.spans.without(settled(within, 6), union(waits)), auras = look.auras(['Windfury Totem'], 'raid', 'anyone');
    if (!length(all) || (!auras.some((a) => a.by === look.who) && auras.some((a) => a.by))) return null;
    const up = union(auras.map((a) => [a.from, a.to]));
    return { value: length(cross(up, all)) / length(all), hole: look.hole(up, all) };
  },
  fix: (m) => `Keep Windfury Totem standing. It was up ${percent(m.value)} of the time${m.hole ? `, and gone for ${Math.round(m.hole[1] - m.hole[0])} seconds from ${clock(m.hole[0])}` : ''}.`,
});
sheet('enhancement', 'Shaman', 'Enhancement', 'Enhancement Shaman', 'damage', {
  melee: true,
  strikes: { ...strikes('Lightning Bolt', 'Lightning Bolts', (look, c, t) => (c.t < 3 ? { rank: 3, has: ['the opener'] } : withBuff('Maelstrom Weapon', 5)(look, c, t))), low: true },
  // The charges are on each bolt, so they have no row of their own (Jack).
  bars: [{ name: 'Lightning Bolt', spells: ['Lightning Bolt'], ticks: true, charged: 'Maelstrom Weapon', says: 'The number is the charges of Maelstrom Weapon it was cast with: five make it instant' }, press('Stormstrike', 8), onBoss('Flame Shock'), press('Earth Shock', 5.5), press('Fire Nova', 6), onSelf('Flurry'), onSelf('Lightning Shield'), { name: 'Windfury Totem', on: 'raid', spells: ['Windfury Totem'], by: 'anyone', says: "Anyone's" },
    FARSEER, ELUNE, BREADTH, POTION, RUNE],
  marks: [
    STANDS(18), rate('stormstrike', 'Stormstrikes', 'Stormstrike', 20, 3.5, 7.2, ready('Stormstrike')), SHOCKED(12), rate('earth', 'Earth Shocks', 'Earth Shock', 14, 2, 6.7, 'Earth Shock whenever Flame Shock is up and shocks are ready.'),
    rate('nova', 'Fire Novas', 'Fire Nova', 12, 1.8, 7.5, 'Fire Nova needs a fire totem down: keep one, and press it more.'), rate('bolt', 'Maelstrom bolts', 'Lightning Bolt', 10, 1.5, 4.2, 'Every five Maelstrom are an instant Lightning Bolt.'),
    timely(8, 'Bolts at 5 Maelstrom', 0.5, 1, 'Wait for the fifth stack of Maelstrom Weapon.'), worn('shield', 'Lightning Shield', 'Lightning Shield', 4, 0.3, 0.95), big(14, [FARSEER, ELUNE, POTION]),
  ],
  medals: [['Thunderstruck', 'stormstrike', 7.2, 'Stormstrike nearly every time it was ready']],
});
sheet('elemental', 'Shaman', 'Elemental', 'Elemental Shaman', 'damage', {
  within: casting,
  strikes: strikes('Chain Lightning', 'Chain Lightnings'),
  bars: [every('Lightning Bolt'), onBoss('Flame Shock'), proc('Clearcasting', 'A free spell: Chain Lightning in a long fight'), { name: 'Chain Lightning', spells: ['Chain Lightning'], ticks: true, says: 'Shown for its own sake: in a long fight it costs a lot of mana' }, own('Fire Nova', 6),
    MASTERY, saved('Mana Tide Totem', 300), ELUNE, BEAST, WEAKNESSES, POTION, RUNE],
  marks: [
    SHOCKED(22), busy(32, 0.5, 0.92), rate('bolts', 'Lightning Bolts and Chains', ['Lightning Bolt', 'Chain Lightning'], 26, 10, 24.5, 'Lightning Bolt is the filler for everything: cast it more.'), big(20, [MASTERY, ELUNE, POTION]),
  ],
  medals: [['Slow burn', 'flame', 0.93, 'Flame Shock hardly ever fell off']],
});
sheet('restoshaman', 'Shaman', 'Restoration', 'Restoration Shaman', 'healer', {
  within: alive,
  bars: [press('Riptide', 8, { lasts: [] }), { name: 'Chain Heal', spells: ['Chain Heal'], ticks: true }, { name: 'Healing Wave', spells: ['Healing Wave', 'Lesser Healing Wave'], ticks: true, says: 'Lesser ones too' }, onSelf('Water Shield'),
    own('Mana Tide Totem', 300, { window: 12 }), NATURE, SERENITY, KNOWLEDGE, POTION, RUNE],
  marks: [
    tending(60, 0.35, 0.7), ownBuff('water', 'Water Shield', 8, 0.3, 0.7), reserves(18, [own('Mana Tide Totem', 300), POTION]), pressed(8, NATURE),
  ],
});

WDW.SHEETS.push(...sheets);
// Any druid may stop for one. Only shown where they did, and never graded.
const AREAS = { Druid: ['Hurricane'], Hunter: ['Volley', 'Explosive Trap'], Mage: ['Blizzard', 'Flamestrike', 'Arcane Explosion', 'Cone of Cold', 'Blast Wave', 'Frost Nova'], Paladin: ['Holy Wrath'], Priest: ['Holy Nova'], Warlock: ['Rain of Fire', 'Hellfire'] };
for (const s of WDW.SHEETS) for (const name of [...(AREAS[s.className] || []), 'Cloud of Chained Essence']) s.bars.push({ name, spells: [name], ground: true, optional: true });
for (const s of WDW.SHEETS) if (s.className === 'Hunter') s.bars.push({ name: 'Frost Trap', spells: ['Frost Trap'], ground: true, optional: true, ice: true }, ...(s.key === 'survival' ? [] : [onBoss('Immolation Trap', { optional: true })]));
// What hits everything around as part of the usual rotation: as tall as the enemies hit (Jack).
for (const s of WDW.SHEETS) {
  if (['fury', 'arms'].includes(s.key)) s.bars.push({ name: 'Thunder Clap', spells: ['Thunder Clap'], ticks: true, optional: true });
  if (s.key === 'warriortank') s.bars.push({ name: 'Whirlwind', spells: ['Whirlwind'], ticks: true, optional: true });
  if (s.key === 'enhancement') s.bars.push({ name: 'Chain Lightning', spells: ['Chain Lightning'], ticks: true, optional: true });
  for (const bar of s.bars) if (!bar.on && ['Whirlwind', 'Cleave', 'Swipe', 'Fire Nova', 'Chain Lightning', 'Thunder Clap'].some((name) => bar.spells.includes(name))) bar.crowd = true;
}
// Area damage that did at least as much as their single target is good play (Jack), so nothing
// else is asked for meanwhile. The cat has its own way of saying so (sheets.js).
for (const s of WDW.SHEETS) if (AREAS[s.className] && s.role === 'damage' && s.key !== 'cat') {
  const all = s.whole = s.within || ((look) => look.spans);
  s.within = (look) => without(all(look), WDW.worthIt(look));
}
// Everything taken off somebody, by whoever can: shown in a fight where they did, never graded.
for (const s of WDW.SHEETS) if (['Druid', 'Priest', 'Paladin', 'Shaman', 'Mage'].includes(s.className)) s.bars.push({ name: 'Dispels', spells: WDW.DISPELS, cures: true, optional: true });

for (const s of WDW.SHEETS) s.marks = [...s.marks, WDW.spiltMana(5)];

// ---------------------------------------------------------------------------
// Big damage cooldowns pressed together, for everyone who does damage
// ---------------------------------------------------------------------------

// Each with how long it lasts. Trinkets that lock each other out can't go together.
const STACK = [['Death Wish', 30], ['Recklessness', 15], ["Elune's Light", 15], ['Eureka!', 8], ['Rapid Fire', 15], ['Bestial Wrath', 18], ['Rage of the Farseer', 25],
  ['Lightning Mastery', 15], ['Blade Flurry', 15], ['Adrenaline Rush', 15], ['Arcane Power', 15], ['Combustion', 12], ['Eye of the Beast', 20], ['Analyzing Weaknesses', 20], ["Blackhand's Breadth", 20]]
  .map(([name, lasts]) => ({ name, lasts, spells: [name], cooldown: (WDW.COOLDOWNS.find((c) => c.name === name) || { cooldown: 180 }).cooldown }));
const DRUNK = { name: 'Combat potion', lasts: 30, spells: WDW.combatPotions, cooldown: WDW.POTION_SECONDS, shared: WDW.potionSpells };
// It is the pet alone that hits harder, and what gives its hunter critical strikes gives the pet
// none (25% with Elune's Light and 26% without in our logs). Rapid Fire speeds up both.
const PET = 'Bestial Wrath', FOR_PETS = ['Rapid Fire'];
const WASTED = WDW.SURE.find((s) => s.name === 'Recklessness').wastes;
const APART = { Recklessness: WASTED, ...Object.fromEntries(WASTED.map((n) => [n, ['Recklessness']])) };
// Gone once its charges are used, which can be at once: its full time counts, or a potion right after it was "apart".
const SPENT = ['Analyzing Weaknesses'];
const LOCKED = ['Eye of the Beast', 'Analyzing Weaknesses'];
// Waiting longer than this for the other one isn't asked of anybody.
const PATIENCE = 30;

// A Blade Flurry with a second enemy to hit does close to double their usual damage a second, and
// is well spent on its own (Jack). In nine logs this many times is what sets those apart: on one
// target it mostly stays under a time and a half.
const DOUBLED = 1.7;
WDW.flurried = function (look, t) {
  const spans = (look.flurries = look.flurries || look.casts(['Blade Flurry']).filter((c) => c.t >= 0).map((c) => {
    const aura = look.auras(['Blade Flurry'], 'self', 'me').find((a) => Math.abs(a.from - c.t) < 1.5);
    return [c.t, Math.min(look.detail.seconds, aura ? aura.to : c.t + 15)];
  })), mine = spans.find(([from]) => Math.abs(from - t) < 0.1), usual = mine && WDW.rateOver(look, without(look.spans, spans));
  if (!usual || mine[1] - mine[0] < 5) return null;
  const rate = WDW.rateOver(look, [mine]);
  return { rate, usual, times: rate / usual, big: rate >= usual * DOUBLED };
};

// Every two they pressed in the fight, a press of the one used less against the nearest of the
// other: how much of the shorter one the two shared. Apart only counts where they could have
// gone together: the later one was ready when the earlier was pressed, or the earlier could
// have waited a little without costing a use. The longer a cooldown is, the more it matters what it was pressed with.
WDW.stacking = function (look) {
  const all = [...STACK, DRUNK].map((c) => {
    const u = look.uses(c.spells, c.cooldown, [], c.shared);
    const presses = u.casts.map((p) => {
      const name = look.name(p.spell), aura = [...look.auras([name], 'self', 'anyone'), ...look.auras([name], 'boss', 'me')].find((a) => Math.abs(a.from - p.t) < 1.5);
      return { t: p.t, to: Math.min(look.detail.seconds, aura && !SPENT.includes(name) ? Math.max(aura.to, p.t + 1) : p.t + c.lasts) };
    }).filter((p) => p.to > 3);
    return { ...c, presses, ready: u.ready };
  }).filter((c) => c.presses.length);
  // With the other trinket of a locked pair already there, this one couldn't be.
  const instead = (name, t) => LOCKED.includes(name) && all.some((c) => c.name !== name && LOCKED.includes(c.name) && c.presses.some((p) => Math.abs(p.t - t) < 30));
  const pairs = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const [few, more] = [all[i], all[j]].sort((a, b) => a.presses.length - b.presses.length || b.cooldown - a.cooldown);
    if (LOCKED.includes(few.name) && LOCKED.includes(more.name)) continue;
    // Every hit is critical under Recklessness, so what gives critical strikes belongs beside
    // it, not in it (Jack), and whatever went with the one couldn't go with the other. Death Wish
    // is Recklessness's first.
    const [one, other] = [few, more].map((c) => APART[c.name] || []), burst = [few, more].every((c) => c.name === 'Recklessness' || c.name === 'Death Wish');
    if (one.includes(more.name)) continue;
    const elsewhere = (names, p) => !burst && all.some((c) => names.includes(c.name) && c.presses.some((x) => Math.min(x.to, p.to) > Math.max(x.t, p.t)));
    if ([few, more].some((c) => c.name === PET) && ![few, more].some((c) => FOR_PETS.includes(c.name))) continue;
    const taken = new Set();
    for (const a of few.presses) {
      const shared = (b) => Math.min(a.to, b.to) - Math.max(a.t, b.t);
      const b = more.presses.filter((p) => !taken.has(p)).sort((x, y) => Math.max(0, shared(y)) - Math.max(0, shared(x)) || Math.abs(x.t - a.t) - Math.abs(y.t - a.t))[0];
      const share = Math.max(0, Math.min(1, shared(b) / Math.min(a.to - a.t, b.to - b.t, few.lasts, more.lasts) / 0.85));
      if (share > 0) taken.add(b);
      const [early, late, first, second] = a.t <= b.t ? [a, b, few, more] : [b, a, more, few];
      const next = first.presses.find((p) => p.t > early.t);
      const sooner = second.ready.some(([from, to]) => from <= early.t + 3 && to >= late.t - 1);
      const later = late.t - early.t <= PATIENCE && (!next || next.t >= late.t + first.cooldown);
      if (share < 1 && ((!sooner && !later) || elsewhere(one, b) || elsewhere(other, a) || instead(few.name, b.t) || instead(more.name, a.t))) continue;
      const spent = share < 1 && [[few, a], [more, b]].some(([c, p]) => c.name === 'Blade Flurry' && (WDW.flurried(look, p.t) || {}).big);
      // Pressed while a cat was tanking as a bear, it was for that.
      if (share < 1 && WDW.catTanking(look, [a.t, b.t])) continue;
      pairs.push({ weight: Math.max(few.cooldown, more.cooldown), share: spent ? 1 : share, presses: [[first.name, early.t], [second.name, late.t]] });
    }
  }
  return pairs;
};
const stacked = (weight) => ({
  key: 'stacked', name: 'Big cooldowns together', weight, zero: 0.3, full: 0.95, show: percent,
  get(look) {
    const pairs = WDW.stacking(look), sum = (of) => pairs.reduce((n, p) => n + of(p), 0);
    return pairs.length ? { value: sum((p) => p.weight * p.share) / sum((p) => p.weight), pairs } : null;
  },
  // The press that went most against the rest, with what it should have gone with.
  fix(m) {
    const apart = m.pairs.filter((p) => p.share < 0.7), by = new Map();
    for (const p of apart) p.presses.forEach(([name, t], i) => {
      const key = name + t, one = by.get(key) || by.set(key, { name, t, cost: 0, others: [] }).get(key);
      one.cost += p.weight * (1 - p.share);
      one.others.push(p.presses[1 - i]);
    });
    const worst = [...by.values()].sort((a, b) => b.cost - a.cost)[0];
    if (!worst) return 'Press your big cooldowns closer together, all within a few seconds.';
    const others = worst.others.sort((a, b) => a[1] - b[1]).slice(0, 3).map(([name, t]) => `${name} (${clock(t)})`);
    return `Press your big cooldowns together. ${worst.name} at ${clock(worst.t)} was apart from ${others.length > 1 ? others.slice(0, -1).join(', ') + ' and ' + others.at(-1) : others[0]}.`;
  },
});
// Full weight where the logs bear it out (Jack). In 336 top Hyjal kills, Fury warriors, Subtlety
// rogues and cats who pressed them together did 6 to 12% more damage than those who didn't. These
// did no more, with enough pulls to tell, so for them it counts a third. The rest, with too few
// pulls apart to say either way, keep the full weight.
const NO_MATTER = ['affliction', 'arcane', 'balance', 'enhancement', 'marksmanship', 'retribution', 'shadow'];
for (const s of WDW.SHEETS) if (s.role === 'damage') s.marks.push(stacked(NO_MATTER.includes(s.key) ? 6 : 18));

// Critical strikes given twice: only for those who pressed both in the fight.
const sure = (weight, name, from = "Elune's Light") => ({
  key: 'sure', name: `${name} apart from ${from}`, weight, zero: 0, full: 1, show: percent,
  get(look) {
    const all = WDW.clashes(look);
    // Each press once, whatever it wasted: keeping it out of one buff doesn't make up for another.
    const by = {};
    for (const x of all) by[x.t] = Math.min(1, (by[x.t] || 0) + x.share);
    const each = Object.values(by);
    return all.length ? { value: 1 - each.reduce((n, x) => n + x, 0) / each.length, clashes: all.filter((x) => x.late) } : null;
  },
  fix(m) {
    const x = [...m.clashes].sort((a, b) => b.share - a.share)[0];
    return `Keep ${name} and ${x ? x.buff : from} apart${x ? `, not together as at ${clock(Math.max(0, x.late.t))}` : ''}. ${x ? x.why : ''}.`;
  },
});
for (const s of WDW.SHEETS) if (s.role === 'damage') {
  if (s.className === 'Warrior') s.marks.push(sure(4, 'Recklessness', 'crit buffs'));
  if (s.className === 'Rogue') s.marks.push(sure(3, 'Cold Blood'));
}
for (const s of WDW.SHEETS) if (s.className === 'Paladin' && s.role === 'healer') s.marks.push(sure(3, 'Divine Favor'));

// ---------------------------------------------------------------------------
// A bar is the color of its ability's picture (spells.js). These have no picture, a gray one,
// or one too close to the bar beside it.
// ---------------------------------------------------------------------------

Object.assign(WDW.HUES, {
  // Warrior
  Rend: '#a3201c', 'Death Wish': '#c2371b', Flurry: '#e0c36a', Recklessness: '#b23a36', Overpower: '#5b83c4', Bloodthrill: '#5b83c4', 'Shield Block': '#6d8aa1',
  'Shield Slam': '#a97f49', Revenge: '#b99c7c', 'Last Stand': '#b9762f',
  // Rogue
  Venom: '#6fae3c',
  // Druid, as a cat
  Shred: '#e8a552',
  // Hunter
  'Serpent Sting': '#6d9b35', 'Quick Shots': '#69b0c4', 'Bestial Wrath': '#a84049', 'Rapid Fire': '#c41c1c', Intimidation: '#857a74',
  // Mage
  'Presence of Mind': '#4a78b8', Pyroblast: '#d95a1a', 'Heating Up': '#f0a03a', 'Fire Blast': '#dd7f2e', Combustion: '#e8512a', 'Frigid Power': '#7cc4e8',
  'Fingers of Frost': '#a5d4ee',
  // Warlock
  'Shadow Trance': '#8f6bd0', 'Demonic Sacrifice': '#57979e', 'Amplify Curse': '#4f8488', 'Demonic Brand': '#b04a30', 'Shadow and Flame': '#c06ab0',
  // Priest
  'Shadow Word: Death': '#c02a18', Penance: '#d8d264', 'Prayer of Mending': '#b8a34a', 'Prayer of Healing': '#ecd977', 'Pain Suppression': '#c9cfe0',
  // Druid
  Hurricane: '#6fa3d8', Eclipse: '#d9b34a', 'Primal Bite': '#c73a26', 'Frenzied Regeneration': '#8e4030', "Nature's Swiftness": '#3f7ba6',
  // Paladin
  'Echo of Command': '#dba04a', Vengeance: '#e6c84e', Consecration: '#d08024', 'Holy Strike': '#c8c0a0', 'Holy Shock': '#eaa67a', 'Infusion of Light': '#e8c0a0',
  'Divine Favor': '#c08238', Shieldsworn: '#d9bc58', 'Holy Shield': '#dc8c34', 'Flash of Light': '#e6b070', 'Holy Light': '#ebca68',
  // Shaman
  'Earth Shock': '#b8982a', 'Maelstrom Weapon': '#6f8fe0', 'Windfury Totem': '#5a68c8', 'Mana Spring Totem': '#4a9fd0', 'Magma Totem': '#d9502c', 'Fire Nova': '#d9a01c', 'Chain Lightning': '#3f7cc8',
  // What anybody can have
  'Analyzing Weaknesses': '#e2a070', Serenity: '#48acc0',
});

})(globalThis.WDW = globalThis.WDW || {});
