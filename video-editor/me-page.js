// The profile of somebody with an account: picture, name, a few words, the ways in, and what was finished.
import { googleButton } from './google-in.js';
import { face, showCard } from './avatar.js';
import { askBox } from './publish.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const tell = (text = '', bad = false) => { $('cardNote').textContent = text; $('cardNote').classList.toggle('bad', bad); };
const long = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'larawan');
// A square from the middle, small enough to keep: about the size of a stamp.
export async function smallPhoto(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('Hindi mabuksan ang larawang iyan. Pumili ng JPG o PNG.'); }); const side = Math.min(picture.width, picture.height);
  for (const [size, quality] of [[256, 0.85], [224, 0.75], [176, 0.7], [128, 0.6]]) {
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }); const c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, size, size);
    const data = canvas.toDataURL('image/jpeg', quality); if (data.length <= 27e3) return data;
  } throw new Error('Masyadong mabigat ang larawan. Pumili ng iba.');
}
let changed = () => {};
export function onMe(work) { changed = work; }
const busy = async (b, work) => { b.disabled = true; tell('Sandali…'); try { changed((await work()).me); tell('Na-save.'); } catch (error) { tell(error.message, true); } b.disabled = false; };
export function showCardOf(me) {
  showCard({ who: 'person', name: me.name, photo: me.photo });
  $('cardFace').replaceChildren(face(me)); $('cardName').textContent = me.name; $('cardAbout').textContent = me.about || 'Wala pang sinasabi tungkol sa sarili.'; $('cardAbout').classList.toggle('empty', !me.about);
  const facts = [['User ID', me.id], ['Email', me.email || 'Wala pa'], ['Kasapi mula', new Date(me.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })], ['Natapos na edit', String(me.total)]];
  $('cardFacts').replaceChildren(...facts.map(([k, v]) => { const d = make('div', k === 'Email' ? 'mail' : ''); const dd = make('dd', '', v); if (k !== 'Kasapi mula') dd.translate = false; d.append(make('dt', '', k), dd); return d; }));
  if (document.activeElement !== $('cardNameIn')) $('cardNameIn').value = me.name; if (document.activeElement !== $('cardAboutIn')) $('cardAboutIn').value = me.about; $('photoOff').hidden = !me.photo;
  const row = $('cardGoogle'); const words = make('span'); words.append(make('strong', '', 'Google'), make('small', '', me.email ? `Nakakabit: ${me.email}` : 'Mas mabilis pumasok, walang password na tatandaan'));
  if (me.email) { const off = Object.assign(make('button', '', 'Alisin'), { type: 'button' }); off.setAttribute('aria-label', 'Alisin ang Google'); off.addEventListener('click', () => { if (confirm('Alisin ang Google sa account mo? User ID at password na lang ang gagamitin mo.')) busy(off, () => askBox({ action: 'personGoogleDrop' })); }); row.replaceChildren(words, off); } else row.replaceChildren(words, googleButton('Ikabit ang Google', tell, { link: true }));
  $('passTitle').textContent = me.nopass ? 'Gumawa ng password' : 'Palitan ang password'; $('passOld').closest('label').hidden = me.nopass; $('passOld').required = !me.nopass;
  $('workCount').textContent = me.total ? `${me.total} ang natapos mo. Nasa device mo ang mismong video.` : 'Lalabas dito ang bawat video at larawang matatapos mo.';
  $('workList').replaceChildren(...me.edits.map((e) => { const li = make('li'); li.append(e.picture ? Object.assign(make('img'), { src: e.picture, alt: '', loading: 'lazy' }) : make('span', 'no-picture', 'Walang larawan'), make('strong', '', e.name), make('small', '', `${e.where}, ${long(e.seconds)}`)); return li; }));
}
$('cardForm').addEventListener('submit', (e) => { e.preventDefault(); busy(e.submitter, () => askBox({ action: 'personSave', name: $('cardNameIn').value, about: $('cardAboutIn').value })); });
$('photoPick').addEventListener('click', () => $('photoFile').click());
$('photoFile').addEventListener('change', () => { const [file] = $('photoFile').files; $('photoFile').value = ''; if (file) busy($('photoPick'), async () => askBox({ action: 'personSave', photo: await smallPhoto(file) })); });
$('photoOff').addEventListener('click', () => busy($('photoOff'), () => askBox({ action: 'personSave', photo: '' })));
