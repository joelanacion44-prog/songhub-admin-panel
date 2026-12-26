// All that belongs to a post on YouTube, written at once: description, tags and the first comment. What fails is left out, and the video can still be posted.
import { cleanTags } from './tag-words.js';

export const firstOf = (parts) => String((parts || []).find((p) => /unang comment|first comment|pin/i.test(p.title))?.text || parts?.[0]?.text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
// said: what is said in the video. ask(path, values): the AI. Returns { text, tags, comment }, each only when it is there.
export async function packFor({ said, to = 'tl', ask }) {
  const video = said.slice(0, 7000); const bot = (name, task) => ask('post', { kind: 'bot', bot: name, to, task, video });
  const [tags, about, first] = await Promise.allSettled([ask('post', { kind: 'tags', to, mix: to === 'tl', count: 15, text: said.slice(0, 11500) }), bot('describe', 'Haba: 3 maikling talata, mga 80 hanggang 130 salita.'), bot('firstcomment', 'Gawin para sa video na ito.')]);
  for (const r of [tags, about, first]) if (r.status === 'rejected') console.warn(r.reason);
  const text = (about.value?.parts || []).map((p) => p.text).join('\n\n').trim(); const comment = firstOf(first.value?.parts); const list = cleanTags(tags.value?.tags || []).join(', ');
  return { ...(text && { text }), ...(list && { tags: list }), ...(comment && { comment }) };
}
