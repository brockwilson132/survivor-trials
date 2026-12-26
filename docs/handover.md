# Handover: lifelike people (branch improve-lifelike)

Goal: people that look super lifelike, for the fourth update. This branch owns how people look. Movement belongs to improve-movement; who the 24 people are belongs to improve-districts. The combining thread rebuilds files.json and publishes main; this branch touches neither.

## Done
- Real heads, eyes, teeth and lashes from MakeHuman (CC0) on the game's own skeleton, one draw call with the clothed body, one more for hair and lashes. Commit 8632501 ran in a real match in the cloud: all 19 shader programs linked, ten heads took 20 draw calls.
- `tools/people-make.mjs` makes `art/people.bin`, `art/skin-*.jpg`, `art/brows.png`, `art/lash.png`. `js/people.js` fits them to a person. `js/bodies-sculpt.js` (`meshBody`), `js/bodies-hair.js`, `js/bodies-shade.js`, `js/look-skin.js` (`FACE_PHOTO`, `HAND_PHOTO`) and `js/look-cloth.js` use them. If the files fail to load, the older sculpted face is used and the console says "real heads not loaded".

## Written after 8632501, never yet run in a browser
Answers to the picture review of 8632501. Checked with node only: every one of the 20 people builds at all three levels without bad numbers, uniform changes pass with and without workers, no undeclared or missing uniforms. Software drawings were looked at for about ten people.
1. Plainest level: lips stay shut (no jaw or smile movement there), a collar was added, and hair is now a shape in the body mesh (`farHair`): cap, curtain, knot or tail.
2. Calm resting face, slightly different per person: `rest` in `photoHead`.
3. Eye shadow, blue shadows and blotches evened out in the skin pictures (`even` in people-make.mjs); softer shade on the face; under 24 gets the full `young` shape.
4. Hairline thins out strand by strand; calmer curls; more and wider locks at the middle level. The painted hair sheets (bob02, short03) are gone, because they looked like striped helmets: bob and fringe use combed cards again.
5. Pale skin keeps about half of the picture's warmth (`tintOf`).
6. Duller irises, softer brow edges.
7. Real hands (`handMesh`), fingers bent onto the game's resting pose, both sides.
8. `sendPictures(renderer)` runs in `init()` so the skin pictures upload while loading. Not confirmed that G.renderer exists by then.

## Left
- Pictures of all of the above: `tools/bodies-heads.sh out.jpg <level 0..2> <yaw> <first>`, `tools/bodies-face.sh`, hands close up and holding things, wrists into sleeves. Shader errors first. Fix what looks wrong.
- All 24 people once improve-districts (fdbafa7 or later) is in integrate. Use ids, never positions. New: Kenji Murata, Selam Tesfaye, Eamon Gilchrist, Marisol Arroyo. `KIN` in people.js already names murata and tesfaye; ages may need checking.
- The character builder's choices with the new heads.
- Speed with 24 people in view. Limits: 160 draw calls, 400,000 triangles counting both eyes, 72 frames a second. Triangles now, body + hair in the coat uniform: about 24,000 + 5,000 close, 7,300 + 700 middle, 3,000 far. The far level was about 2,200 before.
- Tell the combining thread that files.json must be built with this branch's `tools/build-files.mjs`, which also lists .bin files.

## Decisions
- MakeHuman data only, all CC0. Its code is AGPL and is not used or read. No community uploads, because their licenses differ.
- Do not change the skeleton (27 bones, names, order, joints, grips, `pose()`, ARM_ANGLE .38) without telling the combining thread.
- One picture per kind of skin (1024 square), tinted to each person. The middle of the face gets more room (`warp`).

## Pitfalls
- `tools/people-make.mjs` calls `sips`, which exists only on a Mac, in `jpg()` and in `png()` for interlaced files. On Linux replace it, for example with Pillow or ImageMagick, before rebuilding. Nothing needs rebuilding just to run the game.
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
