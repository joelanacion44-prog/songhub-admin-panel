import { denied, fail, groq } from './_shared.js';

// Shows the AI a sheet of numbered pictures and returns { pick }: the number of the best one for a thumbnail.
export async function POST(request) {
  const refusal = await denied(request);
  if (refusal) return refusal;
  const { image, text, count } = await request.json().catch(() => ({})) ?? {};
  if (typeof image !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 3e6
    || typeof text !== 'string' || text.length > 200 || !Number.isInteger(count) || count < 1 || count > 12) {
    return fail(400, 'Hindi tama ang ipinadalang larawan.');
  }
  const { ok, error } = await groq('chat/completions', {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'qwen/qwen3.8-27b',
      temperature: 0.2,
      reasoning_effort: 'none',
      max_completion_tokens: 200,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `These are ${count} numbered frames of one video. Choose the best one for its thumbnail, which will have the words ${JSON.stringify(text)} over the lower third. `
              + 'Best: a face that is fully visible and shows strong emotion, together with the main object of the story, clear and not cut off. '
              + 'Bad: the back of a head, a face cut off by the edge, closed eyes, two scenes blended together, an empty scene, blur. '
              + 'Answer with JSON only: {"pick": number}.',
          },
          { type: 'image_url', image_url: { url: image } },
        ],
      }],
      response_format: { type: 'json_object' },
    }),
  });
  if (error) return error;
  try {
    const { pick } = JSON.parse((await ok.json()).choices[0].message.content);
    if (Number.isInteger(pick) && pick >= 1 && pick <= count) return Response.json({ pick });
  } catch (e) {
    console.error('Bad pick output', e);
  }
  return fail(502, 'Hindi nakapili ang AI ng larawan.');
}
