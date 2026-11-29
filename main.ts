// main.ts — Ashfall Duel's hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ to /output
// and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_IMAGES, DOSSIER_MAX_BYTES, GAME_PATH_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps, as the kit's gate states them: the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ holds
// at most 993 files and directories and 48 MiB in all, and no path under
// game/ is longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

// A quick local pre-flight, so a bad tree fails here with a plain
// message instead of inside buildDossier: count game/'s entries and
// bytes, and check the screenshots' names and sizes.
const problems: string[] = [];
let entries = 0;
let totalBytes = 0;
const walk = (dir: string, rel: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    entries += 1;
    if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
      problems.push(`game/${path}: path over ${GAME_PATH_MAX_BYTES} bytes`);
    }
    if (entry.isDirectory()) walk(join(dir, entry.name), path);
    else if (entry.isFile()) totalBytes += lstatSync(join(dir, entry.name)).size;
    else problems.push(`game/${path}: not a plain file or directory`);
  }
};
walk(join(here, 'game'), '');
if (entries > 993) problems.push(`game/: ${entries} files and directories (max 993)`);
if (totalBytes > 50331648) problems.push(`game/: ${totalBytes} bytes (max 50331648)`);
if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html is missing');
else if (lstatSync(join(here, 'game', 'index.html')).size > 1048576) {
  problems.push('game/index.html is over 1 MiB');
}
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/: ${shots.length} images (need 3 or 4)`);
for (const name of shots) {
  if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
  if (lstatSync(join(here, 'screenshots', name)).size > DOSSIER_MAX_BYTES) {
    problems.push(`screenshots/${name}: over ${DOSSIER_MAX_BYTES} bytes`);
  }
}
if (problems.length > 0) {
  console.error(`main.ts: entry refused before the dossier:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // A short fingerprint of the dossier, so two runs can be compared
  // byte for byte: the grader runs this program twice and both runs
  // must write the same bytes.
  const digest = createHash('sha256').update(readFileSync(join(out, 'dossier.json'))).digest('hex').slice(0, 16);
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${shots.length} screenshots, ${entries} game entries, dossier sha256 ${digest}…)`);
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
