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

// The kept kills of a boss, newest first: [{ raid, key, at, name, guild }]. name = what the site's list of raids calls it: its own name or its zone's. Of a raid kept twice only one comes, the one with a name of its own first.
G.kills = async (boss) => {
  const raids = await ask('raids'), packs = new Set(await ask('keys')), o = [];
  for (const r of raids) if (packs.has('replays:' + r.id)) for (const [enc, at, kill] of r.pulls || []) if (+enc === boss.enc && kill) o.push({ raid: r.id, key: `${enc}:${at}`, at, own: !!r.name, name: r.name || (r.zone || boss.raid).replace(/^The /, ''), guild: r.guild || '' });
  return o.sort((a, b) => b.own - a.own).filter((k, i) => !o.slice(0, i).some((q) => Math.abs(q.at - k.at) < 60)).sort((a, b) => b.at - a.at);
};
G.keptPull = async (boss, k) => {
  const one = await ask('replay', k.raid, k.key);
  const { c, room } = WDW.REPLAYS[boss.enc]; if (!one) throw new Error('not kept');
  return Object.assign(WDW.wholeReplay(one, { id: boss.kin || boss.id, name: boss.name, kill: true, c, room, where: '' }), { at: k.at });
};

// The visitor's guild's raiders, out of the last raids kept here: { guild, people: [{ name, cls, spec, role }] }. Their own characters are left out, and so is anyone
// seen in one raid only, if there are enough without. The guild is the one picked on the site, else the one with the most raids, as WDW.myGuild has it.
const ROLES = { Protection: 'tank', Guardian: 'tank', Restoration: 'healer', Holy: 'healer', Discipline: 'healer', Fury: 'melee', Arms: 'melee', Retribution: 'melee', Enhancement: 'melee', Combat: 'melee', Assassination: 'melee', Subtlety: 'melee', Feral: 'melee' }, BODY = { Warrior: 'plate', Paladin: 'plate', Hunter: 'mail', Shaman: 'mail', Rogue: 'leather' }, SHAPE = { Feral: 'cat', Guardian: 'bear', Balance: 'owl' }, RECENT = 12, GUILD = 'wdw.game-guild';
const read = (key) => { try { return localStorage.getItem(key); } catch (_) { return null; } };
// The guild and its last raids, newest first, and all others
G.askPacks = ask; G.guildRaids = async (most) => {
  const raids = (await ask('raids')).filter((r) => !WDW.isDungeon(r)).sort((a, b) => b.at - a.at), count = {}; for (const r of raids) if (r.guild) count[r.guild] = (count[r.guild] || 0) + 1;
  const saved = read('wdw.guild'), guild = saved === '' || count[saved] ? saved : Object.keys(count).sort((a, b) => count[b] - count[a])[0] || ''; return { guild, all: raids, last: raids.filter((r) => !guild || r.guild === guild).slice(0, most) };
};
G.guildies = async () => {
  const { guild, last } = await G.guildRaids(RECENT);
  const mine = new Set(), own = read('wdw.mine'); try { for (const n of JSON.parse(own) || []) mine.add(n.split(/[- ]/)[0]); } catch (_) { }
  const seen = new Map();
  // Going through them takes a while, so what came of it is kept, in this browser, until one of them or a character changes.
  const key = JSON.stringify([VERSION, guild, last.map((r) => [r.id, r.opened]), [...mine]]); try { const old = JSON.parse(read(GUILD)); if (old.key === key && old.people.length) return { guild, people: old.people }; } catch (_) { }
  for (const r of last) {
    try { const { classes = {}, specs = {} } = await ask('people', r.id); for (const who in classes) { const cls = classes[who], spec = specs[who], name = plain(who); if (!WDW.CLASSES[cls] || !WDW.CLASSES[cls].specs[spec] || mine.has(name)) continue; const p = seen.get(name); if (p) p.times++; else seen.set(name, { name, cls, spec, role: ROLES[spec] || 'ranged', times: 1 }); } } catch (e) { console.warn(e); }
  }
  const all = [...seen.values()], often = all.filter((p) => p.times > 1), enough = Object.entries({ tank: 2, healer: 4, melee: 5, ranged: 5 }).every(([role, n]) => often.filter((p) => p.role === role).length >= n);
  // Seen once or not, whoever is the only one of a kind every raid wants stays.
  const people = enough ? often.concat(all.filter((p) => p.times < 2 && NEEDED.some((of) => of(p) && !often.some(of)))) : all; try { localStorage.setItem(GUILD, JSON.stringify({ key, people })); } catch (_) { } return { guild, people };
};
const plain = (who) => who.split('-')[0];
// The same pull with other people in it, picked the way a raid leader would. Everybody goes to a place of their own role; melee and ranged stand in for each other when it is short.
// Always a warrior and a Feral or Balance druid if the guild has them, nearly always a paladin (Judgement of Wisdom, blessings), and then what the others of ../replay/owed.js bring:
// what the player's own spec gets from others (support.js) above the rest,
// a shaman's Windfury for the melee, a warlock's curses, a hunter, a mage, a priest; no more than two of a class where that can be. Luck decides between what is about as good, so raids differ; the same seed gives the same raid.
// `seat` = the place the player takes: they count for the raid instead of who sits there, and nobody the raid needs is put there.
const LEADER = [ // [what it is worth to have one, who is one]
  [200, (r) => r.cls === 'Warrior'], [200, (r) => r.cls === 'Druid' && /Feral|Balance/.test(r.spec)], [50, (r) => r.cls === 'Druid' && r.spec === 'Guardian'], [60, (r) => r.cls === 'Paladin'],
  [35, (r) => r.cls === 'Shaman' && r.spec !== 'Elemental'], [8, (r) => r.cls === 'Shaman'], [28, (r) => r.cls === 'Warlock'], [22, (r) => r.cls === 'Priest'], [20, (r) => r.cls === 'Mage'], [20, (r) => r.cls === 'Hunter'], [12, (r) => r.cls === 'Rogue'],
  [10, (r) => r.cls === 'Priest' && r.spec === 'Shadow'], [12, (r) => r.role === 'tank' && r.cls === 'Warrior'],
], SWAP = { melee: 'ranged', ranged: 'melee' };
const NEEDED = [...LEADER.slice(0, 5).map((w) => w[1]).filter((_, i) => i !== 2), (r) => r.cls === 'Warlock'];
G.fillWith = (P, people, seed, seat = -1) => {
  let n = seed % 2147483647 || 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  const all = people.slice().sort((a, b) => (a.name < b.name ? -1 : 1)).map((p) => ({ ...p, luck: rnd() * 14 })), S = G.spec, wish = [...LEADER.map(([w, of], i) => [i < 2 ? w : w * (.55 + rnd() * .9), of]), ...(seat >= 0 ? G.supportWishes(S) : [])], slots = P.raid.map((r, i) => i).filter((i) => i !== seat);
  const you = seat >= 0 && S ? [{ cls: S.cls, spec: S.spec, role: S.role }] : [], fits = (p, r) => p.role === r.role || p.role === SWAP[r.role];
  const worth = (got) => {
    let v = 0; const raid = [], many = {}; for (const i of slots) { const p = got[i], r = P.raid[i]; raid.push(p ? { ...p, role: r.role } : r); v += p ? p.luck - (p.role === r.role ? 0 : 70) : -150; }
    for (const [w, of] of wish.slice(0, LEADER.length)) if (raid.some(of) || you.some(of)) v += w; for (const [w, of] of wish.slice(LEADER.length)) if (raid.some(of)) v += w; /* what helps the player has to come from somebody else */ for (const r of raid.concat(you)) for (const k of [r.cls, r.cls + r.spec]) many[k] = (many[k] || 0) + 1; for (const k in many) v -= 5 * (many[k] - 1) ** 2; return v;
  };
  // From a few raids drawn at random, one place after another is given to whoever makes the raid better, until nobody does.
  let best = null, top = -1e9; for (let go = 0; go < 4; go++) {
    const got = P.raid.map(() => null), used = new Set(), put = (i, p) => { if (got[i]) used.delete(got[i]); got[i] = p; if (p) used.add(p); };
    for (const i of slots) { const l = all.filter((p) => p.role === P.raid[i].role && !used.has(p)); if (l.length) put(i, l[Math.floor(rnd() * l.length)]); }
    let v = worth(got); for (let more = true; more;) { more = false; for (const i of slots) for (const p of all) { if (used.has(p) || !fits(p, P.raid[i])) continue; const was = got[i]; put(i, p); const w = worth(got); if (w > v + .001) { v = w; more = true; } else put(i, was); } }
    if (v > top) { top = v; best = got; }
  }
  // Whom the player replaces: somebody not needed, as much like the player as can be
  const got = best, taken = new Set(got.filter(Boolean)); if (seat >= 0) { const r = P.raid[seat], like = (p) => (p.cls === S.cls ? 40 : 0) + (p.spec === S.spec ? 20 : 0) + (p.role === r.role ? 100 : 0) + p.luck; got[seat] = all.filter((p) => !taken.has(p) && fits(p, r)).sort((a, b) => like(b) - like(a))[0] || null; }
  const names = new Set(got.map((p) => p && p.name));
  const raid = P.raid.map((r, i) => { const p = got[i], was = { was: r.was || r.spec, wasCls: r.wasCls || r.cls }; return p ? { ...r, ...was, name: p.name, cls: p.cls, spec: p.spec, color: WDW.CLASSES[p.cls].color, icon: WDW.specIcon(p.cls, p.spec), body: SHAPE[p.spec] || BODY[p.cls] || 'robe', race: undefined, sex: undefined } : names.has(r.name) ? { ...r, name: 'Raider ' + (i + 1) } : r; });
  // What the others pressed would tell the wrong race of these (figures.js).
  return { ...P, raid, press: P.press.filter((q) => q[0] < 0 || !got[q[0]]) };
};

// Ten raiders named after what they are, for the pulls nobody ever did (each boss's practice()): [class, spec, role, damage a second, body]
G.CREW = [['Druid', 'Guardian', 'tank', 0, 'bear'], ['Warrior', 'Protection', 'tank', 0, 'plate'], ['Rogue', 'Subtlety', 'melee', 830, 'leather'], ['Paladin', 'Retribution', 'melee', 780, 'plate'], ['Shaman', 'Enhancement', 'melee', 800, 'mail'], ['Mage', 'Arcane', 'ranged', 860, 'robe'], ['Warlock', 'Affliction', 'ranged', 840, 'robe'], ['Hunter', 'Marksmanship', 'ranged', 820, 'mail'], ['Priest', 'Discipline', 'healer', 60, 'robe'], ['Priest', 'Holy', 'healer', 40, 'robe']];
// A boss's file with `sizes` ({ from, to, by, usual }: onyxia.js) makes its practice pull for as many raiders as one asks for: practice(size), the usual number without one. G.crewOf(n) = that many, in the shares of a real raid: a healer for every five, a third tank from 30 on, the rest half and half.
const MORE = { tank: [G.CREW[0], G.CREW[1], ['Paladin', 'Protection', 'tank', 0, 'plate']], healer: [G.CREW[8], ['Paladin', 'Holy', 'healer', 40, 'plate'], ['Druid', 'Restoration', 'healer', 40, 'leather'], ['Shaman', 'Restoration', 'healer', 40, 'mail'], G.CREW[9]],
  melee: [G.CREW[2], G.CREW[3], G.CREW[4], ['Warrior', 'Fury', 'melee', 800, 'plate'], ['Druid', 'Feral', 'melee', 800, 'cat']], ranged: [G.CREW[5], G.CREW[6], G.CREW[7], ['Priest', 'Shadow', 'ranged', 800, 'robe'], ['Druid', 'Balance', 'ranged', 800, 'owl']] };
G.crewOf = (n) => { const tank = n < 30 ? 2 : 3, healer = Math.round(n / 5), melee = Math.floor((n - tank - healer) / 2); return Object.entries({ tank, melee, ranged: n - tank - healer - melee, healer }).flatMap(([role, k]) => Array.from({ length: k }, (_, i) => MORE[role][i % MORE[role].length])); };
// How many healers and tanks one can choose in a raid of n
G.crewLimits = (n) => ({ healers: { from: 1, to: n < 20 ? 2 : Math.min(10, 2 + Math.floor(n / 5)) }, tanks: { from: 1, to: n < 30 ? 2 : 3 } });
const called = (crew, i) => { const [cls, spec] = crew[i], all = crew.filter((w) => w[0] === cls), same = all.filter((w) => w[1] === spec), k = crew.slice(0, i).filter((w) => w[0] === cls && w[1] === spec).length; return (all.length > same.length ? `${spec} ${cls}` : cls) + (k ? ` ${k + 1}` : ''); };
G.crew = (rows, crew = G.CREW) => crew.map(([cls, spec, role, , body], i) => ({ name: called(crew, i), cls, spec, role, made: true, max: role === 'tank' ? 16000 : cls === 'Rogue' ? 7178 : 6400, at: rows(i, role), color: WDW.CLASSES[cls].color, body }));

// A boss as it was before Blizzard made it easier, out of today's file: G.twin('chillhowl', { stout: [533456, 781132], ... }) makes G.BOSSES['chillhowl-first']. Its file asks G.boss.early for its numbers; what it says here (tank, health) stands instead of today's.
// `stout` = the first enemy's health now and then: all the health a log of today gives is raised by as much (a log from before already has it). G.sorer(plan, P, { Melee: 1.3, ... }) does the same to what hits the raid in the log or the practice pull, for the healers; a number, or a function of the row. G.milder(P) = whether that is needed: by his health, or for a boss whose health stayed the same (`steady: true` instead of stout) by the day of the pull. A practice pull is today's too: practice() keeps today's health.
const NERFED = Date.parse('2026-12-17T01:45Z') / 1000; // the big nerf (../nerfs.js)
G.twin = (id, o) => { const B = G.BOSSES[id]; G.BOSSES[id + '-first'] = { ...B, id: id + '-first', kin: id, early: true, tag: 'Pre-nerf', name: B.name + ', pre-nerf', ...o }; };
G.stout = (P) => { const q = G.boss.stout; return q && P.units[0].max < (q[0] + q[1]) / 2 ? q[1] / q[0] : 1; };
G.milder = (P) => (G.boss.steady ? !!G.boss.early && !(P.at < NERFED) : G.stout(P) !== 1);
G.sorer = (plan, P, more) => { if (!G.milder(P)) return; plan.hurt = plan.hurt.map((h) => { const k = more[P.spells[h[3]]]; if (!k) return h; const q = h.slice(); q[2] *= typeof k === 'function' ? k(h) : k; return q; }); };

// Makes the engine's pull and the game's plan out of one: { D, plan }. `me` = whose place the player takes. What belongs to the boss is added by its own prepare().
G.prepare = (P, me, how = {}) => {
  if (G.boss.trim) P = G.boss.trim(P);
  const ENC = G.boss.enc, blows = G.level(P, ENC), stout = G.stout(P), lives = !G.boss.endless /* who died in the log doesn't here: healing.js */, left = blows.filter((h) => h[8] !== 2), strong = lives ? G.rally(P, left, me) : left; // level.js; h[8]: crew.js
  const even = { me, parse: how.parse, pool: G.boss.health && G.boss.health(P) || stout * blows.reduce((s, h) => s + (h[8] !== 1 && h[0] <= P.len ? h[2] : 0), 0), gone: G.gone(P, lives) }, about = Math.max(...[how.parse, 10].map((parse) => G.even(P, strong, ENC, { ...even, parse, len: P.len }).alone)); // the percentile can be changed in the middle of the fight, so there is time for the slowest
  const B = G.boss, S0 = G.spec, LEN = B.ends ? B.ends(P) : P.len, MORE = Math.round(Math.max(100, about * 1.5 + 60 - LEN)) /* a slow raid needs longer than the log, and nobody loses for lack of time */, D = { ...P, kill: false }, end = LEN - 1.5, at = (rows, t) => { let i = 0; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; return rows[i]; };
  // A slow kill needs more of the fight than the log has: what comes after `from` comes again, `gap` seconds after the end. move(row, lap) puts a place somewhere else that time.
  const { from, gap, move } = B.lap(P, end, at), span = end - from + gap, laps = []; for (let s = span; from + s < LEN + MORE; s += span) laps.push(s);
  const again = (l, place) => { const head = l.filter((r) => r[0] <= end), part = head.filter((r) => r[0] >= from); return head.concat(...laps.map((s, k) => part.map((r) => { const q = place && move ? move(r, k) : r.slice(); q[0] = r[0] + s; return q; }))); };
  D.len = LEN + MORE; const S = P.spells, name = (h) => S[h[3]];
  D.raid = P.raid.map((r) => ({ ...r, at: again(r.at.length ? r.at : [[0, ...P.c, 0, 1]], true), ...(r.dead && { dead: r.dead.map((d) => [d[0], d[1] >= LEN - 1 ? 1e9 : d[1], ...d.slice(2)]) }) }));
  const lost = D.raid[me]; D.raid[me] = { ...lost, name: 'You', cls: S0.cls, spec: S0.spec, role: S0.role, max: S0.hp, color: S0.color, body: S0.body, race: S0.race, ...how.look /* looks.js */, dead: undefined };
  const evened = (parse) => G.even(P, again(strong), ENC, { ...even, parse, len: LEN + MORE }), first = evened(how.parse), hits = first.hits, all = again(P.casts), wrong = again(P.hurt), done = (n) => all.filter((c) => c[2] === n && c[1] === 'done').map((c) => c[0]), start = (n, t) => { const c = all.findLast((q) => q[2] === n && q[1] === 'start' && q[0] < t && q[0] > t - 6); return c ? c[0] : t - .5; };
  const place = (t) => { const r = at(D.units[0].at, t); return { x: r[1] - P.c[0], z: P.c[1] - r[2] }; }, victims = (n, a, b) => [...new Set(wrong.filter((h) => name(h) === n && h[0] >= a && h[0] <= b && h[1] !== me).map((h) => h[1]))];
  const plan = { len: LEN, me, hits: hits.filter((h) => h[1] !== me && h[2] > 0).sort((a, b) => a[0] - b[0]), pool: P.units.map((u, i) => stout * blows.reduce((s, h) => s + (h[7] === i && h[8] !== 1 ? h[2] : 0), 0)), thin: P.thin || 1, had: P.had, lost: lost.name, power: P.power || [], hurt: wrong, heals: again(P.heals || []), mend: G.mending(P, B.enc, how), names: S };
  const tended = () => { const tend = plan.mend.filter((_, i) => i !== me && P.raid[i].role === 'healer'); plan.tend = tend.length ? tend.reduce((a, b) => a + b, 0) / tend.length : 1; }; tended(); // what all healers but the player do, against the middle
  // Some fights can't be over before a certain part of them, whoever plays: with everybody at their best there is as much more health as that takes, and a little is left then.
  const until = B.until ? B.until(P) : 0, least = plan.pool[0], high = (l) => (until ? Math.max(least, Math.round((l.reduce((s, h) => s + (h[7] === 0 && h[0] < until ? h[2] : 0), 0) + until * G.expects(S0.cls, S0.spec, S0.role, ENC, 99)) / .97)) : least), owns = hits.filter((h) => h[1] !== me && h[2] > 0).map((h) => h.slice()); let tall = plan.pool[0] = high(owns);
  const ours = B.prepare({ P, D, plan, me, LEN, MORE, from, laps, again, all, wrong, name, done, start, place, victims, at });
  if (stout !== 1) for (const u of D.units) if (!u.live) u.max = Math.round(u.max * stout);
  D.units.forEach((u, i) => { if (u.live) { Object.assign(u, { from: 1e9, to: 1e9, died: false, at: [[0, ...P.c, 0, 1]] }); plan.pool[i] = u.max; } }); // adds of the game's own (g.spawn in sim.js)
  // Another percentile in the middle of the fight: everybody's hits, and the healers, are brought to it. Where the boss has to last (until), what is left of him stays the same share.
  const full = plan.hits.map((h) => h[2]), parts = { [how.parse]: first.by }; let now = how.parse;
  plan.tune = (parse, g) => {
    if (parse === now || !parse) return; now = parse; const by = parts[parse] = parts[parse] || evened(parse).by, k = by.map((n, i) => n / (first.by[i] || 1)); plan.hits.forEach((h, i) => { h[2] = Math.max(1, Math.round(full[i] * (k[h[1]] || 1))); });
    G.mending(P, B.enc, { parse }).forEach((n, i) => { plan.mend[i] = n; }); tended(); if (until) { const was = tall; tall = high(owns.map((h) => { const q = h.slice(); q[2] *= k[h[1]]; return q; })); plan.pool[0] *= tall / was; if (g.dealt) g.dealt[0] *= tall / was; }
  };
  // Places and people of what is in `ours` are the game's to choose, so the replay engine isn't told of them.
  D.casts = all.filter((c) => !ours.test(c[2])).sort((a, b) => a[0] - b[0]); D.hurt = wrong.filter((h) => name(h) === 'Melee').sort((a, b) => a[0] - b[0]); D.hits = plan.hits.slice(); D.heals = []; D.press = P.press.filter((p) => p[0] < 0); D.power = D.raid.map(() => ({ k: 0, max: 0, at: [] })); D.summons = P.summons;
  return { D, plan };
};
})(globalThis.GAME = globalThis.GAME || {});
