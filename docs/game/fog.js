// Sonya's shadow phase as the player sees it: a purple fog comes in from the walls and closes round them. Past a certain distance nothing shows, nobody and none of their effects.
// The fog is worked out for every point of the picture from how far it is from the player, not from the camera, so it hides whoever is in it from every side.
(function (G) {
'use strict';
const T = THREE, R = REPLAY, { cl, ease, lerp, hash } = R, PI = Math.PI;
// Another boss's file can have a fog of its own: mist: { clear, gone, color, puffs, always: true = from the start to the win, not only in plan.nights } (gloomlurker.js).
const M = G.boss.mist || {}, CLEAR = M.clear ?? 14, GONE = M.gone ?? 22, WAIT = 1.4; // yards: all clear up to the first, nothing past the second (no log and no guide has a number: by feel); seconds it takes to come and to go
const COLOR = M.color || '#38145f', PUFFS = M.puffs || ['#4b2080', '#5c2c96', '#33125c', '#6a38a8'];
const at = new Float32Array(4), wave = new Float32Array(4); // player x, z, where it starts, where it is thick; strength, time

// how much of a place is left to see, for names and numbers over people
G.sight = (x, z) => 1 - wave[0] * ease((Math.hypot(x - at[0], z - at[1]) - at[2]) / (at[3] - at[2] || 1));

const NOISE = `uniform vec4 fogAt,fogWave;
float fogH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float fogN(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(fogH(i),fogH(i+vec2(1.,0.)),q.x),mix(fogH(i+vec2(0.,1.)),fogH(i+vec2(1.,1.)),q.x),q.y);}
float veil(vec2 p){return fogWave.x*smoothstep(fogAt.z,fogAt.w,distance(p,fogAt.xy)+(fogN(p*.22+vec2(fogWave.y*.35,-fogWave.y*.2))-.35)*3.);}
`;
// Before anything is drawn: every material that knows the engine's fog (all of the room and everybody in it) gets this one too. Where it is thick, points are left out
// altogether, so that somebody standing in it near the camera is no dark shape in front of the player.
G.fogReady = () => {
  const C = T.ShaderChunk; if (C.fog_fragment.includes('veil')) return;
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying vec2 vOut;', `varying vec2 vOut;\n${NOISE}`);
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix', 'float inFog=veil(vOut);if(inFog>.8+.19*fogH(gl_FragCoord.xy))discard;fogFactor=max(fogFactor,inFog);gl_FragColor.rgb = mix');
  // plain arrays aren't copied for each material, so all of them read these two
  for (const k in T.ShaderLib) { const u = T.ShaderLib[k].uniforms; if (u.fogColor) { u.fogAt = { value: at }; u.fogWave = { value: wave }; } }
};

G.fog = (scene, arena) => {
  // the marks on the floor and the sprites of every effect have shaders of their own
  scene.traverse((o) => { const m = o.material; if (!m || !m.isShaderMaterial) return; m.uniforms.fogAt = { value: at }; m.uniforms.fogWave = { value: wave };
    if (o.isPoints) m.vertexShader = NOISE + m.vertexShader.replace(/}$/, 'q.a*=1.-veil(position.xz);}');
    else { m.vertexShader = m.vertexShader.replace('varying vec2 v;', 'varying vec2 v;varying vec2 vOn;').replace('v=position.xz;', 'v=position.xz;vOn=(modelMatrix*vec4(position,1.)).xz;'); m.fragmentShader = m.fragmentShader.replace('varying vec2 v;', `varying vec2 v;varying vec2 vOn;\n${NOISE}`).replace('if(o*a<.004)', 'o=min(1.,o)*(1.-veil(vOn));if(o*a<.004)'); } });
  const banks = R.motes(scene, 700, false), day = new T.Color(arena.Q.fog), dusk = new T.Color(COLOR); banks.m.depthTest = false;
  return (g, look, cam, tall) => {
    const t = g.t, P = g.P.dead ? look : g.P /* whoever is being watched: onlook.js */; let k = M.always ? (g.over === 'won' ? 1 - cl((g.now - g.ended) / 3) : 1) : 0; if (g.over !== 'won') for (const q of g.plan.nights || []) k = Math.max(k, Math.min(cl((t - q.t + .9) / WAIT), 1 - cl((t - q.e) / WAIT)));
    const near = ease(k); at[0] = P.x; at[1] = P.z; at[2] = lerp(62, CLEAR, near); at[3] = lerp(84, GONE, near); wave[0] = cl(k * 5); wave[1] = g.now;
    scene.fog.color.lerpColors(day, dusk, cl(k * 2)); scene.background.copy(scene.fog.color); banks.m.uniforms.h.value = tall;
    // banks of it drift round the edge, and a little low mist reaches in; thin where they would be between the camera and the player
    banks.start(); if (k > 0) { const S = 5.5, n = 7, cx = Math.floor(P.x / S), cz = Math.floor(P.z / S), bx = cam.position.x - P.x, bz = cam.position.z - P.z, b = Math.hypot(bx, bz) || 1, l = [];
      for (let i = cx - n; i <= cx + n; i++) for (let j = cz - n; j <= cz + n; j++) { const s = i * 71.3 + j * 17.9, a = g.now * (.25 + hash(s) * .3) + hash(s + .4) * 2 * PI, x = (i + hash(s + .1)) * S + Math.cos(a) * 2.4, z = (j + hash(s + .2)) * S + Math.sin(a) * 2.4, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), side = (dx * bx + dz * bz) / (d * b || 1);
        const edge = ease((d - at[2] + 1) / 7) * (1 - cl((d - 34) / 6)), front = 1 - .94 * cl(side * 2 - .1), low = d > 5 && d < at[2] ? .05 : 0; l.push([x, z, d, s, (edge * .3 * front + low) * near]); }
      l.sort((p, q) => Math.hypot(q[0] - cam.position.x, q[1] - cam.position.z) - Math.hypot(p[0] - cam.position.x, p[1] - cam.position.z));
      for (const [x, z, d, s, a] of l) banks.put(x, G.ground(x, z) + (d < at[2] ? .6 : 2 + hash(s + .5) * 4), z, d < at[2] ? 5 : 11 + hash(s + .6) * 6, PUFFS[(hash(s + .7) * 4) | 0], a * (.8 + .2 * Math.sin(g.now * .8 + s)) * cl((Math.hypot(x - cam.position.x, z - cam.position.z) - 9) / 8)); }
    banks.end();
  };
};
})(globalThis.GAME);
