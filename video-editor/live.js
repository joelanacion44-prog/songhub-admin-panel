// What the node page and the live editor tell the office: which node or bot is at work, with its words and picture. The pages are open in the same browser.
import { createLog } from './botlog.js';
import { TYPES } from './graph.js';

const NAME = 'nodes-work';
// The bot that does the work of a node.
export const BOT_OF = {
  calendar: 'research', idea: 'manager', live: 'editor', files: 'editor', research: 'research', script: 'research', voice: 'sfx', myvoice: 'sfx', speech: 'sfx', tts: 'sfx', narrator: 'sfx', cast: 'sfx', prompt: 'research', dub: 'sfx', styleedit: 'edit', smart: 'manager', finish: 'editor', flop: 'analysis', podcast: 'sfx', vlog: 'gen', director: 'manager', best: 'edit', camera: 'edit', calm: 'edit', jolt: 'edit', loop: 'edit', series: 'ads', opening: 'ads', hook3: 'ads', cta: 'ads', slowmo: 'edit', hdclear: 'it', depth3d: 'gen', timefx: 'gen', soundfx: 'music', title3d: 'ads', broll3d: 'broll', host3d: 'gen', toon: 'gen', cut: 'edit', captions: 'caption', translate: 'translate', effects: 'edit', music: 'music', shape: 'editor',
  short: 'repurpose', clean: 'sfx', broll: 'broll', sfx: 'sfx', ads: 'ads', brand: 'ads', revise: 'revise', custom: 'it', thumb: 'broll', post: 'seo', export: 'export', seo: 'seo', tags: 'seo', viral: 'analysis', describe: 'posting', hooks: 'research', chapters: 'analysis', firstcomment: 'comment', repurpose: 'repurpose', subtitle: 'caption', colour: 'edit', fit: 'edit',
  'live-plan': 'manager', 'live-cut': 'edit', 'live-caption': 'caption', 'live-motion': 'gen', 'live-camera': 'broll', 'live-back': 'editor', 'live-colour': 'ads', 'live-sfx': 'sfx', 'live-music': 'music',
  check: 'manager', posting: 'posting', trend: 'research', schedule: 'schedule', comment: 'comment', dm: 'dm', analysis: 'analysis', night: 'night', youtube: 'posting', facebook: 'posting', instagram: 'posting', tiktok: 'posting', claude: 'posting', share: 'posting',
};

export function createTeller() {
  const line = new BroadcastChannel(NAME);
  const log = createLog(new URL(location.href).pathname.includes('live') ? 'Live editor' : 'Nodes');
  const named = (type, say) => (TYPES[type] ? `${TYPES[type].name}: ${say}` : say);
  const OLD = /^(Tapos na ang|Nasa editor na|Naisalin na)/; // what the editor said about the step before
  let now = null; // { type, say, part }
  let open = false; // work was told and has not ended
  let heard = false; // an office is open
  let sent = 0;
  const tell = (message) => line.postMessage(message);
  line.onmessage = ({ data }) => { if (data.kind === 'hello') { heard = true; if (now) tell({ kind: 'now', ...now }); } };
  // The office forgets a run that has been silent, because the page may have been closed.
  setInterval(() => { if (now) tell({ kind: 'now', ...now }); }, 2000);
  return {
    work(type, say, part = 0, picture = null) {
      const next = !now || now.type !== type;
      now = { type, say, part };
      open = true;
      log.work(BOT_OF[type], say && !OLD.test(say) ? say : 'Ginagawa…');
      if (next) tell({ kind: 'now', ...now });
      if (!heard || !picture?.width || Date.now() - sent < 400) return;
      sent = Date.now();
      const scale = Math.min(1, 360 / picture.width);
      createImageBitmap(picture, { resizeWidth: Math.round(picture.width * scale), resizeHeight: Math.round(picture.height * scale) }).then((small) => { if (now) tell({ kind: 'picture', type, say, part, small }); small.close(); }, () => {});
    },
    done(type, say) { log.work(BOT_OF[type], 'Ginagawa…'); log.end(BOT_OF[type], named(type, say && !OLD.test(say) ? say : 'Tapos na')); log.leave(BOT_OF[type]); tell({ kind: 'done', type, say }); if (now?.type === type) now = null; },
    fail(type, say) { log.end(BOT_OF[type], named(type, say), { state: 'bad' }); log.leave(BOT_OF[type]); if (now?.type === type) now = null; },
    end(problem = '') { log.close(problem); if (open) tell({ kind: 'end', problem }); now = null; open = false; },
  };
}

// on: { now(message), picture(message), done(message), end(message) }
export function listen(on) {
  const line = new BroadcastChannel(NAME);
  let last = 0;
  line.onmessage = ({ data }) => { if (data.kind !== 'hello') { last = data.kind === 'end' ? 0 : Date.now(); on[data.kind](data); } };
  setInterval(() => { if (last && Date.now() - last > 90000) { last = 0; on.end({ problem: '' }); } }, 5000); // a hidden page may speak only once a minute
  line.postMessage({ kind: 'hello' });
}
