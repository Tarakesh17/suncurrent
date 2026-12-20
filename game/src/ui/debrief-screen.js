// Debrief panel: campaign win/loss summary (score, grade, stats, retry/next/select/title) or the
// Free Flight flight log (no grade chip, no fail screen, no NEXT contract).
import { CONTRACT_BY_ID, CONTRACT_ORDER } from '../data/contracts.js';

export function createDebriefScreen(el, { onRetry, onNext, onSelect, onTitle } = {}) {
  el.classList.add('screen', 'debrief-screen', 'hidden');
  let visible = false;

  function statsMarkup(stats) {
    return (stats || []).slice(0, 6).map((s) => `
      <div class="stat-cell">
        <div class="stat-label">${s.label}</div>
        <div class="stat-value">${s.value}</div>
      </div>
    `).join('');
  }

  function statsFromLog(run) {
    const l = run.freeLog || {};
    const tk = run.takeoff;
    const td = run.touchdown;
    return [
      { label: 'DISTANCE', value: `${((l.distance || 0) / 1000).toFixed(1)} km` },
      { label: 'LANDMARKS', value: `${l.discoveries || 0} / 10` },
      { label: 'TOKENS', value: `${l.tokens || 0} / 12` },
      { label: 'TAKEOFF', value: tk ? `${tk.grade || '—'} · ${Math.round(tk.liftoffSpeed || 0)} kt` : '—' },
      { label: 'LANDING', value: td && td.quality ? td.quality : '—' },
      { label: 'LANDINGS', value: String(l.landings || 0) },
    ];
  }

  function freeBestLine(run, best) {
    const b = best || (run && run.bestLog) || null;
    if (!b) return 'NO FLIGHT LOG YET';
    const score = typeof b === 'number' ? b : b.score;
    if (typeof score !== 'number') return 'FLIGHT LOG SAVED';
    let line = `BEST FLIGHT LOG · ${Math.round(score).toLocaleString('en-US')} PTS`;
    if (typeof b === 'object' && typeof b.discoveries === 'number') line += ` · ${b.discoveries}/10 LANDMARKS`;
    return line;
  }

  function freeBestShort(run, best) {
    const b = best || (run && run.bestLog) || null;
    if (!b) return 'NO FLIGHT LOG YET';
    const score = typeof b === 'number' ? b : b.score;
    return typeof score === 'number' ? `BEST · ${Math.round(score).toLocaleString('en-US')} PTS` : 'FLIGHT LOG SAVED';
  }

  function wire(next) {
    const retryBtn = el.querySelector('[data-act="retry"]');
    if (retryBtn) retryBtn.addEventListener('click', () => onRetry && onRetry());
    const selectBtn = el.querySelector('[data-act="select"]');
    if (selectBtn) selectBtn.addEventListener('click', () => onSelect && onSelect());
    const titleBtn = el.querySelector('[data-act="title"]');
    if (titleBtn) titleBtn.addEventListener('click', () => onTitle && onTitle());
    const nextBtn = el.querySelector('[data-act="next"]');
    if (nextBtn && next) nextBtn.addEventListener('click', () => onNext && onNext(next.id));
    el.classList.remove('hidden');
    visible = true;
    el._nextId = next ? next.id : null;
    fit();
  }

  // Small-viewport fit (overlay.css is frozen): shorten the personal-best line before it runs
  // under the grade chip, and let the panel widen / the screen scroll when taller than the viewport.
  function fit() {
    if (!visible) return;
    const panel = el.querySelector('.debrief-panel');
    if (!panel) return;
    const best = el.querySelector('.score-best');
    if (best) {
      const full = best.dataset.full || best.textContent;
      best.dataset.full = full;
      best.textContent = full;
      if (best.scrollWidth > best.clientWidth + 0.5 && best.dataset.short) best.textContent = best.dataset.short;
    }
    panel.style.width = '';
    panel.style.alignSelf = '';
    el.style.overflowY = '';
    if (panel.getBoundingClientRect().height + 0.06 * window.innerHeight > window.innerHeight) {
      panel.style.width = 'min(596px, 92vw)';
      panel.style.alignSelf = 'flex-start';
      el.style.overflowY = 'auto';
    }
  }

  function showFree(run, state, best) {
    el.classList.remove('loss');
    el.classList.add('free', 'free-debrief');
    el.classList.toggle('win', run.outcome === 'won');
    const won = run.outcome === 'won';
    const stats = run.stats && run.stats.length ? run.stats : statsFromLog(run);
    const title = run.winTitle || (won ? 'Flight logged' : 'Flight ended');
    const body = run.blurb || run.failCause || '';
    const tip = run.failTip ? `<div class="debrief-tip"><strong>NOTE</strong> ${run.failTip}</div>` : '';
    const scoreText = Math.round(run.score || 0).toLocaleString('en-US');
    // The headline is always the log itself ("Flight Log"); the kicker carries the mood instead of repeating it.
    const kicker = won ? 'FREE FLIGHT · OPEN SKIES' : 'FREE FLIGHT · FLIGHT ENDED';
    el.innerHTML = `
      <div class="debrief-panel flight-log-panel" role="dialog" aria-label="FREE FLIGHT · FLIGHT LOG">
        <div class="debrief-kicker">${kicker}</div>
        <div class="debrief-title">${title}</div>
        <p class="debrief-cause">${body}</p>
        <div class="score-row">
          <div class="score-big">${scoreText}</div>
          <div class="score-col">
            <div class="score-label">FLIGHT SCORE</div>
            <div class="score-best" data-short="${freeBestShort(run, best)}">${freeBestLine(run, best)}</div>
          </div>
        </div>
        <div class="stats-grid">${statsMarkup(stats)}</div>
        ${tip}
        <div class="debrief-actions">
          <button type="button" class="primary" data-act="retry">FLY AGAIN <small>R</small></button>
          <button type="button" data-act="select">CONTRACT BOARD</button>
          <button type="button" data-act="title">TITLE</button>
        </div>
      </div>
    `;
    wire(null);
  }

  function show(run, state, best) {
    if (!run) return;
    if (run.id === 'free') {
      showFree(run, state, best);
      return;
    }
    const won = run.outcome === 'won';
    el.classList.remove('free', 'free-debrief');
    el.classList.toggle('loss', !won);
    el.classList.toggle('win', won);
    const idx = CONTRACT_ORDER.indexOf(run.id);
    const next = won && idx >= 0 && idx + 1 < CONTRACT_ORDER.length ? CONTRACT_BY_ID[CONTRACT_ORDER[idx + 1]] : null;
    const stats = statsMarkup(run.stats);
    const grade = won ? run.grade : '—';
    const scoreText = won ? Math.round(run.score).toLocaleString('en-US') : '—';
    const kicker = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
    const title = won ? run.winTitle : run.failTitle;
    const body = won ? run.blurb : run.failCause;
    const tip = !won && run.failTip ? `<div class="debrief-tip"><strong>TIP</strong> ${run.failTip}</div>` : '';
    const bestLine = won && best && typeof best.score === 'number'
      ? `PERSONAL BEST · ${best.score.toLocaleString('en-US')} · ${best.grade}` : '';
    const bestShort = won && best && typeof best.score === 'number'
      ? `BEST · ${best.score.toLocaleString('en-US')} · ${best.grade}`
      : won ? 'KESTREL ISLES' : 'SHAKE IT OFF';
    const missionName = CONTRACT_BY_ID[run.id] ? CONTRACT_BY_ID[run.id].title : run.id;

    el.innerHTML = `
      <div class="debrief-panel" role="dialog" aria-label="${kicker}">
        <div class="debrief-kicker">${kicker} · ${missionName.toUpperCase()}</div>
        <div class="debrief-title">${title}</div>
        <p class="debrief-cause">${body}</p>
        <div class="score-row">
          <div class="score-big">${scoreText}</div>
          <div class="score-col">
            <div class="score-label">${won ? 'FINAL SCORE' : 'NO SCORE THIS RUN'}</div>
            <div class="score-best" data-short="${bestShort}">${bestLine || (won ? 'KESTREL ISLES FLIGHT LOG' : 'SHAKE IT OFF AND GO AGAIN')}</div>
          </div>
          <div class="grade-chip">${won ? `GRADE ${grade}` : 'NO GRADE'}</div>
        </div>
        <div class="stats-grid">${stats}</div>
        ${tip}
        <div class="debrief-actions">
          <button type="button" class="primary" data-act="retry">RETRY <small>R</small></button>
          ${next ? `<button type="button" class="primary" data-act="next">NEXT CONTRACT · ${next.title.toUpperCase()} <small>ENTER</small></button>` : ''}
          <button type="button" data-act="select">MISSION SELECT</button>
          <button type="button" data-act="title">TITLE</button>
        </div>
      </div>
    `;
    wire(next);
  }

  function hide() {
    el.classList.add('hidden');
    visible = false;
  }

  window.addEventListener('resize', fit);

  return { el, show, hide, isVisible: () => visible, nextId: () => el._nextId || null };
}
