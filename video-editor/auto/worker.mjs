// Edits the videos waiting in the inbox of the site, then exits: node auto/worker.mjs
// SITE is the address of the editor. The editor password goes in WORKER_PASSWORD, or is added to the requests by the network proxy.
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { fetchBrand } from './brand.mjs';

const { SITE = 'https://video-caption-editor-fawn.vercel.app', WORKER_PASSWORD: password, LIMIT = '3' } = process.env;

// The protection of the host sometimes stops a computer in the cloud for some minutes, and the internet drops now and then. Neither is an answer of the
// site, so the worker waits and comes back, and an hour or a finished video is not lost. All waiting of one run together stays under twenty minutes.
const WAITS = (process.env.WAITS || '30,60,120,180,300,480').split(',').map(Number); // seconds
const resting = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });
async function box(action, values = {}) {
  for (;;) {
    let problem;
    try {
      const response = await fetch(`${SITE}/api/box`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${password || 'proxy-injected'}` },
        body: JSON.stringify({ action, ...values }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result) return result;
      if (result) throw Object.assign(new Error(`Inbox ${action}: ${response.status} ${result.error || ''}`), { answered: true });
      problem = response.status === 403 || response.status === 429 ? `pansamantalang hinarang ng proteksyon ng Vercel (${response.status})` : `hindi sumagot nang tama ang site (${response.status})`;
    } catch (error) {
      if (error.answered) throw error;
      problem = `hindi maabot ang site (${error.cause?.code || error.message})`;
    }
    if (action === 'at') return {}; // only tells how far it is
    if (!WAITS.length) throw new Error(`Inbox ${action}: ${problem}. Susubukan ulit sa susunod na oras.`);
    const seconds = WAITS.shift();
    console.log(`Naghihintay ng ${seconds} segundo: ${problem}.`);
    await resting(seconds);
  }
}

const run = (args, env) => new Promise((resolve, reject) => {
  let output = '';
  const child = spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => { output += d; process.stdout.write(d); });
  child.on('error', reject);
  child.on('close', (code) => resolve({ ok: code === 0, output }));
});

// A Tagalog voice: the site asks Google, because only the site has the key of the owner. A site that is held back for a moment is asked again.
async function speak(path, body) {
  for (let tries = 1; ; tries++) {
    const response = await fetch(`${SITE}/api/box`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${password || 'proxy-injected'}` }, body: JSON.stringify({ action: 'speechSay', path, body }) });
    const text = await response.text();
    if (/^\s*\{/.test(text) || tries >= 4) return { status: response.status, text };
    await resting(20 * tries);
  }
}
// A graph of the node page: the page itself runs it in a headless browser.
async function runNodes(job, folder) {
  const save = async (url, path) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Hindi makuha ang ${path} (${response.status}).`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(join(folder, path)));
  };
  await save(job.plan, 'nodes.json');
  for (const file of job.files) await save(file.url, file.name);
  const { makeNodes } = await import('./nodes.mjs');
  const { exports, held } = await makeNodes(folder, job.files, (step) => box('at', { id: job.id, step }).catch(() => {}), job.brand && await fetchBrand(job.brand, folder), job.speaks ? speak : null);
  const made = await readdir(join(folder, 'out'));
  for (const [name, type] of [['video-2.mp4', 'video/mp4'], ['video-3.mp4', 'video/mp4'], ['video.mp4', 'video/mp4'], ['thumbnail.jpg', 'image/jpeg'], ['post.txt', 'text/plain']]) {
    if (!made.includes(name)) continue;
    const sent = await fetch(job.upload[name], { method: 'PUT', body: await readFile(join(folder, 'out', name)), headers: { 'content-type': type } });
    if (!sent.ok) throw new Error(`Hindi naipadala ang ${name} (${sent.status}).`);
  }
  return { exports, held };
}

// Returns what the inbox has to know about the end: { note } when there is no video.
async function edit(job, folder) {
  if (job.kind === 'nodes') return runNodes(job, folder);
  const source = join(folder, `source.${job.name.split('.').pop()}`);
  const download = await fetch(job.download);
  if (!download.ok) throw new Error(`Hindi makuha ang video (${download.status}).`);
  await pipeline(Readable.fromWeb(download.body), createWriteStream(source));
  const brand = join(folder, 'brand.json');
  if (job.brand) await writeFile(brand, JSON.stringify(await fetchBrand(job.brand, folder)));
  const { ok, output } = await run([fileURLToPath(new URL('edit.mjs', import.meta.url)), folder, source], { SPOKEN: job.spoken, POST: job.texts, MUSIC: job.music || '', LOOK: job.look || '', ASPECT: job.aspect || 'original', SHORTS: job.shorts || '', BRAND: job.brand ? brand : '' });
  if (!ok) {
    if (output.includes('Walang narinig na salita') || output.includes('Walang tunog')) return { note: 'walang-boses' };
    throw new Error('Hindi natapos ang edit.');
  }
  const results = join(folder, 'source');
  const files = await readdir(results);
  const more = job.upload['video-2.mp4'] ? [2, 3].map((n) => [`video-${n}.mp4`, `-short-${n}.mp4`, 'video/mp4']) : [];
  for (const [name, suffix, type] of [...more, ['video.mp4', '-edited.mp4', 'video/mp4'], ['thumbnail.jpg', '-thumbnail.jpg', 'image/jpeg'], ['post.txt', 'post.txt', 'text/plain']]) {
    const file = files.find((f) => f.endsWith(suffix));
    if (!file && /-\d\./.test(name)) continue; // the video had fewer good parts
    const body = await readFile(join(results, file));
    const sent = await fetch(job.upload[name], { method: 'PUT', body, headers: { 'content-type': type } });
    if (!sent.ok) throw new Error(`Hindi naipadala ang ${name} (${sent.status}).`);
  }
  return {};
}

// Comments and chat first, because they do not take long and people are waiting.
await box('answerNow').then(({ sent, fresh, problems }) => { if (fresh || problems.length) console.log(`Mga sagot: ${fresh} bago, ${sent} naipadala.`, ...problems); }, (error) => console.error(`Mga sagot: ${error.message}`));

let edited = 0;
let failed = 0;
for (let i = 0; i < Number(LIMIT); i++) {
  const { job } = await box('take');
  if (!job) break;
  console.log(`Ine-edit: ${job.name}`);
  const folder = await mkdtemp(join(tmpdir(), 'auto-edit-'));
  try {
    const end = await edit(job, folder);
    const { note } = end;
    await box('finish', { id: job.id, ...end });
    if (note) { failed++; console.log(`${job.name}: ${note}`); } else { edited++; console.log(`${job.name}: tapos na`); }
  } catch (error) {
    failed++;
    console.error(`${job.name}: ${error.message} Uulitin sa susunod na oras.`); // the inbox stops after three tries
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
console.log(edited || failed ? `RESULTA: ${edited} tapos, ${failed} hindi natapos.` : 'RESULTA: walang bagong video.');
