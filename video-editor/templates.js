// One tap sets the captions, colours, effect, transition, progress bar and music that go together.
// style: caption design and colour set from styles.js. tones: brightness, contrast, saturation.
export const TEMPLATES = [
  { id: 'viral', name: 'Viral', about: 'Malalaking salita, mabilis', style: 'single-0', filter: 'vivid', transition: 'flash', seconds: 0.3, bar: 'bottom', music: 'hiphop-0' },
  { id: 'vlog', name: 'Vlog', about: 'Maliwanag at masaya', style: 'jump-18', filter: 'none', tones: [106, 102, 115], transition: 'slide', seconds: 0.4, music: 'masaya-0' },
  { id: 'cinema', name: 'Pang-sine', about: 'Seryoso, may itim na guhit', style: 'cinema-9', filter: 'cinema', effect: 'cinema', transition: 'fade', seconds: 0.8, music: 'epic-0' },
  { id: 'horror', name: 'Katatakutan', about: 'Madilim at nakakakaba', style: 'type-2', filter: 'night', effect: 'grain', transition: 'fade', seconds: 0.6, music: 'suspense-0' },
  { id: 'news', name: 'Balita', about: 'Malinaw na bar ng text', style: 'news-23', filter: 'none', transition: 'pushUp', seconds: 0.4, bar: 'top', music: 'suspense-2' },
  { id: 'retro', name: 'Retro', about: 'Lumang TV at kupas na kulay', style: 'retro-4', filter: 'sunset', effect: 'scan', transition: 'pushRight', seconds: 0.4, music: 'sayaw-1' },
  { id: 'love', name: 'Hugot', about: 'Malambot at malungkot', style: 'soft-5', filter: 'dream', effect: 'light', transition: 'dissolve', seconds: 0.8, music: 'malungkot-0' },
  { id: 'shop', name: 'Benta', about: 'Para sa produkto', style: 'sticker-2', filter: 'punch', transition: 'coverUp', seconds: 0.4, bar: 'bottom', music: 'masaya-2' },
  { id: 'story', name: 'Kuwento', about: 'Simple, madaling basahin', style: 'box-0', filter: 'warm', effect: 'vignette', transition: 'dissolve', seconds: 0.6, music: 'kuwento-0' },
  { id: 'funny', name: 'Katatawanan', about: 'Komiks na text', style: 'comic-0', filter: 'vivid', transition: 'coverLeft', seconds: 0.3, music: 'nakakatawa-0' },
];

// Split screens. main is where the timeline shows and cells hold the added files: [x, y, width, height] in percent.
export const LAYOUTS = [
  { id: 'updown', name: 'Taas at baba', main: [0, 0, 100, 50], cells: [[0, 50, 100, 50]] },
  { id: 'sides', name: 'Magkatabi', main: [0, 0, 50, 100], cells: [[50, 0, 50, 100]] },
  { id: 'three', name: 'Tatlong hati', main: [0, 0, 100, 33.4], cells: [[0, 33.4, 100, 33.3], [0, 66.7, 100, 33.3]] },
  { id: 'four', name: 'Apat na kahon', main: [0, 0, 50, 50], cells: [[50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]] },
];
