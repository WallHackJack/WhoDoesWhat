// The player's records: for every boss and spec the highest damage a second (healing for healers) and the highest grade, each from whichever kill it was. They stay in this browser (localStorage). Fights in parse mode (q.lucky, how.lucky in sim.js) have a set of records of their own beside the others, `lucky`: luck was on their side.
// Only kills count, with the rewinds they had; a grade only if the fight was long enough for a sure one. The training dummies have none. The highest damage in BiS gear is a record of its own (`bis`), as it says more about the gear; those from before version 134 count as a character's.
(function (G) {
'use strict';
const KEY = 'wdw.game-scores', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }, write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (_) { } };
// As ../lanes.js has it, which the opening screen does without
const letter = (n) => [[95, 'S'], [85, 'A'], [70, 'B'], [55, 'C'], [40, 'D'], [0, 'F']].find(([from]) => Math.round(n) >= from)[1];
const whole = (n) => Math.round(n).toLocaleString('en-US'), clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, unit = (spec) => (G.SPECS[spec] && G.SPECS[spec].role === 'healer' ? 'HPS' : 'DPS');
// One kill: { boss, spec, rate, score or null, seconds, rewinds, at, lucky }. Gives { rate: { n, old, best }, score: the same or null }: old = the record before it, best = it was beaten (or the first).
const put = (all, q) => {
  const own = (all[q.boss] = all[q.boss] || {})[q.spec] = (all[q.boss] || {})[q.spec] || {}, mine = q.lucky ? (own.lucky = own.lucky || {}) : own, o = { lucky: !!q.lucky };
  for (const k of ['rate', 'score']) { const at = k === 'rate' && q.gear === 'bis' ? 'bis' : k, n = q[k] === null || !(q[k] > 0) ? null : Math.round(q[k] * 1e4) / 1e4, old = mine[at] ? mine[at].n : null; if (n === null) { o[k] = null; continue; } o[k] = { n, old, best: old === null || n > old }; if (k === 'rate') o.gear = q.gear; if (o[k].best) mine[at] = { n, seconds: Math.round(q.seconds), rewinds: q.rewinds || 0, at: q.at, ...(q.parse ? { parse: q.parse } : {}), ...(q.gear ? { gear: q.gear } : {}), ...(q.wearer ? { wearer: q.wearer } : {}) }; }
  return o;
};
const how = (r) => `a kill in ${clock(r.seconds)}${r.rewinds ? ` with ${r.rewinds} ${r.rewinds > 1 ? 'rewinds' : 'rewind'}` : ''}, ${new Date(r.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}${r.gear ? `, in ${{ bis: 'BiS gear', top: "the gear of the guild's best 10%", guild: 'the average gear of the guild', log: r.wearer ? `gear like ${r.wearer}'s in the log` : 'average gear' }[r.gear] || (r.wearer ? `${r.wearer}'s gear` : 'average gear')}` : ''}${r.parse ? `, Damage ${r.parse}` : ''}`;
G.scores = {
  add(q) { const all = read(), o = put(all, q); write(all); return o; }, of: (boss, lucky) => { const all = read()[boss] || {}; return lucky ? Object.fromEntries(Object.entries(all).filter(([, v]) => v.lucky).map(([id, v]) => [id, v.lucky])) : all; }, unit, whole, letter,
  // The end of a fight in words: [{ title, line, best }], title for what was beaten
  says(o, spec) {
    const l = []; for (const [k, name, text] of [['rate', `Highest ${unit(spec)}${o && o.gear === 'bis' ? ' in BiS gear' : ''}${o && o.lucky ? ' in parse mode' : ''}`, (n) => whole(n)], ['score', `Highest grade${o && o.lucky ? ' in parse mode' : ''}`, (n) => `${letter(n)} ${Math.round(n)}`]]) { const q = o && o[k]; if (q) l.push({ k, best: q.best, title: q.best ? `${name}: ${text(q.n)}` : `${name.replace('Highest', 'Best')} ${text(q.old)}`, line: q.best ? (q.old === null ? 'The first one kept for this boss and spec' : `It was ${text(q.old)} before`) : 'Your record on this boss with this spec' }); } return l;
  },
  // What the opening screen shows under a boss's name: the chosen spec first, then the others that have killed it
  // in the gear that is chosen: a BiS record is another than one in a character's own (`gear`)
  show(box, boss, spec, icon, gear, lucky) {
    const all = G.scores.of(boss.id, lucky), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }; box.textContent = ''; box.hidden = !!boss.endless; if (boss.endless) return;
    const ids = Object.keys(all).filter((id) => G.SPECS[id]).sort((a, b) => (b === spec) - (a === spec) || ((all[b].score || {}).n || 0) - ((all[a].score || {}).n || 0)); if (!all[spec] || !all[spec].score && !all[spec][gear === 'bis' ? 'bis' : 'rate']) box.append(el('li', 'none', `No kill with this spec${lucky ? ' in parse mode' : ''} yet`));
    for (const id of ids) { const { score } = all[id], bis = gear === 'bis', rate = bis ? all[id].bis : all[id].rate, S = G.SPECS[id], e = el('li', id === spec ? 'mine' : ''), pic = el('img'); pic.src = icon(S.cls, S.spec); pic.alt = WDW.specName(S.cls, S.spec); e.append(pic); if (score) e.append(el('b', `q-${letter(score.n)}`, `${letter(score.n)} ${Math.round(score.n)}`)); if (rate) e.append(el('b', '', whole(rate.n)), el('small', '', unit(id) + (bis ? ' BiS' : ''))); if (!score && !rate) continue;
      e.title = [pic.alt + (lucky ? ', parse mode' : ''), ...(score ? [`Highest grade: ${how(score)}`] : []), ...(rate ? [`Highest ${unit(id)}${bis ? ' in BiS gear' : ''}: ${how(rate)}`] : [])].join('\n'); box.append(e); }
  },
  // Once: the kills among the newest fights, which are kept for their full reports (keep.js), count as well.
  async past() {
    if (read().past || !G.keptFights) return false; const l = await G.keptFights(), all = read(); if (all.past) return false; all.past = 1;
    for (const f of l) { const B = Object.values(G.BOSSES).filter((b) => b.enc === f.art).sort((a, b) => (b.name === f.boss) - (a.name === f.boss))[0], cls = f.classes[f.who], name = f.specs[f.who], spec = Object.keys(G.SPECS).find((id) => G.SPECS[id].cls === cls && G.SPECS[id].spec === name); if (!B || !spec || f.drill || f.helped || !f.detail.kill) continue;
      const mine = f.detail.tally[f.who] || {}, sum = (o) => Object.values(o || {}).reduce((s, v) => s + v[1], 0), n = G.SPECS[spec].role === 'healer' ? sum(mine.healing) + sum(mine.shields) : sum(mine.damage); put(all, { boss: B.id, spec, rate: n / Math.max(1, f.detail.seconds), score: f.cut ? null : f.score, seconds: f.detail.seconds, rewinds: f.went.length, at: f.at }); }
    write(all); return l.length > 0;
  },
};
})(globalThis.GAME = globalThis.GAME || {});
