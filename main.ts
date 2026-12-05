// Hand in the entry (Node 22, standard library only). Copies game/ and screenshots/ beside this
// file into /output (or $MAKEFUN_OUTPUT_DIR), then writes /output/dossier.json — the Game block,
// every source file and the screenshots — with the vendored make.fun library. The output is
// rebuilt from scratch each run so two runs are byte-identical and no stale file is handed in.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

if (!existsSync(join(gameDir, 'index.html'))) {
  console.error(`no game/index.html beside ${import.meta.url}: nothing to hand in`);
  process.exit(1);
}
if (!existsSync(shotsDir)) {
  console.error('no screenshots/ beside main.ts: the entry needs 3 or 4 renders, the first the cover');
  process.exit(1);
}

// Clear only the entries INSIDE the output directory, never the directory itself:
// in the grader /output is a mount point the program cannot remove, rename or chmod,
// and it starts empty anyway, so there is nothing to clear there.
if (existsSync(out)) {
  for (const entry of readdirSync(out)) {
    rmSync(join(out, entry), { recursive: true, force: true });
  }
}
mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
  console.log(`game: ${gameDir} → ${join(out, 'game')}`);
  console.log(`screenshots: ${shotsDir} → ${join(out, 'screenshots')}`);
  for (const name of ['1-cover.jpg', '2-play.jpg', '3-feedback.jpg', '4-end.jpg']) {
    const file = join(out, 'screenshots', name);
    if (existsSync(file)) console.log(`  ${name}: ${statSync(file).size} bytes`);
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name it plainly and exit non-zero so a local run
  // fails where the grader would.
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
