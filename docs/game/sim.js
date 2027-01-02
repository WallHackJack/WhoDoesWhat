// The fight itself: the player, the boss's mechanics, the teammates. No drawing here (view.js, hud.js).
// The boss goes through the log's fight on the log's clock; what hits whom is worked out live. What one boss does is in a file of its own (sonya.js, chillhowl.js), and so is what one class does (rogue.js; specs.js says what such a file has).
(function (G) {
'use strict';
const R = REPLAY, { cl, ease, lerp } = R, PI = Math.PI, TAU = PI * 2, any = (l) => l[Math.random() * l.length | 0], off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const RUN = 7;
// Healers gave whoever had been hit some 100 to 350 health a second.

G.sim = (plan, how) => {
  const F = R.fight, { units, raid, D } = F, me = plan.me, boss = units[0];
  const LEAD = G.boss.lead ?? 3, B = G.boss, first = B.first || 0, REACH = B.reach, baseActs = units.map((u) => u.acts.slice());
  let b = null, s = null, walk = null /* how the teammates get about: steps.js */; // the boss's own side of the fight and the spec's, each from its file
  const S = G.spec, START = Math.max(S.near || 6, B.start || 0) /* a big one can't be begun at from inside it */, powers = Object.entries(S.powers);
  const g = { plan, how, F, me, hears: [], mender: S.role === 'healer' }, hear = (kind, o) => { for (const f of g.hears) f(kind, o); }; // what grade.js and mark.js follow the player by
  // How the raid plays, for every boss's file: g.flawless (nobody else makes a mistake), g.random (the game picks the targets, not the log), g.slips (they make mistakes of their own: slips.js; 0 if not), g.astray (mistakes are made by luck, not at the log's times), g.calm (flawless, random or slips: they do what is right here, not what the log did), g.lucky (parse mode: the game picks, and never the player but for what helps them; then g.random is on too). Ask when it matters and keep none of it, as it can be changed in the middle of a fight:
  // g.change({ mates, aims, parse, gear }), any of them. rewind.js writes it down like a press. A fight with two sorts of gear or luck sets no record (P.switched).
  const plays = () => { g.flawless = how.mates === 'flawless'; g.lucky = how.aims === 'lucky'; g.random = g.lucky || how.aims === 'random'; g.slips = G.slipping(how.mates); g.astray = !g.flawless && (g.random || !!g.slips); g.calm = g.flawless || g.random || !!g.slips; }; plays();
  g.change = (o) => { const f = (q) => q.gear && q.gear.f || 1, was = { ...how }; Object.assign(how, o); plays(); if (g.P && g.t > 0 && !B.endless && ((was.aims === 'lucky') !== g.lucky || Math.abs(f(was) - f(how)) > .001)) g.P.switched = true; if (plan.tune) plan.tune(how.parse, g); if (g.H && (was.mates !== how.mates || was.aims !== how.aims)) g.H.settle(); };
  // Something a boss put on the player, and bad luck, for awards.js; what `o` can say is in sonya.js.
  g.asked = (name, o = {}) => { if (!g.P.dead) hear('asked', { name, ...o }); }; g.unlucky = (name, line, title) => { if (!g.P.dead) hear('unlucky', { name, line, title }); };
  // When the fight is on and for how long. Against a boss it runs from 0 to its end; where one fight comes after another on the same clock (dummies.js) the boss's file puts its own in, and g.zero is when this one began.
  g.zero = 0; g.fighting = () => g.t >= 0; g.time = () => (g.over === 'won' ? g.won : g.over === 'lost' ? g.lostAt : g.t); g.begin = () => { g.t = 0; };
  let hitAt = 0;
  const say = (s, cost) => { g.error = { s, cost, at: performance.now() }; }, went = (name, no) => { if (no) for (let i = g.went.length - 1; i >= 0; i--) { const q = g.went[i]; if (q.name !== name) continue; if (!q.no || g.now - q.at > 4) break; q.no = no; q.at = q.again = g.now; return; } /* failing again shakes the crossed-out icon already there */ g.went.push({ name, no, at: g.now }); if (g.went.length > 8) g.went.shift(); }, alive = (i) => !g.mates[i].dead, tell = (o) => { if (o.me && g.P && g.P.dead) return; o.at = g.now; g.floats.push(o); if (g.floats.length > 80) g.floats.shift(); if (o.mate !== undefined && o.n > 0 && !o.heal && !g.H) hear('struck', { i: o.mate, n: o.n, name: o.name }); /* a raider was hit: tally.js */ };
  const pos = (i) => (i === me ? g.P : g.mates[i]);
  // Who has the boss, for every boss's file. With a tank to play that is tank.js' to say, else it is the log's first tank who lives.
  g.tank = null; g.tanks = () => raid.map((_, i) => i).filter((i) => raid[i].role === 'tank' && (i === me ? !g.P.dead : !g.mates[i].dead)); g.holder = (u) => (g.tank ? g.tank.holder(u) : g.threat ? g.threat.holder() : g.tanks()[0] ?? -1); g.base = (t, u = 0) => (g.tank ? g.tank.base(u, t) : F.at(units[u].g, t));

  // The run in: the boss's own march(), or the one all others have (rollout.js); worked out at the first try, the same at each.
  const rolls = LEAD >= 2 && G.rollout; let rolled = null, pack = null /* who runs in beside the player */;
  g.reset = () => {
    hitAt = 0; g.t = -LEAD; g.now = 0; g.over = null; g.floats = []; g.went = []; g.error = null; g.fx = []; g.dealt = units.map(() => 0); g.done = raid.map(() => 0); g.wounds = units.map(() => ({}));
    units.forEach((u, i) => { u.acts = baseActs[i].slice(); }); boss.dies = 1e9;
    g.mates = raid.map((r, i) => { const p = b.whence && !rolled ? b.whence(i, -LEAD) : F.at(r.g, 0); return { i, x: p.x, z: p.z, ox: 0, oz: 0, f: p.f, d: 0, v: 0, hp: 1, hurt: 0, dead: null, last: -9, next: 9, root: -99, fly: null, melee: r.role === 'tank' || r.role === 'melee' }; });
    // the player starts where the one they stand in for did, but close enough to her to open right away
    const w = F.at(raid[me].g, -1), o = F.at(units[first].g, 0); let dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz) || 1; dx *= START / d; dz *= START / d; let x = o.x + dx, z = o.z + dz; [x, z] = b.keep(x, z, 3.5); const w0 = b.march && !rolled && b.march(-LEAD); if (w0) ({ x, z } = w0);
    g.P = { x, z, y: 0, vy: 0, f: w0 ? w0.f : Math.atan2(-(o.z - z), o.x - x), d: 0, v: 0, hp: S.hp, max: S.hp, combo: 0, comboOn: -1, buffs: {}, ills: {}, cds: {}, gcd: -99, stealth: false, hidden: 0, foe: first, auto: false, mh: 0, oh: 0, last: -9, used: {}, pushed: null, safe: -99, root: -99, dead: null, air: false };
    g.P.sure = g.P.helped = !!g.surely; // Always Crit stays on from one try to the next (boot.js)
    // Combo points belong to one enemy (combo of them on units[comboOn]): on any other one there are none, and they are gone only once something makes a point there. P.points = those on the target.
    Object.defineProperty(g.P, 'points', { get() { return this.comboOn === this.foe ? this.combo : 0; }, set(n) { if (n || this.comboOn === this.foe) { this.combo = n; this.comboOn = this.foe; } } });
    for (const [k, q] of powers) g.P[k] = q.start; if (s.reset) s.reset(g.P);
    for (const u of units) if (u.live) Object.assign(u, { from: 1e9, dies: 1e9, show: [1e9, 1e9], acts: [], spot: null });
    if (g.tank) g.tank.reset(); dare.reset(); trips.reset(); b.reset();
    if (rolls && (rolled || !b.march)) { if (!rolled) { rolled = G.rollout(g, b, LEAD, first, { x, z }); b.march = rolled.march; b.whence = rolled.whence; pack = rolled.pack; } Object.assign(g.P, rolled.march(-LEAD)); for (const m of g.mates) { const p = rolled.whence(m.i, -LEAD); m.x = p.x; m.z = p.z; m.f = p.f; } g.P.y = G.ground(g.P.x, g.P.z); }
    else if (b.march && b.whence) { if (!pack) { const own = b.whence; pack = G.pack(g, b, LEAD, b.march, (i) => F.at(raid[i].g, 0)); b.whence = (i, t) => (pack.has(i) ? { ...own(i, t), ...pack.at(i, t) } : own(i, t)); } for (const i of pack.who) { const m = g.mates[i], p = pack.at(i, -LEAD); m.x = p.x; m.z = p.z; m.f = p.f; } }
    g.queued = null; g.shake = null; g.boss = bossAt(b.march ? -LEAD : -1); hear(b.again && b.again() ? 'again' : 'reset');
  };

  // ---- where the boss is ----
  const bossAt = (t) => { const p = g.base(t); p.seen = F.seen(boss, t); return g.tank ? g.tank.settle(b.where(t, p)) : b.where(t, p); };

  g.state = (u, t) => (u.spot ? u.spot : u.i ? Object.assign(F.at(u.g, t), { seen: 1 }) : g.boss);
  g.up = (u, t = g.t) => (u.i === 0 ? g.over !== 'won' && !b.away(t) && g.boss.seen > .5 : F.here(u, t) && t >= u.from && (u.live ? t < u.dies : b.up(u, t)));
  g.foes = () => units.filter((u) => u.model && !u.hide && !b.minor(u) && g.up(u));
  g.life = (u) => b.life && !u.live ? b.life(u) : cl(1 - g.dealt[u.i] / (plan.pool[u.i] || 1), u.i ? .01 : 0, 1);

  // ---- adds that live and die by what happens here, not by the log (`live: true` in D.units) ----
  g.spawn = (u, spot) => { const t = g.t, m = R.models[u.model]; if (g.P.comboOn === u.i) g.P.combo = 0; g.dealt[u.i] = 0; g.wounds[u.i] = {}; u.spot = { f: 0, v: 0, d: 0, h: 1, seen: 1, ...spot }; Object.assign(u, { from: t, dies: 1e9, show: [t, 1e9], acts: m && m.acts.rise ? [{ act: 'rise', t }] : [] }); return u; };
  g.slay = (u, t = g.t) => { if (t < u.from || u.dies <= t) return; const m = R.models[u.model]; u.dies = t; u.show[1] = t + 1.6; u.spot.v = 0; g.wounds[u.i] = {}; if (m && m.acts.die) u.acts.push({ act: 'die', t, w: [0, 99] }); };
  // Damage to an enemy, whoever did it. An add whose health is gone dies of it.
  const harmed = (u, n) => { g.dealt[u] += n; const w = units[u]; if (w.live && g.dealt[u] >= plan.pool[u] && g.up(w)) { g.slay(w); if (b.fell) b.fell(w, g.t); } };

  // ---- damage by the player ----
  const help = G.support(g, { raid, me, units }, !!B.endless); g.aided = help.aided; g.helps = help.helps; g.windfury = help.windfury; g.share = help.share; // what the others of the raid do for it (support.js)
  const crit = (name) => s.crit(name), might = (name) => (s.might ? s.might(name) : 1), roll = () => .9 + Math.random() * .2;
  const worn = G.gear.by(how, g); // whose gear the player wears (wearer.js)
  const deal = (u, n, name, { big = false, tick = false, extra = false } = {}) => {
    n = Math.round(n * b.takes(u) * help.share(u, name, tick) * worn(name)); if (n < 1 || units[u].live && !g.up(units[u])) return; if (b.starts && !g.fighting()) g.begin();
    g.done[me] += n;
    tell({ u, n, name, big, tick, mine: true }); hear('hit', { u, n, name, big, tick, extra }); if (big && !tick) delete g.P.buffs['Analyzing Weaknesses']; if (!tick && !extra && S.powers.mana && g.judged(u) && Math.random() < WISDOM.often) g.P.mana = Math.min(g.most('mana'), g.P.mana + WISDOM.mana); if (g.tank) g.tank.mine(u, n); harmed(u, n);
  };
  // Judgement of Wisdom is on a boss from a few seconds in, for as long as a paladin of the raid lives: about every other direct hit gives mana back.
  const paladins = raid.map((r, i) => i).filter((i) => i !== me && raid[i].cls === 'Paladin'), WISDOM = { often: .5, mana: 59, from: 3 }; // 48% to 54% of the hits in two evenings' logs, nothing for damage over time
  g.judged = (u) => (b.given ? b.given(u).some((q) => q.name === 'Judgement of Wisdom') : g.t > WISDOM.from && (!u || !!units[u].main) && paladins.some((i) => !g.mates[i].dead));
  // The raid's own debuffs on an enemy, [{ name, n }]: for the target's frame and the grade. Judgement of Wisdom is counted here, the rest in support.js.
  g.given = (u) => { const own = b.given ? b.given(u) : [], l = help.given(u); return own.concat(l.filter((q) => (q.name !== 'Judgement of Wisdom' || !b.given && g.judged(u)) && !own.some((o) => o.name === q.name))); };
  const miss = (u, name, how) => { tell({ u, word: how, name, mine: true }); hear('miss', { u, name, how }); };
  const behind = (u) => { const b = g.state(units[u], g.t); return off(Math.atan2(-(g.P.z - b.z), g.P.x - b.x), b.f) > PI / 2; }, facing = (u) => { const b = g.state(units[u], g.t); return !u && B.wade && Math.hypot(b.x - g.P.x, b.z - g.P.z) < B.wade /* inside it, it is on every side */ || off(Math.atan2(-(b.z - g.P.z), b.x - g.P.x), g.P.f) < PI / 2; };
  // How a blow of a spec that says so (slips) fails: '' = it lands. Only one from the front can be parried.
  const slip = (u, name) => { const q = s.slips && s.slips(name); if (!q) return ''; const r = Math.random(); return r < q.miss ? 'Miss' : r < q.miss + q.dodge ? 'Dodge' : r < q.miss + q.dodge + q.parry && !behind(u) ? 'Parry' : ''; };
  const far = (u) => { const b = g.state(units[u], g.t); return Math.hypot(b.x - g.P.x, b.z - g.P.z); };
  // How near one has to be: a boss's size counts, an add has its own (b.size). What hangs in the air (b.high) is out of reach of weapons.
  const wide = (u) => (b.size ? b.size(units[u]) : REACH), high = (u) => !!b.high && b.high(units[u], g.t), arm = (u) => (high(u) ? -1 : wide(u));
  g.reach = (a, u = g.P.foe) => (u < 0 ? REACH : a.far && a.far > 5 ? a.far + wide(u) - 5 : arm(u)); g.far = far; g.high = high;
  // Running in fear for `len` seconds: no key and no ability works (but one with `fearless`), unless the spec can't be frightened just now.
  g.fear = (len, by, art) => { const P = g.P, t = g.t; if (P.dead || g.over) return false; if (s.fearless && s.fearless()) { tell({ me: true, word: 'Immune', name: by }); return false; } P.fled = t + len; P.flee = null; P.run = null; P.stealth = false; g.queued = null; P.fright = art; P.ills[by] = { from: t, to: t + len, art }; tell({ me: true, word: 'Feared', name: by, big: true }); return true; };
  const act = () => { g.P.last = g.t; };
  Object.assign(g, {
    land(name) { const u = g.P.foe; act(); const how = slip(u, name) || (!s.slips || !s.slips(name)) && Math.random() < .03 && (Math.random() < .5 ? 'Miss' : 'Dodge'); if (how) { miss(u, name, how); if (s.missed) s.missed(name, g.paid); return false; } return true; },
    strike(name, n, o = {}) { const u = o.on ?? g.P.foe; act(); if (!o.sure && !g.land(name)) return false; const big = Math.random() < crit(name); deal(u, n * might(name) * roll() * (big ? o.times || 2 : 1), name, { big }); if (s.landed) s.landed(u, name, o); return true; },
    bleed(key, name, len, every, n) { g.wounds[g.P.foe][key] = { name, from: g.t, to: g.t + len + .05, next: g.t + every, every, n: n * might(name) }; },
    dot(key, name, len, every, n, o = {}) { g.bleed(key, name, len, every, n); Object.assign(g.wounds[g.P.foe][key], { own: true, crit: o.crit, times: o.times || 2 }); return g.wounds[g.P.foe][key]; },
    mark(key, len) { g.wounds[g.P.foe][key] = { from: g.t, to: g.t + len }; },
    gain(n) { g.P.points = Math.min(5, g.P.points + n); }, energy(n) { g.give('energy', n); }, give(kind, n) { const max = g.most(kind); hear('energy', { kind, n, over: Math.max(0, g.P[kind] + n - max) }); g.P[kind] = cl(g.P[kind] + n, 0, max); },
    buff(name, len, n) { g.P.buffs[name] = { from: g.t, to: g.t + len }; if (n) g.P.buffs[name].n = n; }, heal(n, name = '', by = '') { if (g.P.dead) return; const was = g.P.hp; g.P.hp = Math.min(g.P.max, g.P.hp + n); tell({ me: true, n: Math.round(n), heal: true }); if (g.P.hp > was) hear('heal', { n: g.P.hp - was, name, by }); },
    hide(name, len) { g.queued = null; /* a press that was still waiting must not break it */ g.P.stealth = name; g.P.hidden = g.t + len; g.P.auto = false; }, show() { g.P.stealth = false; },
    free() { g.P.root = -99; delete g.P.ills['Trap of Night']; }, act, crit, might, here: (u) => units[u] && (u === 0 ? !g.over : units[u].live ? g.up(units[u]) : F.here(units[u], g.t)),
  });
  // A boss can make the player quicker (b.hurry() = 1.3: by 30%): casts, swings and the wait after a spell, which gets no shorter than a second; blows and shots keep theirs. And it can make everything free (b.free()).
  g.hurry = () => (b.hurry ? b.hurry() : 1); g.swift = () => (g.P.buffs['Juju Flurry'] ? 1.03 : 1); /* weapon swings alone */ g.gratis = () => !!(b.free && b.free());
  // The resource the big bar shows, what an ability costs of which, and how much of one fits
  g.main = () => (typeof S.power === 'function' ? S.power(g.P) : S.power); g.kind = (a) => a.power || g.main(); g.most = (k) => (typeof S.powers[k].max === 'function' ? S.powers[k].max(g.P) : S.powers[k].max) + (k === 'mana' && g.P.buffs['Juju Guile'] ? 450 : 0);
  const lacks = (a) => g.cost(a) > g.P[g.kind(a)], GCD = g.gcd = () => { const n = (S.gcd || 1.5) / (s.haste ? s.haste() : 1), q = S.cls !== 'Hunter' && g.main() === 'mana' ? g.hurry() : 1; return q > 1 ? Math.min(n, Math.max(1, n / q)) : n; };
  // Why something can't be pressed now, or ''
  // The player is still being run into the room (b.march): no step of their own yet, nothing on an enemy yet.
  g.marching = () => !!b.march && g.t < 0 && !g.over;
  g.why = (a, on) => {
    const P = g.P, t = g.t, w = P.foe >= 0 && units[P.foe]; if (P.dead) return 'You are dead'; if (a.foe && g.marching()) return 'Not yet'; if (P.held && t < P.held.to) return P.held.why || "Can't do that while incapacitated"; if (P.fled > t && !a.fearless) return 'You are fleeing'; if (a.dagger) return 'Must have a Dagger equipped in the main hand'; if (a.no) return a.no; if (b.mute && b.mute(a)) return "Can't do that while silenced"; if (a.count && (P.used[a.name] || 0) >= a.count) return 'No charges remain';
    if (g.left(a.name) > 0 && !(a.name === 'Stealth' && P.stealth)) return 'Ability is not ready yet'; if (a.gcd !== false && P.gcd > t) return ' '; if (a.calm && g.fighting() && !P.stealth) return "You can't do that while in combat"; if (s.why && !a.bare) { const no = s.why(a, on); if (no) return no; }
    if (a.foe) { if (!w || !g.up(w)) return 'You have no target'; if (a.open && !P.stealth && !(s.opens && s.opens(a))) return 'Must be in Stealth'; if (a.ends && !P.points) return 'That ability requires combo points'; }
    if (lacks(a)) return `Not enough ${g.kind(a)}`; if (a.foe) { if (far(P.foe) > g.reach(a)) return 'Out of range'; if (!facing(P.foe)) return 'Target needs to be in front of you'; if (a.back && !behind(P.foe)) return 'You must be behind your target'; }
    return '';
  };
  // How its button looks: 'no' = can't be used at all now, 'far' = out of range, 'off' = wrong side or not facing, 'poor' = energy, '' = ready (or only waiting for its cooldown)
  g.look = (a) => { if (a.says === 'Passive') return '';
    const P = g.P, w = P.foe >= 0 && units[P.foe]; if (P.dead || P.held && g.t < P.held.to || g.over || b.mute && b.mute(a) || P.fled > g.t && !a.fearless || a.dagger || a.no || a.count && (P.used[a.name] || 0) >= a.count || a.calm && g.fighting() && !P.stealth) return 'no';
    if (a.foe && (!w || !g.up(w)) || a.open && !P.stealth && !(s.opens && s.opens(a)) || a.ends && !P.points) return 'no'; const own = s.look ? s.look(a) : ''; if (own) return own; if (a.foe && far(P.foe) > g.reach(a)) return 'far';
    return lacks(a) ? 'poor' : a.foe && (!facing(P.foe) || a.back && !behind(P.foe)) ? 'off' : '';
  };
  g.cost = (a) => { if (g.gratis()) return 0; const n = typeof a.cost === 'function' ? a.cost(g) : a.cost || 0; const m = s.cost ? s.cost(a, n) : n; return m > 0 && g.P.buffs['Burst of Knowledge'] && g.kind(a) === 'mana' ? Math.max(0, m - 150) : m; };
  g.cool = (a) => { const own = g.P.cds[a.name], all = a.group && g.P.cds[a.group]; return own && all ? (own.to > all.to ? own : all) : own || all; }; g.left = (name) => { const a = G.ABILITIES[name], c = a ? g.cool(a) : g.P.cds[name]; return c ? Math.max(0, c.to - g.t) : 0; };
  // on = the raider it is for (a heal), if the one who presses says so
  // What waits for the next swing (`next` on an ability), by name, or '': its button stays lit until then, and it pops up beside the bar (mark.js). Pressing it again changes nothing and says nothing.
  const waits = (a) => !!a.next && !!a.lit(g.P, g); g.waiting = () => { const a = g.P.dead || g.over ? null : Object.values(G.ABILITIES).find(waits); return a ? a.name : ''; };
  g.press = (name, on) => {
    const a = G.ABILITIES[name], P = g.P; if (!a || g.over || P.dead) return; if (waits(a)) { if (g.t >= 0) P.auto = true; return; } const no = g.why(a, on);
    if (no) { if (no === ' ' && Math.max(P.gcd, P.busy || 0) - g.t < .5) { g.queued = { name, on, t: g.t }; return; } const why = no === ' ' ? 'Global cooldown' : no; say(why, g.cost(a)); went(name, why); return; }
    went(name, false); const early = (a.foe && !a.hush || b.starts && b.starts(a)) && !g.fighting(); if (early) g.begin(); // opening on her starts the fight
    if (a.bare) return void a.use(g); if (s.press && s.press(a, on)) return; g.fire(a, on);
  };
  // It goes off: paid, on cooldown, done. gcd = false if the global cooldown was started already.
  g.fire = (a, on, gcd = a.gcd) => {
    const P = g.P, { name } = a, kind = g.kind(a); g.paid = g.cost(a); hear('press', { name, on, kind, energy: P[kind], cost: g.paid, points: P.points, u: a.foe ? P.foe : -1 }); if (g.paid) P[kind] -= g.paid; if (s.paid) s.paid(a); if (gcd !== false) P.gcd = g.t + (gcd || GCD()); if (a.cd) P.cds[a.shared ? a.name : a.group || a.name] = { from: g.t, to: g.t + a.cd }; if (a.shared) P.cds[a.group] = { from: g.t, to: g.t + a.shared }; if (a.count) P.used[name] = (P.used[name] || 0) + 1;
    if (a.fearless && P.fled > g.t) { P.fled = -99; for (const k in P.ills) if (P.ills[k].art === P.fright) delete P.ills[k]; } if (a.immune) { act(); if (b.stun && units[P.foe] && b.stun(units[P.foe], name, P.points)) { if (a.ends) P.points = 0; } else if (a.holds && units[P.foe].live) g.wounds[P.foe].stun = { from: g.t, to: g.t + a.holds }; else miss(P.foe, name, 'Immune'); } else { P.drew = false; a.use(g, P.points, on); if (P.drew && !a.channel) G.ascend(P); }
    if (s.after) s.after(a);
    if (a.foe && !a.hush) { P.stealth = false; P.auto = true; }
    hear('pressed', { name });
  };
  // The key for the next target: only those in a narrow cone in front of the player, the closest and most centered first, then each of the others before one comes again. It begins anew after a while without the key.
  // The cone starts a little behind the player, so that those side by side right in front are in it, and a big one is in it with its edge.
  const CONE = PI / 6, BACKED = 2, SEES = 41, ANEW = 4;
  g.tab = () => {
    const P = g.P, l = []; if (P.dead) return; for (const u of g.foes()) { const q = g.state(u, g.t), x = q.x - P.x, z = q.z - P.z, r = Math.max(.5, wide(u.i) - 4), on = x * Math.cos(P.f) - z * Math.sin(P.f), by = Math.abs(x * Math.sin(P.f) + z * Math.cos(P.f)), d = Math.max(0, Math.hypot(x, z) - r); if (on > -r / 2 && d <= SEES && Math.atan2(Math.max(0, by - r), on + BACKED) <= CONE) l.push({ i: u.i, cost: d + Math.atan2(by, Math.max(0, on) + BACKED) * 20 }); }
    const old = P.tabs && g.t - P.tabs.at < ANEW && P.tabs.to === P.foe ? P.tabs.had : [P.foe]; let left = l.filter((q) => !old.includes(q.i)), had = old; if (!left.length) { had = []; left = l.filter((q) => q.i !== P.foe); } if (!left.length) return;
    P.foe = left.reduce((a, b) => (b.cost < a.cost ? b : a)).i; P.tabs = { at: g.t, to: P.foe, had: [...had, P.foe] };
  };

  // ---- damage to the player and the others ----
  const wound = (n, by, crush, tick) => { const P = g.P, guard = 'Greater Shadow Protection Potion'; if (P.dead || P.spared > g.t || g.over === 'won') return;
    if (P.buffs[guard] && B.dark && B.dark.test(by)) { const q = Math.min(n, P.shield); P.shield -= q; n -= q; if (P.shield < 1) delete P.buffs[guard]; if (n < 1) { tell({ me: true, word: 'Absorb', name: by }); return; } }
    if (P.buffs['Damage Sigmoid'] && P.sigmoid > 0) { const q = Math.min(n, P.sigmoid); P.sigmoid -= q; n -= q; if (P.sigmoid < 1) { delete P.buffs['Damage Sigmoid']; for (const u of g.foes()) { const at = g.state(u, g.t); if (Math.hypot(at.x - P.x, at.z - P.z) < 5 + u.reach) deal(u.i, 90 + Math.random() * 20, 'Damage Sigmoid', { extra: true }); } } if (n < 1) { tell({ me: true, word: 'Absorb', name: by }); return; } }
    if (s.guard) { n = s.guard(n, by); if (n < 1) { tell({ me: true, word: 'Absorb', name: by }); return; } }
    P.hp = Math.max(0, P.hp - n); if (g.t >= P.safe) P.stealth = false; hear('hurt', { n, name: by, by: b.from && b.from(by) || B.from && B.from[by], tick }); if (!P.hp && s.dying && s.dying(by)) return; if (P.hp > 0) tell({ me: true, n: Math.round(n), name: by, big: crush }); /* death.js draws the blow that kills */ else { P.dead = { t: g.t, by }; P.auto = false; } };
  const wrong = (i, share, by, mine) => { const m = g.mates[i]; if (m.dead || g.flawless && !mine || s.harm && s.harm(i, share, by, mine)) return; tell({ mate: i, n: Math.round(share * raid[i].max), name: by, big: true }); if (!g.calm && !mine) return; m.hurt += share; if (m.hurt >= 1) { if (g.calm) m.dead = { t: g.t }; else m.hurt = .95; } };
  // Thrown away from a place: `far` yards in `time` seconds, through the air
  const thrown = (q, far, time, a = Math.atan2(-(g.P.z - q.z), g.P.x - q.x)) => { const P = g.P; if (P.dead || P.root > g.t) return; P.pushed = { a, t: g.t, time, v: far / time / .8 }; P.vy = 12 * time; P.air = true; };
  const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r, living = () => raid.map((_, i) => i).filter((i) => (i === me ? !g.P.dead : alive(i)));
  // Parse mode (how.aims 'lucky'): what picks raiders at random passes the player by, and what helps their damage takes them first. So a boss's file draws from g.targets() where it would from living(), and asks g.lucky before chances of its own for the player. room = what comes down there is so many yards wide, so rather on somebody further from the player than that.
  g.targets = (room = 0) => { const l = living(), rest = g.lucky ? l.filter((i) => i !== me) : l, off = g.lucky && room ? rest.filter((i) => !near(g.P, pos(i), room)) : rest; return off.length ? off : rest.length ? rest : l; };
  // The raiders who get it wrong: those of the log, or in a random fight as many, whoever is closest.
  const clumsy = (q, n) => (g.slips ? q.bad || [] /* slips.js fills it */ : g.random ? living().filter((i) => i !== me && raid[i].role !== 'tank').sort((a, b) => Math.hypot(g.mates[a].x - q.x, g.mates[a].z - q.z) - Math.hypot(g.mates[b].x - q.x, g.mates[b].z - q.z)).slice(0, n) : q.bad);

  function mechanics(t) {
    const P = g.P; b.tick(t); if (g.tank) g.tank.tick(t, g.dt); dare.tick(t);
    for (const k in P.ills) { const q = P.ills[k]; if (!q) continue; /* all of them go when one of them kills */ if (t >= q.to) delete P.ills[k]; else if (q.next && t >= q.next) { q.next += q.every || 3; wound(q.n * roll(), k, false, true); } }
  }


  // ---- the others: the log's way, but out of what is bad if they know better ----
  // Whoever ran in beside the player goes on to the boss they are nearest to, until their own place is at one (steps.js: seat)
  function beside(m, l, t) {
    const off = (u, p) => { const q = g.state(u, t); return Math.hypot(q.x - p.x, q.z - p.z) - arm(u.i); }, near = units.filter((u) => u.model && !u.hide && !u.live && !b.minor(u) && g.up(u) && arm(u.i) > 0).sort((p, q) => off(p, m) - off(q, m))[0]; if (!near || t > 12 || off(near, l) < -.3) { m.came = true; return; }
    const u = near.i, q = g.state(near, t); m.on = u; m.since = m.want = t; if (!m.seat) m.seat = { u: -1, a: Math.atan2(-(m.z - q.z), m.x - q.x), r: 2 };
  }
  // A tank in a raid from a log stands just where the log's stood, whatever is on the floor there, as long as the boss is where the log has him and the log's targets are played.
  const placed = raid.map((r, i) => i !== me && r.role === 'tank'), asLogged = (i, t) => { if (!placed[i] || !how.log || g.random || g.tank || b.seat || t < 0) return false; const m = g.mates[i], u = units[m.on]; if (u && u.live && g.up(u)) return false; const q = F.at(boss.g, t); return Math.hypot(q.x - g.boss.x, q.z - g.boss.z) < 3; };
  function teammates(t, dt) {
    const won = g.over === 'won', bad = won ? [] : b.dangers(t); // [{ q: a place, or from(x, z) => the nearest point of something long, r: how near is bad, bad: who stays in it all the same, soft, anyhow: also out of it in a fight with the log's mistakes }]
    const calm = g.calm, must = calm ? bad : bad.filter((h) => h.anyhow), round = b.round && !won ? b.round(t) : []; // round: small things to walk round, [{ q, r, free: who walks over it }]
    for (const m of g.mates) {
      const i = m.i; if (i === me) continue; const exact = asLogged(i, t), heed = must.filter((h) => (!exact || h.only === i) && !trips.stays(i, h, t) && (!h.dare || !dare.bears(i, h, t))); /* slips.js, nerve.js */ let l = b.whence && t < 0 ? b.whence(i, t) : b.seat ? b.seat(i, rolled ? rolled.log(i, t) : t) : F.at(raid[i].g, rolled ? rolled.log(i, t) : t); if (g.tank) l = g.tank.place(i, l, t, dt); if (!won) l = dare.place(i, l, t, dt); if (s.health) { /* they live or die by their healers */ } else if (!calm && F.down(i, t)) { if (!m.dead) m.dead = { t }; } else if (!g.random && !g.slips && m.dead && !m.dead.kept) m.dead = null; // kept: the boss's file says so, whatever the log does
      if (m.dead) { m.v = 0; continue; }
      if (m.root > t) { m.v = m.led || 0; /* the boss's file walks them */ m.wx = m.x; m.wz = m.z; m.still = false; m.seat = null; m.ox = m.x - l.x; m.oz = m.z - l.z; m.hp = cl((calm ? .55 + .45 * (F.down(i, t) ? 1 : l.h) : l.h) - m.hurt); if (s.health) m.hp = s.health(m, t, dt, m.hp); continue; }
      if (t < 0 && b.whence) { const step = Math.hypot(l.x - m.x, l.z - m.z); m.v = lerp(m.v, step / (dt || 1e-3), Math.min(1, dt * 12)); m.d += Math.min(step, 1); m.gx1 = (l.x - m.x) / (dt || 1e-3); m.gz1 = (l.z - m.z) / (dt || 1e-3); m.still = false; /* steps.js goes on at that pace */ m.x = m.wx = l.x; m.z = m.wz = l.z; m.f = R.turn(m.f, l.f, Math.min(1, dt * 12)); if (pack && pack.has(i)) { const h = rolled ? rolled.home(i) : F.at(raid[i].g, 0); m.ox = m.x - h.x; m.oz = m.z - h.z; } /* from 0 on they walk to their place */ } /* the run in: just where it has them */ else { if (pack && pack.has(i) && !m.came) beside(m, l, t); walk.go(m, exact ? { ...l, exact } : l, t, dt, heed, round, won); }
      if (b.stepped && !won) b.stepped(m, t);
      m.hp = calm ? cl((.55 + .45 * (F.down(i, t) ? 1 : l.h)) - m.hurt) : cl(l.h - m.hurt); if (s.health) m.hp = s.health(m, t, dt, m.hp);
    }
    // what they do to the enemies, as in the log
    const l = plan.hits; for (; hitAt < l.length && l[hitAt][0] <= t; hitAt++) { const h = l[hitAt], m = g.mates[h[1]]; if (m.dead) continue; const w = units[h[7]]; let to = h.on = b.aims ? b.aims(h[1], w, t) : w.live && !g.up(w) ? 0 : h[7]; if (to >= 0 && m.melee && !(h[4] & 2)) { to = h.on = walk.aim(m, to, t); m.off = to < 0; } /* no weapon reaches that far: a pause */ if (to < 0) { if (m.off) m.owed = (m.owed || 0) + h[2]; continue; } let n = h[2]; if (m.owed > 0 && !(h[4] & 2)) { /* what a pause cost comes back bit by bit: the percentile they play at (level.js) is a real raider's, who had to run as well */ const more = Math.min(m.owed, Math.round(n * .4)); m.owed -= more; n += more; } harmed(to, n); if (g.tank) g.tank.theirs(h[1], to, n); g.done[h[1]] += n; if (!(h[4] & 2)) { m.last = h[0]; const u = units[to]; if (!m.melee && F.here(u, t)) g.fx.push({ kind: 'bolt', t: h[0], i: h[1], u: to }); } }
    for (const m of g.mates) m.next = 9; for (let k = hitAt; k < l.length && l[k][0] < t + .4; k++) if (!(l[k][4] & 2)) { const m = g.mates[l[k][1]]; if (!m.off || m.on >= 0 && walk.near(m, m.on)) m.next = Math.min(m.next, l[k][0] - t); }
    g.fx = g.fx.filter((q) => t - q.t < .5);
  }

  // A blow of theirs that isn't in the log
  g.swing = (i, u, n) => { const m = g.mates[i], t = g.t; harmed(u, n); if (g.tank) g.tank.theirs(i, u, n); g.done[i] += n; m.last = t; if (m.owed > 0) m.owed = Math.max(0, m.owed - n); /* it makes up for a pause, it doesn't come on top */ if (!m.melee) g.fx.push({ kind: 'bolt', t, i, u }); };

  // ---- the player ----
  // The player is dead and the fight goes on without them (g.over comes with the last of the raid: step). What they left behind still works: totems, damage over time, whatever was in the air.
  function gone(t, dt) {
    const P = g.P, m = g.mates[me]; if (!m.dead) { m.dead = P.dead; if (g.stop) g.stop(''); P.buffs = {}; P.stealth = false; P.pushed = P.run = P.leap = P.flee = P.held = null; P.fled = -99; P.busy = 0; g.queued = null; }
    P.v = 0; P.hp = 0; P.auto = false; P.ills = {}; P.y = Math.max(G.ground(P.x, P.z, P.y), P.y - 16 * dt); if (P.foe >= 0 && !g.up(units[P.foe])) P.foe = b.next ? b.next(P.foe) : 0; if (s.tick) s.tick(t, dt);
  }
  function player(dt, keys) {
    const P = g.P, t = g.t; if (P.dead) { gone(t, dt); return; } const held = P.held && t < P.held.to; if (held) { P.pushed = P.run = P.leap = null; P.vy = 0; P.stealth = false; P.next = 9; g.queued = null; keys.jump = false; if (g.stop) g.stop(); } else P.held = null; let fx = 0, fz = 0; const c = Math.cos(P.f), e = -Math.sin(P.f), led = g.marching() ? b.march(t) : null, fwd = led ? 0 : keys.fwd - keys.back, side = led ? 0 : keys.right - keys.left; if (led) keys.jump = false;
    if (led) { fx = (led.x - P.x) / (dt || 1); fz = (led.z - P.z) / (dt || 1); P.f = led.f; } else
    if (P.pushed) { const k = Math.min(1, (t - P.pushed.t) / P.pushed.time); if (k >= 1) P.pushed = null; else { fx = Math.cos(P.pushed.a) * P.pushed.v * (1 - k * .4); fz = -Math.sin(P.pushed.a) * P.pushed.v * (1 - k * .4); } }
    // a Charge: P.run = { x, z, v: yards a second, done() }, straight there whatever the keys say
    else if (P.run) { const q = P.run, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < Math.max(.3, q.v * dt) || P.root > t || t > (q.until = q.until || t + 3)) { P.run = null; if (q.done) q.done(); } else { fx = dx / d * q.v; fz = dz / d * q.v; P.f = Math.atan2(-dz, dx); } }
    else if (held) { /* no step */ }
    else if (P.fled > t) { if (P.root < t) { if (!P.flee || t >= P.flee.to) P.flee = { a: P.flee ? P.flee.a + (Math.random() - .5) * 2.4 : Math.atan2(-(P.z - g.boss.z), P.x - g.boss.x) + (Math.random() - .5) * 3, to: t + .7 + Math.random() * .7 }; P.f = P.flee.a; fx = Math.cos(P.f) * 5.5; fz = -Math.sin(P.f) * 5.5; } }
    else if (P.root < t && (fwd || side)) { const n = Math.hypot(fwd, side), sp = (fwd < 0 ? 4.5 : RUN) * (s.speed ? s.speed() : 1) * (b.pace ? b.pace() : 1); fx = (c * fwd - e * side) / n * sp; fz = (e * fwd + c * side) / n * sp; if (P.stealth === 'Shadowmeld') P.stealth = false; }
    // A jump keeps going where it was going: half the speed it began with, half what the keys said in its first 0.2 seconds.
    if (P.pushed) P.leap = null; else if (P.leap) { const q = P.leap; if (q.dt < .2) { q.dt += dt; q.sx += fx * dt; q.sz += fz * dt; } const k = Math.min(1, q.dt / .2) / 2, n = q.dt || 1; fx = lerp(q.x, q.sx / n, k); fz = lerp(q.z, q.sz / n, k); }
    const own = Math.hypot(fx, fz), ax = fx, az = fz, drag = held || g.over === 'won' ? null : b.drag(t); if (drag) { fx += drag[0]; fz += drag[1]; }
    let [x, z] = b.keep(P.x + fx * dt, P.z + fz * dt, 0);
    if (G.ground(x, z, P.y) > P.y + 1) { x = P.x; z = P.z; } const step = Math.hypot(x - P.x, z - P.z); P.v = drag ? own : step / (dt || 1); P.back = fwd < 0; P.d += step * (fwd < 0 ? -1 : 1); P.x = x; P.z = z; const y = G.ground(x, z, P.y);
    if (keys.jump && !P.air && P.root < t && !(P.fled > t)) { P.vy = 8.6; P.leap = { x: ax, z: az, /* their own speed, not what drags them */ dt: 0, sx: 0, sz: 0 }; } keys.jump = false; if (held) { P.y = y + (P.held.y || 0); P.air = false; } else if (P.vy > 0 || P.y > y + .35) { P.air = true; P.y += P.vy * dt; P.vy -= 24 * dt; if (P.y <= y && P.vy < 0) { P.y = y; P.vy = 0; P.air = false; P.leap = null; } } else { P.y = y; P.vy = 0; P.air = false; P.leap = null; }
    for (const [k, q] of powers) P[k] = cl(P[k] + (typeof q.gain === 'function' ? q.gain(P, t) : q.gain || 0) * dt, 0, g.most(k)); if (s.moved) s.moved(own); if (P.stealth && t > P.hidden) P.stealth = false; for (const k in P.buffs) if (t >= P.buffs[k].to) delete P.buffs[k];
    if (P.foe >= 0 && !g.up(units[P.foe])) { const away = P.foe; if (b.next) P.foe = b.next(away); else if (away !== 0 || g.over) { P.foe = 0; } } if (s.tick) s.tick(t, dt); if (g.queued && P.gcd <= t && !(P.busy > t)) { const q = g.queued; g.queued = null; if (t - q.t < .5) g.press(q.name, q.on); }
    // white hits
    const sw = s.swings && s.swings(), can = sw && P.auto && !held && t >= 0 && !(P.stealth && t < P.safe) && P.foe >= 0 && g.up(units[P.foe]) && far(P.foe) <= arm(P.foe) && !(P.fled > t) && facing(P.foe);
    if (can) P.stealth = false; if (can && !g.fighting()) g.begin(); if (can) for (const [k, every, n, off] of sw.hands) if (t >= (P[k] || 0)) { P[k] = t + every / (sw.quick || 1) / g.hurry() / g.swift(); act(); if (s.swing && s.swing(k, P.foe)) continue; const own = s.slips && s.slips('Melee'), q = Math.random(), front = !behind(P.foe), how = own ? slip(P.foe, 'Melee') : q < off ? 'Miss' : q < (front ? .22 : .1) ? (front && Math.random() < .6 ? 'Parry' : 'Dodge') : ''; if (how) miss(P.foe, 'Melee', how); else { const big = Math.random() < crit('Melee'); deal(P.foe, n * might('Melee') * roll() * (big ? 2 : 1), 'Melee', { big }); if (s.struck) s.struck(k); } }
    P.next = can ? Math.min(...sw.hands.map((q) => P[q[0]] || 0)) - t : 9;
  }
  function wounds(t) {
    if (b.immune) for (const u of units) if (u.i && g.up(u)) for (const k in g.wounds[u.i]) { const q = g.wounds[u.i][k]; if (!b.immune(u, k, q)) continue; miss(u.i, q && q.name || '', 'Immune'); delete g.wounds[u.i][k]; } // bleeds, poisons and the like don't hold on it
    g.wounds.forEach((w, u) => { for (const k in w) { const q = w[k]; if (!q || !q.own) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (g.here(u)) { const big = !!q.crit && Math.random() < (q.crit === true ? crit(q.name) : q.crit + G.sure(g.P)); deal(u, q.n * (.96 + Math.random() * .08) * (big ? q.times : 1), q.name, { tick: true, big }); } } if (t > q.to) delete w[k]; } });
    if (s.late) s.late(t);
  }

  // The fight is won: what an enemy was doing or about to do ends there, and so does what it did to the player. view.js lets what was in the air fade (or not, if the boss has an ending of its own: finale).
  function stop(t) {
    for (const u of units) u.acts = u.acts.filter((a) => a.t <= t && !(a.to <= t - 1)).map((a) => (a.to > t ? { ...a, to: t, w: null } : a));
    const P = g.P; P.ills = {}; P.held = P.flee = null; P.fled = P.root = -99; for (const m of g.mates) { if (m.root > t) m.root = t; m.lure = null; }
  }

  g.step = (dt, keys) => {
    g.now += dt; g.dt = dt; g.t += dt; const t = g.t; if (S.powers.mana && !g.over && g.fighting()) { const less = help.mana(); if (less) g.P.mana = Math.max(0, g.P.mana - less * dt); } if (g.P.buffs.Mindtap && !g.P.dead && S.powers.mana) g.P.mana = Math.min(g.most('mana'), g.P.mana + 125 * dt); if (g.P.buffs['Second Wind'] && !g.P.dead && S.powers.mana) g.P.mana = Math.min(g.most('mana'), g.P.mana + (B.raid === 'Hyjal Summit' ? 126 : 63) * dt); /* twice as much in the mountains, as in the logs */ if (g.over === 'won') { player(dt, keys); teammates(Math.min(g.won, D.len - 2), dt); return; }
    if (g.tank) g.tank.move(t, dt); g.boss = bossAt(t); player(dt, keys); if (g.over !== 'lost') mechanics(t); teammates(t, dt); wounds(t);
    if ((b.beaten ? b.beaten() : g.dealt[0] >= plan.pool[0]) && !g.over && t > 5) { g.over = 'won'; g.ended = g.now; g.won = t; stop(t); if (boss.dies > t) { boss.dies = t; boss.acts.push({ act: 'die', t, w: [0, 99] }); } b.won(); for (const u of units) if (u.live) g.slay(u, t); g.P.auto = false; }
    // lost: nobody is left, or it took too long. At the dummies there is no raid that could go on.
    if (!g.over && (B.endless ? g.P.dead : t > D.len - 2 || g.P.dead && !living().length)) { g.over = 'lost'; g.lostAt = t; g.ended = g.now; }
  };
  // What she is casting: { name, from, to, color }
  g.cast = () => { const t = g.t, on = B.pair && units[g.P.foe] ? g.P.foe : 0, l = [...b.casts(t).filter((q) => (q.unit || 0) === on), ...F.casts.filter((q) => q.unit === on)].find((q) => t >= q.from && t < q.to && q.to - q.from > .25); return l && !g.over ? { ...l, color: B.colors[l.name] || '#8a5cff' } : null; };
  b = B.sim(g, { wound, wrong, thrown, near, living, clumsy, pos, tell, roll, any, off, alive }); walk = G.steps(g, b, { units, raid, F });
  Object.assign(g, { deal, miss, roll, facing, behind, near, keep: (x, z, m = 0) => b.keep(x, z, m) });
  g.halt = (t) => !!(b.busy && b.busy(t)); // the healers can't heal just now
  g.resting = (t) => !!(b.resting && b.resting(t)); // the boss isn't swinging just now
  const hands = { wound, deal, miss, roll, tell, near, living, pos, any, clamp: cl, units, raid, me, plan }; s = S.sim(g, hands);
  if (!g.castTime) { if (s.look) s.look = s.look.bind(s); s = G.caster(g, hands, s); } s = G.bombs(g, hands, s); /* dynamite has a cast time for everybody */ if (!g.H) s = G.healing(g, hands, s, true);
  if (S.role === 'tank') g.tank = G.tank(g, b, s, { units, raid, me, F, wound, tell, living, hear, reach: REACH });
  const dare = G.nerve(g, { raid, me, units, boss: b, roll, wide: REACH }), trips = G.slips(g, { raid, me });
  Object.assign(g, { hang: b.hang, ill: b.ill, lit: b.lit, minor: b.minor, spec: s }); g.reset(); return g;
};
})(globalThis.GAME);
