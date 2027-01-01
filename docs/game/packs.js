// Reads the raids kept in this browser (../kept.js). It runs as a worker, so that unpacking one, a tenth of a second and up, never holds up the page; where there are no workers the page runs it itself (pull.js).
// raids(), keys(), replay(raid, key) = one pull's replay or undefined, people(raid) = { classes, specs }, gear(raid)
(function (self) {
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
const get = async (store, work) => { const db = await open(); return db && answer(work(db.transaction(store).objectStore(store))); };
const unpacked = async (id) => {
  const pack = await get('packs', (s) => s.get(id)), bytes = pack instanceof Blob ? pack : new Blob([pack.bytes || pack]);
  return JSON.parse(await new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
};
// Maps and Sets are packed as { $map: [...] } and { $set: [...] }.
const alive = (v) => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) if (typeof v[i] === 'object') v[i] = alive(v[i]); return v; } if (v.$map) return new Map(alive(v.$map)); if (v.$set) return new Set(alive(v.$set)); for (const k in v) if (typeof v[k] === 'object') v[k] = alive(v[k]); return v; };
const CAN = {
  raids: async () => await get('raids', (s) => s.getAll()) || [],
  keys: async () => await get('packs', (s) => s.getAllKeys()) || [],
  replay: async (raid, key) => alive((await unpacked('replays:' + raid))[key]),
  people: async (raid) => { const { classes = {}, specs = {} } = (await unpacked(raid)).result; return { classes: alive(classes), specs: alive(specs) }; },
  // [[who, class, { spec: their last gear in it, [[item, enchant]] by place }]]. Who has no gear in this raid's logs comes with an empty list.
  gear: async (raid) => {
    const { classes = {}, specs = {}, pulls = [] } = (await unpacked(raid)).result, all = alive(classes), usual = alive(specs), sets = {};
    for (const p of pulls) { const d = p.detail; if (!d || !d.gear) continue; const gear = alive(d.gear), now = alive(d.spec) || {}; for (const who in gear) { const spec = now[who] || usual[who]; if (spec && gear[who] && gear[who].some((s) => s && s[0])) (sets[who] = sets[who] || {})[spec] = gear[who]; } }
    return Object.keys(all).map((who) => [who, all[who], Object.fromEntries(Object.entries(sets[who] || {}).map(([spec, l]) => [spec, l.map((s) => (s && s[0] ? [s[0], s[2] || 0] : [0, 0]))]))]);
  },
};
if (self.document) self.GAME.packs = CAN;
else self.onmessage = async ({ data: [n, what, ...with_] }) => { try { self.postMessage([n, await CAN[what](...with_)]); } catch (e) { self.postMessage([n, null, String(e)]); } };
})(globalThis);
