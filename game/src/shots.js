// Screenshot helpers. Each state is built from the same game object and rendered by the same
// renderer the player sees, so a capture is a real frame of the game, never a mock-up.
// Nothing here auto-plays: a shot freezes the clock and sets one state.

import { ROUNDS } from './words.js';

const resultFor = (round, solved, guessed) => ({
  word: round.word,
  solved,
  guessed,
  meanings: round.meanings,
  sentences: round.sentences,
});

const named = (shot) => ({ start: 'cover', play: 'play', feedback: 'feedback', end: 'end' })[shot] ?? shot;

export function applyShot(game, name) {
  const shot = named(name);
  if (!['cover', 'play', 'feedback', 'end'].includes(shot)) return false;
  const s = game.state;
  s.frozen = true;

  if (shot === 'cover') {
    s.phase = 'cover';
  } else if (shot === 'play') {
    s.phase = 'play';
    s.roundIndex = 2;
    s.guess = 'BA';
    s.score = 230;
    s.streak = 2;
    s.bestStreak = 2;
    s.hearts = 3;
    s.timeLeft = 134;
    s.results = [resultFor(ROUNDS[0], true, 'BARK'), resultFor(ROUNDS[1], true, 'PORT')];
  } else if (shot === 'feedback') {
    s.phase = 'play';
    s.roundIndex = 0;
    s.guess = 'BARK';
    s.score = 110;
    s.streak = 1;
    s.bestStreak = 1;
    s.hearts = 3;
    s.timeLeft = 171;
    s.results = [resultFor(ROUNDS[0], true, 'BARK')];
    s.feedback = {
      ok: true,
      word: 'BARK',
      guessed: 'BARK',
      gained: 110,
      streak: 1,
      sentences: ROUNDS[0].sentences,
      meanings: ROUNDS[0].meanings,
    };
  } else {
    const missed = new Set([3, 7]);
    s.phase = 'end';
    s.endReason = 'complete';
    s.roundIndex = 9;
    s.timeLeft = 72;
    s.score = 960;
    s.streakBonus = 160;
    s.hints = 0;
    s.bestStreak = 4;
    s.streak = 0;
    s.hearts = 1;
    s.guess = '';
    s.feedback = null;
    s.results = ROUNDS.map((round, i) => resultFor(round, !missed.has(i), missed.has(i) ? 'BAND' : round.word));
  }
  return shot;
}

/** window.__shots — one function per screen, for the capture script or the console. */
export function installShots(game, renderScreen) {
  const shots = {};
  for (const name of ['cover', 'play', 'feedback', 'end']) {
    shots[name] = () => {
      applyShot(game, name);
      renderScreen(game.state);
      return game.state;
    };
  }
  window.__shots = shots;
  window.__game = game;
}
