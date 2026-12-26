// The guard of the numbers in the 3D office: a big board on the wall with the real views, and the words of the bot when something moved.
import { best, clock, newsOf, rising, seenOf } from './channel-facts.js';
import { ROOM } from './hall-plan.js';
import { make } from './pins.js';

const SEEN = 'views-seen'; const n = (x) => Math.round(x || 0).toLocaleString('en-US'); const cut = (t, most) => (t.length > most ? `${t.slice(0, most - 1).trimEnd()}…` : t);
// word: a text in the language of the site; tell(words): the guard says something.
export function createViews({ T, scene, color, word, tell }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 404 }); const c = canvas.getContext('2d'); const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const board = new T.Mesh(new T.PlaneGeometry(5.5, 2.17), new T.MeshBasicMaterial({ map, toneMapped: false })); board.position.set(-7.7, 2.45, ROOM.b - 0.09); board.visible = false; scene.add(board); let channel = null; let why = '';
  function paint() {
    c.fillStyle = '#030a08'; c.fillRect(0, 0, 1024, 404); c.strokeStyle = color; c.lineWidth = 5; c.strokeRect(4, 4, 1016, 396); c.globalAlpha = 0.07; c.fillStyle = color; for (let y = 0; y < 404; y += 6) c.fillRect(0, y, 1024, 2); c.globalAlpha = 1; const mono = (size, weight = 700) => { c.font = `${weight} ${size}px ui-monospace,"Roboto Mono",Consolas,monospace`; }; const say = (t, x, y, tone = '#d9ffe9', most = 999) => { c.fillStyle = tone; c.fillText(t, x, y, most); };
    mono(25); if (!channel) { say('> VIEWS MONITOR', 34, 50, color); mono(27, 500); say(cut(word(why || 'Kinukuha ang numero ng YouTube…'), 52), 34, 116); map.needsUpdate = true; board.visible = true; return; }
    say(`> VIEWS MONITOR  ${clock(channel.read)}`, 34, 50, color); c.beginPath(); c.arc(980, 41, 9, 0, 7); c.fillStyle = channel.up ? '#4cff9f' : '#ffb340'; c.fill(); mono(94, 800); say(n(channel.views), 30, 150, '#ffffff', 440); mono(25, 600); say('VIEWS', 34, 188, color); if (channel.up !== null) say(`${channel.up ? `+${n(channel.up)}` : '+0'} / ${channel.hours}h`, 130, 188, channel.up ? '#4cff9f' : '#ffb340');
    mono(50, 800); say(channel.subs === null ? '–' : n(channel.subs), 30, 262, '#ffffff', 200); say(n(channel.likes), 250, 262, '#ffffff', 190); mono(22, 600); say(`SUBS${channel.subsUp ? ` ${channel.subsUp > 0 ? '+' : ''}${channel.subsUp}` : ''}`, 34, 294, color); say('LIKES', 254, 294, color);
    const top = [...channel.videos].sort((a, b) => (b.up || 0) - (a.up || 0) || b.views - a.views).slice(0, 4); mono(23, 600); top.forEach((v, i) => { const y = 104 + i * 50; say(`${i + 1} ${cut(v.title, 25)}`, 490, y, '#d9ffe9', 340); const t = `${n(v.views)}${v.up ? ` +${n(v.up)}` : ''}`; c.fillStyle = v.up ? '#4cff9f' : '#8fb5a3'; c.textAlign = 'right'; c.fillText(t, 992, y, 190); c.textAlign = 'left'; });
    const r = channel.rows; if (r.length > 1) { const [lo, hi] = [r[0].y, Math.max(r.at(-1).y, r[0].y + 1)]; const t0 = r[0].t; const span = Math.max(1, r.at(-1).t - t0); const at = (p) => [34 + ((p.t - t0) / span) * 956, 384 - ((p.y - lo) / (hi - lo)) * 66]; c.beginPath(); r.forEach((p, i) => (i ? c.lineTo(...at(p)) : c.moveTo(...at(p)))); c.strokeStyle = color; c.lineWidth = 4; c.stroke(); c.lineTo(990, 392); c.lineTo(34, 392); c.globalAlpha = 0.18; c.fillStyle = color; c.fill(); c.globalAlpha = 1; } map.needsUpdate = true; board.visible = true;
  }
  // The same for the panel, to read on a phone.
  function rows() {
    if (!channel) { const li = make('li'); li.append(make('p', why || 'Kinukuha ang numero ng YouTube…'), Object.assign(make('a', 'Buksan ang YouTube page', 'button'), { href: 'youtube.html' })); return [li]; }
    const nums = make('li', '', 'nums'); for (const [value, name, up] of [[n(channel.views), 'views', channel.up], [channel.subs === null ? '–' : n(channel.subs), 'subscribers', channel.subsUp], [n(channel.likes), 'likes', null], [n(channel.comments), 'comments', null]]) { const d = make('div'); d.append(make('b', value), make('span', name)); if (up) d.append(make('em', `${up > 0 ? '+' : ''}${n(up)}`, up > 0 ? 'up' : 'down')); nums.append(d); }
    const out = [make('li', `Binasa ${clock(channel.read)}${channel.up === null ? '' : `, galaw sa huling ${channel.hours} oras`}`, 'when'), nums]; if (channel.up === 0) out.push(make('li', 'Walang gumalaw na views sa panahong iyon.', 'warned')); const list = make('li'); const most = Math.max(1, ...channel.videos.map((v) => v.views)); for (const v of [...channel.videos].sort((a, b) => (b.up || 0) - (a.up || 0) || b.views - a.views).slice(0, 6)) { const d = make('div', '', 'watched'); const name = make('span', v.title); name.translate = false; const bar = make('i'); bar.style.setProperty('--part', `${Math.max(2, Math.round((v.views / most) * 100))}%`); d.append(name, make('b', `${n(v.views)}${v.up ? ` (+${n(v.up)})` : ''}`), bar); list.append(d); } out.push(list); const go = make('li'); go.append(Object.assign(make('a', 'Buong YouTube analytics', 'button primary'), { href: 'youtube.html' })); out.push(go); return out;
  }
  return {
    board, rows, get channel() { return channel; },
    tell(news) {
      if (news.channelWhy) why = news.channelWhy; if (news.channel) { channel = news.channel; why = ''; let seen = null; try { seen = JSON.parse(localStorage.getItem(SEEN)); } catch { /* the first time */ } const said = newsOf(channel, seen); try { localStorage.setItem(SEEN, JSON.stringify(seenOf(channel))); } catch { /* full: it is told again */ } if (said) setTimeout(() => tell(said.text), 2500); else if (!seen) { const top = rising(channel) || best(channel); if (top) setTimeout(() => tell(`Ako ang bantay ng views mo, Boss. ${n(channel.views)} na lahat.`), 2500); } } paint();
    },
  };
}
