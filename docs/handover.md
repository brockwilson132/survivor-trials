# Handover: lifelike people (branch improve-lifelike)

Goal: people that look super lifelike, for the fourth update. This branch owns how people look. Movement belongs to improve-movement; who the 24 people are belongs to improve-districts. The combining thread rebuilds files.json and publishes main; this branch touches neither.

## Done
- Real heads, eyes, teeth and lashes from MakeHuman (CC0) on the game's own skeleton, one draw call with the clothed body, one more for hair and lashes. Commit 8632501 ran in a real match in the cloud: all 19 shader programs linked, ten heads took 20 draw calls.
- `tools/people-make.mjs` makes `art/people.bin`, `art/skin-*.jpg`, `art/brows.png`, `art/lash.png`. `js/people.js` fits them to a person. `js/bodies-sculpt.js` (`meshBody`), `js/bodies-hair.js`, `js/bodies-shade.js`, `js/look-skin.js` (`FACE_PHOTO`, `HAND_PHOTO`) and `js/look-cloth.js` use them. If the files fail to load, the older sculpted face is used and the console says "real heads not loaded".

## Hair, faces and speed (986e386, 5ca04c9)
- Hair is drawn from strands, with no download. `js/look-hair.js` paints a picture of 8 locks at load; `js/bodies-hair.js` lays cards along the scalp (`comb`, `strip`, `long`) and `farHair` makes hair part of the body at the far level. Hair kind 1.25 means a card that shows a lock.
- `tools/people-far.mjs` remakes the far head in `art/people.bin` with lips, nose and lids kept whole. Run it after `people-make.mjs`.
- Under 24 gets softer bones and a calmer resting face (`photoHead` in `js/people.js`).
- Triangles, body + hair, average of 20 people: close about 18,500 + 3,600, middle 6,700 + 1,000, far 3,300. In the training floor the 4 nearest get the middle level.
- Building one person takes about 0.1 to 0.2 s in node (it was about 1 s), in the worker.
- Looked at in software drawing: all 20 heads, the training floor, the flooded forest to 10 m, hands holding things, wounds. No shader errors.

## Left
- All 24 people once improve-districts is merged. Use ids, never positions. New: Kenji Murata, Selam Tesfaye, Eamon Gilchrist, Marisol Arroyo.
- The training floor with 24 people is estimated at 410,000 triangles, over the limit of 400,000 (about 397,000 with 20 when standing beside someone, one eye doubled; the live version is 399,000 there). Measure in the emulated headset.
- Seats, the character builder with the new heads, script time a frame, change of level while moving, the frozen valley from 2 to 10 m.
- Looks: far hair is a simple shape, curly hair is ragged, ragged boot soles far away, skin a bit bright in sun.
- files.json must be built with this branch's `tools/build-files.mjs`, which also lists .bin files.

## Decisions
- MakeHuman data only, all CC0. Its code is AGPL and is not used or read. No community uploads, because their licenses differ.
- Do not change the skeleton (27 bones, names, order, joints, grips, `pose()`, ARM_ANGLE .38) without telling the combining thread.
- One picture per kind of skin (1024 square), tinted to each person. The middle of the face gets more room (`warp`).

## Pitfalls
- `tools/people-make.mjs` needs Python with Pillow. That part was changed from the Mac program `sips` and has not been run on real source files since. Nothing needs rebuilding just to run the game.
- `headField` must keep R at .026 and must not skip planes by distance, or hair floats beside the ears.
- MakeHuman is y-up, faces +z, in decimetres; game people face -z, in metres.
- Hand and face areas overlap in the source picture: always pass the hand its own region (`REG[3]`) to `place`.
- Vertex kinds (`aR.w * 255 / 32`): 0 cloth, 1 face, 2 hand, 3 boot, 4 collar, 5 photo skin, 5.5 eyeball, 6 teeth, 6.5 photo hand. Hair kind 4.5 is lashes.
- `js/bodies-worker.js` caches built bodies; its version covers people.js and people.bin.

## MakeHuman files
`python3 -I tools/people-get.py <folder outside git>` downloads exactly what is needed, then `node tools/people-make.mjs <folder>` (about 2 minutes).
- From https://raw.githubusercontent.com/makehumancommunity/makehuman/master/ (listing: https://api.github.com/repos/makehumancommunity/makehuman/git/trees/master?recursive=1), saved under `mh/`:
  - `LICENSE.md`, `LICENSE.ASSETS.md`
  - `makehuman/data/3dobjs/base.obj`
  - `makehuman/data/rigs/default.mhskel`, `makehuman/data/rigs/default_weights.mhw`
  - `makehuman/data/targets/`: `macrodetails/*-young*` and the folders head, eyes, nose, mouth, ears, neck, chin, cheek, forehead, eyebrows, expression
- From https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip (281 MB; the script reads only the parts it needs), saved under `pack/`:
  - `skins/young_{african,asian,caucasian}_{male,female}` and `young_caucasian_{male,female}2`
  - `eyelashes/eyelashes02`, `teeth/teeth_base`
