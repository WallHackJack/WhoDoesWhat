// Damage hints: what the game's own screen doesn't show. Off at first; the choice is on the opening screen and in the pause menu, and it only changes what is drawn, never the rules.
//   G.hints.on = are they on (writing it keeps it in this browser).
// On the floor a boss's file draws through `marks` (view.js), and there
//   marks.put    a warning that fills up (kind 0, a cone 5) is a hint by itself: it shows where something is about to hit. Everything else is always drawn.
//   marks.hint   the same arguments, drawn with hints on only: how far something round a raider or a boss reaches, where a star is going to land.
//   marks.real   drawn in any case, for a 0 or a 5 that is the spell itself (a cone of fire that burns).
//   What the replay's fight.js draws goes by the same rule; a boss's file can say otherwise with hint(r, kind, fill) = true, false or nothing for the rule.
// In words:
//   G.hints.plain(s)   without hints "Mark: run out" is only "Mark"
//   Whatever a boss reports with g.asked (sonya.js) is called out with what to do about it, from ADVICE. A new boss's spells get their line there; null = his own file says it already.
(function (G) {
'use strict';
const KEEP = 'wdw.game-hints'; let on = false; try { on = localStorage.getItem(KEEP) === '1'; } catch (_) { }
const ADVICE = {
  // Barrow Deeps
  'Corrupted Tear': 'keep away from it', 'Power Overwhelming': null,
  'Snowlder Toss': 'step aside', 'Frigid Squall': 'run from him before he smashes',
  'Fixate': 'run from it',
  'Crystal Breaker': 'out of his front', 'Unstable Amethyst': 'get away from the crystal',
  'Raging Rumbler': 'it is after you', 'Chain Lightning': 'stand apart',
  'Out With a Bang': null, 'Passion Nova': '30 yards away', 'Friend freed': null,
  'Arcane Cascade': 'out of the circle', 'Inexorable Advance': 'out of their lanes',
  'Infernal Slash': 'share it in front of him', 'Mark of Doom': 'away from the others', 'Mark of Chaos': 'carry it far from him', 'Enraged Felguard': 'keep away from it', 'Phase Explosion': 'away from the imp',
  'Shadow Barrage': 'out of the circle', 'Fan of Knives': 'get away from her', 'Mark of the Raven': 'keep out of the beam', 'Trap of Night': null,
  // Onyxia
  'Flame Breath': 'out of her front', 'Deep Breath': 'off her line', 'Lava Eruption': 'step aside', 'Ignite Weapon': 'get behind the guard', 'Blast Nova': '12 yards away',
  // Hyjal Summit
  'Wild Slash': 'out of his front', 'Treant': 'it is after you', "Heaven's Wrath": 'away from the others',
  'Mist-Forgotten Horror': 'find it in the fog', 'Renewing Fog': 'keep him away from it', 'Mournful Blow': null,
  'Rotting Spit': 'step aside', 'Reeking Miasma': 'into the water',
  'Shrouding Bolt': 'away from the tank', 'Shriek': null, 'Aura of Fear': 'get away from her', 'Soul Rip': 'run out', 'Fractured Soul': null, 'Shadow Vent': 'out of the pool',
  'Lunar Mark': 'run out', 'Umbral Mark': 'to the edge', 'Lunar Fire': 'away from the others', 'Umbral Fire': 'away from the others', 'Lunar Expulsion': 'away from the tank', 'Umbral Expulsion': 'away from the tank', 'Starfall': 'step aside', 'Lunar Cascade': 'below the ramp', 'Singularity': 'run from the middle',
  'Lunar Rage': 'get away from the Huntress', 'Lucent Beam': 'out of the light', 'Cyclonic Winds': 'out of its way', 'Berserk': 'run from it',
  'Multi-Shot': 'out of his front', 'Freezing Arrow': 'step aside', 'Howling Wind': 'run against the wind',
  'Spore Explosion': 'get away from it',
  'Boulder Toss': null, 'Fel Kindling': null, 'Arcane Bloom': null, 'Chaotic Attack': 'away from the tank', 'Prismatic Aegis': 'step aside',
  'Kept apart': null, 'Rain of Arrows': 'out of the arrows', 'Storm Leap': null, 'Curse lifted': null,
  'Hurricane': null, 'Tranquility': null, 'Barkskin': null,
  'Emerald Lightning': 'it jumps to those near you', 'Breath of Decay': 'out of his front',
  'Assimilation': 'out of the pool', 'Savage Slam': 'out of the circle',
  // everywhere
  'Aggro': null,
};
const fills = (kind) => kind === 0 || kind === 5;

G.hints = {
  get on() { return on; }, set on(yes) { on = !!yes; try { localStorage.setItem(KEEP, on ? '1' : '0'); } catch (_) { } },
  says: () => `Damage hints: ${on ? 'on' : 'off'}`,
  plain: (s) => (on ? s : String(s).split(': ')[0]),
  // The marks a boss's file draws with, and those the replay's fight.js gets.
  floor: (marks) => ({ put(x, z, r, kind, ...o) { if (on || !fills(kind)) marks.put(x, z, r, kind, ...o); }, hint(...o) { if (on) marks.put(...o); }, real(...o) { marks.put(...o); } }),
  under: (marks, boss) => ({ put(x, z, r, kind, color, a, fill, ...o) { if (on || !((boss.hint && boss.hint(r, kind, fill)) ?? fills(kind))) marks.put(x, z, r, kind, color, a, fill, ...o); } }),
  // What to do about what was just aimed at the player: a line in the middle of the screen, below the bosses' own words.
  words(g) {
    const old = document.getElementById('hint'); if (old) old.remove(); const e = document.createElement('b'); e.id = 'hint'; e.setAttribute('role', 'status'); document.getElementById('hud').before(e);
    e.style.cssText = 'position:absolute;left:0;right:0;top:calc(var(--warn) + 12%);text-align:center;pointer-events:none;color:#ffd100;font:700 clamp(20px,1.9vw,30px)/1.1 Philosopher,Georgia,serif;-webkit-text-stroke:5px #04070d;paint-order:stroke fill;visibility:hidden';
    let last = null; g.hears.push((kind, o) => { if (kind !== 'asked' || ADVICE[o.name] === null || !(o.to - g.t > .5)) return; last = { s: ADVICE[o.name] ? `${o.name}: ${ADVICE[o.name]}` : o.name, t: g.t, to: Math.min(g.t + 2.6, Math.max(o.to, g.t + 1.2)) }; });
    return () => { if (last && g.t < last.t) last = null; /* a new fight, or gone back before it */ const q = on && last && g.t < last.to && !g.over && !g.P.dead ? last : null; e.style.visibility = q ? 'visible' : 'hidden'; if (!q) return; if (e.textContent !== q.s) e.textContent = q.s; e.style.opacity = Math.min(1, (q.to - g.t) / .3); };
  },
};
})(globalThis.GAME = globalThis.GAME || {});
