# Handover: districts (branch improve-districts), 2026-12-26

## What was asked for
- Brock: "i also want 12 districts not just 10, and a boy and girl from each". "the district concepts need to be evolved". "everyone should be wearing the same uniforms, not normal clothes. The uniform can change depending on the arena."
- Brock, newest: "there shouldn't be a "fencer and paramedic" anymore. We are using the districts, not these categorical players." This is NOT started, see "Left".
- Brock wants design decisions made without questions. No pull request unless asked.

## Done
- 12 districts, 24 people (18 to 23), a boy and a girl from each: js/districts.js, js/rivals-roster.js.
- District concepts in play: js/districts-ways.js (data), js/show-home.js (rules), docs/DISTRICTS.md (written up).
- One uniform for all, with the district number. District colors only on interview night.
- Merged with main 4b3968c. In show-coach.js the coach keeps civil clothes and our district wording. `folk()` in ui-menu.js reads ROSTER, so it holds 24 (or 25 with your own person), by reading only.
- Fixed after the cloud test: gift notes shrink to fit (show-drums.js); your own body and sleeves take the stylist's colors (`paint` in player-body.js, `look(l, worn)` in player-hands.js); everybody waiting gets a seat (show-scenes.js); `fire` icon (ui-draw.js); roomier contestant card (ui-menu.js); districts and 24 doors in tools/show-stubs.js.
- Opening time: a board tile is now painted over three calls (face, words, upload), and a frame that looked for a path does one thinking job instead of two (rivals.js). The board repaint was about 10 ms on 1 frame in 15, which is more than 5% of frames, so it is probably what set the 6.2 ms figure. NOT measured in a browser yet.

## Checked since those fixes
home-test, build-test, show-toll (before the merge with main), and syntax of every changed file. NOT looked at in a browser: none of the visual fixes above. NOT run since: save-test, facility-test, show-draw, show-prematch, rivals-talk, days-test, voice tests.

## Half done: people who get stuck
- 40 local matches (`tools/rivals-stuck.mjs`, seeds 2 to 41): usually 3 to 30 stuck counts, but 89 in seed 6, 117 in seed 20 and 165 in seed 32.
- In all the bad ones it is ONE person on ONE trunk or ladder, `climbing`, for 5 to 13 minutes, gaining about a metre a minute: seed 6 Graça at (-13,28), seed 20 Bao at (17,67), seed 32 Marisol at (-34,44), seed 11 Clive at (44,-6), seed 27 Lyle at (38,2).
- Not proved yet. Suspicion: in rivals-move.js, `progress` after 2 jams calls V.stop, then V.stand lets them hang 3 s and sink .9 m/s to the water, and they start the climb again. Exhaustion slows the climb too. Print stamina, fx.speed, fx.grip, dy and h while it happens. Not known whether it is from the district work or was there before (most before was 78).
- Trap: a seed only repeats if the matches before it in the same run are the same. Seed 32 alone is a different match from seed 32 after 2 to 31, so rivals-trace.mjs on a single seed did not show it. Trace inside rivals-stuck.mjs instead.

## Left
1. **No jobs or types for anybody**, anywhere the player sees or hears one: wall, card, builder, board, interview, commentary, rivals' lines, coach, sponsors, README. A person is a name, an age, a district and a life. What they can do comes from the district's work, home, whether they trained for the Games, attributes and training: a believable mix with gaps. Partners share some of it and are still different people.
   - Shown or said (`tradeName` or trade words): ui-menu.js card, build.js (8), match.js, voice-chat.js, voice-brain.js, show-toll.js, show-scenes.js, save-parts.js, rivals-watch.js, rivals-deals.js, rivals.js; voice-host.js (WORK, WORKCARDS), voice-questions.js, voice-sense.js (`job`), voice-free.js, show-sponsors.js, show-producers-voice.js.
   - Rules that ask for a trade and should ask for a skill: combat-grapple.js:7 (wrestler), rivals-bridge.js:68 and survival-food.js:37,40 (fisher, harvester), rivals-deals.js:53,71 (fisher, conartist), rivals-fight.js:21,33,67 (fencer, butcher, paramedic, burglar), rivals-mind.js:89,92,106,118,119 (shepherd, harvester, mechanic, fisher, rigger), rivals.js:86 (rigger), show-drums.js:62 (mechanic), creatures-wasps.js (beekeeper).
   - AREAS in rivals-roster.js (Fight, Hunt, Water, Climb, City, Toil) groups people into types: the wall should group by district. `area` is also used for rules, colors and the builder, so find each use first.
   - `trade` is also an identity key: show-board.js `slot`, tools/rivals-sim.mjs, saves, faces of your own person (`trade === 'own'`). Move those to `id`, and keep reading old saves.
   - Tobias (achterberg) and Fiifi (asare) won too often before; Dorota (wielgosz) won 7 of 40 in the last set. Nobody should win far more than 1 in 24: check over at least 100 matches.
   - Other branches: improve-minds adds uses of tradeName (two) and of `trade` as an event, improve-movement adds none. There is no origin/improve-odds. An event or act called `trade` means swapping things and stays.
2. Finish the stuck people.
3. Browser: pictures of the visual fixes; script time in the opening (limit 4 ms, 95% was 6.2); 160 draw calls and 400,000 triangles for both eyes.
4. All node tests again, then 40 or more matches against main.

## Decisions
- Partners stand boy then girl; districts 1 to 6 across the top of the board and 7 to 12 below.
- Stances and skill changes in WAYS add up to 0 per district, so no district is ahead on paper.
- A district sends a gift at most twice a match, never the same one twice. Killing your own partner costs 14 favour.
- The number on the uniform is the district's; `orderOf` in uniform.js is personal and only shapes how somebody moves.

## Pitfalls
- Run `node tools/build-files.mjs` before every commit; files.json conflicts on every merge, just rebuild it.
- Match-shaping chance must use `G.rng()`.
- docs/DISTRICTS.md was generated once and then edited by hand.
- Old 20-person saves: make them with tools/save-old.mjs in a checkout of 1bbcb17, then open them here. Both kinds passed on 680cdf6.
- In show-home.js the player's `actor.body` is only a stand-in for wounds; the real one is `G.player.body`.
