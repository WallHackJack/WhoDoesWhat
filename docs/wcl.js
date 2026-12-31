// A Warcraft Logs report, read through its v2 API with the visitor's own sign-in.
//
// The visitor makes an API client of their own on Warcraft Logs, marked public, and
// this page keeps only its ID (localStorage). Signing in is OAuth's PKCE flow, made
// for pages with no server: there is no secret, and the token it gives stays in this
// tab (sessionStorage). Nothing goes anywhere but warcraftlogs.com, which the
// Content-Security-Policy in index.html enforces.
(function (WDW) {
'use strict';

const CLIENT = 'wdw.wcl.client', TOKEN = 'wdw.wcl.token.', PENDING = 'wdw.wcl.pending', WORKS = 'wdw.wcl.works';
const PAGE_LIMIT = 10000;

// The address Warcraft Logs sends you back to, which the client has to name exactly.
WDW.redirectUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
WDW.clientId = () => localStorage.getItem(CLIENT) || '';
// A sign-in belongs to the client it was made with, so it goes with it.
WDW.setClientId = function (id) {
  if (id !== WDW.clientId()) for (const key of Object.keys(sessionStorage)) if (key.startsWith(TOKEN)) sessionStorage.removeItem(key);
  if (id) localStorage.setItem(CLIENT, id); else localStorage.removeItem(CLIENT);
  localStorage.removeItem(WORKS);
};
// Only a sign-in shows whether an ID is any good: 'yes' once one went through, 'no' once Warcraft
// Logs turned it down, and nothing until then, when it gets the benefit of the doubt.
const judge = (works) => localStorage.setItem(WORKS, works ? 'yes' : 'no');
WDW.isRefused = () => !!WDW.clientId() && localStorage.getItem(WORKS) === 'no';
WDW.isLinked = () => !!WDW.clientId() && !WDW.isRefused();

// { host, codes } out of one or more report links, or null. Each game version is its
// own host (forever, fresh, www) with its own sign-in, so the first link picks it.
WDW.parseReport = function (text) {
  // Links pasted one a line can arrive with nothing left between them.
  const found = [...text.replace(/https?:/g, ' $&').matchAll(/(?<![\w.-])([a-z]+)\.warcraftlogs\.com\/reports\/((?:a:)?[A-Za-z0-9]{16})(?![A-Za-z0-9])/g)];
  const mine = found.filter((m) => m[1] === found[0][1]);
  return found.length ? { host: found[0][1], codes: [...new Set(mine.map((m) => m[2]))] } : null;
};

const base = (host) => `https://${host}.warcraftlogs.com`;

function token(host) {
  const saved = JSON.parse(sessionStorage.getItem(TOKEN + host) || 'null');
  return saved && saved.until > Date.now() + 60000 ? saved.token : null;
}
WDW.signedIn = (host) => !!token(host);

const base64Url = (bytes) => btoa(String.fromCharCode(...bytes))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = () => base64Url(crypto.getRandomValues(new Uint8Array(48)));

// Leaves for Warcraft Logs' sign-in; finishSignIn picks up when it comes back.
WDW.signIn = async function (report) {
  const verifier = random(), state = random();
  sessionStorage.setItem(PENDING, JSON.stringify({ ...report, verifier, state }));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  location.assign(base(report.host) + '/oauth/authorize?' + new URLSearchParams({
    client_id: WDW.clientId(), response_type: 'code', redirect_uri: WDW.redirectUrl(),
    code_challenge: base64Url(new Uint8Array(digest)), code_challenge_method: 'S256', state,
  }));
};

// What somebody left to sign in for, until finishSignIn: { host, codes, back }, `back` saying
// whether Warcraft Logs sent them here again. Null if nothing.
WDW.pendingReport = function () {
  const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null'), query = new URLSearchParams(location.search);
  return pending && { host: pending.host, codes: pending.codes, back: query.has('code') || query.has('error') };
};
// Gave up on the sign-in. Warcraft Logs shows an ID it doesn't know an error and sends nobody back,
// so one that never worked is taken for wrong.
WDW.dropPending = function () {
  sessionStorage.removeItem(PENDING);
  if (localStorage.getItem(WORKS) !== 'yes') judge(false);
};

// Back from the sign-in: the report that was being opened, or null if this is an
// ordinary visit.
WDW.finishSignIn = async function () {
  const query = new URLSearchParams(location.search);
  if (!query.has('code') && !query.has('error')) return null;
  history.replaceState(null, '', WDW.redirectUrl());
  const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
  sessionStorage.removeItem(PENDING);
  if (/client/.test(query.get('error'))) judge(false);
  if (query.has('error')) throw new Error('Warcraft Logs did not sign you in: ' + query.get('error'));
  if (!pending || query.get('state') !== pending.state) {
    throw new Error('That sign-in did not start in this tab. Please try again.');
  }
  const answer = await fetch(base(pending.host) + '/oauth/token', { method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: WDW.clientId(),
      code: query.get('code'), redirect_uri: WDW.redirectUrl(), code_verifier: pending.verifier }) });
  const got = await answer.json().catch(() => ({}));
  if (!got.access_token) {
    if (answer.status >= 400 && answer.status < 500) judge(false);
    throw new Error('Warcraft Logs refused the sign-in. Check that the client ID is right and that '
      + 'the client was made with "Public Client" ticked.');
  }
  judge(true);
  sessionStorage.setItem(TOKEN + pending.host, JSON.stringify({
    token: got.access_token, until: Date.now() + (got.expires_in || 3600) * 1000 }));
  return { host: pending.host, codes: pending.codes, again: pending.again };
};

// An error that every other report would run into as well.
const stopping = (message) => Object.assign(new Error(message), { stops: true });

// Forever signs in on its own host, but its API has been seen both there and on www,
// so whichever answers is used.
async function ask(report, query, variables) {
  let refused = '';
  for (const host of report.api ? [report.api] : [...new Set([report.host, 'www'])]) {
    const answer = await fetch(base(host) + '/api/v2/user', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json',
        Authorization: 'Bearer ' + token(report.host) },
      body: JSON.stringify({ query, variables: { code: report.code, ...variables } }) });
    if (answer.status === 429) {
      throw stopping('Your Warcraft Logs client has used up its requests for this hour. Try again later.');
    }
    const got = await answer.json().catch(() => ({}));
    if (answer.ok && (got.data || got.errors)) {
      if (got.errors) throw new Error('Warcraft Logs said: ' + got.errors[0].message);
      report.api = host;
      if (!got.data.reportData.report) throw new Error('Warcraft Logs has no such report, or it is private.');
      return got.data.reportData.report;
    }
    refused = got.error || got.message || refused || 'error ' + answer.status;
  }
  if (/opted into/i.test(refused)) {
    throw stopping(`Warcraft Logs wants your client switched to its new limits first: open `
      + `${report.host}.warcraftlogs.com/profile, find the Web API section and press "Use New Limits".`);
  }
  sessionStorage.removeItem(TOKEN + report.host);
  throw stopping(`Warcraft Logs would not answer (${refused}). Press the button to sign in again.`);
}

const REPORT = `query($code: String!) { reportData { report(code: $code) {
  title startTime endTime zone { name } guild { name }
  fights { id encounterID originalEncounterID name kill startTime endTime friendlyPlayers gameZone { id name } }
  masterData { gameVersion actors { id gameID name server type subType icon petOwner } abilities { gameID name } }
} } }`;
const EVENTS = `query($code: String!, $type: EventDataType!, $from: Float!, $to: Float!, $filter: String, $fights: [Int], $resources: Boolean) {
  reportData { report(code: $code) {
    events(dataType: $type, startTime: $from, endTime: $to, filterExpression: $filter, fightIDs: $fights, includeResources: $resources,
      limit: ${PAGE_LIMIT}) { data nextPageTimestamp }
} } }`;

async function events(report, type, to, onEvent, onProgress, filter, more = {}) {
  for (let from = more.from || 0; from !== null && from !== undefined;) {
    const page = (await ask(report, EVENTS, { filter, ...more, type, from, to })).events;
    page.data.forEach(onEvent);
    from = page.nextPageTimestamp;
    onProgress(from ? from / to : 1);
  }
}

// A player as the combat log names them, which is what WhoDoesWhat matches on:
// "First-Last-Normal" on Forever, where Warcraft Logs writes "First Last", and
// "Name-Realm" elsewhere.
WDW.actorName = (actor, forever) =>
  (forever ? actor.name.replace(' ', '-') : actor.name) + '-' + (actor.server || '').replace(/[\s-]/g, '');

// The buffs whose ending is worth asking for.
const buffSpells = () => Object.keys(WDW.SPELLS).filter((id) => /[bf]/.test(WDW.SPELLS[id][3])).join(',');

// The reports as raids, in the shape raid.js describes, each handed to `onRaid` once none of
// the reports left can add to it. Players go by name, so two reports of one group's night make
// one raid, while two groups in the same zone stay apart, and a fight two reports both have counts once. Reports are read earliest first, and one
// that can't be read doesn't stop the others. Returns those: [{ code, error }]; if it was all of
// them, it throws instead. `onReport` gets how many are done and how many there are to read.
// `have({ pulls, people })` says whether that raid needn't be read, before any of the slow work;
// a report with nothing but such raids is left out, and `onHad` gets the codes of those.
const SAME_RAID_SECONDS = 6 * 3600;
const near = (raid, map, from, to) => raid.map === map && raid.spans.some(([a, b]) => from - b < SAME_RAID_SECONDS && a - to < SAME_RAID_SECONDS);
// How much of the smaller of two groups is in the other: 0 to 1. A guild can have several groups
// in one zone at the same time, and nobody is in two of them.
const shared = (a, b) => { const few = Math.min(a.size, b.size); return few ? [...a].filter((name) => b.has(name)).length / few : 0; };
const SAME_GROUP = 0.5;
// Whichever of `raids` a fight by `people` belongs to, if any.
const raidFor = (raids, map, from, to, people) => raids.filter((r) => near(r, map, from, to) && shared(r.people, people) >= SAME_GROUP)
  .sort((a, b) => shared(b.people, people) - shared(a.people, people))[0];
WDW.readReport = async function (reports, onProgress, onRaid, onReport = () => {}, have = null, onHad = () => {}) {
  const failed = [], left = [...reports.codes], total = left.length;
  let found = [];
  const fails = (code, error) => { console.error(error); failed.push({ code, error }); if (error.stops) for (const other of left.splice(0)) failed.push({ code: other, error }); };
  onProgress(0);
  while (left.length) {
    const code = left.shift(), report = { ...reports, code };
    try { found.push([report, await about(report)]); } catch (e) { fails(code, e); }
  }
  if (have) {
    const had = await hadIn(found, have);
    if (had.size) onHad([...had]);
    found = found.filter(([report]) => !had.has(report.code));
  }
  found.sort((a, b) => a[1].startTime - b[1].startTime);
  let open = [];
  left.push(...found.map(([report]) => report.code));
  for (const [i, [report, info]] of found.entries()) {
    if (!left.length) break;
    left.shift();
    onReport(i, found.length);
    try {
      const own = await readOne(report, info, open, (done) => onProgress((i + done) / found.length));
      for (const raid of own) {
        const same = open.find((r) => sameNight(r, raid));
        if (same) join(same, raid); else open.push(raid);
      }
    } catch (e) { fails(report.code, e); }
    const next = left.length ? found[i + 1][1].startTime / 1000 : Infinity;
    const done = open.filter((raid) => Math.max(...raid.spans.map(([, to]) => to)) + SAME_RAID_SECONDS < next);
    open = open.filter((raid) => !done.includes(raid));
    for (const raid of done) {
      raid.pulls.sort((a, b) => a.at - b.at);
      raid.casts.sort((a, b) => a.at - b.at);
      await onRaid(raid);
    }
  }
  if (failed.length === total) throw failed[0].error;
  return failed;
};
const sameNight = (r, raid) => shared(r.people, raid.people) >= SAME_GROUP && raid.spans.some(([a, b]) => near(r, raid.map, a, b));

// The codes among `found` whose raids are all there already. One that is part of a raid with
// something new in it isn't, since that raid needs all its reports.
async function hadIn(found, have) {
  const nights = [];
  for (const [report, info] of found) for (const raid of raidsIn(report, info, []).raids) {
    const same = nights.find((n) => sameNight(n, raid));
    if (same) join(same, raid); else nights.push(raid);
  }
  const wanted = new Set(), known = new Set(), fought = nights.filter((n) => n.pulls.length);
  for (const n of fought) for (const code of n.codes) (await have(n) ? known : wanted).add(code);
  for (let before = -1; before !== wanted.size;) {
    before = wanted.size;
    for (const n of fought) if (n.codes.some((code) => wanted.has(code))) for (const code of n.codes) wanted.add(code);
  }
  return new Set([...known].filter((code) => !wanted.has(code)));
}
function join(raid, more) {
  for (const key of ['names', 'classes', 'specs']) Object.assign(raid[key], more[key]);
  for (const key of ['pulls', 'casts', 'deaths', 'chiliProcs', 'ended', 'faded', 'fights', 'spans', 'codes']) for (const one of more[key]) raid[key].push(one);
  for (const name of more.people) raid.people.add(name);
  raid.guild = raid.guild || more.guild;
}

// Not every report's game may know of guilds, or say who was in a fight.
const about = (report) => ask(report, REPORT).catch((e) => {
  if (/guild|friendlyPlayers/i.test(e.message)) return ask(report, REPORT.replace(' guild { name }', '').replace(' friendlyPlayers', ''));
  throw e;
});

// One report's raids by its list of fights and people alone, without the fights `others` have.
function raidsIn(report, info, others) {
  const raids = [];
  const seconds = (ms) => (info.startTime + ms) / 1000;
  const forever = report.host === 'forever' || info.masterData.gameVersion === 7;
  const everyone = info.masterData.actors, players = everyone.filter((a) => a.type === 'Player');
  const who = new Map(players.map((a) => [a.id, WDW.actorName(a, forever)]));
  const raidOf = new Map(), pullOf = new Map(), fights = [];
  const all = new Set(who.values());
  // Boss fights first: they have the whole group, trash may have only a few of it.
  const isBoss = (f) => !!(f.encounterID || f.originalEncounterID);
  for (const f of [...info.fights.filter(isBoss), ...info.fights.filter((f) => !isBoss(f))]) {
    const map = f.gameZone ? f.gameZone.id : 0, from = seconds(f.startTime), to = seconds(f.endTime);
    const known = (f.friendlyPlayers || []).map((id) => who.get(id)).filter(Boolean), people = known.length ? new Set(known) : all;
    if (others.some((r) => r.map === map && shared(r.people, people) >= SAME_GROUP && r.fights.some(([a, b]) => from < b && a < to))) continue;
    let raid = raidFor(raids, map, from, to, people);
    if (!raid) {
      raid = WDW.newRaid(map, f.gameZone ? f.gameZone.name : (info.zone || {}).name || info.title);
      raid.gaps = true;
      raid.fights = [];
      raid.codes = [];
      raid.spans = [];
      raid.people = new Set();
      raids.push(raid);
    }
    for (const name of people) raid.people.add(name);
    raid.spans.push([from, to]);
    if (!raid.codes.includes(report.code)) raid.codes.push(report.code);
    // Whose report it is. None for one filed under a person, which may still be a guild's raid.
    raid.guild = raid.guild || (info.guild || {}).name;
    fights.push([raid, [from, to]]);
    raidOf.set(f.id, raid);
    // A pull of a few seconds is filed as trash, with its number kept aside.
    const enc = f.encounterID || f.originalEncounterID;
    if (!enc) continue;
    // Past the zones' own numbers, some games' encounters carry a prefix (251084 and
    // 301084 are both the game's 1084).
    const pull = { enc: enc % 50000, boss: NAMED[enc % 50000] || f.name, at: from, end: to,
      kill: !!f.kill, worn: new Map(), enchants: new Map() };
    pullOf.set(f.id, pull);
    raid.pulls.push(pull);
  }
  for (const [raid, fight] of fights) raid.fights.push(fight);
  for (const raid of raids) raid.pulls.sort((a, b) => a.at - b.at);
  for (const a of players) for (const raid of raids) {
    // One report can have two groups of a night.
    if (!raid.people.has(who.get(a.id)) && raids.some((r) => r !== raid && r.map === raid.map)) continue;
    raid.names[who.get(a.id)] = who.get(a.id);
    if (a.subType !== 'Unknown') raid.classes[who.get(a.id)] = a.subType;
    // "Rogue-Combat", or only the class where the spec isn't known.
    const spec = (a.icon || '').split('-')[1];
    if (spec) raid.specs[who.get(a.id)] = spec;
  }
  return { raids, raidOf, pullOf, who, everyone, seconds };
}

// Those raids with all that was done in them.
async function readOne(report, info, others, onProgress) {
  onProgress(0);
  const { raids, raidOf, pullOf, who, everyone, seconds } = raidsIn(report, info, others);
  const to = info.endTime - info.startTime;
  const share = 0.5;
  const take = (type, filter, done, put) => events(report, type, to, (e) => {
    const raid = raidOf.get(e.fight);
    if (raid) put(e, raid, seconds(e.timestamp), who.get(e.sourceID));
  }, (d) => onProgress((done[0] + (done[1] - done[0]) * d) * share), filter);
  await take('CombatantInfo', undefined, [0, 0.1], (e, raid, at, guid) => {
    const pull = pullOf.get(e.fight);
    if (!pull) return;
    pull.worn.set(guid, (e.auras || []).map((a) => [who.get(a.source), a.ability]));
    pull.enchants.set(guid, (e.gear || []).map((g) => +g.temporaryEnchant).filter(Boolean));
    // The spec by the talents, as from a log file: Warcraft Logs often leaves it out for whoever
    // changed theirs that night, and names one for the whole report. The number is the class's.
    const name = WDW.classOf(e.specID) || raid.classes[guid], spec = WDW.specOf(name, (e.talentTree || []).map((t) => [t.nodeID, t.rank]));
    if (!spec) return;
    raid.classes[guid] = name;
    raid.specs[guid] = spec;
    (pull.specs = pull.specs || new Map()).set(guid, spec);
  });
  await take('Deaths', undefined, [0.1, 0.15], (e, raid, at) => {
    if (!e.feign) raid.deaths.push({ at, guid: who.get(e.targetID) });
  });
  await take('DamageDone', `ability.id = ${WDW.CHILI_PROC}`, [0.15, 0.2], (e, raid, at, guid) => {
    if (guid) raid.chiliProcs.push({ at, guid });
  });
  await take('Buffs', `ability.id in (${buffSpells()})`, [0.2, 0.25], (e, raid, at, guid) => {
    if (e.type === 'removebuff' && guid && e.sourceID === e.targetID) raid.ended.push({ at, guid, spell: e.abilityGameID });
  });
  const between = [];
  await take('Casts', undefined, [0.25, 1], (e, raid, at, guid) => {
    if (e.type === 'cast' && e.abilityGameID !== MELEE && !pullOf.has(e.fight)) between.push([at, e]);
    if (e.type === 'cast' && guid) raid.casts.push({ at, guid, spell: e.abilityGameID });
  });
  // The insides of each boss fight. Should they fail, the consumes are still good.
  try {
    await readFights(report, info, everyone, who, pullOf, between, (d) => onProgress(share + (1 - share) * d));
  } catch (e) {
    if (e.stops) throw e;
    console.error(e);
    for (const pull of pullOf.values()) delete pull.detail;
  }
  return raids;
}

// How a blow that did nothing failed, by Warcraft Logs' hit types.
const FAILED = { 0: 'MISS', 7: 'DODGE', 8: 'PARRY', 9: 'DEFLECT', 10: 'IMMUNE', 14: 'RESIST' };
const MELEE = 1, CRITICAL = 2;
const SHIELDS = new Set(['Thorns', 'Retribution Aura', 'Fire Shield', 'Lightning Shield']);
const AURAS = { applybuff: 'APPLIED', applydebuff: 'APPLIED', refreshbuff: 'REFRESH', refreshdebuff: 'REFRESH', removebuff: 'REMOVED', removedebuff: 'REMOVED',
  applybuffstack: 'APPLIED_DOSE', applydebuffstack: 'APPLIED_DOSE', removebuffstack: 'REMOVED_DOSE', removedebuffstack: 'REMOVED_DOSE' };

// What the game calls these fights, which Warcraft Logs names after one of the bosses.
const NAMED = { 3340: 'Sylvestris and Stormwraith', 3341: 'Priestess of the Eclipse', 3342: "The Restoration of Ala'ro", 3485: 'Torment of the Sayaad' };

// Every event of the boss fights, handed to fights.js as the combat log line it came from:
// the same fields in the same places, only those fights.js looks at.
async function readFights(report, info, everyone, who, pullOf, between, onProgress) {
  const reader = WDW.fightReader(true), actors = new Map(everyone.map((a) => [a.id, a])), names = new Map(info.masterData.abilities.map((a) => [a.gameID, a.name]));
  // [guid, name] of whoever an event is by or on.
  // A creature that changed sides has two numbers there, with the same count of its kind.
  const first = new Map(), kindOf = (a) => `${a.gameID} ${a.name} ${a.petOwner}`;
  for (const a of everyone) if (a.type !== 'Player' && !first.has(kindOf(a))) first.set(kindOf(a), a.id);
  // The report numbers creatures of a kind, and a new one can get the number of one that died.
  const fell = new Map();
  const alive = (id, instance, at) => {
    const last = instance && fell.size && actors.has(id) && fell.get(`${first.get(kindOf(actors.get(id)))}.${instance}`);
    if (last && last.at && at - last.at > 3000) { last.at = 0; last.lives++; }
  };
  const unit = (id, instance) => {
    const a = actors.get(id);
    // Below 0 is nobody: the ground, a fall, a cast at nothing.
    if (!a || id < 0) return ['', 'nil'];
    if (a.type === 'Player') return ['Player-' + id, who.get(id)];
    // As the log has them, the creature's own number second to last.
    const one = `${first.get(kindOf(a))}.${a.petOwner ? 0 : instance || 0}`, last = fell.get(one);
    return [`${a.petOwner ? 'Pet' : 'Creature'}-0-0-0-0-${a.gameID || 0}-${one}${last && last.lives ? '.' + last.lives : ''}`, a.name.replace(/^zzOLD/, '')];
  };
  const line = (kind, e, rest) => {
    const [from, by] = unit(e.sourceID, e.sourceInstance), [to, on] = unit(e.targetID, e.targetInstance), f = [kind, from, by, '', '', to, on, '', ''];
    if (!kind.startsWith('SWING')) { f[9] = String(e.abilityGameID); f[10] = names.get(e.abilityGameID) || 'Spell ' + e.abilityGameID; }
    for (const at in rest) f[at] = String(rest[at]);
    return f;
  };
  // Whoever a line describes, the one who did it or the one it was done to: health, attack
  // power, what they live on and where they stand, from field `at` on as in the log.
  const about = (e, at = 12) => {
    if (e.resourceActor !== 1 && e.resourceActor !== 2) return {};
    const own = e.classResources || [], all = (what) => own.map((r) => r[what] || 0).join('|');
    return { [at]: (e.resourceActor === 1 ? unit(e.sourceID, e.sourceInstance) : unit(e.targetID, e.targetInstance))[0],
      [at + 2]: e.hitPoints, [at + 3]: e.maxHitPoints, [at + 4]: e.attackPower || 0,
      [at + 10]: own.map((r) => r.type).join('|'), [at + 11]: all('amount'), [at + 12]: all('max'), [at + 13]: all('cost'),
      ...(e.x !== undefined && { [at + 14]: e.x / 100, [at + 15]: e.y / 100 }) };
  };
  const owned = everyone.filter((a) => a.petOwner && actors.has(a.petOwner));
  const pulls = [...pullOf].filter(([, pull]) => pull.end - pull.at > 5), done = new Set();
  for (const [id, pull] of pulls) {
    const fight = info.fights.find((f) => f.id === id), stop = fight.endTime + 1, at = (e) => (info.startTime + e.timestamp) / 1000;
    // What was pressed on the way here may still be on cooldown.
    while (between.length && between[0][0] < pull.at) { const [when, e] = between.shift(); reader.fields(line('SPELL_CAST_SUCCESS', e), when); }
    reader.begin(pull, pull.at);
    for (const pet of owned) reader.fields(line('SPELL_SUMMON', { sourceID: pet.petOwner, targetID: pet.id, abilityGameID: 0 }), pull.at);
    fell.clear();
    await events(report, 'All', stop, (e) => {
      // Only what the living do: what a totem or a spell left goes on for a while.
      if (e.type === 'summon' || (e.type === 'damage' && !e.tick)) alive(e.targetID, e.targetInstance, e.timestamp);
      if (e.type === 'cast' || e.type === 'begincast') alive(e.sourceID, e.sourceInstance, e.timestamp);
      const out = event(e);
      if (!out) return;
      // The log has a white hit a second time, with how the one it hit stands after it.
      if (out[0] === 'SWING_DAMAGE') reader.fields(line('SWING_DAMAGE_LANDED', e, about(e, 9)), at(e));
      reader.fields(out, at(e));
    }, (d) => onProgress((done.size + (d && 0.5)) / pulls.length), undefined, { fights: [id], resources: true, from: fight.startTime });
    done.add(id);
    onProgress(done.size / pulls.length);
    reader.end(pull.end);
  }

  function event(e) {
    const spell = e.abilityGameID;
    if (e.type === 'combatantinfo') {
      const name = who.get(e.sourceID), worn = e.auras || [];
      for (const a of worn) if (a.name && !names.has(a.ability)) names.set(a.ability, a.name);
      reader.worn(name, worn.map((a) => [a.source, a.ability]), (by) => unit(by)[1], (info.startTime + e.timestamp) / 1000,
        (e.gear || []).map((g) => [g.id || 0, g.itemLevel || 0, +g.permanentEnchant || 0, +g.temporaryEnchant || 0]), { agility: e.agility || 0, crit: e.critMelee || 0 });
      // A potion still working was drunk just before.
      for (const a of worn) if (WDW.potionSpells.includes(a.ability) && !WDW.SPELLS[a.ability][3]) reader.before(name, a.ability, 5);
      return null;
    }
    if (AURAS[e.type]) return line('SPELL_AURA_' + AURAS[e.type], e, { 13: e.stack || 0 });
    if (e.type === 'begincast') return line('SPELL_CAST_START', e);
    if (e.type === 'cast') {
      // Every white swing is a cast there as well, those whose damage the report lacks included.
      return line(spell === MELEE ? 'SWING_SEEN' : 'SPELL_CAST_SUCCESS', e, about(e));
    }
    if (e.type === 'damage') {
      const swing = spell === MELEE, base = swing ? 28 : 31, absorbed = e.absorbed || 0, amount = e.amount + (e.overkill || 0);
      if (!amount) {
        // Ticks and shields that did nothing aren't blows that missed.
        if (e.tick || SHIELDS.has(names.get(spell))) return null;
        // The log calls a blow that was all absorbed a miss as well.
        const how = absorbed ? 'ABSORB' : FAILED[e.hitType];
        return how ? line(swing ? 'SWING_MISSED' : 'SPELL_MISSED', e, { [swing ? 9 : 12]: how }) : null;
      }
      return line(swing ? 'SWING_DAMAGE' : e.tick ? 'SPELL_PERIODIC_DAMAGE' : 'SPELL_DAMAGE', e, { ...(swing ? {} : about(e)), [base]: amount, [base + 6]: absorbed, [base + 7]: e.hitType === CRITICAL ? 1 : 0 });
    }
    if (e.type === 'heal') return line(e.tick ? 'SPELL_PERIODIC_HEAL' : 'SPELL_HEAL', e, { ...about(e), 31: e.amount + (e.overheal || 0), 33: e.overheal || 0, 35: e.hitType === CRITICAL ? 1 : 0 });
    // By whoever put the shield up, on whom it held, with the blow it took beside it.
    if (e.type === 'absorbed') {
      const [guid, name] = unit(e.sourceID, e.sourceInstance);
      return line('SPELL_ABSORBED', { ...e, sourceID: e.attackerID, sourceInstance: e.attackerInstance, abilityGameID: e.extraAbilityGameID }, { 12: guid, 13: name, 16: spell, 17: names.get(spell) || 'Spell ' + spell, 19: e.amount || 0, 20: 0, 21: 0 });
    }
    if (e.type === 'resourcechange') return line('SPELL_ENERGIZE', e, { ...about(e), 31: e.resourceChange - (e.waste || 0), 32: e.waste || 0, 33: e.resourceChangeType });
    if (e.type === 'interrupt' || e.type === 'dispel') return line('SPELL_' + e.type.toUpperCase(), e, { 13: names.get(e.extraAbilityGameID) || '' });
    if (e.type === 'summon') return line('SPELL_SUMMON', e);
    if (e.type === 'instakill') return line('SPELL_INSTAKILL', e);
    if (e.type === 'death') {
      const out = line('UNIT_DIED', e, { 9: e.feign ? 1 : 0 }), a = actors.get(e.targetID);
      if (e.targetInstance && a && a.type !== 'Player' && !a.petOwner) {
        const one = `${first.get(kindOf(a))}.${e.targetInstance}`;
        fell.set(one, { lives: 0, ...fell.get(one), at: e.timestamp });
      }
      return out;
    }
    return null;
  }
}
})(globalThis.WDW = globalThis.WDW || {});
