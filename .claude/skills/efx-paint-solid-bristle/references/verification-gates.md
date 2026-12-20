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
- Dynamic size (UAT approved 2026-12-09): at Pressure size 0 the footprint is
  byte-identical; a mouse/trackpad always paints the Size-set base; a pen at
  full pressure paints base + row px; the cursor ring grows with the same law
  and the same working-height scale; live = committed at the default 50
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
- Progressive Replace (quick 261220-owk): `pnpm --dir packages/efx-watercolor
  exec vitest run src/playground/relief.test.ts src/playground/shaders.test.ts
  src/playground/params.test.ts src/playground/mediums.test.ts
  src/playground/brushes.test.ts src/playground/edgeBlur.test.ts` — canonical
  `reliefReplace` 0..100 default 0, λ = canonical/100, the erode strictly
  before the deposit inside `if (reliefAmount > 0)`, λ = 0 skips the erode
  draw, `uLayerReplace` formula literal; probe gate `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-replace-pair --scenario relief-replace-pair` (default 2048 sheet —
  the neighbour's fix-drain active rect reaches the adjacent box on 1024):
  overlapping strokes at λ 0 / 50 / 100, lone twin rows, pair-0 > 1.5× lone-0,
  pair/lone ratios inside [0.85, 1.15] at 50 and 100, ordered peaks, neutral
  identity at 0 (absent-key pair equals row 0), row switch + replay digests
  equal, layer pair ordering + switch digest, live/committed screen digests
  recorded as evidence only. Live UAT rows (user-side, pending): live stick
  over a bump, committed live = committed at Replace 50, open-edge-layer
  live = committed = merge pass 3, partial slider value (Medium-only row),
  one-undo restore, re-render parity (Apply / Play / undo-redo / export)
- Surface routing counts stay pinned (six `isSurfaceBristleResponse` sites,
  three `isBristleResponse` sites; `pen` excluded)
- A probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render).
