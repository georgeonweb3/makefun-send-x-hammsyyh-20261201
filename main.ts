// make.fun entry for "Send X to @hammsyyh_" (u-hamsyh-send-x-to-hammsyyh-257cec1c).
// Node 22+, standard library only. Copies POST.json from the repository root
// to MAKEFUN_OUTPUT_DIR (fallback /output) byte-for-byte, where the gate reads it.
// The entry is the X post itself; POST.json names that post.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const candidates = [
  process.env.MAKEFUN_BOT_DIR,
  scriptDir,
  process.cwd(),
  '/bot',
].filter((d): d is string => typeof d === 'string' && d.length > 0);

const source = candidates
  .map((d) => join(d, 'POST.json'))
  .find((p) => existsSync(p));

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!source) {
  console.error('POST.json not found in any candidate repository root');
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(source, join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  console.error(`POST.json could not be copied from ${source}: ${(err as Error).message}`);
  process.exit(1);
}
