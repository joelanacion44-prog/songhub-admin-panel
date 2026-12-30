# Characters, places and sound

A viewer stays for a person in a place where something is about to happen. This guide is for `characters` and the scenes of `make_and_upload_video`. It works best with `style: komiks`; `cine` and `craft` show the same people in every detail; the 3D styles show skin, hair, hat, glasses and the colour of the clothes; `stick` shows hair, what they wear and one strong colour each, so give every person another `colour`.

## Characters

Put everybody who appears more than once into `characters`, and use the **name** in `person`. Then the same face comes back in every scene.

1. **Know them by their outline.** Give each one another hair and another colour, so that they are told apart in a small picture: Mika with a yellow striped shirt and a bow, Lola Ising in a purple duster with glasses.
2. **One sign that stays.** A bow, a cap, an eyepatch. The sign can matter in the story: the bow that lies on the floor in the last scene says more than a sentence.
3. **Colour is character.** Red and orange act, yellow is innocent, blue and grey are calm or sad, purple and black hide something. The main person has a colour that no place has: no green in the forest.
4. **At most three people** in a short video. `with` names the second one in a scene, and `with_doing` says what they do at the same time; the camera then goes from one face to the other. Use it in at least one scene of every story with two people, because a story is what happens between them:
   - chase: `doing: run`, `with_doing: run` (the second one runs behind)
   - confrontation: `doing: surprised`, `with_doing: cry` or `laugh`
   - hiding: `doing: knock`, `with_doing: hide`
   - talk: `doing: together`
   Write who speaks after the quote: "Bakit mo ako iniwan?" iyak niya. moves the mouth of the second one; Sabi ko, "…" moves the mouth of the first. Without quotes, only lines with ako, ko or akin move a mouth; the rest is the narrator.
5. **The feeling changes.** `feeling` from scene to scene is a curve, for example plain, doubt, shock, sad. The same feeling four times is a poster, not a story.

```json
"characters": [
  { "name": "Mika", "who": "girl", "skin": "tan", "hair": "bob", "clothes": "striped", "colour": "yellow", "wear": ["bow"] },
  { "name": "Lola Ising", "who": "grandmother", "clothes": "duster", "colour": "purple", "wear": ["glasses"] }
]
```

Characters are invented. Do not draw a real or famous person.

## What people do

A scene in which somebody only stands and talks is the weakest one. Let the line happen: `doing` is an action, `feeling` is the face with it.

| Kind | `doing` |
|---|---|
| Going somewhere | `walk`, `run`, `carry` (with a box), `jump` |
| Sitting | `sit_down` and `stand_up` move at the start of the scene, `sit` stays |
| At home | `eat`, `drink`, `cook`, `sweep`, `wash`, `sleep` |
| Work and school | `write`, `read`, `type`, `dig`, `work` |
| Phone | `phone` (looks at it), `call` (talks into it) |
| Strong moments | `hide`, `knock`, `fall`, `cry`, `pray`, `laugh`, `dance`, `wave` |
| Without an action | `talk`, `point`, `think`, `hold`, `together`, `surprised`, `sad`, `cheer` |

- The action brings its own things: chair, table with food, stove, bed, broom, tub, hoe, book, phone, door. Do not put those in `show` again.
- Put it where it belongs: `cook` in the kitchen, `sleep` in the bedroom, `dig` on the farm, `knock` in a hallway.
- `feeling` changes the meaning: `sit` with `sad`, `walk` with `shock`, `eat` with `doubt`.
- Two scenes in a row have different actions. A chain tells a story without words: `sleep`, `sit_down`, `walk`, `knock`, `run`.
- They work in `komiks`, `block`, `roblox`, `bloke` and `piksel`. The other styles show the nearest simple movement.

## Places

Two or three places are enough for 30 seconds, and the last one answers the first.

| Feeling | Places |
|---|---|
| Fear | hallway, graveyard, haunted, cave, bedroom at night, train at night |
| Home and tears | home, kitchen, bedroom, village, hospital, church |
| Daily life | store, market, eatery, terminal, street, school |
| Wonder | river, forest, mountain, beach, sea, space |
| Games, dares and chases, best in `roblox` | obby (jumping course over lava), lobby (square with gates to the games), basketball, street |
| Power and secrets | mansion, rooftop, lab, police, office |

**Real places of the Philippines** are drawn as they are known, with things that move: `mayon` (smoke, bell tower of Cagsawa), `banaue` (rice terraces), `chocolate` (Bohol), `vigan` (Calle Crisologo, a horse cart), `luneta` (Rizal monument, flag), `intramuros` (Fort Santiago), `boracay` (boats with blue sails), `palawan` (lagoon of El Nido), `edsa` (MRT, buses), `paoay` (the church). Prefer one of them over `mountain`, `beach` or `city` when the story is Filipino: viewers stop at a place they know. Name it in the line as well. Never tell of a crime or a disaster at a real place as if it had happened; for horror say that it is a made-up story, or use a general place.

Then make the place alive with two things, never all at once:

- **`air`**, what floats in it. fog for a graveyard, dust for an old room, fireflies for a village at night, flicker for a hallway, rays for hope, embers for anger, petals for love, bokeh for a city.
- **`front`**, something dark and near that the viewer looks past. It makes depth, and it makes the viewer a witness: `door` and `window` feel like spying, `bars` like prison, `grass` and `leaves` like hiding. Use it in one or two scenes, not in all of them.

## Sound

Sound is half of the fear and half of the joke. There are three layers:

1. **`ambience`**: what is heard all the time. Leave it out when the place says it. Choose it when it carries the mood: `drone` under fear, `clock` for waiting, `rainFar` for a sad room, `none` just before a shock. Silence is the strongest one.
2. **`sounds`**: what happens in the line, on the word where it happens. `on` is copied from `say`, letter by letter. The sound is heard at the end of that word.
3. **Music** (`music`) stays under both.

Rules that keep it right:

- **Only what is there.** A knock needs somebody who knocks. No laughter in a sad story, no boing in horror.
- **One or two for a scene.** Three only for a chain of events (Yabag, Kandado, Pinto sumara).
- **Loud once.** One `strong` sound in the whole video, on the turn of the story. The rest is `normal` or `soft`.
- **Build, stop, hit.** Riser in the scene before, `ambience: none` in the next, then Stinger or Boom on the word that changes everything.

| It happens | Sound |
|---|---|
| Somebody at the door | Katok, Doorbell, Langitngit (creaks open), Pinto sumara, Kandado |
| Somebody comes | Yabag, Hingal, Bulong |
| Radio, phone, lamp | Radyo static, Ring ng phone, Notification, Switch |
| Fear | Tibok ng puso, Kilabot, Stinger, Riser, Sub drop, Sigaw |
| Weather and water | Kulog, Tubig |
| Something breaks or falls | Basag na salamin, Kalabog, Pagsabog, Suntok |
| Church, funeral, time | Kampana, Orasan |
| Kitchen, paper, money | Prito, Kubyertos, Papel, Barya |
| Street | Busina, Tricycle, Sirena, Kiskisan ng gulong |
| Animals | Kahol ng aso, Ngiyaw ng pusa, Tilaok, Putak ng manok, Kuliglig |
| A joke | Boing, Womp womp, Ba dum tss, Scratch ng plaka, Kawali |
| Joy | Yehey, Palakpakan, Tadaan, Magic |

## A scene that uses all of it

```json
{ "say": "Sa labas, may kumatok nang tatlong beses.", "person": "Mika", "doing": "surprised", "place": "hallway", "time": "night", "show": ["🚪"], "front": "door", "air": "flicker", "ambience": "drone", "sounds": [{ "sound": "Katok", "on": "kumatok", "loud": "strong" }] }
```
