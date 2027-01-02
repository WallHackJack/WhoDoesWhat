// The guild totals: every raid kept in this browser (kept.js) added up and drawn as one, like
// the guild's own tab in the addon's Reports. Each raid counts once however many copies of it
// are kept, dungeons never do, and nothing leaves the browser.
//
// Saved as a file (save.js), it holds each raid's full report, but only of raids from a combat
// log. Warcraft Logs doesn't let its data be passed on, so of a raid known only from there goes
// its name, date and zone and where the report is: nothing out of the report.
//
// The file goes around the guild: whoever adds it to their own raids (`takeGuildFile`) gets the
// logged ones as raids like any other, and the others as entries that need a log
// (kept.js, kind "need"). Those they have logs of fill in, and the file they save has it all.
//
// All raids go by one list of prices, so that the same potion costs everybody the same; a
// price only a shared file knows comes from that file.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el, displayName } = WDW, ALL = '', PICKED = 'wdw.guild', LOGS = 'wdw.logsOnly';
// With more raids than this, attendance is one bar instead of a piece for each.
const PIECES = 40;
// The raiders shown until the rest are asked for: pugs can make it hundreds.
const FIRST = 40;
// A raid of one quick boss still took this long, or its gold per hour would say nothing.
const SHORTEST = 1800;

const remembered = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { console.warn(e); } };

// ---------------------------------------------------------------------------
// One raid
// ---------------------------------------------------------------------------

const lesser = (raid) => raid.wcl ?? raid.kind === 'wcl', surely = (raid) => raid.wcl === false || raid.kind === 'log';
// The copy that counts: from the combat log if there is one, then the most pulls, then the
// earlier half of the night, so that everybody's totals agree, then the one with its fights.
const best = (group) => [...group].sort((a, b) => surely(b) - surely(a) || lesser(a) - lesser(b)
  || b.pulls.length - a.pulls.length || (Math.abs(a.at - b.at) > 60 ? a.at - b.at : 0) || !!a.brief - !!b.brief || b.opened - a.opened)[0];

// People by the name they go by, since a log and Warcraft Logs write it differently.
function named(byWho, join) {
  const out = {};
  for (const who in byWho || {}) {
    const name = displayName(who);
    out[name] = name in out ? join(out[name], byWho[who]) : byWho[who];
  }
  return out;
}
const summed = (a, b) => WDW.mergeUses({ a }, { a: b }).a;
const usesOf = (uses) => named(uses, summed), latest = (a, b) => b || a;

// The Warcraft Logs reports it was made from, which are named in what the addon imports.
async function codesIn(result, importText) {
  const named = importText ? /^R\t.*source=wcl:(\S+)$/m.exec(await WDW.decodeLines(importText)) : null;
  return named ? named[1].split(',') : result.codes || [];
}

WDW.codesIn = codesIn;

// What the totals need of a raid's result, which is a small part of it.
async function digest({ result, importText }) {
  return { report: WDW.fromReport(result), text: importText || '', codes: await codesIn(result, importText), all: usesOf(result.all), carried: named(result.carried, (a, b) => ({ ...a, ...b })), prices: result.prices || {},
    classes: named(result.classes, latest), specs: named(result.specs, latest), trashLost: usesOf(result.trashLost),
    pulls: result.pulls.map((p) => {
      // Who was there, where the raid's fights are known in full.
      const there = p.detail ? Object.keys(p.detail.gear || {}).map(displayName) : [...(p.there || [])];
      return { enc: p.enc, at: p.at, seconds: p.seconds, boss: p.boss, kill: p.kill, uses: usesOf(p.uses), lost: usesOf(p.lost), there: there.length ? new Set(there) : null };
    }) };
}

// Unpacking a raid takes a third of a second, so its digest is kept too, in a store of its own.
// A raid read again gets a new id. Raise DIGEST with any change to what digest() makes.
const DIGEST = 5, STORE = 'digests', TIGHT = 'squeezed';
const digests = new Map();
let base = null;
const answer = (request) => new Promise((done, failed) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => failed(request.error);
});
const open = () => (base = base || (() => {
  const request = indexedDB.open('wdw-totals', DIGEST);
  request.onupgradeneeded = () => {
    const db = request.result;
    for (const name of [STORE, TIGHT]) { if (db.objectStoreNames.contains(name)) db.deleteObjectStore(name); db.createObjectStore(name); }
  };
  return answer(request).then((db) => { db.onversionchange = () => { db.close(); base = null; }; return db; });
})().catch((e) => { base = null; throw e; }));
// Does `work` on the store, or nothing in a browser that won't keep any.
async function stored(mode, work, name = STORE) {
  try { return await answer(work((await open()).transaction(name, mode).objectStore(name))); } catch (e) { console.warn(e); return undefined; }
}
// Null for one that can't be read any more.
async function digestOf(id) {
  let sums = await stored('readonly', (store) => store.get(id));
  if (!sums) {
    try { sums = await digest(await WDW.unpackRaid(await WDW.keptBytes(id))); } catch (e) { console.error(e); return null; }
    await stored('readwrite', (store) => store.put(sums, id));
  }
  digests.set(id, sums);
  return sums;
}
// Those of raids no longer kept go. `kept`: the ids of every copy that is.
async function forget(kept) {
  for (const id of digests.keys()) if (!kept.has(id)) digests.delete(id);
  for (const name of [STORE, TIGHT]) for (const id of await stored('readonly', (store) => store.getAllKeys(), name) || []) if (!kept.has(id.replace(REPLAYS, ''))) await stored('readwrite', (store) => store.delete(id), name);
}
// A kept raid's bytes as they go in a file, which takes a few seconds the first time. With `before`
// REPLAYS its boss replays instead, null if it has none.
const REPLAYS = 'replays:';
async function tightOf(id, before = '') {
  let bytes = await stored('readonly', (store) => store.get(before + id), TIGHT);
  if (!bytes) {
    const loose = await (before ? WDW.keptReplays(id) : WDW.keptBytes(id));
    if (!loose) return null;
    bytes = await WDW.squeezing('squeeze', loose);
    await stored('readwrite', (store) => store.put(bytes, before + id), TIGHT);
  }
  return bytes;
}

// ---------------------------------------------------------------------------
// All of them as one
// ---------------------------------------------------------------------------

// How long a raid lasted, in seconds: from the start of its first pull to the end of its last. Links
// and older guild files don't have every time, so it is at least what they say.
function lengthOf({ pulls }, least = SHORTEST) {
  const timed = pulls.filter((p) => Number.isFinite(p.at));
  const span = timed.length ? Math.max(...timed.map((p) => p.at + (p.seconds || 0))) - Math.min(...timed.map((p) => p.at)) : 0;
  return Math.max(least, span, pulls.reduce((sum, p) => sum + (p.seconds || 0), 0));
}

// `raids` is [{ raid, sums }], oldest first. In the shape of one raid's result for report.js,
// with `pulls` a line for each boss, and `people`: { [who] = { at: Set of raid numbers, seconds, kills, wipes } }.
function together(raids, prices = WDW.PRICES) {
  const out = { all: {}, carried: {}, trashLost: {}, classes: {}, specs: {}, pulls: [], people: {}, kills: 0, wipes: 0, seconds: 0,
    prices: Object.assign({}, ...raids.map((r) => r.sums.prices), prices) };
  const bosses = new Map();
  const add = (into, key, uses) => { into[key] = WDW.mergeUses(into[key], uses); };
  raids.forEach(({ raid, sums }, n) => {
    const seconds = lengthOf(sums);
    out.seconds += seconds;
    add(out, 'all', sums.all);
    add(out, 'trashLost', sums.trashLost);
    // As they last played.
    for (const key of ['classes', 'specs']) for (const who in sums[key]) if (sums[key][who]) out[key][who] = sums[key][who];
    for (const who in sums.carried) for (const spell in sums.carried[who]) {
      const mine = out.carried[who] = out.carried[who] || {};
      (mine[spell] = mine[spell] || []).push(sums.carried[who][spell]);
    }
    for (const who of new Set([...Object.keys(sums.classes), ...Object.keys(sums.all)])) {
      const mine = out.people[who] = out.people[who] || { at: new Set(), seconds: 0, kills: 0, wipes: 0 };
      mine.at.add(n);
      mine.seconds += seconds;
      for (const p of sums.pulls) if (!p.there || p.there.has(who)) mine[p.kill ? 'kills' : 'wipes']++;
    }
    for (const p of sums.pulls) {
      const key = p.enc || p.boss;
      if (!bosses.has(key)) bosses.set(key, { enc: p.enc, boss: p.boss, uses: {}, lost: {}, kills: 0, wipes: 0, first: null });
      const boss = bosses.get(key);
      add(boss, 'uses', p.uses);
      add(boss, 'lost', p.lost);
      boss[p.kill ? 'kills' : 'wipes']++;
      const at = Number.isFinite(p.at) ? p.at : raid.at;
      if (p.kill && (!boss.first || at < boss.first)) boss.first = at;
      out[p.kill ? 'kills' : 'wipes']++;
    }
  });
  // Those who used nothing are in the list too.
  for (const who in out.people) out.all[who] = out.all[who] || {};
  const cost = new Map([...bosses.values()].map((b) => [b, WDW.costIn(out, WDW.usedUp(b))]));
  out.pulls = [...bosses.values()].sort((a, b) => cost.get(b) - cost.get(a) || a.boss.localeCompare(b.boss));
  for (const b of out.pulls) { b.kill = b.kills > 0; b.cells = () => bossCells(b); }
  return out;
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

// A boss's columns: when it first died, then the kills and the wipes.
function bossCells({ first, kills, wipes }) {
  const when = el('span', 'first', first ? day({ at: first }) : 'Not yet');
  when.title = first ? `First killed ${new Date(first * 1000).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}, of the raids counted here` : 'No kill in the raids counted here';
  return [when, el('b', 'killed', String(kills)), el('b', 'wiped', String(wipes))];
}
const some = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
const day = (raid) => new Date(raid.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: new Date(raid.at * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const nameOf = (raid) => WDW.raidName({ label: raid, zone: raid.zone });

function share(className, part, whole) {
  const bar = el('i', className);
  bar.style.flexGrow = whole ? part / whole : 0;
  return bar;
}
// A large number over a thin bar: `stat('killed', 71, share(...), ...)`.
function stat(className, number, ...bar) {
  const box = el('span', 'stat ' + className, el('b', '', number.toLocaleString()), el('span', 'portion', ...bar));
  // Said under it where there's no room for columns.
  box.dataset.of = STATS.find(([name]) => name === className)[1];
  return box;
}
const part = (className, n, of) => [share(className, n, of), share('', of - n, of)];
// Whole hours, but never none.
const hours = (seconds) => Math.max(1, Math.round(seconds / 3600));
const exactly = (seconds) => { const m = Math.round(seconds / 60); return `${m >= 60 ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min`; };

// Raids, hours, kills and wipes. The raids have a piece for each, oldest first, gold for the ones they came to.
function tally(sum, raids, who) {
  const { at, seconds, kills, wipes } = sum.people[who];
  const pieces = raids.length > PIECES ? part('came', at.size, raids.length) : raids.map((_, n) => share(at.has(n) ? 'came' : '', 1, 1));
  const box = el('div', 'tally', stat('came', at.size, ...pieces), stat('spent', hours(seconds), ...part('spent', seconds, sum.seconds)),
    stat('killed', kills, ...part('killed', kills, sum.kills)), stat('wiped', wipes, ...part('wiped', wipes, sum.wipes)));
  if (raids.length <= PIECES) box.firstChild.lastChild.classList.add('pieces');
  const missed = raids.filter((_, n) => !at.has(n)).map(({ raid }) => `${nameOf(raid)}, ${day(raid)}`);
  const lines = [['Raids', at.size, raids.length], ['Time in raids', exactly(seconds), exactly(sum.seconds)], ['Boss kills', kills, sum.kills], ['Wipes', wipes, sum.wipes]].map(([name, n, of]) => [name, `${n} of ${of}`]);
  const absent = missed.length ? `Missed: ${missed.slice(0, 8).join('; ')}${missed.length > 8 ? ` and ${missed.length - 8} more` : ''}` : '';
  WDW.tip(box, { name: displayName(who), line: [...lines.map((l) => l.join(' ')), absent].filter(Boolean).join('. '),
    draw: () => [el('div', 'list', ...lines.flat().map((text) => el('span', '', text))), ...(absent ? [el('p', '', absent)] : [])] });
  return box;
}

// What somebody's gold comes to for each hour of the raids they came to.
const HOURLY = 'Gold spent, divided by the hours of the raids they came to. A raid runs from its first boss pull to the end of its last, and counts as at least half an hour.';
function hourly(sum, who, copper) {
  const { seconds } = sum.people[who], box = el('div', 'cost hourly', WDW.money(copper / seconds * 3600));
  const over = `Over ${exactly(seconds)} of raids`;
  WDW.tip(box, { name: 'Gold per hour', line: `${over}. ${HOURLY}`, draw: () => [el('p', '', over), el('p', '', HOURLY)] });
  return box;
}
const STATS = [['came', 'Raids'], ['spent', 'Hours'], ['killed', 'Kills'], ['wiped', 'Wipes']];
// The names of the columns, over the raiders and over the raids.
const heads = (stats) => el('span', 'tally', ...stats.map(([className, text]) => el('span', className, text)));
function columns() {
  const hour = el('span', 'hint', 'Per hour');
  WDW.tip(hour, { name: 'Gold per hour', line: HOURLY, draw: () => [el('p', '', HOURLY)] });
  return el('div', 'columns', el('span', '', 'Raider'), el('span', '', 'Gold spent'), hour, heads(STATS), el('span', '', 'Used most'));
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

let turn = 0, onScreen = '';

// The guilds of `raids`, the one with the most raids first.
function guildsOf(raids) {
  const count = new Map();
  for (const { guild } of raids) if (guild) count.set(guild, (count.get(guild) || 0) + 1);
  return [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
}

// Leaves out the raids from Warcraft Logs. It sits at the end of the first heading.
function logsSwitch(on) {
  const tick = el('input');
  tick.type = 'checkbox';
  tick.checked = on;
  tick.setAttribute('role', 'switch');
  tick.addEventListener('change', async () => {
    remember(LOGS, tick.checked ? '1' : '');
    await draw(true);
    document.querySelector('#guild .logs-only input')?.focus({ preventScroll: true });
  });
  const box = el('label', 'logs-only', 'Combat logs only', tick);
  box.title = 'Count only the raids that came from a combat log, and leave out the ones from Warcraft Logs';
  return box;
}

// The tabs in the bar, over the parts of the page that are each a panel. `raids`: how many, none hides them.
const TABS = ['sums', 'raids', 'bosses', 'week', 'worn'];
let tab = TABS[0];
function tabs(raids) {
  $('whole-tabs').hidden = !raids;
  if (WDW.totalsOpen()) $('bar').hidden = !raids;
  $('whole-raids').replaceChildren('Raids', el('small', '', String(raids)));
}
function openTab(name) {
  tab = name;
  $('guild').dataset.tab = name;
  for (const one of TABS) {
    const button = $('whole-' + one), panel = $('guild-' + one), on = one === name;
    button.setAttribute('aria-selected', on);
    button.tabIndex = on ? 0 : -1;
    if (panel) panel.hidden = !on;
  }
  if (name === TABS[0]) WDW.showOverview();
  // These are only worked out when they are looked at (week.js, worn.js).
  if (name === 'week') WDW.showWeek();
  if (name === 'worn') WDW.showWorn();
}
// Goes to one, the first unless said, and returns what the address calls it: nothing for the first.
WDW.totalsTab = (name) => { openTab(TABS.includes(name) ? name : TABS[0]); return tab === TABS[0] ? '' : tab; };
$('whole-tabs').addEventListener('click', (e) => { const button = e.target.closest('button'); if (button) WDW.openTotals(button.id.slice(6)); });
$('whole-tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  WDW.openTotals(TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length]);
  $('whole-' + tab).focus();
});
function panel(name, ...children) {
  const box = el('div', '', ...children);
  box.id = 'guild-' + name;
  box.setAttribute('role', 'tabpanel');
  box.setAttribute('aria-labelledby', 'whole-' + name);
  return box;
}

// The way to fill in those that need a combat log (request.js), or to ask others for them. For who has
// said which characters are theirs, only the raids one of them was in, told by character. The rest, and
// those that don't say who was there, get a plain line without the warning, or none if not `rest`.
function asking(guild, raids, rest = true) {
  if (!guild || !raids.length) return [];
  const mine = WDW.myCharacters ? WDW.myCharacters().map((c) => c.name) : [];
  if (!mine.length) return [askFor(guild, raids, `${some(raids.length, 'raid')} still ${raids.length === 1 ? 'needs its' : 'need their'} combat log.`, 'Add yours, or ask somebody who was there.')];
  const there = new Map(raids.map((raid) => [raid, whoIn(raid)])), ours = raids.filter((raid) => mine.some((name) => there.get(raid).has(name)));
  const others = raids.filter((raid) => !ours.includes(raid)), silent = others.filter((raid) => !there.get(raid).size).length, out = [];
  if (ours.length) {
    const told = mine.map((name) => [name, ours.filter((raid) => there.get(raid).has(name)).reverse()]).filter(([, list]) => list.length)
      .map(([name, list]) => el('span', 'whose-raids', `${name}: ${list.slice(0, 3).map((raid) => `${nameOf(raid)} (${new Date(raid.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })})`).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}`));
    out.push(askFor(guild, ours, `${ours.length} of your raids still ${ours.length === 1 ? 'needs its' : 'need their'} combat log.`, ...told));
  }
  if (others.length && rest) {
    const one = others.length === 1;
    out.push(el('p', 'note asking-not', `${others.length} ${ours.length ? 'other ' : ''}${one ? 'raid lacks' : 'raids lack'} a combat log${silent ? (silent === others.length ? `, but ${one ? "it doesn't" : "they don't"} say who was there` : `, and ${silent} of them ${silent === 1 ? "doesn't" : "don't"} say who was there`) : ', without your characters'}. `,
      plainly(one ? 'See it' : 'See them', () => fill(guild, others))));
  }
  return out;
}
// Everybody known to have been in a raid, from any copy of it.
const whoIn = (raid) => new Set([raid, ...(WDW.keptGroups().find((group) => group.some((r) => r.id === raid.id)) || [])].flatMap((r) => r.who || []));
const fill = async (guild, raids) => WDW.fillOwn((await WDW.requestLink(guild, raids)).link);
function askFor(guild, raids, title, ...more) {
  const own = el('button', '', 'Add my logs');
  own.type = 'button';
  own.addEventListener('click', async () => {
    own.disabled = true;
    fill(guild, raids);
  });
  return el('div', 'ask-row', el('p', '', el('b', '', title), ' ', ...more), own);
}
const lacksLog = (raid) => raid.kind === 'need' || lesser(raid);
// The guild's raids that need one.
WDW.logless = (guild) => inGuilds().filter((raid) => raid.guild === guild && lacksLog(raid)).sort((a, b) => a.at - b.at);

function shorten(section) {
  const cards = [...section.querySelectorAll('.card')], rest = cards.slice(FIRST);
  if (rest.length < 5) return;
  for (const card of rest) card.hidden = true;
  const more = el('button', 'quiet all', `Show all ${cards.length} raiders`);
  more.type = 'button';
  more.addEventListener('click', () => {
    more.remove();
    for (const card of rest) card.hidden = false;
    rest[0].querySelector('.toggle').focus({ preventScroll: true });
  });
  section.append(more);
}

// Other logs of the same raid with a pull that the copy that counts lacks, for the file to pass on.
const lacksOf = (raid, other) => other.pulls.some((p) => !raid.pulls.some((q) => q[0] === p[0] && Math.abs(q[1] - p[1]) <= 60));
const extrasOf = (raid) => (WDW.keptGroups().find((group) => group.some((r) => r.id === raid.id)) || [])
  .filter((r) => r.id !== raid.id && r.kind !== 'link' && surely(r) && lacksOf(raid, r));

// What the file of the totals on the screen holds: { guild, raids: [{ raid, pulls, people, reading }], husks:
// [{ raid, codes }], extras: as `raids` but not in the totals, prices }, oldest first, and `ids`: which
// kept raid each of `raids` and then `extras` is, null for one without its fights. That one has its `sums`
// there instead. Whoever opens the file knows their own raids by the pulls and people, before unpacking any.
let forFile = null;
async function fileOf(guild, ofGuild) {
  const raids = [], husks = [], extras = [], known = {}, prices = {}, all = [], ids = new Map();
  const put = async (into, one) => {
    const sums = digests.get(one.id) || await digestOf(one.id);
    if (!sums) return;
    // Files and links kept long ago don't say by themselves that they are from a report.
    if (lesser(one) || sums.report) { if (into === raids) husks.push({ raid: labelOf(one), codes: sums.codes }); return; }
    const { prices: own, report, codes, ...rest } = sums, there = { raid: labelOf(one), pulls: rest.pulls.map((p) => [p.enc, p.at, p.kill]), people: Object.keys(rest.classes), reading: one.reading || 0 };
    Object.assign(known, own);
    if (one.brief) there.sums = rest;
    into.push(there);
    all.push(rest);
    ids.set(there, one.brief ? null : one.id);
  };
  for (const raid of ofGuild) {
    if (raid.kind === 'need') { husks.push({ raid: labelOf(raid), codes: raid.codes || [] }); continue; }
    await put(raids, raid);
    if (!lesser(raid)) for (const other of extrasOf(raid)) await put(extras, other);
  }
  // As this browser sees them now, of what those raids used.
  Object.assign(known, WDW.PRICES);
  for (const sums of all) for (const uses of [sums.all, sums.trashLost, ...sums.pulls.map((p) => p.lost)]) for (const who in uses) for (const spell in uses[who]) {
    const item = (WDW.SPELLS[spell] || [])[0], price = item && WDW.priceOf(item, known);
    if (price !== undefined) prices[item] = price;
  }
  return { data: { guild, raids, husks, extras, prices }, ids: [...raids, ...extras].map((r) => ids.get(r)) };
}
const labelOf = (raid) => ({ ...WDW.labelIn(raid), zone: raid.zone, at: raid.at });

// Saves such a file, with the raids' boss replays unless `replays` is false. `tell(i, all)` comes as
// each raid is packed. Returns how big it is.
async function saveThese({ data, ids }, facts, fileName, tell, replays = true) {
  let ready = 0;
  const count = ids.filter(Boolean).length, parts = await Promise.all(ids.map((id) => id && tightOf(id).then((bytes) => { tell(++ready, count); return bytes; })));
  if (replays) parts.push(...await Promise.all(ids.map((id) => id && tightOf(id, REPLAYS))));
  return WDW.saveGuildFile(facts, fileName, data, parts);
}
const listed = (raid, value) => [nameOf(raid), day(raid), value];
const span = (raids) => [...new Set([raids[0], raids.at(-1)].map(day))].join(' to ');

// Draws the totals of what is kept now. `again`: even if that is what is on the screen already.
async function draw(again) {
  const mine = ++turn, box = $('guild');
  const there = WDW.keptGroups().map(best).filter((raid) => !WDW.isDungeon(raid)).sort((a, b) => a.at - b.at);
  const guilds = guildsOf(there), picked = guildOf(guilds);
  // Those only known by name have nothing to add up, but a saved file passes them on.
  const everyone = there.filter((raid) => !picked || raid.guild === picked), ofGuild = everyone.filter((raid) => raid.kind !== 'need');
  const reports = ofGuild.filter(lesser).length, needed = everyone.length - ofGuild.length;
  const logsOnly = !!remembered(LOGS), counted = ofGuild.filter((raid) => !logsOnly || !lesser(raid));
  const key = JSON.stringify([picked, logsOnly, there.map((r) => [r.id, r.guild, r.name])]);
  if (!again && key === onScreen) return;

  const start = () => { try { localStorage.removeItem(PICKED); } catch { /* It asks again next time. */ } draw(true); };
  if (!guilds.length && remembered(PICKED) === null) {
    onScreen = key;
    forFile = null;
    tabs(0);
    box.replaceChildren(asksGuild(there));
    return;
  }

  const raids = [], sumsOf = new Map(), every = [];
  forFile = null;
  for (const [i, raid] of ofGuild.entries()) {
    const sums = digests.get(raid.id) || await digestOf(raid.id);
    if (mine !== turn) return;
    $('progress').hidden = false;
    $('progress').value = (i + 1) / ofGuild.length;
    if (sums) { sumsOf.set(raid.id, sums); every.push({ raid, sums }); }
    if (sums && counted.includes(raid)) raids.push({ raid, sums });
  }
  $('progress').hidden = true;
  if (!WDW.totalsOpen()) return;
  onScreen = key;
  forget(new Set(WDW.keptGroups().flat().map((raid) => raid.id)));

  forFile = async (ids) => {
    const goes = (raid) => !ids || ids.includes(raid.id);
    return { ...await fileOf(picked, everyone.filter(goes)), kept: ofGuild.filter((raid) => goes(raid) && sumsOf.has(raid.id)).map((raid) => ({ raid, sums: sumsOf.get(raid.id) })) };
  };
  forFile.all = everyone;
  const whose = heading(picked, everyone, guilds);
  if (!guilds.length) whose.append(el('p', 'others', plainly(picked ? 'Not your guild?' : 'Set your guild', start)));
  const lacking = everyone.filter(lacksLog), only = reports ? logsSwitch(logsOnly) : null;
  const asks = (rest) => asking(picked, lacking, rest);
  const unset = picked ? there.filter((raid) => raid.guild === undefined).length : 0, lost = ofGuild.length - sumsOf.size;
  const notes = [
    unset && `${some(unset, 'raid has', 'raids have')} no guild set, so ${unset === 1 ? "it isn't" : "they aren't"} counted. `,
    needed && `${some(needed, 'raid')} without a combat log ${needed === 1 ? "isn't" : "aren't"} counted yet. The Raids tab shows which.`,
    lost && `${some(lost, 'raid')} couldn't be read and ${lost === 1 ? "isn't" : "aren't"} counted. Read the log or file again.`,
  ].map((text, i) => text && el('p', i === 1 ? 'note uncounted' : 'note', text)).filter(Boolean);
  if (unset) {
    const set = el('button', 'plainly', 'Set them under Raids');
    set.type = 'button';
    set.addEventListener('click', () => WDW.listUnset());
    notes[0].append(set);
  }
  if (!raids.length) {
    tabs(0);
    box.replaceChildren(titled(whose), ...WDW.askBox(asks()), ...(only ? [only] : []), ...notes, el('p', 'empty', !there.length ? 'No raids here yet. Press New import at the top to read a combat log, or to open the file somebody from your guild sent you.'
      : 'None of these raids came from a combat log. Turn off the switch above to count the ones from Warcraft Logs too.'));
    return;
  }
  const less = raids.filter((r) => lesser(r.raid)).length;
  paint(raids, WDW.PRICES, { whose, asks, notes, only, all: everyone.length, every, needs: everyone.filter((raid) => raid.kind === 'need') }, [
    "Every raid goes by the same prices here, so one from somebody's file can cost something else on its own page.",
    less && `${some(less, 'raid')} here came from Warcraft Logs, which misses some of what was used between fights.`]);
}

// The guild the page is of: the one with the most raids, unless another was picked and still has some.
function guildOf(guilds) {
  const saved = remembered(PICKED);
  return saved === ALL || guilds.includes(saved) || (saved && !guilds.length) ? saved : guilds[0] || ALL;
}
function plainly(text, act) {
  const button = el('button', 'plainly', text);
  button.type = 'button';
  button.addEventListener('click', act);
  return button;
}
// For who has no guild here yet: its name, and which of their raids were with it.
function asksGuild(there) {
  const name = el('input'), raids = [...there].reverse().filter((raid) => raid.guild === undefined), ticks = raids.map(() => el('input'));
  Object.assign(name, { type: 'text', id: 'guild-name', maxLength: 40, autocomplete: 'off', spellcheck: false, placeholder: 'Guild name', value: (WDW.myCharacters ? WDW.myCharacters() : []).find((c) => c.guild)?.guild || '' });
  const label = el('label', '', 'Your guild'), set = el('button', '', 'Set my guild');
  label.htmlFor = name.id;
  const form = el('form', '', el('h2', '', 'Which guild are you in?'),
    el('p', 'note', 'Its raids get a page of their own: what everybody spent, every raid, and every boss. It stays in this browser.'),
    label, el('div', 'naming', name, set),
    ...(raids.length ? [el('p', '', 'Which of these were with your guild?'), el('div', 'ticks', ...raids.map((raid, i) => {
      Object.assign(ticks[i], { type: 'checkbox', checked: true });
      return el('label', '', ticks[i], WDW.keptIcon(raid, 32), el('span', '', nameOf(raid)), el('small', '', day(raid)));
    })), el('p', 'note', plainly('Skip this and add up all your raids', () => { WDW.pickGuild(ALL); draw(true); }))]
      : [el('p', 'note', 'No raids here yet. Press New import at the top to read a combat log, or to open the file somebody from your guild sent you.')]));
  form.className = 'asks-guild';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const guild = name.value.trim().replace(/^<(.*)>$/, '$1').trim();
    if (!guild) return name.focus();
    WDW.pickGuild(guild);
    await WDW.markGuild(raids.filter((_, i) => ticks[i].checked).map((raid) => raid.id), guild);
    draw(true);
  });
  return form;
}
// The start page: to the guild's page or to their raids, for who has any.
function drawStart() {
  const guild = WDW.myGuild(), all = inGuilds(), mine = all.filter((raid) => raid.kind !== 'need' && (!guild || raid.guild === guild)).sort((a, b) => a.at - b.at);
  const known = !!mine.length, last = mine.at(-1);
  $('start-title').textContent = known ? (guild ? `<${guild}>` : 'Your raids') : START[0];
  $('start-about').textContent = known ? span(mine) + (guild ? '' : ". Say which guild you're in, and they get a page of their own.") : START[1];
  $('start-sums').hidden = !known;
  $('start-free').hidden = known;
  $('start-sums').replaceChildren(...[['raids', 'Raids', mine.length], ['kills', 'Kills', adding(mine, 'kills')], ['wipes', 'Wipes', adding(mine, 'wipes')]]
    .map(([name, title, n]) => el('div', name, el('dt', '', title), el('dd', '', n.toLocaleString()))));
  $('start-guild').textContent = guild ? (known ? "Open your guild's page" : `Open <${guild}>`) : 'Set your guild';
  $('start-guild').className = known ? '' : 'quiet';
  $('start-last').hidden = !known;
  $('start-last').textContent = known ? `Latest raid: ${nameOf(last)}` : '';
  $('start-last').onclick = () => WDW.openKept(last.id);
  $('start-raids').hidden = !WDW.keptGroups().length;
}
const adding = (raids, what) => raids.reduce((sum, raid) => sum + (raid[what] || 0), 0);
const START = [$('start-title').textContent, $('start-about').textContent];
const inGuilds = () => WDW.keptGroups().map(best).filter((raid) => !WDW.isDungeon(raid));
// The visitor's guild as far as this browser knows, '' if it doesn't.
WDW.myGuild = () => guildOf(guildsOf(inGuilds())) || guildsOf(inGuilds())[0] || '';
function nameTab() {
  const guild = WDW.myGuild();
  WDW.nameGuildTab(guild && `<${guild}>`);
  drawStart();
}
WDW.keptReady().then(nameTab);

// What the page is of, over all its tabs, and the way to another guild's.
function heading(guild, raids, guilds) {
  shownGuild = guild;
  nameTab();
  const others = guilds.length > 1 || (guild === ALL && guilds.length) ? [...guilds, ALL].filter((g) => g !== guild)
    .map((g) => plainly(g ? `<${g}>` : 'Every guild', () => { WDW.pickGuild(g); draw(true); })) : [];
  return el('div', 'whose',
    el('p', '', raids.length ? span(raids) : 'No raids yet'), ...(others.length ? [el('p', 'others', 'See also ', ...others)] : []));
}
const titled = (whose, raids = [], figures = []) => WDW.guildTop(whose, shownGuild ? `<${shownGuild}>` : 'All your raids', raids, figures);
let shownGuild = '';
WDW.totalsGuild = () => shownGuild;

// The page: `raids` added up at `prices`, in a panel each. `all`: how many the guild has, counted or not.
// `every` and `needs`: those that can be read and those that can't, for the week.
function paint(raids, prices, { whose, asks, notes, only, all, every, needs }, words) {
  const sum = together(raids, prices), total = el('div', 'total'), gone = el('div', 'gone');
  sum.tallyOf = (who, copper) => [hourly(sum, who, copper), tally(sum, raids, who)];
  sum.averageOf = (who, copper) => {
    const n = sum.people[who].at.size;
    return el('div', 'row average', el('div', 'label', 'Average'), el('div', 'cost', WDW.money(copper / n)), el('div', '', `a raid, over ${some(n, 'raid')}`));
  };
  const { parts: [used, raiders, bosses], unknown } = WDW.reportParts(sum, total, gone, 'Bosses');
  total.firstChild.textContent = 'Gold spent';
  if (only) used.querySelector('h3').append(only);
  shorten(raiders);
  raiders.querySelector('.card')?.before(columns());
  const figures = [raids.length, hours(sum.seconds), sum.kills, sum.wipes].map((n, i) => [STATS[i][0], n, STATS[i][1]]);
  const spent = WDW.costIn(sum, sum.all, sum.carried), each = Object.values(sum.people).reduce((n, p) => n + p.at.size, 0);
  const rates = [['a raid', spent / raids.length], ['an hour', spent / Math.max(1, sum.seconds / 3600)], ...(each ? [['a raider, each raid', spent / each]] : [])].map(([text, copper]) => el('span', '', el('b', '', WDW.money(copper)), text));
  const warned = WDW.askBox(asks(false));
  tabs(all);
  bosses?.querySelector('.note')?.remove();
  bosses?.querySelector('.card')?.before(el('div', 'columns of-bosses', ...['Boss', 'First kill', 'Kills', 'Wipes', 'Gold spent', 'Used most'].map((text) => el('span', { Kills: 'killed', Wipes: 'wiped' }[text] || '', text))));
  const week = panel('week'), worn = panel('worn');
  WDW.giveWorn({ box: worn, raids: every });
  WDW.giveWeek({ box: week, raids: every, needs, asks: (some) => asking(shownGuild, some) });
  $('guild').replaceChildren(titled(whose, every, figures),
    panel('sums', ...WDW.overview(every, needs), WDW.section('Consumes', '', el('div', 'totals', el('div', '', total, gone), el('div', 'figures', ...rates))), ...warned,
      // The box says already that some lack a log.
      ...notes.filter((note) => !(warned.length && note.matches('.uncounted'))), used, raiders,
      el('p', 'note', WDW.finePrint(WDW.priceLine(), [...words, WDW.unpriced(unknown)]))),
    panel('raids', WDW.guildList(shownGuild || '', asks())), panel('bosses', ...(bosses ? [bosses] : [])), week, worn);
  openTab(tab);
}

WDW.totalsOpen = () => document.body.classList.contains('whole');
WDW.drawTotals = draw;
// For the Characters page (characters.js) and the week (week.js).
Object.assign(WDW, { addRaids: together, bestCopy: best, raidSums: async (id) => digests.get(id) || digestOf(id), raidSeconds: lengthOf });

// ---------------------------------------------------------------------------
// Files that go around the guild
// ---------------------------------------------------------------------------

// The raids that came in full in somebody's guild file, [zone, [[encounter, time]]], so that whoever
// sends one back needn't send those again.
const GIVEN = 'wdw.given', MOST_GIVEN = 300;
const given = () => { try { return JSON.parse(remembered(GIVEN)) || []; } catch { return []; } };
const isGiven = (raid, there) => raid.pulls.every((p) => there.some(([zone, pulls]) => zone === raid.zone && pulls.some((q) => q[0] === p[0] && Math.abs(q[1] - p[1]) <= 60)));

// Adds what is in somebody's file of guild totals (`openData` in save.js) to the raids kept here.
// `onRaid(i, all)` comes before each raid. Returns how many were
// { added, had, needed }: `had` are the ones already here from a combat log.
WDW.takeGuildFile = async function (file, onRaid = () => {}) {
  const out = { added: 0, had: 0, needed: 0 };
  if (!file || !Array.isArray(file.raids) || !Array.isArray(file.husks)) throw new Error('not totals');
  // Older files have only the sums, which say the same.
  const all = [...file.raids, ...(file.extras || [])].map(({ raid, sums, pulls, people, reading }, i) => ({ raid, sums, reading, packed: file.packs[i], replays: (file.replays || [])[i], isExtra: i >= file.raids.length,
    pulls: pulls || sums.pulls.map((p) => [p.enc, p.at, p.kill]), people: people || Object.keys(sums.classes) }));
  // Looked through before any is kept, so that a damaged file adds nothing.
  for (const { raid, pulls, sums, packed } of all) {
    // The first files didn't have the times of the pulls, which tell raids apart.
    if (!Number.isFinite(raid.at) || typeof raid.zone !== 'string' || !pulls.length || !pulls.every((p) => Number.isFinite(p[1])) || !(sums || packed)) throw new Error('not a raid');
  }
  const taken = [];
  for (const one of all) {
    if (WDW.isDungeon({ zone: one.raid.zone, pulls: one.pulls })) continue;
    const copies = await WDW.copiesOf({ zone: one.raid.zone, pulls: one.pulls, people: one.people });
    // One here without its fights gives way to one with them, and one an older page read to one from a
    // newer (READINGS in fights.js).
    if (one.packed && one.reading === undefined && copies.some((c) => c.old)) one.reading = WDW.readingOf((await WDW.unpackRaid(await one.packed())).result);
    if (copies.some((c) => c.all && c.raid.kind !== 'link' && surely(c.raid) && !(one.packed && (c.raid.brief || (c.old && c.raid.reading < one.reading))))) { if (!one.isExtra) out.had++; } else taken.push(one);
  }
  // Several unpack at once, while they are put in the list one by one. A few ahead will do: they are big.
  const AHEAD = 4, ready = [];
  for (const [i, one] of taken.entries()) {
    for (let k = i; k < Math.min(i + AHEAD, taken.length); k++) if (!ready[k] && taken[k].packed) (ready[k] = taken[k].packed()).catch(() => {});
    onRaid(i, taken.length);
    const { raid, sums } = one, bytes = await ready[i], replays = one.replays ? await one.replays() : undefined, { text, ...rest } = sums || {};
    ready[i] = null;
    const result = bytes ? (await WDW.unpackRaid(bytes)).result : { ...rest, zone: raid.zone, at: raid.at, prices: file.prices };
    result.label = WDW.labelIn(raid);
    await WDW.keepRaid('file', result, bytes || await WDW.packRaid(result, '', null, typeof text === 'string' ? text : ''), '', replays);
    if (!one.isExtra) out.added++;
  }
  remember(GIVEN, JSON.stringify([...given(), ...all.filter((one) => one.packed).map(({ raid, pulls }) => [raid.zone, pulls.map((p) => [p[0], p[1]])])].slice(-MOST_GIVEN)));
  out.needed = await WDW.keepNeeded(file.husks.filter(({ raid }) => Number.isFinite(raid.at) && typeof raid.zone === 'string').map(({ raid, codes }) => ({ ...WDW.labelIn(raid), zone: raid.zone, at: raid.at,
    codes })));
  // The totals open on that guild.
  if (typeof file.guild === 'string') remember(PICKED, file.guild);
  return out;
};
WDW.pickGuild = (guild) => remember(PICKED, guild);

// What the file of the totals on the screen can hold, for the window that asks (pack.js): the raids,
// oldest first, or null while they are still being added up. Only the names of `isNamed` ones go in.
WDW.inTotals = () => forFile && forFile.all;
// How long one of them took, '' if that isn't known.
WDW.tookIn = (raid) => { const sums = digests.get(raid.id), seconds = sums ? lengthOf(sums, 0) : 0; return seconds ? exactly(Math.max(60, seconds)) : ''; };
WDW.isNamed = (raid) => raid.kind === 'need' || lesser(raid);
// What such files are called unless the visitor says otherwise.
// `period` is '' for all there is, or null for only some of that.
WDW.totalsName = (guild, own, period = '') => [guild || (own ? 'Guild' : 'Raid'), period ?? '', !own && period === '' && 'Lifetime', own ? 'Logs' : 'Reports'].filter(Boolean).join(' ');
// About how many bytes a raid takes in a file, with its other logs that go along: as it was squeezed
// the last time, else going by what others came down to.
const SQUEEZED_TO = 0.28, REPLAYS_TO = 0.76, sizes = new Map();
// `replays`: how much its boss replays take, instead.
WDW.sizeInFile = async function (raid, alone, replays) {
  if (WDW.isNamed(raid)) return replays ? 0 : 100;
  let sum = 0;
  for (const { id: own } of [raid, ...(alone ? [] : extrasOf(raid))]) {
    const id = (replays ? REPLAYS : '') + own;
    if (!sizes.has(id)) {
      const tight = await stored('readonly', (store) => store.get(id), TIGHT).catch(() => null);
      sizes.set(id, tight ? tight.length : ((await (replays ? WDW.keptReplays(own) : WDW.keptBytes(own)).catch(() => null)) || []).length * (replays ? REPLAYS_TO : SQUEEZED_TO));
      if (!tight) setTimeout(() => sizes.delete(id), 60000);
    }
    sum += sizes.get(id) || 0;
  }
  return sum;
};
// Saves `ids` of them as a file, or all. Returns { size }, or { problem }: why not.
WDW.saveGuild = async function (tell, name, ids, replays) {
  const made = forFile && await forFile(ids), data = made && made.data;
  if (!data) return { problem: 'Still adding up. Try again' };
  if (!data.raids.length) return { problem: 'Needs a raid from a combat log' };
  const raids = [];
  for (const r of made.kept) if (!lesser(r.raid) && !r.sums.report) raids.push(r);
  const sum = together(raids), n = raids.length, h = data.husks.length, title = name || WDW.totalsName(data.guild);
  return { size: await saveThese(made, {
    title, about: [data.guild && `<${data.guild}>`, span(raids.map((r) => r.raid))].filter(Boolean).join(', '),
    stats: [[n, n === 1 ? 'Raid' : 'Raids'], [Object.keys(sum.people).length, 'Raiders'], [sum.kills, 'Boss kills'], [{ copper: WDW.costIn(sum, sum.all, sum.carried) }, 'Spent on consumables']],
    what: `This file has ${some(n, 'raid')} in it, ready to see on the WhoDoesWhat website: every raid's full report, and the guild's totals.${h ? ` It also names ${h} more that still ${h === 1 ? 'needs' : 'need'} a combat log.` : ''}`,
    button: `Add ${n === 1 ? 'this raid' : `these ${some(n, 'raid')}`}`, says: `${n === 1 ? 'The raid is' : 'The raids are'} already in this file, so you need nothing of your own. ${n === 1 ? 'It opens' : 'They open'} in a new tab. Everything is kept in your own browser and nowhere else.`,
    listed: `See the ${some(n + h, 'raid')}`,
    list: [...raids.map(({ raid, sums }) => [raid.at, listed(raid, some(sums.pulls.filter((p) => p.kill).length, 'kill'))]),
      ...data.husks.map(({ raid }) => [raid.at, listed(raid, 'Needs a combat log')])].sort((a, b) => b[0] - a[0]).map(([, row]) => row),
  }, WDW.fileName(title, WDW.totalsName(data.guild)), tell, replays) };
};

// The visitor's own raids of `guild` that no guild file they were given has: what to send back.
// `wanted(raid)` picks others.
WDW.ownRaids = function (guild, wanted) {
  const there = given(), ok = wanted || ((raid) => raid.guild === guild && !isGiven(raid, there));
  return WDW.keptGroups().flatMap((group) => {
    const mine = group.filter((r) => r.kind === 'log' && !r.brief && !WDW.isDungeon(r) && ok(r));
    // Two halves of a night both go, but not a copy that has nothing of its own.
    return mine.filter((r, i) => !mine.some((other, k) => other !== r && !lacksOf(other, r) && (lacksOf(r, other) || k < i)));
  }).sort((a, b) => a.at - b.at);
};
WDW.wasGiven = () => given().length > 0 || WDW.keptGroups().flat().some((raid) => raid.kind === 'file' && !raid.brief);
// Saves those in a file of their own, for whoever puts the guild's raids together. Returns { size }.
WDW.saveOwn = async function (guild, raids, tell, name, replays) {
  const made = await fileOf(guild, raids);
  // Each stands for itself here, so none needs to go along with another.
  const n = raids.length, title = name || WDW.totalsName(guild, true), kills = raids.reduce((sum, r) => sum + r.kills, 0);
  made.ids = made.ids.slice(0, made.data.raids.length);
  made.data.extras = [];
  return { size: await saveThese(made, {
    title, about: [guild && `<${guild}>`, span(raids)].filter(Boolean).join(', '),
    stats: [[n, n === 1 ? 'Raid' : 'Raids'], [new Set(raids.flatMap((r) => r.who)).size, 'Raiders'], [kills, kills === 1 ? 'Boss kill' : 'Boss kills']],
    what: `This file has ${some(n, 'raid')} in it for the WhoDoesWhat website, from ${n === 1 ? 'a combat log' : 'combat logs'} that the guild's totals lacked.`,
    button: `Add ${n === 1 ? 'this raid' : `these ${some(n, 'raid')}`}`, says: `${n === 1 ? 'The raid is' : 'The raids are'} already in this file, so you need nothing of your own. ${n === 1 ? 'It opens' : 'They open'} in a new tab, in place of what needed a combat log in your list. Everything is kept in your own browser and nowhere else.`,
    listed: `See the ${some(n, 'raid')}`, list: [...raids].reverse().map((raid) => listed(raid, some(raid.kills, 'kill'))),
  }, WDW.fileName(title, WDW.totalsName(guild, true)), tell, replays) };
};
document.addEventListener('wdw-kept', () => { nameTab(); if (WDW.totalsOpen()) draw(); });
})(globalThis.WDW = globalThis.WDW || {});
