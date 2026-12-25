// The tab "High tech" of the Live editor: slow motion with pictures that were never filmed, a clearer and larger picture, depth, effects over time,
// graphics that move with the sound, and titles in 3D. Each makes a new file on this device, so everything can be undone and exported as usual.
import { MOST, partOf, techJobs } from './tech-jobs.js';
import { COLOUR_NAMES, DEPTH_MOVES, names, SOUND_COLOURS, SOUND_LOOKS, STRENGTH as strength, TIME_EFFECTS, TITLE_LOOKS, TITLE_MOVES } from './tech-names.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

const CARDS = [
  { id: 'slow', name: 'Super slow motion', about: 'Gumagawa ng mga bagong frame sa pagitan ng totoong frame, kaya makinis kahit napakabagal. Walang tunog ang bahaging pinabagal.', fields: [['times', 'Gaano kabagal', [['2', '2x na bagal'], ['4', '4x na bagal'], ['8', '8x na bagal']], '4']], go: 'Pabagalin ang clip' },
  { id: 'clear', name: 'Linaw HD', about: 'Nililinis ang butil, pinapakinis ang gilid, at pinapalaki ang maliit na video hanggang 1080p. Hindi nito maibabalik ang detalyeng wala talaga sa kuha.', fields: [['power', 'Talas', strength, '0.6'], ['grain', 'Alis ng butil', [['0', 'Wala'], ['0.4', 'Katamtaman'], ['1', 'Malakas']], '0.4']], go: 'Linawin ang clip' },
  { id: 'depth', name: '3D na lalim', about: 'Inihihiwalay ang tao sa likuran at pinagagalaw ang kamera sa pagitan nila. Puwede sa video at sa litrato na may tao.', fields: [['move', 'Galaw', names(DEPTH_MOVES), 'ikot'], ['power', 'Lakas', strength, '0.6']], go: 'Lagyan ng lalim' },
  { id: 'time', name: 'Effect ng oras', about: 'Pinagsasama ang maraming sandali ng video sa iisang larawan. Pinakamaganda sa kuhang may gumagalaw.', fields: [['kind', 'Effect', names(TIME_EFFECTS), 'bakas'], ['power', 'Lakas', strength, '0.6']], go: 'Ilagay ang effect' },
  { id: 'sound', name: 'Graphics na sumasabay sa tunog', about: 'Sinusukat ang boses at musika ng video, at pinagagalaw ang graphics ayon dito.', fields: [['look', 'Hugis', names(SOUND_LOOKS), 'bars'], ['colour', 'Kulay', Object.keys(SOUND_COLOURS).map((c) => [c, COLOUR_NAMES[c]]), 'neon'], ['spot', 'Puwesto', [['86', 'Ibaba'], ['50', 'Gitna'], ['14', 'Itaas']], '86']], go: 'Ilagay sa buong video' },
  { id: 'title', name: '3D na pamagat', about: 'Mga letrang may kapal na isa-isang pumapasok at kumikinang. Lalabas kung nasaan ang linya.', fields: [['text', 'Pamagat', 'text', ''], ['look', 'Materyal', names(TITLE_LOOKS), 'ginto'], ['move', 'Pasok', names(TITLE_MOVES), 'baliktad'], ['long', 'Haba', [['2.5', '2.5 segundo'], ['4', '4 segundo'], ['6', '6 segundo']], '4'], ['spot', 'Puwesto', [['24', 'Itaas'], ['50', 'Gitna'], ['74', 'Ibaba']], '24']], go: 'Ilagay ang pamagat' },
];

// editor(); work(text, job): one job at a time, with a stop button; tell(text); snapshot(): the way back; signal(): the job that runs; changed().
export function createLab({ editor, work, tell, snapshot, signal, changed }) {
  const stopped = () => Boolean(signal()?.signal.aborted);
  let back = null;
  const backKey = Object.assign(make('button', '', 'Ibalik ang dati'), { type: 'button', hidden: true, id: 'labBack' });
  backKey.addEventListener('click', () => { if (signal()) return; back?.(); back = null; backKey.hidden = true; tell('Naibalik ang dati.'); changed(); });
  const under = () => { const ed = editor(); const { index } = locate(ed.clips, Math.min(ed.player.time, totalOf(ed.clips) - 0.01)); const clip = ed.clips[index]; return { index, clip, start: startOf(ed.clips, index), source: ed.sources.get(clip.src) }; };
  const about = Object.assign(make('p', 'lab-clip'), { id: 'labClip' });
  function showClip() { const ed = editor(); if (!ed?.clips.length) return; const { index, clip, source } = under(); about.textContent = `Gagawin sa clip ${index + 1} ng ${ed.clips.length}: ${source.name}, ${lengthOf(clip).toFixed(1)} segundo. Ilipat ang linya para pumili ng iba.`; }

  const jobs = () => techJobs(editor(), { tell, stopped });
  const head = make('div', 'lab-head'); head.append(about, backKey);
  $('lab').replaceChildren(head, ...CARDS.map((card) => {
    const form = make('form', 'smart-card'); form.id = `lab-${card.id}`; form.append(make('h3', '', card.name), make('p', '', card.about));
    const picks = make('div', 'scene-picks');
    for (const [name, label, kind, usual] of card.fields) {
      const l = make('label', kind === 'text' ? 'wide' : '', `${label} `); const field = kind === 'text' ? Object.assign(make('input'), { type: 'text', maxLength: 40, autocomplete: 'off', placeholder: 'Hal. ANG LIHIM NI ANA' }) : make('select');
      if (kind !== 'text') { field.append(...kind.map(([v, n]) => new Option(n, v))); field.value = usual; }
      field.name = name; l.append(field); picks.append(l);
    }
    form.append(picks, Object.assign(make('button', 'primary', card.go), { type: 'submit' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (signal()) return; const values = Object.fromEntries(new FormData(form));
      if (MOST[card.id]) { const { clip } = under(); const [a, b] = partOf(clip); if (b - a > MOST[card.id]) { tell(`Hanggang ${MOST[card.id]} segundo ng clip lang ang kaya nito. Hatiin muna ang clip, tapos piliin ang bahaging gusto mo.`); return; } }
      work(card.name, async () => { const undo = snapshot(); const done = await jobs()[card.id](under().clip.id, values); back = undo; backKey.hidden = false; changed(); showClip(); tell(`${done} I-play para makita.`); });
    });
    return form;
  }));
  $('toLab').addEventListener('click', showClip);
  setInterval(() => { if (!$('lab').hidden && !$('lab').classList.contains('away') && !signal()) showClip(); }, 700);
  return { showClip };
}
