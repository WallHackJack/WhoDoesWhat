// The guild's Weekly tab: everything of one week of raids on one page, out of the raids kept in this
// browser (totals.js hands them over). The raids and bosses, every raider's grade, deaths and gold, what
// killed people, and which enchants and spell ranks to fix before the next raid.
//
// Grading a raid takes a while, so what is worked out of each is kept (IndexedDB "wdw-week") until
// the next version of the site, whose grades may differ. Only the week on the page is ever read. The guild's
// Enchants tab (worn.js) keeps what it needs there too.
(function (WDW) {
'use strict';

const { el, displayName } = WDW, DAY = 86400, WEEK = 7 * DAY;
const VERSION = new URL(document.currentScript.src).searchParams.get('v') || '';
// The raiders shown until the rest are asked for.
const FIRST = 40, WORST = 15;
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

// How full the bosses still were at the lowest, 0 to 1.
function leftOf(detail) {
  const bosses = WDW.bossesOf(detail).filter((b) => b.hp.length), most = bosses.reduce((sum, b) => sum + b.max, 0);
  return most ? bosses.reduce((sum, b) => sum + (b.died === undefined ? Math.min(...b.hp.map((h) => h[1])) : 0) * b.max, 0) / most : null;
}

// What the page needs of a raid's fights: { pulls, killers, raiders: { [name] = { pulls, marks, bare, ranks } } }, null without any.
function factsIn(all) {
  const result = WDW.fightsOnly(all), fought = result.pulls.filter((p) => p.detail);
  if (!fought.length) return null;
  const out = { killers: {}, raiders: {}, pulls: result.pulls.map((p, i) => ({ i, enc: p.enc, boss: p.boss, at: p.at, kill: p.kill, seconds: p.seconds, deaths: 0, left: p.detail && !p.kill ? leftOf(p.detail) : null })) };
  const graded = new Map();
  for (const r of WDW.gradedRaiders(result)) graded.set(r.who, [...(graded.get(r.who) || []), r]);
  const enchants = new Map(WDW.enchantsOf(result, fought).map((r) => [r.who, r])), ranks = new Map(WDW.lowRanksOf(result, fought).map((r) => [r.who, r.all]));
  for (const who in result.classes) {
    const mine = { pulls: [], marks: {}, bare: null, ranks: [] };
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
    mine.ranks = (ranks.get(who) || []).filter((s) => s.state !== 'free').map(({ name, state, buff, top, low, lower, times }) => ({ name, state, buff, top, lower, times, low: low.map((r) => r.rank) }));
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
    const [cost] = [...marks.values()].sort((a, b) => b.lost - a.lost), last = mine.at(-1);
    return { who, role, sheet, pulls, graded, score: graded ? rated.reduce((s, p) => s + p.score * p.graded, 0) / graded : null, rate: seconds ? pulls.reduce((s, p) => s + (role === 'healer' ? p.healing : p.damage), 0) / seconds : null,
      deaths: pulls.length ? pulls.reduce((s, p) => s + p.deaths, 0) : null, came: sum.people[who].at, gold: WDW.costIn(sum, { [who]: sum.all[who] || {} }, sum.carried), cost: cost && cost.lost >= 0.5 ? cost : null,
      bare: (last && last.bare) || [], ranks: last ? last.ranks : [] };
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

// `firsts`: the encounters never killed before this week.
function bossRows(nights, firsts) {
  const bosses = new Map();
  for (const { raid, sums, facts } of nights) for (const p of facts ? facts.pulls : sums.pulls) {
    const key = p.enc || p.boss;
    if (!bosses.has(key)) bosses.set(key, []);
    bosses.get(key).push({ ...p, raid, known: !!facts });
  }
  return [...bosses].map(([key, pulls]) => {
    const won = pulls.filter((p) => p.kill), least = (list, by) => list.reduce((a, b) => (b[by] < a[by] ? b : a)), tries = pulls.filter((p) => typeof p.left === 'number');
    const best = won.length ? least(won, 'seconds') : tries.length ? least(tries, 'left') : pulls.at(-1), counted = pulls.filter((p) => p.known);
    const row = press('week-boss', () => openRaid(best.raid, best.i ?? -1), WDW.faceOf(pulls[0].enc), el('span', 'what', el('b', '', pulls[0].boss), ...(firsts.has(key) ? [el('small', 'first-kill', 'First kill')] : [])),
      el('span', 'won', el('b', 'killed', String(won.length)), ' ', el('b', 'wiped', String(pulls.length - won.length))),
      won.length ? cell('Fastest', '', best.seconds ? WDW.clock(best.seconds) : '–') : cell('Best try', 'wiped-at', tries.length ? `${Math.max(1, Math.round(best.left * 100))}% left` : '–'),
      cell('Deaths', '', counted.length ? String(counted.reduce((s, p) => s + p.deaths, 0)) : '–'));
    row.title = won.length ? 'Open the fastest kill' : 'Open the best try';
    return row;
  });
}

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

function killers(nights) {
  const count = new Map();
  for (const { facts } of nights) for (const key in facts ? facts.killers : {}) count.set(key, (count.get(key) || 0) + facts.killers[key]);
  const list = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
  return list.length ? el('div', 'char-bars killers', ...list.map(([key, n]) => {
    const [spell, by] = key.split('\n'), meter = el('div', 'meter', el('i'));
    meter.firstChild.style.width = n / list[0][1] * 100 + '%';
    return el('div', 'char-bar', el('span', '', spell, ...(by && by !== spell ? [el('small', '', by)] : [])), el('b', 'n', String(n)), meter);
  })) : null;
}

// What to put right before the next raid, as it was on each raider's last one of the week.
function toFix(raiders, sum) {
  const chips = (...list) => el('td', '', el('div', 'rank-chips', ...list)), count = (r) => r.bare.length + r.ranks.length;
  const rows = raiders.filter(count).sort((a, b) => count(b) - count(a) || a.who.localeCompare(b.who)).map((r) => {
    const name = el('th', '', label(r.who, sum, 20));
    name.scope = 'row';
    return el('tr', '', name, chips(...r.bare.map((slot) => el('span', 'enchant bare', slot))), chips(...r.ranks.map((s) => {
      const often = s.buff ? `on ${some(s.lower, 'raider')}` : s.state === 'bare' ? 'never at the top rank' : `${s.lower} of ${some(s.times, 'cast')}`, box = el('span', 'enchant ' + s.state, WDW.spellPicture(s.name, 18), `${s.name} ${s.low.join(', ')}`);
      const line = `Used rank ${s.low.join(', ')}, ${often}. The top rank is ${s.top}`;
      WDW.tip(box, { name: s.name, line, draw: () => [el('p', '', line)] });
      return box;
    })));
  });
  const head = (name) => { const th = el('th', '', name); th.scope = 'col'; return th; };
  if (!rows.length) return null;
  const body = el('tbody', '', ...(rows.length < WORST + 5 ? rows : rows.slice(0, WORST))), box = el('div', '', el('div', 'enchant-table rank-table', el('table', '', el('thead', '', el('tr', '', el('td'), head('No enchant on'), head('Lower spell ranks'))), body)));
  if (body.childElementCount < rows.length) box.append(press('quiet all', (e) => { e.target.remove(); body.replaceChildren(...rows); }, `Show all ${rows.length} raiders`));
  return box;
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
  const nights = raids.filter(({ raid }) => inside(raid)).map((r) => ({ ...r, facts: null })), lacking = needs.filter(inside), earlier = raids.filter(({ raid }) => within(week.before, week.from)(raid));

  const pick = el('select');
  pick.setAttribute('aria-label', 'Week');
  pick.append(...weeks.map((w) => { const o = el('option', '', w.name); o.value = w.key; return o; }));
  pick.value = week.key;
  pick.addEventListener('change', () => { picked = pick.value; draw().then(() => given.box.querySelector('.week-top select')?.focus({ preventScroll: true })); });
  const step = (by, text, name) => { const to = weeks[weeks.indexOf(week) + by], b = press('quiet', () => { picked = to.key; draw(); }, text); b.disabled = !to; b.title = to ? to.name : ''; b.setAttribute('aria-label', name); return b; };
  const dates = [...nights.map((n) => n.raid.at), ...lacking.map((r) => r.at)].sort((a, b) => a - b), span = [...new Set([dates[0], dates.at(-1)].map(day))].join(' to ');
  const top = el('div', 'week-top', step(1, '‹', 'The week before'), pick, step(-1, '›', 'The week after'), el('span', 'note', `Raids from ${span}`));

  const old = nights.map((n) => n.raid).filter(WDW.isOldRaid), banners = [...asks([...nights.map((n) => n.raid).filter(WDW.isWcl), ...lacking]), ...WDW.askReimport(old)];
  const wait = el('div', 'char-wait', el('p', 'note', 'Grading the raids…'), el('progress')), bar = wait.lastChild;
  Object.assign(bar, { max: nights.length, value: 0 });
  box.replaceChildren(top, ...banners, ...(nights.length ? [wait] : [el('section', 'part', ...lacking.map((raid) => raidRow({ raid })))]));
  if (!nights.length) return;
  for (const night of nights) {
    night.facts = await factsOf(night.raid);
    if (mine !== turn) return;
    bar.value++;
    // Grading holds everything up, so the bar gets a moment to move.
    await new Promise((done) => setTimeout(done));
    if (mine !== turn) return;
  }

  const sum = Object.assign(WDW.addRaids(nights), { count: nights.length }), was = earlier.length ? Object.assign(WDW.addRaids(earlier), { count: earlier.length }) : null;
  const raiders = raidersOf(nights, sum), told = nights.some((n) => n.facts), deaths = told ? nights.reduce((s, n) => s + (n.facts ? n.facts.pulls.reduce((d, p) => d + p.deaths, 0) : 0), 0) : null;
  // Which boss it was goes with the pulls.
  for (const r of raiders) for (const p of r.pulls) { const pull = nights.find((n) => n.raid === p.raid).facts.pulls[p.i]; p.boss = pull.boss; p.kill = pull.kill; }

  // Only called a first kill where that is known: the raid was done before, and none of those times lacks its log.
  const zone = (raid) => raid.zone.replace(/^The /, ''), keyOf = (p) => p.enc || p.boss, past = raids.filter(({ raid }) => raid.at < week.from), killed = new Set(past.flatMap(({ sums }) => sums.pulls).filter((p) => p.kill).map(keyOf));
  const sure = new Set(past.map(({ raid }) => zone(raid)));
  for (const raid of needs) if (raid.at < week.to) sure.delete(zone(raid));
  const firsts = new Set(nights.filter(({ raid }) => sure.has(zone(raid))).flatMap((n) => n.sums.pulls).filter((p) => p.kill && !killed.has(keyOf(p))).map(keyOf));

  const parts = [figures(sum, was, deaths)], section = (title, note, ...inner) => parts.push(WDW.section(title, note, ...inner));
  const best = bestOf(raiders, sum);
  if (best.length) section('Best of the week', '', el('div', 'char-records', ...best));
  const rows = [...nights, ...lacking.map((raid) => ({ raid }))].sort((a, b) => b.raid.at - a.raid.at);
  section('Raids', '', heads('week-raid', '', 'Raid', 'Grade', 'Kills, wipes', 'Raiders', 'Time', 'Deaths', 'Gold'), ...rows.map((n) => raidRow(n, sum)));
  section('Bosses', '', heads('week-boss', '', 'Boss', 'Kills, wipes', 'Fastest kill', 'Deaths'), ...bossRows(nights, firsts));
  section(`Raiders (${raiders.length})`, '', raiderTable(raiders, nights, sum));
  const dead = killers(nights), used = WDW.itemsUsed(sum, sum.all, sum.carried), gone = WDW.costIn(sum, WDW.mergeUses(sum.trashLost, ...sum.pulls.map((p) => p.lost))), pair = [];
  if (dead) pair.push(WDW.section('What killed people', '', dead));
  if (used.length) pair.push(WDW.section('Consumables', '', el('p', 'char-gold', WDW.money(WDW.costIn(sum, sum.all, sum.carried) / raiders.length), el('span', 'note', ' a raider', ...(gone ? [', and ', WDW.money(gone), ' lost to deaths'] : []))), WDW.itemIcons(used)));
  if (pair.length) parts.push(el('div', 'char-pair', ...pair));
  const fix = toFix(raiders, sum);
  if (fix) section('Fix before the next raid', '', fix);
  const mute = nights.filter((n) => !n.facts).length;
  if (mute) parts.push(el('p', 'note', `${some(mute, 'raid')} here ${mute === 1 ? 'has' : 'have'} no fights in ${mute === 1 ? 'it' : 'them'}, so ${mute === 1 ? 'it adds' : 'they add'} no grades or deaths.`));
  box.replaceChildren(top, ...banners, ...parts);
  forget();
}
})(globalThis.WDW = globalThis.WDW || {});
