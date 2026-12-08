// main.ts — hands Spot-Kick Duel in to make.fun.
// Copies game/ and screenshots/ into $MAKEFUN_OUTPUT_DIR and writes
// dossier.json with the kit's buildDossier. Node 22 standard library only.
// The output directory is never removed; folders are made 0755 the moment
// they are created and files 0644 before the program exits.

import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error('MAKEFUN_OUTPUT_DIR is not set');
}

const repoRoot = dirname(fileURLToPath(import.meta.url));

// Make a folder, then set its mode right away so the grader can read it.
function mkdirChmod(path: string): void {
  mkdirSync(path, { recursive: true });
  try {
    chmodSync(path, 0o755);
  } catch {
    // The mode is best-effort; a read-only filesystem still holds the files.
  }
}

// Copy one file and set its mode to 0644.
function copyFileChmod(src: string, dest: string): void {
  writeFileSync(dest, readFileSync(src));
  try {
    chmodSync(dest, 0o644);
  } catch {
    // Best-effort, as above.
  }
}

// Recursively copy a directory tree: every folder is chmodded 0755 the
// moment it is created, every file 0644 the moment it is written.
function copyTree(srcDir: string, destDir: string): void {
  mkdirChmod(destDir);
  for (const entry of readdirSync(srcDir)) {
    const src = join(srcDir, entry);
    const dest = join(destDir, entry);
    const st = statSync(src);
    if (st.isDirectory()) {
      copyTree(src, dest);
    } else if (st.isFile()) {
      copyFileChmod(src, dest);
    }
  }
}

// The output root itself: created, never removed.
mkdirChmod(outDir);

// The game and its screenshots, copied whole.
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

// The dossier the judge reads, built by the kit's own library.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648
});
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
try {
  chmodSync(dossierPath, 0o644);
} catch {
  // Best-effort, as above.
}
