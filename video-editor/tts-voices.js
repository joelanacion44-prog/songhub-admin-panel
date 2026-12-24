// The voices of Google AI Studio and the ways to read, as plain words for the pages and the server. [id, name, who, how it sounds]
export const TTS_VOICES = [
  ['kore', 'Kore', 'babae', 'matatag'],
  ['leda', 'Leda', 'babae', 'bata ang dating'],
  ['zephyr', 'Zephyr', 'babae', 'maliwanag'],
  ['aoede', 'Aoede', 'babae', 'magaan'],
  ['callirrhoe', 'Callirrhoe', 'babae', 'relaks'],
  ['autonoe', 'Autonoe', 'babae', 'masigla'],
  ['despina', 'Despina', 'babae', 'makinis'],
  ['erinome', 'Erinome', 'babae', 'malinaw'],
  ['laomedeia', 'Laomedeia', 'babae', 'masaya'],
  ['achernar', 'Achernar', 'babae', 'malambot'],
  ['gacrux', 'Gacrux', 'babae', 'may edad'],
  ['pulcherrima', 'Pulcherrima', 'babae', 'diretso'],
  ['vindemiatrix', 'Vindemiatrix', 'babae', 'mahinahon'],
  ['sulafat', 'Sulafat', 'babae', 'mainit'],
  ['puck', 'Puck', 'lalaki', 'masigla'],
  ['orus', 'Orus', 'lalaki', 'matatag'],
  ['charon', 'Charon', 'lalaki', 'tagapagbalita'],
  ['fenrir', 'Fenrir', 'lalaki', 'sabik'],
  ['enceladus', 'Enceladus', 'lalaki', 'pabulong'],
  ['iapetus', 'Iapetus', 'lalaki', 'malinaw'],
  ['umbriel', 'Umbriel', 'lalaki', 'relaks'],
  ['algieba', 'Algieba', 'lalaki', 'makinis'],
  ['algenib', 'Algenib', 'lalaki', 'garalgal'],
  ['rasalgethi', 'Rasalgethi', 'lalaki', 'paliwanag'],
  ['alnilam', 'Alnilam', 'lalaki', 'matigas'],
  ['schedar', 'Schedar', 'lalaki', 'pantay'],
  ['achird', 'Achird', 'lalaki', 'palakaibigan'],
  ['zubenelgenubi', 'Zubenelgenubi', 'lalaki', 'kaswal'],
  ['sadachbia', 'Sadachbia', 'lalaki', 'buhay na buhay'],
  ['sadaltager', 'Sadaltager', 'lalaki', 'maalam'],
];
export const voiceLabel = ([, name, who, how]) => `${name}, ${who}, ${how}`;
export const TTS_CHOICES = TTS_VOICES.map((v) => [v[0], voiceLabel(v)]);
// How it is read: [id, name, the order to the voice in Filipino, in English].
export const TTS_MOODS = [
  ['', 'Natural, nagkukuwento', '', ''],
  ['matigas', 'Matigas at diretso', 'matigas, seryoso at diretso, madiin ang bawat salita', 'firm, serious and direct, every word clear'],
  ['masaya', 'Masaya at masigla', 'masaya, masigla at nakangiti', 'happy, lively and smiling'],
  ['malungkot', 'Malungkot', 'malungkot at mabagal, parang may pinipigilang luha', 'sad and slow, holding back tears'],
  ['kilabot', 'Nakakakilabot', 'mahina, mabagal at nakakakilabot', 'low, slow and chilling'],
  ['balita', 'Tagapagbalita', 'propesyonal na tagapagbalita sa telebisyon', 'a professional television newsreader'],
  ['guro', 'Mahinahong guro', 'mahinahon at malinaw na guro', 'a calm and clear teacher'],
  ['benta', 'Pang-benta', 'sabik at nakakaengganyong nag-aalok ng produkto', 'an excited, engaging seller'],
  ['bulong', 'Pabulong', 'pabulong at malapit sa mikropono', 'whispering close to the microphone'],
];
export const orderFor = (mood, english) => TTS_MOODS.find(([id]) => id === mood)?.[english ? 3 : 2] || '';
