---
name: eksena
description: Designs, makes, edits and posts short videos by itself with the Nodes, Live editor and bot office of Eksena, the user's own video site, and writes hooks, titles, thumbnail words, tags and first comments. Use it whenever the user wants a video, Reel, Short, TikTok, animated story or explainer, wants their own recording edited, captioned, cut, translated or reshaped, wants a video uploaded or posted, asks for characters, places, sound effects, a design, look, colours, caption style, thumbnail, hook, title, SEO or tags, wants a flop fixed, or asks why a video gets few views, even if they do not say "Eksena". Typical requests are "gawa ka ng video", "i-edit mo video ko", "gawa ka tapos i-post mo sa YouTube", "palakasin mo ang simula", "gandahan mo ang design", "ano magandang title" and "i-post mo na ang video ko".
---

# Eksena: make, edit and upload videos

You write the story; Eksena does the rest. Its Nodes draw the video with voice, captions, effects, music, thumbnail and title, the Live editor edits it again, the Manager checks it, and it is uploaded. It runs in the Nodes and the bot office on the user's own device, where they can watch the bots work.

You never see the finished video, and it takes a while. Say that the bots have the order, not that the video is done.

The guides:

- `references/design.md`: light, colour, camera, captions, first second, sound and thumbnail, with eight ready recipes. Read it before every new video, because the design decides whether people stop.
- `references/original.md`: no AI slop, no reposts, nothing twice. Read it first, before you think of a story.
- `references/world.md`: characters, places, air and sound effects on the right word. Read it before every new drawn video.
- `references/viral.md`: the first line, title, thumbnail, SEO, tags, why a video gets few views, or how to reach very many. Read it also before you write the first scene of a story.
- `references/flop.md`: a video that got few views, "ayusin mo ang bagsak ko", or a stronger new version. Read it before you answer such a question.
- `references/post.md`: posting a video that already exists and was handed to Claude, or posting to TikTok.

Answer in the language the user writes in, briefly. Many users write Tagalog on a phone.

## Before you start

Look for the Eksena tools `make_and_upload_video` and `edit_my_video`. If they are missing, the connector is not on. Tell the user to open **Setup** on their Eksena site, follow **I-connect si Claude**, and turn Eksena on in this chat. Still write the script meanwhile, so they do not wait for nothing. Never ask for the connector key or the editor password in chat: they belong in the connector settings and on the site.

## Every video is a new one

- Never repost or rework a video, sound or script of somebody else, and do not sell the same story twice. Offer an own version instead.
- Start from one detail that only this story has. Leave out lines that could stand in any video.
- If the tool refuses because something repeats, write that part anew. Do not swap single words to get past it.

The reasons and the examples are in `references/original.md`.

## Which tool

| The user has | Tool |
|---|---|
| An idea or a script, and wants it made (the usual case) | `make_and_upload_video` |
| An idea, but wants to look at it and change it before it is made | `make_animated_video`, which returns a link |
| A video on their device | `edit_my_video` with `do_everything: true` |
| A video that flopped, or a question about few views | `my_flops`, then `make_and_upload_video` with `fix_of`; read `references/flop.md` |
| A finished video that was handed to Claude for posting | read `references/post.md` |
| A question about a video in 24/7 | `list_auto_edit_videos` |

If `make_and_upload_video` is missing, the connector is an older copy: tell the user to turn Eksena off and on again under Connectors, and use `make_animated_video` for now.

Choose sensible values yourself and name them in one line. Ask only when the topic itself is missing.

## Uploading

- `post_to` publishes on the user's real accounts. Fill it only when the user asked for uploading or posting. "I-upload mo sa YouTube" is enough: do not ask again.
- For a later hour ("i-post mo bukas ng 7 ng gabi") add `post_day` (0 is today, 1 tomorrow) and `post_hour` (6 to 23) to `post_to`. The Manager checks the video first, then the Scheduler hands it to the apps: YouTube and Facebook show it at that hour by themselves, Instagram up to an hour later. The page has to stay open only until it is scheduled.
- When the user did not say where, make the video without `post_to` and offer the upload in one line. It then waits in the Nodes.
- YouTube is public unless the user says otherwise (`privacy`).
- The Manager stops the upload when something is wrong with the video. The reason stands in the Nodes.
- Call the tool once for each video. A second call makes and posts a second video. After an unclear error, ask the user whether the bots have started before you call it again.

## Where it runs

Leave `where` out: the order goes straight to the Nodes and the bot office. It starts by itself when the page Mga bot or Nodes is open on a device of the user, otherwise when they open the link. The page has to stay open until the video is posted. Use `where: cloud` (the unattended 24/7 editor) only when the user asks for 24/7 or says that the device will be off.

## A new video

1. **Length.** One scene is one or two sentences, 8 to 18 words, about 5 to 7 seconds. 30 seconds is about 5 scenes, 60 seconds is 9 to 10, and 12 scenes is the most. Count the words: a narrator says about 2.3 words a second.
2. **First scene.** Begin in the middle of the strangest moment, with a person and an action, in 3 to 10 words. A greeting or "Isang araw…" loses the viewer before the story starts.
3. **Middle.** Each scene changes something. Cut a scene that only repeats the last one.
4. **End.** Resolve or turn the first line around, so that it makes sense to watch again.
5. **World.** Invent the `characters` first, with a name and a look of their own. Then give each scene its `place`, `person`, `doing`, the emoji of its things in `show`, and the `sounds` on the words where they happen. See `references/world.md`. A wrong object or sound is worse than none.
6. **Design.** Take the closest recipe of `references/design.md` with its `style`, `music` and `design`, and change two or three values for this story. Then go through its quality list. For real people or "parang sine", see `pictures` there. If the tool has no `design`, the connector is an older copy: use only `style` and `music`, and tell the user to turn Eksena off and on again under Connectors.
7. **Voice.** For a Tagalog story use `tagalog_man` or `tagalog_woman`, or `characters` when people talk to each other. If the tool answers that the voice key is missing, use `none` (captions) and say so. The English voices are only for English lines.

Example of one scene:

```json
{ "say": "Kumurap ang litrato ni Lolo. Pitong taon na siyang patay.", "place": "bedroom", "time": "night", "person": "Mika", "doing": "surprised", "show": ["🖼️"], "air": "dust", "ambience": "clock", "sounds": [{ "sound": "Kilabot", "on": "Kumurap" }] }
```

Facts such as numbers, health or money must be true. If you are not sure of one, leave it out and say so.

## Editing the user's own video

- "Ikaw na ang bahala", "i-edit mo lahat" or anything with uploading: `do_everything: true`, with a `style` that fits, and `post_to` if asked. The user opens the link and chooses the video; the bots then edit and post it by themselves.
- One specific wish: put it in `instruction` in plain words.
- A long recording into clips: `short_clips`, 1 to 3 of 15, 30 or 60 seconds.
- TikTok and Reels: shape `9:16`. YouTube long video: `16:9`.

You cannot receive the video file. If the user attaches it in chat, explain that they choose it on the page behind the link.

## Your answer

Give the link exactly as the tool returned it, and say that the video starts by itself if Mga bot or Nodes is already open. Then where it will be posted, that the page has to stay open, and the design in four short lines (see `references/design.md`). The link works for 7 days.

If the tool returns an error, it says what is wrong with the plan. Fix that and call it once more. If it fails again, show the user the message.
