// The first line of a video, looked at without AI: fixed rules, at once and free. Pure.
const GREETS = /^(hi|hello|hey|hoy guys|kumusta|kamusta|magandang (araw|umaga|hapon|gabi)|good (morning|day|evening)|welcome|mga ka)\b/i;
const SLOW = /^(isang araw|isang gabi|noong|noon|ngayong araw|sa video(ng)? ito|ngayon ay|pag-uusapan|alam mo ba|alam niyo ba|once upon|in this video|today|did you know|\d{4}\b)/i;
const HEAT = /\b(patay|namatay|nawala|naglaho|sigaw|sumigaw|takot|dugo|multo|anino|dilim|bawal|huwag|wag|lihim|sikreto|mali|niloko|iniwan|nahuli|bigla|biglang|sumabog|nasunog|walang|hindi|huli|una|pinaka\w+|never|dead|died|secret|lost|blood|stop|wrong|nobody|suddenly|last|worst|vanished|don't|ghost|shadow)\b/i;
const WHO = /\b(ako|ko|akin|siya|niya|sila|nila|ikaw|mo|lolo|lola|nanay|tatay|ina|ama|anak|kapatid|asawa|bata|babae|lalaki|kaibigan|guro|doktor|pulis|i|my|he|his|she|her|they|you|mother|father|man|woman|boy|girl|kid)\b/i;
const DOES = /\b(nag\w+|na[a-z]{4,}|um[a-z]{3,}|\w*um\w{3,}|tum\w+|kum\w+|bum\w+|gum\w+|pum\w+|lum\w+|sum\w+|\w+ed|\w+s)\b/i;
export function hookCheck(text) {
  const t = String(text || '').trim(); const first = t.match(/^[^.!?…]+[.!?…]*/)?.[0].trim() || ''; const n = first ? first.split(/\s+/).length : 0; const checks = [
    { id: 'haba', ok: n >= 3 && n <= 10, worth: 25, good: `${n} salita, kayang basahin sa isang segundo`, bad: n > 10 ? `${n} salita. Bawasan hanggang 10` : 'Masyadong maikli. Lagyan ng tao at nangyayari' },
    { id: 'simula', ok: n > 0 && !GREETS.test(first) && !SLOW.test(first), worth: 25, good: 'Diretso sa nangyayari', bad: 'Mabagal ang simula. Alisin ang pagbati o pasakalye' },
    { id: 'init', ok: HEAT.test(first) || /\d/.test(first), worth: 20, good: 'May panganib, lihim o bilang', bad: 'Walang tensiyon. Sabihin kung ano ang mali o kakaiba' },
    { id: 'tao', ok: WHO.test(first), worth: 15, good: 'May taong masusundan', bad: 'Walang tao. Sino ang nasa kuwento?' },
    { id: 'galaw', ok: DOES.test(first), worth: 15, good: 'May nangyayari na', bad: 'Walang kilos. Magsimula sa ginagawa o nangyari' },
  ];
  return { first, score: n ? checks.reduce((s, c) => s + (c.ok ? c.worth : 0), 0) : 0, checks };
}
export const gradeOf = (score) => (score >= 80 ? ['Malakas', 'good'] : score >= 55 ? ['Puwede pa', 'half'] : ['Mahina', 'low']);
