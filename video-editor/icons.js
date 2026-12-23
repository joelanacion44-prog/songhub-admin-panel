// Line icons of the nodes, 24 by 24.
const PATHS = {
  idea: 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.500 14.500c-.7.6-1 1.200-1 2h-5c0-.8-.3-1.400-1-2z',
  trend: 'M4 19h16M5 15l4-5 4 3 6-8M14.5 5H19v4.5',
  youtube: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z',
  facebook: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8H14a2 2 0 0 0-2 2v11M9.5 13h5',
  instagram: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM16.500 7.500h.01',
  tiktok: 'M13 4v11a3.500 3.500 0 1 1-3.500-3.500M13 4c.4 2.600 2.200 4.300 5 4.500',
  share: 'M12 15V4M8 7.500L12 4l4 3.500M5 12v7h14v-7',
  live: 'M4 4l6 14 2-6 6-2zM14 14l6 6M19 4v4M17 6h4',
  claude: 'M4 12h13M12 6.500l5.500 5.500-5.500 5.500M21 5v14',
  files: 'M4 6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM15 10l5-3v10l-5-3',
  script: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4',
  myvoice: 'M9 4a3 3 0 0 1 3 3v3a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM3.500 10a5.500 5.500 0 0 0 11 0M9 15.500V20M17 6.500a7 7 0 0 1 0 7M19.500 4a11 11 0 0 1 0 12',
  voice: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  toon: 'M4 5h16v14H4zM4 15l4.500-4 4 4 2.500-2 5 4M15.500 8.500h.01',
  cut: 'M6 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 8l12 9M8 16l12-9',
  captions: 'M3 6h18v12H3zM7 11h4M13 11h4M7 14.500h7M16.500 14.500h.5',
  translate: 'M4 6h9M8.500 4v2M11 6c-.8 3.500-3 6-6.500 7.500M6 9c1.200 2.200 3 3.600 5.500 4.500M12.500 20l4-9 4 9M14 17h5',
  effects: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 16v4M16.500 18h4M5 16.500v3M3.500 18h3',
  music: 'M9 18V6l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  shape: 'M7 3h7v18H7zM14 9h7v8h-7M3 7v10',
  short: 'M4 7h16v10H4zM9 4v16M15 4v16',
  clean: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4',
  brand: 'M12 3l2.600 5.600 6 .7-4.500 4.100 1.200 6-5.300-3-5.300 3 1.200-6L3.400 9.300l6-.7z',
  revise: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M13 20h7',
  thumb: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  post: 'M9 4L7 20M17 4l-2 16M4.500 9H20M4 15h15.500',
  research: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20M8 10.500h5M10.500 8v5',
  broll: 'M7 4h13v11H7zM4 8v12h13M10 12l3-3 4 4',
  sfx: 'M4 10v4h3l5 4V6L7 10zM15 9.500a4 4 0 0 1 0 5M17.500 7a7.500 7.500 0 0 1 0 10',
  ads: 'M4 10v4h3l9 5V5l-9 5zM8 14.500l1.500 5M19 10v4',
  schedule: 'M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7M12 13v3h2.500',
  comment: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  dm: 'M3 5h18v14H3zM3 6l9 7 9-7',
  analysis: 'M4 20h16M7 20v-7M12 20V6M17 20v-10',
  night: 'M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z',
  check: 'M12 3l8 3v5.500c0 5-3.500 8-8 9.500-4.500-1.500-8-4.500-8-9.500V6zM8.500 12l2.500 2.500 4.500-5',
  posting: 'M21 3L3 10.500l6.500 3 3 6.500zM21 3L9.500 13.500',
  export: 'M12 3v11M8 10.500l4 4 4-4M4 16v4h16v-4',
};
const SVG = 'http://www.w3.org/2000/svg';
export function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
