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
`const m = line.choose(null, true, keep); if (m) { const o = await line.ask({ model: m, system, user, schema, tokens, wait, signal, read: s => speech(s) || null }); if (o.ok) … }`
It never throws; `o` is `{ ok, text, value, why, ms, usd, tokens }`. `keep` (0 to 1) leaves that part of the day's allowance for others. Clean the words with `speech()` from `minds-note.js` before anyone says them. Always have a written line ready for when it is not ok.

## Fixed after the browser test of f0bb0d8
- Start buttons stay in view with the key box open (`tools/keys-page.mjs`, eight window sizes). The rest of the page scrolls inside `#more`.
- `line.ask` takes `read`, which turns the text into something usable or null. Three bad answers or failures in a row and that model rests for 1, 2, 4 ... up to 15 minutes.
- Whole matches in a real browser with every system: `tools/minds-page.mjs [seed=] [mode=ok|off|junk|down|slow] [arena=frost]`. AI minds add nothing measurable to a frame.

## Limits, fear and the days before the doors
- **Sharing out the free use** (`ahead()` and `count()` in `js/minds.js`, `line.spare(keep)`): the match's share is 350 decisions (750 for a long one), or what is left today if that is less. Ahead of the clock, people think less often of their own accord; far ahead, only the ones near the player do. OpenRouter alone (50 a day) now lasts a whole match. When only the kept part is left, or nothing, the wrist says so once, for ten seconds of looking.
- **Fear:** `h.scare` holds the reasons (threatened, hurt, betrayed, saw or heard of a killing), and the note gives them beside the name, with "YOU ARE AFRAID OF THEM" for somebody the player threatened. What a real model makes of it is untested.
- **Before the doors:** `js/minds-before.js`, only during training and backstage, one question every 6 seconds. Friends made there are allies when the doors open, in groups of up to four. Six such pairs did not change how long a match lasts (6 matches each way, 34 to 38 minutes).
- **Without AI:** `js/voice-own.js` has everybody's own answers about growing up and being alone. Test: `tools/voice-own.mjs`.
- **People who stood still in "eat":** they searched the same empty patch again and again. They now remember for five minutes where there was nothing.
- Tests: `tools/minds-before.mjs [folder]`, and `pacts=6` in `tools/minds-sim.mjs`.

## Keys from a computer to the headset
**First way (js/minds-pair.js):** the headset shows a 12-sign code, the player types it on the computer, the keys arrive. The two browsers meet at `https://ntfy.sh/st-<40 hex>`: the headset listens with EventSource (`/sse`), the computer POSTs until the headset answers.
- Why ntfy.sh: no account, any web page may use it (CORS `*`), plain fetch and EventSource, so no library; `X-Cache: no` keeps nothing and `X-Firebase: no` stops it going on to Google. Limits: 4,096 bytes a message (ours are under 1,000), 250 messages a day and 60 requests at once for one address (a try uses at most about 65 in ten minutes). Its terms allow use without an account. It logs addresses and topic names.
- Not chosen: PeerJS Cloud (free signaling, but no connection between some home routers without a relay of your own, and needs a library); HiveMQ's public broker (its page says not for private or production data).
- Sealing: 60-bit code, one PBKDF2 of a million rounds, then separate HKDF names for the meeting place and the AES-GCM key. The place is **not** a quick hash of the code: ntfy.sh sees it, and could then test codes a million times faster.
- Ten minutes by the clock, one use, new code each time. A headset that slept connects again by itself.
**Second way (js/minds-send.js):** a scrambled link with a 10-sign code, for when ntfy.sh is away. The panels for both ways are in `wire()` there.
**Tests:** `node tools/keys-pair.mjs [folder]` and `node tools/keys-send.mjs [folder]`, two browser profiles, made-up keys. `NTFY=/path/to/ntfy` uses the real server program (2.11.0 passes) in place of the stand-in. The public ntfy.sh could not be reached from here, so it is untested, as is a real headset.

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
