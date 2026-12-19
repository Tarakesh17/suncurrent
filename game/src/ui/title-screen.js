// Title screen: brand hero, three selectable mission cards with best grades, and the TAKE OFF button.
import { MISSIONS } from '../data/missions.js';

const MISSION_NOTES = {
  rings: 'Best: —',
  courier: 'Best: —',
  landing: 'Best: —',
};

export function createTitleScreen(el, { getBest, onSelect, onStart }) {
  el.classList.add('screen', 'title-screen');
  el.innerHTML = `
    <div class="title-hero">
      <span class="brand-kicker">KESTREL ISLES · BUSH FLYING ARCADE</span>
      <h1 class="brand">SUN<em>CURRENT</em></h1>
      <div class="brand-sub">TRADE THE WIND LANES</div>
      <p class="brand-tag">Thread gold rings, drop island mail and land in a crosswind. Ride the gold trade for a surge and a fuel refill, catch blue updrafts to climb free — dark shear lanes drag you back.</p>
    </div>
    <div class="mission-row" role="group" aria-label="Choose a mission">
      ${MISSIONS.map((m) => `
        <button class="mission-card" type="button" data-id="${m.id}">
          <span class="mission-art" aria-hidden="true"></span>
          <span class="mission-num">MISSION ${m.num}</span>
          <div class="mission-name">${m.title}</div>
          <div class="mission-desc">${m.tagline}</div>
          <div class="mission-best" data-best="${m.id}">${MISSION_NOTES[m.id]}</div>
        </button>
      `).join('')}
    </div>
    <div class="title-cta">
      <div class="title-cta-row">
        <button class="takeoff-btn" type="button" data-action="start">TAKE OFF ▶</button>
        <span class="title-keys"><kbd>←</kbd><kbd>→</kbd> or click a mission · <kbd>Enter</kbd> take off · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> quick start</span>
      </div>
      <div class="title-credit">FLY WITH W / S · A / D · ← / → · Z / X · SHIFT · C CAMERA · R RESTART · ESC PAUSE</div>
    </div>
  `;
  let selected = 'rings';

  const cards = [...el.querySelectorAll('.mission-card')];
  const startBtn = el.querySelector('.takeoff-btn');

  function renderSelection() {
    cards.forEach((c) => c.classList.toggle('selected', c.dataset.id === selected));
  }
  function refreshBest() {
    cards.forEach((c) => {
      const tag = c.querySelector('.mission-best');
      const b = getBest(c.dataset.id);
      tag.textContent = b ? `BEST · ${b.score.toLocaleString('en-US')} PTS · ${b.grade}` : 'NOT FLOWN YET';
    });
  }
  cards.forEach((c) => {
    c.addEventListener('click', () => {
      selected = c.dataset.id;
      renderSelection();
      onSelect(selected);
    });
    c.addEventListener('dblclick', () => onStart(selected));
  });
  startBtn.addEventListener('click', () => onStart(selected));

  function show() {
    refreshBest();
    renderSelection();
    el.classList.remove('hidden');
  }
  function hide() {
    el.classList.add('hidden');
  }
  function setSelected(id) {
    if (MISSIONS.some((m) => m.id === id)) {
      selected = id;
      renderSelection();
    }
  }
  function cycle(dir) {
    const idx = MISSIONS.findIndex((m) => m.id === selected);
    const next = (idx + dir + MISSIONS.length) % MISSIONS.length;
    selected = MISSIONS[next].id;
    renderSelection();
    onSelect(selected);
  }
  function getSelected() { return selected; }

  return { el, show, hide, setSelected, cycle, getSelected, refreshBest, isVisible: () => !el.classList.contains('hidden') };
}
