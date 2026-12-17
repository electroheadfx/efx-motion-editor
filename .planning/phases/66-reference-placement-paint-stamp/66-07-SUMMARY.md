---
phase: 66-reference-placement-paint-stamp
plan: 07
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, photo-reference, paint-stamp, tdd, vitest, decode-cache]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-06 referenceDecoded availability input, REFERENCE_DECODE_REASON and Studio availability decode wiring (the CR-01 render-body probe)"
  - phase: 66-reference-placement-paint-stamp
    provides: "66-02 resolveReferencePaintPresentation ordered availability matrix; 66-05 handler call-time fail-closed guards; 66-03 referencePresentation import allowlist"
provides:
  - "physicPaintStore terminal decode-failure latch _compositorDecodeFailed (keyed by buildFrameBytesToken), exported DecodedImageStatus type and pure-read physicPaintStore.getDecodedImageStatus(bytes) returning 'ready' | 'pending' | 'failed'"
  - "referencePaintPresentation.ts ReferenceDecodeStatus union, exported REFERENCE_DECODE_FAILED_REASON ('Reference image could not be decoded') and tri-state referenceDecodeStatus input ordered after sourceMissing and before the cell/key/hidden/opacity/playback/ready/lock checks"
  - "Studio gated narrow leaf decode probe (referencePaintDecodeGate && referencePaintSourceBytes, useSignal probe, physicPaintVersion in the effect dep array) and derived referencePaintReferenceDecode feeding the resolver input and the referenceDialogPropsMemo deps — no getDecodedImage in the render body"
affects:
  - 67
  - 68
actuals:
  tokens: 7148
  tasks: 2
  commits: 4
plan_head_before: a73a92b1ccbeb3c875834dfd0b68db16a734e99a
plan_head_after: 79800bf9fd733893e5e3583f4085fa6c5405901a
tech-stack:
  added: []
  patterns:
    - "Terminal decode-failure latch in the shared decode cache: a failed buildFrameBytesToken is recorded once, so a reactive reader re-firing on physicPaintVersion can never re-arm a decode or loop; cleared by reset() and source re-registration with new bytes"
    - "Pure-read decode status API (getDecodedImageStatus) beside the side-effecting decode kick (getDecodedImage): the status read never starts a decode and never bumps physicPaintVersion"
    - "Gated narrow leaf probe in the Studio: useEffect gated on referenceDialogOpen.value && referencePaintVisibleInStudio with physicPaintVersion in its dep array, publishing { bytes, status } through a useSignal probe only on bytes/status change; render derives 'ready' when the gate is off, the probe status when bytes match, else 'pending'"
key-files:
  created: []
  modified:
    - app/src/stores/physicPaintStore.ts
    - app/src/stores/physicPaintStore.test.ts
    - app/src/components/physic-paint/view/referencePaintPresentation.ts
    - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "DecodedImageStatus is a store-local exported type (not imported from a component view) and structurally identical to the view's ReferenceDecodeStatus; no store-to-view import was added"
  - "_compositorDecodeFailed is consulted right after the frameLru hit and before the in-flight guard so a latched failed token returns null with no decode kick and no physicPaintVersion bump; the catch arm latches the token while keeping the decode.fail counter and the finally version bump"
  - "registerReferenceSourceImage clears the previous bytes' token latch only when the incoming bytes token differs (same-token registration still early-returns untouched); reset() includes _compositorDecodeFailed.size in its early-return guard and clears the set"
  - "REFERENCE_DECODE_FAILED_REASON is a local exported constant in referencePaintPresentation.ts so the module keeps its single ./rasterKeyPresentation import; the failed guard runs before the non-ready (pending) guard, both after sourceMissing"
  - "The Studio render-body getDecodedImage probe is replaced by a gated leaf useEffect that calls getDecodedImage once (the only gated decode kick), reads getDecodedImageStatus, and writes the probe signal only when bytes or status differ; referencePaintReferenceDecode is 'ready' when the gate is off so HIDDEN_REASON still wins over decode state"
  - "The handler's call-time fail-closed guard ('The reference image is not ready — nothing changed.') is untouched; the availability matrix is a reflection only"
patterns-established:
  - "Terminal failure latch in a shared decode cache paired with a pure-read status accessor and an idempotent signal probe — the loop-safe pattern for reactive decode-readiness UI"
  - "Narrow leaf effect with a version clock in the dep array and an idempotent signal write (bytes/status compare) mirroring the PhysicsPaintReferenceTransformHandles leaf pattern"
requirements-completed: [PROJ-04, PROJ-06, PROJ-12]
coverage:
  - id: D1
    description: "physicPaintStore latches a failed decode token terminally (no re-decode, no version bump), exposes pure-read getDecodedImageStatus returning 'ready' | 'pending' | 'failed', and clears the latch on reset() and registerReferenceSourceImage with new bytes"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#physicPaintStore > getFlattenedFrame > 66-07 decode failure latch and decode status > reports pending then ready for a resolved decode with a single decode call"
        status: pass
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#physicPaintStore > getFlattenedFrame > 66-07 decode failure latch and decode status > latches a rejected decode as failed and never re-starts the decode"
        status: pass
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#physicPaintStore > getFlattenedFrame > 66-07 decode failure latch and decode status > reset clears the failure latch"
        status: pass
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#physicPaintStore > getFlattenedFrame > 66-07 decode failure latch and decode status > re-registering a source with new bytes clears the previous token latch"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts (147 tests passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "resolveReferencePaintPresentation takes tri-state referenceDecodeStatus: pending returns REFERENCE_DECODE_REASON ('Reference image is still decoding'), failed returns the exported REFERENCE_DECODE_FAILED_REASON ('Reference image could not be decoded'), ordered after sourceMissing and before the cell/key/hidden/opacity/playback/ready/lock checks"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > disables with Reference image could not be decoded when the decode failed"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > disables with Reference image is still decoding while the decode is pending"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > resolves precedence pairs to the earlier check in the documented order"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts (16 tests passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Studio never calls getDecodedImage in its render body: a gated narrow useEffect (referenceDialogOpen.value && referencePaintVisibleInStudio) kicks the decode once for the verdict bytes, reads getDecodedImageStatus and publishes { bytes, status } through a useSignal probe; referencePaintReferenceDecode ('ready' when the gate is off, probe status when bytes match, else 'pending') feeds the resolver input and the dialog memo deps"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > gates decode readiness behind a narrow leaf effect and never probes getDecodedImage in the render body"
        status: pass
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
    rationale: "Source pins prove the gated leaf probe, the single getDecodedImage( call inside the effect and the derived status wiring, and the store tests prove loop termination at the decode cache; the live Studio behavior (failed reference showing the could-not-be-decoded reason without a decode/re-render spin, Paint enabling once the shared decode settles) needs live UAT."
  - id: D4
    description: "referencePaintPresentation.ts keeps its single ./rasterKeyPresentation import, the handler call-time fail-closed guard is untouched, no new dependency or CSS/layout assertion is added, and no Phase 67/68 scope is introduced"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: module import allowlists (66-03 D-16, PROJ-12) > referencePaintPresentation.ts imports only from ./rasterKeyPresentation"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > imports READY_REASON and MUTATION_REASON from rasterKeyPresentation without duplicating the literals"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > keeps the Studio handler call-time fail-closed guards intact (T-66-05)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit (4 files, 675 tests passed, exit 0)"
        status: pass
    human_judgment: false
duration: 3 min
completed: 2026-12-17
status: complete
---

# Phase 66 Plan 07: Reference Decode Failure Latch and Gated Studio Decode Probe Summary

**Failed reference decodes now latch terminally per bytes token in the shared store, Paint availability reports a tri-state decode readiness with a dedicated could-not-be-decoded reason, and the Studio probes the decode cache only inside a gated leaf effect driven by physicPaintVersion — closing the CR-01 decode/re-render loop**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-17T10:14:57Z
- **Completed:** 2026-12-17T10:18:05Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- `physicPaintStore` gained a terminal `_compositorDecodeFailed` latch keyed by `buildFrameBytesToken`, a pure-read `getDecodedImageStatus(bytes)` returning `'ready' | 'pending' | 'failed'`, and latch clearing in `reset()` and `registerReferenceSourceImage` when the source bytes change — `_compositorDecode` returns `null` for a latched token without starting another decode or bumping `physicPaintVersion`.
- `referencePaintPresentation.ts` now takes a tri-state `referenceDecodeStatus` with exported `REFERENCE_DECODE_FAILED_REASON` (`'Reference image could not be decoded'`) ordered after `sourceMissing` and before every cell/key/hidden/opacity/playback/ready/lock check; `pending` still returns `REFERENCE_DECODE_REASON`.
- The Studio render body no longer calls `getDecodedImage`: a narrow `useEffect` gated on `referenceDialogOpen.value && referencePaintVisibleInStudio` with `physicPaintVersion.value` in its dep array kicks the shared decode once, reads `getDecodedImageStatus`, and publishes `{ bytes, status }` through a `useSignal` probe only on change; derived `referencePaintReferenceDecode` feeds the resolver input and the `referenceDialogPropsMemo` deps.
- Loop termination is structural: a failed token is latched before the finally version bump re-fires the effect, which publishes `'failed'` once and never re-arms a decode; a gate-off surface (dialog closed / reference hidden) never kicks a decode and reports `'ready'` so `HIDDEN_REASON` still wins.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1: Decode failure latch and getDecodedImageStatus in physicPaintStore** - `71b905962` (test RED), `adf7c3dfc` (fix GREEN)
2. **Task 2: Tri-state availability decode readiness and gated Studio leaf decode probe** - `8291e4e0c` (test RED), `79800bf9f` (fix GREEN)

**Plan metadata:** final `docs(66-07)` commit (SUMMARY + STATE + ROADMAP + phase 66-BEADS artifact).

## Files Created/Modified

- `app/src/stores/physicPaintStore.ts` - `DecodedImageStatus` export, `_compositorDecodeFailed` latch, latch check in `_compositorDecode` (after the LRU hit, before the in-flight guard), latch add in the catch arm, `getDecodedImageStatus(bytes)` beside `getDecodedImage`, latch clearing in `registerReferenceSourceImage` (new bytes) and `reset()` (guard + clear)
- `app/src/stores/physicPaintStore.test.ts` - nested `66-07 decode failure latch and decode status` describe: ready/pending transitions with a single decode call, rejected decode latched as failed with no second decode, reset clearing, re-registration clearing
- `app/src/components/physic-paint/view/referencePaintPresentation.ts` - `ReferenceDecodeStatus` type, `REFERENCE_DECODE_FAILED_REASON`, `referenceDecodeStatus` input field, failed and non-ready guards ordered after `sourceMissing`; still imports only `./rasterKeyPresentation`
- `app/src/components/physic-paint/view/referencePaintPresentation.test.ts` - `VALID` uses `referenceDecodeStatus: 'ready'`, pending test, new failed-reason test, precedence pairs expanded to 16 entries (sourceMissing > failed > pending > cell/hidden)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - render-body probe removed; `referencePaintDecodeGate`, `referencePaintSourceBytes`, typed `useSignal` probe, gated leaf `useEffect` (deps gate/bytes/version, idempotent bytes+status write), derived `referencePaintReferenceDecode`; resolver input `referenceDecodeStatus: referencePaintReferenceDecode` and matching memo dep; import extended with `type ReferenceDecodeStatus`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated resolver import pin, structural-lock exact resolve string, availability pins and memo-dep loop entry; new gated-leaf-effect pin test (single `getDecodedImage(` and single `getDecodedImageStatus(` inside the effect, no render-body probe)

## Decisions Made

- `DecodedImageStatus` is a store-local exported type, structurally identical to `ReferenceDecodeStatus` in the view — no store-to-view import.
- The latch is checked right after the `frameLru` hit and before the in-flight guard, so a failed token returns `null` with no decode kick and no `physicPaintVersion` bump; the catch arm latches the token while keeping the `decode.fail` counter and the unchanged finally version bump.
- `registerReferenceSourceImage` clears the previous token's latch only when the incoming bytes token differs; `reset()` accounts for `_compositorDecodeFailed.size` in its early-return guard and clears the set.
- `REFERENCE_DECODE_FAILED_REASON` is a local exported constant so `referencePaintPresentation.ts` keeps its single `./rasterKeyPresentation` import; the failed guard runs before the non-ready (pending) guard, both after `sourceMissing`.
- The Studio derives `referencePaintReferenceDecode` as `'ready'` when the gate is off, the probe status when probe bytes match the verdict bytes, else `'pending'`; the effect's signal write is guarded by a bytes+status compare so it cannot loop.
- The handler's call-time fail-closed guard (`'The reference image is not ready — nothing changed.'`) is untouched; availability remains a reflection only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's `<verify>` commands pass `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but the pnpm filter runs with cwd `app/`, so Vitest cannot resolve those paths.
- **Fix:** Invoked the same verify commands with `src/...` paths (identical files); the RED evidence records use the `src/...` command forms and an absolute repo-root JUnit output path so the reports land in `.gsd/tdd-evidence/66-07/`. No source files changed for this.
- **Files modified:** none (invocation only)
- **Verification:** Task 1 verify 1 file / 147 tests passed; Task 2 verify 3 files / 528 tests passed; final verify 4 files / 675 tests passed plus `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

---

**Total deviations:** 1 auto-fixed (1 blocking invocation adaptation)
**Impact on plan:** No scope creep, no dependency added, no Phase 67/68 scope; all changes stay within the plan's six files.

## Issues Encountered

- Task 1 RED evidence: ran `src/stores/physicPaintStore.test.ts` with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-07/red-task1.junit.xml` (exit code 1, 147 tests / 4 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-07/red-task1.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`). All four failures are the new tests calling the not-yet-added `getDecodedImageStatus` (`physicPaintStore.getDecodedImageStatus is not a function`) — expected RED for a new store method; no pre-existing test failed.
- Task 2 RED evidence: ran the three verify files with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-07/red-task2.junit.xml` (exit code 1, 528 tests / 15 failed / 0 errors); `gsd_run check tdd-red-evidence .gsd/tdd-evidence/66-07/red-task2.json --raw` returned `RED_EVIDENCE_OK` (`target_test_failed`).
- The old `getDecodedImage` substring pin was tightened to `/getDecodedImage\(/g` so the new `getDecodedImageStatus(` call is not double-counted; the pin now asserts exactly one `getDecodedImage(` and one `getDecodedImageStatus(` inside the gated effect.

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-16 mitigated (failed token latched in `_compositorDecodeFailed` with no new decode or version bump, `getDecodedImageStatus` pure read, Studio `getDecodedImage` only inside the gated `useEffect` with the bytes/status-guarded probe write, store tests pin the single-decode-after-failure and Studio pins assert one `getDecodedImage(` call inside the effect); T-66-17 mitigated (tri-state `referenceDecodeStatus` maps pending to `REFERENCE_DECODE_REASON` and failed to exported `REFERENCE_DECODE_FAILED_REASON`, precedence pairs pin both against neighbouring checks); T-66-SC satisfied (no dependency added).

## TDD Gate Compliance

- **Task 1 RED commit:** `71b905962` (`test(66-07): add failing test for decode failure latch and decode status`) — 1 file / 147 tests / 4 failed / 0 errors; target tests `physicPaintStore > getFlattenedFrame > 66-07 decode failure latch and decode status > ...`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-07/red-task1.json`, self-ignored). All four new tests fail on `physicPaintStore.getDecodedImageStatus is not a function` (expected RED for the new method); the 143 pre-existing tests stayed green.
- **Task 1 GREEN commit:** `adf7c3dfc` (`fix(66-07): latch failed decodes and expose getDecodedImageStatus`) — descends from `71b905962`; `src/stores/physicPaintStore.test.ts` 147 tests passed, `tsc --noEmit` exit 0.
- **Task 2 RED commit:** `8291e4e0c` (`test(66-07): add failing tests for tri-state decode availability and gated Studio probe`) — 3 files / 528 tests / 15 failed / 0 errors; target tests include `resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06) > disables with Reference image could not be decoded when the decode failed` and `66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > gates decode readiness behind a narrow leaf effect and never probes getDecodedImage in the render body`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-07/red-task2.json`, self-ignored). Failures were the updated resolver/pin assertions and the new gated-effect pin; the contract test and pre-existing Studio tests stayed green.
- **Task 2 GREEN commit:** `79800bf9f` (`fix(66-07): tri-state decode availability and gated Studio leaf decode probe`) — descends from `8291e4e0c`; 4 files / 675 tests passed (full plan verify), `tsc --noEmit` exit 0.
- **REFACTOR:** none committed (not needed).
- **Final verify:** `pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` — 4 files / 675 tests passed, exit 0.
- **Plan type:** `type: execute` (not a `type: tdd` plan); the per-task RED/GREEN gate sequence above was followed regardless.

## Next Phase Readiness

- CR-01 is closed: the shared decode cache latches failures terminally, the availability matrix is tri-state with the exported failed reason, and the Studio probes decode readiness only via the gated leaf effect with a loop-safe signal write.
- `referencePaintPresentation.ts` keeps its single `./rasterKeyPresentation` import, the handler call-time guard and the existing `'The reference image is not ready — nothing changed.'` copy are untouched, and no dependency, CSS/layout assertion or Phase 67/68 scope was added.
- Live Studio UAT remains the authority for D3 (failed reference shows the could-not-be-decoded reason without a decode spin; Paint enables once the shared decode settles), marked `human_judgment: true`.
- Verify is green: 4 files / 675 tests passed and `tsc --noEmit` exit 0.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-17*

## Self-Check: PASSED

- All 6 modified source/test files and this SUMMARY exist.
- All 4 task commits (`71b905962`, `adf7c3dfc`, `8291e4e0c`, `79800bf9f`) are ancestors of HEAD.
