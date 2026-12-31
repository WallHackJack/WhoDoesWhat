// Well of Sorrow: a long-snouted beast of living water that never leaves its well, and the Corrupted Tears it weeps.
(function (R) {
'use strict';
const { cl, ease, env, lerp } = R, PI = Math.PI;
R.models.well = {
  reach: 8.4, tall: 15, scale3d: 1.6, idle: 4, still: true, px: 250, grow: 1.28, show2d: 1.47,
  rest(t, b) { const w = Math.sin(t * PI / 2), v = Math.cos(t * PI / 2); return { spin: t, y: w * .1, lean: .1 + v * .03, twist: w * .07, sway: v * .04, up: -.05 + w * .05, look: v * .1, jaw: .22 + w * .07, r: .55 + w * .1, l: .55 - w * .1, re: .55, le: .55, ro: .45, lo: .45, swell: v * .02, melt: 0, glow: 0 }; },
  acts: {
    swipeL: { times: [-.4, -.22, -.1, 0, .12, .3], pose(p, s, len, mix) { mix(p, { l: 1.9, lo: 1.2, le: .9, twist: .5, up: .1 }, env(s, -.5, -.2, -.14, .02)); mix(p, { l: 1.35, lo: -.25, le: .1, twist: -.55, lean: .35, jaw: .6 }, env(s, -.12, .03, .12, .55)); } },
    swipeR: { times: [-.4, -.22, -.1, 0, .12, .3], pose(p, s, len, mix) { mix(p, { r: 1.9, ro: 1.2, re: .9, twist: -.5, up: .1 }, env(s, -.5, -.2, -.14, .02)); mix(p, { r: 1.35, ro: -.25, re: .1, twist: .55, lean: .35, jaw: .6 }, env(s, -.12, .03, .12, .55)); } },
    // Hydraulic Press: both fists up over the head and down
    press: { rank: 4, times: [-.6, -.4, -.2, -.06, .04, .25, .5], pose(p, s, len, mix) { mix(p, { r: 2.9, l: 2.9, re: .5, le: .5, ro: .1, lo: .1, lean: -.22, up: .35, jaw: .7, y: .5 }, env(s, -.85, -.4, -.14, 0)); mix(p, { r: 1.25, l: 1.25, re: 0, le: 0, ro: .05, lo: .05, lean: .62, up: .1, jaw: .85, y: -.4 }, env(s, -.1, .03, .3, .85)); } },
    // Merciless Flood: it swells while it draws the water in, and bursts at the end
    flood: { rank: 3, times: [-1.9, -1.4, -.9, -.4, -.1, .06, .3, .6], pose(p, s, len, mix) { mix(p, { r: 1, l: 1, re: 1.5, le: 1.5, ro: .1, lo: .1, lean: .3, up: -.4, jaw: .1, swell: .16, y: -.5, glow: .8 }, env(s, -2, -.9, -.2, 0)); mix(p, { r: 1.5, l: 1.5, ro: 1.45, lo: 1.45, re: .1, le: .1, lean: -.3, up: .65, jaw: 1, swell: .1, y: .7, glow: 1 }, env(s, -.15, .05, .5, 1.1)); } },
    // Power Overwhelming: arms wide, the core burning
    power: { rank: 2, loop: 2, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { r: 1.9 + Math.sin(s * PI) * .12, l: 1.9 - Math.sin(s * PI) * .12, ro: 1, lo: 1, re: .8, le: .8, lean: -.12, up: .4, jaw: .5 + Math.sin(s * PI * 2) * .1, y: .3, glow: 1 }, env(s, 0, .6, len - .1, len + .4)); } },
    // Summon Tears: head back, then three globs out of the maw
    weep: { rank: 5, times: [-.5, -.25, -.05, .1, .35, .7], pose(p, s, len, mix) { mix(p, { lean: -.3, up: .75, jaw: .2, swell: .1, r: .3, l: .3, ro: .9, lo: .9 }, env(s, -.8, -.25, -.12, .02)); mix(p, { lean: .5, up: -.05, jaw: 1.1, r: .1, l: .1, ro: 1.1, lo: 1.1 }, env(s, -.08, .06, .5, 1)); } },
    die: { rank: 9, times: [.1, .3, .5, .75, 1, 1.3, 1.7], pose(p, s, len, mix) { mix(p, { up: .9, jaw: 1.1, r: 2.6, l: 2.6, ro: .8, lo: .8, lean: -.35 }, ease(s / .4)); const k = ease((s - .3) / 1.4); mix(p, { melt: 1, lean: .1, up: -.3, r: .2, l: .2, ro: .3, lo: .3 }, k); } },
  },
  above: { pose(p) { p.up = (p.up || 0) + .3; }, model(o, T) { o.trunk.traverse((q) => { if (!q.isMesh) return; if (q.material.opacity < 1) q.visible = false; else if (q.material.color.getHexString() === '2f9fe2') { q.material = q.material.clone(); q.material.color.set('#1466c4'); q.material.emissiveIntensity = .12; } }); o.head.traverse((q) => { if (q.isMesh && q.material.color.getHexString() === '62e8f2') { q.material = q.material.clone(); q.material.color.set('#8dfbff'); q.material.emissiveIntensity = .5; } }); o.head.scale.setScalar(1.18); } },
  build(T, K) { const { V, ball, mesh, spike, tube, rough, group, put, flat, ring } = K;
    const water = (c, e, o = 1, k = .25) => new T.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k, roughness: .16, transparent: o < 1, opacity: o });
    const pale = water('#62e8f2', '#1fa6c8', 1, .32), mid = water('#2f9fe2', '#0d4fae'), deep = water('#1c56bd', '#0a2b8c'), shell = water('#4cc4f4', '#1273c4', .5, .3), dark = new T.MeshStandardMaterial({ color: '#111f66', roughness: .5 }), eye = flat('#eaffff'), core = new T.MeshStandardMaterial({ color: '#8dff9a', emissive: '#39ff7a', emissiveIntensity: 1.6 }), foam = new T.MeshStandardMaterial({ color: '#d5faff', emissive: '#58c8e8', emissiveIntensity: .35, roughness: .6 });
    // a rolling ring of water: a lathe whose rim rises and falls
    const wave = (r, w, n) => { const g = new T.TorusGeometry(r, w, 10, 60); g.rotateX(PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), h = Math.sin(a * 6 + n) * .16 + Math.sin(a * 3 + n * 2) * .1, k = 1 + Math.sin(a * 6 + n + 1.2) * .045; q.setXYZ(i, x * k, q.getY(i) * 1.25 + h, z * k); } g.computeVertexNormals(); return g; };
    const root = new T.Group(), body = group(root), swirls = [];
    // the whirl it stands in: rings of water with foam on their crests
    for (let i = 0; i < 4; i++) { const g = group(root, 0, .15 + i * .38, 0), r = 2.3 - i * .36; g.add(mesh(wave(r, .5 - i * .06, i), i % 2 ? mid : deep)); for (let j = 0; j < 3; j++) { const a0 = j * 2.09 + i, pts = [0, .35, .7, 1.05, 1.4].map((a, n) => V(Math.cos(a0 + a) * (r + .1 + n * .06), .28 - n * .03, Math.sin(a0 + a) * (r + .1 + n * .06))); g.add(mesh(tube(pts, [.02, .15, .2, .12, .01], 7), foam)); } swirls.push([g, .9 + i * .35]); }
    const lathe = (pts, n = 30) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);
    put(body, rough(lathe([[2.9, 0], [2.1, .5], [1.45, 1.4], [1.2, 2.5]]), .1, 2), deep);
    const chest = group(body, 0, 2.3, 0);
    put(chest, rough(lathe([[1.15, -.2], [1.35, .7], [1.85, 1.7], [2.05, 2.5], [1.7, 3.2], [.8, 3.65], [.01, 3.7]]), .1, 1.8), mid).scale.z = 1.18;
    const sh = put(chest, rough(lathe([[1.4, -.2], [1.6, .7], [2.12, 1.7], [2.34, 2.5], [1.95, 3.35], [.9, 3.9], [.01, 3.95]]), .13, 2.4), shell); sh.scale.z = 1.18; sh.castShadow = false;
    const heart = put(chest, ball(.62, .75, .7, 16), core, 1.25, 1.75, 0);
    // streams that wind up the trunk
    const wind = group(body); for (let j = 0; j < 4; j++) { const pts = []; for (let i = 0; i <= 9; i++) { const u = i / 9, a = j * PI / 2 + u * 4.2, r = lerp(2.75, 1.55, Math.min(1, u * 2)) + (u > .5 ? (u - .5) * .4 : 0); pts.push(V(Math.cos(a) * r, .2 + u * 3.3, Math.sin(a) * r)); } wind.add(mesh(tube(pts, [.05, .3, .24, .2, .05], 8), j % 2 ? pale : mid)); }
    // the neck, bowed forward, with a crest of breaking waves down it
    chest.add(mesh(tube([[-.2, 2.7, 0], [.5, 3.7, 0], [1.3, 4.25, 0], [2.1, 4.25, 0]], [1.5, 1.25, 1, .85], 16), mid));
    for (let i = 0; i < 5; i++) for (const s of i ? [1, -1] : [0]) { const x = .9 - i * .55, y = 5 - i * .42; chest.add(mesh(spike([V(x, y - .7, s * (.3 + i * .16)), V(x - .35, y + .25, s * (.5 + i * .22)), V(x - 1, y + .7, s * (.7 + i * .28))], .34), i % 2 ? pale : mid)); }
    // the head: a long heavy snout, hollow cheeks and strings of water between the jaws
    const head = group(chest, 2.1, 4.35, 0);
    head.add(mesh(tube([[-.75, .3, 0], [0, .42, 0], [.9, .1, 0], [1.75, -.42, 0], [2.5, -.98, 0]], [.75, .98, .74, .62, .5], 16), pale));
    head.add(mesh(ball(.62, .52, .72), pale, 2.45, -.92, 0)); put(head, ball(.95, .4, .8), mid, .3, .75, 0, 0, 0, -.3);
    for (const s of [1, -1]) {
      put(head, ball(.42, .3, .2, 14), dark, .62, .3, s * .72, 0, s * -.25, -.45); head.add(mesh(ball(.2, .13, .13, 10), eye, .7, .32, s * .86)); head.add(mesh(ball(.12, .1, .1, 8), dark, 2.93, -.75, s * .27));
      head.add(mesh(tube([[-.3, .95, s * .55], [.6, .72, s * .74], [1.4, .1, s * .6], [2.2, -.5, s * .5]], [.1, .24, .2, .06], 8), mid)); // the ridge over the eye, down to the nostril
      head.add(mesh(tube([[.2, -.1, s * .9], [.9, -.45, s * .78], [1.6, -.85, s * .6]], [.3, .26, .1], 8), mid));
      for (const [x, y, z, l] of [[.35, .95, .3, 2.1], [-.1, .95, .62, 1.9], [-.5, .7, .85, 1.5]]) head.add(mesh(spike([V(x, y - .25, s * z), V(x - .25, y + l * .45, s * (z + .2)), V(x - .15, y + l * .8, s * (z + .5)), V(x + .2, y + l, s * (z + .62))], .3), pale)); // its crown
    }
    const jaw = group(head, .1, -.35, 0); jaw.add(mesh(tube([[-.2, -.1, 0], [.7, -.5, 0], [1.5, -.85, 0], [2.2, -1.05, 0]], [.62, .5, .42, .3], 12), mid)); jaw.add(mesh(ball(.95, .14, .4, 14), dark, .95, -.32, 0)); jaw.children[1].rotation.z = -.42;
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) jaw.add(mesh(tube([[.35 + i * .5, -.4 - i * .2, s * (.45 - i * .06)], [.4 + i * .5, .05 - i * .2, s * (.56 - i * .06)], [.5 + i * .5, .5 - i * .3, s * (.5 - i * .06)]], [.12, .05, .09], 6), pale));
    const drips = []; for (let i = 0; i < 4; i++) { const d = mesh(ball(.1, .2, .1, 8), pale); head.add(d); drips.push(d); }
    // arms: water that thickens into fists
    const arm = (s) => { const a = group(chest, .2, 2.65, s * 2.05); a.add(mesh(ball(1, .95, .95), mid, 0, .05, 0)); a.add(mesh(tube([[0, .1, 0], [.1, -1, s * .18], [0, -2, 0]], [.85, .62, .55], 12), mid)); a.add(mesh(spike([V(-.1, .5, s * .3), V(-.4, 1.3, s * .75), V(-.2, 1.9, s * 1.1)], .4), pale));
      const el = group(a, 0, -2, 0); el.add(mesh(tube([[0, .1, 0], [0, -.9, 0], [0, -1.8, 0]], [.55, .82, .7], 12), pale)); const tw = group(el); for (let j = 0; j < 2; j++) tw.add(mesh(tube([0, 1, 2, 3, 4, 5].map((i) => { const q = i * 1.1 + j * PI; return V(Math.cos(q) * (.75 + i * .03), -.1 - i * .34, Math.sin(q) * (.75 + i * .03)); }), [.03, .16, .18, .03], 6), foam));
      const hand = group(el, 0, -2.15, 0); hand.add(mesh(rough(ball(.88, .78, .88, 18), .12, 3), pale)); for (let i = 0; i < 4; i++) hand.add(mesh(spike([V(.35, -.3, (i - 1.5) * .42), V(.8, -.85, (i - 1.5) * .5), V(.65, -1.45, (i - 1.5) * .46)], .25), pale)); hand.add(mesh(spike([V(.1, -.1, -s * .6), V(.5, -.6, -s * 1), V(.7, -1, -s * .9)], .24), pale)); return { a, el, tw }; };
    const AR = arm(1), AL = arm(-1);
    return { root, trunk: body, head, pose(p, t) { const m = p.melt || 0, sw = 1 + (p.swell || 0), q = p.spin || 0, flat2 = (1 + m * .35) * (1 - .72 * Math.min(1, Math.max(0, (m - .6) / .4)));
      body.position.y = (p.y || 0) * (1 - m); body.scale.set(sw * flat2, Math.max(.03, 1 - m * .97), sw * flat2); body.rotation.z = -(p.lean || 0) * .35; body.rotation.x = p.sway || 0; chest.rotation.set(0, p.twist || 0, -(p.lean || 0) * .8);
      head.rotation.set(0, p.look || 0, (p.up || 0)); jaw.rotation.z = -(p.jaw || 0) * .75; wind.rotation.y = -q * PI / 4 * 2; swirls.forEach(([g, v], i) => { g.rotation.y = -q * PI / 2 * (i % 2 ? 1 : 2) / 1; g.scale.set(1 + m * .5, 1 - m * .8, 1 + m * .5); g.position.y = (.15 + i * .38 + Math.sin(q * PI + i) * .06) * (1 - m * .8); });
      AR.a.rotation.set(-(p.ro || 0), 0, p.r || 0); AL.a.rotation.set(p.lo || 0, 0, p.l || 0); AR.el.rotation.z = p.re || 0; AL.el.rotation.z = p.le || 0; AR.tw.rotation.y = -q * PI; AL.tw.rotation.y = q * PI;
      heart.scale.setScalar(1 + (p.glow || 0) * .5 + Math.sin(q * PI) * .06); core.emissiveIntensity = 1.3 + (p.glow || 0) * 2.4; drips.forEach((d, i) => { const u = ((q * .5 + i * .27) % 1 + 1) % 1; d.position.set(1.2 + i * .42, -1 - i * .15 - u * u * 3, (i % 2 ? .3 : -.3)); d.scale.setScalar(1 - u * .6); }); } };
  },
};
// Corrupted Tear: a green drop with a ragged hem and ringed blisters, as in its portrait.
R.models.tear = {
  reach: 2.3, tall: 4, scale3d: 1.15, stride: 6, idle: 2, px: 132,
  rest(t, b) { const w = cl(b.v / 4), ph = b.d * PI / 3; return { sq: Math.sin(t * PI) * .05 + Math.sin(ph * 2) * .13 * w, tip: Math.sin(t * PI) * .12 - .3 * w, side: Math.sin(ph) * .14 * w, hop: Math.abs(Math.sin(ph)) * .25 * w, spin: t, arm: .2 }; },
  acts: { bite: { times: [-.3, -.12, 0, .1, .28], pose(p, s, len, mix) { mix(p, { sq: -.22, tip: -.3, arm: 1.6 }, env(s, -.45, -.15, -.1, .02)); mix(p, { sq: .2, tip: .6, lunge: .8, arm: -.3 }, env(s, -.1, .03, .1, .45)); } },
    die: { rank: 9, times: [.1, .3, .55, .9], pose(p, s, len, mix) { mix(p, { sq: -.93, wide: .7, tip: 0, arm: 0 }, ease(s / .8)); } } },
  build(T, K) { const { V, ball, mesh, spike, group, put, flat, ring, rough } = K, slime = new T.MeshStandardMaterial({ color: '#35d06a', emissive: '#0b7a3a', emissiveIntensity: .5, roughness: .15 }), pale = new T.MeshStandardMaterial({ color: '#b6ff9c', emissive: '#4fd860', emissiveIntensity: .5, roughness: .25 }), dark = new T.MeshStandardMaterial({ color: '#0c4a34', roughness: .4 }), eye = flat('#f6ff9a');
    const root = new T.Group(), g = group(root);
    const hem = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * PI * 2; hem.push(a); }
    const skirt = new T.LatheGeometry([[1.85, .02], [1.6, .3], [1.25, .7], [1.2, .9]].map((p) => new T.Vector2(...p)), 42), sp = skirt.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), a = Math.atan2(sp.getZ(i), sp.getX(i)), k = 1 + Math.sin(a * 7) * .13 * cl(1 - y); sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k); } skirt.computeVertexNormals(); const hm = pale.clone(); hm.side = T.DoubleSide; hm.color.set('#58ea70'); g.add(mesh(skirt, hm));
    const top = group(g, 0, .55, 0); top.add(mesh(new T.LatheGeometry([[1.3, -.2], [1.42, .4], [1.3, 1], [.9, 1.6], [.42, 2.15], [.14, 2.65], [.01, 2.9]].map((p) => new T.Vector2(...p)), 28), slime)); top.add(mesh(spike([V(0, 2.3, 0), V(-.1, 2.9, 0), V(-.5, 3.2, 0)], .2), slime));
    const blister = (x, y, z, r) => { const b = group(top, x, y, z); b.lookAt(x * 9, y + (y - .4) * 4, z * 9); b.add(mesh(ring(r, r * .28, 18), pale)); b.add(mesh(ball(r * .8, r * .8, r * .3, 12), dark)); }; blister(-.55, 1.25, .85, .3); blister(-.95, .8, .75, .2); blister(-.5, 1.35, -.8, .24); blister(-1.1, 1.1, -.25, .28); blister(.35, 1.75, .45, .15);
    for (const s of [1, -1]) { put(top, ball(.16, .24, .28, 12), dark, 1.16, .85, s * .5, s * -.4); put(top, ball(.13, .15, .2, 10), eye, 1.28, .85, s * .48, s * -.4); } put(top, ball(.2, .2, .42, 12), dark, 1.32, .28, 0);
    const arms = [1, -1].map((s) => { const a = group(top, .4, .55, s * 1.2); a.add(mesh(spike([V(0, 0, 0), V(.5, -.15, s * .5), V(1.15, .1, s * .45)], .36), slime)); return a; });
    const bub = []; for (let i = 0; i < 3; i++) bub.push(put(g, ball(.13, .13, .13, 8), pale));
    return { root, pose(p) { const s = p.sq || 0; g.position.set(p.lunge || 0, p.hop || 0, 0); g.scale.set((1 - s * .5) * (1 + (p.wide || 0)), Math.max(.05, 1 + s), (1 - s * .5) * (1 + (p.wide || 0))); top.rotation.z = -(p.tip || 0) * .6; top.rotation.x = p.side || 0; arms.forEach((a, i) => { a.rotation.z = p.arm || 0; }); bub.forEach((b, i) => { const u = (((p.spin || 0) * .5 + i / 3) % 1 + 1) % 1, a = i * 2.3; b.position.set(Math.cos(a) * 1.3, .5 + u * 2.6, Math.sin(a) * 1.3); b.scale.setScalar(Math.sin(u * PI) * 1.2 + .01); }); } }; },
};
})(globalThis.REPLAY);
