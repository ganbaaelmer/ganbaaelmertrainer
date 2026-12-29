import { betaTag, downloadButton, el, failed, fmtSize, loadTrainers, numpad } from './site.js';
const $ = (s) => document.querySelector(s);
const id = new URLSearchParams(location.search).get('id');
const facts = (o) => el('dl', { class: 'facts' }, ...Object.entries(o).filter(([, v]) => v).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
try {
  const t = (await loadTrainers()).find((x) => x.id === id);
  if (!t) { $('#title').textContent = 'Ийм trainer олдсонгүй'; $('#lead').replaceChildren(el('a', { href: '../#trainers' }, 'Бүх trainer-ийг үзэх')); }
  else {
    document.title = `${t.title} trainer`;
    $('#title').replaceChildren(t.title); $('#lead').textContent = t.summary;
    $('#get').replaceChildren(downloadButton(t), el('span', { class: 'fine' }, t.file ? `Trainer ${t.version}, ${fmtSize(t.size)}` : `Trainer ${t.version}`, betaTag(t)));
    if (t.keys.length) $('#pad').replaceChildren(numpad(t));
    $('#sheet').hidden = false;
    $('#facts').replaceChildren(facts({ 'Тоглоом': `${t.title}, ${t.platform}`, 'Тоглоомын хувилбар': t.gameVersion, 'Trainer-ийн хувилбар': t.version, 'Шинэчилсэн': t.updated, 'Файл': t.file ? t.file.split('/').pop() : '', 'SHA-256': t.sha256 }));
    $('#notes').replaceChildren(...(t.notes || []).map((n) => el('li', {}, n)));
    $('#notes').closest('div').hidden = !(t.notes || []).length;
    $('#log').replaceChildren(...(t.changelog || []).map((c) => el('li', {}, el('strong', {}, `${c.version} (${c.date})`), el('p', {}, c.text))));
    $('#log').closest('div').hidden = !(t.changelog || []).length;
  }
} catch (e) { console.error(e); $('#lead').replaceChildren(failed()); }
