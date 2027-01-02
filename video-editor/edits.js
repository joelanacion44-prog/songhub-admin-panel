// The editing styles as plain numbers, for the pages and the server. style-edit.js puts them on a video.
// gaps: [shortest silence that goes, breath that stays] in seconds. words: how many in one caption, y: where. grade: more or less of each. hit: the sound on the cuts.
import { designs, palettes } from './styles.js';

export const EDITS = {
  piksel: { name: '3D piksel na kuwento', about: 'Kuha mula sa itaas at sa lupa, matingkad na araw, isang malaking salita', gaps: [0.45, 0.1], camera: 'shots', join: ['none', 0.2], caption: ['isa', 'Puti'], words: 1, y: 69, size: 10, grade: { contrast: 8, color: 12 }, effect: 'none', music: 'nakakatawa', level: 9, hit: 'Swoosh', loud: 16 },
  bloke: { name: '3D bloke na kuwento', about: 'Lumilipad na kamera, diretsong putol, isang salita lang sa bawat caption', gaps: [0.45, 0.1], camera: 'shots', join: ['none', 0.2], caption: ['isa', 'Puti'], words: 1, y: 69, size: 7, grade: { contrast: 6, color: 8 }, effect: 'none', music: 'epic', level: 9, hit: 'Swoosh', loud: 15 },
  komiks: { name: 'Komiks na kuwento', about: 'Bagong tingin kada 1.5 segundo: malawak, malapit, mukha. Komiks na captions, 2 salita', gaps: [0.45, 0.1], camera: 'shots', join: ['none', 0.2], caption: ['komiks', 'Puti'], words: 2, y: 66, size: 11, grade: { contrast: 8, color: 6 }, effect: 'none', music: 'suspense', level: 9, hit: 'Swoosh', loud: 16 },
  jarvis: { name: 'Kuwentista (Jarvis)', about: 'Gumagalaw na kamera sa bawat salita, mabilis na halo ng eksena, malaking captions', camera: 'story', join: ['dissolve', 0.2], caption: ['classic', 'Puti'], words: 3, y: 70, size: 9, grade: { warm: 8, contrast: 6, color: 6 }, effect: 'none', music: 'kuwento', level: 12, hit: 'Whoosh', loud: 22 },
  podcast: { name: 'Podcast', about: 'Walang patlang, palit ng lapit sa bawat pangungusap, malinis na captions', gaps: [0.6, 0.14], camera: 'talk', join: ['none', 0.5], caption: ['karaoke', 'Berde'], words: 5, y: 80, size: 7, grade: { contrast: 5, warm: 4 }, effect: 'none', music: 'chill', level: 7, hit: '', loud: 0, bar: 'bottom' },
  vlog: { name: 'Vlogger', about: 'Maliwanag, mabilis ang hiwa, may lapit sa malalakas na salita', gaps: [0.4, 0.08], camera: 'bounce', join: ['slide', 0.3], caption: ['jump', 'Mangga'], words: 4, y: 76, size: 8, grade: { light: 6, color: 12, warm: 6 }, effect: 'none', music: 'masaya', level: 14, hit: 'Pop', loud: 32 },
  balita: { name: 'Balita', about: 'Diretso at seryoso, may bar ang captions', gaps: [0.7, 0.18], camera: 'calm', join: ['dissolve', 0.3], caption: ['news', 'Puti'], words: 5, y: 80, size: 7, grade: { contrast: 8 }, effect: 'none', music: 'suspense', level: 8, hit: 'Swoosh', loud: 24 },
  guro: { name: 'Tutorial', about: 'Malinaw at dahan-dahan, may progress bar', gaps: [0.7, 0.2], camera: 'calm', join: ['slide', 0.3], caption: ['box', 'Asul'], words: 5, y: 80, size: 7, grade: { light: 4, contrast: 4 }, effect: 'none', music: 'chill', level: 9, hit: 'Click', loud: 30, bar: 'top' },
  hype: { name: 'Mabilis na TikTok', about: 'Walang hinga, suntok ng zoom, isang malaking salita', gaps: [0.3, 0.05], camera: 'punch', join: ['none', 0.2], caption: ['single', 'Dilaw'], words: 2, y: 62, size: 10, grade: { contrast: 10, color: 14 }, effect: 'none', music: 'hiphop', level: 16, hit: 'Whoosh', loud: 36, bar: 'bottom' },
  drama: { name: 'Drama', about: 'Dahan-dahang palapit, kulay ng pelikula, itim na guhit', camera: 'slow', join: ['dissolve', 0.35], caption: ['soft', 'Ginto'], words: 5, y: 78, size: 7, grade: { contrast: 8, color: -14, warm: 6 }, effect: 'cinema', music: 'malungkot', level: 14, hit: '', loud: 0 },
  pinoy: { name: 'Pinoy drama (parang sine)', about: 'Diretsong hiwa, isang malaking puting salita, mainit na kulay, mahinang musika. Boses ang bida', camera: 'none', join: ['none', 0.2], caption: ['isa', 'Puti'], exact: 'sine-24', words: 1, y: 72, size: 9, grade: { contrast: 8, warm: 8 }, effect: 'none', music: 'malungkot', level: 6, hit: '', loud: 0 },
  kdrama: { name: 'Korean drama', about: 'Malambot na liwanag, dahan-dahang kamera, mahinhing captions', camera: 'slow', join: ['dissolve', 0.6], caption: ['soft', 'Puti'], exact: 'cinema-24', words: 5, y: 80, size: 7, grade: { light: 5, contrast: -4, color: -4, warm: 4 }, effect: 'none', music: 'relax', level: 13, hit: '', loud: 0 },
  hyper: { name: 'Hyperrealistic Drama', about: 'Parang sine: malalim na kulay, itim na guhit, tahimik na hiwa', camera: 'calm', join: ['dissolve', 0.25], caption: ['classic', 'Puti'], exact: 'clean-24', words: 5, y: 78, size: 6, grade: { contrast: 14, color: -10 }, effect: 'cinema', music: 'suspense', level: 12, hit: '', loud: 0 },
  animal: { name: 'AI Animal Drama', about: 'Matingkad, gumagalaw sa bawat linya, malaking captions', gaps: [0.6, 0.12], camera: 'story', join: ['dissolve', 0.25], caption: ['jump', 'Mangga'], words: 3, y: 72, size: 9, grade: { light: 4, color: 14, warm: 8 }, effect: 'none', music: 'malungkot', level: 13, hit: 'Whoosh', loud: 18 },
  cdrama: { name: 'Chinese Short Drama', about: 'Mabilis na lapit sa mukha, biglang hiwa, dilaw na captions, boom sa bawat pasabog', gaps: [0.35, 0.06], camera: 'punch', join: ['none', 0.2], caption: ['classic', 'Dilaw'], words: 4, y: 74, size: 8, grade: { contrast: 12, color: 12, warm: 6 }, effect: 'none', music: 'epic', level: 15, hit: 'Boom', loud: 26 },
  prodoku: { name: 'Propesyonal: dokumentaryo', about: 'Mabagal na kamera, malinis na puting captions, seryosong kulay', gaps: [0.6, 0.16], camera: 'slow', join: ['dissolve', 0.35], caption: ['clean', 'Puti'], exact: 'clean-24', words: 5, y: 80, size: 6, grade: { contrast: 8, color: -10 }, effect: 'none', music: 'epic', level: 9, hit: '', loud: 0 },
  protalk: { name: 'Propesyonal: nagsasalita', about: 'Parang dalawang camera, walang patlang, malinis na captions', gaps: [0.35, 0.07], camera: 'talk', join: ['none', 0.2], caption: ['clean', 'Puti'], exact: 'clean-24', words: 4, y: 78, size: 7, grade: { contrast: 5, warm: 3 }, effect: 'none', music: 'chill', level: 7, hit: '', loud: 0 },
  proreels: { name: 'Propesyonal: Reels at Shorts', about: 'Mabilis na hiwa, tatlong salita, walang sobrang effects', gaps: [0.35, 0.07], camera: 'shots', join: ['none', 0.2], caption: ['clean', 'Puti'], exact: 'clean-24', words: 3, y: 68, size: 8, grade: { contrast: 8, color: 8 }, effect: 'none', music: 'suspense', level: 10, hit: 'Swoosh', loud: 14 },
  benta: { name: 'Pang-benta', about: 'Matitingkad, mabilis, pansin sa produkto', gaps: [0.4, 0.08], camera: 'punch', join: ['slide', 0.2], caption: ['sticker', 'Pula'], words: 3, y: 72, size: 9, grade: { light: 5, color: 18, contrast: 6 }, effect: 'none', music: 'sayaw', level: 15, hit: 'Barya', loud: 30, bar: 'bottom' },
};
// "Custom": the owner chooses every part. [name, label, choices, first one].
export const CUSTOM = [
  ['camera', 'Galaw ng kamera', [['story', 'Gumagalaw sa bawat linya'], ['shots', 'Palit-palit na kuha'], ['talk', 'Parang dalawang camera'], ['bounce', 'Mabilis na lapit'], ['punch', 'Suntok ng zoom'], ['calm', 'Kalmado'], ['slow', 'Dahan-dahang palapit'], ['none', 'Huwag galawin']], 'story'],
  ['join', 'Transition', [['none', 'Diretsong putol'], ['dissolve', 'Dissolve'], ['fade', 'Dumilim'], ['slide', 'Slide'], ['mix', 'Halo-halo']], 'dissolve'],
  ['design', 'Estilo ng captions', [['', 'Huwag baguhin'], ...designs], 'pop'],
  ['tint', 'Kulay ng captions', palettes.map(([, name]) => [name, name]), 'Dilaw'],
  ['words', 'Salita sa bawat caption', [['1', '1 salita'], ['2', '2 salita'], ['3', '3 salita'], ['4', '4 salita'], ['6', '6 salita']], '3'],
  ['size', 'Laki ng captions', [['6', 'Maliit'], ['8', 'Katamtaman'], ['10', 'Malaki'], ['12', 'Napakalaki']], '8'],
  ['spot', 'Puwesto ng captions', [['24', 'Itaas'], ['50', 'Gitna'], ['72', 'Ibaba']], '72'],
  ['look', 'Kulay ng video', [['none', 'Natural'], ['bright', 'Maliwanag'], ['vivid', 'Matingkad'], ['warm', 'Mainit'], ['cold', 'Malamig'], ['film', 'Pang-pelikula'], ['grey', 'Itim at puti']], 'vivid'],
  ['frame', 'Gilid ng video', [['none', 'Wala'], ['vignette', 'Madilim na gilid'], ['cinema', 'Itim na guhit (sine)']], 'none'],
  ['music', 'Musika', [['none', 'Huwag maglagay'], ['masaya', 'Masaya'], ['chill', 'Chill'], ['suspense', 'Suspense'], ['malungkot', 'Malungkot'], ['epic', 'Epic'], ['hiphop', 'Hip-hop'], ['sayaw', 'Sayaw'], ['relax', 'Relax'], ['nakakatawa', 'Nakakatawa'], ['kuwento', 'Kuwento']], 'masaya'],
  ['level', 'Lakas ng musika', [['6', 'Mahina'], ['12', 'Katamtaman'], ['20', 'Malakas']], '12'],
  ['hit', 'Tunog sa bawat hiwa', [['', 'Wala'], ['Whoosh', 'Whoosh'], ['Swoosh', 'Swoosh'], ['Pop', 'Pop'], ['Click', 'Click'], ['Ding', 'Ding'], ['Barya', 'Barya']], 'Whoosh'],
  ['gaps', 'Alisin ang patlang', [['', 'Huwag'], ['calm', 'Mahahaba lang'], ['fast', 'Oo, mabilis']], 'fast'],
  ['bar', 'Progress bar', [['none', 'Wala'], ['bottom', 'Sa ibaba'], ['top', 'Sa itaas']], 'none'],
];
const LOOKS = { none: {}, bright: { light: 9, color: 4 }, vivid: { color: 20, contrast: 8 }, warm: { warm: 16, color: 6 }, cold: { warm: -16, contrast: 4 }, film: { contrast: 12, color: -14, warm: 8 }, grey: { color: -400, contrast: 8 } };
// The choices as a style like those above. What is not known becomes the first choice.
export function customStyle(values = {}) {
  const v = Object.fromEntries(CUSTOM.map(([name, , all, first]) => [name, all.some(([id]) => id === values[name]) ? values[name] : first]));
  return { name: 'Custom', gaps: { calm: [0.7, 0.18], fast: [0.35, 0.08] }[v.gaps], camera: v.camera, join: [v.join, v.join === 'dissolve' ? 0.3 : 0.35], caption: v.design ? [v.design, v.tint] : null, exact: v.design ? `${v.design}-${palettes.find(([, name]) => name === v.tint)[0]}` : '', words: Number(v.words), y: Number(v.spot), size: Number(v.size), grade: LOOKS[v.look], effect: v.frame, music: v.music, level: Number(v.level), hit: v.hit, loud: 28, bar: v.bar };
}
export const EDIT_NAMES = [['custom', 'Custom (ikaw ang pipili)'], ...Object.entries(EDITS).map(([id, e]) => [id, e.name])];
// The last choices, shared by the Live editor and the nodes of this browser.
const KEY = 'custom-style';
export const loadCustom = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
export const saveCustom = (values) => { try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* it is only a help */ } };
