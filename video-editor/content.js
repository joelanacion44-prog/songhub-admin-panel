// What a video is about and how it feels: the choices on the node Script, the drama styles, and what the AI may find in a video of the owner. Plain data for the pages and the server.

// [id, name, order to the writer]
export const CONTENT = [
  ['', 'Pipiliin ng AI', ''],
  ['aidrama', 'AI drama', 'An emotional short drama for the phone: a wrong, a secret, a turn, and a line at the end that makes people want the next episode. Characters speak in short quoted lines.'],
  ['movie', 'Pelikula (movie)', 'Told like a film: an opening image, a hero who wants something, an obstacle that grows, a climax and a last image. Vivid places and actions.'],
  ['comedy', 'Nakakatawa', 'A comedy: an everyday situation that gets more and more absurd, with a set-up, a surprise and a punchline in every part. Kind jokes, nobody is humiliated.'],
  ['romance', 'Love story', 'A tender love story: how they meet, what keeps them apart, a small brave act, and how it ends. Nothing physical beyond holding hands or a hug.'],
  ['family', 'Pampamilya', 'A story about a family: a quarrel or a sacrifice that is understood only later, and how they make peace.'],
  ['horror', 'Katatakutan', 'A scary story without blood: something small that is not right, it comes closer, a discovery, and a last line that chills.'],
  ['mystery', 'Misteryo', 'A mystery: a puzzling event, three clues that the listener can follow, a false lead, and a fair solution. No gore.'],
  ['action', 'Aksiyon', 'An action story: a danger with a clock, quick decisions, a chase or a rescue, and a narrow escape. No gore.'],
  ['fantasy', 'Pantasya', 'A fantasy: a hidden world with one clear rule of magic, a price to pay, and a choice.'],
  ['kids', 'Pambata', 'For small children: simple words, a friendly hero, something repeated three times, and a gentle lesson.'],
  ['legend', 'Alamat at kuwentong-bayan', 'A folk tale or legend told from the beginning to the end, in the version that people know when there is one.'],
  ['history', 'Kasaysayan', 'History told as a story, only with what is well known. Say so when something is a legend.'],
  ['docu', 'Dokumentaryo', 'A documentary: a question at the start, clear explanations with everyday comparisons, and an answer at the end. No invented facts.'],
  ['news', 'Balita, paliwanag', 'Explained like a calm news report: what it is, why it matters, what people can do. No invented events or quotes.'],
  ['tips', 'Tips at tutorial', 'Useful steps in the right order, each with a reason and one example.'],
  ['motivation', 'Motivational', 'An encouraging talk: a hard moment that people know, a change in how to see it, and one small step for today.'],
  ['animals', 'Mga hayop', 'About animals: what they do, why it is surprising, with small exact details.'],
  ['product', 'Pang-benta', 'Presents a product or a small shop: the problem, how it helps, who it is for, and an invitation. No invented prices, numbers or results.'],
];
// The drama styles. order: for the writer. look: for the AI that makes the pictures. draw: how a scene is drawn when there is no picture.
export const DRAMAS = {
  pinoy: { name: 'Pinoy drama (parang sine)', order: 'In the manner of a Filipino family drama in short films for the phone: a parent who gave everything, children who forgot or are ashamed, one cruel sentence, years that pass, and somebody who comes back. Real homes, a sari-sari store, rain, a street. Most of it is spoken by the characters, face to face. The first line is said by a character in the middle of a quarrel.', look: 'Photorealistic still from a Filipino family drama film: Filipino people with natural skin and real tears, simple clothes, a Philippine home or street, warm tungsten light, shallow depth of field, 50mm lens.', draw: 'cine' },
  kdrama: { name: 'Korean drama', order: 'In the manner of a Korean television drama: fate brings two people together, polite words with strong feelings under them, rain or first snow, a misunderstanding, a quiet confession. Elegant and restrained.', look: 'Still from a Korean television drama: soft diffused daylight, pastel colours, creamy shallow depth of field, elegant modern clothes, 85mm lens.', draw: 'cine' },
  hyper: { name: 'Hyperrealistic Drama', order: 'A realistic, serious drama about ordinary people: a hard choice, silence that says more than words, small true details. No exaggeration.', look: 'Hyperrealistic cinematic photograph: natural skin texture, real fabric, motivated light, high dynamic range, 35mm film, shallow depth of field.', draw: 'cine' },
  animal: { name: 'AI Animal Drama', order: 'All characters are animals that live like people: they wear clothes, have houses, jobs and families, for example a poor orange kitten, a proud white cat, a kind old dog. A melodrama with a wrong, a hard time and a sweet return. Every picture says which animal it is, its colour and its clothes, again and again the same.', look: 'Photorealistic animals that stand and dress like people, expressive eyes, detailed fur, warm cinematic light, movie still. Only animals, no humans.', draw: 'craft' },
  cdrama: { name: 'Chinese Short Drama', order: 'In the manner of a Chinese vertical short drama: a hero who is looked down on hides who they really are, cruel relatives or a proud rival, a public humiliation, then the secret comes out and everybody is speechless. A sharp turn in every scene and a cliffhanger at the end.', look: 'Still from a Chinese vertical short drama: glossy, rich interior or grand hall, strong key light, saturated colours, dramatic close-up, elegant costumes.', draw: 'cine' },
};
export const DRAMA_NAMES = Object.entries(DRAMAS).map(([id, d]) => [id, d.name]);
export const LENGTHS = [['15', '15 segundo'], ['30', '30 segundo'], ['45', '45 segundo'], ['60', '60 segundo'], ['180', '3 minuto'], ['300', '5 minuto'], ['600', '10 minuto'], ['1800', '30 minuto'], ['3600', '1 oras']];

// What the AI may find. help: for the AI. edit: a style of edits.js; music and sfx: instead of its own; much: how many funny sounds.
export const KINDS = {
  funny: { name: 'Nakakatawa', help: 'a joke, a prank, a fail, silly behaviour', edit: 'vlog', music: 'nakakatawa', sfx: 'nakakatawa', much: 1 },
  drama: { name: 'Drama', help: 'an acted story, a quarrel, strong feelings', edit: 'drama', music: 'suspense', sfx: 'suspense', much: 0.5 },
  sad: { name: 'Malungkot', help: 'a loss, a farewell, crying', edit: 'drama', music: 'malungkot' },
  romance: { name: 'Romance', help: 'a couple, a wedding, a proposal', edit: 'kdrama', music: 'relax' },
  scary: { name: 'Nakakatakot', help: 'horror, darkness, suspense', edit: 'drama', music: 'suspense', sfx: 'suspense', much: 1 },
  action: { name: 'Aksiyon', help: 'a chase, a fight scene, stunts, fast vehicles', edit: 'hype', music: 'epic', sfx: 'malinis', much: 1 },
  sports: { name: 'Sports', help: 'a game, training, dancing contest', edit: 'hype', music: 'hiphop' },
  gaming: { name: 'Gaming', help: 'a recording of a computer game', edit: 'hype', music: 'hiphop', sfx: 'laro', much: 1 },
  animals: { name: 'Hayop', help: 'pets or other animals are the subject', edit: 'animal', music: 'masaya', sfx: 'nakakatawa', much: 0.5 },
  kids: { name: 'Mga bata', help: 'children play or learn, a family moment', edit: 'vlog', music: 'masaya' },
  food: { name: 'Pagkain', help: 'cooking, eating, a restaurant', edit: 'vlog', music: 'chill' },
  travel: { name: 'Biyahe', help: 'places, nature, a trip', edit: 'vlog', music: 'relax' },
  vlog: { name: 'Vlog', help: 'somebody shows their own day', edit: 'vlog', music: 'masaya' },
  talk: { name: 'Usapan', help: 'one or two people talk to the camera, an interview, a podcast', edit: 'podcast', music: 'chill' },
  lesson: { name: 'Turo at tips', help: 'explaining, a tutorial, a demonstration', edit: 'guro', music: 'chill' },
  news: { name: 'Balita', help: 'a report, a public event', edit: 'balita', music: 'suspense' },
  product: { name: 'Pang-benta', help: 'a product or a shop is shown', edit: 'benta', music: 'sayaw' },
  concert: { name: 'Kanta o sayaw', help: 'singing, dancing or music is the point of it; its own sound has to stay', edit: 'hype', music: 'none' },
};
// The sounds the AI may put on a moment it sees.
export const MOMENTS = ['Tawa', 'Boing', 'Boom', 'Uh-oh', 'Womp womp', 'Ba dum tss', 'Wow', 'Dun dun dun', 'Tibok ng puso', 'Nadulas', 'Hagikgik', 'Yehey'];
