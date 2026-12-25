// 22 caption designs in 25 colour sets.
// active: how the spoken word stands out. enter: how a caption appears. line: a bar behind the text.
const DESIGNS = [
  { id: 'classic', name: 'Classic', font: 'Archivo', upper: true, outline: 0.2 },
  { id: 'pop', name: 'Pop', font: 'Archivo', upper: true, outline: 0.2, active: 'pop' },
  { id: 'pill', name: 'Pill', font: 'Archivo', upper: true, outline: 0.2, active: 'pill' },
  { id: 'box', name: 'Box', font: 'Archivo', line: 'ink' },
  { id: 'clean', name: 'Simple', font: 'Poppins', glow: 'ink' },
  { id: 'neon', name: 'Neon', font: 'Righteous', glow: 'highlight', active: 'pop' },
  { id: 'hollow', name: 'Guhit', font: 'Montserrat', upper: true, hollow: true },
  { id: 'comic', name: 'Komiks', font: 'Bangers', upper: true, outline: 0.18, steps: 1, enter: 'pop' },
  { id: 'underline', name: 'Salungguhit', font: 'Poppins', glow: 'ink', active: 'underline' },
  { id: 'marker', name: 'Marker', font: 'Permanent Marker', glow: 'ink', active: 'marker' },
  { id: 'retro', name: 'Retro', font: 'Lilita One', upper: true, outline: 0.12, steps: 4, stepColor: 'highlight' },
  { id: 'gradient', name: 'Gradient', font: 'Anton', upper: true, outline: 0.16, gradient: true },
  { id: 'news', name: 'Balita', font: 'Oswald', upper: true, line: 'highlight', text: 'ink', active: 'inverse' },
  { id: 'type', name: 'Makinilya', font: 'Special Elite', line: 'ink', enter: 'type' },
  { id: 'karaoke', name: 'Karaoke', font: 'Poppins', outline: 0.16, active: 'karaoke' },
  { id: 'single', name: 'Isa-isa', font: 'Anton', upper: true, outline: 0.16, enter: 'single', scale: 1.5 },
  { id: 'jump', name: 'Talon', font: 'Fredoka', outline: 0.18, active: 'jump' },
  { id: 'sticker', name: 'Sticker', font: 'Titan One', outline: 0.34, outlineColor: 'highlight', text: 'ink', activeText: 'color', enter: 'pop' },
  { id: 'soft', name: 'Bula', font: 'Nunito', line: 'color', text: 'ink', active: 'marker', activeText: 'ink' },
  { id: 'cinema', name: 'Sine', font: 'Playfair Display', glow: 'ink', slant: true, enter: 'fade' },
  { id: 'komiks', name: 'Komiks na pahilig', font: 'Bangers', upper: true, outline: 0.27, slant: true },
  { id: 'isa', name: 'Isang salita, simple', font: 'Archivo', outline: 0.24 },
  { id: 'sine', name: 'Pinoy drama', font: 'Luckiest Guy', upper: true, outline: 0.14 },
];

// name, text, spoken word, dark colour
const PALETTES = [
  ['Dilaw', '#ffffff', '#ffd73c', '#140a20'], ['Berde', '#ffffff', '#5dffa0', '#06180f'],
  ['Pula', '#ffffff', '#ff4d5e', '#1c0508'], ['Asul', '#ffffff', '#4db8ff', '#04121f'],
  ['Kahel', '#ffffff', '#ff9838', '#1d0d02'], ['Rosas', '#ffffff', '#ff7ac6', '#200616'],
  ['Lila', '#ffffff', '#c08bff', '#12061f'], ['Turkesa', '#ffffff', '#3ff0e0', '#031a1a'],
  ['Dayap', '#ffffff', '#c8ff3d', '#121a02'], ['Ginto', '#fff6dc', '#f0b93a', '#1e1402'],
  ['Krema', '#fff3d6', '#ff8a65', '#2a130b'], ['Yelo', '#e8f7ff', '#8fd8ff', '#0a1c33'],
  ['Kendi', '#ffe3f3', '#7df3ff', '#33104a'], ['Lava', '#fff1c4', '#ff5a1f', '#2b0500'],
  ['Gubat', '#f1ffe0', '#8ddc5a', '#0c2412'], ['Dagat', '#dffbff', '#35c9d6', '#05263a'],
  ['Takipsilim', '#ffe7cf', '#ff8fab', '#2c1140'], ['Kape', '#fbeede', '#d9a06a', '#2a1a10'],
  ['Mangga', '#fffbe0', '#ffb703', '#3a1500'], ['Ube', '#f6e9ff', '#b79cff', '#24104f'],
  ['Menta', '#f0fff8', '#8ff5cf', '#0b2b26'], ['Seresa', '#fff0f2', '#ff6f91', '#3a0217'],
  ['Kuryente', '#f3ff4a', '#4affea', '#0d0b2e'], ['Bandila', '#ffffff', '#ffce1f', '#0b2a7a'],
  ['Puti', '#ffffff', '#ffffff', '#101010'],
];

export const CATALOG = DESIGNS.flatMap((d) => PALETTES.map(([palette, color, highlight, ink], i) => ({
  ...d, design: d.id, id: `${d.id}-${i}`, name: `${d.name} ${palette}`, palette: i, color, highlight, ink, upper: Boolean(d.upper),
})));
const byId = new Map(CATALOG.map((s) => [s.id, s]));
export const designs = DESIGNS.map(({ id, name }) => [id, name]);
export const palettes = PALETTES.map(([name], i) => [String(i), name]);
// Styles saved before the catalogue existed have only a design name.
export const styleOf = (id) => byId.get(id) || byId.get(`${id}-0`) || CATALOG[0];

// Google Fonts with the weight that suits large captions.
export const FONTS = {
  Archivo: 900, Poppins: 800, Anton: 400, Bangers: 400, Montserrat: 900, 'Bebas Neue': 400, Oswald: 700, 'Luckiest Guy': 400,
  'Lilita One': 400, 'Titan One': 400, Fredoka: 700, 'Baloo 2': 800, Nunito: 900, Rubik: 900, Inter: 900, Roboto: 900,
  'Open Sans': 800, Lato: 900, Raleway: 900, 'Barlow Condensed': 800, 'League Spartan': 900, Kanit: 900, Teko: 700,
  'Alfa Slab One': 400, 'Black Ops One': 400, Bungee: 400, 'Passion One': 900, 'Russo One': 400, Righteous: 400, Orbitron: 900,
  'Permanent Marker': 400, Pacifico: 400, Lobster: 400, Caveat: 700, 'Dancing Script': 700, Satisfy: 400, 'Shadows Into Light': 400,
  'Playfair Display': 900, 'Abril Fatface': 400, Merriweather: 900, 'Special Elite': 400, 'Comic Neue': 700, Creepster: 400,
  'Press Start 2P': 400, VT323: 400,
};
export const fontOf = (family, size) => `${FONTS[family] || 400} ${size}px "${family}", "Arial Black", sans-serif`;

const sheets = new Map(); // family -> promise of its stylesheet

// Call this right before drawing: adding another font can make the browser drop one that was loaded earlier.
export async function loadFont(family) {
  if (FONTS[family] && !sheets.has(family)) {
    sheets.set(family, new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${FONTS[family]}&display=swap`;
      link.onload = link.onerror = resolve;
      document.head.append(link);
    }));
  }
  await sheets.get(family);
  await document.fonts.load(fontOf(family, 40)).catch(() => {});
}
