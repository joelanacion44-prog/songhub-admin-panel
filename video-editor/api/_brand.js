// The brand of the owner in the private storage, for the cloud worker and for the owner's other devices.
import { del } from '@vercel/blob';
import { load, Problem, save } from './_store.js';

const FILE = 'settings/brand.json';
const ENDS = ['intro', 'outro'];
const MOST_LOGO = 2.8e6; // letters of the picture as text
export const MOST_FILE = 40e6;
const pathOf = (which) => `settings/brand-${which}`;
const COLOR = /^#[0-9a-f]{6}$/i;
const PNG = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;
const TYPE = /^(video|image)\/[a-z0-9.+-]{1,40}$/;
const words = (value, most) => (typeof value === 'string' ? value.trim().slice(0, most) : '');
const oneOf = (value, list) => (list.includes(value) ? value : list[0]);

export function readBrand(given) {
  if (!given || typeof given !== 'object' || !COLOR.test(given.color) || !COLOR.test(given.back)) throw new Problem('Hindi tama ang tatak.');
  if (given.logo && (typeof given.logo !== 'string' || given.logo.length > MOST_LOGO || !PNG.test(given.logo))) throw new Problem('Masyadong malaki ang logo.');
  const files = {};
  for (const which of ENDS) {
    const file = given[which] === 'file' && given.files?.[which];
    if (given[which] !== 'file') continue;
    if (!file || !TYPE.test(file.type) || !(file.size > 0 && file.size <= MOST_FILE)) throw new Problem(`Hanggang ${MOST_FILE / 1e6} MB lang ang ${which} para sa 24/7.`);
    files[which] = { type: file.type, size: file.size, name: words(file.name, 80) || which };
  }
  return {
    auto: given.auto === true, name: words(given.name, 40), color: given.color, back: given.back, font: /^[A-Za-z0-9 ]{0,40}$/.test(given.font) ? given.font : '',
    corner: oneOf(given.corner, ['top-left', 'top-right', 'bottom-left', 'bottom-right']), size: Math.min(40, Math.max(8, Number(given.size) || 18)),
    intro: oneOf(given.intro, ['', 'card', 'file']), outro: oneOf(given.outro, ['', 'card', 'file']), line: words(given.line, 80), logo: given.logo || '', files, at: Date.now(),
  };
}

// sign: makes the links of the storage. Returns the places for the owner's own beginning and end.
export async function keepBrand(given, sign) {
  const brand = readBrand(given);
  await save(FILE, brand);
  const urls = Object.fromEntries(await Promise.all(Object.entries(brand.files).map(async ([which, { type }]) => [which, await sign('put', pathOf(which), { maximumSizeInBytes: MOST_FILE, allowedContentTypes: [type], allowOverwrite: true })])));
  return { at: brand.at, urls };
}
export async function giveBrand(sign) {
  const { data } = await load(FILE);
  if (!data) return null;
  return { ...data, urls: Object.fromEntries(await Promise.all(Object.keys(data.files).map(async (which) => [which, await sign('get', pathOf(which))]))) };
}
export const forgetBrand = () => del([FILE, ...ENDS.map(pathOf)]);
