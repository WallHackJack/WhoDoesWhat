# Changelog

The same releases the About window shows, for reading outside the game. The
list the window draws lives in [Releases.lua](Releases.lua); update both when
cutting a tag.

## 2.3.0 — 2026-12-28

- Classic Era and WoW Forever: a new Blasted Lands tab adds up the reagents
  and gold for the Blasted Lands buffs you want, and shows how many reagents
  you already have.
- Classic Era and WoW Forever: the status bars are shorter, with similar
  elixirs sharing one bar. Click More at the bottom for a bar each.
- Buff Checklist: rogues can right-click a poison they're out of to craft
  one, and the tooltip says which reagents are missing.
- WoW Forever: Raid Prep now includes Magic Resistance Potions, Juju Ember
  and Juju Chill.

## 2.2.1 — 2026-12-28

- WoW Forever: a new Raid Prep bar at the bottom of the Buff Checklist opens
  to the potions, runes, explosives and slaying potions for your spec, with an
  X on any you're out of.
- Buff Checklist: consumables show a cooldown swirl, so you can see when the
  next one can go.
- Buff Checklist: while you eat, a red X marks anything that would interrupt
  it, such as jujus and scrolls.
- WoW Forever: the Buff Checklist no longer mixes up a sacrificed Voidwalker
  and Felhunter, and names both usual sacrifices for Demonology and Destruction.
- Buff Checklist: after the wrong Demonic Sacrifice, right-clicking the demon
  slot summons the demon you picked.

## 2.2.0 — 2026-12-28

- New Shaman Totems section: assign each shaman an Earth, Fire, Water and Air
  totem, or let Auto fill them in by priority.
- WoW Forever: the new raid page shows role icons, the highlight on tanks to
  promote, and your party's roles outside a raid.
- More food buffs count, such as Blessed Sunfruit, and so do WoW Forever's own
  elixirs.
- WoW Forever: ranged hunters get a Ranged AP slot that takes only Juju Might,
  shown while they have one.
- Buff Checklist: the weapon enchant slot is now called Stone or Oil, and on
  WoW Forever shaman imbues and warlock stones get their own slots.
- Buff Checklist: a consumable someone else put on you, such as Juju Power,
  fills its slot.
- Buff Checklist: when an item runs out, your own pick comes back once you have
  more.
- Buff Checklist: warlocks with the right Demonic Sacrifice buff no longer get
  the missing demon warning.
- Classic Era: Firepower and Arcane elixir slots appear in the Buff Checklist
  while Dragonbreath Chili is up.
- The Members tab warns when someone who isn't a tank is still marked as Main
  Tank.
- WoW Forever: fixed raid spec detection getting stuck, and tanks already
  promoted to Main Tank being reported as needing it.
- WoW Forever: paladins running PallyPower are now detected, and blessing
  assignments sent either way land on the right player.
- PallyPower: paladins from another realm are matched, and on Classic Era
  hunter pet blessings show on its pet button.

## 2.1.8 — 2026-12-15

- WhoDoesWhat now records the consumables you use on each boss pull and shares
  them with other raiders running it, ahead of a Consumes tab in a later
  release. `/wdw consumes off` turns it off.
- Strength scrolls and elixirs are only suggested for melee, so ranged hunters
  are no longer asked for them.
- WoW Forever: ranged hunters get Kings, then Wisdom, then Might; Survival
  keeps Might high.
- WoW Forever: Blessing of Light is gone from blessing orders, pickers and
  rules, matching its removal from the game.
- WoW Forever: Fortitude and Greater Fortitude elixirs fill the Max Health
  slot.
- Fixed a "secret string value" error from talent inspection in battlegrounds.

## 2.1.7 — 2026-12-10

- Status bars on Classic Era and WoW Forever: a row per elixir type, and a
  Divine Spirit row that spirit scrolls and elixirs also fill.
- One School Power row for the fire, shadow and frost elixirs, counting each
  school a raider wants.
- A Healthstones status bar showing who carries one, shared between raiders
  running WhoDoesWhat.
- Stamina, Spirit and Intellect consumables step aside while a priest or mage
  is in the group.
- WoW Forever: Cleric's Elixirs for healers, the four Natural flasks, Greater
  Mageblood and Elixir of the Grizzly.
- WoW Forever: holy and discipline priests and holy paladins get Wisdom before
  Kings.
- Buff Checklist: Bogling Root and Dragonbreath Chili icons for tanks and
  melee.
- Buff Checklist: asks before drinking a flask from right-click, and can hide
  its background.
- Fixed Buff Checklist buffs staying lit after running out in combat on WoW
  Forever.
- Fixed raid-style party frames showing the corner role icon in band mode.

## 2.1.6 — 2026-12-07

- Lower CPU use, most of all in raids with raid-frame role icons on, and from
  glowing icons.
- WoW Forever: the Buff Checklist predicts Well Fed when you start eating
  before combat.
- WoW Forever: Elixir of the Phalanx fills both the Armor and Max Health slots.
- WoW Forever: 31 more experience foods in the food picker.
- WoW Forever: fixed a raid-frame role icon error in instances.
- A Max Health elixir slot on the Buff Checklist while you're in a group; the
  Fortitude elixirs moved there.
- Empty consumables on the Buff Checklist turn red under their X.
- The alcohol buff is checked only in raids by default.
- Lost-buff alerts name a two-name buff once: "Mark of the Wild lost!".

## 2.1.5 — 2026-11-30

- WoW Forever: picking a pet on the Buff Checklist summons it, and
  right-clicking the pet icon dismisses one that's out. No more "allow custom
  scripts" prompt.
- WoW Forever: Elixir of Strength counts as a strength elixir.
- WoW Forever: fixed errors after leaving a raid while still in the instance.
- A Buff Checklist slot whose item ran out switches to another of its kind in
  your bags.
- Fixed "lost" alerts repeating while a lower rank of the buff is still on you.
- Lost-buff alerts wait a few seconds after a loading screen.
- Thorns goes only on tanks when there's a tank anywhere in the group.
- Spell and item ids on tooltips show only while Shift is held.

## 2.1.4 — 2026-11-18

- WoW Forever: a companion pet icon on the Buff Checklist. Pick from your
  collection; right-click summons.
- WoW Forever: an Arcane Censer icon while the censer is in your bags, warning
  from 30 minutes.
- WoW Forever: the sleeping bag icon shows the bag until it's laid, and warns
  from 15 minutes.
- WoW Forever: Sweetpaw Jam counts as buff food.
- WoW Forever: buffs from raiders no longer show as cast from outside the raid.
- WoW Forever: fixed talent errors repeating every 30 seconds.
- The sharpening stone or weightstone icon follows a swap between sword and
  mace.
- Entering combat while dragging the checklist or a bar puts it back.

## 2.1.3 — 2026-11-12

- A red message in the middle of the screen when a Buff Checklist buff drops
  off you. Turn it off in General > Alerts.
- WoW Forever: the Buff Checklist shows the Camp Tent, with a green "Camping
  Tent available!" message when it can be pitched again.
- WoW Forever: paladins with Holy Shock and the most points in Retribution are
  detected as Shockadins.

## 2.1.2 — 2026-11-09

- The Buff Checklist is out of beta and on by default.
- WoW Forever: the Buff Checklist shows the Cozy Sleeping Bag buff with its
  stacks and a countdown to the third. Choose when it shows in Checklist
  settings.
- New Alerts in General settings: an on-screen message, sound and chat line
  when the sleeping bag reaches 3 stacks or a food buff is renewed.
- Rumsey Rum Light counts as alcohol.
- The Buff Checklist and bars no longer drift from where you put them after a
  restart.

## 2.1.1 — 2026-11-07

- Roles you pick by hand, custom roles included, stay put when talent points
  are spent while levelling. A respec or dual-spec swap still updates them.
- WoW Forever: buffs are hidden for your whole time in a dungeon, not just in
  combat. The Buff Checklist turns red and reads "(Restricted)" while they
  are.
- WoW Forever: while restricted, food, elixirs, scrolls, stones, oils and
  poisons used from the Buff Checklist start their timers, and buffs you came
  in with keep counting down.

## 2.1.0 — 2026-11-06

- The Warlocks section is now Debuffs, with new rows for Curse of Tongues,
  Hunter's Mark, Scorpid Sting, Demoralize (a warrior's Shout or a druid's
  Roar), Thunder Clap and Judgement of Wisdom. Improved Healthstone ranks
  have a row of their own.
- WoW Forever: Faerie Fire and Curse of Recklessness don't stack, so the
  Recklessness row takes a warlock or a druid, and the Calculator values
  Faerie Fire there.
- WoW Forever: Curse of Shadow is gone and Curse of the Elements covers all
  four magic schools. The board has no Shadow row, Auto fills only Elements
  and Recklessness, and the Calculator counts Elements over fire, frost,
  shadow and arcane.
- WoW Forever: Salvation is gone, so it is no longer planned or tracked
  there.
- WoW Forever: new Shockadin and Smite roles for the damage builds in the Holy
  Paladin and Discipline Priest trees, with caster blessings and no Might. Set
  them by hand for now; talents still read as the healing spec.
- WoW Forever: the Melee Hunter role is gone, since Survival is the melee spec
  there. Survival hunters get Battle Shout, and a saved Melee Hunter moves to
  Survival.
- WoW Forever: the Warrior Bar is switched off for now. The game hides buffs
  in combat there, so it had nothing live to show. Your bar settings are kept.
- WoW Forever: in combat, where the game hides buffs, Buff Checklist icons
  keep the last state seen without a glow. Timed buffs keep counting down,
  and show "?" once their time should have run out.
- WoW Forever: rogues get a poison icon per weapon, next to the stone or oil
  one, since both can be on a weapon at once. The stone and oil pickers no
  longer offer poisons.
- WoW Forever: the Buff Checklist sees Trueshot Aura in Forever's talent tree.
  Every hunter was reading as untalented.
- Classic Era and WoW Forever: scrolls and elixirs of the same stat share one
  Buff Checklist icon: Strength, Agility, Attack Power, Armor, Stamina,
  Intellect and Spirit. Fortitude and Arcane Intellect fill their stat too.
- Buff Checklist: a Tracking icon for Find Herbs, Find Minerals and Find Fish,
  for anyone who knows one. Switching trackers keeps it lit.
- Buff Checklist: poison charges show in orange, weapon icons are marked M or
  O, and countdowns draw over the other icon text.
- Buff Checklist: a picked consumable with none left in your bags shows the
  red X. Red X icons don't glow or show a count, and sit at the end.
- Buff Checklist: new "Hide others' buffs in combat" setting, off by default.
  From the pull until the fight ends, it shows only your own buffs.
- Buff Checklist: on TBC Anniversary, a Scroll of Protection icon for tanks,
  under "Track scrolls", and one icon for the Crystals of Vitality, Insight
  and Ferocity, behind a new "Track Bloodmyst crystals" setting that starts
  off.
- Buff Checklist: asking for a pet buff names your pet in the message.
- Thorns: a party with no tank counts everyone in it.
- Raid tab: Set Role is the first entry in a member row's menu. Those rows had
  no WhoDoesWhat entries before.
- A stranger's unit tooltip no longer sticks on screen after their talents
  come in.
- No longer marked out of date on the TBC Anniversary client.

## 2.0.8 — 2026-10-04

- WoW Forever: the addon recognizes the client again. The latest beta build
  changed how it identifies itself.
- WoW Forever: hunters are detected as the right spec. Every hunter was
  reading as Beast Mastery.
- WoW Forever: pets are left out of buff planning, tracking and the Buff
  Checklist, since no raid buff lands on them there.
- WoW Forever: the Buff Checklist offers Skywall Souffle and Twice-Spiced
  Raptor Slice.
- Buff reminder whispers name a pet by its own name, "Broll (Rexxar's pet)",
  instead of saying its hunter is missing the buff.
- Translations made on the CurseForge page now ship with the addon.

## 2.0.7 — 2026-09-27

- WoW Forever: the Raid tab lists your party when you're not in a raid, and
  shows just you when you're solo. Each row has class, name, level, role (with
  a tank/healer/dps badge), talent points and zone. Hover a row for a tooltip,
  or click it for the unit menu.
- Raid frame role icons stay on top of the health bar on every client. The
  Anniversary client started drawing the bar over them the same way Forever
  did.
- WoW Forever: WhoDoesWhat's options in the unit menu no longer land inside
  Blizzard's first section.
- Class, spell and blessing names read exactly as the game client shows them.
- Shorter, plainer tooltips and settings text.

## 2.0.6 — 2026-09-26

- WoW Forever: roles are auto-assigned from talents again, for yourself and
  for group members at any distance. Forever replaced the old talent trees,
  so nobody was being detected before.
- Unit tooltips can show the spec of players outside your group, read from
  their talents, or "No Talents" in red. On by default; turn it off under
  Settings > General.
- Raid frame role icons stay on top of the health bar, including right after
  a group forms and, on WoW Forever, as players move in and out of range.
- Raid frame role icons dim with out-of-range players.
- On WoW Forever, buffs cast during combat count as landed right away,
  instead of reading as missing until the fight ends.
- WoW Forever: names show as "First L" and paladin icons carry both initials.

## 2.0.5 — 2026-09-26

- Paladin Bar now casts on WoW Forever. The addon understands Forever's
  first-and-last-name characters everywhere, and the bar's pop-outs show first
  names only.
- Settings reset buttons behave the same on every page.

## 2.0.4 — 2026-09-19

- Raid frame icons and bands are drawn on a layer of WhoDoesWhat's own instead
  of onto Blizzard's raid frames. On WoW Forever that stops the client erroring
  on its own raid frame code every frame, thousands of times over with Edit Mode
  open. Everywhere else it fixes a band that could sit behind the health bar
  instead of over it.
- Buff Checklist: the whole Classic cooking book is offered on WoW Forever. That
  client puts a Well Fed buff on food that buffed nothing on Era, so the
  checklist sees anything you cooked and not just Peace Tea.
- Buff Checklist: pop-out pickers close when a pull starts on WoW Forever. Left
  open they were stuck on screen for the whole fight, and that client will not
  let the addon hide them once combat has begun.
- The minimap button starts in the upper right on WoW Forever, where the
  client's queue eye sits on the spot it used to take. A button you have dragged
  somewhere stays where you put it.
- Fixes on WoW Forever, where the client refuses to tell an addon about certain
  units: unit tooltips no longer error on things hovered in a dungeon, a buff
  from a friendly NPC no longer breaks buff tracking, and the inspect library
  stopped throwing errors blamed on WhoDoesWhat while loot is rolling.

## 2.0.3 — 2026-09-17

- Paladins are no longer assigned blessings they have not trained yet: their
  level says what they can cast, so it works for a paladin running no addon at
  all. WoW Forever for now; Classic and TBC still go by talents alone.
- Role change announcements are off by default. Setting up a board meant a burst
  of them in party chat, which is a poor introduction to an addon nobody else is
  running.
- New setting: spell and item ids on tooltips, for reporting a consumable the
  checklist doesn't know yet. On by default on Forever, off elsewhere.
- Buff Checklist: Peace Tea, and Forever's own Well Fed buff is recognised.
- A welcome notice on Forever, once per character, saying where the addon lives
  and what the client's restrictions cost.
- Fixes: the Paladin Bar failed to build on Forever, and its range checks errored
  on values that client will not let an addon read.

## 2.0.2 — 2026-09-17

- World of Warcraft: Forever support. The client is recognised on its own, and
  the spell, item and talent functions it removed are bridged, so every feature
  loads as it does on Era.
- Where Forever hides combat data mid-fight, buff tracking holds its last
  reading rather than flagging the raid unbuffed, the bars keep their colours,
  and the status bars step aside until the fight ends.
- On the Forever beta, where no addon can compile a secure snippet, the
  checklist pop-outs, the paladin bar's hover menus and its cast rotation fall
  back to plain handlers that work out of combat.
- Unit tooltips show their role line again on clients without the old tooltip
  hooks.

## 2.0.1 — 2026-09-16

- Buff Checklist: armor swappers for mages and warlocks, a warlock demon
  swapper, mana gems with cooldowns and self-buff reminders. Weapons show their
  actual enchant and suggest sharpening stones or weightstones to match.
- Buff Checklist: Roomy, Snug and Compact spacing, an optional "From Others"
  line, and Shift-Right-Click anywhere to open settings.
- Buffs are tracked by spell id rather than English names, so non-English
  clients work; food, Windfury and weapon enchants are matched by id, and Era
  gets an alcohol slot.
- Fixes: dropdown menus stay open while views refresh, scrolls are cast on you
  instead of your target, tooltips no longer cover pop-outs, and pickers fill in
  once item names load.

## 2.0.0 — 2026-09-15

- WhoDoesWhat is one tabbed window now: Members, Blessings, Assignments, Buff
  Grid, Calculator and Settings. The old separate windows and toolbar are gone.
- A new navy-and-gold look across the main window and every bar.
- Blizzard's Raid tab shows each member's role in place of level and class.
- Blessings get their own tab, with PallyPower differences in plain view.
- Added the Buff Checklist (Beta): every buff your character should have, from
  blessings to weapon enchants. Pick consumables from your bags even in combat,
  swap auras and aspects, and keep your hunter pet buffed.
- Battle Elixir and Guardian Elixir status rows on TBC; a flask fills both.
- The Curse Calculator has been updated and moved to its own tab.
- Settings are split into tabs, each with its own Reset Defaults. Roles moved in
  as a tab, and a buff's options open beside the table.
- Drag rows to reorder buff lists.
- The Paladin Bar and Warrior Shout Bar each get an icon size, glow style and
  glow colours.
- The Warrior Shout Bar keeps separate settings for non-warriors, who click a
  shout to ask for it in party chat. New: hide when I have it, hide coverage
  numbers, and a countdown timer.
- Raid frame role icons can be outlined in tank, healer and DPS colours.
- Food whispers say whether a hunter or their pet is unfed, and whispers and
  announces rescan first. Announces only name buffers when talents narrow it
  down.
- Healthstone tooltips name the warlocks who can make you one.
- Saving a raid role pushes its blessings to PallyPower right away.
- Shift-Right-Click the PallyPower status row to open its blessings window.
- No more popup when the leader's board replaces yours on joining. Thorns is off
  the Buff Grid by default.
- WoW Forever is treated as Classic Era without buff talents.

## 1.2.0 — 2026-09-08

- Added the Warrior Shout Bar: one clickable icon per shout, counts relevant
  party members. Added "melee" hunter role.
- The Paladin Bar can stand up as a vertical column, with per-class expiry
  countdowns, an aura picker that casts, and an alt-right-click switch that
  hands the raid over to PallyPower.
- WhoDoesWhat roles can be drawn on Blizzard's raid frames, in five styles from
  a round replacement icon to a faded band down the health bar.
- Shift-left-click a status bar to whisper whoever can fix it — the paladins,
  the priests, or everyone still needing to eat.
- Status bar announces and whispers now count forwards, name the stragglers only
  while there are few of them, and are signed like every other message the addon
  sends.
- Status bar rows glow in a highlight style of your choosing, in a color of your
  choosing, with a live preview in the settings.
- Divine Spirit is tracked on TBC, including who can cast it at all and who
  would have to respec first.
- Buffs cast by somebody outside the raid are counted as missing, and named
  separately in the tooltip.
- Hunter pets are matched for blessings across every paladin rather than the
  leftovers, and a Steam Tonk is no longer mistaken for one.
- Paladin Trash Tank is now Threat Tank, and the Arms and Enhancement icons were
  refreshed.

## 1.1.0 — 2026-08-20

- Shift-right-click a status bar to announce who is still missing that buff in
  raid chat; editing moved to alt-right-click.
- Action Items folded into the Members window: roles, talents, and what needs
  fixing in one place.
- Ignore a blessing for part of the raid — "Sanctuary except for Tanks" is now
  one rule.
- A paladin running without PallyPower announces themselves to it, so they can
  be given assignments.
- Raid assistants can set group roles by hand again.
- Large-raid performance pass; the biggest gains are in a 40-man with several
  paladins.

## 1.0.11 — 2026-08-11

- Reworked Action Items and gave it a WDW Status row, with a Talents column in
  place of the old fix buttons.
- Added "Hide when nothing is yours to fix" to the Action Items status row.
- Roles that disagree with the last talent scan are now flagged.
- Custom roles are shared with the raid, and default role overrides now apply to
  the raid instead of per profile.
- Gave the roles grid its own row of column headings.
- Paladin auras are picked from a hover grid instead of cycling.
- Sated glows when a lust leaves raiders behind.
- Hunter pets show their own name, with the owner behind it.
- The promote prompt now reaches every assistant, including after a late
  promotion.
- Rebuilt the buffing rules and consolidated blessing fallbacks; the
  best-available rule relaxes in combat.
- PallyPower fixes skip roleless raiders, and the "upsetting the raid" warning
  only appears without rights.
- Status bars are on by default, with clearer shortcuts.
- Fixed accented names rendering half a byte as their initials.
- Fixed roster repaints closing an open role dropdown, and a stale cache replay
  claiming a respec.

## 1.0.10 — 2026-08-06

- WhoDoesWhat no longer changes anyone's Blizzard group role on its own.
- Added the Action Items window: group roles that don't match, and tanks not
  promoted to Main Tank.
- Added an Actions button to the main window that glows when something needs
  fixing.
- Added a setting to stop WhoDoesWhat touching Blizzard group roles entirely.
- Main tanks are no longer demoted during a fight.
- Custom roles now require a name, a class, and a group role.
- Show WhoDoesWhat roles in Blizzard unit tooltips, with optional class details.
- Added a paladin blessing-spread overview to the PallyPower Differences window.
- Added aura and Righteous Fury helpers to the Paladin Bar.
- Added right-click shortcuts, tooltips, and per-row options to the status bars.
- Added a settings cog to the Buffing Grid, and retired its Rescan button.
- Fixed debuff bars hiding at full saturation.

## 1.0.9 — 2026-08-03

- Added support for improved thorns.
- Added Minimap Button with shortcuts.
- Improve Buff Tracking options for status bars + Grid.
- Respect PallyPower Free Assignment permissions.
- Improved PP buff-source mode, and diffs page.
- Added About section with Update Notes.
- Count only meaningful PallyPower blessing optimizations.
- Use PallyPower talent data for unknown paladins.

## 1.0.8 — 2026-08-01

- Added WDW and PallyPower assignment-source modes.
- Added PallyPower synchronization without requiring PallyPower locally.
- Improved the main board, read-only views, and live buff-status whispers.

## 1.0.7 — 2026-07-30

- Added the observed PallyPower mirror and Buffing Grid source comparison.
- Synchronized Paladin buff strategies and direct talent observations.
- Added configurable status checks and improved buffing priority.

## 1.0.6 — 2026-07-29

- Added live core raid-buff coverage and expanded status bars.
- Improved Paladin coverage controls, pet blessings, and buffing menus.
- Added clearer addon-presence and version information to raid roles.
