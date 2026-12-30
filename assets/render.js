// Markup shared by the page builder (admin/pages.js) and the browser. No DOM, no network.
import { look } from './art.js';
import { T, tx } from './i18n.js';
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ENT[c]);
const show = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(show).join('') : v == null || v === false ? '' : esc(v));
/** Tagged template: every value is escaped unless it came from html`` itself. */
export const html = (s, ...v) => new Raw(s.reduce((out, part, i) => out + show(v[i - 1]) + part));
export const raw = (s) => new Raw(s);

export const base = (lang) => (lang === 'en' ? '/' : `/${lang}/`);
export const pageOf = (t, lang) => `${base(lang)}trainers/${t.id}/`;
export const theme = (t) => `g-${t.id}`;
export const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const legend = (k) => (k === '-' ? '−' : k);
export const isVideo = (v) => /^[\w-]{11}$/.test(v || '');
export const filmUrl = (v, play) => `https://www.youtube-nocookie.com/embed/${v}?rel=0${play ? '&autoplay=1' : ''}`;
export const isSoon = (t) => t.status === 'soon';
export const hasMongol = (t) => !!t.mongol?.file;
/** Newest first; games that have no trainer yet come after the ones that do. */
export const newest = (list) => list.filter((t) => !t.hidden).sort((a, b) => isSoon(a) - isSoon(b) || b.updated.localeCompare(a.updated) || a.title.localeCompare(b.title));
/** Game titles are set in the display face and sized by length. */
export const titleClass = (s) => { const word = Math.max(...s.split(/\s+/).map((x) => x.length)); return `game-title${s.length > 30 || word > 13 ? ' long' : s.length > 17 || word > 9 ? ' mid' : ''}${/[\u0400-\u04ff]/.test(s) ? ' cy' : ''}`; };

/** The address changes with the file, so an old copy is never served. */
export const fileUrl = (f) => `/${f.file}?v=${(f.sha256 || f.version).slice(0, 8)}`;
const download = (t, L) => (t.file ? html`<a class="button" href="${fileUrl(t)}" download>${L.download}</a>` : html`<span class="button" aria-disabled="true">${L.soon}</span>`);
export function pick(t, lang, page = false) {
  const L = T[lang]; const name = page ? `${t.title} trainer` : t.title;
  const head = page ? html`<h1 class="${titleClass(name)}">${name}</h1>` : html`<h2 class="${titleClass(name)}">${name}</h2>`;
  return html`${head}
<p class="facts"><span class="state ${raw(L.status[t.status] ? t.status : 'stable')}">${L.status[t.status] || L.status.stable}</span><span>${`${t.platform} ${t.gameVersion}`.trim()}</span>${t.keys.length ? html`<span>${L.count(t.keys.length)}</span>` : ''}${t.file ? html`<span>${fmtSize(t.size)}</span><span data-taken="${t.id}" hidden></span>` : ''}</p>
<p class="about">${tx(t.summary, lang)}</p>
<div class="go">${isSoon(t) ? '' : download(t, L)}${hasMongol(t) ? html`<a class="button quiet" href="${page ? '' : pageOf(t, lang)}#mongol">${L.mongol.button}</a>` : ''}${page ? '' : html`<a class="button quiet" href="${pageOf(t, lang)}">${L.details}</a>`}${!page && isVideo(t.video) ? html`<a class="button quiet" href="https://www.youtube.com/watch?v=${t.video}" data-film="${t.video}">${L.watch}</a>` : ''}${page ? html`<button type="button" class="button quiet" id="share" data-to="${L.shareTo}" data-done="${L.shared}" data-fail="${L.copyFail}">${L.share}</button>` : ''}</div>${t.file && !isSoon(t) ? html`
<p class="after" role="status" hidden>${L.after}</p>` : ''}`;
}
export const menu = (t, lang) => html`<h2>${T[lang].cheats}</h2>
<ul>${t.keys.map((k) => html`<li><button type="button" aria-pressed="false" data-key="${k.key}" data-desc="${tx(k.desc, lang) || k.name}"><span class="cap">${legend(k.key)}</span><span>${k.name}</span><b aria-hidden="true">OFF</b></button></li>`)}</ul>
<p class="say" aria-live="polite">${T[lang].try}</p>`;
export const tile = (t, on) => html`<button type="button" class="${theme(t)}" data-id="${t.id}"${on ? raw(' aria-current="true"') : ''}><img src="${look(t).poster}" alt=""><span class="${titleClass(t.title)}">${t.title}</span></button>`;
export const time = (d, lang) => html`<time datetime="${d}">${T[lang].updated.on(d)}</time>`;
export const card = (t, lang) => html`<li class="game ${theme(t)}" data-title="${t.title.toLowerCase()}" data-store="${t.platform}"><a href="${pageOf(t, lang)}"><div class="poster"><img src="${look(t).poster}" alt="" loading="lazy" width="600" height="800">${isSoon(t) ? html`<span class="state soon">${T[lang].status.soon}</span>` : ''}<h3 class="${titleClass(t.title)}">${t.title}</h3><span class="lights" aria-hidden="true">${t.keys.slice(0, 16).map((k) => html`<i data-key="${k.key}"></i>`)}</span></div>
<p class="under"><span>${isSoon(t) ? T[lang].making : T[lang].count(t.keys.length)}</span><span>${t.platform}</span>${isSoon(t) ? '' : html`<span class="fine">${t.status === 'broken' ? T[lang].status.broken : time(t.updated, lang)}<span data-taken="${t.id}" hidden></span></span>`}</p></a></li>`;
