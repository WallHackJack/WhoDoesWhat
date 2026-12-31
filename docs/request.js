// Asking the guild for the combat logs that are missing. "Request Logs Link" on the guild totals
// copies a link that names the raids: their zone, first pull and name, with the guild's. It all
// stands behind the "#", which no server gets to see. Whoever opens it has one place to put all
// their logs, which are sorted as by Mass import (mass.js), then saves a small file with the raids
// asked for and nothing else (`saveOwn` in totals.js), and sends that back.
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
  const zones = [...new Set(raids.map((r) => r.zone))];
  const what = { g: guild, z: zones, r: raids.map((r) => { const { name } = WDW.labelIn(r); return [zones.indexOf(r.zone), Math.round(r.at), ...(name ? [name] : [])]; }) };
  return new URL('./' + START + await toText(what), document.baseURI).href;
};
async function readLink(text) {
  const { g, z, r } = await toWhat(text);
  const raids = r.slice(0, MOST).map(([zone, at, name]) => ({ zone: z[zone], at, ...WDW.labelIn({ name, guild: g }) }));
  if (!raids.length || !raids.every((raid) => typeof raid.zone === 'string' && raid.zone.length < 80 && Number.isFinite(raid.at))) throw new Error('no raids');
  return { guild: WDW.labelIn({ guild: g }).guild || '', raids: raids.sort((a, b) => b.at - a.at) };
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
const found = () => WDW.ownRaids(asked.guild, (raid) => asked.raids.some((one) => answers(one)(raid)));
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

function draw() {
  if (!asked) return;
  const there = WDW.keptGroups().flat(), rows = asked.raids.map((one) => [one, there.some(answers(one))]);
  const have = rows.filter(([, is]) => is).length, n = rows.length;
  const guild = asked.guild ? `<${asked.guild}>` : 'Your guild';
  $('wanted-title').textContent = `${guild} is missing ${n === 1 ? 'a combat log' : `${n} combat logs`}`;
  $('wanted-count').textContent = have ? `Raids asked for, ${have} of ${n} found` : 'Raids asked for';
  $('wanted-list').replaceChildren(...rows.map(([one, is]) => el('li', is ? 'found' : '', el('b', '', WDW.raidName({ label: one, zone: one.zone })),
    el('small', '', new Date(one.at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })), el('span', '', is ? 'Found' : 'Needs a log'), ...(is ? [] : maybe(one, there).map((raid) => asking(one, raid))))));
  $('wanted-send').hidden = !have;
  $('wanted-ready').textContent = `${have === 1 ? 'One raid is' : `${have} raids are`} ready to send back${have < n ? '. Got more logs? Add them first' : ''}.`;
}

WDW.openRequest = async function (hash) {
  try { asked = await readLink(hash.slice(START.length)); } catch (e) {
    console.error(e);
    return "That link is damaged or was cut short. Ask for it again.";
  }
  address = hash;
  said = {};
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
  const button = $('wanted-save'), { guild } = asked, mine = found();
  button.disabled = true;
  let done = '';
  try {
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
