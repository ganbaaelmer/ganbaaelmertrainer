import { betaTag, downloadButton, el, failed, fmtSize, loadTrainers, numpad, pageOf } from './site.js';
const $ = (s) => document.querySelector(s);
const row = (t) => el('li', {},
  el('div', {}, el('h3', {}, el('a', { href: pageOf(t) }, t.title), betaTag(t)),
    el('p', {}, `${t.keys.length ? t.summary : ''}`),
    el('p', { class: 'fine' }, `${t.platform} ${t.gameVersion} хувилбарт. Шинэчилсэн ${t.updated}.`)),
  downloadButton(t));

try {
  const all = (await loadTrainers()).sort((a, b) => b.updated.localeCompare(a.updated));
  const list = $('#list'), find = $('#find');
  const draw = (q = '') => {
    const hit = all.filter((t) => t.title.toLowerCase().includes(q.trim().toLowerCase()));
    list.replaceChildren(...(hit.length ? hit.map(row) : [el('li', {}, el('p', {}, all.length ? 'Ийм нэртэй trainer алга. Өөр үгээр хайгаад үз.' : 'Одоогоор trainer нэмээгүй байна.'))]));
  };
  draw();
  if (all.length > 4) { find.hidden = false; find.addEventListener('input', () => draw(find.value)); }
  const t = all[0];
  if (t) {
    $('#get').replaceChildren(downloadButton(t, `${t.title} trainer татах`),
      el('span', { class: 'fine' }, `Trainer ${t.version}, ${t.platform} ${t.gameVersion}-д`, el('br'), t.file ? `Windows 64-bit, ${fmtSize(t.size)}` : 'Windows 64-bit'));
    $('#pad').replaceChildren(numpad(t));
  }
} catch (e) { console.error(e); $('#list').replaceChildren(el('li', {}, failed())); }
