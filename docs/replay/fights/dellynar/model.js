// Del'lynar Songwood: a night elf archmage. Violet hair and beard, brows like antennae, burning gold eyes, a high dark collar, a moon staff.
// His Arcane Images are the same man made of light.
(function (R) {
'use strict';
const { ease, cl, env, hash } = R, PI = Math.PI;
const elf = (image) => ({
  reach: 4.6, tall: image ? 8.4 : 9.4, scale3d: image ? 1.45 : 1.62, stride: 7, idle: 3.307, px: image ? 140 : 232, grow: 1.12, show2d: 1.25,
  rest(t, b) {
    const w = cl(b.v / 4), ph = b.d * .9, br = Math.sin(t * 1.9);
    return { y: br * .04 + Math.abs(Math.sin(ph)) * .12 * w, lean: .03 + .16 * w, twist: Math.sin(ph) * .1 * w, look: Math.sin(t * .95) * .1, up: .04, r: .75 + br * .03, re: .75, ro: .22, l: .35 - Math.sin(ph) * .5 * w + br * .04, le: .55, lo: .3, step: Math.sin(ph) * .7 * w, staff: 0, orb: .25, cape: .12 + .5 * w + br * .04, spin: t * 1.9, down: 0 };
  },
  acts: {
    // staff blows on the tank
    hitR: { times: [-.3, -.15, -.05, .04, .2], pose(p, s, len, mix) { mix(p, { r: 2.4, re: .9, ro: .5, twist: -.55, lean: -.08 }, env(s, -.4, -.14, -.1, .01)); mix(p, { r: 1.25, re: .1, ro: -.2, twist: .5, lean: .28, staff: -.7 }, env(s, -.09, .02, .1, .42)); } },
    hitL: { times: [-.3, -.15, -.05, .04, .2], pose(p, s, len, mix) { mix(p, { l: 2.1, le: 1.2, lo: .5, twist: .5 }, env(s, -.4, -.14, -.1, .01)); mix(p, { l: 1.6, le: 0, lo: -.1, twist: -.45, lean: .22 }, env(s, -.09, .02, .1, .42)); } },
    // the orb grows over both raised hands, then he sends it off
    orb: { rank: 3, loop: 1.6, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { r: 2.75, re: .25, ro: .3, l: 2.75, le: .25, lo: .3, up: .42, lean: -.1, twist: Math.sin(s * 3.927) * .07, orb: 1, cape: .4 + Math.sin(s * 3.927) * .1 }, env(s, -.1, .45, len - .12, len + .05)); } },
    send: { rank: 4, times: [-.1, .04, .15, .35], pose(p, s, len, mix) { mix(p, { r: 1.5, re: 0, ro: .05, l: 1.6, le: 0, lo: .05, lean: .36, twist: 0, orb: 1.3, cape: .7, staff: -.6 }, env(s, -.12, .03, .18, .55)); } },
    burst: { rank: 4, times: [-.4, -.15, .03, .25, .5], pose(p, s, len, mix) { mix(p, { r: 1.2, re: 1.9, ro: -.2, l: 1.2, le: 1.9, lo: -.2, lean: .2, y: -.3 }, env(s, -.6, -.2, -.12, 0)); mix(p, { r: 1.5, re: .1, ro: 1.35, l: 1.5, le: .1, lo: 1.35, lean: -.15, up: .4, y: .5, orb: 1.4, cape: .9 }, env(s, -.1, .03, .3, .75)); } },
    // the images' Arcane Cascade: arms spread, turning slowly in the light
    channel: { rank: 1, loop: 3.307, times: [0, 1, 2, 3, 4, 5], pose(p, s, len, mix) { mix(p, { r: 1.7, re: .3, ro: 1 + Math.sin(s * 1.9) * .15, l: 1.7, le: .3, lo: 1 + Math.sin(s * 1.9) * .15, up: .45, lean: -.08, y: .5 + Math.sin(s * 3.8) * .15, orb: 1.2, cape: .5 + Math.sin(s * 3.8) * .15, spin: s * 3.8, twist: Math.sin(s * 1.9) * .15 }, env(s, -.2, .5, len - .3, len)); } },
    // Inexorable Advance: gathered while they wait in line, then a rush of twenty yards
    ready: { rank: 3, loop: 1.2, times: [0, 1, 2], pose(p, s, len, mix) { mix(p, { r: 1.9, re: 1, ro: .1, l: 1.3, le: .9, lo: .1, lean: .12, staff: -.9, orb: 1 + Math.sin(s * 5.236) * .2, y: .35, cape: .5 + Math.sin(s * 5.236) * .1 }, env(s, -.2, .4, len - .2, len + .2)); } },
    rush: { rank: 5, times: [-.25, -.1, .05, .25, .5], pose(p, s, len, mix) { mix(p, { r: 1.75, re: 0, ro: 0, l: -.5, le: .2, lo: .5, lean: .75, up: .6, staff: -1.3, orb: 1.6, y: .4, cape: 1.35 }, env(s, -.35, -.12, .1, .7)); } },
    // Time Stop and the portal, and what is left of him while he opens it
    stop: { rank: 6, times: [-.3, 0, .3, .8], pose(p, s, len, mix) { mix(p, { l: 2.1, le: 0, lo: 0, r: 1.1, re: .7, lean: -.05, up: .15, orb: 1.5, cape: .7, y: .3 }, env(s, -.35, 0, .9, 1.5)); } },
    portal: { rank: 6, loop: 2, times: [0, 1, 2, 3], pose(p, s, len, mix) { mix(p, { r: 1.75, re: .1, ro: .25 + Math.sin(s * PI) * .2, l: 1.75, le: .1, lo: .25 - Math.sin(s * PI) * .2, lean: .22, down: .55, orb: 1.3, cape: .3, up: .1 }, env(s, -.2, .6, len - .1, len + .4)); } },
  },
  above: { pose(p) { p.up = Math.min(.95, (p.up || 0) + .5 + p.lean * .7); }, model(o) { o.eyes.forEach((e) => e.scale.setScalar(1.5)); if (o.shoulders) o.shoulders.forEach((q) => q.scale.setScalar(1.1)); o.hue.forEach(([m, c]) => m.color.set(c)); } },
  build(TH, K) {
    const { T, V, ball, put, spike, mat, glowing, group, tube, cone, cyl, plate, ico, ring } = K, light = (c, e, k = .9) => new T.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k, roughness: .3, transparent: true, opacity: .82 });
    const M = image ? { robe: light('#6b52e8', '#3a1fb8'), under: light('#4a7bff', '#1f3fc0'), hair: light('#c08bff', '#7a35ff', 1.1), skin: light('#bcd0ff', '#5a78ff'), dark: light('#4638b0', '#2a189a'), gold: light('#a8f0ff', '#4fc0ff', 1.4), wood: light('#93b8ff', '#4a6cff'), white: light('#e8f4ff', '#8fb8ff', 1.2), eye: glowing('#ffffff', 2.5), gem: glowing('#7fd8ff', 2.4) }
      : { robe: mat('#6b48bd', { roughness: .8, side: 2 }), under: mat('#c23a58', { roughness: .8 }), hair: mat('#a04df5', { roughness: .55 }), skin: mat('#e2bfd2', { roughness: .6 }), dark: mat('#575078', { roughness: .45, metalness: .25, side: 2 }), gold: mat('#e2b04a', { metalness: .45, roughness: .3 }), wood: mat('#d9d3ea', { roughness: .35, metalness: .3 }), white: mat('#d6cfe6', { roughness: .5 }), eye: glowing('#ffd23c', 3), gem: glowing('#c77bff', 2.6) };
    const root = new T.Group(), body = group(root), hue = [];
    // the robe, open in front over crimson, with gold hems
    const skirt = put(body, new T.CylinderGeometry(.62, 1.35, 2.7, 20, 4), M.robe, 0, 1.4, 0); put(body, ring(1.35, .09, 32), M.gold, 0, .1, 0, PI / 2, 0, 0); const front = put(body, plate([[-.32, 1.3], [.32, 1.3], [.58, -1.32], [-.58, -1.32]], .06), M.under, 1, 1.4, 0, 0, PI / 2, 0); front.rotateX(-.27);
    for (const s of [1, -1]) { const e = put(body, tube([[.68, 2.65, s * .34], [1.1, 1.3, s * .5], [1.4, .1, s * .64]], [.06, .08, .1], 6), M.gold); e.castShadow = false; } for (let i = 0; i < 3; i++) put(body, ico(.1, 0), M.gem, 1.02 + i * .16, 2 - i * .62, 0);
    const feet = [1, -1].map((s) => { const g = group(body, .3, .22, s * .42); put(g, ball(.5, .2, .24, 12), M.dark, .4, -.05, 0); return g; });
    const chest = group(body, 0, 2.7, 0); put(chest, ball(.72, .95, .82, 20), M.robe, 0, .62, 0); put(chest, ball(.6, .75, .42, 16), M.under, .22, .66, 0); put(chest, ring(.68, .12, 24), M.gold, 0, 0, 0, PI / 2, 0, 0); put(chest, ico(.2, 0), M.gem, .72, .02, 0); put(chest, tube([[.72, 1, .4], [.86, .72, 0], [.72, 1, -.4]], [.05, .08, .05], 6), M.gold); put(chest, ico(.16, 0), M.gem, .92, .68, 0);
    // shoulders in two tiers of dark plate, and the high collar behind the head
    const shoulders = [1, -1].map((s) => { const g = group(chest, 0, 1.2, s * .95); g.rotation.x = s * .32; put(g, ball(.55, .3, .62, 16), M.dark); put(g, ball(.42, .26, .48, 16), M.robe, 0, .2, -s * .08); put(g, ring(.56, .06, 24), M.gold, 0, -.02, 0, PI / 2, 0, 0).scale.y = 1.1; for (const x of [-.25, .1, .42]) put(g, spike([V(x, .1, s * .35), V(x - .05, .35, s * .8), V(x - .12, .85, s * 1.02)], .13), M.white); return g; });
    for (const s of [1, -1]) { const q = put(chest, plate([[0, 0], [.75, .1], [1.05, 1.5], [.55, 1.15], [.15, 1.3]], .07), M.dark, -.42, 1.05, s * .12); q.rotation.y = s > 0 ? -PI / 2 - .4 : PI / 2 + PI + .4 - PI * 0; q.scale.x = s > 0 ? 1 : 1; if (s < 0) q.rotation.y = PI / 2 + .4; q.rotateX(-.12); const e = put(chest, tube([[-.48, 1.1, s * .2], [-.72, 2.2, s * .85], [-.6, 2.5, s * 1.12]], [.05, .06, .03], 5), M.gold); e.castShadow = false; }
    // head: long face, violet mane to the waist, beard, ears and brows
    const head = group(chest, .08, 1.72, 0); put(head, cyl(.24, .3, .4, 10), M.skin, 0, -.22, 0); put(head, ball(.42, .52, .4, 18), M.skin, .04, .25, 0); put(head, ball(.24, .2, .24, 12), M.skin, .22, -.08, 0); put(head, cone(.1, .34, 6), M.skin, .48, .22, 0, 0, 0, -.35);
    put(head, ball(.5, .46, .5, 18), M.hair, -.12, .45, 0); const locks = []; for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * .36, x = Math.cos(a), z = Math.sin(a), q = put(head, tube([[x * .3, .62, z * .34], [x * .62 - .05, .1, z * .62], [x * .72 - .14, -.9, z * .74], [x * .5 - .3, -1.9 - (i % 3) * .3, z * .6]], [.14, .25, .2, .03], 7), M.hair); locks.push(q); }
    for (const z of [-.14, .02, .16]) put(head, tube([[.3, -.18, z], [.42, -.55, z * 1.1], [.36, -1.05 - (z === .02 ? .3 : 0), z * .7]], [.13, .13, .02], 7), M.hair); for (const s of [1, -1]) put(head, tube([[.42, .03, s * .06], [.44, -.12, s * .24], [.34, -.5, s * .32]], [.05, .07, .02], 6), M.hair);
    const eyes = [1, -1].map((s) => put(head, ball(.1, .075, .12, 10), M.eye, .39, .3, s * .17));
    for (const s of [1, -1]) { put(head, tube([[-.02, .22, s * .36], [-.12, .5, s * .85], [-.4, .95, s * 1.42]], [.13, .1, .02], 7), M.skin); put(head, tube([[.42, .42, s * .12], [.46, .6, s * .42], [.3, 1.08, s * .95]], [.055, .06, .015], 6), M.hair); put(head, ring(.09, .025, 12), M.gold, -.1, .3, s * .62); }
    // cloak
    const cape = group(chest, -.55, 1.15, 0), cloth = put(cape, plate([[-.75, 0], [.75, 0], [1.25, -2.2], [1.45, -3.5], [.75, -3.3], [0, -3.65], [-.75, -3.3], [-1.45, -3.5], [-1.25, -2.2]], .07), M.dark, 0, 0, 0, 0, PI / 2, 0); put(cape, plate([[-.45, -.4], [.45, -.4], [.8, -3], [0, -3.3], [-.8, -3]], .05), M.under, -.08, 0, 0, 0, PI / 2, 0).castShadow = false;
    const arm = (s) => { const a = group(chest, 0, 1.12, s * .88); put(a, cyl(.23, .27, .95, 10), M.robe, 0, -.45, 0); const e = group(a, 0, -.92, 0); put(e, cyl(.22, .52, 1, 14), M.robe, 0, -.42, 0); put(e, ring(.52, .06, 20), M.gold, 0, -.92, 0, PI / 2, 0, 0); put(e, cyl(.13, .13, .4, 8), M.skin, 0, -.95, 0); const h = group(e, 0, -1.2, 0); put(h, ball(.17, .2, .19, 10), M.skin); for (let i = -1; i < 2; i++) put(h, ball(.05, .15, .05, 6), M.skin, .06, -.2, i * .1); return { a, e, h }; }, AR = arm(1), AL = arm(-1);
    // the staff: a crescent moon round a star
    const staff = group(AR.h); put(staff, cyl(.07, .09, 5.2, 8), M.wood, 0, .8, 0); for (const y of [-.4, .5, 2.7]) put(staff, ring(.1, .06, 12), M.gold, 0, y, 0, PI / 2, 0, 0); put(staff, spike([V(0, 3.2, 0), V(0, 3.4, .75), V(0, 4.3, .95), V(0, 5, .4)], .16), M.gold); put(staff, spike([V(0, 3.2, 0), V(0, 3.4, -.7), V(0, 4, -.75), V(0, 4.45, -.45)], .15), M.gold); const star = put(staff, ico(.34, 0), M.gem, 0, 4.05, .05), palm = put(AL.h, ico(.26, 0), M.gem, .15, -.4, 0);
    // three runes that circle him
    const runes = group(body, 0, 3.2, 0); for (let i = 0; i < 3; i++) { const q = group(runes); q.rotation.y = i * 2.094; put(q, ico(.2, 0), M.gem, 2.1, 0, 0).scale.set(.5, 1.5, 1); }
    root.traverse((q) => { if (image && q.isMesh) q.castShadow = false; });
    return { root, eyes, shoulders, hue, pose(p) {
      body.position.y = Math.max(0, p.y || 0) - (p.down || 0); body.rotation.z = -(p.lean || 0) * .45; chest.rotation.set(0, p.twist || 0, -(p.lean || 0) * .6); head.rotation.set(0, p.look || 0, p.up || 0); skirt.scale.y = 1 - (p.down || 0) * .15;
      AR.a.rotation.set(-(p.ro || 0), 0, p.r || 0); AR.e.rotation.z = p.re || 0; AL.a.rotation.set(p.lo || 0, 0, p.l || 0); AL.e.rotation.z = p.le || 0; staff.rotation.z = -(p.r || 0) - (p.re || 0) + (p.lean || 0) + (p.staff || 0);
      cape.rotation.z = -(p.cape || 0); runes.rotation.y = p.spin || 0; feet[0].position.x = .3 + (p.step || 0) * .6; feet[1].position.x = .3 - (p.step || 0) * .6; star.scale.setScalar(.8 + (p.orb || 0) * .6); star.rotation.y = (p.spin || 0) * 2; palm.scale.setScalar(Math.max(.05, p.orb || 0));
    } };
  },
});
R.models.archmage = elf(false); R.models.image = elf(true);
// the images need fewer pictures
for (const k of ['hitR', 'hitL', 'orb', 'send', 'burst', 'stop', 'portal']) delete R.models.image.acts[k];
// they thin out into nothing
R.models.image.still = true;
})(globalThis.REPLAY);
