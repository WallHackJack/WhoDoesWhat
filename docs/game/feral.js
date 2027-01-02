// The Feral druid who fights as a cat: talents, how hard they hit, bars. All that druids share is in druid.js.
// The sizes are averages out of the logs (Shred 613, a tick of a 5 point Rip 337, of Rake 209, a Bite 1,275, crits on about 4 in 10), so what the
// talents add to every hit is in them already; attack power moves them the way the game's own data says.
(function (G) {
'use strict';
const AP = 2500;
// The standard cat build: its talents that do more than raise a number (Feral Charge and Shifting Power are simply there). With them a Shred costs 42, a Rake 35 and a Claw 40, as his energy before and after 600 presses in a log says; the cost a log writes down is the one without talents.
const T = G.druidTalents({ 'Ferocity': 5, 'Shredding Attacks': 3, 'Furor': 3, 'Feral Swiftness': 2, 'Sharpened Claws': 2, 'Predatory Discipline': 1, 'Blood Frenzy': 2, 'Leader of the Pack': 1, 'Rend and Tear': 5, 'Naturalist': 5 });
const H = {
  shred: 533, claw: 302, ravage: 778, swipe: 83, rake: () => 76 + .061 * AP, raked: () => (42 + .065 * AP) * 1.02, rip: (n) => (19 + 31.9 * n + .0114 * Math.min(n, 4) * AP) * 1.15,
  bite: (n) => (102 + 181 * n + .037 * n * AP) * .75, // less armor and the bleed's share, which blow() adds
  spell: 1.1, heal: 1,
};
const A = G.druidSpells(T, H);

// His bars, read off his screenshots of Dec 31: rows and keys as in rogue.js. The second row is another one in each form; a bear's is not in his pictures and is ours.
// What we couldn't make out is left empty (two trinkets, Juju Flurry, a macro on the middle button), and so are his mount and /follow.
const BARS = [
  ['', 's-KeyQ'], ['Abolish Poison', 's-KeyE'], ['', 's-KeyR'], ['Innervate', 's-KeyF'], ['Thistle Tea', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['Major Frenzy Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Moonfire', 'KeyQ'], ['Wrath', 'KeyE'], ['Entangling Roots', 'KeyR'], ['Starfire', 'KeyF'], ['Healing Touch', 'Digit1'], ['Rejuvenation', 'Digit2'], ['Regrowth', 'Digit3'], ['', 'Digit4'], ['Cat Form', 's-M5'], ['', 'M5'], ['', 's-M3'], ['', 'M3'],
  ['', 'KeyZ'], ['', 's-KeyZ'], ['Faerie Fire', 'KeyC'], ["Elune's Light", 's-KeyC'], ['Hurricane', 'KeyV'], ['Tranquility', 's-KeyV'], ['Barkskin', 'KeyB'], ['Rebirth', 's-KeyB'], ['Dire Bear Form', 's-M4'], ['', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['Major Mana Potion', ''], ['Demonic Rune', ''], ['', ''], ['', ''],
];
const page = (o) => BARS.map((q) => (q[1] in o ? o[q[1]] : null));
const PAGES = {
  cat: page({ 's-KeyE': 'Prowl', KeyQ: 'Ferocious Bite', KeyE: 'Claw', KeyR: 'Rake', KeyF: 'Feral Charge (Cat)', Digit1: 'Pounce', Digit2: 'Cower', Digit3: 'Rip', Digit4: 'Dash', 's-M5': 'Cat Form', M5: 'Shred', 's-M3': 'Prowl', M3: '', M4: 'Shifting Power' }),
  bear: page({ KeyQ: 'Swipe', KeyE: 'Maul', KeyR: 'Demoralizing Roar', KeyF: 'Enrage', Digit1: 'Frenzied Regeneration', Digit2: '', Digit3: 'Bash', Digit4: '', M5: 'Maul', 's-M3': 'Feral Charge (Bear)', M3: '', M4: 'Cat Form' }),
};
// Every druid's bars begin as these.
Object.assign(G.DRUID, { bars: BARS, pages: PAGES });
// The big and the small row of his cooldown display, with Rip and Clearcasting (no Poised: Jack, "not important ever"). In both a cat's on the left, a bear's on the right.
const WATCH = [['Faerie Fire', 'Shifting Power', 'Clearcasting', 'Rake', 'Rip', "Elune's Light", 'Dash', 'Barkskin'], ['Rebirth', 'Innervate', 'Thistle Tea', 'Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner', 'Juju Flurry', 'Feral Charge (Cat)', 'Tranquility']];

G.SPECS.feral = G.druidSpec({
  id: 'feral', idle: ['Remove Curse', "Nature's Grasp", 'Revive', 'Gift of the Wild', 'Hibernate', 'Travel Form', 'Aquatic Form', 'Growl', 'Challenging Roar', 'Thorns'], woes: { 'Rip': 'No rip', 'Ferocious Bite': 'All bark' }, spec: 'Feral', role: 'melee', body: 'leather', points: true, abilities: A, bars: BARS, big: ['Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner'], pages: PAGES, paged: { bear: [['Maul', 'KeyQ', 'KeyE'], ['Swipe', 'KeyE', 'KeyQ'], ['Feral Charge (Bear)', 'KeyF', 's-M3'], ['Enrage', 'Digit2', 'KeyF']] }, watch: WATCH, called: { 'Thistle Tea': 'Restore Energy' },
  ready: (P) => [P.buffs.Clearcasting && ['The next ability is free', 'Clearcasting', '#7fd8ff', P.buffs.Clearcasting], P.form === 'cat' && P.points === 5 && ['5 combo points', 'Rip', '#ff5a3c', null]].filter(Boolean),
  files: ['caster.js', 'blows.js'], hud: (g, { view }) => ({ update: G.blows(g, view, true).draw }),
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [], wounds: { rip: 'Rip', rake: 'Rake', faerie: 'Faerie Fire' } },
  sim(g, s) {
    const crit = (name) => (name === 'Ferocious Bite' ? .46 : name === 'Wrath' || name === 'Starfire' || name === 'Moonfire' ? .1 : g.P.form === 'bear' ? .24 : .37) /* his: 110 of 301 on bosses, a Bite 54 of 105 */ + G.kitCrit(g.P), might = () => 1 + G.kitMight(g.P);
    return G.druidSim(g, s, { talents: T, start: 'cat', crit, might });
  },
});
})(globalThis.GAME);
