const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password'; // the same place as the other pages use

navigator.serviceWorker?.register('sw.js', { type: 'module' }).catch((error) => console.warn(error)); // lets the installed app receive shared videos
let offer = null;
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  offer = event;
  $('install').hidden = false;
});
$('install').addEventListener('click', () => { offer?.prompt(); });
addEventListener('appinstalled', () => { $('install').hidden = true; });

$('passwordPart').hidden = Boolean(sessionStorage.getItem(PASSWORD));
$('connect').addEventListener('submit', async (event) => {
  event.preventDefault();
  const say = (text) => { $('connectStatus').textContent = text; };
  const password = sessionStorage.getItem(PASSWORD) || $('password').value;
  if (!password) return say('Ilagay muna ang password.');
  say('Tinitingnan…');
  try {
    const response = await fetch('api/post', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(password) },
      body: JSON.stringify({ kind: 'connections' }),
    });
    if (response.status === 401) {
      sessionStorage.removeItem(PASSWORD);
      $('passwordPart').hidden = false;
      return say('Mali ang password.');
    }
    if (!response.ok) throw new Error();
    const { claude, groq } = await response.json();
    sessionStorage.setItem(PASSWORD, password);
    $('passwordPart').hidden = true;
    return say(`${claude ? 'May Claude API key na. Subukan ang isang bot: lalabas ang “gawa ni Claude” kapag gumagana ito.' : 'Wala pang Claude API key.'} ${groq ? 'Nakakonekta ang libreng AI (Groq).' : 'Wala pang Groq API key.'}`);
  } catch { return say('Hindi maabot ang server. I-check ang internet.'); }
});
