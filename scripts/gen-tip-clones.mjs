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
 *   - a mulberry32 stream fills the node lattice of (dx, dy) in [-1, 1] —
 *     `--scale` px between nodes, 8x8 nodes by default (512 / 64), wrapping
 *     at the edges so the field tiles; larger scale = broader, gentler waves;
 *   - per pixel the field is bilinearly interpolated, scaled by
 *     amplitude x 512 (amplitude as a fraction of the chip; default 0.01 —
 *     the artist judged 0.06 too destructive on fine tips), and multiplied by the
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
 *     [--root <dir>] [--amplitude <a>] [--magick <bin>]
 *   node scripts/gen-tip-clones.mjs --id wc/custom-<hex12> [--amplitude <...>] --preview [<path>]
 *   node scripts/gen-tip-clones.mjs --self-test [--amplitude <...>] [--magick <bin>]
 *
 * `--preview` is a DRY RUN: it renders a JPEG contact sheet (the ORIGINAL
 * mask large on the left, the four generated variants in a 2x2 grid on the
 * right) so the displacement can be judged BEFORE the library is touched.
 * Bare `--preview` writes ~/Desktop/tip-clones-<digest12>-a<amplitude>.jpg
 * (pass an explicit path to write elsewhere); re-run without `--preview`
 * to install.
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
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

// The engine's constants ('../packages/efx-watercolor/src/brushes/
// deriveMask.ts'): a standalone zero-dependency script cannot import the
// TypeScript module, so the mask geometry is restated here and asserted
// against the byte count on every read and write.
const TIP_MASK_EDGE = 512;
const TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE;

// The package's clone-id law (../packages/efx-watercolor/src/brushes/
// cloneIds.ts), restated for the file name comment only — the registry entry
// is `<baseId>#v<variant>`.
export const CLONE_VARIANT_COUNT = 4;

// The displacement law (D-05).
// The noise lattice: `--scale` px between nodes (must divide 512). Larger =
// broader, gentler waves; the artist found the original 16 px lattice jittery
// and the 6% amplitude destructive on fine tips.
export const SCALE_MIN = 8;
export const SCALE_MAX = 128;
export const SCALE_DEFAULT = 64; // 8 nodes per axis
const FADE_EDGE_PX = 64; // the border fade ramps over this many px

export const AMPLITUDE_MIN = 0; // 0 = exact flips, no displacement
export const AMPLITUDE_DEFAULT = 0.01;

// The manifest's format version (mirrors BRUSH_LIBRARY_CLONES_VERSION).
export const CLONES_VERSION = 1;

const DEFAULT_MAGICK = 'magick';
const MAX_WEBP_BYTES = 16 * 1024 * 1024;
const MAX_ALPHA_BYTES = TIP_MASK_BYTES + 1024;

class UsageError extends Error {}

/** `0.01` or `0.01-0.03` — the label used in logs and preview file names. */
export function formatAmplitude(amplitude) {
  return typeof amplitude === 'number' ? String(amplitude) : `${amplitude.min}-${amplitude.max}`;
}

/** One number is shared by all four variants; a range spreads v0..v3 linearly. */
export function amplitudeForVariant(amplitude, variant) {
  if (typeof amplitude === 'number') return amplitude;
  const step = CLONE_VARIANT_COUNT > 1 ? variant / (CLONE_VARIANT_COUNT - 1) : 0;
  return amplitude.min + (amplitude.max - amplitude.min) * step;
}

/** `--amplitude <a>` or `--amplitude <min>..<max>` → number or {min, max}. */
export function parseAmplitudeValue(raw) {
  const text = String(raw);
  if (text.includes('..')) {
    const parts = text.split('..');
    const min = Number(parts[0]);
    const max = Number(parts[1]);
    if (
      parts.length !== 2 ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min < AMPLITUDE_MIN ||
      max < min
    ) {
      throw new UsageError(
        `--amplitude must be <a> or <min>..<max> with 0 <= min <= max (got ${raw})`,
      );
    }
    return { min, max };
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < AMPLITUDE_MIN) {
    throw new UsageError(
      `--amplitude must be a number >= ${AMPLITUDE_MIN} or a <min>..<max> range (got ${raw})`,
    );
  }
  return value;
}

const USAGE = [
  'gen-tip-clones — write the 4 variation clones of machine-library tips.',
  '',
  'Usage: node scripts/gen-tip-clones.mjs --id wc/custom-<hex12> [--id ...] [--root <dir>] [--amplitude <a>] [--scale <8..128>] [--magick <bin>]',
  '       node scripts/gen-tip-clones.mjs --id wc/custom-<hex12> [--amplitude <...>] [--scale <...>] --preview [<path>]',
  '       node scripts/gen-tip-clones.mjs --self-test [--amplitude <a>] [--scale <8..128>] [--magick <bin>]',
  '',
  '  --id         a catalog.json row id to give its 4 clones (repeatable)',
  '  --root       the machine library root (default: ~/.config/efx-motion/brushes)',
  '  --amplitude  displacement strength as a fraction of the chip (default 0.01);',
  '               <a> gives all four variants the same strength, <min>..<max>',
  '               spreads them linearly: v0=min, v1, v2, v3=max',
  '  --scale      noise lattice spacing in mask px, a divisor of 512 (8..128; default 64);',
  '               larger = broader, gentler waves',
  '  --preview    DRY RUN: write a JPEG contact sheet (ORIGINAL left, the four',
  '               generated variants right) and do NOT install; bare flag writes',
  '               ~/Desktop/tip-clones-<digest12>-a<amp>.jpg (pass a path to write elsewhere)',
  `  --magick     the ImageMagick binary (default: ${DEFAULT_MAGICK})`,
  '  --self-test  run the temp-root self-test (determinism / mirrors / border / upsert / timing)',
  '  --help       this text',
].join('\n');

function fail(message) {
  console.error(`gen-tip-clones: ${message}`);
  process.exit(1);
}

export function sha256hex(bytes) {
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
    scale: SCALE_DEFAULT,
    magick: DEFAULT_MAGICK,
    preview: undefined,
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
      args.amplitude = parseAmplitudeValue(next());
    } else if (arg === '--scale') {
      const value = Number(next());
      if (
        !Number.isInteger(value) ||
        value < SCALE_MIN ||
        value > SCALE_MAX ||
        TIP_MASK_EDGE % value !== 0
      ) {
        throw new UsageError(
          `--scale must be a divisor of ${TIP_MASK_EDGE} in ${SCALE_MIN}..${SCALE_MAX} (got ${value})`,
        );
      }
      args.scale = value;
    } else if (arg === '--preview') {
      const candidate = argv[index + 1];
      args.preview =
        candidate !== undefined && !candidate.startsWith('--') ? next() : true;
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

export function readCatalogEntries(root) {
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

export function resolveBase(entries, id) {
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
export function encodeMaskWebp(magick, mask) {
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
export function writeContentAddressed(root, digest, bytes) {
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
export function readClonesManifest(root) {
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
/**
 * Remove `<digest>.webp` only when no remaining row references it. A symlinked
 * or non-regular file is refused, never unlinked; an invalid digest is refused
 * before any path is built.
 */
export function removeUnreferencedFile(root, digest, stillReferenced) {
  if (typeof digest !== 'string' || !/^[0-9a-f]{64}$/.test(digest)) {
    throw new Error(`refusing to delete an invalid digest: ${digest}`);
  }
  if (stillReferenced.has(digest)) return false;
  const target = join(root, `${digest}.webp`);
  let info;
  try {
    info = lstatSync(target);
  } catch {
    return false;
  }
  if (info.isSymbolicLink()) {
    throw new Error(`refusing to delete a symlinked file: ${target}`);
  }
  if (!info.isFile()) {
    throw new Error(`refusing to delete a non-regular file: ${target}`);
  }
  unlinkSync(target);
  return true;
}

/** Rewrite the whole manifest atomically (temp + rename). */
export function writeClonesManifest(root, entries) {
  const path = join(root, 'clones.json');
  const temp = join(root, '.clones.json.tmp');
  mkdirSync(root, { recursive: true });
  writeFileSync(temp, `${JSON.stringify({ version: CLONES_VERSION, entries }, null, 2)}\n`);
  renameSync(temp, path);
}

function upsertClonesManifest(root, baseDigest, rows) {
  const manifest = readClonesManifest(root);
  const others = manifest.entries.filter(
    (row) => !(row !== null && typeof row === 'object' && row.baseDigest === baseDigest),
  );
  writeClonesManifest(root, [...others, ...rows]);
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

/** The `nodes`x`nodes` lattice of (dx, dy) in [-1, 1) for one variant seed. */
function buildDisplacementGrid(seed, nodes) {
  const next = mulberry32(seed);
  const dx = new Float64Array(nodes * nodes);
  const dy = new Float64Array(nodes * nodes);
  for (let index = 0; index < dx.length; index += 1) {
    dx[index] = next() * 2 - 1;
    dy[index] = next() * 2 - 1;
  }
  return { dx, dy, nodes };
}

function sampleGrid(field, nodes, gx, gy, gx1, gy1, fx, fy) {
  const v00 = field[gy * nodes + gx];
  const v10 = field[gy * nodes + gx1];
  const v01 = field[gy1 * nodes + gx];
  const v11 = field[gy1 * nodes + gx1];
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
function displaceMask(flipped, grid, amplitude, spacing) {
  const out = new Uint8Array(TIP_MASK_BYTES);
  const scale = amplitude * TIP_MASK_EDGE;
  const last = TIP_MASK_EDGE - 1;
  const { nodes } = grid;
  for (let y = 0; y < TIP_MASK_EDGE; y += 1) {
    const gy = Math.floor(y / spacing);
    const gy1 = (gy + 1) % nodes;
    const fy = (y % spacing) / spacing;
    const borderY = Math.min(y, last - y);
    for (let x = 0; x < TIP_MASK_EDGE; x += 1) {
      const gx = Math.floor(x / spacing);
      const gx1 = (gx + 1) % nodes;
      const fx = (x % spacing) / spacing;
      const fade = Math.min(1, Math.min(x, last - x, borderY) / FADE_EDGE_PX);
      const offset = fade * scale;
      const dx = sampleGrid(grid.dx, nodes, gx, gy, gx1, gy1, fx, fy) * offset;
      const dy = sampleGrid(grid.dy, nodes, gx, gy, gx1, gy1, fx, fy) * offset;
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
export function generateTipClones({
  ids,
  root,
  amplitude,
  scale,
  magick,
  install = true,
  log = console.log,
}) {
  const entries = readCatalogEntries(root);
  const bases = ids.map((id) => resolveBase(entries, id));
  const nodes = TIP_MASK_EDGE / scale;
  const results = [];
  for (const base of bases) {
    const baseMask = readMaskAlpha(magick, join(root, `${base.digest}.webp`));
    const variants = [];
    const variantMasks = [];
    // This base's current rows: their files are removed below once replaced,
    // when nothing else references them (attach/generate orphan cleanup).
    const priorRows = install
      ? readClonesManifest(root).entries.filter(
          (row) => row !== null && typeof row === 'object' && row.baseDigest === base.digest,
        )
      : [];
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      const started = performance.now();
      const variantAmplitude = amplitudeForVariant(amplitude, variant);
      const flipped = flipMask(baseMask, variant);
      const grid = buildDisplacementGrid(fnv1aText(`${base.digest}:${variant}`), nodes);
      const displaced = displaceMask(flipped, grid, variantAmplitude, scale);
      const generateMs = performance.now() - started;
      variantMasks.push(displaced);
      if (!install) continue;
      const webp = encodeMaskWebp(magick, displaced);
      const digest = sha256hex(webp);
      writeContentAddressed(root, digest, webp);
      variants.push({ variant, digest, generateMs, amplitude: variantAmplitude });
      const amplitudeNote =
        typeof amplitude === 'object' ? `, a ${variantAmplitude.toFixed(4)}` : '';
      log(
        `  ${base.id}#v${variant}: ${digest.slice(0, 12)}... (${generateMs.toFixed(2)} ms generate${amplitudeNote})`,
      );
    }
    if (install) {
      upsertClonesManifest(
        root,
        base.digest,
        variants.map(({ variant, digest }) => ({ baseDigest: base.digest, digest, variant })),
      );
      log(`  ${base.id}: clones.json updated (${CLONE_VARIANT_COUNT} rows)`);
      const referenced = new Set();
      for (const row of readClonesManifest(root).entries) {
        if (row !== null && typeof row === 'object' && typeof row.digest === 'string') {
          referenced.add(row.digest);
        }
      }
      for (const row of readCatalogEntries(root)) {
        if (row !== null && typeof row === 'object' && typeof row.digest === 'string') {
          referenced.add(row.digest);
        }
      }
      for (const row of priorRows) {
        if (typeof row.digest !== 'string' || !/^[0-9a-f]{64}$/.test(row.digest)) continue;
        if (removeUnreferencedFile(root, row.digest, referenced)) {
          log(`  ${base.id}#v${row.variant}: replaced file removed`);
        }
      }
    }
    results.push({ id: base.id, baseDigest: base.digest, baseMask, variantMasks, variants });
  }
  return results;
}

/**
 * A JPEG contact sheet for judging the displacement BEFORE installing it:
 * the ORIGINAL mask large on the left, the four generated variants in a
 * 2x2 grid on the right, 8 px dark gutters. No text (ImageMagick fonts are
 * not guaranteed); the console names the order. Previews never influence
 * the installed bytes.
 */
export function writePreviewJpg({ magick, baseMask, variantMasks, path }) {
  const temp = mkdtempSync(join(tmpdir(), 'efx-tip-clones-preview-'));
  try {
    const panels = [baseMask, ...variantMasks].map((mask, index) => {
      const panel = join(temp, `panel-${index}.png`);
      execFileSync(
        magick,
        ['-size', `${TIP_MASK_EDGE}x${TIP_MASK_EDGE}`, '-depth', '8', 'gray:-', panel],
        { input: Buffer.from(mask.buffer, mask.byteOffset, mask.length) },
      );
      return panel;
    });
    const tile = (panel, size) => [
      '(', panel, '-resize', `${size}x${size}`, '-bordercolor', '#1c1c1c', '-border', '4', ')',
    ];
    const row = (left, right) => [
      '(', ...tile(left, 160), ...tile(right, 160), '+append', ')',
    ];
    const [base, ...variants] = panels;
    mkdirSync(dirname(path), { recursive: true });
    execFileSync(magick, [
      ...tile(base, 320),
      '(',
      ...row(variants[0], variants[1]),
      ...row(variants[2], variants[3]),
      '-append',
      ')',
      '+append',
      '-background', '#1c1c1c',
      '-quality', '92',
      path,
    ]);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

// Best-effort: a viewer that fails to launch must not fail a preview already on disk.
export function openPreview(path) {
  try {
    execFileSync('open', [path], { stdio: 'ignore' });
  } catch {
    console.error(`gen-tip-clones: could not open ${path}`);
  }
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

export function runSelfTest({ amplitude, scale, magick }) {
  const amplitudeValid =
    typeof amplitude === 'number'
      ? Number.isFinite(amplitude) && amplitude >= AMPLITUDE_MIN
      : Number.isFinite(amplitude?.min) &&
        Number.isFinite(amplitude?.max) &&
        amplitude.min >= AMPLITUDE_MIN &&
        amplitude.max >= amplitude.min;
  assert(amplitudeValid, 'amplitude is a >= 0 number or a min..max range');
  assert(TIP_MASK_EDGE % scale === 0 && scale >= SCALE_MIN && scale <= SCALE_MAX, 'scale divides 512');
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
    const first = generateTipClones({ ids: [baseId], root, amplitude, scale, magick, log: () => {} });
    const firstFiles = first[0].variants.map(({ digest }) => readFileSync(join(root, `${digest}.webp`)));
    const firstManifest = readFileSync(join(root, 'clones.json'));
    const second = generateTipClones({ ids: [baseId], root, amplitude, scale, magick, log: () => {} });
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
      const variantAmplitude = amplitudeForVariant(amplitude, record.variant);
      assert(
        variantAmplitude === 0 ? moved === 0 : moved > 0,
        `variant ${record.variant} ${variantAmplitude === 0 ? 'is the exact flip at amplitude 0' : 'displaces interior pixels'} (moved ${moved})`,
      );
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

    // The preview contact sheet renders (base + 4 panels) into a temp file.
    const previewPath = join(root, 'preview.jpg');
    writePreviewJpg({
      magick,
      baseMask,
      variantMasks: first[0].variantMasks,
      path: previewPath,
    });
    assert(
      existsSync(previewPath) && readFileSync(previewPath).length > 0,
      'preview JPEG written',
    );

    console.log('gen-tip-clones self-test: PASS');
    console.log(`  root: temp (${root}) — the user library was never touched`);
    console.log(`  base: ${baseId} (${baseDigest.slice(0, 12)}..., synthetic)`);
    console.log(`  amplitude: ${formatAmplitude(amplitude)}`);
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
    runSelfTest({ amplitude: args.amplitude, scale: args.scale, magick: args.magick });
    return;
  }
  const previewOnly = args.preview !== undefined;
  if (typeof args.preview === 'string' && args.ids.length > 1) {
    throw new UsageError('an explicit --preview path supports one --id');
  }
  const root = resolve(args.root ?? join(homedir(), '.config', 'efx-motion', 'brushes'));
  console.log(
    `gen-tip-clones: root ${root}, amplitude ${formatAmplitude(args.amplitude)}, scale ${args.scale}${previewOnly ? ' (preview only — the library is not written)' : ''}`,
  );
  const results = generateTipClones({
    ids: args.ids,
    root,
    amplitude: args.amplitude,
    scale: args.scale,
    magick: args.magick,
    install: !previewOnly,
  });
  if (previewOnly) {
    for (const result of results) {
      const digestTail = result.baseDigest.slice(0, 12);
      let path = typeof args.preview === 'string'
        ? args.preview
        : join(homedir(), 'Desktop', `tip-clones-${digestTail}-a${formatAmplitude(args.amplitude)}-s${args.scale}.jpg`);
      if (!/\.[a-z0-9]+$/i.test(path)) path += '.jpg';
      path = isAbsolute(path) ? path : resolve(path);
      writePreviewJpg({
        magick: args.magick,
        baseMask: result.baseMask,
        variantMasks: result.variantMasks,
        path,
      });
      console.log(`gen-tip-clones: preview ${path}`);
      console.log(
        '  left: ORIGINAL — right 2x2: v0 identity | v1 horizontal / v2 vertical | v3 both flips',
      );
      openPreview(path);
    }
    console.log(
      'gen-tip-clones: preview only — nothing written to the library. Re-run without --preview to install.',
    );
    return;
  }
  const total = results.reduce((sum, result) => sum + result.variants.length, 0);
  console.log(`gen-tip-clones: wrote ${total} clone variations for ${results.length} base tip(s)`);
}

// Importable as a module (scripts/studio-tips.mjs) — run only when invoked
// directly as a script.
const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  try {
    main();
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}
