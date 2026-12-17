---
phase: 66-reference-placement-paint-stamp
plan: 08
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, photo-reference, paint-stamp, tdd, vitest, aquarelle-record-state, script-ownership]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-05 key-scoped purgeAquarelleFrameScript(frame, keyId?) same-key anchored + unanchored matching, and the Paint handler pre-flush scripted snapshot / post-flush ownership re-check"
  - phase: 66-reference-placement-paint-stamp
    provides: "66-01/66-03 Paint handler scripted-key purge ordering and post-encode stillValid / payload / scripted branch pins"
provides:
  - "purgeAquarelleFrameScript deletes aquarelleFrameSerialCounters only when no same-frame non-Dry event survives, so key-scoped purge survivors keep their serials and the next stroke continues above them (WR-01)"
  - "aquarelleRecordState exports hasAquarelleScriptForKey(playFrame, keyId) and resolveFrameScriptOwner is key-aware through it: anchored-other-key strokes no longer own this key's cell, unanchored legacy strokes still own any real key, hasAquarelleScriptForFrame stays unchanged (WR-01)"
  - "Paint handler re-evaluates script ownership after encodeWebpFrame in both directions via postEncodeScripted compared against the pre-flush scripted value and fails closed with \"The key's script changed — nothing changed.\"; the subsumed scripted-branch pre-purge ownership guard is removed (WR-02)"
affects:
  - 67
  - 68
actuals:
  tokens: 3892
  tasks: 3
  commits: 6
plan_head_before: 7a42853b52c46d7b37fa0a28f8c01af8f306d3e1
plan_head_after: 5888283836b964ccbab36f3fbbcff670f9f07f85
tech-stack:
  added: []
  patterns:
    - "Survivor-aware per-frame counter cleanup: drop the shared frame serial counter only when no same-frame non-Dry event survives, so a scoped purge never renumbers another key's surviving strokes"
    - "Key-aware ownership predicate beside the frame-only one: hasAquarelleScriptForKey narrows frame script presence to the cell's keyId (unanchored legacy strokes still match) behind the single resolveFrameScriptOwner wrapper"
    - "Both-direction post-await ownership re-validation: snapshot ownership before the awaits, compare after encode against the pre-await snapshot, fail closed on mismatch before any payload, purge, CAS write or durable-base delete"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
    - app/src/components/physic-paint/view/frameScriptOwnership.ts
    - app/src/components/physic-paint/view/frameScriptOwnership.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "purgeAquarelleFrameScript deletes the frame serial counter only when no same-frame non-Dry event survives; a key-scoped purge that leaves another key's stroke on the frame keeps the counter so survivors never renumber and the next stroke continues above them"
  - "hasAquarelleScriptForKey(playFrame, keyId) mirrors hasAquarelleScriptForFrame's Dry/deleted semantics exactly, narrowed to the key: mutationId-undefined events and unanchored legacy strokes match any key, anchored strokes match only their own key, and an empty keyId fails closed"
  - "resolveFrameScriptOwner keeps the real-cell/empty-keyId early null guard and delegates to hasAquarelleScriptForKey, so every Studio consumer (pre-flush scripted snapshot, post-flush and post-encode re-checks, applyFrameModuleState, rasterKeyOwner) is key-aware through the single resolver"
  - "The handler compares postEncodeScripted against the pre-flush scripted snapshot after the post-encode stillValid guard and before const payload in both directions; the scripted-branch pre-purge ownership guard is removed as subsumed (the purge-zero stale guard and its copy stay)"
patterns-established:
  - "Survivor-aware counter cleanup when a scoped delete can leave same-scope survivors"
  - "Key-aware scope predicate beside a frame-only predicate: narrow the new consumer path without changing the existing frame-only semantics"
  - "Post-await ownership re-validation in both directions against the pre-await snapshot before any irreversible side effect"
requirements-completed: [PROJ-04, PROJ-06, PROJ-07, PROJ-12]
coverage:
  - id: D1
    description: "purgeAquarelleFrameScript keeps the frame serial counter while any same-frame non-Dry event survives, so a key-scoped purge survivor keeps its serial untouched and the next stroke continues above it (WR-01)"
    requirement: PROJ-07
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts#66-05 key-scoped purgeAquarelleFrameScript > keeps the frame serial counter while a same-frame survivor remains, so the next stroke continues above it (WR-01)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts (23 tests passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "hasAquarelleScriptForKey(playFrame, keyId) is exported and resolveFrameScriptOwner is key-aware through it: anchored same-key strokes own their key's cell, anchored-other-key strokes return null, unanchored legacy strokes still own any real key, deleted strokes and other frames stay unowned, and hasAquarelleScriptForFrame is unchanged (WR-01)"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > an anchored stroke owns its own key cell and never another key cell on the same frame"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > an unanchored legacy stroke still owns any real key cell on its frame"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > a deleted anchored stroke owns no cell, including its own key"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > a key-scoped purge of key-a leaves key-b owning its own cell and key-a unscripted"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > each key keeps its own ownership when both keys carry same-frame strokes"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/frameScriptOwnership.test.ts#66-08 key-aware ownership (WR-01) > an anchored stroke on another frame never owns this frame cell for that key"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Paint handler re-checks script ownership after await encodeWebpFrame in both directions: postEncodeScripted is compared against the pre-flush scripted snapshot after the post-encode stillValid guard and before payload/purge/commit, mismatches report \"The key's script changed — nothing changed.\" and return, the subsumed scripted-branch pre-purge ownership guard is removed, and the purge-zero stale guard stays"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-08 Paint handler post-encode script ownership re-check (WR-02) > re-checks script ownership after encode in both directions before payload/purge/commit (WR-02)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-08 Paint handler post-encode script ownership re-check (WR-02) > keeps exactly the post-flush and post-encode key-aware ownership checks (WR-02)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-08 Paint handler post-encode script ownership re-check (WR-02) > removes the subsumed scripted-branch pre-purge ownership guard but keeps the purge-zero stale guard"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the post-encode declaration, both-direction mismatch guard, ordering relative to encodeWebpFrame/payload/scripted branch/purge/upsert, the two key-aware call sites and the removed pre-purge guard; a stroke actually arriving during the decode/encode awaits on a live key needs live Studio UAT."
  - id: D4
    description: "No dependency, CSS/layout assertion or Phase 67/68 scope is added; the handler region keeps its no-brush contract identifiers; hasAquarelleScriptForFrame is unchanged and the purge tests stay green"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: Studio reference-paint handler region (66-03 D-16, PROJ-12)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts src/components/physic-paint/view/frameScriptOwnership.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit (4 files, 551 tests passed, exit 0)"
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-17
status: complete
---

# Phase 66 Plan 08: Key-Aware Script Ownership and Post-Encode Paint Ownership Re-Check Summary

**Key-scoped purge survivors keep the frame serial counter, script ownership is key-aware through hasAquarelleScriptForKey, and Paint re-checks ownership after encode in both directions — closing WR-01 and WR-02**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-17T10:21:29Z
- **Completed:** 2026-12-17T10:26:05Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- `purgeAquarelleFrameScript` now deletes `aquarelleFrameSerialCounters` for a frame only when no same-frame non-Dry event survives after the purge, so a key-scoped purge that leaves another key's stroke on the frame preserves the surviving serial and the next stroke continues above it (never a duplicate 1) — WR-01 first part.
- `aquarelleRecordState.ts` exports `hasAquarelleScriptForKey(playFrame, keyId)` (non-Dry, non-deleted same-frame stroke unanchored or anchored to `keyId`; mutationId-undefined events match any key) and `resolveFrameScriptOwner` now delegates to it, so an anchored-other-key stroke no longer claims this key's cell while unanchored legacy strokes still own any real key — WR-01 second part. `hasAquarelleScriptForFrame` is untouched.
- The Paint handler declares `postEncodeScripted = resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame)) !== null` after the post-encode `stillValid()` guard and returns with `"The key's script changed — nothing changed."` on any mismatch with the pre-flush `scripted` snapshot — covering the unscripted key that became scripted during the decode/encode awaits and the scripted key whose script vanished — and the subsumed scripted-branch pre-purge ownership guard is removed (WR-02).
- Occurrence accounting holds by construction: the script-changed copy appears 3 times in the handler (post-flush, post-encode, purge-zero), `resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame))` exactly twice, and the pre-flush `resolveFrameScriptOwner(frame, scriptCell)` once.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1: Key-scoped purge keeps the frame serial counter while same-frame survivors remain** - `7eace4023` (test RED), `3d6b68c7a` (fix GREEN)
2. **Task 2: Key-aware script ownership: hasAquarelleScriptForKey and resolveFrameScriptOwner** - `8ac2ab389` (test RED), `2eb5a38a9` (fix GREEN)
3. **Task 3: Paint handler re-checks script ownership after encode in both directions** - `93b4afc4f` (test RED), `588828383` (fix GREEN)

**Plan metadata:** final `docs(66-08)` commit (SUMMARY + STATE + ROADMAP + phase 66-BEADS artifact).

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - survivor-aware serial-counter guard in `purgeAquarelleFrameScript` (`hasSameFrameSurvivors` keeps the counter while a non-Dry same-frame event remains); new exported `hasAquarelleScriptForKey(playFrame, keyId)` right after `hasAquarelleScriptForFrame` (empty keyId fails closed; Dry/deleted/mutationId-undefined semantics mirror the frame-only predicate)
- `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` - new `66-05 key-scoped purgeAquarelleFrameScript` test: record key-b then key-a on frame 10, purge key-a, assert the key-b survivor's serial is untouched and the next key-b stroke gets serial 3 (WR-01)
- `app/src/components/physic-paint/view/frameScriptOwnership.ts` - imports `hasAquarelleScriptForKey` instead of `hasAquarelleScriptForFrame`, keeps the real-cell/empty-keyId early null guard, returns `hasAquarelleScriptForKey(frame, cell.keyId) ? 'watercolor' : null`; header comment documents key-bound ownership
- `app/src/components/physic-paint/view/frameScriptOwnership.test.ts` - new `66-08 key-aware ownership (WR-01)` describe: anchored same-key/other-key ownership, unanchored legacy ownership, deleted anchored stroke, key-scoped purge ownership split, both-keys same-frame ownership, other-frame anchored stroke
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - `postEncodeScripted` declaration and both-direction mismatch guard after the post-encode `if (!stillValid())` block and before `const payload` with a 66-08 WR-02 comment; removed the subsumed scripted-branch pre-purge ownership guard (purge-zero stale guard and every other guard/copy unchanged)
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - new `66-08 Paint handler post-encode script ownership re-check (WR-02)` describe: postEncodeScripted declaration + exact guard block + ordering relative to `await encodeWebpFrame(`, post-encode `stillValid`, payload, `if (scripted) {`, purge-zero and `upsertCachedFrame(`; occurrence counts (split lengths 3/2/4); pre-purge ownership guard block absent and purge-zero stale guard present

## Decisions Made

- `purgeAquarelleFrameScript` drops the frame serial counter only when no same-frame non-Dry event survives; survivors keep their serials so the next stroke continues above them rather than restarting at 1.
- `hasAquarelleScriptForKey(playFrame, keyId)` mirrors `hasAquarelleScriptForFrame`'s Dry/deleted semantics exactly, narrowed to the key: `mutationId === undefined` events and unanchored legacy strokes match any key, anchored strokes match only their own key, and an empty keyId fails closed.
- `resolveFrameScriptOwner` keeps the real-cell/empty-keyId early null guard and delegates to `hasAquarelleScriptForKey`, so every Studio consumer (pre-flush snapshot, post-flush and post-encode re-checks, `applyFrameModuleState`, `rasterKeyOwner`) is key-aware through the single resolver.
- The handler's post-encode check compares `postEncodeScripted` against the pre-flush `scripted` snapshot in both directions after the post-encode `stillValid` guard and before `const payload`; the scripted-branch pre-purge ownership guard is removed as subsumed by the post-encode check plus the purge-zero stale guard.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (GREEN verify)
- **Issue:** The plan's `<verify>` commands pass `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but the pnpm filter runs with cwd `app/`, so Vitest cannot resolve those paths.
- **Fix:** Invoked the same verify commands with `src/...` paths (identical files); the RED evidence records use the `src/...` command forms and an absolute repo-root JUnit output path so the reports land in `.gsd/tdd-evidence/66-08/`. No source files changed for this.
- **Files modified:** none (invocation only)
- **Verification:** Task 1 verify 1 file / 23 tests passed; Task 2 verify 2 files / 36 tests passed; Task 3 verify 2 files / 515 tests passed; final verify 4 files / 551 tests passed plus `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

---

**Total deviations:** 1 auto-fixed (1 blocking invocation adaptation)
**Impact on plan:** No scope creep, no dependency added, no CSS/layout assertion, no Phase 67/68 scope; all changes stay within the plan's six files.

## Issues Encountered

- Task 1 RED evidence: ran `src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-08/red-task1.junit.xml` (exit code 1, 23 tests / 1 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-08/red-task1.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`). The sole failure was the new survivor-serial test (`expected 1 to be 3` at `aquarelleRecordState.purge.test.ts:250`); the 22 pre-existing purge tests stayed green.
- Task 2 RED evidence: ran `src/components/physic-paint/view/frameScriptOwnership.test.ts` and `src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-08/red-task2.junit.xml` (exit code 1, 36 tests / 4 failed / 0 errors); classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-08/red-task2.json`, self-ignored). All four failures were new 66-08 assertions (`expected 'watercolor' to be null`) against the frame-only resolver; the 7 pre-existing ownership tests and all 23 purge tests stayed green.
- Task 3 RED evidence: ran `src/components/physic-paint/PhysicsPaintStudio.test.ts` and `src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-08/red-task3.junit.xml` (exit code 1, 515 tests / 2 failed / 0 errors); classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-08/red-task3.json`, self-ignored). The two failures were the two new pin tests (postEncodeScripted declaration/guard absent; pre-purge ownership guard still present); the contract test and all pre-existing Studio pins stayed green.

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-18 mitigated (`purgeAquarelleFrameScript` deletes the frame serial counter only when no same-frame non-Dry event survives; the survivor-serial test pins the untouched survivor serial and the next stroke continuing above it); T-66-19 mitigated (`hasAquarelleScriptForKey` requires a non-deleted same-frame stroke unanchored or anchored to the cell's keyId, anchored-other-key tests return null, unanchored legacy strokes still own any real key, and the single resolver feeds the handler and module-state consumers); T-66-20 mitigated (`postEncodeScripted` compared against the pre-flush `scripted` value after `encodeWebpFrame` and before payload/purge/commit; source pins assert the declaration, guard, ordering and the subsumed pre-purge check's absence); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **Task 1 RED commit:** `7eace4023` (`test(66-08): add failing test for key-scoped purge survivor serial counter`) — 1 file / 23 tests / 1 failed / 0 errors; target test `66-05 key-scoped purgeAquarelleFrameScript > keeps the frame serial counter while a same-frame survivor remains, so the next stroke continues above it (WR-01)`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-08/red-task1.json`, self-ignored).
- **Task 1 GREEN commit:** `3d6b68c7a` (`fix(66-08): keep the frame serial counter while same-frame purge survivors remain`) — descends from `7eace4023`; `src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` 23 tests passed, `tsc --noEmit` exit 0.
- **Task 2 RED commit:** `8ac2ab389` (`test(66-08): add failing tests for key-aware script ownership`) — 2 files / 36 tests / 4 failed / 0 errors; target test `66-08 key-aware ownership (WR-01) > an anchored stroke owns its own key cell and never another key cell on the same frame`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-08/red-task2.json`, self-ignored).
- **Task 2 GREEN commit:** `2eb5a38a9` (`fix(66-08): make script ownership key-aware through hasAquarelleScriptForKey`) — descends from `8ac2ab389`; 2 files / 36 tests passed (ownership + purge), `tsc --noEmit` exit 0.
- **Task 3 RED commit:** `93b4afc4f` (`test(66-08): add failing pins for the post-encode ownership re-check`) — 2 files / 515 tests / 2 failed / 0 errors; target test `66-08 Paint handler post-encode script ownership re-check (WR-02) > re-checks script ownership after encode in both directions before payload/purge/commit (WR-02)`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-08/red-task3.json`, self-ignored).
- **Task 3 GREEN commit:** `588828383` (`fix(66-08): re-check script ownership after encode in both directions`) — descends from `93b4afc4f`; 2 files / 515 tests passed (Studio pins + contract), `tsc --noEmit` exit 0.
- **REFACTOR:** none committed (not needed).
- **Final verify:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts src/components/physic-paint/view/frameScriptOwnership.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` — 4 files / 551 tests passed, exit 0.
- **Plan type:** `type: execute` (not a `type: tdd` plan); the per-task RED/GREEN gate sequence above was followed regardless.

## Next Phase Readiness

- WR-01 is closed: a key-scoped purge no longer clears the shared frame serial counter while a same-frame survivor remains, and script ownership is key-aware through `hasAquarelleScriptForKey` / `resolveFrameScriptOwner` so the handler's scripted branch and the key-scoped purge agree per key.
- WR-02 is closed: the Paint handler re-evaluates script ownership after the decode/encode awaits for both directions and fails closed with `"The key's script changed — nothing changed."` before any payload, purge, CAS write or durable-base delete; the subsumed pre-purge re-check is removed while the purge-zero stale guard stays.
- `hasAquarelleScriptForFrame` stays frame-only for its other consumers; no dependency, CSS/layout assertion or Phase 67/68 scope was added.
- Live Studio UAT remains the authority for D3 (a stroke arriving during the decode/encode awaits on a live key), marked `human_judgment: true`.
- Verify is green: 4 files / 551 tests passed and `tsc --noEmit` exit 0.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-17*

## Self-Check: PASSED

- All 6 modified source/test files and this SUMMARY exist.
- All 6 task commits (`7eace4023`, `3d6b68c7a`, `8ac2ab389`, `2eb5a38a9`, `93b4afc4f`, `588828383`) are ancestors of HEAD.
