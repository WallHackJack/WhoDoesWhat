// Reads what the addon Myslot exports (action bars, macros and keys as one text) and fits it onto the bars of the game. import.js is the window for it. The text is only ever read: nothing in it is run.
//   G.myslot.read(text)            = { slots: { 1 to 180: what is on it }, macros, keys: { slot: keys }, ... }, or an Error whose message can be shown.
//   G.myslot.plan(spec, read, rows) = { book, pages } as bars.js keeps them, which WoW bar went to which row (rows: the player's choice, else a guess) and what didn't come along.
// The format is github.com/tg123/myslot: lines with # are remarks, the rest is base64 of 8 bytes (version, 3 fixed ones, CRC-32) and a protobuf message.
(function (G) {
'use strict';
const text8 = new TextDecoder(), fault = (s) => Object.assign(new Error(s), { shown: true });

// ---- the format ----
const crcOf = (b) => { let c = -1; for (let i = 0; i < b.length; i++) { c ^= i > 3 && i < 8 ? 0 : b[i]; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
// A protobuf message as { field number: [values] }: whole numbers, or bytes still to be read.
const fields = (b) => {
  const out = {}; let p = 0; const varint = () => { let n = 0, m = 1; for (;;) { if (p >= b.length) throw fault('This text breaks off in the middle.'); const c = b[p++]; n += (c & 127) * m; m *= 128; if (c < 128) return n; if (m > 2 ** 70) throw fault('This text is damaged.'); } };
  while (p < b.length) { const tag = varint(), f = Math.floor(tag / 8), w = tag % 8; let v; if (w === 0) v = varint(); else if (w === 2) { const n = varint(); if (p + n > b.length) throw fault('This text breaks off in the middle.'); v = b.subarray(p, p += n); } else if (w === 5) p += 4; else if (w === 1) p += 8; else throw fault('This text is damaged.'); (out[f] = out[f] || []).push(v); }
  return out;
};
const num = (m, f) => { const v = m[f] && m[f][0]; return typeof v === 'number' ? v : 0; }, str = (m, f) => { const v = m[f] && m[f][0]; return v && typeof v !== 'number' ? text8.decode(v) : ''; }, list = (m, f) => (m[f] || []).filter((v) => v && typeof v !== 'number').map(fields);

// Keys by Myslot's numbers, as the browser calls them.
const KEYS = {}; [...'F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 F13'.split(' ').map((k, i) => [i + 1, k]), ...Array.from({ length: 29 }, (_, i) => [i + 16, 'M' + (i + 3)]), ...Array.from({ length: 10 }, (_, i) => [i + 45, 'Numpad' + i]), ...Array.from({ length: 10 }, (_, i) => [i + 55, 'Digit' + i]), ...Array.from({ length: 26 }, (_, i) => [i + 65, 'Key' + String.fromCharCode(65 + i)]), ...'Backquote Minus Equal BracketLeft BracketRight Semicolon Quote Backslash Comma Period Slash CapsLock NumLock PageDown PageUp End Home Delete Insert ArrowDown ArrowRight ArrowUp ArrowLeft Tab Backspace Enter Escape'.split(' ').map((k, i) => [i + 91, k]), [119, 'NumpadEqual'], [120, 'NumpadDecimal'], [121, 'NumpadDivide'], [122, 'NumpadMultiply'], [123, 'NumpadSubtract'], [124, 'NumpadAdd'], [125, 'Space'], [126, 'WU'], [127, 'WD']].forEach(([n, k]) => { KEYS[n] = k; });
const MODS = { 1: 4, 2: 2, 3: 1, 4: 8, 106: 3, 107: 6, 108: 3, 109: 5, 100: 6, 101: 5, 110: 7, 111: 7, 112: 7, 113: 7, 114: 7, 115: 7 }; // Alt 1, Ctrl 2, Shift 4, Meta 8
// { key: as bars.js writes it or '', why: what it is in WoW if the game can't have it }
const keyOf = (m) => { const mod = m[3] ? num(m, 3) : num(m, 2) ? MODS[num(m, 2)] ?? 8 : 0, k = KEYS[num(m, 1)] || ''; const fronts = [[2, 'ctrl'], [4, 'shift'], [1, 'alt']].filter(([b]) => mod & b).map(([, m]) => G.mod.front(m)), key = fronts.slice().sort().join('') + k, said = (mod & 1 ? 'Alt-' : '') + (mod & 2 ? 'Ctrl-' : '') + (mod & 4 ? 'Shift-' : '') + G.keyName(k); return !k ? { key: '', why: str(m, 15) || '?' } : mod & 8 || fronts.includes('') || G.noKey(k, key) ? { key: '', code: k, why: said } : { key, code: k, why: said }; };
// The keys one moves with, by Myslot's numbers. It writes down every key that is bound, WoW's defaults too, so one that isn't there isn't bound.
const WAYS = { 2: 'fwd', 3: 'back', 4: 'turnl', 5: 'turnr', 6: 'left', 7: 'right', 8: 'jump' };
// Which button a binding is for: a slot, 'main 1' to 'main 12' (the bar that changes with stance and form), 'stance 1', or 'spell x', 'macro x'. WoW's own four bars by Myslot's numbers, the rest by name; bar addons number their buttons like WoW's slots.
const MULTI = [60, 48, 24, 36, 144, 156, 168], multi = (b, n) => (MULTI[b - 1] === undefined ? '' : MULTI[b - 1] + n);
const placeOf = (id, c) => {
  if (id >= 26 && id <= 37) return 'main ' + (id - 25); if (id >= 48 && id <= 57) return 'main ' + (id - 47); if (id >= 38 && id <= 47) return 'stance ' + (id - 37); if (id >= 198 && id <= 245) return multi(1 + Math.floor((id - 198) / 12), 1 + (id - 198) % 12); if (id >= 324 && id <= 359) return multi(5 + Math.floor((id - 324) / 12), 1 + (id - 324) % 12);
  let m = c.match(/^MULTIACTIONBAR(\d)BUTTON(\d+)$/); if (m) return multi(+m[1], +m[2]); if ((m = c.match(/^ACTIONBUTTON(\d+)$/))) return 'main ' + m[1];
  if ((m = c.match(/^CLICK (?:BT4Button|DominosActionButton)(\d+):/))) return +m[1] < 13 ? 'main ' + m[1] : +m[1] <= 180 ? +m[1] : ''; if ((m = c.match(/^(?:CLICK ElvUI_Bar(\d+)Button|ELVUIBAR(\d+)BUTTON)(\d+)/))) { const b = +(m[1] || m[2]), n = +m[3]; return b === 1 ? 'main ' + n : b <= 15 && n < 13 ? (b - 1) * 12 + n : ''; }
  return (m = c.match(/^(SPELL|MACRO|ITEM) (.+)$/)) ? `${m[1].toLowerCase()} ${m[2]}` : '';
};

const read = (text) => {
  const body = String(text).slice(0, 3e6).split(/[\r\n]+/).map((s) => s.trim()).filter((s) => /^[A-Za-z0-9+/]+=*$/.test(s)).join(''); let b; try { b = Uint8Array.from(atob(body.replace(/=+$/, '').replace(/^(.*)$/, (s) => s + '='.repeat(-s.length & 3))), (c) => c.charCodeAt(0)); } catch (_) { throw fault('This is not a Myslot export.'); }
  if (b.length < 9 || b[1] !== 86 || b[2] !== 4 || b[3] !== 22) throw fault('This is not a Myslot export.'); if (((b[4] << 24 | b[5] << 16 | b[6] << 8 | b[7]) >>> 0) !== crcOf(b)) throw fault('Part of the text is missing. Copy all of it again.');
  const m = fields(b.subarray(8)), out = { slots: {}, macros: {}, keys: {}, binds: 0, moves: null };
  for (const q of list(m, 3)) out.macros[num(q, 3)] = { name: str(q, 1), body: str(q, 2) };
  for (const q of list(m, 1)) { const id = num(q, 1); if (id > 0 && id <= 180) out.slots[id] = { type: num(q, 2), n: num(q, 3), s: str(q, 4) }; }
  for (const q of list(m, 2)) { const way = WAYS[num(q, 1)]; if (way) { const l = [2, 3, 4].flatMap((f) => list(q, f)).map(keyOf).filter((k) => k.key && k.key === k.code && (way === 'jump' || !/^W[UD]$/.test(k.key))).map((k) => k.key); if (l.length) { const o = out.moves = out.moves || {}; o[way] = (o[way] || []).concat(l); } continue; } const at = placeOf(num(q, 1), str(q, 15)); if (!at) continue; const l = [2, 3, 4].flatMap((f) => list(q, f)).map(keyOf); if (l.length) { out.binds++; out.keys[at] = (out.keys[at] || []).concat(l); } }
  if (!Object.keys(out.slots).length) throw fault('There are no action bars in this text. Export them in Myslot too.'); return out;
};

// ---- what a button casts ----
const SAME = { 'faerie fire (feral)': 'Faerie Fire', 'bear form': 'Dire Bear Form', 'mark of the wild': 'Gift of the Wild', 'lesser heal': 'Heal' };
// Things in the bags: any size of a kind is the one the game has.
const BAGS = [[/healing potion|healing draught/i, ['Healing Potion']], [/healthstone/i, ['Major Healthstone']], [/mana potion|mana draught/i, ['Major Mana Potion']], [/(demonic|dark) rune/i, ['Demonic Rune', 'Dark Rune']], [/rage potion/i, ['Mighty Rage Potion']], [/frenzy potion/i, ['Major Frenzy Potion']], [/stoneshield/i, ['Greater Stoneshield Potion']], [/shadow protection potion/i, ['Greater Shadow Protection Potion']], [/dynamite/i, ['SAF-T Clever Dynamite']], [/sapper/i, ['Goblin Sapper Charge']], [/juju flurry/i, ['Juju Flurry']], [/juju might/i, ['Juju Might']], [/juju guile/i, ['Juju Guile']], [/thistle tea/i, ['Thistle Tea']], [/mana (agate|jade|citrine|ruby)/i, ['Mana Ruby']], [/blackhand's breadth/i, ["Blackhand's Breadth"]], [/eye of the beast/i, ['Eye of the Beast']], [/analyzing weaknesses/i, ['Analyzing Weaknesses']], [/talisman of ascendance|ascendance/i, ['Talisman of Ascendance']], [/serenity/i, ['Serenity Field']], [/cannonball runner|scarlet cannon/i, ['Cannonball Runner']], [/spellblasting/i, ['Major Spellblasting Potion']]];
const ITEMS = { 'healing potion': '118 858 929 1710 3928 13446 17348 17349 18839 268881 268882 268883 282011', 'healthstone': '5509 5510 5511 5512 9421 19004 19005 19006 19007 19008 19009 19010 19011 19012 19013', 'mana potion': '2455 3385 3827 6149 13443 13444 17351 17352 18841 282013', 'dark rune': '12662 20520', 'rage potion': '5631 5633 13442', 'frenzy potion': '250938 250939 250940 250941 250942 250943', 'spellblasting potion': '250932 250933 250934 250935 250936 250937', 'stoneshield': '4623 13455', 'shadow protection potion': '6048 13459', 'dynamite': '4358 4365 4378 6714 10507 18588 18641 260792 260798 260814', 'sapper': '10646', 'juju flurry': '12450', 'juju might': '12460', 'juju guile': '12458', 'thistle tea': '7676', 'mana ruby': '5514 5513 8007 8008', "blackhand's breadth": '13965', 'eye of the beast': '13968', 'talisman of ascendance': '22678', 'cannonball runner': '13382' }, ITEM = {}; for (const n in ITEMS) for (const i of ITEMS[n].split(' ')) ITEM[i] = n;
let NAMES = null; const spellName = (id) => { if (!NAMES) { NAMES = new Map(); for (const l of (G.SPELLIDS || '').trim().split('\n')) { const [n, s] = l.split('|'); let p = 0; for (const d of (s || '').split(' ')) NAMES.set(p += parseInt(d, 36), n); } } return NAMES.get(id) || ''; };

// What the conditions of a macro come out as in a fight, standing at the enemy, in this form or stance, with `mod` held.
const holds = (c, at) => c.split(',').every((q) => {
  q = q.trim().toLowerCase(); if (!q || /^(@|target=)/.test(q)) return true; const m = q.match(/^(no)?([a-z]+)(?::(.*))?$/); if (!m) return true; const [, no, k, v = ''] = m, any = (x) => (v ? v.split('/').some((w) => w.trim() === String(x)) : !!x);
  const yes = k === 'mod' || k === 'modifier' ? (v ? v.split('/').includes(at.mod) : !!at.mod) : k === 'stance' || k === 'form' ? any(at.stance) : k === 'btn' || k === 'button' ? any(1) : /^(stealth|dead|mounted|flying|flyable|swimming|channeling|outdoors|vehicleui|petbattle|resting)$/.test(k) ? false : true; return no ? !yes : yes;
});
// [[all conditions], what] for each part between semicolons
const parts = (s) => s.split(';').map((p) => { const l = []; p = p.trim(); for (let m; (m = p.match(/^\[([^\]]*)\]\s*/)); p = p.slice(m[0].length)) l.push(m[1]); return [l, p.trim()]; });
// A macro as the one ability it is there for: what its icon shows, else the first thing it casts that takes a global cooldown, else the first one.
const simple = (body, at, known) => {
  const A = at.all, first = (s, seq) => { let any = ''; for (const [cs, what] of parts(s)) { const l = (seq ? what.replace(/^reset=\S+\s*/i, '').split(',') : [what]).map((q) => known(q.trim().replace(/^!/, ''))).filter(Boolean); if (!l.length) { if (what && !any && (!cs.length || cs.some((c) => holds(c, at)))) any = ' '; continue; } if (!cs.length || cs.some((c) => holds(c, at))) return l[0]; if (!any || any === ' ') any = l[0]; } return any.trim(); };
  let shows = ''; const casts = []; for (const raw of body.split(/\r?\n/)) { const m = raw.trim().match(/^(#showtooltip|#show|\/castsequence|\/castrandom|\/cast|\/use|\/spell)\s+(.+)$/i); if (!m) continue; const n = first(m[2], /^\/castsequence|^\/castrandom/i.test(m[1])); if (!n) continue; if (m[1][0] === '#') shows = shows || n; else casts.push(n); }
  return shows || casts.find((n) => A[n].gcd !== false) || casts[0] || '';
};
// What a macro does with Shift or Ctrl held, if it says so itself.
const withMod = (body, at, known, mod) => { const re = new RegExp(`\\[[^\\]]*\\bmod(?:ifier)?(?::[a-z/]*${mod})?[,\\]]`, 'i'); return re.test(body) ? simple(body.replace(/^#.*$/gm, ''), { ...at, mod }, known) : ''; };

// ---- fitting it in ----
const NAMED = [['main', 'Bar 1 (main)'], [60, 'Bar 2'], [48, 'Bar 3'], [24, 'Bar 4'], [36, 'Bar 5'], [144, 'Bar 6'], [156, 'Bar 7'], [168, 'Bar 8'], [12, 'Bar 1, page 2']];
// Where the main bar is in the form or stance of the spec, and the bars of the others: 72 is the first of them in WoW's slots.
const MAIN = { fury: 96, prot: 84, balance: 108, shadow: 72 }, STANCE = { fury: 3, prot: 2, balance: 5, shadow: 1 }, FORMS = { cat: [72, 3], bear: [96, 1] }, ORDER = { Warrior: ['Battle Stance', 'Defensive Stance', 'Berserker Stance'], Druid: ['Dire Bear Form', 'Aquatic Form', 'Cat Form', 'Travel Form', 'Moonkin Form'], Rogue: ['Stealth'], Priest: ['Shadowform'] };
const ROWS = 3, WIDE = 12, N = 44;

const plan = (s, R, chosen) => {
  const all = G.can(s), low = {}; for (const n in all) if (all[n].no !== ' ') low[n.toLowerCase()] = n;
  const first = s.bars.slice(); while (first.length < N) first.push(['', '']); const now = G.layout(s).moves, moves = R.moves && Object.fromEntries(Object.keys(G.MOVES).map((k) => [k, R.moves[k] || []])), M = moves || now;
  // Without a way to go forward, back, sideways or up the game's own key does it, if the text has nothing else on it.
  if (moves) { const busy = new Set(Object.values(R.keys).flat().map((k) => k.key).concat(Object.values(moves).flat())); for (const k of ['fwd', 'back', 'jump', ...(['left', 'right', 'turnl', 'turnr'].some((k) => moves[k].length) ? [] : ['left', 'right'])]) if (!moves[k].length) moves[k] = G.MOVES[k].filter((c) => !busy.has(c)); }
  const fits = (l) => l && (l.find((k) => k.key && !G.noKey(k.code, k.key, M)) || { key: '', why: l[0].why }), lost = new Set(), stuck = new Map(), from = {};
  const bag = (n) => { for (const [re, l] of BAGS) if (re.test(n)) return l.find((q) => all[q]) || ''; return ''; }, trinket = (n) => G.trinkets.of(s)[n - 13] || '';
  const knower = (form) => (q) => { q = q.replace(/\s*\((?:rank|rang|rango|ранг)[^)]*\)\s*$/i, '').trim(); const l = q.toLowerCase(); if (/^1[34]$/.test(q)) return trinket(+q); const id = q.match(/^item:(\d+)/i); if (id) return ITEM[id[1]] ? bag(ITEM[id[1]]) : ''; if (l === 'feral charge') return low[form === 'bear' ? 'feral charge (bear)' : 'feral charge (cat)'] || ''; return low[l] || low[(SAME[l] || '').toLowerCase()] || bag(q); };
  const at = (form) => ({ stance: form ? FORMS[form][1] : STANCE[s.id] || 0, mod: '', all });
  // What is on a slot: { name, was: how WoW has it }; name is '' if the game doesn't have it.
  const what = (n, form = '') => {
    const q = R.slots[n]; if (!q) return null; const known = knower(form);
    if (q.type === 1) { const w = spellName(q.n); return q.n === 6603 ? { name: '', was: '' } : { name: known(w), was: w || 'an unknown spell' }; }
    if (q.type === 2) { const w = ITEM[q.n]; return { name: w ? bag(w) : '', was: w || 'an item' }; }
    if (q.type === 3) { const m = R.macros[q.n]; if (!m) return { name: '', was: 'a macro' }; const name = simple(m.body, at(form), known); return { name, was: `the macro ${m.name.trim() || 'without a name'}`, macro: m, form }; }
    return q.type === 5 ? null : { name: '', was: '' };
  };
  const has = (base) => Array.from({ length: WIDE }, (_, i) => what(base + i + 1)).some((q) => q && q.name), own = MAIN[s.id] && has(MAIN[s.id]) ? MAIN[s.id] : 0, baseOf = (b) => (b === 'main' ? own : b), key = (b, i) => fits(R.keys[b === 'main' ? 'main ' + (i + 1) : b + i + 1]) || null;
  const bars = NAMED.map(([id, label]) => ({ id, label, on: Array.from({ length: WIDE }, (_, i) => ({ ...(what(baseOf(id) + i + 1) || { name: '', was: '' }), key: key(id, i) })) })).map((b) => ({ ...b, n: b.on.filter((q) => q.name).length })).filter((b) => b.n || b.id === 'main' && s.pages);

  // Which bar goes to which row: the three fullest, where the game has the same keys; if there is little of that, the main bar at the bottom as in WoW.
  let rows = chosen; if (!rows) {
    const top = bars.slice().sort((a, b) => (b.id === 'main') - (a.id === 'main') || b.n - a.n).slice(0, ROWS), list = bars.filter((b) => top.includes(b)), fit = (b, r) => b.on.reduce((n, q, i) => n + (q.key && q.key.key && q.name ? (first[r * WIDE + i][1] === q.key.key ? 2 : first.slice(r * WIDE, (r + 1) * WIDE).some((f) => f[1] === q.key.key) ? 1 : 0) : 0), 0);
    rows = [2, 1, 0].map((i) => (list[i] ? list[i].id : 0)); let best = 9; const slots = [list[0] || 0, list[1] || 0, list[2] || 0]; for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) { const l = p.map((i) => slots[i]), n = l.reduce((n, b, r) => n + (b ? fit(b, r) : 0), 0); if (n > best) { best = n; rows = l.map((b) => (b ? b.id : 0)); } }
  }
  const book = Array.from({ length: N }, () => ['', '']), pages = {}, forms = Object.keys(s.pages || {}), used = new Set(), placed = new Set(), note = (i, q) => { if (q.was && q.was !== q.name) from[i] = q.was; };
  const row = (r, b) => b && b.on.forEach((q, i) => { const k = r * WIDE + i; if (q.key) { if (q.key.key && !used.has(q.key.key)) { book[k][1] = q.key.key; used.add(q.key.key); } else if (q.name && q.key.why) stuck.set(q.name, q.key.why); } if (q.name) { book[k][0] = q.name; placed.add(q.name); note(k, q); } });
  rows.forEach((id, r) => row(r, bars.find((b) => b.id === id)));
  // A druid's forms have the main bar to themselves.
  const mainRow = rows.indexOf('main'); for (const f of forms) { pages[f] = Array(N).fill(null); if (mainRow < 0) continue; const l = Array.from({ length: WIDE }, (_, i) => what(FORMS[f][0] + i + 1, f)); if (!l.some((q) => q && q.name)) continue; l.forEach((q, i) => { const k = mainRow * WIDE + i; pages[f][k] = q && q.name || ''; if (q && q.name) { placed.add(q.name); note(f + k, q); } }); }
  // The same ability twice: the one without a key gives up its place.
  for (let i = 0; i < N; i++) if (book[i][0] && !book[i][1] && book.some((q, k) => k !== i && q[0] === book[i][0] && (q[1] || k < i))) { book[i][0] = ''; delete from[i]; }

  // ---- what is left goes on free buttons: first what has a key of its own, then the rest, then what the spec has and the text doesn't ----
  const small = (n) => all[n].gcd === false && (all[n].group || all[n].count), open = (i) => !book[i][0] && forms.every((f) => !pages[f][i]), clear = (i) => forms.every((f) => pages[f][i] === null), noRoom = [];
  const spot = (n, keyed) => { const ids = book.map((_, i) => i).filter(open), rank = (i) => (i >= 36 === !!small(n) ? 0 : 4) + (clear(i) ? 0 : 2) + (!!book[i][1] === keyed ? 1 : 0); return ids.sort((a, b) => rank(a) - rank(b) || a - b)[0]; };
  const put = (n, k, q) => { if (placed.has(n) || !k && (s.gone || []).includes(n)) return true; if (k && used.has(k)) k = ''; const i = spot(n, !!k); if (i === undefined) { noRoom.push(n); return false; } if (k) { used.delete(book[i][1]); book[i][1] = k; used.add(k); } book[i][0] = n; placed.add(n); if (q) note(i, q); return true; };
  const rest = []; const add = (q, k) => { if (q && q.name) rest.push({ q, k: k && k.key || '', why: k && k.why || '' }); };
  for (const b of bars) if (!rows.includes(b.id)) b.on.forEach((q) => add(q, q.key));
  for (const k in R.keys) { const m = k.match(/^(stance|spell|item|macro) (.+)$/); if (!m) continue; const M = m[1] === 'macro' && Object.values(R.macros).find((q) => q.name === m[2]), n = m[1] === 'stance' ? knower('')((ORDER[s.cls] || [])[m[2] - 1] || '') : M ? simple(M.body, at(''), knower('')) : m[1] === 'macro' ? '' : knower('')(m[2]); add({ name: n, was: M ? `the macro ${M.name}` : '' }, fits(R.keys[k])); }
  // A macro that does something else with Shift or Ctrl held: that is a button with that key here.
  for (const b of bars) b.on.forEach((q) => { if (q.macro && q.key && /^[^-]+$/.test(q.key.key)) for (const [mod, c] of ['shift', 'ctrl', 'alt'].map((m) => [m, G.mod.front(m)]).filter((q) => q[1])) { const n = withMod(q.macro.body, at(''), knower(''), mod), k = c + q.key.key; if (n && n !== q.name && !G.noKey(q.key.key, k, M)) rest.push({ q: { name: n, was: q.was }, k }); } });
  const other = []; for (let b = 72; b < 120; b += 12) { const f = forms.find((f) => FORMS[f][0] === b) || ''; if (f && mainRow >= 0 || b === own) continue; for (let i = 1; i <= WIDE; i++) { const q = what(b + i, f); if (q && q.name) other.push({ q, k: '' }); else if (q && q.was) lost.add(q.was); } } if (own) for (let i = 1; i <= WIDE; i++) { const q = what(i); if (q && q.name) other.push({ q, k: '' }); }
  // Rewind keeps a place, with F4 if that is free.
  const keyed = (k) => used.has(k) || rest.some((q) => q.k === k); { const k = keyed('F4') ? '' : 'F4', i = open(39) ? 39 : spot('Rewind', !!k); if (i !== undefined) { book[i][0] = 'Rewind'; placed.add('Rewind'); if (k) { used.delete(book[i][1]); book[i][1] = k; used.add(k); } } }
  const moved = new Set(); for (const q of [...rest.filter((q) => q.k), ...rest.filter((q) => !q.k), ...other]) { if (!placed.has(q.q.name) && other.includes(q)) moved.add(q.q.name); if (!placed.has(q.q.name) && q.why) stuck.set(q.q.name, q.why); put(q.q.name, q.k, q.q); }
  const extra = []; const give = (n, k, f) => { if (!n || placed.has(n)) return; if (f && pages[f]) { const i = pages[f].findIndex((q, i) => q === '' && book[i][1]); if (i >= 0) { pages[f][i] = n; placed.add(n); extra.push(n); return; } } if (put(n, k && !used.has(k) && !G.moveOf(M, k) ? k : '')) extra.push(n); };
  first.forEach(([n, k]) => give(n, k)); for (const f of forms) s.pages[f].forEach((n) => give(n, '', f));
  for (let i = 1; i <= 180; i++) { const q = i <= 72 || i > 144 || i > 72 && i <= 120 ? what(i, forms.find((f) => i > FORMS[f][0] && i <= FORMS[f][0] + WIDE) || '') : null; if (q && !q.name && q.was) lost.add(q.was); }
  G.topKeys(book); for (const [n] of stuck) if (book.some((q) => q[0] === n && q[1])) stuck.delete(n);
  return { book, pages, moves, rows, bars: bars.map(({ id, label, n }) => ({ id, label, n })), from, found: bars.reduce((n, b) => n + b.n, 0) + other.length + forms.reduce((n, f) => n + pages[f].filter(Boolean).length, 0), lost: [...lost], stuck: [...stuck], moved: [...moved].filter((n) => !noRoom.includes(n)), noRoom: [...new Set(noRoom)], extra, keys: R.binds, mine: Object.keys(R.slots).filter((i) => { const q = what(+i); return q && all[q.name] && s.abilities[q.name] && !small(q.name); }).length };
};
G.myslot = { read, plan };
})(globalThis.GAME = globalThis.GAME || {});
