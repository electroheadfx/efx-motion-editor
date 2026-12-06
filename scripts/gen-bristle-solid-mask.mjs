#!/usr/bin/env node
/**
 * quick 261206-gjh: the deterministic generator for the bundled Solid Bristle
 * default tip (Q2b — corrective for the UAT-rejected Q2, 261206-dui).
 *
 * WHY THIS IS NOT SHIPPED CODE
 * It lives outside `app/src`, is wired into no build step, no package script
 * and no bundle resource (the `scripts/build-brush-tips.ts` precedent). It is
 * run once, by hand, whenever the Solid Bristle default tip is authored, and
 * the one 262,144-byte mask it writes is committed beside the Wootha tips.
 *
 * WHAT IT WRITES
 * Exactly TIP_MASK_BYTES (262,144 = 512 × 512 × 1, raw 8-bit R8 — the
 * engine's `TIP_MASK_BYTES` law in `packages/efx-watercolor/src/brushes/
 * deriveMask.ts`). The file is stored in IMAGE ORDER (top-down, so it opens
 * the right way up in any viewer); the engine flips the rows for mask-backed
 * tips on upload (`tipRowsForUpload`), never for procedural tips.
 *
 * RECIPE — THE STUDY STATISTICS ONLY, NEVER THE REFERENCE ASSET
 * Measured clump statistics of the 474×910 study reference: ~7 lanes across,
 * ~16 dots per column, dot length ~8 px, 12.4 % solid coverage. The mask
 * carries them in the FROZEN sampling's orientation (`tipMask`'s
 * `tipStrokeAnchored` arm): suv.x = the across offset (mask X maps ACROSS the
 * stroke) and suv.y = the along arc (mask Y maps ALONG it), so the lanes are
 * vertical bands along X and the dots march along Y. Concretely:
 *   · seven lanes across X sharing ~70 % of the 512 width — one fixed-seed
 *     PRNG (mulberry32, seeded from the named constant SEED_NAME) jitters
 *     each lane's integer width, integer pitch (38 or 40 texels), and
 *     integer phase; integer lane widths keep `fract(suv)` wrap exact;
 *   · dots of 7 texels along Y (the measured ~8) at that integer pitch;
 *   · interior alpha NEAR-FULL (255) so the frozen roughness carve
 *     (th = uRough · 0.45; at roughness 0.4 that is 0.18 and the smoothstep
 *     full-open at 0.68) never erases them;
 *   · every lane sits strictly inside the X margins and every dot row ends
 *     strictly before the Y rim, so the shader's `fract(suv)` wrap lands in
 *     empty texels — the tile is seamless on both axes with no fill law.
 * The measured solid-coverage fraction is asserted into the 10–15 % accept
 * band (target ~12 %) before the bytes are written.
 *
 * DETERMINISM: one fixed named seed, no timestamps, no absolute paths — the
 * same script always writes byte-identical output.
 *
 * Usage: node scripts/gen-bristle-solid-mask.mjs [--out <path>]
 * The default out is app/src/assets/brush-tips/bristle-solid.mask; tests pass
 * --out elsewhere. Prints the measured solid-coverage fraction, lane count,
 * per-lane dot counts and an FNV-1a digest of the bytes to stdout.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// The engine's constant ('../packages/efx-watercolor/src/brushes/deriveMask.ts'):
// a standalone zero-dependency script cannot import the TypeScript module, so
// the two constants are restated here and asserted against the byte count.
const TIP_MASK_EDGE = 512;
const TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE;

const DEFAULT_OUT = 'app/src/assets/brush-tips/bristle-solid.mask';

// The ONE named seed. Every byte below is a pure function of this string.
const SEED_NAME = 'gjh-bristle-solid-q2b';

const LANE_COUNT = 7;
// The seven lanes share this fraction of the across width (the reference's
// measured ~70 %); the rest is inter-lane gaps and the two margins.
const LANE_SHARE = 0.7;
// Dot length ~8 texels (the measured length); 7 keeps the duty in the ~12 %
// band at the 38–40 pitch while staying inside the "~8" measurement.
const DOT_LEN = 7;
// Integer pitches inside the measured 32–40 band, biased to its upper end so
// the duty lands near the measured 12.4 % (never the 15 %+ of a 32 pitch).
const PERIOD_CHOICES = [38, 40];
// The measured 12.4 % ± the plan's 10–15 % accept band.
const COVERAGE_MIN = 0.10;
const COVERAGE_MAX = 0.15;

const USAGE = [
  'gen-bristle-solid-mask — write the bundled Solid Bristle default tip mask.',
  '',
  'Usage: node scripts/gen-bristle-solid-mask.mjs [--out <path>]',
  '',
  `  --out     the mask file to write (default: ${DEFAULT_OUT})`,
].join('\n');

function fail(message) {
  console.error(`gen-bristle-solid-mask: ${message}`);
  process.exit(1);
}

/** FNV-1a over a string — the named seed → uint32. */
function fnv1aString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** FNV-1a over the mask bytes (the printed digest). */
function fnv1aBytes(bytes) {
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — the ONE PRNG, seeded once from the named seed. */
function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseArgs(argv) {
  let out = DEFAULT_OUT;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') {
      out = argv[++i];
      if (!out) fail('--out needs a path');
    } else if (arg === '--help' || arg === '-h') {
      console.log(USAGE);
      process.exit(0);
    } else {
      fail(`unknown argument: ${arg}\n${USAGE}`);
    }
  }
  return { out };
}

/**
 * Integer lane widths sharing TARGET total exactly: draw bounded weights from
 * the one PRNG, scale to the target, then hand the leftover units to the
 * largest fractional parts (stable index tie-break) so the run is exact and
 * deterministic.
 */
function laneWidths(rng) {
  const target = Math.round(TIP_MASK_EDGE * LANE_SHARE);
  const raw = Array.from({ length: LANE_COUNT }, () => 0.85 + rng() * 0.3);
  const rawSum = raw.reduce((sum, value) => sum + value, 0);
  const exact = raw.map((value) => (value / rawSum) * target);
  const widths = exact.map((value) => Math.floor(value));
  let leftover = target - widths.reduce((sum, value) => sum + value, 0);
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let k = 0; leftover > 0; k++, leftover--) widths[byFraction[k].index] += 1;
  return widths;
}

/**
 * Integer Y phase for one lane: the first dot starts at `phase` and the last
 * dot must END strictly before the 511 rim, so the seam between row 511 and
 * row 0 falls in empty texels of every lane (seamless `fract` wrap). Pick the
 * drawn phase from the valid set by PRNG index.
 */
function lanePhase(rng, period, length) {
  const valid = [];
  for (let phase = 1; phase < period; phase++) {
    const rimGap = (((511 - phase) % period) + period) % period;
    if (rimGap >= length) valid.push(phase);
  }
  if (valid.length === 0) throw new Error(`no seam-safe phase for period ${period}, length ${length}`);
  return valid[Math.floor(rng() * valid.length)];
}

function buildMask() {
  const rng = mulberry32(fnv1aString(SEED_NAME));

  const widths = laneWidths(rng);
  // Gaps: the two margins and the six inter-lane gaps split the rest of the
  // width deterministically (integer units, first gaps get the remainder).
  const laneTotal = widths.reduce((sum, value) => sum + value, 0);
  const gapTotal = TIP_MASK_EDGE - laneTotal;
  const gapCount = LANE_COUNT + 1;
  const gapBase = Math.floor(gapTotal / gapCount);
  const gapExtra = gapTotal - gapBase * gapCount;
  const gaps = Array.from({ length: gapCount }, (_, k) => gapBase + (k < gapExtra ? 1 : 0));

  const lanes = [];
  let x = gaps[0];
  for (let i = 0; i < LANE_COUNT; i++) {
    const period = PERIOD_CHOICES[Math.floor(rng() * PERIOD_CHOICES.length)];
    const phase = lanePhase(rng, period, DOT_LEN);
    lanes.push({ x, width: widths[i], period, phase });
    x += widths[i] + gaps[i + 1];
  }
  if (x !== TIP_MASK_EDGE) throw new Error(`lane layout ends at ${x}, not ${TIP_MASK_EDGE}`);

  const data = new Uint8Array(TIP_MASK_BYTES);
  const dotCounts = [];
  for (const lane of lanes) {
    let dots = 0;
    for (let start = lane.phase; start + DOT_LEN <= TIP_MASK_EDGE; start += lane.period) {
      for (let y = start; y < start + DOT_LEN; y++) {
        const row = y * TIP_MASK_EDGE + lane.x;
        data.fill(255, row, row + lane.width);
      }
      dots += 1;
    }
    dotCounts.push(dots);
  }
  return { data, lanes, dotCounts };
}

function main() {
  const { out } = parseArgs(process.argv.slice(2));
  const { data, lanes, dotCounts } = buildMask();
  if (data.length !== TIP_MASK_BYTES) {
    throw new Error(`wrote ${data.length} bytes, expected ${TIP_MASK_BYTES}`);
  }
  let solid = 0;
  for (let i = 0; i < data.length; i++) if (data[i] >= 128) solid += 1;
  const coverage = solid / data.length;
  if (coverage < COVERAGE_MIN || coverage > COVERAGE_MAX) {
    throw new Error(
      `measured solid coverage ${(coverage * 100).toFixed(2)} % outside the ${COVERAGE_MIN * 100}–${COVERAGE_MAX * 100} % band`,
    );
  }
  const digest = fnv1aBytes(data);

  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, data);

  console.log(`gen-bristle-solid-mask: wrote ${out}`);
  console.log(`  bytes: ${data.length} (${TIP_MASK_EDGE}x${TIP_MASK_EDGE} R8, seed "${SEED_NAME}")`);
  console.log(`  lanes: ${lanes.length} (widths ${lanes.map((lane) => lane.width).join('/')}, pitches ${lanes.map((lane) => lane.period).join('/')}, phases ${lanes.map((lane) => lane.phase).join('/')})`);
  console.log(`  dots per lane: ${dotCounts.join('/')}`);
  console.log(`  solid coverage: ${(coverage * 100).toFixed(2)} % (${solid} / ${data.length} texels)`);
  console.log(`  digest: 0x${digest.toString(16).padStart(8, '0')}`);
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
