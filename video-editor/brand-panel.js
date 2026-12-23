// The part of the settings page where the owner makes the brand.
import { drawCard, dropBrand, inkOn, newBrand, readBrand, readable, saveBrand } from './brand.js';
import { dropSent, latestBrand, sendBrand } from './brand-sync.js';
import { readMine, saveMine } from './mine.js';
import { FONTS, fontOf, loadFont } from './styles.js';

const $ = (id) => document.getElementById(id);
const say = (text = '', bad = false) => { $('brandNote').textContent = text; $('brandNote').classList.toggle('bad', bad); };
const MOST = { seconds: 20, bytes: 100e6 };
let brand = newBrand();
const FIELDS = { brandName: 'name', brandColor: 'color', brandBack: 'back', brandFont: 'font', brandCorner: 'corner', brandSize: 'size', brandIntro: 'intro', brandOutro: 'outro', brandLine: 'line' };
$('brandFont').append(new Option('Ayon sa istilo ng video', ''), ...Object.keys(FONTS).map((f) => new Option(f, f)));

async function pictureOf(blob) {
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  return image;
}
let logo = null; // the picture of brand.logo
let turn = 0;
async function show() {
  const mine = ++turn;
  for (const [id, key] of Object.entries(FIELDS)) if ($(id) !== document.activeElement) $(id).value = brand[key];
  $('brandAuto').checked = brand.auto;
  $('brandLogoDrop').hidden = !brand.logo;
  $('brandLogo').textContent = brand.logo ? 'Palitan ang logo' : 'Pumili ng logo';
  for (const which of ['intro', 'outro']) {
    const own = brand[which] === 'file';
    $(`${which}Pick`).hidden = !own;
    $(`${which}Name`).textContent = own ? brand[`${which}File`]?.name || 'Pumili ng video o larawan.' : '';
  }
  $('brandLinePart').hidden = brand.outro !== 'card';
  const card = await drawCard(brand, brand.outro === 'card' ? brand.line : '');
  if (mine !== turn) return;
  const [video, end] = [$('brandVideo').getContext('2d'), $('brandCard').getContext('2d')];
  const { width: w, height: h } = video.canvas;
  end.drawImage(card, (1920 - (1920 * w) / h) / 2, 0, (1920 * w) / h, 1920, 0, 0, w, h);
  const sky = video.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#5b6f86');
  sky.addColorStop(1, '#2c3440');
  video.fillStyle = sky;
  video.fillRect(0, 0, w, h);
  const font = brand.font || 'Archivo';
  await loadFont(font);
  if (mine !== turn) return;
  video.lineJoin = 'round';
  video.textAlign = 'center';
  video.strokeStyle = '#000';
  video.lineWidth = 7;
  for (const [text, y, color] of [['Ganito ang', 0.7, '#ffffff'], ['captions mo', 0.78, readable(brand.color)]]) {
    video.font = fontOf(font, w * 0.115);
    video.strokeText(text, w / 2, h * y, w * 0.9);
    video.fillStyle = color;
    video.fillText(text, w / 2, h * y, w * 0.9);
  }
  if (logo) {
    const wide = (w * brand.size) / 100;
    const high = (wide * logo.naturalHeight) / logo.naturalWidth;
    video.drawImage(logo, brand.corner.includes('left') ? w * 0.045 : w * 0.955 - wide, brand.corner.includes('top') ? w * 0.045 : h - w * 0.045 - high, wide, high);
  }
  video.textAlign = 'right';
  video.font = `600 ${w * 0.034}px Archivo, sans-serif`;
  video.fillStyle = inkOn('#2c3440');
  video.fillText(brand.name, w * 0.95, h * 0.06, w * 0.8);
}
for (const [id, key] of Object.entries(FIELDS)) {
  $(id).addEventListener('input', () => {
    brand[key] = key === 'size' ? Number($(id).value) : $(id).value;
    say('May hindi pa nai-save.');
    show();
  });
}
$('brandAuto').addEventListener('change', () => { brand.auto = $('brandAuto').checked; say('May hindi pa nai-save.'); });

// A large photo is made smaller; also turns every kind of picture into PNG, with what is see-through.
async function smaller(image, side) {
  const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(image.naturalWidth * scale)), height: Math.max(1, Math.round(image.naturalHeight * scale)) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
const pngOf = (canvas) => new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
$('brandLogo').addEventListener('click', () => $('brandLogoFile').click());
$('brandLogoFile').addEventListener('change', async () => {
  const file = $('brandLogoFile').files[0];
  $('brandLogoFile').value = '';
  if (!file) return;
  try {
    const image = await pictureOf(file);
    if (!image.naturalWidth) throw new Error('no size');
    brand.logo = await pngOf(await smaller(image, 1000));
    logo = await pictureOf(brand.logo);
    say('May hindi pa nai-save.');
  } catch (error) { console.warn(error); say('Hindi mabasa ang larawang ito. Subukan ang PNG o JPG.', true); }
  show();
});
$('brandLogoDrop').addEventListener('click', () => { brand.logo = logo = null; say('May hindi pa nai-save.'); show(); });

const secondsOf = (file) => new Promise((resolve, reject) => {
  const video = Object.assign(document.createElement('video'), { preload: 'metadata', muted: true });
  video.onloadedmetadata = () => { URL.revokeObjectURL(video.src); if (video.videoWidth) resolve(video.duration); else reject(new Error('no picture')); };
  video.onerror = () => reject(new Error('not a video'));
  video.src = URL.createObjectURL(file);
});
for (const which of ['intro', 'outro']) {
  $(`${which}Pick`).addEventListener('click', () => $(`${which}File`).click());
  $(`${which}File`).addEventListener('change', async () => {
    const file = $(`${which}File`).files[0];
    $(`${which}File`).value = '';
    if (!file) return;
    try {
      if (file.type.startsWith('image/')) await pictureOf(file);
      else {
        const seconds = await secondsOf(file);
        if (file.size > MOST.bytes || (seconds < Infinity && seconds > MOST.seconds)) return void say(`Hanggang ${MOST.seconds} segundo at 100 MB lang ang ${which}.`, true);
      }
      brand[`${which}File`] = file;
      say('May hindi pa nai-save.');
    } catch (error) { console.warn(error); say('Hindi mabuksan ang file na ito. Subukan ang MP4, PNG o JPG.', true); }
    show();
  });
}

$('brand').addEventListener('submit', async (event) => {
  event.preventDefault();
  for (const which of ['intro', 'outro']) if (brand[which] === 'file' && !brand[`${which}File`]) return void say(`Pumili muna ng file para sa ${which}.`, true);
  const kept = { ...brand, name: brand.name.trim(), introFile: brand.intro === 'file' ? brand.introFile : null, outroFile: brand.outro === 'file' ? brand.outroFile : null };
  try {
    await saveBrand(kept);
    // The nodes have a small copy of the logo in their own layout.
    let small = '';
    for (let side = 320; logo && side >= 80 && !small; side /= 2) { const data = (await smaller(logo, side)).toDataURL('image/png'); if (data.length <= 200000) small = data; }
    saveMine({ ...readMine(), name: kept.name, logo: small });
    $('name').value = kept.name;
    $('brandDrop').hidden = false;
    const done = kept.auto ? 'Kusa na itong ilalagay sa susunod na mga video' : 'Pindutin ang “Ilagay ang tatak ko” sa Live editor para gamitin';
    if (!sessionStorage.getItem('editor-password')) return void say(`Na-save sa device na ito. ${done}. Para makasama rin sa 24/7, ilagay ang password sa itaas, tapos i-save ulit.`);
    say('Na-save dito. Ipinapadala sa 24/7…');
    try {
      kept.at = await sendBrand(kept, say);
      await saveBrand(kept);
      say(`Na-save, pati sa 24/7. ${done}.`);
    } catch (error) { console.warn(error); say(`Na-save dito, pero hindi sa 24/7: ${error.message}`, true); }
  } catch (error) { console.warn(error); say(error.name === 'QuotaExceededError' ? 'Puno na ang storage ng device. Mas maliit na file ang gamitin.' : 'Hindi ma-save sa browser na ito.', true); }
  return undefined;
});
$('brandDrop').addEventListener('click', async () => {
  if (!confirm('Burahin ang tatak? Hindi magagalaw ang mga video na tapos na.')) return;
  await dropBrand();
  let left = '';
  if (sessionStorage.getItem('editor-password')) await dropSent().catch((error) => { left = ` Hindi ito nabura sa 24/7: ${error.message}`; });
  else left = ' Kung nasa 24/7 din ito, ilagay ang password at burahin ulit.';
  saveMine({ ...readMine(), logo: '' });
  brand = { ...newBrand(), name: readMine().name || '' };
  logo = null;
  $('brandDrop').hidden = true;
  say(`Nabura na ang tatak.${left}`);
  show();
});

async function openBrand(kept) {
  brand = kept || { ...newBrand(), name: readMine().name || '' };
  $('brandDrop').hidden = !kept;
  logo = brand.logo ? await pictureOf(brand.logo).catch(() => null) : null;
  await show();
}
const here = await readBrand();
await openBrand(here);
if (location.hash === '#brand') $('brand').scrollIntoView();
// What was saved on another device; not over something that is being changed.
async function learn() {
  try {
    const kept = await latestBrand();
    if (kept && kept.at !== here?.at && $('brandNote').textContent === '') { await openBrand(kept); say('Kinuha ang tatak na na-save mo sa ibang device.'); }
  } catch (error) { console.warn(error); }
}
await learn();
document.addEventListener('signed-in', learn);
