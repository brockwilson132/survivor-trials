# Handover: AI minds and the AI coach (branch `minds-with-districts`)

## Done
- Every rival can have an AI mind: `js/minds-api.js` (keys, limits, one request), `js/minds-note.js` (what a person is told, how the answer is read), `js/minds.js` (when to ask, what to remember, carrying it out). Free services first, Claude fills gaps under caps. Without a key everything behaves as before.
- Merged in: improve-districts 447dcd9, the third update (main 4b3968c), improve-handsfree 474f754.
- Notes to the models no longer mention trades ("fencer", "paramedic"): people are described by district, reasons, home and what was seen of them, plus the public score. `rivals.free.busy` is now also true while somebody is thinking of an answer.
- Tests run on this merge, in node only: minds-test, voice-brain, rivals-talk, voice-ears, voice-ask, voice-test, show-draw, days-test. No browser test of the merge yet. save-test passes too. One whole stand-in match with 24 people ran on the merge without errors.

## The coach (js/show-mentor.js, js/show-mentor-words.js)
- `S.mentor` is the player's own district's mentor. Face them and talk at supper, during the scores, backstage (they stand by the door) and in the launch room: `S.ears`, X or T, or phrases to pick without a microphone. They also start by themselves (`first(kind, fallback)`), with the answer fetched beforehand (`prepare`).
- `note()` holds what staff could see: training, company, scores once read out, which arena it is on the last morning. Never a rival's secret, so the coach can be wrong. `written()`, `opening()` and `phrases()` answer without a key.
- A plan both agree on (`PLANS`, eight kinds) is saved with the match. In the match, tins sent in a crisis get one thing that fits it (`fit`), and once a match the coach asks a sponsor for something for it (`errand`, `B.favour`).
- At most 60 requests a match, not counted in the rivals' share. With Claude Haiku that is about 2 cents at the very most, half a cent for fifteen answers.
- Everything that speaks on a timer before the match waits for `S.mentor.busy`.
- Test: `tools/show-mentor.mjs [ai|written] [folder]`. No real model has played the coach yet.
- Backstage in the emulated headset the worst view is 404,000 triangles, and 403,800 with the coach hidden: that room was already at the limit.

## Entry point for any other AI speaker (the host)
`import { line } from './minds-api.js'`, then
`const m = line.choose(null, true, keep); if (m) { const o = await line.ask({ model: m, system, user, schema, tokens, wait, signal, read: s => speech(s) || null }); if (o.ok) … }`
It never throws; `o` is `{ ok, text, value, why, ms, usd, tokens }`. `keep` (0 to 1) leaves that part of the day's allowance for others. Clean the words with `speech()` from `minds-note.js` before anyone says them. Always have a written line ready for when it is not ok.

## Fixed after the browser test of f0bb0d8
- Start buttons stay in view with the key box open (`tools/keys-page.mjs`, eight window sizes). The rest of the page scrolls inside `#more`.
- `line.ask` takes `read`, which turns the text into something usable or null. Three bad answers or failures in a row and that model rests for 1, 2, 4 ... up to 15 minutes.
- Whole matches in a real browser with every system: `tools/minds-page.mjs [seed=] [mode=ok|off|junk|down|slow] [arena=frost]`. AI minds add nothing measurable to a frame.

## Limits, fear and the days before the doors
- **The free limits (26 December 2026).** Groq: 10 requests a minute, 100 a day, 8,000 tokens a minute and 200,000 a day for each model (console.groq.com/docs/rate-limits; its table says Developer plan, so a free account may differ: console.groq.com/settings/limits). Google prints no numbers (ai.google.dev/gemini-api/docs/rate-limits sends you to AI Studio). People measured 20 a day for each Flash model, 500 for each Flash-Lite and 14,400 with 16,000 tokens a minute for each Gemma 4 model (dev.to/romeroyang, imisofts.com, github.com/naveencreation/gemini-free-tier-limits). We set Gemma at 1,500. Google's day ends at midnight in California, so that is our day.
- **Not certain about Gemma:** its page documents thinking `minimal`, but not the OpenAI-style address we use. If it refuses, it is asked more simply twice, then left alone for an hour.
- **Who answers what:** ordinary decisions go to free models first. `line.speaker()` gives Claude Haiku everything said to the player (people, coach, host) when there is a key. Three people have Haiku as their own model for variety.
- **Trouble:** `trouble()` in minds-api.js turns the companies' own words into a sentence. `line.trouble()` is set only when every key fails; then the wrist and one message say so, and the first page names the reason after the match.
- **Sharing out the free use** (`ahead()` and `count()` in `js/minds.js`, `line.spare(keep)`): the match's share is 350 decisions (750 for a long one), or what is left today if that is less. Ahead of the clock, people think less often of their own accord; far ahead, only the ones near the player do. OpenRouter alone (50 a day) now lasts a whole match. When only the kept part is left, or nothing, the wrist says so once, for ten seconds of looking.
- **Fear:** `h.scare` holds the reasons (threatened, hurt, betrayed, saw or heard of a killing), and the note gives them beside the name, with "YOU ARE AFRAID OF THEM" for somebody the player threatened. What a real model makes of it is untested.
- **Before the doors:** `js/minds-before.js`, only during training and backstage, one question every 6 seconds. Friends made there are allies when the doors open, in groups of up to four. Six such pairs did not change how long a match lasts (6 matches each way, 34 to 38 minutes).
- **Without AI:** `js/voice-own.js` has everybody's own answers about growing up and being alone. Test: `tools/voice-own.mjs`.
- **People who stood still in "eat":** they searched the same empty patch again and again. They now remember for five minutes where there was nothing.
- Tests: `tools/minds-before.mjs [folder]`, and `pacts=6` in `tools/minds-sim.mjs`.

## Keys from a computer to the headset
**First way (js/minds-pair.js):** the headset shows a 12-sign code, the player types it on the computer, the keys arrive. the two browsers meet at a Piping Server: the headset listens with a waiting GET, the computer POSTs until the headset answers.
- Where they meet: Piping Server (`GET` and `POST` to the same path are joined, nothing is stored, CORS `*`, source read 26 December 2026), at `ppng.io` and `piping.onrender.com` at once. The headset asks for `/st-<40 hex>`, the computer posts there until it hears `/st-<40 hex>-back`. `/version` tells the headset whether a server is there. ntfy.sh was used first and never worked: it blocks publishing from web pages on other sites (docs.ntfy.sh/publish), so do not go back to it. HiveMQ's public broker forbids use in products. Untested: the two public servers themselves, because the cloud network cannot reach them.
- Not chosen: PeerJS Cloud (free signaling, but no connection between some home routers without a relay of your own, and needs a library); HiveMQ's public broker (its page says not for private or production data).
- Sealing: 60-bit code, one PBKDF2 of a million rounds, then separate HKDF names for the meeting place and the AES-GCM key. The place is **not** a quick hash of the code: the server sees it, and could then test codes a million times faster.
- Ten minutes by the clock, one use, new code each time. A headset that slept connects again by itself.
**Second way (js/minds-send.js):** a scrambled link with a 10-sign code, for when the servers are away. The panels for both ways are in `wire()` there.
**Tests:** `node tools/keys-pair.mjs [folder]` and `node tools/keys-send.mjs [folder]`, two browser profiles, made-up keys. `PIPING=/path/to/node_modules/piping-server` uses the real server program (1.12.9 passes, the version ppng.io shows) in place of the stand-in. The public servers could not be reached from here, so they are untested, as is a real headset.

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

## Talking to people (2026-12-27)
- What an AI is told when the player speaks is in `js/minds-talk.js`: its own rules, who stands in front of them, what they want from that person, the last ten exchanges, and the words exactly as heard, marked when heard badly. Decisions about where to go still use `js/minds-note.js`.
- `Q.hear` tries the best model for 4 s (5.5 s before the match), then a second model for 3.5 s. After 1.9 s they say "Hm." so it is not silence. A yes counts even when the model leaves the deal out: `wants()` reads it from the player's words.
- Without AI, `js/voice-answer.js` answers first: exact patterns (`ON`), then likeness to the examples in `js/voice-near.js`. To teach a new subject, add examples there, lines in `LINES` and a case in `answer`.
- An unanswered question to an AI shows as "Name (no AI)" in the subtitle, with the reason once in a message. `Q.silent()` and `Q.fault` hold the reason. Nothing is marked when AI is switched off on purpose or during a fight.
- Tests: `tools/voice-answer.mjs` (98 things to say), `tools/minds-test.mjs`, `tools/talk-noai.mjs` (a page).
