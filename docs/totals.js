// The guild totals: every raid kept in this browser (kept.js) added up and drawn as one, like
// the guild's own tab in the addon's Reports. Each raid counts once however many copies of it
// are kept, dungeons never do, and nothing leaves the browser.
//
// Saved as a file (save.js), it holds each raid's full report too, but only of raids from a combat
// log. Warcraft Logs doesn't let its data be passed on, so of a raid known only from there goes
// its name, date and zone and where the report is: nothing out of the report, and the totals in
// the file leave it out.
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
// Where the reports are: raids don't say, and the site is for WoW Forever.
const HOST = 'forever';
// The raiders shown until the rest are asked for: pugs can make it hundreds.
const FIRST = 40;
// The places for raids at the top of the page, the last one for the way to them all.
const LATEST = 5;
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
const DIGEST = 4, STORE = 'digests';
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
    if (db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
    db.createObjectStore(STORE);
  };
  return answer(request).then((db) => { db.onversionchange = () => { db.close(); base = null; }; return db; });
})().catch((e) => { base = null; throw e; }));
// Does `work` on the store, or nothing in a browser that won't keep any.
async function stored(mode, work) {
  try { return await answer(work((await open()).transaction(STORE, mode).objectStore(STORE))); } catch (e) { console.warn(e); return undefined; }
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
  for (const id of await stored('readonly', (store) => store.getAllKeys()) || []) if (!kept.has(id)) await stored('readwrite', (store) => store.delete(id));
}

// ---------------------------------------------------------------------------
// All of them as one
// ---------------------------------------------------------------------------

// How long a raid lasted, in seconds: from the start of its first pull to the end of its last. Links
// and older guild files don't have every time, so it is at least what they say.
function lengthOf({ pulls }) {
  const timed = pulls.filter((p) => Number.isFinite(p.at));
  const span = timed.length ? Math.max(...timed.map((p) => p.at + (p.seconds || 0))) - Math.min(...timed.map((p) => p.at)) : 0;
  return Math.max(SHORTEST, span, pulls.reduce((sum, p) => sum + (p.seconds || 0), 0));
}

// `raids` is [{ raid, sums }], oldest first. In the shape of one raid's result for report.js,
// with `pulls` a line for each boss, and `people`: { [who] = { at: Set of raid numbers, seconds, kills, wipes } }.
function together(raids, prices = WDW.PRICES) {
  const out = { all: {}, carried: {}, trashLost: {}, classes: {}, specs: {}, pulls: [], people: {}, kills: 0, wipes: 0,
    prices: Object.assign({}, ...raids.map((r) => r.sums.prices), prices) };
  const bosses = new Map();
  const add = (into, key, uses) => { into[key] = WDW.mergeUses(into[key], uses); };
  raids.forEach(({ sums }, n) => {
    const seconds = lengthOf(sums);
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
      if (!bosses.has(key)) bosses.set(key, { enc: p.enc, boss: p.boss, uses: {}, lost: {}, kills: 0, wipes: 0 });
      const boss = bosses.get(key);
      add(boss, 'uses', p.uses);
      add(boss, 'lost', p.lost);
      boss[p.kill ? 'kills' : 'wipes']++;
      out[p.kill ? 'kills' : 'wipes']++;
    }
  });
  // Those who used nothing are in the list too.
  for (const who in out.people) out.all[who] = out.all[who] || {};
  const cost = new Map([...bosses.values()].map((b) => [b, WDW.costIn(out, WDW.usedUp(b))]));
  out.pulls = [...bosses.values()].sort((a, b) => cost.get(b) - cost.get(a) || a.boss.localeCompare(b.boss));
  for (const b of out.pulls) { b.kill = b.kills > 0; b.outcome = () => pullBar(b.kills, b.wipes, b.kills + b.wipes); }
  return out;
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const some = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
const day = (raid) => new Date(raid.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: new Date(raid.at * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const nameOf = (raid) => WDW.raidName({ label: raid, zone: raid.zone });

function share(className, part, whole) {
  const bar = el('i', className);
  bar.style.flexGrow = whole ? part / whole : 0;
  return bar;
}
// Green for the kills and then red for the wipes, out of `all` pulls, with the numbers after.
function pullBar(kills, wipes, all) {
  const box = el('span', 'pulls', el('span', 'portion', share('killed', kills, all), share('wiped', wipes, all), share('', all - kills - wipes, all)),
    el('b', 'killed', String(kills)), el('b', 'wiped', String(wipes)));
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `${some(kills, 'kill')}, ${some(wipes, 'wipe')}`);
  return box;
}

// A piece for each raid, oldest first, gold for the ones they came to, over the pulls they were there for.
function tally(sum, raids, who) {
  const { at, kills, wipes } = sum.people[who];
  const pieces = raids.length > PIECES ? [share('came', at.size, raids.length), share('', raids.length - at.size, raids.length)]
    : raids.map((_, n) => share(at.has(n) ? 'came' : '', 1, 1));
  const box = el('div', 'tally', el('span', 'pulls', el('span', raids.length > PIECES ? 'portion' : 'portion pieces', ...pieces), el('b', 'came', `${at.size}/${raids.length}`)),
    pullBar(kills, wipes, sum.kills + sum.wipes));
  const missed = raids.filter((_, n) => !at.has(n)).map(({ raid }) => `${nameOf(raid)}, ${day(raid)}`);
  const lines = [['Raids attended', at.size, raids.length], ['Boss kills', kills, sum.kills], ['Wipes', wipes, sum.wipes]].map(([name, n, of]) => [name, `${n} of ${of}`]);
  const absent = missed.length ? `Missed: ${missed.slice(0, 8).join('; ')}${missed.length > 8 ? ` and ${missed.length - 8} more` : ''}` : '';
  WDW.tip(box, { name: displayName(who), line: [...lines.map((l) => l.join(' ')), absent].filter(Boolean).join('. '),
    draw: () => [el('div', 'list', ...lines.flat().map((text) => el('span', '', text))), ...(absent ? [el('p', '', absent)] : [])] });
  return box;
}

// What somebody's gold comes to for each hour of the raids they came to.
const HOURLY = 'Gold spent, divided by the hours of the raids they came to. A raid runs from its first boss pull to the end of its last, and counts as at least half an hour.';
function hourly(sum, who, copper) {
  const { seconds } = sum.people[who], minutes = Math.round(seconds / 60);
  const box = el('div', 'cost hourly', WDW.money(copper / seconds * 3600));
  const over = `Over ${minutes >= 60 ? `${Math.floor(minutes / 60)} h ` : ''}${minutes % 60} min of raids`;
  WDW.tip(box, { name: 'Gold per hour', line: `${over}. ${HOURLY}`, draw: () => [el('p', '', over), el('p', '', HOURLY)] });
  return box;
}
function columns() {
  const box = el('div', 'columns', el('span', ''), el('span', '', 'Gold spent'), el('span', 'hint', 'Per hour'), el('span', '', 'Raids, kills and wipes'));
  WDW.tip(box.children[2], { name: 'Gold per hour', line: HOURLY, draw: () => [el('p', '', HOURLY)] });
  return box;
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

function controls(guilds, picked, reports, logsOnly) {
  const box = el('div', 'of-guild');
  if (guilds.length) {
    const select = el('select', '', ...[...guilds, ALL].map((guild) => {
      const option = el('option', '', guild ? `<${guild}>` : 'All raids');
      option.value = guild;
      option.selected = guild === picked;
      return option;
    }));
    select.addEventListener('change', () => { remember(PICKED, select.value); draw(true); });
    box.append(el('label', '', 'Raids of ', select));
  }
  if (reports) {
    const tick = el('input');
    tick.type = 'checkbox';
    tick.checked = logsOnly;
    tick.addEventListener('change', () => { remember(LOGS, tick.checked ? '1' : ''); draw(true); });
    box.append(el('label', '', tick, ' Only raids from a combat log'));
  }
  return box.children.length ? [box] : [];
}

function raidRow({ raid, sums }, prices) {
  const kills = sums.pulls.filter((p) => p.kill).length, wipes = sums.pulls.length - kills;
  const button = el('button', 'counted', WDW.keptIcon(raid, 48),
    el('span', '', el('b', '', nameOf(raid)), el('small', '', [day(raid), WDW.kindName(raid.kind)].join(' · '))),
    pullBar(kills, wipes, sums.pulls.length), WDW.money(WDW.costIn({ prices }, sums.all, sums.carried)));
  button.type = 'button';
  button.addEventListener('click', () => openRaid(raid));
  return button;
}
const openRaid = (raid) => (WDW.saved ? WDW.openInFile(WDW.fileTotals.raids.findIndex((r) => r.raid === raid)) : WDW.openKept(raid.id));
// Raid number `n` of a file of the totals, for app.js to show. Only its consumes, if whoever made
// the file had no more.
WDW.raidInFile = async function (n) {
  const { raids, packs, prices } = WDW.fileTotals, { raid, sums } = raids[n];
  const { result, note, importText } = packs[n] ? await WDW.unpackRaid(packs[n]) : { result: { ...sums, zone: raid.zone, at: raid.at, text: undefined } };
  return { result: { ...result, label: WDW.labelIn(raid), prices: { ...result.prices, ...prices } }, note: note || '', text: importText || '' };
};

// The way to the raids, first on the page: the latest ones, and the list of them all further down.
function waysIn(raids, list) {
  const latest = [...raids].reverse().slice(0, raids.length > LATEST ? LATEST - 1 : LATEST).map(({ raid }) => {
    const button = el('button', 'way', WDW.keptIcon(raid, 32), el('span', '', el('b', '', nameOf(raid)), el('small', '', day(raid))));
    button.type = 'button';
    button.title = `${nameOf(raid)}, ${day(raid)}`;
    button.addEventListener('click', () => openRaid(raid));
    return button;
  });
  if (raids.length > LATEST) {
    const all = el('button', 'way every', `All ${raids.length} raids`);
    all.type = 'button';
    all.addEventListener('click', () => list.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    latest.push(all);
  }
  const box = el('nav', 'ways', el('h3', '', "Open a raid's full report"), el('div', '', ...latest));
  box.setAttribute('aria-label', 'Raids');
  return box;
}

// One that only Warcraft Logs has, in a file: where to find it, and a way to read it on the site.
function huskRow({ raid, codes }) {
  const link = (href, text) => { const a = el('a', '', text); Object.assign(a, { href, target: '_blank', rel: 'noopener noreferrer' }); return a; };
  const under = [day(raid), nameOf(raid) !== WDW.raidName({ zone: raid.zone }) && WDW.raidName({ zone: raid.zone })].filter(Boolean).join(' · ');
  return el('div', 'husk', WDW.keptIcon({ ...raid, pulls: [] }, 48), el('span', '', el('b', '', nameOf(raid)), el('small', '', under)),
    el('span', 'links', ...codes.map((code, i) => link(`https://${HOST}.warcraftlogs.com/reports/${code}`, codes.length > 1 ? `Warcraft Logs, part ${i + 1}` : 'Warcraft Logs')),
      ...(codes.length ? [link(`./#report=${codes.join('+')}`, 'Read it on WhoDoesWhat')] : [])));
}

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

// What the file of the totals on the screen holds: { guild, raids: [{ raid, sums }], husks:
// [{ raid, codes }], extras: as `raids` but not in the totals, prices }, oldest first, and `packs`: the
// bytes of each of `raids` and then `extras`, null for one without its fights.
let forFile = null;
async function fileOf(guild, ofGuild, sumsOf) {
  const raids = [], husks = [], extras = [], known = {}, prices = {};
  const packs = new Map(), label = (raid) => ({ ...WDW.labelIn(raid), zone: raid.zone, at: raid.at });
  for (const raid of ofGuild) {
    const sums = sumsOf.get(raid.id);
    if (raid.kind === 'need') { husks.push({ raid: label(raid), codes: raid.codes || [] }); continue; }
    if (!sums) continue;
    // Files and links kept long ago don't say by themselves that they are from a report.
    if (lesser(raid) || sums.report) { husks.push({ raid: label(raid), codes: sums.codes }); continue; }
    const put = async (into, one, { prices: own, report, codes, ...rest }) => {
      Object.assign(known, own);
      into.push({ raid: { ...label(one), kind: 'log', pulls: rest.pulls.map((p) => [p.enc, null, p.kill]) }, sums: rest });
      packs.set(into.at(-1), one.brief ? null : await WDW.keptBytes(one.id));
    };
    await put(raids, raid, sums);
    for (const other of extrasOf(raid)) {
      const more = digests.get(other.id) || await digestOf(other.id);
      if (more && !more.report) await put(extras, other, more);
    }
  }
  // As this browser sees them now, of what those raids used.
  Object.assign(known, WDW.PRICES);
  for (const { sums } of [...raids, ...extras]) for (const uses of [sums.all, sums.trashLost, ...sums.pulls.map((p) => p.lost)]) for (const who in uses) for (const spell in uses[who]) {
    const item = (WDW.SPELLS[spell] || [])[0], price = item && WDW.priceOf(item, known);
    if (price !== undefined) prices[item] = price;
  }
  return { data: { guild, raids, husks, extras, prices }, packs: [...raids, ...extras].map((r) => packs.get(r)) };
}

// Draws the totals of what is kept now. `again`: even if that is what is on the screen already.
async function draw(again) {
  if (WDW.saved) return drawFile();
  const mine = ++turn, box = $('guild');
  const there = WDW.keptGroups().map(best).filter((raid) => !WDW.isDungeon(raid)).sort((a, b) => a.at - b.at);
  const guilds = guildsOf(there), saved = remembered(PICKED);
  // The guild with the most raids, unless another was picked and still has some.
  const picked = saved === ALL || guilds.includes(saved) ? saved : guilds[0] || ALL;
  // Those only known by name have nothing to add up, but a saved file passes them on.
  const everyone = there.filter((raid) => !picked || raid.guild === picked), ofGuild = everyone.filter((raid) => raid.kind !== 'need');
  const reports = ofGuild.filter(lesser).length, needed = everyone.length - ofGuild.length;
  const logsOnly = !!remembered(LOGS), counted = ofGuild.filter((raid) => !logsOnly || !lesser(raid));
  const key = JSON.stringify([picked, logsOnly, there.map((r) => [r.id, r.guild, r.name])]);
  if (!again && key === onScreen) return;

  const raids = [], sumsOf = new Map();
  forFile = null;
  for (const [i, raid] of ofGuild.entries()) {
    const sums = digests.get(raid.id) || await digestOf(raid.id);
    if (mine !== turn) return;
    $('progress').hidden = false;
    $('progress').value = (i + 1) / ofGuild.length;
    if (sums) sumsOf.set(raid.id, sums);
    if (sums && counted.includes(raid)) raids.push({ raid, sums });
  }
  $('progress').hidden = true;
  if (!WDW.totalsOpen()) return;
  onScreen = key;
  forget(new Set(WDW.keptGroups().flat().map((raid) => raid.id)));

  forFile = () => fileOf(picked, everyone, sumsOf);
  heading(picked, raids);
  const top = controls(guilds, picked, reports, logsOnly);
  const unset = picked ? there.filter((raid) => raid.guild === undefined).length : 0, lost = ofGuild.length - sumsOf.size;
  const notes = [
    unset && `${some(unset, 'raid has', 'raids have')} no guild set, so ${unset === 1 ? "it isn't" : "they aren't"} counted. `,
    needed && `${some(needed, 'raid needs', 'raids need')} a combat log and ${needed === 1 ? "isn't" : "aren't"} counted yet. The raid list shows which.`,
    lost && `${some(lost, 'raid')} couldn't be read and ${lost === 1 ? "isn't" : "aren't"} counted. Read the log or file again.`,
  ].filter(Boolean).map((text) => el('p', 'note', text));
  if (unset) {
    const set = el('button', 'plainly', 'Set them in the raid list');
    set.type = 'button';
    set.addEventListener('click', () => WDW.listUnset());
    notes[0].append(set);
  }
  if (!raids.length) {
    box.replaceChildren(...top, ...notes, el('p', 'empty', !there.length ? 'No raids here yet. Read a combat log or a report, and each raid you open is added up here.'
      : 'None of these raids came from a combat log. Untick the box above to count the ones from Warcraft Logs too.'));
    return;
  }
  const less = raids.filter((r) => lesser(r.raid)).length;
  paint(raids, WDW.PRICES, [...top], notes, [], 'Click one for its full report. Each raid counts once, from its combat log if you have opened that. Only the Barrow Deeps, Hyjal Summit and Onyxia\'s Lair count.', [
    `Gold uses ${WDW.ownPrices() ? 'your own prices' : "this page's auction prices"} for every raid, so one opened from somebody's file can cost something else here than on its own page.`,
    less && `${some(less, 'raid')} here came from Warcraft Logs, which misses some of what was used between fights.`]);
}

function heading(guild, raids) {
  shownGuild = guild;
  $('zone').textContent = 'Guild totals';
  $('zone').title = $('day').title = '';
  $('day').textContent = (guild ? `<${guild}>${raids.length ? ", " : ""}` : '') + (raids.length ? some(raids.length, 'raid') + ', ' + [...new Set([raids[0], raids.at(-1)].map((r) => day(r.raid)))].join(' to ') : '');
}
let shownGuild = '';
WDW.totalsGuild = () => shownGuild;

function howTo() {
  const a = el('a', '', 'How to fill them in');
  Object.assign(a, { href: 'about.html#guild', target: '_blank', rel: 'noopener noreferrer' });
  return a;
}

// In a file, what it holds is all there is.
function drawFile() {
  const { guild, raids, husks, prices } = WDW.fileTotals;
  heading(guild, raids);
  const missing = husks.length ? [el('p', 'missing', el('b', '', `These totals cover ${some(raids.length, 'raid')} of ${raids.length + husks.length}.`),
    ` The other ${husks.length === 1 ? 'one is' : `${husks.length} are`} only on Warcraft Logs, which doesn't let its data be passed on. ${husks.length === 1 ? 'It is' : 'They are'} listed at the bottom, with links. `, howTo())] : [];
  paint(raids, { ...WDW.PRICES, ...prices }, missing, [], husks.length ? [WDW.section(`Only on Warcraft Logs (${husks.length})`,
    'Not in the totals until somebody adds a combat log. Got one? Press Options, then Add to my raids, and read your log on the site. Then save the guild totals there and pass that file on.', ...[...husks].reverse().map(huskRow))] : [],
  'Each of these was made from a combat log. Click one for its full report.', [WDW.ownPrices() ? 'Gold uses your own prices, and those of whoever shared this for anything they lack.' : 'Gold uses the prices of whoever shared this.']);
}

// The page: `raids` added up at `prices`, with `top` and `notes` around the total and `after` at the end.
function paint(raids, prices, top, notes, after, counting, words) {
  const box = $('guild'), sum = together(raids, prices), total = el('div', 'total'), gone = el('div', 'gone');
  sum.tallyOf = (who, copper) => [hourly(sum, who, copper), tally(sum, raids, who)];
  sum.averageOf = (who, copper) => {
    const n = sum.people[who].at.size;
    return el('div', 'row average', el('div', 'label', 'Average'), el('div', 'cost', WDW.money(copper / n)), el('div', '', `a raid, over ${some(n, 'raid')}`));
  };
  const { parts, unknown } = WDW.reportParts(sum, total, gone, 'Bosses');
  shorten(parts[1]);
  parts[1].querySelector('.card')?.before(columns());
  const list = WDW.section('Raids counted', counting, ...[...raids].reverse().map((r) => raidRow(r, sum.prices)));
  list.classList.add('listed');
  box.replaceChildren(waysIn(raids, list), ...top, el('div', 'totals', total, gone), ...notes, ...parts, list,
    ...after, el('p', 'note', [...words, unknown.length && `No price is known for ${unknown.join(', ')}, so the gold leaves them out.`].filter(Boolean).join(' ')));
}

WDW.totalsOpen = () => document.body.classList.contains('whole');
WDW.drawTotals = draw;

// Adds what is in somebody's file of guild totals (`WDW.unpackGuild`) to the raids kept here.
// `onRaid(i, all)` comes before each raid. Returns how many were
// { added, had, needed }: `had` are the ones already here from a combat log.
WDW.takeGuildFile = async function (file, onRaid = () => {}) {
  const out = { added: 0, had: 0, needed: 0 };
  if (!file || !Array.isArray(file.raids) || !Array.isArray(file.husks)) throw new Error('not totals');
  const all = [...file.raids, ...(file.extras || [])];
  // Looked through before any is kept, so that a damaged file adds nothing.
  for (const { raid, sums } of all) {
    // The first files didn't have the times of the pulls, which tell raids apart.
    if (!Number.isFinite(raid.at) || typeof raid.zone !== 'string' || !sums.pulls.length || !sums.pulls.every((p) => Number.isFinite(p.at))) throw new Error('not a raid');
  }
  for (const [i, { raid, sums }] of all.entries()) {
    // A second log of a raid that is counted already.
    const isExtra = i >= file.raids.length;
    if (WDW.isDungeon({ zone: raid.zone, pulls: sums.pulls.map((p) => [p.enc]) })) continue;
    const { text, ...rest } = sums, copies = await WDW.copiesOf({ zone: raid.zone, pulls: sums.pulls.map((p) => [p.enc, p.at]), people: Object.keys(sums.classes) });
    const packed = file.packs[i];
    // One here without its fights gives way to one with them, and one an older page read to one from a
    // newer (READINGS in fights.js).
    const reading = packed && copies.some((c) => c.old) ? WDW.readingOf((await WDW.unpackRaid(packed)).result) : 0;
    if (copies.some((c) => c.all && c.raid.kind !== 'link' && surely(c.raid) && !(packed && (c.raid.brief || (c.old && c.raid.reading < reading))))) { if (!isExtra) out.had++; continue; }
    onRaid(i, all.length);
    const result = packed ? (await WDW.unpackRaid(packed)).result : { ...rest, zone: raid.zone, at: raid.at, prices: file.prices };
    result.label = WDW.labelIn(raid);
    await WDW.keepRaid('file', result, packed ? packed.slice() : await WDW.packRaid(result, '', null, typeof text === 'string' ? text : ''));
    if (!isExtra) out.added++;
  }
  out.needed = await WDW.keepNeeded(file.husks.filter(({ raid }) => Number.isFinite(raid.at) && typeof raid.zone === 'string').map(({ raid, codes }) => ({ ...WDW.labelIn(raid), zone: raid.zone, at: raid.at,
    codes })));
  // The totals open on that guild.
  if (typeof file.guild === 'string') remember(PICKED, file.guild);
  return out;
};

// Saves the totals on the screen as a file. Returns why not, or nothing if it did.
WDW.saveGuild = async function () {
  const made = forFile && await forFile(), data = made && made.data;
  if (!data) return 'Still adding up. Try again';
  if (!data.raids.length) return 'Needs a raid from a combat log';
  await WDW.saveTotals(data.guild ? `${data.guild} guild totals` : 'Raid totals', data, made.packs);
  return '';
};
document.addEventListener('wdw-kept', () => { if (WDW.totalsOpen()) draw(); });
})(globalThis.WDW = globalThis.WDW || {});
