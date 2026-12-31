// The named awards of the end card, and their tags beside the grade while the fight goes on. Two kinds, each in a color of its own (grade.css):
//   asked: what a boss did to the player that made them move or took their time, and they came through it. Each lifts the grade by a point, MOST at the most.
//   luck: what went wrong by bad luck alone. It is only shown.
// Bosses and specs report through g.asked and g.unlucky (sim.js), said in sonya.js and specs.js. Being held (P.held) and running in fear (g.fear) are noticed here by themselves, and so are misses that hurt.
(function (G) {
'use strict';
const MOST = 5, LIVE = 4.5, HOW = { Miss: 'missed', Dodge: 'was dodged', Resist: 'was resisted' };
// A miss is worth a word if the ability is rare: only from stealth, a finisher, or with a long wait. Others are named in the spec's `woes`.
const dear = (name) => { const a = G.ABILITIES[name]; return !!a && (!!(G.spec.woes || {})[name] || !!a.open || !!a.ends || a.cd >= 10); };
const count = (l) => { const m = new Map(); for (const s of l) m.set(s, (m.get(s) || 0) + 1); return [...m].map(([s, n]) => (n > 1 ? `${s} ×${n}` : s)).join(', '); };

G.awards = (g) => {
  const box = document.createElement('div'); box.id = 'tags'; box.setAttribute('role', 'status'); document.getElementById('hud').append(box);
  let open, done, missed, luck, away, tags, failed;
  const wipe = () => { open = []; done = []; missed = 0; failed = []; luck = []; away = null; tags = []; box.textContent = ''; }; wipe();
  const tag = (kind, text) => { const e = document.createElement('p'); e.className = kind; e.textContent = text; box.append(e); tags.push({ e, to: g.now + LIVE }); if (tags.length > 3) tags.shift().e.remove(); };
  const lift = () => Math.min(MOST, done.length), good = (q) => { const was = lift(); done.push({ ...q, t: g.time() }); tag('asked', `${q.name}${lift() > was ? ' +1' : ''}`); };
  const unlucky = (name, line, title) => { luck.push({ name, line, title, t: g.time() }); tag('luck', line); };
  g.hears.push((kind, o) => {
    if (kind === 'reset') wipe(); else if (kind === 'again') { tags = []; box.textContent = ''; } // the clock starts over, what the last fight earned stays
    else if (kind === 'asked') { if (o.one && open.some((q) => q.name === o.name)) return; open.push({ by: [o.name], ...o, to: o.to ?? g.t }); }
    else if (kind === 'hurt') { if (o.tick) return; const l = open.filter((q) => !q.lost && q.by.includes(o.name)).sort((a, b) => a.to - b.to)[0]; if (l) l.hit = true; }
    else if (kind === 'unlucky') unlucky(o.name, o.line, o.title);
    else if (kind === 'miss' && HOW[o.how] && dear(o.name)) unlucky(o.name, `${o.name} ${HOW[o.how]}${g.P.stealth ? ' from stealth' : ''}`, (G.spec.woes || {})[o.name]);
  });
  // Held or in fear: the name is that of the debuff that came with it.
  const watch = () => {
    const P = g.P, t = g.t, held = P.held && t < P.held.to ? P.held.to : P.fled > t ? P.fled : 0;
    if (held && !away) { const k = Object.keys(P.ills).find((n) => P.ills[n].to === held); away = { name: k || 'Held', from: t }; }
    else if (!held && away) { const q = away; away = null; if (!P.dead && t - q.from > .5) good({ name: q.name, lost: t - q.from }); }
  };
  return {
    update() {
      if (!g.over || g.over === 'won' && away) watch();
      open = open.filter((q) => { if (g.over) return false; if (!q.hit && g.t < q.to) return true; const ok = q.hit ? false : q.ok ? q.ok() : true; if (ok) good(q); else if (ok === false) { missed++; failed.push({ name: q.name, t: g.time() }); } return false; });
      tags = tags.filter((q) => { if (g.now < q.to) return true; q.e.remove(); return false; });
    },
    lift,
    // Each with its time, for the end's report (ending.js): [{ kind: 'asked', 'failed' or 'luck', t, name, line }]
    events: () => [...done.map((q) => ({ kind: 'asked', t: q.t, name: q.name, line: q.lost ? `Back in the fight after ${q.lost.toFixed(1)} seconds` : 'Handled' })), ...failed.map((q) => ({ kind: 'failed', t: q.t, name: q.name, line: 'It hit you' })), ...luck.map((q) => ({ kind: 'luck', t: q.t, name: q.title || 'Bad luck', line: q.line }))],
    // [{ kind, title, line }]
    list() {
      const out = [], moved = done.filter((q) => !q.lost), waits = done.filter((q) => q.lost), n = moved.length, all = n + missed, up = Math.min(MOST, n), plus = (k) => (k ? `. +${k} to the grade` : '');
      if (n) out.push({ kind: 'asked', title: n >= 4 && !missed ? 'Untouchable' : n >= 5 ? 'Hard to pin down' : n >= 3 ? 'Dancing shoes' : 'Light on your feet', line: `${n} of ${all} aimed at you handled: ${count(moved.map((q) => q.name))}${plus(up)}` });
      if (waits.length) out.push({ kind: 'asked', title: 'Back in the fight', line: `${Math.round(waits.reduce((s, q) => s + q.lost, 0))} seconds lost to ${count(waits.map((q) => q.name))}${plus(lift() - up)}` });
      const by = new Map(); for (const q of luck) { const k = q.title || 'Rotten luck'; by.set(k, [...(by.get(k) || []), q.line]); }
      for (const [title, l] of by) out.push({ kind: 'luck', title, line: count(l) }); return out;
    },
  };
};
})(globalThis.GAME);
