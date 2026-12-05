// Renders every screen from the game state: the cover, a round in play, the answer feedback
// panel, and the end screen with its recap. It also owns the HUD numbers. Screens are rebuilt
// only when their shape changes; a typed letter repaints the slots and clock in place.

import { ROUNDS, WORKED_EXAMPLE } from './words.js';
import { KEY_ROWS } from './input.js';
import { HINT_COST, STREAK_BONUS } from './game.js';

const HEARTS = 3;

let lastKey = '';

const clock = (seconds) => {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const slotRow = (word, answer, mode = 'live') => {
  const slots = [];
  for (let i = 0; i < answer.length; i += 1) {
    const letter = word[i] ?? '';
    const filled = letter !== '';
    const state = mode !== 'live' && filled ? ` ${mode}` : filled ? ' filled' : ' empty';
    slots.push(`<span class="letter-slot${state}" data-slot="${i}">${letter}</span>`);
  }
  return `<span class="slots" aria-label="answer, ${answer.length} letters">${slots.join('')}</span>`;
};

const sentence = (text, answer, guess, index, mode = 'live') => {
  const [before, after] = text.split('___');
  return `
    <article class="sentence-card">
      <span class="sentence-no">${index + 1}</span>
      <p class="sentence">${before}${slotRow(guess, answer, mode)}${after ?? ''}</p>
    </article>`;
};

const rating = (solved) => {
  if (solved >= ROUNDS.length) return 'PERFECT RUN';
  if (solved >= 8) return 'SHARP SHOOTER';
  if (solved >= 5) return 'WORD HUNTER';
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
  set('hud-score', String(state.score));
  set('hud-streak', `×${state.streak}`);
  // At the end, name the round the run actually finished on: the last one played when the
  // ten rounds are done, otherwise the round that broke it.
  const roundShown = state.phase === 'end' ? Math.max(state.roundIndex + 1, state.results.length, 1) : state.roundIndex + 1;
  set('hud-round', `${Math.min(roundShown, ROUNDS.length)}/${ROUNDS.length}`);
  set('hud-time', clock(state.timeLeft));
  const roundEl = document.getElementById('hud-round');
  const timeEl = document.getElementById('hud-time');
  const heartsEl = document.getElementById('hud-hearts');
  if (heartsEl !== null) heartsEl.innerHTML = heartsMarkup(state.hearts);
  if (timeEl !== null) timeEl.classList.toggle('low', state.timeLeft <= 30 && state.phase === 'play');
  if (roundEl !== null) roundEl.classList.toggle('done', state.phase === 'end');
}

function cover() {
  const ex = WORKED_EXAMPLE;
  const [one, two] = ex.sentences;
  const filled = (text) => text.replace('___', `<span class="example-word">${ex.word}</span>`);
  return `
  <section class="screen cover" aria-label="Cover">
    <div class="cover-left">
      <p class="eyebrow"><span></span>A HOMONYM DEDUCTION GAME</p>
      <h1 class="title"><span>DOUBLE</span><span class="duty">DUTY</span></h1>
      <p class="tagline">one word, <em>two jobs</em></p>
      <p class="lede">Two sentences. One missing word. It fits both blanks — but it means something different in each. Find the word that does double duty.</p>

      <div class="example-card">
        <div class="example-ribbon">WORKED EXAMPLE</div>
        <div class="example-body">
          <div class="example-left">
            <div class="example-sentences">
              <p><span class="quote-no">1</span>${filled(one)}</p>
              <p><span class="quote-no">2</span>${filled(two)}</p>
            </div>
            <div class="example-meanings">
              <p><b>1</b>${ex.meanings[0]}</p>
              <p><b>2</b>${ex.meanings[1]}</p>
            </div>
            <p class="example-note">A homonym has one spelling and two dictionary meanings. The sentence around the blank tells you which job the word is doing.</p>
          </div>
          <div class="example-answer">
            <span class="ans-label">THE ANSWER</span>
            <span class="example-answer-word">${ex.word}</span>
            <span class="ans-sub">ONE SPELLING<br>TWO MEANINGS</span>
          </div>
        </div>
        <div class="example-foot"><span>TWO SENTENCES</span><i>·</i><span>ONE WORD</span><i>·</i><span>TWO MEANINGS</span></div>
      </div>
    </div>

    <aside class="cover-right">
      <div class="panel how">
        <h2 class="panel-title">HOW TO PLAY</h2>
        <ol class="steps">
          <li><span class="step-no">1</span><div><b>Read both sentences.</b><small>Each one hides the same blank word.</small></div></li>
          <li><span class="step-no">2</span><div><b>Type the word that fits BOTH.</b><small>Same spelling, two different meanings.</small></div></li>
          <li><span class="step-no">3</span><div><b>One word, two jobs. That's the trick.</b><small>Ten rounds. Three hearts. Three minutes.</small></div></li>
        </ol>
      </div>

      <div class="panel controls">
        <h2 class="panel-title light">CONTROLS</h2>
        <p class="control-line"><kbd>A</kbd>–<kbd>Z</kbd> type <span>·</span> <kbd>Enter</kbd> submit <span>·</span> <kbd>H</kbd> hint <span>−20</span> <span>·</span> <kbd>⌫</kbd> delete</p>
      </div>

      <button class="start-button" id="start-button" type="button">
        <span>START</span><small>10 ROUNDS · 3:00 ON THE CLOCK</small>
      </button>
      <p class="cover-meta">100 points a solve · +10 per streak level · hints cost 20</p>
    </aside>
  </section>`;
}

const dots = (state) => {
  const cells = [];
  for (let i = 0; i < ROUNDS.length; i += 1) {
    const result = state.results[i];
    let status = 'pending';
    if (result !== undefined) status = result.solved ? 'solved' : 'missed';
    else if (i === state.roundIndex && state.phase === 'play') status = 'current';
    const mark = result === undefined ? String(i + 1) : result.solved ? '✓' : '✗';
    cells.push(`<span class="dot ${status}" title="Round ${i + 1}: ${ROUNDS[i].word}">${mark}</span>`);
  }
  return `<div class="dots">${cells.join('')}</div>`;
};

function play(state) {
  const round = ROUNDS[state.roundIndex];
  const answer = round.word;
  const feedback = state.feedback;
  const mode = feedback === null ? 'live' : feedback.ok ? 'good' : 'bad';
  const shown = feedback === null ? state.guess : answer;
  const hints = `TYPE A ${answer.length}-LETTER WORD`;
  const letters = state.guess.length;

  const feedbackPanel = feedback === null ? `
    <div class="action-row">
      <span class="action-hint">${hints} <span class="typing-count">${letters}/${answer.length}</span></span>
      <div class="action-buttons">
        <button class="hint-button" id="hint-button" type="button" ${state.hintUsed ? 'disabled' : ''}>
          ${state.hintUsed ? 'HINT USED' : 'HINT <kbd>H</kbd> −20'}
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
          ? `+${feedback.gained} <small>100 + ${feedback.gained - 100} streak</small>`
          : '−1 HEART <small>streak reset</small>'}</span>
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
        <small>${feedback.ok ? `+${STREAK_BONUS * feedback.streak} bonus this round · +10 a level` : 'streak reset — a fresh one starts next round'}</small>
      </div>
      <p class="fb-note">${feedback.ok ? 'Both jobs confirmed. The next blank is a fresh word.' : 'One heart down. Read both meanings, then take the next blank.'}</p>
      <button class="next-button" id="next-button" type="button">
        ${state.hearts === 0 ? 'SEE RESULTS' : state.roundIndex === ROUNDS.length - 1 ? 'FINISH' : 'NEXT ROUND'} <span>→</span>
      </button>
    </div>`;

  return `
  <section class="screen play" aria-label="Round ${state.roundIndex + 1}">
    <div class="play-main">
      <div class="play-head">
        <span class="round-pill">ROUND <b>${state.roundIndex + 1}</b> <span>/ ${ROUNDS.length}</span></span>
        <span class="play-tip">One word fits both blanks — and changes meaning.</span>
      </div>

      <div class="sentences">
        ${sentence(round.sentences[0], answer, shown, 0, mode)}
        <div class="same-word"><span></span>SAME WORD<span></span></div>
        ${sentence(round.sentences[1], answer, shown, 1, mode)}
      </div>

      ${feedbackPanel}
      <div class="twist-strip">
        <span class="ts-key">THE TWIST</span>
        <p>Same spelling, different job — both blanks want <b>one word</b>.</p>
        <span class="ts-badge">HOMONYM</span>
      </div>
    </div>

    <aside class="rail">
      <div class="panel rail-card">
        <h2 class="panel-title">THE TRICK</h2>
        <p class="rail-text">A <b>homonym</b> is one word with two meanings. Both sentences want the same spelling — only the job changes.</p>
        <div class="mini-diagram"><span>ONE WORD</span><i>→</i><span>TWO MEANINGS</span></div>
        <p class="rail-note">100 a solve · +10 per streak level</p>
      </div>

      <div class="panel rail-card">
        <h2 class="panel-title">PROGRESS</h2>
        ${dots(state)}
        <div class="dot-legend"><span class="lg solved"></span>solved <span class="lg missed"></span>missed <span class="lg current"></span>now</div>
      </div>

      <div class="panel rail-card score-card">
        <h2 class="panel-title">SCORING</h2>
        <ul class="score-list">
          <li><span>Solve the round</span><b>+100</b></li>
          <li><span>Each streak level</span><b>+10</b></li>
          <li><span>Hint (first letter)</span><b class="minus">−20</b></li>
          <li><span>Wrong answer</span><b class="minus">−1 ♥</b></li>
        </ul>
      </div>

      <div class="panel rail-card hint-card">
        <h2 class="panel-title">STUCK?</h2>
        <p class="rail-text">Reveal the first letter. It costs 20 points, once a round.</p>
        <button class="rail-hint" id="rail-hint" type="button" ${state.hintUsed || feedback !== null ? 'disabled' : ''}>
          ${state.hintUsed ? '✓ FIRST LETTER REVEALED' : 'HINT — 20 PTS (H)'}
        </button>
      </div>
    </aside>
  </section>`;
}

function end(state) {
  const solved = state.results.filter((r) => r.solved).length;
  const allSolved = solved === ROUNDS.length;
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
    : `You cracked ${solved} of ${ROUNDS.length} words${state.endReason === 'time' ? ' before the clock ran out' : ''}, with a best streak of ${state.bestStreak}. ${missed.join(' and ')} got away.`;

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
        <div><span>ROUNDS SOLVED</span><b>${solved}<small> / ${ROUNDS.length}</small></b></div>
        <div><span>BEST STREAK</span><b>×${state.bestStreak}</b></div>
        <div><span>HEARTS LEFT</span><b class="hearts-end">${heartsMarkup(state.hearts)}</b></div>
        <div><span>TIME LEFT</span><b>${clock(state.timeLeft)}</b></div>
      </div>
      <p class="end-story">${story}</p>
      <div class="score-breakdown">
        <div><span>SOLVES</span><b>${solved} × 100 <em>+${solved * 100}</em></b></div>
        <div><span>STREAK BONUS</span><b>+${state.streakBonus}</b></div>
        <div><span>HINTS</span><b>−${state.hints * HINT_COST}</b></div>
      </div>
      <div class="run-rating">
        <div><span>RUN RATING</span><b>${rating(solved)}</b></div>
        <span class="rating-pips">${[0, 1, 2].map((i) => `<i class="${solved >= (i + 1) * 4 || (solved >= ROUNDS.length && i === 2) ? 'on' : ''}"></i>`).join('')}</span>
      </div>
      <button class="start-button again" id="again-button" type="button">
        <span>PLAY AGAIN</span><small>NEW RUN · 10 ROUNDS · 3:00</small>
      </button>
      <p class="end-quote">“One word, two jobs — the trick was hiding in plain sight.”</p>
    </div>

    <div class="panel recap">
      <div class="recap-head">
        <h2 class="panel-title">ROUND RECAP</h2>
        <span class="recap-count">${solved} of ${ROUNDS.length} words cracked</span>
      </div>
      <ol class="recap-list">
        ${ROUNDS.map((round, i) => {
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
      <p class="recap-foot">${played < ROUNDS.length ? `${ROUNDS.length - played} round${ROUNDS.length - played === 1 ? '' : 's'} not reached` : 'All ten rounds played'} · Press Enter to play again</p>
    </div>
  </section>`;
}

export function render(state) {
  updateHud(state);
  const key = `${state.phase}|${state.roundIndex}|${state.feedback === null ? 'none' : state.feedback.ok ? 'good' : 'bad'}|${state.hintUsed}|${state.endReason}`;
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
      if (counter !== null) counter.textContent = `${state.guess.length}/${ROUNDS[state.roundIndex].word.length}`;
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
}

/** The screens are rebuilt after an end/start; forget the cached shape. */
export function forget() {
  lastKey = '';
}
