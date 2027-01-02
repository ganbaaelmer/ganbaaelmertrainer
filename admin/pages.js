// Builds every public page from data/trainers.json, so search engines and visitors get finished HTML.
// Runs in the admin page on publish and in Node (tools/build.mjs).
import { look } from '../assets/art.js';
import { LANGS, T, tx } from '../assets/i18n.js';
import { base, card, fileUrl, fmtSize, hasMongol, html, isSoon, isVideo, legend, menu, pageOf, pick, raw, shown, theme, tile } from '../assets/render.js';
export const SITE = 'https://ganbaaelmertrainer.online';
const ld = (o) => raw(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`);

function shell({ lang, path, title, about, cls, art, image, script, structured, body, contact, stamp }) {
  const L = T[lang]; const url = (l) => SITE + base(l) + path; const other = LANGS.find((l) => l !== lang); const home = base(lang);
  return `${html`<!doctype html>
<html lang="${lang}" class="${cls}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; frame-src https://store.steampowered.com https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'; object-src 'none'">
<title>${title}</title>
<meta name="description" content="${about}">
<link rel="canonical" href="${url(lang)}">
${LANGS.map((l) => html`<link rel="alternate" hreflang="${l}" href="${url(l)}">
`)}<link rel="alternate" hreflang="x-default" href="${url('en')}">
<meta property="og:site_name" content="${L.brand}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}"><meta property="og:url" content="${url(lang)}"><meta property="og:image" content="${SITE}${image}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="preload" href="/assets/fonts/tektur-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${art ? html`<link rel="preload" href="${art}" as="image" fetchpriority="high">
` : ''}<link rel="stylesheet" href="/assets/style.css"><link rel="stylesheet" href="/assets/games.css?v=${stamp}">
<script type="module" src="/assets/${script}"></script>
${ld(structured)}
</head>
<body>
<a class="skip" href="#main">${L.skip}</a><div class="strip" aria-hidden="true"></div>
<header class="top"><div class="wrap"><a class="brand" href="${home}"><img src="/assets/icon.svg" alt="" width="34" height="34"><span>Ganbaa Elmer <i>Trainer</i></span></a>
<nav><a href="${home}#games">${L.nav[0]}</a><a href="${home}#try">${L.nav[1]}</a><a href="${home}#how">${L.nav[2]}</a><a href="${home}#faq">${L.nav[3]}</a><a class="lang" href="${base(other)}${path}" lang="${other}" hreflang="${other}">${L.other}</a></nav></div></header>
<main id="main" tabindex="-1">
${body}
</main>
<footer><div class="wrap"><p class="made">Developed with <span class="heart" role="img" aria-label="love">♥</span> by Ganbaa</p><p>${L.legal}</p><p>${contact ? html`<a href="${contact}">${L.contact}</a>` : ''}<a href="/admin/">${L.admin}</a></p></div></footer>
</body>
</html>
`}`;
}
const stageArt = (t) => html`<div class="art" id="art">${t ? html`<img class="on" src="${look(t).wide}" alt="" fetchpriority="high">` : ''}</div>`;

/** A numpad with the keys that do something in the little game lit up. */
function tryIt(L) {
  const P = L.play; const lit = (k, cls = '') => html`<button type="button" class="key ${cls}" data-key="${k}"${raw(/\d/.test(k) ? ' aria-pressed="false"' : '')} aria-label="${legend(k)} ${P.keys[k][0]}: ${P.keys[k][1]}"><b>${legend(k)}</b> <span>${P.keys[k][0]}</span></button>`; const dead = (k, cls = '') => html`<span class="key dead ${cls}" aria-hidden="true"><b>${k}</b></span>`;
  return html`<section class="try" id="try"><div class="wrap">
<div class="intro"><h2>${L.what}</h2><p class="about">${L.whatText}</p><p class="about">${P.text}</p></div>
<div class="play"><div class="screen"><canvas id="game" tabindex="-1" role="img" aria-label="${P.game}"></canvas><div class="veil" id="veil"><p></p><button type="button" class="button" id="go">${P.start}</button></div></div>
<div class="told"><p id="hint" aria-live="polite">${P.aim}</p><button type="button" class="link" id="mute">${P.sound[0]}</button></div></div>
<div class="desk"><div class="pad" id="pad" role="group" aria-label="${P.pad}">${dead('Num', 'lock')}${dead('/')}${dead('*')}${lit('-')}${dead('7')}${dead('8')}${dead('9')}${lit('+', 'tall')}${lit('4')}${lit('5')}${lit('6')}${lit('1')}${lit('2')}${lit('3')}${dead('↵', 'tall')}${dead('0', 'broad')}${dead('.')}</div></div>
</div></section>`;
}

function homePage(games, lang, { contact, stamp }) {
  const L = T[lang]; const t = games[0]; const stores = [...new Set(games.map((g) => g.platform).filter(Boolean))].sort();
  const chip = (group, value, label, on) => html`<button type="button" data-${raw(group)}="${value}" aria-pressed="${on ? 'true' : 'false'}">${label}</button>`;
  const spare = Math.max(1, 4 - games.length);
  const body = html`<section class="stage" aria-label="${L.chosen}">${stageArt(t)}
<div class="wrap"><h1>${L.h1.split(/(\S+-\S+)/).map((w, i) => (i % 2 ? html`<span class="nb">${w}</span>` : w))}</h1>
<div class="pick" id="pick">${t ? pick(t, lang) : html`<h2 class="mid">${L.empty}</h2>`}</div>
${t ? html`<div class="menu" id="menu"${t.keys.length ? '' : raw(' hidden')}>${menu(t, lang)}</div>` : ''}
${games.length > 1 ? html`<div class="rail" id="rail" role="group" aria-label="${L.pickGame}">${games.slice(0, 12).map((g, i) => tile(g, !i))}</div>` : ''}</div>
</section>
<section class="block wrap" id="games"><h2>${L.games}</h2><p class="fine total" data-taken="*" hidden></p>
${games.length > 3 ? html`<div class="tools"><input class="find" id="find" type="search" placeholder="${L.find}" aria-label="${L.find}" autocomplete="off">${stores.length > 1 ? html`<div class="chips">${chip('store', '', L.all, true)}${stores.map((s) => chip('store', s, s))}</div>` : ''}<div class="chips">${chip('sort', 'own', L.chosenOrder, true)}${chip('sort', 'new', L.newest)}<button type="button" data-sort="top" aria-pressed="false" hidden>${L.popular}</button>${chip('sort', 'az', L.az)}</div></div>
` : ''}<ul class="games" id="list">${games.map((g) => card(g, lang))}<li class="slot"><h3>${L.next}</h3><p class="fine">${L.nextText}</p>${contact ? html`<a href="${contact}">${L.ask}</a>` : ''}</li>${Array.from({ length: spare - 1 }, () => html`<li class="slot" aria-hidden="true"></li>`)}</ul>
<p class="none" id="none" hidden>${L.none}</p></section>
<dialog id="film" aria-label="${L.film}"><button type="button" class="link">${L.close}</button></dialog>
${tryIt(L)}
<section class="block wrap" id="how"><h2>${L.how}</h2>
<ol class="steps">${L.steps.map(([h, p]) => html`<li><h3>${h}</h3><p>${p}</p></li>`)}</ol></section>
<section class="block wrap" id="faq"><h2>${L.faq}</h2>
<div class="faq">${L.qa.map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}</div></section>`;
  return shell({ lang, path: '', title: L.homeTitle, about: L.homeAbout, cls: t ? theme(t) : '', art: t && look(t).wide, image: '/assets/share.jpg', script: 'home.js', contact, stamp, body,
    structured: { '@type': 'WebSite', name: L.brand, url: SITE + base(lang), inLanguage: lang } });
}

/** The download that puts Mongolian into the game, with how to use it. */
function mongol(t, lang) {
  const L = T[lang], M = L.mongol, m = t.mongol; const steps = M.steps.map(([h, p]) => [h, p || tx(m.how, lang)]);
  return html`<section class="block wrap tongue" id="mongol"><div class="split"><h2>${M.title}</h2><div><p class="about">${tx(m.about, lang)}</p>
<p class="facts"><span class="state ${raw(L.status[m.status] ? m.status : 'stable')}">${L.status[m.status] || L.status.stable}</span>${m.done ? html`<span>${M.done(m.done)}</span>` : ''}<span>${fmtSize(m.size)}</span><span data-taken="${t.id}" data-kind="mongol" hidden></span></p>
<div class="go"><a class="button" href="${fileUrl(m)}" download>${M.download}</a></div><p class="after" role="status" hidden>${L.after}</p></div></div>
<ol class="steps three">${steps.map(([h, p]) => html`<li><h3>${h}</h3><p>${p}</p></li>`)}</ol>
<p class="fine">${M.undo}</p><p class="fine sum">${L.specs.sha}: ${m.sha256}</p></section>
`;
}

function gamePage(t, games, lang, { contact, stamp }) {
  const L = T[lang]; const S = L.specs; const soon = isSoon(t); const notes = (t.notes || []).map((n) => tx(n, lang)).filter(Boolean); const log = t.changelog || []; const more = games.filter((g) => g !== t).slice(0, 4);
  const specs = [[S.store, t.platform], [S.game, t.gameVersion], [S.trainer, t.version], [S.updated, t.updated], [S.system, 'Windows 64-bit'], [S.file, t.file && `${t.file.split('/').pop()}, ${fmtSize(t.size)}`]].filter(([, v]) => v);
  const body = html`<section class="stage short">${stageArt(t)}<div class="wrap"><div class="pick">${pick(t, lang, true)}</div></div></section>
${hasMongol(t) ? mongol(t, lang) : ''}<div class="block wrap detail"><div>
${isVideo(t.video) ? html`<section><h2>${L.film}</h2><a class="film cue" href="https://www.youtube.com/watch?v=${t.video}" data-film="${t.video}"><img src="${look(t).wide}" alt="" loading="lazy"><span class="button">${L.watch}</span></a></section>
` : ''}${/^\d+$/.test(t.steam || '') ? html`<section><h2>${L.official}</h2><iframe class="steam" src="https://store.steampowered.com/widget/${t.steam}/" title="${t.title}, Steam" loading="lazy"></iframe></section>
` : ''}${t.keys.length ? html`<section><h2>${L.cheats}</h2><ul class="cheats">${t.keys.map((k) => html`<li data-key="${k.key}"><span class="cap"><span class="sr">${L.key} </span>${legend(k.key)}</span><div><h3>${k.name}</h3>${tx(k.desc, lang) ? html`<p>${tx(k.desc, lang)}</p>` : ''}</div></li>`)}</ul></section>` : ''}</div><div>
${notes.length ? html`<section><h2>${L.notes}</h2><ul class="notes">${notes.map((n) => html`<li>${n}</li>`)}</ul></section>
` : ''}${soon ? '' : html`<section><h2>${L.file}</h2><dl class="specs">${specs.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}${t.sha256 ? html`<div><dt>${S.sha}</dt><dd><span id="sha">${t.sha256}</span><br><button type="button" class="link" id="copy" data-done="${L.copied}" data-fail="${L.copyFail}">${L.copy}</button></dd></div>` : ''}</dl></section>`}
${log.length ? html`<section><h2>${L.news}</h2><ul class="log">${log.map((c) => html`<li><h3>${c.version} (${c.date})</h3><p>${tx(c.text, lang)}</p></li>`)}</ul></section>` : ''}</div></div>
${soon ? '' : html`<section class="block wrap"><h2>${L.how}</h2>
<ol class="steps">${L.steps.map(([h, p]) => html`<li><h3>${h}</h3><p>${p}</p></li>`)}</ol></section>
`}${more.length ? html`<section class="block wrap"><h2>${L.more}</h2><ul class="games">${more.map((g) => card(g, lang))}</ul></section>` : ''}`;
  return shell({ lang, path: `trainers/${t.id}/`, title: soon ? L.soonTitle(t) : L.title(t), about: soon ? L.soonAbout(t) : L.about(t), cls: theme(t), art: look(t).wide, image: look(t).share, script: 'page.js', contact, stamp, body,
    structured: soon ? { '@type': 'WebPage', name: L.soonTitle(t), description: L.soonAbout(t), url: SITE + pageOf(t, lang), inLanguage: lang, dateModified: t.updated } : { '@type': 'SoftwareApplication', name: `${t.title} trainer`, description: tx(t.summary, lang), applicationCategory: 'UtilitiesApplication', operatingSystem: 'Windows 10, Windows 11', softwareVersion: t.version, dateModified: t.updated, url: SITE + pageOf(t, lang), inLanguage: lang, isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, ...(t.file ? { downloadUrl: `${SITE}/${t.file}`, fileSize: fmtSize(t.size) } : {}) } });
}

/** Changes with the content, so a cached copy is never used for new colours. */
const hash = (s) => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
/** path -> text for everything generated from the data. */
export function build(data) {
  const games = shown(data.trainers); const out = new Map(); const contact = /^(https:\/\/|mailto:)/.test(data.contact || '') ? data.contact : ''; const map = [];
  const css = games.map((t) => { const l = look(t); return `.${theme(t)}{--accent:${l.accent}}\n`; }).join(''); const extra = { contact, stamp: hash(css) };
  for (const lang of LANGS) {
    const dir = base(lang).slice(1); out.set(`${dir}index.html`, homePage(games, lang, extra)); map.push([SITE + base(lang), games[0]?.updated]);
    for (const t of games) { out.set(`${dir}trainers/${t.id}/index.html`, gamePage(t, games, lang, extra)); map.push([SITE + pageOf(t, lang), t.updated]); }
  }
  out.set('assets/games.css', css);
  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${map.map(([u, d]) => `<url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  return out;
}
