// The inbox of the unattended editor. Videos wait in private storage until the cloud worker (auto/worker.mjs) edits them.
// Everything about a job is in the names of its files: job/<id>/in|out|state/<name>. Files delete themselves after a week.
import { del, get, issueSignedToken, list, presignUrl, put } from '@vercel/blob';
import { forget as lose, keep, recall } from './_keep.js';
import { randomBytes } from 'node:crypto';
import { MOOD_NAMES } from '../music.js';
import { ancestors, filmNode, gatesOf, goesAlone, readGraph, speaksGoogle, splitPost, TYPES } from '../graph.js';
import { LOOKS } from '../plan.js';
import { SHORT_LENGTHS } from '../shorts.js';
import { again, drop, give, given, report, rewrite, rules, take } from './_claude.js';
import { linkInfo } from './_link.js';
import { addOrder, orders, takeOrder } from './_orders.js';
import { addDue, dueRound } from './_due.js';
import { dueOf } from '../post-time.js';
import { remember, tooClose } from './_original.js';
import { connectorKey, mcp } from './_mcp.js';
import { oauth, oauthPart } from './_oauth.js';
import { autoProblem, isDueNow, loadAutos, MOST as MOST_AUTOS, nextOfAuto, readAuto, saveAutos, shown } from './_auto.js';
import { ask } from './_gateway.js';
import { DUTIES, goRound, loadOffice, nextRound, officeIsDue, readOffice, saveOffice } from './_office.js';
import { dropLocks, guardActions, guardIsOn, HARD, note, OPEN, unproven } from './_guard.js';
import { stylesSync } from './_styles.js';
import { forgetBrand, giveBrand, keepBrand } from './_brand.js';
import { checkup } from './_checkup.js';
import { ownVoiceActions } from './_ownvoice.js';
import { canSpeak, speechActions } from './_speech.js';
import { graphOf, isDue, loadPilot, nextVideo, readPilot, savePilot } from './_pilot.js';
import { answerNow, clearReplies, replies, replyCount, returnReply, saveReplies, sendReply, skipReply, stopReplies } from './_reply.js';
import { peopleActions } from './_people.js';
import { onlyOwner, outside, ownerActions, ownerBack, ownerByCode } from './_owner.js';
import { denied, fail, groq, MODELS } from './_shared.js';
import { metered } from './_meter.js';
import { accounts, choosePage, connectFacebook, connectMeta, connectYoutube, coverYoutube, commentYoutube, DIRECT, facebookBack, forget, numbers, Problem, publish, publishPhotos, youtubeBack } from './_social.js';
import { trends } from './_trend.js';
import { makePrompt } from './_prompt.js';
import { placeActions, placeOutside, seen } from './_where.js';
import { blockActions, gate, ours, stateFor } from './_block.js';
import { deviceCookie, NO_DEVICE } from './_device.js';
import { isOwner, readOwner } from './_session.js';
import { bantayActions, bantayRound, flopRules, flopsForChat, flopTaken } from './_bantay.js';
import { pulse, studioActions } from './_studio.js';
import { load, save } from './_store.js';
import { askAboutPhishing, event, later, newcomer, watchActions, whoIs } from './_watch.js';

const DAYS = 7;
const MAX_BYTES = 300 * 1024 * 1024;
const MAX_WAITING = 10;
const SIZES = ['original', '9:16', '4:5', '1:1', '16:9'];
const ID = /^\d{13}-[a-z0-9]{8}-(auto|tl|en)-(tl|en)(-[a-z]+(-[a-z]+-[a-z0-9]+(-s\d\d)?)?)?$|^\d{13}-[a-z0-9]{8}-nodes$/; // time, random, spoken language, language of the texts, background music, look, size, short clips of so many seconds; or a graph of the node page, with its videos beside it
const WOKE = 'settings/woke.json'; // when the cloud computer asked for work the last time
const NOTES = ['walang-boses', 'hindi-natuloy'];
const OUTPUTS = { 'video.mp4': 'video/mp4', 'thumbnail.jpg': 'image/jpeg', 'post.txt': 'text/plain' };
const MORE = { 'video-2.mp4': 'video/mp4', 'video-3.mp4': 'video/mp4' }; // only when a long video becomes short clips
const MUSIC = ['ai', ...MOOD_NAMES.map(([id]) => id)];
const HOUR = 3600e3;
const NODE = /^[A-Za-z0-9]{1,12}$/;
const GRAPH = '.nodes.json';
const PLAN = /^[0-9a-f]{18}$/;

async function sign(operation, pathname, options = {}) {
  const validUntil = Date.now() + (operation === 'put' ? 3 : 6) * HOUR;
  const limits = operation === 'put' ? { maximumSizeInBytes: options.maximumSizeInBytes, allowedContentTypes: options.allowedContentTypes } : {};
  const token = await issueSignedToken({ pathname, operations: [operation], validUntil, ...limits });
  return (await presignUrl(token, { operation, pathname, access: 'private', validUntil, ...options })).presignedUrl;
}

// The list of the files is remembered. What this server writes makes it new; a file that a phone or the cloud computer puts there itself does not, so after an upload address was given away it is asked for more often.
const LINE = 'jobs'; const MOVING = 'jobs-moving';
const moved = () => lose(LINE); const moving = () => keep(MOVING, { at: Date.now() }, 3 * 3600);
async function files(fresh) {
  const had = !fresh && await recall(LINE); if (had && Date.now() - had.at < (await recall(MOVING) ? 10 * 60e3 : 6 * HOUR)) return had.blobs;
  const { blobs } = await list({ prefix: 'job/', limit: 1000 }); await keep(LINE, { at: Date.now(), blobs: blobs.map(({ pathname, size }) => ({ pathname, size })) }, 6 * 3600); return blobs;
}
async function jobs(fresh = false) {
  const blobs = await files(fresh);
  const found = new Map();
  const steps = [];
  for (const blob of blobs) {
    const [, id, folder, name] = blob.pathname.split('/');
    if (!ID.test(id) || !name) continue;
    if (!found.has(id)) found.set(id, { id, sent: Number(id.slice(0, 13)), in: null, parts: [], step: '', out: [], tries: [], done: false, failed: null, posted: [], missed: [], covers: [], covered: [], says: [], told: [] });
    const job = found.get(id);
    if (folder === 'in' && id.endsWith('-nodes') && !name.endsWith(GRAPH)) job.parts.push({ path: blob.pathname, name });
    else if (folder === 'in') job.in = { path: blob.pathname, name, size: blob.size };
    if (folder === 'state' && name.startsWith('at-')) steps.push([Number(name.split('-')[2]), job, name.split('-')[1]]);
    if (folder === 'out') job.out.push({ path: blob.pathname, name, size: blob.size });
    if (folder === 'state' && name.startsWith('try-')) job.tries.push(Number(name.slice(4)));
    if (folder === 'state' && name === 'done') job.done = true;
    if (folder === 'state' && /^(posted|missed)-/.test(name)) job[name.slice(0, 6)].push(name.slice(7));
    if (folder === 'state' && /^cover(ed)?-/.test(name)) (name.startsWith('covered-') ? job.covered : job.covers).push(name.slice(name.indexOf('-') + 1));
    if (folder === 'state' && /^(says|told)-/.test(name)) job[name.slice(0, 4)].push(name.slice(5));
    if (folder === 'state' && name.startsWith('failed-')) job.failed = name.slice(7);
  }
  for (const [, job, step] of steps.sort((a, b) => a[0] - b[0])) job.step = step; // the last one counts
  return [...found.values()].sort((a, b) => a.sent - b.sent);
}
const mark = async (id, name) => { const made = await put(`job/${id}/state/${name}`, '1', { access: 'private', allowOverwrite: true, contentType: 'text/plain', ttlDays: DAYS }); await moved(); return made; };
const slug = (name) => name.normalize('NFKD').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'video';
const kindOf = (name) => name.match(/\.(mp4|mov|webm|m4v|mkv)$/i)?.[1].toLowerCase() || 'mp4';
const pictureOf = (name) => name.match(/\.(jpe?g|png|webp)$/i)?.[1].toLowerCase().replace('jpeg', 'jpg'); // the nodes also take photos
// What was posted from a file: <platform>, or <platform>-2 for the second video.
const postName = (platform, file) => `${platform}${file.match(/-\d/)?.[0] || ''}`;
const read = async (path) => { const found = await get(path, { access: 'private' }); return found?.stream ? new Response(found.stream).text() : ''; };
// The graph of a job says where its videos have to go by themselves. exports: the ids of the export nodes in the order of the videos.
// held: the Manager check nodes that found something wrong; what comes after them waits for the owner.
async function postAll(job, exports, held) {
  const { graph } = JSON.parse(await read(job.in.path) || '{}');
  const plan = readGraph(graph);
  const all = plan?.nodes.filter((n) => goesAlone(plan, n)) || [];
  const waits = (n) => ancestors(plan, n.id).some((a) => held.includes(a.id));
  const placeOf = (n) => exports.indexOf(filmNode(plan, n.id)?.id);
  for (const node of all.filter((n) => DIRECT.includes(n.type) && waits(n) && placeOf(n) >= 0)) await mark(job.id, `missed-${postName(node.type, placeOf(node) ? `video-${placeOf(node) + 1}.mp4` : 'video.mp4')}`);
  const own = all.filter((n) => !waits(n));
  const nodes = own.filter((n) => DIRECT.includes(n.type));
  for (const node of own.filter((n) => n.type === 'claude')) {
    const at = placeOf(node);
    const file = at > 0 ? `video-${at + 1}.mp4` : 'video.mp4';
    if (at < 0 || !job.out.some((o) => o.name === file)) continue;
    const { title, text, tags } = splitPost(await read(`job/${job.id}/out/post.txt`));
    await give({ tags, where: node.values.where, title: title || job.in.name.replace(GRAPH, '').replaceAll('-', ' '), text, at: { job: job.id, file } }).catch((error) => console.error('Not given to Claude', error.message));
  }
  if (!nodes.length) return;
  const words = splitPost(await read(`job/${job.id}/out/post.txt`));
  await Promise.all(nodes.map(async (node) => {
    const at = placeOf(node);
    const file = at > 0 ? `video-${at + 1}.mp4` : 'video.mp4';
    const name = postName(node.type, file);
    if (at < 0 || job.posted.includes(name) || !job.out.some((o) => o.name === file)) return;
    const path = `job/${job.id}/out/${file}`;
    try {
      if (!words.title) throw new Error('no title'); // the owner gives it one on the page
      const gate = gatesOf(plan, node.id).find((n) => n.type === 'schedule'); const due = gate && (node.values.privacy || 'public') === 'public' ? dueOf(gate.values, Date.now(), 8) : 0; // the owner lives in the Philippines
      if (due && node.type === 'instagram') { await addDue({ kind: 'post', platform: 'instagram', path, title: words.title, text: words.text, at: due }); await mark(job.id, `posted-${name}`); return; }
      const { url, due: set } = await publish(node.type, { path, link: () => sign('get', path), ...words, privacy: node.values.privacy, due });
      await mark(job.id, `${url ? 'posted' : 'missed'}-${name}`);
      const up = node.type === 'youtube' && url?.match(/youtu\.be\/([\w-]{11})$/)?.[1];
      if (up && words.comment && set) await addDue({ kind: 'comment', video: up, text: words.comment, at: set + 10 * 60e3 }); else if (up && words.comment && node.values.privacy !== 'private') await mark(job.id, `says-${up}`); // the first comment also waits until the video is ready
      const video = file === 'video.mp4' && job.out.some((o) => o.name === 'thumbnail.jpg') && up;
      if (video) await mark(job.id, `cover-${video}`); // YouTube has to finish the video first, so the thumbnail follows in a later round
    } catch (error) {
      console.error('Not posted', node.type, error.message);
      await mark(job.id, `missed-${name}`);
    }
  }));
}
// The thumbnails of what the cloud has posted on YouTube. After six hours it is tried without waiting, and then never again.
async function coverRound() {
  const open = (await jobs()).flatMap((job) => job.covers.filter((v) => !job.covered.includes(v)).map((video) => ({ job, video }))).slice(0, 6);
  for (const { job, video } of open) {
    const { state, why } = await coverYoutube(video, `job/${job.id}/out/thumbnail.jpg`, Date.now() - Math.max(job.sent, ...job.tries) > 6 * HOUR);
    if (state === 'wait') continue;
    await mark(job.id, `covered-${video}`);
    if (state === 'bad') { console.error('Thumbnail', why); later(event('job', `Na-post ang video sa YouTube, pero walang thumbnail: ${why}`, 'warn')); }
  }
}
// The first comments, in the same way.
async function commentRound() {
  const open = (await jobs()).flatMap((job) => job.says.filter((v) => !job.told.includes(v)).map((video) => ({ job, video }))).slice(0, 6);
  for (const { job, video } of open) {
    const { comment } = splitPost(await read(`job/${job.id}/out/post.txt`));
    const { state, why } = await commentYoutube(video, comment, Date.now() - Math.max(job.sent, ...job.tries) > 6 * HOUR);
    if (state === 'wait') continue;
    await mark(job.id, `told-${video}`);
    if (state === 'bad') { console.error('First comment', why); later(event('job', `Na-post ang video sa YouTube, pero walang unang comment: ${why}`, 'warn')); }
  }
}
// A graph that the site makes by itself, for the worker.
async function pilotJob(request, now) {
  const pilot = await loadPilot();
  if (!now && !isDue(pilot)) return {};
  if ((await jobs()).filter(waiting).length >= MAX_WAITING) return { note: 'Puno pa ang pila ng 24/7.' };
  const next = await nextVideo(request, pilot);
  if (!next.graph) return next;
  await queue(next.topic, next.graph);
  return { topic: next.topic };
}
// The automations of the node page. Every one that is due puts one video in the line.
async function autoJobs(request) {
  const autos = await loadAutos();
  const due = autos.filter((a) => isDueNow(a));
  if (!due.length) return;
  let room = MAX_WAITING - (await jobs()).filter(waiting).length;
  for (const auto of due) {
    if (room <= 0) break; // later in the hour that follows
    const next = await nextOfAuto(request, auto);
    autos[autos.indexOf(auto)] = next.auto;
    await saveAutos(autos); // first, so that it is never made twice
    if (next.graph) { await queue(next.topic, next.graph); room -= 1; }
  }
}
// The daily round of the bots of the office.
async function officeRound(request, now = false) {
  const office = await loadOffice();
  if (!now && !officeIsDue(office)) return office;
  if (!now) await saveOffice({ ...office, last: Date.now() }); // first, so that two workers never do it twice
  const all = await jobs();
  const next = await goRound(request, office, { jobs: all, autos: await loadAutos(), waiting, checks: () => checkup({ jobs: all, waiting }) });
  const kept = { ...next, last: now ? office.last : next.last }; // its own time stays when the owner asks for one now
  await saveOffice(kept);
  return kept;
}
// What the page of the office shows. safe: the numbers of the accounts are only for who has passed the second step.
const officeShown = (office, safe) => ({ ...office, next: nextRound(office), reports: office.reports.filter((r) => safe || r.bot !== 'analysis') });
async function queue(topic, graph, results = {}) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}-nodes`;
  await put(`job/${id}/in/${slug(topic)}${GRAPH}`, JSON.stringify({ graph, results }), { access: 'private', contentType: 'application/json', ttlDays: DAYS });
  await moved(); return id;
}
// A stronger version of a weak video, made like those of the auto pilot, but never posted by itself.
async function strongerVideo(topic, { english = false, post = false } = {}) {
  if ((await jobs()).filter(waiting).length >= MAX_WAITING) throw new Problem('Puno pa ang pila ng 24/7. Subukan mamaya.');
  const pilot = await loadPilot(); // in English the cloud has a narrator; its Tagalog voices need the key on the device of the owner
  return queue(topic, graphOf({ ...pilot, ...(english && { to: 'en', voice: pilot.voice || 'troy' }), seconds: '30', style: pilot.style || 'komiks', posts: post ? { youtube: true } : {}, privacy: 'public' }, topic, { toon: { thrill: 'thrill' }, end: [['opening'], ['cta', { what: 'subscribe' }]] }));
}
const MOST_TOPICS = 5;
// Where a finished video is: sent from a page, or made by the worker.
const VIDEO = /^video(-[23])?\.mp4$/;
function pathOf({ post, job, file = 'video.mp4' }) {
  if (PLAN.test(post)) return `post/${post}.mp4`;
  if (ID.test(job) && VIDEO.test(file)) return `job/${job}/out/${file}`;
  throw new Problem('Hindi tama ang video.');
}
const waiting = (job) => job.in && !job.done && !job.failed;

const MAX_PHOTOS = 10;
const PHOTO_BYTES = 8 * 1024 * 1024;
const photoPath = (id, n) => `post/${id}-${n}.jpg`;
const PRIVATE = { headers: { 'cache-control': 'no-store' } };

const actions = {
  // Phone: asks for a place to send a video to.
  async send({ name, size, spoken = 'auto', texts = 'tl', music = '', look = '', aspect = 'original', shorts = '' }) {
    if (typeof name !== 'string' || !Number.isFinite(size) || size <= 0) return fail(400, 'Hindi tama ang video.');
    if (size > MAX_BYTES) return fail(413, 'Hanggang 300 MB lang ang bawat video.');
    if ((await jobs()).filter(waiting).length >= MAX_WAITING) return fail(429, 'May 10 video pang naghihintay. Hintayin munang matapos ang ilan.');
    if (!Object.hasOwn(LOOKS, look) || !SIZES.includes(aspect)) return fail(400, 'Hindi tama ang istilo o sukat.');
    if (shorts !== '' && !SHORT_LENGTHS.includes(Number(shorts))) return fail(400, 'Hindi tama ang haba ng short.');
    const extra = look || aspect !== 'original' || shorts ? `-${look || 'auto'}-${aspect.replace(':', 'x')}${shorts ? `-s${Number(shorts)}` : ''}` : '';
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}-${spoken || 'auto'}-${texts}${extra ? `-${music || 'none'}${extra}` : music ? `-${music}` : ''}`;
    if (music && !MUSIC.includes(music)) return fail(400, 'Hindi tama ang musika.');
    if (!ID.test(id)) return fail(400, 'Hindi tama ang wika.');
    const url = await sign('put', `job/${id}/in/${slug(name.replace(/\.[^.]*$/, ''))}.${kindOf(name)}`, { maximumSizeInBytes: MAX_BYTES, allowedContentTypes: ['video/*'], ttlDays: DAYS });
    await moving(); return Response.json({ id, url });
  },

  // Phone: a graph of the node page. The page sends the videos first and the graph last; without the graph there is no job.
  async sendNodes({ topic, size, files = [] }) {
    if (typeof topic !== 'string' || !Number.isFinite(size) || size <= 0 || size > 30 * 1024 * 1024) return fail(400, 'Masyadong malaki ang mga node. Paikliin ang mga ni-record na boses.');
    if (!Array.isArray(files) || files.length > 24 || files.some((f) => typeof f?.name !== 'string' || !NODE.test(f.node) || !Number.isFinite(f.size) || f.size <= 0)) return fail(400, 'Hindi tama ang mga video.');
    if (files.reduce((sum, f) => sum + f.size, 0) > MAX_BYTES) return fail(413, 'Hanggang 300 MB lang ang lahat ng video sa isang padala.');
    if ((await jobs()).filter(waiting).length >= MAX_WAITING) return fail(429, 'May 10 video pang naghihintay. Hintayin munang matapos ang ilan.');
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}-nodes`;
    const videos = await Promise.all(files.map((f, i) => sign('put', `job/${id}/in/${f.node}-${String(i).padStart(2, '0')}.${pictureOf(f.name) || kindOf(f.name)}`, { maximumSizeInBytes: MAX_BYTES, allowedContentTypes: [pictureOf(f.name) ? 'image/*' : 'video/*'], ttlDays: DAYS })));
    await moving(); return Response.json({ id, videos, plan: await sign('put', `job/${id}/in/${slug(topic)}${GRAPH}`, { maximumSizeInBytes: 30 * 1024 * 1024, allowedContentTypes: ['application/json'], ttlDays: DAYS }) });
  },
  // Worker: which node it is at, so that the office can show it.
  async at({ id, step }) {
    if (!ID.test(id) || !id.endsWith('-nodes') || !Object.hasOwn(TYPES, step)) return fail(400, 'Hindi tama ang hakbang.');
    if (!await keep(`at:${id}`, step, 6 * 3600)) await mark(id, `at-${step}-${Date.now()}`); // only for looking at, so it is not worth a file
    return Response.json({});
  },

  // Phone: the videos and their results.
  async list({ fresh } = {}) {
    const [found, woke, last] = await Promise.all([jobs(fresh === true), load(WOKE).catch(() => null), recall('woke')]);
    const all = found.filter((j) => j.in || j.out.length).reverse();
    return Response.json({
      woke: Math.max(Number(last) || 0, Number(woke?.data?.at) || 0),
      days: DAYS,
      jobs: await Promise.all(all.map(async (j) => ({
        id: j.id,
        sent: j.sent,
        name: j.in?.name.replace(GRAPH, '') || 'video',
        ...(j.id.endsWith('-nodes') && { nodes: true, step: (waiting(j) && await recall(`at:${j.id}`)) || j.step }),
        status: j.done ? 'done' : j.failed ? 'failed' : Date.now() - Math.max(0, ...j.tries) < HOUR ? 'working' : 'waiting',
        note: j.failed,
        began: waiting(j) ? Math.max(0, ...j.tries) : 0,
        again: Boolean(j.failed && j.failed !== 'walang-boses' && j.in),
        posted: j.posted,
        missed: j.missed.filter((name) => !j.posted.includes(name)),
        files: j.done ? Object.fromEntries(await Promise.all(j.out.map(async (o) => [o.name, { size: o.size, url: await sign('get', o.path) }]))) : {},
      }))),
    });
  },

  // The key that lets Claude use the connector; ChatGPT signs in instead.
  key: () => Response.json({ key: connectorKey() }),

  // A plan from a chat app, for the node page.
  async plan({ id }) {
    if (!PLAN.test(id)) return fail(400, 'Hindi tama ang link ng plano.');
    const found = await get(`plan/${id}.json`, { access: 'private' });
    if (!found?.stream) return fail(404, 'Wala na ang planong ito. Humingi ng bagong link sa AI chat.');
    const plan = await new Response(found.stream).json();
    if (plan.go === 'now' && !await takeOrder(id)) plan.go = 'again'; // made by itself only once
    return Response.json(plan, PRIVATE);
  },
  orders: async () => Response.json({ orders: await orders() }, PRIVATE),

  // Phone: a video that did not work out goes back into the line, as it was sent. What was sent is still there, because only a finished one is cleaned up.
  async jobAgain({ id }) {
    const all = await jobs();
    const job = ID.test(id) && all.find((j) => j.id === id);
    if (!job?.in || !job.failed || job.done) return fail(409, 'Wala na ang ipinadalang video. Ipadala ito ulit.');
    if (all.filter(waiting).length >= MAX_WAITING) return fail(429, 'May 10 video pang naghihintay. Hintayin munang matapos ang ilan.');
    const { blobs } = await list({ prefix: `job/${id}/state/`, limit: 100 });
    const old = blobs.filter((b) => /^(failed|try|at)-/.test(b.pathname.split('/').pop()));
    if (old.length) await del(old.map((b) => b.url || b.pathname));
    await moved();
    return Response.json({});
  },

  async remove({ id }) {
    if (!ID.test(id)) return fail(400, 'Hindi tama ang video.');
    const { blobs } = await list({ prefix: `job/${id}/`, limit: 100 });
    if (blobs.length) await del(blobs.map((b) => b.url));
    await moved();
    return Response.json({});
  },

  // Worker: takes the oldest waiting video. One that was started over an hour ago without a result is tried again, three times at most.
  async take(_, request) {
    // Every hour in the memory, once a day in the storage.
    const slept = Date.now() - (Number((await load(WOKE).catch(() => null))?.data?.at) || 0); if (!await keep('woke', Date.now(), 3 * 24 * 3600) || slept > 24 * HOUR) await save(WOKE, { at: Date.now() }).catch((error) => console.warn('Woke', error.message));
    await pulse().catch((error) => console.warn('Pulse', error.message));
    later(bantayRound(request, strongerVideo).catch((error) => console.error('Bantay', error.message))); // beside the work, so that no video waits for it
    await coverRound().catch((error) => console.error('Thumbnail round', error));
    await commentRound().catch((error) => console.error('Comment round', error));
    later(dueRound(sign).catch((error) => console.error('Due round', error.message)));
    await pilotJob(request).catch((error) => console.error('Auto pilot', error));
    await autoJobs(request).catch((error) => console.error('Automation', error));
    await officeRound(request).catch((error) => console.error('Office round', error));
    const open = (await jobs()).some(waiting) || await recall(MOVING); // the files are only counted anew when there may be work
    if (open) for (const job of (await jobs(true)).filter(waiting)) {
      if (Date.now() - Math.max(0, ...job.tries) < HOUR) continue;
      if (job.tries.length >= 3) { await mark(job.id, 'failed-hindi-natuloy'); continue; }
      await mark(job.id, `try-${Date.now()}`); await moving();
      const own = await giveBrand(sign).catch((error) => console.error('Brand', error)); // a video without it is better than none
      const brand = own?.auto ? own : undefined;
      if (job.id.endsWith('-nodes')) {
        const upload = Object.fromEntries(await Promise.all(Object.entries({ ...OUTPUTS, ...MORE }).map(async ([name, type]) => [name, await sign('put', `job/${job.id}/out/${name}`, { maximumSizeInBytes: 2 * MAX_BYTES, allowedContentTypes: [type], allowOverwrite: true, ttlDays: DAYS })])));
        const files = await Promise.all(job.parts.sort((a, b) => Number(a.name.split('-')[1].split('.')[0]) - Number(b.name.split('-')[1].split('.')[0])).map(async (p) => ({ node: p.name.split('-')[0], name: p.name, url: await sign('get', p.path) })));
        return Response.json({ job: { id: job.id, kind: 'nodes', speaks: await canSpeak().catch(() => false), name: job.in.name.replace(GRAPH, ''), plan: await sign('get', job.in.path), files, upload, brand } });
      }
      const [, , spoken, texts, music = 'none', look = 'auto', size = 'original', short = ''] = job.id.split('-');
      const upload = Object.fromEntries(await Promise.all(Object.entries({ ...OUTPUTS, ...(short && MORE) }).map(async ([name, type]) => [
        name, await sign('put', `job/${job.id}/out/${name}`, { maximumSizeInBytes: 2 * MAX_BYTES, allowedContentTypes: [type], allowOverwrite: true, ttlDays: DAYS }),
      ])));
      return Response.json({ job: { id: job.id, name: job.in.name, spoken: spoken === 'auto' ? '' : spoken, texts, music: music === 'none' ? '' : music, look: look === 'auto' ? '' : look, aspect: size.replace('x', ':'), shorts: short.slice(1), download: await sign('get', job.in.path), upload, brand } });
    }
    return Response.json({ job: null });
  },

  // The brand: the settings page keeps it here, the worker and other devices of the owner read it.
  brandSave: async ({ brand }) => Response.json(await keepBrand(brand, sign)),
  brandLoad: async () => Response.json({ brand: await giveBrand(sign) }, PRIVATE),
  async brandDrop() { await forgetBrand(); return Response.json({}); },

  // Worker: reports the end. The sent copy is deleted, because the original is on the phone and space is limited.
  async finish({ id, note, exports = [], held = [] }) {
    const job = ID.test(id) && (await jobs(true)).find((j) => j.id === id);
    if (!job) return fail(404, 'Wala na ang video na ito.');
    if (note !== undefined) {
      if (!NOTES.includes(note)) return fail(400, 'Hindi tama ang dahilan.');
      await mark(id, `failed-${note}`);
      later(event('job', `Hindi natuloy ang isang video sa 24/7: ${job.in?.name.replace(GRAPH, '') || 'video'}`, 'warn'));
      return Response.json({});
    }
    if (!job.out.some((o) => o.name === 'video.mp4')) return fail(409, 'Wala pa ang tapos na video.');
    await mark(id, 'done');
    if (id.endsWith('-nodes') && !job.done && Array.isArray(exports)) await postAll(job, exports, Array.isArray(held) ? held : []).catch((error) => console.error('Posting', error));
    const sent = id.endsWith('-nodes') ? job.parts : [job.in].filter(Boolean); // a graph is small and keeps the name in the list
    if (sent.length) await del(sent.map((f) => f.path));
    await moved();
    return Response.json({});
  },
};

Object.assign(actions, {
  /* ---------- trends, auto pilot and social media ---------- */
  async trend(values, request) {
    const { ideas, error } = await trends(request, values);
    return error || Response.json({ ideas });
  },
  async prompt({ values, used }, request) {
    const { title, prompt, error } = await makePrompt(request, values && typeof values === 'object' ? values : {}, Array.isArray(used) ? used : []);
    return error || Response.json({ title, prompt });
  },
  pilot: async () => Response.json({ pilot: await loadPilot() }),
  // The page does not know what the server has added in the meantime, so that part is kept.
  async savePilot({ pilot }) {
    const { last, used } = await loadPilot();
    const next = readPilot({ ...pilot, last, used, note: '' });
    if (next.on && next.source === 'topics' && !next.topics.length) return fail(400, 'Maglagay muna ng kahit isang paksa.');
    await savePilot(next);
    return Response.json({ pilot: next });
  },
  autos: async () => Response.json({ list: (await loadAutos()).map(shown) }, PRIVATE),
  // One tiny question to each free model, because only an answer tells what is left.
  async aiLeft() {
    await Promise.all(MODELS.map((model) => groq('chat/completions', { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, max_completion_tokens: 1, messages: [{ role: 'user', content: '.' }] }) }, MODELS)));
    return Response.json({ ok: true }, PRIVATE);
  },
  // The page does not know what the cloud has made in the meantime, so that part is kept.
  async autoSave({ auto }) {
    const autos = await loadAutos();
    const old = autos.find((a) => a.id === auto?.id);
    const next = readAuto({ ...auto, tied: true, last: old?.last || Date.now(), made: old?.made || 0, lastTopic: old?.lastTopic || '', note: '', at: old && JSON.stringify(old.topics) === JSON.stringify(auto.topics) ? old.at : 0 });
    if (!next) return fail(400, 'Hindi mabasa ang mga node.');
    const why = next.on && autoProblem(next, speaksGoogle(next.graph) && await canSpeak());
    if (why) return fail(400, why);
    if (!old && autos.length >= MOST_AUTOS) return fail(429, `Hanggang ${MOST_AUTOS} automation lang. Burahin muna ang isa.`);
    const list = old ? autos.map((a) => (a === old ? next : a)) : [...autos, next];
    await saveAutos(list);
    // One switch for all: an automation that is turned on takes the daily round of the office with it. Whoever turns the office off later keeps it off.
    if (next.on && !old?.on) {
      const office = await loadOffice();
      if (!office.on) { const niche = office.niche || next.graph.nodes.find((n) => n.type === 'trend')?.values.niche || next.niche || ''; await saveOffice(readOffice({ ...office, on: true, last: Date.now(), niche, ...(!DUTIES.some((id) => office.duties[id]) && { duties: {} }) })); }
    }
    return Response.json({ list: list.map(shown) }, PRIVATE);
  },
  async autoDrop({ id }) {
    const list = (await loadAutos()).filter((a) => a.id !== id);
    await saveAutos(list);
    return Response.json({ list: list.map(shown) }, PRIVATE);
  },
  // One video now, whatever its days and hours are.
  async autoNow({ id }, request) {
    const autos = await loadAutos();
    const auto = autos.find((a) => a.id === id);
    if (!auto) return fail(404, 'Wala na ang automation na ito.');
    if ((await jobs()).filter(waiting).length >= MAX_WAITING) return fail(429, 'Puno pa ang pila ng 24/7. Hintayin munang matapos ang ilan.');
    const next = await nextOfAuto(request, auto);
    const list = autos.map((a) => (a === auto ? { ...next.auto, last: next.graph ? auto.last : next.auto.last } : a)); // its next time stays
    await saveAutos(list);
    if (!next.graph) return fail(409, next.note);
    await queue(next.topic, next.graph);
    return Response.json({ topic: next.topic, list: list.map(shown) }, PRIVATE);
  },
  office: async (_, request) => {
    const [office, autos] = await Promise.all([loadOffice(), loadAutos()]);
    return Response.json({ office: officeShown(office, !await unproven(request)), autos: autos.map(shown) }, PRIVATE);
  },
  async officeSave({ office }) {
    const old = await loadOffice();
    const next = readOffice({ ...office, last: old.last, reports: old.reports });
    if (next.on && !DUTIES.some((id) => next.duties[id])) return fail(400, 'Pumili ng kahit isang bot.');
    if (next.on && !old.on) next.last = Date.now(); // the first round is at its next hour
    await saveOffice(next);
    return Response.json({ office: officeShown(next, true) }, PRIVATE);
  },
  officeNow: async (_, request) => Response.json({ office: officeShown(await officeRound(request, true), true) }, PRIVATE),
  pilotNow: async (_, request) => {
    const { topic, note } = await pilotJob(request, true);
    return topic ? Response.json({ topic }) : fail(409, note || 'Hindi nakagawa ng bagong video. Subukan ulit.');
  },
  // Office: videos the owner asked the team for, in the style of the auto pilot. They are never posted by themselves.
  async order({ topics }) {
    if (!Array.isArray(topics) || !topics.length || topics.length > MOST_TOPICS || !topics.every((t) => typeof t === 'string' && t.trim() && t.length <= 400)) return fail(400, `Isa hanggang ${MOST_TOPICS} paksa lang sa isang utos.`);
    const free = MAX_WAITING - (await jobs()).filter(waiting).length;
    if (topics.length > free) return fail(429, free > 0 ? `${free} na lang ang kasya sa pila ng 24/7. Bawasan ang mga video o hintayin munang matapos ang iba.` : 'Puno pa ang pila ng 24/7. Hintayin munang matapos ang ilan.');
    const pilot = { ...await loadPilot(), posts: {} };
    const made = [];
    for (const topic of topics) made.push({ id: await queue(topic, graphOf(pilot, topic.trim())), topic: topic.trim() });
    return Response.json({ made });
  },
  stylesSync: async (body) => Response.json(await stylesSync(body), PRIVATE),
  linkInfo, // what a video site tells about a link, for Copy style
  numbers: async () => Response.json({ text: await numbers() }, PRIVATE),
  accounts: async () => Response.json(await accounts()),
  connectYoutube: async (values, request) => Response.json(await connectYoutube(request, values)),
  connectFacebook: async (values, request) => Response.json(await connectFacebook(request, values)),
  async connectMeta(values) { const made = await connectMeta(values); if (made.facebook) await note(`Na-connect ang Facebook Page na ${made.facebook}`); return Response.json(made); },
  async choosePage(values) { const made = await choosePage(values); await note(`Na-connect ang Facebook Page na ${made.facebook}`); return Response.json(made); },
  async forget({ platform }) {
    await forget(platform);
    await Promise.all([note(`Tinanggal ang ${platform}`), clearReplies({ facebook: ['facebook', 'messenger'], youtube: ['youtube'] }[platform] || [])]);
    return Response.json({});
  },
  // A video of a page that has to be posted; it stays for two days.
  // cover: how big its thumbnail is, when it has one.
  async sendPost({ size, cover, days }) {
    const ttlDays = Number.isInteger(days) ? Math.min(10, Math.max(2, days)) : 2; // a scheduled one has to wait here
    if (!Number.isFinite(size) || size <= 0 || size > MAX_BYTES) return fail(413, 'Hanggang 300 MB lang ang puwedeng i-post.');
    const id = randomBytes(9).toString('hex');
    const url = await sign('put', `post/${id}.mp4`, { maximumSizeInBytes: MAX_BYTES, allowedContentTypes: ['video/*'], ttlDays });
    return Response.json({ id, url, ...(Number.isFinite(cover) && cover > 0 && cover <= 2 * 1024 * 1024 && { coverUrl: await sign('put', photoPath(id, 0), { maximumSizeInBytes: 2 * 1024 * 1024, allowedContentTypes: ['image/jpeg'], ttlDays: 2 }) }) });
  },
  // The thumbnail of a video that was just posted on YouTube.
  async postCover({ video, last, ...from }) {
    if (typeof video !== 'string' || !/^[\w-]{11}$/.test(video)) return fail(400, 'Hindi tama ang video.');
    pathOf(from);
    return Response.json(await coverYoutube(video, from.job ? `job/${from.job}/out/thumbnail.jpg` : photoPath(from.post, 0), last === true));
  },
  // The first comment of the owner under it.
  async postComment({ video, text, last }) {
    if (typeof video !== 'string' || !/^[\w-]{11}$/.test(video) || typeof text !== 'string') return fail(400, 'Hindi tama ang comment.');
    return Response.json(await commentYoutube(video, text, last === true));
  },
  // Photos of a page, all JPEG; the page makes them small enough and leaves out where they were taken.
  async sendPhotos({ sizes }) {
    if (!Array.isArray(sizes) || !sizes.length || sizes.length > MAX_PHOTOS || !sizes.every((n) => Number.isFinite(n) && n > 0 && n <= PHOTO_BYTES)) return fail(413, `Hanggang ${MAX_PHOTOS} larawan lang sa isang post.`);
    const id = randomBytes(9).toString('hex');
    return Response.json({ id, urls: await Promise.all(sizes.map((_, n) => sign('put', photoPath(id, n), { maximumSizeInBytes: PHOTO_BYTES, allowedContentTypes: ['image/jpeg'], ttlDays: 2 }))) });
  },
  async postPhotos({ post, count, text }) {
    if (!PLAN.test(post) || !Number.isInteger(count) || count < 1 || count > MAX_PHOTOS) return fail(400, 'Hindi tama ang mga larawan.');
    const links = await Promise.all(Array.from({ length: count }, (_, n) => sign('get', photoPath(post, n))));
    return Response.json(await publishPhotos({ links, text }));
  },
  // Videos for Claude to post with the connector of the owner.
  async claudeSend({ where, title, text, privacy, tags, ...from }) {
    pathOf(from);
    const apps = await give({ where, title, text, privacy, tags, at: from.job ? { job: from.job, file: from.file || 'video.mp4' } : { post: from.post } });
    await note(`Ibinigay kay Claude ang isang video para sa ${apps.join(', ')}`);
    return Response.json({ apps });
  },
  claudeList: async () => Response.json(await given(), PRIVATE),
  async claudeRules(values) { await rules(values); return Response.json(await given(), PRIVATE); },
  claudeEdit: async ({ id, ...values }) => Response.json({ ok: await rewrite(id, values) }),
  claudeDrop: async ({ id }) => Response.json({ ok: await drop(id) }),
  claudeAgain: async ({ id }) => Response.json({ ok: await again(id) }),
  link: async (from) => Response.json({ url: await sign('get', pathOf(from)) }),
  async post({ platform, title, text, privacy, draft, again, tags, due, comment, ...from }) {
    const path = pathOf(from); if (due && platform === 'instagram') { if (typeof title !== 'string' || typeof text !== 'string' || text.length > 5000) return fail(400, 'Hindi tama ang ipo-post.'); if (!(await accounts()).instagram) return fail(400, 'Hindi pa nakakonekta ang Instagram. Gawin ito sa Settings.'); await addDue({ kind: 'post', platform, path, title, text, at: due }); return Response.json({ queued: true, due }); }
    const name = from.job && postName(String(platform), from.file || 'video.mp4');
    if (name && !again && (await list({ prefix: `job/${from.job}/state/posted-${name}`, limit: 5 })).blobs.some((b) => b.pathname.endsWith(`posted-${name}`))) return fail(409, 'Na-post na ang video na ito.');
    const made = await publish(platform, { path, link: () => sign('get', path), title, text, privacy, draft, tags, due });
    const video = made.due && platform === 'youtube' && typeof comment === 'string' && comment.trim() && made.url.match(/youtu\.be\/([\w-]{11})$/)?.[1]; if (video) await addDue({ kind: 'comment', video, text: comment.slice(0, 900), at: made.due + 10 * 60e3 }).catch((error) => console.error('Comment later', error.message));
    if (name && made.url) await mark(from.job, `posted-${name}`);
    return Response.json(made);
  },
});

Object.assign(actions, blockActions, studioActions, bantayActions(strongerVideo), guardActions, watchActions, placeActions, ownVoiceActions, speechActions, {
  ...ownerActions,
  ...peopleActions,
  /* ---------- Security bot and IT bot ---------- */
  phishAsk: ({ text }, request) => askAboutPhishing(request, ask, text),
  itCheck: async () => Response.json({ checks: await checkup({ jobs: await jobs(), waiting }) }, PRIVATE),
  // A forgotten PIN: with a code of the authenticator, or by disconnecting the accounts it protects.
  async lockForget({ code, disconnect }) {
    if (await guardIsOn()) return guardActions.lockForget({ code });
    if (disconnect !== true) return fail(400, 'Madidiskonekta ang Facebook at YouTube kapag inalis ang nakalimutang PIN.');
    for (const platform of DIRECT) await forget(platform); // one after the other: they are in one file
    await clearReplies();
    await dropLocks();
    later(event('lock-off', 'Inalis ang nakalimutang PIN at pattern, at dinisconnect ang Facebook at YouTube', 'warn'));
    return Response.json({});
  },
  /* ---------- comments and chat ---------- */
  replies: async () => Response.json(await replies(), PRIVATE),
  replyRun: async (_, request) => { const { problems } = await answerNow(request); return Response.json({ ...await replies(), problems }, PRIVATE); },
  // Worker and office: only numbers, no messages.
  answerNow: async (_, request) => Response.json(await answerNow(request)),
  flopRules: async () => Response.json(await flopRules(), PRIVATE), // only where viewers leave, in seconds
  replyCount: async () => Response.json(await replyCount()),
  async replySave(values) {
    const turned = await saveReplies(values);
    if (turned.length) await note(`Kusang sasagot sa ${turned.join(', ')}`);
    return Response.json(await replies(), PRIVATE);
  },
  async replyStop({ stop }) { await stopReplies(stop === true); await note(stop === true ? 'Itinigil ang bot sa mga comment at chat' : 'Pinatuloy ang bot sa mga comment at chat'); return Response.json(await replies(), PRIVATE); },
  async replySend(values) { await sendReply(values); return Response.json({}); },
  async replySkip(values) { await skipReply(values); return Response.json({}); },
  async replyBack(values) { await returnReply(values); return Response.json({}); },
  async replyClear() { await clearReplies(); return Response.json(await replies(), PRIVATE); },
});

// The accounts where a video of Claude would go, in words, or why it cannot go there.
async function postable(apps) {
  const [own, { paused }] = apps.length ? [await accounts(), await given()] : [{}, {}];
  if (paused) return { problem: 'Itinigil ng may-ari ang pag-post ni Claude sa 24/7 page. Hindi ko sinimulan ang video.' };
  const lost = apps.filter((app) => !own[app]);
  if (lost.length) return { problem: `Hindi pa nakakonekta sa Settings ng site: ${lost.map((app) => TYPES[app].name).join(', ')}. Hindi ko sinimulan ang video. Ikonekta muna, o gawin ito nang walang post_to.` };
  return { where: apps.map((app) => `${TYPES[app].name}${own[app].name ? ` (${own[app].name})` : ''}`) };
}
const forChat = {
  savePlan: (id, plan) => put(`plan/${id}.json`, JSON.stringify(plan), { access: 'private', contentType: 'application/json', ttlDays: DAYS }),
  videos: async () => (await (await actions.list()).json()).jobs,
  async posts() {
    const { mine, held } = await take();
    return { held, posts: await Promise.all(mine.map(async ({ id, app, title, text, privacy, channel, tags, place }) => ({ id, app, ...(channel && { only_to_channel: channel }), title, caption: text, ...(tags && { tags }), privacy, video_url: await sign('get', pathOf(place)) }))) };
  },
  report,
  tooClose, remember, flops: flopsForChat, flopRules, flopTaken,
  // A video that Claude wrote, for the Nodes and the office on the device of the owner.
  async order(id, title, apps) {
    const { problem, where } = await postable(apps); if (problem) return { problem };
    const why = await addOrder(id, title);
    if (why) return { problem: why === 'same' ? 'Naibigay na sa mga bot ang video na ito at hindi pa nasisimulan. Kung ibang video ito, palitan ang title.' : 'May 10 utos pang naghihintay sa mga bot. Buksan muna ang Mga bot para masimulan ang mga iyon.' };
    later(event('job', `Nagpagawa si Claude ng video sa mga bot: ${title.slice(0, 80)}`));
    return { where };
  },
  // A video that Claude wrote: made, edited and posted by the cloud. Nothing starts when it could not be posted.
  async make(title, { graph, results }, { apps, speaks }) {
    if (speaks && !await canSpeak()) return { problem: 'Wala pa sa site ang libreng Google key para sa boses na Tagalog. Gamitin ang voice na none, o sabihin sa may-ari na i-save ang isang automation na may boses sa Nodes.' };
    const line = (await jobs()).filter(waiting);
    if (line.length >= MAX_WAITING) return { problem: 'Puno pa ang pila ng 24/7. Subukan ulit kapag may natapos.' };
    if (line.some((j) => j.in.name === `${slug(title)}${GRAPH}`)) return { problem: 'Nasa pila na ang video na ito. Tingnan sa list_auto_edit_videos. Kung ibang video ito, palitan ang title.' };
    const { problem, where } = await postable(apps); if (problem) return { problem };
    await queue(title, graph, results);
    later(event('job', `Nagpagawa si Claude ng video: ${title.slice(0, 80)}${where.length ? `. Ia-upload sa ${where.join(', ')}` : ''}`));
    return { where };
  },
};

const EASY = new Set(['trend', 'prompt']); // only ask the AI: they touch no account and no storage, so they go on while the storage is closed
const WORKER = new Set(['take', 'at', 'finish', 'answerNow', 'speechSay', 'flopRules']); // the cloud computer keeps no cookies
// What the owner hears about when it happens.
const TELL = {
  speechKey: () => 'Inilagay sa site ang Google key para sa boses ng automation', speechDrop: () => 'Inalis sa site ang Google key ng boses',
  connectMeta: () => 'May nag-connect ng Facebook Page', choosePage: () => 'May pumili ng Facebook Page',
  forget: ({ platform }) => `Dinisconnect ang ${platform === 'youtube' ? 'YouTube' : 'Facebook'}`,
  studioEdit: ({ title }) => `Binago ang isang video sa YouTube: ${String(title).slice(0, 60)}`, studioCover: () => 'Pinalitan ang thumbnail ng isang video sa YouTube',
  guardEnd: () => 'Pina-logout ang lahat ng device',
};
const BACK = { youtube: youtubeBack, facebook: facebookBack };
// The sign-in for chat apps shares this function, because Vercel's free plan allows 12.
export function GET(request) {
  const part = oauthPart(new URL(request.url));
  if (Object.hasOwn(BACK, part)) {
    return ownerBack(request).then((signed) => signed || BACK[part](request)).then((response) => {
      if (/-(ok|page)$/.test(response.headers.get('location'))) later(event(`connect-${part}`, `May nag-connect ng ${part === 'youtube' ? 'YouTube' : 'Facebook'}`, 'warn'));
      return response;
    });
  }
  return part ? oauth(request, part) : new Response(null, { status: 405, headers: { allow: 'POST' } });
}
export const POST = metered(answer);
async function answer(request) {
  const part = oauthPart(new URL(request.url));
  if (Object.hasOwn(BACK, part)) return new Response(null, { status: 405, headers: { allow: 'GET' } });
  if (part) return oauth(request, part);
  if (new URL(request.url).searchParams.has('mcp') || new URL(request.url).pathname === '/mcp') return mcp(request, forChat);
  const body = await request.json().catch(() => null) ?? {};
  try {
    if (body.action === 'siteHere') return Response.json({ here: ours(), v: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 10) }, PRIVATE);
    if (body.action === 'siteOpen') { const shut = await stateFor(request); const told = placeOutside.siteOpen(body, request); return shut ? Response.json({ blocked: shut }, PRIVATE) : told; }
    if (Object.hasOwn(placeOutside, body.action) || Object.hasOwn(outside, body.action)) { const kept = await gate(request, { action: body.action }); if (kept) return kept; }
    if (Object.hasOwn(placeOutside, body.action)) return await placeOutside[body.action](body, request);
    if (Object.hasOwn(outside, body.action)) return await outside[body.action](body, request);
    if (body.action === 'deviceDrop') return Response.json({}, { headers: { 'cache-control': 'no-store', 'set-cookie': NO_DEVICE } });
    if (body.action === 'deviceKeep') { // the password was just typed and is right
      const no = await denied(request); if (no) return no; if (decodeURIComponent(request.headers.get('x-editor-password') || '').trim() === '@owner' && !isOwner(request, await readOwner().catch(() => null))) return fail(400, 'Ilagay ang password.'); /* or somebody signed in as the owner */ const { exp, cookie } = deviceCookie(); later(event('device-keep', `Tinandaan ang isang device ng may-ari: ${whoIs(request)}. Hindi na ito tatanungin ng password.`, 'warn')); return Response.json({ until: exp }, { headers: { 'cache-control': 'no-store', 'set-cookie': cookie } });
    }
    const refusal = await denied(request, { worker: WORKER.has(body.action), sure: !EASY.has(body.action), alone: body.action === 'ownerCode' });
    if (refusal) return refusal;
    // The way in when the phone, Google or Facebook cannot be used: the password together with the authenticator or a recovery code.
    if (body.action === 'ownerCode') return await ownerByCode(await guardActions.guardIn(body), body.remember === true);
    if (!Object.hasOwn(actions, body.action)) return fail(400, 'Hindi tama ang hiling.');
    if (body.action === 'guardOff' && await onlyOwner()) throw new Problem('Patayin muna ang “May-ari lang” sa Profile. Ang authenticator ang paraan mo kung mawala ang phone.');
    const missing = OPEN.has(body.action) || EASY.has(body.action) ? null : await unproven(request, HARD.has(body.action));
    const response = missing || await actions[body.action](body, request);
    const card = WORKER.has(body.action) ? '' : newcomer(request);
    if (card) {
      later(event('device', `May bagong device na pumasok gamit ang password: ${whoIs(request)}. Ikaw ba ito?`, 'warn'));
      later(seen(request, 'in', 'password'));
      response.headers.append('set-cookie', card);
    }
    if (response.ok && Object.hasOwn(TELL, body.action)) later(event(body.action, TELL[body.action](body), 'warn'));
    return response;
  } catch (error) {
    if (error instanceof Problem) return fail(422, error.message);
    if (error?.name === 'TimeoutError') return fail(504, 'Matagal sumagot ang kabila. Subukan ulit.');
    console.error('Box error', body.action, error);
    return fail(502, 'May problema sa storage ng site, hindi sa password mo. Subukan ulit pagkalipas ng isang minuto.');
  }
}
