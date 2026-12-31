// The raiders as 3D figures: nine races, both genders, nine classes. This file puts a figure together from a race (fig-alliance.js, fig-horde.js), an outfit (fig-plate.js, fig-cloth.js)
// and weapons (fig-weapons.js), and moves it. FIGURES.md says what each part may use. Figures face +x and stand on y = 0. Animal forms stay in raiders.js.
(function (R) {
'use strict';
const T = THREE, K = R.figKit, PI = Math.PI, animals = R.figure, cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
R.races = R.races || {}; R.outfits = R.outfits || {}; R.weapons = R.weapons || {};
// Who can be what in Forever. A log doesn't tell race or gender, so everyone gets a look by their name: always the same one, in every fight.
const CAN = { Druid: ['Night Elf', 'Tauren', 'Skyborne'], Hunter: ['Dwarf', 'Human', 'Night Elf', 'Orc', 'Tauren', 'Troll', 'Skyborne'], Mage: ['Gnome', 'Human', 'Orc', 'Troll', 'Undead', 'Skyborne'], Paladin: ['Dwarf', 'Human', 'Undead'], Priest: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Troll', 'Undead'], Rogue: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Orc', 'Troll', 'Undead', 'Skyborne'], Shaman: ['Dwarf', 'Orc', 'Tauren', 'Troll', 'Skyborne'], Warlock: ['Gnome', 'Human', 'Orc', 'Troll', 'Undead'], Warrior: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Orc', 'Tauren', 'Troll', 'Undead', 'Skyborne'] };
const made = new Map(), seedOf = (name) => { let n = 7; for (const ch of name || '') n = (n * 31 + ch.charCodeAt(0)) % 99991; return n; };
R.lookOf = (r) => { const seed = seedOf(r.name), can = CAN[r.cls] || ['Human']; return { seed, race: r.race || K.pick(can, seed + .1), sex: r.sex || (K.hash(seed + .2) < .5 ? 'F' : 'M') }; };
// The mannequin every part is made for (a human man). A race's `size` stretches it: leg and trunk = how long, wide = how broad, head = how large, arm = how long.
const HIP = .95, SHOULDER = .91, NECK = 1.37, UPPER = .5, FORE = .5, SIZE = { leg: 1, trunk: 1, wide: 1, deep: 1, head: 1, arm: 1, limb: 1, hunch: 0, shoulders: 1, lift: 0 };
const DOWN = new T.Vector3(0, -1, 0), v = new T.Vector3(), ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), mb = new T.Matrix4();

// A hand: a fist round something, or open. Boots, hooves or bare two-toed feet, as the race has them. For outfits to call.
K.hand = (ctx, g, glove) => { const m = K.matte(glove || ctx.skin); K.put(g, K.ball(.125, 1, 1.05, .95, 10), m, [0, -.5, 0]); K.put(g, K.ball(.05, 1, 1.7, 1, 7), m, [.09, -.47, .03], [0, 0, .5]); };
K.foot = (ctx, g, boot, sole) => { const f = ctx.race.feet; if (f === 'hoof') { K.put(g, K.lathe([[.19, -.95], [.2, -.9], [.15, -.74], [.12, -.7]], 10), K.matte('#2b211b', '#5a4636'), [.03, 0, 0]); K.put(g, K.box(.12, .16, .03), K.matte('#15100d'), [.17, -.87, 0]); } else if (f === 'toes') { K.put(g, K.ball(.15, 1.15, .75, .9), K.matte(ctx.skin), [.04, -.86, 0]); K.both((s) => K.put(g, K.ball(.09, 1.7, .7, .9, 8), K.matte(ctx.skin), [.2, -.88, s * .08], [0, -s * .2, 0])); } else { K.put(g, K.slab(.44, .19, .27, .07), K.matte(boot), [.09, -.85, 0]); K.put(g, K.box(.45, .05, .27), K.matte(sole || K.shade(boot, .45)), [.09, -.925, 0]); } };
// Stand-ins, until (or in case) a part is missing
const plainRace = { size: {}, skins: ['#e0aa82'], hairs: ['#5a3b22'], head(K, c, g) { K.put(g, K.ball(.31), K.matte(c.skin)); K.put(g, K.ball(.07), K.matte(c.skin), [.31, -.03, 0]); K.put(g, K.cyl(.14, .17, .3), K.matte(c.skin), [-.03, -.32, 0]); K.both((s) => K.put(g, K.ball(.045), K.glow('#1a1410'), [.28, .05, s * .11])); }, hair(K, c, g) { if (c.cover === 'none') K.put(g, K.ball(.34, 1, .8, 1), K.matte(c.hair), [-.06, .1, 0]); } };
const plainSuit = (K, c, J) => { const m = K.matte(K.shade(c.color, .6)), d = K.matte('#4a3626'); K.put(J.torso, K.lathe([[.3, -.05], [.34, .3], [.44, .8], [.3, 1], [.12, 1.05]]), m); J.leg.forEach((g) => { K.put(g, K.cyl(.17, .14, .8), d, [0, -.4, 0]); K.foot(c, g, '#3a2a1e'); }); J.upper.forEach((g) => K.put(g, K.cyl(.14, .12, .5), m, [0, -.25, 0])); J.fore.forEach((g) => { K.put(g, K.cyl(.12, .1, .42), m, [0, -.22, 0]); K.hand(c, g); }); return {}; };

R.figure = (r) => {
  if (r.body === 'cat' || r.body === 'bear' || r.body === 'wolf' || r.body === 'owl') return animals(r);
  const look = R.lookOf(r), race = R.races[look.race] || plainRace, z = Object.assign({}, SIZE, race.size && (race.size[look.sex] || race.size)), seed = look.seed;
  const c = { race, sex: look.sex, female: look.sex === 'F', cls: r.cls, spec: r.spec, role: r.role, color: r.color, seed, skin: K.pick(race.skins, seed + .3), hair: K.pick(race.hairs, seed + .4), cover: 'none', raceName: look.race };
  const g = new T.Group(), top = new T.Group(), at = (p, x, y, q) => { const o = new T.Group(); o.position.set(x, y, q); p.add(o); return o; }; g.add(top);
  const hip = HIP * z.leg, sh = hip + SHOULDER * z.trunk, wideS = .46 * z.wide * z.shoulders, J = { leg: [1, -1].map((s) => at(g, 0, hip, s * .2 * z.wide)), torso: at(top, 0, hip, 0), skirt: at(top, 0, hip + .29 * z.trunk, 0), head: at(top, .03 + z.hunch, hip + NECK * z.trunk + (z.head - 1) * .25 - z.hunch * .55 + z.lift, 0), cape: at(top, -.27 * z.deep, hip + .98 * z.trunk, 0), upper: [1, -1].map((s) => at(top, 0, sh, s * wideS)), fore: [1, -1].map((s) => at(top, 0, sh - .5, s * wideS)) };
  const suit = (R.outfits[r.cls] || plainSuit)(K, c, J) || {}; c.cover = suit.cover || 'none'; race.head(K, c, J.head); if (race.hair && c.cover !== 'helm') race.hair(K, c, J.head); if (race.extras) race.extras(K, c, J);
  const out = { g, top, legs: J.leg, armR: new T.Group(), armL: new T.Group(), kind: r.body, look, rides: true };
  const long = J.skirt.children.length > 0, mitt = z.limb, armK = z.arm, L1 = UPPER * armK, L2 = FORE * armK;
  // weapons: right, left
  const gear = (R.arsenal ? R.arsenal(c) : ['sword', null]), held = [0, 1].map((n) => { const make = gear[n] && R.weapons[gear[n]]; if (!make) return null; const o = at(top, 0, 0, 0), info = make(K, c, o) || {}; K.bake(o, Array(3).fill(z.arms || Math.sqrt(z.trunk * z.head) * .98)); const e = Object.assign({ hold: 'one' }, info, { g: o, k: z.arms || Math.sqrt(z.trunk * z.head) * .98 }); if (info.after) e.draw = info.after(o, e.k); if (info.tip) { e.node = at(o, ...info.tip.map((q) => q * e.k)); } return e; });
  const tb = [z.deep * z.wide, z.trunk, z.wide], lb = [z.limb * z.wide, 1, z.limb * z.wide]; let tris = 0; const oven = (q, s) => { K.bake(q, s); tris += q.userData.tris; };
  J.leg.forEach((q) => oven(q, [lb[0], z.leg, lb[2]])); oven(J.torso, tb); oven(J.skirt, [tb[0], (hip + .29 * z.trunk) / 1.24, tb[2]]); oven(J.head, [z.head, z.head, z.head]); oven(J.cape, [1, (hip + .98 * z.trunk) / 1.93, z.wide]); J.upper.forEach((q) => oven(q, [lb[0], armK, lb[2]])); J.fore.forEach((q) => oven(q, [mitt * z.wide ** .5, armK, mitt * z.wide ** .5])); held.forEach((h) => h && (tris += h.g.userData.tris)); out.tris = tris;
  out.head = J.head.position.y; out.tall = J.head.position.y + (suit.high || .45) * z.head; const [right, left] = held, two = right && right.hold === 'two', staff = right && right.hold === 'staff', shield = left && left.hold === 'shield', bow = r.cls === 'Hunter' && R.hunter;

  // ---- moving ----
  // Arms go from the shoulder to where the hand is, bent at the elbow, which is pushed towards (ex, ey, ez).
  const S = J.upper.map((q) => q.position.clone()), mid = new T.Vector3(), hand = [new T.Vector3(), new T.Vector3()], aim = (q, a, b) => { q.position.copy(a); v.subVectors(b, a).normalize(); q.quaternion.setFromUnitVectors(DOWN, v); };
  const reach = (n, ex, ey, ez) => { const a = S[n], h = hand[n], d0 = a.distanceTo(h), far = (L1 + L2) * .985; if (d0 > far) h.sub(a).multiplyScalar(far / d0).add(a); const d = Math.min(far, d0), k = Math.sqrt(Math.max(0, L1 * L1 - d * d / 4)); v.subVectors(h, a).normalize(); az.set(ex, ey, ez); az.addScaledVector(v, -az.dot(v)).normalize(); mid.addVectors(a, h).multiplyScalar(.5).addScaledVector(az, k); aim(J.upper[n], a, mid); aim(J.fore[n], mid, h); };
  // A weapon in a hand: `d` = where its blade points, `e` = where its edge looks
  const hold = (w, h, d, e) => { w.g.position.copy(h); ay.set(d[0], d[1], d[2]).normalize(); ax.set(e[0], e[1], e[2]); ax.addScaledVector(ay, -ax.dot(ay)).normalize(); az.crossVectors(ax, ay); w.g.quaternion.setFromRotationMatrix(mb.makeBasis(ax, ay, az)); };
  // A pose of one hand: h = [ahead, up, out] from the shoulder in arm lengths, d = the blade's direction, e = its edge. Right hand's words; the left one mirrors them.
  const P = (h, d, e) => [...h, ...d, ...e], blend = (a, b, k) => a.map((q, i) => lerp(q, b[i], k)), arm = L1 + L2;
  const set = (n, w, p, elbow = [-.5, -.8, .5]) => { const s = n ? -1 : 1; hand[n].set(S[n].x + p[0] * arm, S[n].y + p[1] * arm, S[n].z + p[2] * arm * s); reach(n, elbow[0], elbow[1], elbow[2] * s); if (w) hold(w, hand[n], [p[3], p[4], p[5] * s], [p[6], p[7], p[8] * s]); };
  const ONE = { rest: P([.42, -.6, .2], [.55, .68, .42], [-.6, 0, .8]), won: P([.05, .93, .12], [.05, 1, .12], [1, 0, 0]), cuts: [ // [wound up, landed]
    [P([-.12, .62, .22], [-.7, .75, .1], [.7, .7, 0]), P([.86, -.28, -.1], [.93, -.38, -.1], [-.4, -1, 0])],      // overhead
    [P([.05, .2, .72], [-.35, .55, .85], [.8, 0, -.6]), P([.78, -.15, -.45], [.75, .05, -.75], [.2, 0, -1])],     // across
    [P([-.3, -.3, .3], [1, .12, 0], [0, -1, 0]), P([.94, -.02, -.12], [1, .02, -.05], [0, -1, 0])]] };            // thrust
  const TWO = { rest: P([.46, -.5, -.18], [.45, .65, .75], [-.7, 0, .7]), won: P([.1, .8, -.2], [0, 1, .2], [1, 0, 0]), cuts: [[P([.05, .55, -.12], [-.75, .7, .35], [.7, .7, 0]), P([.74, -.4, -.42], [.95, -.3, -.05], [-.3, -1, 0])], [P([-.05, .05, .5], [-.55, .4, .85], [.8, 0, -.6]), P([.66, -.25, -.42], [.8, 0, -.7], [.3, 0, -1])]] };
  const STAFF = { rest: P([.55, -.42, .2], [.06, 1, .06], [1, 0, 0]), cast: P([.78, .05, .02], [.5, .87, 0], [1, 0, 0]), won: P([.15, .85, .15], [0, 1, .1], [1, 0, 0]) };
  const swing = (m, wait, gone, i, n) => { // from the last blow back to rest, then up and down again onto the next: it lands exactly on the log's moment
    const one = (t) => m.cuts[Math.floor(K.hash(t * 3.7 + i + n) * m.cuts.length)]; let p = m.rest; if (gone < .45) p = blend(one(out.lastHit)[1], p, ease((gone - .06) / .39));
    if (wait < .34) { const q = 1 - wait / .34, c = one(out.nextHit); p = q < .62 ? blend(p, c[0], ease(q / .62)) : blend(c[0], c[1], ((q - .62) / .38) ** 1.6); } return p; };
  const tip = right && right.node || left && left.node; if (tip && (staff || right && right.light || left && left.light)) out.light = (o) => tip.getWorldPosition(o), out.glow = right && right.light || left && left.light || '#ffffff';
  out.archer = bow ? K.archer(out, { J, z, S, hand, reach, left: held[1] || held[0], hold, arm }) : null; const f0 = J.head.rotation;

  // t; i raider; walk 0..1; step the stride in radians; act 1 fading after a deed; wait and gone = seconds to the next and from the last deed; over = seconds since the kill or -1; fell = since they dropped or -1
  out.pose = (t, { i, walk, step, act, over, fell, wait = 9, gone = 9 }) => {
    const won = over > .6, dead = fell >= 0 ? cl(fell / .4) : 0, b = Math.sin(t * 2.1 + i * 1.7), sway = Math.sin(step) * walk; out.lastHit = Math.round((t - gone) * 100); out.nextHit = Math.round((t + wait) * 100);
    J.leg.forEach((l, j) => { if (!dead) l.rotation.z = Math.sin(step + j * PI) * (long ? .35 : .8) * walk; }); J.torso.scale.y = 1 + b * .012; f0.z = b * .02 - .1 * act + .12 * walk; f0.y = Math.sin(t * .7 + i * 2.3) * .1 * (1 - walk);
    J.cape.rotation.z = -((race.tail ? .3 : .1) + walk * .75 + Math.sin(t * 3 + i) * .04 + walk * Math.sin(step * 2) * .08); if (long) { J.skirt.rotation.z = -.12 * walk; J.skirt.rotation.x = Math.sin(step) * .06 * walk; }
    top.rotation.y = 0; top.rotation.x = 0;
    if (dead) { set(0, right, blend(STAFF.rest, P([-.2, .8, .6], [-.5, .3, 1], [1, 0, 0]), dead)); set(1, left, blend(ONE.rest, P([.1, .75, .7], [-.3, .4, 1], [1, 0, 0]), dead)); return; }
    if (out.archer) return out.archer(t, { i, walk, step, act, over, fell });
    if (won) { const k = Math.sin(t * 9 + i) * .06; const p = (two ? TWO : staff ? STAFF : ONE).won.slice(); p[1] += k; set(0, right, p, [-.3, 0, 1]); if (two) grip(); else { const q = ONE.won.slice(); q[1] -= k; set(1, left, q, [-.3, 0, 1]); } return; }
    if (two) { const p = swing(TWO, wait, gone, i, 0); top.rotation.y = (p[2] + .18) * .9; set(0, right, p, [-.3, -.6, .9]); grip(); return; }
    if (staff) { const wind = wait < .4 ? ease(1 - wait / .4) : 0, k = Math.max(gone < .5 ? 1 - ease(gone / .5) : 0, wind * .8), p = blend(STAFF.rest, STAFF.cast, k); p[1] += sway * .03; set(0, right, p);
      const l = blend(P([.18 - sway * .3, -.86, .22], [1, .3, 0], [0, 1, 0]), P([.72, .12 + wind * .2, .1], [1, .4, 0], [0, 1, 0]), k); set(1, left, left ? blend(P([.45, -.5, .1], [.3, .95, 0], [1, 0, 0]), P([.6, -.2, .12], [.3, .95, 0], [1, 0, 0]), k) : l); return; }
    const other = left && !shield && !left.idle && Math.floor(out.nextHit * .37) % 2, both = left && !shield && !left.idle; // two weapons take turns
    const lastOther = both && Math.floor(out.lastHit * .37) % 2, pr = swing(ONE, both && other ? 9 : wait, both && lastOther ? 9 : gone, i, 0); top.rotation.y = (pr[2] - ONE.rest[2]) * .7; pr[0] -= sway * .12; set(0, right, pr);
    if (shield) set(1, left, P([.5 + act * .06, -.42 + b * .01, .05], [0, 1, 0], [-.45, 0, .9]), [-.2, -.6, .9]);
    else if (both) { const pl = swing(ONE, other ? wait : 9, lastOther ? gone : 9, i, 5); top.rotation.y -= (pl[2] - ONE.rest[2]) * .7; pl[0] += sway * .12; set(1, left, pl); }
    else set(1, left, left ? P([.45, -.42 + act * .2, .05], [.2, 1, 0], [1, 0, 0]) : P([.15 + sway * .3, -.88, .2], [1, 0, 0], [0, 1, 0])); };
  // the left hand takes the same handle further down (or up)
  function grip() { ay.set(0, 1, 0).applyQuaternion(right.g.quaternion); hand[1].copy(hand[0]).addScaledVector(ay, (right.second === undefined ? -.3 : right.second) * right.k); reach(1, -.2, -.7, -.7); }
  // Which hand lands the blow at the time `hit`, and how: 'over' (down from above), 'across' (from their right to their left; mirrored for the left hand) or 'thrust'
  out.cut = (i, hit) => { const n = Math.round(hit * 100), off = left && !shield && !left.idle && !two && !staff && Math.floor(n * .37) % 2, k = off ? 5 : 0, list = two ? ['over', 'across'] : ['over', 'across', 'thrust']; return { left: !!off, how: list[Math.floor(K.hash(n * 3.7 + i + k) * list.length)] }; };
  if (K.low) return out; K.low = true; let simple; try { simple = R.figure(r).g; } finally { K.low = false; } const weld = K.weld(g, simple); out.tris = weld.full; out.lite = weld.lite;
  // Up close everything, small on the screen the simple shape: `cam` and the picture's height in pixels
  out.near = (cam, px) => { const d = v.setFromMatrixPosition(cam.matrixWorld).distanceTo(g.position), size = out.tall * g.scale.y / (2 * d * Math.tan(cam.fov * PI / 360) / cam.zoom) * px; weld.show(size > 150); }; out.show = weld.show;
  made.set(r, out); return out; };
R.figOf = (r) => made.get(r); // the last figure made for a raider: .tall and .cut, before its g.scale
// The bow stands along y with its string towards -x; the string and the arrow move, so they stay out of the oven.
R.weapons.bow = (K, c, g) => {
  const W = [[-.4, 1.38], [-.2, 1.22], [.1, .8], [.13, .34], [0, 0], [.13, -.34], [.1, -.8], [-.2, -1.22], [-.4, -1.38]], wood = K.pick(['#a8622a', '#7a4a86', '#3f7a5a', '#8a3b2a'], c.seed + 1.9), feather = K.pick(['#d8392f', '#ffcf3a', '#3aa0e0', '#f2f2ea', '#e04a7a'], c.seed + .5);
  K.put(g, K.lock(W.map(([x, y]) => [x, y, 0]), [.03, .07, .1, .085, .07, .085, .1, .07, .03], .8, 8, 26), K.matte(wood)); K.put(g, K.cyl(.095, .095, .34, 9), K.matte('#4a2d18')); K.both((s) => { K.put(g, K.ball(.08, 1, 1, 1, 8), K.metal('#f0c64e'), [-.4, s * 1.38, 0]); K.put(g, K.cyl(.115, .115, .07, 9), K.metal('#f0c64e'), [.02, s * .2, 0]); K.put(g, K.cone(.06, .3, 6), K.metal('#f0c64e'), [.26, s * .62, 0], [0, 0, s * -.9]); });
  return { hold: 'bow', after(g, k) { const up = new T.Vector3(0, 1, 0), q = new T.Vector3(), n = new T.Vector3(), live = K.group(g, null, null, k), half = [1, -1].map((s) => { const o = K.group(live); K.put(o, K.cyl(.02, .02, 1, 5), K.glow('#fff3cf')); K.bake(o); const end = new T.Vector3(-.4, s * 1.38, 0); return () => { q.subVectors(end, n); const d = q.length(); o.position.addVectors(end, n).multiplyScalar(.5); o.scale.set(1, d, 1); o.quaternion.setFromUnitVectors(up, q.multiplyScalar(1 / d)); }; }), dart = K.group(live);
    K.put(dart, K.cyl(.035, .035, 1.35, 6), K.matte('#c08a4c'), [.67, 0, 0], [0, 0, PI / 2]); K.put(dart, K.cone(.09, .26, 6), K.metal('#e4ebf2'), [1.44, 0, 0], [0, 0, -PI / 2]); K.put(dart, K.box(.3, .22, .03), K.matte(feather), [.16, 0, 0]); K.put(dart, K.box(.3, .03, .22), K.matte(feather), [.16, 0, 0]); K.bake(dart);
    return (draw, hum, armed) => { n.set(-.4 - .7 * draw + hum, 0, 0); half[0](); half[1](); dart.position.copy(n); dart.scale.setScalar(armed ? 1 : 0); }; } }; };
// Hunters: the pull of the bow and the shots come from hunters.js (R.hunter.hold), so the arrows leave in time with the log.
K.archer = (out, { J, z, S, hand, reach, left, arm }) => { if (!left || !left.draw) return null; const { top } = out, k = left.k, y0 = S[0].y;
  return (t, { i, walk, step, act, over }) => { const h = R.hunter.hold(i, t), won = over > .6, up = won ? 0 : h.up, draw = up * h.draw, turn = -.95 * up, back = h.gone < .28 && up ? 1 - h.gone / .28 : 0, c = Math.cos(turn), s = Math.sin(turn), ahead = (x, y, q) => [x * c - q * s, y, x * s + q * c], mix = (o, a, b, w) => o.set(lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)), sway = Math.sin(step) * .3 * walk, side = S[0].z;
    top.rotation.y = turn; J.head.rotation.y = -turn * .9; const L = ahead(.92 * arm + .06, y0 + .02, -.06), low = [.3 * arm + sway * .6, y0 - .68 * arm, -side * 1.35]; mix(hand[1], low, L, up); if (won) hand[1].set(.1, y0 + .9 * arm + Math.sin(t * 9 + i) * .06, -side * 1.3);
    const N = ahead(.92 * arm + .06 - (.36 + .5 * draw) * k, y0 + .02, -.06), far = up * (draw > .02 ? 0 : Math.sin(cl((h.gone - .2) / .5) * PI)); mix(hand[0], [.25 * arm - sway * .6 + act * .5 * (1 - up), y0 - .68 * arm + act * .4 * (1 - up), side * 1.3], N, up); if (back) { const B = ahead(-.4 * arm, y0 + .05, .5 * arm); hand[0].lerp(v.fromArray(B), Math.sin(back * PI * .5)); } if (far > 0) hand[0].lerp(v.set(-.38 * z.wide, y0 + .42 * z.trunk, side * .85), far); if (won) hand[0].set(.15, y0 + .88 * arm, side * 1.3);
    reach(1, 0, -1, -.3); reach(0, -.8 * up, lerp(-.8, .25, up), .5); left.g.position.copy(hand[1]); left.g.rotation.set(won ? .2 : 0, -turn, up ? lerp(-.95, 0, up) : won ? -.3 : -.95); left.draw(draw, back ? Math.sin(h.gone * 70) * .1 * back : 0, up > .5 && h.armed && draw > .02); }; };
})(globalThis.REPLAY);
