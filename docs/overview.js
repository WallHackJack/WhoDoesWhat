// The top of the guild's page (totals.js): its name in large over the boss it killed last for the first time,
// and the Overview, the first tab: the latest raid, how far every raid is, and the best of the latest week.
// The consumes come under it. All of it is told from the raids kept in this browser.
(function (WDW) {
'use strict';

const { el } = WDW;
// The raids with their bosses in order.
const RAIDS = [
  ['Hyjal Summit', [[3337, 'Bandalar, Summit Guardian'], [3338, 'Old Gloomlurker'], [3345, 'Gharalis the Abyssal'], [3346, 'Kathris the Haunted'], [3341, 'Priestess of the Eclipse'], [3342, "The Restoration of Ala'ro"], [3343, 'Tracker Stillwind'], [3344, 'Ancient of Decay'], [3339, 'Time-Lost Battalion'], [3340, 'Sylvestris and Stormwraith'], [3347, 'Council of Thorns'], [3348, 'Nythus the Dreambound'], [3349, 'The Wild King']]],
  ['Barrow Deeps', [[3483, 'Well of Sorrow'], [3491, 'Chillhowl'], [3489, 'Khalith the Dreadspinner'], [3484, 'Amethrax'], [3486, 'Elder Tangleclaw'], [3485, 'Torment of the Sayaad'], [3487, "Del'lynar Songwood"], [3488, 'Umbrinoth'], [3490, 'Sonya Darkhallow']]],
  ["Onyxia's Lair", [[1084, 'Onyxia']]],
];
// The light each boss stands in. Their pictures are art/guild/<encounter>.webp, taken of the replays' own models.
const LIGHT = { 1084: '#ff5a1c', 3337: '#7fe04a', 3338: '#7fd8c0', 3339: '#8dff3a', 3340: '#57c8ff', 3341: '#58c0ff', 3342: '#7fc4ff', 3343: '#4fc4ff', 3344: '#a8d61c', 3345: '#2fb8e8', 3346: '#4fd6ff', 3347: '#4fe07a', 3348: '#3dffa0', 3349: '#4fe08a',
  3483: '#3fd0e8', 3484: '#b04dff', 3485: '#ff4f9a', 3486: '#5fe07a', 3487: '#8f6bff', 3488: '#7dff2a', 3489: '#ff7a1c', 3490: '#c04dff', 3491: '#4fb4ff' };
const bossName = (enc) => (RAIDS.flatMap(([, list]) => list).find(([id]) => id === enc) || [0, ''])[1];
const some = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
const day = (at) => new Date(at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: new Date(at * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });

// Every boss in `raids`, [{ raid, sums }]: { [encounter]: { kills, wipes, first, last } }, the last two when it died.
function bossesIn(raids) {
  const out = {};
  for (const { raid, sums } of raids) for (const p of sums.pulls) if (p.enc) {
    const b = out[p.enc] = out[p.enc] || { kills: 0, wipes: 0, first: 0, last: 0 }, at = Number.isFinite(p.at) ? p.at : raid.at;
    b[p.kill ? 'kills' : 'wipes']++;
    if (p.kill) Object.assign(b, { first: b.first ? Math.min(b.first, at) : at, last: Math.max(b.last, at) });
  }
  return out;
}

// The name over everything. `names` is the heading with the guild's name, `figures` [[class, number, name]].
// Before the raids are read there is no boss yet: Onyxia fills in.
WDW.guildTop = function (names, title, raids, figures) {
  const bosses = bossesIn(raids), won = Object.keys(bosses).map(Number).filter((enc) => LIGHT[enc] && bosses[enc].first).sort((a, b) => bosses[b].first - bosses[a].first), enc = won[0] || 1084;
  const picture = el('img', 'hero-boss'), h2 = el('h2', '', title), words = title.split(/\s+/);
  Object.assign(picture, { src: `art/guild/${enc}.webp`, alt: '', width: 900, height: 700, decoding: 'async' });
  // How long the longest line is at least, which the size of the letters goes by. Long names take two lines.
  h2.style.setProperty('--letters', Math.max(8, title.length > 18 ? Math.max(Math.ceil(title.length * 0.6), ...words.map((w) => w.length)) : title.length));
  names.prepend(h2);
  const top = el('div', 'hero', picture, names, ...(figures.length ? [el('dl', 'hero-sums', ...figures.map(([name, n, text]) => el('div', name, el('dt', '', text), el('dd', '', n.toLocaleString()))))] : []));
  if (won.length) top.append(el('p', 'hero-kill', el('small', '', 'Latest first kill'), el('b', '', bossName(enc)), el('small', '', day(bosses[enc].first))));
  top.style.setProperty('--glow', LIGHT[enc]);
  return top;
};

// A boss's face: dead, only tried, or not met yet.
function face(enc, name, b) {
  const box = el('span', 'foe ' + (!b ? 'unmet' : b.kills ? 'dead' : 'tried'), WDW.faceOf(enc));
  if (b) box.append(el('b', b.kills ? 'killed' : 'wiped', String(b.kills || b.wipes)));
  const says = !b ? 'Not pulled yet' : [b.kills ? `${some(b.kills, 'kill')}, first on ${day(b.first)}` : 'Not killed yet', b.wipes && some(b.wipes, 'wipe')].filter(Boolean).join('. ');
  box.tabIndex = 0;
  WDW.tip(box, { name, line: says, draw: () => [el('p', '', says)] });
  return box;
}

function latest({ raid, sums }) {
  const kills = sums.pulls.filter((p) => p.kill).length, pulls = bossesIn([{ raid, sums }]), met = [...new Set(sums.pulls.map((p) => p.enc).filter(Boolean))];
  const open = el('button', '', 'Open the report');
  open.type = 'button';
  open.addEventListener('click', () => WDW.openKept(raid.id));
  const when = new Date(raid.at * 1000).toLocaleString([], { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const numbers = el('p', 'won', el('b', 'killed', String(kills)), kills === 1 ? ' kill' : ' kills', el('b', 'wiped', String(sums.pulls.length - kills)), sums.pulls.length - kills === 1 ? ' wipe' : ' wipes');
  return WDW.section('Latest raid', '', el('div', 'latest', WDW.keptIcon(raid, 72),
    el('div', 'what', el('h4', '', WDW.raidName({ label: raid, zone: raid.zone })), el('p', '', [when, WDW.tookIn(raid), some(raid.who.length, 'raider')].filter(Boolean).join(' · '))), numbers, open,
    el('div', 'foes', ...met.map((enc) => face(enc, bossName(enc) || (sums.pulls.find((p) => p.enc === enc) || {}).boss, pulls[enc])))));
}

function progress(raids) {
  const bosses = bossesIn(raids), last = (list) => Math.max(0, ...list.map(([enc]) => (bosses[enc] || { last: 0 }).last));
  const met = RAIDS.filter(([, list]) => list.some(([enc]) => bosses[enc])).sort((a, b) => b[1].length - a[1].length || last(b[1]) - last(a[1]));
  if (!met.length) return null;
  return WDW.section('Progress', '', el('div', 'progress-raids', ...met.map(([zone, list]) => {
    const dead = list.filter(([enc]) => bosses[enc] && bosses[enc].kills).length, box = el('div', 'progress-raid' + (dead === list.length ? ' clear' : ''), el('h4', '', zone), el('p', '', el('b', '', String(dead)), ` of ${list.length} killed`), el('div', 'foes', ...list.map(([enc, name]) => face(enc, name, bosses[enc]))));
    box.style.setProperty('--foes', list.length);
    return box;
  })));
}

// Who was in the most raids, five of them.
function regulars(raids) {
  const came = {}, classes = {}, specs = {};
  for (const { raid, sums } of raids) {
    for (const who of new Set(raid.who)) came[who] = (came[who] || 0) + 1;
    Object.assign(classes, sums.classes);
    Object.assign(specs, sums.specs);
  }
  const list = Object.entries(came).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  if (raids.length < 2 || !list.length) return null;
  return WDW.section('Raids the most', '', el('div', 'regulars', ...list.map(([who, n]) => {
    const b = el('button', 'plain', WDW.weekLabel(who, { classes, specs }, 20), el('b', '', String(n)), el('small', '', `of ${raids.length} raids`));
    b.type = 'button';
    b.addEventListener('click', () => WDW.openCharacters(who));
    return b;
  })));
}

// The Overview over the consumes. `raids` [{ raid, sums }], oldest first. The best of the week is read only once
// the tab is looked at (`WDW.showBest`), since it takes a while.
let week = null;
WDW.overview = function (raids) {
  if (!raids.length) { week = null; return []; }
  const best = el('div', 'week-best');
  week = { box: best, raids };
  return [latest(raids.at(-1)), progress(raids), regulars(raids), best].filter(Boolean);
};
WDW.showBest = function () {
  if (!week) return;
  const { box, raids } = week;
  week = null;
  WDW.bestOfWeek(box, raids);
};
})(globalThis.WDW = globalThis.WDW || {});
