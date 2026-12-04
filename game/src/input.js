// Keyboard and mouse, reduced to the four verbs the world understands.
// WASD/arrows steer, Space or a click fires the scan pulse, E collects,
// Enter starts, R restarts. Edge flags (scan/collect) fire once per press
// and the caller clears them after the tick that reads them.

/** Track keys and clicks on a canvas; returns the live input state. */
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    thrustX: 0,
    thrustY: 0,
    scan: false,
    collect: false,
    start: false,
    restart: false,
  };

  const updateThrust = () => {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    state.thrustX = len > 0 ? x / len : 0;
    state.thrustY = len > 0 ? y / len : 0;
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      state.scan = true;
      event.preventDefault();
    }
    if (event.code === 'KeyE') state.collect = true;
    if (event.code === 'Enter') state.start = true;
    if (event.code === 'KeyR') state.restart = true;
    updateThrust();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    updateThrust();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    updateThrust();
  });

  // A click anywhere fires the scan pulse (and starts from the title).
  canvas.addEventListener('pointerdown', () => {
    state.scan = true;
    state.start = true;
  });

  return state;
}

/** Clear the one-shot flags after the tick that read them. */
export function clearEdgeFlags(state) {
  state.scan = false;
  state.collect = false;
  state.start = false;
  state.restart = false;
}
