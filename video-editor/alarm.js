// The alarm in an open page: a siren and a red bar, until the owner stops it. A closed site rings through the service worker (sw.js).
let stop = null;

function siren() {
  const context = new AudioContext();
  const tone = context.createOscillator();
  const swing = context.createOscillator();
  const depth = context.createGain();
  const level = context.createGain();
  tone.type = 'square';
  tone.frequency.value = 880;
  swing.frequency.value = 1.6;
  depth.gain.value = 260;
  level.gain.value = 0.22;
  swing.connect(depth).connect(tone.frequency);
  tone.connect(level).connect(context.destination);
  tone.start();
  swing.start();
  context.resume().catch(() => {});
  return () => context.close();
}
export function ring({ title, text, level }) {
  if (stop) stop();
  const bar = document.createElement('div');
  bar.id = 'alarmBar';
  bar.className = level === 'alarm' ? 'loud' : '';
  bar.setAttribute('role', 'alert');
  const words = document.createElement('p');
  words.append(Object.assign(document.createElement('strong'), { textContent: title }), ` ${text}`);
  const link = Object.assign(document.createElement('a'), { href: 'security.html#events', className: 'button', textContent: 'Tingnan' });
  const off = Object.assign(document.createElement('button'), { type: 'button', textContent: level === 'alarm' ? 'Itigil ang alarma' : 'Isara' });
  bar.append(words, link, off);
  (document.querySelector('dialog[open]') || document.body).append(bar); // a window on top would hide it
  const quiet = level === 'alarm' ? siren() : () => {};
  const shake = level === 'alarm' && setInterval(() => navigator.vibrate?.([500, 200, 500]), 1500);
  const limit = setTimeout(() => { quiet(); clearInterval(shake); }, 60000); // the bar stays, the noise does not
  stop = () => { quiet(); clearInterval(shake); clearTimeout(limit); navigator.vibrate?.(0); bar.remove(); stop = null; };
  off.addEventListener('click', stop);
}
navigator.serviceWorker?.addEventListener('message', ({ data }) => { if (data?.alarm) ring(data.alarm); });
