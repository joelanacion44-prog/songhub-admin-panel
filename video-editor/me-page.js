// The profile of somebody with an account: the words about oneself, the ways in, and what was finished.
import { googleButton } from './google-in.js';
import { showCard } from './avatar.js';
import { showTop, tellTop as tell } from './profile-top.js';
import { askBox } from './publish.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const long = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'larawan');
const LINKS = [['./', 'Editor', 'Ikaw ang mag-e-edit', 'editor'], ['live.html', 'Live editor', 'Mga bot ang mag-e-edit', 'edit'], ['chat.html', 'AI chat', 'Ideya, script at title', 'research'], ['photo.html', 'Photo editor', 'Larawan at thumbnail', 'gen']];
let changed = () => {};
export function onMe(work) { changed = work; }
const busy = async (b, work) => { b.disabled = true; tell('Sandali…'); try { changed((await work()).me); tell('Na-save.'); } catch (error) { tell(error.message, true); } b.disabled = false; };
export function showCardOf(me) {
  showCard({ who: 'person', name: me.name, photo: me.photo });
  showTop({ name: me.name, about: me.about, photo: me.photo, cover: me.cover, chip: 'User', links: LINKS,
    facts: [['User ID', me.id, true], ['Email', me.email || 'Wala pa', Boolean(me.email)], ['Kasapi mula', new Date(me.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })], ['Natapos na edit', me.total]],
    tabs: [['ako', 'Ako'], ['gawa', 'Mga gawa'], ['ligtas', 'Pag-sign in'], ['privacy', 'Privacy']],
    steps: [{ name: 'Sariling password', done: !me.nopass, why: 'Para may daan ka kung hindi gumana ang Google', go: 'ligtas' }, { name: 'Google', done: Boolean(me.email), why: 'Mas mabilis pumasok, walang password na tatandaan', go: 'ligtas' }, { name: 'Mukha o fingerprint', done: me.keys.length > 0, why: 'Device mo lang ang makakabukas', go: 'ligtas' }],
  }, async (what) => changed((await askBox({ action: 'personSave', ...what })).me));
  if (document.activeElement !== $('cardNameIn')) $('cardNameIn').value = me.name; if (document.activeElement !== $('cardAboutIn')) $('cardAboutIn').value = me.about;
  const row = $('cardGoogle'); const words = make('span'); words.append(make('strong', '', 'Google'), make('small', '', me.email ? `Nakakabit: ${me.email}` : 'Mas mabilis pumasok, walang password na tatandaan'));
  if (me.email) { const off = Object.assign(make('button', '', 'Alisin'), { type: 'button' }); off.setAttribute('aria-label', 'Alisin ang Google'); off.addEventListener('click', () => { if (confirm('Alisin ang Google sa account mo? User ID at password na lang ang gagamitin mo.')) busy(off, () => askBox({ action: 'personGoogleDrop' })); }); row.replaceChildren(words, off); } else row.replaceChildren(words, googleButton('Ikabit ang Google', tell, { link: true }));
  $('passTitle').textContent = me.nopass ? 'Gumawa ng password' : 'Palitan ang password'; $('passOld').closest('label').hidden = me.nopass; $('passOld').required = !me.nopass;
  $('workCount').textContent = me.total ? `${me.total} ang natapos mo. Nasa device mo ang mismong video.` : 'Lalabas dito ang bawat video at larawang matatapos mo.';
  $('workList').replaceChildren(...me.edits.map((e) => { const li = make('li'); li.append(e.picture ? Object.assign(make('img'), { src: e.picture, alt: '', loading: 'lazy' }) : make('span', 'no-picture', 'Walang larawan'), make('strong', '', e.name), make('small', '', `${e.where}, ${long(e.seconds)}`)); return li; }));
}
$('cardForm').addEventListener('submit', (e) => { e.preventDefault(); busy(e.submitter, () => askBox({ action: 'personSave', name: $('cardNameIn').value, about: $('cardAboutIn').value })); });
