// Level building for School Run 2.
// Each stage is assembled from small hand-tuned chunks so the two routes
// (Seb -> Clifton High, Isla -> BGS) share a toolbox but play differently.
//
// Tiles:
//   ' ' air      '#' ground        'L' solid Lego brick
//   'l' Lego platform (jump up through it)      'H' climbing wall
//   'T' brick built by Seb (temporary)          'R' rainbow helper bridge

export const T = 48;      // tile size in world units
export const ROWS = 16;   // level height in tiles
export const G = 12;      // row of the ground surface

function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}

class Builder {
  constructor(easy, seed) {
    this.easy = easy;
    this.cols = [];
    this.ents = [];
    this.x = 0;
    this.rand = rng(seed);
  }

  col(x) {
    while (this.cols.length <= x) this.cols.push(new Array(ROWS).fill(' '));
    return this.cols[x];
  }
  set(x, r, ch) {
    if (x < 0 || r < 0 || r >= ROWS) return;
    this.col(x)[r] = ch;
  }
  e(type, c, r, props = {}) {
    this.ents.push({ type, c, r, ...props });
  }

  // ── Primitive terrain ──────────────────────────────────────────────
  ground(n, h = 0) {
    for (let i = 0; i < n; i++) {
      for (let r = G - h; r < ROWS; r++) this.set(this.x + i, r, '#');
    }
    this.x += n;
  }
  pit(n) {
    for (let i = 0; i < n; i++) this.col(this.x + i);
    this.x += n;
  }
  plat(c, r, len, ch = 'l') {
    for (let i = 0; i < len; i++) this.set(c + i, r, ch);
  }

  // ── Things to collect / meet ───────────────────────────────────────
  stars(c, r, n, dc = 1, dr = 0) {
    for (let i = 0; i < n; i++) this.e('star', c + i * dc, r + i * dr);
  }
  arc(c, r, n, w, h) {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0.5 : i / (n - 1);
      this.e('star', c + k * w, r - Math.sin(Math.PI * k) * h);
    }
  }
  power(kind, c, r = G - 3) { this.e('power', c, r, { kind }); }
  gold(c, r) { this.e('gold', c, r); }
  choc(c, r) { this.e('choc', c, r); }
  tramp(c) { this.e('tramp', c, G - 1); }
  cp(c) { this.e('checkpoint', c, G - 1); }
  goal(c) { this.e('goal', c, G - 1); }
  sign(icon, c) { this.e('sign', c, G - 1, { icon }); }
  foe(kind, c, r) {
    if (r === undefined) r = kind === 'pigeon' ? G - 2.6 : kind === 'spider' ? G - 3 : G - 1;
    this.e('foe', c, r, { kind });
  }
  deco(kind, c, r = G - 1) { this.e('deco', c, r, { kind }); }

  // ── Chunks ─────────────────────────────────────────────────────────
  // Flat stretch with a line of stars, optional baddies and street furniture.
  run(n, { stars = true, foes = [], deco = true } = {}) {
    const x = this.x;
    this.ground(n);
    if (stars) this.stars(x + 1, G - 2, Math.floor((n - 1) / 2), 2);
    for (const [kind, o] of foes) this.foe(kind, x + o);
    if (deco && n >= 5) {
      const count = 1 + Math.floor(n / 9);
      for (let i = 0; i < count; i++) {
        this.deco('street', x + 1 + Math.floor(this.rand() * (n - 2)));
      }
    }
  }
  // A hole to jump. Easy mode keeps every hole to two tiles.
  gap(w) {
    if (this.easy) w = Math.min(w, 2);
    this.arc(this.x - 1, G - 2.2, w + 2, w + 1, 1.6);
    this.pit(w);
  }
  // Raised ground with stars along the top.
  hill(n, h) {
    this.stars(this.x + 0.5, G - h - 2, Math.max(1, n - 1));
    this.ground(n, h);
  }
  // Steps up to a plateau and back down.
  mound(steps, top, w = 2) {
    for (let i = 1; i <= steps; i++) this.ground(w, i);
    const x = this.x;
    this.ground(top, steps + 1);
    for (let i = steps; i >= 1; i--) this.ground(w, i);
    return x;
  }
  // Stepping-stone pillars across a pit.
  pillars(heights, gapW = 2) {
    if (this.easy) gapW = Math.min(gapW, 2);
    this.pit(gapW);
    for (const h of heights) {
      this.e('star', this.x + 0.5, G - h - 2);
      this.ground(2, h);
      this.pit(gapW);
    }
  }
  // Climbing wall up to a plateau. Hold jump to climb. `base` is the height
  // of the ground the wall starts from, so walls can be stacked.
  wall(h, len, base = 0) {
    const x = this.x;
    this.ground(2, base);
    for (let r = G - base - h - 1; r <= G - base - 1; r++) {
      this.set(x, r, 'H');
      this.set(x + 1, r, 'H');
    }
    this.stars(x + 0.5, G - base - 2, Math.max(1, h - 1), 0, -1);
    const top = this.x;
    this.ground(len, base + h);
    this.stars(top + 1, G - base - h - 2, Math.floor(len / 2), 2);
    return top;
  }
  // Traverse wall: climb sideways over a pit.
  traverse(w) {
    const x = this.x;
    this.pit(w);
    for (let c = x - 1; c <= x + w; c++) {
      for (let r = G - 4; r <= G - 2; r++) this.set(c, r, 'H');
    }
    this.stars(x, G - 3, w, 1);
  }
  // A ride across a wide pit.
  mover(w, skin) {
    if (this.easy) w = Math.min(w, 6);
    const x = this.x;
    this.e('mover', x, G, { span: w, skin });
    this.stars(x + 1, G - 2.5, w - 1, 1);
    this.pit(w);
  }
  // Trampoline up to a high platform with a treat on it.
  bounce(treat) {
    const x = this.x;
    this.ground(9);
    this.tramp(x + 2);
    this.plat(x + 4, G - 5, 4);
    this.stars(x + 2, G - 4, 3, 0, -1);
    treat(x + 5.5, G - 6.2);
    this.stars(x + 4, G - 6, 4);
  }
  // Floating Lego shelves over a flat run.
  shelves(n, treat) {
    const x = this.x;
    this.run(n, { stars: false });
    this.plat(x + 1, G - 3, 3);
    this.stars(x + 1, G - 4, 3);
    if (n >= 9) {
      this.plat(x + 5, G - 5, 3);
      this.stars(x + 5, G - 6, 3);
      if (treat) treat(x + 6, G - 6.4);
    } else if (treat) {
      treat(x + 2, G - 4.4);
    }
  }
  // Solid Lego staircase with a reward on top.
  legoSteps(steps, treat) {
    const x = this.x;
    const n = steps * 2 + 2;
    this.ground(n);
    for (let i = 0; i < steps; i++) {
      for (let k = 0; k <= i; k++) {
        this.set(x + 1 + i, G - 1 - k, 'L');
        this.set(x + n - 2 - i, G - 1 - k, 'L');
      }
    }
    this.stars(x + 1, G - 2.4, steps, 1, -1);
    if (treat) treat(x + n / 2 - 0.5, G - steps - 2.2);
  }
  finish(school) {
    const x = this.x;
    this.ground(22);
    this.stars(x + 1, G - 2, 4, 2);
    this.e('finish', x + 10, G - 1, { school });
    this.endX = (x + 10.5) * T;
  }
  start(home) {
    this.ground(8);
    if (home) this.deco(home, 2);
  }

  done(name, theme, extra = {}) {
    const w = this.cols.length;
    return {
      name, theme, ...extra,
      w, grid: this.cols, ents: this.ents,
      endX: this.endX,
      spawn: { x: 4.5 * T, y: G * T },
    };
  }
}

// Shorthand treat droppers.
const pow = (b, kind) => (c, r) => b.power(kind, c, r);
const gold = (b) => (c, r) => b.gold(c, r);
const choc = (b) => (c, r) => b.choc(c, r);

// ── Stages ───────────────────────────────────────────────────────────
// Redland: a gentle start that teaches jumping, bopping and climbing.
function redland(b, who) {
  b.start('home');
  b.sign('jump', b.x + 1);
  b.run(8);
  b.hill(4, 1);
  b.run(4);
  b.gap(2);
  b.run(10, { foes: [['zombie', 6]] });
  b.sign('stomp', b.x - 9);
  b.power('carrot', b.x - 2, G - 3);
  b.run(8);
  b.legoSteps(3, gold(b));
  b.cp(b.x + 1);
  b.sign('action', b.x + 3);
  b.run(12, { foes: [['slime', 8]] });
  if (who === 'isla') b.goal(b.x - 1);
  b.gap(2);
  b.shelves(10, pow(b, 'magnet'));
  b.sign('climb', b.x);
  b.run(3, { stars: false, deco: false });
  let top = b.wall(3, 8);
  b.gold(top + 6, G - 5.4);
  b.run(8, { foes: [['creeper', 5]] });
  b.bounce(pow(b, 'balloon'));
  b.run(4);
  b.pillars([0, 1, 0]);
  b.cp(b.x + 1);
  b.run(12, { foes: [['zombie', 5], ['slime', 9]] });
  b.power('blueberry', b.x - 9, G - 3);
  b.gap(3);
  b.run(6);
  b.legoSteps(4, gold(b));
  b.choc(b.x - 2.3, G - 8.1);
  b.run(8);
  b.finish(null);
  return b.done('Redland', 'redland');
}

// Whiteladies Road: shops, buses to ride and pigeons to dodge.
function whiteladies(b, who) {
  b.start();
  b.run(8, { foes: [['pigeon', 6]] });
  b.shelves(10, pow(b, 'scooter'));
  b.run(14, { foes: [['zombie', 4], ['creeper', 9], ['zombie', 12]] });
  b.gap(2);
  b.run(5);
  b.mover(7, 'bus');
  b.run(6);
  b.cp(b.x - 4);
  let top = b.mound(2, 5);
  b.gold(top + 2, G - 6.2);
  b.foe('slime', top + 3, G - 4);
  b.run(8, { foes: [['pigeon', 4]] });
  if (who === 'isla') b.goal(b.x - 1);
  b.pillars([1, 2, 1], 2);
  b.run(6);
  b.power('banana', b.x - 3, G - 3);
  b.bounce(gold(b));
  b.run(10, { foes: [['skeleton', 4], ['spider', 8]] });
  b.cp(b.x - 1);
  b.gap(3);
  b.run(5);
  b.mover(8, 'bus');
  b.run(6, { foes: [['creeper', 4]] });
  top = b.wall(4, 7);
  b.power('broccoli', top + 3, G - 6.4);
  b.choc(top + 6, G - 8.6);
  b.run(12, { foes: [['zombie', 3], ['zombie', 6], ['skeleton', 9]] });
  b.legoSteps(3, gold(b));
  b.run(6);
  b.finish(null);
  return b.done('Whiteladies Road', 'whiteladies');
}

// The Downs: wide open green, trampolines and balloon rides.
function downs(b) {
  b.start();
  b.run(8, { foes: [['slime', 6]] });
  b.bounce(pow(b, 'balloon'));
  b.gap(2);
  b.pillars([0, 0, 1, 0]);
  b.run(10, { foes: [['creeper', 4], ['pigeon', 8]] });
  b.cp(b.x - 1);
  b.mover(7, 'balloon');
  b.hill(6, 2);
  b.gold(b.x - 3, G - 5.6);
  b.run(10, { foes: [['spider', 3], ['spider', 7]] });
  b.power('magnet', b.x - 5, G - 3);
  b.shelves(10, gold(b));
  b.gap(2);
  let top = b.wall(3, 6);
  b.foe('slime', top + 3, G - 4);
  b.pit(2);
  b.arc(b.x - 3, G - 5, 4, 3, 1);
  b.ground(6, 3);
  b.power('carrot', b.x - 3, G - 6);
  b.run(10, { foes: [['zombie', 4], ['skeleton', 8]] });
  b.cp(b.x - 1);
  b.bounce(gold(b));
  b.run(6, { foes: [['pigeon', 3]] });
  b.mover(8, 'balloon');
  b.run(8);
  b.legoSteps(4, choc(b));
  b.run(8, { foes: [['creeper', 3], ['slime', 6]] });
  b.finish(null);
  return b.done('The Downs', 'downs');
}

// Suspension Bridge: lots of gaps high above the river.
function bridge(b) {
  b.start();
  b.run(6);
  b.gap(2);
  b.run(5, { foes: [['pigeon', 3]] });
  b.gap(2);
  b.run(6);
  b.power('blueberry', b.x - 3, G - 3);
  b.pillars([0, 1, 1, 0]);
  b.run(8, { foes: [['skeleton', 5]] });
  b.cp(b.x - 1);
  b.mover(8, 'balloon');
  b.run(5);
  b.shelves(10, gold(b));
  b.gap(3);
  b.run(4);
  b.gap(2);
  b.run(8, { foes: [['creeper', 3], ['pigeon', 6]] });
  b.power('scooter', b.x - 6, G - 3);
  b.run(10, { foes: [['zombie', 3], ['zombie', 6], ['slime', 8]] });
  b.gap(2);
  b.bounce(gold(b));
  b.cp(b.x - 1);
  b.pillars([1, 2, 3, 2, 1], 2);
  b.choc(b.x - 11.5, G - 6.5);
  b.run(8, { foes: [['spider', 3], ['spider', 6]] });
  b.mover(7, 'balloon');
  b.run(6);
  b.power('banana', b.x - 3, G - 3);
  b.legoSteps(4, gold(b));
  b.run(6, { foes: [['pigeon', 3]] });
  b.finish(null);
  return b.done('Suspension Bridge', 'bridge');
}

// Clifton High: the last dash to Seb's school gate.
function cliftonHigh(b) {
  b.start();
  b.run(8, { foes: [['zombie', 5]] });
  b.legoSteps(3, pow(b, 'broccoli'));
  b.run(12, { foes: [['creeper', 3], ['skeleton', 6], ['zombie', 9]] });
  b.gap(2);
  b.pillars([1, 1, 0]);
  b.run(6);
  b.cp(b.x - 1);
  let top = b.wall(4, 8);
  b.gold(top + 4, G - 6.4);
  b.foe('slime', top + 6, G - 5);
  b.run(6);
  b.mover(7, 'lego');
  b.run(8, { foes: [['pigeon', 3], ['pigeon', 6]] });
  b.power('magnet', b.x - 4, G - 3);
  b.shelves(10, gold(b));
  b.gap(3);
  b.bounce(pow(b, 'balloon'));
  b.run(6);
  b.cp(b.x - 1);
  b.pillars([0, 1, 2, 1, 0]);
  b.run(10, { foes: [['spider', 3], ['creeper', 7]] });
  b.power('scooter', b.x - 8, G - 3);
  b.run(12, { foes: [['zombie', 3], ['slime', 6], ['skeleton', 9]] });
  b.legoSteps(5, gold(b));
  b.choc(b.x - 3.3, G - 9.1);
  b.run(8);
  b.finish('clifton');
  return b.done('Clifton High', 'clifton', { last: true });
}

// Cotham Hill: steep and full of climbing walls.
function cotham(b) {
  b.start();
  b.run(6);
  let top = b.wall(3, 6);
  b.foe('slime', top + 4, G - 4);
  b.pit(2);
  b.arc(b.x - 3, G - 5, 4, 3, 1);
  top = b.wall(3, 7, 3);
  b.gold(top + 5, G - 8.4);
  b.run(8, { foes: [['zombie', 5]] });
  b.power('banana', b.x - 6, G - 3);
  b.gap(3);
  b.run(6);
  b.cp(b.x - 1);
  b.goal(b.x + 7);
  b.run(9, { foes: [['creeper', 4]] });
  b.traverse(5);
  b.run(8, { foes: [['pigeon', 4]] });
  b.pillars([1, 2, 1], 3);
  b.run(5);
  b.power('magnet', b.x - 3, G - 3);
  top = b.wall(5, 7);
  b.gold(top + 3, G - 7.4);
  b.foe('skeleton', top + 5, G - 6);
  b.run(10, { foes: [['spider', 3], ['spider', 7]] });
  b.cp(b.x - 1);
  b.bounce(pow(b, 'broccoli'));
  b.traverse(6);
  b.run(8, { foes: [['zombie', 3], ['slime', 6]] });
  b.shelves(10, gold(b));
  b.gap(3);
  b.run(4);
  top = b.wall(6, 5);
  b.choc(top + 2.5, G - 8.4);
  b.run(8, { foes: [['creeper', 4]] });
  b.finish(null);
  return b.done('Cotham Hill', 'cotham');
}

// The Triangle: busy streets under the Wills tower.
function triangle(b) {
  b.start();
  b.run(8, { foes: [['pigeon', 4], ['zombie', 6]] });
  b.goal(b.x + 9);
  b.run(10, { foes: [['skeleton', 5]] });
  b.mover(8, 'bus');
  b.run(5);
  b.power('scooter', b.x - 3, G - 3);
  b.run(14, { foes: [['zombie', 4], ['creeper', 8], ['zombie', 11]] });
  b.gap(3);
  b.pillars([1, 2, 2, 1], 3);
  b.run(6);
  b.cp(b.x - 1);
  let top = b.wall(5, 6);
  b.gold(top + 3, G - 7.4);
  b.pit(3);
  b.arc(b.x - 4, G - 7, 5, 4, 1);
  b.ground(5, 5);
  b.power('balloon', b.x - 3, G - 7.4);
  b.run(10, { foes: [['spider', 3], ['pigeon', 7]] });
  b.traverse(6);
  b.run(6, { foes: [['slime', 3]] });
  b.bounce(gold(b));
  b.cp(b.x - 1);
  b.mover(9, 'bus');
  b.run(10, { foes: [['creeper', 3], ['skeleton', 7]] });
  b.goal(b.x - 1);
  b.gap(3);
  b.shelves(10, pow(b, 'blueberry'));
  b.pillars([0, 2, 0, 2], 3);
  b.run(6);
  b.legoSteps(5, gold(b));
  b.choc(b.x - 3.3, G - 9.1);
  b.run(8, { foes: [['pigeon', 4]] });
  b.finish(null);
  return b.done('The Triangle', 'triangle');
}

// BGS: Isla's final stretch, across the hockey pitch to the school gate.
function bgs(b) {
  b.start();
  b.run(8, { foes: [['creeper', 5]] });
  let top = b.wall(4, 6);
  b.power('carrot', top + 3, G - 6.4);
  b.gap(3);
  b.run(10, { foes: [['zombie', 3], ['skeleton', 7]] });
  b.goal(b.x - 1);
  b.traverse(6);
  b.run(6);
  b.cp(b.x - 1);
  b.pillars([1, 2, 3, 2, 1], 3);
  b.gold(b.x - 14.5, G - 5.8);
  b.run(8, { foes: [['pigeon', 3], ['pigeon', 6]] });
  b.mover(9, 'lego');
  b.run(5);
  b.power('broccoli', b.x - 3, G - 3);
  b.run(14, { foes: [['zombie', 3], ['creeper', 6], ['slime', 9], ['zombie', 12]] });
  top = b.wall(6, 6);
  b.gold(top + 3, G - 8.4);
  b.foe('slime', top + 4, G - 7);
  b.run(6);
  b.cp(b.x - 1);
  b.bounce(pow(b, 'magnet'));
  b.gap(3);
  b.run(5);
  b.traverse(7);
  b.run(10, { foes: [['spider', 3], ['spider', 6], ['skeleton', 8]] });
  b.power('banana', b.x - 2, G - 3);
  b.legoSteps(5, gold(b));
  b.choc(b.x - 3.3, G - 9.1);
  // The hockey pitch: three goals in a row.
  b.run(8);
  b.goal(b.x + 5);
  b.run(7, { foes: [['creeper', 3]], deco: false });
  b.goal(b.x + 5);
  b.run(7, { foes: [['zombie', 3]], deco: false });
  b.goal(b.x + 5);
  b.run(8, { deco: false });
  b.finish('bgs');
  return b.done('BGS', 'bgs', { last: true });
}

export const ROUTES = {
  seb: {
    school: 'Clifton High',
    stages: [redland, whiteladies, downs, bridge, cliftonHigh],
  },
  isla: {
    school: 'BGS',
    stages: [redland, cotham, whiteladies, triangle, bgs],
  },
};

export function buildStage(who, index) {
  const b = new Builder(who === 'seb', 1000 + index * 77 + (who === 'seb' ? 0 : 5));
  return ROUTES[who].stages[index](b, who);
}
