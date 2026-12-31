// The pull a game is played on: from a raid kept in this browser (../kept.js), or a made-up one.
// Nothing about a raid is in this file: it comes out of the visitor's own browser and stays there.
(function (G) {
'use strict';
const answer = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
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

// The kept kills of a boss, newest first: [{ raid, key, at }]
G.kills = async (boss) => {
  const raids = await get('raids', (s) => answer(s.getAll())) || [], packs = new Set(await get('packs', (s) => answer(s.getAllKeys())) || []), o = [];
  for (const r of raids) if (packs.has('replays:' + r.id)) for (const [enc, at, kill] of r.pulls || []) if (+enc === boss.enc && kill) o.push({ raid: r.id, key: `${enc}:${at}`, at });
  return o.sort((a, b) => b.at - a.at);
};
G.keptPull = async (boss, k) => {
  const pack = await get('packs', (s) => answer(s.get('replays:' + k.raid))), bytes = pack instanceof Blob ? pack : new Blob([pack.bytes || pack]);
  const all = JSON.parse(await new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(), (key, v) => (v && v.$map ? new Map(v.$map) : v && v.$set ? new Set(v.$set) : v));
  const { c, room } = WDW.REPLAYS[boss.enc]; if (!all[k.key]) throw new Error('not kept');
  return WDW.wholeReplay(all[k.key], { id: boss.id, name: boss.name, kill: true, c, room, where: '' });
};

// Ten raiders named after what they are, for the pulls nobody ever did (each boss's practice()): [class, spec, role, damage a second, body]
G.CREW = [['Druid', 'Guardian', 'tank', 0, 'bear'], ['Warrior', 'Protection', 'tank', 0, 'plate'], ['Rogue', 'Subtlety', 'melee', 830, 'leather'], ['Paladin', 'Retribution', 'melee', 780, 'plate'], ['Shaman', 'Enhancement', 'melee', 800, 'mail'], ['Mage', 'Arcane', 'ranged', 860, 'robe'], ['Warlock', 'Affliction', 'ranged', 840, 'robe'], ['Hunter', 'Marksmanship', 'ranged', 820, 'mail'], ['Priest', 'Discipline', 'healer', 60, 'robe'], ['Priest', 'Holy', 'healer', 40, 'robe']];
G.crew = (rows) => G.CREW.map(([cls, spec, role, , body], i) => ({ name: G.CREW.filter((w) => w[0] === cls).length > 1 ? `${spec} ${cls}` : `${cls}`, cls, spec, role, max: role === 'tank' ? 16000 : cls === 'Rogue' ? 7178 : 6400, at: rows(i, role), color: WDW.CLASSES[cls].color, body }));

// Makes the engine's pull and the game's plan out of one: { D, plan }. `me` = whose place the player takes. What belongs to the boss is added by its own prepare().
G.prepare = (P, me) => {
  const B = G.boss, S0 = G.spec, LEN = P.len, MORE = 100, D = { ...P, kill: false }, end = LEN - 1.5, at = (rows, t) => { let i = 0; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; return rows[i]; };
  // A slow kill needs more of the fight than the log has: what comes after `from` comes again, `gap` seconds after the end. move(row, lap) puts a place somewhere else that time.
  const { from, gap, move } = B.lap(P, end, at), span = end - from + gap, laps = []; for (let s = span; from + s < LEN + MORE; s += span) laps.push(s);
  const again = (l, place) => { const head = l.filter((r) => r[0] <= end), part = head.filter((r) => r[0] >= from); return head.concat(...laps.map((s, k) => part.map((r) => { const q = place && move ? move(r, k) : r.slice(); q[0] = r[0] + s; return q; }))); };
  D.len = LEN + MORE; const S = P.spells, name = (h) => S[h[3]];
  D.raid = P.raid.map((r) => ({ ...r, at: again(r.at.length ? r.at : [[0, ...P.c, 0, 1]], true), ...(r.dead && { dead: r.dead.map((d) => [d[0], d[1] >= LEN - 1 ? 1e9 : d[1], ...d.slice(2)]) }) }));
  const lost = D.raid[me]; D.raid[me] = { ...lost, name: 'You', cls: S0.cls, spec: S0.spec, role: S0.role, max: S0.hp, color: S0.color, body: S0.body, race: S0.race, dead: undefined };
  const hits = again(P.hits), all = again(P.casts), wrong = again(P.hurt), done = (n) => all.filter((c) => c[2] === n && c[1] === 'done').map((c) => c[0]), start = (n, t) => { const c = all.findLast((q) => q[2] === n && q[1] === 'start' && q[0] < t && q[0] > t - 6); return c ? c[0] : t - .5; };
  const place = (t) => { const r = at(D.units[0].at, t); return { x: r[1] - P.c[0], z: P.c[1] - r[2] }; }, victims = (n, a, b) => [...new Set(wrong.filter((h) => name(h) === n && h[0] >= a && h[0] <= b && h[1] !== me).map((h) => h[1]))];
  const plan = { len: LEN, me, hits: hits.filter((h) => h[1] !== me && h[2] > 0).sort((a, b) => a[0] - b[0]), pool: P.units.map((u, i) => P.hits.reduce((s, h) => s + (h[7] === i ? h[2] : 0), 0)), lost: lost.name, power: P.power || [], hurt: wrong, names: S };
  const ours = B.prepare({ P, D, plan, me, LEN, MORE, from, laps, again, all, wrong, name, done, start, place, victims, at });
  // Places and people of what is in `ours` are the game's to choose, so the replay engine isn't told of them.
  D.casts = all.filter((c) => !ours.test(c[2])).sort((a, b) => a[0] - b[0]); D.hurt = wrong.filter((h) => name(h) === 'Melee').sort((a, b) => a[0] - b[0]); D.hits = plan.hits.slice(); D.heals = []; D.press = P.press.filter((p) => p[0] < 0); D.power = D.raid.map(() => ({ k: 0, max: 0, at: [] })); D.summons = P.summons;
  return { D, plan };
};
})(globalThis.GAME = globalThis.GAME || {});
