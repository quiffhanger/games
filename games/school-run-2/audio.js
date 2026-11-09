// Tiny synthesised sound effects and a looping tune. No audio files.

let ac = null;
let master = null;
let muted = false;
let musicTimer = null;
let nextNote = 0;
let step = 0;

try { muted = localStorage.getItem('school-run-2.muted') === '1'; } catch { /* ignore */ }

export function isMuted() { return muted; }

export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('school-run-2.muted', m ? '1' : '0'); } catch { /* ignore */ }
  if (master) master.gain.value = m ? 0 : 0.5;
}

// Must be called from a tap: browsers only start audio on a user gesture.
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}

function tone(freq, t0, dur, type = 'square', vol = 0.2, slideTo = 0) {
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, G5: 784, C6: 1047 };

const SFX = {
  jump:   (t) => tone(330, t, 0.16, 'square', 0.12, 660),
  star:   (t) => { tone(988, t, 0.06, 'square', 0.1); tone(1319, t + 0.06, 0.1, 'square', 0.1); },
  bop:    (t) => { tone(220, t, 0.1, 'square', 0.18, 110); tone(660, t + 0.08, 0.1, 'triangle', 0.2); },
  bump:   (t) => tone(180, t, 0.25, 'sawtooth', 0.16, 70),
  boing:  (t) => tone(180, t, 0.3, 'sine', 0.3, 720),
  power:  (t) => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.07, 0.14, 'square', 0.13)),
  gold:   (t) => [N.G5, N.C6, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.08, 0.16, 'triangle', 0.25)),
  build:  (t) => { tone(520, t, 0.05, 'square', 0.14); tone(780, t + 0.05, 0.07, 'square', 0.14); },
  hit:    (t) => tone(900, t, 0.08, 'triangle', 0.25, 300),
  goal:   (t) => [N.C5, N.E5, N.G5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.09, 0.16, 'square', 0.14)),
  check:  (t) => [N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.09, 0.18, 'triangle', 0.22)),
  rescue: (t) => tone(300, t, 0.5, 'sine', 0.22, 900),
  rainbow:(t) => [N.C5, N.D5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.1, 0.25, 'sine', 0.22)),
  pop:    (t) => tone(700, t, 0.07, 'square', 0.12, 200),
  win:    (t) => [N.C5, N.C5, N.C5, N.E5, N.G5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.13, 0.22, 'square', 0.15)),
  bell:   (t) => { for (let i = 0; i < 6; i++) { tone(1568, t + i * 0.14, 0.13, 'triangle', 0.2); tone(2093, t + i * 0.14, 0.1, 'sine', 0.12); } },
};

export function sfx(name) {
  if (!ac || muted) return;
  SFX[name]?.(ac.currentTime);
}

// A bouncy 16-bar loop: melody + bass.
const MELODY = [
  'E5', 0, 'G5', 0, 'E5', 0, 'C5', 0, 'D5', 0, 'E5', 'D5', 'C5', 0, 0, 0,
  'E5', 0, 'G5', 0, 'E5', 0, 'C5', 0, 'D5', 'E5', 'D5', 'B4', 'C5', 0, 0, 0,
  'A4', 0, 'C5', 0, 'A4', 0, 'F4', 0, 'G4', 0, 'B4', 0, 'D5', 0, 'B4', 0,
  'C5', 0, 'E5', 0, 'G5', 0, 'E5', 0, 'D5', 'E5', 'D5', 'B4', 'C5', 0, 0, 0,
];
const BASS = ['C4', 'C4', 'G4', 'C4', 'C4', 'C4', 'G4', 'C4', 'F4', 'F4', 'G4', 'G4', 'C4', 'C4', 'G4', 'C4'];

function schedule() {
  if (!ac) return;
  const beat = 0.16;
  while (nextNote < ac.currentTime + 0.3) {
    const m = MELODY[step % MELODY.length];
    if (m) tone(N[m], nextNote, beat * 1.6, 'triangle', 0.09);
    if (step % 4 === 0) tone(N[BASS[(step / 4) % BASS.length]] / 2, nextNote, beat * 2.4, 'sine', 0.13);
    nextNote += beat;
    step++;
  }
}

export function startMusic() {
  if (!ac || musicTimer) return;
  nextNote = ac.currentTime + 0.1;
  musicTimer = setInterval(schedule, 100);
}

export function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
}
