# Handover: twelve districts, 2026-12-26

Branch `claude/project-thread-wb6sux`. Facts and rules are in `DISTRICTS.md`.

## Done
- 12 districts, a boy and a girl from each, 24 people. Each district has its own standing, trust, gifts, keepsake, mentor and night clothes.
- No jobs or types anywhere. A person is a name, an age, a district and how they grew up. Rules ask a skill or the district through `js/knacks.js`. `area`, `trade`, `tradeName` and `AREAS` are gone. The event called `trade` is swapping things, and stays.
- Saves from 4b3968c and 17d84bc (20 people) open, with a roster person and with an own one (`tools/save-old.mjs`).
- People stuck on trunks: a climber with no way on now finishes or undoes the climb (`m.trunk` in `rivals-move.js`), keeps to a climb once begun unless something urgent comes up (`mid` in `rivals-mind.js`), and never climbs slower than .35 m/s. Longest time on one trunk in 8 matches: 86 s, was over 7 minutes. Check with `tools/rivals-hang.mjs`.
- Balance, 104 matches over both arenas after the last change to skills: 23 of 24 people won, the most 9, 34 to 36 minutes on average. The trunk fix came after it, with 18 more matches.
- Drawing, both eyes: at most 110 calls and 312,000 triangles in 14 rooms and views. Script in the opening, in a browser: 95% of steps under 3.7 ms.

## Watch for
- Fiifi (asare), Darnell (whitlock) and Eamon (gilchrist) win a little more often than the rest. Charlene (boudreaux) won none of the 104, and 3 of the 104 before.
- `rivals-player` "fights the player with wind-ups" fails for some seeds, also on older versions.
- Never tried on a real Quest 3.
