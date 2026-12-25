// The code of this very deployment as one .tgz, for the cloud computer of the owner (auto/worker.mjs). So it needs no access to GitHub, and it always works
// with the same version as the site. Only with the password in the authorization header, the way that the worker sends it.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { denied, fail } from './_shared.js';

const FOLDERS = ['api', 'art', 'auto', 'vendor'];
const FILES = /^[\w.-]+\.(m?js|json|html|css|svg|png|webp|webmanifest|tflite|txt)$/;
async function list(root) {
  const names = [];
  for (const e of await readdir(root, { withFileTypes: true })) if (e.isFile() && FILES.test(e.name) && !e.name.startsWith('.')) names.push(e.name);
  for (const folder of FOLDERS) for (const e of await readdir(join(root, folder), { withFileTypes: true })) if (e.isFile() && FILES.test(e.name)) names.push(`${folder}/${e.name}`);
  return names.sort();
}
// The head of a file in a tar archive.
function head(name, size) {
  const block = Buffer.alloc(512);
  const put = (text, at) => block.write(text, at, 'latin1');
  put(name, 0); put('0000644\0', 100); put('0000000\0', 108); put('0000000\0', 116); put(`${size.toString(8).padStart(11, '0')}\0`, 124); put('00000000000\0', 136); put('        ', 148); put('0', 156); put('ustar\x0000', 257);
  put(`${block.reduce((sum, b) => sum + b, 0).toString(8).padStart(6, '0')}\0 `, 148);
  return block;
}
export async function* tar(root, names) {
  for (const name of names) {
    const body = await readFile(join(root, name));
    yield head(name, body.length);
    yield body;
    if (body.length % 512) yield Buffer.alloc(512 - (body.length % 512));
  }
  yield Buffer.alloc(1024);
}
export async function source(request) {
  if (request.headers.has('x-editor-password') || !request.headers.has('authorization')) return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const refusal = await denied(request, { worker: true, sure: true });
  if (refusal) return refusal;
  const root = fileURLToPath(new URL('..', import.meta.url)); // on Vercel the pages lie in a folder below the working directory
  const names = await list(root).catch((error) => { console.error('Source', error.message); return []; });
  if (!names.includes('auto/worker.mjs') || !names.includes('dev.mjs') || !names.includes('package-lock.json')) return fail(500, 'Kulang ang code sa server.');
  return new Response(Readable.toWeb(Readable.from(tar(root, names)).pipe(createGzip({ level: 6 }))), { headers: { 'content-type': 'application/gzip', 'cache-control': 'no-store' } });
}
