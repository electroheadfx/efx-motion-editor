---
phase: 67-decal-relief-paper-grain
plan: 04
subsystem: watercolor-decal-relief
tags: [watercolor, decal-relief, paper-tooth, photo-placement, raster, loader, tdd, PROJ-13]
requires:
  - 67-03
  - 67-11
provides:
  - "decalRelief.ts: DECAL_RELIEF_TOOTH_WEIGHT 0.25, DECAL_RELIEF_PAPER_HEIGHT_MID 0.5, decalReliefHeight (linear byte/255, no sRGB), decalReliefMask ((alpha/255)*clamp01(opacity)), decalReliefDeposit (max(0, depth*mask*(H + 0.25*(paperHeight - 0.5))), fail-closed 0), depositDecalReliefIntoField (RangeError length guards, depth-0 exact neutral, additive canvas-order mirror) (PROJ-13, D-04/D-05/D-07/D-08/D-09/D-11/D-23/D-26)"
  - "physicsPaintDecalRelief.ts: rasterizeDecalReliefPlacement (shared Phase-66 mapping at document resolution, zoom = width/projectWidth, null guards, fail-soft catch), decalReliefDepthActive (finite reliefDepth > 0), createDecalHeightImageLoader (URL-memoized decode promise, injected resolveHeightUrl + loadImage ports, never rejects) (PROJ-13, D-04/D-05/D-10/D-11/D-24/D-26)"
affects:
  - 67-05
  - 67-06
  - 67-07
actuals:
  tokens: 9142
  tasks: 2
  commits: 4
plan_head_before: 39dc5c4d7531105d0d1a2980c989b99b30669d2b
plan_head_after: cdb37fc2e87eb76c1efc2304288e0f6947ec7c1d
tech-stack:
  added: []
  patterns:
    - "Pure numeric-mirror law module: clamped linear byte conversion, fail-closed non-finite guards, RangeError length guards before indexing, and a CPU field accumulator mirroring the GPU additive deposit"
    - "Dependency-injected memoized loader: one promise per URL in a Map, resolveHeightUrl + loadImage ports, every failure resolves null and never rejects or retries"
    - "Placement raster reuse: zoom = documentWidth / projectWidth fed into the ONE Phase-66 resolveReferenceDrawPlacement + renderReferenceStampPixels sampler (preview = render)"
key-files:
  created:
    - packages/efx-watercolor/src/playground/decalRelief.ts
    - packages/efx-watercolor/src/playground/decalRelief.test.ts
    - app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts
    - app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts
  modified: []
key-decisions:
  - "DECAL_RELIEF_TOOTH_WEIGHT (0.25) and DECAL_RELIEF_PAPER_HEIGHT_MID (0.5) live in decalRelief.ts as the single source of truth that 67-05's decalReliefFS interpolates via glslFloat; the D-06 tooth gate is deliberately absent and 67-07 retrofits it on both sides."
  - "decalReliefMask fails closed to 0 on non-finite alphaByte as well as non-finite opacity (T-67-10); depositDecalReliefIntoField also returns 0 without touching the field for non-finite depth or opacity, with RangeError guards firing first."
  - "createDecalHeightImageLoader memoizes the decode promise by URL (distinct sourceRefs resolving to the same URL share one decode) and catches synchronous throws from resolveHeightUrl and loadImage so the returned function never rejects (T-67-12)."
  - "rasterizeDecalReliefPlacement wraps the shared sampler in try/catch and returns null before any canvas allocation on bad width/height/image dims/projectWidth (T-67-11); the raster carries only Height R + alpha mask — paper height, depth and opacity stay GPU-side (D-04, D-26)."
patterns-established:
  - "Decal relief deposit law: H = Height byte/255 linearly (Linear colourspace, no sRGB), mask = (alpha/255)*clamp01(opacity), c = max(0, depth*mask*(H + 0.25*(paperHeight - 0.5))), additive in the relief field with depth 0 exact neutral."
  - "Placement-height raster: sample the Height asset at document resolution through resolveReferenceDrawPlacement + renderReferenceStampPixels with zoom = width/projectWidth; never re-derive the transform."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "Decal relief deposit law pure module: constants 0.25/0.5, linear height mapping, mask law, additive tooth deposit with clamp at 0 and fail-closed non-finite guards, and the CPU field mirror (RangeError length guards, depth-0 exact neutral, alpha-0 untouched, additive doubling, slope identity)"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decal relief constants (D-04) > pins the calibration weight 0.25 and the paper-height mid 0.5"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefHeight (D-07, D-11, D-23) > maps a Height byte linearly to 0..1 with no sRGB transfer"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefMask (D-05 same mask as the stamp) > is (alphaByte / 255) * clamp01(opacity)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefDeposit (D-04 additive tooth over D-07 encoding) > adds the 0.25-weighted paper-height offset"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefDeposit (D-04 additive tooth over D-07 encoding) > keeps the height slope independent of the 0.5 paper-height offset"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, D-04/D-05/D-08/D-09/D-26) > adds the deposit to masked texels, leaves alpha-0 texels unchanged and counts c > 0 texels"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, D-04/D-05/D-08/D-09/D-26) > leaves the field byte-identical and returns 0 for depth 0 (exact neutral, D-26)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, D-04/D-05/D-08/D-09/D-26) > doubles the field on a second application (D-09 additive)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, D-04/D-05/D-08/D-09/D-26) > throws RangeError on bad dimensions or mismatched lengths before indexing"
        status: pass
    human_judgment: false
  - id: D2
    description: "Placement-height raster: 400x300 Height source into 640x360 document at zoom 0.5 (target canvas 640x360, drawImage [-100,-75,200,150] at globalAlpha 1, identity readback of length 640*360*4), translated/scaled/rotated transform through the shared placement law (center 330/175, draw 300x112.5, rotate 30deg), null guard rows (projectWidth, width/height, image dims), fail-soft null on throwing document stub, and decalReliefDepthActive gate"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#rasterizeDecalReliefPlacement (D-10, D-11, D-24) > rasterizes a 400x300 Height source into a 640x360 document at zoom 0.5"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#rasterizeDecalReliefPlacement (D-10, D-11, D-24) > maps a translated/scaled/rotated transform through the shared placement law"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#rasterizeDecalReliefPlacement (D-10, D-11, D-24) > returns null for non-positive or non-finite projectWidth"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#rasterizeDecalReliefPlacement (D-10, D-11, D-24) > fails soft to null when the canvas document stub throws"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#decalReliefDepthActive (D-03, D-26) > is true iff reliefDepth is a finite number above 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "Memoized Height image loader: one loadImage call per URL (same sourceRef and distinct sourceRefs sharing a URL return the same promise), null/empty URL short-circuit, invalid images and rejections resolve null without retry, synchronous throws resolve null, never rejects"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#createDecalHeightImageLoader (D-10, D-11, T-67-12) > decodes one URL once across repeated calls on the same sourceRef"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts#createDecalHeightImageLoader (D-10, D-11, T-67-12) > resolves null when loadImage rejects, never retries the URL and never rejects"
        status: pass
    human_judgment: false
duration: 4 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 04: Decal Relief Deposit Law and Placement-Height Raster Summary

**CPU decal relief deposit law `c = depth · mask · (H + 0.25 · (paperHeight − 0.5))` with additive field mirror, plus the shared Phase-66 document-resolution Height raster and URL-memoized Height image loader**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-19T10:57:08Z
- **Completed:** 2026-12-19T11:01:28Z
- **Tasks:** 2
- **Files modified:** 4 (all created)

## Accomplishments
- `packages/efx-watercolor/src/playground/decalRelief.ts`: exports `DECAL_RELIEF_TOOTH_WEIGHT = 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID = 0.5`, `decalReliefHeight` (clamp(byte,0,255)/255, no sRGB, non-finite -> 0), `decalReliefMask` ((alpha/255)·clamp01(opacity), non-finite -> 0), `decalReliefDeposit` (max(0, depth·mask·(H + 0.25·(paperHeight − 0.5))), 0 for non-finite/depth<=0/mask<=0) and `depositDecalReliefIntoField` (RangeError guards on width/height and buffer lengths before indexing; depth<=0/opacity<=0/non-finite return 0 without touching the field; canvas-order additive accumulation; returns count of c>0 texels). Header comment names PROJ-13 / D-04/D-05/D-07/D-08/D-09/D-11/D-23/D-26 and notes the D-06 gate is deferred to 67-07.
- `decalRelief.test.ts` pins the numeric-mirror rows: constants, height clamp rows, mask clamps, tooth term (`0.625`, `0.375`), clamp at 0, linearity in depth and mask, height-slope identity over paperHeights `[0, 0.3, 0.5, 1]`, the 2x2 field mirror (count 3, alpha-0 untouched), depth-0 byte-identical neutral, additive doubling, clamped-texel skip, and the RangeError matrix.
- `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts`: `decalReliefDepthActive` (finite reliefDepth > 0), `rasterizeDecalReliefPlacement` (positive-integer width/height, positive-finite image dims and `projectWidth` guards -> null; zoom = width / projectWidth into `resolveReferenceDrawPlacement` + `renderReferenceStampPixels`; try/catch fail-soft null) and `createDecalHeightImageLoader` (injected `resolveHeightUrl` + `loadImage`, one memoized promise per URL, null/empty URL, null/invalid image, rejection and sync throw all resolve null; never rejects).
- `physicsPaintDecalRelief.test.ts` uses the FakeCanvas/FakeContext document stub idiom: pins the 400x300 -> 640x360 zoom-0.5 raster (drawImage `[-100,-75,200,150]`, globalAlpha 1, identity readback length `640*360*4`), the translated/scaled/rotated mapping (center 330/175, draw 300x112.5, rotate 30deg), every null-guard row, the throwing-document fail-soft row, depth-active rows and the loader memoization/fail-soft rows.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Add failing numeric mirror for decal relief deposit law** - `300a34f41` (test)
2. **Task 1 (GREEN): Implement decal relief deposit law with additive field mirror** - `8b4371de3` (feat)
3. **Task 2 (RED): Add failing raster and Height loader contract for decal relief** - `08bb490d1` (test)
4. **Task 2 (GREEN): Implement decal relief placement raster and memoized Height loader** - `cdb37fc2e` (feat)

**Plan metadata:** final `docs(67-04)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/decalRelief.ts` - the D-04 additive-tooth deposit law, mask/height conversion, and additive CPU field mirror with RangeError length guards
- `packages/efx-watercolor/src/playground/decalRelief.test.ts` - numeric-mirror rows for constants, height, mask, deposit, clamp, linearity, slope identity, field mirror and guards
- `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` - shared Phase-66 placement raster at document resolution, depth-active gate, memoized injected Height image loader
- `app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts` - FakeCanvas raster rows, null guards, fail-soft rows, depth-active rows, loader memoization/fail-soft rows

## Decisions Made

- `DECAL_RELIEF_TOOTH_WEIGHT` (0.25) and `DECAL_RELIEF_PAPER_HEIGHT_MID` (0.5) live in `decalRelief.ts` as the single source of truth that 67-05's `decalReliefFS` interpolates via `glslFloat`; the D-06 tooth gate is deliberately absent and 67-07 retrofits it on both sides.
- `decalReliefMask` fails closed to 0 on non-finite `alphaByte` as well as non-finite opacity (T-67-10); `depositDecalReliefIntoField` also returns 0 without touching the field for non-finite depth or opacity, with RangeError guards firing first.
- `createDecalHeightImageLoader` memoizes the decode promise by URL (distinct sourceRefs resolving to the same URL share one decode) and catches synchronous throws from `resolveHeightUrl` and `loadImage` so the returned function never rejects (T-67-12).
- `rasterizeDecalReliefPlacement` wraps the shared sampler in try/catch and returns null before any canvas allocation on bad width/height/image dims/`projectWidth` (T-67-11); the raster carries only Height R + alpha mask — paper height, depth and opacity stay GPU-side (D-04, D-26).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Fail-closed guards beyond the literal behavior wording (T-67-10, T-67-12)**
- **Found during:** Task 1 and Task 2
- **Issue:** The behavior block named non-finite opacity for `decalReliefMask` and `opacity <= 0` for the field mirror, leaving non-finite `alphaByte` and non-finite field `depth`/`opacity` unguarded; the loader wording covered rejections/null/invalid dims but not synchronous throws from the injected ports. The threat register requires non-finite values to fail closed and the loader to never reject.
- **Fix:** `decalReliefMask` returns 0 for non-finite `alphaByte`; `depositDecalReliefIntoField` returns 0 without touching the field for non-finite depth/opacity (after the RangeError guards); `createDecalHeightImageLoader` catches synchronous throws from `resolveHeightUrl` and `loadImage`. Test rows added for each guard.
- **Files modified:** `packages/efx-watercolor/src/playground/decalRelief.ts`, `packages/efx-watercolor/src/playground/decalRelief.test.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts`
- **Verification:** Task 1 verify 18/18 + package check exit 0; full watercolor suite 63 files 1556 passed / 8 skipped; Task 2 verify build + 13/13 + app tsc exit 0.
- **Committed in:** `8b4371de3` (Task 1 GREEN), `cdb37fc2e` (Task 2 GREEN)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Fail-closed hardening only — matches the plan's T-67-10/T-67-12 mitigation plans; no scope creep, no new dependencies.

## Issues Encountered

- The RED evidence gate refuses a module-top missing-import/load failure (#3770 `fixture_or_load_failure`), so both tasks followed the repo's 66-01 precedent: the `test(67-04)` commit carries a declaration-only stub seam beside the failing test (RED fails on named assertions against the stubs), and the `feat(67-04)` commit replaces the stub with the implementation. Both RED records verified `RED_EVIDENCE_OK`.
- The app tsconfig resolves `@efxlab/efx-watercolor` through package exports to the gitignored `dist` declarations, so Task 2's verify command rebuilt the watercolor package (`pnpm --filter @efxlab/efx-watercolor run build`) before app vitest + `tsc --noEmit`.
- Extra regression check: the full `@efxlab/efx-watercolor` suite ran green (63 files, 1556 passed, 8 pre-existing skipped).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's CPU half is complete: the pure deposit law + additive field mirror are in the watercolor package, and the document-resolution Height raster + memoized loader are in the app roto module with no store/engine/bake imports.
- Downstream hooks are in place: 67-05 imports `DECAL_RELIEF_TOOTH_WEIGHT`/`DECAL_RELIEF_PAPER_HEIGHT_MID` into `decalReliefFS`; 67-06 composes `createDecalHeightImageLoader` and calls `decalReliefDepthActive` + `rasterizeDecalReliefPlacement`; 67-07 retrofits the shared `toothGate(aboveComposite(...))` gate and the optional `cover` parameter.
- No blockers; no dependencies added.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `300a34f41` (`test(67-04): add failing numeric mirror for decal relief deposit law`) — target `decalRelief.test.ts > decal relief constants (D-04) > pins the calibration weight 0.25 and the paper-height mid 0.5` failed on planned assertions (constants 0, height/mask/deposit 0, field mirror count 0, RangeError guards no-throw); 18 collected, 6 passed, 12 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-04/record-task1.json`, raw `.gsd/tdd-evidence/67-04/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `8b4371de3` — descends from RED; Task 1 verify command exits 0: 18 passed, package `check` exit 0.
- **Task 2 RED:** `08bb490d1` (`test(67-04): add failing raster and Height loader contract for decal relief`) — target `physicsPaintDecalRelief.test.ts > rasterizeDecalReliefPlacement (D-10, D-11, D-24) > rasterizes a 400x300 Height source into a 640x360 document at zoom 0.5` failed (null raster, no canvas allocated, depth-active false, loader 0 calls); 13 collected, 6 passed, 7 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-04/record-task2.json`, raw `.gsd/tdd-evidence/67-04/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `cdb37fc2e` — descends from RED; Task 2 verify command exits 0: watercolor build success, 13 passed, app tsc exit 0.
- **Semantic assessment:** every RED failure was an assertion inside a named test against a declaration-only stub seam (zero/null/false returns), covering constants, linear height, mask law, tooth term, field accumulation, additive doubling, RangeError guards, shared-mapping raster, depth-active gate and loader memoization; no import, syntax, fixture or load faults; no pre-existing assertion was loosened.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk: `.planning/phases/67-decal-relief-paper-grain/67-04-SUMMARY.md`
- All 4 created files found on disk: `packages/efx-watercolor/src/playground/decalRelief.ts`, `packages/efx-watercolor/src/playground/decalRelief.test.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts`, `app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts`
- All 4 task commits found in HEAD ancestry: `300a34f41`, `8b4371de3`, `08bb490d1`, `cdb37fc2e`
