# Courage and character

How the game judges what kind of person you are, and what it does about it. Code: `js/show-character.js` (watching and consequences) and `js/show-character-read.js` (the arithmetic and every word). Test: `node tools/show-character.mjs`. Add `?debug=character` to the address to log each verdict while developing.

**The rule: no numbers on show.** No bar, score, list of traits or "courage +1", during the match or after it. You find out through gifts, notes, commentary and how people treat you. Games that show a morality meter teach players to work the meter ([PC Gamer](https://pcgamer.com/why-math-is-strangling-video-game-morality)).

## What the research says, and what we took from it

| Finding | What the game does with it |
|---|---|
| Courage is a deliberate act, against real risk, for something worth it. Fear is common but not required. ([review of Rate and others](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1376195/full)) | Three questions: how great was the danger, could you have left, who gained? |
| Courage lies between fear and overconfidence. ([Aristotle](https://pressbooks.library.torontomu.ca/nicomacheanethics/chapter/6-of-courage-and-the-opposite-vices/)) | The same charge is brave with someone to save and reckless with nobody to save. |
| People watching judge courage mostly by whether they value the goal, and less by the risk. ([APA](https://www.apa.org/monitor/2025/09/courage)) | Every sponsor values the same deed differently. What a deed was and how it looked are kept apart. |
| We like people first, then forgive them. ([disposition theory](https://en.wikipedia.org/wiki/Affective_disposition_theory)) | A crowd that likes you gives you the benefit of the doubt. One that does not looks for the worst. |
| Misfortune earns support, unearned luck loses it. ([study of 397 people](https://www.jou.ufl.edu/insights/the-science-behind-storytelling-why-we-root-for-underdogs-and-resent-lucky-breaks/)) Support for an underdog fades once they are ahead. ([BPS](https://bps.org.uk/psychologist/underdog-effect)) | Coming back from nearly dead counts as grit. Being hurt or outnumbered makes the same act weigh more. |
| A quick moral choice looks more certain, for good or ill. ([Critcher and others](https://www.yoelinbar.net/papers/quick_decisions.pdf)) | Sparing someone at once counts for more than sparing them after a long think, and is less often misread. |
| Helping without weighing it up signals trustworthiness. ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11332106/)) | Giving away what you needed yourself is worth several times giving away a spare. |
| Hypocrites are disliked for the false signal. ([Jordan and others](https://www.psychologicalscience.org/news/releases/we-dislike-hypocrites-because-they-deceive-us.html)) | Boasting in the interview makes leaving a friend worse. A modest interview makes an unseen good deed worth more. |
| Reputation works best as remembered events passed between characters who each have their own tastes. ([paper](https://ojs.aaai.org/index.php/AIIDE/article/download/12950/12798), [Talk of the Town](https://aitopics.org/doc/conferences:EA0682D9)) | The game keeps deeds, not only totals, and records who saw each one. Those who saw it know the truth. The rest hear how it looked. |

The numbers in the code are our own tuning. The research gives directions, not values.

## How each quality is recognised

While enemies are near, the game follows the danger as one episode: its worst moment, how much of the time you had a way out, who started it, the odds, your wounds, whether somebody else was in trouble, how long you waited, and where you ended up. It gives a verdict when the danger is over. Most fights get none.

| Quality | What you did |
|---|---|
| Brave | Went towards danger you could have left, for somebody else. More if you were hurt, outnumbered, helping a stranger, or waited a moment and went anyway. Also standing your ground against long odds. |
| Reckless | Started a fight against long odds with nobody to save. |
| Cowardly | Left a friend in trouble. Less so if you were nearly dead or had no real choice. Running from someone stronger is only sense, and costs nothing. |
| Grit | Fought on when cornered, or came back after a long time near death. |
| Merciful | Let go of somebody who had given up, treated a stranger, left a sleeper alone, or ended somebody's suffering. |
| Cruel | Killed somebody who had given up, was asleep, was helpless or was unarmed. Not if they had just attacked you. |
| Loyal / false | Stayed by a friend or kept a meeting / struck a friend or sold one to the Organizers. Striking a friend who turned on you first is not betrayal. |
| Generous / greedy | Gave away what you needed yourself, or took a blow for someone / kept back what you had promised to share, or emptied a friend's pockets. |
| Cunning | Traps, drownings, passing unseen. |
| Defiant | Refused to move when told to, more so the second time. Refused an offer you badly needed. |
| Grieving | Stayed with the dying, closed their eyes. More with danger near. |
| Humble | Did something good with nobody there, after a modest interview. |

## What each sponsor wants

- **Tarnfell** (outdoor gear): grit, humility, courage. Dislikes betrayal and cowardice.
- **Punterra** (betting): recklessness, cunning, courage, and cruelty too. Dislikes hesitation and cowardice.
- **Halvexa** (medicine): mercy, generosity, grief. Cruelty loses them almost entirely.
- **Glasshour** (streaming): defiance, generosity, courage, grief. Even a betrayal is a good story.

Repeating a deed counts for less each time. A sponsor pays more easily when the others like you too. A sponsor who dislikes you may still send a little, with a note that says so. If you have shared your things and a friend is close, a sponsor who values that sends enough for two.

## Being misread

Darkness, rain and fog, a crowd that dislikes you and a long hesitation all make mistakes likelier. Courage may look like recklessness, mercy like weakness, grief like an act, and cruelty like necessity. The commentary says how it looked. One sponsor in each match watches the whole tape and is never fooled. When someone who was there is still alive, the evening pictures may put a mistake right.

## Who saw it: the lenses

Code: `js/show-cameras.js`. Test: `node tools/show-cameras.mjs`. Forty small glass eyes sit on tree trunks at about 1.75 m, near places people go. Each turns slowly, with a faint motor sound, to whatever looks interesting, and fighting draws them. They are late, and a quarter of the time they look at nothing, so they are no use for finding people. In the test, a player visiting loot, herbs and crates was in somebody's picture at 28% of the stops.

| Who saw the deed | What reaches the sponsors and the crowd |
|---|---|
| A lens had it | 70 to 100%, depending on the picture. Fewer mistakes, too. |
| No lens, but somebody was there | Half, and easily misread. If they live until the evening pictures, they tell it and the whole truth counts. |
| Nobody | A quarter, as rumour. No note or commentary mentions it. |
| No lens, because you covered or broke the ones nearby | Nothing, until somebody who was there talks. |

You can hold an empty hand over a lens to cover it with mud (on a desktop, look at it from close by and hold G), hit it with a weapon, or shoot it. Mud lasts until heavy rain or dawn. A broken lens is replaced later, when you are far away. Breaking one is a small act of defiance. Three blinded within five minutes bring an answer: the announcer says the pictures are gone, and animals are driven towards you. Looking straight into a lens that is looking at you gets a murmur from the crowd.

A humble deed now needs a lens and no witness: you thought nobody was watching.

## What you notice

- Whether a tin comes, how early, how good, from whom, and what the note says you did.
- A line over the towers, not often and never in the middle of a fight.
- People who saw you, or heard, say so when you next meet in peace. They trust, respect or fear you accordingly.
- When nobody comes, the reason: "They saw you leave Dorota".

## Measured

The test plays the same match in different ways, with every deed filmed, and then lets each player bleed equally. Four different matches gave the same pattern.

| Way of playing | Crowd | First help comes with | From |
|---|---|---|---|
| Ordinary | no change | about 3.0 to 3.3 litres of blood left | Punterra |
| Brave | up 11 to 15 | about 4.1 | Usually Halvexa. Punterra when misread as reckless |
| Kind | up 11 | about 4.2 | Halvexa |
| Cruel | down 19 to 23 | about 3.5 to 3.7 | Punterra |
| Cowardly | down 12 | never | Nobody |
| Reckless | up 2 | about 3.7 to 3.8 | Punterra |

Cruelty still gets help sooner than ordinary play, because the bookmaker likes a show. Only the bookmaker will pay. It costs under 0.01 ms per frame on average on the test computer. It has not been tried on a headset.

## For other code

Each entry in `show.character.deeds` holds `kind` (what it was), `pub` (how it looked) and `saw` (ids of the people who watched). `reach` is how much of it got out. It uses its own luck and never `G.rng()`.

## Next steps

1. **Screens that twist what you did** (idea 6). The evening pictures already choose a deed and can correct a mistake, so they could also tell a lie.
2. **What you say.** Speaking to a lens belongs here: the event `lens {state: 'met'}` says when you are looking into one. Promises are followed today only through meetings, sharing and the interview. Free conversation could report a promise, a lie, a confession or an apology through `deed()`.
3. **The coach** could tell you in plain words what people are saying about you.
