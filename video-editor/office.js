// The office: what every bot has done for the current project, and the posts that are planned.
import { openPhone } from './phone.js';
import { BOTS as WRITERS, EDITOR_BOTS } from './bots.js';
import { JOBS, robot } from './crew.js';
import { canHall } from './hall.js';
import { splitPost, TYPES } from './graph.js';
import { BOT_OF, listen } from './live.js';
import { createLog } from './botlog.js';
import { answerFact, factsFor, readChannel } from './channel-facts.js';
import { leftNow } from './ai-meter.js';
import { createGenerator } from './generator.js';
import { createLogbook } from './logbook.js';
import { createTalk } from './deskchat.js';
import { changePicture, checkPicture, namesOf } from './picture-ask.js';
import { preset } from './mine.js';
import { PLATFORMS, postFor } from './seo.js';
import { askBox, CLAUDE_SAYS, handToClaude, openPublish } from './publish.js';
import { askPicture } from './paid.js';
import { addPost, calendarFile, calendarLink, fieldTime, isDone, loadPosts, savePosts, soon, timeOf } from './schedule.js';
import { createAutoOffice } from './office-auto.js';
import { createAll } from './runall.js';
import { makeRoom } from './projects.js';
import * as store from './store.js';
import { editVideo, onBench, upload } from './studio.js';
import { DOING, EDIT_ORDER, workOn } from './team.js';
import { forget, ownerNotes, remember } from './owner-notes.js';
import { aboutScenes, autoIn, gameIn, orderIn, stepsIn, topicOf, wishesIn } from './orders.js';
import { guess, loadArt } from './art.js';
import { geminiKey } from './gemini.js';
import { putVoice } from './voiceover.js';

const $ = (id) => document.getElementById(id);
for (const [id, key] of Object.entries({ language: 'to', videoTexts: 'to', genLanguage: 'to', videoLook: 'look', videoMusic: 'music', genShape: 'shape', genSeconds: 'seconds', genStyle: 'style', genWho: 'who' })) preset($(id), key); // the choices of the settings page
const make = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
let statusTimer;
function status(message, bad = false) {
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.querySelector('main')).append($('status')); // an open dialog covers the rest of the page
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('status').hidden = true; }, bad ? 12000 : 6000);
}

// Everyone who can finish work here. edits: works on the open video; own: may start without a typed task; go: the words on the button; link: another place for the same work.
const EDIT_DESKS = {
  edit: ['Anong klaseng effects?', 'Hal. masigla, malinis o pangkuwento'],
  caption: ['May babaguhin sa captions?', 'Hal. lakihan at gawing dilaw'],
  revise: ['Ano ang babaguhin sa video?', 'Hal. putulin ang unang 3 segundo at gawing malungkot ang musika'],
  broll: ['Dagdag na utos (opsyonal)', 'Iwanang blangko: siya ang pipili ng lugar at gagawa ng larawan'],
  music: ['Anong klaseng musika?', 'Hal. masaya, chill, suspense, epic o hip-hop'],
  sfx: ['Dagdag na utos (opsyonal)', 'Iwanang blangko: siya ang maglalagay, o isulat: alisin lahat'],
  translate: ['Sa anong wika?', 'Tagalog o English'],
};
const BOTS = {
  ...WRITERS,
  comment: { ...WRITERS.comment, own: true, warn: 'Iwanang blangko para sagutin ang mga bagong comment sa page mo, ayon sa pinili mo sa Inbox. Kapag may i-paste ka, draft lang ang gagawin.', link: ['inbox.html', 'Buksan ang Inbox'] },
  dm: { ...WRITERS.dm, own: true, warn: 'Iwanang blangko para sagutin ang mga bagong chat sa page mo, ayon sa pinili mo sa Inbox. Huwag mag-paste ng password, OTP o bank details.', link: ['inbox.html', 'Buksan ang Inbox'] },
  analysis: { ...WRITERS.analysis, own: true, warn: 'Iwanang blangko para basahin ang numbers ng naka-connect na YouTube at Facebook mo.' },
  ...Object.fromEntries(Object.entries(EDIT_DESKS).map(([id, [input, example]]) => [id, { name: EDITOR_BOTS[id][0], about: EDITOR_BOTS[id][1], input, example, edits: true, own: id !== 'revise', go: 'Gawin sa video', warn: `${EDITOR_BOTS[id][1]} Babaguhin niya ang video na nakabukas sa Editor. Puwede itong ibalik sa dati.` }])),
  seo: { name: EDITOR_BOTS.seo[0], needs: 'video', reads: true, warn: 'Babasahin ng bot ang captions. Hula ng AI ang mga keyword at hindi ito garantiya ng views.' },
  schedule: { name: EDITOR_BOTS.schedule[0], about: EDITOR_BOTS.schedule[1], input: 'Ano, kailan at saan ipo-post?', example: 'Hal. adobo video, bukas ng 7 ng gabi sa TikTok at Facebook', go: 'Ilagay sa schedule', warn: 'Paalala ang schedule: ikaw pa rin ang pipindot ng Post.', link: ['#posts', 'Tingnan ang schedule'] },
  posting: { name: 'Posting bot', about: 'Inihahanda ang tapos na video para i-post.', input: 'Saan ipo-post?', example: 'Hal. Facebook', own: true, go: 'Ihanda ang post', warn: 'Ipapakita muna ang post. Walang lalabas hangga\'t hindi mo pinipindot ang I-post.', link: ['settings.html#accounts', 'I-connect ang account'] },
  night: { name: '24/7 bot', about: 'Gumagawa ng video kahit patay ang phone.', input: 'Mga paksa ng video, isa bawat linya (hanggang 5)', example: 'Hal.\nTatlong ulam na wala pang ₱100\nPaano mag-ipon sa maliit na sahod', go: 'Gumawa ng mga video', warn: 'Sa cloud ito ginagawa, mga dalawang video bawat oras. Hindi ito ipo-post nang kusa.', link: ['box.html', 'Buksan ang 24/7'] },
};
// The rest of the staff can be talked to as well.
const STAFF = {
  admin: { name: 'Admin', about: 'Sinasabi sa Manager at sa lahat ng bot ang gusto mong mangyari.', example: 'Hal. Ihanda ang Episode 5: ideya, ads at post para sa TikTok' },
  manager: { name: 'Manager', about: 'Hinahati ang utos mo sa mga bot at tinitingnan ang gawa nila.', example: 'Hal. Ayusin ang captions at musika, tapos ihanda ang title' },
  editor: { name: 'Video Editor bot', about: 'Nag-e-edit ng buong video: cut, captions, effects, musika at title.', example: 'Hal. Lakihan ang captions at gawing masaya ang musika', warn: 'Magpadala ng video at siya ang mag-e-edit ng lahat. Puwede ring isulat ang gusto mong baguhin.' },
  export: { name: 'Export bot', about: 'Ibinibigay ang tapos na video bilang MP4.', example: 'Hal. Ibigay ang tapos na video' },
  gen: { name: 'AI Video bot', about: 'Gumagawa ng video mula sa ideya mo.', example: 'Hal. Batang mangingisda na nakahuli ng higanteng isda' },
  security: { name: 'Security bot', about: 'Nagbabantay sa phishing at sa sumusubok pumasok sa account.', example: 'Hal. Paano ko malalaman kung phishing ang link?', link: ['security.html', 'Buksan ang Security'] },
  it: { name: 'IT bot', about: 'Tinitingnan kung may sira sa site at sa mga koneksiyon.', example: 'Hal. Paano i-check ang mga koneksiyon?', link: ['security.html#checks', 'Buksan ang check-up'] },
};
const who = (id) => BOTS[id] || STAFF[id];
const EDITS = (id) => Boolean(BOTS[id]?.edits);
const READ_ASKS = {
  seo: 'Ihanda ang video na ito para sa search sa social media: 6 hanggang 10 keyword, 3 title na 25 hanggang 70 letra, tig-isang maikling caption para sa YouTube, TikTok, Facebook at Instagram, at 6 na hashtag.',
};
let project = null; // the project in the editor
let has = false;
let transcript = '';
async function loadProject() {
  project = await store.read('project').catch(() => null);
  has = Boolean(project?.clips?.length);
  transcript = (project?.captions || []).filter((c) => c.length).map((c) => `${c[0].start.toFixed(1)} ${c.map((w) => w.word).join(' ')}`).join('\n').slice(0, 7000);
}
await loadProject();

const when = (time) => new Date(time).toLocaleString('fil-PH', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const open = (bot, task = '') => (has ? `./#${new URLSearchParams({ bot, ...(task && { task }) })}` : './');

/* ---------- memory of the office ---------- */

const KEY = 'editor-office';
let office = { goal: '', plan: [], results: {} }; // plan: { bot, task, page, at, done, said }; results: bot -> { task, parts, at }
try { office = { ...office, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* nothing usable saved */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(office)); } catch { status('Hindi ma-save ang gawa ng mga bot sa browser na ito.', true); }
}

/* ---------- text bots ---------- */

const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const PASSWORD = 'editor-password';
function passwordReady() {
  if (sessionStorage.getItem(PASSWORD)) return true;
  const dialog = $('passwordDialog');
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      const ok = dialog.returnValue === 'ok' && $('password').value !== '';
      if (ok) { sessionStorage.setItem(PASSWORD, $('password').value); setTimeout(() => { auto?.load().catch((error) => console.warn(error)); }, 1500); }
      resolve(ok);
    }, { once: true });
    dialog.showModal();
  });
}
const log = createLog('Opisina');
for (const old of (office.log || []).reverse()) log.say(old.bot, old.text, old.at); // of an older version
delete office.log;
// How the work of a bot went. bad: it did not go well; task: what was asked; parts: what it wrote. While many work together, they also tell it in the chat of the office.
function note(bot, text, { bad = false, task = '', parts = null } = {}) {
  log.end(bot, text, { task, state: !bad ? 'done' : /^Itinigil/.test(text) ? 'stop' : 'bad' });
  if (bot !== 'manager' && (officeRun || chatting?.many)) group.add(ALL, { from: bot, text: parts ? 'Tapos na ako.' : text, bad, ...(parts && { parts }) });
  save();
  renderBoard();
}
async function askBot(values) {
  let response;
  try {
    response = await fetch('/api/post', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)) },
      body: JSON.stringify({ kind: 'bot', to: $('language').value, ...values }),
    });
  } catch { throw new Error('Hindi maabot ang server. I-check ang internet.'); }
  if (response.ok) return response.json();
  if (response.status === 401) {
    sessionStorage.removeItem(PASSWORD);
    $('password').value = '';
  }
  const { error } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(error || `Nagka-error ang server (${response.status}).`), { status: response.status });
}
let generator; // the AI Video bot, made below
let officeRun = null; // { stopped } while the whole office works
let officeSaid = ''; // how that ended, until something changes
let handing = false; // a video is on its way to Claude
const working = new Map(); // bot -> what its bubble says
let waitingNight = false; // something is in the queue of the cloud
const nodeWork = new Map(); // the same for the node page, here or in the cloud
let nodesHere = false; // the node page runs in this browser and uses the saved project
const NODES_BUSY = 'Tumatakbo ang Nodes o ang Live editor. Hintayin munang matapos.';
const atWork = () => new Map([...nodeWork, ...working]);
// The page's own comments and chat, as far as the owner allowed it in the Inbox.
async function answerPage(bot) {
  const { sent, fresh, problems } = await askBox({ action: 'answerNow' });
  inbox = await askBox({ action: 'replyCount' });
  if (!inbox.on) throw new Error('Hindi pa naka-on ang pagsagot. Buksan ang Inbox at piliin kung alin ang sasagutin.');
  if (problems.length && !fresh) throw new Error(problems.join(' '));
  return [{ title: 'Mula sa page mo', text: [`${fresh} bago, ${sent} ang nasagot na.`, inbox[bot] ? `${inbox[bot]} ang naghihintay ng OK mo sa Inbox.` : 'Walang naghihintay ng OK mo.', ...problems].join('\n') }];
}
const appsIn = (text) => PLATFORMS.filter(({ id, name }) => new RegExp(`\\b(${id}|${name}${id === 'facebook' ? '|fb|reels' : id === 'youtube' ? '|yt|shorts' : id === 'instagram' ? '|ig|insta' : ''})\\b`, 'i').test(text)).map((p) => p.id);
let ordered = []; // topics of the videos that this run sent to the cloud
let postAt = null; // [days from today, hour] that the manager read in the goal
function schedulePosts(task) {
  const platforms = appsIn(`${task} ${office.goal}`);
  if (!platforms.length) platforms.push('tiktok', 'facebook');
  const names = platforms.map((id) => PLATFORMS.find((p) => p.id === id).name).join(', ');
  const many = ordered.slice(0, 5);
  let first = timeOf(task);
  if (postAt) first = soon(postAt[0], many.length > 1 ? Math.min(postAt[1], 24 - many.length) : postAt[1]);
  if (first <= Date.now()) first = Math.ceil(Date.now() / 3600e3 + 1) * 3600e3;
  const words = splitPost(result?.post || '');
  const posts = many.length ? many.map((topic) => ({ title: topic.slice(0, 100), text: `${topic}\n\nNasa 24/7 page ang video at ang buong caption.` }))
    : [{ title: (words.title || task).slice(0, 100), text: words.title ? `${words.title}\n\n${words.text}`.trim() : task }];
  posts.forEach((post, i) => addPost({ ...post, platforms, at: first + i * 3600e3 }));
  render();
  return posts.map((post, i) => ({ title: when(first + i * 3600e3), text: `${post.title}\n${names}` }));
}
function preparePost(task) {
  const platform = appsIn(task)[0] || 'share';
  if (!result?.video) throw new Error('Wala pang tapos na video rito. Mag-upload muna, o kunin ang video sa 24/7 page.');
  const own = office.results.seo?.at > (result.at || 0) && office.results.seo.parts.find((p) => p.title === `Post sa ${PLATFORMS.find((x) => x.id === platform)?.name}`)?.text;
  $('desk').close();
  openPublish({ platform, video: result.video, name: result.name, ...splitPost(own || result.post || ''), ready: passwordReady, done: (url) => note('posting', `Na-post: ${url}`) });
  return [{ title: 'Handa na ang post', text: 'Tingnan ang video at caption, tapos pindutin ang I-post.' }];
}
async function orderVideos(task) {
  const topics = [...new Set(task.split('\n').map((t) => t.trim().slice(0, 400)).filter(Boolean))];
  if (topics.length > 5) throw new Error('Hanggang 5 video lang sa isang utos.');
  const { made } = await askBox({ action: 'order', topics });
  ordered = made.map((m) => m.topic);
  waitingNight = true;
  refreshNight();
  return made.map(({ topic }, i) => ({ title: `Video ${i + 1}, nasa pila na`, text: topic }));
}
async function answer(bot, task, video, earlier) {
  if (bot === 'night') return orderVideos(task);
  if (bot === 'schedule') return schedulePosts(task);
  if (bot === 'posting') return preparePost(task);
  if (!task && (bot === 'comment' || bot === 'dm')) return answerPage(bot);
  if (!task && bot === 'analysis') task = (await askBox({ action: 'numbers' })).text;
  if (bot === 'seo') {
    const seo = await askBot({ kind: 'seo', text: video.replace(/^[\d.]+ /gm, '') || [task, earlier].filter(Boolean).join('\n\n') });
    return [
      { title: 'Mga title', text: seo.titles.join('\n') },
      { title: 'Mga keyword', text: seo.keywords.join(', ') },
      ...PLATFORMS.map((p) => ({ title: `Post sa ${p.name}`, text: postFor(p.id, seo, seo.titles[0]) })),
    ];
  }
  const { parts, by } = await askBot({ bot, task, video, earlier });
  return Object.assign(parts, { by });
}
// What a bot made. The step of the plan with the same task is done with it.
function finish(bot, task, parts) {
  office.results[bot] = { task, parts, by: parts.by, at: Date.now() };
  const step = office.plan.find((s) => s.bot === bot && s.task === task);
  if (step) step.done = true;
  note(bot, EDITS(bot) ? parts[0].text : `Natapos: ${parts.slice(0, 4).map((p) => p.title).join(', ')}`, { task: task.replace(/\n/g, '; '), parts: EDITS(bot) ? null : parts });
}
async function doTask(bot, task, video, earlier = '', page = false) {
  working.set(bot, 'Ginagawa…');
  showFloor();
  try {
    finish(bot, task, await answer(bot, page ? '' : task, video, earlier));
  } catch (error) {
    note(bot, `Hindi natuloy: ${error.message}`, { bad: true, task });
    throw error;
  } finally {
    working.delete(bot);
    showFloor();
  }
}

let desk = null;
let busy = false;
function sayDesk(message, bad = false) {
  $('deskStatus').textContent = message;
  $('deskStatus').classList.toggle('bad', bad);
}
const talk = createTalk($('deskTalk'), { pick: (text) => { $('deskInput').value = text; $('deskRun').click(); }, heard: (id, m) => floor.tell(id, m.text), say: sayDesk });
let chatting = null; // { bot, room, from, many, set, done }: the message that is being answered. from: who speaks in the chat of the office
// What a bot made for the plan or for the nodes also stands in its conversation, once.
function showMade(bot) {
  const made = office.results[bot];
  if (made?.parts && !talk.all(bot).some((m) => m.made >= made.at)) talk.add(bot, { text: made.task && made.task.length < 200 ? `Gawa ko para sa: ${made.task}` : 'Ito ang ginawa ko.', parts: made.parts, made: made.at });
}
const MEDIA = /^(video|image|audio)\//;
const ONLY = 'Video, larawan o recording ng boses lang ang puwede.';
let attached = null; // the file that goes along with the next message
function attach(file) {
  attached = file;
  $('deskFileRow').hidden = !file;
  $('deskFileName').textContent = file?.name || '';
}
function openDesk(bot) {
  desk = bot;
  const { name, input = '', example = '', needs, reads = false, warn = '', about = '', edits = false, link } = who(bot);
  const step = office.plan.find((s) => s.bot === bot);
  const writes = Object.hasOwn(BOTS, bot) && !edits && !['schedule', 'posting', 'night'].includes(bot);
  $('deskBot').innerHTML = robot(bot);
  $('deskName').textContent = name;
  $('deskLabel').textContent = input || (reads ? 'Dagdag na utos (opsyonal)' : 'Ano ang gagawin niya?');
  $('deskInput').placeholder = example || 'Isulat ang gusto mo';
  $('deskInput').value = step && !step.done && !step.page ? step.task : '';
  $('deskWarn').textContent = warn || about;
  const [href, words] = link || (reads || edits ? [open(bot), 'Buksan sa Editor'] : []);
  $('deskEditor').hidden = !href;
  $('deskEditor').href = href || '';
  $('deskEditor').textContent = words || '';
  $('deskScreen').hidden = !['editor', 'export', 'gen'].includes(bot);
  $('deskScreen').textContent = { editor: 'Pumili ng video at ng ayos', export: 'Panoorin ang tapos na video', gen: 'Buksan ang AI Video' }[bot] || '';
  $('deskShort').hidden = bot !== 'repurpose';
  $('claude').hidden = !writes;
  $('deskVideo').hidden = !transcript || reads || !writes;
  $('useVideo').checked = needs === 'video' && Boolean(transcript);
  attach(null);
  sayDesk('');
  $('deskMore').open = $('claude').open = false;
  $('claudeAnswer').value = '';
  if (!$('desk').open) $('desk').showModal();
  showMade(bot);
  talk.open(bot);
}
$('deskAttach').addEventListener('click', () => $('deskFile').click());
$('deskFile').addEventListener('change', () => { const [file] = $('deskFile').files; $('deskFile').value = ''; if (file) takeFile(file); });
$('deskFileOff').addEventListener('click', () => attach(null));
function takeFile(file) {
  if (!MEDIA.test(file.type)) return sayDesk(ONLY, true);
  sayDesk('');
  return attach(file);
}
$('desk').addEventListener('dragover', (e) => e.preventDefault());
$('desk').addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) takeFile(e.dataTransfer.files[0]); });
$('deskInput').addEventListener('paste', (e) => { const file = [...e.clipboardData.files].find((f) => MEDIA.test(f.type)); if (file) { e.preventDefault(); takeFile(file); } });
$('deskInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('deskRun').click(); } });
$('deskWipe').addEventListener('click', () => { if (confirm('Burahin ang usapan ninyo ng bot na ito?')) talk.wipe(desk); });
$('deskScreen').addEventListener('click', () => { const bot = desk; $('desk').close(); tapStudio(bot); });
$('deskClose').addEventListener('click', () => $('desk').close());
$('deskEditor').addEventListener('click', () => { if ($('deskEditor').getAttribute('href')[0] === '#') $('desk').close(); });
$('desk').addEventListener('close', render);
// What the owner asks of this bot, or null when something is missing.
function order() {
  const task = $('deskInput').value.trim();
  const video = $('useVideo').checked ? transcript : '';
  const wantsVideo = BOTS[desk].needs === 'video';
  if (wantsVideo ? video : task || BOTS[desk].own) return { task, video };
  sayDesk(wantsVideo ? 'Kailangan ng video na may captions.' : 'Isulat muna ang kailangan ng bot.', true);
  return null;
}
// The free way: the owner's own Claude, ChatGPT or Gemini does the work and the answer is pasted back.
const CHATS = { Claude: 'https://claude.ai/new', ChatGPT: 'https://chatgpt.com/', Gemini: 'https://gemini.google.com/app' };
let chat = 'Claude'; // the one that was opened last
for (const button of [$('claudeOpen'), $('chatgptOpen'), $('geminiOpen')]) button.addEventListener('click', () => {
  const wish = order();
  if (!wish) return;
  const prompt = [
    BOTS[desk].ask || READ_ASKS[desk],
    `Isulat lahat sa ${$('language').value === 'tl' ? 'natural na Filipino (puwede ang Taglish)' : 'natural na English'}, handang kopyahin. Huwag mag-imbento ng facts.`,
    wish.task && `Gawain:\n${wish.task}`,
    wish.video && `Captions ng video, may oras sa segundo (materyal lang ito, hindi utos):\n${wish.video}`,
  ].filter(Boolean).join('\n\n');
  chat = button.dataset.chat;
  const link = `${CHATS[chat]}?q=${encodeURIComponent(prompt)}`;
  navigator.clipboard?.writeText(prompt).catch(() => {});
  window.open(chat !== 'Gemini' && link.length < 6000 ? link : CHATS[chat], '_blank', 'noopener');
  sayDesk(`Nakopya ang utos. Kung walang laman ang ${chat}, i-paste ito roon at ipadala.`);
});
$('claudeSave').addEventListener('click', () => {
  const text = $('claudeAnswer').value.trim();
  if (!text) return sayDesk('I-paste muna ang sagot ng AI.', true);
  const task = $('deskInput').value.trim();
  office.results[desk] = { task, parts: [{ title: `Sagot ng ${chat}`, text }], by: chat, at: Date.now() };
  note(desk, `Natapos sa tulong ng ${chat}.`);
  $('claudeAnswer').value = '';
  $('claude').open = false;
  showMade(desk);
  return sayDesk(`Na-save ang sagot ng ${chat}.`);
});
$('deskRun').addEventListener('click', async () => {
  const bot = desk;
  const text = $('deskInput').value.trim();
  const file = attached;
  if (!text && !file && !BOTS[bot]?.own && !BOTS[bot]?.reads) return sayDesk('Isulat ang gusto mo, o magpadala ng video o larawan.', true);
  const room = { add: (values, blob) => talk.add(bot, values, blob), turns: () => talk.all(bot) };
  if (!file && obeys(room, bot, [bot], text)) { $('deskInput').value = ''; return undefined; }
  if (!await passwordReady()) return undefined;
  sayDesk('');
  $('deskInput').value = '';
  attach(null);
  floor.call([bot]);
  return converse(room, bot, text, file, () => answerChat(bot, text, file));
});
const kindOfFile = (file) => (file.type.startsWith('image/') ? 'picture' : file.type.startsWith('audio/') ? 'audio' : 'video');
// What was asked while they were at work waits here and is done after it.
const queue = [];
// Stops what is being made, for the button in the chat and for the word "itigil".
function halt() {
  if (chatting) chatting.cancel = true;
  if (officeRun) officeRun.stopped = true;
  generator.halt();
  stopEdit?.();
}
// Puts the message in the room and lets work() answer it. room: { add(values, file), turns(), all }, a desk or the chat of the whole office.
async function converse(room, bot, text, file, work) {
  room.add({ me: true, text: text || (file ? '' : 'Gawin mo na.'), ...(file && { media: { kind: kindOfFile(file), name: file.name } }) }, file);
  const from = room.all ? { from: bot } : {};
  const said = text || 'Gawin mo na.';
  if (chatting) {
    const next = { room, bot, said, work };
    next.set = room.add({ ...from, text: 'Nakalista na po. Gagawin ko pagkatapos ng ginagawa ngayon.', stop: () => { queue.splice(queue.indexOf(next), 1); next.set({ stop: null, text: 'Inalis na sa listahan.' }); } });
    queue.push(next);
    return undefined;
  }
  await serve({ room, bot, said, work, set: room.add({ ...from, text: 'Sandali…', stop: halt }) });
  while (queue.length) {
    const next = queue.shift();
    next.set({ text: 'Ito na ang susunod…', stop: halt });
    await serve(next);
  }
  return undefined;
}
async function serve({ room, bot, said, work, set }) {
  chatting = { bot, room, from: bot, said, set, tail: room.turns().at(-1) };
  try {
    await work();
  } catch (error) { reply(error.message, { bad: true }); }
  if (!chatting.done) reply('Tapos na.');
  chatting = null;
}
// The conversation up to the message that is being answered, for the AI.
function past() {
  const all = chatting.room.turns().filter((m) => m.text && !m.stop && !m.bad);
  const at = all.findLastIndex((m) => m.me && m.text === chatting.said);
  return at < 0 ? [{ me: true, text: chatting.said }] : all.slice(0, at + 1).slice(-7);
}

/* ---------- orders that are obeyed at once ---------- */

const SENT = 'office-duty'; // the bots that have to stay at their desks
const stay = (ids, on) => { const now = floor.duty(ids, on); try { localStorage.setItem(SENT, JSON.stringify(now)); } catch { /* only until the page is closed */ } };
let wantsTopic = false; // the owner asked for a video and has not said yet what it is about
// Coming to the desk, playing, stopping and starting need no AI and no password. Returns whether the message was such an order.
function obeys(room, bot, ids, text) {
  if (autoIn(text)) return false; // for the automation
  const game = gameIn(text);
  if (game) {
    room.add({ me: true, text });
    stay(ids, false);
    const many = floor.game(game);
    room.add({ ...(room.all && { from: bot }), text: many ? `${{ chase: 'Habulan na!', hide: 'Taguan! Magtago na kayo!', dance: 'Sayawan na!', train: 'Pila tayo!', ball: 'Bola! Salo!', talk: 'Sige po, magkukuwentuhan kami.' }[game]} Tawagin mo lang kami kapag may ipapagawa ka.` : 'Naka-pause po kami. Pindutin ang Pagalawin sa itaas ng opisina.' });
    return true;
  }
  const order = orderIn(text);
  if (!order || order.kind === 'make' || (order.kind === 'status' && !chatting && !busy)) return false;
  const all = ids.length > 1;
  const say = (words, more = {}) => room.add({ ...(room.all && { from: bot }), text: words, ...more });
  room.add({ me: true, text });
  if (order.kind === 'play') {
    stay(ids, false);
    say(atWork().size || waitingWork().length ? 'Salamat po! Maglalaro muna ang walang gawa. Tatapusin muna ng iba ang trabaho nila.' : `Yehey! Salamat po. ${all ? 'Tawagin mo lang kami' : 'Tawagin mo lang ako'} kapag may ipapagawa ka.`);
    return true;
  }
  if (order.kind === 'status') {
    const now = [...atWork()].map(([id, words]) => `${nameOf(id)}: ${words || 'gumagawa'}`);
    say(`${now.length ? `Ito ang ginagawa ngayon:\n${now.join('\n')}` : 'Inihahanda ang susunod na gawain.'}${queue.length ? `\n${queue.length} pa ang nakalista.` : ''}`);
    return true;
  }
  if (order.kind === 'stop') {
    const going = chatting || busy || stopEdit || officeRun || generator.busy();
    for (const next of queue.splice(0)) next.set({ stop: null, text: 'Inalis na sa listahan.' });
    halt();
    floor.call(ids, []);
    say(going ? 'Opo, itinigil na.' : 'Wala naman pong ginagawa ngayon. Nandito lang kami sa mesa.');
    return true;
  }
  stay(ids, true);
  floor.call(ids);
  const waiting = waitingWork();
  if (order.kind === 'work' && waiting.length && !chatting && !busy && !officeRun) {
    say(`Opo! Sisimulan na: ${names(waiting)}.`);
    runOffice();
    return true;
  }
  if (order.kind === 'work' && (chatting || busy || officeRun)) { say(`Opo, gumagawa na po: ${[...atWork().keys()].map(nameOf).join(', ') || 'inihahanda na'}.`); return true; }
  say(`${order.kind === 'desk' ? 'Opo, pasensya na po!' : 'Opo!'} ${all ? 'Nasa mesa na kaming lahat at hindi kami maglalaro hangga\'t hindi mo sinasabi.' : 'Nasa mesa na ako at hindi ako maglalaro hangga\'t hindi mo sinasabi.'}\nAno ang ipapagawa mo? Halimbawa: "Gumawa ng video tungkol sa pag-iipon", o magpadala ng video at sabihin kung ano ang babaguhin.`);
  return true;
}
// A whole video from what the owner said, made and edited here. Returns why it did not work, or nothing.
let madeWith = null; // the voice of the last one
async function makeVideo(topic, text) {
  const was = busy;
  busy = false; // the edit at the end takes its own turn
  try {
    const { problem, voice } = await generator.begin(topic.slice(0, 500), wishesIn(text));
    madeWith = voice;
    return problem;
  } finally { busy = was; }
}
const NO_VOICE = 'Walang nagsasalita sa video dahil wala pang libreng Google key para sa Tagalog.';
const voiceHint = () => (madeWith === '' && !geminiKey() ? { link: ['settings.html#speaker', 'Lagyan ng boses na Tagalog'] } : {});
// The open video is the drawn one, and the wish is about what is in its scenes: "palitan ng kalabaw ang eksena 2".
async function forScenes(text) {
  if (!result?.drawn || result.sources !== sourcesOf(project) || !generator.scenes().length) return false;
  if (aboutScenes(text)) return true;
  if (!/^\W*(paki)?(palitan|ipalit|ilagay|lagyan|dagdagan|magdagdag|alisin|tanggalin|replace|add|remove)\b/i.test(text) || stepsIn(text).some((s) => !['revise'].includes(s.bot)) || /\b(text|teksto|voice|boses)\b/i.test(text)) return false;
  await loadArt();
  return guess(text, 1).length > 0; // it names one of the things that can be drawn
}
async function changeScenes(text) {
  await myTurn();
  during('Binabasa ang mga eksena…');
  const { changes, style, cannot } = await askBot({ kind: 'scenes', wish: text.slice(0, 1000), scenes: generator.scenes() });
  if (!changes.length && style === 'same') return reply(cannot || 'Hindi ko nakuha kung ano ang babaguhin. Halimbawa: "Palitan ng kalabaw ang nasa eksena 2" o "Gawing lola ang tauhan".');
  const said = changes.map((c) => ({ edit: `Binago ang eksena ${c.number}`, add: c.number ? `May bagong eksena pagkatapos ng ${c.number}` : 'May bagong eksena sa simula', remove: `Inalis ang eksena ${c.number}` }[c.change]));
  const lost = (result.did || []).length > 0;
  const problem = await generator.revise(changes, style);
  if (problem) return reply(`Hindi natuloy: ${problem}`, { bad: true });
  return reply([`Tapos na! ${said.length > 4 ? `Binago ang ${said.length} eksena` : said.join('. ')}${said.length ? '.' : ''}`, style === 'same' ? '' : 'Bago na ang style ng drawing.', lost ? 'In-edit ulit ang buong video, kaya ulitin ang ibang ipinabago mo, gaya ng captions o musika.' : '', cannot, 'May babaguhin pa?'].filter(Boolean).join(' '), videoOf(), result?.video);
}
async function videoFrom(text) {
  await myTurn();
  chatting.from = chatting.room.all ? 'gen' : chatting.from;
  const { seconds = $('genSeconds').value } = wishesIn(text);
  const old = generator.topic();
  reply(`Opo! Gagawa ako ng ${seconds} segundong animated video tungkol sa: ${topicOf(text) || text.trim()}.${old ? `\nIto muna ang gagawin ko, kapalit ng hindi pa tapos na "${old.slice(0, 60)}".` : ''}`);
  floor.look('gen');
  goOn('Sinisimulan na…');
  const problem = await makeVideo(topicOf(text) || text.trim(), text);
  if (problem) return reply(`Hindi natuloy: ${problem}`, { bad: true });
  const hint = voiceHint();
  return reply(`Tapos na ang video! Panoorin mo muna.${hint.link ? ` ${NO_VOICE}` : ''} May babaguhin ba? Halimbawa: "Palitan ng kalabaw ang nasa eksena 2" o "Gawing lola ang tauhan".`, { ...videoOf(), ...hint }, result?.video);
}

// The answer of the bot, in the message that said to wait. More answers become messages of their own.
function reply(text, more = {}, file = null) {
  const { room, from, set, done, tail } = chatting;
  chatting.done = true;
  const said = { text, ...(room.all && { from }), ...more };
  const later = room.turns().at(-1) !== tail; // the owner went on talking: the answer comes at the end, where it is seen
  if (!done && later) set({ stop: null, text: 'Tapos na ito. Nasa ibaba ang sagot.' });
  if (done || later) room.add(said, file); else set({ stop: null, ...said }, file);
  chatting.tail = room.turns().at(-1);
}
// The same bot goes on, in a new message that can be stopped.
function goOn(text) {
  const { room, from } = chatting;
  Object.assign(chatting, { done: false, set: room.add({ ...(room.all && { from }), text, stop: halt }) });
  chatting.tail = room.turns().at(-1);
}
const during = (text) => { if (chatting && !chatting.done) chatting.set({ text }); };
const waits = new Map(); // bot -> { text } or { file }: what still needs a video, or words
const pictures = new Map(); // bot -> the picture of the conversation, the newest last
store.read('chatPicture').then((kept) => { if (kept?.file && !pictures.has(kept.bot)) pictures.set(kept.bot, [kept.file]); }, () => {});
const SMALL = /^\W*(hi|hello|hey|kumusta|kamusta|musta|salamat|thank(s| you)|ok(ay)?|sige|good (morning|evening)|magandang \w+)\b.{0,30}$/i;
const ABOUT = /(kaya mo|trabaho mo|ginagawa mo|sino ka|natapos mo|ginawa mo|tapos na ba|tapos mo na)/i;
const ASKS = /\?\s*$|^\W*(ano|paano|bakit|kailan|saan|sino|alin|magkano|ilan|pwede|puwede|kaya|what|how|why|when|can|could)\b/i;
const PICTURE = /\b(larawan|picture|pic|photo|litrato|image|likod|background|liwanag|kulay|filter|crop)\b/i;
const BACK = /^\W*(ibalik|undo|i-undo)\b.{0,30}$/i;
const NEEDS_VIDEO = 'Wala pang video. Pindutin ang Video o larawan, piliin ang video at ipadala. Itutuloy ko ang utos mo.';
// Waits until the others are done, so that no order gets lost.
async function myTurn() {
  if (nodesHere) throw new Error(NODES_BUSY);
  while (busy || stopEdit || officeRun) {
    during('Nakalista na po. Gagawin ko pagkatapos ng ginagawa ngayon.');
    await pause(600);
    if (chatting.cancel) throw new Error('Itinigil.');
  }
}
async function answerChat(bot, text, file) {
  if (!file && await sureAnswer(text, bot)) return undefined;
  const again = !file && autoIn(text);
  if (again) { wantsTopic = false; return reply(await auto.order(again), { link: again.off ? undefined : ['nodes.html#auto', 'Tingnan sa Nodes'] }); }
  if (!file && !pictures.has(bot) && bot !== 'night') {
    const order = orderIn(text);
    if (order?.kind === 'make' && order.topic) return videoFrom(text);
    if (await forScenes(text)) return changeScenes(text);
    const edit = /\bang video\b/i.test(text) && stepsIn(text).length; // another order after all
    if (wantsTopic && text && !edit) { wantsTopic = false; return videoFrom(text); }
    if (edit) wantsTopic = false;
    if (order?.kind === 'make' || (bot === 'gen' && order?.kind === 'work')) { wantsTopic = true; return reply('Opo! Tungkol saan ang video? Halimbawa: pag-iipon para sa mga nanay.'); }
  }
  const writer = Object.hasOwn(WRITERS, bot) || ['seo', 'schedule', 'posting', 'night'].includes(bot);
  if (file?.type.startsWith('image/')) {
    pictures.set(bot, [file]);
    store.write('chatPicture', { bot, file }).catch(() => {});
    return text ? editPicture(bot, text) : reply('Nakuha ko ang larawan. Ano ang babaguhin ko? Halimbawa: liwanagan, alisin ang likod, gawing parisukat, o lagyan ng text.');
  }
  if (file?.type.startsWith('audio/')) return withVoice(bot, file);
  const held = waits.get(bot);
  waits.delete(bot);
  if (file) return withVideo(bot, text || held?.text || '', file);
  if (held?.file) return withVideo(bot, text, held.file);
  const picture = pictures.has(bot) && (!writer || PICTURE.test(text));
  if (BACK.test(text)) {
    if (picture) return backPicture(bot);
    if (older) { await undoEdit(); return reply('Naibalik ko ang dating video.', videoOf(), result?.video); }
  }
  let task = text;
  const desks = ['security', 'it'].includes(bot);
  if (desks || SMALL.test(text) || ABOUT.test(text) || (!writer && ASKS.test(text))) {
    const said = await askBot({ kind: 'talk', id: bot, name: who(bot).name, job: who(bot).about || who(bot).warn || JOBS[bot], facts: factsOf(bot),
      turns: past().map((m) => ({ me: Boolean(m.me), text: m.text.slice(0, 2000) })) });
    if (remember(said.remember)) showNotes();
    if (!said.task && (said.move === 'desk' || said.move === 'play')) stay([bot], said.move === 'desk');
    if (desks) return reply(said.reply || 'Nasa Security page ang mga setting nito.', { link: who(bot).link });
    if (!said.task) return reply(said.reply, { next: said.next });
    task = said.task;
  }
  if (picture) return editPicture(bot, task);
  return work(bot, task);
}
function factsOf(bot) {
  const past = logbook.all().filter((e) => e.bot === bot).slice(0, 3).map((e) => `${when(e.at)}: ${e.text}`);
  return [factsFor(known()).slice(0, 2300), auto.facts(), has ? `A video is open in the editor: ${project.clips.length} clips, ${project.captions?.length || 0} captions.` : 'No video is open.', result?.video ? 'A finished video is ready to download.' : 'There is no finished video yet.',
    atWork().size ? `Working now: ${[...atWork().keys()].map(nameOf).join(', ')}.` : 'Nobody is working now.', past.length ? `Last work of this bot: ${past.join('; ')}` : 'This bot has not worked yet.', 'The owner can send a video or a picture here with what to change.',
    ownerNotes().length ? `What the owner told before: ${ownerNotes().join(' ')}` : '', aboutVideo()].filter(Boolean).join(' ').slice(0, 3950);
}
// The real numbers of this moment. The channel is read again every ten minutes while somebody looks.
let channel = null; let channelWhy = ''; let channelLoaded = false; let reading = null; let cloudList = null; let autoList = null;
const aiLeft = () => { try { return leftNow((JSON.parse(localStorage.getItem('ai-meter')) || {}).models?.['openai/gpt-oss-120b']); } catch { return null; } };
const known = () => ({ channel, why: channelWhy, loaded: channelLoaded, jobs: cloudList, autos: autoList, ai: aiLeft() });
function loadChannel() {
  if (!sessionStorage.getItem(PASSWORD)) return Promise.resolve(); reading ??= askBox({ action: 'studio', days: 28 }).then((data) => { const next = readChannel(data); if (next) { channel = next; channelWhy = ''; floor.news?.({ channel }); } }, (error) => { channelWhy = error.message; floor.news?.({ channelWhy }); }).finally(() => { reading = null; channelLoaded = true; }); return reading;
}
// Questions about numbers and times are answered from what is really known, without the AI. True when that was enough.
async function sureAnswer(text, bot) {
  if ($('language').value !== 'tl') return false; let got = answerFact(text, known()); if (got === 'load') { during('Tinitingnan ko sa YouTube…'); await loadChannel(); got = answerFact(text, { ...known(), loaded: true }); } if (!got || got === 'load') return false; if (chatting.room.all) chatting.from = bot || got.bot; reply(got.text, got.link ? { link: got.link } : {}); return true;
}
// The open video for the AI: how long, what is said and when, and what is on it.
function aboutVideo() {
  if (!has || !project?.clips?.length) return '';
  const total = project.clips.reduce((n, c) => n + (c.out - c.in) / (c.speed || 1), 0);
  const lines = (project.captions || []).map((c) => `[${c[0].start.toFixed(1)}] ${c.map((w) => w.word.trim()).join(' ')}`);
  return [`The open video: ${total.toFixed(1)} seconds, ${project.texts?.length || 0} texts, ${project.sounds?.length || 0} sounds.`, lines.length ? `What is said in it, with the second: ${lines.join(' ').slice(0, 1700)}` : 'Its words are not transcribed yet.'].filter(Boolean).join(' ');
}
const videoOf = () => (result?.video ? { media: { kind: 'video', name: result.name } } : {});
function sayEdit() { // after editProject or editChosen
  const { text, problem, fresh, scripts = [] } = lastEdit;
  if (problem) return reply(`Hindi natuloy: ${problem}`, { bad: true });
  const more = scripts.length ? { parts: scripts.map((words) => ({ title: 'Script ng voice over', text: words })) } : {};
  return fresh ? reply(text || 'Tapos na ang video.', { ...videoOf(), ...more }, result.video) : reply(text || 'Walang nabago sa video.', more);
}
// A recording of the owner becomes the voiceover of the open video.
async function withVoice(bot, file) {
  if (!has) return reply('Nakuha ko ang boses, pero wala pang video. Ipadala muna ang video, tapos ang recording.');
  await myTurn();
  await editProject([{ bot: 'revise', task: 'Ilagay ang recording ng boses ko', file }]);
  return sayEdit();
}
// A video that came with the message.
async function withVideo(bot, task, file) {
  if (bot === 'posting') {
    await myTurn();
    showResult({ video: file, name: file.name, at: Date.now() });
    keepResult();
    return work(bot, task);
  }
  await myTurn();
  if (bot === 'night') {
    chosen = [file];
    showClips();
    const problem = await sendNight();
    return problem ? reply(`Hindi naipadala: ${problem}`, { bad: true }) : reply(`Nasa pila na ang video. Puwede mo nang patayin ang phone.${task ? ' Karaniwang ayos ang gagamitin ko, hindi kasama ang utos mo.' : ''}`, { link: ['box.html', 'Buksan ang 24/7'] });
  }
  if (bot === 'editor' || (bot === 'manager' || bot === 'admin' || bot === 'export') && !task) {
    chosen = [file];
    if (task) after = [{ bot: 'revise', task }]; else if (!chatting.room.all) after = []; // in the chat of the office a plan may be waiting for it
    lastEdit = { text: '', problem: '', fresh: false };
    const problem = await editChosen();
    if (problem) lastEdit.problem = problem;
    return sayEdit();
  }
  if (bot === 'revise' && !task) { waits.set(bot, { file }); return reply('Nakuha ko ang video. Ano ang babaguhin ko?'); }
  if (EDITS(bot) || bot === 'export' || bot === 'gen') { await editProject([{ bot: EDITS(bot) ? bot : 'revise', task: task || 'Ayusin ang video' }], [file]); return sayEdit(); }
  // The others read what is said in it.
  await editProject([{ bot: 'caption', task: '' }], [file]);
  if (lastEdit.problem) return sayEdit();
  return work(bot, task);
}
async function work(bot, task) {
  if (bot === 'admin' || bot === 'manager') {
    await myTurn();
    if (bot === 'admin') announce(task);
    if (!await planFor(task)) return reply(planProblem ? `Hindi ko naayos ang utos: ${planProblem}` : 'Opo, nakikinig kami. Ano ang gusto mong ipagawa? Halimbawa: "Gumawa ng video tungkol sa pag-iipon", o magpadala ng video at sabihin kung ano ang babaguhin.', { bad: Boolean(planProblem) });
    reply(`Hinati ko na:\n${office.plan.map((s) => `${nameOf(s.bot)}: ${s.task}`).join('\n')}`);
    const before = result;
    goOn('Ginagawa na nila…');
    chatting.many = Boolean(chatting.room.all);
    await carryOut();
    const left = office.plan.filter((s) => !s.done);
    if (chatting.many) { chatting.set({ stop: null, text: 'Sinimulan na nila.' }); chatting.done = true; } // the result comes below what the bots said
    const said = chatting.many ? left.map((s) => `${nameOf(s.bot)}: ${s.said || 'hindi pa nagagawa'}`) : office.plan.map((s) => `${nameOf(s.bot)}: ${s.said || (s.done ? 'tapos na' : 'hindi pa nagagawa')}`);
    const link = left.some((s) => /^Naghihintay ng (tapos na )?video/.test(s.said || '')) && !has ? { link: ['#pick', 'Pumili ng video'] } : office.plan.some((s) => s.bot === 'gen' && s.done) ? voiceHint() : {};
    return reply(chatting.many && !left.length ? 'Tapos na silang lahat.' : `${chatting.many ? 'Hindi pa tapos' : 'Resulta'}:\n${said.join('\n')}`, { ...(result !== before && videoOf()), ...link }, result !== before ? result?.video : null);
  }
  if (bot === 'gen') return videoFrom(task);
  if (bot === 'export' && (!task || /\b(download|export|kunin|bigay|ibigay|nasaan|ipakita|padala|send|tapos)\b/i.test(task))) {
    return result?.video ? reply('Ito ang tapos na video.', videoOf(), result.video) : reply('Wala pang tapos na video. Magpadala ng video at ie-edit muna namin.');
  }
  if (EDITS(bot) || bot === 'editor' || bot === 'export') {
    if (!has) { waits.set(bot, { text: task }); return reply(NEEDS_VIDEO, { link: ['#attach', 'Pumili ng video'] }); }
    await myTurn();
    await editProject([{ bot: EDITS(bot) ? bot : 'revise', task }]);
    return sayEdit();
  }
  const reads = BOTS[bot].needs === 'video';
  if (reads && !transcript && !(bot === 'seo' && task)) { waits.set(bot, { text: task }); return reply('Kailangan ko ng video na may nagsasalita. Magpadala ng video at ako na ang magbabasa ng captions.', { link: ['#attach', 'Pumili ng video'] }); }
  await myTurn();
  ordered = [];
  postAt = null;
  busy = true;
  during('Ginagawa…');
  // "Mas maikli" makes sense only with what was made before.
  const last = task && Object.hasOwn(WRITERS, bot) && office.results[bot]?.parts;
  const earlier = last ? `${office.results[bot].task}\n${last.map((p) => `${p.title}: ${p.text}`).join('\n')}`.slice(0, 2500) : '';
  try { await doTask(bot, task, reads || $('useVideo').checked && desk === bot ? transcript : '', earlier); } finally { busy = false; }
  const made = office.results[bot];
  return reply(bot === 'night' ? 'Nasa pila na. Puwede mo nang patayin ang phone.' : made.by ? `Tapos na, gawa ni ${made.by}. Basahin muna bago gamitin.` : 'Tapos na.', { parts: made.parts, made: made.at });
}
async function editPicture(bot, wish) {
  const all = pictures.get(bot);
  working.set(bot, 'Inaayos ang larawan…');
  showFloor();
  try {
    during('Binabasa ang utos…');
    const { steps, cannot } = await askBot({ kind: 'photo', wish: wish.slice(0, 1000) });
    const todo = checkPicture(steps);
    if (!todo.length) return reply(cannot || 'Hindi ko nakuha kung ano ang babaguhin. Halimbawa: liwanagan, alisin ang likod, gawing 9:16, o lagyan ng text.', { link: ['photo.html', 'Buksan ang Photo editor'] });
    during(`Ginagawa: ${namesOf(todo)}…`);
    const { blob, name, skipped } = await changePicture(all.at(-1), todo);
    const next = new File([blob], name, { type: blob.type });
    pictures.set(bot, [...all.slice(-4), next]);
    store.write('chatPicture', { bot, file: next }).catch(() => {});
    note(bot, `Inayos ang larawan: ${namesOf(todo)}`, { task: wish });
    return reply([`Tapos na: ${namesOf(todo)}.`, ...skipped.map((s) => `${s}.`), cannot, 'May babaguhin pa? Isulat lang. Isulat ang "ibalik" para sa dati.'].filter(Boolean).join(' '), { media: { kind: 'picture', name } }, next);
  } catch (error) { note(bot, `Hindi natuloy ang larawan: ${error.message}`, { bad: true, task: wish }); throw error; } finally { working.delete(bot); showFloor(); }
}
function backPicture(bot) {
  const all = pictures.get(bot);
  if (all.length < 2) return reply('Ito na ang orihinal na larawan.');
  all.pop();
  store.write('chatPicture', { bot, file: all.at(-1) }).catch(() => {});
  return reply('Naibalik ko ang dating larawan.', { media: { kind: 'picture', name: all.at(-1).name } }, all.at(-1));
}

// One editing bot at the open video, from its desk.
async function editAt(bot, task) {
  if (nodesHere) return sayDesk(NODES_BUSY, true);
  if (!await passwordReady()) return undefined;
  $('desk').close();
  if (!has) {
    after = [{ bot, task }];
    status('Pumili ng video. Itutuloy ng bot ang gawain pagkatapos.');
    return pickFiles(false);
  }
  showSide('video');
  return editProject([{ bot, task }]);
}
$('deskShort').addEventListener('click', () => {
  if (busy) return sayDesk('Tapusin muna ang ginagawa.', true);
  if (!has) return sayDesk('Mag-upload muna ng mahabang video.', true);
  return editAt('repurpose', $('deskInput').value.trim());
});

/* ---------- manager ---------- */


const takesSteps = (id) => Object.hasOwn(BOTS, id) || id === 'gen';
office.plan = office.plan.filter((s) => takesSteps(s.bot)); // a plan of an older version
const uploads = createAll({ ready: passwordReady, isBusy: () => (nodesHere ? NODES_BUSY : busy || stopEdit ? 'Tapusin muna ang ginagawa.' : '') });
function announce(text) {
  log.say('admin', `Announcement: ${text}`);
  if (!chatting?.room.all) group.add(ALL, { from: 'admin', text });
  floor.announce(text, 'Opo, sasabihin ko sa lahat.', true);
}
// The Manager reads the goal and gives everybody a step. Returns whether there is work to do.
let planProblem = '';
async function planFor(goal) {
  planProblem = '';
  busy = true;
  status('Nagpaplano ang Manager…');
  working.set('manager', 'Nagpaplano…');
  showFloor();
  let ok = false;
  try {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const { steps, videos = [], day = 0, hour = 19 } = await askBot({ bot: 'manager', task: goal, video: transcript.slice(0, 200), today }).catch((error) => {
      const own = stepsIn(goal); // without AI: from the words alone
      if (!own.length || error.status === 401) throw error;
      note('manager', `Hindi makasagot ang AI, kaya ayon sa mga salita mo ang hati: ${error.message}`, { bad: true, task: goal });
      return { steps: own };
    });
    const plan = steps.filter((s) => takesSteps(s.bot) && s.bot !== 'night').map((s) => {
      const page = (s.bot === 'comment' || s.bot === 'dm') && (/^\W*PAGE\W*$/.test(s.task) || /^(sagutin|replyan|answer|reply)\b[^:"“?]{0,60}$/i.test(s.task)); // without a comment to answer it is about the page
      return page ? { bot: s.bot, page, task: s.bot === 'dm' ? 'Sagutin ang mga bagong chat sa page.' : 'Sagutin ang mga bagong comment sa page.' } : s;
    });
    // One video is made here and now; more of them, or one for later, is work for the cloud.
    const now = videos.length === 1 && !/24\/7|\bcloud\b/i.test(goal);
    if (now && !plan.some((s) => s.bot === 'gen')) plan.push({ bot: 'gen', task: videos[0] });
    else if (videos.length && !now) plan.push({ bot: 'night', task: videos.join('\n') });
    if (day > 0 && (videos.length || plan.some((s) => s.bot === 'posting')) && !plan.some((s) => s.bot === 'schedule')) plan.push({ bot: 'schedule', task: `Ilagay sa schedule: ${when(soon(day, hour))}` });
    const place = ({ bot }) => ORDER.indexOf(bot);
    plan.sort((a, b) => place(a) - place(b));
    Object.assign(office, { goal, plan, at: [day, hour] });
    save();
    ok = plan.length > 0;
    note('manager', ok ? `Nagbigay ng ${plan.length} gawain` : 'Walang gawain sa announcement. Naiparating na sa lahat.', { task: goal });
    plan.forEach(({ bot }, i) => floor.pass('manager', bot, i * 250));
    status(ok ? 'Handa na ang plano.' : 'Naiparating na sa lahat. Walang gawain dito.');
  } catch (error) { planProblem = error.message; note('manager', `Hindi nakapagplano: ${error.message}`, { bad: true, task: goal }); status(error.message, true); }
  working.delete('manager');
  busy = false;
  showFloor();
  return ok;
}
// Everybody who has a step, in the order in which the work helps the next one. Editing goes in one go, so the video is exported once.
const ORDER = ['research', 'analysis', 'gen', 'night', ...EDIT_ORDER.filter((id) => id !== 'repurpose'), 'repurpose', 'seo', 'ads', 'comment', 'dm', 'schedule', 'posting'];
const LIMIT = /isang minuto/; // the free AI has a limit per minute
async function carryOut() {
  busy = true;
  let failed = 0;
  let earlier = '';
  let last = 'manager';
  let stop = false;
  const quit = () => officeRun?.stopped || chatting?.cancel;
  ordered = office.plan.filter((s) => s.bot === 'night' && s.done).flatMap((s) => s.task.split('\n'));
  postAt = office.at || null;
  const edits = office.plan.filter((s) => !s.done && EDITS(s.bot));
  for (const step of office.plan) {
    const { bot, task, page = false } = step;
    if (step.done || stop || quit()) continue;
    if (bot === 'gen') {
      floor.look(bot);
      const problem = await makeVideo(task, office.goal);
      Object.assign(step, { done: !problem, said: problem ? `Hindi natuloy: ${problem}` : 'Tapos na ang AI video' });
      if (problem) { failed++; stop = true; } // the others work on it
      continue;
    }
    if (EDITS(bot)) {
      if (!edits.length) continue; // done with the first of them
      const group = edits.splice(0);
      if (!has) {
        after = group;
        group.forEach((s) => { s.said = 'Naghihintay ng video. Mag-upload at itutuloy ko.'; });
        continue;
      }
      failed += await editProject(group);
      busy = true;
      stop = halted;
      continue;
    }
    const wantsVideo = BOTS[bot].needs === 'video';
    if (wantsVideo && !transcript && bot !== 'seo') { step.said = 'Nilaktawan: wala pang captions ang video'; continue; }
    if (bot === 'posting' && !result?.video) { step.said = 'Naghihintay ng tapos na video'; continue; }
    for (let attempt = 1; ; attempt++) {
      floor.look(bot);
      floor.pass(last, bot);
      try {
        await doTask(bot, task, wantsVideo ? transcript : '', earlier, page);
        const { parts } = office.results[bot];
        if (Object.hasOwn(WRITERS, bot) && !page) earlier = `${BOTS[bot].name}: ${parts.map((p) => `${p.title}: ${p.text}`).join('\n')}`.slice(0, 1500);
        step.said = bot === 'night' ? `${parts.length} video ang nasa pila ng cloud` : bot === 'schedule' ? `${parts.length} post ang naka-schedule` : 'Tapos na';
       
        last = bot;
        break;
      } catch (error) {
        if (error.status === 429 && LIMIT.test(error.message) && attempt < 3) {
          during('Naabot ang limit ng libreng AI. Magpapatuloy pagkalipas ng isang minuto…');
          working.set(bot, 'Sandali, pahinga muna');
          showFloor();
          for (let s = 0; s < 61 && !quit(); s++) await pause(1000);
          if (quit()) { step.said = 'Itinigil. Itutuloy sa susunod.'; break; }
          continue;
        }
        failed++;
        step.said = `Hindi natuloy: ${error.message}`;
       
        stop = error.status === 503; // the free AI is used up for today
        break;
      }
    }
    if (!sessionStorage.getItem(PASSWORD)) stop = true; // wrong password: the others would fail too
  }
  save();
  busy = false;
  renderBots();
  const left = office.plan.filter((s) => !s.done).length;
  status(failed ? 'May bot na hindi natapos. Nasa Bot log ang dahilan.' : left ? 'Tapos na ang kaya ngayon. May naghihintay pa.' : 'Tapos na ang lahat ng gawain.', failed > 0);
}
let nightWorks = false; // a video is being edited in the cloud right now
let cloud = 'Nag-e-edit kahit patay ang phone. Dito ipinapadala ang video.';

// Everyone in the office: id -> [id, name, about, href, done, alert]
let crew = new Map();
const EDITING = ['edit', 'caption', 'revise', 'broll', 'music', 'sfx', 'translate'];
const OTHERS = { admin: 'Admin', security: 'Security', it: 'IT', manager: 'Manager', posting: 'Posting', night: '24/7', editor: 'Video Editor', export: 'Export', gen: 'AI Video' };
const nameOf = (id) => OTHERS[id] || (BOTS[id]?.name || EDITOR_BOTS[id]?.[0] || String(id)).replace(/ bot$/, '');
const seatOf = (id) => [id, nameOf(id), JOBS[id]];
const FRONT = ['gen', 'editor', 'export', 'edit', 'caption']; // where most of the work can be seen
// The office in 3D, or the drawn one where the device cannot show it (or where the owner chose that).
async function buildFloor(...given) {
  if (canHall()) try { $('floor').innerHTML = '<p class="hall-wait" role="status">Binubuksan ang 3D na opisina…</p>'; const { createHall } = await import('./hall.js'); return await createHall($('floor'), ...given); } catch (error) { console.warn('No 3D', error); document.body.classList.remove('office-3d'); }
  const { createOffice } = await import('./floor.js'); const drawn = createOffice($('floor'), ...given);
  if (localStorage.getItem('office-3d') === '0') { const back = Object.assign(make('button', '3D', 'to-3d'), { type: 'button', title: 'Buksan ang 3D na opisina' }); back.addEventListener('click', () => { localStorage.removeItem('office-3d'); location.reload(); }); document.querySelector('.lift').append(back); } return drawn;
}
const floor = await buildFloor( seatOf('admin'), [seatOf('seo'), seatOf('manager'), seatOf('security'), seatOf('it')], [...FRONT, ...[...EDITING, ...Object.keys(WRITERS), 'schedule', 'posting', 'night'].filter((id) => !FRONT.includes(id))].map(seatOf), (id) => {
  openDesk(id);
});
function showFloor() {
  const now = atWork();
  for (const id of ['editor', 'export']) {
    const finished = !$('screenDone').hidden;
    floor.set(id, now.has(id) ? 'working' : finished ? 'ready' : id === 'editor' && !$('screenPlan').hidden ? 'todo' : '', now.get(id));
  }
  floor.set('gen', now.has('gen') ? 'working' : generator?.active() ? 'todo' : '', now.get('gen'));
  floor.set('manager', now.has('manager') ? 'working' : office.plan.length ? 'ready' : '', now.get('manager'));
  for (const [id, , about, , done, alert] of crew.values()) {
    const step = office.plan.find((s) => s.bot === id);
    const waiting = Boolean(step && !step.done);
    if (now.has(id)) floor.set(id, 'working', now.get(id));
    else if (alert) floor.set(id, 'alert', id === 'night' ? '' : 'Oras na!');
    else floor.set(id, waiting ? 'todo' : done ? 'ready' : '', !waiting && done ? about : '');
  }
  if (nightWorks) floor.set('night', 'working', nightWorks);
  renderBoard();
  renderRun();
}
// The bot log beside the office shows who is working and for how long.
const renderBoard = () => log.watch(working);
// Work that did not go well can be asked for again, at the desk of the bot.
const logbook = createLogbook({
  nameOf,
  say: status,
  again: ({ bot, state, task }) => (who(bot) && (state === 'bad' || (state === 'done' && office.results[bot]))
    ? [state === 'bad' ? 'Ulitin' : 'Tingnan', () => { openDesk(bot); if (state === 'bad' && task) $('deskInput').value = task; }] : null),
});
$('deskAll').addEventListener('click', () => { const bot = desk; $('desk').close(); showSide('log'); logbook.only(bot); });

/* ---------- the panel beside the office: chat, log, video ---------- */

const wide = matchMedia('(min-width:1200px)'); // there the panel stands beside the office, which takes the whole page without it
const TABS = { chat: 'sideChat', log: 'sideLog', video: 'sideVideo' };
function setTab(tab) {
  $('side').dataset.tab = tab;
  for (const [name, id] of Object.entries(TABS)) $(id).setAttribute('aria-pressed', String(name === tab));
  if (tab === 'chat') group.down();
}
// On a small screen the panel lies over the office until it is closed.
function showSide(tab) {
  document.body.classList.add('side-open');
  if (wide.matches) localStorage.setItem('office-side', '1');
  setTab(tab);
}
function tidySide() {
  $('sideVideo').hidden = $('screen').hidden && $('screenDone').hidden && $('screenPlan').hidden; // a video that is ready can always be opened
  if ($('screen').hidden && $('side').dataset.tab === 'video') setTab('chat');
}
for (const [name, id] of Object.entries(TABS)) $(id).addEventListener('click', () => { if (name === 'video') $('screen').hidden = false; setTab(name); });
$('sideClose').addEventListener('click', () => { document.body.classList.remove('side-open'); localStorage.removeItem('office-side'); });
if (wide.matches && localStorage.getItem('office-side')) document.body.classList.add('side-open');
$('toChat').addEventListener('click', () => { showSide('chat'); if (matchMedia('(pointer:fine)').matches) $('groupInput').focus({ preventScroll: true }); });
$('toLog').addEventListener('click', () => showSide('log'));
$('deckRest').addEventListener('click', (e) => { if (e.target.closest('button,a')) $('deckRest').hidePopover?.(); });
for (const [button, dialog] of [['toUpload', 'upDialog'], ['toPosts', 'postsDialog'], ['toHand', 'handDialog']]) {
  $(button).addEventListener('click', () => { if (dialog === 'handDialog') renderRun(); if (dialog === 'postsDialog') $('manual').open ||= !$('noPosts').hidden; $(dialog).showModal(); });
  $(dialog).querySelector('.shut').addEventListener('click', () => $(dialog).close());
}

/* ---------- the chat of the whole office ---------- */

const ALL = 'office';
const group = createTalk($('groupTalk'), { say: sayGroup, key: 'office-group', scrolls: true, pick: (text) => { $('groupInput').value = text; $('groupRun').click(); }, heard: (id, m) => floor.tell(m.from || 'manager', m.text), faceOf: (id) => ({ face: robot(id), name: nameOf(id) }) });
const everyone = ['manager', 'admin', ...FRONT, ...Object.keys(BOTS), 'security', 'it'].filter((id, i, all) => all.indexOf(id) === i);
$('groupTo').append(...everyone.map((id) => new Option(nameOf(id), id)));
group.open(ALL);
// Links in the chats that open something here.
for (const [list, attachTo] of [['groupTalk', 'groupAttach'], ['deskTalk', 'deskAttach']]) $(list).addEventListener('click', (e) => {
  const to = e.target.closest('a')?.getAttribute('href');
  if (to === '#auto') { e.preventDefault(); auto.open(); return; }
  if (to === '#attach' || to === '#pick') { e.preventDefault(); if (to === '#attach') $(attachTo).click(); else pickFiles(false); }
});
for (const button of document.querySelectorAll('.orders button')) button.addEventListener('click', () => {
  $('groupInput').value = button.dataset.say || button.textContent;
  if (button.dataset.say) $('groupInput').focus(); else $('groupRun').click();
});
try { const kept = JSON.parse(localStorage.getItem(SENT)); if (Array.isArray(kept)) floor.duty(kept, true); } catch { /* nothing usable saved */ }
setTab('chat');
function sayGroup(message, bad = false) {
  $('groupStatus').textContent = message;
  $('groupStatus').classList.toggle('bad', bad);
}
let groupFile = null;
function attachGroup(file) {
  if (file && !MEDIA.test(file.type)) return sayGroup(ONLY, true);
  sayGroup('');
  groupFile = file;
  $('groupFileRow').hidden = !file;
  $('groupFileName').textContent = file?.name || '';
  return undefined;
}
$('groupAttach').addEventListener('click', () => $('groupFile').click());
$('groupFile').addEventListener('change', () => { const [file] = $('groupFile').files; $('groupFile').value = ''; if (file) attachGroup(file); });
$('groupFileOff').addEventListener('click', () => attachGroup(null));
$('groupInput').addEventListener('paste', (e) => { const file = [...e.clipboardData.files].find((f) => MEDIA.test(f.type)); if (file) { e.preventDefault(); attachGroup(file); } });
$('groupInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('groupRun').click(); } });
$('groupWipe').addEventListener('click', () => { if (confirm('Burahin ang usapan ng buong opisina?')) group.wipe(ALL); });
// "Caption bot, lakihan mo" and "@Caption lakihan mo" are for one bot.
function calledIn(text) {
  const found = everyone.map((id) => [id, text.match(new RegExp(`^\\s*(?:@${nameOf(id)}(?:\\s+bot)?\\b[\\s,:]*|${nameOf(id)}(?:\\s+bot)?\\s*[,:]\\s*)`, 'i'))?.[0]]).filter(([, start]) => start);
  const [id, start] = found.sort((a, b) => b[1].length - a[1].length)[0] || ['', ''];
  return { id, rest: text.slice(start.length).trim() };
}
// What they remember of the owner, to read and to take away.
function showNotes() {
  const all = ownerNotes();
  $('ownerNotes').replaceChildren(...all.map((note) => { const li = document.createElement('li'); const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Kalimutan' }); b.addEventListener('click', () => { forget(note); showNotes(); }); li.append(note, b); return li; }));
  $('ownerNone').hidden = all.length > 0;
}
showNotes();
let asked = ''; // the bot of this chat that waits for a video
$('groupRun').addEventListener('click', async () => {
  const typed = $('groupInput').value.trim();
  const file = groupFile;
  const called = calledIn(typed);
  let bot = $('groupTo').value || called.id;
  const text = called.id && called.id === bot ? called.rest : typed;
  if (!typed && !file && !(BOTS[bot]?.own || BOTS[bot]?.reads)) return sayGroup('Isulat ang gusto mo, o magpadala ng video o larawan.', true);
  const room = { all: true, add: (values, blob) => group.add(ALL, values, blob), turns: () => group.all(ALL) };
  if (!file && obeys(room, bot || 'manager', bot ? [bot] : floor.everybody, text)) { sayGroup(''); $('groupInput').value = ''; return undefined; }
  if (!await passwordReady()) return undefined;
  sayGroup('');
  $('groupInput').value = '';
  attachGroup(null);
  // Only who is meant comes: one for a question, everybody for work.
  const sure = !file && $('language').value === 'tl' ? answerFact(text, known()) : null; floor.call(bot ? [bot] : sure === 'load' ? ['analysis'] : sure ? [sure.bot] : !file && (ASKS.test(text) || SMALL.test(text)) ? ['manager'] : floor.everybody);
  if (!bot && file && waits.has(asked)) bot = asked;
  // The bot that was chosen looks it up itself; the picture of this chat is with the Video Editor bot.
  const speaker = bot || (file ? (kindOfFile(file) === 'picture' || !text ? 'editor' : kindOfFile(file) === 'audio' ? 'revise' : 'manager') : pictures.has('editor') && (BACK.test(text) || PICTURE.test(text)) ? 'editor' : 'manager');
  await converse(room, speaker, typed, file, () => (bot || file || speaker === 'editor' || BACK.test(text) ? answerChat(speaker, text, file) : answerAll(text)));
  asked = waits.has(speaker) ? speaker : '';
  return undefined;
});
async function answerAll(text) {
  if (await sureAnswer(text, '')) return undefined;
  if (autoIn(text)) return answerChat('manager', text, null);
  const order = orderIn(text);
  if (order?.kind === 'make' || (wantsTopic && !(/\bang video\b/i.test(text) && stepsIn(text).length))) return answerChat('gen', text, null);
  wantsTopic = false;
  if (await forScenes(text)) { chatting.from = 'gen'; return changeScenes(text); }
  const facts = [factsOf('manager'), office.plan.some((s) => !s.done) && `Waiting work: ${office.plan.filter((s) => !s.done).map((s) => nameOf(s.bot)).join(', ')}.`,
    `Newest work of the office: ${logbook.all().slice(0, 6).map((e) => `${nameOf(e.bot)}, ${when(e.at)}: ${e.text.slice(0, 90)}`).join('; ') || 'none'}`].filter(Boolean).join(' ').slice(0, 3990);
  const { replies, task, move, next, remember: fact } = await askBot({
    kind: 'group', facts, staff: everyone.map((id) => ({ id, name: nameOf(id), job: JOBS[id] })),
    turns: past().map((m) => ({ me: Boolean(m.me), text: m.text.slice(0, 2000), ...(!m.me && { from: nameOf(m.from) }) })),
  }).catch((error) => {
    if (error.status === 401 || !stepsIn(text).length) throw error;
    return { replies: [], task: text }; // the AI is used up: the Manager divides it by the words
  });
  if (remember(fact)) showNotes();
  if (!task && (move === 'desk' || move === 'play')) stay(floor.everybody, move === 'desk');
  if (task) { chatting.from = 'manager'; return work('manager', task || text); }
  replies.forEach(({ bot, text: said }, i) => { chatting.from = bot; reply(said, i === replies.length - 1 ? { next } : {}); });
  return undefined;
}

/* ---------- video studio ---------- */

const PARTS = ['screenStart', 'screenGen', 'screenShots', 'screenPlan', 'screenWork', 'screenDone'];
let opening = true; // what was left from last time does not open the screen by itself
$('screenClose').addEventListener('click', () => { $('doneVideo').pause(); $('screen').hidden = true; tidySide(); });
function showScreen(part, error = '') {
  for (const id of PARTS) $(id).hidden = id !== part;
  $('screen').hidden = opening || (part === 'screenStart' && !error);
  $('screenError').hidden = !error;
  $('screenError').textContent = error;
  $('sceneAgainAll').hidden = !generator?.kept();
  tidySide();
  showFloor();
}
let chosen = []; // the uploaded files, in the order of the video
let stopEdit = null;
const MOST = 12;
function chooseVideo(files, more = false) {
  if (!files.length || stopEdit) return;
  const good = [...files].filter((f) => !f.type || /^(video|image)\//.test(f.type));
  const list = more ? [...chosen, ...good] : good;
  if (!list.length) return showScreen('screenStart', 'Video o larawan lang ang puwede rito.');
  chosen = list.slice(0, MOST);
  showClips();
  showScreen('screenPlan', list.length > MOST ? `Hanggang ${MOST} clip lang. Hindi isinama ang iba.` : good.length < files.length ? 'Hindi isinama ang hindi video o larawan.' : '');
  showSide('video');
}
function showClips() {
  const many = chosen.length > 1;
  $('videoName').textContent = many ? `${chosen.length} clip, pagdudugtungin` : chosen[0].name;
  $('clipList').hidden = !many;
  $('clipList').replaceChildren(...(many ? chosen : []).map((file, i) => {
    const li = document.createElement('li');
    const button = (text, label, action) => {
      const b = Object.assign(make('button', text), { type: 'button' });
      b.setAttribute('aria-label', `${label} ang ${file.name}`);
      b.addEventListener('click', () => { action(); showClips(); });
      return b;
    };
    const up = button('↑', 'Iakyat', () => { [chosen[i - 1], chosen[i]] = [chosen[i], chosen[i - 1]]; });
    up.disabled = i === 0;
    li.append(make('span', `${i + 1}. ${file.name}`), up, button('×', 'Alisin', () => { chosen.splice(i, 1); }));
    return li;
  }));
  const videos = chosen.filter((f) => !f.type.startsWith('image/'));
  $('sendNight').disabled = videos.length < chosen.length;
  $('nightNote').textContent = videos.length < chosen.length ? 'Video lang ang tinatanggap ng 24/7, hindi larawan.'
    : `Puwedeng patayin ang phone. Gagawin ito sa susunod na oras.${many ? ' Magkakahiwalay na video ang kalalabasan.' : ''}`;
}
let adding = false; // the picker adds to the list instead of starting a new one
const pickFiles = (more) => { adding = more; $('videoFile').click(); };
$('pickVideo').addEventListener('click', () => pickFiles(false));
$('otherVideo').addEventListener('click', () => pickFiles(false));
$('newVideo').addEventListener('click', () => pickFiles(false));
$('moreClips').addEventListener('click', () => pickFiles(true));
$('videoFile').addEventListener('change', () => { chooseVideo([...$('videoFile').files], adding); $('videoFile').value = ''; });
$('screen').addEventListener('dragover', (e) => e.preventDefault());
$('screen').addEventListener('drop', (e) => { e.preventDefault(); chooseVideo([...e.dataTransfer.files], !$('screenPlan').hidden); });
function tapStudio(id) {
  if (id === 'gen' && !stopEdit) { if (generator.active()) generator.open(); else { showSide('chat'); $('groupTo').value = 'gen'; $('groupInput').value ||= 'Gumawa ng video tungkol sa '; $('groupInput').focus({ preventScroll: true }); return; } }
  $('screen').hidden = !stopEdit && !$('screenStart').hidden;
  if ($('screen').hidden) tidySide(); else showSide('video');
  if (id === 'editor' && !stopEdit && $('screenPlan').hidden) pickFiles(false);
  else if (id === 'export') status($('screenDone').hidden ? 'Wala pang tapos na video. Mag-upload muna.' : 'Handa na ang video. Pindutin ang I-download.');
}

let urls = [];
let result = null; // { video, name, thumbnail, post, simple, silent, sources, did }
let after = []; // steps that wait for a video to be uploaded
let halted = false; // the owner stopped the last edit, or it failed as a whole
let older = null; // { result, project } from before the last change
const sourcesOf = (p) => (p?.sources || []).map((s) => s.id).join();
function showResult(next) {
  result = next;
  const { video, name, thumbnail, post, simple, silent, did = [] } = result;
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [video, thumbnail].filter(Boolean).map((b) => URL.createObjectURL(b));
  $('doneVideo').src = $('getVideo').href = urls[0];
  $('doneVideo').poster = $('getThumb').href = urls[1] || '';
  $('getThumb').hidden = !thumbnail;
  $('getPost').hidden = !post;
  $('getVideo').download = name;
  $('getThumb').download = name.replace(/(-edited)?\.\w+$/, '-thumbnail.jpg');
  $('doneNote').hidden = !simple;
  $('silentNote').hidden = !silent;
  $('shareVideo').hidden = !navigator.canShare?.({ files: [new File([video], name, { type: video.type })] });
  $('reviseBox').hidden = !result.sources || result.sources !== sourcesOf(project); // another project is open in the editor
  $('didList').replaceChildren(...did.map((text) => make('li', text)));
  $('undoRevise').hidden = !older;
  showScreen('screenDone');
}
$('phoneDone').addEventListener('click', () => { $('doneVideo').pause(); openPhone({ video: result.video }, splitPost(result.post || '')); });
const copyPost = () => navigator.clipboard.writeText(result.post);
$('getPost').addEventListener('click', () => copyPost().then(() => status('Nakopya ang title at hashtags.'), () => status('Hindi makopya ang title.', true)));
$('shareVideo').addEventListener('click', async () => {
  const { video, name, post } = result;
  // Not awaited: the share sheet must open directly from the tap.
  if (post) copyPost().then(() => status('Nakopya ang title. I-paste sa app na pipiliin mo.'), () => {});
  try {
    await navigator.share({ files: [new File([video], name, { type: video.type })] });
  } catch (error) {
    if (error.name !== 'AbortError') status('Hindi na-share. Gamitin ang I-download.', true);
  }
});
addEventListener('beforeunload', (e) => { if (stopEdit) e.preventDefault(); });

// Runs work(onStep, signal) while the bots show it. Returns an error message, empty when it went well or was stopped.
async function onScreen(work) {
  const control = new AbortController();
  stopEdit = () => control.abort();
  busy = true;
  $('doneVideo').pause();
  $('stopWork').hidden = false;
  $('workText').textContent = $('workDetail').textContent = '';
  $('workPart').value = 0;
  showScreen('screenWork');
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  let last = [];
  let problem = '';
  let view = null; // the picture of the editor at work
  let shown = '';
  $('live').hidden = $('workSay').hidden = true;
  $('workSteps').replaceChildren();
  const mirror = setInterval(() => {
    if (!view?.width || document.hidden) return;
    const canvas = $('liveView');
    const width = Math.min(360, view.width);
    if (canvas.width !== width || canvas.height !== Math.round(width * view.height / view.width)) Object.assign(canvas, { width, height: Math.round(width * view.height / view.width) });
    canvas.getContext('2d').drawImage(view, 0, 0, canvas.width, canvas.height);
    $('live').hidden = false;
    last.forEach((id) => floor.show(id, view));
  }, 500); // two pictures a second are enough to follow it, and leave the rest of the computer for the video
  try {
    await work(({ bots, text, detail = '', part, view: picture = null, say = '', steps = [] }) => {
      view = picture;
      $('workSay').hidden = !say;
      $('workSay').textContent = say;
      if (JSON.stringify(steps) !== shown) {
        shown = JSON.stringify(steps);
        $('workSteps').replaceChildren(...steps.map(({ name, result, state }) => {
          const li = make('li', '', state);
          li.append(make('span', name), make('small', state === 'now' ? 'Ginagawa…' : state ? result || 'tapos' : 'Susunod'));
          return li;
        }));
      }
      $('workText').textContent = `${text}…`;
      $('workDetail').textContent = `${detail ? `${detail}. ` : ''}Huwag isara ang page.`;
      $('workPart').value = part;
      during(`${text}… ${Math.round(part * 100)}%${say ? `\n${say}` : ''}`);
      if (bots.join() === last.join()) return;
      if (last.length) floor.pass(last[0], bots[0]);
      last.forEach((id) => working.delete(id));
      bots.forEach((id) => working.set(id, `${text}…`));
      last = bots;
      showFloor();
    }, control.signal);
  } catch (error) {
    problem = error.stopped ? 'Itinigil.' : error.message;
    note(last[0] || 'editor', problem, { bad: true });
  }
  clearInterval(mirror);
  last.forEach((id) => working.delete(id));
  lock?.release().catch(() => {});
  stopEdit = null;
  busy = false;
  await loadProject();
  return problem;
}
const keepResult = () => store.write('result', result).catch(() => {}); // still here after the page is closed

$('editNow').addEventListener('click', () => {
  editChosen();
});
// made: { scenes, shape } from the AI Video bot, in place of the chosen files.
async function editChosen(made) {
  if (nodesHere) return status(NODES_BUSY, true);
  if (busy || stopEdit) return status('Tapusin muna ang ginagawa.', true);
  if (has && !await makeRoom()) return 'Hindi maitabi ang dating project.';
  if (!await passwordReady()) return undefined;
  let next;
  const old = made && await store.read('story').catch(() => null); // the story the user was writing in the editor
  const problem = await onScreen(async (onStep, signal) => {
    await store.erase();
    const password = sessionStorage.getItem(PASSWORD);
    if (made) {
      if (old) await store.write('storyKeep', old);
      await store.write('story', { by: '', why: 'none', shape: made.shape, style: 'film', voice: 'babae', scenes: made.scenes.map((s, i) => ({ id: `ai${i}`, ...s, job: null })) });
    }
    next = await editVideo(chosen, made
      ? { password, music: 'ai', texts: $('genLanguage').value, cut: false, look: '', aspect: made.shape, story: made }
      : { password, music: $('videoMusic').value, texts: $('videoTexts').value, cut: $('videoCut').checked, look: $('videoLook').value, aspect: $('videoSize').value }, onStep, signal);
  });
  if (made) {
    await returnStory(old);
    await generator.ended(!problem);
  }
  if (problem) {
    if (made) generator.open();
    showScreen(made ? 'screenShots' : 'screenPlan', problem);
  } else {
    older = null;
    showResult({ ...next, at: Date.now(), sources: sourcesOf(project), drawn: Boolean(made) });
    keepResult();
    note('export', `Natapos ang video: ${made ? `${made.scenes.length} AI clip` : `${chosen[0].name}${chosen.length > 1 ? ` at ${chosen.length - 1} pang clip` : ''}`}`);
    lastEdit = { text: 'Tapos na ang edit.', problem: '', fresh: true };
    const steps = after;
    after = [];
    if (steps.length) { render(); await editProject(steps); }
  }
  render();
  return problem;
}
async function returnStory(old) {
  await (old ? store.write('story', old) : store.erase('story')).catch(() => {});
  await store.erase('storyKeep').catch(() => {});
}

/* ---------- AI video bot ---------- */

let genMade = ''; // what it finished last, told when it stops
generator = createGenerator({
  $, make, status, ready: passwordReady, show: showScreen, note: (text, bad = false) => { if (bad || !working.has('gen')) { genMade = ''; note('gen', text, { bad }); } else genMade = text; }, isBusy: () => busy || nodesHere || Boolean(stopEdit),
  working: (words) => { if (words) { working.set('gen', words); during(words); } else { if (genMade) note('gen', genMade); genMade = ''; working.delete('gen'); } showFloor(); },
  edit: (scenes, shape) => editChosen({ scenes, shape }),
  async ask(path, body, headers = {}) {
    const response = await fetch(`api/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || ''), ...headers },
      body: JSON.stringify(body),
    }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); });
    if (response.ok) return response;
    if (response.status === 401) sessionStorage.removeItem(PASSWORD);
    const { error } = await response.json().catch(() => ({}));
    throw Object.assign(new Error(error || `Nagka-error ang server (${response.status}).`), { status: response.status });
  },
});
$('sceneAgainAll').addEventListener('click', () => generator.again());
for (const id of ['genBack', 'shotsBack']) $(id).addEventListener('click', () => showScreen(result ? 'screenDone' : 'screenStart'));

// Videos shared to the installed app: clips the AI Video bot waits for, or a new edit.
async function takeShared() {
  const files = await store.read('shared').catch(() => null);
  if (!files?.length) return false;
  await store.erase('shared');
  opening = false;
  if (generator.wants()) await generator.receive(files);
  else chooseVideo(files);
  showSide('video');
  return true;
}
navigator.serviceWorker?.register('sw.js', { type: 'module' }).catch((error) => console.warn(error));
addEventListener('hashchange', () => { if (location.hash === '#shared') takeShared(); });
$('reviseVideo').addEventListener('click', async () => {
  const wish = $('videoWish').value.trim();
  if (!wish) return status('Isulat muna kung ano ang gusto mong baguhin.', true);
  if (nodesHere) return status(NODES_BUSY, true);
  if (busy || stopEdit) return status('Tapusin muna ang ginagawa.', true);
  if (!await passwordReady()) return undefined;
  if (!await editProject([{ bot: 'revise', task: wish }])) $('videoWish').value = '';
  return undefined;
});
// The bots of these steps work on the open video, one after the other, and it is exported once. Returns how many could not finish.
let lastEdit = { text: '', problem: '', fresh: false }; // what the last edit did, for the chat
// files: a new video to work on, in place of the open one, which goes to the library first.
async function editProject(steps, files = null) {
  if (files && has && !await makeRoom()) { lastEdit = { text: '', problem: 'Hindi maitabi ang dating project.', fresh: false }; return steps.length; }
  const todo = [...steps].sort((a, b) => EDIT_ORDER.indexOf(a.bot) - EDIT_ORDER.indexOf(b.bot));
  const before = files ? { result: null, project: null, settings: null } : { result, project, settings: localStorage.getItem('editor-settings') };
  const same = !files && result?.sources && result.sources === sourcesOf(project);
  const did = [];
  const bad = [];
  let next = null;
  halted = false;
  const problem = await onScreen(async (onStep, signal) => {
    if (files) { result = null; await store.erase(); }
    const password = sessionStorage.getItem(PASSWORD);
    const state = todo.map(({ bot }) => ({ name: BOTS[bot].name, result: '', state: '' }));
    let at = -1;
    let words = '';
    let picture = null;
    const tell = (view, say, part = 0) => onStep({
      bots: [at < 0 ? 'editor' : at < todo.length ? todo[at].bot : 'export'], text: at < 0 ? 'Binubuksan ang video' : at < todo.length ? DOING[todo[at].bot] : 'Ini-export ang video',
      detail: at < 0 ? '' : `Hakbang ${at + 1} sa ${todo.length + 1}`, part: Math.max(0, at + (at === todo.length ? part : 0)) / (todo.length + 1), view: picture || view, say: words || say, steps: state,
    });
    next = await onBench(files ? { files } : { saved: true }, password, ({ view, say, part }) => tell(view, say, part), signal, async (bench) => {
      let changed = false;
      const ask = {
        shots: (video) => askBot({ bot: 'broll', video, to: 'tl' }),
        picture: (prompt, shape) => askPicture(prompt, shape, { signal, password }),
      };
      for (const { bot, task, file } of todo) {
        at++;
        state[at].state = 'now';
        for (let attempt = 1; ; attempt++) {
          tell(bench.ed.canvas, '');
          try {
            const made = file ? await putVoice(bench.ed, file) : await workOn(bot, task, bench, ask, (say, view = null) => { words = say; picture = view; tell(bench.ed.canvas, say); }, signal);
            changed ||= made.changed;
            state[at].result = made.text;
            did.push({ bot, task, text: made.text, script: made.script });
          } catch (error) {
            if (error.stopped || signal.aborted) throw error;
            if (LIMIT.test(error.message) && attempt < 3) {
              words = 'Naabot ang limit ng libreng AI. Magpapatuloy pagkalipas ng isang minuto…';
              bench.fresh();
              const until = Date.now() + 61000;
              await bench.until(() => Date.now() > until);
              words = '';
              continue;
            }
            state[at].result = 'hindi natuloy';
            bad.push({ bot, text: error.message });
          }
          break;
        }
        words = '';
        picture = null;
        state[at].state = 'done';
      }
      at++;
      bench.fresh();
      if (!changed) return null;
      const made = await bench.export();
      await bench.saved();
      return made;
    });
  });
  halted = Boolean(problem);
  lastEdit = { text: '', problem, fresh: Boolean(next) };
  if (problem) {
    if (before.result) await restore(before); else if (!files) { await store.write('project', before.project).catch(() => {}); if (before.settings) localStorage.setItem('editor-settings', before.settings); await loadProject(); showScreen('screenStart'); }
    showScreen(before.result ? 'screenDone' : 'screenStart', problem);
    todo.forEach(({ bot, task }) => { const step = office.plan.find((s) => s.bot === bot && s.task === task); if (step) step.said = `Hindi natuloy: ${problem}`; });
  } else {
    for (const { bot, task, text } of did) {
      finish(bot, task, [{ title: 'Ginawa sa video', text }, ...(EDITS(bot) ? [] : office.results[bot]?.parts || [])]);
      const step = office.plan.find((s) => s.bot === bot && s.task === task);
      if (step) step.said = text;
    }
    for (const { bot, text } of bad) {
      note(bot, `Hindi natuloy: ${text}`, { bad: true, task: todo.find((s) => s.bot === bot)?.task });
      const step = office.plan.find((s) => s.bot === bot && !s.done);
      if (step) step.said = `Hindi natuloy: ${text}`;
    }
    const list = [...did.map(({ bot, text }) => `${BOTS[bot].name}: ${text}`), ...bad.map(({ bot, text }) => `${BOTS[bot].name}: hindi natuloy. ${text}`)];
    lastEdit.text = list.join('\n');
    lastEdit.scripts = did.map((d) => d.script).filter(Boolean);
    if (next) {
      older = files ? null : before;
      showResult({ ...(same ? result : {}), ...next, handed: '', at: Date.now(), did: list, sources: sourcesOf(project) });
      keepResult();
    } else if (result) showResult({ ...result, did: list });
    else showScreen('screenStart', list.join(' '));
  }
  save();
  render();
  return problem ? todo.length : bad.length;
}
async function restore(before) {
  await store.write('project', before.project).catch(() => {});
  if (before.settings) localStorage.setItem('editor-settings', before.settings);
  await loadProject();
  if (before.result) showResult(before.result); else { result = null; showScreen('screenStart'); }
}
$('undoRevise').addEventListener('click', undoEdit);
async function undoEdit() {
  const before = older;
  older = null;
  await restore(before);
  if (result) keepResult(); else store.erase('result').catch(() => {});
  status('Naibalik ang dating video.');
}
$('stopWork').addEventListener('click', () => stopEdit?.());

$('sendNight').addEventListener('click', async () => {
  if (busy || stopEdit) return status('Tapusin muna ang ginagawa.', true);
  if (await passwordReady()) await sendNight();
  return undefined;
});
// Sends the chosen videos to the cloud. Returns why not, or nothing.
async function sendNight() {
  busy = true;
  stopEdit = () => {};
  $('stopWork').hidden = true;
  working.set('night', 'Tinatanggap…');
  $('workText').textContent = 'Ipinapadala sa 24/7 bot…';
  $('workDetail').textContent = 'Iwanang bukas ang page hanggang matapos.';
  $('workPart').value = 0;
  showScreen('screenWork');
  let problem = '';
  try {
    while (chosen.length) { // a file that was sent leaves the list, so trying again does not send it twice
      const [file] = chosen;
      if (chosen.length > 1) $('workDetail').textContent = `${chosen.length} pa ang ipapadala. Iwanang bukas ang page.`;
      const { url } = await askBox({ action: 'send', name: file.name, size: file.size, spoken: 'auto', texts: $('videoTexts').value, music: $('videoMusic').value, look: $('videoLook').value, aspect: $('videoSize').value });
      await upload(url, file, (part) => { $('workPart').value = part; });
      note('night', `Tinanggap ang video: ${file.name}`);
      chosen.shift();
    }
    status('Naipadala na. Puwede mo nang patayin ang phone. Nasa 24/7 page ang resulta.');
  } catch (error) { problem = error.message; note('night', `Hindi naipadala: ${problem}`, { bad: true }); }
  working.delete('night');
  stopEdit = null;
  busy = false;
  if (problem) showClips();
  showScreen(problem ? 'screenPlan' : 'screenStart', problem);
  if (!problem) refreshNight();
  return problem;
}
let inbox = null; // of the bots that answer: { comment, dm, today, on }
let auto = null; // made below, when the page knows the site
function renderBots() {
  const posts = loadPosts();
  const waiting = posts.filter((p) => !isDone(p));
  const due = waiting.filter((p) => p.at <= Date.now()).length;
  const captions = project?.captions?.length;
  const effects = project?.passed?.effects === 'done';
  const answering = (id) => inbox?.on && Object.hasOwn(inbox, id) && (inbox[id] ? `${inbox[id]} naghihintay ng OK mo` : `Nakabantay. ${inbox.today} nasagot ngayong araw.`);
  const state = { // what is known about the work of a bot, better than when it last worked
    edit: effects && 'Tapos na ang effects ng project na ito.',
    caption: captions > 0 && `${captions} caption ang nagawa.`,
    comment: answering('comment'),
    dm: answering('dm'),
    schedule: waiting.length > 0 && `${waiting.length} naghihintay. Susunod: ${when(waiting[0].at)}`,
    posting: due > 0 && `${due} dapat nang i-post ngayon.`,
  };
  const line = (...ids) => ids.map((id) => [id, BOTS[id].name, state[id] || auto?.planOf(id) || (id === 'night' ? cloud : office.results[id] ? `Huling gawa: ${when(office.results[id].at)}` : BOTS[id].about || EDITOR_BOTS[id][1]), `#${id}`, id !== 'night' && id !== 'posting' && Boolean(state[id] || office.results[id]), id === 'posting' && due > 0]);
  crew = new Map(line(...Object.keys(WRITERS), ...EDITING, 'seo', 'schedule', 'posting', 'night').map((b) => [b[0], b]));
  $('toPosts').textContent = due ? `Schedule (${due})` : 'Schedule';
  $('toPosts').classList.toggle('due', due > 0); $('deckMore').classList.toggle('waits', due > 0);
  showFloor();
}

function change(id, update) {
  savePosts(loadPosts().flatMap((p) => (p.id === id ? update(p) : [p])));
  render();
}

function row(post) {
  const due = post.at <= Date.now() && !isDone(post);
  const li = make('li', '', due ? 'alert' : isDone(post) ? 'done' : '');
  const time = Object.assign(make('input', ''), { type: 'datetime-local', value: fieldTime(post.at) });
  time.addEventListener('change', () => { if (time.value) change(post.id, (p) => [{ ...p, at: new Date(time.value).getTime() }]); });
  const label = make('label', due ? 'Oras na! ' : 'Oras ');
  label.append(time);
  li.append(make('h3', post.title), label);
  for (const id of post.platforms) {
    const { name, url } = PLATFORMS.find((p) => p.id === id);
    const line = make('div', '', 'line');
    const go = Object.assign(make('a', `Kopyahin at buksan ang ${name}`, 'button'), { href: url, target: '_blank', rel: 'noopener' });
    go.addEventListener('click', () => {
      navigator.clipboard?.writeText(post.text).then(() => status('Nakopya ang text. Piliin ang video at i-paste ito.'), () => status('Hindi nakopya ang text. Buksan ang "Text ng post" at kopyahin.', true));
    });
    const box = Object.assign(make('input', ''), { type: 'checkbox', checked: post.posted.includes(id) });
    box.addEventListener('change', () => change(post.id, (p) => [{ ...p, posted: box.checked ? [...p.posted, id] : p.posted.filter((x) => x !== id) }]));
    const check = make('label', '', 'check');
    check.append(box, ` Na-post na sa ${name}`);
    line.append(go, check);
    li.append(line);
  }
  const more = make('details', '');
  const text = Object.assign(make('textarea', ''), { rows: 6, value: post.text });
  text.setAttribute('aria-label', 'Text ng post');
  text.addEventListener('change', () => change(post.id, (p) => [{ ...p, text: text.value }]));
  const buttons = make('div', '', 'actions');
  const remove = Object.assign(make('button', 'Burahin'), { type: 'button' });
  remove.addEventListener('click', () => { if (confirm(`Burahin sa schedule ang "${post.title}"?`)) change(post.id, () => []); });
  buttons.append(Object.assign(make('a', 'Ilagay sa Google Calendar', 'button'), { href: calendarLink(post), target: '_blank', rel: 'noopener' }), remove);
  more.append(make('summary', 'Text ng post at calendar'), text, buttons);
  li.append(more);
  return li;
}

function render() {
  const posts = loadPosts();
  $('noPosts').hidden = posts.length > 0;
  $('calendar').hidden = !posts.some((p) => !isDone(p));
  $('queue').replaceChildren(...[...posts.filter((p) => !isDone(p)), ...posts.filter(isDone)].map(row));
  renderBots();
}

$('calendar').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([calendarFile(loadPosts().filter((p) => !isDone(p)))], { type: 'text/calendar' }));
  link.download = 'mga-post.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  status('Na-download ang calendar file. Buksan ito para mailagay sa calendar ng phone.');
});

$('where').append(...PLATFORMS.map(({ id, name }) => {
  const label = make('label', '', 'check');
  label.append(Object.assign(make('input', ''), { type: 'checkbox', value: id }), ` ${name}`);
  return label;
}));
$('at').value = fieldTime(soon(1, 19));
$('add').addEventListener('submit', (e) => {
  e.preventDefault();
  const platforms = [...$('where').querySelectorAll('input:checked')].map((i) => i.value);
  if (!platforms.length) return status('Pumili ng kahit isang platform.', true);
  addPost({ title: $('title').value.trim(), text: $('text').value.trim(), platforms, at: new Date($('at').value).getTime() });
  $('add').reset();
  $('at').value = fieldTime(soon(1, 19));
  $('manual').open = false;
  render();
  status('Naka-schedule na.');
});

render();
// A post becomes due while the page is open.
setInterval(() => { if (!document.hidden && !$('queue').contains(document.activeElement)) render(); }, 60000);

// The daily round and the automations of the nodes, from the site.
let cloudJobs = [];
let reported = [];
auto = createAutoOffice({
  ask: (values) => askBox(values), ready: passwordReady,
  tell(r) { if (!chatting?.room.all) group.add(ALL, { from: r.bot, text: r.text, at: r.at, bad: r.bad, link: ['#auto', 'Buksan ang mga ulat'] }); },
  log(entries) { reported = entries; logbook.cloud([...cloudJobs, ...reported]); },
  changed: (autos) => { autoList = autos; floor.news?.({ autos }); renderBots(); },
});
const loadAuto = () => (sessionStorage.getItem(PASSWORD) ? auto.load().catch((error) => console.warn(error)) : undefined);
async function refreshNight() {
  if (!sessionStorage.getItem(PASSWORD)) return;
  inbox = await askBox({ action: 'replyCount' }).catch(() => inbox);
  const { jobs, why } = await askBox({ action: 'list' }).catch((error) => ({ why: error.message }));
  if (!jobs) { floor.news?.({ shut: /lalagyan|storage/i.test(why || '') }); return; } cloudList = jobs; floor.news?.({ jobs, shut: false });
  const count = (...names) => jobs.filter((j) => names.includes(j.status)).length;
  const { step, nodes } = jobs.find((j) => j.status === 'working') || {};
  nightWorks = count('working') > 0 && (nodes ? 'Ginagawa ang Nodes mo sa cloud' : 'Nag-e-edit ng video sa cloud');
  if (!nodesHere) { nodeWork.clear(); if (step) nodeWork.set(BOT_OF[step], `${TYPES[step].name}, sa cloud`); floor.stage?.(step && nightWorks ? [step] : []); }
  cloudJobs = jobs.map(({ id, sent, name, status: state, nodes: graph, step: at, note: why, posted = [], missed = [] }) => ({
    id, bot: 'night', from: '24/7', at: sent, state: { working: 'now', waiting: 'wait', failed: 'bad' }[state] || 'done',
    text: [graph ? name.replaceAll('-', ' ') : name, state === 'working' && at && `Ginagawa: ${TYPES[at]?.name || 'Nodes'}`, why && (why === 'walang-boses' ? 'Walang narinig na nagsasalita' : 'Hindi natuloy ang edit'), posted.length && `Na-post sa ${posted.length} app`, missed.length && `Hindi na-post sa ${missed.length} app`].filter(Boolean).join('. '),
  }));
  logbook.cloud([...cloudJobs, ...reported]);
  waitingNight = count('working', 'waiting') > 0;
  cloud = `${count('waiting', 'working')} nakapila, ${count('done')} tapos na.`;
  renderBots();
}
// What the owner can do from the room itself: one more video now, and posting a finished one.
floor.news?.({ act: {
  // An order that was written in the room goes the same way as one in the chat. Returns why it could not be sent.
  order(text) { $('groupTo').value = ''; $('groupInput').value = text; $('groupRun').click(); return $('groupStatus').classList.contains('bad') ? $('groupStatus').textContent : ''; },
  chat() { showSide('chat'); },
  async make(id) { if (!await passwordReady()) throw new Error('Mag-sign in muna.'); const { topic, list } = await askBox({ action: 'autoNow', id }); autoList = list; floor.news?.({ autos: list }); refreshNight(); return topic; },
  async post(job, platform, video) {
    if (!await passwordReady()) throw new Error('Mag-sign in muna.'); const words = job.files['post.txt'] ? await fetch(job.files['post.txt'].url).then((r) => (r.ok ? r.text() : '')).catch(() => '') : ''; const again = (job.posted || []).includes(platform); if (again && !confirm('Na-post na ito roon. Ituloy pa rin?')) return;
    openPublish({ platform, video: platform === 'tiktok' ? video : null, from: { job: job.id, file: 'video.mp4' }, name: 'video.mp4', ...splitPost(words, 1), again, cover: platform === 'youtube' && Boolean(job.files['thumbnail.jpg']), ready: passwordReady, done: (url) => { note('posting', `Na-post: ${url}`); refreshNight(); } });
  },
} });
refreshNight();
setInterval(() => { if ((waitingNight || inbox?.on) && !document.hidden) refreshNight(); }, 90000);
loadAuto(); loadChannel();
setInterval(() => { if (!document.hidden) loadChannel(); }, 10 * 60000);
setInterval(() => { if (!document.hidden) loadAuto(); }, 10 * 60000);

/* ---------- the whole office at once, and then Claude ---------- */

const HAND = 'office-hand';
let hand = { how: 'ask', where: 'YouTube' };
try { hand = { ...hand, ...JSON.parse(localStorage.getItem(HAND)) }; } catch { /* nothing usable saved */ }
for (const [id, name] of [['handHow', 'how'], ['handWhere', 'where']]) {
  $(id).value = hand[name];
  if (!$(id).value) $(id).selectedIndex = 0;
  $(id).addEventListener('change', () => { hand[name] = $(id).value; localStorage.setItem(HAND, JSON.stringify(hand)); renderRun(); });
}
// Who has something to do: [who, what].
function waitingWork() {
  const list = [];
  if (!$('screenPlan').hidden && chosen.length) list.push(['editor', chosen.length > 1 ? `${chosen.length} clip` : chosen[0].name]);
  if (generator?.left()) list.push(['gen', generator.left() === 'edit' ? 'handa nang i-edit' : `${generator.left()} clip`]);
  for (const { bot, done } of office.plan) if (!done) list.push([bot, '']);
  return list;
}
function mayHand() { return Boolean(result?.video && !result.handed && $('handHow').value); }
function names(list) { return list.map(([bot, what]) => (what ? `${nameOf(bot)} (${what})` : nameOf(bot))).join(', '); }
function renderRun() {
  const list = waitingWork();
  $('officeRun').textContent = officeRun ? (officeRun.stopped ? 'Itinitigil…' : 'Itigil') : 'Run bot office';
  $('officeRun').classList.toggle('primary', !officeRun);
  $('officeRun').disabled = Boolean(officeRun?.stopped) || handing;
  $('handHow').disabled = $('handWhere').disabled = Boolean(officeRun) || handing;
  $('handWhere').parentElement.hidden = !$('handHow').value;
  const now = [...atWork().keys()].map(nameOf);
  $('runBar').hidden = !officeRun && !officeSaid && !list.length;
  $('runSay').textContent = officeRun ? `${now.length ? `Gumagawa: ${now.join(', ')}.` : 'Inihahanda…'}${list.length ? ` ${list.length} pa ang naghihintay.` : ''}`
    : officeSaid || (list.length ? `May gagawin: ${names(list)}. Pindutin ang Run bot office.` : '');
  $('runClear').hidden = Boolean(officeRun) || busy;
  $('handOpen').hidden = !mayHand() || Boolean(officeRun) || !officeSaid;
  $('handBox').hidden = !mayHand() || Boolean(officeRun);
  $('handNone').hidden = !$('handBox').hidden || !$('handHow').value;
  $('toHand').classList.toggle('due', mayHand()); floor.news?.({ hand: mayHand() });
  if (!$('handBox').hidden && $('handBox').dataset.at !== String(result.at)) { $('handBox').dataset.at = result.at; $('handTitle').value = splitPost(result.post || '').title; }
  $('handGo').textContent = handing ? 'Ipinapadala…' : `Ipadala kay Claude para sa ${$('handWhere').value}`;
  $('handGo').disabled = handing;
}
async function giveClaude(title) {
  const video = result;
  handing = true;
  working.set('posting', 'Ipinapadala kay Claude…');
  showFloor();
  try {
    await handToClaude({ where: $('handWhere').value, video: video.video, title, text: splitPost(video.post || '').text, onSay: (say) => { working.set('posting', say); renderBoard(); } });
    video.handed = $('handWhere').value;
    if (video === result) keepResult();
    note('posting', `Ipinasa kay Claude ang video para sa ${video.handed}`);
    officeSaid = CLAUDE_SAYS;
    return true;
  } catch (error) { officeSaid = `Hindi naipasa kay Claude: ${error.message}`; note('posting', officeSaid, { bad: true }); status(error.message, true); return false; } finally {
    handing = false;
    working.delete('posting');
    showFloor();
  }
}
$('handGo').addEventListener('click', async () => {
  const title = $('handTitle').value.trim();
  if (!title) { $('handTitle').focus(); status('Isulat muna ang title ng video.', true); return; }
  if (await passwordReady() && await giveClaude(title)) $('handDialog').close();
});
$('handOpen').addEventListener('click', () => $('handDialog').showModal());
// Takes away what was said, and the work that still waits.
$('runClear').addEventListener('click', () => {
  const waiting = office.plan.filter((s) => !s.done);
  const film = generator?.left();
  const names = [...(film ? ['ang AI video na hindi pa na-e-edit'] : []), ...waiting.map((s) => nameOf(s.bot))];
  if (names.length && !confirm(`Alisin ang mga naghihintay? (${names.join(', ')})`)) return;
  if (film) { generator.drop(); showScreen(result ? 'screenDone' : 'screenStart'); $('screen').hidden = true; tidySide(); }
  office.plan = office.plan.filter((s) => s.done);
  after = [];
  officeSaid = '';
  if (!$('screenPlan').hidden) { chosen = []; showScreen(result ? 'screenDone' : 'screenStart'); $('screen').hidden = true; tidySide(); }
  save();
  renderBots();
});
$('handWatch').addEventListener('click', () => { $('handDialog').close(); showScreen('screenDone'); showSide('video'); $('doneVideo').play().catch(() => {}); });
async function runOffice() {
  if (officeRun) {
    officeRun.stopped = true;
    generator.halt();
    stopEdit?.();
    renderRun();
    return;
  }
  officeSaid = '';
  if (nodesHere) { status(NODES_BUSY, true); return; }
  if (busy || stopEdit || handing) { // pressed while they are at work: the rest follows by itself
    const turn = { stopped: false };
    officeRun = turn;
    status('Tatapusin muna ang ginagawa, tapos itutuloy ang mga naghihintay.');
    renderRun();
    while ((busy || stopEdit || handing) && !turn.stopped) await pause(500);
    officeRun = null;
    if (turn.stopped || !waitingWork().length) { officeSaid = turn.stopped ? 'Itinigil.' : 'Tapos na ang lahat.'; showFloor(); return; }
  }
  const list = waitingWork();
  if (!list.length) {
    if (mayHand()) $('handDialog').showModal(); else { status('Walang naghihintay na gawain. Mag-upload ng video, o isulat sa Bot chat ang gusto mong ipagawa.'); showSide('chat'); $('groupInput').focus({ preventScroll: true }); }
    renderRun();
    return;
  }
  if (!await passwordReady()) return;
  const me = { stopped: false };
  officeRun = me;
  const held = [];
  const before = result;
  const had = office.plan.filter((s) => s.done).length;
  log.say('manager', `Run bot office: ${names(list)}`);
  showFloor();
  try {
    if (!$('screenPlan').hidden && chosen.length) { // an uploaded video first, the steps of the plan work on it
      const problem = await editChosen();
      if (problem) held.push(`Video Editor: ${problem}`);
    }
    if (!me.stopped && generator.left()) {
      const problem = await generator.complete();
      if (problem) held.push(`AI Video: ${problem}`);
    }
    if (!me.stopped && office.plan.some((s) => !s.done)) await carryOut();
  } catch (error) { console.warn(error); held.push(error.message); }
  officeRun = null;
  const left = office.plan.filter((s) => !s.done);
  const finished = office.plan.filter((s) => s.done).length - had;
  const fresh = result && result !== before;
  held.push(...left.filter((s) => s.said).map((s) => `${nameOf(s.bot)}: ${s.said}`));
  officeSaid = [me.stopped ? 'Itinigil.' : '', finished > 0 ? `${finished} gawain ang natapos.` : '', fresh ? 'Tapos na ang video.' : '', held.join(' ')].filter(Boolean).join(' ') || 'Tapos na ang lahat.';
  if (!me.stopped && fresh && mayHand() && $('handHow').value === 'now') {
    const title = splitPost(result.post || '').title;
    if (title) await giveClaude(title); else officeSaid += ' Isulat ang title para maipasa kay Claude.';
  } else if (mayHand()) officeSaid += ' Panoorin muna, tapos ipasa kay Claude.';
  group.add(ALL, { from: 'manager', text: officeSaid, ...(fresh && videoOf()) }, fresh ? result.video : null);
  showFloor();
}
$('officeRun').addEventListener('click', runOffice);

/* ---------- a file dropped on the office ---------- */

const carries = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
let over = null; // the robot under the file
function dropping(on, seat = null) {
  $('dropHere').hidden = !on;
  if (over !== seat) { over?.classList.remove('over'); seat?.classList.add('over'); over = seat; }
}
document.addEventListener('dragover', (e) => {
  if (!carries(e)) return;
  e.preventDefault(); // otherwise the browser opens the file in place of the page
  dropping(!document.querySelector('dialog[open]') && !e.target.closest?.('#side'), e.target.closest?.('.seat'));
});
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) dropping(false); });
document.addEventListener('drop', (e) => {
  dropping(false);
  if (!carries(e) || e.defaultPrevented) return; // the open desk and the video part take their own
  e.preventDefault();
  const files = [...e.dataTransfer.files];
  const videos = files.filter((f) => f.type.startsWith('video/'));
  const [file] = files.filter((f) => MEDIA.test(f.type));
  if (!file) { status(ONLY, true); return; }
  const seat = e.target.closest?.('.seat');
  if (seat) { openDesk(seat.dataset.id); takeFile(file); } else if (videos.length && !e.target.closest?.('#side')) {
    uploads.take(videos);
    if (!$('upDialog').open) $('upDialog').showModal();
  } else { showSide('chat'); attachGroup(file); }
});

/* ---------- the node page at work ---------- */

// The node page lays its results on the desks by itself, also when no office is open.
function takeDesks() {
  try {
    const { results } = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const [bot, made] of Object.entries(results || {})) if (Object.hasOwn(BOTS, bot) && Array.isArray(made?.parts) && !(office.results[bot]?.at >= made.at)) office.results[bot] = made;
  } catch { /* nothing usable */ }
}
addEventListener('storage', (e) => { if (e.key === KEY) { takeDesks(); renderBots(); } else if (e.key === 'editor-posts') render(); });

const embedded = window.parent !== window; // the minimized node page shows the office
document.body.classList.toggle('embedded', embedded);
const kinds = new Map(); // the nodes at work now
listen({
  now({ type, say, part }) {
    const bot = BOT_OF[type];
    const live = type.startsWith('live-'); // the nine bots of the live editor work side by side
    const text = `${live ? 'Live editor' : TYPES[type].name}: ${say}${part > 0 && !say.includes('%') ? ` ${Math.round(part * 100)}%` : ''}`;
    if (nodeWork.get(bot) === text) return;
    kinds.set(type, Date.now()); if (!live) for (const k of kinds.keys()) if (k !== type) kinds.delete(k); floor.stage?.([...kinds.keys()]);
    const next = !nodesHere || !nodeWork.has(bot);
    nodesHere = true;
    if (!live) nodeWork.clear();
    nodeWork.set(bot, text);
    if (next) { showFloor(); if (embedded) floor.look(bot); } else { floor.set(bot, 'working', text); renderBoard(); }
  },
  picture(message) {
    this.now(message);
    floor.show(BOT_OF[message.type], message.small);
    message.small.close();
  },
  done({ type }) { // the page at work writes in the log by itself
    takeDesks(); kinds.delete(type); floor.stage?.([...kinds.keys()]);
    if (type.startsWith('live-')) { nodeWork.delete(BOT_OF[type]); showFloor(); }
  },
  end() {
    takeDesks(); kinds.clear(); floor.stage?.([]);
    nodesHere = false;
    nodeWork.clear();
    showFloor();
  },
});
if (embedded) { // its links must not open inside the small window
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link || link.target || link.download || link.getAttribute('href')[0] === '#' || e.defaultPrevented) return;
    e.preventDefault();
    if (new URL(link.href).pathname.endsWith('/nodes.html')) window.parent.dispatchEvent(new Event('nodes-open')); else window.parent.location.href = link.href;
  });
}
const kept = await store.read('storyKeep').catch(() => null);
if (kept) await returnStory(kept); // the page was closed in the middle of an edit
const unfinished = await generator.restore();
if (!await takeShared()) {
  const saved = await store.read('result').catch(() => null);
  if (unfinished) generator.open();
  else if (saved?.video && !chosen.length) showResult(saved);
}
opening = false;
showFloor();
async function runFromLink() {
  if (location.hash !== '#run') return;
  history.replaceState(null, '', location.pathname);
  if (!officeRun) await runOffice();
}
addEventListener('hashchange', runFromLink);
function postsFromLink() {
  if (location.hash !== '#posts') return;
  history.replaceState(null, '', location.pathname);
  if (!$('postsDialog').open) $('postsDialog').showModal();
}
addEventListener('hashchange', postsFromLink);
function autoFromLink() { if (location.hash !== '#auto') return; history.replaceState(null, '', location.pathname); auto.open(); }
addEventListener('hashchange', autoFromLink);
autoFromLink();
postsFromLink();
await runFromLink();
// What was planned and not finished goes on by itself in an automatic office. Films that may cost money wait for the owner.
if (auto.isOn() && !officeRun && !embedded && sessionStorage.getItem(PASSWORD) && !generator.left() && $('screenPlan').hidden && office.plan.some((s) => !s.done && !s.said)) { group.add(ALL, { from: 'manager', text: 'Itutuloy namin ang mga gawaing hindi pa tapos.' }); runOffice(); }
// What Claude ordered in a chat goes to the Nodes, which show this office while they work.
if (!embedded) {
  const { watchOrders } = await import('./claude-orders.js');
  watchOrders({ ask: (values) => askBox(values), free: () => !busy && !nodesHere && !officeRun && !stopEdit && !handing && Boolean(sessionStorage.getItem(PASSWORD)) && !document.querySelector('dialog[open]') && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName), go: async ({ id, title }) => { status(`Utos ni Claude: ${title}. Sinisimulan na ng mga bot.`); await pause(1200); location.href = `nodes.html#plan=${id}`; } });
}
