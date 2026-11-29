// input.js — keyboard (shared, two players) and mouse (menus, rematch).
// One file, one job: turn raw keys/clicks into per-fighter intents.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', heavy: 'KeyH', sweep: 'KeyC', special: 'KeyR',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', kick: 'KeyL', heavy: 'Semicolon', sweep: 'Comma', special: 'Slash',
};

export function makeInput() {
  return {
    keys: new Set(),       // currently held e.code values
    pressed: new Set(),    // e.code values pressed since last poll (edge)
    mouse: { x: 0, y: 0, clicked: false },
    anyKey: false,
  };
}

export function attachInput(input, canvas) {
  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(e.code)) input.pressed.add(e.code);
    input.keys.add(e.code);
    input.anyKey = true;
  };
  const up = (e) => input.keys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { input.keys.clear(); input.pressed.clear(); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
    input.anyKey = true;
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

// Fill a fighter's intent fields from its key map. Called once per frame.
export function pollFighter(input, keys, f) {
  const k = input.keys;
  const held = (code) => k.has(code);
  const hit = (code) => input.pressed.has(code);
  f.move = (held(keys.right) ? 1 : 0) - (held(keys.left) ? 1 : 0);
  f.wantJump = hit(keys.jump);
  f.wantBlock = held(keys.block);
  f.wantAttack = null;
  if (hit(keys.jab)) f.wantAttack = 'jab';
  else if (hit(keys.kick)) f.wantAttack = 'kick';
  else if (hit(keys.heavy)) f.wantAttack = 'heavy';
  else if (hit(keys.sweep)) f.wantAttack = 'sweep';
  else if (hit(keys.special)) f.wantAttack = 'special';
}

export function endPoll(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
