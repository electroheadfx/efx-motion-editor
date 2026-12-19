---
phase: 67-decal-relief-paper-grain
plan: 08
subsystem: watercolor-photo-record-state
tags: [watercolor, photo-placement, relief, record-state, tdd, fixtures, app]
requires:
  - 67-03
provides:
  - "AquarellePhotoPlacementInput carries a required reliefDepth: number (0..1, 1 = 100%, 0 = exact neutral, D-01); recordAquarellePhotoPlacement forwards input.reliefDepth verbatim into createPhotoEvent — no default, no clamping; reliefDepth survives restoreAquarelleRecordTimeline and remapAquarelleScriptsForRecords"
  - "Every photo-event fixture across the record-state, view and roto test files carries reliefDepth: 1, so the 67-03 required payload field type-checks and the combined 7-file suite (116 tests) is green"
affects:
  - 67-09
  - 67-10
  - 67-11
actuals:
  tokens: 2048
  tasks: 2
  commits: 3
plan_head_before: cbeb83e9422b4fb48419fa246ec55ebc98d6b2c0
plan_head_after: 80cdc1fd88c73ac973d764f5bde466e915d39ba2
tech-stack:
  added: []
  patterns:
    - "Required placement field forwarding: the new required input field is typed on the record-state interface with its 0..1 doc comment and passed verbatim into createPhotoEvent beside blendMode, leaving the payload constructor's RangeError door as the single validator"
    - "Ripple fixture sweep: existing photo-event fixtures gain the required field at value 1 (the 100% identity) without loosening or removing any pre-existing assertion"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoPick.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
key-decisions:
  - "AquarellePhotoPlacementInput.reliefDepth is required (never optional, never defaulted in recordAquarellePhotoPlacement); the boundary forwards input.reliefDepth verbatim and createPhotoEvent's finite 0..1 RangeError door stays the single validator (D-01)."
  - "reliefDepth survives the timeline restore (the event is kept whole) and the key remap (remapAquarelleScriptsForRecords spreads ...event); both paths are pinned with reliefDepth assertions at value 1."
  - "The ripple fixture sweep sets reliefDepth: 1 (100%, D-03) in each photo-event fixture without touching any existing assertion."
patterns-established:
  - "Record-state field forwarding: add the required field to AquarellePhotoPlacementInput with its range doc comment, forward it verbatim into the createPhotoEvent call beside blendMode, and pin verbatim forwarding (0.25 and 0) in the record-state test."
  - "Fixture ripple sweep: add the required field at its identity value to every createPhotoEvent / photoInput fixture in the affected test files, then run the combined suite."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "AquarellePhotoPlacementInput.reliefDepth is required and recordAquarellePhotoPlacement forwards it verbatim (0.25 -> 0.25, 0 -> 0); the recorded event keeps reliefDepth 1 across restore, remap and reopen"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts#recordAquarellePhotoPlacement > appends one photo event with the clock tick, finite order, increasing photoId, copied transform and a revision bump"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts#recordAquarellePhotoPlacement > forwards the input reliefDepth verbatim into the recorded photo event"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts#quick 261217-s2u restoreAquarelleRecordTimeline photo round-trip > keeps a photo verbatim, advances the clock to its tick and reserves its photoId"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts#quick 261217-s2u remapAquarelleScriptsForRecords photo rules > moves a mapped photo (copied transform, key unchanged) and drops an unmapped photo"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts#quick 261217-s2u reopen simulation > records a stroke + a photo, restores the saved frame timeline and keeps the photo fields"
        status: pass
    human_judgment: false
  - id: D2
    description: "The five remaining photo-event fixtures (view designation/pick/stroke-selection, placement bake, script merge) build their photo events with reliefDepth: 1 and all five files pass unchanged assertions"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts#designation signal — compare-then-write map (D-05)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts#getColourReferencePhotoEvent — the Auto-color photo source default (UAT round 2)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts#listPhotoObjectRows — timeline order rows from the record revision"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoPick.test.ts#createPhotoPickSampler — designated photo placement (quick 261217-s2u D-05/D-06)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts#quick 261217-s2u listSelectableAquarelleStrokes skips photo placements"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts#createAquarellePhotoCompositor"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts#quick 261217-s2u mergeAquarelleEventsByRecordedOrder"
        status: pass
    human_judgment: false
duration: 2 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 08: Photo ReliefDepth Record-State Forwarding and Fixture Sweep Summary

**Record state gains a required AquarellePhotoPlacementInput.reliefDepth forwarded verbatim into createPhotoEvent (no default), and every photo-event fixture across the view and roto suites carries reliefDepth 1 — combined 7-file suite 116 passed**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-19T10:35:20Z
- **Completed:** 2026-12-19T10:37:11Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- `app/src/components/physic-paint/view/aquarelleRecordState.ts`: `AquarellePhotoPlacementInput` gains a required `reliefDepth: number` with the doc comment "Per-placement relief depth, 0..1, 1 = 100%, 0 = exact neutral (phase 67 D-01)." and `recordAquarellePhotoPlacement` passes `reliefDepth: input.reliefDepth,` into `createPhotoEvent` right after `blendMode` — no default, no clamping, so the 67-03 RangeError door stays the single validator.
- `aquarelleRecordState.photoEvent.test.ts`: `photoInput` and `restoredPhoto` carry `reliefDepth: 1`, the append test asserts `first.reliefDepth` is 1, and a new forwarding row pins `reliefDepth: 0.25 -> 0.25` and `reliefDepth: 0 -> 0`.
- `aquarelleRecordState.photoRoundTrip.test.ts`: `photoInput`, `restoredPhoto`, `movedPhoto` and `droppedPhoto` fixtures carry `reliefDepth: 1`; the restore, remap and reopen simulations assert `reliefDepth` stays 1 (restore keeps the event whole; remap spreads `...event`).
- Fixture sweep (Task 2): `aquarellePhotoDesignation.test.ts` (photoInput), `aquarellePhotoPick.test.ts` (photoEvent literal), `aquarelleStrokeSelection.photo.test.ts` (photoInput), `physicsPaintPhotoPlacementBake.test.ts` (makePlacement) and `physicsPaintRotoPlayScriptController.photoMerge.test.ts` (photoEvent fixture) each add `reliefDepth: 1,` beside `blendMode: 'normal',` — every existing assertion untouched.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Pin reliefDepth forwarding on the record-state photo placement** - `b731e3333` (test)
2. **Task 1 (GREEN): Forward reliefDepth from the record-state photo placement into createPhotoEvent** - `bdcaaa560` (feat)
3. **Task 2: Sweep reliefDepth: 1 into the photo-event fixtures** - `80cdc1fd8` (test)

**Plan metadata:** final `docs(67-08)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - `AquarellePhotoPlacementInput.reliefDepth` required field (D-01 doc comment) and verbatim forwarding into `createPhotoEvent`
- `app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts` - fixture reliefDepth 1, `first.reliefDepth` assertion, verbatim forwarding test (0.25 and 0)
- `app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts` - fixtures reliefDepth 1 (photoInput, restoredPhoto, movedPhoto, droppedPhoto), restore/remap/reopen reliefDepth assertions
- `app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts` - photoInput fixture carries `reliefDepth: 1`
- `app/src/components/physic-paint/view/aquarellePhotoPick.test.ts` - photoEvent fixture carries `reliefDepth: 1`
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts` - photoInput fixture carries `reliefDepth: 1`
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts` - makePlacement fixture carries `reliefDepth: 1`
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts` - photoEvent fixture carries `reliefDepth: 1`

## Decisions Made

- `AquarellePhotoPlacementInput.reliefDepth` is required (never optional, never defaulted in `recordAquarellePhotoPlacement`); the boundary forwards `input.reliefDepth` verbatim and `createPhotoEvent`'s finite 0..1 RangeError door stays the single validator (D-01).
- `reliefDepth` survives the timeline restore (the event is kept whole) and the key remap (`remapAquarelleScriptsForRecords` spreads `...event`); both paths are pinned with reliefDepth assertions at value 1.
- The ripple fixture sweep sets `reliefDepth: 1` (100%, D-03) in each photo-event fixture without touching any existing assertion.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The task-1 RED run started from an already-red suite (21 failing before any edit) because 67-03's `createPhotoEvent` requires `reliefDepth` while the record-state fixtures and boundary lacked it — the expected ripple this plan closes. After the fixture additions the RED run collected 22 tests with 19 failures, all `RangeError: createPhotoEvent: reliefDepth must be a finite number within 0..1` raised from `recordAquarellePhotoPlacement` (the boundary not yet forwarding) — verdict `RED_EVIDENCE_OK`.
- Pre-existing out-of-scope red, untouched and assigned to 67-11: `physicsPaintRotoScriptClipboard.photo.test.ts` and `studioScriptSnapshotController.photo.test.ts` build photo events without `reliefDepth`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's record-state slice is complete: a placement input must declare its depth, the recorded photo event carries it verbatim, and it survives restore, remap, reopen and purge paths (by identity `1`, and by forwarding rows at 0.25 / 0).
- Task verify commands all exit 0: Task 1 two record-state files 22 passed; Task 2 five files 94 passed; combined 7-file run 116 passed.
- No blockers; remaining PROJ-13 slices (track + parser, store setter + fingerprint, modal Relief depth row + final two fixtures and app tsc) belong to 67-09..67-11.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `b731e3333` (`test(67-08): pin reliefDepth forwarding on the record-state photo placement`) — target `aquarelleRecordState.photoEvent.test.ts > recordAquarellePhotoPlacement > forwards the input reliefDepth verbatim into the recorded photo event` failed with `RangeError: createPhotoEvent: reliefDepth must be a finite number within 0..1` from `recordAquarellePhotoPlacement` (the boundary did not yet forward); 22 collected, 3 passed, 19 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-08/record-task1.json`, raw `.gsd/tdd-evidence/67-08/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `bdcaaa560` — descends from RED; Task 1 verify command exits 0: 22 passed.
- **Task 2:** `80cdc1fd8` — `type="auto"` (no TDD gate); Task 2 verify command exits 0: 94 passed across the five fixture files.
- **Semantic assessment:** every RED failure was the planned reliefDepth rejection against the not-yet-forwarding boundary (RangeError at createPhotoEvent from `recordAquarellePhotoPlacement`); no import, syntax, setup or load faults; no pre-existing assertion was loosened.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 8 modified files found on disk.
- All 3 task commits found in HEAD ancestry: `b731e3333`, `bdcaaa560`, `80cdc1fd8`.
