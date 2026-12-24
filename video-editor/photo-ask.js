// The five that edit a photo by themselves, and everything each of them can do. The server offers this list to the AI that sees the picture;
// the browser checks every step again and carries it out on the device. Pure, so both sides can use it.
export const HELPERS = [
  { id: 'light', name: 'Liwanag', face: 'editor', about: 'Liwanag, dilim at contrast' },
  { id: 'colour', name: 'Kulay', face: 'music', about: 'Kulay, filter at init' },
  { id: 'touch', name: 'Retoke', face: 'revise', about: 'Nagbubura, nagpapakinis, nagpapalinaw' },
  { id: 'back', name: 'Likod', face: 'posting', about: 'Nagpapalit o nagpapalabo ng likod' },
  { id: 'design', name: 'Disenyo', face: 'edit', about: 'Crop, text, border at epekto' },
];
export const FILTER_IDS = ['none', 'vivid', 'cinema', 'warm', 'cool', 'mono', 'noir', 'sepia', 'faded', 'dream', 'sunset', 'night', 'punch', 'golden', 'kodak', 'fuji', 'polar', 'matte', 'bleach', 'pastel', 'coffee', 'food', 'skin', 'drama', 'summer', 'winter', 'clean', 'silver'];
export const ART = ['watercolor', 'oilpaint', 'pencil', 'ink', 'charcoal', 'cel', 'comicdots', 'chalk', 'papercut', 'marble', 'cyberpunk', 'vaporwave', 'golden', 'bluehour', 'autumn', 'snowland', 'daynight', 'technicolor', 'bokehlens', 'orton', 'treeshade', 'windowlight', 'droplets', 'crt', 'shatter', 'pagecurl', 'cracks', 'filmburn'];
export const WORD_STYLES = ['plain', 'thumbnail', 'comic', 'label', 'neon', 'gold', 'handwriting', 'hollow', 'paper', 'candy', 'retro', 'pixel'];
const box = true;
// min and max belong to number; list to text; box: needs a place on the picture.
export const PHOTO_ACTIONS = {
  light: { bot: 'light', name: 'liwanag', min: 60, max: 145, usual: 100, help: 'brightness, 100 is as it is' },
  contrast: { bot: 'light', name: 'contrast', min: 70, max: 150, usual: 100, help: '100 is as it is' },
  shade: { bot: 'light', name: 'madidilim na bahagi', min: -80, max: 80, usual: 0, help: 'dark parts, above 0 opens them' },
  shine: { bot: 'light', name: 'maliliwanag na bahagi', min: -80, max: 80, usual: 0, help: 'bright parts, below 0 brings back a white sky' },
  haze: { bot: 'light', name: 'linaw ng hangin', min: -60, max: 60, usual: 0, help: 'below 0 removes haze, above 0 adds soft mist' },
  color: { bot: 'colour', name: 'tingkad', min: 0, max: 190, usual: 100, help: 'strength of all colours, 100 is as it is, 0 is black and white' },
  vivid: { bot: 'colour', name: 'buhay ng kulay', min: -80, max: 80, usual: 0, help: 'strength of the weak colours only, keeps skin natural' },
  warm: { bot: 'colour', name: 'init ng kulay', min: -60, max: 60, usual: 0, help: 'above 0 warmer, below 0 cooler' },
  tint: { bot: 'colour', name: 'berde o rosas', min: -50, max: 50, usual: 0, help: 'below 0 greener, above 0 pinker' },
  filter: { bot: 'colour', name: 'filter', list: FILTER_IDS, min: 20, max: 100, usual: 70, help: 'a colour filter; number is its strength' },
  tone: { bot: 'colour', name: 'kulay ng dilim at liwanag', list: ['teal', 'gold', 'cold', 'film', 'old', 'neon', 'wood', 'rose'], min: 20, max: 100, usual: 50, help: 'colours the dark and the bright parts; number is its strength' },
  hue: { bot: 'colour', name: 'isang kulay', list: ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'pink'], min: -100, max: 80, usual: 30, help: 'strength of one colour only' },
  erase: { bot: 'touch', name: 'bura', box, help: 'removes a small unwanted thing, box tight around it: a pimple, a stain, litter, a small sign, a person far away' },
  smooth: { bot: 'touch', name: 'pakinis', box, min: 20, max: 80, usual: 45, help: 'softens skin or cloth; for a face the box is only the skin, without the hair' },
  brighten: { bot: 'touch', name: 'paliwanag ng bahagi', box, min: 20, max: 80, usual: 45, help: 'makes one place brighter, such as a dark face' },
  darken: { bot: 'touch', name: 'padilim ng bahagi', box, min: 20, max: 80, usual: 45, help: 'makes one place darker' },
  whiten: { bot: 'touch', name: 'pamputi', box, min: 20, max: 80, usual: 45, help: 'whitens teeth or a yellowed white cloth' },
  enliven: { bot: 'touch', name: 'buhay ng bahagi', box, min: 20, max: 80, usual: 45, help: 'stronger colours in one place, such as food or a product' },
  blur: { bot: 'touch', name: 'palabo ng bahagi', box, min: 20, max: 100, usual: 70, help: 'blurs one place' },
  redeye: { bot: 'touch', name: 'red-eye', box, help: 'takes the red out of one eye' },
  hide: { bot: 'touch', name: 'takip', box, help: 'covers a private thing with a mosaic: a plate, a number, an address, a face when asked' },
  sharp: { bot: 'touch', name: 'talas', min: 0, max: 70, usual: 0, help: 'sharpness of everything' },
  clean: { bot: 'touch', name: 'linis ng butil', min: 0, max: 70, usual: 0, help: 'removes noise' },
  background: { bot: 'back', name: 'likod', list: ['blur', 'gray', 'dark', 'white', 'color', 'clear', 'studio', 'blackroom', 'beach', 'sunset', 'mountains', 'woods', 'rice', 'night', 'bokeh', 'office', 'library', 'space', 'flow'], help: 'changes what is behind the main person or thing: the same background blurred, gray or dark; plain white; one colour (in color); clear is transparent; the others are drawn places' },
  crop: { bot: 'design', name: 'crop', list: ['1:1', '4:5', '9:16', '16:9', '3:4', '4:3', '3:2', '2:3', 'free'], box, help: 'cuts to this shape; box is what must stay in it. free cuts exactly to the box' },
  straighten: { bot: 'design', name: 'tuwid', min: -12, max: 12, usual: 0, help: 'turns a leaning horizon straight, in degrees, above 0 is clockwise' },
  write: { bot: 'design', name: 'text', box, words: true, style: WORD_STYLES, min: 5, max: 22, usual: 11, help: 'words on the picture inside an empty box, never over a face; number is the height of the letters; style is the look' },
  border: { bot: 'design', name: 'border', list: ['white', 'blackline', 'thin', 'twice', 'gold', 'wood', 'neonpink', 'rainbowline', 'lights', 'flowers', 'vines', 'tape', 'stamp', 'comicbox', 'brush', 'torn', 'ticket', 'flags'], help: 'a frame around it' },
  effect: { bot: 'design', name: 'epekto', list: ['light', 'grain', 'snow', 'rain', 'bokeh', 'confetti', 'speed', 'hearts', 'stars', 'petals', 'leaves', 'fireflies', 'embers', 'dust', 'sparks', 'balloons', 'fog', 'leak', 'rays', 'flare', 'glow', 'rainbow', 'oldfilm', 'polaroid', 'tilt', 'sketch', 'poster', 'halftone', 'butterflies', 'aurora'], help: 'something drawn over the picture' },
  art: { bot: 'design', name: 'istilo', list: ART, min: 20, max: 100, usual: 85, help: 'turns the whole photo into this style, light or paper; only when the wish asks for such a look. cel is a cartoon, daynight makes it night, bokehlens blurs around the middle' },
  edge: { bot: 'design', name: 'madilim na gilid', min: 0, max: 60, usual: 0, help: 'dark corners' },
  grain: { bot: 'design', name: 'butil ng film', min: 0, max: 60, usual: 0, help: 'film grain' },
  spotlight: { bot: 'design', name: 'spotlight', box, min: 20, max: 80, usual: 45, help: 'darkens everything except the box' },
};
const COLOR = /^#[0-9a-f]{6}$/i;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const area = ([a, b, c, d]) => ((c - a) * (d - b)) / 1e4; // 1 is the whole picture
// Boxes arrive as 0 to 1000 and are kept as percentages: [left, top, right, bottom].
function boxOf(value) {
  if (!Array.isArray(value) || value.length !== 4 || !value.every((v) => Number.isFinite(Number(v)))) return null;
  const [a, b, c, d] = value.map((v) => clamp(Number(v), 0, 1000) / 10);
  const out = [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
  return out[2] - out[0] < 0.4 || out[3] - out[1] < 0.4 ? null : out;
}
const ONCE = new Set(['light', 'contrast', 'shade', 'shine', 'haze', 'color', 'vivid', 'warm', 'tint', 'filter', 'tone', 'sharp', 'clean', 'background', 'crop', 'straighten', 'border', 'effect', 'art', 'edge', 'grain', 'spotlight']);
export const MOST_STEPS = 16;
export const ERASE_MOST = 0.035; // a box is a rough shape: a larger one would take good parts with it
export const tooLarge = (steps) => (Array.isArray(steps) ? steps : []).some((s) => s?.do === 'erase' && boxOf(s.box) && area(boxOf(s.box)) > ERASE_MOST);
// Only the steps that can be done: [{ do, text, number, color, style, box }].
export function checkSteps(steps) {
  const seen = new Set();
  return (Array.isArray(steps) ? steps : []).flatMap((s) => {
    const kind = Object.hasOwn(PHOTO_ACTIONS, s?.do) && PHOTO_ACTIONS[s.do];
    if (!kind || (ONCE.has(s.do) && seen.has(s.do))) return [];
    const text = typeof s.text === 'string' ? s.text.trim().slice(0, 120) : '';
    if ((kind.list && !kind.list.includes(text)) || (kind.words && !text)) return [];
    const place = kind.box ? boxOf(s.box) : null;
    if (kind.box && !place && s.do !== 'crop' && s.do !== 'write') return [];
    if (s.do === 'crop' && text === 'free' && (!place || area(place) < 0.04)) return [];
    if (s.do === 'erase' && area(place) > ERASE_MOST) return [];
    if (s.do === 'redeye' && area(place) > 0.03) return [];
    const number = kind.max === undefined ? 0 : clamp(Math.round(Number.isFinite(Number(s.number)) && s.number !== '' && s.number !== null && !(Number(s.number) === 0 && kind.min > 0) ? Number(s.number) : kind.usual), kind.min, kind.max);
    if (kind.max !== undefined && !kind.box && !kind.list && number === kind.usual) return []; // changes nothing
    seen.add(s.do);
    return [{ do: s.do, text, number, color: COLOR.test(s.color) ? s.color.toLowerCase() : '', style: kind.style?.includes(s.style) ? s.style : '', box: place }];
  }).slice(0, MOST_STEPS);
}
const PLACES = { blur: 'pinalabo', gray: 'itim at puti', dark: 'pinadilim', white: 'puti', color: 'isang kulay', clear: 'inalis', studio: 'studio na puti', blackroom: 'madilim na studio', beach: 'dalampasigan', sunset: 'takipsilim', mountains: 'kabundukan', woods: 'gubat', rice: 'palayan', night: 'lungsod sa gabi', bokeh: 'malambot na ilaw', office: 'opisina', library: 'aklatan', space: 'kalawakan', flow: 'umaagos na kulay' };
export const botOf = (step) => PHOTO_ACTIONS[step.do].bot;
// What a bot did, in a few words.
export function tell(step) {
  const { name, min, usual, list } = PHOTO_ACTIONS[step.do];
  if (step.do === 'write') return `text "${step.text}"`;
  if (step.do === 'background') return `likod: ${PLACES[step.text]}`;
  if (list) return `${name}: ${step.text}`;
  if (step.box || min === undefined) return name;
  const by = step.number - usual;
  return `${name} ${by > 0 ? '+' : ''}${by}`;
}
