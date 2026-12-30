// Backdrops drawn for this site. ground: page colour, accent: buttons and highlights.
export const ART = {
  spy: { name: 'Үүрийн мөрдөлт', ground: '#151231', accent: '#ffb45e' },
  front: { name: 'Фронт', ground: '#1c100a', accent: '#ffae45' },
  coast: { name: 'Үүрийн эрэг', ground: '#151231', accent: '#ffb45e' },
  city: { name: 'Шөнийн хот', ground: '#170b38', accent: '#ff8fbd' },
  orbit: { name: 'Сансар', ground: '#0b0c24', accent: '#8ccaff' },
  dunes: { name: 'Цөл', ground: '#2c1026', accent: '#ffbb57' },
  frost: { name: 'Цаст уул', ground: '#06263a', accent: '#66f2c2' },
  ember: { name: 'Галт уул', ground: '#1d090b', accent: '#ff9a50' },
  forest: { name: 'Ой', ground: '#14291f', accent: '#e3ec9b' },
};
const isColor = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
/** Images and colours for one trainer: its own cover when it has one, otherwise a preset. */
export function look(t) {
  const key = Object.hasOwn(ART, t.art || '') ? t.art : 'coast'; const a = ART[key]; const wide = `/${t.cover || `assets/art/${key}.webp`}`;
  return { wide, poster: wide.replace(/\.webp$/, '-p.webp'), share: wide.replace(/\.webp$/, '-s.jpg'), ground: isColor(t.ground) ? t.ground : a.ground, accent: isColor(t.accent) ? t.accent : a.accent };
}
