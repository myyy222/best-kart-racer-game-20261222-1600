// karts.js — eight racers and the wake rule: every kart drags a slipstream
// ribbon behind it; ride inside a rival's ribbon and it pulls you faster,
// and the further back you start, the harder it pulls.
export const RACERS = [
  { name: 'YOU',   body: '#e63b2e', suit: '#ffd23f', skill: 1.0 },
  { name: 'MIRA',  body: '#2e9be6', suit: '#ffffff', skill: 0.985 },
  { name: 'JUNO',  body: '#8e44ad', suit: '#f6d8a8', skill: 0.975 },
  { name: 'PIP',   body: '#27ae60', suit: '#10331f', skill: 0.965 },
  { name: 'SOLA',  body: '#f39c12', suit: '#5c2e00', skill: 0.955 },
  { name: 'BRAM',  body: '#16a085', suit: '#e8fff8', skill: 0.945 },
  { name: 'NIX',   body: '#34495e', suit: '#ecf0f1', skill: 0.935 },
  { name: 'OTTO',  body: '#d35400', suit: '#ffe9d6', skill: 0.925 },
];

export function makeKart(i, gridZ) {
  return { i, name: RACERS[i].name, body: RACERS[i].body, suit: RACERS[i].suit,
    skill: RACERS[i].skill, isPlayer: i === 0,
    z: gridZ - Math.floor(i / 2) * 1400, offset: i % 2 ? 0.45 : -0.45,
    speed: 0, lap: 1, total: 0, finished: 0, place: i + 1,
    item: null, boost: 0, spin: 0, shield: 0, drift: 0, driftCharge: 0,
    wake: 0, wakeFrom: null, wobble: Math.random() * 6, line: (Math.random() - 0.5) * 0.8 };
}

// The wake: strongest when you are far behind a rival, fading as you close.
// Returns 0..1 pull; top speed and acceleration scale with it.
export function wakePull(gap) {
  if (gap <= 300 || gap > 9000) return 0;
  const t = (gap - 300) / 8700;              // 0 close .. 1 far
  return 0.25 + 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62);
}

export function updateWakes(karts, trackLen) {
  for (const k of karts) {
    k.wake = 0; k.wakeFrom = null;
    for (const r of karts) {
      if (r === k) continue;
      let gap = (r.total - k.total) % (trackLen * 3);
      if (Math.abs(r.offset - k.offset) > 0.55) continue;   // must be in the ribbon
      const pull = wakePull(gap);
      if (pull > k.wake) { k.wake = pull; k.wakeFrom = r; }
    }
  }
}

export function rankKarts(karts) {
  [...karts].sort((a, b) =>
    (b.finished ? 1e12 - b.finished : b.total) -
    (a.finished ? 1e12 - a.finished : a.total))
    .forEach((k, idx) => { k.place = idx + 1; });
}
