// The training yard: no boss but eleven dummies that never die and never hit back, in four groups too far apart to mix: one, two, five weak ones, and a boss with three adds that a Cleave or a Whirlwind always reaches.
// Here one fight comes after another. After REST seconds in which the player does nothing (a bleed that goes on doesn't count, a heal does), or IDLE in which they only swing, the fight is over:
// its grade and its meter stand still, energy and mana are full, rage and combo points gone, every cooldown back, and all of that stays so until the next hit, which starts a new fight with a new clock, log and grade.
// With a fight length chosen (g.how.span, in seconds, settings.js) it is also over when it has gone on that long. One made shorter than the fight already is counts from the next fight on.
// When a fight ends it first stands still (g.shut) with the report of it on the screen (ending.js), and from there one can go back into it; g.renew() runs when the player goes on.
// How: each rest is a real g.reset() with what must stay (where the player stands, form, stance, stealth, target) carried over in g.carry. The rewind key can't go back past one.
// The clock isn't a boss's: g.zero = when this fight began on it, g.fighting() and g.time() say the rest (sim.js), and the listeners hear 'rest' (it is over), 'again' (the clock starts over, what is on show stays) and 'reset' (a new one begins).
// The raid's own debuffs are always up on every dummy (GIVEN): seen on the target's frame, known to the grade, and Judgement of Wisdom gives its mana. They add no damage by themselves:
// what every spec's blows do was measured on bosses that had them up (sim.js, g.given), so adding it here would count them twice and make the dummies worth more than a boss.
// A healer finds a raid of ten here that gets hurt while the fight goes on.
(function (G) {
'use strict';
const PI = Math.PI, REST = 3, IDLE = 8, FRESH = 60, HALF = 39, LEN = 64, POOL = 1e6, LOW = .18;
const GIVEN = [{ name: 'Sunder Armor', n: 5 }, { name: 'Faerie Fire' }, { name: 'Curse of the Elements' }, { name: 'Judgement of Wisdom' }, { name: 'Shadow Weaving', n: 5 }, { name: "Hunter's Mark" }, { name: 'Demoralizing Shout' }, { name: 'Thunder Clap' }];
// Where they stand: [group, name, x, z, how wide it is]. All of them look away from the middle, so whoever comes from there is behind them.
const around = (n, r, x, z, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
const SPOTS = [[0, 'Training Dummy', -22, -22, .8], [1, 'Cleave Dummy', 23.3, -20.7, .8], [1, 'Cleave Dummy', 20.7, -23.3, .8], ...around(5, 2.4, 22, 22, .5).map((p) => [2, 'Trash Dummy', ...p, .7]), [3, 'Boss Dummy', -22, 22, 1.2], ...around(3, 2.7, -22, 22, .26).map((p) => [3, 'Add Dummy', ...p, .7])];
const YARD = { half: HALF, spots: SPOTS, pads: [[-22, -22, 5], [22, -22, 5.4], [22, 22, 6], [-22, 22, 6.6]], edge: (a) => HALF / (Math.abs(Math.cos(a)) ** 7 + Math.abs(Math.sin(a)) ** 7) ** (1 / 7), fire: [0, 0] };
G.yard = YARD; // for dummies/fight.js
const heals = () => G.spec.role === 'healer';

(G.BOSSES = G.BOSSES || {}).dummies = {
  enc: 'dummies', id: 'dummies', name: 'Training dummies', raid: 'Training yard', files: [], reach: 5, dist: 15, lead: 0, endless: true, home: 'dummies/', face: 'dummies/face.webp', go: 'Start',
  seat: () => (heals() ? 9 : 0), live: /./, // whom the blows hit is decided here (healing.js)
  colors: {}, art: { 'Practice Blow': 134400, 'Practice Fire': 134400, 'Practice Arrow': 134400 }, ground: () => 0,

  practice() {
    const c = [0, 0], S = ['Melee', 'Practice Blow', 'Practice Fire', 'Practice Arrow'], still = (x, z, tx, tz) => [[-1, x, -z, Math.atan2(-(tz - z), tx - x), 1]], hurt = [];
    const [x0, z0] = SPOTS[0].slice(2), out = Math.atan2(z0, x0); let raid;
    if (heals()) {
      raid = G.crew((i, role) => { const a = out + PI + (role === 'tank' ? PI + (i - .5) * 1.1 : role === 'melee' ? (i - 3) * .75 : (i - 7) * .42), r = role === 'tank' ? 2.8 : role === 'melee' ? 3.2 : 15 + (i % 2) * 4; return still(x0 + Math.cos(a) * r, z0 + Math.sin(a) * r, x0, z0); });
      // Only for how much the other healers do: as much in a minute as tick() below deals
      for (let t = 1; t < LEN; t += 2) hurt.push([t, 0, PAIN.tank, 1, 0, 0]); for (let t = 8; t < LEN; t += 8) for (let i = 0; i < 10; i++) hurt.push([t, i, PAIN.all, 2, 0, 0]); for (let t = 4; t < LEN; t += 4) hurt.push([t, 3 + t / 4 % 5, PAIN.one, 3, 0, 0]);
    } else raid = [['Rogue', 'Subtlety', 'melee', 'leather', -8, -8], ['Shaman', 'Restoration', 'healer', 'mail', 3.4, 2.4], ['Paladin', 'Holy', 'healer', 'plate', -1.6, 3.8]].map(([cls, spec, role, body, x, z]) => ({ name: cls, cls, spec, role, made: true, max: 6400, at: still(x, z, 0, 0), color: WDW.CLASSES[cls].color, body }));
    const units = SPOTS.map(([, name, x, z]) => ({ name, max: POOL, from: -99, to: 1e9, died: false, at: [[-1, x, -z, facing(x, z), 1]] }));
    return { id: 'dummies', name: this.name, where: '', kill: false, len: LEN, c, room: [HALF, HALF, HALF, HALF], units, raid, spells: S, hits: [], heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },
  lap: () => ({ from: 0, gap: 0 }),
  prepare({ P, D, plan }) { D.units = P.units.map((u) => ({ ...u })); D.auras = []; plan.pool = P.units.map(() => POOL); return /./; },

  sim(g, { living, any, roll }) {
    const { F, me } = g, { units, raid } = F, group = (i) => SPOTS[i][0], wide = (l) => Math.min(...l.map((u) => g.far(u.i))); let on = false, shut = 0, loose = false, acted = 0, pressed = 0, snap = null, past = 0, full = 0, ouch = null, sore = false;
    g.low = !!g.how.low; g.given.whole = true;
    g.choices = [{ says: () => (g.low ? 'Dummies at full health' : 'Dummies under 20%'), turn() { g.low = !g.low; } }];
    const hear = (kind) => { for (const f of g.hears) f(kind); }, count = () => { snap = { done: g.done.slice(), mended: g.mended && g.mended.slice() }; };
    g.fighting = () => on; g.time = () => (on ? shut || g.t - g.zero : g.carry ? g.carry.time : 0);
    // The fight has ended with the last thing the player did: rewind.js asks after a step that set g.turn (false: there was no fight to end), and g.open() takes it back.
    g.shut = () => { if (!on) return false; shut = full || Math.max(.1, acted - g.zero); hear('rest'); return true; }; g.open = () => { shut = full = 0; g.turn = false; };
    g.begin = () => { if (on) return; on = true; past = full = 0; g.zero = acted = pressed = g.t; g.done.fill(0); g.dealt.fill(0); if (g.mended) { g.mended.fill(0); g.lost = []; } ouch = { tank: g.t + 1.5, all: g.t + 6, one: g.t + 3 }; hear('reset'); };
    g.hears.push((kind, o) => {
      if (kind === 'pressed' && !o.own) { acted = pressed = g.t; if (!on) loose = true; } else if (kind === 'hit' && !o.tick || kind === 'miss' || kind === 'healed' && !o.tick) acted = g.t; else return; sore = true;
    });
    // The fight is over, or what was done between two of them is: everything as at the start, but the player stays where they are. rewind.js calls it.
    g.renew = () => {
      const P = g.P, was = g.carry, time = on ? shut || g.shut() && shut : was ? was.time : 0;
      const kept = on ? snap : was;
      g.carry = { x: P.x, z: P.z, y: P.y, vy: P.vy, air: P.air, leap: P.leap, run: P.run, f: P.f, d: P.d, v: P.v, foe: P.foe, stealth: P.stealth, friend: P.friend, was: { form: P.form, stance: P.stance, sure: P.sure }, now: g.now, time, done: kept && kept.done, mended: kept && kept.mended }; g.reset();
    };
    function reset() {
      const c = g.carry, P = g.P; on = loose = sore = false; shut = past = full = 0; acted = pressed = 0; snap = null; g.turn = false; g.zero = 0; if (!c) return;
      for (const k of ['x', 'z', 'y', 'vy', 'air', 'leap', 'run', 'f', 'd', 'v', 'foe', 'stealth', 'friend']) P[k] = c[k]; P.sure = P.helped = !!c.was.sure; if (P.stealth) P.hidden = 1e9; g.now = c.now; if (c.done) g.done = c.done.slice(); if (c.mended && g.mended) g.mended = c.mended.slice();
    }
    // Whose turn it is to be hurt while a healer practises: a tank all the time, somebody now and then, everybody every eight seconds. It can't kill the player: there is no death to learn from here.
    function hurts(t) {
      const hit = (i, n, by) => { n *= .8 + Math.random() * .4; if (i !== me || g.P.hp - n > g.P.max * .15) g.H.hurt(i, n, by); }, l = living(); if (!l.length) return;
      if (t >= ouch.tank) { ouch.tank += 2; const k = l.find((i) => raid[i].role === 'tank'); if (k !== undefined) hit(k, PAIN.tank, 'Practice Blow'); }
      if (t >= ouch.one) { ouch.one += 4; hit(any(l), PAIN.one, 'Practice Arrow'); } if (t >= ouch.all) { ouch.all += 8; for (const i of l) hit(i, PAIN.all, 'Practice Fire'); }
    }
    function tick(t) {
      const P = g.P; if (P.casting) acted = pressed = t; if (on && sore) { sore = false; count(); }
      if (on) { if (g.mender) hurts(t); const span = g.how.span, was = past; past = t - g.zero; if (span && was < span && past >= span) full = span; g.turn = !!full || t - acted >= REST || t - pressed >= IDLE; return; }
      if (loose) { if (t - acted >= REST) g.turn = true; return; }
      // At rest: all there, all the time
      for (const k in G.spec.powers) P[k] = k === 'rage' ? 0 : g.most(k); P.combo = 0; P.hp = P.max; P.cds = {}; P.used = {}; if (t > FRESH) g.turn = true; // what lasts a while doesn't run out before the next fight either
    }
    function keep(x, z, m) {
      if (!m) for (const [, , a, b, r] of SPOTS) { const d = Math.hypot(x - a, z - b), w = r + .35; if (d < w) { x = a + (x - a) / (d || 1) * w; z = b + (z - b) / (d || 1) * w; } }
      const f = Math.hypot(x, z), w = 1.9; if (f < w && !m) { x *= w / (f || 1); z *= w / (f || 1); } const d = Math.hypot(x, z), max = YARD.edge(Math.atan2(-z, x)) - 2.2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    return { reset, tick, keep, again: () => !!g.carry, starts: (a) => !a || !!a.aid, given: () => GIVEN, life: () => (g.low ? LOW : 1), beaten: () => false,
      where: (t, p) => p, dangers: () => [], drag: () => null, away: () => false, up: () => true, minor: () => false, busy: () => false, takes: () => 1, won() {}, lit: () => new Set(), edge: () => null, ill: () => [], casts: () => [] };
  },

  // The dummies rock when they are hit; between fights a line says so.
  view(g, { units }) {
    const { cl } = REPLAY; g.hears.push((kind, o) => { if (kind !== 'hit') return; const u = units[o.u], p = g.state(u, g.t), a = Math.atan2(p.z - g.P.z, p.x - g.P.x); u.knock = { at: g.now, k: o.tick ? .25 : cl(.45 + o.n / 3000), a: -a - p.f }; });
    const box = document.createElement('div'), note = document.createElement('p'); box.id = 'yard'; note.setAttribute('role', 'status'); box.append(note); document.getElementById('hud').append(box);
    function draw() {
      for (const u of units) { const q = u.knock, s = q ? g.now - q.at : 9; u.sway = s < 1.1 && s >= 0 ? { k: q.k * Math.exp(-s * 4) * Math.cos(s * 17), a: q.a } : null; }
      note.textContent = !g.fighting() && !g.over ? heals() ? 'Ready. Your next heal or hit starts a new fight.' : 'Ready. The next hit starts a new fight.' : '';
    }
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 12; k++) { const w = d * k / 12, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > YARD.edge(Math.atan2(-z, x)) + 1) return Math.max(2.5, d * (k - 1) / 12); } return d; };
    return { draw, reach };
  },
};
const PAIN = { tank: 1150, all: 420, one: 1450 }; // what each does to a raider
function facing(x, z) { const q = [[-22, -22], [22, -22], [22, 22], [-22, 22]].reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); return Math.atan2(-q[1], q[0]); }
})(globalThis.GAME = globalThis.GAME || {});
