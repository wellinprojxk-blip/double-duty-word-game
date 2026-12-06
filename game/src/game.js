// DoubleDuty owns the rules and nothing else: ten rounds drawn fresh each run, a 90 second
// clock, two hearts, a score that rewards streaks, and a hint that costs a heart. It never
// touches the DOM. Every change calls the listeners with (state, change), where change is
// 'live' for things a repaint can patch in place (a typed letter, the clock) or 'render' for a
// new screen or panel (a round, feedback, the end).

import { fixedRun } from './words.js';

export const ROUNDS_PER_GAME = 10;
export const START_TIME = 90;
export const START_HEARTS = 2;
export const TIME_BONUS = 3;
export const WRONG_PENALTY = 50;
export const HINT_HEARTS = 1;
export const BASE_POINTS = 100;
export const STREAK_BONUS = 25;

export class DoubleDuty {
  constructor(drawRun = fixedRun) {
    this.drawRun = drawRun;
    this.listeners = [];
    this.timer = null;
    this.runCount = 0;
    this.state = this.freshState();
  }

  freshState() {
    return {
      phase: 'cover',
      roundIndex: 0,
      rounds: this.drawRun(),
      runId: this.runCount,
      guess: '',
      hintUsed: false,
      hintWanted: false,
      score: 0,
      streak: 0,
      bestStreak: 0,
      streakBonus: 0,
      hints: 0,
      penalties: 0,
      hearts: START_HEARTS,
      timeLeft: START_TIME,
      results: [],
      feedback: null,
      endReason: '',
      frozen: false,
      soundOn: true,
      lastGain: 0,
    };
  }

  onChange(listener) {
    this.listeners.push(listener);
    return this;
  }

  emit(change = 'render') {
    for (const listener of this.listeners) listener(this.state, change);
  }

  get round() {
    return this.state.rounds[this.state.roundIndex];
  }

  /** Begin a run from the cover (or again from the end screen), drawing ten fresh rounds. */
  start() {
    const wasFrozen = this.state.frozen;
    this.runCount += 1;
    this.state = this.freshState();
    this.state.frozen = wasFrozen;
    this.state.phase = 'play';
    this.state.roundIndex = 0;
    this.beginClock();
    this.emit('render');
  }

  beginClock() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 1000);
  }

  tick() {
    const s = this.state;
    if (s.frozen || s.phase !== 'play' || s.feedback !== null) return;
    s.timeLeft = Math.max(0, s.timeLeft - 1);
    if (s.timeLeft === 0) {
      this.finish('time');
      return;
    }
    this.emit('live');
  }

  /** A physical or on-screen letter key. */
  typeLetter(letter) {
    const s = this.state;
    if (s.phase !== 'play' || s.feedback !== null) return;
    if (!/^[A-Za-z]$/.test(letter)) return;
    if (s.guess.length >= this.round.word.length) return;
    s.guess += letter.toUpperCase();
    this.emit('live');
  }

  backspace() {
    const s = this.state;
    if (s.phase !== 'play' || s.feedback !== null) return;
    if (s.guess.length === 0) return;
    s.guess = s.guess.slice(0, -1);
    this.emit('live');
  }

  /**
   * Reveal the first letter, once per round, at the cost of a heart. Round 1 is guided, so the
   * hint is locked there. A hint that spends the last heart ends the run.
   */
  hint() {
    const s = this.state;
    if (s.phase !== 'play' || s.feedback !== null || s.hintUsed) return;
    if (s.roundIndex === 0) return;
    s.hintUsed = true;
    s.hintWanted = true;
    s.hints += 1;
    s.hearts = Math.max(0, s.hearts - HINT_HEARTS);
    if (s.guess.length === 0) s.guess = this.round.word[0];
    if (s.hearts === 0) {
      this.finish('hearts');
      return;
    }
    this.emit('render');
  }

  submit() {
    const s = this.state;
    if (s.phase !== 'play' || s.feedback !== null) return;
    const answer = this.round.word;
    if (s.guess.length === 0) return;

    if (s.guess === answer) {
      s.streak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.lastGain = BASE_POINTS + STREAK_BONUS * s.streak;
      s.streakBonus += STREAK_BONUS * s.streak;
      s.score += s.lastGain;
      s.timeLeft += TIME_BONUS;
      s.feedback = {
        ok: true,
        word: answer,
        guessed: s.guess,
        gained: s.lastGain,
        penalty: 0,
        streak: s.streak,
        sentences: this.round.sentences,
        meanings: this.round.meanings,
      };
      s.results.push({ word: answer, solved: true, guessed: s.guess, meanings: this.round.meanings, sentences: this.round.sentences });
    } else {
      s.hearts = Math.max(0, s.hearts - 1);
      s.streak = 0;
      s.penalties += WRONG_PENALTY;
      s.score = Math.max(0, s.score - WRONG_PENALTY);
      s.feedback = {
        ok: false,
        word: answer,
        guessed: s.guess,
        gained: 0,
        penalty: WRONG_PENALTY,
        streak: 0,
        sentences: this.round.sentences,
        meanings: this.round.meanings,
      };
      s.results.push({ word: answer, solved: false, guessed: s.guess, meanings: this.round.meanings, sentences: this.round.sentences });
    }
    this.emit('render');
  }

  /** Move past the feedback panel, ending the run when it is over. */
  next() {
    const s = this.state;
    if (s.phase !== 'play' || s.feedback === null) return;
    if (s.hearts === 0) {
      this.finish('hearts');
      return;
    }
    if (s.roundIndex >= ROUNDS_PER_GAME - 1) {
      this.finish('complete');
      return;
    }
    s.roundIndex += 1;
    s.guess = '';
    s.hintUsed = false;
    s.hintWanted = false;
    s.feedback = null;
    this.emit('render');
  }

  finish(reason) {
    const s = this.state;
    s.phase = 'end';
    s.endReason = reason;
    s.feedback = null;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.emit('render');
  }
}
