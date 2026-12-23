// main.js — race state, physics, AI rivals, drift, items, laps, finish,
// and screenshot presets that stage real mid-race moments.
import { TRACKS, SEG_LEN, findSegment } from './track.js';
import { makeKart, updateWakes, rankKarts } from './karts.js';
import { drawItem, useItem } from './items.js';
import { renderRace, W, H } from './render.js';
import { initAudio, engineSound, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const MAX_SPEED = 12000, LAPS = 3;
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; initAudio();
  if (e.code === 'Space') { e.preventDefault(); tryUseItem(); }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Enter' && game.state !== 'race') startRace(game.trackKey);
  if (e.code === 'Digit1') startRace('coast');
  if (e.code === 'Digit2') startRace('dusk');
});
addEventListener('keyup', e => { keys[e.code] = false; });

const game = { state: 'grid', trackKey: 'coast', track: TRACKS.coast,
  karts: [], player: null, position: 0, skyShift: 0, steerVis: 0,
  projectiles: [], message: '', messageT: 0, countT: 0, raceT: 0, shot: null };

const fx = {
  burst: k => { if (k.isPlayer) { sfx.boost(); say('GUST BOOST!'); } },
  ring: k => { if (k.isPlayer) say('AEGIS UP'); },
  projectile: (from, target, kind) => game.projectiles.push(
    { z: from.z, offset: from.offset, target, kind, speed: 15000 }),
};
function say(msg) { game.message = msg; game.messageT = 2.2; }
function tryUseItem() { if (game.state === 'race') useItem(game.player, game.karts, fx); }

function startRace(trackKey) {
  game.trackKey = trackKey; game.track = TRACKS[trackKey];
  for (const seg of game.track.segments) {
    seg.cars = [];
    for (const it of seg.items) it.taken = 0;
  }
  game.karts = Array.from({ length: 8 }, (_, i) => makeKart(i, 2600));
  game.karts.forEach((k, i) => { k.total = 2600 - Math.floor(i / 2) * 1400;
    k.z = (k.total + game.track.length) % game.track.length; });
  game.player = game.karts[0];
  game.player.total = 2600 - 3 * 1400;
  game.player.z = (game.player.total + game.track.length) % game.track.length;
  game.player.offset = -0.45;  // back of grid: wake country
  game.position = game.player.z - 2300;
  if (game.position < 0) game.position += game.track.length;
  game.projectiles = []; game.state = 'count'; game.countT = 3.6; game.raceT = 0;
  game.message = ''; rankKarts(game.karts);
}

function stepKart(k, dt, input) {
  const seg = findSegment(game.track, k.z);
  const wakeTop = 1 + k.wake * 0.38;                       // wake raises top speed
  let top = MAX_SPEED * k.skill * wakeTop;
  if (k.boost > 0) { top *= 1.42; k.boost -= dt; }
  if (k.shield > 0) k.shield -= dt;
  if (k.spin > 0) { k.spin -= dt; k.speed = Math.max(0, k.speed - 14000 * dt); }
  else if (input.accel) {
    const pull = 1 + k.wake * 0.9;                          // and acceleration
    k.speed += (5200 * pull) * dt * (1 - k.speed / (top * 1.15));
  } else k.speed -= 2600 * dt;
  if (input.brake) k.speed -= 9000 * dt;
  const offRoad = Math.abs(k.offset) > 1;
  if (offRoad && k.speed > 4200) k.speed -= 7000 * dt;      // grass drags
  k.speed = Math.max(0, Math.min(top * 1.12, k.speed));
  // steering + drift: hold drift through a corner, release for a boost
  const steerRate = 2.1 * (0.35 + k.speed / MAX_SPEED);
  if (input.drift && Math.abs(input.steer) > 0 && k.speed > 5200 && k.spin <= 0) {
    if (!k.drift) { k.drift = Math.sign(input.steer); k.driftCharge = 0; }
    k.driftCharge = Math.min(1, k.driftCharge + dt * 0.85);
    k.offset += input.steer * steerRate * 1.25 * dt;
    k.speed -= 500 * dt;
  } else {
    if (k.drift && k.driftCharge > 0.35) {
      k.boost = Math.max(k.boost, 0.5 + k.driftCharge * 1.1);
      if (k.isPlayer) { sfx.boost(); say('DRIFT BOOST!'); }
    }
    k.drift = 0; k.driftCharge = 0;
    k.offset += input.steer * steerRate * dt;
  }
  k.offset -= seg.curve * (k.speed / MAX_SPEED) * dt * 0.62;  // centrifugal push
  k.offset = Math.max(-2.4, Math.min(2.4, k.offset));
  const prevLap = Math.floor(k.total / game.track.length);
  k.z += k.speed * dt; k.total += k.speed * dt;
  if (k.z >= game.track.length) k.z -= game.track.length;
  const newLap = Math.floor(k.total / game.track.length);
  if (newLap > prevLap) {
    k.lap = newLap + 1;
    if (k.isPlayer && k.lap <= LAPS) { sfx.lap(); say(k.lap === LAPS ? 'FINAL LAP!' : `LAP ${k.lap}`); }
    if (k.lap > LAPS && !k.finished) {
      k.finished = game.raceT;
      if (k.isPlayer) { game.state = 'done'; say(`FINISHED ${ordinal(k.place)}!`); }
    }
  }
  // item boxes + boost pads
  for (const it of seg.items) {
    if (it.taken <= 0 && Math.abs(it.offset - k.offset) < 0.3 && !k.item) {
      it.taken = 6; k.item = drawItem(k.place, game.karts.length);
      if (k.isPlayer) { sfx.pickup(); say(`GOT ${k.item.toUpperCase()} — SPACE TO USE`); }
    }
  }
  if (seg.pad && Math.abs(k.offset) < 0.4 && k.speed > 3000) {
    if (k.boost < 0.9) { k.boost = 0.9; if (k.isPlayer) sfx.boost(); }
  }
}
function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n % 10] && n % 100 < 11 || n % 100 > 13 ? ['th', 'st', 'nd', 'rd'][Math.min(n % 10, 4)] || 'th' : 'th'); }

function aiInput(k, dt) {
  const ahead = findSegment(game.track, k.z + 2600);
  let target = Math.max(-0.75, Math.min(0.75, -ahead.curve * 0.16 + k.line * 0.4));
  // hunt the wake: slide in behind the kart ahead to steal its pull
  const rival = game.karts.filter(r => r !== k && r.total > k.total && r.total - k.total < 8000)
    .sort((a, b) => a.total - b.total)[0];
  if (rival) target = rival.offset;
  // dodge a slower kart right in front
  if (rival && rival.total - k.total < 900 && Math.abs(rival.offset - k.offset) < 0.4)
    target = k.offset + (k.offset < rival.offset ? -0.8 : 0.8);
  const steer = Math.max(-1, Math.min(1, (target - k.offset) * 2.4));
  if (k.item && Math.random() < dt * 0.25) useItem(k, game.karts, fx);
  return { accel: true, brake: Math.abs(ahead.curve) > 5 && k.speed > 9800,
           steer, drift: Math.abs(ahead.curve) > 3.4 && Math.random() < 0.7 };
}

function update(dt) {
  if (game.messageT > 0) game.messageT -= dt;
  if (game.state === 'count') {
    const before = Math.ceil(game.countT);
    game.countT -= dt;
    if (Math.ceil(game.countT) !== before && game.countT > 0) sfx.count(false);
    if (game.countT <= 0) { game.state = 'race'; sfx.count(true); say('GO! RIDE THE WAKE!'); }
    return;
  }
  if (game.state !== 'race' && game.state !== 'done') return;
  game.raceT += dt;
  updateWakes(game.karts, game.track.length);
  const p = game.player;
  const steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  game.steerVis += (steer - game.steerVis) * Math.min(1, dt * 9);
  stepKart(p, dt, { accel: keys.ArrowUp || keys.KeyW || game.autoDrive,
    brake: keys.ArrowDown || keys.KeyS, steer: game.autoDrive ? aiInput(p, dt).steer : steer,
    drift: keys.ShiftLeft || keys.ShiftRight });
  for (const k of game.karts) if (!k.isPlayer) stepKart(k, dt, aiInput(k, dt));
  // kart-kart bumps: shove apart, faster kart keeps momentum
  for (let i = 0; i < game.karts.length; i++) for (let j = i + 1; j < game.karts.length; j++) {
    const a = game.karts[i], b = game.karts[j];
    if (Math.abs(a.total - b.total) < 420 && Math.abs(a.offset - b.offset) < 0.42) {
      const push = (a.offset < b.offset ? -1 : 1) * dt * 1.6;
      a.offset += push; b.offset -= push;
      const slow = a.speed < b.speed ? a : b;
      slow.speed *= 1 - dt * 1.4;
    }
  }
  for (const seg of game.track.segments) {
    seg.cars = [];
    for (const it of seg.items) if (it.taken > 0) it.taken -= dt;
  }
  for (const k of game.karts) if (!k.isPlayer) findSegment(game.track, k.z).cars.push(k);
  // projectiles chase their target and spin it exactly once
  game.projectiles = game.projectiles.filter(pr => {
    pr.z += pr.speed * dt; if (pr.z >= game.track.length) pr.z -= game.track.length;
    pr.offset += (pr.target.offset - pr.offset) * Math.min(1, dt * 3);
    const gap = pr.target.total - (game.player.total + (pr.z - p.z));
    if (Math.abs(pr.target.z - pr.z) < 500 && Math.abs(pr.target.offset - pr.offset) < 0.5) {
      if (pr.target.shield > 0) { pr.target.shield = 0; if (pr.target.isPlayer) say('AEGIS BLOCKED IT!'); }
      else { pr.target.spin = 1.1; pr.target.speed *= 0.25;
             if (pr.target.isPlayer) { sfx.hit(); say('SPUN OUT!'); } }
      return false;
    }
    return pr.speed > 0 && Math.abs(gap) < game.track.length;
  });
  rankKarts(game.karts);
  game.position = p.z - 2300;
  if (game.position < 0) game.position += game.track.length;
  game.skyShift += findSegment(game.track, p.z).curve * (p.speed / MAX_SPEED) * dt * 130;
  engineSound(p.speed / MAX_SPEED, p.wake);
  if (p.wake > 0.55 && Math.random() < dt * 0.5) sfx.wake();
}

function drawCount() {
  if (game.state !== 'count') return;
  const n = Math.ceil(game.countT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 150px Verdana';
  ctx.fillStyle = 'rgba(8,12,28,0.45)';
  ctx.beginPath(); ctx.arc(W / 2, 300, 92, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(n > 0 ? String(n) : 'GO!', W / 2, 348);
  ctx.font = 'bold 26px Verdana';
  const line = `${game.track.name} · 8 karts · 3 laps · you start last — the wake is your engine`;
  const lw = ctx.measureText(line).width + 44;
  ctx.fillStyle = 'rgba(8,12,28,0.72)';
  ctx.beginPath(); ctx.roundRect(W / 2 - lw / 2, 428, lw, 50, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(line, W / 2, 462);
}
function drawDone() {
  if (game.state !== 'done') return;
  ctx.fillStyle = 'rgba(8,12,28,0.66)'; ctx.fillRect(W / 2 - 330, 190, 660, 400);
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 330, 190, 660, 400);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px Verdana';
  ctx.fillText(`YOU FINISHED ${ordinal(game.player.place)}`, W / 2, 262);
  ctx.font = 'bold 26px Verdana'; ctx.textAlign = 'left';
  [...game.karts].sort((a, b) => a.place - b.place).forEach((k, i) => {
    ctx.fillStyle = k.body; ctx.fillRect(W / 2 - 240, 300 + i * 34, 22, 22);
    ctx.fillStyle = k.isPlayer ? '#ffd23f' : '#dbe6f7';
    ctx.fillText(`${k.place}. ${k.name}${k.finished ? '  ' + k.finished.toFixed(1) + 's' : ''}`,
                 W / 2 - 204, 322 + i * 34);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fb4d8'; ctx.font = 'bold 22px Verdana';
  ctx.fillText('ENTER race again · 1 Wakewater Coast · 2 Emberdusk Ridge', W / 2, 572);
}

// ---- screenshot presets: real states, staged deterministically ----
function stageShot(kind) {
  startRace(kind === 'dusk' ? 'dusk' : 'coast');
  game.state = 'race'; game.autoDrive = false;
  const p = game.player;
  const place = (k, ahead, off, speed) => {
    k.total = p.total + ahead; k.z = (p.z + ahead) % game.track.length;
    k.offset = off; k.speed = speed;
  };
  if (kind === 'cover') {           // LAST place, wake at full pull, hunting the pack
    p.z = game.track.length * 0.545; p.total = game.track.length + p.z;
    p.lap = 2; p.offset = -0.12; p.speed = 11800; p.drift = 1; p.driftCharge = 0.9;
    p.boost = 1.2; p.item = 'gust';
    place(game.karts[1], 5800, -0.12, 10200);   // leader: its ribbon is the +38% pull
    place(game.karts[2], 4300, 0.34, 9900);
    place(game.karts[3], 3100, -0.48, 9600);
    place(game.karts[4], 2200, 0.4, 9400);
    place(game.karts[5], 1500, -0.34, 9200);
    place(game.karts[6], 950, 0.3, 9000);
    place(game.karts[7], 560, -0.3, 8800);
    game.steerVis = 0.85; say('8TH PLACE — FASTEST WAKE +38%!');
  } else if (kind === 'grid') {     // start grid, countdown
    game.state = 'count'; game.countT = 2.4;
    game.karts.forEach((k, i) => { k.speed = 0;
      k.total = 2600 - Math.floor(i / 2) * 1400;
      k.z = (k.total + game.track.length) % game.track.length; });
    p.total = 2600 - 3 * 1400;
    p.z = (p.total + game.track.length) % game.track.length;
  } else if (kind === 'items') {    // item row + boost pad ahead
    const row = game.track.segments.findIndex(s => s.items.length);
    p.z = row * SEG_LEN - 5200; p.total = p.z; p.lap = 1;
    game.karts.forEach(k => { k.total = p.total; });
    p.offset = 0; p.speed = 9800; p.item = 'comet';
    place(game.karts[1], 6800, 0.4, 10100);
    place(game.karts[2], 4200, -0.4, 9700);
    place(game.karts[3], -2400, 0.2, 9000);
    say('COMET READY — IT HUNTS THE LEADER');
  } else if (kind === 'finish') {   // crossing first, results up
    p.z = game.track.length - 900; p.total = game.track.length * 3 - 900;
    p.lap = 3; p.speed = 11200; p.boost = 1.4; p.item = null;
    game.karts.forEach((k, i) => { if (i) place(k, -1800 - i * 1500, (i % 2 ? 0.5 : -0.5), 9400); });
    game.state = 'done'; game.raceT = 187.4;
    game.player.finished = 187.4;
    game.karts.forEach((k, i) => { if (i) k.finished = 187.4 + i * 2.7; });
  }
  game.position = p.z - 2300; if (game.position < 0) game.position += game.track.length;
  updateWakes(game.karts, game.track.length);
  rankKarts(game.karts);
  for (const seg of game.track.segments) seg.cars = [];
  for (const k of game.karts) if (!k.isPlayer) findSegment(game.track, k.z).cars.push(k);
  game.shot = kind;
}

const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'));
else startRace('coast');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!game.shot) update(dt);
  renderRace(ctx, game, now / 1000);
  drawCount(); drawDone();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
