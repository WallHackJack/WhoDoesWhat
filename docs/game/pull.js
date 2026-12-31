// The pull a game is played on: from a raid kept in this browser (../kept.js), or a made-up one.
// Nothing about a raid is in this file: it comes out of the visitor's own browser and stays there.
(function (G) {
'use strict';
// packs.js as a worker, or on the page if the browser won't have that: ask('people', id)
const VERSION = document.currentScript.src.split('?')[1] || ''; let clerk = null, asked = 0; const waiting = new Map();
const here = async (what) => { if (!G.packs) await new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'packs.js?' + VERSION; e.onload = ok; e.onerror = no; document.body.append(e); }); return G.packs[what[0]](...what.slice(1)); };
const ask = (...what) => {
  if (clerk === null) try { clerk = new Worker('packs.js?' + VERSION); clerk.onmessage = ({ data: [n, got, bad] }) => { const w = waiting.get(n); waiting.delete(n); if (bad) w.no(new Error(bad)); else w.ok(got); }; clerk.onerror = (e) => { e.preventDefault(); clerk = false; for (const w of waiting.values()) here(w.what).then(w.ok, w.no); waiting.clear(); }; } catch (_) { clerk = false; }
  return clerk ? new Promise((ok, no) => { waiting.set(++asked, { ok, no, what }); clerk.postMessage([asked, ...what]); }) : here(what);
};
G.closePacks = () => { if (clerk) clerk.terminate(); clerk = null; };

// The kept kills of a boss, newest first: [{ raid, key, at }]
G.kills = async (boss) => {
  const raids = await ask('raids'), packs = new Set(await ask('keys')), o = [];
  for (const r of raids) if (packs.has('replays:' + r.id)) for (const [enc, at, kill] of r.pulls || []) if (+enc === boss.enc && kill) o.push({ raid: r.id, key: `${enc}:${at}`, at });
  return o.sort((a, b) => b.at - a.at);
};
G.keptPull = async (boss, k) => {
  const one = await ask('replay', k.raid, k.key);
  const { c, room } = WDW.REPLAYS[boss.enc]; if (!one) throw new Error('not kept');
  return WDW.wholeReplay(one, { id: boss.id, name: boss.name, kill: true, c, room, where: '' });
};

// The visitor's guild's raiders, out of the last raids kept here: { guild, people: [{ name, cls, spec, role }] }. Their own characters are left out, and so is anyone
// seen in one raid only, if there are enough without. The guild is the one picked on the site, else the one with the most raids, as WDW.myGuild has it.
const ROLES = { Protection: 'tank', Guardian: 'tank', Restoration: 'healer', Holy: 'healer', Discipline: 'healer', Fury: 'melee', Arms: 'melee', Retribution: 'melee', Enhancement: 'melee', Combat: 'melee', Assassination: 'melee', Subtlety: 'melee', Feral: 'melee' }, BODY = { Warrior: 'plate', Paladin: 'plate', Hunter: 'mail', Shaman: 'mail', Rogue: 'leather' }, SHAPE = { Feral: 'cat', Guardian: 'bear', Balance: 'owl' }, RECENT = 12, GUILD = 'wdw.game-guild';
const read = (key) => { try { return localStorage.getItem(key); } catch (_) { return null; } };
G.guildies = async () => {
  const raids = (await ask('raids')).filter((r) => !WDW.isDungeon(r)), count = {}; for (const r of raids) if (r.guild) count[r.guild] = (count[r.guild] || 0) + 1;
  const saved = read('wdw.guild'), guild = saved === '' || count[saved] ? saved : Object.keys(count).sort((a, b) => count[b] - count[a])[0] || '';
  const mine = new Set(), own = read('wdw.mine'); try { for (const n of JSON.parse(own) || []) mine.add(plain(n)); } catch (_) { }
  const seen = new Map(), last = raids.filter((r) => !guild || r.guild === guild).sort((a, b) => b.at - a.at).slice(0, RECENT);
  // Going through them takes a while, so what came of it is kept, in this browser, until one of them or a character changes.
  const key = JSON.stringify([VERSION, guild, last.map((r) => [r.id, r.opened]), [...mine]]); try { const old = JSON.parse(read(GUILD)); if (old.key === key && old.people.length) return { guild, people: old.people }; } catch (_) { }
  for (const r of last) {
    try { const { classes = {}, specs = {} } = await ask('people', r.id); for (const who in classes) { const cls = classes[who], spec = specs[who], name = plain(who); if (!WDW.CLASSES[cls] || !WDW.CLASSES[cls].specs[spec] || mine.has(name)) continue; const p = seen.get(name); if (p) p.times++; else seen.set(name, { name, cls, spec, role: ROLES[spec] || 'ranged', times: 1 }); } } catch (e) { console.warn(e); }
  }
  const all = [...seen.values()], often = all.filter((p) => p.times > 1), enough = Object.entries({ tank: 2, healer: 4, melee: 5, ranged: 5 }).every(([role, n]) => often.filter((p) => p.role === role).length >= n);
  const people = enough ? often : all; try { localStorage.setItem(GUILD, JSON.stringify({ key, people })); } catch (_) { } return { guild, people };
};
const plain = (who) => who.split('-')[0];
// The same pull with other people in it: each place goes to somebody who does the same job, for as long as there are any, then melee and ranged stand in for each other. The same seed gives the same raid.
G.fillWith = (P, people, seed) => {
  let n = seed % 2147483647 || 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, left = {}; for (let i = 0; i < 9; i++) rnd();
  for (const p of people.slice().sort((a, b) => (a.name < b.name ? -1 : 1))) (left[p.role] = left[p.role] || []).push(p);
  const draw = (role) => { const l = left[role] || []; return l.length ? l.splice(Math.floor(rnd() * l.length), 1)[0] : null; }, got = P.raid.map((r) => draw(r.role));
  P.raid.forEach((r, i) => { got[i] = got[i] || draw({ melee: 'ranged', ranged: 'melee' }[r.role]); }); const names = new Set(got.map((p) => p && p.name));
  const raid = P.raid.map((r, i) => { const p = got[i]; return p ? { ...r, name: p.name, cls: p.cls, spec: p.spec, color: WDW.CLASSES[p.cls].color, icon: WDW.specIcon(p.cls, p.spec), body: SHAPE[p.spec] || BODY[p.cls] || 'robe', race: undefined, sex: undefined } : names.has(r.name) ? { ...r, name: 'Raider ' + (i + 1) } : r; });
  // What the others pressed would tell the wrong race of these (figures.js).
  return { ...P, raid, press: P.press.filter((q) => q[0] < 0 || !got[q[0]]) };
};

// Ten raiders named after what they are, for the pulls nobody ever did (each boss's practice()): [class, spec, role, damage a second, body]
G.CREW = [['Druid', 'Guardian', 'tank', 0, 'bear'], ['Warrior', 'Protection', 'tank', 0, 'plate'], ['Rogue', 'Subtlety', 'melee', 830, 'leather'], ['Paladin', 'Retribution', 'melee', 780, 'plate'], ['Shaman', 'Enhancement', 'melee', 800, 'mail'], ['Mage', 'Arcane', 'ranged', 860, 'robe'], ['Warlock', 'Affliction', 'ranged', 840, 'robe'], ['Hunter', 'Marksmanship', 'ranged', 820, 'mail'], ['Priest', 'Discipline', 'healer', 60, 'robe'], ['Priest', 'Holy', 'healer', 40, 'robe']];
G.crew = (rows) => G.CREW.map(([cls, spec, role, , body], i) => ({ name: G.CREW.filter((w) => w[0] === cls).length > 1 ? `${spec} ${cls}` : `${cls}`, cls, spec, role, max: role === 'tank' ? 16000 : cls === 'Rogue' ? 7178 : 6400, at: rows(i, role), color: WDW.CLASSES[cls].color, body }));

// Makes the engine's pull and the game's plan out of one: { D, plan }. `me` = whose place the player takes. What belongs to the boss is added by its own prepare().
G.prepare = (P, me) => {
  if (G.boss.trim) P = G.boss.trim(P);
  const B = G.boss, S0 = G.spec, LEN = B.ends ? B.ends(P) : P.len, MORE = 100, D = { ...P, kill: false }, end = LEN - 1.5, at = (rows, t) => { let i = 0; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; return rows[i]; };
  // A slow kill needs more of the fight than the log has: what comes after `from` comes again, `gap` seconds after the end. move(row, lap) puts a place somewhere else that time.
  const { from, gap, move } = B.lap(P, end, at), span = end - from + gap, laps = []; for (let s = span; from + s < LEN + MORE; s += span) laps.push(s);
  const again = (l, place) => { const head = l.filter((r) => r[0] <= end), part = head.filter((r) => r[0] >= from); return head.concat(...laps.map((s, k) => part.map((r) => { const q = place && move ? move(r, k) : r.slice(); q[0] = r[0] + s; return q; }))); };
  D.len = LEN + MORE; const S = P.spells, name = (h) => S[h[3]];
  D.raid = P.raid.map((r) => ({ ...r, at: again(r.at.length ? r.at : [[0, ...P.c, 0, 1]], true), ...(r.dead && { dead: r.dead.map((d) => [d[0], d[1] >= LEN - 1 ? 1e9 : d[1], ...d.slice(2)]) }) }));
  const lost = D.raid[me]; D.raid[me] = { ...lost, name: 'You', cls: S0.cls, spec: S0.spec, role: S0.role, max: S0.hp, color: S0.color, body: S0.body, race: S0.race, dead: undefined };
  const hits = again(P.hits), all = again(P.casts), wrong = again(P.hurt), done = (n) => all.filter((c) => c[2] === n && c[1] === 'done').map((c) => c[0]), start = (n, t) => { const c = all.findLast((q) => q[2] === n && q[1] === 'start' && q[0] < t && q[0] > t - 6); return c ? c[0] : t - .5; };
  const place = (t) => { const r = at(D.units[0].at, t); return { x: r[1] - P.c[0], z: P.c[1] - r[2] }; }, victims = (n, a, b) => [...new Set(wrong.filter((h) => name(h) === n && h[0] >= a && h[0] <= b && h[1] !== me).map((h) => h[1]))];
  const plan = { len: LEN, me, hits: hits.filter((h) => h[1] !== me && h[2] > 0 && h[8] !== 2).sort((a, b) => a[0] - b[0]), pool: P.units.map((u, i) => P.hits.reduce((s, h) => s + (h[7] === i && h[8] !== 1 ? h[2] : 0), 0)) /* h[8]: crew.js */, thin: P.thin || 1, lost: lost.name, power: P.power || [], hurt: wrong, heals: again(P.heals || []), names: S };
  const ours = B.prepare({ P, D, plan, me, LEN, MORE, from, laps, again, all, wrong, name, done, start, place, victims, at });
  D.units.forEach((u, i) => { if (u.live) { Object.assign(u, { from: 1e9, to: 1e9, died: false, at: [[0, ...P.c, 0, 1]] }); plan.pool[i] = u.max; } }); // adds of the game's own (g.spawn in sim.js)
  // Places and people of what is in `ours` are the game's to choose, so the replay engine isn't told of them.
  D.casts = all.filter((c) => !ours.test(c[2])).sort((a, b) => a[0] - b[0]); D.hurt = wrong.filter((h) => name(h) === 'Melee').sort((a, b) => a[0] - b[0]); D.hits = plan.hits.slice(); D.heals = []; D.press = P.press.filter((p) => p[0] < 0); D.power = D.raid.map(() => ({ k: 0, max: 0, at: [] })); D.summons = P.summons;
  return { D, plan };
};
})(globalThis.GAME = globalThis.GAME || {});
