// Runs on every public page.
import { T } from './i18n.js';
export const lang = document.documentElement.lang === 'mn' ? 'mn' : 'en';
export const L = T[lang];
/** "Updated 2026-12-30" becomes "Updated today" and so on. */
export function relativeTimes(node = document) {
  const now = new Date();
  for (const e of node.querySelectorAll('time')) {
    const [y, m, d] = e.dateTime.split('-').map(Number); const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(y, m - 1, d)) / 864e5);
    e.textContent = days <= 0 ? L.updated.today : days === 1 ? L.updated.yesterday : days < 31 ? L.updated.days(days) : L.updated.on(e.dateTime);
  }
}
relativeTimes();
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Cards tilt under the pointer. */
if (!calm && matchMedia('(hover:hover)').matches) for (const p of document.querySelectorAll('.game .poster')) {
  p.addEventListener('pointermove', (e) => { const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; for (const [k, v] of [['--rx', `${(0.5 - y) * 14}deg`], ['--ry', `${(x - 0.5) * 16}deg`], ['--gx', `${x * 100}%`], ['--gy', `${y * 100}%`]]) p.style.setProperty(k, v); });
  p.addEventListener('pointerleave', () => { for (const k of ['--rx', '--ry']) p.style.removeProperty(k); });
}
const top = document.querySelector('.top'); const solid = () => top.classList.toggle('solid', scrollY > 24);
addEventListener('scroll', solid, { passive: true }); solid();
/* What to do with the file, as soon as someone takes it. */
addEventListener('click', (e) => { const a = e.target.closest?.('a[download]'); const p = a?.closest('.pick,.tongue')?.querySelector('.after'); if (p) p.hidden = false; });
