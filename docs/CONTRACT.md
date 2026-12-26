# Survivor Trials: design and code contract

## The game (original; keep it that way)
A modern televised survival contest in a flooded old-growth forest below a failing dam. Twenty adults enter alone and empty-handed. One leaves. A match lasts 30 to 45 minutes.

- 20 contestants including the player, ten men and ten women, all aged 22 to 60. No children anywhere. They are strangers defined by their work, in five skill areas of four. Areas are occupations, not places or teams, and nobody is paired.
  - Fight (steady when hurt): wrestler, fencer, soldier, butcher
  - Hunt (reads tracks and blood): bowhunter, trapper, tracker, shepherd
  - Water (quiet swimming, resists cold): free diver, river guide, fisher, boatbuilder
  - Height (climbs without tiring): tree climber, rigger, logger, cable mechanic (reroutes sponsor drums)
  - City (reads people, opens locks): paramedic, firefighter, burglar, con artist
- Anyone can attempt anything. A skill makes it faster, quieter or steadier. Nobody starts with gear.
- One random rival already knows the player (ex, old coworker, a debt). Likeliest ally, worst betrayal.

### Flow
1. **Practice floor**: three short sessions among bows, blades, climbing, snares, fire, first aid. Rivals train in the same hall and can be watched; some hide their skill.
2. **Showcase**: two minutes alone in front of sponsors.
3. **Betting board**: a wall of 20 faces with live odds, rise and fall arrows and skill icons.
4. **Release**: twenty steel doors open at once along the foot of the dam onto a drained concrete spillway with gear scattered across it, best gear farthest out. Then forest.
5. **Hunt**: water, food, wounds, sleep, alliances. Strong fighters may group up.
6. **Surges**: the dam releases water at about 9, 19 and 29 minutes: 0 m, +4, +9, +15 m. A siren warns first. Each surge washes in locked crates. Day, dusk, storm night, dawn.
7. **Producers**: when it is dull or someone hides too long they start fires, cut bridges or drive real animals toward people.
8. **Finish**: survivors are forced into the canopy and onto swaying rope bridges that can be cut. A duel on a bridge is the signature moment.

Sponsors: outdoor brand (climbing, shelter -> rope, layers, filter), betting company (risky fights, upsets -> weapons), drug company (treating, mercy -> medicine), streaming network (alliances, drama -> food, maps, a rival's last location). Gifts travel in sealed drums on loud motorized cable lines through the canopy, so anyone nearby can contest or cut them down. High odds bring better help and more hunters. A good showcase earns one drum to call in. Screens on the dam and ranger towers show the board.

Rival dealings: alliance, betrayal, trade, surrender and mercy, lies, decoy camps, theft, debts, luring others together.
Animals are real ones only: boar, wolves, snakes, leeches.
Weapons: recurve and compound bow, throwing knives, combat knife, machete, sword, spear, trident, hatchet, felling axe, sickle, mace, weighted net, slingshot, blowgun, improvised stake, rock, garrote wire, paddle. Heavy ones lag behind the hand.
Violence is graphic, realistic and has weight: bleeding, failing limbs, limping, crawling, panic, begging, blood on skin, blades, ground and water. Bodies stay. No sexual content, no torture mechanics. Every match is fresh; only records are saved.

### Originality (hard rule)
Own names, people, places, objects, look, sound and text. Do not use, rename or allude to any existing franchise. Specifically none of: regions sending a man and a woman, lottery selection, a ruling city, ring of pedestals, central horn or pile, parachute gifts, death cannon, sky portraits, bird emblems or salutes, mutant beasts or wasps, poison-berry ending, flaming outfits, a braided archer heroine, or any existing character, map, logo, music or quote. No downloaded assets.

## Tech
- Plain ES modules, no build step. Three.js from `./vendor`: `import * as THREE from 'three'`, `three/merge`. No other libraries, network or external assets. Textures from canvas or shaders, sound from WebAudio.
- Quest 3 browser at 72 Hz. Whole scene: 160 draw calls, 400k triangles, 4 ms JS per frame. No post-processing, no per-frame allocation in hot paths, instancing and merging everywhere. One directional light with one rarely refreshed 1024 shadow map, one hemisphere light, at most 3 point lights.
- Room-scale, full physical movement: real steps, crouch and dodge, hand-over-hand climbing, arm-stroke swimming, stick walking for distance. Nothing essential needs more than 2 x 2 m. Keep posture and comfort behind `G.settings` so standing, seated and stick modes can follow.
- Metres, y up, -z forward. Map 260 m square centred on 0,0. Dam along the north edge (z = -120), spillway z -115 to -70. Base water y = 0.
- `js/<name>.js` exports `create(G)` returning optional `init()` (async), `reset(seed)`, `update(dt)`, `always`. `reset` restores a fresh match without leaks.
- Edit only files you own. Guard other systems with `?.`; never crash if absent. Prefix extra files with your system name.
- Match-shaping randomness uses `G.rng()`, cosmetic uses Math.random.

## G
`scene, camera, rig` (player's feet; move the rig, never the camera), `input, events, rng, time, settings, state` ('menu'|'practice'|'showcase'|'board'|'play'|'dead'|'won'), `reset(seed), step(dt), draw(), paused`.
`G.input.hands.left|right`: `pos, quat, vel, angVel` (world), `obj` (parent held things here), `aim` (-z ray), `trigger, squeeze, stick{x,y}`, `down|pressed|released.{trigger,squeeze,stick,a,b}`, `pulse(strength, ms)`. Tests set `G.input.script = (input, raw, dt) => {}`.

## System APIs
**world** `height(x,z)`; `ground(x,y,z)` highest walkable surface at or below y+0.6, else -Infinity; `collide(pos, radius, height)` pushes feet-pos out of solids, returns touched; `ray(origin, dir, max)` -> `{point, normal, dist, kind}`|null; `sight(a,b)`; `climb(pos, r)` -> `{point, normal, id}`|null; `cover(x,z)` 0..1; `nav.path(from,to)` -> Vector3[] (multi-level, respects water); `nav.random(minY)`; `spots.{doors(20), spillway, loot, high, crates, towers, herb}`; `bridges[]` `{id, a, b, hp, cut(), sway(x)}`; `cables[]` `{id, points}`; `hall` (separate practice hall far from the map, with `stations`, `board` anchors); `decal(point, normal, type, size)` blood, mud, scorch.
**water** `level, at(x,z), depth(x,y,z), flow(x,z), raise(to, seconds), splash(pos, power), stain(pos, amount)`.
**weather** `clock` 0..1, `rain, fog, wind, dark, cold, lightning(pos)`.
**fx** `blood(point, dir, amount), spark(point), smoke(point), fire(point, size)` -> `{stop(), pos}`, `leaves(point)`. Pooled.
**items** `defs[id]` `{id, name, type:'melee'|'bow'|'throw'|'tool'|'food'|'med'|'material'|'light'|'wear', mass, length, value, dmg:{cut,blunt,pierce}}`; `spawn(id,pos,quat?)` -> `{id, def, mesh, holder, state}`; `near(pos,r)`; `give(actor,id,n)`; `mesh(id)`; `remove(item)`.
**bodies** `create(spec)` -> `{root, parts, pose(name, blend), aimAt(v), attach(item,'left'|'right'), hit(origin,dir,max)` -> `{part, point, dist}`, `wound(part, kind, severity, point, dir), ragdoll(impulse), update(dt), dispose()}`; `portrait(spec)` -> canvas for the board. Parts: head, neck, chest, belly, armL, armR, handL, handR, legL, legR, footL, footR. LOD built in.
**actor** (player and rivals) `{id, name, sex, age, area, trade, isPlayer, alive, pos, eye, body?, health:{blood 0..5, parts:{}, wounds:[]}, vitals:{water, food, warmth, stamina 0..1}, skill:{}, inv:{}, held:{left,right}, allies:Set, odds}`. `G.player.actor`, `G.rivals.list` (19), `G.match.actors` (20). Roster data lives in `js/rivals-roster.js`, exporting `ROSTER` and `AREAS`.
**combat** `strike({attacker,item,from,to,vel})`; `damage(actor,{part, kind:'cut'|'blunt'|'pierce'|'bite'|'burn'|'cold'|'drown', amount, point, dir, by})`; `arrow({by,item,origin,vel})`; `grapple(a,b)`; `kill(actor,cause,by)`.
**survival** `recipes, craft(actor,id), use(actor,itemId,target?), treat(actor,wound,itemId), place(kind,pos), trapAt(pos)`.
**creatures** `list, drive(kind,pos), noise(pos,loudness,by)`.
**rivals** `list, hear(pos,loudness,by), say(rival,line), offer(rival,deal)`.
**show** practice, showcase, odds, sponsors, producers: `odds(actor), board` (texture), `sponsors[], score(actor,sponsor,points,why), send(actor,sponsor)` -> drum, `callDrum(), drums[], provoke(kind,pos)`.
**match** `phase, clock, alive, actors, start(opts), nextSurge, stats, records, end(result)`.
**audio** `unlock(), play(name,{pos,gain,rate}), loop(name,{pos})` -> handle, `music(mood)`. Unknown names ignored.
**ui** `toast(text), wrist, menu`.

## Events
`start, leave, phase {phase}, match-start, match-end {result}, siren {surge}, surge {surge, level}, hit {target, by, part, kind, amount, point}, parry {point}, death {actor, by, cause}, noise {pos, loudness, by}, craft {id}, pickup {item, actor}, wound {actor, wound}, treat {actor, by}, step {actor, surface}, ally {a, b}, betray {a, b}, yield {actor, to}, drum {drum, actor}, odds {actor}, toast {text}`.

## Testing
From the repo root: `node tools/shot.mjs "seed=3&only=world,water" shots/x.jpg "<js with G in scope>"`. No GPU: step logic with `G.step(1/30)` and draw once. Read your screenshots at eye height and fix what looks wrong. Two CPU cores are shared: one browser at a time, no idle loops. Test scripts go in `tools/`, prefixed with your system name. Do not run git; the lead commits.
