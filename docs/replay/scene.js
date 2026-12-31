// The room in 3D: a floor, walls or trees along its outline, crystals and light, all in the fight's own colors (F.room).
// Also the flat marks on the floor (warnings, rings, snowdrifts) and the sprites every effect is made of.
(function (R) {
'use strict';
const T = THREE, { rnd, cl, ease, lerp } = R;
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

const noise = R.noise;
function floorMaps(Q) {
  const FL = Q.floor.map(rgb), PO = Q.pool ? Q.pool.map(rgb) : FL, CR = rgb(Q.crack), wet = Q.pool ? 1 : 0, dim = Q.dim3d;
  const n = 1024, a = noise(n, 5), b = noise(n, 13), c = noise(n, 41), d = noise(n, 160), e = noise(n, 9), mk = () => { const k = document.createElement('canvas'); k.width = k.height = n; return k; };
  const col = mk(), bump = mk(), rough = mk(), im = [col, bump, rough].map((k) => k.getContext('2d').createImageData(n, n));
  for (let i = 0; i < n * n; i++) {
    const h = a[i] * .5 + b[i] * .28 + c[i] * .15 + d[i] * .07, ice = wet * cl((Q.poolLevel + .055 - a[i] * .6 - b[i] * .4) * 9), vein = Math.abs(e[i] * .55 + b[i] * .3 + c[i] * .15 - .5), crack = ice * cl(1 - vein * 55), rock = cl((h - .6) * 4) * .5 * (1 - ice), g = .88 + d[i] * .06 + c[i] * .1;
    let r = lerp(FL[1][0], PO[1][0], ice) * g * dim, q = lerp(FL[1][1], PO[1][1], ice) * g * dim, s = lerp(FL[1][2], PO[1][2], ice) * g * dim;
    r = lerp(r, FL[3][0] * .6 * dim, rock); q = lerp(q, FL[3][1] * .6 * dim, rock); s = lerp(s, FL[3][2] * .6 * dim, rock); r += crack * CR[0] * .4; q += crack * CR[1] * .4; s += crack * CR[2] * .4;
    const at = i * 4, bu = (ice > .5 ? 90 + crack * -50 : 100 + h * 130 + c[i] * 25) | 0, ro = lerp(235, 60, ice) | 0;
    im[0].data.set([r, q, s, 255], at); im[1].data.set([bu, bu, bu, 255], at); im[2].data.set([ro, ro, ro, 255], at);
  }
  return [col, bump, rough].map((k, i) => { k.getContext('2d').putImageData(im[i], 0, 0); const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 8; if (!i) t.colorSpace = T.SRGBColorSpace; return t; });
}

// Quiet floors: every painted floor loses its hard edges and most of the contrast between neighbouring stones, but keeps its broad shapes and colors.
// Lit pictures (lava, glowing signs) stay as they are. Q.calm: 0 = as painted, 1 = only broad color left.
function calm(scene, k) {
  scene.updateMatrixWorld(true); const box = new T.Box3(), v = new T.Vector3(), shrink = (im, w, h) => { let a = im, aw = im.width, ah = im.height; while (aw > w) { const nw = Math.max(w, aw >> 1), nh = Math.max(h, ah >> 1), q = document.createElement('canvas'); q.width = nw; q.height = nh; const c = q.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(a, 0, 0, nw, nh); a = q; aw = nw; ah = nh; } return a; };
  scene.traverse((m) => {
    const o = m.isMesh && m.material, im = o && o.map && o.map.image; if (!im || !im.getContext || im.width < 1000 || o.map.repeat.x === 2 || o.isMeshBasicMaterial || o.emissiveMap) return;
    const size = box.setFromObject(m).getSize(v), px = im.width * o.map.repeat.x / size.x; if (size.y > 25) return;
    const c = im.getContext('2d'), at = (yd) => { const n = 1 / (px * yd); return shrink(im, Math.max(8, Math.round(im.width * n)), Math.max(8, Math.round(im.height * n))); }, soft = at(.16), wide = at(1.7);
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .85; c.drawImage(soft, 0, 0, im.width, im.height); c.globalAlpha = k; c.drawImage(wide, 0, 0, im.width, im.height);
    o.bumpMap = null; o.map.needsUpdate = true; o.needsUpdate = true;
  });
}

R.arena = function (scene, gl) {
  const Q = R.room(), DOOR = Q.door === null ? 99 : Q.door, TREES = Q.rim === 'trees'; R.reseed(Q.seed);
  const [map, bumpMap, roughnessMap] = floorMaps(Q);
  const g = new T.PlaneGeometry(260, 260, 130, 130); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(-z, x), out = Math.hypot(x, z) - R.edge(a), door = Math.abs(a - DOOR) < .2 ? .12 : 1; p.setY(i, out > 0 ? Math.min(Q.rise, out * .55) * door + Math.sin(x * .7) * Math.cos(z * .6) * .6 * cl(out / 4) : 0); }
  g.computeVertexNormals();
  const floor = new T.Mesh(g, new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .5, roughnessMap, roughness: 1 })); floor.receiveShadow = true; scene.add(floor);

  // rocks: capped with snow, and the ones between the camera and the fight sink out of the way
  const lin = (h) => { const q = new T.Color(h); return [q.r, q.g, q.b]; }, rock1 = lin(Q.rock[0]), rock2 = lin(Q.rock[1]), rg = new T.IcosahedronGeometry(1, 2), rp = rg.attributes.position, colr = new Float32Array(rp.count * 3), v = new T.Vector3(), jit = (q) => { const s = Math.sin(Math.round(q.x * 90) * 12.9898 + Math.round(q.y * 90) * 78.233 + Math.round(q.z * 90) * 37.719) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < rp.count; i++) { v.fromBufferAttribute(rp, i); v.multiplyScalar(.72 + jit(v) * .42); rp.setXYZ(i, v.x, v.y, v.z); }
  rg.computeVertexNormals(); for (let i = 0; i < rp.count; i++) { const s = cl((rg.attributes.normal.getY(i) - .35) * 3.5), k = .75 + rnd() * .4; colr.set([0, 1, 2].map((j) => lerp(rock1[j] * k, rock2[j], s)), i * 3); }
  rg.setAttribute('color', new T.BufferAttribute(colr, 3));
  const rocks = []; for (let row = 0; row < 4; row++) for (let i = 0; i < 92; i++) { const a = (i + rnd() * .7 + row * .4) / 92 * 6.2832, d = R.edge(a) + 3.5 + row * 5 + rnd() * 3, off = Math.abs(((a - DOOR + Math.PI) % 6.2832) - Math.PI); if (off < .15 || Q.rim === 'none') continue; if (TREES && row === 0 && rnd() > .5) continue; const s = (2.4 + rnd() * 2.6 + row) * (TREES ? 1.15 : 1); rocks.push({ a, x: Math.cos(a) * d, z: -Math.sin(a) * d, sx: s * (.8 + rnd() * .5), sy: s * (.8 + rnd() * .8 + row * .35), sz: s * (.8 + rnd() * .5), r: rnd() * 6, k: 1, row }); }
  const walls = new T.InstancedMesh(rg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, flatShading: true }), rocks.length); walls.castShadow = walls.receiveShadow = true; walls.frustumCulled = false; scene.add(walls);

  // Trees: five ragged skirts of needles, dark below and light at the tips, in the fight's own leaf colors
  if (TREES) { const L = Q.leaves.map(lin), at = [], tone = [], tri = (...v) => v.forEach(([x, y, z, k]) => { at.push(x, y, z); const c = k < 1 ? [L[0], L[1], k] : [L[1], L[2], k - 1]; tone.push(...[0, 1, 2].map((j) => lerp(c[0][j], c[1][j], c[2]) * 1.9)); });
    for (let s = 0; s < 5; s++) { const n = 9, y = -1 + s * .5, r = .98 - s * .17, h = .95 - s * .05; for (let i = 0; i < n; i++) { const a = (i + s * .37) / n * 6.2832, w = 3.1416 / n, far = r * (.86 + rnd() * .28), p = (q, d, y) => [Math.cos(q) * d, y, Math.sin(q) * d], top = [0, y + h, 0, .5 + s * .3], tip = [...p(a, far, y - .1), 1 + s * .22], l = [...p(a - w, r * .6, y + .12), .15 + s * .1], m = [...p(a + w, r * .6, y + .12), .15 + s * .1]; tri(top, tip, l); tri(top, m, tip); tri(l, tip, m); } }
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(at, 3)); tg.setAttribute('color', new T.Float32BufferAttribute(tone, 3)); tg.computeVertexNormals(); walls.geometry = tg; walls.material.side = T.DoubleSide; }
  // trunks under the trees
  let trunks = null; if (TREES) { const tg = new T.CylinderGeometry(.22, .34, 1, 7); tg.translate(0, .5, 0); trunks = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: Q.trunk, roughness: 1 }), rocks.length); trunks.castShadow = true; trunks.frustumCulled = false; scene.add(trunks); }
  // crystals growing out of the walls
  const cg = new T.CylinderGeometry(0, .5, 1, 6); cg.translate(0, .5, 0); const cryst = [], cm = new T.MeshStandardMaterial({ color: Q.crystal[0], emissive: Q.crystal[1], emissiveIntensity: 1.5, roughness: .15, flatShading: true });
  for (const a of Q.crystals) { const d = R.edge(a) + 1.4; for (let i = 0; i < 9; i++) cryst.push({ a, x: Math.cos(a) * d + (rnd() - .5) * 6, z: -Math.sin(a) * d + (rnd() - .5) * 6, s: .7 + rnd() * 1.1, h: 2.2 + rnd() * 5, rx: (rnd() - .5) * 1, rz: (rnd() - .5) * 1, k: 1 }); const l = new T.PointLight(Q.crystal[1], 260, 34, 1.9); l.position.set(Math.cos(a) * (d - 3), 4, -Math.sin(a) * (d - 3)); scene.add(l); }
  const cr = new T.InstancedMesh(cg, cm, cryst.length); cr.frustumCulled = false; scene.add(cr);
  const warm = new T.PointLight(Q.doorLight, Q.door === null ? 0 : 900, 48, 1.8), dd = R.edge(DOOR); warm.position.set(Math.cos(DOOR) * (dd + 5), 7, -Math.sin(DOOR) * (dd + 5)); scene.add(warm);

  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), s3 = new T.Vector3(), p3 = new T.Vector3();
  const hemi = new T.HemisphereLight(Q.sky[0], Q.sky[1], Q.sky[2]); scene.add(hemi);
  const sun = new T.DirectionalLight(Q.sun[0], Q.sun[1]); sun.position.set(-28, 62, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 66, bottom: -66, near: 5, far: 150 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun);
  const more = Q.dress ? Q.dress(scene, R.K, { edge: R.edge, rnd, gl }) : null; calm(scene, Q.calm === undefined ? .72 : Q.calm);
  return { hemi, sun, cm, more, Q, view(cam, flat) {
    const ca = Math.atan2(-cam.position.z, cam.position.x), cd = Math.hypot(cam.position.x, cam.position.z), low = (o) => { const near = Math.cos(o.a - ca), t = flat ? .32 : cd < 14 ? 1 : lerp(1, .13, ease((near - .1) / .45) * ease((cd - 12) / 12)); return t; };
    rocks.forEach((o, i) => { const k = low(o); const up = TREES ? o.sy * 1.7 * k : 0; if (TREES) m4.compose(p3.set(o.x, o.sy * k * 1.75 + .5, o.z), q4.setFromEuler(e3.set(0, o.r, 0)), s3.set(o.sx * lerp(.45, .95, k), o.sy * k * 1.35, o.sx * lerp(.45, .95, k))); else m4.compose(p3.set(o.x, o.sy * k * .35 - .6, o.z), q4.setFromEuler(e3.set(0, o.r, 0)), s3.set(o.sx, o.sy * k, o.sz)); walls.setMatrixAt(i, m4); if (trunks) { m4.compose(p3.set(o.x, 0, o.z), q4.identity(), s3.set(o.sx * .4, up + .1, o.sx * .4)); trunks.setMatrixAt(i, m4); } }); walls.instanceMatrix.needsUpdate = true; if (trunks) trunks.instanceMatrix.needsUpdate = true;
    cryst.forEach((o, i) => { const k = low(o); m4.compose(p3.set(o.x, .1, o.z), q4.setFromEuler(e3.set(o.rx, 0, o.rz)), s3.set(o.s, o.h * k, o.s)); cr.setMatrixAt(i, m4); }); cr.instanceMatrix.needsUpdate = true;
  } };
};

// Flat marks on the floor. kind: 0 warning that fills up, 1 a thin ring, 2 a snowdrift, 3 a soft pool of light, 4 a shockwave
R.marks = function (scene, n) {
  const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const pool = [];
  for (let i = 0; i < n; i++) {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - i * .1, uniforms: { c: { value: new T.Color() }, a: { value: 1 }, k: { value: 0 }, f: { value: 0 }, t: { value: 0 }, r: { value: 5 }, w: { value: 1 }, e: { value: new T.Color('#dbf5ff') } },
      vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 c;uniform float a,k,f,t,r,w;uniform vec3 e;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
void main(){float d=length(v),ed=fwidth(d)*1.3,o=0.;vec3 q=c;
if(k<.5){float w=.22/r+ed;o=smoothstep(1.,1.-ed,d)*(.16+.3*step(d,f)*(.6+.4*d)+smoothstep(1.-w-ed,1.-w,d)*.95+smoothstep(.03,0.,abs(d-f))*.6);q=mix(c,vec3(1.,.93,.8),smoothstep(1.-w-ed,1.-w,d)*.35);}
else if(k<1.5){float w=f/r+ed;o=smoothstep(1.,1.-ed,d)*smoothstep(1.-w-ed,1.-w,d);}
else if(k<2.5){float an=n(v*4.+3.)*.1+n(v*11.)*.05,x=d+an;float s=n(v*r*.55+vec2(t*.12,0.)),u=n(v*r*1.5-vec2(t*.2,t*.1)),cr=smoothstep(.07,0.,abs(n(v*r*.3+9.)-.5));o=smoothstep(1.,.93,x)*(.5+.28*s*u+.4*cr)+smoothstep(.05,0.,abs(x-.96))*.75;o*=step(d,f);q=mix(c,e,s*u*.9+cr*.8);}
else if(k<3.5){o=pow(max(0.,1.-d),1.7);}
else if(k>4.5){float an=abs(atan(-v.y,v.x)),b=w*.5,ea=fwidth(an)*1.5,wr=.22/r+ed,wa=.22/(r*max(d,.05))+ea;o=smoothstep(1.,1.-ed,d)*smoothstep(b,b-ea,an);o*=.18+.3*step(d,f)+max(smoothstep(1.-wr-ed,1.-wr,d),smoothstep(b-wa-ea,b-wa,an))*.9;}
else{float w=.16;o=smoothstep(f-w,f,d)*smoothstep(f+.015,f,d)*(1.-f*.6);}
if(o*a<.004)discard;gl_FragColor=vec4(q,min(1.,o)*a);
#include <colorspace_fragment>
}` });
    const q = new T.Mesh(g, m); q.visible = false; q.renderOrder = 2; scene.add(q); pool.push(q);
  }
  let at = 0;
  return { start() { at = 0; }, end() { for (let i = at; i < n; i++) pool[i].visible = false; },
    put(x, z, r, kind, color, alpha, fill, time, o = {}) { if (at >= n || alpha <= .003) return; const q = pool[at++], u = q.material.uniforms; q.visible = true; q.position.set(x, .05 + at * .004 + (o.y || 0), z); q.scale.set(r, 1, r); q.rotation.y = o.face || 0; u.w.value = o.wide || 1; if (o.light) u.e.value.set(o.light); else u.e.value.set('#dbf5ff'); u.c.value.set(color); u.a.value = alpha; u.k.value = kind; u.f.value = fill || 0; u.t.value = time || 0; u.r.value = r; q.material.blending = kind === 3 || kind === 4 ? T.AdditiveBlending : T.NormalBlending; } };
};

// Soft sprites. Every effect fills these again each frame from the time alone, so dragging through the fight always shows the same thing.
R.sprites = function (scene, n, add) {
  const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), siz = new Float32Array(n), A = (a, k) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); return b; };
  g.setAttribute('position', A(pos, 3)); g.setAttribute('color', A(col, 4)); g.setAttribute('size', A(siz, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { h: { value: 800 } },
    vertexShader: 'attribute vec4 color;attribute float size;varying vec4 q;uniform float h;void main(){q=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(h*.7,size*h*projectionMatrix[1][1]/max(.1,gl_Position.w)*.5);if(-p.z<1.5)q.a=0.;}',
    fragmentShader: `varying vec4 q;void main(){float d=length(gl_PointCoord-.5)*2.;float o=max(0.,1.-d);o=${add ? 'o*o+pow(o,7.)*1.6' : 'smoothstep(0.,.8,o)'};if(o*q.a<.004)discard;gl_FragColor=vec4(q.rgb,o*q.a);}` });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = add ? 6 : 5; scene.add(pts); let i = 0; const seen = new Map(), k = new T.Color();
  const rgb = (c) => { let v = seen.get(c); if (!v) { k.set(c); k.convertLinearToSRGB(); seen.set(c, v = [k.r, k.g, k.b]); } return v; };
  return { m, start() { i = 0; }, put(x, y, z, s, c, a) { if (i >= n || a <= .01) return; const v = rgb(c); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 4] = v[0]; col[i * 4 + 1] = v[1]; col[i * 4 + 2] = v[2]; col[i * 4 + 3] = a; siz[i++] = s; }, end() { g.setDrawRange(0, i); for (const b of Object.values(g.attributes)) b.needsUpdate = true; } };
};
})(globalThis.REPLAY = globalThis.REPLAY || {});
