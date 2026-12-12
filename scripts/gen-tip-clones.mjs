#!/usr/bin/env node
/**
 * quick 261212-p1x / Task 2: the deterministic dev-side generator of per-tip
 * variation clones for the machine brush-texture library.
 *
 * WHY THIS IS NOT SHIPPED CODE
 * It lives outside `app/src`, is wired into no build step, no package script
 * and no bundle resource (the `gen-bristle-solid-mask.mjs` precedent). It is
 * run by hand, dev-side, when a developer wants the four variation clones of
 * one or more tips in the MACHINE library (`~/.config/efx-motion/brushes`).
 * The artist never runs it and no project (.mce) ever carries its output.
 *
 * THE LAW (D-05, supersedes nothing — it is new)
 * Each base tip gets CLONE_VARIANT_COUNT = 4 clone masks behind the existing
 * per-stroke `textureId` seam, stored as plain mask-registry entries
 * `${baseId}#vN`:
 *
 *   variant 0  identity
 *   variant 1  horizontal flip   (x -> 511 - x)
 *   variant 2  vertical flip     (y -> 511 - y)
 *   variant 3  both flips
 *
 * The FLIP runs first and is exact (the mask law: the engine re-encodes the
 * same RGBA layout Rust's `encode_mask_webp` writes — RGB constant 255,
 * alpha = the mask).
 *
 * Then a per-variant BORDER-WEIGHTED CLOUD DISPLACEMENT is applied:
 *   - seed = FNV-1a(`${baseDigest}:${variant}`) — a pure function of the
 *     base bytes' content address and the variant, never a clock or a path;
 *   - a mulberry32 stream fills a 32x32 node grid of (dx, dy) in [-1, 1] on a
 *     16 px coarse lattice (two nodes per axis wrap, so the field tiles);
 *   - per pixel the field is bilinearly interpolated, scaled by
 *     amplitude x 512 (amplitude ~4–8% of the chip), and multiplied by the
 *     border fade weight clamp(min(x, 511-x, y, 511-y) / 64, 0, 1) — at the
 *     chip border the weight is EXACTLY 0, so the edge pixels equal the
 *     flipped base byte-for-byte;
 *   - the flipped mask is sampled bilinearly at the displaced coordinate,
 *     clamped to [0, 511].
 *
 * Determinism: fixed inputs, no timestamps, no absolute paths in the output —
 * two runs over the same base write byte-identical variant files and the same
 * manifest (pinned by `--self-test`).
 *
 * STORAGE
 *   <root>/catalog.json   the machine catalog (READ ONLY here — rows are
 *                         resolved by `--id`; this script never edits it);
 *   <root>/<digest>.webp  one content-addressed lossless 512x512 WebP per
 *                         clone (digest = sha256 of the written file bytes;
 *                         a same-named file with different bytes is REFUSED,
 *                         never overwritten);
 *   <root>/clones.json    { version: 1, entries: [{ baseDigest, digest,
 *                         variant }] } — Rust scans it leniently and validates
 *                         every row (64-hex digests, variant 0..3, base
 *                         present, usable file). This script upserts ONLY the
 *                         regenerated base's rows (atomically, tmp + rename)
 *                         and keeps every other base's rows untouched.
 *
 * Usage:
 *   node scripts/gen-tip-clones.mjs --id wc/custom-<hex12> [--id ...] \
 *     [--root <dir>] [--amplitude <0.04..0.08>] [--magick <bin>]
 *   node scripts/gen-tip-clones.mjs --self-test [--amplitude <...>] [--magick <bin>]
 *
 * `--self-test` builds a synthetic base + catalog row in a TEMP root, runs the
 * generation twice, and pins determinism, the four exact flip mirrors, the
 * zero-fade border, the manifest upsert and the < 50 ms per-variant generation
 * budget. It never touches the user library.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

// The engine's constants ('../packages/efx-watercolor/src/brushes/
// deriveMask.ts'): a standalone zero-dependency script cannot import the
// TypeScript module, so the mask geometry is restated here and asserted
// against the byte count on every read and write.
const TIP_MASK_EDGE = 512;
const TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE;

// The package's clone-id law (../packages/efx-watercolor/src/brushes/
// cloneIds.ts), restated for the file name comment only — the registry entry
// is `<baseId>#v<variant>`.
const CLONE_VARIANT_COUNT = 4;

// The displacement law (D-05).
const GRID_SPACING = 16; // px between lattice nodes
const GRID_NODES = TIP_MASK_EDGE / GRID_SPACING; // 32 nodes per axis
const FADE_EDGE_PX = 64; // the border fade ramps over this many px

const AMPLITUDE_MIN = 0.04;
const AMPLITUDE_MAX = 0.08;
const AMPLITUDE_DEFAULT = 0.06;

// The manifest's format version (mirrors BRUSH_LIBRARY_CLONES_VERSION).
const CLONES_VERSION = 1;

const DEFAULT_MAGICK = 'magick';
const MAX_WEBP_BYTES = 16 * 1024 * 1024;
const MAX_ALPHA_BYTES = TIP_MASK_BYTES + 1024;

class UsageError extends Error {}

const USAGE = [
  'gen-tip-clones — write the 4 variation clones of machine-library tips.',
  '',
  'Usage: node scripts/gen-tip-clones.mjs --id wc/custom-<hex12> [--id ...] [--root <dir>] [--amplitude <0.04..0.08>] [--magick <bin>]',
  '       node scripts/gen-tip-clones.mjs --self-test [--amplitude <0.04..0.08>] [--magick <bin>]',
  '',
  '  --id         a catalog.json row id to give its 4 clones (repeatable)',
  '  --root       the machine library root (default: ~/.config/efx-motion/brushes)',
  '  --amplitude  displacement strength as a fraction of the chip (0.04..0.08; default 0.06)',
  `  --magick     the ImageMagick binary (default: ${DEFAULT_MAGICK})`,
  '  --self-test  run the temp-root self-test (determinism / mirrors / border / upsert / timing)',
  '  --help       this text',
].join('\n');

function fail(message) {
  console.error(`gen-tip-clones: ${message}`);
  process.exit(1);
}

function sha256hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/** FNV-1a over the seed string (pure ASCII: a 64-hex digest, ':', one digit). */
function fnv1aText(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index) & 0xff;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** mulberry32 — a tiny deterministic 32-bit PRNG (one draw in [0, 1)). */
function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function parseArgs(argv) {
  const args = {
    ids: [],
    root: undefined,
    amplitude: AMPLITUDE_DEFAULT,
    magick: DEFAULT_MAGICK,
    selfTest: false,
  };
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
    } else if (arg === '--id') args.ids.push(next());
    else if (arg === '--root') args.root = next();
    else if (arg === '--magick') args.magick = next();
    else if (arg === '--amplitude') {
      const value = Number(next());
      if (!Number.isFinite(value) || value < AMPLITUDE_MIN || value > AMPLITUDE_MAX) {
        throw new UsageError(
          `--amplitude must be a number in ${AMPLITUDE_MIN}..${AMPLITUDE_MAX} (got ${next === undefined ? 'nothing' : value})`,
        );
      }
      args.amplitude = value;
    } else if (arg === '--self-test') args.selfTest = true;
    else throw new UsageError(`unknown argument: ${arg}\n${USAGE}`);
  }
  if (!args.selfTest && args.ids.length === 0) {
    throw new UsageError(`--id is required (or pass --self-test)\n${USAGE}`);
  }
  return args;
}

// ---------------------------------------------------------------------------
// Library IO.
// ---------------------------------------------------------------------------

function readCatalogEntries(root) {
  const path = join(root, 'catalog.json');
  let document;
  try {
    document = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`could not read ${path}: ${error.message}`);
  }
  if (document === null || typeof document !== 'object' || !Array.isArray(document.entries)) {
    throw new Error(`${path} has no entries array`);
  }
  return document.entries;
}

function resolveBase(entries, id) {
  const row = entries.find((entry) => entry !== null && typeof entry === 'object' && entry.id === id);
  if (row === undefined) throw new Error(`unknown tip id: ${id} (no catalog.json row carries it)`);
  if (typeof row.digest !== 'string' || !/^[0-9a-f]{64}$/.test(row.digest)) {
    throw new Error(`catalog row ${id} has an invalid digest (expected 64 lower-case hex)`);
  }
  return row;
}

/** The stored WebP's alpha channel, via the same tool that writes it. */
function readMaskAlpha(magick, path) {
  const out = execFileSync(magick, [path, '-alpha', 'extract', '-depth', '8', 'gray:-'], {
    maxBuffer: MAX_ALPHA_BYTES,
  });
  if (out.length !== TIP_MASK_BYTES) {
    throw new Error(`decoding ${path} yielded ${out.length} alpha bytes, expected ${TIP_MASK_BYTES}`);
  }
  return new Uint8Array(out.buffer, out.byteOffset, out.length);
}

/** Lossless 512x512 WebP: RGB constant 255, alpha = the mask (Rust's layout). */
function encodeMaskWebp(magick, mask) {
  const rgba = Buffer.alloc(TIP_MASK_BYTES * 4);
  for (let index = 0; index < TIP_MASK_BYTES; index += 1) {
    const offset = index * 4;
    rgba[offset] = 255;
    rgba[offset + 1] = 255;
    rgba[offset + 2] = 255;
    rgba[offset + 3] = mask[index];
  }
  return execFileSync(
    magick,
    [
      '-size', `${TIP_MASK_EDGE}x${TIP_MASK_EDGE}`,
      '-depth', '8',
      'rgba:-',
      '-define', 'webp:lossless=true',
      '-define', 'webp:exact=true',
      '-define', 'webp:method=6',
      '-quality', '100',
      'webp:-',
    ],
    { input: rgba, maxBuffer: MAX_WEBP_BYTES },
  );
}

/** Content addressing: an existing same-named file must hash to its name. */
function writeContentAddressed(root, digest, bytes) {
  const target = join(root, `${digest}.webp`);
  if (existsSync(target)) {
    const existing = readFileSync(target);
    if (sha256hex(existing) !== digest) {
      throw new Error(`refusing to overwrite ${target}: its bytes do not hash to its name (digest collision)`);
    }
    return;
  }
  mkdirSync(root, { recursive: true });
  const temp = join(root, `.${digest}.webp.tmp`);
  writeFileSync(temp, bytes);
  renameSync(temp, target);
}

/** The manifest's current rows; a corrupt manifest fails loudly (dev tool). */
function readClonesManifest(root) {
  const path = join(root, 'clones.json');
  if (!existsSync(path)) return { version: CLONES_VERSION, entries: [] };
  let document;
  try {
    document = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`could not parse ${path}: ${error.message} (fix or remove it before regenerating)`);
  }
  if (document === null || typeof document !== 'object' || !Array.isArray(document.entries)) {
    throw new Error(`${path} has no entries array`);
  }
  return { version: CLONES_VERSION, entries: document.entries };
}

/**
 * Replace ONLY this base's rows (in variant order), keep every other row in
 * file order, and rewrite the manifest atomically (temp + rename).
 */
function upsertClonesManifest(root, baseDigest, rows) {
  const manifest = readClonesManifest(root);
  const others = manifest.entries.filter(
    (row) => !(row !== null && typeof row === 'object' && row.baseDigest === baseDigest),
  );
  const next = { version: CLONES_VERSION, entries: [...others, ...rows] };
  const path = join(root, 'clones.json');
  const temp = join(root, '.clones.json.tmp');
  writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`);
  renameSync(temp, path);
}

// ---------------------------------------------------------------------------
// The displacement law (D-05).
// ---------------------------------------------------------------------------

/**
 * The exact flip: variant 0 identity, 1 horizontal, 2 vertical, 3 both.
 * A pure texel permutation — byte mirrors by construction.
 */
function flipMask(mask, variant) {
  const out = new Uint8Array(TIP_MASK_BYTES);
  const flipX = (variant & 1) === 1;
  const flipY = (variant & 2) === 2;
  for (let y = 0; y < TIP_MASK_EDGE; y += 1) {
    const sourceY = flipY ? TIP_MASK_EDGE - 1 - y : y;
    for (let x = 0; x < TIP_MASK_EDGE; x += 1) {
      const sourceX = flipX ? TIP_MASK_EDGE - 1 - x : x;
      out[y * TIP_MASK_EDGE + x] = mask[sourceY * TIP_MASK_EDGE + sourceX];
    }
  }
  return out;
}

/** The 32x32 lattice of (dx, dy) in [-1, 1) for one variant seed. */
function buildDisplacementGrid(seed) {
  const next = mulberry32(seed);
  const dx = new Float64Array(GRID_NODES * GRID_NODES);
  const dy = new Float64Array(GRID_NODES * GRID_NODES);
  for (let index = 0; index < dx.length; index += 1) {
    dx[index] = next() * 2 - 1;
    dy[index] = next() * 2 - 1;
  }
  return { dx, dy };
}

function sampleGrid(field, gx, gy, gx1, gy1, fx, fy) {
  const v00 = field[gy * GRID_NODES + gx];
  const v10 = field[gy * GRID_NODES + gx1];
  const v01 = field[gy1 * GRID_NODES + gx];
  const v11 = field[gy1 * GRID_NODES + gx1];
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

function sampleMaskBilinear(mask, x, y) {
  const last = TIP_MASK_EDGE - 1;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, last);
  const y1 = Math.min(y0 + 1, last);
  const fx = x - x0;
  const fy = y - y0;
  const v00 = mask[y0 * TIP_MASK_EDGE + x0];
  const v10 = mask[y0 * TIP_MASK_EDGE + x1];
  const v01 = mask[y1 * TIP_MASK_EDGE + x0];
  const v11 = mask[y1 * TIP_MASK_EDGE + x1];
  return v00 * (1 - fx) * (1 - fy) + v10 * fx * (1 - fy) + v01 * (1 - fx) * fy + v11 * fx * fy;
}

/**
 * The border-weighted cloud displacement over an already-flipped mask.
 * Border fade is exactly 0 on the outermost ring, so those pixels reproduce
 * the flipped base byte-for-byte; interior pixels sample the flipped mask
 * bilinearly at the displaced, clamped coordinate.
 */
function displaceMask(flipped, grid, amplitude) {
  const out = new Uint8Array(TIP_MASK_BYTES);
  const scale = amplitude * TIP_MASK_EDGE;
  const last = TIP_MASK_EDGE - 1;
  for (let y = 0; y < TIP_MASK_EDGE; y += 1) {
    const gy = Math.floor(y / GRID_SPACING);
    const gy1 = (gy + 1) % GRID_NODES;
    const fy = (y % GRID_SPACING) / GRID_SPACING;
    const borderY = Math.min(y, last - y);
    for (let x = 0; x < TIP_MASK_EDGE; x += 1) {
      const gx = Math.floor(x / GRID_SPACING);
      const gx1 = (gx + 1) % GRID_NODES;
      const fx = (x % GRID_SPACING) / GRID_SPACING;
      const fade = Math.min(1, Math.min(x, last - x, borderY) / FADE_EDGE_PX);
      const offset = fade * scale;
      const dx = sampleGrid(grid.dx, gx, gy, gx1, gy1, fx, fy) * offset;
      const dy = sampleGrid(grid.dy, gx, gy, gx1, gy1, fx, fy) * offset;
      const sx = Math.max(0, Math.min(last, x + dx));
      const sy = Math.max(0, Math.min(last, y + dy));
      out[y * TIP_MASK_EDGE + x] = Math.round(sampleMaskBilinear(flipped, sx, sy));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The generation loop.
// ---------------------------------------------------------------------------

/**
 * Generate + store the four clones of every requested id. Returns per-base
 * records ({ id, baseDigest, variants: [{ variant, digest, generateMs }] }).
 * `generateMs` is the pure generation time (flip + displacement), never the
 * external encode.
 */
function generateTipClones({ ids, root, amplitude, magick, log = console.log }) {
  const entries = readCatalogEntries(root);
  const bases = ids.map((id) => resolveBase(entries, id));
  const results = [];
  for (const base of bases) {
    const baseMask = readMaskAlpha(magick, join(root, `${base.digest}.webp`));
    const variants = [];
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      const started = performance.now();
      const flipped = flipMask(baseMask, variant);
      const grid = buildDisplacementGrid(fnv1aText(`${base.digest}:${variant}`));
      const displaced = displaceMask(flipped, grid, amplitude);
      const generateMs = performance.now() - started;
      const webp = encodeMaskWebp(magick, displaced);
      const digest = sha256hex(webp);
      writeContentAddressed(root, digest, webp);
      variants.push({ variant, digest, generateMs });
      log(`  ${base.id}#v${variant}: ${digest.slice(0, 12)}... (${generateMs.toFixed(2)} ms generate)`);
    }
    upsertClonesManifest(
      root,
      base.digest,
      variants.map(({ variant, digest }) => ({ baseDigest: base.digest, digest, variant })),
    );
    log(`  ${base.id}: clones.json updated (${CLONE_VARIANT_COUNT} rows)`);
    results.push({ id: base.id, baseDigest: base.digest, variants });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Self-test (temp root only — NEVER the user library).
// ---------------------------------------------------------------------------

/** A deterministic synthetic base: radial falloff + diagonal stripes. */
function syntheticBaseMask() {
  const mask = new Uint8Array(TIP_MASK_BYTES);
  for (let y = 0; y < TIP_MASK_EDGE; y += 1) {
    for (let x = 0; x < TIP_MASK_EDGE; x += 1) {
      const radius = Math.hypot(x - 255.5, y - 255.5);
      const ring = Math.max(0, 255 - radius * 1.9);
      const stripe = (x + 2 * y) % 37 < 19 ? 24 : 0;
      mask[y * TIP_MASK_EDGE + x] = Math.max(0, Math.min(255, Math.round(ring * 0.8 + stripe)));
    }
  }
  return mask;
}

function assert(condition, message) {
  if (!condition) throw new Error(`self-test failed: ${message}`);
}

function assertBytesEqual(actual, expected, what) {
  if (actual.length !== expected.length) {
    throw new Error(`self-test failed: ${what} length ${actual.length} != ${expected.length}`);
  }
  for (let index = 0; index < actual.length; index += 1) {
    if (actual[index] !== expected[index]) {
      throw new Error(`self-test failed: ${what} differs at byte ${index} (${actual[index]} != ${expected[index]})`);
    }
  }
}

function runSelfTest({ amplitude, magick }) {
  assert(amplitude >= AMPLITUDE_MIN && amplitude <= AMPLITUDE_MAX, 'amplitude within 0.04..0.08');
  const root = mkdtempSync(join(tmpdir(), 'efx-tip-clones-selftest-'));
  try {
    // A synthetic base + catalog row, written with the same encoder the
    // generator uses, so the round trip covers the real toolchain.
    const baseMask = syntheticBaseMask();
    const baseWebp = encodeMaskWebp(magick, baseMask);
    const baseDigest = sha256hex(baseWebp);
    writeFileSync(join(root, `${baseDigest}.webp`), baseWebp);
    const baseId = `wc/custom-${baseDigest.slice(0, 12)}`;
    writeFileSync(
      join(root, 'catalog.json'),
      `${JSON.stringify({
        version: 1,
        entries: [{
          id: baseId,
          name: 'self-test-base',
          digest: baseDigest,
          textureRotation: 0,
          createdAt: '1970-01-01T00:00:00Z',
          tip: 1,
          aspect: 1,
          rotation: 1,
          sizeCurve: 1,
          scatter: 1,
          capacity: 1,
          grain: 1,
          wetRound: 1,
        }],
      }, null, 2)}\n`,
    );
    // A pre-existing OTHER base's row: the upsert must preserve it.
    const otherRow = { baseDigest: 'f'.repeat(64), digest: 'e'.repeat(64), variant: 1 };
    writeFileSync(
      join(root, 'clones.json'),
      `${JSON.stringify({ version: CLONES_VERSION, entries: [otherRow] }, null, 2)}\n`,
    );

    // The synthetic base round-trips through the alpha path generation reads.
    const decodedBase = readMaskAlpha(magick, join(root, `${baseDigest}.webp`));
    assertBytesEqual(decodedBase, baseMask, 'synthetic base alpha round trip');

    // Two runs must be byte-identical: files AND manifest.
    const first = generateTipClones({ ids: [baseId], root, amplitude, magick, log: () => {} });
    const firstFiles = first[0].variants.map(({ digest }) => readFileSync(join(root, `${digest}.webp`)));
    const firstManifest = readFileSync(join(root, 'clones.json'));
    const second = generateTipClones({ ids: [baseId], root, amplitude, magick, log: () => {} });
    const secondFiles = second[0].variants.map(({ digest }) => readFileSync(join(root, `${digest}.webp`)));
    const secondManifest = readFileSync(join(root, 'clones.json'));
    assert(first[0].variants.length === CLONE_VARIANT_COUNT, 'four variants generated');
    for (let index = 0; index < CLONE_VARIANT_COUNT; index += 1) {
      assert(
        first[0].variants[index].digest === second[0].variants[index].digest,
        `variant ${index} digest stable across runs`,
      );
      assertBytesEqual(secondFiles[index], firstFiles[index], `variant ${index} file bytes across runs`);
    }
    assertBytesEqual(secondManifest, firstManifest, 'manifest bytes across runs');

    // The four flips are exact byte mirrors of the base.
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      const flipped = flipMask(baseMask, variant);
      for (let y = 0; y < TIP_MASK_EDGE; y += 1) {
        const sourceY = (variant & 2) === 2 ? TIP_MASK_EDGE - 1 - y : y;
        for (let x = 0; x < TIP_MASK_EDGE; x += 1) {
          const sourceX = (variant & 1) === 1 ? TIP_MASK_EDGE - 1 - x : x;
          assert(
            flipped[y * TIP_MASK_EDGE + x] === baseMask[sourceY * TIP_MASK_EDGE + sourceX],
            `variant ${variant} flip is a mirror at (${x}, ${y})`,
          );
        }
      }
    }

    // Border pixels equal the flipped base (fade = 0 on the outermost ring).
    const last = TIP_MASK_EDGE - 1;
    for (const record of first[0].variants) {
      const generated = readMaskAlpha(magick, join(root, `${record.digest}.webp`));
      const flipped = flipMask(baseMask, record.variant);
      for (let edge = 0; edge < TIP_MASK_EDGE; edge += 1) {
        assert(generated[edge] === flipped[edge], `variant ${record.variant} top border exact`);
        assert(
          generated[last * TIP_MASK_EDGE + edge] === flipped[last * TIP_MASK_EDGE + edge],
          `variant ${record.variant} bottom border exact`,
        );
        assert(
          generated[edge * TIP_MASK_EDGE] === flipped[edge * TIP_MASK_EDGE],
          `variant ${record.variant} left border exact`,
        );
        assert(
          generated[edge * TIP_MASK_EDGE + last] === flipped[edge * TIP_MASK_EDGE + last],
          `variant ${record.variant} right border exact`,
        );
      }
      // Interior actually moved (the displacement is not a no-op).
      let moved = 0;
      for (let index = 0; index < TIP_MASK_BYTES; index += 1) {
        if (generated[index] !== flipped[index]) moved += 1;
      }
      assert(moved > 0, `variant ${record.variant} displaces interior pixels (moved ${moved})`);
    }

    // The manifest upsert preserved the other base's row and listed this
    // base's four rows, variants 0..3 in order.
    const manifest = JSON.parse(readFileSync(join(root, 'clones.json'), 'utf8'));
    assert(manifest.version === CLONES_VERSION, `manifest version ${CLONES_VERSION}`);
    assert(
      manifest.entries.some((row) => row.baseDigest === otherRow.baseDigest && row.digest === otherRow.digest && row.variant === otherRow.variant),
      'other base row preserved',
    );
    const baseRows = manifest.entries.filter((row) => row.baseDigest === baseDigest);
    assert(baseRows.length === CLONE_VARIANT_COUNT, 'one manifest row per variant');
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      assert(
        baseRows[variant].variant === variant && /^[0-9a-f]{64}$/.test(baseRows[variant].digest),
        `manifest row ${variant} carries its variant and a 64-hex digest`,
      );
    }

    // Per-variant generation budget (D-08): pure flip + displacement < 50 ms.
    for (const record of first[0].variants) {
      assert(
        record.generateMs < 50,
        `variant ${record.variant} generation ${record.generateMs.toFixed(2)} ms is under 50 ms`,
      );
    }

    console.log('gen-tip-clones self-test: PASS');
    console.log(`  root: temp (${root}) — the user library was never touched`);
    console.log(`  base: ${baseId} (${baseDigest.slice(0, 12)}..., synthetic)`);
    console.log(`  amplitude: ${amplitude}`);
    for (const record of first[0].variants) {
      console.log(`  variant ${record.variant}: ${record.digest.slice(0, 12)}... (${record.generateMs.toFixed(2)} ms generate)`);
    }
    console.log('  determinism: files + manifest byte-identical across two runs');
    console.log('  flips: 4 exact byte mirrors');
    console.log('  border: outer ring equals the flipped base (fade = 0)');
    console.log('  upsert: other bases preserved, 4 rows written');
    console.log('  timing: < 50 ms per variant');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------------

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest({ amplitude: args.amplitude, magick: args.magick });
    return;
  }
  const root = resolve(args.root ?? join(homedir(), '.config', 'efx-motion', 'brushes'));
  console.log(`gen-tip-clones: root ${root}, amplitude ${args.amplitude}`);
  const results = generateTipClones({
    ids: args.ids,
    root,
    amplitude: args.amplitude,
    magick: args.magick,
  });
  const total = results.reduce((sum, result) => sum + result.variants.length, 0);
  console.log(`gen-tip-clones: wrote ${total} clone variations for ${results.length} base tip(s)`);
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
