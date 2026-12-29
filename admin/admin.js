import { el, fmtSize, siteUrl } from '../assets/site.js';
import { MAX_FILE, REPO, Site, safeName, sha256, slug, validate } from './github.js';
const $ = (s) => document.querySelector(s);
const KEY = 'site-token';
let site, data, saved, current = -1;
const uploads = new Map();             // trainer object -> {name, bytes}
const store = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } } };
const say = (text, kind = '') => { const m = $('#msg'); m.className = `msg ${kind}`; m.textContent = text; m.hidden = !text; };
const dirty = () => data && (JSON.stringify(data) !== saved || uploads.size > 0);
const today = () => new Date().toLocaleDateString('sv');

$('#token-link').href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Trainer site admin', description: 'ganbaaelmertrainer.online admin page', target_name: REPO.owner, expires_in: '90', contents: 'write' });

async function open(token) {
  const s = new Site(token);
  await s.signIn(); data = await s.load(); saved = JSON.stringify(data); site = s; store.set(token);
  $('#login').hidden = true; $('#panel').hidden = false; $('#out').hidden = false; current = data.trainers.length ? 0 : -1; draw();
}
const why = (e) => ({ 401: 'Token буруу эсвэл хугацаа нь дууссан байна.', 403: 'Энэ token сайтын repo руу бичих эрхгүй байна. Contents: Read and write эрхтэй эсэхийг шалгана уу.', 404: `Token ${REPO.repo} repo-г харахгүй байна. Token үүсгэхдээ уг repo-г сонгосон эсэхээ шалгана уу.`, 409: 'Сайт өөр газраас өөрчлөгдсөн байна. Хуудсаа дахин ачаалаад өөрчлөлтөө дахин оруулна уу.', 422: 'GitHub өөрчлөлтийг хүлээж авсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу.' }[e.status] || `GitHub-тай холбогдож чадсангүй (${e.message}).`);

$('#login').addEventListener('submit', async (e) => {
  e.preventDefault(); const b = $('#login button'); b.disabled = true; say('Шалгаж байна…');
  try { await open($('#token').value.trim()); say(''); $('#token').value = ''; } catch (x) { store.set(null); say(why(x), 'bad'); } finally { b.disabled = false; }
});
$('#out').addEventListener('click', () => { if (dirty() && !confirm('Нийтлээгүй өөрчлөлт бий. Гарах уу?')) return; store.set(null); saved = JSON.stringify(data); uploads.clear(); location.reload(); });
addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });

const field = (label, value, set, o = {}) => {
  const input = el(o.area ? 'textarea' : 'input', { type: o.area ? null : o.type || 'text', rows: o.area, placeholder: o.hint });
  input.value = value ?? ''; input.addEventListener('input', () => { set(input.value); status(); });
  return el('label', { class: o.class || '' }, el('span', {}, label), input);
};
const status = () => { $('#publish').disabled = !dirty(); $('#state').textContent = dirty() ? 'Нийтлээгүй өөрчлөлт байна' : 'Бүх өөрчлөлт нийтлэгдсэн'; };

function draw() {
  $('#items').replaceChildren(...data.trainers.map((t, i) => el('li', {}, el('button', { type: 'button', 'aria-current': i === current ? 'true' : null, onclick: () => { current = i; draw(); } }, t.title || 'Шинэ trainer', el('small', {}, t.hidden ? 'Нуусан' : `Хувилбар ${t.version || '?'}`)))));
  const t = data.trainers[current]; $('#edit').replaceChildren(...(t ? form(t) : [el('p', {}, 'Trainer нэмж эхэлнэ үү.')])); status();
}

function form(t) {
  const isNew = !JSON.parse(saved).trainers.some((x) => x.id === t.id);
  const up = uploads.get(t);
  const fileInfo = el('p', { class: 'fine' }, up ? `Нийтлэхэд бэлэн: ${up.name}, ${fmtSize(up.bytes.length)}` : t.file ? `Одоогийн файл: ${t.file.split('/').pop()}, ${fmtSize(t.size)}` : 'Файл оруулаагүй байна.');
  const pick = el('input', { type: 'file', accept: '.zip,.exe', onchange: async () => {
    const f = pick.files[0]; if (!f) return;
    if (!/\.(zip|exe)$/i.test(f.name)) return say('Zip эсвэл exe файл сонгоно уу.', 'bad');
    if (f.size > MAX_FILE) return say(`Файл хэт том байна. Дээд хэмжээ ${fmtSize(MAX_FILE)}.`, 'bad');
    const bytes = new Uint8Array(await f.arrayBuffer()); uploads.set(t, { name: safeName(f.name), bytes }); t.updated = today(); say(''); draw();
  } });
  const keyRow = (k, i) => el('li', {},
    field('Товч', k.key, (v) => { k.key = v.trim(); }, { class: 'k' }), field('Товчин дээрх үг', k.short, (v) => { k.short = v; }), field('Нэр', k.name, (v) => { k.name = v; }),
    field('Тайлбар', k.desc, (v) => { k.desc = v; }, { class: 'd' }), el('button', { type: 'button', class: 'x', onclick: () => { t.keys.splice(i, 1); draw(); } }, 'Хасах'));
  const logRow = (c, i) => el('li', {},
    field('Хувилбар', c.version, (v) => { c.version = v; }, { class: 'k' }), field('Огноо', c.date, (v) => { c.date = v; }, { type: 'date' }), field('Юу өөрчлөгдсөн', c.text, (v) => { c.text = v; }, { class: 'd' }),
    el('button', { type: 'button', class: 'x', onclick: () => { t.changelog.splice(i, 1); draw(); } }, 'Хасах'));
  const check = (label, get, set) => { const c = el('input', { type: 'checkbox', onchange: () => { set(c.checked); draw(); } }); c.checked = get; return el('label', { class: 'check' }, c, el('span', {}, label)); };
  t.keys ??= []; t.notes ??= []; t.changelog ??= [];
  return [
    el('fieldset', {}, el('legend', {}, 'Үндсэн мэдээлэл'), el('div', { class: 'grid' },
      field('Тоглоомын нэр', t.title, (v) => { t.title = v; if (isNew) { t.id = slug(v); $('#slug input').value = t.id; } }),
      el('div', { id: 'slug' }, field('Хаяг (URL)', t.id, (v) => { t.id = v.trim(); }, { hint: 'my-game' })),
      field('Trainer-ийн хувилбар', t.version, (v) => { t.version = v.trim(); }), field('Шинэчилсэн', t.updated, (v) => { t.updated = v; }, { type: 'date' }),
      field('Дэлгүүр', t.platform, (v) => { t.platform = v; }, { hint: 'Steam' }), field('Тоглоомын хувилбар', t.gameVersion, (v) => { t.gameVersion = v; }),
      field('Товч танилцуулга', t.summary, (v) => { t.summary = v; }, { area: 2, class: 'full' })),
      check('Туршилтын гэж тэмдэглэх', t.status === 'beta', (v) => { t.status = v ? 'beta' : 'stable'; }), check('Сайтаас нуух', !!t.hidden, (v) => { if (v) t.hidden = true; else delete t.hidden; })),
    el('fieldset', {}, el('legend', {}, 'Татах файл'), fileInfo, el('label', {}, el('span', {}, 'Шинэ zip эсвэл exe'), pick)),
    el('fieldset', {}, el('legend', {}, 'Товчнууд'), el('ul', { class: 'rows' }, ...t.keys.map(keyRow)), el('button', { type: 'button', class: 'button quiet', onclick: () => { t.keys.push({ key: '', short: '', name: '', desc: '' }); draw(); } }, 'Товч нэмэх')),
    el('fieldset', {}, el('legend', {}, 'Анхаарах зүйл'), field('Мөр бүр нэг анхааруулга', t.notes.join('\n'), (v) => { t.notes = v.split('\n').map((x) => x.trim()).filter(Boolean); }, { area: 4 })),
    el('fieldset', {}, el('legend', {}, 'Өөрчлөлтүүд'), el('ul', { class: 'rows' }, ...t.changelog.map(logRow)), el('button', { type: 'button', class: 'button quiet', onclick: () => { t.changelog.unshift({ version: t.version, date: today(), text: '' }); draw(); } }, 'Өөрчлөлт нэмэх')),
    el('button', { type: 'button', class: 'x', onclick: () => { if (confirm(`${t.title || 'Энэ trainer'}-ийг устгах уу? Нийтлэхэд файл нь хамт устана.`)) { data.trainers.splice(current, 1); uploads.delete(t); current = Math.min(current, data.trainers.length - 1); draw(); } } }, 'Trainer устгах'),
  ];
}
$('#add').addEventListener('click', () => { data.trainers.push({ id: '', title: '', platform: 'Steam', gameVersion: '', version: '1.0', status: 'beta', updated: today(), summary: '', file: '', size: 0, sha256: '', keys: [], notes: [], changelog: [] }); current = data.trainers.length - 1; draw(); $('#edit input').focus(); });

$('#publish').addEventListener('click', async () => {
  const bad = validate(data.trainers); if (bad.length) return say(bad.join('\n'), 'bad');
  $('#publish').disabled = true; $('#panel').inert = true; say('Нийтэлж байна…');
  try {
    const add = []; const before = JSON.parse(saved).trainers.map((t) => t.file).filter(Boolean);
    const undo = [];
    for (const [t, u] of uploads) { undo.push([t, t.file, t.size, t.sha256]); t.file = `downloads/${t.id}/${u.name}`; t.size = u.bytes.length; t.sha256 = await sha256(u.bytes); add.push({ path: t.file, bytes: u.bytes }); }
    const now = new Set(data.trainers.map((t) => t.file));
    try { await site.publish(data, 'Update trainers from the admin page', { add, remove: before.filter((f) => !now.has(f)) }); }
    catch (e) { for (const [t, f, s, h] of undo) Object.assign(t, { file: f, size: s, sha256: h }); throw e; }
    saved = JSON.stringify(data); uploads.clear(); draw(); say('Нийтлэгдлээ. Сайт дээр гарахыг хүлээж байна, ихэвчлэн нэг минут болно.', 'ok'); waitLive(saved);
  } catch (e) { say(why(e), 'bad'); } finally { $('#panel').inert = false; status(); }
});
async function waitLive(want) {
  for (let i = 0; i < 40 && want === saved; ++i) {
    await new Promise((r) => setTimeout(r, 6000));
    try { const r = await fetch(`${siteUrl('data/trainers.json')}?t=${Date.now()}`, { cache: 'no-store' }); if (JSON.stringify(await r.json()) === want) return say('Сайт шинэчлэгдлээ.', 'ok'); } catch { /* keep waiting */ }
  }
}
const kept = store.get(); if (kept) open(kept).catch((e) => { store.set(null); say(why(e), 'bad'); });
