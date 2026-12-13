// Glow Sketch — trace-me pictures and stickers.
// Every shape lives in a 100x100 box and uses absolute M/L/C/Q/Z commands
// only, so the helpers below can transform the coordinate pairs directly.

const r2 = (n) => Math.round(n * 100) / 100;

export function mapPts(d, fn) {
  return d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, x, y) => {
    const [a, b] = fn(+x, +y);
    return `${r2(a)} ${r2(b)}`;
  });
}

export const mirrorX = (d) => mapPts(d, (x, y) => [100 - x, y]);

export function rotate(d, deg, cx = 50, cy = 50) {
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return mapPts(d, (x, y) => [
    cx + (x - cx) * c - (y - cy) * s,
    cy + (x - cx) * s + (y - cy) * c,
  ]);
}

export function ellipse(cx, cy, rx, ry) {
  const k = 0.5523;
  const p = (x, y) => `${r2(x)} ${r2(y)}`;
  return (
    `M${p(cx + rx, cy)} ` +
    `C${p(cx + rx, cy + ry * k)} ${p(cx + rx * k, cy + ry)} ${p(cx, cy + ry)} ` +
    `C${p(cx - rx * k, cy + ry)} ${p(cx - rx, cy + ry * k)} ${p(cx - rx, cy)} ` +
    `C${p(cx - rx, cy - ry * k)} ${p(cx - rx * k, cy - ry)} ${p(cx, cy - ry)} ` +
    `C${p(cx + rx * k, cy - ry)} ${p(cx + rx, cy - ry * k)} ${p(cx + rx, cy)} Z`
  );
}

export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

// Circular arc from angle a0 to a1 (degrees, 0 = east, clockwise on screen).
export function arc(cx, cy, r, a0, a1, move = true) {
  const segs = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90));
  const step = ((a1 - a0) / segs) * (Math.PI / 180);
  const k = (4 / 3) * Math.tan(step / 4);
  let a = (a0 * Math.PI) / 180;
  const pt = (t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  let [x, y] = pt(a);
  let d = move ? `M${r2(x)} ${r2(y)}` : `L${r2(x)} ${r2(y)}`;
  for (let i = 0; i < segs; i++) {
    const b = a + step;
    const [x2, y2] = pt(b);
    const c1 = [x - k * r * Math.sin(a), y + k * r * Math.cos(a)];
    const c2 = [x2 + k * r * Math.sin(b), y2 - k * r * Math.cos(b)];
    d += ` C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(x2)} ${r2(y2)}`;
    a = b;
    x = x2;
    y = y2;
  }
  return d;
}

const both = (d) => `${d} ${mirrorX(d)}`;

// ---------------------------------------------------------------- pictures

// One heart-shaped leaf pointing up from the centre; four of them, turned
// 45 degrees, make the clover with the stem dropping between two leaves.
const cloverLeaf = 'M50 50 C 41 46, 31 37, 32 27 C 33 17, 46 16, 50 27 C 54 16, 67 17, 68 27 C 69 37, 59 46, 50 50';
const cloverLeaves = (dy) =>
  [45, 135, 225, 315].map((a) => mapPts(rotate(cloverLeaf, a, 50, 50), (x, y) => [x, y + dy]));

const petal = 'M50 30 C 42 24, 43 13, 50 13 C 57 13, 58 24, 50 30';

const sunRays = Array.from({ length: 8 }, (_, i) => {
  const t = (i * 45 * Math.PI) / 180;
  return `M${r2(50 + 25 * Math.cos(t))} ${r2(50 + 25 * Math.sin(t))} L${r2(50 + 38 * Math.cos(t))} ${r2(50 + 38 * Math.sin(t))}`;
}).join(' ');

export const PICTURES = [
  {
    id: 'heart',
    name: 'Heart',
    steps: [
      'M50 86 C 24 66, 8 50, 10 32 C 12 16, 38 10, 50 30',
      'M50 30 C 62 10, 88 16, 90 32 C 92 50, 76 66, 50 86',
    ],
  },
  {
    id: 'star',
    name: 'Star',
    steps: [
      'M50 8 L61 38 L94 38 L67 57 L77 89',
      'M77 89 L50 70 L23 89 L33 57 L6 38 L39 38 L50 8',
    ],
  },
  {
    id: 'clover',
    name: 'Lucky clover',
    steps: [...cloverLeaves(-6), 'M50 44 C 52 60, 50 78, 40 96'],
  },
  {
    id: 'mouse',
    name: 'Sparky mouse',
    steps: [
      'M22 54 C 20 34, 34 26, 50 26 C 66 26, 80 34, 78 54 C 77 74, 64 82, 50 82 C 36 82, 23 74, 22 54',
      'M28 36 L12 6 L42 28 M72 36 L88 6 L58 28',
      both('M17.6 16.5 C 19 14.5, 20.5 14, 22.5 13.7'),
      `${circle(39, 48, 4.5)} ${circle(61, 48, 4.5)}`,
      `${circle(30, 64, 6)} ${circle(70, 64, 6)}`,
      'M47 57 L53 57 M41 64 C 44 72, 56 72, 59 64',
    ],
  },
  {
    id: 'cat',
    name: 'Cat',
    steps: [
      ellipse(50, 56, 31, 27),
      'M25 41 L24 12 L45 31 M75 41 L76 12 L55 31',
      `${ellipse(39, 52, 4, 6)} ${ellipse(61, 52, 4, 6)}`,
      'M46 62 L54 62 L50 67 Z M50 67 C 49 73, 43 74, 41 70 M50 67 C 51 73, 57 74, 59 70',
      both('M30 62 L8 57 M30 67 L8 69'),
    ],
  },
  {
    id: 'bunny',
    name: 'Bunny',
    steps: [
      ellipse(50, 66, 24, 21),
      both('M41 47 C 30 32, 29 6, 37 6 C 45 6, 48 28, 46 46'),
      `${circle(41, 62, 3)} ${circle(59, 62, 3)}`,
      'M47 70 L53 70 L50 73 Z M50 73 L50 77 C 48 80, 45 80, 44 78 M50 77 C 52 80, 55 80, 56 78',
    ],
  },
  {
    id: 'fish',
    name: 'Fish',
    steps: [
      'M14 50 C 28 26, 62 26, 74 50 C 62 74, 28 74, 14 50',
      'M74 50 L92 32 L87 50 L92 68 Z',
      `${circle(28, 46, 3)} M38 38 C 44 45, 44 55, 38 62`,
      'M46 32 L54 20 L62 33 M50 68 L56 78 L62 67',
      `${circle(8, 34, 3)} ${circle(5, 22, 2)}`,
    ],
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    steps: [
      ellipse(50, 54, 3.5, 20),
      both('M48 46 C 38 22, 10 16, 10 34 C 10 50, 32 54, 48 52'),
      both('M48 56 C 30 56, 16 68, 22 80 C 28 92, 44 80, 48 64'),
      both('M49 35 C 46 26, 42 22, 37 20'),
      `${circle(28, 36, 5)} ${circle(72, 36, 5)} ${circle(32, 72, 3.5)} ${circle(68, 72, 3.5)}`,
    ],
  },
  {
    id: 'rocket',
    name: 'Rocket',
    steps: [
      'M50 6 C 65 18, 67 44, 62 72 L38 72 C 33 44, 35 18, 50 6 Z',
      circle(50, 36, 7.5),
      both('M37 54 L22 74 L38 72'),
      'M42 72 C 42 82, 48 86, 50 96 C 52 86, 58 82, 58 72',
    ],
  },
  {
    id: 'house',
    name: 'House',
    steps: [
      'M14 48 L50 18 L86 48',
      'M24 40 L24 88 L76 88 L76 40',
      'M43 88 L43 66 L57 66 L57 88',
      both('M30 52 L38 52 L38 60 L30 60 Z'),
      'M64 32 L64 16 L72 16 L72 39',
    ],
  },
  {
    id: 'sun',
    name: 'Sunshine',
    steps: [circle(50, 50, 18), sunRays, 'M43 46 L43 47 M57 46 L57 47 M42 54 C 46 60, 54 60, 58 54'],
  },
  {
    id: 'flower',
    name: 'Flower',
    steps: [
      circle(50, 38, 8),
      [0, 60, 120, 180, 240, 300].map((a) => rotate(petal, a, 50, 38)).join(' '),
      'M50 46 C 47 62, 53 78, 50 96',
      'M50 76 C 42 64, 30 64, 26 68 C 34 76, 44 78, 50 76 M50 84 C 58 72, 70 72, 74 76 C 66 84, 56 86, 50 84',
    ],
  },
  {
    id: 'whale',
    name: 'Whale',
    steps: [
      'M10 58 C 10 36, 40 28, 62 36 C 74 40, 78 50, 80 58 C 82 68, 66 76, 44 76 C 24 76, 10 70, 10 58',
      'M80 58 C 84 48, 88 42, 94 38 C 92 46, 92 50, 88 54 C 92 56, 94 60, 96 66 C 90 64, 84 62, 80 60',
      `${circle(26, 54, 2.5)} M14 64 C 24 68, 34 68, 42 64`,
      'M36 30 C 36 22, 30 18, 26 16 M36 30 C 36 22, 42 18, 46 16 M36 30 L36 14',
    ],
  },
  {
    id: 'icecream',
    name: 'Ice cream',
    steps: [
      'M33 52 L50 94 L67 52',
      'M38 62 L60 76 M62 62 L44 80 M36 56 L64 66',
      'M28 52 C 22 40, 32 30, 40 33 C 42 22, 58 22, 60 33 C 68 30, 78 40, 72 52 Z',
      `${circle(50, 18, 4.5)} M50 14 C 50 9, 53 6, 57 5`,
    ],
  },
  {
    id: 'snail',
    name: 'Snail',
    steps: [
      'M12 76 L84 76 C 90 76, 90 69, 84 69 L74 69',
      'M12 76 C 7 67, 13 58, 22 60 C 27 62, 29 67, 28 72',
      `M16 60 L10 46 M22 60 L25 46 ${circle(10, 44, 2.2)} ${circle(25, 44, 2.2)}`,
      'M30 72 C 24 50, 38 30, 54 30 C 72 30, 80 46, 76 60 C 74 66, 72 68, 70 70',
      'M54 64 C 40 64, 36 52, 42 44 C 48 36, 62 38, 64 48 C 66 56, 58 60, 53 56 C 48 52, 50 46, 55 47',
    ],
  },
  {
    id: 'dino',
    name: 'Dinosaur',
    steps: [
      'M32 62 C 34 48, 62 44, 72 56 C 78 64, 90 64, 96 60 C 92 72, 78 76, 66 74 L36 74 C 31 72, 30 67, 32 62',
      'M36 54 C 34 38, 30 26, 22 21 C 14 17, 6 21, 8 27 C 10 31, 16 31, 21 31 C 26 36, 28 46, 30 58',
      'M40 74 L40 88 L48 88 L48 74 M58 74 L58 88 L66 88 L66 74',
      `${circle(14, 24, 1.6)} M44 52 L48 44 L52 52 M54 50 L58 42 L62 50`,
    ],
  },
  {
    id: 'car',
    name: 'Car',
    steps: [
      'M8 68 L8 56 C 8 51, 12 49, 18 49 L28 49 L38 34 L66 34 L78 49 L88 49 C 92 49, 94 53, 94 57 L94 68',
      `${circle(27, 70, 8)} ${circle(75, 70, 8)}`,
      'M8 68 L19 68 M35 68 L67 68 M83 68 L94 68',
      'M33 47 L41 38 L50 38 L50 47 Z M55 47 L55 38 L64 38 L72 47 Z',
    ],
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    steps: [
      arc(50, 72, 38, 180, 360),
      arc(50, 72, 30, 180, 360),
      arc(50, 72, 22, 180, 360),
      'M2 78 C 2 70, 10 66, 16 70 C 20 64, 30 66, 30 74 C 36 74, 36 82, 30 82 L6 82 C 2 82, 0 80, 2 78 Z',
      mirrorX('M2 78 C 2 70, 10 66, 16 70 C 20 64, 30 66, 30 74 C 36 74, 36 82, 30 82 L6 82 C 2 82, 0 80, 2 78 Z'),
    ],
  },
  {
    id: 'owl',
    name: 'Owl',
    steps: [
      ellipse(50, 56, 27, 33),
      both('M28 36 L25 20 L39 29'),
      `${circle(40, 43, 9)} ${circle(60, 43, 9)}`,
      `${circle(40, 43, 3)} ${circle(60, 43, 3)} M46 52 L50 59 L54 52 Z`,
      both('M27 58 C 35 64, 37 74, 33 82'),
      'M42 89 L42 94 M46 89 L46 94 M54 89 L54 94 M58 89 L58 94',
    ],
  },
  {
    id: 'smile',
    name: 'Smiley',
    steps: [circle(50, 50, 40), `${ellipse(37, 40, 4, 7)} ${ellipse(63, 40, 4, 7)}`, 'M28 58 C 36 76, 64 76, 72 58'],
  },
  {
    id: 'bolt',
    name: 'Lightning',
    steps: ['M58 6 L28 54 L48 54 L40 94 L74 40 L54 40 Z'],
  },
];

// ---------------------------------------------------------------- stickers

export const STICKERS = [
  { id: 'star', name: 'Star', d: 'M50 8 L61 38 L94 38 L67 57 L77 89 L50 70 L23 89 L33 57 L6 38 L39 38 Z' },
  {
    id: 'heart',
    name: 'Heart',
    d: 'M50 86 C 24 66, 8 50, 10 32 C 12 16, 38 10, 50 30 C 62 10, 88 16, 90 32 C 92 50, 76 66, 50 86 Z',
  },
  {
    id: 'sparkle',
    name: 'Sparkle',
    d: 'M50 6 C 54 38, 62 46, 94 50 C 62 54, 54 62, 50 94 C 46 62, 38 54, 6 50 C 38 46, 46 38, 50 6 Z',
  },
  {
    id: 'note',
    name: 'Music',
    d: `${rotate(ellipse(42, 76, 12, 8.5), -22, 42, 76)} M53 72 L53 12 C 60 24, 76 26, 74 46`,
  },
  {
    id: 'paw',
    name: 'Paw',
    d: `M50 50 C 62 50, 72 62, 70 72 C 68 82, 58 80, 50 80 C 42 80, 32 82, 30 72 C 28 62, 38 50, 50 50 Z ${ellipse(26, 40, 7, 9)} ${ellipse(41, 26, 7, 9)} ${ellipse(59, 26, 7, 9)} ${ellipse(74, 40, 7, 9)}`,
  },
  {
    id: 'moon',
    name: 'Moon',
    d: 'M64 8 C 34 10, 16 34, 20 58 C 24 84, 54 98, 80 86 C 56 84, 38 66, 40 44 C 42 26, 52 14, 64 8 Z',
  },
  { id: 'bolt', name: 'Zap', d: 'M58 6 L26 54 L48 54 L40 94 L74 42 L52 42 Z' },
  {
    id: 'flower',
    name: 'Flower',
    d: `${[0, 72, 144, 216, 288].map((a) => rotate('M50 40 C 38 30, 40 8, 50 8 C 60 8, 62 30, 50 40', a, 50, 50)).join(' ')} ${circle(50, 50, 9)}`,
  },
  {
    id: 'smile',
    name: 'Smiley',
    d: `${circle(50, 50, 40)} ${ellipse(37, 40, 4, 7)} ${ellipse(63, 40, 4, 7)} M28 58 C 36 76, 64 76, 72 58`,
  },
  { id: 'crown', name: 'Crown', d: 'M14 78 L8 30 L32 52 L50 18 L68 52 L92 30 L86 78 Z M14 66 L86 66' },
  { id: 'gem', name: 'Gem', d: 'M28 18 L72 18 L90 40 L50 88 L10 40 Z M10 40 L90 40 M38 18 L50 40 L62 18 M50 40 L50 88' },
  {
    id: 'clover',
    name: 'Clover',
    d: `${cloverLeaves(-4).join(' ')} M50 46 C 52 62, 50 80, 42 96`,
  },
];
