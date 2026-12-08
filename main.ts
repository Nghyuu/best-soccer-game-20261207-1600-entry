// Beach Volley Soccer — hand-in program.
//
// Copies game/ and screenshots/ from this repository into the directory
// named by MAKEFUN_OUTPUT_DIR and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts. It throws when
// MAKEFUN_OUTPUT_DIR is unset (there is no ./output fallback), never
// removes the output directory, and every chmod is guarded so a platform
// that forbids it cannot fail the hand-in.

import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function tryChmod(path: string, mode: number): void {
  try {
    chmodSync(path, mode);
  } catch {
    // Some sandboxes forbid chmod; the files are still readable.
  }
}

function copyTree(sourceDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  for (const name of readdirSync(sourceDir)) {
    const from = join(sourceDir, name);
    const to = join(destDir, name);
    const info = statSync(from);
    if (info.isDirectory()) {
      copyTree(from, to);
    } else if (info.isFile()) {
      cpSync(from, to);
      tryChmod(to, 0o644);
    }
  }
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) {
    throw new Error('MAKEFUN_OUTPUT_DIR is not set');
  }
  const repoRoot = new URL('.', import.meta.url).pathname;
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

  mkdirSync(outDir, { recursive: true });
  copyTree(gameDir, join(outDir, 'game'));
  copyTree(shotsDir, join(outDir, 'screenshots'));

  // The dossier is built from what was just copied, so it always describes
  // the exact files handed in.
  const dossier = buildDossier(outDir, CAPS);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  tryChmod(dossierPath, 0o644);

  // A last sanity read so a truncated write fails loudly here, not later.
  const written = readFileSync(dossierPath);
  if (written.length !== dossier.length) {
    throw new Error(`dossier.json wrote ${written.length} bytes, expected ${dossier.length}`);
  }
}

main();
