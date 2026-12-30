// The Stats tab: pick a class or anyone at all, side by side over the night, and the best
// graded pulls, tonight's and every one this browser has read.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el, percent } = WDW, { length } = WDW.spans;

let shown = null, chosen = '', picked = [], killsOnly = false, ladder = 'tonight';
const whole = (n) => Math.round(n).toLocaleString();

// ---------------------------------------------------------------------------
// Adding a raider up
// ---------------------------------------------------------------------------

function sums(who, pulls) {
  const mine = { who, pulls: 0, seconds: 0, alive: 0, damage: {}, healing: {}, shields: {}, taken: {}, casts: {}, missed: {}, stopped: {}, cleansed: {}, points: 0, energy: 0, over: 0, onBoss: 0, active: 0, wore: [], gear: null, killers: {}, deaths: 0, dead: 0, looks: [] };
  const merge = (into, from) => { for (const name in from) { const to = into[name] = into[name] || [0, 0, 0]; from[name].forEach((n, i) => { to[i] += n; }); } };
  for (const { detail } of pulls) {
    const look = WDW.look(detail, who), casts = look.mine.filter((c) => c.t >= 0);
    if (!casts.length && !detail.tally[who]) continue;
    mine.looks.push(look);
    mine.pulls++;
    mine.seconds += detail.seconds;
    mine.alive += length(look.alive);
    mine.deaths += look.deaths.length;
    mine.dead += length(look.dead);
    const t = detail.tally[who];
    if (t) { merge(mine.damage, t.damage); merge(mine.healing, t.healing); merge(mine.shields, t.shields); merge(mine.taken, t.taken); merge(mine.stopped, t.stopped); merge(mine.cleansed, t.cleansed);
      for (const how in t.missed) mine.missed[how] = (mine.missed[how] || 0) + t.missed[how];
      mine.points += t.spilled.points; mine.energy += t.spilled.energy; mine.over += t.spilled.healing || 0;
      for (const boss of look.bosses) mine.onBoss += t.to[boss.guid] || 0; }
    mine.active += length(look.active);
    if (detail.wore[who]) mine.wore.push(detail.wore[who]);
    mine.gear = detail.gear[who] || mine.gear;
    for (const d of look.deaths) { const last = d.hits.at(-1), by = last ? last.spell : 'Unknown'; mine.killers[by] = (mine.killers[by] || 0) + 1; }
    for (const c of WDW.pressed(look.mine, (c) => look.name(c.spell)).filter((c) => c.t >= 0)) { const name = WDW.spellName(detail, c.spell); mine.casts[name] = (mine.casts[name] || 0) + 1; }
  }
  mine.times = (what) => Object.values(mine[what]).reduce((sum, d) => sum + d[0], 0);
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
  // A druid graded as both cat and bear goes by the longer one here.
  const graded = new Map(WDW.gradedRaiders(killsOnly ? { ...shown, pulls: shown.pulls.filter((p) => p.kill) } : shown).sort((a, b) => a.seconds - b.seconds).map((r) => [r.who, r]));
  groups.push(['Overview', [
    ['Grade', (m) => { const g = graded.get(m.who); return g ? { value: g.score, text: `${g.letter} ${Math.round(g.score)}`, letter: g.letter, full: 100 } : null; }],
    ['Fights', (m) => plain(m.pulls)],
    ['Damage a second', (m) => plain(m.total('damage') / (m.seconds || 1))],
    ['Healing a second', (m) => (m.total('healing') / (m.seconds || 1) >= 20 ? plain(m.total('healing') / m.seconds) : null)],
    ['Absorbed a second', (m) => (m.total('shields') / (m.seconds || 1) >= 20 ? { ...plain(m.total('shields') / m.seconds), more: 'Damage their shields took, not counted in the healing' } : null)],
    ['Healing not needed', (m) => { const all = m.total('healing') + m.over; return m.total('healing') / (m.seconds || 1) >= 20 ? { value: m.over / all, text: percent(m.over / all), low: true, full: 1, more: `${whole(m.over)} healed on people who were full already` } : null; }],
    ['Casts a minute', (m) => { const n = per(Object.values(m.casts).reduce((a, b) => a + b, 0), m); return plain(n, n.toFixed(1)); }],
    ['Active', (m) => (m.alive ? { value: m.active / m.alive, text: percent(m.active / m.alive), full: 1, more: 'Casting or on the global cooldown, of the time alive. Classes that wait for energy sit lower.' } : null)],
    ['Damage on bosses', (m) => (m.total('damage') ? { value: m.onBoss / m.total('damage'), text: percent(m.onBoss / m.total('damage')), full: 1, more: `${whole(m.onBoss)} of ${whole(m.total('damage'))}` } : null)],
    ['Deaths', (m) => ({ ...plain(m.deaths), low: true, more: list(m.killers) })],
    ['Time dead', (m) => (m.dead ? { ...plain(m.dead, WDW.clock(m.dead)), low: true } : null)],
    ['Interrupts', (m) => (m.times('stopped') ? { ...plain(m.times('stopped')), more: list(counts(m.stopped)) } : null)],
    ['Dispels', (m) => (m.times('cleansed') ? { ...plain(m.times('cleansed')), more: list(counts(m.cleansed)) } : null)],
  ]]);
  // Flasks, food, elixirs and stones as each fight began.
  const kind = (id) => { const s = WDW.SPELLS[id]; return !s || WDW.FOOD.includes(id) ? '' : s[3] === 'f' ? 'flask' : s[3] === 'b' && !WDW.NEVER_LOST.includes(s[0]) ? 'buff' : ''; };
  const oiled = (gear) => gear && gear.some((g) => WDW.ENCHANTS[g[3]]);
  // Pulls where the log can't tell whether one was on aren't held against anyone.
  const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
  const prepared = (m) => { const g = graded.get(m.who); return g ? shown.pulls.filter((p) => p.detail && (!killsOnly || p.kill)).map((p) => WDW.readyAt(g.sheet, p.detail, m.who)).filter(Boolean) : []; };
  const having = (m, place) => { const all = prepared(m).map((r) => r.places.find((p) => p.place === place)).filter((p) => p && !p.unseen); return all.length ? outOf({ used: all.filter((p) => p.had.length).length, possible: all.length }) : null; };
  groups.push(['Ready at the pull', [
    ['Ready', (m) => { const all = prepared(m); return all.length ? { value: mean(all.map((r) => r.share)), text: percent(mean(all.map((r) => r.share))), full: 1, over: WDW.overFull(mean(all.map((r) => r.share))), more: `Flask, food, elixirs and weapon against the best for the spec. ${WDW.signed(mean(all.map((r) => r.points)))} on the grade on average` } : null; }],
    ['Flask', (m) => having(m, 'flask')],
    ['Food buff', (m) => having(m, 'food')],
    ['Elixirs and other buffs', (m) => { const n = m.wore.reduce((sum, w) => sum + new Set(w.filter((id) => kind(id) === 'buff')).size, 0) / (m.wore.length || 1); return n ? { value: n, text: n.toFixed(1) + ' on average', more: list(m.wore.flat().filter((id) => kind(id) === 'buff').reduce((all, id) => { const name = WDW.SPELLS[id][1]; all[name] = (all[name] || 0) + 1; return all; }, {})) } : null; }],
    ['Stone or oil on a weapon', (m) => { const geared = shown.pulls.filter((p) => p.detail && p.detail.gear[m.who] && (!killsOnly || p.kill)); return geared.length ? outOf({ used: geared.filter((p) => oiled(p.detail.gear[m.who])).length, possible: geared.length }) : null; }],
    ['Average item level', (m) => { const worn = m.gear && m.gear.filter((g, i) => g[0] && i !== 3 && i !== 18); return worn && worn.length ? plain(worn.reduce((sum, g) => sum + g[1], 0) / worn.length, (worn.reduce((sum, g) => sum + g[1], 0) / worn.length).toFixed(1)) : null; }],
    ['No enchant on', (m) => { const [r] = WDW.enchantsOf(shown, shown.pulls.filter((p) => !killsOnly || p.kill), m.who), bare = r && WDW.bareSlots(r); return bare ? { value: bare.length, text: bare.length ? bare.join(', ') : 'Nothing missing', low: true, full: r.able } : null; }],
  ]]);
  // Each spec's own bars, for whoever plays it.
  const sheets = new Map(people.map((m) => [m.who, (graded.get(m.who) || {}).sheet]));
  const bars = [...new Set([...sheets.values()].filter(Boolean))].flatMap((s) => s.bars), names = (list) => [...new Set(list.map((b) => b.name))];
  const mineOf = (m, name) => ((sheets.get(m.who) || {}).bars || []).find((b) => b.name === name);
  groups.push(['Kept up', names(bars.filter((b) => b.on && !b.proc)).map((name) => [name, (m) => {
    const bar = mineOf(m, name), sheet = sheets.get(m.who);
    if (!bar) return null;
    const share = average(m.looks.filter((look) => !WDW.unsaid(look, bar.spells, bar.on)), (look) => look.share(bar.spells, bar.on, bar.on === 'self' ? 'anyone' : bar.by || 'me', sheet.within ? sheet.within(look) : look.spans));
    return share === null ? null : { value: share, text: percent(share), full: 1 };
  }])]);
  // Whatever anyone else kept on a boss.
  const debuffs = new Map(people.map((m) => {
    const share = {};
    for (const look of m.looks) for (const name of new Set(look.onBosses.map((a) => look.name(a.spell)))) share[name] = 0;
    for (const name in share) share[name] = average(m.looks, (look) => look.share([name], 'boss', 'me', look.open));
    return [m.who, share];
  }));
  const own = new Set(bars.filter((b) => b.on === 'boss').map((b) => b.name)), kept = new Map();
  for (const share of debuffs.values()) for (const name in share) if (!own.has(name) && share[name] >= 0.05) kept.set(name, Math.max(kept.get(name) || 0, share[name]));
  groups.push(['Their debuffs on the boss', [...kept].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([name]) => [name, (m) => { const s = debuffs.get(m.who)[name]; return s ? { value: s, text: percent(s), full: 1 } : null; }])]);
  groups.push(['Cooldowns, used of possible', names(bars.filter((b) => b.cooldown && !b.potion)).map((name) => [name, (m) => {
    const bar = mineOf(m, name);
    return bar && (!bar.ifSeen || bar.spells.some((s) => (kits[m.who] || new Set()).has(s))) ? (bar.saved ? plain(uses(m.looks, bar).used) : outOf(uses(m.looks, bar))) : null;
  }])]);
  const listed = new Set(bars.map((b) => b.name));
  groups.push(['Big cooldowns, used of possible', WDW.COOLDOWNS.filter((c) => !listed.has(c.name)).map((c) => [c.name, (m) => ((kits[m.who] || new Set()).has(c.name) ? (c.saved ? plain(uses(m.looks, c).used) : outOf(uses(m.looks, c))) : null)])]);
  // The hits each spec's sheet looks at one by one.
  const timed = [...new Map([...sheets.values()].filter((s) => s && s.strikes).map((s) => [s.key, s])).values()];
  groups.push(['Hits and finishers', [
    ...timed.map((sheet) => [`${sheet.strikes.name}, perfect`, (m) => {
      const all = sheets.get(m.who) === sheet ? m.looks.flatMap((look) => sheet.strikes.all(look)).filter((s) => s.rank !== null).map((s) => s.rank === 3) : [];
      if (!all.length) return null;
      return { value: all.filter(Boolean).length / all.length, text: `${all.filter(Boolean).length} of ${all.length}`, full: 1 };
    }]),
    ['Average points spent', (m) => {
      const all = m.looks.flatMap((look) => look.casts(['Death Mark', 'Rupture', 'Eviscerate', 'Slice and Dice', 'Rip', 'Ferocious Bite', 'Kidney Shot', 'Expose Armor'])).filter((c) => !c.failed).map((c) => c.points).filter((n) => n > 0);
      return all.length ? { value: all.reduce((a, b) => a + b, 0) / all.length, text: (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1), full: 5 } : null;
    }],
    ['Energy wasted', (m) => {
      if (!m.looks.some((look) => look.mine.some((c) => c.energy !== null))) return null;
      const share = average(m.looks, (look) => (look.seconds ? length(look.capped) / look.seconds : null));
      return share === null ? null : { value: share, text: percent(share), low: true };
    }],
    ['Combo points wasted', (m) => (m.casts.Hemorrhage || m.casts.Shred || m.casts['Sinister Strike'] ? { ...plain(m.points), low: true, more: 'Given at five points already' } : null)],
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
  groups.push(['Critical hits', top(totals('damage'), 10).map((name) => [name, (m) => { const d = m.damage[name]; return d && d[0] >= 10 ? { value: d[2] / d[0], text: percent(d[2] / d[0]), more: `${d[2].toLocaleString()} of ${d[0].toLocaleString()} hits` } : null; }])]);
  const swung = (m) => m.times('damage') + Object.values(m.missed).reduce((a, b) => a + b, 0);
  groups.push(['Did not land', [['MISS', 'Missed'], ['DODGE', 'Dodged'], ['PARRY', 'Parried'], ['BLOCK', 'Blocked'], ['RESIST', 'Resisted'], ['IMMUNE', 'Immune']].map(([how, name]) => [name, (m) =>
    (m.missed[how] ? { value: m.missed[how] / swung(m), text: `${m.missed[how].toLocaleString()} (${(m.missed[how] / swung(m) * 100).toFixed(1)}%)`, low: true, ...(how === 'PARRY' ? { more: 'Bosses can only parry what comes from the front' } : {}) } : null)])]);
  if (people.some((m) => m.total('healing') / (m.seconds || 1) >= 20)) groups.push(['Healing, by share', top(totals('healing'), 10).map(share('healing', 'healing'))]);
  if (people.some((m) => m.total('shields') / (m.seconds || 1) >= 20)) groups.push(['Absorbed, by share', top(totals('shields'), 6).map((name) => [name, (m) => {
    const d = m.shields[name];
    return d ? { value: d[1] / m.total('shields'), text: percent(d[1] / m.total('shields')), more: `${whole(d[1])} absorbed in ${d[0].toLocaleString()} blows` } : null;
  }])]);
  groups.push(['Damage taken from', top(totals('taken'), 12).map((name) => [name, (m) => {
    const d = m.taken[name];
    return d ? { value: d[1], text: whole(d[1]), low: true, more: `${d[0].toLocaleString()} hits` } : null;
  }])]);
  return groups;
}

const counts = (from) => Object.fromEntries(Object.entries(from).map(([name, d]) => [name, d[0]]));
const list = (from) => Object.entries(from).sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} ${n}`).join(', ');

// The rows that have anything in them, drawn or not: [{ title, rows: [{ name, cells }] }], a cell being
// null or what its row gave with `share`, how full its bar is (null for no bar), and `best`.
function tableOf(people, kits) {
  return rowsFor(people, kits).map(([title, rows]) => ({ title, rows: rows.map(([name, get]) => ({ name, cells: people.map(get) })).filter(({ cells }) => cells.some(Boolean)) }))
    .filter(({ rows }) => rows.length).map(({ title, rows }) => ({ title, rows: rows.map(({ name, cells }) => {
      const real = cells.filter(Boolean), most = Math.max(...real.map((c) => c.value), 0);
      const best = real.length > 1 && (real[0].low ? Math.min : Math.max)(...real.map((c) => c.value)), same = real.every((o) => o.value === best);
      return { name, cells: cells.map((c) => c && { ...c, share: people.length > 1 || c.full ? Math.min(1, c.value / (c.full || most || 1)) : null, best: real.length > 1 && c.value === best && !same }) };
    }) }));
}
const itemCalled = (name) => Object.values(WDW.SPELLS).find((s) => s[1] === name);

function table(people, kits) {
  const body = [];
  for (const { title, rows } of tableOf(people, kits)) {
    const head = el('th', '', title);
    head.colSpan = people.length + 1;
    head.scope = 'colgroup';
    body.push(el('tr', 'group', head));
    for (const { name, cells } of rows) {
      const item = itemCalled(name), face = WDW.spellPicture([name, ...name.split(' / ')]) || (item ? WDW.picture(item[2], '', 20) : ''), first = el('th', '', face, name);
      if (face) face.classList.add('spell');
      first.scope = 'row';
      body.push(el('tr', '', first, ...cells.map((c) => {
        if (!c) return el('td', 'none', '–');
        const bar = c.share === null ? '' : el('div', 'meter', el('i')), number = el('b', c.letter ? 'q-' + c.letter : c.over || '', c.text);
        if (bar) bar.firstChild.style.width = c.share * 100 + '%';
        const cell = el('td', c.best ? 'best' : '', number, bar);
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
const KEPT = 'wdw.grades', MOST = 6000;
const readKept = () => { try { return JSON.parse(localStorage.getItem(KEPT) || '[]').filter((p) => [p.who, p.sheet, p.title, p.className, p.boss].every((s) => typeof s === 'string') && [p.at, p.score, p.dps].every(Number.isFinite)); } catch { return []; } };
function gradesOf(result) {
  return WDW.gradedRaiders(result).flatMap((r) => r.pulls.map((g, i) => g && { who: WDW.displayName(r.who), sheet: r.sheet.key, title: r.sheet.title, className: r.sheet.className, boss: result.pulls[i].boss,
    at: result.pulls[i].at, kill: result.pulls[i].kill, score: Math.round(g.score * 10) / 10, dps: Math.round(WDW.look(result.pulls[i].detail, r.who).damage / result.pulls[i].detail.seconds), pull: i })).filter(Boolean);
}
// `resets` are when pulls that no longer count began: grades kept from before go.
function keep(list, resets) {
  const all = new Map(readKept().filter((p) => !resets.includes(p.at)).map((p) => [p.who + p.at + p.sheet, p]));
  for (const { pull, ...p } of list) all.set(p.who + p.at + p.sheet, p);
  try { localStorage.setItem(KEPT, JSON.stringify([...all.values()].sort((a, b) => b.score - a.score).slice(0, MOST))); } catch { /* full or off: tonight's still show */ }
}

function rankings() {
  const now = gradesOf(shown), all = WDW.saved ? [] : readKept();
  if (!now.length && !all.length) return [];
  const list = (ladder === 'tonight' && now.length ? now : all).filter((p) => !chosen || p.className === chosen).sort((a, b) => b.score - a.score);
  const tab = (key, text) => {
    const b = el('button', 'quiet', text);
    b.type = 'button';
    b.setAttribute('aria-pressed', ladder === key);
    b.addEventListener('click', () => { ladder = key; WDW.redraw($('stats'), draw); });
    return b;
  };
  return [WDW.section('Best pulls', 'Ranked by how it was played, not by damage.' + (WDW.saved ? '' : ' Raids you read are remembered in this browser and nowhere else.'),
    ...(WDW.saved ? [] : [el('div', 'picks', tab('tonight', 'This raid'), tab('ever', `Every raid read here (${all.length})`))]),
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

// Anyone from another class beside the ones already there.
function adder(byClass, classes) {
  const box = el('select', '', new Option('Compare with…', ''), ...classes.filter((c) => c !== chosen).map((c) => {
    const group = el('optgroup', '', ...byClass[c].filter((who) => !picked.includes(who)).sort().map((who) => new Option(WDW.displayName(who), who)));
    group.label = c;
    return group;
  }));
  box.setAttribute('aria-label', 'Compare with someone from another class');
  box.addEventListener('change', () => { if (box.value) { picked.push(box.value); draw(); $('stats').querySelector('select').focus({ preventScroll: true }); } });
  return box;
}

function draw() {
  const pulls = shown.pulls.filter((p) => p.detail && (!killsOnly || p.kill)), kits = WDW.kits(shown.pulls);
  const byClass = {};
  for (const who in shown.classes) (byClass[shown.classes[who]] = byClass[shown.classes[who]] || []).push(who);
  const classes = Object.keys(byClass).sort();
  const sheeted = new Set(WDW.gradedRaiders(shown).map((r) => r.who));
  if (!byClass[chosen]) { chosen = classes.find((c) => byClass[c].some((who) => sheeted.has(who))) || classes[0]; picked = [...byClass[chosen]]; }
  const pick = (text, on, color, press) => {
    const b = el('button', 'quiet', text);
    b.type = 'button';
    b.setAttribute('aria-pressed', on);
    if (color) b.style.setProperty('--class', color);
    b.addEventListener('click', press);
    return b;
  };
  picked = picked.filter((who) => shown.classes[who]);
  const people = picked.map((who) => sums(who, pulls)).filter((m) => m.pulls);
  people.sort(byDamage);
  $('stats').replaceChildren(
    el('div', 'picks classes', ...classes.map((c) => pick(`${c} (${byClass[c].length})`, c === chosen, WDW.CLASSES[c].color, () => { chosen = c; picked = [...byClass[c]]; WDW.redraw($('stats'), draw); }))),
    el('div', 'picks', ...[...byClass[chosen], ...picked.filter((who) => !byClass[chosen].includes(who))].map((who) => pick(WDW.displayName(who), picked.includes(who), WDW.CLASSES[shown.classes[who]].color, () => { picked = picked.includes(who) ? picked.filter((w) => w !== who) : [...picked, who]; WDW.redraw($('stats'), draw); })),
      adder(byClass, classes),
      pick('Kills only', killsOnly, '', () => { killsOnly = !killsOnly; WDW.redraw($('stats'), draw); })),
    ...(people.length ? [table(people, kits)] : [el('p', 'note', 'Nobody picked was in these fights.')]),
    ...(byClass[chosen].some((who) => sheeted.has(who)) ? [] : [el('p', 'note', 'No fight here was long enough to grade any of them.')]),
    el('p', 'note', 'Damage and healing are over the whole of each fight, pets included. What shields absorb has rows of its own. Casts are over the time alive. What is kept up counts only while alive with the boss in reach of weapons.'),
    ...rankings());
}

const byDamage = (a, b) => b.total('damage') / (b.seconds || 1) - a.total('damage') / (a.seconds || 1);
// Every class's table as it first shows here, for the addon (ingame.js): [{ className, people: [who], groups:
// tableOf's, each row with its picture's `spell` or `item` }].
WDW.statsFor = function (result) {
  const before = [shown, killsOnly];
  try {
    [shown, killsOnly] = [result, false];
    const pulls = result.pulls.filter((p) => p.detail), kits = WDW.kits(result.pulls);
    return [...new Set(Object.values(result.classes))].sort().map((className) => {
      const people = Object.keys(result.classes).filter((who) => result.classes[who] === className).map((who) => sums(who, pulls)).filter((m) => m.pulls).sort(byDamage);
      return { className, people: people.map((m) => m.who), groups: !people.length ? [] : tableOf(people, kits).map(({ title, rows }) => ({ title, rows: rows.map((r) => {
        const spell = WDW.spellNumber([r.name, ...r.name.split(' / ')]), item = !spell && itemCalled(r.name);
        return { ...r, spell, item: item ? item[0] : 0 };
      }) })) };
    }).filter((c) => c.people.length);
  } finally { [shown, killsOnly] = before; }
};

// Every raid in a log goes in the book, shown or not.
WDW.keepGrades = function (results) { for (const r of results.map(WDW.fightsOnly)) if (r.pulls.some((p) => p.detail)) keep(gradesOf(r), r.resets.map((p) => p.at)); };

// The same as WDW.tempoPlace.
WDW.statsPlace = function (place) {
  if (!place) return { chosen, picked, killsOnly };
  if (!place.chosen) return;
  ({ chosen, picked, killsOnly } = place);
  draw();
};

WDW.showStats = function (all) {
  const result = WDW.fightsOnly(all);
  shown = result;
  chosen = '';
  picked = [];
  const nothing = WDW.nothingIn(result) || (Object.keys(result.classes).length ? '' : "This log doesn't say who is what class, so there is nobody to pick.");
  if (nothing) { $('stats').replaceChildren(el('p', 'note', nothing)); return; }
  draw();
};
})(globalThis.WDW = globalThis.WDW || {});
