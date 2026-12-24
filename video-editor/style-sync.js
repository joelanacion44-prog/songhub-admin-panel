// Keeps the copied styles the same on every device of the owner: a style that was copied on the computer is on the phone too.
import { goneStyles, keptStyles, putStyles } from './copystyle.js';
import { askBox } from './publish.js';
import { mergeStyles } from './style-merge.js';

const signedIn = () => { try { return Boolean(sessionStorage.getItem('editor-password')); } catch { return false; } };
const mark = (list) => list.map((s) => `${s.name}|${s.at || 0}`).join('\n');
// news(): other styles came in. say(text): how it stands.
export function createStyleSync({ news, say }) {
  let timer = 0;
  let going = null;
  let again = false;
  async function once() {
    if (!signedIn()) { say('Sa device na ito lang muna. Mag-sign in para lumabas din sa phone at PC mo.'); return; }
    const theirs = await askBox({ action: 'stylesSync', styles: keptStyles(), gone: goneStyles() });
    const here = { styles: keptStyles(), gone: goneStyles() }; // read again: the owner may have changed something meanwhile
    const all = mergeStyles(here, theirs);
    if (mark(all.styles) !== mark(here.styles)) { putStyles(all); news(); } else putStyles({ styles: here.styles, gone: all.gone });
    say('Naka-sync sa phone at PC mo.');
  }
  function sync() {
    clearTimeout(timer);
    if (going) { again = true; return going; }
    going = once().catch((error) => { console.warn('styles', error); say('Naka-save sa device na ito. Isi-sync ulit mamaya.'); }).finally(() => { going = null; if (again) { again = false; sync(); } });
    return going;
  }
  addEventListener('styles-changed', () => { clearTimeout(timer); timer = setTimeout(sync, 1500); }); // not for every step of a slider
  return { sync };
}
