// Emberfall Isle — keyboard and mouse input: WASD or arrows to move, click
// to gather or strike, E to eat, 1/2/3 to craft, Enter to start, R to retry.
export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
    pressed: new Set(),
  };
}

export function attachInput(input, canvas) {
  const keyName = (event) => event.key.toLowerCase();
  window.addEventListener('keydown', (event) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(keyName(event))) event.preventDefault();
    if (!event.repeat) input.pressed.add(keyName(event));
    input.keys.add(keyName(event));
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
  });
  window.addEventListener('pointerup', () => {
    input.mouse.down = false;
  });
}

export function moveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) dx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) dy += 1;
  return { dx, dy };
}

export function consumePress(input, key) {
  if (input.pressed.has(key)) {
    input.pressed.delete(key);
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    return true;
  }
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
