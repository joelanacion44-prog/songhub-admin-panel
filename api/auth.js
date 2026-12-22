import { json, cookieOptions, clearCookie, makeSession, validSession } from './_shared.js';
export default async function handler(req, res) {
  const action = req.query.action || '';
  if (req.method === 'GET' && action === 'me') return json(res, 200, { authenticated: validSession(req) });
  if (req.method === 'POST' && action === 'login') {
    if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) return json(res, 500, { error: 'Set ADMIN_PASSWORD and SESSION_SECRET in Vercel.' });
    const password = req.body?.password || '';
    if (password !== process.env.ADMIN_PASSWORD) return json(res, 401, { error: 'Incorrect password.' });
    res.setHeader('Set-Cookie', `songhub_session=${makeSession()}; ${cookieOptions()}`);
    return json(res, 200, { authenticated: true });
  }
  if (req.method === 'POST' && action === 'logout') { clearCookie(res); return json(res, 200, { ok: true }); }
  return json(res, 404, { error: 'Not found.' });
}
