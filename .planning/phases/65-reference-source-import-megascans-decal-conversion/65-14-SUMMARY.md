---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 14
subsystem: decal-conversion-picker-batch-registration
tags: [preact, signals, decal-conversion, cancellation, batch-registration, tdd, vitest]
requires:
  - phase: 65-12
    provides: "TS registerDecalConversionBatch seam over register_decal_conversion_batch with a copied paths array"
  - phase: 65-09
    provides: "picker conversion run holder, cancel across the post-conversion refresh window and inline progressbar"
provides:
  - "Picker beginDecalConversionBatch optional port awaited with the json paths after the importDecalPacks availability check and before creating the conversion run, setting converting status, subscribing to progress or calling importDecalPacks; a rejected registration falls into the existing outer catch and shows the error status"
  - "PhysicsPaintStudio referencePicker beginDecalConversionBatch port awaiting registerDecalConversionBatch(paths) and throwing new Error(result.error) on a non-ok result, with the registerDecalConversionBatch import"
affects: [65-13]
actuals:
  tokens: 2334
  tasks: 1
  commits: 2
plan_head_before: dfb0005b67052d67e94ae7bf3f4295eb5ab237fa
plan_head_after: 7d9c5cd1b4c5b92fd976d8fccb1489341eb3ffde
tech-stack:
  added: []
  patterns:
    - "Optional async guard port: the picker awaits ports.beginDecalConversionBatch?.(jsonPaths) after the importDecalPacks availability check and before creating the ConversionRun, so pending registration keeps status non-converting, converting false and importDecalPacks uncalled; a rejection flows into the existing outer catch"
    - "Studio referencePicker port order: beginDecalConversionBatch sits between importDecalPacks and refreshLibrary, awaiting registerDecalConversionBatch(paths) and throwing new Error(result.error) when not ok"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "beginDecalConversionBatch is an optional port so existing 65-03 conversion tests without the port keep passing"
  - "The picker awaits beginDecalConversionBatch?.(jsonPaths) after the importDecalPacks availability check and before creating the ConversionRun; a rejected registration lands in the existing outer catch as error status and finally resets importing"
  - "PhysicsPaintStudio places beginDecalConversionBatch right after importDecalPacks and before refreshLibrary so the existing refreshDecalLibrary block pin (forbidding throw) stays intact; the port throws new Error(result.error) on non-ok"
  - "The existing decalConversion import-line pin is updated to include registerDecalConversionBatch"
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "The picker awaits an optional beginDecalConversionBatch port with the json paths before converting; while pending status is not converting, converting is false and importDecalPacks is uncalled; on resolve converting appears and importDecalPacks receives the json paths; a rejected registration shows the error status without converting"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c14) awaits beginDecalConversionBatch with the json paths before converting and calling importDecalPacks"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c15) a rejected beginDecalConversionBatch falls into the outer catch and shows the error status"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (530 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "PhysicsPaintStudio imports registerDecalConversionBatch from decalConversion and passes beginDecalConversionBatch in the referencePicker ports, awaiting registerDecalConversionBatch(paths) and throwing new Error(result.error) on a non-ok result"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-06 reference picker decal wiring (D-01/D-03/D-12/D-14/D-15/D-16/D-17) > wires beginDecalConversionBatch to registerDecalConversionBatch and throws a non-ok registration"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit"
        status: pass
    human_judgment: false
duration: 3min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 14: Picker Batch Registration Before Converting and Studio Registration Port Summary

**The reference picker awaits registerDecalConversionBatch via an optional beginDecalConversionBatch port before showing converting or converting packs, and PhysicsPaintStudio wires the port to the Rust cancel-registry registration seam, throwing on a non-ok result**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-15T15:40:55Z
- **Completed:** 2026-12-15T15:43:53Z
- **Tasks:** 1
- **Files modified:** 4

## Accomplishments

- `BackgroundAssetPickerPorts` gained an optional `beginDecalConversionBatch(paths: readonly string[]): Promise<void>` port; the `importImages` reference branch awaits it with the json paths after the `importDecalPacks` availability check and before creating the `ConversionRun`, setting the converting status, subscribing to progress or calling `importDecalPacks`. While the registration promise is pending the status stays non-converting, `converting` is false and `importDecalPacks` is not called; a rejected registration falls into the existing outer catch, shows the error status and the `finally` resets importing. Existing conversion tests without the port keep passing because the port is optional.
- `PhysicsPaintStudio` imports `registerDecalConversionBatch` from `decalConversion` and passes `beginDecalConversionBatch` in the `referencePicker` ports: it awaits `registerDecalConversionBatch(paths)` and throws `new Error(result.error)` when the result is not ok.
- Tests pin the pending-registration state, the converting-after-resolve state with `importDecalPacks` called once with the json paths only, the rejected-registration error path, and the Studio wiring via `requireReferenceMarkers` (port markers plus the `decalConversion` import).

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Pickers await batch registration before converting; Studio wires the registration port** - `66e7b0b1a` (test)
2. **Task 1 (GREEN): Pickers await batch registration before converting; Studio wires the registration port** - `7d9c5cd1b` (fix)

**Plan metadata:** final `docs(65-14)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` - optional `beginDecalConversionBatch` port on `BackgroundAssetPickerPorts` and the `await ports.beginDecalConversionBatch?.(jsonPaths)` before the conversion run is created.
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` - `ConversionPickerPorts.beginDecalConversionBatch` plus rows `(c14)` (deferred registration: pending state, converting after resolve, port called once with json paths only, `importDecalPacks` called once with json paths) and `(c15)` (rejected registration: error status, no conversion, importing reset).
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - `registerDecalConversionBatch` added to the `decalConversion` import; `beginDecalConversionBatch` port on `referencePicker` awaiting `registerDecalConversionBatch(paths)` and throwing `new Error(result.error)` when not ok.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - `wires beginDecalConversionBatch to registerDecalConversionBatch and throws a non-ok registration` source-pin test; the existing `decalConversion` import-line pin updated to include `registerDecalConversionBatch`.

## Decisions Made

- `beginDecalConversionBatch` is an optional port so existing 65-03 conversion tests without the port keep passing.
- The picker awaits `beginDecalConversionBatch?.(jsonPaths)` after the `importDecalPacks` availability check and before creating the `ConversionRun`; a rejected registration lands in the existing outer catch as error status and `finally` resets importing.
- `PhysicsPaintStudio` places `beginDecalConversionBatch` right after `importDecalPacks` and before `refreshLibrary` so the existing `refreshDecalLibrary` source-pin block (which forbids `throw`) stays intact; the port throws `new Error(result.error)` on non-ok.
- The existing `decalConversion` import-line pin is updated to include `registerDecalConversionBatch`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated the existing decalConversion import-line pin**
- **Found during:** Task 1 GREEN verification
- **Issue:** The existing 65-03 Studio source-pin test asserted the exact old `decalConversion` import line; adding the plan-mandated `registerDecalConversionBatch` import broke it. A first port placement after `cancelDecalImport` also fell inside the `refreshDecalLibrary` block slice pin (which forbids `throw new`/`throw Error`).
- **Fix:** Updated the pinned import string to include `registerDecalConversionBatch`, and placed the `beginDecalConversionBatch` port after `importDecalPacks` and before `refreshLibrary` (outside the pinned `refreshDecalLibrary` slice).
- **Files modified:** `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`, `app/src/components/physic-paint/PhysicsPaintStudio.tsx`
- **Verification:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 530 passed; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Committed in:** `7d9c5cd1b` (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary to keep the existing source-pin tests truthful after the plan-mandated import and port addition. No scope creep.

## Issues Encountered

- The first TAP capture of the c14 RED used `-t "(c14) awaits..."`, where the parentheses are regex groups that matched zero tests (all 55 skipped, exit 0). Reran with the parenthesis-free substring `-t "awaits beginDecalConversionBatch with the json paths before converting"` producing exit 1 with `not ok 44` on the c14 test; classifier verdict `RED_EVIDENCE_OK`.
- The first GREEN verify failed the two Studio source-pin slices described in Deviations (exact import line, `refreshDecalLibrary` block forbidding throw); both were resolved before the GREEN commit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 65 gap-closure plan set complete (65-14 is the last plan): the picker can no longer show converting before batch registration exists, so a cancel can only land on paths registered in the current batch (T-65-44 mitigated).
- Verification is green: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (530 passed), `pnpm --filter efx-motion-editor exec tsc --noEmit` (exit 0). No blockers.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-44 mitigated by the awaited optional registration port in the picker and the Studio wiring that awaits `registerDecalConversionBatch` and throws on non-ok; T-65-SC no dependency added.

## TDD Gate Compliance

- **Task 1 RED:** `66e7b0b1a` (`test(65-14): add failing picker batch registration and Studio wiring tests`) — full pair run failed the 3 planned rows (`c14`, `c15`, Studio wiring) with 527 passed; narrowed TAP record `.gsd/tdd-evidence/65-14/task1-red.json` — `./node_modules/.bin/vitest run --reporter=tap-flat -t "awaits beginDecalConversionBatch with the json paths before converting" src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` exit 1, target test `src/components/physic-paint/view/BackgroundAssetPickerView.test.ts > BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c14) awaits beginDecalConversionBatch with the json paths before converting and calling importDecalPacks` (AssertionError at BackgroundAssetPickerView.test.ts:1346: expected "spy" to be called 1 times, but got 0 times); classifier `gsd_run check tdd-red-evidence .gsd/tdd-evidence/65-14/task1-red.json --raw` verdict `RED_EVIDENCE_OK`, reason `target_test_failed`, `report_errors: []`.
- **Semantic assessment:** The c14 RED fails with an AssertionError inside the test body because the controller never calls `beginDecalConversionBatch`; the full-file RED failed the two new picker rows and the new Studio wiring row on missing port call / missing studio source markers, with no fixture, setup or import fault.
- **Task 1 GREEN:** `7d9c5cd1b` (`fix(65-14): await decal batch registration before converting and wire Studio port`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 530 passed; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **REFACTOR:** none committed (not needed).

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` found on disk.
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` found on disk.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` found on disk.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` found on disk.
- `65-14-SUMMARY.md` found on disk.
- All 2 task commits found in HEAD ancestry: `66e7b0b1a`, `7d9c5cd1b`.
