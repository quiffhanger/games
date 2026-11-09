// Backdrops, tiles and scenery for School Run 2.
import { T, G, ROWS } from './levels.js';
import { drawLegoBrick, drawStar } from './art-things.js';

const TAU = Math.PI * 2;
const STRIP_W = 1440;
const STRIP_H = 320;

export const THEMES = {
  redland:     { sky: ['#69bdf2', '#d9f2ff'], hill: '#9fd69a', mid: 'houses', far: 'cabot',  ground: 'pave',  pit: '#3d4a63', mover: 'lego' },
  cotham:      { sky: ['#7fc4f0', '#ffe9c9'], hill: '#b3d99a', mid: 'houses', far: 'hills',  ground: 'pave',  pit: '#4a4458', mover: 'lego' },
  whiteladies: { sky: ['#5fb3ee', '#e3f4ff'], hill: '#a6d6b0', mid: 'shops',  far: 'cabot',  ground: 'pave',  pit: '#3d4a63', mover: 'bus' },
  downs:       { sky: ['#58b6f5', '#eaffd9'], hill: '#8fd47f', mid: 'trees',  far: 'bridge', ground: 'grass', pit: '#3f5a3a', mover: 'balloon' },
  bridge:      { sky: ['#6aa9e8', '#ffd9c2'], hill: '#7fb88a', mid: 'gorge',  far: 'bridge', ground: 'deck',  pit: '#2f7fb5', mover: 'balloon' },
  triangle:    { sky: ['#64b0ee', '#f0f4ff'], hill: '#a6c9b0', mid: 'grand',  far: 'cabot',  ground: 'pave',  pit: '#3d4a63', mover: 'bus' },
  clifton:     { sky: ['#62baf5', '#fff3d6'], hill: '#9fd69a', mid: 'houses', far: 'bridge', ground: 'pave',  pit: '#3d4a63', mover: 'lego' },
  bgs:         { sky: ['#62baf5', '#fff3d6'], hill: '#93d284', mid: 'trees',  far: 'cabot',  ground: 'grass', pit: '#3f5a3a', mover: 'lego' },
};

function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function ell(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

// ── Pre-rendered parallax strips ─────────────────────────────────────
function strip(scale, paint) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(STRIP_W * scale);
  c.height = Math.ceil(STRIP_H * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  paint(ctx);
  return c;
}

function tree(ctx, x, base, s, col) {
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(x - 4 * s, base - 40 * s, 8 * s, 40 * s);
  ctx.fillStyle = col;
  ell(ctx, x, base - 62 * s, 30 * s, 30 * s); ctx.fill();
  ell(ctx, x - 20 * s, base - 46 * s, 22 * s, 20 * s); ctx.fill();
  ell(ctx, x + 20 * s, base - 46 * s, 22 * s, 20 * s); ctx.fill();
}

function paintFar(ctx, th) {
  const r = rng(7);
  ctx.fillStyle = th.hill;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, STRIP_H);
  for (let x = 0; x <= STRIP_W; x += 40) {
    const y = STRIP_H - 110 - Math.sin((x / STRIP_W) * TAU * 2) * 30 - Math.sin((x / STRIP_W) * TAU * 5) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(STRIP_W, STRIP_H);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Distant rooftops
  ctx.fillStyle = 'rgba(120,140,175,.55)';
  for (let x = 0; x < STRIP_W; x += 46) {
    const h = 40 + r() * 50;
    ctx.fillRect(x, STRIP_H - 70 - h, 40, h + 70);
    ctx.beginPath();
    ctx.moveTo(x - 2, STRIP_H - 70 - h); ctx.lineTo(x + 20, STRIP_H - 88 - h); ctx.lineTo(x + 42, STRIP_H - 70 - h);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(95,115,155,.8)';
  if (th.far === 'cabot') {
    // Cabot Tower
    const x = 380;
    ctx.fillRect(x, 80, 26, 240);
    ctx.fillRect(x - 6, 96, 38, 12);
    ctx.beginPath(); ctx.moveTo(x - 2, 80); ctx.lineTo(x + 13, 36); ctx.lineTo(x + 28, 80); ctx.fill();
    // Wills Memorial tower
    const w = 1010;
    ctx.fillRect(w, 70, 54, 250);
    for (const dx of [0, 44]) { ctx.fillRect(w + dx, 46, 10, 30); }
    ctx.fillRect(w + 14, 54, 26, 20);
  } else if (th.far === 'bridge') {
    suspension(ctx, 240, 250, 900, 'rgba(95,115,155,.8)', 3);
  }
}

function suspension(ctx, x, deckY, span, col, lw) {
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  const tw = span * 0.045;
  const th = span * 0.19;
  for (const tx of [x, x + span - tw]) {
    ctx.fillRect(tx, deckY - th, tw, th + 200);
    ctx.fillRect(tx - tw * 0.15, deckY - th, tw * 1.3, th * 0.1);
  }
  ctx.fillRect(x - span * 0.2, deckY, span * 1.4, lw * 2);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x - span * 0.2, deckY);
  ctx.lineTo(x + tw / 2, deckY - th);
  ctx.quadraticCurveTo(x + span / 2, deckY + th * 0.25, x + span - tw / 2, deckY - th);
  ctx.lineTo(x + span * 1.2, deckY);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, lw / 3);
  for (let i = 1; i < 24; i++) {
    const k = i / 24;
    const cx = x + tw / 2 + (span - tw) * k;
    const cy = deckY - th + (th * 1.25) * 2 * k * (1 - k) * 1.6;
    ctx.beginPath(); ctx.moveTo(cx, Math.min(cy, deckY)); ctx.lineTo(cx, deckY); ctx.stroke();
  }
}

const HOUSE_COLS = ['#ff9aa2', '#ffd3a5', '#fff1a8', '#b5ead7', '#a7d8ff', '#d6b8ff', '#ffb7d5', '#c9f0a1'];

function paintMid(ctx, th) {
  const r = rng(th.mid.length * 13 + 5);
  const base = STRIP_H;
  if (th.mid === 'houses' || th.mid === 'shops' || th.mid === 'grand') {
    let x = 0;
    while (x < STRIP_W) {
      const w = th.mid === 'grand' ? 150 : 96;
      const h = th.mid === 'grand' ? 190 + r() * 40 : 130 + Math.floor(r() * 3) * 22;
      const col = th.mid === 'grand' ? ['#e8dcc4', '#d9c9a8', '#efe4cf'][Math.floor(r() * 3)] : HOUSE_COLS[Math.floor(r() * HOUSE_COLS.length)];
      ctx.fillStyle = col;
      ctx.fillRect(x, base - h, w - 3, h);
      // roof
      ctx.fillStyle = th.mid === 'grand' ? '#8f8a99' : '#7c6a78';
      if (th.mid === 'grand') ctx.fillRect(x - 3, base - h - 10, w + 3, 12);
      else { ctx.beginPath(); ctx.moveTo(x - 4, base - h); ctx.lineTo(x + w / 2, base - h - 30); ctx.lineTo(x + w + 1, base - h); ctx.fill(); }
      // windows
      const rows = Math.floor((h - 60) / 44);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < (th.mid === 'grand' ? 3 : 2); i++) {
          const wx = x + 14 + i * 42;
          const wy = base - h + 16 + j * 44;
          ctx.fillStyle = '#fff';
          ctx.fillRect(wx - 2, wy - 2, 26, 32);
          ctx.fillStyle = r() < 0.2 ? '#ffe9a0' : '#8fc7ea';
          ctx.fillRect(wx, wy, 22, 28);
          ctx.fillStyle = '#fff';
          ctx.fillRect(wx + 10, wy, 2, 28);
        }
      }
      if (th.mid === 'shops') {
        const aw = ['#ff6b6b', '#3fb8af', '#ffb347', '#7b8cff'][Math.floor(r() * 4)];
        ctx.fillStyle = '#f7f1e3';
        ctx.fillRect(x + 6, base - 58, w - 15, 58);
        ctx.fillStyle = '#9fd3f0';
        ctx.fillRect(x + 12, base - 46, w - 27, 34);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#fff' : aw;
          ctx.beginPath();
          ctx.moveTo(x + 2 + i * (w - 7) / 6, base - 62);
          ctx.lineTo(x + 2 + (i + 1) * (w - 7) / 6, base - 62);
          ctx.lineTo(x + 2 + (i + 1) * (w - 7) / 6 + 3, base - 46);
          ctx.lineTo(x + 2 + i * (w - 7) / 6 - 3, base - 46);
          ctx.fill();
        }
      } else if (th.mid === 'houses') {
        ctx.fillStyle = ['#e3342f', '#2f7fe3', '#2f9e5a', '#333'][Math.floor(r() * 4)];
        ctx.fillRect(x + w / 2 - 12, base - 46, 22, 46);
        ctx.fillStyle = '#ffd23c';
        ell(ctx, x + w / 2 + 5, base - 22, 2, 2); ctx.fill();
      } else {
        ctx.fillStyle = '#7a6a55';
        ctx.beginPath(); ctx.arc(x + w / 2, base - 40, 20, Math.PI, 0); ctx.lineTo(x + w / 2 + 20, base); ctx.lineTo(x + w / 2 - 20, base); ctx.fill();
      }
      x += w;
      if (r() < 0.25 && x < STRIP_W - 120) { tree(ctx, x + 30, base, 1.2, '#5fb85a'); x += 60; }
    }
    if (th.mid === 'grand') {
      // Wills Memorial tower, close up
      const x = 640;
      ctx.fillStyle = '#d9c9a8';
      ctx.fillRect(x, 20, 110, 300);
      ctx.fillStyle = '#c4b28e';
      for (const dx of [0, 88]) ctx.fillRect(x + dx, 0, 22, 40);
      ctx.fillStyle = '#6b5a49';
      ctx.beginPath(); ctx.arc(x + 55, 110, 22, Math.PI, 0); ctx.lineTo(x + 77, 190); ctx.lineTo(x + 33, 190); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 55, 280, 26, Math.PI, 0); ctx.lineTo(x + 81, 320); ctx.lineTo(x + 29, 320); ctx.fill();
    }
  } else if (th.mid === 'trees') {
    ctx.fillStyle = '#7fcf6e';
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= STRIP_W; x += 30) ctx.lineTo(x, base - 34 - Math.sin((x / STRIP_W) * TAU * 3) * 14);
    ctx.lineTo(STRIP_W, base); ctx.fill();
    for (let x = 40; x < STRIP_W; x += 110 + r() * 90) {
      tree(ctx, x, base - 20, 1.3 + r() * 0.9, ['#4fae4a', '#5fc25a', '#3f9e52'][Math.floor(r() * 3)]);
    }
  } else if (th.mid === 'gorge') {
    // Avon Gorge cliffs with the bridge striding across
    ctx.fillStyle = '#9c8f7c';
    ctx.beginPath();
    ctx.moveTo(0, base); ctx.lineTo(0, 150);
    for (let x = 0; x <= 360; x += 40) ctx.lineTo(x, 150 + r() * 20 + x * 0.25);
    ctx.lineTo(420, base); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(STRIP_W, base); ctx.lineTo(STRIP_W, 150);
    for (let x = 0; x <= 360; x += 40) ctx.lineTo(STRIP_W - x, 150 + r() * 20 + x * 0.25);
    ctx.lineTo(STRIP_W - 420, base); ctx.fill();
    ctx.fillStyle = '#5fae5a';
    for (let x = 0; x < 330; x += 34) {
      ell(ctx, x, 150 + x * 0.25, 30, 16); ctx.fill();
      ell(ctx, STRIP_W - x, 150 + x * 0.25, 30, 16); ctx.fill();
    }
    suspension(ctx, 250, 190, 940, '#c7b299', 6);
  }
}

export function makeBackdrop(themeName, scale) {
  const th = THEMES[themeName];
  return {
    far: strip(scale, (c) => paintFar(c, th)),
    mid: strip(scale, (c) => paintMid(c, th)),
  };
}

function tileStrip(ctx, img, offset, y, VW) {
  let x = -(((offset % STRIP_W) + STRIP_W) % STRIP_W);
  for (; x < VW; x += STRIP_W) ctx.drawImage(img, x, y, STRIP_W, STRIP_H);
}

function hotAirBalloon(ctx, x, y, s, c1, c2) {
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? c2 : c1;
    ctx.beginPath();
    ctx.ellipse(x, y, (26 - i * 7) * s, 30 * s, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,70,50,.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 12 * s, y + 26 * s); ctx.lineTo(x - 5 * s, y + 42 * s); ctx.moveTo(x + 12 * s, y + 26 * s); ctx.lineTo(x + 5 * s, y + 42 * s); ctx.stroke();
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(x - 6 * s, y + 42 * s, 12 * s, 9 * s);
}

const BALLOONS = [
  [120, 70, 1.0, '#ff5e5e', '#ffd23c'], [520, 40, 0.7, '#4fb8ff', '#fff'],
  [860, 95, 0.85, '#7be07b', '#ffd23c'], [1250, 55, 0.6, '#c58bff', '#ff9ad5'],
];

export function drawBackdrop(ctx, bd, themeName, camX, camY, VW, VH, t) {
  const th = THEMES[themeName];
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);

  // Sun
  ctx.fillStyle = 'rgba(255,244,190,.5)';
  ell(ctx, VW * 0.82, 70, 54, 54); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ell(ctx, VW * 0.82, 70, 36, 36); ctx.fill();

  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 5; i++) {
    const span = VW + 300;
    const cx = ((i * 331 - camX * 0.06 - t * (6 + i)) % span + span) % span - 150;
    const cy = 50 + (i * 53) % 130 - camY * 0.05;
    ell(ctx, cx, cy, 44, 16); ctx.fill();
    ell(ctx, cx - 22, cy + 6, 28, 13); ctx.fill();
    ell(ctx, cx + 26, cy + 5, 30, 12); ctx.fill();
  }

  // Bristol balloons drifting by
  for (const [bx, by, s, c1, c2] of BALLOONS) {
    const span = 1500;
    const x = ((bx - camX * 0.1 + t * 4) % span + span) % span - 100;
    hotAirBalloon(ctx, x, by + Math.sin(t * 0.7 + bx) * 8 - camY * 0.08, s, c1, c2);
  }

  const horizon = G * T - camY;
  tileStrip(ctx, bd.far, camX * 0.15, horizon - STRIP_H - 10 + camY * 0.2, VW);
  tileStrip(ctx, bd.mid, camX * 0.45, horizon - STRIP_H + 4, VW);

  // What you see down the holes: road shadow, or the river from the bridge.
  const pg = ctx.createLinearGradient(0, horizon, 0, horizon + 200);
  pg.addColorStop(0, th.pit);
  pg.addColorStop(1, '#1d2233');
  ctx.fillStyle = pg;
  ctx.fillRect(0, horizon + 4, VW, VH - horizon);
  if (th.ground === 'deck') {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const wx = ((i * 137 - camX * 0.6 + t * 20) % (VW + 100) + VW + 100) % (VW + 100) - 50;
      const wy = horizon + 60 + (i * 29) % 110;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 10, wy - 5, wx + 20, wy); ctx.stroke();
    }
  }
}

// ── Tiles ────────────────────────────────────────────────────────────
const LEGO = [
  ['#e3342f', '#a81f1b'], ['#2f7fe3', '#1b56a8'], ['#ffcc1f', '#d99a00'],
  ['#3fb950', '#27803a'], ['#ff8a2a', '#c96412'], ['#b05bd6', '#7e3aa3'],
];
const HOLDS = ['#e3342f', '#2f7fe3', '#ffcc1f', '#3fd16b', '#e94f9b', '#ff8a2a'];
const RAINBOW = ['#ff5e5e', '#ffb347', '#ffe95e', '#6fdc6f', '#5eb8ff', '#b78bff'];

function groundTile(ctx, kind, x, y, top, c, r) {
  if (kind === 'grass') {
    ctx.fillStyle = (c + r) % 2 ? '#8a5f3a' : '#916542';
    ctx.fillRect(x, y, T, T);
    if (top) {
      ctx.fillStyle = '#5fc24a';
      ctx.fillRect(x, y, T, 14);
      ctx.fillStyle = '#7fdc63';
      ctx.fillRect(x, y, T, 5);
      ctx.fillStyle = '#5fc24a';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 12, y + 14); ctx.lineTo(x + i * 12 + 6, y + 21); ctx.lineTo(x + i * 12 + 12, y + 14); ctx.fill(); }
    }
  } else if (kind === 'deck') {
    ctx.fillStyle = (c % 2) ? '#b5a48c' : '#ab9a82';
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(x, y + T - 4, T, 4);
    if (top) {
      ctx.fillStyle = '#d9cbb3';
      ctx.fillRect(x, y, T, 9);
      ctx.fillStyle = '#8f8068';
      ctx.fillRect(x + 22, y + 9, 4, 6);
    }
  } else {
    ctx.fillStyle = (c + r) % 2 ? '#8f6f5c' : '#977763';
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = 'rgba(0,0,0,.1)';
    ctx.fillRect(x, y + 22, T, 3); ctx.fillRect(x + (r % 2 ? 12 : 30), y, 3, 22); ctx.fillRect(x + (r % 2 ? 30 : 12), y + 25, 3, 23);
    if (top) {
      ctx.fillStyle = '#c9ccd6';
      ctx.fillRect(x, y, T, 13);
      ctx.fillStyle = '#e6e8ef';
      ctx.fillRect(x, y, T, 4);
      ctx.fillStyle = '#a9adb9';
      ctx.fillRect(x + (c % 2 ? 0 : 24), y + 4, 2, 9);
    }
  }
}

export function drawTiles(ctx, level, themeName, camX, camY, VW, VH, t, temps) {
  const th = THEMES[themeName];
  const c0 = Math.max(0, Math.floor(camX / T));
  const c1 = Math.min(level.w - 1, Math.floor((camX + VW) / T));
  const r0 = Math.max(0, Math.floor(camY / T));
  const r1 = Math.min(ROWS - 1, Math.floor((camY + VH) / T));
  for (let c = c0; c <= c1; c++) {
    const col = level.grid[c];
    for (let r = r0; r <= r1; r++) {
      const ch = col[r];
      if (ch === ' ') continue;
      const x = c * T, y = r * T;
      if (ch === '#') {
        groundTile(ctx, th.ground, x, y, r === 0 || col[r - 1] !== '#', c, r);
      } else if (ch === 'L' || ch === 'l') {
        const [a, b] = LEGO[(c * 7 + r * 3) % LEGO.length];
        if (ch === 'L') drawLegoBrick(ctx, x, y, T, T, a, b);
        else drawLegoBrick(ctx, x, y, T, 20, a, b);
      } else if (ch === 'T') {
        const left = temps ? temps(c, r) : 9;
        if (left < 1.5 && Math.floor(t * 10) % 2) ctx.globalAlpha = 0.45;
        const [a, b] = LEGO[(c + r) % LEGO.length];
        drawLegoBrick(ctx, x, y, T, T, a, b);
        ctx.globalAlpha = 1;
      } else if (ch === 'R') {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = RAINBOW[i];
          ctx.fillRect(x, y + i * 3 + Math.sin(t * 4 + c) * 1.5, T, 3);
        }
        ctx.fillStyle = 'rgba(255,255,255,.6)';
        ell(ctx, x + ((t * 40 + c * 17) % T), y + 2, 2, 2); ctx.fill();
      } else if (ch === 'H') {
        ctx.fillStyle = (c + r) % 2 ? '#d8c7a6' : '#cfbd9a';
        ctx.fillRect(x, y, T, T);
        ctx.strokeStyle = 'rgba(120,95,60,.35)'; ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
        const k = (c * 5 + r * 11);
        ctx.fillStyle = HOLDS[k % HOLDS.length];
        ell(ctx, x + 10 + (k * 7) % 14, y + 12 + (k * 3) % 8, 7, 5); ctx.fill();
        ctx.fillStyle = HOLDS[(k + 3) % HOLDS.length];
        ell(ctx, x + 26 + (k * 5) % 12, y + 32 + (k * 9) % 8, 6, 6); ctx.fill();
      }
    }
  }
}

// ── Scenery ──────────────────────────────────────────────────────────
function lamp(ctx, x, y) {
  ctx.fillStyle = '#3d4250';
  ctx.fillRect(x - 2, y - 110, 4, 110);
  ctx.fillRect(x - 2, y - 112, 22, 4);
  ctx.fillStyle = '#fff3b0';
  ell(ctx, x + 20, y - 106, 7, 5); ctx.fill();
}
function postbox(ctx, x, y) {
  ctx.fillStyle = '#d6282b';
  ctx.fillRect(x - 10, y - 44, 20, 44);
  ell(ctx, x, y - 44, 11, 6); ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x - 7, y - 34, 14, 3);
  ctx.fillRect(x - 11, y - 4, 22, 4);
}
function bush(ctx, x, y) {
  ctx.fillStyle = '#4fae4a';
  ell(ctx, x - 12, y - 10, 16, 13); ctx.fill();
  ell(ctx, x + 10, y - 12, 18, 15); ctx.fill();
  ctx.fillStyle = '#ff7eb6';
  for (const [dx, dy] of [[-14, -14], [4, -18], [16, -8]]) { ell(ctx, x + dx, y + dy, 3, 3); ctx.fill(); }
}
function bench(ctx, x, y) {
  ctx.fillStyle = '#8a5f3a';
  ctx.fillRect(x - 22, y - 20, 44, 5); ctx.fillRect(x - 22, y - 34, 44, 5);
  ctx.fillStyle = '#3d4250';
  ctx.fillRect(x - 18, y - 34, 4, 34); ctx.fillRect(x + 14, y - 34, 4, 34);
}
function busStop(ctx, x, y) {
  ctx.fillStyle = '#3d4250';
  ctx.fillRect(x - 2, y - 96, 4, 96);
  ctx.fillStyle = '#e23b3b';
  ell(ctx, x, y - 104, 14, 14); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 9, y - 107, 18, 6);
}
function flowers(ctx, x, y, t) {
  const cols = ['#ff5e7e', '#ffd23c', '#b78bff'];
  for (let i = 0; i < 3; i++) {
    const fx = x - 14 + i * 14;
    const sway = Math.sin(t * 2 + i + x) * 2;
    ctx.strokeStyle = '#3f9e3a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + sway, y - 18 - i * 3); ctx.stroke();
    ctx.fillStyle = cols[i];
    ell(ctx, fx + sway, y - 20 - i * 3, 5, 5); ctx.fill();
  }
}

const STREET = {
  pave: [lamp, postbox, bush, bench, busStop, lamp],
  grass: [bush, flowers, bench, flowers, (c, x, y) => tree(c, x, y, 1.1, '#4fae4a')],
  deck: [lamp, lamp, bench],
};

function home(ctx, x, y) {
  ctx.fillStyle = '#ffd3a5';
  ctx.fillRect(x - 80, y - 170, 170, 170);
  ctx.fillStyle = '#7c6a78';
  ctx.beginPath(); ctx.moveTo(x - 92, y - 170); ctx.lineTo(x + 5, y - 232); ctx.lineTo(x + 102, y - 170); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 62, y - 148, 44, 50); ctx.fillRect(x + 28, y - 148, 44, 50); ctx.fillRect(x + 28, y - 76, 44, 46);
  ctx.fillStyle = '#8fc7ea';
  ctx.fillRect(x - 58, y - 144, 36, 42); ctx.fillRect(x + 32, y - 144, 36, 42); ctx.fillRect(x + 32, y - 72, 36, 38);
  ctx.fillStyle = '#2f9e5a';
  ctx.fillRect(x - 58, y - 78, 38, 78);
  ctx.fillStyle = '#ffd23c';
  ell(ctx, x - 27, y - 40, 3, 3); ctx.fill();
}

export function drawDeco(ctx, d, themeName, t) {
  const y = G * T;
  if (d.kind === 'home') return home(ctx, d.x, y);
  const list = STREET[THEMES[themeName].ground];
  list[d.seed % list.length](ctx, d.x, y, t);
}

// ── Schools ──────────────────────────────────────────────────────────
function schoolSign(ctx, x, y, text, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x - 96, y, 192, 34);
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 96, y, 192, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 18);
}

function cliftonHigh(ctx, x, y) {
  // Pale Bath-stone Victorian villa
  ctx.fillStyle = '#efe2c6';
  ctx.fillRect(x - 210, y - 230, 420, 230);
  ctx.fillStyle = '#e3d3b0';
  ctx.fillRect(x - 70, y - 280, 140, 280);
  ctx.fillStyle = '#8f8a99';
  ctx.beginPath(); ctx.moveTo(x - 224, y - 230); ctx.lineTo(x - 190, y - 262); ctx.lineTo(x + 190, y - 262); ctx.lineTo(x + 224, y - 230); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 82, y - 280); ctx.lineTo(x, y - 336); ctx.lineTo(x + 82, y - 280); ctx.fill();
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 6; i++) {
      if (i === 2 || i === 3) continue;
      const wx = x - 190 + i * 66, wy = y - 204 + j * 98;
      ctx.fillStyle = '#fff'; ctx.fillRect(wx - 3, wy - 3, 46, 66);
      ctx.fillStyle = '#8fc7ea'; ctx.fillRect(wx, wy, 40, 60);
      ctx.fillStyle = '#fff'; ctx.fillRect(wx + 18, wy, 3, 60); ctx.fillRect(wx, wy + 28, 40, 3);
    }
  }
  ctx.fillStyle = '#8fc7ea';
  ctx.beginPath(); ctx.arc(x, y - 216, 26, Math.PI, 0); ctx.lineTo(x + 26, y - 170); ctx.lineTo(x - 26, y - 170); ctx.fill();
  ctx.fillStyle = '#2f5d3a';
  ctx.beginPath(); ctx.arc(x, y - 78, 34, Math.PI, 0); ctx.lineTo(x + 34, y); ctx.lineTo(x - 34, y); ctx.fill();
  ctx.fillStyle = '#ffd23c';
  ell(ctx, x + 22, y - 40, 3, 3); ctx.fill();
  schoolSign(ctx, x, y - 150, 'CLIFTON HIGH', '#2f5d3a');
}

function bgsSchool(ctx, x, y) {
  // Red sandstone Great Hall with tall gothic windows and turrets
  ctx.fillStyle = '#c98b6b';
  ctx.fillRect(x - 210, y - 240, 420, 240);
  ctx.fillStyle = '#b87a5c';
  for (const dx of [-226, 190]) {
    ctx.fillRect(x + dx, y - 300, 36, 300);
    ctx.beginPath(); ctx.moveTo(x + dx - 4, y - 300); ctx.lineTo(x + dx + 18, y - 350); ctx.lineTo(x + dx + 40, y - 300); ctx.fill();
  }
  ctx.fillStyle = '#6f6a7c';
  ctx.beginPath(); ctx.moveTo(x - 214, y - 240); ctx.lineTo(x, y - 318); ctx.lineTo(x + 214, y - 240); ctx.fill();
  for (let i = 0; i < 5; i++) {
    if (i === 2) continue;
    const wx = x - 172 + i * 78;
    ctx.fillStyle = '#f3e3cf';
    ctx.beginPath(); ctx.arc(wx + 16, y - 180, 21, Math.PI, 0); ctx.lineTo(wx + 37, y - 60); ctx.lineTo(wx - 5, y - 60); ctx.fill();
    ctx.fillStyle = '#8fc7ea';
    ctx.beginPath(); ctx.arc(wx + 16, y - 180, 16, Math.PI, 0); ctx.lineTo(wx + 32, y - 64); ctx.lineTo(wx, y - 64); ctx.fill();
    ctx.fillStyle = '#f3e3cf';
    ctx.fillRect(wx + 14, y - 196, 4, 132);
  }
  ctx.fillStyle = '#1f2f5c';
  ctx.beginPath(); ctx.arc(x, y - 80, 36, Math.PI, 0); ctx.lineTo(x + 36, y); ctx.lineTo(x - 36, y); ctx.fill();
  ctx.fillStyle = '#ffd23c';
  ell(ctx, x + 24, y - 40, 3, 3); ctx.fill();
  schoolSign(ctx, x, y - 168, 'BGS', '#1f2f5c');
}

// Finish line: a stage-end arch, or the school itself on the last stage.
export function drawFinish(ctx, x, school, t, reached) {
  const y = G * T;
  if (school === 'clifton') cliftonHigh(ctx, x + 250, y);
  if (school === 'bgs') bgsSchool(ctx, x + 250, y);
  // Gate posts with bunting
  ctx.fillStyle = school ? '#3d4250' : '#8a5f3a';
  ctx.fillRect(x - 60, y - 150, 10, 150);
  ctx.fillRect(x + 50, y - 150, 10, 150);
  const cols = ['#ff5e5e', '#ffd23c', '#4fb8ff', '#7be07b', '#ff9ad5', '#b78bff'];
  for (let i = 0; i < 6; i++) {
    const bx = x - 46 + i * 17;
    const by = y - 146 + Math.sin((i / 5) * Math.PI) * 14 + Math.sin(t * 5 + i) * 1.5;
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.moveTo(bx - 7, by); ctx.lineTo(bx + 7, by); ctx.lineTo(bx, by + 16); ctx.fill();
  }
  if (school) {
    // School bell
    ctx.save();
    ctx.translate(x, y - 176);
    ctx.rotate(Math.sin(t * (reached ? 22 : 3)) * (reached ? 0.5 : 0.08));
    ctx.fillStyle = '#ffcc1f';
    ctx.beginPath(); ctx.arc(0, 10, 16, Math.PI, 0); ctx.lineTo(20, 26); ctx.lineTo(-20, 26); ctx.fill();
    ctx.fillStyle = '#d99a00';
    ell(ctx, 0, 30, 5, 5); ctx.fill();
    ctx.restore();
  } else {
    drawStar(ctx, x, y - 172, 16, t);
  }
}
