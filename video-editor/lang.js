// The language of the site. The pages are written in Tagalog; for English every text is exchanged when it appears, with the pairs of lang-en.js.
// What people write or say themselves (captions, scripts, chats, titles in a box) is never touched, and neither are the hidden editors that other pages read.
document.documentElement.dataset.page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index'; // every page has its colour (app-style.css)
{ let skin = ''; try { skin = localStorage.getItem('skin') || ''; } catch { /* no storage */ } if (skin !== 'dati') document.documentElement.classList.add('term'); if (skin !== 'hacker') document.documentElement.classList.add('jarvis'); let hue = []; try { hue = (localStorage.getItem('jarvis-hue') || '').split(' '); } catch { /* the first look */ } if (hue.length === 4 && hue.every((n) => n !== '' && Number(n) >= 0)) ['--jh', '--ja', '--js', '--jb'].forEach((name, i) => document.documentElement.style.setProperty(name, hue[i])); } // the look, before anything is seen: term.css has the shape of it, skins.css the colours and jarvis.css the hologram
(() => {
  const KEY = 'site-lang'; let kept = ''; try { kept = localStorage.getItem(KEY) || ''; } catch { /* no storage */ }
  const lang = window.top !== window ? 'tl' : kept || (navigator.webdriver ? 'tl' : 'en'); // a machine that works with the pages reads the Tagalog
  const root = document.documentElement; const first = new WeakMap(); // text node -> what stood there first
  window.siteLang = lang;
  // The Tagalog text of an element, for code that reads a button instead of only showing it.
  window.asWritten = (el) => { let out = ''; const walk = (n) => { if (n.nodeType === 3) { const was = first.get(n); out += was && was[1] === n.data ? was[0] : n.data; } else n.childNodes.forEach(walk); }; if (el) walk(el); return out; };
  window.setSiteLang = (to) => { try { localStorage.setItem(KEY, to); } catch { return; } location.reload(); };

  // The switch in the menu of every page.
  addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('site'); if (!menu || window.top !== window) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'site-lang'; b.setAttribute('translate', 'no');
    const strong = document.createElement('strong'); strong.textContent = lang === 'en' ? 'Gawing Tagalog' : 'Switch to English'; const small = document.createElement('small'); small.textContent = lang === 'en' ? 'Website language: English' : 'Wika ng website: Tagalog'; b.append(strong, small);
    b.addEventListener('click', () => window.setSiteLang(lang === 'en' ? 'tl' : 'en')); menu.append(b);
  });
  if (lang !== 'en') return;
  root.lang = 'en'; root.style.visibility = 'hidden'; const show = () => { root.style.visibility = ''; }; setTimeout(show, 2500);

  // Dates come out in English too.
  const swap = (l) => (l === 'fil-PH' || l === 'tl-PH' ? 'en-PH' : l);
  for (const name of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) { const real = Date.prototype[name]; Date.prototype[name] = function (l, o) { return real.call(this, swap(l), o); }; }
  const Real = Intl.DateTimeFormat; const Fake = function (l, o) { return new Real(swap(l), o); }; Fake.prototype = Real.prototype; Fake.supportedLocalesOf = Real.supportedLocalesOf; Intl.DateTimeFormat = Fake;

  /* ---------- the pairs ---------- */
  const exact = new Map(); const low = new Map(); const byWord = new Map(); const known = new Map(); const wordsOf = (t) => t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []; let often = new Map();
  const SMALL = new Set('na ng sa at ang o ito kung may para hindi mga gagawin'.split(' ')); // these mean nothing alone
  window.siteWords = (text) => {
    const forms = [];
    for (const line of text.split('\n')) {
      const cut = line.indexOf('|'); if (cut < 1) continue; const [tl, en] = [line.slice(0, cut), line.slice(cut + 1)];
      if (tl.includes('{0}')) { forms.push([tl, en]); for (const w of new Set(wordsOf(tl.replace(/\{\d\}/g, ' ')))) often.set(w, (often.get(w) || 0) + 1); } else { exact.set(tl, en); const k = tl.toLowerCase(); if (!low.has(k) && tl.split(' ').length <= 5 && !SMALL.has(k)) low.set(k, en); }
    }
    // A form is looked for by its rarest word.
    for (const [tl, en] of forms) {
      const plain = tl.replace(/\{\d\}/g, ' '); const letters = plain.replace(/[^\p{L}]/gu, '').length; const own = wordsOf(plain).filter((w) => !new RegExp(`(\\}${w}|${w}\\{)`, 'i').test(tl)); const word = own.sort((a, b) => often.get(a) - often.get(b))[0] || '';
      const list = byWord.get(word) || []; list.push({ tl, en, letters, re: null, order: null }); byWord.set(word, list);
    }
    for (const list of byWord.values()) list.sort((a, b) => b.letters - a.letters); often = null; start();
  };
  const ready = (f) => { f.order = [...f.tl.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])); f.re = new RegExp(`^${f.tl.split(/\{\d\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)')}$`, 'u'); };
  const NUMBER = /^[\s\d.,:%/×x+$₱()-]*$/;
  function byForm(t) {
    const lists = [...new Set(wordsOf(t))].map((w) => byWord.get(w)).filter(Boolean); if (byWord.has('')) lists.push(byWord.get(''));
    const all = lists.flat().sort((a, b) => b.letters - a.letters);
    for (const f of all) {
      if (!f.re) ready(f); const m = t.match(f.re); if (!m) continue; if (f.letters <= 4 && !m.slice(1).every((x) => NUMBER.test(x))) continue; const parts = {}; let sure = f.letters >= 9;
      f.order.forEach((n, i) => { const got = m[i + 1]; const said = NUMBER.test(got) ? got : inside(got); if (!sure && said === got && !NUMBER.test(got) && !/^[A-Z“"#@][^ ]*$/u.test(got)) parts.bad = true; parts[n] = said; });
      if (parts.bad) continue; return f.en.replace(/\{(\d)\}/g, (_, n) => parts[n] ?? '');
    }
    return null;
  }
  // Short names that were put together from known words: "Pakinggan ang" + "Kahol ng aso", or "Kore, babae, matatag".
  function byPieces(t) {
    const w = t.split(' '); if (w.length > 9) return null; const out = []; let found = 0;
    for (let i = 0; i < w.length;) {
      let hit = 0; for (let n = Math.min(5, w.length - i); n > 0; n--) { const raw = w.slice(i, i + n).join(' '); const [, core, end] = raw.match(/^(.*?)([,.:;]?)$/u); const en = low.get(core.toLowerCase()); if (en === undefined || (n === 1 && core.length < 3)) continue; const big = /^\p{Lu}/u.test(core); out.push((big || /^\p{Lu}\p{Lu}/u.test(en) ? en : en[0].toLowerCase() + en.slice(1)) + end); found += 1; hit = n; break; }
      if (hit) { i += hit; continue; } if (!/^[^\p{L}]*$/u.test(w[i]) && !/^[^\p{L}]?\p{Lu}/u.test(w[i])) return null; out.push(w[i]); i += 1;
    }
    return found ? out.join(' ') : null;
  }
  const inside = (t) => { const lead = t.match(/^\s*/)[0]; const tail = t.slice(lead.length).match(/\s*$/)[0]; const core = t.trim(); const en = core && look(core); return en ? lead + (lead ? en.trimStart() : en) + tail : t; };
  const plain = (p) => { if (!/\p{L}/u.test(p)) return null; if (exact.has(p)) return exact.get(p); const m = p.match(/^(.*?)([.!?…]+)$/u); return m && exact.has(m[1]) ? exact.get(m[1]) + m[2] : null; };
  const unstopped = (p) => { const m = p.match(/^(.*[^.!?…])([.!?…]+)$/u); const en = m && byForm(m[1]); return en ? en + m[2] : null; }; // a form at the end of a sentence
  // One text: as a whole, as a form with numbers in it, sentence by sentence, or as a list. null when nothing is known.
  function look(core) {
    if (known.has(core)) return known.get(core); const flat = core.replace(/\s+/g, ' '); let en = exact.get(flat) ?? null;
    if (en === null && /\p{L}{2}/u.test(flat) && flat.length < 1500) {
      en = byForm(flat);
      if (en === null) for (const [apart, need] of [[/(?<=[.!?…])\s+/u, 1], [/(\s·\s|: |; )/u, 1], [/(, )/u, 2]]) {
        const parts = flat.split(apart); if (parts.length < 2) continue; let found = 0; let missed = 0; const said = parts.map((p) => { const x = plain(p.trim()) ?? (p.length > 12 ? byForm(p.trim()) ?? unstopped(p.trim()) : null); if (x !== null) { found += 1; return x.trim(); } if (/\p{L}{3}/u.test(p) && !/^\p{Lu}[\p{L}\p{N}.-]*$/u.test(p.trim())) missed += 1; return p; });
        if (found >= 1 && (need === 1 || !missed)) { en = said.join(need === 1 && apart.source.startsWith('(?<') ? ' ' : ''); break; }
      }
      if (en === null) en = byPieces(flat);
      if (en === null) { const m = flat.match(/^([\p{Lu}\p{Ll}\p{N} ,'-]+?)([.…:!?]+|\s*[→▾▸×]|\s*\(\d+\))$/u); const x = m && exact.get(m[1]); if (x !== undefined && x !== null) en = x + m[2]; }
    }
    if (known.size > 6000) known.clear(); known.set(core, en); return en;
  }

  /* ---------- the page ---------- */
  const KEEP = 'script,style,textarea,pre,code,[translate=no],[contenteditable=true],#readWords,#captions,[data-lane=captions]'; const NAMES = ['title', 'placeholder', 'aria-label', 'alt', 'label'];
  function word(n) {
    const t = n.data; const was = first.get(n); if (was && was[1] === t) return; if (!/\p{L}/u.test(t)) return; const p = n.parentElement; if (!p || p.closest(KEEP)) return;
    const said = inside(t); if (said !== t) { first.set(n, [t, said]); n.data = said; }
  }
  const named = new WeakMap();
  function names(el) { for (const a of NAMES) { const t = el.getAttribute(a); if (!t) continue; const own = named.get(el) || {}; if (own[a] === t) continue; const said = inside(t); if (said !== t) { own[a] = said; named.set(el, own); el.setAttribute(a, said); } } }
  function all(top) {
    if (top.nodeType === 3) return word(top); if (top.nodeType !== 1) return undefined;
    const walk = document.createTreeWalker(top, 5); for (let n = top; n; n = walk.nextNode()) { if (n.nodeType === 3) word(n); else if (n.hasAttributes?.()) names(n); } return undefined;
  }
  function start() {
    window.siteText = inside; // for words that are painted in a picture
    const watch = new MutationObserver((list) => { for (const m of list) { if (m.type === 'characterData') word(m.target); else if (m.type === 'attributes') names(m.target); else m.addedNodes.forEach(all); } });
    all(root); watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: NAMES });
    for (const name of ['alert', 'confirm', 'prompt']) { const real = window[name].bind(window); window[name] = (text, ...more) => real(String(text ?? '').split('\n').map(inside).join('\n'), ...more); }
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show); else show();
  }
  const s = document.createElement('script'); s.src = 'lang-en.js'; s.addEventListener('error', show); document.head.append(s);
})();
// The files of the site stay on the device (sw.js), so that a page opens at once. A new version is looked for in quiet, and is shown at once only while nobody has touched the page yet; otherwise when the next page opens.
(() => {
  let test = false; try { test = localStorage.getItem('sw-test') === '1'; } catch { /* no storage */ } if (!('serviceWorker' in navigator) || window.top !== window || !/^https?:$/.test(location.protocol) || (navigator.webdriver && !test)) return;
  let touched = false; for (const name of ['pointerdown', 'keydown', 'input']) addEventListener(name, () => { touched = true; }, { capture: true, once: true, passive: true });
  navigator.serviceWorker.addEventListener('message', ({ data }) => { if (!data?.fresh || touched || location.hash.length > 1) return; try { const last = Number(sessionStorage.getItem('fresh-at')) || 0; if (Date.now() - last < 30000) return; sessionStorage.setItem('fresh-at', String(Date.now())); } catch { return; } location.reload(); });
  addEventListener('load', () => { setTimeout(async () => { try { await navigator.serviceWorker.register('sw.js', { type: 'module' }); const work = await navigator.serviceWorker.ready; const here = location.origin + location.pathname; const files = performance.getEntriesByType('resource').map((r) => r.name.split('#')[0]).filter((u) => u.startsWith(location.origin) && !u.includes('/api/')); work.active?.postMessage({ check: [here, ...files] }); } catch (error) { console.warn(error); } }, 2500); });
})();
