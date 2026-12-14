# Deferred items — quick 261129-ip7 (2026-11-29)

Out-of-scope discoveries made while running the Task 3 battery. None were
caused by this quick; none were fixed here.

## 1. Pre-existing test failure — lift-erase source pin (app suite)

- **File:** `app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts:118`
- **Failure:** `expect(layer).toContain('onStrokeEnd(tool)')` — the source at
  `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:731` has
  carried `onStrokeEnd(tool, smoothRelief)` since commit `1bf43b285`
  (feat 261128-pfd), and that commit did not update this pin.
- **Evidence it is pre-existing:** the same literal mismatch exists at HEAD
  (`git show HEAD:...`): source `onStrokeEnd(tool, smoothRelief)` vs pin
  `onStrokeEnd(tool)`.
- **Scope:** unrelated to the volume law, the probe, the medium records or the
  bag. Deterministic (fails in isolation too).
- **Suggested fix (later quick):** update the pin to
  `'onStrokeEnd(tool, smoothRelief)'` (and the adjacent `recordedTool` comment
  if needed), or widen the assertion to `'onStrokeEnd(tool'`.

## 2. Flaky under full-suite load — brush-tip realm round trip

- **File:** `app/src/lib/physicPaintBridge.test.ts:8463` ("63-05 brush-tip
  realm channels > import round trip through the main realm > answers with the
  same operationId and publishes the catalog before the answer").
- **Symptom:** failed once in the first full app run (15.3 s, `result.ok`
  false) and passed in isolation and in the second full run.
- **Scope:** async realm-channel test, load-sensitive; unrelated to this quick.

## 3. Environment note (not a defect)

The app suite resolves `@efxlab/efx-watercolor` through the package's built
`dist/` (`main`/`exports`), which is gitignored. After Task 3 changed the
package's medium records, the package was rebuilt locally
(`pnpm --dir packages/efx-watercolor build`) before the app suite and the
typecheck. This is expected workspace behaviour, recorded so a future executor
does not misread the first red run as a code failure.
