---
phase: 67-decal-relief-paper-grain
plan: 07
subsystem: watercolor-decal-relief
tags: [watercolor, paper-tooth, tooth-gate, relief, decal-relief, shaders, tdd, PROJ-15]
requires:
  - 67-02
  - 67-05
  - 67-06
provides:
  - "toothGate.ts: the shared thickness-gated paper-tooth gate executable spec — toothGate(above) = 1 - smoothstep(0, 1, above) on clamp01(above) (full tooth at 0, exactly 0 at 1, non-finite -> 0) and aboveComposite(mask, cover) = 1 - (1 - clamp01(mask)) * (1 - clamp01(cover)) (non-finite either input -> 1); imports nothing (PROJ-15 / D-06)"
  - "decalRelief.ts gated CPU mirror: decalReliefDeposit(height, paperHeight, depth, mask, cover = 0) gates the tooth by toothGate(aboveComposite(mask, cover)) (opaque mask or opaque cover -> depth * mask * height); depositDecalReliefIntoField(..., cover?: Float32Array) reads the per-texel coverage with a RangeError length guard before indexing (PROJ-15 / D-06)"
  - "shaders.ts ONE module-level TOOTH_GATE_GLSL const (glslFloat-interpolated DECAL_RELIEF_TOOTH_WEIGHT 0.25 / DECAL_RELIEF_PAPER_HEIGHT_MID 0.5 + float toothGate(float above){ return 1.0 - smoothstep(0.0, 1.0, above); }) interpolated after HEADER into BOTH reliefFS and decalReliefFS; reliefFS declares uCover/uTooth, adds the tooth line and writes o0 = vec4(uAmount * f * (1.0 + uTooth * tooth)); decalReliefFS declares uCover, computes the clamped above union and the gated c with toothGate(above)"
  - "Engine: drawRelief gains trailing tooth = 0 and binds uCover at unit 2 (this.cover.read.tex[0]) + uTooth after uAmount; brushRelief passes tooth 1; depositDecalRelief binds uCover at unit 2 after uPaper; Lift, reliefErode and reliefDig call literals stay byte-identical (tooth 0 exact neutral); this.drawRelief( count stays 5"
affects:
  - 67
actuals:
  tokens: 10503
  tasks: 2
  commits: 4
plan_head_before: 61a3a8f5abd481b4fc9247f7e807d6b7eabcc2d7
plan_head_after: 35f0e18e8c0fa8531ce1850b000267f839c5ff3f
tech-stack:
  added: []
  patterns:
    - "ONE shared GLSL snippet (module-level const interpolated into both shader bodies) backed by one TS executable spec module — no duplicated gate expression in either shader"
    - "Thickness-gated paper-tooth gate: toothGate(above) = 1 - smoothstep(0, 1, above) on the accumulated composite above the paper (union of decal mask and paint coverage); opaque -> gate 0, thin -> full tooth"
    - "Trailing default-0 uniform parameter (tooth: number = 0) keeps signed erode / Lift / reliefDig call sites byte-identical while the deposit passes tooth 1"
key-files:
  created:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
  modified:
    - packages/efx-watercolor/src/playground/decalRelief.ts
    - packages/efx-watercolor/src/playground/decalRelief.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/decalReliefEngine.test.ts
key-decisions:
  - "The gate curve is 1 - smoothstep(0, 1, above) on the coverage quantity (PROJ-15 / D-06 Claude's-discretion clause): full tooth at above 0, toothGate(0.5) = 0.5, exactly 0 at above 1; non-finite toothGate input fails closed to 0 and non-finite aboveComposite inputs map to 1 (opaque -> gate 0)."
  - "The gate input on the brush side is the existing coverage channel texture(uCover, vUv).x sampled directly (this.cover.read.tex[0], written by the dab chain before the relief slot); on the decal side it is the clamped union 1 - (1 - mask) * (1 - clamp(uCover.x, 0, 1)) of the placement mask and the paint coverage."
  - "The 67-04 tooth constants (0.25 weight, 0.5 paper-height mid) are interpolated once into TOOTH_GATE_GLSL via glslFloat — deleting the two inline const declarations decalReliefFS carried since 67-05 keeps one calibration shared by the CPU mirror and both GPU shaders."
  - "The brush deposit modulates multiplicatively: o0 = vec4(uAmount * f * (1.0 + uTooth * tooth)); tooth defaults to 0 so the signed erode, Lift and reliefDig draws stay exact neutral (factor 1.0) with their call literals byte-identical — only brushRelief passes tooth 1."
  - "TDD RED evidence for both tasks was captured with vitest's junit reporter; the Task 1 RED commit included a declaration-only stub toothGate.ts (67-04 precedent) so failures are assertion failures, not load errors."
patterns-established:
  - "Shared shader snippet pattern: one module-level GLSL const interpolated after HEADER into every shader that needs the law, pinned by a single-definition source-scan test plus a TS numeric twin."
  - "Retrofit neutral via trailing default parameter: new uniform-bearing behaviour is threaded through an optional trailing arg so untouched call sites keep byte-identical literals."
requirements-completed: [PROJ-15]
coverage:
  - id: D1
    description: "toothGate.ts executable spec (toothGate curve, aboveComposite union, non-finite fail-closed) and the gated decalRelief CPU mirror (decalReliefDeposit cover = 0 optional; depositDecalReliefIntoField optional cover Float32Array with RangeError length guard; 67-04 numeric rows updated to the gated law)"
    requirement: PROJ-15
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#toothGate (PROJ-15 / D-06) > maps above 0 to full tooth, above 1 to none and the midpoints to the smoothstep complement"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#toothGate (PROJ-15 / D-06) > is monotone non-increasing over a 0..1 grid"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#toothGate (PROJ-15 / D-06) > fails closed to 0 (no tooth) on non-finite input"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#aboveComposite (PROJ-15 / D-06) > is the union of the mask and the paint coverage above the paper"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#aboveComposite (PROJ-15 / D-06) > fails closed to 1 (opaque -> gate 0) on non-finite input"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#tooth gate compositions (PROJ-15 / D-06) > suppresses the tooth for an opaque decal mask (no cover)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefDeposit (D-04 additive tooth over D-07 encoding, gated by PROJ-15 / D-06) > shows no tooth at mask 1 (opaque decal -> gate 0, depth * mask * height)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#decalReliefDeposit (D-04 additive tooth over D-07 encoding, gated by PROJ-15 / D-06) > lets the tooth through for a partial mask with the 0.25-weighted paper-height offset"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, PROJ-15 / D-04/D-05/D-06/D-08/D-09/D-26) > reads an optional per-texel cover array as the gate cover input"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalRelief.test.ts#depositDecalReliefIntoField (CPU numeric mirror, PROJ-15 / D-04/D-05/D-06/D-08/D-09/D-26) > throws RangeError on bad dimensions or mismatched lengths before indexing"
        status: pass
    human_judgment: false
  - id: D2
    description: "ONE TOOTH_GATE_GLSL snippet interpolated into both reliefFS and decalReliefFS; reliefFS uCover/uTooth uniforms, tooth line and gated o0; decalReliefFS uCover and clamped above union feeding toothGate(above); Engine drawRelief uCover/uTooth binds, brushRelief tooth 1, depositDecalRelief uCover unit-2 bind; Lift/reliefErode/reliefDig byte-identical; single shared snippet and draw-site count pins"
    requirement: PROJ-15
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#shared thickness-gated paper-tooth gate (PROJ-15) > defines exactly one TOOTH_GATE_GLSL const interpolated by both reliefFS and decalReliefFS"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#shared thickness-gated paper-tooth gate (PROJ-15) > holds the shared gate body and interpolates the 67-04 tooth constants via glslFloat"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#reliefFS (MED-14) > declares exactly the stamp footprint uniforms plus uAmount, uCover and uTooth, and one output"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#reliefFS (MED-14) > samples the shared thickness-gated tooth: uCover/uTooth uniforms and the tooth line (PROJ-15 / D-06)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#Cmd-held relief erosion (PROJ-16) > reuses reliefFS untouched: the negative uAmount deposit keeps the tooth gate and uniform lockstep"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#thickness never flows (MED-14 prohibitions) > draws relief from exactly five drawRelief sites: the deposit, the signed erode, the Lift erosion and the two reliefDig passes"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#decalReliefFS (Phase 67 / PROJ-13) > declares the document-uv deposit uniforms, interpolated tooth constants and the clamped deposit body"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > binds uCover at unit 2 after uHeight 0 and uPaper 1"
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 07: Shared Thickness-Gated Paper-Tooth Gate Summary

**ONE `TOOTH_GATE_GLSL` snippet (backed by the `toothGate.ts` executable spec) gating the paper tooth by the composite above the paper in both `reliefFS` and `decalReliefFS`, with the gated decal CPU mirror and the Engine `uCover`/`uTooth` binds (PROJ-15)**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-19T11:19:29Z
- **Completed:** 2026-12-19T11:24:27Z
- **Tasks:** 2
- **Files modified:** 8 (2 created, 6 modified)

## Accomplishments

- `packages/efx-watercolor/src/playground/toothGate.ts` (new): the TS executable spec of the shared gate — `toothGate(above) = 1 − smoothstep(0, 1, above)` on `clamp01(above)` (0 → 1, 0.5 → 0.5, 1 → 0, non-finite → 0) and `aboveComposite(mask, cover) = 1 − (1 − clamp01(mask))·(1 − clamp01(cover))` (commutative, clamps out-of-range, non-finite either input → 1); imports nothing from `decalRelief.ts` (no cycle); `toothGate.test.ts` pins the numeric curve, union, composition, clamp, monotonicity, symmetry and fail-closed rows.
- `packages/efx-watercolor/src/playground/decalRelief.ts`: `decalReliefDeposit(height, paperHeight, depth, mask, cover = 0)` now returns `Math.max(0, depth·mask·(height + 0.25·toothGate(aboveComposite(mask, cover))·(paperHeight − 0.5)))` while keeping the non-finite / `depth <= 0` / `mask <= 0` zero guards (non-finite cover → above 1 → gate 0 → `depth·mask·height`); `depositDecalReliefIntoField(..., cover?: Float32Array)` reads the per-texel coverage and throws `RangeError` on a cover length mismatch before any indexing. The 67-04 rows in `decalRelief.test.ts` were updated to the gated law (opaque-mask neutral, partial-mask tooth rows 0.28125 / 0.259765625 / 0.25 / NaN → 0.25, clamp row, depth linearity, slope identity kept; mask-linearity row deleted).
- `packages/efx-watercolor/src/playground/shaders.ts`: ONE module-level `const TOOTH_GATE_GLSL` immediately before `reliefFS` — interpolates `DECAL_RELIEF_TOOTH_WEIGHT` (0.25) and `DECAL_RELIEF_PAPER_HEIGHT_MID` (0.5) via `glslFloat` and defines `float toothGate(float above){ return 1.0 - smoothstep(0.0, 1.0, above); }` — interpolated as `${HEADER}${TOOTH_GATE_GLSL}` in both `reliefFS` and `decalReliefFS` (the two 67-05 inline const declarations inside `decalReliefFS` are gone). `reliefFS` declares `uCover`/`uTooth`, adds the tooth line and writes `o0 = vec4(uAmount * f * (1.0 + uTooth * tooth));`; `decalReliefFS` declares `uCover`, computes the clamped `above` union and the gated `c = max(0.0, uDepth * mask * (t.r + DECAL_RELIEF_TOOTH_WEIGHT * toothGate(above) * (texture(uPaper, vUv).g - DECAL_RELIEF_PAPER_HEIGHT_MID)));`. The existing `uGrain` deposit gate and `PAPER_GATE` lines are untouched.
- `packages/efx-watercolor/src/playground/Engine.ts`: `drawRelief` gains the trailing `tooth: number = 0` parameter and binds `uCover` at unit 2 (`this.cover.read.tex[0]`) and `uTooth` after `uAmount`; `brushRelief` passes `tooth = 1` through the new trailing arguments; `depositDecalRelief` binds `uCover` at unit 2 immediately after `uPaper` at unit 1. The Lift, `reliefErode` and both `reliefDig` call literals are byte-identical (tooth defaults to 0), the `this.drawRelief(` count stays 5, and no new shader program is registered.
- Source-scan pins updated/added in `relief.test.ts` (uniform list `[...FOOTPRINT_UNIFORMS, 'uAmount', 'uCover', 'uTooth']`, new `o0` literal, tooth line, the shared-snippet describe block, `drawRelief` uCover/uTooth binds, `brushRelief` tooth-1 call, 67-02 erosion o0 literal) and `decalReliefEngine.test.ts` (uniform line, `above` line, gated `c` literal, `${TOOTH_GATE_GLSL}` + `toothGate(above)` pins, uCover unit-2 ordering pin).

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Add failing tooth gate and gated decal mirror tests** - `2a5dad95e` (test)
2. **Task 1 (GREEN): Implement shared tooth gate and gated decal relief mirror** - `10d8be071` (feat)
3. **Task 2 (RED): Add failing pins for the shared tooth gate wiring** - `1d1505ace` (test)
4. **Task 2 (GREEN): Wire shared tooth gate into reliefFS/decalReliefFS and bind uCover/uTooth** - `35f0e18e8` (feat)

**Plan metadata:** final `docs(67-07)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` (new) - `toothGate` and `aboveComposite` executable spec with header naming PROJ-15 / D-06; no imports
- `packages/efx-watercolor/src/playground/toothGate.test.ts` (new) - 11 rows: curve endpoints/midpoints/symmetry/monotonicity/clamps/non-finite, union rows, gate compositions
- `packages/efx-watercolor/src/playground/decalRelief.ts` - gated `decalReliefDeposit` with `cover = 0`, optional `cover` field on `depositDecalReliefIntoField` with `RangeError` guard, header updated to the gated law
- `packages/efx-watercolor/src/playground/decalRelief.test.ts` - 67-04 rows updated to the gated law plus new gate/cover/clamp rows
- `packages/efx-watercolor/src/playground/shaders.ts` - `TOOTH_GATE_GLSL`, `reliefFS` uCover/uTooth + tooth + new `o0`, `decalReliefFS` uCover + `above` + gated `c`
- `packages/efx-watercolor/src/playground/Engine.ts` - `drawRelief(..., tooth = 0)` + uCover/uTooth binds, `brushRelief` tooth 1, `depositDecalRelief` uCover unit 2
- `packages/efx-watercolor/src/playground/relief.test.ts` - updated/new pins for the shared snippet, uniforms, `o0`, binds, brush call and erosion o0 literal
- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts` - updated/new pins for the decalReliefFS body and the deposit uCover bind order

## Decisions Made

- The gate curve is `1 − smoothstep(0, 1, above)` on the coverage quantity (PROJ-15 / D-06 Claude's-discretion clause): full tooth at above 0, `toothGate(0.5) = 0.5`, exactly 0 at above 1; non-finite `toothGate` input fails closed to 0 and non-finite `aboveComposite` inputs map to 1 (opaque → gate 0).
- The gate input on the brush side is the existing coverage channel `texture(uCover, vUv).x` sampled directly (`this.cover.read.tex[0]`, written by the dab chain before the relief slot); on the decal side it is the clamped union `1 − (1 − mask)·(1 − clamp(uCover.x, 0, 1))` of the placement mask and the paint coverage (T-67-19).
- The 67-04 tooth constants (0.25 weight, 0.5 paper-height mid) are interpolated once into `TOOTH_GATE_GLSL` via `glslFloat` — deleting the two inline const declarations `decalReliefFS` carried since 67-05 keeps one calibration shared by the CPU mirror and both GPU shaders (T-67-18).
- The brush deposit modulates multiplicatively: `o0 = vec4(uAmount * f * (1.0 + uTooth * tooth));` tooth defaults to 0 so the signed erode, Lift and reliefDig draws stay exact neutral (factor 1.0) with their call literals byte-identical — only `brushRelief` passes tooth 1 (T-67-20).
- TDD RED evidence for both tasks was captured with vitest's junit reporter; the Task 1 RED commit included a declaration-only stub `toothGate.ts` (67-04 precedent) so failures are assertion failures, not load errors.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Task 1 RED used a declaration-only stub seam instead of a missing-module failure**
- **Found during:** Task 1 (Shared thickness-gated tooth gate)
- **Issue:** The plan's action text said to "run the verify command and confirm the missing-module failure" for `./toothGate`, but the RED evidence classifier treats missing-module / load failures as INVALID_RED (`gsd_run check tdd-red-evidence` requires the target test itself to fail with an assertion).
- **Fix:** Followed the 67-04 precedent: the Task 1 RED commit included a declaration-only stub `toothGate.ts` (returns 0/0, header "STUB seam — implementation lands in the GREEN step.") so all 32 collected tests executed and 14 failed as AssertionErrors; the GREEN commit replaced the stub with the real implementation. Documented in both commit messages and the evidence record.
- **Files modified:** packages/efx-watercolor/src/playground/toothGate.ts
- **Verification:** `gsd_run check tdd-red-evidence .gsd/tdd-evidence/67-07/record-task1.json --raw` → `RED_EVIDENCE_OK`; Task 1 verify (32 tests, tsc) green after GREEN.
- **Committed in:** 2a5dad95e (RED stub), 10d8be071 (GREEN implementation)

**2. [Rule 2 - Correctness] Existing source-scan pins updated to the new exact literals where the law changed**
- **Found during:** Task 1 / Task 2 (updated test suites)
- **Issue:** The gated law changes exact literals that older pins asserted unchanged: `relief.test.ts` 'reuses reliefFS untouched' asserted the 67-02 `o0 = vec4(uAmount * f);` literal, `decalRelief.test.ts` rows assumed the ungated tooth (mask-linear, ungated 0.625/0.3125 deposits), and `decalReliefEngine.test.ts` pinned the inline `${glslFloat(...)}` const interpolation that moved into `TOOTH_GATE_GLSL`.
- **Fix:** Updated each changed pin to its new exact literal (new `o0`, `${TOOTH_GATE_GLSL}` interpolation + rendered 0.25/0.5 pins kept, gated numeric rows per the plan) — no pin loosened; unchanged pins (Lift / reliefErode / reliefDig call literals, counts block, PAPER_GATE, single-output, blend ordering) stay byte-identical and green.
- **Files modified:** packages/efx-watercolor/src/playground/decalRelief.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/decalReliefEngine.test.ts
- **Verification:** Task 1 verify 32 passed + tsc exit 0; Task 2 verify 333 passed across 14 files + tsc exit 0.
- **Committed in:** 2a5dad95e, 1d1505ace (test commits)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 correctness)
**Impact on plan:** Both were required by the TDD evidence contract and the planned law change; no scope creep, no dependency added.

## Issues Encountered

- The RED classifier's INVALID_RED rule for import failures forced the stub-seam approach (see Deviation 1); both RED records still verified `RED_EVIDENCE_OK`.
- The Task 1 RED commit left 18 of 32 tests passing by zero-coincidence (non-finite → 0 rows, depth ≤ 0 / mask ≤ 0 returns, depth-0 neutral, additive doubling) — expected and noted in the semantic assessment.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-15 / D-06 is implemented end-to-end on both deposits: the ONE `TOOTH_GATE_GLSL` gates `reliefFS` (brush deposit, tooth 1) and `decalReliefFS` (decal deposit) by the clamped composite above the paper, with the TS twin in `toothGate.ts` and the gated CPU mirror in `decalRelief.ts`.
- Every neutral identity is exact: `uTooth = 0` leaves Lift / reliefErode / reliefDig byte-identical; opaque decal mask or opaque cover → gate 0 → `depth·mask·height`.
- The byte-level look proof (decals and brush paint lit identically under the tooth gate) closes on live/disk UAT; no blockers, no dependencies added.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `2a5dad95e` (`test(67-07): add failing tooth gate and gated decal mirror tests`) — target `toothGate.test.ts > toothGate (PROJ-15 / D-06) > maps above 0 to full tooth, above 1 to none and the midpoints to the smoothstep complement` failed on planned assertions against the stub seam (`toothGate`/`aboveComposite` return 0; gated deposit rows return ungated values; cover-length guard does not throw); 32 collected, 18 passed, 14 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-07/record-task1.json`, raw `.gsd/tdd-evidence/67-07/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `10d8be071` — descends from RED; Task 1 verify command exits 0: `toothGate.test.ts` + `decalRelief.test.ts` 32 passed, `pnpm --filter @efxlab/efx-watercolor check` exit 0.
- **Task 2 RED:** `1d1505ace` (`test(67-07): add failing pins for the shared tooth gate wiring`) — target `relief.test.ts > shared thickness-gated paper-tooth gate (PROJ-15) > defines exactly one TOOTH_GATE_GLSL const interpolated by both reliefFS and decalReliefFS` failed on planned source-scan assertions against the 67-05 tree (no `TOOTH_GATE_GLSL` const, no uCover/uTooth uniforms, old o0 literal, no binds / tooth-1 call, no decal uCover bind); 43 collected, 33 passed, 10 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-07/record-task2.json`, raw `.gsd/tdd-evidence/67-07/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `35f0e18e8` — descends from RED; Task 2 verify command exits 0: 14 test files, 333 passed; `pnpm --filter @efxlab/efx-watercolor check` exit 0.
- **Semantic assessment:** every RED failure was an assertion inside the named target test (assertion rows in the new TS spec, gated numeric rows, source-scan pins) against the stub seam / the 67-05 tree; all collected tests ran with no import, syntax, fixture or load fault and no unrelated failure; unchanged pins passed in RED as expected.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk: `.planning/phases/67-decal-relief-paper-grain/67-07-SUMMARY.md`
- All 8 files found on disk: `packages/efx-watercolor/src/playground/toothGate.ts`, `packages/efx-watercolor/src/playground/toothGate.test.ts`, `packages/efx-watercolor/src/playground/decalRelief.ts`, `packages/efx-watercolor/src/playground/decalRelief.test.ts`, `packages/efx-watercolor/src/playground/shaders.ts`, `packages/efx-watercolor/src/playground/Engine.ts`, `packages/efx-watercolor/src/playground/relief.test.ts`, `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts`
- All 4 task commits found in HEAD ancestry: `2a5dad95e`, `10d8be071`, `1d1505ace`, `35f0e18e8`
