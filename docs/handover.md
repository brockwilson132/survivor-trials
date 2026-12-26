# Handover: how people and the player move (branch improve-movement)

Brock's words: "i also feel like the game mechanics of movement especially when in the prematch feel bad ... super lifelike and i want that to be here too." It was unclear whether that meant the player's own movement or other people's, so this covers both. Brock wants design decisions made without questions, and asked for the code to be written in the cloud, not on their Mac. Another thread, improve-lifelike, owns how people look and merges after this branch.

## Done
- **Others before the match** (`js/rivals-walk.js`): they walk to their places round furniture and each other, look first, turn, sit and get up. A scene sets `r.practice` and `r.seat`; `practice.from` is where they come in from.
- **Recorded motion** (`js/bodies-clips.js`, 190 KB, made by `tools/motion-build.mjs`; `js/bodies-motion.js` plays it): eight forward walks and one backward, nine ways of standing, two of talking, two each of sitting down and getting up. Feet are held in place (`Feet`). Running is still made by code.
- **The player** (`js/player-move.js`, `js/player-sit.js`, `js/player-view.js`): even acceleration, sliding along walls, people block the stick but never push the view, sitting on free seats before the match, black fades between places.
- **Match weight** (`js/rivals-move.js`): only for people within 40 m of the player.
- Merged main 4b3968c and improve-districts 447dcd9.

- **Training** (`js/rivals-drill.js`): people shoot, drill with blades, climb the wall, tie, dig, strike sparks and bandage, and rest and talk in between. Spoken to, they stop, turn, and go back to it after a while.
- **Sitting** (`BASE.bench` in `js/show-scenes.js`): several postures that change over time, hands at the height of the table; benches are stepped over (`stepin` in `js/bodies-poses.js`).
- **Feet** (`Feet` in `js/bodies-motion.js`): planted, or picked up when something still slides.
- **Stuck people** (`js/rivals-move.js`): whoever is held by a corner may pass it for 1.6 s, and nobody climbs slower than .24 m/s. Together with 21c9c44 from the arenas thread: 13.7 to 15 a match in the simulation. With everybody forced to move as if near the player: 18 with weight, 13 without.
- Merged main 17d84bc, districts c1eeb98 and routes 21c9c44.

## Tools
- `tools/people-film.mjs` films scenes, `tools/people-feet.mjs` measures sliding feet and turning to whoever speaks, `tools/people-walk.mjs` checks that everybody arrives, `tools/people-budget.mjs` counts calls, triangles and script time in the emulated headset (worst: 362,000 triangles in the corner of the training floor, limit 400,000).

## Left
- Never seen on a real Quest 3.
- `tools/show-prematch.mjs real` fails three checks about talks backstage on main 17d84bc and on c1eeb98 as well, so it is not from this branch. Not looked into.
- `tools/rivals-store.mjs` "packed up before the water comes" and `tools/survival-creatures.mjs` "climb out of a flood" fail by chance, the first also on main.

## Decisions
- Nothing moves the view unless the player asked for it. Sitting is one smooth move after a button press; supper starts seated, behind the fade.
- No change to the skeleton (27 bones, names, order) or to the `pose()` interface: improve-lifelike depends on them.
- `wayOf` gets a person's order (`orderOf`), not the number on the uniform, because two people from a district now share a number.
- The coach keeps `civil: true` in `js/show-coach.js`. It came from main and would have been lost in the districts merge.

## Pitfalls
- The original recordings were deleted. `motion-build.mjs` needs them again to rebuild: the 100STYLE files named near its end (Zenodo record 8127870), and CMU 14_31, 18_08, 19_08 and 75_19. Its header describes the folder. Both credits must stay in the README.
- `rivals-sim` without a player never counts anybody as near, so it does not exercise the new match movement. To test it, change `V.step(r, dt, d2 < 1600)` to `true` in a temporary copy of `js/rivals.js`. Done before the merges with 12 matches each way: stuck 59.4 old, 27.6 new; no warps; deaths by falling 0 old, 3 new in total, probably chance but not proven.
- Stuck counts vary from 6 to 188 between matches. Compare many, on the same seeds.
- `P.place` ends sitting. To place somebody seated, call `place` first and then `P.sit(seat, true)`.
- Run `node tools/build-files.mjs` last, after every change to `js`.
- Never use a bare `git stash`: the stash is shared between worktrees.
