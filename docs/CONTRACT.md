# Survivor Trials: design and code contract

## The game
It should feel as close to the Hunger Games as it can: hungry, hunted, watched, unsure who to trust. The names, places and characters are the game's own. It is a private game for one player.

A modern televised survival contest in a flooded old-growth forest below a failing dam. Twenty adults enter alone and empty-handed. One leaves. A short match lasts 30 to 45 minutes; a long one runs over 3 to 5 days and nights, with saving between sessions.

- 20 contestants including the player, ten men and ten women, all aged 18 to 23 and clearly adults. Nobody under 18 appears anywhere. They are strangers defined by the work they grew up doing, in five skill areas of four. Areas are occupations, not places or teams, and nobody is paired.
  - Fight (steady when hurt): wrestler, fencer, soldier, butcher
  - Hunt (reads tracks and blood): bowhunter, trapper, tracker, shepherd
  - Water (quiet swimming, resists cold): free diver, river guide, fisher, boatbuilder
  - Height (climbs without tiring): tree climber, rigger, logger, cable mechanic (reroutes sponsor drums)
  - City (reads people, opens locks): paramedic, firefighter, burglar, con artist
- Anyone can attempt anything. A skill makes it faster, quieter or steadier. Nobody starts with gear.
- One random rival already knows the player (ex, old coworker, a debt). Likeliest ally, worst betrayal.

### Flow
1. **Arrival and training**: a first impression, then three sessions among bows, blades, climbing, snares, fire, first aid. Coaches comment; rivals offer to train together, compete or provoke; you can hold back so they see less.
2. **The days before** (about 12 to 15 minutes, every part skippable, quick start kept): the wait outside, the **trial**, the **scores** out of twelve, **backstage** (`wings`), the **interview**, and after the board the **launch** room. Details under Pre-match below.
3. **Betting board**: a wall of 20 faces with live odds, rise and fall arrows and skill icons.
4. **Release**: twenty steel doors open at once along the foot of the dam onto a drained concrete spillway with gear scattered across it, best gear farthest out. Then forest.
5. **Hunt**: water, food, wounds, sleep, alliances. Strong fighters may group up.
6. **Surges**: the dam releases water at about 9, 19 and 29 minutes: 0 m, +4, +9, +15 m. A siren warns first. Each surge washes in locked crates. Day, dusk, storm night, dawn.
7. **Producers** (the Organizers): when it is dull or someone hides too long they start fires, cut bridges, drive real animals toward people, or walk a wall of fire (nine fires, 0.7 m/s, open at both ends) from behind you toward the nearest rival. Hiding for two minutes is answered with 25 seconds' notice. Two loners may be herded into each other. Nothing ever starts within 12 m of the player.
   - **Your Organizer**: one of the five is picked from the match seed and speaks to you by name, cruelly and about you: your score, what you said in the interview, who you killed and whether you had eaten with them, your hunger, your ally. They speak first backstage and after the interview. Quiet gaps of 90 to 170 s are kept.
   - **Choices** (`show-producers-offer.js`), one at a time, built on what you lack most: a **table** called to you and up to four rivals, open 150 s, then burned; **bait** on a lit crate close by, which gives your position away when touched; a **name** sold for what you need, which sends hunters and ends that friendship; **one piece for two** when an ally is near. Refusing always works and costs nothing but the need. None are made while you sleep, fight, or the gates are about to open.
8. **Finish**: survivors are forced into the canopy and onto swaying rope bridges that can be cut. A duel on a bridge is the signature moment.

Sponsors: outdoor brand (climbing, shelter -> rope, layers, filter), betting company (risky fights, upsets -> weapons), drug company (treating, mercy -> medicine), streaming network (alliances, drama -> food, maps, a rival's last location). Gifts travel in sealed drums on loud motorized cable lines through the canopy, so anyone nearby can contest or cut them down. High odds bring better help and more hunters. A place in the top six of the trial earns one drum to call in. Screens on the dam and ranger towers show the board.

Rival dealings: alliance, betrayal, trade, surrender and mercy, lies, decoy camps, theft, debts, luring others together.
Animals are real ones only: boar, wolves, snakes, leeches.
Weapons: recurve and compound bow, throwing knives, combat knife, machete, sword, spear, trident, hatchet, felling axe, sickle, mace, weighted net, slingshot, blowgun, improvised stake, rock, garrote wire, paddle. Heavy ones lag behind the hand.
Violence is graphic, realistic and has weight: bleeding, failing limbs, limping, crawling, panic, begging, blood on skin, blades, ground and water. Bodies stay. No sexual content, no torture mechanics. Every match is fresh. Records are kept, and a match in progress can be saved.

### Pre-match
- **Trial**: called alone and out of order into the turbine hall. Five producers sit behind dirty glass; practice gear and loose objects lie about (hook on a chain, hanging sack, valve, water tank, scrap). No instructions, no marks. Leave by walking out; at 150 s the lights go. The only feedback is what the people upstairs do and half-heard murmurs.
- **Hidden judgement** (`show-judge.js`, pure): five readings 0..1, threat, surprise, command, cost, pull, seen by five producers whose weights, one love, one hate, mood and patience are reshuffled each match; they remember the peak and the ending, then argue. **Never show the readings, weights or reasons anywhere, results included.** `?debug=trial` prints them for tuning.
- **Verdict**: twenty scores read out on your own floor, no reasons. `actor.score` 1..12 (from `actor.place` 1..20, `SCORES` in `js/show-trial.js`) is public. Effects differ: threat -> bookmaker and wary rivals, surprise -> rumours and streaming, command -> trust, cost -> outdoor brand, pull -> favour.
- **Free talk** (`rivals-talk.js`, words in `voice-free.js`): hold X on the left hand (T on a keyboard) near anyone, before the match or in it, and say anything. They answer what was said, and the game decides what they agree to, give, know and believe. Without a microphone the same button offers phrases. `rivals.free` `{hear(rival, text), open(rival, question), begin(), near(), knows(rival, actor) -> 'saw'|'told'|'word'|null, conv(rival), brain}`. With nobody near, the button does nothing. Talking is heard at 11 m and makes the same noise every time; how loud the player is is never used. Events `talked {rival, text, line, id}`, `answered`, `given`, `told`. Rivals learn names of the dead from the `roll` event, from seeing it, or from being told, which can be a lie.
- **AI conversations** (`voice-brain.js`): optional, with the player's own Claude API key, entered on the title page and kept in that browser's storage only. The model only words an answer the game has already decided. No key, no network, a refusal, or more than 3 s: the written line is said. Caps: 200 requests a match, 1500 a day. Never log the key, save it with a match, or put one in the repository. `node tools/voice-brain.mjs` and `tools/voice-brain-page.mjs` use a stand-in for the API.
- **Interview**: live on television with a host, in front of a crowd. Hold the button to talk, or pick one of four answer cards. Understanding is local: phrase rules (`voice-sense.js`) weighed together with a small word model (`voice-mind.js`, weights in `voice-weights.js`) learned by `tools/voice-train.mjs` from `tools/voice/corpus`. To teach it something, add lines there (format in `tools/voice/LABELS.md`), run the trainer, then `tools/voice-blind.mjs`. While the button is held, listening carries on through pauses; it is a game reading, never a claim about real feelings or lying. An unclear transcript costs nothing. No audio or text is kept past the match. The microphone is asked for on the title page only.
- **Favour** 0..100 is the crowd, separate from odds. It moves drum prices and brings at most two gifts, a shouted warning, or jeers. Being disliked makes the bookmaker cheaper.

## Tech
- Plain ES modules, no build step. Three.js from `./vendor`: `import * as THREE from 'three'`, `three/merge`. No other libraries, network or external assets. Textures from canvas or shaders, sound from WebAudio.
- Quest 3 browser at 72 Hz. Whole scene: 160 draw calls, 400k triangles, 4 ms JS per frame. No post-processing, no per-frame allocation in hot paths, instancing and merging everywhere. One directional light with one rarely refreshed 1024 shadow map, one hemisphere light, at most 3 point lights.
- Room-scale, full physical movement: real steps, crouch and dodge, hand-over-hand climbing, arm-stroke swimming, stick walking for distance. Nothing essential needs more than 2 x 2 m. Keep posture and comfort behind `G.settings` so standing, seated and stick modes can follow.
- Metres, y up, -z forward. Map 260 m square centred on 0,0. Dam along the north edge (z = -120), spillway z -115 to -70. Base water y = 0.
- Models, textures and sounds are made in code.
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
**items, loose things** Models and data of everyday things are in `js/items-props.js`: y-up, `def.free` (held as found), `top` (others may stand on it), `brk` m/s and `into: [id, n]`, `spill`, `sip`, `snd`. `items.physics` (`js/items-physics.js`): `top(x, lim, z)`, `fall`, `sit`, `lift`, `struck(it, speed, point, by)` -> broke?. `items.things` (`js/items-rooms.js`): `ground, ray, collide, climb` for the rooms of `js/show-facility.js` (stage x 1200, floor 1300, holding 1400, wings 1500, launch 1600), `lay('hall'|room|null)`, `LAID` says which room at which stage, the doors. `items.react` (`js/items-react.js`): what people and guards do before the match, `trouble(n)`, three strikes and you are taken out. Events: `struck {target, by, part, amount, kind, dir}` (a blow before the match, in place of `hit`), `broke {id, item, point, by}`, `stole {from, item}`, `handed {to, item}`, `swept`, `warned {count}`, `thrownout`, `walkout {room, stage}`.
**bodies** `create(spec)` -> `{root, parts, pose(name, blend), aimAt(v), attach(item,'left'|'right'), hit(origin,dir,max)` -> `{part, point, dist}`, `wound(part, kind, severity, point, dir), ragdoll(impulse), update(dt), dispose()}`; `portrait(spec)` -> canvas for the board. Parts: head, neck, chest, belly, armL, armR, handL, handR, legL, legR, footL, footR. LOD built in.
**actor** (player and rivals) `{id, name, sex, age, area, trade, isPlayer, alive, pos, eye, body?, health:{blood 0..5, parts:{}, wounds:[]}, vitals:{water, food, warmth, stamina 0..1}, skill:{}, inv:{}, held:{left,right}, allies:Set, odds}`. `G.player.actor`, `G.rivals.list` (19), `G.match.actors` (20). Roster data lives in `js/rivals-roster.js`, exporting `ROSTER` and `AREAS`.
**combat** `strike({attacker,item,from,to,vel})`; `damage(actor,{part, kind:'cut'|'blunt'|'pierce'|'bite'|'burn'|'cold'|'drown', amount, point, dir, by})`; `arrow({by,item,origin,vel})`; `grapple(a,b)`; `kill(actor,cause,by)`.
**survival** `recipes, craft(actor,id), use(actor,itemId,target?), treat(actor,wound,itemId), place(kind,pos), trapAt(pos)`. Hunger: `actor.vitals.food` 0..1 falls to 0; from then on `actor._starve` counts the seconds on empty (falling three times as fast after a meal) and death by 'hunger' comes when it passes `G.survival.pace.starve`: 1080 in a short match, 2100 in a long one. Compare with `pace.starve`, not a bare number. `pace.food` scales how fast food runs down (1 short, .62 long). `forage` holds wild food: `sites`, `hares`, `standing`, `best(...)`, `provide(rival)`, `regrow(share)` (called at `dawn` in a long match). Events: `catch` (a snare took something), `theft {by, from, item}`. Supply and pacing numbers are in `SUPPLY` in `js/survival-food.js`. Saved as the part `forage`, which includes `_starve`, `_tox` and `_faint`, so no other part should store those.
**creatures** `list, drive(kind,pos), noise(pos,loudness,by)`.
**rivals** `list, hear(pos,loudness,by), say(rival,line), offer(rival,deal)`.
**show** practice, showcase, odds, sponsors, producers: `odds(actor), board` (texture), `sponsors[], score(actor,sponsor,points,why), send(actor,sponsor)` -> drum, `callDrum(), drums[], provoke(kind,pos)`. `producers`: `voice.who`, `voice.say(key, vars)`, `offers.offer(kind, need)`, `offers.table`, `lure(rival)` (read by the `lure` goal in rivals-mind), saved as part `organizers`. Events `offer {kind, pos, need}`, `organizer {who, key, line}`. `backers` `{regard(sponsorId) 0..1, crisis(), who(kind)}`, `gift(actor,sponsor,items,note)`. Entries of `drums` with `gift: true` are parachute tins (state `float`, `down`, `open`; no cable) and save themselves in the part `gifts`; whoever saves drums must skip them.
**rivals, what they feel about you** `rivals.kin` (`js/rivals-kin.js`, words in `js/rivals-lives.js`): `bond(r)` 0..1, `add(r, n, why)`, `of(r)`, `table` (roster ids of the three you eat supper with), `deeds[]` (what you did, and who knows), `deed(kind, about)`, `learn(r, deed)`, `broadcast()` (the screens tell everyone; runs after each rise in a short match and at nightfall in a long one), `story(r)`, `grief`, `guilt`. Events: `bond, learned, recall, farewell, echo, refuse`. A rival with a bond gets a few seconds of last words before dying. `show.supper` (`js/show-supper.js`) runs the two suppers between the training sessions. Saved as `kin`.
**show, before the match** `pre` `{active, stage:'arrival'|'train'|'supper'|'wait'|'trial'|'after'|'scores'|'wings'|'interview'|'launch', left, start(), skip()}`; `favour(actor)`; `social.brief(rival)` -> `{trust -1..1, ally, plan:{meet:{name,pos}, signal, share, avoid}, threatened, praised, wary, steady, target, place, vows[], avoid[]}`; `social.trust(rival), addTrust(rival, n, why), pact(rival, plan), plans[], vows[], threats, claims`; `trial.sheet` (actors in order); `voice` `{mode:'speech'|'engine'|'cards', listen(), stop(), say(text), setEngine(engine)}`; `talk.ask({...})`; `rooms` `{room, air, enter(name), leave(), cheer()}` (shapes, seats and light in `js/show-facility.js`, all outside the map); `coach` (`js/show-coach.js`) `at({pos, yaw}, pose), hide()`; `pre.last(f)` plays the launch room between the board and the doors; `world.hall.tests` `{pos, yaw}` is the clear strip for the quick tests; `world.hall.screens` lists the live displays that `js/show-screens.js` draws in one call. `setEngine` takes an on-device recogniser `{ready, start(onPartial), stop() -> {text, conf}}`; none ships.
**match, for the show** `enter(phase, state, seconds)`, `toBoard()`.
**match** `phase, clock, alive, actors, start(opts), nextSurge, stats, records, end(result)`.
**audio** `unlock(), play(name,{pos,gain,rate}), loop(name,{pos})` -> handle, `music(mood)`. Unknown names ignored.
**ui** `toast(text), wrist, menu`.

**what makes it feel like a contest** (order and reasons in `docs/HUNGER-GAMES.md`; all names here are the game's own)
- `show.toll` (`show-toll.js`): one low note for each death, no name. Names are read at `nightfall` and `dawn`. Use `toll.known(actor)`, not `alive`, for anything the player sees or hears about who is living. Events `toll {owed, left}`, `roll {actor, n, of}`.
- `rivals.pack` (`rivals-pack.js`): three who agreed before the doors; `has(r)`, `together(r)`. Event `pack {state: 'out'|'broken', list}`. New goals for rivals are added with `mind.addGoal(name, {want, run, hold})`.
- `show.rulings` (`show-rulings.js`): `call('price'|'truce'|'lines', who?)`, `now`, `truce()`, `priced(actor)`. Events `ruling`, `ruling-end`, `truce-broken`.
- `show.draw` (`show-draw.js`): `town(actor)`, `from(actor)`, `coach`, `actor.how` ('drawn'|'signed'|'sent').

## Arenas
`js/arena.js`, as `G.arena`. A match is played in one arena; everything that differs between them is data in `ARENAS` there, and other systems read `G.arena` instead of asking for an arena by name.
- `MEETS` (js/arena.js) are the four meeting places people agree on backstage, worded as rules that fit any arena. `G.arena.meet(id)` gives the real place `{ name, pos }` on the ground of this match, or null; js/rivals-pact.js asks for it behind the doors and puts it in `plan.meet.pos`. Each arena names its places in `marks`.
- `id`, `name`, `uniform`, `favours`. Settled before every `G.reset` (so any `reset(seed)` may read it), kept with a saved match, and the same for everyone in it.
- `uniform` `{cut: {top, layer, legs, boots}, colors: {top, layer, legs, boots, trim}, material, badge: {shape, color, at}, number: {at, color}}`. `clothes(uniform)` gives it in the shape of `looks.clothes`.
- `favours` `{attribute: 0..1}` over `strength, endurance, agility, stealth, survival, charm`. A person's own are `actor.attributes[name]`, 0 to 1 with .5 ordinary; without them their skills stand in (`trait(actor, name)`).
- `ease(actor, name)` is what a system multiplies a cost by: 1 where nothing is favoured, at most about 8% either way. An advantage is felt, it never decides a match.
- `land`, `water`, `sky` and `pressure` say which ground is grown, where its water stands, which table of light and weather it uses, and what drives people together. `G.world.arena` is the arena of the ground that stands. `G.arena.cold` is true where a killing cold comes down instead of water coming up.
- `js/frost.js`, as `G.frost`: `level` and `next` (metres, `Infinity` where there is none), `lower(to, seconds)`, `chill(pos)` 0..1, `around` 0..1 at the player's head. The same `siren` and `surge` events announce it, with `level` as the height nothing lives above. `G.world.nav.lid` keeps places picked at random below it.
- In the frozen valley `G.weather.rain` stays 0 and `G.weather.snow` holds the snowfall. `G.world.lake` is the ice in the middle, `G.world.surface()` also answers 'snow' and 'ice'.
- A new arena is one entry in `ARENAS` plus one layout in `LANDS` (`js/world-make.js`). Check its maps with `tools/world-valley.mjs`, its matches with `tools/rivals-sim.mjs arena=<id>` and saving with `tools/save-test.mjs arena=<id>`.
- The player must not be told the arena for certain before the doors open. `?arena=flood` or `?arena=frost` fixes it for tests; a page opened with `?seed=` stays in the first arena unless told otherwise.

- **The doors** (`show-release.js`, `G.show.release`): over the last 8 s of the count the doors rise to .8 (still blocking the way). After the horn `G.audio.quiet` goes to 1 for up to 15 s, which holds back sounds further than 4 m, the forest and the music. It ends early on a blow, 36 m from your door, or when somebody within 17 m is coming for you.
- **Keeping watch** (`rivals-watch.js`, `R.watch`): a tired ally asks you. `card()` is the shared way to put a rival's short question to the player. Event `watch` {rival, how: begin | sound | done | hand | warned | left | stolen | hurt}. What they lay down are ordinary loose items; taking one is theft.
- **An agreed end** (`rivals-until.js`, `R.until`): `n` is the number agreed, `early` how much sooner each ally secretly means to stop, `holds(r, player)` keeps `R.waver` still until then. Counts on `toll`. Events `until`, `until-early`, `parted`.
- **The pack's store** (`rivals-store.js`, `R.pack.store`): a locked box (`big: true`) stands at the spillway from the start and anybody may open it. If it is still shut after 95 s the pack carries it off, and keeps it with what else it can spare in a locked crate in a ruin, or on high ground once the ruins are wet, with four tin alarms round it. Crate and alarms carry `store: true`; the pack's own members do not set those off. While three live, `guard` stays by it. Anybody seen within 5 m of it is shouted at once and then attacked. They come back to eat and move it before a rise. `state` none | going | up | left. Events `store` {state: took | up | told | robbed | burnt, pos, by}. Measure with `tools/rivals-pack.mjs` and `tools/store-risk.mjs`.
- **Asking the coach** (`show-ask.js`, `G.show.ask`): one empty hand held overhead for 1.5 s, alone. Far off: told the direction. Within 45 m: nothing is said, then three quiet sounds from that way.
- **After** (`show-after.js`): `S.talk.ask` needs `pos` and `look`, or its card stays at the middle of the map.

## Attributes and your own contestant
`js/build.js`, as `G.build`. Everybody in a match has `actor.attributes`: strength, endurance, agility, stealth, survival, charm, 0 to 1 with .5 ordinary (screens show it times ten). How a person behaves is judged in `show-judge.js` and is not an attribute.
- Attributes work through the finer skills (`MADE`), so systems go on reading `actor.skill`. What no skill touches is in `actor.fit` `{need, chill, load, price}`, multipliers with 1 for an ordinary person. Do not test an attribute to allow or forbid something.
- Change one only with `G.build.raise(actor, name, n)`, which carries the skills and costs along. The player's training goes through `G.build.train(name, quality, size)`: `AGAIN` makes repeats worth less, `TRAINED` is the most training can add.
- Roster people get theirs from their skills (`derive`). Your own contestant is made of plain choices (`G.build.choice`, kept in the browser, always passed through `tidy`), and `person(choice)` turns them into the shape of a roster entry.
- `G.match.start({pick: 'own'})` plays it. It takes the place of the roster person of the same town and sex (`slot`, also `actor.rosterId`), so there are still four from each town and ten of each sex. Its trade is `'own'`. Turn a pick into a person with `G.build.who(pick)`, never with `ROSTER.find`.
- When the doors open, `lift()` lets the attributes in `G.arena.favours` count for more in everybody's skills (`LIFT`), and `fit` starts to use `G.arena.ease`. Before that nothing depends on the arena.
- Saved: the choices with the match itself (`own`), attributes, training and results in the part `build`.

### Quick tests
`js/show-tests.js`, as `G.show.hall.tests`: six games of about twenty seconds, one for each attribute, open while people train. They need only a clear floor of about 2 x 3.5 m: `place({pos, yaw})`, feet on `pos`, looking along `yaw`. A hall can name the spot with `G.world.hall.tests = {pos, yaw}`. One panel and two instanced meshes. Each of the six stations trains one attribute as well (`TRAINS`), at half the size.

## Day clock and match length
`js/days.js`, as `G.days`. The numbers for both kinds of match live there and nowhere else; `G.match.PLAN` is filled from it at each reset. All times are seconds of `G.match.clock`.
- `M.start({ mode: 'short'|'long', days: 3|4|5 })`; without them `G.settings.mode` and `G.settings.days`, then short.
- Ask: `long`, `count` (days in this match), `day` (from 1, turns at midnight), `hour` (0..24), `phase` ('dawn'|'day'|'dusk'|'night'), `night`, `untilNight`, `untilDawn`, `left` (to the hard end), `progress` 0..1.
- `at(day, hour)` gives the match clock at that moment of a long match. `pick(short, long)` returns the value for this kind of match: use it for any number that must differ, so the short match keeps its balance.
- Long match: 100 s to the hour (`HOUR`), 40 min to the day (`DAY`), doors open at 11:00 on day 1, end at 13:00 on the last day. That is 83, 123 or 163 minutes.
- Do not write match times as bare seconds. Take them from `PLAN`, `at`, `left` or `progress`.

### How several days are paced
- `G.rivals.ease` (0 to 1, always 0 in a short match) is how much people would rather not meet anyone. It grows when more have died than `G.match.target(clock)` allows and at night, and goes on the last day. Rivals also sleep for hours at night. `tools/days-sim.mjs` measures it.
- With three or fewer left, the next rise comes within 8 minutes and the closing starts early; the end moves with it.
- Sleep in `survival-sleep.js` uses `LONG` instead of `SLEEP`, and tiredness is slept off more slowly (`env.rest`).
- `G.audio.hush` (1 to about 0) is how much of the forest still sings. Insects and birds fall quiet around moving strangers and wolves; someone lying still does not disturb them.

## Saving
`js/save.js`, as `G.save`. Each system keeps its own part and reads only that:
```js
G.save?.register('hunger', { version: 1, save(io) { return { ate: 3, from: io.ref(actor) }; }, load(data, io, version) { } });
```
- Register once, inside `create`. A name can be used once; a system may register several parts. Raise `version` when the data changes shape and handle the old one in `load`.
- `save` returns plain data. Infinity is fine; no Map, Set, Vector3, functions or objects of the game. It must not change anything or call `G.rng`.
- `load` runs after `G.reset(seed)` in the same forest, so put back only what differs from a fresh match. `match-start` is not sent again. Order: match, water, weather, world, items, people, places, animals, public, then the order of creation.
- People: `io.ref(actor)` gives a stable id ('player' or the roster id), `io.actor(id)` finds them; `io.refs`, `io.actors` for lists. Never store `ix` or a place in a list.
- Items: `io.uid(item)` and `io.item(uid)`. Every item is already lying in the world when `load` runs; whoever held it takes it back.
- Places: `io.v(vec)`, `io.to(vec, data)`, `io.q(quat)`. `io.take(object, ['a', 'b'])` copies plain fields.
- Timers: `G.time`, `G.match.clock` and `G.rivals.now` return exactly as they were, so stored absolute times stay right. Never store `Date.now()` or `performance.now()`.
- Paths, targets being walked to, open cards and sounds are not saved. People think again after a load.
- The random generator's state is saved and put back last. `G.seed.now()` reads it.
- `js/save-parts.js` holds the parts for people and minds, places (fires, traps, shelters, crates), animals and the public. Plain fields added to a person or a mind are saved without any work; a field that points at a person, thing or Vector3 must be named there.
- The match saves itself every 120 s outside fights, at nightfall and dawn (copied in one frame, written over the next), and at once on leaving or when the page is hidden. Death and the end of the match remove it. Tests set `G.save.auto = false`.
- `G.save.write()`, `resume()`, `info()` (for the menu), `clear()`, `can`, and `capture()`/`apply(d)` for tests.

## Events
`start, leave, phase {phase}, match-start, match-end {result}, siren {surge}, surge {surge, level}, hit {target, by, part, kind, amount, point}, parry {point}, death {actor, by, cause}, noise {pos, loudness, by}, craft {id}, pickup {item, actor}, wound {actor, wound}, treat {actor, by}, step {actor, surface}, ally {a, b}, betray {a, b}, yield {actor, to}, drum {drum, actor}, odds {actor}, toast {text}, time {phase, day, hour}, nightfall {day, hour}, dawn {day, hour}, saved {size}, loaded {day}, pre {stage}, sheet {order}, pact {a, b, plan}, vow|vow-kept|vow-broken {actor, vow}, threat {from, to, answer:'hunt'|'avoid'}, trust {rival, value, delta, why}, favour {actor, delta, value, why}, exposed {by, claim}`.

## Testing
- `node tools/build-test.mjs` (attributes, own contestant, saving), `node tools/build-training.mjs` (the six tests played by pretend hands), `node tools/build-sim.mjs` (win rate of every build in every arena over whole matches), `node tools/build-screen.mjs` (browser: the maker, the tests, draw calls).
From the repo root: `node tools/shot.mjs "seed=3&only=world,water" shots/x.jpg "<js with G in scope>"`. No GPU: step logic with `G.step(1/30)` and draw once. Read your screenshots at eye height and fix what looks wrong. `node tools/days-test.mjs` checks the clock and saving without a browser. One browser at a time, no idle loops. Test scripts go in `tools/`, prefixed with your system name. Do not run git; the lead commits.
- `show.character` (`show-character.js`, words and arithmetic in `show-character-read.js`, reasons in `docs/CHARACTER.md`): judges what you do in the match. `deed(kind, weight, {x, extra, crowd, why})`, `deeds[]` (`kind` what it was, `pub` how it looked, `saw` who watched), `lean(sponsorId)` (added to `backers.regard`), `note`, `alone`, `shares`, `recap()`, `forsake()`. Events `character {kind, pub, weight, about}`, `character-said {rival, kind, text}`. Saved as `character`. Never show any of it as a number. `backers.forsake()` also calls `character.forsake()`.
- `show.cameras` (`show-cameras.js`): the lenses in the trees. `film` 0..1 (how well they have the player now), `sees(lens, actor)`, `blind(pos)`, `cover(lens)`, `smash(lens, by)`, `segment(a, b, by)`, `list`. Event `lens {state: 'covered'|'broken'|'met'|'answered', pos, by}`. One draw call. Saved as `lenses`. `character.deeds[].reach` 0..1 is how much of a deed got out.
