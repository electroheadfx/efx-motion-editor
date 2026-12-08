#!/usr/bin/env node
/**
 * quick 261206-gjh corrective (2026-12-06): the deterministic derivation of
 * the bundled Solid Bristle tips from the spike-012 demo's sampled tip.
 *
 * WHY THIS IS NOT SHIPPED CODE
 * It lives outside `app/src`, is wired into no build step, no package script
 * and no bundle resource (the `build-brush-tips.ts` precedent). It is run once,
 * by hand, whenever a Solid Bristle bundled tip is re-derived, and the
 * 262,144-byte masks it writes are committed beside the Wootha tips.
 *
 * SOURCES AND AUTHORIZATION
 * The artist's own square cuts of the spike-012 brush-demo tip:
 *   bristle-01.png (405×405) -> app/src/assets/brush-tips/bristle-solid.mask
 *   bristle-02.png (474×474) -> app/src/assets/brush-tips/bristle-solid-02.mask
 *   bristle-03.png (500×500) -> app/src/assets/brush-tips/bristle-solid-03.mask
 *     (replaced 2026-12-08 by the artist's bristle.png, 1024×1024, vertical
 *      streaks, `--rotate 0`)
 * The artist explicitly authorized using the demo tip, and these crops of it,
 * as the Solid Bristle default on 2026-12-06; that authorization overrides the
 * Q2b plan seam 4 for these assets. On 2026-12-07 the artist ruled the tips
 * rotated 90° clockwise (streaks vertical, matching bristle-03's own
 * orientation): `--rotate 90` for bristle-01/02, `--rotate 0` for bristle-03.
 * The source PNGs are not in the repo (they are the artist's files): this
 * script requires the crop at `--src`, and the committed mask is the artifact
 * of record. The asset's redistribution licence remains a RELEASE gate, not a
 * code gate.
 *
 * WHAT IT WRITES
 * Exactly TIP_MASK_BYTES (262,144 = 512×512×1, raw 8-bit R8) in IMAGE ORDER
 * (top-down, so it opens the right way up in any viewer; the engine flips the
 * rows for mask-backed tips on upload via `tipRowsForUpload`).
 *
 * PACKING
 * The source MUST be square. It is scaled to 512×512 (square to square, so
 * the aspect is preserved by construction) and the ALPHA channel is the mask.
 * No crop, no stretch, no side padding: the used U and V fractions are both 1.
 * The study sampler repeats this square along the stroke through the anchored
 * along-stretch, so a square swatch is the intended stamp.
 *
 * CONVERSION
 * The repo's authoring path (`scripts/build-brush-tips.ts`) normalizes PNGs
 * with ImageMagick and then runs the package's own `deriveMask` (never a
 * fork). This script uses the same tool for the geometric part — square
 * resize, alpha extraction — and the mask IS the alpha channel (`deriveMask`'s
 * alpha branch: any pixel below MASK_ALPHA_THRESHOLD selects it). No
 * flattening, never composite on white. The resample filter is ImageMagick's
 * default, deterministic for a fixed version.
 *
 * DETERMINISM: fixed source, fixed target geometry, no timestamps, no
 * absolute paths in the output — the same tool version always writes
 * byte-identical bytes.
 *
 * Usage: node scripts/gen-bristle-solid-mask.mjs --src <square png> --out <path> [--rotate <deg>] [--magick <bin>]
 * Example:
 *   node scripts/gen-bristle-solid-mask.mjs --src ~/Desktop/bristle-01.png --rotate 90 \
 *     --out app/src/assets/brush-tips/bristle-solid.mask
 *   node scripts/gen-bristle-solid-mask.mjs --src ~/Desktop/bristle-02.png --rotate 90 \
 *     --out app/src/assets/brush-tips/bristle-solid-02.mask
 *   node scripts/gen-bristle-solid-mask.mjs --src ~/Desktop/bristle-03.png \
 *     --out app/src/assets/brush-tips/bristle-solid-03.mask
 * Prints the source and mask geometry, the alpha statistics and an FNV-1a
 * digest.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// The engine's constant ('../packages/efx-watercolor/src/brushes/deriveMask.ts'):
// a standalone zero-dependency script cannot import the TypeScript module, so
// the two constants are restated here and asserted against the byte count.
const TIP_MASK_EDGE = 512;
const TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE;

const DEFAULT_MAGICK = 'magick';

class UsageError extends Error {}

const USAGE = [
  'gen-bristle-solid-mask — derive a bundled Solid Bristle tip mask.',
  '',
  'Usage: node scripts/gen-bristle-solid-mask.mjs --src <square png> --out <path> [--rotate <deg>] [--magick <bin>]',
  '',
  '  --src     a SQUARE crop of the spike-012 demo tip (405x405 / 474x474 / 500x500)',
  '  --out     the mask file to write (262,144 bytes, 512x512 R8)',
  '  --rotate  clockwise rotation in degrees before extraction (0 / 90 / 180 / 270; default 0)',
  `  --magick  the ImageMagick binary (default: ${DEFAULT_MAGICK})`,
  '  --help    this text',
].join('\n');

function fail(message) {
  console.error(`gen-bristle-solid-mask: ${message}`);
  process.exit(1);
}

function fnv1aBytes(bytes) {
  let h = 2166136261;
  for (let index = 0; index < bytes.length; index += 1) {
    h ^= bytes[index];
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ROTATIONS = new Set([0, 90, 180, 270]);

function parseArgs(argv) {
  const args = { src: undefined, out: undefined, magick: DEFAULT_MAGICK, rotate: 0 };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => {
      const value = argv[index + 1];
      if (value === undefined) throw new UsageError(`${arg} needs a value`);
      index += 1;
      return value;
    };
    if (arg === '--help' || arg === '-h') {
      console.log(USAGE);
      process.exit(0);
    } else if (arg === '--src') args.src = next();
    else if (arg === '--out') args.out = next();
    else if (arg === '--magick') args.magick = next();
    else if (arg === '--rotate') {
      const degrees = Number(next());
      if (!ROTATIONS.has(degrees)) {
        throw new UsageError(`--rotate must be one of 0 / 90 / 180 / 270 (got ${degrees})`);
      }
      args.rotate = degrees;
    } else throw new UsageError(`unknown argument: ${arg}\n${USAGE}`);
  }
  if (args.src === undefined) throw new UsageError(`--src is required\n${USAGE}`);
  if (args.out === undefined) throw new UsageError(`--out is required\n${USAGE}`);
  return args;
}

/** The source's pixel dimensions via the same tool that will resample it. */
function imageSize(magick, src) {
  const out = execFileSync(magick, [src, '-format', '%w %h', 'info:'], { encoding: 'utf8' });
  const [width, height] = out.trim().split(/\s+/).map(Number);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error(`unreadable source dimensions: ${out}`);
  }
  return { width, height };
}

/**
 * The source alpha, scaled square-to-square to the mask edge, optionally
 * rotated clockwise (90° multiples keep the square exact — a pure texel
 * permutation, never a resample). Returns the mask bytes plus the source
 * geometry for the report.
 */
function buildMask(magick, src, rotate = 0) {
  const { width, height } = imageSize(magick, src);
  if (width !== height) {
    throw new Error(
      `source must be square (got ${width}x${height}); pack a square crop, never a squeezed or padded one`,
    );
  }
  // Verify the square resize lands on exactly 512×512 — a rounded result must
  // never silently change the stamp geometry.
  const fitted = execFileSync(
    magick,
    [src, '-resize', `${TIP_MASK_EDGE}x${TIP_MASK_EDGE}`, '-format', '%w %h', 'info:'],
    { encoding: 'utf8' },
  ).trim().split(/\s+/).map(Number);
  if (fitted[0] !== TIP_MASK_EDGE || fitted[1] !== TIP_MASK_EDGE) {
    throw new Error(
      `square resize produced ${fitted[0]}x${fitted[1]}, expected ${TIP_MASK_EDGE}x${TIP_MASK_EDGE}`,
    );
  }
  const mask = execFileSync(
    magick,
    [
      src,
      '-resize', `${TIP_MASK_EDGE}x${TIP_MASK_EDGE}`,
      ...(rotate !== 0 ? ['-rotate', `${rotate}`] : []),
      '-alpha', 'extract',
      '-depth', '8',
      'gray:-',
    ],
    { maxBuffer: TIP_MASK_BYTES + 1024 },
  );
  if (mask.length !== TIP_MASK_BYTES) {
    throw new Error(`ImageMagick returned ${mask.length} bytes, expected ${TIP_MASK_BYTES}`);
  }
  return { mask: new Uint8Array(mask), source: { width, height } };
}

function alphaStats(mask) {
  let sum = 0;
  let nonZero = 0;
  let solid = 0;
  for (const value of mask) {
    sum += value;
    if (value > 0) nonZero += 1;
    if (value >= 128) solid += 1;
  }
  const total = mask.length;
  return {
    mean: sum / total / 255,
    nonZero: nonZero / total,
    solid: solid / total,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const src = resolve(args.src);
  const out = resolve(args.out);
  if (!existsSync(src)) {
    fail(`source not found: ${args.src}\n  (the artist's crops live outside the repo; pass --src <png>)`);
  }
  const { mask, source } = buildMask(args.magick, src, args.rotate);
  if (mask.length !== TIP_MASK_BYTES) {
    throw new Error(`wrote ${mask.length} bytes, expected ${TIP_MASK_BYTES}`);
  }
  const stats = alphaStats(mask);
  if (stats.nonZero <= 0) throw new Error('the derived mask is empty');
  const digest = fnv1aBytes(mask);

  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, mask);

  console.log(`gen-bristle-solid-mask: wrote ${args.out}`);
  console.log(`  bytes: ${mask.length} (${TIP_MASK_EDGE}x${TIP_MASK_EDGE} R8, square, full U/V)`);
  console.log(`  source: ${args.src} (${source.width}x${source.height}) -> ${TIP_MASK_EDGE}x${TIP_MASK_EDGE}${args.rotate !== 0 ? `, rotated ${args.rotate}° cw` : ''}`);
  console.log(`  alpha: mean ${stats.mean.toFixed(4)}, non-zero ${(stats.nonZero * 100).toFixed(2)} %, solid ${(stats.solid * 100).toFixed(2)} %`);
  console.log(`  digest: 0x${digest.toString(16).padStart(8, '0')}`);
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
