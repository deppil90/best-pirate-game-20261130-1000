// input.js — keyboard and mouse, kept in one small state object the game
// loop reads each tick. Arrow keys or WASD steer, Space fires a broadside,
// P pauses, R restarts, M mutes, and a mouse click fires toward that side.
export function makeInput() {
  return {
    keys: new Set(),
    turn: 0,
    sailTrim: 0,
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    clickX: 0,
    clickY: 0,
    pressed: new Set(),
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.clicked = true;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
}

export function pollInput(input) {
  const keys = input.keys;
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  input.turn = (right ? 1 : 0) - (left ? 1 : 0);
  input.sailTrim = (up ? 1 : 0) - (down ? 1 : 0);
}

export function consumePress(input, key) {
  const hit = input.pressed.has(key);
  if (hit) input.pressed.delete(key);
  return hit;
}

export function clearPresses(input) {
  input.pressed.clear();
}

export function consumeClick(input) {
  const hit = input.clicked;
  input.clicked = false;
  return hit ? { x: input.clickX, y: input.clickY } : null;
}

export function isDown(input, key) {
  return input.keys.has(key);
}
