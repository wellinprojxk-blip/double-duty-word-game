// Boot: build the game, wire input and rendering, add the tiny WebAudio bleeps, then show the
// cover. A ?shot=cover|play|feedback|end query puts the game straight into that state for the
// screenshot pass; without it the game starts on the cover and waits for START.

import { DoubleDuty } from './game.js';
import { drawRun } from './words.js';
import { render, updateHud } from './render.js';
import { bindInput } from './input.js';
import { applyShot, installShots } from './shots.js';

const game = new DoubleDuty((random) => drawRun(random));
bindInput(game);

// ---------------------------------------------------------------- sound (no files, no network)

let audio = null;

function context() {
  if (audio === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (Ctor === undefined) return null;
    audio = new Ctor();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function tone(at, frequency, duration, type = 'sine', volume = 0.05) {
  const ctx = context();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

const bleep = {
  start: () => { tone(0, 392, 0.09); tone(0.09, 523.25, 0.14); },
  correct: () => { tone(0, 523.25, 0.1); tone(0.08, 659.25, 0.1); tone(0.16, 783.99, 0.18); },
  wrong: () => { tone(0, 196, 0.16, 'triangle', 0.06); tone(0.13, 130.81, 0.24, 'triangle', 0.06); },
  hint: () => { tone(0, 880, 0.07, 'square', 0.025); },
  end: () => { tone(0, 523.25, 0.12); tone(0.12, 659.25, 0.12); tone(0.24, 523.25, 0.12); tone(0.36, 392, 0.26); },
};

let prev = null;
const snapshot = (s) => ({ phase: s.phase, feedback: s.feedback, hintUsed: s.hintUsed, hearts: s.hearts });

game.onChange((state) => {
  render(state);
  if (prev !== null) {
    const shotMode = document.body.classList.contains('shot');
    if (!shotMode) {
      if (state.phase === 'play' && prev.phase === 'cover') bleep.start();
      else if (state.phase === 'end' && prev.phase !== 'end') bleep.end();
      else if (state.hintUsed && !prev.hintUsed) bleep.hint();
      else if (state.feedback !== null && prev.feedback === null) {
        if (state.feedback.ok) bleep.correct();
        else bleep.wrong();
      }
    }
  }
  prev = snapshot(state);
});

installShots(game, render);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot !== null && applyShot(game, shot)) {
  document.body.classList.add('shot');
}
prev = snapshot(game.state);
document.documentElement.dataset.ready = 'true';
render(game.state);
updateHud(game.state);
