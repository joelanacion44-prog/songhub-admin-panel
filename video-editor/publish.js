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
// cover: the thumbnail, a JPEG; without it the video still goes up.
export async function place(video, from, onSay = () => {}, cover = null, days = 2) {
  if (from) return from;
  const picture = cover?.size && await smallCover(cover).catch(() => null);
  const { id, url, coverUrl } = await askBox({ action: 'sendPost', size: video.size, ...(days > 2 && { days }), ...(picture && { cover: picture.size }) });
  if (coverUrl) await upload(coverUrl, picture, () => {}).catch((error) => console.warn('Thumbnail', error));
  await upload(url, new Blob([video], { type: 'video/mp4' }), (part) => onSay(`Ipinapadala ang video, ${Math.round(part * 100)}%`, part));
  return { post: id };
}
// YouTube takes up to 2 MB everywhere; the thumbnail is at most 1920 pixels long.
async function smallCover(blob) {
  const picture = await createImageBitmap(blob); const k = Math.min(1, 1920 / Math.max(picture.width, picture.height));
  if (k === 1 && blob.type === 'image/jpeg' && blob.size < 1.9e6) { picture.close(); return blob; }
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * k), height: Math.round(picture.height * k) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height); picture.close();
  return new Promise((ok) => { canvas.toBlob(ok, 'image/jpeg', 0.88); });
}
const rest = (ms, signal) => new Promise((ok) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); ok(); }, { once: true }); });
// Puts the thumbnail on a video that is on YouTube already. YouTube wants to finish the video first, above all a Short. Returns what happened, in words.
export async function coverNow({ at, url, signal, onSay = () => {}, pause = 12000, tries = 25 }) {
  const video = url?.match(/youtu\.be\/([\w-]{11})$/)?.[1];
  if (!video) return '';
  for (let i = 1; i <= tries && !signal?.aborted; i++) {
    try {
      const { state, why } = await askBox({ action: 'postCover', ...at, video, last: i === tries }, signal);
      if (state === 'ok') return 'Nakakabit na ang thumbnail.';
      if (state === 'bad') return `Hindi naikabit ang thumbnail: ${why}`;
      onSay('Na-post na. Hinihintay ang YouTube para maikabit ang thumbnail…', i / tries);
    } catch (error) { if (signal?.aborted) break; if (i === tries || /password|kandado|PIN/i.test(error.message)) return `Hindi naikabit ang thumbnail: ${error.message}`; }
    await rest(pause, signal);
  }
  return 'Hindi na nahintay ang thumbnail. Ilagay ito sa YouTube Studio.';
}
// The first comment of the owner, in the same way as the thumbnail.
export async function commentNow({ url, comment, signal, onSay = () => {}, pause = 12000, tries = 25 }) {
  const video = url?.match(/youtu\.be\/([\w-]{11})$/)?.[1];
  if (!video || !comment?.trim()) return '';
  for (let i = 1; i <= tries && !signal?.aborted; i++) {
    try {
      const { state, why } = await askBox({ action: 'postComment', video, text: comment, last: i === tries }, signal);
      if (state === 'ok') return 'Nailagay na ang unang comment.';
      if (state === 'bad') return `Hindi nailagay ang unang comment: ${why}`;
      onSay('Na-post na. Hinihintay ang YouTube para mailagay ang unang comment…', i / tries);
    } catch (error) { if (signal?.aborted) break; if (i === tries || /password|kandado|PIN/i.test(error.message)) return `Hindi nailagay ang unang comment: ${error.message}`; }
    await rest(pause, signal);
  }
  return 'Hindi na nahintay ang unang comment. Ilagay ito sa YouTube.';
}
export async function postNow({ platform, video, from, cover = null, title = '', text = '', tags = '', privacy = 'public', again = false, due = 0, comment = '', signal, onSay = () => {} }) { // due: when the app shows it, in milliseconds; the app itself waits for that hour
  const at = await place(video, from, onSay, platform === 'youtube' ? cover : null, due ? Math.ceil((due - Date.now()) / 864e5) + 2 : 2);
  signal?.throwIfAborted();
  onSay(due ? `Inilalagay sa schedule ng ${APPS[platform].name}…` : `Ipino-post sa ${APPS[platform].name}…`, 0);
  let made = await askBox({ action: 'post', ...at, platform, title, text, ...(tags && { tags }), privacy, again, ...(due && { due, ...(comment && { comment }) }) });
  if (made.queued) return { ...made, at };
  for (let i = 0; made.draft && i < 12; i++) {
    onSay('Inihahanda pa ng Instagram ang video…', 0);
    made = await askBox({ action: 'post', ...at, platform, title, text, ...(tags && { tags }), privacy, again, draft: made.draft });
  }
  if (!made.url) throw new Error('Matagal pa ang Instagram. Tingnan ang account mo bago ulitin, para hindi madoble.');
  return { ...made, at };
}

// Puts a finished video in the list that Claude takes and posts by himself. where: the apps, in words.
const CLAUDE_MOST = 100 * 1024 * 1024; // what the YouTube upload of Windsor.ai takes
export const CLAUDE_SAYS = 'Nasa pila na ni Claude. Kusa niya itong ipo-post, bawat oras siya tumitingin. Makikita ang resulta sa 24/7 page. Para sa YouTube, dapat nakasulat muna roon ang pangalan ng channel mo.';
export async function handToClaude({ where, video, from, title = '', text = '', tags = '', privacy = 'public', signal, onSay = () => {} }) {
  if (!title.trim()) throw new Error('Isulat muna ang title ng video.');
  if (video?.size > CLAUDE_MOST && /youtube/i.test(where)) throw new Error('Hanggang 100 MB lang ang kaya ni Claude sa YouTube. I-connect ang YouTube sa Settings para site ang mag-post.');
  const at = await place(video, from, onSay);
  signal?.throwIfAborted();
  await askBox({ action: 'claudeSend', ...at, where, title, text, ...(tags && { tags }), privacy });
}

let dialog = null;
// video: a Blob, or from: { job, file }. cover: the thumbnail for YouTube, or true when it is beside the video of the job. ready(): asks for the password. done(url): after it was posted here.
export async function openPublish({ platform, video = null, from = null, name = 'video.mp4', title = '', text = '', tags = '', comment = '', privacy = 'public', again = false, cover = null, ready, done }) {
  const app = APPS[platform];
  dialog?.remove();
  dialog = Object.assign(make('dialog'), { id: 'publishDialog' });
  const field = (label, el) => { const box = make('label', label); box.append(el); return box; };
  const head = Object.assign(make('input'), { value: title, maxLength: 100 });
  const words = Object.assign(make('textarea'), { value: text, rows: 5, maxLength: app.most });
  const search = Object.assign(make('textarea'), { value: tags, rows: 2, maxLength: 480, placeholder: 'mystery story, hidden message' });
  const first = Object.assign(make('textarea'), { value: comment, rows: 2, maxLength: 900, placeholder: 'Kayo, ano ang gagawin ninyo?' });
  const say = make('p', '', 'say');
  say.setAttribute('role', 'status');
  const ways = make('div', '', 'ways');
  const close = button('Isara', '', () => dialog.close());
  const heading = make('h2', `I-post sa ${app.name}`);
  heading.id = 'publishTitle';
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.append(heading, field(platform === 'youtube' ? 'Title' : 'Unang linya', head), field('Caption at hashtags', words), ...(platform === 'youtube' ? [field('Tags, may kuwit sa pagitan', search), field('Unang comment, kusang ilalagay pag diretso mula sa site', first)] : []), say, ways, close);
  document.body.append(dialog);
  dialog.addEventListener('cancel', (e) => { if (close.disabled) e.preventDefault(); });
  dialog.showModal();
  const now = () => ({ title: head.value.trim(), text: words.value.trim(), ...(platform === 'youtube' && search.value.trim() && { tags: search.value.trim() }), privacy });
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
    way('Ipa-post kay Claude', `Ipapadala agad ang video kay Claude at siya ang magpo-post, kahit isara mo ito. Kailangang naka-connect ang ${app.name} mo sa Windsor.ai connector ng Claude.`, button('Ipadala kay Claude', '', () => work(async () => {
      from = await place(video, from, tell, platform === 'youtube' ? cover : null); // the second time it is there already
      await handToClaude({ where: app.name, from, ...now() });
      tell(CLAUDE_SAYS);
    })));
  }
  if (platform === 'youtube' && cover instanceof Blob) {
    const picture = Object.assign(make('img', '', 'publish-cover'), { src: URL.createObjectURL(cover), alt: 'Thumbnail na ikakabit' });
    dialog.addEventListener('close', () => URL.revokeObjectURL(picture.src)); heading.after(picture);
  }
  if (!app.direct) return;
  const accounts = sessionStorage.getItem(PASSWORD) ? await askBox({ action: 'accounts' }).catch(() => ({})) : {};
  if (!dialog.open) return;
  if (!accounts[platform]) { way('Diretso mula sa site', `Hindi pa nakakonekta ang ${app.name}.`, Object.assign(make('a', 'I-connect sa Settings', 'button'), { href: 'settings.html#accounts' })); return; }
  const box = way(`Diretso sa ${accounts[platform].name}`, 'Ipo-post agad ng site. Panoorin muna ang video.', button('I-post ngayon', 'primary', () => work(async () => {
    const made = await postNow({ platform, video, from, cover, ...now(), again, onSay: (words_) => tell(words_) });
    done?.(made.url);
    const said = made.locked ? 'Na-upload, pero ginawang private ng YouTube. Kailangan munang ma-verify ng Google ang project mo.' : 'Na-post na.';
    tell(said);
    if (platform === 'youtube') {
      const after = { url: made.url, onSay: (words_) => { close.disabled = false; tell(words_); } }; close.disabled = false; const told = first.value.trim() && privacy !== 'private' && !made.locked ? await commentNow({ ...after, comment: first.value }) : '';
      tell([said, told, cover && await coverNow({ at: made.at, ...after })].filter(Boolean).join(' '));
    }
    box.append(Object.assign(make('a', 'Tingnan ang post', 'button'), { href: made.url, target: '_blank', rel: 'noopener' }));
  })));
  ways.prepend(box);
}
