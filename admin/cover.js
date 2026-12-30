import { GROUND } from '../assets/art.js';
import { contrast } from './github.js';
// Turns a picked picture into the sizes the site uses (page, card, link preview in chats), and reads its colours.
const hex = (h, s, l) => { const f = (n) => { const k = (n + h * 12) % 12; const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2; const h = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };

function crop(img, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.max(w / img.width, h / img.height); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); return c;
}
const jpg = (canvas) => new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.84));
async function webp(canvas) {
  const b = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82));
  if (b?.type !== 'image/webp') throw new Error('Энэ хөтөч зургийг хувиргаж чадахгүй байна. Chrome эсвэл Edge ашиглана уу.');
  return b;
}
/** The colour that stands out most in the picture, as bright as it has to be to be read on the page. */
export function accentOf(px) {
  const bins = new Float64Array(24); for (let i = 0; i < px.length; i += 4) { const [h, s, l] = hsl(px[i], px[i + 1], px[i + 2]); bins[Math.floor(h * 24) % 24] += s * s * Math.max(0, 1 - Math.abs(l - 0.55) * 1.8); }
  const top = bins.indexOf(Math.max(...bins)); if (bins[top] < px.length / 4 * 0.004) return '#ffd93b';
  let l = 0.6, c; do c = hex((top + 0.5) / 24, 0.98, l); while (contrast(c, GROUND) < 6 && (l += 0.03) < 0.9); return c;
}
export async function makeCover(file) {
  let img; try { img = await createImageBitmap(file); } catch { throw new Error('Зургийг уншиж чадсангүй. JPG, PNG эсвэл WebP файл сонгоно уу.'); }
  const wide = await webp(crop(img, 1920, 1080)); const poster = await webp(crop(img, 600, 800)); const share = await jpg(crop(img, 1200, 630));
  const bytes = async (x) => new Uint8Array(await x.arrayBuffer());
  return { wide: await bytes(wide), poster: await bytes(poster), share: await bytes(share), url: URL.createObjectURL(poster), accent: accentOf(crop(img, 64, 36).getContext('2d').getImageData(0, 0, 64, 36).data) };
}
