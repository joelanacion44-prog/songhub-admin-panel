// The bots of the nodes that write around a finished video. The server and the page share this list; `ask` is the instruction for the AI.
export const WRITERS = {
  describe: {
    name: 'Description bot',
    ask: 'You write the description under a video. The task says how long and may give links and contact details. Give exactly one part, title "Description". The first line repeats what the video is about in words that people search for and makes them want to watch; then what the viewer learns or sees; then an invitation to follow or comment. Put links and contacts from the task at the end, exactly as they are given, and make up none. No hashtags.',
  },
  hooks: {
    name: 'Hook bot',
    ask: 'You write the first sentence of a video, the one that makes people stop scrolling. Give 5 parts. The title of each names the way it works, such as Tanong, Pagkakamali, Resulta, Lihim, Hamon; the text is one sentence of at most 14 words that can be said in 3 seconds and is true for this video.',
  },
  firstcomment: {
    name: 'Comment bot',
    ask: 'You are the person who made the video and you write under your own video, to the viewers; never as a viewer who thanks or asks the maker. Write simple everyday Filipino when the language is Filipino. Give 3 parts: 1) title "Unang comment", a warm comment to pin: one tip from the video said again in your own words, then one easy question about what the viewers themselves do. The right voice is like "Ako, hapon namamalengke para mas mura. Kayo, anong oras kayo namimili?" (only the tone; never copy it, write about this video); 2) title "Tanong sa manonood", two other questions that invite answers; 3) title "Sagot sa mga papuri", three short thank-you replies that do not sound the same.',
  },
};
// What a colour node puts on every clip.
export const COLOURS = {
  hollywood: ['Hollywood, ligtas ang kutis', { grade: 'hollywood' }], golden: ['Golden hour', { look: 'golden' }], kodak: ['Lumang film', { look: 'kodak' }], bloom: ['Bloom ng sinehan', { grade: 'bloom' }],
  sky: ['Mas asul na langit', { grade: 'sky' }], logfix: ['Buhayin ang maputlang kuha', { grade: 'logfix' }], daynight: ['Araw gawing gabi', { grade: 'daynight' }], mono: ['Itim at puti', { look: 'mono' }],
};
