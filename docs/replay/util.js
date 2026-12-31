// Small helpers everything shares.
(function (R) {
'use strict';
let seed = 11; const rnd = R.rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; R.reseed = (n) => { seed = n || 11; };
const cl = R.cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = R.ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = R.lerp = (a, b, k) => a + (b - a) * k;
// env: 0 before a, up to 1 at b, stays until c, back to 0 at d
R.env = (t, a, b, c, d) => ease((t - a) / (b - a || 1e-6)) * (1 - ease((t - c) / (d - c || 1e-6)));
R.hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
R.turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
R.noise = function (n, cells) { // tiling value noise, n by n
  const g = new Float32Array(cells * cells).map(rnd), o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) { const v = y / n * cells, j = v | 0, fy = (v - j) ** 2 * (3 - 2 * (v - j)); for (let x = 0; x < n; x++) { const u = x / n * cells, i = u | 0, fx = (u - i) ** 2 * (3 - 2 * (u - i)), a = g[j * cells + i], b = g[j * cells + (i + 1) % cells], c = g[(j + 1) % cells * cells + i], d = g[(j + 1) % cells * cells + (i + 1) % cells]; o[y * n + x] = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; } }
  return o;
};
R.load = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('could not load ' + src)); document.body.append(e); });
R.models = {}; R.fights = {}; R.file = (p) => (R.files || {})[p] || p; // the uploaded page carries each fight's pictures in the fight's own file
})(globalThis.REPLAY = globalThis.REPLAY || {});
