// Service worker: simple versioned cache-first strategy.
// Bump CACHE_VERSION whenever you ship new files so clients pick them up.
const CACHE_VERSION = 'v19';
const CACHE_NAME = `kids-games-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './games/pacman/',
  './games/pacman/index.html',
  './games/pacman/pacman.css',
  './games/pacman/pacman.js',
  './games/pacman/maze.js',
  './games/pacman/entities.js',
  './games/pacman/input.js',
  './games/pacman/storage.js',
  './games/piano-tiles/',
  './games/piano-tiles/index.html',
  './games/piano-tiles/piano-tiles.css',
  './games/piano-tiles/piano-tiles.js',
  './games/colouring/',
  './games/colouring/index.html',
  './games/colouring/colouring.css',
  './games/colouring/colouring.js',
  './games/colouring/stencils.js',
  './games/school-run/',
  './games/school-run/index.html',
  './games/school-run/school-run.css',
  './games/school-run/school-run.js',
  './games/school-run/level.js',
  './games/school-run/sprites.js',
  './games/school-run/physics.js',
  './games/school-run/input.js',
  './games/school-run/storage.js',
  './games/space-invaders/',
  './games/space-invaders/index.html',
  './games/space-invaders/space-invaders.css',
  './games/space-invaders/space-invaders.js',
  './games/school-run-2/',
  './games/school-run-2/index.html',
  './games/school-run-2/school-run-2.css',
  './games/school-run-2/school-run-2.js',
  './games/jingle-climb/',
  './games/jingle-climb/index.html',
  './games/jingle-climb/jingle-climb.css',
  './games/jingle-climb/jingle-climb.js',
  './games/jingle-climb/scene.js',
  './games/jingle-climb/words.js',
  './games/jingle-climb/vendor/three.module.min.js',
  './games/school-run-2/game.js',
  './games/school-run-2/render.js',
  './games/school-run-2/levels.js',
  './games/school-run-2/art-things.js',
  './games/school-run-2/art-world.js',
  './games/school-run-2/audio.js',
  './games/school-run-2/input.js',
  './games/platformer/',
  './games/platformer/index.html',
  './games/platformer/platformer.css',
  './games/platformer/main.js',
  './games/platformer/level.js',
  './games/platformer/characters.js',
  './games/jet/',
  './games/jet/index.html',
  './games/jet/jet.css',
  './games/jet/jet.js',
  './games/glow-sketch/',
  './games/glow-sketch/index.html',
  './games/glow-sketch/glow-sketch.css',
  './games/glow-sketch/glow-sketch.js',
  './games/glow-sketch/render.js',
  './games/glow-sketch/shapes.js',
  './games/glow-sketch/store.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data === 'GET_VERSION') {
    event.source && event.source.postMessage({ type: 'VERSION', version: CACHE_VERSION });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          // Only cache successful, same-origin responses.
          if (
            res &&
            res.status === 200 &&
            res.type === 'basic' &&
            new URL(req.url).origin === self.location.origin
          ) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
    })
  );
});
