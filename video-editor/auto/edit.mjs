// Edits videos without a phone or a person: node auto/edit.mjs <output folder> <video>...
// Runs the editor in a headless browser. Needs GROQ_API_KEY, Playwright with Chromium, and ffmpeg.
// Settings: POST=tl|en (language of the title, hook and thumbnail), SPOKEN=tl|en (guessed when empty), CUT=0 (keep silences), QUALITY=8|4|2, MUSIC=ai or a mood of music.js (none when empty), LOOK=masigla|malinis|kuwento (chosen by the AI when empty), ASPECT=9:16|4:5|1:1|16:9, SHORTS=15|30|60 (up to three short clips of that many seconds)
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { plantBrand } from './brand.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { POST: post = 'tl', SPOKEN: language, CUT: cut = '1', QUALITY: quality = '4', MUSIC: music = '', LOOK: look = '', ASPECT: aspect = 'original', SHORTS: shorts = '', BRAND: brandFile = '', PORT: port = '3190' } = process.env;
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
  if (brandFile) { await page.goto(`http://localhost:${port}/setup.html`); await plantBrand(page, JSON.parse(await readFile(brandFile, 'utf8'))); }
  await page.goto(`http://localhost:${port}`);
  await page.setInputFiles('#file', video);
  await page.waitForSelector('#editor:visible', { timeout: 60000 });
  const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]));
  const usual = { password, flowCut: cut !== '0', flowCaptions: true, flowEffects: true, flowThumbnail: true, flowBrand: Boolean(brandFile), flowExport: true, flowTranslate: '', flowPost: post, flowMusic: music, flowLook: look, aspect, quality, ...(language && { language }) };
  const nothing = { flowBrand: false, flowEffects: false, flowThumbnail: false, flowExport: false, flowPost: '', flowMusic: '' };
  const set = (values) => page.evaluate((all) => {
    for (const [id, value] of Object.entries(all)) {
      const el = document.getElementById(id);
      if (typeof value === 'boolean') el.checked = value; else el.value = value;
      if (id === 'aspect') el.dispatchEvent(new Event('change'));
    }
  }, values);
  let last = '';
  // Waits until ready(), a function of the page, is true; shows what the editor says and stops at its errors.
  const until = async (ready) => {
    const limit = Date.now() + 300000 + seconds * 10000;
    for (;;) {
      const now = await page.evaluate(() => ({ text: document.getElementById('status').textContent, bad: document.getElementById('status').classList.contains('bad') }));
      if (now.text !== last && !now.text.includes('%')) console.log(`${name}: ${now.text}`);
      last = now.text;
      if (now.bad) throw new Error(now.text);
      if (await page.evaluate(ready)) return;
      if (Date.now() > limit) throw new Error('Masyadong matagal.');
      await page.waitForTimeout(500);
    }
  };
  const idle = () => !document.getElementById('editor').hidden && !document.querySelector('.tools').disabled;
  // Keeps the person in the picture when the sides are cut off. The edit goes on without it when the AI model cannot be loaded.
  const follow = async () => {
    if (aspect === 'original') return;
    await press('followPerson');
    await until(() => !document.querySelector('.tools').disabled && /^(Walang n|Nasa gitna)/.test(document.getElementById('status').textContent)).catch(async (error) => {
      if (!error.message.startsWith('Hindi mabuksan')) throw error;
      await page.evaluate(() => document.getElementById('status').classList.remove('bad'));
    });
  };
  const exported = () => !document.getElementById('download').hidden;
  const press = (id) => page.evaluate((x) => { document.getElementById('status').textContent = ''; document.getElementById(x).click(); }, id);
  const save = async (id, target) => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.evaluate((x) => document.getElementById(x).click(), id)]);
    if (id === 'thumbDownload') { await file.saveAs(target); return; }
    // Chromium writes Opus sound; phones and social media expect AAC. The picture is copied as it is.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', await file.path(), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target]);
  };
  const texts = [];
  const finish = async (ending) => {
    await save('download', join(out, `${name}${ending}.mp4`));
    if (!texts.length) await save('thumbDownload', join(out, `${name}-thumbnail.jpg`));
    texts.push(await page.inputValue('#postText'));
  };

  let clips = 0; // short clips that were found
  if (shorts) {
    await set({ ...usual, ...nothing });
    await press('runFlow');
    await until(() => {
      const rows = [...document.querySelectorAll('#flowSteps li')].map((li) => li.textContent);
      return rows.length > 0 && rows.every((r) => r.includes(':')) && !document.querySelector('.tools').disabled;
    });
    await page.selectOption('#shortSeconds', shorts);
    await press('findShorts');
    await until(() => !document.querySelector('.tools').disabled && /^(Maikli na|Walang nahanap|Ubos ang|\d+ bahagi)/.test(document.getElementById('status').textContent));
    clips = await page.locator('#shorts li').count();
    await page.waitForTimeout(1500); // the editor saves a moment after the last change
  }
  if (!clips) { // the whole video
    await set({ ...usual, ...(shorts && { flowCut: false, flowCaptions: false }) });
    await follow();
    await press('runFlow');
    await until(exported);
    await finish('-edited');
  } else {
    // Every clip starts from the video with its captions, as it is saved now. Another page of the site keeps that copy.
    const keeper = await page.context().newPage();
    await keeper.goto(`http://localhost:${port}/setup.html`);
    await keeper.evaluate(async () => { window.start = await (await import('./store.js')).snapshot(); });
    for (let n = 1, tries = 0; n <= clips; n++) {
      try {
        console.log(`${name}: short ${n} sa ${clips}`);
        await page.goto('about:blank');
        await keeper.evaluate(async () => (await import('./store.js')).restore(window.start));
        await page.goto(`http://localhost:${port}`);
        await page.click('#resume');
        await until(idle);
        await set({ ...usual, flowCut: false, flowCaptions: false });
        await page.selectOption('#shortSeconds', shorts);
        await press('findShorts'); // answered from this tab's memory
        await page.waitForFunction((k) => document.querySelectorAll('#shorts li').length >= k && !document.querySelector('.tools').disabled, n, { timeout: 90000 });
        await page.evaluate((k) => document.querySelector(`#shorts li:nth-child(${k}) button:last-child`).click(), n);
        await until(() => document.getElementById('status').textContent.startsWith('Short clip na') && !document.querySelector('.tools').disabled);
        await follow();
        await press('runFlow');
        await until(exported);
        await finish(n === 1 ? '-edited' : `-short-${n}`);
        tries = 0;
      } catch (error) {
        if (!error.message.includes('limit ng Groq') || ++tries >= 4) throw error;
        console.log(`${name}: naabot ang limit ng Groq, uulitin ang short ${n} pagkalipas ng isang minuto.`);
        await page.waitForTimeout(60000);
        n--;
      }
    }
  }
  await writeFile(join(out, 'post.txt'), `${texts.length > 1 ? texts.map((t, i) => `SHORT ${i + 1}\n${t}`).join('\n\n') : texts[0]}\n`);
  await writeFile(join(out, 'edit.json'), await page.evaluate(() => JSON.stringify([...document.querySelectorAll('#sounds li')].map((li) => [li.querySelector('p').textContent, li.querySelector('input').value]))));
  console.log(`${name}: tapos, nasa ${out}`);
}
