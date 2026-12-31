// Suits of armor for the raiders' 3D figures: Warrior, Paladin, Shaman and Hunter. Made for the mannequin; figures.js stretches them to each race.
(function (R) {
'use strict';
const K = R.figKit, PI = Math.PI, H = (c, n) => K.hash(c.seed + n); R.outfits = R.outfits || {};

// ---- shared pieces ----
const side = (g, s, pos, rot) => K.group(K.group(g, null, null, [1, 1, s]), pos, rot); // model the right side; the left one is its mirror image
const spike = (g, d, r, len, w, m, bow = 0, n = 5) => { const l = Math.hypot(...d), [x, y, z] = d.map((q) => q / l), e = r + len; K.put(g, K.lock([[x * r, y * r, z * r], [x * (r + len * .55), y * (r + len * .5), z * (r + len * .55)], [x * e, y * e + bow * len, z * e]], [w, w * .66, .006], 1, n, 3), m); };
// the trunk from the hips to the neck
const body = (g, c, m, w = 1) => K.put(g, K.lathe(c.female ? [[.29, -.06], [.36, .08], [.29, .32], [.35, .52], [.425, .74], [.38, .94], [.2, 1.04], [.14, 1.1]] : [[.29, -.06], [.35, .08], [.33, .3], [.4, .55], [.45, .78], [.41, .95], [.22, 1.04], [.15, 1.1]], 14), m, null, null, [.78 * w, 1, w]);
const belt = (g, m, gold, r = .36, y = .29, h = .14) => { K.put(g, K.lathe([[r * .9, -h / 2], [r, -h / 2 + .02], [r, h / 2 - .02], [r * .9, h / 2]], 16), m, [0, y, 0], null, [.86, 1, 1.02]); if (gold) { K.put(g, plate(.06, h * 1.35, .22, .025), gold, [r * .87, y, 0]); K.put(g, plate(.05, h * .6, .1, .01), K.matte('#2a1a10'), [r * .87 + .02, y, 0]); } };
// tufts of fur in a ring; droop 0 = straight out, 1.5 = straight down
const fur = (g, r, n, cols, len = .24, w = .1, droop = .6, pos, rot, size, from = 0, to = 1) => { const q = K.group(g, pos, rot, size); for (let j = 0; j < n; j++) { const u = K.hash(j * 1.7 + n), a = (from + (to - from) * (j + .5) / n) * PI * 2, t = K.group(q, null, [0, -a, 0]); K.put(t, K.cone(w * 1.08, len * (.85 + u * .4), 4), K.matte(K.shade(cols[j % cols.length], 1.12), K.shade(cols[j % cols.length], .72)), [r + len * .3 * Math.cos(droop), -len * .3 * Math.sin(droop) + (u - .5) * .03, 0], [0, 0, -PI / 2 - droop], [.75, 1, 1.15]); } return q; };
// a hanging cloth: a closed, thin ribbon with folds; o: y (top), len, w (half width: top, bottom), out (how far the hem leans to -x), folds, torn, trim
const drape = (g, o) => {
  const { y = 0, len = 1.4, w = [.3, .45], out = .16, folds = .035, torn = 0, paint, trim, dir = 1, x = 0, seed = 1, waves = 13, arch = 0 } = o, make = (a, b, fat, m) => {
    const at = (u) => [x - dir * (.02 + out * u ** 1.4 + arch * (Math.min(1, u * 7) - (u < .01 ? 1 : 0))), y - len * u, 0], wide = [0, .25, .5, .75, 1].map((q) => { const u = a + (b - a) * q; return (w[0] + (w[1] - w[0]) * u ** .8) * (fat > 1 ? 1.03 : 1); });
    const long = arch > 0, s = K.lock((arch && !a ? [0, .15, .5, 1] : [0, .33, .67, 1]).map((q) => at(a + (b - a) * q)), wide, .055 * fat, long ? 20 : 10, b - a < .5 ? 1 : long ? 7 : 3);
    K.bend(s, (p) => { const u = Math.max(0, Math.min(1, (y - p.y) / len)); p.x += Math.cos(p.z * waves / (.6 + .4 * u) + seed) * folds * Math.min(1, u * 2 + (arch ? .35 : 0)) + dir * p.z * p.z * (.55 - .4 * u); }); K.put(g, s, m); };
  make(0, 1, 1, paint); if (trim) make(.9, 1.005, 1.5, trim);
  if (torn) { const n = Math.max(3, Math.round(w[1] * 14)), low = K.matte('#' + paint.c.getHexString()); for (let j = 0; j < n; j++) { const z = ((j + .5) / n * 2 - 1) * w[1] * .97, h = torn * (.6 + K.hash(j + seed) * .9); K.put(g, K.cone(w[1] / n * 1.25, h, 4), low, [x - dir * (.02 + out + arch) + Math.cos(z * waves + seed) * folds + dir * z * z * .15, y - len - h * .42, z], [PI, 0, 0], [.4, 1, 1]); } } };
// a leg: trousers, knee and boot
const leg = (g, c, o) => { K.put(g, K.lathe([[.125, -.56], [.15, -.4], [.185, -.12], [.17, .06]], 10), o.pants, null, null, [1.05, 1, 1]); const f = o.fat || 1;
  K.put(g, K.lathe([[.115, -.78], [.15 * f, -.73], [.17 * f, -.6], [.165 * f, -.48], [.2 * f, -.42], [.17 * f, -.4]], 10), o.boot, [.01, 0, 0], null, [1.08, 1, 1]); if (o.trim) { K.put(g, K.ring(.195 * f, .024, 10, 3), o.trim, [.01, -.42, 0], [PI / 2, 0, 0], [1.08, 1, 1]); }
  if (o.knee) { K.put(g, K.ball(.125 * f, .8, 1.05, 1, 8), o.knee, [.12, -.4, 0]); if (o.spike) spike(K.group(g, [.12, -.38, 0]), [1, .35, 0], .07, .15, .05, o.spike); }
  K.foot(c, g, o.foot, o.sole); if (c.race.feet !== 'hoof' && c.race.feet !== 'toes' && o.toe) K.put(g, K.ball(.13, 1.1, .62, 1.06, 7), o.toe, [.23, -.82, 0]); };
const sleeve = (g, m, r = 1) => K.put(g, K.lathe([[.1 * r, -.56], [.125 * r, -.5], [.12 * r, -.4], [.15 * r, -.12], [.13 * r, .06], [0, .1]], 10), m);
const bracer = (g, c, o) => { const f = o.fat || 1; K.put(g, K.lathe([[.1, -.44], [.115 * f, -.38], [.13 * f, -.2], [.17 * f, -.03], [.14 * f, .0], [0, .01]], 9), o.m); if (o.trim) { K.put(g, K.ring(.165 * f, .022, 10, 3), o.trim, [0, -.035, 0], [PI / 2, 0, 0]); K.put(g, K.ring(.12 * f, .02, 10, 3), o.trim, [0, -.375, 0], [PI / 2, 0, 0]); } K.hand(c, g, o.glove); };
// a dome for a shoulder: r wide, h high, with a rim; its floor is closed so nothing shows through
const dome = (g, r, h, m, rim, pos, rot, size) => { const q = K.group(g, pos, rot, size); K.put(q, K.lathe([[0, -.05], [r, -.02], [r * .97, h * .3], [r * .8, h * .66], [r * .46, h * .92], [0, h]], h < .2 ? 9 : 13), m); if (rim) K.put(q, K.ring(r * .985, .032, 13, 3), rim, [0, -.025, 0], [PI / 2, 0, 0]); return q; };
const star = (n, a, b) => Array.from({ length: n * 2 }, (_, j) => { const r = j % 2 ? b : a, t = j / n * PI; return [Math.sin(t) * r, Math.cos(t) * r]; });
const quill = (l) => K.sheet([[.03, -.05], [.04, .05], [-l * .4, .11], [-l * .8, .11], [-l, .06], [-l * .7, -.03]], .025, .012); // one stiff feather of a wing, lying along -x
const plate = (x, y, z, b = .03) => { b = Math.min(b, x * .4, y * .4, z * .4); return K.sheet([[-x / 2, -y / 2], [x / 2, -y / 2], [x / 2, y / 2], [-x / 2, y / 2]], z - 2 * b, b); }; // a box with cut edges, cheaper than K.slab
const FACE = [0, PI / 2, 0]; // turns a cut-out from the x-y plane so it looks ahead
const skull = (g, m, eye, pos, rot, size) => { const q = K.group(g, pos, rot, size), dark = K.matte('#17110e'); K.put(q, K.ball(.2, 1.05, .95, .95, 12), m); K.put(q, plate(.17, .15, .2, .04), m, [.13, -.14, 0]); K.both((s) => { K.put(q, K.ball(.062, .7, 1, 1, 8), dark, [.165, -.01, s * .08]); K.put(q, K.gem(.032), eye, [.2, -.01, s * .08]); }); K.put(q, K.cone(.028, .06, 4), dark, [.21, -.09, 0]); for (const z of [-.06, -.02, .02, .06]) K.put(q, K.box(.03, .06, .024), K.matte('#fff6dc'), [.215, -.19, z]); return q; };
const HOOD = (g, cloth, trim, r = .4) => { // open in front: the front of the ball is folded inwards
  const x0 = .15, h = K.bend(K.ball(r, 1, 1, 1, 16), (p) => { if (p.x > x0) p.x = 2 * x0 - p.x; if (p.y < -.12) { p.z *= 1 - (p.y + .12) * .25; } if (p.y > .1) { const k = (p.y - .1) / .3; p.x += k * .08; p.y += k * k * .07 * (p.x > 0 ? 1.3 : .5); } }); K.put(g, h, cloth, [-.02, .02, 0]); K.put(g, K.cyl(.355, .355, .02, 18), K.matte('#20141a'), [.115, .0, 0], [0, 0, PI / 2]);
  K.put(g, K.lock(Array.from({ length: 11 }, (_, j) => { const a = (-.36 + 1.72 * j / 10) * PI; return [.14 + Math.max(0, Math.sin(a)) * .08, Math.sin(a) * (r - .005) + (Math.sin(a) > 0 ? .07 * Math.sin(a) ** 3 : 0) + .01, Math.cos(a) * (r - .015)]; }), [.03, .035, .04, .035, .03], 1, 5, 14), trim); };

// ---- Warrior ----
const IRON = [{ m: ['#2a2f38', '#677182'], hi: '#8f9aab', t: ['#8a5320', '#e09a48'], cl: ['#5d1712', '#b5342a'], l: '#5a3a24' }, { m: ['#2d2a2c', '#69646a'], hi: '#857f86', t: ['#7a1a16', '#d8402f'], cl: ['#3b2018', '#7a4530'], l: '#4a2c1e' }, { m: ['#4a3b30', '#94775c'], hi: '#b0906e', t: ['#9a6a20', '#f0bc56'], cl: ['#4e1a14', '#a03a26'], l: '#4f3220' }];
const FURS = [['#6d4a30', '#8c6444'], ['#4b3a33', '#6a5247'], ['#a08a70', '#c9b493'], ['#5a5f68', '#868c96']];
R.outfits.Warrior = (K, c, J) => {
  const tank = c.role === 'tank' || c.spec === 'Protection', fury = !tank && c.spec === 'Fury', p = K.pick(IRON, c.seed + .11), m = K.metal(...p.m), hi = K.metal(p.m[1], p.hi), t = K.metal(...p.t), lea = K.matte(K.shade(p.l, .6), p.l), cl = K.matte(...p.cl), bone = K.matte('#a58d68', '#efe0bd'), pelt = K.pick(FURS, c.seed + .21), T = J.torso, kind = Math.floor(H(c, .31) * 3), tan = K.matte('#8a6540', c.color);
  // chest
  body(T, c, fury ? lea : m); belt(T, K.matte('#3b2517', '#6b452a'), t, .375, .28, .17);
  if (fury) { K.both((s) => K.put(T, K.ring(.44, .05, 16, 4), K.matte('#7d5232'), [0, .66, 0], [PI / 2 + s * .75, 0, 0], [.8, 1.2, 1.2])); K.put(T, K.ball(.13, .5, 1, 1, 12), t, [.36, .67, 0]); skull(T, bone, K.glow('#ff5a2a'), [.36, .68, 0], null, .5); }
  else { K.put(T, K.ball(.4, .52, .62, .98, 13), hi, [.155, .72, 0]); K.put(T, K.sheet([[0, -.3], [.09, -.12], [.27, .02], [.3, .2], [.1, .13], [0, .22], [-.1, .13], [-.3, .2], [-.27, .02], [-.09, -.12]], .03, .012), t, [.365, .72, 0], [0, PI / 2, 0]); K.put(T, K.gem(.075), K.metal('#c22a1e', '#ff7a4a'), [.4, .74, 0], null, [.6, 1.3, 1]); for (let j = 0; j < 2; j++) K.put(T, K.ring(.355 + j * .02, .034, 14, 4), hi, [.0, .4 + j * .085, 0], [PI / 2, 0, 0], [.84, 1, 1]); }
  K.put(T, K.lathe([[.27, -.05], [.26, .06], [.2, .09]], 14), t, [0, 1.0, 0]); // gorget
  // shoulders: the big thing about a warrior
  const big = tank ? 1.1 : 1; K.both((s) => {
    const q = side(T, s, [0, .97, .53], [.42, 0, 0]), f = fury && s < 0 ? .8 : big; if (fury && s < 0) { K.put(q, K.ball(.25, 1, .8, 1, 10), K.matte(pelt[0]), [0, .02, .03]); fur(q, .16, 10, pelt, .36, .15, .95, [0, -.03, .03]); fur(q, .08, 8, [pelt[1]], .34, .14, .55, [0, .06, .03]); fur(q, .0, 5, pelt, .34, .13, .1, [0, .13, .03]); return; }
    dome(q, .3 * f, .16 * f, m, t, [0, -.1, .12], [.38, 0, 0]); const d = dome(q, .33 * f, .3 * f, hi, t);
    if (kind === 0) for (const [x, y, z, l] of [[0, 1, .25, .3], [.75, .7, .3, .22], [-.75, .7, .3, .22], [0, .45, 1, .2]]) spike(d, [x, y, z], .26 * f, l * f, .075, t);
    else if (kind === 1) { for (const x of [1, -1]) { K.put(d, K.lock([[x * .16, .16, .1], [x * .34, .26, .16], [x * .4, .46, .12], [x * .28, .62, .02]], [.085, .075, .05, .006], 1, 8, 8), bone); K.put(d, K.ring(.085, .03, 8, 3), t, [x * .2, .18, .11], [0, x * 1.2, 0]); } K.put(d, K.ball(.07, 1, 1, 1, 8), t, [0, .29 * f, 0]); }
    else { const h = K.group(d, [0, .2, .1], [-.42, -PI / 2, 0]); skull(h, bone, K.glow('#ff6a2a'), [.05, .02, 0], null, 1.12); K.both((k) => K.put(h, K.lock([[0, .08, k * .18], [-.02, .16, k * .3], [0, .34, k * .34]], [.05, .04, .005], 1, 6, 5), bone)); }
  });
  // arms and legs
  J.upper.forEach((g) => { sleeve(g, fury ? K.matte(c.skin) : lea, fury ? 1.1 : 1); if (fury) K.put(g, K.ring(.142, .025, 10, 3), t, [0, -.34, 0], [PI / 2, 0, 0]); else K.put(g, K.ball(.13, 1, .9, 1, 9), m, [0, -.5, 0]); });
  J.fore.forEach((g) => { bracer(g, c, { m, trim: t, glove: '#3a3030', fat: tank ? 1.2 : 1.1 }); if (fury) fur(g, .15, 9, pelt, .17, .09, 1.1, [0, -.0, 0]); else spike(g, [-.7, .5, 0], .13, .16, .05, t); K.put(g, plate(.2, .1, .2, .035), hi, [.02, -.45, 0]); });
  J.leg.forEach((g, n) => { const s = n ? -1 : 1; leg(g, c, { pants: lea, boot: m, trim: fury ? null : t, knee: hi, spike: t, foot: K.mix(p.m[0], p.m[1], .3), sole: '#1d1817', toe: hi, fat: tank ? 1.14 : 1.05 }); if (fury) fur(g, .17, 11, pelt, .22, .11, 1.1, [.01, -.4, 0]);
    const q = side(g, s, [.03, .0, .07]); if (!fury) { for (const [y, w, r] of [[-.3, .27, .2], [-.14, .3, .17]]) { K.put(q, plate(.3, .2, .06, .025), m, [0, y, r * .72 + .02], [-.2, 0, 0]); K.put(q, plate(.06, .2, w, .025), y < -.2 ? hi : m, [r * .8 + .03, y, -.03], [0, 0, .2]); } K.put(q, plate(.07, .04, .28, .015), t, [.215, -.4, -.03], [0, 0, .2]); K.put(q, plate(.31, .04, .07, .015), t, [0, -.4, .185], [-.2, 0, 0]); } });
  drape(T, { y: .26, len: fury ? .58 : .62, w: [.13, .17], out: .1, dir: -1, x: .3, folds: .02, torn: .1, paint: fury ? tan : cl, seed: c.seed }); drape(T, { y: .26, len: .6, w: [.17, .22], out: .1, x: -.28, folds: .02, torn: .1, paint: fury ? tan : cl, seed: c.seed + 1 });
  if (fury) { fur(T, .3, 12, pelt, .24, .12, 1.05, [0, .22, 0], null, [.82, 1, 1]); }
  // a fur collar and a torn cape
  if (fury || H(c, .41) < .55) { fur(T, .2, 13, pelt, .3, .13, .5, [-.04, 1.02, 0], [0, 0, .12], [.95, 1, 1.25]); fur(T, .16, 9, [pelt[1]], .22, .1, .15, [-.04, 1.08, 0], [0, 0, .12], [.95, 1, 1.2]); }
  if (!fury || H(c, .5) < .5) drape(J.cape, { y: .05, len: tank ? 1.35 : 1.17, w: [.27, .5], arch: .1, folds: .05, waves: 19, torn: .2, paint: cl, seed: c.seed });
  // a helm for most who hold the line, and now and then for others
  if (tank ? H(c, .61) < .65 : H(c, .61) < .12) { const g = J.head, eyes = K.glow('#ffb347'); K.put(g, K.lathe([[.3, -.3], [.375, -.24], [.39, 0], [.375, .16], [.29, .31], [.13, .4], [0, .42]], 15), m, [-.01, .0, 0]); K.put(g, plate(.12, .12, .5, .04), K.matte('#120e0e'), [.32, .04, 0]); K.both((s) => K.put(g, K.ball(.036, .6, .7, 1.5, 7), eyes, [.385, .045, s * .105], [s * .25, 0, 0]));
    K.put(g, plate(.1, .1, .56, .035), t, [.34, .14, 0], [0, 0, -.15]); K.both((s) => K.put(g, K.sheet([[-.13, .1], [.13, .07], [.16, -.12], [.04, -.36], [-.12, -.22]], .05, .015), hi, [.31, -.1, s * .13], [0, PI / 2 + s * .42, 0])); K.put(g, plate(.06, .32, .07, .02), t, [.4, .0, 0]);
    K.put(g, K.lock([[.36, .16, 0], [.22, .37, 0], [-.05, .45, 0], [-.3, .33, 0], [-.42, .05, 0]], [.03, .05, .06, .05, .02], .8, 5, 7), t);
    K.both((s) => { K.put(g, K.ring(.1, .035, 10, 3), t, [0, .17, s * .355], [s * .4, 0, 0]); if (c.raceName !== 'Tauren') K.put(g, K.lock([[0, .17, s * .33], [.02, .24, s * .55], [.08, .44, s * .66], [.2, .62, s * .6]], [.1, .09, .06, .006], 1, 8, 9), bone); }); return { cover: 'helm', high: .68 }; }
  return { cover: 'none' };
};

// ---- Paladin ----
R.outfits.Paladin = (K, c, J) => {
  const tank = c.role === 'tank' || c.spec === 'Protection', ret = !tank && (c.spec === 'Retribution' || c.role === 'melee'), T = J.torso, warm = H(c, .13) < .4, silver = ret && warm ? K.metal('#7a4410', '#e8a42e') : K.metal('#4f5c78', '#b4c0d4'), hi = K.metal('#74819c', '#dde5f2'), gold = K.metal('#a35c0c', '#ffbe36'), kind = Math.floor(H(c, .32) * 3), light = K.glow('#fff3b8'), rose = K.shade(c.color, .82);
  const cols = ret ? K.pick([['#6d1830', '#b93358'], ['#5c1838', '#a63a68']], c.seed + .2) : tank ? K.pick([['#7a2a4a', '#c4527e'], ['#c7b9a2', '#fff4e0']], c.seed + .2) : K.pick([['#c9b89f', '#fff6e6'], ['#c9b89f', '#fff6e6'], ['#742846', '#b84f78']], c.seed + .2), cl = K.matte(...cols), pale = cols[1][1] === 'f', edge = pale ? K.matte(K.shade(rose, .75), rose) : gold, under = K.matte('#4a3d44', '#7a6a72');
  body(T, c, silver); K.put(T, K.ball(.4, .55, .6, .98, 13), hi, [.15, .73, 0]); belt(T, gold, null, .37, .29, .13); K.put(T, plate(.07, .2, .24, .03), hi, [.32, .29, 0]); K.put(T, K.gem(.065), K.glow('#ff9fc4', '#ffe3ee'), [.36, .29, 0]);
  // the sun on the chest
  const sun = K.group(T, [.375, .74, 0], [0, PI / 2, -.0]); K.put(sun, K.sheet(star(8, .23, .11), .02, .012), gold); K.put(sun, K.ball(.1, 1, 1, .5, 12), hi, [0, 0, .02]); K.put(sun, K.ball(.06, 1, 1, .6, 9), light, [0, 0, .05]);
  K.put(T, K.lathe([[.3, -.08], [.29, .05], [.25, .1], [.2, .08]], 16), gold, [0, .99, 0], null, [.9, 1, 1.1]); K.put(T, K.ring(.36, .03, 14, 4), gold, [0, .44, 0], [PI / 2, 0, 0], [.82, .95, 1]);
  const f = tank ? 1.1 : 1; K.both((s) => {
    const q = side(T, s, [0, .98, .54], [.4, 0, 0]); dome(q, .305 * f, .17, silver, gold, [0, -.1, .11], [.36, 0, 0]); const d = dome(q, .33 * f, .3 * f, hi, gold);
    K.put(d, K.lock([[.32 * f, .02, 0], [.2, .24 * f, 0], [0, .315 * f, 0], [-.2, .24 * f, 0], [-.32 * f, .02, 0]], .03, 1, 4, 8), gold); K.put(d, K.ball(.085, 1, 1, .6, 10), light, [0, .16 * f, .28 * f], [-.5, 0, 0]); K.put(d, K.ring(.09, .028, 10, 3), gold, [0, .16 * f, .28 * f], [-.5, 0, 0]);
    if (kind === 0) for (let j = 0; j < 5; j++) { const a = (j - 2) * .5; K.put(d, K.sheet([[-.06, 0], [.06, 0], [.045, .2], [0, j % 2 ? .3 : .42], [-.045, .2]], .02, .012), j % 2 ? hi : gold, [Math.sin(a) * .2, .1 + Math.cos(a) * .14, -.04], [-.25, 0, -a]); } // rays
    else if (kind === 1) for (let j = 0; j < 4; j++) K.put(d, quill(.52 - j * .06), j ? hi : gold, [.14 - j * .04, .2 - j * .06, .05 + j * .075], [.15, .1, -.75 + j * .2]); // wings, swept back
    else for (const x of [.5, 0, -.5]) spike(d, [x, 1, .1], .27 * f, .18, .07, gold);
  });
  J.upper.forEach((g) => { sleeve(g, silver); K.put(g, K.ball(.13, 1, .9, 1, 10), gold, [0, -.5, 0]); });
  J.fore.forEach((g, n) => { bracer(g, c, { m: silver, trim: gold, glove: '#d5dbe6', fat: 1.12 }); K.put(g, K.sheet([[-.07, -.1], [.07, -.1], [.09, .08], [0, .22], [-.09, .08]], .02, .012), gold, [0, -.12, (n ? -1 : 1) * .155], [0, 0, 0]); });
  J.leg.forEach((g, n) => { const s = n ? -1 : 1; leg(g, c, { pants: under, boot: silver, trim: gold, knee: gold, foot: '#aab4c6', sole: '#6b5a3a', toe: hi, fat: 1.08 }); const q = side(g, s, [.02, -.03, .06]); K.put(q, plate(.33, .32, .07, .03), silver, [0, -.14, .15], [-.22, 0, 0]); K.put(q, plate(.33, .05, .08, .02), gold, [0, -.29, .185], [-.22, 0, 0]); K.put(q, plate(.07, .28, .2, .03), silver, [.17, -.12, .03], [0, -.3, .2]); });
  // tabard: long in front and at the back
  drape(J.skirt, { y: .0, len: .92, w: [.14, .2], out: .12, dir: -1, x: .29, folds: .015, paint: cl, trim: edge, seed: 0, waves: 9 }); drape(J.skirt, { y: .0, len: .9, w: [.2, .27], out: .08, x: -.26, folds: .02, paint: cl, trim: edge, seed: 0, waves: 9 });
  K.put(J.skirt, K.sheet(star(4, .13, .045), .02, .008), edge, [.385, -.42, 0], [0, PI / 2, .1]);
  if (!ret || H(c, .5) < .7) drape(J.cape, { y: .05, len: 1.55, w: [.26, .5], arch: .1, folds: .05, waves: 19, paint: cl, trim: edge, seed: 1.5 });
  if (H(c, .7) < .5) { const b = K.group(T, [.05, .1, -.44], [.12, .1, 0]); K.put(b, plate(.24, .3, .1, .02), K.matte('#5a1f2c', '#8a3345')); K.put(b, K.box(.2, .26, .075), K.matte('#f0e2c0'), [.03, 0, 0]); K.put(b, K.gem(.05), gold, [0, 0, -.055]); } // the libram
  const g = J.head;
  if (ret && H(c, .6) < .7) { HOOD(g, cl, gold); K.put(T, K.lathe([[.4, -.12], [.36, .02], [.24, .1], [.2, .06]], 16), cl, [-.02, 1.02, 0], null, [.95, 1, 1.05]); K.put(g, K.gem(.05), light, [.24, .42, 0]); return { cover: 'hood', high: .56 }; }
  if (tank && H(c, .6) < .7) { K.put(g, K.lathe([[.3, -.3], [.375, -.24], [.385, 0], [.37, .16], [.29, .31], [.13, .4], [0, .42]], 15), hi, [-.01, 0, 0]); K.put(g, plate(.12, .11, .5, .04), K.matte('#1c1722'), [.32, .04, 0]); K.both((s) => { K.put(g, K.ball(.034, .6, .7, 1.5, 7), light, [.385, .045, s * .105], [s * .25, 0, 0]); K.put(g, K.sheet([[-.13, .08], [.13, .07], [.15, -.12], [.03, -.34], [-.12, -.2]], .05, .015), silver, [.315, -.1, s * .125], [0, PI / 2 + s * .42, 0]);
      for (let j = 0; j < 4; j++) K.put(g, quill(.5 - j * .07), j ? hi : gold, [.06 - j * .02, .24 - j * .085, s * (.37 + j * .012)], [s * -.2, s * .28, -.8 + j * .2]); K.put(g, K.ball(.08, 1, 1, .6, 9), gold, [.06, .16, s * .38]); }); K.put(g, plate(.09, .09, .54, .035), gold, [.345, .135, 0], [0, 0, -.15]); K.put(g, plate(.05, .34, .065, .02), gold, [.4, -.01, 0]);
    K.put(g, K.lock([[.36, .16, 0], [.22, .37, 0], [-.05, .45, 0], [-.3, .33, 0], [-.42, .05, 0]], [.03, .05, .06, .05, .02], .8, 5, 7), gold); return { cover: 'helm', high: .68 }; }
  if (H(c, .8) < .6) { for (let j = 0; j < 7; j++) { const a = (j - 3) * .36; K.put(g, K.sheet([[-.05, 0], [.05, 0], [0, j === 3 ? .24 : j % 2 ? .1 : .16]], .02, .01), gold, [Math.cos(a) * .36 - .01, .19, Math.sin(a) * .36], [0, PI / 2 - a, 0]); } K.put(g, K.ring(.365, .034, 18, 4), gold, [-.01, .18, 0], [PI / 2, 0, 0]); K.put(g, K.gem(.055), K.glow('#ff8fb8', '#ffe0ec'), [.385, .2, 0], null, [.6, 1.3, 1]); return { cover: 'none', high: .56 }; }
  return { cover: 'none' };
};

// ---- Shaman ----
const wolf = (g, cols, eye, jaw = 1) => { // a wolf's head, looking towards +x, about .3 in radius
  const a = K.matte(cols[0], cols[1]), b = K.matte(cols[1]), dark = K.matte('#1c1614'), tooth = K.matte('#fff3d6'); K.put(g, K.ball(.24, 1.05, .85, 1, 12), a); K.put(g, plate(.3, .14, .19, .05), b, [.27, -.02, 0], [0, 0, -.12]); K.put(g, K.gem(.06, 1), dark, [.42, .0, 0]); if (jaw) K.put(g, plate(.22, .06, .15, .02), b, [.22, -.17, 0], [0, 0, -.35]);
  K.both((s) => { K.put(g, K.cone(.09, .24, 5), a, [-.06, .24, s * .14], [s * .3, 0, .25], [.7, 1, 1]); K.put(g, K.cone(.055, .16, 4), K.matte('#7a4a42'), [-.02, .23, s * .145], [s * .3, 0, .25], [.6, 1, 1]); K.put(g, K.gem(.046), eye, [.19, .07, s * .11]); K.put(g, plate(.12, .04, .08, .015), a, [.19, .115, s * .11], [s * -.3, 0, -.25]); K.put(g, K.cone(.022, .09, 4), tooth, [.36, -.11, s * .06], [PI, 0, 0]); K.put(g, K.cone(.018, .07, 4), tooth, [.27, -.1, s * .075], [PI, 0, 0]); K.put(g, K.cone(.1, .24, 5), b, [-.02, -.08, s * .2], [s * 1.9, 0, .9], [.7, 1, 1]); }); };
R.outfits.Shaman = (K, c, J) => {
  const el = c.spec === 'Elemental', re = c.spec === 'Restoration' || c.role === 'healer', T = J.torso, pelt = K.pick([['#4d5560', '#9aa4b0'], ['#5a4030', '#a37a56'], ['#8f8a84', '#e4dfd6'], ['#2f2d33', '#666370']], c.seed + .2), o = el ? { mail: ['#23406e', '#4a86d0'], orb: ['#0a4cff', '#4cc0ff'], cl: ['#0a3f8c', '#1f86e8'], trim: ['#a87a2a', '#f2cc66'] } : re ? { mail: ['#1c5560', '#48a8a4'], orb: ['#008a80', '#3fe6c4'], cl: ['#0b4f7a', '#1f97c0'], trim: ['#8a6a34', '#e6cc8a'] } : { mail: ['#35425a', '#6c84a8'], orb: ['#0f49e0', '#58a4ff'], cl: ['#0a3a80', '#1a70d8'], trim: ['#8a4f22', '#d9904a'] };
  const mail = K.metal(...o.mail), trim = K.metal(...o.trim), cl = K.matte(...o.cl), glow = K.glow(...o.orb), lea = K.matte('#4a2e1c', '#8a5c38'), bone = K.matte('#a99570', '#f3e6c6'), stone = K.matte('#4f545c', '#8d949e'), wolfHat = !re && H(c, .6) < (el ? .25 : .5);
  body(T, c, mail); K.put(T, K.lathe([[.37, .5], [.445, .62], [.47, .78], [.42, .95], [.26, 1.03]], 16), lea, null, null, [.8, 1, 1]); belt(T, lea, trim, .375, .28, .16); K.put(T, K.ball(.09, .6, 1, 1, 9), glow, [.41, .28, 0]);
  // a string of teeth, and a rune on the chest
  for (let j = 0; j < 7; j++) { const a = (j - 3) * .3; K.put(T, K.cone(.035, .15 + (j === 3 ? .06 : 0), 5), bone, [Math.cos(a) * .37 + .01, .8 - Math.cos(a) * .1 + .04, Math.sin(a) * .42], [PI, 0, 0]); } K.put(T, K.ring(.36, .022, 14, 4, PI), lea, [.02, .82, 0], [PI / 2 - .12, 0, -PI / 2], [1.15, 1, 1]);
  K.put(T, K.sheet([[0, .1], [.09, 0], [0, -.13], [-.09, 0]], .03, .01), trim, [.385, .6, 0], FACE); K.put(T, K.gem(.05), glow, [.41, .59, 0], null, [.6, 1.4, 1]);
  // kilt: strips all round, long cloth in front and behind
  for (let j = 0; j < 10; j++) { const a = (j + .5) / 10 * PI * 2, q = K.group(T, [Math.cos(a) * .29, .25, Math.sin(a) * .35], [0, -a, 0]), n = K.group(q, null, [0, 0, .3]); K.put(n, K.sheet([[-.13, 0], [.13, 0], [.15, -.36], [0, -.46], [-.15, -.36]], .03, .012), j % 2 ? lea : mail, null, FACE); K.put(n, K.gem(.04), trim, [.025, -.35, 0]); }
  drape(T, { y: .24, len: .82, w: [.13, .17], out: .16, dir: -1, x: .37, folds: .015, paint: cl, trim, seed: 0, waves: 9 }); drape(T, { y: .24, len: .8, w: [.16, .21], out: .14, x: -.31, folds: .02, paint: cl, trim, seed: 0, waves: 9 });
  // shoulders
  const kind = el ? 0 : re ? 1 : 2; K.both((s) => {
    const q = side(T, s, [0, .97, .53], [.35, 0, 0]);
    if (s > 0 && !wolfHat && !(re && H(c, .7) < .5)) { fur(q, .14, 10, pelt, .32, .14, .85, [-.03, .02, .02], null, [1.1, 1, 1]); wolf(K.group(q, [.06, .16, .04], [-.35, -.25, -.05], 1.12), pelt, glow); return; }
    dome(q, .3, .14, lea, trim, [0, -.1, .1], [.4, 0, 0]); fur(q, .2, 11, pelt, .2, .1, .75, [0, -.01, .02]); const d = K.group(q, [0, .02, 0]);
    if (kind === 0) { dome(d, .29, .22, mail, trim); K.both((k) => K.put(d, K.lock([[k * .2, .06, .08], [k * .32, .24, .1], [k * .24, .46, .03], [k * .1, .56, 0]], [.075, .065, .045, .006], 1, 7, 7), bone)); }
    else if (kind === 1) { dome(d, .28, .2, mail, trim); for (let j = 0; j < 4; j++) K.put(d, K.sheet([[0, 0], [.07, .16], [.05, .34], [0, .46], [-.05, .34], [-.07, .16]], .015, .012), K.matte(...(j % 2 ? ['#1c7a86', '#7fe0cf'] : ['#d8c49a', '#fff8e4'])), [-.18 + j * .12, .08, .1], [.75, 0, .45 - j * .3]); }
    else { // a totem's face in stone
      K.put(d, plate(.42, .36, .36, .06), stone, [0, .12, .02]); K.put(d, plate(.48, .09, .42, .03), trim, [0, .31, .02]); const t = K.group(d, [0, .1, .2]); K.both((k) => { K.put(t, plate(.1, .07, .04, .015), glow, [k * .1, .06, .01], [0, 0, k * .3]); K.put(t, K.cone(.03, .1, 4), bone, [k * .08, -.05, .03]); }); K.put(t, plate(.09, .13, .07, .02), stone, [0, .0, .02]); K.put(t, plate(.26, .06, .03, .01), K.matte('#22262c'), [0, -.1, .0]); K.both((k) => K.put(d, K.lock([[k * .2, .26, 0], [k * .36, .34, 0], [k * .4, .54, 0]], [.06, .05, .005], 1, 6, 5), bone)); }
  });
  // elements that float over the shoulders
  const orb = (x, y, z, r, n) => { const q = K.group(T, [x, y, z], [0, n, 0]); if (re) { K.put(q, K.lathe([[0, -r], [r * .75, -r * .7], [r, 0], [r * .7, r * .7], [r * .25, r * 1.5], [0, r * 2.1]], 10), glow, null, [0, 0, .35]); K.put(q, K.ball(r * .35, 1, 1, 1, 6), glow, [r * 1.5, r * .5, 0]); K.put(q, K.ball(r * .28, 1, 1, 1, 6), glow, [-r * 1.4, -r * .7, r * .3]); return; }
    K.put(q, K.ball(r, 1, 1, 1, 10), glow); if (el) for (let j = 0; j < 3; j++) K.put(q, K.sheet([[.02, .1], [.09, .25], [.045, .24], [.1, .4], [-.03, .2], [.02, .21], [-.045, .1]], .02), K.glow('#6fd0ff', '#eafaff'), null, [.3, j * 1.2, j * 2.1 - 1.4]); else for (let j = 0; j < 4; j++) K.put(q, K.gem(r * .5), stone, [Math.cos(j * 1.6) * r * 1.9, (j % 2 - .5) * r, Math.sin(j * 1.6) * r * 1.9], [j, j, 0], [1, 1.3, .8]); };
  if (el) { orb(-.05, 1.42, -.62, .1, 1); if (wolfHat) orb(-.05, 1.42, .62, .1, 5); else orb(-.32, 1.42, .5, .09, 5); } else if (re) { orb(-.1, 1.44, -.66, .1, 1); orb(-.3, 1.4, .5, .08, 2); } else orb(-.1, 1.62, -.62, .075, 1);
  J.upper.forEach((g) => { sleeve(g, c.female || el || re ? mail : K.matte(c.skin), 1.05); K.put(g, K.ring(.14, .026, 10, 3), lea, [0, -.36, 0], [PI / 2, 0, 0]); K.put(g, K.ball(.12, 1, .9, 1, 9), lea, [0, -.5, 0]); });
  J.fore.forEach((g) => { bracer(g, c, { m: lea, trim, glove: null, fat: 1.05 }); fur(g, .15, 9, pelt, .17, .09, 1.1, [0, -.0, 0]); });
  J.leg.forEach((g) => { leg(g, c, { pants: lea, boot: K.matte(K.shade(pelt[0], .8), pelt[1]), foot: '#5a3b26', fat: 1.08 }); fur(g, .17, 11, pelt, .24, .11, 1.15, [.01, -.37, 0]); fur(g, .15, 10, pelt, .22, .11, 1.2, [.01, -.54, 0]); K.put(g, K.ring(.215, .024, 11, 3), trim, [.01, -.55, 0], [PI / 2 + .1, 0, 0]); });
  // pelt down the back
  fur(T, .2, 12, pelt, .3, .13, .55, [-.04, 1.0, 0], [0, 0, .15], [.95, 1, 1.25]); drape(J.cape, { y: .04, len: .9, w: [.3, .36], arch: .1, torn: .24, folds: .04, waves: 19, paint: K.matte(pelt[0], pelt[1]), seed: c.seed }); K.put(J.cape, K.lock([[-.24, -.75, 0], [-.32, -1.05, 0], [-.36, -1.4, .04]], [.05, .11, .01], 1, 7, 6), K.matte(pelt[1], pelt[0]));
  if (wolfHat) { const g = J.head; HOOD(g, K.matte(pelt[0], pelt[1]), K.matte(K.shade(pelt[0], .8)), .4); const w = K.group(g, [.06, .38, 0], [0, 0, -.12], 1.18); wolf(w, pelt, glow, 0); fur(g, .3, 10, pelt, .24, .13, 1.0, [-.03, -.12, 0], null, 1, .2, .8); return { cover: 'hood', high: .8 }; }
  return { cover: 'none', high: el || re ? .55 : .45 };
};

// ---- Hunter ----
R.outfits.Hunter = (K, c, J) => {
  const T = J.torso, o = H(c, .15) < .64 ? { a: ['#2f6d2a', '#5cab45'], d: ['#1d4a1e', '#377a2e'] } : K.pick([{ a: ['#6b4420', '#a8743c'], d: ['#452a14', '#74491f'] }, { a: ['#6a1c2c', '#a83a48'], d: ['#42101c', '#7a2432'] }, { a: ['#175258', '#339090'], d: ['#0f3840', '#1e6068'] }], c.seed + .25), a = K.matte(...o.a), d = K.matte(...o.d), hide = K.matte('#4a2a15', '#8a5830'), hideL = K.matte('#7a4c26', '#b5804a'), strap = K.matte('#3a2415', '#5c3a20'), gold = K.metal('#a8650f', '#ffc23c'), hose = K.matte('#5c4c2a', '#94824e'), pc = K.pick([['#a81e1a', '#ff5540'], ['#c9a01e', '#ffe66a'], ['#1f6fb0', '#62c4ff'], ['#cfc8b4', '#ffffff'], ['#a82a5c', '#ff72a4']], c.seed + .5), plume = K.matte(...pc), linen = K.matte('#c9b78e', '#f4e8c8');
  body(T, c, a); belt(T, strap, gold, .37, .28, .14);
  // the jagged skirt, two layers
  for (const [n, r, y, l, m] of [[9, .3, .24, .5, d], [9, .315, .25, .4, a]]) for (let j = 0; j < n; j++) { const t = (j + (m === a ? 0 : .5)) / n * PI * 2, q = K.group(T, [Math.cos(t) * r * .84, y, Math.sin(t) * r], [0, -t, 0]); K.put(q, K.sheet([[-.13, 0], [.13, 0], [.16, -l * .6], [0, -l], [-.16, -l * .6]], .025, .012), m, null, [0, PI / 2, .42]); }
  // laced collar, strap, pouch
  K.put(T, K.sheet([[-.11, .16], [.11, .16], [0, -.2]], .03, .01), linen, [.3, .86, 0], [0, PI / 2, .25]); for (const y of [.78, .86]) K.both((s) => K.put(T, K.box(.02, .02, .13), strap, [.36 - (y - .78) * .3, y, 0], [s * .6, 0, 0]));
  K.put(T, K.lathe([[.4, -.1], [.36, .02], [.24, .1], [.19, .05]], 16), d, [-.02, 1.0, 0], null, [.9, 1, 1.08]); K.put(T, K.ring(.43, .05, 20, 4), strap, [0, .64, 0], [PI / 2 + .72, 0, 0], [.82, 1.2, 1.3]); K.put(T, plate(.05, .13, .13, .02), gold, [.36, .66, 0], [.75, 0, 0]);
  { const b = K.group(T, [.12, .16, -.4], [0, .3, 0]); K.put(b, plate(.2, .18, .13, .04), hideL); K.put(b, plate(.21, .08, .15, .03), hide, [0, .06, 0]); K.put(b, K.ball(.025, 1, 1, 1, 6), gold, [0, .03, -.08]); }
  // shoulders: leaf-shaped leather, one over the other
  K.both((s) => { const q = side(T, s, [0, .95, .47], [.45, 0, 0]); K.put(q, K.ball(.23, 1.05, .62, 1.05, 12), hide, [0, -.03, .07]); K.put(q, K.ball(.22, 1.05, .7, .95, 12), d, [0, .04, .0]); K.put(q, K.ring(.225, .022, 12, 4), gold, [0, .0, .0], [PI / 2, 0, 0], [1.05, .95, 1]); });
  // quiver
  { const q = K.group(T, [-.44, .78, .1], [.5, 0, .22]); K.put(q, K.lathe([[0, -.56], [.12, -.54], [.15, 0], [.175, .38], [.15, .38], [0, .3]], 12), hide); for (const y of [.33, -.38]) K.put(q, K.cyl(.19 + (y < 0 ? -.045 : 0), .18 + (y < 0 ? -.045 : 0), .08, 12), gold, [0, y, 0]); for (let j = 0; j < 5; j++) { const x = Math.cos(j * 1.3) * .085, z = Math.sin(j * 1.3) * .085, h = .02 * (j % 3); K.put(q, K.cyl(.018, .018, .34, 5), hideL, [x, .5 + h, z]); K.put(q, K.box(.022, .2, .12), plume, [x, .62 + h, z], [0, j, 0]); K.put(q, K.box(.12, .2, .022), plume, [x, .62 + h, z], [0, j, 0]); } }
  J.upper.forEach((g) => { sleeve(g, a, 1.08); }); J.fore.forEach((g) => { bracer(g, c, { m: hide, trim: null, glove: c.skin === undefined ? null : H(c, .9) < .5 ? '#6b4021' : null, fat: 1.08 }); K.put(g, K.ring(.16, .03, 10, 3), hideL, [0, -.04, 0], [PI / 2, 0, 0]); for (const y of [-.16, -.27]) K.put(g, K.ring(.13, .014, 10, 3), strap, [0, y, 0], [PI / 2, 0, 0]); });
  J.leg.forEach((g) => { leg(g, c, { pants: hose, boot: hide, foot: '#6b4021', fat: 1.04 }); K.put(g, K.lathe([[.165, -.52], [.235, -.38], [.225, -.35], [.16, -.4]], 13), hideL, [.01, 0, 0], null, [1.08, 1, 1]); K.put(g, plate(.04, .09, .1, .015), gold, [.18, -.62, 0]); K.put(g, K.ring(.165, .02, 10, 3), strap, [.01, -.62, 0], [PI / 2, 0, 0]); });
  drape(J.cape, { y: .05, len: 1.15, w: [.24, .44], paint: d, out: .12, arch: .08, folds: .045, waves: 19, seed: c.seed, torn: .12 });
  // the hat: a long beak in front, turned up behind, a crown that bends back to a point, and a feather that is far too long
  const hat = K.group(J.head, [-.03, .235, 0], [.1, 0, .2]);
  K.put(hat, K.bend(K.lathe([[.37, -.02], [.375, .08], [.35, .2], [.28, .31], [.19, .41], [.1, .52], [0, .62]], 14), (p) => { const u = Math.max(0, p.y - .1); p.x -= u * u * 1.15; p.y -= u * u * .3; }), a, [-.03, .02, 0], null, [1.05, 1, .98]);
  K.put(hat, K.cyl(.385, .395, .1, 18), strap, [-.03, .07, 0], null, [1.05, 1, .98]); K.put(hat, plate(.04, .12, .13, .02), gold, [.375, .08, 0]);
  {     // brim as rings from a lathe, so that it bends smoothly
    const g = K.lathe([[.3, 0], [.72, 0], [1, .0], [1.02, .02], [1, .045], [.72, .045], [.3, .045]], 26); K.bend(g, (p) => { const r = Math.hypot(p.x, p.z) || 1, x = p.x / r, z = p.z / r, y = p.y, X = r * (x > 0 ? .46 * x + .48 * x ** 7 : .56 * x), Z = r * z * (.46 - .1 * Math.max(0, x)), u = Math.max(0, r - .72) / .3; p.x = X - (x < 0 ? x * u * .1 : 0); p.z = Z; p.y = y + u * (.24 * z * z * (x > 0 ? 1 - x : 1) + (x < 0 ? .3 * x * x : 0)) + (X > .4 ? (X - .4) * .1 : 0); }); K.put(hat, g, d, [0, -.04, 0]); }
  { const q = K.group(hat, [-.04, .08, .37], [.38, 0, .62]), way = [[0, -.06, 0], [.03, .3, .02], [-.03, .7, .05], [-.24, 1.08, .06], [-.58, 1.3, .03]]; K.put(q, K.bend(K.lock(way, [.02, .1, .17, .18, .15, .01], .2, 8, 12), (p) => { p.z += p.x * .5; }), plume, null, [0, .95, 0]); K.put(q, K.bend(K.lock(way, [.03, .028, .022, .016, .006], 2, 5, 8), (p) => { p.z += p.x * .5; }), linen, null, [0, .95, 0]); }
  return { cover: 'hat', high: .85 };
};
})(globalThis.REPLAY);
