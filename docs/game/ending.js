// The end of a fight: the site's own report on the player, in small. The page of the report (../tempo.js) and all it needs is read into a frame of its own, so that neither its looks nor its names meet the game's,
// and only once a fight is over (its files are fetched ahead, which costs the fight nothing). It is one small card over the buttons, with Victory or Wasted (boot.js, death.js) large above it and the fight in sight around it:
//   the grade (on hover: the grade over time with the mechanics, the luck and the rewinds on it), a smaller one for mechanics and avoidable damage (avoid.js), the fight in one line, the records and awards, what killed the player, and three things to do better.
//   On a click: every big cooldown over the Death Marks (for the other specs their hardest hits) on one clock, or the meter. Everything else the report has is only in the full one (report.js): Jack wants this small and clean. grade.js says what happened (X.report).
(function (G) {
'use strict';
const FILES = G.REPORT.files, LOOKS = [...G.REPORT.looks, 'game/ending.css'], WHO = 'You', LEFT = 262; // what stands before and after the bars, as in ending.css
const EDGES = [0, 40, 55, 70, 85, 95, 100], ROWS = 3;

G.ending = (g, grade, death, hud) => {
  const tally = G.tally(g), avoid = G.avoid(g); let sheet = '';
  const stage = document.getElementById('stage'), box = document.createElement('div'), v = document.querySelector('script[src*="boot.js"]').src.split('?')[1] || '';
  box.id = 'ending'; box.hidden = true; stage.append(box); let frame = null, ready = null, turn = 0;
  // Into the browser's cache while nobody waits for it
  const warm = () => setTimeout(() => { for (const f of [...FILES, ...LOOKS]) fetch(`../${f}?${v}`, { priority: 'low' }).catch(() => {}); }, 4000);
  const load = () => ready = ready || new Promise((ok, no) => {
    frame = document.createElement('iframe'); frame.title = 'Your report'; frame.srcdoc = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><base href="../"></head><body><div id="tempo"></div></body></html>';
    frame.onload = () => { frame.onload = null; const d = frame.contentDocument, all = [];
      for (const f of LOOKS) { const e = d.createElement('link'); e.rel = 'stylesheet'; e.href = `${f}?${v}`; all.push(new Promise((ok) => { e.onload = e.onerror = ok; })); d.head.append(e); }
      for (const f of FILES) { const e = d.createElement('script'); e.async = false; e.src = `${f}?${v}`; all.push(new Promise((ok, no) => { e.onload = ok; e.onerror = () => no(new Error('could not load ' + f)); })); d.head.append(e); }
      // The game keeps the keyboard, and the frame has no menu of the browser's
      d.addEventListener('keydown', (e) => { const w = new KeyboardEvent('keydown', { code: e.code, key: e.key, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, repeat: e.repeat, cancelable: true, bubbles: true }); if (!window.dispatchEvent(w)) e.preventDefault(); }); d.addEventListener('contextmenu', (e) => e.preventDefault()); d.addEventListener('pointerup', () => window.focus());
      Promise.all(all).then(() => { const W = frame.contentWindow.WDW; W.readyAt = () => null; W.readyPanel = () => []; ok(W); }, no); };
    box.append(frame);
  });

  // All a report needs, to draw it here or in a page of its own (report.js)
  function facts() {
    const said = grade.report(), raid = g.F.raid, classes = { [WHO]: G.spec.cls }, specs = { [WHO]: G.spec.spec }, last = grade.last(), long = said.detail.seconds >= 45, rough = grade.shown(); raid.forEach((r, i) => { if (i !== g.me) { classes[r.name] = r.cls; specs[r.name] = r.spec; } });
    return { ...said, who: WHO, boss: G.boss.name, art: G.boss.home ? '' : G.boss.enc, drill: !!G.boss.endless, helped: !!(g.P.helped || g.P.slowed), classes, specs, kit: new Set([...(G.spec.grade.kit || []), ...(g.P.jujued ? ['Juju Flurry'] : [])]), score: last && (!last.short || long) ? last.score : rough ? rough.score : null, avoid: avoid.report(said.handled), rough: !long, cut: !!last && !!last.short };
  }
  const report = (W, q, wide) => W.raiderReport({ pulls: [{ boss: q.boss, kill: q.detail.kill, seconds: q.detail.seconds, detail: q.detail }], classes: q.classes, specs: q.specs }, WHO, q.kit, wide);
  // The link to the whole of it. The fight is only kept in this browser, apart from the raids, and only the newest few.
  function keep() {
    if (!grade.report || !G.keepFight) return null; const a = document.createElement('a'), id = Date.now().toString(36); a.textContent = 'Full report'; a.target = '_blank'; a.href = `report.html?${v}#${id}`; a.className = 'full';
    a.addEventListener('click', () => a.blur()); G.keepFight({ id, at: Date.now(), ...facts() }).catch((e) => { console.warn(e); a.remove(); }); return a;
  }

  function draw(W, wide) {
    const said = facts(), { detail } = said, { el, clock } = W, { piece, timed } = W.pieces, { seconds } = detail, M = G.spec.meter;
    const rep = report(W, said, wide), idle = !rep.parts.length; if (idle) return { top: heading(W, said, null, []), fixes: el('p', 'idle', 'You did nothing in this fight that could be graded.') };
    const [head, ...boxes] = rep.parts, lanes = (name) => { const h = boxes.flatMap((b) => [...b.querySelectorAll('h5.part')]).find((h) => name.test(h.firstChild.textContent)), out = []; if (h) for (let e = (h.closest('.lane') || h).nextElementSibling; e && e.matches('.lane'); e = e.nextElementSibling) out.push(e); return out; };
    const row = (cls, label, cost, ...tracks) => el('div', `row lane ${cls}`, el('div', 'label', ...label), el('div', 'cost', ...cost), tracks.length === 1 ? tracks[0] : el('div', 'stack', ...tracks)), px = wide / seconds;

    // ---- the grade over time ----
    const high = (s) => { const k = Math.max(0, EDGES.findLastIndex((e, i) => i < 6 && s >= e)); return 1 - (k + (s - EDGES[k]) / (EDGES[k + 1] - EDGES[k])) / 6; }, SVG = 'http://www.w3.org/2000/svg';
    const svg = (tag, o, ...inside) => { const e = frame.contentDocument.createElementNS(SVG, tag); for (const k in o) e.setAttribute(k, o[k]); e.append(...inside); return e; };
    const past = said.past.filter(([t]) => t <= seconds + .5), at = (t) => { const i = past.findIndex((q) => q[0] >= t); return i < 0 ? past.length ? past.at(-1)[1] : 78 : past[i][1]; };
    const chart = el('div', 'track rank'), lines = []; W.LETTERS.forEach(([, l], i) => { const e = el('span', `band q-${l}`, l); e.style.top = `${i / 6 * 100}%`; chart.append(e); });
    past.forEach(([t, s], i) => { const p = `${Math.min(1000, t / seconds * 1000).toFixed(1)},${(high(s) * 100).toFixed(1)}`, l = W.letter(s), last = lines.at(-1); if (last) last.p.push(p); if (!last || last.l !== l) lines.push({ l, p: [p] }); });
    chart.append(svg('svg', { viewBox: '0 0 1000 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...lines.map(({ l, p }) => svg('path', { class: `line q-${l}`, d: 'M' + p.join(' L') }))));
    for (const t of said.went) chart.append(piece('went', t, undefined, seconds, 'Rewind', `Back to ${clock(t)}`));
    for (const q of said.events.filter((q) => q.t <= seconds + .5)) { const e = piece(`pin ${q.kind}`, Math.max(0, Math.min(seconds, q.t)), undefined, seconds, q.name, `${q.line}, ${clock(Math.max(0, q.t))}`); e.style.top = `${high(at(q.t)) * 100}%`; chart.append(e); }
    const { score } = said, coin = score === null ? el('div', 'badge big none', el('b', '', '?')) : W.badge(W.letter(score), score, true);
    const word = score === null ? 'No grade' : `Grade ${W.letter(score)}, ${Math.round(score)}`, why = score === null ? 'The fight was too short for one' : said.rough ? 'A rough one: a sure grade and what to do better need 45 seconds' : '', face = el('div', 'rated', coin);
    if (past.length) { face.append(el('div', 'over-time', el('p', '', el('b', '', word), why), chart, el('p', 'ends', el('span', '', '0:00'), el('span', '', clock(seconds))))); coin.tabIndex = 0; coin.addEventListener('click', () => face.classList.toggle('open')); } else if (why) W.tip(coin, { name: word, line: why });

    // ---- every big cooldown in one strip ----
    const strips = Array.from({ length: ROWS }, () => ({ to: [], e: el('div', 'track') })), left = [];
    for (const lane of lanes(/^Big cooldowns/)) {
      const track = lane.querySelector('.track'), name = lane.querySelector('.label').textContent, hue = track.style.getPropertyValue('--hue') || (track.classList.contains('potion') ? 'var(--potion)' : 'var(--press)'), num = (e, k) => parseFloat(e.style[k]) || 0, ups = [...track.querySelectorAll(':scope > .up')], [, used, could] = lane.querySelector('.cost').textContent.match(/^(\d+) of (\d+)$/) || [];
      if (+used < +could) { const face = lane.querySelector('.label img'), e = el('span', used === '0' ? 'none' : 'some', face ? face.cloneNode(true) : name, ...(used === '0' ? [] : [el('b', '', `${used}/${could}`)])); W.tip(e, { name, line: used === '0' ? 'Not pressed' : `Pressed ${used} of ${could} times` }); left.push(e); }
      for (const press of track.querySelectorAll(':scope > .press')) {
        const t = +press.dataset.at, from = t * px, up = ups.find((u) => Math.abs(num(u, 'left') / 100 * seconds - t) < .5), to = Math.max(from + 25, up ? (num(up, 'left') + num(up, 'width')) / 100 * wide : 0), s = strips.find((s) => s.to.every(([a, b]) => to < a || from > b)) || strips[ROWS - 1];
        const face = lane.querySelector('.label img'); if (!press.classList.contains('iconed') && face) { press.classList.add('iconed'); press.append(face.cloneNode(true)); }
        s.to.push([from, to]); for (const e of [up, press]) if (e) { e.style.setProperty('--hue', e.style.getPropertyValue('--hue') || hue); s.e.append(e); }
      }
    }
    const shown = strips.filter((s) => s.to.length).map((s) => s.e), big = row('big', ['Cooldowns'], left, ...(shown.length ? shown : [strips[0].e]));

    // ---- the big moments: Death Marks as the report draws them, else the hardest hits ----
    const marks = lanes(/^(Rotation|Casts)/).find((l) => l.querySelector('.track.blocks') && rep.sheet.strikes.caps), number = (e, n) => e.append(el('b', 'num', n >= 1000 ? (n / 1000).toFixed(1) + 'k' : whole(n))); let moments;
    if (marks) { const all = rep.sheet.strikes.all(rep.look), bars = [...marks.querySelectorAll('.block')], best = all.map((m, i) => [m.burst || 0, i]).sort((a, b) => b[0] - a[0]).slice(0, 5), used = []; for (const [n, i] of best) if (n && used.every((k) => Math.abs(all[k].t - all[i].t) * px > 36)) { used.push(i); number(bars[i], n); } moments = marks; }
    else {
      const some = [], heals = !!(M && M.mine && G.spec.role === 'healer'); for (const b of said.blows.filter((b) => b.n >= 1).sort((a, b) => b.n - a.n)) { if (some.length < 16 && some.every((q) => Math.abs(q.t - b.t) * px > 31)) some.push(b); } const most = Math.max(...some.map((b) => b.n), 1), box = el('div', 'track blocks');
      some.forEach((b, i) => { const e = piece('block', b.t, undefined, seconds, b.name, `${whole(b.n)} on ${b.on} at ${clock(b.t)}${b.big ? ', a critical' : ''}`), face = W.spellPicture(b.name, 24); e.style.setProperty('--q', W.spellHue([b.name]) || '#8b91a0'); e.style.width = '28px'; e.style.left = `min(${b.t / seconds * 100}%, 100% - 28px)`; e.style.height = `${Math.max(30, b.n / most * 100)}%`; if (b.big) e.classList.add('crit'); if (face) e.append(el('b', 'tile', face)); if (i < 5) number(e, b.n); box.append(e); });
      moments = row('', [heals ? 'Biggest heals' : 'Biggest hits'], [], box);
    }
    moments.classList.add('moments');
    if (rep.pace.some((n) => n > 0)) { const top = Math.max(...rep.pace), l = rep.pace.map((n, t) => `L${(Math.min(t + .5, seconds) / seconds * 1000).toFixed(1)},${(100 - n / top * 100).toFixed(1)}`).join(''); moments.querySelector('.track').prepend(svg('svg', { viewBox: '0 0 1000 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { class: 'pace', d: `M0,100${l}L1000,100Z` }))); }

    // ---- around it ----
    const top = heading(W, said, face, [...head.querySelectorAll('.medals li')].map((m) => ({ kind: 'medal', title: m.firstChild.textContent, line: m.lastChild.textContent })));
    const fixes = [...said.tips.map((s) => el('li', '', s)), ...head.querySelectorAll('.fixes li')].slice(0, 3);
    return { top, fixes: fixes.length ? el('ol', 'first', ...fixes) : null, clock: timed(rep.look, big, moments, ...lanes(/^Special/).filter((l) => l.querySelector('.label').textContent === 'Explosives')), called: `Cooldowns and ${marks ? 'Death Marks' : moments.querySelector('.label').textContent.toLowerCase()}` };
  }

  // The grade on mechanics: what it was made of is in its tooltip.
  function dodged(W, q) {
    if (!q) return []; const { el } = W, l = W.letter(q.score), e = el('div', 'dodged', W.badge(l, q.score), el('small', '', 'Mechanics'));
    W.tip(e, { name: `Mechanics: ${l}, ${Math.round(q.score)}`, line: G.avoid.lines(q).map(([name, line]) => `${name}: ${line}`).join('. ') }); return [e];
  }
  const whole = (n) => Math.round(n).toLocaleString('en-US');
  function heading(W, said, face, medals) {
    const { el, clock } = W, M = G.spec.meter, n = M && M.mine ? M.mine(g) : g.done[g.me], { seconds } = said.detail;
    const pill = ({ kind, title, line }) => { const e = el('li', kind, title); W.tip(e, { name: title, line }); return e; };
    const pills = [...(g.lucky ? [{ kind: 'luck', title: 'Parse mode', line: 'What picks raiders at random passed you by, unless it helps your damage. These fights have records of their own' }] : []), ...(g.P.helped ? [{ kind: 'luck', title: 'Always Crit', line: 'It was on in this fight, so it sets no records' }] : []), ...(g.P.slowed ? [{ kind: 'luck', title: 'Slow motion', line: 'It was on in this fight, so it sets no records' }] : []), ...G.scores.says(g.best, G.spec.id).filter((q) => q.best).map((q) => ({ ...q, kind: 'record' })), ...medals, ...said.named].map(pill);
    return el('header', '', ...(face ? [face] : []), ...dodged(W, said.avoid), el('div', '', el('p', 'sum', el('b', '', clock(seconds)), el('span', '', el('b', '', whole(n / Math.max(1, seconds))), ` ${M && M.word || 'damage'} a second`), ...G.scores.says(g.best, G.spec.id).filter((q) => !q.best).slice(0, 1).map((q) => el('span', '', q.title)), ...(g.P.dead && g.over && g.time() - g.P.dead.t > 2 ? [el('span', '', g.over === 'won' ? 'You died at ' : 'The raid fell at ', el('b', '', clock(g.over === 'won' ? g.P.dead.t : g.time())))] : []), ...(said.went.length ? [el('span', '', el('b', '', String(said.went.length)), said.went.length > 1 ? ' rewinds' : ' rewind')] : [])), ...(pills.length ? [el('ul', 'pills', ...pills)] : [])));
  }

  // ---- what killed the player (one line, the rest on a click), and the meter ----
  const picture = (W, name) => { const u = hud.picture(name), e = W.el('i', u ? '' : 'none', u ? '' : '?'); if (u) e.style.backgroundImage = `url("${new URL(u, location.href).href}")`; return e; };
  function killed(W, most) {
    const q = death.report(most); if (!q) return null; const { el } = W, minus = (n) => el('b', 'bad', '−' + whole(n)), plus = (n) => el('b', 'good', '+' + whole(n));
    const head = el('button', 'blow', picture(W, q.kill.name), el('span', '', 'Killed by ', el('b', '', q.kill.name), q.kill.by && q.kill.by !== q.kill.name ? `, ${q.kill.by}` : ''), minus(-q.kill.n)); head.type = 'button';
    return [head, el('section', 'killed', el('p', 'before', el('span', '', `Last ${q.back} seconds`), el('span', '', minus(q.took), '  ', ...(q.got ? [plus(q.got)] : []))),
      el('ol', '', ...q.rows.map((r) => {
        if (r.rest) return el('li', '', el('time'), el('span'), el('span', '', `${r.rest} smaller`), el('span', '', ...(r.took ? [minus(r.took)] : []), ' ', ...(r.got ? [plus(r.got)] : [])));
        const bar = el('u'); bar.style.width = Math.max(0, Math.min(1, r.h)) * 100 + '%'; return el('li', r.n < 0 ? 'hurts' : 'helps', bar, el('time', '', q.t - r.t < .05 ? '0.0' : '−' + (q.t - r.t).toFixed(1)), picture(W, r.name), el('span', '', r.name + (r.x > 1 ? ` ×${r.x}` : ''), ' ', el('small', '', r.by === q.kill.by ? '' : r.by)), r.n < 0 ? minus(-r.n) : plus(r.n)); })))];
  }
  // `most` rows, the player's own always among them. What was picked stays for the next fight.
  function meter(W, most) {
    const { el, clock } = W, { raid } = g.F, all = tally.sheets(), dead = tally.deaths(), time = tally.length(), alone = G.boss.endless && !g.mender, tabs = el('div', 'tabs'), list = el('ol'), note = el('p', 'note'), box = el('section', 'meter-box', tabs, list, note); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'What to show');
    const mine = all.find((q) => q.id === 'mine');
    const line = (r, q, extra) => { const who = r.i === undefined ? null : raid[r.i], bar = el('u'), name = who ? who.name : r.name, sum = q.rows.reduce((s, r) => s + r.n, 0) || 1, e = el('li', r.i === g.me ? 'me' : '', bar, el('b', '', `${r.place}. ${name}`), el('span', '', `${whole(r.n)} `, el('small', '', extra))); bar.style.width = r.n / q.rows[0].n * 100 + '%'; bar.style.background = who ? who.color : W.spellHue([name]) || '#8b91a0'; W.tip(e, { name, line: `${(r.n / sum * 100).toFixed(1)}% of all${r.line ? `. Most from ${r.line}` : ''}` }); return e; };
    if (alone) return el('section', 'meter-box', el('ol', '', ...(mine ? mine.rows.slice(0, most).map((r, n) => line({ ...r, place: n + 1 }, mine, whole(r.n / time))) : [])));
    const wanted = sheet || (g.tank ? 'threat' : g.mender ? 'healing' : 'damage'), ids = [...all.map((q) => q.id), 'deaths']; let now = ids.includes(wanted) ? wanted : 'damage';
    const draw = () => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', b.value === now); const q = all.find((x) => x.id === now);
      if (!q) { note.textContent = dead.length ? '' : 'Nobody died.'; note.hidden = !!dead.length; list.replaceChildren(...dead.slice(0, most).map((x) => { const name = el('b', '', raid[x.i].name); name.style.color = raid[x.i].color; return el('li', 'fell' + (x.i === g.me ? ' me' : ''), el('time', '', clock(Math.max(0, x.t))), name, el('span', '', x.by)); })); return; }
      const top = q.rows[0] ? q.rows[0].n : 1; let rows = q.rows.map((r, n) => ({ ...r, place: n + 1 })); if (rows.length > most) { const own = rows.find((r) => r.i === g.me); rows = rows.slice(0, most); if (own && !rows.includes(own)) rows[most - 1] = own; }
      list.replaceChildren(...rows.map((r) => line(r, q, now === 'threat' ? `${Math.round(r.n / top * 100)}%` : whole(r.n / time))));
      note.textContent = rows.length ? q.note || '' : q.note || 'Nothing to show.'; note.hidden = !note.textContent;
    };
    for (const [id, name] of [...all.map((q) => [q.id, q.name]), ['deaths', dead.length ? `Deaths ${dead.length}` : 'Deaths']]) { const b = el('button', '', name); b.type = 'button'; b.value = id; b.addEventListener('click', () => { sheet = now = id; W.hideTip(); draw(); b.blur(); }); tabs.append(b); }
    const k = tabs.children.length; tabs.style.gridTemplateColumns = `repeat(${k > 5 ? 3 : k}, auto)`; draw(); return box;
  }

  async function show() {
    if (!grade.report) return; const mine = ++turn, W = await load().catch((e) => { console.error(e); ready = null; if (frame) frame.remove(); }); if (!W || mine !== turn) return;
    box.hidden = false; box.className = 'wait'; stage.classList.add('reported');
    try {
      const d = frame.contentDocument, root = d.getElementById('tempo'), { el } = W; let open = '';
      const fit = () => {
        // It ends where the buttons begin, and grows upwards
        const foot = document.querySelector('#card > div:last-child'); box.style.bottom = `${Math.round(innerHeight - foot.getBoundingClientRect().top + 12)}px`;
        const { width, height } = box.getBoundingClientRect(), q = draw(W, Math.max(200, width > 620 ? width - LEFT : width - 40)), down = killed(W, 5), alone = G.boss.endless && !g.mender, more = el('div', 'more'), ways = el('div', 'ways'), parts = {};
        const way = (id, button, part) => { parts[id] = [button, part]; button.addEventListener('click', () => { open = open === id ? '' : id; W.hideTip(); set(); button.blur(); }); return button; }, toggle = (text) => { const b = el('button', '', text); b.type = 'button'; return b; };
        const set = () => { for (const id in parts) parts[id][0].setAttribute('aria-expanded', id === open); more.hidden = !open; more.replaceChildren(...(open ? [parts[open][1]] : [])); more.scrollTop = 0; };
        if (q.clock) ways.append(way('clock', toggle(q.called), q.clock)); ways.append(way('meter', toggle(alone ? 'Your damage' : 'Meter'), meter(W, Math.max(5, Math.min(10, Math.floor((height - 330) / 22))))));
        root.replaceChildren(el('article', 'mini', q.top, ...(down ? [way('death', down[0], down[1])] : []), ...(q.fixes ? [q.fixes] : []), more, ways)); set(); };
      fit(); again = fit; box.className = 'on';
    } catch (e) { console.error(e); hide(); }
  }
  let again = null, late = 0; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { if (!box.hidden && again) again(); }, 200); });
  function hide() { turn++; again = null; box.hidden = true; stage.classList.remove('reported', 'over'); if (frame && frame.contentWindow.WDW && frame.contentWindow.WDW.hideTip) frame.contentWindow.WDW.hideTip(); }
  return { warm, keep, mechanics: () => (grade.handled ? avoid.report(grade.handled()) : null), load: () => { if (grade.report) load().catch(() => {}); }, show, hide, get on() { return !box.hidden; } };
};
})(globalThis.GAME);
