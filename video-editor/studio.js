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
  ['Ilagay ang tatak', ['ads'], 'Inilalagay ang tatak'],
  ['I-export', ['export'], 'Ini-export ang video'],
];

// Opens the editor out of sight and lets work(page, $, until) use it.
async function backstage(signal, work) {
  const frame = Object.assign(document.createElement('iframe'), { className: 'backstage', title: 'Editor', tabIndex: -1, src: './' });
  frame.setAttribute('aria-hidden', 'true');
  const loaded = new Promise((resolve) => { frame.addEventListener('load', resolve, { once: true }); });
  document.body.append(frame);
  try {
    await loaded;
    const page = frame.contentDocument;
    const $ = (id) => page.getElementById(id);
    const until = async (ready) => {
      for (;;) {
        if (signal.aborted) throw Object.assign(new Error('Itinigil ang edit.'), { stopped: true });
        if ($('status').classList.contains('bad') && $('status').textContent) {
          throw new Error([$('status').textContent, ...[...$('revised').children].map((li) => li.textContent)].join(' '));
        }
        if (ready()) return;
        await pause(250);
      }
    };
    return await work(page, $, until);
  } finally {
    frame.remove();
  }
}
const idle = (page) => !page.getElementById('editor').hidden && !page.querySelector('.tools').disabled;
const take = async (link) => (link.getAttribute('href') ? (await fetch(link.href)).blob() : null);
// Keeps the person in the picture after a change of shape. Without the AI model the person just stays where the crop puts them.
async function followPerson(page, $, until) {
  $('status').textContent = '';
  $('followPerson').click();
  await until(() => idle(page) && /^(Walang n|Nasa gitna)/.test($('status').textContent)).catch((error) => { if (error.stopped || !error.message.startsWith('Hindi mabuksan')) throw error; });
  $('status').classList.remove('bad');
}
const SAVED = 900; // ms; the editor saves the project a moment after the last change

// onStep({ bots, text, detail, part }) is called whenever something changes.
// Returns { video, name, thumbnail, post, simple, silent }; without speech there is no post text.
// story: { scenes, shape }, clips made by AI with their lines; they become captions.
export const editVideo = (list, { password, music, texts, cut, look, aspect, story }, onStep, signal) => backstage(signal, async (page, $, until) => {
  onStep({ bots: ['editor'], text: list.length > 1 ? 'Binubuksan ang mga clip' : 'Binubuksan ang video', part: 0 });
  const view = page.defaultView;
  if (story) {
    page.querySelector('[data-story]').click();
    await until(() => $('story').open && !$('storyDone').disabled);
    $('storyDone').click();
  } else {
    const files = new view.DataTransfer();
    list.forEach((file) => files.items.add(file));
    $('file').files = files.files;
    $('file').dispatchEvent(new view.Event('change'));
  }
  await until(() => {
    if (story && $('storyStatus').classList.contains('bad')) throw new Error($('storyStatus').textContent);
    return idle(page);
  });

  const values = { password, aspect, flowLook: look, flowCut: cut, flowCaptions: true, flowEffects: true, flowThumbnail: true, flowExport: true, flowTranslate: '', flowPost: texts, flowMusic: music };
  for (const [id, value] of Object.entries(values)) {
    if (typeof value === 'boolean') $(id).checked = value; else $(id).value = value;
  }
  $('aspect').dispatchEvent(new view.Event('change', { bubbles: true }));
  if (aspect && aspect !== 'original') {
    await followPerson(page, $, (ready) => until(() => {
      onStep({ bots: ['editor'], text: 'Sinusundan ang tao sa video', part: 0, view: $('canvas'), say: $('status').textContent });
      return ready();
    }));
  }
  $('runFlow').click();
  await until(() => {
    const rows = [...$('flowSteps').children].map((li) => li.textContent);
    if (!rows.length) return false;
    const exporting = rows.at(-1).includes(':');
    const now = exporting ? rows.length - 1 : rows.findIndex((r) => !r.includes(':'));
    const [, bots, text] = STEPS.find(([start]) => rows[now].startsWith(start));
    const inside = exporting ? Number($('progress').value) || 0 : 0;
    onStep({
      bots, text, detail: `Hakbang ${now + 1} sa ${rows.length}`, part: (now + inside) / rows.length, view: $('canvas').exporting || $('canvas'), say: $('status').textContent,
      steps: rows.map((row, i) => { const [name, result = ''] = row.split(': '); return { name, result: i === now ? '' : result, state: i < now ? 'done' : i === now ? 'now' : '' }; }),
    });
    return !$('download').hidden;
  });
  const [video, thumbnail] = await Promise.all([take($('download')), take($('thumbDownload'))]);
  const { simple, silent } = page.documentElement.dataset;
  await pause(SAVED);
  return { video, name: $('download').download, thumbnail, post: $('postText').value, simple: simple === '1', silent: silent === '1' };
});

// Opens clips, an AI story or the saved project, and lets work(bench) do one step at a time, in any order.
// source: { files }, { story: true } or { saved: true }. onView({ view, say, part }) shows what the editor is doing.
export const onBench = (source, password, onView, signal, work) => backstage(signal, async (page, $, wait) => {
  const view = page.defaultView;
  const until = (ready) => wait(() => {
    onView({ view: $('canvas').exporting || $('canvas'), say: $('status').textContent, part: Number($('progress').value) || 0 });
    return ready();
  });
  if (source.saved) {
    await until(() => !$('resume').hidden);
    $('resume').click();
  } else if (source.story) {
    page.querySelector('[data-story]').click();
    await until(() => $('story').open && !$('storyDone').disabled);
    $('storyDone').click();
  } else {
    const files = new view.DataTransfer();
    source.files.forEach((file) => files.items.add(file));
    $('file').files = files.files;
    $('file').dispatchEvent(new view.Event('change'));
  }
  await until(() => {
    if (source.story && $('storyStatus').classList.contains('bad')) throw new Error($('storyStatus').textContent);
    return idle(page);
  });
  $('password').value = password;

  const usual = { flowCut: true, flowCaptions: true, flowEffects: true, flowThumbnail: true, flowExport: true, flowTranslate: '', flowPost: 'tl', flowMusic: 'ai', flowLook: '' };
  const none = { ...usual, flowBrand: false, flowCut: false, flowCaptions: false, flowEffects: false, flowThumbnail: false, flowExport: false, flowPost: '', flowMusic: '' };
  const set = (values) => { for (const [id, value] of Object.entries(values)) $(id)[typeof value === 'boolean' ? 'checked' : 'value'] = value; };
  // One step of the editor's own workflow. Returns why it was skipped, or nothing.
  const step = async (values) => {
    set({ ...none, ...values });
    $('flowSteps').replaceChildren();
    $('runFlow').click();
    const rows = () => [...$('flowSteps').children].map((li) => li.textContent);
    await until(() => rows().length > 0 && rows().every((r) => r.includes(':') && !r.endsWith('hindi natuloy')) && idle(page));
    set(usual); // the editor saves these with the project
    return rows()[0].match(/nilaktawan \((.*)\)/)?.[1] || '';
  };
  return work({
    ed: view.studio, // the editor itself, for what has no button
    until,
    fresh() { $('status').textContent = ''; $('status').classList.remove('bad'); }, // an old problem must not stop the next step
    cut: () => step({ flowCut: true }),
    captions: () => step({ flowCaptions: true }),
    effects: ({ look }) => step({ flowEffects: true, flowLook: look }),
    music: ({ track }) => step({ flowMusic: track }),
    async translate({ to, how }) {
      $('status').textContent = '';
      if (how === 'both') {
        $('second').value = to;
        $('second').dispatchEvent(new view.Event('change', { bubbles: true }));
      } else $(to === 'en' ? 'toEnglish' : 'toTagalog').click();
      await until(() => idle(page) && $('status').textContent.startsWith('Naisalin na'));
    },
    async clean({ what }) {
      const run = async (id, end) => {
        $('status').textContent = '';
        $(id).click();
        await until(() => idle(page) && end.test($('status').textContent));
        return $('status').textContent;
      };
      const said = [];
      if (what !== 'voice') said.push(await run('bleep', /tinakpan|^Walang nakitang/));
      if (what !== 'bleep') said.push(await run('cleanSound', /^Malinis na|^Walang tunog/));
      return said.every((s) => s.startsWith('Walang')) ? 'walang binago sa tunog' : '';
    },
    async shape({ shape, follow }) {
      $('aspect').value = shape;
      $('aspect').dispatchEvent(new view.Event('change', { bubbles: true }));
      await until(() => idle(page));
      if (follow) await followPerson(page, $, until);
    },
    // Returns why it was skipped, or nothing.
    async short({ seconds, rank }) {
      $('shortSeconds').value = seconds;
      $('status').textContent = '';
      $('findShorts').click();
      await until(() => idle(page) && /^(Maikli na|Walang nahanap|Ubos ang|\d+ bahagi)/.test($('status').textContent));
      if ($('status').textContent.startsWith('Maikli na')) return 'maikli na ang video';
      const pick = $('shorts').children[Number(rank) - 1];
      if (!pick) throw new Error(`Walang bahagi bilang ${rank}. Mas maikling haba ang piliin sa Short clip.`);
      pick.querySelector('button:last-child').click();
      await until(() => idle(page) && $('status').textContent.startsWith('Short clip na'));
      return '';
    },
    async brand({ name, logo, corner }) {
      $('handle').value = name.trim();
      $('handle').dispatchEvent(new view.Event('input', { bubbles: true }));
      if (!logo) return;
      const files = new view.DataTransfer();
      files.items.add(new view.File([await (await fetch(logo)).blob()], 'tatak.png', { type: 'image/png' }));
      $('logoCorner').value = corner;
      $('logoFile').files = files.files;
      $('logoFile').dispatchEvent(new view.Event('change'));
      await until(() => idle(page) && $('status').textContent.startsWith('Naidagdag ang logo'));
    },
    async revise({ wish }) {
      $('revised').replaceChildren();
      $('wish').value = wish;
      $('revise').click();
      await until(() => idle(page) && $('revised').children.length > 0);
      return [...$('revised').children].map((li) => li.textContent).join('; ');
    },
    async thumb() {
      const before = $('thumbHow').value;
      $('thumbHow').value = 'frame'; // the node asked for a picture of the video
      try { await step({ flowThumbnail: true }); } finally { $('thumbHow').value = before; }
      return take($('thumbDownload'));
    },
    async post({ to }) {
      await step({ flowPost: to });
      return $('postText').value;
    },
    async export() {
      const takeOff = await view.studio.brandForExport(); // the steps that follow work on the video without it
      try {
        $('download').hidden = true;
        $('export').click();
        await until(() => !$('download').hidden && idle(page));
        return { video: await take($('download')), name: $('download').download };
      } finally { takeOff?.(); }
    },
    silent: () => page.documentElement.dataset.silent === '1',
    simple: () => page.documentElement.dataset.simple === '1',
    saved: () => pause(SAVED),
  });
});

// Opens files or the saved project and gives the editor itself to work({ ed, page, $, until, onExport }), for the live editor. It stays open until work is done.
export const onLive = (source, password, signal, work) => backstage(signal, async (page, $, until) => {
  const view = page.defaultView;
  if (source.saved) {
    await until(() => !$('resume').hidden);
    $('resume').click();
  } else {
    const files = new view.DataTransfer();
    source.files.forEach((file) => files.items.add(file));
    $('file').files = files.files;
    $('file').dispatchEvent(new view.Event('change'));
  }
  await until(() => idle(page));
  $('password').value = password;
  const fresh = () => { $('status').textContent = ''; $('status').classList.remove('bad'); }; // an old problem must not stop the next step
  return work({
    ed: view.studio, $, fresh,
    say: () => $('status').textContent,
    // Presses a button of the editor, waits for its work and returns what it says.
    async press(id) {
      fresh();
      const { player } = view.studio;
      player.pause();
      $(id).click();
      await until(() => idle(page) && $('status').textContent !== '');
      return $('status').textContent.replace(/ (Puwede|Mababawi) .*/, '');
    },
    async sticker(emoji) { $('ownSticker').value = emoji; await this.press('addSticker'); },
    // Gives a file to one of the editor's own inputs and waits until it is in the project.
    async give(id, file) {
      fresh();
      const files = new view.DataTransfer();
      files.items.add(file);
      $(id).files = files.files;
      $(id).dispatchEvent(new view.Event('change'));
      await until(() => idle(page));
    },
    async revise(wish) {
      fresh();
      $('revised').replaceChildren();
      $('wish').value = wish;
      $('revise').click();
      await until(() => idle(page) && $('revised').children.length > 0);
      return [...$('revised').children].map((li) => li.textContent);
    },
    async export(onPart) {
      fresh();
      $('download').hidden = true;
      $('export').click();
      const stopped = () => idle(page) && $('download').hidden && $('status').textContent.startsWith('Itinigil');
      await until(() => { onPart(Number($('progress').value) || 0); return stopped() || (!$('download').hidden && idle(page)); });
      if (stopped()) throw new Error('Itinigil ang export.');
      return { video: await take($('download')), name: $('download').download };
    },
    async post(to) {
      fresh();
      if (!$('postText').value.trim()) { $(to === 'en' ? 'postEnglish' : 'postTagalog').click(); await until(() => idle(page) && $('postText').value.trim() !== ''); }
      return $('postText').value;
    },
    thumbnail: () => take($('thumbDownload')),
    saved: () => pause(SAVED),
  });
});
