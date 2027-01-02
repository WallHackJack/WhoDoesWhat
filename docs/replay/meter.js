// The raid's meter at the right edge, as on the game's screen: damage, healing and damage taken up to this moment, and what the picked raider did it with.
// Counted from the log alone, so moving back through the fight takes it back too. Optional: main.js calls R.meter(t, how) with every picture,
// how = { pick, hov, sel(i), over(i), low: where the beat bar begins, foot: where the timeline does, free: room beside the beat bar, top: where it may begin, gone }.
(function (R) {
'use strict';
const { D, LEN, raid, units, hash } = R.fight, WIDE = 236, ROW = 19, MOST = 10, stage = document.getElementById('stage'), fmt = (n) => Math.round(n).toLocaleString('en-US'), total = (l) => l.reduce((a, b) => a + b, 0), called = (n) => (n === 'Melee' ? 'Melee hits' : n);
// ---- the numbers: [when, who, how much, with what], in the order they came ----
const until = (l) => l.filter((h) => h[0] <= LEN + .5 && raid[h[1]] && h[2] > 0).sort((a, b) => a[0] - b[0]);
const SHEETS = {
  damage: { name: 'Damage', unit: 'DPS', list: until(D.hits.filter((h) => units[h[7]] && !units[h[7]].friend).map((h) => [h[0], h[1], h[2], D.spells[h[6]]])) },
  healing: { name: 'Healing', unit: 'HPS', list: until([...D.heals.map((h) => [h[0], h[1], h[3], D.spells[h[4]]]), ...(D.spared || []).map((h) => [h[0], h[1], h[2], D.spells[h[3]]])]) }, // spared: shields, and heals on whoever isn't in the raid
  taken: { name: 'Taken', unit: 'a second', list: until(D.hurt.map((h) => [h[0], h[1], h[2], D.spells[h[3]]])) },
};
// A raid read before the site kept those: the report knows how much is missing.
const short = !D.spared && D.end && D.end.healing && total(D.end.healing) > total(SHEETS.healing.list.map((h) => h[2])) * 1.03;
// Sums up to t. Going on adds what came since; going back starts over.
for (const s of Object.values(SHEETS)) { const clear = () => { s.n = 0; s.at = -1e9; s.sums = raid.map(() => 0); s.by = raid.map(() => new Map()); }; clear();
  s.to = (t) => { if (t < s.at) clear(); s.at = t; for (; s.n < s.list.length && s.list[s.n][0] <= t; s.n++) { const [, i, n, what] = s.list[s.n]; s.sums[i] += n; s.by[i].set(what, (s.by[i].get(what) || 0) + n); } return s; }; }
const sorted = (m) => [...m].sort((a, b) => b[1] - a[1]);

// ---- the panel ----
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const style = el('style'), box = el('section'), tab = el('button', 'pull'), tabs = el('div', 'tabs'), list = el('div', 'list'), sum = el('p'), lack = el('p', 'short', 'Shields missing: read this log again'), tip = el('div'); box.id = 'meter'; tip.id = 'metertip'; tip.hidden = true;
style.textContent = `#meter{position:absolute;right:0;z-index:2;width:${WIDE}px;transform:translateX(100%);transition:transform .25s ease-out;background:#070c17b8;border:1px solid #000;border-right:0;font:600 12px/${ROW - 1}px system-ui,"Segoe UI",sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 2px #000;font-variant-numeric:tabular-nums}#meter.in{transform:none}
#meter button{min-width:0;min-height:0;padding:0;border:0;border-radius:0;background:none;color:#fff;font:inherit;text-shadow:inherit}
#meter .tabs{display:grid;grid-template-columns:repeat(4,auto);background:#000a}#meter .tabs button{font:700 13.5px/24px Philosopher,Georgia,serif;color:#a9b8cf}#meter .tabs button:hover{color:#fff}#meter .tabs button[aria-pressed=true]{color:var(--gold);box-shadow:inset 0 -2px var(--gold)}
#meter .list button{position:relative;width:100%;height:${ROW}px;text-align:left;cursor:default}#meter .list .who{cursor:pointer}#meter .list [hidden]{display:none}
#meter i{position:absolute;inset:0 auto 1px 0;opacity:.72}#meter .list button:not([hidden]){display:flex;gap:6px;padding:0 6px}#meter b,#meter u{position:relative;font-weight:600;text-decoration:none;white-space:nowrap}#meter b{flex:1;overflow:hidden;text-overflow:ellipsis}#meter .short{font-size:11.5px;color:#ffc46b}
#meter .hov{background:#ffffff26}#meter .on{outline:1px solid var(--gold);outline-offset:-1px;z-index:1}#meter .out b{color:#aab2c0;text-decoration:line-through}
#meter p:not([hidden]){display:flex;justify-content:space-between;margin:0;padding:0 6px;line-height:20px;color:#c3cede;background:#0006}
#meter .pull{position:absolute;right:100%;top:0;margin-right:2px;width:16px;height:40px;border:1px solid #4a5b7a;border-right:0;background:#0c1322e0}#meter .pull::before{content:"";display:block;width:8px;height:14px;margin:auto;background:var(--gold);clip-path:polygon(100% 0,0 50%,100% 100%)}#meter.in .pull::before{transform:scaleX(-1)}
#metertip{position:absolute;right:${WIDE + 24}px;z-index:3;width:max-content;max-width:min(270px,calc(100% - ${WIDE + 32}px));padding:7px 10px;background:#070a14f2;border:1px solid #6e6a5c;border-radius:4px;pointer-events:none;font:500 13px/1.45 system-ui,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}#metertip[hidden]{display:none}#metertip strong{font-size:15px}#metertip p{margin:4px 0 0;color:var(--gold);white-space:pre-line}#metertip div{display:flex;justify-content:space-between;gap:22px}#metertip .by{color:#c3cede}#metertip .by:first-of-type{margin-top:4px}
.grey #meter{opacity:.25;transition:opacity .4s}.grey #metertip{display:none}.ended #meter{visibility:hidden}@media(prefers-reduced-motion:reduce){#meter{transition:none}}`;
box.setAttribute('aria-label', 'Meter'); tab.type = 'button'; box.append(tab, tabs, list, sum, lack); document.head.append(style); document.getElementById('foot').before(box, tip);

const kept = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { } return null; };
let open = kept('replay-meter'), now = kept('replay-meter-sheet'), was = '', how = null, last = 0, over = null, shown = []; open = open === null ? innerWidth > 1000 : open === '1'; if (!SHEETS[now] && now !== 'abilities') now = 'damage';
const again = () => { was = ''; if (how) R.meter(last, how); };
const slide = (v) => { open = v; tab.setAttribute('aria-expanded', v); tab.setAttribute('aria-label', v ? 'Hide the meter' : 'Show the meter'); }; slide(open); tab.onclick = () => { slide(!open); kept('replay-meter', open ? 1 : 0); tip.hidden = true; over = null; again(); };
for (const [id, name] of [...Object.entries(SHEETS).map(([id, s]) => [id, s.name]), ['abilities', 'Abilities']]) { const b = el('button', '', name); b.type = 'button'; b.value = id; b.onclick = () => { now = id; kept('replay-meter-sheet', id); again(); }; tabs.append(b); }
const rows = Array.from({ length: MOST }, (_, n) => { const e = el('button', '', el('i'), el('b'), el('u')), [i, b, u] = e.children; e.type = 'button'; e.onclick = () => { const q = shown[n]; if (q && q.i !== undefined) how.sel(how.pick === q.i ? null : q.i); }; e.onpointerenter = (ev) => { if (ev.pointerType === 'touch') return; over = n; const q = shown[n]; how.over(q && q.i !== undefined ? q.i : null); again(); }; e.onpointerleave = () => { if (over !== n) return; over = null; how.over(null); again(); }; list.append(e); return { e, i, b, u }; });

const hue = (name) => (D.icons[name] || [0, ''])[1] || `hsl(${Math.round(hash([...name].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7) % 997) * 360)} 45% 45%)`;
function hint(q, s, time) {
  if (!q) { tip.hidden = true; return; } const pair = (a, b, cls = '') => el('div', cls, el('span', '', a), el('span', '', b)), name = el('strong', '', q.name); if (q.i !== undefined) name.style.color = raid[q.i].color;
  tip.replaceChildren(name, pair(s.name, fmt(q.n)), pair('A second', fmt(q.n / time)), pair(q.i === undefined ? `Of ${raid[how.pick].name}'s` : 'Of the raid\'s', `${(q.n / q.all * 100).toFixed(1)}%`), ...(q.i === undefined ? [] : sorted(s.by[q.i]).slice(0, 5).map(([what, n]) => pair(called(what), `${Math.round(n / q.n * 100)}%`, 'by'))), ...(q.i === undefined && R.tipText && R.tipText(q.name).text ? [el('p', '', R.tipText(q.name).text)] : []));
  tip.hidden = false; const a = rows[over].e.getBoundingClientRect(), b = stage.getBoundingClientRect(); tip.style.top = Math.max(4, Math.min(a.top - b.top - 8, b.height - tip.offsetHeight - 6)) + 'px';
}
R.meter = (t, h) => {
  how = h; last = t; const up = open && !h.gone; box.classList.toggle('in', up);
  // Beside the beat bar where there is room, else above it, and never up into the fights to pick from.
  const low = h.free > WIDE + 26 ? h.foot : stage.clientWidth > 1000 ? h.low + 40 : h.low - 8, most = Math.max(3, Math.min(MOST, Math.floor((low - h.top - (short ? 66 : 46)) / ROW)));
  const key = [up, now, h.pick, h.hov, over, most, Math.round(low), Math.floor(Math.min(t, LEN + .5) * 4)].join(); if (key === was) return; was = key;
  box.style.bottom = stage.clientHeight - low + 'px'; box.hidden = !!h.gone; rows.forEach((r, n) => { r.e.hidden = n >= most; }); if (!up) { tip.hidden = true; return; }
  const of = now !== 'abilities' ? now : h.pick >= 0 && raid[h.pick].role === 'healer' ? 'healing' : 'damage', s = SHEETS[of].to(t), time = Math.max(1, Math.min(t, LEN));
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.value === now);
  const own = now === 'abilities' && h.pick >= 0, l = now !== 'abilities' ? s.sums.map((n, i) => ({ i, n, name: raid[i].name, color: raid[i].color })).filter((q) => q.n > 0).sort((a, b) => b.n - a.n) : own ? sorted(s.by[h.pick]).map(([name, n]) => ({ n, name: called(name), color: hue(name) })) : [], all = total(l.map((q) => q.n)), top = l.length ? l[0].n : 1;
  l.forEach((q, n) => { q.place = n + 1; q.all = all; }); shown = l.slice(0, most); const mine = now !== 'abilities' && l.find((q) => q.i === h.pick); if (mine && !shown.includes(mine)) shown[most - 1] = mine;
  rows.forEach((r, n) => { const q = shown[n]; r.e.style.visibility = q ? '' : 'hidden'; if (!q) return; r.i.style.width = q.n / top * 100 + '%'; r.i.style.background = q.color; r.b.textContent = `${q.place}. ${q.name}`; r.u.textContent = own ? `${fmt(q.n)} (${Math.round(q.n / all * 100)}%)` : `${fmt(q.n)} (${fmt(q.n / time)})`; r.e.className = [q.i !== undefined && 'who', q.i !== undefined && q.i === h.pick && 'on', (q.i !== undefined && q.i === h.hov || over === n) && 'hov', q.i !== undefined && R.fight.down(q.i, t) && 'out'].filter(Boolean).join(' '); });
  sum.replaceChildren(...(now === 'abilities' && !own ? ['Pick a raider to see their abilities'] : [el('span', '', own ? raid[h.pick].name : 'Raid'), el('span', '', `${fmt(all)} (${fmt(all / time)} ${s.unit})`)]));
  lack.hidden = !short || of !== 'healing';
  hint(over === null ? null : shown[over], s, time);
};
R.meter.sheets = SHEETS;
})(globalThis.REPLAY);
