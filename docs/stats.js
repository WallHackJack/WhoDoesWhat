// The Stats tab: pick a class, then its raiders side by side over the night, and the best
// graded pulls, tonight's and every one this browser has read.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el, percent } = WDW, { length } = WDW.spans;

let shown = null, chosen = '', hidden = new Set(), killsOnly = false, ladder = 'tonight';
const whole = (n) => Math.round(n).toLocaleString();

// ---------------------------------------------------------------------------
// Adding a raider up
// ---------------------------------------------------------------------------

function sums(who, pulls) {
  const mine = { who, pulls: 0, seconds: 0, alive: 0, damage: {}, healing: {}, taken: {}, casts: {}, interrupts: 0, dispels: 0, deaths: 0, dead: 0, looks: [] };
  const merge = (into, from) => { for (const name in from) { const to = into[name] = into[name] || [0, 0, 0]; from[name].forEach((n, i) => { to[i] += n; }); } };
  for (const { detail } of pulls) {
    const look = WDW.look(detail, who), casts = look.mine.filter((c) => c.t >= 0);
    if (!casts.length && !detail.tally[who]) continue;
    mine.looks.push(look);
    mine.pulls++;
    mine.seconds += detail.seconds;
    mine.alive += detail.seconds - length(look.dead);
    mine.deaths += look.deaths.length;
    mine.dead += length(look.dead);
    const t = detail.tally[who];
    if (t) { merge(mine.damage, t.damage); merge(mine.healing, t.healing); merge(mine.taken, t.taken); mine.interrupts += t.interrupts; mine.dispels += t.dispels; }
    for (const c of casts) { const name = WDW.spellName(detail, c.spell); mine.casts[name] = (mine.casts[name] || 0) + 1; }
  }
  mine.total = (what) => Object.values(mine[what]).reduce((sum, d) => sum + d[1], 0);
  return mine;
}

// Averages over the night, each fight weighing as much as it lasted.
function average(looks, get) {
  let sum = 0, all = 0;
  for (const look of looks) { const share = get(look); if (share !== null) { sum += share * look.seconds; all += look.seconds; } }
  return all ? sum / all : null;
}
function uses(looks, { spells, cooldown, resets, shared }) {
  const out = { used: 0, possible: 0 };
  for (const look of looks) { const u = look.uses(spells, cooldown, resets, shared); out.used += u.used; out.possible += u.possible; }
  return out;
}
const outOf = ({ used, possible }) => (possible ? { value: used / possible, text: `${used} of ${possible}`, full: 1 } : null);
const plain = (value, text = whole(value)) => ({ value, text });

// [name, cell for a raider's sums]; a row nobody has anything in is left out.
function rowsFor(people, kits) {
  const per = (n, m) => (m.alive ? n / m.alive * 60 : 0), groups = [];
  const graded = new Map(WDW.gradedRaiders(killsOnly ? { ...shown, pulls: shown.pulls.filter((p) => p.kill) } : shown).map((r) => [r.who, r]));
  groups.push(['Overview', [
    ['Grade', (m) => { const g = graded.get(m.who); return g ? { value: g.score, text: `${g.letter} ${Math.round(g.score)}`, letter: g.letter, full: 100 } : null; }],
    ['Fights', (m) => plain(m.pulls)],
    ['Damage a second', (m) => plain(m.total('damage') / (m.seconds || 1))],
    ['Healing a second', (m) => (m.total('healing') / (m.seconds || 1) >= 20 ? plain(m.total('healing') / m.seconds) : null)],
    ['Casts a minute', (m) => { const n = per(Object.values(m.casts).reduce((a, b) => a + b, 0), m); return plain(n, n.toFixed(1)); }],
    ['Deaths', (m) => ({ ...plain(m.deaths), low: true })],
    ['Time dead', (m) => (m.dead ? { ...plain(m.dead, WDW.clock(m.dead)), low: true } : null)],
    ['Interrupts', (m) => (m.interrupts ? plain(m.interrupts) : null)],
    ['Dispels', (m) => (m.dispels ? plain(m.dispels) : null)],
  ]]);
  // Each spec's own bars, for whoever plays it.
  const sheets = new Map(people.map((m) => [m.who, (graded.get(m.who) || {}).sheet]));
  const bars = [...new Set([...sheets.values()].filter(Boolean))].flatMap((s) => s.bars), names = (list) => [...new Set(list.map((b) => b.name))];
  const mineOf = (m, name) => ((sheets.get(m.who) || {}).bars || []).find((b) => b.name === name);
  groups.push(['Kept up', names(bars.filter((b) => b.on && !b.proc)).map((name) => [name, (m) => {
    const bar = mineOf(m, name), sheet = sheets.get(m.who);
    if (!bar) return null;
    const share = average(m.looks, (look) => look.share(bar.spells, bar.on, bar.on === 'self' ? 'anyone' : bar.by || 'me', sheet.within ? sheet.within(look) : look.spans));
    return share === null ? null : { value: share, text: percent(share), full: 1 };
  }])]);
  groups.push(['Cooldowns, used of possible', names(bars.filter((b) => b.cooldown && !b.potion)).map((name) => [name, (m) => {
    const bar = mineOf(m, name);
    return bar && (!bar.ifSeen || bar.spells.some((s) => (kits[m.who] || new Set()).has(s))) ? outOf(uses(m.looks, bar)) : null;
  }])]);
  const finishers = [['Death Mark', 'Death Marks, perfect', (look) => WDW.deathMarks(look).map((d) => d.rank === 3)], ['Ferocious Bite', 'Bites at the right time', (look) => WDW.bites(look).map((b) => b.good)]];
  groups.push(['Finishers', [
    ...finishers.map(([spell, name, get]) => [name, (m) => {
      if (!m.casts[spell]) return null;
      const all = m.looks.flatMap(get);
      return { value: all.filter(Boolean).length / all.length, text: `${all.filter(Boolean).length} of ${all.length}`, full: 1 };
    }]),
    ['Average points spent', (m) => {
      const all = m.looks.flatMap((look) => look.casts(['Death Mark', 'Rupture', 'Eviscerate', 'Slice and Dice', 'Rip', 'Ferocious Bite', 'Kidney Shot', 'Expose Armor'])).map((c) => c.points).filter((n) => n > 0);
      return all.length ? { value: all.reduce((a, b) => a + b, 0) / all.length, text: (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1), full: 5 } : null;
    }],
    ['Energy wasted', (m) => {
      if (!m.looks.some((look) => look.mine.some((c) => c.energy !== null))) return null;
      const share = average(m.looks, (look) => (look.seconds ? length(look.capped) / look.seconds : null));
      return share === null ? null : { value: share, text: percent(share), low: true };
    }],
    ['Biggest hit', (m) => { const hits = m.looks.flatMap((look) => look.detail.hits.filter((h) => h.who === m.who)), top = hits.sort((a, b) => b.amount - a.amount)[0]; return top ? { value: top.amount, text: `${whole(top.amount)} ${top.spell}` } : null; }],
  ]]);
  groups.push(['Potions, used of possible', [
    ['All potions', (m) => outOf(uses(m.looks, { spells: WDW.potionSpells, cooldown: WDW.POTION_SECONDS }))],
    ...[...new Set(people.flatMap((m) => m.looks.flatMap((look) => look.casts([...WDW.potionSpells, ...WDW.runeSpells, ...WDW.stoneSpells]).map((c) => WDW.SPELLS[c.spell][1]))))].sort().map((name) =>
      [name, (m) => { const n = m.looks.reduce((sum, look) => sum + look.mine.filter((c) => (WDW.SPELLS[c.spell] || [])[1] === name).length, 0); return n ? plain(n) : null; }]),
  ]]);
  // What they pressed and what hit, the most first.
  const top = (get, count) => {
    const all = new Map();
    for (const m of people) for (const [name, n] of Object.entries(get(m))) all.set(name, Math.max(all.get(name) || 0, n));
    return [...all].sort((a, b) => b[1] - a[1]).slice(0, count).map(([name]) => name);
  };
  const totals = (what) => (m) => Object.fromEntries(Object.entries(m[what]).map(([name, d]) => [name, d[1]]));
  const items = new Set(Object.values(WDW.SPELLS).map((s) => s[1]));
  groups.push(['Casts a minute', top((m) => Object.fromEntries(Object.entries(m.casts).filter(([name]) => !items.has(name)).map(([name, n]) => [name, per(n, m)])), 20).map((name) =>
    [name, (m) => (m.casts[name] ? { value: per(m.casts[name], m), text: per(m.casts[name], m).toFixed(1), more: `${m.casts[name]} in all` } : null)])]);
  const share = (what, word) => (name) => [name, (m) => {
    const d = m[what][name];
    return d ? { value: d[1] / (m.total(what) || 1), text: percent(d[1] / (m.total(what) || 1)), more: `${whole(d[1])} ${word} in ${d[0].toLocaleString()} hits, ${percent(d[2] / d[0])} of them critical` } : null;
  }];
  groups.push(['Damage, by share', top(totals('damage'), 14).map(share('damage', 'damage'))]);
  if (people.some((m) => m.total('healing') / (m.seconds || 1) >= 20)) groups.push(['Healing, by share', top(totals('healing'), 10).map(share('healing', 'healing'))]);
  groups.push(['Damage taken from', top(totals('taken'), 12).map((name) => [name, (m) => {
    const d = m.taken[name];
    return d ? { value: d[1], text: whole(d[1]), low: true, more: `${d[0].toLocaleString()} hits` } : null;
  }])]);
  return groups;
}

function table(people, kits) {
  const body = [];
  for (const [title, rows] of rowsFor(people, kits)) {
    const lines = rows.map(([name, get]) => [name, people.map(get)]).filter(([, cells]) => cells.some(Boolean));
    if (!lines.length) continue;
    const head = el('th', '', title);
    head.colSpan = people.length + 1;
    head.scope = 'colgroup';
    body.push(el('tr', 'group', head));
    for (const [name, cells] of lines) {
      const real = cells.filter(Boolean), most = Math.max(...real.map((c) => c.value), 0);
      const best = real.length > 1 && (real[0].low ? Math.min : Math.max)(...real.map((c) => c.value));
      const first = el('th', '', name);
      first.scope = 'row';
      body.push(el('tr', '', first, ...cells.map((c) => {
        if (!c) return el('td', 'none', '–');
        const bar = people.length > 1 || c.full ? el('div', 'meter', el('i')) : '', number = el('b', c.letter ? 'q-' + c.letter : '', c.text);
        if (bar) bar.firstChild.style.width = Math.min(1, c.value / (c.full || most || 1)) * 100 + '%';
        const cell = el('td', real.length > 1 && c.value === best && !real.every((o) => o.value === best) ? 'best' : '', number, bar);
        if (c.more) cell.title = c.more;
        return cell;
      })));
    }
  }
  const corner = el('td'), names = people.map((m) => { const th = el('th', '', WDW.raiderLabel(m.who)); th.scope = 'col'; return th; });
  return el('div', 'compare', el('table', '', el('thead', '', el('tr', '', corner, ...names)), el('tbody', '', ...body)));
}

// ---------------------------------------------------------------------------
// Rankings
// ---------------------------------------------------------------------------

// Every graded pull this browser has seen, kept in it alone.
const KEPT = 'wdw.grades', MOST = 600;
const readKept = () => { try { return JSON.parse(localStorage.getItem(KEPT) || '[]').filter((p) => [p.who, p.sheet, p.title, p.className, p.boss].every((s) => typeof s === 'string') && [p.at, p.score, p.dps].every(Number.isFinite)); } catch { return []; } };
function gradesOf(result) {
  return WDW.gradedRaiders(result).flatMap((r) => r.pulls.map((g, i) => g && { who: WDW.displayName(r.who), sheet: r.sheet.key, title: r.sheet.title, className: r.sheet.className, boss: result.pulls[i].boss,
    at: result.pulls[i].at, kill: result.pulls[i].kill, score: Math.round(g.score * 10) / 10, dps: Math.round(WDW.look(result.pulls[i].detail, r.who).damage / result.pulls[i].detail.seconds), pull: i })).filter(Boolean);
}
function keep(list) {
  const all = new Map(readKept().map((p) => [p.who + p.at + p.sheet, p]));
  for (const { pull, ...p } of list) all.set(p.who + p.at + p.sheet, p);
  try { localStorage.setItem(KEPT, JSON.stringify([...all.values()].sort((a, b) => b.score - a.score).slice(0, MOST))); } catch { /* full or off: tonight's still show */ }
}

function rankings() {
  const now = gradesOf(shown), all = readKept();
  if (!now.length && !all.length) return [];
  const list = (ladder === 'tonight' && now.length ? now : all).filter((p) => !chosen || p.className === chosen).sort((a, b) => b.score - a.score);
  const tab = (key, text) => {
    const b = el('button', 'quiet', text);
    b.type = 'button';
    b.setAttribute('aria-pressed', ladder === key);
    b.addEventListener('click', () => { ladder = key; WDW.redraw($('stats'), draw); });
    return b;
  };
  return [WDW.section('Best pulls', 'Ranked by how it was played, not by damage. Raids you read are remembered in this browser and nowhere else.',
    el('div', 'picks', tab('tonight', 'This raid'), tab('ever', `Every raid read here (${all.length})`)),
    list.length ? el('ol', 'ladder', ...list.slice(0, 25).map((p) => {
      const name = el('span', 'who', p.who), letter = WDW.letter(p.score);
      name.style.color = (WDW.CLASSES[p.className] || {}).color;
      const line = el('li', '', WDW.badge(letter, p.score), el('div', '', name, el('span', 'note', p.title)), el('div', '', el('span', '', p.boss), el('span', p.kill ? 'kill' : 'wipe', p.kill ? 'Kill' : 'Wipe')),
        el('span', 'dps', `${whole(p.dps)} a sec`), el('time', 'note', new Date(p.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })));
      if (p.pull !== undefined) {
        const go = el('button', 'quiet', 'Open');
        go.type = 'button';
        go.setAttribute('aria-label', `Open ${p.boss}, pull ${p.pull + 1}`);
        go.addEventListener('click', () => WDW.openFight(p.pull));
        line.append(go);
      }
      return line;
    })) : el('p', 'note', chosen ? `No ${chosen.toLowerCase()} is graded yet.` : 'Nothing graded yet.'))];
}

// ---------------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------------

function draw() {
  const pulls = shown.pulls.filter((p) => p.detail && p.detail.seconds > 20 && (!killsOnly || p.kill)), kits = WDW.kits(shown.pulls);
  const byClass = {};
  for (const who in shown.classes) (byClass[shown.classes[who]] = byClass[shown.classes[who]] || []).push(who);
  const classes = Object.keys(byClass).sort();
  const sheeted = new Set(WDW.gradedRaiders(shown).map((r) => r.who));
  if (!byClass[chosen]) chosen = classes.find((c) => byClass[c].some((who) => sheeted.has(who))) || classes[0];
  const pick = (text, on, color, press) => {
    const b = el('button', 'quiet', text);
    b.type = 'button';
    b.setAttribute('aria-pressed', on);
    if (color) b.style.setProperty('--class', color);
    b.addEventListener('click', press);
    return b;
  };
  const people = byClass[chosen].filter((who) => !hidden.has(who)).map((who) => sums(who, pulls)).filter((m) => m.pulls);
  people.sort((a, b) => b.total('damage') / (b.seconds || 1) - a.total('damage') / (a.seconds || 1));
  $('stats').replaceChildren(
    el('div', 'picks classes', ...classes.map((c) => pick(`${c} (${byClass[c].length})`, c === chosen, WDW.CLASSES[c].color, () => { chosen = c; hidden.clear(); WDW.redraw($('stats'), draw); }))),
    el('div', 'picks', ...(byClass[chosen].length > 1 ? byClass[chosen].map((who) => pick(WDW.displayName(who), !hidden.has(who), WDW.CLASSES[chosen].color, () => { if (hidden.has(who)) hidden.delete(who); else hidden.add(who); WDW.redraw($('stats'), draw); })) : []),
      pick('Kills only', killsOnly, '', () => { killsOnly = !killsOnly; WDW.redraw($('stats'), draw); })),
    ...(people.length ? [table(people, kits)] : [el('p', 'note', 'Nobody picked was in these fights.')]),
    ...(byClass[chosen].some((who) => sheeted.has(who)) ? [] : [el('p', 'note', 'Bars, cooldowns and grades are made one spec at a time. Subtlety rogue and feral cat are in so far.')]),
    el('p', 'note', 'Damage and healing are over the whole of each fight, pets included and shields left out. Casts are over the time alive. What is kept up counts only while alive with the boss in reach of weapons.'),
    ...rankings());
}

// Every raid in a log goes in the book, shown or not.
WDW.keepGrades = function (results) { for (const r of results) if (r.pulls.some((p) => p.detail)) keep(gradesOf(r)); };

WDW.showStats = function (result) {
  shown = result;
  hidden = new Set();
  const nothing = WDW.nothingIn(result) || (Object.keys(result.classes).length ? '' : "This log doesn't say who is what class, so there is nobody to pick.");
  if (nothing) { $('stats').replaceChildren(el('p', 'note', nothing)); return; }
  draw();
};
})(globalThis.WDW = globalThis.WDW || {});
