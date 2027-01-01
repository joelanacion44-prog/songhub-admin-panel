// Puts the files of ../video-editor into the app: node tools/site.mjs <folder>. Pages get the bridge to Android, and the fonts come along, so that the app opens without internet.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [to] = process.argv.slice(2); const here = path.dirname(path.dirname(new URL(import.meta.url).pathname)); const from = path.join(here, '..', 'video-editor'); const www = path.join(to, 'www'); const fonts = path.join(to, 'fonts');
await rm(to, { recursive: true, force: true }); await mkdir(www, { recursive: true }); await mkdir(fonts, { recursive: true });
const NOT = new Set(['api', 'node_modules', 'README.md', 'package.json', 'package-lock.json', 'vercel.json', 'dev.mjs', 'sw.js', 'manifest.webmanifest']);
for (const name of await readdir(from)) if (!NOT.has(name) && !name.startsWith('.')) await cp(path.join(from, name), path.join(www, name), { recursive: true });
await cp(path.join(here, 'bridge.js'), path.join(www, 'app-bridge.js'));

// An empty page, over which the native part hands something to the pages.
await writeFile(path.join(www, 'app-hand.html'), '<!DOCTYPE html>\n<html lang="tl">\n<head>\n  <meta charset="utf-8"><title>Eksena</title><style>body{margin:0;background:#02060d}</style>\n</head>\n<body></body>\n</html>\n');

const css = new Set();
for (const name of await readdir(www)) {
  if (!name.endsWith('.html')) continue; const file = path.join(www, name); const text = await readFile(file, 'utf8'); if (!/<head[^>]*>/i.test(text)) throw new Error(`no head: ${name}`);
  await writeFile(file, text.replace(/<head[^>]*>/i, (m) => `${m}\n  <script src="/app-bridge.js"></script>`)); for (const [url] of text.matchAll(/https:\/\/fonts\.googleapis\.com\/css2[^"']+/g)) css.add(url.replaceAll('&amp;', '&'));
}
// The fonts of the captions and the covers, as styles.js asks for them.
const { FONTS } = await import(path.join(from, 'styles.js')); for (const [family, weight] of Object.entries(FONTS)) css.add(`https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weight}&display=swap`);
// The same security rules for the pages as on the server.
const { headers } = JSON.parse(await readFile(path.join(from, 'vercel.json'), 'utf8')); const rules = {};
for (const { source, headers: list } of headers) { const names = source.match(/^\/\(([\w|]+)\)\.html$/); const rule = list.find((h) => h.key === 'content-security-policy'); if (names && rule) for (const n of names[1].split('|')) rules[`/${n}.html`] = rule.value; }
if (!Object.keys(rules).length) throw new Error('no rules were found in vercel.json'); await writeFile(path.join(to, 'rules.json'), JSON.stringify(rules));

const nameOf = (url) => createHash('sha256').update(url).digest('hex').slice(0, 32); const agent = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const get = (url) => execFileSync('curl', ['-sSfL', '--retry', '4', '-A', agent, url], { maxBuffer: 2e7 });
for (const url of css) {
  const text = get(url).toString(); const wanted = [...text.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[\s\S]*?\})/g)].filter(([, set]) => set === 'latin' || set === 'latin-ext').map(([, , face]) => face); if (!wanted.length) throw new Error(`no fonts: ${url}`); await writeFile(path.join(fonts, nameOf(url)), wanted.join('\n'));
  for (const [font] of wanted.join('\n').matchAll(/https:\/\/fonts\.gstatic\.com[^)]+/g)) await writeFile(path.join(fonts, nameOf(font)), get(font));
}
console.log(`pages with rules ${Object.keys(rules).length}, fonts ${(await readdir(fonts)).length}`);
