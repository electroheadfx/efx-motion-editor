---
phase: 66-reference-placement-paint-stamp
plan: 05
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, photo-reference, paint-stamp, tdd, vitest]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-03 reference Paint handler with scripted-key confirmation, rasterize-then-stamp ordering and no-brush contract"
  - phase: 66-reference-placement-paint-stamp
    provides: "66-01/66-04 shared resolveReferenceDrawPlacement, prefiltered sampler and straight-alpha composeStampPixels"
provides:
  - "purgeAquarelleFrameScript(frame, keyId?) optional key scope: events anchored to another keyId stay in the timeline and registry with object identity; same-key anchored and unanchored same-frame events are removed; unscoped callers keep today's behavior"
  - "Studio referencePaintImplRef handler: semantic stillValid (layerId/operationId/startFrame/real cell keyId/canonical revision), stillOnTrack (studioActiveTrackId + aquarelleSessionTrackIdRef), post-flush key snapshot read, key-scoped purge, 'purged' phase with refresh/persist before the post-purge revision re-read, scripted-aware post-purge copy, message-first phase-aware catch, post-commit durable-base deletes, success capsule reset and non-null launch assertion"
  - "PhysicsPaintStudio.test.ts: updated 66-01/66-03 flush-first ordering and reportFailure guard pins plus new 66-05 semantic re-validation pins (stillOnTrack, stillValid, non-null launch, post-purge copy, catch preservation, capsule reset ordering)"
affects:
  - 67
  - 68
actuals:
  tokens: 8383
  tasks: 2
  commits: 4
plan_head_before: c03a62fb1dcb3b4e6e59059490a411c8e2ffd1d6
plan_head_after: 3dccb6997107f04a4e1c024604bb62a49b508fc8
tech-stack:
  added: []
  patterns:
    - "Optional keyId scope on a frame-keyed script purge: anchor map lookup before the removal path; unanchored events still match by frame; survivors keep object identity"
    - "Semantic re-validation across awaits: stillValid() compares launch layerId/operationId/startFrame, active track/session pin, real cell keyId and canonical content revision instead of object identity"
    - "Phase tracker (paintPhase 'pre-flush' | 'flushed' | 'purged') driving honest failure copy; thrown non-empty error messages reported verbatim before phase fallbacks"
    - "Irreversible steps last: key-scoped purge sets the 'purged' phase with applyFrameModuleState + persistAfterPurge immediately, and durable-base markers are deleted only after the committed write"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "purgeAquarelleFrameScript(frame, keyId?) reads the event mutationId before the ownership check; when keyId is defined and the anchor map holds a DIFFERENT keyId the event and its registry entries stay untouched, while same-key anchored and unanchored same-frame events are removed; the unscoped call keeps today's behavior, single revision bump and frame serial reset"
  - "Task 1 plan prose conflict resolved in favor of <behavior>/must_haves.truths: the scoped purge removes unanchored same-frame events too (purgeAquarelleFrameScript(10, 'key-a') returns 2, removing the key-a anchored id 1 and the unanchored id 3; the key-b anchored id 2 survives until the unscoped purge)"
  - "stillOnTrack() checks studioActiveTrackId() === trackId and treats aquarelleSessionTrackIdRef.current as matching when null or equal to trackId; it is re-checked right after the flush await and inside stillValid"
  - "stillValid() is semantic: live launch layerId/operationId/startFrame, stillOnTrack, real cell keyId and getRotoPhysicalContentRevision === expectedContentRevision; called after definition, after decode and after encode"
  - "The key snapshot (getRotoPhysicalRenderSource, keyBytes, canonical revision) is read only after flushAquarellePixels; script ownership is re-resolved on a fresh resolveStudioScriptCell after the flush and again before the purge"
  - "After a successful key-scoped purge the handler sets paintPhase 'purged', calls applyFrameModuleState(frame) and void studioScriptSnapshot.persistAfterPurge(), then re-reads getRotoPhysicalContentRevision; null-revision, CAS pre-check and commit-false arms report 'The script was cleared but the key could not be painted.' for scripted keys"
  - "Success resets the capsule (setLastError(null); setApplyMessage(''); setApplyStatus('idle')) before publishOperationResult('Painted to key'), and durable-base markers for keyId are deleted only after a true commit"
patterns-established:
  - "Key-scoped script purge with anchor-aware skip on the shared aquarelle record timeline"
  - "Phase-tracked honest failure states for a multi-await rasterize-then-stamp transaction"
requirements-completed: [PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12]
coverage:
  - id: D1
    description: "Key-scoped purgeAquarelleFrameScript(frame, keyId?) removes only same-key anchored and unanchored same-frame events; events anchored to another keyId or another frame survive with object identity; Dry events stay; one revision bump; second scoped call returns 0 and keeps the frame serial counter; unscoped callers keep today's behavior"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts#66-05 key-scoped purgeAquarelleFrameScript"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts (22 tests passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "stillOnTrack() guards studioActiveTrackId() and aquarelleSessionTrackIdRef so a track switch during Paint cannot purge the incoming track's script or commit into the outgoing track's key; re-checked right after the flush await and inside stillValid"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > guards track switches across awaits with stillOnTrack (CR-02, D-14, PROJ-06)"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the guard body and call sites; a real mid-flight track switch during a live scripted Paint needs live Studio UAT."
  - id: D3
    description: "stillValid() re-validates launch layerId/operationId/startFrame, track/session pin, active real cell keyId and canonical content revision semantically instead of launch object identity, is re-checked after flush, decode and encode, and the impossible launch-null early return is replaced by a non-null assertion"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > validates semantically across awaits instead of launch object identity (CR-01, D-08, PROJ-04)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > replaces the impossible launch-null early return with a non-null assertion (IN-02)"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the semantic fields and call sites; completing a scripted Paint after a flush commit republishes the launch context needs live Studio UAT."
  - id: D4
    description: "The key snapshot (getRotoPhysicalRenderSource, keyBytes, canonical revision) is read only after flushAquarellePixels and script ownership is re-resolved after the flush, so scripted Paint composes from flushed pixels and scriptless Paint includes pending live pixels"
    requirement: PROJ-07
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > re-validates script ownership and reads the key snapshot after the flush (CR-02, CR-05)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint purge ordering (D-08, D-09, D-15, PROJ-04) > prepares all pure work before any scripted-key side effect"
        status: pass
    human_judgment: true
    rationale: "Source pins prove flush-first ordering; flushed live strokes surviving under the stamped pixels on a real scripted key need live Studio UAT."
  - id: D5
    description: "Scripted Paint purges via purgeAquarelleFrameScript(frame, keyId), sets paintPhase 'purged' before refresh/persist, reports 'The script was cleared but the key could not be painted.' on post-purge null-revision/CAS/commit-false arms, and the catch preserves a thrown non-empty error message verbatim with phase-specific fallbacks ('flushed' interrupted copy, 'pre-flush' failure copy)"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > purges only the key-scoped script and reports honest copy after the purge (CR-02, CR-03, D-08)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > preserves thrown error messages and maps empty throws to phase-specific copy (WR-02, T-66-11)"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the copy and ordering; the live capsule text and behavior after a real flush/commit failure need live Studio UAT."
  - id: D6
    description: "Durable-base markers are deleted only after a committed upsertCachedFrame, applyFrameModuleState runs after the commit, and the success path resets setLastError(null), setApplyMessage(''), setApplyStatus('idle') before publishOperationResult('Painted to key')"
    requirement: PROJ-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > deletes durable-base markers only after the commit and resets the capsule before publishing (IN-01, D-15, PROJ-05)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint purge ordering (D-08, D-09, D-15, PROJ-04) > follows the rasterOneKeyCore ordering: flush, stillValid, retained-raster check, preview reload, key-scoped purge, refresh, persist, post-purge revision, CAS write, post-commit durable-base deletes, capsule"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/aquarelleRecordState.purge.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (4 files, 585 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Source pins prove post-commit deletion and capsule reset ordering; repeated Paint accumulation and clean capsule state after a failed-then-successful Paint need live Studio UAT."
  - id: D7
    description: "The reference-paint handler never mutates the reference transform/opacity/visible state and never reaches tip, brush, dab, deposit or watercolor-engine code; no dependency, CSS or layout assertion was added"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: Studio reference-paint handler region (66-03 D-16, PROJ-12)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint purge ordering (D-08, D-09, D-15, PROJ-04) > never mutates the reference placement state from the paint path"
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-16
status: complete
---

# Phase 66 Plan 05: Paint Handler Race and Failure-State Integrity Summary

**Key-scoped aquarelle script purge plus a reference-Paint handler that re-validates semantically across awaits, guards track switches, composes from the post-flush key snapshot and reports honest post-purge failure copy**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-16T17:53:41Z
- **Completed:** 2026-12-16T17:58:33Z
- **Tasks:** 2
- **Files modified:** 4 (0 created, 4 modified)

## Accomplishments

- `aquarelleRecordState.ts`: `purgeAquarelleFrameScript(frame: number, keyId?: string)` now reads the event's `mutationId` before the ownership check; when `keyId` is defined and `aquarelleStrokeKeyIds` holds a DIFFERENT keyId for that mutationId the event and its registry entries stay untouched. Same-key anchored and unanchored same-frame events take the existing removal path (timeline splice, registry/serial/anchor/delete-marker cleanup, single revision bump, frame serial counter reset on removed > 0). The doc comment records the 66-05 (CR-02, D-08) key-scope law; unscoped callers keep today's behavior.
- `aquarelleRecordState.purge.test.ts`: new `66-05 key-scoped purgeAquarelleFrameScript` describe (4 tests): scoped purge removes same-key anchored + unanchored frame events and leaves other-key anchored and other-frame events with object identity, registry deletion and single revision bump; a no-match scoped call returns 0, never bumps and keeps the frame serial counter; a second scoped call returns 0 and the unscoped purge removes the remainder; Dry events stay and other frames are untouched.
- `PhysicsPaintStudio.tsx`: the reference-paint handler declares `paintPhase: 'pre-flush' | 'flushed' | 'purged'`, renames the failure helper to `reportFailure`, replaces the impossible `launch === null` return with `const launch = launchContextRef.current!;` and an invariant comment, and adds `stillOnTrack()` (`studioActiveTrackId() !== trackId` false; `aquarelleSessionTrackIdRef.current` null or equal to trackId). The four pre-flush guards keep their messages/order. Inside `try`: in-flight ref true, `paintPhase = 'flushed'`, `await flushAquarellePixels(frame)`, post-flush `stillOnTrack()` and fresh script-ownership re-resolution (`postFlushScripted !== scripted`), then the post-flush key snapshot (`getRotoPhysicalRenderSource`, `renderedFrame.bytes`, `getRotoPhysicalContentRevision`) and `expectedContentRevision`. `stillValid()` is semantic (live launch layerId/operationId/startFrame, `stillOnTrack`, real cell keyId, canonical revision === expectedContentRevision) and is checked right after definition, after `decodeWebpFrame` and after `encodeWebpFrame`. Decode/placement/compose/encode/payload stay unchanged. The scripted branch re-checks ownership, retained raster, reloads the live-frame preview, re-checks `stillValid()`, purges via `purgeAquarelleFrameScript(frame, keyId)` (0 = stale), then sets `paintPhase = 'purged'`, calls `applyFrameModuleState(frame)` and `void studioScriptSnapshot.persistAfterPurge()`, re-reads `getRotoPhysicalContentRevision` (null → script-cleared copy) and assigns `expectedContentRevision`. The CAS pre-check adds `!stillValid()` with scripted-aware copy; the unchanged 11-arg `upsertCachedFrame` false arm uses scripted-aware copy; durable-base markers delete only after a true commit (scripted); then `applyFrameModuleState(frame)`, `setLastError(null); setApplyMessage(''); setApplyStatus('idle');` and `publishOperationResult('Painted to key')`. The catch reports a non-empty `error.message` verbatim, else phase-specific copy ('purged' script-cleared, 'flushed' interrupted-save, 'pre-flush' failed); finally resets the in-flight ref.
- `PhysicsPaintStudio.test.ts`: 66-01 happy-path refresh uses `lastIndexOf('applyFrameModuleState(frame)')`; the 66-03 ordering pins now assert flush-first tokens, key-scoped purge, post-purge refresh/persist and post-commit durable-base deletes; guard strings use `reportFailure(` and the 8-space `if (purgeAquarelleFrameScript(frame, keyId) === 0)` block; new `66-05 reference Paint handler semantic re-validation` describe (7 tests) pins `stillOnTrack`, post-flush script ownership + snapshot reads, semantic `stillValid` fields and call sites, the non-null launch assertion, key-scoped purge + honest copy occurrences and 'purged' ordering, catch message preservation and phase copy, and post-commit durable-base deletes + capsule reset ordering.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1: Key-scoped purgeAquarelleFrameScript leaves other keys' anchored strokes alone** - `06adaf95f` (test RED), `5a5e1618d` (feat GREEN)
2. **Task 2: Scripted Paint handler: semantic re-validation, track guard, post-flush compose, scoped purge and honest failure states** - `79639bcf5` (test RED), `3dccb6997` (fix GREEN)

**Plan metadata:** final `docs(66-05)` commit (SUMMARY + STATE + ROADMAP + REQUIREMENTS).

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - optional `keyId` scope on `purgeAquarelleFrameScript`: anchored-to-another-key events survive; same-key anchored and unanchored events removed; doc comment updated
- `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` - new 66-05 key-scoped purge describe (4 tests)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - rewritten reference-paint handler: phase tracker, reportFailure, non-null launch assertion, stillOnTrack, semantic stillValid, post-flush snapshot, key-scoped purge, honest post-purge failure copy, message-first catch, post-commit durable-base deletes, success capsule reset
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated 66-01/66-03 ordering and guard pins plus new 66-05 semantic re-validation describe

## Decisions Made

- `purgeAquarelleFrameScript(frame, keyId?)` reads the mutationId before the ownership check and skips events whose anchor is a different keyId; unanchored events still match by frame; unscoped behavior, revision bump-once and frame serial reset are unchanged.
- Task 1's plan `<action>`/`<acceptance_criteria>` prose and its `<behavior>`/`must_haves.truths` contract disagree on the unanchored same-frame event (prose says it survives the scoped purge; behavior/truths say it is removed). Implemented the `<behavior>`/`must_haves` contract (scoped purge returns 2 removing the key-a anchored id 1 and the unanchored id 3; the key-b anchored id 2 survives until the unscoped purge) — see Deviations #2.
- `stillValid()` is semantic (live launch layerId/operationId/startFrame, `stillOnTrack`, real cell keyId, canonical revision === expectedContentRevision) and `stillOnTrack()` checks both `studioActiveTrackId()` and `aquarelleSessionTrackIdRef.current`; re-checked right after the flush, after decode, after encode and inside the scripted branch before the purge.
- The key snapshot is read only after `flushAquarellePixels`; script ownership is re-resolved on a fresh `resolveStudioScriptCell(frame)` after the flush and before the purge.
- After a successful key-scoped purge, `paintPhase = 'purged'` is set immediately with `applyFrameModuleState(frame)` and `void studioScriptSnapshot.persistAfterPurge()` before the post-purge revision re-read; post-purge failure arms never claim "nothing changed", durable-base markers are deleted only after the commit, and success resets the capsule before `publishOperationResult('Painted to key')`.
- The catch reports a thrown non-empty `error.message` verbatim, otherwise branches on `paintPhase` ('purged' → script-cleared copy, 'flushed' → interrupted-save copy, 'pre-flush' → failed copy).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's `<verify>` commands pass `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but the pnpm filter runs with cwd `app/`, so Vitest cannot resolve those paths (`No test files found`).
- **Fix:** Invoked the same verify commands with `src/...` paths (identical files); the RED evidence records use the `src/...` command forms and an absolute repo-root JUnit output path so the report lands in `.gsd/tdd-evidence/66-05/`. No source files changed for this.
- **Files modified:** none (invocation only)
- **Verification:** purge test 22 passed; final verify 4 files / 585 tests passed plus `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

**2. [Rule 1 - Bug] Task 1 spec conflict resolved in favor of the behavior/must-haves contract**
- **Found during:** Task 1 (RED)
- **Issue:** The Task 1 `<action>`/`<acceptance_criteria>` prose says `purgeAquarelleFrameScript(10, 'key-a')` returns 1 and the unanchored same-frame event (id 3) survives, while `<behavior>` and `must_haves.truths` say the scoped purge removes unanchored same-frame events too (and that an event whose mutationId is unanchored OR anchored to the given keyId is removed).
- **Fix:** Implemented and tested the `<behavior>`/`must_haves.truths` contract: the scoped call returns 2 (removing the key-a anchored id 1 and the unanchored id 3); the key-b anchored id 2 survives the scoped call and is removed by the unscoped call afterwards. All other Task 1 assertions (survivor identity, registry cleanup, single revision bump, second scoped call 0, serial counter survival on no-op, Dry untouched) match the behavior clause exactly.
- **Files modified:** app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts
- **Verification:** purge test 22 passed; `tsc --noEmit` exit 0.
- **Committed in:** `06adaf95f` (Task 1 RED), `5a5e1618d` (Task 1 GREEN)

**3. [Rule 1 - Bug] Handler pin test wording/ordering adapted for repeated messages**
- **Found during:** Task 2 (RED)
- **Issue:** Adding the post-flush and scripted-branch script-ownership re-checks introduced three occurrences of `"The key's script changed — nothing changed."` and four of the new script-cleared copy; the old 66-03 failure-guard `expectOrder` relied on `indexOf` finding the single script-changed message after the purge guard.
- **Fix:** Updated the 66-03 failure-guard test to order the guard tokens up to `purgeAquarelleFrameScript(frame, keyId) === 0` and `applyFrameModuleState(frame);`, kept the exact stale-purge block pin with `reportFailure`, and pinned the occurrence counts/positions of the script-changed and script-cleared messages in the new 66-05 describe.
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.test.ts
- **Verification:** PhysicsPaintStudio.test.ts 504 tests passed; tsc exit 0.
- **Committed in:** `79639bcf5` (Task 2 RED), `3dccb6997` (Task 2 GREEN)

---

**Total deviations:** 2 auto-fixed (1 blocking invocation adaptation, 1 spec-conflict fix) + 1 test-pin adaptation
**Impact on plan:** All changes stay within the plan's files and contract; no scope creep, no dependency added, no Phase 67/68 scope.

## Issues Encountered

- Test discovery with the literal `app/src/...` vitest path failed initially (`No test files found`); resolved by the app-relative `src/...` invocation documented in Deviations #1.
- Task 1 RED evidence: ran the purge test with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-05/red.junit.xml` (exit code 1, 22 tests / 4 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-05/red.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`).
- Task 2 RED evidence: ran the three verify files with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-05/red-task2.junit.xml` (exit code 1, 531 tests / 10 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-05/red-task2.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`).

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-10 mitigated (semantic `stillValid` across awaits + post-flush key snapshot + `stillOnTrack` track guard, pinned by source contract); T-66-11 mitigated (`paintPhase` phase tracker, post-purge honest copy on null-revision/CAS/commit arms, post-commit durable-base deletes, message-first catch preserved — pinned); T-66-12 mitigated (`purgeAquarelleFrameScript(frame, keyId)` key scope with unit tests proving other-key anchored survivors); T-66-13 mitigated (success capsule reset + non-null launch assertion pinned); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **Task 1 RED commit:** `06adaf95f` (`test(66-05): add failing key-scoped purgeAquarelleFrameScript tests`) — 22 tests / 4 failed / 0 errors; target test `66-05 key-scoped purgeAquarelleFrameScript > removes only events anchored to the requested key or unanchored, leaving other keys and frames untouched`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-05/red.json`, self-ignored). Failures were assertion failures in the 4 new key-scoped tests (expected 2 to be 1 etc.); the 18 existing tests stayed green.
- **Task 1 GREEN commit:** `5a5e1618d` (`feat(66-05): scope purgeAquarelleFrameScript to the current key`) — descends from `06adaf95f`; purge test 22 passed, `tsc --noEmit` exit 0.
- **Task 2 RED commit:** `79639bcf5` (`test(66-05): pin semantic re-validation and honest failure states in Paint handler`) — 531 tests / 10 failed / 0 errors; target test `66-05 reference Paint handler semantic re-validation (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02) > guards track switches across awaits with stillOnTrack (CR-02, D-14, PROJ-06)`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-05/red-task2.json`, self-ignored). Failures were assertion failures in the updated 66-03 ordering pins and the 7 new 66-05 handler pins; the purge and contract test files stayed green (521 passed).
- **Task 2 GREEN commit:** `3dccb6997` (`fix(66-05): re-validate Paint handler semantically and report honest failures`) — descends from `79639bcf5`; 3 files / 531 tests passed, `tsc --noEmit` exit 0.
- **REFACTOR:** none committed (not needed).
- **Final verify:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/aquarelleRecordState.purge.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` — 4 files / 585 tests passed, exit 0.
- **Plan type:** `type: execute` (not a `type: tdd` plan); the per-task RED/GREEN gate sequence above was followed regardless.

## Next Phase Readiness

- CR-01, CR-02, CR-03, CR-05, WR-02, IN-01 and IN-02 are closed with unit/source-contract evidence; CR-04 (displayed key base / repaint merge base refresh) remains owned by Phase 67 as planned and was not touched.
- 66-06 (WR-01 decode-readiness availability + IN-03 confirmation disable gating) is the remaining phase-66 gap-closure plan; this plan touched only the handler, the purge helper and their tests.
- Live Studio UAT remains the authority for the runtime handler behaviors (D2-D6 coverage entries marked human judgment): scripted Paint after a flush commit, mid-flight track switch, flushed strokes surviving under the stamp, and the capsule text after failures.
- Verify is green: 4 files / 585 tests passed and `tsc --noEmit` exit 0.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 4 modified source/test files and this SUMMARY exist.
- All 4 task commits (`06adaf95f`, `5a5e1618d`, `79639bcf5`, `3dccb6997`) are ancestors of HEAD.
