// Alley Cup: 3v3 Street Soccer — entrypoint.
// Copies game/ and screenshots/ beside this file into $MAKEFUN_OUTPUT_DIR
// and writes dossier.json there with the kit's buildDossier library.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error('MAKEFUN_OUTPUT_DIR is not set; refusing to write anywhere else.');
}

const here = dirname(fileURLToPath(import.meta.url));
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
  throw new Error(`game/ not found beside main.ts: ${gameDir}`);
}
if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
  throw new Error(`screenshots/ not found beside main.ts: ${shotsDir}`);
}

mkdirSync(outDir, { recursive: true });

// Copy the two input trees in. Never remove the output dir: the grader
// owns it, and on a root-owned /output a removal would fail as uid 65534.
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

let dossier: Uint8Array;
try {
  dossier = buildDossier(resolve(outDir), caps);
} catch (err) {
  if (err instanceof DossierError) {
    throw new Error(`buildDossier refused the entry (${err.limit ?? 'unknown limit'}): ${err.message}`);
  }
  throw err;
}
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Permissions: every output file 0644; any subfolder made under the
// output 0755 right away so the grader can read it.
function fixPermissions(dir: string): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      try {
        chmodSync(p, 0o755);
      } catch {
        // The output directory itself is the grader's; a chmod there
        // failing must not fail the build.
      }
      fixPermissions(p);
    } else if (st.isFile()) {
      chmodSync(p, 0o644);
    }
  }
}
fixPermissions(outDir);

// Keep the imported constants referenced so the build stays honest
// about the dossier limits it runs under.
void DOSSIER_MAX_BYTES;
void DOSSIER_MAX_IMAGES;
void GAME_PATH_MAX_BYTES;
void INDEX_HTML_MAX_BYTES;
