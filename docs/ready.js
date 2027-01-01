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
  mana: ['Mana regeneration', { 1250948: 1, 24363: 0.8, 1250944: 0.5, 1250942: 0.2 }],
  // Health and mana both, a little of each. It goes with Mageblood, not instead of it.
  regen: ['Regeneration', { 1250932: 1 }],
  holy: ['Holy damage', { 1310077: 1 }],
  health: ['Health elixir', { 1250931: 1, 1250920: 1, 1250928: 0.5, 3593: 0.3, 2378: 0.2 }],
  armor: ['Armor', { 1250920: 1, 11348: 0.9, 11349: 0.5, 12175: 0.5, 8095: 0.4, 8094: 0.3, 673: 0.2, 8091: 0.1 }],
  rum: ['Alcohol', { 25804: 1, 22789: 0.7, 25722: 0.7, 22790: 0.4 }],
};
// Nice to have, never missed: each one somebody had on adds to their share, past 100%.
const BONUS = [5665, 15852, 10667, 10668, 10669, 10692, 10693, 11371, 16325, 16326];
const CHILI = 15852, BONUS_SHARE = 0.02;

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
// Mana back is worth having for everyone who runs on it; healers have it above.
const MANA = { beastmastery: 8, marksmanship: 8, survival: 5, arcane: 8, fire: 8, frost: 8, affliction: 6, demonology: 6, destruction: 6, shadow: 8, balance: 8, elemental: 8, enhancement: 6, retribution: 5, paladintank: 5 };
for (const key in MANA) WANTS[key] = [...WANTS[key], ['mana', MANA[key]]];
// Counts like the rest for whoever has it on, and nobody is told they lack it.
const EXTRA = [['mana', 4], ['regen', 4]];
// Both hands want a stone.
const TWO_HANDED_OUT = ['subtlety', 'combat', 'assassination', 'fury'];
const MAIN = 15, OFF = 16;

// Where a raid usually is: ready to this share moves no grade. Everything on adds MOST_UP
// points, nothing at all takes MOST_DOWN. Bonuses go on along the same line, to TOP.
const USUAL = 0.75, MOST_UP = 5, MOST_DOWN = 10, TOP = 6;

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
  const used = new Set(), places = [...wants, ...EXTRA.filter(([place]) => !wants.some((w) => w[0] === place) && Object.keys(PLACES[place][1]).some((s) => on.has(+s)))].map(([place, weight, name, fills]) => {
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
  // No log shows a chili being eaten or worn, only its fire on whoever they hit.
  if (((detail.tally[who] || {}).damage || {})['Dragonbreath Chili']) on.add(CHILI);
  const bonus = BONUS.filter((s) => on.has(s) && !used.has(s));
  bonus.forEach((s) => used.add(s));
  const share = base + bonus.length * BONUS_SHARE;
  const made = { share, bonus, on: [...on].filter((s) => WDW.SPELLS[s]), stones: [stone(MAIN), stone(OFF)].filter(Boolean), points: Math.min(TOP, share >= USUAL ? (share - USUAL) / (1 - USUAL) * MOST_UP : (share - USUAL) / USUAL * MOST_DOWN), places,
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

const stateOf = (p) => (p.extra ? 'extra' : p.bonus ? (p.had.length ? 'bonus' : 'spare') : p.unseen ? 'unseen' : p.worth >= 0.95 ? 'full' : p.worth ? 'some' : 'none');
const bestOf = (p) => either([...new Set(p.best.map(nameOf))].slice(0, 3));
// The bonuses that would suit a spec, first choice of each kind first: any Blasted Lands one will do.
const BLASTED = [10667, 10668, 10669, 10692, 10693];
const suits = (sheet) => { const wants = WANTS[sheet.key]; return sheet.role === 'healer' || (sheet.role !== 'tank' && !sheet.melee && wants !== hunter) ? [10692]
  : wants === hunter ? [5665, 10669] : [5665, CHILI, sheet.role === 'tank' ? 10668 : wants === agile ? 10669 : 10667]; };
const spare = (sheet, ready) => suits(sheet).filter((s) => !ready.bonus.some((had) => had === s || (BLASTED.includes(s) && BLASTED.includes(had))))
  .map((s) => ({ bonus: true, name: nameOf(s), had: [], best: [s], weight: 0 }));
// The best they had on, then bonuses, then what has a better choice, then what is missing.
const ORDER = ['full', 'bonus', 'some', 'none', 'spare', 'unseen', 'extra'];
// One drink that fills two places is one icon, as weak as the weaker of the two.
function joined(places) {
  const by = new Map(), out = [];
  for (const p of places) {
    const key = p.had.length && p.place !== 'weapon' ? p.had[0] : p.place, first = by.get(key);
    if (!first) { by.set(key, { ...p, parts: [p] }); out.push(key); continue; }
    first.parts.push(p);
    first.name = `${first.name} and ${p.name.toLowerCase()}`;
    first.weight += p.weight;
    first.worth = Math.min(first.worth, p.worth);
  }
  return out.map((key) => by.get(key));
}
const inOrder = (ready, more = []) => [...joined(ready.places), ...more, ...ready.bonus.map((s) => ({ bonus: true, name: nameOf(s), had: [s], best: [], weight: 0 }))]
  .sort((a, b) => ORDER.indexOf(stateOf(a)) - ORDER.indexOf(stateOf(b)) || b.weight - a.weight);
function says(p) {
  const had = [...new Set(p.had.map(nameOf))].join(' and ');
  if (p.parts && p.parts.length > 1) { const lacking = p.parts.filter((o) => o.worth < 0.95); return `${nameOf(p.had[0])}, counted for both. ` + (lacking.length ? lacking.map((o) => `Better for ${o.name.toLowerCase()}: ${bestOf(o)}`).join('. ') : 'As good as it gets'); }
  if (p.extra) return 'Also on. It changes neither the share nor the grade';
  if (p.bonus && !p.had.length) return p.best[0] === CHILI ? 'A bonus worth 2% more. None of its fire is in the log for this fight' : 'A bonus worth 2% more. Going without costs nothing';
  if (p.bonus) return p.had[0] === CHILI ? 'A bonus, worth 2% more. Known by its fire during the fight, since no log shows it being eaten' : 'A bonus, worth 2% more, and never held against anyone without it';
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
  const missed = spare(sheet, ready), also = [...new Map(ready.also.map((s) => [nameOf(s), s])).values()].map((s) => ({ extra: true, name: nameOf(s), had: [s], best: [], weight: 0 }));
  // What each of them added, as the other rows say it (worth.js); blank where nobody can say
  const worth = WDW.worth && sheet.role !== 'healer' ? WDW.worth(WDW.look(detail, who), sheet) : null, rate = (n) => (n >= 9.95 ? String(Math.round(n)) : n.toFixed(1)); let sum = 0;
  const gave = (p) => { const q = worth && p.had.length ? worth.worn(p.had) : null; if (!q) return ''; sum += q.dps; const e = el('small', 'gave guess', `~${rate(q.dps)} dps`); WDW.tip(e, { name: `${[...new Set(p.had.map(nameOf))].join(' and ')}: about ${rate(q.dps)} DPS`, line: `${q.line}. An estimate, and already in the abilities' own numbers, so don't add it to them` }); return e; };
  const note = (p) => (p.extra ? 'Also on' : p.bonus ? (p.had.length ? 'Bonus' : 'Bonus, not on') : p.unseen ? "Can't tell" : p.had.length ? [...new Set(p.had.map(nameOf))].join(' and ') : 'Missing');
  const item = (p) => el('li', stateOf(p), face(p, 30), el('span', '', el('b', '', p.name), el('span', 'note', note(p), ' ', gave(p))));
  // With none of several on, one stands for them all until it is pressed.
  const folded = missed.length > 1 && missed.length === suits(sheet).length, rows = inOrder(ready, [...(folded ? [{ ...missed[0], fold: true }] : missed), ...also]);
  const head = el('h5', '', 'Ready at the pull ', el('b', over(ready.share), percent(ready.share)), el('span', 'worth ' + (Math.round(ready.points) < 0 ? 'down' : 'up'), `${signed(ready.points)} on the grade`));
  const box = el('div', 'ready', head,
    el('ul', '', ...rows.map((p) => {
      if (!p.fold) return item(p);
      const icon = WDW.SPELLS[p.best[0]], button = el('button', 'fold', el('span', 'ready-icon spare', WDW.picture(icon[2], icon[1], 30)), el('span', '', el('b', '', `${missed.length} bonus items`), el('span', 'note', 'None on. Show them')));
      button.type = 'button';
      const row = el('li', 'spare', button);
      button.addEventListener('click', () => row.replaceWith(...missed.map(item)));
      return row;
    })));
  if (sum) { const all = el('small', 'gave guess', `~${rate(sum)} dps in all`); WDW.tip(all, { name: `About ${rate(sum)} DPS from what was on at the pull`, line: "All the estimates below added up. Already in the abilities' own numbers" }); head.append(all); }
  return [box];
};

// What it all cost: each thing they had on, and a stone or oil for each weapon.
function worthOf(ready) {
  const list = [...ready.on, ...ready.stones].map((s) => ({ name: nameOf(s), cost: WDW.useCost(WDW.SPELLS[s][0]) })).sort((a, b) => (b.cost || 0) - (a.cost || 0));
  const total = list.reduce((sum, i) => sum + (i.cost || 0), 0), box = el('div', 'gold', WDW.money(total));
  WDW.tip(box, { name: 'On at the pull', about: 'What it costs to have all this on, not what the fight used up',
    draw: () => [el('div', 'list', ...list.flatMap((i) => [el('span', '', i.name), i.cost ? WDW.money(i.cost) : el('span', '', i.cost === 0 ? 'free' : 'no price')]))] });
  return box;
}

// Everybody at one pull, the readiest first.
WDW.readySection = function (graded, detail) {
  const all = graded.map((r) => ({ ...r, ready: WDW.readyAt(r.sheet, detail, r.who) })).filter((r) => r.ready && WDW.look(detail, r.who).mine.length)
    // A druid is here once, as what suits what they brought.
    .sort((a, b) => b.ready.share - a.ready.share).filter((r, i, list) => list.findIndex((o) => o.who === r.who) === i);
  if (!all.length) return null;
  return el('section', 'graded wide', el('h5', '', 'Ready at the pull'), el('div', 'ready-rows',
    ...all.map((r) => el('div', 'ready-row', WDW.pieces.named(r.who), el('div', 'share ' + over(r.ready.share), percent(r.ready.share)), worthOf(r.ready), el('div', 'ready-icons', ...inOrder(r.ready).filter((p) => !p.unseen).map((p) => face(p, 26)))))),
    el('p', 'note', 'What everyone had on themselves as the fight began: flask, food, elixirs and weapon, against the best for their spec. Green is the best there is, pink a bonus that can take it past 100%, yellow has a better choice and dim is missing; hover for which. It moves their grade a little.'));
};
})(globalThis.WDW = globalThis.WDW || {});
