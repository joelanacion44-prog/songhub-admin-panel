// The six departments on the floor of the 3D office: a rug of light in their colour with their name on it, and what can be asked of every bot.
import { GROUPS, TABLES } from './hall-plan.js';

// word: a text in the language of the site. Returns { step(t, working) }: a rug shines while somebody of that table works.
export function createZones(T, scene, word) {
  const rugs = TABLES.map((t) => {
    const g = GROUPS[t.group]; const c = Object.assign(document.createElement('canvas'), { width: 768, height: 640 }); const x = c.getContext('2d');
    x.fillStyle = g.color; x.globalAlpha = 0.2; x.beginPath(); x.roundRect(10, 10, 748, 620, 54); x.fill(); x.globalAlpha = 0.95; x.strokeStyle = g.color; x.lineWidth = 7; x.stroke();
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const name = word(g.name).toUpperCase(); let size = 66; do { x.font = `850 ${size}px Archivo, sans-serif`; size -= 3; } while (x.measureText(name).width > 640 && size > 30); x.fillText(name, 384, 562);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const paint = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 });
    const rug = new T.Mesh(new T.PlaneGeometry(6.5, 5.4).rotateX(-Math.PI / 2), paint); rug.position.set(t.x, 0.014, t.z + 0.42); rug.renderOrder = -1; scene.add(rug); return { paint, bots: g.bots };
  });
  return { step(t, working) { for (const r of rugs) { const busy = r.bots.some((id) => working.has(id)); r.paint.opacity = busy ? 0.86 + Math.sin(t * 4) * 0.14 : 0.66; } } };
}
// The coat of every bot, as on its picture art/hq-<id>.webp.
export const COATS = { manager: '#3b77e7', admin: '#e96208', security: '#3676ee', it: '#ccb3da', research: '#7cc80c', seo: '#e5337c', translate: '#ec317a', revise: '#2bcfae', editor: '#f4d20e', edit: '#ee4f3d', caption: '#9c3ee0', broll: '#c3d40f', gen: '#f6a418', music: '#e92874', sfx: '#86d40d', export: '#fad414', schedule: '#216fee', posting: '#4cb2f5', repurpose: '#f051ae', analysis: '#f8a31c', comment: '#2ccfc3', dm: '#23c2c9', ads: '#ea387d', night: '#1f65df' };
// Two orders for every bot, ready to press.
export const ASK = {
  manager: ['Ano ang dapat unahin ngayon?', 'Ibuod ang nagawa ninyo'], admin: ['Ano ang bago ngayong araw?', 'Tawagin silang lahat'], security: ['Ligtas ba ang site ngayon?', 'Paano umiwas sa phishing?'], it: ['May sira ba ngayon?', 'Bakit mabagal ang site?'],
  research: ['Bigyan mo ako ng 3 ideya', 'Ano ang uso ngayon?'], seo: ['Gumawa ng 5 title', 'Anong hashtags ang bagay?'], translate: ['Isalin sa English ang title ko', 'Gawing Taglish ang script ko'], revise: ['Paikliin ang script ko', 'Palakasin ang unang linya'],
  editor: ['Paano ko mapapaganda ang video ko?', 'Anong haba ang bagay?'], edit: ['Anong effects ang bagay?', 'Paano ang magandang transition?'], caption: ['Anong style ng captions ang malakas?', 'Gaano karaming salita bawat linya?'], broll: ['Anong B-roll ang kailangan?', 'Saan ako kukuha ng clip?'],
  gen: ['Anong style ang bagay sa kuwento?', 'Mag-isip ng eksena'], music: ['Anong musika ang bagay?', 'Gaano kalakas ang musika?'], sfx: ['Anong tunog sa hook?', 'Saan maglalagay ng tunog?'], export: ['Anong laki ang pang-TikTok?', 'Bakit malabo ang export?'],
  posting: ['Isulat ang caption ng post', 'Kailan dapat mag-post?'], schedule: ['Ano ang naka-schedule?', 'Gumawa ng plano sa isang linggo'], repurpose: ['Gawing 3 post ang isang video', 'Gawing carousel ang script'], night: ['Ano ang ginagawa sa 24/7?', 'Ano ang natapos kagabi?'],
  analysis: ['Kumusta ang views ko?', 'Bakit bumagsak ang video?'], comment: ['Sumulat ng sagot sa comment', 'Anong unang comment ang maganda?'], dm: ['Sumulat ng sagot sa chat', 'Paano sasagot sa galit?'], ads: ['Isulat ang text ng ads', 'Sino ang dapat targetin?'],
};
