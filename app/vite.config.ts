import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import motionCanvasModule from '@efxlab/motion-canvas-vite-plugin';

// CJS interop: handle both { default: fn } namespace and direct fn
const motionCanvas =
  typeof motionCanvasModule === 'function'
    ? motionCanvasModule
    : (motionCanvasModule as any).default;
const packageJson = JSON.parse(readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8')) as { version: string };

// Resolved in the fix-preact-optimize-conflict plugin's configResolved hook;
// used by its writeBundle bundle guard when outputOptions.dir is unset.
let resolvedOutDir: string | undefined;

/**
 * Fail-closed production bundle guard (v0.8.1 hotfix).
 * v0.8.0 shipped a Tauri bundle with no frontend entry: motion-canvas:project
 * sets build.rollupOptions.input, which makes Vite skip its default index.html
 * entry, so dist/ contained no index.html at all. This guard runs inside the
 * same build (writeBundle) and fails it — hence beforeBuildCommand, hence the
 * Tauri packaging step — whenever the emitted bundle is incomplete:
 *   - index.html missing or empty
 *   - no local <script type="module" src=...> referenced
 *   - any referenced local src=/href= asset missing or empty on disk
 * Exported so app/src/viteBuild.test.ts can exercise it without a second build.
 */
export function assertProductionBundle(outDir: string): void {
  const fail = (message: string): never => {
    throw new Error(`Production bundle guard: ${message}`);
  };

  const indexPath = join(outDir, 'index.html');
  if (!existsSync(indexPath) || statSync(indexPath).size === 0) {
    fail(`index.html is missing or empty in ${outDir}`);
  }
  const html = readFileSync(indexPath, 'utf8');

  const moduleScripts = [...html.matchAll(/<script[^>]*>/g)]
    .map((match) => match[0])
    .filter(
      (tag) =>
        tag.includes('type="module"') && /src="(?![a-zA-Z][a-zA-Z0-9+.-]*:|#|\/\/)[^"]+"/.test(tag),
    );
  if (moduleScripts.length === 0) {
    fail('index.html references no local module script');
  }

  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter(
      // Local references only: exclude any URL scheme (http:, data:, mailto:,
      // blob:, ...), fragments, and protocol-relative URLs.
      (ref) => !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(ref) && !ref.startsWith('#') && !ref.startsWith('//'),
    );
  for (const ref of refs) {
    const assetPath = join(outDir, ref.replace(/^\//, ''));
    if (!existsSync(assetPath) || statSync(assetPath).size === 0) {
      fail(`referenced asset is missing or empty: ${ref}`);
    }
  }
}

export default defineConfig({
  define: {
    'import.meta.env.PACKAGE_VERSION': JSON.stringify(packageJson.version),
  },
  plugins: [
    // Preact preset MUST come first to set default JSX runtime to Preact
    preact(),
    tailwindcss(),
    // Motion Canvas plugin returns array of Vite plugins.
    // Filter out the editor plugin — it hijacks '/' and serves MC's editor HTML
    // instead of our index.html. We only need scene/project/asset transforms.
    ...(motionCanvas({
      project: './src/project.ts',
    }) as any[]).filter((p: any) => p.name !== 'motion-canvas:editor'),
    // Fix: Motion Canvas excludes preact from optimizeDeps, but @preact/preset-vite
    // includes it. esbuild can't have an entry point marked as external.
    {
      name: 'fix-preact-optimize-conflict',
      enforce: 'post' as const,
      config(config) {
        // motion-canvas:project contributes build.rollupOptions.input via its
        // own config hook; when input is set, Vite skips its default
        // resolve('index.html') entry, so v0.8.0 production builds emitted no
        // dist/index.html. Plugin config-hook returns are merged in order and
        // post plugins see (and win over) normal plugins' contributions, so we
        // can read the MC input here, preserve every entry verbatim, and add
        // the app HTML entry. Fail loudly if the contributed shape changes.
        const input = config.build?.rollupOptions?.input;
        if (!input || typeof input !== 'object' || Array.isArray(input)) {
          throw new Error(
            `Expected motion-canvas:project to contribute object build.rollupOptions.input, got: ${JSON.stringify(input)}`,
          );
        }
        for (const [key, value] of Object.entries(input)) {
          if (typeof value !== 'string') {
            throw new Error(
              `Unexpected build.rollupOptions.input entry "${key}": expected string, got ${typeof value}`,
            );
          }
        }
        return {
          build: {
            rollupOptions: {
              input: { ...input, app: fileURLToPath(new URL('./index.html', import.meta.url)) },
            },
          },
          // vite:esbuild snapshots config.esbuild at plugin-creation time,
          // before any user configResolved hook runs — so this override
          // MUST be returned from a config hook to take effect.
          esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
          optimizeDeps: {
            exclude: [],
          },
        };
      },
      configResolved(config) {
        // NOTE: `exclude` is optional in Vite's ResolvedConfig types; guard so
        // tsc --noEmit (the build's first step) stays green. Runtime behavior
        // unchanged — the splice repair only runs when the array exists.
        const exclude = config.optimizeDeps.exclude;
        if (exclude) {
          const preactEntries = ['preact', 'preact/jsx-runtime', 'preact/jsx-dev-runtime'];
          for (const entry of preactEntries) {
            const idx = exclude.indexOf(entry);
            if (idx !== -1) exclude.splice(idx, 1);
          }
          // Also remove wildcard 'preact/*' that matches sub-paths
          const wildcardIdx = exclude.indexOf('preact/*');
          if (wildcardIdx !== -1) exclude.splice(wildcardIdx, 1);
        }
        // Capture the resolved outDir so writeBundle can locate the bundle even
        // when outputOptions.dir is unset.
        resolvedOutDir = resolve(config.root, config.build.outDir);
      },
      writeBundle(outputOptions) {
        const outDir = outputOptions.dir ?? resolvedOutDir;
        if (!outDir) {
          throw new Error('Production bundle guard: unable to resolve the build output directory');
        }
        assertProductionBundle(outDir);
      },
    },
  ],
  resolve: {
    alias: {
      '@efxlab/efx-paint-host/animation': fileURLToPath(new URL('../packages/efx-paint-host/src/animation/index.ts', import.meta.url)),
      '@efxlab/efx-paint-host': fileURLToPath(new URL('../packages/efx-paint-host/src/index.ts', import.meta.url)),
      // Watercolor must also resolve to source. Its package exports point at
      // packages/efx-watercolor/dist, which the root build script never
      // rebuilds; a stale dist silently ran an older engine (the 2026-10-27
      // "previous strokes hidden while painting" report: the live sheet still
      // used MODE.transparent and covered the committed base). The shader and
      // display law must match the app source at all times. Subpaths precede
      // the root because Vite matches aliases by prefix in order.
      '@efxlab/efx-watercolor/papers': fileURLToPath(new URL('../packages/efx-watercolor/src/papers/index.ts', import.meta.url)),
      '@efxlab/efx-watercolor/brushes': fileURLToPath(new URL('../packages/efx-watercolor/src/brushes/index.ts', import.meta.url)),
      '@efxlab/efx-watercolor/payload': fileURLToPath(new URL('../packages/efx-watercolor/src/payload/index.ts', import.meta.url)),
      '@efxlab/efx-watercolor/bake': fileURLToPath(new URL('../packages/efx-watercolor/src/bake/index.ts', import.meta.url)),
      '@efxlab/efx-watercolor': fileURLToPath(new URL('../packages/efx-watercolor/src/index.ts', import.meta.url)),
    },
  },
  // Tauri-specific config
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: process.env.TAURI_DEV_HOST || false,
    hmr: process.env.TAURI_DEV_HOST
      ? { protocol: 'ws', host: process.env.TAURI_DEV_HOST, port: 1421 }
      : undefined,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  // p5.brush standalone uses WebGL2 internally with complex module-scoped state.
  // esbuild pre-bundling breaks its internal variable scoping (ReferenceError: v).
  optimizeDeps: {
    exclude: ['p5.brush'],
  },
  build: {
    // NOTE: motion-canvas:project's config hook contributes build.target
    // 'modules', which silently overrides this 'safari13' (plugin config-hook
    // returns win over the config file). Pre-existing behavior — left as-is.
    target: 'safari13',
    // Desktop chunk budget (D-11): this is a packaged Tauri desktop app
    // loading local assets, so network-first web heuristics do not apply.
    // Vite's 500 kB default is a generic web threshold; 1120 is a monitored
    // desktop entry-bundle budget, not a performance claim, and it must not
    // be raised again without measurement.
    // Measurement note (2026-08-18): pinned at 1100 in Phase 40-02; Phase
    // 43.6's six plans (rail-set selection, batch move/delete/spacing, solo
    // playback) added +7.57 kB (+0.7%) of feature code, measured 1107.57 kB.
    // Budget raised to 1110 (measured value + ~2 kB headroom). Amends
    // milestone criterion V09-C04 (1100 lock); recorded in 43.6-06-SUMMARY.
    // Measurement note (2026-08-20): the multi-paint debug engine layers,
    // the 260819/260820 quicks, and the warning-disposition fixes added
    // +9.8 kB, measured 1117.4 kB. Budget raised to 1120 (measured value +
    // ~2.6 kB headroom).
    // Measurement note (2026-08-23): the 45-05 v1.0 document funnel pulled
    // efxPaintStore + efxPaintPersistence + the document model into the main
    // chunk, measured 1124.96 kB. Budget raised to 1130 (measured value +
    // ~5 kB headroom).
    // Measurement note (2026-08-23): the 46-03 track-scoped copy/cut/paste/
    // duplicate/clear ops + the cross-track Hold re-pointing engine pulled the
    // rail-set copy engine and key-rail segmentation into the main chunk,
    // measured 1131.51 kB. Budget raised to 1135 (measured value + ~3.5 kB
    // headroom).
    // Measurement note (2026-08-24): the 46 UAT fixes (infinity-repeat paste
    // freeze + lifecycle synthesis, spacing-on-set loop retime) added the
    // rail-set copy extent and loop-lifecycle normalization to the
    // main chunk, measured 1136.14 kB. Budget raised to 1140 (measured value +
    // ~3.9 kB headroom).
    // Measurement note (2026-08-24): the post-budget phase-46 rail/capsule
    // fixes (paste boundary law, capsule warning UX, cursor-capture undo) added
    // the boundary-extent and capsule-state code to the main chunk, measured
    // 1155.32 kB. Budget raised to 1165 (measured value + ~9.7 kB headroom).
    // Measurement note (2026-08-26): the 47 compositor-death watchdog
    // (rAF-stall detection + sessionStorage recovery) added to the main chunk,
    // measured 1165.15 kB. Budget raised to 1170 (measured value + ~4.9 kB
    // headroom).
    // Measurement note (2026-08-28): 48-03's flattened-compositor delivery
    // (efxPaintCompositor + efxPaintCompositeCache + efxPaintBackgroundResolution
    // + efxPaintHideSolo + the store's getFlattenedFrame seam) entered the main
    // chunk via physicPaintStore, measured 1171.47 kB. Budget raised to 1180
    // (measured value + ~8.5 kB headroom).
    // Measurement note (2026-08-31): 49-05's Background-row surface (the
    // row-local Bg clip drag hook + the Bg clip rail presentation + the strip
    // wiring) entered the main chunk, measured 1180.63 kB. Budget raised to 1190
    // (measured value + ~9.4 kB headroom).
    // Measurement note (2026-09-01): 50-02's photo reference store stack (six
    // photo/reference setters + the reference source registry + reopen
    // hydration) entered the main chunk via efxPaintStore/physicPaintStore,
    // measured 1190.19 kB. Budget raised to 1200 (measured value + ~9.8 kB
    // headroom).
    // Measurement note (2026-09-02): 52-04's reveal-rail creation surface (the
    // photo-reference dialog reveal flow + the strip rail-kind menu + the
    // create-reveal-rail wiring) entered the main chunk, measured 1291.43 kB.
    // Budget raised to 1300 (measured value + ~8.6 kB headroom).
    // Measurement note (2026-09-09): Phase 52.1 (modern frame runtime + native
    // HD paint) — the Step 0 dependency bumps (Tauri 2.11.1, Preact 10.29.8,
    // @preact/signals, plugin bumps) plus the intervening 260905 quicks added
    // ~4.8 kB, and the 52.1 feature code (runtime retarget, byte-budgeted LRU,
    // WebP codec leaf modules) added ~8.9 kB, measured 1305.11 kB. Budget
    // raised to 1320 (measured value + ~14.9 kB headroom) — a one-time signed
    // adjustment for the HD runtime, not a precedent.
    // Measurement note (2026-09-12): the already-landed 52.2 package-format
    // work (plans 08-12: package funnel, clean-break gates, roto frame-media
    // push, render counters) carried the main chunk to 1,326.36 kB — the last
    // measurement points record the climb (52.2-07: 1,322.93 kB, 52.2-10:
    // 1,325.5 kB). Plan 52.2-13 Task 3 re-measured before and after installing
    // the pinned pilot dependencies: both builds emitted the byte-identical
    // index-knu_IwqL.js main chunk (same content hash), so the install's delta
    // is 0.00 kB — the deps are installed but unimported, and the pilot keeps
    // them behind the PhysicsPaintStudio lazy boundary. Budget raised to 1340
    // (measured value + ~13.6 kB headroom); the raise is for the landed format
    // work, never anticipation of pilot code.
    // Measured 2026-09-21: 1340.68 kB after quick-260921-bjm's main-realm
    // image-import bridge pair (+3.38 kB vs the 1337.30 kB base — the request/
    // result guards, the main-realm install, and the Studio's `requestImageImport`
    // port). Budget raised 1340 → 1355 (measured value + ~14.3 kB headroom).
    // Measured 2026-09-25: 1,355.02 kB after quick-260925-iy6's dynamic
    // post-bake paper pass — the paperPass tile builder + apply routine and the
    // single _resolveFlattenedFrame seam entry entered the main chunk (the gate
    // was green at base, under 1355). Budget raised 1355 → 1370 (measured value
    // + ~15 kB headroom) for the landed pass, not anticipated code.
    // Measured 2026-10-02: 1,375.00 kB after the 261002 B1 split-measure
    // instrument (the webp encode invoke/toUint8/resultShape split and the
    // cache-producer main-thread gap heartbeat — measure-only, no product
    // behavior change). The gate was already red at 1,374.20 kB before the
    // instrument (overrun carried since the 260930-q6t bake-parity capture
    // work); the instrument added +0.80 kB. Budget raised 1370 → 1390
    // (measured value + ~15 kB headroom) to close that pre-existing overrun
    // and cover the instrument.
    // Measured 2026-10-07: 1,390.23 kB after the 52.5 UAT round 4 work
    // (gallery `audio_assets` persistence + gain/fade-curve overlays). The
    // budget is a routing knob, not a behavior contract — raised 1390 → 1420
    // (measured + ~30 kB headroom) on the user's explicit OK.
    // Measured 2026-10-13: 1,423.53 kB after the 53.1 frame-model fix
    // (resolveOverlaySample tail-policy resolver, Sequence.extrapolation
    // model, export gap warnings, ruler end-limit + inspector coverage
    // readout). This is a desktop app shipped in a DMG — there is no
    // web-download budget. Budget raised 1420 → 2000 on explicit OK
    // (user decision 2026-10-13: "monte cette limite à 2 MO").
    // Measured 2026-12-19: 2,001.68 kB after 67-01's relief light-response
    // law (EMBOSS_STRIDE 2.0, shadow floor, additive crest glint, mode-5
    // relief-shade export in the shared display shader). Budget raised
    // 2000 → 2048 (2 MiB) on explicit OK (user decision 2026-12-19).
    // Measured 2026-12-23: 2,048.28 kB after quick 261223-nih's water dilution
    // law (reliefDilute + the brushGroupOf gate + the two Engine reliefErode
    // calls) — the first crossing of the 2 MiB ceiling. Budget raised
    // 2048 → 2560 (2.5 MiB; measured + ~512 kB headroom) on the user's
    // standing desktop-budget rule (user decisions 2026-10-13 "monte cette
    // limite à 2 MO" and 2026-12-19: desktop app — raise the limit on
    // shipped-feature growth, no kB-reclaim hunting).
    chunkSizeWarningLimit: 2560,
    minify: !process.env.TAURI_ENV_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
