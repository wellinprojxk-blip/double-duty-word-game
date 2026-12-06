// Screenshot pass for DOUBLE DUTY. Serves game/ with serve.ts, drives real Chromium through
// Playwright, jumps each screen with ?shot=..., and writes the four JPEGs into screenshots/.
// These are renders of the game's own code, not composites.
//
//   npm install --no-save playwright-core
//   node tools/capture.mjs

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const root = process.cwd();
const port = 4173;
const base = `http://127.0.0.1:${port}`;
const shots = [
  ['1-cover.jpg', 'cover'],
  ['2-play.jpg', 'play'],
  ['3-feedback.jpg', 'feedback'],
  ['4-end.jpg', 'end'],
];

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});
const ready = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('serve.ts did not start in 10s')), 10000);
  server.stdout.on('data', (chunk) => {
    if (String(chunk).includes('http://localhost')) {
      clearTimeout(timer);
      resolve();
    }
  });
  server.on('exit', (code) => reject(new Error(`serve.ts exited with ${code}`)));
});
void ready;

const executablePath = process.env.CHROME_PATH
  ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
if (!existsSync(executablePath)) throw new Error(`no Chromium at ${executablePath}; set CHROME_PATH`);

const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', (msg) => { if (msg.type() === 'error') problems.push(`console: ${msg.text()}`); });
page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));

mkdirSync(join(root, 'screenshots'), { recursive: true });
for (const [name, shot] of shots) {
  await page.goto(`${base}/?shot=${shot}&seed=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.evaluate(() => document.fonts.ready);
  // Long enough for the cover's one-shot ghost-typing tutorial to finish on screen.
  await page.waitForTimeout(2600);
  await page.screenshot({ path: join(root, 'screenshots', name), type: 'jpeg', quality: 82 });
  const overflow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollHeight,
    view: window.innerHeight,
    screen: document.querySelector('#screen')?.getBoundingClientRect().height ?? 0,
  }));
  const bytes = statSync(join(root, 'screenshots', name)).size;
  console.log(`${name}  ${shot.padEnd(8)}  ${bytes} bytes  scrollHeight=${overflow.scroll} viewport=${overflow.view} screen=${Math.round(overflow.screen)}`);
}

await browser.close();
server.kill('SIGTERM');
if (problems.length > 0) {
  console.error('browser problems:\n' + problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('no console errors or page errors');
}
