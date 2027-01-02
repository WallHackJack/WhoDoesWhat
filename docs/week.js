// The guild's Weekly tab, out of the raids kept in this browser (totals.js hands them over): first who
// used lower spell ranks than they could have, spell by spell and raid by raid, by the rules of a raid's
// Ranks tab (ranks.js). Then the rest of the week: the raids, every raider's grade, deaths and gold, what
// killed people, and missing enchants. Bosses have a tab of their own (Jack took them out here).
//
// Reading a raid takes a while, so what is worked out of each is kept (IndexedDB "wdw-week") until
// the next version of the site, whose grades may differ. Only the week on the page is ever read. The guild's
// Enchants tab (worn.js) keeps what it needs there too.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el, displayName } = WDW, DAY = 86400, WEEK = 7 * DAY;
const VERSION = new URL(document.currentScript.src).searchParams.get('v') || '';
// The raiders shown until the rest are asked for.
const FIRST = 40, WORST = 15, FEW = 5;
// The best of the week was graded for at least this share of whoever was the longest.
const ENOUGH = 1 / 3;

const some = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
const whole = (n) => Math.round(n).toLocaleString();
const day = (at) => new Date(at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' });
const weekday = (at) => new Date(at * 1000).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
// With the hour, since a guild can have two groups in the same raid at once.
const when = (at) => `${weekday(at)}, ${new Date(at * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
const nameOf = (raid) => WDW.raidName({ label: raid, zone: raid.zone });
const press = (className, act, ...inside) => { const b = el('button', className, ...inside); b.type = 'button'; b.addEventListener('click', act); return b; };
const total = (what) => Object.values(what || {}).reduce((sum, d) => sum + d[1], 0);

// ---------------------------------------------------------------------------
// Which weeks there are
// ---------------------------------------------------------------------------

// When the raids last reset before `at`: Tuesday morning, or Wednesday in Europe.
const RESET_DAY = /^Europe\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 3 : 2, RESET_HOUR = 8;
function resetBefore(at) {
  const d = new Date(at * 1000);
  d.setHours(d.getHours() - RESET_HOUR);
  d.setDate(d.getDate() - (d.getDay() - RESET_DAY + 7) % 7);
  d.setHours(RESET_HOUR, 0, 0, 0);
  return d.getTime() / 1000;
}
// [{ key, name, from, to }] that have a raid, the latest first: the last seven days, then from reset to reset.
function weeksOf(raids) {
  const now = Date.now() / 1000, starts = [...new Set(raids.map((raid) => resetBefore(raid.at)))].sort((a, b) => b - a);
  // By way of the calendar, since a week with a clock change isn't 168 hours.
  const next = (from) => resetBefore(from + WEEK + DAY / 2), before = (from) => resetBefore(from - DAY);
  const weeks = starts.map((from) => ({ key: String(from), name: `Week of ${day(from)}`, from, to: next(from), before: before(from) }));
  if (raids.some((raid) => raid.at >= now - WEEK)) weeks.unshift({ key: 'last', name: 'Last 7 days', from: now - WEEK, to: Infinity, before: now - 2 * WEEK });
  return weeks;
}
const within = (from, to) => ({ at }) => at >= from && at < to;

// ---------------------------------------------------------------------------
// One raid
// ---------------------------------------------------------------------------

// What the page needs of a raid's fights: { pulls, killers, raiders: { [name] = { pulls, marks, bare } } }, null without any.
function factsIn(all) {
  const result = WDW.fightsOnly(all), fought = result.pulls.filter((p) => p.detail);
  if (!fought.length) return null;
  const out = { killers: {}, raiders: {}, pulls: result.pulls.map((p, i) => ({ i, enc: p.enc, boss: p.boss, at: p.at, kill: p.kill, seconds: p.seconds, deaths: 0 })) };
  const graded = new Map();
  for (const r of WDW.gradedRaiders(result)) graded.set(r.who, [...(graded.get(r.who) || []), r]);
  const enchants = new Map(WDW.enchantsOf(result, fought).map((r) => [r.who, r]));
  for (const who in result.classes) {
    const mine = { pulls: [], marks: {}, bare: [] };
    result.pulls.forEach((p, i) => {
      const d = p.detail;
      if (!d || !(d.gear[who] || d.tally[who])) return;
      const look = WDW.look(d, who), tally = d.tally[who] || {}, one = { i, seconds: d.seconds, damage: look.damage, healing: total(tally.healing) + total(tally.shields), deaths: look.deaths.length };
      out.pulls[i].deaths += look.deaths.length;
      for (const { hits } of look.deaths) {
        const last = hits.at(-1), key = last && last.spell ? `${last.spell === 'Melee' ? 'Melee hits' : last.spell}\n${last.by || p.boss}` : 'Unknown\n';
        out.killers[key] = (out.killers[key] || 0) + 1;
      }
      // A druid can be graded as cat and as bear: what they were for longer.
      const [best] = (graded.get(who) || []).filter((r) => r.pulls[i]).sort((a, b) => b.pulls[i].seconds - a.pulls[i].seconds);
      if (best) {
        const g = best.pulls[i], { key, role } = best.sheet;
        Object.assign(one, { score: g.score, graded: g.seconds, sheet: key, role });
        for (const m of g.marks) if (m.lost) {
          const mark = mine.marks[`${key}\n${m.name}`] = mine.marks[`${key}\n${m.name}`] || { sheet: key, name: m.name, lost: 0, worst: 0, says: '' };
          mark.lost += m.lost * g.seconds;
          if (m.lost > mark.worst) Object.assign(mark, { worst: m.lost, says: `${p.boss}: ${m.fix(m)}` });
        }
      }
      mine.pulls.push(one);
    });
    if (!mine.pulls.length) continue;
    mine.marks = Object.values(mine.marks);
    if (enchants.has(who)) mine.bare = WDW.bareSlots(enchants.get(who));
    out.raiders[displayName(who)] = mine;
  }
  return out;
}

const STORE = 'facts', known = new Map();
let base = null;
const answer = (request) => new Promise((done, failed) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => failed(request.error);
});
const open = () => (base = base || (() => {
  const request = indexedDB.open('wdw-week', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return answer(request).then((db) => { db.onversionchange = () => { db.close(); base = null; }; return db; });
})().catch((e) => { base = null; throw e; }));
async function stored(mode, work) {
  try { return await answer(work((await open()).transaction(STORE, mode).objectStore(STORE))); } catch (e) { console.warn(e); return undefined; }
}
const forget = WDW.forgetWorked = async function () {
  const kept = new Set(WDW.keptGroups().flat().map((raid) => raid.id));
  for (const key of await stored('readonly', (store) => store.getAllKeys()) || []) if (!kept.has(key.split('\n')[0])) await stored('readwrite', (store) => store.delete(key));
};
// What `work` makes of a raid's whole result, worked out once for each `version`. Null if it can't be read.
const worked = WDW.workedOut = async function (raid, what, version, work) {
  const key = `${raid.id}\n${what}`;
  if (known.has(key)) return known.get(key);
  const had = await stored('readonly', (store) => store.get(key));
  let facts = had && had.version === version ? had.facts : null;
  if (!had || had.version !== version) {
    try { facts = work((await WDW.unpackRaid(await WDW.keptBytes(raid.id))).result); } catch (e) { console.error(e); return null; }
    await stored('readwrite', (store) => store.put({ version, facts }, key));
  }
  known.set(key, facts);
  return facts;
};
const factsOf = (raid) => worked(raid, 'facts', VERSION, (result) => {
  WDW.markCuts(WDW.fightsOnly(result).pulls);
  WDW.ownWindfury(result);
  return factsIn(result);
});
const ranksOf = (raid) => worked(raid, 'ranks', VERSION, (all) => {
  const result = WDW.fightsOnly(all), pulls = result.pulls.filter((p) => p.detail), seen = WDW.ranksSeen(result, pulls);
  return pulls.length ? Object.fromEntries(Object.entries(seen).map(([who, spells]) => [displayName(who), spells])) : null;
});

// ---------------------------------------------------------------------------
// The week as one
// ---------------------------------------------------------------------------

// Every raider of `nights`, [{ raid, sums, facts }] oldest first, with what they did in all of them.
function raidersOf(nights, sum) {
  return Object.keys(sum.people).map((who) => {
    const mine = nights.filter((n) => n.facts && n.facts.raiders[who]).map((n) => ({ raid: n.raid, ...n.facts.raiders[who] })), pulls = mine.flatMap((n) => n.pulls.map((p) => ({ ...p, raid: n.raid })));
    const rated = pulls.filter((p) => p.score !== undefined), graded = rated.reduce((s, p) => s + p.graded, 0), seconds = pulls.reduce((s, p) => s + p.seconds, 0);
    // As what they were graded the longest, for the role and what cost them the most.
    const time = {};
    for (const p of rated) time[p.sheet] = (time[p.sheet] || 0) + p.graded;
    const sheet = Object.keys(time).sort((a, b) => time[b] - time[a])[0], role = (rated.find((p) => p.sheet === sheet) || {}).role || '';
    const marks = new Map();
    for (const n of mine) for (const m of n.marks) if (m.sheet === sheet) {
      const one = marks.get(m.name) || { name: m.name, lost: 0, worst: 0, says: '' };
      one.lost += m.lost / time[sheet];
      if (m.worst > one.worst) Object.assign(one, { worst: m.worst, says: `${m.says} (${day(n.raid.at)})` });
      marks.set(m.name, one);
    }
    const [cost] = [...marks.values()].sort((a, b) => b.lost - a.lost);
    return { who, role, sheet, pulls, graded, score: graded ? rated.reduce((s, p) => s + p.score * p.graded, 0) / graded : null, rate: seconds ? pulls.reduce((s, p) => s + (role === 'healer' ? p.healing : p.damage), 0) / seconds : null,
      deaths: pulls.length ? pulls.reduce((s, p) => s + p.deaths, 0) : null, came: sum.people[who].at, gold: WDW.costIn(sum, { [who]: sum.all[who] || {} }, sum.carried), cost: cost && cost.lost >= 0.5 ? cost : null, bare: mine.length ? mine.at(-1).bare : [] };
  });
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const label = WDW.weekLabel = function (who, sum, size = 22) {
  const out = el('span', 'week-who'), name = el('b', '', who), className = sum.classes[who], icon = WDW.specIcon(className, sum.specs[who] || '');
  name.style.color = (WDW.CLASSES[className] || {}).color || '';
  if (icon) { const img = WDW.picture(icon, '', size); img.className = 'spec'; img.title = WDW.specName(className, sum.specs[who] || ''); out.append(img); }
  out.append(name);
  return out;
};
const cell = (of, className, ...inside) => { const c = el('span', className, ...inside); c.dataset.of = of; return c; };
// Opens a raid's Tempo tab: at a fight or all of them, for a raider or everybody.
function openRaid(raid, pull = -1, who = '', sheet = '') {
  WDW.hideTip();
  const chosen = who && sheet ? `${who} ${sheet}` : '';
  WDW.openKept(raid.id, { tab: 'tempo', tempo: { fight: pull, first: -1, wanted: pull < 0 ? chosen : '', chosen }, stats: {} });
}
const grade = (score) => (score === null ? el('span', 'none', '–') : WDW.badge(WDW.letter(score), score));

function figures(sum, was, deaths) {
  const gold = WDW.costIn(sum, sum.all, sum.carried), hours = (s) => Math.max(1, Math.round(s / 3600));
  const one = (className, text, n, before) => el('span', className, el('b', '', n.toLocaleString()), text, ...(was ? [el('small', '', before === undefined ? '\u00a0' : `was ${before.toLocaleString()}`)] : []));
  const box = el('div', 'totals', el('div', 'total', el('span', 'name', 'Gold spent'), WDW.money(gold)), el('div', 'figures', one('came', 'Raids', sum.count, was && was.count), one('spent', 'Hours', hours(sum.seconds), was && hours(was.seconds)),
    one('killed', 'Kills', sum.kills, was && was.kills), one('wiped', 'Wipes', sum.wipes, was && was.wipes), ...(deaths === null ? [] : [one('died', 'Deaths', deaths)])));
  if (was) {
    box.querySelector('.total').append(el('small', '', 'was ', WDW.money(WDW.costIn(was, was.all, was.carried))));
    box.title = '"Was" is the week before';
  }
  return box;
}

function raidRow({ raid, sums, facts }, sum) {
  if (!sums) {
    const row = el('div', 'week-raid lacks', WDW.keptIcon(raid, 48), el('span', 'what', el('b', '', nameOf(raid)), el('small', '', when(raid.at))), el('span', 'need', 'Needs a log', ...WDW.reportLinks(raid.codes, 'Report').flatMap((link) => [' · ', link])));
    return row;
  }
  const kills = sums.pulls.filter((p) => p.kill).length, rated = facts ? Object.values(facts.raiders).flatMap((r) => r.pulls).filter((p) => p.score !== undefined) : [], time = rated.reduce((s, p) => s + p.graded, 0);
  const row = press('week-raid', () => openRaid(raid), WDW.keptIcon(raid, 48), el('span', 'what', el('b', '', nameOf(raid)), el('small', '', when(raid.at))),
    grade(time ? rated.reduce((s, p) => s + p.score * p.graded, 0) / time : null), el('span', 'won', el('b', 'killed', String(kills)), ' ', el('b', 'wiped', String(sums.pulls.length - kills))),
    cell('Raiders', '', String(raid.who.length)), cell('Time', '', WDW.tookIn(raid) || '–'), cell('Deaths', '', facts ? String(facts.pulls.reduce((s, p) => s + p.deaths, 0)) : '–'),
    cell('Gold', 'gold', WDW.money(WDW.costIn(sum, sums.all, Object.fromEntries(Object.entries(sums.carried || {}).map(([who, spells]) => [who, Object.fromEntries(Object.entries(spells).map(([spell, s]) => [spell, [s]]))]))))));
  row.title = 'Open this raid';
  return row;
}
const heads = (className, ...names) => el('div', className + ' heads', ...names.map((name) => el('span', '', name)));

function bestOf(raiders, sum) {
  const pulls = raiders.flatMap((r) => r.pulls.map((p) => ({ ...p, who: r.who }))), longest = Math.max(0, ...raiders.map((r) => r.graded));
  const top = (list, value) => (list.length ? list.reduce((a, b) => (value(b) > value(a) ? b : a)) : null), out = [];
  const tile = (title, value, who, under, act) => { const b = press('char-record', act, el('span', '', title), value, el('small', '', label(who, sum, 18), under)); out.push(b); };
  const steady = top(raiders.filter((r) => r.score !== null && r.graded >= longest * ENOUGH), (r) => r.score), one = top(pulls.filter((p) => p.score !== undefined), (p) => p.score);
  const kills = pulls.filter((p) => p.kill), hit = top(kills, (p) => p.damage / p.seconds), heal = top(kills, (p) => p.healing / p.seconds), at = (p) => `${p.boss}, ${day(p.raid.at)}`;
  if (steady) tile('Best grade', grade(steady.score), steady.who, `Over ${some(steady.pulls.filter((p) => p.score !== undefined).length, 'pull')}`, () => WDW.openCharacters(steady.who));
  if (one) tile('Best pull', grade(one.score), one.who, at(one), () => openRaid(one.raid, one.i, one.who, one.sheet));
  if (hit && hit.damage) tile('Most damage a second', el('b', '', whole(hit.damage / hit.seconds)), hit.who, at(hit), () => openRaid(hit.raid, hit.i, hit.who, hit.sheet));
  if (heal && heal.healing) tile('Most healing a second', el('b', '', whole(heal.healing / heal.seconds)), heal.who, at(heal), () => openRaid(heal.raid, heal.i, heal.who, heal.sheet));
  return out;
}

// The raiders as a table that sorts by whatever column is pressed. Those without a number come last.
const COLUMNS = [['Grade', (r) => r.score], ['Raider', null], ['Raids', (r) => r.came.size], ['Per second', (r) => r.rate], ['Deaths', (r) => r.deaths], ['Gold', (r) => r.gold], ['Costs them most', (r) => r.cost && r.cost.lost]];
let sorted = 'Grade';
function raiderTable(raiders, nights, sum) {
  const box = el('div', 'week-raiders'), logged = nights.filter((n) => n.sums);
  let everyone = false;
  const row = (r) => {
    const line = press('week-raider', () => WDW.openCharacters(r.who), grade(r.score), label(r.who, sum),
      cell('Raids', 'came', el('b', '', String(r.came.size)), el('span', 'portion pieces', ...logged.map((_, n) => { const i = el('i', r.came.has(n) ? 'came' : ''); i.style.flexGrow = 1; return i; }))),
      cell(r.role === 'healer' ? 'Healing' : 'Damage', r.role === 'healer' ? 'heals' : '', r.rate === null ? '–' : whole(r.rate)), cell('Deaths', '', r.deaths === null ? '–' : String(r.deaths)), cell('Gold', 'gold', WDW.money(r.gold)), el('span', 'costs'));
    line.style.setProperty('--edge', (WDW.CLASSES[sum.classes[r.who]] || {}).color || 'var(--line)');
    if (r.cost) {
      const text = el('span', 'hint', r.cost.name);
      WDW.tip(text, { name: r.cost.name, line: `Worst on ${r.cost.says}`, draw: () => [el('p', '', `Worst on ${r.cost.says}`)] });
      line.lastChild.append(text, el('b', '', `−${r.cost.lost.toFixed(1)}`));
    }
    const said = r.role === 'healer' ? 'healing' : 'damage';
    line.children[3].title = r.rate === null ? '' : `${whole(r.rate)} ${said} a second, over every boss fight`;
    return line;
  };
  const draw = () => {
    const by = COLUMNS.find(([name]) => name === sorted)[1], value = (r) => by(r) ?? -1;
    const list = [...raiders].sort((a, b) => (by ? value(b) - value(a) : 0) || a.who.localeCompare(b.who)), shown = everyone || list.length < FIRST + 5 ? list : list.slice(0, FIRST);
    box.replaceChildren(el('div', 'week-raider heads', ...COLUMNS.map(([name]) => {
      const b = press('plainly', () => { sorted = name; draw(); [...box.querySelectorAll('.heads button')].find((x) => x.textContent === name).focus({ preventScroll: true }); }, name);
      b.setAttribute('aria-pressed', name === sorted);
      b.title = name === 'Per second' ? 'Damage a second over every boss fight, or healing for healers. Click to sort' : name === 'Costs them most' ? 'What took the most points off their grade, a pull. Click to sort' : 'Click to sort';
      return b;
    })), ...shown.map(row), ...(shown.length < list.length ? [press('quiet all', () => { everyone = true; draw(); }, `Show all ${list.length} raiders`)] : []));
  };
  draw();
  return box;
}

function killers(nights, most = 8) {
  const count = new Map();
  for (const { facts } of nights) for (const key in facts ? facts.killers : {}) count.set(key, (count.get(key) || 0) + facts.killers[key]);
  const list = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, most);
  return list.length ? el('div', 'char-bars killers', ...list.map(([key, n]) => {
    const [spell, by] = key.split('\n'), meter = el('div', 'meter', el('i'));
    meter.firstChild.style.width = n / list[0][1] * 100 + '%';
    return el('div', 'char-bar', el('span', '', spell, ...(by && by !== spell ? [el('small', '', by)] : [])), el('b', 'n', String(n)), meter);
  })) : null;
}

// Everybody's lower ranks over all of `nights`, as a raid's Ranks tab has them, each spell with what it was in each raid.
function lowRanks(nights, classes) {
  const all = {};
  for (const { raid, ranks } of nights) for (const who in ranks || {}) for (const name in ranks[who]) {
    const spells = all[who] = all[who] || {}, seen = spells[name] = spells[name] || new Map();
    for (const r of ranks[who][name]) {
      const known = seen.get(r.rank) || { ...r, times: 0, on: new Set(), raids: [] };
      seen.set(r.rank, known);
      for (const one of r.on) known.on.add(one);
      known.times = known.on.size || known.times + r.times;
      known.raids.push({ raid, times: r.times });
    }
  }
  for (const who in all) for (const name in all[who]) all[who][name] = [...all[who][name].values()];
  const found = WDW.lowRanksIn(all, classes);
  for (const { all: spells } of found) for (const s of spells) {
    const raids = [...new Set(s.ranks.flatMap((r) => r.raids.map((x) => x.raid)))].sort((a, b) => a.at - b.at);
    const count = (list, raid) => list.reduce((sum, r) => sum + r.raids.filter((x) => x.raid === raid).reduce((n, x) => n + x.times, 0), 0);
    s.nights = raids.map((raid) => ({ raid, low: count(s.low, raid), times: count(s.ranks, raid) }));
    if (raids.length > 1) s.more = s.nights.map((n) => `${nameOf(n.raid)}, ${day(n.raid.at)}: ${oftenIn(s, n)}`);
  }
  return found;
}
const oftenIn = (s, { low, times }) => (s.buff ? (low ? `lower on ${some(low, 'raider')}` : 'top rank only') : low === times ? `all ${times}` : `${low} of ${times}`);

const wrong = (r) => r.all.filter((s) => s.state !== 'free');
// Who used lower ranks by mistake, the worst first.
function worstFirst(found) {
  const bare = (r) => wrong(r).filter((s) => s.state === 'bare').length, casts = (r) => wrong(r).reduce((n, s) => n + s.lower, 0);
  return found.filter((r) => wrong(r).length).sort((a, b) => bare(b) - bare(a) || wrong(b).length - wrong(a).length || casts(b) - casts(a) || a.who.localeCompare(b.who));
}
const howOften = (s) => (s.buff ? `On ${some(s.lower, 'raider')}` : s.state === 'bare' ? `All ${some(s.lower, 'cast')}` : `${s.lower.toLocaleString()} of ${some(s.times, 'cast')}`);
// The worst few of them in a line each, with the spell they used the most. Null without any.
function worstRanks(found, sum) {
  const list = worstFirst(found).slice(0, FEW).map((r) => [r.who, wrong(r).sort((a, b) => (b.state === 'bare') - (a.state === 'bare') || b.lower - a.lower)[0]]);
  return list.length ? el('div', 'low-few', ...list.map(([who, s]) => el('div', '', WDW.spellPicture(s.name, 32), el('span', '', label(who, sum, 18), el('small', '', s.name)), el('span', 'ranks', `Rank ${s.low.map((x) => x.rank).join(', ')}`, el('small', '', `top is ${s.top}`)), el('span', 'often', howOften(s))))) : null;
}

// The downranks in full: a line for every spell of every raider that wasn't at its top rank, with each raid it
// was cast in. Ranks most likely picked on purpose, healing above all, are small and apart under it.
function downranks(found, sum) {
  const chosen = (r) => r.all.filter((s) => s.state === 'free');
  const byName = (a, b) => a.who.localeCompare(b.who), bad = worstFirst(found);
  const free = found.filter((r) => chosen(r).length).sort(byName), clean = found.filter((r) => !r.all.length).sort(byName), out = [];
  const raidChip = (s, night) => {
    const b = press('down-raid' + (night.low ? '' : ' fine'), () => { WDW.hideTip(); WDW.openKept(night.raid.id, { tab: 'ranks' }); }, `${nameOf(night.raid)}, ${day(night.raid.at)}`, el('b', '', s.buff && night.low ? some(night.low, 'raider') : oftenIn(s, night)));
    b.title = "Open this raid's Ranks tab";
    return b;
  };
  const groups = bad.map((r) => el('div', 'down-raider', label(r.who, sum), el('div', '', ...wrong(r).map((s) => {
    const last = s.nights.at(-1), share = howOften(s);
    return el('div', 'down-spell ' + s.state, el('span', 'spell', WDW.spellPicture(s.name, 28), el('b', '', s.name)),
      el('span', 'ranks', `Rank ${s.low.map((x) => x.rank).join(', ')}`, el('small', '', `top is ${s.top}`)),
      el('span', 'often', share, el('small', '', s.state === 'bare' ? 'never at the top rank' : last.low ? 'at a lower rank' : `top rank only since ${day(last.raid.at)}`)),
      el('span', 'down-raids', ...s.nights.map((night) => raidChip(s, night))));
  }))));
  if (groups.length) {
    const list = el('div', '', ...(groups.length < WORST + 5 ? groups : groups.slice(0, WORST)));
    out.push(el('div', 'down-raider heads', el('span', '', 'Raider'), el('div', 'down-spell', ...['Spell', 'Used', 'How often', 'In which raids'].map((text) => el('span', '', text)))), list);
    if (list.childElementCount < groups.length) out.push(press('quiet all', (e) => { e.target.remove(); list.append(...groups.slice(WORST)); }, `Show all ${groups.length} raiders`));
  } else out.push(el('p', '', 'Nobody used a lower rank by mistake.'));
  if (free.length) {
    const table = WDW.rankTable(free.map((r) => ({ who: r.who, all: chosen(r) })), (r) => label(r.who, sum, 20)).find((x) => x.classList.contains('rank-table'));
    out.push(el('h4', '', `Likely on purpose, like healing (${free.length})`), table);
    const later = free.length < 13 ? [] : [...table.querySelectorAll('tbody tr')].slice(8);
    for (const row of later) row.hidden = true;
    if (later.length) out.push(press('quiet all', (e) => { e.target.remove(); for (const row of later) row.hidden = false; }, `Show all ${free.length} raiders`));
  }
  if (clean.length) {
    const names = clean.map((r) => r.who), text = el('span', 'hint', `${some(clean.length, 'raider')} used only top ranks`);
    WDW.tip(text, { name: 'Only top ranks', line: names.join(', '), draw: () => [el('p', '', names.join(', '))] });
    out.push(el('p', 'note', text, '. From boss fights only.'));
  }
  return WDW.section(`Downranked spells (${bad.length})`, '', ...out);
}

// Missing enchants, as each raider was in their last raid of the week.
function unenchanted(raiders, sum) {
  const rows = raiders.filter((r) => r.bare.length).sort((a, b) => b.bare.length - a.bare.length || a.who.localeCompare(b.who)).map((r) => el('div', 'week-bare', label(r.who, sum, 20), el('div', 'rank-chips', ...r.bare.map((slot) => el('span', 'enchant bare', slot)))));
  if (!rows.length) return null;
  const box = el('div', 'enchant-table', ...(rows.length < WORST + 5 ? rows : rows.slice(0, WORST)));
  return el('div', '', box, ...(box.childElementCount < rows.length ? [press('quiet all', (e) => { e.target.remove(); box.append(...rows.slice(WORST)); }, `Show all ${rows.length} raiders`)] : []));
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

// What totals.js last handed over, which week is picked, and what is drawn.
let given = null, picked = '', turn = 0, drawn = null;

// `box` is the tab's panel, `raids` [{ raid, sums }] and `needs` the raids known only by name, both oldest
// first; `asks(raids)` is the banner for those that need a log.
WDW.giveWeek = function (what) { given = what; drawn = null; };
WDW.showWeek = function () { if (given && drawn !== given) { drawn = given; draw(); } };

async function draw() {
  const mine = ++turn, { box, raids, needs, asks } = given, every = [...raids.map((r) => r.raid), ...needs], weeks = weeksOf(every);
  if (!weeks.length) { box.replaceChildren(el('p', 'empty', 'No raids yet.')); return; }
  const week = weeks.find((w) => w.key === picked) || weeks[0], inside = within(week.from, week.to);
  const nights = raids.filter(({ raid }) => inside(raid)).map((r) => ({ ...r })), lacking = needs.filter(inside), earlier = raids.filter(({ raid }) => within(week.before, week.from)(raid));

  const pick = el('select');
  pick.setAttribute('aria-label', 'Week');
  pick.append(...weeks.map((w) => { const o = el('option', '', w.name); o.value = w.key; return o; }));
  pick.value = week.key;
  pick.addEventListener('change', () => { picked = pick.value; draw().then(() => given.box.querySelector('.week-top select')?.focus({ preventScroll: true })); });
  const step = (by, text, name) => { const to = weeks[weeks.indexOf(week) + by], b = press('quiet', () => { picked = to.key; draw(); }, text); b.disabled = !to; b.title = to ? to.name : ''; b.setAttribute('aria-label', name); return b; };
  const dates = [...nights.map((n) => n.raid.at), ...lacking.map((r) => r.at)].sort((a, b) => a - b), span = [...new Set([dates[0], dates.at(-1)].map(day))].join(' to ');
  const top = el('div', 'week-top', step(1, '‹', 'The week before'), pick, step(-1, '›', 'The week after'), el('span', 'note', `Raids from ${span}`));

  const old = nights.map((n) => n.raid).filter(WDW.isOldRaid), banners = WDW.askBox([...asks([...nights.map((n) => n.raid).filter(WDW.isWcl), ...lacking]), ...WDW.askReimport(old)]);
  box.replaceChildren(top, ...banners, ...(nights.length ? [] : [el('section', 'part', ...lacking.map((raid) => raidRow({ raid })))]));
  if (!nights.length || !await reading(box, nights, 'ranks', ranksOf, () => mine === turn)) return;

  const sum = WDW.addRaids(nights), found = lowRanks(nights, sum.classes), mute = nights.filter((n) => !n.ranks).length;
  const rest = el('div');
  box.replaceChildren(top, ...banners, ...(found.length ? [downranks(found, sum)] : [el('p', 'empty', 'None of these raids says what anybody cast.')]),
    ...(found.length && mute ? [el('p', 'note', `${some(mute, 'raid')} here ${mute === 1 ? 'has' : 'have'} no fights in ${mute === 1 ? 'it' : 'them'}, so ${mute === 1 ? "it isn't" : "they aren't"} counted.`)] : []), rest);
  const parts = await restOf(rest, { nights, lacking, earlier, sum }, () => mine === turn);
  if (!parts) return;
  rest.replaceChildren(...parts);
  forget();
}

// Which boss it was goes with the raiders' pulls.
function nameBosses(raiders, nights) {
  for (const r of raiders) for (const p of r.pulls) { const pull = nights.find((n) => n.raid === p.raid).facts.pulls[p.i]; p.boss = pull.boss; p.kill = pull.kill; }
}

// For the guild's Overview (overview.js): `list` [{ raid, sums }], without `sums` known only by name, as rows in `box`,
// with their grades and deaths one by one if `read`.
WDW.raidRows = async function (box, list, read) {
  const sum = WDW.addRaids(list.filter((n) => n.sums)), rows = list.map((n) => raidRow(n, sum));
  box.replaceChildren(heads('week-raid', '', 'Raid', 'Grade', 'Kills, wipes', 'Raiders', 'Time', 'Deaths', 'Gold'), ...rows);
  if (read) for (const [i, n] of list.entries()) if (n.sums && !n.raid.brief) {
    const facts = await factsOf(n.raid);
    if (!box.isConnected) return;
    if (facts) rows[i].replaceWith(raidRow({ ...n, facts }, sum));
    await new Promise((done) => setTimeout(done));
  }
};
// And what stands out in the latest week that has any fights to grade: the best, lower ranks and what killed people.
// `raids` is [{ raid, sums }].
WDW.weekInShort = async function (box, raids) {
  for (const week of weeksOf(raids.map((r) => r.raid))) {
    const nights = raids.filter(({ raid }) => within(week.from, week.to)(raid) && !raid.brief).map((r) => ({ ...r })), current = () => box.isConnected;
    if (!nights.length) continue;
    const list = el('div'), all = press('quiet', () => $('whole-week').click(), 'Full weekly report');
    box.replaceChildren(WDW.section(week.key === 'last' ? 'The last 7 days' : week.name, '', list));
    if (!await reading(list, nights, 'facts', factsOf, current)) return;
    const sum = WDW.addRaids(nights), raiders = raidersOf(nights, sum);
    nameBosses(raiders, nights);
    const tiles = bestOf(raiders, sum), dead = killers(nights, FEW);
    if (!tiles.length && !dead) continue;
    list.replaceChildren(el('div', 'char-records', ...tiles));
    if (!await reading(list, nights, 'ranks', ranksOf, current)) return;
    const low = worstRanks(lowRanks(nights, sum.classes), sum), pair = [...(low ? [WDW.section('Downranked spells', '', low)] : []), ...(dead ? [WDW.section('What killed people', '', dead)] : [])];
    list.append(el('div', 'char-pair', ...pair), all);
    return;
  }
  box.replaceChildren();
};

// Fills in `key` of every night with a bar in `box` meanwhile. False if the page has gone on to something else.
async function reading(box, nights, key, work, current) {
  const wait = el('div', 'char-wait', el('p', 'note', 'Reading the raids…'), el('progress')), bar = wait.lastChild;
  Object.assign(bar, { max: nights.length, value: 0 });
  box.append(wait);
  for (const night of nights) {
    night[key] = await work(night.raid);
    if (!current()) return false;
    bar.value++;
    // The work holds everything up, so the bar gets a moment to move.
    await new Promise((done) => setTimeout(done));
    if (!current()) return false;
  }
  wait.remove();
  return true;
}

// The rest of the week, or null if the page has gone on to something else.
async function restOf(box, { nights, lacking, earlier, sum }, current) {
  if (!await reading(box, nights, 'facts', factsOf, current)) return null;
  sum.count = nights.length;
  const was = earlier.length ? Object.assign(WDW.addRaids(earlier), { count: earlier.length }) : null;
  const raiders = raidersOf(nights, sum), told = nights.some((n) => n.facts), deaths = told ? nights.reduce((s, n) => s + (n.facts ? n.facts.pulls.reduce((d, p) => d + p.deaths, 0) : 0), 0) : null;
  nameBosses(raiders, nights);

  const parts = [figures(sum, was, deaths)], section = (title, note, ...inner) => parts.push(WDW.section(title, note, ...inner));
  const best = bestOf(raiders, sum);
  if (best.length) section('Best of the week', '', el('div', 'char-records', ...best));
  const rows = [...nights, ...lacking.map((raid) => ({ raid }))].sort((a, b) => b.raid.at - a.raid.at);
  section('Raids', '', heads('week-raid', '', 'Raid', 'Grade', 'Kills, wipes', 'Raiders', 'Time', 'Deaths', 'Gold'), ...rows.map((n) => raidRow(n, sum)));
  section(`Raiders (${raiders.length})`, '', raiderTable(raiders, nights, sum));
  const dead = killers(nights), used = WDW.itemsUsed(sum, sum.all, sum.carried), gone = WDW.costIn(sum, WDW.mergeUses(sum.trashLost, ...sum.pulls.map((p) => p.lost))), pair = [];
  if (dead) pair.push(WDW.section('What killed people', '', dead));
  if (used.length) pair.push(WDW.section('Consumables', '', el('p', 'char-gold', WDW.money(WDW.costIn(sum, sum.all, sum.carried) / raiders.length), el('span', 'note', ' a raider', ...(gone ? [', and ', WDW.money(gone), ' lost to deaths'] : []))), WDW.itemIcons(used)));
  if (pair.length) parts.push(el('div', 'char-pair', ...pair));
  const plain = unenchanted(raiders, sum);
  if (plain) section('Missing enchants', '', plain);
  return parts;
}
})(globalThis.WDW = globalThis.WDW || {});
