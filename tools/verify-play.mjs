// End-to-end playthrough of DOUBLE DUTY in Chromium: starts the game, guesses wrong and right,
// uses the hint, the on-screen keys and backspace, checks hearts/score/timer/round HUD, runs all
// ten rounds, and checks the end screen and Play Again. Exits 1 on any mismatch or console error.

import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const root = process.cwd();
const port = 4175;
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
};
const text = async (sel) => (await page.locator(sel).first().textContent()).trim();
const settle = () => page.waitForTimeout(140);

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');

// Cover.
check(await page.locator('.cover').count() === 1, 'cover screen is shown');
check((await text('#hud-time')) === '3:00', `cover clock is 3:00 (${await text('#hud-time')})`);
check((await text('#hud-round')) === '1/10', `cover round is 1/10 (${await text('#hud-round')})`);
await page.click('#start-button');
await settle();
check(await page.locator('.play').count() === 1, 'START enters the play screen');
check((await page.locator('.letter-slot').count()) === 8, 'both sentences hold the 4-letter blank twice');

// Clock runs while a round is live.
const t0 = await text('#hud-time');
await page.waitForTimeout(2200);
const t1 = await text('#hud-time');
check(t0 !== t1, `the clock ticks during play (${t0} -> ${t1})`);

// Round 1 BARK: a wrong guess first.
await page.keyboard.type('PORT');
check((await page.locator('.letter-slot.filled').count()) === 8, 'typing fills both blanks live');
await page.keyboard.press('Enter');
await settle();
check(await page.locator('.feedback.bad').count() === 1, 'a wrong answer shows the red feedback panel');
check((await text('.feedback-word-text')) === 'BARK', 'wrong feedback reveals the word BARK');
check(await page.locator('.feedback-meanings > div').count() === 2, 'wrong feedback explains both meanings');
check((await text('#hud-hearts')) === '♥♥♡', `a wrong answer costs one heart (${await text('#hud-hearts')})`);
check((await text('#hud-streak')) === '×0', 'a wrong answer resets the streak');
await page.click('#next-button');
await settle();
check((await text('#hud-round')) === '2/10', 'next moves to round 2');
check((await text('.sentence')).includes('ship docked at the'), 'round 2 is the PORT sentences');

// Round 2 PORT: correct by keyboard.
await page.keyboard.type('PORT');
await page.keyboard.press('Enter');
await settle();
check(await page.locator('.feedback.good').count() === 1, 'a correct answer shows the green feedback panel');
check((await text('#hud-score')) === '110', `the first solve scores 110 (${await text('#hud-score')})`);
check((await text('#hud-streak')) === '×1', 'a correct answer starts the streak');
check((await page.locator('.dot.solved').count()) === 1, 'progress marks the solve');

// Round 3 BAT: hint, on-screen keys, backspace.
await page.click('#next-button');
await settle();
await page.keyboard.press('h');
await settle();
check((await text('#hud-score')) === '90', `hint costs 20 (${await text('#hud-score')})`);
check(await page.locator('.letter-slot.filled').count() >= 1, 'hint fills the first letter');
await page.click('[data-key="BACK"]');
await page.click('[data-key="BACK"]');
await page.click('[data-key="B"]');
await page.click('[data-key="A"]');
await page.click('[data-key="C"]');
await settle();
check((await page.locator('.letter-slot.filled').count()) === 3, 'on-screen keys fill the blanks');
check((await text('.typing-count')) === '3/3', `the letter counter follows the guess (${await text('.typing-count')})`);
await page.click('[data-key="BACK"]');
await settle();
check((await page.locator('.letter-slot.filled').count()) === 2, 'backspace deletes a typed letter');
await page.keyboard.type('T');
await page.keyboard.press('Enter');
await settle();
check(await page.locator('.feedback.good').count() === 1, 'the hinted answer is judged correct');
check((await text('#hud-score')) === '210', `second solve adds 120 (${await text('#hud-score')})`);
check((await text('#hud-streak')) === '×2', 'the streak reaches x2');

// The remaining rounds: BANK, FAIR, MINT, TIRE, WAVE, RING, MATCH.
const answers = [['BANK', '3'], ['FAIR', '4'], ['MINT', '5'], ['TIRE', '6'], ['WAVE', '7'], ['RING', '8'], ['MATCH', '9']];
for (const [word, round] of answers) {
  await page.click('#next-button');
  await settle();
  check((await text('#hud-round')) === `${Number(round) + 1}/10`, `round ${Number(round) + 1} reached`);
  await page.keyboard.type(word);
  await page.keyboard.press('Enter');
  await settle();
  check(await page.locator('.feedback.good').count() === 1, `${word} is judged correct`);
}
await page.click('#next-button');
await settle();

// End screen.
check(await page.locator('.end').count() === 1, 'ten rounds end the game');
check((await text('.end-title')) === 'GAME OVER', 'the end screen reports GAME OVER');
check((await text('.end-eyebrow')) === 'TEN ROUNDS DONE', 'the run ends after ten rounds');
check((await text('#hud-round')) === '10/10', `the end HUD shows 10/10 (${await text('#hud-round')})`);
check((await page.locator('.end-stats b').first().textContent()).trim() === '9', 'nine of ten rounds were solved');
check((await text('.final-score strong')) === '1330', `the score adds up to 1330 (${await text('.final-score strong')})`);
check((await page.locator('.recap-row.solved').count()) === 9, 'the recap marks nine solved words');
check((await page.locator('.recap-row.missed').count()) === 1, 'the recap marks the one missed word');

// Play Again returns to a clean run.
await page.click('#again-button');
await settle();
check(await page.locator('.play').count() === 1, 'PLAY AGAIN starts a new run');
check((await text('#hud-score')) === '0' && (await text('#hud-streak')) === '×0' && (await text('#hud-hearts')) === '♥♥♥', 'the new run is reset');
check((await text('#hud-round')) === '1/10', 'the new run starts at round 1');

check(errors.length === 0, `no console or page errors (${errors.length ? errors.join(' | ') : 'none'})`);

await browser.close();
server.kill('SIGTERM');
console.log(failures.length === 0 ? '\nPASS: played ten rounds end to end, all checks matched.' : `\nFAIL: ${failures.length} checks failed.`);
if (failures.length > 0) process.exitCode = 1;
