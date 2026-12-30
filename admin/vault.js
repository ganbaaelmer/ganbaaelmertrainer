// The GitHub token never leaves this browser. It is stored encrypted with the owner's short code, so the code only works on a device that was set up.
// A code for every visitor cannot live in a static site: a short one is guessed in seconds from the public files.
const KEY = 'site-vault'; const ROUNDS = 600000; export const TRIES = 5; export const MIN = 4;
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))); const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (v) => localStorage.setItem(KEY, JSON.stringify(v));
async function derive(code, salt) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const ready = () => !!read();
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };
export async function keep(token, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  write({ salt: b64(salt), iv: b64(iv), box: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(code, salt), new TextEncoder().encode(token))), tries: 0 });
}
/** Returns the token, or {left} after a wrong code. The stored token is erased when no tries are left. */
export async function unlock(code) {
  const v = read(); if (!v) return { left: 0 };
  v.tries += 1; write(v);                                  // counted first, so closing the page does not give a free try
  try {
    const token = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(v.iv) }, await derive(code, un64(v.salt)), un64(v.box)));
    write({ ...v, tries: 0 }); return { token };
  } catch { if (v.tries >= TRIES) forget(); return { left: Math.max(0, TRIES - v.tries) }; }
}
