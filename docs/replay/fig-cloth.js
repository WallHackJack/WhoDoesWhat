// Outfits of cloth and leather: Priest, Mage, Warlock, Rogue, Druid. Made for the mannequin of FIGURES.md; figures.js stretches them to every race.
(function (R) {
'use strict';
const K = R.figKit; R.outfits = R.outfits || {};
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, cl = (x) => Math.max(0, Math.min(1, x)), val = (f, x) => typeof f === 'function' ? f(x) : f;
// ---- shapes of cloth ----
// A net of nu x nv squares: fn(u, v) says where each knot lies. u runs from the front (+x) to the right (+z) and v downwards, then its outside is outside.
const net = (nu, nv, fn) => { let i = 0; if (K.low) { nu = Math.min(nu, 9); nv = Math.min(nv, 3); } return K.bend(K.lathe(Array.from({ length: nv + 1 }, (_, j) => [1, j]), nu), (p) => { const u = Math.floor(i / (nv + 1)) / nu, v = i % (nv + 1) / nv; i++; const q = fn(u, v); p.x = q[0]; p.y = q[1]; p.z = q[2]; }); };
// A net that closes round the back: the seam is smoothed
const round = (nu, nv, fn) => { if (K.low) { nu = Math.min(nu, 9); nv = Math.min(nv, 3); } const g = net(nu, nv, (u, v) => fn(PI + u * TAU, v)), n = g.attributes.normal, w = nv + 1; for (let j = 0; j < w; j++) { const a = j, b = nu * w + j, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; };
// A smooth number along a list, t = 0..1; `line` the same for [height, radius] pairs
const run = (l, t) => { const q = cl(t) * (l.length - 1), i = Math.min(l.length - 2, q | 0), k = q - i, a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; return b + .5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };
const line = (l) => (y) => { let i = 0; while (i < l.length - 2 && y < l[i + 1][0]) i++; const [y0, r0] = l[i], [y1, r1] = l[i + 1], k = cl((y0 - y) / (y0 - y1)), h = y0 - y1, m = (j) => j <= 0 || j >= l.length - 1 ? (j <= 0 ? (l[0][1] - l[1][1]) / (l[0][0] - l[1][0]) : (r0 - r1) / h) : (l[j - 1][1] - l[j + 1][1]) / (l[j - 1][0] - l[j + 1][0]); const a = -m(i) * h, b = -m(i + 1) * h; return r0 + k * (a + k * (3 * (r1 - r0) - 2 * a - b + k * (2 * (r0 - r1) + a + b))); };
// A piece that lies on a body P(angle, height, off): from angle a to b and height y0 down to y1 (numbers, or a, b by v and y0, y1 by u)
const patch = (P, a, b, y0, y1, off = .02, nu = 6, nv = 4) => net(nu, nv, (u, v) => { const A = val(a, v), B = val(b, v), Y = val(y0, u), Z = val(y1, u); return P(A + (B - A) * u, Y + (Z - Y) * v, off); });
const belt = (P, y0, y1, off = .02, nu = 18, nv = 1) => round(nu, nv, (p, v) => P(p, y0 + (y1 - y0) * v, off));
// A cord along a path of a body: list of [angle, height]
const cord = (P, list, r, off = .02, n = 5, steps = 12) => K.lock(list.map(([p, y]) => P(p, y, off)), r, 1, n, steps);
// A place on a body to pin something to: there +x looks away from it and y up
const pin = (g, P, p, y, off = .03, size) => { const a = P(p, y + .03, off), b = P(p, y - .03, off), m = P(p, y, off), d = Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2]); return K.group(g, m, [0, -p, Math.atan2(d, a[1] - b[1])], size); };

// ---- the body under it ----
const chest = (c, k = 1) => { const f = c.female, r = line(f ? [[1.1, .15], [1.02, .24], [.93, .36], [.76, .4], [.55, .345], [.32, .27], [.12, .32], [-.1, .36]] : [[1.1, .16], [1.02, .27], [.93, .4], [.76, .43], [.55, .385], [.32, .325], [.12, .33], [-.1, .35]]); return (p, y, off = 0) => { const q = r(y) * k + off; return [cos(p) * q * .84 + (f && cos(p) > 0 ? .03 : .01) * Math.exp(-(((y - .72) / .16) ** 2)) * cos(p) * 1.5, y, sin(p) * q]; }; };
// A long skirt, a bell with folds; the front stays smooth for a panel
const bell = (c, { hem = .74, folds = 9, amp = .06, turn = 0, hip = 0 } = {}) => { const w = c.female ? .285 : .33, r = line([[0, w], [-.16, w + .075 + hip], [-.45, w + .13 + hip], [-.85, hem * .79], [-1.22, hem]]); return (p, y, off = 0) => { const a = Math.abs(Math.atan2(sin(p), cos(p))), k = cl((a - .4) / .35) * cl(-y / 1.1), q = r(y) * (1 + amp * k * sin(folds * a + turn)) + off; return [cos(p) * q * (cos(p) > 0 ? 1 : .92), y, sin(p) * q]; }; };
const HEM = -1.215;
const skirt = (J, P, paint, nu = 40) => K.put(J.skirt, round(nu, 6, (p, v) => P(p, HEM * v ** .9)), paint);
const legs = (c, J, m, boot) => J.leg.forEach((g) => { K.put(g, K.cyl(.15, .12, .8, 7), m, [0, -.4, 0]); K.foot(c, g, boot); });
const trunk = (J, P, paint, low = -.06, nu = 14) => K.put(J.torso, round(nu, 6, (p, v) => P(p, 1.08 + (low - 1.08) * v)), paint);
// Arms in cloth: the sleeve opens like a bell towards the hand and hangs down when the arm is raised
const sleeves = (c, J, paint, cuff, { wide = .25, hang = .8, glove, lining = '#1c1622', band = .1, top = .175 } = {}) => {
  J.upper.forEach((g) => K.put(g, round(9, 4, (p, v) => { const r = run([.08, top, top * .98, .15, .14], v); return [cos(p) * r, .1 - .62 * v, sin(p) * r]; }), paint));
  const S = (p, v, off = 0) => { const r = run([.1, .145, .165, .2, wide], v) + off, back = cl(-cos(p)) ** 1.5; return [cos(p) * r - back * hang * wide * v * v, .06 - .46 * v - back * .03 * v, sin(p) * r]; };
  J.fore.forEach((g) => { K.put(g, round(12, 4, (p, v) => S(p, v)), paint); K.put(g, round(12, 1, (p, v) => S(p, 1 - band * 2 * (1 - v) + .02 * v, .014)), cuff); K.put(g, round(8, 1, (p, v) => { const q = S(p, .93, -.01); return [q[0] * v, -.33, q[2] * v]; }), K.cloth(lining)); K.hand(c, g, glove); }); return S; };
// A small cape round neck and shoulders
const MANTLE = (rx = .4, rz = .58, low = .76) => (p, v, off = 0) => { const k = v; return [cos(p) * (run([.17, .27, .36, rx], k) + off), run([1.12, 1.07, .97, low], k) + off * .5 - .13 * cl(cos(p)) ** 2 * (1 - k * .75), sin(p) * (run([.17, .34, .5, rz], k) + off)]; };
const mantle = (g, M, paint, edge, nu = 24, jag) => { const e = (p) => jag ? jag(p) : 1; K.put(g, round(nu, 4, (p, v) => M(p, v * e(p))), paint); if (edge) K.put(g, round(nu, 1, (p, v) => M(p, e(p) * (.86 + .15 * v), .012)), edge); };
// A hood: open round the face, then closing over the brow; `path` = middle and width from the neck up to the tip
const hood = (g, paint, rim, { tip = [-.42, .74], brow = .27, open = .88, big = 1, low, rimR = .032, nu = 18 } = {}) => {
  const up = (k) => .33 + (tip[1] - .33) * k, r = line([[tip[1], .015], [up(.7), low ? .115 : .105], [up(.33), low ? .25 : .24], [.33, low ? .335 : .345], [.18, low ? .385 : .4], [0, .4], [-.2, .355], [-.42, .35]]), mid = (y) => -.045 + (tip[0] + .045) * cl((y - .12) / (tip[1] - .12)) ** 1.8, H = (p, y, off = 0) => { const q = r(y) * big + off, f = cl(cos(p)) ** 2; return [mid(y) + cos(p) * q * (1 + f * (.2 + .18 * Math.exp(-(((y - .33) / .1) ** 2)))), y - .05 * f * cl(1 - Math.abs(y - brow) * 6), sin(p) * q * .98]; };
  const gap = (y) => y >= brow ? 0 : open * Math.min(1, ((brow - y) / .2)) ** .55 * (1 - .12 * cl((-y - .1) / .3)), ys = [tip[1], up(.88), up(.66), up(.33), .33, brow + .001, .2, .1, 0, -.12, -.26, -.42];
  K.put(g, net(nu, ys.length - 1, (u, v) => { const y = ys[Math.round(v * (ys.length - 1))], a = gap(y); return H(a + (TAU - 2 * a) * u, y); }), paint);
  if (rim) { const e = [-.42, -.26, -.12, 0, .1, .19, .25, brow], l = [...e.map((y) => [gap(y), y]), ...e.slice(0, -1).reverse().map((y) => [-gap(y), y])]; K.put(g, K.lock(l.map(([p, y]) => H(p, y, .004)), rimR, .8, 5, 22), rim); }
  return H; };
// A pauldron: a dome over the shoulder that sweeps up at its outer edge. In a group whose +z looks outwards.
const DOME = (rx, ry, rz, up = .1, deep = 1.65) => (p, v, off = 0) => { const a = v * deep, o = cl(sin(p)) * sin(Math.min(a, PI / 2)); return [cos(p) * sin(a) * (rx + off), cos(a) * (ry + off) + up * o * o * v, sin(p) * sin(a) * (rz + off)]; };
const dome = (g, D, paint, rim, r = .03, nu = 14, nv = 4) => { K.put(g, round(nu, nv, (p, v) => D(p, v)), paint); if (rim) K.put(g, K.lock(Array.from({ length: 13 }, (_, i) => D(-PI / 2 + i / 12 * TAU, 1, .005)), r, 1, 4, 14), rim); };
const sides = (g, pos, fn, rot) => K.both((s) => fn(K.group(K.group(g, null, null, [1, 1, s]), pos, rot), s));
// ---- small things ----
const RUNES = [[[-1, 0, 1, 0], [1, 0, .4, .6], [.2, 0, -.4, .6]], [[-1, -.5, 1, -.5], [-1, .5, 1, .5], [.4, -.5, -.3, .5]], [[-1, 0, 1, 0], [.9, 0, .2, .65], [.9, 0, .2, -.65]], [[0, -.6, 1, 0], [1, 0, 0, .6], [0, .6, -1, 0], [-1, 0, 0, -.6]], [[-1, -.5, .2, -.5], [.2, -.5, 1, .4], [-.5, .5, .4, .5], [-1, -.5, -.5, .5]]];
const rune = (g, n, size, m) => { for (const [a, b, c, d] of RUNES[n % RUNES.length]) K.put(g, K.box(.02, Math.hypot(c - a, d - b) * size + .02, .032), m, [0, (a + c) / 2 * size, (b + d) / 2 * size], [Math.atan2(d - b, c - a), 0, 0]); };
const leafGeo = (l, w, curl = .1, at = .4, nv = 4) => net(4, nv, (u, v) => { const q = u * 2 - 1, b = w * (v < at ? sin(v / at * PI / 2) : cos((v - at) / (1 - at) * PI / 2)) * .98 + .004; return [curl * sin(v * 2.4) - Math.abs(q) * b * .3, -l * v, -q * b]; });
const star = (r, k = .45, n = 5) => K.sheet(Array.from({ length: n * 2 }, (_, i) => [sin(i * PI / n) * (i % 2 ? r * k : r), cos(i * PI / n) * (i % 2 ? r * k : r)]), .03);
const moon = (r, t = .05) => K.sheet([...Array.from({ length: 11 }, (_, i) => { const a = .55 + i / 10 * (TAU - 1.1); return [cos(a) * r, sin(a) * r]; }), ...Array.from({ length: 9 }, (_, i) => { const a = TAU - .75 - i / 8 * (TAU - 1.5); return [r * .3 + cos(a) * r * .74, sin(a) * r * .74]; })], t);
const skull = (g, bone, eye) => { K.put(g, K.ball(.15, 1.05, .95, .95, 9), bone, [0, .04, 0]); K.put(g, K.slab(.15, .1, .16, .03), bone, [.07, -.09, 0]); K.both((s) => { K.put(g, K.gem(.062, 0).scale(.6, 1, 1), K.matte('#120d16'), [.125, .03, s * .06]); K.put(g, K.gem(.035, 0), eye, [.145, .03, s * .06]); }); for (const z of [-.045, 0, .045]) K.put(g, K.box(.02, .06, .012), K.matte('#2a2230'), [.146, -.1, z]); };
const antler = (g, m, k = 1, n = 5) => { const L = (p, r, s = 6) => K.put(g, K.lock(p.map((q) => q.map((x) => x * k)), r.map((x) => x * k), 1, n, s), m); L([[0, 0, 0], [-.06, .2, .14], [-.1, .42, .2], [0, .68, .16]], [.064, .054, .046, .008], 6); L([[-.05, .17, .12], [.1, .28, .16], [.17, .42, .15]], [.045, .037, .006], 4); L([[-.1, .38, .19], [-.18, .52, .3], [-.17, .68, .34]], [.043, .035, .006], 4); };
const buckle = (g, m, gem, k = 1) => { K.put(g, K.slab(.05, .17 * k, .2 * k, .02), m); if (gem) K.put(g, K.gem(.065 * k, 1), gem, [.03, 0, 0], null, [.7, 1, 1]); };

// ---- Priest: the old plain bell and pointed hood, finer ----
R.outfits.Priest = (K, c, J) => {
  const dark = c.spec === 'Shadow', v = K.hash(c.seed + 4.1), gold = dark ? '#cfc0f2' : '#e0ae3c', main = dark ? K.cloth('#17111f', '#372a4a') : K.cloth('#cdbfa6', '#f3ecdc'), body = dark ? K.cloth('#251b33', '#372a4a') : K.cloth('#e3d9c4', '#f3ecdc'), trim = dark ? K.metal('#9c86d8', '#ddd0fa') : K.metal('#c98f28', '#f4cb5e'), under = dark ? K.cloth('#4a2a78', '#6d41a8') : K.cloth(c.spec === 'Discipline' ? '#7f9fc4' : '#c9a25a', c.spec === 'Discipline' ? '#b9d2e8' : '#ecd49a'), light = dark ? '#b56bff' : c.spec === 'Discipline' ? '#bfe6ff' : '#fff0a8';
  const P = chest(c), S = bell(c, { hem: .77, folds: 8, amp: .045 });
  legs(c, J, main, dark ? '#2a2036' : '#b08a4a'); trunk(J, P, body); skirt(J, S, main);
  K.put(J.skirt, belt(S, HEM + .15, HEM, .014, 40), trim); K.put(J.skirt, belt(S, HEM + .225, HEM + .195, .012, 40), trim);
  // the golden sash: from the left shoulder over the chest to the belt, then down the front
  if (v < .6) K.put(J.torso, net(9, 2, (u, k) => { const p = -1.25 + u * 1.75; return P(p, 1 - .68 * u + (.5 - k) * .2, .028); }), trim);
  K.put(J.skirt, patch(S, (k) => .02 - .02 * k, (k) => .5 - .1 * k, 0, (u) => HEM + .3 - .1 * (1 - Math.abs(u * 2 - 1)), .03, 4, 6), trim);
  K.put(J.skirt, patch(S, (k) => .11 - .02 * k, (k) => .41 - .1 * k, -.1, (u) => HEM + .37 - .1 * (1 - Math.abs(u * 2 - 1)), .042, 4, 6), under);
  { const q = pin(J.skirt, S, .24, -.6, .055); K.put(q, K.box(.02, .24, .045), trim); K.put(q, K.box(.02, .045, .15), trim, [0, .04, 0]); K.put(q, K.gem(.035, 0), K.glow(light), [.012, .04, 0]); }
  // belt and its cord
  K.put(J.torso, belt(P, .385, .262, .042, 24), trim); K.put(J.torso, cord(P, [[.5, .28], [.62, .1], [.7, -.12], [.72, -.36]].map(([p, y]) => [p, y]), .022, .1, 5, 8), trim);
  buckle(K.group(J.torso, P(0, .29, .05)), trim, K.glow(light), 1.05);
  // shoulders: small, round and golden, on a short cape
  const M = MANTLE(.4, .56, .8); mantle(J.torso, M, body, trim); { const q = pin(J.skirt, S, PI, -.62, .03); K.put(q, K.slab(.03, .34, .06, .012), trim); K.put(q, K.slab(.03, .06, .22, .012), trim, [0, .06, 0]); K.put(q, K.gem(.05, 0), K.glow(light), [.015, .06, 0]); }
  sides(J.torso, [0, 1, .49], (q) => { K.put(q, K.ball(.225, 1.05, .8, 1, 12), trim); K.put(q, K.ring(.19, .024, 16, 5), trim, [0, -.03, 0], [PI / 2, 0, 0]); K.put(q, K.gem(.075, 1), K.glow(light), [.03, .165, .05], null, [1, .7, 1]); }, [.25, 0, 0]);
  sleeves(c, J, main, trim, { wide: .27, hang: .95, lining: dark ? '#4a2a78' : '#b98f4c' });
  const H = hood(J.head, main, trim, { tip: [-.38, .7] }); K.put(J.head, K.lock([.29, .36, .45, .54, .64, .7].map((y) => H(0, y, .008)), [.034, .03, .026, .02, .012], .7, 5, 10), trim);
  if (v < .3) { const h = K.group(J.head, [-.36, .32, 0], [0, 0, .28]); K.put(h, K.ring(.47, .028, 26, 6), K.glow(light), null, [0, PI / 2, 0]); for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; K.put(h, K.cone(.035, i % 2 ? .13 : .2, 4), K.glow(light), [0, cos(a) * (i % 2 ? .56 : .6), sin(a) * (i % 2 ? .56 : .6)], [a, 0, 0]); } }
  else { K.put(J.head, belt((p, y, o) => H(p, y + cos(p) * .03, o), .35, .29, .015, 16), trim); K.put(J.head, K.gem(.06, 1), K.glow(light), H(0, .34, .03), null, [.6, 1.3, 1]); }
  if (v >= .6) K.both((s) => K.put(J.torso, patch((p, y, o) => P(p, y, o), s * .16, s * .46, .98, .37, .04, 2, 6), under)); // a stole
  return { cover: 'hood', high: .76 };
};

// ---- Mage: a big soft hat, or a high collar and good hair ----
R.outfits.Mage = (K, c, J) => {
  const look = { Fire: { robe: ['#5e0f1c', '#c4302a'], over: ['#8c1a1c', '#e2502c'], in: ['#d9601f', '#f7b04a'], trim: ['#c98a24', '#ffd261'], glow: '#ffb03a', hot: '#ff6a1e', dark: '#4a0d1a', acc: ['#2592bd', '#58d2f2'] }, Frost: { robe: ['#1c4f96', '#3a9fdc'], over: ['#3d9bd6', '#86d8f6'], in: ['#b9d9ea', '#f0f8fc'], trim: ['#a9c3d6', '#f2f9ff'], glow: '#c4f7ff', hot: '#6fdcff', dark: '#1d4a80', acc: ['#e3f1f8', '#ffffff'] }, Arcane: { robe: ['#231f73', '#4a48cc'], over: ['#33309a', '#6a5fe6'], in: ['#2f9fce', '#6fdcf7'], trim: ['#c08a2a', '#ffd76a'], glow: '#9fe4ff', hot: '#c78bff', dark: '#1a1858', acc: ['#2f9fce', '#6fdcf7'] } }, L = look[c.spec] || look.Frost;
  const spec = look[c.spec] ? c.spec : 'Frost', hat = K.hash(c.seed + 2.7) < .6, trim = K.metal(...L.trim), robe = K.cloth(...L.robe), over = K.cloth(...L.over), inn = K.cloth(...L.in), acc = K.cloth(...L.acc), glow = K.glow(L.glow), P = chest(c), S = bell(c, { hem: .72, folds: 9 }), O = bell(c, { hem: .8, folds: 7, amp: .05, hip: .035 });
  legs(c, J, robe, L.dark); trunk(J, P, K.cloth(L.over[0], L.over[1])); K.put(J.skirt, patch(S, -1, 1, 0, HEM, 0, 12, 4), inn);
  // the coat over it is open in front and sweeps back
  const lo = (u) => HEM + .1 - .02 * sin(u * PI), a0 = (k) => .3 + .42 * k; K.put(J.skirt, patch(O, a0, (k) => TAU - a0(k), 0, lo, .035, 30, 5), robe);
  K.put(J.skirt, net(30, 1, (u, k) => { const a = a0(1), y = lo(u) + .14 * (1 - k); return O(a + (TAU - 2 * a) * u, y, .05); }), trim); K.both((s) => K.put(J.skirt, cord(O, [0, .25, .5, .75, .93].map((k) => [s * a0(k), k * (HEM + .1)]), .03, .045, 5, 9), trim));
  // front panel with runes
  K.put(J.skirt, patch(S, (k) => -.27 + .02 * k, (k) => .27 - .02 * k, 0, (u) => HEM + .2 - .13 * (1 - Math.abs(u * 2 - 1)), .03, 4, 6), acc); K.both((s) => K.put(J.skirt, cord(S, [[s * .27, -.02], [s * .26, -.6], [s * .25, HEM + .2]], .016, .035, 4, 6), trim)); K.put(J.skirt, cord(S, [[-.25, HEM + .2], [0, HEM + .07], [.25, HEM + .2]], .016, .035, 4, 6), trim);
  for (let i = 0; i < 3; i++) rune(pin(J.skirt, S, 0, -.3 - i * .27, .045), c.seed + i, .072 + i * .012, spec === 'Frost' ? K.glow('#38b8f0') : K.glow(spec === 'Fire' ? '#fff0a0' : '#ffffff'));
  for (const p of [1.5, 2.45, 3.83, 4.78]) rune(pin(J.skirt, O, p, HEM + .4, .055), c.seed + Math.round(p * 3), .07, glow);
  // chest: crossed folds, a broad belt with a stone
  K.both((s) => K.put(J.torso, net(5, 2, (u, k) => P(s * (.75 - .85 * u), 1.02 - .7 * u + (k - .5) * .1, .025)), trim)); K.put(J.torso, belt(P, .4, .235, .035, 16), K.matte(L.dark)); for (const y of [.405, .24]) K.put(J.torso, belt(P, y + .02, y - .02, .05, 16), trim); buckle(K.group(J.torso, P(0, .29, .055)), trim, glow, 1.3);
  const M = MANTLE(.41, .56, .8); mantle(J.torso, M, robe, trim, 20, (p) => 1 + .2 * cl(1 - Math.abs(sin(p)) * 1.8));
  sleeves(c, J, over, trim, { wide: .29, hang: 1.05, lining: L.in[0], glove: null, top: .185 });
  // shoulders: two layers sweeping up, and what burns, freezes or floats on them
  sides(J.torso, [0, .98, .5], (q, s) => {
    dome(q, DOME(.3, .15, .33, .2), robe, trim, .03); const u = K.group(q, [0, .1, -.01]), w = hat ? K.group(u, [0, .03, .11], [.35, 0, 0], .72) : u; dome(u, DOME(.215, .15, .24, .2), over, trim, .026, 14, 4);
    if (spec === 'Fire') for (const [x, z, h, r] of [[0, .06, .42, .085], [.13, .02, .26, .06], [-.13, .03, .3, .065]]) { K.put(w, K.lock([[x, .08, z], [x + .02, .08 + h * .4, z + .05], [x - .05, .08 + h * .75, z + .02], [x - .02, .08 + h, z + .08]], [r, r * 1.1, r * .55, .005], 1, 4, 5), K.glow('#ff5a1a', '#ffe070')); }
    else if (spec === 'Frost') for (const [x, z, h, t] of [[0, .1, .3, .35], [.13, .06, .2, .25], [-.13, .06, .23, .3], [.03, -.04, .17, -.05]]) K.put(w, K.gem(.075, 0), K.glow('#59c4ee', '#e9fcff'), [x, .12 + h * .45, z], [t, .4, -x * 2], [1, h / .1, 1]);
    else { K.put(w, K.ball(.1, 1, 1, 1, 7), K.glow('#7a5cff', '#c9f2ff'), [0, .33, .1]); K.put(w, K.ring(.165, .02, 12, 3), trim, [0, .33, .1], [1.2, .35, 0]); K.put(w, K.cone(.06, .1, 6), trim, [0, .17, .05]); }
  });
  if (hat) {
    const h = K.group(J.head, [0, 0, 0], [0, 0, .06]), bend = K.pick([1, -1], c.seed + 5.5), X = [-.03, -.06, -.12, -.24, -.36, -.42], Y = [.13, .37, .61, .78, .77, .6], Z = [0, 0, bend * .04, bend * .15, bend * .36, bend * .5], W = [.375, .3, .24, .17, .1, .012], at = (t) => [run(X, t), run(Y, t), run(Z, t)];
    const C = (p, t, off = 0) => { const a = at(t - .02), b = at(t + .02), m = at(t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, r = run(W, t) * (1 + .07 * sin(t * 24) * cl(t * 3 - .5)) + off; return [m[0] + ty * cos(p) * r, m[1] - tx * cos(p) * r, m[2] + sin(p) * r]; };
    K.put(h, round(13, 11, (p, v) => C(p, 1 - v)), robe);
    const B = (p, v, off = 0) => { const s2 = sin(p) ** 2, back = cl(-cos(p)), fr = cl(cos(p)), r = .33 + v * (.24 + .15 * s2 + .12 * back - .04 * fr); return [cos(p) * r - .03, .165 + off + .07 * cos(p) + v * v * (.1 * s2 - .09 * back + .12 * fr) - .035 * sin(v * PI) + v * .025 * sin(p * 3 + c.seed), sin(p) * r]; };
    K.put(h, round(22, 3, (p, v) => B(p, v, .012)), over); K.put(h, round(22, 3, (p, v) => B(p, v, -.012)), K.cloth(L.dark)); K.put(h, K.lock(Array.from({ length: 17 }, (_, i) => B(PI + i / 16 * TAU, 1)), .03, 1, 4, 22), trim);
    K.put(h, round(14, 1, (p, v) => C(p, .2 - .15 * v, .018)), acc); for (const t of [.21, .045]) K.put(h, round(14, 1, (p, v) => C(p, t - .025 * v, .028)), trim);
    if (K.hash(c.seed + 8.2) < .5) { const q = K.group(h, C(0, .12, .035), [0, 0, .2]); K.put(q, K.slab(.04, .17, .19, .02), trim); K.put(q, K.box(.05, .08, .1), K.matte(L.dark), [.005, 0, 0]); K.put(q, K.gem(.045, 1), glow, [.03, 0, 0]); } else K.put(h, star(.13), K.glow(L.glow), C(0, .16, .05), [0, PI / 2, 0]);
    for (const [p, t, r] of [[1.2, .34, .065], [-.9, .42, .075], [2.4, .3, .075], [3.7, .36, .07], [.35, .5, .055]]) { const m = C(p, t, .012); K.put(K.group(h, m, [0, -p, .25]), star(r), glow, null, [0, PI / 2, 0]); }
    K.put(h, K.ball(.05, 1, 1, 1, 7), K.metal(L.trim[1]), at(1)); return { cover: 'hat', high: .92 };
  }
  // the collar stands up behind the head like a fan
  const A = .95, C = (u, v, off = 0) => { const p = A + (TAU - 2 * A) * u, k = sin(u * PI), r = .22 + .3 * v ** .8 + off; return [cos(p) * r * .95 - .05 - .06 * v * k, .98 + v * (.2 + .42 * k ** .8 + .045 * Math.abs(sin(u * PI * 5))), sin(p) * r * 1.05]; };
  K.put(J.torso, net(20, 4, (u, v) => C(u, 1 - v, .012)), robe); K.put(J.torso, net(20, 4, (u, v) => C(u, 1 - v, -.012)), acc); K.put(J.torso, K.lock(Array.from({ length: 21 }, (_, i) => C(i / 20, 1)), .03, 1, 4, 26), trim); for (const u of [.1, .3, .5, .7, .9]) K.put(J.torso, K.gem(.05, 1), glow, C(u, 1.02), null, [.8, 1.4, .8]);
  return { cover: 'none', high: .5 };
};

// ---- Warlock: tatters, horns and fel light ----
R.outfits.Warlock = (K, c, J) => {
  const v = K.hash(c.seed + 3.3), fel = { Affliction: '#c07bff', Demonology: '#8dff3f', Destruction: '#a6ff3a' }[c.spec] || '#c07bff', glow = K.glow(fel), L = c.spec === 'Destruction' ? { a: ['#1f0f22', '#4b2350'], b: ['#5a1f58', '#8e3f8c'], t: ['#7a3a1c', '#d98a3a'] } : c.spec === 'Demonology' ? { a: ['#171226', '#352a5c'], b: ['#40318a', '#6d5fd0'], t: ['#5a5470', '#a9a2c4'] } : { a: ['#1a1228', '#3c2860'], b: ['#4d3a9a', '#8788ee'], t: ['#6d5a86', '#c4b6e6'] };
  const main = K.cloth(...L.a), vio = K.cloth(...L.b), trim = K.metal(...L.t), horn = K.matte('#d9cba6', '#4a3b3c'), hornUp = K.matte('#3a2c38', '#e6d8b0'), bone = K.matte('#b9aa88', '#efe6cc'), leather = K.matte('#241a24'), P = chest(c), S = bell(c, { hem: .66, folds: 7, amp: .05 }), O = bell(c, { hem: .8, folds: 8, amp: .07, hip: .03 });
  legs(c, J, main, '#1c1420'); trunk(J, P, main); K.put(J.skirt, round(18, 4, (p, k) => S(p, HEM * k)), K.cloth('#120c1a', '#2a1e3e'));
  const jag = (u) => { const q = (u * 13) % 1; return HEM + .02 + .26 * Math.abs(q - .5) * 2 * (.55 + .45 * K.hash(Math.floor(u * 13) + .5)); }, a0 = (k) => .26 + .22 * k;
  K.put(J.skirt, patch(O, a0, (k) => TAU - a0(k), 0, (u) => jag(u), .03, 52, 3), vio); K.put(J.skirt, patch(O, (k) => a0(k) + .1, (k) => TAU - a0(k) - .1, 0, (u) => -.62 + .22 * Math.abs((u * 9) % 1 - .5) * 2, .065, 36, 2), main);
  // front panel
  K.put(J.skirt, patch(S, -.27, .27, 0, (u) => HEM + .12 + .12 * Math.abs((u * 3) % 1 - .5), .04, 6, 6), main); K.both((s) => K.put(J.skirt, cord(S, [[s * .27, -.02], [s * .27, -.6], [s * .27, HEM + .2]], .02, .045, 4, 6), trim));
  for (let i = 0; i < 3; i++) rune(pin(J.skirt, S, 0, -.28 - i * .27, .05), c.seed + i + 2, .08 + i * .012, glow);
  // belt: a skull or a stone, a chain, and the grimoire
  K.put(J.torso, belt(P, .4, .24, .035, 16), leather); for (const y of [.4, .24]) K.put(J.torso, belt(P, y + .02, y - .02, .045, 16), trim); { const q = K.group(J.torso, P(0, .29, .07), null, .8); skull(q, bone, glow); }
  for (let i = 0; i < 7; i++) { const u = i / 6, m = P(-.35 - u * 1.25, .2 - .3 * sin(u * PI), .13); K.put(J.torso, K.ring(.05, .018, 5, 3), trim, m, [i % 2 ? .3 : 1.6, .5 + u, .6]); }
  { const q = K.group(J.torso, P(1.15, -.04, .17), [0, -1.15, .12]); K.put(q, K.box(.12, .34, .27), K.matte('#5a1f2a')); K.put(q, K.box(.09, .31, .255), K.matte('#d8c79c'), [0, 0, .015]); for (const y of [.13, -.13]) K.put(q, K.box(.14, .05, .285), trim, [0, y, 0]); K.put(q, K.gem(.065, 0), glow, [.05, 0, 0]); K.put(q, K.box(.03, .2, .05), leather, [0, .25, 0]); }
  // chest
  K.put(J.torso, patch(P, -.5, .5, (u) => 1.03, (u) => .4 + .1 * Math.abs(u * 2 - 1), .02, 6, 5), vio); K.both((s) => K.put(J.torso, cord(P, [[s * .5, 1.02], [s * .52, .8], [s * .3, .42]], .024, .025, 5, 7), trim)); rune(pin(J.torso, P, 0, .72, .035), c.seed + 1, .1, glow);
  const M = MANTLE(.42, .58, .74); mantle(J.torso, M, main, null, 18, (p) => 1 + .14 * sin(p * 9)); 
  sleeves(c, J, main, vio, { wide: .27, hang: 1.1, lining: '#0f0a16', glove: '#2a1c30', band: .16 });
  // shoulders
  const skulls = v > .5; sides(J.torso, [0, .98, .52], (q, s) => {
    dome(q, DOME(.31, .19, .34, .1), vio, trim, .034);
    if (skulls) { const k = K.group(q, [.03, .26, .08], [.12 * s, -.35, -.05], 1.45); skull(k, bone, glow); K.both((t) => K.put(k, K.lock([[0, .1, t * .1], [-.02, .17, t * .2], [.03, .27, t * .22]], [.045, .036, .004], 1, 5, 4), hornUp)); for (const x of [.2, -.22]) K.put(q, K.lock([[x, .02, .2], [x * 1.2, .1, .36], [x * 1.1, .28, .42]], [.055, .042, .004], 1, 5, 5), hornUp); }
    else { for (const [x, h, o, r] of [[0, .58, .3, .095], [.17, .36, .26, .07], [-.17, .42, .27, .075]]) K.put(q, K.lock([[x, .08, .06], [x * 1.25, .16, o * .85], [x * 1.3, h * .62, o * 1.15], [x * .9, h, o * .7]], [r, r * .85, r * .55, .004], 1, 5, 6), hornUp); K.put(q, K.gem(.085, 1), glow, [.2, .1, -.05], null, [.8, 1, 1]); }
  });
  if (!skulls || v > .8) { // the horned hood
    hood(J.head, main, trim, { tip: [-.36, .64], brow: .27 }); K.put(J.head, K.gem(.055, 1), glow, [.36, .33, 0], null, [.6, 1.3, .9]);
    K.both((s) => K.put(J.head, K.lock([[-.02, .24, s * .27], [-.04, .36, s * .46], [.02, .58, s * .55], [.14, .76, s * .44]], [.095, .085, .055, .004], 1, 7, 8), hornUp)); K.both((s) => K.put(J.head, K.lock([[-.02, .24, s * .27], [-.028, .285, s * .37]], .105, 1, 7, 2), trim));
    return { cover: 'hood', high: .8 };
  }
  // or a collar of spikes, hair free
  const A = 1.05, C = (u, k, off = 0) => { const p = A + (TAU - 2 * A) * u, r = .23 + .27 * k + off, up = 1 - Math.abs((u * 5) % 1 - .5) * 2; return [cos(p) * r - .08, .98 + k * (.2 + .22 * sin(u * PI) + .22 * up), sin(p) * r * 1.05]; };
  K.put(J.torso, net(30, 2, (u, k) => C(u, 1 - k, .012)), main); K.put(J.torso, net(30, 2, (u, k) => C(u, 1 - k, -.012)), vio); K.put(J.torso, K.lock(Array.from({ length: 31 }, (_, i) => C(i / 30, 1)), .022, 1, 3, 40), trim);
  return { cover: 'none', high: .5 };
};

// ---- Rogue: lean leather, a mask, bright cloth ----
R.outfits.Rogue = (K, c, J) => {
  const L = { Combat: { a: ['#2c1c18', '#5c3a2a'], b: '#221a1c' }, Assassination: { a: ['#1a2620', '#36503e'], b: '#1a1f1c' }, Subtlety: { a: ['#1b1c2e', '#3a3d5e'], b: '#17182a' } }[c.spec] || { a: ['#2c1c18', '#5c3a2a'], b: '#221a1c' }, red = K.hash(c.seed + 6.1) < .35, Y = ['#d99a16', '#ffe552'], X = ['#8c1424', '#d8323a'], sash = K.cloth(...(red ? X : Y)), second = K.cloth(...(red ? Y : X)), hue = red ? X : Y;
  const suit = K.matte(...L.a), dark = K.matte(L.b, K.shade(L.a[1], .6)), strap = K.matte('#6b4a30', '#94693f'), steel = K.metal('#6f7a88', '#cfd8e2'), gold = K.metal('#c98f28', '#ffd661'), P = chest(c, .93), hooded = K.hash(c.seed + 1.4) < .6;
  trunk(J, P, suit, -.1);
  // jerkin: a dark front with laces, a short split tail
  K.put(J.torso, patch(P, -.4, .4, .98, .36, .018, 5, 5), dark); for (let i = 0; i < 4; i++) K.both((s) => K.put(J.torso, K.box(.02, .022, .2), gold, P(0, .84 - i * .115, .03), [s * .5, 0, 0]));
  for (const [a, b] of [[.35, 1.25], [1.35, 2.7], [3.58, 4.93], [5.03, 5.93]]) K.put(J.torso, net(4, 3, (u, k) => { const p = a + (b - a) * u, q = P(p, .24, .03 + .13 * k); q[1] = .24 - .42 * k * (1 - .25 * Math.abs(u * 2 - 1)); return q; }), K.cloth(...L.a));
  // legs
  J.leg.forEach((g, n) => { const s = n ? -1 : 1; K.put(g, round(9, 5, (p, k) => { const r = run([.19, .185, .165, .14, .13, .14, .12], k); return [cos(p) * r, .06 - .82 * k, sin(p) * r]; }), dark); K.foot(c, g, '#3a2620'); K.put(g, K.cyl(.165, .135, .3, 8), strap, [0, -.66, 0]); K.put(g, K.cyl(.195, .17, .09, 8), K.matte('#4a3022'), [0, -.5, 0]); K.put(g, K.ball(.12, .7, 1.1, 1, 8), K.matte(...L.a), [.09, -.4, 0]); K.put(g, K.cyl(.174, .167, .05, 8), sash, [0, -.68, 0]);
    if (n) { K.put(g, K.cyl(.2, .195, .06, 10), strap, [0, -.14, 0]); const q = K.group(g, [.02, -.2, s * .2], [s * -.05, 0, .1]); K.put(q, K.slab(.1, .26, .05, .02), strap); K.put(q, K.cyl(.024, .024, .14, 6), K.matte('#2a1c18'), [0, .19, 0]); K.put(q, K.box(.12, .03, .04), steel, [0, .13, 0]); } });
  // the sash round the waist with a long knot at the hip
  K.put(J.torso, round(20, 2, (p, k) => P(p, .4 - .2 * k - .05 * sin(p - .6), .045 + .03 * sin(k * PI))), sash); const kn = P(.85, .26, .07); K.put(J.torso, K.ball(.085, 1, .9, 1, 8), sash, kn);
  for (const [t, l, w] of [[.75, .62, .1], [1.02, .48, .085]]) K.put(J.torso, net(3, 5, (u, k) => { const q = P(t + (u - .5) * (.16 + w * 2.2 * k), .24, .08 + .13 * k + .02 * sin(k * 7)); q[1] = .24 - l * k - .06 * k * (u - .5); return q; }), sash);
  // crossed belts with throwing knives
  const cross = (s) => net(12, 1, (u, k) => { const p = s * (-1.5 + 3 * u); return P(p, .98 - .62 * u + (.5 - k) * .085, .05); }); K.put(J.torso, cross(1), K.cloth('#6b4a30', '#94693f')); K.put(J.torso, cross(-1), K.cloth('#5a3c28', '#80583a')); K.both((s) => K.put(J.torso, net(8, 1, (u, k) => { const p = PI + s * (1.6 - 3.2 * u); return P(p, .98 - .62 * u + (.5 - k) * .085, .04); }), K.cloth('#5a3c28', '#80583a')));
  for (let i = 0; i < 4; i++) { const u = .24 + i * .16, m = P(-1.5 + 3 * u, .98 - .62 * u, .075), q = K.group(J.torso, m, [0, 1.5 - 3 * u, 0]), r = K.group(q, null, [.5, 0, 0]); K.put(r, K.cone(.05, .2, 4), steel, [0, -.1, 0], [PI, 0, 0], [.4, 1, 1]); K.put(r, K.box(.04, .03, .1), gold); K.put(r, K.cyl(.014, .014, .09, 5), K.matte('#2a1c18'), [0, .05, 0]); }
  buckle(K.group(J.torso, P(0, .3, .085)), gold, null, .8);
  // shoulders: stacked leather, one with blades
  sides(J.torso, [0, .96, .47], (q, s) => { for (let i = 2; i >= 0; i--) { const w = K.group(q, [0, .02 + .05 * (2 - i) - .03, .1 * i * .75], [.38 + i * .28, 0, 0]); dome(w, DOME(.23 - i * .012, .12, .19, .03, 1.5), i % 2 ? strap : i ? dark : suit, i ? steel : gold, .02, 12, 3); } if (s > 0) for (const x of [-.1, .06]) K.put(q, K.lock([[x, .12, .06], [x - .02, .24, .16], [x - .1, .34, .18]], [.045, .035, .003], .6, 5, 5), steel); });
  J.upper.forEach((g) => { K.put(g, round(9, 4, (p, k) => { const r = run([.08, .145, .14, .12, .12], k); return [cos(p) * r, .08 - .6 * k, sin(p) * r]; }), dark); K.put(g, K.cyl(.142, .138, .06, 9), sash, [0, -.3, 0]); });
  J.fore.forEach((g) => { K.put(g, K.cyl(.12, .1, .42, 9), dark, [0, -.2, 0]); K.put(g, round(9, 3, (p, k) => { const r = run([.165, .15, .13, .125], k) + .02 * cl(-cos(p)); return [cos(p) * r, -.06 - .32 * k + .05 * cl(cos(p)) * (1 - k), sin(p) * r]; }), strap); for (const y of [-.12, -.3]) K.put(g, K.cyl(.158 + (y + .3) * .08, .154 + (y + .3) * .06, .035, 9), steel, [0, y, 0]); K.hand(c, g, '#241a1c'); });
  // the scarf and its two long ends
  const N = MANTLE(.36, .44, .86); K.put(J.torso, round(18, 5, (p, k) => { const a = k * PI * 1.25 - .3, r = .245 + .1 * sin(a); return [cos(p) * r - .01, 1.02 + .1 * cos(a) + .035 * sin(p * 2 + 1) - .05 * cl(cos(p)), sin(p) * r * 1.12]; }), red ? second : sash);
  for (const [z, l, w, m] of [[.17, 1.02, .15, red ? second : sash], [-.17, .8, .14, red === hooded ? second : sash]]) K.put(J.cape, net(4, 7, (u, k) => [-.08 - .2 * k ** .8 - .035 * sin(k * 9 + z * 9) - .03 * cos((u - .5) * 3), .02 - l * k - .09 * k * Math.abs(u * 2 - 1) * (k > .9 ? -1 : 1), z * (1 + .5 * k) + (u - .5) * (w + .16 * k)]), m);
  // mask over nose and mouth
  const G = (p, y, o = 0) => { const r = .325 + o + .055 * Math.exp(-((p / .33) ** 2)) * cl((y + .22) / .1); return [cos(p) * r + .015, y, sin(p) * r * .98]; };
  K.put(J.head, net(14, 5, (u, k) => { const p = -1.75 + 3.5 * u, top = .01 - .05 * Math.abs(p) * .4 + .015 * cos(p * 2), y = top - k * (.33 + .05 * cos(p)); const q = G(p, y, .012 + .02 * sin(k * PI)), w = 1 - .3 * cl(k - .55) * 2; return [q[0] * w, q[1], q[2] * w]; }), hooded ? second : sash);
  if (hooded) { const m = K.cloth(...L.a); hood(J.head, m, K.matte(...Y), { tip: [-.29, .5], brow: .25, open: .95, rimR: .028, low: true }); mantle(J.torso, N, m, null, 20); return { cover: 'hood', high: .56 }; }
  K.both((s) => K.put(J.head, K.lock([[-.33, -.08, 0], [-.42, -.16, s * .08], [-.46, -.34, s * .14]], [.03, .05, .02], .4, 5, 5), sash)); return { cover: 'none', high: .5 };
};

// ---- Druid: hide and bark, leaves, antlers, the moon ----
R.outfits.Druid = (K, c, J) => {
  const kind = c.spec === 'Balance' ? 'moon' : c.spec === 'Restoration' ? 'leaf' : 'claw', v = K.hash(c.seed + 7.7), O = ['#b84a06', '#ff8a1e'], L = { moon: { a: ['#232a52', '#4a5a9a'], b: ['#30407a', '#6f8fd0'], glow: '#bfe8ff', leaf: ['#3f4f9a', '#8fb4f0'], fur: ['#7d86a8', '#dfe6f6'] }, leaf: { a: ['#3a2a1a', '#755332'], b: ['#2f5a22', '#69a83a'], glow: '#a4ff6a', leaf: ['#2f6a22', '#8ccf3e'], fur: ['#9a7850', '#e6cfa2'] }, claw: { a: ['#35231a', '#6e4a30'], b: ['#5a3018', '#9a5a2a'], glow: '#ffd24a', leaf: ['#8a3a10', '#e8822a'], fur: ['#5a3824', '#c08a55'] } }[kind];
  const hide = K.matte(...L.a), cloth = K.cloth(...L.b), orange = K.cloth(...O), green = K.cloth(...L.leaf), bark = K.matte('#3e2a1c', '#7a5636'), bone = K.matte('#8a6a48', '#f0e2c0'), glow = K.glow(L.glow), fur = K.matte(...L.fur), gold = K.metal('#b8792a', '#f2bd58'), P = chest(c), S = bell(c, { hem: .72, folds: 6, amp: .05, hip: .02 }), feather = (g, l, w, m, tip) => { K.put(g, leafGeo(l, w, .05, .65, 3), m); if (tip) K.put(g, leafGeo(l * .4, w * .9, .02, .5, 2), tip, [.012, -l * .62, 0]); };
  trunk(J, P, hide, -.1);
  J.leg.forEach((g) => { K.put(g, K.cyl(.18, .13, .8, 9), hide, [0, -.36, 0]); K.foot(c, g, '#4a321f'); K.put(g, K.cyl(.175, .14, .32, 9), bark, [0, -.6, 0]); K.put(g, round(12, 2, (p, k) => { const r = .17 + .06 * sin(k * PI); return [cos(p) * r, -.39 - .13 * k + .025 * sin(p * 6), sin(p) * r]; }), fur); });
  // the kilt: cloth behind, leaves over the hips, an orange panel in front
  K.put(J.skirt, patch(S, .42, TAU - .42, 0, (u) => -.86 + .09 * Math.abs((u * 7) % 1 - .5) * 2 - .1 * sin(u * PI), .0, 28, 3), cloth);
  const ring = (n, y, l, w, m, off, turn = 0) => { for (let i = 0; i < n; i++) { const p = (i + turn) / n * TAU; if (cos(p) > .93) continue; const q = pin(J.skirt, S, p, y, off); K.put(q, leafGeo(l, w, .07), m); } };
  ring(10, -.2, .52, .15, green, .035, .5); ring(9, -.02, .4, .15, kind === 'claw' ? K.cloth(...L.fur) : K.cloth(K.shade(L.leaf[0], 1.2), K.mix(L.leaf[1], '#ffffff', .15)), .06);
  K.put(J.skirt, patch(S, (k) => -.42 - .04 * k, (k) => .42 + .04 * k, 0, (u) => -1.0 + .2 * Math.abs(u * 2 - 1), .06, 6, 6), orange); K.put(J.skirt, cord(S, [[-.45, -.02], [-.46, -.4], [-.45, -.8], [0, -1], [.45, -.8], [.46, -.4], [.45, -.02]], .024, .065, 4, 14), gold);
  { const q = pin(J.skirt, S, 0, -.52, .075); if (kind === 'moon') { K.put(q, moon(.15), glow, null, [0, PI / 2, 0]); K.put(q, star(.05), glow, [0, .0, 0], [0, PI / 2, 0]); } else if (kind === 'leaf') for (const a of [-.8, 0, .8]) K.put(K.group(q, [0, -.1, 0], [PI + a, 0, 0]), leafGeo(.27, .06, .02), K.cloth('#d8ff8a', '#7fd63a')); else for (const z of [-.09, 0, .09]) K.put(q, K.lock([[0, .17, z - .03], [.01, 0, z], [0, -.17, z - .02]], [.004, .026, .004], 1, 4, 5), K.matte('#4a1c0c')); }
  // belt of bark and vine
  K.put(J.torso, belt(P, .4, .2, .04, 20), bark); K.put(J.torso, K.lock(Array.from({ length: 17 }, (_, i) => P(i / 16 * TAU, .3 + .06 * sin(i * PI / 2), .06)), .028, 1, 4, 24), kind === 'claw' ? K.matte('#c9a060') : K.matte('#4f8a2e')); K.put(J.torso, K.ball(.1, .6, 1, 1, 10), gold, P(0, .3, .07)); K.put(J.torso, K.ball(.065, .8, 1, 1, 8), glow, P(0, .3, .1));
  K.both((s) => { const q = K.group(J.torso, P(s * 1.25, .2, .1), [0, -s * 1.25, .15]); for (const [z, l] of [[-.05, .34], [.05, .28]]) feather(K.group(q, [0, 0, z], [z * 3, 0, 0]), l, .05, orange, K.cloth('#f4ead2', '#fff8e6')); });
  // chest straps and an amulet
  K.both((s) => K.put(J.torso, net(8, 1, (u, k) => P(s * (1.3 - 1.4 * u), .98 - .58 * u + (.5 - k) * .1, .025)), K.cloth(...(kind === 'claw' ? O : L.b)))); { const q = pin(J.torso, P, 0, .72, .06); K.put(q, kind === 'moon' ? moon(.1, .03) : K.ball(.07, .6, 1, 1, 8), glow, null, [0, PI / 2, 0]); if (kind === 'claw') for (const z of [-.16, -.08, .08, .16]) K.put(q, K.cone(.028, .13, 5), bone, [0, -.03 + Math.abs(z) * .5, z], [PI, 0, 0]); }
  // collar of fur
  K.put(J.torso, round(18, 4, (p, k) => { const a = k * PI * 1.1 - .2, z = 1 + .13 * sin(p * 9) * sin(k * PI); return [cos(p) * (.24 + .13 * sin(a) * z) - .03, 1.0 + .12 * cos(a) - .05 * cl(cos(p)), sin(p) * (.28 + .17 * sin(a) * z)]; }), fur);
  // arms
  J.upper.forEach((g) => { K.put(g, round(9, 4, (p, k) => { const r = run([.08, .155, .15, .13, .125], k); return [cos(p) * r, .08 - .6 * k, sin(p) * r]; }), cloth); K.put(g, K.cyl(.158, .15, .06, 9), gold, [0, -.32, 0]); });
  J.fore.forEach((g) => { K.put(g, K.cyl(.115, .1, .4, 9), hide, [0, -.2, 0]); K.put(g, round(10, 3, (p, k) => { const r = run([.18, .16, .14, .14], k); return [cos(p) * r, -.04 - .34 * k + .03 * sin(p * 5) * (1 - k), sin(p) * r]; }), bark); K.put(g, K.lock(Array.from({ length: 11 }, (_, i) => [cos(i * 1.15) * .165, -.08 - i * .026, sin(i * 1.15) * .165]), .018, 1, 3, 15), kind === 'leaf' ? green : glow); K.hand(c, g, kind === 'claw' ? '#4a2f20' : null); if (kind === 'claw') for (const z of [-.06, 0, .06]) K.put(g, K.lock([[.09, -.42, z], [.17, -.54, z], [.16, -.68, z]], [.028, .026, .003], 1, 4, 3), bone); });
  // shoulders
  sides(J.torso, [0, .98, .5], (q, s) => {
    if (kind === 'leaf') { dome(q, DOME(.27, .16, .28, .06), bark); for (const [a, l, w, y, o] of [[0, .4, .17, .13, .02], [1, .36, .15, .1, 0], [-1, .36, .15, .1, 0], [.5, .3, .13, .18, -.03], [-.5, .3, .13, .18, -.03]]) K.put(K.group(q, [sin(a) * .1, y + .05, .05 + o], [0, -PI / 2 + a, 1.05]), leafGeo(l, w, .12), green); antler(K.group(q, [-.02, .15, .02], [.15, 0, 0]), bone, .88); K.put(q, K.ball(.07, 1, .8, 1, 8), K.glow('#ffd75e'), [.13, .22, .0]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.put(q, K.gem(.062, 0).scale(1, .6, 1), K.matte('#ff9ac0'), [.13 + cos(a) * .085, .21, sin(a) * .085]); } }
    else if (kind === 'moon') { dome(q, DOME(.3, .18, .32, .14), hide, gold, .03); for (let i = 0; i < 4; i++) feather(K.group(q, [.2 - i * .135, .02, .22], [-.5, -PI / 2, .35 - 0]), .36, .08, i % 2 ? orange : green, K.cloth('#e9f2ff', '#ffffff')); K.put(q, moon(.23, .06), glow, [0, .36, .1], [0, PI / 2 * 0, PI / 2]); K.put(q, star(.075), K.glow('#fff3b0'), [0, .37, .1]); K.put(q, K.cone(.07, .14, 7), gold, [0, .2, .06]); }
    else { K.put(q, round(16, 4, (p, k) => { const D = DOME(.31, .19, .34, .05)(p, k), z = 1 + .1 * sin(p * 9) * k; return [D[0] * z, D[1] - .05 * k * (sin(p * 9) + 1), D[2] * z]; }), fur); for (let i = 0; i < 5; i++) { const a = -.4 + i / 4 * (PI + .8); K.put(q, K.lock([[cos(a) * .2, .1, sin(a) * .22], [cos(a) * .32, .02, sin(a) * .36], [cos(a) * .36, -.16, sin(a) * .42]], [.05, .1, .004], .5, 4, 3), i % 2 ? K.matte(...L.a) : fur); } if (v < .55 || s > 0) antler(K.group(q, [-.02, .14, .05], [.25, 0, 0]), bone, .85); else for (const x of [-.15, 0, .15]) K.put(q, K.lock([[x, .1, .1], [x, .26, .28], [x + .04, .42, .24]], [.06, .05, .004], 1, 6, 6), bone); for (const x of [-.13, 0, .13]) K.put(q, K.lock([[x, .1, .2], [x, .12, .36], [x, 0, .46]], [.045, .038, .003], 1, 5, 4), bone); }
  });
  // on the head: an antler crown, a pelt with the beast's face, or nothing
  if (v < .45) {
    if (kind === 'claw') { const h = K.group(J.head); K.put(h, round(14, 4, (p, k) => { const a = k * 1.4; return [cos(p) * sin(a) * .385 - .03, .1 + cos(a) * .32, sin(p) * sin(a) * .37]; }), fur); K.put(h, patch((p, y, o) => [cos(p) * (.375 + .06 * (.15 - y)) - .03, y, sin(p) * (.365 + .1 * (.15 - y))], PI - .95, PI + .95, .17, (u) => -.48 + .12 * Math.abs((u * 4) % 1 - .5), 0, 8, 3), K.cloth(...L.fur)); K.put(h, K.ball(.15, 1.25, .75, 1.05, 8), fur, [.32, .28, 0]); K.put(h, K.ball(.05, 1, .8, 1.2, 6), K.matte('#1d1210'), [.49, .31, 0]); K.both((s) => { K.put(h, K.ball(.095, .6, 1.1, 1, 7), fur, [-.02, .46, s * .22]); K.put(h, K.gem(.07, 0).scale(.5, 1, .9), orange, [.03, .46, s * .22]); K.put(h, K.gem(.045, 0), glow, [.27, .385, s * .12]); K.put(h, K.cone(.028, .12, 5), bone, [.43, .17, s * .08], [PI, 0, 0]); }); const pelt = (o, wide, m, z = 0) => K.put(J.cape, net(6, 6, (u, k) => { const j = k * 6 % 2, w = wide * (1.05 - .5 * k) * (1 + .12 * (j > .5 ? 1 : -1) * (k > .1 ? 1 : 0)); return [-.14 - .16 * k - .1 * sin(u * PI) - o, .14 - 1.05 * k - .12 * k * sin(u * PI), z + (u - .5) * 2 * w]; }), m); pelt(0, .36, K.cloth(L.a[0], L.fur[1])); pelt(.02, .13, K.cloth('#2e1a12', '#5a3824'));
      K.both((s) => K.put(J.cape, K.lock([[-.2, 0, s * .3], [-.3, -.22, s * .42], [-.28, -.46, s * .4]], [.05, .06, .075], .5, 5, 4), fur)); return { cover: 'hat', high: .62 }; }
    const h = K.group(J.head); K.put(h, round(16, 4, (p, k) => { const a = k * 1.35; return [cos(p) * sin(a) * .365 - .02, .1 + cos(a) * .29, sin(p) * sin(a) * .355]; }), kind === 'moon' ? hide : K.cloth('#24511c', '#3f7f2a')); if (kind === 'leaf') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3, up = i % 2; K.put(K.group(h, [cos(a) * (up ? .12 : .24) - .02, up ? .43 : .35, sin(a) * (up ? .12 : .24)], [0, -a, up ? 1.15 : .8]), leafGeo(up ? .3 : .27, .12, .07), up ? orange : green); } K.put(h, round(18, 1, (p, k) => [cos(p) * .375 - .02, .215 - .075 * k + .04 * cos(p) + .03 * cl(cos(p)) * (1 - k), sin(p) * .365]), kind === 'moon' ? gold : bark);
    K.both((s) => antler(K.group(h, [-.04, .3, s * .17], null, [1, 1, s]), bone, .8)); if (kind === 'moon') K.put(h, moon(.1, .04), glow, [.38, .3, 0], [0, PI / 2, 0]); else for (const a of [-.9, -.3, .3, .9]) K.put(K.group(h, [cos(a) * .35, .22, sin(a) * .35], [0, -a, PI - .35]), leafGeo(.2, .06, .03, .4, 3), green);
    return { cover: 'hat', high: .85 };
  }
  return { cover: 'none', high: .5 };
};
})(globalThis.REPLAY);
