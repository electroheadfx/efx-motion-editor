import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, createLogger, type Plugin } from 'vite';

// A real cold production build takes ~60-90s; keep the explicit per-test and
// hook timeouts generous so Vitest never kills the build mid-run.
const BUILD_TIMEOUT = 300_000;

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

/** Extract local src=/href= references from emitted HTML (skips any URL scheme, fragments, protocol-relative). */
function extractLocalRefs(html: string): string[] {
  return [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((ref) => !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(ref) && !ref.startsWith('#') && !ref.startsWith('//'));
}

/** Recursively collect file paths (relative to root) under a directory. */
function collectFiles(root: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...collectFiles(root, rel));
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

// D-12: capture every build warning through a customLogger wrap. Capture is
// unfiltered at ingestion — assertions filter, the capture never does.
// Consumed by plan 40-03's non-return assertions; named exactly `warnings`.
const warnings: string[] = [];
const logger = createLogger();
const origWarn = logger.warn;
logger.warn = (msg, options) => {
  warnings.push(String(msg));
  origWarn(msg, options);
};

// D-13: module paths of the mixed imports converted to static form in plan
// 40-03 (D-08 approve-all). Substrings exactly as the warning names the
// module subject (absolute in build output; the `app/src/...` suffix is
// matched in subject position via String.includes, robust to checkout path
// and Vite/Rollup wording changes). An empty array means preserve-all was
// approved — the assertion still ships.
const CORRECTED_MIXED_IMPORT_PATHS: string[] = [
  'app/src/lib/appConfig.ts',
  'app/src/lib/unsavedGuard.ts',
  'app/src/lib/themeManager.ts',
  'app/src/lib/paintPreferences.ts',
];

type ResolvedAliasEntry = { find: string | RegExp; replacement: string };

function createInputCapturePlugin(captured: {
  input: unknown;
  chunkLimit?: number;
  alias?: readonly ResolvedAliasEntry[];
}): Plugin {
  return {
    name: 'test-capture-rollup-input',
    enforce: 'post',
    configResolved(config) {
      captured.input = config.build.rollupOptions.input;
      // D-14: capture the RESOLVED value so a config typo cannot false-pass.
      captured.chunkLimit = config.build.chunkSizeWarningLimit;
      captured.alias = config.resolve.alias as readonly ResolvedAliasEntry[];
    },
  };
}

/** First matching alias for an import specifier, using Vite's prefix rule. */
function aliasTarget(alias: readonly ResolvedAliasEntry[] | undefined, id: string): string | undefined {
  for (const entry of alias ?? []) {
    if (typeof entry.find !== 'string') continue;
    if (id === entry.find || id.startsWith(`${entry.find}/`)) return entry.replacement;
  }
  return undefined;
}

describe('production vite build', () => {
  let outDir: string;
  const captured: {
    input: unknown;
    chunkLimit?: number;
    alias?: readonly ResolvedAliasEntry[];
  } = { input: undefined };

  beforeAll(async () => {
    outDir = makeTempDir('efx-build-');
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await build({
        root: APP_DIR,
        configFile: join(APP_DIR, 'vite.config.ts'),
        // customLogger replaces logLevel gating — the wrap sees all warn calls.
        customLogger: logger,
        plugins: [createInputCapturePlugin(captured)],
        build: { outDir, emptyOutDir: true }, // hermetic — never touches app/dist
      });
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  }, BUILD_TIMEOUT);

  afterAll(() => {
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it(
    'rollup input preserves the Motion Canvas entry and adds the app HTML entry',
    { timeout: 180_000 },
    () => {
      const input = captured.input;
      expect(input).toBeTypeOf('object');
      expect(input).not.toBeNull();
      expect(Array.isArray(input)).toBe(false);
      const entries = input as Record<string, unknown>;
      // Motion Canvas project entry preserved verbatim (key contains a slash —
      // the project bundle emits under src/, not the outDir root).
      expect(entries['src/project']).toBe('./src/project.ts?project');
      // App HTML entry added with the absolute path to app/index.html.
      expect(entries['app']).toBe(join(APP_DIR, 'index.html'));
    },
  );

  it(
    'resolved chunkSizeWarningLimit is exactly the documented 2560 desktop budget',
    { timeout: 180_000 },
    () => {
      expect(captured.chunkLimit, 'chunkSizeWarningLimit must resolve to the documented 2560 desktop budget').toBe(2560);
    },
  );

  it(
    'emits a complete index.html with resolvable local assets and the project bundle',
    { timeout: 180_000 },
    () => {
      const indexPath = join(outDir, 'index.html');
      expect(existsSync(indexPath), 'index.html must be emitted').toBe(true);
      expect(statSync(indexPath).size, 'index.html must be non-empty').toBeGreaterThan(0);

      const html = readFileSync(indexPath, 'utf8');
      const refs = extractLocalRefs(html);
      expect(refs.length, 'index.html must reference local assets').toBeGreaterThan(0);
      for (const ref of refs) {
        const filePath = join(outDir, ref.replace(/^\//, ''));
        expect(existsSync(filePath), `referenced asset must exist: ${ref}`).toBe(true);
        expect(statSync(filePath).size, `referenced asset must be non-empty: ${ref}`).toBeGreaterThan(0);
      }

      const moduleScripts = [...html.matchAll(/<script[^>]*>/g)]
        .map((match) => match[0])
        .filter((tag) => tag.includes('type="module"') && /src="[^"]+"/.test(tag));
      expect(moduleScripts.length, 'index.html must reference at least one module script').toBeGreaterThan(0);

      // The slash in the input key "src/project" relocates the bundle under src/.
      const projectBundles = collectFiles(outDir).filter((rel) => /(^|\/)project-[^/]*\.js$/.test(rel));
      expect(projectBundles.length, 'a project-*.js bundle must be emitted').toBeGreaterThan(0);
    },
  );

  it(
    'PhysicsPaintStudio lazy chunk remains a separate bundle',
    { timeout: 180_000 },
    () => {
      // D-15: the efx-physic-paint engine code rides the intentional Studio
      // lazy chunk; pin the separation by stable prefix, never by content hash.
      const studioChunks = collectFiles(outDir).filter((rel) => /PhysicsPaintStudio-[^/]*\.js$/.test(rel));
      expect(studioChunks.length, 'the PhysicsPaintStudio lazy chunk must remain a separate bundle').toBeGreaterThan(0);
    },
  );

  it('resolves the watercolor package and every public subpath to source, never the stale dist', () => {
    // Root cause of the 2026-10-27 "previous strokes hidden while painting"
    // report: the app consumed packages/efx-watercolor/dist, which predated the
    // pigment-alpha compositor display. Every watercolor import must hit source
    // so the live canvas can never run an older engine build than the app.
    const sourceRoot = resolve(APP_DIR, '../packages/efx-watercolor/src');
    const expectations: Array<[string, string]> = [
      ['@efxlab/efx-watercolor', join(sourceRoot, 'index.ts')],
      ['@efxlab/efx-watercolor/papers', join(sourceRoot, 'papers/index.ts')],
      ['@efxlab/efx-watercolor/brushes', join(sourceRoot, 'brushes/index.ts')],
      ['@efxlab/efx-watercolor/payload', join(sourceRoot, 'payload/index.ts')],
      ['@efxlab/efx-watercolor/bake', join(sourceRoot, 'bake/index.ts')],
    ];
    for (const [specifier, expected] of expectations) {
      expect(aliasTarget(captured.alias, specifier), specifier).toBe(expected);
    }
  });

  it(
    'bundles the watercolor source engine with the pigment-alpha display path',
    { timeout: 180_000 },
    () => {
      // The compositor display (MODE 4) is the only path that keeps the live
      // sheet transparent outside pigment, so the committed base stays visible
      // under a new stroke. This shader marker exists only in the source engine
      // that landed with 99fc8378; the stale dist has zero occurrences.
      // 2026-11-21: the display alpha is darkness-only (live/committed parity)
      // — that literal exists only in the current source engine.
      const bundled = collectFiles(outDir)
        .filter((rel) => rel.endsWith('.js'))
        .map((rel) => readFileSync(join(outDir, rel), 'utf8'))
        .join('\n');
      expect(
        bundled,
        'the pigment-alpha display shader must be bundled from source',
      ).toContain('float alpha = clamp(1.0 - tMin, 0.0, 1.0);');
    },
  );

  it(
    'emits no chunk-size warning at the 2560 desktop budget',
    { timeout: 180_000 },
    () => {
      // Measured 2026-08-18: 1107.57 kB after Phase 43.6 (+7.57 kB vs the
      // 969.22 kB Phase 40 baseline); budget raised 1100 → 1110 in 43.6
      // (amends milestone criterion V09-C04). Measured 2026-08-20: 1117.4 kB
      // after the debug engine layers, 260819/260820 quicks, and the
      // warning-disposition fixes (+9.8 kB); budget raised 1110 → 1120.
      // Measured 2026-08-23: 1124.96 kB after the 45-05 v1.0 document funnel
      // (efxPaintStore + efxPaintPersistence + document model enter the main
      // chunk); budget raised 1120 → 1130.
      // Measured 2026-08-23: 1131.51 kB after the 46-03 track-scoped copy/cut/
      // paste/duplicate/clear ops and the cross-track Hold re-pointing engine
      // (rail-set copy engine + key-rail segmentation enter the main chunk);
      // budget raised 1130 → 1135.
      // Measured 2026-08-24: 1136.14 kB after the 46 UAT fixes (infinity-repeat
      // paste freeze + lifecycle synthesis, spacing-on-set loop retime);
      // budget raised 1135 → 1140.
      // Measured 2026-08-24: 1155.32 kB after the post-budget phase-46 rail/
      // capsule fixes (paste boundary law, capsule warning UX, cursor-capture
      // undo); budget raised 1140 → 1165.
      // Measured 2026-08-28: 1171.47 kB after 48-03's flattened-compositor
      // delivery entered the main chunk via physicPaintStore; budget raised
      // 1165 → 1180.
      // Measured 2026-08-31: 1180.63 kB after 49-05's Background-row surface
      // (Bg clip drag hook + rail presentation + strip wiring) entered the main
      // chunk; budget raised 1180 → 1190.
      // Measured 2026-09-01: 1190.19 kB after 50-02's photo reference store
      // stack (six photo/reference setters + the reference source registry +
      // reopen hydration) entered the main chunk via efxPaintStore/
      // physicPaintStore; budget raised 1190 → 1200.
      // Measured 2026-09-02: 1291.43 kB after 52-04's reveal-rail creation
      // surface (the photo-reference dialog reveal flow + the strip rail-kind
      // menu + the create-reveal-rail wiring) entered the main chunk; budget
      // raised 1200 → 1300.
      // Measured 2026-09-09: 1305.11 kB after Phase 52.1 (modern frame runtime
      // + native HD paint). Attribution (one-time signed adjustment, not a
      // precedent):
      //   baseline (2026-09-02, old deps)          1291.43 kB
      //   + Step 0 dep bumps + 260905 quicks         +4.8 kB
      //   + 52.1 feature code (runtime/LRU/WebP)     +8.9 kB
      //   = current main chunk                      1305.11 kB
      // Budget raised 1300 → 1320 (measured value + ~14.9 kB headroom).
      // Measured 2026-09-12: 1326.36 kB after the already-landed 52.2
      // package-format work (plans 08-12; the 52.2-07 / 52.2-10 points in the
      // trail above record the climb). Plan 52.2-13 Task 3 proved the pinned
      // pilot-dependency install contributed 0.00 kB: the pre-install and
      // post-install builds emitted the byte-identical index-knu_IwqL.js main
      // chunk (same content hash), the deps staying unimported behind the
      // PhysicsPaintStudio lazy boundary. Budget raised 1320 → 1340 (measured
      // value + ~13.6 kB headroom) for the landed format work, not for
      // anticipated pilot code.
      // Measured 2026-09-21: 1340.68 kB after quick-260921-bjm's main-realm
      // image-import bridge pair (+3.38 kB vs the 1337.30 kB base; the request/
      // result guards, the main-realm install, and the Studio's requestImageImport
      // port). Budget raised 1340 → 1355 (measured value + ~14.3 kB headroom).
      // Measured 2026-09-25: 1,355.02 kB after quick-260925-iy6's dynamic
      // post-bake paper pass — paperPass.ts (tile builder + shared apply
      // routine) and the single _resolveFlattenedFrame seam entered the main
      // chunk; the gate was green at base (under 1355). Budget raised
      // 1355 → 1370 (measured value + ~15 kB headroom) for the landed pass.
      // Measured 2026-10-02: 1,375.00 kB after the 261002 B1 split-measure
      // instrument (webp encode invoke/toUint8/resultShape split + the
      // cache-producer main-thread gap heartbeat — measure-only). The gate was
      // already red at 1,374.20 kB before the instrument (overrun carried
      // since 260930-q6t); the instrument added +0.80 kB. Budget raised
      // 1370 → 1390 (measured value + ~15 kB headroom). Measured 2026-10-07:
      // 1,390.23 kB after the 52.5 UAT round 4 work; budget raised 1390 → 1420
      // on explicit OK (measured + ~30 kB headroom).
      // Measured 2026-10-13: 1,423.53 kB after the 53.1 frame-model fix
      // (resolveOverlaySample tail-policy resolver, Sequence.extrapolation
      // model, export gap warnings, ruler end-limit + inspector coverage
      // readout). This is a desktop app shipped in a DMG — there is no
      // web-download budget. Budget raised 1420 → 2000 on explicit OK
      // (user decision 2026-10-13: "monte cette limite à 2 MO").
      // Measured 2026-12-19: 2,001.68 kB after 67-01's relief light-response
      // law (EMBOSS_STRIDE 2.0, shadow floor, additive crest glint, mode-5
      // relief-shade export). Budget raised 2000 → 2048 (2 MiB) on explicit
      // OK (user decision 2026-12-19).
      // Measured 2026-12-23: 2,048.28 kB after quick 261223-nih's water
      // dilution law (reliefDilute + the brushGroupOf gate + the two Engine
      // reliefErode calls) — the first crossing of the 2 MiB ceiling. Budget
      // raised 2048 → 2560 (2.5 MiB; measured + ~512 kB headroom) on the
      // user's standing desktop-budget rule (user decisions 2026-10-13
      // "monte cette limite à 2 MO" and 2026-12-19: desktop app — raise the
      // limit on shipped-feature growth, no kB-reclaim hunting).
      // The production build must not complain about chunk size at all.
      const chunkSizeWarnings = warnings.filter((w) => /chunk.*(size|larger than)/i.test(w));
      expect(
        chunkSizeWarnings.length,
        'no chunk-size warning may be emitted at the 2560 desktop budget',
      ).toBe(0);
    },
  );

  it(
    'no corrected mixed-import module path re-appears in build warnings (D-13 non-return)',
    { timeout: 180_000 },
    () => {
      // Subject-position module-path absence — never exact message matching.
      // The naive "path appears anywhere" check false-fails: corrected paths
      // (e.g. unsavedGuard.ts) legitimately appear as STATIC IMPORTERS inside
      // preserved warnings (e.g. the plugin-dialog guard). The non-return
      // contract is that a corrected module is no longer the SUBJECT of a
      // mixed-import warning, i.e. no warning line names it in subject
      // position ("<path> is dynamically imported by ..."). If a corrected
      // import is converted back to dynamic form, its subject warning
      // returns and this assertion fails.
      const returned = CORRECTED_MIXED_IMPORT_PATHS.filter((p) =>
        warnings.some((w) => w.includes(`${p} is dynamically imported by`)),
      );
      expect(
        returned,
        `corrected mixed imports must not re-appear as warning subjects: ${returned.join(', ')}`,
      ).toEqual([]);
    },
  );

  it(
    'bundle guard accepts the real production bundle',
    { timeout: 180_000 },
    async () => {
      const { assertProductionBundle } = await import('../vite.config');
      expect(() => assertProductionBundle(outDir)).not.toThrow();
    },
  );

  it('bundle guard rejects a bundle with a dangling asset reference', async () => {
    const { assertProductionBundle } = await import('../vite.config');
    const broken = makeTempDir('efx-broken-');
    writeFileSync(
      join(broken, 'index.html'),
      '<!doctype html><html><head><script type="module" src="/gone.js"></script></head><body></body></html>',
    );
    expect(() => assertProductionBundle(broken)).toThrowError(/gone\.js/);
  });

  it('bundle guard rejects an empty index.html', async () => {
    const { assertProductionBundle } = await import('../vite.config');
    const broken = makeTempDir('efx-broken-');
    writeFileSync(join(broken, 'index.html'), '');
    expect(() => assertProductionBundle(broken)).toThrowError(/index\.html/);
  });

  it('bundle guard rejects HTML without a local module script', async () => {
    const { assertProductionBundle } = await import('../vite.config');
    const broken = makeTempDir('efx-broken-');
    writeFileSync(
      join(broken, 'index.html'),
      '<!doctype html><html><head></head><body><script>console.log("inline only")</script></body></html>',
    );
    expect(() => assertProductionBundle(broken)).toThrowError(/module script/i);
  });

  it('bundle guard rejects a corrupted copy of the real bundle', async () => {
    const { assertProductionBundle } = await import('../vite.config');
    const indexPath = join(outDir, 'index.html');
    expect(existsSync(indexPath), 'real build must emit index.html before corruption test').toBe(true);
    const corrupted = makeTempDir('efx-corrupted-');
    cpSync(outDir, corrupted, { recursive: true });
    const html = readFileSync(join(corrupted, 'index.html'), 'utf8');
    const ref = extractLocalRefs(html)[0];
    expect(ref, 'real index.html must reference at least one local asset').toBeDefined();
    rmSync(join(corrupted, ref.replace(/^\//, '')));
    expect(() => assertProductionBundle(corrupted)).toThrowError();
  });
});
