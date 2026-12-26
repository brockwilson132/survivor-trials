# Making a match feel like the Games

What gives the Hunger Games its grip is a structure: chosen in public, dressed up and sold, dropped in together, hunted by the prepared, counted as you die, and steered by people who are bored. This page lists which parts of that structure Survivor Trials has, which it lacks, and what to build, in order of how much each adds to playing.

Survivor Trials is its own game. We use the structure and build our own version of each part: our names, places, people, animals, objects, wording and look. Do not put names, characters, creatures, symbols, scenes or lines from the books or films in the game. Everyone is an adult, 18 or older.

## How such a contest runs, and what we have

| Stage | What it does to people | In the game now | Missing |
|---|---|---|---|
| Being chosen | Fear, guilt, home watching | Each person has a reason for coming | Nobody is chosen; no home behind anyone |
| Being prepared | You learn who is dangerous | Training, supper on your own floor, private session, scores, interview, launch room, a coach who survived it | |
| The start | Greed against sense in one minute | Twenty doors, gear farthest out is best | A group that arrives already agreed |
| First day | About half may die, most at the start | Deadly opening | The dead are only a line of speech |
| The long middle | Thirst, cold, hunger, sleep, distrust | All of it, plus wild food and snares | Hunters who work as a group and hold the supplies |
| Being watched | You play to the crowd to stay alive | Sponsors, favour, notes, an Organizer | Rules that change under you |
| Being steered | Hazards push people together | Fire, walls of fire, animals, bridges, a table of food | Small dangers that belong to the forest |
| The count | Everyone knows how many are left, not always who | Announcer names each death at once | Uncertainty until nightfall |
| The end | Winning costs something | Results page | A reckoning with who died and how |

## The days before, as they really run

| In the books and films | Here |
|---|---|
| Each team has its own floor with its mentor; dinner is there on the first night ([study guide, ch. 5 to 6](https://www.gradesaver.com/the-hunger-games/study-guide/summary-chapters-5-6)) | `floor`: supper with the three from your town and your coach |
| Three days of training from ten, an expert at each station, then private sessions on the third afternoon in front of bored judges on a balcony ([ch. 7 to 9](https://www.gradesaver.com/the-hunger-games/study-guide/summary-chapter-7-9)) | Three sessions, `holding`, the trial |
| Scores from 1 to 12 on television that evening, watched with the team ([ch. 8](https://www.litcharts.com/lit/the-hunger-games/chapter-8)) | `scores`, on the wall of your own floor |
| Interviews of about three minutes on a stage, in front of a crowd ([ch. 9](https://www.litcharts.com/lit/the-hunger-games/chapter-9)) | `wings`, then `stage` |
| On the last morning a bare room under the arena, one person with you, a glass tube, sixty seconds ([ch. 10](https://www.litcharts.com/lit/the-hunger-games/chapter-10)) | `launch`, then the slow doors |

**The lunch room.** The first book does mention one beside the gym, where the contestants eat between sessions ([ch. 7](https://www.litcharts.com/lit/the-hunger-games/chapter-7)). We leave it out: meals are on your own floor.

**The look.** A dark, monumental training floor and cold, acid colours in the city ([film production notes](https://hungergamesfilm.blogspot.com/2012/03/lionsage-publicity-page-visual-design.html), [the production designer](https://www.pushing-pixels.org/2016/04/25/production-design-of-the-hunger-games-interview-with-philip-messina.html)); targets that are figures made of light in the second film ([effects article](https://www.fxguide.com/?p=47761)). The rooms are rich and faultless on purpose, so the arena feels worse. Furniture, colours and layout are our own.

## Build list

### 1. The toll and the roll
The dam sounds one low note for each death, heard everywhere. **It does not say who.** During the opening the notes are held back and then sounded together, so you stand in the trees and count. At nightfall (in a short match at dusk and again before dawn) the roll is read: the name and place of everyone lost since the last one, with their pictures on the screens. If you saw it happen, or did it, you know already. File: `show-toll.js`.

### 2. The pack
Three to five strong contestants agree before the doors open. They take the spillway, keep the best gear, and go out hunting together, loudest at night. They choose targets the public can see: a high score, high odds, or the one who insulted them. They fall apart when few are left, and the first to move is the one with least honesty. You can be asked to join, and joining has a price. File: `rivals-pack.js`.

### 3. The rulings
Now and then the Organizers change the terms for everybody. One or two in a match, never two at once:
- **A price**: whoever ends a named contestant earns a drum. It may be you.
- **Quiet water**: for a few minutes anyone who strikes first loses every sponsor.
- **Open lines**: drums cost half, and each one is announced with its place.
File: `show-rulings.js`.

### 4. The draw and the five towns
Five towns live below the dam, and each owes four names a year. The town gives the trade: **Hask** (quarry and garrison: Fight), **Orrin Fell** (hides and high pasture: Hunt), **Sallowmere** (boats and nets: Water), **Tarn Rigg** (timber and cable: Height), **Lowgate** (docks and wards: City). A name is drawn from the tags in the lock bucket, signed for against a debt, or sent by a vote of the town. People from one town know each other a little, which makes trust easier and betrayal worse. File: `show-draw.js`.

### 5. The one who came back
Your town's last survivor coaches you. Before the match they tell you one useful and true thing about a rival, and one thing about yourself. Afterwards they decide which sponsor gift reaches you, and the note is in their voice. File: `show-coach.js`.

### 6. Dangers that belong to the forest
Real things only. Ground wasps in banks and rotten wood: heavy steps or noise wake them, walking softly past is always possible, smoke and water stop them. They sting whoever is closest, so they can be left behind you. File: `creatures-wasps.js`. Nightberries beside bilberries (built). Water that makes you ill (built). Cold after rain (built).

### 7. Coming out
Before the results, somebody from a dead contestant's town asks the winner what to tell them at home. Who they ask about comes from what really happened (`rivals.kin.deeds`). File: `show-after.js`.

## Notes for other threads
- **Conversation**: people should talk about their town, who was drawn beside them, who they think the pack is, and who they heard die. They should not know who died until the roll or a witness tells them.
- **Ages**: young adults, 18 and up.
- **Graphics**: the pictures at the roll are the board's own portraits.
- **Organizers**: rulings use your Organizer's voice.
