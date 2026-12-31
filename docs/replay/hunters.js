// Hunters in the replays: a feathered hat, hair, a bow they draw and arrows that fly, in 3D and on their discs in 2D.
// Everything is a function of the time: every shot that landed was let go a moment before, and the bow is drawn before that.
(function (R) {
const BADGE_2D = false; // false takes the hat and bow off the hunters' 2D badges; the arrows and the 3D look stay
'use strict';
const { cl, ease, lerp } = R, F = R.fight, { D, raid, units, hash } = F, PI = Math.PI;
// What leaves the bow, and the color it trails. Volley comes down from above.
const SHOTS = { 'Auto Shot': '#f4e9cf', 'Aimed Shot': '#ffd45a', 'Multi-Shot': '#ffb066', 'Arcane Shot': '#d58bff', 'Sniper Shot': '#ffffff', 'Storm Shot': '#7be0ff', 'Concussive Shot': '#ffe08a', 'Serpent Sting': '#7fe04a' }, isHunter = raid.map((r) => r.cls === 'Hunter');
const RAIN = D.spells.indexOf('Volley'), colorOf = D.spells.map((n) => SHOTS[n]);
const spotOf = (g, t) => F.at(g, t), AIM = 'Aimed Shot';
// One arrow a hit: [let go, lands, raider, enemy, color, large, seed]. Serpent Sting lands with no damage of its own, so its press stands for it.
const shots = raid.map(() => []);
for (const h of D.hits) if (isHunter[h[1]] && h[4] === 1 && colorOf[h[6]]) shots[h[1]].push([0, h[0], h[1], h[7], colorOf[h[6]], h[5] || D.spells[h[6]] === 'Sniper Shot' ? 1 : 0, h[0] + h[7] * .37]);
for (const a of D.auras) if (a[0] < 0 && a[5] >= 0 && isHunter[a[5]] && a[1] === 'Serpent Sting') for (const t of [a[2], ...(a[7] || [])]) if (t > -3 && units[-1 - a[0]]) shots[a[5]].push([0, t, a[5], -1 - a[0], SHOTS['Serpent Sting'], 0, t]);
for (const l of shots) { for (const s of l) { const p = spotOf(raid[s[2]].g, s[1]), b = spotOf(units[s[3]].g, s[1]); s[0] = s[1] - cl(Math.hypot(p.x - b.x, p.z - b.z) / 55, .12, .7); } l.sort((a, b) => a[0] - b[0]); }
const loosed = shots.map((l) => l.map((s) => s[0])), aiming = raid.map((_, i) => isHunter[i] ? D.press.filter((p) => p[0] === i && p[3] === AIM && p[4] !== 4 && p[2] - p[1] > .5) : []);
const before = (l, t) => { let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] <= t) lo = m + 1; else hi = m; } return lo - 1; };
// How a hunter holds the bow at `t`: up = 0 at the side, 1 aimed; draw = how far the string is back; gone = seconds since the last arrow left.
const hold = (i, t) => {
  const l = loosed[i], k = before(l, t), was = k < 0 ? -99 : l[k], next = k + 1 < l.length ? l[k + 1] : 1e9, wait = next - t, gone = t - was, cast = aiming[i].find((p) => t >= p[1] && t < p[2]);
  const span = Math.min(.55, Math.max(.16, (next - was) * .7)); let draw = wait < span ? ease(1 - wait / span) : 0; if (cast) draw = Math.max(draw, (.35 + .65 * ease((t - cast[1]) / (cast[2] - cast[1]))) * ease((gone - .12) / .4));
  const up = next - was < 3.6 ? 1 : Math.max(ease(1 - (wait - .6) / .4), ease(1 - (gone - .7) / .5), cast ? ease((t - cast[1]) / .3) : 0);
  return { up, draw, gone, wait, armed: gone > .14 && up > .5 };
};
const high = (i) => { const f = kitFig(i); return f ? f.tall * f.g.scale.y * .66 : 3; }, kitFig = (i) => R.view3d && R.figOf && R.figOf(raid[i]); // an arrow leaves at the height of the bow, a gnome's too
const H = R.hunter = { hold, takes: (h) => isHunter[h[1]] && (h[4] === 1 && !!colorOf[h[6]] || h[6] === RAIN && h[4] < 4) };

// ---- the arrows ----
let pool = [], scene = null;
const arrow3 = (T, n) => { while (pool.length <= n) { const g = new T.Group(), m = (c) => new T.MeshStandardMaterial({ color: c, roughness: .7 }), put = (geo, mat, x, rx, rz) => { const q = new T.Mesh(geo, mat); q.position.x = x; q.rotation.set(rx || 0, 0, rz || 0); q.castShadow = true; g.add(q); };
  put(new T.CylinderGeometry(.055, .055, 2.3, 6), m('#b98a52'), -1.4, 0, PI / 2); put(new T.ConeGeometry(.17, .5, 6), m('#dfe6ee'), -.15, 0, -PI / 2); const vane = new T.MeshStandardMaterial({ side: 2, roughness: .8 }); for (let j = 0; j < 3; j++) put(new T.BoxGeometry(.55, .42, .03), vane, -2.35, j * PI / 3); g.vane = vane; g.rotation.order = 'YZX'; scene.add(g); pool.push(g); } return pool[n]; };
// `a` = where the arrow's tip is, `b` = a point behind it.
const flat2 = (kit, a, b, col, large, alpha) => { const c = kit.flat, [x, y] = kit.proj(a[0], a[1], a[2]), [u, v] = kit.proj(b[0], b[1], b[2]), len = Math.hypot(x - u, y - v) || 1, dx = (x - u) / len, dy = (y - v) / len, L = large ? 30 : 24, w = large ? 3 : 2.4, X = x - dx * L, Y = y - dy * L; c.save(); c.globalAlpha = alpha; c.lineCap = 'round';
  for (const [wd, s] of [[w + 3, '#0a1224'], [w, '#c99a5e']]) { c.lineWidth = wd; c.strokeStyle = s; c.beginPath(); c.moveTo(X, Y); c.lineTo(x - dx * 4, y - dy * 4); c.stroke(); }
  c.lineWidth = 1.2; c.strokeStyle = '#0a1224'; c.fillStyle = '#eef3fa'; c.beginPath(); c.moveTo(x + dx * 3, y + dy * 3); c.lineTo(x - dx * 6 - dy * 4.5, y - dy * 6 + dx * 4.5); c.lineTo(x - dx * 6 + dy * 4.5, y - dy * 6 - dx * 4.5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = col; for (const s of [1, -1]) { c.beginPath(); c.moveTo(X + dx * 9, Y + dy * 9); c.lineTo(X + dx * 4 - dy * 5 * s, Y + dy * 4 + dx * 5 * s); c.lineTo(X - dx * 4 - dy * 5 * s, Y - dy * 4 + dx * 5 * s); c.lineTo(X, Y); c.closePath(); c.fill(); c.stroke(); } c.restore(); };
H.arrows = (t, ctx, pick, kit) => {
  let n = 0; if (kit.three && scene !== kit.three) { scene = kit.three; pool = []; }
  const fly = (a, b, col, large, alpha) => { if (!kit.three) return flat2(kit, a, b, col, large, alpha); if (n > 70) return; const g = arrow3(kit.T, n++), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]; g.visible = true; g.position.set(a[0], a[1], a[2]); g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))); g.scale.setScalar(large ? 1.25 : 1); g.vane.color.set(col); };
  shots.forEach((l, i) => { if (!l.length) return; const p = ctx.p[i], sel = pick < 0 || pick === i ? 1 : .55;
    for (let k = before(loosed[i], t); k >= 0 && t - l[k][0] < 1.3; k--) { const [go, hit, , u, col, large, seed] = l[k], e = units[u], b = ctx.u[u], s = t - hit; if (e.hide || s > .45) continue;
      // it sticks for a blink where it hit, off to one side of the middle
      const wide = Math.min(2.4, e.reach * .4), tx = b.x + Math.cos(b.f) * e.reach * .28 + (hash(seed + .3) - .5) * wide, tz = b.z - Math.sin(b.f) * e.reach * .28 + (hash(seed + .6) - .5) * wide, ty = Math.max(1.2, e.tall * (.29 + hash(seed) * .2)) + F.lift(u, t), far = Math.hypot(tx - p.x, tz - p.z) || 1, fx = (tx - p.x) / far, fz = (tz - p.z) / far, x0 = p.x + fx * 2.2, z0 = p.z + fz * 2.2, arc = Math.min(2.2, far * .06);
      const on = (w) => [lerp(x0, tx, w), lerp(high(i), ty, w) + Math.sin(Math.min(1, w) * PI) * arc, lerp(z0, tz, w)], w = cl((t - go) / Math.max(.05, hit - go)), a = on(w), back = on(w - .06);
      fly(a, w < .06 ? [a[0] - fx, a[1], a[2] - fz] : back, col, large, sel * (s > .25 ? 1 - (s - .25) / .2 : 1));
      if (s < 0) for (let j = 2; j < 9; j++) { const q = w - j * .03; if (q > 0) { const v = on(q); kit.glow.put(v[0], v[1], v[2], (large ? 1.1 : .8) - j * .07, col, (.5 - j * .05) * sel); } }
      else if (s < .28) { kit.glow.put(a[0], a[1], a[2], (large ? 4 : 2.6) - s * 6, col, (1 - s / .28) * .8 * sel); for (let j = 0; j < 6; j++) { const q = hash(j + seed) * 6.283; kit.glow.put(a[0] + Math.cos(q) * s * 9, a[1] + Math.sin(q) * s * 9, a[2] + Math.sin(q * 3) * s * 5, .45, col, (1 - s / .28) * sel); } } } });
  // Volley: arrows down on everything it hits
  if (RAIN >= 0) for (const h of F.slice(D.hits, t - .3, t + .4)) { if (h[6] !== RAIN || !isHunter[h[1]] || units[h[7]].hide) continue; const b = ctx.u[h[7]], s = t - h[0], sel = pick < 0 || pick === h[1] ? .9 : .45; for (let j = 0; j < 2; j++) { const x = b.x + (hash(h[0] + j) - .5) * 3, z = b.z + (hash(h[0] + j + .4) - .5) * 3, y = Math.max(.3, -s * 38); fly([x, y, z], [x - .25, y + 1, z], '#d58bff', 0, sel * (s > 0 ? 1 - s / .3 : 1)); } }
  if (kit.three) for (; n < pool.length; n++) pool[n].visible = false;
};

// ---- in 2D: the bow in front of the disc instead of a pointer, the hat on top ----
const LOOKS = [['#e8b84a', '#d8392f'], ['#b5502a', '#f2f2ea'], ['#4a2f1e', '#ffcf3a'], ['#26201f', '#e04a7a'], ['#d9d3c4', '#3aa0e0']], looks = {}, lookOf = (r) => looks[r.name]; // hair and feather
// by name, so a hunter looks the same in every fight; two in one raid never share a look
{ const used = new Set(); for (const r of raid) if (r.cls === 'Hunter') { let n = 7; for (const ch of r.name) n = (n * 31 + ch.charCodeAt(0)) % 9973; n %= 15; while (used.has(n) && used.size < 15) n = (n + 4) % 15; used.add(n); looks[r.name] = n; } }
if (BADGE_2D) H.disc = (c, i, t, x, y, q, a) => {
  const h = hold(i, t), [, plume] = LOOKS[lookOf(raid[i]) % LOOKS.length], line = Math.max(1.2, q * .09); c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
  c.save(); c.rotate(a + (1 - h.up) * .9); const X = q * (1.12 + .08 * h.up), Y = q * (1.02 - .1 * h.draw), pull = X - q * .12 - q * .42 * h.draw, bow = () => { c.beginPath(); c.moveTo(X - q * .12, -Y); c.quadraticCurveTo(X + q * .62, -Y * .3, X + q * .3, 0); c.quadraticCurveTo(X + q * .62, Y * .3, X - q * .12, Y); c.stroke(); };
  c.strokeStyle = '#0a1224'; c.lineWidth = line * 3.4; bow(); c.strokeStyle = '#a8662c'; c.lineWidth = line * 1.8; bow(); c.strokeStyle = '#fff8e6'; c.lineWidth = Math.max(1, line * .6); c.beginPath(); c.moveTo(X - q * .12, -Y); c.lineTo(pull, 0); c.lineTo(X - q * .12, Y); c.stroke();
  if (h.armed && h.draw > .02) { const tip = pull + q * 1.05; c.strokeStyle = '#0a1224'; c.lineWidth = line * 2.4; c.beginPath(); c.moveTo(pull, 0); c.lineTo(tip, 0); c.stroke(); c.strokeStyle = '#e2b878'; c.lineWidth = line; c.stroke(); c.fillStyle = '#eef3fa'; c.strokeStyle = '#0a1224'; c.lineWidth = 1; c.beginPath(); c.moveTo(tip + q * .3, 0); c.lineTo(tip - q * .06, -q * .17); c.lineTo(tip - q * .06, q * .17); c.closePath(); c.fill(); c.stroke(); } c.restore();
  c.translate(-q * .08, -q * .74); c.rotate(-.16); c.scale(q, q); c.strokeStyle = '#0a1224'; c.lineWidth = .1;
  c.fillStyle = plume; c.beginPath(); c.moveTo(-.12, -.18); c.quadraticCurveTo(-.55, -.95, -1.18, -.82); c.quadraticCurveTo(-.95, -.3, -.2, -.02); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3f7a34'; c.beginPath(); c.moveTo(-.62, .05); c.quadraticCurveTo(-.5, -.62, .02, -.6); c.quadraticCurveTo(.42, -.5, .6, .02); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2c5a27'; c.beginPath(); c.moveTo(-.92, -.12); c.quadraticCurveTo(-.7, .22, -.1, .17); c.quadraticCurveTo(.6, .16, 1.08, -.06); c.quadraticCurveTo(.5, -.1, -.1, -.03); c.quadraticCurveTo(-.6, .02, -.92, -.12); c.closePath(); c.fill(); c.stroke(); c.restore();
};

// ---- in 3D ----
H.figure = (r) => {
  if (r.cls !== 'Hunter' || r.body !== 'mail') return null;
  const T = THREE, mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o)), add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; g.add(q); return q; }, group = (g, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); g.add(q); return q; };
  const ball = (a, x = 1, y = 1, z = 1) => { const g = new T.SphereGeometry(a, 16, 12); g.scale(x, y, z); return g; }, cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), cone = (a, h, n = 10) => new T.ConeGeometry(a, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z);
  const seed = lookOf(r), [hairC, plumeC] = LOOKS[seed % LOOKS.length], style = Math.floor(seed / 5) % 3, green = mat('#4f9440'), dark = mat('#2f6129'), hose = mat('#7a6a3c'), hide = mat('#6b4021'), belt = mat('#3a2415'), skin = mat('#e0aa82'), hair = mat(hairC, { roughness: .6 }), plume = mat(plumeC, { side: 2, roughness: .6 }), gold = mat('#e8bf4a', { metalness: .4, roughness: .4 }), wood = mat('#9a5a26', { roughness: .5 }), eye = new T.MeshBasicMaterial({ color: '#1a1410' });
  const g = new T.Group(), top = group(g), out = { g, top, legs: [], armR: new T.Group(), armL: new T.Group(), kind: 'archer' };
  // tights and tall boots with a turned-down cuff
  for (const s of [1, -1]) { const l = group(g, 0, .95, s * .22); add(l, cyl(.17, .14, .5), hose, 0, -.22, 0); add(l, cyl(.17, .15, .48), hide, 0, -.62, 0); add(l, cyl(.23, .19, .13), hide, 0, -.42, 0); add(l, box(.46, .18, .25), hide, .1, -.87, 0); add(l, cone(.12, .26, 8), hide, .4, -.86, 0, 0, 0, -1.3); out.legs.push(l); }
  // a jerkin with a jagged skirt, belted, a cape and a quiver
  add(top, cyl(.42, .33, .72), green, 0, 1.6, 0); add(top, cyl(.34, .56, .42, 14), green, 0, 1.08, 0); for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283; add(top, cone(.17, .3, 4), green, Math.cos(a) * .47, .8, Math.sin(a) * .47, PI, 0, 0); } add(top, cyl(.37, .37, .13), belt, 0, 1.26, 0); add(top, box(.06, .17, .2), gold, .37, 1.26, 0); { const b = add(top, new T.TorusGeometry(.43, .055, 6, 22), belt, 0, 1.6, 0, PI / 2 + .72, 0, 0); b.scale.set(1, 1.18, 1.3); }
  for (const s of [1, -1]) add(top, ball(.21, 1.05, .8, 1), dark, 0, 1.92, s * .44); add(top, cyl(.24, .38, .2), dark, 0, 1.99, 0); const cape = group(top, -.3, 1.95, 0); add(cape, box(.06, 1.25, .78), dark, -.12, -.6, 0, 0, 0, -.16);
  const quiver = group(top, -.5, 1.75, .12); quiver.rotation.set(.5, 0, .22); add(quiver, cyl(.17, .13, .95), hide, 0, -.1, 0); add(quiver, cyl(.19, .19, .08), gold, 0, .36, 0); for (let j = 0; j < 4; j++) { const x = Math.cos(j * 1.6) * .08, z = Math.sin(j * 1.6) * .08; add(quiver, cyl(.02, .02, .4, 5), wood, x, .55, z); add(quiver, box(.03, .24, .14), plume, x, .72, z, 0, j); }
  // the head: a big hat over a lot of hair
  const head = group(top, .03, 2.22, 0); add(head, ball(.31), skin); add(head, ball(.075), skin, .32, -.03, 0); for (const s of [1, -1]) { add(head, ball(.045), eye, .285, .05, s * .11); add(head, ball(.08, .6, 1.2, .8), skin, -.02, -.02, s * .31); }
  add(head, ball(.34, .95, .95, 1.06), hair, -.08, .06, 0);
  if (style === 0) for (let j = 0; j < 7; j++) { const a = PI * (.42 + j / 6 * 1.16); add(head, ball(.15, 1, 1.9, 1), hair, Math.cos(a) * .3 - .03, -.22 - .05 * (j % 2), Math.sin(a) * .31, 0, 0, -.25 * Math.cos(a)); } // long and loose
  else if (style === 1) { add(head, ball(.13), hair, -.4, .02, 0); add(head, ball(.13, 1, 2.6, 1), hair, -.52, -.28, 0, 0, 0, -.3); add(head, ball(.08, 1, 2, 1), hair, -.64, -.6, 0, 0, 0, -.1); add(head, cyl(.09, .09, .07), gold, -.43, -.02, 0, 0, 0, 1); } // a ponytail
  else for (let j = 0; j < 8; j++) { const a = PI * (.38 + j / 7 * 1.24); add(head, ball(.13), hair, Math.cos(a) * .3, -.08 - .06 * (j % 2), Math.sin(a) * .33); } // curls
  if (style !== 1) { for (const s of [1, -1]) add(head, ball(.06, .7, .55, 1.7), hair, .32, -.1, s * .08, s * .35, 0, 0); if (style === 0) add(head, cone(.07, .2, 6), hair, .27, -.3, 0, PI, 0, 0); } // a moustache, and a goatee with the long hair
  const hat = group(head, -.02, .22, 0); hat.rotation.set(.1, 0, .06);
  const crown = add(hat, ball(.36, 1.12, 1, .92), green, -.03, .12, 0); crown.scale.y = 1.05; add(hat, cone(.3, .45, 12), green, -.14, .45, 0, 0, 0, .45); add(hat, cyl(.4, .41, .09, 16), belt, 0, .06, 0);
  // the brim: a long beak in front, turned up behind
  { const s = new T.Shape(); s.moveTo(1.05, 0); s.quadraticCurveTo(.5, .42, 0, .5); s.quadraticCurveTo(-.52, .48, -.58, 0); s.quadraticCurveTo(-.52, -.48, 0, -.5); s.quadraticCurveTo(.5, -.42, 1.05, 0); const b = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 10 }), p = b.attributes.position; b.rotateX(-PI / 2); for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); p.setY(j, p.getY(j) + (x < 0 ? x * x * 1.1 : -x * x * .06) + z * z * .7 * (x < .3 ? 1 : .4)); } b.computeVertexNormals(); add(hat, b, dark, 0, -.02, 0); }
  // the feather, longer than it needs to be
  const quill = group(hat, -.08, .16, .34); quill.rotation.set(.5, 0, .85); { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.3, .55, .1, 1.35); s.quadraticCurveTo(-.28, .8, -.16, .15); s.closePath(); const b = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 10 }), p = b.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) - p.getY(j) ** 2 * .22); b.computeVertexNormals(); add(quill, b, plume); }

  // Arms are drawn from the shoulder to wherever the hand is, bent at the elbow.
  const UP = new T.Vector3(0, 1, 0), v = new T.Vector3(), V = (x, y, z) => new T.Vector3(x, y, z), limb = (r1, r2, m) => { const q = add(top, cyl(r1, r2, 1), m); return (a, b) => { v.subVectors(b, a); const d = v.length() || 1e-3; q.position.addVectors(a, b).multiplyScalar(.5); q.scale.set(1, d, 1); q.quaternion.setFromUnitVectors(UP, v.multiplyScalar(-1 / d)); }; };
  const arm = (z) => { const s = V(0, 1.86, z), upper = limb(.14, .11, green), fore = limb(.115, .095, hide), fist = add(top, ball(.13), skin), mid = V(0, 0, 0); return (h, ex, ey, ez) => { const d = Math.min(.98, s.distanceTo(h)), k = Math.sqrt(Math.max(0, .25 - d * d / 4)); mid.addVectors(s, h).multiplyScalar(.5); mid.x += ex * k; mid.y += ey * k; mid.z += ez * k; upper(s, mid); fore(mid, h); fist.position.copy(h); }; }, left = arm(-.46), right = arm(.46);
  // the bow stands along y with its string towards -x; `nock` is where the string is held
  const bow = group(top), W = [[-.36, 1.42], [-.08, 1.18], [.17, .7], [.1, .28], [0, 0], [.1, -.28], [.17, -.7], [-.08, -1.18], [-.36, -1.42]]; add(bow, new T.TubeGeometry(new T.CatmullRomCurve3(W.map(([x, y]) => V(x, y, 0))), 30, .06, 7, false), wood); add(bow, cyl(.085, .085, .32, 8), hide); for (const s of [1, -1]) add(bow, ball(.075), gold, -.36, s * 1.42, 0);
  const cord = mat('#fff6df', { emissive: '#fff6df', emissiveIntensity: .35 }), half = [1, -1].map((s) => { const q = add(bow, cyl(.018, .018, 1, 5), cord), tip = V(-.36, s * 1.42, 0); return (n) => { v.subVectors(tip, n); const d = v.length(); q.position.addVectors(tip, n).multiplyScalar(.5); q.scale.set(1, d, 1); q.quaternion.setFromUnitVectors(UP, v.multiplyScalar(1 / d)); }; });
  const dart = group(bow); add(dart, cyl(.035, .035, 1.35, 6), wood, .67, 0, 0, 0, 0, PI / 2); add(dart, cone(.085, .24, 6), mat('#dfe6ee', { metalness: .4 }), 1.44, 0, 0, 0, 0, -PI / 2); add(dart, box(.28, .2, .025), plume, .16, 0, 0); add(dart, box(.28, .025, .2), plume, .16, 0, 0);
  const hl = V(0, 0, 0), hr = V(0, 0, 0), nock = V(0, 0, 0), from = V(0, 0, 0), mix = (o, a, b, k) => o.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  // walk 0..1 and step (radians) of the legs, act = 1 just after anything they did, over = seconds since the kill (or -1), fell = seconds since they dropped (or -1)
  out.pose = (t, { i, walk, step, act, over, fell }) => {
    const h = hold(i, t), won = over > .6 ? 1 : 0, dead = fell >= 0 ? cl(fell / .5) : 0, up = dead || won ? 0 : h.up, draw = up * h.draw, turn = -.95 * up, back = h.gone < .28 && up ? 1 - h.gone / .28 : 0;
    // side on to the target: the left shoulder comes forward, and head and bow still point ahead
    top.rotation.y = turn; head.rotation.y = -turn * .9; head.rotation.z = -.05 * draw; const c = Math.cos(turn), s = Math.sin(turn), ahead = (x, y, z) => [x * c - z * s, y, x * s + z * c];
    const L = ahead(.98, 1.88, -.06), sway = Math.sin(step) * .3 * walk;
    mix(hl, [.3 + sway * .8, 1.2, -.62], L, up); if (won) hl.set(.1, 2.75 + Math.sin(t * 9 + i) * .08, -.6); if (dead) mix(hl, [.3, 1.2, -.62], [.2, 2.55, -.9], dead);
    bow.position.copy(hl); bow.rotation.set(won ? .2 : 0, -turn, up ? lerp(-.95, 0, up) : won ? -.3 : -.95); bow.scale.x = 1 + .22 * draw;
    // the string springs back past its place and hums out
    const hum = back ? Math.sin(h.gone * 70) * .1 * back : 0; nock.set((-.36 - .74 * draw + hum) / bow.scale.x, 0, 0); half[0](nock); half[1](nock); dart.position.copy(nock); dart.scale.x = 1 / bow.scale.x; dart.visible = up > .5 && h.armed && draw > .02;
    // right hand: at the string while drawing, thrown back as it lets go, reaching to the quiver between shots
    const N = ahead(.98 - .4 - .74 * draw, 1.88, -.06), reach = up * (draw > .02 ? 0 : Math.sin(cl((h.gone - .2) / .5) * PI)), rest = [.25 - sway * .8 + act * .5 * (1 - up), 1.2 + act * .45 * (1 - up), .6]; mix(hr, rest, N, up);
    if (back) { const B = ahead(-.4, 1.92, .5); mix(from, N, B, Math.sin(back * PI * .5)); hr.copy(from); } if (reach > 0) { from.set(-.38, 2.3, .4); hr.lerp(from, reach); } if (won) hr.set(.15, 2.7 + Math.cos(t * 9 + i) * .08, .62); if (dead) mix(hr, [.25, 1.2, .6], [.1, 2.5, .95], dead);
    left(hl, 0, -1, -.3); right(hr, -.8 * up, lerp(-.8, .25, up), .5);
    cape.rotation.z = -.1 - walk * .75 - Math.sin(t * 3 + i) * .05 - walk * Math.sin(step * 2) * .08; quill.rotation.z = .85 + walk * .3 + Math.sin(t * 2.6 + i) * .08 - back * .25;
  };
  return out;
};
})(globalThis.REPLAY);
