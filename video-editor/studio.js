// Edits a whole video from the office. The real editor runs out of sight in a frame, so the bots show work that is really being done.
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// XMLHttpRequest, because fetch cannot report how much was sent.
export const upload = (url, file, onProgress) => new Promise((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open('PUT', url);
  request.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
  request.onload = () => (request.status < 300 ? resolve() : reject(new Error(`Hindi natanggap ang video (${request.status}). Subukan ulit.`)));
  request.onerror = () => reject(new Error('Naputol ang pagpapadala. I-check ang internet at subukan ulit.'));
  request.send(file);
});

// Which bots do each step of the editor's workflow, by the start of its name.
const STEPS = [
  ['Tanggalin', ['editor'], 'Inaalis ang mga patlang'],
  ['Gumawa ng captions', ['caption'], 'Ginagawang captions ang boses'],
  ['Maglagay ng effects', ['editor', 'sfx'], 'Naglalagay ng effects at tunog'],
  ['Maglagay ng background', ['music'], 'Gumagawa ng musika'],
  ['Gumawa ng thumbnail', ['editor'], 'Gumagawa ng thumbnail'],
  ['Gumawa ng title', ['seo'], 'Sumusulat ng title at hashtags'],
  ['I-export', ['export'], 'Ini-export ang video'],
];

// onStep({ bots, text, detail, part }) is called whenever something changes. Returns { video, name, thumbnail, post, simple }.
export async function editVideo(file, { password, music, texts, cut }, onStep, signal) {
  const frame = Object.assign(document.createElement('iframe'), { className: 'backstage', title: 'Editor', tabIndex: -1, src: './' });
  frame.setAttribute('aria-hidden', 'true');
  const loaded = new Promise((resolve) => { frame.addEventListener('load', resolve, { once: true }); });
  document.body.append(frame);
  const stopped = () => { if (signal.aborted) throw Object.assign(new Error('Itinigil ang edit.'), { stopped: true }); };
  try {
    onStep({ bots: ['editor'], text: 'Binubuksan ang video', part: 0 });
    await loaded;
    const page = frame.contentDocument;
    const $ = (id) => page.getElementById(id);
    const until = async (ready) => {
      for (;;) {
        stopped();
        if ($('status').classList.contains('bad') && $('status').textContent) throw new Error($('status').textContent);
        if (ready()) return;
        await pause(250);
      }
    };
    const files = new frame.contentWindow.DataTransfer();
    files.items.add(file);
    $('file').files = files.files;
    $('file').dispatchEvent(new frame.contentWindow.Event('change'));
    await until(() => !$('editor').hidden && !page.querySelector('.tools').disabled);

    const values = { password, flowCut: cut, flowCaptions: true, flowEffects: true, flowThumbnail: true, flowExport: true, flowTranslate: '', flowPost: texts, flowMusic: music };
    for (const [id, value] of Object.entries(values)) {
      if (typeof value === 'boolean') $(id).checked = value; else $(id).value = value;
    }
    $('runFlow').click();
    await until(() => {
      const rows = [...$('flowSteps').children].map((li) => li.textContent);
      if (!rows.length) return false;
      const exporting = rows.at(-1).includes(':');
      const now = exporting ? rows.length - 1 : rows.findIndex((r) => !r.includes(':'));
      const [, bots, text] = STEPS.find(([start]) => rows[now].startsWith(start));
      const inside = exporting ? Number($('progress').value) || 0 : 0;
      onStep({ bots, text, detail: `Hakbang ${now + 1} sa ${rows.length}`, part: (now + inside) / rows.length });
      return !$('download').hidden;
    });
    const take = async (id) => (await fetch($(id).href)).blob();
    const [video, thumbnail] = await Promise.all([take('download'), take('thumbDownload')]);
    const result = { video, name: $('download').download, thumbnail, post: $('postText').value, simple: page.documentElement.dataset.simple === '1' };
    await pause(700); // the editor saves the project a moment after the last change
    return result;
  } finally {
    frame.remove();
  }
}
