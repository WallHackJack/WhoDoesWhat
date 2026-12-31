// How a fight ends: Victory, Wiped or Reset over the raid, with who stood out and, as in Left 4 Dead, in memory of those who died.
// After the last fight of a raid the raid's own screen comes after that and stays, while the raid goes on dancing.
// main.js calls R.finale.draw(t, how) with every picture. The site gives R.pull.end (replay-tab.js): what only the report knows, so both show the same numbers. Without it the replay counts for itself.
(function (R) {
'use strict';
const { D, LEN, B, raid, units, down, bars } = R.fight, E = D.end || {}, $ = (id) => document.getElementById(id), stage = $('stage'), fmt = (n) => Math.round(n).toLocaleString('en-US');
const FROM = LEN + .9, clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const style = document.createElement('style'), box = document.createElement('section');
style.textContent = `#finale{position:absolute;inset:0;z-index:2;isolation:isolate;pointer-events:none;visibility:hidden;color:#eef3fa;text-shadow:0 1px 3px #000,0 0 6px #000;font:600 15px/1.35 system-ui,"Segoe UI",sans-serif;--tone:var(--gold)}
#finale.on{visibility:visible}.grey #finale{visibility:hidden}#finale::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 34% 62% at 50% 56%,#0000 55%,#050912b8);opacity:0;transition:opacity .8s}#finale.on::before{opacity:1}
#finale.wipe{--tone:#ff5147}#finale.reset{--tone:#9fc3ff}
#finale header{position:absolute;inset:var(--head) 0 auto;text-align:center}
#finale h2{margin:0;font:700 clamp(40px,min(7.4vw,14vh),104px)/1 Philosopher,Georgia,serif;letter-spacing:.02em;color:var(--tone);-webkit-text-stroke:3px #05080f;paint-order:stroke fill;text-shadow:0 4px 0 #05080f,0 0 30px #000}
#finale header p{margin:6px 0 0;font:700 clamp(16px,1.7vw,23px)/1.25 Philosopher,Georgia,serif}
#finale .side{position:absolute;top:var(--top);bottom:var(--low);width:min(300px,25vw);display:flex;flex-direction:column;justify-content:center;text-align:center}
#finale .dead{left:22px}#finale .facts{right:22px;gap:13px}
#finale h3,#finale dt{margin:0;font:600 14px/1.3 system-ui,"Segoe UI",sans-serif;color:#b9c5d8}#finale h3{margin-bottom:8px;font-size:17px}
#finale dd{margin:0;font:700 21px/1.2 Philosopher,Georgia,serif}#finale dd small{display:block;font:600 14px/1.35 system-ui,"Segoe UI",sans-serif;color:#eef3fa}
#finale ul{list-style:none;margin:0;padding:0;display:grid;gap:7px 12px}#finale li{font:700 22px/1.15 Philosopher,Georgia,serif}#finale li small{display:block;font:500 13px/1.3 system-ui,"Segoe UI",sans-serif;color:#b9c5d8}
#finale .many ul{grid-template-columns:1fr 1fr;gap:4px 10px}#finale .many li{font-size:18px}#finale .crowd ul{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 9px}#finale .many small,#finale .crowd small{display:none}#finale [hidden]{display:none}#finale .crowd li{font-size:14px}
#finale .coin{display:inline-block;width:.86em;height:.86em;margin:0 .3em 0 .14em;vertical-align:-.08em}
#finale .g{color:#ffd100}#finale .s{color:#d5dbe3}#finale .c{color:#e59a62}
#finale button{position:absolute;left:50%;bottom:var(--low);transform:translateX(-50%);pointer-events:auto}
#finale .it{opacity:0;transform:translateY(10px)}#finale .it.in{opacity:1;transform:none;transition:opacity .7s,transform .5s cubic-bezier(.2,.9,.3,1)}
#finale h2.it{transform:scale(1.7)}#finale h2.it.in{transform:none;transition:opacity .15s,transform .32s cubic-bezier(.2,1.4,.4,1)}#finale button.it,#finale button.it.in{transform:translateX(-50%)}
#finale #curtain{position:absolute;inset:0;background:#070c17;opacity:0}
.ended #top{opacity:0;transition:opacity .4s}.ended #foot{z-index:3}.ended #raidtab{visibility:hidden}
@media(max-width:760px){#finale::before{background:linear-gradient(#050912c4 40%,#0000 72%)}#finale .side{position:static;width:auto;padding:0 14px}#finale{padding-top:var(--head)}#finale header{position:static}#finale .facts{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin-top:10px}#finale .facts .it:nth-child(n+7),#finale:not(.over,.raid) .facts .it:nth-child(n+5){display:none}#finale dt{font-size:12px}#finale dd{font-size:16px}#finale dd small{font-size:12px}#finale .dead{margin-top:12px}#finale h3{margin-bottom:3px;font-size:14px}#finale ul,#finale .many ul,#finale .crowd ul{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 11px}#finale .dead li{font-size:16px}#finale li small{display:none}}
@media(prefers-reduced-motion:reduce){#finale .it,#finale .it.in,#finale h2.it.in{transform:none;transition:none}}`;
box.id = 'finale'; document.head.append(style); $('foot').before(box);

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const named = (n, color) => { const e = el('span', '', n); e.style.color = color; return e; }, who = (i) => named(raid[i].name, raid[i].color);
const money = (l) => l.map(([n, unit]) => { const e = el('span', unit, n.toLocaleString('en-US')); if (E.coins && E.coins[unit]) { const c = el('img', 'coin'); c.src = E.coins[unit]; c.alt = unit; e.append(c); } else e.append(unit + ' '); return e; });
const best = (l) => l.reduce((a, b) => (b[0] > a[0] ? b : a), [0, -1]);
const fact = (name, value, more) => [name, [value].flat(), more];

// ---- one fight ----
const lies = raid.filter((_, i) => down(i, LEN)).length;
// A pull called off: no kill, and more than half of the raid still on their feet as it ended. The log doesn't tell it from a wipe.
const how = D.kill ? 'win' : lies * 2 < raid.length ? 'reset' : 'wipe';
const falls = raid.flatMap((r, i) => r.dead.filter((d) => d[0] <= LEN + .2).map((d) => ({ i, t: d[0] }))).sort((a, b) => a.t - b.t);
const causeOf = (f) => { try { const r = R.deathOf(D, f.i, f.t); return r.kill && r.kill.name; } catch (_) { return null; } }, called = (n) => (n === 'Melee' ? 'Melee hits' : n);
const sum = (list, at, amt) => { const o = raid.map(() => 0); for (const h of list) if (h[0] <= LEN + .5 && o[h[at]] !== undefined) o[h[at]] += h[amt]; return o; };
const foe = (h) => units[h[7]] && !units[h[7]].friend;
function fightFacts() {
  const facts = [], did = E.damage || sum(D.hits.filter(foe), 1, 2), healed = E.healing || sum(D.heals, 1, 3), a = best(did.map((n, i) => [n, i])), h = best(healed.map((n, i) => [n, i]));
  const own = D.hits.filter((q) => q[0] <= LEN + .5 && !(q[4] & 4) && foe(q)), big = own.reduce((m, q) => (!m || q[2] > m[2] ? q : m), null);
  const blow = D.kill && !units.some((u) => u.friend) /* Ala'ro is healed, not killed */ && D.hits.findLast((q) => q[0] <= (D.won > LEN + 1 ? LEN - .35 : LEN + .5) /* a boss who gave up did so at the raid's last own blow (core.js) */ && q[2] > 0 && bars.includes(q[7])), causes = {};
  if (how !== 'win' && falls.length) { const f = falls[0], c = causeOf(f); facts.push(fact('First to fall', who(f.i), clock(f.t) + (c ? `, ${called(c)}` : ''))); }
  if (how === 'wipe' && lies === raid.length && falls.length > 2) facts.push(fact('Last one standing', who(falls.at(-1).i), clock(falls.at(-1).t)));
  if (blow) facts.push(fact('Final blow', who(blow[1]), called(D.spells[blow[6]])));
  if (a[1] >= 0) facts.push(fact('Most damage', who(a[1]), fmt(a[0])));
  if (h[1] >= 0 && how !== 'reset') facts.push(fact('Most healing', who(h[1]), fmt(h[0])));
  if (big && how !== 'reset') facts.push(fact('Biggest hit', who(big[1]), `${called(D.spells[big[6]])}, ${fmt(big[2])}`));
  // Lived with the least health: a moment that no death followed within three seconds.
  if (how === 'win') { let low = [.15, -1]; raid.forEach((r, i) => { for (const q of r.at) if (q[4] > .001 && q[4] < low[0] && q[0] > 0 && q[0] <= LEN && !down(i, q[0]) && !r.dead.some((d) => d[0] > q[0] - .1 && d[0] < q[0] + 3)) low = [q[4], i]; }); if (low[1] >= 0) facts.push(fact('Closest call', who(low[1]), `lived with ${Math.max(1, Math.round(low[0] * 100))}% health`)); }
  if (how === 'wipe') { for (const f of falls) { const c = causeOf(f); if (c) causes[c] = (causes[c] || 0) + 1; } const [c, n] = Object.entries(causes).sort((p, q) => q[1] - p[1])[0] || []; if (n > 1) facts.push(fact('Deadliest', called(c), `${n} of ${falls.length} deaths`)); }
  // Hits they should have been out of (OOPS in main.js), one for each time.
  if (how === 'win' && R.slips) { const n = raid.map(() => 0); for (const q of R.slips) n[q[1]]++; const s = best(n.map((v, i) => [v, i])); if (s[0] > 2 && facts.length < 6) facts.push(fact('Hit by the most mechanics', who(s[1]), `${s[0]} times`)); }
  if (E.cost) facts.push(fact('Consumes used up', money(E.cost)));
  return facts.slice(0, 7);
}
function fightDead() {
  const by = new Map(); for (const f of falls) { const q = by.get(f.i) || { i: f.i, n: 0, c: [] }; q.n++; const c = causeOf(f); if (c && !q.c.includes(called(c))) q.c.push(called(c)); by.set(f.i, q); }
  return [...by.values()].map((q) => ({ name: raid[q.i].name, color: raid[q.i].color, n: q.n, by: q.c.join(', ') }));
}
const TITLE = { win: 'Victory', wipe: 'Wiped', reset: 'Reset' };
const fight = () => { const boss = D.name || units[bars[0]].name, left = E.left || `${Math.round((R.fight.at(units[bars[0]].g, LEN).h || 0) * 100)}%`, time = clock(E.seconds || D.won || LEN), n = D.take > 1 ? `, ${nth(D.take)} try` : '';
  return { how, title: TITLE[how], sub: D.kill ? `${boss} in ${time}${n}` : `${boss} at ${left} after ${time}${n}`, facts: fightFacts(), dead: fightDead(), all: how === 'win' ? 'Everyone lived' : '' }; };

// ---- the whole raid, from the site: { title, sub, facts: [[name, text or money or { name, color }, more]], dead } ----
const night = () => { const q = E.night(); return { how: q.clear ? 'win' : 'over', title: q.title, sub: q.sub, all: 'Everyone lived', dead: q.dead, facts: q.facts.map(([n, v, more]) => fact(n, Array.isArray(v) ? money(v) : v && v.name ? named(v.name, v.color) : v, more)) }; };

// What doesn't fit beside the fight: facts go from the end, the gold stays; the dead stand closer together.
function fit(wide) {
  const [facts, dead] = box.querySelectorAll('.side'), all = [...facts.children], tall = (e) => [...e.children].reduce((n, q) => n + q.offsetHeight, 0) + (e === facts ? 13 * ([...e.children].filter((q) => q.offsetHeight).length - 1) : 8);
  for (const e of all) e.hidden = false; dead.classList.remove('many', 'crowd'); const n = dead.querySelectorAll('li').length; if (n > 8) dead.classList.add('many');
  if (!wide) return; for (let j = all.length - 2; j > 0 && tall(facts) > facts.clientHeight; j--) all[j].hidden = true;
  for (const c of ['many', 'crowd']) if (tall(dead) > dead.clientHeight || [...dead.querySelectorAll('li')].some((e) => e.scrollWidth > e.clientWidth + 1)) dead.classList.add(c);
}
let parts = [], key = '', shown = -1, curtain = null, sized = '';
const known = {};
function build(k) {
  const q = known[k] = known[k] || (k === 'night' ? night() : fight()), h2 = el('h2', 'it', q.title), sub = el('p', 'it', q.sub);
  const facts = q.facts.map(([n, v, more]) => el('div', 'it', el('dt', '', n), el('dd', '', ...v, ...(more ? [el('small', '', more)] : []))));
  const head = q.dead.length || q.all ? el('h3', 'it', q.dead.length ? 'In memory of' : q.all) : '', names = q.dead.map((d) => { const n = named(d.name, d.color), li = el('li', 'it', n); if (d.n > 1) li.append(` ×${d.n}`); if (d.by && q.dead.length <= 7) li.append(el('small', '', d.by)); return li; });
  const next = k !== 'night' && E.next && R.over ? el('button', 'it', `Next: ${E.next}`) : null; if (next) { next.type = 'button'; next.onclick = () => R.over(); }
  box.className = `${q.how} on${k === 'night' ? ' raid' : ''}`; curtain = el('div'); curtain.id = 'curtain';
  box.replaceChildren(curtain, el('header', '', h2, sub), el('dl', 'side facts', ...facts), el('div', 'side dead', head, el('ul', '', ...names)), ...(next ? [next] : []));
  for (const dl of box.querySelectorAll('dl')) dl.style.margin = '0';
  // when each comes in, in seconds: the title, then one fact after the other and the dead beside them
  parts = [[h2, 0], [sub, .35], ...facts.map((e, j) => [e, .8 + j * .4]), ...(head ? [[head, .9]] : []), ...names.map((e, j) => [e, 1.5 + j * Math.min(.45, 3 / names.length)]), ...(next ? [[next, 1.2]] : [])].sort((a, b) => a[1] - b[1]);
  shown = -1; sized = '';
}
R.finale = {
  // While it is up: the raid's frames, the boss's bar and the death report make room.
  on: (t) => t >= FROM,
  // The raid's last fight: it goes on past its end.
  stays: !!(E.night || !R.over),
  draw(t, { leaving }) {
    const up = t >= FROM; stage.classList.toggle('ended', up); if (!up) { if (key) { key = ''; box.className = ''; box.replaceChildren(); } return; }
    const k = t > B && E.night ? 'night' : 'fight'; if (k !== key) { key = k; build(k); }
    const s = t - (k === 'night' ? B : FROM); let n = 0; while (n < parts.length && parts[n][1] <= s) n++;
    if (n !== shown) { shown = n; parts.forEach(([e], j) => e.classList.toggle('in', j < n)); }
    // The site's fights to pick from stay clear, and the controls.
    const W = stage.clientWidth, above = R.above || 0, wide = W > 760, foot = $('foot').offsetHeight, z = [W, stage.clientHeight, above, foot].join(); if (z !== sized) { sized = z; box.style.setProperty('--head', (W > 912 ? 18 : Math.max(12, above)) + 'px'); box.style.setProperty('--top', Math.max(above, W > 912 ? 110 : 0) + 'px'); box.style.setProperty('--low', foot + 8 + 'px'); fit(wide); }
    curtain.style.opacity = leaving ? Math.max(0, Math.min(1, 1 - (B - t) / .5)) : 0;
  },
};
})(globalThis.REPLAY);
