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
// In the Android app there is also the voice of the phone itself (phone-voice.js).
export const PHONE_CHOICE = typeof globalThis.eksenaApp?.speak === 'function' ? [['phone', 'Boses ng phone (kahit offline)']] : [];
export const TTS_CHOICES = [...TTS_VOICES.map((v) => [v[0], voiceLabel(v)]), ...PHONE_CHOICE];
// Narrators with a character of their own: [id, name, what it is like, the voice, how it reads, { speed, hard }]. They are ready voices of Google, not copies of anybody.
export const NARRATORS = [
  ['ateganda', 'Ate Ganda', 'AI na babae, masigla', 'autonoe', 'masaya', { speed: 110, hard: 25 }],
  ['juan', 'Juan', 'AI na lalaki, kuwentista', 'alnilam', 'matigas', { speed: 110, hard: 40 }],
  ['pepe', 'Pepe', 'AI na lalaki, palakaibigan', 'achird', '', { speed: 115, hard: 15 }],
];
export const NARRATOR_CHOICES = [...NARRATORS.map(([id, name, what]) => [id, `${name} (${what})`]), ['eleven', 'ElevenLabs: boses mula sa account mo'], ['like', 'Sarili kong boses (naka-save)'], ...TTS_CHOICES];
// The values of the Narrator node as the voice takes them; "own" for the way or the speed of the narrator himself. Pure.
export function narratorOf(v) { const n = NARRATORS.find(([id]) => id === v.who); return { voice: n ? n[3] : v.who, ...(v.who === 'eleven' && { eleven: String(v.eleven || '').split('|')[0] }), second: '', mood: v.mood === 'own' ? (n ? n[4] : '') : v.mood, language: v.language, text: v.text || '', ...(v.age === 'bata' && { age: 'bata' }), manner: n && v.pace === 'own' ? n[5] : v.pace === 'own' ? (v.who === 'eleven' ? { speed: 100, hard: 0 } : { speed: 110, hard: 35 }) : { speed: Number(v.speed), hard: Number(v.hard) } }; }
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
