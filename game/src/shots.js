// Screenshot helpers. Each state is built from the same game object and rendered by the same
// renderer the player sees, so a capture is a real frame of the game, never a mock-up.
// Nothing here auto-plays: a shot freezes the clock and sets one state.

import { fixedRun } from './words.js';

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
  s.rounds = fixedRun();
  s.runId += 1;

  if (shot === 'cover') {
    s.phase = 'cover';
  } else if (shot === 'play') {
    s.phase = 'play';
    s.roundIndex = 2;
    s.guess = 'RI';
    s.score = 275;
    s.streak = 2;
    s.bestStreak = 2;
    s.streakBonus = 75;
    s.hearts = 2;
    s.timeLeft = 66;
    s.results = [resultFor(s.rounds[0], true, 'BARK'), resultFor(s.rounds[1], true, 'BAT')];
  } else if (shot === 'feedback') {
    s.phase = 'play';
    s.roundIndex = 0;
    s.guess = 'BARK';
    s.score = 125;
    s.streak = 1;
    s.bestStreak = 1;
    s.streakBonus = 25;
    s.hearts = 2;
    s.timeLeft = 92;
    s.results = [resultFor(s.rounds[0], true, 'BARK')];
    s.feedback = {
      ok: true,
      word: 'BARK',
      guessed: 'BARK',
      gained: 125,
      penalty: 0,
      streak: 1,
      sentences: s.rounds[0].sentences,
      meanings: s.rounds[0].meanings,
    };
  } else {
    const missed = new Set([7]);
    s.phase = 'end';
    s.endReason = 'complete';
    s.roundIndex = 9;
    s.timeLeft = 12;
    s.score = 1125;
    s.streakBonus = 275;
    s.penalties = 50;
    s.hints = 0;
    s.bestStreak = 4;
    s.streak = 0;
    s.hearts = 1;
    s.guess = '';
    s.feedback = null;
    s.results = s.rounds.map((round, i) => resultFor(round, !missed.has(i), missed.has(i) ? 'BAND' : round.word));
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
