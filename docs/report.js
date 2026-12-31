// One raid's report, laid out like the addon's Reports tab (Views/ConsumesView.lua):
// everything used, a card per raider and one per fight, each opening to show more.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const ICONS = 'art/icons/';
const KINDS = [['buff', 'Buffs'], ['use', 'On-Use'], ['special', 'Special']];
const CHILI = 12217;

let shown = null;

// Text from a log or a report only ever goes in as text, never as HTML.
const el = WDW.el = function (tag, className, ...children) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...children);
  return e;
};

// ---------------------------------------------------------------------------
// Names, money and adding up
// ---------------------------------------------------------------------------

// "First-Last-Normal-US" or "Name-Realm-US" as people know it.
WDW.displayName = function (name) {
  const parts = name.split('-');
  return /^(Normal|PvP|Roleplay|RoleplayPvP|RP|RPPvP)$/i.test(parts[2] || '')
    ? parts[0] + ' ' + parts[1] : parts[0];
};

// Copper for one of `item`, 0 for a conjured one, undefined if nobody knows. A shared
// raid brings its own `prices`, which only what its reader pasted beats.
WDW.priceOf = (item, prices) => (WDW.FREE.includes(item) ? 0
  : prices ? WDW.ownPrice(item) ?? prices[item] : WDW.listPrice(item));
// And for one use of it.
const useCost = (item, prices) => {
  const price = WDW.priceOf(item, prices);
  return price && price / (WDW.CHARGES[item] || 1);
};

// Gold and silver to the nearest silver; copper only for what costs less than one.
function coins(copper) {
  const silver = Math.round(copper / 100);
  if (silver < 1) return [[Math.round(copper), 'c']];
  return [[Math.floor(silver / 100), 'g'], [silver % 100, 's']].filter(([n]) => n);
}
const plain = (copper) => coins(copper).map(([n, unit]) => n.toLocaleString() + unit).join(' ');
function money(copper) {
  return el('span', 'money', ...coins(copper).map(([n, unit]) =>
    el('span', 'amount ' + unit, el('span', 'digits', n.toLocaleString()), el('span', 'coin', unit))));
}

// `uses` added up by item, dearest first as in game. `carried` holds the flasks brought in
// half used, by raider and spell, with the seconds each ran here (a list of them, for several
// raids together): they cost only that share.
function itemTotals(uses, carried = {}, prices = shown.prices) {
  const byItem = new Map();
  for (const [who, spells] of Object.entries(uses)) for (const [spell, count] of Object.entries(spells)) {
    if (!WDW.SPELLS[spell]) continue;
    const [id, name, icon] = WDW.SPELLS[spell];
    const entry = byItem.get(id) || { id, name, icon, stat: WDW.FOOD_STAT[spell], kind: WDW.kindOf(spell), count: 0, parts: [], price: useCost(id, prices) };
    entry.count += count;
    for (const seconds of [(carried[who] || {})[spell] || []].flat()) entry.parts.push({ who, seconds });
    const whole = entry.count - entry.parts.reduce((sum, p) => sum + 1 - p.seconds / WDW.FLASK_SECONDS, 0);
    entry.cost = whole * (entry.price || 0);
    byItem.set(id, entry);
  }
  return [...byItem.values()].sort((a, b) => b.cost - a.cost || b.count - a.count || a.id - b.id);
}
const cost = (list) => list.reduce((sum, item) => sum + item.cost, 0);
const costOf = (uses, carried) => cost(itemTotals(uses, carried));
// What a whole raid cost, whichever one is on the page.
WDW.raidCost = (result) => cost(itemTotals(result.all, result.carried, result.prices || null));
WDW.money = money;
const only = (uses, who) => (uses[who] ? { [who]: uses[who] } : {});

function merge(...all) {
  const out = {};
  for (const uses of all) for (const who in uses) for (const spell in uses[who]) {
    out[who] = out[who] || {};
    out[who][spell] = (out[who][spell] || 0) + uses[who][spell];
  }
  return out;
}

// What a fight used up for good: nothing that leaves a buff outlasting it, but the
// buffs deaths took.
function usedUp(pull) {
  const used = {};
  for (const who in pull.uses) for (const spell in pull.uses[who]) {
    if (WDW.kindOf(spell) === 'buff' || WDW.SPELLS[spell][0] === CHILI) continue;
    (used[who] = used[who] || {})[spell] = pull.uses[who][spell];
  }
  return merge(used, pull.lost);
}

const raidersIn = (uses, carried) => Object.keys(uses).map((who) => ({ who, copper: costOf(only(uses, who), carried) }))
  .sort((a, b) => b.copper - a.copper || a.who.localeCompare(b.who));

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

function picture(icon, name, size) {
  const img = el('img');
  img.alt = name;
  img.width = img.height = size;
  img.loading = 'lazy';
  // An icon that won't load leaves the name's initials.
  img.addEventListener('error', () => img.replaceWith(
    el('b', '', name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3))));
  img.src = ICONS + icon + '.webp';
  return img;
}

// How many of `item` to show: a flask brought in half used counts as the part of it that ran
// here, to the nearest quarter and never none. The gold goes by the exact time.
const shownCount = ({ count, parts }) => parts.reduce((sum, p) =>
  sum - 1 + Math.max(1, Math.round(4 * p.seconds / WDW.FLASK_SECONDS)) / 4, count);

// Why some of `item`'s flasks cost less.
function partsLine({ parts, count }) {
  if (!parts.length) return '';
  const time = ({ seconds }) => `${Math.round(seconds / 60)} of its ${WDW.FLASK_SECONDS / 60} minutes`;
  if (parts.length === 1) {
    return `. ${count > 1 ? 'One' : 'It'} was already on before the raid and ran for ${time(parts[0])} here, so only that share is charged`;
  }
  const start = `. ${parts.length} were already on before the raid, so only the time they ran here is charged`;
  if (parts.length > 6) return start;
  return start + ': ' + parts.map((p) => `${WDW.displayName(p.who)}, ${time(p)}`).join('; ');
}

function itemIcon(item, big) {
  const count = shownCount(item);
  const box = el('span', WDW.UNCOMMON.includes(item.id) ? 'item uncommon' : 'item', picture(item.icon, item.name, big ? 40 : 28),
    el('span', 'n', big ? 'x' + count : count !== 1 ? String(count) : ''));
  // A log tells only the stat somebody ate for.
  const food = item.stat ? `. Any ${item.stat} food: the log doesn't say which, so all count as this one, and at least this many` : partsLine(item);
  WDW.tip(box, { item: item.id, name: item.name, line: `Used ${count}` + (item.price === undefined ? ', price unknown'
    : item.price ? `, for ${plain(item.cost)}` + (count !== 1 ? ` (${plain(item.price)} each)` : '') : ', free') + food,
  // The same with coins.
  draw: item.price && (() => [`Used ${count}, for `, money(item.cost), ...(count !== 1 ? [' (', money(item.price), ' each)'] : []), food]) });
  return box;
}

// Icons in rows, or with `one` a single row that ends in "+12 more" if there are too many.
function icons(list, big, one) {
  const row = el('div', `icons${big ? ' big' : ''}${one ? ' one' : ''}`, ...list.map((item) => itemIcon(item, big)));
  if (one) { row.list = list; fitting.observe(row); }
  return row;
}

function fit(row) {
  const items = [...row.querySelectorAll('.item')];
  if (!items.length || !row.clientWidth) return;
  const gap = parseFloat(getComputedStyle(row).columnGap), step = row.classList.contains('big') ? 40 + gap : 28 + gap;
  const room = Math.floor((row.clientWidth + gap) / step);
  // The last two or three places go to the words.
  const count = items.length <= room ? items.length : Math.max(1, room - Math.ceil(84 / step));
  items.forEach((item, i) => { item.hidden = i >= count; });
  row.querySelector('.more')?.remove();
  if (count === items.length) return;
  const more = el('span', 'more', `+${items.length - count} more`);
  const rest = row.list.slice(count), shownRest = rest.slice(0, 20);
  WDW.tip(more, { name: `${rest.length} more`, line: rest.map((item) => `${item.name} x${shownCount(item)}, ${plain(item.cost)}`).join('. '),
    draw: () => [el('div', 'list', ...shownRest.flatMap((item) => [el('span', '', `${item.name} x${shownCount(item)}`), item.price ? money(item.cost) : el('span', '', item.price === 0 ? 'free' : '?')])),
      ...(rest.length > 20 ? [el('p', '', `and ${rest.length - 20} more`)] : [])] });
  row.append(more);
}
const fitting = new ResizeObserver((rows) => rows.forEach((r) => fit(r.target)));

const color = (who) => (WDW.CLASSES[shown.classes[who]] || {}).color || '#fff';
function raiderName(who) {
  const name = el('span', 'who', WDW.displayName(who));
  name.style.color = color(who);
  return name;
}

// A row's name column, with the raider's spec beside the gold.
function raiderLabel(who, spec = (shown.specs || {})[who] || '') {
  const label = el('div', 'label', raiderName(who));
  const icon = WDW.specIcon(shown.classes[who], spec);
  if (icon) {
    const name = WDW.specName(shown.classes[who], spec), img = picture(icon, name, 20);
    img.className = 'spec';
    img.title = name;
    label.append(img);
  }
  return label;
}

const row = (className, label, copper, rest) => el('div', 'row ' + className,
  typeof label === 'string' ? el('div', 'label', label) : label, el('div', 'cost', money(copper)), ...(rest ? [rest] : []));

const byKind = (list) => KINDS.map(([kind, name]) => ({ name, list: list.filter((item) => item.kind === kind) }))
  .filter((group) => group.list.length);
const kindRows = (list, big) => byKind(list).map((group) =>
  row(big ? 'kind tall' : 'kind', group.name, cost(group.list), icons(group.list, big)));

// Scrolls just enough to show all of `box` under the bar, or its top if it's taller than that.
let gliding = 0;
function glide(box) {
  const at = box.getBoundingClientRect(), room = innerHeight, top = $('bar').getBoundingClientRect().bottom + 8, from = scrollY;
  const by = at.top < top || at.height > room - top - 8 ? at.top - top : Math.max(0, at.bottom + 8 - room);
  if (Math.abs(by) < 1) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return scrollBy(0, by);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, Math.max(0, now - start) / 200);
    scrollTo(0, from + by * (1 - (1 - t) ** 3));
    if (t < 1) gliding = requestAnimationFrame(step);
  };
  gliding = requestAnimationFrame(step);
}
for (const type of ['wheel', 'touchmove']) addEventListener(type, () => cancelAnimationFrame(gliding), { passive: true });

// A card that a click opens and closes, one open at a time; `draw(open)` gives what is
// in it. The button is for keyboards and screen readers, the bar on the left shows the rest.
let opened = null;
function card(className, edge, name, draw) {
  const box = el('div', 'card ' + className), button = el('button', 'toggle', name), inside = el('div', 'body');
  box.style.setProperty('--edge', edge);
  button.type = 'button';
  const paint = (open) => {
    box.classList.toggle('open', open);
    button.setAttribute('aria-expanded', open);
    inside.replaceChildren(...draw(open));
  };
  box.append(button, inside);
  box.addEventListener('click', () => {
    if (String(getSelection())) return;
    cancelAnimationFrame(gliding);
    const top = box.getBoundingClientRect().top, open = opened !== paint;
    if (opened) opened(false);
    opened = open ? paint : null;
    if (open) paint(true);
    // One closing above must not move this one from under the mouse.
    scrollBy(0, box.getBoundingClientRect().top - top);
    if (open) glide(box);
  });
  paint(false);
  return box;
}

function section(title, note, ...children) {
  return el('section', 'part', el('h3', '', el('span', '', title)), ...(note ? [el('p', 'note', note)] : []), ...children);
}

// A boss's face, a skull for one without a picture.
function bossFace(enc) {
  const face = WDW.bossFace(enc), box = el('div', 'face'), img = el('img');
  img.alt = '';
  const skull = () => { img.src = ICONS + 'inv_misc_bone_humanskull_01.webp'; };
  if (face) {
    img.addEventListener('error', skull, { once: true });
    img.src = face;
  } else skull();
  box.append(img);
  return box;
}
WDW.faceOf = bossFace;

// The other tabs' share of all this.
Object.assign(WDW, { picture, raiderName, raiderLabel, section, money, useCost: (item) => useCost(item, shown.prices) });

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

// All it took to make `list`, down to what someone had to pick, mine, fish or loot. Shares
// of a batch count as shares: 26 Crystal Charges are 26/6 turn-ins.
function takenApart(list) {
  const need = new Map(), seconds = new Map(), unmade = [];
  let crafts = 0;
  const add = (map, key, n) => map.set(key, (map.get(key) || 0) + n);
  const make = (id, count) => {
    const recipe = WDW.RECIPES[id];
    if (!recipe) return add(need, id, count);
    const [makes, time, trade, ...reagents] = recipe;
    if (trade) { crafts += count / makes; add(seconds, trade, time * count / makes); }
    for (const [reagent, n] of reagents) make(reagent, n * count / makes);
  };
  for (const item of list) if (WDW.RECIPES[item.id]) make(item.id, item.count); else unmade.push(item);
  const materials = [...need].map(([id, count]) => {
    const [name, icon, group] = WDW.MATERIALS[id];
    return { id, name, icon, group, count };
  }).sort((a, b) => b.count - a.count || a.id - b.id);
  return { materials, unmade, crafts, seconds: [...seconds].sort((a, b) => b[1] - a[1]) };
}

// 43 1/3 as people write it, or to one decimal where there's no sign for it.
const PARTS = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚' };
function mixed(n) {
  const whole = Math.floor(n + 1e-6), rest = n - whole;
  if (rest < 1e-6) return whole.toLocaleString();
  for (const part in PARTS) {
    const [a, b] = part.split('/');
    if (Math.abs(rest - a / b) < 1e-6) return (whole ? whole.toLocaleString() : '') + PARTS[part];
  }
  return n.toLocaleString([], { maximumFractionDigits: 1 });
}
function duration(seconds) {
  if (seconds < 60) return `${Math.round(seconds)} sec`;
  const minutes = Math.round(seconds / 60);
  return [[Math.floor(minutes / 60), 'h'], [minutes % 60, 'min']].filter(([n]) => n).map(([n, unit]) => `${n} ${unit}`).join(' ');
}

// Its own card, under what was used; none if nothing used is made from anything.
const GROUPS = ['Herbs', 'Vials', 'Ore & Stone', 'Odds & Ends', 'Turn-Ins'];
function making(list) {
  const { materials, unmade, crafts, seconds } = takenApart(list);
  if (!materials.length) return [];
  const herbs = materials.filter((m) => m.group === 'Herbs').reduce((sum, m) => sum + m.count, 0);
  const pile = (items, line) => el('div', 'icons big', ...items.map((m) => {
    const count = mixed(m.count), box = el('span', 'item', picture(m.icon, m.name, 40), el('span', 'n', count));
    WDW.tip(box, { item: m.id, name: m.name, line: `${line} ${count}` });
    return box;
  }));
  const total = seconds.reduce((sum, [, n]) => sum + n, 0);
  const part = (name, ...rest) => el('div', 'row kind tall pile', el('div', 'label', name), ...rest);
  const sums = [total && duration(total) + ' of crafting', crafts && `${Math.ceil(crafts - 1e-6).toLocaleString()} crafts`,
    herbs && `${Math.ceil(herbs - 1e-6).toLocaleString()} herbs`].filter(Boolean);
  // Closed, it's a single line.
  return [card('making', 'var(--herb)', 'What it took to make all that', (open) => {
    const line = el('div', 'line', el('h4', '', 'What it took to make all that'), ...sums.map((sum) => el('span', '', sum)));
    if (!open) return [line];
    return [line,
      ...(total ? [el('p', 'stats', ...seconds.map(([trade, n]) => el('span', '', el('span', 'name', trade + ':'), ' ' + duration(n))))] : []),
      ...GROUPS.map((group) => [group, materials.filter((m) => m.group === group)]).filter(([, items]) => items.length)
        .map(([group, items]) => part(group, pile(items, 'It took'))),
      ...(unmade.length ? [part('Not Crafted', pile(unmade, 'Used'))] : [])];
  })];
}

function everything(list) {
  return card('everything', 'var(--gold)', 'Everything Used', (open) => {
    if (!list.length) return [el('p', 'note', 'Nothing used.')];
    if (open) return kindRows(list, true);
    return [el('div', 'closed', el('div', 'kinds', ...byKind(list).map((group) =>
      row('kind', group.name, cost(group.list)))), icons(list, true, true))];
  });
}

// `shown.tallyOf` and `shown.averageOf` are the guild totals' (totals.js): what goes between a
// raider's gold and icons, and their last row.
function raider(who, copper, lost) {
  const { tallyOf, averageOf } = shown;
  return card(tallyOf ? 'raider tallied' : 'raider', color(who), WDW.displayName(who), (open) => {
    const list = itemTotals(only(shown.all, who), shown.carried), top = row('', raiderLabel(who), copper);
    if (tallyOf) top.append(...tallyOf(who, copper));
    if (!open) top.append(icons(list, false, !!tallyOf));
    if (!open) return [top];
    return [top, ...kindRows(list, false),
      ...(lost ? [row('lost', 'Lost to deaths', lost)] : []), ...(averageOf ? [averageOf(who, copper)] : [])];
  });
}

// What was used in `pull`, all of it, by kind and by raider.
function usedIn(pull, list) {
  const used = usedUp(pull), lost = pull.lost || {}, losers = raidersIn(lost).filter((r) => r.copper);
  return el('div', 'inside',
    el('p', 'stats', ...[['Total', cost(list)], ...byKind(list).map((g) => [g.name, cost(g.list)])].filter(([, copper]) => copper)
      .map(([name, copper]) => el('span', '', el('span', 'name', name + ':'), ' ', money(copper)))),
    ...raidersIn(used).map(({ who, copper }) => row('', raiderLabel(who), copper, icons(itemTotals(only(used, who)), false))),
    ...(losers.length ? [el('p', 'losses', 'Of that, buffs lost to deaths: ', money(costOf(lost)), ' (',
      ...losers.flatMap((r, i) => [i ? ', ' : '', raiderName(r.who)]), ')')] : []));
}
// All the pulls of a boss as one line of a table (totals.js), with `pull.cells` its columns.
function bossRow(pull) {
  const list = itemTotals(usedUp(pull));
  return card('boss', pull.kill ? 'var(--kill)' : 'var(--wipe)', pull.boss, (open) => {
    const line = el('div', 'boss-row', bossFace(pull.enc), el('h4', '', pull.boss), ...pull.cells(), el('div', 'cost', money(cost(list))));
    if (!open) line.append(icons(list, false, true));
    return open && list.length ? [line, el('div', 'boss-all', icons(list, true)), usedIn(pull, list)] : [line];
  });
}

function fight(pull, n, faces) {
  if (pull.cells) return bossRow(pull);
  const list = itemTotals(usedUp(pull));
  return card(faces ? 'fight faced' : 'fight', pull.kill ? 'var(--kill)' : 'var(--wipe)', pull.boss, (open) => {
    const head = el('div', 'head', ...(faces ? [bossFace(pull.enc)] : []),
      el('div', 'title', el('h4', '', `${n}. ${pull.boss}`),
        el('div', 'result', el('span', '', pull.kill ? 'Kill' : 'Wipe'), money(cost(list)))),
      list.length ? icons(list, true) : el('p', 'note', 'Nothing used.'));
    if (!open || !list.length) return [head];
    return [head, usedIn(pull, list)];
  });
}

// Everything about `result` under the bar, and its totals into `total` and `lost`. The guild
// totals (totals.js) are drawn by this too, as if all of the raids were one.
WDW.reportParts = function (result, total, lost, fights) {
  shown = result;
  const list = itemTotals(result.all, result.carried), raiders = raidersIn(result.all, result.carried);
  const gone = merge(result.trashLost || {}, ...result.pulls.map((p) => p.lost || {}));
  total.replaceChildren(el('span', 'name', 'Total:'), ' ', money(cost(list)));
  lost.replaceChildren('Lost to deaths: ', money(costOf(gone)));
  lost.hidden = !costOf(gone);
  const faces = result.pulls.some((p) => WDW.bossFace(p.enc));
  fitting.disconnect();
  opened = null;
  return { unknown: list.filter((item) => item.price === undefined).map((item) => item.name), parts: [
    section('Everything Used', '', everything(list), ...making(list)),
    section(`Raiders (${raiders.length})`, '', ...raiders.map((r) => raider(r.who, r.copper, costOf(only(gone, r.who))))),
    ...(result.pulls.length ? [section(fights, 'What each fight used up for good: combat consumables, and the buffs deaths took.',
      ...result.pulls.map((p, i) => fight(p, i + 1, faces)))] : [])] };
};
// What `uses` cost at the prices of `result`, and what a fight used up for good.
// For a page that draws parts of a report without showing it here (WDW.raiderReport)
WDW.lend = (result) => { shown = result; };
WDW.costIn = (result, uses, carried) => { const was = shown; shown = result; try { return costOf(uses, carried); } finally { shown = was; } };
Object.assign(WDW, { usedUp, mergeUses: merge, itemIcons: icons, itemsUsed: (result, uses, carried) => itemTotals(uses, carried, result.prices) });

// The one line under the consumes: whose prices, with the rest of what there is to know in its
// tooltip, a paragraph for each of `more`.
WDW.finePrint = function (text, more) {
  const lines = more.filter(Boolean), box = el('span', lines.length ? 'hint' : '', text);
  if (lines.length) WDW.tip(box, { name: 'About these numbers', line: lines.join(' '), draw: () => lines.map((line) => el('p', '', line)) });
  return box;
};
WDW.priceLine = (theirs) => {
  const own = WDW.ownPrices(), day = new Date((own || WDW.PRICES_DATE) + 'T12:00').toLocaleDateString([], { month: 'long', day: 'numeric' });
  return own ? `Your own prices from ${day}` : theirs ? 'Prices from whoever shared this' : `Auction prices from ${day}`;
};
// Said of what the last report drawn couldn't price, or of `names`.
let lacking = [];
WDW.unpriced = (names = lacking) => (names.length ? `No price is known for ${names.join(', ')}, so the gold leaves them out.` : '');

WDW.showReport = function (result) {
  $('zone').textContent = WDW.raidName(result);
  $('zone').title = WDW.raidName(result) === result.zone ? '' : result.zone;
  $('day').textContent = new Date(result.at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  $('day').title = new Date(result.at * 1000).toLocaleDateString([], { dateStyle: 'full' });
  const { parts, unknown } = WDW.reportParts(result, $('total'), $('lost'), 'Fights');
  lacking = unknown;
  $('fights').replaceChildren(...parts);
};
})(globalThis.WDW = globalThis.WDW || {});
