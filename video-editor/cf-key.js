// The free key for AI pictures of Cloudflare, kept on this device only.
const KEY = 'cf-key';
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v?.account && v?.token ? v : null; } catch { return null; } };
export const cfKey = () => read();
export const dropCfKey = () => localStorage.removeItem(KEY);
export const cfHeaders = () => { const k = read(); return k ? { 'x-cf-account': k.account, 'x-cf-token': k.token } : {}; };
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// True when the pictures can be asked for. 'site': the owner says that the key is in the settings of the site.
export function cfReady(again = false) {
  if (!again && (read() || localStorage.getItem('cf-site') === '1')) return Promise.resolve(true);
  const box = make('dialog', { id: 'cfDialog' }); const say = make('p', { className: 'hint' }); say.setAttribute('role', 'status'); const title = make('h2', { id: 'cfTitle', textContent: 'Libreng AI larawan' }); box.setAttribute('aria-labelledby', title.id);
  const account = make('input', { autocomplete: 'off', spellcheck: false }); const token = make('input', { type: 'password', autocomplete: 'off', spellcheck: false });
  const no = make('button', { type: 'button', textContent: 'Isara' }); const site = make('button', { type: 'button', textContent: 'Nasa Vercel na' });
  const form = make('form', { method: 'dialog' }, title, make('p', { textContent: 'Galing sa Cloudflare ang mga larawan. Libre ito, walang card, at may hangganan bawat araw.' }),
    make('ol', {}, make('li', {}, make('a', { href: 'https://dash.cloudflare.com/sign-up', target: '_blank', rel: 'noopener', textContent: 'Gumawa ng Cloudflare account' }), ' at buksan ang Workers AI.'), make('li', { textContent: 'Pindutin ang Use REST API, tapos Create a Workers AI API Token. Kopyahin ang token.' }), make('li', { textContent: 'Kopyahin din ang Account ID sa parehong page.' }), make('li', { textContent: 'I-paste ang dalawa rito.' })),
    make('label', {}, 'Account ID ', account), make('label', {}, 'API token ', token), say, make('p', { className: 'hint', textContent: 'Sa device na ito lang naka-save ang key.' }), make('div', { className: 'actions' }, make('button', { type: 'submit', className: 'primary', textContent: 'I-save' }), site, no));
  box.append(form);
  return new Promise((resolve) => {
    let ok = false; no.addEventListener('click', () => box.close()); site.addEventListener('click', () => { localStorage.setItem('cf-site', '1'); ok = true; box.close(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); const [a, t] = [account.value.trim().toLowerCase(), token.value.trim()]; if (!/^[a-f0-9]{32}$/.test(a)) { say.textContent = 'Hindi tama ang Account ID. 32 letra at numero ito.'; return; } if (!/^[\w-]{30,120}$/.test(t)) { say.textContent = 'Hindi mukhang token iyan. Kopyahin ulit.'; return; } localStorage.setItem(KEY, JSON.stringify({ account: a, token: t })); ok = true; box.close(); });
    box.addEventListener('close', () => { box.remove(); resolve(ok); }, { once: true }); document.body.append(box); box.showModal(); account.focus();
  });
}
