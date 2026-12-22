// Puts the answer of the SEO bot together per platform and checks it. The checks are plain rules, not a promise of views.
export const PLATFORMS = [
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/upload', limit: 5000 },
  { id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/upload', limit: 2200 },
  { id: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/reels/create', limit: 2200 },
  { id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/', limit: 2200 },
];

export function postFor(platform, seo, title) {
  const tags = seo.hashtags.slice(0, platform === 'youtube' ? 3 : 6).join(' ');
  return platform === 'youtube' ? `${title}\n\n${seo.captions.youtube}\n\n${tags}` : `${seo.captions[platform]}\n\n${tags}`;
}

// Returns [passed, text] pairs for the text as it is now.
export function checkPost(platform, text, keywords) {
  const [title = '', ...rest] = text.trim().split('\n');
  const has = (part) => keywords.some((k) => part.toLowerCase().includes(k.toLowerCase()));
  const tags = text.match(/#[\p{L}\p{N}_]+/gu) || [];
  const { limit, name } = PLATFORMS.find((p) => p.id === platform);
  return [
    ...(platform === 'youtube' ? [
      [title.length >= 15 && title.length <= 70, `Title: ${title.length} letra (15 hanggang 70 ang maganda)`],
      [has(title), 'May keyword sa title'],
      [has(rest.join(' ')), 'May keyword sa description'],
    ] : [
      [title.length <= 125, 'Maikli ang unang linya, kaya kita agad'],
      [has(title), 'May keyword sa unang linya'],
    ]),
    [tags.length >= 2 && tags.length <= 8, `${tags.length} hashtag (2 hanggang 8 ang maganda)`],
    [text.length <= limit, `Kasya sa ${name} (${text.length} / ${limit})`],
  ];
}
