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
const top = document.querySelector('.top'); const solid = () => top.classList.toggle('solid', scrollY > 24);
addEventListener('scroll', solid, { passive: true }); solid();
