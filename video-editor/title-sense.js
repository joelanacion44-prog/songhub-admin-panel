// Tells a Tagalog title that sounds like a person from one that a machine put together out of nouns: "Babae? Baso ay Basag, Lihim sa Kahon". The better one goes first. No page, so the server and the tests read it.
const VERB = /\b(?:um|nag|mag|na|ma|pina|ipina|i?ni|naka|nakita|narinig|bina|kinu?|sinu?|tinu?|hinu?|gina|dina|lina|pinu)[a-z]{3,}|\b[bcdfghklmnprstwy](?:um|in)[aeiou][a-z]{2,}/i;
export function oddness(title) {
  const t = String(title || '').trim(); if (!t) return 99; const words = t.split(/\s+/); let n = 0;
  if (/^[\p{L}]+\?\s+\S/u.test(t) && !/^(ano|sino|bakit|paano|saan|kailan|talaga|totoo|alam)\?/i.test(t)) n += 2; // "Babae? ..."
  const bare = t.match(/(?:^|[?!.,:]\s*)(\p{L}+) ay \p{L}+/iu); if (bare && !/^(ito|iyan|iyon|dito|siya|ako|ikaw|tayo|kami|sila|kayo|ngayon|kahapon|kagabi|bukas)$/i.test(bare[1])) n += 2; // "Baso ay basag": a bare noun before ay
  if ((t.match(/,/g) || []).length >= 1 && !VERB.test(t)) n += 1.5; if (words.length >= 4 && !VERB.test(t) && !/\b(ang|ng|sa|si|ni|may|wala|walang|hindi|bakit|paano|ano|sino)\b/i.test(t)) n += 1.5; if (words.length < 3) n += 0.5; if (t.length > 70) n += 1;
  return n;
}
export const soundest = (titles) => titles.map((t, i) => [t, oddness(t), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([t]) => t);
