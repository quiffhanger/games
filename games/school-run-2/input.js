// Touch + keyboard input for School Run 2.
//
// The whole screen is the controller, so small thumbs never miss: the left
// half moves (split between the two arrows), the right half jumps, and a
// circle around the action button triggers the special move.
//
// The game is always landscape. When the phone is held upright the stage is
// rotated with CSS, and `toGame` maps touches back into game space.

export function bindInput(root, layout) {
  const state = {
    left: false, right: false, jump: false,
    jumpTap: false,     // a fresh jump press this frame (cleared by the game)
    actionTap: false,   // a fresh action press this frame
  };

  const keys = { left: false, right: false, jump: false };
  const touchZones = new Map(); // touch id -> zone
  let mouseZone = null;

  function zoneAt(clientX, clientY) {
    const { rotated, w, h, viewW } = layout();
    const gx = rotated ? clientY : clientX;
    const gy = rotated ? viewW - clientX : clientY;
    if (gx < w * 0.5) return gx < w * 0.19 ? 'left' : 'right';
    const ax = w - 196, ay = h - 62;
    if (Math.hypot(gx - ax, gy - ay) < 56) return 'action';
    return 'jump';
  }

  function refresh() {
    const zones = [...touchZones.values()];
    if (mouseZone) zones.push(mouseZone);
    state.left = keys.left || zones.includes('left');
    state.right = keys.right || zones.includes('right');
    state.jump = keys.jump || zones.includes('jump');
    for (const el of root.querySelectorAll('[data-zone]')) {
      el.classList.toggle('is-down', zones.includes(el.dataset.zone));
    }
  }

  function press(zone) {
    if (zone === 'jump') state.jumpTap = true;
    if (zone === 'action') state.actionTap = true;
  }

  const isUi = (e) => e.target.closest && e.target.closest('.sr2-ui, .sr2-overlay');

  function onTouch(e) {
    if (isUi(e)) return;
    e.preventDefault();
    const seen = new Set();
    for (const t of e.touches) {
      seen.add(t.identifier);
      const z = zoneAt(t.clientX, t.clientY);
      const prev = touchZones.get(t.identifier);
      if (prev === undefined) press(z);
      // Sliding between the arrows is fine; sliding onto jump/action is not a new press.
      if (prev === undefined || ((prev === 'left' || prev === 'right') && (z === 'left' || z === 'right'))) {
        touchZones.set(t.identifier, z);
      }
    }
    for (const id of [...touchZones.keys()]) if (!seen.has(id)) touchZones.delete(id);
    refresh();
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    root.addEventListener(type, onTouch, { passive: false });
  }

  root.addEventListener('mousedown', (e) => {
    if (isUi(e)) return;
    mouseZone = zoneAt(e.clientX, e.clientY);
    press(mouseZone);
    refresh();
  });
  window.addEventListener('mouseup', () => { mouseZone = null; refresh(); });
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  function key(e, down) {
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': keys.left = down; break;
      case 'ArrowRight': case 'd': case 'D': keys.right = down; break;
      case 'ArrowUp': case 'w': case 'W': case ' ':
        if (down && !keys.jump) state.jumpTap = true;
        keys.jump = down;
        break;
      case 'x': case 'X': case 'Shift': case 'Enter':
        if (down && !e.repeat) state.actionTap = true;
        break;
      default: return;
    }
    if (!isUi(e)) e.preventDefault();
    refresh();
  }
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.jump = false;
    touchZones.clear();
    mouseZone = null;
    refresh();
  });

  return state;
}
