---
phase: 67-decal-relief-paper-grain
plan: 06
subsystem: watercolor-decal-relief
tags: [watercolor, decal-relief, bake-seam, photo-placement, bitmap-loader, adapter-seam, tdd, PROJ-13]
requires:
  - 67-03
  - 67-04
  - 67-05
provides:
  - "aquarelleBake.ts: AquarelleBakeOptions.depositPhotoRelief(placements, frameIndex) optional awaited seam invoked after strokes/ticks/settle and BEFORE captureFrameWithCoverage on all three frame paths — OFF progressive passes the delta photosByFrame.get(frameIndex), paintSeedVariation passes the cumulative activePhotosByFrame[frameIndex] (resetSheet wiped the field), legacy passes the per-turn delta via reliefDeposited counter (trailing photo never deposits); a throw fails the produce turn via failure.record with no capture/encode (PROJ-13, D-04/D-05/D-08/D-26)"
  - "physicsPaintDecalReliefBake.ts: resolveDecalHeightUrl (manifest Height path -> efxasset URL, null on missing set/empty path), loadDecalHeightBitmap (fetch + createImageBitmap premultiply, fail-soft null, dimension guard closes the bitmap, never rejects), createDecalReliefDepositor (per placement depth-active -> Height image -> 67-04 document-resolution raster -> deposit; deposit throw propagates), createDecalReliefDepositSeam (memoized one-decode-per-URL loader + depositor -> concrete adapter depositDecalRelief optional seam, no-op when absent) (PROJ-13, D-04/D-05/D-10/D-11/D-26)"
  - "physicsPaintRotoPlayScriptController.ts: both bake option literals (Play `createBake(adapter, {` with size and Apply `defaultCreateAquarelleBake(adapter, {` with input.size) pass depositPhotoRelief: createDecalReliefDepositSeam(adapter, <size>, imageStore.decalSets.value) right after compositePhotoPlacements"
  - "aquarelleBake.photoEvent.test.ts decal relief describe block (6 rows) + physicsPaintDecalReliefBake.test.ts (17 rows) + physicsPaintRotoPlayScriptController.decalRelief.test.ts (2 wiring pins)"
affects:
  - 67-07
actuals:
  tokens: 10226
  tasks: 2
  commits: 4
plan_head_before: fae3fba6f62c22d736cd9ac36f1361d71b874a98
plan_head_after: 81f629d65ab99e40528680fc3a1c336cd8fd538c
tech-stack:
  added: []
  patterns:
    - "Per-path placement-list law: the bake deposits exactly the photos the compositor would see as new on that frame — OFF progressive delta from photosByFrame, paintSeedVariation cumulative activePhotosByFrame (field wiped by resetSheet), legacy per-turn delta from a reliefDeposited counter"
    - "Awaited bake seam inside the scheduleAdapter slot immediately before captureFrameWithCoverage; a throw propagates to failure.record('produce', frameIndex, error) so the frame is never captured or encoded"
    - "Fail-soft manifest asset decode: fetch -> blob -> createImageBitmap(blob, { premultiplyAlpha: 'premultiply' }) with positive-finite dimension guard (close on reject); memoized one decode per URL; missing adapter seam is a no-op"
key-files:
  created:
    - app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts
    - app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts
  modified:
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
key-decisions:
  - "depositPhotoRelief receives the placements NEWLY deposited on the frame per path: OFF progressive the delta added at this frame (photosByFrame.get), paintSeedVariation the cumulative active list (activePhotosByFrame — resetSheet wiped the field for frameIndex > 0), legacy the placements added since the previous stroke turn (reliefDeposited counter; a trailing photo never deposits)."
  - "The seam is awaited inside the adapter slot right before captureFrameWithCoverage; a throw fails the produce turn (cause carries 'produce' and 'output frame N', zero encodes, no capture) — fail-loud engine error, no partial commit."
  - "loadDecalHeightBitmap is fail-soft: unavailable fetch/createImageBitmap, rejected fetch, non-ok response, decode rejection, and non-positive/non-finite dimensions all resolve null (rejecting bitmaps are closed); the promise never rejects or retries (T-67-16)."
  - "createDecalReliefDepositSeam reads the Height path only from the persisted manifest decal set via resolveDecalHeightUrl + assetUrl (never constructed), memoizes one decode per URL, and forwards to the optional concrete-adapter depositDecalRelief seam (absent seam = no-op, never throw, T-67-17)."
  - "TDD RED evidence for both tasks was captured with vitest's junit reporter because the strict TAP classifier rejects multi-line YAML diff diagnostics; the Task 2 RED commit included a compilable stub module (67-04 precedent) so failures are assertion failures, not load errors."
patterns-established:
  - "Awaited frame-path deposit seam in aquarelleBake: one helper call per path immediately before capture, per-path list source named in the option contract."
  - "Production decal relief chain: manifest Height path -> assetUrl -> fetch -> premultiplied ImageBitmap -> 67-04 rasterize -> adapter depositDecalRelief seam, all fail-soft until the engine seam which throws loud."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "aquarelleBake depositPhotoRelief seam: per-path placement lists (OFF delta, paintSeedVariation cumulative, legacy per-turn delta), awaited before capture, throw fails the produce turn, absent hook leaves the bake unchanged"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > OFF progressive deposits only the newly-added placements before each frame capture"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > paintSeedVariation deposits the cumulative active placements after resetSheet on each frame"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > legacy path deposits only the per-turn delta before capture, never the trailing photo"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > awaits a promise-returning deposit hook before capture"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > fails the produce turn when the deposit hook throws — never captures or encodes the frame"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > leaves the bake unchanged when the deposit hook is absent"
        status: pass
    human_judgment: false
  - id: D2
    description: "physicsPaintDecalReliefBake module: resolveDecalHeightUrl manifest lookup, loadDecalHeightBitmap fail-soft premultiplied decode with dimension guard, createDecalReliefDepositor per-placement raster/deposit with depth-0 and missing-image skips and loud deposit throw, createDecalReliefDepositSeam memoized decode + adapter seam forwarding with no-op absent seam"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#resolveDecalHeightUrl (D-10, T-67-16) > returns the asset URL of the manifest Height path for a known sourceRef"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#resolveDecalHeightUrl (D-10, T-67-16) > returns null when no decal set matches the sourceRef"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#resolveDecalHeightUrl (D-10, T-67-16) > returns null when the Height path is empty or non-string"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > fetches the URL and decodes with premultiplied alpha"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > resolves null when fetch rejects"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > resolves null when the response is not ok and never decodes"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > resolves null when the decode rejects"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > closes and rejects a bitmap with non-positive or non-finite dimensions"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#loadDecalHeightBitmap (D-10, T-67-16) > resolves null when fetch or createImageBitmap is unavailable"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > rasterizes at document resolution and deposits depth/opacity per active placement"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > skips depth-0 placements without resolving the Height image"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > skips placements whose Height image is missing"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > skips placements whose raster cannot be built"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > deposits only the active placements in order across a mixed list"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositor (D-04, D-05, D-26, T-67-17) > propagates a throw from deposit (fail-loud engine error)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositSeam (D-04, D-05, T-67-16, T-67-17) > resolves the manifest Height URL, decodes once per URL and forwards the raster to the adapter seam"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts#createDecalReliefDepositSeam (D-04, D-05, T-67-16, T-67-17) > is a no-op when the adapter does not expose depositDecalRelief"
        status: pass
    human_judgment: false
  - id: D3
    description: "physicsPaintRotoPlayScriptController both bake option literals wire depositPhotoRelief: createDecalReliefDepositSeam(adapter, <size>, imageStore.decalSets.value) right after compositePhotoPlacements, importing the seam and the image store; existing photo compositor wiring pins stay green"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts#bake decal relief deposit wiring (Phase 67 / PROJ-13) > passes depositPhotoRelief to both bake option literals after compositePhotoPlacements"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts#bake decal relief deposit wiring (Phase 67 / PROJ-13) > imports the deposit seam and the image store"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts#bake photo compositor wiring > passes the photo compositor to both bake option literals after encodeWebp"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts#bake photo compositor wiring > imports the compositor and resolves sources through the store decoded image"
        status: pass
    human_judgment: false
duration: 6 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 06: Decal Relief Bake Wiring Summary

**Awaited `depositPhotoRelief` bake seam on all three frame paths (OFF delta, paintSeedVariation cumulative, legacy per-turn delta), the manifest Height bitmap loader / 67-04 raster depositor / 67-05 adapter seam module, and both controller bake literals wired through `imageStore.decalSets`**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-19T11:10:32Z
- **Completed:** 2026-12-19T11:16:31Z
- **Tasks:** 2
- **Files modified:** 6 (3 created, 3 modified)

## Accomplishments

- `packages/efx-watercolor/src/bake/aquarelleBake.ts`: `AquarelleBakeOptions.depositPhotoRelief(placements, frameIndex)` optional awaited seam invoked after strokes/ticks/settle and immediately before `captureFrameWithCoverage` on every frame path — OFF progressive deposits `photosByFrame.get(frameIndex)` (newly-added delta), paintSeedVariation deposits the cumulative `activePhotosByFrame[frameIndex]` (since `resetSheet` wiped the field), legacy deposits the per-turn delta via a `reliefDeposited` counter so a trailing photo never deposits; a throw fails the produce turn via `failure.record` (zero captures, zero encodes).
- `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts`: `resolveDecalHeightUrl` (persisted manifest `maps.height.path` -> `assetUrl`, null on missing set/empty path), `loadDecalHeightBitmap` (fetch -> blob -> `createImageBitmap(blob, { premultiplyAlpha: 'premultiply' })`, fail-soft null, dimension guard closes the bitmap), `createDecalReliefDepositor` (skip inactive depth, resolve Height image, 67-04 `rasterizeDecalReliefPlacement` at document size, `deposit(raster, width, height, depth, opacity)`; throw propagates), `createDecalReliefDepositSeam` (memoized one-decode-per-URL loader + depositor -> concrete adapter `depositDecalRelief` optional seam, no-op when absent).
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts`: both bake option literals now pass `depositPhotoRelief: createDecalReliefDepositSeam(adapter, size, imageStore.decalSets.value)` (Play, `createBake(adapter, {`) and `depositPhotoRelief: createDecalReliefDepositSeam(adapter, input.size, imageStore.decalSets.value)` (Apply, `defaultCreateAquarelleBake(adapter, {`) right after `compositePhotoPlacements`, with the seam and `imageStore` imports.
- Tests: `aquarelleBake.photoEvent.test.ts` gains the six-row `aquarelleBake decal relief deposits (Phase 67 / PROJ-13)` block (path lists, capture ordering, await, throw, absent-hook parity); `physicsPaintDecalReliefBake.test.ts` covers the four exports (17 rows); `physicsPaintRotoPlayScriptController.decalRelief.test.ts` pins both wiring literals and imports.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Add failing decal relief deposit bake seam tests** - `7dce8bf96` (test)
2. **Task 1 (GREEN): Implement depositPhotoRelief bake seam** - `275d5ffb9` (feat)
3. **Task 2 (RED): Add failing decal relief production wiring tests** - `a8233d62d` (test)
4. **Task 2 (GREEN): Implement decal relief production wiring** - `81f629d65` (feat)

**Plan metadata:** final `docs(67-06)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/bake/aquarelleBake.ts` - `depositPhotoRelief` bake option and the per-path awaited deposit call before capture (OFF delta, paintSeedVariation cumulative, legacy per-turn delta)
- `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` - six-row decal relief deposit describe block
- `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts` - manifest Height URL resolver, fail-soft premultiplied bitmap loader, per-placement depositor, adapter seam composition
- `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts` - 17 rows over the four exports with fake canvas registry and stubbed fetch/createImageBitmap
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts` - source-scan pins for both bake literals and the two imports
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` - imports plus `depositPhotoRelief` on both bake option literals

## Decisions Made

- `depositPhotoRelief` receives the placements NEWLY deposited on the frame per path: OFF progressive the delta added at this frame (`photosByFrame.get`), paintSeedVariation the cumulative active list (`activePhotosByFrame` — `resetSheet` wiped the field for `frameIndex > 0`), legacy the placements added since the previous stroke turn (`reliefDeposited` counter; a trailing photo never deposits).
- The seam is awaited inside the adapter slot right before `captureFrameWithCoverage`; a throw fails the produce turn (cause carries `produce` and `output frame N`, zero encodes, no capture) — fail-loud engine error, no partial commit.
- `loadDecalHeightBitmap` is fail-soft: unavailable fetch/createImageBitmap, rejected fetch, non-ok response, decode rejection, and non-positive/non-finite dimensions all resolve null (rejecting bitmaps are closed); the promise never rejects or retries (T-67-16).
- `createDecalReliefDepositSeam` reads the Height path only from the persisted manifest decal set via `resolveDecalHeightUrl` + `assetUrl` (never constructed), memoizes one decode per URL, and forwards to the optional concrete-adapter `depositDecalRelief` seam (absent seam = no-op, never throw, T-67-17).
- TDD RED evidence for both tasks was captured with vitest's junit reporter because the strict TAP classifier rejects multi-line YAML diff diagnostics; the Task 2 RED commit included a compilable stub module (67-04 precedent) so failures are assertion failures, not load errors.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The RED evidence classifier rejected vitest's TAP reporter output (`Non-TAP data in report` / `Malformed TAP`) because multi-line YAML diff diagnostics put a closing `]` at column 0; both RED runs were re-captured with `--reporter=junit --outputFile=...` and recorded verbatim as the evidence `command`/`output`. Both records verified `RED_EVIDENCE_OK`.
- Task 2's RED commit carries a compilable stub `physicsPaintDecalReliefBake.ts` (returns null/no-op) per the 67-04 precedent, so the 19 collected tests ran without import/type faults and 9 failed on intentional assertions (the other 10 negative/soft-fail rows passed as expected against the stub).
- Existing controller pins stayed green unchanged: `physicsPaintRotoPlayScriptController.photoBake.test.ts` (2 tests) passed alongside the new decalRelief tests (2) and `physicsPaintDecalReliefBake.test.ts` (17) — 21 total.
- `pnpm --filter @efxlab/efx-watercolor run build` was required before the app `tsc --noEmit` and app tests (dist is gitignored, so no tracked changes).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's production chain is complete: bake seam (67-06) -> manifest Height loader + 67-04 raster (67-06) -> adapter seam (67-05) -> `decalReliefFS` deposit (67-05).
- 67-07 retrofits the shared thickness-gated paper-tooth factor `toothGate(aboveComposite(...))` into both the brush and decal tooth terms.
- No blockers; no dependencies added.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `7dce8bf96` (`test(67-06): add failing decal relief deposit bake seam tests`) — target `aquarelleBake.photoEvent.test.ts > aquarelleBake decal relief deposits (Phase 67 / PROJ-13) > OFF progressive deposits only the newly-added placements before each frame capture` failed on planned assertions (`depositPhotoRelief` ignored: calls `[]` instead of the per-path lists, awaited flag false at capture, thrown hook does not fail the bake); 15 collected, 10 passed, 5 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-06/red-task1.json`, raw `.gsd/tdd-evidence/67-06/red-task1.raw`).
- **Task 1 GREEN:** `275d5ffb9` — descends from RED; Task 1 verify command exits 0: `aquarelleBake.photoEvent.test.ts` 15 passed, `pnpm --filter @efxlab/efx-watercolor check` exit 0.
- **Task 2 RED:** `a8233d62d` (`test(67-06): add failing decal relief production wiring tests`) — target `physicsPaintDecalReliefBake.test.ts > resolveDecalHeightUrl (D-10, T-67-16) > returns the asset URL of the manifest Height path for a known sourceRef` failed against the stub (`expected null to be 'efxasset://localhost/decal/ref-a_Height.webp'`), along with the loader, depositor, seam and the two controller wiring pins (0 `depositPhotoRelief: createDecalReliefDepositSeam(` occurrences, no imports); 19 collected, 10 passed, 9 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-06/record-task2.json`, raw `.gsd/tdd-evidence/67-06/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `81f629d65` — descends from RED; Task 2 verify command exits 0: watercolor build success, app vitest 21 passed (17 + 2 + 2 across the three files), `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Semantic assessment:** every RED failure was an assertion inside the named target test against the missing seam/module/wiring (empty per-path call lists, false await flag at capture, non-failing throw, stub null returns, zero wiring hits); all collected tests ran with no import, syntax, fixture or load fault and no unrelated failure; row 6 (absent hook) passed as expected because it asserts unchanged behaviour.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk: `.planning/phases/67-decal-relief-paper-grain/67-06-SUMMARY.md`
- All 6 files found on disk: `packages/efx-watercolor/src/bake/aquarelleBake.ts`, `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts`, `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts`, `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts`
- All 4 task commits found in HEAD ancestry: `7dce8bf96`, `275d5ffb9`, `a8233d62d`, `81f629d65`
