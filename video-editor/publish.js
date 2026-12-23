// The window that brings a finished video to social media: straight to a connected account, with Claude, or with the app on the device.
import { openLocks } from './locks.js';
import { upload } from './studio.js';

const PASSWORD = 'editor-password';
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const button = (text, className, click) => { const b = Object.assign(make('button', text, className), { type: 'button' }); b.addEventListener('click', click); return b; };
// direct: the site can post by itself; claude: the Windsor.ai connector of Claude can fetch the video.
const APPS = {
  youtube: { name: 'YouTube', direct: true, claude: true, url: 'https://www.youtube.com/upload', most: 5000 },
  facebook: { name: 'Facebook', direct: true, claude: true, url: 'https://www.facebook.com/reels/create', most: 5000 },
  instagram: { name: 'Instagram', direct: true, claude: true, url: 'https://www.instagram.com/', most: 2200 },
  tiktok: { name: 'TikTok', claude: true, url: 'https://www.tiktok.com/upload', most: 2200 },
  linkedin: { name: 'LinkedIn', claude: true, url: 'https://www.linkedin.com/feed/', most: 3000 },
  share: { name: 'ibang app', most: 5000 },
};
// Asks for the six numbers of the authenticator app. Resolves to whether the owner got in.
let proving = null;
const prove = () => (proving ??= new Promise((resolve) => {
  const box = Object.assign(make('dialog'), { id: 'secondDialog' });
  const form = make('form');
  const code = Object.assign(make('input'), { name: 'code', inputMode: 'text', autocomplete: 'one-time-code', maxLength: 20, required: true, autocapitalize: 'characters', spellcheck: false });
  const label = make('label', '6 na numero mula sa authenticator app, o isang recovery code');
  label.append(code);
  const remember = Object.assign(make('input'), { type: 'checkbox' });
  const keep = make('label', '', 'check');
  keep.append(remember, ' Tandaan ang device na ito nang 30 araw');
  const say = make('p', '', 'say bad');
  say.setAttribute('role', 'alert');
  const go = make('button', 'Pumasok', 'primary');
  const actions = make('div', '', 'actions');
  actions.append(go, button('Huwag muna', '', () => box.close()));
  const title = make('h2', 'Ikaw ba ito?');
  title.id = 'secondTitle';
  box.setAttribute('aria-labelledby', title.id);
  form.append(title, label, keep, say, actions);
  box.append(form);
  document.body.append(box);
  let inside = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    go.disabled = true;
    say.textContent = '';
    try { await askBox({ action: 'guardIn', code: code.value, remember: remember.checked }); inside = true; box.close(); } catch (error) { say.textContent = error.message; code.select(); }
    go.disabled = false;
  });
  box.addEventListener('close', () => { box.remove(); proving = null; resolve(inside); });
  box.showModal();
  code.focus();
}));
export async function askBox(values, signal) {
  const response = await fetch('/api/box', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(values) }).catch((error) => { throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  const body = await response.json().catch(() => ({}));
  if (body.second && await prove()) return askBox(values, signal);
  if (response.status === 403 && body.locks && await openLocks(body.locks, (given) => askBox({ action: 'lockIn', ...given }))) return askBox(values, signal);
  if (!response.ok) throw new Error(body.error || `Nagka-error ang server (${response.status}).`);
  return body;
}
// from: { job, file } for a video of the cloud. Another one is sent up first and then has an id of its own.
export async function place(video, from, onSay = () => {}) {
  if (from) return from;
  const { id, url } = await askBox({ action: 'sendPost', size: video.size });
  await upload(url, new Blob([video], { type: 'video/mp4' }), (part) => onSay(`Ipinapadala ang video, ${Math.round(part * 100)}%`, part));
  return { post: id };
}
export async function postNow({ platform, video, from, title = '', text = '', privacy = 'public', again = false, signal, onSay = () => {} }) {
  const at = await place(video, from, onSay);
  signal?.throwIfAborted();
  onSay(`Ipino-post sa ${APPS[platform].name}…`, 0);
  let made = await askBox({ action: 'post', ...at, platform, title, text, privacy, again });
  for (let i = 0; made.draft && i < 12; i++) {
    onSay('Inihahanda pa ng Instagram ang video…', 0);
    made = await askBox({ action: 'post', ...at, platform, title, text, privacy, again, draft: made.draft });
  }
  if (!made.url) throw new Error('Matagal pa ang Instagram. Tingnan ang account mo bago ulitin, para hindi madoble.');
  return made;
}
const orderFor = (platform, { title, text, privacy }, url) => `I-post mo ang video na ito sa ${APPS[platform].name} ko gamit ang Windsor.ai connector. Ipakita muna sa akin ang ipo-post bago ituloy.\n\nVideo: ${url}\n${platform === 'youtube' ? `Title: ${title}\nPrivacy: ${privacy}\nDescription:\n${text}` : `Caption:\n${[title, text].filter(Boolean).join('\n\n')}`}`;

// Gives a finished video to Claude, who can post it with the connector of the owner. where: the apps, in words. Returns { go, order }.
export async function handToClaude({ where, video, from, title = '', text = '', signal, onSay = () => {} }) {
  const at = await place(video, from, onSay);
  signal?.throwIfAborted();
  const { url } = await askBox({ action: 'link', ...at });
  const order = `I-post mo ang video na ito sa ${where} ko gamit ang Windsor.ai connector. Kung may app na hindi pa naka-connect, ibigay ang link para ma-connect ko, tapos ituloy ang iba.\n\nVideo (gumagana nang 6 na oras): ${url}\nTitle: ${title || 'ikaw ang sumulat'}\nCaption:\n${text || 'ikaw ang sumulat, sa Tagalog, may hashtags'}`;
  return { go: `https://claude.ai/new?q=${encodeURIComponent(order)}`, order };
}

let dialog = null;
// video: a Blob, or from: { job, file }. ready(): asks for the password. done(url): after it was posted here.
export async function openPublish({ platform, video = null, from = null, name = 'video.mp4', title = '', text = '', privacy = 'public', again = false, ready, done }) {
  const app = APPS[platform];
  dialog?.remove();
  dialog = Object.assign(make('dialog'), { id: 'publishDialog' });
  const field = (label, el) => { const box = make('label', label); box.append(el); return box; };
  const head = Object.assign(make('input'), { value: title, maxLength: 100 });
  const words = Object.assign(make('textarea'), { value: text, rows: 5, maxLength: app.most });
  const say = make('p', '', 'say');
  say.setAttribute('role', 'status');
  const ways = make('div', '', 'ways');
  const close = button('Isara', '', () => dialog.close());
  const heading = make('h2', `I-post sa ${app.name}`);
  heading.id = 'publishTitle';
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.append(heading, field(platform === 'youtube' ? 'Title' : 'Unang linya', head), field('Caption at hashtags', words), say, ways, close);
  document.body.append(dialog);
  dialog.addEventListener('cancel', (e) => { if (close.disabled) e.preventDefault(); });
  dialog.showModal();
  const now = () => ({ title: head.value.trim(), text: words.value.trim(), privacy });
  const all = () => [head.value.trim(), words.value.trim()].filter(Boolean).join('\n\n');
  const tell = (message, bad = false) => { say.textContent = message; say.classList.toggle('bad', bad); };
  const work = async (task) => {
    const buttons = [...dialog.querySelectorAll('button')];
    buttons.forEach((b) => { b.disabled = true; });
    try { if (!ready || await ready()) await task(); } catch (error) { tell(error.message, true); }
    buttons.forEach((b) => { b.disabled = false; });
  };
  const way = (title_, about, ...actions) => { const box = make('section'); box.append(make('h3', title_), make('p', about), ...actions); ways.append(box); return box; };

  const file = video && new File([video], name, { type: 'video/mp4' });
  if (file && navigator.canShare?.({ files: [file] })) {
    way(platform === 'share' ? 'I-share' : `Gamit ang ${app.name} app`, 'Bubukas ang share ng phone mo. Nakakopya na ang caption, i-paste na lang.', button('I-share', 'primary', async () => {
      navigator.clipboard?.writeText(all()).catch(() => {});
      try { await navigator.share({ files: [file] }); } catch (error) { if (error.name !== 'AbortError') tell('Hindi na-share. I-download na lang ang video.', true); }
    }));
  }
  const save = Object.assign(make('a', 'I-download ang video', 'button'), { download: name });
  if (file) { save.href = URL.createObjectURL(video); dialog.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(save.href), 60000)); }
  const copy = button('Kopyahin ang caption', '', () => navigator.clipboard.writeText(all()).then(() => tell('Nakopya na ang caption.'), () => tell('Hindi makopya. Pindutin nang matagal ang text.', true)));
  const open = app.url ? [Object.assign(make('a', `Buksan ang ${app.name}`, 'button'), { href: app.url, target: '_blank', rel: 'noopener' })] : [];
  way('Ikaw ang magpo-post', 'I-download ang video, kopyahin ang caption, at i-post sa app.', ...(file ? [save] : []), copy, ...open);
  if (app.claude) {
    const go = Object.assign(make('a', 'Buksan si Claude', 'button primary'), { target: '_blank', rel: 'noopener', hidden: true });
    way('Ipa-post kay Claude', `Walang API key. Kailangang naka-connect ang ${app.name} mo sa Windsor.ai connector ng Claude. Ipapakita muna niya ang post bago ituloy.`, button('Ihanda para kay Claude', '', () => work(async () => {
      const at = await place(video, from, tell);
      from = at; // the second time it is there already
      const { url } = await askBox({ action: 'link', ...at });
      const order = orderFor(platform, now(), url);
      await navigator.clipboard?.writeText(order).catch(() => {});
      go.href = `https://claude.ai/new?q=${encodeURIComponent(order)}`;
      go.hidden = false;
      tell('Handa na. Pindutin ang Buksan si Claude. Kung walang laman ang chat, i-paste ang nakopyang utos. Gagana ang link ng video nang 6 na oras.');
    })), go);
  }
  if (!app.direct) return;
  const accounts = sessionStorage.getItem(PASSWORD) ? await askBox({ action: 'accounts' }).catch(() => ({})) : {};
  if (!dialog.open) return;
  if (!accounts[platform]) { way('Diretso mula sa site', `Hindi pa nakakonekta ang ${app.name}.`, Object.assign(make('a', 'I-connect sa Settings', 'button'), { href: 'settings.html#accounts' })); return; }
  const box = way(`Diretso sa ${accounts[platform].name}`, 'Ipo-post agad ng site. Panoorin muna ang video.', button('I-post ngayon', 'primary', () => work(async () => {
    const made = await postNow({ platform, video, from, ...now(), again, onSay: (words_) => tell(words_) });
    done?.(made.url);
    tell(made.locked ? 'Na-upload, pero ginawang private ng YouTube. Kailangan munang ma-verify ng Google ang project mo.' : 'Na-post na.');
    box.append(Object.assign(make('a', 'Tingnan ang post', 'button'), { href: made.url, target: '_blank', rel: 'noopener' }));
  })));
  ways.prepend(box);
}
