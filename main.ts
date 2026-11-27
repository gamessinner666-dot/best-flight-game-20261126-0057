// Valvik Airmail submission entrypoint for Node 22 (standard library only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and emits
// canonical dossier.json via the unchanged kit library vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function copyTreeClean(srcDir: string, dstDir: string): void {
  if (existsSync(dstDir)) {
    rmSync(dstDir, { recursive: true, force: true });
  }
  mkdirSync(dstDir, { recursive: true });
  cpSync(srcDir, dstDir, { recursive: true });
}

function packageFlightEntry(): void {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');

  if (!existsSync(join(gameSrc, 'index.html'))) {
    throw new Error(`Missing required game entrypoint: ${join(gameSrc, 'index.html')}`);
  }
  if (!existsSync(shotsSrc)) {
    throw new Error(`Missing required screenshots directory: ${shotsSrc}`);
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTreeClean(gameSrc, join(OUTPUT_DIR, 'game'));
  copyTreeClean(shotsSrc, join(OUTPUT_DIR, 'screenshots'));

  const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
}

packageFlightEntry();
