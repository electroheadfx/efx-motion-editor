---
phase: 67-decal-relief-paper-grain
plan: 09
subsystem: efx-paint-document-photo-track
tags: [efx-paint, photo-placement, relief, document-parser, tdd, fixtures, app]
requires:
  - 67-03
provides:
  - "PhotoReferenceTrack carries a readonly reliefDepth: number display-preference field after blendMode (0..1, 1 = 100%, 0 = exact neutral, D-01/D-02); the interface doc comment lists reliefDepth among the display-preference fields"
  - "parsePhotoReferenceTrack allow-lists reliefDepth, defaults only a missing value to 1 (legacy document JSON), rejects a non-number/non-finite/out-of-range value with the exact message 'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.' and returns it on the frozen track"
  - "Four typed PhotoReferenceTrack literal fixtures (document, store, package) carry reliefDepth: 1, leaving every existing assertion unchanged"
affects:
  - 67-10
  - 67-11
actuals:
  tokens: 2531
  tasks: 2
  commits: 3
plan_head_before: 78ea64a66eec89b21aee984a470f1d5aa8fb900f
plan_head_after: 010037a5445aeba13e02da13550585579849f8c2
tech-stack:
  added: []
  patterns:
    - "Fail-closed numeric display field: allowlist key + missing-only default (undefined -> 1, never present-but-invalid) + exact finite 0..1 throw message + frozen return, mirroring the blendMode legacy-default precedent"
    - "Track-literal fixture sweep: the required field is added at its identity value (reliefDepth: 1) beside blendMode without loosening or removing any pre-existing assertion"
key-files:
  created: []
  modified:
    - app/src/efx-paint/document/efxPaintDocument.ts
    - app/src/efx-paint/document/efxPaintDocumentParsers.ts
    - app/src/efx-paint/document/efxPaintDocumentParsers.test.ts
    - app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts
    - app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts
    - app/src/stores/efxPaintStore.test.ts
    - app/src/stores/projectStore.test.ts
    - app/src/testUtils/packageFixture.ts
key-decisions:
  - "PhotoReferenceTrack.reliefDepth is a readonly display-preference field after blendMode with the D-01 doc comment (0..1, 1 = 100%, 0 = exact neutral); the interface doc comment's display-preference field list gains reliefDepth."
  - "parsePhotoReferenceTrack adds reliefDepth to PHOTO_REFERENCE_KEYS, defaults only a MISSING field (undefined) to 1 (legacy JSON, D-02), and rejects any non-number/non-finite/out-of-range value fail-closed with the exact message 'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.'."
  - "The unknown-members message now ends '..., transformLocked, blendMode, reliefDepth.'; no existing pin was loosened — the reorder, unknown-members and reveal literals were extended with reliefDepth."
  - "Four typed PhotoReferenceTrack literal fixtures carry reliefDepth: 1 (the 100% identity) with every existing assertion unchanged."
patterns-established:
  - "Allowlisted 0..1 numeric display field: default only when undefined (legacy JSON) and throw the exact message for a present-but-invalid value before building the frozen track."
  - "Ripple literal sweep: add the required field at value 1 beside blendMode in every typed PhotoReferenceTrack literal, then run the combined suite including the package round-trip consumer."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "PhotoReferenceTrack declares reliefDepth and parsePhotoReferenceTrack allow-lists it, defaults a missing reliefDepth to 1, parses 0/0.5/1 through, rejects -0.1/1.1/NaN with the exact message, and returns it on the frozen track"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts#PhotoReferenceTrack edge cases > defaults a missing reliefDepth to 1 (legacy document JSON)"
        status: pass
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts#PhotoReferenceTrack edge cases > parses valid reliefDepth values 0 / 0.5 / 1 through"
        status: pass
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts#PhotoReferenceTrack edge cases > rejects an invalid reliefDepth with the exact message"
        status: pass
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts#PhotoReferenceTrack edge cases > lists blendMode among the expected keys in the unknown-members error"
        status: pass
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts#PhotoReferenceTrack round-trip, encoder, and fail-closed parse > round-trips a valid PhotoReferenceTrack through serialize/parse (REF-05)"
        status: pass
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts#mode-free PhotoReferenceTrack round-trip (52-02, D-15 / RVL-06) > parses a mode-free PhotoReferenceTrack and round-trips byte-identically (RVL-06)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The four typed PhotoReferenceTrack literal fixtures (document, store, package) carry reliefDepth: 1 and the four listed test files (including the package round-trip consumer of packageFixture) pass with every existing assertion unchanged"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts#background transform — persistence rotation (260922-rd4 Task 1 RED) > (ph1) photo control — the photo setter still writes its transform and the sync fingerprint still rotates on a photo display change"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.test.ts#serializeRuntimeIntoDocument media projection (52.2-06 Task 2) > copies both sourceFrameRefs arrays verbatim for a layer carrying a loop clip and a photo reference (D-06 Law-1)"
        status: pass
      - kind: unit
        ref: "app/src/stores/projectStore.test.ts#65-06 decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15) > disk-reference reopen: manifest decal_sets carry byte-equal absolute paths and no image bytes, and the restored reference resolves from the manifest alone"
        status: pass
      - kind: unit
        ref: "app/src/lib/efxPaintPackageRoundTrip.test.ts#efxPaintPackageRoundTrip: the on-disk package contract (52.2-09, D-05/D-06/D-07) > reopens a saved package from its manifest index — both layers, references intact, no bytes"
        status: pass
      - kind: unit
        ref: "app/src/lib/efxPaintPackageRoundTrip.test.ts#efxPaintPackageRoundTrip: the on-disk package contract (52.2-09, D-05/D-06/D-07) > D-06 Law-1 identity: the loop clip and the photo reference keep their sourceFrameRefs element-for-element, and every id resolves in the images index"
        status: pass
    human_judgment: false
duration: 1 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 09: PhotoReferenceTrack reliefDepth and Parser Summary

**PhotoReferenceTrack gains a persisted reliefDepth (0..1) display preference with a fail-closed parser (missing → 1, invalid → exact throw) and four typed track literals swept to reliefDepth: 1**

## Performance

- **Duration:** 1 min
- **Started:** 2026-12-19T10:39:50Z
- **Completed:** 2026-12-19T10:40:48Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- `app/src/efx-paint/document/efxPaintDocument.ts`: `PhotoReferenceTrack` gains `readonly reliefDepth: number;` after `blendMode` with the Phase 67 PROJ-13 D-01/D-02 doc comment (0..1, 1 = 100%, 0 = exact neutral); the interface doc comment's display-preference field list now reads `(visibleInStudio, opacity, transform, transformLocked, blendMode, reliefDepth)`.
- `app/src/efx-paint/document/efxPaintDocumentParsers.ts`: `PHOTO_REFERENCE_KEYS` adds `'reliefDepth'`; the unknown-members message ends `..., transformLocked, blendMode, reliefDepth.`; `const reliefDepth = value.reliefDepth === undefined ? 1 : value.reliefDepth;` defaults only a missing field (legacy document JSON) to 1 and a non-number/non-finite/out-of-range value throws `'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.'`; the frozen return carries `reliefDepth`.
- `efxPaintDocumentParsers.test.ts`: `validPhotoReferenceTrack` carries `reliefDepth: 1`, `MutablePhotoReferenceTrack` gains `reliefDepth?: number`, the reorder literal adds `reliefDepth: track.reliefDepth`, the unknown-members literal expects the extended message, and three new `PhotoReferenceTrack edge cases` rows pin missing → 1, 0 / 0.5 / 1 pass-through, and -0.1 / 1.1 / NaN rejection with the exact message.
- `efxPaintDocumentParsers.reveal.test.ts`: `modeFreePhotoReferenceTrack` carries `reliefDepth: 1` (its round-trip `toEqual` stays intact).
- Fixture sweep (Task 2): the typed `PhotoReferenceTrack` literals in `efxPaintBackgroundTransform.test.ts` (withPhotoTransform), `efxPaintStore.test.ts` (photoReference), `projectStore.test.ts` (referenceDocument.photoReference) and `packageFixture.ts` (photoReference) each add `reliefDepth: 1,` beside `blendMode` — every existing assertion unchanged.
- Verify: Task 1 two parser files 55 passed (55); Task 2 four files 128 passed | 9 todo (137).

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Pin reliefDepth on the PhotoReferenceTrack parser** - `efbfce070` (test)
2. **Task 1 (GREEN): Add reliefDepth to PhotoReferenceTrack and its fail-closed parser** - `789a56567` (feat)
3. **Task 2: Sweep reliefDepth: 1 into the typed PhotoReferenceTrack fixtures** - `010037a54` (test)

**Plan metadata:** final `docs(67-09)` commit.

## Files Created/Modified

- `app/src/efx-paint/document/efxPaintDocument.ts` - `PhotoReferenceTrack.reliefDepth` readonly display-preference field (D-01 doc comment) + interface display-preference field list
- `app/src/efx-paint/document/efxPaintDocumentParsers.ts` - reliefDepth allowlist key, missing-only default 1, exact fail-closed message, frozen return
- `app/src/efx-paint/document/efxPaintDocumentParsers.test.ts` - fixture reliefDepth 1, `MutablePhotoReferenceTrack.reliefDepth?`, reorder literal, unknown-members message, default/valid/exact-message rows
- `app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts` - `modeFreePhotoReferenceTrack` carries `reliefDepth: 1`
- `app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts` - withPhotoTransform literal carries `reliefDepth: 1`
- `app/src/stores/efxPaintStore.test.ts` - photoReference literal carries `reliefDepth: 1`
- `app/src/stores/projectStore.test.ts` - referenceDocument.photoReference literal carries `reliefDepth: 1`
- `app/src/testUtils/packageFixture.ts` - photoReference literal carries `reliefDepth: 1`

## Decisions Made

- `PhotoReferenceTrack.reliefDepth` is a readonly display-preference field after `blendMode` with the D-01 doc comment (0..1, 1 = 100%, 0 = exact neutral); the interface doc comment's display-preference field list gains `reliefDepth`.
- `parsePhotoReferenceTrack` adds `reliefDepth` to `PHOTO_REFERENCE_KEYS`, defaults only a MISSING field (`undefined`) to 1 (legacy JSON, D-02), and rejects any non-number/non-finite/out-of-range value fail-closed with the exact message `'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.'`.
- The unknown-members message now ends `..., transformLocked, blendMode, reliefDepth.`; no existing pin was loosened — the reorder, unknown-members and reveal literals were extended with `reliefDepth`.
- Four typed `PhotoReferenceTrack` literal fixtures carry `reliefDepth: 1` (the 100% identity) with every existing assertion unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Out-of-scope ripple found by a post-task sanity check, left untouched and logged to `deferred-items.md`: `app/src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts` (`photo reference track survives serialize → parse → hydrate with all six fields intact and idempotent`) now fails `expect(parsed.photoReference).toEqual(preSave)` because the parser returns `reliefDepth: 1` while the store's `setPhotoReferenceSource` frozen `newTrack` literal in `app/src/stores/efxPaintStore.ts` does not carry `reliefDepth` yet. 67-10 Task 1 owns that literal (`reliefDepth: 1`); the test goes green once it lands.
- Per the plan note, the whole-app `tsc --noEmit` was not run: the required `reliefDepth` field ripple is closed in 67-11.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's document/parser slice is complete: `PhotoReferenceTrack.reliefDepth` is the persisted field 67-10's store setter + canonical display fingerprint and 67-11's modal Relief depth row edit; the parser round-trips it and defaults legacy document JSON to 1 (100%).
- Task verify commands exit 0: Task 1 two files 55 passed; Task 2 four files 128 passed | 9 todo (137).
- Known out-of-scope red until 67-10 lands: `app/src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts` (store newTrack literal lacks reliefDepth) — see `deferred-items.md`.
- No blockers; remaining PROJ-13 slices belong to 67-10 (store setter + fingerprint + remaining track literals) and 67-11 (modal row + Studio wiring + app tsc gate).

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `efbfce070` (`test(67-09): pin reliefDepth on the PhotoReferenceTrack parser`) — target `efxPaintDocumentParsers.test.ts > PhotoReferenceTrack edge cases > defaults a missing reliefDepth to 1 (legacy document JSON)` failed with `expected undefined to be 1` (the parser does not default reliefDepth); 55 collected, 42 passed, 13 failed — the other 12 are the `reliefDepth: 1` fixtures hitting the fail-closed allowlist (`PhotoReferenceTrack: unknown members; ... transformLocked, blendMode.`) or its exact-message pins; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-09/record-task1.json`, raw `.gsd/tdd-evidence/67-09/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `789a56567` — descends from RED; Task 1 verify command exits 0: 55 passed.
- **Task 2:** `010037a54` — `type="auto"` (no TDD gate); Task 2 verify command exits 0: 128 passed | 9 todo (137).
- **Semantic assessment:** every RED failure was the planned reliefDepth rejection — the missing-default target on `expected undefined to be 1` and the new key rejected by the not-yet-extended allowlist; no import, syntax, setup or load faults; no pre-existing assertion was loosened.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 8 modified files found on disk.
- All 3 task commits found in HEAD ancestry: `efbfce070`, `789a56567`, `010037a54`.
