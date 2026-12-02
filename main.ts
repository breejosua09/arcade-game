// Emberkeeper entry program (Node 22, standard library only): copies this
// repository's game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json with the vendored
// make.fun library, so the scorer can rebuild the same dossier byte for
// byte. Deterministic: the same repository always writes the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse, so a local run fails first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

function checkShots(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) return ['screenshots/ is missing'];
  const names = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (names.length === 0) problems.push('screenshots/ holds no image');
  if (names.length > 4) problems.push(`screenshots/ has ${names.length} files (max 4)`);
  for (const name of names) {
    const p = join(shotsDir, name);
    if (!lstatSync(p).isFile()) { problems.push(`screenshots/${name} is not a regular file`); continue; }
    if (lstatSync(p).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
    const head = readFileSync(p).subarray(0, 3);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return problems;
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

const shotProblems = checkShots(out);
if (shotProblems.length > 0) {
  console.error(`main.ts: no dossier.json written:\n${shotProblems.map((p) => `  ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`main.ts: wrote ${join(out, 'dossier.json')}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: buildDossier refuses: ${err.message}`);
    } else {
      throw err;
    }
    process.exitCode = 1;
  }
}
