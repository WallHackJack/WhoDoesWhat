// The page itself: takes a log file or a report link, and shows what raid.js makes
// of it, laid out like the addon's Reports tab.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;
// Whether the page shows all the raids together. A raid's saved file is without totals.js.
const totalsOpen = () => document.body.classList.contains('whole');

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
  for (const [id, tab] of [['tempo', WDW.showTempo], ['stats', WDW.showStats], ['enchants', WDW.showEnchants], ['ranks', WDW.showRanks], ['replay', (result) => WDW.showReplay(result, raid)]]) {
    try { tab(shown); } catch (e) {
      console.error(e);
      $(id).replaceChildren(el('p', 'note', "This can't be shown. If the raid was opened a while ago, read its log again."));
    }
  }
  // The part that counts can change only while its log is still open here.
  $('counts').textContent = raid.range;
  $('counts').hidden = !raid.parts;
  $('from').textContent = raid.parts || !raid.kind ? '' : WDW.kindName(raid.kind);
  $('copy').disabled = !raid.text;
  // A shared raid says so as well, whatever it came in.
  $('less-sure').hidden = !WDW.fromReport(raid.result);
  $('less-sure').open = false;
  const lacks = WDW.lacking(raid.result).map((r) => r.what);
  $('too-old').hidden = !lacks.length;
  $('lacks').textContent = lacks.join('; ');
  $('read-again').textContent = WDW.fromReport(raid.result) ? 'Read the report again' : 'Choose its log';
  document.body.classList.toggle('plain', !shown.pulls.some((p) => p.detail));
  label('copy', 'Export to addon');
  WDW.markRaid(raid.id);
  if (raid.id) address(raid.id);
  $('better').hidden = !WDW.betterCopy(raid.id);
  if (raid.id) safely(() => WDW.pricedRaid(raid.id, WDW.raidCost(shown)));
  showPrices();
}

// The raid on the page was given another name, guild or icon, here or in another tab.
document.addEventListener('wdw-kept', () => {
  if (totalsOpen() || !current || !current.id || !WDW.isKept(current.id)) return;
  shown.label = WDW.keptLabel(current.id);
  $('zone').textContent = WDW.raidName(shown);
});

// What was on the screen, for this tab to come back to when it is loaded again.
const LAST = 'wdw.place';
const placeNow = () => ({ tab: TABS.find((tab) => !$(tab).hidden), tempo: WDW.tempoPlace(), stats: WDW.statsPlace(), replay: WDW.replayPlace() });
function goTo(place) {
  WDW.replayPlace(place.replay);
  WDW.openTab(place.tab);
  WDW.tempoPlace(place.tempo);
  WDW.statsPlace(place.stats);
}
addEventListener('pagehide', () => safely(() => {
  if (current && current.id && !document.body.classList.contains('whole') && !document.body.classList.contains('shared')) sessionStorage.setItem(LAST, JSON.stringify({ id: current.id, hash: location.hash, place: placeNow() }));
}));

// The address says which raid is on the page and what is open of it (address.js), so that loading it
// again, Back and Forward go where they should, and others who have the raid can be sent it: #raid=, #totals for the guild (#totals=raids, #totals=bosses, #totals=week and #totals=worn are its other
// tabs), #characters or #characters=name (characters.js), #raids for the list of them all, or nothing for the start page.
const TOTALS = '#totals', PEOPLE = '#characters', RAIDS = '#raids', inAddress = () => WDW.readAddress(location.hash);
// `arrived`: the raid that the address has already. `written`: the last address this page gave itself.
let arrived = '', written = '';
function address(id, hash = id ? WDW.raidAddress(shown) || '#raid=' + id : WDW.requestHash()) {
  if (document.body.classList.contains('shared')) return;
  if (id && arrived !== id && !location.hash.startsWith(hash + '&') || !id) {
    if (location.hash !== hash) history.pushState(null, '', location.pathname + hash);
  }
  arrived = '';
  written = location.hash;
}
// What is open goes into the address as it changes, without a step for Back.
function follow() {
  if (busy || !current || !current.id || location.hash !== written || totalsOpen() || $('results').hidden || document.body.classList.contains('shared')) return;
  const tab = TABS.find((name) => !$(name).hidden), at = tab === 'tempo' ? WDW.tempoHere() : tab === 'replay' ? WDW.replayHere() : {};
  const hash = WDW.raidAddress(shown, { tab: tab === 'tempo' && !at.pull && !at.who ? '' : tab, ...at });
  if (!hash || hash === written) return;
  history.replaceState(null, '', location.pathname + hash);
  written = hash;
}
setInterval(() => safely(follow), 1000);
function goThere({ tab, boss, who, t }) {
  if (!TABS.includes(tab)) return;
  if (tab === 'replay') WDW.replayGo(boss, who, t);
  WDW.openTab(tab);
  if (tab === 'tempo') WDW.tempoGo(boss, who);
}
// The raid on the page, if it is one kept here.
WDW.raidOpen = () => (location.hash.startsWith('#raid=') && current && current.id) || '';
function goHome(stay) {
  WDW.closeRequest();
  current = shown = null;
  document.body.classList.remove('whole');
  loaded(false);
  importing(false);
  $('unmade').hidden = true;
  WDW.markRaid(null);
  say('');
  if (stay !== true) address();
  scrollTo(0, 0);
}
// The page a request for logs opens (request.js).
async function openRequest() {
  goHome(true);
  const problem = await WDW.openRequest(location.hash);
  if (problem) { goHome(); say(problem, true); }
}
const isTotals = () => /^#totals(=\w+)?$/.test(location.hash), isPeople = () => !!WDW.showCharacters && /^#characters(=.+)?$/.test(location.hash);
async function route() {
  const wanted = inAddress(), last = JSON.parse(sessionStorage.getItem(LAST) || 'null');
  if (busy) return;
  if (WDW.isRequest(location.hash)) return WDW.requestHash() === location.hash ? undefined : openRequest();
  if (isTotals()) return WDW.keptReady().then(() => WDW.openTotals(location.hash.slice(TOTALS.length + 1)));
  if (isPeople()) return WDW.keptReady().then(() => WDW.openCharacters(decodeURIComponent(location.hash.slice(PEOPLE.length + 1))));
  if (location.hash === RAIDS) return document.body.classList.contains('listing') ? undefined : toRaids();
  if (!wanted) return goHome();
  // Loaded again, it is the very copy that was open, just as it was.
  const again = last && last.hash === location.hash && !current, id = wanted.id || (again && await WDW.keptReady().then(() => WDW.isKept(last.id)) ? last.id : await WDW.findRaid(wanted));
  if (id && current && current.id === id && !totalsOpen() && !$('results').hidden) {
    if (location.hash !== written) safely(() => goThere(wanted));
    written = location.hash;
    return;
  }
  arrived = id;
  if (id && await WDW.openKept(id, again ? last.place : null)) return again ? undefined : safely(() => goThere(wanted));
  arrived = '';
  goHome();
  say(wanted.id ? "That raid isn't kept in this browser any more. Read its log or report again."
    : `This link is to ${wanted.zone} on ${new Date(wanted.at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. Read its combat log here to open it.`, true);
}
for (const [link, open] of [['home', () => goHome()], ['to-guild', () => WDW.openTotals()], ['to-raids', () => toRaids()], ['to-characters', () => WDW.openCharacters()]]) $(link).addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || document.body.classList.contains('shared')) return;
  e.preventDefault();
  if (!busy) open();
});
$('to-characters').hidden = !WDW.showCharacters;
$('start-guild').addEventListener('click', () => WDW.openTotals());
$('start-raids').addEventListener('click', () => toRaids());
for (const button of document.querySelectorAll('.start-read')) button.addEventListener('click', () => $('file').click());
// Which page the header says this is.
function here(link) {
  for (const id of ['to-guild', 'to-raids', 'to-characters']) if (id === link) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current');
}

// One of the raids kept in this browser (kept.js); false if it can't be.
let justRead = [];
WDW.openKept = async function (id, place) {
  if (busy) return false;
  // A link's page has only that raid.
  if (document.body.classList.contains('shared')) {
    location.hash = 'raid=' + id;
    return true;
  }
  if (document.body.classList.contains('loaded') || id !== current?.id) fromList = document.body.classList.contains('listing');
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
// `tab` is one of totals.js's, the first unless said.
WDW.openTotals = async function (tab) {
  if (busy) return;
  // As in openKept.
  if (document.body.classList.contains('shared')) {
    location.hash = TOTALS;
    return;
  }
  say('');
  $('unmade').hidden = true;
  const known = WDW.totalsTab(tab), was = totalsOpen();
  address(null, TOTALS + (known ? '=' + known : ''));
  // Between its tabs nothing is worked out again.
  if (was && document.body.classList.contains('loaded') && !document.body.classList.contains('importing')) return scrollTo(0, 0);
  document.body.classList.add('whole');
  WDW.markRaid(null);
  importing(false);
  loaded(true);
  here('to-guild');
  scrollTo(0, 0);
  await WDW.drawTotals(true);
};
// The visitor's own characters (characters.js): all of them, or the one called `name`.
WDW.openCharacters = async function (name = '') {
  if (busy || !WDW.showCharacters) return;
  say('');
  $('unmade').hidden = true;
  current = null;
  document.body.classList.remove('whole');
  address(null, PEOPLE + (name && '=' + encodeURIComponent(name)));
  WDW.markRaid(null);
  importing(false);
  loaded(true);
  $('results').hidden = $('bar').hidden = true;
  document.body.classList.add('people');
  here('to-characters');
  scrollTo(0, 0);
  await WDW.showCharacters(name);
};
// To the list the raid was opened from, or else its guild's, or that of them all.
let fromList = false;
$('back').addEventListener('click', () => {
  if (busy) return;
  const { guild } = (current && current.id && WDW.keptLabel(current.id)) || {};
  if (!guild || fromList) return toRaids();
  WDW.pickGuild(guild);
  WDW.openTotals('raids');
});
// All the raids in this browser (kept.js), narrowed to `guild` as the list's filter has it.
function toRaids(guild = '') {
  if (busy) return;
  say('');
  $('unmade').hidden = true;
  current = null;
  document.body.classList.remove('whole');
  address(null, RAIDS);
  WDW.markRaid(null);
  importing(false);
  loaded(true);
  $('results').hidden = $('bar').hidden = true;
  document.body.classList.add('listing');
  here('to-raids');
  WDW.narrowList(guild);
  scrollTo(0, 0);
}
WDW.toRaids = toRaids;

// The tabs over a raid. One from an old link has only its consumes.
const TABS = ['tempo', 'replay', 'consumes', 'stats', 'enchants', 'ranks'];
WDW.openTab = function (name) {
  for (const tab of TABS) {
    const on = tab === name, button = $('tab-' + tab);
    $(tab).hidden = !on;
    button.setAttribute('aria-selected', on);
    button.tabIndex = on ? 0 : -1;
  }
  WDW.replayTab(name === 'replay');
  $('switch').hidden = name !== 'tempo' || !$('fight-picks').children.length;
};
// Pressed by hand, Replay goes to the fight and the raider whose report is open.
function press(tab) {
  if (tab === 'replay' && !$('tempo').hidden) WDW.replayFrom(WDW.tempoOne());
  WDW.openTab(tab);
  WDW.toTop();
}
$('tabs').addEventListener('click', (e) => { if (e.target.id.startsWith('tab-')) press(e.target.id.slice(4)); });
$('tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], at = TABS.indexOf(document.activeElement.id.slice(4));
  if (!step || at < 0) return;
  const next = TABS[(at + step + TABS.length) % TABS.length];
  press(next);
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
const SAVES_TOTALS = "Every raid's full report in one file, to send or upload to Discord. Take them all, or a month's. Raids you only have from Warcraft Logs go in as a name and a link.";
for (const list of document.querySelectorAll('.drop')) {
  const button = document.querySelector(`[popovertarget=${list.id}]`);
  // Under its button, but never past the edge of the window.
  list.addEventListener('toggle', (e) => {
    button.setAttribute('aria-expanded', e.newState === 'open');
    if (e.newState !== 'open') return;
    // What was copied or saved last may be another page by now.
    if (list.id === 'exports') label('copy', 'Export to addon');
    if (list.id === 'exports') {
      $('save').querySelector('small').textContent = totalsOpen() ? SAVES_TOTALS : SAVES_RAID;
      const own = totalsOpen() && WDW.totalsGuild() && WDW.wasGiven() ? WDW.ownRaids(WDW.totalsGuild()).length : 0;
      $('save-own').hidden = !own;
      $('save-own').querySelector('small').textContent = `${own === 1 ? 'The raid' : `The ${own} raids`} from your own logs that ${own === 1 ? "wasn't" : "weren't"} in the guild file you were given. A small file to send back.`;
    }
    const wide = document.documentElement.clientWidth, at = button.getBoundingClientRect();
    list.style.left = Math.max(8, Math.min(at.left, wide - list.offsetWidth - 8)) + 'px';
    list.style.top = at.bottom + 6 + 'px';
    list.style.maxHeight = `calc(100dvh - ${at.bottom + 16}px)`;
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
  if (document.body.classList.contains('people')) { document.body.classList.remove('people'); WDW.hideCharacters?.(); }
  document.body.classList.remove('listing');
  here(on && totalsOpen() ? 'to-guild' : null);
  if (on) WDW.closeRequest();
}
$('mass-import').addEventListener('click', () => $('many').click());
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
const keepParts = async (parts, wcl, gaps) => keepWorked(await workOut(parts, wcl, gaps));
async function workOut(parts, wcl, gaps) {
  const piles = parts.map((p) => WDW.pile(p.raid, p.from, p.to)), out = [];
  for (const [i, p] of piles.entries()) {
    const result = { ...WDW.tally(p), reading: WDW.READING, zone: p.zone, classes: p.classes, specs: p.specs,
      at: p.pulls.length ? p.pulls[0].at : Math.floor(parts[i].start), wcl, guild: parts[i].raid.guild };
    const raid = { kind: wcl ? 'wcl' : 'log', result, note: noteOf(gaps, parts[i].raid), range: parts[i].range || '', parts: !wcl,
      // The addon finds its raid by the pulls.
      text: p.pulls.length ? await WDW.encode([p]) : '' };
    // A stretch of trash alone isn't a raid to come back to.
    if (result.pulls.length) [raid.bytes, raid.replays] = await Promise.all([WDW.packRaid(result, raid.note, null, raid.text), WDW.packReplays(p.pulls)]);
    out.push(raid);
  }
  return out;
}
async function keepWorked(worked) {
  const results = worked.map((raid) => raid.result);
  safely(() => WDW.keepGrades(results));
  for (const raid of worked) if (raid.bytes) {
    try { raid.id = await WDW.keepRaid(raid.kind, raid.result, raid.bytes, raid.range, raid.replays); } catch (e) { console.error(e); }
    delete raid.bytes;
    delete raid.replays;
  }
  WDW.countReports(results);
  return worked;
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
  if (justRead.length > 1) say(`${justRead.length} raids came of it. This is the first, and the others are under Raids.`);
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

// The visitor's Warcraft Logs client ID: put in, changed and forgotten in its window, and kept
// only in this browser. The field never shows the one that is there.
const SAFE = 'It stays in this browser and is sent only to Warcraft Logs.';
function clientNote(text, bad) {
  $('client-note').textContent = text;
  $('client-note').classList.toggle('bad', !!bad);
}
function showClient() {
  const id = WDW.clientId();
  $('client').value = '';
  $('client').placeholder = WDW.isLinked() ? 'Saved. Paste another to change it' : 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';
  $('client-forget').hidden = !id;
  if (WDW.isRefused()) clientNote("The saved one didn't work. Paste it again, and check that the client has Public Client ticked.", true);
  else clientNote(SAFE);
  linkables.forEach((show) => show());
}
// A button that reads from Warcraft Logs: until there is an ID to do it with, it says so and its
// press asks for one (askClientId). After that a cog beside it opens the same window.
const linkables = [];
WDW.linkable = function (button, text) {
  const cog = el('button', 'quiet cog');
  cog.type = 'button';
  cog.title = 'Your Warcraft Logs client ID';
  cog.setAttribute('aria-label', cog.title);
  cog.addEventListener('click', openClient);
  button.after(cog);
  const show = () => { button.textContent = WDW.isLinked() ? text : 'Link to Warcraft Logs'; cog.hidden = !WDW.isLinked(); };
  linkables.push(show);
  show();
};
function openClient() {
  $('redirect').textContent = WDW.redirectUrl();
  showClient();
  $('how-client').showModal();
}
// The client ID there is, or the one put in once asked for; '' if the window is closed instead.
WDW.askClientId = function () {
  if (WDW.isLinked()) return Promise.resolve(WDW.clientId());
  return new Promise((done) => {
    $('how-client').addEventListener('close', () => done(WDW.isLinked() ? WDW.clientId() : ''), { once: true });
    openClient();
  });
};
$('client-close').addEventListener('click', () => $('how-client').close());
$('client-forget').addEventListener('click', () => {
  WDW.setClientId('');
  showClient();
  clientNote('Forgotten.');
});
// The client ID in what was put in, or '' after saying what is wrong with it.
function readClient() {
  const text = $('client').value.trim(), id = /(?<![\w-])[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?![\w-])/i.exec(text);
  if (id) return id[0];
  clientNote(!text ? 'Paste your client ID first.'
    : /^[A-Za-z0-9]{40}$/.test(text) ? 'That looks like the client secret, which this page never needs. The client ID is the one with dashes in it.'
    : "That doesn't look like a client ID. It's five groups of letters and numbers with dashes between them.", true);
  return '';
}
$('client').addEventListener('paste', () => setTimeout(() => { if (readClient()) clientNote(SAFE); }));
$('client-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!$('client').value.trim() && WDW.isLinked()) return $('how-client').close();
  const id = readClient();
  if (!id) return;
  WDW.setClientId(id);
  showClient();
  $('how-client').close();
});
WDW.linkable($('read-report'), 'Read reports');
WDW.linkable($('wanted-fill-go'), 'Read from Warcraft Logs');
showClient();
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
  if (WDW.requestHash()) $('doing').scrollIntoView({ block: 'nearest' });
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

// What came in with files of guild totals: { added, had, needed }.
const addUp = (a, b) => (a ? { added: a.added + b.added, had: a.had + b.had, needed: a.needed + b.needed } : b);
const adding = (i, all) => { if (all > 1) say(`Adding raid ${i + 1} of ${all} from the file…`); };
// Puts what a saved file holds in the list: { came } for a guild's, as above, or { id, place } for one raid.
async function takeData(text) {
  const { guild, raid } = await WDW.openData(text);
  if (guild) return { came: await WDW.takeGuildFile(guild, adding) };
  return { id: await WDW.keepRaid('file', raid.result, raid.bytes, '', raid.replays), place: raid.place };
}
async function showCame({ added }) {
  await WDW.openTotals();
  if (added) say(`Added ${added} ${added === 1 ? 'raid' : 'raids'}.`);
}

// Logs, or raids saved as files: those are all kept, and the last one is opened.
async function readFiles(files) {
  const other = files.find((file) => !isLog(file) && !isPage(file));
  if (other) return run('', () => { throw new Error(`${other.name} isn't a combat log. Those are .txt files with names starting in WoWCombatLog.`); });
  const pages = files.filter(isPage), texts = files.filter(isLog);
  let one = null, came = null;
  if (pages.length) await run(pages.length > 1 ? `Opening ${pages.length} files…` : `Opening ${pages[0].name}…`, async () => {
    for (const page of pages) {
      const text = await WDW.dataIn(page);
      if (!text) throw new Error(`${page.name} isn't a raid saved from this site.`);
      try {
        const got = await takeData(text);
        if (got.came) came = addUp(came, got.came); else one = got;
      } catch (e) {
        console.error(e);
        throw new Error(`${page.name} is damaged, was cut short, or is too old to be added. Ask for it again.`);
      }
    }
  });
  if (texts.length > 1 && await WDW.areNights(texts)) return WDW.readMany(texts);
  if (texts.length) return readLogFiles(texts);
  if (came) return showCame(came);
  if (one) await WDW.openKept(one.id, one.place);
}

// For many logs at once (mass.js).
WDW.reading = { run, say, importMany, fill: fillMissing, again: readAgain, progress, sameFile, isLog, workOut: (raid, range) => workOut([{ raid, range }], undefined, JUJU_NOTE).then(([one]) => one), keep: (one) => keepWorked([one]) };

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
// Reports of raids that are in the list already aren't read, unless `again`. Dungeons in them are left
// out, but for one report with nothing else.
async function readReport(report, again) {
  const many = report.codes.length > 1, ids = [], had = new Set();
  let skipped = [], dungeons = 0;
  const isOther = ({ zone, pulls }) => WDW.isDungeon({ zone, pulls: pulls.map((p) => [p.enc]) });
  const have = again ? null : async ({ zone, pulls, people }) => {
    if (many && isOther({ zone, pulls })) { dungeons++; return true; }
    const id = await WDW.haveRaid(pulls.map((p) => [p.enc, p.at]), [...people]);
    if (id) had.add(id);
    return !!id;
  };
  const onHad = (codes) => { skipped = codes; };
  await run(again ? 'Reading from Warcraft Logs again…' : many ? `Checking ${report.codes.length} reports against your raids…` : 'Checking the report against your raids…', async () => {
    if (!many) {
      const raids = [];
      await WDW.readReport(report, progress, (raid) => raids.push(raid), () => say('Reading the report from Warcraft Logs…'), have, onHad);
      if (!skipped.length) { const real = raids.filter((raid) => raid.pulls.length && !isOther(raid)); await finish(real.length ? real : raids, WCL_NOTE, true); }
      $('link').value = '';
      return;
    }
    let others = 0;
    const failed = await WDW.readReport(report, progress, async (raid) => {
      if (raid.pulls.length && isOther(raid)) others++;
      else if (raid.pulls.length) ids.push((await keepParts([{ raid }], true, WCL_NOTE))[0].id);
    }, (i, all) => say(`Reading report ${i + 1} of ${all} from Warcraft Logs…${ids.length ? ` Raids added so far: ${ids.length}.` : ''}`), have, onHad);
    // What is left in the box is what to try again.
    $('link').value = failed.map(({ code }) => linkTo(report.host, code)).join('\n');
    if (!ids.length && !failed.length && !skipped.length) throw new Error(others ? "Only the Barrow Deeps, Hyjal Summit and Onyxia's Lair are added to your raids, and none of those is in there." : 'There are no boss pulls in there, so there is nothing to show.');
    return [ids.length ? `${again ? 'Read' : 'Added'} ${ids.length} raid${ids.length > 1 ? 's' : ''}${again ? ' again' : ''}.` : '',
      ...(failed.length ? [`${failed.length} of ${report.codes.length} reports couldn't be read, and their links are still in the box. ${[...new Set(failed.map((f) => f.error.message))].join(' ')}`] : [])].filter(Boolean).join(' ');
  });
  // On to the list with them in it, unless some links are left to try again.
  if (ids.length > 1 && !$('link').value) { const said = $('status').textContent; toRaids(); say(said); }
  if (skipped.length) sayHad({ host: report.host, codes: skipped }, [...had], report.codes.length, dungeons > 0);
  else if (ids.length === 1 && !$('link').value) await WDW.openKept(ids[0]);
}
// The raids that lack a log (request.js), from their Warcraft Logs reports, for this browser alone:
// they stay "from Warcraft Logs", so no file made to send has them. What to go back to after signing
// in waits in FILL.
const FILL = 'wdw-fill';
async function fillMissing(codes) {
  if (busy || !codes.length || !await WDW.askClientId()) return;
  const report = { host: 'forever', codes };
  if (WDW.signedIn(report.host)) return fillFrom(report);
  sessionStorage.setItem(FILL, JSON.stringify({ hash: location.hash, codes }));
  say('Taking you to Warcraft Logs to sign in…');
  await WDW.signIn(report);
}
async function fillFrom(report) {
  await run('Reading from Warcraft Logs…', async () => {
    let n = 0;
    const failed = await WDW.readReport(report, progress, async (raid) => {
      if (!raid.pulls.length || !WDW.isAskedFor({ zone: raid.zone, at: raid.pulls[0].at })) return;
      await keepParts([{ raid }], true, WCL_NOTE);
      n++;
    }, (i, all) => say(`Reading report ${i + 1} of ${all} from Warcraft Logs…`));
    return [n ? `Read ${n} raid${n > 1 ? 's' : ''} from Warcraft Logs. ${n > 1 ? 'They still need' : 'It still needs'} a combat log.` : "The raids asked for weren't in those reports.",
      ...(failed.length ? [`${failed.length} of ${report.codes.length} reports couldn't be read. ${[...new Set(failed.map((f) => f.error.message))].join(' ')}`] : [])].join(' ');
  });
}
function pressing(text, press) {
  const b = el('button', '', text);
  b.type = 'button';
  b.addEventListener('click', press);
  return b;
}
// Which reports weren't read, with a button to do it anyway: it takes the page's latest changes.
function sayHad(report, ids, all, dungeons) {
  const n = report.codes.length, one = n === 1;
  const line = el('span', 'had', all === 1 ? 'You already have this raid, so it wasn\'t read.' : `${n === all ? `All ${n}` : `${n} of ${all}`} reports ${one ? 'is' : 'are'} in your raids already${dungeons ? (one ? ', or only a dungeon' : ', or only dungeons') : ''}, so ${one ? 'it wasn\'t' : 'they weren\'t'} read.`);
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
// The way out for a raid read by an older page: its reports, or the log it came from.
$('read-again').addEventListener('click', async () => {
  if (busy || !current) return;
  if (!WDW.fromReport(current.result)) return $('many').click();
  const named = current.text ? /^R\t.*source=wcl:(\S+)$/m.exec(await WDW.decodeLines(current.text)) : null, codes = named ? named[1].split(',') : current.result.codes || [];
  await readAgain(codes);
});
async function readAgain(codes) {
  if (busy) return;
  const report = { host: 'forever', codes, again: true };
  $('link').value = codes.map((code) => linkTo(report.host, code)).join('\n');
  if (!codes.length) { importing(true); scrollTo(0, 0); return say('Paste the link of its report to read it again.'); }
  if (!await WDW.askClientId()) return;
  if (WDW.signedIn(report.host)) return readReport(report, true);
  say('Taking you to Warcraft Logs to sign in…');
  await WDW.signIn(report);
}
const linkTo = (host, code) => `https://${host}.warcraftlogs.com/reports/${code}`;
$('link').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('report').requestSubmit(); } });

// Mass import: saved raids and guild files first, so that the logs are held against them too.
async function importMany(files) {
  const pages = files.filter(isPage), logs = files.filter((file) => !isPage(file));
  if (pages.length) await readFiles(pages);
  if (logs.length) await WDW.readMany(logs);
}
for (const [id, read] of [['file', readFiles], ['more', addLogs], ['many', importMany]]) $(id).addEventListener('change', (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (files.length) read(files);
});
for (const type of ['dragover', 'drop']) {
  document.addEventListener(type, (e) => {
    e.preventDefault();
    for (const id of ['drop', 'wanted-drop']) $(id).classList.toggle('over', type === 'dragover');
    const files = type === 'drop' ? [...e.dataTransfer.files] : [];
    if (files.length) ($('range').open ? addLogs : WDW.requestHash() ? importMany : readFiles)(files);
  });
}
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) for (const id of ['drop', 'wanted-drop']) $(id).classList.remove('over'); });

$('report').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const report = WDW.parseReport($('link').value);
  if (!report && !$('link').value.trim() && !WDW.isLinked()) {
    if (await WDW.askClientId()) $('link').focus();
    return;
  }
  if (!report) return say('Paste a link to a report, like https://forever.warcraftlogs.com/reports/ and its code. You can paste several at once.', true);
  if (!await WDW.askClientId()) return say('Reading a report needs Warcraft Logs linked first.', true);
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

// The whole raid, fights and all, or the guild's, as a file (save.js), once the window that asks for
// its name and raids (pack.js) has them.
const tooEarly = () => say('The totals are still being added up. Try again in a moment.');
$('save').addEventListener('click', () => {
  $('exports').hidePopover();
  if (!totalsOpen()) return WDW.askPack({ name: () => WDW.raidName(shown), save: async (name) => ({ size: await WDW.saveFile(shown, current.note, placeNow(), current.text, name, current.id && await WDW.keptReplays(current.id).catch(() => undefined)) }) });
  const guild = WDW.totalsGuild(), raids = WDW.inTotals();
  if (!raids) return tooEarly();
  WDW.askPack({ raids, name: (period) => WDW.totalsName(guild, false, period), sizeOf: (raid, replays) => WDW.sizeInFile(raid, false, replays), save: (name, ids, tell, replays) => WDW.saveGuild(tell, name, ids, replays) });
});
$('save-own').addEventListener('click', () => {
  $('exports').hidePopover();
  const guild = WDW.totalsGuild(), raids = WDW.ownRaids(guild);
  WDW.askPack({ raids, name: (period) => WDW.totalsName(guild, true, period), sizeOf: (raid, replays) => WDW.sizeInFile(raid, true, replays), save: (name, ids, tell, replays) => WDW.saveOwn(guild, raids.filter((raid) => ids.includes(raid.id)), tell, name, replays) });
});

// Somebody's shared raid: only the results, with nothing to read or import.
async function openShared(unpacking, damaged) {
  document.body.classList.add('shared');
  try {
    const { result, note } = await unpacking;
    let id = null;
    try { id = await WDW.keepRaid('link', result, await WDW.packRaid(result, note, null, '')); } catch (e) { console.error(e); }
    show({ id, kind: 'link', result, note, text: '' });
    reveal();
  } catch (e) {
    console.error(e);
    say(damaged, true);
  }
}
$('open-better').addEventListener('click', () => {
  const id = WDW.betterCopy(current.id);
  if (id) WDW.openKept(id, placeNow());
});
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#r=') || document.body.classList.contains('shared')) location.reload(); else route();
});

// Whose prices the gold uses, and pasting your own.
function reprice() {
  if (document.body.classList.contains('whole')) WDW.drawTotals(true);
  else if (shown) WDW.showReport(shown);
  showPrices();
}
function showPrices() {
  const own = WDW.ownPrices(), theirs = !!(!totalsOpen() && shown && shown.prices);
  const list = theirs ? 'the prices this raid was shared with' : "this page's list";
  const whose = WDW.priceLine(theirs);
  $('fine-print').replaceChildren(WDW.finePrint(whose, [own && `Anything your prices lack goes by ${list}.`,
    WDW.unpriced(), current && current.note]));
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
if (location.hash.startsWith('#r=')) {
  return openShared(WDW.unpackResult(location.hash.slice(3)).then((result) => ({ result, note: result.wcl ? WCL_NOTE : '' })),
    'That link is damaged or was cut short. Ask for it again.');
}
showPrices();
// Handed over by a saved file's button.
if (location.hash === '#keep') {
  history.replaceState(null, '', location.pathname);
  say('Adding what is in your file…');
  return WDW.receiveData().then(async (text) => {
    if (!text) return say("The file didn't arrive. Drop it here instead.", true);
    const { came, id, place } = await takeData(text);
    if (came) await showCame(came); else await WDW.openKept(id, place);
  }).catch((e) => { console.error(e); say("That file is damaged or was cut short. Ask for it again.", true); });
}
// From a file of the guild totals: a report's link filled in, for the reader to sign in for.
const asked = /^#report=((?:a:)?[A-Za-z0-9]{16}(?:\+(?:a:)?[A-Za-z0-9]{16})*)$/.exec(location.hash);
if (asked) {
  history.replaceState(null, '', location.pathname);
  $('link').value = asked[1].split('+').map((code) => linkTo('forever', code)).join('\n');
  $('report').scrollIntoView({ block: 'center' });
  return say('The link is filled in. Press Read reports.');
}
// Going back from the sign-in can bring this page back as it was left, so it starts over.
addEventListener('pageshow', (e) => { if (e.persisted && WDW.pendingReport()) location.reload(); });
const pending = WDW.pendingReport();
// Signed in for the raids of a request: back to its page first, whatever became of it.
const filling = JSON.parse(sessionStorage.getItem(FILL) || 'null');
sessionStorage.removeItem(FILL);
if (pending && filling && String(filling.codes) === String(pending.codes)) {
  const back = async () => { history.replaceState(null, '', location.pathname + filling.hash); await openRequest(); };
  if (!pending.back) { WDW.dropPending(); showClient(); return back().then(() => say('Signing in to Warcraft Logs was not finished, so nothing was read.', true)); }
  return WDW.finishSignIn().then(async (report) => { await back(); await fillFrom(report); }, async (error) => { showClient(); await back(); say(error.message, true); });
}
// Whatever becomes of the sign-in, the links aren't lost.
if (pending) $('link').value = pending.codes.map((code) => linkTo(pending.host, code)).join('\n');
if (pending && !pending.back) {
  WDW.dropPending();
  history.replaceState(null, '', location.pathname);
  showClient();
  return say('Signing in to Warcraft Logs was not finished, so nothing was read. ' + (WDW.isRefused() ? 'Press Link to Warcraft Logs to check your client ID.' : 'Press Read reports to try again.'), true);
}
WDW.finishSignIn().then((report) => {
  if (!report) return (inAddress() || location.hash === RAIDS || isTotals() || isPeople() || WDW.isRequest(location.hash)) && route();
  readReport(report, report.again);
}).catch((error) => { showClient(); say(error.message, true); });
})(globalThis.WDW = globalThis.WDW || {});
