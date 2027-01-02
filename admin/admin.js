import { ART, look } from '../assets/art.js';
import { T } from '../assets/i18n.js';
import { fmtSize, titleClass } from '../assets/render.js';
import { makeCover } from './cover.js';
import { build } from './pages.js';
import { MIN, forget, keep, ready, unlock } from './vault.js';
import { MAX_FILE, REPO, Site, filesOf, posterOf, safeName, sha256, shareOf, slug, validate } from './github.js';
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); }
  n.append(...kids.filter((k) => k != null)); return n;
};
const KEY = 'site-token';
let site, data, saved, current = -1, taken = {}, dragged = -1;   // taken: downloads per game from the counter; dragged: the row that is being moved
const folds = new Set();              // sections of the form that are open
const uploads = new Map();             // trainer object -> {name, bytes}
const packs = new Map();               // trainer object -> {name, bytes}, the Mongolian language
const covers = new Map();              // trainer object -> {wide, poster, url}
const store = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } } };
const say = (text, kind = '') => { const m = $('#msg'); m.className = `msg ${kind}`; m.textContent = text; m.hidden = !text; };
const dirty = () => data && (JSON.stringify(data) !== saved || uploads.size > 0 || packs.size > 0 || covers.size > 0);
const today = () => new Date().toLocaleDateString('sv');

$('#token-link').href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Trainer site admin', description: 'ganbaaelmertrainer.online admin page', target_name: REPO.owner, expires_in: '90', contents: 'write' });

async function open(token, code) {
  const s = new Site(token);
  await s.signIn(); data = await s.load(); saved = JSON.stringify(data); site = s; store.set(token);
  if (code) await keep(token, code);
  $('#login').hidden = $('#unlock').hidden = true; $('#panel').hidden = false; $('#out').hidden = false; current = data.trainers.length ? 0 : -1; draw();
  fetch('/api/downloads').then((r) => (r.ok ? r.json() : {})).then((c) => { taken = c; draw(); }).catch(() => {});
}
const why = (e) => ({ 401: 'Token буруу эсвэл хугацаа нь дууссан байна.', 403: 'Энэ token сайтын repo руу бичих эрхгүй байна. Contents: Read and write эрхтэй эсэхийг шалгана уу.', 404: `Token ${REPO.repo} repo-г харахгүй байна. Token үүсгэхдээ уг repo-г сонгосон эсэхээ шалгана уу.`, 409: 'Сайт өөр газраас өөрчлөгдсөн байна. Хуудсаа дахин ачаалаад өөрчлөлтөө дахин оруулна уу.', 422: 'GitHub өөрчлөлтийг хүлээж авсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу.' }[e.status] || `GitHub-тай холбогдож чадсангүй (${e.message}).`);

/** The code when this browser has been set up, the token form when it has not. */
const gate = () => { const known = ready(); $('#unlock').hidden = !known; $('#login').hidden = known; $(known ? '#code' : '#token').focus(); };
const busy = async (form, work) => { const b = form.querySelector('[type=submit]'); b.disabled = true; say('Шалгаж байна…'); try { await work(); } finally { b.disabled = false; } };

$('#unlock').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const { token, left } = await unlock($('#code').value); $('#code').value = '';
    if (!token) { say(left ? `Код буруу байна. ${left} оролдлого үлдлээ.` : 'Код олон удаа буруу орсон тул хадгалсан token-ийг устгалаа. Төхөөрөмжөө дахин тохируулна уу.', 'bad'); return gate(); }
    try { await open(token); say(''); } catch (x) { if (x.status === 401) { forget(); gate(); } say(x.status === 401 ? 'Token-ийн хугацаа дууссан байна. Шинэ token оруулна уу.' : why(x), 'bad'); }
  });
});
$('#login').addEventListener('submit', (e) => {
  e.preventDefault(); const token = $('#token').value.trim(), code = $('#newcode').value;
  if (/^gh[a-z]_/.test(token)) return say('Энэ token таны бүх repo-д хүрдэг тул энд хадгалахгүй. Дээрх холбоосоор зөвхөн энэ сайтын token үүсгэнэ үү. Тэр нь github_pat_ гэж эхэлдэг.', 'bad');
  if (code.length < MIN) return say(`Нууц код дор хаяж ${MIN} тэмдэгттэй байна.`, 'bad');
  busy(e.target, async () => { try { await open(token, code); say(''); $('#token').value = $('#newcode').value = ''; } catch (x) { store.set(null); say(why(x), 'bad'); } });
});
$('#reset').addEventListener('click', () => { if (!confirm('Энэ browser дахь token-ийг устгаад дахин тохируулах уу? Сайтад өөрчлөлт орохгүй.')) return; forget(); say(''); gate(); });
$('#out').addEventListener('click', () => { if (dirty() && !confirm('Нийтлээгүй өөрчлөлт бий. Гарах уу?')) return; store.set(null); saved = JSON.stringify(data); uploads.clear(); packs.clear(); covers.clear(); location.reload(); });
for (const type of ['dragover', 'drop']) addEventListener(type, (e) => e.preventDefault());   // a missed drop must not open the file
addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });

const field = (label, value, set, o = {}) => {
  const input = el(o.area ? 'textarea' : 'input', { type: o.area ? null : o.type || 'text', rows: o.area, placeholder: o.hint });
  input.value = value ?? ''; input.addEventListener('input', () => { set(input.value); status(); });
  return el('label', { class: o.class || '' }, el('span', {}, label), input);
};
/** English and Mongolian side by side; get() returns the {en, mn} pair. */
const both = (label, get, set, o = {}) => { const v = get(); const pair = v && typeof v === 'object' ? v : { en: v || '', mn: '' }; set(pair); return el('div', { class: `pair ${o.class || ''}` }, field(`${label} (англи)`, pair.en, (x) => { pair.en = x; }, o), field(`${label} (монгол)`, pair.mn, (x) => { pair.mn = x; }, o)); };
const select = (label, value, options, set) => {
  const s = el('select', { onchange: () => { set(s.value); draw(); } }, ...options.map(([v, text]) => el('option', { value: v }, text)));
  s.value = value; return el('label', {}, el('span', {}, label), s);
};
const status = () => { $('#publish').disabled = !dirty(); $('#state').textContent = dirty() ? 'Нийтлээгүй өөрчлөлт байна' : 'Бүх өөрчлөлт нийтлэгдсэн'; };

/** Puts a game in another place. The order of the data is the order on the site. */
function move(from, to, by) {
  const last = data.trainers.length - 1; if (from < 0 || to < 0 || to > last || from === to) return;
  const open = data.trainers[current]; data.trainers.splice(to, 0, ...data.trainers.splice(from, 1)); current = data.trainers.indexOf(open); draw();
  if (by) { const row = $('#items').children[to]; (row.querySelector(`[data-by="${by}"]:enabled`) || row.querySelector('.move :enabled')).focus(); }   // the keyboard stays on the row that moved
}
const arrow = (t, i, by, label) => el('button', { type: 'button', 'data-by': String(by), disabled: i + by < 0 || i + by >= data.trainers.length, title: label, 'aria-label': `${t.title || 'Шинэ trainer'}: ${label.toLowerCase()}`, onclick: () => move(i, i + by, String(by)) }, by < 0 ? '↑' : '↓');
const marks = (i) => { [...$('#items').children].forEach((li, k) => { li.classList.toggle('before', k === i && i < dragged); li.classList.toggle('after', k === i && i > dragged); }); };
/** A row of the list: opens the game, and is dragged or sent up and down. */
const row = (i) => ({
  draggable: 'true', ondragstart: (e) => { dragged = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); e.currentTarget.classList.add('held'); },
  ondragover: (e) => { if (dragged >= 0) { e.dataTransfer.dropEffect = 'move'; marks(i); } }, ondrop: () => { const from = dragged; dragged = -1; move(from, i); }, ondragend: () => { dragged = -1; draw(); },
});

function draw() {
  $('#items').replaceChildren(...data.trainers.map((t, i) => el('li', row(i), el('button', { type: 'button', class: 'open', 'aria-current': i === current ? 'true' : null, onclick: () => { current = i; folds.clear(); draw(); } }, el('img', { src: covers.get(t)?.url || look(t).poster, alt: '', draggable: 'false' }), el('span', {}, t.title || 'Шинэ trainer', el('small', {}, t.hidden ? 'Нуусан' : t.status === 'soon' ? T.mn.status.soon : `Хувилбар ${t.version || '?'}${taken[t.id] ? `, ${taken[t.id].trainer + taken[t.id].mongol} татсан` : ''}`))), el('div', { class: 'move' }, arrow(t, i, -1, 'Дээш зөөх'), arrow(t, i, 1, 'Доош зөөх')))));
  $('#contact').value = data.contact || ''; const t = data.trainers[current]; $('#edit').replaceChildren(...(t ? form(t) : [el('p', {}, 'Trainer нэмж эхэлнэ үү.')])); status();
}

/** A box that takes a file by click or by drag and drop. */
const drop = (label, hint, accept, take) => {
  const input = el('input', { type: 'file', accept, onchange: () => { if (input.files[0]) take(input.files[0]); } });
  const over = (on) => box.classList.toggle('over', on);
  const box = el('label', { class: 'drop', ondragover: () => over(true), ondragleave: () => over(false), ondrop: (e) => { over(false); if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); } }, el('b', {}, label), el('span', {}, hint), input);
  return box;
};
const fold = (id, label, ...kids) => {
  const d = el('details', { class: 'fold', ontoggle: () => { if (d.open) folds.add(id); else folds.delete(id); } }, el('summary', {}, label), el('div', {}, ...kids));
  d.open = folds.has(id); return d;
};

function form(t) {
  const isNew = !JSON.parse(saved).trainers.some((x) => x.id === t.id);
  const up = uploads.get(t); const cover = covers.get(t); const l = look(t); t.title ??= '';
  const fileInfo = up ? `Нийтлэхэд бэлэн: ${up.name}, ${fmtSize(up.bytes.length)}` : t.file ? `Одоо: ${t.file.split('/').pop()}, ${fmtSize(t.size)}` : 'Zip эсвэл exe. Дарж сонго, эсвэл энд чирж оруул.';
  const read = async (f) => {
    if (!/\.(zip|exe)$/i.test(f.name)) return say('Zip эсвэл exe файл сонгоно уу.', 'bad');
    if (f.size > MAX_FILE) return say(`Файл хэт том байна. Дээд хэмжээ ${fmtSize(MAX_FILE)}.`, 'bad');
    say(''); return { name: safeName(f.name), bytes: new Uint8Array(await f.arrayBuffer()) };
  };
  const takeFile = async (f) => { const u = await read(f); if (!u) return; uploads.set(t, u); t.updated = today(); if (t.status === 'soon') t.status = 'beta'; draw(); };
  const takePack = async (f) => { const u = await read(f); if (!u) return; packs.set(t, u); t.mongol ??= { version: '1.0', status: 'beta', file: '', size: 0, sha256: '', about: { en: '', mn: '' }, how: { en: '', mn: '' } }; t.updated = today(); draw(); };
  const m = t.mongol, pack = packs.get(t);
  const takePicture = async (f) => { try { const c = await makeCover(f); covers.set(t, c); t.accent = c.accent; say(''); draw(); } catch (e) { say(e.message, 'bad'); } };
  const preview = el('div', { class: 'poster' }, el('img', { src: cover ? cover.url : l.poster, alt: '' }), el('h3', { class: titleClass(t.title || 'Game') }, t.title || 'Тоглоомын нэр')); preview.style.setProperty('--ground', l.ground);
  const own = !!(cover || t.cover);
  const keyRow = (k, i) => el('li', {},
    field('Товч', k.key, (v) => { k.key = v.trim(); }, { class: 'k' }), field('Нэр', k.name, (v) => { k.name = v; }),
    both('Тайлбар', () => k.desc, (v) => { k.desc = v; }, { class: 'd' }), el('button', { type: 'button', class: 'x', onclick: () => { t.keys.splice(i, 1); draw(); } }, 'Хасах'));
  const logRow = (c, i) => el('li', {},
    field('Хувилбар', c.version, (v) => { c.version = v; }, { class: 'k' }), field('Огноо', c.date, (v) => { c.date = v; }, { type: 'date' }), both('Юу өөрчлөгдсөн', () => c.text, (v) => { c.text = v; }, { class: 'd' }),
    el('button', { type: 'button', class: 'x', onclick: () => { t.changelog.splice(i, 1); draw(); } }, 'Хасах'));
  const check = (label, get, set) => { const c = el('input', { type: 'checkbox', onchange: () => { set(c.checked); draw(); } }); c.checked = get; return el('label', { class: 'check' }, c, el('span', {}, label)); };
  t.keys ??= []; t.changelog ??= []; const notes = { en: (t.notes || []).map((n) => n.en ?? n).join('\n'), mn: (t.notes || []).map((n) => n.mn ?? '').join('\n') };
  const setNotes = () => { const a = notes.en.split('\n'), b = notes.mn.split('\n'); t.notes = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => ({ en: (a[i] || '').trim(), mn: (b[i] || '').trim() })).filter((n) => n.en || n.mn); };
  const color = el('input', { type: 'color', value: l.accent, onchange: () => { t.accent = color.value; draw(); } });
  return [
    el('fieldset', { class: 'look' }, preview, el('div', { class: 'stack' },
      el('div', { class: 'grid' },
        field('Тоглоомын нэр', t.title, (v) => { t.title = v; if (isNew) { t.id = slug(v); $('#slug input').value = t.id; } }, { class: 'full' }),
        field('Trainer-ийн хувилбар', t.version, (v) => { t.version = v.trim(); }), select('Төлөв', t.status, Object.entries(T.mn.status), (v) => { t.status = v; })),
      drop(own || !isNew ? 'Зураг солих' : 'Зураг оруулах', cover ? 'Нийтлэхэд бэлэн.' : 'Хэвтээ, 1920 цэгээс өргөн нь тохиромжтой. Дарж сонго, эсвэл энд чирж оруул.', 'image/*', takePicture),
      own ? el('div', { class: 'own' }, el('label', {}, el('span', {}, 'Товчны өнгө'), color), el('button', { type: 'button', class: 'x', onclick: () => { covers.delete(t); delete t.cover; delete t.accent; draw(); } }, 'Зургийг хасах'))
        : select('Эсвэл бэлэн зураг', ART[t.art] ? t.art : 'coast', Object.entries(ART).map(([k, a]) => [k, a.name]), (v) => { t.art = v; }),
      drop(t.file || up ? 'Trainer файл солих' : 'Trainer файл оруулах', fileInfo, '.zip,.exe', takeFile))),
    el('div', { class: 'folds' },
      fold('info', 'Танилцуулга, тоглоомын мэдээлэл', el('div', { class: 'grid' },
        both('Товч танилцуулга', () => t.summary, (v) => { t.summary = v; }, { area: 3, class: 'full' }),
        field('Дэлгүүр', t.platform, (v) => { t.platform = v; }, { hint: 'Steam' }), field('Тоглоомын хувилбар', t.gameVersion, (v) => { t.gameVersion = v; }),
        field('Steam App ID', t.steam, (v) => { v = v.trim(); if (v) t.steam = v; else delete t.steam; }, { hint: '3768760' }),
        field('Албан ёсны трейлер (YouTube)', t.video, (v) => { v = v.trim(); v = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(v)?.[1] || v; if (v) t.video = v; else delete t.video; }, { hint: 'https://www.youtube.com/watch?v=…' }),
        el('div', { id: 'slug' }, field('Хуудасны хаяг', t.id, (v) => { t.id = v.trim(); }, { hint: 'my-game' })), field('Шинэчилсэн', t.updated, (v) => { t.updated = v; }, { type: 'date' })),
        check('Сайтаас нуух', !!t.hidden, (v) => { if (v) t.hidden = true; else delete t.hidden; })),
      fold('mongol', `Монгол хэл (${m ? m.version : 'байхгүй'})`,
        drop(m ? 'Монгол хэлний файл солих' : 'Монгол хэлний файл оруулах', pack ? `Нийтлэхэд бэлэн: ${pack.name}, ${fmtSize(pack.bytes.length)}` : m?.file ? `Одоо: ${m.file.split('/').pop()}, ${fmtSize(m.size)}` : 'Тоглоомд монгол хэл суулгадаг zip эсвэл exe.', '.exe,.zip', takePack),
        ...(m ? [el('div', { class: 'grid' }, field('Хувилбар', m.version, (v) => { m.version = v.trim(); }), select('Төлөв', m.status, Object.entries(T.mn.status).filter(([k]) => k !== 'soon'), (v) => { m.status = v; }),
          field('Орчуулсан хувь', m.done, (v) => { const n = Math.round(Number(v)); if (n > 0 && n <= 100) m.done = n; else delete m.done; }, { type: 'number', hint: 'Хоосон бол харагдахгүй' }),
          both('Юу нь монгол вэ', () => m.about, (v) => { m.about = v; }, { area: 3, class: 'full' }), both('Тоглоом дотор яаж сонгох вэ', () => m.how, (v) => { m.how = v; }, { area: 2, class: 'full' })),
        el('button', { type: 'button', class: 'x', onclick: () => { delete t.mongol; packs.delete(t); draw(); } }, 'Монгол хэлийг хасах')] : [])),
      fold('keys', `Cheat-үүд (${t.keys.length})`, el('ul', { class: 'rows' }, ...t.keys.map(keyRow)), el('button', { type: 'button', class: 'button quiet', onclick: () => { t.keys.push({ key: '', name: '', desc: { en: '', mn: '' } }); draw(); } }, 'Cheat нэмэх')),
      fold('notes', `Анхаарах зүйл (${(t.notes || []).length})`, el('p', { class: 'fine' }, 'Мөр бүр нэг анхааруулга. Хоёр хэлний мөрүүд дарааллаараа тохирно.'), el('div', { class: 'pair' }, field('Англи', notes.en, (v) => { notes.en = v; setNotes(); }, { area: 6 }), field('Монгол', notes.mn, (v) => { notes.mn = v; setNotes(); }, { area: 6 }))),
      fold('log', `Өөрчлөлтүүд (${t.changelog.length})`, el('ul', { class: 'rows' }, ...t.changelog.map(logRow)), el('button', { type: 'button', class: 'button quiet', onclick: () => { t.changelog.unshift({ version: t.version, date: today(), text: { en: '', mn: '' } }); draw(); } }, 'Өөрчлөлт нэмэх'))),
    el('button', { type: 'button', class: 'x', onclick: () => { if (confirm(`${t.title || 'Энэ trainer'}-ийг устгах уу? Нийтлэхэд файл нь хамт устана.`)) { data.trainers.splice(current, 1); uploads.delete(t); packs.delete(t); covers.delete(t); current = Math.min(current, data.trainers.length - 1); draw(); } } }, 'Trainer устгах'),
  ];
}
$('#contact').addEventListener('input', (e) => { data.contact = e.target.value.trim(); status(); });
$('#add').addEventListener('click', () => { data.trainers.unshift({ id: '', title: '', platform: 'Steam', gameVersion: '', version: '1.0', status: 'beta', updated: today(), summary: { en: '', mn: '' }, art: Object.keys(ART)[data.trainers.length % Object.keys(ART).length], file: '', size: 0, sha256: '', keys: [], notes: [], changelog: [] }); current = 0; folds.clear(); folds.add('info').add('keys'); draw(); $('#edit input').focus(); });

$('#publish').addEventListener('click', async () => {
  const bad = validate(data.trainers); if (data.contact && !/^(https:\/\/|mailto:)\S+$/.test(data.contact)) bad.push('Холбоо барих линк https:// эсвэл mailto: гэж эхлэх ёстой.'); if (bad.length) { folds.add('info').add('keys'); draw(); say(bad.join('\n'), 'bad'); return scrollTo(0, 0); }
  $('#publish').disabled = true; $('#panel').inert = true; say('Нийтэлж байна…');
  try {
    const add = []; const before = filesOf(JSON.parse(saved).trainers);
    const undo = [];
    for (const [t, u] of uploads) { undo.push([t, t.file, t.size, t.sha256]); t.file = `downloads/${t.id}/${u.name}`; t.size = u.bytes.length; t.sha256 = await sha256(u.bytes); add.push({ path: t.file, bytes: u.bytes }); }
    const undoPacks = [];
    for (const [t, u] of packs) { undoPacks.push([t.mongol, { file: t.mongol.file, size: t.mongol.size, sha256: t.mongol.sha256 }]); Object.assign(t.mongol, { file: `downloads/${t.id}/${/mongol/i.test(u.name) ? '' : 'Mongol-'}${u.name}`, size: u.bytes.length, sha256: await sha256(u.bytes) }); add.push({ path: t.mongol.file, bytes: u.bytes }); }
    const oldCover = [...covers.keys()].map((t) => [t, t.cover]);
    for (const [t, c] of covers) { t.cover = `covers/${t.id}-${(await sha256(c.wide)).slice(0, 8)}.webp`; add.push({ path: t.cover, bytes: c.wide }, { path: posterOf(t.cover), bytes: c.poster }, { path: shareOf(t.cover), bytes: c.share }); }
    const now = new Set(filesOf(data.trainers));
    const pages = build(data); const old = [...build(JSON.parse(saved)).keys()].filter((p) => !pages.has(p));
    try { await site.publish(data, 'Update trainers from the admin page', { add, text: [...pages], remove: [...before.filter((f) => !now.has(f)), ...old] }); }
    catch (e) { for (const [t, f, s, h] of undo) Object.assign(t, { file: f, size: s, sha256: h }); for (const [m, was] of undoPacks) Object.assign(m, was); for (const [t, c] of oldCover) { if (c) t.cover = c; else delete t.cover; } throw e; }
    saved = JSON.stringify(data); uploads.clear(); packs.clear(); draw(); covers.clear(); status(); say('Нийтлэгдлээ. Сайт дээр гарахыг хүлээж байна, ихэвчлэн нэг минут болно.', 'ok'); waitLive(saved);
  } catch (e) { say(why(e), 'bad'); } finally { $('#panel').inert = false; status(); }
});
async function waitLive(want) {
  for (let i = 0; i < 40 && want === saved; ++i) {
    await new Promise((r) => setTimeout(r, 6000));
    try { const r = await fetch(`/data/trainers.json?t=${Date.now()}`, { cache: 'no-store' }); if (JSON.stringify(await r.json()) === want) return say('Сайт шинэчлэгдлээ.', 'ok'); } catch { /* keep waiting */ }
  }
}
const kept = store.get(); if (kept) open(kept).catch((e) => { store.set(null); gate(); say(why(e), 'bad'); }); else gate();
