// The full report on one fight played in the game: the site's own page on a raider (../tempo.js), all of it. keep.js has the fight, ending.js put it there and shows the small version.
(async function (G) {
'use strict';
const v = location.search, head = document.head, add = (tag, o) => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), o); e.onload = ok; e.onerror = () => no(new Error('could not load ' + (o.src || o.href))); head.append(e); });
await Promise.all([...G.REPORT.looks.map((f) => add('link', { rel: 'stylesheet', href: f + v })), ...G.REPORT.files.map((f) => add('script', { src: f + v, async: false }))]);
const W = globalThis.WDW, top = document.getElementById('fight'), root = document.getElementById('tempo'), { el, clock } = W; W.readyAt = () => null; W.readyPanel = () => [];
const say = (text) => root.replaceChildren(el('p', 'note', text));
// The whole fight as a file: JSON, with sets and maps written as { $set: [...] } and { $map: [[key, value], ...] }, and nothing inside itself.
const save = (q) => {
  const on = [], flat = (v) => { if (!v || typeof v !== 'object') return v; if (on.includes(v)) return null; on.push(v); const o = v instanceof Set ? { $set: [...v].map(flat) } : v instanceof Map ? { $map: [...v].map(([k, x]) => [k, flat(x)]) } : Array.isArray(v) ? v.map(flat) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, flat(x)])); on.pop(); return o; };
  const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ wdwFight: 1, ...flat(q) })], { type: 'application/json' })); a.download = `fight-${q.boss.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}-${new Date(q.at).toISOString().slice(0, 16).replace(/:/g, '')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
const show = async () => {
  const q = await G.keptFight(location.hash.slice(1)).catch((e) => { console.error(e); }); if (!q) return say('This fight is no longer kept. The game keeps the newest twelve, in the browser they were played in.');
  const { detail } = q, { seconds } = detail, face = q.drill ? 'game/dummies/face.webp' : W.bossFace(+q.art) || W.bossFace(q.art), how = q.drill ? 'Practice' : detail.kill ? 'Kill' : 'Death';
  document.title = `${q.boss}, ${clock(seconds)}`; top.replaceChildren(...(face ? [Object.assign(el('img'), { src: face, alt: '' })] : []), el('div', '', el('h1', '', q.boss), el('p', 'note', `${how}, ${clock(seconds)}. Played ${new Date(q.at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`)));
  const b = el('button', 'save', 'Save this fight'); b.type = 'button'; b.addEventListener('click', () => save(q)); W.tip(b, { name: 'Save this fight', line: 'As a file on this computer. It has the names of the raiders in it.' }); top.append(b);
  const draw = () => {
    const { parts } = W.raiderReport({ pulls: [{ boss: q.boss, enc: q.art, kill: detail.kill, seconds, detail }], classes: q.classes, specs: q.specs }, q.who, q.kit); if (!parts.length) return say('Nothing was done in this fight.');
    const head = parts[0], badge = head.querySelector('.graded-head .badge') || head.querySelector('.badge');
    if (q.score !== null) { const b = W.badge(W.letter(q.score), q.score, true); if (badge) badge.replaceWith(b); else (head.querySelector('.graded-head') || head).prepend(b); W.tip(b, { name: `Grade ${W.letter(q.score)}, ${Math.round(q.score)}`, line: q.rough ? 'A rough one: a sure grade needs 45 seconds' : q.lift ? `${q.lift} of it for mechanics you handled, as it was then` : 'As the game graded it' }); }
    const medals = head.querySelector('.medals'), named = q.named.map((n) => el('li', n.kind, el('b', '', n.title), n.line)); if (named.length) if (medals) medals.append(...named); else (head.querySelector('.graded-head') || head.firstChild).after(el('ul', 'medals', ...named));
    if (q.avoid) { const l = W.letter(q.avoid.score); parts.splice(1, 0, el('section', 'graded mechanics', W.badge(l, q.avoid.score, true), el('div', '', el('h3', '', 'Mechanics'), el('p', 'note', "Damage you could avoid, and how you handled what would hurt you or the raid. It doesn't count for the grade above"), el('dl', '', ...G.avoid.lines(q.avoid).flatMap(([name, line, kind]) => [el('dt', kind, name), el('dd', '', line)]))))); }
    root.replaceChildren(...parts);
  };
  draw(); let late = 0, was = innerWidth; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { if (innerWidth !== was) { was = innerWidth; draw(); } }, 200); });
};
addEventListener('hashchange', show); await show();
})(globalThis.GAME).catch((e) => { console.error(e); document.getElementById('tempo').textContent = 'This report could not be read.'; });
