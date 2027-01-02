// What a node graph is and which wires make sense. No page and no network, so it can be tested on its own.
import { tidy } from './characters.js';
import { LOOK_NAMES } from './style-engine.js';
import { writePlan as writeDays } from './idea-plan.js';
import { ANGLES, LIGHTS, MOVES } from './camera.js';
import { DAYS, HOURS } from './post-time.js';
import { HOW_MANY, SOUND_MOODS } from './funny.js';
import { EXAMPLE, HARD, SPEED } from './delivery.js';
import { COLOUR_NAMES, DEPTH_MOVES, names, SCENE_STYLES, SOUND_LOOKS, STRENGTH, TIME_EFFECTS, TITLE_LOOKS, TITLE_MOVES, WAYS } from './tech-names.js';
import { CUSTOM, EDIT_NAMES } from './edits.js';
import { readChosen } from './speakers.js';
import { cleanDraw, PLACES as SPOTS, TIMES, WEATHERS } from './scene-words.js';
import { CONTENT, DRAMA_NAMES, KINDS, LENGTHS } from './content.js';
import { PEOPLE, PLACES } from './scene-words.js';
import { NARRATOR_CHOICES, PHONE_CHOICE, TTS_CHOICES, TTS_MOODS } from './tts-voices.js';
import { WAYS as HOOK_WAYS } from './hook-words.js';
import { flowProblem, parseFlow } from './flow.js';
import { RECIPES } from './recipes.js';
import { COLOURS } from './writers.js';

const LANGUAGES = [['tl', 'Tagalog'], ['en', 'English']];
const SHAPES = [['9:16', '9:16 (TikTok, Reels)'], ['16:9', '16:9 (YouTube)'], ['1:1', '1:1'], ['4:5', '4:5 (Feed)']];

const WHEN = ['when', 'Kailan ipo-post?', [['ask', 'Hintayin ang OK ko'], ['now', 'Kusa, pagkatapos ng Export']], 'ask'];

// posts: sends a finished video to an app. out: what comes out; takes: what may go in; ends: nothing follows; words: works only on a video with captions.
// office: done for the page after the video is finished, by a bot that does not touch the video.
// fields: [name, label, kind or options, first value]
export const TYPES = {
  idea: { name: 'Ideya', about: 'Paksa ng video', group: 'Simula', out: 'idea', fields: [['topic', 'Tungkol saan?', 'text', ''], ['use', 'Saan gagamitin ang upload mo?', [['all', 'Sa lahat ng eksena'], ['mix', 'Salit-salit sa iginuhit']], 'all']] },
  prompt: { name: 'Automated prompt', about: 'AI ang gumagawa ng buong prompt: tauhan, simula, gulo, twist at wakas. Isang salita lang ang kailangan, o wala', group: 'Simula', out: 'idea', fields: [['topic', 'Paksa (puwedeng blangko, AI ang mag-iisip)', 'text', ''], ['content', 'Anong content?', CONTENT.map(([id, name]) => [id, name]), ''], ['drama', 'Estilo ng drama', [['', 'Ayon sa Animation'], ...DRAMA_NAMES], ''], ['fresh', 'Kailan gagawa ng bago?', [['new', 'Sa bawat takbo'], ['keep', 'Kapag pinindot ko lang']], 'new'], ['use', 'Saan gagamitin ang upload mo?', [['all', 'Sa lahat ng eksena'], ['mix', 'Salit-salit sa iginuhit']], 'all']] },
  trend: { name: 'Trend research', about: 'Hinahanap ng AI ang uso ngayon at pinipili ang magandang ideya', group: 'Simula', takes: ['idea'], may: true, out: 'idea', fields: [['niche', 'Niche mo (puwedeng blangko)', 'text', ''], ['place', 'Uso saan?', [['all', 'Lahat ng bansa, kusa'], ['ph', 'Pilipinas lang'], ['us', 'Amerika lang']], 'all'], ['angle', 'Paano ikukuwento?', [['', 'Pipiliin ng AI'], ['paliwanag', 'Paliwanag'], ['tips', 'Tips'], ['kuwento', 'Kuwento'], ['alam', 'Alam mo ba?']], '']] },
  calendar: { name: 'Kalendaryo ng ideya', about: 'Isang ideya bawat araw. Pinupuno ng Trend research na kasunod nito, at ang ideya ngayong araw ang ginagamit', group: 'Simula', out: 'idea', fields: [['list', 'Mga ideya', 'days', ''], ['days', 'Ilang araw ang pupunuin?', [['7', '7 araw'], ['14', '14 na araw']], '7'], ['refill', 'Kapag wala nang ideya', [['1', 'Kusang punuin mula sa uso'], ['', 'Huminto at sabihin sa akin']], '1']] },
  research: { name: 'Research', about: 'Hinahanapan ng AI ng anggulo at hook ang ideya bago isulat', group: 'Simula', takes: ['idea'], out: 'idea', fields: [['wish', 'Dagdag na utos (puwedeng blangko)', 'text', '']] },
  files: { name: 'Video ko', about: 'Video o mga litrato mula sa device mo', group: 'Simula', out: 'clips', fields: [['caption', 'Caption ng post (puwedeng blangko, AI ang susulat)', 'text', '']] },
  live: { name: 'Live editor bots', about: 'Siyam na bot ang sabay-sabay na mag-e-edit, at mapapanood mo sila', group: 'Edit', takes: ['clips'], out: 'edit', fields: [['style', 'Istilo', [...RECIPES.map((r) => [r.id, r.name]), ['copy', 'Huling kinopya (Copy style)']], 'auto'], ['shape', 'Hugis', [['original', 'Gaya ng video'], ...SHAPES], 'original'], ['music', 'Musika', [['ai', 'Bagay sa istilo'], ['none', 'Huwag']], 'ai']] },
  script: { name: 'Script', about: 'Isinusulat ng AI ang mga eksena', group: 'Gawa ng AI', takes: ['idea'], out: 'scenes', fields: [['to', 'Wika', LANGUAGES, 'tl'], ['content', 'Anong content?', CONTENT.map(([id, name]) => [id, name]), ''], ['seconds', 'Haba', LENGTHS, '30'], ['way', 'Paraan ng kuwento', [['', 'Karaniwan'], ['buo', 'Buong kuwento: may gusto, may hadlang, may wakas'], ['twist', 'May twist: pinagtawanan, pero tama pala'], ['podcast', 'Usapang podcast'], ['vlog', 'Vlog, ako ang nagkukuwento']], ''], ['first', 'Higpitan ang unang linya?', [['1', 'Oo, 5 ang pagpipilian ng AI'], ['', 'Huwag']], '1']] },
  voice: { name: 'Boses', about: 'Boses para sa bawat eksena', group: 'Boses', takes: ['scenes'], out: 'scenes', fields: [['who', 'Kaninong boses?', [['ako', 'Boses ko (ire-record)'], ['kore', 'AI na babae, Tagalog'], ['puck', 'AI na lalaki, Tagalog'], ['hannah', 'AI na babae, English'], ['troy', 'AI na lalaki, English'], ...PHONE_CHOICE], 'ako']] },
  tts: { name: 'Text to speech (AI Studio)', about: 'Libreng boses ng Google, 30 ang pagpipilian. Binabasa ang script, ang ideya, o ang sarili mong salita', group: 'Boses', takes: ['scenes', 'idea'], out: 'scenes', fields: [['text', 'Sariling salita (blangko: basahin ang script)', 'text', ''], ['voice', 'Boses', TTS_CHOICES, 'kore'], ['second', 'Pangalawang boses, pang-usapan', [['', 'Wala, isa lang'], ...TTS_CHOICES], ''], ['mood', 'Paraan ng pagbasa', TTS_MOODS.map(([id, name]) => [id, name]), ''], ['language', 'Wika', LANGUAGES, 'tl']] },
  narrator: { name: 'Narrator', about: 'Isang narrator sa buong video: si Ate Ganda, Juan, Pepe, ang sarili mong boses, o isa sa 30 boses. Nandito na ang bilis, tigas at paraan ng basa', group: 'Boses', takes: ['scenes', 'idea'], out: 'scenes', fields: [['who', 'Sino ang narrator?', NARRATOR_CHOICES, 'juan'], ['age', 'Edad ng boses', [['', 'Ayon sa narrator'], ['bata', 'Boses ng bata']], ''], ['eleven', 'Boses sa ElevenLabs', 'eleven', ''], ['mood', 'Paraan ng pagbasa', [['own', 'Ayon sa narrator'], ...TTS_MOODS.map(([id, name]) => [id, name])], 'own'], ['pace', 'Bilis at tigas', [['own', 'Ayon sa narrator'], ['set', 'Ako ang magtatakda']], 'own'], ['speed', 'Bilis ng salita', SPEED, '110'], ['hard', 'Tigas ng salita', HARD, '35'], ['language', 'Wika', LANGUAGES, 'tl'], ['text', 'Sariling salita (blangko: basahin ang script)', 'text', '']] },
  cast: { name: 'Boses ng bawat tauhan', about: 'Voice over na may narrator at sariling boses ang bawat tauhan. AI ang tumitingin kung sino ang nagsasalita', group: 'Boses', takes: ['scenes'], out: 'scenes', fields: [['narrator', 'Boses ng narrator', TTS_CHOICES, 'alnilam'], ['mood', 'Paraan ng narrator', TTS_MOODS.map(([id, name]) => [id, name]), ''], ['most', 'Ilang tauhan ang may sariling boses?', [['1', '1'], ['2', '2'], ['3', '3'], ['5', '5']], '3'], ['kids', 'Mga batang tauhan', [['1', 'Tunog bata'], ['', 'Karaniwang boses']], '1'], ['language', 'Wika', LANGUAGES, 'tl'], ['people', 'Mga tauhan', 'cast', '']] },
  dub: { name: 'Text to speech sa video', about: 'Nilalagyan ng libreng boses ng AI Studio ang video mo, may captions pa', group: 'Boses', takes: ['clips', 'edit'], out: 'edit', fields: [['text', 'Ano ang sasabihin? (blangko: basahin ang captions)', 'text', ''], ['voice', 'Boses', TTS_CHOICES, 'kore'], ['mood', 'Paraan ng pagbasa', TTS_MOODS.map(([id, name]) => [id, name]), ''], ['language', 'Wika', LANGUAGES, 'tl'], ['speed', 'Bilis ng salita', SPEED, '110'], ['hard', 'Tigas ng salita', HARD, '35'], ['captions', 'Captions ng sinasabi', [['1', 'Lagyan'], ['', 'Huwag']], '1']] },
  myvoice: { name: 'Gayahin ang boses', about: 'Mag-upload ng boses mo. Gagayahin ito ng AI sa bawat eksena', group: 'Boses', takes: ['scenes'], out: 'scenes', fields: [['how', 'Paano gagayahin?', [['like', 'Kahawig, libre'], ['copy', 'Kopya (Tagalog, may bayad)']], 'like']] },
  speech: { name: 'Speed speech', about: 'Ginagawang mabilis at matigas ang salita ng narrator. Ikabit pagkatapos ng Boses', group: 'Boses', takes: ['scenes'], out: 'scenes', fields: [['speed', 'Bilis ng salita', SPEED, String(EXAMPLE.speed)], ['hard', 'Tigas ng salita', HARD, String(EXAMPLE.hard)]] },
  toon: { name: 'Animation', about: 'Ang makikita sa bawat eksena: iginuhit, 3D, tunay na tao, o AI larawan', group: 'Gawa ng AI', takes: ['scenes'], out: 'clips', fields: [['show', 'Ano ang lalabas sa video?', [['', 'Iginuhit o 3D'], ['tao', 'Tunay na tao (totoong video)'], ['flow', 'Google Flow: AI video, ikaw ang gagawa sa Google account mo'], ['ai', 'AI na mukhang tunay na tao (larawan, libre)'], ['aivideo', 'AI video na gumagalaw, parang sine (fal.ai, $0.05 bawat eksena)']], ''], ['style', 'Style', [['komiks', 'Komiks na kuwento'], ['block', 'Cinematic block (parang animated film)'], ['roblox', 'Roblox na istilo: bloke na laruan'], ['bloke', '3D bloke'], ['piksel', '3D piksel'], ['', 'Flat 2D'], ['cine', 'Cine: guhit na parang pelikula'], ['craft', 'Craft: ginupit na papel'], ['stick', 'Stickman: itim na guhit, malambot na kulay'], ['larawan', 'AI larawan ($0.01 bawat 30s)'], ...DRAMA_NAMES], 'komiks'], ['jolt', 'Pasabog sa gitna', [['1', 'Kusa, kapag nakakatakot ang kuwento'], ['', 'Huwag']], '1'], ['first', 'Unang segundo', [['1', 'Kusa, ayon sa kuwento'], ['rush', 'Bumubulusok sa mukha'], ['hands', 'May kamay mula sa dilim'], ['crack', 'Nababasag ang screen'], ['eyes', 'Mata lang sa dilim'], ['flip', 'Baligtad, tapos bumabalik'], ['', 'Karaniwan']], '1'], ['thrill', 'Dating ng eksena', [['thrill', 'May thrill, pang-views'], ['soft', 'Kaunting galaw'], ['', 'Kalmado']], 'thrill'], ['angle', 'Angle ng camera', [['', 'Kusa'], ...Object.entries(ANGLES)], ''], ['light', 'Ilaw', [['', 'Karaniwan'], ...Object.entries(LIGHTS)], ''], ['engine', 'Style engine', [['auto', 'Kusa, ayon sa kuwento'], ...LOOK_NAMES, ['', 'Patay (dating itsura)']], 'auto'], ['clear', 'Linaw ng guhit', [['', 'Kasunod ng Export, malinaw'], ['1', 'Full HD lang'], ['fast', 'Mabilis (720p)']], ''], ['shape', 'Hugis', SHAPES.slice(0, 3), '9:16'], ['mine', 'Sarili mong tauhan', 'tauhan', ''], ['mate', 'Pangalawang tauhan', 'tauhan', ''], ['who', 'Tauhan', [['', 'Kusa'], ['lalaki', 'Lalaki'], ['babae', 'Babae'], ['bata', 'Bata']], ''], ['place', 'Lugar', [['', 'Ayon sa script'], ...Object.entries(SPOTS)], ''], ['props', 'Mga gamit sa eksena (hal. kape, cellphone, kotse)', 'text', ''], ['time', 'Oras', [['', 'Ayon sa script'], ...Object.entries(TIMES)], ''], ['weather', 'Panahon', [['', 'Ayon sa script'], ...Object.entries(WEATHERS)], '']] },
  styleedit: { name: 'Style editing', about: 'Kamera, hiwa, captions, kulay, musika at tunog ng isang istilo. Walang AI na nauubos', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['style', 'Anong istilo?', EDIT_NAMES, 'jarvis'], ['strength', 'Lakas ng edit', { min: 0, max: 100, step: 5, unit: '%' }, '60'], ...CUSTOM] },
  smart: { name: 'Suriin muna, tapos i-edit', about: 'Pinapanood muna ng AI ang video: nakakatawa ba, drama o iba pa. Doon ibabagay ang edit, musika at sound effects', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['kind', 'Anong klase ng video?', [['auto', 'AI ang titingin'], ...Object.entries(KINDS).map(([id, k]) => [id, k.name])], 'auto'], ['much', 'Tunog sa mga sandali', [['0', 'Wala'], ...HOW_MANY], '1'], ['strength', 'Lakas ng edit', { min: 0, max: 100, step: 5, unit: '%' }, '60']] },
  podcast: { name: 'Podcast', about: 'Nililinis ang boses, inaalis ang patlang, at nagpapalit ng lapit na parang dalawang camera', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['host', 'Pangalan ng nagsasalita (puwedeng blangko)', 'text', ''], ['topic', 'Paksa (puwedeng blangko)', 'text', ''], ['voice', 'Linisin ang boses?', [['1', 'Oo'], ['', 'Huwag']], '1'], ['strength', 'Lakas ng palit ng lapit', { min: 0, max: 100, step: 5, unit: '%' }, '50']] },
  vlog: { name: 'Vlogger', about: 'Mabilis na hiwa, maliwanag, masayang musika, at pamagat sa simula', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['title', 'Pamagat sa simula (puwedeng blangko)', 'text', ''], ['strength', 'Lakas ng edit', { min: 0, max: 100, step: 5, unit: '%' }, '60']] },
  director: { name: 'AI Direktor', about: 'Pinapanood ng AI ang video, tapos ginagawa ang mga payo nito', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['most', 'Ilang payo ang gagawin?', [['2', 'Pinakamahalagang 2'], ['4', 'Hanggang 4'], ['6', 'Lahat']], '4']] },
  best: { name: 'Pinakamagandang bahagi', about: 'Pinaiikli ang video. Kapag may nagsasalita, AI ang pipili ng mga linyang matitira, kasama ang narrator', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['seconds', 'Gaano kahaba?', [['15', '15 segundo'], ['30', '30 segundo'], ['60', '60 segundo']], '30']] },
  camera: { name: 'Galaw ng camera', about: 'Lapit, orbit, crane, dolly at iba pa, may parallax para magkalalim ang larawan', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['move', 'Anong galaw?', Object.entries(MOVES), 'sinematik'], ['every', 'Bagong galaw kada', [['2', '2 segundo'], ['3', '3 segundo'], ['5', '5 segundo']], '3'], ['depth', 'Parallax (lalim)', [['', 'Kusa: sa larawan at iginuhit'], ['all', 'Sa lahat ng clip'], ['off', 'Wala']], ''], ['strength', 'Lakas', { min: 10, max: 100, step: 5, unit: '%' }, '55']] },
  calm: { name: 'Bawasan ang sobra', about: 'Inaalis ang magkakapatong na tunog at galaw na walang pahinga', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['ends', 'Putulin ang patay na simula at dulo?', [['1', 'Oo'], ['', 'Huwag']], '1']] },
  hook3: { name: '3s hook', about: 'Ang unang 3 segundo na magpapahinto sa nag-i-scroll: gulat na mukha, dalawang silip sa darating, malaking salita at tanong na bitin. Walang dagdag na boses', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['words', 'Malaking salita (blangko: AI ang pipili)', 'text', ''], ['way', 'Paano ibibitin?', Object.entries(HOOK_WAYS), 'auto'], ['face', 'Unang saglit', [['1', 'Kusa, ayon sa kuwento'], ['rush', 'Bumubulusok sa mukha'], ['hands', 'May kamay mula sa dilim'], ['crack', 'Nababasag ang screen'], ['eyes', 'Mata lang sa dilim'], ['flip', 'Baligtad, tapos bumabalik'], ['', 'Silip lang sa mga eksena']], '1']] },
  jolt: { name: 'Pasabog sa gitna', about: 'Biglang may kakaiba sa ika-4 na segundo at sa gitna, kung saan madalas umalis ang nanonood', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['kind', 'Anong pasabog?', [['', 'Sari-sari'], ['tabi', 'May nakatayo sa tabi niya'], ['eyes', 'Maraming mata sa dilim'], ['scare', 'Biglang sumulpot na mukha'], ['torn', 'Nasira ang signal']], ''], ['count', 'Ilan?', [['1', '1'], ['2', '2'], ['3', '3']], '2'], ['at', 'Kailan ang una?', [['3.2', 'Ika-3 segundo'], ['4.2', 'Ika-4 na segundo'], ['5.5', 'Ika-5 segundo'], ['7', 'Ika-7 segundo']], '4.2']] },
  loop: { name: 'Umiikot na dulo', about: 'Bumabalik ang dulo sa simula, kaya parang tuloy-tuloy kapag umulit ang Short', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [] },
  series: { name: 'Serye', about: 'Pangalan ng serye at bilang ng episode sa video, at pambitin sa dulo', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['name', 'Pangalan ng serye', 'text', ''], ['n', 'Bilang ng episode', 'text', '1'], ['next', 'Pambitin sa dulo (puwedeng blangko)', 'text', 'Itutuloy…'], ['up', 'Dagdagan ang bilang pagkatapos ng Export?', [['1', 'Oo'], ['', 'Huwag']], '1']] },
  opening: { name: 'Malakas na hook', about: 'Nakakagulat na mukha, malaking salita at tunog sa unang segundo, tapos galaw hanggang ika-5', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['words', 'Salita sa simula (blangko: AI ang pipili)', 'text', ''], ['teaser', 'Unang segundo', [['1', 'Kusa, ayon sa kuwento'], ['rush', 'Bumubulusok sa mukha'], ['hands', 'May kamay mula sa dilim'], ['crack', 'Nababasag ang screen'], ['eyes', 'Mata lang sa dilim'], ['flip', 'Baligtad, tapos bumabalik'], ['silip', 'Silip sa pinakamatinding eksena'], ['', 'Salita lang']], '1'], ['wake', 'Gisingin ang matamlay na bahagi?', [['1', 'Oo'], ['', 'Huwag']], '1']] },
  viral: { name: 'Viral', about: 'Sinusukat kung saan aalis ang nanonood, inaayos ang matamlay na bahagi, at pinipili ang thumbnail na pinakamaakit', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['cut', 'Paikliin kapag mahaba?', [['', 'Huwag, buo pa rin'], ['60', 'Hanggang 60 segundo'], ['45', 'Hanggang 45 segundo'], ['35', 'Hanggang 35 segundo, mas natatapos']], ''], ['cta', 'Sa dulo, kung wala pa', [['subscribe', 'Subscribe'], ['follow', 'Follow'], ['comment', 'Comment'], ['', 'Huwag maglagay']], 'subscribe'], ['pick', 'Sino ang pipili ng thumbnail?', [['1', 'AI, ang pinakamaakit'], ['', 'Ako']], '1']] },
  cta: { name: 'Tawag sa manonood', about: 'Follow, Subscribe, Like, Comment o Share sa video', group: 'Istilo', takes: ['clips', 'edit'], out: 'edit', fields: [['what', 'Ano ang ipapagawa?', [['follow', 'Follow'], ['subscribe', 'Subscribe'], ['like', 'Like'], ['comment', 'Comment'], ['share', 'Share']], 'follow'], ['where', 'Saan ilalagay?', [['dulo', 'Dulo'], ['gitna', 'Gitna'], ['simula', 'Simula']], 'dulo'], ['own', 'Sariling salita (puwedeng blangko)', 'text', '']] },
  slowmo: { name: 'Super slow motion', about: 'Hinahanap ang pinakamagalaw na sandali at pinababagal nang makinis, may mga gawa-gawang frame', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['where', 'Aling bahagi?', [['lively', 'Pinakamagalaw na sandali'], ['start', 'Simula'], ['end', 'Dulo']], 'lively'], ['times', 'Gaano kabagal', [['2', '2x'], ['4', '4x'], ['8', '8x']], '4'], ['long', 'Haba ng pababagalin', [['0.8', '0.8 segundo'], ['1.5', '1.5 segundo'], ['3', '3 segundo']], '1.5']] },
  hdclear: { name: 'Linaw HD', about: 'Nililinis ang butil, pinatatalas, at pinalalaki ang malabong video hanggang 1080p', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['power', 'Talas', STRENGTH, '0.6'], ['grain', 'Alis ng butil', [['0', 'Wala'], ['0.4', 'Katamtaman'], ['1', 'Malakas']], '0.4']] },
  depth3d: { name: '3D na lalim', about: 'Pinagagalaw ang kamera sa pagitan ng tao at ng likuran. Pinakamaganda sa mga litrato', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['which', 'Aling clip?', [['images', 'Mga litrato lang'], ['all', 'Lahat'], ['first', 'Unang clip']], 'images'], ['move', 'Galaw', [['iba', 'Iba-iba'], ...names(DEPTH_MOVES)], 'iba'], ['power', 'Lakas', STRENGTH, '0.6']] },
  timefx: { name: 'Effect ng oras', about: 'Bakas ng galaw, guhit ng ilaw, baluktot na oras at iba pa', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['kind', 'Effect', names(TIME_EFFECTS), 'bakas'], ['which', 'Aling clip?', [['alt', 'Tuwing ikalawa'], ['first', 'Unang clip'], ['last', 'Huling clip'], ['all', 'Lahat']], 'alt'], ['power', 'Lakas', STRENGTH, '0.6']] },
  soundfx: { name: 'Sabay sa tunog', about: 'Graphics na gumagalaw ayon sa boses at musika. Ilagay pagkatapos ng Musika', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['look', 'Hugis', names(SOUND_LOOKS), 'bars'], ['colour', 'Kulay', names(COLOUR_NAMES), 'neon'], ['spot', 'Puwesto', [['86', 'Ibaba'], ['50', 'Gitna'], ['14', 'Itaas']], '86']] },
  title3d: { name: '3D na pamagat', about: 'Mga letrang may kapal na pumapasok sa simula', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', fields: [['text', 'Pamagat (blangko: kunin sa unang sinabi)', 'text', ''], ['look', 'Materyal', names(TITLE_LOOKS), 'ginto'], ['move', 'Pasok', names(TITLE_MOVES), 'baliktad'], ['long', 'Haba', [['2.5', '2.5 segundo'], ['4', '4 segundo'], ['6', '6 segundo']], '2.5'], ['spot', 'Puwesto', [['24', 'Itaas'], ['50', 'Gitna'], ['74', 'Ibaba']], '24']] },
  broll3d: { name: 'Kusang 3D B-roll', about: '3D na eksena sa ibabaw ng video, ayon sa sinasabi. Tuloy ang boses mo. Walang AI na nauubos', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['style', 'Istilo', SCENE_STYLES, 'piksel'], ['share', 'Gaano karami', [['0.25', 'Kaunti'], ['0.45', 'Katamtaman'], ['0.7', 'Marami'], ['1', 'Buong video']], '0.25'], ['way', 'Saan ilalagay', names(WAYS).filter(([id]) => id !== 'clip'), 'full']] },
  host3d: { name: '3D na tagapagsalita', about: 'Tauhan sa sulok na bumubuka ang bibig kapag may nagsasalita', group: 'High tech', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['style', 'Istilo', SCENE_STYLES.slice(0, 2), 'piksel'], ['who', 'Tauhan', Object.entries(PEOPLE).filter(([id]) => id !== 'nobody'), 'man'], ['place', 'Likuran', ['office', 'home', 'street', 'farm', 'beach', 'school', 'space', 'plain'].map((id) => [id, PLACES[id]]), 'office'], ['spot', 'Puwesto', [['82,17', 'Itaas, kanan'], ['18,17', 'Itaas, kaliwa'], ['82,86', 'Ibaba, kanan'], ['18,86', 'Ibaba, kaliwa']], '82,17'], ['size', 'Laki', [['26', 'Maliit'], ['34', 'Katamtaman'], ['46', 'Malaki']], '34']] },
  cut: { name: 'Auto cut', about: 'Inaalis ang mga patlang na walang nagsasalita', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [] },
  captions: { name: 'Captions', about: 'Ginagawang captions ang boses', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [] },
  translate: { name: 'Salin', about: 'Isinasalin ang captions', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['to', 'Isalin sa', LANGUAGES, 'en'], ['how', 'Paano?', [['only', 'Palitan ang captions'], ['both', 'Dalawang wika nang sabay']], 'only']] },
  effects: { name: 'Effects', about: 'Galaw, transition, tunog at design ng captions', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['look', 'Istilo', [['', 'Pipiliin ng AI'], ['masigla', 'Masigla'], ['malinis', 'Malinis'], ['kuwento', 'Pangkuwento']], '']] },
  broll: { name: 'B-roll', about: 'Naglalagay ng dagdag na larawan sa sinasabi', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [] },
  sfx: { name: 'Sound effects', about: 'Kusang pumipili ng tunog ayon sa kuwento: sa hook, sa sinasabi, sa hiwa at sa bigla. Mas marami ang makikita kapag may Captions bago ito', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['mood', 'Dating', [...SOUND_MOODS.filter(([id]) => id !== 'malinis'), ['', 'Sa hiwa at linya lang']], 'auto'], ['much', 'Gaano karami', HOW_MANY, '1'], ['picks', 'Mga tunog', 'sounds', '']] },
  music: { name: 'Musika', about: 'Background music', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['track', 'Tugtog', [['ai', 'Bagay sa kuwento'], ['masaya', 'Masaya'], ['chill', 'Chill'], ['suspense', 'Suspense'], ['malungkot', 'Malungkot'], ['epic', 'Epic'], ['hiphop', 'Hip-hop'], ['sayaw', 'Sayaw'], ['relax', 'Relax'], ['nakakatawa', 'Nakakatawa'], ['kuwento', 'Kuwento']], 'ai']] },
  shape: { name: 'Hugis', about: 'Sukat ng video para sa bawat app', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['shape', 'Hugis', SHAPES, '9:16'], ['follow', 'Kapag napuputol ang gilid', [['1', 'Sundan ang tao'], ['', 'Gitna lang']], '1']] },
  short: { name: 'Short clip', about: 'Pinipili ng AI ang magandang bahagi ng mahabang video', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['seconds', 'Haba', [['15', '15 segundo'], ['30', '30 segundo'], ['60', '60 segundo']], '30'], ['rank', 'Alin?', [['1', 'Pinakamaganda'], ['2', 'Pangalawa'], ['3', 'Pangatlo']], '1']] },
  clean: { name: 'Linis tunog', about: 'Nililinis ang boses, tinatakpan ang mura', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['what', 'Ano ang gagawin?', [['voice', 'Linisin ang boses'], ['bleep', 'Takpan ang mura'], ['both', 'Pareho']], 'voice']] },
  brand: { name: 'Tatak', about: 'Logo at pangalan mo sa buong video', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['name', 'Pangalan (kanang itaas)', 'text', ''], ['logo', 'Logo', 'image', ''], ['corner', 'Puwesto ng logo', [['top-left', 'Kaliwang itaas'], ['bottom-left', 'Kaliwang ibaba'], ['bottom-right', 'Kanang ibaba']], 'top-left']] },
  colour: { name: 'Kulay at ilaw', about: 'Pang-pelikulang kulay sa buong video', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['look', 'Anong kulay?', Object.entries(COLOURS).map(([id, [name]]) => [id, name]), 'hollywood']] },
  fit: { name: 'Ikasya sa oras', about: 'Pinabibilis nang kaunti at pinuputol ang sobra', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['seconds', 'Gaano kahaba?', [['15', '15 segundo'], ['30', '30 segundo'], ['60', '60 segundo']], '60']] },
  revise: { name: 'Utos mo', about: 'Isulat ang gusto mong baguhin ng AI', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', words: true, fields: [['wish', 'Ano ang babaguhin?', 'text', '']] },
  custom: { name: 'Sariling node', about: 'Mga hakbang na ikaw ang gumawa sa Live editor, sa tab na Nodes', group: 'Edit', takes: ['clips', 'edit'], out: 'edit', fields: [['flow', 'Alin sa mga ginawa mo?', 'flow', '']] },
  thumb: { name: 'Thumbnail', about: 'AI ang gagawa ng sariling larawan, hindi kuha sa video', group: 'Tapos', takes: ['clips', 'edit'], ends: true, words: true, fields: [['how', 'Paano gagawin?', [['design', 'Buong disenyo, libre'], ['picture', 'AI larawan ($0.003)'], ['frame', 'Kuha sa video']], 'design'], ['layout', 'Ayos', [['', 'Kusa, ayon sa kuwento'], ['close', 'Malaking mukha'], ['shadow', 'May anino sa likod'], ['split', 'Tao at bagay'], ['scene', 'Eksena mula sa video']], ''], ['place', 'Lugar', [['', 'Pareho sa video'], ...Object.entries(SPOTS)], ''], ['props', 'Mga gamit (blangko: pareho sa video)', 'text', ''], ['wish', 'Salita o gusto mo (puwedeng blangko)', 'text', ''], ['exact', 'Eksaktong salita sa thumbnail (blangko: AI ang pipili)', 'text', ''], ['tag', 'Maliit na tatak, hal. MISTERYO (puwedeng blangko)', 'text', '']] },
  post: { name: 'Title at hashtags', about: 'Handa nang i-paste sa post', group: 'Tapos', takes: ['clips', 'edit'], ends: true, words: true, fields: [['to', 'Wika', LANGUAGES, 'tl']] },
  seo: { name: 'SEO bot', about: 'Keywords, title at caption na madaling mahanap, para sa app na pipiliin mo', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['platform', 'Para saan?', [['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['instagram', 'Instagram']], 'youtube'], ['to', 'Wika', LANGUAGES, 'tl']] },
  tags: { name: 'Tags', about: 'Mga salitang hinahanap ng tao. Kusang ilalagay sa Tags ng YouTube pag na-post ang video', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['own', 'Sarili mong tags, may kuwit sa pagitan (puwedeng blangko)', 'text', ''], ['many', 'Ilang tags ang idadagdag ng AI?', [['10', '10'], ['15', '15'], ['25', '25'], ['0', 'Wala, sarili ko lang']], '15'], ['to', 'Wika ng tags', [['mix', 'Halo: English at Tagalog'], ['en', 'English'], ['tl', 'Tagalog']], 'mix']] },
  describe: { name: 'Description', about: 'Isinusulat ang description. Ito na rin ang gagamitin sa pag-post', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['long', 'Haba', [['short', 'Maikli'], ['long', 'Mahaba, pang-YouTube']], 'long'], ['links', 'Links at contact (puwedeng blangko)', 'text', ''], ['to', 'Wika', LANGUAGES, 'tl']] },
  hooks: { name: 'Hook bot', about: 'Limang unang linya na magpapatigil sa nag-i-scroll', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['to', 'Wika', LANGUAGES, 'tl']] },
  chapters: { name: 'Chapters', about: 'Oras at pamagat ng bawat bahagi, para sa YouTube, at buod', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['to', 'Wika', LANGUAGES, 'tl']] },
  firstcomment: { name: 'Unang comment', about: 'Comment na ipi-pin mo, at mga tanong sa manonood', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['to', 'Wika', LANGUAGES, 'tl']] },
  repurpose: { name: 'Repurpose bot', about: 'Isang video, maraming post: carousel, thread at iba pa', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['wish', 'Dagdag na utos (puwedeng blangko)', 'text', '']] },
  subtitle: { name: 'Subtitle file', about: 'SRT na ia-upload sa YouTube o Facebook. Walang AI', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [] },
  ads: { name: 'Ads', about: 'Isinusulat ang text ng ads. Walang gagastusin', group: 'Pagsulat ng post', takes: ['clips', 'edit'], ends: true, words: true, fields: [['wish', 'Ano ang ibinebenta? (puwedeng blangko)', 'text', '']] },
  export: { name: 'Export', about: 'Ginagawa ang tapos na video', group: 'Tapos', takes: ['clips', 'edit'], out: 'video', ends: true, fields: [['size', 'Linaw ng video', [['1080', '1080p Full HD, para sa lahat'], ['1440', '1440p, mas malinaw'], ['2160', '4K, pinakamalinaw at pinakamatagal'], ['720', '720p, mabilis']], '1080']] },
  finish: { name: 'Live editor: auto edit', about: 'Pagkatapos ng Export, binubuksan ulit ang project, dinadagdagan ang kulang, at ine-export ang mas maayos na video', group: 'Auto post', takes: ['video'], out: 'video', ends: true, fields: [['how', 'Paano mag-e-edit?', [['add', 'Dagdagan lang ang kulang'], ['full', 'Buong edit, palitan ang estilo']], 'add'], ['cta', 'Tawag sa manonood', [['', 'Huwag'], ['follow', 'Follow'], ['subscribe', 'Subscribe'], ['like', 'Like'], ['comment', 'Comment'], ['share', 'Share']], 'follow']] },
  flop: { name: 'Fix my flop', about: 'Sinisiyasat ang tapos na video: matamlay, nakatigil, itim o tahimik na bahagi at mahinang simula. Inaayos ang kaya bago ang Manager check', group: 'Auto post', takes: ['video'], out: 'video', ends: true, fields: [['how', 'Kapag may matamlay', [['fix', 'Ayusin agad'], ['tell', 'Sabihin lang, huwag galawin']], 'fix'], ['cut', 'Paikliin kapag mahaba?', [['', 'Huwag, buo pa rin'], ['60', 'Hanggang 60 segundo'], ['45', 'Hanggang 45 segundo'], ['35', 'Hanggang 35 segundo, mas natatapos']], ''], ['gate', 'Kapag may malubha pa rin?', [['hold', 'Huwag i-post, ipakita muna sa akin'], ['go', 'Ituloy pa rin']], 'hold']] },
  check: { name: 'Manager check', about: 'Tinitingnan ng Manager ang captions, tunog, larawan at title bago i-post. Inaayos niya ang kaya', group: 'Auto post', takes: ['video'], out: 'video', ends: true, fields: [['how', 'Kapag may mali pa', [['hold', 'Huwag i-post'], ['go', 'Ituloy pa rin']], 'hold']] },
  posting: { name: 'Posting bot', about: 'Siya ang magpo-post sa lahat ng app na nakakabit sa kanya', group: 'Auto post', takes: ['video'], out: 'video', ends: true, fields: [['when', 'Kailan ipo-post?', [['ask', 'Hintayin ang OK ko'], ['now', 'Kusa, kapag pasado']], 'ask']] },
  schedule: { name: 'Scheduler', about: 'Pagkatapos ng Manager check, siya ang nagsasabi kung kailan lalabas ang video sa bawat app na nakakabit sa kanya', group: 'Auto post', takes: ['video'], out: 'video', ends: true, fields: [['day', 'Kailan?', DAYS, '0'], ['hour', 'Oras', HOURS, '19'], ['when', 'Kailangan ba ng OK mo?', [['ask', 'Oo, papanoorin ko muna'], ['now', 'Hindi, kusa na kapag pasado']], 'ask']] },
  youtube: { name: 'YouTube', about: 'Ipo-post ang video sa channel mo', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [['privacy', 'Sino ang makakakita?', [['public', 'Lahat'], ['unlisted', 'May link lang'], ['private', 'Ako lang']], 'public'], WHEN] },
  facebook: { name: 'Facebook', about: 'Ipo-post ang video sa Page mo', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [WHEN] },
  instagram: { name: 'Instagram', about: 'Ipo-post ang video bilang Reel', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [WHEN] },
  tiktok: { name: 'TikTok', about: 'Ibinibigay ang video at caption sa TikTok app', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [] },
  claude: { name: 'Ipasa kay Claude', about: 'Si Claude ang magpo-post, gamit ang Windsor.ai connector mo', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [['where', 'Saan niya ipo-post?', 'text', 'TikTok'], WHEN] },
  share: { name: 'Ibang app', about: 'Threads, X, Messenger, LinkedIn at iba pa', group: 'Upload', takes: ['video'], ends: true, posts: true, fields: [] },
  comment: { name: 'Mga comment', about: 'Sinasagot ang mga bagong comment, ayon sa pinili mo sa Inbox', group: 'Opisina', takes: ['video'], ends: true, office: true, fields: [] },
  dm: { name: 'Mga DM', about: 'Sinasagot ang mga bagong chat, ayon sa pinili mo sa Inbox', group: 'Opisina', takes: ['video'], ends: true, office: true, fields: [] },
  analysis: { name: 'Analysis', about: 'Binabasa ang numbers ng YouTube at Facebook mo', group: 'Opisina', takes: ['video'], ends: true, office: true, fields: [] },
  night: { name: 'Dagdag sa 24/7', about: 'Nagpapagawa ng iba pang video sa cloud', group: 'Opisina', takes: ['video'], ends: true, office: true, fields: [['topics', 'Mga paksa, isa bawat linya (hanggang 5)', 'text', '']] },
};
const LOGO = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const ENDS = ['thumb', 'post', 'seo', 'tags', 'describe', 'hooks', 'chapters', 'firstcomment', 'repurpose', 'subtitle', 'ads', 'export', 'finish', 'flop', 'check', 'posting', 'schedule', 'youtube', 'facebook', 'instagram', 'tiktok', 'claude', 'share', 'comment', 'dm', 'analysis', 'night']; // the order in which they are made

export const newNode = (id, type, x = 0, y = 0, values = {}) => ({
  id, type, x, y, values: { ...Object.fromEntries(TYPES[type].fields.map(([name, , , first]) => [name, first])), ...values },
});
export const nodeOf = (graph, id) => graph.nodes.find((n) => n.id === id);
const before = (graph, id) => nodeOf(graph, graph.wires.find((w) => w.to === id)?.from);
const after = (graph, id) => graph.wires.filter((w) => w.from === id).map((w) => nodeOf(graph, w.to));
// The graph as it is drawn, with the nodes that are switched off in it. Everything else looks past them, as if they were not there.
export const wired = (graph) => ({ ...graph, asWired: true });
// Who decides whether something is posted cannot be switched off: the apps behind it would no longer wait for the owner.
export const canRest = (type) => Boolean(TYPES[type].takes) && !['check', 'posting', 'schedule'].includes(type);
export function isOff(graph, n) {
  if (!n?.off || graph.asWired || !canRest(n.type)) return false;
  let from = before(graph, n.id); while (from && isOff(graph, from)) from = before(graph, from.id);
  return after(graph, n.id).every((k) => from && TYPES[k.type].takes?.includes(TYPES[from.type].out)); // what follows has to fit without it
}
export const parentOf = (graph, id) => { let n = before(graph, id); while (n && isOff(graph, n)) n = before(graph, n.id); return n; };
// only: the ids of a trial of one node; the rest of the board is left alone.
export const childrenOf = (graph, id) => {
  const list = after(graph, id).flatMap((k) => (isOff(graph, k) ? childrenOf(graph, k.id) : [k]));
  return graph.only && !graph.asWired && TYPES[nodeOf(graph, id)?.type]?.out !== 'idea' ? list.filter((k) => graph.only.includes(k.id)) : list;
};
export const ancestors = (graph, id) => {
  const list = [];
  for (let n = parentOf(graph, id); n && !list.includes(n); n = parentOf(graph, n.id)) list.push(n);
  return list;
};

// The Export whose video comes to this node, whatever stands between them.
export const filmNode = (graph, id) => ancestors(graph, id).find((n) => ['flop', 'finish', 'export'].includes(n.type));
// The Scheduler (and the Posting bot of older boards) before an app: they decide for all of the apps behind them.
export const gatesOf = (graph, id) => ancestors(graph, id).filter((n) => ['posting', 'schedule'].includes(n.type));
// Whether this app gets the video without the OK of the owner.
export function goesAlone(graph, node) {
  if (!TYPES[node.type].posts || !node.values.when) return false;
  const gates = gatesOf(graph, node.id); return (gates.length ? gates : [node]).every((n) => n.values.when === 'now');
}

// Why a wire is not possible; empty when it is.
export function refusal(graph, from, to) {
  graph = wired(graph);
  const [a, b] = [nodeOf(graph, from), nodeOf(graph, to)];
  if (!a || !b || a === b) return 'Pumili ng ibang node.';
  if (!TYPES[b.type].takes) return `Simula ang ${TYPES[b.type].name}, kaya walang papasok dito.`;
  if (!TYPES[a.type].out) return `Dulo na ang ${TYPES[a.type].name}.`;
  if (b.type === 'trend' && a.type !== 'calendar') return 'Kalendaryo lang ang puwedeng ikabit bago ang Trend research.';
  if (!TYPES[b.type].takes.includes(TYPES[a.type].out)) return `Hindi puwedeng ikabit ang ${TYPES[a.type].name} sa ${TYPES[b.type].name}.`;
  if (b.type === 'live' && a.type !== 'files') return 'Sa Video ko lang puwedeng ikabit ang Live editor bots.'; // they start from the files themselves
  if (ancestors(graph, from).includes(b)) return 'Iikot lang ang linya. Ikabit sa kasunod na node.';
  return '';
}
// One wire goes into a node, any number may leave it.
export function connect(graph, from, to) {
  const why = refusal(graph, from, to);
  if (why) throw new Error(why);
  graph.wires = [...graph.wires.filter((w) => w.to !== to), { from, to }];
}
export function removeNode(graph, id) {
  const before = parentOf(wired(graph), id);
  const after = childrenOf(wired(graph), id);
  graph.nodes = graph.nodes.filter((n) => n.id !== id);
  graph.wires = graph.wires.filter((w) => w.from !== id && w.to !== id);
  if (before) for (const next of after) if (!refusal(graph, before.id, next.id)) connect(graph, before.id, next.id); // close the gap
}

// Has everything it needs, up to a node that starts the line.
// Whether a voice of Google is asked for by itself, without anybody who records.
export const speaksGoogle = (graph) => graph.nodes.some((n) => isReady(graph, n) && (['tts', 'dub', 'cast'].includes(n.type) || (n.type === 'narrator' && !['phone', 'eleven'].includes(n.values.who)) || (n.type === 'voice' && !['ako', 'hannah', 'troy'].includes(n.values.who))));
// Can a node of this type stand at the beginning? may: with something before it or without.
export const starts = (type) => !TYPES[type].takes || Boolean(TYPES[type].may);
export const isReady = (graph, node) => !isOff(graph, node) && (!graph.only || graph.only.includes(node.id)) && starts([node, ...ancestors(graph, node.id)].at(-1).type);

const hasWords = (types) => ['captions', 'toon', 'live', 'smart'].some((t) => types.includes(t));
// What has to be repaired before a run: [{ id, text }]. Loose nodes are no problem, they are left out.
export function problems(graph) {
  const ready = graph.nodes.filter((n) => isReady(graph, n));
  if (!graph.only && !ready.some((n) => TYPES[n.type].ends)) return [{ id: '', text: 'Wala pang matatapos. Ikabit ang Export, Thumbnail o Title sa dulo.' }];
  return ready.flatMap((n) => {
    const line = ancestors(graph, n.id);
    const before = line.map((a) => a.type);
    const worded = hasWords(before) || line.some((a) => a.type === 'dub' && a.values.captions); // what is read aloud becomes captions
    if (n.type === 'dub' && !n.values.text.trim() && !hasWords(before)) return [{ id: n.id, text: 'Isulat ang sasabihin, o maglagay ng Captions bago ang Text to speech.' }];
    if (n.type === 'idea' && !n.values.topic.trim() && childrenOf(graph, n.id).length) return [{ id: n.id, text: 'Isulat muna ang ideya.' }];
    if (n.type === 'speech' && !before.some((t) => ['voice', 'myvoice', 'tts', 'narrator', 'cast'].includes(t))) return [{ id: n.id, text: 'Ikabit ang Speed speech pagkatapos ng Boses, Text to speech o Gayahin ang boses, para may babaguhing boses.' }];
    if (n.type === 'claude' && !n.values.where.trim()) return [{ id: n.id, text: 'Isulat kung saan ipo-post ni Claude.' }];
    if (n.type === 'revise' && !n.values.wish.trim()) return [{ id: n.id, text: 'Isulat muna ang gusto mong baguhin.' }];
    if (n.type === 'custom') { const why = flowProblem(parseFlow(n.values.flow)); if (why) return [{ id: n.id, text: n.values.flow ? why : 'Pumili muna ng sariling node. Gumagawa nito sa Live editor, sa tab na Nodes.' }]; }
    if (n.type === 'brand' && !n.values.name.trim() && !n.values.logo) return [{ id: n.id, text: 'Isulat ang pangalan o pumili ng logo.' }];
    if (n.type === 'clean' && n.values.what !== 'voice' && !worded) return [{ id: n.id, text: 'Maglagay ng Captions bago takpan ang mura.' }];
    if (TYPES[n.type].words && !worded) return [{ id: n.id, text: `Maglagay ng Captions bago ang ${TYPES[n.type].name}.` }];
    return [];
  });
}

// The nodes after this one: first the ends in their order, then the lines that go on.
export const nextOf = (graph, id) => {
  const all = childrenOf(graph, id);
  return { ends: ENDS.flatMap((type) => all.filter((n) => n.type === type)), lines: all.filter((n) => !TYPES[n.type].ends) };
};

// Everything that decides what comes out of a node, to know if an earlier result can be used again.
export const signOf = (graph, node) => JSON.stringify([node, ...ancestors(graph, node.id)].map((n) => [n.type, n.type === 'idea' ? { topic: n.values.topic } : n.type === 'prompt' ? { ...n.values, use: undefined, fresh: undefined } : n.type === 'script' && !n.values.content ? { ...n.values, content: undefined } : n.type === 'calendar' ? {} : n.type === 'toon' ? { ...n.values, first: undefined, jolt: undefined } : n.values])); // the first shot and the jolts are laid over the scenes later, so the scenes stay

// In which rows columns of these widths and heights are seen the largest, in a room of so many points: the number of columns of every row. Fewer rows when it makes no difference.
export const ROWS = 84; export const LARGEST = 1.2; // on a large screen the nodes are larger too
export function rowsFor(sizes, room, gap = 88) {
  const all = sizes.length; let best = { scale: 0, rows: [all] };
  for (let most = all; most >= 1; most--) {
    const rows = []; for (let i = 0; i < all; i += most) rows.push(Math.min(most, all - i)); let i = 0; let wide = 0; let high = -ROWS;
    for (const n of rows) { const row = sizes.slice(i, i + n); i += n; wide = Math.max(wide, row.reduce((sum, s) => sum + s.w + gap, -gap)); high += Math.max(...row.map((s) => s.h)) + ROWS; }
    const scale = Math.min(LARGEST, room.w / (wide + (rows.length > 1 ? 96 : 0)), room.h / high); /* at the sides the wire to the next row */ if (scale > best.scale + 0.02) best = { scale, rows };
  }
  return best.rows;
}
// Places the nodes by how far they are from the start. size(id): { w, h }; wide: from left to right, otherwise from top to bottom. room: { w, h }, what is seen of the board: a long line goes on in a new row, so that the whole of it is seen.
export function arrange(graph, size, wide, room = null) {
  graph = wired(graph);
  const gap = { along: wide ? 88 : 62, across: wide ? 26 : 22 };
  const ranks = [];
  const visit = (n) => {
    (ranks[ancestors(graph, n.id).length] ??= []).push(n);
    const { ends, lines } = nextOf(graph, n.id);
    [...lines, ...ends].forEach(visit);
  };
  graph.nodes.filter((n) => !parentOf(graph, n.id)).forEach(visit);
  if (wide && room) {
    const columns = ranks.filter(Boolean); const sizes = columns.map((rank) => ({ w: Math.max(...rank.map((n) => size(n.id).w)), h: rank.reduce((sum, n) => sum + size(n.id).h + gap.across, -gap.across) })); let i = 0; let top = 0;
    for (const many of rowsFor(sizes, room, gap.along)) { let x = 0; let high = 0; for (let k = 0; k < many; k++, i++) { let y = top; for (const n of columns[i]) { Object.assign(n, { x, y }); y += size(n.id).h + gap.across; } x += sizes[i].w + gap.along; high = Math.max(high, sizes[i].h); } top += high + ROWS; }
    return;
  }
  let along = 0;
  for (const rank of ranks) {
    let across = 0;
    let deep = 0;
    for (const n of rank) {
      const { w, h } = size(n.id);
      Object.assign(n, wide ? { x: along, y: across } : { x: across, y: along });
      across += (wide ? h : w) + gap.across;
      deep = Math.max(deep, wide ? w : h);
    }
    along += deep + gap.along;
  }
}

export const chain = (list, wires) => ({ nodes: list.map(([type, values], i) => newNode(`n${i + 1}`, type, 0, 0, values)), wires: wires.map(([a, b]) => ({ from: `n${a}`, to: `n${b}` })) });
// Everything at once, from a video to the posts. apps: names of nodes that post by themselves; claude: where Claude has to post, in words.
// look: the owner sees the video before it is posted. short: a second, upright video with the best part.
export function planAll({ style = 'auto', shape = 'original', wish = '', caption = '', apps = [], claude = '', look = false, short = '' } = {}) {
  const list = [['files', { caption }], ['live', { style, shape }]];
  const wires = [[1, 2]];
  const add = (type, from, values) => { list.push([type, values]); wires.push([from, list.length]); return list.length; };
  const at = wish.trim() ? add('revise', 2, { wish: wish.trim() }) : 2;
  add('thumb', at);
  add('post', at);
  const film = add('export', at);
  if (apps.length || claude) { // the Manager looks at it, the Posting bot sends it
    const when = look ? 'ask' : 'now';
    const poster = add('schedule', add('check', add('flop', film)), { when, hour: 'now' }); // watched for what makes people leave, before the Manager
    for (const app of apps) add(app, poster, { when });
    if (claude) add('claude', poster, { where: claude, when });
  }
  if (short) {
    const clip = add('export', add('shape', add('short', at, { seconds: short }), { shape: '9:16' }));
    for (const app of apps) add(app, clip, { when: 'ask' }); // never two posts by themselves
  }
  return chain(list, wires);
}
// The sensible order of the steps in one line.
export const ORDER = ['calendar', 'trend', 'prompt', 'idea', 'research', 'script', 'voice', 'myvoice', 'tts', 'narrator', 'cast', 'speech', 'files', 'live', 'toon', 'cut', 'captions', 'clean', 'translate', 'short', 'best', 'director', 'dub', 'smart', 'styleedit', 'podcast', 'vlog', 'effects', 'broll', 'broll3d', 'slowmo', 'timefx', 'depth3d', 'hdclear', 'sfx', 'music', 'colour', 'fit', 'host3d', 'camera', 'opening', 'hook3', 'jolt', 'cta', 'series', 'calm', 'viral', 'loop', 'title3d', 'soundfx', 'revise', 'custom', 'shape', 'brand', ...ENDS];
export const CHECK = 'Itama ang mga maling spelling sa captions'; // may find nothing to change
// Gives every bot of the office its place on the main line, the one that ends in the first Export. What is there already stays as it is.
// skip: types to leave out. Returns the types that were added.
export function wholeOffice(graph, skip = []) {
  const rank = (type) => ORDER.indexOf(type);
  const added = [];
  const add = (type, from, values) => {
    let i = 1;
    while (nodeOf(graph, `n${i}`)) i++;
    const node = newNode(`n${i}`, type, 0, 0, values);
    graph.nodes.push(node);
    connect(graph, from.id, node.id);
    added.push(type);
    return node;
  };
  const deep = (n) => ancestors(graph, n.id).length;
  const ready = graph.nodes.filter((n) => isReady(graph, n));
  let film = ready.find((n) => n.type === 'export');
  if (!film) {
    const last = ready.filter((n) => TYPES.export.takes.includes(TYPES[n.type].out)).reduce((a, b) => (a && deep(a) >= deep(b) ? a : b), null);
    if (!last) return added;
    film = add('export', last);
  }
  const line = () => [...ancestors(graph, film.id).reverse(), film];
  const has = line().map((n) => n.type);
  const live = has.includes('live'); // its nine bots do these themselves
  const wanted = [['research'], ['cut'], ['captions'], ['translate', { how: 'both' }], ['effects'], ['broll'], ['sfx'], ['music'], ['revise', { wish: CHECK }]]
    .filter(([type]) => !has.includes(type) && !skip.includes(type) && !(live && ['cut', 'captions', 'effects', 'sfx', 'music'].includes(type)) && !(type === 'cut' && has.includes('toon')) && !(type === 'research' && !has.includes('script')));
  for (const [type, values] of wanted) {
    const now = line();
    const from = now.findLastIndex((n, i) => i < now.length - 1 && TYPES[type].takes.includes(TYPES[n.type].out) && rank(n.type) <= rank(type));
    const at = from < 0 ? now.findIndex((n) => TYPES[type].takes.includes(TYPES[n.type].out)) : from;
    if (at < 0) continue;
    const later = childrenOf(graph, now[at].id).filter((n) => n === now[at + 1] || (now[at + 1] === film && TYPES[n.type].ends)); // the title and thumbnail stay beside the Export
    const node = add(type, now[at], values);
    for (const n of later) connect(graph, node.id, n.id);
  }
  const last = parentOf(graph, film.id);
  const missing = (type) => !skip.includes(type) && !graph.nodes.some((n) => n.type === type);
  for (const type of ['thumb', 'post', 'seo', 'tags', 'describe', 'firstcomment', 'ads']) if (missing(type)) { const made = add(type, last); if (['seo', 'tags', 'describe', 'firstcomment'].includes(type)) made.small = true; }
  // The Manager and the Posting bot stand between the video and the apps. Apps that do not all wait, or all go by themselves, stay where they are.
  const apps = childrenOf(graph, film.id).filter((n) => TYPES[n.type].posts);
  const alone = apps.filter((n) => goesAlone(graph, n)).length;
  let poster = film;
  if (missing('check') && missing('posting') && missing('schedule') && (!alone || alone === apps.filter((n) => n.values.when).length)) {
    poster = add('schedule', add('check', film), { when: alone ? 'now' : 'ask', ...(alone && { hour: 'now' }) });
    for (const n of apps) connect(graph, poster.id, n.id);
  } else poster = graph.nodes.find((n) => ['schedule', 'posting'].includes(n.type) && filmNode(graph, n.id) === film && n.values.when === 'ask') || film;
  if (missing('claude')) add('claude', poster.values.when === 'now' ? film : poster, { where: 'YouTube' }); // nothing that was added here posts by itself
  for (const [type, values] of [['comment'], ['dm'], ['analysis'], ['night']]) {
    const made = missing(type) && add(type, film, values);
    if (made && TYPES[type].office) made.small = true; // folded, so that the rest stays easy to see
  }
  if (missing('short')) add('export', add('shape', add('short', last), { shape: '9:16' }));
  return added;
}
// After the Export comes the Live editor, then Fix my flop, then the Manager check, and only then what posts. What is there already is put in its place, what is missing is added.
// Returns the ids of what is new. When nothing on the board posts or checks, it stays as it is, unless always is given.
export function tieEnd(graph, always = false) {
  const film = graph.nodes.find((n) => n.type === 'export' && isReady(graph, n) && !ancestors(graph, n.id).some((a) => a.type === 'short'));
  if (!film) return [];
  const loose = (n) => !starts(n.type) && !parentOf(graph, n.id);
  const mine = (n) => loose(n) || filmNode(graph, n.id) === film || ancestors(graph, n.id).includes(film);
  const sends = (n) => ['posting', 'schedule'].includes(n.type) || (TYPES[n.type].posts && !gatesOf(graph, n.id).length);
  if (!always && !graph.nodes.some((n) => mine(n) && (sends(n) || ['finish', 'flop', 'check'].includes(n.type)))) return [];
  const made = [];
  const put = (type, after, follows) => {
    let node = graph.nodes.find((n) => n.type === type && mine(n));
    if (!node) { let i = 1; while (nodeOf(graph, `n${i}`)) i++; node = newNode(`n${i}`, type, after.x + 380, after.y); graph.nodes.push(node); made.push(node.id); }
    const before = parentOf(graph, node.id);
    if (before && before !== after) for (const n of childrenOf(graph, node.id)) if (!refusal(graph, before.id, n.id)) connect(graph, before.id, n.id); // it moves, what followed it stays
    if (before !== after) { graph.wires = graph.wires.filter((w) => w.to !== node.id); connect(graph, after.id, node.id); }
    for (const n of childrenOf(graph, after.id)) if (n !== node && follows(n) && !refusal(graph, node.id, n.id)) connect(graph, node.id, n.id);
    return node;
  };
  const finish = put('finish', film, () => true);
  const flop = put('flop', finish, () => true); // what followed the Live editor follows the scan of the flops
  const check = put('check', flop, sends);
  // One Scheduler stands between the Manager and the apps; the Posting bot of older boards becomes one.
  const apps = graph.nodes.filter((n) => TYPES[n.type].posts && mine(n)); const alone = apps.some((n) => goesAlone(graph, n)); const bot = graph.nodes.find((n) => n.type === 'posting' && mine(n)); let gate = graph.nodes.find((n) => n.type === 'schedule' && mine(n)); const empty = !gate || !childrenOf(graph, gate.id).length;
  if (bot && !gate) { gate = Object.assign(bot, { type: 'schedule', values: { ...newNode('', 'schedule').values, when: bot.values.when, hour: 'now' } }); } else if (bot) { gate.values.when = bot.values.when; graph.wires = graph.wires.filter((w) => w.to !== gate.id); for (const n of childrenOf(graph, bot.id)) connect(graph, gate.id, n.id); graph.nodes = graph.nodes.filter((n) => n !== bot); graph.wires = graph.wires.filter((w) => w.from !== bot.id && w.to !== bot.id); }
  if (gate || apps.length || always) { const had = Boolean(gate); const now = put('schedule', check, (n) => TYPES[n.type].posts); for (const n of apps) if (loose(n)) connect(graph, now.id, n.id); if (empty && !bot && alone) Object.assign(now.values, { when: 'now' }, !had && { hour: 'now' }); }
  return made;
}
const WRITERS = ['post', 'seo', 'tags', 'describe', 'hooks', 'chapters', 'firstcomment', 'repurpose', 'subtitle', 'ads'];
const folded = (list, wires) => { const graph = chain(list, wires); for (const n of graph.nodes) if (WRITERS.includes(n.type)) n.small = true; return graph; }; // many ends stay easy to see
const office = (list) => { const graph = chain(list, list.slice(1).map((_, i) => [i + 1, i + 2])); wholeOffice(graph); return graph; };
// What can stand between a node and those that follow it.
export const between = (graph, from, to) => Object.keys(TYPES).filter((type) => TYPES[type].out && TYPES[type].takes?.includes(TYPES[from.type].out) && to.every((k) => TYPES[k.type].takes?.includes(TYPES[type].out)) && !['live', 'finish', 'flop', 'check', 'posting', 'schedule', 'export'].includes(type) && (type !== 'trend' || from.type === 'calendar') && !to.some((k) => ['trend', 'live'].includes(k.type)));
export function insert(graph, node, from, to) { graph.nodes.push(node); connect(graph, from.id, node.id); for (const k of to) connect(graph, node.id, k.id); }
// Several nodes that are added together, behind one name. from: the node they are tied to when it gives a video.
export const PACKS = {
  fb: { name: 'Facebook automation', about: 'Tinitingnan ng Manager, ipo-post sa Page mo, at sinasagot ang mga comment at chat', group: 'Auto post', needs: 'video', list: [['check'], ['schedule', { when: 'ask', hour: 'now' }], ['facebook'], ['comment'], ['dm']], wires: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5]] },
};
// Adds a pack after a node (or loose). Returns the ids of the new nodes.
export function addPack(graph, id, from = '') {
  const pack = PACKS[id];
  const ids = [from];
  for (const [type, values] of pack.list) { let i = 1; while (nodeOf(graph, `n${i}`)) i++; graph.nodes.push(newNode(`n${i}`, type, 0, 0, values)); ids.push(`n${i}`); }
  for (const [a, b] of pack.wires) if (ids[a] && !refusal(graph, ids[a], ids[b])) connect(graph, ids[a], ids[b]);
  return ids.slice(1);
}
const STORY = [['idea'], ['script', { seconds: '45', way: 'twist' }], ['voice', { who: 'puck' }], ['speech', { speed: '110', hard: '35' }], ['toon', { style: 'cine' }], ['styleedit', { style: 'jarvis' }], ['cta'], ['thumb'], ['post'], ['export']];
const LINE = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 9], [7, 10]];
// From nothing to the post, on one line, with what hangs under it. last: the nodes of the posting.
function channel(line, ends, apps) { // after the Export the Live editor goes over it once more, and then it is posted by itself, as the owner asked
  const n = line.length; const list = [...line, ...ends, ['export'], ['finish', { cta: apps === YT ? 'subscribe' : 'follow' }], ['flop'], ['check'], ['schedule', { when: 'now', hour: 'now' }], ...apps]; const film = n + ends.length + 1; const at = film + 4;
  return folded(list, [...line.slice(1).map((_, i) => [i + 1, i + 2]), ...ends.map((_, i) => [n, n + 1 + i]), [n, film], [film, film + 1], [film + 1, film + 2], [film + 2, film + 3], [film + 3, at], ...apps.map((_, i) => [at, at + 1 + i])]);
}
const YT = [['youtube']]; const FB = [['facebook'], ['comment'], ['dm']];
const PINOY = [['prompt', { content: 'aidrama', drama: 'pinoy' }], ['script', { content: 'aidrama', seconds: '60' }], ['cast', { narrator: 'charon' }], ['speech', { speed: '100', hard: '0' }], ['toon', { show: 'ai', style: 'pinoy' }], ['styleedit', { style: 'pinoy' }]];
const REAL = (content, seconds, shape, style, voice) => [['prompt', { content }], ['script', { content, seconds }], ['tts', { voice }], ['speech', { speed: '105', hard: '20' }], ['toon', { show: 'tao', shape }], ['styleedit', { style }]];
const SEO_YT = [['thumb'], ['post'], ['seo', { platform: 'youtube' }], ['tags'], ['describe'], ['firstcomment']]; const SEO_LONG = [['thumb'], ['post'], ['seo', { platform: 'youtube' }], ['tags'], ['describe', { long: 'long' }], ['chapters'], ['subtitle']]; const SEO_FB = [['thumb'], ['post'], ['seo', { platform: 'facebook' }], ['hooks']];
// The arrangements for a channel or a Page, by where they go.
// The first two groups run by themselves in the cloud: nothing in them needs a key that is only on the device. DAILY tells the page to point at the Automation.
const ALONE = (content, seconds, style, { voice = '', shape = '9:16', way = '', start = ['prompt', { content }] } = {}) => [start, ['script', { content, seconds, way, to: voice ? 'en' : 'tl' }], ...(voice ? [['voice', { who: voice }], ['speech', { speed: '105', hard: '20' }]] : []), ['toon', { style, shape }], ['styleedit', { style: ['piksel', 'bloke', 'komiks'].includes(style) ? style : 'jarvis' }]];
export const CHANNELS = {
  'Kusa araw-araw sa YouTube (kahit patay ang PC)': {
    ytkuwento: ['Kuwentong 3D piksel, captions at musika, Tagalog, 45s', () => channel([...ALONE('comedy', '45', 'piksel', { way: 'twist' }), ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ytbalita: ['Uso ngayon, komiks, captions at musika, Tagalog, 45s', () => channel([...ALONE('news', '45', 'komiks', { start: ['trend', { angle: 'paliwanag' }] }), ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ytfacts: ['Surprising facts, 3D bloke, may boses na lalaki, English, 60s', () => channel([...ALONE('docu', '60', 'bloke', { voice: 'troy' }), ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ythaba: ['Mas mahaba at pahalang: 3 minuto, may boses na babae, English', () => channel([...ALONE('docu', '180', 'bloke', { voice: 'hannah', shape: '16:9' }), ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
  },
  'Kusa araw-araw sa Facebook (kahit patay ang PC)': {
    fbkuwento: ['Kuwentong pampamilya, komiks, captions at musika, Tagalog, 45s', () => channel([...ALONE('family', '45', 'komiks'), ['cta', { what: 'follow' }]], SEO_FB, FB)],
    fbpayo: ['Tips araw-araw, 3D bloke, captions at musika, Tagalog, 30s', () => channel([...ALONE('tips', '30', 'bloke'), ['cta', { what: 'share' }]], SEO_FB, FB)],
    fblakas: ['Motivational, 3D bloke, may boses na lalaki, English, 45s', () => channel([...ALONE('motivation', '45', 'bloke', { voice: 'troy' }), ['cta', { what: 'share' }]], SEO_FB, FB)],
  },
  'YouTube Shorts na may tao o AI larawan (sa Simulan)': {
    ytdrama: ['Pinoy drama na parang sine, 60s', () => channel([...PINOY, ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ytalam: ['Alam mo ba? Tunay na tao, 60s', () => channel([...REAL('docu', '60', '9:16', 'hype', 'alnilam'), ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ytkilabot: ['Katatakutan, AI larawan, 60s', () => channel([['prompt', { content: 'horror' }], ['script', { content: 'horror', seconds: '60' }], ['tts', { voice: 'enceladus', mood: 'kilabot' }], ['toon', { show: 'ai', style: 'hyper' }], ['styleedit', { style: 'hyper' }], ['sfx', { mood: 'suspense', much: '0.5' }], ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
    ytuso: ['Uso ngayon, tunay na tao, 45s', () => channel([['trend', { angle: 'paliwanag' }], ['script', { content: 'news', seconds: '45' }], ['tts', { voice: 'charon', mood: 'balita' }], ['toon', { show: 'tao' }], ['styleedit', { style: 'balita' }], ['cta', { what: 'subscribe' }]], SEO_YT, YT)],
  },
  'YouTube long content, pahalang (sa Simulan)': {
    longdocu: ['Dokumentaryo, tunay na tao, 10 minuto', () => channel([...REAL('docu', '600', '16:9', 'balita', 'rasalgethi'), ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
    longkasay: ['Kasaysayan, AI larawan, 10 minuto', () => channel([['prompt', { content: 'history' }], ['script', { content: 'history', seconds: '600' }], ['tts', { voice: 'sadaltager' }], ['toon', { show: 'ai', style: 'hyper', shape: '16:9' }], ['styleedit', { style: 'hyper' }], ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
    longdrama: ['Pinoy drama na parang sine, 10 minuto', () => channel([...PINOY.map(([t, v]) => [t, t === 'script' ? { ...v, seconds: '600' } : t === 'toon' ? { ...v, shape: '16:9' } : v]), ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
    longtakot: ['Kuwentong katatakutan, 30 minuto', () => channel([['prompt', { content: 'horror' }], ['script', { content: 'horror', seconds: '1800' }], ['tts', { voice: 'enceladus', mood: 'kilabot' }], ['toon', { show: 'ai', style: 'hyper', shape: '16:9' }], ['styleedit', { style: 'hyper' }], ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
    longtips: ['Tips at tutorial, tunay na tao, 5 minuto', () => channel([...REAL('tips', '300', '16:9', 'guro', 'achird'), ['cta', { what: 'subscribe' }]], SEO_LONG, YT)],
  },
  'Facebook Page na may tao o sariling video (sa Simulan)': {
    fbdrama: ['Pinoy drama na parang sine, 60s', () => channel([...PINOY, ['cta', { what: 'follow' }]], SEO_FB, FB)],
    fbtips: ['Tips sa buhay, tunay na tao, 45s', () => channel([...REAL('tips', '45', '9:16', 'vlog', 'aoede'), ['cta', { what: 'share' }]], SEO_FB, FB)],
    fbhugot: ['Motivational, tunay na tao, 30s', () => channel([...REAL('motivation', '30', '9:16', 'drama', 'algieba'), ['cta', { what: 'share' }]], SEO_FB, FB)],
    fbtawa: ['Nakakatawang video ko: susuriin, lalagyan ng tunog', () => channel([['files'], ['smart'], ['cta', { what: 'comment' }]], SEO_FB, FB)],
    fbbenta: ['Pang-benta: video o litrato ng produkto ko', () => channel([['files'], ['smart', { kind: 'product' }], ['cta', { what: 'comment', own: 'I-message na kami' }]], [...SEO_FB, ['ads']], FB)],
  },
};
export const DAILY = Object.entries(CHANNELS).filter(([name]) => name.startsWith('Kusa')).flatMap(([, list]) => Object.keys(list));
export const EXAMPLES = {
  ...Object.assign({}, ...Object.values(CHANNELS)),
  suri: ['Upload lang: susuriin ng AI, tapos ie-edit', () => chain([['files'], ['smart'], ['cta'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [3, 5], [3, 6]])],
  serye: ['Misteryo na serye: hook, pasabog sa gitna, bilang ng episode, umiikot na dulo', () => chain([['idea'], ['script', { seconds: '30', to: 'en', content: 'mystery', way: 'twist' }], ['voice', { who: 'troy' }], ['toon', { style: 'komiks', angle: 'sinematik', light: 'dilim' }], ['effects'], ['music', { track: 'suspense' }], ['opening'], ['jolt'], ['series', { name: 'Case files', next: 'To be continued…' }], ['loop'], ['thumb'], ['post', { to: 'en' }], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [10, 12], [10, 13]])],
  gflow: ['Google Flow: AI video sa bawat eksena, may narrator at captions', () => chain([['idea'], ['script', { seconds: '30', way: 'twist' }], ['tts', { voice: 'alnilam', mood: 'matigas' }], ['speech'], ['toon', { show: 'flow' }], ['styleedit', { style: 'hyper' }], ['cta'], ['thumb', { how: 'frame' }], ['post'], ['export']], LINE)],
  tunaytao: ['Tunay na tao: totoong video sa bawat eksena, may narrator', () => chain([['idea'], ['script', { seconds: '60' }], ['tts', { voice: 'alnilam' }], ['speech', { speed: '105', hard: '20' }], ['toon', { show: 'tao' }], ['styleedit', { style: 'vlog' }], ['cta'], ['thumb', { how: 'frame' }], ['post'], ['export']], LINE)],
  awtomatik: ['Automated prompt: AI ang mag-iisip ng lahat, may boses ang bawat tauhan', () => chain([['prompt', { content: 'aidrama' }], ['script', { seconds: '60', content: 'aidrama' }], ['cast'], ['speech', { speed: '105', hard: '0' }], ['toon', { style: 'cine' }], ['styleedit', { style: 'jarvis' }], ['cta'], ['thumb'], ['post'], ['export']], LINE)],
  ...Object.fromEntries(DRAMA_NAMES.map(([id, name]) => [id, [`${name}: mula ideya hanggang video`, () => chain([['idea'], ['script', { seconds: '60', content: 'aidrama' }], ['cast', { narrator: id === 'cdrama' ? 'alnilam' : 'kore' }], ['speech', { speed: id === 'cdrama' ? '115' : '100', hard: '0' }], ['toon', { style: id }], ['styleedit', { style: id }], ['cta'], ['thumb'], ['post'], ['export']], LINE)]])),
  katatawanan: ['Katatawanan: kusang sound effects sa video ko', () => chain([['files'], ['cut'], ['captions'], ['sfx', { mood: 'nakakatawa' }], ['music', { track: 'nakakatawa' }], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  hightech: ['High tech: 3D B-roll at 3D na pamagat sa video ko', () => chain([['files'], ['captions'], ['broll3d'], ['music'], ['title3d'], ['soundfx'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [6, 9]])],
  aksiyon: ['Aksiyon: slow motion, bakas ng galaw at musika', () => chain([['files'], ['slowmo'], ['timefx', { which: 'last' }], ['music'], ['title3d', { text: 'Panoorin mo ito', look: 'pula', move: 'bagsak' }], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]])],
  litrato: ['Mga litrato ko, gawing 3D na video', () => chain([['files'], ['depth3d'], ['music'], ['title3d', { text: 'Mga alaala' }], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5]])],
  tagapagsalita: ['May 3D na tagapagsalita sa sulok', () => chain([['files'], ['captions'], ['host3d'], ['cta'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7]])],
  master: ['Master prompt: 60 segundong kuwento, palitan lang ang laman', () => chain([['idea', { topic: 'Kuwento: Si Mang Isko, magsasaka sa bukid. Kakaibang ginawa niya: nag-alaga ng 300 pato sa gitna ng palayan. Pinagtawanan siya ng mga kapitbahay. Lumala pa: nasira ang bakod at nagkalat ang mga pato. Biglang nagbago nang dumagsa ang mga kuhol sa buong baryo. Tama pala siya dahil kinain ng mga pato ang kuhol. Wakas: ang tumawa ang unang umutang ng pato.\nAyos: eksena 1 hook, 2-3 tawanan, 4-5 lumala, 6-7 pagbabago, 8-9 patunay, 10 twist. Bawat eksena ay may ibang lugar at kilos.' }], ['script', { seconds: '60', way: 'twist' }], ['tts', { voice: 'alnilam', mood: 'matigas' }], ['speech'], ['toon', { style: 'piksel' }], ['styleedit', { style: 'piksel' }], ['cta'], ['thumb'], ['post'], ['export']], LINE)],
  piksel: ['3D piksel na kuwento: gaya ng reference ko', () => chain([['idea'], ['script', { seconds: '30', way: 'twist' }], ['tts', { voice: 'alnilam', mood: 'matigas' }], ['speech'], ['toon', { style: 'piksel' }], ['styleedit', { style: 'piksel' }], ['cta'], ['thumb'], ['post'], ['export']], LINE)],
  bloke: ['3D bloke na kuwento: gaya ng reference ko', () => chain([['idea'], ['script', { seconds: '30', way: 'twist' }], ['tts', { voice: 'alnilam', mood: 'matigas' }], ['speech'], ['toon', { style: 'bloke' }], ['styleedit', { style: 'bloke' }], ['cta'], ['thumb'], ['post'], ['export']], LINE)],
  komiks: ['Komiks na kuwento: gaya ng reference ko', () => chain([['idea'], ['script', { seconds: '45', way: 'twist' }], ['tts', { voice: 'alnilam', mood: 'matigas' }], ['speech'], ['toon', { style: 'komiks' }], ['styleedit', { style: 'komiks' }], ['cta'], ['thumb'], ['post'], ['export']], LINE)],
  jarvis: ['Kuwentista (Jarvis): kuwentong may twist', () => chain(STORY, LINE)],
  basa: ['Text to speech: sarili kong salita, may animation', () => chain([['idea'], ['tts'], ['speech', { speed: '110', hard: '35' }], ['toon', { style: 'cine' }], ['styleedit', { style: 'jarvis' }], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  kuwentista: ['Narrator: si Ate Ganda, Juan o Pepe ang magkukuwento', () => chain([['idea'], ['script', { seconds: '60', way: 'twist' }], ['narrator'], ['toon', { style: 'piksel' }], ['styleedit', { style: 'piksel' }], ['cta'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  usapan: ['Usapan ng dalawang boses (podcast)', () => chain([['idea'], ['script', { way: 'podcast', seconds: '60' }], ['tts', { voice: 'charon', second: 'aoede' }], ['speech', { speed: '105', hard: '20' }], ['toon'], ['styleedit', { style: 'podcast' }], ['cta', { what: 'subscribe' }], ['thumb'], ['post'], ['export']], LINE)],
  dub: ['Text to speech sa video ko', () => chain([['files'], ['dub'], ['styleedit', { style: 'vlog' }], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [3, 5], [3, 6]])],
  podcast: ['Podcast mula sa video ko', () => chain([['files'], ['captions'], ['podcast'], ['cta', { what: 'subscribe' }], ['thumb'], ['post'], ['export'], ['short', { seconds: '60' }], ['shape'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7], [3, 8], [8, 9], [9, 10]])],
  vlogger: ['Vlog mula sa video ko', () => chain([['files'], ['captions'], ['vlog'], ['cta'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7]])],
  direktor: ['AI Direktor: ayusin ang video ko', () => chain([['files'], ['captions'], ['best', { seconds: '60' }], ['director'], ['styleedit', { style: 'hype' }], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  facebook: ['Facebook automation: trend hanggang post at sagot', () => { const g = chain([['trend'], ['script', { way: 'twist' }], ['toon', { style: 'cine' }], ['styleedit', { style: 'jarvis' }], ['cta', { what: 'follow' }], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7]]); addPack(g, 'fb', 'n7'); return g; }],
  auto: ['Auto post: edit, check, post', () => planAll({ apps: ['youtube', 'facebook', 'instagram'] })],
  opisina: ['Buong opisina, mula sa ideya', () => office([['idea'], ['script'], ['toon'], ['export']])],
  opisinaVideo: ['Buong opisina, mula sa video ko', () => office([['files'], ['export']])],
  lahat: ['Auto post, pati TikTok sa tulong ni Claude', () => planAll({ apps: ['youtube', 'facebook', 'instagram'], claude: 'TikTok' })],
  seo: ['Video ko, kumpletong post at SEO', () => folded([['files'], ['captions'], ['effects'], ['music'], ['thumb'], ['post'], ['seo'], ['describe'], ['chapters'], ['firstcomment'], ['subtitle'], ['export']], [[1, 2], [2, 3], [3, 4], ...[5, 6, 7, 8, 9, 10, 11, 12].map((n) => [4, n])])],
  kalendaryo: ['Araw-araw na ideya: kalendaryo, uso, video, post', () => chain([['calendar'], ['trend', { angle: 'kuwento' }], ['script', { seconds: '30' }], ['toon', { style: 'komiks' }], ['effects'], ['music'], ['opening'], ['cta', { what: 'subscribe' }], ['viral'], ['thumb'], ['post'], ['tags'], ['describe'], ['firstcomment'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], ...[10, 11, 12, 13, 14, 15].map((n) => [9, n])])],
  uso: ['Trend hanggang upload', () => chain([['trend'], ['script'], ['toon'], ['effects'], ['music'], ['thumb'], ['post'], ['export'], ['youtube'], ['facebook'], ['instagram'], ['tiktok']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8], [8, 9], [8, 10], [8, 11], [8, 12]])],
  ideya: ['Ideya hanggang tapos na video', () => chain([['idea'], ['script'], ['toon'], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  boses: ['Ideya, may boses ko', () => chain([['idea'], ['script'], ['voice'], ['toon'], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [6, 9]])],
  mabilis: ['Kuwento, mabilis at matigas ang narrator', () => chain([['idea'], ['script', { seconds: '45' }], ['voice', { who: 'puck' }], ['speech'], ['toon', { style: 'stick' }], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 9], [7, 10]])],
  gaya: ['Ideya, gagayahin ang boses ko', () => chain([['idea'], ['script'], ['myvoice'], ['toon'], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [6, 9]])],
  akin: ['I-edit ang video ko', () => chain([['files'], ['cut'], ['captions'], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]])],
  shorts: ['Mahabang video, tatlong short', () => chain([['files'], ['captions'], ['short', { rank: '1' }], ['short', { rank: '2' }], ['short', { rank: '3' }], ['effects'], ['effects'], ['effects'], ['shape'], ['shape'], ['shape'], ['export'], ['export'], ['export']],
    [[1, 2], [2, 3], [2, 4], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9], [7, 10], [8, 11], [9, 12], [10, 13], [11, 14]])],
  hugis: ['Isang video, dalawang hugis', () => chain([['files'], ['captions'], ['effects'], ['shape', { shape: '9:16' }], ['export'], ['shape', { shape: '16:9' }], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [3, 6], [6, 7]])],
  wika: ['Isang video, dalawang wika', () => chain([['files'], ['captions'], ['effects'], ['export'], ['translate', { to: 'en' }], ['export']], [[1, 2], [2, 3], [3, 4], [3, 5], [5, 6]])],
};

// A graph from storage; anything that is not usable is left out.
const readJson = (text) => { try { return JSON.parse(text || '[]'); } catch { return []; } };
export function readGraph(saved) {
  if (!Array.isArray(saved?.nodes) || !Array.isArray(saved.wires)) return null;
  const graph = { wide: Boolean(saved.wide), nodes: [], wires: [] };
  for (const n of saved.nodes) {
    if (typeof n?.id !== 'string' || !Object.hasOwn(TYPES, n.type) || nodeOf(graph, n.id)) continue;
    const node = newNode(n.id, n.type, Number(n.x) || 0, Number(n.y) || 0);
    for (const [name, , kind] of TYPES[n.type].fields) {
      const value = String(n.values?.[name] ?? node.values[name]);
      if (kind?.max) { const v = Number(value); if (value && Number.isFinite(v)) node.values[name] = String(Math.min(kind.max, Math.max(kind.min, v))); continue; }
      if (kind === 'sounds') { node.values[name] = /^[\p{L}\d ,?!'’-]{0,400}$/u.test(value) ? value : ''; continue; } // names of sound effects, looked up again where they are used
      if (kind === 'days') { node.values[name] = value.length <= 40000 ? writeDays(readJson(value)) : ''; continue; }
      if (kind === 'flow') { const flow = value.length <= 12000 && parseFlow(value); node.values[name] = flow ? JSON.stringify(flow) : ''; } else if (kind === 'image') { if (LOGO.test(value) && value.length <= 200000) node.values[name] = value; } else if (kind === 'cast') { const chosen = value.length <= 2000 ? readChosen(value) : {}; node.values[name] = Object.keys(chosen).length ? JSON.stringify(chosen) : ''; } else if (kind === 'eleven') node.values[name] = /^[\w-]{10,60}\|[^|\n]{0,60}$/.test(value) ? value : ''; else if (kind === 'tauhan') node.values[name] = tidy(value); else if (kind === 'text' || kind.some(([v]) => v === value)) node.values[name] = value;
    }
    if (n.off === true && canRest(n.type)) node.off = true; // switched off for now
    if (n.small) node.small = true; // folded on the page; no part of the result
    graph.nodes.push(node);
  }
  // The calendar stood behind the research for a day; now it comes first.
  let wires = saved.wires; const turned = wires.find((w) => w && nodeOf(graph, w.from)?.type === 'trend' && nodeOf(graph, w.to)?.type === 'calendar');
  if (turned) { const [t, c] = [nodeOf(graph, turned.from), nodeOf(graph, turned.to)]; wires = wires.map((w) => (w === turned ? { from: c.id, to: t.id } : w?.from === c.id ? { ...w, from: t.id } : w)); [t.x, c.x, t.y, c.y] = [c.x, t.x, c.y, t.y]; }
  for (const w of wires) if (w && !refusal(graph, w.from, w.to)) connect(graph, w.from, w.to);
  return graph.nodes.length ? graph : null;
}

// A plan made by a chat app: a graph with the scenes for its script. Everything is checked, because it comes from outside.
export function readPlan(saved) {
  const graph = readGraph(saved);
  if (!graph) return null;
  const line = (value, most) => (typeof value === 'string' ? value.slice(0, most) : '');
  const scenes = (Array.isArray(saved.scenes) ? saved.scenes : []).slice(0, 12).map((s) => ({
    say: line(s?.say, 300), picture: line(s?.picture, 800), motion: line(s?.motion, 200), ...(s?.find && { find: line(s.find, 60) }), ...(s?.view2 && { view2: line(s.view2, 300) }), ...(Array.isArray(s?.cast) && s.cast.length && { cast: s.cast.slice(0, 3).map((n) => line(n, 40)).filter(Boolean) }),
    set: { place: line(s?.set?.place, 20), layout: line(s?.set?.layout, 20), things: (Array.isArray(s?.set?.things) ? s.set.things : []).slice(0, 3).map((t) => line(t, 20)) },
    ...(Array.isArray(s?.cues) && s.cues.length && { cues: s.cues.slice(0, 5).map((c) => ({ sound: line(c?.sound, 30), on: line(c?.on, 60), loud: line(c?.loud, 8) })).filter((c) => c.sound) }),
    ...(s?.draw && typeof s.draw === 'object' && { draw: cleanDraw(s.draw, s.draw.own === true) }),
  })).filter((s) => s.say);
  const people = (Array.isArray(saved.people) ? saved.people : []).slice(0, 5).map((p) => ({ name: line(p?.name, 40), look: line(p?.look, 400) })).filter((p) => p.name && p.look);
  return { ...graph, scenes, ...(people.length && { people }) };
}

// The words of a post as { title, text }: the other titles that the AI offers are left out. number: which one, when a file has the words of several short clips.
// TAGS and COMMENT: the last lines that the cloud writes, for the search tags and the first comment on YouTube.
export const titlesOf = (all) => String(all || '').trim().split(/\n\s*\n/)[0].split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6);
// The same words with another title in front; the ones that were offered stay.
export function withTitle(all, title) { const [, ...rest] = String(all || '').trim().split(/\n\s*\n/); const t = title.replace(/\s+/g, ' ').trim(); return [[t, ...titlesOf(all).filter((x) => x !== t)].join('\n'), ...rest].join('\n\n'); }
export function splitPost(all, number = 1) {
  const tags = all.match(/^TAGS: (.+)$/m)?.[1].trim(); const comment = all.match(/^COMMENT: (.+)$/m)?.[1].trim(); const words = all.replace(/^(TAGS|COMMENT): .*$/gm, '');
  const shorts = words.split(/^SHORT \d+$/m).map((s) => s.trim()).filter(Boolean);
  const [titles = '', ...rest] = (/^SHORT \d+$/m.test(words) ? shorts[number - 1] || '' : words.trim()).split(/\n\s*\n/);
  return { title: titles.split('\n')[0].trim(), text: rest.slice(0, 2).join('\n\n').trim(), ...(tags && { tags }), ...(comment && { comment }) };
}
