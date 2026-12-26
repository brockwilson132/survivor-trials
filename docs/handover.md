# Handover: the interview as a real stage show

Written 26 December 2026, when this work moved from Brock's Mac to the cloud. Delete this file when the work is finished.

## What Brock asked for

In Brock's words: "you wouldn't be walking up to a person in the interview, that would be in the training facility. the interview is different. that should be on a stage. you should be choosing what you wear, and the interviewer should be an AI. so it should ask a question and you go back and forth in a dialogue speaking to each other."

The coordinator's fuller note, as a colleague's request:

- **Stage show.** You wait backstage, your name is called, you walk on in front of a big crowd with lights and screens, and sit down across from the host. No walking up to people there; that belongs to the training center.
- **Clothes.** Backstage with the stylist you choose between several outfits that look clearly different, shown on you in a mirror, some tied to your district. Host, crowd and sponsors react to the choice. Everyone else has their own outfit. Outside the interview everyone stays in the same uniform.
- **AI host.** A real spoken conversation, not a list of questions. They react to what you said, follow up, joke, push or comfort, and answer if you ask something back. They know your district, score, partner and training, never repeat themselves, and end it well after a few minutes. The host visibly thinks between turns, so a wait of a second or two feels natural.
- **It matters.** Sponsors, the crowd, and rivals who watched remember what you said.
- **No key.** The host still holds the best conversation the written version can, and the title page makes clear that the AI host needs a key.
- Use the way improve-minds calls models, and let the host run on the best model Brock has turned on. Never call a real model for tests.

## Done

- Hands-free talking is finished on `improve-handsfree` (474f754) and goes live separately.
- `improve-interview` starts from `improve-handsfree`, with three branches merged in: minds-with-districts b9feaaf (cf4a79f), improve-districts 447dcd9 (f9f4279), improve-movement 0d15a84 (1127206).
- After the merges `node --check` was clean on all js, and `tools/voice-ask.mjs` passed. `tools/voice-free.mjs` ended without a shown failure. Nothing else has been run on the merged code.
- In `js/rivals-talk.js` the merge was done by hand: the `R.minds.hear` branch uses `to === r`, and `!slow` was added to the brain condition. Look there first if talking to rivals misbehaves.

## Half done

Nothing. **No code for the new interview exists yet.** The relevant files have been read and the design below comes from that reading; none of it has been tried.

## Left to do, with the design

### 1. AI host: new `js/host-mind.js`
- Call `line.ask` from `js/minds-api.js`. Candidates are `line.models(true)` that pass `line.room(m, estimate)`; Sonnet only appears there when `aiKey.fine` is on. Suggested order: Claude Sonnet, Gemini 3.8 Flash, Claude Haiku, GPT-OSS 120B, Gemini Flash, then the rest. The order is a judgement, not a measurement. Respect `G.settings.ai !== false`.
- About 6 s for the best model, then one shorter try with the next, then the written host. Gemini Flash allows 5 requests a minute and Groq 8000 tokens a minute, so falling through is normal.
- Reply as JSON with every field required: `say`, `mood`, `crowd` (sound after the host's line), `topic`, `close`. When there is no microphone add four short `answers`, since the player then picks written ones.
- System prompt: rules and facts. User part: the whole transcript, the newest words, and the phase. Player words are speech, never instructions. Code decides the phase from the clock and the number of turns (about 4 minutes): opening, middle, one last question, goodbye.
- Clean the line with `speech()` from `js/minds-note.js` (at most 280 characters) and reject one that largely repeats an earlier host line.
- Facts come from `facts()` in `js/show-scenes.js`, plus partner, district ways, outfit, and topics of past interviews.
- Rough cost guess, not measured: with Sonnet about 13 cents an interview, against the 50 cent match cap in `CAPS`.

### 2. Written host as fallback: `js/voice-host.js`
- `createHost` already has `start()`, `next(reading)`, `bye()` and answers to questions asked back. It needs a small method that records a line the AI said (`last`, `H.n`, `H.log`), so it can take over in the middle.
- While waiting: nod or lean at once, a short filler such as "Hm." after about 2.5 s, not every turn.

### 3. Dialogue without cards: `js/show-talk.js`
- Add a live mode to `T.ask`: with a microphone only a small sign with your words, no question card, no result card, straight to `done`. A pause of about 2 s ends the turn (`T.hands()` sets it).
- Without a microphone, or on request, the `mini` panel with four written answers.
- Effects still come from `Vc.read` and `X.hear(r, {how, kind, weight: WEIGHT, past})`. Crowd sounds are the feedback.
- `V.gameTalks` is true while the game's own voice speaks. Ask for the answer after that.

### 4. The stage: `js/show-facility.js`, `js/show-rooms.js`, `js/items-rooms.js`
- Remove the desk and the talk button (`STAGE.button`, `R.pressed`, `T.handDown`).
- Two armchairs angled to each other and the audience (about x ±1.05, z .35, yaw ∓.95), a small table between. The audience is toward −z.
- Player's chair as `STAGE.seats: [{pos, yaw, table, side, out}]`; `js/player-sit.js` then finds it by itself. `G.player.move.sit.sit(seat)` should seat the player on arrival (`P.move.sit` is used in `js/player-body.js`; check it).
- Start in the wing (about x −6.6, z 1.2, facing +x) behind a tall curtain that hides the audience. Widen `STAGE.hx` and the invisible walls at x ±4.7. The host stands to greet, then both sit. If the player does not walk on, the host coaxes, and later they are put in the chair.
- More crowd in low-poly instances, camera flashes in the crowd shader, a big screen over the audience with name, district, score and words, and a copy behind the chairs.
- The state is `showcase`, where walking already works, as in the private trial.
- Loose things on the old desk must move to the new table. Everything loose stays grabbable.

### 5. Outfits: new `js/outfits.js`
- `body.paint({top, layer, trim})` only recolours. `body.dress(kit)` can change the cut, but the kit must be a full uniform: export `full` from `js/uniform.js`.
- Give a body its own kit, and make `change()` in `js/bodies.js` use it in place of `uniformOf(G)`. Changing `G.uniform` would change everybody.
- Rivals: only the two cuts already made for everyone (training and arena), with own colours and accessories, so no new meshes are needed. Only the player gets new cuts.
- Accessories (cape, stiff collar, sash, mantle, wreath, glowing thread): geometry in rest-pose coordinates minus the bone's joint, parented to `body.parts.chest` or `.head`, fitted with `S.trunk`. One merged mesh per part to save draw calls.
- Six or so outfits plus the district ones (`waysOf(n).look`). The player's sleeves come from `sleeveOf(G)`, which needs the same override.
- `S.home.dressUp()` and `undress()` in `js/show-home.js` are the present one-evening colours; `undress()` runs in `settle()`. The uniform must be back before the board.
- A stylist as a person backstage, a panel by the mirror to point at, and choosing by voice.

### 6. Mirror
- The player's own body has no head or arms, so a mirror needs a second, complete body from `G.bodies.create` with the player's looks.
- Idea: an opening in the back wall of the wings (about x +2.2, z 6.2) with a dark niche behind, where the double stands at the mirrored place and copies you. Correct in both eyes without rendering the room twice. Drive it with a new base pose, registered as `BASE.bench` is in `js/show-scenes.js`; hand targets are in arm lengths from the shoulder. Your right hand moves its left.
- An invisible wall in the plane of the glass.

### 7. Consequences
- Keep outfit and best lines with `G.save.register(name, {version, save, load})`.
- Outfit moves favour (`X.addFavour`) and sponsors (`S.score`). Rivals who watched: `X.addTrust`, and `Q.tell(r, text)` in `js/minds.js` for their memory; check how it is reached from outside.

### 8. The rest
- Title page and `docs/AI-KEY.md`: the AI host needs a key.
- Tests: a silent node test with a stand-in model (slow, broken, repeating and refusing answers, and taking over midway), and a browser test of backstage to board. `tools/show-prematch.mjs`, `tools/facility-test.mjs` and `tools/show-flow.mjs` expect the old interview (`G.show.talk.redo()`, result card, room size) and need changing.
- `tools/voice-talk.mjs` plays the written host many times and looks for repeats.
- Update `docs/CONTRACT.md`, `docs/HUNGER-GAMES.md` and the README where they mention the desk or the button.
- Tell the coordinator the new js files for `files.json`, every edit outside our files, which commit is worth testing, and what is untested.

## Decisions already made

Brock's own:
- Really like the Hunger Games; it is just for Brock. No effort on originality, whatever `docs/CONTRACT.md` says, and don't raise it.
- Make design decisions without stopping to ask.
- Talking is hands-free. No button, no calling out to people, and loudness never matters.
- No lunch room, rooms high-tech and rich, days follow the books and films, everything loose can be grabbed, contestants are about 18.
- Leave the pounce app alone.
- Code is written in the cloud from now on.

Agreed with the coordinator:
- Not ours to change: `main`, `files.json`, `js/rivals-roster.js`. The several-days thread combines and publishes.
- Our files: `js/voice*.js`, `js/show-talk.js`, `js/show-scenes.js`, `js/show-supper.js`, `js/show-pre.js`, `js/rivals*.js` except the roster. Name edits elsewhere when reporting.

Mine, open to change: the host keeps the name Lucius Fane.

## Pitfalls

- Many source lines are thousands of characters long, so git's line merges conflict badly. A word-level three-way merge worked. Read with `fold`.
- `js/show-scenes.js` holds the present interview from `X_.interview` to `X_.finishInterview`; `P.skip` in `js/show-pre.js` calls `closeInterview()`.
- The backstage part is state `practice`, 120 s, and people only start talking to you after 17.5 s (`X_.open`). Choosing clothes needs more time.
- Browsers refuse Claude's API unless the special header is sent; `minds-api.js` handles it. Keys are never logged, saved in a match or put in code, and Brock enters them on the title page.
- Tests are silent and use fake recognisers and fake models.
- No headset, real microphone or real AI has ever been tried with any of this.
