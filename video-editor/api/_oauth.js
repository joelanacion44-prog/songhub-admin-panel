// Sign-in for chat apps that cannot send a key, such as ChatGPT and Gemini: OAuth 2.1 with PKCE. Nothing is stored; every code and token is signed.
// The owner signs in with the password of the editor, on this site. A new password ends all connections.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { isOwner, readOwner } from './_session.js';

const digest = (s) => createHash('sha256').update(s).digest();
const MINUTE = 60;
const LIFE = { code: 2 * MINUTE, access: 60 * MINUTE, refresh: 60 * 24 * 60 * MINUTE, state: 15 * MINUTE };
// Only these places may receive a code, so that a link made by somebody else cannot catch one.
const APPS = { 'chatgpt.com': 'ChatGPT', 'chat.openai.com': 'ChatGPT', 'claude.ai': 'Claude', 'claude.com': 'Claude' };
// Gemini comes back through a relay of Google that serves many projects, so the path has to be the one of an app. It registers six of these at once.
const RELAY = /^oauth-redirect(-sandbox|-test)?\.googleusercontent\.com$/;
const PATHS = { 'oauth-protected-resource': 'resource', 'oauth-authorization-server': 'server', register: 'register', authorize: 'authorize', token: 'token', youtube: 'youtube', facebook: 'facebook' };

const mark = (text) => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update(`oauth-1.${text}`).digest('base64url');
const now = () => Math.floor(Date.now() / 1000);
function seal(kind, data = {}) {
  const text = Buffer.from(JSON.stringify({ ...data, kind, ...(LIFE[kind] && { exp: now() + LIFE[kind] }) })).toString('base64url');
  return `${text}.${mark(text)}`;
}
function unseal(kind, given) {
  const [text, sign] = String(given ?? '').split('.');
  if (!text || !sign || !process.env.EDITOR_PASSWORD?.trim() || !timingSafeEqual(digest(sign), digest(mark(text)))) return null;
  const data = JSON.parse(Buffer.from(text, 'base64url'));
  return data.kind === kind && !(data.exp < now()) ? data : null;
}
export const validToken = (given) => Boolean(unseal('access', given));
// Goes to Google or Facebook and back, to know that the owner started it here.
export const sealState = (to) => seal('state', { to });
export const validState = (given, to) => unseal('state', given)?.to === to;
export const originOf = (request) => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : new URL(request.url).origin);
// Which part of the sign-in a request is for; the rewrites in vercel.json give the name.
export function oauthPart(url) {
  const name = url.searchParams.get('oauth') || url.pathname.match(/^\/(?:\.well-known|oauth)\/([\w-]+)/)?.[1];
  return name && Object.hasOwn(PATHS, name) ? PATHS[name] : '';
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const wrong = (error, why, status = 400) => json({ error, error_description: why }, status);
function appOf(uri) {
  try {
    const url = new URL(uri);
    if (url.protocol !== 'https:' || url.port || url.username || url.hash) return '';
    if (RELAY.test(url.hostname)) return /^\/[ra]\/[\w.~:-]+$/.test(url.pathname) && !url.search ? 'Gemini' : '';
    return Object.hasOwn(APPS, url.hostname) ? APPS[url.hostname] : '';
  } catch { return ''; }
}
const safe = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ASKED = ['response_type', 'client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'state', 'resource', 'scope'];

function page(values, app, problem = '', status = 200) {
  const inside = app ? `<p>Papayagan mo ang ${app} na maghanda ng plano ng video at tingnan ang mga video mo sa 24/7. Hindi ito makakapag-post at hindi nito makikita ang password mo.</p><p>Ituloy lang kung ikaw mismo ang nagsimula nito sa ${app}, ngayon lang.</p>
  <form method="post" action="/oauth/authorize">${ASKED.map((k) => (values[k] ? `<input type="hidden" name="${k}" value="${safe(values[k])}">` : '')).join('')}
  <label>Password ng editor <input name="password" type="password" autocomplete="current-password" required autofocus></label>${problem && `<p class="bad" role="alert">${problem}</p>`}<button>Payagan ang ${app}</button></form>` : `<p class="bad">${problem}</p>`;
  return new Response(`<!DOCTYPE html><html lang="fil"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>I-connect ang Video Editor</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#0e0d10;color:#f7f3ef;font:17px/1.5 system-ui,sans-serif}main{width:100%;max-width:420px;padding:28px;border-radius:20px;background:#211f24}h1{margin:0 0 10px;font-size:26px;line-height:1.2}label{display:block;font-weight:600}input{display:block;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #57525d;border-radius:12px;background:#0e0d10;color:inherit;font:inherit}button{width:100%;padding:14px;border:0;border-radius:12px;background:#ff7352;color:#1d1a20;font:700 17px system-ui,sans-serif;cursor:pointer}.bad{color:#ffa9b9}:focus-visible{outline:3px solid #8fd0ff;outline-offset:2px}</style>
<main><h1>I-connect ang Video Editor</h1>${inside}</main></html>`, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" },
  });
}

async function authorize(values, password, request) {
  const client = unseal('client', values.client_id);
  // Without a known place to go back to, the problem stays on this page.
  if (!client?.redirects.includes(values.redirect_uri)) return page(values, '', 'Hindi kilala ang app na ito. I-connect ulit mula sa ChatGPT o Gemini.', 400);
  if (values.response_type !== 'code' || values.code_challenge_method !== 'S256' || !/^[\w-]{43}$/.test(values.code_challenge || '')) return page(values, '', 'Hindi kumpleto ang hiling. I-connect ulit mula sa ChatGPT o Gemini.', 400);
  const app = appOf(values.redirect_uri);
  if (password === null) return page(values, app);
  if (!timingSafeEqual(digest(password.trim()), digest(process.env.EDITOR_PASSWORD.trim()))) return page(values, app, 'Mali ang password.', 401);
  const owner = await readOwner(true);
  if (owner?.only && !isOwner(request, owner)) return page(values, app, 'May-ari lang ang puwedeng pumayag. Mag-sign in muna sa <a href="/profile.html" target="_blank" rel="noopener">Profile</a> sa browser na ito, tapos pindutin ulit ang button.', 401);
  const back = new URL(values.redirect_uri);
  back.searchParams.set('code', seal('code', { client: values.client_id, redirect: values.redirect_uri, challenge: values.code_challenge }));
  if (values.state) back.searchParams.set('state', values.state);
  return new Response(null, { status: 303, headers: { location: back.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}

// Some apps put their id in the header even when there is no secret.
function idIn(header) {
  try { return decodeURIComponent(Buffer.from(/^Basic (.+)$/i.exec(header || '')[1], 'base64').toString().split(':')[0]); } catch { return ''; }
}
function token(form, header) {
  const client = form.get('client_id') || idIn(header);
  if (!unseal('client', client)) return wrong('invalid_client', 'Unknown client', 401);
  if (form.get('grant_type') === 'authorization_code') {
    const code = unseal('code', form.get('code'));
    const proof = createHash('sha256').update(form.get('code_verifier') || '').digest('base64url');
    if (!code || code.client !== client || code.redirect !== form.get('redirect_uri') || code.challenge !== proof) return wrong('invalid_grant', 'The code is wrong or too old');
  } else if (form.get('grant_type') === 'refresh_token') {
    if (unseal('refresh', form.get('refresh_token'))?.client !== client) return wrong('invalid_grant', 'Sign in again');
  } else return wrong('unsupported_grant_type', 'Use authorization_code or refresh_token');
  return json({ access_token: seal('access'), token_type: 'Bearer', expires_in: LIFE.access, refresh_token: seal('refresh', { client }), scope: 'video' });
}

export async function oauth(request, part) {
  const origin = originOf(request);
  const post = request.method === 'POST';
  if (part === 'resource') return json({ resource: `${origin}/mcp`, authorization_servers: [origin], scopes_supported: ['video'], bearer_methods_supported: ['header'], resource_name: 'Video Editor' });
  if (part === 'server') {
    return json({
      issuer: origin, authorization_endpoint: `${origin}/oauth/authorize`, token_endpoint: `${origin}/oauth/token`, registration_endpoint: `${origin}/oauth/register`,
      response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['video'],
    });
  }
  if (!process.env.EDITOR_PASSWORD?.trim()) return wrong('server_error', 'EDITOR_PASSWORD is missing', 500);
  if (part === 'authorize') {
    const given = post ? await request.formData().catch(() => new FormData()) : new URL(request.url).searchParams;
    const values = Object.fromEntries(ASKED.map((k) => [k, String(given.get(k) ?? '').slice(0, 4000)]));
    return authorize(values, post ? String(given.get('password') ?? '') : null, request);
  }
  if (!post) return new Response(null, { status: 405, headers: { allow: 'POST' } });
  if (part === 'token') return token(await request.formData().catch(() => new FormData()), request.headers.get('authorization'));
  const asked = await request.json().catch(() => null);
  const redirects = asked?.redirect_uris;
  if (!Array.isArray(redirects) || !redirects.length || redirects.length > 8 || !redirects.every((uri) => typeof uri === 'string' && uri.length < 500 && appOf(uri))) return wrong('invalid_redirect_uri', 'Only ChatGPT, Claude and Gemini can connect');
  return json({ client_id: seal('client', { redirects }), client_id_issued_at: now(), redirect_uris: redirects, client_name: String(asked.client_name ?? '').slice(0, 80), token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }, 201);
}
