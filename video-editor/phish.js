// Looks for the usual signs of phishing in a message or a link. Nothing is opened or sent anywhere; the Inbox and the Security page use the same rules.

// Real addresses of names that are often copied. short: only counts as a word of its own, because it is part of ordinary words.
const NAMES = [
  { name: 'Facebook', words: ['facebook', 'messenger', 'fbook'], real: ['facebook.com', 'fb.com', 'fb.me', 'fb.watch', 'messenger.com', 'm.me', 'meta.com', 'facebookmail.com', 'metamail.com'] },
  { name: 'Meta', short: ['meta', 'fb'], real: ['meta.com', 'facebook.com', 'fb.com', 'fb.me', 'fb.watch', 'metamail.com', 'meta.ai'] },
  { name: 'Instagram', words: ['instagram'], real: ['instagram.com', 'ig.me'] },
  { name: 'YouTube', words: ['youtube'], short: ['yt'], real: ['youtube.com', 'youtu.be', 'yt.be'] },
  { name: 'Google', words: ['google', 'gmail'], real: ['google.com', 'google.com.ph', 'gmail.com', 'goo.gl', 'googlemail.com', 'withgoogle.com', 'google.dev', 'googleapis.com'] },
  { name: 'TikTok', words: ['tiktok'], real: ['tiktok.com'] },
  { name: 'GCash', words: ['gcash'], real: ['gcash.com'] },
  { name: 'Maya', words: ['paymaya'], short: ['maya'], real: ['maya.ph', 'paymaya.com', 'mayabank.ph'] },
  { name: 'BDO', words: ['bdounibank', 'bdoonline'], short: ['bdo'], real: ['bdo.com.ph'] },
  { name: 'BPI', words: ['bpionline'], short: ['bpi'], real: ['bpi.com.ph', 'bpionline.com.ph'] },
  { name: 'Metrobank', words: ['metrobank'], real: ['metrobank.com.ph'] },
  { name: 'Landbank', words: ['landbank'], real: ['landbank.com', 'lbp-eservices.com'] },
  { name: 'UnionBank', words: ['unionbank'], real: ['unionbankph.com', 'unionbank.com.ph'] },
  { name: 'PayPal', words: ['paypal'], real: ['paypal.com', 'paypal.me'] },
  { name: 'Shopee', words: ['shopee'], real: ['shopee.ph', 'shopee.com', 'shp.ee'] },
  { name: 'Lazada', words: ['lazada'], real: ['lazada.com.ph', 'lazada.com'] },
  { name: 'Microsoft', words: ['microsoft', 'outlook'], real: ['microsoft.com', 'live.com', 'outlook.com', 'office.com'] },
];
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rebrand.ly', 'ow.ly', 's.id', 'shorturl.at', 'rb.gy', 't.ly', 'tiny.cc', 'qr.ae', 'v.gd'];
const CHEAP = ['xyz', 'top', 'icu', 'click', 'live', 'buzz', 'rest', 'cfd', 'sbs', 'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov', 'cam', 'quest', 'monster', 'support', 'vip', 'bond', 'lol'];
const BARE = ['com', 'net', 'org', 'ph', 'me', 'ly', 'co', 'io', 'info', 'biz', 'site', 'online', 'shop', 'store', 'app', 'dev', 'link', 'page', 'web', 'gg', 'to', 'ru', 'cn', ...CHEAP];
const LINK = new RegExp(`(?:https?:\\/\\/|www\\.)[^\\s<>"']+|(?<![\\w@.-])(?:[\\p{L}\\p{N}-]+\\.)+(?:${BARE.join('|')})(?![\\p{L}\\p{N}-])(?:[/?#:][^\\s<>"']*)?`, 'giu');

// Letters that look like others become the same letter: 0 and o, 1, l and i, rn and m.
const ALIKE = { 0: 'o', 1: 'i', l: 'i', '!': 'i', 3: 'e', 4: 'a', 5: 's', $: 's', 7: 't', 8: 'b', 9: 'g', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ɡ: 'g', ο: 'o', α: 'a', ı: 'i' };
const plain = (text) => [...text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')].map((c) => ALIKE[c] || c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w');
function apart(a, b) { // the number of letters to change
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row.at(-1);
}
// The part of an address that somebody has to register.
function owned(host) {
  const parts = host.split('.');
  const deep = parts.length > 2 && parts.at(-1).length === 2 && /^(com|net|org|gov|edu|co|mil)$/.test(parts.at(-2));
  return parts.slice(deep ? -3 : -2).join('.');
}
// "xn--…" back to letters is not worth a table: such a name is suspicious by itself.
function copied(host, shown) {
  const own = owned(host);
  const text = plain(shown);
  const pieces = text.split(/[.-]/).filter(Boolean);
  for (const { name, words = [], short = [], real } of NAMES) {
    if (real.some((r) => own === r || host === r)) return null;
    if (words.some((w) => { const p = plain(w); return text.includes(p) || pieces.some((x) => w.length > 5 && Math.abs(x.length - p.length) < 2 && apart(x, p) === 1); }) || short.some((w) => pieces.includes(plain(w)))) return name;
  }
  return null;
}
function readLink(raw) {
  const found = raw.replace(/[.,;:!?)\]}»”’]+$/, '');
  let url;
  try { url = new URL(/^https?:/i.test(found) ? found : `http://${found}`); } catch { return null; }
  const host = url.hostname.replace(/^www\./, '');
  const shown = found.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].split('@').at(-1).replace(/:\d+$/, '').replace(/^www\./i, '');
  const why = [];
  let score = 0;
  const add = (points, text) => { score += points; why.push(text); };
  const fake = copied(host, shown);
  if (fake) add(70, `Ginagaya ng “${host}” ang ${fake}, pero hindi iyon ang totoong address nito.`);
  if (host.includes('xn--')) add(50, 'May kakaibang letra sa address na mukhang karaniwang letra.');
  if (/^[\d.]+$/.test(host) || host.startsWith('[')) add(60, 'Numero lang ang address at walang pangalan ng site.');
  if (url.username || url.password) add(60, 'May @ sa loob ng link, para maitago ang totoong address.');
  if (SHORTENERS.includes(host)) add(30, `Pinaikling link ang ${host}, kaya hindi makita kung saan ito pupunta.`);
  if (CHEAP.includes(host.split('.').at(-1))) add(25, `Madalas gamitin sa scam ang mga address na nagtatapos sa .${host.split('.').at(-1)}.`);
  if (/\.(apk|exe|scr|bat|msi|js|vbs|jar|dmg)([?#]|$)/i.test(url.pathname)) add(60, 'Nagda-download ng app o program ang link.');
  if (/(login|verify|secure|account|update|confirm|recover|appeal|claim|reward|bonus)/i.test(host.replace(owned(host).split('.')[0], '')) || /-(login|verify|secure|account|update|confirm|support|appeal|claim|reward)|(login|verify|secure|appeal|claim|reward)-/i.test(host)) add(30, 'May salitang gaya ng login, verify o reward sa mismong address.');
  if (host.split('.').length > 4) add(15, 'Sobrang haba ng address.');
  const real = NAMES.some((n) => n.real.some((r) => owned(host) === r || host === r));
  return { link: found, host, score, why, real: real && !score };
}

const SIGNS = [
  [45, /\b(otp|one[- ]time (pin|password)|mpin|cvv|cvc|(verification|security|recovery|login|6[- ]digit) code|authenticator|password|passcode|pin)\b[^.?!]{0,60}\b(send|share|give|enter|provide|confirm|reply|ibigay|isend|i-send|ipadala|pakisend|ilagay|sabihin)\b|\b(send|share|give|enter|provide|confirm|reply with|ibigay|isend|i-send|ipadala|pakisend|pasend|ilagay|sabihin)\b[^.?!]{0,60}\b(otp|mpin|cvv|password|passcode|pin|code)\b/i, 'Humihingi ng password, OTP, PIN o code. Walang totoong kompanya ang hihingi nito sa chat.'],
  [35, /\b(account|page|channel|profile|wallet)\b[^.?!]{0,80}\b(suspend\w*|disabl\w*|delet\w*|terminat\w*|restrict\w*|lock\w*|block\w*|unpublish\w*|deactivat\w*|limited)\b|\b(suspend\w*|disabl\w*|terminat\w*|ma-?ba-?ban|made-?delete|masususpinde|isasara|mabubura)\b[^.?!]{0,80}\b(account|page|channel|profile)\b/i, 'Nananakot na isasara o mawawala ang account o page mo.'],
  [30, /\b(copyright|trademark|community standards|policy|intellectual property)\b[^.?!]{0,60}\b(violat\w*|infring\w*|strike|breach|claim)\b|\b(violat\w*|infring\w*)\b[^.?!]{0,60}\b(copyright|trademark|community|policy|policies|standards|terms)\b/i, 'Nagpapanggap na may nilabag kang patakaran o copyright.'],
  [25, /\b(within|in the next|sa loob ng|in) \d+ ?(hours?|hrs?|oras|minutes?|minuto|days?|araw)\b|\b(urgent|immediately|final (warning|notice)|last chance|agad-agad|agaran|ngayon din|asap)\b/i, 'Minamadali ka para hindi ka makapag-isip.'],
  [35, /\b(you('| ha)?ve (been )?(won|selected|chosen)|congratulations|congrats|nanalo ka|napili ka|claim (your|the|now)|i-?claim|free (gift|load|iphone)|libreng (load|iphone|gcash)|giveaway winner|lucky winner|ayuda)\b/i, 'Nangangako ng premyo, pera o libreng bagay.'],
  [30, /\b(verify|confirm|validate|update|i-?verify|kumpirmahin)\b[^.?!]{0,50}\b(account|identity|page|wallet|details|information|payment)\b/i, 'Pinapa-verify ang account mo.'],
  [35, /\b(double your|guaranteed (profit|income|return)|sure (profit|kita)|kumita ng|earn (php|₱|p)? ?\d[\d,]*[^.?!]{0,30}(day|daily|araw|week)|tumutubo|investment[^.?!]{0,40}(profit|tubo|balik))\b/i, 'Nangangako ng siguradong kita.'],
  [30, /\b(send|transfer|padala|magpadala|bayaran|pay)\b[^.?!]{0,50}\b(processing fee|registration fee|release fee|gcash|gift card|crypto|bitcoin|usdt|load)\b/i, 'Humihingi ng bayad o padala bago ibigay ang ipinangako.'],
  [30, /\b(anydesk|teamviewer|screen ?share|i-?install (mo )?(ito|ang app)|install (this|the) (app|apk))\b/i, 'Pinapa-install ka ng app o pinapabuksan ang screen mo.'],
];
// level: ok, doubt or danger. An “ok” only means that no sign was found.
export function inspect(text) {
  const words = String(text ?? '').slice(0, 5000);
  const links = [...new Set(words.match(LINK) || [])].slice(0, 20).map(readLink).filter(Boolean);
  const said = words.replace(LINK, ' ');
  const signs = SIGNS.filter(([, sign]) => sign.test(said));
  const worst = links.reduce((a, b) => (b.score > (a?.score || 0) ? b : a), null);
  const strange = links.some((l) => !l.real);
  const score = Math.min(100, (worst?.score || 0) + signs.reduce((sum, [points]) => sum + points, 0) + (strange && signs.length ? 15 : 0));
  return { level: score >= 60 ? 'danger' : score >= 25 ? 'doubt' : 'ok', score, reasons: [...new Set([...links.flatMap((l) => l.why), ...signs.map(([, , why]) => why)])], links };
}
