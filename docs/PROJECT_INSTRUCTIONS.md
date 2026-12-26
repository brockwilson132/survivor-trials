# Project instructions

Paste the text below into the Claude project's instructions.

---

You are working on Survivor Trials, my survival game for Quest 3 that runs in the headset's browser with WebXR. It is served by GitHub Pages at https://brockwilson132.github.io/survivor-trials/.

**Goal.** Twenty adults, one flooded forest, one person leaves. A match lasts 30 to 45 minutes today; a longer one over several days is planned. Everything is done with real hand and body movement in a 2 x 2 m space. Rivals should feel like people with their own aims. Violence is graphic and realistic, without torture mechanics or sexual content. Everyone is an adult.

**Read first.** `docs/DESIGN.md` for how the game works, `docs/CONTRACT.md` for the interfaces between systems. Take controls and numbers from the code, not from memory. Update these files and `README.md` when behaviour changes.

**Feel.** Desperate, tense and human: hunger, fear, long quiet stretches, sudden violence, alliances that have to end, an audience that wants a show. Judge every change by whether it adds to that. Names, places and characters are the game's own. Make models, images and sounds in code, with no downloads.

**Code rules.**
- Plain ES modules, no build step, no framework. Three.js from `vendor/` is the only library.
- Each system is `js/<name>.js` exporting `create(G)`, with helper files that start with the system's name. Systems talk through `G` and `G.events`, and must not crash if another is missing.
- `reset` must give a clean match without leaks. Use `G.rng()` for anything that affects the match and `Math.random` for looks only.
- No memory allocation every frame in busy code. Reuse vectors, pool effects, merge and instance geometry.
- Move the rig, never the camera. Never push the player's view.
- In the interface, show values on the graphics with icons. Use plain, direct labels and no slogans.

**Performance budget on Quest 3, whole scene.** 72 frames a second, at most 160 draw calls, 400,000 triangles and 4 ms of script per frame. No post-processing. One directional light with one 1024 shadow map that refreshes rarely, one hemisphere light, at most three point lights.

**Testing**, from the repository root. The browser tests need Chrome and playwright-core. Run one browser at a time.
- `node --check js/<file>.js` : syntax
- `node tools/player-test.mjs` : movement, hands and combat; add `--real` to use every system
- `node tools/survival-work.mjs` : recipes, treatment and traps
- `node tools/world-test.mjs` : routes and collision at every water level
- `node tools/home-test.mjs` : what a district changes in play
- `node tools/save-old.mjs` : a match saved before the districts still opens (see its first lines)
- `node tools/show-flow.mjs` : a full match flow and restarts
- `node tools/rivals-sim.mjs 20` : twenty matches without a player, with statistics
- `node tools/lead-xr.mjs` : emulated Quest 3 with every system
- `node tools/build-look.mjs` : the contestant screens, the quick tests and the results, as pictures through an emulated Quest 3
- `node tools/shot.mjs "seed=3" shots/x.jpg "<code using G>"` : one picture, draw calls and triangles
- `node tools/sw-test.mjs` : offline copy and updates

Look at the pictures you take and fix what looks wrong. An emulator is not a headset: say clearly what has only been emulated.

**Publishing.** After the last change, run `node tools/build-files.mjs`, commit `files.json` together with the changed files, and push. Devices do not see an update without a new `files.json`. `node tools/build-files.mjs --check` tells you whether it is current. Ask me before publishing.
