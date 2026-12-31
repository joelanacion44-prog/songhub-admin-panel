// The 24/7 page: how long ago, whether the cloud computer is awake, the keys that sift the list. Without the network, so it can be tested on its own.
const HOUR = 3600e3; const MIN = 60e3;
export function ago(at, now = Date.now()) {
  const m = Math.max(0, Math.round((now - at) / MIN)); if (m < 1) return 'ngayon lang'; if (m < 60) return `${m} minuto ang nakalipas`;
  const h = Math.round(m / 60); return h < 24 ? `${h} oras ang nakalipas` : `${Math.round(h / 24)} araw ang nakalipas`;
}
export const clockOf = (at) => new Date(at).toLocaleTimeString('fil-PH', { hour: 'numeric', minute: '2-digit' });
// line: { jobs, woke, autos }. woke: when the cloud computer asked for work the last time; it comes once an hour. A long edit keeps it away for almost another hour.
export function stateOf({ jobs = [], woke = 0, autos = [] }, now) {
  const doing = jobs.filter((j) => j.status === 'working').length; const waiting = jobs.filter((j) => j.status === 'waiting').length; const auto = autos.filter((a) => a.on && a.next).sort((a, b) => a.next - b.next)[0];
  const more = auto ? ` Susunod na automation: ${auto.name}, ${new Date(auto.next).toLocaleString('fil-PH', { weekday: 'short', hour: 'numeric' })}.` : '';
  if (!woke) return { state: doing ? 'work' : 'new', title: doing ? 'Nag-e-edit ngayon' : 'Nag-e-edit kahit tulog ka', text: `Hinihintay ang unang gising ng 24/7. Bawat oras itong kumukuha ng ie-edit.${more}` };
  if (now - woke > 3 * HOUR) return { state: 'late', title: 'Hindi nagigising ang 24/7', text: `Huling gising: ${ago(woke, now)}. Dapat ay bawat oras. Tingnan kung naka-on pa ang “24/7 Auto Edit” sa mga scheduled task ni Claude.${waiting ? ` May ${waiting} video na naghihintay.` : ''}` };
  let next = woke + HOUR; while (next < now) next += HOUR;
  if (doing) return { state: 'work', title: doing > 1 ? `${doing} video ang ine-edit ngayon` : 'Nag-e-edit ngayon', text: `Huling gising: ${ago(woke, now)}.${waiting ? ` ${waiting} pa ang nasa pila.` : ''}${more}` };
  return { state: 'ready', title: waiting ? `${waiting} video sa pila` : 'Gising ang 24/7', text: `Huling gising: ${ago(woke, now)}. Susunod: mga ${clockOf(next)}.${more}` };
}
export function siftKeys(home, list, now, choose) {
  home.replaceChildren(...list.filter(([id, , many]) => many || !id).map(([id, text, many]) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.append(Object.assign(document.createElement('span'), { textContent: text }), Object.assign(document.createElement('b'), { textContent: many })); b.setAttribute('aria-pressed', String(id === now)); b.addEventListener('click', () => choose(id)); return b; }));
}
// words(): what is copied, asked for when the key is pressed.
export function copyKey(text, words, say) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
  b.addEventListener('click', async () => { try { const got = await words(); if (!got) throw new Error('empty'); await navigator.clipboard.writeText(got); say('Nakopya na ang title at hashtags.'); } catch { say('Hindi makopya. Subukan ulit.', true); } }); return b;
}
