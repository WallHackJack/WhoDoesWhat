// The window before a file is saved: what it is called and, for the guild's, which raids go in, all of
// them, a month's or those between two days, less any that are unticked.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;
const some = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
const dayOf = (raid) => new Date(raid.at * 1000).toLocaleDateString('en-CA');
const shortDay = (day) => new Date(day + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' });
const monthOf = (month) => new Date(month + '-15T12:00').toLocaleDateString([], { month: 'long', year: 'numeric' });
const DAYS = 'days';

// What is asked about: { raids (or none), name(period), sizeOf(raid, replays), save(name, ids, tell, replays) }, and the ticks.
const PAGE = 25000;
let sizeOf = new Map(), replaysOf = new Map();
let asked = null, ticks = [], typed = false, busy = false;
const picked = () => ticks.filter(([tick]) => tick.checked).map(([, raid]) => raid);

// Those the period names: '' for all, a month as "2026-12", or DAYS for the two dates.
function inPeriod(raid) {
  const period = $('pack-period').value, day = dayOf(raid);
  return !period || (period === DAYS ? (!$('pack-from').value || day >= $('pack-from').value) && (!$('pack-to').value || day <= $('pack-to').value) : day.startsWith(period));
}
function periodSaid() {
  const period = $('pack-period').value, from = $('pack-from').value, to = $('pack-to').value;
  return !period ? '' : period !== DAYS ? monthOf(period) : from && to ? (from === to ? shortDay(from) : `${shortDay(from)} to ${shortDay(to)}`) : from ? `from ${shortDay(from)}` : to ? `until ${shortDay(to)}` : '';
}
function show() {
  if (!typed) $('pack-name').value = asked.name(asked.raids ? (ticks.some(([tick, raid]) => tick.checked !== inPeriod(raid)) ? null : periodSaid()) : '');
  $('pack-dates').hidden = !asked.raids || $('pack-period').value !== DAYS;
  const list = picked(), named = list.filter(WDW.isNamed).length, full = list.length - named;
  $('pack-full').hidden = !asked.raids;
  $('pack-full').className = full ? 'yes' : 'no';
  $('pack-full').replaceChildren(...(full ? [el('b', '', some(full, 'raid')), ` ${full === 1 ? 'goes' : 'go'} in with everything: fights, grades and consumables.`] : ['Tick at least one raid that has a combat log.']));
  $('pack-named').hidden = !named;
  $('pack-named').replaceChildren(el('b', '', some(named, 'raid')), ` ${named === 1 ? 'needs a log. Only its name and' : 'need a log. Only their names and'} Warcraft Logs ${named === 1 ? 'link goes' : 'links go'} in.`);
  const sizes = list.map((raid) => sizeOf.get(raid.id)), added = list.reduce((sum, raid) => sum + (replaysOf.get(raid.id) || 0), 0), bare = PAGE + sizes.reduce((sum, n) => sum + (n || 0), 0) * 1.012, size = bare + ($('pack-replays').checked ? added * 1.012 : 0), over = WDW.tooBig(size), known = !sizes.includes(undefined);
  $('pack-extra').hidden = !added;
  $('pack-extra').querySelector('span').textContent = known ? ` (${WDW.sizeSaid(added)})` : '';
  $('pack-size').hidden = !full;
  $('pack-size').className = !known ? 'wait' : over ? 'no' : 'yes';
  $('pack-weighs').replaceChildren(...(known ? ['About ', el('b', '', WDW.sizeSaid(size))] : ['Working out the size…']));
  // How much of a Discord message it takes up.
  $('pack-room').firstElementChild.style.width = Math.min(100, size / WDW.DISCORD_TAKES * 100) + '%';
  $('pack-fits').textContent = !known ? '' : over ? `Over Discord's 20 MB limit without Nitro. ${$('pack-replays').checked && added && !WDW.tooBig(bare) ? 'Leave out the boss replays' : 'Take fewer raids'}, or send it another way, like Google Drive.` : "Fits in a Discord message, which takes 20 MB.";
  if (!busy) $('pack-save').disabled = !!asked.raids && !full;
}
function pickPeriod() {
  for (const [tick, raid] of ticks) tick.checked = inPeriod(raid);
  note('');
  show();
}
function note(text, bad) {
  $('pack-note').textContent = text;
  $('pack-note').classList.toggle('bad', !!bad);
}

WDW.askPack = function (what) {
  if (busy) return $('pack').showModal();
  asked = what;
  typed = false;
  const raids = [...(asked.raids || [])].reverse(), months = [...new Set(raids.map((raid) => dayOf(raid).slice(0, 7)))];
  $('pack-raids').hidden = !asked.raids;
  $('pack-period').replaceChildren(new Option(`All ${some(raids.length, 'raid')}`, ''), ...months.map((month) => new Option(`${monthOf(month)} (${raids.filter((raid) => dayOf(raid).startsWith(month)).length})`, month)), new Option('Between two days…', DAYS));
  $('pack-from').value = raids.length ? dayOf(raids.at(-1)) : '';
  $('pack-to').value = raids.length ? dayOf(raids[0]) : '';
  ticks = raids.map((raid) => {
    const tick = el('input');
    Object.assign(tick, { type: 'checkbox', checked: true });
    tick.addEventListener('change', () => { note(''); show(); });
    return [tick, raid];
  });
  const logless = (raid) => {
    const box = el('span', 'logless', 'Needs a log');
    WDW.factsOf(raid.id).then(({ codes }) => { box.title = `Only this raid's name goes in the file${codes.length ? ', with the link to its Warcraft Logs report' : ''}, until somebody adds its combat log.`; });
    return box;
  };
  $('pack-list').replaceChildren(...ticks.map(([tick, raid]) => el('label', '', tick, WDW.keptIcon(raid, 32),
    el('span', 'what', el('span', '', el('b', '', WDW.raidName({ label: raid, zone: raid.zone })), ...(WDW.isNamed(raid) ? [logless(raid)] : [])), ...(raid.name ? [el('small', '', WDW.raidName({ zone: raid.zone }))] : [])),
    el('span', 'when', shortDay(dayOf(raid)), el('small', '', WDW.tookIn(raid))), el('span', '', raid.kills ? some(raid.kills, 'kill') : ''))));
  note('');
  show();
  $('pack').showModal();
  $('pack-list').scrollTop = 0;
  $('pack-name').select();
  // Counted one by one, the newest first.
  const mine = sizeOf = new Map(), more = replaysOf = new Map();
  (async () => { for (const raid of raids) { more.set(raid.id, await asked.sizeOf(raid, true)); mine.set(raid.id, await asked.sizeOf(raid)); if (mine !== sizeOf) return; } show(); })();
};
$('pack-name').addEventListener('input', () => { typed = !!$('pack-name').value.trim(); });
$('pack-period').addEventListener('change', pickPeriod);
for (const id of ['pack-from', 'pack-to']) $(id).addEventListener('change', pickPeriod);
$('pack-replays').addEventListener('change', () => { note(''); show(); });
$('pack-close').addEventListener('click', () => $('pack').close());
$('pack-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const button = $('pack-save'), name = $('pack-name').value.replace(/\s+/g, ' ').trim() || asked.name('');
  busy = button.disabled = true;
  button.textContent = 'Packing…';
  try {
    const { size, problem } = await asked.save(name, picked().map((raid) => raid.id), (i, all) => { button.textContent = `Packing raid ${i} of ${all}…`; }, $('pack-replays').checked);
    note(problem ? `${problem}.` : `Saved, ${WDW.sizeSaid(size)}. It's in your downloads.${WDW.tooBig(size) ? ` ${WDW.BIG}` : ''}`, problem || WDW.tooBig(size));
  } catch (error) {
    console.error(error);
    note("Couldn't make the file. Reload the page and try again.", true);
  }
  busy = button.disabled = false;
  button.textContent = 'Save the file';
});
})(globalThis.WDW = globalThis.WDW || {});
