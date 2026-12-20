// Keyboard state: held keys, per-frame press edges, and readable flight-control axes.
const HANDLED = new Set([
  'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'KeyC', 'KeyR', 'KeyM',
  'KeyP', 'KeyH', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter',
  'Escape', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6',
  'KeyF', 'KeyT', 'KeyB', 'KeyV',
]);

export function createInput() {
  const down = new Set();
  const pressed = new Set();
  let anyGesture = false;

  const onDown = (e) => {
    if (HANDLED.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    down.add(e.code);
    pressed.add(e.code);
    anyGesture = true;
  };
  const onUp = (e) => {
    down.delete(e.code);
  };
  const onBlur = () => down.clear();
  window.addEventListener('keydown', onDown, { passive: false });
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);

  const held = (...codes) => codes.some((c) => down.has(c));
  const hit = (...codes) => codes.some((c) => pressed.has(c));

  return {
    held,
    hit,
    anyKeyDown: () => down.size > 0 || pressed.size > 0,
    consumeGesture() {
      const g = anyGesture;
      anyGesture = false;
      return g;
    },
    markGesture() { anyGesture = true; },
    axes() {
      return {
        pitch: (held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0),
        roll: (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0),
        yaw: (held('KeyE') ? 1 : 0) - (held('KeyQ') ? 1 : 0),
        throttleUp: held('KeyX') || hit('KeyX'),
        throttleDown: held('KeyZ') || hit('KeyZ'),
        boost: held('ShiftLeft', 'ShiftRight', 'Space'),
        brake: held('KeyB'),
        airbrake: held('KeyV'),
        flaps: hit('KeyF'),
      };
    },
    endFrame() {
      pressed.clear();
    },
  };
}
