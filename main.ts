// main.ts — hands Kampung Cup Final in.
// Node 22, standard library only. Reads $MAKEFUN_OUTPUT_DIR (throws when unset),
// copies game/ and screenshots/ from this repository into the output directory,
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// It never removes the output directory and never falls back to ./output.
import { cpSync, mkdirSync, writeFileSync, chmodSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error('MAKEFUN_OUTPUT_DIR is not set: this program writes only to the directory it names');
}

const repoRoot = dirname(fileURLToPath(import.meta.url));

function copyTreeInto(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  try { chmodSync(destDir, 0o755); } catch { /* the output dir itself is the grader's; best effort only */ }
  for (const name of readdirSync(srcDir)) {
    const src = join(srcDir, name);
    const dest = join(destDir, name);
    const st = statSync(src);
    if (st.isDirectory()) {
      copyTreeInto(src, dest);
    } else if (st.isFile()) {
      cpSync(src, dest);
      chmodSync(dest, 0o644);
    }
  }
}

// The output directory is created by the platform; never remove it, never chmod it bare.
mkdirSync(outDir, { recursive: true });

// game/ first, then screenshots/, both copied whole from this repository.
copyTreeInto(join(repoRoot, 'game'), join(outDir, 'game'));
copyTreeInto(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

// The dossier is built from what was just written, so it always matches the hand-in.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
