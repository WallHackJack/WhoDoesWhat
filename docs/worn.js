// The guild's Enchants tab: everybody's enchants on one page, each raider by the gear of their own
// latest raid that says what they wore. Drawn as a raid's is (enchants.js).
(function (WDW) {
'use strict';

const { el, displayName } = WDW, LATELY = 14 * 86400;
const day = (at) => new Date(at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' });

// What a raid keeps of its gear: { [name]: { className, spec, sets: [[gear, pulls in a row]] } }, null without any.
// Raise it with any change to that.
const GEAR = 1;
function gearIn(all) {
  const result = WDW.fightsOnly(all), out = {};
  for (const who in result.classes) {
    const sets = [];
    for (const { detail } of result.pulls) {
      const gear = detail && detail.gear[who], last = sets.at(-1);
      if (!gear || !gear.some((s) => s[0])) continue;
      if (last && JSON.stringify(last[0]) === JSON.stringify(gear)) last[1]++; else sets.push([gear, 1]);
    }
    if (sets.length) out[displayName(who)] = { className: result.classes[who], spec: result.specs[who] || '', sets };
  }
  return Object.keys(out).length ? out : null;
}

let given = null, drawn = null, turn = 0, lately = false;
// `box` is the tab's panel, `raids` [{ raid, sums }], oldest first.
WDW.giveWorn = function (what) { given = what; drawn = null; };
WDW.showWorn = function () { if (given && drawn !== given) { drawn = given; draw(); } };

async function draw() {
  const mine = ++turn, { box, raids } = given, newest = [...raids].reverse(), found = new Map();
  const left = new Set(raids.flatMap(({ sums }) => Object.keys(sums.classes))), all = left.size;
  const wait = el('div', 'char-wait', el('p', 'note', 'Reading what everybody wore…'), el('progress'));
  Object.assign(wait.lastChild, { max: all, value: 0 });
  box.replaceChildren(wait);
  for (const { raid, sums } of newest) {
    // An older raid is only opened for whoever hasn't been seen in a later one.
    if (!Object.keys(sums.classes).some((who) => left.has(who))) continue;
    const worn = await WDW.workedOut(raid, 'gear', GEAR, gearIn);
    if (mine !== turn) return;
    for (const who in worn || {}) if (left.delete(who)) found.set(who, { raid, ...worn[who] });
    wait.lastChild.value = all - left.size;
    if (!left.size) break;
  }
  const raiders = [...found].map(([who, { raid, className, spec, sets }]) => {
    const pulls = sets.flatMap(([gear, n]) => Array.from({ length: n }, () => ({ detail: { gear: { [who]: gear } } })));
    const [one] = WDW.enchantsOf({ classes: { [who]: className }, specs: { [who]: spec } }, pulls);
    return { ...one, raid, className, spec, pulls: pulls.length };
  });
  paint(raiders, left.size);
  WDW.forgetWorked();
}

function paint(raiders, unknown) {
  const { box } = given;
  if (!raiders.length) { box.replaceChildren(el('p', 'empty', 'None of these raids says what anybody was wearing. That takes a combat log or a Warcraft Logs report.')); return; }
  const since = Date.now() / 1000 - LATELY, recent = raiders.filter((r) => r.raid.at >= since), some = recent.length && recent.length < raiders.length, shown = some && lately ? recent : raiders;
  const nameOf = (r) => {
    const from = el('button', 'plainly', `${WDW.raidName({ label: r.raid, zone: r.raid.zone })}, ${day(r.raid.at)}`);
    from.type = 'button';
    from.title = "Their latest raid. Open its Enchants tab";
    from.addEventListener('click', () => { WDW.hideTip(); WDW.openKept(r.raid.id, { tab: 'enchants' }); });
    return [WDW.weekLabel(r.who, { classes: { [r.who]: r.className }, specs: { [r.who]: r.spec } }, 20), from];
  };
  const [key, table] = WDW.enchantTable([...shown], nameOf), tools = el('div', 'worn-top', key);
  if (some) {
    const tick = el('input');
    Object.assign(tick, { type: 'checkbox', checked: lately });
    tick.setAttribute('role', 'switch');
    tick.addEventListener('change', () => { lately = tick.checked; paint(raiders, unknown); box.querySelector('.logs-only input').focus({ preventScroll: true }); });
    tools.append(el('label', 'logs-only', 'Last 2 weeks only', tick));
    tools.lastChild.title = 'Leave out whoever last raided longer ago';
  }
  box.replaceChildren(tools, table, ...(unknown ? [el('p', 'note', `${unknown} more ${unknown === 1 ? 'raider was' : 'raiders were'} only in raids that don't say what anybody wore.`)] : []));
}
})(globalThis.WDW = globalThis.WDW || {});
