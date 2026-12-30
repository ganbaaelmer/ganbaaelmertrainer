// How often the files were taken. The counter stands in front of /downloads/ at Cloudflare; when it does not answer, nothing is shown.
import { L, lang } from './site.js';
let asked;
export const counts = () => (asked ??= fetch('/api/downloads').then((r) => (r.ok && /json/.test(r.headers.get('content-type')) ? r.json() : {})).catch(() => ({})));
const number = new Intl.NumberFormat(lang);
/** Fills every [data-taken="game"] under the node; "*" is everything together. */
export async function showCounts(node = document) {
  const c = await counts();
  for (const e of node.querySelectorAll('[data-taken]')) {
    const all = e.dataset.taken === '*'; const n = all ? Object.values(c).reduce((s, g) => s + g.trainer + g.mongol, 0) : c[e.dataset.taken]?.[e.dataset.kind || 'trainer'] || 0;
    e.hidden = !n; e.textContent = (all ? L.takenAll : L.taken)(number.format(n), n);
  }
}
