# Verification gates

- Solid Bristle laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/surfaceLaw.test.ts src/playground/solidTuning.test.ts
  src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts
  src/playground/tipHeading.test.ts src/playground/engineTipHeading.test.ts` plus
  `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` on both
  sampler paths — mixed-sheet isolation, marker coverage tracks the paint
  mark, Emboss 0 exactly flat and monotone above, the 261203-h8x bars, one
  motif per path/size/direction (no phase, pressure-free), determinism. Live
  rows approved 2026-12-07/08: the study read, the bundled tips, the Medium
  panel rows repaint live (tuning is session-only, defaults remain the
  recoverable bag)
- Dynamic size (UAT approved 2026-12-09; quick 261221-kwj, UAT approved 2026-12-21):
  the gate is the eight Medium surface responses (`SURFACE_BRISTLE_RESPONSE_IDS`
  — bristle-round/Gouache, bristle-acrylic, bristle-impasto-soft,
  bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid,
  bristle-solid-paint); the px addition stacks on the preset `pressureSize`
  exponent taper (two laws combine); `'pen'` and `'round'` still return 0; at
  Pressure size 0 the footprint is byte-identical; a mouse/trackpad always
  paints the Size-set base; a pen at full pressure paints base + row px; the
  cursor ring and the stroke band grow with the same law and the same
  working-height scale; live = committed at the default 50 (now applies to all
  8). Pins: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts
  src/playground/brushBridge.test.ts` + `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
  src/components/physic-paint/engine/aquarelleFootprint.test.ts
  src/components/physic-paint/view/aquarelleStrokeBand.test.ts`; all 8 live
  UAT rows artist-approved 2026-12-21 (contract Acceptance table: Gouache pen
  Pressure size 0 vs 500; Acrylic / Impasto soft / Impasto hard / Chalk /
  Fiber soft same law; Solid Bristle / Solid paint unchanged; cursor ring on
  Gouache; mouse no addition; Pen 1B / Watercolor unchanged; change the row
  with strokes painted → keep recorded footprint; re-render / reopen /
  replay) — see the 261221-kwj SUMMARY
- Corner tip law (UAT approved 2026-12-11): `pnpm --dir packages/efx-watercolor
  exec vitest run src/playground/lookaheadStampBuffer.test.ts
  src/playground/studyTipForeshorten.test.ts`; probe: fan bar 0 beyond-band ink
  at 40/90/150/200 px, quiet-path pigment byte identity, stamp/held/flush
  series tick-identical, scripted bake sha unchanged; live UAT on the artist's
  imported chip at ps200: no fan/block/wedge AND no draw slowdown
- Tip spacing (quick 261213-tpo, UAT approved 2026-12-13): `pnpm --dir
  packages/efx-watercolor exec vitest run
  src/playground/engineTipOffset.test.ts` plus `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleRecordState.tipOffsetRecord.test.ts`
  — offset 1 (Brush) is never compiled and paints byte-identical to shipped;
  Spray N > 1 stamps one WHOLE-tip impression per N DOCUMENT PIXELS of travel
  (`tipOffsetDabAllowed`; first contact always stamps, the chip is never
  stretched); Projection (0) stamps exactly one dab per stroke (live and
  replay); the corner-offset twin never selects shipped corner bytes; the
  record gate writes 0 / N per response and nothing for Brush or Pen 1B
- Solid Tuning persistence (quick 261213-tpo L6): `pnpm --dir app exec vitest
  run src/efx-paint/document/paintDocumentSolidTuning.test.ts
  src/components/physic-paint/engine/documentLightGesture.test.ts
  src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts`
  — absent ≡ default parse identity, exact-member fail-closed, clamp +
  revision-idempotent writer, one ledger entry per gesture, the tuning cache
  term at all three revision sites
- Manual Replace (quick 261220-owk ceiling law; per-dab drive 261221-fte retired by 261221-vac):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/relief.test.ts src/playground/shaders.test.ts
  src/playground/params.test.ts src/playground/mediums.test.ts
  src/playground/brushes.test.ts src/playground/edgeBlur.test.ts
  src/playground/motionLayer.test.ts` — canonical `reliefReplace` 0..100
  ceiling (default 0 on the eight Medium preset bags), λ = canonical/100,
  `const replace = P.reliefReplace` (no drive symbols), the erode strictly
  before the deposit inside `if (reliefAmount > 0)`, replace = 0 skips the
  erode draw, the RG Y-lane weight tokens (`uReplaceW`, `o0 = vec4(target,
  uReplaceW * target, 0.0, a)`, `replaceB = mlbFieldY(uCoverR, uv)`,
  `slbReplaceW`, `layerReplaceW`, `(1.0 - layerReplaceW(uv))`); app pins:
  `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  src/stores/aquarelleBrushResponses.test.ts` — no top-bar / table Replace
  row; the Render-tab row (Medium context only, 0..100, first after the Brush &
  tip header before Tip blur — the Pressure size row moved to the top bar,
  quick 261221-lqu — canonical writer); probe gate `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-replace-pair --scenario relief-replace-pair` (default 2048 sheet —
  the neighbour's fix-drain active rect reaches the adjacent box on 1024):
  overlapping strokes at λ 0 / 50 / 100, lone twin rows, pair-0 > 1.5× lone-0,
  pair/lone ratios inside [0.85, 1.15] at 50 and 100, ordered peaks, neutral
  identity at 0 (absent-key pair equals row 0), row switch + replay digests
  equal, layer pair ordering + switch digest, live/committed screen digests
  recorded as evidence only (no pen-pressure ramp, no speed sweep);
  neutral-identity run + `compare.mjs neutral-identity` PASS. Live UAT rows
  (artist-approved 2026-12-21): Opacity < 100 + Edge blur > 0 open layer live
  = committed → live + committed + re-render; Cmd+drag → live; old recorded
  stroke / undo-redo / re-render → re-render; UI (no top-bar Replace row,
  Render tab Replace 0..100 default 0 Medium only, Watercolor unchanged) →
  live; Replace row set by hand (e.g. 100) planes the relief → live; Emboss 0
  Replace inert → live. The 261221-fte per-dab drive UAT rows are withdrawn.
- Paper tooth v2 (quick 261221-vac, PENDING live UAT): `pnpm --dir
  packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts
  src/playground/relief.test.ts src/playground/solidMarker.test.ts
  src/playground/solidTuning.test.ts src/playground/brushes.test.ts` plus probe gate `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
  --scenario tooth-burial` (calibrationError ≤ 0.01 per response, film
  distribution tooth quantiles, paper-free paperCorr, dominance gradient
  ratio, seed-toggle emboss + colour rows, colour bands, fallback rows,
  light row, repeat 1/2/4/8 rows) and neutral-identity run + `compare.mjs
  neutral-identity` PASS. Live UAT rows (all PENDING): 11 rows in the
  261221-vac SUMMARY naming Studio paint / Studio Render tab / Studio paper.
- Surface routing counts stay pinned (six `isSurfaceBristleResponse` sites,
  three `isBristleResponse` sites; `pen` excluded)
- A probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render).
