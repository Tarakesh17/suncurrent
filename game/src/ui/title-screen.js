// Title screen: the contract board. Brand hero, six contract cards (01-06) + Free Flight card,
// lock/ready/best states with medals, TAKE OFF button, key legend and lock feedback.
import { CONTRACTS, CONTRACT_BY_ID, CONTRACT_ORDER, isUnlocked as contractUnlocked, medalFor } from '../data/contracts.js';

const FREE_ID = 'free';
const BOARD_ORDER = [...CONTRACT_ORDER, FREE_ID];

export function createTitleScreen(el, { getBest, onSelect, onStart } = {}) {
  const readBest = typeof getBest === 'function' ? getBest : () => null;
  el.classList.add('screen', 'title-screen');
  el.innerHTML = `
    <div class="title-hero">
      <span class="brand-kicker">KESTREL ISLES · BUSH FLYING ARCADE</span>
      <h1 class="brand">SUN<em>CURRENT</em></h1>
      <div class="brand-sub">TRADE THE WIND LANES</div>
      <p class="brand-tag">Six contracts across the Kestrel Isles — or open skies with no clock. Ride the gold trade for a surge and a fuel refill, catch blue updrafts to climb free; dark shear lanes drag you back.</p>
    </div>
    <div class="contract-board">
      <div class="mission-row" role="group" aria-label="Campaign contracts">
        ${CONTRACTS.map((m) => `
          <button class="mission-card" type="button" data-id="${m.id}">
            <span class="mission-art" aria-hidden="true"></span>
            <span class="mission-lock" aria-hidden="true">LOCKED</span>
            <span class="mission-num">CONTRACT ${m.num}</span>
            <div class="mission-name">${m.title}</div>
            <div class="mission-desc">${m.tagline}</div>
            <div class="mission-best" data-best="${m.id}"></div>
          </button>
        `).join('')}
      </div>
      <button class="free-card" type="button" data-id="free">
        <span class="free-art" aria-hidden="true">✦</span>
        <span class="free-copy">
          <span class="free-kicker">FREE FLIGHT · OPEN SKIES</span>
          <span class="free-desc">No clock. 10 landmarks, 12 wind tokens, 4 skies (T).</span>
        </span>
        <span class="mission-best free-best" data-best="free">ALWAYS UNLOCKED · <kbd>F</kbd></span>
      </button>
    </div>
    <div class="title-cta">
      <div class="title-status" role="status" aria-live="polite"></div>
      <div class="title-cta-row">
        <button class="takeoff-btn" type="button" data-action="start">TAKE OFF ▶</button>
        <span class="title-keys"><kbd>←</kbd><kbd>→</kbd> or click · <kbd>Enter</kbd> take off · <kbd>1</kbd>–<kbd>6</kbd> contracts · <kbd>F</kbd> flaps in flight · <kbd>F</kbd> free flight · <kbd>T</kbd> sky in free</span>
      </div>
      <!-- Measured at the 1280x720 capture size: 965 px in a 1203 px CTA (Arial fallback 990 px); 718/737 at the 768 px responsive size. Keep one line. -->
      <div class="title-credit">W/S PITCH · A/D / ←→ BANK · Q/E RUDDER · X/Z THROTTLE · SHIFT BOOST · B BRAKE · F FLAPS · V AIRBRAKE · C CAM · R RESTART · ESC PAUSE</div>
    </div>
  `;

  let selected = CONTRACT_ORDER[0];
  const cardEls = [...el.querySelectorAll('.mission-card')];
  const freeEl = el.querySelector('.free-card');
  const itemEls = [...cardEls, freeEl];
  const startBtn = el.querySelector('.takeoff-btn');
  const statusEl = el.querySelector('.title-status');
  const boardEl = el.querySelector('.contract-board');
  const creditEl = el.querySelector('.title-credit');
  const pulseTimers = new Map();

  // overlay.css is frozen: on very short viewports (768x480) trim vertical gaps just enough to keep
  // the credit line inside the viewport instead of below the fold.
  function fitTitle() {
    if (el.classList.contains('hidden')) return;
    el.style.gap = '';
    el.style.paddingBottom = '';
    if (boardEl) boardEl.style.gap = '';
    if (creditEl) creditEl.style.lineHeight = '';
    if (el.scrollHeight > window.innerHeight + 0.5) {
      el.style.gap = '0px';
      el.style.paddingBottom = '0px';
      if (creditEl) creditEl.style.lineHeight = '1';
      if (boardEl) boardEl.style.gap = '3px';
    }
  }

  function unlocked(id) {
    if (id === FREE_ID) return true;
    return contractUnlocked(id, readBest);
  }

  function lockedMessage(id) {
    const def = CONTRACT_BY_ID[id];
    const prev = def && def.unlock ? CONTRACT_BY_ID[def.unlock] : null;
    return `LOCKED — WIN ${prev ? prev.title.toUpperCase() : 'THE PREVIOUS CONTRACT'} FIRST`;
  }

  function bestEntry(id) {
    const b = readBest(id);
    return b && typeof b.score === 'number' ? b : null;
  }

  function applySelected() {
    itemEls.forEach((node) => node.classList.toggle('selected', node.dataset.id === selected));
  }

  function setTitleStatus(text = '') {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('show', !!text);
  }

  function flashCard(id) {
    const node = itemEls.find((n) => n.dataset.id === id);
    if (!node) return;
    clearTimeout(pulseTimers.get(node));
    node.classList.remove('pulse');
    void node.offsetWidth;
    node.classList.add('pulse');
    pulseTimers.set(node, setTimeout(() => node.classList.remove('pulse'), 560));
  }

  function refreshBest() {
    cardEls.forEach((card) => {
      const id = card.dataset.id;
      const def = CONTRACT_BY_ID[id];
      if (!def) return;
      const locked = !unlocked(id);
      const best = bestEntry(id);
      const tag = card.querySelector('.mission-best');
      card.classList.toggle('locked', locked);
      card.classList.toggle('cleared', !locked && !!best);
      card.classList.toggle('ready', !locked && !best);
      card.dataset.state = locked ? 'locked' : best ? 'cleared' : 'ready';
      card.setAttribute('aria-disabled', locked ? 'true' : 'false');
      if (tag) {
        if (locked) {
          const prev = def.unlock ? CONTRACT_BY_ID[def.unlock] : null;
          tag.textContent = `LOCKED · WIN ${prev ? prev.title.toUpperCase() : 'THE PREVIOUS CONTRACT'}`;
        } else if (best) {
          const grade = String(best.grade || 'C').toUpperCase();
          tag.textContent = `BEST · ${best.score.toLocaleString('en-US')} PTS · ${grade} · ${medalFor(grade).label}`;
        } else {
          tag.textContent = `READY · S PAR ${def.cuts[0].toLocaleString('en-US')} PTS`;
        }
      }
    });
    if (freeEl) {
      freeEl.classList.remove('locked');
      freeEl.classList.add('ready');
      freeEl.dataset.state = 'free';
      freeEl.setAttribute('aria-disabled', 'false');
    }
  }

  // Select an item: highlight it, notify the game (selectedMission) and clear lock feedback.
  function select(id) {
    if (!BOARD_ORDER.includes(id)) return false;
    selected = id;
    applySelected();
    setTitleStatus('');
    if (typeof onSelect === 'function') onSelect(id);
    return true;
  }

  // Public selection used by the game when a run starts (no onSelect callback, like the old board).
  function setSelected(id) {
    if (!BOARD_ORDER.includes(id)) return false;
    selected = id;
    applySelected();
    return true;
  }

  // Click/Enter/dblclick start: locked contracts pulse, show status and never call onStart.
  function selectAndStart(id) {
    if (!BOARD_ORDER.includes(id)) return false;
    if (!unlocked(id)) {
      selected = id;
      applySelected();
      if (typeof onSelect === 'function') onSelect(id);
      setTitleStatus(lockedMessage(id));
      flashCard(id);
      return false;
    }
    selected = id;
    applySelected();
    setTitleStatus('');
    if (typeof onSelect === 'function') onSelect(id);
    if (typeof onStart === 'function') onStart(id);
    return true;
  }

  function startSelected() {
    return selectAndStart(selected);
  }

  function handleClick(id) {
    if (!BOARD_ORDER.includes(id)) return false;
    select(id);
    if (!unlocked(id)) {
      setTitleStatus(lockedMessage(id));
      flashCard(id);
      return false;
    }
    return true;
  }

  function move(dir = 1) {
    const idx = BOARD_ORDER.indexOf(selected);
    const step = dir < 0 ? -1 : 1;
    const next = idx < 0 ? 0 : (idx + step + BOARD_ORDER.length) % BOARD_ORDER.length;
    const id = BOARD_ORDER[next];
    select(id);
    return id;
  }

  function quickStart(key) {
    let id = key;
    const digits = typeof key === 'number' ? String(key) : String(key || '');
    if (/^[1-6]$/.test(digits)) id = CONTRACT_ORDER[Number(digits) - 1];
    else if (digits === 'f' || digits === 'F' || digits === 'free') id = FREE_ID;
    if (!BOARD_ORDER.includes(id)) return false;
    return selectAndStart(id);
  }

  itemEls.forEach((node) => {
    node.addEventListener('click', () => handleClick(node.dataset.id));
    node.addEventListener('dblclick', () => selectAndStart(node.dataset.id));
  });
  startBtn.addEventListener('click', () => startSelected());

  function show() {
    refreshBest();
    applySelected();
    setTitleStatus('');
    el.classList.remove('hidden');
    fitTitle();
  }
  function hide() {
    el.classList.add('hidden');
  }

  window.addEventListener('resize', fitTitle);
  refreshBest();
  applySelected();
  fitTitle();

  return {
    el,
    show,
    hide,
    isVisible: () => !el.classList.contains('hidden'),
    setSelected,
    select,
    selectAndStart,
    quickStart,
    startSelected,
    move,
    cycle: move,
    getSelected: () => selected,
    refreshBest,
    isUnlocked: unlocked,
  };
}
