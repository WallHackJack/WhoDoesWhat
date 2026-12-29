// What each raider had on themselves as a fight began: flask, food, elixirs, and the stone
// or oil on their weapon, beside the best they could have had for their spec. It moves
// their grade a little up or down (lanes.js) and has a place on every fight's page.
//
// Only what people drink, eat or rub on for themselves counts: buffs from others are the
// raid's doing. The log lists what is worn at each pull, but never a few (WDW.UNLISTED):
// where one of those could have been on unseen, it isn't counted either way.
//
// What each spec wants follows the addon's own Buff Checklist (Data.lua's StatElixirWants)
// and Wowhead's Forever guides. How much each is worth beside the others is our guess, by
// how much of its stat it gives (tips.js) and how much that stat does for the spec.
(function (WDW) {
'use strict';

const { el, percent } = WDW;

const NATURAL = { 1293741: 1, 1293740: 1, 1293742: 1, 1293743: 1 };
const FEAST = { 1225782: 1 }, SOME = { 1294007: 0.3, 19705: 0.3, 24870: 0.3, 18125: 0.4, 18141: 0.4, 1319311: 0.4, 1249926: 0.4, 1248406: 0.5, 1248421: 0.3, 1249927: 0.3, 1249520: 0.3, 1249519: 0.3, 1248420: 0.3, 1248422: 0.3, 1249523: 0.4, 25661: 0.5 };
const eat = (best) => ({ ...SOME, ...FEAST, ...best });
const STONES = { 22756: 1, 16138: 0.8, 16622: 0.8, 9900: 0.6, 9903: 0.6, 28891: 0.6, 3594: 0.5, 3595: 0.5, 2830: 0.4, 3114: 0.4, 2829: 0.3, 3113: 0.3, 2828: 0.2, 3112: 0.2 };
const OILS = { 25121: 1, 25122: 1, 25119: 0.7, 28898: 0.6, 25117: 0.4, 25123: 0.4, 25120: 0.3, 25118: 0.2 };

// Each place there is for one buff: its name, and what fills it, by use-spell, best first,
// 1 being as good as it gets. A place may be filled by the same drink as another one.
const PLACES = {
  // Two percent crit; only one of them works at a time.
  crit: ['Crit elixir', { 17538: 1, 1250986: 1, 1250940: 1, 1250941: 1, 1250981: 1 }],
  agility: ['Agility', { 17538: 1, 11334: 1, 1250918: 1, 1250985: 0.7, 12174: 0.7, 11328: 0.6, 8117: 0.5, 3160: 0.3, 8116: 0.3, 8115: 0.2 }],
  strength: ['Strength', { 16323: 1, 11405: 0.9, 1250986: 0.9, 17537: 0.7, 1250985: 0.7, 12179: 0.6, 8120: 0.5, 1250984: 0.4, 8119: 0.3, 2367: 0.2, 8118: 0.2 }],
  power: ['Attack power', { 17038: 1, 16329: 1 }],
  spell: ['Spell damage', { 17539: 1, 11390: 0.6, 1250971: 0.4, 1245244: 0.2 }],
  shadow: ['Shadow damage', { 11474: 1 }],
  fire: ['Fire damage', { 7844: 1 }],
  frost: ['Frost damage', { 21920: 1 }],
  nature: ['Nature damage', { 1250972: 1 }],
  healing: ['Healing elixir', { 1250926: 1, 1250925: 0.8, 1250924: 0.5, 1250922: 0.3 }],
  mana: ['Mana regeneration', { 1250948: 1, 24363: 0.8, 1250932: 0.8, 1250944: 0.5, 1250942: 0.2 }],
  holy: ['Holy damage', { 1310077: 1 }],
  health: ['Health elixir', { 1250931: 1, 1250920: 1, 1250928: 0.5, 3593: 0.3, 2378: 0.2 }],
  armor: ['Armor', { 1250920: 1, 11348: 0.9, 11349: 0.5, 12175: 0.5, 8095: 0.4, 8094: 0.3, 673: 0.2, 8091: 0.1 }],
  rum: ['Alcohol', { 25804: 1, 22789: 0.7, 25722: 0.7, 22790: 0.4 }],
};
// Nice to have, never missed: each one somebody had on adds to their share, past 100%.
const BONUS = [5665, 15852, 10667, 10668, 10669, 10692, 10693, 11371, 16325, 16326];
const CHILI = 15852, BONUS_SHARE = 0.05;

// Per kind of spec: [place, how much it matters], with what fills it where that differs.
const flask = (weight, fills) => ['flask', weight, 'Flask', fills], food = (weight, best) => ['food', weight, 'Food', eat(best)];
const weapon = (weight, fills) => ['weapon', weight, 'Weapon', fills];
const FIGHTER_FLASK = { ...NATURAL, 17626: 0.6, 17628: 0.2, 17627: 0.2, 17629: 0.2 }, CASTER_FLASK = { 17628: 1, ...Object.fromEntries(Object.keys(NATURAL).map((s) => [s, 0.4])), 17627: 0.4, 17626: 0.3, 17629: 0.2 };
const HEALER_FLASK = { 17627: 1, ...Object.fromEntries(Object.keys(NATURAL).map((s) => [s, 0.4])), 17626: 0.4, 17628: 0.3, 17629: 0.2 };
const HEALER_OILS = { 25120: 1, 25123: 1, 25121: 1, 25122: 1, 25119: 0.7, 25118: 0.5, 25117: 0.4 };
const AGILE = { 1248420: 1, 1225779: 1, 1249519: 1, 1249523: 0.9, 1248422: 0.8, 1225778: 0.9 }, STRONG = { 1248422: 1, 1225778: 1, 1249519: 1, 1248420: 0.9, 1225779: 0.9, 1249523: 0.9 };
const SPELL = { 1249520: 1, 1225780: 1, 1249523: 0.7, 1248421: 0.6 }, HEAL = { 1249927: 1, 1225780: 1, 1248421: 0.8, 1249926: 0.8 }, STURDY = { 1248406: 1, 25661: 1, 1319311: 0.9, 1248420: 0.8, 1225779: 0.9, 1248422: 0.8, 1225778: 0.9, 1249519: 0.6 };

const agile = [flask(10, FIGHTER_FLASK), food(14, AGILE), ['crit', 16], ['agility', 10], ['power', 14], ['strength', 10], weapon(14, STONES), ['health', 4], ['rum', 3]];
const strong = [flask(10, FIGHTER_FLASK), food(14, STRONG), ['crit', 16], ['strength', 14], ['power', 14], ['agility', 5], weapon(14, STONES), ['health', 4], ['rum', 3]];
const hunter = [flask(14, { ...FIGHTER_FLASK, 17627: 0.7 }), food(18, AGILE), ['crit', 18], ['agility', 14], weapon(10, { ...HEALER_OILS, ...STONES }), ['health', 4], ['rum', 3]];
const caster = (...schools) => [flask(26, CASTER_FLASK), food(16, SPELL), ['spell', 18], ...schools, ['crit', 12], weapon(14, OILS), ['health', 4], ['rum', 3]];
const healer = [flask(26, HEALER_FLASK), food(20, HEAL), ['healing', 12], ['mana', 14], weapon(18, HEALER_OILS), ['crit', 12], ['health', 5], ['rum', 3]];
// Spell and swing both.
const hybrid = (...schools) => [flask(18, { ...CASTER_FLASK, ...NATURAL }), food(14, { ...SPELL, ...STRONG, 1248421: 1 }), ['crit', 14], ['spell', 12], ...schools, ['power', 10], ['strength', 10], weapon(12, { ...OILS, ...STONES }), ['health', 4], ['rum', 3]];
const tank = [flask(16, { 17626: 1, ...Object.fromEntries(Object.keys(NATURAL).map((s) => [s, 0.8])), 17629: 0.3 }), food(14, STURDY), ['health', 14], ['armor', 14], ['crit', 10], ['strength', 8], ['power', 6], weapon(8, STONES), ['rum', 5]];
const WANTS = {
  subtlety: agile, combat: agile, assassination: agile, cat: agile, fury: strong, arms: strong,
  beastmastery: hunter, marksmanship: hunter, survival: agile,
  arcane: caster(['fire', 5]), fire: caster(['fire', 6]), frost: caster(['frost', 7]),
  affliction: caster(['shadow', 14]), demonology: caster(['shadow', 14]), destruction: caster(['shadow', 10], ['fire', 5]), shadow: caster(['shadow', 14]),
  balance: caster(['nature', 8]), elemental: caster(['nature', 14]),
  enhancement: hybrid(['nature', 6]), retribution: hybrid(['holy', 6]),
  warriortank: tank, bear: tank,
  discipline: healer, holypriest: healer, restodruid: healer, holypaladin: healer, restoshaman: healer,
  paladintank: [flask(18, { 17628: 1, 17626: 1, ...Object.fromEntries(Object.keys(NATURAL).map((s) => [s, 0.8])) }), food(14, { ...STURDY, 1249520: 1, 1225780: 1 }), ['health', 14], ['armor', 14], ['spell', 12], ['holy', 8], ['crit', 8], weapon(10, { ...OILS, 22756: 0.8, 16138: 0.6, 16622: 0.6 }), ['strength', 4], ['rum', 5]],
};
// Both hands want a stone.
const TWO_HANDED_OUT = ['subtlety', 'combat', 'assassination', 'fury'];
const MAIN = 15, OFF = 16;

// Where a raid usually is: ready to this share moves no grade. Everything on adds MOST_UP
// points, nothing at all takes MOST_DOWN. Bonuses go on along the same line, to TOP.
const USUAL = 0.75, MOST_UP = 5, MOST_DOWN = 10, TOP = 8;

const looked = new WeakMap();
// { share, points, places: [{ name, worth, weight, had: [spell], best: [spell], unseen }], also: [spell] }
// for one raider at one pull, or null where the log didn't list them or nobody knows the spec.
WDW.readyAt = function (sheet, detail, who) {
  const wants = WANTS[sheet.key], wore = detail.wore && detail.wore[who];
  if (!wants || !wore) return null;
  if (!looked.has(detail)) looked.set(detail, new Map());
  const known = looked.get(detail), key = sheet.key + ' ' + who;
  if (known.has(key)) return known.get(key);
  const on = new Set(wore);
  const gear = (detail.gear && detail.gear[who]) || [], stone = (slot) => WDW.ENCHANTS[(gear[slot] || [])[3]];
  const used = new Set(), places = wants.map(([place, weight, name, fills]) => {
    if (!fills) [name, fills] = PLACES[place];
    const order = Object.keys(fills).map(Number).sort((a, b) => fills[b] - fills[a]), best = order.filter((s) => fills[s] === 1 && WDW.SPELLS[s] && (place === 'food' || priced(s)));
    let had, worth;
    if (place === 'weapon') {
      const hands = TWO_HANDED_OUT.includes(sheet.key) && gear[OFF] && gear[OFF][0] ? [MAIN, OFF] : [MAIN];
      had = hands.map(stone).filter(Boolean);
      worth = hands.reduce((sum, hand) => sum + (fills[stone(hand)] || 0), 0) / hands.length;
    } else {
      had = order.filter((s) => on.has(s)).slice(0, 1);
      worth = had.length ? fills[had[0]] : 0;
    }
    had.forEach((s) => used.add(s));
    return { place, name, weight, worth, had, best, unseen: !had.length && place !== 'rum' && Object.keys(fills).some((s) => fills[s] >= 0.8 && WDW.mayHide(detail, +s)) };
  });
  const told = places.filter((p) => !p.unseen), all = told.reduce((sum, p) => sum + p.weight, 0);
  const base = told.reduce((sum, p) => sum + p.weight * p.worth, 0) / all;
  for (const p of places) p.short = p.unseen ? 0 : p.weight * (1 - p.worth) / all;
  // No log shows a chili being eaten or worn, only its fire on whoever they hit.
  if (((detail.tally[who] || {}).damage || {})['Dragonbreath Chili']) on.add(CHILI);
  const bonus = BONUS.filter((s) => on.has(s) && !used.has(s));
  bonus.forEach((s) => used.add(s));
  const share = base + bonus.length * BONUS_SHARE;
  const made = { share, bonus, points: Math.min(TOP, share >= USUAL ? (share - USUAL) / (1 - USUAL) * MOST_UP : (share - USUAL) / USUAL * MOST_DOWN), places,
    also: [...on].filter((s) => WDW.SPELLS[s] && !used.has(s)) };
  known.set(key, made);
  return made;
};
// Something nobody on the realm can buy isn't asked for.
const priced = (spell) => WDW.PRICES[WDW.SPELLS[spell][0]] !== undefined;

// ---------------------------------------------------------------------------
// On the page
// ---------------------------------------------------------------------------

const nameOf = (spell) => (WDW.FOOD_STAT[spell] ? WDW.FOOD_STAT[spell] + ' food' : WDW.SPELLS[spell] ? WDW.SPELLS[spell][1] : spell === 1225782 ? 'Raid feast' : 'Well Fed');
const either = (names) => (names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names.at(-1) : names[0]);
const signed = (points) => { const n = Math.round(points); return n > 0 ? '+' + n : n < 0 ? '−' + -n : '±0'; };
WDW.signed = signed;
// Bonuses took it past everything there is to have on.
const over = WDW.overFull = (share) => (Math.round(share * 100) > 100 ? 'over' : '');

const stateOf = (p) => (p.bonus ? 'bonus' : p.unseen ? 'unseen' : p.worth >= 0.95 ? 'full' : p.worth ? 'some' : 'none');
const bestOf = (p) => either([...new Set(p.best.map(nameOf))].slice(0, 3));
// The bonuses that would suit a spec (not chili, which the log can miss), any one of the Blasted Lands ones being enough.
const suits = (sheet) => (sheet.role === 'healer' ? [[10692, 10693]] : sheet.role === 'tank' ? [[5665], [11371], [10668, 10667, 10669]]
  : sheet.melee ? [[5665], agile === WANTS[sheet.key] ? [10669, 10667] : [10667, 10669]] : hunter === WANTS[sheet.key] ? [[5665], [10669]] : [[10692]]);
const BLASTED = [10667, 10668, 10669, 10692, 10693];
const spare = (sheet, ready) => suits(sheet).filter((list) => !ready.bonus.some((s) => list.includes(s) || (BLASTED.includes(s) && BLASTED.includes(list[0]))));
// The best they had on, then bonuses, then what has a better choice, then what is missing.
const ORDER = ['full', 'bonus', 'some', 'none', 'unseen'];
const inOrder = (ready) => [...ready.places, ...ready.bonus.map((s) => ({ bonus: true, name: nameOf(s), had: [s], best: [], weight: 0 }))]
  .sort((a, b) => ORDER.indexOf(stateOf(a)) - ORDER.indexOf(stateOf(b)) || b.weight - a.weight);
function says(p) {
  const had = [...new Set(p.had.map(nameOf))].join(' and ');
  if (p.bonus) return p.had[0] === CHILI ? 'A bonus, worth 5% more. Known by its fire during the fight, since no log shows it being eaten' : 'A bonus, worth 5% more, and never held against anyone without it';
  if (p.unseen) return "The log can't show whether one was on, so this isn't counted";
  if (!p.had.length) return `Nothing. Best: ${bestOf(p)}`;
  return p.worth >= 0.95 ? `${had}. As good as it gets` : p.place === 'weapon' && p.had.length === 1 && p.worth <= 0.5 ? `${had}, on one weapon or a weak one. Best: ${bestOf(p)}` : `${had}. Better: ${bestOf(p)}`;
}
function face(p, size) {
  const spell = p.had[0] || p.best[0], item = WDW.SPELLS[spell];
  const box = el('span', 'ready-icon ' + stateOf(p), item ? WDW.picture(item[2], item[1], size) : el('b', '', 'Fed'));
  WDW.tip(box, { item: p.had.length && item && !WDW.FOOD_STAT[spell] ? item[0] : 0, name: p.name, line: says(p) });
  return box;
}

// One raider at one pull, in full.
WDW.readyPanel = function (sheet, detail, who) {
  const ready = WDW.readyAt(sheet, detail, who);
  if (!ready) return [];
  const order = inOrder(ready);
  const short = [...ready.places].filter((p) => p.short * MOST_DOWN >= 0.3).sort((a, b) => b.short - a.short).slice(0, 3);
  return [el('div', 'ready', el('h5', '', 'Ready at the pull ', el('b', over(ready.share), percent(ready.share)), el('span', 'worth ' + (Math.round(ready.points) < 0 ? 'down' : 'up'), `${signed(ready.points)} on the grade`)),
    el('ul', '', ...order.map((p) => el('li', stateOf(p), face(p, 30), el('span', '', el('b', '', p.name), el('span', 'note', p.bonus ? 'Bonus' : p.unseen ? "Can't tell" : p.had.length ? [...new Set(p.had.map(nameOf))].join(' and ') : 'Nothing'))))),
    short.length ? el('p', 'note', 'Would add the most: ', short.map((p) => `${bestOf(p)}`).join('; ') + '.') : el('p', 'note', 'Nothing left to add.'),
    ...(spare(sheet, ready).length ? [el('p', 'note', `Not on, but a nice bonus: ${spare(sheet, ready).map((list) => nameOf(list[0])).join(', ')}.`)] : []),
    ...(ready.also.length ? [el('p', 'note', `Also on: ${[...new Set(ready.also.map(nameOf))].join(', ')}.`)] : []))];
};

// Everybody at one pull, the readiest first.
WDW.readySection = function (graded, detail) {
  const all = graded.map((r) => ({ ...r, ready: WDW.readyAt(r.sheet, detail, r.who) })).filter((r) => r.ready && WDW.look(detail, r.who).mine.length)
    // A druid is here once, as what suits what they brought.
    .sort((a, b) => b.ready.share - a.ready.share).filter((r, i, list) => list.findIndex((o) => o.who === r.who) === i);
  if (!all.length) return null;
  return el('section', 'graded wide', el('h5', '', 'Ready at the pull'), el('div', 'ready-rows',
    ...all.map((r) => el('div', 'ready-row', WDW.raiderLabel(r.who), el('div', 'share ' + over(r.ready.share), percent(r.ready.share)), el('div', 'worth ' + (Math.round(r.ready.points) < 0 ? 'down' : 'up'), signed(r.ready.points)), el('div', 'ready-icons', ...inOrder(r.ready).filter((p) => !p.unseen).map((p) => face(p, 26)))))),
    el('p', 'note', 'What everyone had on themselves as the fight began: flask, food, elixirs and weapon, against the best for their spec. Green is the best there is, pink a bonus that can take it past 100%, yellow has a better choice and dim is missing; hover for which. The points go on their grade.'));
};

// { share, of: 1 } for a row of pips, by fight.
WDW.readyShare = (sheet, detail, who) => { const r = WDW.readyAt(sheet, detail, who); return r && { share: r.share, of: 1, over: over(r.share) }; };
})(globalThis.WDW = globalThis.WDW || {});
