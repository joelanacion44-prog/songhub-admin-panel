// The bedrooms of the office: four rooms with six beds each, so everybody has an own bed. The places fit the picture art/beds-day.webp.
const ROOMS = [
  { x: 2.2, columns: [1.2, 3.2], bots: ['admin', 'seo', 'manager', 'security', 'it', 'gen'] },
  { x: 6.3, columns: [5.35, 7.3], bots: ['editor', 'export', 'edit', 'caption', 'revise', 'broll'] },
  { x: 13, columns: [11.9, 14.1], bots: ['music', 'sfx', 'translate', 'research', 'repurpose', 'analysis'] },
  { x: 18.6, columns: [17.45, 19.75], bots: ['comment', 'dm', 'ads', 'schedule', 'posting', 'night'] },
];
const HEIGHTS = [1.01, 2.53, 3.66]; // the bed in front, the lower one of the bunk and the upper one
export const LANE = 1.7; // the way between the beds

// Returns [{ name, x, beds: Map(id -> [x, y]) }], measured from the lower left corner of the floor.
export const bedrooms = () => ROOMS.map(({ x, columns, bots }, i) => ({
  name: `Kuwarto ${i + 1}`,
  x,
  beds: new Map(bots.map((id, k) => [id, [columns[k % 2], HEIGHTS[Math.floor(k / 2)]]])),
}));
// A bot in its bed, under the blanket.
export const asleep = (id) => `<span class="dozing" style="background-image:url(art/${id}-sleep.webp)"></span><i class="zz" aria-hidden="true">Zzz</i>`;
