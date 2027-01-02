// The live grade by the damage meter: the site's own report on the spec (../sheets.js, ../lanes.js) on the fight so
// far. This file only writes down what the player does the way ../fights.js writes a log down; no rule of the
// grade is in here, so a finished fight gets what the site would give it. What differs from spec to spec comes from the spec's file (`grade`, specs.js). The coin burns while things go well.
(function (G) {
'use strict';
const R = REPLAY, { cl, lerp } = R, ME = 'You', guid = (i) => `Creature-0-${i}`;
// The grade says little in the first seconds: none is shown before SHOW, and up to FULL it is drawn towards a middling one.
const SHOW = 12, FULL = 45, MIDDLE = 78, EVERY = .5;
// Names a log has for them. Potions go by their number, since they share a cooldown.
const potion = (n) => WDW.potionSpells.find((id) => WDW.SPELLS[id][1] === n) || (n === 'Healing Potion' ? WDW.potionSpells.find((id) => /Healing Potion/.test(WDW.SPELLS[id][1])) : null);
// Bombs too: the report knows an explosive by its number (WDW.BLASTS).
const bomb = (n) => (G.ABILITIES[n] && G.ABILITIES[n].group === 'bomb' ? WDW.BLASTS.find((id) => WDW.SPELLS[id] && WDW.SPELLS[id][1] === n) : null);
const NEEDS = G.gradeNeeds; // boot.js has it, so that they can be fetched early

// ---- writing it down ----
G.record = (g) => {
  const now = () => g.t - g.zero, { F, me } = g, { units, raid } = F, white = raid.map((r) => r.role === 'tank' || r.role === 'melee'); let l;
  const stretch = (spans, t) => { const last = spans.at(-1); if (last && t - last[1] <= 4) last[1] = Math.max(last[1], t); else spans.push([t, t + .5]); };
  const fresh = () => { l = { casts: [], hits: [], auras: [], live: new Map(), gains: [], marks: [], tally: {}, dps: [], units: new Map(), spells: {}, at: 0, press: null, dead: null, healing: {}, over: {}, shields: {}, mended: {}, blows: [], kept: [], crits: [], ground: [], first: new Map(), gusts: [], help: [], helped: new Map() }; };
  const idOf = (name) => { const n = (G.spec.called || {})[name] || name, id = potion(n) || bomb(n) || n; l.spells[id] = WDW.SPELLS[id] && id !== n ? WDW.SPELLS[id][1] : n; return id; };
  const unit = (i) => { if (!l.units.has(i)) l.units.set(i, { guid: guid(i), name: units[i].name, max: g.plan.pool[i] || units[i].max || 1, damage: 0, hp: [], melee: [], shot: [], from: {}, seen: now() }); return l.units.get(i); };
  fresh();
  // What landed hardest, for the end's report: the best of every three seconds
  const blow = (name, n, big, on) => { const t = Math.max(0, now()), k = Math.floor(t / 3), b = l.blows[k]; if (!b || n > b.n) l.blows[k] = { t, name, n, big, on }; };
  // What a hit or a heal came from, as `landed` in ../fights.js has it: the first press still on its way, or the one that hit others just now. A tick belongs to the newest press on that target.
  const credit = (name, n, big, tick, on, heals) => {
    const mine = []; for (let i = l.casts.length - 1; i >= 0 && mine.length < 40; i--) { const c = l.casts[i]; if (!tick && g.now - c.now > WDW.FLIES) break; if (!c.failed && (c.name === name || WDW.comesOf(name, l.spells[c.spell]))) mine.push(c); } if (!mine.length) return;
    const at = (c) => heals ? c.aim : c.u; let c;
    if (tick) c = mine.find((q) => at(q) === on) || mine[0]; else { c = mine.find((q) => { const f = l.first.get(q); return f && g.now - f.t < .4 && !f.on.has(on); }) || mine.findLast((q) => !l.first.has(q)) || mine[0]; if (!l.first.has(c)) l.first.set(c, { t: g.now, on: new Set() }); const f = l.first.get(c); f.on.add(on); c.foes = f.on.size; if (big) { c.crit = Math.max(c.crit || 0, n); c.crits = (c.crits || 0) + 1; } }
    const q = tick ? 'ticked' : 'dealt', was = c[q] || [0, 0]; c[q] = [was[0] + n, was[1] + 1]; if (heals) c.healed = true;
  };
  // What hits an area, each time with all it did, as `burned` in ../fights.js has it.
  const laid = (spell, now) => { const q = { now, spell, last: now, hits: 0, crits: 0, amount: 0, foes: new Set() }; l.ground.push(q); return q; };
  const burned = (name, o) => { const span = WDW.GROUND[name]; if (!span) return; const q = l.ground.findLast((q) => q.spell === name && q.now <= g.now - span[0] && g.now - q.now < span[1]) || laid(name, g.now - Math.max(0, span[0])); q.hits++; q.first = q.first ?? g.now; q.last = g.now; q.amount += o.n; if (o.big) q.crits++; q.foes.add(guid(o.u)); };
  const hear = (kind, o) => {
    if (kind === 'reset') return fresh(); const t = now();
    if (kind === 'press') { const a = G.ABILITIES[o.name]; l.press = { now: g.now, who: ME, spell: idOf(o.name), on: o.u >= 0 ? guid(o.u) : '', energy: Math.round(o.energy), cap: g.most(o.kind), cost: o.cost, points: o.points, name: o.name, u: o.u, aim: o.on }; l.casts.push(l.press); if (a.ends) l.press.ends = true; if (WDW.GROUND[o.name]) laid(o.name, g.now);
      if (o.name === 'Death Mark') { const buffs = g.P.buffs, lit = !!buffs["Elune's Light"]; l.press.lit = lit; } }
    else if (kind === 'pressed') { const p = l.press; l.press = null; if (p && p.name === 'Death Mark') { const m = g.wounds[p.u].mark; if (m) l.marks.push({ now: p.now, who: ME, on: p.on, u: p.u, hits: [], n: p.points, ref: m, power: (m.cap / G.spec.SHARE[p.points] - (p.lit ? 190 : 0) - 2000) / .95 }); } }
    else if (kind === 'miss') { if (l.press && l.press.name === o.name) l.press.failed = true; }
    else if (kind === 'energy') l.gains.push({ who: ME, now: g.now, spell: l.press ? l.press.spell : 0, amount: o.n - o.over, over: o.over });
    else if (kind === 'healed') { credit(o.name, o.n, false, o.tick, o.i, true); const d = o.shield ? l.shields : l.healing, q = d[o.name] = d[o.name] || [0, 0, 0], w = o.i === me ? ME : raid[o.i].name, by = l.mended[w] = l.mended[w] || {}, m = by[o.name] = by[o.name] || [0, 0, 0]; q[0]++; q[1] += o.n; m[o.shield ? 2 : 0] += o.n; m[1] += o.over || 0; if (o.over) l.over[o.name] = (l.over[o.name] || 0) + o.over; if (!o.tick) blow(o.name, o.n, false, w); }
    else if (kind === 'hit') { const u = unit(o.u); credit(o.name, o.n, o.big, o.tick, o.u); burned(o.name, o); if (WDW.KEEP_HITS.test(o.name) && !(o.tick && o.name === 'Lacerate')) l.kept.push({ now: g.now, who: ME, spell: o.name, amount: o.n, crit: !!o.big }); if (o.big && o.tick && WDW.BLEED_TICKS[o.name]) l.crits.push({ now: g.now, who: ME, spell: o.name, on: guid(o.u), amount: o.n }); if (!o.tick && !o.extra) blow(o.name, o.n, o.big, units[o.u].name); u.damage += o.n; if (o.name === 'Melee' && !o.extra) { stretch(u.melee, t); stretch(u.from[ME] = u.from[ME] || [], t); }
      const d = l.tally[o.name] = l.tally[o.name] || [0, 0, 0]; d[0]++; d[1] += o.n; if (o.big) d[2]++; const s = Math.max(0, Math.floor(t)); l.dps[s] = (l.dps[s] || 0) + o.n;
      const m = l.marks.findLast((q) => q.u === o.u && q.landed === undefined); if (m) { if (o.name === 'Death Mark') { m.landed = g.now; m.amount = o.n; } else if (!o.extra) m.hits.push([t, o.name, o.n, o.big ? 1 : 0]); } }
  };
  // What an explosive did belongs to the last one of its name, as `blasted` in ../fights.js has it.
  const blasted = (name, put) => { const c = bomb(name) && l.casts.findLast((c) => c.name === name); if (c) put(c.blast = c.blast || { hits: [], not: [], self: 0 }); };
  g.hears.push(hear); g.hears.push((kind, o) => { if (kind === 'hit') { blasted(o.name, (b) => b.hits.push([units[o.u].name, o.n, o.big ? 1 : 0])); if (o.name === 'Windfury Totem') l.gusts.push(now()); } else if (kind === 'hurt') blasted(o.name, (b) => { b.self += Math.round(o.n); }); });
  // What the others bring, looked at every frame: on an enemy (g.given), or on the player (g.aided, [{ name, by }]; `by` = who of the raid). Each stretch of it is one entry, with the stacks it had.
  const help = (on, list, seen) => { for (const q of list) { const key = on + ' ' + q.name, n = q.n || 1; seen.add(key); let a = l.helped.get(key); if (!a) { a = { on, name: q.name, by: raid[q.by] ? q.by === me ? ME : raid[q.by].name : 'The raid', from: now(), steps: [] }; l.helped.set(key, a); l.help.push(a); } if (!a.steps.length || a.steps.at(-1)[1] !== n) a.steps.push([now(), n]); } };
  const helping = () => { const seen = new Set(), mine = (u, q) => Object.entries(BLEEDS).some(([k, n]) => { if (n !== q.name || !g.wounds[u][k]) return false; const a = l.live.get(k + u); if (a && q.n > (a.n || 1)) a.n = q.n; /* their Sunder goes on top of the raid's */ return true; }); if (!g.given.whole) for (const i of l.units.keys()) if (g.up(units[i]) || !i) help(guid(i), g.given(i).filter((q) => q.name !== 'Judgement of Wisdom' && !mine(i, q)), seen); if (g.aided && !g.P.dead) help(ME, g.aided(), seen); for (const [key, a] of l.helped) if (!seen.has(key)) { a.to = now(); l.helped.delete(key); } };
  // Buffs and debuffs are looked at every frame: a new one over a running one goes on as the same, as in a log.
  const keep = (key, name, on, q) => { const a = l.live.get(key); if (q) { if (a) a.ends = q.to - g.zero; else { const b = { on, by: ME, spell: idOf(name), from: now(), ends: q.to - g.zero }; l.live.set(key, b); l.auras.push(b); } if (q.stacks) { const s = l.live.get(key), n = s.steps = s.steps || []; if (!n.length || n.at(-1)[1] !== q.stacks) n.push([now(), q.stacks]); } } else if (a) { a.to = Math.min(now(), a.ends); l.live.delete(key); } };
  const own = G.spec.grade || { wounds: {}, gear: [] }, BLEEDS = own.wounds, WISE = !!G.spec.powers.mana; let had = new Set();
  const watch = () => {
    if (!g.fighting() && !g.over) return; g.wounds.forEach((w, u) => { for (const k in BLEEDS) if (w[k] || l.live.has(k + u)) keep(k + u, BLEEDS[k], guid(u), w[k]); if (WISE && (g.judged(u) || l.live.has('wise' + u))) keep('wise' + u, 'Judgement of Wisdom', guid(u), g.judged(u) ? { to: g.t + 20 } : null); });
    for (const n in g.P.buffs) { had.add(n); keep(n, n, ME, g.P.buffs[n]); } for (const n of had) if (!g.P.buffs[n]) keep(n, n, ME, null);
    if (g.P.dead && !l.dead) l.dead = { who: ME, t: g.t };
    if (!g.over) helping();
    // who else was near enough to swing at them: that is how a log tells when a boss could be reached
    const all = g.plan.hits, melee = F.D.spells.indexOf('Melee'); for (; l.at < all.length && all[l.at][0] <= g.t; l.at++) { const h = all[l.at], to = h.on ?? h[7] /* whom the game sent it at */; if (g.over || !units[to]) continue; const u = unit(to); if (h[6] === melee && white[h[1]]) { stretch(u.melee, h[0]); stretch(u.from[h[1]] = u.from[h[1]] || [], h[0]); } }
    // A dummy can be reached all the time, with nobody else there to show it.
    if (G.boss.endless && g.fighting()) for (const u of l.units.values()) stretch(u.melee, now());
    for (const [i, u] of l.units) { u.damage = g.dealt[i]; const last = u.hp.at(-1); if (!last || now() - last[0] >= 1) u.hp.push([now(), g.life(units[i])]); const up = g.up(units[i]); if (up && G.boss.turns) u.gone = undefined; /* its turn again */ if (i && !up && u.gone === undefined && u.seen < now() - 1) u.gone = now(); }
  };
  // The fight up to now, as ../fights.js would have it.
  const detail = () => {
    const won = g.over === 'won', T = Math.max(.1, won ? g.won : g.P.dead ? g.P.dead.t : g.time()), zero = g.now - now(), sofar = (n) => n - zero, cut = (spans) => spans.filter(([a]) => a < T).map(([a, b]) => [a, Math.min(b, T)]);
    const list = new Map(), foes = new Map(); for (const [i, u] of l.units) { const died = i ? u.gone : won ? T : undefined, x = { ...u, melee: cut(u.melee), from: Object.fromEntries(Object.entries(u.from).map(([k, s]) => [k, cut(s)])) }; if (died !== undefined) x.died = died; list.set(u.guid, x); foes.set(u.guid, { name: u.name, from: u.seen, to: died ?? T, ...(died === undefined ? {} : { died }) }); }
    // A mark still running is no dud, even with her out of reach: it isn't there until it has gone off.
    const open = new Set(l.marks.filter((m) => m.landed === undefined && m.ref.to - g.zero > T && !g.over).map((m) => m.now)), waits = (c) => c.name === 'Death Mark' && open.has(c.now);
    const x = { enc: G.boss.enc, seconds: T, kill: won, units: list, foes, spells: { ...l.spells, 1: 'Deepening Shadows' }, spec: { [ME]: G.spec.spec }, gear: { [ME]: own.gear || [] },
      casts: l.casts.filter((c) => !waits(c)).map((c) => ({ ...c, t: sofar(c.now), begun: sofar(c.now) })), marks: l.marks.filter((m) => !open.has(m.now)).map((m) => ({ ...m, t: sofar(m.now), landed: m.landed === undefined ? undefined : sofar(m.landed) })),
      hits: l.kept.map((h) => ({ ...h, t: sofar(h.now) })), crits: l.crits.map((h) => ({ ...h, t: sofar(h.now) })),
      ground: { [ME]: l.ground.map((q) => ({ ...q, t: sofar(q.now), last: sofar(q.last), first: q.first === undefined ? undefined : sofar(q.first) })).sort((a, b) => a.t - b.t) },
      gains: l.gains.map((q) => ({ ...q, t: sofar(q.now) })), auras: [...l.auras.map((a) => ({ on: a.on, by: a.by, spell: a.spell, from: a.from, to: Math.min(T, a.to ?? a.ends), steps: a.steps || [[a.from, a.n || 1]] })), ...(g.plan.nights || []).filter((q) => q.t < T).map((q) => ({ on: ME, by: guid(0), spell: 1, from: q.t, to: Math.min(q.e, T), steps: [[q.t, 1]] }))].filter((a) => a.from < T),
      effects: G.spec.cls === 'Mage' ? undefined : G.EFFECTS, tally: { [ME]: { damage: l.tally } }, dps: { [ME]: l.dps }, deaths: l.dead && l.dead.t < T ? [l.dead] : [] };
    // what the raid keeps on the enemies from the first second on (g.given), but for the player's own Judgement of Wisdom above
    if (g.given.whole) for (const i of l.units.keys()) for (const q of g.given(i)) if (q.name !== 'Judgement of Wisdom') { const id = idOf(q.name); x.spells[id] = l.spells[id]; x.auras.push({ on: guid(i), by: 'The raid', spell: id, from: 0, to: T, steps: [[0, q.n || 1]] }); }
    x.gusts = l.gusts.map((t) => [t, ME]); if (own.detail) own.detail(x, l);
    // Totems reach the whole raid: Windfury counts for it, the others stand as totems do in a log. A shaman's own file (shaman.js) has the Windfury of the others already.
    for (const a of l.help) { const to = Math.min(T, a.to ?? T), from = Math.max(0, a.from); if (to <= from) continue; if (/^(Strength of Earth|Grace of Air) Totem$/.test(a.name)) (x.totems = x.totems || []).push({ who: a.by, name: a.name, spell: a.name, slot: /^S/.test(a.name) ? 'Earth' : 'Air', t: a.from < .5 ? -5 : a.from, to, why: 'the fight ended', moved: [] });
      else if (a.name !== 'Windfury Totem' || G.spec.cls !== 'Shaman') { const id = idOf(a.name); x.spells[id] = l.spells[id]; x.auras.push({ on: a.name === 'Windfury Totem' ? 'raid' : a.on, by: a.by, spell: id, from, to, steps: a.steps.filter(([t]) => t < to) }); } }
    return WDW.wholeDetail(x);
  };
  // The same with what the live grade has no need of: whom they healed and with what, and their hardest hits.
  const report = () => { const x = detail(), T = x.seconds; Object.assign(x.tally[ME], { healing: l.healing, over: l.over, shields: l.shields, mended: l.mended }); return { detail: x, blows: l.blows.filter((b) => b && b.t <= T) }; };
  return { watch, detail, report, get dps() { return l.dps; }, get tally() { return l.tally; } };
};

// ---- the grade ----
G.graded = (detail) => {
  const sheet = WDW.sheetFor(G.spec.cls, G.spec.spec), KIT = G.spec.grade.kit || new Set(); WDW.markCuts([{ detail }]); const whole = WDW.grade(sheet, detail, ME, KIT); if (whole) return whole;
  // Too short for the site: the same marks, added up the same way.
  const look = WDW.look(detail, ME), within = look.spans; if (!WDW.spans.length(within)) return null; let sum = 0, of = 0;
  for (const m of sheet.marks) { const got = m.get(look, within, KIT); if (got === null || got === undefined) continue; const q = typeof got === 'object' ? got : { value: got }, w = q.weight ?? m.weight; if (q.value === null || Number.isNaN(q.value)) continue; sum += w * cl((q.value - m.zero) / (m.full - m.zero)); of += w; }
  return of ? { score: sum / of * 100, short: true } : null;
};

G.grade = (g) => {
  WDW.readyAt = WDW.readyAt || (() => null); // flasks, food and enchants aren't part of the game, so its points for them are left out
  const awards = G.awards(g); if (!G.spec.grade) return { update() { awards.update(); }, follow: () => awards.update(), verdict: () => null, awards: () => awards.list(), score: () => null, last: () => null, heat: () => 0 };
  // How the player dealt with mechanics isn't in it: that has a grade of its own (avoid.js).
  const graded = () => { const l = G.graded(book.detail()); if (!l) return l; const own = g.tank ? g.tank.grade() : null /* a tank's own part: who had the boss and what his cones did to the raid */, score = own === null ? l.score : l.score * .65 + own * 35; return { ...l, plain: l.score, score, letter: WDW.letter(score) }; };
  const { raid, me } = { raid: g.F.raid, me: g.me }, book = G.record(g), stage = document.getElementById('hud'), el = (tag, into, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; into.append(e); return e; };
  const fire = el('canvas', stage), box = el('div', stage), coin = el('div', box, 'badge'), letter = el('b', coin), points = el('span', coin); fire.id = 'gradefire'; box.id = 'grade'; box.setAttribute('role', 'img'); const c = fire.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let past = [], kept = null, went = []; // the grade over time, [[t, score]], and where the player came back to with a rewind
  let next = 0, want = null, score = null, on = '', heat = 0, last = null, turned = 0; const X = {};
  const wipe = () => { past = []; went = []; next = 0; want = score = last = null; on = ''; heat = 0; letter.textContent = '–'; points.textContent = ''; coin.className = 'badge'; coin.style.setProperty('--score', 0); }; let held = false; wipe();
  // Between two fights at the dummies the last one's grade stands still.
  g.hears.push((k) => { if (k === 'reset') { held = false; wipe(); } if (k === 'again') held = true; if (k === 'rest') { try { last = graded() || last; } catch (e) { console.error(e); } if (last && !last.short && g.time() >= SHOW) want = last.score; if (want !== null) { score = want; on = ''; past = past.filter(([t]) => t < g.time()); past.push([g.time(), want]); } } });
  // Damage a second over the last six, against the player's own average and the others' over the whole fight.
  const others = raid.map((r, i) => (i !== me && (r.role === 'melee' || r.role === 'ranged') ? i : -1)).filter((i) => i >= 0), usual = others.reduce((s, i) => s + g.plan.hits.reduce((n, h) => n + (h[1] === i && h[0] < g.plan.len ? h[2] : 0), 0), 0) / (others.length || 1) / g.plan.len;
  const HOT = G.HOT = { own: 1.35, all: 1.45, out: .86 }; let lit = false;
  const burst = () => { if (G.spec.grade.burst) return g.over ? 0 : G.spec.grade.burst(g); const t = g.time(), l = book.dps; if (held || t < 6 || g.over) return 0; let n = 0; const s = Math.floor(t); for (let i = s - 6; i < s; i++) n += l[i] || 0; return Math.min(n / 6 / (g.done[me] / t * HOT.own || 1), n / 6 / (usual * HOT.all || 1)); };
  X.score = () => last && last.score; X.last = () => last; X.heat = () => heat;
  function place() { const m = document.getElementById('meter').getBoundingClientRect(), S = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1, k = Math.max(76, 112 * S), x = m.left + k * .5 + 10, y = m.top - k * .5 - 12 * S - 6; box.style.cssText = `left:${x - k / 2}px;top:${y - k / 2}px;--size:${k}px`; const w = k * 2.2, d = Math.min(devicePixelRatio, 2); fire.style.cssText = `left:${x - w / 2}px;top:${y - w * .6}px;width:${w}px;height:${w}px`; if (fire.width !== Math.round(w * d)) fire.width = fire.height = Math.round(w * d); document.getElementById('tags').style.cssText = `left:${x + k / 2 + 12}px;bottom:${innerHeight - m.top + 12 * S + 6}px`; X.k = k; X.w = w; X.d = d; }
  X.update = (dt) => {
    if (!X.k || (X.n = (X.n || 0) + 1) % 30 === 0) place(); if (!held) { book.watch(); awards.update(); }
    if (!held && g.now >= next && g.fighting() && g.time() > 3 && !X.done && !(g.P.dead && X.fell)) { X.fell = !!g.P.dead; next = g.now + EVERY; try { last = graded() || last; } catch (e) { console.error(e); next = 1e9; } if (last && g.time() >= SHOW) want = last.short ? lerp(MIDDLE, last.score, cl(g.time() / FULL)) : last.score; while (past.length && past.at(-1)[0] >= g.time()) past.pop(); if (last && g.time() >= SHOW) past.push([g.time(), want]); }
    if (g.over && !X.done) { X.done = true; const l = graded(); if (l) { last = l; if (g.t >= SHOW) { want = score = l.score; past.push([g.P.dead ? g.P.dead.t : g.won || g.t, want]); } } else want = null; } if (!g.over) X.done = false;
    if (want !== null) { score = score === null ? want : lerp(score, want, 1 - Math.exp(-dt / 1.2)); if (Math.abs(score - want) < .05) score = want; }
    if (score !== null) { const q = WDW.letter(score), edge = WDW.LETTERS.find((x) => x[1] === (q < on || q === 'S' ? q : on)) || [0]; // near an edge it keeps the letter it has
      if (!on || g.over || q !== on && Math.abs(score - edge[0]) > .9) { if (q !== on) { const up = on && WDW.LETTERS.findIndex((x) => x[1] === q) < WDW.LETTERS.findIndex((x) => x[1] === on); on = q; coin.className = 'badge q-' + q; letter.textContent = q; if (!still.matches) box.animate([{ transform: 'rotateY(0) scale(1)' }, { transform: `rotateY(180deg) scale(${up ? 1.3 : .9})` }, { transform: 'rotateY(360deg) scale(1)' }], { duration: 620, easing: 'ease-out' }); } }
      const n = String(Math.round(score)); if (points.textContent !== n) { points.textContent = n; box.setAttribute('aria-label', `Grade ${on}, ${n} out of 100`); } coin.style.setProperty('--score', score.toFixed(1)); }
    // S burns low all the time, a burst burns high whatever the grade
    const b = burst(); lit = b >= (lit ? HOT.out : 1); const hot = g.P.dead ? 0 : Math.max(lit ? cl(.6 + (b - 1) * .9, .5, 1) : 0, on === 'S' && !g.over ? .38 : 0); heat += (hot - heat) * (1 - Math.exp(-dt * (hot > heat ? 5 : 2.2))); if (heat < .02 && !hot) heat = 0; flames();
  };
  // ---- the flames: three flat layers of tongues round the coin, all leaning up ----
  const LAYERS = [['#e2321c', 1, 0], ['#ff7d1a', .72, 5.3], ['#ffd84a', .42, 9.1]], { hash } = g.F; let drew = false;
  function flames() {
    if (!heat && !drew) return; drew = heat > 0; const { w, d, k } = X, t = still.matches ? 0 : g.now, r = k / 2, x0 = w / 2, y0 = w * .6; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, w); if (!heat) return;
    const glow = c.createRadialGradient(x0, y0 - r * .3, r * .7, x0, y0 - r * .3, w / 2); glow.addColorStop(0, '#ff7a1e'); glow.addColorStop(1, '#ff5a1400'); c.globalAlpha = .5 * heat; c.fillStyle = glow; c.fillRect(0, 0, w, w);
    const N = 22, high = r * (.55 + 1.15 * heat);
    for (const [col, s, seed] of LAYERS) { c.globalAlpha = Math.min(1, heat * 2.6) * .95; c.fillStyle = col; c.beginPath(); c.arc(x0, y0, r + 5 * s, 0, 7); c.fill();
      for (let j = 0; j < N; j++) { const a = -Math.PI / 2 + (j + .5) / N * Math.PI * 2, up = (1 - Math.sin(a)) / 2, p = hash(j * 3.7 + seed), q = hash(j * 1.9 + seed + 4), wave = .55 + .3 * Math.sin(t * (5 + p * 4) + p * 40) + .2 * Math.sin(t * (11 + q * 5) + q * 30), h = high * s * (.24 + .95 * up ** 1.6) * wave * (.7 + .5 * q), g0 = .2, bx = Math.cos(a), by = Math.sin(a), tx = x0 + bx * (r + h * .35) + Math.sin(t * 3.1 + j) * 3 * s, ty = y0 + by * (r + h * .3) - h * .75;
        c.beginPath(); c.moveTo(x0 + Math.cos(a - g0) * r, y0 + Math.sin(a - g0) * r); c.quadraticCurveTo(x0 + Math.cos(a - g0 * .7) * (r + h * .4), y0 + Math.sin(a - g0 * .7) * (r + h * .4), tx, ty); c.quadraticCurveTo(x0 + Math.cos(a + g0 * .7) * (r + h * .4), y0 + Math.sin(a + g0 * .7) * (r + h * .4), x0 + Math.cos(a + g0) * r, y0 + Math.sin(a + g0) * r); c.fill(); } }
    if (!still.matches) { c.fillStyle = '#ffe9a0'; for (let j = 0; j < 12; j++) { const life = .8 + hash(j) * .7, q = t / life + hash(j + .4), n = Math.floor(q), u = q - n, s = (1.4 + 2 * hash(j + n)) * (1 - u); c.globalAlpha = heat * (1 - u); c.fillRect(x0 + (hash(j * 7 + n) - .5) * r * 1.8 + Math.sin(u * 7 + j) * 6, y0 - r * .7 - u * r * (.6 + .5 * hash(j + 2)) - high * .3, s, s); } } c.globalAlpha = 1;
  }
  // For the end of a fight: the grade and what cost it the most, in the site's own words.
  X.verdict = () => (last && !last.short ? { letter: last.letter, score: Math.round(last.score), tips: [...(g.tank ? g.tank.tips() : []), ...last.marks.filter((m) => m.lost >= 2 && m.fix).sort((a, b) => b.lost - a.lost).slice(0, 2).map((m) => m.fix(m))].slice(0, 3) } : null);
  // A rewind starts the fight again and plays it up to where it goes back to: what was before that is kept.
  X.from = () => { kept = { past, went }; };
  X.back = () => { if (kept) { past = kept.past.filter(([t]) => t < g.time()); went = [...kept.went.filter((t) => t < g.time()), g.time()].filter((t) => t > 0 && g.fighting()); } };
  X.report = () => ({ ...book.report(), past, went, events: awards.events(), named: awards.list(), handled: awards.handled(), tips: g.tank ? g.tank.tips() : [] });
  X.handled = () => awards.handled();
  // What the coin shows, also of a fight too short for the site's own grade
  X.shown = () => (want === null || !last ? null : { letter: WDW.letter(want), score: Math.round(want), short: !!last.short });
  // What did how much, most first: [name, sum]
  X.shares = () => Object.entries(book.tally).map(([k, q]) => [k, q[1]]).sort((a, b) => b[1] - a[1]);
  X.follow = () => { if (held) return; book.watch(); awards.update(); }; // only writes down, for rewind.js
  X.awards = () => awards.list(); addEventListener('resize', () => { X.k = 0; }); X.book = book; return X;
};
})(globalThis.GAME);
