import { json, requireAuth, readManifest, writeManifest } from './_shared.js';
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const { manifest, sha } = await readManifest();
    const result = await writeManifest(manifest.files, sha);
    return json(res, 200, { ok: true, url: result.content?.html_url || '', files: manifest.files.length, commit: result.commit?.sha || '' });
  } catch (e) { return json(res, 500, { error: e.message || 'Publish failed.' }); }
}
