// What a 3D person can be made of. Only words and colours, so that every page can read them. There is always clothing.
export const PARTS = {
  build: [['lalaki', 'Lalaki'], ['babae', 'Babae'], ['bata', 'Bata'], ['matanda', 'Lolo o lola']],
  body: [['payat', 'Payat'], ['sakto', 'Sakto'], ['malaki', 'Malaki']],
  skin: ['#f3cda6', '#e3ad7f', '#c98d62', '#a86f47', '#7b4c2e', '#55331f'],
  hair: [['maikli', 'Maikli'], ['patulis', 'Patulis'], ['kulot', 'Kulot'], ['mahaba', 'Mahaba'], ['nakatali', 'Nakatali'], ['bob', 'Bob'], ['wala', 'Kalbo']],
  hairColour: ['#17120f', '#3a2418', '#7a4a22', '#c98a3c', '#d9d9de', '#b3202e', '#3f6fd8', '#ff7ac0'],
  top: [['tshirt', 'T-shirt'], ['polo', 'Polo'], ['hoodie', 'Hoodie'], ['jacket', 'Jacket'], ['suit', 'Amerikana'], ['barong', 'Barong'], ['jersey', 'Jersey'], ['bestida', 'Bestida'], ['bayani', 'Superhero']],
  bottom: [['pantalon', 'Pantalon'], ['shorts', 'Shorts'], ['palda', 'Palda'], ['jogger', 'Jogger']],
  colour: ['#e23b3b', '#ff8a2b', '#ffd23f', '#2fae66', '#2f7fd0', '#7c56c4', '#ff80c0', '#ffffff', '#8a93a5', '#1d2433'],
  extra: [['wala', 'Wala'], ['cap', 'Cap'], ['salakot', 'Salakot'], ['korona', 'Korona'], ['salamin', 'Salamin'], ['shades', 'Shades'], ['headphones', 'Headphones'], ['bag', 'Backpack']],
  mood: [['masaya', 'Masaya'], ['seryoso', 'Seryoso'], ['gulat', 'Gulat'], ['malungkot', 'Malungkot'], ['galit', 'Galit']],
};
export const ACTS = [['tayo', 'Nakatayo'], ['kaway', 'Kumakaway'], ['salita', 'Nagsasalita'], ['lakad', 'Naglalakad'], ['takbo', 'Tumatakbo'], ['sayaw', 'Sumasayaw'], ['talon', 'Tumatalon'], ['palakpak', 'Pumapalakpak'], ['turo', 'Nagtuturo'], ['isip', 'Nag-iisip'], ['tagumpay', 'Nanalo'], ['lipad', 'Lumilipad']];
export const MAN = { build: 'lalaki', body: 'sakto', skin: '#c98d62', hair: 'maikli', hairColour: '#17120f', top: 'tshirt', topColour: '#2f7fd0', bottom: 'pantalon', bottomColour: '#1d2433', extra: 'wala', mood: 'masaya', act: 'kaway' };
export const chanceMan = () => { const one = (l) => { const v = l[Math.floor(Math.random() * l.length)]; return Array.isArray(v) ? v[0] : v; }; const build = one(PARTS.build); const top = one(PARTS.top.filter(([id]) => build === 'babae' || id !== 'bestida')); return { build, body: one(PARTS.body), skin: one(PARTS.skin), hair: one(PARTS.hair.filter(([id]) => build !== 'babae' || id !== 'wala')), hairColour: build === 'matanda' ? '#d9d9de' : one(PARTS.hairColour.slice(0, 5)), top, topColour: one(PARTS.colour), bottom: one(PARTS.bottom.filter(([id]) => build === 'babae' || id !== 'palda')), bottomColour: one(PARTS.colour), extra: one(PARTS.extra), mood: one(PARTS.mood), act: one(ACTS) }; };
export const THINGS = [['puso', 'Puso'], ['bituin', 'Bituin'], ['barya', 'Barya'], ['regalo', 'Regalo'], ['lobo', 'Lobo'], ['korona', 'Korona'], ['rocket', 'Rocket'], ['tropeo', 'Tropeo'], ['diyamante', 'Diyamante'], ['kidlat', 'Kidlat'], ['bola', 'Bola'], ['kubo', 'Cube na may larawan ko']];
export const MOVES = [['ikot', 'Umiikot'], ['talbog', 'Tumatalbog'], ['lutang', 'Lumulutang'], ['lapit', 'Palapit sa iyo'], ['ulan', 'Umuulan ng marami'], ['paikot', 'Paikot sa gitna']];
