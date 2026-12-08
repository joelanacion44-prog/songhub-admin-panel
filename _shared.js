import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';

export function json(res, status, data) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(data));
}
export function cookieOptions() {
  return 'Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800';
}
export function clearCookie(res) {
  res.setHeader('Set-Cookie', 'songhub_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
}
function b64url(value) { return Buffer.from(value).toString('base64url'); }
function signature(value) { return createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('base64url'); }
export function makeSession() {
  const payload = b64url(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000, nonce: randomBytes(12).toString('hex') }));
  return `${payload}.${signature(payload)}`;
}
export function validSession(req) {
  if (!process.env.SESSION_SECRET) return false;
  const raw = req.headers.cookie || '';
  const match = raw.split(';').map(v => v.trim()).find(v => v.startsWith('songhub_session='));
  if (!match) return false;
  const token = decodeURIComponent(match.slice('songhub_session='.length));
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = signature(payload);
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}
export function requireAuth(req, res) {
  if (!validSession(req)) { json(res, 401, { error: 'Please sign in again.' }); return false; }
  return true;
}
export function config() {
  const { GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH = 'main', GITHUB_MANIFEST_PATH = 'manifest.json', GITHUB_CONTENTS_DIR = 'downloads' } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO) throw new Error('Missing GitHub environment variables. Configure GITHUB_TOKEN, GITHUB_OWNER and GITHUB_REPO in Vercel.');
  return { token: GITHUB_TOKEN, owner: GITHUB_OWNER, repo: GITHUB_REPO, branch: GITHUB_BRANCH, manifestPath: GITHUB_MANIFEST_PATH, contentDir: GITHUB_CONTENTS_DIR };
}
export async function gh(path, options = {}) {
  const c = config();
  const [filePath, query = ''] = path.split('?');
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/contents/${encodedPath}${query ? `?${query}` : ''}`, {
    ...options,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `GitHub API error ${response.status}`);
  return data;
}
export async function readManifest() {
  const c = config();
  try {
    const data = await gh(c.manifestPath + `?ref=${encodeURIComponent(c.branch)}`);
    const parsed = JSON.parse(Buffer.from(data.content || '', 'base64').toString('utf8'));
    return { manifest: { files: Array.isArray(parsed.files) ? parsed.files : [] }, sha: data.sha };
  } catch (e) {
    if (/Not Found|404/i.test(e.message)) return { manifest: { files: [] }, sha: null };
    throw e;
  }
}
export async function writeManifest(files, sha) {
  const c = config();
  const body = { message: 'SongHub Admin: update manifest.json', content: Buffer.from(JSON.stringify({ files }, null, 2) + '\n').toString('base64'), branch: c.branch };
  if (sha) body.sha = sha;
  return gh(c.manifestPath, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
export function rawUrl(path) {
  const c = config();
  return `https://raw.githubusercontent.com/${c.owner}/${c.repo}/${encodeURIComponent(c.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
