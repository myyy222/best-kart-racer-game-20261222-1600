// render.js — pseudo-3D road, big karts, slipstream ribbons, HUD that
// tells the causal story: position, lap, wake pull and item.
import { SEG_LEN, ROAD_W, findSegment } from './track.js';
import { ITEMS } from './items.js';

export const W = 1280, H = 800;
const CAM_H = 1150, CAM_DEPTH = 0.84, DRAW = 90, FOG = 5;

function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}
function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function fogAlpha(n) { return 1 - Math.exp(-FOG * (n / DRAW) ** 2); }

export function drawSky(ctx, pal, curveShift, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.55, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun with glow
  const sx = W * 0.78 - curveShift * 0.4, sy = 118;
  const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(0.25, 'rgba(255,220,150,0.55)');
  sg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + t * 6) % (W + 300)) - 150 - curveShift * (0.2 + i * 0.05);
    const cy = 52 + (i * 47) % 150, s = 26 + (i * 13) % 30;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 1.9, s * 0.55, 0, 0, 7);
    ctx.ellipse(cx + s, cy + 6, s * 1.3, s * 0.45, 0, 0, 7); ctx.fill();
  }
  // two hill layers
  for (const [base, amp, col, par] of [[392, 66, pal.hill2, 0.55], [428, 44, pal.hill, 0.9]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin((x + curveShift * par) * 0.004)) * amp
              - Math.sin((x + curveShift * par) * 0.011) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H * 0.62); ctx.closePath(); ctx.fill();
  }
}

function drawSprite(ctx, kind, x, y, scale, pal) {
  const s = scale * W / 2;
  if (kind === 'palm') {
    const h = s * 1500; if (h < 4) return;
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = Math.max(1, s * 90);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + h * 0.12, y - h * 0.6, x + h * 0.3, y - h); ctx.stroke();
    ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = Math.max(1, s * 55);
    for (let i = 0; i < 6; i++) {
      const a = -0.4 - i * 0.5;
      ctx.beginPath(); ctx.moveTo(x + h * 0.3, y - h);
      ctx.quadraticCurveTo(x + h * 0.3 + Math.cos(a) * h * 0.42, y - h + Math.sin(a) * h * 0.3 - h * 0.12,
                           x + h * 0.3 + Math.cos(a) * h * 0.62, y - h + Math.sin(a) * h * 0.42 + h * 0.14);
      ctx.stroke();
    }
  } else if (kind === 'pine') {
    const h = s * 1700; if (h < 4) return;
    ctx.fillStyle = '#5c3d24'; ctx.fillRect(x - s * 60, y - h * 0.18, s * 120, h * 0.18);
    ctx.fillStyle = '#1f4d33';
    for (let i = 0; i < 3; i++) {
      const wdt = h * (0.52 - i * 0.13), yy = y - h * (0.14 + i * 0.27);
      ctx.beginPath(); ctx.moveTo(x - wdt / 2, yy); ctx.lineTo(x + wdt / 2, yy);
      ctx.lineTo(x, yy - h * 0.42); ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'sign') {
    const h = s * 700; if (h < 3) return;
    ctx.fillStyle = '#6b7280'; ctx.fillRect(x - s * 25, y - h, s * 50, h);
    ctx.fillStyle = '#f4f1e6'; ctx.fillRect(x - h * 0.42, y - h * 1.35, h * 0.84, h * 0.42);
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.moveTo(x - h * 0.3, y - h * 1.14);
    ctx.lineTo(x + h * 0.12, y - h * 1.14); ctx.lineTo(x + h * 0.12, y - h * 1.28);
    ctx.lineTo(x + h * 0.34, y - h * 1.14); ctx.lineTo(x + h * 0.12, y - h * 1.0);
    ctx.lineTo(x + h * 0.12, y - h * 1.07); ctx.lineTo(x - h * 0.3, y - h * 1.07);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'stand') {
    const wdt = s * 5200, h = s * 1900; if (wdt < 6) return;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x - wdt / 2, y - h * 0.06, wdt, h * 0.08);
    for (let r = 0; r < 4; r++) {
      ctx.fillStyle = ['#d64541', '#f4f1e6', '#2e9be6', '#ffd23f'][r];
      ctx.fillRect(x - wdt / 2 + r * wdt * 0.03, y - h * (0.25 + r * 0.17),
                   wdt * (1 - r * 0.06), h * 0.15);
    }
    ctx.fillStyle = '#22304a';
    ctx.beginPath(); ctx.moveTo(x - wdt * 0.56, y - h * 0.98);
    ctx.lineTo(x + wdt * 0.56, y - h * 0.98); ctx.lineTo(x + wdt * 0.44, y - h * 1.18);
    ctx.lineTo(x - wdt * 0.44, y - h * 1.18); ctx.closePath(); ctx.fill();
  }
}

export function drawKart(ctx, kart, x, y, scale, steer, t) {
  const s = scale * W / 2;               // kart width ~ s*1250
  const wdt = s * 1250, h = s * 980;
  if (wdt < 3) return;
  const bounce = Math.sin(t * 22 + kart.wobble) * h * 0.012 * Math.min(1, kart.speed / 9000);
  const lean = steer * wdt * 0.05 + (kart.drift ? kart.drift * wdt * 0.1 : 0);
  const spinA = kart.spin > 0 ? Math.sin((1.1 - kart.spin) * 14) * 0.9 : 0;
  ctx.save(); ctx.translate(x, y + bounce); ctx.rotate(spinA * 0.35);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.02, wdt * 0.56, h * 0.1, 0, 0, 7); ctx.fill();
  // wake ribbon behind rival karts: cyan streamers flowing toward camera
  if (!kart.isPlayer && kart.speed > 3000) {
    ctx.strokeStyle = 'rgba(80,220,255,0.5)'; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.lineWidth = Math.max(1, wdt * 0.035);
      ctx.beginPath();
      ctx.moveTo(i * wdt * 0.14, -h * 0.18);
      ctx.quadraticCurveTo(i * wdt * 0.3, h * 0.5, i * wdt * 0.52, h * 1.5);
      ctx.stroke();
    }
  }
  // wheels
  ctx.fillStyle = '#15181f';
  for (const [wx, wy, ww, wh] of [[-0.5, -0.3, 0.24, 0.34], [0.26, -0.3, 0.24, 0.34],
                                  [-0.42, -0.52, 0.17, 0.24], [0.25, -0.52, 0.17, 0.24]]) {
    ctx.beginPath(); ctx.roundRect(wx * wdt + lean * 0.2, wy * h, ww * wdt, wh * h, wdt * 0.05); ctx.fill();
    ctx.fillStyle = '#9aa3b2';
    ctx.beginPath(); ctx.arc((wx + ww / 2) * wdt + lean * 0.2, (wy + wh / 2) * h, ww * wdt * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#15181f';
  }
  // body
  const bg = ctx.createLinearGradient(0, -h, 0, 0);
  bg.addColorStop(0, kart.body); bg.addColorStop(1, shade(kart.body, -45));
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-wdt * 0.46, -h * 0.12); ctx.lineTo(-wdt * 0.4, -h * 0.42);
  ctx.lineTo(-wdt * 0.2, -h * 0.52); ctx.lineTo(wdt * 0.2, -h * 0.52);
  ctx.lineTo(wdt * 0.4, -h * 0.42); ctx.lineTo(wdt * 0.46, -h * 0.12);
  ctx.quadraticCurveTo(0, h * 0.06, -wdt * 0.46, -h * 0.12); ctx.fill();
  // rear wing + number plate
  ctx.fillStyle = shade(kart.body, -25);
  ctx.fillRect(-wdt * 0.44 + lean * 0.3, -h * 0.78, wdt * 0.88, h * 0.13);
  ctx.fillRect(-wdt * 0.06, -h * 0.68, wdt * 0.12, h * 0.2);
  ctx.fillStyle = '#f8f6ee';
  ctx.beginPath(); ctx.arc(lean * 0.3, -h * 0.34, wdt * 0.13, 0, 7); ctx.fill();
  ctx.fillStyle = '#1c2434'; ctx.font = `bold ${Math.max(6, wdt * 0.16)}px Verdana`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.i + 1), lean * 0.3, -h * 0.33);
  // driver: suit, arms to wheel, helmet with visor stripe
  ctx.fillStyle = kart.suit;
  ctx.beginPath(); ctx.roundRect(-wdt * 0.17 + lean * 0.5, -h * 0.82, wdt * 0.34, h * 0.36, wdt * 0.09); ctx.fill();
  ctx.strokeStyle = kart.suit; ctx.lineWidth = wdt * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-wdt * 0.15 + lean * 0.5, -h * 0.66);
  ctx.lineTo(-wdt * 0.24 + lean * 0.7, -h * 0.52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wdt * 0.15 + lean * 0.5, -h * 0.66);
  ctx.lineTo(wdt * 0.24 + lean * 0.7, -h * 0.52); ctx.stroke();
  const hg = ctx.createRadialGradient(-wdt * 0.06 + lean * 0.6, -h * 1.02, wdt * 0.03,
                                      lean * 0.6, -h * 0.95, wdt * 0.24);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.35, kart.body); hg.addColorStop(1, shade(kart.body, -35));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(lean * 0.6, -h * 0.95, wdt * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,28,44,0.85)';
  ctx.beginPath(); ctx.roundRect(-wdt * 0.15 + lean * 0.6, -h * 1.0, wdt * 0.3, h * 0.09, wdt * 0.04); ctx.fill();
  // boost flames / drift sparks / shield
  if (kart.boost > 0) {
    for (const fx of [-0.22, 0.22]) {
      const fl = h * (0.5 + Math.random() * 0.45);
      const fg = ctx.createLinearGradient(0, 0, 0, fl);
      fg.addColorStop(0, '#bdf3ff'); fg.addColorStop(0.4, '#37c8e8'); fg.addColorStop(1, 'rgba(55,200,232,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(fx * wdt - wdt * 0.09, -h * 0.05);
      ctx.lineTo(fx * wdt + wdt * 0.09, -h * 0.05); ctx.lineTo(fx * wdt, fl);
      ctx.closePath(); ctx.fill();
    }
  }
  if (kart.drift && kart.speed > 5000) {
    ctx.fillStyle = kart.driftCharge > 0.7 ? '#ffd23f' : '#9be7ff';
    for (let i = 0; i < 8; i++) {
      const px = -kart.drift * wdt * (0.3 + Math.random() * 0.35);
      ctx.fillRect(px, -h * 0.06 + Math.random() * h * 0.1, wdt * 0.045, wdt * 0.045);
    }
  }
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = Math.max(1.5, wdt * 0.03);
    ctx.beginPath(); ctx.ellipse(0, -h * 0.5, wdt * 0.62, h * 0.72, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function renderRace(ctx, game, t) {
  const { track, player, karts, projectiles } = game;
  const segs = track.segments, N = segs.length;
  const baseSeg = findSegment(track, game.position);
  const basePct = (game.position % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, game.position + CAM_H * 2);
  const playerPct = ((game.position + CAM_H * 2) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  drawSky(ctx, track.pal, game.skyShift, t);
  let maxY = H, x = 0, dx = -(baseSeg.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW; n++) {
    const seg = segs[(baseSeg.index + n) % N];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = fogAlpha(n);
    seg.clip = maxY;
    const camZ = game.position - (seg.looped ? track.length : 0);
    project(seg.p1, player.offset * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, player.offset * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx; dx += seg.curve;
    seg.p1.world.x = 0; seg.p2.world.x = 0;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawn.push(seg);
    const pal = track.pal, c = seg.color;
    ctx.fillStyle = c === 'A' ? pal.grassA : pal.grassB;
    ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    const r1 = seg.p1.screen.w * 0.14, r2 = seg.p2.screen.w * 0.14;
    poly(ctx, seg.p1.screen.x - seg.p1.screen.w - r1, seg.p1.screen.y,
              seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
              seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
              seg.p2.screen.x - seg.p2.screen.w - r2, seg.p2.screen.y,
              c === 'A' ? pal.rumbleA : pal.rumbleB);
    poly(ctx, seg.p1.screen.x + seg.p1.screen.w + r1, seg.p1.screen.y,
              seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
              seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
              seg.p2.screen.x + seg.p2.screen.w + r2, seg.p2.screen.y,
              c === 'A' ? pal.rumbleA : pal.rumbleB);
    poly(ctx, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
              seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
              seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
              seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
              seg.index < 3 ? (seg.index % 2 ? '#22262f' : '#f4f1e6')
                            : (c === 'A' ? pal.roadA : pal.roadB));
    if (seg.pad) {
      const pw = seg.p1.screen.w * 0.34, pw2 = seg.p2.screen.w * 0.34;
      poly(ctx, seg.p1.screen.x - pw, seg.p1.screen.y, seg.p1.screen.x + pw, seg.p1.screen.y,
                seg.p2.screen.x + pw2, seg.p2.screen.y, seg.p2.screen.x - pw2, seg.p2.screen.y, '#37c8e8');
    }
    if (c === 'A' && seg.index >= 3) {
      const lw = seg.p1.screen.w * 0.02, lw2 = seg.p2.screen.w * 0.02;
      for (const f of [-0.5, 0, 0.5])
        poly(ctx, seg.p1.screen.x + seg.p1.screen.w * f - lw, seg.p1.screen.y,
                  seg.p1.screen.x + seg.p1.screen.w * f + lw, seg.p1.screen.y,
                  seg.p2.screen.x + seg.p2.screen.w * f + lw2, seg.p2.screen.y,
                  seg.p2.screen.x + seg.p2.screen.w * f - lw2, seg.p2.screen.y, pal.lane);
    }
    maxY = seg.p1.screen.y;
  }
  // sprites, items, karts back to front
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    for (const sp of seg.sprites) {
      const sx = seg.p1.screen.x + seg.p1.screen.scale * sp.offset * ROAD_W * W / 2;
      drawSprite(ctx, sp.kind, sx, seg.p1.screen.y, seg.p1.screen.scale, track.pal);
    }
    for (const it of seg.items) {
      if (it.taken > 0) continue;
      const sx = seg.p1.screen.x + seg.p1.screen.scale * it.offset * ROAD_W * W / 2;
      const s = seg.p1.screen.scale * W / 2, sz = s * 620;
      if (sz < 3) continue;
      const bob = Math.sin(t * 3 + it.spin) * sz * 0.12;
      ctx.save(); ctx.translate(sx, seg.p1.screen.y - sz * 0.75 + bob);
      ctx.rotate(Math.sin(t * 2.4 + it.spin) * 0.35);
      const ig = ctx.createLinearGradient(0, -sz / 2, 0, sz / 2);
      ig.addColorStop(0, '#ffe98a'); ig.addColorStop(1, '#f39c12');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.roundRect(-sz / 2, -sz / 2, sz, sz, sz * 0.16); ctx.fill();
      ctx.strokeStyle = '#fff7dd'; ctx.lineWidth = Math.max(1, sz * 0.06); ctx.stroke();
      ctx.fillStyle = '#7a4a00'; ctx.font = `bold ${sz * 0.62}px Verdana`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, sz * 0.03);
      ctx.restore();
    }
    for (const kart of seg.cars) {
      const pct = ((kart.z % SEG_LEN) / SEG_LEN);
      const sx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct
        + seg.p1.screen.scale * kart.offset * ROAD_W * W / 2;
      const sy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      drawKart(ctx, kart, sx, sy, seg.p1.screen.scale, 0, t);
    }
    if (seg.fog > 0.02) {
      ctx.globalAlpha = seg.fog * 0.85; ctx.fillStyle = track.pal.fog;
      ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
      ctx.globalAlpha = 1;
    }
  }
  // projectiles as glowing orbs over the road
  for (const pr of projectiles) {
    const seg = findSegment(track, pr.z);
    if (!drawn.includes(seg)) continue;
    const sx = seg.p1.screen.x + seg.p1.screen.scale * pr.offset * ROAD_W * W / 2;
    const s = seg.p1.screen.scale * W / 2, r = Math.max(3, s * 260);
    ctx.fillStyle = pr.kind === 'comet' ? '#ff7b54' : '#f4f1e6';
    ctx.beginPath(); ctx.arc(sx, seg.p1.screen.y - r * 1.4, r, 0, 7); ctx.fill();
  }
  // player kart, big at bottom centre
  const pScale = CAM_DEPTH / (CAM_H * 2) * 0.92;
  drawKart(ctx, player, W / 2 + game.steerVis * 26, H - 18, pScale, game.steerVis, t);
  drawHUD(ctx, game, t);
}

function panel(ctx, x, y, w, h, fill = 'rgba(10,16,34,0.62)') {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
}

export function drawHUD(ctx, game, t) {
  const p = game.player;
  // mechanism banner across the top
  ctx.fillStyle = 'rgba(8,12,28,0.72)'; ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 25px Verdana';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SLIPSTREAM GP — THE FURTHER BACK YOU ARE, THE FASTER THE WAKE PULLS YOU', W / 2, 33);
  // position + lap, top-left
  panel(ctx, 22, 82, 252, 118);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.font = 'bold 62px Verdana';
  ctx.fillText(`${p.place}`, 44, 128);
  ctx.font = 'bold 26px Verdana'; ctx.fillStyle = '#9fb4d8';
  ctx.fillText(`/ ${game.karts.length}`, 118, 140);
  ctx.font = 'bold 27px Verdana'; ctx.fillStyle = '#ffd23f';
  ctx.fillText(`LAP ${Math.min(p.lap, 3)}/3`, 44, 178);
  // wake meter, top-right: the causal HUD
  panel(ctx, W - 352, 82, 330, 118);
  ctx.fillStyle = '#9be7ff'; ctx.font = 'bold 21px Verdana';
  ctx.fillText(p.wakeFrom ? `IN ${p.wakeFrom.name}'S WAKE` : 'NO WAKE — FIND A RIVAL', W - 330, 108);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(W - 330, 126, 286, 26, 8); ctx.fill();
  const wg = ctx.createLinearGradient(W - 330, 0, W - 44, 0);
  wg.addColorStop(0, '#37c8e8'); wg.addColorStop(1, '#bdf3ff');
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.roundRect(W - 330, 126, 286 * p.wake, 26, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Verdana';
  ctx.fillText(`WAKE PULL +${Math.round(p.wake * 38)}% SPEED`, W - 330, 178);
  // item slot, bottom-left
  panel(ctx, 22, H - 138, 150, 116);
  ctx.textAlign = 'center';
  if (p.item) {
    const it = ITEMS[p.item];
    ctx.fillStyle = it.color; ctx.font = 'bold 54px Verdana';
    ctx.fillText(it.glyph, 97, H - 96);
    ctx.font = 'bold 20px Verdana'; ctx.fillText(it.label, 97, H - 46);
  } else {
    ctx.fillStyle = '#5f7195'; ctx.font = 'bold 40px Verdana';
    ctx.fillText('?', 97, H - 96);
    ctx.font = 'bold 16px Verdana'; ctx.fillText('NO ITEM', 97, H - 46);
  }
  // speed, bottom-right
  panel(ctx, W - 232, H - 138, 210, 116);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 56px Verdana';
  ctx.fillText(String(Math.round(p.speed / 62)), W - 127, H - 94);
  ctx.fillStyle = '#9fb4d8'; ctx.font = 'bold 18px Verdana';
  ctx.fillText(p.boost > 0 ? 'km/h · BOOST!' : 'km/h', W - 127, H - 46);
  // standings strip, right side
  panel(ctx, W - 196, 216, 174, 34 + game.karts.length * 30);
  ctx.textAlign = 'left'; ctx.font = 'bold 19px Verdana';
  [...game.karts].sort((a, b) => a.place - b.place).forEach((k, i) => {
    ctx.fillStyle = k.body; ctx.fillRect(W - 182, 232 + i * 30, 16, 16);
    ctx.fillStyle = k.isPlayer ? '#ffd23f' : '#dbe6f7';
    ctx.fillText(`${k.place} ${k.name}`, W - 158, 241 + i * 30);
  });
  if (game.message && game.messageT > 0) {
    ctx.textAlign = 'center'; ctx.font = 'bold 44px Verdana';
    ctx.fillStyle = 'rgba(8,12,28,0.55)';
    const wdt = ctx.measureText(game.message).width + 56;
    ctx.beginPath(); ctx.roundRect(W / 2 - wdt / 2, 196, wdt, 66, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(game.message, W / 2, 231);
  }
}
