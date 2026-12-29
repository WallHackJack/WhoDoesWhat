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

// { host, code } out of a report link, or null. Each game version is its own host
// (forever, fresh, www) with its own sign-in.
WDW.parseReport = function (text) {
  const m = /^(?:https?:\/\/)?([a-z]+)\.warcraftlogs\.com\/reports\/((?:a:)?[A-Za-z0-9]{16})(?![A-Za-z0-9])/.exec(text.trim());
  return m && { host: m[1], code: m[2] };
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
  return { host: pending.host, code: pending.code };
};

// Forever signs in on its own host, but its API has been seen both there and on www,
// so whichever answers is used.
async function ask(report, query, variables) {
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
  fights { id encounterID name kill startTime endTime gameZone { id name } }
  masterData { gameVersion actors(type: "Player") { id name server subType } }
} } }`;
const EVENTS = `query($code: String!, $type: EventDataType!, $from: Float!, $to: Float!, $filter: String) {
  reportData { report(code: $code) {
    events(dataType: $type, startTime: $from, endTime: $to, filterExpression: $filter,
      limit: ${PAGE_LIMIT}) { data nextPageTimestamp }
} } }`;

async function events(report, type, to, onEvent, onProgress, filter) {
  for (let from = 0; from !== null && from !== undefined;) {
    const page = (await ask(report, EVENTS, { code: report.code, type, from, to, filter })).events;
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

// Everything above as raids, in the shape raid.js describes; players are actor numbers.
WDW.readReport = async function (report, onProgress) {
  onProgress(0);
  const info = await ask(report, REPORT, { code: report.code });
  const seconds = (ms) => (info.startTime + ms) / 1000;
  const forever = report.host === 'forever' || info.masterData.gameVersion === 7;
  const raids = new Map(), raidOf = new Map(), pullOf = new Map();
  for (const f of info.fights) {
    const map = f.gameZone ? f.gameZone.id : 0;
    if (!raids.has(map)) {
      const raid = WDW.newRaid(map, f.gameZone ? f.gameZone.name : (info.zone || {}).name || info.title);
      for (const a of info.masterData.actors) {
        raid.names[a.id] = WDW.actorName(a, forever);
        raid.classes[a.id] = a.subType;
      }
      raids.set(map, raid);
    }
    const raid = raids.get(map);
    raidOf.set(f.id, raid);
    if (!f.encounterID) continue;
    // Past the zones' own numbers, some games' encounters carry a prefix (301084 is
    // the game's 1084).
    const pull = { enc: f.encounterID > 100000 ? f.encounterID % 100000 : f.encounterID,
      boss: f.name, at: seconds(f.startTime), end: seconds(f.endTime),
      kill: !!f.kill, worn: new Map(), enchants: new Map() };
    pullOf.set(f.id, pull);
    raid.pulls.push(pull);
  }
  const to = info.endTime - info.startTime;
  await events(report, 'CombatantInfo', to, (e) => {
    const pull = pullOf.get(e.fight);
    if (!pull) return;
    pull.worn.set(e.sourceID, (e.auras || []).map((a) => [a.source, a.ability]));
    pull.enchants.set(e.sourceID, (e.gear || []).map((g) => +g.temporaryEnchant).filter(Boolean));
  }, () => onProgress(0.1));
  await events(report, 'Deaths', to, (e) => {
    const raid = raidOf.get(e.fight);
    if (raid) raid.deaths.push({ at: seconds(e.timestamp), guid: e.targetID });
  }, () => onProgress(0.2));
  await events(report, 'DamageDone', to, (e) => {
    const raid = raidOf.get(e.fight);
    if (raid && raid.names[e.sourceID]) raid.chiliProcs.push({ at: seconds(e.timestamp), guid: e.sourceID });
  }, () => onProgress(0.25), `ability.id = ${WDW.CHILI_PROC}`);
  await events(report, 'Casts', to, (e) => {
    const raid = raidOf.get(e.fight);
    if (e.type === 'cast' && raid && raid.names[e.sourceID]) {
      raid.casts.push({ at: seconds(e.timestamp), guid: e.sourceID, spell: e.abilityGameID });
    }
  }, (done) => onProgress(0.25 + 0.75 * done));
  return [...raids.values()];
};
})(globalThis.WDW = globalThis.WDW || {});
