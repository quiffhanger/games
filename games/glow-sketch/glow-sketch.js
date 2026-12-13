// Glow Sketch — neon drawing for kids. A web take on the "Sketchbook -
// Drawing & Painting" glow-draw iPhone app: black page, glowing pens,
// a big colour grid, trace-me pictures, stickers, mirror magic, a gallery
// and a time-lapse replay.

import { BRUSHES, renderStroke, eraseSegment, symTransforms, strokeLength, lighten } from './render.js';
import { PICTURES, STICKERS } from './shapes.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const MAX_UNDO = 30;
const SETTINGS_KEY = 'glow-sketch.settings';

const COLOURS = [
  'rainbow', '#33cc33', '#66a3ff', '#6a00d4',
  '#ff00ff', '#ffff00', '#cc66ff', '#ff1a1a',
  '#ff6600', '#aaffcc', '#1f2fa8', '#000000',
  '#ffffff', '#44d4f4', '#4466dd', '#9a6440',
];

const BACKGROUNDS = [
  ['#000000', 'Black'],
  ['#0b0b2a', 'Midnight'],
  ['#1d0630', 'Purple'],
  ['#03170d', 'Forest'],
  ['#26262b', 'Slate'],
  ['#ffffff', 'White'],
];

const MIRRORS = [
  { id: 'off', name: 'Off', n: 1, mirror: false },
  { id: '2', name: 'Mirror', n: 1, mirror: true },
  { id: '4', name: 'Four', n: 2, mirror: true },
  { id: '6', name: 'Six', n: 3, mirror: true },
  { id: '8', name: 'Eight', n: 4, mirror: true },
  { id: '12', name: 'Snowflake', n: 6, mirror: true },
];

const GLOWING = new Set(BRUSHES.filter((b) => b.glow).map((b) => b.id));

// ------------------------------------------------------------- settings

const settings = {
  color: 'rainbow',
  brush: 'neon',
  size: 10,
  glow: 100,
  sym: 'off',
  sticker: 'star',
  stickerSize: 90,
  bg: '#000000',
  custom: '#ff4fd8',
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
} catch (_) {}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (_) {}
}

let tool = 'draw'; // 'draw' | 'eraser' | 'stamp'
let rainbowHue = Math.random() * 360;

// ------------------------------------------------------------- document

const stage = $('stage');
const paper = $('paper');
const inkC = $('ink');
const liveC = $('live');
const guideC = $('guide');
const photoC = $('photo');
const replayC = $('replay');
const ink = inkC.getContext('2d');
const live = liveC.getContext('2d');
const guideCtx = guideC.getContext('2d');
const photoCtx = photoC.getContext('2d');
const baseC = document.createElement('canvas');
const base = baseC.getContext('2d');
const sessionC = document.createElement('canvas');

let W = 0;
let H = 0;
let strokes = []; // undoable strokes on top of base
let redoStack = [];
let flattened = []; // older strokes already baked into base (kept for replay)
let pictureId = null; // gallery id of the open picture, if any
let dirty = false; // changed since last gallery save
let loadedImage = false; // doc began from a saved picture

function newDoc(w, h, img) {
  W = Math.round(w);
  H = Math.round(h);
  for (const c of [inkC, liveC, guideC, photoC, replayC, baseC, sessionC]) {
    c.width = W;
    c.height = H;
  }
  if (img) base.drawImage(img, 0, 0, W, H);
  sessionC.getContext('2d').drawImage(baseC, 0, 0);
  strokes = [];
  redoStack = [];
  flattened = [];
  loadedImage = !!img;
  rebuildInk();
  layout();
  drawGuide(performance.now());
  updateButtons();
}

function stageDocSize() {
  const r = stage.getBoundingClientRect();
  return [Math.max(100, r.width) * DPR, Math.max(100, r.height) * DPR];
}

function layout() {
  const r = stage.getBoundingClientRect();
  const s = Math.min(r.width / W, r.height / H);
  const w = W * s;
  const h = H * s;
  paper.style.width = `${w}px`;
  paper.style.height = `${h}px`;
  paper.style.left = `${(r.width - w) / 2}px`;
  paper.style.top = `${(r.height - h) / 2}px`;
}

function rebuildInk() {
  ink.clearRect(0, 0, W, H);
  ink.drawImage(baseC, 0, 0);
  for (const st of strokes) renderStroke(ink, st, W / 2, H / 2);
}

const hasContent = () => loadedImage || strokes.length > 0 || flattened.length > 0;

function changed() {
  dirty = true;
  updateButtons();
  scheduleAutosave();
}

function commit(st) {
  if (st.brush !== 'eraser') renderStroke(ink, st, W / 2, H / 2);
  strokes.push(st);
  redoStack = [];
  while (strokes.length > MAX_UNDO) {
    const old = strokes.shift();
    renderStroke(base, old, W / 2, H / 2);
    flattened.push(old);
  }
  changed();
}

// Undo/redo work on groups: a long stroke that was committed in pieces
// (see splitLongStroke) comes off and goes back on as one.
function undo() {
  if (!strokes.length || active) return;
  const group = [strokes.pop()];
  const g = group[0].group;
  while (g && strokes.length && strokes[strokes.length - 1].group === g) group.unshift(strokes.pop());
  redoStack.push(group);
  rebuildInk();
  changed();
}

function redo() {
  if (!redoStack.length || active) return;
  for (const st of redoStack.pop()) {
    strokes.push(st);
    renderStroke(ink, st, W / 2, H / 2);
  }
  changed();
}

function updateButtons() {
  $('btn-undo').disabled = !strokes.length;
  $('btn-redo').disabled = !redoStack.length;
}

// ------------------------------------------------------------- drawing input

let active = null;
let activeId = null;
let activeStart = 0;
let livePending = false;
let lastStampHue = 0;

function toDoc(e) {
  const r = paper.getBoundingClientRect();
  const p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
  return [
    Math.round(((e.clientX - r.left) * W * 10) / r.width) / 10,
    Math.round(((e.clientY - r.top) * H * 10) / r.height) / 10,
    Math.round(p * 100) / 100,
  ];
}

function currentSym() {
  const m = MIRRORS.find((x) => x.id === settings.sym) || MIRRORS[0];
  return m.n === 1 && !m.mirror ? null : { n: m.n, mirror: m.mirror };
}

function startStroke(p) {
  const common = {
    sym: currentSym(),
    color: settings.color,
    glow: settings.glow / 100,
    seed: (Math.random() * 2 ** 31) | 0,
    hue0: rainbowHue,
    hueRate: 360 / (520 * DPR),
  };
  if (tool === 'stamp') {
    const scale = settings.stickerSize * DPR;
    lastStampHue = rainbowHue;
    return {
      ...common,
      kind: 'stamp',
      sticker: settings.sticker,
      size: scale * 0.11,
      items: [[p[0], p[1], Math.round((Math.random() - 0.5) * 60) / 100, scale, Math.round(rainbowHue)]],
    };
  }
  return {
    ...common,
    kind: 'stroke',
    brush: tool === 'eraser' ? 'eraser' : settings.brush,
    size: settings.size * DPR * (tool === 'eraser' ? 1.6 : 1),
    pts: [p],
  };
}

function addPoint(p) {
  const st = active;
  if (st.kind === 'stamp') {
    const [lx, ly, , scale] = st.items[st.items.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < scale * 0.75) return;
    lastStampHue += 40;
    st.items.push([p[0], p[1], Math.round((Math.random() - 0.5) * 60) / 100, scale, Math.round(lastStampHue)]);
    return;
  }
  const last = st.pts[st.pts.length - 1];
  if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.2 * DPR) return;
  st.pts.push(p);
  if (st.brush === 'eraser') eraseSegment(ink, st, last, p, W / 2, H / 2);
}

// The live layer redraws the whole stroke every frame so its glow stays
// seamless. If frames start arriving late (slow device, long mirrored
// stroke), switch to committing long strokes in pieces so each frame only
// redraws a short tail. The joins can glow slightly brighter, so fast
// devices never use this.
const SPLIT_AT = 40;
let liveRequestedAt = 0;
let lateFrames = 0;
let slowMode = false;

function requestLive() {
  if (livePending) return;
  livePending = true;
  liveRequestedAt = performance.now();
  requestAnimationFrame(() => {
    livePending = false;
    const late = performance.now() - liveRequestedAt > 34;
    lateFrames = late ? lateFrames + 1 : Math.max(0, lateFrames - 1);
    if (lateFrames >= 4) slowMode = true;
    if (slowMode) splitLongStroke();
    live.clearRect(0, 0, W, H);
    if (active && active.brush !== 'eraser') renderStroke(live, active, W / 2, H / 2);
  });
}

function splitLongStroke() {
  const st = active;
  if (!st || st.kind !== 'stroke' || st.brush === 'eraser' || st.pts.length < SPLIT_AT) return;
  st.group = st.group || `g${Date.now()}-${st.seed}`;
  const head = { ...st, pts: st.pts.slice(), noTaperEnd: true };
  st.hue0 += strokeDistance(head) * st.hueRate;
  st.pts = [st.pts[st.pts.length - 1]];
  st.noTaperStart = true;
  st.seed = (Math.imul(st.seed, 1103515245) + 12345) & 0x7fffffff;
  commit(head);
}

function strokeDistance(st) {
  let d = 0;
  for (let i = 1; i < st.pts.length; i++) {
    d += Math.hypot(st.pts[i][0] - st.pts[i - 1][0], st.pts[i][1] - st.pts[i - 1][1]);
  }
  return d;
}

function endStroke() {
  if (!active) return;
  const st = active;
  active = null;
  activeId = null;
  live.clearRect(0, 0, W, H);
  if (st.kind === 'stamp') rainbowHue = lastStampHue + 40;
  else if (st.color === 'rainbow') rainbowHue = st.hue0 + strokeDistance(st) * st.hueRate;
  commit(st);
  hidePen();
}

function cancelStroke() {
  if (!active) return;
  const wasEraser = active.brush === 'eraser';
  active = null;
  activeId = null;
  live.clearRect(0, 0, W, H);
  if (wasEraser) rebuildInk();
  hidePen();
}

paper.addEventListener('pointerdown', (e) => {
  if (replaying) {
    stopReplay();
    return;
  }
  if (e.button > 0) return;
  if (active) {
    // A second finger straight after the first: treat as a gesture, not ink.
    if (e.pointerId !== activeId && performance.now() - activeStart < 300) cancelStroke();
    return;
  }
  e.preventDefault();
  try {
    paper.setPointerCapture(e.pointerId);
  } catch (_) {}
  activeId = e.pointerId;
  activeStart = performance.now();
  active = startStroke(toDoc(e));
  if (active.brush === 'eraser') eraseSegment(ink, active, active.pts[0], active.pts[0], W / 2, H / 2);
  movePen(e);
  requestLive();
});

paper.addEventListener('pointermove', (e) => {
  if (!active || e.pointerId !== activeId) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of list.length ? list : [e]) addPoint(toDoc(ev));
  movePen(e);
  requestLive();
});

const finish = (e) => {
  if (active && e.pointerId === activeId) endStroke();
};
paper.addEventListener('pointerup', finish);
paper.addEventListener('pointercancel', finish);
paper.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// Marker pen that follows the finger.
const pen = $('pen');
let penTimer = 0;
function movePen(e) {
  if (tool === 'eraser') return hidePen();
  const r = stage.getBoundingClientRect();
  pen.style.transform = `translate(${e.clientX - r.left - 23}px, ${e.clientY - r.top}px) rotate(-35deg)`;
  pen.classList.add('gs-pen--on');
  clearTimeout(penTimer);
}
function hidePen() {
  clearTimeout(penTimer);
  penTimer = setTimeout(() => pen.classList.remove('gs-pen--on'), 250);
}

// ------------------------------------------------------------- guides

let guide = null; // {type:'picture', pic, step} | {type:'word', text} | {type:'photo'}
let guideLoop = 0;
const pathCache = new Map();
const path2d = (d) => {
  if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
  return pathCache.get(d);
};
const GUIDE_FONT = '"Comic Sans MS", "Chalkboard SE", "Comic Neue", ui-rounded, "Arial Rounded MT Bold", sans-serif';
const PHOTO_FADES = [0.25, 0.45, 0.7];
let photoFade = 1;

function drawGuide(now) {
  const g = guideCtx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Faint mirror lines so it's clear where the magic happens.
  const sym = currentSym();
  if (sym) {
    g.save();
    g.strokeStyle = settings.bg === '#ffffff' ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)';
    g.lineWidth = 1.5 * DPR;
    g.setLineDash([6 * DPR, 8 * DPR]);
    const R = Math.hypot(W, H);
    for (let k = 0; k < sym.n; k++) {
      const t = Math.PI / 2 + (Math.PI * k) / sym.n;
      g.beginPath();
      g.moveTo(W / 2 - Math.cos(t) * R, H / 2 - Math.sin(t) * R);
      g.lineTo(W / 2 + Math.cos(t) * R, H / 2 + Math.sin(t) * R);
      g.stroke();
    }
    g.restore();
  }

  if (!guide || guide.type === 'photo') return;
  const onWhite = settings.bg === '#ffffff';
  const lineCol = onWhite ? '0,0,0' : '255,255,255';
  const offset = -((now / 40) % 1000);

  if (guide.type === 'picture') {
    const s = (Math.min(W, H) * 0.8) / 100;
    g.setTransform(s, 0, 0, s, (W - 100 * s) / 2, (H - 100 * s) / 2);
    const dash = (6 * DPR) / s;
    g.setLineDash([dash, dash]);
    g.lineWidth = (2.4 * DPR) / s;
    guide.pic.steps.forEach((d, i) => {
      const p = path2d(d);
      if (i < guide.step) {
        g.strokeStyle = `rgba(${lineCol},0.35)`;
        g.lineDashOffset = 0;
        g.stroke(p);
      } else if (i === guide.step) {
        g.save();
        g.strokeStyle = `rgba(${lineCol},0.95)`;
        g.shadowColor = '#ff4fd8';
        g.shadowBlur = 8 * DPR;
        g.lineDashOffset = (offset * DPR) / s;
        g.lineWidth = (3 * DPR) / s;
        g.stroke(p);
        g.restore();
      } else {
        g.strokeStyle = `rgba(${lineCol},0.1)`;
        g.lineDashOffset = 0;
        g.stroke(p);
      }
    });
  } else if (guide.type === 'word') {
    g.font = `bold 100px ${GUIDE_FONT}`;
    const m = g.measureText(guide.text).width || 1;
    const px = Math.min(H * 0.34, ((W * 0.88) / m) * 100);
    g.font = `bold ${px}px ${GUIDE_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.setLineDash([6 * DPR, 6 * DPR]);
    g.lineDashOffset = offset * DPR;
    g.lineWidth = 2.6 * DPR;
    g.strokeStyle = `rgba(${lineCol},0.9)`;
    g.shadowColor = '#ff4fd8';
    g.shadowBlur = 8 * DPR;
    g.strokeText(guide.text, W / 2, H / 2);
  }
}

function runGuideLoop() {
  cancelAnimationFrame(guideLoop);
  let last = 0;
  const tick = (now) => {
    if (!guide || guide.type === 'photo') return;
    if (now - last > 33) {
      drawGuide(now);
      last = now;
    }
    guideLoop = requestAnimationFrame(tick);
  };
  guideLoop = requestAnimationFrame(tick);
}

function setGuide(g) {
  guide = g;
  if (!g || g.type !== 'photo') {
    photoCtx.clearRect(0, 0, W, H);
  }
  updateGuideBar();
  drawGuide(performance.now());
  runGuideLoop();
}

function updateGuideBar() {
  const bar = $('guidebar');
  bar.hidden = !guide;
  if (!guide) return;
  const isPic = guide.type === 'picture';
  $('guide-prev').hidden = !isPic;
  $('guide-next').hidden = !isPic;
  $('guide-fade').hidden = guide.type !== 'photo';
  if (isPic) {
    const n = guide.pic.steps.length;
    $('guide-label').textContent = `${guide.pic.name} · ${guide.step + 1}/${n}`;
    $('guide-prev').disabled = guide.step === 0;
    $('guide-next').disabled = guide.step === n - 1;
  } else if (guide.type === 'word') {
    $('guide-label').textContent = 'Trace the word';
  } else {
    $('guide-label').textContent = 'Trace the photo';
  }
}

$('guide-prev').addEventListener('click', () => {
  if (guide && guide.step > 0) {
    guide.step--;
    updateGuideBar();
  }
});
$('guide-next').addEventListener('click', () => {
  if (guide && guide.step < guide.pic.steps.length - 1) {
    guide.step++;
    updateGuideBar();
  }
});
$('guide-close').addEventListener('click', () => setGuide(null));
$('guide-fade').addEventListener('click', () => {
  photoFade = (photoFade + 1) % PHOTO_FADES.length;
  photoC.style.opacity = PHOTO_FADES[photoFade];
});

function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    photoCtx.clearRect(0, 0, W, H);
    const s = Math.min(W / img.width, H / img.height);
    const w = img.width * s;
    const h = img.height * s;
    photoFade = 1;
    photoC.style.opacity = PHOTO_FADES[photoFade];
    setGuide({ type: 'photo' });
    photoCtx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    toast("Couldn't open that photo");
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

// ------------------------------------------------------------- sheets

const sheets = ['sheet-colour', 'sheet-brush', 'sheet-sticker', 'sheet-mirror', 'sheet-learn', 'sheet-gallery'];

function openSheet(id) {
  if (replaying) stopReplay();
  cancelStroke();
  closeSheets();
  $(id).hidden = false;
}

function closeSheets() {
  for (const s of sheets) $(s).hidden = true;
}

for (const s of sheets) {
  $(s).addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeSheets();
  });
}

function colourCss(c) {
  return c === 'rainbow' ? `hsl(${Math.round(rainbowHue)},100%,60%)` : c;
}

function swatchEl(c) {
  const s = document.createElement('span');
  s.className = c === 'rainbow' ? 'gs-swatch gs-swatch--rainbow' : 'gs-swatch';
  if (c !== 'rainbow') s.style.setProperty('--c', c);
  return s;
}

// Colours
function buildColours() {
  const wrap = $('colours');
  wrap.textContent = '';
  for (const c of COLOURS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gs-colour';
    b.setAttribute('aria-label', c === 'rainbow' ? 'Rainbow' : c);
    b.setAttribute('aria-pressed', String(settings.color === c));
    b.appendChild(swatchEl(c));
    b.addEventListener('click', () => {
      setColour(c);
      closeSheets();
    });
    wrap.appendChild(b);
  }
  const bgs = $('backgrounds');
  bgs.textContent = '';
  for (const [c, name] of BACKGROUNDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gs-bg';
    b.style.setProperty('--c', c);
    b.setAttribute('aria-label', `${name} paper`);
    b.setAttribute('aria-pressed', String(settings.bg === c));
    b.addEventListener('click', () => {
      settings.bg = c;
      saveSettings();
      applyBackground();
      buildColours();
      dirty = true;
      scheduleAutosave();
    });
    bgs.appendChild(b);
  }
  $('custom-colour').value = settings.custom;
}

function setColour(c) {
  settings.color = c;
  if (tool === 'eraser') tool = 'draw';
  saveSettings();
  refreshDock();
}

$('custom-colour').addEventListener('input', (e) => {
  settings.custom = e.target.value;
  setColour(e.target.value);
});
$('custom-colour').addEventListener('change', () => closeSheets());

function applyBackground() {
  paper.style.background = settings.bg;
  drawGuide(performance.now());
}

// Brushes
function sampleStroke(brush, w, h, size) {
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.03) {
    pts.push([w * 0.16 + t * w * 0.68, h / 2 + Math.sin(t * Math.PI * 2) * h * 0.2, 0.5]);
  }
  return {
    kind: 'stroke',
    brush,
    color: settings.color,
    size,
    glow: settings.glow / 100,
    seed: 7,
    hue0: rainbowHue,
    hueRate: 300 / w,
    sym: null,
    pts,
  };
}

function paintPreview(cv, brush, size) {
  const c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  renderStroke(c, sampleStroke(brush, cv.width, cv.height, size), 0, 0);
}

function buildBrushes() {
  const wrap = $('brushes');
  wrap.textContent = '';
  for (const b of BRUSHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-choice';
    btn.setAttribute('aria-pressed', String(tool === 'draw' && settings.brush === b.id));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 120;
    btn.appendChild(cv);
    btn.appendChild(document.createTextNode(b.name));
    btn.addEventListener('click', () => {
      settings.brush = b.id;
      tool = 'draw';
      saveSettings();
      refreshDock();
      closeSheets();
    });
    wrap.appendChild(btn);
    paintPreview(cv, b.id, 9);
  }
  $('size').value = settings.size;
  $('glow').value = settings.glow;
  $('glow-val').textContent = `${settings.glow}%`;
  $('glow-row').hidden = !GLOWING.has(settings.brush);
  const dot = $('size-dot');
  dot.style.setProperty('--d', `${Math.max(3, settings.size)}px`);
  dot.style.setProperty('--c', colourCss(settings.color));
}

$('size').addEventListener('input', (e) => {
  settings.size = +e.target.value;
  saveSettings();
  buildBrushes();
  refreshDock();
});
$('glow').addEventListener('input', (e) => {
  settings.glow = +e.target.value;
  saveSettings();
  buildBrushes();
  refreshDock();
});

// Stickers
function buildStickers() {
  const wrap = $('stickers');
  wrap.textContent = '';
  for (const s of STICKERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-choice gs-choice--sticker';
    btn.style.color = colourCss(settings.color);
    btn.setAttribute('aria-label', s.name);
    btn.setAttribute('aria-pressed', String(tool === 'stamp' && settings.sticker === s.id));
    btn.innerHTML = `<svg viewBox="-6 -6 112 112"><path d="${s.d}"/></svg>`;
    btn.addEventListener('click', () => {
      settings.sticker = s.id;
      tool = 'stamp';
      saveSettings();
      refreshDock();
      closeSheets();
    });
    wrap.appendChild(btn);
  }
  $('sticker-size').value = settings.stickerSize;
}

$('sticker-size').addEventListener('input', (e) => {
  settings.stickerSize = +e.target.value;
  saveSettings();
});

// Mirror
function mirrorIcon(m) {
  const sym = m.n === 1 && !m.mirror ? null : { n: m.n, mirror: m.mirror };
  let svg = '<svg viewBox="0 0 100 100">';
  if (sym) {
    for (let k = 0; k < sym.n; k++) {
      const t = Math.PI / 2 + (Math.PI * k) / sym.n;
      const dx = Math.cos(t) * 48;
      const dy = Math.sin(t) * 48;
      svg += `<path d="M${50 - dx} ${50 - dy} L${50 + dx} ${50 + dy}" stroke="rgba(255,255,255,0.3)" stroke-dasharray="4 4"/>`;
    }
  }
  for (const t of symTransforms(sym, 50, 50)) {
    const x = t[0] * 68 + t[2] * 26 + t[4];
    const y = t[1] * 68 + t[3] * 26 + t[5];
    const x2 = t[0] * 80 + t[2] * 36 + t[4];
    const y2 = t[1] * 80 + t[3] * 36 + t[5];
    svg += `<circle cx="${x}" cy="${y}" r="6" stroke-width="3"/><path d="M${x} ${y} L${x2} ${y2}" stroke-width="3"/>`;
  }
  return `${svg}</svg>`;
}

function buildMirrors() {
  const wrap = $('mirrors');
  wrap.textContent = '';
  for (const m of MIRRORS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-choice gs-choice--mirror';
    btn.setAttribute('aria-pressed', String(settings.sym === m.id));
    btn.innerHTML = mirrorIcon(m);
    btn.appendChild(document.createTextNode(m.name));
    btn.addEventListener('click', () => {
      settings.sym = m.id;
      saveSettings();
      refreshDock();
      drawGuide(performance.now());
      closeSheets();
    });
    wrap.appendChild(btn);
  }
}

// Learn
function buildPictures() {
  const wrap = $('pictures');
  wrap.textContent = '';
  for (const pic of PICTURES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-choice gs-choice--picture';
    btn.innerHTML = `<svg viewBox="-4 -4 108 108"><path d="${pic.steps.join(' ')}"/></svg>`;
    btn.appendChild(document.createTextNode(pic.name));
    btn.addEventListener('click', () => {
      setGuide({ type: 'picture', pic, step: 0 });
      closeSheets();
    });
    wrap.appendChild(btn);
  }
}

$('word-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('word').value.trim();
  if (!text) return;
  $('word').blur();
  setGuide({ type: 'word', text });
  closeSheets();
});

$('photo-file').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  closeSheets();
  loadPhoto(f);
});

// Dock
function refreshDock() {
  const sw = $('current-swatch');
  sw.className = settings.color === 'rainbow' ? 'gs-swatch gs-swatch--rainbow' : 'gs-swatch';
  sw.style.setProperty('--c', settings.color);
  const brush = BRUSHES.find((b) => b.id === settings.brush) || BRUSHES[0];
  $('brush-name').textContent = brush.name;
  paintPreview($('brush-icon'), brush.id, 10);
  const sticker = STICKERS.find((s) => s.id === settings.sticker) || STICKERS[0];
  $('sticker-icon').setAttribute('d', sticker.d);
  $('sticker-icon').parentNode.style.color = colourCss(settings.color);
  const mirror = MIRRORS.find((m) => m.id === settings.sym) || MIRRORS[0];
  $('mirror-name').textContent = mirror.id === 'off' ? 'Mirror' : mirror.name;
  $('btn-mirror').setAttribute('aria-pressed', String(mirror.id !== 'off'));
  $('btn-brush').setAttribute('aria-pressed', String(tool === 'draw'));
  $('btn-sticker').setAttribute('aria-pressed', String(tool === 'stamp'));
  $('btn-eraser').setAttribute('aria-pressed', String(tool === 'eraser'));
  pen.style.setProperty('--pen', settings.color === 'rainbow' ? colourCss('rainbow') : settings.color);
}

$('btn-colour').addEventListener('click', () => {
  buildColours();
  openSheet('sheet-colour');
});
$('btn-brush').addEventListener('click', () => {
  buildBrushes();
  openSheet('sheet-brush');
});
$('btn-sticker').addEventListener('click', () => {
  buildStickers();
  openSheet('sheet-sticker');
});
$('btn-mirror').addEventListener('click', () => {
  buildMirrors();
  openSheet('sheet-mirror');
});
$('btn-learn').addEventListener('click', () => {
  buildPictures();
  openSheet('sheet-learn');
});
$('btn-eraser').addEventListener('click', () => {
  tool = tool === 'eraser' ? 'draw' : 'eraser';
  refreshDock();
});

// ------------------------------------------------------------- dialog + toast

function dialog(title, buttons, imgUrl) {
  return new Promise((resolve) => {
    const d = $('dialog');
    $('dialog-title').textContent = title;
    const img = $('dialog-img');
    img.hidden = !imgUrl;
    if (imgUrl) img.src = imgUrl;
    const wrap = $('dialog-btns');
    wrap.textContent = '';
    const done = (v) => {
      d.hidden = true;
      d.onclick = null;
      resolve(v);
    };
    for (const b of buttons) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `pac-win__btn ${b.cls || ''}`;
      el.textContent = b.label;
      el.addEventListener('click', () => done(b.value));
      wrap.appendChild(el);
    }
    d.onclick = (e) => {
      if (e.target === d) done(null);
    };
    d.hidden = false;
  });
}

let toastTimer = 0;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.hidden = true;
  }, 2200);
}

// ------------------------------------------------------------- saving

const canvasBlob = (cv, type = 'image/png', q) =>
  new Promise((resolve) => cv.toBlob((b) => resolve(b), type, q));

function composite(maxSide) {
  const s = maxSide ? Math.min(1, maxSide / Math.max(W, H)) : 1;
  const c = document.createElement('canvas');
  c.width = Math.round(W * s);
  c.height = Math.round(H * s);
  const x = c.getContext('2d');
  x.fillStyle = settings.bg;
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(inkC, 0, 0, c.width, c.height);
  return c;
}

async function saveToGallery() {
  const now = Date.now();
  const id = pictureId || `p${now}`;
  let created = now;
  try {
    const old = pictureId && (await store.getPicture(pictureId));
    if (old) created = old.created;
  } catch (_) {}
  const [full, inkBlob, thumb] = await Promise.all([
    canvasBlob(composite()),
    canvasBlob(inkC),
    canvasBlob(composite(420), 'image/jpeg', 0.85),
  ]);
  await store.putPicture({ id, created, updated: now, w: W, h: H, bg: settings.bg, full, ink: inkBlob, thumb });
  pictureId = id;
  dirty = false;
  scheduleAutosave();
  return full;
}

function fileName() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `glow-sketch-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.png`;
}

function canShareFiles() {
  try {
    const f = new File([new Blob()], 'x.png', { type: 'image/png' });
    return !!(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (_) {
    return false;
  }
}

async function shareBlob(blob) {
  const file = new File([blob], fileName(), { type: 'image/png' });
  try {
    await navigator.share({ files: [file], title: 'My Glow Sketch' });
  } catch (err) {
    if (err && err.name !== 'AbortError') downloadBlob(blob);
  }
}

function downloadBlob(blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportButtons() {
  const out = [];
  if (canShareFiles()) out.push({ label: 'Share', value: 'share' });
  out.push({ label: 'Download', value: 'download', cls: canShareFiles() ? 'gs-btn--quiet' : '' });
  return out;
}

let saving = false;
$('btn-save').addEventListener('click', async () => {
  cancelStroke();
  if (saving) return;
  if (!hasContent()) return toast('Draw something first!');
  saving = true;
  $('btn-save').disabled = true;
  let blob;
  try {
    blob = await saveToGallery();
  } catch (_) {
    blob = await canvasBlob(composite());
    toast("Couldn't keep it in My pictures");
  } finally {
    saving = false;
    $('btn-save').disabled = false;
  }
  const url = URL.createObjectURL(blob);
  const v = await dialog(
    'Saved to My pictures ✨',
    [...exportButtons(), { label: 'Keep drawing', value: null, cls: 'gs-btn--quiet' }],
    url,
  );
  URL.revokeObjectURL(url);
  if (v === 'share') shareBlob(blob);
  if (v === 'download') downloadBlob(blob);
});

async function startNew() {
  setGuide(null);
  pictureId = null;
  dirty = false;
  base.clearRect(0, 0, W, H);
  const [w, h] = stageDocSize();
  newDoc(w, h, null);
  scheduleAutosave();
}

$('btn-new').addEventListener('click', async () => {
  cancelStroke();
  if (!hasContent()) return startNew();
  const buttons = dirty
    ? [
        { label: 'Save it, then start new', value: 'save' },
        { label: 'Throw it away', value: 'bin', cls: 'gs-btn--danger' },
        { label: 'Cancel', value: null, cls: 'gs-btn--quiet' },
      ]
    : [
        { label: 'Start new', value: 'bin' },
        { label: 'Cancel', value: null, cls: 'gs-btn--quiet' },
      ];
  const v = await dialog('Start a new picture?', buttons);
  if (!v) return;
  if (v === 'save') {
    try {
      await saveToGallery();
      toast('Saved to My pictures');
    } catch (_) {
      toast("Couldn't save it");
      return;
    }
  }
  startNew();
});

// ------------------------------------------------------------- gallery

let galleryUrls = [];

async function openGallery() {
  openSheet('sheet-gallery');
  const wrap = $('gallery');
  for (const u of galleryUrls) URL.revokeObjectURL(u);
  galleryUrls = [];
  wrap.textContent = '';
  let pics = [];
  try {
    pics = await store.listPictures();
  } catch (_) {
    $('gallery-empty').textContent = "This browser can't keep pictures. Use Download instead.";
  }
  $('gallery-empty').hidden = pics.length > 0;
  for (const pic of pics) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gs-thumb';
    const url = URL.createObjectURL(pic.thumb);
    galleryUrls.push(url);
    const img = document.createElement('img');
    img.src = url;
    img.alt = new Date(pic.updated).toLocaleString();
    btn.appendChild(img);
    btn.addEventListener('click', () => galleryItem(pic, url));
    wrap.appendChild(btn);
  }
}

async function galleryItem(pic, url) {
  const v = await dialog(
    '',
    [
      { label: 'Open', value: 'open' },
      ...exportButtons().map((b) => ({ ...b, cls: 'gs-btn--quiet' })),
      { label: 'Delete', value: 'delete', cls: 'gs-btn--danger' },
    ],
    url,
  );
  if (v === 'open') {
    if (dirty && hasContent() && pic.id !== pictureId) {
      try {
        await saveToGallery();
        toast('Your last picture is in My pictures');
      } catch (_) {}
    }
    await openPicture(pic);
    closeSheets();
  } else if (v === 'share') {
    shareBlob(pic.full);
  } else if (v === 'download') {
    downloadBlob(pic.full);
  } else if (v === 'delete') {
    const sure = await dialog('Delete this picture?', [
      { label: 'Delete', value: true, cls: 'gs-btn--danger' },
      { label: 'Keep it', value: false, cls: 'gs-btn--quiet' },
    ]);
    if (sure) {
      await store.deletePicture(pic.id).catch(() => {});
      if (pictureId === pic.id) {
        pictureId = null;
        dirty = true;
      }
      openGallery();
    }
  }
}

function blobImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

async function openPicture(pic) {
  const img = await blobImage(pic.ink);
  setGuide(null);
  base.clearRect(0, 0, W, H);
  settings.bg = pic.bg || '#000000';
  saveSettings();
  applyBackground();
  pictureId = pic.id;
  newDoc(pic.w, pic.h, img);
  dirty = false;
  scheduleAutosave();
}

$('btn-gallery').addEventListener('click', openGallery);
$('gallery-close').addEventListener('click', closeSheets);

// ------------------------------------------------------------- autosave

let autosaveTimer = 0;
function scheduleAutosave(delay = 1200) {
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(autosave, delay);
}

async function autosave() {
  clearTimeout(autosaveTimer);
  try {
    const blob = await canvasBlob(inkC);
    await store.putState('current', { w: W, h: H, ink: blob, pictureId, dirty, content: hasContent() });
  } catch (_) {}
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') autosave();
});

// ------------------------------------------------------------- replay

let replaying = false;
let replayRaf = 0;

function stopReplay() {
  replaying = false;
  cancelAnimationFrame(replayRaf);
  replayC.hidden = true;
  inkC.style.visibility = '';
  $('replay-hint').hidden = true;
}

$('btn-replay').addEventListener('click', () => {
  if (replaying) return stopReplay();
  cancelStroke();
  const hist = flattened.concat(strokes);
  if (!hist.length) return toast('Draw something first!');
  const acc = document.createElement('canvas');
  acc.width = W;
  acc.height = H;
  const accCtx = acc.getContext('2d');
  accCtx.drawImage(sessionC, 0, 0);
  const r = replayC.getContext('2d');
  const total = hist.reduce((n, st) => n + strokeLength(st), 0);
  const duration = Math.max(2500, Math.min(15000, total * 14));
  const rate = total / duration;
  let i = 0;
  let k = 0;
  let last = performance.now();
  let budget = 0;
  let endAt = 0;
  replaying = true;
  replayC.hidden = false;
  inkC.style.visibility = 'hidden';
  $('replay-hint').hidden = false;
  const frame = (now) => {
    if (!replaying) return;
    budget += (now - last) * rate;
    last = now;
    while (budget > 0 && i < hist.length) {
      const len = strokeLength(hist[i]);
      const take = Math.min(len - k, Math.ceil(budget));
      k += take;
      budget -= take;
      if (k >= len) {
        renderStroke(accCtx, hist[i], W / 2, H / 2);
        i++;
        k = 0;
      }
    }
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.clearRect(0, 0, W, H);
    r.drawImage(acc, 0, 0);
    if (i < hist.length && k > 0) renderStroke(r, hist[i], W / 2, H / 2, k);
    if (i >= hist.length) {
      if (!endAt) endAt = now + 900;
      if (now >= endAt) return stopReplay();
    }
    replayRaf = requestAnimationFrame(frame);
  };
  replayRaf = requestAnimationFrame(frame);
});

stage.addEventListener('pointerdown', (e) => {
  if (replaying && e.target !== paper) stopReplay();
});

// ------------------------------------------------------------- misc wiring

$('btn-undo').addEventListener('click', undo);
$('btn-redo').addEventListener('click', redo);

document.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (mod && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  } else if (e.key === 'Escape') {
    closeSheets();
  }
});

// A blank page follows the screen (e.g. turning the tablet round); a page
// with a drawing on it keeps its shape and is letterboxed instead.
let resizeTimer = 0;
window.addEventListener('resize', () => {
  layout();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (hasContent() || active || replaying) return;
    const [w, h] = stageDocSize();
    if (Math.abs(w - W) > 2 || Math.abs(h - H) > 2) {
      newDoc(w, h, null);
      // Resizing wiped the photo layer; picture and word guides redraw themselves.
      if (guide && guide.type === 'photo') setGuide(null);
    }
  }, 250);
});

// ------------------------------------------------------------- start

async function init() {
  applyBackground();
  refreshDock();
  let restored = false;
  try {
    const cur = await store.getState('current');
    if (cur && cur.ink && cur.content) {
      const img = await blobImage(cur.ink);
      newDoc(cur.w, cur.h, img);
      pictureId = cur.pictureId || null;
      dirty = !!cur.dirty;
      restored = true;
    }
  } catch (_) {}
  if (!restored) {
    const [w, h] = stageDocSize();
    newDoc(w, h, null);
  }
}

// Expose a tiny hook for automated tests.
window.__glowSketch = {
  get state() {
    return { W, H, strokes: strokes.length, redo: redoStack.length, flattened: flattened.length, tool, settings, pictureId, dirty };
  },
  autosave,
  lighten,
  setSlowMode(v) {
    slowMode = !!v;
  },
};

init();
