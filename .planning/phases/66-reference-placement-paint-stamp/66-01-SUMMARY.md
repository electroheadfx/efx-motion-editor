---
phase: 66-reference-placement-paint-stamp
plan: 01
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, canvas, webp, photo-reference, roto, tdd, vitest]
requires: []
provides:
  - "ReferenceDrawPlacement + resolveReferenceDrawPlacement exported from PhysicsPaintReferenceTransform.ts — the single placement formula (center/scale/zoom/rotation) that transformBoundsCore, the Paint stamp and 66-04's ghost draw share"
  - "physicsPaintReferenceStamp.ts: selectReferencePrefilterSize, drawReferencePlacement (per-source WeakMap prefilter canvas cache, save/restore, opacity + source-over), composeStampPixels (pure straight-alpha source-over), renderReferenceStampPixels (key-resolution rasterizer)"
  - "Photo Reference dialog Paint footer button (Stamp icon, native disabled + 'No source imported' title) and Cmd/Ctrl+Enter shortcut calling onPaint"
  - "Studio referencePaintImplRef handler: fail-closed guards, canonical getRotoPhysicalContentRevision CAS write through rotoPersistence.upsertCachedFrame, applyFrameModuleState + 'Painted to key' capsule, in-flight guard reset in finally"
affects:
  - 66-02
  - 66-03
  - 66-04
actuals:
  tokens: 14919
  tasks: 1
  commits: 2
plan_head_before: 2cdb10e97559bbaf54cdb2fae4e8f4bbca556fda
plan_head_after: 9a1e456e42695fd4b0ceec15f4105df5134e52ee
tech-stack:
  added: []
  patterns:
    - "One shared placement geometry (resolveReferenceDrawPlacement) consumed by the bounds helper, the Paint stamp and (66-04) the ghost draw"
    - "Prefiltered-downscale mip sampler cached per source identity in a WeakMap; equal/upscaled draws use the source size, non-finite/non-positive dims fail closed to 1x1"
    - "Pure straight-alpha source-over compositor on RGBA byte buffers: validate dims and lengths before indexing, clamp opacity to [0, 1], Math.round output, sa === 0 copies destination bytes verbatim"
    - "Ref-mirrored async handler (referencePaintImplRef.current reassigned every render) with in-flight guard, canonical content-revision snapshot before async decode and re-validation after encode"
key-files:
  created:
    - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts
    - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
key-decisions:
  - "composeStampPixels returns Uint8Array and accepts StampPixelBuffer = Uint8Array | Uint8ClampedArray so decodedKey.rgba (Uint8Array) and renderReferenceStampPixels output (Uint8ClampedArray) both compose and the result flows into encodeWebpFrame({ rgba }) without a cast"
  - "renderReferenceStampPixels rasterizes the placed source at opacity 1 on a key-sized offscreen canvas and returns getImageData().data; the overlay opacity is applied once by composeStampPixels"
  - "selectReferencePrefilterSize returns the source size for equal/upscaled draws, otherwise halves both axes (floored at 1) while the next level still covers the draw size, and fails closed to 1x1 on any non-finite/non-positive input"
  - "The Studio handler snapshots physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId) before the async decode and re-validates keyId + the canonical revision after encode before calling upsertCachedFrame(..., keyId, canonicalContentRevision, trackId)"
  - "Paint uses the native disabled attribute with the PHOTO_REFERENCE_EMPTY_SOURCE title while there is no source or no onPaint; Cmd/Ctrl+Enter routes through the same requestPaint guard and Escape returns early unchanged"
patterns-established:
  - "Shared reference placement helper consumed by both geometry bounds and raster stamping (no formula drift)"
  - "Pure byte-buffer compositor validated before indexing so threat mitigations are unit-testable without a DOM"
  - "Ref-mirrored Studio async handler with in-flight guard and canonical content-revision CAS"
requirements-completed: [PROJ-03, PROJ-04, PROJ-05, PROJ-07, PROJ-12]
coverage:
  - id: D1
    description: "Photo Reference dialog renders a full-width Paint footer button after the actions row (lucide Stamp icon, label Paint), natively disabled with the 'No source imported' title while there is no source, fires onPaint on click and on Cmd/Ctrl+Enter only when enabled, and leaves Escape unchanged"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog Paint footer button + shortcut (66-01 D-01, D-02, D-04)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (27 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Unit tests pin DOM structure, native disabled state, title, icon, click and keydown only; the live full-width primary button appearance and the shortcut flow inside the floating dialog need live Studio UAT."
  - id: D2
    description: "resolveReferenceDrawPlacement is the single placement formula (center + scale + zoom law and rotation degrees) and transformBoundsCore derives from it, so bounds and stamp share one formula"
    requirement: PROJ-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#resolveReferenceDrawPlacement (66-01 D-11, D-13 shared placement)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceTransform.test.ts (14 tests passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "selectReferencePrefilterSize picks the halved mip for minified draws (source size for equal/upscaled, 1x1 fail-closed on invalid dims) and drawReferencePlacement/renderReferenceStampPixels draw the prefiltered source once through save/translate/rotate/drawImage/restore at key resolution"
    requirement: PROJ-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#selectReferencePrefilterSize (66-01 D-11 prefiltered downscale)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#drawReferencePlacement + renderReferenceStampPixels (66-01 D-11 shared prefiltered sampler)"
        status: pass
    human_judgment: false
  - id: D4
    description: "composeStampPixels applies the straight-alpha source-over law (alpha = source alpha x overlay opacity, transparent texels untouched, opacity 0 byte-identical, mismatched lengths throw), is deterministic and accumulates on a second application"
    requirement: PROJ-07
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#composeStampPixels (66-01 D-12, PROJ-07 straight-alpha source-over)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Studio Paint handler stamps the placed source into the current real key through the shared placement/sampler, commits via upsertCachedFrame with the canonical content revision CAS, refreshes the frame and publishes 'Painted to key'; every guard fails closed with nothing changed and repeated Paints accumulate"
    requirement: PROJ-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-01 reference Paint handler contract (D-01, D-02, D-03, D-14, PROJ-04)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts (482 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Studio tests are source contract pins (ordering, guards, canonical revision argument); the live stamped pixels, frame refresh, error capsules and repeat accumulation on a real project key need live Studio UAT."
  - id: D6
    description: "The stamp module imports no brush, tip, dab, engine deposit or tip-import module and the plan adds no dependency"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#keeps the stamp module free of brush/tip/dab/engine imports (66-01 D-16, PROJ-12)"
        status: pass
    human_judgment: false
duration: 10min
completed: 2026-12-16
status: complete
---

# Phase 66 Plan 01: Reference Placement and Paint Stamp Summary

**Tracer-first reference Paint stamp: one shared placement helper and prefiltered-downscale sampler, a pure straight-alpha source-over compositor, the Photo Reference dialog Paint button plus Cmd/Ctrl+Enter, and the Studio CAS handler writing the stamped key through upsertCachedFrame**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-16T15:54:10Z
- **Completed:** 2026-12-16T16:03:49Z
- **Tasks:** 1
- **Files modified:** 8 (2 created, 6 modified)

## Accomplishments

- `PhysicsPaintReferenceTransform.ts` exports `ReferenceDrawPlacement` and `resolveReferenceDrawPlacement(transform, sourceWidth, sourceHeight, zoom, targetWidth, targetHeight)` returning `centerX = targetWidth/2 + transform.x*zoom`, `centerY = targetHeight/2 + transform.y*zoom`, `drawWidth = sourceWidth*zoom*transform.scaleX`, `drawHeight = sourceHeight*zoom*transform.scaleY`, `rotationDegrees = transform.rotation`; `transformBoundsCore` now derives center and scaled sizes from it while `getReferenceBounds` output stays identical.
- `physicsPaintReferenceStamp.ts`: `selectReferencePrefilterSize` (halving mip, never upsizes, never below 1, 1x1 fail-closed on invalid dims), `drawReferencePlacement` (WeakMap per-source prefilter canvas cache keyed by identity + size, save/globalAlpha/globalCompositeOperation/imageSmoothing/translate/rotate/drawImage/restore), `composeStampPixels` (pure straight-alpha source-over, RangeError on invalid dims or mismatched lengths before indexing, opacity clamped to [0, 1], `sa === 0` copies destination verbatim, `Math.round` output), and `renderReferenceStampPixels` (key-sized canvas, draw at opacity 1, returns `getImageData().data`).
- `PhysicsPaintPhotoReferenceDialog.tsx` adds the optional `onPaint?: () => void` prop after `onImportSource`, a full-width `.physics-paint-photo-reference-paint` button after the actions row with the lucide `Stamp` icon (aria-hidden) and label `Paint`, native `disabled` + `PHOTO_REFERENCE_EMPTY_SOURCE` title when there is no source or no `onPaint`, and Cmd/Ctrl+Enter on the dialog root invoking the same guarded paint request while Escape keeps its early return. `physicsPaintStudio.css` adds the primary footer button style plus hover/focus-visible/disabled states.
- `PhysicsPaintStudio.tsx` adds `referencePaintInFlightRef` + `referencePaintImplRef.current = async () => { ... }` (ref-mirrored, reassigned each render) wired into the referenceDialog bundle as `onPaint: () => { void referencePaintImplRef.current(); }` with memo deps unchanged. Guards fail closed (in-flight, physical mutation lock, roto script lock/applying, cached playback, not ready, playing, missing launch/frame, absent or non-real current cell, scripted key, hidden/zero-opacity reference, missing verdict/decoded image, non-real render source, missing key bytes, null canonical revision, post-encode keyId or revision change, `upsertCachedFrame` false) with `setLastError`/`setApplyMessage`/`setApplyStatus('error')` and zero mutation. Happy path decodes the key with `decodeWebpFrame`, computes `zoom = keyWidth / projectCanvasWidth`, resolves placement via `resolveReferenceDrawPlacement`, renders source pixels at key resolution, composes at `referenceTrack.opacity`, encodes with `encodeWebpFrame`, re-validates, commits `upsertCachedFrame(payload, false, undefined, undefined, layerId, undefined, undefined, undefined, keyId, canonicalContentRevision, trackId)`, then `applyFrameModuleState(frame)` + `publishOperationResult('Painted to key')`; the in-flight flag resets in `finally`.
- Tests: 18 new stamp tests (geometry parity, prefilter, compositor laws, sampler cache/order, import hygiene), 7 new dialog tests (button placement/icon/disabled/title, click gating, Cmd/Ctrl+Enter gating, Escape unchanged), 7 new Studio contract-pin tests (handler wiring, guards, scripted-key rejection, canonical revision snapshot, ordered happy path, shared helpers + post-encode re-validation, imports); updated existing dialog props/bundle pins.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Reference placement + Paint stamp tracer** - `d35f915cf` (test)
2. **Task 1 (GREEN): Reference placement + Paint stamp tracer** - `9a1e456e4` (feat)

**Plan metadata:** final `docs(66-01)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` - prefilter size selector, prefiltered sampler with WeakMap cache, straight-alpha compositor, key-resolution rasterizer
- `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` - 18 unit tests (placement, prefilter, compositor, sampler, import hygiene)
- `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` - `ReferenceDrawPlacement`, `resolveReferenceDrawPlacement`, `transformBoundsCore` refactored onto the shared helper
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` - `onPaint` prop, Paint footer button, Cmd/Ctrl+Enter shortcut
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` - 7 new Paint button/shortcut tests + `Stamp` icon import + helpers
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - shared placement/stamp/codec imports, `referencePaint` handler, `onPaint` bundle wiring
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated referenceDialog props/bundle pins + 7 new handler contract tests
- `app/src/components/physic-paint/physicsPaintStudio.css` - `.physics-paint-photo-reference-paint` primary/disabled styles

## Decisions Made

- `composeStampPixels` returns `Uint8Array` and accepts `StampPixelBuffer = Uint8Array | Uint8ClampedArray`: `Uint8ClampedArray` is not assignable to `Uint8Array` in TypeScript, and `encodeWebpFrame` expects `rgba: Uint8Array`; the pinned Studio call `encodeWebpFrame({ rgba: stampedPixels, ... })` therefore typechecks with no cast. Byte semantics (clamped 0..255, `Math.round`) are identical.
- `renderReferenceStampPixels` draws the placed source at opacity 1 on the key-sized canvas and returns `getImageData().data`; overlay opacity is applied once in `composeStampPixels`, matching the plan's division of labor and its call order.
- `selectReferencePrefilterSize` fails closed to `{ width: 1, height: 1 }` when any of the four dimensions is non-finite or non-positive, and never halves below 1.
- The Studio handler passes the canonical revision from `physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId)` (never `getRotoPhysicalRenderSource`'s `rasterRevision` field) as `expectedContentRevision`, re-checking it together with `keyId` after the async encode before the CAS write.
- The Paint button uses only the native `disabled` attribute with the `PHOTO_REFERENCE_EMPTY_SOURCE` title; no ARIA state attribute was added and the pinned dialog word count stays green.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] composeStampPixels buffer types adjusted for TypeScript assignability**
- **Found during:** Task 1 (GREEN, typecheck)
- **Issue:** The plan's behavior text specified `composeStampPixels` returning a new `Uint8ClampedArray`, but `tsc` rejects `Uint8ClampedArray` where `Uint8Array` is expected (`encodeWebpFrame` takes `rgba: Uint8Array`), breaking the pinned Studio call `encodeWebpFrame({ rgba: stampedPixels, ... })`.
- **Fix:** `composeStampPixels` accepts `StampPixelBuffer = Uint8Array | Uint8ClampedArray` and returns `Uint8Array`; `renderReferenceStampPixels` still returns `Uint8ClampedArray` from `getImageData().data`. Identical byte values and rounding.
- **Files modified:** `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts`
- **Verification:** `tsc --noEmit` exit 0; all 18 stamp tests pass (values asserted, no constructor-identity assertion).
- **Committed in:** `9a1e456e4` (Task 1 GREEN commit)

**2. [Rule 1 - Bug] Test fake canvas readback sized at getImageData time**
- **Found during:** Task 1 (GREEN)
- **Issue:** `renderReferenceStampPixels` failed its length assertion because the test `FakeContext` allocated its `readback` buffer in the constructor, while `FakeCanvas` dimensions are set by `createCanvas` after construction (`0 x 0` -> length 0).
- **Fix:** `FakeContext.readback` is mutable, filled deterministically in `fillReadback()`, and `resizeReadback(width, height)` is called from `getImageData` before returning. All assertions unchanged.
- **Files modified:** `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts`
- **Verification:** stamp test file 18/18 pass; full three-file verify 527/527 pass.
- **Committed in:** `9a1e456e4` (Task 1 GREEN commit)

**3. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's `<verify>` command passes `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but `pnpm --filter exec` runs in `app/`, so Vitest reported "No test files found".
- **Fix:** Ran the same three files with `src/...` paths (`pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit`). No source files changed for this.
- **Verification:** 3 files / 527 tests passed; `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

---

**Total deviations:** 2 auto-fixed (2 Rule 1) + 1 invocation-path fix (Rule 3)
**Impact on plan:** Types and test fake corrected without changing behavior, assertions, or scope; the verify paths were adapted to the pnpm filter cwd.

## Issues Encountered

- RED evidence validation rejected the default/TAP-flat reporter (`invalid_record` / multiline YAML assertion diagnostics in TAP). Recorded the RED run as JUnit XML (`--reporter=junit --outputFile=.gsd/tdd-evidence/66-01/red.junit.xml`) and built `.gsd/tdd-evidence/66-01/red.json` (gitignored); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-01/red.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`, 18 tests / 3 passed / 15 failed, format junit).
- The plan's verify prefix (`app/src/...`) vs pnpm filter cwd (`app/`) — resolved by running with `src/...` paths (documented above).

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-01 mitigated (dimensions and buffer lengths validated before indexing with RangeError, opacity clamped to [0, 1], prefilter dims sanitized to positive integers, target canvas exactly key resolution clips the draw); T-66-02 mitigated (`selectReferencePrefilterSize` never upsizes and fails closed to 1x1 on invalid dims, sampler cache is a WeakMap per source identity+size, source decode rides the existing store cache); T-66-03 mitigated (live cell/render source re-read at call time, canonical `getRotoPhysicalContentRevision` snapshot before async decode and re-validation of keyId + revision after encode, CAS write through `upsertCachedFrame(..., keyId, canonicalContentRevision, trackId)`, in-flight guard reset in `finally`, every mismatch reports nothing changed); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **RED commit:** `d35f915cf` (`test(66-01): add failing tests for shared reference placement + Paint stamp`) — 18 stamp unit tests against stub seams (zeros / empty buffers) plus 7 dialog tests and 7 Studio contract pins against the unchanged source, committed before implementation.
- **GREEN commit:** `9a1e456e4` (`feat(66-01): implement shared reference placement + Paint stamp end to end`) — descends from the RED commit; vitest 3 files / 527 tests pass, `tsc --noEmit` exit 0.
- **RED evidence:** command `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts --reporter=junit --outputFile=.gsd/tdd-evidence/66-01/red.junit.xml`, exit code 1; target test `resolveReferenceDrawPlacement (66-01 D-11, D-13 shared placement) > maps the accepted transform: center + scale + zoom law and rotation degrees`; classifier verdict `RED_EVIDENCE_OK` (`target_test_failed`, 18 tests / 3 passed / 15 failed, format junit, report_errors []). Record: `.gsd/tdd-evidence/66-01/red.json` (self-ignored).
- **Semantic assessment:** the 15 stamp failures were planned assertion failures against the stub seams (`selectReferencePrefilterSize` returning `0x0`, `composeStampPixels` returning empty buffer, placement zeros, `drawReferencePlacement` no-op), not import, syntax, setup or fixture faults; the 3 passing tests were pinned constants/import hygiene. The dialog and Studio pins added in the RED commit also failed against the pre-implementation source and turned green only with the implementation.
- **REFACTOR:** none committed (not needed).
- **Tracer feedback gate:** auto flags false (`AUTO_CHAIN=false`, `AUTO_CFG=false`), `HUMAN_VERIFY_MODE=end-of-phase`, automated-only `<verify>` — re-ran the verify end to end (green), logged `⚡ Tracer verified end-to-end — expanding`, no checkpoint.

## Next Phase Readiness

- 66-02 can build the disabled matrix and visible reasons on top of the handler's fail-closed guards (`'Key image not loaded'` maps to the missing-inline-key-bytes guard) and the dialog's `paintDisabled` contract.
- 66-03 can add scripted-key rasterize-and-purge: the handler already rejects scripted keys via `resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame)) !== null` and commits through the canonical content revision (works on tracks with rail motions).
- 66-04 can migrate the ghost draw onto `resolveReferenceDrawPlacement`, `drawReferencePlacement` and `selectReferencePrefilterSize` for preview = render; the prefilter cache is per-source WeakMap keyed by identity + size.
- Verify is green: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (3 files, 527 passed), `PhysicsPaintReferenceTransform.test.ts` (14 passed), `tsc --noEmit` exit 0. Live Studio UAT pending; no blockers.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 8 created/modified files found on disk.
- Both task commits found in HEAD ancestry: `d35f915cf`, `9a1e456e4`.
