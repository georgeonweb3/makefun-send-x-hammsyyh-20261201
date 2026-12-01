// make.fun entry for "Send X to @hammsyyh_" (u-hamsyh-send-x-to-hammsyyh-257cec1c).
// Node 22+, standard library only. Copies POST.json from the repository root
// to MAKEFUN_OUTPUT_DIR (fallback /output) byte-for-byte, where the gate reads it.
// The entry is the X post itself; POST.json names that post.

import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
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
const dest = join(OUTPUT_DIR, 'POST.json');
// Copy via a temp file in the same directory, then rename into place, so a
// reader never sees a half-written POST.json.
const tmp = join(OUTPUT_DIR, `.POST.json.tmp-${process.pid}`);
try {
  copyFileSync(source, tmp);
  renameSync(tmp, dest);
} catch (err) {
  console.error(`POST.json could not be copied from ${source}: ${(err as Error).message}`);
  process.exit(1);
}

// Read-back verification: the copied file must be byte-identical to the
// source, parse as JSON, and name a real X post. The placeholder status id
// "0" is rejected here so an unswapped POST.json can never pass a run.
const sourceBytes = readFileSync(source);
const destBytes = readFileSync(dest);
if (!sourceBytes.equals(destBytes)) {
  console.error('POST.json copy is not byte-identical to the repository file');
  process.exit(1);
}
let parsed: unknown;
try {
  parsed = JSON.parse(destBytes.toString('utf8'));
} catch {
  console.error('POST.json is not valid JSON');
  process.exit(1);
}
const url = (parsed as { url?: unknown }).url;
const match = typeof url === 'string'
  ? /^https:\/\/(?:x\.com|twitter\.com)\/[^/]+\/status\/(\d+)$/.exec(url)
  : null;
if (!match || match[1] === '0') {
  console.error(`POST.json url does not name a real X post: ${String(url)}`);
  process.exit(1);
}
// Real X status ids are long snowflakes with no leading zero; a short or
// zero-padded id means the URL was hand-typed or truncated, not copied from
// a live post. Reject it rather than point the gate at a dead link.
const statusId = match[1];
if (statusId.length < 15 || statusId.startsWith('0')) {
  console.error(`POST.json status id is not a plausible X snowflake: ${statusId}`);
  process.exit(1);
}
