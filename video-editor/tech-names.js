// The names of what the high tech tools can do. Only words, so that the nodes and the server can read them too.
export const TIME_EFFECTS = {
  bakas: ['Bakas ng galaw', 'May naiiwang anino ang bawat galaw'],
  ilaw: ['Guhit ng ilaw', 'Nananatili ang liwanag, parang long exposure'],
  hiwaoras: ['Baluktot na oras', 'Bawat hanay ng larawan ay galing sa ibang sandali'],
  kulayoras: ['Kulay na nahuhuli', 'Pula, berde at asul na magkakasunod'],
  galawlang: ['Gumagalaw lang ang may kulay', 'Itim at puti ang lahat ng nakatigil'],
  kopya: ['Mga kopya ng sarili', 'Naiiwan ang kopya ng tao sa dinaanan niya'],
};
export const DEPTH_MOVES = { ikot: ['Ikot sa paligid', 'Umiikot ang kamera sa tao'], palapit: ['Palapit na may lalim', 'Mas mabilis lumapit ang tao kaysa sa likod'], vertigo: ['Vertigo', 'Lumalapit ang tao, lumalayo ang likod'], lutang: ['Lutang', 'Banayad na galaw, parang buhay na litrato'] };
export const SOUND_LOOKS = { bars: 'Mga bar', salamin: 'Bar na may salamin', alon: 'Alon', bilog: 'Bilog na tumitibok', tuldok: 'Mga tuldok na sumasabog' };
export const SOUND_COLOURS = { neon: ['#23f0c7', '#7c5cff', '#ff4fa3'], ginto: ['#fff1b0', '#ffc93b', '#ff8a1f'], apoy: ['#ffe14a', '#ff7a1a', '#ff2a4a'], yelo: ['#e8fbff', '#6fd3ff', '#3f7dff'], puti: ['#ffffff', '#ffffff', '#ffffff'] };
export const COLOUR_NAMES = { neon: 'Neon', kendi: 'Kendi', tsokolate: 'Tsokolate', lava: 'Lava', holo: 'Hologram', dyamante: 'Dyamante', lobo: 'Lobo', kahoy: 'Kahoy', akin: 'Sarili kong kulay', ginto: 'Ginto', apoy: 'Apoy', yelo: 'Yelo', puti: 'Puti' };
export const TITLE_LOOKS = { ginto: 'Ginto', pilak: 'Pilak', pula: 'Pulang komiks', yelo: 'Yelo', bato: 'Bato', neon: 'Neon' };
export const TITLE_MOVES = { baliktad: 'Bumabaligtad na letra', bagsak: 'Bumabagsak na letra', lapit: 'Mula sa malayo', ikot: 'Umiikot sa paligid', alon: 'Umaalon', talbog: 'Tumatalbog', sulat: 'Isa-isang lumilitaw' };
export const WAYS = { full: 'Buong screen', top: 'Kalahati sa itaas, ikaw sa ibaba', bottom: 'Kalahati sa ibaba, ikaw sa itaas', circle: 'Bilog sa sulok', clip: 'Bagong clip sa timeline' };
export const names = (list) => Object.entries(list).map(([id, n]) => [id, Array.isArray(n) ? n[0] : n]);
export const STRENGTH = [['0.3', 'Mahina'], ['0.6', 'Katamtaman'], ['1', 'Malakas']];
export const SCENE_STYLES = [['piksel', '3D piksel'], ['bloke', '3D bloke'], ['roblox', 'Roblox na istilo'], ['komiks', 'Komiks na kuwento'], ['cine', 'Cine: guhit na parang pelikula'], ['craft', 'Craft: ginupit na papel'], ['stick', 'Stickman: itim na guhit, malambot na kulay']];
