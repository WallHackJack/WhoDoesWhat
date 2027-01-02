// Every raid opened here, kept in the visitor's own browser (IndexedDB) and nowhere else, so
// they can be browsed: read from a log or a Warcraft Logs report, somebody's saved file, or an
// old link. What is kept is the finished result, packed as in a saved file (save.js), not the log.
//
// One raid can be here more than once, from different sources. A new copy takes the place of
// one of the same kind if it has every pull that one had; any other stays, listed under the
// one opened last. Kept: { id, kind: log | wcl | file | link, zone, at, pulls: [[encounter,
// time, kill]], who: [names], range, opened, wcl, copper, name, guild, icon }, and the packed
// raid by the same id, with what its boss replays need, if any, beside it (`besides`; replay-tab.js). The last three are what the visitor gave it, on every copy of the raid:
// `guild` is "" for a pug, and `icon` is as in game, "mark:8", "boss:3484" or
// "icon:inv_drink_05" (RaidBrowserView.lua). Missing where not set, and `copper`, the raid's
// cost, on those not opened since the page first kept it.
//
// A saved file is a page of its own that can't reach this list, so its button opens the site
// and hands the raid over (save.js).
(function (WDW) {
'use strict';

const { el } = WDW, LISTS = 'raids', PACKS = 'packs';
const KINDS = { log: 'Combat log', wcl: 'Warcraft Logs', file: 'Shared file', link: 'Shared link', need: 'Needs a log' };
const SAME_PULL_SECONDS = 60;
WDW.kindName = (kind) => KINDS[kind];
// Made from Warcraft Logs, which knows less than the log file, however it got here.
WDW.fromReport = (result) => !!(result.codes || result.wcl);

// ---------------------------------------------------------------------------
// Keeping them
// ---------------------------------------------------------------------------

let raids = [], base = null;
// What the browser wouldn't keep is still here until the page closes.
const loose = new Map();

const answer = (request) => new Promise((done, failed) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => failed(request.error);
});
const open = () => (base = base || (async () => {
  const request = indexedDB.open('wdw', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(LISTS, { keyPath: 'id' });
    request.result.createObjectStore(PACKS);
  };
  const db = await answer(request);
  db.onversionchange = () => { db.close(); base = null; };
  return db;
})().catch((e) => { base = null; throw e; }));

// `work` gets both stores; done once it is all on the disk.
async function change(work) {
  const tx = (await open()).transaction([LISTS, PACKS], 'readwrite');
  const over = new Promise((done, failed) => { tx.oncomplete = done; tx.onabort = tx.onerror = () => failed(tx.error); });
  work(tx.objectStore(LISTS), tx.objectStore(PACKS));
  return over;
}

async function refresh() {
  let there = [];
  try { there = await answer((await open()).transaction(LISTS).objectStore(LISTS).getAll()); } catch (e) { console.warn(e); }
  raids = [...there.filter((r) => !loose.has(r.id)), ...[...loose.values()].map((l) => l.raid)];
  draw();
  document.dispatchEvent(new CustomEvent('wdw-kept'));
}

// By itself, so that opening a raid needn't wait for it.
const besides = (id) => 'replays:' + id;
async function store(raid, bytes, replays) {
  try {
    await change((lists, packs) => { lists.put(raid); packs.put(bytes, raid.id); if (replays) packs.put(replays, besides(raid.id)); });
    loose.delete(raid.id);
  } catch (e) {
    console.warn(e);
    loose.set(raid.id, { raid, bytes, replays });
  }
}
async function drop(ids) {
  for (const id of ids) loose.delete(id);
  try { await change((lists, packs) => { for (const id of ids) { lists.delete(id); packs.delete(id); packs.delete(besides(id)); } }); } catch (e) { console.warn(e); }
}
const bytesOf = async (id) => (loose.has(id) ? loose.get(id).bytes
  : answer((await open()).transaction(PACKS).objectStore(PACKS).get(id)));
// Its replays, packed (replay-tab.js), or undefined.
WDW.keptReplays = async (id) => (loose.has(id) ? loose.get(id).replays
  : answer((await open()).transaction(PACKS).objectStore(PACKS).get(besides(id))));

// ---------------------------------------------------------------------------
// Which are the same raid
// ---------------------------------------------------------------------------

const samePull = (a) => (b) => a[0] === b[0] && Math.abs(a[1] - b[1]) <= SAME_PULL_SECONDS;
// A pull in common, by mostly the same people: a guild can have two groups in at once.
// One that is only named (keepNeeded) may have neither: the same zone and first pull will do.
function sameRaid(a, b) {
  if (!a.pulls.length || !b.pulls.length) return plainName(a.zone) === plainName(b.zone) && Math.abs(a.at - b.at) <= SAME_PULL_SECONDS;
  if (!a.pulls.some((p) => b.pulls.some(samePull(p)))) return false;
  const shared = a.who.filter((name) => b.who.includes(name)).length;
  return shared * 2 >= Math.min(a.who.length, b.who.length);
}

// The id of a copy from the combat log that has every pull of this one from Warcraft Logs.
// Files and links kept before `wcl` was don't say which they are.
// The name, guild and icon in `from`, checked, since a file or link can say anything.
const LABEL = ['name', 'guild', 'icon'], MOST_LETTERS = 40;
const isIcon = (icon) => /^(mark:[1-8]|boss:\d{1,6}|icon:[a-z0-9_]{1,60})$/.test(icon);
function labelIn(from) {
  const out = {};
  const text = (value) => value.replace(/[\x00-\x1f|\s]+/g, ' ').trim().slice(0, MOST_LETTERS);
  if (from && typeof from.name === 'string' && text(from.name)) out.name = text(from.name);
  if (from && typeof from.guild === 'string') out.guild = text(from.guild);
  if (from && typeof from.icon === 'string' && isIcon(from.icon)) out.icon = from.icon;
  return out;
}
WDW.labelIn = labelIn;
const plainName = (zone) => zone.replace(/^The /, '');
// What a raid goes by, as in game: its own name, or its zone's.
WDW.raidName = (result) => (labelIn(result.label).name || plainName(result.zone));
WDW.isKept = (id) => raids.some((r) => r.id === id);
WDW.keptLabel = (id) => labelIn(raids.find((r) => r.id === id));

WDW.isWcl = (raid) => lesser(raid);
const lesser = (raid) => raid.wcl ?? raid.kind === 'wcl', surely = (raid) => raid.wcl === false || raid.kind === 'log';
WDW.betterCopy = function (id) {
  const raid = raids.find((r) => r.id === id);
  if (!raid || !lesser(raid)) return null;
  const better = raids.filter((r) => surely(r) && !r.brief && sameRaid(r, raid) && raid.pulls.every((p) => r.pulls.some(samePull(p))));
  return better.length ? better.sort((a, b) => b.opened - a.opened)[0].id : null;
};

// The id of a copy that already has all of `pulls` ([encounter, time]) by these `people`, or null.
// The combat log's comes first. An old link has only the consumables, so that isn't one.
WDW.haveRaid = async function (pulls, people) {
  await refresh();
  const raid = { pulls, who: people.map(WDW.displayName) };
  const have = raids.filter((r) => r.kind !== 'link' && r.kind !== 'need' && !r.brief && !(isOld(r) && !surely(r)) && sameRaid(r, raid) && pulls.every((p) => r.pulls.some(samePull(p))));
  return have.length ? have.sort((a, b) => surely(b) - surely(a) || b.opened - a.opened)[0].id : null;
};

// The id of the copy an address means ({ zone, at, boss, who }, address.js), or null. Somebody else's
// log can begin later or end earlier: any pull that is told will do, or else the only raid there that
// night. Of several, one with that raider in it comes first, then a full one from a combat log.
const SAME_NIGHT = 3 * 3600;
WDW.findRaid = async function ({ zone, at, boss, who }) {
  await refresh();
  const real = raids.filter((r) => r.kind !== 'need'), there = real.filter((r) => plainName(r.zone).replace(/-/g, ' ') === zone), name = who.replace(/\.\w+$/, '');
  let found = boss ? real.filter((r) => r.pulls.some(samePull([boss.enc, boss.at]))) : [];
  if (!found.length) found = there.filter((r) => Math.abs(r.at - at) <= SAME_PULL_SECONDS || r.pulls.some((p) => Math.abs(p[1] - at) <= SAME_PULL_SECONDS));
  if (!found.length) {
    found = there.filter((r) => Math.abs(r.at - at) <= SAME_NIGHT);
    if (found.some((r) => !sameRaid(r, found[0]))) return null;
  }
  const has = (r) => r.who.some((n) => n === name || n.split(' ')[0] === name), full = (r) => (surely(r) && !r.brief ? 2 : r.brief || r.kind === 'link' ? 0 : 1);
  return found.length ? found.sort((a, b) => has(b) - has(a) || full(b) - full(a) || b.opened - a.opened)[0].id : null;
};

// The copies in the list of a raid { zone, pulls: [[encounter, time]], people }, best first:
// { id, raid, wcl, sure, all, more }. `sure` is a full one from a combat log, `all` one with every
// one of its pulls, `more` one with others too.
WDW.copiesOf = async function (one) {
  await refresh();
  const mine = asKept(one);
  for (const group of grouped()) if (group.some((r) => sameRaid(r, mine))) return group.filter((r) => sameRaid(r, mine)).map((r) => ({
    id: r.id, raid: r, wcl: r.kind === 'wcl', old: isOld(r), sure: surely(r) && !r.brief && r.kind !== 'link', ...comparing(mine, r) }));
  return [];
};
const asKept = ({ zone, pulls, people }) => ({ zone, at: pulls.length ? pulls[0][1] : 0, pulls, who: people.map(WDW.displayName) });
const comparing = (mine, r) => ({ all: mine.pulls.every((p) => r.pulls.some(samePull(p))), more: r.pulls.some((p) => !mine.pulls.some(samePull(p))) });
// The same for two that needn't be in the list: null if they aren't one raid.
WDW.compareRaids = (a, b) => (sameRaid(asKept(a), asKept(b)) ? comparing(asKept(a), asKept(b)) : null);
// The guild at least half these people have raided with, going by the raids that have one, or
// undefined.
WDW.guessGuild = function (people) {
  const who = people.map(WDW.displayName), known = new Map();
  for (const raid of raids) if (raid.guild) {
    if (!known.has(raid.guild)) known.set(raid.guild, new Set());
    for (const name of raid.who) known.get(raid.guild).add(name);
  }
  const share = (guild) => who.filter((name) => known.get(guild).has(name)).length;
  const best = [...known.keys()].sort((a, b) => share(b) - share(a))[0];
  return best && share(best) * 2 >= who.length ? best : undefined;
};
WDW.keptGuilds = () => guilds();
WDW.dropRaids = async (ids) => { await drop(ids); await refresh(); };
// How many raids there are with nothing better than Warcraft Logs.
WDW.lesserRaids = () => grouped().filter((g) => !WDW.isDungeon(g[0]) && g.every(lesser)).length;

// Read by an older page, so that it lacks what this one shows (READINGS in fights.js). Those that
// came without their fights aren't asked.
const isOld = (raid) => raid.kind !== 'need' && raid.kind !== 'link' && !raid.brief && raid.reading !== undefined && WDW.isBehind(raid.reading, lesser(raid), raid.pulls.map((p) => p[0]));
WDW.isOldRaid = isOld;
// Raids kept before they said which reading made them. The first was live from this time, so the ones
// opened since have to be looked into, one by one.
const FIRST_READING = Date.parse('2026-12-31T03:37:00Z');
async function settleReadings() {
  let changed = false;
  for (const raid of [...raids]) {
    if (raid.reading !== undefined || raid.brief || raid.kind === 'need' || raid.kind === 'link') continue;
    let reading = 0;
    if (raid.opened >= FIRST_READING) try { reading = WDW.readingOf((await WDW.unpackRaid(await bytesOf(raid.id))).result); } catch (e) { console.warn(e); }
    const now = raids.find((r) => r.id === raid.id);
    if (now) { await amend(now, { reading }); changed = true; }
  }
  if (changed) await refresh();
}

// Keeps a raid and returns its id. `range` says which part of a log it is, and `replays` are its
// packed replays, if it has any.
WDW.keepRaid = async function (kind, result, bytes, range = '', replays = undefined) {
  // A link doesn't say when its later pulls were.
  const raid = { id: crypto.randomUUID(), kind, range, zone: result.zone, at: result.at, opened: Date.now(), wcl: WDW.fromReport(result),
    pulls: result.pulls.map((p, i) => [p.enc, p.at ?? (i ? null : result.at), p.kill]).filter((p) => p[1] !== null),
    kills: result.pulls.filter((p) => p.kill).length, wipes: result.pulls.filter((p) => !p.kill).length,
    who: Object.keys(result.classes).map(WDW.displayName), copper: WDW.raidCost(result) };
  // Nothing of the fights in it, as in a guild's file or an old link.
  if (!result.pulls.some((p) => p.detail)) raid.brief = true; else raid.reading = WDW.readingOf(result);
  await refresh();
  // Its other copies' name beats the one it came with.
  const kin = raids.filter((r) => sameRaid(r, raid));
  Object.assign(raid, result.guild ? labelIn({ guild: result.guild }) : {}, labelIn(result.label), ...kin.map(labelIn));
  // One that only now has a guild gives it to the others.
  for (const r of kin) if (LABEL.some((key) => r[key] !== raid[key])) await amend(r, labelIn(raid));
  const over = (r) => r.pulls.every((p) => raid.pulls.some(samePull(p)));
  const old = kin.filter((r) => r.kind === 'need' || (over(r) && (raid.brief ? r.kind === kind && r.brief : r.kind === kind || ((r.brief || (isOld(r) && surely(raid) >= surely(r))) && (surely(raid) || !r.brief))) && !(r.reading > (raid.reading || 0))));
  await store(raid, bytes, replays);
  await drop(old.map((r) => r.id));
  await refresh();
  // Asks the browser not to throw them out when space runs low. Firefox would put a question.
  if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});
  return raid.id;
};

// Raids that somebody's guild file only names, for whoever has their logs: entries of kind "need",
// without a report, which go once a copy of the raid is kept. `list` is
// [{ zone, at, name, guild, icon, codes, pulls: [[encounter, time, killed]], who }], `at` its first
// pull and `codes` its Warcraft Logs reports; the last three needn't be there. Returns how many
// are new.
WDW.keepNeeded = async function (list) {
  await refresh();
  let count = 0;
  const number = (n) => typeof n === 'number' && Number.isFinite(n), word = (s) => typeof s === 'string' && s.length < 80;
  for (const from of Array.isArray(list) ? list : []) {
    if (!from || !word(from.zone) || !number(from.at)) continue;
    const listOf = (what) => (Array.isArray(what) ? what : []);
    const pulls = listOf(from.pulls).filter((p) => Array.isArray(p) && number(p[0]) && number(p[1])).slice(0, 300).map((p) => [p[0], p[1], !!p[2]]);
    const raid = { id: crypto.randomUUID(), kind: 'need', range: '', zone: from.zone, at: from.at, opened: 0, wcl: true, pulls,
      kills: pulls.filter((p) => p[2]).length, wipes: pulls.filter((p) => !p[2]).length, who: listOf(from.who).filter(word).slice(0, 100), copper: 0,
      codes: listOf(from.codes).filter((c) => typeof c === 'string' && /^(a:)?[A-Za-z0-9]{16}$/.test(c)).slice(0, 10), ...labelIn(from) };
    // One here by name alone can still learn who was there.
    const had = raids.filter((r) => sameRaid(r, raid));
    for (const r of had) if (r.kind === 'need' && !r.who.length && raid.who.length) await amend(r, { who: raid.who });
    if (WDW.isDungeon(raid) || had.length) continue;
    try { await change((lists) => lists.put(raid)); } catch (e) { console.warn(e); loose.set(raid.id, { raid, bytes: null }); }
    raids.push(raid);
    count++;
  }
  await refresh();
  return count;
};

// Changes a kept raid's record.
async function amend(raid, changes) {
  for (const key of Object.keys(changes)) if (changes[key] === undefined) delete raid[key]; else raid[key] = changes[key];
  if (!loose.has(raid.id)) await change((lists) => lists.put(raid)).catch((e) => console.warn(e));
}
// Names a raid, every copy of it; what `label` lacks goes back to unset.
async function name(id, label) {
  await refresh();
  const group = grouped().find((g) => g.some((r) => r.id === id));
  const clean = labelIn(label);
  if (group && clean.name === plainName(group[0].zone)) delete clean.name;
  for (const raid of group || []) await amend(raid, { name: undefined, guild: undefined, icon: undefined, ...clean });
  await refresh();
}
// What was found out about one by opening it.
WDW.pricedRaid = async (id, copper) => {
  const raid = raids.find((r) => r.id === id);
  if (raid && raid.copper !== copper) { await amend(raid, { copper }); draw(); }
};
// Who was in one and what as (`rosterOf` in tempo.js), and the codes of its Warcraft Logs reports:
// { roster, codes }, worked out once and kept with it. Empty where that can't be told.
WDW.factsOf = async function (id) {
  const raid = raids.find((r) => r.id === id);
  if (!raid || raid.kind === 'need') return { roster: [], codes: (raid && raid.codes) || [] };
  if (!raid.roster || !raid.codes) {
    let roster = [], codes = [];
    try {
      const { result, importText } = await WDW.unpackRaid(await bytesOf(id));
      roster = WDW.rosterOf(result);
      codes = lesser(raid) ? await WDW.codesIn(result, importText) : [];
    } catch (e) { console.warn(e); }
    await amend(raid, { roster, codes });
  }
  return raid;
};
WDW.keptBytes = bytesOf;
// Every raid once, as its copies, the best first.
WDW.keptGroups = () => grouped();
WDW.keptIcon = (raid, size) => iconOf(raid, size);

// { raid, bytes } of one, now the last opened, or null if it has gone.
WDW.takeRaid = async function (id) {
  await refresh();
  const raid = raids.find((r) => r.id === id), bytes = raid && await bytesOf(id).catch(() => null);
  if (!bytes) return null;
  raid.opened = Date.now();
  if (!loose.has(id)) await change((lists) => lists.put(raid)).catch((e) => console.warn(e));
  draw();
  return { raid, bytes };
};

// ---------------------------------------------------------------------------
// The list: every raid's on a page of its own, and a guild's on its Raids tab (totals.js)
// ---------------------------------------------------------------------------

const ofGuild = el('div', 'kept'), places = [document.getElementById('kept-here'), ofGuild];
// The same list for the guild's page: only its raids, or everybody's without one. No dungeons, as they don't count there.
// `asks`: what else goes in the box over it (`asking` in totals.js).
let itsGuild = '', itsAsks = [];
WDW.guildList = (guild, asks = []) => { if (itsGuild !== guild) its.text = ''; itsGuild = guild; itsAsks = asks; draw(); return ofGuild; };
let current = null, removed = null;
WDW.markRaid = (id) => { current = id; draw(); };

// The copies of each raid, the last opened first, but one from Warcraft Logs after the combat
// log's; the latest raid on top.
function grouped() {
  const groups = [];
  for (const raid of [...raids].sort((a, b) => b.opened - a.opened)) {
    const mine = groups.filter((g) => g.some((r) => sameRaid(r, raid)));
    if (!mine.length) { groups.push([raid]); continue; }
    mine[0].push(raid, ...mine.slice(1).flat());
    for (const g of mine.slice(1)) groups.splice(groups.indexOf(g), 1);
  }
  for (const g of groups) {
    const after = new Map(g.map((r) => [r, r.brief ? 2 : WDW.betterCopy(r.id) ? 1 : isOld(r) ? 0.5 : 0]));
    g.sort((a, b) => after.get(a) - after.get(b) || b.opened - a.opened);
  }
  return groups.sort((a, b) => b[0].at - a[0].at);
}

// Short, so it fits its column: the weekday and year show on hover.
const day = (raid) => new Date(raid.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' });
const time = (raid) => new Date(raid.at * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const some = (n, one, more) => (n ? [`${n} ${n > 1 ? more : one}`] : []);
const outcome = (raid) => [...some(raid.kills, 'kill', 'kills'), ...some(raid.wipes, 'wipe', 'wipes')].join(', ');
const nameOf = (raid) => raid.name || plainName(raid.zone);
const guildText = (guild) => (guild ? `<${guild}>` : guild === '' ? 'Pug' : '');

function button(className, act, ...inside) {
  const b = el('button', className, ...inside);
  b.type = 'button';
  b.addEventListener('click', act);
  return b;
}
function removing(list, name) {
  const b = button('kept-drop', async () => {
    const packs = await Promise.all(list.map(async (raid) => [raid, await bytesOf(raid.id).catch(() => null), await WDW.keptReplays(raid.id).catch(() => undefined)]));
    removed = { name, packs };
    await drop(list.map((raid) => raid.id));
    await refresh();
  }, '×');
  b.title = 'Remove from this list';
  b.setAttribute('aria-label', `Remove ${name} from this list`);
  return b;
}

// A raid's icon: the one it was given, or the face of its last boss.
function iconOf(raid, size) {
  const [kind, value] = (raid.icon || '').split(':');
  if (kind === 'mark' || kind === 'icon') {
    const img = WDW.picture(kind === 'mark' ? '' : value, '', size);
    if (kind === 'mark') img.src = `art/marks/${value}.webp`;
    return el('div', 'face', img);
  }
  const last = raid.pulls.findLast((p) => p[2]) || raid.pulls.at(-1);
  return WDW.faceOf(kind === 'boss' ? +value : last ? last[0] : WDW.lastBoss(raid.zone));
}

// The guilds in the list, the one with the most raids first.
function guilds() {
  const count = new Map();
  for (const [top] of grouped()) if (top.guild) count.set(top.guild, (count.get(top.guild) || 0) + 1);
  return [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
}

// Links to the reports a raid is in on Warcraft Logs, [] without any.
WDW.reportLinks = (codes = [], text = 'Warcraft Logs') => codes.map((code, i) => {
  const link = el('a', 'on-wcl', codes.length > 1 ? `${text} ${i + 1}` : text);
  Object.assign(link, { href: `https://forever.warcraftlogs.com/reports/${code}`, target: '_blank', rel: 'noopener', title: "This raid's report on Warcraft Logs" });
  return link;
});
const cell = (name, text) => el('span', 'kept-' + name, text);
function groupBox(group, ours) {
  const [top, ...rest] = group, name = `${nameOf(top)}, ${day(top)}`;
  // One that lacks its log asks for that instead.
  const need = top.kind === 'need', act = () => (need ? document.getElementById('many').click() : WDW.openKept(top.id));
  const opens = button('kept-open', act), edits = button('kept-edit quiet', () => edit(top), 'Edit');
  opens.setAttribute('aria-label', need ? `Add the log of ${name}` : `Open ${name}`);
  if (need) opens.title = 'Nobody has added this raid\'s combat log yet. If you have it, press to choose it.';
  edits.setAttribute('aria-label', `Edit ${name}`);
  // A raid without a guild gets one with a click, as in game.
  const guild = el('span', 'kept-guild' + (top.guild && top.guild === ours ? ' ours' : ''), guildText(top.guild));
  if (top.guild === undefined && ours) guild.append(button('quiet', () => setGuild(top, ours), 'Ours'), button('quiet', () => setGuild(top, ''), 'Pug'));
  if (top.guild === undefined && ours) guild.firstChild.title = `Set this raid's guild to <${ours}>`;
  // How hard it was that day (nerfs.js).
  const version = el('span', 'kept-version'), nerfs = WDW.raidVersion(top);
  if (nerfs) { version.append(el('span', 'nerfs', nerfs.label)); WDW.tip(version.firstChild, nerfs.tip); }
  const when = cell('day', day(top));
  when.title = new Date(top.at * 1000).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
  // The zone if the name isn't that, and where it came from. Warcraft Logs gets a sign by the name.
  const zone = top.name && plainName(top.zone), from = top.kind !== 'wcl' && KINDS[top.kind];
  const under = (top.kind === 'need' ? [from, !(top.codes || []).length && zone] : [zone, from]).filter(Boolean).join(' · ');
  const title = el('span', 'kept-title', el('b', '', nameOf(top)));
  if ((lesser(top) || isOld(top)) && !need) {
    const sign = el('img', 'lesser'), less = "Some consumables are missing, and a few grades can be off. The raid's own combat log is better.";
    Object.assign(sign, { src: 'art/ui/warning.webp', width: 16, height: 16 });
    WDW.tip(sign, !isOld(top) ? { name: 'Made from Warcraft Logs', about: less }
      : { name: 'Needs reimport', about: `Read by an older version of this site, so parts of it are crossed out. ${surely(top) ? 'Mass import its log' : 'Read its log or report again'} to fill them in.${lesser(top) ? `\n\nMade from Warcraft Logs: ${less.charAt(0).toLowerCase() + less.slice(1)}` : ''}` });
    title.append(sign);
  }
  const box = el('li', group.some((r) => r.id === current) ? 'on' : '', opens, iconOf(top, 36), when,
    el('span', 'kept-name', title, ...(under ? [el('small', need ? 'need' : '', under, ...(need ? WDW.reportLinks(top.codes, 'Report').flatMap((link) => [' · ', link]) : []))] : [])), guild, version,
    cell('kills', top.kills || ''), cell('wipes', top.wipes || ''), cell('who', top.who.length || ''),
    el('span', 'kept-gold', ...(top.copper ? [WDW.money(top.copper)] : [])), edits, removing(group, name));
  for (const [part, words] of [['kills', some(top.kills, 'kill', 'kills')], ['wipes', some(top.wipes, 'wipe', 'wipes')], ['who', some(top.who.length, 'raider', 'raiders')]]) box.querySelector('.kept-' + part).title = words.join('');
  // What has a tooltip lies over the button that opens the raid. A tap on the sign or the version only explains it.
  box.addEventListener('click', (e) => { if (!e.target.closest('button, a') && !(e.pointerType === 'touch' && e.target.closest('.lesser, .nerfs'))) act(); });
  if (rest.length) box.append(el('div', 'kept-also', 'Also kept:', ...rest.map((raid) => el('span', '',
    button('', () => WDW.openKept(raid.id), `${KINDS[raid.kind]}, ${raid.pulls.length > 1 || raid.kind !== 'link' ? outcome(raid) : `${day(raid)}, ${time(raid)}`}`),
    removing([raid], `the ${KINDS[raid.kind]} copy of ${name}`)))));
  return box;
}
const setGuild = (raid, guild) => name(raid.id, { ...labelIn(raid), guild });
// The guild of those that have none set.
WDW.markGuild = async function (ids, guild) {
  if (guild) for (const raid of raids.filter((r) => ids.includes(r.id) && r.guild === undefined)) await setGuild(raid, guild);
};

// What both lists are narrowed to: words, a guild ("=Name", "pug", "unset" or "" for all), and
// whether dungeons are in (`WDW.isDungeon` in bosses.js).
const want = { text: '', guild: '', dungeons: false }, its = { text: '', dungeons: false };
// For what leads to the list from elsewhere.
WDW.narrowList = (guild) => { Object.assign(want, { guild, text: '' }); draw(); };
// The raids without a guild.
WDW.listUnset = () => WDW.toRaids('unset');
function wanted([top], anywhere, want) {
  if (!want.dungeons && WDW.isDungeon(top) && !anywhere) return false;
  if (want.guild && (want.guild === 'pug' ? top.guild !== '' : want.guild === 'unset' ? top.guild !== undefined : '=' + top.guild !== want.guild)) return false;
  const all = [nameOf(top), top.zone, day(top), guildText(top.guild)].join('\n').toLowerCase();
  return want.text.toLowerCase().split(/\s+/).every((word) => all.includes(word));
}

// Drawn once, so that typing in the search isn't cut off by the list changing.
function build(place) {
  const mine = place === ofGuild ? its : want;
  const search = el('input'), guild = el('select'), dungeons = el('input');
  Object.assign(search, { type: 'text', placeholder: place === ofGuild ? 'Search name or zone' : 'Search name, zone or guild', autocomplete: 'off', spellcheck: false });
  search.setAttribute('aria-label', 'Search your raids');
  search.addEventListener('input', () => { mine.text = search.value.trim(); draw(); });
  guild.setAttribute('aria-label', 'Guild');
  guild.addEventListener('change', () => { want.guild = guild.value; draw(); });
  dungeons.type = 'checkbox';
  dungeons.addEventListener('change', () => { want.dungeons = dungeons.checked; draw(); });
  const box = el('label', 'kept-dungeons', dungeons, 'Dungeons');
  box.title = "Also show everything that isn't the Barrow Deeps, Hyjal Summit or Onyxia's Lair";
  const head = el('div', 'kept-head', ...['', 'Date', 'Raid', 'Guild', 'Version', 'Kills', 'Wipes', 'Raiders', 'Total', ''].map((text) => el('span', '', text)));
  const parts = { count: el('p', 'note'), search, guild, dungeons, box, head, old: el('div'), list: el('ul'), rest: el('div', 'kept-rest') };
  const top = el('div', 'kept-top', ...(place === ofGuild ? [WDW.addRaidsButton()] : [el('h2', '', 'Your raids')]), parts.count, box, guild, search);
  // The guild's page has its name and how many raids above already.
  place.replaceChildren(...(place === ofGuild ? [parts.old, top] : [top, parts.old]), head, parts.list, parts.rest);
  return parts;
}
const built = new Map();

// The places to read from (app.js) open under the guild's name.
WDW.addRaidsButton = (text = 'Add raids') => { const b = el('button', 'quiet adds', text); b.type = 'button'; b.title = 'From combat logs, Warcraft Logs reports, or a file somebody sent you'; b.addEventListener('click', () => document.getElementById('new').click()); return b; };
// One box for all that asks for something: the rows of `asking` (totals.js) and `askReimport`. The plain line alone is no warning, so it gets none.
WDW.askBox = function (rows) {
  const plain = (row) => row.matches('.asking-not');
  if (rows.every(plain)) return rows;
  // It never leads the box either.
  return [el('div', 'asking', ...(plain(rows[0]) ? [...rows.slice(1), rows[0]] : rows))];
};
// Those an older version of the page read, with a way to read them all again: their logs, or their reports.
const outdated = (groups) => askReimport(groups.map(([top]) => top).filter(isOld));
const askReimport = WDW.askReimport = function (old) {
  const logs = old.filter(surely), n = old.length;
  if (!n) return [];
  const press = (text, title, act) => { const b = button('', act, text); b.title = title; return b; };
  const say = el('p', '', el('b', '', `${n} ${n > 1 ? 'raids need' : 'raid needs'} reimport.`), ` An older version of this site read ${n > 1 ? 'them' : 'it'}, so parts are crossed out.`);
  return [el('div', 'ask-row', say,
    ...(logs.length ? [press('Mass reimport', 'Choose your combat logs, all at once. You see which of these raids are in them, and pick what to read again.', () => document.getElementById('many').click())] : []),
    ...(logs.length < n ? [press('Read reports again', 'Reads the ones from Warcraft Logs from their reports again.', async (e) => {
      e.target.disabled = true;
      const codes = [];
      for (const raid of old) if (!surely(raid)) codes.push(...(await WDW.factsOf(raid.id)).codes);
      e.target.disabled = false;
      WDW.reading.again([...new Set(codes)]);
    })] : []))];
};

function draw() {
  const every = grouped(), names = guilds(), ours = (WDW.myGuild && WDW.myGuild()) || names[0];
  if (want.guild.startsWith('=') && !names.includes(want.guild.slice(1))) want.guild = '';
  for (const place of places) {
    const here = place === ofGuild, groups = here ? every.filter(([top]) => !WDW.isDungeon(top) && (!itsGuild || top.guild === itsGuild)) : every;
    // Nothing but dungeons: hiding them would only puzzle.
    const anyDungeon = groups.some(([top]) => WDW.isDungeon(top)), only = groups.every(([top]) => WDW.isDungeon(top));
    const mine = here ? its : want, rows = groups.filter((g) => wanted(g, only, mine));
    if (!built.has(place)) built.set(place, build(place));
    const { count, search, guild, dungeons, box, old, head, list, rest } = built.get(place);
    place.hidden = false;
    count.textContent = rows.length && !(here && rows.length === groups.length) ? some(rows.length, 'raid', 'raids').join('') : '';
    search.hidden = !groups.length;
    guild.hidden = here || !groups.length;
    if (search !== document.activeElement) search.value = mine.text;
    guild.replaceChildren(new Option('Every guild', ''), ...names.map((n) => new Option(guildText(n), '=' + n)), new Option('Pugs', 'pug'), new Option('No guild set', 'unset'));
    guild.value = want.guild;
    dungeons.checked = want.dungeons;
    box.hidden = !anyDungeon || only;
    head.hidden = !rows.length;
    old.replaceChildren(...WDW.askBox(here ? [...itsAsks, ...outdated(groups)] : outdated(rows)));
    list.replaceChildren(...rows.map((g) => groupBox(g, ours)));
    rest.replaceChildren(...(groups.length && !rows.length ? [el('p', 'note', 'No raid matches that.')] : groups.length || removed ? [] : [el('p', '', 'No raids here yet. Press New import at the top to read a combat log or a report.')]));
    if (removed) rest.append(el('p', 'note kept-undo', `Removed ${removed.name}. `, button('', async () => {
      const { packs } = removed;
      removed = null;
      for (const [raid, bytes, replays] of packs) if (bytes) await store(raid, bytes, replays);
      await refresh();
    }, 'Undo')));
    rest.append(el('p', 'note', loose.size ? "This browser won't let the page keep raids, so these go when you close it."
      : 'Every raid you open is kept here, in this browser only. Opening the same raid again replaces it.'));
  }
}

// ---------------------------------------------------------------------------
// The raid editor, as in game: its name, its guild and its icon
// ---------------------------------------------------------------------------

// Those of the game's icons that the site has. WhoDoesWhat shows any it is given.
const ICONS = ['inv_misc_bone_humanskull_01', 'spell_shadow_deathcoil', 'spell_shadow_metamorphosis', 'spell_fire_fire', 'spell_fire_selfdestruct',
  'spell_frost_frostbolt02', 'spell_nature_lightning', 'spell_nature_starfall', 'spell_holy_holybolt', 'ability_stealth', 'ability_warrior_savageblow', 'ability_racial_bearform',
  'inv_misc_monsterhead_04', 'inv_misc_herb_blacklotus', 'inv_potion_54', 'inv_drink_05', 'inv_misc_bomb_05', 'inv_misc_fish_11'];
const $ = (id) => document.getElementById(id), OTHER = '+';

function edit(raid) {
  const dialog = $('edit-raid'), pick = $('edit-guild'), other = $('edit-other');
  let icon = raid.icon;
  $('edit-of').textContent = `${plainName(raid.zone)}, ${day(raid)}`;
  $('edit-name').value = raid.name || '';
  $('edit-name').placeholder = plainName(raid.zone);
  pick.replaceChildren(new Option('Not set', ''), ...guilds().map((n) => new Option(guildText(n), '=' + n)), new Option('Pug', 'pug'), new Option('Another guild…', OTHER));
  pick.value = raid.guild ? '=' + raid.guild : raid.guild === '' ? 'pug' : '';
  other.value = '';
  other.hidden = true;
  pick.onchange = () => { other.hidden = pick.value !== OTHER; if (!other.hidden) other.focus(); };
  const bosses = [...new Set(raid.pulls.map((p) => p[0]))].filter((enc) => WDW.bossFace(enc));
  const kinds = [[undefined, ...[8, 7, 6, 5, 4, 3, 2, 1].map((n) => 'mark:' + n)], bosses.map((enc) => 'boss:' + enc), ICONS.map((n) => 'icon:' + n)];
  // One picked in game or by somebody else stays on offer.
  if (icon && !kinds.flat().includes(icon)) kinds[2].push(icon);
  $('edit-icons').replaceChildren(...kinds.filter((kind) => kind.length).map((kind) => el('div', 'edit-kind', ...kind.map((choice) => {
    const b = button('edit-icon', () => {
      icon = choice;
      for (const one of $('edit-icons').querySelectorAll('button')) one.setAttribute('aria-pressed', one === b);
    }, choice ? iconOf({ icon: choice, pulls: [] }, 32) : el('span', '', 'None'));
    b.setAttribute('aria-pressed', choice === icon);
    b.setAttribute('aria-label', choice ? choice.replace(':', ' ').replaceAll('_', ' ') : 'No icon');
    return b;
  }))));
  $('edit-form').onsubmit = async (e) => {
    e.preventDefault();
    const typed = other.value.trim().replace(/^<(.*)>$/, '$1').trim();
    const guild = pick.value === 'pug' ? '' : pick.value === OTHER ? typed || undefined : pick.value ? pick.value.slice(1) : undefined;
    dialog.close();
    await name(raid.id, { name: $('edit-name').value, guild, icon });
  };
  $('edit-cancel').onclick = () => dialog.close();
  dialog.showModal();
}

// Another tab may have opened some.
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
// Resolves once the list has been read.
const first = refresh();
first.then(settleReadings).catch((e) => console.warn(e));
WDW.keptReady = () => first;
})(globalThis.WDW = globalThis.WDW || {});
