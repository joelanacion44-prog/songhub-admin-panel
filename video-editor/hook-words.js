// The words that close the 3s hook. Pure: also the list of nodes needs them.
// How the hook closes: words that leave something open. Each in Tagalog and in English.
export const WAYS = { auto: 'Kusa, ayon sa kuwento', tanong: 'Tanong: bakit kaya?', babala: 'Babala: huwag kang kukurap', sikreto: 'Sikreto: walang nakakaalam', hamon: 'Hamon: kaya mo bang hulaan?', dulo: 'Abangan: panoorin hanggang dulo' };
const SAID = { tanong: ['BAKIT KAYA?', 'BUT WHY?'], babala: ['HUWAG KANG KUKURAP', 'DON\'T BLINK'], sikreto: ['WALANG NAKAKAALAM', 'NOBODY KNEW'], hamon: ['KAYA MO BANG HULAAN?', 'CAN YOU GUESS?'], dulo: ['ABANGAN ANG DULO', 'WAIT FOR THE END'] };
export function wayFor(said) {
  const s = String(said || '').toLowerCase();
  if (/\b(multo|aswang|dilim|madilim|dugo|sigaw|takot|natakot|kumakatok|ghost|dark|blood|scream|scared|knock\w*|monster|halimaw)\b/.test(s)) return 'babala';
  if (/\b(lihim|sikreto|nakatago|nagtago|nawawala|misteryo|secret|hidden|lost|mystery|missing|map|mapa|treasure|kayamanan)\b/.test(s)) return 'sikreto';
  if (/\b(pinagtawanan|tumawa|kinutya|akala|laughed|mocked|thought)\b/.test(s)) return 'dulo'; if (/\b(paano|hulaan|how|guess)\b|\d{3,}/.test(s)) return 'hamon'; return 'tanong';
}
export const teaseOf = (way, said, english) => SAID[Object.hasOwn(SAID, way) ? way : wayFor(said)][english ? 1 : 0];
