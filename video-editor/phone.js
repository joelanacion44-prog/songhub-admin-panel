// Shows a video in a phone, the way it looks inside the apps: what the buttons and the words of the app cover, and how small the text becomes. Only a picture of it; nothing is posted.
import { readMine } from './mine.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ICONS = {
  like: 'M12 20.500 4.200 12.700a5 5 0 0 1 7.100-7.100l.7.700.7-.7a5 5 0 0 1 7.100 7.100z',
  dislike: 'M7 14V4h10l3 8v3h-6l1 5-2 1-4-7z',
  comment: 'M4 5h16v11h-8l-5 4v-4H4z',
  share: 'M13 5l8 7-8 7v-4c-5 0-8 1-10 4 0-6 4-10 10-10z',
  save: 'M6 4h12v17l-6-5-6 5z',
  more: 'M5 10.500h3v3H5zM10.500 10.500h3v3h-3zM16 10.500h3v3h-3z',
  sound: 'M9 18a2.500 2.500 0 1 1-1.500-2.300V5l11-2v12.500A2.500 2.500 0 1 1 17 13.200V7L9 8.500z',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

// kind: full = the video fills the screen; card = a post between others; watch = above, with the rest of the page under it.
const PLACES = {
  tiktok: { name: 'TikTok', kind: 'full', side: ['like', 'comment', 'save', 'share', 'sound'], top: 'Para sa iyo', say: 'Sa TikTok, natatakpan ang kanan at ibaba ng video.' },
  reels: { name: 'Reels', kind: 'full', side: ['like', 'comment', 'share', 'more', 'sound'], top: 'Reels', say: 'Ganito sa Facebook at Instagram Reels. Mas mataas ang natatakpan sa ibaba.' },
  shorts: { name: 'Shorts', kind: 'full', side: ['like', 'dislike', 'comment', 'share', 'sound'], top: 'Shorts', say: 'Sa YouTube Shorts, nasa kanan ang mga button at nasa ibaba ang title.' },
  feed: { name: 'Facebook feed', kind: 'card', side: ['like', 'comment', 'share'], say: 'Sa Facebook feed, puwedeng maputol ang itaas at ibaba ng patayong video.' },
  watch: { name: 'YouTube', kind: 'watch', side: ['like', 'dislike', 'share', 'save'], say: 'Sa YouTube app, maliit ang video kapag patayo ang hawak sa phone. Tingnan kung nababasa pa ang text.' },
};

function drawApp(ui, place, { title, text, name, logo }) {
  const face = make('span', 'phone-face', logo ? '' : name.replace(/^@/, '').slice(0, 1).toUpperCase());
  if (logo) face.append(Object.assign(make('img'), { src: logo, alt: '' }));
  const words = make('p', 'phone-words', [title, text].filter(Boolean).join(' ') || 'Dito lalabas ang title at hashtags mo');
  const who = make('p', 'phone-who');
  const row = make('div', 'phone-row');
  const buttons = make('div', 'phone-side');
  buttons.append(...place.side.map(icon));
  who.append(make('b', '', name));
  if (place.kind === 'full') {
    const low = make('div', 'phone-low');
    if (place.name === 'TikTok') buttons.prepend(face); else who.prepend(face);
    low.append(who, words);
    ui.replaceChildren(make('p', 'phone-top', place.top), buttons, low);
    return;
  }
  row.append(face, who);
  const rest = make('div', 'phone-rest');
  rest.append(...Array.from({ length: 6 }, () => make('i')));
  if (place.kind === 'card') ui.replaceChildren(row, words, buttons, rest);
  else ui.replaceChildren(words, row, buttons, rest);
}

let made = null;
function build() {
  const box = Object.assign(make('dialog'), { id: 'phoneDialog' });
  box.setAttribute('aria-labelledby', 'phoneTitle');
  const head = make('div', 'phone-head');
  const end = Object.assign(make('button', '', 'Isara'), { type: 'button' });
  end.addEventListener('click', () => box.close());
  head.append(Object.assign(make('h2', '', 'Phone preview'), { id: 'phoneTitle' }), end);
  const tabs = make('div', 'phone-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'App');
  const phone = make('div', 'phone');
  const screen = make('div', 'phone-screen');
  const view = make('div', 'phone-view');
  const ui = make('div', 'phone-ui');
  ui.setAttribute('aria-hidden', 'true');
  const bar = make('div', 'phone-nav');
  bar.setAttribute('aria-hidden', 'true');
  bar.append(...Array.from({ length: 5 }, () => make('i')));
  const time = make('p', 'phone-clock', '9:41');
  time.setAttribute('aria-hidden', 'true');
  screen.append(view, ui, time, bar);
  phone.append(screen);
  const run = make('div', 'phone-run');
  const play = Object.assign(make('button', 'icon'), { type: 'button' });
  const seek = Object.assign(make('input'), { type: 'range', min: 0, step: 0.01 });
  seek.setAttribute('aria-label', 'Posisyon sa video');
  const at = make('output');
  run.append(play, seek, at);
  const plain = Object.assign(make('input'), { type: 'checkbox', checked: true });
  const keep = make('label', 'check');
  keep.append(plain, ' Ipakita ang mga button ng app');
  plain.addEventListener('change', () => { screen.classList.toggle('bare', !plain.checked); });
  const note = make('p', 'phone-note');
  note.setAttribute('role', 'status');
  const side = make('div', 'phone-ways');
  side.append(tabs, note, run, keep, make('p', 'hint', 'Halimbawa lang ito. Puwedeng bahagyang iba ang ayos sa phone at app ng manonood.'));
  box.append(head, phone, side);
  document.body.append(box);
  return { box, tabs, screen, view, ui, play, seek, at, note };
}

// film: { video: Blob } for a finished video, or { canvas, player, start } for one that is being edited. start() begins to play it with sound.
// words: { title, text } as they will be posted.
export function openPhone(film, words = {}) {
  made ??= build();
  const { box, tabs, screen, view, ui, play, seek, at, note } = made;
  if (box.open) return;
  const mine = readMine();
  const shown = { ...words, name: mine.name || 'Pangalan mo', logo: mine.logo || '' };
  let link = '';
  let source;
  let toggle;
  if (film.video) {
    link = URL.createObjectURL(film.video);
    const el = Object.assign(make('video'), { src: link, playsInline: true, loop: true, preload: 'auto' });
    el.addEventListener('error', () => { if (el.hasAttribute('src')) note.textContent = 'Hindi mabuksan ang video na ito sa browser.'; });
    source = { el, get time() { return el.currentTime; }, get total() { return el.duration || 0; }, get playing() { return !el.paused; }, size: () => [el.videoWidth, el.videoHeight], seek: (t) => { el.currentTime = t; }, stop: () => { el.pause(); el.removeAttribute('src'); el.load(); } };
    toggle = () => (el.paused ? el.play() : el.pause());
  } else {
    const { canvas, player } = film;
    const el = make('canvas');
    source = { el, get time() { return player.time; }, get total() { return player.duration; }, get playing() { return player.playing; }, size: () => [canvas.width, canvas.height], seek: (t) => player.seek(t), stop: () => player.pause() };
    toggle = () => (player.playing ? player.pause() : film.start());
  }
  const press = () => Promise.resolve(toggle()).catch((error) => { console.warn(error); note.textContent = 'Hindi ma-play ang video. Subukan ulit.'; });
  view.replaceChildren(source.el);
  view.onclick = press;
  play.onclick = press;
  seek.oninput = () => source.seek(Number(seek.value));

  const choose = (id) => {
    const place = PLACES[id];
    screen.dataset.kind = place.kind;
    screen.dataset.app = id;
    drawApp(ui, place, shown);
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.app === id);
    note.textContent = place.say;
  };
  tabs.replaceChildren(...Object.entries(PLACES).map(([id, { name }]) => {
    const b = Object.assign(make('button', '', name), { type: 'button' });
    b.dataset.app = id;
    b.addEventListener('click', () => { chosen = true; choose(id); });
    return b;
  }));
  let chosen = false; // by a person; otherwise by the shape of the video
  let shape = '';
  let painted = 0;
  const follow = (now) => {
    if (!box.open) return;
    requestAnimationFrame(follow);
    if (now - painted < 28) return; // 30 pictures a second
    painted = now;
    const [w, h] = source.size();
    if (w && `${w}x${h}` !== shape) {
      shape = `${w}x${h}`;
      screen.style.setProperty('--ratio', w / h);
      if (!film.video) Object.assign(source.el, { width: Math.min(w, Math.round((720 * w) / Math.min(w, h))), height: Math.min(h, Math.round((720 * h) / Math.min(w, h))) });
      if (!chosen) choose(w > h ? 'watch' : 'tiktok');
    }
    if (!film.video && w) source.el.getContext('2d').drawImage(film.canvas, 0, 0, source.el.width, source.el.height);
    if (Number(seek.max) !== source.total) seek.max = source.total;
    seek.value = source.time;
    at.textContent = `${clock(source.time)} / ${clock(source.total)}`;
    const sign = source.playing ? '❚❚' : '▶';
    if (play.textContent !== sign) { play.textContent = sign; play.setAttribute('aria-label', source.playing ? 'I-pause' : 'I-play'); }
  };
  choose('tiktok');
  box.addEventListener('close', () => { source.stop(); view.replaceChildren(); if (link) URL.revokeObjectURL(link); }, { once: true });
  box.showModal();
  requestAnimationFrame(follow);
  if (film.video) source.el.play().catch(() => {}); // some browsers wait for a tap
}

// A button for a finished video. video: the file, or a function that gets it.
export function phoneButton(video, words = () => ({})) {
  const b = Object.assign(make('button', '', 'Phone preview'), { type: 'button' });
  b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      const file = typeof video === 'function' ? await video() : video;
      if (file) openPhone({ video: file }, await words());
    } finally { b.disabled = false; }
  });
  return b;
}
