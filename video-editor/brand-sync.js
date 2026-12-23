// The brand between this device and the private storage of the site: for the 24/7 editor, and for the owner's other devices.
import { fromText, readBrand, saveBrand } from './brand.js';
import { askBox } from './publish.js';
import { upload } from './studio.js';

const signedIn = () => Boolean(sessionStorage.getItem('editor-password'));
const textOf = (blob) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
async function logoText(blob) {
  const image = await createImageBitmap(blob);
  for (const side of [1000, 700, 450, 300]) {
    const scale = Math.min(1, side / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(image.width * scale)), height: Math.max(1, Math.round(image.height * scale)) });
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const text = canvas.toDataURL('image/png');
    if (text.length < 2.7e6) return text;
  }
  throw new Error('Masyadong malaki ang logo.');
}
export async function sendBrand(brand, onSay) {
  const { logo, introFile, outroFile, ...kept } = brand;
  const own = { intro: introFile, outro: outroFile };
  const files = Object.fromEntries(Object.entries(own).filter(([which, file]) => brand[which] === 'file' && file).map(([which, file]) => [which, { name: file.name, type: file.type || 'video/mp4', size: file.size }]));
  const { at, urls } = await askBox({ action: 'brandSave', brand: { ...kept, files, logo: logo ? await logoText(logo) : '' } });
  for (const [which, url] of Object.entries(urls)) await upload(url, new Blob([own[which]], { type: files[which].type }), (part) => onSay(`Ipinapadala ang ${which} sa 24/7, ${Math.round(part * 100)}%`));
  return at;
}
export const dropSent = () => askBox({ action: 'brandDrop' });
// The newest of the two; what comes from the site is kept here too.
export async function latestBrand() {
  const here = await readBrand();
  if (!signedIn()) return here;
  const { brand } = await askBox({ action: 'brandLoad' });
  if (!brand || (here && brand.at <= (here.at || 0))) return here;
  const { files, urls, logo, ...kept } = brand;
  const own = async (which) => {
    if (kept[which] !== 'file') return null;
    const response = await fetch(urls[which]);
    if (!response.ok) throw new Error(`Hindi makuha ang ${which}.`);
    return new File([await response.blob()], files[which].name, { type: files[which].type });
  };
  const made = { ...kept, logo: logo ? fromText(logo) : null, introFile: await own('intro'), outroFile: await own('outro') };
  await saveBrand(made);
  return readBrand();
}
