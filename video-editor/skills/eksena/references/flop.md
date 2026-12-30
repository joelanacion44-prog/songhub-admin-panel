# Mending a flop

A film that is on YouTube cannot be exchanged. What can be mended is its title, which the site tries by itself, and the story, as a new and stronger version. This guide is for "ayusin mo ang bagsak ko", "bakit konti ang views" and "gawan mo ng mas malakas na bersyon".

## The steps

1. **Call `my_flops`.** It gives the numbers of the user's own channel. If it is missing, the connector is an older copy: tell the user to turn Eksena off and on under Connectors.
2. **Say why in three short lines**, with the numbers: how many swiped away, at which second most leave, how much was watched. No blame, no guesses beyond the numbers. With fewer than about 100 views say that it is too early to be sure.
3. **Choose one.** The first in the list, unless the user names another. One new version a day; a channel full of repeats is shown to fewer people.
4. **Keep the idea, change the telling.** The same strange thing and the same hero, but another beginning, other places, another order and another ending. Copying the old lines will be refused.
5. **Write it on the beat map** below and call `make_and_upload_video` with `fix_of`. Leave `post_to` out unless the user asked for posting. The site checks the script against the seconds at which viewers left, and refuses it with reasons.
6. **Say what is different** in two lines, and that nobody can promise views.

## The beat map

The times come from `next_version_must`. With the usual cliff between second 5 and 12:

| Second | What happens |
|---|---|
| 0 to 3 | The strangest moment itself, at most 9 words. No name of a detective, no "imagine", no greeting |
| 3 to 6 | **First turn**: it gets worse, in another place or with another action. This is before the point where they left |
| 6 to 11 | **Second turn**: the thing comes closer to the hero. Something new to see, a strong sound |
| 11 to 18 | The hero tries something, and it fails |
| 18 to 25 | The answer, which is worse than the question |
| last line | At most 14 words. It opens a new question or leads back to the first picture |

Five or six scenes of 8 to 13 words, 18 to 34 seconds in all.

## What made videos of this kind flop

- **The answer to the first line came at second 5, and then somebody explained.** After the hook comes the next event, never background.
- **A narrator tells about the story instead of being in it.** Not "Detective Odd investigates a mystery", but "Hindi na sumunod ang anino niya."
- **48 seconds for a story of 25.** Every line that only repeats or explains goes.
- **The language of the script is not that of the viewers.** When most of them are in the Philippines, offer a Tagalog version and let the user choose.
- **The title says what kind of video it is** ("The mystery of…"). It should say what happens to somebody.

## Afterwards

The site looks at the new video every hour. After two days, call `my_flops` again and compare: did fewer swipe away, did they stay past the old cliff? Keep what worked for the next story.
