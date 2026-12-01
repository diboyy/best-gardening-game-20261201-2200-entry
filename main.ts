// Sunpatch Allotment — make.fun gardening entry (Node 22, standard library only).
// This program hands the game in: it copies this repo's game/ and screenshots/
// beside it into /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, exactly as the kit
// requires. It is deterministic: two runs write identical bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the sealed scorer: game/ at most 993 entries and 48 MiB, index.html at
// most 1 MiB, 3-4 screenshots at most 256 KiB each, dossier text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(root: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      entries += 1;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) bytes += lstatSync(path).size;
    }
  };
  walk(root);
  return { entries, bytes };
}

function fail(message: string): void {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function checkScreenshots(dir: string): boolean {
  const shotsDir = join(dir, 'screenshots');
  const names = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (names.length < 3 || names.length > 4) {
    fail(`screenshots/ holds ${names.length} images (need 3 or 4)`);
    return false;
  }
  const maxBytes = caps.screenshots?.max_bytes ?? 262144;
  for (const name of names) {
    const path = join(shotsDir, name);
    const bytes = lstatSync(path).size;
    if (bytes > maxBytes) {
      fail(`screenshots/${name} is ${bytes} bytes (max ${maxBytes})`);
      return false;
    }
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      fail(`screenshots/${name} has a name the gate refuses`);
      return false;
    }
  }
  return true;
}

function main(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  // Fail early, before buildDossier, on the caps this program can check itself.
  if (!checkScreenshots(out)) return;
  const gameStats = countTree(join(out, 'game'));
  if (gameStats.entries > caps.game_max_files) {
    fail(`game/ has ${gameStats.entries} entries (max ${caps.game_max_files})`);
    return;
  }
  if (gameStats.bytes > caps.game_max_bytes) {
    fail(`game/ totals ${gameStats.bytes} bytes (max ${caps.game_max_bytes})`);
    return;
  }
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
