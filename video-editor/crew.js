// The robots in pixels: art/px-<id>-face.webp is a head; the ones that stand in the office have a body too, art/px-<id>.webp.
// An element with data-bot="<id>" gets its robot when the page loads. The tones carry white text.
const TONES = {
  admin: '#b05200', security: '#3d4659', it: '#5b6472',
  manager: '#1d4fd8', gen: '#7c2fd0', editor: '#8f6a00', export: '#5a7600', research: '#1f7f2b', repurpose: '#1872a3', analysis: '#0b7a5c',
  comment: '#c2366b', dm: '#ad5338', ads: '#a83216', edit: '#c92a2a', caption: '#3463d8', revise: '#1b7a59', broll: '#7a5538', music: '#b5259b',
  sfx: '#0b7888', translate: '#9333c9', seo: '#55606e', schedule: '#a81f45', posting: '#1c6fb5', night: '#4a35a0',
};
// What everybody does, in a few words.
export const JOBS = {
  admin: 'Nag-aannounce sa Manager', security: 'Bantay sa phishing at umaatake', it: 'Tinitingnan kung may sira',
  gen: 'Gumagawa ng AI video', editor: 'Binubuo ang video', export: 'Ginagawang MP4', manager: 'Hinahati ang trabaho', research: 'Naghahanap ng ideya', repurpose: 'Isang video, maraming post', analysis: 'Binabasa ang views at likes',
  comment: 'Sumasagot sa comments', dm: 'Sumasagot sa messages', ads: 'Nagsusulat ng ads', edit: 'Effects at galaw', caption: 'Ginagawang text ang boses', revise: 'Binabago ang sinabi mo', broll: 'Dagdag na clip',
  music: 'Naglalagay ng musika', sfx: 'Naglalagay ng tunog', translate: 'Tagalog at English', seo: 'Title at keywords', schedule: 'Oras ng pag-post', posting: 'Naghahanda ng post', night: 'Edit kahit tulog ka',
};
export const toneOf = (id) => TONES[id];
export const robot = (id) => `<img src="art/px-${id}-face.webp" width="160" height="160" alt="" decoding="async">`;
for (const place of document.querySelectorAll('[data-bot]')) place.innerHTML = robot(place.dataset.bot);
