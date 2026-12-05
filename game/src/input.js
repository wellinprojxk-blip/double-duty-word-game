// Keyboard handling, physical and on-screen. A physical key is translated into one of the
// game's actions (letter, submit, delete, hint), and a delegated click does the same for the
// on-screen A–Z keys and buttons. This file knows no rules: it calls the controller.

export const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['BACK', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'ENTER'],
];

const isTypingKey = (event) => /^[a-z]$/i.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey;

export function bindInput(game) {
  window.addEventListener('keydown', (event) => {
    const state = game.state;

    if (event.key === 'Enter') {
      event.preventDefault();
      if (state.phase === 'cover') game.start();
      else if (state.phase === 'end') game.start();
      else if (state.feedback !== null) game.next();
      else game.submit();
      return;
    }
    if (state.phase === 'cover' || state.phase === 'play') {
      if (event.key === ' ') {
        event.preventDefault();
        if (state.phase === 'cover') game.start();
        return;
      }
    }
    if (state.phase !== 'play' || state.feedback !== null) return;
    if (event.key.toLowerCase() === 'h' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      game.hint();
    } else if (isTypingKey(event)) {
      event.preventDefault();
      game.typeLetter(event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      game.backspace();
    }
  });

  // One delegated listener for every on-screen key and action button.
  document.addEventListener('click', (event) => {
    const key = event.target.closest('[data-key]');
    if (key !== null) {
      const value = key.dataset.key;
      if (value === 'ENTER') game.submit();
      else if (value === 'BACK') game.backspace();
      else game.typeLetter(value);
      return;
    }
    if (event.target.closest('#start-button, #again-button') !== null) game.start();
    else if (event.target.closest('#submit-button') !== null) game.submit();
    else if (event.target.closest('#next-button') !== null) game.next();
    else if (event.target.closest('#hint-button, #rail-hint') !== null) game.hint();
  });
}
