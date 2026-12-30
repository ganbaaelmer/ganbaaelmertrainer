import { showCounts } from './counts.js';
import { filmUrl } from './render.js';
import { L } from './site.js';
showCounts();
/* The matching cheat lights up when its numpad key is pressed. */
addEventListener('keydown', (e) => { const k = { NumpadAdd: '+', NumpadSubtract: '-' }[e.code] ?? /^Numpad(\d)$/.exec(e.code)?.[1]; const li = k && !e.repeat && document.querySelector(`.cheats [data-key="${CSS.escape(k)}"]`); if (li) { li.classList.add('hit'); setTimeout(() => li.classList.remove('hit'), 600); } });
const b = document.getElementById('copy');
b?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(document.getElementById('sha').textContent); b.textContent = b.dataset.done; } catch { b.textContent = b.dataset.fail; } });
/* On a phone the link goes to a friend through the phone's own share sheet, on a computer it is copied. */
const share = document.getElementById('share'), phone = navigator.share && matchMedia('(pointer:coarse)').matches; const here = document.querySelector('link[rel=canonical]').href;
if (share && phone) share.textContent = share.dataset.to;
share?.addEventListener('click', async () => { if (phone) return navigator.share({ title: document.title, url: here }).catch(() => {}); try { await navigator.clipboard.writeText(here); share.textContent = share.dataset.done; } catch { share.textContent = share.dataset.fail; } });
/* YouTube is only asked when someone wants to see the trailer. */
document.querySelector('.cue')?.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey) return; e.preventDefault(); const f = document.createElement('iframe'); f.className = 'film'; f.title = L.film; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.src = filmUrl(e.currentTarget.dataset.film, true); e.currentTarget.replaceWith(f); f.focus();
});
