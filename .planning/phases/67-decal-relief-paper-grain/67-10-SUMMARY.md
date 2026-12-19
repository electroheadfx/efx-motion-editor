---
phase: 67-decal-relief-paper-grain
plan: 10
subsystem: efx-paint-store-photo-display
tags: [efx-paint, photo-placement, relief, store-setter, display-fingerprint, tdd, fixtures, app]
requires:
  - 67-09
provides:
  - "setPhotoReferenceReliefDepth(layerId, reliefDepth): fail-closed 0..1 display-preference setter — non-number/non-finite/out-of-range rejects with { ok: false, reason: 'invalid-relief-depth' } and writes nothing, valid values write through _setPhotoReferenceDisplayProperty (same-value no-op, no undo entry, no documentRevision or track revision bump)"
  - "PhotoReferenceMutationRejectionReason union gains 'invalid-relief-depth'; setPhotoReferenceSource's frozen newTrack literal carries reliefDepth: 1 (D-02 default)"
  - "encodeCanonicalPhotoReferenceDisplay appends reliefDepth:${encodeCanonicalNumber(track.reliefDepth)} after the blendMode term so the sync fingerprint, save fingerprint and layer change token all rotate on a Relief depth edit while encodeCanonicalPhotoReference and both revision legs stay byte-identical (D-01)"
  - "The last two typed PhotoReferenceTrack literal fixtures (physicPaintBridge.launchPackBytes.test.ts, documentSyncPushGuard.test.ts) carry reliefDepth: 1"
affects:
  - 67-11
actuals:
  tokens: 3047
  tasks: 3
  commits: 5
plan_head_before: b379ba023620b0c175b0a0ba2b1cedb7bcd0e740
plan_head_after: 959cb1c718be49e41915f36056224796a96e8412
tech-stack:
  added: []
  patterns:
    - "Fail-closed display-preference numeric setter: validate typeof number + finite + 0..1 BEFORE the shared _setPhotoReferenceDisplayProperty body (never clamp), same-value no-op, no undo descriptor, no revision bump"
    - "Single display encoder append: the new display field joins encodeCanonicalPhotoReferenceDisplay only — the document-revision encoder (encodeCanonicalPhotoReference) stays byte-unchanged, so all three carriers rotate while both revision legs stay put"
key-files:
  created: []
  modified:
    - app/src/stores/efxPaintStore.ts
    - app/src/stores/efxPaintStore.photoReference.test.ts
    - app/src/efx-paint/document/efxPaintDocumentRevision.ts
    - app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts
    - app/src/lib/physicPaintBridge.launchPackBytes.test.ts
    - app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts
key-decisions:
  - "setPhotoReferenceReliefDepth rejects a non-number/non-finite/out-of-range reliefDepth fail-closed with 'invalid-relief-depth' (never clamps) and writes through _setPhotoReferenceDisplayProperty — no undo entry, no documentRevision or track revision bump, same-value no-op."
  - "setPhotoReferenceSource's frozen newTrack literal carries reliefDepth: 1 (D-02 default: on at 100%)."
  - "encodeCanonicalPhotoReferenceDisplay appends reliefDepth:<encodeCanonicalNumber> after the blendMode term — the single display encoder feeds the sync fingerprint, save fingerprint and layer change token; encodeCanonicalPhotoReference is unchanged so buildEfxPaintDocumentRevision and buildEfxPaintCompositeRevision are byte-identical across a reliefDepth edit."
  - "The last two typed PhotoReferenceTrack literals (physicPaintBridge.launchPackBytes.test.ts, documentSyncPushGuard.test.ts) carry reliefDepth: 1, closing the track-literal ripple started by 67-09's required field."
patterns-established:
  - "Display-preference numeric setter: fail-closed finite 0..1 check before the shared _setPhotoReferenceDisplayProperty body, mirroring setPhotoReferenceBlendMode's closed-union rejection."
  - "Display carrier growth: append the new field term to encodeCanonicalPhotoReferenceDisplay only and let the existing DISPLAY_CASES rotation loop pin all three carriers plus both revision legs."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "setPhotoReferenceReliefDepth exists with the invalid-relief-depth fail-closed rejection, display-preference write semantics (no undo, no revision bump), same-value no-op, and missing-document/track reasons; setPhotoReferenceSource creates a new track with reliefDepth: 1"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#photo reference CRUD (50-02 Task 1) > setPhotoReferenceSource creates the track with locked defaults, replaces it, and records undo by reference (D-03)"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#photo reference CRUD (50-02 Task 1) > setPhotoReferenceReliefDepth writes each valid depth, flipping only reliefDepth (no undo, no revision bump)"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#photo reference CRUD (50-02 Task 1) > setPhotoReferenceReliefDepth rejects a non-number, non-finite or out-of-range depth and writes nothing"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#photo reference CRUD (50-02 Task 1) > setPhotoReferenceReliefDepth rejects a missing document or track with the existing reasons"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#photo reference CRUD (50-02 Task 1) > setPhotoReferenceReliefDepth same-value write is a no-op (no notify)"
        status: pass
    human_judgment: false
  - id: D2
    description: "encodeCanonicalPhotoReferenceDisplay carries the reliefDepth term while encodeCanonicalPhotoReference is unchanged; the photo-reliefDepth display case proves the sync fingerprint, save fingerprint and layer change token all rotate while both revision legs stay byte-identical"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts#display-class save token — unit rotation pins (261012-c9a Task 1 RED) > (photo-reliefDepth) all three carriers rotate while both revision legs stay put"
        status: pass
    human_judgment: false
  - id: D3
    description: "The last two typed PhotoReferenceTrack literal fixtures (launchPackBytes, documentSyncPushGuard) carry reliefDepth: 1 and their test files pass with every existing assertion unchanged"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.launchPackBytes.test.ts src/components/physic-paint/bridge/documentSyncPushGuard.test.ts"
        status: pass
    human_judgment: false
duration: 2 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 10: PhotoReferenceTrack reliefDepth Store Setter + Canonical Display Fingerprint Summary

**setPhotoReferenceReliefDepth (fail-closed 0..1 display preference) + the reliefDepth term in the canonical photo display encoder, rotating the sync fingerprint, save fingerprint and layer change token while both revision legs stay byte-identical**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-19T10:44:57Z
- **Completed:** 2026-12-19T10:47:54Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- `app/src/stores/efxPaintStore.ts`: adds `'invalid-relief-depth'` to `PhotoReferenceMutationRejectionReason`; adds `reliefDepth: 1` to the `setPhotoReferenceSource` frozen `newTrack` literal; exports `setPhotoReferenceReliefDepth(layerId, reliefDepth)` — rejects `typeof !== 'number' || !Number.isFinite || < 0 || > 1` fail-closed (never clamps), writes through `_setPhotoReferenceDisplayProperty` (same-value no-op, no undo, no revision bump); lists the new setter among the display-preference setters in the header comment.
- `app/src/stores/efxPaintStore.photoReference.test.ts`: imports `setPhotoReferenceReliefDepth`; created-defaults row pins `reliefDepth: 1`; adds valid 0 / 0.5 / 1 rows (only `reliefDepth` flips, `'descriptor' in result` false, documentRevision + track revision unchanged), rejection rows for -0.1 / 1.1 / NaN / `'0.5' as never` (`{ ok: false, reason: 'invalid-relief-depth' }`, writes nothing), missing document/track rows (`no-document` / `no-photo-reference`), and a same-value no-op row (no notify, version unchanged).
- `app/src/efx-paint/document/efxPaintDocumentRevision.ts`: `encodeCanonicalPhotoReferenceDisplay` appends `` `reliefDepth:${encodeCanonicalNumber(track.reliefDepth)}` `` after the `blendMode` term and its doc comment lists `blendMode`, `reliefDepth`; `encodeCanonicalPhotoReference` is byte-unchanged.
- `app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts`: BASE `photoReference` carries `reliefDepth: 1`, `DisplaySnapshot.photo` carries `readonly reliefDepth` and `displaySnapshot` copies it, and `DISPLAY_CASES` adds the `photo-reliefDepth` case (`reliefDepth: 0.6`) after `photo-blendMode` — the existing rotation loop proves all three carriers rotate while both revision legs stay put.
- Fixture sweep: `physicPaintBridge.launchPackBytes.test.ts` `photoReferenceWith` and `documentSyncPushGuard.test.ts` `photoReference()` each add `reliefDepth: 1,` before `...overrides`, closing the typed-literal ripple started by 67-09.
- Verify: Task 1 `efxPaintStore.photoReference.test.ts` 17 passed; Task 2 `efxPaintDisplaySaveToken.test.ts` 11 passed; Task 3 two files 13 passed; combined 4 files 41 passed. Deferred round-trip test `efxPaintPersistenceMultiTrackRoundTrip.test.ts` 3 passed (deferred item resolved).

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Tasks 1 and 2):

1. **Task 1 (RED): add failing tests for setPhotoReferenceReliefDepth store setter** - `6e85200aa` (test)
2. **Task 1 (GREEN): implement setPhotoReferenceReliefDepth display-preference setter** - `3783a3b91` (feat)
3. **Task 2 (RED): pin photo-reliefDepth carrier rotation in the display save-token suite** - `435acae54` (test)
4. **Task 2 (GREEN): append reliefDepth term to canonical photo display encoder** - `7ac1212b1` (feat)
5. **Task 3: sweep reliefDepth: 1 into the last two PhotoReferenceTrack fixtures** - `959cb1c71` (test)

**Plan metadata:** final `docs(67-10)` commit.

## Files Created/Modified

- `app/src/stores/efxPaintStore.ts` - `invalid-relief-depth` rejection reason, `setPhotoReferenceReliefDepth` display-preference setter, `reliefDepth: 1` on `newTrack`, header/doc comment updates
- `app/src/stores/efxPaintStore.photoReference.test.ts` - created default, valid values, rejections, missing document/track, same-value no-op rows for `setPhotoReferenceReliefDepth`
- `app/src/efx-paint/document/efxPaintDocumentRevision.ts` - `reliefDepth:${encodeCanonicalNumber(track.reliefDepth)}` appended to `encodeCanonicalPhotoReferenceDisplay` + doc comment; `encodeCanonicalPhotoReference` unchanged
- `app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts` - BASE/snapshot `reliefDepth` + `photo-reliefDepth` display case (0.6)
- `app/src/lib/physicPaintBridge.launchPackBytes.test.ts` - `photoReferenceWith` literal carries `reliefDepth: 1`
- `app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts` - `photoReference()` helper carries `reliefDepth: 1`

## Decisions Made

- `setPhotoReferenceReliefDepth` rejects a non-number/non-finite/out-of-range `reliefDepth` fail-closed with `'invalid-relief-depth'` (never clamps) and writes through `_setPhotoReferenceDisplayProperty` — no undo entry, no `documentRevision` or track revision bump, same-value no-op.
- `setPhotoReferenceSource`'s frozen `newTrack` literal carries `reliefDepth: 1` (D-02 default: on at 100%).
- `encodeCanonicalPhotoReferenceDisplay` appends `reliefDepth:<encodeCanonicalNumber>` after the `blendMode` term — the single display encoder feeds the sync fingerprint, save fingerprint and layer change token; `encodeCanonicalPhotoReference` is unchanged so `buildEfxPaintDocumentRevision` and `buildEfxPaintCompositeRevision` stay byte-identical across a `reliefDepth` edit.
- The last two typed `PhotoReferenceTrack` literals (`physicPaintBridge.launchPackBytes.test.ts`, `documentSyncPushGuard.test.ts`) carry `reliefDepth: 1`, closing the track-literal ripple started by 67-09's required field.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Resolved the 67-09 deferred item: adding `reliefDepth: 1` to the `setPhotoReferenceSource` `newTrack` literal made `app/src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts` pass (3 tests; the serialize → parse → hydrate equality is now green). `deferred-items.md` status updated to resolved.
- Per the plan note, the whole-app `tsc --noEmit` was not run: the required `reliefDepth` field ripple is closed in 67-11.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's store + canonical display-fingerprint slice is complete: 67-11's modal Relief depth row and Studio wiring commit through `setPhotoReferenceReliefDepth`; the value is a display preference on `PhotoReferenceTrack` and rotates the three display carriers without touching the revision legs.
- Ready for 67-11 (modal row + controller + Studio wiring + ripple-closing app tsc gate).
- No blockers.

---

## TDD Gate Compliance

- **Task 1 RED:** `6e85200aa` (`test(67-10): add failing tests for setPhotoReferenceReliefDepth store setter`) — target `efxPaintStore.photoReference.test.ts > photo reference CRUD (50-02 Task 1) > setPhotoReferenceReliefDepth writes each valid depth, flipping only reliefDepth (no undo, no revision bump)` failed with `expected undefined to be 1` (new track has no `reliefDepth`); 17 collected, 12 passed, 5 failed — the rejection/missing/same-value rows failed with `TypeError: setPhotoReferenceReliefDepth is not a function`; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-10/record-task1.json`, raw `.gsd/tdd-evidence/67-10/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `3783a3b91` — descends from RED; Task 1 verify command exits 0: 17 passed.
- **Task 2 RED:** `435acae54` (`test(67-10): pin photo-reliefDepth carrier rotation in the display save-token suite`) — target `(photo-reliefDepth) all three carriers rotate while both revision legs stay put` failed on the save-fingerprint rotation assertion (both revision legs equal as expected); 11 collected, 10 passed, 1 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-10/record-task2.json`, raw `.gsd/tdd-evidence/67-10/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `7ac1212b1` — descends from RED; Task 2 verify command exits 0: 11 passed.
- **Task 3:** `959cb1c71` — `type="auto"` (no TDD gate); Task 3 verify command exits 0: 13 passed (2 files).
- **Semantic assessment:** every RED failure was the planned Task 1/2 behavior — missing `reliefDepth` default/absent setter export for Task 1, and the display encoder's absent `reliefDepth` term for Task 2; no import, syntax, setup or load faults; no pre-existing assertion was loosened.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- Verified files exist: `app/src/stores/efxPaintStore.ts`, `app/src/stores/efxPaintStore.photoReference.test.ts`, `app/src/efx-paint/document/efxPaintDocumentRevision.ts`, `app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts`, `app/src/lib/physicPaintBridge.launchPackBytes.test.ts`, `app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts`, `.planning/phases/67-decal-relief-paper-grain/67-10-SUMMARY.md`
- Verified commits are ancestors of HEAD: `6e85200aa`, `3783a3b91`, `435acae54`, `7ac1212b1`, `959cb1c71`
