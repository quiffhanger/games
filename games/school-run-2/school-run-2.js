// School Run 2: screens, sizing and the main loop.
import { ROUTES, buildStage } from './levels.js';
import { drawLegoBrick, drawBall } from './art-things.js';
import { W, input, step, startRun, loadStage, clockText } from './game.js';
import { render, drawPortrait } from './render.js';
import { bindInput } from './input.js';
import { unlock, sfx, startMusic, stopMusic, isMuted, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const root = $('sr2');
const canvas = $('sr2-canvas');
const ctx = canvas.getContext('2d');
const pads = $('sr2-pads');
const screens = { title: $('sr2-title'), paused: $('sr2-pausebox'), clear: $('sr2-clear'), win: $('sr2-win') };

// ── Sizing: always landscape, even on an upright phone ───────────────
const view = { rotated: false, w: 800, h: 400, viewW: 800, VW: 800, VH: 480, scale: 1, dpr: 1, inset: 0 };

function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  view.rotated = vh > vw;
  view.w = view.rotated ? vh : vw;
  view.h = view.rotated ? vw : vh;
  view.viewW = vw;
  root.style.width = view.w + 'px';
  root.style.height = view.h + 'px';
  root.classList.toggle('sr2--rotated', view.rotated);
  root.style.transform = view.rotated ? `translateX(${vw}px) rotate(90deg)` : '';

  view.scale = view.h / 480;
  if (view.w / view.scale < 560) view.scale = view.w / 560;
  view.VW = view.w / view.scale;
  view.VH = view.h / view.scale;
  view.dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);

  const cs = getComputedStyle(root);
  const side = parseFloat(cs.getPropertyValue(view.rotated ? '--sat' : '--sal')) || 0;
  const other = parseFloat(cs.getPropertyValue(view.rotated ? '--sab' : '--sar')) || 0;
  view.inset = Math.max(side, other) / view.scale;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

const touch = bindInput(root, () => view);

// ── Screens ──────────────────────────────────────────────────────────
function show(name) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
  const playing = name === null;
  pads.hidden = !playing;
  $('sr2-pause').hidden = !playing;
}

function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem('school-run-2.' + key));
    localStorage.setItem('school-run-2.' + key, JSON.stringify(value));
  } catch { /* private mode: carry on without saving */ }
  return null;
}

function fmtTime(s) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

function paintAction(who) {
  const c = $('sr2-action').getContext('2d');
  c.clearRect(0, 0, 96, 96);
  if (who === 'seb') drawLegoBrick(c, 22, 34, 52, 34, '#e3342f', '#a81f1b');
  else {
    c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(60, 18); c.lineTo(40, 66); c.quadraticCurveTo(36, 76, 24, 70); c.stroke();
    c.save(); c.translate(64, 68); c.scale(1.5, 1.5); drawBall(c, 0, 0); c.restore();
  }
}

function showTitle() {
  stopMusic();
  loadStage(0);
  W.mode = 'title';
  for (const who of ['seb', 'isla']) {
    drawPortrait(document.querySelector(`[data-portrait="${who}"]`), who);
    const best = store('best.' + who);
    document.querySelector(`[data-best="${who}"]`).textContent =
      best ? `Best: ★ ${best.stars} · ${fmtTime(best.time)}` : '';
  }
  show('title');
}

function begin(who) {
  unlock();
  startMusic();
  paintAction(who);
  startRun(who);
  show(null);
  // Phones that allow it get a proper full-screen landscape game.
  try {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement && 'ontouchstart' in window) {
      el.requestFullscreen({ navigationUI: 'hide' })
        .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
        .catch(() => {});
    }
  } catch { /* not supported */ }
}

W.onClear = () => {
  const stages = ROUTES[W.who].stages.length;
  if (W.mode === 'win') {
    const early = W.runTime < 500;
    $('sr2-win-title').textContent = `${W.who === 'seb' ? 'Seb' : 'Isla'} made it to ${ROUTES[W.who].school}!`;
    $('sr2-win-rating').textContent = early
      ? `🐦 Early bird! You arrived at ${clockText()}, before the bell.`
      : '🔔 Just in time! The bell is ringing.';
    const goldName = W.who === 'seb' ? 'golden bricks' : 'gold medals';
    const bits = [`★ ${W.stars} stars`, `${W.gold} of ${stages * 3} ${goldName}`, `${W.bops} baddies bopped`];
    if (W.goals) bits.push(`${W.goals} goals`);
    if (W.choc) bits.push(`${W.choc} secret chocolate`);
    $('sr2-win-stats').textContent = bits.join('  ·  ');
    const best = store('best.' + W.who);
    if (!best || W.stars > best.stars) store('best.' + W.who, { stars: W.stars, time: Math.round(W.runTime) });
    show('win');
  } else {
    $('sr2-clear-title').textContent = `${W.level.name} done!`;
    $('sr2-clear-stats').textContent =
      `★ ${W.stars} stars  ·  ${W.stageGold} of 3 ${W.who === 'seb' ? 'golden bricks' : 'gold medals'}`;
    $('sr2-clear-next').textContent = `Next stop: ${buildStage(W.who, W.stage + 1).name}`;
    show('clear');
  }
};

function pause() {
  if (W.mode !== 'play') return;
  W.mode = 'paused';
  stopMusic();
  show('paused');
}

function tap(el, fn) {
  // touchstart as well as click: iPad Safari can drop quick taps otherwise.
  let last = 0;
  const go = (e) => {
    e.preventDefault();
    if (performance.now() - last < 350) return;
    last = performance.now();
    fn(e);
  };
  el.addEventListener('touchstart', go, { passive: false });
  el.addEventListener('click', go);
}

for (const card of document.querySelectorAll('[data-who]')) tap(card, () => begin(card.dataset.who));
tap($('sr2-pause'), pause);
tap($('sr2-resume'), () => { W.mode = 'play'; startMusic(); show(null); });
tap($('sr2-quit'), showTitle);
tap($('sr2-continue'), () => { loadStage(W.stage + 1); show(null); });
tap($('sr2-again'), () => begin(W.who));
tap($('sr2-home'), showTitle);
const muteBtn = $('sr2-mute');
const paintMute = () => { muteBtn.textContent = isMuted() ? '🔇' : '🔊'; };
tap(muteBtn, () => { unlock(); setMuted(!isMuted()); paintMute(); });
paintMute();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'p') pause(); });

// ── Main loop ────────────────────────────────────────────────────────
const DT = 1 / 120;
let last = 0;
let acc = 0;

function pump() {
  input.left = touch.left;
  input.right = touch.right;
  input.jump = touch.jump;
  if (touch.jumpTap) { input.jumpTap = true; touch.jumpTap = false; }
  if (touch.actionTap) { input.actionTap = true; touch.actionTap = false; }
}

function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  pump();
  while (acc >= DT) { step(DT, view.VW, view.VH); acc -= DT; }
  ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
  render(ctx, view.VW, view.VH, view.scale * view.dpr, view.inset);
}

resize();
showTitle();
requestAnimationFrame(frame);

// Test hook: /games/school-run-2/?debug
if (new URLSearchParams(location.search).has('debug')) {
  window.__SR2 = {
    W, input, view, loadStage, startRun, sfx,
    // Run the simulation flat out with `bot(W, input)` driving the controls.
    sim(seconds, bot) {
      for (let i = 0; i < seconds * 120 && W.mode === 'play'; i++) {
        bot(W, input, i);
        step(DT, view.VW, view.VH);
      }
      return { mode: W.mode, x: W.P.x, y: W.P.y, t: W.runTime };
    },
  };
}
