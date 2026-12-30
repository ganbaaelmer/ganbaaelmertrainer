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
export async function makeCover(file) {
  let img; try { img = await createImageBitmap(file); } catch { throw new Error('Зургийг уншиж чадсангүй. JPG, PNG эсвэл WebP файл сонгоно уу.'); }
  const wide = await webp(crop(img, 1920, 1080)); const poster = await webp(crop(img, 600, 800)); const share = await jpg(crop(img, 1200, 630));
  const px = crop(img, 64, 36).getContext('2d').getImageData(0, 0, 64, 36).data; let r = 0, g = 0, b = 0, best = -1, hue = 0.1; const n = px.length / 4;
  for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; const [h, s, l] = hsl(px[i], px[i + 1], px[i + 2]); const score = s * (1 - Math.abs(l - 0.6) * 1.6); if (score > best) { best = score; hue = h; } }
  const [h, s] = hsl(r / n, g / n, b / n); const bytes = async (x) => new Uint8Array(await x.arrayBuffer());
  return { wide: await bytes(wide), poster: await bytes(poster), share: await bytes(share), url: URL.createObjectURL(poster), ground: hex(h, Math.min(s, 0.5), 0.1), accent: best < 0.12 ? '#ffffff' : hex(hue, 0.95, 0.75) };
}
