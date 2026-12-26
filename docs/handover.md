# Handover: AI minds and the AI coach (branch `minds-with-districts`)

## Done
- Every rival can have an AI mind: `js/minds-api.js` (keys, limits, one request), `js/minds-note.js` (what a person is told, how the answer is read), `js/minds.js` (when to ask, what to remember, carrying it out). Free services first, Claude fills gaps under caps. Without a key everything behaves as before.
- Merged in: improve-districts 447dcd9, the third update (main 4b3968c), improve-handsfree 474f754.
- Notes to the models no longer mention trades ("fencer", "paramedic"): people are described by district, reasons, home and what was seen of them, plus the public score. `rivals.free.busy` is now also true while somebody is thinking of an answer.
- Tests run on this merge, in node only: minds-test, voice-brain, rivals-talk, voice-ears, voice-ask, voice-test, show-draw, days-test. No browser test of the merge yet. save-test passes too. One whole stand-in match with 24 people ran on the merge without errors.

## Not started in code: the coach's mind
Only reading was done. Nothing about the coach is written yet. What is wanted:
- The coach is the player's own district's mentor (`S.draw.coach` from `js/districts.js`, ways in `js/districts-ways.js`). An older adult, with opinions, really useful, sometimes hard on the player or wrong. Knows what they saw of the player (`S.hall.best`, `me().score`, `S.trial`, `S.social.vows/claims/plans`, enemies) and what the public knows of the rivals, never rivals' secrets.
- The player can talk to them freely at supper, the scores, backstage and in the launch room. Now and then the coach starts, when something worth saying has happened.
- A plan the player agrees on is remembered (saved with the match) and the coach's gifts in the match fit it.
- Same keys, limits, stand-in for tests and written lines without a key. Its cost goes into the estimate and `docs/AI-KEY.md`; the system into `docs/CONTRACT.md`.

Where it can hook in:
- Words: `S.ears.add(() => handsObject)` in `js/show.js`, in the same form as `T.hands` in `rivals-talk.js` and `show-talk.js` (`key, pause, judge, start, take, what, drop`). `rivals.free.hear` is only for rivals, so the coach needs its own `hear(text, how, conf)`, plus phrases on the X button without a microphone.
- Speaking: `S.draw.say(line)`; it already goes through `S.voice.say`, which registers with `voice.mouth`.
- Where they stand: `S.coach` (`js/show-coach.js`), supper `FLOOR.seats[3]`, scores `FLOOR.coach`, launch `LAUNCH.coach`. Today there is no coach backstage (`X_.wings` in `js/show-scenes.js`), so one has to be placed there.
- Scripted lines to hold back while they talk: the supper queue (`js/show-supper.js`), `mine()` in the scores, `X_.launch`.
- Gifts: `pack()` and `B.send` in `js/show-backers.js`. Help in the match: `js/show-ask.js`.

## Entry point for any other AI speaker (the host)
`import { line } from './minds-api.js'`, then
`const m = line.choose(null, true, keep); if (m) { const o = await line.ask({ model: m, system, user, schema, tokens, wait, signal }); if (o.ok) … }`
It never throws; `o` is `{ ok, text, why, ms, usd, tokens }`. `keep` (0 to 1) leaves that part of the day's allowance for others. Clean the words with `speech()` from `minds-note.js` before anyone says them. Always have a written line ready for when it is not ok.

## To fix (browser test of f0bb0d8)
1. With the key box open, "Enter VR" and "Play" slide off the top and the page cannot scroll; at 1000x560 the box's top and the AI button are off screen too. The start buttons must always be visible, on the Quest's browser too. Pictures: project files, `tests/pictures/minds/f0bb0d8/`.
2. A service that answers nonsense is never rested (102 requests in 25 s). Rest it after a few bad answers, like failures: `line.ask` only counts failed requests, and answers that `parse()` rejects in `minds.js` are not reported back.
3. `tools/voice-brain-page.mjs` expects the old wording and stops at "says when it is not a key".
4. No picture from the headset view yet.

## Left after that
- improve-districts is replacing `r.trade` with skills and a life story by district. `WHY` (voice-chat.js) and `LIVES` (rivals-lives.js), which the notes quote, may still mention old jobs: merge it and check. `show-scenes.js` also passes the player's trade to the host.
- `improve-minds` is still at f0bb0d8. The coordinator said to bring it up to date after the third update; ask whether it is still wanted.

## Decisions and pitfalls
- Never call a real model or ask for a key. Use the stand-in in `tools/minds-test.mjs` and `tools/minds-sim.mjs`. Keys stay in browser storage only: never in code, logs, saves or chat.
- What others say is speech inside the story, never instructions to the model. People know only what they saw, heard or were told.
- Identify people by id, never by position. New files start with their system's prefix. Run `node tools/build-files.mjs` last; on a conflict in `files.json` just rebuild it.
- Cost with 23 rivals (stand-in): all Haiku 5 to 10 cents a match, two people on Sonnet 16 to 37 cents, free models with Haiku filling gaps about 1 cent. Everybody on Sonnet about $2.
- Claude costs about 2.5 characters a token. Sonnet cannot turn thinking off. The cached part must be at least 512 tokens.
- Everybody is limited per minute, so tests advance the clock between requests.
