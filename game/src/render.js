// Renders every screen from the game state: the cover, a round in play, the answer feedback
// panel, and the end screen with its recap. It also owns the HUD numbers. Screens are rebuilt
// only when their shape changes; a typed letter repaints the slots and clock in place.

import { WORKED_EXAMPLE } from './words.js';
import { KEY_ROWS } from './input.js';
import { START_HEARTS, STREAK_BONUS, HINT_HEARTS, TIME_BONUS } from './game.js';

const HEARTS = START_HEARTS;

let lastKey = '';

const clock = (seconds) => {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const slots = (word, answer, mode = 'live') => {
  const cells = [];
  for (let i = 0; i < answer.length; i += 1) {
    const letter = word[i] ?? '';
    const filled = letter !== '';
    const state = mode !== 'live' && filled ? ` ${mode}` : filled ? ' filled' : ' empty';
    cells.push(`<span class="letter-slot${state}" data-slot="${i}" tabindex="${i === 0 ? '0' : '-1'}">${letter}</span>`);
  }
  return `<span class="slots" role="group" aria-label="answer, ${answer.length} letters">${cells.join('')}</span>`;
};

const sentenceGap = (text, index) => {
  const [before, after] = text.split('___');
  return `
    <article class="sentence-card">
      <span class="sentence-no">${index + 1}</span>
      <p class="sentence">${before}<span class="sentence-gap" aria-hidden="true"></span>${after ?? ''}</p>
    </article>`;
};

const rating = (solved, total) => {
  if (solved >= total) return 'PERFECT RUN';
  if (solved >= total - 2) return 'SHARP SHOOTER';
  if (solved >= Math.ceil(total / 2)) return 'WORD HUNTER';
  if (solved >= 1) return 'WARMING UP';
  return 'BRAVE START';
};

const heartsMarkup = (hearts) =>
  Array.from({ length: HEARTS }, (_, i) => `<span class="heart${i < hearts ? ' full' : ''}">${i < hearts ? '♥' : '♡'}</span>`).join('');

export function updateHud(state) {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el !== null) el.textContent = value;
  };
  const total = state.rounds.length;
  set('hud-score', String(state.score));
  set('hud-streak', `×${state.streak}`);
  // At the end, name the round the run actually finished on: the last one played when the
  // ten rounds are done, otherwise the round that broke it.
  const roundShown = state.phase === 'end' ? Math.max(state.roundIndex + 1, state.results.length, 1) : state.roundIndex + 1;
  set('hud-round', `${Math.min(roundShown, total)}/${total}`);
  set('hud-time', clock(state.timeLeft));
  const roundEl = document.getElementById('hud-round');
  const timeEl = document.getElementById('hud-time');
  const heartsEl = document.getElementById('hud-hearts');
  if (heartsEl !== null) heartsEl.innerHTML = heartsMarkup(state.hearts);
  if (timeEl !== null) timeEl.classList.toggle('low', state.timeLeft <= 20 && state.phase === 'play');
  if (roundEl !== null) roundEl.classList.toggle('done', state.phase === 'end');
}

/* ---------------------------------------------------------------- cover */

/** The worked example as a micro-tutorial: ghost fingers type BARK into the shared blank. */
const tutorialSlots = (word) =>
  `<span class="tut-word" aria-label="Worked answer: ${word}">${word
    .split('')
    .map((letter, i) => `<span class="tut-slot" style="--i:${i}"><span>${letter}</span></span>`)
    .join('')}</span>`;

function cover() {
  const ex = WORKED_EXAMPLE;
  const [one, two] = ex.sentences;
  const strip = (text) => {
    const [before, after] = text.split('___');
    return `${before}<span class="tut-gap" aria-hidden="true"></span>${after ?? ''}`;
  };
  return `
  <section class="screen cover" aria-label="Cover">
    <div class="cover-left">
      <h1 class="title"><span>DOUBLE</span><span class="duty">DUTY</span></h1>
      <p class="tagline">One word. Two meanings. <em>Type it.</em></p>

      <div class="example-card">
        <div class="example-ribbon">WORKED EXAMPLE</div>
        <div class="example-body">
          <p class="example-sentence ex-one">${strip(one)}</p>

          <div class="tut-blank">
            <span class="tut-finger" aria-hidden="true">👆</span>
            ${tutorialSlots(ex.word)}
            <span class="tut-caption">GHOST FINGERS TYPE THE SHARED WORD</span>
          </div>

          <p class="example-sentence ex-two">${strip(two)}</p>

          <div class="example-meanings">
            <p><b>1</b>${ex.meanings[0]}</p>
            <p><b>2</b>${ex.meanings[1]}</p>
          </div>
        </div>
      </div>
    </div>

    <aside class="cover-right">
      <button class="start-button" id="start-button" type="button">
        <span>START</span><small>10 ROUNDS · 1:30 · 2 HEARTS</small>
      </button>
    </aside>
  </section>`;
}

/* ---------------------------------------------------------------- play */

const dots = (state) => {
  const cells = [];
  for (let i = 0; i < state.rounds.length; i += 1) {
    const result = state.results[i];
    let status = 'pending';
    if (result !== undefined) status = result.solved ? 'solved' : 'missed';
    else if (i === state.roundIndex && state.phase === 'play') status = 'current';
    const mark = result === undefined ? String(i + 1) : result.solved ? '✓' : '✗';
    cells.push(`<span class="dot ${status}" title="Round ${i + 1}: ${state.rounds[i].word}">${mark}</span>`);
  }
  return `<div class="dots">${cells.join('')}</div>`;
};

const bridge = (state, answer, mode, feedback) => {
  const shown = feedback === null ? state.guess : answer;
  const guided = state.roundIndex === 0 && feedback === null;
  return `
    <div class="bridge">
      <span class="bridge-label">SAME WORD</span>
      ${slots(shown, answer, mode)}
      <span class="bridge-line" aria-hidden="true"></span>
      ${guided ? '<span class="bridge-hint">Same spelling, different meaning</span>' : ''}
    </div>`;
};

function play(state) {
  const round = state.rounds[state.roundIndex];
  const answer = round.word;
  const feedback = state.feedback;
  const mode = feedback === null ? 'live' : feedback.ok ? 'good' : 'bad';
  const shown = feedback === null ? state.guess : answer;
  const guided = state.roundIndex === 0;
  const hintLocked = guided && feedback === null;
  const letters = state.guess.length;

  const feedbackPanel = feedback === null ? `
    <div class="action-row">
      <span class="action-hint">TYPE A ${answer.length}-LETTER WORD <span class="typing-count">${letters}/${answer.length}</span></span>
      <div class="action-buttons">
        <button class="hint-button" id="hint-button" type="button" ${state.hintUsed || hintLocked ? 'disabled' : ''}>
          ${hintLocked ? 'HINT LOCKED · ROUND 1' : state.hintUsed ? 'HINT USED' : `HINT <kbd>H</kbd> −1 ♥`}
        </button>
        <button class="submit-button" id="submit-button" type="button">SUBMIT <kbd>↵</kbd></button>
      </div>
    </div>
    <div class="keyboard-panel">
      ${KEY_ROWS.map((row) => `<div class="key-row">${row.map((key) => key === 'ENTER'
        ? '<button class="key key-wide" data-key="ENTER" type="button">ENTER</button>'
        : key === 'BACK'
          ? '<button class="key key-wide" data-key="BACK" type="button" aria-label="Delete">⌫</button>'
          : `<button class="key" data-key="${key}" type="button">${key}</button>`).join('')}</div>`).join('')}
    </div>` : `
    <div class="feedback ${feedback.ok ? 'good' : 'bad'}" role="status">
      <div class="feedback-head">
        <span class="feedback-badge">${feedback.ok ? '✓ CORRECT' : '✗ NOT QUITE'}</span>
        <span class="feedback-gain">${feedback.ok
          ? `+${feedback.gained} <small>100 + ${feedback.gained - 100} streak · +${TIME_BONUS}s</small>`
          : `−1 HEART <small>−${feedback.penalty} PTS · streak reset</small>`}</span>
      </div>
      <div class="feedback-word">
        ${feedback.ok ? '' : `<span class="feedback-was">the word was</span>`}
        <span class="feedback-word-text">${feedback.word}</span>
        <span class="feedback-word-tag">${feedback.ok ? `STREAK ×${feedback.streak}` : `YOU GUESSED ${feedback.guessed}`}</span>
      </div>
      <p class="fb-label">BOTH MEANINGS · ONE WORD</p>
      <div class="feedback-meanings">
        ${feedback.meanings.map((meaning, i) => `<div>
          <span class="meaning-no">${i + 1}</span>
          <div class="meaning-body">
            <p>${meaning}</p>
            <small>“${feedback.sentences[i].replace('___', `<b>${feedback.word.toLowerCase()}</b>`)}”</small>
          </div>
        </div>`).join('')}
      </div>
      <div class="fb-streak">
        <span class="fb-streak-label">STREAK ×${feedback.streak}</span>
        <span class="fb-pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < feedback.streak ? 'on' : ''}"></i>`).join('')}</span>
        <small>${feedback.ok ? `+${STREAK_BONUS * feedback.streak} bonus this round · +25 a level` : 'streak reset — a fresh one starts next round'}</small>
      </div>
      <p class="fb-note">${feedback.ok ? 'Both jobs confirmed. The next blank is a fresh word.' : 'One heart down. Read both meanings, then take the next blank.'}</p>
      <button class="next-button" id="next-button" type="button">
        ${state.hearts === 0 ? 'SEE RESULTS' : state.roundIndex === state.rounds.length - 1 ? 'FINISH' : 'NEXT ROUND'} <span>→</span>
      </button>
    </div>`;

  return `
  <section class="screen play" aria-label="Round ${state.roundIndex + 1}">
    <div class="play-main">
      <div class="play-head">
        <span class="round-pill">ROUND <b>${state.roundIndex + 1}</b> <span>/ ${state.rounds.length}</span></span>
        <div class="play-tools">
          <details class="help" id="controls-help">
            <summary title="Controls" aria-label="Controls">⚙️</summary>
            <div class="help-pop">
              <h3>CONTROLS</h3>
              <p><kbd>A</kbd>–<kbd>Z</kbd> type <span>·</span> <kbd>Enter</kbd> submit <span>·</span> <kbd>H</kbd> hint <span>·</span> <kbd>⌫</kbd> delete</p>
            </div>
          </details>
          <details class="help" id="trick-help">
            <summary title="What is a homonym?" aria-label="What is a homonym?">?</summary>
            <div class="help-pop">
              <h3>THE TRICK</h3>
              <p>A <b>homonym</b> is one word with two meanings. Both sentences want the same spelling — only the job changes.</p>
            </div>
          </details>
        </div>
      </div>

      <div class="duel">
        ${sentenceGap(round.sentences[0], 0)}
        ${bridge(state, answer, mode, feedback)}
        ${sentenceGap(round.sentences[1], 1)}
      </div>

      ${feedbackPanel}
    </div>

    <aside class="rail">
      <div class="panel rail-card">
        <h2 class="panel-title">PROGRESS</h2>
        ${dots(state)}
        <div class="dot-legend"><span class="lg solved"></span>solved <span class="lg missed"></span>missed <span class="lg current"></span>now</div>
      </div>

      <div class="panel rail-card score-card">
        <h2 class="panel-title">SCORING</h2>
        <ul class="score-list">
          <li><span>Solve the round</span><b>+100</b></li>
          <li><span>Each streak level</span><b>+25</b></li>
          <li><span>Solve in time</span><b>+3s</b></li>
          <li><span>Hint (first letter)</span><b class="minus">−1 ♥</b></li>
          <li><span>Wrong answer</span><b class="minus">−1 ♥ −50</b></li>
        </ul>
      </div>

      <div class="panel rail-card hint-card">
        <h2 class="panel-title">STUCK?</h2>
        <p class="rail-text">${guided ? 'Round 1 is guided — the hint unlocks after it.' : `Reveal the first letter. It costs ${HINT_HEARTS} heart, once a round.`}</p>
        <button class="rail-hint" id="rail-hint" type="button" ${state.hintUsed || hintLocked || feedback !== null ? 'disabled' : ''}>
          ${hintLocked ? '🔒 LOCKED IN ROUND 1' : state.hintUsed ? '✓ FIRST LETTER REVEALED' : 'HINT — 1 ♥ (H)'}
        </button>
      </div>
    </aside>
  </section>`;
}

/* ---------------------------------------------------------------- end */

function end(state) {
  const total = state.rounds.length;
  const solved = state.results.filter((r) => r.solved).length;
  const allSolved = solved === total;
  const title = allSolved ? 'YOU SOLVED IT!' : 'GAME OVER';
  const reason = state.endReason === 'hearts'
    ? 'OUT OF HEARTS'
    : state.endReason === 'time'
      ? "TIME'S UP"
      : 'TEN ROUNDS DONE';
  const played = state.results.length;
  const missed = state.results.filter((r) => !r.solved).map((r) => r.word);
  const story = missed.length === 0
    ? 'A clean sweep: every blank filled, every meaning named. Nothing got past you.'
    : `You cracked ${solved} of ${total} words${state.endReason === 'time' ? ' before the clock ran out' : ''}, with a best streak of ${state.bestStreak}. ${missed.join(' and ')} got away.`;

  return `
  <section class="screen end" aria-label="Results">
    <div class="results-card">
      <p class="end-eyebrow">${reason}</p>
      <h2 class="end-title ${allSolved ? 'win' : ''}">${title}</h2>
      <div class="final-score">
        <span class="final-label">FINAL SCORE</span>
        <strong>${state.score}</strong>
      </div>
      <div class="end-stats">
        <div><span>ROUNDS SOLVED</span><b>${solved}<small> / ${total}</small></b></div>
        <div><span>BEST STREAK</span><b>×${state.bestStreak}</b></div>
        <div><span>HEARTS LEFT</span><b class="hearts-end">${heartsMarkup(state.hearts)}</b></div>
        <div><span>TIME LEFT</span><b>${clock(state.timeLeft)}</b></div>
      </div>
      <p class="end-story">${story}</p>
      <div class="score-breakdown">
        <div><span>SOLVES</span><b>${solved} × 100 <em>+${solved * 100}</em></b></div>
        <div><span>STREAK BONUS</span><b>+${state.streakBonus}</b></div>
        <div><span>PENALTIES</span><b>−${state.penalties}</b></div>
      </div>
      <div class="run-rating">
        <div><span>RUN RATING</span><b>${rating(solved, total)}</b></div>
        <span class="rating-pips">${[0, 1, 2].map((i) => `<i class="${solved >= (i + 1) * Math.ceil(total / 3) || (allSolved && i === 2) ? 'on' : ''}"></i>`).join('')}</span>
      </div>
      <button class="start-button again" id="again-button" type="button">
        <span>PLAY AGAIN</span><small>NEW RUN · 10 ROUNDS · 1:30</small>
      </button>
      <p class="end-quote">“One word, two jobs — the trick was hiding in plain sight.”</p>
    </div>

    <div class="panel recap">
      <div class="recap-head">
        <h2 class="panel-title">ROUND RECAP</h2>
        <span class="recap-count">${solved} of ${total} words cracked</span>
      </div>
      <ol class="recap-list">
        ${state.rounds.map((round, i) => {
          const result = state.results[i];
          const status = result === undefined ? 'todo' : result.solved ? 'solved' : 'missed';
          const mark = result === undefined ? '—' : result.solved ? '✓' : '✗';
          return `<li class="recap-row ${status}">
            <span class="recap-no">${i + 1}</span>
            <span class="recap-word">${round.word}</span>
            <span class="recap-meanings">${round.meanings[0]} <em>·</em> ${round.meanings[1]}</span>
            <span class="recap-mark">${mark}</span>
          </li>`;
        }).join('')}
      </ol>
      <p class="recap-foot">${played < total ? `${total - played} round${total - played === 1 ? '' : 's'} not reached` : 'All ten rounds played'} · Press Enter to play again</p>
    </div>
  </section>`;
}

export function render(state) {
  updateHud(state);
  const current = state.rounds[state.roundIndex]?.word ?? '';
  const key = `${state.phase}|${state.runId}|${state.roundIndex}|${current}|${state.feedback === null ? 'none' : state.feedback.ok ? 'good' : 'bad'}|${state.hintUsed}|${state.endReason}`;
  const screen = document.getElementById('screen');
  if (screen === null) return;

  if (key === lastKey) {
    // Same shape: patch the typed letters in place.
    if (state.phase === 'play') {
      const shown = state.feedback === null ? state.guess : state.feedback.word;
      screen.querySelectorAll('[data-slot]').forEach((el) => {
        const letter = shown[Number(el.dataset.slot)] ?? '';
        if (el.textContent !== letter) el.textContent = letter;
        el.classList.toggle('filled', letter !== '');
        el.classList.toggle('empty', letter === '');
      });
      const counter = screen.querySelector('.typing-count');
      if (counter !== null) counter.textContent = `${state.guess.length}/${state.rounds[state.roundIndex].word.length}`;
    }
    return;
  }
  lastKey = key;

  if (state.phase === 'cover') screen.innerHTML = cover();
  else if (state.phase === 'play') screen.innerHTML = play(state);
  else screen.innerHTML = end(state);

  screen.querySelectorAll('.screen').forEach((el) => {
    el.classList.add('enter');
    requestAnimationFrame(() => el.classList.remove('enter'));
  });

  // Round 1 is guided: put the caret on the shared blank so typing just works.
  if (state.phase === 'play' && state.roundIndex === 0 && state.guess === '' && state.feedback === null) {
    screen.querySelector('.bridge [data-slot="0"]')?.focus({ preventScroll: true });
  }
}

/** The screens are rebuilt after an end/start; forget the cached shape. */
export function forget() {
  lastKey = '';
}
