# Design of a video

You are the art director. A good design says one thing: light, colour, captions, sound and thumbnail all point at the same feeling. Mixing moods is what makes a video look cheap.

The choices go into `design` of `make_and_upload_video`. The tool says what every value means. What you leave out is chosen by the site.

## How to decide

1. **Name the feeling in one word**, from what the story does to the viewer: fear, curiosity, tears, laughter, trust, wonder.
2. **Take the recipe that is closest** (below) and copy its values.
3. **Change two or three values** for this story, so that not every video looks the same: the weather, the angle, the opening words, the thumbnail.
4. **Check the five rules** before you call the tool.

When the user names a look ("gusto ko madilim", "parang sine", "makulay"), that wins over the recipe.

## Five rules

- **Contrast.** The caption colour has to stand out from the scenes. On dark or blue scenes: Dilaw, Mangga, Yelo, never Pula. On bright scenes: a design with its own background or edge (`pill`, `box`, `news`, `comic`).
- **One loud thing at a time.** Large captions, many sounds, jolts and a moving camera together are tiring. Choose at most two of them.
- **Readable on a phone.** `large` or `huge` only with 1 or 2 words at a time. Opening words: 2 to 4 short words.
- **Light once.** `light` and `colour` both change the picture. Together they burn out a bright scene, so give both only when the scene is dark. `bloom` makes the export very slow on a phone or an old computer: leave it out unless the user asks for it.
- **Three different sentences.** Title, opening words and thumbnail words each say something else about the same moment. Repeating one of them wastes it.

## The style engine

`engine` lights the world itself: sky, sun, haze, shadows and the light on the edge of a person. Nothing is laid over the picture, so scenes stay clean and sharp. It works for `komiks`, `bloke`, `piksel`, `block` (a smooth 3D film with a lens) and `roblox` (a toy world in the manner of the game: plastic people with block bodies and round heads on studded ground; good for funny, school, dare and chase stories. Bright daylight and places such as obby, lobby, school, store, street, village suit it).

- **Leave it out** in most videos. It then follows the story, the hour and the weather scene by scene, so the light changes with the plot.
- **Name one** (`araw`, `umaga`, `sine`, `ginto`, `dapithapon`, `gabi`, `dilim`, `multo`, `pula`, `neon`, `ulan`) only when the whole video plays in one light.
- **Keep the picture clean.** No old film, paper, grain, scan lines, dirt or faded colours: do not use `kodak`, `vignette` or `mono` unless the user asks for them. A look that comes from a filter is what cheap videos have in common.

## How it is cut

In `komiks`, `block`, `roblox` and `bloke` the people stand inside a real 3D place, and the site films them like a short film: about every one and a half seconds a clean cut to another view (the whole place, from behind, from the side, from below, the thing, the face). You do not choose these shots, but you decide whether there is something to film:

- **One thing that matters in each scene**, in `show`. It stands there as large as it is and gets a shot of its own: 🪞 a mirror as tall as a person that shows them (and stays empty when the line says "walang repleksiyon"), 🪟 window, 🚪 door, 🕯️ candle with its light, 📻 radio, 🖼️ portrait, 🛏️ bed, 🪑 chair, 🛋️ sofa, 🕰️ tall clock, ⏰ alarm clock, 📦 box, 🎁 gift, ⚰️ coffin, 🪦 grave, 💡 bulb, 📖 book, 🔑 key, ☎️ telephone, 🧸 bear, 🗄️ cabinet, 📱 phone, 📺 TV, 🧊 fridge, vehicles and houses. Prefer these to other emoji, which are only flat pictures.
- **Lines of 6 to 14 words.** They give two to four shots. A long line keeps one place on the screen too long.
- **Leave out `angle`, `colour`, `camera` and `frame`.** A tilted camera, a filter or a second movement over it looks cheap; the site ignores the last three in these styles.
- **Captions:** white `komiks`, two words, large. It is the default there.
- **`jolts`: 0** unless the story really has a scare in the middle.

## Recipes

`style` and `music` stand beside `design` in the call, not inside it.

### 1. Katatakutan (fear)

```json
{ "style": "komiks", "music": "suspense", "design": { "light": "dilim", "time": "night", "first_second": "eyes", "captions": "komiks", "caption_colour": "Puti", "caption_words": "2", "caption_size": "large", "sounds": "suspense", "sound_amount": "some", "jolts": 0, "thumbnail": "shadow" } }
```

### 2. Misteryo (curiosity)

```json
{ "style": "komiks", "music": "suspense", "design": { "light": "dilim", "time": "night", "first_second": "eyes", "captions": "komiks", "caption_colour": "Puti", "caption_words": "2", "caption_size": "large", "sounds": "suspense", "sound_amount": "few", "thumbnail": "split" } }
```

### 3. Drama ng pamilya (tears)

```json
{ "style": "komiks", "music": "malungkot", "design": { "light": "sine", "time": "sunset", "energy": "soft", "first_second": "words", "captions": "komiks", "caption_colour": "Puti", "caption_words": "2", "caption_size": "large", "sounds": "kuwento", "sound_amount": "few", "thumbnail": "close" } }
```

### 4. Katatawanan (laughter)

```json
{ "style": "komiks", "music": "nakakatawa", "design": { "energy": "thrill", "first_second": "rush", "captions": "komiks", "caption_colour": "Puti", "caption_words": "2", "caption_size": "large", "sounds": "nakakatawa", "sound_amount": "some", "jolts": 0, "thumbnail": "close" } }
```

### 5. Tips at paliwanag (trust)

```json
{ "style": "craft", "music": "chill", "design": { "energy": "soft", "time": "day", "first_second": "words", "captions": "pill", "caption_colour": "Turkesa", "caption_words": "4", "sounds": "kuwento", "sound_amount": "few", "jolts": 0, "thumbnail": "split" } }
```

### 6. Alam mo ba, balita (attention)

```json
{ "style": "block", "music": "epic", "design": { "light": "sine", "angle": "drone", "first_second": "words", "captions": "news", "caption_colour": "Kahel", "caption_words": "4", "sounds": "kuwento", "sound_amount": "some", "jolts": 0, "thumbnail": "split" } }
```

### 7. Alamat at kasaysayan (wonder)

```json
{ "style": "bloke", "music": "epic", "design": { "light": "sine", "first_second": "silip", "captions": "retro", "caption_colour": "Ginto", "caption_words": "3", "sounds": "kuwento", "sound_amount": "some", "jolts": 0, "thumbnail": "scene" } }
```

### 8. Hinaharap at teknolohiya (excitement)

```json
{ "style": "piksel", "music": "hiphop", "design": { "light": "neon", "time": "night", "first_second": "crack", "captions": "neon", "caption_colour": "Kuryente", "caption_words": "2", "caption_size": "large", "sounds": "laro", "sound_amount": "some", "jolts": 0, "thumbnail": "scene" } }
```

## Quality: what separates good from cheap

Go through this list before you call the tool. Each point is a mistake that was really made.

1. **Every word is yours.** Always give `opening_words`, `thumbnail_words` and `thumbnail_label`. What you leave out is written by a small AI that invents words and shows things that are not in the story.
2. **Every thing is in the story.** `show` and `thumbnail_things` hold only what a line names. A knife on the thumbnail of a story without a knife is a broken promise.
3. **Every scene is another picture.** Two scenes with the same place, action and thing look like a mistake. Change at least two of the three.
4. **The person stays the same** in every scene, also in `people` and `picture`.
5. **Sharp.** Leave `detail` out: the scenes are drawn in Full HD, and a slow device goes back by itself.
6. **Room for the words.** Opening words are at the top and captions at the bottom, so the important thing belongs in the middle.
7. **The last scene is the end.** It says how it turned out and for whom, in a finished sentence. No question, no dots, no "abangan": the site refuses those. The video then stays for two seconds without sound effects. No word such as WAKAS or THE END is put on it, and none belongs in the script.

Read your scenes once more as a list of pictures without the words. If somebody could still tell what happens, the design is good.

## Pictures that look real

`pictures` decides what the video is made of:

| Value | Looks like | Needs |
|---|---|---|
| `drawn` (default) | A drawn or 3D film | Nothing |
| `ai_photo` | A film with real people | The free Cloudflare key of the user |
| `real_people` | Real films of people and places | The free Pexels key of the user |

Use the last two when the user asks for real people, "parang sine" or "makatotohanan". Tell them that the page asks for the free key once. They do not work with `where: cloud`.

**ai_photo.** Set `film_look`, list the characters in `people`, and give every scene `picture`, `other_angle` and its `people`. Write `picture` in English as one film still, in this order: shot, person with age and clothes, what they do, place, light.

> Medium close-up of Lola Ising, 72, grey bun, faded blue duster, holding an old wooden radio to her ear, dark bedroom of a Filipino house, only the green radio dial lights her face, shallow depth of field.

Keep the clothes and age of a person the same words every time. Do not ask for letters or signs in a picture, because they come out wrong. Characters are invented: never a real, famous or named private person, and no nudity or gore.

**real_people.** Give every scene `film`: 2 to 4 plain English words for something that can be filmed, such as "old woman kitchen night". Feelings and ghosts cannot be found, so show the person who feels it.

```json
{ "pictures": "ai_photo", "film_look": "pinoy", "music": "malungkot", "design": { "light": "sine", "energy": "soft", "first_second": "silip", "captions": "sine", "caption_colour": "Dilaw", "caption_words": "4", "sounds": "kuwento", "sound_amount": "few", "jolts": 0, "thumbnail": "scene" } }
```

## The scenes themselves

The drawing shows only what you give it, so a scene without a person, an action or a thing is empty. For every scene set:

- `person`: a name from `characters` (see `world.md`), the same one in the whole story, unless it changes to somebody else.
- `doing`: what the person really does in this line, see `world.md`; `feeling`: the face with it. `surprised` or `sad` in fear and tears; `think` looks content. `cheer` belongs only to a happy moment, also in the last scene.
- `show`: the emoji of the thing that the line is about (📻 for a radio, 🐔 for a chicken). Another thing in every scene. Emoji are drawn as they look: 👻 and 💀 smile, so in horror show the thing that frightens instead (🚪 🕯️ 🪞 📻).
- `place`, and `time` or `weather` when they carry the mood. Change the place at least once in 30 seconds.

## The same face in every video

A channel is recognised by what stays the same. When the user makes a series or a second video, keep `style`, `captions`, `caption_colour` and the thumbnail layout, and change only light, weather, angle and words. Say in one line what you kept.

## The user's own recording

`edit_my_video` takes a smaller `design`: opening words, captions, frame, colour, camera, sounds, loop and thumbnail. Choose its `style` by the feeling (`horror`, `cine`, `docu`, `kinetic`, `podcast`, `teach`, `sell`, `vhs` and so on), then lay over it only what serves the video:

- A person who talks: captions `box` or `pill`, 3 or 4 words, colour `hollywood`, no camera movement or only `lapit`.
- Products and food: captions `sticker`, 2 words, colour `golden`, camera `dolly`.
- Travel and places: captions `clean`, colour `hollywood`, camera `sinematik`.

You have not seen the recording. Ask in one line what happens in it when the user did not say, because opening words and thumbnail words depend on it.

## What the user sees

Before or together with the link, show the design in four short lines, in the user's language, without the names of the values:

- **Dating:** madilim at malamig, parang may nanonood
- **Unang segundo:** mga mata sa dilim, tapos "HUWAG KANG LILINGON"
- **Captions:** pang-sine, dilaw ang binibigkas
- **Thumbnail:** mukha ni Lolo na may anino sa likod

Do not wait for an answer when the user already asked you to make the video. You have not seen the result, so describe the plan and do not praise it.
