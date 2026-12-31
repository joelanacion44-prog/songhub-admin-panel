// What Fix my flop looks at, as it looks: the picture of the film under a scanner, with its light and its movement drawn below. One canvas that is drawn anew for every look.
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function scanView(video) {
  const tall = video.videoHeight >= video.videoWidth; const w = tall ? 252 : 448; const h = Math.round((w * video.videoHeight) / Math.max(1, video.videoWidth)); const foot = 62; const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h + foot }); const c = canvas.getContext('2d'); let turn = 0;
  // looks: what was seen until now, [{ t, light, most, move }]
  return (seconds, looks) => {
    const now = looks.at(-1); const dark = now.most < 26; const still = now.move < 0.35; const tone = dark || still ? '#ff7a6b' : '#3dff8f'; turn++;
    c.drawImage(video, 0, 0, w, h); c.fillStyle = 'rgba(5,16,10,.28)'; c.fillRect(0, 0, w, h); const y = ((turn * 37) % 100) / 100 * h; c.fillStyle = tone; c.globalAlpha = 0.22; c.fillRect(0, y - 26, w, 26); c.globalAlpha = 0.95; c.fillRect(0, y, w, 2); c.globalAlpha = 1;
    c.strokeStyle = tone; c.lineWidth = 3; c.beginPath(); for (const [x, q, a, b] of [[10, 10, 1, 1], [w - 10, 10, -1, 1], [10, h - 10, 1, -1], [w - 10, h - 10, -1, -1]]) { c.moveTo(x + a * 26, q); c.lineTo(x, q); c.lineTo(x, q + b * 26); } c.stroke();
    c.fillStyle = '#050b08'; c.fillRect(0, h, w, foot); c.font = '600 14px "JetBrains Mono",ui-monospace,monospace'; c.textBaseline = 'middle'; c.fillStyle = tone; c.textAlign = 'left'; c.fillText(dark ? 'ITIM' : still ? 'NAKATIGIL' : 'MAY GALAW', 10, h + 14); c.textAlign = 'right'; c.fillStyle = '#d6f5e3'; c.fillText(`${clock(now.t)} / ${clock(seconds)}`, w - 10, h + 14);
    const base = h + foot - 6; c.fillStyle = '#163526'; c.fillRect(10, base, w - 20, 1); const wide = Math.max(1.5, (w - 20) / 60 - 1); for (const l of looks) { const bad = l.most < 26 || l.move < 0.35; const high = bad ? 5 : 5 + Math.min(1, l.move / 26) * 24; c.fillStyle = bad ? '#ff7a6b' : '#3dff8f'; c.fillRect(10 + (l.t / Math.max(0.1, seconds)) * (w - 20 - wide), base - high, wide, high); }
    return canvas;
  };
}
