// The robots of the office, drawn as SVG. An element with data-bot="<id>" gets its robot when the page loads.
const RED = ['#ff7352', '#d94e31'];
const BLUE = ['#8fd0ff', '#5fa6dd'];
const SUN = ['#ffd968', '#e0ae33'];
const MINT = ['#6ddba6', '#3fae7c'];
const ROSE = ['#ffa9c0', '#e07a98'];
const BONE = ['#f3eee9', '#c9c1ba'];
const INK = '#1d1a20';

// What each one holds, in a field of 44 by 44.
const PROPS = {
  manager: `<rect x="6" y="6" width="30" height="36" rx="4" fill="#b9774a"/><rect x="10" y="11" width="22" height="27" fill="#fff"/><path d="M14 18h14M14 24h14M14 30h9" stroke="${INK}" stroke-width="2.5"/><rect x="15" y="3" width="12" height="7" rx="2" fill="#8d9097"/>`,
  research: `<path d="M26 27l13 13" stroke="#8a5533" stroke-width="7" stroke-linecap="round"/><circle cx="17" cy="18" r="13" fill="#d9f1ff" stroke="#f3eee9" stroke-width="4"/><path d="M10 17a8 8 0 0 1 7-7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  repurpose: `<rect x="3" y="4" width="17" height="28" rx="3" fill="#fff"/><rect x="13" y="9" width="17" height="28" rx="3" fill="#ffd968"/><rect x="24" y="14" width="17" height="28" rx="3" fill="#8fd0ff"/><path d="M29 23l8 5-8 5z" fill="${INK}"/>`,
  analysis: `<rect x="2" y="4" width="40" height="36" rx="4" fill="#fff"/><path d="M9 34V24h6v10zM19 34V17h6v17z" fill="#8fd0ff"/><path d="M29 34V10h6v24z" fill="#ff7352"/>`,
  comment: '<path d="M7 5h30a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H21L10 41V31H7a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z" fill="#fff"/><path d="M22 26c-7-4-9-7-9-10 0-5 7-6 9-2 2-4 9-3 9 2 0 3-2 6-9 10z" fill="#ff7352"/>',
  dm: '<rect x="2" y="9" width="40" height="28" rx="4" fill="#fff"/><path d="M4 12l18 14 18-14" fill="none" stroke="#5fa6dd" stroke-width="3.500" stroke-linejoin="round"/><circle cx="39" cy="9" r="6" fill="#ff7352"/>',
  ads: '<path d="M6 17l24-12v28L6 25z" fill="#fff"/><path d="M30 5c7 3 7 25 0 28z" fill="#ff7352"/><path d="M10 26l4 14h7l-4-12z" fill="#c9c1ba"/><path d="M39 12l4-3M40 20h4M39 27l4 3" stroke="#ffd968" stroke-width="3" stroke-linecap="round"/>',
  editor: `<rect x="0" y="14" width="31" height="25" rx="5" fill="${INK}"/><path d="M31 22l12-7v23l-12-7z" fill="#ffd968"/><circle cx="9" cy="8" r="7" fill="#fff"/><circle cx="24" cy="7" r="8" fill="#fff"/><circle cx="9" cy="8" r="2.500" fill="${INK}"/><circle cx="24" cy="7" r="3" fill="${INK}"/><circle cx="8" cy="22" r="3" fill="#ff7352"/>`,
  export: '<path d="M3 20h38v21H3z" fill="#d79a69"/><path d="M31 20h10v21H31z" fill="#a8683f"/><path d="M3 20l5-8h28l5 8z" fill="#efc08f"/><path d="M22 0v22M14 14l8 9 8-9" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>',
  gen: '<path d="M22 1l5 13 14 1-11 9 4 14-12-8-12 8 4-14L3 15l14-1z" fill="#ffd968"/><path d="M22 1l5 13 14 1-11 9 4 14-12-8z" fill="#e0ae33"/><path d="M18 15l10 5.500-10 5.500z" fill="#fff"/><path d="M39 1v8M35 5h8M4 32v8M0 36h8" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>',
  edit: `<rect x="3" y="16" width="38" height="25" rx="3" fill="#fff"/><path d="M3 16l2-11 36 6v5z" fill="${INK}"/><path d="M10 6l5 7M20 8l5 6M30 10l4 5" stroke="#fff" stroke-width="4"/><path d="M18 22l10 6-10 6z" fill="#ff7352"/>`,
  caption: `<rect x="0" y="12" width="44" height="23" rx="5" fill="${INK}"/><path d="M6 20h12M31 20h7M9 28h8M22 28h13" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M22 20h5" stroke="#ffd968" stroke-width="4" stroke-linecap="round"/>`,
  revise: `<path d="M31 3l9 9-25 25-12 4 4-12z" fill="#ffd968"/><path d="M31 3l9 9-4 4-9-9z" fill="#ffa9c0"/><path d="M7 29l8 8-12 4z" fill="#f3eee9"/><path d="M4.500 36.500l3 3L3 41z" fill="${INK}"/>`,
  broll: `<rect x="2" y="12" width="40" height="28" rx="5" fill="${INK}"/><path d="M13 12l3-6h12l3 6z" fill="${INK}"/><circle cx="22" cy="26" r="10" fill="#8fd0ff" stroke="#fff" stroke-width="3"/><circle cx="19" cy="23" r="3" fill="#fff"/><circle cx="37" cy="17" r="2" fill="#ff7352"/>`,
  music: '<path d="M16 34V9l22-5v25" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="11" cy="35" rx="7" ry="5.500" fill="#fff"/><ellipse cx="33" cy="30" rx="7" ry="5.500" fill="#fff"/>',
  sfx: '<path d="M3 16h9l12-11v34L12 28H3z" fill="#fff"/><path d="M30 14c4 4 4 12 0 16M36 8c8 8 8 20 0 28" fill="none" stroke="#ffd968" stroke-width="4" stroke-linecap="round"/>',
  translate: `<path d="M4 2h22v18H14l-6 6v-6H4z" fill="#fff"/><path d="M10 16l5-11 5 11M12 12h6" fill="none" stroke="${INK}" stroke-width="2.500"/><path d="M18 22h22v17h-4v5l-6-5H18z" fill="#ffd968"/><path d="M23 28h12M29 25v3c0 4-3 7-6 8M25 30c2 4 6 6 9 6" fill="none" stroke="${INK}" stroke-width="2.300"/>`,
  seo: '<rect x="0" y="12" width="44" height="20" rx="10" fill="#fff"/><path d="M9 22h16" stroke="#c9c1ba" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="21" r="4.500" fill="none" stroke="#ff7352" stroke-width="3"/><path d="M36 24.500l3.500 3.500" stroke="#ff7352" stroke-width="3" stroke-linecap="round"/>',
  schedule: `<rect x="3" y="6" width="38" height="35" rx="5" fill="#fff"/><path d="M3 11a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5H3z" fill="#ff7352"/><path d="M13 3v7M31 3v7" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/><path d="M13 28l6 6 12-12" fill="none" stroke="#3fae7c" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  posting: '<path d="M2 20L42 4 30 40l-10-12z" fill="#fff"/><path d="M42 4L20 28l-1 12 5-8z" fill="#c9c1ba"/>',
  night: `<path d="M6 34h32v-6a9 9 0 0 0-9-9H15a9 9 0 0 0-9 9z" fill="${INK}" opacity="0"/><rect x="4" y="12" width="29" height="26" rx="5" fill="#fff"/><path d="M33 18h4a6 6 0 0 1 0 13h-4" fill="none" stroke="#fff" stroke-width="4"/><path d="M12 7c-3-3 3-4 0-7M22 7c-3-3 3-4 0-7" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".7"/>`,
};
const EYES = {
  open: (c) => `<circle cx="47" cy="50" r="6" fill="${c}"/><circle cx="73" cy="50" r="6" fill="${c}"/>`,
  happy: (c) => `<path d="M40 53c2-8 12-8 14 0M66 53c2-8 12-8 14 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  look: (c) => `<rect x="42" y="42" width="9" height="16" rx="4.500" fill="${c}"/><rect x="69" y="42" width="9" height="16" rx="4.500" fill="${c}"/>`,
};
const LOOKS = {
  gen: [ROSE, 'open'],
  manager: [BONE, 'look'], research: [RED, 'open'], repurpose: [ROSE, 'happy'], analysis: [RED, 'look'], comment: [BLUE, 'happy'], dm: [MINT, 'open'], ads: [ROSE, 'open'],
  editor: [SUN, 'look'], export: [BLUE, 'happy'], edit: [BLUE, 'look'], caption: [SUN, 'happy'], revise: [MINT, 'look'], broll: [BONE, 'open'], music: [ROSE, 'happy'], sfx: [RED, 'open'], translate: [MINT, 'happy'],
  seo: [BLUE, 'open'], schedule: [SUN, 'happy'], posting: [RED, 'look'], night: [SUN, 'open'],
};
const phones = (color) => `<path d="M20 50C16 6 104 6 100 50" fill="none" stroke="${color}" stroke-width="6"/><rect x="11" y="42" width="15" height="26" rx="6" fill="${color}"/><rect x="94" y="42" width="15" height="26" rx="6" fill="${color}"/>`;
const mic = `<path d="M102 64c0 12-10 15-22 15" fill="none" stroke="${INK}" stroke-width="4"/><rect x="72" y="75" width="13" height="8" rx="4" fill="${INK}"/>`;
const beanie = (color, shade) => `<path d="M22 32C24 6 96 6 98 32z" fill="${color}"/><path d="M80 14c11 4 17 9 18 18H84c1-7 0-13-4-18z" fill="${shade}"/><rect x="18" y="28" width="84" height="10" rx="5" fill="${shade}"/><circle cx="60" cy="9" r="7" fill="${shade}"/>`;
const pencil = '<path d="M84 36l22-22 6 6-22 22-8 2z" fill="#ffd968"/><path d="M106 14l3-3 6 6-3 3z" fill="#ff7352"/>';
const ANTENNA = ['manager', 'research', 'caption', 'revise', 'schedule', 'seo', 'repurpose']; // these outfits leave the top free
const HATS = {
  gen: '<path d="M60-8L30 30h62z" fill="#6b5a93"/><path d="M60-8l32 38H76C76 16 70 4 60-8z" fill="#4c3f70"/><path d="M14 30c20-8 72-8 92 0-20 9-72 9-92 0z" fill="#8a77b8"/><path d="M52 12l2 5 5 0-4 4 1 5-4-3-4 3 1-5-4-4 5 0z" fill="#ffd968"/>',
  export: '<path d="M24 32C24 6 96 6 96 32z" fill="#ffd968"/><path d="M78 13c12 4 18 10 18 19H82c1-7 0-14-4-19z" fill="#e0ae33"/><path d="M54 9h12v23H54z" fill="#fff3c4"/><rect x="16" y="29" width="88" height="8" rx="4" fill="#e0ae33"/>',
  research: `<circle cx="46" cy="51" r="13" fill="none" stroke="#f3eee9" stroke-width="4"/><circle cx="74" cy="51" r="13" fill="none" stroke="#f3eee9" stroke-width="4"/>`,
  repurpose: '<path d="M84 26L68 14v22zM84 26l16-12v22z" fill="#8fd0ff"/><circle cx="84" cy="26" r="5" fill="#5fa6dd"/>',
  analysis: '<path d="M22 30C26 12 94 12 98 30z" fill="#3fae7c"/><path d="M14 30h92l-8 9H22z" fill="#6ddba6"/>',
  comment: phones('#f3eee9') + mic,
  dm: '<path d="M26 26l4-15h60l4 15z" fill="#2f5f80"/><path d="M76 11h14l4 15H78z" fill="#1d3f57"/><path d="M20 25h80v8H20z" fill="#1d3f57"/><path d="M54 14h12v8H54z" fill="#ffd968"/>',
  ads: '<path d="M60-6L40 26h42z" fill="#8fd0ff"/><path d="M60-6l22 32H70C70 14 66 4 60-6z" fill="#5fa6dd"/><path d="M50 12l22 3M45 20l32 3" stroke="#fff" stroke-width="4"/><circle cx="60" cy="-6" r="6" fill="#ffd968"/>',
  edit: beanie('#ff7352', '#d24a2c'),
  caption: pencil,
  revise: pencil,
  broll: '<path d="M18 28C14 8 74 0 98 18c8 6 4 12-4 13z" fill="#d94e31"/><path d="M22 27h72v6H22z" fill="#a83a22"/><path d="M58 9l4-9" stroke="#a83a22" stroke-width="5" stroke-linecap="round"/>',
  sfx: phones('#ffd968'),
  translate: `<path d="M60 0L18 16l42 16 42-16z" fill="${INK}"/><path d="M34 23v10c14 7 38 7 52 0V23L60 32z" fill="#3a3541"/><path d="M96 18v17" stroke="#ffd968" stroke-width="3"/><circle cx="96" cy="37" r="4" fill="#ffd968"/>`,
  seo: '<path d="M60 88l-13-7v15zM60 88l13-7v15z" fill="#ff7352"/><circle cx="60" cy="88" r="4" fill="#d24a2c"/>',
  schedule: '<path d="M60 88l-6 6 4 26h4l4-26z" fill="#2f5f80"/>',
  posting: `<path d="M22 32C24 6 96 6 98 32z" fill="#8a5533"/><path d="M80 14c11 4 17 9 18 18H84c1-7 0-13-4-18z" fill="#6d4128"/><rect x="20" y="24" width="80" height="6" fill="${INK}"/><circle cx="46" cy="24" r="10" fill="#a9dcff" stroke="#f3eee9" stroke-width="4"/><circle cx="74" cy="24" r="10" fill="#a9dcff" stroke="#f3eee9" stroke-width="4"/>`,
  manager: '<path d="M60 88l-6 6 4 26h4l4-26z" fill="#ff7352"/>',
  music: `<path d="M20 52C16 6 104 6 100 52" fill="none" stroke="${INK}" stroke-width="6"/><rect x="12" y="42" width="14" height="26" rx="6" fill="${INK}"/><rect x="94" y="42" width="14" height="26" rx="6" fill="${INK}"/>`,
  editor: '<path d="M22 34C24 8 96 8 98 34z" fill="#ff7352"/><path d="M78 15c12 4 19 10 20 19H82c1-7 0-13-4-19z" fill="#d24a2c"/><path d="M18 32h66v7H12c0-4 2-7 6-7z" fill="#d24a2c"/>',
  night: '<path d="M24 32C34 4 74 0 104 26l-6 6c-24-10-50-8-74 0z" fill="#8fd0ff"/><path d="M22 28c26-9 52-9 76 0v9c-24-9-50-9-76 0z" fill="#fff"/><circle cx="105" cy="30" r="7" fill="#fff"/>',
};

// whole: with legs, for a robot that can walk.
// tool: what a player holds in place of the usual thing.
const TOOLS = {
  none: '',
  racket: `<g class="tool"><path d="M10 34L26 8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="-6" rx="12" ry="16" transform="rotate(30 32 -6)" fill="#fff" fill-opacity=".35" stroke="#ffd968" stroke-width="4"/></g>`,
  paddle: '<g class="tool"><path d="M12 32l8-9" stroke="#d79a69" stroke-width="7" stroke-linecap="round"/><circle cx="28" cy="14" r="13" fill="#ff7352"/><path d="M28 1a13 13 0 0 1 0 26 20 20 0 0 0 0-26z" fill="#d24a2c"/></g>',
};
export const toneOf = (id) => LOOKS[id][0][0];
export function robot(id, whole = false, tool = '') {
  const [[base, shade], eyes] = LOOKS[id];
  const antenna = HATS[id] && !ANTENNA.includes(id) ? '' : `<path d="M60 24V12" stroke="${shade}" stroke-width="5"/><circle cx="60" cy="10" r="6" fill="${base}"/>`;
  return `<svg viewBox="0 0 120 ${whole ? 152 : 120}" aria-hidden="true">${antenna}${whole ? `<g class="leg"><path d="M42 116h12v28H42z" fill="${shade}"/><path d="M36 142h20v10H36z" fill="${INK}"/></g><g class="leg two"><path d="M66 116h12v28H66z" fill="${shade}"/><path d="M64 142h20v10H64z" fill="${INK}"/></g>` : ''}
    <rect x="50" y="74" width="20" height="14" fill="${shade}"/><path d="M26 120v-14a20 20 0 0 1 20-20h28a20 20 0 0 1 20 20v14z" fill="${base}"/><path d="M72 86h2a20 20 0 0 1 20 20v14H78c4-14 1-26-6-34z" fill="${shade}"/>
    <rect x="13" y="42" width="12" height="20" rx="5" fill="${shade}"/><rect x="95" y="42" width="12" height="20" rx="5" fill="${shade}"/>
    <rect x="20" y="22" width="80" height="58" rx="19" fill="${base}"/><path d="M80 22h1a19 19 0 0 1 19 19v20a19 19 0 0 1-19 19h-6c9-16 11-40 5-58z" fill="${shade}"/><path d="M27 42c0-8 5-13 13-13h20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".65"/>
    <rect x="31" y="34" width="58" height="34" rx="13" fill="${INK}"/><g class="eyes">${EYES[eyes](base)}</g>${HATS[id] || ''}
    <g transform="translate(74 76)">${tool ? TOOLS[tool] : PROPS[id]}</g></svg>`;
}
for (const place of document.querySelectorAll('[data-bot]')) place.innerHTML = robot(place.dataset.bot);
