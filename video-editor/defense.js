// The defence as the owner sees it: three switches, and every internet address that is blocked. On the Control page, and for the block buttons on the map of the Security page.
import { askBox } from './publish.js';
import { cityOf, key, make, when } from './pins.js';

// As the server does it: one household has one IPv4 address, but a whole range of IPv6 ones.
export function netOf(ip) {
  const text = String(ip || '').trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, ''); if (!text.includes(':')) return text;
  const [head, tail] = text.split('::'); const a = head ? head.split(':') : []; const b = tail ? tail.split(':') : []; const all = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return `${all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
export const isClaude = (ip) => { const [a, b, c] = String(ip || '').split('.').map(Number); return (a === 160 && b === 79 && c >= 104 && c <= 111) || (a === 153 && b === 61 && c >= 208 && c <= 223); };
export const defense = { state: null, blocked: (ip) => Boolean(ip && defense.state?.blocks.some((b) => b.net === netOf(ip))), mine: (ip) => Boolean(ip) && defense.state?.here === netOf(ip) };
export async function showDefense(changed = () => {}) { defense.state = await askBox({ action: 'defense' }); changed(); return defense.state; }

// A button that blocks or lets in again. e: { ip, city, country, who }; null for the internet of the owner.
export function blockButton(e, { done, tell }) {
  if (defense.mine(e.ip)) return null;
  const on = defense.blocked(e.ip);
  return key(on ? 'I-unblock' : 'I-block', async (b) => {
    if (!on && !confirm(isClaude(e.ip) ? 'Si Claude ito, ang gumagawa ng 24/7 na video mo. Kapag bi-nlock, titigil ang 24/7 at ang connector. I-block pa rin?' : `I-block ang ${e.who || 'device'} sa ${cityOf(e)}? Buong internet na iyon ang hindi makakapasok. Kung mobile data iyon, puwedeng may ibang taong madamay.`)) return;
    b.disabled = true;
    try { defense.state = await askBox(on ? { action: 'blockDrop', net: netOf(e.ip) } : { action: 'blockAdd', ip: e.ip, city: e.city, country: e.country, who: e.who }); tell(on ? 'Na-unblock na.' : 'Naka-block na. Tatalab sa loob ng kalahating minuto.'); done(); } catch (error) { tell(error.message, true); b.disabled = false; }
  }, on ? 'primary' : 'danger');
}

const SWITCHES = [
  ['approve', 'Hintayin ang OK ko sa bawat bagong device', 'Kahit tama ang password, hindi makakapasok ang bagong device ng user hangga\'t hindi mo pinapayagan.'],
  ['auto', 'Kusang i-block ang nanghuhula ng password', 'Sampung mali: block ang internet na iyon nang 24 oras, at tutunog ang alarma.'],
  ['closed', 'Isara muna ang site', 'Ikaw lang ang makakapasok. Tuloy ang 24/7 na video.'],
];
const KIND = { open: 'Bumisita', wrong: 'Maling password', in: 'Nakapasok, bagong device' };
// home: where it goes; seen(): the visits; drawn(): something changed.
export function createDefense(home, { seen, drawn }) {
  const note = make('p', '', 'defense-note'); note.setAttribute('role', 'status'); const tell = (text = '', bad = false) => { note.textContent = text; note.classList.toggle('bad', bad); };
  const boxes = make('div', '', 'switches'); const visits = make('ul', '', 'visits'); const blocks = make('ul', '', 'visits'); const more = key('Ipakita lahat', () => { all = !all; draw(); }); let all = false; let drawnAs = '';
  const inputs = SWITCHES.map(([id, name, about]) => {
    const l = make('label', '', 'switch'); const input = Object.assign(make('input'), { type: 'checkbox', disabled: true }); const words = make('span'); words.append(make('b', name), make('small', about)); l.append(input, words); boxes.append(l);
    input.addEventListener('change', async () => {
      if (id === 'closed' && input.checked && !confirm('Isara ang site? Masasarhan ang lahat ng user hanggang buksan mo ulit.')) { input.checked = false; return; }
      input.disabled = true; try { defense.state = await askBox({ action: 'defenseSet', what: id, on: input.checked }); tell('Na-save.'); } catch (error) { tell(error.message, true); } drawnAs = ''; draw();
    });
    return [id, input];
  });
  const own = Object.assign(make('input'), { type: 'text', placeholder: 'Hal. 203.0.113.7', autocomplete: 'off', spellcheck: false, maxLength: 45 }); own.setAttribute('aria-label', 'IP address'); const form = make('form', '', 'block-own'); form.append(own, Object.assign(make('button', 'I-block ang IP'), { type: 'submit' }));
  form.addEventListener('submit', async (event) => { event.preventDefault(); if (!own.value.trim()) return; if (isClaude(own.value) && !confirm('Kay Claude ang IP na iyan. Titigil ang 24/7. I-block pa rin?')) return; try { defense.state = await askBox({ action: 'blockAdd', ip: own.value.trim() }); own.value = ''; tell('Naka-block na.'); draw(); } catch (error) { tell(error.message, true); } });
  const part = (name, ...inside) => { const s = make('div'); s.append(make('h3', name), ...inside); return s; };
  home.append(boxes, note, part('Sino ang bumisita at nakapasok', visits, more), part('Mga naka-block', blocks, form));
  function draw() {
    const s = defense.state; if (!s) return; const is = JSON.stringify([s, seen(), all]); if (is === drawnAs && !note.classList.contains('bad')) return; drawnAs = is; for (const [id, input] of inputs) { input.checked = s[id]; input.disabled = false; }
    const nets = new Map(); for (const e of [...seen()].sort((a, b) => b.at - a.at)) { const net = netOf(e.ip); if (!net) continue; const one = nets.get(net) || { ...e, kinds: new Map() }; one.kinds.set(e.kind, (one.kinds.get(e.kind) || 0) + e.n); nets.set(net, one); }
    const list = [...nets.values()];
    visits.replaceChildren(...(list.length ? list.slice(0, all ? 80 : 6).map((e) => {
      const li = make('li', '', defense.blocked(e.ip) ? 'blocked' : e.kinds.has('wrong') ? 'wrong' : e.kinds.has('in') ? 'in' : ''); const words = make('div'); words.append(make('strong', isClaude(e.ip) ? 'Claude (24/7 at connector)' : cityOf(e)), make('small', `${[...e.kinds].map(([k, n]) => `${KIND[k] || k}${n > 1 ? ` ${n}x` : ''}`).join(', ')}. ${e.who}`), make('small', `${when(e.at)}. IP ${e.ip}${defense.mine(e.ip) ? ', internet mo ito' : ''}`));
      const b = blockButton(e, { tell, done: () => { draw(); drawn(); } }); li.append(words, ...(b ? [b] : [])); return li;
    }) : [make('li', 'Wala pang naitala.')])); more.hidden = list.length <= 6; more.textContent = all ? 'Paikliin' : `Ipakita lahat (${list.length})`;
    blocks.replaceChildren(...(s.blocks.length ? s.blocks.map((e) => { const li = make('li', '', 'blocked'); const words = make('div'); words.append(make('strong', cityOf(e) === 'Hindi matukoy ang lugar' ? e.net : cityOf(e)), make('small', `${e.why}${e.who ? `. ${e.who}` : ''}`), make('small', `IP ${e.net}. ${e.until ? `Hanggang ${when(e.until)}` : 'Hanggang i-unblock mo'}`)); li.append(words, key('I-unblock', async (b) => { b.disabled = true; try { defense.state = await askBox({ action: 'blockDrop', net: e.net }); tell('Na-unblock na.'); draw(); drawn(); } catch (error) { tell(error.message, true); b.disabled = false; } }, 'primary')); return li; }) : [make('li', 'Walang naka-block.')]));
  }
  return { draw, async load() { await showDefense(); draw(); } };
}
