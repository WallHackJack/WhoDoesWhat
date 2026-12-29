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

// Back from the sign-in: the report that was being opened, or null if this is an
// ordinary visit.
WDW.finishSignIn = async function () {
  const query = new URLSearchParams(location.search);
  if (!query.has('code') && !query.has('error')) return null;
  history.replaceState(null, '', WDW.redirectUrl());
  const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
  sessionStorage.removeItem(PENDING);
  if (query.has('error')) throw new Error('Warcraft Logs did not sign you in: ' + query.get('error'));
  if (!pending || query.get('state') !== pending.state) {
    throw new Error('That sign-in did not start in this tab. Please try again.');
  }
  const answer = await fetch(base(pending.host) + '/oauth/token', { method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: WDW.clientId(),
      code: query.get('code'), redirect_uri: WDW.redirectUrl(), code_verifier: pending.verifier }) });
  const got = await answer.json().catch(() => ({}));
  if (!got.access_token) {
    throw new Error('Warcraft Logs refused the sign-in. Check that the client ID is right and that '
      + 'the client was made with "Public Client" ticked.');
  }
  sessionStorage.setItem(TOKEN + pending.host, JSON.stringify({
    token: got.access_token, until: Date.now() + (got.expires_in || 3600) * 1000 }));
  return { host: pending.host, codes: pending.codes };
};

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
      throw new Error('Your Warcraft Logs client has used up its requests for this hour. Try again later.');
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
    throw new Error(`Warcraft Logs wants your client switched to its new limits first: open `
      + `${report.host}.warcraftlogs.com/profile, find the Web API section and press "Use New Limits".`);
  }
  sessionStorage.removeItem(TOKEN + report.host);
  throw new Error(`Warcraft Logs would not answer (${refused}). Press the button to sign in again.`);
}

const REPORT = `query($code: String!) { reportData { report(code: $code) {
  title startTime endTime zone { name }
  fights { id encounterID originalEncounterID name kill startTime endTime gameZone { id name } }
  masterData { gameVersion actors(type: "Player") { id name server subType icon } }
} } }`;
const EVENTS = `query($code: String!, $type: EventDataType!, $from: Float!, $to: Float!, $filter: String) {
  reportData { report(code: $code) {
    events(dataType: $type, startTime: $from, endTime: $to, filterExpression: $filter,
      limit: ${PAGE_LIMIT}) { data nextPageTimestamp }
} } }`;

async function events(report, type, to, onEvent, onProgress, filter) {
  for (let from = 0; from !== null && from !== undefined;) {
    const page = (await ask(report, EVENTS, { type, from, to, filter })).events;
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
    // Past the zones' own numbers, some games' encounters carry a prefix (301084 is
    // the game's 1084).
    const pull = { enc: enc > 100000 ? enc % 100000 : enc, boss: f.name, at: from, end: to,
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
  const take = (type, filter, done, put) => events(report, type, to, (e) => {
    const raid = raidOf.get(e.fight);
    if (raid) put(e, raid, seconds(e.timestamp), who.get(e.sourceID));
  }, (d) => onProgress(done[0] + (done[1] - done[0]) * d), filter);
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
  await take('Casts', undefined, [0.25, 1], (e, raid, at, guid) => {
    if (e.type === 'cast' && guid) raid.casts.push({ at, guid, spell: e.abilityGameID });
  });
}
})(globalThis.WDW = globalThis.WDW || {});
