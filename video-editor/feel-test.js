// The three-second test: the video plays as in a feed, stops, and asks what somebody who saw it for the first time would answer. No AI, nothing is sent.
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const ASKS = [['Alam mo na ba kung tungkol saan ito?', 'Palitan ang malaking salita sa simula. Dapat maintindihan ito kahit walang tunog.'], ['May nakita ka bang kakaiba o nakakagulat?', 'Ilagay sa simula ang pinakamatinding eksena: Palakasin ang simula.'], ['Gusto mo bang malaman ang susunod?', 'Magbukas ng tanong: “Hindi siya tao”, “Huwag mong buksan!”']];
// player: play(), pause(), seek(time); picture: the canvas that shows the video; seconds: how long it plays.
export function feelTest({ player, picture, seconds = 3 }) {
  const box = make('dialog', 'feel'); const title = make('h2', '', '3 segundong test'); title.id = 'feelTitle'; box.setAttribute('aria-labelledby', title.id); const screen = Object.assign(make('canvas'), { width: picture.width, height: picture.height }); const c = screen.getContext('2d'); const say = make('p', '', 'Tingnan mo na parang nag-i-scroll ka lang. Mas mabuti kung ibang tao ang titingin.'); say.setAttribute('role', 'status'); const below = make('div', 'feel-ask'); const shut = key('Isara', () => box.close());
  let timer = 0; let open = true; const stop = () => { player.pause(); cancelAnimationFrame(timer); };
  const run = () => {
    below.replaceChildren(); player.pause(); player.seek(0); screen.classList.remove('gone'); let began = 0;
    const frame = (now) => { if (!open) return; c.drawImage(picture, 0, 0, screen.width, screen.height); began ||= now; if (now - began < seconds * 1000) timer = requestAnimationFrame(frame); else { stop(); screen.classList.add('gone'); ask(); } };
    setTimeout(() => { if (!open) return; player.play(); timer = requestAnimationFrame(frame); }, 500);
  };
  function ask() {
    say.textContent = 'Naka-swipe na sila. Sagutin nang totoo:'; const answers = ASKS.map(() => null); const out = make('p', 'feel-out'); out.setAttribute('role', 'status');
    below.replaceChildren(...ASKS.map(([q], i) => { const row = make('div', 'feel-row'); row.append(make('span', '', q), ...['Oo', 'Hindi'].map((t, k) => { const b = key(t, () => { answers[i] = k === 0; for (const o of row.querySelectorAll('button')) o.setAttribute('aria-pressed', o === b); if (answers.includes(null)) return; const no = answers.map((a, n) => (a ? '' : ASKS[n][1])).filter(Boolean); out.textContent = no.length ? `Ayusin muna: ${no.join(' ')}` : 'Malakas ang simula. Puwede nang i-export.'; }); b.setAttribute('aria-pressed', 'false'); return b; })); return row; }), out, key('Ulitin', run));
  }
  box.append(title, say, screen, below, shut); box.addEventListener('close', () => { open = false; stop(); player.seek(0); box.remove(); }); document.body.append(box); box.showModal(); run();
}
