// The robots of the office, rendered in 3D beforehand: art/<id>-face.webp is a portrait, art/<id>.webp has all the poses side by side.
// An element with data-bot="<id>" gets its robot when the page loads.
const TONES = {
  admin: '#d9a321', security: '#4a5268', it: '#74b816',
  manager: '#1557ff', gen: '#8a3ffc', editor: '#ff5a36', export: '#ffb300', research: '#0fa36b', repurpose: '#00a7c7', analysis: '#234a86',
  comment: '#ff6fa3', dm: '#2f80ed', ads: '#ff8a00', edit: '#e5383b', caption: '#5b5fef', revise: '#14b8a6', broll: '#7a5538', music: '#d6249f',
  sfx: '#37b24d', translate: '#364fc7', seo: '#0b7285', schedule: '#c2255c', posting: '#1c7ed6', night: '#3b3f8f',
};
// What a player holds; the rest of the robot is in the picture.
const TOOLS = {
  racket: '<svg class="tool" viewBox="0 0 44 64" aria-hidden="true"><path d="M8 60L20 36" stroke="#1c2e5c" stroke-width="5" stroke-linecap="round"/><ellipse cx="28" cy="19" rx="12" ry="16" transform="rotate(26 28 19)" fill="#fff" fill-opacity=".45" stroke="#ffb300" stroke-width="4"/></svg>',
  paddle: '<svg class="tool" viewBox="0 0 44 64" aria-hidden="true"><path d="M10 58l7-13" stroke="#d79a69" stroke-width="7" stroke-linecap="round"/><circle cx="25" cy="32" r="14" fill="#ff5a36"/><path d="M25 18a14 14 0 0 1 0 28 21 21 0 0 0 0-28z" fill="#c73d1d"/></svg>',
};
export const toneOf = (id) => TONES[id];
export const robot = (id) => `<img src="art/${id}-face.webp" width="160" height="160" alt="" decoding="async">`;
// The whole robot. Its pose follows the class of the .worker around it; see the styles.
export const figure = (id, tool = '') => `<span class="sprite" style="background-image:url(art/${id}.webp)"></span>${TOOLS[tool] || ''}`;
for (const place of document.querySelectorAll('[data-bot]')) place.innerHTML = robot(place.dataset.bot);
