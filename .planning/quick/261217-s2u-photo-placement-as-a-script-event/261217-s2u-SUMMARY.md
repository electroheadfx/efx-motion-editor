---
phase: 261217-s2u
plan: 01
subsystem: studio-paint
tags: [photo-placement, aquarelle, script-timeline, aqtl-v8, auto-color, designation, overlay, preact-signals]
requires: []
provides:
  - AquarellePhotoEvent payload kind (leaf photoEvent.ts) + union order + payload codec arms + adapter guards
  - AquarelleBakeOptions.compositePhotoPlacements host hook + physicsPaintPhotoPlacementBake compositor (Phase-66 stamp law under the sheet)
  - record-state photo placement API + photo arms across timeline walks (reorder, visibility, selection, clipboard, duplicate, library, schema, snapshot, round-trip)
  - AQTL binary v8 tag 3 + JSON + studio snapshot / Roto schema / fallback merge / carrier round-trips
  - Studio Reference Paint append path (no purge; durable base pinned; rollback on failed apply) + photo-frame onSheet skip
  - aquarellePhotoDesignation per-key designation signal map + frame-scoped resolution + listPhotoObjectRows
  - designated Auto-color photo source (placementFromTransform + D-06 fallback chain) + scriptPhotoPlaceholder overlay + strokes-list photo row + reference-modal details list + delete handler
affects: [studio-paint, studio-color-palette, aquarelle-script-timeline, aquarelle-record-state, aquarelle-photo-reference, strokes-list, reference-modal]
actuals:
  tokens: 102234
  tasks: 3
  commits: 3
plan_head_before: 302dc9204188c06ea1f1ff52c95225424403b120
plan_head_after: 97f5253b737766bc7cc390bcb711aea3237e0c3c
tech-stack:
  added: []
  patterns:
    - "photo placement is a payload event in the ONE timeline union (tick + recordedOrder), appended by Reference Paint — no purge"
    - "host-composited photo under the white-matted sheet transmittance; Phase-66 stamp law reused verbatim"
    - "in-memory compare-then-write designation signal map (keyId → photoId), frame-scoped resolution"
    - "per-key raster purge removes photo events; AQTL binary v8 tag 3 with v3..v7 still read"
key-files:
  created:
    - packages/efx-watercolor/src/payload/photoEvent.ts
    - packages/efx-watercolor/src/payload/photoEvent.test.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoDesignation.ts
    - app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts
    - app/src/components/physic-paint/engine/scriptPhotoPlaceholder.ts
    - app/src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.photo.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
    - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts
  modified:
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/payload/dryEvent.ts
    - packages/efx-watercolor/src/payload/index.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - app/src/stores/physicPaintStore.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/performance/moveProvenanceCapture.ts
    - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/aquarellePhotoPick.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
key-decisions:
  - "D-01 Event model & ordering — photo placement is a new payload event kind in the ONE timeline union, ordered by (tick, recordedOrder), round-tripping the one AQTL payload codec (not a separate per-key placement list)"
  - "D-02 Append, no purge — Reference Paint no longer clears the key's script; the D-08 purge is retired; re-render reproduces strokes + photo together"
  - "D-03 Missing source at re-render — skip the photo placement and still render the strokes; no crash"
  - "D-04 Payload = sourceRef + PhotoReferenceTransform + opacity + projectWidth; source resolved at bake time and stamped at key resolution"
  - "D-05 Reference designation per key — keyId → photoId signal map (in-memory); the strokes list designates the key's photo event"
  - "D-06 Deletion fallback — a deleted/missing designated object falls back to the document Photo Reference, then the visible Background"
  - "D-07 Migration — leave opaque: no retrofit; Phase-66 cache-only keys keep their cached raster photo"
  - "Discretion: AquarellePhotoEvent leaf module; compositePhotoPlacements host hook; photo under sheet via combinePhotoUnderSheetPixels; placeholder colours #ffffff / designated #38bdf8 / dark under-stroke #111111; native <details> 'Colour reference' list with 'Document photo (default)'; AQTL tag 3, SCRIPT_TIMELINE_BINARY_VERSION 8 (v3..v7 still read)"
requirements-completed: [s2u-01, s2u-02, s2u-03, s2u-04, s2u-05, s2u-06, s2u-07, s2u-08]
duration: 39min
completed: 2026-12-17
status: complete
---

# Quick 261217-s2u: Photo placement as a script event — Summary

**Photo Reference Paint records an `AquarellePhotoEvent` in the one aquarelle script timeline (append, no purge), re-rendered through the unchanged Phase-66 stamp law — with a canvas wireframe placeholder, a strokes-list photo row, a per-key Auto-color designation (placement-aware sampler), a reference-modal "Colour reference" list, and a delete handler**

## Performance

- **Duration:** 39min
- **Started:** 2026-12-17T19:52:06Z
- **Completed:** 2026-12-17T20:31:27Z
- **Tasks:** 3
- **Files modified:** 61 (18 created, 43 modified across the plan range)

## Accomplishments

- **Task 1 (tracer) — payload event, bake compositor, Reference Paint append:**
  - `packages/efx-watercolor/src/payload/photoEvent.ts`: `AquarellePhotoEvent` (`kind: 'photo'`, tick, recordedOrder, photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth), `createPhotoEvent` RangeError doors, `isAquarellePhotoEvent`, shape guard; union/order (`payloadEventOrderKey` / `comparePayloadEvents`) and payload codec arms (`AQUARELLE_SCHEMA_VERSION` stays 1); adapter guards.
  - Bake seam `AquarelleBakeOptions.compositePhotoPlacements` awaited after `poseFrame` and before the encoder; app compositor `physicsPaintPhotoPlacementBake.ts` reuses the Phase-66 stamp law verbatim (`resolveReferenceDrawPlacement` → `renderReferenceStampPixels` → `composeStampPixels`) with `combinePhotoUnderSheetPixels` (photo under the white-matted sheet) so a stroke over the photo still picks it up.
  - `getReferenceSourceBytes` in `physicPaintStore`; record-state photo API (`recordAquarellePhotoPlacement`, `getAquarellePhotoEventsForFrame`, `removeAquarellePhotoPlacement`, `restoreAquarellePhotoPlacement`, purge arm, `aquarelleStrokesRevision`).
  - AQTL binary v8 tag 3 (`SCRIPT_TIMELINE_BINARY_VERSION = 8`, read set `[3,4,5,6,7,8]`) + JSON event validate branch.
  - Studio `referencePaintImplRef`: ensure durable base → `recordAquarellePhotoPlacement` → `applyAquarelleTimeline` (rollback `removeAquarellePhotoPlacement` on failure); no purge, no direct stamp; `onSheet` skips live sheet adoption on photo frames (pickup parity).
  - Key photo-event arm; `physicsPaintReferenceStampContract` pins; photo bake tests (package + controller).
- **Task 2 — round-trips and carriers:**
  - Studio snapshot controller (prune/restore), Roto script schema, play-script controller fallback merge, clipboard, duplicate script, library, move provenance, stroke selection; record-state reopen/reorder/visibility/appearance tests updated for the photo kind; photo round-trip tests.
- **Task 3 — designation, sampler, overlay, list row, modal list, delete + raster:**
  - `aquarellePhotoDesignation.ts`: compare-then-write signal map `keyId → photoId`, `designateAquarellePhoto`, `clearAquarellePhotoDesignation`, `getDesignatedAquarellePhotoEvent`, `listPhotoObjectRows` (timeline order, `Photo ${photoId}`, `opacityPercent`, designated flag); `PhotoObjectRow` declared once and re-exported from `strokeSettingsModel.ts`.
  - `aquarellePhotoPick.ts`: `placementFromTransform` shared; designated photo sampled first at its placement (position / dimension / rotation, full strength), D-06 fallback to the document Photo Reference then the visible Background; eyedropper sampler unchanged.
  - `scriptPhotoPlaceholder.ts`: rotated corners + diagonal geometry + three colours; `ScriptStrokeOverlay.tsx` renders one `photo-placement-placeholder` group per resolvable photo event after the stroke groups (missing source skipped, zoom guarded, `physicPaintVersion` re-read).
  - Strokes list: one `stroke-settings-photo-row-<photoId>` row per photo object with lucide `Image` icon, title, opacity, `aria-pressed` designated state, designate-on-click (designated row click releases with `null`), trash button `aria-label="Delete photo placement"` natively disabled when `deletePhotoObject` is absent.
  - Reference modal: native `<details class="physics-paint-photo-reference-refs">` `<summary>Colour reference</summary>` listing one row per photo object (`photo-reference-ref-<photoId>`) plus `photo-reference-ref-default` "Document photo (default)"; delete trash natively disabled when the callback is absent; absent props → today's tree.
  - Studio: `buildAquarellePickSource` passes `designatedPhoto` only to the Auto-color `photoSourceSampler`; `handleDesignatePhotoObject`; `handleDeletePhotoPlacement` (refusal guards in order, ensure base, frame re-check, remove, clear designation, reset sheet, re-apply, restore on failure); stroked-settings bundle + reference memo props and deps; rasterized key lists no photo row (purge test).

## Task Commits

Each task was committed atomically:

1. **Task 1: Photo placement payload event, bake compositor and Reference Paint append (tracer)** - `9b726c806` (feat)
2. **Task 2: Photo placement round-trip through snapshot, schema, fallback merge and carriers** - `f6c6abf02` (feat)
3. **Task 3: Designation, Auto-color sampler, wireframe overlay, list row, modal list, delete + raster** - `97f5253b7` (feat)

**Plan metadata:** docs commit handled by the orchestrator (Step 8) — SUMMARY/STATE not committed here.

## Files Created/Modified

- `packages/efx-watercolor/src/payload/photoEvent.ts` (new) — `AquarellePhotoEvent`, shape guard, `createPhotoEvent`, `isAquarellePhotoEvent`, clone/order helpers
- `packages/efx-watercolor/src/payload/{codec,dryEvent,index}.ts` — payload codec photo arms, union/order, exports
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` — `compositePhotoPlacements` host hook
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — photo guard arm
- `app/src/stores/physicPaintStore.ts` — `getReferenceSourceBytes`
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` (new) — `createAquarellePhotoCompositor`, photo-under-sheet combine
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — photo record API, purge arm, revision
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — compositor wiring (both bake paths)
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` — AQTL v8 tag 3 + JSON branch
- `app/src/components/physic-paint/performance/moveProvenanceCapture.ts`, `roto/physicsPaintRotoScriptClipboard.ts`, `roto/physicsPaintRotoDuplicateScript.ts`, `roto/physicsPaintRotoScriptLibrary.ts`, `roto/physicsPaintRotoScriptSchema.ts`, `snapshot/studioScriptSnapshotController.ts`, `view/aquarelleStrokeSelection.ts` — photo-event carriers / round-trips
- `app/src/components/physic-paint/view/aquarellePhotoDesignation.ts` (new) — designation signal map, resolution, list rows
- `app/src/components/physic-paint/view/aquarellePhotoPick.ts` — `placementFromTransform`, designated sampler + fallback chain
- `app/src/components/physic-paint/engine/scriptPhotoPlaceholder.ts` (new) — geometry + colours
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` — placeholder groups after strokes
- `app/src/components/physic-paint/view/strokeSettingsModel.ts` — `PhotoObjectRow` re-export + three optional bundle members
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` — photo rows in the List tab
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` — "Colour reference" `<details>` list
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — sampler wiring, designate/delete handlers, memo props/deps, imports
- Tests: `photoEvent.test.ts`, `aquarelleBake.photoEvent.test.ts`, `physicsPaintPhotoPlacementBake.test.ts`, `physicsPaintRotoPlayScriptController.photoBake.test.ts`, `.photoMerge.test.ts`, `scriptTimelineCodec.photo.test.ts`, `aquarelleRecordState.photoEvent.test.ts`, `.photoRoundTrip.test.ts`, `physicsPaintRotoScriptClipboard.photo.test.ts`, `physicsPaintRotoScriptSchema.photo.test.ts`, `studioScriptSnapshotController.photo.test.ts`, `aquarelleStrokeSelection.photo.test.ts`, `aquarellePhotoDesignation.test.ts`, `aquarellePhotoPick.test.ts`, `scriptPhotoPlaceholder.test.ts`, `strokeSettingsModel.photo.test.ts`, plus additions to `PhysicsPaintStrokeSettingsDialog.test.ts`, `PhysicsPaintPhotoReferenceDialog.test.ts`, `PhysicsPaintStudio.test.ts`

## Decisions Made

Locked decisions (verbatim from CONTEXT, all implemented):

- **D-01** Event model & ordering — photo placement is a timeline event by tick in the ONE payload union + codec.
- **D-02** Append, no purge — Reference Paint appends the placement event; the D-08 script purge is retired.
- **D-03** Missing source at re-render — skip the placement and still render the strokes.
- **D-04** Payload carries sourceRef + `PhotoReferenceTransform` + opacity (+ `projectWidth`); source resolved at bake time at key resolution.
- **D-05** Reference designation is per key (`keyId → photoId` signal map, in-memory).
- **D-06** Deletion fallback — document Photo Reference, then visible Background.
- **D-07** Leave opaque — no retrofit of Phase-66 cache-only keys.

Discretion picks documented in the plan: `AquarellePhotoEvent` leaf module + field names; `compositePhotoPlacements` host hook; photo-under-sheet combine (`combinePhotoUnderSheetPixels`); placeholder colours `#ffffff` / `#38bdf8` / `#111111`; native `<details>` "Colour reference" + "Document photo (default)" row; AQTL tag 3 + binary version 8 (v3..v7 still read, payload schema stays 1); `onSheet` skips live sheet adoption on photo frames; placeholder group `pointerEvents: 'none'`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Existing source-pin tests updated for the plan's behavior changes**
- **Found during:** Task 1/2 targeted gates and the Task 3 full-gate run
- **Issue:** pre-existing pins encoded the pre-photo shapes/counts:
  - `PhysicsPaintStudio.test.ts` — dialog props interface literal + destructure + reference-dialog memo pins lacked the new optional props; durable-base ensure count pin 12→14 (Reference Paint append + photo-placement delete; `handleDeletePhotoPlacement` added to the handler loop array); `buildRotoScriptApplyRefusalMessage` count 17→18 (eighteenth site in `handleDeletePhotoPlacement`).
  - `aquarelleLayerContract.test.ts` — the `onSheet` pin pinned the old direct call; now pins the photo-frame guard `if (!events.some(isAquarellePhotoEvent)) aquarelleAdoptSheetRef.current?.(target.appFrame, sheet);`.
  - `aquarelleLiftEraseContract.test.ts` — durable-base `delete(` count 3→2 (the scripted reference-paint purge delete site is retired by D-02; the two pre-existing clears remain).
  - `studioScriptSnapshotCodec.test.ts` — AQTL version pin follows the v8 bump: current body is v8 (patching to 8 is a no-op; v7 still reads); the future-body corruption probe moves from 8 to 9.
  - `aquarelleTextureParity.test.ts`, `scriptTimelineCodec.test.ts`, `physicsPaintReferenceStampContract.test.ts`, `physicsPaintRotoScriptClipboard.test.ts`, `physicsPaintRotoScriptLibrary.test.ts`, and the record-state reopen/reorder/visibility/appearance + stroke-selection tests were updated alongside the Task 1/2 photo arms where they pinned the pre-photo union/counts.
- **Fix:** pins updated to the new behavior; no production logic changed for the fix.
- **Files modified:** the test files listed above.
- **Verification:** targeted Task 3 suite 702 passed; full app suite 10909 passed + 1 pre-existing failure (below); typecheck clean.
- **Committed in:** Task 1/2 commits and `97f5253b7` (Task 3 commit).

**2. [Rule 1 - Bug] Task 3 test harness fixture gaps fixed while writing the tests**
- **Found during:** Task 3 targeted test runs
- **Issue:** the new strokes-settings photo-row tests rendered nothing because the file's top-level `beforeEach` resets select mode and the dialog's `surfaceActive` gate reads `scriptSelectMode.value`; `aquarellePhotoPick.test.ts`'s `docWith` fixture lacked `background.transform` (read by the background placement).
- **Fix:** describe-level `beforeEach(() => { setAquarelleSelectMode(true); })` in the new photo-row describe; `background.transform` added to the fixture.
- **Files modified:** `PhysicsPaintStrokeSettingsDialog.test.ts`, `aquarellePhotoPick.test.ts`.
- **Verification:** targeted suite 702 passed.
- **Committed in:** `97f5253b7` (Task 3 commit).

---

**Total deviations:** 2 auto-fixed (2 Rule 1). No scope creep: production code follows the plan exactly; the pin updates record the planned behavior changes (D-02, onSheet skip, v8 bump, new props).

## Issues Encountered

- **Pre-existing full-suite failure (out of scope, not fixed):** `src/lib/projectIoFailureDialog.test.ts` → `src/main.tsx carries one dialog site per console.error site` — `expected 4 to be 3`. Caused by pre-plan commit `30b5237c4` (`fix(261217-lze)`) which added a `console.error` at `app/src/main.tsx:112` without a matching failure-surface call or pin update. `30b5237c4` is an ancestor of the ledger base `302dc9204188c06ea1f1ff52c95225424403b120`; `main.tsx` and the test were untouched by this plan. Logged to `deferred-items.md` in this directory.
- Watercolor package `dist/` was rebuilt locally (uncommitted, gitignored) after Task 1's engine-source edits; the full watercolor suite and the app photo tests both pass against it.

## Count-pin baselines (after implementation)

| Pin | Baseline | Observed |
|-----|----------|----------|
| `AQUARELLE_SCHEMA_VERSION = 1` in codec.ts | [HEAD=1 EXPECT==1] | 1 |
| `SCRIPT_TIMELINE_BINARY_VERSION = 8` in scriptTimelineCodec.ts | [HEAD=0 EXPECT==1] | 1 |
| `new Set([3, 4, 5, 6, 7, 8])` read versions in scriptTimelineCodec.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function createPhotoEvent(` in photoEvent.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function isAquarellePhotoEvent(` in photoEvent.ts | [HEAD=0 EXPECT==1] | 1 |
| `compositePhotoPlacements` in aquarelleBake.ts | [HEAD=0 EXPECT>=4] | 5 |
| `compositePhotoPlacements: createAquarellePhotoCompositor(` in physicsPaintRotoPlayScriptController.ts | [HEAD=0 EXPECT==2] | 2 |
| `getReferenceSourceBytes` in physicPaintStore.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function recordAquarellePhotoPlacement(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function getAquarellePhotoEventsForFrame(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function removeAquarellePhotoPlacement(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `export function restoreAquarellePhotoPlacement(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `recordAquarellePhotoPlacement(` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `removeAquarellePhotoPlacement(photoEvent.photoId)` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `ensureAquarelleDurableBaseRef.current(frame);` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `ensureAquarelleDurableBaseRef.current(playFrame);` in PhysicsPaintStudio.tsx | [HEAD=11 EXPECT>=12] | 12 |
| `resolveReferenceDrawPlacement` in PhysicsPaintStudio.tsx | [HEAD=1 EXPECT==0] | 0 |
| `getDesignatedAquarellePhotoEvent(` in aquarellePhotoDesignation.ts | [HEAD=0 EXPECT==1] | 1 |
| `listPhotoObjectRows(` in aquarellePhotoDesignation.ts | [HEAD=0 EXPECT==1] | 1 |
| `data-testid="photo-placement-placeholder"` in ScriptStrokeOverlay.tsx | [HEAD=0 EXPECT==1] | 1 |
| `photoPlaceholderGeometry(` in scriptPhotoPlaceholder.ts | [HEAD=0 EXPECT==1] | 1 |
| `stroke-settings-photo-row-` in PhysicsPaintStrokeSettingsDialog.tsx | [HEAD=0 EXPECT==1] | 1 |
| `aquarelleDurableBaseByKeyRef.current.set(` / `.delete(` in PhysicsPaintStudio.tsx | 10 / 2 (was 10 / 3) | 10 / 2 |
| `buildRotoScriptApplyRefusalMessage` mentions in PhysicsPaintStudio.tsx | 18 (one import + seventeen sites) | 18 |

## Gates Run

| Gate | Result |
|------|--------|
| Task 1: watercolor `photoEvent.test.ts`, `aquarelleBake.photoEvent.test.ts`, `engineAdapter.test.ts` + app photo bake/record/codec/stamp/Studio tests + typecheck | pass (recorded in Task 1 commit) |
| Task 2: snapshot / schema / photoMerge / photoRoundTrip / clipboard / selection photo tests + typecheck | pass (recorded in Task 2 commit) |
| Task 3 targeted: `vitest run aquarellePhotoDesignation.test.ts aquarellePhotoPick.test.ts scriptPhotoPlaceholder.test.ts strokeSettingsModel.photo.test.ts PhysicsPaintStrokeSettingsDialog.test.ts PhysicsPaintPhotoReferenceDialog.test.ts PhysicsPaintStudio.test.ts` + `typecheck` | 7 files, 702 passed; tsc clean |
| Task 3 full app: `pnpm --filter efx-motion-editor exec vitest run` | 512 passed \| 2 skipped (515 files); 10909 passed \| 1 failed \| 1 skipped \| 96 todo — the 1 failure is the pre-existing `projectIoFailureDialog.test.ts` (see Issues) |
| Task 3 full watercolor: `pnpm --filter @efxlab/efx-watercolor exec vitest run` | 61 files, 1521 passed \| 8 skipped |
| Task 3 typecheck: `pnpm --filter efx-motion-editor run typecheck` | exit 0 (tsc --noEmit) |

## Live UAT (APPROVED 2026-12-18 — artist's live pass, after follow-up rounds)

| # | Acceptance item (user-side live UAT) | Status |
|---|---|---|
| 1 | Paint a photo on a key → the photo is on the key; re-render / change a brush parameter / modify a stroke → the photo stays | APPROVED |
| 2 | The photo placement shows in the strokes list with its icon, and on canvas as a wireframe rectangle with a diagonal bar | APPROVED |
| 3 | Designate the photo object in the list → Auto-color `photo` mode samples that image at its placement (position, dimension, rotation) | APPROVED |
| 4 | The reference modal's collapsible list selects the colour reference | APPROVED |
| 5 | Delete the photo object from the list → a re-render runs without the image; a rasterized key exposes nothing to delete | APPROVED |
| 6 | Raster (rasterize all) → the photo is projected into the cache and the object disappears, like strokes | APPROVED |
| 7 | Save + reopen → the photo placement is kept and renders the same | APPROVED |
| 8 | Painting a stroke over the photo still shows the photo underneath (Phase-66 pickup holds) | APPROVED |

Artist approved live UAT 2026-12-18.

## UAT follow-up fixes (2026-12-18, same quick)

- **Photo placement is the base under the sheet — the dab replaces it by coverage** (`b9f417cda`): the bake combined the photo under the sheet by pigment alpha and the commit used a photo-under-sheet blend — painting on a photo frame fused the photo into every dab ("premultiplied all my paint on photo"). One law everywhere: `t' = t_sheet x t_stamp^(1 − cover)` in linear light — `combinePhotoByCoveragePixels` in the bake from the engine's coverage raster (`EngineAdapter.captureCoverageFrame` → `aquarelleBake` `captureFrameWithCoverage`), the commit stays plain `coverage-composite`. Posed frames / adapters without the seam fall back to the pigment-alpha combine.
- **Auto-color photo source follows the chosen placement** (`ec1739773`): `getColourReferencePhotoEvent` (explicit designation → frame's first placement → document Photo Reference; the modal's "Document photo" row designates the document photo explicitly via `DOCUMENT_PHOTO_DESIGNATION = 0`), the picker fails closed outside the chosen placement, a no-photo cell answers from the visible composite (the canvas law), and `buildAquarellePickSource` deps include `projectCanvasWidth/Height` (stale 1000×650 defaults shifted the photo mapping). Colour reference list styling.
- **Relief hue tint scales the whole transmittance** (`47ee6799f`): the Q2b form kept the darkest channel fixed, so muted photo browns/greys barely shaded; the study's whole-colour law (`hueSh` over the whole `tSrgb`, crests plain `sh = shade`) lands in surface mode 4 too (the arm now expresses the shaded transmittance as straight alpha, identical to mode 2's cached sheet).

## Self-Check: PASSED

- Files exist: `aquarellePhotoDesignation.ts`, `aquarellePhotoDesignation.test.ts`, `scriptPhotoPlaceholder.ts`, `scriptPhotoPlaceholder.test.ts`, `strokeSettingsModel.photo.test.ts`, `aquarellePhotoDesignation.ts`, `photoEvent.ts`, `physicsPaintPhotoPlacementBake.ts` — verified below.
- Commits exist and are ancestors of HEAD: `9b726c806`, `f6c6abf02`, `97f5253b7` — verified below.
- Plan commits measured from ledger: `plan_head_before=302dc9204188c06ea1f1ff52c95225424403b120`, `plan_head_after=97f5253b737766bc7cc390bcb711aea3237e0c3c`, `commits=3`.
