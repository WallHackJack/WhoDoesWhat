// The raiders as small figures, one shape per kind of spec. They face +x and stand about 2.6 yards tall, a little over life size.
(function (R) {
'use strict';
const T = THREE;
const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .75 }, o));
const add = (g, geo, m, x, y, z, rx, ry, rz) => { const q = new T.Mesh(geo, m); q.position.set(x || 0, y || 0, z || 0); q.rotation.set(rx || 0, ry || 0, rz || 0); q.castShadow = true; g.add(q); return q; };
const ball = (r, x = 1, y = 1, z = 1) => { const g = new T.SphereGeometry(r, 14, 10); g.scale(x, y, z); return g; };
const cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z), cone = (r, h, n = 10) => new T.ConeGeometry(r, h, n);
const shade = (c, k) => new T.Color(c).multiplyScalar(k), GLOW = { Shadow: '#a45cff', Affliction: '#9b4dff', Arcane: '#7fb6ff', Holy: '#ffe28a', Discipline: '#ffe9b0', Balance: '#9fd0ff', Fire: '#ff9a4a', Frost: '#8fdcff', Restoration: '#9dff9a', Destruction: '#ff8a4a', Demonology: '#c08bff' };

R.figure = function (r) {
  const g = new T.Group(), top = new T.Group(); g.add(top);
  const main = mat(shade(r.color, r.cls === 'Priest' ? (r.spec === 'Shadow' ? .16 : .8) : .62)), trim = mat(r.cls === 'Priest' && r.spec !== 'Shadow' ? '#d8a93c' : shade(r.color, 1), { metalness: .1, roughness: .5 }), deep = mat(shade(r.color, .25)), skin = mat('#d9a27c'), steel = mat('#aab4c2', { metalness: .55, roughness: .35 }), wood = mat('#5a3b22');
  const out = { g, top, legs: [], armR: null, armL: null, kind: r.body };
  const hand = (z, w) => { const a = new T.Group(); a.position.set(0, 1.72, z); top.add(a); add(a, cyl(.13, .12, .8), main, 0, -.36, 0); add(a, ball(.14), skin, 0, -.8, 0); if (w) { w.position.y = -.8; a.add(w); } return a; };
  const leg = (z, m) => { const l = new T.Group(); l.position.set(0, .95, z); g.add(l); add(l, cyl(.17, .15, .8), m, 0, -.42, 0); add(l, box(.42, .2, .26), deep, .08, -.85, 0); out.legs.push(l); };
  if (r.body === 'cat' || r.body === 'bear' || r.body === 'wolf') {
    const f = r.body === 'wolf' ? mat('#8fc4ff', { transparent: true, opacity: .75, emissive: '#2a62b8', emissiveIntensity: .5 }) : mat(r.body === 'bear' ? '#6b4527' : '#3a2a24'), o = mat(r.color, { roughness: .5 });
    add(top, ball(.5, 1.75, .85, .85), f, 0, 1.05, 0); add(top, ball(.45, 1, 1, 1), f, .62, 1.12, 0);
    const h = new T.Group(); h.position.set(1.12, 1.35, 0); top.add(h); add(h, ball(.36, 1.05, .95, 1), f); add(h, ball(.2, 1.1, .8, 1), f, .3, -.08, 0);
    for (const s of [1, -1]) { add(h, cone(.13, .3, 6), f, -.05, .36, s * .2); add(h, ball(.05), new T.MeshBasicMaterial({ color: '#ffe26a' }), .29, .1, s * .14); }
    add(top, ball(.3, 1.6, .25, 1.1), o, .1, 1.45, 0);
    for (const [x, z] of [[.65, .28], [.65, -.28], [-.6, .28], [-.6, -.28]]) { const l = new T.Group(); l.position.set(x, .9, z); g.add(l); add(l, cyl(.15, .1, .85), f, 0, -.42, 0); add(l, ball(.15, 1.3, .7, 1), f, .06, -.82, 0); out.legs.push(l); }
    const tail = new T.Group(); tail.position.set(-.85, 1.2, 0); top.add(tail); add(tail, cyl(.05, .09, 1.2, 7), f, -.45, .3, 0, 0, 0, 1); out.tail = tail;
    // a bear is broad and heavy: thicker all round, round ears, a big snout and a stump of a tail
    if (r.body === 'bear') { g.children.forEach((q) => q.scale.set(1.3, 1.15, 1.6)); tail.scale.setScalar(.22); h.children.slice(2, 8).forEach((q, i) => { if (!(i % 2)) q.scale.set(.9, .5, 1.1); }); add(top, ball(.42, 1, 1, 1), f, .3, 1.42, 0); add(h, ball(.09), mat('#17100c'), .52, -.02, 0); }
    return out;
  }
  if (r.body === 'owl') {
    const f = mat('#4c5f8a'), w = mat('#c9d4ea'), o = mat(r.color);
    add(top, ball(.78, .95, 1.15, 1), f, 0, 1.35, 0); add(top, ball(.6, .7, 1, .9), w, .32, 1.25, 0); add(top, ball(.5, 1, .9, 1.1), f, .12, 2.25, 0);
    add(top, cone(.15, .42, 6), o, .66, 2.15, 0, 0, 0, -1.9);
    for (const s of [1, -1]) { add(top, ball(.11), new T.MeshBasicMaterial({ color: '#bfe3ff' }), .5, 2.35, s * .2); add(top, cyl(.03, .06, .8, 5), wood, -.05, 2.95, s * .42, s * .5); add(top, cyl(.02, .04, .4, 5), wood, .12, 3.05, s * .5, s * .2, 0, -.9); leg(s * .34, o); }
    out.armR = hand(.85); out.armL = hand(-.85); for (const a of [out.armR, out.armL]) add(a, ball(.3, .8, 1.5, .45), f, 0, -.4, 0);
    return out;
  }
  const robe = r.body === 'robe';
  if (robe) { add(top, cyl(.34, .78, 1.35, 14), main, 0, .7, 0); add(top, cyl(.79, .82, .13, 14), trim, 0, .1, 0); add(top, box(.1, 1.2, .3), trim, .5, .72, 0, 0, 0, .32); }
  else for (const s of [1, -1]) leg(s * .22, r.body === 'plate' ? steel : deep);
  add(top, cyl(robe ? .4 : .46, .34, .75, 12), main, 0, 1.58, 0); add(top, cyl(.36, .36, .12, 12), trim, 0, 1.24, 0);
  add(top, ball(.29), skin, .03, 2.25, 0);
  const pad = r.body === 'plate' ? .36 : robe ? .22 : .2; for (const s of [1, -1]) add(top, ball(pad, 1.05, .8, 1), trim, 0, 1.92, s * .5);
  if (r.body === 'plate') { add(top, ball(.34, 1, 1.05, 1), steel, -.02, 2.3, 0); add(top, box(.12, .1, .42), deep, .29, 2.28, 0); add(top, cone(.1, .5, 5), trim, -.05, 2.8, 0); }
  else { add(top, cone(.38, .75, 12), main, -.08, 2.5, 0, 0, 0, .25); add(top, ball(.35, .9, .9, 1), main, -.1, 2.26, 0); }
  if (r.body !== 'robe' || r.cls === 'Mage') add(top, box(.06, 1.4, .8), mat(shade(r.color, .4), { side: 2 }), -.42, 1.25, 0, 0, 0, -.18);
  const w = new T.Group();
  if (robe) { add(w, cyl(.05, .05, 2.7, 6), wood, 0, .35, 0); out.orb = add(w, ball(.18), new T.MeshBasicMaterial({ color: GLOW[r.spec] || '#fff' }), 0, 1.8, 0); out.glow = GLOW[r.spec]; add(w, new T.TorusGeometry(.26, .04, 6, 14), trim, 0, 1.8, 0, 0, Math.PI / 2); }
  else if (r.role === 'tank') { add(w, box(1.5, .06, .16), steel, .85, 0, 0); add(w, box(.1, .1, .5), trim, .12, 0, 0); }
  else if (r.cls === 'Paladin') { add(w, cyl(.05, .05, 2, 6), wood, .7, 0, 0, 0, 0, Math.PI / 2); add(w, box(.45, .5, .85), steel, 1.6, 0, 0); add(w, box(.47, .16, .87), trim, 1.6, 0, 0); }
  else add(w, box(1.05, .05, .13), steel, .6, 0, 0);
  out.armR = hand(.55, w);
  const o = new T.Group();
  if (r.role === 'tank') { add(o, cyl(.72, .72, .1, 6), steel, .22, .15, -.05, 0, 0, Math.PI / 2); add(o, cyl(.5, .5, .13, 6), trim, .24, .15, -.05, 0, 0, Math.PI / 2); }
  else if (r.cls === 'Rogue') add(o, box(1.05, .05, .13), steel, .6, 0, 0);
  out.armL = hand(-.55, o);
  return out;
};
})(globalThis.REPLAY = globalThis.REPLAY || {});
