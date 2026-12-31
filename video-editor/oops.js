// An error in plain words: what happened, why, and what to do now, with the button that does it. It watches the status lines of the page.
import { key, make } from './pins.js';

const go = (name, href) => ({ name, href });
// [what the message looks like, what happened, why, what to do, button]. The first that fits is taken.
const KINDS = [
  [/Hindi hahayaan|Itinigil\.?$|^Tumatakbo pa/, null],
  [/storage ng site|lalagyan ng (mga settings|site)/i, 'Sarado ang lalagyan ng site', 'Naubos ang libreng limit ng Vercel, kung saan nakatago ang mga account. Hindi mali ang password mo, at hindi ito sa AI.', ['Hindi muna gumagana ang pag-sign in, Inbox, 24/7 at auto-post.', 'Gumagana pa rin ang AI chat, Editor, Live editor at Nodes. Ilagay lang ang password ng editor.'], { key: true }],
  [/isang minuto|limit ng (libreng AI|Groq|AI)\b.*(minuto|Itutuloy)/i, 'Sandali lang, nagpapahinga ang AI', 'May limit ang libreng AI sa bawat minuto. Hindi ito sira.', ['Hintayin ang bilang sa ibaba.', 'Subukan ulit. Hindi nawala ang nagawa mo.'], { wait: 60 }],
  [/Ubos na ang libreng AI|Ubos na ang tanong/i, 'Ubos na ang libreng AI ngayon', 'May bilang ang libreng tanong sa bawat 24 na oras, at nagamit na lahat.', ['Tingnan sa AI meter kung kailan babalik.', 'Habang wala pa: mag-edit nang mano-mano, o ikaw ang magsulat ng script.'], { meter: true, name: 'Buksan ang AI meter' }],
  [/card sa AI Gateway|credit sa AI Gateway/i, 'Walang credit ang bayad na AI', 'Kailangan ng card o credit ang serbisyong ito sa Vercel.', ['Puwedeng huwag munang gamitin. May libreng AI para sa script at edit.'], null],
  [/Hindi maabot|Failed to fetch|NetworkError|Load failed|check ang internet/i, 'Hindi makakonekta', 'Putol o mahina ang internet, o abala ang kabila.', ['Tingnan kung may signal o Wi-Fi.', 'Subukan ulit pagkalipas ng ilang segundo.'], null],
  [/Google key/i, 'Kulang ang Google key', 'Kailangan ito ng boses na Tagalog. Libre ito.', ['Buksan ang Settings, AI key at gastos.', 'Kopyahin doon ang libreng key mula sa Google AI Studio.'], go('Buksan ang Settings', 'settings.html')],
  [/(Pexels|Cloudflare|fal\.ai) key|kailangan ng fal\.ai/i, 'May kulang na key', 'Ang uri ng larawan o video na pinili mo ay galing sa ibang serbisyo, at kailangan nito ng key.', ['Ilagay ang key sa Settings.', 'O piliin ang Iginuhit o 3D sa node na Animation. Walang key iyon.'], go('Buksan ang Settings', 'settings.html')],
  [/limit mo ngayong araw/i, 'Naabot ang limit ng gastos mo', 'Ikaw ang naglagay ng limit para hindi lumampas ang bayad.', ['Itaas ang limit sa Settings, o piliin ang libre.'], go('Buksan ang Settings', 'settings.html')],
  [/password|Mag-sign in|Kailangang mag-sign|Hindi ka naka-sign/i, 'Kailangan mong mag-sign in ulit', 'Tapos na ang oras ng pag-sign in mo, o mali ang password.', ['Mag-sign in bilang may-ari.', 'Bumalik dito. Naka-save ang gawa mo.'], go('Mag-sign in', 'profile.html')],
  [/Hindi ma-save|QuotaExceeded|quota.*exceeded|puno.*(storage|browser)/i, 'Puno ang storage ng browser', 'Wala nang lugar sa device para sa mga video at resulta.', ['Buksan ang Mga project at burahin ang hindi na kailangan.', 'I-download muna ang mahalaga.'], go('Buksan ang Mga project', 'projects.html')],
  [/Hindi kaya ng (browser|device)|WebGL|VideoEncoder/i, 'Hindi kaya ng device na ito', 'Kulang ang browser o ang lakas ng device para sa hakbang na ito.', ['I-update ang Brave o Chrome.', 'Isara ang ibang tab, o ipadala sa 24/7 para ang cloud ang gumawa.'], null],
  [/Matagal sumagot|timed? ?out/i, 'Masyadong matagal sumagot', 'Abala ang kabila, kaya itinigil ang paghihintay.', ['Subukan ulit. Karaniwang gumagana sa ikalawa.'], null],
  [/Ayaw.*YouTube|I-connect.*YouTube|YouTube.*(connect|konekta)/i, 'Naputol ang koneksiyon sa YouTube', 'Binawi o nag-expire ang pahintulot ng channel.', ['I-connect ulit ang channel sa Settings.'], go('Buksan ang Settings', 'settings.html')],
  [/(Facebook|Meta|Page).*(connect|konekta|token|pahintulot)/i, 'Naputol ang koneksiyon sa Facebook', 'Binawi o nag-expire ang pahintulot ng Page.', ['I-connect ulit ang Page sa Settings.'], go('Buksan ang Settings', 'settings.html')],
  [/hindi natuloy ang /i, 'May node na hindi natuloy', 'Tapos ang video, pero may bahaging hindi nagawa.', ['Hanapin ang node na may pulang gilid. Nakasulat doon ang dahilan.', 'Pindutin ulit ang Simulan. Hindi na uulitin ang mga tapos na.'], null],
  [/hindi muna ipinost/i, 'Pinigil muna ang pag-post', 'May nakita ang Manager check na dapat mong tingnan.', ['Basahin ang dahilan sa node na Manager check.', 'Ayusin, tapos patakbuhin ulit.'], null],
  [/Nagka-error ang|May problema sa|Walang naisagot/i, 'Nagkaproblema ang server', 'Hindi ito galing sa ginawa mo.', ['Subukan ulit pagkalipas ng isang minuto.', 'Kung paulit-ulit, kopyahin ang detalye at ipadala kay Claude.'], null],
  [/is not a function|Cannot read|undefined|is not defined|Unexpected token|null \(/i, 'May mali sa program', 'Isang bahagi ng site ang nagkamali. Hindi mo ito kasalanan.', ['I-refresh ang page at subukan ulit.', 'Kung bumalik, kopyahin ang detalye at ipadala kay Claude.'], { reload: true, name: 'I-refresh ang page' }],
];
// { title, why, steps, act } or null when the message says enough by itself.
export function explain(message) { const hit = KINDS.find(([re]) => re.test(String(message))); return hit && hit[1] ? { title: hit[1], why: hit[2], steps: hit[3], act: hit[4] } : null; }

// While the accounts cannot be read, the password of the editor alone still opens what touches no account. The server looks at it; an empty question to it costs nothing.
const PASSWORD = 'editor-password';
function byPassword(again) {
  const typed = sessionStorage.getItem(PASSWORD); const form = make('form', '', 'oops-key'); const say = make('p'); say.setAttribute('role', 'alert'); const home = () => { const row = make('div', '', 'oops-go'); row.append(Object.assign(make('a', 'AI chat', 'button primary'), { href: 'chat.html' }), Object.assign(make('a', 'Editor', 'button'), { href: './#editor' }), Object.assign(make('a', 'Nodes', 'button'), { href: 'nodes.html' })); return row; };
  if (typed && typed !== '@owner') { form.append(home()); return form; }
  const field = Object.assign(make('input'), { type: 'password', required: true, autocomplete: 'current-password', autocapitalize: 'none', spellcheck: false }); const label = make('label', 'Password ng editor'); label.append(field); const go = Object.assign(make('button', 'Pumasok', 'primary'), { type: 'submit' }); form.append(label, go, say);
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); go.disabled = true; say.textContent = 'Tinitingnan…';
    try {
      const { status } = await fetch('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(field.value) }, body: '{}' });
      if (status === 400) { sessionStorage.setItem(PASSWORD, field.value); form.replaceChildren(make('p', 'Pasok ka na. Hanggang isara mo ang tab na ito.'), home()); if (again && !location.pathname.endsWith('/profile.html')) { closeOops(); again(); } return; }
      say.textContent = status === 401 ? 'Mali ang password.' : status === 429 ? 'Maraming maling subok. Maghintay ng 10 minuto.' : 'Hindi makapasok ngayon. Subukan ulit mamaya.';
    } catch { say.textContent = 'Hindi maabot ang server. I-check ang internet.'; }
    go.disabled = false;
  });
  return form;
}
// The page of the nodes knows which of them failed and why, and can do only those again: { list(): [[name, reason]], run() }.
let repair = null; export const setRepair = (it) => { repair = it; };
let card = null; let timer = 0; let last = ['', 0];
export function closeOops() { clearInterval(timer); card?.remove(); card = null; }
export function oops(message, again = null) {
  const e = explain(message); if (!e) return false; if (last[0] === message && Date.now() - last[1] < 8000 && card) return true; last = [message, Date.now()]; closeOops();
  card = make('section', '', 'oops'); card.setAttribute('role', 'alert'); const top = make('div', '', 'oops-top'); const words = make('div'); words.append(make('strong', e.title), make('p', e.why)); const shut = key('×', closeOops, 'oops-shut'); shut.setAttribute('aria-label', 'Isara'); top.append(make('i', '!'), words, shut);
  const mend = repair && /hindi natuloy ang |hindi muna ipinost/i.test(message) ? repair.list() : []; const steps = make('ol'); steps.append(...(mend.length ? mend.map(([name, say]) => `${name}: ${say}`) : e.steps).map((t) => make('li', t))); if (mend.length) again = repair.run; const row = make('div', '', 'actions'); const { act } = e; const ask = act?.key ? byPassword(again) : null;
  if (act?.href) row.append(Object.assign(make('a', act.name, 'button primary'), { href: act.href })); if (act?.meter) row.append(key(act.name, () => import('./ai-meter.js').then((m) => m.openMeter()), 'primary')); if (act?.reload) row.append(key(act.name, () => location.reload(), 'primary'));
  if (again && !ask) {
    const b = key(mend.length ? 'Ayusin ito ngayon' : 'Subukan ulit', () => { closeOops(); again(); }, act && !act.wait ? '' : 'primary'); row.append(b);
    if (act?.wait) { const end = Date.now() + act.wait * 1000; const tick = () => { const s = Math.ceil((end - Date.now()) / 1000); b.disabled = s > 0; b.textContent = s > 0 ? `Subukan ulit sa ${s} segundo` : 'Subukan ulit'; if (s <= 0) clearInterval(timer); }; timer = setInterval(tick, 500); tick(); }
  }
  row.append(key('Kopyahin ang detalye', (b) => navigator.clipboard.writeText(`${[message, ...mend.map((m) => m.join(': '))].join('\n')}\n${location.pathname}\n${new Date().toISOString()}`).then(() => { b.textContent = 'Nakopya na'; }, () => { b.textContent = 'Hindi makopya'; })));
  const more = make('details'); more.append(make('summary', 'Eksaktong mensahe'), make('p', message)); card.append(top, steps, ...(ask ? [ask] : []), row, more); (document.querySelector('dialog[open]') || document.body).append(card); return true;
}

// The status lines: a message in red that is known here becomes a card. The line itself stays for who reads it there.
const RETRY = { nodes: '#run' };
export function watch() {
  const page = location.pathname.split('/').at(-1).replace('.html', '');
  const look = (el) => { if (el.classList.contains('bad') && !el.hidden) { const text = (window.asWritten ? window.asWritten(el) : el.textContent).trim(); const run = document.querySelector(RETRY[page] || '#none'); if (text && oops(text, run ? () => run.click() : null) && el.closest('dialog') === null && page === 'nodes') el.hidden = true; } };
  const eye = new MutationObserver((list) => { for (const el of new Set(list.map((m) => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[role=status]')).filter(Boolean))) look(el); });
  for (const el of document.querySelectorAll('[role=status]')) eye.observe(el, { childList: true, attributes: true, attributeFilter: ['class'] });
}
if (window.top === window && !sessionStorage.getItem('editor-cloud')) watch();
