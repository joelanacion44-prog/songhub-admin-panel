// A Tagalog voice in an automation: the cloud can only use the free Google key when the owner lends it to the site, once.
import { geminiKey, geminiReady } from './gemini.js';
import { speaksGoogle } from './graph.js';

// ask(values): asks the site. True when the automation can speak or needs no such voice; false when the owner says no.
export async function voiceForCloud(ask, graph) {
  if (!speaksGoogle(graph) || (await ask({ action: 'speechState' })).key) return true;
  if (!await geminiReady()) return false;
  if (!confirm('Para makapagsalita ng Tagalog ang automation kahit patay ang phone, ise-save ang libreng Google key mo sa sarili mong site.\n\nNaka-encrypt ito, hindi na ipapakita kahit kanino, at boses lang ang pagagamitan. Matatanggal mo ito sa Settings, sa “Boses na Tagalog”. Ituloy?')) return false;
  await ask({ action: 'speechKey', key: geminiKey() });
  return true;
}
