// The top of the guild's page (totals.js): its name in large over one of its own fights (live.js), with the
// button that saves the guild's file. And the Overview, the first tab: the newest raids, and what stands out in
// the latest week, a piece of the Weekly tab (week.js). The consumes come under it.
(function (WDW) {
'use strict';

const { el } = WDW;
const NEWEST = 6;
const button = (className, text, act) => { const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', act); return b; };

const press = (id) => document.getElementById(id).click();

// The name over everything. `names` is the heading with the guild's name, `figures` [[class, number, name]], `raids` [{ raid, sums }].
WDW.guildTop = function (names, title, raids, figures) {
  const h2 = el('h2', '', title), words = title.split(/\s+/);
  // How long the longest line is at least, which the size of the letters goes by. Long names take two lines.
  h2.style.setProperty('--letters', Math.max(8, title.length > 18 ? Math.max(Math.ceil(title.length * 0.6), ...words.map((w) => w.length)) : title.length));
  names.prepend(h2);
  const top = el('div', 'hero', names, ...(figures.length ? [el('dl', 'hero-sums', ...figures.map(([name, n, text]) => el('div', name, el('dt', '', text), el('dd', '', n.toLocaleString()))))] : []));
  // For who was given a guild file: what only they have, to send back.
  const own = raids.length && WDW.totalsGuild() && WDW.wasGiven() ? WDW.ownRaids(WDW.totalsGuild()).length : 0;
  if (raids.length) top.append(el('div', 'hero-share', button('', 'Share with guild', () => press('save')), ...(own ? [button('plainly', own === 1 ? 'Send back the raid you added' : `Send back the ${own} raids you added`, () => press('save-own'))] : [el('small', '', 'One file with all your raids in it')])));
  top.append(WDW.guildFights(top, raids));
  return top;
};

// The Overview over the consumes. `raids` [{ raid, sums }] and `needs`, those known only by name, oldest first. What takes
// reading is filled in once the tab is looked at (`WDW.showOverview`).
let waiting = null;
WDW.overview = function (raids, needs) {
  waiting = null;
  if (!raids.length) return [];
  const list = el('div', 'newest'), week = el('div', 'week-best'), count = raids.length + needs.length;
  const newest = [...raids, ...needs.map((raid) => ({ raid }))].sort((a, b) => b.raid.at - a.raid.at).slice(0, NEWEST);
  waiting = { list, newest, week, raids };
  WDW.raidRows(list, newest, false);
  return [WDW.section('Recent raids', '', list, el('div', 'newest-more', ...(count > NEWEST ? [button('quiet', `All ${count} raids`, () => press('whole-raids'))] : []), WDW.addRaidsButton())), week];
};
WDW.showOverview = async function () {
  if (!waiting) return;
  const { list, newest, week, raids } = waiting;
  waiting = null;
  await WDW.raidRows(list, newest, true);
  await WDW.weekInShort(week, raids);
};
})(globalThis.WDW = globalThis.WDW || {});
