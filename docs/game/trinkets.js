// The two trinkets the player wears: chosen on the opening screen for each spec, kept in this browser. Only those two are in the fight (G.can in specs.js), on Shift+4 and Shift+5 unless they were moved.
// Without a choice they are the spec's own (`big` in its file). What each does is in G.KIT, with `worn: 1`. A passive one isn't here: what passive trinkets give is in the gear's number (wearer.js).
(function (G) {
'use strict';
// Who can use which: those that do something for them in this game.
const ARMS = ["Blackhand's Breadth", 'Cannonball Runner', 'Analyzing Weaknesses'], SPELLS = ['Talisman of Ascendance', 'Eye of the Beast', 'Analyzing Weaknesses', 'Burst of Knowledge', 'Second Wind', 'Sanctified Orb', 'Cannonball Runner'], MENDS = ['Talisman of Ascendance', 'Serenity Field', 'Burst of Knowledge', 'Second Wind', 'Sanctified Orb'];
const casts = (s) => s.big.includes('Major Spellblasting Potion'), list = (s) => (s.role === 'healer' ? MENDS : casts(s) ? SPELLS : s.role === 'tank' ? [...ARMS, 'Damage Sigmoid'] : ARMS);
// In few words, for the picker and for the guide of a spec that says nothing about it
const SAYS = {
  "Blackhand's Breadth": ['5% more crits for 20 seconds, every 5 minutes', 'Ready, with your other big cooldowns.'], 'Cannonball Runner': ['a cannon for 10 seconds, every 5 minutes', 'Ready and facing the enemy. The cannon stays where you put it.'],
  'Analyzing Weaknesses': ['5% more crits until the first one, every 6 minutes', 'Ready. It ends with your first critical hit that isn\'t damage over time.'], 'Damage Sigmoid': ['takes 450 damage for you, every 5 minutes', 'Just before a big hit.'],
  'Talisman of Ascendance': ['each of 5 spells makes the next stronger, every minute', 'Every minute. It grows with each of your next five spells, so don\'t stop casting.'], 'Eye of the Beast': ['7% more spells hit for 20 seconds, every 5½ minutes', 'Ready.'],
  'Burst of Knowledge': ['spells cost 150 less mana for 10 seconds, every 6 minutes', 'When you are about to cast a lot at once.'], 'Second Wind': ['630 mana over 10 seconds, every 15 minutes, twice that in Hyjal', '630 mana missing, 1,260 in Hyjal.'],
  'Sanctified Orb': ['about 340 mana at once, every 5 minutes', '350 mana missing.'], 'Serenity Field': ['72 more spirit for 15 seconds, every 6 minutes', 'When you can stop casting for a moment: your mana comes back faster.'],
};
const KEEP = 'wdw.game-trinkets', all = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (_) { return {}; } };
const of = (s) => { const own = s.big.slice(1), q = all()[s.id], can = list(s); return Array.isArray(q) && q.length === 2 && q[0] !== q[1] && q.every((n) => can.includes(n)) ? q : own; };
// The same list of names with the spec's own two replaced by the chosen ones
const dress = (s, names) => { const own = s.big.slice(1), now = of(s); return names.map((n) => now[own.indexOf(n)] || n); };
// Bars kept from another choice: a worn one that is nowhere takes the button of one that isn't worn any more.
const change = (s, book, pages) => {
  const now = of(s), other = (n) => !!n && !!(G.KIT[n] || {}).worn && !now.includes(n), every = Object.values(pages), has = (n) => book.some((q) => q[0] === n) || every.some((p) => p.includes(n)), swap = (a, b) => { for (const q of book) if (q[0] === a) q[0] = b; for (const p of every) p.forEach((n, i) => { if (n === a) p[i] = b; }); };
  for (const n of now) if (!has(n)) { const old = (book.find((q) => other(q[0])) || [every.flat().find(other)])[0]; if (old) swap(old, n); }
};
// Put one on in place n (0 or 1). If it is in the other place, the two change places, on the bars too.
const wear = (s, n, name) => {
  const now = of(s).slice(), was = now[n]; if (was === name) return; const L = G.layout(s), kept = localStorage.getItem(L.KEEP), swap = now[1 - n] === name; if (swap) now[1 - n] = was; now[n] = name;
  try { const q = all(); q[s.id] = now; localStorage.setItem(KEEP, JSON.stringify(q)); } catch (_) { return; }
  if (G.spec === s) G.use(s.id); // what they can do and what is watched goes by what they wear
  if (!kept) return; const to = (q) => (q === was ? name : swap && q === name ? was : q); for (const q of L.book) q[0] = to(q[0]); for (const p of Object.values(L.pages)) p.forEach((q, i) => { p[i] = to(q); }); try { localStorage.setItem(L.KEEP, JSON.stringify(L.book)); if (s.pages) localStorage.setItem(L.PAGES, JSON.stringify(L.pages)); } catch (_) { }
};

const CSS = `#trinkets:empty{display:none}#trinkets .both{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:6px 12px}#trinkets h3{grid-row:span 2;margin:0!important}#trinkets [role=radiogroup]{display:flex;align-items:center;gap:5px}#trinkets kbd{min-width:30px;padding:2px 4px;margin-right:3px;text-align:center;font:600 13px/1.3 system-ui;color:#fff;background:#16223a;border:1px solid #4a5b7a;border-radius:4px}
#trinkets label{display:block}#trinkets img{width:34px;aspect-ratio:1;border:1px solid #000;border-radius:5px;outline:1px solid #4b4558;filter:saturate(.6) brightness(.65)}#trinkets label:hover img{filter:none;outline-color:#fff}#trinkets :checked+img{filter:none;outline:2px solid var(--gold);box-shadow:0 0 12px #ffd10066}#trinkets p{margin:0;font-size:14px;line-height:1.2;color:#d9cfee}#trinkets p b{display:block;color:#fff}#trinkets .later{margin-top:5px}
@media (min-width:901px) and (max-height:800px){#trinkets img{width:28px}#trinkets p{font-size:13px}}@media (max-width:900px){#trinkets .both{grid-template-columns:minmax(0,1fr)}#trinkets h3{grid-row:auto}}`;
const el = (tag, into, text) => { const e = document.createElement(tag); if (text) e.textContent = text; if (into) into.append(e); return e; };
// Fills `box` with the choice for this spec. Does nothing else to the page; a radio in it that changes is no matter of the form's.
const show = (box, s) => {
  if (!box) return; if (!document.getElementById('trinkets-css')) el('style', document.head, CSS).id = 'trinkets-css'; box.textContent = '';
  const row = el('div', box), now = of(s), L = G.layout(s), pages = Object.values(L.pages); row.className = 'both'; el('h3', row, 'Trinkets');
  now.forEach((worn, n) => {
    const q = L.book.find((q, i) => q[0] === worn || pages.some((p) => p[i] === worn)), key = q && q[1] ? G.keyName(q[1]).replace(/^s-/, '⇧') : '', set = el('div', row); set.setAttribute('role', 'radiogroup'); set.setAttribute('aria-label', `Trinket ${n + 1}`); if (key) el('kbd', set, key);
    for (const name of list(s)) { const l = el('label', set), r = Object.assign(el('input', l), { type: 'radio', name: 'trinket' + n, value: name, checked: name === worn }), a = G.KIT[name]; r.setAttribute('aria-label', `${name}: ${SAYS[name][0]}`); l.title = `${name}: ${SAYS[name][0]}`; Object.assign(el('img', l), { src: a.art ? `../art/spells/${a.art}.webp` : `../art/icons/${a.icon}.webp`, alt: '', draggable: false }); r.addEventListener('change', (e) => { e.stopPropagation(); wear(s, n, name); show(box, s); box.querySelector(`[name=trinket${n}]:checked`).focus(); }); }
    const p = el('p', row); el('b', p, worn); p.append(SAYS[worn][0]);
  });
  if (G.inside) el('p', box, 'Trinkets change with the next fight.').className = 'later';
};
G.trinkets = { of, dress, change, wear, show, says: (n) => SAYS[n][1], list };
})(globalThis.GAME = globalThis.GAME || {});
