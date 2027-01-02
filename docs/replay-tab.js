// The Replay tab: a raid's boss fights played back from above, in 2D or 3D. The player is a page of
// its own (replay/), put in a frame when the tab is opened and gone again with the raid, so whoever
// never opens the tab loads nothing of it. What it plays was read from the combat log with the raid
// (replays.js) and is kept beside it (kept.js).
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW, VERSION = new URL(document.currentScript.src).searchParams.get('v') || '';
// The raid shown: { result, id, kind, all: its replays, once asked for }, which pull, and whether the tab is open.
// `back`: where a fight was when the page was left, for the player to go back to.
const AWAY = 60; // seconds
let shown = null, at = -1, isOpen = false, frame = null, playing = null, back = null;

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const playable = () => shown.result.pulls.map((p, i) => [p, i]).filter(([p]) => shown.all[WDW.pullKey(p)] && WDW.hasReplay(p.enc));

WDW.showReplay = function (result, raid) {
  clear();
  shown = { result, id: raid && raid.id, all: null };
  at = -1;
  back = null;
  $('replay').replaceChildren();
  if (isOpen) draw();
};
// What the player hands over is copied: a list made in there would hold on to the whole player, and through
// its own copy to the ones before it, long after they are gone from the page.
const own = (o) => structuredClone(o);
function clear() {
  if (frame) frame.remove();
  frame = playing = null;
}
// The tab was opened or left. Left, the fight waits where it was.
WDW.replayTab = function (on) {
  if (on === isOpen) return;
  isOpen = on;
  document.body.classList.toggle('replaying', on);
  if (!shown) return;
  if (on && !frame) draw();
  else if (!on) { try { frame.contentWindow.REPLAY.debug.play(false); } catch { /* Not there yet. */ } }
};
// Which pull is on, who is watched and the moment, for a saved file or a reload to come back to.
// Older saved files have just the pull's number.
WDW.replayPlace = function (place) {
  if (place === undefined) {
    let keep = playing ? playing.keep : back;
    try { keep = own(frame.contentWindow.REPLAY.place()); } catch { /* Not there yet. */ }
    return { at, keep };
  }
  const to = place && typeof place === 'object' ? place : { at: place };
  if (!Number.isInteger(to.at) || (to.at === at && frame)) return;
  at = to.at;
  back = to.keep || null;
  if (isOpen) draw();
};

function playingNow() { try { return frame.contentDocument.getElementById('play').dataset.on === 'true'; } catch { return false; /* Not there yet. */ } }
// The same for an address: { pull, who, t }.
WDW.replayHere = function () {
  if (!shown || (!playing && !back)) return {};
  const { at: i, keep } = WDW.replayPlace();
  const on = playingNow();
  // While it plays, the address needn't change every second.
  return { pull: shown.result.pulls[i], who: keep && keep.who ? keep.who[0] : '', t: keep && keep.t ? (on ? Math.floor(keep.t / 5) * 5 : keep.t) : 0 };
};
WDW.replayGo = function (boss, who, t) {
  const i = shown ? WDW.pullAt(shown.result.pulls, boss) : -1;
  if (i < 0) return;
  const name = who.replace(/\.\w+$/, '').split(' ')[0], one = Object.keys(shown.result.classes).find((w) => WDW.displayName(w).split(' ')[0] === name);
  // The speed stays; without a zoom of its own the player starts close on whoever is watched.
  let set = {};
  try { set = { speed: own(frame.contentWindow.REPLAY.state()).speed }; } catch { /* None open yet. */ }
  const keep = { ...set, who: one ? [name, shown.result.classes[one]] : null, ...(t ? { t } : { play: true }) };
  clear();
  WDW.replayPlace({ at: i, keep });
};

// The tab is pressed while one raider's report on one fight is open, `from` as WDW.tempoHere() has it: the same fight, watching them.
// Was it on that fight already, it stays at the moment it was left at.
WDW.replayFrom = function ({ pull, who }) {
  if (!shown || !pull || !who || !WDW.hasReplay(pull.enc) || (shown.all && !shown.all[WDW.pullKey(pull)])) return;
  const here = WDW.replayHere(), same = here.pull && WDW.pullKey(here.pull) === WDW.pullKey(pull);
  if (same && here.who === who.replace(/\.\w+$/, '').split(' ')[0]) return;
  WDW.replayGo(pull, who, same && here.t < shown.all[WDW.pullKey(pull)].len ? here.t : 0);
};

// Asked for twice before it is there, the last one counts.
let asked = 0;
async function draw() {
  const mine = shown, turn = ++asked;
  if (!mine.all) {
    try {
      const bytes = mine.id && await WDW.keptReplays(mine.id);
      mine.all = bytes ? await WDW.unpackReplays(bytes) : {};
    } catch (e) { console.error(e); mine.all = {}; }
    if (mine !== shown || turn !== asked) return;
  }
  const list = playable();
  if (!list.length) { clear(); return $('replay').replaceChildren(missing()); }
  if (!list.some(([, i]) => i === at)) { at = list[0][1]; back = null; }
  if (isOpen) play();
}

// Why there is nothing to play, and what to do about it.
function missing() {
  const { result } = shown, box = (title, text, button, act) => {
    const b = button && el('button', '', button);
    if (b) { b.type = 'button'; b.addEventListener('click', act); }
    return el('div', 'no-replay', el('h3', '', title), el('p', '', text), ...(b ? [b] : []));
  };
  const read = () => { WDW.askedFrom = shown.id; $('many').click(); };
  if (!result.pulls.some((p) => WDW.hasReplay(p.enc))) return box('No replays here', "There are replays for the bosses of the Barrow Deeps, Hyjal Summit and Onyxia's Lair.");
  if (WDW.fromReport(result)) return box('Needs a combat log', "Replays are made from the raid's combat log file. This raid came from Warcraft Logs.", 'Choose its log', read);
  if (WDW.lacking(result).some((r) => r.replays)) return box('Needs reimport', 'This raid was read before the site had boss replays. Read its combat log again to watch them.', 'Choose its log', read);
  return box('No replays in this copy', "This raid came without its boss replays. They're there once you read its combat log.", 'Choose its log', read);
}

// The fights to pick from, laid over the player. It stays while the fights behind it change.
function picker(list) {
  const name = el('p'), say = (p) => { name.classList.toggle('on', !!p); if (p) name.replaceChildren(p.boss, el('small', '', `${p.kill ? 'Kill' : 'Wipe'}, ${clock(shown.all[WDW.pullKey(p)].len)}`)); };
  const row = el('div', '', ...list.map(([p, i], n) => {
    const boss = p.detail && WDW.bossesOf(p.detail)[0], left = boss && boss.hp.length ? `${Math.round(boss.hp.at(-1)[1] * 100)}%` : 'Wipe';
    const b = el('button', p.kill ? 'kill' : 'wipe', WDW.faceOf(p.enc), ...(p.kill ? [] : [el('span', '', left)]));
    b.type = 'button';
    b.dataset.at = i;
    b.style.setProperty('--n', n);
    b.setAttribute('aria-label', `${p.boss}, ${p.kill ? 'kill' : 'wipe'} in ${clock(shown.all[WDW.pullKey(p)].len)}`);
    b.addEventListener('click', () => { if (i !== at) { at = i; play(); } });
    for (const on of ['pointerenter', 'focus']) b.addEventListener(on, () => say(p));
    for (const off of ['pointerleave', 'blur']) b.addEventListener(off, () => say(null));
    return b;
  }));
  const box = el('div', '', row, name);
  box.id = 'boss-picks';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Fight');
  return box;
}
// Who is watched, the speed and the camera go along from one fight to the next.
function carried() { try { return { ...own(frame.contentWindow.REPLAY.state()), play: true }; } catch { return playing.keep && { ...playing.keep, t: undefined, foe: 0, play: true }; } }
// Asked by the player once a fight was watched to its end: on to the raid's next one, a wipe as well.
WDW.replayOver = function (from) {
  if (!frame || from !== frame.contentWindow || !isOpen) return;
  const next = playable().find(([, i]) => i > at);
  if (next) { at = next[1]; play(); }
};
function play() {
  const keep = frame && playing.shown === shown ? carried() : back;
  back = null;
  clear();
  const pull = shown.result.pulls[at], { id } = WDW.REPLAYS[pull.enc], home = $('replay');
  playing = { pull, shown, keep };
  frame = el('iframe');
  frame.title = `${pull.boss}, replay`;
  frame.allow = 'fullscreen';
  frame.src = `replay/index.html?v=${VERSION}&fight=${id}`;
  let picks = $('boss-picks');
  if (picks) picks.before(frame);
  else { picks = picker(playable()); home.replaceChildren(frame, picks); }
  for (const b of picks.querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.at === at);
  const row = picks.firstChild, picked = row.querySelector('[aria-pressed=true]');
  row.scrollLeft = picked.offsetLeft - (row.clientWidth - picked.offsetWidth) / 2;
  // Space and the arrows work without a click into it first.
  frame.addEventListener('load', () => { if (frame && !picks.contains(document.activeElement)) frame.focus({ preventScroll: true }); }, { once: true });
}
// What is over the player: the site's header and the raid's bar.
{
  const over = () => document.documentElement.style.setProperty('--over', `${$('top').offsetHeight + $('bar').offsetHeight}px`), watch = new ResizeObserver(over);
  watch.observe($('top'));
  watch.observe($('bar'));
  // The page is locked only while the tab is seen. Other pages hide it in ways of their own; hidden by any of them, it has no size.
  // Unseen for a minute the fight is let go, with the hundreds of megabytes it may hold, and comes back at the same moment.
  let away = 0;
  new ResizeObserver(() => {
    const seen = $('replay').getClientRects().length > 0;
    document.documentElement.classList.toggle('replay-seen', seen);
    clearTimeout(away);
    if (seen) { if (isOpen && shown && !frame && back) draw(); }
    else if (frame) away = setTimeout(() => { if (!frame) return; const { keep } = WDW.replayPlace(), on = isOpen && playingNow(); clear(); back = keep && { ...keep, play: on }; }, AWAY * 1000);
  }).observe($('replay'));
}

// Each raider's grade for the pull, and the address of their report on it: null without one.
function gradesIn(pull, raid) {
  try {
    const all = WDW.pullGrades(pull), { result } = shown;
    if (!all.length) return null;
    const hue = (letter) => { const e = el('i', `q-${letter}`); document.body.append(e); const c = getComputedStyle(e).getPropertyValue('--q'); e.remove(); return c; };
    return raid.map((r) => {
      const g = all.find((o) => o.name.split(' ')[0] === r.name && o.className === r.cls);
      return g ? { letter: g.letter, score: +g.score.toFixed(1), color: hue(g.letter), href: new URL(WDW.raidAddress(result, { tab: 'tempo', pull, who: g.who }), location.href).href } : null;
    });
  } catch (e) { console.error('No grades for the replay', e); return null; }
}

// What each death cost, [[raider, seconds, copper]]: the buffs the report counts as lost to deaths in this fight, at its prices.
// The report has them by raider. For one who died more than once, a buff goes with the death that ended it.
function lostIn(pull, got, result) {
  const out = [], spells = pull.detail ? pull.detail.spells : {};
  got.raid.forEach((r, i) => {
    const who = Object.keys(pull.lost || {}).find((w) => WDW.displayName(w).split(' ')[0] === r.name && result.classes[w] === r.cls), times = (r.dead || []).map((d) => d[0]);
    if (!who || !times.length) return;
    const took = times.map(() => ({}));
    for (const [spell, count] of Object.entries(pull.lost[who])) {
      const names = [spells[spell], (WDW.SPELLS[spell] || [])[1]], ends = got.auras.filter((a) => a[0] === i && names.includes(a[1])).map((a) => a[3]);
      const order = times.map((t, n) => [ends.some((e) => Math.abs(e - t) < 2) ? 0 : 1, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (let n = 0; n < count; n++) { const at = took[order[n % order.length][1]]; at[spell] = (at[spell] || 0) + 1; }
    }
    took.forEach((uses, n) => { const copper = WDW.raidCost({ all: { [who]: uses }, prices: result.prices }); if (copper) out.push([i, times[n], copper]); });
  });
  return out;
}

// ---- how a fight ends (replay/finale.js) ----
// The bosses of each raid, by encounter: the last fight's screen says whether all of them are down.
const RAIDS = [[3483, 3491], [3337, 3349], [1084, 1084]];
const coinsOf = (copper) => { const silver = Math.round(copper / 100); return silver < 1 ? [[Math.round(copper), 'c']] : [[Math.floor(silver / 100), 'g'], [silver % 100, 's']].filter(([n]) => n); }; // as report.js rounds them
const firstName = (who) => WDW.displayName(who).split(' ')[0], hueOf = (result, who) => (WDW.CLASSES[result.classes[who]] || {}).color || '#fff';
const healingOf = (d, who) => { const mine = d.tally[who] || {}, sum = (o) => Object.values(o || {}).reduce((s, v) => s + v[1], 0); // as week.js adds them up
  return sum(mine.healing) + sum(mine.shields); };
// What the report knows of this fight, so that both say the same: { seconds, left, cost, damage and healing by raider, next: the fight after it, or night: the whole raid }.
function endOf(pull, got, result, root) {
  const d = pull.detail, out = { coins: Object.fromEntries([['g', 'gold'], ['s', 'silver'], ['c', 'copper']].map(([k, f]) => [k, `${root}art/ui/${f}.webp`])) };
  const next = playable().find(([, i]) => i > at), copper = WDW.costIn(result, WDW.usedUp(pull));
  if (copper) out.cost = coinsOf(copper);
  if (d) {
    const boss = WDW.bossesOf(d)[0], who = got.raid.map((r) => Object.keys(result.classes).find((w) => firstName(w) === r.name && result.classes[w] === r.cls));
    out.seconds = d.seconds;
    if (boss && boss.hp.length) out.left = `${Math.round(boss.hp.at(-1)[1] * 100)}%`;
    out.damage = who.map((w) => (w ? WDW.look(d, w).damage : 0));
    out.healing = who.map((w) => (w ? healingOf(d, w) : 0));
  }
  if (next) out.next = next[0].boss; else out.night = () => own(nightOf(result));
  return out;
}
// The raid as a whole: { title, clear, sub, facts, dead }. Pulls without a replay (called off within seconds) count too.
function nightOf(result) {
  const { pulls } = result, fought = pulls.filter((p) => p.detail), last = pulls.at(-1), down = new Set(pulls.filter((p) => p.kill).map((p) => p.enc));
  const range = RAIDS.find(([a, b]) => last.enc >= a && last.enc <= b), of = range ? range[1] - range[0] + 1 : 0, beaten = range ? [...down].filter((e) => e >= range[0] && e <= range[1]).length : down.size, clear = of > 0 && beaten === of;
  const sums = {}, fell = {}, killers = {};
  for (const { detail: d, boss } of fought) for (const who in result.classes) {
    if (!d.gear[who] && !d.tally[who]) continue;
    const look = WDW.look(d, who), one = sums[who] = sums[who] || { damage: 0, healing: 0 };
    one.damage += look.damage;
    one.healing += healingOf(d, who);
    if (look.deaths.length) fell[who] = (fell[who] || 0) + look.deaths.length;
    for (const { hits } of look.deaths) { const h = hits.at(-1); if (h && h.spell) { const key = `${h.spell === 'Melee' ? 'Melee hits' : h.spell}\n${h.by || boss}`; killers[key] = (killers[key] || 0) + 1; } }
  }
  const person = (who) => ({ name: firstName(who), color: hueOf(result, who) }), most = (o, f = (v) => v) => Object.entries(o).sort((a, b) => f(b[1]) - f(a[1]))[0], whole = (n) => Math.round(n).toLocaleString('en-US');
  // Called off, as finale.js tells it: more than half of the raid never died.
  const some = (n, what) => `${n || 'no'} ${what}${n === 1 ? '' : 's'}`, failed = pulls.filter((p) => !p.kill), resets = failed.filter((p) => !p.detail || new Set(p.detail.deaths.map((q) => q.who)).size * 2 < Object.keys(result.classes).filter((w) => p.detail.gear[w] || p.detail.tally[w]).length).length, wipes = failed.length - resets;
  const facts = [], minutes = Math.round((last.at + (last.seconds || 0) - pulls[0].at) / 60), deaths = Object.values(fell).reduce((s, n) => s + n, 0);
  facts.push(['Bosses down', of ? `${beaten} of ${of}` : `${beaten}`, [some(wipes, 'wipe'), resets && some(resets, 'reset'), some(deaths, 'death')].filter(Boolean).join(', ')]);
  if (pulls.length > 1) facts.push(['First pull to last', minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`]);
  const hit = most(sums, (v) => v.damage), heal = most(sums, (v) => v.healing), killer = most(killers);
  if (hit && hit[1].damage) facts.push(['Most damage', person(hit[0]), whole(hit[1].damage)]);
  if (heal && heal[1].healing) facts.push(['Most healing', person(heal[0]), whole(heal[1].healing)]);
  if (killer && killer[1] > 1) { const [spell, by] = killer[0].split('\n'); facts.push(['Deadliest', spell, `${by}, ${killer[1]} deaths`]); }
  const gone = WDW.mergeUses(result.trashLost || {}, ...pulls.map((p) => p.lost || {})), spent = WDW.raidCost(result), lost = WDW.costIn(result, gone);
  if (lost) facts.push(['Lost to deaths', coinsOf(lost)]);
  if (spent) facts.push(['Spent on consumes', coinsOf(spent)]);
  return { clear, title: clear ? 'Raid clear' : 'Raid over', sub: `${WDW.raidName(result)}, ${new Date(pulls[0].at * 1000).toLocaleDateString([], { month: 'long', day: 'numeric' })}`, facts,
    dead: Object.entries(fell).sort((a, b) => b[1] - a[1]).map(([who, n]) => ({ ...person(who), n })) };
}

// Asked by the player (replay/boot.js) for what it plays: { pull, pictures: the ability icons in
// order, face, keep: how the fight before was watched, grades, faces: { [spec icon] = its address } }. Addresses are from the root of the site's folder.
// Used items whose name in the log has no ability picture: [picture in art/icons, color].
const USED = {
  "Healing Potion": ['inv_potion_54', '#ff5a4d'],
  "Thistle Tea": ['inv_drink_milk_05', '#ffe23d'],
  "Major Mana Potion": ['inv_potion_76', '#3f8cff'],
  "Superior Mana Potion": ['inv_potion_74', '#3f8cff'],
  "Greater Mana Potion": ['inv_potion_73', '#3f8cff'],
  "Mana Potion": ['inv_potion_72', '#3f8cff'],
  "Whipper Root Tuber": ['inv_misc_food_55', '#d9a05a'],
  "Stratholme Holy Water": ['inv_potion_75', '#ffe08a'],
  "Lesser Mana Oil": ['inv_potion_99', '#3f8cff'],
  "Wizard Oil": ['inv_potion_104', '#b07af0'],
  "Frost Oil": ['inv_potion_20', '#8fc4ff'],
  "Sharpen Blade V": ['inv_stone_sharpeningstone_05', '#a9b3c0'],
  "Enhance Blunt Weapon V": ['inv_stone_weightstone_05', '#a9b3c0'],
  "Sharpen Weapon - Critical": ['inv_stone_02', '#ff9a4a'],
  "Great Rage": ['inv_potion_21', '#e0632b'],
  "Invulnerability": ['inv_potion_62', '#e0c04a'],
  "Elixir of the Sages": ['inv_potion_165', '#7aa8e0'],
};
// A pull as the player wants it, with its pictures: `kept` is what replays.js read of it.
WDW.pullToPlay = function (result, pull, kept) {
  const { id, c, room } = WDW.REPLAYS[pull.enc], root = new URL('.', document.baseURI).href;
  const got = WDW.wholeReplay(kept, { id, name: pull.boss, kill: pull.kill, c, room, where: `${WDW.raidName({ zone: result.zone })}, ${new Date(pull.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })}` }, pull.detail ? pull.detail.spells : {}, pull.detail ? pull.detail.casts : []);
  const icons = {}, files = [], fileAt = new Map();
  // A Subtlety rogue's Vanish has its square in a fight where it was never pressed too (spec-rogue.js).
  const shown = got.raid.some((r) => r.cls === 'Rogue' && r.spec === 'Subtlety') ? ['Vanish'] : [];
  for (const name of new Set([...got.auras.map((a) => a[1]), ...got.casts.map((a) => a[2]), ...got.press.map((p) => p[3]), ...got.spells, ...shown])) {
    const number = USED[name] ? 0 : WDW.spellNumber(name), file = USED[name] ? `art/icons/${USED[name][0]}.webp` : number ? `art/spells/${number}.webp` : '';
    if (!file) continue;
    if (!fileAt.has(file)) { fileAt.set(file, files.length); files.push(root + file); }
    icons[name] = [fileAt.get(file), USED[name] ? USED[name][1] : WDW.spellHue(name) || '#8b95a6'];
  }
  return { pull: Object.assign(got, { icons, rows: Math.max(1, Math.ceil(files.length / 16)) }), pictures: files, face: root + WDW.bossFace(pull.enc),
    faces: Object.fromEntries(got.raid.map((r) => [r.icon, `${root}art/icons/${r.icon}.webp`])) };
};
WDW.replayPull = function (from) {
  if (!frame || from !== frame.contentWindow) throw new Error('not the one on the page');
  const { pull, keep, shown: { all, result } } = playing, root = new URL('.', document.baseURI).href;
  const ready = WDW.pullToPlay(result, pull, all[WDW.pullKey(pull)]), got = ready.pull;
  // What only the raid itself can tell. The replay does without it too.
  got.take = result.pulls.filter((p) => p.enc === pull.enc && p.at <= pull.at).length; // the intro says "(Take 2)" from the second pull of a boss on
  try { if (pull.detail) got.marks = WDW.marksFor(pull.detail, got.raid); } catch (e) { console.error('No Death Marks for the replay', e); }
  try { got.lost = lostIn(pull, got, result); } catch (e) { console.error('No gold lost for the replay', e); }
  try { got.end = endOf(pull, got, result, root); } catch (e) { console.error('No report for the end of the replay', e); }
  // What everyone pressed in all of the raid's replays: racial abilities tell the player their race (replay/figures.js).
  try {
    got.pressed = {};
    for (const p of result.pulls) {
      const one = all[WDW.pullKey(p)], spells = p.detail ? p.detail.spells : {};
      if (one) for (const [w, , , n] of one.press) {
        const [name] = one.raid[w] || [], mine = name && (got.pressed[name] = got.pressed[name] || new Set());
        if (mine) for (const k of n) mine.add(one.names[k][0] === '#' ? spells[one.names[k].slice(1)] : one.names[k]);
      }
    }
  } catch (e) { console.error('No races for the replay', e); }
  return { ...ready, keep, grades: gradesIn(pull, got.raid) };
};
})(globalThis.WDW = globalThis.WDW || {});
