// Which version of a raid a group was in: Blizzard made the three raids easier several times in
// their first ten days. Dates and numbers are from its hotfix notes
// (us.forums.blizzard.com/en/wow/t/2403040). The notes give no hours: these are from what players
// wrote on the forum, good to about half an hour, and the second nerf's is that day's maintenance.
// The big one never reached the Ala'ro fight until Dec 18 (wowhead.com/forever/news/384294):
// Ala'ro had 328,647 health before, and 262,918 in logs since.
//
// A new nerf gets a line in VERSIONS and, where it cut a boss's health, a number in RAIDS.
(function (WDW) {
'use strict';

const el = (...all) => WDW.el(...all), seconds = (text) => Date.parse(text) / 1000;
const ALARO = 3342;

// `only` is the raid a version is for. Oldest first.
const VERSIONS = [
  { from: 0, label: 'Launch', about: 'As hard as it was when the raids opened on Dec 9, before any nerf.' },
  { from: seconds('2026-12-10T23:20Z'), not: 'onyxia', label: '1st nerf', about: 'Everything hit 25% softer in melee, and the early bosses had less health.' },
  { from: seconds('2026-12-15T18:00Z'), not: 'onyxia', label: '2nd nerf', about: 'Trash had 15% less health, and some boss abilities hit softer. The big nerf came a day later.' },
  { from: seconds('2026-12-17T01:45Z'), only: 'hyjal', label: "Nerfed, not Ala'ro", missed: ALARO,
    about: "The big nerf: nearly every boss had less health and hit softer. Blizzard's notes had Ala'ro's fight in it too, but that part never went live until Dec 18." },
  { from: seconds('2026-12-17T01:45Z'), not: 'hyjal', label: 'Nerfed', about: { deeps: 'The big nerf: bosses have less health and hit softer.', onyxia: 'Onyxia has a third less health, and her guards and whelps 30% less.' } },
  { from: seconds('2026-12-18T18:00Z'), only: 'hyjal', label: 'Nerfed', about: "The big nerf: nearly every boss has less health and hits softer, Ala'ro's fight too." },
];

// The bosses by encounter id, with the part of their health at launch that the first and the big
// nerf left them. The second took none. Umbrinoth was never nerfed.
const RAIDS = {
  deeps: { zone: /Barrow Deeps/i, bosses: { 3491: ['Chillhowl', 0.8, 0.688], 3489: ['Khalith', 0.9, 0.81], 3484: ['Amethrax', 1, 0.8], 3486: ['Elder Tangleclaw', 0.8, 0.72],
    3483: ['Well of Sorrow', 0.8, 0.8], 3485: ['Ravus and Darlissa', 1, 0.6], 3487: ["Del'lynar", 1, 0.8], 3490: ['Sonya', 1, 0.8], 3488: ['Umbrinoth', 1, 1] } },
  hyjal: { zone: /Hyjal/i, bosses: { 3337: ['Bandalar', 0.8, 0.8], 3338: ['Old Gloomlurker', 1, 1], 3345: ['Gharalis', 1, 1], 3346: ['Kathris', 1, 0.8], 3344: ['Ancient of Decay', 0.8, 0.52],
    3339: ['Time-Lost Battalion', 1, 0.6], 3340: ['Sylvestris', 1, 0.7], 3341: ['Anara Chillwind', 0.8, 0.72], [ALARO]: ["Ala'ro", 0.9, 0.72], 3343: ['Tracker Stillwind', 1, 0.7],
    3347: ['Council of Thorns', 1, 0.85], 3348: ['Nythus', 1, 0.8], 3349: ['The Wild King', 1, 0.6] } },
  onyxia: { zone: /Onyxia/i, bosses: { 1084: ['Onyxia', 1, 0.67] } },
};
const FIRST = VERSIONS[1].from, BIG = VERSIONS[3].from;

const clock = (at) => new Date(at * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// The version of `raid` ({ zone, at, pulls: [[encounter, time], ...] }) as { label, tip } (the tip
// for WDW.tip), or null if it isn't one of the three.
WDW.raidVersion = function (raid) {
  const key = Object.keys(RAIDS).find((k) => raid.pulls.some((p) => RAIDS[k].bosses[p[0]])) || Object.keys(RAIDS).find((k) => RAIDS[k].zone.test(raid.zone || ''));
  if (!key) return null;
  const { bosses } = RAIDS[key], mine = VERSIONS.filter((v) => (v.only || key) === key && v.not !== key);
  const on = (at) => mine.findLast((v) => at >= v.from);
  const times = raid.pulls.filter((p) => bosses[p[0]]).map((p) => p[1]);
  const first = on(times.length ? Math.min(...times) : raid.at), last = times.length ? on(Math.max(...times)) : first, during = first !== last;
  const until = mine[mine.indexOf(last) + 1];
  const left = (boss) => (last.from < FIRST ? 1 : last.from < BIG || +boss === last.missed ? bosses[boss][1] : bosses[boss][2]);
  const cut = (part) => (part === 1 ? 'same' : `−${Math.round((1 - part) * 100)}%`);
  const lines = [typeof last.about === 'string' ? last.about : last.about[key]];
  if (during) {
    const before = [...new Set(raid.pulls.filter((p) => bosses[p[0]] && p[1] < last.from).map((p) => bosses[p[0]][0]))];
    lines.push(`It went live during this raid, around ${clock(last.from)}. Pulled before that: ${before.join(', ')}.`);
  } else if (last.from) lines.push(`Live from about ${clock(last.from)}${until ? ` to ${clock(until.from)}` : ''}.`);
  const list = () => {
    const rows = Object.keys(bosses).sort((a, b) => left(a) - left(b)).flatMap((boss) => {
      const missed = +boss === last.missed, row = [el('span', '', bosses[boss][0]), el('span', '', missed ? `${cut(left(boss))}, not ${cut(bosses[boss][2])}` : cut(left(boss)))];
      if (missed) for (const part of row) part.className = 'missed';
      return row;
    });
    return [el('div', 'cuts', el('span', '', 'Boss health since launch'), ...rows)];
  };
  return { label: during ? `${last.label}, mid-raid` : last.label, tip: { name: last.label, about: lines.join('\n\n'), ...(last.from ? { draw: list } : {}) } };
};
})(globalThis.WDW = globalThis.WDW || {});
