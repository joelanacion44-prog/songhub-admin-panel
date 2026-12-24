// The voices of Google AI Studio and the ways to read, as plain words for the pages and the server. [id, name, who, how it sounds]
export const TTS_VOICES = [
  ['kore', 'Kore', 'matatag'],
  ['leda', 'Leda', 'bata ang dating'],
  ['zephyr', 'Zephyr', 'maliwanag'],
  ['aoede', 'Aoede', 'magaan'],
  ['callirrhoe', 'Callirrhoe', 'relaks'],
  ['autonoe', 'Autonoe', 'masigla'],
  ['despina', 'Despina', 'makinis'],
  ['erinome', 'Erinome', 'malinaw'],
  ['laomedeia', 'Laomedeia', 'masaya'],
  ['achernar', 'Achernar', 'malambot'],
  ['gacrux', 'Gacrux', 'may edad'],
  ['pulcherrima', 'Pulcherrima', 'diretso'],
  ['vindemiatrix', 'Vindemiatrix', 'mahinahon'],
  ['sulafat', 'Sulafat', 'mainit'],
  ['puck', 'Puck', 'masigla'],
  ['orus', 'Orus', 'matatag'],
  ['charon', 'Charon', 'tagapagbalita'],
  ['fenrir', 'Fenrir', 'sabik'],
  ['enceladus', 'Enceladus', 'pabulong'],
  ['iapetus', 'Iapetus', 'malinaw'],
  ['umbriel', 'Umbriel', 'relaks'],
  ['algieba', 'Algieba', 'makinis'],
  ['algenib', 'Algenib', 'garalgal'],
  ['rasalgethi', 'Rasalgethi', 'paliwanag'],
  ['alnilam', 'Alnilam', 'matigas'],
  ['schedar', 'Schedar', 'pantay'],
  ['achird', 'Achird', 'palakaibigan'],
  ['zubenelgenubi', 'Zubenelgenubi', 'kaswal'],
  ['sadachbia', 'Sadachbia', 'buhay na buhay'],
  ['sadaltager', 'Sadaltager', 'maalam'],
];
export const voiceLabel = ([, name, who, how]) => `${name}, ${who}, ${how}`;
export const TTS_CHOICES = TTS_VOICES.map((v) => [v[0], voiceLabel(v)]);
// How it is read: [id, name, the order to the voice]. The order is in English for every language: a Filipino one was sometimes read aloud with the script.
export const TTS_MOODS = [
  ['', 'Natural, nagkukuwento', ''],
  ['matigas', 'Matigas at diretso', 'firm, serious and direct, every word clear'],
  ['masaya', 'Masaya at masigla', 'happy, lively and smiling'],
  ['malungkot', 'Malungkot', 'sad and slow, holding back tears'],
  ['kilabot', 'Nakakakilabot', 'low, slow and chilling'],
  ['balita', 'Tagapagbalita', 'a professional television newsreader'],
  ['guro', 'Mahinahong guro', 'a calm and clear teacher'],
  ['benta', 'Pang-benta', 'an excited, engaging seller'],
  ['bulong', 'Pabulong', 'whispering close to the microphone'],
];
export const orderFor = (mood) => TTS_MOODS.find(([id]) => id === mood)?.[2] || '';
