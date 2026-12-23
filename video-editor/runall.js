// "Gawin lahat": one video from the page of the bots to the nodes, where the live editor edits it and the posts go out.
import { TYPES } from './graph.js';
import { askBox } from './publish.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const KEY = 'run-all';
// direct: the site can post there by itself when the account is connected. The others go through Claude.
const APPS = [['youtube', 'YouTube', true], ['facebook', 'Facebook', true], ['instagram', 'Instagram', true], ['tiktok', 'TikTok'], ['threads', 'Threads'], ['linkedin', 'LinkedIn']];
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} at ${list.at(-1)}` : list[0] || '');

// ready(): asks for the password. isBusy(): why it cannot start now, or nothing.
export function createAll({ ready, isBusy }) {
  let files = [];
  let accounts = null; // not known before the password was given
  let kept = { apps: ['youtube', 'facebook', 'instagram', 'tiktok'], style: 'auto', shape: 'original' };
  try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* nothing usable saved */ }
  for (const [id, name] of [['allStyle', 'style'], ['allShape', 'shape']]) {
    $(id).append(...TYPES.live.fields.find(([n]) => n === name)[2].map(([value, text]) => new Option(text, value)));
    $(id).value = kept[name];
    if (!$(id).value) $(id).selectedIndex = 0;
  }
  const boxes = APPS.map(([id, name, direct]) => {
    const label = Object.assign(document.createElement('label'), { className: 'check' });
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', value: id, checked: kept.apps.includes(id) });
    const how = document.createElement('small');
    const words = document.createElement('span');
    words.append(name, how);
    label.append(box, words);
    box.addEventListener('change', show);
    $('allApps').append(label);
    return { id, name, direct, box, how };
  });
  const goesAlone = (app) => app.direct && Boolean(accounts?.[app.id]);
  const picked = () => boxes.filter(({ box }) => box.checked);
  const tell = (text, bad = false) => { $('allNote').textContent = text; $('allNote').classList.toggle('bad', bad); };
  function show() {
    for (const app of boxes) app.how.textContent = !app.direct ? 'kay Claude' : !accounts ? '' : goesAlone(app) ? 'kusa' : 'kay Claude';
    const alone = picked().filter((app) => (accounts ? goesAlone(app) : app.direct)).map(({ name }) => name);
    const other = picked().filter((app) => !(accounts ? goesAlone(app) : app.direct)).map(({ name }) => name);
    const lines = [];
    if (alone.length) lines.push(`Ilalabas agad sa ${join(alone)} pagkatapos ng edit, nang hindi mo muna napapanood.`);
    if (other.length) lines.push(`Sa ${join(other)}, isang pindot para ibigay kay Claude ang pag-post.`);
    tell(lines.join(' ') || 'Walang ipo-post. Sa Nodes mo makukuha ang video.');
  }
  async function look() {
    if (accounts || !sessionStorage.getItem('editor-password')) return;
    accounts = await askBox({ action: 'accounts' }).catch(() => null);
    show();
  }
  $('allPick').addEventListener('click', () => $('allFile').click());
  $('allFile').addEventListener('change', () => {
    if ($('allFile').files.length) files = [...$('allFile').files];
    $('allFile').value = '';
    $('allMore').hidden = !files.length;
    $('allPick').textContent = files.length ? 'Palitan ang video' : 'Pumili ng video';
    $('allPick').className = files.length ? '' : 'primary';
    $('allNames').replaceChildren(...files.map((f) => Object.assign(document.createElement('li'), { textContent: f.name })));
    show();
    look();
  });
  $('allGo').addEventListener('click', async () => {
    const why = isBusy();
    if (why) return tell(why, true);
    if (!await ready()) return undefined;
    $('allGo').disabled = true;
    try {
      tell('Tinitingnan ang mga account…');
      // Asked before the work, so that nothing has to wait for a code at the end.
      const before = accounts;
      if (picked().some(({ direct }) => direct)) accounts = await askBox({ action: 'accounts' });
      const changed = !before && picked().some((app) => app.direct && !goesAlone(app));
      show();
      if (changed) { $('allGo').textContent = 'Ituloy'; return undefined; } // the owner first sees what goes through Claude
      const nodes = await store.read('nodes').catch(() => null);
      if (Object.values(nodes || {}).some((r) => r.video) && !confirm('Papalitan nito ang tapos na video sa Nodes. Na-download mo na ba iyon? Ituloy?')) return undefined;
      const choice = { style: $('allStyle').value, shape: $('allShape').value };
      localStorage.setItem(KEY, JSON.stringify({ ...choice, apps: picked().map(({ id }) => id) }));
      tell('Inihahanda ang video…');
      await store.write('handoff', { ...choice, files, wish: $('allWish').value, caption: $('allCaption').value, apps: picked().filter(goesAlone).map(({ id }) => id), claude: join(picked().filter((app) => !goesAlone(app)).map(({ name }) => name)) });
      location.href = 'nodes.html#gawin';
    } catch (error) {
      console.warn(error);
      tell(error.name === 'QuotaExceededError' ? 'Puno na ang storage ng browser. Magbura ng lumang project, tapos ulitin.' : error.message, true);
    } finally { $('allGo').disabled = false; }
    return undefined;
  });
}
