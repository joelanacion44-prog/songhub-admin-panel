import { experimental_getVideoStatus as videoStatus, experimental_startVideo as startVideo } from 'ai';
import { connect, explain } from './_gateway.js';
import { falMotion } from './_fal.js';
import { agnes } from './_plugins.js';
import { denied, fail } from './_shared.js';
import { source } from './_source.js';

const MODEL = 'klingai/kling-4.0-flash';

// The code for the cloud computer. It is in this function because it is the one that is used least, and the free plan of Vercel allows 12.
export const GET = (request) => source(request);

// Turns a picture into a video. It takes minutes, so one request starts the job and later ones ask for the result.
export async function POST(request) {
  const refusal = await denied(request, { people: true });
  if (refusal) return refusal;

  const body = await request.json().catch(() => ({})) ?? {};
  if (body.plugin === 'agnes') return agnes(request, body);
  if (body.plugin === 'fal') return falMotion(request, body);
  const { job, image, motion, seconds, shape } = body;
  const starting = job === undefined;
  if (starting && (typeof image !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(image) || image.length > 280000
    || typeof motion !== 'string' || motion.length > 300 || !Number.isInteger(seconds) || seconds < 3 || seconds > 10
    || !['9:16', '16:9', '1:1'].includes(shape))) {
    return fail(400, 'Hindi tama ang ipinadalang larawan.');
  }
  const { gateway, error } = connect(request);
  if (error) return error;
  const model = gateway.video(MODEL);
  try {
    if (starting) {
      const { operation } = await startVideo({
        model,
        // As frameImages the SDK would send the picture twice, past the 300 KiB limit of a video job.
        prompt: { image: Buffer.from(image, 'base64'), text: motion.trim() || 'Gentle natural movement, slow camera push in.' },
        duration: seconds,
        aspectRatio: shape,
        generateAudio: false,
        maxRetries: 0, // a retry could be charged twice
        abortSignal: AbortSignal.timeout(55000),
      });
      return Response.json({ job: operation });
    }
    const result = await videoStatus(model, { operation: job, abortSignal: AbortSignal.timeout(20000) });
    if (result.status === 'pending') return Response.json({ pending: true }, { status: 202 });
    if (result.status === 'error') {
      console.error('Video job failed', result.error);
      return fail(422, 'Hindi natuloy ang AI video ng eksenang ito. Baguhin ang galaw o larawan at subukan ulit.');
    }
    const [video] = result.videos;
    const headers = { 'content-type': 'video/mp4' };
    if (video.type === 'base64') return new Response(Buffer.from(video.data, 'base64'), { headers });
    const file = await fetch(video.url);
    if (!file.ok) throw new Error(`Video download ${file.status}`);
    return new Response(file.body, { headers }); // streamed, because a video is larger than a normal answer may be
  } catch (e) {
    return explain(e, 'AI video');
  }
}
