// Characters, baddies and collectables for School Run 2. All vector-drawn.

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ell(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}
function limb(ctx, x1, y1, x2, y2, w, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

const KIDS = {
  seb: {
    h: 58, hair: '#cba46e', hairDark: '#a9823f', top: '#2f5d3a', trim: '#f2c230',
    legs: '#5b6470', bag: '#e3342f', skin: '#ffd9b8',
  },
  isla: {
    h: 64, hair: '#bb7e49', hairDark: '#96602f', top: '#1f2f5c', trim: '#c9a227',
    legs: '#2a3550', bag: '#19b5a5', skin: '#ffd9b8',
  },
};

// Draws a kid with feet at (x, y). o: face, t, pose, swing, scale.
export function drawKid(ctx, who, x, y, o = {}) {
  const k = KIDS[who];
  const t = o.t || 0;
  const pose = o.pose || 'idle';
  const s = o.scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((o.face || 1) * s, s);

  const run = pose === 'run' ? Math.sin(t * 16) : 0;
  const bob = pose === 'run' ? Math.abs(Math.cos(t * 16)) * 2 : pose === 'idle' ? Math.sin(t * 3) : 0;
  const H = k.h;
  const hipY = -H * 0.30;
  const shY = -H * 0.56 - bob;
  const headY = -H * 0.76 - bob;
  const headR = H * 0.24;

  // Legs
  let l1 = run * 9, l2 = -run * 9, lift1 = 0, lift2 = 0;
  if (pose === 'jump') { l1 = -6; l2 = 7; lift1 = 6; lift2 = 2; }
  if (pose === 'climb') { l1 = -5; l2 = 5; lift1 = (Math.sin(t * 9) + 1) * 4; lift2 = (Math.sin(t * 9 + Math.PI) + 1) * 4; }
  if (pose === 'cheer') { lift1 = lift2 = Math.abs(Math.sin(t * 8)) * 3; }
  limb(ctx, -4, hipY, -4 + l1, -3 - lift1, 7, k.legs);
  limb(ctx, 4, hipY, 4 + l2, -3 - lift2, 7, k.legs);
  ctx.fillStyle = '#2b2b33';
  rr(ctx, -9 + l1, -6 - lift1, 12, 6, 3); ctx.fill();
  rr(ctx, -1 + l2, -6 - lift2, 12, 6, 3); ctx.fill();

  // Backpack
  ctx.fillStyle = k.bag;
  rr(ctx, -15, shY - 2, 11, H * 0.28, 4); ctx.fill();

  // Body (school jumper / blazer)
  ctx.fillStyle = k.top;
  rr(ctx, -9, shY - 3, 18, hipY - shY + 6, 6); ctx.fill();
  if (who === 'isla') {
    ctx.fillStyle = '#3c4a78';
    ctx.beginPath();
    ctx.moveTo(-10, hipY); ctx.lineTo(10, hipY); ctx.lineTo(12, hipY + 9); ctx.lineTo(-12, hipY + 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = k.trim;
  ctx.fillRect(1, shY + 2, 5, 5);

  // Arms
  let ax = 6 - run * 8, ay = shY + 14;
  let bx = -3 + run * 8, by = shY + 14;
  if (pose === 'jump' || pose === 'cheer') { ax = 12; ay = shY - 12; bx = -10; by = shY - 12; }
  if (pose === 'climb') {
    ax = 9; ay = shY - 10 + Math.sin(t * 9) * 5;
    bx = -3; by = shY - 10 - Math.sin(t * 9) * 5;
  }
  if (o.swing > 0) { ax = 14; ay = shY + 4; }
  limb(ctx, -6, shY + 2, bx, by, 6, k.top);
  limb(ctx, 6, shY + 2, ax, ay, 6, k.top);
  ctx.fillStyle = k.skin;
  ell(ctx, ax, ay, 3.5, 3.5); ctx.fill();
  ell(ctx, bx, by, 3.5, 3.5); ctx.fill();

  // Hockey stick mid-swing
  if (o.swing > 0) {
    const a = -1.9 + (1 - o.swing) * 2.6;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.strokeStyle = '#e94f9b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.quadraticCurveTo(0, 37, 8, 36);
    ctx.stroke();
    ctx.restore();
  }

  // Head
  if (who === 'isla') {
    const sway = Math.sin(t * (pose === 'run' ? 14 : 3)) * 5;
    ctx.fillStyle = k.hair;
    ctx.beginPath();
    ctx.moveTo(-headR + 2, headY - 4);
    ctx.quadraticCurveTo(-headR - 16, headY + 2 + sway, -headR - 8, headY + 24 + sway);
    ctx.quadraticCurveTo(-headR - 2, headY + 10, -headR + 4, headY + 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = k.skin;
  ell(ctx, 0, headY, headR, headR); ctx.fill();
  ctx.fillStyle = k.hair;
  ctx.beginPath();
  ctx.arc(0, headY - 1, headR + 1, Math.PI * 1.02, TAU * 0.995);
  ctx.quadraticCurveTo(headR * 0.5, headY - headR * 0.35, 2, headY - headR * 0.55);
  ctx.quadraticCurveTo(-headR * 0.6, headY - headR * 0.3, -headR - 1, headY + 1);
  ctx.closePath(); ctx.fill();
  if (who === 'isla') {
    ctx.fillStyle = '#e94f9b';
    ell(ctx, -headR + 1, headY - 3, 3.5, 3.5); ctx.fill();
  } else {
    ctx.fillStyle = k.hairDark;
    ctx.beginPath();
    ctx.moveTo(-4, headY - headR - 1); ctx.lineTo(1, headY - headR - 7); ctx.lineTo(4, headY - headR);
    ctx.closePath(); ctx.fill();
  }
  // Face
  const blink = (t % 3.2) > 3.05;
  ctx.fillStyle = '#2b2b33';
  if (blink) {
    ctx.fillRect(1, headY, 5, 1.5); ctx.fillRect(8, headY, 4, 1.5);
  } else {
    ell(ctx, 4, headY + 0.5, 2.2, 3); ctx.fill();
    ell(ctx, 10.5, headY + 0.5, 1.9, 2.8); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,120,120,.45)';
  ell(ctx, 1, headY + 7, 3, 2); ctx.fill();
  ctx.strokeStyle = '#a3463c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (pose === 'jump' || pose === 'cheer') {
    ctx.fillStyle = '#a3463c';
    ctx.arc(7, headY + 7, 3.2, 0, Math.PI); ctx.fill();
  } else {
    ctx.arc(7, headY + 5.5, 3.5, 0.2, Math.PI - 0.5); ctx.stroke();
  }
  ctx.restore();
}

// ── Baddies: friendly blocky monsters ────────────────────────────────
const FOE_COL = {
  zombie: ['#6fbf5f', '#3f6fd0'], creeper: ['#58c14a', '#3e9a35'],
  skeleton: ['#e9e9e2', '#c9c9c0'], slime: ['#8be36b', '#5fbf47'],
};

export function drawFoe(ctx, f, t) {
  const { kind, w, h } = f;
  ctx.save();
  ctx.translate(f.x + w / 2, f.y + h);
  const sq = f.dead > 0 ? Math.max(0.15, 1 - f.dead * 5) : 1;
  ctx.scale(f.face || 1, 1);
  if (kind === 'spider') {
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, -h - 600); ctx.stroke();
    ctx.scale(1, sq);
    ctx.strokeStyle = '#2d2438'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const wig = Math.sin(t * 8 + i) * 3;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * 8, -h / 2);
        ctx.quadraticCurveTo(sx * 22, -h / 2 - 14 + i * 5, sx * 24, -h / 2 - 4 + i * 7 + wig);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#3b2f4a';
    ell(ctx, 0, -h / 2, 15, 14); ctx.fill();
    ctx.fillStyle = '#ff5a5a';
    ell(ctx, -5, -h / 2 - 2, 3.5, 4); ctx.fill();
    ell(ctx, 6, -h / 2 - 2, 3.5, 4); ctx.fill();
  } else if (kind === 'pigeon') {
    ctx.scale(1, sq);
    const flap = Math.sin(t * 14) * 10;
    ctx.fillStyle = '#8f9bb3';
    ell(ctx, 0, -h / 2, 17, 11); ctx.fill();
    ctx.fillStyle = '#6f7b96';
    ctx.beginPath();
    ctx.moveTo(-8, -h / 2 - 2); ctx.lineTo(4, -h / 2 - 2); ctx.lineTo(-6, -h / 2 - 14 - flap);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8b4cc';
    ell(ctx, 13, -h / 2 - 8, 8, 8); ctx.fill();
    ctx.fillStyle = '#6fd0a8';
    ctx.fillRect(7, -h / 2 - 3, 10, 3);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(20, -h / 2 - 9); ctx.lineTo(27, -h / 2 - 6); ctx.lineTo(20, -h / 2 - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#222';
    ell(ctx, 15, -h / 2 - 9, 1.8, 1.8); ctx.fill();
  } else if (kind === 'slime') {
    const squish = 1 + Math.sin(t * 6) * 0.06;
    ctx.scale(1 / squish, squish * sq);
    ctx.fillStyle = 'rgba(120,220,90,.85)';
    rr(ctx, -w / 2, -h, w, h, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    rr(ctx, -w / 2 + 4, -h + 4, w - 20, 6, 3); ctx.fill();
    ctx.fillStyle = '#255a1c';
    ctx.fillRect(-9, -h * 0.62, 6, 7); ctx.fillRect(4, -h * 0.62, 6, 7);
    ctx.fillRect(-4, -h * 0.3, 9, 3);
  } else {
    // zombie / creeper / skeleton: blocky walkers
    ctx.scale(1, sq);
    const [c1, c2] = FOE_COL[kind];
    const step = Math.sin(t * 9) * 4;
    ctx.fillStyle = kind === 'zombie' ? '#3b3f8f' : c2;
    ctx.fillRect(-9, -14, 8, 14 - Math.max(0, step));
    ctx.fillRect(1, -14, 8, 14 - Math.max(0, -step));
    ctx.fillStyle = c2;
    ctx.fillRect(-10, -30, 20, 18);
    if (kind === 'zombie') {
      ctx.fillStyle = c1;
      ctx.fillRect(6, -28, 16, 6);
    }
    ctx.fillStyle = c1;
    ctx.fillRect(-13, -h, 26, 22);
    ctx.fillStyle = kind === 'skeleton' ? '#444' : '#16331a';
    if (kind === 'creeper') {
      ctx.fillRect(-8, -h + 6, 6, 6); ctx.fillRect(3, -h + 6, 6, 6);
      ctx.fillRect(-2, -h + 11, 5, 7); ctx.fillRect(-5, -h + 14, 3, 6); ctx.fillRect(3, -h + 14, 3, 6);
    } else {
      ctx.fillRect(-7, -h + 7, 6, 5); ctx.fillRect(4, -h + 7, 6, 5);
      ctx.fillRect(-5, -h + 15, 12, 3);
    }
  }
  ctx.restore();
}

// ── Collectables ─────────────────────────────────────────────────────
export function drawStar(ctx, x, y, r, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.cos(t * 3) * 0.25 + 0.85, 1);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.48 : r;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffd23c';
  ctx.fill();
  ctx.strokeStyle = '#e59a12';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ell(ctx, -r * 0.2, -r * 0.25, r * 0.18, r * 0.12); ctx.fill();
  ctx.restore();
}

export function drawLegoBrick(ctx, x, y, w, h, col, dark) {
  ctx.fillStyle = dark;
  ctx.fillRect(x + w * 0.14, y - h * 0.22, w * 0.26, h * 0.3);
  ctx.fillRect(x + w * 0.6, y - h * 0.22, w * 0.26, h * 0.3);
  ctx.fillStyle = col;
  rr(ctx, x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ctx.fillRect(x + 2, y + 2, w - 4, h * 0.2);
  ctx.fillStyle = dark;
  ctx.fillRect(x, y + h - 3, w, 3);
}

// The special collectable: golden Lego brick for Seb, gold medal for Isla.
export function drawGold(ctx, who, x, y, t = 0) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3) * 3);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255,240,150,.9)');
  glow.addColorStop(1, 'rgba(255,240,150,0)');
  ctx.fillStyle = glow;
  ell(ctx, 0, 0, 30, 30); ctx.fill();
  if (who === 'seb') {
    drawLegoBrick(ctx, -15, -8, 30, 19, '#ffcc1f', '#d99a00');
  } else {
    ctx.fillStyle = '#e94f9b';
    ctx.beginPath();
    ctx.moveTo(-9, -20); ctx.lineTo(-2, -20); ctx.lineTo(3, -4); ctx.lineTo(-4, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3aa0ff';
    ctx.beginPath();
    ctx.moveTo(9, -20); ctx.lineTo(2, -20); ctx.lineTo(-3, -4); ctx.lineTo(4, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcc1f';
    ell(ctx, 0, 5, 13, 13); ctx.fill();
    ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 2.5; ctx.stroke();
    drawStar(ctx, 0, 5, 7, 0);
  }
  ctx.restore();
}

export const POWER_INFO = {
  carrot:    { label: 'ZOOM!',        time: 8,  col: '#ff8a2a' },
  banana:    { label: 'SUPER JUMP!',  time: 10, col: '#ffd93b' },
  blueberry: { label: 'BUBBLE!',      time: 0,  col: '#5a7dff' },
  broccoli:  { label: 'GIANT!',       time: 9,  col: '#4fb84a' },
  magnet:    { label: 'STAR MAGNET!', time: 12, col: '#ff4d6d' },
  balloon:   { label: 'FLY!',         time: 7,  col: '#ff5ea8' },
  scooter:   { label: 'SCOOTER!',     time: 9,  col: '#22c1c3' },
};

export function drawPowerIcon(ctx, kind, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  switch (kind) {
    case 'carrot':
      ctx.fillStyle = '#4fb84a';
      ctx.fillRect(-2, -15, 4, 8); ctx.fillRect(-7, -13, 4, 6); ctx.fillRect(3, -13, 4, 6);
      ctx.fillStyle = '#ff8a2a';
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
      break;
    case 'banana':
      ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, -8, 14, 0.5, 2.6); ctx.stroke();
      ctx.strokeStyle = '#8a6a1c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -8, 14, 0.42, 0.55); ctx.stroke();
      break;
    case 'blueberry':
      ctx.fillStyle = '#5a7dff';
      ell(ctx, -5, 2, 9, 9); ctx.fill(); ell(ctx, 7, -2, 8, 8); ctx.fill();
      ctx.fillStyle = '#2c3f9e';
      ell(ctx, -5, -2, 3, 2); ctx.fill(); ell(ctx, 7, -6, 3, 2); ctx.fill();
      break;
    case 'broccoli':
      ctx.fillStyle = '#9ad17a';
      ctx.fillRect(-4, 0, 8, 14);
      ctx.fillStyle = '#3f9e3a';
      ell(ctx, -7, -2, 8, 8); ctx.fill(); ell(ctx, 7, -2, 8, 8); ctx.fill(); ell(ctx, 0, -9, 9, 9); ctx.fill();
      break;
    case 'magnet':
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 8; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.moveTo(9, 0); ctx.lineTo(9, -12); ctx.moveTo(-9, 0); ctx.lineTo(-9, -12); ctx.stroke();
      ctx.fillStyle = '#e8e8f0';
      ctx.fillRect(-13, -15, 8, 5); ctx.fillRect(5, -15, 8, 5);
      break;
    case 'balloon':
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 15); ctx.stroke();
      ctx.fillStyle = '#ff5ea8';
      ell(ctx, 0, -5, 10, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ell(ctx, -3, -9, 3, 4); ctx.fill();
      break;
    case 'scooter':
      ctx.strokeStyle = '#22c1c3'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(8, 8); ctx.lineTo(5, -13); ctx.lineTo(11, -13); ctx.stroke();
      ctx.fillStyle = '#333';
      ell(ctx, -11, 11, 4, 4); ctx.fill(); ell(ctx, 9, 11, 4, 4); ctx.fill();
      break;
  }
  ctx.restore();
}

export function drawPower(ctx, kind, x, y, t = 0) {
  const by = y + Math.sin(t * 3 + x) * 4;
  const col = POWER_INFO[kind].col;
  ctx.save();
  ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.1;
  ctx.fillStyle = col;
  ell(ctx, x, by, 27, 27); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ell(ctx, x, by, 21, 21); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  drawPowerIcon(ctx, kind, x, by, 0.95);
}

export function drawChoc(ctx, x, y, t = 0) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3) * 3);
  ctx.rotate(Math.sin(t * 2) * 0.15);
  ctx.fillStyle = '#6b3b1c';
  rr(ctx, -14, -18, 28, 36, 4); ctx.fill();
  ctx.fillStyle = '#8a5230';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) ctx.fillRect(-11 + i * 12, -15 + j * 9, 10, 7);
  ctx.fillStyle = '#c9d6ff';
  rr(ctx, -15, 2, 30, 17, 3); ctx.fill();
  ctx.fillStyle = '#7b5cff';
  ctx.fillRect(-15, 7, 30, 5);
  ctx.restore();
}

// ── Level furniture ──────────────────────────────────────────────────
export function drawMover(ctx, skin, x, y, w, t) {
  ctx.save();
  ctx.translate(x, y);
  if (skin === 'bus') {
    ctx.fillStyle = '#e23b3b';
    rr(ctx, 0, 0, w, 44, 8); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(0, 26, w, 5);
    ctx.fillStyle = '#bfe9ff';
    for (let i = 0; i < 4; i++) rr(ctx, 8 + i * (w - 16) / 4, 7, (w - 16) / 4 - 6, 15, 3), ctx.fill();
    ctx.fillStyle = '#2b2b33';
    ell(ctx, 26, 46, 10, 10); ctx.fill(); ell(ctx, w - 26, 46, 10, 10); ctx.fill();
    ctx.fillStyle = '#aaa';
    ell(ctx, 26, 46, 4, 4); ctx.fill(); ell(ctx, w - 26, 46, 4, 4); ctx.fill();
  } else if (skin === 'balloon') {
    ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 0); ctx.lineTo(w / 2 - 34, -80); ctx.moveTo(w - 8, 0); ctx.lineTo(w / 2 + 34, -80);
    ctx.stroke();
    const cols = ['#ff5e5e', '#ffd23c', '#4fb8ff', '#7be07b', '#ff5e5e'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.ellipse(w / 2, -140, 62 - i * 13, 68, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#b98545';
    rr(ctx, 0, 0, w, 26, 6); ctx.fill();
    ctx.strokeStyle = '#8a5f2a'; ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * w / 6, 2); ctx.lineTo(i * w / 6, 24); ctx.stroke(); }
  } else {
    const cols = [['#e3342f', '#a81f1b'], ['#2f7fe3', '#1b56a8'], ['#ffcc1f', '#d99a00']];
    for (let i = 0; i < 3; i++) drawLegoBrick(ctx, i * w / 3, 0, w / 3, 22, cols[i][0], cols[i][1]);
  }
  ctx.restore();
}

export function drawTramp(ctx, x, y, squash) {
  const d = squash * 10;
  ctx.fillStyle = '#555c6e';
  ctx.fillRect(x + 4, y + 26, 5, 22); ctx.fillRect(x + 39, y + 26, 5, 22);
  ctx.fillStyle = '#ff4d8d';
  rr(ctx, x, y + 20 + d, 48, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  rr(ctx, x + 6, y + 21 + d, 36, 4, 2); ctx.fill();
}

export function drawCheckpoint(ctx, x, y, on, t) {
  // A lollipop crossing sign that turns green and sparkly once passed.
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(x - 3, y - 74, 6, 74);
  ctx.fillStyle = '#222';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 3, y - 70 + i * 18, 6, 8);
  ctx.fillStyle = on ? '#3fd16b' : '#ffd23c';
  ell(ctx, x, y - 90, 20, 20); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.stroke();
  if (on) drawStar(ctx, x, y - 90, 11, t);
  else { ctx.fillStyle = '#222'; ctx.fillRect(x - 12, y - 93, 24, 6); }
}

export function drawGoal(ctx, x, y, scored, t) {
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo(x - 20 + i * 8, y - 64); ctx.lineTo(x - 20 + i * 8, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 20, y - i * 10.6); ctx.lineTo(x + 28, y - i * 10.6); ctx.stroke();
  }
  ctx.strokeStyle = scored ? '#ffd23c' : '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x - 20, y - 64); ctx.lineTo(x + 28, y - 64); ctx.lineTo(x + 28, y); ctx.stroke();
  if (scored) drawStar(ctx, x + 4, y - 82 + Math.sin(t * 4) * 3, 12, t);
}

export function drawBall(ctx, x, y) {
  ctx.fillStyle = '#fff36b';
  ell(ctx, x, y, 7, 7); ctx.fill();
  ctx.strokeStyle = '#c9b400'; ctx.lineWidth = 1.5; ctx.stroke();
}

// Wordless hint signs so non-readers can follow them.
export function drawSign(ctx, x, y, icon, who) {
  ctx.fillStyle = '#8a5f2a';
  ctx.fillRect(x - 3, y - 40, 6, 40);
  ctx.fillStyle = '#fff7df';
  rr(ctx, x - 30, y - 92, 60, 54, 8); ctx.fill();
  ctx.strokeStyle = '#8a5f2a'; ctx.lineWidth = 3; ctx.stroke();
  const cy = y - 65;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (icon === 'jump') {
    ctx.strokeStyle = '#2f7fe3'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, cy + 15); ctx.lineTo(x, cy - 12); ctx.moveTo(x - 12, cy); ctx.lineTo(x, cy - 14); ctx.lineTo(x + 12, cy); ctx.stroke();
  } else if (icon === 'stomp') {
    ctx.strokeStyle = '#e3342f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, cy - 16); ctx.lineTo(x, cy + 2); ctx.moveTo(x - 10, cy - 8); ctx.lineTo(x, cy + 4); ctx.lineTo(x + 10, cy - 8); ctx.stroke();
    ctx.fillStyle = '#58c14a';
    ctx.fillRect(x - 10, cy + 8, 20, 10);
  } else if (icon === 'climb') {
    const cols = ['#e3342f', '#2f7fe3', '#ffcc1f', '#3fd16b', '#e94f9b'];
    [[-14, 10], [8, 12], [-4, -2], [14, -8], [-12, -14]].forEach(([dx, dy], i) => {
      ctx.fillStyle = cols[i];
      ell(ctx, x + dx, cy + dy, 6, 5); ctx.fill();
    });
  } else if (icon === 'action') {
    if (who === 'seb') drawLegoBrick(ctx, x - 16, cy - 6, 32, 20, '#e3342f', '#a81f1b');
    else {
      ctx.strokeStyle = '#e94f9b'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + 8, cy - 18); ctx.lineTo(x - 4, cy + 12); ctx.quadraticCurveTo(x - 6, cy + 18, x - 14, cy + 14); ctx.stroke();
      drawBall(ctx, x + 12, cy + 12);
    }
  }
}
