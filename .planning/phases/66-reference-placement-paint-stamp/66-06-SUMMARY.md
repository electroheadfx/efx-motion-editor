---
phase: 66-reference-placement-paint-stamp
plan: 06
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, photo-reference, paint-stamp, tdd, vitest]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-05 reference Paint handler semantic re-validation, stillOnTrack and key-scoped script purge"
  - phase: 66-reference-placement-paint-stamp
    provides: "66-02 Paint availability resolver and Studio availability wiring; 66-03 scripted-key confirmation"
provides:
  - "ReferencePaintAvailabilityInput.referenceDecoded (required) and exported REFERENCE_DECODE_REASON ('Reference image is still decoding') checked right after sourceMissing and before the cell/key/visibility checks"
  - "Studio availability block derives referencePaintSourceMissing and referencePaintReferenceDecoded from one referencePaintSourceVerdict read via the shared physicPaintStore.getDecodedImage cache and feeds referencePaintReferenceDecoded into the resolver input and dialog memo deps"
  - "PhysicsPaintPhotoReferenceDialog confirmation is gated by paintDisabled in confirmationOpen, the reset effect (deps include paintDisabled), confirmPaint early return and the natively disabled Paint key confirm button"
affects:
  - 67
  - 68
actuals:
  tokens: 1573
  tasks: 2
  commits: 4
plan_head_before: b2181d5a1531fe1f01d14f9b6e6b875bf9afa763
plan_head_after: 32d21409f2d8b6eda846de5eaafa0aab57a7e69d
tech-stack:
  added: []
  patterns:
    - "Decode readiness as an ordered availability-matrix input fed by the shared getDecodedImage cache (no per-render decode), with the verdict read once in the Studio"
    - "Confirmation gated by the same derived paintDisabled as the Paint button: derivation check, reset-effect dependency, confirmPaint early return and native disabled on the confirm button"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/referencePaintPresentation.ts
    - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "REFERENCE_DECODE_REASON is a local exported constant in referencePaintPresentation.ts so the module keeps its single ./rasterKeyPresentation value import; the decode guard runs right after sourceMissing so sourceMissing outranks it and it outranks cell/key/visibility/opacity/playback/ready/lock"
  - "Studio computes referencePaintSourceVerdict once (null when referenceDialogLayerId is null) and derives referencePaintSourceMissing and referencePaintReferenceDecoded from it via physicPaintStore.getDecodedImage(verdict.bytes) — the shared decode-once cache, never a new decode"
  - "referencePaintReferenceDecoded is added to the referenceDialogPropsMemo dependency list right after referencePaintSourceMissing so decode completion (physicPaintVersion bump) re-resolves the dialog bundle"
  - "PhysicsPaintPhotoReferenceDialog calls the controller hook right after the ref declarations (unconditional, before the early return) so paintDisabled can be computed from paintAvailability ?? (!controller.hasSource || !onPaint) before confirmationOpen; the controller uses useSignal only, so preact/hooks indexing is unchanged"
  - "confirmPaint early-returns when paintDisabled and the Paint key confirm button is natively disabled with no title (paintReason stays only on the Paint button title)"
patterns-established:
  - "Availability-matrix inputs derived from one shared store verdict read (referencePaintSourceVerdict) instead of repeated lookups, with the derived decode flag in the memo dep list"
  - "Confirmation-state gating pattern: derive action-disabled before the confirmation value, reset the latched signal in an effect whose deps include the disabled flag, guard the confirm handler and bind native disabled on the confirm button"
requirements-completed: [PROJ-04, PROJ-06, PROJ-12]
coverage:
  - id: D1
    description: "resolveReferencePaintPresentation disables with the exported REFERENCE_DECODE_REASON ('Reference image is still decoding') when referenceDecoded is false, ordered after sourceMissing and before the cell/key/visibility/opacity/playback/ready/lock checks"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > disables with Reference image is still decoding while the shared decode cache is empty"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > resolves precedence pairs to the earlier check in the documented order"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts (15 tests passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Studio availability block computes referencePaintSourceVerdict once, derives referencePaintSourceMissing and referencePaintReferenceDecoded from it, passes referenceDecoded into the resolver and adds referencePaintReferenceDecoded to the dialog memo deps"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > imports the resolver and computes paintAvailability from live Studio state"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > passes paintAvailability through the referenceDialog bundle and re-resolves on every availability input"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#Physics Paint photo reference dialog structural lock (WR-03) > feeds the photo reference dialog from a memo whose input list carries no reveal term"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the single verdict read and the decoded flag wiring; the live Paint button enabling once the shared decode completes in the Studio needs live UAT."
  - id: D3
    description: "The scripted-key Paint confirmation requires !paintDisabled in confirmationOpen, the reset effect closes the latched signal when paintDisabled becomes true (dep included), confirmPaint early-returns when disabled and the Paint key confirm button renders disabled with no title"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog scripted-key Paint confirmation (66-03 D-09, PROJ-04) > closes the confirmation when paintAvailability flips disabled and never resurrects it"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog scripted-key Paint confirmation (66-03 D-09, PROJ-04) > latches the confirmation signal in a ref and uses the shared confirm classes (efx-preact-reactivity)"
        status: pass
    human_judgment: true
    rationale: "Runtime harness and source pins prove the close, non-resurrection, re-open and disabled confirm button; the live Studio flip (hide reference / opacity 0 / playback / lock while the confirmation is open) needs live UAT."
  - id: D4
    description: "The Studio handler call-time fail-closed guard and copy stay unchanged, referencePaintPresentation.ts keeps its single rasterKeyPresentation import, no new decode path or dependency was added, and no CSS/layout assertion is introduced"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > keeps the Studio handler call-time fail-closed guards intact (T-66-05)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: module import allowlists (66-03 D-16, PROJ-12) > referencePaintPresentation.ts imports only from ./rasterKeyPresentation"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts (4 files, 579 tests passed)"
        status: pass
    human_judgment: false
duration: 3 min
completed: 2026-12-16
status: complete
---

> **Superseded (2026-12-17, `451af6bf0`):** the scripted-key confirmation was removed at the user's request after live UAT — Paint stamps directly on scripted keys. The confirmation-gating pieces described below no longer exist; the availability resolver, decode-readiness tri-state and disabled reasons still stand. The render-body `getDecodedImage` probe described here is the CR-01 gap to be closed by 66-07.

# Phase 66 Plan 06: Reference Paint Availability Decode Readiness and Confirmation Gating Summary

**Paint availability now disables with a decode-readiness reason while the shared decode cache is empty, and an open scripted-key confirmation closes, cannot be confirmed and cannot resurrect when availability flips disabled**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-16T18:03:40Z
- **Completed:** 2026-12-16T18:06:58Z
- **Tasks:** 2
- **Files modified:** 6 (0 created, 6 modified)

## Accomplishments

- `referencePaintPresentation.ts`: `ReferencePaintAvailabilityInput` gains required `referenceDecoded: boolean` placed after `sourceMissing`; `REFERENCE_DECODE_REASON = 'Reference image is still decoding'` is exported; `resolveReferencePaintPresentation` checks it right after `sourceMissing` (before the empty/interpolated cell guards, key image, visibility, opacity, playback, ready and lock checks); the header order comment now names decode readiness right after the source. No new import — the only value import stays `./rasterKeyPresentation`.
- `referencePaintPresentation.test.ts`: `VALID` carries `referenceDecoded: true`; new decode-disabled test asserts `{ disabled: true, reason: 'Reference image is still decoding' }` and the exported constant; four precedence pairs pin that `hasSource` and `sourceMissing` outrank decode readiness and decode readiness outranks the cell/key/visibility checks; the import purity and shared-literal pins stay green.
- `PhysicsPaintStudio.tsx`: the availability block computes `referencePaintSourceVerdict` once (`referenceDialogLayerId === null ? null : physicPaintStore.getReferenceSourceFrameVerdict(referenceDialogLayerId, currentFrame)`), derives `referencePaintSourceMissing` from it (same expression, verdict read once), adds `referencePaintReferenceDecoded = referencePaintSourceVerdict !== null && physicPaintStore.getDecodedImage(referencePaintSourceVerdict.bytes) !== null`, passes `referenceDecoded: referencePaintReferenceDecoded` into `resolveReferencePaintPresentation` right after `sourceMissing`, and inserts `referencePaintReferenceDecoded` into the `referenceDialogPropsMemo` resolve dep list right after `referencePaintSourceMissing`. The handler's call-time fail-closed guard is untouched.
- `PhysicsPaintStudio.test.ts`: the old verdict-null availability pin is replaced by pins for the single `referencePaintSourceVerdict` declaration, the `referencePaintSourceMissing` and `referencePaintReferenceDecoded` expressions, the `referenceDecoded` resolver input and the single `getReferenceSourceFrameVerdict` / `getDecodedImage` reads; the memo-dep loop and the exact structural-lock resolve string include `referencePaintReferenceDecoded`.
- `PhysicsPaintPhotoReferenceDialog.tsx`: the controller hook call moves right after the ref declarations (unconditional) and `paintDisabled = paintAvailability ? paintAvailability.disabled : (!controller.hasSource || !onPaint)` is computed before `confirmationOpen`, which now requires `!paintDisabled`; the reset effect closes the latched signal when `paintDisabled` is true and depends on `[open, paintScripted, paintDisabled, paintTargetKeyId]`; `confirmPaint` early-returns when disabled; the Paint key confirm button renders `disabled={paintDisabled}` with no title. The later duplicate `paintDisabled` declaration is removed while `paintReason` and the destructured `hasSource` stay.
- `PhysicsPaintPhotoReferenceDialog.test.ts`: new runtime test proves an enabled scripted-key confirmation opens with a non-disabled, title-less confirm button, hides when `paintAvailability` flips to `{ disabled: true, reason: HIDDEN_REASON }`, is not resurrected after `hooks.flushEffects()` and re-rendering enabled, and reopens on a fresh Paint click without calling `onPaint`; new source pins cover the confirmationOpen expression, reset effect condition and deps, confirmPaint early return, single `controller.hasSource` `paintDisabled` declaration and the disabled confirm button markup.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1: Paint availability includes reference decode readiness** - `1607e8b2a` (test RED), `462233b72` (fix GREEN)
2. **Task 2: Scripted-key Paint confirmation closes and disables when availability flips** - `fb84dcb71` (test RED), `32d21409f` (fix GREEN)

**Plan metadata:** final `docs(66-06)` commit (SUMMARY + STATE + ROADMAP + REQUIREMENTS + phase 66-BEADS artifact).

## Files Created/Modified

- `app/src/components/physic-paint/view/referencePaintPresentation.ts` - `referenceDecoded` input field, exported `REFERENCE_DECODE_REASON`, ordered decode guard after `sourceMissing`, header order comment updated
- `app/src/components/physic-paint/view/referencePaintPresentation.test.ts` - `VALID` gains `referenceDecoded: true`, new decode-disabled test and four precedence pairs
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - single `referencePaintSourceVerdict` read, derived `referencePaintSourceMissing` and `referencePaintReferenceDecoded`, resolver input and memo dep
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated availability pins, memo-dep loop entry and structural-lock resolve string
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` - `paintDisabled` computed before `confirmationOpen`, `!paintDisabled` gate, reset-effect condition/dep, `confirmPaint` guard, disabled confirm button
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` - availability-flip runtime test and new source pins

## Decisions Made

- `REFERENCE_DECODE_REASON` is a local exported constant in `referencePaintPresentation.ts` (not imported from a new module) so the module keeps its single `./rasterKeyPresentation` value import; the decode guard runs right after `sourceMissing`.
- The Studio computes `referencePaintSourceVerdict` once and derives both `referencePaintSourceMissing` and `referencePaintReferenceDecoded` from it; `referencePaintReferenceDecoded` uses the shared `physicPaintStore.getDecodedImage` decode-once cache (no re-decode) and enters the dialog memo deps so a `physicPaintVersion` bump re-resolves availability.
- `paintDisabled` is derived before `confirmationOpen` from `paintAvailability.disabled` or `(!controller.hasSource || !onPaint)`; the controller call moves above the effects but consumes no `preact/hooks` slots (useSignal only), so the dialog harness indexing stays intact.
- The confirm button gets `disabled={paintDisabled}` and no title; `paintReason` remains solely on the Paint button's title.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's `<verify>` commands pass `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but the pnpm filter runs with cwd `app/`, so Vitest cannot resolve those paths.
- **Fix:** Invoked the same verify commands with `src/...` paths (identical files); the RED evidence records use the `src/...` command forms and an absolute repo-root JUnit output path so the reports land in `.gsd/tdd-evidence/66-06/`. No source files changed for this.
- **Files modified:** none (invocation only)
- **Verification:** Task 1 verify 3 files / 524 tests passed; Task 2 verify 2 files / 559 tests passed; final verify 4 files / 579 tests passed plus `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

---

**Total deviations:** 1 auto-fixed (1 blocking invocation adaptation)
**Impact on plan:** No scope creep, no dependency added, no Phase 67/68 scope; all changes stay within the plan's six files.

## Issues Encountered

- Task 1 RED evidence: ran the three verify files with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-06/red-task1.junit.xml` (exit code 1, 524 tests / 5 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-06/red-task1.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`).
- Task 2 RED evidence: ran the two verify files with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-06/red-task2.junit.xml` (exit code 1, 559 tests / 2 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-06/red-task2.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`).

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-14 mitigated (`referenceDecoded` is a required input, decode check ordered after `sourceMissing`, one `referencePaintSourceVerdict` read feeding `referencePaintSourceMissing`/`referencePaintReferenceDecoded`, memo dep added, precedence pairs pinned); T-66-15 mitigated (`!paintDisabled` in `confirmationOpen`, reset effect closes the latch with `paintDisabled` in the condition and deps, `confirmPaint` early return, confirm button natively disabled — runtime close/non-resurrection/re-open test plus source pins); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **Task 1 RED commit:** `1607e8b2a` (`test(66-06): add decode readiness availability tests and Studio wiring pins`) — 524 tests / 5 failed / 0 errors; target test `resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > disables with Reference image is still decoding while the shared decode cache is empty`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-06/red-task1.json`, self-ignored). Failures were assertion failures in the new decode-disabled test, the precedence pairs and the three Studio wiring pins; the contract test and the pre-existing tests stayed green.
- **Task 1 GREEN commit:** `462233b72` (`fix(66-06): include reference decode readiness in Paint availability`) — descends from `1607e8b2a`; 3 files / 524 tests passed, `tsc --noEmit` exit 0.
- **Task 2 RED commit:** `fb84dcb71` (`test(66-06): cover scripted-key confirmation gating by paintDisabled`) — 559 tests / 2 failed / 0 errors; target test `PhysicsPaintPhotoReferenceDialog scripted-key Paint confirmation (66-03 D-09, PROJ-04) > closes the confirmation when paintAvailability flips disabled and never resurrects it`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-06/red-task2.json`, self-ignored). Failures were assertion failures in the new availability-flip runtime test (confirm button lacked disabled) and the reset-effect dep source pin; Studio tests stayed green (504 passed).
- **Task 2 GREEN commit:** `32d21409f` (`fix(66-06): gate scripted-key Paint confirmation on paintDisabled`) — descends from `fb84dcb71`; 2 files / 559 tests passed, `tsc --noEmit` exit 0.
- **REFACTOR:** none committed (not needed).
- **Final verify:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` — 4 files / 579 tests passed, exit 0.
- **Plan type:** `type: execute` (not a `type: tdd` plan); the per-task RED/GREEN gate sequence above was followed regardless.

## Next Phase Readiness

- WR-01 (decode readiness part of Paint availability) and IN-03 (scripted-key confirmation closes and disables when availability flips) are closed with unit/runtime/source-contract evidence.
- Phase 66 gap-closure plan 66-06 is the final plan of the phase; the handler guard, script purge and placement/composite path were not touched beyond the availability wiring.
- Live Studio UAT remains the authority for D2 (Paint button re-enabling once the shared decode completes) and D3 (confirmation closing on a live availability flip), both marked `human_judgment: true`.
- Verify is green: 4 files / 579 tests passed and `tsc --noEmit` exit 0.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 6 modified source/test files and this SUMMARY exist.
- All 4 task commits (`1607e8b2a`, `462233b72`, `fb84dcb71`, `32d21409f`) are ancestors of HEAD.
