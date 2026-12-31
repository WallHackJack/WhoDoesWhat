// From a combat log file or a Warcraft Logs report to who used what.
//
// Both readers fill the same raid:
//   { map, zone, last, names: { [guid] = name }, classes: { [guid] = class }, specs: { [guid] = spec },
//     pulls: [{ enc, boss, at, end, kill, worn: Map(guid -> [[caster guid, spell]]),
//               enchants: Map(guid -> [enchant id]) }],
//     casts: [{ at, guid, spell }], deaths: [{ at, guid }],
//     chiliProcs: [{ at, guid }], ended: [{ at, guid, spell }], faded: [{ at, guid, spell }], holes: [[from, to]], gaps }
// where `gaps` says the source leaves out what happens between fights and `ended` is
// then the consumable buffs seen to end (`faded` is a log file's, which has the rest as well; `holes`
// is when it wasn't running),
// with times in seconds since 1970. pile() sorts that into fights the way
// Tools/ReadCombatLog.ps1 does (keep the two in step, bar betweenFights), tally() turns spells into
// consumables for this page, and encode() makes the text WhoDoesWhat imports
// (ConsumeLedger.lua, "The combat log").
(function (WDW) {
'use strict';

// A use this soon before a pull was for that pull, as in ConsumeLedger.lua.
const PREPULL_SECONDS = 20;
// Back in the same instance within this long is the same raid.
const SAME_RAID_SECONDS = WDW.SAME_RAID_SECONDS = 6 * 3600;
// Dragonbreath Chili: no log records eating it or its buff, only the fire it breathes.
const CHILI_EAT = 15852, CHILI_SECONDS = 600;
WDW.CHILI_PROC = 15851;

WDW.newRaid = (map, zone) => ({ map, zone, last: 0, names: {}, classes: {}, specs: {},
  pulls: [], casts: [], deaths: [], chiliProcs: [], ended: [], faded: [], holes: [], gaps: false });

// ---------------------------------------------------------------------------
// The combat log file
// ---------------------------------------------------------------------------

// "12/28/2026 20:06:31.111-5", the last part being hours from UTC.
function logTime(s) {
  const m = /^(\d+)\/(\d+)\/(\d{4}) (\d+):(\d+):(\d+\.\d+)([+-][\d.]+)$/.exec(s);
  if (!m) return null;
  return Date.UTC(+m[3], m[1] - 1, +m[2], +m[4], +m[5]) / 1000 + +m[6] - m[7] * 3600;
}

// The first `count` fields; a quoted name may hold a comma.
function fields(line, start, count) {
  const out = [];
  let from = start, quoted = false;
  for (let i = start; i < line.length && out.length < count; i++) {
    const c = line[i];
    if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) { out.push(line.slice(from, i)); from = i + 1; }
  }
  if (out.length < count) out.push(line.slice(from));
  return out.map((f) => f.replace(/"/g, '').trim());
}

function readCombatant(line, guid, pull, raid) {
  // The auras are the last [...]: caster guid, spell, stacks, over and over.
  const worn = new Map();
  const auras = line.slice(line.lastIndexOf('[') + 1, line.lastIndexOf(']')).split(',');
  for (let i = 0; i + 1 < auras.length; i += 3) {
    if (/^\d+$/.test(auras[i + 1])) {
      worn.set(auras[i] + ' ' + auras[i + 1], [auras[i], +auras[i + 1]]);
    }
  }
  pull.worn.set(guid, [...worn.values()]);
  // Gear reads (item,level,(permanent,temporary,on use),(),()).
  const enchants = [];
  for (const m of line.matchAll(/\(\d+,\d+,\(\d+,(\d+),\d+\)/g)) if (+m[1]) enchants.push(+m[1]);
  pull.enchants.set(guid, enchants);
  // The first [...] holds the talents, (node, choice, points), and the number before it the class.
  const open = line.indexOf('[');
  const name = WDW.classOf(+line.slice(0, open).split(',').at(-2));
  if (!name) return;
  raid.classes[guid] = name;
  const talents = [...line.slice(open, line.indexOf(']', open)).matchAll(/\((\d+),\d+,(\d+)\)/g)].map((m) => [+m[1], +m[2]]);
  raid.specs[guid] = WDW.specOf(name, talents);
  (pull.specs = pull.specs || new Map()).set(guid, raid.specs[guid]);
}

const WANTED = ['SPELL_CAST_SUCCESS,Player-', 'ZONE_CHANGE,', 'ENCOUNTER_START,',
  'ENCOUNTER_END,', 'COMBATANT_INFO,', 'UNIT_DIED,', 'SPELL_AURA_REMOVED,Player-'];
const PROC = ',' + WDW.CHILI_PROC + ',"';
const PROC_LINE = /^SPELL_(?:DAMAGE|MISSED),(Player-[^,]+),/;

// A pull whose log stops for longer than this ended there, as far as anyone can tell.
const CUT_SECONDS = 60;

// Feed it lines; `raids` fills up. `readable` says whether it was a combat log. One night in
// several files goes through one reader, earliest first, with next() before each: what two of
// them both have the time of counts from the earlier one. `fresh` says whether the file had
// anything after that.
WDW.logReader = function () {
  const reader = { raids: [], readable: false, fresh: false };
  // Every time the log wasn't running, for all its raids.
  const holes = [];
  let before = '', joining = false, skip = null;
  const timeOf = (line) => logTime(line.slice(0, line.indexOf('  ')));
  // What happened inside the fights, for the Tempo and Stats tabs (fights.js).
  const fights = WDW.fightReader && WDW.fightReader();
  // And for the Replay tab (replays.js).
  const replays = WDW.replayReader && WDW.replayReader(timeOf);
  let raid = null;
  reader.next = function () {
    reader.readable = reader.fresh = false;
    joining = before !== '';
    skip = joining ? timeOf(before) : null;
  };
  // No more to come for now, so that the last pull has its replay too.
  reader.done = () => { if (replays) replays.done(); };
  // When the last line so far was written.
  reader.until = () => timeOf(before);
  // The log started again, in this file or the next.
  function resume(at) {
    const from = timeOf(before);
    if (from === null || at - from <= 1) return;
    holes.push([from, at]);
    if (raid && at - raid.last >= SAME_RAID_SECONDS) raid = null;
    const pull = raid && raid.pulls.at(-1);
    if (!pull || pull.end !== null || at - from <= CUT_SECONDS) return;
    pull.end = from;
    pull.cut = true;
    if (fights) fights.end(from);
  }
  reader.line = function (line) {
    const gap = line.indexOf('  ');
    if (gap < 0) return;
    const start = gap + 2;
    if (joining || line.startsWith('COMBAT_LOG_VERSION', start)) {
      const at = logTime(line.slice(0, gap));
      if (at === null) return;
      // A file cut in two by hand goes straight on; only one that starts sooner overlaps.
      if (!reader.readable && skip !== null && at >= skip) skip = null;
      reader.readable = true;
      if (skip !== null && at <= skip) return;
      if (before) resume(at);
      joining = false;
      skip = null;
    }
    if (!reader.fresh && logTime(line.slice(0, gap)) === null) return;
    reader.fresh = true;
    before = line;
    if (raid && fights && fights.wants(line, start)) {
      const at = logTime(line.slice(0, gap));
      if (at !== null) fights.line(line, start, at);
    }
    if (raid && replays) replays.line(line, start);
    const kind = WANTED.findIndex((w) => line.startsWith(w, start));
    const proc = kind < 0 && line.includes(PROC) && PROC_LINE.exec(line.slice(start));
    if (kind < 0 && !proc) return;
    const t = logTime(line.slice(0, gap));
    if (t === null) return;
    reader.readable = true;
    if (proc) {
      if (raid) { raid.last = t; raid.chiliProcs.push({ at: t, guid: proc[1] }); }
      return;
    }
    const f = fields(line, start, 10);
    if (kind === 1) {
      // A zone's last field is its difficulty: 0 is the open world.
      raid = null;
      if (f.length < 4 || f[3] === '0') return;
      raid = reader.raids.find((r) => r.map === f[1] && t - r.last < SAME_RAID_SECONDS);
      if (!raid) {
        reader.raids.push(raid = WDW.newRaid(f[1], f[2]));
        raid.first = t;
        raid.holes = holes;
      }
      // The name you zoned in under; later ones are parts of the instance.
      if (raid.zone === 'UNKNOWN AREA') raid.zone = f[2];
      raid.last = t;
      return;
    }
    if (!raid) return;
    raid.last = t;
    const pull = raid.pulls[raid.pulls.length - 1];
    if (kind === 0) {
      raid.names[f[1]] = f[2];
      raid.casts.push({ at: t, guid: f[1], spell: +f[9] });
    } else if (kind === 2) {
      raid.pulls.push({ enc: +f[1], boss: f[2], at: t, end: null, kill: false,
        worn: new Map(), enchants: new Map() });
      if (fights) fights.begin(raid.pulls.at(-1), t);
      if (replays) replays.begin(raid.pulls.at(-1));
    } else if (kind === 3) {
      // One pull can start in a stretch the log lacks, and another end in one.
      if (!pull || pull.enc !== +f[1]) return;
      pull.kill = f[5] === '1';
      if (pull.cut) return;
      pull.end = t;
      if (fights) fights.end(t);
    } else if (kind === 4) {
      if (pull) readCombatant(line, f[1], pull, raid);
      if (pull && fights && raid.names[f[1]]) {
        fights.worn(raid.names[f[1]], pull.worn.get(f[1]), (guid) => raid.names[guid] || guid, t, WDW.gearIn(line), { agility: +f[4] || 0, crit: +fields(line, start, 12)[11] || 0 });
      }
    } else if (kind === 6) {
      if (f[1] === f[5] && WDW.SPELLS[f[9]]) raid.faded.push({ at: t, guid: f[1], spell: +f[9] });
    } else if (f[9] !== '1') {
      // The last field marks one only playing dead.
      raid.deaths.push({ at: t, guid: f[5] });
    }
  };
  return reader;
};

// When the first line of a File was written, or null if it isn't a combat log.
WDW.logStart = async function (file) {
  for (const line of (await file.slice(0, 65536).text()).split('\n')) {
    const gap = line.indexOf('  '), at = gap > 0 ? logTime(line.slice(0, gap)) : null;
    if (at !== null) return at;
  }
  return null;
};

// Read a File a piece at a time, so a big log neither fills memory nor freezes
// the page. `onProgress` gets 0 to 1.
WDW.readLogFile = async function (file, reader, onProgress) {
  const stream = file.stream().getReader();
  const decoder = new TextDecoder();
  let rest = '', done = 0;
  for (;;) {
    const piece = await stream.read();
    if (piece.done) break;
    done += piece.value.length;
    const lines = (rest + decoder.decode(piece.value, { stream: true })).split('\n');
    rest = lines.pop();
    for (const line of lines) reader.line(line);
    onProgress(done / file.size);
  }
  reader.line(rest);
  reader.done();
};

// ---------------------------------------------------------------------------
// Sorting uses into fights
// ---------------------------------------------------------------------------

const add = (uses, who, id, count) => {
  const mine = uses[who] = uses[who] || {};
  mine[id] = (mine[id] || 0) + count;
};

// The fewest chilies that explain the procs, as casts at the first proc of each: a
// new one once the last has run out, or its eater has died since.
function chilies(raid) {
  const last = new Map(), casts = [];
  for (const { at, guid } of [...raid.chiliProcs].sort((a, b) => a.at - b.at)) {
    const ate = last.get(guid);
    if (ate !== undefined && at - ate <= CHILI_SECONDS
      && !raid.deaths.some((d) => d.guid === guid && d.at > ate && d.at < at)) continue;
    last.set(guid, at);
    casts.push({ at, guid, spell: CHILI_EAT });
  }
  return casts;
}

// How long a buff lasts at most, for the ones under an hour.
const BUFF_SECONDS = { 17038: 1800, 25804: 900, 25722: 900, 5665: 600, 16323: 1800, 16329: 1800,
  11364: 180, 1252558: 300, 1252559: 300,
  // Food: what WhoDoesWhat has seen in game, the longer where it saw both.
  1248406: 1800, 1248420: 1800, 1248422: 1800, 1248421: 900, 1249519: 900, 1249520: 900, 1249523: 900, 1249926: 900, 1249927: 900,
  1294007: 900, 1225778: 900, 1225779: 900, 1225780: 900, 18125: 600, 18141: 600, 25661: 900 };
const FLASK_SECONDS = WDW.FLASK_SECONDS = 7200, WEAPON_SECONDS = 1800;

// What must have been used unseen, mostly between fights in a report: a buff
// or weapon stone on at a pull, or ending in a fight, was put on again if the last one
// known had run out, died with its wearer or was missing at a pull since. Each counts
// from when it turned up, so this is the fewest that explain what was worn.
function betweenFights(raid) {
  const found = [];
  const casts = new Map();
  for (const c of raid.casts) {
    const key = c.guid + ' ' + c.spell;
    if (!casts.has(key)) casts.set(key, []);
    casts.get(key).push(c.at);
  }
  // Some buffs never make it into the lists taken at a pull, so not being on one
  // says something only about those that do.
  const listed = new Set(raid.pulls.flatMap((p) => [...p.worn].flatMap(([guid, auras]) =>
    auras.map((a) => guid + ' ' + a[1]))));
  // `spell` was on `guid` at `at`; `gone` says it ended right then.
  const known = new Map();
  const faded = (guid, spell, from, to) => raid.faded.some((e) => e.guid === guid && e.spell === spell && e.at > from && e.at < to);
  // Could the log have missed one drunk at `since` running out before `at`, for not running then?
  const missed = (since, at, seconds) => {
    const off = raid.holes.filter(([from, to]) => to > since && from < at);
    return off.some(([, to]) => to > since + seconds)
      && at - since - off.reduce((sum, [from, to]) => sum + to - from, 0) > seconds + 5;
  };
  const lasting = (spell) => ((WDW.SPELLS[spell] || [])[3] === 'f' ? FLASK_SECONDS : BUFF_SECONDS[spell] || 3600);
  const wasOn = (at, guid, spell, seconds, survives, count, gone) => {
    const key = guid + ' ' + spell, last = known.get(key) || { at: -Infinity, seen: -Infinity, gone: -Infinity };
    let since = Math.max(last.at, ...(casts.get(key) || []).filter((t) => t <= at && t > last.gone));
    const missing = listed.has(key) && raid.pulls.some((p) =>
      p.at > Math.max(since, last.seen) && p.at < at && p.worn.has(guid));
    const died = !survives && raid.deaths.some((d) => d.guid === guid && d.at > since && d.at < at - 1);
    // A buff's clock stops while its wearer is logged out. A log file shows it run out, so
    // one seen drunk there and never seen to fade is still that one, however late it is.
    const over = at - since > seconds + 5 && (raid.gaps || !(casts.get(key) || []).includes(since) || faded(guid, spell, since, at) || missed(since, at, seconds));
    if (since === -Infinity || over || missing || died) {
      since = at;
      found.push({ at, guid, spell, count });
    }
    known.set(key, gone ? { at: -Infinity, seen: at, gone: at } : { ...last, at: since, seen: at });
  };
  const buff = (at, guid, spell, gone) => {
    const kind = (WDW.SPELLS[spell] || [])[3];
    if (kind === 'f') wasOn(at, guid, spell, FLASK_SECONDS, true, 1, gone);
    else if (kind === 'b') wasOn(at, guid, spell, BUFF_SECONDS[spell] || 3600, false, 1, gone);
  };
  const steps = [...raid.ended.filter((e) => !(casts.get(e.guid + ' ' + e.spell) || []).some((t) => Math.abs(t - e.at) < 0.5))
    .map((e) => [e.at, () => buff(e.at, e.guid, e.spell, true)]),
  // Fading in a log file with nobody having seen it before, as the buffs missing from the
  // pulls' lists do: on since before the log.
  ...raid.faded.filter((e) => raid.pulls.length && e.at > raid.pulls[0].at).map((e) => [e.at, () => {
    const key = e.guid + ' ' + e.spell;
    if (listed.has(key)) return;
    const drunk = (casts.get(key) || []).filter((t) => t < e.at - 0.5), since = drunk.at(-1);
    // Or it was drunk while the log wasn't running, the last one having run out by then.
    if (drunk.length ? raid.holes.some(([from]) => from > since && from < e.at) && (faded(e.guid, e.spell, since, e.at) || missed(since, e.at, lasting(e.spell)))
      : !known.has(key)) buff(e.at, e.guid, e.spell, true);
  }]),
  ...raid.pulls.map((pull) => [pull.at, () => {
    for (const [wearer, auras] of pull.worn) {
      for (const spell of new Set(auras.filter(([by]) => by === wearer).map((a) => a[1]))) buff(pull.at, wearer, spell, false);
    }
    for (const [guid, ids] of pull.enchants) for (const id of new Set(ids)) {
      const spell = WDW.ENCHANTS[id];
      if (spell) wasOn(pull.at, guid, spell, WEAPON_SECONDS, true, ids.filter((x) => x === id).length, false);
    }
  }])].sort((a, b) => a[0] - b[0]);
  for (const [, look] of steps) look();
  return found;
}

// The flasks brought into the raid half used: { at, guid, spell, seconds }, `at` as in
// betweenFights and `seconds` how long each ran in the raid, from `from` on. Only one seen to run
// out says how much was left of it, sooner after the start than a whole flask lasts. One
// replaced early, or on to the end, isn't here. Time logged out can't be told from time out of
// sight, so it counts as used.
function carriedFlasks(raid, found, from) {
  const isFlask = (spell) => (WDW.SPELLS[spell] || [])[3] === 'f';
  const first = Math.max(from, raid.fights ? Math.min(...raid.fights.map(([start]) => start)) : raid.first);
  const out = [], seen = new Set();
  for (const f of found) {
    if (!isFlask(f.spell) || seen.has(f.guid)) continue;
    seen.add(f.guid);
    const end = [...raid.faded, ...raid.ended].filter((e) => e.guid === f.guid && e.spell === f.spell && e.at >= f.at)
      .reduce((least, e) => Math.min(least, e.at), Infinity);
    const seconds = Math.ceil(end - first);
    if (seconds <= 0 || seconds >= FLASK_SECONDS) continue;
    // Another drunk by then would have ended it, in Warcraft Logs a moment either way.
    if (raid.casts.some((c) => c.guid === f.guid && isFlask(c.spell) && c.at <= end + 2)) continue;
    out.push({ ...f, seconds });
  }
  return out;
}

// The raid cut at its bosses, in order: [{ pulls, from, to, start, end }], one stretch
// for the pulls in a row on one boss, with the trash on the way to it, and one with no
// pulls each for the trash before the first boss and after the last. `from` and `to` are
// for pile(), leaving nothing out between two stretches; `start` and `end` are for people.
WDW.stretches = function (raid) {
  const bosses = [];
  for (const p of raid.pulls) {
    const last = bosses[bosses.length - 1];
    if (last && last[0].enc === p.enc && last[0].boss === p.boss) last.push(p); else bosses.push([p]);
  }
  const out = [];
  let from = -Infinity;
  const cut = (pulls, start, end, to) => { out.push({ pulls, from, to, start, end }); from = to; };
  const pulled = raid.pulls[0].at;
  if (pulled - PREPULL_SECONDS > raid.first) cut([], raid.first, pulled, pulled - PREPULL_SECONDS);
  let end;
  for (const pulls of bosses) {
    const last = pulls[pulls.length - 1];
    end = last.end ?? last.at;
    cut(pulls, pulls[0].at, end, end);
  }
  if (raid.last > end) cut([], end, raid.last, Infinity); else out[out.length - 1].to = Infinity;
  return out;
};

// `from` and `to` keep only what was used between them, if given. The whole raid is still
// what decides how much that was: a flask from before `from` isn't counted again.
// The buffs deaths took: [{ at, guid, spell }]. A death takes every consumable buff but flasks
// and the slaying potions, unless it had run out, or lasts an hour and had under five
// minutes left. ConsumeLedger.lua's rule, bar that a log also says when each was put on.
const LONG_SECONDS = 3600, NEARLY_OVER_SECONDS = 300;
function deathLosses(raid) {
  const lost = [], on = new Map();
  const buffs = (guid) => { if (!on.has(guid)) on.set(guid, new Map()); return on.get(guid); };
  const listed = new Set(raid.pulls.flatMap((p) => [...p.worn].flatMap(([guid, auras]) =>
    auras.map((a) => guid + ' ' + a[1]))));
  const steps = [
    ...[...raid.casts, ...chilies(raid)].filter((c) => WDW.losable(c.spell)).map((c) => [c.at, 0, () => {
      const lasts = BUFF_SECONDS[c.spell] || (c.spell === CHILI_EAT ? CHILI_SECONDS : LONG_SECONDS);
      buffs(c.guid).set(c.spell, { ends: c.at + lasts, counts: c.at + lasts - (lasts >= LONG_SECONDS ? NEARLY_OVER_SECONDS : 0) });
    }]),
    // A death's buffs end a moment before it, in Warcraft Logs above all.
    ...raid.ended.filter((e) => !raid.deaths.some((d) => d.guid === e.guid && Math.abs(d.at - e.at) < 2))
      .map((e) => [e.at, 2, () => buffs(e.guid).delete(e.spell)]),
    ...raid.pulls.map((p) => [p.at, 1, () => {
      for (const [guid, auras] of p.worn) {
        const was = buffs(guid), now = new Map();
        // One put on out of sight, or by someone else, has no end to be read.
        for (const [, spell] of auras) if (WDW.losable(spell)) {
          // Food never is, so it can have been eaten just now at the latest.
          if (WDW.FOOD.includes(spell)) { const ends = p.at + BUFF_SECONDS[spell]; now.set(spell, { ends, counts: ends }); continue; }
          now.set(spell, was.has(spell) && was.get(spell).ends > p.at ? was.get(spell) : { ends: Infinity, counts: Infinity });
        }
        for (const [spell, buff] of was) if (!listed.has(guid + ' ' + spell) && buff.ends > p.at) now.set(spell, buff);
        on.set(guid, now);
      }
    }]),
    ...raid.deaths.map((d) => [d.at, 1.5, () => {
      for (const [spell, buff] of buffs(d.guid)) if (d.at <= buff.counts) lost.push({ at: d.at, guid: d.guid, spell });
      on.delete(d.guid);
    }]),
  ].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, , step] of steps) step();
  return lost;
}

// Which spec each raider was, with bears told from cats.
function specsOf(raid) {
  const specs = { ...raid.specs };
  for (const guid in specs) if (specs[guid] === 'Feral') {
    const cast = (list) => raid.casts.filter((c) => c.guid === guid && list.includes(c.spell)).length;
    if (cast(WDW.BEAR) > cast(WDW.CAT)) specs[guid] = 'Guardian';
  }
  return specs;
}

// `uses` is { [name] = { [spell] = count } }, and so is `lost`, the buffs deaths took. `worn` is the buffs people had on at a
// pull that were never seen cast, `enchants` their weapons' temporary enchants at
// their first pull, and `early` what they cast before it. `carried` is { [name] = { [spell] =
// seconds } }, the flasks among `trash` that were part used before the raid (carriedFlasks).
WDW.pile = function (raid, from = -Infinity, to = Infinity) {
  const { names, pulls } = raid;
  const within = (at) => at >= from && at < to;
  const group = new Set(pulls.flatMap((p) => [...p.worn.keys()]));
  const out = { zone: raid.zone, codes: raid.codes, trash: {}, worn: {}, early: {}, enchants: {}, lost: {}, carried: {}, classes: {}, specs: {},
    pulls: [] };
  // How it ended counts in the grades (sheets.js).
  for (const p of pulls) if (p.detail) p.detail.kill = p.kill;
  // Talents can be swapped between pulls.
  for (const p of pulls) if (p.detail) p.detail.spec = Object.fromEntries([...p.specs || []].filter(([guid, spec]) => names[guid] && spec).map(([guid, spec]) => [names[guid], spec]));
  WDW.findLacks(pulls);
  const kept = pulls.map((p) => within(p.at) && { enc: p.enc, boss: p.boss, at: Math.floor(p.at), kill: p.kill, seconds: p.end === undefined ? null : p.end - p.at, uses: {}, lost: {}, detail: p.detail, replay: p.replay });
  out.pulls = kept.filter(Boolean);
  const specs = specsOf(raid);
  for (const guid of group) {
    if (names[guid] && raid.classes[guid]) out.classes[names[guid]] = raid.classes[guid];
    if (names[guid] && specs[guid]) out.specs[names[guid]] = specs[guid];
  }
  const firstCast = new Map();
  for (const c of [...raid.casts, ...chilies(raid)]) {
    if (!group.has(c.guid) || !names[c.guid]) continue;
    const key = c.guid + ' ' + c.spell;
    if (!firstCast.has(key)) firstCast.set(key, c.at);
    const i = pulls.findIndex((p) => p.at - PREPULL_SECONDS <= c.at && c.at <= (p.end ?? p.at));
    if (i < 0 ? within(c.at) : kept[i]) add(i < 0 ? out.trash : kept[i].uses, names[c.guid], c.spell, 1);
  }
  for (const l of deathLosses(raid)) {
    if (!group.has(l.guid) || !names[l.guid]) continue;
    const i = pulls.findIndex((p) => p.at <= l.at && l.at <= (p.end ?? p.at) + 1);
    if (i < 0 ? within(l.at) : kept[i]) add(i < 0 ? out.lost : kept[i].lost, names[l.guid], l.spell, 1);
  }
  // Known consumables are settled here; the rest is below. A log file misses what was
  // used out of its owner's sight, so its buffs are checked too, but every stone and
  // oil it lacks is one from before it started.
  const settled = (spell) => WDW.SPELLS[spell] && (raid.gaps || WDW.SPELLS[spell][3] !== 'w');
  const found = betweenFights(raid);
  for (const f of carriedFlasks(raid, found, from)) {
    if (names[f.guid] && within(f.at)) add(out.carried, names[f.guid], f.spell, f.seconds);
  }
  for (const f of found) {
    if (names[f.guid] && settled(f.spell) && within(f.at)) add(out.trash, names[f.guid], f.spell, f.count);
  }
  // Buffs worn at a pull and not seen cast before it. One never seen cast counts
  // again whenever it is back after a gap or a death.
  const lastWorn = new Map();
  pulls.forEach((pull, i) => {
    const worn = kept[i] ? out.worn : {};
    for (const [wearer, auras] of pull.worn) for (const [caster, spell] of auras) {
      const name = names[caster];
      if (!group.has(caster) || !name || (settled(spell) && caster === wearer)) continue;
      const key = wearer + ' ' + caster + ' ' + spell;
      const cast = firstCast.get(caster + ' ' + spell), last = lastWorn.get(key);
      if (cast !== undefined) {
        if (cast <= pull.at || caster !== wearer || last !== undefined) continue;
        add(worn, name, spell, 1);
      } else if (last === undefined || last !== i - 1 || raid.deaths.some((d) =>
        d.guid === wearer && d.at > pulls[last].at && d.at < pull.at)) {
        add(worn, name, spell, 1);
      }
      lastWorn.set(key, i);
    }
  });
  // Weapon enchants at each raider's first pull, and what they cast before it.
  const firstPull = new Map();
  for (const pull of pulls) for (const [guid, ids] of pull.enchants) {
    if (firstPull.has(guid) || !names[guid]) continue;
    firstPull.set(guid, pull.at);
    if (within(pull.at)) for (const id of ids) if (!settled(WDW.ENCHANTS[id])) add(out.enchants, names[guid], id, 1);
  }
  for (const c of raid.casts) {
    if (firstPull.has(c.guid) && within(firstPull.get(c.guid)) && c.at < firstPull.get(c.guid)) add(out.early, names[c.guid], c.spell, 1);
  }
  return out;
};

// ---------------------------------------------------------------------------
// Consumables only, for this page
// ---------------------------------------------------------------------------

// { pulls: [{ boss, kill, uses, lost }], trash, trashLost, all }, `uses` now { [name] = { [spell] = count } }
// holding nothing but consumables.
WDW.tally = function (piled) {
  const all = {};
  const take = (into, uses, isWorn) => {
    for (const who in uses) for (const spell in uses[who]) {
      const item = WDW.SPELLS[spell];
      if (!item) continue;
      // A flask outlives a death, so one worn all night is one flask.
      const count = isWorn && item[3] === 'f' ? 1 : uses[who][spell];
      add(into, who, spell, count);
      add(all, who, spell, count);
    }
    return into;
  };
  const trash = take({}, piled.trash);
  take(trash, piled.worn, true);
  // Stones and oils put on before the log started.
  for (const who in piled.enchants) for (const enchant in piled.enchants[who]) {
    const spell = WDW.ENCHANTS[enchant];
    const more = spell && piled.enchants[who][enchant] - ((piled.early[who] || {})[spell] || 0);
    if (more > 0) take(trash, { [who]: { [spell]: more } });
  }
  return { trash, trashLost: piled.lost, all, carried: piled.carried, pulls: piled.pulls.map((p) =>
    ({ enc: p.enc, boss: p.boss, at: p.at, kill: p.kill, seconds: p.seconds, uses: take({}, p.uses), lost: p.lost, detail: p.detail })) };
};

// ---------------------------------------------------------------------------
// The text to paste into WhoDoesWhat
// ---------------------------------------------------------------------------

// One line each, tab between fields; ConsumeLedger.lua's ReadImport takes it apart.
//   WDW 1
//   N name name ...           everyone, by number from here on
//   R zone source             a raid, and what follows belongs to it. The source is
//                             source=log, or source=wcl:CODE,CODE for Warcraft Logs reports
//   A name guild icon        what the visitor calls it (withLabel), if anything
//   P encounter time boss uses kill lost   a pull, kill being 1 or 0
//   T / W / E / X / L uses    trash, worn, early, enchants, lost to deaths outside pulls
//   C 1:Druid:Guardian;2:...  classes and specs, either empty if unknown
//   END
// where uses is "1:17531=3,2367=1;2:..." for raider 1, then 2.
WDW.importLines = function (piles) {
  const numbers = new Map();
  const number = (who) => {
    if (!numbers.has(who)) numbers.set(who, numbers.size + 1);
    return numbers.get(who);
  };
  const write = (uses) => Object.keys(uses).map((who) =>
    number(who) + ':' + Object.entries(uses[who]).map(([id, n]) => id + '=' + n).join(',')).join(';');
  const lines = [];
  for (const p of piles) {
    lines.push(`R\t${p.zone}\tsource=${p.codes ? 'wcl:' + p.codes.join(',') : 'log'}`);
    for (const pull of p.pulls) lines.push(`P\t${pull.enc}\t${pull.at}\t${pull.boss}\t${write(pull.uses)}\t${pull.kill ? 1 : 0}\t${write(pull.lost)}`);
    lines.push('T\t' + write(p.trash), 'W\t' + write(p.worn), 'E\t' + write(p.early), 'X\t' + write(p.enchants), 'L\t' + write(p.lost), 'F\t' + write(p.carried),
      'C\t' + Object.keys(p.classes).map((who) => `${number(who)}:${p.classes[who]}:${p.specs[who] || ''}`).join(';'));
  }
  return ['WDW\t1', ['N', ...numbers.keys()].join('\t'), ...lines, 'END'].join('\n');
};

// LibDeflate's EncodeForPrint: six bits a character, lowest first.
const PRINT = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789()';
function encodeForPrint(bytes) {
  const out = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const left = Math.min(3, bytes.length - i);
    let n = bytes[i] | (bytes[i + 1] || 0) << 8 | (bytes[i + 2] || 0) << 16;
    for (let c = 0; c <= left; c++) { out.push(PRINT[n & 63]); n >>= 6; }
  }
  return out.join('');
}

function decodeForPrint(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 4) {
    const four = text.slice(i, i + 4);
    let n = 0;
    for (let c = 0; c < four.length; c++) n |= PRINT.indexOf(four[c]) << 6 * c;
    for (let b = 0; b < four.length - 1; b++) out.push(n >> 8 * b & 255);
  }
  return new Uint8Array(out);
}

// Text as LibDeflate's DecodeForPrint and DecompressDeflate read it, and back.
WDW.packText = async (text) => encodeForPrint(await WDW.through(new TextEncoder().encode(text), new CompressionStream('deflate-raw')));
WDW.unpackText = async (packed) => new TextDecoder().decode(await WDW.through(decodeForPrint(packed), new DecompressionStream('deflate-raw')));

// ingame.js adds the grades, enchants and stats as the raid is exported.
const PREFIX = '!WDW1!';
WDW.encodeLines = async (text) => PREFIX + await WDW.packText(text);
WDW.decodeLines = (text) => WDW.unpackText(text.slice(PREFIX.length));
// `text`, one raid's, with the name, guild and icon in `label` for the addon to take over, if
// it has any: A name guild icon, right after its R line. The guild is "=Name", or "pug".
WDW.withLabel = async function (text, label) {
  if (!text || !Object.keys(label).length) return text;
  const { name = '', guild, icon = '' } = label;
  return WDW.encodeLines((await WDW.decodeLines(text)).replace(/^R\t.*$/m, (line) => `${line}\nA\t${name}\t${guild === undefined ? '' : guild ? '=' + guild : 'pug'}\t${icon}`));
};
WDW.encode = (piles) => WDW.encodeLines(WDW.importLines(piles));
})(globalThis.WDW = globalThis.WDW || {});
