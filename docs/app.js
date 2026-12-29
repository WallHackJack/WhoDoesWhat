// The page itself: takes a log file or a report link, and shows what raid.js makes
// of it, laid out like the addon's Consumes tab.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const ICONS = 'https://wow.zamimg.com/images/wow/icons/medium/';
const CLASS_COLORS = { Warrior: '#C69B6D', Paladin: '#F48CBA', Hunter: '#AAD372', Rogue: '#FFF468',
  Priest: '#FFFFFF', Shaman: '#0070DD', Mage: '#3FC7EB', Warlock: '#8788EE', Druid: '#FF7C0A' };

let piles = [], importText = '', busy = false;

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
function displayName(name) {
  const parts = name.split('-');
  return /^(Normal|PvP|Roleplay|RoleplayPvP|RP|RPPvP)$/i.test(parts[2] || '')
    ? parts[0] + ' ' + parts[1] : parts[0];
}

// `uses` added up by item, most used first: [{ id, name, icon, count }].
function itemTotals(uses) {
  const byItem = new Map();
  for (const spells of Object.values(uses)) for (const [spell, count] of Object.entries(spells)) {
    const [id, name, icon] = WDW.SPELLS[spell];
    const entry = byItem.get(id) || { id, name, icon, count: 0 };
    entry.count += count;
    byItem.set(id, entry);
  }
  return [...byItem.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const total = (list) => list.reduce((sum, item) => sum + item.count, 0);

function icons(list, big) {
  return el('div', 'icons', ...list.map((item) => {
    const img = el('img');
    img.alt = item.name;
    img.loading = 'lazy';
    // An icon that won't load leaves the item's initials.
    img.addEventListener('error', () => img.replaceWith(
      el('b', '', item.name.split(/[\s-]+/).map((w) => w[0]).join('').slice(0, 3))));
    img.src = ICONS + item.icon + '.jpg';
    const box = el('div', 'item', img, el('span', '', big ? 'x' + item.count : item.count > 1 ? String(item.count) : ''));
    box.title = `${item.name}, used ${item.count}`;
    return box;
  }));
}

function fight(title, result, edge, uses, classes, open) {
  const list = itemTotals(uses);
  const resultLine = el('div', 'result', result + ' ', el('span', '', total(list) + ' used'));
  const card = el('details', 'fight', el('summary', '',
    el('div', '', el('h3', '', title), resultLine),
    list.length ? icons(list, true) : el('div', 'none', 'Nothing used.')));
  card.style.setProperty('--edge', edge);
  card.open = open;
  const raiders = Object.keys(uses).map((who) => ({ who, list: itemTotals({ [who]: uses[who] }) }))
    .sort((a, b) => total(b.list) - total(a.list) || a.who.localeCompare(b.who));
  if (raiders.length) {
    card.append(el('div', 'raiders', ...raiders.map(({ who, list }) => {
      const name = el('div', 'name', displayName(who));
      if (CLASS_COLORS[classes[who]]) name.style.color = CLASS_COLORS[classes[who]];
      return el('div', 'raider', name, el('div', 'count', String(total(list))), icons(list, false));
    })));
  }
  return card;
}

// What the page can't be sure of, said under the results.
const CHILI_NOTE = ' Dragonbreath Chilies are an estimate: logs show only their fire, so this is the fewest that explain it.';

function show(index) {
  const piled = piles[index], sum = WDW.tally(piled);
  $('zone').textContent = piled.zone;
  $('day').textContent = new Date(piled.pulls[0].at * 1000).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
  $('fights').replaceChildren(
    ...sum.pulls.map((p, i) => fight(`${i + 1}. ${p.boss}`, p.kill ? 'Kill' : 'Wipe',
      p.kill ? 'var(--kill)' : 'var(--wipe)', p.uses, piled.classes, false)),
    fight('Between pulls', 'Trash', 'var(--trash)', sum.trash, piled.classes, false),
    fight('Everything used', Object.keys(sum.all).length + ' raiders', 'var(--gold)', sum.all, piled.classes, true));
}

async function finish(raids, gaps) {
  const withPulls = raids.filter((r) => r.pulls.length);
  if (!withPulls.length) throw new Error('There are no boss pulls in there, so there is nothing to show.');
  piles = withPulls.map(WDW.pile);
  importText = await WDW.encode(piles);
  $('raids').replaceChildren(...piles.map((p, i) => new Option(
    `${p.zone}, ${new Date(p.pulls[0].at * 1000).toLocaleDateString()}`, i)));
  $('raids').hidden = piles.length < 2;
  $('gaps').textContent = gaps + (raids.some((r) => r.chiliProcs.length) ? CHILI_NOTE : '');
  $('copy').textContent = 'Copy import text';
  show(0);
  $('results').hidden = false;
}

// ---------------------------------------------------------------------------
// Where it comes from
// ---------------------------------------------------------------------------

// One thing at a time, with whatever went wrong told on the page.
async function run(message, work) {
  if (busy) return;
  busy = true;
  $('results').hidden = true;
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
    'Read from Warcraft Logs, which only keeps what happens during fights, so something drunk between them '
    + 'counts only if it was still on at a pull. The combat log file has more.');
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
  if (!report) return say('Paste a link to a report, like https://forever.warcraftlogs.com/reports/ and its code.', true);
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
function copyOldWay() {
  const box = el('textarea');
  box.value = importText;
  document.body.append(box);
  box.select();
  const copied = document.execCommand('copy');
  box.remove();
  if (!copied) throw new Error('not copied');
}

$('raids').addEventListener('change', (e) => show(+e.target.value));
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(importText).catch(copyOldWay);
    $('copy').textContent = 'Copied';
  } catch {
    say('Your browser blocked the copy. Allow clipboard access for this page and try again.', true);
  }
});

$('client').value = WDW.clientId();
$('redirect').textContent = WDW.redirectUrl();
WDW.finishSignIn().then((report) => {
  if (!report) return;
  $('link').value = `https://${report.host}.warcraftlogs.com/reports/${report.code}`;
  readReport(report);
}).catch((error) => say(error.message, true));
})(globalThis.WDW = globalThis.WDW || {});
