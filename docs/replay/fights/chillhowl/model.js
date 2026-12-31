// Chillhowl: a hunched yeti with shell fur, tusks and horns.
(function (R) {
'use strict';
const { cl, ease, env } = R, PI = Math.PI;
R.models.yeti = {
  reach: 7.3, // how far he reaches from his middle, in yards, for his pictures from above
  tall: 12.5, scale3d: 1.55, stride: 10, idle: 3.307,
  // standing and walking
  rest(t, b) {
    const walk = cl(b.v / 4), ph = b.d * .62, br = Math.sin(t * 1.9);
    return { y: Math.abs(Math.sin(ph)) * .25 * walk, lean: .1 + .16 * walk, bow: .12, breath: br * .015, twist: Math.sin(ph) * .12 * walk, look: 0, up: .12 + br * .03, jaw: .05, r: .25 - Math.sin(ph) * .75 * walk, l: .25 + Math.sin(ph) * .75 * walk, re: .45, le: .45, ro: .2, lo: .2, step: Math.sin(ph) * .75 * walk, sway: Math.sin(t * .95) * .02 };
  },
  // what he can do: s is seconds from the moment it lands
  acts: {
    swipeL: { times: [-.4, -.24, -.12, -.02, .06, .22, .4], pose(p, s, len, mix) { mix(p, { l: 1.5, lo: 1.1, le: .7, twist: .55 }, env(s, -.42, -.16, -.12, .02)); mix(p, { l: 1.15, lo: -.2, le: .2, twist: -.55, lean: .3 }, env(s, -.1, .03, .1, .5)); } },
    swipeR: { times: [-.4, -.24, -.12, -.02, .06, .22, .4], pose(p, s, len, mix) { mix(p, { r: 1.5, ro: 1.1, re: .7, twist: -.55 }, env(s, -.42, -.16, -.12, .02)); mix(p, { r: 1.15, ro: -.2, re: .2, twist: .55, lean: .3 }, env(s, -.1, .03, .1, .5)); } },
    heave: { rank: 2, times: [-.35, -.13, -.04, .05, .3, .6], pose(p, s, len, mix) { mix(p, { y: -.2, lean: .2, r: 2.6, re: .4, l: 2.6, le: .4, jaw: .5 }, env(s, -.5, -.15, -.12, 0)); mix(p, { y: -.8, lean: .75, r: .7, re: .1, l: .7, le: .1, jaw: .6 }, env(s, -.08, .03, .3, .8)); } },
    slam: { rank: 3, times: [-.85, -.6, -.2, -.05, .05, .25, .5], pose(p, s, len, mix) { mix(p, { lean: -.18, bow: -.12, r: 2.75, l: 2.75, re: .5, le: .5, ro: .1, lo: .1, up: .4, jaw: .7, y: .3 }, env(s, -1, -.45, -.12, 0)); mix(p, { lean: .6, bow: .25, r: 1, l: 1, re: .1, le: .1, jaw: .5, y: -.6 }, env(s, -.1, .03, .25, .75)); } },
    throwR: { rank: 2, times: [-.65, -.4, -.15, 0, .08, .25, .45], pose(p, s, len, mix) { mix(p, { r: 2.9, re: .6, ro: .1, twist: .6, lean: -.12, up: .3 }, env(s, -.8, -.3, -.1, .06)); mix(p, { r: 1.2, re: 0, twist: -.5, lean: .4, jaw: .6 }, env(s, -.05, .08, .2, .6)); } },
    throwL: { rank: 2, times: [-.65, -.4, -.15, 0, .08, .25, .45], pose(p, s, len, mix) { mix(p, { l: 2.9, le: .6, lo: .1, twist: -.6, lean: -.12, up: .3 }, env(s, -.8, -.3, -.1, .06)); mix(p, { l: 1.2, le: 0, twist: .5, lean: .4, jaw: .6 }, env(s, -.05, .08, .2, .6)); } },
    // held for as long as it lasts; `loop` is how many seconds its pictures take to come round
    roar: { rank: 4, loop: 3.69, times: [0, 1, 2, 3, 4, 5], pose(p, s, len, mix) { mix(p, { lean: -.2, bow: -.2, r: .9, l: .9, ro: 1.35, lo: 1.35, re: .5 + Math.sin(s * 13) * .05, le: .5 - Math.sin(s * 12) * .05, up: .6, jaw: .85, look: Math.sin(s * 1.7) * .4, breath: .05 + Math.sin(s * 9) * .012 }, env(s, -.3, .4, len - .1, len + .25)); } },
    smash: { rank: 5, times: [-.85, -.65, -.45, -.25, -.06, .05, .4, .7, .95], pose(p, s, len, mix) { mix(p, { y: -1 * env(s, -1, -.75, -.72, -.55), lean: -.1, r: 2.9, l: 2.9, re: .3, le: .3, jaw: .9, up: .3 }, env(s, -1, -.8, -.1, .02)); mix(p, { y: -1.1, lean: .85, r: .75, l: .75, re: 0, le: 0, jaw: .8, ro: .5, lo: .5 }, env(s, -.04, .02, .5, 1.1)); } },
    die: { rank: 9, times: [.1, .3, .5, .7, .9, 1.1, 1.35], pose(p, s, len, mix) { const k = ease(s / 1.3); mix(p, { y: -1.7, lean: 1.38, r: 2.3, l: 1.9, re: .3, le: .5, ro: .6, lo: .7, jaw: .5, up: .5, step: .1, bow: .1, breath: 0, sway: 0, twist: 0 }, k * k); } },
  },
  // Straight from above he would be a white blob: head up, horns out to the sides, bluer fur.
  above: { pose(p) { p.up = Math.min(1.25, (p.up || 0) * .4 + .5 + (p.lean || 0)); p.jaw = Math.max(.12, (p.jaw || 0) * .8); },
    model(y, T) { y.root.traverse((q) => { if (q.children.some((c) => c.geometry && c.geometry.type === 'TubeGeometry') && q.children.length > 12) q.scale.setScalar(1.22); }); y.root.traverse((q) => { if (!q.isMesh) return; const h = q.material.color.getHexString(); if (h === 'e3ecf3' || h === 'eef4f8') q.material.color.set('#9cc3ea'); if (h === 'c39a63' && q.geometry.type === 'TubeGeometry') { q.geometry.computeBoundingBox(); const s = q.geometry.boundingBox.max.z > .7 ? 1 : -1; q.rotation.x = s * .75; q.rotation.z = -.25; q.scale.set(1.15, 1.1, 1.15); q.position.y = .15; } }); } },
  build(TH, K) { const { T, V, fur, ball, mesh, spike } = K;
  const white = '#e3ecf3', skin = new T.MeshStandardMaterial({ color: '#2f7fc0', roughness: .62 }), dark = new T.MeshStandardMaterial({ color: '#1f5b94', roughness: .7 }),
    horn = new T.MeshStandardMaterial({ color: '#c39a63', roughness: .55 }), tusk = new T.MeshStandardMaterial({ color: '#d9b77f', roughness: .45 }), claw = new T.MeshStandardMaterial({ color: '#2b2f3a', roughness: .5 }),
    gum = new T.MeshStandardMaterial({ color: '#8d4f8f', roughness: .6 }), maw = new T.MeshStandardMaterial({ color: '#2a0d24', roughness: 1 }), eye = new T.MeshBasicMaterial({ color: '#ffd84a' });
  const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 3;
  body.add(fur(ball(1.55, 1.35, 1.6), .5, white));
  const chest = new T.Group(); body.add(chest); chest.position.set(.1, .8, 0);
  const trunk = fur(ball(1.75, 2, 2.05, 30), .6, white); trunk.position.set(.35, 1.2, 0); chest.add(trunk);
  const hump = fur(ball(1.65, 1.45, 2.2, 30), .85, '#f1f6fa', 13, 7); hump.position.set(-.1, 2.35, 0); chest.add(hump);
  const belly = mesh(ball(1.2, 1.3, 1.25), skin, 1.02, .85, 0); chest.add(belly);

  // head: low and in front, as wide as it is long
  const head = new T.Group(); chest.add(head); head.position.set(1.75, 2.45, 0);
  head.add(mesh(ball(1, .95, 1.02), skin));
  const mane = fur(ball(1, 1.3, 1.45), .95, '#f4f8fb', 13, 7); mane.position.set(-.55, -.05, 0); head.add(mane);
  const crest = fur(ball(.55, .3, .75, 18), .5, '#ffffff', 9); crest.position.set(.35, .78, 0); head.add(crest);
  head.add(mesh(ball(.45, .3, .52), skin, .9, .1, 0));
  for (const s of [1, -1]) {
    const brow = mesh(ball(.28, .13, .36, 14), dark, .86, .46, s * .42); brow.rotation.x = s * .35; head.add(brow);
    head.add(mesh(ball(.13, .1, .15, 12), eye, .93, .3, s * .4)); head.add(mesh(ball(.09, .06, .07, 8), claw, 1.32, .16, s * .13));
    const ear = mesh(new T.ConeGeometry(.3, 1.5, 7), skin, -.1, .45, s * 1.45); ear.rotation.set(s * 1.25, 0, 0); ear.scale.x = .4; head.add(ear);
    head.add(mesh(spike([V(.1, .75, s * .4), V(.05, 1.6, s * .85), V(.3, 2.55, s * 1.25), V(1.05, 3.25, s * 1.2)], .36), horn));
  }
  const jaw = new T.Group(); head.add(jaw); jaw.position.set(.25, -.25, 0);
  jaw.add(mesh(ball(.98, .42, .98), skin, .35, -.28, 0)); jaw.add(mesh(ball(.8, .16, .8), gum, .42, .04, 0)); jaw.add(mesh(ball(.62, .12, .62), maw, .45, .1, 0));
  for (const s of [1, -1]) { jaw.add(mesh(spike([V(.95, .02, s * .62), V(1.2, .5, s * .82), V(1.12, 1.15, s * .78)], .2), tusk)); jaw.add(mesh(spike([V(1.2, .05, s * .22), V(1.32, .3, s * .24), V(1.28, .55, s * .22)], .1), tusk)); }
  const beard = fur(ball(.55, .5, .5, 16), .75, '#ffffff', 10, 7); beard.position.set(.35, -.65, 0); jaw.add(beard);

  const arm = (s) => {
    const a = new T.Group(); chest.add(a); a.position.set(.35, 2.1, s * 2.05);
    const up = fur(ball(.82, 1.3, .82), .55, '#a9cbea'); up.position.y = -.85; a.add(up);
    const el = new T.Group(); a.add(el); el.position.y = -1.9;
    const lo = fur(ball(.95, 1.25, .95), .65, '#b9d6ef'); lo.position.y = -.75; el.add(lo);
    const hand = new T.Group(); el.add(hand); hand.position.y = -2.05; hand.add(mesh(ball(.72, .62, .78), skin));
    for (let i = 0; i < 4; i++) { const f = mesh(ball(.2, .5, .2, 10), i < 3 ? skin : dark, i < 3 ? .42 : .1, -.45, i < 3 ? (i - 1) * .44 : -s * .75); f.rotation.z = .35; hand.add(f); const c = mesh(new T.ConeGeometry(.13, .5, 7), claw, f.position.x + .22, -.98, f.position.z); c.rotation.z = Math.PI + .35; hand.add(c); }
    return { a, el, hand };
  };
  const leg = (s) => {
    const l = new T.Group(); body.add(l); l.position.set(-.1, -.5, s * .95);
    const th = fur(ball(.85, 1.15, .82), .5, '#a9cbea'); th.position.y = -.75; l.add(th);
    const ft = mesh(ball(.95, .4, .66), skin, .35, -2.12, 0); l.add(ft); for (let i = -1; i < 2; i++) { const c = mesh(new T.ConeGeometry(.13, .45, 7), claw, 1.3, -2.2, i * .38); c.rotation.z = -1.6; l.add(c); }
    return l;
  };
  for (const g of [body.children[0], trunk]) for (const m of g.children) m.material.color.set('#a9cbea');
  const AR = arm(1), AL = arm(-1), LR = leg(1), LL = leg(-1);
  return { root, hand: AR.hand, eye,
    pose(p) {
      body.position.y = 3 + (p.y || 0); body.rotation.z = -(p.lean || 0); body.rotation.x = p.sway || 0;
      chest.rotation.y = p.twist || 0; chest.rotation.z = -(p.bow || 0); chest.scale.setScalar(1 + (p.breath || 0));
      head.rotation.set(0, p.look || 0, p.up || 0); jaw.rotation.z = -(p.jaw || 0);
      AR.a.rotation.set(-(p.ro || 0), 0, p.r || 0); AR.el.rotation.z = p.re || 0;
      AL.a.rotation.set(p.lo || 0, 0, p.l || 0); AL.el.rotation.z = p.le || 0;
      LR.rotation.z = (p.step || 0) + (p.lean || 0) * .8; LL.rotation.z = -(p.step || 0) + (p.lean || 0) * .8;
    } };
  },
};
})(globalThis.REPLAY);
