---
name: eksena-video
description: Makes and edits short videos in Eksena, the user's own video site, through its connector. Use it whenever the user wants a video, Reel, Short, TikTok, animated story or explainer, or wants their own recording edited, captioned, cut, translated or reshaped, even if they do not say "Eksena". Typical requests are "gawa ka ng video", "gumawa ka ng kuwento", "i-edit mo video ko", "lagyan mo ng captions" and "make a 60 second story".
---

# Eksena: make and edit videos

Eksena draws and edits the video on the user's own device. You write the plan, the connector returns a link, and the user opens it and presses **Simulan**. So you never see the finished video: say that the plan is ready, not that the video is done.

Answer in the language the user writes in, briefly. Many users write Tagalog on a phone.

## Before you start

Look for the Eksena tools `make_animated_video` and `edit_my_video`. If they are missing, the connector is not on. Tell the user to open **Setup** on their Eksena site, follow **I-connect si Claude**, and turn Eksena on in this chat. Still write the script meanwhile, so they do not wait for nothing. Never ask for the connector key or the editor password in chat: they belong in the connector settings and on the site.

## Which tool

| The user has | Tool |
|---|---|
| Only an idea or a script | `make_animated_video` |
| A video on their device | `edit_my_video` |
| A question about the 24/7 queue | `list_auto_edit_videos` |

Choose sensible values yourself and name them in one line. Ask only when the topic itself is missing.

## A new animated video

1. **Length.** One scene is one or two sentences, 8 to 18 words, about 5 to 7 seconds. 30 seconds is about 5 scenes, 60 seconds is 9 to 10, and 12 scenes is the most. Count the words: a narrator says about 2.3 words a second.
2. **First scene.** Begin in the middle of the strangest moment, with a person and an action, in 3 to 10 words. A greeting or "Isang araw…" loses the viewer before the story starts.
3. **Middle.** Each scene changes something. Cut a scene that only repeats the last one.
4. **End.** Resolve or turn the first line around, so that it makes sense to watch again.
5. **Pictures.** Give each scene a `place`, `layout` and up to 3 `things` that match its words, from the values in the tool. Leave them out when nothing fits, because a wrong object is worse than none.
6. **Style.** `piksel`, `bloke` or `komiks` suit stories; flat 2D (leave `style` out) suits tips and explainers. Suspense or horror goes with `music: suspense`.
7. **Voice.** The two AI voices here speak English only. For Tagalog use `none` (captions) or `own` (the user records the lines). The site itself has more voices, which the user can choose there after opening the link.

Example of one scene:

```json
{ "say": "Kumurap ang litrato ni Lolo. Pitong taon na siyang patay.", "place": "bedroom", "layout": "side", "things": ["camera", "clock"] }
```

Facts such as numbers, health or money must be true. If you are not sure of one, leave it out and say so.

## Editing the user's own video

- "Ikaw na ang bahala" or "i-edit mo lahat": `do_everything: true`, with a `style` that fits.
- One specific wish: put it in `instruction` in plain words.
- A long recording into clips: `short_clips`, 1 to 3 of 15, 30 or 60 seconds.
- TikTok and Reels: shape `9:16`. YouTube long video: `16:9`.
- Set `post_to` only when the user asked for posting in this conversation, because it publishes on their real accounts.

You cannot receive the video file. If the user attaches it in chat, explain that they choose it on the page behind the link.

## Your answer

Give the link exactly as the tool returned it, then what to press, then one line on what you chose. The link works for 7 days and the page has to stay open until it finishes.

If the tool returns an error, it says what is wrong with the plan. Fix that and call it once more. If it fails again, show the user the message.
