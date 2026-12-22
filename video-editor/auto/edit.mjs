// Edits videos without a phone or a person: node auto/edit.mjs <output folder> <video>...
// Runs the editor in a headless browser. Needs GROQ_API_KEY, Playwright with Chromium, and ffmpeg.
// Settings: POST=tl|en (language of the title, hook and thumbnail), SPOKEN=tl|en (guessed when empty), CUT=0 (keep silences), QUALITY=8|4|2, MUSIC=ai or a mood of music.js (none when empty), LOOK=masigla|malinis|kuwento (chosen by the AI when empty), ASPECT=9:16|4:5|1:1|16:9
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const { POST: post = 'tl', SPOKEN: language, CUT: cut = '1', QUALITY: quality = '4', MUSIC: music = '', LOOK: look = '', ASPECT: aspect = 'original', PORT: port = '3190' } = process.env;
const [folder, ...videos] = process.argv.slice(2);
if (!videos.length) throw new Error('Gamit: node auto/edit.mjs <folder ng resulta> <video>...');

const password = randomBytes(12).toString('hex');
const server = spawn(process.execPath, [fileURLToPath(new URL('../dev.mjs', import.meta.url))], {
  env: { ...process.env, EDITOR_PASSWORD: password, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
let failed = 0;
try {
  await new Promise((ok, bad) => { server.stdout.once('data', ok); server.once('exit', () => bad(new Error('Hindi nagsimula ang server.'))); });
  browser = await chromium.launch();
  const queue = videos.map((video) => ({ video, tries: 0 }));
  for (const item of queue) {
    const { video } = item;
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    try {
      await edit(await context.newPage(), resolve(video));
    } catch (error) {
      if (error.message.includes('limit ng Groq') && ++item.tries < 4) {
        console.log(`${basename(video)}: naabot ang limit ng Groq, uulitin pagkalipas ng isang minuto.`);
        await new Promise((done) => { setTimeout(done, 60000); });
        queue.push(item);
        continue;
      }
      failed++;
      console.error(`${basename(video)}: hindi natapos. ${error.message}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server.kill();
}
process.exitCode = failed ? 1 : 0;

async function edit(page, video) {
  const name = basename(video, extname(video));
  const out = join(resolve(folder), name);
  await mkdir(out, { recursive: true });
  page.on('pageerror', (e) => console.error('page:', e.message));
  await page.goto(`http://localhost:${port}`);
  await page.setInputFiles('#file', video);
  await page.waitForSelector('#editor:visible', { timeout: 60000 });
  await page.evaluate((values) => {
    for (const [id, value] of Object.entries(values)) {
      const el = document.getElementById(id);
      if (typeof value === 'boolean') el.checked = value; else el.value = value;
      if (id === 'aspect') el.dispatchEvent(new Event('change'));
    }
  }, {
    password, flowCut: cut !== '0', flowCaptions: true, flowEffects: true, flowThumbnail: true, flowExport: true,
    flowTranslate: '', flowPost: post, flowMusic: music, flowLook: look, aspect, quality, ...(language && { language }),
  });
  await page.click('#runFlow');
  let last = '';
  const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]));
  const limit = Date.now() + 300000 + seconds * 10000;
  for (;;) {
    const now = await page.evaluate(() => ({
      text: document.getElementById('status').textContent,
      bad: document.getElementById('status').classList.contains('bad'),
      done: !document.getElementById('download').hidden,
    }));
    if (now.text !== last && !now.text.includes('%')) console.log(`${name}: ${now.text}`);
    last = now.text;
    if (now.bad) throw new Error(now.text);
    if (now.done) break;
    if (Date.now() > limit) throw new Error('Masyadong matagal.');
    await page.waitForTimeout(500);
  }
  for (const id of ['download', 'thumbDownload']) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.evaluate((x) => document.getElementById(x).click(), id)]);
    const target = join(out, file.suggestedFilename());
    if (id === 'thumbDownload') { await file.saveAs(target); continue; }
    // Chromium writes Opus sound; phones and social media expect AAC. The picture is copied as it is.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', await file.path(), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target.replace(/\.\w+$/, '.mp4')]);
  }
  await writeFile(join(out, 'post.txt'), `${await page.inputValue('#postText')}\n`);
  await writeFile(join(out, 'edit.json'), await page.evaluate(() => JSON.stringify([...document.querySelectorAll('#sounds li')].map((li) => [li.querySelector('p').textContent, li.querySelector('input').value]))));
  console.log(`${name}: tapos, nasa ${out}`);
}
