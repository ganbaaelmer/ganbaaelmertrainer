import { look } from './art.js';
import { counts, showCounts } from './counts.js';
import { filmUrl, menu, pageOf, pick, shown, theme } from './render.js';
import { L, calm, lang } from './site.js';
const $ = (s) => document.querySelector(s);
const rail = $('#rail'); const tiles = rail ? [...rail.children] : [];
let games = null, now = tiles[0]?.dataset.id;
const load = () => (games ??= fetch('/data/trainers.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => shown(d.trainers)).catch((e) => { games = null; throw e; }));

/* The cheat menu: click a row or press the real numpad key. */
const flip = (b) => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.lastElementChild.textContent = on ? 'ON' : 'OFF'; $('.say').textContent = b.dataset.desc; wave(b); };
/** Light runs through the keys from the one that was pressed. */
function wave(b) {
  if (calm) return; const all = [...document.querySelectorAll('#menu .cap')], from = all.indexOf(b.firstElementChild);
  all.forEach((c, i) => c.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.22)', filter: 'brightness(1.5)' }, { transform: 'none', filter: 'none' }], { duration: 320, delay: Math.abs(i - from) * 38, easing: 'ease-out' }));
}
$('#menu')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) flip(b); });

/* The official trailer opens in a dialog; the player only loads when someone asks for it. */
const film = $('#film');
$('#pick').addEventListener('click', (e) => {
  const a = e.target.closest('[data-film]'); if (!a || !film.showModal || e.ctrlKey || e.metaKey) return; e.preventDefault();
  const f = document.createElement('iframe'); f.className = 'film'; f.title = L.film; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.src = filmUrl(a.dataset.film, true); film.append(f); film.showModal();
});
film.addEventListener('close', () => film.querySelector('iframe')?.remove());
film.addEventListener('click', (e) => { if (e.target === film || e.target.closest('button')) film.close(); });

/** Puts the new backdrop over the old one once it has loaded. */
async function backdrop(src) {
  const box = $('#art'), old = [...box.children], img = new Image(); img.src = src; img.alt = ''; box.dataset.want = src; await img.decode().catch(() => {});
  if (box.dataset.want !== src) return;
  box.append(img); img.getBoundingClientRect(); img.classList.add('on'); setTimeout(() => old.forEach((o) => o.remove()), 700);
}
async function select(id, focus) {
  if (id === now) return; now = id;
  for (const b of tiles) { const on = b.dataset.id === id; if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); if (on) { rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); if (focus) b.focus({ preventScroll: true }); } }
  try {
    const t = (await load()).find((g) => g.id === id); if (id !== now || !t) return;
    backdrop(look(t).wide); document.documentElement.className = theme(t);
    $('#pick').innerHTML = pick(t, lang); $('#menu').innerHTML = menu(t, lang); $('#menu').hidden = !t.keys.length; showCounts($('#pick'));
  } catch (e) { console.error(e); $('#pick .about').textContent = L.failed; }
}
const step = (d) => { if (tiles.length) { const i = tiles.findIndex((b) => b.dataset.id === now); select(tiles[(i + d + tiles.length) % tiles.length].dataset.id, rail.contains(document.activeElement)); } };
rail?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.id); });
rail?.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });

/* The little game loads when its section comes near. */
let play = null; const near = new IntersectionObserver((s) => { if (s.some((x) => x.isIntersecting)) { near.disconnect(); import('./play.js').then((m) => { play = m; }).catch(console.error); } }, { rootMargin: '600px' }); near.observe($('#try'));

/* The backdrop leans a little towards the pointer. */
if (!calm && matchMedia('(hover:hover)').matches) $('.stage').addEventListener('pointermove', (e) => { const a = $('#art').style; a.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)); a.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3)); });

const onStage = () => scrollY < innerHeight * 0.8;
addEventListener('keydown', (e) => {
  if (film.open || e.ctrlKey || e.altKey || e.metaKey || e.target.matches?.('input,textarea,select')) return;
  if (play?.key(e)) return e.preventDefault();
  const key = { NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.' }[e.code] ?? /^Numpad(\d)$/.exec(e.code)?.[1];
  if (key !== undefined) { const b = onStage() && [...document.querySelectorAll('#menu button')].find((x) => x.dataset.key === key); if (b) { e.preventDefault(); if (!e.repeat) { flip(b); b.scrollIntoView({ block: 'nearest' }); } } }
  else if ((e.code === 'ArrowRight' || e.code === 'ArrowLeft') && tiles.length && onStage()) { e.preventDefault(); step(e.code === 'ArrowRight' ? 1 : -1); }
  else if (e.key === '/' && $('#find')) { e.preventDefault(); $('#find').focus(); }
});
/* Gamepad: d-pad or bumpers change the game, A opens it. */
let pad = null, held = [];
const poll = () => {
  const p = pad !== null && navigator.getGamepads()[pad]; if (!p) { pad = null; return; }
  const b = p.buttons.map((x) => x.pressed); const hit = (i) => b[i] && !held[i];
  if (onStage() && document.hasFocus()) { if (hit(15) || hit(5)) step(1); if (hit(14) || hit(4)) step(-1); if (hit(0) && now) location.href = pageOf({ id: now }, lang); }
  held = b; requestAnimationFrame(poll);
};
addEventListener('gamepadconnected', (e) => { if (pad === null) { pad = e.gamepad.index; held = e.gamepad.buttons.map((x) => x.pressed); poll(); } });

/* Search, store filter and order work on the cards that are already on the page. */
let numbers = {}; const taken = (c) => numbers[c.querySelector('[data-taken]')?.dataset.taken]?.trainer || 0;
counts().then((c) => { numbers = c; const b = $('[data-sort=top]'); if (b) b.hidden = !Object.keys(c).length; }); showCounts();
const list = $('#list'), cards = [...list.querySelectorAll('.game')], slots = [...list.querySelectorAll('.slot')]; const f = { q: '', store: '', sort: 'own' };
const draw = () => {
  const by = { az: (a, b) => a.dataset.title.localeCompare(b.dataset.title), top: (a, b) => taken(b) - taken(a), new: (a, b) => b.dataset.date.localeCompare(a.dataset.date) }[f.sort], order = by ? [...cards].sort(by) : cards; let n = 0;
  for (const c of order) { const on = c.dataset.title.includes(f.q) && (!f.store || c.dataset.store === f.store); c.hidden = !on; n += on; list.append(c); }
  for (const s of slots) { s.hidden = !!(f.q || f.store); list.append(s); } $('#none').hidden = n > 0;
};
$('#find')?.addEventListener('input', (e) => { f.q = e.target.value.trim().toLowerCase(); draw(); });
for (const group of document.querySelectorAll('.tools .chips')) group.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sort) f.sort = b.dataset.sort; else f.store = b.dataset.store; for (const x of group.children) x.setAttribute('aria-pressed', x === b); draw(); });
