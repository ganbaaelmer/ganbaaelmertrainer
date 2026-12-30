// The playable explanation of what a trainer does: drones shoot at a turret, and the numpad next to it switches real cheats on.
// Loaded only when the section comes near. Everything is drawn here, no images.
import { L } from './site.js';
const P = L.play; const $ = (s) => document.querySelector(s);
const box = $('#try'), canvas = $('#game'), g = canvas.getContext('2d'), pad = $('#pad'), veil = $('#veil'), go = $('#go'), hint = $('#hint'), mute = $('#mute');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const C = { 1: '#ff5f6d', 2: '#ff9f43', 3: '#ffd93b', 4: '#9be84a', 5: '#2fe3a4', 6: '#35d0ff', 8: '#b48bff', 9: '#ff7ad9' };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MAG = 12, RESERVE = 36;

let W = 960, H = 540, k = 1;                              // world size and pixels per world unit
let on = {}, speed = 1, state = 'idle', shown = false, last = 0, frame = 0;
let s = null, best = 0; try { best = Number(localStorage.getItem('best')) || 0; } catch { /* private mode */ }
const fresh = () => ({ t: 0, hp: 100, mag: MAG, reserve: RESERVE, reload: 0, cool: 0, score: 0, clean: true, drones: [], bolts: [], bits: [], beams: [], next: 0.4, aim: { x: W * 0.62, y: H * 0.4 }, fire: false, hurt: 0, told: {} });
const base = () => ({ x: W / 2, y: H - 46 });

/* Sound: the same two beeps the trainers make. */
let audio = null, quiet = false; try { quiet = localStorage.getItem('quiet') === '1'; } catch { /* private mode */ }
function tone(from, to, time, gain, type = 'square') {
  if (quiet) return; try { audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch { return; }
  const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  v.gain.setValueAtTime(gain, t); v.gain.exponentialRampToValueAtTime(0.0001, t + time); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + time);
}
const showMute = () => { mute.textContent = P.sound[quiet ? 1 : 0]; };
mute.addEventListener('click', () => { quiet = !quiet; showMute(); try { localStorage.setItem('quiet', quiet ? '1' : '0'); } catch { /* private mode */ } tone(880, 880, 0.07, 0.05); }); showMute();

const say = (text) => { if (hint.textContent !== text) hint.textContent = text; };
const tell = (id, text) => { if (!s.told[id]) { s.told[id] = true; say(text); } };

/* Cheats */
const names = Object.keys(P.keys).filter((x) => x.length === 1 && x >= '1' && x <= '9');
function press(key) {
  const b = pad.querySelector(`[data-key="${CSS.escape(key)}"]`); if (!b) return false;
  b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 130); ripple(b);
  if (key === '+' || key === '-') {
    speed = clamp(speed + (key === '+' ? 0.25 : -0.25), 0.25, 2); tone(key === '+' ? 880 : 440, key === '+' ? 880 : 440, 0.07, 0.05); say(P.speed(speed.toFixed(2).replace(/0$/, '')));
    pad.dataset.speed = speed === 1 ? '' : speed > 1 ? '+' : '-';
  } else if (names.includes(key)) {
    on[key] = !on[key]; b.setAttribute('aria-pressed', String(on[key])); tone(on[key] ? 880 : 440, on[key] ? 880 : 440, 0.07, 0.05);
    say(names.every((n) => on[n]) ? P.all : (on[key] ? P.on : P.off)(P.keys[key][1])); if (s && on[key]) s.clean = false;
    if (s && on[key] && key === '1') s.hp = 100; if (s && on[key] && (key === '2' || key === '3')) { s.reload = 0; s.mag = MAG; }
  }
  return true;
}
/** Light runs outwards from the pressed key, like on a keyboard with a light under every key. */
function ripple(from) {
  if (calm) return; const a = from.getBoundingClientRect();
  for (const b of pad.children) { const r = b.getBoundingClientRect(); const d = Math.hypot(r.x + r.width / 2 - a.x - a.width / 2, r.y + r.height / 2 - a.y - a.height / 2); b.animate([{ filter: 'none' }, { filter: 'brightness(1.75) saturate(1.3)' }, { filter: 'none' }], { duration: 380, delay: d * 1.1, easing: 'ease-out' }); }
}
pad.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) press(b.dataset.key); });

/* Play */
function start() { s = fresh(); state = 'play'; veil.hidden = true; for (const n of names) if (on[n]) s.clean = false; say(P.aim); canvas.focus({ preventScroll: true }); const under = pad.getBoundingClientRect().top > canvas.getBoundingClientRect().bottom; canvas.closest('.play').scrollIntoView({ block: under ? 'start' : 'nearest', behavior: calm ? 'auto' : 'smooth' }); wake(); }
function pause() { if (state !== 'play') return; state = 'pause'; s.fire = false; go.textContent = P.resume; $('#veil p').textContent = ''; veil.hidden = false; }
function over() {
  state = 'over'; s.fire = false; if (s.clean && s.score > best) { best = s.score; try { localStorage.setItem('best', best); } catch { /* private mode */ } }
  $('#veil p').textContent = `${P.over(Math.round(s.t))} ${P.score}: ${s.score}.${best ? ` ${P.best(best)}` : ''}`; go.textContent = P.again; veil.hidden = false; say(on[1] ? '' : P.overHint); tone(330, 70, 0.6, 0.06);
}
go.addEventListener('click', () => { if (state === 'pause') { state = 'play'; veil.hidden = true; say(P.aim); wake(); } else start(); });

function spawn() {
  const big = s.score > 60 && Math.random() < 0.25, left = Math.random() < 0.5;
  s.drones.push({ x: left ? -40 : W + 40, y: rnd(H * 0.14, H * 0.5), tx: rnd(W * 0.12, W * 0.88), r: big ? 30 : 20, hp: big ? 7 : 3, max: big ? 7 : 3, big, c: big ? C[8] : [C[5], C[6], C[9]][Math.floor(rnd(0, 3))], cool: rnd(1, 2.2), p: rnd(0, TAU), hit: 0 });
}
const size = (d) => d.r * (on[6] ? 1.9 : 1);
function burst(x, y, c, n, v) { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; ++i) { const a = rnd(0, TAU), q = rnd(0.2, 1) * v; s.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, life: rnd(0.35, 0.8), c, r: rnd(2, 6) }); } }
function kill(d) { d.dead = true; s.score += d.big ? 30 : 10; if (!on[2]) s.reserve = Math.min(RESERVE, s.reserve + 3); burst(d.x, d.y, d.c, on[4] ? 44 : 20, on[4] ? 420 : 240); tone(on[4] ? 200 : 320, 60, 0.22, 0.05, 'sawtooth'); }
function shoot() {
  const b = base(), dx = s.aim.x - b.x, dy = Math.min(s.aim.y - b.y, -20), n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, mx = b.x + ux * 44, my = b.y + uy * 44;
  let hit = null, far = 1400;
  for (const d of s.drones) { const t = (d.x - mx) * ux + (d.y - my) * uy; if (t < 0 || t > far) continue; if (Math.hypot(d.x - mx - ux * t, d.y - my - uy * t) < size(d) + 5) { hit = d; far = t; } }
  s.beams.push({ x1: mx, y1: my, x2: mx + ux * far, y2: my + uy * far, life: 0.09 }); s.cool = 0.13; if (!on[3]) s.mag -= 1; tone(on[4] ? 260 : 620, 140, 0.06, 0.018);
  if (hit) { hit.hp -= on[4] ? 99 : 1; hit.hit = 0.1; if (hit.hp <= 0) kill(hit); else burst(mx + ux * far, my + uy * far, hit.c, 4, 120); }
}
function tick(dt) {
  s.t += dt; const b = base(); s.cool -= dt; s.hurt = Math.max(0, s.hurt - dt * 2.5);
  if (on[1]) s.hp = 100;
  if (s.reload > 0) { s.reload -= dt; if (s.reload <= 0) { const take = on[2] ? MAG : Math.min(MAG, s.reserve); s.mag = take; if (!on[2]) s.reserve -= take; } }
  else if (s.mag <= 0) { if (on[2] || s.reserve > 0) { s.reload = 1.3; tell('reload', P.reload); } else tell('empty', P.empty); }
  if (s.auto && s.drones.length) { const d = s.drones.reduce((m, x) => (Math.hypot(x.x - b.x, x.y - b.y) < Math.hypot(m.x - b.x, m.y - b.y) ? x : m)); s.aim = { x: d.x, y: d.y }; }
  if (s.fire && s.cool <= 0 && s.reload <= 0 && s.mag > 0) shoot();
  s.next -= dt; if (s.next <= 0 && s.drones.length < 9) { spawn(); s.next = Math.max(0.6, 1.7 - s.t * 0.018); }
  for (const d of s.drones) {
    d.p += dt * 2; d.hit -= dt; if (Math.abs(d.tx - d.x) < 12) d.tx = rnd(W * 0.1, W * 0.9); d.x += Math.sign(d.tx - d.x) * (d.big ? 55 : 95) * dt; d.y += Math.sin(d.p) * 26 * dt;
    d.cool -= dt; if (d.cool <= 0) { d.cool = rnd(1.4, 2.6); if (!on[5] && d.x > 0 && d.x < W) { const a = Math.atan2(b.y - d.y, b.x - d.x); s.bolts.push({ x: d.x, y: d.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, dmg: d.big ? 18 : 10 }); } }
  }
  for (const q of s.bolts) {
    q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > H + 20) q.dead = true;
    if (!q.dead && Math.hypot(q.x - b.x, q.y - b.y) < 36) { q.dead = true; if (on[1]) burst(q.x, q.y, C[1], 8, 200); else { s.hp -= q.dmg; s.hurt = 1; burst(q.x, q.y, '#ffffff', 8, 160); tone(170, 90, 0.12, 0.05); if (s.hp < 55) tell('low', P.low); if (s.hp <= 0) { s.hp = 0; over(); } } }
  }
  for (const p of s.bits) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } for (const q of s.beams) q.life -= dt;
  s.drones = s.drones.filter((d) => !d.dead); s.bolts = s.bolts.filter((q) => !q.dead); s.bits = s.bits.filter((p) => p.life > 0); s.beams = s.beams.filter((q) => q.life > 0);
}

/* Drawing */
const bevel = (x, y, w, h, c) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + h); g.lineTo(x + c, y + h); g.lineTo(x, y + h - c); g.closePath(); };
let city = [];
function build() { city = [0.55, 1].map((d) => { const r = []; for (let x = -20; x < W + 40;) { const w = rnd(36, 92) * d; r.push([x, w, rnd(34, 130) * d]); x += w; } return r; }); }
function scene() {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1b1067'); sky.addColorStop(0.55, '#5a1f9e'); sky.addColorStop(0.86, '#e0457b'); sky.addColorStop(1, '#ff9f43'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffd93b'; g.beginPath(); g.arc(W * 0.74, H * 0.8, 74, 0, TAU); g.fill(); g.fillStyle = '#e0457b'; for (let i = 0; i < 4; ++i) g.fillRect(W * 0.74 - 90, H * 0.8 + 4 + i * 17, 180, 3 + i * 2.4);
  city.forEach((r, i) => { g.fillStyle = i ? '#241052' : '#6d2392'; for (const [x, w, h] of r) g.fillRect(x, H - 30 - h, w + 1, h + 30); });
  g.fillStyle = '#170a3a'; g.fillRect(0, H - 32, W, 32);
}
function drone(d) {
  const r = size(d), t = d.p; g.save(); g.translate(d.x, d.y); g.fillStyle = '#170a3a'; for (const q of [-1, 1]) { g.fillRect(q * r * 1.25 - 2, -r * 0.75, 4, r * 0.6); g.fillStyle = '#ffffffb3'; const w = Math.abs(Math.cos(t * 9)) * r * 0.9 + 3; g.fillRect(q * r * 1.25 - w / 2, -r * 0.8, w, 3); g.fillStyle = '#170a3a'; }
  g.fillRect(-r * 1.3, -r * 0.2, r * 2.6, r * 0.24); g.fillStyle = d.hit > 0 ? '#fff' : d.c; bevel(-r, -r * 0.62, r * 2, r * 1.24, r * 0.5); g.fill();
  g.fillStyle = '#170a3a'; g.beginPath(); g.arc(0, r * 0.05, r * 0.36, 0, TAU); g.fill(); g.fillStyle = on[5] ? '#8f86b8' : C[1]; g.beginPath(); g.arc(0, r * 0.05, r * 0.17, 0, TAU); g.fill();
  if (d.hp < d.max) { g.fillStyle = '#170a3a'; g.fillRect(-r, -r * 1.25, r * 2, 5); g.fillStyle = '#fff'; g.fillRect(-r, -r * 1.25, r * 2 * Math.max(0, d.hp / d.max), 5); } g.restore();
}
function turret() {
  const b = base(), a = Math.atan2(Math.min(s.aim.y - b.y, -20), s.aim.x - b.x); g.save(); g.globalAlpha = on[5] ? 0.45 : 1; g.translate(b.x, b.y);
  g.save(); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(8, -6, 38, 12); g.fillStyle = on[4] ? C[4] : C[3]; g.fillRect(36, -8, 12, 16); g.restore();
  g.fillStyle = '#fff'; bevel(-26, -16, 52, 34, 12); g.fill(); g.fillStyle = '#5b2ff5'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.restore();
  if (on[1]) { g.strokeStyle = C[1]; g.lineWidth = 3; g.globalAlpha = 0.75 + Math.sin(s.t * 5) * 0.2; g.beginPath(); g.arc(b.x, b.y, 38, 0, TAU); g.stroke(); g.globalAlpha = 1; }
}
function hud() {
  const u = canvas.clientWidth / W, f = Math.max(15, 14 / u), m = f; g.textBaseline = 'middle'; const label = (t, x, y, al = 'left') => { g.font = `600 ${f}px 'Golos Text',sans-serif`; g.textAlign = al; g.fillStyle = '#fff'; g.fillText(t, x, y); }, num = (t, x, y, al) => { g.font = `700 ${f + 6}px Tektur,'Golos Text',sans-serif`; g.textAlign = al; g.fillStyle = '#fff'; g.fillText(t, x, y); };
  const w = Math.min(230, W * 0.36); const top = m + f * 1.25; label(P.hp, m, m + 6); g.fillStyle = '#170a3a'; bevel(m, top, w, 16, 6); g.fill(); if (s.hp > 0) { g.fillStyle = on[1] ? C[1] : s.hp < 35 ? '#ff5f6d' : C[5]; bevel(m, top, Math.max(14, w * s.hp / 100), 16, 6); g.fill(); }
  label(P.score, W - m, m + 6, 'right'); num(String(s.score), W - m, m + f * 1.8, 'right');
  const y = H - 16; const ammo = s.reload > 0 ? P.reloading : `${on[3] ? MAG : s.mag} / ${on[2] ? '∞' : s.reserve}`; const left = m + 12 / u; label(P.ammo, left, y); const x = left + g.measureText(P.ammo).width + 12; if (s.reload > 0) label(ammo, x, y); else num(ammo, x, y, 'left');
  if (speed !== 1) num(`${speed}×`, W - m, y, 'right');
}
function draw() {
  g.setTransform(k, 0, 0, k, 0, 0); scene(); for (const q of s.beams) { g.strokeStyle = on[4] ? C[4] : '#fff'; g.lineWidth = on[4] ? 7 : 3; g.globalAlpha = q.life / 0.09; g.beginPath(); g.moveTo(q.x1, q.y1); g.lineTo(q.x2, q.y2); g.stroke(); } g.globalAlpha = 1;
  s.drones.forEach(drone); for (const q of s.bolts) { g.fillStyle = '#170a3a'; g.beginPath(); g.arc(q.x, q.y, 9, 0, TAU); g.fill(); g.fillStyle = C[1]; g.beginPath(); g.arc(q.x, q.y, 6, 0, TAU); g.fill(); }
  turret(); for (const p of s.bits) { g.globalAlpha = Math.min(1, p.life * 2.5); g.fillStyle = p.c; g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); } g.globalAlpha = 1;
  if (state !== 'idle') { hud(); if (state === 'play') { g.strokeStyle = '#fff'; g.lineWidth = 2; const { x, y } = s.aim; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.moveTo(x - 17, y); g.lineTo(x - 6, y); g.moveTo(x + 6, y); g.lineTo(x + 17, y); g.moveTo(x, y - 17); g.lineTo(x, y - 6); g.moveTo(x, y + 6); g.lineTo(x, y + 17); g.stroke(); } }
  if (s.hurt > 0 && !calm) { g.fillStyle = `rgb(255 60 80/${s.hurt * 0.28})`; g.fillRect(0, 0, W, H); }
}
/** Before the first game the drones just drift by. */
function drift(dt) { s.t += dt; while (s.drones.length < 5) { spawn(); const d = s.drones.at(-1); d.x = rnd(W * 0.1, W * 0.9); } for (const d of s.drones) { d.p += dt * 2; if (Math.abs(d.tx - d.x) < 12) d.tx = rnd(W * 0.1, W * 0.9); d.x += Math.sign(d.tx - d.x) * 45 * dt; d.y += Math.sin(d.p) * 16 * dt; } s.aim = { x: s.drones[0].x, y: s.drones[0].y }; }
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state === 'play') { const steps = speed > 1 ? 2 : 1; for (let i = 0; i < steps && state === 'play'; ++i) tick(dt * speed / steps); } else if (state === 'idle') drift(dt);
  draw(); frame = shown && !document.hidden && (state === 'play' || (state === 'idle' && !calm)) ? requestAnimationFrame(loop) : 0;
}
function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } }
function fit() {
  const r = canvas.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2, devicePixelRatio || 1), unit = clamp(r.width / 960, 0.62, 1.25); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  const w = W; W = r.width / unit; H = r.height / unit; k = canvas.width / W; if (!s) s = fresh(); if (Math.abs(w - W) > 1 || !city.length) build(); if (state === 'idle') drift(0); draw();
}
const at = (e) => { const r = canvas.getBoundingClientRect(); s.aim = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
canvas.addEventListener('pointermove', (e) => { if (state === 'play') at(e); });
canvas.addEventListener('pointerdown', (e) => { if (state !== 'play') return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); at(e); s.fire = true; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { s.fire = false; });
/* Without a mouse: hold Space, the turret aims at the nearest drone. */
canvas.addEventListener('keydown', (e) => { if (e.code === 'Space' && state === 'play') { e.preventDefault(); s.auto = s.fire = true; } });
canvas.addEventListener('keyup', (e) => { if (e.code === 'Space') s.auto = s.fire = false; });
canvas.addEventListener('touchmove', (e) => { if (state === 'play') e.preventDefault(); }, { passive: false });
new ResizeObserver(fit).observe(canvas); document.fonts?.ready.then(() => { if (s && !frame) draw(); });
new IntersectionObserver(([e]) => { shown = e.intersectionRatio > 0.25; if (!shown) pause(); else if (state === 'idle') wake(); }, { threshold: [0, 0.25, 0.5] }).observe(canvas);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (shown && state === 'idle') wake(); }); addEventListener('blur', pause);

/** Number keys belong to this section while it is on screen. Returns true when the key was used. */
export function key(e) {
  if (!shown) return false; if (e.code === 'Escape' && state === 'play') { pause(); return true; }
  const n = { NumpadAdd: '+', NumpadSubtract: '-', Equal: '+', Minus: '-' }[e.code] ?? /^(?:Numpad|Digit)(\d)$/.exec(e.code)?.[1]; if (n === undefined || !(n in P.keys)) return false;
  if (!e.repeat) press(n); return true;
}
fit();
