// Local server: EDITOR_PASSWORD=... GROQ_API_KEY=... npm run dev
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { POST } from './api/transcribe.js';

const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript'],
  '/captions.js': ['captions.js', 'text/javascript'],
  '/styles.css': ['styles.css', 'text/css'],
};
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname === '/api/transcribe' && req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const out = await POST(new Request(url, { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }));
      res.writeHead(out.status, { 'content-type': 'application/json' });
      return res.end(await out.text());
    }
    const file = files[url.pathname];
    if (!file) return res.writeHead(404).end('Not found');
    const body = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { 'content-type': file[1] }).end(body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
