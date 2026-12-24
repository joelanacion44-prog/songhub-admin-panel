# Eksena

Website para i-edit ang maiikling video:

- Timeline: maraming video at larawan, hati, putol, ayos ng pagkakasunod, bilis, transition, auto-cut ng mga patlang
- Awtomatikong captions (Groq Whisper), 5 estilo, 4 na font, translation Tagalog/English, undo, SRT
- Voiceover: record, upload, o AI voice
- Background music, volume, fade-out
- Pamagat, text sa dulo, username, filter, hugis ng video
- Workflow: sunod-sunod na patlang, captions, salin, title at export sa isang pindot
- Keyframe, mga handang galaw, mask, pagtanggal ng background (AI para sa tao, o isang kulay)
- 31 transition, 14 filter, 5 effect
- 500 estilo ng captions (20 disenyo sa 25 kulay), 45 font at sariling font
- AI na sumusulat ng script ng voiceover mula sa paksa
- Video mula sa paksa: AI ang gumagawa ng mga eksena, larawan, boses (Tagalog o English) at AI video mula sa larawan
- Overlay na video o larawan (hugis, gilid, paglabas, tanggal background), nahihila sa preview
- 50 background music na ginagawa sa device (10 uri, tig-5 bersyon)
- 400 sound effect na ginagawa sa device (40 uri, tig-10 bersyon) at sariling tunog; pag-cut ayon sa beat
- Musikang humihina kapag may nagsasalita
- Freeze frame, pabaliktad na clip, 6 na speed ramp, at 0.25x hanggang 3x na bilis
- **Live editor** (`live.html`, `live-editor.js`): siyam na bot na may sariling cursor ang sabay-sabay na nag-e-edit ng video sa harap mo: Planner, Cutter (patlang, "uhm", cut sa beat), Captions, Graphics, Camera, Background, Kulay, Sounds at Musika (`nine.js`). May timeline, undo, hatiin, burahin, utos sa mga bot, export at post. 16 na istilo (`recipes.js`) gaya ng text sa likod ng tao, paper cut-out, velocity, glitch, VHS at dokumentaryo. Sinusukat ng "Gayahin ang isang video" (`mimic.js`) ang bilis ng cut, kulay, galaw at beat ng ibang video sa device at ginagawa itong istilo
- **506 na gamit** ng Live editor (`kit.js`, `kit-more.js`, `kit-pro.js`), may hanapan, paborito, huling ginamit at 24 grupo: hiwa, bilis, galaw ng kamera, effects, filter, transition, hugis, galaw ng text, graphics, musika at iba pa. Isang pindot para sa clip na nasa linya o sa buong video. 42 rito ang advanced: kusang edit, pro na kulay at ilaw, 3D at pro na tunog (`pro-shader.js`, `voicefx.js`). Nasa `effects.js`, `effects-more.js` at `effects-new.js` ang 98 effect na iginuguhit sa ibabaw ng video, `looks.js` ang 30 filter, `moves.js` ang 30 galaw. Nasa Editor din ang mga ito
- **Pampatatag ng maalog na video** (`steady.js`): sinusukat ang galaw ng camera sa bawat larawan at pinakikinis; banayad, malakas o parang may tripod
- **Talas, linis ng butil, anino, liwanag, buhay ng kulay at tint** ng bawat clip (`detail.js`), sa graphics chip
- **Kopyahin o i-save ang ayos** ng clip, text o larawan (`copycat.js`) para sa iba at sa susunod na video; **Tingnan ang dati** habang nakapindot; 8 paraan ng halo ng larawan at video sa ibabaw
- **Timeline na nahihila** sa Live editor (`hands.js`): ilipat, paikliin o pahabain ang clip, text, caption, tunog, larawan at narrator; dumidikit sa mga hati; zoom (button, Ctrl at scroll, o dalawang daliri), doblehin, kopyahin at i-paste, at mga shortcut sa keyboard. Puwedeng magsimula nang walang bot (**Ako muna ang mag-e-edit**)
- **Hawak sa mismong preview** ng Live editor (`grab.js`): hilahin ang text at larawan, kurutin o hilahin ang bilog sa sulok para sa laki, dalawang daliri para sa ikot ng larawan; dumidikit sa gitna. **Settings ng napili** (`inspect.js`): clip, text, captions, larawan, tunog at musika. **Magdagdag**: clip, larawan o B-roll sa ibabaw, text, musika, tunog, logo; puwede ring palitan ang video ng clip nang nananatili ang nasa ibabaw nito. **Hugis ng tunog** sa timeline (`wave.js`), para sa file na hanggang 250 MB
- **AI key at gastos** (`paid.js`, `api/_fal.js`, `pan.js`): sariling key ng fal.ai, naka-save lang sa device at ipinapadala kasama ng bawat hiling. AI larawan na pinagagalaw ng device (hanggang $0.01 bawat 30 segundo), AI video na 480p, at larawan sa Editor at B-roll. May limit bawat araw, at nasa `PRICE` ang mga presyo.
- **Bot log** (`botlog.js`, `logbook.js`): nasa Mga bot. Bawat gawain ng bot sa opisina, Nodes at Live editor ay may oras, tagal, mga hakbang at resulta; kasama ang mga video ng 24/7. Naka-save sa browser ang huling 300.
- **Pangalan at logo**: Eksena. Ang `logo.svg` ang gamit ng bawat page; galing dito ang `logo-192.png`, `logo-512.png`, `logo-full.png` (icon ng app) at `share.png` (larawan kapag ipinadala ang link).
- **AI chat** (`chat.html`): ideya, script, hook, title, hashtags at plano sa usapan. Ang script ay puwedeng gawing video sa Nodes o basahin sa Mag-record. Nasa device lang ang mga chat; ipinapadala sa AI ang usapan. Nasa `api/_chat.js` ang bilin sa AI
- **Disenyo**: nasa itaas ng `styles.css` ang mga kulay. Parang keycap ang mga button: orange ang pangunahing gawain, cream ang pangalawa, madilim ang iba, at cyan ang naka-on. Nasa `--i-…` ang mga icon
- **Captions sa dalawang wika** (`beside` sa `captions.js`, `rig.second`): nasa ilalim ng captions ang salin at sumasabay sa oras ng pangungusap. Nasa Editor, Live editor at sa node na Salin
- **Phone preview** (`phone.js`): ipinapakita ang video sa loob ng phone, gaya ng itsura sa TikTok, Reels, Shorts, Facebook feed at YouTube. Nasa Editor, Live editor, Nodes, Mga bot, Mag-record at 24/7
- **Galaw sa oras** (`glide.js`): mga punto para sa clip, text at larawan, na makikita sa timeline; 11 handang galaw at 12 istilo ng text. **Export** sa 720p, 1080p, 1440p o 4K, may tantiya ng laki ng file. 30 fps ang export at ang preview (24 fps kung gusto). Para hindi mapuno ang memory, sa storage ng device isinusulat ang video (`disk.js`), at ang tunog lang na ginagamit ang binabasa sa malalaking file. Kapag pumalya ang encoder, inuulit nang mas magaan; kapag nag-crash ang browser, 720p ang susunod. May unti-unting lakas at hina ng tunog, linis ng boses, at pagkopya ng kulay sa lahat ng clip
- **Maraming bahagi nang sabay** (`group.js`): pumili ng marami (o Shift/Ctrl at pindot, Ctrl A), tapos ilipat, doblehin o burahin nang isang Undo lang
- **Beat**: guhit ng beat sa musika, kusang dumidikit ang hinihila; hatiin ang clip sa beat (puwedeng may zoom), at itapat ang text at tunog
- **Mga bersyon**: hanggang 12 bersyon ng edit kada project, mababalikan kahit isara ang page (hindi kasama ang file ng musika at boses)
- **Mixer** ng Live editor: lakas, mute at metro ng apat na tunog; itago ang captions, text o larawan (pindutin din ang pangalan ng hanay sa timeline)
- **Parte ng kanta** (`song.js`): kung saan magsisimula ang kanta, kailan papasok sa video, unti-unting lakas at hina, at paghahanap ng pinakamasiglang bahagi
- **Tanda** sa timeline (M), **Full screen** (F), **export sa ilang hugis nang sabay**, at pagtigil ng export
- **Multi frame** (`multi.js`): 30 ayos na inuulit ang iisang clip (hati, pop art, manga, film, bahay-pukyutan) at 20 ayos para sa ibang video o larawan (reaction, bago at pagkatapos, maliit sa sulok, siyam na kahon)
- **Green screen** (`keyer.js`): binabasa ang totoong kulay ng tela, may lambot, bawas sa gilid at tanggal ng berdeng repleksiyon. Tumatakbo sa graphics chip; ang `cutout.js` ang kapalit kapag wala nito. 32 background na iginuguhit at gumagalaw (`scenes.js`), sariling larawan, isang kulay, o ang mismong likod na binago ang kulay
- **Border** (`borders.js`), 24, at **boses** ng clip (`voicefx.js`): 8 pa, gaya ng trailer, multo, megaphone at koro
- **Takip** para sa mukha, numero o plaka: palabuin, mosaic, isang kulay, spotlight o palakihin; nakakabit sa video kahit putulin, i-zoom o ibahin ang hugis (`cover.js`, `pin.js`)
- **Sundan ang nasa ilalim**: sinusundan ng takip, text o larawan ang gumagalaw na bagay sa isang clip (`track.js`)
- **Timpla ng kulay** (teal at orange at iba pa), madilim na gilid, at **pagtugma ng kulay** ng isang clip sa iba (`tone.js`)
- Larawan sa ibabaw: puso, bituin at iba pang hugis, handang puwesto, anino, kulay ng gilid at pagbaligtad
- **Captions**: hanapin at palitan, bilang ng salita kada caption, magbukas ng SRT/VTT at mag-save ng SRT
- **I-edit gamit ang text** (`reader.js`): kapag binura ang mga salita, napuputol din ang bahaging iyon ng video; hinahanap nito ang "uhm" at mga salitang nadoble
- **Mga project** (`projects.html`, `projects.js`): kusang itinatabi ang luma bago magsimula ng bago; puwedeng palitan ng pangalan, kopyahin, burahin, at i-download bilang `.videoproject` para buksan sa ibang device
- **Account ng ibang tao** (`api/_people.js`): puwedeng humingi ng account ang iba sa `profile.html#bago`. Walang nakakapasok hangga't hindi pinapayagan ng may-ari sa Profile, at pag-edit at libreng AI lang ang magagamit nila, hindi ang mga post, video, account at settings ng may-ari.
- **Profile ng may-ari** (`profile.html`, `api/_owner.js`, `api/_session.js`): pag-sign in gamit ang fingerprint o mukha (passkey), Google o Facebook. Ang email na naka-save sa Profile lang ang pinapapasok; naka-encrypt ito sa `settings/owner.json`. Kapag naka-on ang **May-ari lang**, hindi na sapat ang password sa site, maliban sa apat na utos ng 24/7 worker (`take`, `at`, `finish`, `answerNow`) at sa mga app na dati nang naka-connect sa connector. Redirect URI ng Google: `/oauth/youtube` (pareho sa YouTube), ng Facebook: `/oauth/facebook`. Kung nawala ang lahat ng paraan: password at recovery code, o palitan ang `EDITOR_PASSWORD` sa Vercel
- **User ID at password** (Profile): ang site ang gumagawa ng dalawa at isang beses lang ipinapakita; hash lang ang naka-save. Kapag naka-on ang Google Authenticator, kailangan din ang code. Pinapabagal ang nanghuhula
- 9 na motion graphics (`graphics.js`): dambuhalang salita, kinetic, bilang na umaakyat, listahan, tsart, marker, pangalan, arrow at bilog; text sa likod ng tao; sticker outline at mga kopya ng tao; glitch, VHS at bakas ng galaw
- **Sumusunod sa chat** (`orders.js`): binabasa nang walang AI ang mga simpleng utos. "Magtrabaho na kayo" o "huwag maglaro": pupunta ang lahat sa mesa at doon lang sila hanggang sabihan mong maglaro. "Itigil": hihinto agad. "Gumawa ng video tungkol sa…": iguguhit at ie-edit agad ang buong video dito, walang key at walang bayad. Kapag ka-chat mo sila, nasa mesa sila nang 5 minuto. Ang utos habang may ginagawa ay nakalista at susunod, hindi tinatanggihan. Kapag ubos ang AI, hinahati ng Manager ang utos ayon sa mga salita
- **Punong pila**: pagkatapos ng 3 pagtanggi ng Agnes, iguguhit na lang ng bot ang mga eksena para matapos ang video
- **2D animation** (`stage.js`, `folk.js`, `art.js`): ang AI ng script ang pumipili sa bawat eksena ng mga bagay (emoji), lugar (17), oras, panahon, tauhan (12) at kilos (10). 710 larawan ang nasa `art/things-1.json` (Fluent Emoji, lisensyang MIT); isang beses lang itong kinukuha. Kapag walang sinabi ang script, binabasa ang mga salita, Tagalog o English. Parehong mga bagay ang gamit ng block, craft at stickman
- **Thumbnail na gawa ng AI** (`coverart.js`, `api/_thumb.js`): sa Nodes, Editor, Mga bot at Live editor, ang AI ang nag-iisip ng salita, tauhan, damdamin at bagay, at idinidisenyo ito ng device. Hindi ito kuha sa video. Puwede ring AI larawan ($0.003) o ang dating kuha sa video
- **Mga naka-save na boses** (`voicecopy.js`, `narrator.js`): mag-upload ng sariling voice over sa tab na Tunog, kusa itong mase-save sa listahan ng boses. Gagayahin ito ng AI, o ilalagay mismo sa video. "Lagyan mo ng boses" sa AI bot: babasahin ang captions
- **Mga node na sumusulat** (`writers.js`, `nodes.css`): SEO, Description, Hook, Chapters, Unang comment, Repurpose at Subtitle file, pati Kulay at Ikasya sa oras. May robot at IN/OUT ang bawat node. Ang Description at SEO ang gagamitin sa pag-post
- **Linis at Transcript** (`dead-air.js`, `clean-panel.js`, `transcript.js`, `api/_digest.js`): hinahanap ang dead air (tahimik, itim o nakatigil), ipinapakita sa timeline, at inaalis o pinapabilis. May hanapan, pag-aayos ng linya, TXT, SRT at VTT, buod, chapters at pinakamagandang bahagi ang transcript
- **Itsura ng Live editor** (`live.css`, `live-panes.js`): malaking video, isang hanay ng icon, at tab para sa AI bot, Gamit, Text, Tunog, Export at Talaan. Lalabas ang tab na Ayos kapag may napiling bahagi
- **Tunog ng eksena** (`ambience.js`): ayon sa lugar, panahon, kilos at mga bagay (ulan, kulog, ibon, alon, palengke, yabag, kalabaw, tandang, busina, at 14 pa gaya ng elepante, apoy at cellphone). Ginagawa sa device, walang file at walang bayad. Mapapatay sa form ng AI video
- **Pagbabago ng eksena sa chat** (`api/_scenes.js`, `scene-words.js`): "palitan ng kalabaw ang nasa eksena 2", "gawing lola ang tauhan", dagdag o bawas ng eksena, ibang style. Ang nabago lang ang iguguhit at babasahin ulit, tapos ie-edit muli ang video. Sa form ng eksena, mahahanap sa Tagalog o English ang 710 na bagay
- **Utusan ang bot sa Live editor** (`live-order.js`, `api/_live.js`): isang pangungusap ang kayang umabot sa mahigit 400 gamit, sa isang clip, sa buong video, o kung nasaan ang linya. Ang AI ang pumipili ng gamit; ang page ang tumitingin at gumagawa. May isang button para ibalik ang buong utos. Kapag ubos ang AI, gumagana pa rin ang gamit na binanggit ang eksaktong pangalan
- **Magaang Live editor**: 720p ang preview (540p habang gumagawa ang mga bot, 360p sa mabagal na device), at muling iginuguhit lang kapag may nagbago. Hindi nagbabago ang laki ng export at thumbnail. Ang musika at beat ay ginagawa sa `sound-worker.js`, hiwalay sa page. Naghihintay ang mga listahang hindi nakikita (`studio.ease`)
- **Boses na Tagalog** (`gemini.js`, `voices.js`): libreng AI na boses mula sa Google Gemini gamit ang sariling key ng may-ari. Sa device lang naka-save ang key (`gemini-key`) at diretso sa Google ang tawag, hindi dumadaan sa server. Isang tawag lang bawat video dahil kaunti ang libre bawat araw; hinahati ng `cutLines` ang tunog sa bawat linya. Gamit ito ng AI video ng opisina, ng mga node na Boses at Gayahin ang boses, ng Narrator, at ng voice over sa Bot chat
- **Boses ng AI video**: binabasa muna ang mga eksena, saka iginuguhit nang kasinghaba ng boses. Kapag hindi nagawa ang boses, itutuloy ang video nang wala at sasabihin ang dahilan
- **Gayahin ang boses** (node na `myvoice`, `voicecopy.js`): mag-upload o mag-record ng sariling boses. *Kahawig*: libre, English, o Tagalog kapag may Google key; ginagalaw ng `myvoice.js` ang taas at timbre ng AI na boses. *Kopya*: ElevenLabs gamit ang sariling key, Tagalog at English. Sa device lang naka-save ang sample hanggang gumawa ng kopya
- **Navigation bar** (`.quick`): walong page ang laging nasa taas mula 900px, at nasa Home sa phone; ang iba ay nasa **Iba pa**
- **Mga bot na naglalakad at nagsasalita** (`heads.js`, `chatter.js`, `bot-voice.js`): ulo na lang ang mga bot. Naglalakad sila sa sahig at sumasakay sa elevator. Naghahabulan, nagtataguan, sumasayaw, pumipila, naglalaro ng bola at nagkukuwentuhan kapag walang gawa; nakaupo sa mesa kapag may gawa. Malakas silang sumasagot sa Bot chat, iba-iba ang boses
- **Opisina ng mga bot** (`office.html`): gusaling may anim na palapag at palaruan sa labas, 24 na bot (`floor.js`, `crew.js`; mga kuwarto at sheet sa `art/ho-*`, mga mukha sa `art/hq-*`): 6F Palaruan, 5F Studio, 4F Control room, 3F Lab, 2F Opisina at kapihan, 1F Editing at reception, Labas. Buong lapad ng page ang opisina; lumalabas lang ang panel sa tabi kapag binuksan. May sariling mesa, upuan at computer ang bawat bot, iginuguhit ng `desk.js` ayon sa sukat ng ulo, at may sariling palabas ang bawat screen; doon sila kapag may ginagawa. Kapag wala, naglalakad sila sa palapag na nakikita mo. Nasa `heads.js` ang puwesto at galaw nila ( ang nasa screen lang, mas madalang habang may ginagawang video; may button na pampahinto) at nasa `cast.js` ang puwesto ng bawat larawan sa mga sheet. Nasa taas ang bar ng mga gamit (Run bot office, Mag-upload, Bot chat, Schedule, Ipasa kay Claude, Auto post). Nasa tabi ang **Bot chat** para sa lahat (`group` sa `api/_talk.js`), ang bot log at ang video. Puwedeng i-drag ang video sa opisina o sa isang bot. Ang "lagyan ng voice over" ay ginagawa ng `voiceover.js`: English ang libreng boses; sa Tagalog, isusulat ang script at ilalagay ang recording mo. Pinipindot ang bot para maka-chat (`deskchat.js`, `api/_talk.js`): puwedeng magpadala ng video o larawan at sabihin ang babaguhin, at "ibalik" para sa dati. Sa larawan (`picture-ask.js`): liwanag, kulay, hugis, ikot, text at likod; hindi ito nagdaragdag ng bagay sa larawan. Nasa browser lang ang mga chat. May palaso, sinasabi at maliit na screen ang bot na gumagawa. Walang gumagalaw na palamuti habang may ginagawa, para hindi bumagal ang video; Manager na gumagawa ng plano mula sa announcement at nagpapagawa agad sa mga bot (`team.js`): ang mga bagong video ay napupunta sa pila ng cloud (`order` sa `api/box.js`), ang mga bot na pang-edit ay kumikilos sa video na nakabukas at isang beses lang ini-export, at may post sa schedule kapag may binanggit na araw; may sariling mesa at gawain ang Research, Repurpose, Analysis, Comment, DMs, Ads, Edit, Caption, Revise, B-roll, Music, SFX, Translate, SEO, Schedule, Posting at 24/7 bot. Walang kusang ipo-post maliban kung pinili ito sa node o sa Settings. Nasa `art/` ang mga larawan (`px-…`); may sariling kulay ang bawat bot.
- 10 one-tap template, 4 na split screen, at text na nahihila sa preview at may sariling font
- Sariling kulay at filter ng bawat clip, fade in at fade out ng tunog, at progress bar
- 10 galaw ng text (tina-type, zoom, nanginginig at iba pa) at kulay sa likod ng text
- Emoji sticker, at 10 voice effect para sa voiceover (kasama ang paglinis ng ingay)
- AI na title, description at hashtags; pag-save ng thumbnail
- Text at logo sa ibabaw ng video, export at share
- Mabilis na export (WebCodecs, gamit ang Mediabunny sa `vendor/`, MPL-2.0); kapag hindi kaya ng browser, nire-record ang video habang pine-play
- Autosave ng project sa browser

Sa browser nangyayari ang editing at export. Audio lang (para sa captions) at text (para sa AI voice at translation) ang ipinapadala sa server at sa Groq.

## I-deploy sa Vercel

1. Vercel → **Add New → Project** → piliin ang repo na ito. Gumawa ng **hiwalay na project** sa SongHub admin.
2. **Root Directory:** `video-editor`
3. Environment Variables:

   | Variable | Value |
   |---|---|
   | `GROQ_API_KEY` | Key mula sa console.groq.com/keys |
   | `EDITOR_PASSWORD` | Mahaba at sariling password; hinihingi bago gumawa ng captions |

4. Deploy.
5. Para sa AI voice: tanggapin ang terms ng `canopylabs/orpheus-v1-english` sa https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english

## Claude, larawan, boses at AI video

Dumadaan ang mga ito sa [Vercel AI Gateway](https://vercel.com/docs/ai-gateway), kaya walang dagdag na API key: ang token ng Vercel ang gamit (puwede ring `AI_GATEWAY_API_KEY`). Kailangan ng card sa AI Gateway para magamit ang libreng credit, at ng biniling credit para kay Claude. Habang wala pa, Groq ang sumusulat ng script, title at plano ng edit, at sariling larawan ang magagamit sa mga eksena. Nasa `api/_gateway.js` ang koneksyon at nasa itaas ng `story.js` ang mga presyong ipinapakita bago gumastos.

**Libreng larawan na walang card:** ilagay sa Vercel ang `CLOUDFLARE_ACCOUNT_ID` at `CLOUDFLARE_API_TOKEN` (token na may pahintulot sa Workers AI). May libreng 10,000 neurons bawat araw ang Cloudflare. Kapag nakakabit ito, dito gagawin ang lahat ng larawan (`api/_cloudflare.js`).

## Patakbuhin sa computer

```
EDITOR_PASSWORD=... GROQ_API_KEY=... npm run dev
```

## Limitasyon

- Kasinghaba ng video ang export, at kailangang nakabukas ang page. Naka-pause ito kapag lumipat ng tab.
- English lang ang AI voice. Para sa Tagalog, mag-record o mag-upload.
- Nasa browser lang ng device na ginamit ang mga project. Mawawala ang mga ito kapag binura ang data ng site; i-download ang mahalaga.
- MP4 ang export kung kaya ng browser; WebM kung hindi.
- Nakadepende sa memory ng device ang haba ng video na kaya. Mas mabuti ang maiikling clips sa phone.

Ang AI para sa background ay ang MediaPipe (Apache-2.0): nasa `vendor/` ang modelo, at kinukuha sa jsDelivr ang library sa unang gamit.

## Pag-edit nang walang cellphone

`node auto/edit.mjs <folder ng resulta> <video>...` ang nagpapatakbo ng buong workflow sa cloud: putol ng patlang, captions, effects, tunog, thumbnail, title at export. Kailangan nito ang `GROQ_API_KEY`, Playwright na may Chromium, at ffmpeg. Kapag naabot ang limit ng Groq, naghihintay ito at umuulit. Kailangang may nagsasalita sa video.

## 24/7 Auto Edit

Kapag may `SHORTS`, hanggang tatlong short clip ang ginagawa ng `auto/edit.mjs`. Sa `box.html` nagpapadala ng video sa pribadong Vercel Blob storage (`BLOB_READ_WRITE_TOKEN`). Ang `node auto/worker.mjs` ang kumukuha ng mga naghihintay, nag-e-edit at nagbabalik ng resulta; pinapatakbo ito bawat oras ng scheduled task. Ang password ng editor ang susi ng worker (`WORKER_PASSWORD`, o idinadagdag ng network proxy). Kusang nabubura ang mga file pagkalipas ng 7 araw.
- **Setup** (`setup.html`): pag-install sa phone at computer, at pag-connect kay Claude. Kapag may `ANTHROPIC_API_KEY`, diretso kay Claude ang mga tanong; kung wala o hindi ito gumana, sa Groq.
- **Video Studio** (`studio.js`): upload sa opisina. Pinapatakbo nito ang tunay na editor sa likod ng page, o ipinapadala ang video sa 24/7. Puwedeng maraming clip, may istilo at sukat, at puwedeng ipabago ang tapos na video.
- **AI Video** (`generator.js`, `api/_plugins.js`): gumagawa ng mga eksena, nagpapagawa ng clip sa Agnes AI o sa ibang site, at ipinapasa sa Video Editor bot. Tinatanggap ng `sw.js` ang mga video na ni-share sa naka-install na app.
- **Animation** (`toon.js`, `things.js`): iginuguhit sa device ang mga eksena bilang MP4, walang key at walang pila. Mga style: Flat 2D, Cinematic block (`block.js`, 3D sa WebGL 2), Cinematic craft (`craft.js`, ginupit na papel) at Stickman v3 (`stick.js`).
- **Nodes** (`nodes.html`, `graph.js`, `nodes.js`): mga node na pinagkakabit ng user. Sumusunod sa linya ang edit at puwedeng magsanga; `onBench` sa `studio.js` ang nagpapatakbo ng bawat hakbang. Nasa `lines.js` ang pag-aayos ng script at pagre-record ng boses; `api/speak` ang libreng AI na boses (English lang). Ang **Resulta** ang nagtitipon ng mga tapos na video, thumbnail at title; ang mga ayos ng user ay nasa localStorage (`editor-node-sets`). `shorts.js`: pagpili ng short clip mula sa mahabang video. Naliliitan ang bawat node; sa I-minimize, makikita ang opisina habang tumatakbo ang mga node (`live.js` ang nagsasabi sa opisina).
- **Auto post** (`auto` sa `EXAMPLES`, unang ayos ng Nodes): Video, siyam na bot, Export, **Manager check**, **Posting bot**, tapos mga app. Inaayos ng Manager check ang kaya nito (`check.js`), binubuksan ang tapos na video at tinitingnan ang title; kapag may mali pa, hindi ipinopost at sinasabi ang dahilan. Ang Posting bot ang nagsasabi kung kusa o hihintayin ang OK para sa lahat ng app na kasunod nito (`goesAlone`). Ganito rin sa 24/7: ipinapasa ng `auto/nodes.mjs` sa `api/box.js` ang mga hindi pumasa (`held`).
- **Buong opisina** (`wholeOffice` sa `graph.js`, `Ikabit lahat ng bot`): may node ang bawat bot ng opisina, at lumalabas din sa mesa nila ang gawa. Ang **Run bot office** (`runOffice` sa `office.js`, o `office.html#run`) ang nagpapagawa ng lahat ng naghihintay, tapos ipinapasa kay Claude ang video. Hindi kasama sa cloud ang Schedule, comment, DM, Analysis at Dagdag sa 24/7.
- **Gawin lahat** (`runall.js`, `planAll` sa `graph.js`): isang upload sa Mga bot, tapos `nodes.html#gawin` ang nagtutuloy. Ang node na `live` ang nagbubukas ng `live.html` sa isang frame para mapanood ang siyam na bot; ang `claude` ang naglalagay ng video sa pila ni Claude. May pagpipilian: dito o sa 24/7, kusang post o ipakita muna, at dagdag na patayong Short (hindi ito kusang napo-post).
- **Pila ni Claude** (`api/_claude.js`): isang entry bawat app. Kinukuha ito ng Claude sa connector (`take_videos_to_post`, isang beses lang ibinibigay ang bawat entry), ipino-post gamit ang Windsor.ai, at iniuulat (`report_video_post`). Nasa 24/7 page ang resulta. Doon din isinusulat ang pangalan ng YouTube channel (kung wala, hindi ibinibigay ang mga video para sa YouTube; kung iba ang naka-connect, hindi dapat i-post), at puwedeng itigil ang lahat, baguhin ang title at caption, o i-schedule (`claudeRules`, `claudeEdit`).
- **Nodes sa 24/7** (`auto/nodes.mjs`): ipinapadala ng Gawin sa 24/7 ang mga node, script, ni-record na boses at mga video. Ang mismong page ng Nodes ang nagpapatakbo nito sa cloud. Hanggang 3 Export bawat padala.
- **Gabay sa Nodes** (`guide.js`): sinasabi at itinuturo kung ano ang susunod at kung saan ikakabit ang bawat node (boses ng browser, `speechSynthesis`). Kusang ikinakabit sa tamang puwesto ang bagong node.
- **Connector ng Claude** (`api/_mcp.js`, address na `/mcp`): MCP server na gumagawa ng plano ng video. May sariling key ito na galing sa `EDITOR_PASSWORD`; nasa Setup ang hakbang. Isang link sa Nodes ang ibinabalik, at sa device ng user ginagawa ang video.
- **Photo editor** (`photo.html`): kulay, curves, 50+ filter, crop at pagtuwid, retoke at pagbura ng bagay, pagtanggal ng likod, text, sticker, guhit, epekto, collage, layers, at save na JPG, PNG o WebP. Sa device ginagawa ang lahat ng edit; maliit na kopya lang ang ipinapadala kapag pinagawa sa AI.
  `photo.js` ang entablado, mga daliri, undo at pag-save; `photo-panels.js` ang mga panel; `photo-draw.js` ang nagguguhit (gamit ang `draw.js` ng video, kaya pareho ang filter at epekto); `photo-brush.js` ang mga brush; `heal.js` ang pumupuno sa binura; `photo-grade.js` ang bawat kulay at curves. Nasa `photo` ng IndexedDB ang huling larawan; `photoOut` ang ipinapasa sa video editor (`./#larawan`)
- **120 gamit sa Photo editor**: 106 epekto sa `photo-lab.js` (graphics chip; puwedeng magpatong ang walo, may lakas, kulay at gitna ang iba) at 14 na isang pindot sa `photo-tools.js`. Nasa `doc.lab` ang mga nakapatong
- **5 AI sa Photo editor** (`photo-ai.js`): Liwanag, Kulay, Retoke, Likod at Disenyo, may kanya-kanyang cursor sa larawan. Nasa `photo-ask.js` ang lahat ng kaya nila at ang pagsuri; `api/_photo.js` (sa loob ng `api/pick`) ang AI na nakakakita ng larawan. Isang Undo ang buong gawa, at puwedeng alisin ang gawa ng isa. **Copy style** (`photo-style.js`): sinusukat ang liwanag at kulay ng gagayahin at hinahanap ang curves; ang AI ay para lang sa disenyo. Nasa `photo-styles` ng browser ang mga na-save na istilo.
- **Connector ng ChatGPT** (`api/_oauth.js`): parehong address na `/mcp`, pero OAuth 2.1 (PKCE) ang sign-in gamit ang password ng editor. Walang naka-save na token; pirmado ang lahat at namamatay kapag pinalitan ang password.
- **Connector ng Google Gemini**: parehong address at sign-in. Tinatanggap lang ang tatlong OAuth relay ng Google na ginagamit ng Gemini, at anim na address sa isang rehistro
- `follow.js`: inilalagay sa gitna ang tao kapag napuputol ang gilid (keyframes mula sa `findPerson` sa `cutout.js`). `resound.js`: bagong tunog para sa clip nang hindi ginagalaw ang larawan, para sa paglilinis ng boses at pagtakip ng mura.
- **Trend research** (`api/_trend.js`): binabasa ang RSS ng Google Trends at Google News, at pumipili ang AI ng limang ideya. Galing sa feed ang bilang ng naghanap, hindi sa AI.
- **Upload** (`publish.js`, `api/_social.js`): mga node na YouTube, Facebook, Instagram, TikTok at ibang app. Naghihintay ng OK maliban kung piniling kusa. Puwedeng diretso (YouTube Data API, Meta Graph API), sa Windsor.ai connector ni Claude, o sa share ng phone. Naka-encrypt sa `settings/accounts.json` ng Blob ang mga token, gamit ang susi mula sa `EDITOR_PASSWORD`.
- **Settings** (`settings.html`, `mine.js`): karaniwang ayos ng mga video, auto pilot, at mga account.
- **Inbox** (`inbox.html`, `inbox.js`, `api/_reply.js`): sinasagot ng AI ang comment sa Facebook at YouTube at chat sa Messenger. Bawat isa ay naka-off, naghihintay ng OK, o kusa. Tumitingin ang worker bawat oras (`answerNow`), at ang page bawat 90 segundo habang bukas. Hindi kusang ipinapadala ang sagot na may link, numero o presyo na wala sa impormasyon ng may-ari, at ang maselang paksa. Isang beses lang sinusubukang ipadala ang bawat sagot. Dito rin ang pag-post ng video at hanggang 10 larawan.
- **Tatak** (`brand.js`, `brand-panel.js`, Settings): logo, pangalan, kulay, font, simula at dulo. Nasa `brand` ng IndexedDB. Inilalagay ito ng Live editor pagkatapos ng mga bot; ang mga clip nito ay may `brand: 'intro' | 'outro'` at naibabalik ang dating ayos mula sa `rig.brand.before`. Ang `brand-sync.js` at `api/_brand.js` ang nagpapadala nito sa pribadong storage (`settings/brand.json`, naka-encrypt) para sa 24/7 at ibang device; ang `auto/brand.mjs` ang naglalagay nito sa editor ng worker. Sa Editor, Nodes at 24/7, inilalagay ito bago ang export.
- **Mag-record** (`record.html`, `record.js`, `record-worker.js`): camera, screen, o pareho, na may gumagapang na script. Sa worker pinagsasama ang screen at camera, dahil humihinto ang page kapag nasa ibang tab ang may-ari (Chrome, Brave, Edge lang). Nasa `takes` ng IndexedDB ang mga kuha; `recorded` ang ipinapasa sa `live.html#kuha` at `./#kuha`.
- **Suriin bago i-export** (`check.js`): sa Live editor. Hinahanap ang captions at text na natatakpan ng app, putol o magkapatong, mahina o hindi pantay na boses, malakas na musika, patlang, itim na simula at madilim na video. Kusang inaayos ng mga bot ang siguradong mali; ang may tinatanggal sa video ay hinihintay ang may-ari. Tantiya lang ang mga natatakpang bahagi (`APPS`).
- **Copy style** (`copystyle.js`, `mimic.js`): pumili ng video na gagayahin at susukatin sa device ang haba, galaw at transition ng bawat shot, pati kulay at beat; ang AI ay tumitingin lang sa anim na maliit na larawan para sa estilo ng captions (`api/pick.js`). Inilalapat ito ng siyam na bot, o ng grupong "Copy style" sa mga gamit.
- **Mga lokasyon** (`api/_where.js`, `places.js`, `worldmap.js`): mapa sa Security ng nagbukas ng site, maling password at bagong device. Lungsod lang ito mula sa IP, na puwedeng mali sa mobile data o VPN. Pagkatapos ng 3 maling password, kailangang pumayag ang tao na ibahagi ang GPS, o maghintay ng 10 minuto. Nabubura ang tala pagkalipas ng 30 araw.
- **Security** (`security.html`, `security.js`, `api/_watch.js`, `api/_push.js`, `api/_checkup.js`): binabantayan ng Security bot ang maling password, bagong device, phishing at pagbabago sa accounts, at pinatutunog ang phone gamit ang Web Push kahit sarado ang site. Tinitingnan ng IT bot kung gumagana ang bawat bahagi. Hindi tutunog ang phone na naka-silent o Do Not Disturb.
- **Mga kandado** (`locks.js`, `api/_guard.js`): Google Authenticator, PIN at pattern bago mag-connect, mag-post o sumagot. Limang mali: sarado nang 15 minuto. Hindi hinihingi sa 24/7 worker (`take`, `at`, `finish`, `answerNow`).
- **Phishing** (`phish.js`): mga panuntunan sa link at salita, sa browser at server. Tulong lang ito, hindi garantiya.
- **Narrator** (`narrator.js`, `myvoice.js`, `api/_ownvoice.js`): boses sa Live editor. Puwedeng i-record, AI, AI na itinugma sa taas at timpla ng boses mo (kahawig lang), o kopya ng ElevenLabs gamit ang sarili mong key at bayad na plan.
- **Seguridad** (`api/_guard.js`, `api/_store.js`): 2-step verification (TOTP) na may recovery codes at pirmadong cookie, limit sa maling code at password, encrypted na mga account at mensahe, at security headers sa `vercel.json`. Kapag naka-on, password lang ay hindi sapat para mag-post, sumagot o gumalaw ng account; tingnan ang `OPEN` para sa mga puwede pa rin ng worker. Nawala ang phone at recovery codes? Palitan ang `EDITOR_PASSWORD` sa Vercel; mabubura ang 2-step at kailangang i-connect ulit ang mga account.
- **Login sa Facebook** (`api/_social.js`): OAuth na may redirect na `/oauth/facebook`. Kailangan ng Page, App ID at App secret. May `appsecret_proof` ang bawat tawag sa Meta.
- **Auto pilot** (`api/_pilot.js`): kapag naka-on, gumagawa ng sariling gawain ang site tuwing tumitingin ang worker, hanggang 3 bawat araw. Kusang nagpo-post lang kapag may naka-check na account.
