# Handover: how people and the player move (branch improve-movement)

Brock's words: "i also feel like the game mechanics of movement especially when in the prematch feel bad ... super lifelike and i want that to be here too." It was unclear whether that meant the player's own movement or other people's, so this covers both. Brock wants design decisions made without questions, and asked for the code to be written in the cloud, not on their Mac. Another thread, improve-lifelike, owns how people look and merges after this branch.

## Done
- **Others before the match** (`js/rivals-walk.js`): they walk to their places round furniture and each other, look first, turn, sit and get up. A scene sets `r.practice` and `r.seat`; `practice.from` is where they come in from.
- **Recorded motion** (`js/bodies-clips.js`, 190 KB, made by `tools/motion-build.mjs`; `js/bodies-motion.js` plays it): eight forward walks and one backward, nine ways of standing, two of talking, two each of sitting down and getting up. Feet are held in place (`Feet`). Running is still made by code.
- **The player** (`js/player-move.js`, `js/player-sit.js`, `js/player-view.js`): even acceleration, sliding along walls, people block the stick but never push the view, sitting on free seats before the match, black fades between places.
- **Match weight** (`js/rivals-move.js`): only for people within 40 m of the player.
- Merged main 4b3968c and improve-districts 447dcd9.

## Half done
- **The freeze** a browser test found on 0d15a84: people who had to turn more than 40 degrees on the spot could stop for good. Fixed with `w.seen` in `W.step`. `tools/people-walk.mjs` finds nobody frozen in seeds 21 and 22, six stages each. Not yet seen in a browser.
- **`tools/people-walk.mjs` still reports 6 failures**, each one person still walking at the end of arrival, wait or wings. Not looked into. They may be ordinary late walkers (in wait, people come out of the door one by one; in wings, one walks over to the player to offer something) or a real detour or jam. Find out which before changing the check.
- In the same run 21 or 22 of 23 people were still walking 14 s into training. That may be only the distance across the hall. Check that they reach their stations soon enough to be seen practising.

## Left
- Read the rest of the browser results from the thread "Test the fourth update": looks, stuck counts, frame time. Run in a browser: `tools/player-test.mjs` (with and without `--real`), `rivals-prematch.mjs`, `show-prematch.mjs`, `player-body-xr.mjs`. Look at real bodies sitting: supper, holding room, backstage, and the player's own legs when seated.
- improve-districts was still changing (holding room seats, 17 of 23 used), so expect one more merge.
- After the merge, check that fewer people in full detail in the rooms (`js/bodies.js`) still looks right with the clips and planted feet.
- `rivals-sim` has not been run since the merges.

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
