import './site.js';
const b = document.getElementById('copy');
b?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(document.getElementById('sha').textContent); b.textContent = b.dataset.done; } catch { b.textContent = b.dataset.fail; } });
