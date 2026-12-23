// track.js — two circuits built from road segments: curves, hills,
// item rows, a shortcut chute, start grid and finish line.
export const SEG_LEN = 200;          // world units per segment
export const RUMBLE = 3;             // segments per colour band
export const ROAD_W = 2100;          // half-width of the road

const PALETTES = {
  coast: { sky: ['#1d3a7a', '#c65d7b', '#ffb35c'], hill: '#1e5c4a', hill2: '#173f4d',
           grassA: '#2e8f57', grassB: '#267a4a', roadA: '#4a4e5e', roadB: '#424656',
           rumbleA: '#f4f1e6', rumbleB: '#e63b2e', lane: '#ffe9b8', fog: '#e8a37c' },
  dusk:  { sky: ['#2a1a4e', '#7b3f7d', '#f2a65a'], hill: '#3d2b5c', hill2: '#32234c',
           grassA: '#4a5d3a', grassB: '#425434', roadA: '#4c4a5e', roadB: '#444258',
           rumbleA: '#e8e4da', rumbleB: '#8e44ad', lane: '#f4e9d8', fog: '#c9a0b8' },
};

function seg(i, curve, y, pal) {
  return { index: i, curve, y,
    p1: { world: { y: 0, z: i * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y: 0, z: (i + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [], items: [], cars: [],
    color: Math.floor(i / RUMBLE) % 2 ? 'B' : 'A', pal };
}

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = segs.length ? segs[segs.length - 1].p2.world.y : 0;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    segs.push(seg(segs.length, curve * (n / enter), 0, null));
  for (let n = 0; n < hold; n++)
    segs.push(seg(segs.length, curve, 0, null));
  for (let n = 0; n < leave; n++)
    segs.push(seg(segs.length, curve * (1 - n / leave), 0, null));
  for (let n = 0; n < total; n++) {
    const s = segs[segs.length - total + n];
    const t = n / total, ease = t * t * (3 - 2 * t);
    s.p1.world.y = startY + dy * ease;
    s.p2.world.y = startY + dy * ((n + 1) / total) ** 2 * (3 - 2 * ((n + 1) / total));
  }
}

function buildCircuit(kind) {
  const segs = [];
  const A = (e, h, l, c, dy) => addRoad(segs, e, h, l, c, dy);
  if (kind === 'coast') {
    A(25, 25, 25, 0, 0);        // start straight
    A(30, 30, 30, 2, 600);      // climbing right sweeper
    A(30, 30, 30, -3, -400);    // left over the crest
    A(20, 20, 20, 0, 900);      // hill climb
    A(35, 35, 35, 4, -900);     // fast downhill right
    A(25, 25, 25, -2, 300);
    A(20, 20, 20, 6, 0);        // hairpin right (shortcut inside)
    A(30, 30, 30, -4, -300);
    A(25, 25, 25, 0, 0);        // home straight
    A(30, 30, 30, 3, 500);
    A(30, 30, 30, -3, -500);
    A(20, 20, 20, 0, 0);
  } else {
    A(25, 25, 25, 0, 0);
    A(30, 30, 30, -4, 800);
    A(25, 25, 25, 5, -800);
    A(35, 35, 35, -2, 400);
    A(20, 20, 20, -6, 0);       // hairpin left (shortcut inside)
    A(30, 30, 30, 3, -400);
    A(25, 25, 25, 0, 700);
    A(35, 35, 35, 4, -700);
    A(25, 25, 25, -3, 0);
    A(20, 20, 20, 0, 0);
  }
  const pal = PALETTES[kind];
  segs.forEach(s => { s.pal = pal; });
  // dense roadside: palms / pines, tire stacks, flags, signs, grandstands
  for (let i = 6; i < segs.length; i += 4) {
    const side = (i / 4) % 2 ? 1 : -1;
    segs[i].sprites.push({ kind: kind === 'coast' ? 'palm' : 'pine',
      offset: side * (1.9 + ((i * 37) % 10) / 7) });
    segs[i].sprites.push({ kind: i % 12 === 6 ? 'flag' : 'tires',
      offset: -side * 1.42 });
    if (i % 24 === 6) segs[i].sprites.push({ kind: 'sign', offset: -side * 1.7 });
    if (i % 96 === 30) segs[i].sprites.push({ kind: 'stand', offset: side * 2.9 });
    if (i % 160 === 70) segs[i].sprites.push({ kind: 'house', offset: -side * 2.7 });
  }
  for (let i = 2; i < 26; i += 4)
    segs[i].sprites.push({ kind: 'stand', offset: i % 8 ? 2.7 : -2.7 });
  // item rows: five boxes across the road, four rows per lap
  const rows = [0.18, 0.42, 0.66, 0.88].map(f => Math.floor(segs.length * f));
  for (const r of rows)
    for (const off of [-0.72, -0.36, 0, 0.36, 0.72])
      segs[r].items.push({ offset: off, taken: 0, spin: Math.random() * 6 });
  // boost pads on the racing line after two corners
  for (const f of [0.3, 0.74]) segs[Math.floor(segs.length * f)].pad = true;
  return { segments: segs, length: segs.length * SEG_LEN, pal, name:
    kind === 'coast' ? 'Wakewater Coast' : 'Emberdusk Ridge' };
}

export const TRACKS = { coast: buildCircuit('coast'), dusk: buildCircuit('dusk') };
export function findSegment(track, z) {
  const n = track.segments.length;
  return track.segments[((Math.floor(z / SEG_LEN) % n) + n) % n];
}
