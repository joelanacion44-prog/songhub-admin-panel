// The IT bot: looks whether every part of the site works. Each check returns { name, state: ok | warn | bad, text }.
import { load } from './_store.js';
import { accounts } from './_social.js';

const HOUR = 3600e3;
const quick = async (work) => { try { return await work(); } catch (error) { console.error('Checkup', error.message); return null; } };

export async function checkup({ jobs, waiting }) {
  const password = process.env.EDITOR_PASSWORD.trim();
  const [groq, social, guard, replies] = await Promise.all([
    quick(async () => (await fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` }, signal: AbortSignal.timeout(8000) })).status),
    quick(accounts),
    quick(async () => (await load('settings/guard.json')).data || {}),
    quick(async () => (await load('settings/replies.json')).data || {}),
  ]);
  const queue = jobs.filter(waiting);
  const oldest = Math.min(...queue.map((j) => j.sent));
  const failed = jobs.filter((j) => j.failed && j.sent > Date.now() - 48 * HOUR);
  const connected = [social?.facebook && 'Facebook', social?.instagram && 'Instagram', social?.youtube && 'YouTube'].filter(Boolean);
  const weak = password.length < 12 || !/\d/.test(password) || !/[a-z]/i.test(password);
  const locks = Object.keys(guard?.locks || {}).length;
  const check = (name, state, text) => ({ name, state, text });
  return [
    groq === 200 ? check('Libreng AI', 'ok', 'Sumasagot ang Groq.') : [401, 403].includes(groq) ? check('Libreng AI', 'bad', 'Tinanggihan ang Groq API key. Gumawa ng bago sa console.groq.com at palitan sa Vercel.') : check('Libreng AI', 'warn', 'Hindi sumasagot ang Groq ngayon. Subukan ulit mamaya.'),
    guard && replies ? check('Lalagyan ng files', 'ok', 'Nababasa ang mga naka-save.') : check('Lalagyan ng files', 'bad', 'Hindi mabasa ang mga naka-save sa Vercel Blob.'),
    !queue.length ? check('24/7', 'ok', 'Walang naghihintay na video.') : Date.now() - oldest > 4 * HOUR ? check('24/7', 'warn', `${queue.length} video ang naghihintay, at mahigit 4 na oras na ang pinakauna.`) : check('24/7', 'ok', `${queue.length} video ang nasa pila.`),
    failed.length ? check('Mga video', 'warn', `${failed.length} video ang hindi natuloy sa huling 2 araw. Tingnan sa 24/7.`) : check('Mga video', 'ok', 'Walang pumalya sa huling 2 araw.'),
    check('Mga account', social ? 'ok' : 'bad', !social ? 'Hindi mabasa ang mga account.' : connected.length ? `Nakakonekta: ${connected.join(', ')}.` : 'Wala pang nakakonektang Facebook o YouTube.'),
    weak ? check('Password', 'warn', 'Madaling hulaan ang password ng editor. Gumamit ng 12 o higit pang letra at numero.') : check('Password', 'ok', 'Sapat ang haba ng password.'),
    guard?.on && locks ? check('Mga kandado', 'ok', 'Naka-on ang authenticator at may PIN o pattern.') : check('Mga kandado', 'warn', !guard?.on && !locks ? 'Password pa lang ang harang. Magdagdag ng authenticator, PIN o pattern.' : guard?.on ? 'Magdagdag ng PIN o pattern para sa Facebook at YouTube.' : 'Buksan din ang Google Authenticator.'),
  ];
}
