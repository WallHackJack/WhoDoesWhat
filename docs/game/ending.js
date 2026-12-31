// The end of a fight: the site's own report on the player, in small. The page of the report (../tempo.js) and all it needs is read into a frame of its own, so that neither its looks nor its names meet the game's,
// and only once a fight is over (its files are fetched ahead, which costs the fight nothing). What the report draws is kept as it is and only put closer together:
//   the mega bar on top = the grade over time with the mechanics, the luck and the rewinds on it, every big cooldown in one strip, and the Death Marks (for the other specs their hardest hits), all on the same clock as
//   the rows of the rotation under it. So a row or a rule changed on the site is changed here too. grade.js says what happened (X.report).
(function (G) {
'use strict';
const FILES = G.REPORT.files, LOOKS = [...G.REPORT.looks, 'game/ending.css'], WHO = 'You', LEFT = 262, SIDE = 340; // LEFT: what stands before and after the bars, as in ending.css
const EDGES = [0, 40, 55, 70, 85, 95, 100], ROWS = 3;

G.ending = (g, grade, death, hud) => {
  const tally = G.tally(g); let sheet = '';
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
    return { ...said, who: WHO, boss: G.boss.name, art: G.boss.home ? '' : G.boss.enc, drill: !!G.boss.endless, classes, specs, kit: G.spec.grade.kit || new Set(), score: last && (!last.short || long) ? last.score : rough ? rough.score : null, rough: !long, cut: !!last && !!last.short };
  }
  const report = (W, q, wide) => W.raiderReport({ pulls: [{ boss: q.boss, kill: q.detail.kill, seconds: q.detail.seconds, detail: q.detail }], classes: q.classes, specs: q.specs }, WHO, q.kit, wide);
  // The link to the whole of it. The fight is only kept in this browser, apart from the raids, and only the newest few.
  function keep() {
    if (!grade.report || !G.keepFight) return null; const a = document.createElement('a'), id = Date.now().toString(36); a.textContent = 'Full report'; a.target = '_blank'; a.href = `report.html?${v}#${id}`; a.className = 'full';
    a.addEventListener('click', () => a.blur()); G.keepFight({ id, at: Date.now(), ...facts() }).catch((e) => { console.warn(e); a.remove(); }); return a;
  }

  function draw(W, wide) {
    const said = facts(), { detail } = said, { el, clock } = W, { piece, timed } = W.pieces, { seconds } = detail, M = G.spec.meter;
    const rep = report(W, said, wide), idle = !rep.parts.length; if (idle) return el('article', 'mini', heading(W, said, []), el('p', 'idle', 'You did nothing in this fight that could be graded.'));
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
    if (score === null) W.tip(coin, { name: 'No grade', line: 'The fight was too short for one' }); else if (said.rough) W.tip(coin, { name: `Grade ${W.letter(score)}, ${Math.round(score)}`, line: 'A rough one: a sure grade and what to do better need 45 seconds' }); else if (said.lift) W.tip(coin, { name: `Grade ${W.letter(score)}, ${Math.round(score)}`, line: `${said.lift} of it for mechanics you handled` });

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
    let turns = lanes(/^(Rotation|Casts)/); const marks = turns.find((l) => l.querySelector('.track.blocks') && rep.sheet.strikes.caps), number = (e, n) => e.append(el('b', 'num', n >= 1000 ? (n / 1000).toFixed(1) + 'k' : whole(n))); let moments;
    if (marks) { const all = rep.sheet.strikes.all(rep.look), bars = [...marks.querySelectorAll('.block')], best = all.map((m, i) => [m.burst || 0, i]).sort((a, b) => b[0] - a[0]).slice(0, 5), used = []; for (const [n, i] of best) if (n && used.every((k) => Math.abs(all[k].t - all[i].t) * px > 36)) { used.push(i); number(bars[i], n); } moments = marks; }
    else {
      const some = [], heals = !!(M && M.mine && G.spec.role === 'healer'); for (const b of said.blows.filter((b) => b.n >= 1).sort((a, b) => b.n - a.n)) { if (some.length < 16 && some.every((q) => Math.abs(q.t - b.t) * px > 31)) some.push(b); } const most = Math.max(...some.map((b) => b.n), 1), box = el('div', 'track blocks');
      some.forEach((b, i) => { const e = piece('block', b.t, undefined, seconds, b.name, `${whole(b.n)} on ${b.on} at ${clock(b.t)}${b.big ? ', a critical' : ''}`), face = W.spellPicture(b.name, 24); e.style.setProperty('--q', W.spellHue([b.name]) || '#8b91a0'); e.style.width = '28px'; e.style.left = `min(${b.t / seconds * 100}%, 100% - 28px)`; e.style.height = `${Math.max(30, b.n / most * 100)}%`; if (b.big) e.classList.add('crit'); if (face) e.append(el('b', 'tile', face)); if (i < 5) number(e, b.n); box.append(e); });
      moments = row('', [heals ? 'Biggest heals' : 'Biggest hits'], [], box);
    }
    moments.classList.add('moments');
    if (rep.pace.some((n) => n > 0)) { const top = Math.max(...rep.pace), l = rep.pace.map((n, t) => `L${(Math.min(t + .5, seconds) / seconds * 1000).toFixed(1)},${(100 - n / top * 100).toFixed(1)}`).join(''); moments.querySelector('.track').prepend(svg('svg', { viewBox: '0 0 1000 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { class: 'pace', d: `M0,100${l}L1000,100Z` }))); }
    turns = turns.filter((l) => l !== marks && l.querySelector('.label').textContent !== 'Damage');

    // ---- around it ----
    const top = heading(W, said, [...head.querySelectorAll('.medals li')].map((m) => ({ kind: 'medal', title: m.firstChild.textContent, line: m.lastChild.textContent })));
    const fixes = [...said.tips.map((s) => el('li', '', s)), ...head.querySelectorAll('.fixes li')].slice(0, said.tips.length ? 3 : 2), list = head.querySelector('.marks'), heals = boxes.find((b) => b.matches('.heals')); if (heals) { heals.classList.remove('wide'); for (const e of [...heals.children].slice([...heals.children].findIndex((e, i) => i && e.matches('h5')))) e.remove(); }
    return el('article', 'mini', top, timed(rep.look, ...(past.length ? [row('grade', [coin], [], chart)] : []), big, moments, ...turns), ...(heals ? [heals] : []), ...(fixes.length ? [el('ol', 'first', ...fixes)] : []), ...(list ? [list] : []));
  }

  const whole = (n) => Math.round(n).toLocaleString('en-US');
  function heading(W, said, medals) {
    const { el, clock } = W, M = G.spec.meter, n = M && M.mine ? M.mine(g) : g.done[g.me], { seconds } = said.detail, end = g.over === 'won' ? ['won', 'Victory'] : g.P.dead ? ['lost', 'Wasted'] : ['won', 'Fight over'];
    const pill = ({ kind, title, line }) => { const e = el('li', kind, title); W.tip(e, { name: title, line }); return e; };
    return el('header', '', el('h1', end[0], end[1]), el('b', '', clock(seconds)), el('span', '', el('b', '', whole(n / Math.max(1, seconds))), ` ${M && M.word || 'damage'} a second`), ...(said.went.length ? [el('span', '', el('b', '', String(said.went.length)), said.went.length > 1 ? ' rewinds' : ' rewind')] : []), el('ul', 'pills', ...[...medals, ...said.named].map(pill)));
  }

  // ---- the right side: what killed the player, and the raid's meter ----
  const picture = (W, name) => { const u = hud.picture(name), e = W.el('i', u ? '' : 'none', u ? '' : '?'); if (u) e.style.backgroundImage = `url("${new URL(u, location.href).href}")`; return e; };
  function killed(W, most) {
    const q = death.report(most); if (!q) return null; const { el } = W, minus = (n) => el('b', 'bad', '−' + whole(n)), plus = (n) => el('b', 'good', '+' + whole(n));
    return el('section', 'killed', el('header', '', picture(W, q.kill.name), el('p', '', 'Killed by'), el('h2', '', q.kill.name), el('p', '', minus(-q.kill.n), '  ' + q.kill.by), el('div', 'sum', el('span', '', `Last ${q.back} seconds`), el('span', '', minus(q.took), '  ', ...(q.got ? [plus(q.got)] : [])))),
      el('ol', '', ...q.rows.map((r) => {
        if (r.rest) return el('li', '', el('time'), el('span'), el('span', '', `${r.rest} smaller`), el('span', '', ...(r.took ? [minus(r.took)] : []), ' ', ...(r.got ? [plus(r.got)] : [])));
        const bar = el('u'); bar.style.width = Math.max(0, Math.min(1, r.h)) * 100 + '%'; return el('li', r.n < 0 ? 'hurts' : 'helps', bar, el('time', '', q.t - r.t < .05 ? '0.0' : '−' + (q.t - r.t).toFixed(1)), picture(W, r.name), el('span', '', r.name + (r.x > 1 ? ` ×${r.x}` : ''), ' ', el('small', '', r.by === q.kill.by ? '' : r.by)), r.n < 0 ? minus(-r.n) : plus(r.n)); })));
  }
  // `most` rows, the player's own always among them. What was picked stays for the next fight.
  // `own`: so many rows for what the player's own did, under it, where there is room; else it is one of the toggles.
  function meter(W, most, own) {
    const { el, clock } = W, { raid } = g.F, all = tally.sheets(), dead = tally.deaths(), time = tally.length(), alone = G.boss.endless && !g.H, tabs = el('div', 'tabs'), list = el('ol'), note = el('p', 'note'), box = el('section', 'meter-box', tabs, list, note); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'What to show');
    const mine = all.find((q) => q.id === 'mine'), apart = mine && (alone || own >= 4), title = `Your ${g.H ? 'healing' : 'damage'}`; if (apart) all.splice(all.indexOf(mine), 1);
    const line = (r, q, extra) => { const who = r.i === undefined ? null : raid[r.i], bar = el('u'), name = who ? who.name : r.name, sum = q.rows.reduce((s, r) => s + r.n, 0) || 1, e = el('li', r.i === g.me ? 'me' : '', bar, el('b', '', `${r.place}. ${name}`), el('span', '', `${whole(r.n)} `, el('small', '', extra))); bar.style.width = r.n / q.rows[0].n * 100 + '%'; bar.style.background = who ? who.color : W.spellHue([name]) || '#8b91a0'; W.tip(e, { name, line: `${(r.n / sum * 100).toFixed(1)}% of all${r.line ? `. Most from ${r.line}` : ''}` }); return e; };
    const yours = apart ? el('section', 'meter-box', el('h5', '', title), el('ol', '', ...mine.rows.slice(0, alone ? most : own).map((r, n) => line({ ...r, place: n + 1 }, mine, whole(r.n / time))))) : null; if (alone) return yours || el('section');
    const wanted = sheet || (g.tank ? 'threat' : g.H ? 'healing' : 'damage'), ids = [...all.map((q) => q.id), 'deaths']; let now = ids.includes(wanted) ? wanted : 'damage';
    const draw = () => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', b.value === now); const q = all.find((x) => x.id === now);
      if (!q) { note.textContent = dead.length ? '' : 'Nobody died.'; note.hidden = !!dead.length; list.replaceChildren(...dead.slice(0, most).map((x) => { const name = el('b', '', raid[x.i].name); name.style.color = raid[x.i].color; return el('li', 'fell' + (x.i === g.me ? ' me' : ''), el('time', '', clock(Math.max(0, x.t))), name, el('span', '', x.by)); })); return; }
      const top = q.rows[0] ? q.rows[0].n : 1; let rows = q.rows.map((r, n) => ({ ...r, place: n + 1 })); if (rows.length > most) { const own = rows.find((r) => r.i === g.me); rows = rows.slice(0, most); if (own && !rows.includes(own)) rows[most - 1] = own; }
      list.replaceChildren(...rows.map((r) => line(r, q, now === 'threat' ? `${Math.round(r.n / top * 100)}%` : whole(r.n / time))));
      note.textContent = rows.length ? q.note || '' : q.note || 'Nothing to show.'; note.hidden = !note.textContent;
    };
    for (const [id, name] of [...all.map((q) => [q.id, q.name]), ['deaths', dead.length ? `Deaths ${dead.length}` : 'Deaths']]) { const b = el('button', '', name); b.type = 'button'; b.value = id; b.addEventListener('click', () => { sheet = now = id; W.hideTip(); draw(); b.blur(); }); tabs.append(b); }
    const k = tabs.children.length; tabs.style.gridTemplateColumns = `repeat(${k > 5 ? 3 : k}, auto)`; draw(); if (yours) box.append(yours); return box;
  }

  async function show() {
    if (!grade.report) return; const mine = ++turn, W = await load().catch((e) => { console.error(e); ready = null; if (frame) frame.remove(); }); if (!W || mine !== turn) return;
    box.hidden = false; box.className = 'wait'; stage.classList.add('reported');
    try {
      const d = frame.contentDocument, root = d.getElementById('tempo'), fit = () => {
        // As large as it goes: the first size that fits, and what is left over goes to the charts. On a narrow window the right side comes under the rest.
        const { width, height } = box.getBoundingClientRect(), beside = width >= 940, side = beside ? Math.min(SIDE, width * .27) : 0, room = width - side, page = draw(W, Math.max(200, room > 620 ? room - LEFT : room - 40)); if (!page) return false;
        const down = death.report(1), left = Math.floor((beside ? height : 700) - 24 - 60), rows = down ? Math.max(3, Math.min(14, Math.floor((left - 100 - 11 * 22) / 25))) : 0, most = down ? 10 : Math.max(5, Math.min(25, Math.floor(left / 22))), aside = W.el('aside', '', ...(down ? [killed(W, rows)] : []), meter(W, most, Math.min(14, Math.floor((left - (down ? 108 + rows * 25 : 0) - Math.min(most, g.F.raid.length) * 22 - 75) / 22))));
        d.documentElement.style.setProperty('--side', side + 'px'); root.replaceChildren(page, aside); root.className = beside ? 'beside' : '';
        for (const c of ['roomy', '', 'tight', 'tight tighter']) { d.documentElement.className = c; d.documentElement.style.setProperty('--grow', '0px'); if (page.scrollHeight <= height) break; } const spare = height - page.getBoundingClientRect().height; if (beside && spare > 0) d.documentElement.style.setProperty('--grow', Math.min(460, spare) + 'px'); return true; };
      if (!fit()) return hide(); again = fit; box.className = 'on';
    } catch (e) { console.error(e); hide(); }
  }
  let again = null, late = 0; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { if (!box.hidden && again) again(); }, 200); });
  function hide() { turn++; again = null; box.hidden = true; stage.classList.remove('reported'); if (frame && frame.contentWindow.WDW && frame.contentWindow.WDW.hideTip) frame.contentWindow.WDW.hideTip(); }
  return { warm, keep, load: () => { if (grade.report) load().catch(() => {}); }, show, hide, get on() { return !box.hidden; } };
};
})(globalThis.GAME);
