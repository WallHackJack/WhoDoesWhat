// Which ability and which key is on each button of a spec's bars: the player's own, kept in the browser, or the first layout. The fight's bars (hud.js) and the guide (guide.js) both read it here.
(function (G) {
'use strict';
// Bars kept before the wheel and the side buttons were put right (first name) get those keys changed, unless they had been set by hand.
const FIRST = 'wdw.game-bars', WAS = { 10: 's-KeyT', 11: 'KeyT', 20: 's-M4', 21: 'M4', 32: 's-M5', 33: 'M5', 34: 's-KeyG', 35: 'KeyG' };
// The places of a bar: 0 to 35 the keys and the mouse, 36 to 43 the potions over them (`over`), and 44 and 45, which every spec has besides its own 44, are X without and with the modifier.
const over = (i) => i > 35 && i < 44, OLDS = 44, X = ['KeyX', 's-KeyX'], withX = (l) => { for (const k of X) if (l.length < OLDS + X.length) l.push(['', l.some((q) => q[1] === k) ? '' : k]); return l; };
// Bars kept when there were 24 buttons for potions: what was on the ones that are gone moves to a free button, with its key.
const fewer = (l, BARS) => { const n = BARS.length, rest = l.slice(n); l = l.slice(0, n); const free = () => { const i = l.findIndex((q, i) => i > 35 && !q[0]); return i < 0 ? l.findIndex((q) => !q[0]) : i; }; for (const [name, key] of rest) { const i = name ? free() : -1; if (i >= 0) l[i] = [name, key || l[i][1]]; } for (const [name] of BARS.slice(36)) if (name && !l.some((q) => q[0] === name)) { const i = l.findIndex((q, i) => i > 35 && !q[0]); if (i >= 0) l[i][0] = name; } return l; };
const load = (KEEP, first, BARS) => { const read = (k) => { try { const l = JSON.parse(localStorage.getItem(k)); if (Array.isArray(l) && (l.length === BARS.length || l.length === OLDS || l.length === 60)) return l; } catch (_) { } return null; }; let l = read(KEEP); if (!l && first && (l = read(FIRST))) { const mine = Object.keys(WAS).filter((i) => l[i][1] === WAS[i]); for (const i of mine) l[i][1] = ''; for (const i of mine) if (!l.some((q) => q[1] === BARS[i][1])) l[i][1] = BARS[i][1]; } if (l && l.length === 60) l = fewer(l, BARS.slice(0, OLDS)); if (l && l.length === OLDS) withX(l); return l || BARS.map((q) => q.slice()); };
const CODES = { M3: 'M3', M4: 'M4', M5: 'M5', WU: 'W↑', WD: 'W↓', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backquote: '`', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', PageUp: 'PgUp', PageDown: 'PgDn' };
// The modifier: the key one holds for the second set of buttons, Shift unless the player picked Ctrl or Alt, for every spec. Kept bars and the specs' files always write it `s-`, whichever it is, so nothing on the bars changes with it.
// `c-` is the other one: Ctrl, or Shift when Ctrl is the modifier. on(e), other(e): is it held in this event; front: what a held key of the keyboard is written as, '' = not to be had.
const MOD = 'wdw.game-modifier', HELD = { shift: ['shiftKey', 's-'], ctrl: ['ctrlKey', 'c-'], alt: ['altKey', 'a-'] };
let mod = 'shift'; try { const m = localStorage.getItem(MOD); if (HELD[m]) mod = m; } catch (_) { }
const mate = () => (mod === 'ctrl' ? 'shift' : 'ctrl');
G.mod = { get is() { return mod; }, set(m) { mod = m; try { localStorage.setItem(MOD, m); } catch (_) { } }, on: (e) => !!e[HELD[mod][0]], other: (e) => !!e[HELD[mate()][0]], front: (m) => (m === mod ? 's-' : m === mate() ? 'c-' : '') };
const shown = (k) => { if (!k) return ''; const [, front, c] = k.match(/^((?:[cs]-)*)(.*)$/); return front.replace(/[cs]-/g, (q) => HELD[q === 's-' ? mod : mate()][1]) + (CODES[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'N')); };
// Rewind goes on a free button of any bars that don't have it yet, with Ctrl+Z; nothing else moves.
const withBack = (book, pages) => { if ([book.map((q) => q[0]), ...Object.values(pages)].some((l) => l.includes('Rewind'))) return; const l = book.map((_, i) => i).filter((i) => !book[i][0] && Object.values(pages).every((p) => !p[i])), i = l.find((i) => over(i) && !book[i][1]) ?? l.find((i) => !book[i][1]) ?? l[0]; if (i === undefined) return; for (const p of Object.values(pages)) p[i] = null; book[i][0] = 'Rewind'; if (!book.some((q) => q[1] === 'c-KeyZ')) book[i][1] = 'c-KeyZ'; };

// Rewind's key is F4: it swaps places with what is on that button, which gets the next free F key. Not if it has a key set by hand, or F4 has been moved. Ctrl+Z does it as well (boot.js), so no other button keeps that.
const toF4 = (book, pages) => {
  const i = book.findIndex((q) => q[0] === 'Rewind'), at = book.findIndex((q) => q[1] === 'F4'); if (i < 0 || i === at || !/^(c-KeyZ|F\d)?$/.test(book[i][1]) || at >= 0 && at !== 39) return;
  if (at < 0) book[i][1] = 'F4'; else { [book[i][0], book[at][0]] = [book[at][0], book[i][0]]; for (const l of Object.values(pages)) [l[i], l[at]] = [l[at], l[i]]; }
  for (const q of book) if (q[1] === 'c-KeyZ') q[1] = '';
};

// Bars kept from before every spec had dynamite and a sapper charge get them once: on the button and key they have on the first layout if those are free, or else on a free button. Nothing else moves.
const bombs = (book, pages, BARS) => {
  const all = Object.values(pages), clear = (i) => book[i] && !book[i][0] && all.every((p) => !p[i]);
  for (const name of ['Goblin Sapper Charge', 'SAF-T Clever Dynamite']) {
    const at = BARS.findIndex((q) => q[0] === name); if (at < 0 || book.some((q) => q[0] === name) || all.some((p) => p.includes(name))) continue;
    const i = clear(at) ? at : book.findIndex((_, i) => over(i) && clear(i)) < 0 ? book.findIndex((_, i) => clear(i)) : book.findIndex((_, i) => over(i) && clear(i)); if (i < 0) continue;
    book[i][0] = name; for (const p of all) p[i] = null; if (!book[i][1] && !book.some((q) => q[1] === BARS[at][1])) book[i][1] = BARS[at][1];
  }
};

// Always Crit is on F6, and what was there goes to the next free button of that row. Kept bars get that once.
const extras = (book, pages) => {
  const all = Object.values(pages), has = (n) => book.some((q) => q[0] === n) || all.some((p) => p.includes(n)), clear = (i) => !book[i][0] && all.every((p) => !p[i]), spare = (not) => { const l = book.map((_, i) => i).filter((i) => i !== not && clear(i)); return l.find((i) => over(i)) ?? l.find((i) => book[i][1]) ?? l[0] ; }, lay = (i, n) => { book[i][0] = n; for (const p of all) p[i] = null; };
  if (!has('Always Crit')) { const at = book.findIndex((q) => q[1] === 'F6'); if (at >= 0 && clear(at)) lay(at, 'Always Crit'); else { const i = spare(at); if (i !== undefined) { if (over(at) && over(i)) { book[i][0] = book[at][0]; for (const p of all) p[i] = p[at]; lay(at, 'Always Crit'); } else { lay(i, 'Always Crit'); if (at < 0 && !book[i][1]) book[i][1] = 'F6'; } } } }
  G.topKeys(book);
};

// The Juju (G.juju in specs.js) is on Shift+C for every spec, so BARS needn't have it. What was there goes to a free button down there (NEAR), or else to where the Juju was, or to any free one. Kept bars get that once.
const NEAR = ['KeyZ', 'KeyX', 's-KeyZ', 's-KeyX', 's-KeyB', 'KeyB', 's-KeyV', 'KeyV'];
const juju = (book, pages, s) => {
  const name = G.juju(s), all = Object.values(pages), clear = (i) => !book[i][0] && all.every((p) => !p[i]), key = (k) => book.findIndex((q) => q[1] === k), swap = (i, j) => { [book[i][0], book[j][0]] = [book[j][0], book[i][0]]; for (const p of all) [p[i], p[j]] = [p[j], p[i]]; };
  for (const q of book) if (q[0] !== name && /^Juju /.test(q[0])) q[0] = ''; const had = book.findIndex((q) => q[0] === name); let i = key('s-KeyC');
  if (i < 0) { i = had >= 0 ? had : book.findIndex((q, j) => clear(j) && !q[1]); if (i < 0) i = book.findIndex((_, j) => clear(j)); if (i >= 0) book[i][1] = 's-KeyC'; } if (i < 0 || i === had) return;
  if (had >= 0) { book[had][0] = ''; for (const p of all) if (p[had] === name) p[had] = null; }
  if (!clear(i)) { const j = [...NEAR.map(key), had, ...[...book.keys()].filter((j) => j > 35 && j < 44), ...[...book.keys()].filter((j) => book[j][1]), ...book.keys()].find((j) => j >= 0 && j !== i && clear(j)); if (j === undefined) { if (had >= 0) book[had][0] = name; return; } swap(i, j); }
  book[i][0] = name; for (const p of all) p[i] = null;
};

// The three big cooldowns (`big` in the spec: potion, trinket, trinket) are on Shift+3, Shift+4 and Shift+5 for every spec. Kept bars get that once: each changes places with what was on that key; one that wasn't on the bars
// at all takes the key, and what was there goes to a free button, or to one with something nobody misses (IDLE). GONE: what the new ones take the place of. Trinkets that aren't worn are gone already (trinkets.js).
const BIG = ['s-Digit3', 's-Digit4', 's-Digit5'], GONE = { balance: ['Major Frenzy Potion'] }, IDLE = { prot: ['Hamstring'] }, BEFORE = { 'Superior Spellblasting Potion': 'Major Spellblasting Potion' };
// WHEEL: in the same way, the sapper charge is on the wheel up and the dynamite on the wheel down.
const WHEEL = [['WU', 'WD'], ['Goblin Sapper Charge', 'SAF-T Clever Dynamite']];
const reserve = (book, pages, s, keys = BIG, names = [s.big[0], ...G.trinkets.of(s)]) => {
  const all = Object.values(pages), clear = (i) => !book[i][0] && all.every((p) => !p[i]), lay = (i, n) => { book[i][0] = n; for (const p of all) p[i] = null; }, swap = (i, j) => { [book[i][0], book[j][0]] = [book[j][0], book[i][0]]; for (const p of all) [p[i], p[j]] = [p[j], p[i]]; };
  for (const q of book) { q[0] = BEFORE[q[0]] || q[0]; if ((GONE[s.id] || []).includes(q[0])) q[0] = ''; }
  const first = full(s), at = keys.map((k) => { let i = book.findIndex((q) => q[1] === k); if (i < 0) { const j = first.findIndex((q) => q[1] === k); if (j >= 0 && !book[j][1]) { book[j][1] = k; i = j; } } return i; });
  names.forEach((name, n) => {
    const i = at[n]; if (i < 0 || book[i][0] === name && all.every((p) => p[i] === null)) return;
    const from = book.findLastIndex((q, j) => q[0] === name && !at.includes(j) && all.every((p) => p[j] === null)), held = at.find((j) => j >= 0 && j !== i && book[j][0] === name); if (from >= 0 || held !== undefined) { swap(i, from >= 0 ? from : held); for (const p of all) p[i] = null; return; }
    if (!clear(i)) { const free = book.map((_, j) => j).filter((j) => !at.includes(j)), twice = (j) => book[j][0] && book.some((q, k) => k !== j && q[0] === book[j][0]) && all.every((p) => p[j] === null), j = free.find((j) => over(j) && clear(j)) ?? free.find((j) => clear(j) && book[j][1]) ?? free.find((j) => (IDLE[s.id] || []).includes(book[j][0])) ?? free.find(twice) ?? free.find(clear); if (j === undefined) return; if (!clear(j)) lay(j, ''); swap(i, j); }
    lay(i, name);
  });
};

// Warriors' abilities change stance by themselves, so the stances (`gone` in the spec) leave kept bars, once. Then each ability of `moved` goes to its new button, if it still is on its old one and the new one is free by then: whatever the player has put elsewhere stays.
// Keys that changed after a spec was out (`paged` in the spec: { page, or '' for the bars themselves: [[ability, its old key, its new key]] }) change on kept bars too, once. All that still are on their old key are lifted first, then each goes to its new key, or back if the player has something there.
const paged = (book, pages, s) => {
  for (const [p, l] of Object.entries(s.paged)) {
    const at = (k) => book.findIndex((q) => q[1] === k), to = pages[p], get = (i) => (to ? to[i] : book[i][0]), set = (i, n) => { if (to) to[i] = n; else book[i][0] = n; };
    const up = l.map(([n, a, b]) => [n, at(a), at(b)]).filter(([n, i, j]) => i >= 0 && j >= 0 && get(i) === n); if (p && !to) continue;
    for (const [, i] of up) set(i, ''); const back = up.filter(([n, , j]) => { if (get(j)) return true; set(j, n); return false; });
    for (const [n, i] of back) { const k = !get(i) ? i : book.findIndex((q, x) => q[1] && !get(x) && !q[0]); if (k >= 0) set(k, n); }
  }
};
const stances = (book, s) => {
  const first = full(s), place = (k) => first.findIndex((q) => q[1] === k); for (const q of book) if (s.gone.includes(q[0])) q[0] = '';
  for (const [name, from, to] of s.moved) { const a = from ? place(from) : book.findIndex((q, i) => over(i) && q[0] === name), b = to ? place(to) : book.findIndex((q, i) => over(i) && !q[0]); if (a < 0 || b < 0 || book[a][0] !== name || book[b][0] || to && !book[b][1]) continue; book[b][0] = name; book[a][0] = ''; }
};

// { KEEP, PAGES: where it is kept, book: [[ability, key]], pages: a druid's other abilities on the same buttons }
const full = (s) => { const l = s.bars.map(([n, k]) => [G.trinkets.dress(s, [n])[0], k]); while (l.length < OLDS) l.push(['', '']); return withX(l); };
// Strafing with A and D or with Q and E: one choice for all specs. What is on the keys it takes, with the modifier too, goes to the ones it leaves. A spec's bars get it once (`.strafe` says which they had last), so moving keys set by hand later stay.
const STRAFE = 'wdw.game-strafe', PAIR = { ad: ['KeyA', 'KeyD'], qe: ['KeyQ', 'KeyE'] };
const strafe = (book, moves, to) => ['left', 'right'].forEach((w, n) => {
  const want = PAIR[to][n], old = moves[w][0] || ''; if (moves[w].includes(want)) return; const other = (c) => (c === want ? old : c === old && old ? want : c);
  for (const k in moves) moves[k] = moves[k].map(other).filter(Boolean); if (!moves[w].includes(want)) moves[w].unshift(want); for (const q of book) { const [, front, c] = q[1].match(/^((?:[cs]-)*)(.*)$/), now = other(c); q[1] = now && front + now; }
});
G.strafe = { of: (m) => Object.keys(PAIR).find((k) => m.left.includes(PAIR[k][0]) && m.right.includes(PAIR[k][1])) || '', set(s, book, moves, to) { strafe(book, moves, to); try { localStorage.setItem(STRAFE, to); localStorage.setItem(namesOf(s)[8], to); } catch (_) { } } };
G.layout = (s, fresh) => {
  const L = { ...barsOf(s, fresh), moves: movesOf(s, fresh) }; try { const to = localStorage.getItem(STRAFE), mark = namesOf(s)[8]; if (PAIR[to] && (fresh || localStorage.getItem(mark) !== to)) { strafe(L.book, L.moves, to); if (!fresh) { localStorage.setItem(L.KEEP, JSON.stringify(L.book)); G.keepMoves(s, L.moves); localStorage.setItem(mark, to); } } } catch (_) { }
  return L;
};
const barsOf = (s, fresh) => {
  const sub = s.id === 'subtlety', KEEP = sub ? 'wdw.game-keys' : 'wdw.game-keys.' + s.id, PAGES = KEEP + '.pages', BARS = full(s), book = fresh ? BARS.map((q) => q.slice()) : load(KEEP, sub, BARS), pages = structuredClone(s.pages || {}), grown = (l) => { while (l.length < book.length) l.push(null); return l; }; for (const k in pages) grown(pages[k]);
  if (!fresh) try { const l = s.pages && JSON.parse(localStorage.getItem(PAGES)); if (l) for (const k in pages) if (Array.isArray(l[k]) && (l[k].length === book.length || l[k].length === OLDS)) pages[k] = grown(l[k]); } catch (_) { }
  // Crystal Charges are gone from the game: on bars kept from then the sapper charge takes their button.
  const OLD = 'Crystal Charge', NEW = 'Goblin Sapper Charge'; for (const q of book) if (q[0] === OLD) q[0] = NEW; for (const l of Object.values(pages)) l.forEach((n, i) => { if (n === OLD) l[i] = NEW; });
  let put = null; try { put = localStorage.getItem(KEEP + '.bombs'); } catch (_) { } if (!fresh && !put) bombs(book, pages, BARS);
  // What is on by itself (`no: ' '`), does nothing for this spec (`idle`) or isn't in the game any more has no button, nor on bars kept from when it had one. Its key stays there for something else.
  G.trinkets.change(s, book, pages); const all = G.can(s), own = (n) => !!n && (all[n] ? all[n].no === ' ' : !BEFORE[n]); for (const q of book) if (own(q[0])) q[0] = ''; for (const l of Object.values(pages)) l.forEach((n, i) => { if (own(n)) l[i] = ''; });
  const S = G.spare; /* not there in scripts without a screen */ if (S && fresh) S.clear(KEEP); if (!S || !S.gone(KEEP).includes('Rewind')) withBack(book, pages); /* unless it was taken off by hand */ G.topKeys(book);
  // On bars kept from before that only once, so that whatever is changed later stays.
  let kept = null, done = null; try { kept = localStorage.getItem(KEEP); done = localStorage.getItem(KEEP + '.f4'); } catch (_) { }
  if (fresh || !kept || !done || !put) { if (fresh || !kept || !done) toF4(book, pages); G.topKeys(book); if (!fresh) try { localStorage.setItem(KEEP + '.f4', '1'); localStorage.setItem(KEEP + '.bombs', '1'); if (kept) { localStorage.setItem(KEEP, JSON.stringify(book)); if (s.pages) localStorage.setItem(PAGES, JSON.stringify(pages)); } } catch (_) { } }
  let more = null; try { more = localStorage.getItem(KEEP + '.extras'); } catch (_) { }
  if (fresh || !kept || !more) { extras(book, pages); if (!fresh) try { localStorage.setItem(KEEP + '.extras', '1'); if (kept) { localStorage.setItem(KEEP, JSON.stringify(book)); if (s.pages) localStorage.setItem(PAGES, JSON.stringify(pages)); } } catch (_) { } }
  let big = null; try { big = localStorage.getItem(KEEP + '.big'); } catch (_) { }
  if (s.big && !fresh && kept && !big) { reserve(book, pages, s); G.topKeys(book); try { localStorage.setItem(KEEP, JSON.stringify(book)); if (s.pages) localStorage.setItem(PAGES, JSON.stringify(pages)); } catch (_) { } }
  let wheel = null; try { wheel = localStorage.getItem(KEEP + '.wheel'); } catch (_) { }
  if (!fresh && kept && !wheel) { WHEEL[0].forEach((k, n) => { const q = !book.some((q) => q[1] === k) && (book.find((q) => q[0] === WHEEL[1][n]) || book.find((q, i) => !q[0] && Object.values(pages).every((p) => !p[i]))); if (q) q[1] = k; }); reserve(book, pages, s, ...WHEEL); G.topKeys(book); try { localStorage.setItem(KEEP, JSON.stringify(book)); if (s.pages) localStorage.setItem(PAGES, JSON.stringify(pages)); } catch (_) { } }
  if (!fresh && !wheel) try { localStorage.setItem(KEEP + '.wheel', '1'); } catch (_) { }
  if (!fresh && !big) try { localStorage.setItem(KEEP + '.big', '1'); } catch (_) { }
  let jar = null; try { jar = localStorage.getItem(KEEP + '.juju'); } catch (_) { }
  if (fresh || !kept || !jar) { juju(book, pages, s); G.topKeys(book); if (!fresh) try { localStorage.setItem(KEEP + '.juju', '1'); if (kept) { localStorage.setItem(KEEP, JSON.stringify(book)); if (s.pages) localStorage.setItem(PAGES, JSON.stringify(pages)); } } catch (_) { } }
  let stood = null; try { stood = localStorage.getItem(KEEP + '.stances'); } catch (_) { }
  if (s.gone && !fresh && !stood) try { if (kept) { stances(book, s); localStorage.setItem(KEEP, JSON.stringify(book)); } localStorage.setItem(KEEP + '.stances', '1'); } catch (_) { }
  if (s.paged && !fresh) try { if (!localStorage.getItem(KEEP + '.paged')) { if (kept) { paged(book, pages, s); localStorage.setItem(KEEP, JSON.stringify(book)); localStorage.setItem(PAGES, JSON.stringify(pages)); } localStorage.setItem(KEEP + '.paged', '1'); } } catch (_) { }
  return { KEEP, PAGES, book, pages };
};
G.keyName = shown;
// What one moves with: { what: [keys] }, each spec's own, as its bars are. Turning with the keys is strafing while the right mouse button is held (boot.js).
G.MOVES = { fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA'], right: ['KeyD'], turnl: ['ArrowLeft'], turnr: ['ArrowRight'], jump: ['Space'] };
G.MOVED = { fwd: 'Forward', back: 'Back', left: 'Strafe left', right: 'Strafe right', turnl: 'Turn left', turnr: 'Turn right', jump: 'Jump' };
const movesOf = (s, fresh) => { let m = null; if (!fresh) try { m = JSON.parse(localStorage.getItem(namesOf(s)[3])); } catch (_) { } return Object.fromEntries(Object.entries(G.MOVES).map(([k, l]) => [k, (m && Array.isArray(m[k]) ? m[k] : l).slice()])); };
G.keepMoves = (s, m) => { try { localStorage.setItem(namesOf(s)[3], JSON.stringify(m)); } catch (_) { } };
// Which way a key moves one, or ''.
G.moveOf = (moves, code) => Object.keys(moves).find((k) => moves[k].includes(code)) || '';
// Keys no button can have: those one moves with, unless Shift or Ctrl is held too, and those the browser keeps (it never lets go of Ctrl+N, Ctrl+T and Ctrl+W).
const TAKEN = /^(Tab|Escape|F5|F11|F12|Shift.*|Control.*|Alt.*|Meta.*)$/, KEPT = { shift: /^c-(s-)?Key[NTW]$/, ctrl: /^(c-)?s-Key[NTW]$/, alt: /^c-(s-)?Key[NTW]$|^(c-)?s-(F4|Space|Enter)$/ }; /* Alt+F4 and Alt+Space are Windows' own, Alt+Enter is full screen */
G.noKey = (code, k, moves) => TAKEN.test(code) || KEPT[mod].test(k) || k === code && !!moves && !!G.moveOf(moves, code);
// Other bars for a spec, all at once (import.js). The ones before are kept until the next time, for `swapBack`.
const WASBARS = '.was', namesOf = (s) => { const L = s.id === 'subtlety' ? 'wdw.game-keys' : 'wdw.game-keys.' + s.id; return [L, L + '.pages', L + '.f4', L + '.moves', L + '.bombs', L + '.extras', L + '.big', L + '.wheel', L + '.strafe', L + '.juju', L + '.stances', L + '.paged']; };
G.swapBars = (s, book, pages, moves) => {
  extras(book, pages || {}, s.id); const all = namesOf(s), K = all[0], now = all.map((k) => localStorage.getItem(k)); let was = null; try { was = JSON.parse(localStorage.getItem(K + WASBARS)); } catch (_) { }
  const next = [JSON.stringify(book), s.pages ? JSON.stringify(pages) : null, '1', moves ? JSON.stringify(moves) : now[3], '1', '1', '1', '1', localStorage.getItem(STRAFE) || '1', now[9], '1', '1']; // imported twice in a row without a change between: the bars to go back to stay the player's own
  localStorage.setItem(K + WASBARS, JSON.stringify({ old: was && was.put === now[0] + now[1] ? was.old : now, put: next[0] + next[1] })); all.forEach((k, i) => (next[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, next[i])));
};
G.hasOldBars = (s) => { try { return !!localStorage.getItem(namesOf(s)[0] + WASBARS); } catch (_) { return false; } };
G.swapBack = (s) => { const l = namesOf(s), { old } = JSON.parse(localStorage.getItem(l[0] + WASBARS)); l.forEach((k, i) => (old[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, old[i]))); localStorage.removeItem(l[0] + WASBARS); };
// ---- where the buttons stand, in the fight and on the Keybindings screen (keys.js) ----
// The 36 under the potions go by their keys, not by the list. What Shift does with a key is right above it; with the mouse's buttons it is beside it, away from the mouse. Of each key: the left and the lower edge of its pair, how big, and which way the Shift one lies.
const HOMES = {}, lay = (l, x, y, step, big, small, way = 'up') => l.split(' ').forEach((k, i) => { HOMES[k] = { x: x + i * step, y, big, small, way }; }); lay('KeyQ KeyE KeyR KeyF', -245, 2, 54, 50, 44); lay('Digit1 Digit2 Digit3 Digit4 Digit5', -21, 2, 54, 50, 44); lay('KeyZ KeyX KeyC KeyV KeyB', -469, 2, 41, 38, 34); ['M5', 'M4'].forEach((k, i) => lay(k, 262, 72.5 - i * 47, 0, 44, 35, 'left')); ['WU', 'M3', 'WD'].forEach((k, i) => lay(k, 416, 96 - i * 47, 0, 44, 35, 'right'));
const CELLS = Object.keys(HOMES).flatMap((k) => [k, 's-' + k]);
// A button whose key has no place of its own (or that has none) stands where its first key did, or else in a place that is free, above if it goes with Shift.
G.cells = (s, book, moves) => {
  const first = full(s), swapped = G.strafe.of(moves) === 'qe', at = book.map((_, i) => i).filter((i) => !over(i)), cells = [], free = new Set(CELLS), same = (a, b) => a.startsWith('s-') === b.startsWith('s-');
  const mine = (i) => (swapped ? book[i][1].replace(/Key[AD]$/, (k) => (k === 'KeyA' ? 'KeyQ' : 'KeyE')) : book[i][1]); // strafing with Q and E, A and D stand where those did
  const take = (i, k) => { if (!cells[i] && free.delete(k)) cells[i] = k; }; for (const i of at) take(i, mine(i)); for (const i of at) take(i, first[i][1]); for (const i of at) if (!cells[i]) take(i, [...free].find((c) => same(c, mine(i))) || [...free][0]);
  return cells;
};
// Button i: left edge from the middle, lower edge, size, and whether the modifier (held or not) means its neighbor now.
G.spot = (cells, i, held) => { if (over(i)) return { x: -198 + (i - 36) * 50, y: 104, k: 46, rest: false }; const up = cells[i].startsWith('s-'), { x, y, big, small, way } = HOMES[cells[i].replace('s-', '')], k = up === held ? big : small, mid = (big - k) / 2, out = (held ? small : big) + 3, inner = way === 'left' ? small + big + 3 - k : 0; return { k, rest: up !== held, ...(way === 'up' ? { x: x + mid, y: y + (up ? out : 0) } : { x: x + (way === 'left' ? inner - (up ? out : 0) : up ? out : 0), y: y + mid }) }; };
// Where the drawing of the mouse is: left and lower edge, width. And how far all of it reaches: left and right of the middle, and up.
G.DRAWN = [348, 2, 64]; G.SPAN = [471, 500, 152];
G.MOUSE = '<svg viewBox="0 0 64 140"><defs><linearGradient id="wheel"><stop offset="0" stop-color="#15121c"/><stop offset=".5" stop-color="#5d5670"/><stop offset="1" stop-color="#15121c"/></linearGradient></defs><path class="beam" d="M25 44L43 10V130L25 61z"/><rect class="body" x="2" y="30" width="38" height="80" rx="19"/><path d="M2.5 68H39.5M21 30.5V68"/><rect class="on" x="17" y="42" width="8" height="19" rx="4"/><path class="on" d="M2 51q-3 7 0 14h3v-14zM2 72q-3 7 0 14h3v-14z"/><rect x="42" y="2" width="20" height="136" rx="10" fill="url(#wheel)"/><path class="tread" d="M44 26H60M44 36H60M44 46H60M44 56H60M44 84H60M44 94H60M44 104H60M44 114H60"/><path class="tip" d="M46 19l6-10 6 10zM46 121l6 10 6-10z"/><circle class="tip" cx="52" cy="70" r="5"/></svg>';
// A new key, for the movement `way` or else for button i: whatever had it before loses it. A movement's key takes the place of its first one. False if nothing can have that key.
G.rebind = (s, book, moves, way, i, code, k) => {
  if (way) { if (G.noKey(code, code) || /^W[UD]$/.test(code)) return false; for (const m in moves) moves[m] = moves[m].filter((c) => c !== code); moves[way][0] = code; for (const q of book) if (q[1] === code) q[1] = ''; G.keepMoves(s, moves); return true; }
  if (i < 0 || G.noKey(code, k, moves)) return false; for (const q of book) if (q[1] === k) q[1] = ''; book[i][1] = k; return true;
};
G.keepBars = (s, L) => { try { localStorage.setItem(L.KEEP, JSON.stringify(L.book)); if (s.pages) localStorage.setItem(L.PAGES, JSON.stringify(L.pages)); } catch (_) { } };
})(globalThis.GAME = globalThis.GAME || {});
