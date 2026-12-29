// Lentera Sheet hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json with the vendored make.fun library, under the bounty's caps.
// The output directory itself is never deleted; only its entries are cleared,
// so two runs write identical bytes into a clean, plain-named output.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutputEntries(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTreeSorted(from: string, to: string): void {
  // cpSync copies file bytes as they are; entry order on disk does not affect
  // the dossier, which sorts paths itself, so runs stay byte-identical.
  cpSync(from, to, { recursive: true });
}

clearOutputEntries(out);
copyTreeSorted(join(here, 'game'), join(out, 'game'));
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  copyTreeSorted(join(here, 'screenshots'), join(out, 'screenshots'));
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Lentera Sheet: game/, screenshots/ and dossier.json written to output.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`Lentera Sheet: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  console.error('Check the caps: text 163840 bytes, at most 4 screenshots of 262144 bytes,');
  console.error('game/ at most 993 entries, 50331648 bytes, paths at most 1000 bytes.');
  process.exit(1);
}
