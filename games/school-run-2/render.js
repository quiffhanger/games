// Drawing for School Run 2: world, characters, effects and the HUD.
import { T, G, ROUTES } from './levels.js';
import {
  drawKid, drawFoe, drawStar, drawGold, drawPower, drawPowerIcon, drawChoc, drawMover,
  drawTramp, drawCheckpoint, drawGoal, drawBall, drawSign, POWER_INFO,
} from './art-things.js';
import { makeBackdrop, drawBackdrop, drawTiles, drawDeco, drawFinish } from './art-world.js';
import { W, input, clockText } from './game.js';

let backdrop = null;
let backdropKey = '';

function playerPose() {
  const P = W.P;
  if (W.mode === 'clear' || W.mode === 'win') return 'cheer';
  if (P.climbing) return 'climb';
  if (!P.ground) return 'jump';
  return Math.abs(P.vx) > 30 ? 'run' : 'idle';
}

function drawPlayer(ctx) {
  const P = W.P, pw = P.pw;
  const cx = P.x + P.w / 2;
  let feet = P.y + P.h;
  if (P.invuln > 0 && W.mode === 'play' && Math.floor(W.t * 14) % 2 === 0 && P.rescue <= 0) return;

  // A friendly balloon carries the kid back after a tumble, or on a FLY power.
  if (pw.balloon || P.rescue > 0) {
    const col = pw.balloon ? '#ff5ea8' : '#4fb8ff';
    const by = P.y - 46 + Math.sin(W.t * 5) * 3;
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, P.y + 14); ctx.lineTo(cx, by + 24); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(cx, by, 20, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(cx - 7, by - 9, 5, 8, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  if (pw.scooter) {
    ctx.strokeStyle = '#22c1c3'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 22, feet - 7); ctx.lineTo(cx + 20, feet - 7); ctx.lineTo(cx + 20 + P.face * 4, feet - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 12 + P.face * 4, feet - 44); ctx.lineTo(cx + 28 + P.face * 4, feet - 44); ctx.stroke();
    ctx.fillStyle = '#333';
    for (const dx of [-20, 20]) { ctx.beginPath(); ctx.arc(cx + dx, feet - 5, 6, 0, Math.PI * 2); ctx.fill(); }
    feet -= 9;
  }
  const blink = pw.broccoli && pw.broccoli < 1.5 && Math.floor(W.t * 10) % 2;
  const scale = pw.broccoli && !blink ? 1.45 : 1;
  drawKid(ctx, W.who, cx, feet, {
    face: P.face, t: W.t, pose: playerPose(), scale,
    swing: P.swing > 0 ? 1 - P.swing / 0.28 : 0,
  });
  if (P.shield) {
    ctx.strokeStyle = 'rgba(120,160,255,.9)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(140,180,255,.22)';
    ctx.beginPath(); ctx.ellipse(cx, P.y + P.h / 2 - 4, 34, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath(); ctx.ellipse(cx - 14, P.y + 2, 6, 10, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (pw.magnet) {
    ctx.strokeStyle = `rgba(255,77,109,${0.25 + 0.2 * Math.sin(W.t * 8)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, P.y + P.h / 2, 60 + (W.t * 60) % 40, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawParts(ctx) {
  for (const p of W.parts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.3));
    if (p.kind === 'star') drawStar(ctx, p.x, p.y, p.size, 0);
    else if (p.kind === 'conf') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin + p.life * 9);
      ctx.fillStyle = p.col; ctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size);
      ctx.restore();
    } else {
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = '900 20px system-ui, sans-serif';
  for (const p of W.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,24,50,.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.col;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function pill(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,24,50,.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

function drawHud(ctx, VW, VH, inset) {
  const x0 = 76 + inset;
  ctx.textBaseline = 'middle';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'left';

  pill(ctx, x0, 10, 92, 32);
  drawStar(ctx, x0 + 18, 26, 11, W.t);
  ctx.fillStyle = '#fff';
  ctx.fillText(String(W.stars), x0 + 36, 27);

  pill(ctx, x0 + 100, 10, 96, 32);
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < W.stageGold ? 1 : 0.28;
    ctx.save(); ctx.translate(x0 + 120 + i * 28, 26); ctx.scale(0.62, 0.62);
    drawGold(ctx, W.who, 0, 0, i < W.stageGold ? W.t : 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Route map: five stops from home to school.
  const stages = ROUTES[W.who].stages.length;
  const bw = Math.min(250, VW - 520), bx = VW / 2 - bw / 2 + 20, by = 26;
  if (bw > 120) {
    const L = W.level;
    const frac = Math.max(0, Math.min(1, (W.P.x - L.spawn.x) / (L.endX - L.spawn.x)));
    const prog = (W.stage + frac) / stages;
    ctx.strokeStyle = 'rgba(20,24,50,.55)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw * prog, by); ctx.stroke();
    for (let i = 0; i <= stages; i++) {
      ctx.fillStyle = i <= W.stage ? '#ffd23c' : '#fff';
      ctx.beginPath(); ctx.arc(bx + (bw * i) / stages, by, i === stages ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(bx + bw * prog, by + 12); ctx.scale(0.42, 0.42);
    drawKid(ctx, W.who, 0, 0, { face: 1, t: W.t, pose: 'run' });
    ctx.restore();
  }

  // Clock
  const cw = 86, cxr = VW - 166 - inset;
  pill(ctx, cxr, 10, cw, 32);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cxr + 17, 26, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cxr + 17, 21); ctx.lineTo(cxr + 17, 26); ctx.lineTo(cxr + 21, 28); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillText(clockText(), cxr + 32, 27);

  // Active power-ups with shrinking timer bars.
  let px = x0;
  const kinds = Object.keys(W.P.pw);
  if (W.P.shield) kinds.unshift('blueberry');
  for (const k of kinds) {
    pill(ctx, px, 50, 64, 30);
    drawPowerIcon(ctx, k, px + 16, 65, 0.55);
    const info = POWER_INFO[k];
    const frac = k === 'blueberry' ? 1 : W.P.pw[k] / info.time;
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.fillRect(px + 30, 62, 26, 6);
    ctx.fillStyle = info.col;
    ctx.fillRect(px + 30, 62, 26 * frac, 6);
    px += 70;
  }

  // Stage name banner
  if (W.banner > 0 && W.mode === 'play') {
    const a = Math.min(1, W.banner, (3 - W.banner) * 3);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(20,24,50,.85)';
    ctx.strokeText(W.level.name, VW / 2, VH * 0.3);
    ctx.fillStyle = '#fff';
    ctx.fillText(W.level.name, VW / 2, VH * 0.3);
    ctx.font = '800 18px system-ui, sans-serif';
    const sub = `Stop ${W.stage + 1} of ${stages}`;
    ctx.lineWidth = 5;
    ctx.strokeText(sub, VW / 2, VH * 0.3 + 36);
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(sub, VW / 2, VH * 0.3 + 36);
    ctx.globalAlpha = 1;
  }
  ctx.textBaseline = 'alphabetic';
}

export function render(ctx, VW, VH, scale, inset = 0) {
  const L = W.level;
  if (!L) return;
  const key = L.theme + '@' + scale;
  if (key !== backdropKey) { backdrop = makeBackdrop(L.theme, scale); backdropKey = key; }
  const camX = Math.round(W.cam.x * scale) / scale;
  const camY = Math.round(W.cam.y * scale) / scale;

  drawBackdrop(ctx, backdrop, L.theme, camX, camY, VW, VH, W.t);

  ctx.save();
  ctx.translate(-camX, -camY);
  const vis = (x, pad = 200) => x > camX - pad && x < camX + VW + pad;
  const gy = G * T;

  for (const d of W.decos) if (vis(d.x, 320)) drawDeco(ctx, d, L.theme, W.t);
  if (W.finish && vis(W.finish.x, 900)) drawFinish(ctx, W.finish.x, W.finish.school, W.t, W.finish.reached);
  for (const s of W.signs) if (vis(s.x)) drawSign(ctx, s.x, gy, s.icon, W.who);
  for (const g of W.goals_) if (vis(g.x)) drawGoal(ctx, g.x, gy, g.scored, W.t);
  for (const cp of W.checkpoints) if (vis(cp.x)) drawCheckpoint(ctx, cp.x, gy, cp.on, W.t);

  drawTiles(ctx, L, L.theme, camX, camY, VW, VH, W.t, (c, r) => W.temps.get(c + ',' + r)?.left ?? 9);

  for (const tr of W.tramps) if (vis(tr.x)) drawTramp(ctx, tr.x, tr.y, tr.squash);
  for (const m of W.movers) if (vis(m.x, 300)) drawMover(ctx, m.skin, m.x, m.y, m.w, W.t);

  for (const it of W.items) {
    if (it.got || !vis(it.x, 60)) continue;
    const bob = Math.sin(W.t * 3 + it.x * 0.02) * 4;
    if (it.type === 'star') drawStar(ctx, it.x, it.y + bob, 12, W.t + it.x * 0.01);
    else if (it.type === 'power') drawPower(ctx, it.kind, it.x, it.y + bob, W.t);
    else if (it.type === 'gold') drawGold(ctx, W.who, it.x, it.y + bob, W.t);
    else drawChoc(ctx, it.x, it.y + bob, W.t);
  }
  for (const s of W.loose) {
    if (s.life < 1.5 && Math.floor(W.t * 12) % 2) continue;
    drawStar(ctx, s.x + 8, s.y + 8, 10, W.t * 3);
  }
  for (const f of W.foes) if (vis(f.x)) drawFoe(ctx, f, W.t);
  for (const b of W.balls) drawBall(ctx, b.x + 6, b.y + 6);
  if (W.mode !== 'title') drawPlayer(ctx);
  drawParts(ctx);
  ctx.restore();

  if (W.mode !== 'title') drawHud(ctx, VW, VH, inset);
}

// Used by the title screen for the character cards.
export function drawPortrait(canvas, who) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = 120, h = 110;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save(); ctx.translate(46, 100); ctx.scale(1.35, 1.35);
  drawKid(ctx, who, 0, 0, { face: 1, t: 0.2, pose: 'cheer' });
  ctx.restore();
  ctx.save(); ctx.translate(96, 34);
  drawGold(ctx, who, 0, 0, 0);
  ctx.restore();
}

export { input };
