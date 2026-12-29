// Shared by the public pages: loads the trainer list and draws the interactive numpad.
export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.filter((k) => k != null));
  return n;
};
const root = new URL('../', import.meta.url);
export const siteUrl = (p) => new URL(p, root).href;

export async function loadTrainers() {
  const r = await fetch(siteUrl('data/trainers.json'), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`trainers.json: ${r.status}`);
  return (await r.json()).trainers.filter((t) => !t.hidden);
}
export const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const pageOf = (t) => siteUrl(`trainer/?id=${encodeURIComponent(t.id)}`);
export const betaTag = (t) => (t.status === 'beta' ? el('span', { class: 'tag' }, 'Туршилтын') : null);

export function downloadButton(t, label = 'Татах') {
  if (!t.file) return el('span', { class: 'button', 'aria-disabled': 'true' }, 'Файл удахгүй');
  return el('a', { class: 'button', href: siteUrl(t.file), download: true }, label);
}

// Physical numpad, row by row: [legend, extra class]
const LAYOUT = [['Num'], ['/'], ['*'], ['-'], ['7'], ['8'], ['9'], ['+', 'tall'], ['4'], ['5'], ['6'], ['1'], ['2'], ['3'], ['Enter', 'tall'], ['0', 'wide'], ['.']];

export function numpad(t) {
  const out = el('div', { class: 'readout', 'aria-live': 'polite' }, el('strong', {}, 'Numpad-аа дараад үз'), el('span', {}, 'Товч бүр нэг боломж. Дахин дарвал унтарна.'));
  const buttons = new Map();
  const say = (k, on) => out.replaceChildren(el('strong', {}, k.name + (on ? '' : ' унтарлаа')), el('span', {}, k.desc || ''));
  const press = (k) => {
    const b = buttons.get(k.key); const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on); say(k, on);
  };
  const keys = el('div', { class: 'keys' });
  for (const [legend, extra = ''] of LAYOUT) {
    const k = t.keys.find((x) => x.key === legend);
    if (!k) { keys.append(el('div', { class: `key blank ${extra}`, 'aria-hidden': 'true' }, el('b', {}, legend === '*' ? '×' : legend))); continue; }
    const b = el('button', { class: `key ${extra}`, type: 'button', 'aria-pressed': 'false', 'aria-label': `Numpad ${legend}: ${k.name}`, onclick: () => press(k) },
      el('b', {}, legend === '-' ? '−' : legend), el('small', {}, k.short || k.name));
    buttons.set(k.key, b); keys.append(b);
  }
  const codes = { NumpadAdd: '+', NumpadSubtract: '-' };
  addEventListener('keydown', (e) => {
    if (e.repeat || e.target.matches?.('input,textarea')) return;
    const key = codes[e.code] ?? /^Numpad(\d)$/.exec(e.code)?.[1]; const k = t.keys.find((x) => x.key === key);
    if (k) { e.preventDefault(); press(k); }
  });
  return el('div', { class: 'pad', role: 'group', 'aria-label': `${t.title}: товчнууд` }, out, keys);
}
export const failed = () => el('p', { class: 'oops' }, 'Trainer-ийн жагсаалт ачаалагдсангүй. Интернэтээ шалгаад хуудсаа дахин ачаална уу.');
