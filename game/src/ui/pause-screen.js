// Pause overlay: resume, restart or return to mission select, plus a compact control reference.
export function createPauseScreen(el, { onResume, onRestart, onSelect }) {
  el.classList.add('screen', 'pause-screen', 'hidden');
  el.innerHTML = `
    <div class="pause-panel" role="dialog" aria-label="Paused">
      <div class="pause-title">PAUSED</div>
      <div class="pause-keys">
        <div><kbd>W</kbd>/<kbd>S</kbd> climb / dive &nbsp; <kbd>A</kbd>/<kbd>D</kbd> or <kbd>←</kbd>/<kbd>→</kbd> bank &nbsp; <kbd>Q</kbd>/<kbd>E</kbd> rudder</div>
        <div><kbd>Z</kbd>/<kbd>X</kbd> throttle · <kbd>Shift</kbd> boost · <kbd>B</kbd> wheel brake / park · <kbd>F</kbd> flaps (UP·TO·LAND) · <kbd>V</kbd> airbrake</div>
        <div><kbd>C</kbd> camera · <kbd>R</kbd> restart · <kbd>F</kbd> free flight (title) · <kbd>T</kbd> sky (free) · <kbd>1</kbd>–<kbd>6</kbd> contracts</div>
        <div>Gold lane = surge + fuel &nbsp; · &nbsp; Blue = updraft &nbsp; · &nbsp; Dark = headwind</div>
      </div>
      <div class="debrief-actions pause-actions">
        <button type="button" class="primary" data-act="resume">RESUME <small>ESC</small></button>
        <button type="button" data-act="restart">RESTART <small>R</small></button>
        <button type="button" data-act="select">MISSION SELECT</button>
      </div>
    </div>
  `;
  el.querySelector('[data-act="resume"]').addEventListener('click', () => onResume());
  el.querySelector('[data-act="restart"]').addEventListener('click', () => onRestart());
  el.querySelector('[data-act="select"]').addEventListener('click', () => onSelect());

  return {
    el,
    show() { el.classList.remove('hidden'); },
    hide() { el.classList.add('hidden'); },
    isVisible: () => !el.classList.contains('hidden'),
  };
}
