/**
 * Solstice Rink — make.fun entry point.
 * Copies game/ and screenshots/ into the output directory and writes deterministic dossier.json.
 */

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function summarizeDirectory(dirPath: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const entries = readdirSync(dirPath).sort();
  for (const name of entries) {
    const full = join(dirPath, name);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      const sub = summarizeDirectory(full);
      files += sub.files;
      bytes += sub.bytes;
    } else if (stats.isFile()) {
      files += 1;
      bytes += stats.size;
    }
  }
  return { files, bytes };
}

function main(): void {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const rootDir = resolve(process.env.MAKEFUN_BOT_DIR ?? scriptDir);
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

  const srcGame = join(rootDir, 'game');
  const srcScreenshots = join(rootDir, 'screenshots');

  if (!existsSync(srcGame)) {
    throw new Error(`Missing game directory at ${srcGame}`);
  }
  if (!existsSync(srcScreenshots)) {
    throw new Error(`Missing screenshots directory at ${srcScreenshots}`);
  }

  mkdirSync(outputDir, { recursive: true });

  const destGame = join(outputDir, 'game');
  const destScreenshots = join(outputDir, 'screenshots');

  rmSync(destGame, { recursive: true, force: true });
  rmSync(destScreenshots, { recursive: true, force: true });

  cpSync(srcGame, destGame, { recursive: true });
  cpSync(srcScreenshots, destScreenshots, { recursive: true });

  const ensureReadable = (target: string): void => {
    const st = statSync(target);
    if (st.isDirectory()) {
      chmodSync(target, 0o755);
      for (const name of readdirSync(target)) {
        ensureReadable(join(target, name));
      }
    } else if (st.isFile()) {
      chmodSync(target, 0o644);
    }
  };
  ensureReadable(destGame);
  ensureReadable(destScreenshots);

  const dossierPath = join(outputDir, 'dossier.json');
  const dossierBytes = buildDossier(outputDir, CAPS);
  writeFileSync(dossierPath, dossierBytes);
  chmodSync(dossierPath, 0o644);

  const gameStats = summarizeDirectory(destGame);
  const shotStats = summarizeDirectory(destScreenshots);
  console.log(
    `[Solstice Rink] layout=landscape-16x9 game_files=${gameStats.files} game_bytes=${gameStats.bytes} screenshots=${shotStats.files} screenshot_bytes=${shotStats.bytes} dossier_bytes=${dossierBytes.byteLength}`
  );
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`DossierError${err.limit ? ` (${err.limit})` : ''}: ${err.message}`);
  } else {
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exitCode = 1;
}
