// Glow Sketch — brush rendering. Strokes are plain data so they can be
// replayed for undo and for the time-lapse; everything random is seeded.

import { STICKERS } from './shapes.js';

export const BRUSHES = [
  { id: 'neon', name: 'Neon', glow: true },
  { id: 'marker', name: 'Marker', glow: false },
  { id: 'pencil', name: 'Pencil', glow: false },
  { id: 'pastel', name: 'Pastel', glow: false },
  { id: 'paint', name: 'Brush', glow: false },
  { id: 'spray', name: 'Spray', glow: false },
  { id: 'sparkle', name: 'Sparkle', glow: true },
  { id: 'dashed', name: 'Dashes', glow: true },
];

export const SPARKLE_COLOURS = ['#ff4fd8', '#4fe3ff', '#ffe14f', '#7dff6b', '#b77bff', '#ff8a3d', '#ffffff'];

const stickerPaths = new Map();
export function stickerPath(id) {
  if (!stickerPaths.has(id)) {
    const s = STICKERS.find((x) => x.id === id) || STICKERS[0];
    stickerPaths.set(id, new Path2D(s.d));
  }
  return stickerPaths.get(id);
}

// ------------------------------------------------------------- utilities

export function rng(seed) {
  let s = seed >>> 0 || 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lighten(hex, t) {
  const [r, g, b] = hexToRgb(hex);
  const m = (c) => Math.round(c + (255 - c) * t);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

const hueCol = (h, l = 55) => `hsl(${((h % 360) + 360) % 360},100%,${l}%)`;

// Colour at a distance along a stroke: fixed colour, or a moving hue.
function colourAt(st, dist) {
  if (st.color !== 'rainbow') return { col: st.color, core: lighten(st.color, 0.65) };
  const h = st.hue0 + dist * st.hueRate;
  return { col: hueCol(h), core: hueCol(h, 86) };
}

// Symmetry: rotations about the centre, optionally with mirror images.
export function symTransforms(sym, cx, cy) {
  const n = (sym && sym.n) || 1;
  const out = [];
  const add = (a, b, c, d) => out.push([a, b, c, d, cx - a * cx - c * cy, cy - b * cx - d * cy]);
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    const co = Math.cos(t);
    const si = Math.sin(t);
    add(co, si, -si, co);
    if (sym && sym.mirror) add(-co, -si, -si, co);
  }
  return out;
}

function smoothPath(pts, from = 0, to = pts.length) {
  const p = new Path2D();
  const a = pts[from];
  p.moveTo(a[0], a[1]);
  if (to - from === 1) {
    p.lineTo(a[0] + 0.01, a[1]);
    return p;
  }
  for (let i = from + 1; i < to - 1; i++) {
    const b = pts[i];
    const c = pts[i + 1];
    p.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
  }
  const l = pts[to - 1];
  p.lineTo(l[0], l[1]);
  return p;
}

function cumulative(pts) {
  const d = new Float32Array(pts.length);
  for (let i = 1; i < pts.length; i++) {
    d[i] = d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return d;
}

// Grainy fill for pencil and pastel. Cached per colour and grain.
const patterns = new Map();
function grainPattern(ctx, col, coarse) {
  const key = `${col}|${coarse}`;
  let cv = patterns.get(key);
  if (!cv) {
    const size = 96;
    cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d');
    const img = g.createImageData(size, size);
    const [r, gg, b] = hexToRgb(col);
    const rand = rng(coarse ? 77 : 33);
    for (let i = 0; i < size * size; i++) {
      const x = rand();
      const a = coarse ? (x < 0.35 ? 0 : 140 + x * 115) : x < 0.2 ? 30 : 170 + x * 85;
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gg;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = a;
    }
    g.putImageData(img, 0, 0);
    if (coarse) {
      // Smear the grain a little so pastel looks chalky rather than noisy.
      g.globalAlpha = 0.5;
      g.drawImage(cv, 1, 0);
      g.drawImage(cv, 0, 1);
    }
    if (patterns.size > 80) patterns.clear();
    patterns.set(key, cv);
  }
  return ctx.createPattern(cv, 'repeat');
}

// ------------------------------------------------------------- brushes

function neonPath(ctx, path, col, core, w, glow) {
  if (glow > 0) {
    ctx.shadowColor = col;
    ctx.strokeStyle = col;
    ctx.shadowBlur = w * 2.4 * glow + 2;
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.shadowBlur = w * 0.9 * glow + 1;
    ctx.lineWidth = w * 0.8;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
  } else {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke(path);
  }
  ctx.strokeStyle = core;
  ctx.lineWidth = w * 0.42;
  ctx.stroke(path);
}

function chunks(pts, size) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += size) out.push([i, Math.min(pts.length, i + size + 1)]);
  if (!out.length) out.push([0, pts.length]);
  return out;
}

function drawNeon(ctx, st, pts, dash) {
  const w = st.size;
  if (dash) ctx.setLineDash([w * 1.4, w * 1.9]);
  if (st.color !== 'rainbow') {
    const { col, core } = colourAt(st, 0);
    neonPath(ctx, smoothPath(pts), col, core, w, st.glow);
  } else {
    // Rainbow: draw the glow for every chunk first, then the bright cores,
    // so a later chunk's halo never covers an earlier core.
    const dist = cumulative(pts);
    const parts = chunks(pts, 4).map(([a, b]) => ({ p: smoothPath(pts, a, b), c: colourAt(st, dist[a]) }));
    if (st.glow > 0) {
      for (const { p, c } of parts) {
        ctx.shadowColor = c.col;
        ctx.strokeStyle = c.col;
        ctx.shadowBlur = w * 1.8 * st.glow + 2;
        ctx.lineWidth = w;
        ctx.stroke(p);
      }
      ctx.shadowBlur = 0;
    } else {
      for (const { p, c } of parts) {
        ctx.strokeStyle = c.col;
        ctx.lineWidth = w;
        ctx.stroke(p);
      }
    }
    for (const { p, c } of parts) {
      ctx.strokeStyle = c.core;
      ctx.lineWidth = w * 0.42;
      ctx.stroke(p);
    }
  }
  if (dash) ctx.setLineDash([]);
}

function drawSolid(ctx, st, pts, width, styleFor) {
  if (st.color !== 'rainbow') {
    ctx.strokeStyle = styleFor(st.color);
    ctx.lineWidth = width;
    ctx.stroke(smoothPath(pts));
    return;
  }
  const dist = cumulative(pts);
  for (const [a, b] of chunks(pts, 4)) {
    // Round the hue so grain patterns stay a small, cacheable set.
    const h = Math.round((st.hue0 + dist[a] * st.hueRate) / 10) * 10;
    ctx.strokeStyle = styleFor(hslToHex(h));
    ctx.lineWidth = width;
    ctx.stroke(smoothPath(pts, a, b));
  }
}

function hslToHex(h) {
  h = ((h % 360) + 360) % 360;
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = 0.55 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function pressureScale(pts) {
  let s = 0;
  for (const p of pts) s += p[2];
  return 0.4 + (s / pts.length) * 1.2;
}

function drawPaint(ctx, st, pts) {
  const w = st.size * 1.3;
  const dist = cumulative(pts);
  const n = pts.length;
  if (n < 3) {
    ctx.fillStyle = st.color === 'rainbow' ? hslToHex(st.hue0) : st.color;
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1], w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  let f = 0.6;
  let prev = [pts[0][0], pts[0][1]];
  for (let i = 1; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const v = (dist[i + 1] - dist[i]) / Math.max(1, w * 0.25);
    const target = Math.max(0.35, Math.min(1.25, 1.3 - v * 0.18)) * (0.4 + a[2] * 1.2);
    f += (target - f) * 0.35;
    const taper = Math.min(1, st.noTaperStart ? 1 : (i + 1) / 5, st.noTaperEnd ? 1 : (n - i) / 5);
    ctx.strokeStyle = st.color === 'rainbow' ? hslToHex(st.hue0 + dist[i] * st.hueRate) : st.color;
    ctx.lineWidth = Math.max(1, w * f * (0.35 + 0.65 * taper));
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.quadraticCurveTo(a[0], a[1], mid[0], mid[1]);
    ctx.stroke();
    prev = mid;
  }
}

function drawSpray(ctx, st, pts) {
  const w = st.size;
  const r = w * 1.8;
  const dot = Math.max(1, w * 0.09);
  const dist = cumulative(pts);
  const step = Math.max(2, w * 0.35);
  const rand = rng(st.seed);
  let path = new Path2D();
  let col = null;
  const flush = () => {
    if (col) {
      ctx.fillStyle = col;
      ctx.fill(path);
    }
    path = new Path2D();
  };
  let j = 0;
  for (let d = 0; d <= dist[dist.length - 1]; d += step) {
    while (j < pts.length - 2 && dist[j + 1] < d) j++;
    const a = pts[j];
    const b = pts[Math.min(j + 1, pts.length - 1)];
    const seg = dist[Math.min(j + 1, pts.length - 1)] - dist[j] || 1;
    const t = Math.min(1, (d - dist[j]) / seg);
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const c = st.color === 'rainbow' ? hslToHex(st.hue0 + d * st.hueRate) : st.color;
    if (c !== col) {
      flush();
      col = c;
    }
    for (let k = 0; k < 9; k++) {
      const ang = rand() * Math.PI * 2;
      const rr = r * Math.sqrt(rand());
      const s = dot * (0.5 + rand());
      path.moveTo(x + Math.cos(ang) * rr + s, y + Math.sin(ang) * rr);
      path.arc(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr, s, 0, Math.PI * 2);
    }
    if (pts.length === 1) break;
  }
  flush();
}

const SPARK = new Path2D(
  'M0 -1 C 0.08 -0.24, 0.24 -0.08, 1 0 C 0.24 0.08, 0.08 0.24, 0 1 C -0.08 0.24, -0.24 0.08, -1 0 C -0.24 -0.08, -0.08 -0.24, 0 -1 Z',
);

function drawSparkle(ctx, st, pts) {
  const thin = { ...st, size: Math.max(1.5, st.size * 0.38) };
  drawNeon(ctx, thin, pts, false);
  const dist = cumulative(pts);
  const total = dist[dist.length - 1];
  const rand = rng(st.seed);
  const spacing = Math.max(10, st.size * 3.2);
  let j = 0;
  for (let d = 0; d <= total; d += spacing * (0.6 + rand() * 0.8)) {
    while (j < pts.length - 2 && dist[j + 1] < d) j++;
    const p = pts[j];
    const s = st.size * (0.8 + rand() * 1.1);
    const off = st.size * 1.6;
    const x = p[0] + (rand() - 0.5) * off * 2;
    const y = p[1] + (rand() - 0.5) * off * 2;
    const col = SPARKLE_COLOURS[Math.floor(rand() * SPARKLE_COLOURS.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * 0.6 - 0.3);
    ctx.scale(s, s);
    ctx.shadowColor = col;
    ctx.shadowBlur = st.size * 1.6 * st.glow + 2;
    ctx.fillStyle = col;
    ctx.fill(SPARK);
    ctx.shadowBlur = 0;
    ctx.scale(0.45, 0.45);
    ctx.fillStyle = '#ffffff';
    ctx.fill(SPARK);
    ctx.restore();
    if (pts.length === 1) break;
  }
}

function drawStamps(ctx, st) {
  const path = stickerPath(st.sticker);
  for (const [x, y, rot, scale, hue] of st.items) {
    const col = st.color === 'rainbow' ? hueCol(hue) : st.color;
    const core = st.color === 'rainbow' ? hueCol(hue, 86) : lighten(st.color, 0.65);
    const s = scale / 100;
    const lw = Math.max(1.5, st.size * 0.45) / s;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.translate(-50, -50);
    ctx.shadowColor = col;
    ctx.strokeStyle = col;
    ctx.shadowBlur = st.size * 2 * st.glow + 2;
    ctx.lineWidth = lw;
    ctx.stroke(path);
    ctx.shadowBlur = st.size * 0.8 * st.glow + 1;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = core;
    ctx.lineWidth = lw * 0.42;
    ctx.stroke(path);
    ctx.restore();
  }
}

function drawOnce(ctx, st, pts) {
  switch (st.brush) {
    case 'eraser':
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = st.size * 1.6;
      ctx.stroke(smoothPath(pts));
      break;
    case 'marker':
      drawSolid(ctx, st, pts, st.size, (c) => c);
      break;
    case 'pencil':
      ctx.globalAlpha = 0.95;
      drawSolid(ctx, st, pts, Math.max(1, st.size * 0.35 * pressureScale(pts)), (c) =>
        grainPattern(ctx, c, false),
      );
      break;
    case 'pastel':
      drawSolid(ctx, st, pts, st.size * 1.15 * pressureScale(pts), (c) => grainPattern(ctx, c, true));
      break;
    case 'paint':
      drawPaint(ctx, st, pts);
      break;
    case 'spray':
      drawSpray(ctx, st, pts);
      break;
    case 'sparkle':
      drawSparkle(ctx, st, pts);
      break;
    case 'dashed':
      drawNeon(ctx, st, pts, true);
      break;
    default:
      drawNeon(ctx, st, pts, false);
  }
}

// Draw one stroke (with all its symmetry copies). `limit` draws only the
// first N points / stamps, for the time-lapse.
export function renderStroke(ctx, st, cx, cy, limit) {
  const isStamp = st.kind === 'stamp';
  const list = isStamp ? st.items : st.pts;
  const n = limit == null ? list.length : Math.min(limit, list.length);
  if (!n) return;
  const view = isStamp ? { ...st, items: st.items.slice(0, n) } : null;
  const pts = isStamp ? null : n === list.length ? list : list.slice(0, n);
  for (const m of symTransforms(st.sym, cx, cy)) {
    ctx.save();
    ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isStamp) drawStamps(ctx, view);
    else drawOnce(ctx, st, pts);
    ctx.restore();
  }
}

// Erase incrementally while the finger moves (segments, no smoothing).
export function eraseSegment(ctx, st, a, b, cx, cy) {
  for (const m of symTransforms(st.sym, cx, cy)) {
    ctx.save();
    ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = st.size * 1.6;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0] + 0.01, b[1]);
    ctx.stroke();
    ctx.restore();
  }
}

export function strokeLength(st) {
  return st.kind === 'stamp' ? st.items.length : st.pts.length;
}
