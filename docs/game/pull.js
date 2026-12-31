// The pull a game is played on: from a raid kept in this browser (../kept.js), or a made-up one.
// Nothing about a raid is in this file: it comes out of the visitor's own browser and stays there.
(function (G) {
'use strict';
const ENC = 3490, answer = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
let base = null;
// Only opens what the site has made. A browser without it gets no empty one from here.
const open = async () => {
  if (base) return base;
  const q = indexedDB.open('wdw', 1); let made = false;
  q.onupgradeneeded = () => { made = true; q.transaction.abort(); };
  try { base = await answer(q); } catch (e) { if (!made) throw e; return null; }
  base.onversionchange = () => { base.close(); base = null; };
  return base;
};
const get = async (store, work) => { const db = await open(); return db && work(db.transaction(store).objectStore(store)); };

// The kept Sonya kills, newest first: [{ raid, key, at }]
G.kills = async () => {
  const raids = await get('raids', (s) => answer(s.getAll())) || [], packs = new Set(await get('packs', (s) => answer(s.getAllKeys())) || []), o = [];
  for (const r of raids) if (packs.has('replays:' + r.id)) for (const [enc, at, kill] of r.pulls || []) if (+enc === ENC && kill) o.push({ raid: r.id, key: `${enc}:${at}`, at });
  return o.sort((a, b) => b.at - a.at);
};
G.keptPull = async (k) => {
  const pack = await get('packs', (s) => answer(s.get('replays:' + k.raid))), bytes = pack instanceof Blob ? pack : new Blob([pack.bytes || pack]);
  const all = JSON.parse(await new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(), (key, v) => (v && v.$map ? new Map(v.$map) : v && v.$set ? new Set(v.$set) : v));
  const { c, room } = WDW.REPLAYS[ENC]; if (!all[k.key]) throw new Error('not kept');
  return WDW.wholeReplay(all[k.key], { id: 'sonya', name: 'Sonya Darkhallow', kill: true, c, room, where: '' });
};

// A pull nobody ever did, for a browser without one: ten raiders named after what they are, the boss's own timings.
G.practice = () => {
  const { c, room } = WDW.REPLAYS[ENC], LEN = 305, C = { x: c[0] - 10, y: c[1] - 12 }, put = (x, z) => [C.x + x, C.y - z], S = ['Melee', 'Garrote'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
  const kicks = [15.5, 31.3, 81, 102, 146.5, 167, 209.6, 230, 251, 272, 292.5], blinks = [20.3, 86.3, 151.4, 214.9, 246, 276.8], nights = [[41, 44, 66], [105.7, 108.7, 130.7], [169.6, 172.6, 194.6]], blasts = [48.7, 54.7, 60.7, 112.9, 119, 125, 177.3, 184.5, 190.6], ravens = [[77.7, 0], [102.9, 1], [142.3, 0], [142.3, 1], [167.8, 0], [206.8, 1], [234.2, 0], [266.2, 1], [291.6, 0], [291.6, 1]];
  const who = [['Druid', 'Guardian', 'tank', 0, 'bear'], ['Warrior', 'Protection', 'tank', 0, 'plate'], ['Rogue', 'Subtlety', 'melee', 830, 'leather'], ['Paladin', 'Retribution', 'melee', 780, 'plate'], ['Shaman', 'Enhancement', 'melee', 800, 'mail'], ['Mage', 'Arcane', 'ranged', 860, 'robe'], ['Warlock', 'Affliction', 'ranged', 840, 'robe'], ['Hunter', 'Marksmanship', 'ranged', 820, 'mail'], ['Priest', 'Discipline', 'healer', 60, 'robe'], ['Priest', 'Holy', 'healer', 40, 'robe']], R = REPLAY, spot = (t) => { const k = nights.findIndex((q) => t < q[0]) < 0 ? 3 : nights.findIndex((q) => t < q[0]); return [[4, 0], [-8, -14], [10, 12], [-4, 4]][k]; };
  const away = (n) => { const a = R.hash(n) * 6.283, r = 8 + R.hash(n + .4) * 26; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const bossAt = (t) => { const b = blasts.findIndex((e) => t >= e - .3 && t < e + 3); if (b >= 0) return away(b + 5); const f = blinks.findIndex((e) => t >= e && t < e + 1.6); if (f >= 0) return away(f + 40); return spot(t); };
  const rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
  const raid = who.map(([cls, spec, role, dps, body], i) => { const n = i, home = (t) => { const [x, z] = spot(t), run = R.cl((4 - t) / 5), a = role === 'tank' ? 2.4 + i * .5 : role === 'melee' ? -.75 + (i - 3) * .5 : (n * 1.13) % 6.283, r = role === 'tank' ? 4 : role === 'melee' ? 4.2 : 19 + (n % 3) * 4, dark = nights.some((q) => t > q[1] && t < q[2]), px = x + Math.cos(a) * (dark && r < 6 ? 11 : r), pz = z + Math.sin(a) * (dark && r < 6 ? 11 : r); return [R.lerp(px, 24 + (n % 4) * 3, run), R.lerp(pz, (n - 4.5) * 2.4, run)]; };
    const same = who.filter((w) => w[0] === cls).length > 1; return { name: same ? `${spec} ${cls}` : `${cls}`, cls, spec, role, max: role === 'tank' ? 16000 : cls === 'Rogue' ? 7178 : 6400, at: rows(home, (t) => { const [x, z] = home(t), [X, Z] = spot(t); return Math.atan2(-(Z - z), X - x); }), color: WDW.CLASSES[cls].color, body }; });
  const units = [{ name: 'Sonya Darkhallow', max: 799954, from: 0, to: LEN, died: true, at: rows(bossAt) }, { name: 'Avatar of Vengeance', max: 228624, from: 200.25, to: 254.5, died: false, at: rows((t) => [spot(t)[0] + 9, spot(t)[1] + 5]) }];
  for (const [x, y] of [[1068.6, -492], [1068.7, -402.5]]) units.push({ name: 'Guardian Effigy', max: 1, from: 0, to: LEN, died: false, at: [[-1, x, y, 0, 1], [LEN, x, y, 0, 1]] });
  const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], out = (t) => nights.some((q) => t > q[1] && t < q[2]);
  who.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .8; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) { if (out(t)) continue; const av = t > 201 && t < 254; hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), av ? 1 : 0]); } });
  const casts = [], cast = (s, e, n, u = 0, on = null) => { casts.push([s, 'start', n, u, on], [e, 'done', n, u, on]); }, hurt = [];
  for (const t of kicks) { cast(t - .5, t, 'Forceful Kick'); cast(t + .8, t + 1.2, 'Shadow Strike', 0, 0); }
  blinks.forEach((t) => { casts.push([t, 'done', 'Blink', 0, null]); cast(t + .5, t + 1, 'Fan of Knives'); }); for (const [s, t] of nights) cast(s, t, 'Enveloping Shadows'); for (const t of blasts) cast(t - 3, t, 'Shadow Barrage');
  for (const [t, k] of ravens) casts.push([t, 'start', 'Mark of the Raven', 2 + k, null], [t + 3, 'done', 'Mark of the Raven', 2 + k, null]);
  casts.push([254.5, 'done', 'Assimilate', 1, null]); casts.sort((a, b) => a[0] - b[0]);
  for (let t = 2.2; t < LEN; t += 1.8) if (!out(t)) hurt.push([t, 0, 2400, 0, 0, 0]);
  // who got it wrong: two in every other barrage, one in each beam and fan
  blasts.forEach((t, i) => { for (let j = 0; j < i % 3; j++) hurt.push([t, 2 + (i * 3 + j * 4) % 8, 3535, spell('Shadow Barrage'), 0, 0]); }); blinks.forEach((t, i) => hurt.push([t + 1, 2 + (i * 5 + 1) % 8, 2100, spell('Fan of Knives'), 0, 0]));
  const chase = ravens.map(([t, k], i) => [t, 2 + k, 2 + (i * 3 + 1) % 8]);
  return { id: 'sonya', name: 'Sonya Darkhallow', where: '', kill: true, len: LEN, c, room, units, raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase, press: [], power: [],
    auras: [...nights.map((q) => [0, 'Deepening Shadows', q[1], q[2], 0, 0, []]), [-1, 'Assimilate', 254.5, 266, 0, -2, []]] };
};

// Makes the engine's pull and the game's plan out of one: { D, plan }. `me` = whose place the player takes.
G.prepare = (P, me) => {
  const LEN = P.len, MORE = 100, D = { ...P, kill: false }, end = LEN - 1.5, at = (rows, t) => { let i = 0; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; return rows[i]; };
  const stun = P.auras.find((a) => a[1] === 'Assimilate' && a[0] === -1), from = Math.max(stun ? stun[3] + 1 : 0, LEN - 63, LEN * .5), span = end - from + 4, laps = []; for (let s = span; from + s < LEN + MORE; s += span) laps.push(s);
  // A slow kill needs more of the fight than the log has: its last minute comes again.
  const again = (l, t0 = 0) => { const head = l.filter((r) => r[0] <= end), part = head.filter((r) => r[0] >= from + t0); return head.concat(...laps.map((s) => part.map((r) => { const q = r.slice(); q[0] = r[0] + s; return q; }))); };
  D.len = LEN + MORE; const S = P.spells, name = (h) => S[h[3]], WRONG = /^(Shadow Barrage|Fan of Knives|Mark of the Raven)$/;
  D.raid = P.raid.map((r) => ({ ...r, at: again(r.at.length ? r.at : [[0, ...P.c, 0, 1]]), ...(r.dead && { dead: r.dead.map((d) => [d[0], d[1] >= LEN - 1 ? 1e9 : d[1], ...d.slice(2)]) }) }));
  const lost = D.raid[me]; D.raid[me] = { ...lost, name: 'You', cls: 'Rogue', spec: 'Subtlety', role: 'melee', max: 7178, color: '#fff468', body: 'leather', race: 'Night Elf', dead: undefined };
  D.units = P.units.map((u, i) => i === 0 || u.name === 'Guardian Effigy' ? { ...u, to: LEN + MORE, died: false, at: again(u.at) } : u.name === 'Spirit of Vengeance' ? { ...u, name: 'left out', hide: true } : u);
  // The Avatar calls a Spirit 7.6 seconds after it rises, then one every 4.9, until she takes them all back (three nights of logs). Where they stood isn't in a log, so the game puts them near a raider.
  const avatar = P.units.find((u) => u.name === 'Avatar of Vengeance'), back = P.casts.filter((c) => c[2] === 'Assimilate' && c[1] === 'done').map((c) => c[0])[0] || (avatar ? avatar.to : 0);
  if (avatar) for (let t = avatar.from + 7.6; t < back - 1; t += 4.9) D.units.push({ name: 'Spirit of Vengeance', max: 1, from: t, to: back, died: false, at: [[t, ...P.c, 0, 1]] });
  const hits = again(P.hits), all = again(P.casts), wrong = again(P.hurt), done = (n) => all.filter((c) => c[2] === n && c[1] === 'done').map((c) => c[0]), start = (n, t) => { const c = all.findLast((q) => q[2] === n && q[1] === 'start' && q[0] < t && q[0] > t - 6); return c ? c[0] : t - .5; };
  const place = (t) => { const r = at(D.units[0].at, t); return { x: r[1] - P.c[0], z: P.c[1] - r[2] }; }, victims = (n, a, b) => [...new Set(wrong.filter((h) => name(h) === n && h[0] >= a && h[0] <= b && h[1] !== me).map((h) => h[1]))];
  // Whom she blinked to: the raider she came out beside.
  const whose = (t) => { const b = at(D.units[0].at, t), l = D.raid.map((r, i) => { const q = at(r.at, t - .8); return { i, d: Math.hypot(q[1] - b[1], q[2] - b[2]) }; }).filter((q) => D.raid[q.i].role !== 'tank').sort((x, y) => x.d - y.d)[0]; return l && l.d < 6 ? l.i : -1; };
  const plan = { len: LEN, me, hits: hits.filter((h) => h[1] !== me && h[2] > 0).sort((a, b) => a[0] - b[0]), pool: P.units.map((u, i) => P.hits.reduce((s, h) => s + (h[7] === i ? h[2] : 0), 0)), lost: lost.name,
    blasts: done('Shadow Barrage').map((t) => ({ s: start('Shadow Barrage', t), t, ...place(t - .1), bad: victims('Shadow Barrage', t - .4, t + .6) })),
    fans: done('Fan of Knives').map((t) => ({ s: Math.min(t - .3, done('Blink').findLast((b) => b <= t && b > t - 2) || t - .8), t, ...place(t), who: whose(t), bad: victims('Fan of Knives', t - .4, t + .4) })),
    kicks: done('Forceful Kick').map((t) => ({ t })), rays: all.filter((c) => c[2] === 'Mark of the Raven' && c[1] === 'start').map((c) => { const lap = laps.findLast((s) => c[0] >= from + s) || 0, q = (P.chase || []).find((k) => k[1] === c[3] && Math.abs(k[0] - c[0] + lap) < 1); return { t: c[0], u: c[3], who: q ? q[2] : -1, bad: victims('Mark of the Raven', c[0] + 2.8, c[0] + 13.5), burns: wrong.filter((h) => name(h) === 'Mark of the Raven' && h[0] > c[0] + 2.8 && h[0] < c[0] + 13.5 && h[1] !== me).length }; }),
    nights: done('Enveloping Shadows').map((t) => { const a = P.auras.filter((q) => q[1] === 'Deepening Shadows' && Math.abs(q[2] - t) < 2); return { s: start('Enveloping Shadows', t), t, e: a.length ? Math.max(...a.map((q) => q[3])) : t + 22 }; }) };
  // Places and people of these are the game's to choose, so the replay engine isn't told of them.
  const OURS = /^(Shadow Barrage|Fan of Knives|Blink|Shadow Sphere)$/; D.casts = all.filter((c) => !OURS.test(c[2])).sort((a, b) => a[0] - b[0]);
  D.hurt = wrong.filter((h) => name(h) === 'Melee').sort((a, b) => a[0] - b[0]); D.hits = plan.hits.slice(); D.heals = []; D.press = P.press.filter((p) => p[0] < 0); D.auras = P.auras.filter((a) => /^(Deepening Shadows|Assimilate)$/.test(a[1]) && (a[0] < 0 || a[0] !== me)); plan.power = P.power || []; D.power = D.raid.map(() => ({ k: 0, max: 0, at: [] })); D.summons = P.summons;
  if (!D.auras.some((a) => a[1] === 'Deepening Shadows')) for (const q of plan.nights) D.auras.push([me, 'Deepening Shadows', q.t, q.e, 0, 0, []]);
  return { D, plan };
};
})(globalThis.GAME = globalThis.GAME || {});
