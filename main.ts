// ASTRA DRIFT — Starlight Survey: the hand-in program.
//
// It gathers the entry into the output directory the grader reads:
// game/ and screenshots/ copied over as they are, then dossier.json
// written by the kit's buildDossier so the scorer can compare it byte
// for byte. Node 22 standard library only; no install, no network.
//
// Run it outside the grader with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice: both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory holding this file.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader hands the program /output; a local run names its own dir.
// An environment value is read here as a plain path, nothing more.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The same caps the bounty gate scores against.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Start from a clean output directory so a stale file can never ride along.
if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// The game and its screenshots, copied file for file.
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// The dossier the scorer rebuilds and compares byte for byte.
const dossier = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`ASTRA DRIFT handed in: ${outDir} (dossier ${dossier.length} bytes)`);
