// The robots of the office: art/hq-<id>.webp is the head of each, cut from the picture of the office.
// An element with data-bot="<id>" gets its robot when the page loads. The tones carry white text.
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
export const robot = (id) => `<img src="art/hq-${id}.webp" width="160" height="160" alt="" decoding="async">`;
for (const place of document.querySelectorAll('[data-bot]')) place.innerHTML = robot(place.dataset.bot);
