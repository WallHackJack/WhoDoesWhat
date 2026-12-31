// Bosses with a picture of their own, by encounter id. The pictures are the game's, taken
// with its own screenshots.
(function (WDW) {
const FACES = [1084, 3483, 3484, 3485, 3486, 3487, 3488, 3489, 3490, 3491, 3337, 3338, 3339, 3340, 3341, 3342, 3343, 3344, 3345, 3346, 3347, 3348, 3349];
WDW.bossFace = (enc) => FACES.includes(enc) && `art/bosses/${enc}.webp`;

// The raids this site is for (Jack, Dec 31): the Barrow Deeps, Hyjal Summit and Onyxia's Lair.
// Anything else, UBRS and Stratholme too, is a "dungeon": left out of Mass import, the guild totals
// and guild files, and hidden in the list of raids unless asked for. Told by the bosses, since a log
// started inside has the name of a room for its zone ("Mount Hyjal" is one for Hyjal Summit); by the zone where no pulls are known.
// `raid` has { zone, pulls: [[encounter id, ...], ...] }. A new raid needs its bosses and name here.
const RAID_BOSSES = new Set([1084, 3337, 3338, 3339, 3340, 3341, 3342, 3343, 3344, 3345, 3346, 3347, 3348, 3349, 3483, 3484, 3485, 3486, 3487, 3488, 3489, 3490, 3491]);
const RAID_ZONES = /Barrow Deeps|Hyjal|Onyxia/i;
// The last boss of a raid's zone, for the picture of one whose pulls aren't known; 0 for others.
const LAST = [[/Barrow Deeps/i, 3490], [/Hyjal/i, 3349], [/Onyxia/i, 1084]];
WDW.lastBoss = (zone) => (LAST.find(([name]) => name.test(zone || '')) || [0, 0])[1];
WDW.isDungeon = (raid) => !raid.pulls.some((p) => RAID_BOSSES.has(p[0])) && !RAID_ZONES.test(raid.zone || '');
})(globalThis.WDW = globalThis.WDW || {});
