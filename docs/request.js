// Asking the guild for the combat logs that are missing. "Request Logs Link" on the guild totals
// copies a link that names the raids: their zone, first pull and name, with the guild's. It all
// stands behind the "#", which no server gets to see. Whoever opens it has one place to put all
// their logs, which are sorted as by Mass import (mass.js), then saves a small file with the raids
// asked for (`saveOwn` in totals.js), and sends that back. Their other raids can go along if they
// say they were the guild's. The link also has when the raids began that whoever asks has a log of,
// so that those aren't offered; the first links lack that.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW, START = '#want=', MOST = 200;
// The guild runs several groups at once in one zone, minutes apart, so only the same first pull is
// surely the raid asked for. One a bit later may be another group's, or the right one from a log
// begun late, which only whoever was there can say.
const SAME_PULL = 60, SAME_NIGHT = 3 * 3600;

const toText = async (what) => {
  const bytes = await WDW.through(new TextEncoder().encode(JSON.stringify(what)), new CompressionStream('deflate-raw'));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const toWhat = async (text) => JSON.parse(new TextDecoder().decode(await WDW.through(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));

// `raids` as kept.js has them, that need a log.
WDW.requestLink = async function (guild, raids) {
  // Any copy of the guild's raids that isn't from Warcraft Logs, the oldest first.
  const had = WDW.keptGroups().filter((group) => group.some((r) => r.guild === guild) && !group.some((r) => raids.includes(r))).flat()
    .filter((r) => r.kind !== 'need' && !r.brief && !WDW.isWcl(r) && !WDW.isDungeon(r)).sort((a, b) => a.at - b.at).slice(-MOST);
  const zones = [...new Set([...raids, ...had].map((r) => r.zone))];
  // Their times are each from the one before, which is shorter.
  const what = { g: guild, z: zones, h: had.flatMap((r, i) => [zones.indexOf(r.zone), Math.round(r.at) - (i ? Math.round(had[i - 1].at) : 0)]), r: raids.map((r) => { const { name } = WDW.labelIn(r); return [zones.indexOf(r.zone), Math.round(r.at), ...(name ? [name] : [])]; }) };
  return new URL('./' + START + await toText(what), document.baseURI).href;
};
async function readLink(text) {
  const { g, z, r, h } = await toWhat(text), had = [];
  if (Array.isArray(h)) for (let i = 0, at = 0; i + 1 < h.length && had.length < MOST; i += 2) if (typeof z[h[i]] === 'string') had.push({ zone: z[h[i]], at: at += h[i + 1] });
  const raids = r.slice(0, MOST).map(([zone, at, name]) => ({ zone: z[zone], at, ...WDW.labelIn({ name, guild: g }) }));
  if (!raids.length || !raids.every((raid) => typeof raid.zone === 'string' && raid.zone.length < 80 && Number.isFinite(raid.at))) throw new Error('no raids');
  return { guild: WDW.labelIn({ guild: g }).guild || '', raids: raids.sort((a, b) => b.at - a.at), had };
}

// What is asked for while its page is open, and the address it came from.
let asked = null, address = '';
WDW.requestHash = () => (asked ? address : '');
WDW.isRequest = (hash) => hash.startsWith(START);
WDW.closeRequest = function () {
  asked = null;
  document.body.classList.remove('wanted');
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
// Which of them to send, where the visitor said: { id: true or false }. Else those of the guild, by
// their mark or, once a raid of theirs is there to go by, by who was in it.
let sent = {};
const goes = (raid) => sent[raid.id] ?? (raid.guild === asked.guild || WDW.guessGuild(raid.who) === asked.guild);
const toSend = () => { const more = others().filter(goes).map((r) => r.id); return WDW.ownRaids(asked.guild, (raid) => isAsked(raid) || more.includes(raid.id)); };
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

function offered(raid) {
  const tick = el('input');
  Object.assign(tick, { type: 'checkbox', checked: goes(raid), id: 'more-' + raid.id });
  tick.addEventListener('change', () => { sent[raid.id] = tick.checked; ready(); });
  return el('li', '', el('label', '', tick, el('b', '', WDW.raidName({ label: raid, zone: raid.zone })), el('small', '', dayOf(raid)),
    el('span', '', [raid.kills && `${raid.kills} ${raid.kills === 1 ? 'kill' : 'kills'}`, raid.wipes && `${raid.wipes} ${raid.wipes === 1 ? 'wipe' : 'wipes'}`].filter(Boolean).join(', '))));
}
const dayOf = (one) => new Date(one.at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// The box with the button, by what is there and ticked.
function ready() {
  const there = WDW.keptGroups().flat(), n = asked.raids.length, have = asked.raids.filter((one) => there.some(answers(one))).length, rest = others(), more = rest.filter(goes).length, all = have + more;
  $('wanted-send').hidden = !all;
  $('wanted-ready').textContent = `${all === 1 ? 'One raid is' : `${all} raids are`} ready to send back${more ? (have ? `: ${have} asked for and ${more} more` : ', though none that was asked for') : ''}${have < n ? '. Got more logs? Add them first' : ''}.${more < rest.length ? ' Any others from the guild can be ticked below.' : ''}`;
}

function draw() {
  if (!asked) return;
  const there = WDW.keptGroups().flat(), rows = asked.raids.map((one) => [one, there.some(answers(one))]);
  const have = rows.filter(([, is]) => is).length, n = rows.length;
  const guild = asked.guild ? `<${asked.guild}>` : 'Your guild';
  $('wanted-title').textContent = `${guild} is missing ${n === 1 ? 'a combat log' : `${n} combat logs`}`;
  $('wanted-count').textContent = have ? `Raids asked for, ${have} of ${n} found` : 'Raids asked for';
  $('wanted-list').replaceChildren(...rows.map(([one, is]) => el('li', is ? 'found' : '', el('b', '', WDW.raidName({ label: one, zone: one.zone })),
    el('small', '', dayOf(one)), el('span', '', is ? 'Found' : 'Needs a log'), ...(is ? [] : maybe(one, there).map((raid) => asking(one, raid))))));
  const more = others(), had = WDW.ownRaids(asked.guild, (raid) => !isAsked(raid) && asked.had.some((one) => isSame(one)(raid))).length;
  $('wanted-more').hidden = !more.length && !had;
  $('wanted-more-title').textContent = more.length ? `Other raids in your logs (${more.length})` : 'Other raids in your logs';
  $('wanted-more-note').textContent = [more.length && `Tick the ones that were ${guild} raids and they go in the file too.`, had && `${had}${more.length ? ' more' : ''} ${had === 1 ? "isn't" : "aren't"} needed: whoever sent the link has ${had === 1 ? 'it' : 'them'} already.`].filter(Boolean).join(' ');
  $('wanted-more-list').replaceChildren(...more.map(offered));
  ready();
}

WDW.openRequest = async function (hash) {
  try { asked = await readLink(hash.slice(START.length)); } catch (e) {
    console.error(e);
    return "That link is damaged or was cut short. Ask for it again.";
  }
  address = hash;
  said = {};
  sent = {};
  document.body.classList.add('wanted');
  // They are in the list as well, by name, which is how Mass import knows they are needed.
  await WDW.keepNeeded(asked.raids.map((raid) => ({ ...raid, codes: [] })));
  draw();
  return '';
};
document.addEventListener('wdw-kept', draw);

$('wanted-files').addEventListener('change', (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (files.length) WDW.reading.importMany(files);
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
    done = `Saved ${mine.length === 1 ? 'the raid' : `${mine.length} raids`} as a file of ${WDW.sizeSaid(size)}. It's in your downloads: send it to whoever gave you the link.${WDW.tooBig(size) ? ` ${WDW.BIG}` : ''}`;
  } catch (e) {
    console.error(e);
    WDW.reading.say("Couldn't make the file. Reload the page and try again.", true);
  }
  button.disabled = false;
  button.textContent = 'Save the file to send back';
  if (!done) return;
  // On to the guild's totals, with what they have of them.
  WDW.closeRequest();
  WDW.pickGuild(guild);
  await WDW.openTotals();
  WDW.reading.say(done);
});
})(globalThis.WDW = globalThis.WDW || {});
