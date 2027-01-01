# WhoDoesWhat — agent instructions

WhoDoesWhat is a Lua 5.1 addon for the WoW TBC Anniversary client. The checked-out repository is also the user's live addon directory, so source files must remain directly loadable by the game.

For the user-facing overview, see [README.md](README.md). For the detailed implementation reference and historical client observations, see [DEVELOPMENT.md](DEVELOPMENT.md). Treat that document as context, not authority: verify behavior against the current code and client before relying on it.

## Non-negotiable rules

- Never edit `Libs/`. Bundled libraries are read-only; customize through addon-owned wrappers or overlays.
- Keep Lua compatible with Lua 5.1 and the current Classic client API.
- Read class, spec, role, ability, icon, and color metadata from `WhoDoesWhat.Classes` and the other tables in `Data.lua`.
- Keep `Assignments.lua` model-only. UI frames belong under `Views/`.
- Preserve the load order in `WhoDoesWhat.toc`; files may localize globals defined by earlier entries.
- Use `WhoDoesWhat:Print(...)` for verbose development logging.
- New or edited user-facing text goes in `Locales/enUS.lua` under a short key and is read through `L` inside functions, never at file scope (the player's Language is only known after `OnInitialize`). Chat messages use `WhoDoesWhat:ChatLocale()`, whispers `WhoDoesWhat:WhisperLocale(name)`. A string with one input may use `%s`/`%d`; one with two or more names them (`{name}`, `{count}`) and is filled with `Fill(L.KEY, { name = ..., count = ... })` from `Locales/Locale.lua`, so a translation can reorder them. Developer logging, sync payloads, saved-variable values and slash-command words stay English literals.
- Do not treat comments or historical client observations as proof of API behavior. Trace callers and verify uncertain behavior.
- Preserve unrelated user changes. Do not edit generated or bundled files to work around addon code.

## Architecture

- `WallhackUiKit.lua`: addon-agnostic window chrome and widget kit at `ns.UI` (windows, panels, tooltips, scroll areas, section boxes, dropdowns, checkboxes, sliders, arrow buttons, the colour picker, movable on-screen bars). Put reusable UI here, not in a view.
- `Locales/`: the language registry (`Locale.lua`, WDW's own rather than AceLocale, so two languages can be read at once) and one strings file per language. `Pseudo.lua` is a developer-only bracketed test language, never packaged.
- `Core.lua`: addon initialization, AceDB defaults, and saved-variable migrations.
- `Data.lua`: shared class/spec/role/ability metadata and customization storage.
- `Permissions.lua`: leader-owned board editing rules.
- `TalentScanning.lua` / `BuffTracking.lua`: talent and live blessing state.
- `Assignments.lua`: assignment model and paladin-buff computation.
- `AssignmentsActions.lua`: tank, CC, and misdirect mutation API.
- `TotemAssignments.lua`: shaman totem model (per-shaman totems, spots, Auto priority).
- `PoisonCrafting.lua`: crafts a rogue poison you are out of, from the Buff Checklist.
- `ConsumeLedger.lua`: who used which consumables on each pull, and what they cost (the Consumes tab).
- `Tools/ReadCombatLog.cmd`: run outside the game; hands WoW's combat log to the consume ledger through a generated addon, `WhoDoesWhat_CombatLog`. Not packaged.
- `docs/`: the web page (GitHub Pages) that turns a combat log or a Warcraft Logs report into text for the Consumes tab's Import window (`Views/ConsumesImportView.lua`). Plain HTML and JavaScript with no build step. `docs/raid.js` sorts uses the way `Tools/ReadCombatLog.ps1` does, so change them together; `docs/items.js` lists the consumables the page can name, so add new ones from `Data.lua` there too. Not packaged, and it never holds credentials: visitors enter their own Warcraft Logs client ID.
- `docs/replay/`: the boss replay player, in an iframe made when the Replay tab is opened. Its engine and fights are written elsewhere and copied in by `Tools/SyncReplays.py <engine folder>`, so change them there, not here. A fight must play any pull, wipes included: no times or raiders from the pull it was built on. `docs/replays.js` reads the data out of a combat log.
- `docs/game/`: a boss replay to play (address only, linked from nowhere): `boot.js` starts it (every start first asks for the newest page, so files of two versions never mix; the opening screen stays until the fight is drawn and says so if that fails), `pull.js` takes a pull from the raids kept in the browser or makes one up, `sim.js` holds the rules all bosses share, `sonya.js`, `chillhowl.js`, `tangleclaw.js`, `dellynar.js`, `onyxia.js`, `khalith.js`, `amethrax.js`, `sayaad.js`, `gharalis.js`, `kathris.js`, `umbrinoth.js`, `gloomlurker.js`, `bandalar.js`, `sylvestris.js`, `time-lost-battalion.js` and `decay.js` everything one boss does (what such a file has to have is said at the top of `sonya.js`; a new one also goes in the list in `boot.js` and gets its 3D model, light and acts for the opening screen in `SHOWS` in `stage.js`), `dummies.js` the training yard (four groups of dummies, one fight after another: 3 seconds without doing anything put everything back; its room, model and picture are in `docs/game/dummies/`, not among the replays; `g.fighting()`, `g.time()` and `g.zero` in `sim.js` are for it, so ask those and not `g.t` whether and how long a fight has been on), `packs.js` reads the kept raids in a worker, `level.js` brings all teammates to the chosen percentile of their spec (99, 95, 80, 50, 10; healers too) from a few public averages, never the player's own, `threat.js` picks whom a boss goes for when his tank's threat is cleared, and lets the tanks win him back (any boss's file can use it), `crew.js` gives the raid one or two healers (up to ten with 20 raiders or more) and tanks if asked (who respecs, what the tank who stays takes over; it marks rows of `P.hits`, see its top; `g.how.tanks` and `plan.thin` tell the fights), `menu.js` and `menu.css` are the opening screen, which lists `G.SPECS` and `G.BOSSES` by itself, `specs.js` says at its top what a playable spec's file has to have and lists those files, `guides.js` is how to play each spec in words (a new spec gets an entry there, its top says what goes in; when an ability's rules, a grade or the bars change, read the spec's entry again), `guide.js` and `guide.css` show it from the opening screen, from pause and at `/game/#guide-fury`, `bars.js` says which ability and key is on which button (the player's own or the first layout) and which keys move the player (`G.MOVES`, each spec's own; never ask for W, A, S, D or Space by name, ask `hud.moves`), `import.js` and `import.css` are the window that brings bars in from the addon Myslot, `myslot.js` reads its text and fits WoW's bars, keys and macros onto ours (a new class or spec with stances or forms gets its lines in `MAIN`, `STANCE`, `FORMS` and `ORDER` there; a potion or trinket in `BAGS` and `ITEMS`), `spell-ids.js` is made by a script: an ability missing from it can't be imported, `druid.js` holds what all druids share (forms, resources, spells) `feral.js` the cat and the bars every druid begins with, `balance.js` the moonkin (Eclipse, Nature's Grace, spells measured in a raid's log) and `resto.js` the healer (heals over time, Swiftmend, Wild Growth; its `hots` get places of their own on the raid frames, with the seconds left), `bombs.js` aims what goes to a place on the floor (`aim` on an ability) and has the dynamite and the sapper charge, `rogue.js` is the Subtlety rogue's (abilities, rules, first bar layout; nothing in the shared files names a class), `warrior.js` what every warrior shares (rage, stances, swings, abilities), `prot.js` the Protection warrior, `tank.js` everything about being the tank for any tank spec (threat, the boss following, his swings; what a boss's file adds for it is said at its top), `mage.js` what every mage shares (spells, Clearcasting, things in flight, Mana Shield), `arcane.js` the Arcane mage's own part, `fury.js` the Fury warrior's own part with its talent build as fixed numbers, `blows.js` its Execute, Whirlwind and Recklessness on screen, `caster.js` is casts, channels, mana regeneration and the cast bar for any spec that has them, `healing.js` the raid's real health for any healer (hits from the log, the other healers, heals on raiders, the healing meter; each file's header says how to use it), `frames.js` and `healing.css` the healers' raid frames in the middle, `paladin.js` what every paladin shares (seals, the echoes swings leave, judgements, auras, Consecration, the swing bar; its top says what was measured), `retribution.js` the Retribution paladin's own part, `hunter.js` what every hunter shares (Auto Shot and its bar, arrows in flight, traps, aspects, Feign Death, the cat; numbers from the logs at its top), `marksman.js` the Marksmanship hunter's own part, `priest.js` what every priest shares, `holy.js` the Holy priest's own part, `shadow.js` the Shadow priest's, `view.js` and `hud.js` draw it, `fog.js` is the fog of the shadow phase. `grade.js` writes the player's fight down as `docs/fights.js` would and has the site's own Subtlety sheet grade it live, so a change to the sheets shows there too; `awards.js` turns what bosses and specs report with `g.asked` and `g.unlucky` into the end card's awards; handled mechanics add up to 5 points on top of that grade, in the game only; `rewind.js` is Rewind (F4 or Ctrl+Z): it writes down what goes into a fight and plays it again from the pull up to 6 seconds before, so `reset()` has to set back everything a fight changes and nothing in the rules may read a clock, the page or what drawing worked out; plain values changed on `g.P` from outside are noticed, anything else from outside has to go through `g.press`; `mark.js` draws the Death Mark meter with `docs/replay/spec-rogue.js`. It uses `docs/replay/` as is, so after a change to that engine or to the fight of a boss that can be played, start a game once. The end of a fight is a small copy of the site's own report: `docs/game/ending.js` loads `docs/tempo.js` in a frame of its own and calls `WDW.raiderReport`, so changes to the site's rows show up there too; look at it after changing them. Every press there says what it did (`dealt`, `ticked` on a cast, written by `credit` in `grade.js` and drawn by `numbered` in `tempo.js`); a report from a log has neither. The same window holds the death report (`report()` in `death.js`) and the raid's meter with its toggles (`tally.js`: damage is counted live; without a healer playing, the others' healing and most damage taken come from the log). A fight at the dummies ends with it too and stands still under it (`g.shut`), so that Rewind can go back into it. The full report on a fight is `docs/game/report.html`, the same code in a page of its own; `keep.js` holds the newest twelve fights in the browser, apart from the kept raids.
- `Sync.lua`: versioned AceComm board synchronization.
- `PallyPowerBridge.lua`: computed-plan translation to PallyPower.
- `UnitMenuExtensions.lua` / `RaidMenuExtensions.lua`: Blizzard UI integration.
- `Views/SectionKit.lua`: section-agnostic UI primitives.
- `Views/Sections/`: the five hard-coded assignment sections.
- `Views/Settings/`: one file per Settings page, registered through `SettingsKit.lua`; `Views/AddonSettingsView.lua` lays them out as tabs.
- Other files under `Views/`: complete windows and panels.

## Important invariants

- Paladin coverage is computed from roster, roles, talents, and local rules; it is not stored as per-paladin assignments.
- Hunter pets are derived virtual members used only by paladin-buff planning.
- Only the elected Blizzard-role authority writes other players' Blizzard role flags.
- Every shared board mutation must remain permission-gated and sync-safe.
- Secure buffing-bar attributes are rebuilt out of combat and deferred during combat.
- Fake Raid is a solo-only development tool; never enable it in a real group.

## Working checks

There is currently no automated Lua test suite. For every change:

1. Inspect every caller of the changed function.
2. Confirm every first-party Lua file remains present in `WhoDoesWhat.toc`.
3. Run `git diff --check`.
4. Exercise the affected flow in the game client; use Fake Raid only while solo.

## Releases

- CurseForge packages tagged commits; plain pushes to `main` do not release.
- Use tags such as `1.0.3` without a `v` prefix. Tags containing `alpha` or `beta` set that release channel.
- `WhoDoesWhat.toc` keeps a literal Interface number for the live checkout. The packaged `## Version` is supplied from `@project-version@`.
- Before committing a tagged release, update the debug-block literal `## Version` in `WhoDoesWhat.toc` to exactly match the intended tag, add the dated release summary to `Releases.lua` and the same lines to [CHANGELOG.md](CHANGELOG.md), replace the contents of [RELEASE_NOTES.md](RELEASE_NOTES.md) with only that version's lines, and include all four in the tagged commit. CurseForge shows `RELEASE_NOTES.md` as the version's notes (`manual-changelog` in `.pkgmeta`): a plain bullet list, one line per bullet, no heading. Between releases it can collect the next version's notes. The main-window title, About window, and peer-version warning read this release data in the live checkout.
- The addon-version simulator is clone-only developer tooling. Keep every related Lua entry point inside BigWigs `--@do-not-package@` blocks and verify it is absent from the generated release directory.
- Keep repository-only documentation excluded in `.pkgmeta`.
