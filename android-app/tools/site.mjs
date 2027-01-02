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

// What the native screens list, taken from the site itself, so that both always say the same. Every text is [Tagalog, English].
{
  const at = (name) => import(path.join(from, name)); const pairs = new Map((await readFile(path.join(from, 'lang-en.js'), 'utf8')).split('\n').map((l) => l.replace(/^window\.siteWords\(`/, '').replace(/`\);$/, '').split('|')).filter((p) => p.length === 2)); const missing = [];
  const say = (text) => { const [, who, rest] = text.match(/^(.+?)(: .+)$/) || []; if (!pairs.has(text) && pairs.has(`{0}${rest}`)) return [text, pairs.get(`{0}${rest}`).replace('{0}', who)]; if (!pairs.has(text)) missing.push(text); return [text, pairs.get(text) || text]; };
  const [{ CHANNELS, DAILY, EXAMPLES, TYPES }, { CREW }, { CURSORS, SKILLS, hasWords }, { GOALS }, { BOTS, EDITOR_BOTS }, { STAFF }, { GROUPS, PRO_TEMPLATES }] = await Promise.all(['graph.js', 'nine.js', 'skills.js', 'editor-panels.js', 'bots.js', 'staff.js', 'pro-templates.js'].map(at)); const channel = new Set(Object.values(CHANNELS).flatMap((c) => Object.keys(c)));
  const recipes = Object.entries(EXAMPLES).map(([id, [name, build]]) => { const { nodes } = build(); return { id, name: say(name), kind: DAILY.includes(id) ? 'daily' : nodes[0].type === 'files' ? 'video' : channel.has(id) ? 'channel' : 'idea', steps: nodes.map((n) => n.type) }; });
  const types = Object.fromEntries(Object.entries(TYPES).map(([id, t]) => [id, { name: say(t.name), group: t.group }])); const starts = [...(await readFile(path.join(from, 'photo-more.js'), 'utf8')).match(/export const STARTS = \[([\s\S]*?)\n\];/)[1].matchAll(/\['(\w+)', '([^']+)', '([^']+)', [^\]]*?'(#\w{6})'\]/g)].map(([, id, name, about, tone]) => ({ id, name: say(name), about: say(about), tone })); if (starts.length < 5) throw new Error('the beginnings of the photo editor were not found');
  const rooms = [...(await readFile(path.join(from, 'yt-plus.js'), 'utf8')).match(/export const ROOMS = (\[\[.*?\]\]);/)[1].matchAll(/\['(\w+)', '([^']+)'\]/g)].map(([, id, name]) => ({ id, name: say(name) }));
  const form = (await readFile(path.join(from, 'settings.html'), 'utf8')); const mine = ['to', 'shape', 'seconds', 'style', 'who', 'look', 'music', 'privacy', 'name', 'niche'].map((id) => { const at = form.match(new RegExp(`<label>([^<]+)<(select|input) id="${id}"([^>]*)>(.*?)</label>`)); if (!at) throw new Error(`no setting: ${id}`); const o = at[2] === 'select' ? [...at[4].matchAll(/<option value="([^"]*)"[^>]*>([^<]+)</g)].map(([, v, name]) => ({ id: v, name: say(name) })) : null; return { id, name: say(at[1].trim()), usual: id === 'seconds' ? '30' : o?.[0].id || '', ...(o && { options: o }) }; });
  const staff = Object.entries({ ...Object.fromEntries(Object.entries(STAFF).map(([id, b]) => [id, [b.name, b.about]])), ...Object.fromEntries(Object.entries(BOTS).map(([id, b]) => [id, [b.name, b.about]])), ...EDITOR_BOTS, night: ['24/7 bot', 'Gumagawa ng video kahit patay ang phone.'], posting: ['Posting bot', 'Inihahanda ang tapos na video para i-post.'] }).map(([id, [name, about]]) => ({ id, name: say(name), about: say(about) }));
  await writeFile(path.join(to, 'screens.json'), JSON.stringify({ recipes, types, staff, starts, rooms, mine, crew: CREW.map(({ id, name, about }) => ({ id, name: say(name), about: say(about) })), goals: GOALS.map(([id, name, about, , , tone]) => ({ id, name: say(name), about: say(about), tone })), cursors: CURSORS.map(([id, name, tone, about]) => ({ id, name: say(name), tone, about: say(about) })), skills: SKILLS.map(([id, by, name, words]) => ({ id, by, name: say(name), words: hasWords(id) ? words.split('\n')[0] : '' })), groups: GROUPS.map(([id, name]) => ({ id, name: say(name) })), templates: PRO_TEMPLATES.map((t) => ({ id: t.id, group: t.group, name: say(t.name), about: say(t.about), shape: t.aspect === 'original' ? '' : t.aspect, tone: t.tone, picture: SKILLS.findIndex(([id]) => id === t.kit[0][0]) })) }));
  await cp(path.join(here, 'art', 'skills.webp'), path.join(to, 'skills.webp')); console.log(`recipes ${recipes.length}, staff ${staff.length}, without English: ${[...new Set(missing)].join(' | ') || 'none'}`);
}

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
