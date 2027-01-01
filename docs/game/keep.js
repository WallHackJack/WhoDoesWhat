// The newest fights played here, for their full reports (report.html). They stay in this browser, in a store of their own: the raids kept by the site and the guild's totals never see them.
(function (G) {
'use strict';
// What of the site a report needs, in this order: for the small one (ending.js) and the full one (report.js)
G.REPORT = { files: ['items.js', 'bosses.js', 'classes.js', 'fights.js', 'lanes.js', 'spells.js', 'abilities.js', 'marks.js', 'sheets.js', 'specs.js', 'tips.js', 'tooltip.js', 'report.js', 'mechanics.js', 'worth.js', 'tempo.js'], looks: ['style.css', 'tempo.css', 'mechanics.css'] };

const STORE = 'fights', MOST = 12;
const open = () => new Promise((ok, no) => { const q = indexedDB.open('wdw-game', 1); q.onupgradeneeded = () => q.result.createObjectStore(STORE, { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
// Only what can be written down: the game's log has working parts in it here and there.
const plain = (v, seen = new Map()) => {
  if (typeof v === 'function') return undefined; if (v === null || typeof v !== 'object') return v; if (seen.has(v)) return seen.get(v);
  if (v instanceof Set) return new Set(v); if (v instanceof Map) { const m = new Map(); seen.set(v, m); for (const [k, x] of v) m.set(k, plain(x, seen)); return m; }
  const o = Array.isArray(v) ? [] : {}; seen.set(v, o); for (const k of Object.keys(v)) { const x = plain(v[k], seen); if (x !== undefined || Array.isArray(v)) o[k] = x; } return o;
};
const during = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction(STORE, mode), q = f(t.objectStore(STORE)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
G.keepFight = (fight) => { const x = plain(fight); return during('readwrite', (s) => { s.put(x); const all = s.getAllKeys(); all.onsuccess = () => all.result.sort().slice(0, -MOST).forEach((k) => s.delete(k)); }); };
G.keptFights = () => during('readonly', (s) => s.getAll());
G.keptFight = (id) => during('readonly', (s) => s.get(id));
})(globalThis.GAME = globalThis.GAME || {});
