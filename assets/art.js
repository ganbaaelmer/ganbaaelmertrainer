// Backdrops drawn for this site. accent: buttons and highlights of a game; the ground is the same everywhere.
export const GROUND = '#1a1150';
export const ART = {
  spy: { name: 'Үүрийн мөрдөлт', accent: '#ffb45e' },
  front: { name: 'Фронт', accent: '#ffae45' },
  coast: { name: 'Үүрийн эрэг', accent: '#ffb45e' },
  city: { name: 'Шөнийн хот', accent: '#ff8fbd' },
  orbit: { name: 'Сансар', accent: '#8ccaff' },
  dunes: { name: 'Цөл', accent: '#ffbb57' },
  frost: { name: 'Цаст уул', accent: '#66f2c2' },
  ember: { name: 'Галт уул', accent: '#ff9a50' },
  field: { name: 'Салхит тал', accent: '#ff7a6b' },
  forest: { name: 'Ой', accent: '#e3ec9b' },
};
const isColor = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
/** Images and colours for one trainer: its own cover when it has one, otherwise a preset. */
export function look(t) {
  const key = Object.hasOwn(ART, t.art || '') ? t.art : 'coast'; const a = ART[key]; const wide = `/${t.cover || `assets/art/${key}.webp`}`;
  return { wide, poster: wide.replace(/\.webp$/, '-p.webp'), share: wide.replace(/\.webp$/, '-s.jpg'), ground: GROUND, accent: isColor(t.accent) ? t.accent : a.accent };
}
