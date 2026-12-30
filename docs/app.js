// The page itself: takes a log file or a report link, and shows what raid.js makes
// of it, laid out like the addon's Reports tab.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;

// `shown` is a raid's result, `current` that raid as it stands on the page: { id, kind, result, note, text, range }.
let shown = null, current = null, busy = false;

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
  + 'from the buffs, stones and oils people had on later, so it is the fewest that explain those. A Flask of Natural Precision drunk between fights leaves no trace there at all. The combat log file has a little more. In Tempo and Stats, Windfury Totem is worked out from its hits when it was dropped before the pull, and a potion drunk before the pull can be missing from the grade.';
const CHILI_NOTE = ' Dragonbreath Chilies are an estimate: logs show only their fire, so this is the fewest that explain it.';

// An export's name, over what it says about itself.
const label = (id, text) => { $(id).querySelector('b').textContent = text; };
const safely = (work) => { try { work(); } catch (e) { console.error(e); } };
function show(raid) {
  current = raid;
  shown = raid.result;
  if (raid.id) shown.label = WDW.keptLabel(raid.id);
  document.body.classList.remove('whole');
  WDW.showReport(shown);
  // Whatever a log throws at the others, the consumes still show. One kept from an older page
  // may lack what a tab wants by now, and must not leave another raid's there.
  for (const [id, tab] of [['tempo', WDW.showTempo], ['stats', WDW.showStats], ['enchants', WDW.showEnchants]]) {
    try { tab(shown); } catch (e) {
      console.error(e);
      $(id).replaceChildren(el('p', 'note', "This can't be shown. If the raid was opened a while ago, read its log again."));
    }
  }
  $('gaps').textContent = raid.note;
  // The part that counts can change only while its log is still open here.
  $('counts').textContent = raid.range;
  $('counts').hidden = !raid.parts;
  $('from').textContent = raid.parts || !raid.kind ? '' : WDW.kindName(raid.kind);
  $('copy').disabled = !raid.text;
  // A shared raid says so as well, whatever it came in.
  $('less-sure').hidden = !WDW.fromReport(raid.result);
  $('less-sure').open = false;
  document.body.classList.toggle('plain', raid.kind === 'link' || !!raid.plain);
  label('save', 'Save as a file');
  label('copy', 'Export to addon');
  WDW.markRaid(raid.id);
  if (raid.id) address(raid.id);
  $('better').hidden = !WDW.betterCopy(raid.id);
  if (raid.id) safely(() => WDW.pricedRaid(raid.id, WDW.raidCost(shown)));
  showPrices();
}

// The raid on the page was given another name, guild or icon, here or in another tab.
document.addEventListener('wdw-kept', () => {
  if (WDW.totalsOpen() || !current || !current.id || !WDW.isKept(current.id)) return;
  shown.label = WDW.keptLabel(current.id);
  $('zone').textContent = WDW.raidName(shown);
});

// What was on the screen, for this tab to come back to when it is loaded again.
const LAST = 'wdw.place';
const placeNow = () => ({ tab: TABS.find((tab) => !$(tab).hidden), tempo: WDW.tempoPlace(), stats: WDW.statsPlace() });
function goTo(place) {
  WDW.openTab(place.tab);
  WDW.tempoPlace(place.tempo);
  WDW.statsPlace(place.stats);
}
if (!WDW.saved) addEventListener('pagehide', () => safely(() => {
  if (current && current.id && !document.body.classList.contains('whole') && !document.body.classList.contains('shared')) sessionStorage.setItem(LAST, JSON.stringify({ id: current.id, place: placeNow() }));
}));

// The address says which kept raid is on the page, so that loading it again, Back and Forward go
// where they should: #raid=id, #totals for all of them, or nothing for the start page.
const TOTALS = '#totals', inAddress = () => (/^#raid=([\w-]+)$/.exec(location.hash) || [])[1];
function address(id, hash = id ? '#raid=' + id : '') {
  if (document.body.classList.contains('shared') || location.hash === hash) return;
  history.pushState(null, '', location.pathname + hash);
}
function goHome() {
  current = shown = null;
  document.body.classList.remove('whole');
  loaded(false);
  importing(false);
  $('unmade').hidden = true;
  if ($('kept-list').matches(':popover-open')) $('kept-list').hidePopover();
  WDW.markRaid(null);
  say('');
  address();
  scrollTo(0, 0);
}
async function route() {
  const id = inAddress(), last = JSON.parse(sessionStorage.getItem(LAST) || 'null');
  if (busy) return;
  if (location.hash === TOTALS) return WDW.totalsOpen() ? undefined : WDW.keptReady().then(WDW.openTotals);
  if (!id) return goHome();
  if (current && current.id === id && !WDW.totalsOpen() && !$('results').hidden) return;
  if (await WDW.openKept(id, last && last.id === id ? last.place : null)) return;
  goHome();
  say("That raid isn't kept in this browser any more. Read its log or report again.", true);
}
$('home').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || document.body.classList.contains('shared')) return;
  e.preventDefault();
  if (!busy) goHome();
});

// One of the raids kept in this browser (kept.js); false if it can't be.
let justRead = [];
WDW.openKept = async function (id, place) {
  if (busy) return false;
  // A link's page has only that raid.
  if (document.body.classList.contains('shared')) {
    location.hash = 'raid=' + id;
    return true;
  }
  busy = true;
  let opened = false;
  try {
    const got = await WDW.takeRaid(id), mine = justRead.find((raid) => raid.id === id);
    if (!got) throw new Error('gone');
    let raid = mine;
    if (!raid) {
      const { result, note, importText } = await WDW.unpackRaid(got.bytes);
      // The visitor's own raids go by today's prices.
      if (got.raid.kind === 'log' || got.raid.kind === 'wcl') delete result.prices;
      raid = { id, kind: got.raid.kind, result, note, text: importText, range: got.raid.range };
    }
    say('');
    $('unmade').hidden = true;
    if ($('kept-list').matches(':popover-open')) $('kept-list').hidePopover();
    show(raid);
    fresh = true;
    reveal();
    if (place) safely(() => goTo(place));
    opened = true;
  } catch (e) {
    console.error(e);
    say("That raid couldn't be opened. Read its log or file again.", true);
  }
  busy = false;
  return opened;
};

// All the raids kept in this browser added up (totals.js), in place of one raid.
WDW.openTotals = async function () {
  if (busy) return;
  // As in openKept.
  if (document.body.classList.contains('shared') && !WDW.fileTotals) {
    location.hash = TOTALS;
    return;
  }
  say('');
  $('unmade').hidden = true;
  if ($('kept-list').matches(':popover-open')) $('kept-list').hidePopover();
  document.body.classList.add('whole');
  address(null, TOTALS);
  WDW.markRaid(null);
  importing(false);
  loaded(true);
  scrollTo(0, 0);
  await WDW.drawTotals(true);
};
$('to-totals').addEventListener('click', () => WDW.openTotals());
// One of the raids in a file of the guild totals: only its consumes.
WDW.openInFile = function (result) {
  show({ id: null, kind: '', result, note: '', text: '', plain: true });
  WDW.openTab('consumes');
  scrollTo(0, 0);
};

// Keeps a raid that isn't the visitor's own, from a saved file's text.
async function keepFile(text) {
  const bytes = WDW.bytesOfText(text);
  return WDW.keepRaid('file', (await WDW.unpackRaid(bytes)).result, bytes);
}

// The tabs over a raid. One from an old link has only its consumes.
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
const SAVES_RAID = $('save').querySelector('small').textContent;
const SAVES_TOTALS = "The guild's totals and what each raid used as one page, to send or upload to Discord. Raids you only have from Warcraft Logs go in as a name and a link.";
for (const list of document.querySelectorAll('.drop')) {
  const button = document.querySelector(`[popovertarget=${list.id}]`);
  // Under its button, but never past the edge of the window.
  list.addEventListener('toggle', (e) => {
    button.setAttribute('aria-expanded', e.newState === 'open');
    if (e.newState !== 'open') return;
    // What was copied or saved last may be another page by now.
    if (list.id === 'exports' && !$('save').disabled) {
      label('save', 'Save as a file');
      label('copy', 'Export to addon');
    }
    if (list.id === 'exports') $('save').querySelector('small').textContent = WDW.totalsOpen() ? SAVES_TOTALS : SAVES_RAID;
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
async function fill(parts, wcl, gaps) {
  justRead = await keepParts(parts, wcl, gaps);
  show(justRead[0]);
}
// Works them out and keeps them: as show() takes them.
async function keepParts(parts, wcl, gaps) {
  const piles = parts.map((p) => WDW.pile(p.raid, p.from, p.to));
  const results = piles.map((p, i) => ({ ...WDW.tally(p), zone: p.zone, classes: p.classes, specs: p.specs,
    at: p.pulls.length ? p.pulls[0].at : Math.floor(parts[i].start), wcl, guild: parts[i].raid.guild }));
  safely(() => WDW.keepGrades(results));
  const out = [];
  for (const [i, result] of results.entries()) {
    const raid = { kind: wcl ? 'wcl' : 'log', result, note: noteOf(gaps, parts[i].raid), range: parts[i].range || '', parts: !wcl,
      // The addon finds its raid by the pulls.
      text: piles[i].pulls.length ? await WDW.encode([piles[i]]) : '' };
    // A stretch of trash alone isn't a raid to come back to.
    if (result.pulls.length) try {
      raid.id = await WDW.keepRaid(raid.kind, result, await WDW.packRaid(result, raid.note, null, raid.text), raid.range);
    } catch (e) { console.error(e); }
    out.push(raid);
  }
  WDW.countReports(results);
  return out;
}

const noteOf = (gaps, raid) => gaps + (raid.chiliProcs.length ? CHILI_NOTE : '');

async function finish(raids, gaps, wcl) {
  const withPulls = raids.filter((r) => r.pulls.length);
  fresh = true;
  if (!withPulls.length) throw new Error('There are no boss pulls in there, so there is nothing to show.');
  if (!wcl) {
    made = null;
    justRead = [];
    pickFrom(withPulls);
    return choose();
  }
  await fill(withPulls.map((raid) => ({ raid })), wcl, gaps);
  reveal();
  showOthers();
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
  for (const raid of raids) {
    const own = WDW.stretches(raid);
    own.forEach((s, i) => rows.push({ ...s, raid, name: s.pulls.length ? s.pulls[0].boss
      : i === 0 ? `Trash before ${own[1].pulls[0].boss}` : `Trash after ${own[i - 1].pulls[0].boss}` }));
  }
  const list = [el('div', 'stretch-head', el('span'), el('span', '', 'Start'), el('span', '', 'End'))];
  rows.forEach((row, i) => {
    if (raids.length > 1 && (!i || rows[i - 1].raid !== row.raid)) {
      const day = new Date(row.start * 1000).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
      const whole = el('input');
      Object.assign(whole, { type: 'radio', name: 'whole', value: i });
      whole.addEventListener('change', () => pick(i, rows.findLastIndex((r) => r.raid === row.raid)));
      row.whole = whole;
      // The name picks it too.
      list.push(el('label', 'stretch-raid', el('span', '', whole), el('h3', '', `${row.raid.zone}, ${day}`)));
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
}

function pick(from, to) {
  first = from;
  last = to;
  rows.forEach((row, i) => {
    row.box.classList.toggle('in', i >= first && i <= last);
    row.box.querySelector('[name=first]').checked = i === first;
    row.box.querySelector('[name=last]').checked = i === last;
    if (row.whole) row.whole.checked = i === first && last === rows.findLastIndex((r) => r.raid === row.raid);
  });
  $('everything').disabled = first === 0 && last === rows.length - 1;
}

function rangeName(first, last) {
  if (first === 0 && last === rows.length - 1) return logs.length > 1 ? `All ${logs.length} logs` : 'The whole log';
  // The raid's own name stands above this one.
  const { raid } = rows[first], until = rows[last].raid;
  if ((rows[first - 1] || {}).raid !== raid && (rows[last + 1] || {}).raid !== until) {
    return raid === until ? 'The whole raid' : `${new Set(rows.slice(first, last + 1).map((row) => row.raid)).size} whole raids`;
  }
  return first === last ? `Only ${rows[first].name}` : `${rows[first].name} to ${rows[last].name}`;
}

// More than one raid came of it, and only the first is on the page: the list has the rest.
function showOthers() {
  if (justRead.length > 1) $('kept-list').showPopover();
}

// The window: closed without the button, it leaves things as they were and a way back.
function choose() {
  $('make').textContent = made ? 'Update the report' : 'Make the report';
  $('unmade').hidden = true;
  logNote('');
  $('range').showModal();
  $('stretches').scrollTop = 0;
}
$('how').addEventListener('click', () => $('how-to').showModal());
$('how-close').addEventListener('click', () => $('how-to').close());
$('counts').addEventListener('click', choose);
$('choose').addEventListener('click', choose);
$('range').addEventListener('close', () => {
  if (made) pick(...made); else $('unmade').hidden = false;
});
$('cancel').addEventListener('click', () => $('range').close());
$('make').addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  made = [first, last];
  const parts = [];
  for (let i = first; i <= last; i++) {
    const row = rows[i], part = parts[parts.length - 1];
    if (part && part.raid === row.raid) Object.assign(part, { to: row.to, last: i });
    else parts.push({ raid: row.raid, from: row.from, to: row.to, start: row.start, first: i, last: i });
  }
  for (const part of parts) part.range = rangeName(part.first, part.last);
  $('range').close();
  try {
    await fill(parts, undefined, JUJU_NOTE);
    reveal();
    showOthers();
  } finally { busy = false; }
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
    // What it has to say for itself, if anything.
    say(await work() || '');
  } catch (error) {
    // fetch's own failure says nothing a visitor can use.
    say(error instanceof TypeError && /fetch/i.test(error.message)
      ? "Couldn't reach Warcraft Logs. Check your connection, or whether an ad blocker stops this page."
      : error.message, true);
    // Nothing came of it, so the raid that was there still is.
    if (before) loaded(true);
    $('status').scrollIntoView({ block: 'nearest' });
  }
  // The raid that was there has gone from the page, so from the address too.
  if ($('results').hidden) { current = null; address(); }
  progress(null);
  busy = false;
}

// The logs being shown, earliest first: [{ file, at, until }], and the reader that has been
// through them. One night can be split over several files.
let logs = [], reading = null;
const JUJU_NOTE = "Jujus drunk during the log aren't in it, because the game leaves them out. Ones worn at a pull are counted.";

const sameFile = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

// Reads `files` as one log and makes them the ones shown, if they hold up. The ones already
// read aren't read again if the rest come after them. Returns the names of those that added
// nothing, others having their time already.
async function readLogs(files, onProgress) {
  const next = [];
  for (const file of files) {
    if (next.some((log) => sameFile(log.file, file))) continue;
    const at = await WDW.logStart(file);
    if (at === null) throw new Error(files.length > 1 ? `${file.name} doesn't look like a WoW combat log.` : "That doesn't look like a WoW combat log.");
    next.push({ file, at });
  }
  next.sort((a, b) => a.at - b.at);
  const kept = reading && logs.length <= next.length && logs.every((log, i) => sameFile(log.file, next[i].file)) ? logs.length : 0;
  const reader = kept ? reading : WDW.logReader(), idle = [];
  // Half read, it's no use to anyone.
  reading = null;
  const all = next.slice(kept).reduce((sum, { file }) => sum + file.size, 0);
  let done = 0;
  for (const [i, log] of next.entries()) {
    if (i < kept) { next[i] = logs[i]; continue; }
    reader.next();
    await WDW.readLogFile(log.file, reader, (share) => onProgress((done + share * log.file.size) / all));
    done += log.file.size;
    log.until = reader.until();
    if (!reader.fresh) idle.push(log);
  }
  if (!reader.raids.some((raid) => raid.pulls.length)) throw new Error('There are no boss pulls in there, so there is nothing to show.');
  logs = next.filter((log) => !idle.includes(log));
  reading = reader;
  return idle.map((log) => log.file.name);
}

const readLogFiles = (files) => run(files.length > 1 ? `Reading ${files.length} logs…` : `Reading ${files[0].name}…`, async () => {
  // These take the place of whatever was there, unless they can't be read.
  const before = [logs, reading];
  logs = [];
  reading = null;
  let idle;
  try { idle = await readLogs(files, progress); } catch (e) { [logs, reading] = before; throw e; }
  showLogs();
  await finish(reading.raids, JUJU_NOTE);
  if (idle.length) logNote(alreadyIn(idle));
});

const isLog = (file) => /\.txt$/i.test(file.name), isPage = (file) => /\.html?$/i.test(file.name);

// Logs, or raids saved as files: those are all kept, and the last one is opened.
async function readFiles(files) {
  const other = files.find((file) => !isLog(file) && !isPage(file));
  if (other) return run('', () => { throw new Error(`${other.name} isn't a combat log. Those are .txt files with names starting in WoWCombatLog.`); });
  const pages = files.filter(isPage), texts = files.filter(isLog);
  let id = null;
  if (pages.length) await run(pages.length > 1 ? `Opening ${pages.length} files…` : `Opening ${pages[0].name}…`, async () => {
    for (const page of pages) {
      const text = await WDW.textInFile(page);
      if (!text && await WDW.isTotalsFile(page)) throw new Error(`${page.name} is a guild's totals, not one raid. Open it by itself: double-click it.`);
      if (!text) throw new Error(`${page.name} isn't a raid saved from this site.`);
      try { id = await keepFile(text); } catch (e) {
        console.error(e);
        throw new Error(`${page.name} is damaged or was cut short. Ask for it again.`);
      }
    }
  });
  if (texts.length > 1 && await areNights(texts)) return readMany(texts);
  if (texts.length) return readLogFiles(texts);
  if (id) await WDW.openKept(id);
}

// ---------------------------------------------------------------------------
// Many logs at once: every whole raid in them goes in the list, with nothing to pick
// ---------------------------------------------------------------------------

const HOUR = 3600;
// More than one night's: too far apart for one raid.
async function areNights(files) {
  const starts = (await Promise.all(files.map(WDW.logStart))).filter((at) => at !== null).sort((a, b) => a - b);
  return starts.length > 1 && starts.at(-1) - starts[0] > 18 * HOUR;
}

// The logs read this way before, so that a whole folder can be chosen again and only what is
// new gets read: { [file]: { until, raids: [{ zone, pulls: [[encounter, time]], people }] } }.
const READ_BEFORE = 'wdw.logs', MOST_REMEMBERED = 300;
const fileKey = (file) => [file.name, file.size, file.lastModified].join('|');
function readBefore() {
  try { return JSON.parse(localStorage.getItem(READ_BEFORE)) || {}; } catch { return {}; }
}
function rememberLog(log) {
  const all = { ...readBefore() }, key = fileKey(log.file);
  delete all[key];
  all[key] = { until: log.until, raids: log.raids };
  try { localStorage.setItem(READ_BEFORE, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-MOST_REMEMBERED)))); } catch (e) { console.warn(e); }
}

// Which of `logs`, earliest first, needn't be read: all their raids are in the list from a
// combat log already, and no log to be read could have the rest of one.
async function doneLogs(logs) {
  const before = readBefore(), done = new Set();
  for (const log of logs) {
    const was = before[fileKey(log.file)];
    if (!was) continue;
    log.until = was.until;
    let all = true;
    for (const raid of was.raids) all = all && (await WDW.copiesOf(raid.pulls, raid.people, raid.zone)).some((c) => c.sure && c.all);
    if (all) done.add(log);
  }
  for (let size = -1; size !== done.size;) {
    size = done.size;
    logs.forEach((log, i) => {
      if (!done.has(log)) return;
      const last = logs[i - 1], next = logs[i + 1];
      if ((last && !done.has(last) && log.at - (last.until ?? last.at + 12 * HOUR) < WDW.SAME_RAID_SECONDS)
        || (next && !done.has(next) && next.at - log.until < WDW.SAME_RAID_SECONDS)) done.delete(log);
    });
  }
  return done;
}

async function readMany(files, again) {
  const logs = [], bad = [], count = { added: 0, filled: 0, updated: 0, had: 0, dungeons: 0 };
  let skipped = [], read = 0;
  const raidsSoFar = () => count.added + count.filled + count.updated;

  // One raid into the list.
  async function take(raid) {
    const pulls = raid.pulls.map((p) => [p.enc, p.at]), people = Object.keys(raid.classes).map((guid) => raid.names[guid]).filter(Boolean);
    if (WDW.isDungeon({ pulls, who: people })) { count.dungeons++; return null; }
    const copies = await WDW.copiesOf(pulls, people, raid.zone), sure = copies.filter((c) => c.sure);
    if (sure.some((c) => c.all && c.more)) count.had++;
    else {
      const [{ id }] = await keepParts([{ raid, range: 'The whole raid' }], undefined, JUJU_NOTE);
      if (!id) throw new Error("A raid couldn't be kept.");
      count[sure.length ? 'updated' : copies.some((c) => c.wcl || c.need || c.brief) ? 'filled' : 'added']++;
      // The Warcraft Logs copy has nothing that this one lacks.
      await WDW.dropRaids(copies.filter((c) => c.wcl && !c.more).map((c) => c.id));
    }
    return { zone: raid.zone, pulls, people };
  }

  await run(`Looking through ${files.length} logs…`, async () => {
    for (const file of files) {
      if (logs.some((log) => sameFile(log.file, file))) continue;
      const at = isLog(file) ? await WDW.logStart(file) : null;
      if (at === null) bad.push(file.name); else logs.push({ file, at, raids: [] });
    }
    if (!logs.length) throw new Error("None of those look like WoW combat logs. Their names start with WoWCombatLog.");
    logs.sort((a, b) => a.at - b.at);
    const done = again ? new Set() : await doneLogs(logs), todo = logs.filter((log) => !done.has(log));
    skipped = [...done].map((log) => log.file);
    const all = todo.reduce((sum, { file }) => sum + file.size, 0);
    let bytes = 0, reader = null, chain = [];
    // Takes the raids that can't go on after `next`, then lets go of them: a night's worth
    // of fights is a lot to hold.
    const settle = async (next) => {
      for (const raid of [...reader.raids]) {
        if (next - raid.last < WDW.SAME_RAID_SECONDS) continue;
        reader.raids.splice(reader.raids.indexOf(raid), 1);
        if (!raid.pulls.length) continue;
        const from = chain.filter((log) => log.at <= raid.last && log.until >= raid.first);
        try {
          const kept = await take(raid);
          if (kept) for (const log of from) log.raids.push(kept);
        } catch (e) {
          console.error(e);
          for (const log of from) if (!bad.includes(log.file.name)) { bad.push(log.file.name); log.failed = true; }
        }
      }
      if (reader.raids.length) return;
      for (const log of chain) if (!log.failed) rememberLog(log);
      chain = [];
      reader = null;
    };
    for (const [i, log] of todo.entries()) {
      say(`Reading log ${i + 1} of ${todo.length}, ${log.file.name}…${raidsSoFar() ? ` Raids so far: ${raidsSoFar()}.` : ''}`);
      reader = reader || WDW.logReader();
      reader.next();
      try {
        await WDW.readLogFile(log.file, reader, (share) => progress((bytes + share * log.file.size) / all));
        log.until = reader.until();
        chain.push(log);
        read++;
      } catch (e) {
        console.error(e);
        bad.push(log.file.name);
        if (!reader.until()) reader = null;
      }
      bytes += log.file.size;
      // One from the same time as this is someone else's, maybe of another group, so it is
      // read by itself.
      const next = todo[i + 1];
      if (reader) await settle(next && next.at > reader.until() - 60 ? next.at : Infinity);
    }
    return '';
  });
  if (!logs.length) return;
  sayMany({ count, bad, read, skipped });
}
function sayMany({ count, bad, read, skipped }) {
  const raids = (n) => `${n} raid${n === 1 ? '' : 's'}`, logs = (n) => `${n} log${n === 1 ? '' : 's'}`;
  const said = [
    count.added && `${raids(count.added)} added`,
    count.filled && `${raids(count.filled)} filled in from the log`,
    count.updated && `${raids(count.updated)} read again, now up to date`,
    count.had && `${raids(count.had)} left alone, since you have more of ${count.had === 1 ? 'it' : 'them'} already`,
    count.dungeons && `${count.dungeons} dungeon${count.dungeons === 1 ? '' : 's'} left out`,
  ].filter(Boolean), still = WDW.lesserRaids(), lines = [];
  if (read) lines.push(el('span', '', `Read ${logs(read)}: ${said.join(', ') || 'no raids in there'}.`));
  if (skipped.length) lines.push(el('span', 'had', `${skipped.length === 1 && !read ? 'That log was' : `${logs(skipped.length)} ${skipped.length === 1 ? 'was' : 'were'}`} read before, and all the raids in ${skipped.length === 1 ? 'it' : 'them'} are in your list. `,
    pressing(skipped.length === 1 ? 'Read it again' : 'Read them again', () => { if (!busy) readMany(skipped, true); })));
  if (bad.length) lines.push(el('span', 'unread', `Couldn't read ${bad.join(', ')}.`));
  if (still) lines.push(el('span', '', `${raids(still)} in your list still ${still === 1 ? 'needs its' : 'need their'} combat log.`));
  const status = $('status');
  status.classList.remove('bad');
  status.replaceChildren(...lines.map((line) => el('span', 'line', line)));
  status.hidden = !lines.length;
  status.scrollIntoView({ block: 'nearest' });
}
function pressing(text, press) {
  const b = el('button', '', text);
  b.type = 'button';
  b.addEventListener('click', press);
  return b;
}

const alreadyIn = (names) => `${names.join(' and ')} added nothing: the other logs already cover that time.`;

function logNote(text, bad) {
  $('log-note').textContent = text;
  $('log-note').classList.toggle('bad', !!bad);
}

function showLogs() {
  $('log-list').replaceChildren(...logs.map((log) => {
    const drop = el('button', '', 'Remove');
    drop.type = 'button';
    drop.setAttribute('aria-label', `Remove ${log.file.name}`);
    drop.hidden = logs.length < 2;
    drop.addEventListener('click', () => changeLogs(logs.filter((other) => other !== log).map((other) => other.file)));
    const day = new Date(log.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' });
    return el('li', '', el('b', '', log.file.name), el('span', '', `${day}, ${clock(log.at)} to ${clock(log.until)}`), drop);
  }));
  $('everything').textContent = logs.length > 1 ? 'All logs' : 'Whole log';
}

// Adds or removes logs with the window open. What was picked stays picked, unless it was
// everything or has gone.
async function changeLogs(files) {
  if (busy) return;
  busy = true;
  const before = [logs, reading], had = rows, wasAll = first === 0 && last === rows.length - 1;
  const spot = ([from, to]) => {
    const a = rows.findIndex((row) => row.start === had[from].start), b = rows.findIndex((row) => row.end === had[to].end);
    return a < 0 || b < a ? [0, rows.length - 1] : [a, b];
  };
  const controls = [...$('range').querySelectorAll('button, input')].filter((c) => !c.disabled);
  for (const c of controls) c.disabled = true;
  $('add-log').classList.add('off');
  $('log-progress').hidden = false;
  $('log-progress').value = 0;
  logNote(`Reading ${files.length > 1 ? files.length + ' logs' : files[0].name}…`);
  let note = '', bad = false;
  try {
    const idle = await readLogs(files, (share) => { $('log-progress').value = share; });
    const picked = [first, last];
    pickFrom(reading.raids.filter((raid) => raid.pulls.length));
    if (!wasAll) pick(...spot(picked));
    if (made) made = spot(made);
    if (idle.length) note = alreadyIn(idle);
  } catch (error) {
    // A reader that was half added to is spoiled: back to the logs there were.
    if (!reading) {
      logs = [];
      try {
        await readLogs(before[0].map((log) => log.file), (share) => { $('log-progress').value = share; });
        pickFrom(reading.raids.filter((raid) => raid.pulls.length));
        made = null;
      } catch (e) { console.error(e); }
    }
    logs = before[0];
    note = error.message;
    bad = true;
  }
  for (const c of controls) c.disabled = false;
  $('everything').disabled = first === 0 && last === rows.length - 1;
  $('add-log').classList.remove('off');
  $('log-progress').hidden = true;
  showLogs();
  logNote(note, bad);
  busy = false;
}
const addLogs = (files) => {
  const more = files.filter((file) => isLog(file) && !logs.some((log) => sameFile(log.file, file)));
  if (more.length) changeLogs([...logs.map((log) => log.file), ...more]); else logNote(files.every(isLog) ? 'Nothing to add: these are here already.' : 'Nothing to add: combat logs are .txt files.', !files.every(isLog));
};

// One night opens. Of more, each is kept as it is read, and the list on the start page has them.
// Reports of raids that are in the list already aren't read, unless `again`.
async function readReport(report, again) {
  const many = report.codes.length > 1, ids = [], had = new Set();
  let skipped = [];
  const have = again ? null : async ({ pulls, people }) => {
    const id = await WDW.haveRaid(pulls.map((p) => [p.enc, p.at]), [...people]);
    if (id) had.add(id);
    return !!id;
  };
  const onHad = (codes) => { skipped = codes; };
  await run(again ? 'Reading from Warcraft Logs again…' : many ? `Checking ${report.codes.length} reports against your raids…` : 'Checking the report against your raids…', async () => {
    if (!many) {
      const raids = [];
      await WDW.readReport(report, progress, (raid) => raids.push(raid), () => say('Reading the report from Warcraft Logs…'), have, onHad);
      if (!skipped.length) await finish(raids, WCL_NOTE, true);
      $('link').value = '';
      return;
    }
    const failed = await WDW.readReport(report, progress, async (raid) => {
      if (raid.pulls.length) ids.push((await keepParts([{ raid }], true, WCL_NOTE))[0].id);
    }, (i, all) => say(`Reading report ${i + 1} of ${all} from Warcraft Logs…${ids.length ? ` Raids added so far: ${ids.length}.` : ''}`), have, onHad);
    // What is left in the box is what to try again.
    $('link').value = failed.map(({ code }) => linkTo(report.host, code)).join('\n');
    if (!ids.length && !failed.length && !skipped.length) throw new Error('There are no boss pulls in there, so there is nothing to show.');
    return [ids.length ? `${again ? 'Read' : 'Added'} ${ids.length} raid${ids.length > 1 ? 's' : ''}${again ? ' again' : ' to your list below'}.` : '',
      ...(failed.length ? [`${failed.length} of ${report.codes.length} reports couldn't be read, and their links are still in the box. ${[...new Set(failed.map((f) => f.error.message))].join(' ')}`] : [])].filter(Boolean).join(' ');
  });
  if (skipped.length) sayHad({ host: report.host, codes: skipped }, [...had], report.codes.length);
  else if (ids.length === 1 && !$('link').value) await WDW.openKept(ids[0]);
}
// Which reports weren't read, with a button to do it anyway: it takes the page's latest changes.
function sayHad(report, ids, all) {
  const n = report.codes.length, one = n === 1;
  const line = el('span', 'had', all === 1 ? 'You already have this raid, so it wasn\'t read.' : `${n === all ? `All ${n}` : `${n} of ${all}`} reports ${one ? 'is' : 'are'} in your raids already, so ${one ? 'it wasn\'t' : 'they weren\'t'} read.`);
  if (ids.length === 1) line.append(' ', pressing('Open it', () => WDW.openKept(ids[0])));
  line.append(' ', pressing(one ? 'Read it again' : 'Read them again', () => {
    if (busy) return;
    if (WDW.signedIn(report.host)) return readReport(report, true);
    say('Taking you to Warcraft Logs to sign in…');
    WDW.signIn({ ...report, again: true });
  }));
  const status = $('status');
  if (status.textContent) line.prepend(' ');
  status.append(line);
  status.hidden = false;
  status.scrollIntoView({ block: 'nearest' });
}
const linkTo = (host, code) => `https://${host}.warcraftlogs.com/reports/${code}`;
$('link').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('report').requestSubmit(); } });

for (const [id, read] of [['file', readFiles], ['more', addLogs], ['many', readMany]]) $(id).addEventListener('change', (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (files.length) read(files);
});
for (const type of ['dragover', 'drop']) {
  document.addEventListener(type, (e) => {
    e.preventDefault();
    $('drop').classList.toggle('over', type === 'dragover');
    const files = type === 'drop' ? [...e.dataTransfer.files] : [];
    if (files.length) ($('range').open ? addLogs : readFiles)(files);
  });
}
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });

$('report').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const report = WDW.parseReport($('link').value), client = $('client').value.trim();
  if (!report) return say('Paste a link to a report, like https://forever.warcraftlogs.com/reports/ and its code. You can paste several at once.', true);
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

// `text` may be a promise. The browser is told at the click, since some only let a page copy then.
async function copy(id, text) {
  try {
    const late = Promise.resolve(text);
    const item = () => new ClipboardItem({ 'text/plain': late.then((t) => new Blob([t], { type: 'text/plain' })) });
    const plainly = async () => { const t = await late; await (navigator.clipboard ? navigator.clipboard.writeText(t).catch(() => copyOldWay(t)) : copyOldWay(t)); };
    await (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem ? navigator.clipboard.write([item()]).catch(plainly) : plainly());
    label(id, 'Copied. Now paste it in the addon');
  } catch {
    label(id, 'Blocked. Allow clipboard access and try again');
  }
}
// With its grades, enchants and stats, or without them if they can't be worked out.
async function forAddon({ text, result }) {
  try { text = await WDW.withLabel(text, WDW.labelIn(result.label)); } catch (e) { console.error(e); }
  try { return await WDW.withReport(text, result); } catch (e) { console.error(e); return text; }
}
$('copy').addEventListener('click', () => {
  label('copy', 'Copying…');
  // The label shows before the work starts.
  copy('copy', new Promise((done) => { const raid = current; setTimeout(() => done(forAddon(raid)), 30); }));
});

// The whole raid, fights and all, as a page of its own (save.js).
$('save').addEventListener('click', async () => {
  $('save').disabled = true;
  label('save', 'Saving…');
  try {
    const problem = WDW.totalsOpen() ? await WDW.saveGuild() : await WDW.saveFile(shown, current.note, placeNow(), current.text);
    label('save', problem || 'Saved');
  } catch (error) {
    console.error(error);
    label('save', "Couldn't make the file. Reload the page and try again");
  }
  $('save').disabled = false;
});

// Somebody's shared raid: only the results, with nothing to read or import.
async function openShared(unpacking, damaged) {
  document.body.classList.add('shared');
  try {
    const { result, note, made, place, importText: text } = await unpacking;
    if (WDW.saved) {
      if (made) $('made').textContent = `Generated on ${new Date(made).toLocaleDateString([], { dateStyle: 'medium' })}`;
      $('back').textContent = 'Return to live WhoDoesWhat Site';
      $('keep').hidden = false;
      $('raid-name').disabled = true;
    }
    let id = null;
    if (!WDW.saved) try { id = await WDW.keepRaid('link', result, await WDW.packRaid(result, note, null, '')); } catch (e) { console.error(e); }
    show({ id, kind: WDW.saved ? '' : 'link', result, note, text: text || '' });
    reveal();
    // A saved file opens on what was on the screen when it was saved.
    if (place) safely(() => goTo(place));
  } catch (e) {
    console.error(e);
    say(damaged, true);
  }
}
// The same for a file of the guild totals.
async function openFileTotals() {
  document.body.classList.add('shared', 'of-totals');
  $('back').textContent = 'Return to live WhoDoesWhat Site';
  $('raid-name').disabled = true;
  try {
    WDW.fileTotals = await WDW.savedTotals();
    $('made').textContent = `Generated on ${new Date(WDW.fileTotals.made).toLocaleDateString([], { dateStyle: 'medium' })}`;
    showPrices();
    await WDW.openTotals();
  } catch (e) {
    console.error(e);
    say('This file is damaged or was cut short. Ask for it again.', true);
  }
}
$('keep').addEventListener('click', () => {
  if (!WDW.sendRaid(WDW.savedText())) label('keep', 'Blocked. Allow pop-ups and try again');
});
$('open-better').addEventListener('click', () => {
  const id = WDW.betterCopy(current.id);
  if (id) WDW.openKept(id, placeNow());
});
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#r=') || document.body.classList.contains('shared')) location.reload(); else route();
});

// Whose prices the gold uses, and pasting your own.
function reprice() {
  showPrices();
  if (document.body.classList.contains('whole')) WDW.drawTotals(true);
  else if (shown) WDW.showReport(shown);
}
function showPrices() {
  const own = WDW.ownPrices(), theirs = !!(WDW.fileTotals || shown && shown.prices);
  const list = theirs ? 'the prices this raid was shared with' : "this page's list";
  const day = new Date((own || WDW.PRICES_DATE) + 'T12:00').toLocaleDateString([], { dateStyle: 'long' });
  $('priced').textContent = own
    ? `Gold uses your own prices from ${day}, and ${list} for anything they lack.`
    : theirs ? 'Gold uses the prices of whoever shared this.' : `Gold uses this page's auction prices from ${day}.`;
  $('list').hidden = !own;
  $('instead').textContent = `Goes back to ${list}.`;
}
$('prices').addEventListener('input', () => {
  const text = $('prices').value.trim();
  if (!text) return;
  $('prices').value = '';
  const ok = WDW.setOwnPrices(text);
  $('pasted').textContent = ok ? 'Done. The gold now uses your prices, and this browser remembers them.'
    : "Those aren't WhoDoesWhat's prices, or part is missing. Copy them again from Reports, then Tools, in the addon.";
  $('pasted').classList.toggle('bad', !ok);
  if (ok) reprice();
});
$('list').addEventListener('click', () => {
  WDW.setOwnPrices('');
  $('pasted').textContent = '';
  reprice();
});
if (WDW.savedTotals) return openFileTotals();
if (WDW.saved) return openShared(WDW.unpackRaid(WDW.bytesOfText(WDW.savedText())), 'This file is damaged or was cut short. Ask for it again.');
if (location.hash.startsWith('#r=')) {
  return openShared(WDW.unpackResult(location.hash.slice(3)).then((result) => ({ result, note: result.wcl ? WCL_NOTE : '' })),
    'That link is damaged or was cut short. Ask for it again.');
}
showPrices();
$('client').value = WDW.clientId();
$('redirect').textContent = WDW.redirectUrl();
// Handed over by a saved file's button.
if (location.hash === '#keep') {
  history.replaceState(null, '', location.pathname);
  say('Adding the raid from your file…');
  return WDW.receiveRaid().then(async (text) => {
    if (!text) return say("The raid didn't arrive. Drop its file here instead.", true);
    await WDW.openKept(await keepFile(text));
  }).catch((e) => { console.error(e); say("That file is damaged or was cut short. Ask for it again.", true); });
}
// From a file of the guild totals: a report's link filled in, for the reader to sign in for.
const asked = /^#report=((?:a:)?[A-Za-z0-9]{16}(?:\+(?:a:)?[A-Za-z0-9]{16})*)$/.exec(location.hash);
if (asked) {
  history.replaceState(null, '', location.pathname);
  $('link').value = asked[1].split('+').map((code) => linkTo('forever', code)).join('\n');
  if (!WDW.clientId()) $('setup').open = true;
  $('report').scrollIntoView({ block: 'center' });
  return say(`The link is filled in. ${WDW.clientId() ? 'Press' : 'Add your client ID, then press'} Read report.`);
}
const pending = WDW.pendingReport();
// Whatever becomes of the sign-in, the links aren't lost.
if (pending) $('link').value = pending.codes.map((code) => linkTo(pending.host, code)).join('\n');
if (pending && !pending.back) {
  WDW.dropPending();
  history.replaceState(null, '', location.pathname);
  return say('Signing in to Warcraft Logs was not finished, so nothing was read. Press Read report to try again.', true);
}
WDW.finishSignIn().then((report) => {
  if (!report) return (inAddress() || location.hash === TOTALS) && route();
  readReport(report, report.again);
}).catch((error) => say(error.message, true));
})(globalThis.WDW = globalThis.WDW || {});
