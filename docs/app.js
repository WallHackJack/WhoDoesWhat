// The page itself: takes a log file or a report link, and shows what raid.js makes
// of it, laid out like the addon's Consumes tab.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;

let results = [], shown = null, importText = '', busy = false;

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

// What the page can't be sure of, said under the results.
const WCL_NOTE = 'Warcraft Logs only keeps what happens during fights. What was used between them is worked out '
  + 'from the buffs, stones and oils people had on later, so it is the fewest that explain those. A Flask of Natural Precision drunk between fights leaves no trace there at all. The combat log file has a little more. In Tempo and Stats, Windfury Totem is worked out from its hits when it was dropped before the pull.';
const CHILI_NOTE = ' Dragonbreath Chilies are an estimate: logs show only their fire, so this is the fewest that explain it.';

// An export's name, over what it says about itself.
const label = (id, text) => { $(id).querySelector('b').textContent = text; };
const safely = (work) => { try { work(); } catch (e) { console.error(e); } };
function show(index) {
  shown = results[index];
  WDW.showReport(shown);
  // Whatever a log throws at the others, the consumes still show.
  for (const tab of [WDW.showTempo, WDW.showStats, WDW.showEnchants]) try { tab(shown); } catch (e) { console.error(e); }
  label('share', 'Copy link');
  label('save', 'Save as a file');
}

// The tabs over a raid. A raid shared by link has only its consumes.
const TABS = ['tempo', 'consumes', 'stats', 'enchants'];
WDW.openTab = function (name) {
  for (const tab of TABS) {
    const on = tab === name, button = $('tab-' + tab);
    $(tab).hidden = !on;
    button.setAttribute('aria-selected', on);
    button.tabIndex = on ? 0 : -1;
  }
  $('switch').hidden = name !== 'tempo' || !$('fight-picks').children.length;
};
$('tabs').addEventListener('click', (e) => { if (e.target.id.startsWith('tab-')) { WDW.openTab(e.target.id.slice(4)); WDW.toTop(); } });
$('tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], at = TABS.indexOf(document.activeElement.id.slice(4));
  if (!step || at < 0) return;
  const next = TABS[(at + step + TABS.length) % TABS.length];
  WDW.openTab(next);
  WDW.toTop();
  $('tab-' + next).focus();
});

// The bar covers the top of the page: what is scrolled to stops under it, and so do the
// lists that hang from it.
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', $('bar').offsetHeight + 'px')).observe($('bar'));
// Back up to where the report starts, for whoever is past it.
WDW.toTop = function () {
  const past = $('results').getBoundingClientRect().top - $('bar').offsetHeight;
  if (past < 0) scrollBy(0, past);
};
for (const list of document.querySelectorAll('.drop')) {
  const button = document.querySelector(`[popovertarget=${list.id}]`);
  // Under its button, but never past the edge of the window.
  list.addEventListener('toggle', (e) => {
    button.setAttribute('aria-expanded', e.newState === 'open');
    if (e.newState !== 'open') return;
    // What was copied or saved last may be another page by now.
    if (list.id === 'exports' && !$('save').disabled) {
      label('share', 'Copy link');
      label('save', 'Save as a file');
    }
    const wide = document.documentElement.clientWidth, at = button.getBoundingClientRect();
    list.style.left = Math.max(8, Math.min(at.left, wide - list.offsetWidth - 8)) + 'px';
  });
}
window.addEventListener('resize', () => { for (const list of document.querySelectorAll('.drop:popover-open')) list.hidePopover(); });

// With a raid on the page the bar takes over from the header, and the places to read
// from wait behind New import.
function importing(on) {
  document.body.classList.toggle('importing', on);
  $('new').setAttribute('aria-expanded', on);
  $('new').textContent = on ? 'Close import' : 'New import';
}
function loaded(on) {
  $('results').hidden = $('bar').hidden = !on;
  document.body.classList.toggle('loaded', on);
}
$('new').addEventListener('click', () => {
  importing(!document.body.classList.contains('importing'));
  say('');
  scrollTo(0, 0);
});

// Brings the report up once there is one: Tempo first, unless it holds only the consumes. The
// same log counted differently stays on the tab it was on.
let fresh = true;
function reveal() {
  if (fresh) WDW.openTab(shown.pulls.some((p) => p.detail) ? 'tempo' : 'consumes');
  fresh = false;
  importing(false);
  loaded(true);
  scrollTo(0, 0);
}

// `parts` is what to show: [{ raid, from, to, start }], the last three only for part of one.
async function fill(parts, wcl) {
  const piles = parts.map((p) => WDW.pile(p.raid, p.from, p.to));
  results = piles.map((p, i) => ({ ...WDW.tally(p), zone: p.zone, classes: p.classes, specs: p.specs,
    at: p.pulls.length ? p.pulls[0].at : Math.floor(parts[i].start), wcl }));
  WDW.recallParses(results);
  $('raids').replaceChildren(...results.map((r, i) => new Option(
    `${r.zone}, ${new Date(r.at * 1000).toLocaleDateString()}`, i)));
  $('zone').hidden = piles.length > 1;
  $('raids').hidden = piles.length < 2;
  label('copy', 'Copy import text');
  // The addon finds its raid by the pulls.
  const known = piles.filter((p) => p.pulls.length);
  $('copy').disabled = !known.length;
  safely(() => WDW.keepGrades(results));
  show(0);
  const mine = results, text = await WDW.encode(known);
  if (results === mine) importText = text;
}

async function finish(raids, gaps, wcl) {
  const withPulls = raids.filter((r) => r.pulls.length);
  fresh = true;
  if (!withPulls.length) throw new Error('There are no boss pulls in there, so there is nothing to show.');
  $('gaps').textContent = gaps + (raids.some((r) => r.chiliProcs.length) ? CHILI_NOTE : '');
  $('counts').hidden = !!wcl;
  if (!wcl) return pickFrom(withPulls);
  await fill(withPulls.map((raid) => ({ raid })), wcl);
  reveal();
}

// ---------------------------------------------------------------------------
// Which part of a log counts
// ---------------------------------------------------------------------------

// Every stretch of every raid in the log, the first and last picked in the window, and
// the ones the report was made from, if it has been.
let rows = [], first = 0, last = 0, made = null;

const clock = (at) => new Date(at * 1000).toLocaleTimeString([], { timeStyle: 'short' });

function describe(pulls) {
  const kills = pulls.filter((p) => p.kill).length, wipes = pulls.length - kills;
  return [wipes && (wipes > 1 ? wipes + ' wipes' : 'Wipe'), kills && (kills > 1 ? kills + ' kills' : 'Kill')].filter(Boolean).join(', ');
}

function pickFrom(raids) {
  rows = [];
  made = null;
  for (const raid of raids) {
    const own = WDW.stretches(raid);
    own.forEach((s, i) => rows.push({ ...s, raid, name: s.pulls.length ? s.pulls[0].boss
      : i === 0 ? `Trash before ${own[1].pulls[0].boss}` : `Trash after ${own[i - 1].pulls[0].boss}` }));
  }
  const list = [el('div', 'stretch-head', el('span'), el('span', '', 'Start'), el('span', '', 'End'))];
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
      boss ? WDW.faceOf(row.pulls[0].enc) : el('span'),
      choice('first', 'Start with', () => pick(i, Math.max(i, last))),
      choice('last', 'End with', () => pick(Math.min(i, first), i)),
      boss ? el('div', '', el('b', '', row.name), el('i', '', describe(row.pulls))) : el('div', '', row.name),
      el('time', '', `${clock(row.start)} to ${clock(row.end)}`));
    row.box.style.setProperty('--edge', !boss ? 'var(--trash)' : row.pulls.some((p) => p.kill) ? 'var(--kill)' : 'var(--wipe)');
    list.push(row.box);
  });
  $('stretches').replaceChildren(...list);
  pick(0, rows.length - 1);
  choose();
}

function pick(from, to) {
  first = from;
  last = to;
  rows.forEach((row, i) => {
    row.box.classList.toggle('in', i >= first && i <= last);
    row.box.querySelector('[name=first]').checked = i === first;
    row.box.querySelector('[name=last]').checked = i === last;
  });
  $('everything').disabled = first === 0 && last === rows.length - 1;
}

function rangeName() {
  if (first === 0 && last === rows.length - 1) return 'The whole log';
  return first === last ? `Only ${rows[first].name}` : `${rows[first].name} to ${rows[last].name}`;
}

// The window: closed without the button, it leaves things as they were and a way back.
function choose() {
  $('make').textContent = made ? 'Update the report' : 'Make the report';
  $('unmade').hidden = true;
  $('range').showModal();
  $('stretches').scrollTop = 0;
}
$('counts').addEventListener('click', choose);
$('choose').addEventListener('click', choose);
$('range').addEventListener('close', () => {
  if (made) pick(...made); else $('unmade').hidden = false;
});
$('cancel').addEventListener('click', () => $('range').close());
$('make').addEventListener('click', async () => {
  made = [first, last];
  const parts = [];
  for (const row of rows.slice(first, last + 1)) {
    const part = parts[parts.length - 1];
    if (part && part.raid === row.raid) part.to = row.to;
    else parts.push({ raid: row.raid, from: row.from, to: row.to, start: row.start });
  }
  $('counts').textContent = rangeName();
  $('range').close();
  await fill(parts);
  reveal();
});
$('everything').addEventListener('click', () => pick(0, rows.length - 1));

// ---------------------------------------------------------------------------
// Where it comes from
// ---------------------------------------------------------------------------

// One thing at a time, with whatever went wrong told on the page.
async function run(message, work) {
  if (busy) return;
  busy = true;
  const before = !$('results').hidden;
  loaded(false);
  $('unmade').hidden = true;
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
    // Nothing came of it, so the raid that was there still is.
    if (before) loaded(true);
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
  // Its parses follow by themselves: the visitor is signed in and the report is known.
  WDW.addParses(results, report).catch((e) => console.error(e));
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
async function copy(id, text) {
  try {
    await navigator.clipboard.writeText(text).catch(() => copyOldWay(text));
    label(id, 'Copied');
  } catch {
    label(id, 'Blocked. Allow clipboard access and try again');
  }
}
$('copy').addEventListener('click', () => copy('copy', importText));
$('share').addEventListener('click', async () =>
  copy('share', location.href.split('#')[0] + '#r=' + await WDW.packResult(shown)));

// The whole raid, fights and all, as a page of its own (save.js).
$('save').addEventListener('click', async () => {
  if (WDW.offerParses(shown) && !await WDW.askParses(results, true)) return;
  $('save').disabled = true;
  label('save', 'Saving…');
  try {
    await WDW.saveFile(shown, $('gaps').textContent,
      { tab: TABS.find((tab) => !$(tab).hidden), tempo: WDW.tempoPlace(), stats: WDW.statsPlace() });
    label('save', 'Saved');
  } catch (error) {
    console.error(error);
    label('save', "Couldn't make the file. Reload the page and try again");
  }
  $('save').disabled = false;
});

// Somebody's shared raid: only the results, with nothing to read or import.
async function openShared(unpacking, damaged) {
  document.body.classList.add('shared');
  $('home').href = './';
  $('priced').textContent = 'Gold uses the prices of whoever shared this.';
  try {
    const { result, note, made, place } = await unpacking;
    if (WDW.saved) {
      if (made) $('made').textContent = `Generated on ${new Date(made).toLocaleDateString([], { dateStyle: 'medium' })}`;
      $('back').textContent = 'Return to live WhoDoesWhat Site';
    }
    results = [result];
    $('gaps').textContent = note;
    show(0);
    reveal();
    // A saved file opens on what was on the screen when it was saved.
    if (place) safely(() => {
      WDW.openTab(place.tab);
      WDW.tempoPlace(place.tempo);
      WDW.statsPlace(place.stats);
    });
  } catch {
    say(damaged, true);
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
  if (shown) WDW.showReport(shown);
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
WDW.openParses = () => WDW.askParses(results);
if (WDW.saved) return openShared(WDW.openSaved(), 'This file is damaged or was cut short. Ask for it again.');
if (location.hash.startsWith('#r=')) {
  return openShared(WDW.unpackResult(location.hash.slice(3)).then((result) => ({ result, note: result.wcl ? WCL_NOTE : '' })),
    'That link is damaged or was cut short. Ask for it again.');
}
showPrices();
$('client').value = WDW.clientId();
$('redirect').textContent = WDW.redirectUrl();
WDW.finishSignIn().then((report) => {
  if (!report) return;
  if (report.window) return say('You are signed in. Close this window and go back to your raid.');
  $('link').value = report.codes.map((code) => `https://${report.host}.warcraftlogs.com/reports/${code}`).join(' ');
  readReport(report);
}).catch((error) => say(error.message, true));
})(globalThis.WDW = globalThis.WDW || {});
