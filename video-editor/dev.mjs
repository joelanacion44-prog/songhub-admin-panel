// Local server: EDITOR_PASSWORD=... GROQ_API_KEY=... npm run dev
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { POST as transcribe } from './api/transcribe.js';
import { POST as speak } from './api/speak.js';
import { POST as translate } from './api/translate.js';
import { POST as post } from './api/post.js';
import { POST as edit } from './api/edit.js';
import { POST as pick } from './api/pick.js';
import { POST as script } from './api/script.js';
import { GET as boxGet, POST as box } from './api/box.js';
import { POST as story } from './api/story.js';
import { POST as picture } from './api/picture.js';
import { POST as voice } from './api/voice.js';
import { POST as motion } from './api/motion.js';

const api = { '/api/transcribe': transcribe, '/api/speak': speak, '/api/translate': translate, '/api/post': post, '/api/edit': edit, '/api/pick': pick, '/api/box': box, '/mcp': box, '/api/story': story, '/api/picture': picture, '/api/voice': voice, '/api/motion': motion, '/api/script': script };

// The same security headers as on Vercel, so that a page that breaks them breaks here too.
const rules = JSON.parse(await readFile(new URL('vercel.json', import.meta.url))).headers.map(({ source, headers }) => [new RegExp(`^${source}$`), Object.fromEntries(headers.map(({ key, value }) => [key, value]))]);
const headersFor = (path) => Object.assign({}, ...rules.filter(([source]) => source.test(path)).map(([, headers]) => headers));
const types = { js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp', json: 'application/json', webmanifest: 'application/manifest+json', tflite: 'application/octet-stream', zip: 'application/zip' };
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    const signIn = /^\/(\.well-known|oauth)\//.test(url.pathname);
    if ((api[url.pathname] && req.method === 'POST') || signIn) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const out = req.method === 'POST' ? await (signIn ? box : api[url.pathname])(new Request(url, { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) })) : await boxGet(new Request(url, { headers: req.headers }));
      res.writeHead(out.status, { ...Object.fromEntries(out.headers), 'set-cookie': out.headers.getSetCookie() });
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const name = url.pathname === '/' ? 'index.html' : url.pathname.match(/^\/((?:(?:vendor|art|skills)\/)?[\w-]+\.(?:html|js|css|png|svg|webp|json|webmanifest|tflite|zip))$/)?.[1];
    const body = name && await readFile(new URL(name, import.meta.url)).catch(() => null);
    if (!body) return res.writeHead(404).end('Not found');
    res.writeHead(200, { ...headersFor(url.pathname), 'content-type': types[name.split('.').pop()] || 'text/html; charset=utf-8' }).end(body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
