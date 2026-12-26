# More ideas from the Hunger Games

Research from 2026-12-26, to choose from. Nothing here is built. `HUNGER-GAMES.md` has the first list (toll, pack, rulings, towns, coach, wasps, coming out), which is not repeated. As there, we use what a concept does and give it our own names, places and wording. Everyone is an adult.

Six separate searches covered the books, the films, fan works and similar games, the machinery around the contest, the psychology of the people in it, and real survival and contests. Similar ideas are merged; "found by" says how many of the six arrived at one.

**How it is ranked:** by how much it adds for one player in a headset. High means it happens in most matches, uses hands, head or voice, and leaves a decision or a story behind.

**How sure this is:** sources are mostly study guides, wikis and articles, read through a summary, not the novels or films themselves. *From memory* marks a claim no page was opened for. Notes on our code come from reading and searching it, not from playing. Sizes and Quest costs are estimates; nothing was measured on a headset. Small is about one file, medium two to four files, large a new system or place.

## The list at a glance

| | Concept | Adds | Size | Quest cost |
|---|---|---|---|---|
| 1 | The last minute before the doors | Every match opens like the Games | Medium | 19 people in view at once |
| 2 | Followed, and searched for | Hiding becomes the scariest part | Medium | One draw call |
| 3 | The pack's store | A target for the long middle | Medium | 2 to 4 draw calls |
| 4 | Calling out to people in the forest | Free talk where it matters most | Large | None |
| 5 | Lenses in the trees | You can see you are watched, and use it | Medium | One draw call |
| 6 | The screens lie about you | Your reputation is taken from you | Medium | Existing screen |
| 7 | Calls between allies, and false ones | Allies matter when out of sight | Medium | None |
| 8 | Keeping the watch | Trust you prove by sitting still | Small | None |
| 9 | A forest with a timetable | Reward for noticing | Medium | Existing effects |
| 10 | The cup you are handed | A meal becomes a duel | Medium | None |
| 11 | An alliance with an agreed end | Each toll counts down a friendship | Small | None |
| 12 | The raised finger | Mercy in front of a crowd | Small | None |
| 13 | A rival's first kill | Killers look like people | Medium | None |
| 14 | Someone who freezes | A meeting that is not a fight | Small | None |
| 15 | The coach's silence | No help is a clue | Small | None |
| 16 | The arrow stays in | Wounds handled with your hands | Small | None |
| 17 | Break the machine | One blow against the Organizers | Large | One small passage |
| 18 | The crowded shelter | Strangers, a storm, a dead lamp | Medium | Six bodies close up |
| 19 | Stash it, or throw it down | Packs become a choice | Medium | Small |
| 20 | What you did not see | The others' stories, afterwards | Medium | None |

## The top ten

### 1. The last minute before the doors
Found by: films, books.

- **There:** a last private moment with someone on your side, a tube up into the light, sixty seconds exposed on a plate in sight of the gear and each other, death for moving early, then an opening played with most natural sound gone (staging *from memory*). The second film's editor and director describe building the reveal from a narrow tube and a picture that opens out ([Inverse](https://www.inverse.com/entertainment/catching-fire-10-year-anniversary-interview-francis-lawrence), [Post Magazine](https://www.postmagazine.com/Publications/Post-Magazine/2013/December-1-2013/Edit-This-The-Hunger-Games-Catching-Fire.aspx)). The first film's mix stays close to breath, fingers and bowstring ([Mix](https://www.mixonline.com/sfp/sound-hunger-games-369313)).
- **Here:** a bare cell with a bench, a cup of water, a jacket and your coach. You step into the bay, a grille shuts, and you cannot hear the coach's last sentence. The steel door lifts slowly, light climbing from your boots to your eyes, but a waist-high bar stays down. For twenty seconds you see the gear and nineteen faces along the dam. Nod to an ally; stare at someone. Push past the bar early and yours sticks for three seconds after the horn. Then sound drops to your breath and feet for about fifteen seconds, and comes back when you reach the trees or someone hits you.
- **Touches:** `match.js` (15 s `release` countdown, `M.locked`), `world.js` `openDoors`, `show-rooms.js`, `show-draw.js` (the coach is a voice only so far), `audio.js` (the `wet` filter, today used under water).
- **Build order:** the hush and slow door first (small), then the bar, then the cell.
- **Weakness:** this may be the heaviest view in the match, so hold the others nearly still. The countdown already pulls the player back when they stray, so drifting in the real room must not count as a false start. Keep anything within 4 m audible. The cell must be skippable.

### 2. Followed, and searched for
Found by: real survival, fan games.

- **There:** much of the first book is lying still while hunters pass (*from memory*). The Darwin Project built a contest on footprints and warm fires ([PC Gamer](https://www.pcgamer.com/hunting-system-in-battle-royale-game-the-darwin-project-lets-you-track-enemy-footprints)). Army guides describe reading direction, load and age from prints, and walking backward, brushing them out or using water to lose a follower ([tracking](https://www.globalsecurity.org/military/library/policy/army/fm/7-93/Appf.htm), [evasion](https://irp.fas.org/doddir/army/fm21-76-1.pdf)).
- **Here:** you crouch over a print in the mud: deep means a loaded person, blurred means before the rain. A palm over ash tells you how long ago they left. Your own prints follow you, so you wade, step on stone, sweep with a branch, or lead them past a snare. When a hunter loses sight of you they slow down, part the ferns, push a spear into cover and bluff: "I can see your boots." You are folded up on your real floor deciding whether to run.
- **Touches:** `rivals-mind.js` (`createTrail`, and a `search` goal through `mind.addGoal`), `rivals-move.js`, `player-move.js`, `world.decal`, `rivals-speech.js`.
- **In the code today:** rivals already follow each other's trails, but the only `R.trail.add` is for rivals, so the player leaves none, and prints are never drawn. A rival who loses you ends the fight, sometimes says so, and may later wander after a trail. There is no close search.
- **Weakness:** leaf litter hides prints, so show them in mud, sand and wet concrete only. Cap a search at 40 seconds, support sitting, and tune carefully or rivals will find you every time.

### 3. The pack's store
Found by: books.

- **There:** the strong group piles its supplies in the open and mines the ground around them. One girl steals by copying the safe steps; the heroine destroys the lot from a distance ([chapter 16](https://americanliterature.com/story-so-far/the-hunger-games/chapter-16/), [SparkNotes](https://www.sparknotes.com/lit/the-hunger-games/section6/)).
- **Here:** the pack keeps food and medicine in a ruin ringed with its own snares, deadfalls and tin alarms. You lie watching where they put their feet, then step over the wires for real. Take a little and they may not notice. Burn it and they go hungry, quarrel and have to forage. One ally can light a fire elsewhere to draw them off.
- **Touches:** `rivals-pack.js` (shares and hunts together, but keeps no store), `survival-build.js` (all three traps exist), `rivals-mind.js`, `save-parts.js`.
- **Weakness:** they must never walk into their own traps, and the store must sit above the next rise or be moved before it.

### 4. Calling out to people in the forest
Found by: fan games, real survival.

- **There:** alliances begin with a voice from cover, before anyone is seen (*from memory*). In games where strangers can talk, players tell stories about deciding whether a friendly voice was honest ([Arc Raiders](https://www.gfinityesports.com/article/arc-raiders-is-at-its-best-when-nobody-knows-who-to-trust), [DayZ](https://www.pcgamer.com/dayz-diaries-the-one-where-a-friendly-player-gives-andy-a-crisis-of-conscience)).
- **Here:** from behind a tree you say "I'm not here to fight. Is that you, Mara?" and someone answers without showing themselves. Whisper and only your ally hears; shout and heads turn sixty metres off. You can lie about where you are, ask outright "will you turn on me?", or shout to pull a hunter off a friend. A promise said aloud is remembered.
- **Touches:** `voice.js`, `voice-sense.js`, `rivals-deals.js`, `rivals.js` `hear`. Today speech is only listened for by the talk panel; raised hands, offering and pointing already work in the forest.
- **Fits with:** `improve-questions`, which is building free conversation before the match. This takes it into the match and should use the same code.
- **Weakness:** an answer that takes two seconds, or a misheard line, is dangerous at knife range. Up close use a few clear meanings and written replies; keep the longer conversation for camps. Unclear speech gets "What?", never an attack. Listen only while a button is held, so noise at home cannot kill you.

### 5. Lenses in the trees
Found by: films, audience and Gamemakers.

- **There:** the heroine controls her face because she knows she is being filmed ([LitCharts](https://www.litcharts.com/lit/the-hunger-games/chapter-12)). Real Survivor players have worked out where things are hidden from what the camera crew does ([Cheat Sheet](https://www.cheatsheet.com/entertainment/survivor-camera-operators-reveal-hidden-immunity-idols.html)).
- **Here:** about twenty small glass eyes in bark, bridge posts and towers, with a faint motor sound. One turns to follow you. If it turns away, something is happening over there. Look into it and speak, smear it with mud, smash it, or step out of its view before you do something you do not want seen. An area with no eyes gets a visit from the Organizers.
- **Touches:** a new `show-cameras.js`, `world-layout.js`, `show-producers.js`, `rivals-kin.js` (who learns of a deed).
- **In the code today:** people talk about cameras, but none exist in the forest.
- **Weakness:** they could become a rival detector, so let them lag and sometimes watch nothing.
- **Link:** a deed done in front of a lens is a natural input for the courage and sponsor work in the other thread.

### 6. The screens lie about you
Found by: audience and Gamemakers. Needs nothing else, but is better with 5.

- **There:** the official recap of an earlier contest cuts every act of solidarity and makes the winner look selfish ([recap](https://inkandimaginings.com/sunrise-on-the-reaping-chapter-by-chapter-recap/)). Real shows splice speech so people say what they never said ([Refinery29](https://www.refinery29.com/en-us/2021/08/10627696/the-bachelorette-producers-editing-frankenbiting-manipulation)).
- **Here:** at nightfall the towers show three captioned stills. One leaves out the cause: you over a body, not the attack before it. Or your interview is cut: "I would never leave her" becomes "I would leave her". Someone who saw it raises a weapon when you meet. You explain, show proof, find the witness, or use the fear.
- **Touches:** `rivals-kin.js` (`broadcast()` spreads only true deeds today), `show-board.js`, `show-social.js`, `rivals-deals.js`.
- **Weakness:** unfair if you cannot answer it. One lie at a time, always bent from something real, with at least one person who doubts it. Edit the words, never keep a recording.

### 7. Calls between allies, and false ones
Found by: books, films, fan games, audience, psychology. The most repeated idea.

- **There:** two allies agree a short tune that means "I am safe", and an unlit fire says something went wrong ([SparkNotes](https://www.sparknotes.com/lit/the-hunger-games/section6/)). In the second book birds repeat loved ones in distress, and those with nobody left are untouched ([Shmoop](https://www.shmoop.com/study-guides/catching-fire/chapter-24-summary.html)). In Battle Royale a killer exploits two friends' bird call ([Wikipedia](https://en.wikipedia.org/wiki/Izumi_Kanai)).
- **Here:** knock a trunk three times and your ally answers from where they really are. One evening nothing answers. Another time the right call comes from the wrong side, because somebody has been listening. Once in a match an old loudspeaker calls for help as your ally: always the same words, and no reply when you ask a question. Find it and tear it down.
- **Touches:** `rivals-pact.js` (`signal()` lets a rival signal at the first meeting; the player cannot answer or repeat it), `audio.js`, `show-producers.js`.
- **Build order:** knocks and answers, then the thief, then the loudspeaker.
- **Weakness:** needs an ally. The browser's own speech cannot be placed in space, so the loudspeaker needs made sounds and a subtitle. Use it once, for help, never for suffering.

### 8. Keeping the watch
Found by: psychology.

- **There:** allies sleep in turns, and the one awake holds everyone's life (*from memory*).
- **Here:** an ally asks you to sit up while they sleep. Their pack is open beside you. You listen for a minute, something moves, and you decide whether to wake them with a hand on the shoulder. Stay and they trust you far more. Wander off, steal, or walk away for good, and they wake to it.
- **Touches:** `rivals-mind.js` (`sleep`), `rivals-kin.js`, `survival-hands.js`.
- **In the code today:** the check for a guard counts only allies with a `mind`, so a rival never counts the player as one.
- **Weakness:** a minute of nothing is dull. Keep it to 45 to 90 seconds with one doubtful sound.

### 9. A forest with a timetable
Found by: books.

- **There:** the arena is a clock: each section has its own danger at its own hour, and working that out saves the group ([wiki](https://thehungergames.fandom.com/wiki/75th_Hunger_Games), [GradeSaver](https://www.gradesaver.com/catching-fire/study-guide/summary-part-3-the-enemy-chapters-22-24)).
- **Here:** the Organizers' pushes follow a hidden order through five or six parts of the forest, new each match. Each has a sign: birds leaving, a horn on one tower. You mark it in charcoal on the survey map, or trade for a half that somebody else knows. Then you shelter where it has just been, or lead hunters into the next one.
- **Touches:** `show-producers.js` (chooses by dullness and how many are alive), `days.js`, `survival-props.js`, `rivals-deals.js`.
- **Weakness:** a short match may end before the pattern repeats, so build it for the long match. Pacing still has to win when the match goes quiet, which will break the pattern now and then; let the Organizer admit it.

### 10. The cup you are handed
Found by: books, fan games.

- **There:** in the prequel the winner uses poison ([SparkNotes](https://sparknotes.com/lit/songbirds-and-snakes/section7)). In Battle Royale poison meant for one person kills another, and friends turn on each other over who did it ([Wikipedia](https://en.wikipedia.org/wiki/Izumi_Kanai)).
- **Here:** three people share a pot under one roof and someone passes you a cup. Smell it, watch whether they drink first, swap cups, or tip it out behind you. You can crush nightberries into one yourself. When someone falls, everyone looks at everyone, and they may blame the wrong person.
- **Touches:** `survival-vitals.js` (delayed poison exists), `items-defs.js`, `rivals-deals.js`, `rivals-kin.js`.
- **Weakness:** poison could become the best way to win. Keep the berries scarce, the crushing visible and the taste bitter, and let careful people refuse.

## The next ten

**11. An alliance with an agreed end.** Allies in the second book agree when to part ([SparkNotes](https://www.sparknotes.com/lit/catching-fire/section9)); in repeated games with a known end, people betray earlier as they gain experience ([study](https://faculty.econ.ucsb.edu/~sevgi/EmbreyFrechetteYuksel_June2017.pdf)). You hold up fingers: until six are left. Now each toll also counts down the friendship. Honest people part at the number; others move one early. `rivals-deals.js` `waver`, `show-toll.js`. *Weakness:* the early move must vary.

**12. The raised finger.** Beaten gladiators raised a finger and the organiser could decide ([National Geographic](https://www.nationalgeographic.com/magazine/article/two-gladiators-enter-only-one-leaves-alive-right-think-again-feature), [Encyclopaedia Romana](https://penelope.uchicago.edu/encyclopaedia_Romana/gladiators/polliceverso.html)). A beaten rival holds up a hand, the speakers go quiet and your Organizer says what they want. You answer with your body: lower the blade and offer a hand, or strike. When you lose, you raise yours. Surrender exists; this replaces the card. `rivals-deals.js`, `show-producers-voice.js`. *Weakness:* routine if used more than twice a match.

**13. A rival's first kill.** The heroine's first kill makes her think of his family ([SparkNotes](https://www.sparknotes.com/lit/the-hunger-games/section6/)). You come on someone kneeling by a body, shaking, or looting too fast. Talk, take the knife, or leave. They are changed afterwards. The player's own version exists in `rivals-kin.js`. `rivals.js`, `bodies-poses.js`. *Weakness:* you seldom see kills, so it needs traces: an unwashed blade, a changed voice.

**14. Someone who freezes.** Freezing is alert stillness before action ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5332864)). A surprised rival locks, eyes on you. Quick hands set them off; open palms and a quiet voice bring them back. `rivals-mind.js`, `rivals-fight.js`. *Weakness:* looks like a bug without visible breathing and moving eyes.

**15. The coach's silence.** The heroine works out that no water is coming because she is nearly there ([LitCharts](https://www.litcharts.com/lit/the-hunger-games/chapter-12)). You ask for water, nothing comes, and that is the answer: look for damp ground, frogs, midges. `show-draw.js`, `show-backers.js`. *Weakness:* the coach must teach the rule first.

**16. The arrow stays in.** Leave it and every knock hurts, snap it short, or pull it out and press hard. Asking an ally to pull it is real trust. The shaft already shows in your body and vanishes once dressed. `player-body.js`, `survival-hands.js`. *Weakness:* keep it quick and practical.

**17. Break the machine.** In the second prequel contestants get in through an animal hatch and flood the controls ([SuperSummary](https://www.supersummary.com/sunrise-on-the-reaping/part-2-chapters-13-18-summary)). Jam a gate as it closes, crawl in, turn a valve: dark screens, or a rise 90 seconds late. Then they come for you. `world-build.js`, `show-producers.js`, `match.js`. *Weakness:* large, and the water clock holds the match together. Once a match.

**18. The crowded shelter.** From Squid Game's night of allowed killing ([recap](https://readysteadycut.com/2021/09/17/squid-game-season-1-episode-4-recap-stick-to-the-team/)). A storm makes one ruin the only warm place. Six strangers, too little food, and the lamp fails for forty seconds. `show-producers.js`, `weather.js`. *Weakness:* six bodies close up; measure first. Needs a truce that can break, or everyone just fights.

**19. Stash it, or throw it down.** On Alone, animals raid stored food ([Quillette](https://quillette.com/2022/07/05/lessons-on-the-human-condition-from-a-survivalist-reality-show/)). Haul a bundle over a branch and travel light, and perhaps find it half taken. When chased, throw off your pack and see whether they stop for it. `player-gear.js`, `rivals-mind.js`. *Weakness:* a stash pays off only in the long match; the thrown pack works in both.

**20. What you did not see.** A popular fan simulator is only a log of everyone's days, and people build stories from it ([wiki](https://birdietalk-productions.fandom.com/wiki/BrantSteele_Hunger_Games_Simulator?oldid=6212)). Afterwards, six short moments with portraits: who followed you for ten minutes, who refused to sell you. `G.events`, `ui-menu.js`. *Weakness:* adds nothing during play.

## Small additions
Cheap, and best added to something above.

- **Hurt ears:** a hard blow or close thunder leaves one side dull for minutes. Quiet ringing, with a setting to turn it off. `audio.js`, `combat.js` `daze`.
- **Stop and listen:** hold still for three seconds and far sounds come clear. Goes with 2.
- **Against the sky:** people on bridges and ridges are seen from much farther. Goes with 2; someone has to tell you.
- **Mud on your arms:** hides you when still, makes you colder, washes off. Goes with 2.
- **Smoke that shows:** damp wood sends up a column you can see from afar, yours or theirs.
- **Rain caught in a tarp**, and a river that fouls late in the match.
- **A stranger with your coach's token:** sent to help, or did they take it off a body?
- **The dead laid straight:** a jacket over them, twenty exposed seconds, and someone from their town may let you pass once. Closing their eyes exists.
- **Families at the last eight:** a relative on the towers lets a weakness slip, theirs or yours (*from memory*).
- **The call for peace:** someone shouts from a tower for everyone to come and talk. The pack hears it too.
- **A figure that is a stump:** long match, badly short of sleep. Look straight at it and it is wood. Never fake the wrist display, a siren or a toll.
- **Quiet after a fight:** the Organizers hold off for half a minute while you clean the blade.

## What to build first
Not all of it. Every system needs balancing against the rest, and players of The Culling were let down by long empty endings and repeated lines, not by too few features ([PC Gamer](https://pcgamer.com/the-cullings-take-on-battle-royale-is-sloppy-but-fun)). Suggested order:

1. **1 (hush and slow door), 8, 11 and 15.** Small, and felt in nearly every match.
2. **2 and 3 together.** They fill the long middle: one gives you something to fear, the other something to do.
3. **5, then 6.** The feeling of being watched.
4. **4 and 7**, once the conversation work in `improve-questions` has settled.

Test the second and third groups on a real Quest 3 before adding more.

## Considered and left out
- **Shaking or moving the view, slow motion:** sickness, and hands stop matching.
- **Shaking the player's hands from fear:** can look like bad tracking. Tremble a held object at most.
- **A spinning or changing arena, poison fog:** sickness, and see-through layers are costly on Quest 3.
- **Two winners, a way to quit, hidden immunity:** remove the one-winner rule or the fear.
- **Cutting out a tracker, performed romance:** wrong for this game.
- **Drones, a commentator, an escort:** more noise in a game that needs quiet.
- **A costume parade or train ride:** long, with little to do. The jacket in 1 keeps the useful part.
- **Frozen or desert arenas:** each is a whole new world, and the dam and rising water are this one's identity.
