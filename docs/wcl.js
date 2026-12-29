// A Warcraft Logs report, read through its v2 API with the visitor's own sign-in.
//
// The visitor makes an API client of their own on Warcraft Logs, marked public, and
// this page keeps only its ID (localStorage). Signing in is OAuth's PKCE flow, made
// for pages with no server: there is no secret, and the token it gives stays in this
// tab (sessionStorage). Nothing goes anywhere but warcraftlogs.com, which the
// Content-Security-Policy in index.html enforces.
(function (WDW) {
'use strict';

const CLIENT = 'wdw.wcl.client', TOKEN = 'wdw.wcl.token.', PENDING = 'wdw.wcl.pending';
// A sign-in in a window of its own is told apart by how its state begins, and hands back what
// it got over this channel.
const WINDOW = 'window.', CHANNEL = 'wdw.wcl.signin';
const PAGE_LIMIT = 10000;

// The address Warcraft Logs sends you back to, which the client has to name exactly.
WDW.redirectUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
WDW.clientId = () => localStorage.getItem(CLIENT) || '';
WDW.setClientId = (id) => (id ? localStorage.setItem(CLIENT, id) : localStorage.removeItem(CLIENT));

// { host, codes } out of one or more report links, or null. Each game version is its
// own host (forever, fresh, www) with its own sign-in, so the first link picks it.
WDW.parseReport = function (text) {
  const found = [...text.matchAll(/(?<![\w.-])([a-z]+)\.warcraftlogs\.com\/reports\/((?:a:)?[A-Za-z0-9]{16})(?![A-Za-z0-9])/g)];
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

async function signInUrl(host, verifier, state, more) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base(host) + '/oauth/authorize?' + new URLSearchParams({
    client_id: WDW.clientId(), response_type: 'code', redirect_uri: WDW.redirectUrl(),
    code_challenge: base64Url(new Uint8Array(digest)), code_challenge_method: 'S256', state, ...more,
  });
}

// Leaves for Warcraft Logs' sign-in; finishSignIn picks up when it comes back.
WDW.signIn = async function (report) {
  const verifier = random(), state = random();
  sessionStorage.setItem(PENDING, JSON.stringify({ ...report, verifier, state }));
  location.assign(await signInUrl(report.host, verifier, state));
};

// The same in a window of its own, for when there is a raid on the page that leaving would
// lose. Call it straight from a click, or the browser blocks the window. Never settles if the
// window is just closed (Warcraft Logs may cut the tie to it, so nobody can tell); calling it
// again starts over.
let waiting = null;
WDW.signInWindow = async function (host) {
  const verifier = random(), state = WINDOW + random();
  const page = window.open('', 'wdw-sign-in', 'popup,width=560,height=760');
  if (!page) throw new Error('Your browser blocked the sign-in window. Allow pop-ups for this page and try again.');
  if (waiting) waiting.close();
  const channel = waiting = new BroadcastChannel(CHANNEL);
  const answer = new Promise((done) => { channel.onmessage = (e) => { if (e.data.state === state) done(e.data); }; });
  // Seeing which guilds they are in is what lets the page look for the report itself.
  page.location = await signInUrl(host, verifier, state, { scope: 'view-user-profile' });
  const got = await answer;
  channel.close();
  if (!got.code) throw new Error('Warcraft Logs did not sign you in: ' + got.error);
  await exchange(host, got.code, verifier);
};

// The code a sign-in came back with, for a token.
async function exchange(host, code, verifier) {
  const answer = await fetch(base(host) + '/oauth/token', { method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: WDW.clientId(),
      code, redirect_uri: WDW.redirectUrl(), code_verifier: verifier }) });
  const got = await answer.json().catch(() => ({}));
  if (!got.access_token) {
    throw new Error('Warcraft Logs refused the sign-in. Check that the client ID is right and that '
      + 'the client was made with "Public Client" ticked.');
  }
  sessionStorage.setItem(TOKEN + host, JSON.stringify({
    token: got.access_token, until: Date.now() + (got.expires_in || 3600) * 1000 }));
}

// Back from the sign-in: the report that was being opened, or null if this is an
// ordinary visit. In a sign-in window it only hands on what came back: { window: true }.
WDW.finishSignIn = async function () {
  const query = new URLSearchParams(location.search);
  if (!query.has('code') && !query.has('error')) return null;
  history.replaceState(null, '', WDW.redirectUrl());
  if ((query.get('state') || '').startsWith(WINDOW)) {
    new BroadcastChannel(CHANNEL).postMessage({ state: query.get('state'), code: query.get('code'), error: query.get('error') });
    setTimeout(() => window.close(), 300);
    return { window: true };
  }
  const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
  sessionStorage.removeItem(PENDING);
  if (query.has('error')) throw new Error('Warcraft Logs did not sign you in: ' + query.get('error'));
  if (!pending || query.get('state') !== pending.state) {
    throw new Error('That sign-in did not start in this tab. Please try again.');
  }
  await exchange(pending.host, query.get('code'), pending.verifier);
  return { host: pending.host, codes: pending.codes };
};

// Forever signs in on its own host, but its API has been seen both there and on www,
// so whichever answers is used.
async function call(report, query, variables, partly) {
  let refused = '';
  for (const host of report.api ? [report.api] : [...new Set([report.host, 'www'])]) {
    const answer = await fetch(base(host) + '/api/v2/user', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json',
        Authorization: 'Bearer ' + token(report.host) },
      body: JSON.stringify({ query, variables }) });
    if (answer.status === 429) {
      throw new Error('Your Warcraft Logs client has used up its requests for this hour. Try again later.');
    }
    const got = await answer.json().catch(() => ({}));
    if (answer.ok && (got.data || got.errors)) {
      if (got.errors && !(partly && got.data)) throw new Error('Warcraft Logs said: ' + got.errors[0].message);
      report.api = host;
      return got.data;
    }
    refused = got.error || got.message || refused || 'error ' + answer.status;
  }
  if (/opted into/i.test(refused)) {
    throw new Error(`Warcraft Logs wants your client switched to its new limits first: open `
      + `${report.host}.warcraftlogs.com/profile, find the Web API section and press "Use New Limits".`);
  }
  sessionStorage.removeItem(TOKEN + report.host);
  throw new Error(`Warcraft Logs would not answer (${refused}). Press the button to sign in again.`);
}

async function ask(report, query, variables) {
  const { reportData } = await call(report, query, { code: report.code, ...variables });
  if (!reportData.report) throw new Error('Warcraft Logs has no such report, or it is private.');
  return reportData.report;
}

// ---------------------------------------------------------------------------
// Parses for a raid that came from anywhere (parses.js shows them)
// ---------------------------------------------------------------------------

const FIGHTS = 'code title startTime fights { id encounterID originalEncounterID kill startTime endTime }';
const ONE = `query($code: String!) { reportData { report(code: $code) { ${FIGHTS} } } }`;
const LISTED = (whose) => `query($id: Int!, $from: Float!, $to: Float!) { reportData {
  reports(${whose}: $id, startTime: $from, endTime: $to, limit: 25) { data { ${FIGHTS} } } } }`;
const RANKS = `query($code: String!, $fights: [Int]) { reportData { report(code: $code) {
  dps: rankings(fightIDs: $fights, playerMetric: dps) hps: rankings(fightIDs: $fights, playerMetric: hps) } } }`;

// The signed-in visitor's own reports and their guilds' from around those pulls.
async function reportsAround(at, pulls) {
  const user = ((await call(at, '{ userData { currentUser { id guilds { id } } } }', {}, true)).userData || {}).currentUser;
  if (!user) throw new Error("Warcraft Logs didn't say who you are, so paste the report's link instead.");
  const times = pulls.map((p) => p.at * 1000), found = new Map();
  // A report starts when its log does, which can be long before the first boss.
  const range = { from: Math.min(...times) - 12 * 3600e3, to: Math.max(...times) + 3600e3 };
  for (const [whose, id] of [['userID', user.id], ...(user.guilds || []).filter(Boolean).map((g) => ['guildID', g.id])]) {
    const got = await call(at, LISTED(whose), { id, ...range }, true);
    for (const r of (got.reportData && got.reportData.reports && got.reportData.reports.data) || []) if (r) found.set(r.code, r);
  }
  return [...found.values()];
}

// The report's fight that is this pull, if one is. Whoever uploaded it may have had a clock
// some seconds off, so the nearest of the same boss, end and length.
function sameFight(report, pull) {
  const off = (f) => Math.abs((report.startTime + f.startTime) / 1000 - pull.at);
  return (report.fights || []).filter((f) => (f.encounterID || f.originalEncounterID || 0) % 50000 === pull.enc % 50000 && pull.enc && !!f.kill === !!pull.kill && off(f) < 120
    && (!pull.seconds || Math.abs((f.endTime - f.startTime) / 1000 - pull.seconds) < 8)).sort((a, b) => off(a) - off(b))[0];
}

// One spelling for a name in a log ("First-Last-Normal") and on Warcraft Logs ("First Last").
const plainName = (name) => name.toLowerCase().replace(/[\s-]/g, '');

// { [fight id] = { [plain name] = { percent, bracket, rank, of } } } out of a rankings answer,
// whose fields the API leaves undescribed: whatever isn't there is left out.
function ranksIn(answer) {
  const got = typeof answer === 'string' ? JSON.parse(answer) : answer || {}, out = {};
  if (got.error) throw new Error('Warcraft Logs said: ' + got.error);
  for (const fight of got.data || []) for (const role of Object.values(fight.roles || {})) for (const c of (role && role.characters) || []) {
    if (!c || !c.name || typeof c.rankPercent !== 'number') continue;
    (out[fight.fightID] = out[fight.fightID] || {})[plainName(c.name)] = { percent: c.rankPercent,
      bracket: typeof c.bracketPercent === 'number' ? c.bracketPercent : null, rank: c.rank ? String(c.rank) : '', of: +c.totalParses || 0 };
  }
  return out;
}

// Gives each pull its `logs`: { link, title, ranks: { [raider] = { dps, hps } } }. `codes` are
// the reports to look in; without any they are looked for. Says how many kills got parses.
WDW.readParses = async function (host, codes, pulls, raiders) {
  const at = { host };
  let reports = [];
  if (codes) for (const code of codes) reports.push(await ask(Object.assign(at, { code }), ONE));
  else reports = await reportsAround(at, pulls);
  // Two people may have logged the same night: the report with the most of it, then others
  // for what that one lacks.
  let left = [...pulls];
  const picked = [];
  while (left.length && reports.length) {
    const [best] = reports.map((r) => ({ r, fights: left.map((p) => [p, sameFight(r, p)]).filter(([, f]) => f) })).sort((a, b) => b.fights.length - a.fights.length);
    if (!best.fights.length) break;
    picked.push(best);
    reports = reports.filter((r) => r !== best.r);
    left = left.filter((p) => !best.fights.some(([o]) => o === p));
  }
  let ranked = 0;
  for (const { r, fights } of picked) {
    const kills = fights.filter(([p]) => p.kill).map(([, f]) => f.id);
    const got = kills.length ? await ask(Object.assign(at, { code: r.code }), RANKS, { fights: kills }) : {};
    const dps = ranksIn(got.dps), hps = ranksIn(got.hps);
    for (const [pull, f] of fights) {
      const ranks = {};
      for (const who of raiders) {
        const name = plainName(WDW.displayName(who)), mine = { dps: (dps[f.id] || {})[name], hps: (hps[f.id] || {})[name] };
        if (mine.dps || mine.hps) ranks[who] = mine;
      }
      if (Object.keys(ranks).length) ranked++;
      pull.logs = { link: `${base(host)}/reports/${r.code}?fight=${f.id}`, report: `${base(host)}/reports/${r.code}`, title: r.title || 'Report', ranks };
    }
  }
  return { found: picked.length, ranked };
};

const REPORT = `query($code: String!) { reportData { report(code: $code) {
  title startTime endTime zone { name }
  fights { id encounterID originalEncounterID name kill startTime endTime gameZone { id name } }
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

// The reports as raids, in the shape raid.js describes; players go by name, so two
// reports of one night make one raid. A fight two reports both have counts once.
WDW.readReport = async function (reports, onProgress) {
  const raids = new Map();
  for (const [i, code] of reports.codes.entries()) {
    await readOne({ ...reports, code }, raids, (done) => onProgress((i + done) / reports.codes.length));
  }
  for (const raid of raids.values()) {
    raid.pulls.sort((a, b) => a.at - b.at);
    raid.casts.sort((a, b) => a.at - b.at);
  }
  return [...raids.values()];
};

async function readOne(report, raids, onProgress) {
  onProgress(0);
  const info = await ask(report, REPORT);
  const seconds = (ms) => (info.startTime + ms) / 1000;
  const forever = report.host === 'forever' || info.masterData.gameVersion === 7;
  const everyone = info.masterData.actors;
  info.masterData.actors = everyone.filter((a) => a.type === 'Player');
  const who = new Map(info.masterData.actors.map((a) => [a.id, WDW.actorName(a, forever)]));
  const raidOf = new Map(), pullOf = new Map(), fights = [];
  for (const f of info.fights) {
    const map = f.gameZone ? f.gameZone.id : 0, from = seconds(f.startTime), to = seconds(f.endTime);
    let raid = raids.get(map);
    if (!raid) {
      raid = WDW.newRaid(map, f.gameZone ? f.gameZone.name : (info.zone || {}).name || info.title);
      raid.gaps = true;
      raid.fights = [];
      raid.codes = [];
      raids.set(map, raid);
    }
    if (raid.fights.some(([a, b]) => from < b && a < to)) continue;
    if (!raid.codes.includes(report.code)) raid.codes.push(report.code);
    fights.push([raid, [from, to]]);
    raidOf.set(f.id, raid);
    // A pull of a few seconds is filed as trash, with its number kept aside.
    const enc = f.encounterID || f.originalEncounterID;
    if (!enc) continue;
    // Past the zones' own numbers, some games' encounters carry a prefix (251084 and
    // 301084 are both the game's 1084).
    const pull = { enc: enc % 50000, boss: f.name, at: from, end: to,
      kill: !!f.kill, worn: new Map(), enchants: new Map() };
    pullOf.set(f.id, pull);
    raid.pulls.push(pull);
  }
  for (const [raid, fight] of fights) raid.fights.push(fight);
  for (const a of info.masterData.actors) for (const raid of new Set(raidOf.values())) {
    raid.names[who.get(a.id)] = who.get(a.id);
    if (a.subType !== 'Unknown') raid.classes[who.get(a.id)] = a.subType;
    // "Rogue-Combat", or only the class where the spec isn't known.
    const spec = (a.icon || '').split('-')[1];
    if (spec) raid.specs[who.get(a.id)] = spec;
  }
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
    console.error(e);
    for (const pull of pullOf.values()) delete pull.detail;
  }
}

// How a blow that did nothing failed, by Warcraft Logs' hit types.
const FAILED = { 0: 'MISS', 7: 'DODGE', 8: 'PARRY', 9: 'DEFLECT', 10: 'IMMUNE', 14: 'RESIST' };
const MELEE = 1, CRITICAL = 2;
const SHIELDS = new Set(['Thorns', 'Retribution Aura', 'Fire Shield', 'Lightning Shield']);
const AURAS = { applybuff: 'APPLIED', applydebuff: 'APPLIED', refreshbuff: 'REFRESH', refreshdebuff: 'REFRESH', removebuff: 'REMOVED', removedebuff: 'REMOVED',
  applybuffstack: 'APPLIED_DOSE', applydebuffstack: 'APPLIED_DOSE', removebuffstack: 'REMOVED_DOSE', removedebuffstack: 'REMOVED_DOSE' };

// Every event of the boss fights, handed to fights.js as the combat log line it came from:
// the same fields in the same places, only those fights.js looks at.
async function readFights(report, info, everyone, who, pullOf, between, onProgress) {
  const reader = WDW.fightReader(true), actors = new Map(everyone.map((a) => [a.id, a])), names = new Map(info.masterData.abilities.map((a) => [a.gameID, a.name]));
  // [guid, name] of whoever an event is by or on.
  const unit = (id, instance) => {
    const a = actors.get(id);
    if (!a) return ['', 'nil'];
    if (a.type === 'Player') return ['Player-' + id, who.get(id)];
    // As the log has them, the creature's own number second to last.
    return [`${a.petOwner ? 'Pet' : 'Creature'}-0-0-0-0-${a.gameID || 0}-${id}.${a.petOwner ? 0 : instance || 0}`, a.name.replace(/^zzOLD/, '')];
  };
  const line = (kind, e, rest) => {
    const [from, by] = unit(e.sourceID, e.sourceInstance), [to, on] = unit(e.targetID, e.targetInstance), f = [kind, from, by, '', '', to, on, '', ''];
    if (!kind.startsWith('SWING')) { f[9] = String(e.abilityGameID); f[10] = names.get(e.abilityGameID) || 'Spell ' + e.abilityGameID; }
    for (const at in rest) f[at] = String(rest[at]);
    return f;
  };
  const owned = everyone.filter((a) => a.petOwner && actors.has(a.petOwner));
  const pulls = [...pullOf].filter(([, pull]) => pull.end - pull.at > 5), done = new Set();
  for (const [id, pull] of pulls) {
    const fight = info.fights.find((f) => f.id === id), stop = fight.endTime + 1, at = (e) => (info.startTime + e.timestamp) / 1000;
    // What was pressed on the way here may still be on cooldown.
    while (between.length && between[0][0] < pull.at) { const [when, e] = between.shift(); reader.fields(line('SPELL_CAST_SUCCESS', e), when); }
    reader.begin(pull, pull.at);
    for (const pet of owned) reader.fields(line('SPELL_SUMMON', { sourceID: pet.petOwner, targetID: pet.id, abilityGameID: 0 }), pull.at);
    await events(report, 'All', stop, (e) => {
      const out = event(e);
      if (out) reader.fields(out, at(e));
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
      if (spell === MELEE) return null;
      const own = e.resourceActor === 1 ? e.classResources || [] : [], all = (what) => own.map((r) => r[what] || 0).join('|');
      return line('SPELL_CAST_SUCCESS', e, { ...(own.length && { 12: unit(e.sourceID, e.sourceInstance)[0] }), 16: e.resourceActor === 1 ? e.attackPower || 0 : 0, 22: own.map((r) => r.type).join('|'), 23: all('amount'), 24: all('max'), 25: all('cost') });
    }
    if (e.type === 'damage') {
      const swing = spell === MELEE, base = swing ? 28 : 31, absorbed = e.absorbed || 0, amount = e.amount + (e.overkill || 0);
      // Ticks and shields that did nothing aren't blows that missed.
      if (!amount && (e.tick || SHIELDS.has(names.get(spell)))) return null;
      if (!amount && !absorbed && FAILED[e.hitType]) return line(swing ? 'SWING_MISSED' : 'SPELL_MISSED', e, { [swing ? 9 : 12]: FAILED[e.hitType] });
      // The log calls a blow that was all absorbed a miss as well.
      if (!amount) return null;
      const hurt = e.resourceActor === 2 ? { 14: e.hitPoints, 15: e.maxHitPoints } : {};
      return line(swing ? 'SWING_DAMAGE' : e.tick ? 'SPELL_PERIODIC_DAMAGE' : 'SPELL_DAMAGE', e, { ...(swing ? {} : hurt), [base]: amount, [base + 6]: absorbed, [base + 7]: e.hitType === CRITICAL ? 1 : 0 });
    }
    if (e.type === 'heal') return line('SPELL_HEAL', e, { 31: e.amount + (e.overheal || 0), 33: e.overheal || 0, 35: e.hitType === CRITICAL ? 1 : 0 });
    if (e.type === 'resourcechange') return line('SPELL_ENERGIZE', e, { 31: e.resourceChange - (e.waste || 0), 32: e.waste || 0, 33: e.resourceChangeType });
    if (e.type === 'interrupt' || e.type === 'dispel') return line('SPELL_' + e.type.toUpperCase(), e, { 13: names.get(e.extraAbilityGameID) || '' });
    if (e.type === 'death') return line('UNIT_DIED', e, { 9: e.feign ? 1 : 0 });
    return null;
  }
}
})(globalThis.WDW = globalThis.WDW || {});
