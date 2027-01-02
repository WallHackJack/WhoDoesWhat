// How the player's own character looks: race and gender, kept for each class (the class itself is the spec's). Chosen on the opening screen, where the character stands until a boss is picked (stage.js), and worn in the fight (pull.js).
(function (G) {
'use strict';
// Who can be what in Forever: the same list as CAN in ../replay/figures.js, which the opening screen hasn't read yet when it needs this.
const CAN = { Druid: ['Night Elf', 'Tauren', 'Skyborne'], Hunter: ['Dwarf', 'Human', 'Night Elf', 'Orc', 'Tauren', 'Troll', 'Skyborne'], Mage: ['Gnome', 'Human', 'Orc', 'Troll', 'Undead', 'Skyborne'], Paladin: ['Dwarf', 'Human', 'Undead'], Priest: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Troll', 'Undead'], Rogue: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Orc', 'Troll', 'Undead', 'Skyborne'], Shaman: ['Dwarf', 'Orc', 'Tauren', 'Troll', 'Skyborne'], Warlock: ['Gnome', 'Human', 'Orc', 'Troll', 'Undead'], Warrior: ['Dwarf', 'Gnome', 'Human', 'Night Elf', 'Orc', 'Tauren', 'Troll', 'Undead', 'Skyborne'] };
// The race of a character of the player's own, if the site has them (wdw.mine) and a replay has seen what only that race can press (wdw.races, by "name|class").
const own = (cls) => { try { const plain = (n) => n.split(/[- ]/)[0], mine = new Set((JSON.parse(localStorage.getItem('wdw.mine')) || []).map(plain)), seen = JSON.parse(localStorage.getItem('wdw.races')) || {}; for (const id in seen) { const [name, c] = id.split('|'); if (c === cls && mine.has(plain(name))) return seen[id]; } } catch (_) { } return null; };
// kept = { class: { race, sex } }
G.looks = {
  races: (S) => CAN[S.cls],
  of(S, kept) { const k = (kept || {})[S.cls] || {}, can = CAN[S.cls]; return { race: [k.race, own(S.cls), S.race].find((r) => can.includes(r)) || can[0], sex: k.sex === 'F' ? 'F' : 'M' }; },
  next(S, race, by) { const can = CAN[S.cls]; return can[(can.indexOf(race) + by + can.length) % can.length]; },
};
})(globalThis.GAME = globalThis.GAME || {});
