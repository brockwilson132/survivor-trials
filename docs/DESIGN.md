# Survivor Trials: design and system overview

Start here before changing the game. `CONTRACT.md` holds the exact interfaces between systems. If the two disagree with the code, the code is right; correct the document.

## Aim

It should feel as close to the Hunger Games as it can, with the game's own names: hungry, hunted, watched, unsure who to trust. A match, short (30 to 45 minutes) or over several days, in which every action is done with the hands, the other nineteen people are worth reading, and the water keeps forcing everyone upward and together. Skills make actions faster, quieter or steadier. They never lock an action.

## Match

`match.js` runs the phases. Times come from `days.js`, which holds a plan for a short match and one for 3 to 5 days. The table shows the short one.

| Phase | Length | What happens |
|---|---|---|
| Choose | open | Wall of twenty-four contestants, a boy and a girl from each of twelve districts, or one you build yourself |
| Practice | 3 x 75 s | Six stations and six quick attribute tests; rivals train in the same hall and some hide their skill |
| Showcase | 120 s | See below |
| Release | 15 s countdown | Twenty steel doors at the foot of the dam open onto a concrete spillway with gear |
| Hunt | from 0:00 | Water, food, wounds, cold, deals, traps, fights |
| Rises | 9, 19 and 29 min | Water goes to 4, 9 and 15 m. Siren 75 s before, 110 s to rise. Crates wash in. They come sooner when few are left |
| Finale | after the third rise | From 37 min water creeps to 16.8 m. One canopy bridge is lit and other bridges are cut |
| Hard end | 44 min | Cold takes the weakest until one is left |

"Straight to release" skips everything before the doors.

The betting is open the whole time, from the arrival to the last death. The odds hang in every room, on the dam and on the towers, and on the second page of the wrist display. See The odds below.

`PLAN.alive` is the wanted number of living people by minute. When the match drifts from it, the producers (`show-producers.js`) push with fires, walls of fire, cut bridges or real animals, always after a warning, and draw the people on both sides toward each other. Their other tool is need: see Producers in CONTRACT.md. Pushes and offers are spaced out by `G.days.pick`, about twice as far apart in a long match and more at night.

### The odds

Prices move about once a second, a few faces at a time, and the strip along the top says who moved and why ("Clive 14 to 9, Wounds treated"). The reason is always the part of the price that really changed. Before the match they follow training, how people look when they come out of the private session, the score, the interview, and small bets. In the arena they follow what the cameras saw.

**The board never knows more than the public.** Somebody's wounds, food, weapon and height are only renewed while a lens, a tower or the dam films them. A kill counts when the dead are known to be dead, or when it was filmed and no note is still owed. When a note sounds without a name, everybody not seen since then gets a little longer, the living and the dead alike. A private alliance is never on the board. Code: `show-odds.js` (the sum), `show-market.js` (what is known, bets, news), `show-board.js` (the picture).

It matters in play: whoever stands under a screen learns who the favourite is, and people who backed an outsider early send help when the price halves.

### Showcase

Two minutes alone at the practice stations, laid out in a fan, in front of four sponsors. Each good attempt raises the sponsors' bars by their own tastes, with less for repeating a station. A bar at 60 or more earns one drum, called later from the wrist display. Code: `X.show`, `X.credit` and `X.points` in `show-practice.js`, `toShowcase` and `PLAN.showcase` in `match.js`, `S.earned` in `show.js`.

## People

Data for all twenty-four is in `rivals-roster.js`: looks, voice, temperament, how they grew up, weakness, skills. A person is a name, an age, a district and a story. There are no jobs, classes or types, on screen or in the rules. Where people are from is in `districts.js`, what that does to them in `districts-ways.js`, and why in `DISTRICTS.md`. Rules that depend on what somebody can do ask their skills or their district through `knacks.js`.

Rivals use the same health, vitals, items and damage as the player. They act on what they have seen and heard, keep trust, debt, grudge and fear for each person, and may ally, trade, lie, steal, surrender or betray. A betrayal is hinted at first. One random rival has a past with the player.

### Your own contestant
You choose name, town, sex, age (18 to 23), looks and six attributes. Everyone starts each attribute at 2 and places 16 points, none above 8; only training reaches 9 and 10. A focused build is about as strong in total as anybody on the wall. An arena favours one or two attributes a little, for everyone in it. `tools/build-sim.mjs` checks that every build can win in every arena.

## Sponsors and drums

Four sponsors in `show-sponsors.js`: Tarnfell (outdoor gear), Punterra (betting), Halvexa (medicine), Glasshour (streaming). They reward different behaviour during the match. Enough support pays for a sealed drum on a loud cable line, which anyone can hear, cut down, redirect or open first. Rivals get drums as soon as they can afford them. For the player the sponsors hold back until it matters:

**Help when dying** (`show-backers.js`). Each sponsor settles on a feeling about you from training (what you were good at, how you treated people), the trial (its private reading and the thing people still mention) and the interview. Conduct in the match and the crowd's favour move it. When you are close to dying (`crisis`: bleeding, weak, infection, venom, cold, thirst, hunger), the best placed sponsor answers. Fond ones come early with the best they have, lukewarm ones wait until it is nearly over and send little, and below `LEAST` nobody comes and you are told so. Each gift makes the next harder to get. It is a small tin under a silver parachute with a chime and a note naming something they really saw. A rival can reach it first.

**Courage and character** (`show-character.js`, reasons in `docs/CHARACTER.md`). What you do in the match is read as bravery, recklessness, mercy, cruelty, loyalty, grief and so on, from how much danger you were in, whether you could have left and who gained. Each sponsor values these differently, the crowd can get you wrong, and you only find out through gifts, notes, commentary and people.

## World

A 260 m square, the same every match, defined as data in `world-layout.js`: dam on the north edge, spillway, river, hills, sixteen platform trees, four towers, seven ruins, rope bridges at about 6, 11 and 18 m, cable lines. Lowest canopy decks are at 18 m, so the final water must stay under about 17 m.

## Systems

`main.js` loads them in this order and calls `init`, `reset` and `update` on each. They talk through `G` and `G.events`.

| System | Files | Does |
|---|---|---|
| audio | `audio*.js` | Synthesised sounds, positional voices, score |
| world | `world*.js` | Ground, trees, collision, routes, bridges, practice hall |
| water, weather, fx | `water.js`, `weather.js`, `fx.js` | Level and flow; day to dawn, rain, light; blood, fire, smoke |
| items | `items*.js` | Definitions, models, loose items in one batch |
| bodies | `bodies*.js` | People: shape, faces, poses, wounds, falling. Shapes are built by `bodies-worker.js` and kept on the device; the store empties itself when that code changes. On localhost it is off unless `?shapes=1` |
| player | `player*.js` | Movement, hands, storage, view effects |
| combat | `combat*.js` | Blades, bows, thrown things, grabbing, damage |
| survival | `survival*.js` | Needs, wounds, recipes, hand work, fires, traps, crates |
| creatures | `creatures*.js` | Boar, wolves, snakes, leeches |
| rivals | `rivals*.js` | Perception, decisions, fighting, deals, speech |
| show | `show*.js` | Practice, showcase, odds, sponsors, drums, producers, board |
| match | `match.js` | Phases, water clock, results, records |
| ui | `ui*.js` | Panels, pointer, wrist display, menus |

`input.js` gives hands the same shape in the headset and on a keyboard, so other systems rarely need to know which is in use.

## Rules worth keeping

- The view moves only by an amount the player asked for. Walls stop the body, never push the view.
- Held things are sprung bodies. Mass and balance decide how fast they follow the hand.
- Damage comes from the real speed, edge angle and travel of the weapon.
- Nothing essential needs more than 2 x 2 m of floor.
- Information sits on the wrist, the boards and the world, not on the edge of the view.
- Nothing carries over between matches except records and settings. A match in progress can be saved (`save.js`).

## Publishing and offline copy

GitHub Pages serves the repository as it is. There is no build step except the file list.

- `tools/build-files.mjs` writes `files.json`: every game file with its hash, and a version made from all of them. `tools`, `shots`, `docs` and hidden files are left out.
- `sw.js` stores files by hash. On opening it checks `files.json`, downloads only missing hashes, verifies each one, and switches version only when all are present. An open page and its workers stay on the version they started with.
- If the list and the files do not match, for example halfway through a publish, the device keeps its old complete version and tries again next time.
- If `files.json` is not rebuilt before a publish, devices that already have the game will not see the change.
- The worker is not registered on localhost, so development always uses the files on disk.

## Open work

1. Play on a real Quest 3: frame rate, comfort, grip angle, reach zones, text size.
2. Measure a full match against the budget in `CONTRACT.md`.
3. Give the player a way to sleep, or remove tiredness for the player.
4. On a keyboard, a bow in the right hand (including one taken from the back with 1) cannot be drawn with left click alone. It should move to the left hand by itself.
5. Unresolved items in `INTEGRATION.md`.
