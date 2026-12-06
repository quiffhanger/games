import { WEEKS, WORDS, BY_WORD, COLOURS, COLOUR, CHALLENGES } from './words.js';
import { createScene } from './scene.js';

const KEY = 'jingle-climb.state';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function freshSession() {
  return { climber: 0, climbs: [], baubles: [], presents: [], star: false, rainbow: [false, false], recent: [[], []], done: [[], []] };
}
function defaults() {
  return {
    players: ['', ''], weeks: WEEKS.map((w) => w.id), colours: COLOURS.map((c) => c.id),
    goal: 6, perClimb: 4, sound: true, mastery: [{}, {}], session: freshSession(), round: null, screen: 'setup',
  };
}

let S = load();
const undoStack = [];
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.players) return { ...defaults(), ...s };
  } catch (e) { /* fall through */ }
  return defaults();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
function snap() { undoStack.push(JSON.stringify(S)); if (undoStack.length > 40) undoStack.shift(); }

// Names can arrive in the URL fragment (never sent to the server): #team=Isla,Emma
{
  const m = location.hash.match(/team=([^&]+)/);
  if (m) {
    const names = decodeURIComponent(m[1]).split(',').map((s) => s.trim()).filter(Boolean);
    if (names.length === 2 && !S.players[0]) { S.players = names; S.screen = 'home'; save(); }
    window.history.replaceState(null, '', location.pathname);
  }
}

const scene = createScene($('#scene'));
function rebuildScene() {
  scene.reset();
  S.session.baubles.forEach((c) => scene.addBauble(c, false));
  S.session.presents.forEach((c) => scene.addPresent(c, false));
  scene.setStar(progress().frac, S.session.star);
}
rebuildScene();

// ---------- sound ----------
let ac;
function tone(freq, at, dur = 0.9, type = 'sine', vol = 0.18) {
  if (!S.sound) return;
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  const t = ac.currentTime + at;
  [1, 2.01, 3.03].forEach((h, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq * h;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol / (i * 2 + 1), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (i + 1));
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + dur);
  });
}
const N = { C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, C6: 1047, E6: 1319, G6: 1568 };
const sfx = {
  right: () => { tone(N.E6, 0); tone(N.G6, 0.09); },
  miss: () => { tone(392, 0, 0.5, 'triangle', 0.12); tone(330, 0.15, 0.6, 'triangle', 0.12); },
  jingle: () => ['E5', 'E5', 'E5', '', 'E5', 'E5', 'E5', '', 'E5', 'G5', 'C5', 'D5', 'E5']
    .forEach((n, i) => n && tone(N[n], i * 0.16, 0.6)),
  star: () => ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone(N[n], i * 0.12, 1.4)),
};

// ---------- speech ----------
let voice;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'en-GB' && /female|serena|kate|libby|sonia|google uk english female/i.test(v.name))
    || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => v.lang.startsWith('en'));
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = 'en-GB'; u.rate = 0.85;
  speechSynthesis.speak(u);
}

// ---------- keep screen awake ----------
let lock;
async function wake() {
  try { if ('wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch (e) { /* ignore */ }
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());

// ---------- game logic ----------
const P = (i) => esc(S.players[i] || (i ? 'Elf 2' : 'Elf 1'));
const other = (i) => 1 - i;
function activeWords() { return WORDS.filter((w) => S.weeks.includes(w.week)); }
function mastered(p) { return activeWords().filter((w) => S.mastery[p][w.word]?.last === 'ok').length; }
function topped(p) { return S.session.climbs.filter((c) => c.p === p && c.topped); }
function progress() {
  const a = Math.min(S.goal, topped(0).length), b = Math.min(S.goal, topped(1).length);
  return { a, b, frac: (a + b) / (2 * S.goal) };
}

function score(p, w) {
  const m = S.mastery[p][w.word];
  if (S.session.done[p].includes(w.word)) return -10;
  if (S.session.recent[p].includes(w.word)) return -5;
  let s;
  if (!m) s = 3;
  else if (m.last === 'miss') s = 5;
  else if (m.ok < 2) s = 1.5;
  else s = 0.5;
  if (w.tricky && (!m || m.ok < 3)) s += 1;
  return s + Math.random();
}

function chooseWords(p) {
  const words = activeWords();
  const scored = words.map((w) => ({ w, s: score(p, w) }));
  const fams = {};
  scored.forEach((x) => (fams[x.w.fam] = fams[x.w.fam] || []).push(x));
  const famList = Object.values(fams).map((xs) => ({ xs, s: Math.max(...xs.map((x) => x.s)) }))
    .sort((a, b) => b.s - a.s);
  const out = [];
  for (const f of famList) {
    if (out.length >= S.perClimb) break;
    const good = f.xs.filter((x) => x.s > 0);
    good.forEach((x) => out.length < S.perClimb && out.push(x.w.word));
  }
  if (out.length < S.perClimb) {
    // Everything done this session: revise at random.
    const rest = words.map((w) => w.word).filter((w) => !out.includes(w) && !S.session.recent[p].includes(w));
    while (out.length < S.perClimb && rest.length) out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  }
  return out;
}

function startRound(colour) {
  snap();
  const p = S.session.climber;
  const words = chooseWords(p);
  S.round = {
    p, colour, words, idx: 0, attempt: 1, results: [], tries: 1,
    challenge: Math.random() < 0.45 ? { at: Math.floor(Math.random() * words.length), text: pick(CHALLENGES) } : null,
  };
  S.screen = 'word';
  save(); render();
  wake();
}

function judge(ok) {
  snap();
  const R = S.round, p = R.p, word = R.words[R.idx];
  const m = S.mastery[p][word] || (S.mastery[p][word] = { ok: 0, miss: 0 });
  const col = COLOUR[R.colour].hex;
  if (ok) {
    if (R.attempt === 1) { m.ok++; m.last = 'ok'; S.session.done[p].push(word); }
    R.results.push({ word, ok: R.attempt === 1 ? 'first' : 'second' });
    // A first-go spelling earns two baubles, a second-go spelling one.
    const n = R.attempt === 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      S.session.baubles.push(col);
      setTimeout(() => scene.addBauble(col, true), i * 280);
    }
    sfx.right();
    nextWord();
  } else if (R.attempt === 1) {
    m.miss++; m.last = 'miss';
    R.attempt = 2;
    S.screen = 'reveal';
    sfx.miss();
  } else {
    R.results.push({ word, ok: 'no' });
    sfx.miss();
    nextWord();
  }
  save(); render();
}
function nextWord() {
  const R = S.round;
  R.idx++; R.attempt = 1;
  if (R.idx >= R.words.length) {
    S.session.recent[R.p] = R.words.slice();
    S.screen = 'climb';
  } else S.screen = 'word';
}

function climbResult(ok) {
  snap();
  const R = S.round, p = R.p;
  if (ok) {
    const before = new Set(topped(p).map((c) => c.colour));
    S.session.climbs.push({ p, colour: R.colour, topped: true, tries: R.tries, words: R.results });
    const col = COLOUR[R.colour].hex;
    S.session.presents.push(col);
    scene.addPresent(col, true);
    sfx.jingle();
    R.newColour = !before.has(R.colour);
    const total = S.session.climbs.filter((c) => c.topped).length;
    R.sleigh = total % 3 === 0;
    const have = new Set(topped(p).map((c) => c.colour));
    R.rainbow = !S.session.rainbow[p] && S.colours.every((c) => have.has(c));
    if (R.rainbow) S.session.rainbow[p] = true;
    const pr = progress();
    R.starNow = !S.session.star && pr.a >= S.goal && pr.b >= S.goal;
    if (R.starNow) S.session.star = true;
    scene.setStar(pr.frac, S.session.star, true);
    if (R.starNow) setTimeout(sfx.star, 900);
    if (R.sleigh && !R.starNow) setTimeout(scene.sleigh, 1300);
    if (R.rainbow) setTimeout(() => { scene.fireworks(6); scene.burstAtTree(S.colours.map((c) => COLOUR[c].hex)); }, 800);
    else if (R.newColour) setTimeout(() => scene.burstAtTree([col, '#ffffff', '#ffd34d']), 900);
    S.screen = R.starNow ? 'finale' : 'celebrate';
  } else {
    R.tries++;
    S.screen = 'fell';
  }
  save(); render();
}

function endRound(swap = true) {
  snap();
  if (S.round && S.screen === 'fell') S.session.climbs.push({ p: S.round.p, colour: S.round.colour, topped: false, tries: S.round.tries, words: S.round.results });
  if (swap) S.session.climber = other(S.session.climber);
  S.round = null;
  S.screen = 'colour';
  save(); render();
}

// ---------- rendering ----------
function marked(w) {
  return esc(BY_WORD[w].marked).replace(/\[(.+?)\]/g, '<b>$1</b>');
}
function dots(p) {
  const have = new Set(topped(p).map((c) => c.colour));
  return `<span class="dots">${S.colours.map((c) => `<i style="--c:${COLOUR[c].hex}" class="${have.has(c) ? 'on' : ''}"></i>`).join('')}</span>`;
}
function hud() {
  if (S.screen === 'setup') return '';
  const pr = progress();
  const bar = (i, n) => `<div class="who"><span>${P(i)}</span><div class="bar"><div style="width:${(n / S.goal) * 100}%"></div></div><small>${n}/${S.goal} 🎁</small></div>`;
  return `<div class="hud">
    <a class="icon jc-back" href="../../" aria-label="Back to games">&larr;</a>
    <button class="icon" data-act="home" title="Home">🏠</button>
    <div class="bars">${bar(0, pr.a)}${bar(1, pr.b)}</div>
    <button class="icon" data-act="undo" title="Undo" ${undoStack.length ? '' : 'disabled'}>↩️</button>
    <button class="icon" data-act="sound" title="Sound">${S.sound ? '🔔' : '🔕'}</button>
  </div>`;
}

const screens = {
  setup: () => `
    <a class="jc-back-text" href="../../">&larr; All games</a>
    <h1>Jingle Climb 🎄</h1>
    <p class="lead">Climb, spell, and decorate the tree together! Who's climbing today?</p>
    <label>Elf 1 <input id="n0" value="${esc(S.players[0])}" placeholder="Name" autocomplete="off"></label>
    <label>Elf 2 <input id="n1" value="${esc(S.players[1])}" placeholder="Name" autocomplete="off"></label>
    <button class="big go" data-act="setup">Let's go! ✨</button>`,

  home: () => {
    const total = activeWords().length;
    const card = (i) => `<div class="elf"><h3>${P(i)}</h3>
      <div>⭐ ${mastered(i)}/${total} words</div><div>🎁 ${topped(i).length} climbs</div>${dots(i)}</div>`;
    return `<h1>Jingle Climb 🎄</h1>
      <div class="elves">${card(0)}${card(1)}</div>
      <p class="lead">${S.session.star ? '🌟 You lit the star! Keep climbing to fill the tree.'
        : `Each of you tops <b>${S.goal}</b> climbs to light the star. You need each other: one climbs, one is the Word Elf!`}</p>
      <button class="big go" data-act="play">${S.session.climbs.length || S.round ? 'Keep climbing 🧗' : 'Start climbing 🧗'}</button>
      <div class="row"><button data-act="how">How to play</button><button data-act="words">Word list</button><button data-act="settings">Settings</button></div>`;
  },

  how: () => `<h2>How to play</h2>
    <ol class="how">
      <li>Take turns. One of you is the <b>Climber 🧗</b>, the other holds the phone and is the <b>Word Elf 📜</b>.</li>
      <li>The Climber picks a route colour.</li>
      <li>The Word Elf reads each word (and the sentence) out loud. Press 🔊 to hear it. <b>No peeking, Climber!</b></li>
      <li>The Climber spells it out loud. The Word Elf checks and taps ✅ or ❌. Got it wrong? Look, cover, and have a second go.</li>
      <li>Then climb the route! Topped it? A present lands under the tree. Every right spelling hangs a bauble.</li>
      <li>Swap jobs every climb. When you've <b>both</b> topped ${S.goal} climbs, the star lights up! 🌟</li>
    </ol>
    <p class="small">Word Elf: stay off the mats while your friend climbs.</p>
    <button class="big go" data-act="home">Got it!</button>`,

  colour: () => {
    const p = S.session.climber;
    return `<div class="roles"><span>🧗 <b>${P(p)}</b> climbs</span><span>📜 <b>${P(other(p))}</b> is the Word Elf</span></div>
      <h2>${P(p)}, pick a colour!</h2>
      <div class="colours">${S.colours.map((c) => {
        const C = COLOUR[c], n = topped(p).filter((x) => x.colour === c).length;
        return `<button class="chip" style="--c:${C.hex};--ink:${C.ink}" data-act="colour" data-c="${c}">${C.name}${n ? `<small>${'🎁'.repeat(Math.min(n, 3))}</small>` : ''}</button>`;
      }).join('')}</div>
      <p class="small">Give ${P(other(p))} the phone. <button class="link" data-act="swap">Swap climber</button></p>`;
  },

  word: () => {
    const R = S.round, w = R.words[R.idx], W = BY_WORD[w], C = COLOUR[R.colour];
    const ch = R.challenge && R.challenge.at === R.idx && R.attempt === 1;
    return `<div class="roles"><span style="--c:${C.hex}" class="tag">${C.name} climb</span><span>Word ${R.idx + 1} of ${R.words.length}</span></div>
      <p class="elfsay">📜 ${P(other(R.p))}, read this to ${P(R.p)}. <b>No peeking, ${P(R.p)}! 🙈</b></p>
      ${R.attempt === 2 ? '<p class="second">Second go! 💪</p>' : ''}
      ${ch ? `<p class="challenge">🎄 Elf challenge: ${esc(R.challenge.text)}</p>` : ''}
      <div class="card"><div class="word" style="font-size:${Math.min(2.6, 30 / w.length).toFixed(2)}em">${marked(w)}</div><div class="sentence">“${esc(W.sentence)}”</div>
        <button class="say" data-act="say">🔊 Say it</button></div>
      <div class="judge"><button class="big yes" data-act="yes">✅ Spelled it!</button><button class="big no" data-act="no">❌ Not quite</button></div>`;
  },

  reveal: () => {
    const R = S.round, w = R.words[R.idx], W = BY_WORD[w];
    return `<h2>${P(R.p)}, have a good look 👀</h2>
      <div class="card"><div class="word letters" style="font-size:${Math.min(2.6, 18 / w.length).toFixed(2)}em">${[...w].map((l) => `<span>${esc(l)}</span>`).join('')}</div>
        <div class="word small-mark">${marked(w)}</div>
        ${W.hint ? `<div class="hint">💡 ${esc(W.hint)}</div>` : ''}</div>
      <p class="lead">Say the letters together, then cover it up and try again.</p>
      <button class="big go" data-act="cover">🙈 Cover it, try again</button>`;
  },

  climb: () => {
    const R = S.round, C = COLOUR[R.colour];
    const good = R.results.filter((r) => r.ok !== 'no').length;
    return `<h2>${good === R.words.length ? 'All spelled! 🎉' : `${good} of ${R.words.length} spelled! ✨`}</h2>
      <div class="climbnow" style="--c:${C.hex};--ink:${C.ink}">Now climb a<br><b>${C.name}</b><br>route, ${P(R.p)}! 🧗</div>
      <p class="small">${P(other(R.p))}: stay off the mat and cheer! 📣</p>
      <div class="judge"><button class="big yes" data-act="top">⭐ Topped it!</button><button class="big no" data-act="fall">😅 Came off</button></div>`;
  },

  fell: () => {
    const R = S.round, C = COLOUR[R.colour];
    return `<h2>So close! 💪</h2>
      <p class="lead">Every great elf falls off sometimes. Have another go at ${C.name}, or swap turns?</p>
      <div class="judge"><button class="big go" data-act="retry">🔁 Another go</button><button class="big" data-act="next">🔄 Swap turns</button></div>`;
  },

  celebrate: () => {
    const R = S.round, C = COLOUR[R.colour], p = R.p;
    const lines = [`🎁 ${P(p)} topped <b style="color:${C.hex}">${C.name}</b>!`];
    if (R.rainbow) lines.push(`🌈 RAINBOW ELF! ${P(p)} has topped every colour!`);
    else if (R.newColour) lines.push(`✨ New colour for ${P(p)}!`);
    if (R.sleigh) lines.push('🎅 Ho ho ho! Santa flew by to see that!');
    const pr = progress(), left = [S.goal - pr.a, S.goal - pr.b];
    if (!S.session.star) lines.push(`🌟 Star: ${P(0)} needs ${Math.max(0, left[0])}, ${P(1)} needs ${Math.max(0, left[1])} more.`);
    return `<h2>Amazing! 🎉</h2><div class="cheer">${lines.map((l) => `<p>${l}</p>`).join('')}</div>
      <button class="big go" data-act="next">Swap! ${P(other(p))} climbs next ➜</button>`;
  },

  finale: () => `<h1 class="glow">🌟 You lit the star! 🌟</h1>
    <p class="lead">${P(0)} and ${P(1)}, what a team! The tree is shining for Christmas.</p>
    <div class="cheer"><p>🎁 ${S.session.presents.length} presents · 🔴 ${S.session.baubles.length} baubles</p>
    <p>⭐ ${P(0)}: ${mastered(0)} words · ${P(1)}: ${mastered(1)} words</p></div>
    <button class="big go" data-act="next">Keep climbing 🧗</button>
    <button data-act="party">🎆 More fireworks!</button>`,

  words: () => {
    const mark = (p, w) => { const m = S.mastery[p][w]; return !m ? '·' : m.last === 'ok' ? '⭐' : '🔁'; };
    return `<h2>Word list</h2><p class="small">⭐ spelled right last time · 🔁 practise again · · not tried. Tap a word to hear it.</p>
      <table class="wl"><tr><th></th><th>${P(0)}</th><th>${P(1)}</th></tr>
      ${WEEKS.filter((w) => S.weeks.includes(w.id)).map((wk) => `<tr><th colspan="3" class="wk">${wk.label} · ${esc(wk.pattern)}</th></tr>` +
        wk.families.flat().map((e) => {
          const w = e.replace(/^\*/, '').split('|')[0].replace(/[[\]]/g, '');
          return `<tr><td><button class="link" data-act="sayw" data-w="${w}">${marked(w)}</button></td><td>${mark(0, w)}</td><td>${mark(1, w)}</td></tr>`;
        }).join('')).join('')}</table>
      <button class="big go" data-act="home">Back</button>`;
  },

  settings: () => `<h2>Settings</h2>
    <label>Elf 1 <input id="n0" value="${esc(S.players[0])}"></label>
    <label>Elf 2 <input id="n1" value="${esc(S.players[1])}"></label>
    <h3>Weeks</h3><div class="checks">${WEEKS.map((w) => `<label><input type="checkbox" class="wk" value="${w.id}" ${S.weeks.includes(w.id) ? 'checked' : ''}> ${w.label}</label>`).join('')}</div>
    <h3>Colours at the wall</h3><div class="checks">${COLOURS.map((c) => `<label><input type="checkbox" class="cl" value="${c.id}" ${S.colours.includes(c.id) ? 'checked' : ''}> <i class="sw" style="--c:${c.hex}"></i>${c.name}</label>`).join('')}</div>
    <label>Climbs each to light the star <input id="goal" type="number" min="1" max="30" value="${S.goal}"></label>
    <label>Words per climb <input id="per" type="number" min="1" max="8" value="${S.perClimb}"></label>
    <button class="big go" data-act="saveset">Save</button>
    <div class="row"><button data-act="newsession">New session (keep ⭐)</button><button class="danger" data-act="wipe">Reset everything</button></div>`,
};

function render() {
  if (!screens[S.screen]) S.screen = 'home';
  $('#hud').innerHTML = hud();
  const ui = $('#ui');
  ui.className = `panel s-${S.screen}`;
  ui.innerHTML = screens[S.screen]();
  ui.scrollTop = 0;
  requestAnimationFrame(() => scene.setPanelFraction(Math.min(0.75, ui.offsetHeight / window.innerHeight)));
}

const actions = {
  setup() {
    const a = $('#n0').value.trim(), b = $('#n1').value.trim();
    if (!a || !b) { alert('Type both names!'); return; }
    S.players = [a, b]; S.screen = 'home'; save(); render();
  },
  home() { S.screen = S.screen === 'setup' ? 'setup' : 'home'; render(); },
  play() { S.screen = S.round ? (S.round.idx >= S.round.words.length ? 'climb' : 'word') : 'colour'; save(); render(); wake(); },
  how() { S.screen = 'how'; render(); },
  words() { S.screen = 'words'; render(); },
  settings() { S.screen = 'settings'; render(); },
  colour(el) { startRound(el.dataset.c); },
  swap() { snap(); S.session.climber = other(S.session.climber); save(); render(); },
  say() { const w = S.round.words[S.round.idx]; say(`${w}. ${BY_WORD[w].sentence} ${w}.`); },
  sayw(el) { const w = el.dataset.w; say(`${w}. ${BY_WORD[w].sentence}`); },
  yes() { judge(true); },
  no() { judge(false); },
  cover() { S.screen = 'word'; save(); render(); },
  top() { climbResult(true); },
  fall() { climbResult(false); },
  retry() { S.screen = 'climb'; save(); render(); },
  next() { endRound(true); },
  party() { scene.fireworks(10); sfx.star(); setTimeout(scene.sleigh, 600); },
  sound() { S.sound = !S.sound; save(); render(); },
  undo() {
    if (!undoStack.length) return;
    S = JSON.parse(undoStack.pop());
    save(); rebuildScene(); render();
  },
  saveset() {
    const a = $('#n0').value.trim(), b = $('#n1').value.trim();
    if (a && b) S.players = [a, b];
    const wk = [...document.querySelectorAll('.wk:checked')].map((x) => x.value);
    const cl = [...document.querySelectorAll('.cl:checked')].map((x) => x.value);
    if (wk.length) S.weeks = wk;
    if (cl.length) S.colours = cl;
    S.goal = Math.max(1, Math.min(30, +$('#goal').value || 6));
    S.perClimb = Math.max(1, Math.min(8, +$('#per').value || 4));
    S.screen = 'home'; save(); rebuildScene(); render();
  },
  newsession() {
    if (!confirm('Start a new session? The tree empties, but word stars are kept.')) return;
    snap(); S.session = freshSession(); S.round = null; S.screen = 'home'; save(); rebuildScene(); render();
  },
  wipe() {
    if (!confirm('Reset EVERYTHING, including word stars?')) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } S = defaults(); undoStack.length = 0; rebuildScene(); render();
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (ac && ac.state === 'suspended') ac.resume();
  actions[el.dataset.act]?.(el);
});

render();

// The hub's service worker caches this game for offline play at the wall.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('../../sw.js').catch(() => {});
}
