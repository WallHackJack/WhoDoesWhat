// The page itself: takes a log file or a report link, and shows what raid.js makes
// of it, laid out like the addon's Consumes tab.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const ICONS = 'https://wow.zamimg.com/images/wow/icons/medium/';
const CLASS_COLORS = { Warrior: '#C69B6D', Paladin: '#F48CBA', Hunter: '#AAD372', Rogue: '#FFF468',
  Priest: '#FFFFFF', Shaman: '#0070DD', Mage: '#3FC7EB', Warlock: '#8788EE', Druid: '#FF7C0A' };

let results = [], shown = null, importText = '', busy = false;

// Text from a log or a report only ever goes in as text, never as HTML.
function el(tag, className, ...children) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...children);
  return e;
}

function say(text, bad) {
  $('status').textContent = text;
  $('status').hidden = !text;
  $('status').classList.toggle('bad', !!bad);
}

function progress(done) {
  $('progress').hidden = done === null;
  $('progress').value = done || 0;
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

// "First-Last-Normal-US" or "Name-Realm-US" as people know it.
WDW.displayName = function (name) {
  const parts = name.split('-');
  return /^(Normal|PvP|Roleplay|RoleplayPvP|RP|RPPvP)$/i.test(parts[2] || '')
    ? parts[0] + ' ' + parts[1] : parts[0];
};

// Copper for one of `item`, 0 for a conjured one, undefined if nobody knows. A shared
// raid brings its own `prices`.
WDW.priceOf = (item, prices) => (WDW.FREE.includes(item) ? 0 : prices ? prices[item] : WDW.listPrice(item));

// "1,234g", "12g 30s" or "45s"; short is "12g" or "3.4g", to go under an icon.
function gold(copper, short) {
  const g = copper / 10000;
  if (g >= 100 || (short && g >= 10)) return Math.round(g).toLocaleString() + 'g';
  if (short && g >= 1) return g.toFixed(1) + 'g';
  const silver = Math.round(copper / 100);
  if (silver < 1) return copper > 0 ? Math.round(copper) + 'c' : '0g';
  return [Math.floor(silver / 100) && Math.floor(silver / 100) + 'g', silver % 100 && silver % 100 + 's'].filter(Boolean).join(' ');
}

// `uses` added up by item, dearest first as in game: [{ id, name, icon, count, price, cost }].
function itemTotals(uses) {
  const byItem = new Map();
  for (const spells of Object.values(uses)) for (const [spell, count] of Object.entries(spells)) {
    const [id, name, icon] = WDW.SPELLS[spell];
    const entry = byItem.get(id) || { id, name, icon, count: 0, price: WDW.priceOf(id, shown.prices) };
    entry.count += count;
    entry.cost = entry.count * (entry.price || 0);
    byItem.set(id, entry);
  }
  return [...byItem.values()].sort((a, b) => b.cost - a.cost || b.count - a.count || a.id - b.id);
}

const total = (list) => list.reduce((sum, item) => sum + item.count, 0);
const cost = (list) => list.reduce((sum, item) => sum + item.cost, 0);

function icons(list, big, priced) {
  return el('div', 'icons', ...list.map((item) => {
    const img = el('img');
    img.alt = item.name;
    img.loading = 'lazy';
    // An icon that won't load leaves the item's initials.
    img.addEventListener('error', () => img.replaceWith(
      el('b', '', item.name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3))));
    img.src = ICONS + item.icon + '.jpg';
    const box = el('div', 'item', img, el('span', '', big ? 'x' + item.count : item.count > 1 ? String(item.count) : ''));
    if (priced) box.append(el('span', 'gold', item.price === undefined ? '?' : item.cost ? gold(item.cost, true) : 'free'));
    box.title = `${item.name}, used ${item.count}` + (item.price === undefined ? ', price unknown'
      : item.price ? `: ${gold(item.cost)} at ${gold(item.price)} each` : ', free');
    return box;
  }));
}

// A boss's face, a skull for one without a picture.
function bossFace(enc) {
  const face = WDW.bossFace(enc), box = el('div', 'face'), img = el('img');
  img.alt = '';
  const skull = () => { img.removeAttribute('style'); img.src = ICONS + 'inv_misc_bone_humanskull_01.jpg'; };
  if (face) {
    img.style.width = 100 / face.width + '%';
    img.style.transform = `translate(${-100 * face.across}%, ${-100 * face.down}%)`;
    img.addEventListener('error', skull, { once: true });
    img.src = face.url;
  } else skull();
  box.append(el('div', '', img));
  return box;
}

function fight(title, result, edge, uses, classes, open, priced, face) {
  const list = itemTotals(uses);
  const resultLine = el('div', 'result', result + ' ', el('span', '', total(list) + ' used'), el('b', 'gold', gold(cost(list))));
  const card = el('details', 'fight', el('summary', '',
    el('div', '', el('h3', '', title), resultLine),
    list.length ? icons(list, true, priced) : el('div', 'none', 'Nothing used.')));
  if (face) card.querySelector('summary').prepend(face);
  card.style.setProperty('--edge', edge);
  card.open = open;
  const raiders = Object.keys(uses).map((who) => ({ who, list: itemTotals({ [who]: uses[who] }) }))
    .sort((a, b) => cost(b.list) - cost(a.list) || total(b.list) - total(a.list) || a.who.localeCompare(b.who));
  if (raiders.length) {
    card.append(el('div', 'raiders', ...raiders.map(({ who, list }) => {
      const name = el('div', 'name', WDW.displayName(who));
      if (CLASS_COLORS[classes[who]]) name.style.color = CLASS_COLORS[classes[who]];
      return el('div', 'raider', name, el('div', 'gold', gold(cost(list))),
        el('div', 'count', String(total(list))), icons(list, false));
    })));
  }
  return card;
}

// Closed, "Everything used" keeps to one row of icons, "+12 more" taking the place of
// the last two.
const ITEM = 44, MORE = 2;
function oneRow() {
  const card = document.querySelector('.everything'), row = card && card.querySelector('summary .icons');
  if (!row) return;
  const items = [...row.querySelectorAll('.item')];
  const fit = Math.floor((row.clientWidth + 8) / ITEM);
  const shownItems = card.open || items.length <= fit ? items.length : Math.max(1, fit - MORE);
  items.forEach((item, i) => { item.hidden = i >= shownItems; });
  row.querySelector('.more')?.remove();
  if (shownItems < items.length) row.append(el('div', 'more', `+${items.length - shownItems} more`));
}
window.addEventListener('resize', oneRow);

// What the page can't be sure of, said under the results.
const WCL_NOTE = 'Warcraft Logs only keeps what happens during fights. What was used between them is worked out '
  + 'from the buffs, stones and oils people had on later, so it is the fewest that explain those. The combat log file has a little more.';
const CHILI_NOTE = ' Dragonbreath Chilies are an estimate: logs show only their fire, so this is the fewest that explain it.';

function show(index) {
  const sum = shown = results[index];
  const everything = itemTotals(sum.all), raiders = Object.keys(sum.all).length;
  const unknown = everything.filter((item) => item.price === undefined).map((item) => item.name);
  $('zone').textContent = sum.zone;
  $('total').textContent = gold(cost(everything));
  $('each').textContent = `${total(everything)} used, about ${gold(cost(everything) / (raiders || 1))} a raider`;
  $('unpriced').textContent = unknown.length ? ` No price is known for ${unknown.join(', ')}, so the gold leaves them out.` : '';
  $('share').textContent = 'Copy link';
  $('day').textContent = new Date(sum.at * 1000).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
  const faces = sum.pulls.some((p) => WDW.bossFace(p.enc));
  $('fights').classList.toggle('faces', faces);
  $('fights').replaceChildren(
    fight('Everything used', raiders + ' raiders', 'var(--gold)', sum.all, sum.classes, true, true, faces && el('div')),
    ...sum.pulls.map((p, i) => fight(`${i + 1}. ${p.boss}`, p.kill ? 'Kill' : 'Wipe',
      p.kill ? 'var(--kill)' : 'var(--wipe)', p.uses, sum.classes, false, false, faces && bossFace(p.enc))));
  const top = $('fights').firstElementChild;
  top.classList.add('everything');
  top.addEventListener('toggle', oneRow);
  oneRow();
}

// `parts` is what to show: [{ raid, from, to, start }], the last three only for part of one.
async function fill(parts, wcl) {
  const piles = parts.map((p) => WDW.pile(p.raid, p.from, p.to));
  results = piles.map((p, i) => ({ ...WDW.tally(p), zone: p.zone, classes: p.classes,
    at: p.pulls.length ? p.pulls[0].at : Math.floor(parts[i].start), wcl }));
  $('raids').replaceChildren(...results.map((r, i) => new Option(
    `${r.zone}, ${new Date(r.at * 1000).toLocaleDateString()}`, i)));
  $('raids').hidden = piles.length < 2;
  $('copy').textContent = 'Copy import text';
  // The addon finds its raid by the pulls.
  const known = piles.filter((p) => p.pulls.length);
  $('copy').disabled = !known.length;
  show(0);
  const mine = results, text = await WDW.encode(known);
  if (results === mine) importText = text;
}

async function finish(raids, gaps, wcl) {
  const withPulls = raids.filter((r) => r.pulls.length);
  if (!withPulls.length) throw new Error('There are no boss pulls in there, so there is nothing to show.');
  $('gaps').textContent = gaps + (raids.some((r) => r.chiliProcs.length) ? CHILI_NOTE : '');
  if (wcl) await fill(withPulls.map((raid) => ({ raid })), wcl); else await pickFrom(withPulls);
  $('range').hidden = !!wcl;
  $('results').hidden = false;
  oneRow();
}

// ---------------------------------------------------------------------------
// Which part of a log counts
// ---------------------------------------------------------------------------

// Every stretch of every raid in the log, and the first and last that count.
let rows = [], first = 0, last = 0;

const clock = (at) => new Date(at * 1000).toLocaleTimeString([], { timeStyle: 'short' });

function describe(pulls) {
  const kills = pulls.filter((p) => p.kill).length, wipes = pulls.length - kills;
  return [wipes && (wipes > 1 ? wipes + ' wipes' : 'Wipe'), kills && (kills > 1 ? kills + ' kills' : 'Kill')].filter(Boolean).join(', ');
}

async function pickFrom(raids) {
  rows = [];
  for (const raid of raids) {
    const own = WDW.stretches(raid);
    own.forEach((s, i) => rows.push({ ...s, raid, name: s.pulls.length ? s.pulls[0].boss
      : i === 0 ? `Trash before ${own[1].pulls[0].boss}` : `Trash after ${own[i - 1].pulls[0].boss}` }));
  }
  const list = [el('div', 'stretch-head', el('span', '', 'Start'), el('span', '', 'End'))];
  rows.forEach((row, i) => {
    if (raids.length > 1 && (!i || rows[i - 1].raid !== row.raid)) {
      const only = el('button', '', 'Only this raid');
      only.type = 'button';
      only.addEventListener('click', () => pick(i, rows.findLastIndex((r) => r.raid === row.raid)));
      const day = new Date(row.start * 1000).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
      list.push(el('div', 'stretch-raid', el('h3', '', `${row.raid.zone}, ${day}`), only));
    }
    const choice = (name, what, choose) => {
      const input = el('input');
      Object.assign(input, { type: 'radio', name, value: i });
      input.setAttribute('aria-label', `${what} ${row.name}, ${clock(row.start)}`);
      input.addEventListener('change', choose);
      return el('label', '', input);
    };
    const boss = row.pulls.length > 0;
    row.box = el('div', boss ? 'stretch' : 'stretch trash',
      choice('first', 'Start with', () => pick(i, Math.max(i, last))),
      choice('last', 'End with', () => pick(Math.min(i, first), i)),
      boss ? el('div', '', el('b', '', row.name), el('i', '', describe(row.pulls))) : el('div', '', row.name),
      el('time', '', `${clock(row.start)} to ${clock(row.end)}`));
    row.box.style.setProperty('--edge', !boss ? 'var(--trash)' : row.pulls.some((p) => p.kill) ? 'var(--kill)' : 'var(--wipe)');
    list.push(row.box);
  });
  $('stretches').replaceChildren(...list);
  await pick(0, rows.length - 1);
}

async function pick(from, to) {
  first = from;
  last = to;
  const parts = [];
  rows.forEach((row, i) => {
    const inside = i >= first && i <= last, part = parts[parts.length - 1];
    row.box.classList.toggle('in', inside);
    row.box.querySelector('[name=first]').checked = i === first;
    row.box.querySelector('[name=last]').checked = i === last;
    if (!inside) return;
    if (part && part.raid === row.raid) part.to = row.to;
    else parts.push({ raid: row.raid, from: row.from, to: row.to, start: row.start });
  });
  const whole = first === 0 && last === rows.length - 1;
  $('everything').hidden = whole;
  $('range-now').textContent = whole ? 'The whole log'
    : first === last ? `Only ${rows[first].name}` : `${rows[first].name} to ${rows[last].name}`;
  await fill(parts);
}
$('everything').addEventListener('click', () => pick(0, rows.length - 1));

// ---------------------------------------------------------------------------
// Where it comes from
// ---------------------------------------------------------------------------

// One thing at a time, with whatever went wrong told on the page.
async function run(message, work) {
  if (busy) return;
  busy = true;
  $('results').hidden = $('range').hidden = true;
  say(message);
  progress(0);
  try {
    await work();
    say('');
  } catch (error) {
    // fetch's own failure says nothing a visitor can use.
    say(error instanceof TypeError && /fetch/i.test(error.message)
      ? "Couldn't reach Warcraft Logs. Check your connection, or whether an ad blocker stops this page."
      : error.message, true);
  }
  progress(null);
  busy = false;
}

const readFile = (file) => run(`Reading ${file.name}…`, async () => {
  const reader = WDW.logReader();
  await WDW.readLogFile(file, reader, progress);
  if (!reader.readable) throw new Error("That doesn't look like a WoW combat log.");
  await finish(reader.raids, "Jujus drunk during the log aren't in it, because the game leaves them out. "
    + 'Ones worn at a pull are counted.');
});

const readReport = (report) => run('Reading the report from Warcraft Logs…', async () => {
  await finish(await WDW.readReport(report, progress),
    WCL_NOTE, true);
});

$('file').addEventListener('change', (e) => {
  if (e.target.files[0]) readFile(e.target.files[0]);
  e.target.value = '';
});
for (const type of ['dragover', 'drop']) {
  document.addEventListener(type, (e) => {
    e.preventDefault();
    $('drop').classList.toggle('over', type === 'dragover');
    if (type === 'drop' && e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
  });
}
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });

$('report').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const report = WDW.parseReport($('link').value), client = $('client').value.trim();
  if (!report) return say('Paste a link to a report, like https://forever.warcraftlogs.com/reports/ and its code. For a night in two reports, paste both.', true);
  if (!client) {
    $('setup').open = true;
    return say('Reading a report needs your own Warcraft Logs client ID. The steps are under the button.', true);
  }
  WDW.setClientId(client);
  if (WDW.signedIn(report.host)) return readReport(report);
  say('Taking you to Warcraft Logs to sign in…');
  await WDW.signIn(report);
});

// For browsers that keep the clipboard from a page opened as a file.
function copyOldWay(text) {
  const box = el('textarea');
  box.value = text;
  document.body.append(box);
  box.select();
  const copied = document.execCommand('copy');
  box.remove();
  if (!copied) throw new Error('not copied');
}

$('raids').addEventListener('change', (e) => show(+e.target.value));
async function copy(button, text) {
  try {
    await navigator.clipboard.writeText(text).catch(() => copyOldWay(text));
    button.textContent = 'Copied';
  } catch {
    say('Your browser blocked the copy. Allow clipboard access for this page and try again.', true);
  }
}
$('copy').addEventListener('click', () => copy($('copy'), importText));
$('share').addEventListener('click', async () =>
  copy($('share'), location.href.split('#')[0] + '#r=' + await WDW.packResult(shown)));

// Somebody's shared raid: only the results, with nothing to read or import.
async function openShared(packed) {
  document.body.classList.add('shared');
  try {
    results = [await WDW.unpackResult(packed)];
    $('gaps').textContent = results[0].wcl ? WCL_NOTE : '';
    show(0);
    $('results').hidden = false;
    oneRow();
  } catch {
    say('That link is damaged or was cut short. Ask for it again.', true);
  }
}
window.addEventListener('hashchange', () => location.reload());

// Whose prices the gold uses, and pasting your own.
function showPrices() {
  const own = WDW.ownPrices();
  const day = new Date((own || WDW.PRICES_DATE) + 'T12:00').toLocaleDateString([], { dateStyle: 'long' });
  $('priced').textContent = own
    ? `Gold uses your own prices from ${day}, and this page's list for anything they lack.`
    : `Gold uses this page's auction prices from ${day}.`;
  $('list').hidden = !own;
  if (shown) show(results.indexOf(shown));
}
$('prices').addEventListener('input', () => {
  const text = $('prices').value.trim();
  if (!text) return;
  $('prices').value = '';
  const ok = WDW.setOwnPrices(text);
  $('pasted').textContent = ok ? 'Saved in this browser.'
    : "Those aren't WhoDoesWhat's prices, or part is missing. Copy them again from the Import window.";
  $('pasted').classList.toggle('bad', !ok);
  if (ok) showPrices();
});
$('list').addEventListener('click', () => {
  WDW.setOwnPrices('');
  $('pasted').textContent = '';
  showPrices();
});
if (location.hash.startsWith('#r=')) {
  $('priced').textContent = 'Gold uses the prices of whoever shared this.';
  return openShared(location.hash.slice(3));
}
showPrices();
$('client').value = WDW.clientId();
$('redirect').textContent = WDW.redirectUrl();
WDW.finishSignIn().then((report) => {
  if (!report) return;
  $('link').value = report.codes.map((code) => `https://${report.host}.warcraftlogs.com/reports/${code}`).join(' ');
  readReport(report);
}).catch((error) => say(error.message, true));
})(globalThis.WDW = globalThis.WDW || {});
