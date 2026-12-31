// How to play each playable spec, for the guide (guide.js) that opens from the spec picker and from pause. A spec without an entry here simply has no guide.
// Checked against the spec's own file, the site's grades (docs/specs.js, docs/sheets.js), Icy Veins' and Method's Forever guides, and whole fights played by a script; where those differ, what does well in the game and in the grade is written here.
//
//   gist: one line. page: the page of a form's bars its keys are read from ('cat').
//   opener: [[ability, few words under it]] in order, 'pull' = where the fight begins. first: its title if it isn't an opener.
//   steps: [[ability or [abilities], when to press it]], the most important first: at any moment the first one that fits is the one to press.
//   big: the same for what has a long cooldown. never: what costs the most. area: more than one enemy.
//   An ability can be one that comes by itself (Clearcasting): it is in the spec's abilities for its picture. as: { ability: the one whose key it is on }.
(function (G) {
'use strict';
G.GUIDES = {
  subtlety: {
    gist: 'Keep three debuffs on the boss, then fill every Death Mark with as much as you can.',
    opener: [['Major Frenzy Potion', 'last second'], 'pull', ['Ghostly Strike', 'opens Garrote'], ['Garrote'], ['Shank', '5 points'], ['Rupture'], ["Elune's Light", 'and trinket'], ['Hemorrhage'], ['Premeditation', '2 points'], ['Death Mark', 'at 5 points']],
    steps: [
      [['Ghostly Strike', 'Garrote'], 'Garrote ran out. Ghostly Strike lets you use it without stealth.'],
      ['Rupture', 'It ran out. 5 points are best, 3 will do.'],
      ['Death Mark', '5 points, with Garrote, Rupture and Hemorrhage all on the boss.'],
      ['Shank', 'Ready, 3 points or fewer, 60 energy or less.'],
      ['Slice and Dice', 'It ran out and Death Mark isn\'t ready. 1 or 2 points will do.'],
      ['Hemorrhage', 'Everything else. Land three or more inside each Death Mark.'],
    ],
    big: [
      [["Elune's Light", "Blackhand's Breadth", 'Major Frenzy Potion'], 'Together, as often as they are ready.'],
      ['Premeditation', 'Ready and 3 points or fewer.'],
      ['Preparation', 'Once Shank, Ghostly Strike and Premeditation are all cooling down.'],
      ['Thistle Tea', '20 energy or less.'],
      ['Vanish', 'Ghostly Strike missed: Garrote from stealth.'],
    ],
    never: ['Death Mark a boss that dies or leaves within 6 seconds. Eviscerate instead, at any points.', 'Renew Garrote or Rupture before it has run out.', 'Sit at 100 energy.'],
    area: [[['Ghostly Strike', 'Garrote'], 'You have nothing that hits a group. Stay on the boss, and put a spare Garrote on a second enemy.']],
  },
  feral: {
    page: 'cat', gist: 'Rip and Rake never stop. Shifting Power pays for the Shreds in between.', as: { Ravage: 'Shred' },
    opener: [['Prowl', 'behind the boss'], 'pull', ['Ravage', 'on the Shred key'], ['Rake'], ['Major Frenzy Potion', 'and trinket'], ["Elune's Light"], ['Shred', 'to 5 points'], ['Rip', '5 points'], ['Shifting Power']],
    steps: [
      ['Rip', 'It ran out and you have 5 points.'],
      ['Rake', 'It ran out.'],
      ['Shifting Power', 'Ready and 55 energy or less.'],
      [['Clearcasting', 'Shred'], 'Clearcasting makes one ability free: make it a Shred.'],
      ['Ferocious Bite', '5 points, 3 seconds or more left on Rip, and 70 energy (40 with Clearcasting).'],
      ['Faerie Fire', 'It ran out. Free in cat form. Curse of Recklessness does the same job.'],
      ['Shred', 'Everything else, from behind. At 5 points, save energy for Rip.'],
    ],
    big: [
      [["Elune's Light", "Blackhand's Breadth", 'Major Frenzy Potion'], 'Together, as often as they are ready.'],
      ['Thistle Tea', '20 energy or less.'],
      ['Demonic Rune', 'Mana is too low for the next Shifting Power.'],
      ['Barkskin', 'Before a big hit. It works in cat form.'],
    ],
    never: ['Claw. Get behind the boss and Shred.', 'Renew Rip or Rake before it has run out.', 'Sit at 100 energy.'],
    area: [['Rake', 'Rake each of them, then Shred and Rip the one that lives longest.'], ['Hurricane', 'A big pack that stands still. It takes you out of cat form.']],
  },
  balance: {
    gist: 'Keep both damage over time spells up. Two Wraths charge Eclipse for four quick Starfires.',
    opener: [['Wrath', 'lands with the pull'], 'pull', ['Insect Swarm'], ['Moonfire'], ["Elune's Light", 'and trinket'], ['Wrath', 'to 4 moons'], ['Starfire', 'all 4 moons']],
    steps: [
      ['Moonkin Form', 'You are not in it. Healing spells and other forms take you out.'],
      ['Insect Swarm', 'It ran out.'],
      ['Moonfire', 'It ran out.'],
      [['Eclipse', 'Starfire'], 'Four moons over your mana: cast Starfire until they are gone.'],
      ['Wrath', 'No moons left. Each Wrath gives two.'],
    ],
    big: [
      [["Elune's Light", 'Eye of the Beast'], 'As often as they are ready.'],
      ['Innervate', 'Under half your mana, on yourself.'],
      ['Major Mana Potion', '2,250 mana missing.'],
      ['Demonic Rune', '1,500 mana missing.'],
      ['Barkskin', 'Before a big hit. It works in Moonkin Form.'],
      ['Faerie Fire', 'For the raid, if nobody else keeps it or Curse of Recklessness up. It costs you one cast.'],
    ],
    never: ['Starfire without a moon. It takes half a second longer.', 'Wrath with three or four moons. The new ones are lost.', 'Renew Moonfire or Insect Swarm before it has run out.'],
    area: [[['Insect Swarm', 'Moonfire'], 'Two to four enemies: both on each of them, then go on as usual.'], ['Hurricane', 'Five or more that stand still.']],
  },
  fury: {
    gist: 'Whirlwind and Bloodthirst on cooldown. Heroic Strike only eats rage you can\'t use.',
    opener: [['Bloodrage', 'just before'], 'pull', ['Berserker Rage', '10 rage'], ['Reckless Swings', 'more rage'], ['Death Wish'], ['Recklessness', 'right after'], ['Whirlwind'], ['Bloodthirst'], ["Elune's Light", 'as Recklessness ends']],
    steps: [
      ['Battle Shout', 'It is about to run out.'],
      ['Whirlwind', 'Always, also under 20% health.'],
      ['Execute', 'Under 20% health, before Bloodthirst.'],
      ['Bloodthirst', 'Always. Have 30 rage left as it comes back.'],
      ['Reckless Swings', 'Under 75 rage. It costs health, so not when you are low.'],
      ['Berserker Rage', '10 rage for free. Keep it for the fear if the boss has one.'],
      ['Heroic Strike', 'Over 50 rage. It takes the place of your next swing.'],
    ],
    big: [
      [['Death Wish', 'Recklessness'], 'Together. Boss dead in under 3 minutes? Hold both for the last 20%.'],
      [["Elune's Light", "Blackhand's Breadth"], 'With Death Wish, but not during Recklessness: everything crits then anyway.'],
      ['Bloodrage', 'Every minute.'],
      ['Mighty Rage Potion', 'Under 30 rage.'],
    ],
    never: ['Heroic Strike when that leaves too little for Whirlwind or Bloodthirst.', "Elune's Light inside Recklessness.", 'Change stance with more than 25 rage. The rest is lost.'],
    area: [['Whirlwind', 'Stand close to all of them. It hits four.'], ['Cleave', 'Instead of Heroic Strike.']],
  },
  arcane: {
    gist: 'Build Heating Up for quick Pyroblasts, and never stop casting.',
    opener: [['Presence of Mind', 'just before'], 'pull', ['Pyroblast', 'instant'], ['Fire Blast'], ['Arcane Power', 'with Eureka!'], ['Arcane Wrath'], ['Arcane Blast', 'to 4 stacks']],
    steps: [
      [['Heating Up', 'Pyroblast'], 'Three stacks of Heating Up: Pyroblast takes 1.5 seconds.'],
      ['Fire Blast', 'Ready, unless you have three Heating Up already.'],
      [['Missile Barrage', 'Arcane Missiles'], 'Missile Barrage is up: free and twice as quick.'],
      ['Arcane Wrath', 'Ready. No need to wait for four Arcane Blasts.'],
      ['Arcane Blast', 'To four stacks. They all go 18 seconds after the first, then build them again.'],
      ['Arcane Missiles', 'Four stacks and under 60% mana. Above that, go on with Arcane Blast.'],
      ['Scorch', 'Nearly out of mana, or a moment before you have to move.'],
    ],
    big: [
      [['Arcane Power', 'Eureka!'], 'Together, as often as they are ready.'],
      ['Presence of Mind', 'After the opener, for Arcane Wrath or Pyroblast at four Arcane Blasts.'],
      ['Mana Ruby', '1,200 mana missing.'],
      ['Major Mana Potion', '2,250 mana missing.'],
      ['Evocation', 'Under 15% mana, with 20 seconds or more to go.'],
    ],
    never: ['Pyroblast with fewer than three Heating Up, unless Presence of Mind is on.', 'Fire Blast at three stacks. The new one is wasted.', 'Stand still without casting.'],
    area: [['Flamestrike', 'Once, before they reach you.'], ['Arcane Explosion', 'In the middle of them, again and again.']],
  },
  marksmanship: {
    gist: 'Never hold up an Auto Shot, and always have a shot going in between.',
    opener: [["Hunter's Mark", 'before the pull'], ['Sniper Shot', 'at 3 seconds'], 'pull', ['Rapid Fire'], ["Elune's Light", 'and potion'], ['Serpent Sting'], ['Aimed Shot'], ['Arcane Shot']],
    steps: [
      ['Auto Shot', 'Goes on by itself. Stand still while the bar over your mana is in the red, and walk right after a shot.'],
      ["Hunter's Mark", 'Nobody\'s is on the boss.'],
      ['Serpent Sting', 'It ran out. It also brings mana back for 15 seconds.'],
      ['Aimed Shot', 'Ready. Auto Shots go on while you cast it.'],
      ['Arcane Shot', 'Ready, or while you have to walk.'],
      ['Sniper Shot', 'The other two are cooling down and you can stand still.'],
    ],
    big: [
      [['Rapid Fire', "Elune's Light", 'Major Frenzy Potion'], 'Together, as often as they are ready.'],
      ["Blackhand's Breadth", 'Ready. It shares nothing with the other three.'],
      ['Demonic Rune', '1,500 mana missing.'],
      ['Major Mana Potion', '2,250 mana missing and no Frenzy Potion planned: they share a cooldown.'],
      ['Feign Death', 'The boss turns to you, or his tank just lost him. Get up by moving.'],
    ],
    never: ['Stand within 8 yards of the boss. Nothing can be shot from there.', 'Walk during the red part of the Auto Shot bar without having to.', 'Renew Serpent Sting before it has run out.', 'Keep Aspect of the Cheetah on. A hit dazes you, and the Hawk\'s Quick Shots are gone.'],
    area: [['Explosive Trap', 'Where they will walk. It lies at your feet.'], ['Multi-Shot', 'Instead of Aimed Shot from two targets on. They share a cooldown.'], ['Volley', 'Three or more that stand still.']],
  },
  holy: {
    gist: 'Prayer of Mending every 10 seconds, then the heal that fits the wound.', first: 'Before the pull',
    opener: [['Inner Fire'], ['Prayer of Mending', 'on the tank'], 'pull', ['Power Word: Shield', 'who gets hit next'], ['Renew', 'on the tank']],
    steps: [
      ['Prayer of Mending', 'Ready. On the tank, or on whoever is about to be hit.'],
      ['Power Word: Shield', 'Somebody would die before a heal lands. Once in 15 seconds each.'],
      ['Flash Heal', 'Somebody is under half. It heals you for half as much as well.'],
      ['Prayer of Healing', 'Three or more of one group are hurt.'],
      ['Greater Heal', 'The tank, or anybody with a big wound and a few seconds left.'],
      ['Renew', 'Small wounds, and while you have to run.'],
      ['Heal', 'Cheap, when nothing is urgent.'],
    ],
    big: [
      [['Inner Focus', 'Prayer of Healing'], 'Ready: the next heal is free and crits more. Use it on a dear one.'],
      ['Divine Grace', 'Instant. Save it for the worst moment.'],
      ['Major Mana Potion', '2,250 mana missing.'],
      ['Dark Rune', '1,500 mana missing. It hurts you, so be healthy.'],
      ['Inner Fire', 'It must never run out.'],
    ],
    never: ['Wait while somebody is under 80%. That is most of your grade.', 'Cast the same heal twice in a row if another one fits: a change gives mana back.', 'Finish a heal nobody needs. Stopping it costs nothing.'],
  },
  prot: {
    gist: 'Shield Block feeds Revenge. Revenge and Shield Slam hold the boss.',
    opener: [['Bloodrage', 'just before'], ['Battle Shout'], 'pull', ['Sunder Armor', 'to 5 stacks'], ['Revenge', 'when it lights up'], ['Shield Block'], ['Thunder Clap'], ['Demoralizing Shout'], ['Shield Slam', 'from here on']],
    steps: [
      ['Taunt', 'The boss goes for somebody else. Hit him right after it.'],
      ['Shield Block', 'Ready, while he is hitting you. It costs no time and brings its rage back.'],
      ['Revenge', 'It lights up after a block, dodge or parry.'],
      ['Shield Slam', 'Ready.'],
      ['Sunder Armor', 'Fewer than five stacks, or about to run out.'],
      [['Thunder Clap', 'Demoralizing Shout', 'Battle Shout'], 'About to run out, in this order.'],
      ['Sunder Armor', 'Nothing else is ready. It is still threat at five stacks.'],
      ['Heroic Strike', 'Over 40 rage.'],
    ],
    big: [
      ['Shield Wall', 'Before the big hits, not after. Every 4 minutes.'],
      ['Last Stand', 'Low and no heal in sight. Every 3 minutes.'],
      ['Bloodrage', 'Every minute.'],
      ["Elune's Light", 'As often as it is ready.'],
      ['Greater Stoneshield Potion', 'Before the pull or early on.'],
    ],
    never: ['Heroic Strike yourself out of rage for Shield Block and Revenge.', 'Turn your back on him: you can\'t block, dodge or parry.', 'Leave Defensive Stance while he is on you.'],
    area: [['Thunder Clap', 'Every time it is ready. It hits four.'], [['Sunder Armor', 'Cleave'], 'A Sunder on each of them. Cleave instead of Heroic Strike.']],
  },
};
})(globalThis.GAME = globalThis.GAME || {});
