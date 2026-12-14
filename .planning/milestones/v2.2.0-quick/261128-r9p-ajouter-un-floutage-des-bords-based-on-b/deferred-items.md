# Deferred items — quick 261128-r9p

Out-of-scope discoveries made during execution. Never fixed here; recorded for a
later task.

## 1. Pre-existing app-suite failure: stale `onStrokeEnd(tool)` pin

- **Suite:** `pnpm --dir app exec vitest run`
- **Failing test:** `src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts`
  → `Lift pointerdown gate (261028-k03 D3) > records the ENGINE-resolved tool per
  stroke, never a stale carried value`
- **Assertion:** `expect(layer).toContain('onStrokeEnd(tool)')` (line 118) — the
  pin reads `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`.
- **Cause:** commit `1bf43b285` (quick 261128-pfd, "carry the relief-smoothing
  flag through every boundary") changed the record literal to
  `onStrokeEnd(tool, smoothRelief)`; the older pin still expects the one-argument
  form. The canvas layer was NOT touched by quick 261128-r9p (whose commits touch
  only params/mediums/Engine/shaders/tests and the probe harness).
- **Impact:** 1 failed test out of 10016 (9918 passed, 1 skipped, 96 todo) on an
  otherwise green app suite. Reproduce in isolation:
  `pnpm --dir app exec vitest run src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts`
- **Suggested follow-up:** update the pin deliberately to the shipped two-argument
  literal (never weaken it) in a one-line quick.

## 2. Pre-existing `watercolor-50` baseline staleness (5 missing report fields)

- **Gate:** `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080`
  then `compare.mjs watercolor-50`
- **Result:** 0 differing fields (all four digests, byteLength and dimensions
  reproduce the committed baseline) but 5 MISSING capture-only fields —
  `opaqueExportMinAlpha`, `opaqueExportMinAlphaSurface`, `visibleAlphaMaxDelta`,
  `visibleAlphaSamples`, `visibleAlphaWorstAt`.
- **Cause:** the baseline was captured at commit `da6ddeae` (64-17,
  2026-11-18) before 64-31 (`eebf9e839` / `8086d1161`) added those census fields
  to every capture. The baseline's own note forbids regenerating it to make a
  gate pass.
- **Impact:** the D-01 identity substance holds (0 differing); only the field-set
  shape predates the capture schema. No committed baseline was edited.
