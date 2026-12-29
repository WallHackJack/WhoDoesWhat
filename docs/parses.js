// Parses from Warcraft Logs beside a raid from anywhere, a combat log file above all: the
// window that asks for them, and how they look around the reports. wcl.js finds the report and
// reads them. They stay in this tab's memory only: Warcraft Logs' API terms (5d) forbid keeping
// copies, so never put them in localStorage, and see save.js for files.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;

// ---------------------------------------------------------------------------
// Showing them
// ---------------------------------------------------------------------------

const metric = (sheet) => (sheet && sheet.role === 'healer' ? 'hps' : 'dps');
const WHAT = { dps: 'damage', hps: 'healing' };

// The class of its color, by Warcraft Logs' own steps.
WDW.parseTier = (n) => 'p-' + (n >= 100 ? 'gold' : n >= 99 ? 'pink' : n >= 95 ? 'orange' : n >= 75 ? 'purple' : n >= 50 ? 'blue' : n >= 25 ? 'green' : 'gray');

// A raider's parse in one kill, { percent, line }, or null. Healers go by healing.
WDW.parseOf = function (pull, who, sheet) {
  const by = metric(sheet), mine = pull && pull.logs && (pull.logs.ranks[who] || {})[by];
  if (!mine) return null;
  return { percent: mine.percent, line: `More ${WHAT[by]} than ${Math.floor(mine.percent)}% of the same spec's kills on Warcraft Logs`
    + (mine.bracket === null ? '' : `, and than ${Math.floor(mine.bracket)}% of those with gear like theirs`)
    + (mine.rank && mine.of ? `. Rank ${mine.rank.replace('~', 'about ')} of ${mine.of.toLocaleString()}` : '') };
};
// And over the night: the average of their kills.
WDW.usualParse = function (pulls, who, sheet) {
  const all = pulls.map((p) => [p, WDW.parseOf(p, who, sheet)]).filter(([, parse]) => parse);
  if (!all.length) return null;
  return { percent: all.reduce((sum, [, p]) => sum + p.percent, 0) / all.length,
    line: `Average of ${all.length} kill${all.length === 1 ? '' : 's'} by ${WHAT[metric(sheet)]}: ${all.map(([pull, p]) => `${pull.boss} ${Math.floor(p.percent)}`).join(', ')}` };
};

// ["Parse" and the number in its color], or nothing without one; `big` in a box of its own.
WDW.parseChip = function (parse, big) {
  if (!parse) return [];
  const n = Math.floor(parse.percent), chip = el('span', `parse ${WDW.parseTier(n)}${big ? ' big' : ''}`, 'Parse ', el('b', '', String(n)));
  WDW.tip(chip, { name: `Parse ${n}`, line: parse.line });
  return [chip];
};

function out(href, text) {
  const a = el('a', '', text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
WDW.fightLink = (pull) => (pull.logs ? [' ', out(pull.logs.link, 'On Warcraft Logs')] : []);

const kills = (pulls) => pulls.filter((p) => p.kill && p.enc && p.detail);
const ranked = (pulls) => pulls.some((p) => p.logs && Object.keys(p.logs.ranks).length);
// Where the parses are from, or the way to get them.
WDW.parsesLine = function (result) {
  const reports = new Map(result.pulls.filter((p) => p.logs).map((p) => [p.logs.report, p.logs.title]));
  const links = [...reports].flatMap(([href, title], i) => [i ? ', ' : '', out(href, title)]);
  if (links.length && (WDW.saved || ranked(result.pulls))) return [el('p', 'note parses-line', ranked(result.pulls) ? 'Parses are from Warcraft Logs: ' : 'On Warcraft Logs: ', ...links)];
  if (WDW.saved || !kills(result.pulls).length) return [];
  const add = el('button', 'quiet', 'Add parses from Warcraft Logs');
  add.type = 'button';
  add.addEventListener('click', () => WDW.openParses());
  return [el('p', 'note parses-line', add, ...(links.length ? [' On Warcraft Logs, but not ranked yet: ', ...links] : []))];
};
if (WDW.saved) return;

// ---------------------------------------------------------------------------
// Getting them
// ---------------------------------------------------------------------------

// The same pulls counted differently are new objects, so what was found is kept by pull.
const known = new Map(), keyOf = (p) => `${p.enc} ${p.at}`;
WDW.recallParses = function (results) { for (const r of results) for (const p of r.pulls) if (known.has(keyOf(p))) p.logs = known.get(keyOf(p)); };

// `report` is { host, codes }, without codes to look for the raid's own.
WDW.addParses = async function (results, { host, codes }) {
  const pulls = results.flatMap((r) => r.pulls), raiders = [...new Set(results.flatMap((r) => Object.keys(r.classes)))];
  const got = await WDW.readParses(host, codes, pulls, raiders);
  for (const p of pulls) if (p.logs) known.set(keyOf(p), p.logs);
  // Both tabs again as they stand, now with parses.
  if (got.found) for (const place of [WDW.tempoPlace, WDW.statsPlace]) try { place(place()); } catch (e) { console.error(e); }
  return got;
};

// Saving asks once for each raid.
const asked = new WeakSet();
WDW.offerParses = (result) => !asked.has(result) && kills(result.pulls).length > 0 && !ranked(result.pulls);

let results = [], saving = false, done = null, turn = 0;
function tell(text, bad) {
  $('fill-status').textContent = text;
  $('fill-status').classList.toggle('bad', !!bad);
}
// Opens the window. True once parses are in or were turned down, false if it was just closed.
WDW.askParses = function (all, forSave) {
  results = all;
  saving = !!forSave;
  $('fill-title').textContent = saving ? 'Add parses before saving?' : 'Add parses from Warcraft Logs';
  $('fill-about').textContent = 'This finds the report of the same raid and shows each raider\'s parse beside their grade. Everything else stays from your log.'
    + (saving && !WDW.PARSES_IN_FILES ? ' The file links each fight to its report. The parses stay on this page, because Warcraft Logs doesn\'t allow copies of them to be passed on.' : '');
  $('fill-skip').textContent = saving ? 'Save without' : 'Cancel';
  $('fill-go').textContent = saving ? 'Add and save' : 'Find and add';
  $('fill-client').value = WDW.clientId();
  $('fill-client-box').hidden = !!WDW.clientId();
  if (!$('fill-setup').children.length) {
    const steps = $('setup').querySelector('ol').cloneNode(true);
    for (const node of steps.querySelectorAll('[id]')) node.removeAttribute('id');
    $('fill-setup').append(steps);
  }
  $('fill-link').value = '';
  $('fill-go').disabled = false;
  tell('');
  $('fill').showModal();
  return new Promise((resolve) => { done = resolve; });
};
function close(answer) {
  if (answer && saving) for (const r of results) asked.add(r);
  const tellThem = done;
  done = null;
  $('fill').close();
  if (tellThem) tellThem(answer);
}
$('fill').addEventListener('close', () => { turn++; if (done) close(false); });
$('fill-skip').addEventListener('click', () => close(saving));

$('fill-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const link = $('fill-link').value.trim(), report = link ? WDW.parseReport(link) : { host: 'forever' }, client = $('fill-client').value.trim();
  if (!report) return tell('That isn\'t a link to a report. It looks like https://forever.warcraftlogs.com/reports/ and a code.', true);
  if (!client) return tell('This needs your own Warcraft Logs client ID. The steps are above.', true);
  WDW.setClientId(client);
  $('client').value = client;
  // Pressed again, or closed: whatever the one before still finds out no longer matters here.
  const mine = ++turn;
  try {
    if (!WDW.signedIn(report.host)) {
      // Before anything that waits, or the window counts as a pop-up nobody asked for.
      const signing = WDW.signInWindow(report.host);
      tell('Sign in to Warcraft Logs in the window that just opened. If you closed it, press the button again.');
      await signing;
      if (mine !== turn) return;
    }
    $('fill-go').disabled = true;
    tell(link ? 'Reading the report…' : 'Looking for the report…');
    const got = await WDW.addParses(results, report);
    if (mine !== turn) return;
    if (!got.found) tell(link ? 'None of this raid\'s fights are in that report.' : 'No report of this raid among yours or your guild\'s. If somebody else has it, paste its link.', true);
    else if (!got.ranked) tell('The report is there, but Warcraft Logs has no parses for these kills. A new report can take a while, so try again later.', true);
    else return close(true);
  } catch (error) {
    if (mine !== turn) return;
    console.error(error);
    if (!WDW.clientId() || /client ID/.test(error.message)) $('fill-client-box').hidden = false;
    tell(error instanceof TypeError && /fetch/i.test(error.message)
      ? 'Couldn\'t reach Warcraft Logs. Check your connection, or whether an ad blocker stops this page.' : error.message, true);
  }
  $('fill-go').disabled = false;
});
})(globalThis.WDW = globalThis.WDW || {});
