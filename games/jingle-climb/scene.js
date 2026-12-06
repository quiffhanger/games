// Christmas night scene: tree that fills with baubles, presents, snow,
// sparkles, a passing sleigh and fireworks. Rendered behind the UI.
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1736);
  scene.fog = new THREE.Fog(0x0a1736, 16, 42);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  const DOT = dotTexture();

  scene.add(new THREE.HemisphereLight(0xc6d8ff, 0x1b2a44, 1.1));
  const moonLight = new THREE.DirectionalLight(0xdfe8ff, 1.6);
  moonLight.position.set(6, 12, 8);
  scene.add(moonLight);
  const warm = new THREE.PointLight(0xffb066, 25, 18);
  warm.position.set(-3, 2.5, 4);
  scene.add(warm);

  // Snowy ground, distant trees, moon and stars.
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48),
    new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const r0 = seeded(7);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1d5a3a, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const a = rand(0, TAU) * 0 + (i / 26) * TAU + r0();
    const d = 11 + r0() * 12;
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (z > 4) continue;
    const s = 0.7 + r0() * 1.4;
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 3 * s, 7), pineMat);
    p.position.set(x, 1.5 * s, z);
    scene.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 1.1 * s, 7),
      new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }));
    cap.position.set(x, 2.55 * s, z);
    scene.add(cap);
  }
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rand(1, 2.4), 16, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 1 }));
    m.scale.y = 0.35;
    m.position.set(rand(-12, 12), 0, rand(-12, 1));
    if (Math.abs(m.position.x) < 4 && m.position.z > -4) m.position.x += 6;
    scene.add(m);
  }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
  moon.position.set(-9, 15, -22);
  scene.add(moon);
  {
    const n = 400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = rand(-45, 45); pos[i * 3 + 1] = rand(8, 40); pos[i * 3 + 2] = rand(-40, -25);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.35, map: DOT, transparent: true, depthWrite: false, color: 0xffffff, fog: false })));
  }

  // The tree. Tier: [radius, height, centre y].
  const TIERS = [[2.3, 2.3, 1.55], [1.85, 2.0, 2.75], [1.4, 1.8, 3.8], [0.95, 1.5, 4.75]];
  const tree = new THREE.Group();
  scene.add(tree);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x1f7a3f, flatShading: true, roughness: 0.8 });
  TIERS.forEach(([r, h, y]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), treeMat);
    c.position.y = y;
    tree.add(c);
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b3f1d }));
  trunk.position.y = 0.4;
  tree.add(trunk);
  const TOP = TIERS[3][2] + TIERS[3][1] / 2;

  // Fairy lights on a spiral.
  const fairy = [];
  const FCOL = [0xffd36b, 0xff6b6b, 0x6bc8ff, 0xb6ff6b, 0xff9cf0];
  for (let i = 0; i < 70; i++) {
    const f = i / 70, y = 0.6 + f * (TOP - 0.9);
    const tier = TIERS.find(([r, h, cy]) => y <= cy + h / 2) || TIERS[3];
    const [r, h, cy] = tier;
    const rad = r * (1 - (y - (cy - h / 2)) / h) + 0.06;
    const a = f * TAU * 5.5;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshBasicMaterial({ color: FCOL[i % FCOL.length] }));
    m.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
    m.userData = { base: new THREE.Color(FCOL[i % FCOL.length]), ph: rand(0, TAU), sp: rand(1.5, 4) };
    tree.add(m);
    fairy.push(m);
  }

  // Bauble slots: spread over the tiers, in a fixed shuffled order.
  const slots = [];
  // Only the lower part of each tier is visible below the tier above it.
  const counts = [55, 42, 32, 18], fmax = [0.42, 0.42, 0.45, 0.7];
  TIERS.forEach(([r, h, cy], t) => {
    for (let i = 0; i < counts[t]; i++) {
      const f = 0.04 + ((i * 0.618) % 1) * fmax[t];
      const a = i * 2.39996 + t;
      const rad = r * (1 - f) + 0.11;
      slots.push(new THREE.Vector3(Math.sin(a) * rad, cy - h / 2 + f * h - 0.05, Math.cos(a) * rad));
    }
  });
  const rs = seeded(42);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rs() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }

  const baubles = new THREE.Group();
  tree.add(baubles);
  const presents = new THREE.Group();
  scene.add(presents);
  const ballGeo = new THREE.SphereGeometry(0.17, 18, 12);

  function makeBauble(hex) {
    const col = new THREE.Color(hex);
    const g = new THREE.Group();
    const ball = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({
      color: col, metalness: 0.55, roughness: 0.18, emissive: col, emissiveIntensity: 0.18 }));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.3 }));
    cap.position.y = 0.18;
    g.add(ball, cap);
    return g;
  }

  // Present slots: two rings in front of the tree, then stacked.
  function presentSlot(i) {
    const ring = [[2.75, 9, -1.45, 1.45], [3.75, 12, -1.6, 1.6], [4.6, 14, -1.7, 1.7]];
    let k = i, layer = 0;
    const total = ring.reduce((s, r) => s + r[1], 0);
    layer = Math.floor(k / total);
    k %= total;
    for (const [rad, n, a0, a1] of ring) {
      if (k < n) {
        const a = a0 + (a1 - a0) * ((k + 0.5) / n) + (k % 2 ? 0.08 : -0.08);
        return { x: Math.sin(a) * rad, z: Math.cos(a) * rad - 0.2, layer };
      }
      k -= n;
    }
    return { x: 0, z: 3, layer };
  }

  function makePresent(hex, seed) {
    const r = seeded(seed + 11);
    const w = 0.55 + r() * 0.3, h = 0.4 + r() * 0.35, d = 0.5 + r() * 0.3;
    const col = new THREE.Color(hex);
    const light = col.r + col.g + col.b > 2.2;
    const ribbonCol = light ? 0xd4202a : (r() > 0.5 ? 0xffd45a : 0xffffff);
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
    const rib = new THREE.MeshStandardMaterial({ color: ribbonCol, roughness: 0.4, metalness: 0.2 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.09), rib);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 0.02, d + 0.02), rib);
    const b1 = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 8, 16), rib);
    const b2 = b1.clone();
    b1.position.set(-0.08, h / 2 + 0.06, 0); b1.rotation.y = Math.PI / 2; b1.rotation.x = 0.5;
    b2.position.set(0.08, h / 2 + 0.06, 0); b2.rotation.y = Math.PI / 2; b2.rotation.x = -0.5;
    g.add(box, r1, r2, b1, b2);
    g.rotation.y = r() * 0.8 - 0.4;
    g.userData.h = h;
    return g;
  }

  // Star on top.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, rr = i % 2 ? 0.2 : 0.48;
    const x = Math.sin(a) * rr, y = Math.cos(a) * rr;
    i ? starShape.lineTo(x, y) : starShape.moveTo(x, y);
  }
  const starMat = new THREE.MeshStandardMaterial({ color: 0x8a8460, emissive: 0xffc21a,
    emissiveIntensity: 0, metalness: 0.6, roughness: 0.3 });
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,
    { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), starMat);
  star.position.set(0, TOP + 0.38, -0.06);
  scene.add(star);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xffd34d,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  glow.position.copy(star.position);
  glow.scale.setScalar(3);
  scene.add(glow);
  const starLight = new THREE.PointLight(0xffd34d, 0, 14);
  starLight.position.copy(star.position);
  scene.add(starLight);
  let starProgress = 0, starLit = false;

  // Falling snow.
  const SN = 900;
  const snowPos = new Float32Array(SN * 3);
  const snowVel = new Float32Array(SN);
  for (let i = 0; i < SN; i++) {
    snowPos[i * 3] = rand(-16, 16); snowPos[i * 3 + 1] = rand(0, 18); snowPos[i * 3 + 2] = rand(-16, 10);
    snowVel[i] = rand(0.5, 1.3);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.16, map: DOT,
    transparent: true, depthWrite: false, opacity: 0.9 })));

  // Animation helpers.
  const tweens = [];
  const tween = (dur, fn, done) => tweens.push({ t: 0, dur, fn, done });
  const particles = [];

  function burst(pos, hexes, n = 90, opts = {}) {
    const { speed = 4, life = 1.4, gravity = 5, size = 0.22 } = opts;
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3), v = [];
    const cols = hexes.map((h) => new THREE.Color(h));
    for (let i = 0; i < n; i++) {
      p.set([pos.x, pos.y, pos.z], i * 3);
      const col = cols[i % cols.length];
      c.set([col.r, col.g, col.b], i * 3);
      const dir = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize()
        .multiplyScalar(speed * rand(0.4, 1));
      v.push(dir);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.PointsMaterial({ size, map: DOT, vertexColors: true, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, m);
    scene.add(pts);
    particles.push({ pts, v, age: 0, life, gravity });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const P = particles[i];
      P.age += dt;
      const arr = P.pts.geometry.attributes.position.array;
      P.v.forEach((v, k) => {
        v.y -= P.gravity * dt;
        v.multiplyScalar(1 - 1.2 * dt);
        arr[k * 3] += v.x * dt; arr[k * 3 + 1] += v.y * dt; arr[k * 3 + 2] += v.z * dt;
      });
      P.pts.geometry.attributes.position.needsUpdate = true;
      P.pts.material.opacity = Math.max(0, 1 - P.age / P.life);
      if (P.age >= P.life) {
        scene.remove(P.pts); P.pts.geometry.dispose(); P.pts.material.dispose();
        particles.splice(i, 1);
      }
    }
  }

  // Sleigh with two reindeer, facing +x.
  function makeSleigh() {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.4 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: 0.8, roughness: 0.3 });
    const brown = new THREE.MeshStandardMaterial({ color: 0x7a4a26 });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 0.7), red);
    body.position.y = 0.35;
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.7, 0.7), red);
    front.position.set(0.6, 0.5, 0); front.rotation.z = -0.3;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.7), red);
    back.position.set(-0.6, 0.6, 0);
    g.add(body, front, back);
    [-0.32, 0.32].forEach((z) => {
      const run = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), gold);
      run.position.set(0.1, 0.03, z);
      g.add(run);
    });
    const santa = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), red);
    santa.position.set(-0.15, 0.85, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf2c6a0 }));
    head.position.set(-0.1, 1.22, 0);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), white);
    beard.position.set(0.0, 1.12, 0); beard.scale.set(0.8, 1, 1.1);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 12), red);
    hat.position.set(-0.13, 1.45, 0); hat.rotation.z = 0.4;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), white);
    pom.position.set(-0.2, 1.6, 0);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), brown);
    sack.position.set(-0.55, 0.95, 0);
    g.add(santa, head, beard, hat, pom, sack);
    const deer = (x, lead) => {
      const d = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.28), brown);
      torso.position.y = 0.6;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.35, 0.14), brown);
      neck.position.set(0.35, 0.82, 0); neck.rotation.z = -0.4;
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.16), brown);
      hd.position.set(0.5, 1.0, 0);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(lead ? 0.06 : 0.04, 8, 6),
        lead ? new THREE.MeshBasicMaterial({ color: 0xff2020 }) : new THREE.MeshStandardMaterial({ color: 0x222222 }));
      nose.position.set(0.66, 1.0, 0);
      d.add(torso, neck, hd, nose);
      [-0.08, 0.08].forEach((z) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 5),
          new THREE.MeshStandardMaterial({ color: 0xd9c49a }));
        ant.position.set(0.45, 1.2, z); ant.rotation.z = 0.3; ant.rotation.x = z * 3;
        d.add(ant);
      });
      const legs = [];
      [[0.28, 0.1], [0.28, -0.1], [-0.28, 0.1], [-0.28, -0.1]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.07), brown);
        leg.position.set(lx, 0.35, lz);
        d.add(leg); legs.push(leg);
      });
      d.position.x = x;
      d.userData.legs = legs;
      if (lead) {
        const l = new THREE.PointLight(0xff2020, 3, 3);
        l.position.set(0.75, 1, 0);
        d.add(l);
      }
      return d;
    };
    const d1 = deer(1.6, false), d2 = deer(2.6, true);
    g.add(d1, d2);
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.1, 4), gold);
    rein.rotation.z = Math.PI / 2 - 0.1; rein.position.set(1.6, 0.75, 0);
    g.add(rein);
    g.userData.deer = [d1, d2];
    return g;
  }

  function sleigh() {
    const s = makeSleigh();
    const dir = Math.random() < 0.5 ? 1 : -1;
    s.scale.setScalar(0.9);
    if (dir < 0) s.rotation.y = Math.PI;
    s.position.set(-15 * dir, 6, -5);
    scene.add(s);
    let trail = 0;
    tween(6.5, (k, dt) => {
      s.position.x = (-15 + 30 * k) * dir;
      s.position.y = 4.6 + Math.sin(k * TAU * 1.5) * 0.4 + Math.sin(k * Math.PI) * 1.0;
      s.rotation.z = Math.cos(k * TAU * 1.5) * 0.08 * dir;
      s.userData.deer.forEach((d, i) => d.userData.legs.forEach((l, j) => {
        l.rotation.z = Math.sin(performance.now() / 90 + i + j * 1.7) * 0.6;
      }));
      trail += dt;
      if (trail > 0.07) {
        trail = 0;
        const p = s.position.clone().add(new THREE.Vector3(-0.8 * dir, 0.3, 0));
        burst(p, [0xffe27a, 0xffffff, 0xffb3e6], 10, { speed: 0.6, life: 1.2, gravity: 0.6, size: 0.25 });
      }
    }, () => scene.remove(s));
  }

  function fireworks(n = 6) {
    const pal = [0xff4d4d, 0xffd34d, 0x4dff88, 0x4dc3ff, 0xd04dff, 0xff8ad8, 0xffffff];
    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        const p = new THREE.Vector3(rand(-6, 6), rand(4.5, 7.5), rand(-8, -3));
        const a = pal[Math.floor(rand(0, pal.length))], b = pal[Math.floor(rand(0, pal.length))];
        burst(p, [a, b, 0xffffff], 160, { speed: 6, life: 2.2, gravity: 1.6, size: 0.3 });
      }, i * 420 + rand(0, 200));
    }
  }

  let nBaubles = 0, nPresents = 0;

  function addBauble(hex, animate = true) {
    const b = makeBauble(hex);
    const target = slots[nBaubles % slots.length].clone();
    if (nBaubles >= slots.length) target.multiplyScalar(1.04).y += 0.07;
    nBaubles++;
    baubles.add(b);
    if (!animate) { b.position.copy(target); return; }
    tree.updateMatrixWorld();
    const start = tree.worldToLocal(new THREE.Vector3(rand(-1.5, 1.5), 0.4, 7));
    const mid = start.clone().lerp(target, 0.5); mid.y += 2.5;
    tween(0.9, (k) => {
      const e = 1 - Math.pow(1 - k, 3);
      const a = start.clone().lerp(mid, e), c = mid.clone().lerp(target, e);
      b.position.copy(a.lerp(c, e));
      b.scale.setScalar(0.4 + 1.2 * Math.sin(Math.min(1, k * 1.2) * Math.PI / 2) - (k > 0.85 ? (k - 0.85) * 1.3 : 0));
    }, () => {
      b.scale.setScalar(1);
      burst(b.getWorldPosition(new THREE.Vector3()), [hex, 0xffe27a, 0xffffff], 40,
        { speed: 2.5, life: 0.9, gravity: 2, size: 0.18 });
    });
  }

  function addPresent(hex, animate = true) {
    const i = nPresents++;
    const p = makePresent(hex, i);
    const s = presentSlot(i);
    const y = p.userData.h / 2 + s.layer * 0.7;
    presents.add(p);
    if (!animate) { p.position.set(s.x, y, s.z); return; }
    p.position.set(s.x, 9, s.z);
    tween(1.1, (k) => {
      // Fall then two small bounces.
      let h;
      if (k < 0.6) { const t = k / 0.6; h = 9 - (9 - y) * t * t; }
      else if (k < 0.82) { const t = (k - 0.6) / 0.22; h = y + Math.sin(t * Math.PI) * 0.6; }
      else { const t = (k - 0.82) / 0.18; h = y + Math.sin(t * Math.PI) * 0.18; }
      p.position.y = h;
      p.rotation.y += 0.08;
    }, () => {
      p.position.y = y;
      burst(new THREE.Vector3(s.x, y + 0.4, s.z), [hex, 0xffffff, 0xffd34d], 110,
        { speed: 4.5, life: 1.5, gravity: 4, size: 0.24 });
    });
  }

  function setStar(progress, lit, animate = false) {
    starProgress = Math.max(0, Math.min(1, progress));
    if (lit && !starLit && animate) {
      tween(2.0, (k) => { star.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.8); });
      burst(star.position.clone(), [0xffd34d, 0xffffff, 0xfff1a8], 220, { speed: 7, life: 2.2, gravity: 1.5, size: 0.3 });
      fireworks(10);
      setTimeout(sleigh, 1200);
    }
    starLit = lit;
  }

  function reset() {
    baubles.clear(); presents.clear();
    nBaubles = 0; nPresents = 0;
    starLit = false; starProgress = 0;
  }

  // Frame the tree in the top part of the screen, above the UI panel.
  let uiFrac = 0.55;
  const HUD = 0.085; // screen fraction taken by the top bar
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit world y -0.4 .. TOP+1 into the band between the HUD and the panel.
    const band = Math.max(0.25, 1 - uiFrac - HUD);
    const lo = -0.4, hi = TOP + 1.0, mid = (lo + hi) / 2;
    const vh = Math.max((hi - lo) / band, 6.4 / camera.aspect);
    const bandMid = uiFrac + band / 2; // from bottom, as a fraction of the screen
    const centreY = mid - (bandMid - 0.5) * vh;
    const dist = vh / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, centreY + 0.8, dist);
    camera.lookAt(0, centreY, 0);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    tree.rotation.y += dt * 0.15;
    for (let i = 0; i < SN; i++) {
      snowPos[i * 3 + 1] -= snowVel[i] * dt;
      snowPos[i * 3] += Math.sin(t * 0.7 + i) * 0.003;
      if (snowPos[i * 3 + 1] < 0) snowPos[i * 3 + 1] = 18;
    }
    snowGeo.attributes.position.needsUpdate = true;
    fairy.forEach((m) => {
      const k = 0.45 + 0.55 * Math.max(0, Math.sin(t * m.userData.sp + m.userData.ph));
      m.material.color.copy(m.userData.base).multiplyScalar(starLit ? 0.6 + 0.6 * k : 0.25 + 0.75 * k);
    });
    const target = starLit ? 1 : starProgress * 0.45;
    starMat.emissiveIntensity += ((starLit ? 2.2 + Math.sin(t * 3) * 0.4 : target * 2) - starMat.emissiveIntensity) * 0.08;
    glow.material.opacity += ((starLit ? 0.9 : target * 0.8) - glow.material.opacity) * 0.08;
    glow.scale.setScalar(starLit ? 2.6 + Math.sin(t * 2.5) * 0.3 : 1.2 + starProgress * 1.2);
    starLight.intensity = starLit ? 30 : starProgress * 8;
    star.rotation.y = starLit ? t * 1.2 : Math.sin(t * 0.8) * 0.3;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const T = tweens[i];
      T.t += dt;
      const k = Math.min(1, T.t / T.dur);
      T.fn(k, dt);
      if (k >= 1) { tweens.splice(i, 1); T.done && T.done(); }
    }
    updateParticles(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    addBauble, addPresent, setStar, sleigh, fireworks, reset,
    burstAtTree: (hexes) => burst(new THREE.Vector3(0, 3, 1.5), hexes, 160, { speed: 6, life: 1.8, gravity: 3, size: 0.28 }),
    setPanelFraction(f) { if (Math.abs(f - uiFrac) > 0.02) { uiFrac = f; resize(); } },
  };
}
