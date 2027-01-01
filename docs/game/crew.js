// How many healers and tanks come along: G.muster(P, { healers, tanks }, me, role) = the same pull with another raid, as many people as before. It goes before G.fillWith (pull.js) and G.prepare.
// healers, tanks: a number (up to ten healers in a raid of 20 or more, menu.js), or 0 = as the pull had it. me = whose place the player takes, role = what they play as; they count, and their place is never changed.
// Whoever isn't needed any more respecs and does damage as another of the raid did; whoever has to take over is somebody whose class can, if there is one.
// In P.hits a ninth value says what became of a row: 1 = new, not part of the health the enemies had, 2 = not done any more, though it was part of it (G.prepare in pull.js).
(function (G) {
'use strict';
const FIGHTS = { Priest: ['Shadow', 'ranged'], Druid: ['Balance', 'ranged'], Paladin: ['Retribution', 'melee'], Shaman: ['Elemental', 'ranged'], Warrior: ['Fury', 'melee'] }, TANKS = { Warrior: 'Protection', Paladin: 'Protection', Druid: 'Guardian' }, HEALS = { Priest: 'Holy', Paladin: 'Holy', Druid: 'Restoration', Shaman: 'Restoration' };
const SHAPE = { Feral: 'cat', Guardian: 'bear', Balance: 'owl' }, BODY = { Warrior: 'plate', Paladin: 'plate', Shaman: 'mail', Hunter: 'mail', Rogue: 'leather' }, TURN = 35, SPARE = .5, MOST = 700; // TURN: seconds until the other of two tanks takes over. SPARE: what somebody in their second set of gear does of a real one's damage; with all of it two of them kill Sonya before her Avatar rises
const near = (p, q) => Math.hypot(p[1] - q[1], p[2] - q[2]);
// A track read at a time, between its rows
const reader = (rows) => { let i = 0; return (t) => { if (!rows.length) return null; if (rows[i][0] > t) i = 0; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; const a = rows[i], b = rows[Math.min(i + 1, rows.length - 1)], k = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0; return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3], a[4]]; }; };
const respec = (r, cls, spec, role, max) => ({ ...r, before: { cls: r.cls, spec: r.spec, role: r.role }, cls, spec, role, max, name: r.name.startsWith(r.spec + ' ') ? r.name.replace(r.spec, spec) : r.name, color: WDW.CLASSES[cls].color, icon: WDW.specIcon(cls, spec), body: SHAPE[spec] || BODY[cls] || 'robe', ...(cls !== r.cls && { race: undefined, sex: undefined }) });

G.muster = (P, want, me, role) => {
  const raid = P.raid.map((r) => ({ ...r })), N = raid.length, job = (i) => (i === me ? role : raid[i].role), of = (k) => raid.map((_, i) => i).filter((i) => job(i) === k), LEN = P.len, S = P.spells;
  let hits = P.hits, heals = P.heals || [], hurt = P.hurt, units = P.units, moved = false; const changed = new Set(), dealt = Array(N).fill(0), mended = Array(N).fill(0), held = Array(N).fill(0); for (const h of hits) dealt[h[1]] += h[2]; for (const h of heals) mended[h[1]] += h[3]; for (const h of hurt) if (h[5] === 0 && S[h[3]] === 'Melee') held[h[1]] += h[2] + 1;
  const others = (k) => of(k).filter((i) => i !== me), needs = (k, n) => (n ? Math.max(0, n - (role === k ? 1 : 0)) : others(k).length);
  // What only a tank is hit by: most of it fell on tanks
  const sums = {}, kind = (h) => h[3] + '|' + h[5]; for (const h of hurt) { const q = sums[kind(h)] || (sums[kind(h)] = [0, 0]); q[0] += h[2] + 1; if (raid[h[1]].role === 'tank') q[1] += h[2] + 1; } const forTanks = (h) => { const q = sums[kind(h)]; return q[1] > q[0] * .6; };
  // Somebody to be like: the one in the middle of those who do that kind of damage and lived
  const model = (k) => { const own = (r) => raid[r].role === k && r !== me && !changed.has(r), all = raid.map((_, i) => i).filter(own), l = all.filter((i) => !(raid[i].dead || []).length), q = (l.length ? l : all).sort((a, b) => dealt[a] - dealt[b]); return q[q.length >> 1]; };
  const boss = reader(P.units[0].at), beside = (rows, side) => { return rows.map((r) => { const b = boss(r[0]), d = near(r, b) || 1; return [r[0], r[1] - (r[2] - b[2]) / d * side, r[2] + (r[1] - b[1]) / d * side, ...r.slice(3)]; }); };
  const drop = (i) => { hits = hits.map((h) => (h[1] === i && h[8] !== 1 ? [...h.slice(0, 8), 2] : h)); heals = heals.filter((h) => h[1] !== i); };
  let turns = 0; const fight = (i, was) => { // stops healing or tanking
    const r = raid[i], [spec, how] = FIGHTS[r.cls] || ['Fury', 'melee'], cls = FIGHTS[r.cls] ? r.cls : 'Warrior', m = model(how) ?? model(how === 'melee' ? 'ranged' : 'melee'); drop(i); const side = turns++ % 2 ? -2 : 2;
    if (m === undefined) { raid[i] = respec(r, cls, spec, how, r.max); changed.add(i); return; }
    raid[i] = respec(r, cls, spec, how, was === 'tank' ? raid[m].max : r.max); Object.assign(raid[i], { spare: SPARE, was: raid[m].spec, wasCls: raid[m].cls }); /* for level.js: whose blows these are */ if (how === 'melee' || was === 'tank') { raid[i].at = beside(raid[m].at, side); raid[i].dead = undefined; }
    hits = hits.concat(hits.filter((h) => h[1] === m && h[8] !== 2).map((h) => [h[0] + .35 + .1 * (turns % 5), i, Math.round(h[2] * SPARE), h[3], h[4], h[5], h[6], h[7], 1])); changed.add(i); moved = true;
  };

  // ---- the healers: those who healed most stay ----
  { const l = others('healer').sort((a, b) => mended[b] - mended[a]), n = needs('healer', want.healers); for (const i of l.slice(n)) fight(i, 'healer');
    for (let k = l.length; k < n; k++) { const c = [...others('ranged'), ...others('melee')].filter((i) => !changed.has(i)).sort((a, b) => !!HEALS[raid[b].cls] - !!HEALS[raid[a].cls] || dealt[a] - dealt[b])[0]; if (c === undefined) break; const cls = HEALS[raid[c].cls] ? raid[c].cls : 'Priest'; drop(c); raid[c] = respec(raid[c], cls, HEALS[cls], 'healer', raid[c].max); changed.add(c); moved = true; } }

  // ---- the tanks: whoever had the boss longest stays ----
  const T = raid.map((_, i) => i).filter((i) => raid[i].role === 'tank' && i !== me).sort((a, b) => held[b] - held[a]), n = needs('tank', want.tanks), stay = T.slice(0, Math.max(role === 'tank' ? 0 : 1, n)), go = T.slice(stay.length);
  if (go.length && want.tanks) {
    const main = stay[0] ?? me, add = stay.at(-1) ?? me, gone = new Set(go), old = raid.map((r) => r.at), read = old.map(reader), grip = [];
    // Who has the boss when: where somebody else had it for a while, the one who stays stands there instead
    for (const h of hurt) if (h[5] === 0 && S[h[3]] === 'Melee' && (h[1] === main || gone.has(h[1]))) { const q = grip.at(-1); if (q && q.who === h[1]) { q.to = h[0]; q.n++; } else grip.push({ who: h[1], from: h[0], to: h[0], n: 1 }); }
    const spells = grip.filter((q) => q.who !== main && q.n > 2), over = (q, t, k) => Math.max(0, Math.min(1, (t - q.from + k) / k, (q.to + k - t) / k)), times = []; for (let t = Math.floor(old[main][0] ? old[main][0][0] : 0); t <= LEN + .5; t += .5) times.push(t);
    const track = spells.length ? times.map((t) => { const r = read[main](t).slice(); for (const q of spells) { const k = over(q, t, 3), o = k && read[q.who](t); if (k) { r[1] += (o[1] - r[1]) * k; r[2] += (o[2] - r[2]) * k; if (k > .5) r[3] = o[3]; } } return r; }) : old[main]; const keeper = reader(track);
    // An add that one of them held away from there is brought to the one who stays, and whoever fought beside it comes along
    const pulls = []; units.forEach((u, k) => { if (!k || !u.at.length) return; const l = hurt.filter((h) => h[5] === k && S[h[3]] === 'Melee' && gone.has(h[1])); if (l.length < 3) return; const who = l[l.length >> 1][1], from = l[0][0], to = l.at(-1)[0], at = reader(u.at), home = stay.length > 1 ? read[add] : keeper; pulls.push({ k, who, from, to, at, home }); });
    const way = (q, t) => { const w = over(q, t, 4), a = q.at(t), o = read[q.who](t), h = q.home(t); if (!w || near(a, o) > 14) return null; let ang = Math.atan2(a[2] - o[2], a[1] - o[1]); const d = Math.max(2.5, Math.min(6, near(a, o)));
      // beside whatever is on that tank already, so that they face the same way
      const b = P.units.map((u, k) => ({ u, k })).filter(({ u, k }) => k !== q.k && u.at.length && t >= u.from && t <= u.to && (!k || u.max > 60000)).map(({ u }) => reader(u.at)(t)).filter((p) => near(p, h) < 12)[0]; if (b) ang = Math.atan2(b[2] - h[2], b[1] - h[1]) + (q.k % 2 ? .8 : -.8); return { w, x: (h[1] + Math.cos(ang) * d - a[1]) * w, y: (h[2] + Math.sin(ang) * d - a[2]) * w, f: ang + Math.PI, a, h }; };
    const smooth = (rows) => { for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i], d = near(a, b), max = Math.max(.5, (b[0] - a[0]) * 11); if (d > max) { b[1] = a[1] + (b[1] - a[1]) * max / d; b[2] = a[2] + (b[2] - a[2]) * max / d; } } return rows; };
    if (pulls.length) {
      const ways = pulls.map((q) => { const m = new Map(); for (const t of times) { const w = t >= q.from - 4 && t <= q.to + 4 && way(q, t); if (w) m.set(t, w); } return m; });
      units = units.map((u, k) => { const j = pulls.findIndex((q) => q.k === k); if (j < 0) return u; const from = Math.ceil(u.at[0][0]), l = times.filter((t) => t >= from && t <= u.at.at(-1)[0]); return l.length ? { ...u, at: smooth([u.at[0].slice(), ...l.filter((t) => t > u.at[0][0]).map((t) => { const p = pulls[j].at(t).slice(), w = ways[j].get(t); if (w) { p[1] += w.x; p[2] += w.y; if (w.w > .6) p[3] = w.f; } return p; })]) } : u; });
      raid.forEach((r, i) => { if (r.role !== 'melee' && !gone.has(i) || i === me || !old[i].length) return; let any = false; const rows = times.filter((t) => t >= old[i][0][0]).map((t) => { const p = read[i](t).slice(); ways.forEach((m, j) => { const w = m.get(t); if (w && near(p, w.a) < 9 && near(p, boss(t)) > 7) { p[1] += w.x; p[2] += w.y; any = true; } }); return p; }); if (any) raid[i] = { ...raid[i], at: smooth(rows) }; });
    }
    raid[main] = { ...raid[main], at: track }; for (const i of go) fight(i, 'tank');
    // What adds did to the others comes on top of the boss for a tank alone, who keeps the cooldowns for it: some of it is taken off, and more where it would be over MOST a second.
    const extra = (h) => gone.has(h[1]) && forTanks(h) && h[5] !== 0 && add === main, bin = (t) => Math.floor(t / 10), own = {}, more = {}; for (const h of hurt) if (extra(h)) more[bin(h[0])] = (more[bin(h[0])] || 0) + h[2] * .6; else if (h[1] === main || gone.has(h[1]) && forTanks(h)) own[bin(h[0])] = (own[bin(h[0])] || 0) + h[2];
    const part = (h) => .6 * Math.min(1, Math.max(.1, (MOST * 10 - (own[bin(h[0])] || 0)) / more[bin(h[0])]));
    hurt = hurt.map((h) => (gone.has(h[1]) && forTanks(h) ? [h[0], h[5] === 0 ? main : add, extra(h) ? Math.round(h[2] * part(h)) : h[2], ...h.slice(3)] : h)); moved = true;
  }
  for (let k = T.length; k < n; k++) {
    const c = [...others('melee'), ...others('ranged')].filter((i) => !changed.has(i)).sort((a, b) => !!TANKS[raid[b].cls] - !!TANKS[raid[a].cls] || dealt[a] - dealt[b])[0], main = T[0] ?? (role === 'tank' ? me : undefined); if (c === undefined || main === undefined) break; const cls = TANKS[raid[c].cls] ? raid[c].cls : 'Warrior', r = respec(raid[c], cls, TANKS[cls], 'tank', raid[main].max);
    // stands beside the first, but stays with the boss when that one runs out with something
    const far = raid[main].at.map((q) => near(q, boss(q[0]))).sort((a, b) => a - b), usual = far[far.length >> 1] + 2; r.at = beside(raid[main].at, 3).map((q) => { const b = boss(q[0]), d = near(q, b), s = Math.min(1, usual / (d || 1)); return [q[0], b[1] + (q[1] - b[1]) * s, b[2] + (q[2] - b[2]) * s, ...q.slice(3)]; }); r.dead = undefined; raid[c] = r; changed.add(c); moved = true;
    // half the blows of a tank, and what their own damage was goes down to a third
    hits = hits.map((h) => (h[1] === c && h[8] !== 1 && h[8] !== 2 ? [...h.slice(0, 8), 2] : h)).concat(hits.filter((h) => h[1] === c && h[8] !== 2).map((h) => { const q = h.slice(0, 8); q[2] = Math.round(h[2] * .35); q[8] = 1; return q; })); hurt = hurt.map((h) => (h[1] === main && forTanks(h) && Math.floor(h[0] / TURN) % 2 ? [h[0], c, ...h.slice(2)] : h));
  }
  // How thin the healing is spread: 1 = as in the log, more = everybody waits longer for a heal (sim.js, healing.js)
  const had = raid.length && P.raid.filter((r) => r.role === 'healer').length, thin = want.healers && had ? Math.max(.6, Math.min(1.6, Math.sqrt(had / Math.max(1, of('healer').length)))) : 1;
  if (!moved && !changed.size) return { ...P, thin };
  // What the others pressed would tell the wrong spec, and so would their mana.
  return { ...P, thin, raid, units, hits: hits.sort((a, b) => a[0] - b[0]), heals, hurt, press: P.press.filter((q) => !changed.has(q[0])), power: raid.map((_, i) => (changed.has(i) ? null : (P.power || [])[i])) };
};
})(globalThis.GAME = globalThis.GAME || {});
