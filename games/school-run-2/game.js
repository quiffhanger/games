// World state and rules for School Run 2 (no drawing in here).
import { T, G, ROWS, ROUTES, buildStage } from './levels.js';
import { POWER_INFO } from './art-things.js';
import { THEMES } from './art-world.js';
import { sfx } from './audio.js';

const GRAV = 1900;
const RUN = 235;
const JUMP = 860;
const MOVER_W = 144;

// Everything the renderer needs lives on this one object.
export const W = {
  mode: 'title',        // title | play | clear | win | paused
  who: 'seb',
  stage: 0,
  level: null,
  t: 0,                 // animation clock
  runTime: 0,           // seconds of play this run
  stars: 0, gold: 0, stageGold: 0, choc: 0, bops: 0, goals: 0,
  P: null,
  foes: [], items: [], movers: [], tramps: [], checkpoints: [], goals_: [],
  signs: [], decos: [], balls: [], loose: [], parts: [], popups: [],
  finish: null,
  temps: new Map(),     // "c,r" -> { left, prev } for Seb's bricks
  cam: { x: 0, y: 0 },
  banner: 0,
  clearTimer: 0,
  onClear: null,        // set by the UI
};

export const input = { left: false, right: false, jump: false, jumpTap: false, actionTap: false };

// ── Tiles ────────────────────────────────────────────────────────────
export function tile(c, r) {
  const L = W.level;
  if (c < 0 || c >= L.w) return '#';
  if (r < 0 || r >= ROWS) return ' ';
  return L.grid[c][r];
}
const solid = (ch) => ch === '#' || ch === 'L' || ch === 'T';
const oneway = (ch) => ch === 'l' || ch === 'R';

function moveBody(b, dt) {
  b.x += b.vx * dt;
  b.hitWall = false;
  const r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + b.h - 1) / T);
  if (b.vx > 0) {
    const c = Math.floor((b.x + b.w) / T);
    for (let r = r0; r <= r1; r++) if (solid(tile(c, r))) { b.x = c * T - b.w - 0.01; b.vx = 0; b.hitWall = true; break; }
  } else if (b.vx < 0) {
    const c = Math.floor(b.x / T);
    for (let r = r0; r <= r1; r++) if (solid(tile(c, r))) { b.x = (c + 1) * T + 0.01; b.vx = 0; b.hitWall = true; break; }
  }
  const prevBottom = b.y + b.h;
  b.y += b.vy * dt;
  b.ground = false;
  const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 1) / T);
  if (b.vy >= 0) {
    const r = Math.floor((b.y + b.h) / T);
    for (let c = c0; c <= c1; c++) {
      const ch = tile(c, r);
      if (solid(ch) || (oneway(ch) && prevBottom <= r * T + 1)) {
        b.y = r * T - b.h; b.vy = 0; b.ground = true; break;
      }
    }
  } else {
    const r = Math.floor(b.y / T);
    for (let c = c0; c <= c1; c++) if (solid(tile(c, r))) { b.y = (r + 1) * T; b.vy = 0; break; }
  }
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ── Effects ──────────────────────────────────────────────────────────
export function burst(x, y, n, cols, speed = 220, kind = 'dot') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.6);
    W.parts.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80,
      life: 0.5 + Math.random() * 0.4, max: 0.9, kind,
      col: cols[i % cols.length], size: 3 + Math.random() * 4, spin: Math.random() * 6,
    });
  }
}
function popup(text, x, y, col = '#fff') {
  W.popups.push({ text, x, y, life: 1.3, col });
}
const SPARK = ['#ffd23c', '#fff', '#ffb347'];
const PARTY = ['#ff5e5e', '#ffd23c', '#4fb8ff', '#7be07b', '#ff9ad5', '#b78bff'];

// ── Stage setup ──────────────────────────────────────────────────────
const FOE_SIZE = { zombie: [28, 44], creeper: [28, 44], skeleton: [28, 44], slime: [34, 30], spider: [30, 28], pigeon: [34, 24] };
const FOE_SPEED = { zombie: 40, creeper: 62, skeleton: 54, slime: 60, pigeon: 70, spider: 0 };

export function startRun(who) {
  W.who = who;
  W.stage = 0;
  W.runTime = 0;
  W.stars = W.gold = W.choc = W.bops = W.goals = 0;
  loadStage(0);
}

export function loadStage(i) {
  const L = buildStage(W.who, i);
  const easy = W.who === 'seb';
  W.stage = i;
  W.level = L;
  W.stageGold = 0;
  W.foes = []; W.items = []; W.movers = []; W.tramps = []; W.checkpoints = [];
  W.goals_ = []; W.signs = []; W.decos = []; W.balls = []; W.loose = [];
  W.parts = []; W.popups = [];
  W.temps = new Map();
  W.finish = null;
  let seed = 0;
  for (const e of L.ents) {
    const x = (e.c + 0.5) * T, y = (e.r + 0.5) * T;
    switch (e.type) {
      case 'star': case 'gold': case 'choc':
        W.items.push({ type: e.type, x, y }); break;
      case 'power':
        W.items.push({ type: 'power', kind: e.kind, x, y }); break;
      case 'foe': {
        const [w, h] = FOE_SIZE[e.kind];
        W.foes.push({
          kind: e.kind, w, h, x: x - w / 2, y: (e.r + 1) * T - h, x0: x, y0: (e.r + 1) * T - h,
          vx: -FOE_SPEED[e.kind] * (easy ? 0.75 : 1), vy: 0, face: -1, dead: 0, hop: Math.random() * 1.4, ph: x * 0.01,
        });
        break;
      }
      case 'tramp': W.tramps.push({ x: e.c * T, y: e.r * T, squash: 0 }); break;
      case 'mover': {
        const x0 = e.c * T;
        const x1 = Math.max(x0, (e.c + e.span) * T - MOVER_W);
        W.movers.push({ x: x0, x0, x1, y: e.r * T, w: MOVER_W, h: 20, dir: 1, wait: 1, skin: e.skin || THEMES[L.theme].mover });
        break;
      }
      case 'checkpoint': W.checkpoints.push({ x, on: false }); break;
      case 'goal': W.goals_.push({ x, scored: false }); break;
      case 'sign': W.signs.push({ x, icon: e.icon }); break;
      case 'deco': W.decos.push({ x, kind: e.kind, seed: seed++ * 7 + i }); break;
      case 'finish': W.finish = { x, school: e.school, reached: false }; break;
    }
  }
  const h = W.who === 'seb' ? 50 : 54;
  W.P = {
    x: L.spawn.x - 15, y: L.spawn.y - h, w: 30, h, vx: 0, vy: 0, face: 1,
    ground: false, coyote: 0, buffer: 0, noCut: false, climbing: false, on: null,
    invuln: 0, shield: false, pw: {}, swing: 0, cool: 0, rescue: 0,
    safe: { x: L.spawn.x, c: Math.floor(L.spawn.x / T), r: G }, falls: {},
  };
  W.cam.x = 0;
  W.cam.y = (G + 2.5) * T - 480;
  W.banner = 3;
  W.clearTimer = 0;
  W.mode = 'play';
}

// ── Player actions ───────────────────────────────────────────────────
function bop(f, reward = true) {
  if (f.dead) return;
  f.dead = 0.001;
  W.bops++;
  burst(f.x + f.w / 2, f.y + f.h / 2, 10, SPARK, 200, 'star');
  if (reward) { W.stars += 2; popup('+2', f.x + f.w / 2, f.y - 6, '#ffd23c'); }
  sfx('bop');
}

function bump(f) {
  const P = W.P;
  if (P.invuln > 0) return;
  if (P.shield) {
    P.shield = false;
    P.invuln = 1.2;
    burst(P.x + 15, P.y + P.h / 2, 14, ['#9bb4ff', '#fff'], 260);
    sfx('pop');
    return;
  }
  const lost = Math.min(5, W.stars);
  W.stars -= lost;
  for (let i = 0; i < lost; i++) {
    W.loose.push({ x: P.x + 8, y: P.y, w: 16, h: 16, vx: (Math.random() - 0.5) * 420, vy: -350 - Math.random() * 250, life: 5, ground: false });
  }
  const dir = Math.sign(P.x + P.w / 2 - (f.x + f.w / 2)) || -P.face;
  P.vx = dir * 280;
  P.vy = -440;
  P.noCut = true;
  P.climbing = false;
  P.invuln = 1.8;
  sfx('bump');
}

function grant(kind, x, y) {
  const P = W.P;
  const info = POWER_INFO[kind];
  if (kind === 'blueberry') P.shield = true;
  else P.pw[kind] = info.time;
  if (kind === 'balloon') delete P.pw.scooter;
  if (kind === 'scooter') delete P.pw.balloon;
  popup(info.label, x, y - 30, info.col);
  burst(x, y, 16, [info.col, '#fff'], 260);
  sfx('power');
}

// Seb snaps a Lego brick into place: a step, a bridge, or a save mid-fall.
function build() {
  const P = W.P;
  const feet = Math.floor((P.y + P.h + 1) / T);
  const lead = Math.floor((P.face > 0 ? P.x + P.w : P.x - 1) / T);
  const front = P.face > 0 ? Math.floor((P.x + P.w) / T) + 1 : Math.floor(P.x / T) - 1;
  const free = (c, r) => { const ch = tile(c, r); return ch === ' ' || ch === 'H'; };
  let spot = null;
  if (!P.ground) {
    const c = Math.floor((P.x + P.w / 2) / T);
    const r = Math.floor((P.y + P.h + 20) / T);
    if (free(c, r)) spot = [c, r];
  } else if (free(lead, feet)) spot = [lead, feet];
  else if (free(front, feet)) spot = [front, feet];
  else if (free(front, feet - 1)) spot = [front, feet - 1];
  if (!spot || spot[1] >= ROWS || spot[1] < 0) return;
  const [c, r] = spot;
  W.temps.set(c + ',' + r, { left: 8, prev: tile(c, r), c, r });
  W.level.grid[c][r] = 'T';
  const box = { x: c * T, y: r * T, w: T, h: T };
  for (const f of W.foes) if (!f.dead && overlap(box, f)) bop(f);
  burst(c * T + 24, r * T + 24, 8, ['#e3342f', '#ffcc1f', '#2f7fe3'], 160);
  sfx('build');
}

// Isla whacks a hockey ball along the ground.
function hit() {
  const P = W.P;
  P.swing = 0.28;
  const cx = P.x + P.w / 2;
  W.balls.push({ x: cx + P.face * 14, y: P.y + P.h - 14, w: 12, h: 12, vx: P.face * 620, vy: -130, life: 1.5, ground: false });
  const reach = { x: P.face > 0 ? cx : cx - 64, y: P.y - 6, w: 64, h: P.h + 6 };
  for (const f of W.foes) if (!f.dead && overlap(reach, f)) bop(f);
  sfx('hit');
}

// First solid row in a column, or -1 where the column is an open pit.
function groundRow(c) {
  for (let r = 3; r < ROWS; r++) if (tile(c, r) === '#') return r;
  return -1;
}

function rainbowBridge(left, right, r) {
  let n = 0;
  for (let c = left + 1; c < right; c++) {
    if (tile(c, r) !== ' ' && tile(c, r) !== 'H') continue;
    W.level.grid[c][r] = 'R';
    burst(c * T + 24, r * T, 3, PARTY, 120, 'star');
    n++;
  }
  if (n) { popup('RAINBOW BRIDGE!', ((left + right + 1) / 2) * T, r * T - 110, '#fff'); sfx('rainbow'); }
}

// Nobody loses a life: a balloon lifts the kid back to the edge of the pit
// they fell in, and a second tumble in the same pit bridges it for good.
function rescue() {
  const P = W.P;
  const fc = Math.max(1, Math.min(W.level.w - 2, Math.floor((P.x + P.w / 2) / T)));
  let left = fc, right = fc;
  while (left > 0 && groundRow(left) < 0) left--;
  while (right < W.level.w - 1 && groundRow(right) < 0) right++;
  if (groundRow(fc) < 0 && right - left <= 16) {
    const back = P.safe.c <= fc ? left : right;
    P.safe = { x: (back + 0.5) * T, c: back, r: groundRow(back) };
    P.falls[left] = (P.falls[left] || 0) + 1;
    if (P.falls[left] >= 2) rainbowBridge(left, right, Math.max(groundRow(left), groundRow(right)));
  }
  P.x = P.safe.x - P.w / 2;
  P.y = P.safe.r * T - P.h - 110;
  P.vx = P.vy = 0;
  P.invuln = 2;
  P.rescue = 1.4;
  P.climbing = false;
  P.on = null;
  sfx('rescue');
}

// ── Per-step updates ─────────────────────────────────────────────────
function updatePlayer(dt) {
  const P = W.P;
  const pw = P.pw;
  const fast = pw.carrot || pw.scooter;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) P.face = dir;

  for (const k of Object.keys(pw)) { pw[k] -= dt; if (pw[k] <= 0) { delete pw[k]; sfx('pop'); } }
  P.invuln = Math.max(0, P.invuln - dt);
  P.swing = Math.max(0, P.swing - dt);
  P.cool = Math.max(0, P.cool - dt);
  P.rescue = Math.max(0, P.rescue - dt);
  P.buffer = input.jumpTap ? 0.15 : Math.max(0, P.buffer - dt);
  P.coyote = P.ground ? 0.12 : Math.max(0, P.coyote - dt);

  if (input.actionTap && P.cool <= 0) {
    P.cool = 0.3;
    if (W.who === 'seb') build(); else hit();
  }

  // Climbing: hold jump on a wall to go up, steer with the arrows.
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
  const onWall = tile(Math.floor(cx / T), Math.floor(cy / T)) === 'H';
  if (onWall && input.jump && !pw.balloon) P.climbing = true;
  if (!onWall) P.climbing = false;

  const speed = RUN * (fast ? 1.5 : 1);
  if (P.climbing) {
    const cs = W.who === 'isla' ? 215 : 160;
    P.vx = dir * cs * 0.75;
    P.vy = 0;
    if (input.jump && tile(Math.floor(cx / T), Math.floor((cy - 14) / T)) === 'H') P.vy = -cs;
    P.buffer = 0;
  } else {
    const accel = P.ground ? 2600 : 1700;
    const target = dir * speed;
    if (P.vx < target) P.vx = Math.min(target, P.vx + accel * dt);
    else if (P.vx > target) P.vx = Math.max(target, P.vx - accel * dt);

    if (P.buffer > 0 && P.coyote > 0 && !pw.balloon) {
      P.vy = -JUMP * (pw.banana ? 1.28 : 1);
      P.buffer = 0; P.coyote = 0; P.noCut = false; P.on = null;
      sfx('jump');
    }
    if (pw.balloon) {
      const want = input.jump ? -230 : 100;
      P.vy += Math.sign(want - P.vy) * Math.min(Math.abs(want - P.vy), 900 * dt);
    } else {
      if (!input.jump && P.vy < -320 && !P.noCut) P.vy = -320;
      P.vy = Math.min(1100, P.vy + GRAV * dt);
      if (P.rescue > 0) P.vy = Math.min(P.vy, 130);
    }
    if (P.vy >= 0) P.noCut = false;
  }

  // Ride moving platforms.
  if (P.on) P.x += P.on.dx;
  const prevBottom = P.y + P.h;
  moveBody(P, dt);
  P.on = null;
  if (P.vy >= 0) {
    for (const m of W.movers) {
      const b = P.y + P.h;
      if (P.x + P.w > m.x && P.x < m.x + m.w && prevBottom <= m.y + 10 && b >= m.y && b <= m.y + 30) {
        P.y = m.y - P.h; P.vy = 0; P.ground = true; P.on = m;
      }
    }
    for (const tr of W.tramps) {
      const b = P.y + P.h;
      if (cx > tr.x - 6 && cx < tr.x + T + 6 && b >= tr.y + 18 && b <= tr.y + 48 && !P.climbing) {
        P.vy = -1150; P.noCut = true; P.ground = false; tr.squash = 1;
        sfx('boing');
      }
    }
  }

  // Remember the last proper ground we stood on, for rescues.
  if (P.ground && !P.on) {
    const c = Math.floor((P.x + P.w / 2) / T), r = Math.floor((P.y + P.h + 2) / T);
    if (tile(c, r) === '#') P.safe = { x: (c + 0.5) * T, c, r };
  }
  if (P.y > ROWS * T + 80) rescue();

  // Baddies
  for (const f of W.foes) {
    if (f.dead || !overlap(P, f)) continue;
    if (P.vy > 60 && prevBottom <= f.y + f.h * 0.65) {
      bop(f);
      P.vy = input.jump ? -760 : -520;
      P.noCut = true;
    } else if (pw.broccoli || pw.scooter) bop(f);
    else bump(f);
  }

  // Collectables
  const px = P.x + P.w / 2, py = P.y + P.h / 2;
  for (const it of W.items) {
    if (it.got) continue;
    const dx = px - it.x, dy = py - it.y;
    const d = Math.hypot(dx, dy);
    if (it.type === 'star' && pw.magnet && d < 200 && d > 1) {
      it.x += (dx / d) * 560 * dt;
      it.y += (dy / d) * 560 * dt;
    }
    if (d > (it.type === 'star' ? 34 : 40)) continue;
    it.got = true;
    if (it.type === 'star') { W.stars++; burst(it.x, it.y, 4, SPARK, 120); sfx('star'); }
    else if (it.type === 'power') grant(it.kind, it.x, it.y);
    else if (it.type === 'gold') {
      W.gold++; W.stageGold++;
      popup(W.who === 'seb' ? 'GOLDEN BRICK!' : 'GOLD MEDAL!', it.x, it.y - 30, '#ffd23c');
      burst(it.x, it.y, 22, SPARK, 300, 'star');
      sfx('gold');
    } else {
      W.choc++; W.stars += 10;
      popup('SECRET CHOCOLATE! +10', it.x, it.y - 30, '#ffb5e0');
      burst(it.x, it.y, 22, PARTY, 300, 'star');
      sfx('gold');
    }
  }
  for (const cp of W.checkpoints) {
    if (!cp.on && Math.abs(px - cp.x) < 30) {
      cp.on = true;
      W.stars += 3;
      popup('+3', cp.x, G * T - 130, '#7be07b');
      burst(cp.x, G * T - 90, 14, PARTY, 240, 'star');
      sfx('check');
    }
  }

  // Sparkly trails
  if (fast && Math.abs(P.vx) > 100 && Math.random() < 0.5) {
    W.parts.push({ x: px - P.face * 14, y: P.y + P.h - 4 - Math.random() * 30, vx: -P.face * 60, vy: 0, life: 0.35, max: 0.35, kind: 'dot', col: pw.scooter ? '#22c1c3' : '#ff8a2a', size: 5, spin: 0 });
  }

  // Finish line
  if (W.finish && px >= W.finish.x && !W.finish.reached) {
    W.finish.reached = true;
    W.mode = W.level.last ? 'win' : 'clear';
    W.clearTimer = 0;
    P.pw = {};
    burst(px, P.y, 50, PARTY, 420, 'conf');
    sfx(W.level.last ? 'bell' : 'win');
  }
}

function updateFoes(dt) {
  for (const f of W.foes) {
    if (f.dead) { f.dead += dt; continue; }
    if (Math.abs(f.x - W.P.x) > 1100) continue;
    if (f.kind === 'spider') {
      f.y = f.y0 - 62 + Math.sin(W.t * 1.7 + f.ph) * 72;
    } else if (f.kind === 'pigeon') {
      f.x += f.vx * dt;
      if (Math.abs(f.x + f.w / 2 - f.x0) > 2.5 * T) { f.vx = -f.vx; f.x += f.vx * dt * 2; }
      f.y = f.y0 + Math.sin(W.t * 3 + f.ph) * 12;
      f.face = Math.sign(f.vx);
    } else {
      const sp = Math.abs(f.vx) || FOE_SPEED[f.kind];
      let dir = f.face;
      if (f.kind === 'slime') {
        f.hop -= dt;
        if (f.ground && f.hop <= 0) { f.vy = -430; f.hop = 1.5; }
        f.vx = f.ground ? 0 : dir * 60;
      } else f.vx = dir * sp;
      f.vy = Math.min(1000, f.vy + GRAV * dt);
      const keep = f.kind === 'slime' ? 60 : sp;
      moveBody(f, dt);
      // Turn round at walls and ledges so nobody wanders into a pit.
      const aheadC = Math.floor((f.x + f.w / 2 + dir * (f.w / 2 + 4)) / T);
      const floorR = Math.floor((f.y + f.h + 2) / T);
      const ch = tile(aheadC, floorR);
      if (f.hitWall || (f.ground && !solid(ch) && !oneway(ch)) || Math.abs(f.x + f.w / 2 - f.x0) > 4 * T) {
        f.face = f.x + f.w / 2 > f.x0 && !f.hitWall ? -1 : f.hitWall ? -dir : 1;
        if (f.face === dir && !f.hitWall) f.face = -dir;
      }
      if (f.kind !== 'slime') f.vx = f.face * keep;
    }
  }
  W.foes = W.foes.filter((f) => f.dead < 0.45);
}

function updateMisc(dt) {
  const P = W.P;
  for (const m of W.movers) {
    const before = m.x;
    if (m.wait > 0) m.wait -= dt;
    else {
      m.x += m.dir * 95 * dt;
      if (m.x >= m.x1) { m.x = m.x1; m.dir = -1; m.wait = 1.1; }
      if (m.x <= m.x0) { m.x = m.x0; m.dir = 1; m.wait = 1.1; }
    }
    m.dx = m.x - before;
  }
  for (const tr of W.tramps) tr.squash = Math.max(0, tr.squash - dt * 4);

  for (const [key, tp] of W.temps) {
    tp.left -= dt;
    if (tp.left <= 0) {
      W.level.grid[tp.c][tp.r] = tp.prev;
      burst(tp.c * T + 24, tp.r * T + 24, 6, ['#e3342f', '#ffcc1f', '#2f7fe3'], 140);
      W.temps.delete(key);
    }
  }

  for (const b of W.balls) {
    b.life -= dt;
    b.vy += 900 * dt;
    const vy = b.vy;
    moveBody(b, dt);
    if (b.ground) b.vy = -Math.abs(vy) * 0.5;
    if (b.hitWall) b.life = 0;
    for (const f of W.foes) if (!f.dead && overlap(b, f)) { bop(f); b.life = 0; }
    for (const g of W.goals_) {
      if (!g.scored && Math.abs(b.x - g.x) < 26 && b.y > G * T - 70) {
        g.scored = true; b.life = 0;
        W.goals++; W.stars += 10;
        popup('GOAL! +10', g.x, G * T - 110, '#ffd23c');
        burst(g.x, G * T - 40, 30, PARTY, 360, 'conf');
        sfx('goal');
      }
    }
  }
  W.balls = W.balls.filter((b) => b.life > 0);

  for (const s of W.loose) {
    s.life -= dt;
    s.vy += 1400 * dt;
    const vy = s.vy;
    moveBody(s, dt);
    if (s.ground) { s.vy = -Math.abs(vy) * 0.55; s.vx *= 0.8; }
    if (s.life < 4.4 && overlap(P, s)) { s.life = 0; W.stars++; sfx('star'); }
  }
  W.loose = W.loose.filter((s) => s.life > 0 && s.y < ROWS * T + 100);
}

function updateEffects(dt) {
  for (const p of W.parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'conf' ? 300 : 500) * dt;
  }
  W.parts = W.parts.filter((p) => p.life > 0);
  for (const p of W.popups) { p.life -= dt; p.y -= 34 * dt; }
  W.popups = W.popups.filter((p) => p.life > 0);
}

function updateCamera(dt, VW, VH) {
  const P = W.P, L = W.level;
  const tx = P.x + P.w / 2 - VW * 0.4 + P.face * 40;
  const maxX = Math.max(0, L.w * T - VW);
  W.cam.x += (Math.max(0, Math.min(maxX, tx)) - W.cam.x) * Math.min(1, dt * 5);
  const base = (G + 2.5) * T - VH;
  const ty = Math.min(base, P.y + P.h / 2 - VH * 0.5);
  W.cam.y += (Math.max(0, ty) - W.cam.y) * Math.min(1, dt * 4);
}

// One fixed simulation step.
export function step(dt, VW, VH) {
  W.t += dt;
  if (W.mode === 'play') {
    W.runTime += dt;
    W.banner = Math.max(0, W.banner - dt);
    updateMisc(dt);
    updatePlayer(dt);
    updateFoes(dt);
  } else if (W.mode === 'clear' || W.mode === 'win') {
    // Coast to a stop and celebrate, then hand over to the UI.
    const P = W.P;
    P.vx *= 0.9;
    P.vy = Math.min(1100, P.vy + GRAV * dt);
    moveBody(P, dt);
    if (Math.random() < 0.3) burst(W.finish.x + (Math.random() - 0.5) * 300, P.y - 150, 2, PARTY, 160, 'conf');
    const before = W.clearTimer;
    W.clearTimer += dt;
    if (before < 2 && W.clearTimer >= 2 && W.onClear) W.onClear();
  }
  if (W.mode !== 'title' && W.mode !== 'paused') {
    updateEffects(dt);
    updateCamera(dt, VW, VH);
  }
  input.jumpTap = false;
  input.actionTap = false;
}

export function clockText() {
  // 8:00 at the front door; ten seconds of play is one minute on the clock.
  const mins = Math.floor(W.runTime / 10);
  return `8:${String(Math.min(59, mins)).padStart(2, '0')}`;
}

export function stageNames() {
  return ROUTES[W.who].stages.map((_, i) => buildStage(W.who, i).name);
}
