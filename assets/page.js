import './site.js';
/* The matching cheat lights up when its numpad key is pressed. */
addEventListener('keydown', (e) => { const k = { NumpadAdd: '+', NumpadSubtract: '-' }[e.code] ?? /^Numpad(\d)$/.exec(e.code)?.[1]; const li = k && !e.repeat && document.querySelector(`.cheats [data-key="${CSS.escape(k)}"]`); if (li) { li.classList.add('hit'); setTimeout(() => li.classList.remove('hit'), 600); } });
const b = document.getElementById('copy');
b?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(document.getElementById('sha').textContent); b.textContent = b.dataset.done; } catch { b.textContent = b.dataset.fail; } });
