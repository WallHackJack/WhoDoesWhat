// Building blocks for the enemies' 3D models. Everything faces +x and stands on y = 0; one unit is a yard.
(function (R) {
'use strict';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
// Fur: the same shape drawn a dozen times, each a little further out, with strands cut away as they thin.
function fur(geo, len, tint, layers = 11, density = 9) { if (R.fewFur) layers = Math.min(layers, R.fewFur);
  const g = new T.Group();
  for (let i = 0; i <= layers; i++) {
    const h = i / layers, m = new T.MeshStandardMaterial({ color: tint, roughness: 1 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uH = { value: h }; s.uniforms.uLen = { value: len }; s.uniforms.uDen = { value: density };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uH,uLen;varying vec3 vP;')
        .replace('#include <begin_vertex>', 'vec3 transformed=position+normal*uLen*uH+vec3(-.25,-.8,0.)*uLen*uH*uH;vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uH,uDen;varying vec3 vP;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float strand=n3(vP*uDen)*.75+n3(vP*uDen*2.3)*.35,clump=n3(vP*1.6);
if(uH>0.&&strand<uH*(.82+.3*(1.-clump)))discard;
diffuseColor.rgb*=mix(.34,1.12,uH)*(.82+.3*clump);`);
    };
    m.customProgramCacheKey = () => 'fur';
    const mesh = new T.Mesh(geo, m); mesh.castShadow = i === 0; mesh.receiveShadow = true; g.add(mesh);
  }
  return g;
}
const ball = (x, y, z, d = 24) => { const g = new T.SphereGeometry(1, d, Math.round(d * .7)); g.scale(x, y, z); return g; };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
// A horn or tusk: a tube along a curve, thinning to a point.
function spike(points, r) {
  const c = new T.CatmullRomCurve3(points), n = 18, g = new T.TubeGeometry(c, n, r, 9, false), p = g.attributes.position, v = V();
  for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), k = Math.pow(1 - i / n, .65) * (1 + .07 * (i % 2)); for (let j = 0; j <= 9; j++) { const a = i * 10 + j; v.fromBufferAttribute(p, a).sub(q).multiplyScalar(k + .02).add(q); p.setXYZ(a, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}


const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .7 }, o)), glowing = (color, k = 1.5) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 }), flat = (color) => new T.MeshBasicMaterial({ color });
const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
const put = (parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = mesh(geo, m, x, y, z); q.rotation.set(rx, ry, rz); parent.add(q); return q; };
// A flat shape with a little thickness (wings, leaves, blades, cloaks): points as [x, y] pairs.
const plate = (points, thick = .08, curve = false) => { const s = new T.Shape(); if (curve) { s.moveTo(...points[0]); s.splineThru(points.slice(1).map((p) => new T.Vector2(...p))); } else points.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * .4, bevelThickness: thick * .4, bevelSegments: 1 }); };
// A tube along points with a radius at each: tails, necks, tentacles, limbs, branches.
const tube = (points, radii, sides = 10) => { const c = new T.CatmullRomCurve3(points.map((p) => p.isVector3 ? p : V(...p))), n = Math.max(12, points.length * 6), g = new T.TubeGeometry(c, n, 1, sides, false), p = g.attributes.position, v = V(); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), u = i / n * (radii.length - 1), a = Math.min(radii.length - 2, u | 0), k = radii[a] + (radii[a + 1] - radii[a]) * (u - a); for (let j = 0; j <= sides; j++) { const id = i * (sides + 1) + j; v.fromBufferAttribute(p, id).sub(q).multiplyScalar(k).add(q); p.setXYZ(id, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
// Knock a round shape about so it reads as rock, bark or crystal.
const rough = (geo, k = .15, f = 3) => { const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = 1 + k * (Math.sin(v.x * f + v.y * f * 1.7) * Math.cos(v.z * f * 1.3 + v.x) + .5 * Math.sin(v.y * f * 2.9 + v.z * f * 2.1)); p.setXYZ(i, v.x * s, v.y * s, v.z * s); } geo.computeVertexNormals(); return geo; };
R.K = { T, V, fur, ball, mesh, spike, mat, glowing, flat, group, put, plate, tube, rough, cyl: (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), cone: (r, h, n = 10) => new T.ConeGeometry(r, h, n), box: (x, y, z) => new T.BoxGeometry(x, y, z), ico: (r, d = 1) => new T.IcosahedronGeometry(r, d), ring: (r, w, n = 28) => new T.TorusGeometry(r, w, 8, n) };
})(globalThis.REPLAY);
