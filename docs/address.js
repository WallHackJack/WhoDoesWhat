// The address of a raid, which opens in anybody's browser that has a log of it: `#raid=` with the zone
// and when its first pull was, then what is open. The rest is left out where there is nothing to say:
//   tab    as in app.js, without it the first
//   boss   the encounter and when it was pulled
//   who    the raider, in Tempo with the sheet they are graded by, or * for the whole raid
//   t      the second of the replay
// It all stands behind the "#", which no server gets to see. Addresses with just an id, from before,
// open only in the browser that made it.
(function (WDW) {
'use strict';

const zoneIn = (zone) => encodeURIComponent(zone.replace(/^The /, '').replace(/-/g, ' ')).replace(/%20/g, '-').replace(/'/g, '%27');
const pullIn = (pull) => `${pull.enc}.${Math.round(pull.at)}`;

// `place` is { tab, pull, who, t }.
WDW.raidAddress = function (result, { tab, pull, who, t } = {}) {
  const at = result.pulls.length ? result.pulls[0].at ?? result.at : result.at;
  if (!at || !result.zone) return '';
  return `#raid=${zoneIn(result.zone)}.${Math.round(at)}`
    + (tab ? `&tab=${tab}` : '') + (pull && pull.at ? `&boss=${pullIn(pull)}` : '')
    + (who ? `&who=${encodeURIComponent(who).replace(/%20/g, '+').replace(/'/g, '%27')}` : '') + (t >= 1 ? `&t=${Math.floor(t)}` : '');
};

// What an address says, or null: { id } or { zone, at }, and with either { tab, boss: { enc, at }, who, t }.
WDW.readAddress = function (hash) {
  if (!hash.startsWith('#raid=')) return null;
  const all = new URLSearchParams(hash.slice(1)), raid = all.get('raid'), named = /^(.{1,80})\.(\d{9,11})$/.exec(raid), boss = /^(\d{1,7})\.(\d{9,11})$/.exec(all.get('boss') || '');
  if (!named && !/^[\w-]+$/.test(raid)) return null;
  return { ...(named ? { zone: named[1].replace(/-/g, ' '), at: +named[2] } : { id: raid }),
    tab: /^[a-z]{1,20}$/.test(all.get('tab') || '') ? all.get('tab') : '', boss: boss && { enc: +boss[1], at: +boss[2] },
    who: (all.get('who') || '').slice(0, 80), t: Math.max(0, Math.min(36000, Number(all.get('t')) || 0)) };
};

// Which of `pulls` an address means, or -1. Two people's clocks aren't quite the same.
const NEAR = 60;
WDW.pullAt = function (pulls, boss) {
  let best = -1;
  if (boss) pulls.forEach((p, i) => { const off = Math.abs(p.at - boss.at); if (p.enc === boss.enc && off <= NEAR && (best < 0 || off < Math.abs(pulls[best].at - boss.at))) best = i; });
  return best;
};
})(globalThis.WDW = globalThis.WDW || {});
