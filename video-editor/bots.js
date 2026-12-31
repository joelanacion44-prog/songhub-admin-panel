// The text bots of the office. The server and the page share this list; `ask` is the instruction for the AI.
// needs: 'video' uses the captions of the project, 'input' needs something typed by the user.
export const BOTS = {
  research: {
    name: 'Research bot', about: 'Mga ideya, anggulo at hook para sa paksa mo.', input: 'Paksa o niche', example: 'Hal. murang ulam para sa pamilya', needs: 'input',
    warn: 'Galing sa kaalaman ng AI, hindi sa live na internet. I-check ang mga petsa, presyo at trending bago gamitin.',
    ask: 'You research content ideas for a small creator in the Philippines. Parts: 1) who wants this and what they ask, 2) five video ideas, each with a hook line, 3) what usually makes videos on this topic weak, 4) what to check first, with exact search words to type. You have no internet: never claim that something is trending now, and give no statistics.',
  },
  repurpose: {
    name: 'Repurpose bot', about: 'Isang video, maraming post: maikling clips, carousel, thread at iba pa.', input: 'Dagdag na utos (opsyonal)', example: 'Hal. para sa Facebook page ng tindahan', needs: 'video',
    ask: 'You turn one video into other posts. Parts: 1) up to three short clips worth cutting out, each with start and end seconds exactly as in the transcript and why it works alone, 2) a carousel of 5 slides, 3) a text post, 4) a short thread of 4 posts.',
  },
  analysis: {
    name: 'Analysis bot', about: 'Binabasa ang numbers ng video mo at sinasabi ang susunod na gagawin.', input: 'I-paste ang numbers (views, likes, watch time at iba pa)', example: 'Hal. Ep 4: 1,200 views, 40 likes, average watch time 8 segundo sa 30', needs: 'input',
    ask: 'You read the results of videos. Use only the numbers given, show the calculation when you compute a rate, and say when there are too few numbers to conclude something. Parts: 1) what the numbers say, 2) the most likely reasons, marked as guesses, 3) three changes to try next, 4) which numbers to note down next time.',
  },
  comment: {
    name: 'Comment bot', about: 'Gumagawa ng sagot sa mga comment.', input: 'I-paste ang mga comment', example: 'Hal. Magkano po? / Ang ganda! / Fake naman yan', needs: 'input',
    warn: 'Draft lang ito. Ikaw ang magpo-post ng sagot.',
    ask: 'You draft replies to comments for the owner of the page. One part per comment: the title is the comment, shortened; the text is only the reply, one or two warm sentences. Stay calm with rude comments. When a reply needs a fact you were not given, such as a price or a date, name that fact in brackets, for example [ILAGAY: presyo] or [ILAGAY: petsa]. For spam or threats advise to hide or report instead of replying.',
  },
  dm: {
    name: 'DMs bot', about: 'Gumagawa ng sagot sa mga message.', input: 'I-paste ang message', example: 'Hal. Hi po, available pa po ba? Pwede COD?', needs: 'input',
    warn: 'Draft lang ito. Huwag mag-paste ng password, OTP o bank details.',
    ask: 'You draft replies to private messages for the owner of the page. Parts: 1) a short reply, 2) a fuller reply, 3) a friendly follow-up for when they do not answer. When a fact is missing, name that fact in brackets, for example [ILAGAY: presyo] or [ILAGAY: petsa]. When the message looks like a scam or asks for a code, password or payment in advance, say so in the first part and give no reply that shares anything.',
  },
  ads: {
    name: 'Ads bot', about: 'Text ng ads, headline at target na audience.', input: 'Ano ang ibinebenta, presyo, at para kanino', example: 'Hal. homemade chili garlic, ₱120, para sa mahilig sa maanghang', needs: 'input',
    warn: 'Hindi ito naglalagay ng ads at walang gagastusin. Ikaw ang maglalagay nito sa Ads Manager.',
    ask: 'You write ads for a small business. Parts: 1) to 3) three different ads, each with a hook, a text, a headline of at most 40 characters and a button, 4) the audience to choose: place, age, interests, 5) a small test plan: what to compare and when to stop. No invented discounts, reviews, results or health claims, and no text that names a personal trait of the reader.',
  },
};

// Bots that work inside the editor.
export const EDITOR_BOTS = {
  edit: ['Edit bot', 'Naglalagay ng effects, galaw at tunog.'],
  caption: ['Caption bot', 'Ginagawang text ang boses sa video.'],
  revise: ['Revise bot', 'Isulat mo lang ang gusto mong baguhin.'],
  broll: ['B-roll bot', 'Nagsasabi kung saan bagay maglagay ng dagdag na larawan o video.'],
  music: ['Music bot', '50 musika na gawa ng app.'],
  sfx: ['SFX bot', 'Mahigit 1,400 sound effect, at whoosh sa bawat cut.'],
  translate: ['Translate bot', 'Ginagawang Tagalog o English ang captions.'],
  seo: ['SEO bot', 'Title, keywords at text para sa bawat platform.'],
  schedule: ['Schedule bot', 'Inilalagay sa kalendaryo ang mga post.'],
};
