// ============================================================
//  studio-tips-group — a folder of generated tip images → ONE custom multi-tip.
//
//  Wraps scripts/studio-tips.mjs (import + attach) and adds the two
//  conversions the CLI cannot do:
//    - exact top-bottom mirror symmetry (optional, --sym): the top half is
//      flipped onto the bottom half — image models never deliver it pixel-exact;
//    - the alpha PNG: RGB white, alpha = the mask. A majority-white mask
//      (full-bleed: ~98 % white) is INVERTED by deriveMask's luminance branch
//      (it always returns the minority region), so it must ride the alpha
//      branch (any pixel with alpha < 250 → mask = alpha verbatim).
//  See SPECS/v2.2.1/GEMINI-CONTEXT-studio-tip-knife-rubens.md §7.
//
//  Files are sorted by name: the FIRST image is the parent (import), the
//  rest become children v0..v3 (attach — picked at random per stroke).
// ============================================================
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const STUDIO_TIPS = join(HERE, 'studio-tips.mjs');
const DIST_BRUSHES = join(HERE, '..', 'packages', 'efx-watercolor', 'dist', 'brushes.mjs');
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MAX_IMAGES = 5; // 1 parent + 4 children (v0..v3)

const HELP = `usage: studio-tips-group <folder> [--name <name>] [--sym] [--root <dir>]

Turn a folder of generated tip images (e.g. A-knife-002.jpg, B-knife-002.jpg,
C-knife-002.jpg, D-knife-002.jpg) into ONE custom multi-tip.

  - images are sorted by name; the FIRST is imported as the parent, the
    rest are attached as children v0..v3 (one is picked at random per stroke)
  - every image is converted first: grayscale + 50 % threshold (two tones),
    optional exact top-bottom mirror (--sym), then RGBA PNG with RGB white
    and alpha = the mask (required for majority-white / full-bleed masks —
    the luminance branch of deriveMask would invert them)
  - a full-bleed check warns when a black margin would shrink the stroke
    below the brush size set in Studio

Options:
  --name <name>       tip name (default: derived from the first file,
                      A-knife-002.jpg -> knife-002)
  --sym, --symetrie   enforce exact top-bottom mirror symmetry (off by default)
  --root <dir>        custom library root (passed to studio-tips; default ~/.config/efx-motion/brushes)
  --magick <bin>      ImageMagick binary (passed to studio-tips; default magick)
  -h, --help          show this help

Workflow:
  1. generate the variants in Gemini, save them in one folder
  2. pnpm studio-tips-group <folder> [--name <name>] [--sym]
  3. test the tip in Studio (paint with it — each stroke picks a child)
  4. once approved: pnpm studio-tips move --id <id> --to builtin
`;

class Failure extends Error {}

function fail(message) {
  throw new Failure(message);
}

function parseArgs(argv) {
  const opts = { folder: null, name: null, sym: false, root: null, magick: null, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--sym' || arg === '--symetrie') {
      opts.sym = true;
    } else if (arg.startsWith('--name=')) {
      opts.name = arg.slice('--name='.length);
    } else if (arg === '--name' || arg === '--root' || arg === '--magick') {
      const value = argv[index + 1];
      if (value === undefined || (value.startsWith('--') && arg !== '--name')) {
        fail(`${arg} needs a value`);
      }
      index += 1;
      if (arg === '--name') opts.name = value;
      else if (arg === '--root') opts.root = value;
      else opts.magick = value;
    } else if (arg.startsWith('-')) {
      fail(`unknown option: ${arg}`);
    } else if (opts.folder === null) {
      opts.folder = arg;
    } else {
      fail(`unexpected argument: ${arg}`);
    }
  }
  return opts;
}

function magickCmd(args) {
  const res = spawnSync('magick', args, { encoding: 'utf8' });
  if (res.error) {
    if (res.error.code === 'ENOENT') {
      fail('ImageMagick `magick` not found in PATH (brew install imagemagick)');
    }
    fail(`could not run magick: ${res.error.message}`);
  }
  if (res.status !== 0) {
    fail(`magick ${args.join(' ')} failed:\n${(res.stderr || '').trim()}`);
  }
  return res.stdout;
}

/** grayscale + 50 % threshold → optional mirror → RGBA white + alpha = mask. Returns { alpha, mask }. */
function convertImage({ src, outDir, index, sym }) {
  const stem = `${String(index).padStart(2, '0')}-${basename(src, extname(src)).replace(/[^A-Za-z0-9._-]+/g, '_')}`;
  const gray = join(outDir, `${stem}-gray.png`);
  const top = join(outDir, `${stem}-top.png`);
  const mirror = join(outDir, `${stem}-sym.png`);
  const white = join(outDir, `${stem}-white.png`);
  const alpha = join(outDir, `${stem}-alpha.png`);

  magickCmd([src, '-colorspace', 'Gray', '-threshold', '50%', gray]);

  let mask = gray;
  if (sym) {
    magickCmd([gray, '-gravity', 'North', '-crop', '100%x50%+0+0', '+repage', top]);
    magickCmd([top, '(', top, '-flip', ')', '-append', mirror]);
    mask = mirror;
  }

  magickCmd([mask, '-alpha', 'off', '-fill', 'white', '-colorize', '100', white]);
  magickCmd([white, mask, '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', `PNG32:${alpha}`]);
  return { alpha, mask };
}

function maskStats(maskPath) {
  const [width, height] = magickCmd(['identify', '-format', '%w %h', maskPath])
    .trim()
    .split(/\s+/)
    .map(Number);
  const mean = Number(magickCmd([maskPath, '-format', '%[fx:mean]', 'info:']).trim());
  // A full-bleed tip has white paint on all 4 edges: an edge line that is
  // entirely black is a margin (stroke narrower than the brush size, or a
  // seam break at the top/bottom of the along-stroke cycle).
  const borderProbes = [
    ['left', `1x${height}+0+0`],
    ['right', `1x${height}+${width - 1}+0`],
    ['top', `${width}x1+0+0`],
    ['bottom', `${width}x1+0+${height - 1}`],
  ];
  const blackEdges = [];
  for (const [side, geometry] of borderProbes) {
    const peak = Number(
      magickCmd([maskPath, '-crop', geometry, '+repage', '-format', '%[fx:maxima]', 'info:']).trim(),
    );
    if (peak < 0.5) blackEdges.push(side);
  }
  return { width, height, whitePct: mean * 100, blackEdges };
}

function runStudioTips(args) {
  const res = spawnSync(process.execPath, [STUDIO_TIPS, ...args], { encoding: 'utf8' });
  if (res.error) fail(`could not run studio-tips: ${res.error.message}`);
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || '').trim();
    fail(`studio-tips ${args.join(' ')} failed${detail === '' ? '' : `:\n${detail}`}`);
  }
  return res.stdout;
}

function deriveName(imagePath) {
  const stem = basename(imagePath, extname(imagePath));
  const stripped = stem.replace(/^[A-Za-z][-_ ]+/, '').trim();
  return stripped.length > 0 ? stripped : stem;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return;
  }
  if (opts.folder === null) {
    console.error(`studio-tips-group: missing <folder>\n\n${HELP}`);
    process.exitCode = 1;
    return;
  }
  if (!existsSync(DIST_BRUSHES)) {
    fail('packages/efx-watercolor/dist/brushes.mjs is missing — run: pnpm --dir packages/efx-watercolor build');
  }
  const folder = resolve(opts.folder);
  if (!existsSync(folder) || !statSync(folder).isDirectory()) fail(`not a directory: ${folder}`);

  const images = readdirSync(folder)
    .filter((name) => !name.startsWith('.') && IMAGE_EXTS.has(extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'en'))
    .map((name) => join(folder, name));

  if (images.length === 0) fail(`no image (${[...IMAGE_EXTS].join(', ')}) found in ${folder}`);
  if (images.length > MAX_IMAGES) {
    fail(`${images.length} images — at most ${MAX_IMAGES} (1 parent + 4 children)`);
  }

  const name = opts.name ?? deriveName(images[0]);
  console.log(
    `studio-tips-group: ${images.length} image(s) — tip "${name}", mirror symmetry ${opts.sym ? 'on' : 'off'}`,
  );

  const globalArgs = [];
  if (opts.root !== null) globalArgs.push('--root', opts.root);
  if (opts.magick !== null) globalArgs.push('--magick', opts.magick);

  const outDir = mkdtempSync(join(tmpdir(), 'studio-tips-group-'));
  try {
    const converted = [];
    for (let index = 0; index < images.length; index += 1) {
      const { alpha, mask } = convertImage({ src: images[index], outDir, index, sym: opts.sym });
      converted.push({ src: images[index], alpha });
      const stats = maskStats(mask);
      const parts = [`${stats.width}x${stats.height}`, `white ${stats.whitePct.toFixed(1)} %`];
      if (stats.blackEdges.length > 0) {
        parts.push(
          `note: ${stats.blackEdges.join('/')} edge(s) all black — fine for a stamp tip; a full-bleed tip needs white on all 4 edges`,
        );
      }
      console.log(`  ${basename(images[index])} → ${parts.join(', ')}`);
    }

    const imported = runStudioTips([...globalArgs, 'import', '--image', converted[0].alpha, '--name', name]);
    const idMatch = imported.match(/as (wc\/custom-[0-9a-f]{12})/);
    if (idMatch === null) {
      fail(`could not read the tip id from studio-tips import:\n${imported.trim()}`);
    }
    const id = idMatch[1];
    console.log(`  parent:  ${basename(converted[0].src)} → ${id}`);

    for (let index = 1; index < converted.length; index += 1) {
      const variant = index - 1;
      runStudioTips([
        ...globalArgs,
        'attach',
        '--id',
        id,
        '--image',
        converted[index].alpha,
        '--variant',
        String(variant),
        '--replace',
      ]);
      console.log(`  child v${variant}: ${basename(converted[index].src)} → ${id}#v${variant}`);
    }

    console.log(
      `studio-tips-group: done — ${id} "${name}" (parent + ${converted.length - 1} child(ren))`,
    );
    console.log('  check:   pnpm studio-tips list');
    console.log(`  promote: pnpm studio-tips move --id ${id} --to builtin`);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  try {
    main();
  } catch (error) {
    if (error instanceof Failure) {
      console.error(`studio-tips-group: ${error.message}`);
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}
