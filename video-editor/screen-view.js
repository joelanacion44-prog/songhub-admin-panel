// The owner looks at a screen that somebody shows: ask, wait for the yes, and see a picture every few seconds. Nothing is saved.
import { askBox } from './publish.js';
import { make } from './pins.js';

const SAID = { no: 'Tumanggi ang user na ipakita ang screen.', cannot: 'Hindi kaya ng device o browser ng user ang magpakita ng screen. Sa computer lang ito gumagana, hindi sa phone.', stop: 'Itinigil ng user ang pagpapakita ng screen.' };
export async function watchScreen(id, name) {
  await askBox({ action: 'screenAsk', id });
  const box = make('dialog', '', 'screen-box'); const title = make('h2', `Screen ni ${name}`); title.id = 'screenTitle'; box.setAttribute('aria-labelledby', title.id);
  const say = make('p', `Hinihintay ang pagpayag ni ${name}. Makikita niya ang tanong sa loob ng kalahating minuto.`); say.setAttribute('role', 'status'); const picture = Object.assign(make('img'), { alt: `Screen ni ${name}`, hidden: true });
  const full = Object.assign(make('button', 'Buong screen'), { type: 'button', hidden: true }); full.addEventListener('click', () => picture.requestFullscreen?.()); const shut = Object.assign(make('button', 'Itigil at isara', 'primary'), { type: 'button' }); shut.addEventListener('click', () => box.close());
  const acts = make('div', '', 'actions'); acts.append(full, shut); const send = (todo) => askBox({ action: 'screenDo', id, todo }).catch((error) => { say.textContent = error.message; });
  // Only when the person has also said yes to this: press, scroll and write on the page that is shown.
  const hands = make('form', '', 'screen-hands'); hands.hidden = true; const words = Object.assign(make('input'), { type: 'text', maxLength: 300, placeholder: 'Isulat sa napiling kahon', autocomplete: 'off' }); words.setAttribute('aria-label', 'Isulat sa page ng user'); const small = (text, todo) => { const b = Object.assign(make('button', text), { type: 'button' }); b.addEventListener('click', () => send(todo)); return b; };
  hands.append(words, Object.assign(make('button', 'Isulat', 'primary'), { type: 'submit' }), small('Enter', { kind: 'key', text: 'Enter' }), small('Burahin ang isa', { kind: 'key', text: 'Backspace' }), small('Pataas', { kind: 'scroll', x: 0.5, y: 0.5, dy: -0.6 }), small('Pababa', { kind: 'scroll', x: 0.5, y: 0.5, dy: 0.6 }));
  hands.addEventListener('submit', (e) => { e.preventDefault(); if (!words.value) return; send({ kind: 'type', text: words.value }); words.value = ''; });
  picture.addEventListener('click', (e) => { if (hands.hidden) return; const r = picture.getBoundingClientRect(); const k = Math.min(r.width / picture.naturalWidth, r.height / picture.naturalHeight); const [w, h] = [picture.naturalWidth * k, picture.naturalHeight * k]; const x = (e.clientX - r.left - (r.width - w) / 2) / w; const y = (e.clientY - r.top - (r.height - h) / 2) / h; if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { send({ kind: 'tap', x, y }); say.textContent = 'Pinindot. Makikita ang resulta sa susunod na larawan.'; } });
  box.append(title, say, picture, hands, acts); document.body.append(box); box.showModal();
  let open = true; let seen = false; const began = Date.now(); box.addEventListener('close', () => { open = false; box.remove(); askBox({ action: 'screenStop', id }).catch(() => {}); });
  while (open) {
    await new Promise((done) => { setTimeout(done, !hands.hidden ? 1300 : seen ? 2500 : 3000); }); if (!open) break;
    let now; try { now = await askBox({ action: 'screenSee', id }); } catch (error) { say.textContent = error.message; continue; }
    if (now.frame) { seen = true; picture.hidden = full.hidden = false; picture.src = now.frame; hands.hidden = !now.hold; picture.classList.toggle('can', Boolean(now.hold)); say.textContent = `${now.hold ? 'Puwede mong pindutin ang larawan. ' : ''}Live, ${new Date(now.at).toLocaleTimeString('fil-PH')}. Alam ni ${name} na nakikita mo ito.`; } else if (now.said) { say.textContent = SAID[now.said] || SAID.no; picture.hidden = full.hidden = true; break; } else if (now.show) say.textContent = 'Pumayag na. Hinihintay ang unang larawan…'; else if (!now.ask && (seen || Date.now() - began > 20e3)) { say.textContent = seen ? SAID.stop : 'Walang sumagot. Baka hindi nakatingin ang user. Subukan ulit.'; picture.hidden = full.hidden = true; break; }
  }
}
