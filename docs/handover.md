# Handover: the odds board, start to finish (branch improve-odds)

Temporary note for whoever carries on. Delete it before the branch goes live.

Brock's words: "the odds/betting board should be persistent throughout the entire beginning, from the start all the way through to the end of the battle/arena. It should be constantly updating." Design decisions are ours to make without questions.

## State

- **Done:** branch made from `origin/integrate` (4b3968c), then `origin/improve-districts` (447dcd9) merged in, because it goes live first and rewrites the same files (24 people, 6 columns on the board). Conflicts were in `js/show-coach.js` (kept the district comment and `civil: true`) and `files.json` (rebuilt).
- **Half done:** nothing. The code was read and the design below was made; no odds code is written.
- **Tests:** none were run, not even after the merge. Start with `node tools/facility-test.mjs` and `node tools/home-test.mjs`.

## How it works today

- `js/show-odds.js`: `rating` to `price` to `a.odds`, `a.trend` (7% over 25 s). It reads everybody's real health, needs and weapon, so it shows what nobody saw.
- `js/show.js`: `market()` runs every 2.5 s in play, every 1.6 s in the 40 s `board` state, and otherwise only at single moments. During training, supper, waiting and backstage nothing moves.
- `js/show-board.js`: one 1920x1024 texture, painted a tile at a time. `js/world.js` puts it (`screenMat`) on the hall wall, the dam and the four towers. The rooms at x 1200 to 1600 (`show-facility.js` shapes, `show-rooms.js` drawing) have no board.
- In play one tile is painted per 1.2 s, so a full round can take about 29 s.
- `js/ui-wrist.js` shows only your own odds and arrow.
- `r.mind.fav` (the favourite, a little more hunted) is set once, in `rivals.js` when the doors open.

### Leaks found
- `S.judged()` runs before the scores are read out, so `a.showcase`, and the 'Trial' sponsor points through `a.buzz`, move the odds early.
- `price` gives the dead no weight at once, so everybody else's odds jump before the toll or roll.
- `a.kills`, `a.drama` and `a.revealed` change whether or not a camera saw it, and the board draws `a.kills`.

## Planned design (ours, all open to change)

**A new `js/show-market.js`** that owns what the public knows, with its own random numbers (as `show-cameras.js` has) and its own save part.
- For each person, a snapshot of blood, limbs, needs, sleep, weapon and allies, renewed only when filmed: a lens sees them (`S.cameras.sees`), they are on the spillway (z < -58, the dam's cameras), or near a tower. With no lenses at all, everything counts as filmed, as `S.cameras.film` does. Check one person every 0.1 s or so, not all at once.
- `rating` split into named terms, so the reason for a change is the term that changed most. Reasons are then always true.
- Kills count in public when the victim is known dead (`S.toll.known`), or when filmed and no notes are still owed. Never ahead of the toll.
- The secretly dead stay in the book. Anybody not filmed since the last note, living or dead, drifts out because they may be the one. That gives nothing away and keeps the prices sensible near the end.
- Steady movement: small bets landing on people (home district, a sponsor, the city), about 6% either way, fading.
- Before the match: training form by station, faces outside the private session, each score only when it is read out (release all if skipped), the crowd's favour from the interview, rivals' own interviews, plans made backstage (`pact` event).
- In play: hits, kills, wounds, hunger, sleep, gifts, alliances, betrayal, deaths.
- A news line, "name, 14 to 9, why", for the board's heading strip and the wrist. A changed tile gets a coloured edge for a while.

**Using the odds**
- Rivals near a tower or the dam learn the current favourite (`mind.fav`).
- When somebody's price halves from the opening line, those who backed them early pay some back as sponsor support. That is how an outsider pays off.
- Sponsor prices already depend on `a.odds` (`cost` in `show-sponsors.js`).

**Boards in the rooms.** One mesh per room with the shared texture, so one more draw call, only there. Keep the places in one table so that improve-interview's changes merge easily. Offsets are from the room's centre; worked out from the numbers, never looked at:
- floor: 3.4 x 1.81 m on the walnut wall, x -8.93, y 2.2, z -1. At supper you face it. On the scores screen, show the odds change beside each score, and the board when the list is done.
- holding: the board in two halves, 1.75 m square each, either side of the door (z ±2.03, y 2.1), with the heading strip above at y 3.12. The small camera at x 6.3 may need raising.
- wings: 3.6 x 1.9 m on both side walls above the clothes rails (y 2.95), and one on the back of the score screen.
- stage: about 9.6 x 5.1 m at the back of the house (z -18.6, y 6), facing you.
- launch: 1.6 x 0.85 m above the clock (x -1.95, y 2.72).

**Wrist:** a second page with everybody's odds in three columns, the dead crossed out with their place, and the latest reasons. Touch the chip icon to turn it; it goes back to the body page after the wrist sleeps.

**The 40 s odds stage:** drop it, since the odds are everywhere. `toBoard` in `match.js` would settle the book and go straight to `pre.last`. The favourite is then announced in the launch room, at about 7 s so it does not talk over the coach. These still expect the `board` state: `tools/facility-test.mjs`, `show-flow.mjs`, `show-prematch.mjs`, `show-shots.mjs`.

## Pitfalls

- Limits: 72 frames a second, 160 draw calls and 400,000 triangles for both eyes, 4 ms of script a frame. Keep painting one tile at a time.
- Take the number of people from `COUNT`, and find people by id.
- `S.reveal()` sets `a.buzz` from favour. If favour becomes a term of its own, take that out or it counts twice.
- `improve-interview` is rebuilding the interview: hook on to events (`pre`, `favour`, `pact`), not its functions. At the time of writing its tip already contains improve-districts.
- Merge the newest `improve-districts` and `integrate` again before finishing, then run `node tools/build-files.mjs` last.
- Push only `improve-odds`, never `main` or `integrate`. Never touch the pounce app.

## Left to do

1. Everything under "Planned design".
2. A plain node test for the market: no leaks, reasons, any number of people, saving.
3. In the cloud: `facility-test`, `home-test`, `show-flow`, `show-prematch`, `show-toll`, `save-test`, a whole match, and frame cost in each room.
4. Pictures: the board in every room, on the dam and a tower, and both wrist pages.
5. Bring `docs/DESIGN.md` and `docs/CONTRACT.md` up to date.
