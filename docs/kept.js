// Every raid opened here, kept in the visitor's own browser (IndexedDB) and nowhere else, so
// they can be browsed: read from a log or a Warcraft Logs report, somebody's saved file, or an
// old link. What is kept is the finished result, packed as in a saved file (save.js), not the log.
//
// One raid can be here more than once, from different sources. A new copy takes the place of
// one of the same kind if it has every pull that one had; any other stays, listed under the
// one opened last. Kept: { id, kind: log | wcl | file | link, zone, at, pulls: [[encounter,
// time, kill]], who: [names], range, opened, wcl, copper, name, guild, icon }, and the packed
// raid by the same id. The last three are what the visitor gave it, on every copy of the raid:
// `guild` is "" for a pug, and `icon` is as in game, "mark:8", "boss:3484" or
// "icon:inv_drink_05" (RaidBrowserView.lua). Missing where not set, and `copper`, the raid's
// cost, on those not opened since the page first kept it.
//
// A saved file is a page of its own that can't reach this list, so its button opens the site
// and hands the raid over (`sendRaid`, `receiveRaid`).
(function (WDW) {
'use strict';

const { el } = WDW, LISTS = 'raids', PACKS = 'packs';
const KINDS = { log: 'Combat log', wcl: 'Warcraft Logs', file: 'Shared file', link: 'Shared link' };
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

async function store(raid, bytes) {
  try {
    await change((lists, packs) => { lists.put(raid); packs.put(bytes, raid.id); });
    loose.delete(raid.id);
  } catch (e) {
    console.warn(e);
    loose.set(raid.id, { raid, bytes });
  }
}
async function drop(ids) {
  for (const id of ids) loose.delete(id);
  try { await change((lists, packs) => { for (const id of ids) { lists.delete(id); packs.delete(id); } }); } catch (e) { console.warn(e); }
}
const bytesOf = async (id) => (loose.has(id) ? loose.get(id).bytes
  : answer((await open()).transaction(PACKS).objectStore(PACKS).get(id)));

// ---------------------------------------------------------------------------
// Which are the same raid
// ---------------------------------------------------------------------------

const samePull = (a) => (b) => a[0] === b[0] && Math.abs(a[1] - b[1]) <= SAME_PULL_SECONDS;
// A pull in common, by mostly the same people: a guild can have two groups in at once.
function sameRaid(a, b) {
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

const lesser = (raid) => raid.wcl ?? raid.kind === 'wcl', surely = (raid) => raid.wcl === false || raid.kind === 'log';
WDW.betterCopy = function (id) {
  const raid = raids.find((r) => r.id === id);
  if (!raid || !lesser(raid)) return null;
  const better = raids.filter((r) => surely(r) && sameRaid(r, raid) && raid.pulls.every((p) => r.pulls.some(samePull(p))));
  return better.length ? better.sort((a, b) => b.opened - a.opened)[0].id : null;
};

// The id of a copy that already has all of `pulls` ([encounter, time]) by these `people`, or null.
// The combat log's comes first. An old link has only the consumables, so that isn't one.
WDW.haveRaid = async function (pulls, people) {
  await refresh();
  const raid = { pulls, who: people.map(WDW.displayName) };
  const have = raids.filter((r) => r.kind !== 'link' && sameRaid(r, raid) && pulls.every((p) => r.pulls.some(samePull(p))));
  return have.length ? have.sort((a, b) => surely(b) - surely(a) || b.opened - a.opened)[0].id : null;
};

// Keeps a raid and returns its id. `range` says which part of a log it is.
WDW.keepRaid = async function (kind, result, bytes, range = '') {
  // A link doesn't say when its later pulls were.
  const raid = { id: crypto.randomUUID(), kind, range, zone: result.zone, at: result.at, opened: Date.now(), wcl: WDW.fromReport(result),
    pulls: result.pulls.map((p, i) => [p.enc, p.at ?? (i ? null : result.at), p.kill]).filter((p) => p[1] !== null),
    kills: result.pulls.filter((p) => p.kill).length, wipes: result.pulls.filter((p) => !p.kill).length,
    who: Object.keys(result.classes).map(WDW.displayName), copper: WDW.raidCost(result) };
  await refresh();
  // Its other copies' name beats the one it came with.
  const kin = raids.filter((r) => sameRaid(r, raid));
  Object.assign(raid, result.guild ? labelIn({ guild: result.guild }) : {}, labelIn(result.label), ...kin.map(labelIn));
  // One that only now has a guild gives it to the others.
  for (const r of kin) if (LABEL.some((key) => r[key] !== raid[key])) await amend(r, labelIn(raid));
  const old = raids.filter((r) => r.kind === kind && sameRaid(r, raid) && r.pulls.every((p) => raid.pulls.some(samePull(p))));
  await store(raid, bytes);
  await drop(old.map((r) => r.id));
  await refresh();
  // Asks the browser not to throw them out when space runs low. Firefox would put a question.
  if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});
  return raid.id;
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
WDW.keptBytes = bytesOf;
// Every raid once, as its copies, the best first.
WDW.keptGroups = () => grouped();
WDW.keptIcon = (raid, size) => iconOf(raid, size);
// A five-player dungeon, going by its bosses and how many people were in it.
WDW.isDungeon = (raid) => raid.who.length <= 5 && !raid.pulls.some((p) => WDW.bossFace(p[0]));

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
// The list, under the raid's name and on the start page
// ---------------------------------------------------------------------------

const places = [document.getElementById('kept-list'), document.getElementById('kept-here')];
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
    const after = new Map(g.map((r) => [r, WDW.betterCopy(r.id) ? 1 : 0]));
    g.sort((a, b) => after.get(a) - after.get(b) || b.opened - a.opened);
  }
  return groups.sort((a, b) => b[0].at - a[0].at);
}

const thisYear = (raid) => new Date(raid.at * 1000).getFullYear() === new Date().getFullYear();
const day = (raid) => new Date(raid.at * 1000).toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric', year: thisYear(raid) ? undefined : '2-digit' });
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
    const packs = await Promise.all(list.map(async (raid) => [raid, await bytesOf(raid.id).catch(() => null)]));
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
  return WDW.faceOf(kind === 'boss' ? +value : last ? last[0] : 0);
}

// The guilds in the list, the one with the most raids first.
function guilds() {
  const count = new Map();
  for (const [top] of grouped()) if (top.guild) count.set(top.guild, (count.get(top.guild) || 0) + 1);
  return [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
}

const cell = (name, text) => el('span', 'kept-' + name, text);
function groupBox(group, ours) {
  const [top, ...rest] = group, name = `${nameOf(top)}, ${day(top)}`;
  const opens = button('kept-open', () => WDW.openKept(top.id)), edits = button('kept-edit quiet', () => edit(top), 'Edit');
  opens.setAttribute('aria-label', `Open ${name}`);
  edits.setAttribute('aria-label', `Edit ${name}`);
  // A raid without a guild gets one with a click, as in game.
  const guild = el('span', 'kept-guild' + (top.guild && top.guild === ours ? ' ours' : ''), guildText(top.guild));
  if (top.guild === undefined && ours) guild.append(button('quiet', () => setGuild(top, ours), 'Ours'), button('quiet', () => setGuild(top, ''), 'Pug'));
  if (top.guild === undefined && ours) guild.firstChild.title = `Set this raid's guild to <${ours}>`;
  const when = cell('day', day(top));
  when.title = new Date(top.at * 1000).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
  // The zone if the name isn't that, and where it came from. Warcraft Logs gets a sign by the name.
  const under = [top.name && plainName(top.zone), top.kind !== 'wcl' && KINDS[top.kind]].filter(Boolean).join(' · ');
  const title = el('span', 'kept-title', el('b', '', nameOf(top)));
  if (lesser(top)) {
    const sign = el('img', 'lesser');
    Object.assign(sign, { src: 'art/ui/warning.webp', width: 16, height: 16 });
    WDW.tip(sign, { name: 'Made from Warcraft Logs', about: "Some consumables are missing, and a few grades can be off. The raid's own combat log is better." });
    title.append(sign);
  }
  const box = el('li', group.some((r) => r.id === current) ? 'on' : '', opens, iconOf(top, 36), when,
    el('span', 'kept-name', title, ...(under ? [el('small', '', under)] : [])), guild,
    cell('kills', top.kills || ''), cell('wipes', top.wipes || ''), cell('who', top.who.length),
    el('span', 'kept-gold', ...(top.copper ? [WDW.money(top.copper)] : [])), edits, removing(group, name));
  for (const [part, words] of [['kills', some(top.kills, 'kill', 'kills')], ['wipes', some(top.wipes, 'wipe', 'wipes')], ['who', some(top.who.length, 'raider', 'raiders')]]) box.querySelector('.kept-' + part).title = words.join('');
  // What has a tooltip lies over the button that opens the raid. A tap on the sign only explains it.
  box.addEventListener('click', (e) => { if (!e.target.closest('button') && !(e.pointerType === 'touch' && e.target.closest('.lesser'))) WDW.openKept(top.id); });
  if (rest.length) box.append(el('div', 'kept-also', 'Also kept:', ...rest.map((raid) => el('span', '',
    button('', () => WDW.openKept(raid.id), `${KINDS[raid.kind]}, ${raid.pulls.length > 1 || raid.kind !== 'link' ? outcome(raid) : `${day(raid)}, ${time(raid)}`}`),
    removing([raid], `the ${KINDS[raid.kind]} copy of ${name}`)))));
  return box;
}
const setGuild = (raid, guild) => name(raid.id, { ...labelIn(raid), guild });

// What both lists are narrowed to: words, a guild ("=Name", "pug", "unset" or "" for all), and
// whether five-player dungeons are in.
const want = { text: '', guild: '', dungeons: false };
function wanted([top], anywhere) {
  if (!want.dungeons && WDW.isDungeon(top) && !anywhere) return false;
  if (want.guild && (want.guild === 'pug' ? top.guild !== '' : want.guild === 'unset' ? top.guild !== undefined : '=' + top.guild !== want.guild)) return false;
  const all = [nameOf(top), top.zone, day(top), guildText(top.guild)].join('\n').toLowerCase();
  return want.text.toLowerCase().split(/\s+/).every((word) => all.includes(word));
}

// Drawn once, so that typing in the search isn't cut off by the list changing.
function build(place) {
  const search = el('input'), guild = el('select'), dungeons = el('input');
  Object.assign(search, { type: 'text', placeholder: 'Search name, zone or guild', autocomplete: 'off', spellcheck: false });
  search.setAttribute('aria-label', 'Search your raids');
  search.addEventListener('input', () => { want.text = search.value.trim(); draw(); });
  guild.setAttribute('aria-label', 'Guild');
  guild.addEventListener('change', () => { want.guild = guild.value; draw(); });
  dungeons.type = 'checkbox';
  dungeons.addEventListener('change', () => { want.dungeons = dungeons.checked; draw(); });
  const box = el('label', 'kept-dungeons', dungeons, 'Dungeons');
  const head = el('div', 'kept-head', ...['', 'Date', 'Raid', 'Guild', 'Kills', 'Wipes', 'Raiders', 'Total', ''].map((text) => el('span', '', text)));
  // A page of its own (totals.js).
  const totals = button('quiet', () => WDW.openTotals(), 'Guild totals');
  const parts = { totals, search, guild, dungeons, box, head, list: el('ul'), rest: el('div', 'kept-rest') };
  place.replaceChildren(el('div', 'kept-top', el('h2', '', 'Your raids'), totals, box, guild, search), head, parts.list, parts.rest);
  return parts;
}
const built = new Map();

function draw() {
  if (WDW.saved) return;
  const groups = grouped(), names = guilds(), ours = names[0], anyDungeon = groups.some(([top]) => WDW.isDungeon(top));
  if (want.guild.startsWith('=') && !names.includes(want.guild.slice(1))) want.guild = '';
  // Nothing but dungeons: hiding them would only puzzle.
  const only = groups.every(([top]) => WDW.isDungeon(top)), rows = groups.filter((g) => wanted(g, only));
  for (const place of places) {
    if (!built.has(place)) built.set(place, build(place));
    const { totals, search, guild, dungeons, box, head, list, rest } = built.get(place);
    place.hidden = place.id === 'kept-here' && !groups.length && !removed;
    if (search !== document.activeElement) search.value = want.text;
    guild.replaceChildren(new Option('Every guild', ''), ...names.map((n) => new Option(guildText(n), '=' + n)), new Option('Pugs', 'pug'), new Option('No guild set', 'unset'));
    guild.value = want.guild;
    dungeons.checked = want.dungeons;
    totals.hidden = !groups.length;
    box.hidden = !anyDungeon || only;
    head.hidden = !rows.length;
    list.replaceChildren(...rows.map((g) => groupBox(g, ours)));
    rest.replaceChildren(...(groups.length && !rows.length ? [el('p', 'note', 'No raid matches that.')] : []));
    if (removed) rest.append(el('p', 'note kept-undo', `Removed ${removed.name}. `, button('', async () => {
      const { packs } = removed;
      removed = null;
      for (const [raid, bytes] of packs) if (bytes) await store(raid, bytes);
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
  const dialog = $('edit-raid'), back = $('kept-list').matches(':popover-open'), pick = $('edit-guild'), other = $('edit-other');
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
  // The list made way for the window.
  dialog.onclose = () => { if (back) $('kept-list').showPopover(); };
  dialog.showModal();
}

// Another tab may have opened some.
if (!WDW.saved) {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  // Resolves once the list has been read.
  const first = refresh();
  WDW.keptReady = () => first;
}

// ---------------------------------------------------------------------------
// From a saved file to the site
// ---------------------------------------------------------------------------

// In the file: opens the site and gives it `packed` once it says it is there.
WDW.sendRaid = function (packed) {
  const site = new URL('./#keep', document.baseURI), tab = window.open(site.href);
  if (!tab) return false;
  addEventListener('message', function give(e) {
    if (e.source !== tab || e.origin !== site.origin || e.data !== 'wdw-ready') return;
    removeEventListener('message', give);
    tab.postMessage({ wdwRaid: packed }, site.origin);
  });
  return true;
};
// On the site: the raid of the file that opened it, or null if none comes.
WDW.receiveRaid = () => new Promise((done) => {
  if (!window.opener) return done(null);
  const from = window.opener;
  const wait = setTimeout(() => done(null), 10000);
  addEventListener('message', function take(e) {
    if (e.source !== from || !e.data || typeof e.data.wdwRaid !== 'string') return;
    clearTimeout(wait);
    removeEventListener('message', take);
    done(e.data.wdwRaid);
  });
  from.postMessage('wdw-ready', '*');
});
})(globalThis.WDW = globalThis.WDW || {});
