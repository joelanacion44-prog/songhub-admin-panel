// RVS: plays backwards, for one clip or the whole video, or there and back again. The same window in the Editor and in the Live editor.
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const WAYS = [['one', 'Itong clip', 'Ang clip na nasa linya ay tatakbo nang paatras'], ['all', 'Buong video', 'Mula dulo hanggang simula, lahat ng clip'], ['boomerang', 'Boomerang', 'Aabante ang clip, tapos babalik']];
let box = null;
// run(way, sound): does it.
export function openRvs(run) {
  box?.remove();
  box = make('dialog', 'rvs');
  const form = Object.assign(make('form'), { method: 'dialog' });
  form.append(make('h2', '', 'RVS (reverse)'));
  const sound = make('label', 'check');
  const tick = Object.assign(make('input'), { type: 'checkbox', checked: true });
  sound.append(tick, ' Baliktarin din ang tunog');
  for (const [id, name, about] of WAYS) {
    const b = Object.assign(make('button', 'rvs-way'), { value: id });
    b.append(make('strong', '', name), make('small', '', about));
    b.addEventListener('click', () => run(id, tick.checked));
    form.append(b);
  }
  form.append(sound, make('p', 'hint', 'Hanggang 60 segundo ang bawat clip. Kung ayaw mo ng tunog, alisin ang check.'), make('button', '', 'Isara'));
  box.append(form);
  document.body.append(box);
  box.showModal();
}
