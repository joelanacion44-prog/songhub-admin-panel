// Runs a graph of the node page without a phone or a person: the page itself does the work in a headless browser.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { plantBrand } from './brand.mjs';

const LONGEST = 45 * 60 * 1000;

// folder holds nodes.json ({ graph, results }) and the files, each { node, name }. What is made goes in folder/out: video.mp4, video-2.mp4, video-3.mp4, thumbnail.jpg, post.txt. onStep gets the type of each node when its work starts.
export async function makeNodes(folder, files, onStep, brand = null, speak = null) { // brand: from fetchBrand. speak(path, body): asks the site for a voice of Google, { status, text }
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { NODES_PORT: port = '3191' } = process.env;
  const plan = JSON.parse(await readFile(join(folder, 'nodes.json'), 'utf8'));
  const out = join(folder, 'out');
  await mkdir(out, { recursive: true });
  const password = randomBytes(12).toString('hex');
  const server = spawn(process.execPath, [fileURLToPath(new URL('../dev.mjs', import.meta.url))], { env: { ...process.env, EDITOR_PASSWORD: password, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
  let browser;
  try {
    await new Promise((ok, bad) => { server.stdout.once('data', ok); server.once('exit', () => bad(new Error('Hindi nagsimula ang server.'))); });
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    // The page speaks to Google as always, but what it asks goes to the site, which has the key. Here there is only a word in its place.
    if (speak) {
      await context.route('https://generativelanguage.googleapis.com/**', async (route) => {
        const asked = route.request(); const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
        if (asked.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        const { status, text } = await speak(asked.url().split('/v1beta/')[1] || '', asked.postData() ? asked.postDataJSON() : undefined).catch((error) => { console.error(`Boses: ${error.message}`); return { status: 503, text: '{}' }; });
        return route.fulfill({ status, headers, body: text }).catch(() => {});
      });
    }
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('page:', e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto(`http://localhost:${port}/setup.html`); // a page of the site that does not touch the graph
    await page.evaluate(async ({ graph, results, secret, speaks }) => {
      if (speaks) localStorage.setItem('gemini-key', 'nasa-site');
      const { fromText } = await import('./brand.js');
      const blob = (data) => (typeof data === 'string' && data.startsWith('data:audio/') ? fromText(data) : null);
      for (const r of Object.values(results)) for (const s of r.scenes || []) s.audio = blob(s.audio);
      localStorage.setItem('editor-nodes', JSON.stringify(graph));
      sessionStorage.setItem('editor-password', secret);
      sessionStorage.setItem('editor-cloud', '1'); // the site posts, not this browser
      await (await import('./store.js')).write('nodes', results);
    }, { ...plan, secret: password, speaks: Boolean(speak) });
    if (brand) await plantBrand(page, brand);
    await page.goto(`http://localhost:${port}/nodes.html`);
    await page.waitForSelector('.node');
    for (const node of new Set(files.map((f) => f.node))) await page.setInputFiles(`.node[data-id="${node}"] input[type=file]`, files.filter((f) => f.node === node).map((f) => join(folder, f.name)));
    const limit = Date.now() + LONGEST;
    for (let tries = 1; ; tries++) {
      await page.evaluate(() => { document.getElementById('status').textContent = ''; document.getElementById('run').click(); });
      const end = await follow(page, limit, onStep);
      if (!end.bad || end.text.startsWith('Tapos na')) break; // a missing extra, such as the B-roll, does not cost the video
      if (!/limit ng Groq/.test(end.text) || tries >= 4) throw new Error(end.text);
      console.log('Naabot ang limit ng Groq, uulitin pagkalipas ng isang minuto.'); // what is done stays done
      await page.waitForTimeout(60000);
    }
    const made = await page.evaluate(async () => {
      const text = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(';base64,') + 8)); r.readAsDataURL(blob); });
      const kept = await (await import('./store.js')).read('nodes');
      const all = Object.values(kept);
      return { exports: Object.keys(kept).filter((id) => kept[id].video), held: Object.keys(kept).filter((id) => kept[id].held), videos: await Promise.all(all.filter((r) => r.video).map((r) => text(r.video))), picture: await Promise.all(all.filter((r) => r.picture).slice(0, 1).map((r) => text(r.picture))), posts: all.filter((r) => r.post).map((r) => r.post), description: all.find((r) => r.words && !r.words.platform)?.words.text || '', tags: all.find((r) => r.tags)?.tags || all.find((r) => r.words?.tags)?.words.tags || '', comment: all.find((r) => r.comment)?.comment || '', more: all.filter((r) => r.parts && !r.tags && !(r.words && !r.words.platform)).flatMap((r) => r.parts.map((p) => `${p.title}\n${p.text}`)) };
    });
    if (!made.videos.length) throw new Error('Walang nagawang video.');
    for (const [i, video] of made.videos.slice(0, 3).entries()) {
      const raw = join(folder, `raw-${i}`);
      await writeFile(raw, Buffer.from(video, 'base64'));
      // Chromium writes Opus sound; phones and social media expect AAC. The picture is copied as it is.
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', join(out, i ? `video-${i + 1}.mp4` : 'video.mp4')]);
    }
    if (made.picture.length) await writeFile(join(out, 'thumbnail.jpg'), Buffer.from(made.picture[0], 'base64'));
    // The description of its own bot goes in the place of the short one. What the other bots wrote comes after it; the site posts only the first three blocks.
    if (made.posts.length === 1 && made.description) {
      const [title, ...rest] = made.posts[0].trim().split(/\n\s*\n/);
      made.posts[0] = [title, made.description.trim().replace(/\n\s*\n/g, '\n'), rest.findLast((b) => b.trim().startsWith('#')) || ''].filter(Boolean).join('\n\n');
      if (made.more.length) made.posts[0] += `\n\n${made.more.join('\n\n')}`;
    }
    if (made.posts.length) await writeFile(join(out, 'post.txt'), `${made.posts.join('\n\n')}\n${made.tags ? `\nTAGS: ${made.tags.replace(/\s+/g, ' ')}\n` : ''}${made.comment ? `\nCOMMENT: ${made.comment.replace(/\s+/g, ' ')}\n` : ''}`);
    return { exports: made.exports, held: made.held }; // the nodes of the videos, in the same order, and the checks that were not passed
  } finally {
    await browser?.close();
    server.kill();
  }
}

// Waits until the page has finished its run.
async function follow(page, limit, onStep) {
  let last = '';
  for (;;) {
    await page.waitForTimeout(1000);
    const now = await page.evaluate(() => {
      const node = document.querySelector('.node.now');
      const status = document.getElementById('status');
      return { id: node?.dataset.id, running: document.getElementById('run').textContent !== 'Simulan', text: status.textContent, bad: status.classList.contains('bad') };
    });
    if (now.id && now.id !== last) {
      last = now.id;
      const type = await page.evaluate((id) => JSON.parse(localStorage.getItem('editor-nodes')).nodes.find((n) => n.id === id)?.type, now.id);
      if (type) { console.log(`Node: ${type}`); await onStep(type); }
    }
    if (!now.running && now.text) return now;
    if (Date.now() > limit) throw new Error('Masyadong matagal.');
  }
}
