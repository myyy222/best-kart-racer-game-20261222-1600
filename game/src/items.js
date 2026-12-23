// items.js — comeback items: what you draw depends on where you run.
// Leaders get defence, the back of the pack gets speed and revenge.
export const ITEMS = {
  gust:   { label: 'GUST',   glyph: '≋', color: '#37c8e8', blurb: 'a burst of wind' },
  pebble: { label: 'PEBBLE', glyph: '●', color: '#e8e4da', blurb: 'spin the kart ahead' },
  aegis:  { label: 'AEGIS',  glyph: '⬡', color: '#ffd23f', blurb: 'blocks one hit' },
  comet:  { label: 'COMET',  glyph: '☄', color: '#ff7b54', blurb: 'hunts the leader' },
};

export function drawItem(place, fieldSize) {
  const back = (place - 1) / Math.max(1, fieldSize - 1);   // 0 leader .. 1 last
  const r = Math.random();
  if (place === 1) return r < 0.55 ? 'aegis' : 'pebble';
  if (back > 0.7) return r < 0.45 ? 'gust' : r < 0.7 ? 'comet' : 'pebble';
  if (back > 0.4) return r < 0.4 ? 'gust' : r < 0.75 ? 'pebble' : 'aegis';
  return r < 0.35 ? 'pebble' : r < 0.65 ? 'aegis' : 'gust';
}

export function useItem(kart, karts, fx) {
  const kind = kart.item; kart.item = null;
  if (!kind) return;
  if (kind === 'gust') { kart.boost = Math.max(kart.boost, 2.2); fx.burst(kart); }
  if (kind === 'aegis') { kart.shield = 9; fx.ring(kart); }
  if (kind === 'pebble' || kind === 'comet') {
    const ahead = karts.filter(r => r !== kart && r.total > kart.total)
      .sort((a, b) => a.total - b.total);
    const target = kind === 'comet'
      ? karts.find(r => r.place === 1 && r !== kart) : ahead[0];
    if (target) fx.projectile(kart, target, kind);
  }
}
