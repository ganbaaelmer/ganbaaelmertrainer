// Everything the admin page does on GitHub. No DOM here, so the tests run the same file in Node.
import { GROUND } from '../assets/art.js';
export const REPO = { owner: 'ganbaaelmer', repo: 'ganbaaelmertrainer', branch: 'main' };
export const DATA = 'data/trainers.json';
export const MAX_FILE = 50 * 1024 * 1024;
export class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }

export const toBase64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const fromBase64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
export const sha256 = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const safeName = (n) => n.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[-.]+/, '');
export const slug = (t) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const posterOf = (cover) => cover.replace(/\.webp$/, '-p.webp');
export const shareOf = (cover) => cover.replace(/\.webp$/, '-s.jpg');
/** Every file a list of trainers points at. */
export const filesOf = (trainers) => trainers.flatMap((t) => [t.file, t.mongol?.file, ...(t.cover ? [t.cover, posterOf(t.cover), shareOf(t.cover)] : [])]).filter(Boolean);

/** Returns a list of problems in plain Mongolian; empty means the data can be published. */
export function validate(trainers) {
  const bad = []; const ids = new Set();
  for (const t of trainers) {
    const n = t.title || 'Нэргүй trainer';
    if (!t.title) bad.push('Тоглоомын нэр хоосон байна.');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id || '')) bad.push(`${n}: хаяг зөвхөн жижиг латин үсэг, тоо, зураастай байна.`);
    if (ids.has(t.id)) bad.push(`${n}: ийм хаягтай trainer аль хэдийн бий.`); ids.add(t.id);
    if (t.steam && !/^\d+$/.test(t.steam)) bad.push(`${n}: Steam App ID зөвхөн тоо байна. Дэлгүүрийн хуудасны хаяг дахь /app/ дараах тоо.`);
    if (t.video && !/^[\w-]{11}$/.test(t.video)) bad.push(`${n}: YouTube-ийн линк буруу байна.`);
    if (!t.version && t.status !== 'soon') bad.push(`${n}: trainer-ийн хувилбарыг бичнэ үү.`);
    if (t.mongol && !t.mongol.version) bad.push(`${n}: монгол хэлний хувилбарыг бичнэ үү.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.updated || '')) bad.push(`${n}: огноог сонгоно уу.`);
    if (t.status !== 'soon' && t.file && !(t.keys || []).length) bad.push(`${n}: cheat нэмнэ үү.`);
    if (t.accent && contrast(t.accent, GROUND) < 4.5) bad.push(`${n}: өнгө нь дэвсгэр дээрээ уншигдахгүй байна. Илүү цайвар өнгө сонгоно уу.`);
    const ks = (t.keys || []).map((k) => k.key); if (new Set(ks).size !== ks.length) bad.push(`${n}: нэг товч хоёр удаа орсон байна.`);
    if ((t.keys || []).some((k) => !k.name)) bad.push(`${n}: товч бүр нэртэй байх ёстой.`);
  }
  return bad;
}

export class Site {
  #token; #dataSha = null;
  constructor(token) { this.#token = token; }
  async #api(path, method = 'GET', body) {
    const r = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.repo}${path}`, {
      method, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { Authorization: `Bearer ${this.#token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    });
    const d = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) throw new ApiError(r.status, d?.message || r.statusText);
    return d;
  }
  /** Throws unless this token can write to the site's repository. */
  async signIn() {
    const r = await this.#api('');
    if (!r.permissions?.push) throw new ApiError(403, 'no write access');
  }
  async load() {
    const f = await this.#api(`/contents/${DATA}?ref=${REPO.branch}`);
    this.#dataSha = f.sha; return JSON.parse(fromBase64(f.content));
  }
  /** One commit with the data, the new files and the removals, so the site never shows half an update. */
  async publish(data, message, { add = [], remove = [], text = [] } = {}) {
    const ref = await this.#api(`/git/ref/heads/${REPO.branch}`);
    const head = await this.#api(`/git/commits/${ref.object.sha}`);
    const tree = await this.#api(`/git/trees/${head.tree.sha}?recursive=1`);
    if (tree.tree.find((e) => e.path === DATA)?.sha !== this.#dataSha) throw new ApiError(409, 'changed elsewhere');
    const blob = async (bytes) => (await this.#api('/git/blobs', 'POST', { content: toBase64(bytes), encoding: 'base64' })).sha;
    const entry = (path, sha) => ({ path, mode: '100644', type: 'blob', sha });
    const json = new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n');
    const dataSha = await blob(json); const entries = [entry(DATA, dataSha)];
    for (const [path, content] of text) entries.push({ path, mode: '100644', type: 'blob', content });
    for (const f of add) entries.push(entry(f.path, await blob(f.bytes)));
    const added = new Set([...add.map((f) => f.path), ...text.map(([p]) => p)]);
    for (const p of new Set(remove)) if (!added.has(p) && tree.tree.some((e) => e.path === p)) entries.push(entry(p, null));
    const next = await this.#api('/git/trees', 'POST', { base_tree: head.tree.sha, tree: entries });
    const commit = await this.#api('/git/commits', 'POST', { message, tree: next.sha, parents: [ref.object.sha] });
    await this.#api(`/git/refs/heads/${REPO.branch}`, 'PATCH', { sha: commit.sha, force: false });
    this.#dataSha = dataSha; return commit.sha;
  }
}
