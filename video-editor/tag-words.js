// The search tags of YouTube, for the page and the server. YouTube takes 500 letters in all, and counts two more for a tag with a space in it.
const MOST = 480;
// A text with commas or a list -> a clean list without doubles, that fits.
export function cleanTags(given) {
  const seen = new Set(); const out = []; let sum = 0;
  for (const t of (Array.isArray(given) ? given : String(given ?? '').split(/[,\n]/)).slice(0, 80)) {
    const tag = String(t).replace(/[#<>",]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim(); const key = tag.toLowerCase(); const long = tag.length + 1 + (tag.includes(' ') ? 2 : 0);
    if (tag.length < 2 || seen.has(key) || sum + long > MOST) continue; seen.add(key); out.push(tag); sum += long;
  }
  return out;
}
