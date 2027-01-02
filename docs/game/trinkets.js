// The two trinkets the player wears: chosen on the opening screen for each spec, kept in this browser. Only those two are in the fight (G.can in specs.js), on Shift+4 and Shift+5 unless they were moved.
// Without a choice they are the spec's own (`big` in its file). What each does is in G.KIT, with `worn: 1`; what goes by itself is in `fight` below.
(function (G) {
'use strict';
// Who can use which: those that do something for them in this game. Twelve at most, two rows in the menu.
const MELEE = ["Blackhand's Breadth", 'Cannonball Runner', 'Damage Sigmoid', 'Heart of Wyrmthalak', 'Hand of Justice', 'Darkmoon Card: Maelstrom', 'Highborne Research Tablet', 'Analyzing Weaknesses', 'Chained Essence of Eranikus', 'Behemoth Bones', 'Cleansed Vilebranch Medallion', "Royal Seal of Eldre'Thalas"];
const TANK = ["Blackhand's Breadth", 'Cannonball Runner', 'Damage Sigmoid', 'Behemoth Bones', 'Heart of Wyrmthalak', 'Hand of Justice', 'Darkmoon Card: Maelstrom', 'Analyzing Weaknesses', 'Chained Essence of Eranikus', 'Molten Heart of the Mountain', 'Cleansed Vilebranch Medallion'];
const BOW = [...MELEE.filter((n) => !/Justice|Maelstrom|Tablet|Sigmoid/.test(n)), 'Molten Heart of the Mountain']; // those go off, or help, in melee only
const SPELLS = ['Talisman of Ascendance', 'Eye of the Beast', 'Analyzing Weaknesses', 'Draconic Infused Emblem', 'Prism of Duality', 'Briarwood Reed', 'Cleansed Vilebranch Icon', "Royal Seal of Eldre'Thalas", 'Burst of Knowledge', 'Mindtap', 'Sanctified Orb', 'Cannonball Runner'];
const MENDS = ['Talisman of Ascendance', 'Serenity Field', 'Darkmoon Card: Blue Dragon', 'Burst of Knowledge', 'Mindtap', 'Second Wind', 'Sanctified Orb', 'Briarwood Reed', 'Cleansed Vilebranch Icon', "Royal Seal of Eldre'Thalas"];
// Each class has a seal of its own. Those of warriors, paladins and shamans do nothing for the specs there are.
const SEALS = { Rogue: { hit: 1 }, Hunter: { ap: 22, crit: .2 }, Mage: { sp: 21 }, Warlock: { sp: 18 }, Priest: { sp: 7, heal: 22 }, Druid: { sp: 7, heal: 22 } };
const casts = (s) => s.big.includes('Major Spellblasting Potion'), list = (s) => (s.role === 'healer' ? MENDS : casts(s) ? SPELLS : s.role === 'tank' ? TANK : s.cls === 'Hunter' ? BOW : MELEE).filter((n) => !G.KIT[n].seal || SEALS[s.cls] && (s.cls !== 'Druid' || s.role !== 'melee'));
const called = (n) => G.KIT[n].item || n, SEAL = { Rogue: '1% to hit.', Hunter: '10 agility.', Mage: '21 arcane spell damage.', Warlock: '18 spell damage.', Priest: '7 spell damage and 22 healing.', Druid: '7 spell damage and 22 healing.' };
// For the picker, and for the guide of a spec that says nothing about it: when to press it
const SAYS = {
  "Blackhand's Breadth": ['5% more crits for 20 seconds, every 5 minutes.', 'Ready, with your other big cooldowns.'], 'Cannonball Runner': ['A cannon that fires at the enemies in front of it for 10 seconds, every 5 minutes.', 'Ready and facing the enemy. The cannon stays where you put it.'],
  'Analyzing Weaknesses': ['5% more crits for 20 seconds or until the first one, every 6 minutes.', 'Ready. It ends with your first critical hit that isn\'t damage over time.'], 'Damage Sigmoid': ['Absorbs 450, every 5 minutes. Foes dodge and parry 1.1% less.', 'Just before a big hit.'],
  'Talisman of Ascendance': ['Your next 5 spells get stronger one by one, every minute.', 'Every minute. It grows with each of your next five spells, so don\'t stop casting.'], 'Eye of the Beast': ['7% more spells hit for 20 seconds, every 5 minutes.', 'Ready.'],
  'Burst of Knowledge': ['Spells cost 150 less mana for 10 seconds, every 6 minutes.', 'When you are about to cast a lot at once.'], 'Second Wind': ['630 mana over 10 seconds, twice that in Hyjal, every 15 minutes.', '630 mana missing, 1,260 in Hyjal.'], 'Mindtap': ['1,250 mana over 10 seconds, every 7 minutes.', '1,250 mana missing.'],
  'Sanctified Orb': ['About 340 mana at once, every 5 minutes, and 15 spell damage and healing.', '350 mana missing.'], 'Serenity Field': ['72 more spirit for 15 seconds, every 6 minutes.', 'When you can stop casting for a moment: your mana comes back faster.'],
  'Molten Heart of the Mountain': ['55 attack power for 15 seconds, every 5 minutes.', 'Ready.'], 'Chained Essence of Eranikus': ['Poison cloud for 20 seconds, 70 damage a second. 10 minutes.', 'Ready, standing at the enemy. The cloud stays there.'], 'Behemoth Bones': ['34 attack power, and heals you for about 500, every 5 minutes.', '500 health missing.'],
};
const SHORT = { 'Darkmoon Card: Maelstrom': 'Hits sometimes deal 200 to 300 Nature damage.', 'Darkmoon Card: Blue Dragon': '3% of spells give 150 spirit for 15 seconds.', 'Draconic Infused Emblem': '8% of spells give 35 spell damage for 10 seconds.' }; // what is too long for the picker
const about = (s, n) => (SHORT[n] ? SHORT[n] : SAYS[n] ? SAYS[n][0] : G.KIT[n].seal ? SEAL[s.cls] : G.KIT[n].about);

// ---- what goes by itself ----
// The damage that comes of one: { its name in the meter: the trinket }, for the picture
const COMES = { 'Flame Lash': 'Heart of Wyrmthalak', 'Lightning Strike': 'Darkmoon Card: Maelstrom', 'Ancient Power': 'Highborne Research Tablet', 'Prism of Duality': 'Prism of Duality', 'Cloud of Chained Essence': 'Chained Essence of Eranikus', 'Damage Sigmoid': 'Damage Sigmoid', 'Cannon Fire': 'Cannonball Runner' };
const face = (n) => { const a = G.KIT[COMES[n] || n]; return a && a.worn ? `../art/icons/${a.icon}.webp` : ''; };
// How often: for each hit with a weapon (seven raiders with the Heart in the logs: 2 to 10 of 100, 8 for those who hit one enemy at a time; the Tablet 10; the card by its rate against theirs), or for each harmful spell (8 of 100 in the logs for both).
const ODDS = { heart: .08, card: .04, tablet: .1, justice: .01, prism: .08, emblem: .08, dragon: .03 }, SPELL = /Shock|Nova|Lightning|Judgement|Consecration|Exorcism|Wrath|Shield$|Dynamite|Sapper/, CLOUD = 8 /* yards, a guess */;
// Round a spec's rules (bombs.js): s.deal hits. What is on is settled when the fight is made.
const fight = (g, s, rules) => {
  const S = G.spec, on = of(S), has = (n) => on.includes(n), luck = () => Math.random(), zap = (u, lo, hi, name) => { const big = luck() < .05 + G.sure(g.P); s.deal(u, (lo + luck() * (hi - lo)) * (big ? 1.5 : 1), name, { big, extra: true }); };
  const own = (n) => G.KIT[n].seal ? SEALS[S.cls] : G.KIT[n].gives || {}, all = (l, k) => l.reduce((t, n) => t + (own(n)[k] || 0), 0), usual = S.big.slice(1), more = (k) => all(on, k) - all(usual, k), P = S.role === 'healer' ? 'heal' : casts(S) ? 'sp' : 'ap';
  const known = {}, sum = (ap, c) => known[ap + '/' + c] ??= G.gear.more(S, { p: more(P) + ap, c: more('crit') + c, hit: more('hit') + more('exp') * (S.role === 'tank' ? 2 : 1) /* who stands in front is parried as well */ }); g.worth = () => { const B = g.P.buffs; return sum((B['Molten Heart of the Mountain'] ? 55 : 0) + (B['Juju Might'] ? 40 : 0), B['Juju Guile'] ? .5 : 0); };
  g.trinkets = { cloud() { const p = g.P; g.act(); p.cloud = { x: p.x, z: p.z, r: CLOUD, from: g.t, to: g.t + 20.1, next: g.t + 2 }; } };
  g.hears.push((kind, o) => {
    if (kind === 'press' && o.kind === 'mana' && !g.over) { if (o.cost > 0 && has('Darkmoon Card: Blue Dragon') && luck() < ODDS.dragon) g.buff('Darkmoon Card: Blue Dragon', 15); if (o.u < 0 || !casts(S)) return; if (has('Draconic Infused Emblem') && luck() < ODDS.emblem) g.buff('Draconic Infused Emblem', 10); if (has('Prism of Duality') && luck() < ODDS.prism) g.P.prism = { u: o.u, t: g.t + .4 }; return; }
    if (kind !== 'hit' || o.tick || o.extra || casts(S) || SPELL.test(o.name) || COMES[o.name] || g.over) return; const p = g.P;
    if (has('Heart of Wyrmthalak') && luck() < ODDS.heart) zap(o.u, 112, 168, 'Flame Lash'); if (has('Highborne Research Tablet') && luck() < ODDS.tablet) zap(o.u, 70, 80, 'Ancient Power'); if (has('Darkmoon Card: Maelstrom') && luck() < ODDS.card) zap(o.u, 200, 300, 'Lightning Strike');
    // An extra attack: the next swing comes at once, and the one after it when this one was due
    if (has('Hand of Justice') && !(p.just > g.t) && luck() < ODDS.justice) { const sw = rules.swings && rules.swings(), k = sw && sw.hands[0][0]; if (k && p[k] > g.t) { p.justice = { k, due: p[k] }; p[k] = g.t; p.just = g.t + 2; } }
  });
  return {
    reset(p) { p.cloud = p.justice = p.prism = null; p.just = -99; },
    tick(t) {
      const p = g.P, j = p.justice, q = p.cloud, m = p.prism; if (j && p[j.k] > t) { p[j.k] = Math.min(p[j.k], Math.max(t, j.due)); p.justice = null; } if (m && t >= m.t) { p.prism = null; if (!g.over && g.up(g.F.units[m.u])) zap(m.u, 123, 185, 'Prism of Duality'); }
      if (q && t >= q.next) { q.next += 2; if (q.next > q.to + 2) p.cloud = null; if (!g.over) for (const u of g.foes()) { const a = g.state(u, t); if (!g.high(u.i) && Math.hypot(a.x - q.x, a.z - q.z) < q.r + u.reach * .85) { if (!g.fighting()) g.begin(); s.deal(u.i, 140, 'Cloud of Chained Essence', { tick: true, extra: true }); } } }
    },
  };
};
const might = (g) => (g.worth ? g.worth() : 1);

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

const CSS = `#trinkets:empty{display:none}#trinkets .kit{display:flex;align-items:center;gap:8px 12px}#trinkets h3{margin:0!important}#trinkets button{position:relative;min-height:0;padding:0;border:0;border-radius:6px;background:none;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}#trinkets img{display:block;width:100%;aspect-ratio:1;border:1px solid #000;border-radius:5px;pointer-events:none}
#trinkets .slots{display:flex;gap:8px}#trinkets .slots button{width:50px;outline:2px solid #c9a65a;outline-offset:-1px;box-shadow:0 0 10px #ffd10040}#trinkets kbd{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);padding:0 5px;font:600 12px/16px system-ui;color:#fff;background:#16223a;border:1px solid #c9a65a;border-radius:4px;pointer-events:none;white-space:nowrap}
#trinkets .all{display:grid;grid-template-columns:repeat(6,auto);gap:5px;padding:0 12px;border:solid #4b4558;border-width:0 1px}#trinkets .all button{width:35px;outline:1px solid #4b4558}#trinkets .all button:hover{outline:2px solid #fff}#trinkets .all .on{opacity:.35}#trinkets button:focus-visible{outline:2px solid #fff}#trinkets .held{outline:2px solid var(--gold)!important;opacity:1!important}#trinkets.carry .slots button{animation:slot .7s infinite alternate}#trinkets .slots .over{outline:3px solid #fff!important;transform:scale(1.1)}
@keyframes slot{to{box-shadow:0 0 18px 4px #ffd100b0}}#trinkets p{flex:1;min-width:0;height:76px;margin:0;font-size:13px;line-height:15px;color:#d9cfee}#trinkets p b{display:block;color:#fff}#trinket-ghost{position:fixed;z-index:99;width:50px;margin:-25px 0 0 -25px;pointer-events:none;border:1px solid #000;border-radius:6px;outline:2px solid var(--gold);box-shadow:0 6px 18px #000}@media (prefers-reduced-motion:reduce){#trinkets.carry .slots button{animation:none;box-shadow:0 0 18px 4px #ffd100b0}}
@media (min-width:901px) and (max-height:800px){#trinkets .slots button{width:42px}#trinkets .all button{width:33px}}@media (max-width:900px){#trinkets .kit{flex-wrap:wrap}#trinkets .all{padding:6px 0 0;border:0;flex-basis:100%;justify-content:start}#trinkets .all button{width:44px}#trinkets p{flex-basis:100%;height:auto;min-height:60px}}`;
const el = (tag, into, text) => { const e = document.createElement(tag); if (text) e.textContent = text; if (into) into.append(e); return e; };
// Fills `box` with two slots and every trinket this spec can use. One is dragged into a slot, or clicked and then the slot. The form hears nothing of it.
const show = (box, s, focus) => {
  if (!box) return; if (!document.getElementById('trinkets-css')) el('style', document.head, CSS).id = 'trinkets-css'; box.textContent = ''; box.classList.remove('carry');
  const row = el('div', box), now = of(s), L = G.layout(s), pages = Object.values(L.pages), info = el('p'); let held = null, drag = null, moved = false; row.className = 'kit'; el('h3', row, 'Trinkets'); const slots = el('div', row), menu = el('div', row); slots.className = 'slots'; menu.className = 'all'; row.append(info); info.setAttribute('aria-live', 'polite');
  const tell = (n) => { info.textContent = ''; if (n) { el('b', info, called(n)); info.append(about(s, n)); } else info.append('Drag one into a slot, or click it and then the slot.'); };
  const hold = (b) => { if (held) held.classList.remove('held'); held = b; box.classList.toggle('carry', !!b); if (b) b.classList.add('held'); tell(b && b.dataset.name); }, put = (slot, name) => { wear(s, +slot.dataset.slot, name); show(box, s, +slot.dataset.slot); };
  const slotAt = (e) => { const q = document.elementFromPoint(e.clientX, e.clientY), b = q && q.closest('#trinkets .slots button'); return b && box.contains(b) ? b : null; };
  const tile = (into, name) => {
    const b = el('button', into); b.type = 'button'; b.dataset.name = name; Object.assign(el('img', b), { src: `../art/icons/${G.KIT[name].icon}.webp`, alt: '', draggable: false }); b.setAttribute('aria-label', `${called(name)}: ${about(s, name)}`);
    b.addEventListener('pointerenter', () => { if (!held && !drag) tell(name); }); b.addEventListener('pointerleave', () => { if (!held && !drag) tell(); }); b.addEventListener('focus', () => { if (!held) tell(name); });
    b.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { b, x: e.clientX, y: e.clientY, ghost: null }; moved = false; try { b.setPointerCapture(e.pointerId); } catch (_) { } });
    b.addEventListener('pointermove', (e) => { if (!drag || drag.b !== b) return; if (!drag.ghost) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; moved = true; hold(b); drag.ghost = Object.assign(el('img', document.body), { id: 'trinket-ghost', src: b.firstChild.src, alt: '' }); } drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; const at = slotAt(e); for (const q of slots.children) q.classList.toggle('over', q === at); });
    const drop = (e) => { const d = drag; drag = null; if (!d || !d.ghost) return; d.ghost.remove(); for (const q of slots.children) q.classList.remove('over'); const at = e.type === 'pointerup' && slotAt(e); hold(null); if (at) put(at, name); }; b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    b.addEventListener('click', () => { if (moved) { moved = false; return; } if (held === b) hold(null); else if (held && b.dataset.slot) put(b, held.dataset.name); else hold(b); }); return b;
  };
  now.forEach((name, n) => { const b = tile(slots, name), q = L.book.find((q, i) => q[0] === name || pages.some((p) => p[i] === name)); b.dataset.slot = n; b.setAttribute('aria-label', `Slot ${n + 1}, ${called(name)}`); if (q && q[1]) el('kbd', b, G.keyName(q[1]).replace(/^s-/, '⇧')); });
  for (const name of list(s)) { const b = tile(menu, name); b.classList.toggle('on', now.includes(name)); } tell(); if (focus !== undefined) { slots.children[focus].focus({ preventScroll: true }); tell(); }
};
const shows = (n) => n === 'Draconic Infused Emblem' || n === 'Darkmoon Card: Blue Dragon'; // works by itself, and one can see when
G.trinkets = { of, dress, change, wear, show, says: (n) => SAYS[n] && SAYS[n][1], list, fight, might, face, shows, called };
})(globalThis.GAME = globalThis.GAME || {});
