import { json, requireAuth, readManifest, writeManifest, gh, rawUrl, config } from './_shared.js';
const safe = s => String(s || '').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^\.+/, '').slice(0, 120);
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  try {
    if (req.method === 'GET') {
      const { manifest } = await readManifest();
      return json(res, 200, { files: manifest.files });
    }
    if (req.method === 'POST' && req.query.action === 'upload') {
      const folder = String(req.query.folder || 'songs');
      if (!['sound', 'songs', 'bgv', 'bgphoto', 'other'].includes(folder)) return json(res, 400, { error: 'Invalid destination folder.' });
      const filename = safe(req.query.name);
      if (!filename) return json(res, 400, { error: 'A valid filename is required.' });
      const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body || '');
      if (!bytes.length) return json(res, 400, { error: 'Empty upload.' });
      if (bytes.length > 3 * 1024 * 1024) return json(res, 413, { error: 'This Vercel upload endpoint is limited to 3 MB per file. For larger SoundFonts, MP3s and videos, upload through GitHub Desktop/web and use the manifest editor, or move binary storage to a dedicated object-storage service.' });
      const c = config();
      const path = `${c.contentDir}/${folder}/${filename}`;
      let existingSha = null;
      try { const old = await gh(path + `?ref=${encodeURIComponent(c.branch)}`); existingSha = old.sha; } catch (e) { if (!/Not Found|404/i.test(e.message)) throw e; }
      const uploaded = await gh(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `SongHub Admin: upload ${filename}`, content: bytes.toString('base64'), branch: c.branch, ...(existingSha ? { sha: existingSha } : {}) }) });
      const { manifest, sha } = await readManifest();
      const url = rawUrl(path);
      const entry = { folder, fileName: filename, url, size: bytes.length };
      const next = manifest.files.filter(f => !(f.folder === folder && f.fileName === filename));
      next.push(entry);
      await writeManifest(next, sha);
      return json(res, 200, { ok: true, file: entry, commit: uploaded.commit?.sha });
    }
    if (req.method === 'POST' && req.query.action === 'register') {
      const folder = String(req.body?.folder || 'songs');
      const filename = safe(req.body?.fileName);
      if (!['sound', 'songs', 'bgv', 'bgphoto', 'other'].includes(folder) || !filename) return json(res, 400, { error: 'Provide a valid folder and file name.' });
      const c = config(); const path = `${c.contentDir}/${folder}/${filename}`;
      const meta = await gh(path + `?ref=${encodeURIComponent(c.branch)}`);
      const { manifest, sha } = await readManifest();
      const entry = { folder, fileName: filename, url: rawUrl(path), size: Number(meta.size) || 0 };
      const next = manifest.files.filter(f => !(f.folder === folder && f.fileName === filename)); next.push(entry);
      await writeManifest(next, sha);
      return json(res, 200, { ok: true, file: entry });
    }
    if (req.method === 'POST' && req.query.action === 'delete') {
      const folder = String(req.body?.folder || ''), filename = safe(req.body?.fileName);
      const { manifest, sha } = await readManifest();
      const entry = manifest.files.find(f => f.folder === folder && f.fileName === filename);
      if (!entry) return json(res, 404, { error: 'File is not listed in the manifest.' });
      const c = config(); const path = `${c.contentDir}/${folder}/${filename}`;
      const meta = await gh(path + `?ref=${encodeURIComponent(c.branch)}`);
      await gh(path, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `SongHub Admin: delete ${filename}`, sha: meta.sha, branch: c.branch }) });
      await writeManifest(manifest.files.filter(f => !(f.folder === folder && f.fileName === filename)), sha);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { error: 'Method not allowed.' });
  } catch (e) { return json(res, 500, { error: e.message || 'Request failed.' }); }
}
