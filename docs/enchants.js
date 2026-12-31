// The Enchants tab: what is on every piece of every raider's gear, what has nothing on it,
// and what has something better. Out of the gear list the log writes for each raider as a
// boss fight begins; names and numbers are gear.js's.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;

// By the slot's place in the log's list. Nothing worth having goes on a shoulder yet, and a
// scope only matters to a hunter, so those are never missed on anyone else.
const SLOTS = [[0, 'Head'], [1, 'Neck'], [2, 'Shoulder'], [14, 'Back'], [4, 'Chest'], [8, 'Wrist'], [9, 'Hands'], [6, 'Legs'], [7, 'Feet'], [15, 'Weapon'], [16, 'Off hand'], [17, 'Ranged']];
const SHOULDER = 2, MAIN = 15, OFF = 16, RANGED = 17;

// What is as good as it gets for each kind of raider, the one to suggest first; all else is
// weaker. After the gear lists of the wowsims/forever simulators and Method's guide, and our
// own guess where they differ: anything either picks counts as best. Hands and backs out of
// Ahn'Qiraj are good on whoever has one, but nobody is pointed to them.
// 'w' is a one-hander in either hand, 't' a two-hander, 's' a shield, 'h' held in the off hand.
const [HASTE, SPEED, CRUSADER] = [931, 8737, 1900], POWERS = [2614, 2615, 2616, 7646, 7647, 8213];
const WANTS = {
  agile: { 0: [1508, 2543, 2585], 1: [904], 14: [7667], 4: [1891], 8: [7656], 9: [8206, HASTE, 2564], 6: [1508, 2543, 2585], 7: [SPEED, 1887], w: [CRUSADER, 2564], t: [2646, CRUSADER, 1896] },
  hunter: { 0: [1508, 2543, 2586], 1: [904], 14: [7667], 4: [1891], 8: [7656], 9: [8206, HASTE, 2564], 6: [1508, 2543, 2586], 7: [SPEED, 1887], w: [2564, CRUSADER, 803], t: [2646, CRUSADER], 17: [8720, 2523] },
  strong: { 0: [2543, 1506, 2583], 1: [856, 904], 14: [7667], 4: [1891], 8: [1885], 9: [2563], 6: [2543, 1506, 2583], 7: [1887, SPEED], w: [CRUSADER, 2563], t: [CRUSADER, 8215], s: [1704, 7664] },
  hybrid: { 0: [2543, 2544, 1506], 1: [856, 8218], 14: [7667], 4: [1891], 8: [7665, 1885], 9: [2563, 7646, 8213, HASTE], 6: [2543, 2544, 1506], 7: [1887, SPEED, 8492], w: [CRUSADER, 2563], t: [7662, CRUSADER, 8215], s: [7664] },
  caster: { 0: [2544, 2543, 2588, 2589], 1: [8218], 14: [1888, 2621], 4: [8492, 1891, 1893], 8: [7665], 9: [...POWERS, HASTE, 8492], 6: [2544, 2543, 2588, 2589], 7: [8492, SPEED], w: [2504, 8217, 2568], t: [7662], s: [7664], h: [7661, 7659] },
  healer: { 0: [2544, 2584, 2587, 2590, 2591], 1: [8219], 14: [1888, 2621], 4: [1891, 8492, 1893], 8: [2566, 2565], 9: [HASTE, 8492, 2617], 6: [2544, 2584, 2587, 2590, 2591], 7: [8492, 851, SPEED], w: [2505, 8216, 2567], t: [8212, 8216], s: [7664, 1890], h: [7661, 7660] },
  tank: { 0: [2545, 1507, 1503, 1506, 1508, 2543, 1504, 2583], 1: [925, 856, 904], 14: [7667, 1889, 1888, 2622], 4: [1891, 1892, 8719, 8490], 8: [1886, 8214, 1885, 7656], 9: [2563, 8207, 8206, 8719, 8490, HASTE, 2613], 6: [2545, 1507, 1503, 1506, 1508, 2543, 1504, 8719, 8490, 2583], 7: [929, 1887, 8719, 8490, SPEED], w: [CRUSADER, 8721, 2564, 2563], t: [CRUSADER, 8721, 2646, 1896], s: [1704, 7663, 1886, 863, 7664] },
};
// A paladin tank's threat is spells.
WANTS.holytank = { ...WANTS.tank, 0: [...WANTS.tank[0], 2544], 1: [...WANTS.tank[1], 8218], 4: [...WANTS.tank[4], 8492], 8: [...WANTS.tank[8], 7665], 9: [7646, ...WANTS.tank[9]], 6: [...WANTS.tank[6], 2544], 7: [...WANTS.tank[7], 8492], w: [...WANTS.tank.w, 2504] };
// The schools each caster would want on their hands.
const OWN_POWER = { Arcane: [7647], Elemental: [8213], Balance: [7647, 8213] };
const KINDS = {
  Rogue: 'agile', Hunter: 'hunter', Mage: 'caster', Warlock: 'caster',
  Warrior: { Protection: 'tank', '': 'strong' }, Paladin: { Holy: 'healer', Protection: 'holytank', '': 'hybrid' },
  Priest: { Shadow: 'caster', '': 'healer' }, Shaman: { Elemental: 'caster', Enhancement: 'hybrid', '': 'healer' },
  Druid: { Balance: 'caster', Feral: 'agile', Guardian: 'tank', '': 'healer' },
};
function wantsOf(className, spec) {
  const kind = KINDS[className], wants = WANTS[kind && kind.constructor === Object ? kind[spec] || kind[''] : kind];
  return wants && wants === WANTS.caster ? { ...wants, 9: OWN_POWER[spec] ? [...OWN_POWER[spec], HASTE] : [HASTE, 8492, ...POWERS] } : wants;
}

const placeOf = (slot, item) => (slot !== MAIN && slot !== OFF ? String(slot) : !item || item.kind === 'a' || item.kind === 'r' ? 'w' : item.kind);
// One number can be two enchants: 15 Agility is Superior Agility on gloves, Agility on a weapon.
function named(enchant, place) {
  const [short, full, names] = WDW.GEAR_ENCHANTS[enchant] || ['Unknown', `Enchant number ${enchant}, which this page doesn't know`, {}];
  const all = Object.keys(names);
  return { short, full, name: all.find((n) => names[n].includes(place)) || (place === 't' && all.find((n) => names[n].includes('w'))) || all[0] || 'Unknown enchant' };
}

// One slot of one raider: { item, enchant, state, better, others } or null for nothing worn.
// People change gear over a night: `others` is whatever else they wore there, `item` what they
// wore the most, and each with what was on it last.
function slotOf(sets, slot, wants, className) {
  const worn = new Map();
  for (const gear of sets) {
    const [id, , enchant] = gear[slot] || [];
    if (!id) continue;
    // Taken out and put in again it goes to the end, so ties are the later one's.
    const known = worn.get(id) || { id, pulls: 0 };
    worn.delete(id);
    worn.set(id, Object.assign(known, { enchant, pulls: known.pulls + 1 }));
  }
  const all = [...worn.values()].reverse().sort((a, b) => b.pulls - a.pulls).map(({ id, enchant, pulls }) => {
    const item = WDW.gearItem(id), place = placeOf(slot, item), best = (wants && wants[place]) || [];
    const optional = slot === SHOULDER || (slot === RANGED && className !== 'Hunter');
    const state = !enchant ? (optional ? 'free' : 'bare') : !best.length || best.includes(enchant) ? 'best' : 'weak';
    return { id, item, enchant, place, state, pulls, better: state === 'bare' || state === 'weak' ? best[0] : 0 };
  });
  return all.length ? { ...all[0], others: all.slice(1) } : null;
}

// Every raider's slots over these pulls: [{ who, slots: [slotOf or null], bare, weak, able }].
const enchantsOf = WDW.enchantsOf = function (result, pulls, only) {
  return Object.keys(result.classes).filter((who) => !only || who === only).map((who) => {
    const sets = pulls.map((p) => p.detail && p.detail.gear[who]).filter((g) => g && g.some((s) => s[0]));
    if (!sets.length) return null;
    const wants = wantsOf(result.classes[who], result.specs[who] || '');
    const slots = SLOTS.map(([slot]) => slotOf(sets, slot, wants, result.classes[who])), count = (state) => slots.filter((s) => s && s.state === state).length;
    return { who, slots, bare: count('bare'), weak: count('weak'), able: slots.filter((s) => s && s.state !== 'free').length };
  }).filter(Boolean);
};
// The names of a raider's slots with nothing on them, for the Stats tab.
WDW.bareSlots = (raider) => SLOTS.filter((_, i) => raider.slots[i] && raider.slots[i].state === 'bare').map(([, name]) => name);

WDW.enchantNamed = named;
// Shoulders and ranged weapons only where somebody has, or a hunter lacks, something there: [slot, name, place in a raider's slots].
const slotsShown = WDW.slotsShown = (raiders) => SLOTS.map((s, i) => [...s, i]).filter(([slot, , i]) => (slot !== SHOULDER && slot !== RANGED) || raiders.some((r) => r.slots[i] && (r.slots[i].enchant || r.slots[i].state === 'bare')));

WDW.mostToFix = (a, b) => b.bare - a.bare || b.weak - a.weak || WDW.displayName(a.who).localeCompare(WDW.displayName(b.who));

const QUALITY = ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee', '#ff8000'];
function cell(s, slotName, pulls) {
  if (!s || (s.state === 'free' && !s.others.some((o) => o.enchant))) return el('td', 'nothing');
  const on = s.enchant ? named(s.enchant, s.place) : null, better = s.better ? named(s.better, s.place) : null;
  const box = el('span', 'enchant ' + s.state, on ? on.short : s.state === 'free' ? '–' : 'None');
  const itemOf = (o) => { const b = el('b', '', o.item ? o.item.name : 'Unknown item'); b.style.color = QUALITY[o.item ? o.item.quality : 1]; return b; };
  const lines = [
    ...(on && on.full ? [['', on.full]] : []),
    ...(better ? [[s.state === 'bare' ? 'Could have ' : 'Better: ', `${better.name}${better.full ? ` (${better.full})` : ''}`]] : []),
    ...s.others.map((o) => [o.enchant ? '' : 'No enchant ', `${o.enchant ? named(o.enchant, o.place).name + ' ' : ''}on `, o, `, worn at ${o.pulls} of ${pulls} pulls`]),
  ];
  WDW.tip(box, { name: on ? on.name : 'No enchant',
    line: [`${slotName}: ${s.item ? s.item.name : 'unknown item'}`, ...lines.map((l) => l.map((x) => (typeof x === 'string' ? x : x.item ? x.item.name : 'an unknown item')).join(''))].join('. '),
    draw: () => [el('p', '', itemOf(s)), ...lines.map((l) => el('p', '', ...l.map((x) => (typeof x === 'string' ? x : itemOf(x)))))] });
  // Something else they wore there has a problem the cell itself doesn't show.
  if (s.state !== 'bare' && s.others.some((o) => o.state === 'bare')) box.classList.add('also');
  return el('td', '', box);
}

WDW.showEnchants = function (all) {
  const result = WDW.fightsOnly(all), nothing = WDW.nothingIn(result), panel = $('enchants');
  if (nothing) { panel.replaceChildren(el('p', 'note', nothing)); return; }
  const pulls = result.pulls.filter((p) => p.detail), raiders = enchantsOf(result, pulls);
  if (!raiders.length) { panel.replaceChildren(el('p', 'note', "This log doesn't say what anybody was wearing.")); return; }
  for (const r of raiders) r.pulls = pulls.filter((p) => p.detail.gear[r.who]).length;
  panel.replaceChildren(...WDW.enchantTable(raiders, (r) => [WDW.raiderLabel(r.who)]));
};

// The table with its key, most to fix first. Every raider has `pulls`, how many their gear is from, and
// `nameOf(raider)` is what stands in front of their row. The guild's page (worn.js) has it too.
WDW.enchantTable = function (raiders, nameOf) {
  raiders.sort(WDW.mostToFix);
  const shown = slotsShown(raiders);
  const heading = (name, count) => { const th = el('th', '', name, el('small', count ? 'bad' : '', count ? `${count} missing` : ' ')); th.scope = 'col'; return th; };
  const rows = raiders.map((r) => {
    const name = el('th', '', ...nameOf(r));
    name.scope = 'row';
    const have = el('td', 'have' + (r.bare ? ' bad' : ''), `${r.able - r.bare} of ${r.able}`);
    return el('tr', '', name, have, ...shown.map(([, slotName, i]) => cell(r.slots[i], slotName, r.pulls)));
  });
  const key = (state, text, says) => el('li', '', el('span', 'enchant ' + state, text), says);
  return [
    el('ul', 'enchant-key', key('best', '+9 Agi', 'Best for the spec'), key('weak', '+7 Agi', 'Something better exists'), key('bare', 'None', 'Missing')),
    el('div', 'enchant-table', el('table', '', el('thead', '', el('tr', '', el('td'), heading('Enchanted', 0), ...shown.map(([, slotName, i]) => heading(slotName, raiders.filter((r) => r.slots[i] && r.slots[i].state === 'bare').length)))),
      el('tbody', '', ...rows)))];
};
})(globalThis.WDW = globalThis.WDW || {});
