# DOUBLE DUTY — One Word, Two Jobs

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wellinprojxk-blip/double-duty-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wellinprojxk-blip/double-duty-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A homonym deduction word game for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The twist

One word, two jobs. Two sentences share one blank — the same word fits both, but it means something different in each. Guess the word.

> The **___** barked at the mailman.
> The **___** peeled off the old oak.
>
> **BARK** — (1) the sound a dog makes · (2) the covering of a tree

## How to play

- 10 rounds. Each round shows two sentences with the same missing word.
- Type the word (keyboard A–Z or the on-screen keyboard), Enter to submit.
- Correct: +100 points, streak bonus +10 per streak level. Wrong: lose a heart (3 hearts).
- Hint (H): reveals the first letter, costs 20 points.
- 180 seconds on the clock. Solve all 10 rounds before time runs out.

## Run it

Serve `game/` with any static HTTP server and open `game/index.html` — no install, no network:

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — page shell
- `game/src/main.js` — boot
- `game/src/words.js` — the 10 homonym rounds
- `game/src/game.js` — state and logic
- `game/src/render.js` — screens
- `game/src/input.js` — keyboard input
- `game/src/shots.js` — screenshot states
- `game/style.css` — styling
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the dossier library, unchanged
