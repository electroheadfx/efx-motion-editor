---
phase: 66-reference-placement-paint-stamp
plan: 04
subsystem: studio-photo-reference-paint-stamp
tags: [canvas, photo-reference, ghost, tdd, vitest]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-01 shared resolveReferenceDrawPlacement geometry helper plus drawReferencePlacement / selectReferencePrefilterSize prefiltered sampler"
provides:
  - "PhysicsPaintReferenceGhost.ts draws through resolveReferenceDrawPlacement and drawReferencePlacement — the ghost preview shares the Paint stamp's placement formula and prefiltered mip sampler, with no hand-rolled transform mapping left in the file"
  - "PhysicsPaintReferenceGhost.test.ts: 10 draw tests (op sequence, shared placement centering, prefiltered mip sizes at zoom 0.5/0.25, source size for equal/upscaled, decode-once reuse, rotation via shared placement, determinism, source-string pin) + 1 normalized preview/render placement parity test"
affects: []
actuals:
  tokens: 6040
  tasks: 1
  commits: 2
plan_head_before: 0bd094fd63de25df58a891eb9d87fbd110479ff1
plan_head_after: b90611b41ae2a568308bfcf48813e764aef95a82
tech-stack:
  added: []
  patterns:
    - "Ghost preview consumes the same shared placement helper and prefiltered sampler as the Paint stamp (one formula, one prefilter mip law, preview = render)"
    - "Ghost draw stays decode-once: physicPaintStore.getDecodedImage feeds drawReferencePlacement, whose WeakMap prefilter cache keys on source identity + size"
    - "Node-env canvas tests stub document.createElement('canvas') and createImageBitmap with recording FlatOffscreenCanvas / FlatTestBitmap fakes"
    - "Source-string pin rejects any re-introduced hand-rolled translate/rotate/scale/drawImage mapping or Math.PI / 180 in the ghost file"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts
    - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts
key-decisions:
  - "drawReferenceGhost keeps the shouldDrawReferenceGhost gate, null-track check and physicPaintStore.getDecodedImage decode-once fetch, then computes placement with resolveReferenceDrawPlacement(track.transform, image.width, image.height, zoom, ctx.canvas.width, ctx.canvas.height) and calls drawReferencePlacement(ctx, image, placement, track.opacity)"
  - "The ghost adds no ctx.scale op: the shared placement folds scaleX/scaleY into drawWidth/drawHeight, and drawReferencePlacement owns save/restore, globalAlpha, source-over compositing and imageSmoothingEnabled"
  - "Repeated draws reuse one prefilter canvas per decoded source identity + size (WeakMap cache in the sampler); the ghost never re-decodes or re-downscales per draw"
  - "A source-string pin test on PhysicsPaintReferenceGhost.ts asserts the shared imports are present and rejects .translate(/.rotate(/.scale(/.drawImage( and Math.PI / 180 so the single-formula law (T-66-09) cannot regress"
  - "Preview/render parity is pinned in normalized target-space coordinates: working zoom 0.5 on a 640x360 canvas and key zoom 1.5 on a 1920x1080 canvas produce the same normalized rect and project-space center 0.5 + transform.x/projectWidth"
patterns-established:
  - "Ghost and stamp share one placement formula and one prefiltered-downscale sampler (preview = render at any zoom)"
  - "Recording Canvas2D fakes plus a source-string pin enforce the no-duplicate-mapping contract in node-env vitest"
requirements-completed: [PROJ-03]
coverage:
  - id: D1
    description: "drawReferenceGhost resolves placement through resolveReferenceDrawPlacement and draws through drawReferencePlacement (prefiltered mip canvas for minified draws, source size for equal/upscaled, save/globalAlpha/source-over/smoothing/no-scale/no draw mapping left in the ghost file), keeps shouldDrawReferenceGhost and decode-once behavior unchanged, and holds normalized preview/render placement parity across working zoom vs key zoom"
    requirement: PROJ-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts#drawReferenceGhost (50-04 S3 monitor-paint draw; 66-04 shared placement + prefiltered sampler)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts#preview = render placement parity (66-04 D-11, D-13, PROJ-03) > yields the same normalized project-space rect at working zoom and key zoom"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts (2 files, 34 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Unit tests pin the recorded Canvas2D op sequence, prefilter mip sizes, decode-once reuse and normalized placement parity; the live ghost look at working zoom (prefiltered smoothness, rotation anti-aliasing, opacity over the canvas) needs live Studio UAT."
duration: 2 min
completed: 2026-12-16
status: complete
---

# Phase 66 Plan 04: Reference Ghost Shared Placement and Prefiltered Sampler Summary

**Reference ghost migrated onto the shared resolveReferenceDrawPlacement geometry and drawReferencePlacement prefiltered sampler so preview = render at any zoom**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-16T16:20:10Z
- **Completed:** 2026-12-16T16:22:19Z
- **Tasks:** 1
- **Files modified:** 2 (0 created, 2 modified)

## Accomplishments

- `PhysicsPaintReferenceGhost.ts` imports `resolveReferenceDrawPlacement` from `./PhysicsPaintReferenceTransform` and `drawReferencePlacement` from `../roto/physicsPaintReferenceStamp`. `drawReferenceGhost` keeps the `shouldDrawReferenceGhost` gate, the null-track check and the `physicPaintStore.getDecodedImage` decode-once fetch, then computes `placement = resolveReferenceDrawPlacement(track.transform, image.width, image.height, zoom, canvas.width, canvas.height)` and calls `drawReferencePlacement(ctx, image, placement, track.opacity)`. The hand-rolled `w`/`h` + save/globalAlpha/translate/rotate/scale/drawImage/restore block is gone; the doc comment now records the 66-04 D-11/D-13 shared-helper contract.
- `PhysicsPaintReferenceGhost.test.ts` rewritten into 16 tests: the 5 existing `shouldDrawReferenceGhost` tests unchanged; 10 draw tests with stubbed `document.createElement('canvas')` and `createImageBitmap` recording `FlatOffscreenCanvas` / `FlatTestBitmap` fakes; 1 parity test. Draw coverage: nothing drawn on `draw:false`; overlay opacity + display transform (save, `globalAlpha = track.opacity`, `globalCompositeOperation = 'source-over'`, `imageSmoothingEnabled = true`, **no scale op**, restore); centering/scaling matched to `resolveReferenceDrawPlacement` with the draw source being the prefilter canvas; 4000x3000 at zoom 0.5 prefilters to a 2000x1500 mip canvas then draws `[-1000, -750, 2000, 1500]`; 4000x3000 at zoom 0.25 prefilters to 1000x750; 400x300 at zoom 2 uses the source size (400x300) for the prefilter mip and draws at 800x600; decode-once across repeated draws (4 `getDecodedImage` calls, 1 decode, 1 prefilter canvas with 1 drawImage); 90° rotation via the shared placement (pi/2 radians, no scale); determinism (identical summarized ops for identical inputs); source-string pin (shared imports present, no `.translate(`/`.rotate(`/`.scale(`/`.drawImage(` and no `Math.PI / 180` in the ghost file).
- Parity test pins normalized placement: transform `{x:20, y:-10, scaleX:1.5, scaleY:0.75, rotation:30}`, source 400x300, project 1280x720, working zoom 0.5 on 640x360 vs key zoom 1.5 on 1920x1080 — both normalize to the same center/drawWidth/drawHeight, with normalized center 0.5 + transform.x/projectWidth and 0.5 + transform.y/projectHeight.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Ghost shared placement + prefiltered sampler tests** - `eb9fb99ba` (test)
2. **Task 1 (GREEN): Ghost draws through shared placement + prefiltered sampler** - `b90611b41` (feat)

**Plan metadata:** final `docs(66-04)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` - imports the shared placement helper and prefiltered sampler; replaces the hand-rolled transform block with `resolveReferenceDrawPlacement` + `drawReferencePlacement`
- `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` - 10 rewritten draw tests (op sequence, shared placement, prefilter mips, decode-once, rotation, determinism, source pin), 1 normalized preview/render parity test, unchanged `shouldDrawReferenceGhost` tests

## Decisions Made

- `drawReferenceGhost` keeps the `shouldDrawReferenceGhost` decision, null-track check and `physicPaintStore.getDecodedImage` fetch before placement; it passes `image.width`/`image.height` and the canvas dimensions read from `ctx.canvas` to `resolveReferenceDrawPlacement`, then delegates drawing to `drawReferencePlacement(ctx, image, placement, track.opacity)`.
- No `ctx.scale` op is added in the ghost: the shared placement folds `scaleX`/`scaleY` into `drawWidth`/`drawHeight`, and `drawReferencePlacement` owns `save`/`restore`, `globalAlpha`, `source-over` compositing and `imageSmoothingEnabled`.
- The decode-once contract rides the sampler's WeakMap prefilter cache keyed by source identity + size: repeated draws get the cached prefilter canvas and never re-decode or re-downscale.
- A source-string pin on `PhysicsPaintReferenceGhost.ts` rejects `.translate(`/`.rotate(`/`.scale(`/`.drawImage(` and `Math.PI / 180` so the single-formula law (T-66-09) cannot regress.
- Parity is asserted in normalized target-space coordinates so working zoom and key zoom yield identical normalized rects.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's `<verify>` command passes `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but `pnpm --filter exec` runs in `app/`, so Vitest cannot resolve those paths.
- **Fix:** Ran the same two files with `src/...` paths (`pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit`). No source files changed for this.
- **Verification:** 2 files / 34 tests passed; `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

**2. [Rule 3 - Blocking] JUnit outputFile lands under app/ for the filtered vitest run**
- **Found during:** Task 1 (RED)
- **Issue:** `--outputFile=.gsd/tdd-evidence/66-04/red.junit.xml` was written to `app/.gsd/tdd-evidence/66-04/red.junit.xml` because the filtered vitest process runs with `app/` as cwd.
- **Fix:** Moved the report to the repo-root `.gsd/tdd-evidence/66-04/red.junit.xml` (matching 66-01's record location) and removed the empty `app/.gsd` directory. No source files changed.
- **Verification:** `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-04/red.json --raw` returned `RED_EVIDENCE_OK`.
- **Committed in:** n/a (evidence path only)

---

**Total deviations:** 2 blocking invocation-path fixes (Rule 3)
**Impact on plan:** None — invocation and evidence paths were adapted; implementation, behavior and scope match the plan exactly.

## Issues Encountered

- RED evidence: ran the rewritten ghost test file with `--reporter=junit --outputFile=.gsd/tdd-evidence/66-04/red.junit.xml` (exit code 1); built `.gsd/tdd-evidence/66-04/red.json`; `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-04/red.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`, 16 tests / 8 passed / 8 failed, format junit).
- Note: 66-03 was not yet summarized when 66-04 was dispatched; the two plans touch disjoint files (66-04 only touches `PhysicsPaintReferenceGhost.ts` and its test).

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-09 mitigated (the hand-rolled transform mapping was removed from the ghost; it now shares `resolveReferenceDrawPlacement` + `drawReferencePlacement`; draw tests pin the op sequence, prefilter mip sizes, decode-once and normalized parity, and the source-string pin rejects any re-introduced transform/draw mapping or degree-to-radian constant in the ghost file); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **RED commit:** `eb9fb99ba` (`test(66-04): add failing ghost shared placement and prefiltered sampler tests`) — test file rewritten against the hand-rolled ghost before implementation; 8 of 16 tests failed on the intended gaps.
- **GREEN commit:** `b90611b41` (`feat(66-04): route reference ghost through shared placement and prefiltered sampler`) — descends from the RED commit; vitest 2 files / 34 tests pass, `tsc --noEmit` exit 0.
- **RED evidence:** command `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts --reporter=junit --outputFile=.gsd/tdd-evidence/66-04/red.junit.xml`, exit code 1; target test `drawReferenceGhost (50-04 S3 monitor-paint draw; 66-04 shared placement + prefiltered sampler) > prefilters minified sources through the shared prefiltered mip (D-11) — 4000x3000 at zoom 0.5`; classifier verdict `RED_EVIDENCE_OK` (`target_test_failed`, 16 tests / 8 passed / 8 failed, format junit, report_errors []). Record: `.gsd/tdd-evidence/66-04/red.json` (self-ignored).
- **Semantic assessment:** the 8 failures were planned assertion failures against the old hand-rolled ghost (no source-over/imageSmoothing flags, raw decoded bitmap drawn instead of the prefiltered canvas, no prefilter allocation for minified/upscaled draws, decode-once prefilter reuse absent, rotation not routed through the shared placement, source still contained the hand-rolled mapping); the 8 passing tests were pre-existing `shouldDrawReferenceGhost` behavior, the `draw:false` no-op, shared-sampler determinism and the placement parity math. No setup/collection/import errors; the test file compiled and ran.
- **REFACTOR:** none committed (not needed).

## Next Phase Readiness

- The ghost preview now shares the Paint stamp's placement formula and prefiltered-downscale sampler; normalized preview/render parity is pinned.
- Verify is green: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` (2 files, 34 passed) and `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0. Live Studio UAT pending for the ghost's visual look at zoom.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 2 created/modified files found on disk.
- Both task commits found in HEAD ancestry: `eb9fb99ba`, `b90611b41`.
