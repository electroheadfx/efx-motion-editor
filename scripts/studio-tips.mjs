#!/usr/bin/env node
/**
 * studio-tips — manage the machine Studio tip library
 * (`~/.config/efx-motion/brushes`) AND the app's bundled built-in tips
 * (`app/src/assets/brush-tips`): list tips, generate/preview a tip's four
 * variation children, attach custom child images (PNG/JPG) instead of the
 * generated ones, detach children, delete a whole tip, import a new tip
 * image — with or without generated children — and rename or move tips
 * between the two realms.
 *
 * LAWS (one source each — mirrored from the app, never re-derived):
 * - CUSTOM tips are machine-library rows: a content-derived id
 *   `wc/custom-<digest[..12]>`, where `digest` is the SHA-256 of the stored
 *   lossless WebP (RGB 255, alpha = the 512x512 mask). The Rust scan
 *   validates exactly this law. They can carry children.
 * - BUILT-IN tips are read-only APP ASSETS: a raw 262,144-byte `.mask` plus
 *   one `manifest.json` entry `{id: wc/default-<slug>, name, file}` under
 *   `app/src/assets/brush-tips/` (the app's `builtinBrushTips` loader). Rows
 *   may carry `children: [{variant, file}]` (up to 4, files
 *   `<slug>-v<variant>.mask` beside the base); the app registers each valid
 *   child at boot as `${id}#vN` (mask-registry entries only, never chips).
 *   They ship inside the bundle, so any edit here only appears after an app
 *   rebuild.
 * - A child is one row of `clones.json` `{baseDigest, digest, variant 0..3}`
 *   pointing at another content-addressed WebP in the same root. Clone ids
 *   are `${baseId}#vN` registry entries built at the app's boot scan.
 * - `move` carries or drops children in BOTH directions: `--children`
 *   carries them (`--to builtin`: `<slug>-vN.mask` files + manifest
 *   `children`; `--to custom`: child WebPs + clones.json rows, or generated
 *   children when the built-in has none), `--drop-children` discards them.
 *   When children exist and neither flag is passed it refuses naming both;
 *   passing both together is always refused.
 * - An imported image (base or child) is decoded by ImageMagick, stretched
 *   once to 512x512 RGBA (the app's `drawImage` stretch law), then converted
 *   by the PACKAGE's `deriveMask` — imported from the built
 *   `packages/efx-watercolor/dist/brushes.mjs`, so the alpha branch, the
 *   Rec.709 luminance branch and the 128 mean-polarity flip have ONE
 *   definition. Requires `pnpm --dir packages/efx-watercolor build`.
 * - Destructive commands (detach/delete) print their plan and refuse without
 *   `--yes`. Files are removed only when no remaining row references their
 *   digest, and never through a symlink or a non-regular file.
 *
 * The script never runs inside the app: edits land before the next app boot
 * scan. Requires `magick` (ImageMagick 7).
 *
 * Usage:
 *   studio-tips list [--json] [--category builtin|custom|all] [--root <dir>] [--magick <bin>]
 *   studio-tips generate --id <id> [--amplitude <a>] [--scale <8..128>]
 *   studio-tips preview  --id <id> [--amplitude <a>] [--scale <s>] [--out <jpg>]
 *   studio-tips attach   --id <id> --image <png|jpg> [--variant 0..3] [--replace]
 *   studio-tips detach   --id <id> [--variant 0..3 | --all] --yes
 *   studio-tips delete   --id <id> --yes
 *   studio-tips rename   --id <id> --name <label>
 *   studio-tips move     --id <id> --to builtin|custom [--slug <a-z0-9->]
 *                        [--children] [--drop-children] --yes
 *   studio-tips import   --image <png|jpg> [--name <label>] [--children]
 *                        [--amplitude <a>] [--scale <s>]
 *   studio-tips self-test [--amplitude <a>] [--scale <s>]
 *   studio-tips -h | --help     studio-tips -v | --version
 */

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deriveMask, TIP_MASK_BYTES, TIP_MASK_EDGE } from '../packages/efx-watercolor/dist/brushes.mjs';
import {
  AMPLITUDE_DEFAULT,
  AMPLITUDE_MIN,
  CLONE_VARIANT_COUNT,
  SCALE_DEFAULT,
  SCALE_MAX,
  SCALE_MIN,
  encodeMaskWebp,
  formatAmplitude,
  generateTipClones,
  openPreview,
  parseAmplitudeValue,
  readCatalogEntries,
  readClonesManifest,
  removeUnreferencedFile,
  resolveBase,
  runSelfTest,
  sha256hex,
  writeClonesManifest,
  writeContentAddressed,
  writePreviewJpg,
} from './gen-tip-clones.mjs';

const VERSION = '1.3.0';
const DEFAULT_ROOT = join(homedir(), '.config', 'efx-motion', 'brushes');
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BUILTIN_DIR = join(REPO_ROOT, 'app', 'src', 'assets', 'brush-tips');
const DEFAULT_MAGICK = 'magick';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// The app's import gates (packages/efx-watercolor/src/brushes/importTip.ts).
const IMPORT_TIP_MAX_BYTES = 64 * 1024 * 1024;
const IMPORT_TIP_MAX_PIXELS = 64_000_000;
const MAX_NAME_CHARS = 200;
const DIGEST_RE = /^[0-9a-f]{64}$/;

class UsageError extends Error {}

const HELP = [
  'studio-tips — manage the machine Studio tip library.',
  '',
  'Usage:',
  '  studio-tips list [--json] [--category builtin|custom|all]',
  '  studio-tips generate --id <id> [--amplitude <a|min..max>] [--scale <8..128>]',
  '  studio-tips preview  --id <id> [--amplitude <a|min..max>] [--scale <s>] [--out <jpg>]',
  '  studio-tips attach   --id <id> --image <png|jpg> [--variant 0..3] [--replace]',
  '  studio-tips detach   --id <id> [--variant 0..3 | --all] --yes',
  '  studio-tips delete   --id <id> --yes',
  '  studio-tips rename   --id <id> --name <label>',
  '  studio-tips move     --id <id> --to builtin|custom [--slug <a-z0-9->]',
  '                       [--children] [--drop-children] --yes',
  '  studio-tips import   --image <png|jpg> [--name <label>] [--children]',
  '                       [--amplitude <a>] [--scale <s>]',
  '  studio-tips self-test [--amplitude <a>] [--scale <s>]',
  '  studio-tips -h | --help        studio-tips -v | --version',
  '',
  'Commands:',
  '  list      Tips: --category custom (default) lists machine-library tips;',
  '            builtin lists the bundled app assets; all lists both.',
  '  generate  Write the four deterministic children (flips + displacement).',
  '            Replaces ALL four slots, including attached children.',
  '            --amplitude <a> shares one strength; <min>..<max> spreads them',
  '            linearly across the four children (v0=min … v3=max).',
  '  preview   Dry run: JPEG contact sheet (ORIGINAL left, 4 generated right).',
  '            Default output ~/Desktop/tip-clones-<digest12>-a<amp>-s<scale>.jpg.',
  '  attach    Import a PNG/JPG as a CHILD of an existing tip. --variant picks',
  '            the slot (default: first free); --replace overwrites an occupied',
  '            slot (existing strokes then replay the new bytes).',
  '  detach    Delete a tip\'s children (files + manifest rows). Default: all.',
  '  delete    Delete a whole tip: base + children, files + rows.',
  '  rename    Rename a custom tip (library row) or a built-in tip (app asset',
  '            manifest, dev-side — needs an app rebuild to show).',
  '  move      Move a tip between realms. --to builtin: copies the mask into',
  '            the app assets + manifest (rebuild needed) and deletes it from',
  '            the library; children ride along with --children as',
  '            <slug>-vN.mask + manifest children, or are discarded with',
  '            --drop-children (a parent with children refuses unless one is',
  '            passed). --to custom: writes a library row from the bundled',
  '            asset (child-bearing built-in: --children carries its children,',
  '            --drop-children discards them; childless + --children generates',
  '            them) and removes the asset + manifest entry.',
  '  import    Import a PNG/JPG as a NEW tip; --children also generates its',
  '            four variation children.',
  '  self-test Generator determinism/mirror/border/upsert/preview/timing.',
  '',
  'Global options:',
  '  --id <id> alone     No command + --id means generate (gen-tip-clones parity):',
  '                      studio-tips --id <id> --amplitude <a> --scale <s>.',
  '  --preview           Alias for the preview command when no command is given:',
  '                      studio-tips --id <id> --preview = studio-tips preview --id <id>.',
  '  --root <dir>        Library root (default ~/.config/efx-motion/brushes).',
  '  --builtin-dir <dir> Built-in assets dir (default app/src/assets/brush-tips).',
  '  --magick <bin>      ImageMagick binary (default magick).',
  '  -h, --help          This text.',
  '  -v, --version    Print the script version.',
  '',
  'Image law: a file is stretched to 512x512 RGBA, then converted by the',
  'package deriveMask (alpha branch, else Rec.709 luminance with the 128',
  'mean-polarity flip) — the same law the app import uses. PNG or JPEG only,',
  'max 64 MB / 64 MP.',
].join('\n');

// ---------------------------------------------------------------------------
// Argument parsing.
// ---------------------------------------------------------------------------

const COMMAND_FLAGS = {
  list: { values: ['category'], booleans: ['json'] },
  generate: { values: ['id', 'amplitude', 'scale'], booleans: [] },
  preview: { values: ['id', 'amplitude', 'scale', 'out'], booleans: [] },
  attach: { values: ['id', 'image', 'variant'], booleans: ['replace'] },
  detach: { values: ['id', 'variant'], booleans: ['all', 'yes'] },
  delete: { values: ['id'], booleans: ['yes'] },
  rename: { values: ['id', 'name'], booleans: [] },
  move: {
    values: ['id', 'to', 'slug', 'amplitude', 'scale'],
    booleans: ['children', 'drop-children', 'yes'],
  },
  import: { values: ['image', 'name', 'amplitude', 'scale'], booleans: ['children'] },
  'self-test': { values: ['amplitude', 'scale'], booleans: [] },
};

const GLOBAL_VALUE_FLAGS = new Set(['root', 'magick', 'builtin-dir']);
const VALUE_FLAGS = new Set([
  'id',
  'image',
  'name',
  'out',
  'variant',
  'amplitude',
  'scale',
  'category',
  'to',
  'slug',
]);
const BOOLEAN_FLAGS = new Set(['json', 'yes', 'all', 'replace', 'children', 'drop-children', 'preview']);

function parseCategory(raw) {
  if (raw !== 'builtin' && raw !== 'custom' && raw !== 'all') {
    throw new UsageError(`--category must be builtin, custom or all (got ${raw})`);
  }
  return raw;
}

function parseDirection(raw) {
  if (raw !== 'builtin' && raw !== 'custom') {
    throw new UsageError(`--to must be builtin or custom (got ${raw})`);
  }
  return raw;
}

function parseAmplitude(raw) {
  return parseAmplitudeValue(raw);
}

function parseScale(raw) {
  const value = Number(raw);
  if (
    !Number.isInteger(value) ||
    value < SCALE_MIN ||
    value > SCALE_MAX ||
    TIP_MASK_EDGE % value !== 0
  ) {
    throw new UsageError(
      `--scale must be a divisor of ${TIP_MASK_EDGE} in ${SCALE_MIN}..${SCALE_MAX} (got ${raw})`,
    );
  }
  return value;
}

function parseVariant(raw) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value >= CLONE_VARIANT_COUNT) {
    throw new UsageError(`--variant must be an integer 0..${CLONE_VARIANT_COUNT - 1} (got ${raw})`);
  }
  return value;
}

function parseArgv(argv) {
  const parsed = {
    command: null,
    root: undefined,
    magick: undefined,
    builtinDir: undefined,
    id: undefined,
    image: undefined,
    name: undefined,
    out: undefined,
    variant: undefined,
    category: undefined,
    to: undefined,
    slug: undefined,
    amplitude: AMPLITUDE_DEFAULT,
    scale: SCALE_DEFAULT,
    json: false,
    yes: false,
    all: false,
    replace: false,
    children: false,
    dropChildren: false,
    preview: false,
    help: false,
    version: false,
  };
  const used = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      parsed.help = true;
      continue;
    }
    if (arg === '-v' || arg === '--version') {
      parsed.version = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const name = arg.slice(2);
      if (VALUE_FLAGS.has(name) || GLOBAL_VALUE_FLAGS.has(name)) {
        const value = argv[index + 1];
        if (value === undefined || (value.startsWith('--') && name !== 'name')) {
          throw new UsageError(`--${name} needs a value`);
        }
        index += 1;
        used.add(name);
        if (name === 'variant') parsed.variant = parseVariant(value);
        else if (name === 'amplitude') parsed.amplitude = parseAmplitude(value);
        else if (name === 'scale') parsed.scale = parseScale(value);
        else if (name === 'category') parsed.category = parseCategory(value);
        else if (name === 'to') parsed.to = parseDirection(value);
        else if (name === 'builtin-dir') parsed.builtinDir = value;
        else parsed[name] = value;
      } else if (BOOLEAN_FLAGS.has(name)) {
        used.add(name);
        if (name === 'drop-children') parsed.dropChildren = true;
        else parsed[name] = true;
      } else {
        throw new UsageError(`unknown argument: ${arg}\n\n${HELP}`);
      }
    } else if (arg.startsWith('-') && arg.length > 1) {
      throw new UsageError(`unknown argument: ${arg}\n\n${HELP}`);
    } else if (parsed.command === null) {
      parsed.command = arg;
    } else {
      throw new UsageError(`unexpected argument: ${arg}`);
    }
  }
  return { parsed, used };
}

function validateCommand(parsed, used) {
  if (parsed.command === null) return;
  const spec = COMMAND_FLAGS[parsed.command];
  if (spec === undefined) {
    throw new UsageError(
      `unknown command: ${parsed.command}\n\ncommands: ${Object.keys(COMMAND_FLAGS).join(', ')}`,
    );
  }
  const allowed = new Set([...spec.values, ...spec.booleans, ...GLOBAL_VALUE_FLAGS]);
  for (const flag of used) {
    // `--preview` is a command SELECTOR (see main), valid on every command.
    if (flag === 'preview') continue;
    if (!allowed.has(flag)) {
      throw new UsageError(`--${flag} is not valid for '${parsed.command}'\n\n${HELP}`);
    }
  }
}

function requireOption(value, flag, command) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new UsageError(`studio-tips ${command}: --${flag} is required`);
  }
  return value;
}

// ---------------------------------------------------------------------------
// Catalog + manifest IO (atomic, order-preserving).
// ---------------------------------------------------------------------------

function readCatalogDocument(root) {
  const path = join(root, 'catalog.json');
  if (!existsSync(path)) return { version: 1, entries: [] };
  let document;
  try {
    document = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`could not parse ${path}: ${error.message}`);
  }
  if (document === null || typeof document !== 'object' || !Array.isArray(document.entries)) {
    throw new Error(`${path} has no entries array`);
  }
  if (!Number.isInteger(document.version)) document.version = 1;
  return document;
}

function writeCatalogDocument(root, document) {
  mkdirSync(root, { recursive: true });
  const path = join(root, 'catalog.json');
  const temp = join(root, '.catalog.json.tmp');
  writeFileSync(temp, JSON.stringify(document, null, 2));
  renameSync(temp, path);
}

function idForDigest(digest) {
  return `wc/custom-${digest.slice(0, 12)}`;
}

/** The row law of the Rust `new_entry` (neutral multipliers, rotation 0). */
function newCatalogRow(digest, name) {
  return {
    id: idForDigest(digest),
    name,
    digest,
    textureRotation: 0,
    createdAt: new Date().toISOString(),
    tip: 1,
    aspect: 1,
    rotation: 1,
    sizeCurve: 1,
    scatter: 1,
    capacity: 1,
    grain: 1,
    wetRound: 1,
  };
}

function normalizeName(raw) {
  const value = raw.trim();
  if (
    value.length === 0 ||
    value.length > MAX_NAME_CHARS ||
    /[\u0000-\u001F\u007F]/.test(value)
  ) {
    throw new Error(`invalid tip name (1..${MAX_NAME_CHARS} chars, no control characters)`);
  }
  return value;
}

function childRowsFor(entries, baseDigest) {
  return entries.filter(
    (row) =>
      row !== null &&
      typeof row === 'object' &&
      row.baseDigest === baseDigest &&
      Number.isInteger(row.variant),
  );
}

// ---------------------------------------------------------------------------
// Built-in asset manifest IO (`app/src/assets/brush-tips`, dev-side only).
// ---------------------------------------------------------------------------

function readBuiltinManifest(builtinDir) {
  const path = join(builtinDir, 'manifest.json');
  if (!existsSync(path)) throw new Error(`no built-in tip manifest at ${path}`);
  let document;
  try {
    document = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`could not parse ${path}: ${error.message}`);
  }
  if (document === null || typeof document !== 'object' || !Array.isArray(document.tips)) {
    throw new Error(`${path} has no tips array`);
  }
  return document;
}

function writeBuiltinManifest(builtinDir, document) {
  const path = join(builtinDir, 'manifest.json');
  const temp = join(builtinDir, '.manifest.json.tmp');
  writeFileSync(temp, `${JSON.stringify(document, null, 2)}\n`);
  renameSync(temp, path);
}

/** A plain basename: no path separators, never empty. */
function isPlainFileName(file) {
  return typeof file === 'string' && file.length > 0 && !file.includes('/') && !file.includes('\\');
}

/**
 * The valid child specs of a manifest row: object entries with an integer
 * `variant` 0..3 unique per row and a plain-basename `file`. Malformed
 * entries are ignored here (count law for `list`); `move` validates strictly.
 */
function validChildSpecs(row) {
  if (row === null || typeof row !== 'object' || !Array.isArray(row.children)) return [];
  const accepted = new Set();
  const specs = [];
  for (const child of row.children) {
    if (child === null || typeof child !== 'object') continue;
    const { variant, file } = child;
    if (
      !Number.isInteger(variant) ||
      variant < 0 ||
      variant >= CLONE_VARIANT_COUNT ||
      accepted.has(variant) ||
      !isPlainFileName(file)
    ) {
      continue;
    }
    accepted.add(variant);
    specs.push({ variant, file });
  }
  return specs;
}

/** Strict child parse for a move: throw on any malformed child entry. */
function requireBuiltinChildren(row) {
  if (row.children === undefined) return [];
  if (!Array.isArray(row.children)) {
    throw new Error(`built-in ${row.id} has a malformed children field`);
  }
  const accepted = new Set();
  const specs = [];
  for (const child of row.children) {
    if (child === null || typeof child !== 'object') {
      throw new Error(`built-in ${row.id} has a malformed child entry`);
    }
    const { variant, file } = child;
    if (!Number.isInteger(variant) || variant < 0 || variant >= CLONE_VARIANT_COUNT) {
      throw new Error(`built-in ${row.id} has an invalid child variant: ${String(variant)}`);
    }
    if (accepted.has(variant)) {
      throw new Error(`built-in ${row.id} has a duplicate child variant ${variant}`);
    }
    if (!isPlainFileName(file)) {
      throw new Error(`built-in ${row.id}#v${variant} has an invalid child file name`);
    }
    accepted.add(variant);
    specs.push({ variant, file });
  }
  specs.sort((a, b) => a.variant - b.variant);
  return specs;
}

function builtinTipRows(document) {
  return document.tips
    .filter(
      (row) =>
        row !== null &&
        typeof row === 'object' &&
        typeof row.id === 'string' &&
        typeof row.name === 'string' &&
        typeof row.file === 'string',
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      file: row.file,
      children: validChildSpecs(row).length,
    }));
}

/** `My Tip (2)` → `my-tip-2`; empty when the name has no ASCII letters/digits. */
function slugifyName(name) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
}

/** The stored WebP's alpha channel IS the raw mask (RGB constant 255). */
function readStoredMask({ magick, root, digest }) {
  const path = join(root, `${digest}.webp`);
  const info = lstatSync(path);
  if (info.isSymbolicLink()) throw new Error(`refusing to read a symlinked file: ${path}`);
  if (!info.isFile()) throw new Error(`not a regular file: ${path}`);
  const mask = execFileSync(magick, [path, '-alpha', 'extract', '-depth', '8', 'gray:-'], {
    maxBuffer: TIP_MASK_BYTES + 65536,
  });
  if (mask.length !== TIP_MASK_BYTES) {
    throw new Error(`decoded ${mask.length} mask bytes from ${path}; expected ${TIP_MASK_BYTES}`);
  }
  return new Uint8Array(mask.buffer, mask.byteOffset, mask.length);
}

/** Read one raw built-in `.mask` file: refuse symlinks/non-regular, exact size. */
function readBuiltinMaskFile(filePath) {
  let info;
  try {
    info = lstatSync(filePath);
  } catch {
    throw new Error(`built-in asset is missing: ${filePath}`);
  }
  if (info.isSymbolicLink()) throw new Error(`refusing a symlinked asset: ${filePath}`);
  if (!info.isFile()) throw new Error(`not a regular file: ${filePath}`);
  const bytes = readFileSync(filePath);
  if (bytes.length !== TIP_MASK_BYTES) {
    throw new Error(`${filePath} is ${bytes.length} bytes; expected ${TIP_MASK_BYTES}`);
  }
  return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.length);
}

function collectReferencedDigests(catalogDocument, manifestEntries) {
  const referenced = new Set();
  for (const row of catalogDocument.entries) {
    if (row !== null && typeof row === 'object' && typeof row.digest === 'string') {
      referenced.add(row.digest);
    }
  }
  for (const row of manifestEntries) {
    if (row !== null && typeof row === 'object' && typeof row.digest === 'string') {
      referenced.add(row.digest);
    }
  }
  return referenced;
}

// ---------------------------------------------------------------------------
// Image → mask (the app import law, via the package's deriveMask).
// ---------------------------------------------------------------------------

function sniffImageKind(bytes) {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  return null;
}

function loadImageMask({ magick, file }) {
  const absolute = resolve(file);
  const info = statSync(absolute);
  if (!info.isFile()) throw new Error(`not a regular file: ${absolute}`);
  if (info.size > IMPORT_TIP_MAX_BYTES) {
    throw new Error(`file is larger than ${IMPORT_TIP_MAX_BYTES} bytes`);
  }
  const bytes = readFileSync(absolute);
  if (sniffImageKind(bytes) === null) {
    throw new Error(`${absolute} is not a PNG or JPEG (magic sniff failed)`);
  }
  let dimensions;
  try {
    dimensions = execFileSync(magick, ['identify', '-format', '%w %h', absolute], {
      encoding: 'utf8',
    })
      .trim()
      .split(/\s+/)
      .map(Number);
  } catch (error) {
    throw new Error(`could not read image dimensions: ${error.message}`);
  }
  const [width, height] = dimensions;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new Error('image has no readable dimensions');
  }
  if (width * height > IMPORT_TIP_MAX_PIXELS) {
    throw new Error(`image is larger than ${IMPORT_TIP_MAX_PIXELS} pixels`);
  }
  // drawImage(source, 0, 0, 512, 512) stretches — the `!` flag mirrors it.
  const rgba = execFileSync(
    magick,
    [absolute, '-filter', 'Lanczos', '-resize', `${TIP_MASK_EDGE}x${TIP_MASK_EDGE}!`, '-depth', '8', 'rgba:-'],
    { maxBuffer: TIP_MASK_BYTES * 4 + 65536 },
  );
  if (rgba.length !== TIP_MASK_BYTES * 4) {
    throw new Error(`decoded ${rgba.length} RGBA bytes; expected ${TIP_MASK_BYTES * 4}`);
  }
  const mask = deriveMask(new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.length));
  if (mask === null) throw new Error('deriveMask refused the decoded image');
  return mask;
}

// ---------------------------------------------------------------------------
// Commands.
// ---------------------------------------------------------------------------

function commandList({ root, builtinDir, json, category }) {
  const kind = category ?? 'custom';
  const wantsCustom = kind === 'custom' || kind === 'all';
  const wantsBuiltin = kind === 'builtin' || kind === 'all';
  let manifestError = null;
  let tips = [];
  if (wantsCustom) {
    const document = readCatalogDocument(root);
    let manifestEntries = [];
    try {
      manifestEntries = readClonesManifest(root).entries;
    } catch (error) {
      manifestError = error.message;
    }
    const childCounts = new Map();
    for (const row of manifestEntries) {
      if (row !== null && typeof row === 'object' && typeof row.baseDigest === 'string') {
        childCounts.set(row.baseDigest, (childCounts.get(row.baseDigest) ?? 0) + 1);
      }
    }
    tips = document.entries
      .filter((row) => row !== null && typeof row === 'object' && typeof row.id === 'string')
      .map((row) => ({
        id: row.id,
        name: typeof row.name === 'string' ? row.name : '',
        children: childCounts.get(row.digest) ?? 0,
        rotation: Number.isFinite(row.textureRotation) ? row.textureRotation : 0,
        digest: typeof row.digest === 'string' ? row.digest : '',
        createdAt: typeof row.createdAt === 'string' ? row.createdAt : '',
      }));
  }
  const builtin = wantsBuiltin ? builtinTipRows(readBuiltinManifest(builtinDir)) : [];
  if (json) {
    const payload =
      kind === 'custom'
        ? { root, tips }
        : kind === 'builtin'
          ? { builtinDir, tips: builtin }
          : { root, builtinDir, tips, builtin };
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  if (manifestError !== null) {
    console.error(`studio-tips: warning: clones.json unreadable (${manifestError})`);
  }
  if (wantsBuiltin) {
    console.log(`studio-tips: ${builtin.length} built-in tip(s) in ${builtinDir}`);
    if (builtin.length > 0) {
      const idWidth = Math.max(4, ...builtin.map((tip) => tip.id.length));
      const nameWidth = Math.min(44, Math.max(4, ...builtin.map((tip) => tip.name.length)));
      console.log(`${'ID'.padEnd(idWidth)}  ${'NAME'.padEnd(nameWidth)}  CHILDREN  FILE`);
      for (const tip of builtin) {
        const name =
          tip.name.length > nameWidth ? `${tip.name.slice(0, nameWidth - 1)}…` : tip.name;
        console.log(
          `${tip.id.padEnd(idWidth)}  ${name.padEnd(nameWidth)}  ${String(tip.children).padStart(8)}  ${tip.file}`,
        );
      }
    }
    if (kind === 'all') console.log('');
  }
  if (!wantsCustom) return;
  console.log(`studio-tips: ${tips.length} tip(s) in ${root}`);
  if (tips.length === 0) return;
  const idWidth = Math.max(4, ...tips.map((tip) => tip.id.length));
  const nameWidth = Math.min(44, Math.max(4, ...tips.map((tip) => tip.name.length)));
  console.log(`${'ID'.padEnd(idWidth)}  ${'NAME'.padEnd(nameWidth)}  CHILDREN  ROT  DIGEST`);
  for (const tip of tips) {
    const name =
      tip.name.length > nameWidth ? `${tip.name.slice(0, nameWidth - 1)}…` : tip.name;
    console.log(
      `${tip.id.padEnd(idWidth)}  ${name.padEnd(nameWidth)}  ${String(tip.children).padStart(8)}  ${String(tip.rotation).padStart(4)}°  ${tip.digest.slice(0, 12)}`,
    );
  }
}

function commandGenerate({ root, magick, id, amplitude, scale }) {
  const tipId = requireOption(id, 'id', 'generate');
  generateTipClones({ ids: [tipId], root, amplitude, scale, magick, install: true });
  console.log(`studio-tips: generated ${CLONE_VARIANT_COUNT} children for ${tipId}`);
}

function commandPreview({ root, magick, id, amplitude, scale, out }) {
  const tipId = requireOption(id, 'id', 'preview');
  const results = generateTipClones({
    ids: [tipId],
    root,
    amplitude,
    scale,
    magick,
    install: false,
  });
  for (const result of results) {
    let path = out !== undefined
      ? out
      : join(
          homedir(),
          'Desktop',
          `tip-clones-${result.baseDigest.slice(0, 12)}-a${formatAmplitude(amplitude)}-s${scale}.jpg`,
        );
    if (!/\.[a-z0-9]+$/i.test(path)) path += '.jpg';
    path = isAbsolute(path) ? path : resolve(path);
    writePreviewJpg({
      magick,
      baseMask: result.baseMask,
      variantMasks: result.variantMasks,
      path,
    });
    console.log(`studio-tips: preview ${path}`);
    console.log(
      '  left: ORIGINAL — right 2x2: v0 identity | v1 horizontal / v2 vertical | v3 both flips',
    );
    openPreview(path);
  }
  console.log('studio-tips: preview only — nothing written to the library.');
}

function commandAttach({ root, magick, id, image, variant, replace }) {
  const tipId = requireOption(id, 'id', 'attach');
  const imagePath = requireOption(image, 'image', 'attach');
  const base = resolveBase(readCatalogEntries(root), tipId);
  const mask = loadImageMask({ magick, file: imagePath });
  const entries = readClonesManifest(root).entries;
  const mine = childRowsFor(entries, base.digest);
  let slot = variant;
  if (slot === undefined) {
    const used = new Set(mine.map((row) => row.variant));
    for (let candidate = 0; candidate < CLONE_VARIANT_COUNT; candidate += 1) {
      if (!used.has(candidate)) {
        slot = candidate;
        break;
      }
    }
    if (slot === undefined) {
      throw new UsageError(
        `all ${CLONE_VARIANT_COUNT} slots are occupied; pass --variant N [--replace]`,
      );
    }
  }
  const occupied = mine.some((row) => row.variant === slot);
  if (occupied && !replace) {
    throw new UsageError(
      `slot ${base.id}#v${slot} already has a child; pass --replace to overwrite it`,
    );
  }
  const previousDigest = occupied
    ? mine.find((row) => row.variant === slot)?.digest
    : undefined;
  const webp = encodeMaskWebp(magick, mask);
  const digest = sha256hex(webp);
  writeContentAddressed(root, digest, webp);
  const others = entries.filter(
    (row) =>
      !(
        row !== null &&
        typeof row === 'object' &&
        row.baseDigest === base.digest &&
        row.variant === slot
      ),
  );
  writeClonesManifest(root, [...others, { baseDigest: base.digest, digest, variant: slot }]);
  if (typeof previousDigest === 'string' && previousDigest !== digest) {
    const referenced = collectReferencedDigests(
      readCatalogDocument(root),
      readClonesManifest(root).entries,
    );
    removeUnreferencedFile(root, previousDigest, referenced);
  }
  console.log(`studio-tips: attached ${imagePath} as ${base.id}#v${slot} (${digest.slice(0, 12)})`);
  if (occupied) {
    console.log(
      'studio-tips: replaced an existing child — strokes recorded with this variant will replay the new bytes.',
    );
  }
}

function commandDetach({ root, id, variant, all, yes }) {
  const tipId = requireOption(id, 'id', 'detach');
  const base = resolveBase(readCatalogEntries(root), tipId);
  const entries = readClonesManifest(root).entries;
  const mine = childRowsFor(entries, base.digest);
  if (mine.length === 0) {
    console.log(`studio-tips: ${base.id} has no children`);
    return;
  }
  const targets = all || variant === undefined ? mine : mine.filter((row) => row.variant === variant);
  if (targets.length === 0) {
    throw new UsageError(`${base.id}#v${variant} has no child`);
  }
  if (!yes) {
    console.log(`studio-tips: would detach ${targets.length} child(ren) of ${base.id}:`);
    for (const row of targets) {
      console.log(`  ${base.id}#v${row.variant} (${String(row.digest).slice(0, 12)})`);
    }
    console.log('studio-tips: nothing changed — re-run with --yes to detach.');
    process.exitCode = 1;
    return;
  }
  const remaining = entries.filter((row) => !targets.includes(row));
  writeClonesManifest(root, remaining);
  const stillReferenced = collectReferencedDigests(readCatalogDocument(root), remaining);
  let filesDeleted = 0;
  for (const row of targets) {
    if (removeUnreferencedFile(root, row.digest, stillReferenced)) filesDeleted += 1;
  }
  console.log(
    `studio-tips: detached ${targets.length} child(ren) of ${base.id}; ${filesDeleted} file(s) removed`,
  );
}

function commandDelete({ root, id, yes }) {
  const tipId = requireOption(id, 'id', 'delete');
  const document = readCatalogDocument(root);
  const row = document.entries.find(
    (entry) => entry !== null && typeof entry === 'object' && entry.id === tipId,
  );
  if (row === undefined) throw new Error(`unknown tip id: ${tipId}`);
  if (typeof row.digest !== 'string' || !DIGEST_RE.test(row.digest)) {
    throw new Error(`tip ${tipId} has an invalid digest`);
  }
  const entries = readClonesManifest(root).entries;
  const mine = childRowsFor(entries, row.digest);
  if (!yes) {
    console.log(
      `studio-tips: would delete ${row.id} (${typeof row.name === 'string' ? row.name : ''}) with ${mine.length} child(ren):`,
    );
    console.log(
      `  base ${row.digest.slice(0, 12)}` +
        (mine.length > 0 ? `; children: ${mine.map((child) => `v${child.variant}`).join(', ')}` : ''),
    );
    console.log('studio-tips: nothing changed — re-run with --yes to delete.');
    process.exitCode = 1;
    return;
  }
  const remainingManifest = entries.filter((child) => !mine.includes(child));
  const remainingCatalog = {
    ...document,
    entries: document.entries.filter((entry) => entry !== row),
  };
  writeClonesManifest(root, remainingManifest);
  writeCatalogDocument(root, remainingCatalog);
  const stillReferenced = collectReferencedDigests(remainingCatalog, remainingManifest);
  let filesDeleted = 0;
  if (removeUnreferencedFile(root, row.digest, stillReferenced)) filesDeleted += 1;
  for (const child of mine) {
    if (removeUnreferencedFile(root, child.digest, stillReferenced)) filesDeleted += 1;
  }
  console.log(
    `studio-tips: deleted ${row.id}; ${mine.length} child(ren) dropped; ${filesDeleted} file(s) removed`,
  );
}

function commandRename({ root, builtinDir, id, name }) {
  const tipId = requireOption(id, 'id', 'rename');
  const label = normalizeName(requireOption(name, 'name', 'rename'));
  if (tipId.startsWith('wc/default-')) {
    const document = readBuiltinManifest(builtinDir);
    const row = document.tips.find(
      (entry) => entry !== null && typeof entry === 'object' && entry.id === tipId,
    );
    if (row === undefined) throw new Error(`unknown built-in tip id: ${tipId}`);
    const previous = typeof row.name === 'string' ? row.name : '';
    if (previous === label) {
      console.log(`studio-tips: ${tipId} is already named "${label}"`);
      return;
    }
    row.name = label;
    writeBuiltinManifest(builtinDir, document);
    console.log(
      `studio-tips: renamed built-in ${tipId}: "${previous}" → "${label}" — rebuild the app to see it.`,
    );
    return;
  }
  const document = readCatalogDocument(root);
  const row = document.entries.find(
    (entry) => entry !== null && typeof entry === 'object' && entry.id === tipId,
  );
  if (row === undefined) throw new Error(`unknown tip id: ${tipId}`);
  const previous = typeof row.name === 'string' ? row.name : '';
  if (previous === label) {
    console.log(`studio-tips: ${tipId} is already named "${label}"`);
    return;
  }
  row.name = label;
  writeCatalogDocument(root, document);
  console.log(`studio-tips: renamed ${tipId}: "${previous}" → "${label}"`);
}

function commandMove({
  root,
  builtinDir,
  magick,
  id,
  to,
  slug,
  dropChildren,
  children,
  amplitude,
  scale,
  yes,
}) {
  const tipId = requireOption(id, 'id', 'move');
  if (to === undefined) {
    throw new UsageError('studio-tips move: --to builtin|custom is required');
  }
  if (children && dropChildren) {
    throw new UsageError('studio-tips move: --children and --drop-children cannot be used together');
  }
  if (to === 'builtin') {
    if (tipId.startsWith('wc/default-')) throw new Error(`${tipId} is already a built-in tip`);
    const base = resolveBase(readCatalogEntries(root), tipId);
    const document = readCatalogDocument(root);
    const row = document.entries.find(
      (entry) => entry !== null && typeof entry === 'object' && entry.id === base.id,
    );
    if (row === undefined) throw new Error(`unknown tip id: ${tipId}`);
    if (typeof row.digest !== 'string' || !DIGEST_RE.test(row.digest)) {
      throw new Error(`tip ${tipId} has an invalid digest`);
    }
    const entries = readClonesManifest(root).entries;
    const mine = entries.filter(
      (child) => child !== null && typeof child === 'object' && child.baseDigest === row.digest,
    );
    const mineSorted = [];
    const seenVariants = new Set();
    for (const child of mine) {
      if (typeof child.digest !== 'string' || !DIGEST_RE.test(child.digest)) {
        throw new Error(`tip ${row.id} has a clone row with an invalid digest`);
      }
      if (
        !Number.isInteger(child.variant) ||
        child.variant < 0 ||
        child.variant >= CLONE_VARIANT_COUNT
      ) {
        throw new Error(`tip ${row.id} has a clone row with an invalid variant`);
      }
      if (seenVariants.has(child.variant)) {
        throw new Error(`tip ${row.id} has two clone rows for variant ${child.variant}`);
      }
      seenVariants.add(child.variant);
      mineSorted.push(child);
    }
    mineSorted.sort((a, b) => a.variant - b.variant);
    if (mine.length > 0 && !children && !dropChildren) {
      throw new UsageError(
        `${row.id} has ${mine.length} child(ren); pass --children to carry them into the bundle or --drop-children to discard them`,
      );
    }
    const label = typeof row.name === 'string' ? row.name : row.id;
    const chosenSlug = slug ?? slugifyName(label);
    if (!SLUG_RE.test(chosenSlug)) {
      throw new UsageError(
        `need a --slug of a-z, 0-9 and dashes for the built-in file name (got "${chosenSlug}")`,
      );
    }
    const manifest = readBuiltinManifest(builtinDir);
    const targetId = `wc/default-${chosenSlug}`;
    const targetFile = `${chosenSlug}.mask`;
    const carriedRows = children ? mineSorted : [];
    const plannedChildren = carriedRows.map((child) => ({
      variant: child.variant,
      file: `${chosenSlug}-v${child.variant}.mask`,
    }));
    const plannedFiles = [targetFile, ...plannedChildren.map((child) => child.file)];
    // Collision check before ANY write: target id, every planned file against
    // all manifest ids, manifest files (base + children), and on-disk paths.
    const manifestIds = new Set();
    const manifestFiles = new Set();
    for (const tip of manifest.tips) {
      if (tip === null || typeof tip !== 'object') continue;
      if (typeof tip.id === 'string') manifestIds.add(tip.id);
      if (typeof tip.file === 'string') manifestFiles.add(tip.file);
      if (Array.isArray(tip.children)) {
        for (const child of tip.children) {
          if (child !== null && typeof child === 'object' && typeof child.file === 'string') {
            manifestFiles.add(child.file);
          }
        }
      }
    }
    if (manifestIds.has(targetId)) {
      throw new Error(`${targetId} already exists in ${builtinDir}`);
    }
    for (const file of plannedFiles) {
      if (manifestFiles.has(file)) {
        throw new Error(`${file} is already referenced by ${join(builtinDir, 'manifest.json')}`);
      }
      if (existsSync(join(builtinDir, file))) {
        throw new Error(`${join(builtinDir, file)} already exists on disk`);
      }
    }
    if (!yes) {
      console.log(`studio-tips: would move ${row.id} ("${label}") to BUILT-IN as ${targetId}:`);
      console.log(`  write ${join(builtinDir, targetFile)} + one manifest entry`);
      if (plannedChildren.length > 0) {
        console.log(
          `  carry ${plannedChildren.length} child(ren): ${plannedChildren.map((child) => join(builtinDir, child.file)).join(', ')}`,
        );
      } else if (mine.length > 0) {
        console.log(`  drop ${mine.length} child(ren) from ${row.id}`);
      }
      console.log(
        `  delete library row ${row.id}${mine.length > 0 ? ` + ${mine.length} clone row(s)` : ''} and unreferenced files`,
      );
      console.log('studio-tips: nothing changed — re-run with --yes. Rebuild the app afterwards.');
      process.exitCode = 1;
      return;
    }
    // Read every mask BEFORE any write so a bad asset changes nothing.
    const mask = readStoredMask({ magick, root, digest: row.digest });
    const childMasks = carriedRows.map((child) => ({
      variant: child.variant,
      file: `${chosenSlug}-v${child.variant}.mask`,
      mask: readStoredMask({ magick, root, digest: child.digest }),
    }));
    mkdirSync(builtinDir, { recursive: true });
    writeFileSync(join(builtinDir, targetFile), Buffer.from(mask.buffer, mask.byteOffset, mask.length));
    for (const child of childMasks) {
      writeFileSync(
        join(builtinDir, child.file),
        Buffer.from(child.mask.buffer, child.mask.byteOffset, child.mask.length),
      );
    }
    const newRow = { id: targetId, name: label, file: targetFile };
    if (plannedChildren.length > 0) {
      newRow.children = plannedChildren.map((child) => ({
        variant: child.variant,
        file: child.file,
      }));
    }
    manifest.tips.push(newRow);
    writeBuiltinManifest(builtinDir, manifest);
    const remainingManifest = mine.length > 0 ? entries.filter((child) => !mine.includes(child)) : entries;
    const remainingCatalog = { ...document, entries: document.entries.filter((entry) => entry !== row) };
    if (mine.length > 0) writeClonesManifest(root, remainingManifest);
    writeCatalogDocument(root, remainingCatalog);
    const stillReferenced = collectReferencedDigests(remainingCatalog, remainingManifest);
    let filesDeleted = 0;
    if (removeUnreferencedFile(root, row.digest, stillReferenced)) filesDeleted += 1;
    for (const child of mine) {
      if (removeUnreferencedFile(root, child.digest, stillReferenced)) filesDeleted += 1;
    }
    console.log(
      `studio-tips: moved ${row.id} → built-in ${targetId}` +
        `${plannedChildren.length > 0 ? `; carried ${plannedChildren.length} child(ren)` : ''}` +
        `${plannedChildren.length === 0 && mine.length > 0 ? `; dropped ${mine.length} child(ren)` : ''}; ${filesDeleted} library file(s) removed.`,
    );
    console.log('studio-tips: rebuild the app to see the new built-in tip.');
    return;
  }
  // to === 'custom'
  const manifest = readBuiltinManifest(builtinDir);
  const row = manifest.tips.find(
    (entry) => entry !== null && typeof entry === 'object' && entry.id === tipId,
  );
  if (row === undefined) throw new Error(`unknown built-in tip id: ${tipId}`);
  const childSpecs = requireBuiltinChildren(row);
  if (childSpecs.length > 0 && !children && !dropChildren) {
    throw new UsageError(
      `built-in ${tipId} carries ${childSpecs.length} child(ren); pass --children to carry them into the library or --drop-children to discard them`,
    );
  }
  const carryingChildren = childSpecs.length > 0 && children;
  const droppedChildren = childSpecs.length > 0 && dropChildren;
  const generateChildren = childSpecs.length === 0 && children;
  const fileName = typeof row.file === 'string' ? row.file : '';
  const filePath = join(builtinDir, fileName);
  const mask = readBuiltinMaskFile(filePath);
  const label = normalizeName(typeof row.name === 'string' ? row.name : tipId);
  if (!yes) {
    const childNote = carryingChildren
      ? ` with ${childSpecs.length} carried child(ren)`
      : droppedChildren
        ? ` (dropping ${childSpecs.length} child(ren))`
        : generateChildren
          ? ' with 4 generated children'
          : '';
    console.log(
      `studio-tips: would move built-in ${tipId} ("${label}") to the machine library${childNote}:`,
    );
    console.log(`  write one content-addressed WebP + one catalog row in ${root}`);
    if (carryingChildren) {
      for (const spec of childSpecs) {
        console.log(`  carry child v${spec.variant}: ${join(builtinDir, spec.file)}`);
      }
    }
    console.log(`  delete ${filePath} + its manifest entry (rebuild the app afterwards)`);
    console.log('studio-tips: nothing changed — re-run with --yes.');
    process.exitCode = 1;
    return;
  }
  // Pre-read + encode every carried child asset BEFORE any write.
  const carriedChildren = [];
  if (carryingChildren) {
    for (const spec of childSpecs) {
      const childMask = readBuiltinMaskFile(join(builtinDir, spec.file));
      const childWebp = encodeMaskWebp(magick, childMask);
      carriedChildren.push({
        variant: spec.variant,
        digest: sha256hex(childWebp),
        webp: childWebp,
      });
    }
  }
  const webp = encodeMaskWebp(magick, mask);
  const digest = sha256hex(webp);
  const catalog = readCatalogDocument(root);
  const existing = catalog.entries.find(
    (entry) => entry !== null && typeof entry === 'object' && entry.digest === digest,
  );
  if (existing !== undefined) {
    throw new Error(`these bytes are already in the library as ${existing.id}; nothing to move`);
  }
  // Asset files to delete after the manifest row is gone: base + every child
  // file, skipping names still referenced by another remaining manifest row.
  // Symlink refusal happens BEFORE any write (atomic failure).
  const remainingTips = manifest.tips.filter((entry) => entry !== row);
  const stillUsedNames = new Set();
  for (const tip of remainingTips) {
    if (tip === null || typeof tip !== 'object') continue;
    if (typeof tip.file === 'string') stillUsedNames.add(tip.file);
    if (Array.isArray(tip.children)) {
      for (const child of tip.children) {
        if (child !== null && typeof child === 'object' && typeof child.file === 'string') {
          stillUsedNames.add(child.file);
        }
      }
    }
  }
  const deletePaths = [];
  for (const name of [fileName, ...childSpecs.map((spec) => spec.file)]) {
    if (stillUsedNames.has(name)) continue;
    const target = join(builtinDir, name);
    if (!existsSync(target)) continue;
    if (lstatSync(target).isSymbolicLink()) {
      throw new Error(`refusing to delete a symlinked asset: ${target}`);
    }
    if (deletePaths.indexOf(target) === -1) deletePaths.push(target);
  }
  writeContentAddressed(root, digest, webp);
  for (const child of carriedChildren) {
    writeContentAddressed(root, child.digest, child.webp);
  }
  catalog.entries.push(newCatalogRow(digest, label));
  writeCatalogDocument(root, catalog);
  if (carriedChildren.length > 0) {
    const existingClones = readClonesManifest(root).entries;
    const kept = existingClones.filter(
      (entry) =>
        !(entry !== null && typeof entry === 'object' && entry.baseDigest === digest),
    );
    const childRows = carriedChildren.map((child) => ({
      baseDigest: digest,
      digest: child.digest,
      variant: child.variant,
    }));
    writeClonesManifest(root, [...kept, ...childRows]);
  }
  manifest.tips = remainingTips;
  writeBuiltinManifest(builtinDir, manifest);
  for (const target of deletePaths) {
    unlinkSync(target);
  }
  console.log(`studio-tips: moved built-in ${tipId} → ${idForDigest(digest)} in the machine library.`);
  console.log('studio-tips: rebuild the app — the bundled tip is gone from Built-in.');
  if (carriedChildren.length > 0) {
    console.log(`studio-tips: carried ${carriedChildren.length} child(ren) into clones.json.`);
  } else if (droppedChildren) {
    console.log(`studio-tips: dropped ${childSpecs.length} child(ren).`);
  }
  if (generateChildren) {
    generateTipClones({ ids: [idForDigest(digest)], root, amplitude, scale, magick, install: true });
  }
}

function commandImport({ root, magick, image, name, children, amplitude, scale }) {
  const imagePath = requireOption(image, 'image', 'import');
  const label = normalizeName(name ?? basename(imagePath));
  const mask = loadImageMask({ magick, file: imagePath });
  const webp = encodeMaskWebp(magick, mask);
  const digest = sha256hex(webp);
  const document = readCatalogDocument(root);
  const existing = document.entries.find(
    (row) => row !== null && typeof row === 'object' && row.digest === digest,
  );
  writeContentAddressed(root, digest, webp);
  let row = existing;
  if (row === undefined) {
    row = newCatalogRow(digest, label);
    document.entries.push(row);
    writeCatalogDocument(root, document);
    console.log(`studio-tips: imported ${label} as ${row.id} (${digest.slice(0, 12)})`);
  } else {
    console.log(
      `studio-tips: ${label} already in the library as ${row.id} (identical bytes — nothing re-imported)`,
    );
  }
  if (children) {
    generateTipClones({ ids: [row.id], root, amplitude, scale, magick, install: true });
  }
}

// ---------------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------------

function main() {
  const { parsed, used } = parseArgv(process.argv.slice(2));
  if (parsed.version) {
    console.log(`studio-tips ${VERSION}`);
    return;
  }
  if (parsed.help) {
    console.log(HELP);
    return;
  }
  if (parsed.preview) {
    if (parsed.command === null) parsed.command = 'preview';
    else if (parsed.command !== 'preview') {
      throw new UsageError(
        `--preview selects the preview command; drop it from '${parsed.command}' or use 'studio-tips preview ...'`,
      );
    }
  } else if (parsed.command === null && typeof parsed.id === 'string') {
    // gen-tip-clones parity: a bare `--id <id>` (optionally with
    // --amplitude/--scale) means generate-and-install.
    parsed.command = 'generate';
  }
  validateCommand(parsed, used);
  if (parsed.command === null) {
    console.log(HELP);
    process.exitCode = 1;
    return;
  }
  const root = resolve(parsed.root ?? DEFAULT_ROOT);
  const magick = parsed.magick ?? DEFAULT_MAGICK;
  const builtinDir = resolve(parsed.builtinDir ?? DEFAULT_BUILTIN_DIR);
  const context = { root, magick, builtinDir };
  switch (parsed.command) {
    case 'list':
      commandList({ ...context, json: parsed.json, category: parsed.category });
      break;
    case 'generate':
      commandGenerate({ ...context, id: parsed.id, amplitude: parsed.amplitude, scale: parsed.scale });
      break;
    case 'preview':
      commandPreview({
        ...context,
        id: parsed.id,
        amplitude: parsed.amplitude,
        scale: parsed.scale,
        out: parsed.out,
      });
      break;
    case 'attach':
      commandAttach({
        ...context,
        id: parsed.id,
        image: parsed.image,
        variant: parsed.variant,
        replace: parsed.replace,
      });
      break;
    case 'detach':
      commandDetach({
        ...context,
        id: parsed.id,
        variant: parsed.variant,
        all: parsed.all,
        yes: parsed.yes,
      });
      break;
    case 'delete':
      commandDelete({ ...context, id: parsed.id, yes: parsed.yes });
      break;
    case 'rename':
      commandRename({ ...context, id: parsed.id, name: parsed.name });
      break;
    case 'move':
      commandMove({
        ...context,
        id: parsed.id,
        to: parsed.to,
        slug: parsed.slug,
        dropChildren: parsed.dropChildren,
        children: parsed.children,
        amplitude: parsed.amplitude,
        scale: parsed.scale,
        yes: parsed.yes,
      });
      break;
    case 'import':
      commandImport({
        ...context,
        image: parsed.image,
        name: parsed.name,
        children: parsed.children,
        amplitude: parsed.amplitude,
        scale: parsed.scale,
      });
      break;
    case 'self-test':
      runSelfTest({ amplitude: parsed.amplitude, scale: parsed.scale, magick });
      break;
    default:
      throw new UsageError(`unknown command: ${parsed.command}\n\n${HELP}`);
  }
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  try {
    main();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`studio-tips: ${message}`);
    process.exitCode = 1;
  }
}
