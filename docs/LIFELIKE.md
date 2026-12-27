# Handover: lifelike people (branch improve-lifelike)

Goal: people that look super lifelike, for the fourth update. This branch owns how people look. Movement belongs to improve-movement; who the 24 people are belongs to improve-districts. The combining thread rebuilds files.json and publishes main; this branch touches neither.

## Done
- Real heads, eyes, teeth and lashes from MakeHuman (CC0) on the game's own skeleton, one draw call with the clothed body, one more for hair and lashes. Commit 8632501 ran in a real match in the cloud: all 19 shader programs linked, ten heads took 20 draw calls.
- `tools/people-make.mjs` makes `art/people.bin`, `art/skin-*.jpg`, `art/brows.png`, `art/lash.png`. `js/people.js` fits them to a person. `js/bodies-sculpt.js` (`meshBody`), `js/bodies-hair.js`, `js/bodies-shade.js`, `js/look-skin.js` (`FACE_PHOTO`, `HAND_PHOTO`) and `js/look-cloth.js` use them. If the files fail to load, the older sculpted face is used and the console says "real heads not loaded".

## Hair, faces and speed (986e386, 5ca04c9)
- Hair is drawn from strands, with no download. `js/look-hair.js` paints a picture of 8 locks at load; `js/bodies-hair.js` lays cards along the scalp (`comb`, `strip`, `long`) and `farHair` makes hair part of the body at the far level. Hair kind 1.25 means a card that shows a lock.
- `tools/people-far.mjs` remakes the far head in `art/people.bin` with lips, nose and lids kept whole. Run it after `people-make.mjs`.
- Under 24 gets softer bones and a calmer resting face (`photoHead` in `js/people.js`).
- Triangles, body + hair, average of 20 people: close about 17,500 + 3,600, middle 6,500 + 1,000, far 3,300, very far 1,600. Very far (level 3, `away` in `js/bodies.js`) uses the far shape's corners with fewer triangles, from 38 m outside and 15 m in the rooms. Outside, fewer people get full detail when more than 6 stand within 14 m (`crowd`).
- Emulated headset, both eyes, 20 people: training floor corners at most 331,000 triangles and 68 draw calls. Flooded forest and frozen valley without a crowd at most 383,000 (live: 390,000). With ten extra people within 8 m, 442,000 to 520,000, over the limit, but the live version is at 609,000 to 667,000. The first moment at the doors is 480,000 to 550,000 on both versions, and nobody is near then. Script time a step: middle 1.0 ms, 95% under 2.7.
- Bodies under 24 are slighter, and shoulders, ribcage and hips differ by person (`girth`, `frame` in `sculpt`). The builder's four faces are written out in `OWN` in `js/bodies-faces.js`.
- Download: 1.9 MB more, once. `loadPeople` tries each file twice and gives up after 30 s; then everybody keeps the sculpted face. Kept shapes for real and sculpted heads have different names in the worker's store.
- Building one person takes about 0.1 to 0.2 s in node (it was about 1 s), in the worker.
- Looked at in software drawing: all 20 heads, the training floor, the flooded forest to 10 m, hands holding things, wounds. No shader errors.

## Left
- All 24 people once improve-districts is merged. Use ids, never positions. New: Kenji Murata, Selam Tesfaye, Eamon Gilchrist, Marisol Arroyo.
- Change of level while moving has only been seen in stills. 24 people have not been measured in the emulated headset on this version.
- show-prematch with every real system fails three talk checks, the same three as main 17d84bc.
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

## Photographed people (since 2026-12-27)
- Everybody you see is now a person from the Microsoft Rocketbox library (MIT): head, hair, hands and clothes with photographed pictures and relief, fitted to the game's 27 bones. The MakeHuman heads above, and the sculpted ones before them, stay as the fallback where the graphics chip has no ASTC or a file is missing. `?sculpted` shows the fallback.
- `js/folk.js` fits shapes to a body (also in the worker), `js/folk-shade.js` loads pictures and holds the shader parts, `tools/folk-people.json` says who has which head. Contestants not in that list, such as one you build, get the closest head by skin, hair cut and hair color (`LOOK` in folk.js). Never use the library's child models.
- Pictures load in the background, asked for one person at a time; a plain skin color stands in. Portraits wait for them.
- The uniform is one real jacket and trousers per sex, stored as shade, reflecting bands and dark parts, so every arena's colors still apply. The cut (tee, coat and so on) no longer changes the shape. The host, stylist and coaches wear their own photographed clothes.
- Remake: `node tools/folk-make.mjs <library>/Assets/Avatars <folder with three and meshoptimizer>` (35 s), then `python3 -I tools/folk-pictures.py <library>/Assets/Avatars <folder with the Python packages> [ids]` (45 s).
- Look: `node tools/people-close.mjs <folder> 6 face,body [first]`, `node tools/people-face.mjs <folder> [id]` (blink, talk, smile, frown, wounds).
- Never put a `//` comment inside a shader string that continues on the same line, and never let a triangle join two kinds of surface: the kind is blended across it and turns into a third one.

## People in a real match

`node tools/match-film.mjs count [alive=6] [seed=5] [arena=horn]` plays the match with the player running after whoever is nearest, lists what everybody's arms do in each pose, and fails if anybody stays in the falling pose for more than three seconds. `node tools/match-film.mjs <folder> flee,chase,fight,fall` films it. Until 2026-12-27 `r.falling` was never cleared after a drop of more than 1.4 m, so people ran on with their arms out, more and more of them as a match went on. A fall now lasts until they land (`fall` and `afoot` in js/rivals-move.js), somebody half way up a trunk climbs down instead of letting go, and nobody steps off an edge by mistake.

`count` also measures how far feet slide while they are on the ground (for people within 8 m; running is about 40 to 80 cm/s) and lists abrupt moves: a head, hip, hand or foot that gets somewhere faster than a body can. Any pose can be filmed by its name, such as `sneak`, `climb`, `limp`, `rise` or `guard`.

- Recorded: walking, standing, running, sneaking (`walk_sneak`), getting up off the ground (`rise`), sitting, talking. Made in code: climbing, crawling, swimming, limping, falling and everything in fights. The one good recorded limp swings its arms so much that it reads as waving, so limping stays in code. The CMU library has no ladder.
- Getting up: the last 1.3 s of `r.down` (`getUp` in js/rivals-move.js). `r.up` goes from 0 to 1 and the root moves half a metre, from under the hips to under the feet. How long somebody is down has not changed.
- Getting up from the face (`risefront`, clip `rise_front`, after `r.prone`): the root moves .7 m back instead, because people stand up over their feet. `node tools/fall-film.mjs back|front|leg [run]` films falls and getting up.
- A wound of the head or neck is held with the palm on it (`headHand` in js/bodies.js), and not while running: a raised arm on somebody who runs reads as waving.
- Climbing: `cling` in js/rivals.js draws a climber against the trunk or ladder, facing it. Where they are for the rules stays on the path beside it.
- Crawling (`crawlStep`, `crawlHand` in js/bodies-poses.js): a knee and the opposite hand stay put while the body goes over them. The hands are placed on the ground (`o.palm` in js/bodies-rig.js), not measured from the chest.
- Footwork on guard (`shuffle`): the foot on the side they are going steps first and the other closes up, so the feet never cross. Step length and timing follow the boxers in the CMU recordings. Above 2.6 m/s, or lame, they walk or run.
- Anything that repeats at a changing pace needs a phase that is added up frame by frame (`ph`, `swim`, `air`), never `c.t * pace`: after a few minutes a small change of pace makes that jump.
- Slopes: somebody near follows the height of a slope at once and only steps are softened; before, runners sank up to 25 cm into a hill and their feet slid. Leaning and turning build up over a tenth of a second.

## Between fights: eyes, waiting, passing from one movement to the next

`node tools/life-film.mjs <folder> [arena=stadium] [seed=5] [rows=30] [secs=2400]` plays a whole match with an observer nobody notices and films people from eye height, near and at middle distance. It prints what people spend their time on, how much of it they stand there looking at nothing, how many changes of pose last under half a second, and any hand near shoulder height without a reason.

- `js/rivals-look.js` only reads what somebody knows and wants (goals, threat, sounds, plan). It never changes a choice, a road, a speed or a sound, and uses `Math.random`, so a seed still plays the same match.
- `settle`: a change of pose counts only once it has lasted a moment. People stop for a few frames whenever they change their mind; before, 55% of all poses lasted under half a second.
- `eyes`: a person they see, a sound just heard, the one who chases them (over the shoulder, as far as a neck goes), the way ahead, the ground when searching. At work they look at their hands, with a glance up now and then, more often when afraid. `glance` breaks a stare in a talk.
- `idle`: `pant`, `hug`, `brow`, `check`, `roll` in js/bodies-poses.js. `feel` sets how hard somebody breathes and shivers (`b.mood.effort`, `b.mood.cold`); until 2026-12-27 nobody set these for rivals.
- `low`: people are drawn creeping only when they know of somebody near, heard something, or steal up on someone.
- A wound of the body is held only below 2.1 m/s, only where a hand can reach, and not all the time. People used to run on with one hand at their shoulder.
