// The robots of the office: art/hq-<id>.webp is the head of each, cut from the picture of the office.
// An element with data-bot="<id>" gets its robot when the page loads. The tones carry white text.
import { SEATS } from './hall-plan.js';
const TONES = {
  night: '#2a52c4', music: '#c03a86', sfx: '#3f7a1a', broll: '#637300', gen: '#b05200', repurpose: '#a92f8f', seo: '#b8336a', analysis: '#a14c00', security: '#1f4aa8', it: '#5b6076',
  revise: '#0f7a55', posting: '#1c6fb5', admin: '#9a5b00', ads: '#bb2f5c', manager: '#1d4fd8', comment: '#0b7770', caption: '#7a35c9', editor: '#8a6a00', edit: '#c22f1f', dm: '#0a7a80',
  research: '#2f7d12', translate: '#b52a6e', export: '#8c5f00', schedule: '#2458c9',
};
// What everybody does, in a few words.
export const JOBS = {
  admin: 'Nag-aannounce sa Manager', security: 'Bantay sa phishing at umaatake', it: 'Tinitingnan kung may sira',
  gen: 'Gumagawa ng AI video', editor: 'Binubuo ang video', export: 'Ginagawang MP4', manager: 'Hinahati ang trabaho', research: 'Naghahanap ng ideya', repurpose: 'Isang video, maraming post', analysis: 'Bantay ng views at subscribers',
  comment: 'Sumasagot sa comments', dm: 'Sumasagot sa messages', ads: 'Nagsusulat ng ads', edit: 'Effects at galaw', caption: 'Ginagawang text ang boses', revise: 'Binabago ang sinabi mo', broll: 'Dagdag na clip',
  music: 'Naglalagay ng musika', sfx: 'Naglalagay ng tunog', translate: 'Tagalog at English', seo: 'Title at keywords', schedule: 'Oras ng pag-post', posting: 'Naghahanda ng post', night: 'Edit kahit tulog ka',
};
export const toneOf = (id) => TONES[id];
// In the 3D office everybody has the white head that walks there, in the colour of its table.
const white = (id) => { const c = SEATS.get(id)?.group.color || '#38d2ff'; const s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160'><defs><radialGradient id='a' cx='.38' cy='.25' r='.9'><stop offset='0' stop-color='#fff'/><stop offset='.6' stop-color='#dfe9f4'/><stop offset='1' stop-color='#9fb2c8'/></radialGradient></defs><rect x='4' y='62' width='22' height='46' rx='11' fill='${c}'/><rect x='134' y='62' width='22' height='46' rx='11' fill='${c}'/><rect x='14' y='22' width='132' height='120' rx='58' fill='url(#a)'/><rect x='30' y='48' width='100' height='72' rx='34' fill='#101827'/><ellipse cx='59' cy='78' rx='8' ry='12' fill='#aef6ff'/><ellipse cx='101' cy='78' rx='8' ry='12' fill='#aef6ff'/><path d='M66 98q14 12 28 0' fill='none' stroke='#aef6ff' stroke-width='6' stroke-linecap='round'/></svg>`; return `<img src="data:image/svg+xml,${encodeURIComponent(s)}" width="160" height="160" alt="">`; };
export const robot = (id) => (document.body?.classList.contains('office-3d') ? white(id) : `<img src="art/hq-${id}.webp" width="160" height="160" alt="" decoding="async">`);
for (const place of document.querySelectorAll('[data-bot]')) place.innerHTML = robot(place.dataset.bot);
