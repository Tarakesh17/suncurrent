// Suncurrent entry program (Node 22+, standard library only).
// The browser game lives in game/ as plain static files and its screenshots live in screenshots/.
// This program hands both to the output directory and writes dossier.json with the vendored
// make.fun dossier builder, refusing nothing the scorer would refuse.
//
// Run locally from the repository root:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (MAKEFUN_OUTPUT_DIR stands in for the grader's /output.)
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Same limits the scorer enforces: the dossier text budget, at most 4 screenshots of 256 KiB,
// and under game/ at most 993 files and directories, 48 MiB of files and 1000-byte paths
// (plus the 1 MiB index.html cap buildDossier applies on its own).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: Math.min(4, DOSSIER_MAX_IMAGES),
    max_bytes: Math.min(262144, DOSSIER_MAX_BYTES),
  },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

// Fresh copies each run so a dossier can never describe files left over from an earlier build.
mkdirSync(outDir, { recursive: true });
for (const dir of ['game', 'screenshots']) {
  const target = join(outDir, dir);
  rmSync(target, { recursive: true, force: true });
  const source = join(repoRoot, dir);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}
if (!existsSync(join(outDir, 'game', 'index.html'))) {
  console.error(`main.ts: game/index.html missing beside ${repoRoot}`);
  process.exit(1);
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes) in ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
