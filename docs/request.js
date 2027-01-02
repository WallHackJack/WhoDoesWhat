// Asking the guild for the combat logs that are missing. "Request from someone else" on this page, opened from the guild's,
// copies a link that names the raids: their zone, first pull, name and icon, with the guild's, and who
// was in them as what, with the codes of their Warcraft Logs reports. Jack chose to have the names and roles in it for raids from Warcraft Logs as
// well (Dec 31), and nothing else of theirs may be. It all stands behind the "#", which no server gets to see. Whoever opens it has one place to put all
// their logs, which are sorted as by Mass import (mass.js), then saves a small file with the raids
// asked for (`saveOwn` in totals.js), and sends that back. Their other raids can go along if they
// say they were the guild's. The link also has when the raids began that whoever asks has a log of,
// so that those aren't offered; the first links lack that.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW, START = '#want=', MOST = 200, MOST_HAD = 100;
// The guild runs several groups at once in one zone, minutes apart, so only the same first pull is
// surely the raid asked for. One a bit later may be another group's, or the right one from a log
// begun late, which only whoever was there can say.
const SAME_PULL = 60, SAME_NIGHT = 3 * 3600, LONGEST = 1900, ROLES = ['tank', 'healer', 'damage'];

const toText = async (what) => {
  const bytes = await WDW.through(new TextEncoder().encode(JSON.stringify(what)), new CompressionStream('deflate-raw'));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const toWhat = async (text) => JSON.parse(new TextDecoder().decode(await WDW.through(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));

// `raids` as kept.js has them, that need a log.
WDW.requestLink = async function (guild, raids) {
  // Any copy that isn't from Warcraft Logs of the raids that are the guild's or say nothing of one,
  // the oldest first. Only so many of the last, or the link would grow for good.
  const had = WDW.keptGroups().filter((group) => group.every((r) => r.guild === undefined || r.guild === guild) && !group.some((r) => raids.includes(r))).flat()
    .filter((r) => r.kind !== 'need' && !r.brief && !WDW.isWcl(r) && !WDW.isDungeon(r)).sort((a, b) => a.at - b.at).slice(-MOST_HAD);
  const zones = [...new Set([...raids, ...had].map((r) => r.zone))];
  const facts = [];
  for (const r of raids) facts.push(await WDW.factsOf(r.id));
  const rosters = facts.map((f) => f.roster), codes = facts.map((f) => f.codes.join(' '));
  // Discord takes 2,000 letters. The oldest raids go without raiders if they have to.
  let whole = '', left = 0;
  for (const i of [...raids.keys(), -1].sort((a, b) => (a < 0) - (b < 0) || raids[a].at - raids[b].at)) {
    whole = await linkOf(guild, zones, had, raids, rosters, codes);
    if (whole.length <= LONGEST || i < 0) break;
    if (rosters[i].length) { rosters[i] = []; left++; }
  }
  return { link: whole, left };
};
async function linkOf(guild, zones, had, raids, rosters, codes) {
  const names = [...new Set(rosters.flat().map(([name]) => name))];
  // Each raider as a letter: their number among `names` and their role, from the one before.
  const packed = (roster) => { let last = 0; return roster.map(([name, role]) => names.indexOf(name) * 3 + ROLES.indexOf(role)).sort((a, b) => a - b).map((n) => { const step = n - last; last = n; return String.fromCharCode(40 + step); }).join(''); };
  // Their times are each from the one before, which is shorter.
  const what = { g: guild, z: zones, h: had.flatMap((r, i) => [zones.indexOf(r.zone), Math.round(r.at) - (i ? Math.round(had[i - 1].at) : 0)]), n: names.join('|'), r: raids.map((r, i) => { const { name = '', icon = '' } = WDW.labelIn(r); return [zones.indexOf(r.zone), Math.round(r.at), name, icon, packed(rosters[i]), codes[i]]; }) };
  return new URL('./' + START + await toText(what), document.baseURI).href;
}
async function readLink(text) {
  const { g, z, r, h, n } = await toWhat(text), had = [], names = typeof n === 'string' ? n.split('|') : [];
  const unpacked = (letters) => { let last = 0; return typeof letters !== 'string' ? [] : [...letters].slice(0, 100).map((c) => { last += c.charCodeAt(0) - 40; return [(names[Math.floor(last / 3)] || '').slice(0, 40), ROLES[last % 3]]; }).filter(([name, role]) => name && role).sort((a, b) => ROLES.indexOf(a[1]) - ROLES.indexOf(b[1]) || a[0].localeCompare(b[0])); };
  if (Array.isArray(h)) for (let i = 0, at = 0; i + 1 < h.length && had.length < MOST; i += 2) if (typeof z[h[i]] === 'string') had.push({ zone: z[h[i]], at: at += h[i + 1] });
  const raids = r.slice(0, MOST).map(([zone, at, name, icon, roster, codes]) => ({ zone: z[zone], at, ...WDW.labelIn({ name, icon, guild: g }), roster: unpacked(roster),
    codes: typeof codes === 'string' ? codes.split(' ').filter((code) => /^(a:)?[A-Za-z0-9]{16}$/.test(code)).slice(0, 10) : [] }));
  if (!raids.length || !raids.every((raid) => typeof raid.zone === 'string' && raid.zone.length < 80 && Number.isFinite(raid.at))) throw new Error('no raids');
  return { guild: WDW.labelIn({ guild: g }).guild || '', raids: raids.sort((a, b) => b.at - a.at), had };
}

// What is asked for while its page is open, and the address it came from.
let asked = null, address = '';
// Whether it was opened from the visitor's own guild totals, to fill in their own list. Kept by the
// browser tab, not in the address, which others may be sent.
const OWN = 'wdw-own-request';
let own = false;
WDW.fillOwn = (link) => {
  const { hash } = new URL(link);
  try { sessionStorage.setItem(OWN, hash); } catch { /* off: it reads as if somebody asked */ }
  location.hash = hash;
};
WDW.requestHash = () => (asked ? address : '');
WDW.isRequest = (hash) => hash.startsWith(START);
WDW.closeRequest = function () {
  if (!asked) return;
  asked = null;
  document.body.classList.remove('wanted');
  $('sources').after($('doing'));
};

const isLog = (raid) => raid.kind === 'log' && !raid.brief;
const near = (one, raid, from, to) => isLog(raid) && raid.zone.replace(/^The /, '') === one.zone.replace(/^The /, '') && raid.at - one.at >= from && raid.at - one.at <= to;
const isSame = (one) => (raid) => near(one, raid, -SAME_PULL, SAME_PULL);
// Those the visitor says are the one asked for: { [its number in the link]: the raid's id }.
let said = {};
const answers = (one) => (raid) => isSame(one)(raid) || said[asked.raids.indexOf(one)] === raid.id;
const isAsked = (raid) => asked.raids.some((one) => answers(one)(raid));
// The visitor's other raids that may be the guild's, newest first: not a pug, nor another guild's,
// nor one that whoever asks has.
const others = () => (asked.guild ? WDW.ownRaids(asked.guild, (raid) => (raid.guild === undefined || raid.guild === asked.guild) && !isAsked(raid) && !asked.had.some((one) => isSame(one)(raid))).reverse() : []);
// Which of them to send, where the visitor said: { id: true or false }. Else only those picked in
// the window of Mass import since the page opened: nobody asked for the ones that were there before.
let sent = {}, before = new Set();
const goes = (raid) => sent[raid.id] ?? (raid.guild === asked.guild && !before.has(raid.id));
// What a raid just read ({ zone, pulls }) is to the request, for that window: 'had' by whoever asks,
// 'maybe' one asked for, or 'other'. Null while nothing is asked for.
WDW.askedFor = (one) => {
  if (!asked || own) return null;
  const raid = { zone: one.zone, at: one.pulls[0][1], kind: 'log' };
  return asked.had.some((other) => isSame(other)(raid)) ? 'had' : asked.raids.some((other) => near(other, raid, -SAME_PULL, SAME_NIGHT)) ? 'maybe' : 'other';
};
WDW.isAsking = () => !!asked && !own;
WDW.askedBy = () => (WDW.isAsking() ? asked.guild : '');
const toSend = () => { const more = others().filter(goes).map((r) => r.id); return WDW.ownRaids(asked.guild, (raid) => isAsked(raid) || more.includes(raid.id)); };
// The visitor's copy of one asked for that is no log, but from Warcraft Logs.
const lesserCopy = (one, there) => there.find((raid) => raid.kind !== 'need' && !isLog(raid) && raid.zone.replace(/^The /, '') === one.zone.replace(/^The /, '') && Math.abs(raid.at - one.at) <= SAME_PULL);
// What else could be `one`: a raid later that night that isn't another one
// asked for, nor goes by another name.
const maybe = (one, there) => there.filter((raid) => near(one, raid, SAME_PULL, SAME_NIGHT) && !(one.name && raid.name && one.name !== raid.name) && !asked.raids.some((other) => answers(other)(raid)));
const clock = (at) => new Date(at * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function asking(one, raid) {
  const button = el('button', 'quiet', 'Yes, it is');
  button.type = 'button';
  button.addEventListener('click', () => { said[asked.raids.indexOf(one)] = raid.id; draw(); });
  return el('p', '', `Your log has ${WDW.raidName({ label: raid, zone: raid.zone })} from ${clock(raid.at)} that night. Is it this raid, logged late, and not another group's? `, button);
}

// The name whose raids are looked for, '' for none. Accents and capitals don't matter.
let me = '';
const plainly = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const isMe = (name) => plainly(name).includes(me);
function opener(raid) {
  const button = el('button', 'plainly', 'Open report');
  button.type = 'button';
  button.addEventListener('click', () => WDW.openKept(raid.id));
  return button;
}
// A raid as both lists show it, `copy` being one to open: `status` at the right, `roster` in two columns.
function raidCard(one, roster, status, copy, ...first) {
  const list = el('ul', 'roster', ...roster.map(([name, role]) => {
    const img = el('img');
    Object.assign(img, { src: `art/ui/${role}.webp`, alt: { tank: 'Tank', healer: 'Healer', damage: 'Damage' }[role], width: 14, height: 14 });
    return el('li', '', img, el('span', '', name));
  }));
  list.style.setProperty('--rows', Math.ceil(roster.length / 2));
  return [...first, WDW.keptIcon({ pulls: [], ...one }, 40), el('div', 'what', el('b', '', WDW.raidName({ label: one, zone: one.zone })), el('small', '', dayOf(one))), ...(roster.length ? [list] : []), el('span', 'status', status, ...(copy ? [opener(copy)] : []))];
}
// Greys out the raids that say who was there, without the name looked for. Only classes change, so
// that they fade.
function findMe() {
  let known = 0, mine = 0;
  const all = $('wanted').querySelectorAll('.raid');
  for (const raid of all) {
    const names = [...raid.querySelectorAll('.roster li')];
    for (const li of names) li.classList.toggle('me', !!me && isMe(li.textContent));
    const there = names.some((li) => li.classList.contains('me'));
    if (names.length) known++;
    if (there) mine++;
    raid.classList.toggle('away', !!me && names.length > 0 && !there);
  }
  const silent = all.length - known;
  $('wanted-find').hidden = !known;
  $('wanted-mine').textContent = me ? `In ${mine} of ${known}${silent ? `. ${silent} more ${silent === 1 ? "doesn't" : "don't"} say who was there` : ''}` : '';
}

function offered(raid) {
  const tick = el('input');
  Object.assign(tick, { type: 'checkbox', checked: goes(raid), id: 'more-' + raid.id });
  tick.addEventListener('change', () => { sent[raid.id] = tick.checked; ready(); });
  const roster = raid.roster || [];
  return el('li', '', el('label', 'raid', ...raidCard(raid, roster, [raid.kills && `${raid.kills} ${raid.kills === 1 ? 'kill' : 'kills'}`, raid.wipes && `${raid.wipes} ${raid.wipes === 1 ? 'wipe' : 'wipes'}`].filter(Boolean).join(', '), null, tick)));
}
const dayOf = (one) => new Date(one.at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const saveSays = () => (own ? 'Save a file to send' : 'Save the file to send back');
const ABOUT = $('wanted-about').textContent;
// The box with the button, by what is there and ticked.
function ready() {
  const there = WDW.keptGroups().flat(), n = asked.raids.length, have = asked.raids.filter((one) => there.some(answers(one))).length, rest = others(), more = rest.filter(goes).length, all = have + more;
  $('wanted-send').hidden = !all;
  $('wanted-ready').textContent = `${all === 1 ? 'One raid is' : `${all} raids are`} ready to send back${more ? (have ? `: ${have} asked for and ${more} more` : ', though none that was asked for') : ''}${have < n ? '. Got more logs? Add them first' : ''}.`;
  if (own) $('wanted-ready').textContent = have ? `${have === n ? (n === 1 ? 'The missing raid is' : `All ${n} raids are`) : `${have} of ${n} raids ${have === 1 ? 'is' : 'are'}`} filled in from your logs.${have < n ? ' Got more logs? Add them too.' : ''} Does somebody else collect the guild's raids? Save a file for them.` : `${all === 1 ? 'One raid is' : `${all} raids are`} ready to send, though none that was missing.`;
  $('wanted-totals').hidden = !own;
  $('wanted-save').className = own ? 'quiet' : '';
  $('wanted-save').textContent = saveSays();
  $('wanted-more').hidden = !rest.length;
  $('wanted-more-title').textContent = `You also have ${rest.length} other raid${rest.length === 1 ? '' : 's'}${more ? `, ${more} of them in the file` : ''}`;
}

function draw() {
  if (!asked) return;
  const there = WDW.keptGroups().flat(), rows = asked.raids.map((one) => { const mine = there.find(answers(one)); const copy = mine || lesserCopy(one, there); return [one, !!mine, mine && mine.roster && mine.roster.length ? mine.roster : one.roster.length || !copy ? one.roster : copy.roster || [], copy]; });
  const have = rows.filter(([, is]) => is).length, n = rows.length;
  const guild = asked.guild ? `<${asked.guild}>` : 'Your guild';
  $('wanted-title').textContent = `${guild} is missing ${n === 1 ? 'a combat log' : `${n} combat logs`}`;
  $('wanted-about').textContent = own ? 'Add all your combat logs at once, old ones too. This page picks out the raids that are missing and fills them in, here in your own browser.' : ABOUT;
  $('wanted-ask').hidden = !own || !WDW.logless(asked.guild).length;
  // Worked out ahead: a browser only lets a page copy right after a click.
  if (own) (async (guild) => { for (const raid of WDW.logless(guild)) await WDW.factsOf(raid.id); })(asked.guild);
  $('wanted-count').textContent = `${own ? 'Missing raids' : 'Raids asked for'}${have ? `, ${have} of ${n} found` : ''}`;
  $('wanted-list').replaceChildren(...rows.map(([one, is, roster, copy]) => el('li', `raid ${is ? 'found' : ''}`, ...raidCard(one, roster, is ? 'Found' : el('span', '', 'Needs a log', ...WDW.reportLinks(one.codes)), copy), ...(is ? [] : maybe(one, there).map((raid) => asking(one, raid))))));
  const more = others();
  // Those with no copy at all can come from Warcraft Logs, to look at here.
  const codes = codesLeft(there), some = rows.filter(([one, , , copy]) => !copy && one.codes.length).length;
  $('wanted-fill').hidden = !codes.length;
  $('wanted-fill-note').textContent = `No log of ${some === 1 ? 'one of these' : `${some} of these`}? Read ${some === 1 ? 'it' : 'them'} from Warcraft Logs with your own client ID, to look at in this browser. ${some === 1 ? 'It still needs' : 'They still need'} a log${own ? '' : `, and ${some === 1 ? "doesn't" : "don't"} go in the file you send`}.`;
  $('wanted-more-note').textContent = `${own ? "These weren't missing." : 'Nobody asked for these.'} Tick any that were ${guild} raids to send them too.`;
  $('wanted-more-list').replaceChildren(...more.map(offered));
  findMe();
  ready();
  fillIn(there.filter((raid) => !raid.roster && (isLog(raid) ? isAsked(raid) || more.includes(raid) : rows.some(([one, , , copy]) => copy === raid && !one.roster.length))));
}
const codesLeft = (there) => [...new Set(asked.raids.filter((one) => !there.some(answers(one)) && !lesserCopy(one, there)).flatMap((one) => one.codes))];
// Whether a raid of Warcraft Logs is among those asked for: a report can hold others.
WDW.isAskedFor = ({ zone, at }) => !!asked && asked.raids.some((one) => zone.replace(/^The /, '') === one.zone.replace(/^The /, '') && Math.abs(at - one.at) <= SAME_PULL);
$('wanted-fill-go').addEventListener('click', () => WDW.reading.fill(codesLeft(WDW.keptGroups().flat())));
// Works out who was in the raids read here, then shows them.
let filling = false;
async function fillIn(list) {
  if (filling || !list.length) return;
  filling = true;
  for (const raid of list) await WDW.factsOf(raid.id);
  filling = false;
  draw();
}

WDW.openRequest = async function (hash) {
  try { asked = await readLink(hash.slice(START.length)); } catch (e) {
    console.error(e);
    return "That link is damaged or was cut short. Ask for it again.";
  }
  address = hash;
  try { own = sessionStorage.getItem(OWN) === hash; } catch { own = false; }
  said = {};
  sent = {};
  $('wanted-more').open = false;
  $('wanted-asked').textContent = ASK;
  me = $('wanted-me').value = '';
  document.body.classList.add('wanted');
  $('wanted-drop').after($('doing'));
  // They are in the list as well, by name, which is how Mass import knows they are needed.
  await WDW.keepNeeded(asked.raids.map(({ roster, ...raid }) => ({ ...raid, who: roster.map(([name]) => name) })));
  before = new Set(WDW.keptGroups().flat().map((raid) => raid.id));
  draw();
  return '';
};
document.addEventListener('wdw-kept', draw);

$('wanted-files').addEventListener('change', (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (files.length) WDW.reading.importMany(files);
});
$('wanted-me').addEventListener('input', () => { me = plainly($('wanted-me').value); findMe(); });
$('wanted-find').addEventListener('submit', (e) => e.preventDefault());
$('wanted-totals').addEventListener('click', () => {
  const { guild } = asked;
  WDW.closeRequest();
  WDW.pickGuild(guild);
  WDW.openTotals();
});
// For the logs the visitor hasn't got: copies the link that opens this page for others.
const ASK = "Don't have them? Copy a link for whoever was there. They get a small file to send back to you.";
$('wanted-link').addEventListener('click', async () => {
  const button = $('wanted-link'), text = button.textContent, { guild } = asked;
  button.disabled = true;
  button.textContent = 'Making the link…';
  const { link, left } = await WDW.requestLink(guild, WDW.logless(guild));
  button.disabled = false;
  button.textContent = text;
  let copied = true;
  try { await navigator.clipboard.writeText(link); } catch { copied = false; }
  $('wanted-asked').replaceChildren(el('b', '', copied ? 'Link copied.' : 'Copy this link.'), ` Paste it on Discord, to whoever was there.${left ? ` It leaves out who was in the ${left === 1 ? 'oldest raid' : `${left} oldest raids`}, to fit in a message.` : ''}`);
  // For browsers that keep the clipboard from the page.
  if (copied) return;
  const box = el('input');
  Object.assign(box, { type: 'text', value: link, readOnly: true });
  box.setAttribute('aria-label', 'Link that asks for the logs');
  $('wanted-asked').append(box);
  box.select();
});
$('wanted-how').addEventListener('click', () => $('how').click());
$('wanted-save').addEventListener('click', async () => {
  const button = $('wanted-save'), { guild } = asked, ids = toSend().map((r) => r.id);
  button.disabled = true;
  let done = '';
  try {
    // Those that went along are the guild's from here on, in this list as well.
    await WDW.markGuild(ids, guild);
    const mine = WDW.ownRaids(guild, (raid) => ids.includes(raid.id));
    const { size } = await WDW.saveOwn(guild, mine, (i, all) => { button.textContent = `Packing raid ${i} of ${all}…`; });
    done = `Saved ${mine.length === 1 ? 'the raid' : `${mine.length} raids`} as a file of ${WDW.sizeSaid(size)}. It's in your downloads: send it to whoever ${own ? "collects the guild's raids" : 'gave you the link'}.${WDW.tooBig(size) ? ` ${WDW.BIG}` : ''}`;
  } catch (e) {
    console.error(e);
    WDW.reading.say("Couldn't make the file. Reload the page and try again.", true);
  }
  button.disabled = false;
  button.textContent = saveSays();
  if (!done) return;
  // On to the guild's totals, with what they have of them.
  WDW.closeRequest();
  WDW.pickGuild(guild);
  await WDW.openTotals();
  WDW.reading.say(done);
});
})(globalThis.WDW = globalThis.WDW || {});
