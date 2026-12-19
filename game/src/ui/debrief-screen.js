// Debrief panel: win or loss summary with score, grade, stats grid and retry/next/select buttons.
import { MISSION_BY_ID, MISSIONS } from '../data/missions.js';

export function createDebriefScreen(el, { onRetry, onNext, onSelect, onTitle }) {
  el.classList.add('screen', 'debrief-screen', 'hidden');
  let visible = false;

  function show(run, state, best) {
    const won = run.outcome === 'won';
    el.classList.toggle('loss', !won);
    el.classList.toggle('win', won);
    const next = won ? MISSIONS[MISSIONS.findIndex((m) => m.id === run.id) + 1] : null;
    const stats = (run.stats || []).slice(0, 6).map((s) => `
      <div class="stat-cell">
        <div class="stat-label">${s.label}</div>
        <div class="stat-value">${s.value}</div>
      </div>
    `).join('');
    const grade = won ? run.grade : '—';
    const scoreText = won ? Math.round(run.score).toLocaleString('en-US') : '—';
    const kicker = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
    const title = won ? run.winTitle : run.failTitle;
    const body = won ? run.blurb : run.failCause;
    const tip = !won && run.failTip ? `<div class="debrief-tip"><strong>TIP</strong> ${run.failTip}</div>` : '';
    const bestLine = won && best ? `PERSONAL BEST · ${best.score.toLocaleString('en-US')} · ${best.grade}` : '';
    const missionName = MISSION_BY_ID[run.id] ? MISSION_BY_ID[run.id].title : run.id;

    el.innerHTML = `
      <div class="debrief-panel" role="dialog" aria-label="${kicker}">
        <div class="debrief-kicker">${kicker} · ${missionName.toUpperCase()}</div>
        <div class="debrief-title">${title}</div>
        <p class="debrief-cause">${body}</p>
        <div class="score-row">
          <div class="score-big">${scoreText}</div>
          <div class="score-col">
            <div class="score-label">${won ? 'FINAL SCORE' : 'NO SCORE THIS RUN'}</div>
            <div class="score-best">${bestLine || (won ? 'KESTREL ISLES FLIGHT LOG' : 'SHAKE IT OFF AND GO AGAIN')}</div>
          </div>
          <div class="grade-chip">${won ? `GRADE ${grade}` : 'NO GRADE'}</div>
        </div>
        <div class="stats-grid">${stats}</div>
        ${tip}
        <div class="debrief-actions">
          <button type="button" class="primary" data-act="retry">RETRY <small>R</small></button>
          ${next ? `<button type="button" class="primary" data-act="next">NEXT · ${next.title.toUpperCase()} <small>ENTER</small></button>` : ''}
          <button type="button" data-act="select">MISSION SELECT</button>
          <button type="button" data-act="title">TITLE</button>
        </div>
      </div>
    `;
    el.querySelector('[data-act="retry"]').addEventListener('click', () => onRetry());
    el.querySelector('[data-act="select"]').addEventListener('click', () => onSelect());
    el.querySelector('[data-act="title"]').addEventListener('click', () => onTitle());
    const nextBtn = el.querySelector('[data-act="next"]');
    if (nextBtn) nextBtn.addEventListener('click', () => onNext(next.id));
    el.classList.remove('hidden');
    visible = true;
    el._nextId = next ? next.id : null;
  }

  function hide() {
    el.classList.add('hidden');
    visible = false;
  }

  return { el, show, hide, isVisible: () => visible, nextId: () => el._nextId || null };
}
