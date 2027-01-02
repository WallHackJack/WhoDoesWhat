// The Characters page (#characters): the visitor says which raiders are theirs, and each gets a page
// made of every raid kept in this browser (kept.js): grades over time, records, bosses, what costs
// them points, what kills them, gear, consumables and the people they raid with.
//
// #characters=<name> is one raider's page, theirs or not. Which are theirs is kept in this browser
// alone, as is what was worked out of each raid, since opening and grading one takes a while. Raids
// count as in the guild totals (totals.js): once each, dungeons never.
(function (WDW) {
'use strict';

const { el, displayName } = WDW, MINE = 'wdw.mine', SEEN = 'wdw.mineSeen';
// Grades are the site's as it is now, so what an older version of it worked out isn't used.
const VERSION = new URL(document.currentScript.src).searchParams.get('v') || '';
// Picked from until the rest are asked for.
const FIRST = 48;
// What to work on goes by the last raids only.
const LATELY = 5;
// Raids listed until the rest are asked for.
const RECENT = 10;

const box = () => document.getElementById('characters');
const some = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
const day = (at) => new Date(at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: new Date(at * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const nameOf = (raid) => WDW.raidName({ label: raid, zone: raid.zone });
const whole = (n) => Math.round(n).toLocaleString();
const press = (className, act, ...inside) => { const b = el('button', className, ...inside); b.type = 'button'; b.addEventListener('click', act); return b; };

// ---------------------------------------------------------------------------
// Whose they are
// ---------------------------------------------------------------------------

function mine() {
  try { const list = JSON.parse(localStorage.getItem(MINE)); return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : []; } catch { return []; }
}
function own(name, on) {
  const list = mine().filter((n) => n !== name);
  try { localStorage.setItem(MINE, JSON.stringify(on ? [...list, name] : list)); } catch (e) { console.warn(e); }
  WDW.markTabs();
}
const remembered = () => { try { return localStorage.getItem(SEEN) || ''; } catch { return ''; } };
const remember = (name) => { try { localStorage.setItem(SEEN, name); } catch { /* The first one next time. */ } };

// Every raid that counts, oldest first.
const raidsKept = () => WDW.keptGroups().map(WDW.bestCopy).filter((raid) => raid.kind !== 'need' && !WDW.isDungeon(raid)).sort((a, b) => a.at - b.at);
const raidsOf = (name) => raidsKept().filter((raid) => raid.who.includes(name));
// The guild they raid with the most, or ''.
function guildOf(raids) {
  const count = new Map();
  for (const { guild } of raids) if (guild) count.set(guild, (count.get(guild) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).map(([guild]) => guild)[0] || '';
}
// For the other pages: [{ name, guild, raids }] of the visitor's own.
WDW.myCharacters = () => mine().map((name) => { const raids = raidsOf(name); return { name, guild: guildOf(raids), raids: raids.length }; });

// The numbers on the header's tabs, and the spec of whichever of theirs raided the most, as of their latest raid (top.js).
let marking = 0;
WDW.markTabs = async function () {
  const turn = ++marking, list = mine(), raids = WDW.keptGroups().filter(([top]) => !WDW.isDungeon(top)).length;
  const most = list.map((name) => [name, raidsOf(name)]).sort((a, b) => b[1].length - a[1].length)[0];
  let face = '';
  for (const raid of most ? most[1].reverse().slice(0, 8) : []) {
    const look = (await faces([raid]).catch(() => new Map())).get(most[0]);
    if (look && (face = WDW.specIcon(look.className, look.spec))) break;
  }
  if (turn === marking) WDW.countTabs({ raids, people: list.length, face });
};

// ---------------------------------------------------------------------------
// One raider in one raid
// ---------------------------------------------------------------------------

const total = (what) => Object.values(what || {}).reduce((sum, d) => sum + d[1], 0);
const add = (into, key, n) => { into[key] = (into[key] || 0) + n; };

// What the page needs of their fights, out of the raid's whole result.
function factsIn(all, name) {
  const result = WDW.fightsOnly(all), who = Object.keys(result.classes).find((w) => displayName(w) === name);
  if (!who || !result.pulls.some((p) => p.detail)) return null;
  const graded = WDW.gradedRaiders({ ...result, classes: { [who]: result.classes[who] } }), marks = {}, healedBy = {}, healed = {};
  const pulls = result.pulls.map((p, i) => {
    const d = p.detail;
    if (!d || !(d.gear[who] || d.tally[who])) return null;
    const look = WDW.look(d, who), tally = d.tally[who] || {}, out = { i, enc: p.enc, boss: p.boss, at: p.at, kill: p.kill, seconds: d.seconds };
    out.dps = look.damage / d.seconds;
    out.hps = (total(tally.healing) + total(tally.shields)) / d.seconds;
    out.deaths = look.deaths.map((death) => { const last = death.hits.at(-1); return last ? { spell: last.spell, by: last.by } : { spell: '', by: '' }; });
    // A druid can be graded as cat and as bear: what they were for longer.
    const [best] = graded.filter((r) => r.pulls[i]).sort((a, b) => b.pulls[i].seconds - a.pulls[i].seconds);
    if (best) {
      const g = best.pulls[i];
      Object.assign(out, { score: g.score, graded: g.seconds, sheet: best.sheet.key, title: best.sheet.title, role: best.sheet.role });
      for (const m of g.marks) {
        const key = `${best.sheet.key}\n${m.name}`, one = marks[key] = marks[key] || { sheet: best.sheet.key, name: m.name, lost: 0, of: 0, seconds: 0, worst: 0, says: '' };
        one.lost += m.lost * g.seconds;
        one.of += m.of * g.seconds;
        one.seconds += g.seconds;
        if (m.lost > one.worst) { one.worst = m.lost; one.says = `${p.boss}: ${m.fix(m)}`; }
      }
    }
    for (const healer in d.tally) { const got = (d.tally[healer].mended || {})[who]; if (got && healer !== who) add(healedBy, displayName(healer), Object.values(got).reduce((sum, h) => sum + h[0] + h[2], 0)); }
    for (const to in tally.mended || {}) if (to && to !== who) add(healed, displayName(to), Object.values(tally.mended[to]).reduce((sum, h) => sum + h[0] + h[2], 0));
    return out;
  }).filter(Boolean);
  return { pulls, marks: Object.values(marks), healedBy, healed, gear: gearIn(result, who) };
}

// What they wore that night: { level, slots: [{ slot, item, quality, enchant, says, state, better }] }.
function gearIn(result, who) {
  const pulls = result.pulls.filter((p) => p.detail), [worn] = WDW.enchantsOf(result, pulls, who);
  if (!worn) return null;
  const last = pulls.map((p) => p.detail.gear[who]).filter((g) => g && g.some((s) => s[0])).at(-1);
  // A shirt and a tabard say nothing.
  const levels = last.filter((g, i) => g[0] && i !== 3 && i !== 18).map((g) => g[1]);
  return { level: levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0, slots: WDW.slotsShown([worn]).map(([, slot, i]) => {
    const s = worn.slots[i];
    if (!s) return null;
    const on = s.enchant ? WDW.enchantNamed(s.enchant, s.place) : null, better = s.better ? WDW.enchantNamed(s.better, s.place) : null;
    return { slot, item: s.item ? s.item.name : 'Unknown item', quality: s.item ? s.item.quality : 1, enchant: on ? on.name : '', says: on ? on.full : '', state: s.state, better: better ? better.name + (better.full ? ` (${better.full})` : '') : '' };
  }).filter(Boolean) };
}

// Worked out once for each raid, in a store of its own: "<raid's id>\n<name>" -> { version, facts }.
const STORE = 'facts';
let base = null;
const answer = (request) => new Promise((done, failed) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => failed(request.error);
});
const open = () => (base = base || (() => {
  const request = indexedDB.open('wdw-characters', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return answer(request).then((db) => { db.onversionchange = () => { db.close(); base = null; }; return db; });
})().catch((e) => { base = null; throw e; }));
async function stored(mode, work) {
  try { return await answer(work((await open()).transaction(STORE, mode).objectStore(STORE))); } catch (e) { console.warn(e); return undefined; }
}
async function forget() {
  const kept = new Set(WDW.keptGroups().flat().map((raid) => raid.id));
  for (const key of await stored('readonly', (store) => store.getAllKeys()) || []) if (!kept.has(key.split('\n')[0])) await stored('readwrite', (store) => store.delete(key));
}
const known = new Map();
async function factsOf(raid, name) {
  const key = (who) => `${raid.id}\n${who}`;
  if (known.has(key(name))) return known.get(key(name));
  const kept = await stored('readonly', (store) => store.get(key(name)));
  if (kept && kept.version === VERSION) { known.set(key(name), kept.facts); return kept.facts; }
  let result = null;
  try { ({ result } = await WDW.unpackRaid(await WDW.keptBytes(raid.id))); WDW.markCuts(WDW.fightsOnly(result).pulls); WDW.ownWindfury(result); } catch (e) { console.error(e); return null; }
  // Their other characters as well, now that the raid is open.
  for (const who of new Set([name, ...mine()])) if (raid.who.includes(who)) {
    let facts = null;
    try { facts = factsIn(result, who); } catch (e) { console.error(e); }
    known.set(key(who), facts);
    await stored('readwrite', (store) => store.put({ version: VERSION, facts }, key(who)));
  }
  return known.get(key(name));
}

// ---------------------------------------------------------------------------
// Picking them
// ---------------------------------------------------------------------------

// Class and spec by name, as they last raided. Each raid's come with its totals.
async function faces(raids) {
  const out = new Map();
  for (const raid of raids) {
    const sums = await WDW.raidSums(raid.id);
    for (const who in sums ? sums.classes : {}) if (sums.classes[who]) out.set(who, { className: sums.classes[who], spec: sums.specs[who] || (out.get(who) || {}).spec || '' });
  }
  return out;
}
function named(name, face, size) {
  const out = [], text = el('b', 'who', name);
  if (face) {
    const icon = WDW.specIcon(face.className, face.spec);
    text.style.color = (WDW.CLASSES[face.className] || {}).color || '';
    if (icon) { const img = WDW.picture(icon, '', size); img.className = 'spec'; out.push(img); }
  }
  return [...out, text];
}
const go = (name) => WDW.openCharacters(name);

let picking = false;
// The box to find them in, with everybody who was ever in a raid, the most raids first.
async function picker(turn) {
  const raids = raidsKept(), count = new Map(), chosen = new Set(mine());
  for (const raid of raids) for (const name of raid.who) count.set(name, (count.get(name) || 0) + 1);
  const names = [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
  const search = el('input'), list = el('div', 'char-names'), rest = el('div');
  let looks = new Map(), everyone = false;
  Object.assign(search, { type: 'text', placeholder: "Your raider's name", autocomplete: 'off', spellcheck: false, maxLength: 40 });
  search.setAttribute('aria-label', "Your raider's name");
  const draw = () => {
    const words = search.value.trim().toLowerCase(), found = names.filter((name) => !chosen.has(name) && name.toLowerCase().includes(words)), shown = everyone ? found : found.slice(0, FIRST);
    list.replaceChildren(...shown.map((name) => press('char-name', () => { own(name, true); go(name); }, ...named(name, looks.get(name), 24), el('small', '', some(count.get(name), 'raid')))));
    rest.replaceChildren(...(found.length > shown.length ? [press('quiet all', () => { everyone = true; draw(); }, `Show all ${found.length} raiders`)] : found.length ? [] : [el('p', 'note', 'Nobody by that name was in your raids.')]));
  };
  search.addEventListener('input', draw);
  draw();
  faces(raids).then((found) => { if (turn === turns) { looks = found; draw(); } });
  const close = chosen.size ? [press('quiet', () => { picking = false; show(); }, 'Cancel')] : [];
  return el('section', 'part char-pick', el('h2', '', chosen.size ? 'Add a character' : 'Which characters are yours?'),
    el('p', 'note', chosen.size ? 'Pick another of yours.' : 'Pick yourself, and see how you have been doing across all your raids. You can add your alts after.'), el('div', 'char-find', search, ...close), list, rest);
}

// ---------------------------------------------------------------------------
// One of them
// ---------------------------------------------------------------------------

// A raid's fight with this raider picked, or with `pull` -1 all the fights with their grade on each.
function openRaid(raid, name, pull, sheet) {
  WDW.hideTip();
  const chosen = sheet ? `${name} ${sheet}` : '';
  WDW.openKept(raid.id, { tab: 'tempo', tempo: { fight: pull, first: -1, wanted: pull < 0 ? chosen : '', chosen }, stats: {} });
}
const average = (list, value, weight) => { const all = list.reduce((sum, x) => sum + weight(x), 0); return all ? list.reduce((sum, x) => sum + value(x) * weight(x), 0) / all : null; };
const scoreOf = (pulls) => average(pulls.filter((p) => p.score !== undefined), (p) => p.score, (p) => p.graded);
const meter = (share, color) => { const m = el('div', 'meter', el('i')); m.firstChild.style.width = Math.max(2, Math.min(1, share) * 100) + '%'; if (color) m.firstChild.style.background = color; return m; };

// Their grade in each raid, oldest first, on a scale of the letters.
function chart(nights, name) {
  const low = Math.min(65, Math.max(0, Math.floor(Math.min(...nights.map((n) => n.score)) / 10) * 10 - 5)), up = (score) => (Math.max(low, score) - low) / (100 - low) * 100;
  const plot = el('div', 'char-plot'), lines = el('div', 'char-lines'), x = (i) => (nights.length > 1 ? i / (nights.length - 1) * 100 : 50);
  for (const [from, letter] of WDW.LETTERS) if (from > low && from < 100) {
    const line = el('div', `char-rule q-${letter}`, el('span', '', letter));
    line.style.bottom = up(from) + '%';
    lines.append(line);
  }
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'polyline');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('points', nights.map((n, i) => `${x(i)},${100 - up(n.score)}`).join(' '));
  svg.append(path);
  const inside = el('div', 'char-dots', svg), every = Math.ceil(nights.length / 8);
  nights.forEach((n, i) => {
    const letter = WDW.letter(n.score), dot = press(`char-dot q-${letter}`, () => openRaid(n.raid, name, -1, n.sheet), el('i'), el('b', '', String(Math.round(n.score))));
    dot.style.left = x(i) + '%';
    dot.style.bottom = up(n.score) + '%';
    const says = [`${letter} ${Math.round(n.score)} over ${some(n.count, 'pull')}`, `Best ${Math.round(n.best)}, lowest ${Math.round(n.worst)}`, n.title];
    WDW.tip(dot, { name: `${nameOf(n.raid)}, ${day(n.raid.at)}`, line: says.join('. '), draw: () => says.map((text) => el('p', '', text)) });
    dot.setAttribute('role', 'button');
    inside.append(dot);
    // The last always has its date, and none is so near it that they'd run together.
    const back = nights.length - 1 - i;
    if (back % every === 0) { const date = el('span', 'char-date', day(n.raid.at)); date.style.left = x(i) + '%'; inside.append(date); }
  });
  plot.append(lines, inside);
  return plot;
}

function record(title, value, under, act) {
  const box = act ? press('char-record', act) : el('div', 'char-record');
  box.append(el('span', '', title), value, el('small', '', under));
  return box;
}
// [name, number, how it reads, a face or none, what a click does], as bars, the largest first.
function bars(list, className) {
  const most = Math.max(...list.map((l) => l[1]));
  return el('div', 'char-bars ' + (className || ''), ...list.map(([label, n, text, act]) => {
    const line = act ? press('char-bar', act) : el('div', 'char-bar');
    line.append(...[].concat(label), el('b', 'n', text), meter(n / most));
    return line;
  }));
}
const topOf = (count, n) => Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);

// Their raids, the latest first. What a raid without its fights can't tell is a dash.
function raidRows(name, nights, rate, cell, amount, heads) {
  const prices = Object.assign({}, ...nights.map((n) => n.sums.prices), WDW.PRICES);
  const rows = [...nights].reverse().map(({ raid, sums, pulls }) => {
    const there = sums.pulls.filter((p) => !p.there || p.there.has(name)), kills = there.filter((p) => p.kill).length, score = scoreOf(pulls), usual = pulls.filter((p) => p.sheet).sort((a, b) => b.graded - a.graded)[0];
    const gold = WDW.costIn({ prices }, { [name]: sums.all[name] || {} }, sums.carried), fast = average(pulls, (p) => p[rate], (p) => p.seconds);
    const line = press('char-boss', () => openRaid(raid, name, -1, usual && usual.sheet), WDW.keptIcon(raid, 48), el('span', 'raid', el('b', 'boss', nameOf(raid)), el('small', '', day(raid.at))),
      el('span', 'won', el('b', 'killed', String(kills)), ' ', el('b', 'wiped', String(there.length - kills))),
      score === null ? el('span', 'none', '–') : WDW.badge(WDW.letter(score), score), cell(amount, fast === null ? '–' : whole(fast)), cell('Gold', WDW.money(gold)), cell('Deaths', pulls.length ? String(pulls.reduce((sum, p) => sum + p.deaths.length, 0)) : '–'));
    line.title = 'Open this raid';
    return line;
  });
  const rest = rows.slice(RECENT);
  for (const line of rest) line.hidden = true;
  const more = press('quiet all', () => { for (const line of rest) line.hidden = false; more.remove(); rest[0].focus({ preventScroll: true }); }, `Show all ${rows.length} raids`);
  return [el('p', 'note', 'The grade and the rest are for the whole raid. Click one to open it.'), heads('Raid', 'Kills, wipes', 'Grade', `${amount} a second`, 'Gold spent', 'Deaths'), ...rows, ...(rest.length ? [more] : [])];
}

// `tabs` are [key, title, what draws it], one shown at a time. The one picked stays from character to character.
let picked = '';
function tabbed(tabs) {
  const box = el('section', 'part'), panel = el('div'), row = el('div', 'char-tabs');
  row.setAttribute('role', 'tablist');
  row.setAttribute('aria-label', 'Raids or bosses');
  panel.id = 'char-panel';
  panel.setAttribute('role', 'tabpanel');
  const buttons = tabs.map(([key, title]) => {
    const b = press('', () => { picked = key; open(key); }, title);
    b.id = 'char-tab-' + key;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    return b;
  });
  const open = (key) => {
    tabs.forEach(([own, , draw], i) => {
      buttons[i].setAttribute('aria-selected', own === key);
      buttons[i].tabIndex = own === key ? 0 : -1;
      if (own === key) { panel.replaceChildren(...draw()); panel.setAttribute('aria-labelledby', buttons[i].id); }
    });
  };
  row.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = buttons[(buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length];
    next.click();
    next.focus();
  });
  row.append(...buttons);
  box.append(row, panel);
  open(tabs.some(([key]) => key === picked) ? picked : tabs[0][0]);
  return box;
}

function hero(name, face, raids, nights) {
  const isMine = mine().includes(name), guild = guildOf(raids), score = nights && scoreOf(nights.flatMap((n) => n.pulls)), color = face ? (WDW.CLASSES[face.className] || {}).color : '';
  const title = el('h2', 'who', name), icon = face && WDW.specIcon(face.className, face.spec), level = nights && nights.map((n) => n.gear).filter(Boolean).at(-1);
  const under = [face && WDW.specName(face.className, face.spec), guild && `<${guild}>`, level && level.level && `Item level ${level.level.toFixed(1)}`].filter(Boolean).join(' · ');
  const out = el('div', 'char-hero');
  if (color) { title.style.color = color; out.style.setProperty('--class', color); }
  if (icon) { const img = WDW.picture(icon, '', 72); img.className = 'char-face'; out.append(img); }
  out.append(el('div', 'char-title', title, el('p', 'note', under)),
    ...(score === null || score === undefined ? [] : [WDW.badge(WDW.letter(score), score, true)]),
    press('quiet char-own', () => { own(name, !isMine); go(isMine ? '' : name); }, isMine ? 'Remove' : 'This is mine'));
  out.lastChild.title = isMine ? 'Take this character off your list. Your raids stay.' : 'Add this raider to your characters';
  return out;
}

// Everything under their name, once all of `nights` is known: [{ raid, sums, pulls, marks, ... }].
function sections(name, nights, looks) {
  const pulls = nights.flatMap((n) => n.pulls.map((p) => ({ ...p, raid: n.raid }))), graded = pulls.filter((p) => p.score !== undefined), out = [];
  const visit = (who) => () => go(who);
  let kills = 0, wipes = 0, seconds = 0;
  for (const { sums } of nights) {
    seconds += WDW.raidSeconds(sums);
    for (const p of sums.pulls) if (!p.there || p.there.has(name)) { if (p.kill) kills++; else wipes++; }
  }
  const deaths = pulls.flatMap((p) => p.deaths.map((d) => ({ ...d, boss: p.boss })));
  out.push(el('div', 'figures char-figures', ...[['came', nights.length, 'Raids'], ['spent', Math.max(1, Math.round(seconds / 3600)), 'Hours'], ['killed', kills, 'Kills'], ['wiped', wipes, 'Wipes'], ...(pulls.length ? [['died', deaths.length, 'Deaths']] : [])]
    .map(([className, n, text]) => el('span', className, el('b', '', n.toLocaleString()), text))));

  // Grades
  const rated = nights.map((n) => ({ n, own: n.pulls.filter((p) => p.score !== undefined) })).filter(({ own }) => own.length).map(({ n, own }) => {
    const usual = [...own].sort((a, b) => b.graded - a.graded)[0];
    return { raid: n.raid, score: scoreOf(own), best: Math.max(...own.map((p) => p.score)), worst: Math.min(...own.map((p) => p.score)), count: own.length, sheet: usual.sheet, title: usual.title };
  });
  if (rated.length) out.push(WDW.section('Grades', rated.length > 1 ? 'Each raid you were in. Click one to open it.' : 'Click it to open the raid.', chart(rated, name)));

  // Records
  const records = [], healer = graded.length && graded.at(-1).role === 'healer', rate = healer ? 'hps' : 'dps';
  // Kills only: a wipe's burst is no record. Without any, whatever there was.
  const fought = pulls.some((p) => p.kill) ? pulls.filter((p) => p.kill) : pulls, top = (list, by) => list.reduce((a, b) => (b[by] > a[by] ? b : a));
  const at = (p) => `${p.boss}, ${day(p.raid.at)}`;
  if (graded.length) { const p = top(graded, 'score'); records.push(record('Best grade', WDW.badge(WDW.letter(p.score), p.score), at(p), () => openRaid(p.raid, name, p.i, p.sheet))); }
  if (fought.length) { const p = top(fought, rate); records.push(record(healer ? 'Most healing a second' : 'Most damage a second', el('b', '', whole(p[rate])), at(p), () => openRaid(p.raid, name, p.i, p.sheet))); }
  if (pulls.length) {
    let run = 0, best = 0, last = null;
    for (const p of pulls) { run = p.deaths.length ? 0 : run + 1; if (run > best) { best = run; last = p; } }
    if (best) records.push(record('Most pulls without dying', el('b', '', String(best)), `Up to ${at(last)}`));
  }
  if (records.length) out.push(WDW.section('Records', '', el('div', 'char-records', ...records)));

  // The raids they were in, and their best on each boss, one of the two at a time
  const cell = (label, text) => { const c = el('span', '', text); c.dataset.of = label; return c; }, amount = healer ? 'Healing' : 'Damage';
  const heads = (...names) => el('div', 'char-boss heads', el('span'), ...names.map((text) => el('span', '', text)));
  const tabs = [['raids', 'Recent raids', () => raidRows(name, nights, rate, cell, amount, heads)]];
  const bosses = new Map();
  for (const p of pulls) { const key = p.enc || p.boss; if (!bosses.has(key)) bosses.set(key, []); bosses.get(key).push(p); }
  if (bosses.size) {
    const rows = [...bosses.values()].map((own) => {
      const won = own.filter((p) => p.kill), known = own.filter((p) => p.score !== undefined), best = known.length ? top(known, 'score') : null, quick = won.length ? Math.min(...won.map((p) => p.seconds)) : null;
      const most = top(won.length ? won : own, rate), died = own.reduce((sum, p) => sum + p.deaths.length, 0), open = best || most;
      const line = press('char-boss', () => openRaid(open.raid, name, open.i, open.sheet), WDW.faceOf(own[0].enc), el('b', 'boss', own[0].boss),
        el('span', 'won', el('b', 'killed', String(won.length)), ' ', el('b', 'wiped', String(own.length - won.length))),
        best ? WDW.badge(WDW.letter(best.score), best.score) : el('span', 'none', '–'), cell(amount, whole(most[rate])), cell('Fastest', quick === null ? '–' : WDW.clock(quick)), cell('Deaths', String(died)));
      line.title = best ? 'Open the best graded pull' : 'Open the pull';
      return { line, kills: won.length, pulls: own.length, last: own.at(-1).at };
    }).sort((a, b) => b.kills - a.kills || b.pulls - a.pulls || b.last - a.last);
    tabs.push(['bosses', 'Bosses', () => [el('p', 'note', 'Your best on each. Click one for the pull with the best grade.'),
      heads('Boss', 'Kills, wipes', 'Grade', `${amount} a second`, 'Fastest kill', 'Deaths'), ...rows.map((r) => r.line)]]);
  }
  out.push(tabbed(tabs));

  // What to work on, beside what kills them
  const pair = [], recent = rated.slice(-LATELY), sheet = recent.length ? recent.at(-1).sheet : '';
  const sums = new Map();
  for (const n of nights.filter((night) => recent.some((r) => r.raid === night.raid))) for (const m of n.marks) if (m.sheet === sheet) {
    const one = sums.get(m.name) || { name: m.name, lost: 0, worst: 0, says: '' };
    one.lost += m.lost;
    if (m.worst > one.worst) Object.assign(one, { worst: m.worst, says: `${m.says} (${day(n.raid.at)})` });
    sums.set(m.name, one);
  }
  // Over all the time graded as that, so that what is asked only now and then counts as little as it cost.
  const time = nights.filter((n) => recent.some((r) => r.raid === n.raid)).flatMap((n) => n.pulls).filter((p) => p.sheet === sheet).reduce((sum, p) => sum + p.graded, 0);
  const costs = [...sums.values()].map((m) => ({ ...m, lost: m.lost / time })).filter((m) => m.lost >= 0.5).sort((a, b) => b.lost - a.lost).slice(0, 5);
  if (costs.length) pair.push(WDW.section('What to work on', `Points it cost you a pull, over ${recent.length > 1 ? `your last ${recent.length} raids` : 'your last raid'}.`, bars(costs.map((m) => {
    const label = el('span', 'hint', m.name);
    WDW.tip(label, { name: m.name, line: `Worst on ${m.says}`, draw: () => [el('p', '', `Worst on ${m.says}`)] });
    return [label, m.lost, `−${m.lost.toFixed(1)}`];
  }), 'costs')));
  const killers = {};
  for (const d of deaths) add(killers, d.spell ? `${d.spell === 'Melee' ? 'Melee hits' : d.spell}\n${d.by || d.boss}` : 'Unknown\n', 1);
  if (deaths.length) pair.push(WDW.section('What kills you', `The last hit before each of your ${some(deaths.length, 'death')} in boss fights.`, bars(topOf(killers, 5).map(([key, n]) => {
    const [spell, by] = key.split('\n');
    return [el('span', '', spell, ...(by && by !== spell ? [el('small', '', by)] : [])), n, String(n)];
  }), 'killers')));
  if (pair.length) out.push(el('div', 'char-pair', ...pair));

  // Gear
  const dressed = nights.filter((n) => n.gear).at(-1);
  if (dressed) {
    const bare = dressed.gear.slots.filter((s) => s.state === 'bare').length;
    out.push(WDW.section('Gear and enchants', `As worn on ${day(dressed.raid.at)}. ${bare ? `${some(bare, 'enchant')} missing.` : 'Nothing is missing an enchant.'}`, el('div', 'char-gear', ...dressed.gear.slots.map((s) => {
      const item = el('b', '', s.item), on = el('span', 'enchant ' + s.state, s.enchant || (s.state === 'free' ? '–' : 'No enchant'));
      item.style.color = ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee', '#ff8000'][s.quality];
      const lines = [s.says, s.better && `${s.state === 'bare' ? 'Could have' : 'Better:'} ${s.better}`].filter(Boolean);
      if (lines.length) WDW.tip(on, { name: s.enchant || 'No enchant', line: lines.join('. '), draw: () => lines.map((text) => el('p', '', text)) });
      return el('div', '', el('span', '', s.slot), item, on);
    }))));
  }

  // Consumables, beside the people
  const last = [], prices = Object.assign({}, ...nights.map((n) => n.sums.prices), WDW.PRICES), uses = {}, carried = {};
  for (const { sums } of nights) {
    for (const spell in sums.all[name] || {}) add(uses, spell, sums.all[name][spell]);
    for (const spell in sums.carried[name] || {}) (carried[spell] = carried[spell] || []).push(sums.carried[name][spell]);
  }
  const used = WDW.itemsUsed({ prices }, { [name]: uses }, { [name]: carried }), gold = used.reduce((sum, item) => sum + item.cost, 0);
  if (used.length) last.push(WDW.section('Consumables', '', el('p', 'char-gold', WDW.money(gold), el('span', 'note', ' in all, ', WDW.money(gold / nights.length), ' a raid')), WDW.itemIcons(used)));
  const beside = {}, often = () => topOf(beside, 5).filter(([, n]) => n > 1);
  for (const n of nights) for (const who of n.raid.who) if (who !== name) add(beside, who, 1);
  const person = (who) => named(who, looks.get(who), 20), given = {};
  for (const n of nights) { const list = healer ? n.healed : n.healedBy; for (const who in list) add(given, who, list[who]); }
  const all = Object.values(given).reduce((a, b) => a + b, 0), people = [];
  if (often().length) people.push(el('h4', '', 'Most raids together'), bars(often().map(([who, n]) => [person(who), n, String(n), visit(who)])));
  if (all) people.push(el('h4', '', healer ? 'Who you heal most' : 'Who heals you most'), bars(topOf(given, 5).map(([who, n]) => [person(who), n, `${Math.round(n / all * 100)}%`, visit(who)]), 'healers'));
  if (people.length) last.push(WDW.section('Your raid', '', ...people));
  if (last.length) out.push(el('div', 'char-pair', ...last));
  return out;
}

// The visitor's characters as a row, the one on the page marked, and the way to more.
function strip(name, looks) {
  const list = mine();
  if (!list.length) return [];
  return [el('nav', 'char-strip', ...list.map((who) => {
    const b = press('char-name', () => go(who), ...named(who, looks && looks.get(who), 24));
    if (who === name) b.setAttribute('aria-current', 'page');
    return b;
  }), press('quiet char-add', () => { picking = true; show(); }, 'Add a character'))];
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

let turns = 0, looked = null, shownName = null;

async function show(asked) {
  const turn = ++turns, place = box(), list = mine();
  const seen = remembered(), name = picking ? '' : asked || (list.includes(seen) ? seen : list[0]) || '';
  const raids = name ? raidsOf(name) : [];
  shownName = name;
  WDW.hideTip();
  if (!raidsKept().length) {
    const link = el('a', 'button', 'Read a combat log');
    link.href = './';
    place.replaceChildren(el('section', 'part char-pick', el('h2', '', 'Which characters are yours?'), el('p', 'note', 'Your characters come from the raids you open here, and there are none yet.'), el('p', '', link)));
    return;
  }
  if (!name) { const pick = await picker(turn); if (turn === turns) { place.replaceChildren(...strip('', looked), pick); place.querySelector('input').focus({ preventScroll: true }); } return; }
  if (list.includes(name)) remember(name);
  if (!raids.length) { place.replaceChildren(...strip(name, looked), hero(name, null, raids), el('p', 'note', "None of the raids in this browser has this raider any more.")); return; }

  // Their name at once, the rest as soon as their raids are read.
  const bar = el('progress'), says = el('p', 'note', 'Reading your raids…');
  bar.max = raids.length;
  bar.value = 0;
  const wait = el('div', 'char-wait', says, bar);
  place.replaceChildren(...strip(name, looked), hero(name, looked && looked.get(name), raids), wait);
  const nights = [];
  let lost = 0;
  for (const raid of raids) {
    const sums = await WDW.raidSums(raid.id), facts = sums && await factsOf(raid, name);
    if (turn !== turns) return;
    bar.value++;
    if (sums) nights.push({ raid, sums, pulls: [], marks: [], healed: {}, healedBy: {}, gear: null, ...facts }); else lost++;
  }
  const looks = await faces(raidsKept());
  if (turn !== turns) return;
  looked = looks;
  const less = nights.filter(({ raid }) => WDW.isWcl(raid)).length;
  const notes = [lost && `${some(lost, 'raid')} couldn't be read and ${lost === 1 ? "isn't" : "aren't"} counted.`, less && `${some(less, 'raid')} here came from Warcraft Logs, where a few grades can be off.`].filter(Boolean);
  place.replaceChildren(...strip(name, looks), hero(name, looks.get(name), raids, nights), ...(nights.length ? sections(name, nights, looks) : []), ...(notes.length ? [el('p', 'note', notes.join(' '))] : []));
  forget();
}

// `name` is what the address asks for, or '' for the one seen last.
WDW.showCharacters = async function (name = '') {
  picking = false;
  await WDW.keptReady();
  await show(name);
};
WDW.hideCharacters = function () {
  turns++;
  shownName = null;
  WDW.hideTip();
  if (box()) box().replaceChildren();
};
WDW.keptReady().then(WDW.markTabs);
// A raid was added, named or removed, here or in another tab.
document.addEventListener('wdw-kept', () => { WDW.markTabs(); if (shownName && box() && box().childElementCount) show(shownName); });
})(globalThis.WDW = globalThis.WDW || {});
