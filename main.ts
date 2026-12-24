// Lantern Vale hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output and writes
// the judge's dossier with the vendored make.fun library, byte for byte
// as the scorer recomputes it. Locally, MAKEFUN_OUTPUT_DIR stands in:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import { SCREENSHOTS } from "./screenshots-data.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots", "1-cover.jpg"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
} else {
  // The GitHub snapshot carries the screenshots as data (see
  // screenshots-data.ts); write the same JPEG bytes back out.
  for (const [name, b64] of Object.entries(SCREENSHOTS)) {
    writeFileSync(join(out, "screenshots", name), Buffer.from(b64, "base64"));
  }
}

// The scorer's caps: 160 KiB of source text in the dossier, at most four
// screenshots of 256 KiB, and game/ inside the platform's /output budget.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`dossier.json written (${dossier.length} bytes): Lantern Vale handed in.`);
