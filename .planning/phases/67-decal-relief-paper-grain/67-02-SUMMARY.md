---
phase: 67-decal-relief-paper-grain
plan: 02
subsystem: watercolor-relief
tags: [glsl, watercolor, relief, emboss, erosion, tdd, shader-source-scan]
requires:
  - 67-01
provides:
  - "Cmd-held (s.smoothRelief) brush strokes are a relief-only dig: the first statement of case 'brush' runs the reversed dab chain (solidDig, digAmount = Math.abs(reliefAmount), no cap, digAmount > 0 guard) and calls only reliefDig via a single-expression eachDab arrow — no pigment, coverage, wet wake or bristle state (PROJ-16, D-12, D-13)"
  - "reliefDig: wake-free touch(stampRect(x, y, r, dw, dh, 1.5), false) then drawRelief(-amount) under gl.BLEND / FUNC_ADD / ONE / ONE (c' = c − digAmount·f) then gl.blendEquation(gl.MAX) + drawRelief(0) (dst' = max(c', 0)) then FUNC_ADD restore + disable BLEND; reliefFS and bindFootprint untouched (5 drawRelief sites, reliefErode stays 1)"
  - "261128-pfd smoothing law deleted end-to-end (reliefSmoothFS, RELIEF_SMOOTH_*, reliefScratch, reliefSmooth program, ensureReliefScratch, reliefSmoothDab); createDocument/restore clears keep forgetLayer followed by disposeTargets"
  - "relief.test.ts numeric mirror out = Math.max(0, dst - a * f) and erosion source pins; determinism contract says relief-erosion; Cmd+drag shortcut help reads 'Erode the relief (no paint)'"
affects:
  - 67-05
  - 67-07
actuals:
  tokens: 12463
  tasks: 2
  commits: 4
plan_head_before: d338fbdee606a4c43c56acfa43092c7b0c5cbdf8
plan_head_after: 7c50b206cad9f44284e057e0cae691d49c90ad37
tech-stack:
  added: []
  patterns:
    - "Negative-amount deposit + MAX clamp: subtract through the same reliefFS footprint under FUNC_ADD / ONE / ONE, then clamp at 0 with gl.blendEquation(gl.MAX) over drawRelief(0) — no second shader, program or uniform"
    - "Reversed-dab dig: the dig reproduces the brush's own dab chain verbatim (Solid Reference branch included) so press/emboss strength scales the cut identically to the deposit"
key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
    - packages/efx-watercolor/src/determinismContract.test.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
key-decisions:
  - "Erosion is the negative deposit through the existing reliefFS: drawRelief(-digAmount) under FUNC_ADD / ONE / ONE gives c' = c − digAmount·f, then gl.blendEquation(gl.MAX) with drawRelief(0) over the identical footprint clamps dst' = max(c', 0) — no new shader, program or uniform (D-14, D-15, PROJ-16)."
  - "digAmount = Math.abs(reliefAmount) carries no cap: the subtraction law clamps at c = 0 by construction and an amount above 1 still clamps at 0; the if (digAmount > 0) guard keeps Emboss 0 inert (no eachDab, rng, touch or draw) (D-13)."
  - "The dig branch is the first statement of case 'brush' and reuses the reversed dab chain verbatim (solidFilm renamed to solidDig so solidMarker's const solidFilm count stays 1); eachDab is called with a single-expression arrow to reliefDig so scattering's braced callback anchor is untouched."
  - "The 261128-pfd smoothing law is deleted end-to-end with no dead code: reliefSmoothFS and its comment block leave shaders.ts; RELIEF_SMOOTH_*, reliefScratch, the reliefSmooth program, ensureReliefScratch and reliefSmoothDab leave Engine.ts; createDocument/restore clears keep forgetLayer followed by disposeTargets."
  - "The recorded flag chain stays byte-identical (pointerdown latch const smoothRelief = e.metaKey && tool === 'brush', scriptBegin 11th arg, onStrokeEnd declaration and call, AQTL bit 7, never-open-layer gate); only prose comments and the Cmd+drag shortcut help ('Erode the relief (no paint)') changed."
patterns-established:
  - "Negative-amount deposit + MAX clamp reuses one shader path for both legs of relief: subtract with a negative uAmount then clamp at 0 with gl.blendEquation(gl.MAX) over an identical draw footprint."
  - "Reversed-dab dig keeps the brush's own dab chain verbatim (reservoir, dryness, grainThr, conc, norm, amount, embossPress, Solid Reference) so the cut scales with pressure and Emboss exactly like the deposit."
requirements-completed: [PROJ-16]
coverage:
  - id: D1
    description: "Cmd-held stroke routes into the relief-only dig branch as the first statement of case 'brush': solidDig, copied dab chain, digAmount = Math.abs(reliefAmount) uncapped, digAmount > 0 guard, single-expression eachDab arrow to reliefDig, no paint/sim tokens"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#routes a Cmd-held stroke into the dig branch as the first statement of case brush"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#latches smoothRelief at pointerdown and threads it through scriptBegin and onStrokeEnd"
        status: pass
    human_judgment: false
  - id: D2
    description: "reliefDig draws the dig as drawRelief(-amount) under gl.BLEND / FUNC_ADD / ONE / ONE then gl.blendEquation(gl.MAX) + drawRelief(0) clamp, restores FUNC_ADD and disables BLEND, with wake-free touch first; reliefErode stays untouched and drawRelief sites count 5"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#draws the dig as the negative deposit through reliefFS then clamps at c >= 0 with gl.MAX"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#draws relief from exactly five drawRelief sites: the deposit, the signed erode, the Lift erosion and the two reliefDig passes"
        status: pass
    human_judgment: false
  - id: D3
    description: "261128-pfd smoothing law deleted end-to-end: no reliefSmoothFS, RELIEF_SMOOTH_*, reliefSmooth, reliefScratch, ensureReliefScratch or reliefSmoothDab; clears keep forgetLayer followed by disposeTargets (underlayPickup pin updated)"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#deletes the 261128-pfd smoothing law end-to-end"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/underlayPickup.test.ts#keeps underlayBase out of docTargets and wired through every lifecycle site"
        status: pass
    human_judgment: false
  - id: D4
    description: "reliefFS, bindFootprint, the relief program registration and drawRelief defaults stay untouched: the negative uAmount deposit keeps the tooth gate and stamp/relief uniform-set lockstep"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#reuses reliefFS untouched: the negative uAmount deposit keeps the tooth gate and uniform lockstep"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#declares exactly the stamp footprint uniforms plus uAmount, and one output"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#applies the same paper-tooth gate, rotation and dry re-threshold as stampFS"
        status: pass
    human_judgment: false
  - id: D5
    description: "Numeric mirror out = Math.max(0, dst - a * f): a = 0 fixed point, in [0, dst] for f in [0, 1], non-increasing in a, 50 passes stay >= 0 and converge to 0, a > 1 still clamps at 0, digAmount grows with emboss and pressure without a cap"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#mirrors the negative deposit arithmetic: out = Math.max(0, dst - a * f)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Recorded flag chain byte-identical and deterministic replay worded relief-erosion; Cmd+drag shortcut help reads 'Erode the relief (no paint)' with the app help test pinning it"
    requirement: PROJ-16
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/relief.test.ts#never opens the edge layer for an erosion stroke"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/determinismContract.test.ts#replays a relief-erosion (Cmd-held dig) stroke identically and passes the flag to the engine"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts#documents Cmd + drag as the relief erosion (no paint)"
        status: pass
    human_judgment: false
duration: 6 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 02: Relief Erosion (Dig) Summary

**Cmd-held strokes now dig the relief as the negative-uAmount deposit through the existing reliefFS under FUNC_ADD / ONE / ONE followed by a gl.MAX drawRelief(0) clamp at c >= 0, and the 261128-pfd smoothing law is deleted end-to-end**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-19T10:17:54Z
- **Completed:** 2026-12-19T10:24:02Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Replaced the `s.smoothRelief` smoothing loop in `stamp()` with the first-statement dig branch of `case 'brush'`: `const b = this.brush; const solidDig = SOLID_RESPONSE_IDS.has(b.id);`, the brush's own dab chain copied element-for-element (reservoir, dryness, grainThr, conc with `solidDig ? 1 : 0.4 + 0.6 * pr`, norm, amount with `amountScale`, embossPress, the Solid Reference ternary for `reliefAmount`), then `const digAmount = Math.abs(reliefAmount);` with no cap and `if (digAmount > 0) this.eachDab(s, x, y, r, (dx, dy, dr, angle) => this.reliefDig(dx, dy, dr, angle, digAmount, dryness, grainThr));` — no brushInk, coverage, wet or bristle token, and Emboss 0 stays inert (D-12, D-13, T-67-07).
- Added `private reliefDig(x, y, r, angle, amount, grain, grainThr)` between `bristleReliefErode` and `brushInk`: wake-free `touch(stampRect(x, y, r, this.dw, this.dh, 1.5), false)`, then `gl.enable(gl.BLEND)` / `gl.blendEquation(gl.FUNC_ADD)` / `gl.blendFunc(gl.ONE, gl.ONE)` / `drawRelief(-amount, …)` (c' = c − amount·f), then `gl.blendEquation(gl.MAX)` / `drawRelief(0, …)` (dst' = max(c', 0)), then `gl.blendEquation(gl.FUNC_ADD)` / `gl.disable(gl.BLEND)` — no new shader, program or uniform; reliefFS, bindFootprint and the relief program stay untouched, `this.drawRelief(` count is 5 and `this.reliefErode(` stays 1 (D-14, D-15, T-67-08).
- Deleted the 261128-pfd smoothing law end-to-end: `reliefSmoothFS` and its comment block from `shaders.ts`; `RELIEF_SMOOTH_KERNEL/RATE/DEADBAND`, the `reliefScratch` field, the `reliefSmooth` program registration, `ensureReliefScratch` and `reliefSmoothDab` from `Engine.ts`; the createDocument and restore clears keep `this.forgetLayer();` followed by `this.g.disposeTargets();` (underlayPickup pin updated); only prose comments on the unchanged recorded flag chain say erosion (D-12, D-15, T-67-09).
- Updated `relief.test.ts`: header item 9 rewritten to 67-02 erosion, the smoothing describe replaced by `Cmd-held relief erosion (PROJ-16)` with dig-branch source pins, the ordered reliefDig blend sequence, absence pins for every smoothing symbol, and a numeric mirror `out = Math.max(0, dst - a * f)` asserting the six properties (a = 0 fixed point, bounded in [0, dst], non-increasing in a, 50-pass nonnegativity and convergence to 0, a > 1 clamps at 0, emboss/pressure monotonic digAmount); the two preserved tests (`latches smoothRelief…`, `never opens the edge layer for an erosion stroke`) keep their assertions.
- Updated `determinismContract.test.ts` wording to "relief-erosion (Cmd-held dig)" with every assertion untouched, and flipped the Cmd+drag shortcut help to `'Erode the relief (no paint)'` with a new app test pinning it.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Pin relief erosion dig law and drop smoothing pins** - `2a482522c` (test)
2. **Task 1 (GREEN): Replace Cmd-held relief smoothing with the negative-uAmount dig** - `ec69309ae` (feat)
3. **Task 2 (RED): Pin relief erosion arithmetic, wording and shortcut help** - `17965048e` (test)
4. **Task 2 (GREEN): Flip Cmd+drag shortcut help to Erode the relief (no paint)** - `7c50b206c` (feat)

**Plan metadata:** final `docs(67-02)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` - dig branch in `stamp()` case 'brush', new `private reliefDig`, deletion of `RELIEF_SMOOTH_*`, `reliefScratch`, `reliefSmooth` program, `ensureReliefScratch` and `reliefSmoothDab`; createDocument/restore clears simplified; prose comments updated to erosion
- `packages/efx-watercolor/src/playground/shaders.ts` - deleted `reliefSmoothFS` and its comment block; `reliefFS` untouched
- `packages/efx-watercolor/src/playground/relief.test.ts` - header item 9 rewritten; `Cmd-held relief erosion (PROJ-16)` describe with dig-branch, reliefDig, smoothing-absence, reliefFS-reuse and numeric-mirror tests; five-drawRelief-sites count updated 3 → 5
- `packages/efx-watercolor/src/playground/underlayPickup.test.ts` - pinned dispose substring updated to `'this.forgetLayer();\n    this.g.disposeTargets();'`
- `packages/efx-watercolor/src/determinismContract.test.ts` - comments and test title reworded to relief-erosion with unchanged assertions
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` - Cmd+drag entry description now `'Erode the relief (no paint)'` with 67-02 (PROJ-16) comment
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` - new pin test for the `'⌘ + drag'` description

## Decisions Made

- Erosion is the negative deposit through the existing reliefFS: `drawRelief(-digAmount)` under `FUNC_ADD / ONE / ONE` gives `c' = c − digAmount·f`, then `gl.blendEquation(gl.MAX)` with `drawRelief(0)` over the identical footprint clamps `dst' = max(c', 0)` — no new shader, program or uniform (D-14, D-15, PROJ-16).
- `digAmount = Math.abs(reliefAmount)` carries no cap: the subtraction law clamps at c = 0 by construction and an amount above 1 still clamps at 0; the `if (digAmount > 0)` guard keeps Emboss 0 inert (no eachDab, rng, touch or draw) (D-13).
- The dig branch is the first statement of case 'brush' and reuses the reversed dab chain verbatim (`solidFilm` renamed to `solidDig` so solidMarker's `const solidFilm` count stays 1); `eachDab` is called with a single-expression arrow to `reliefDig` so scattering's braced callback anchor is untouched.
- The 261128-pfd smoothing law is deleted end-to-end with no dead code: `reliefSmoothFS` and its comment block leave `shaders.ts`; `RELIEF_SMOOTH_*`, `reliefScratch`, the `reliefSmooth` program, `ensureReliefScratch` and `reliefSmoothDab` leave `Engine.ts`; createDocument/restore clears keep `forgetLayer` followed by `disposeTargets`.
- The recorded flag chain stays byte-identical (pointerdown latch `const smoothRelief = e.metaKey && tool === 'brush'`, scriptBegin 11th arg, `onStrokeEnd` declaration and call, AQTL bit 7, never-open-layer gate); only prose comments and the Cmd+drag shortcut help (`'Erode the relief (no paint)'`) changed.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The app tsconfig resolves `@efxlab/efx-watercolor` through package exports to the gitignored `dist` declarations, so `pnpm --filter @efxlab/efx-watercolor run build` was run before `pnpm --filter efx-motion-editor exec tsc --noEmit`; both exited 0.
- Task 2 RED initially touched the shortcut help source alongside its test; the source edit was reverted before the RED run so the RED failure came from the test pin (`'Smooth the emboss (no paint)'` still in place) and the source change landed only in the GREEN commit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-16 is satisfied: the Cmd-held stroke is a relief-only reversed-dab dig through reliefFS (drawRelief(-digAmount) under FUNC_ADD / ONE / ONE + gl.MAX clamp at c = 0), painting nothing, replaying deterministically, with the 261128-pfd smoothing law fully removed — unblocking 67-05 (decal relief route) and 67-07 (shared tooth gate), which both build on the same reliefFS path.
- Verify evidence: watercolor suite (relief, underlayPickup, emboss, solidMarker, solidMotif, scattering, shaders, coverage, coverageLifecycle, motionLayer, edgeBlur) 11 files, 286 passed at Task 1 GREEN (287 after the Task 2 mirror test); Task 2 chain — relief + determinismContract 47 passed, watercolor `check` exit 0, `run build` exit 0, app help test 12 passed, app `tsc --noEmit` exit 0; final Task 1 re-run 11 files, 287 passed, `check` exit 0.
- No blockers for the remaining phase work; PROJ-16 is claimed by this plan through the ready-ids gate.

---

*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `2a482522c` (`test(67-02): pin relief erosion dig law and drop smoothing pins`) — target `relief.test.ts > Cmd-held relief erosion (PROJ-16) > routes a Cmd-held stroke into the dig branch as the first statement of case brush` failed on planned source pins (missing `reliefDig`, missing dig branch, smoothing symbols still present, drawRelief count still 3, underlayPickup pinned dispose substring); 286 collected, 281 passed, 5 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-02/record-task1.json`, raw `.gsd/tdd-evidence/67-02/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `ec69309ae` — descends from RED; Task 1 verify command exits 0: 11 files, 286 passed, package check exit 0.
- **Task 2 RED:** `17965048e` (`test(67-02): pin relief erosion arithmetic, wording and shortcut help`) — target `physicsPaintShortcutsHelp.test.ts > Studio catalog accuracy > documents Cmd + drag as the relief erosion (no paint)` failed because the entry still read `'Smooth the emboss (no paint)'`; app 12 collected, 11 passed, 1 failed; watercolor 47 passed by construction (mirror and wording tests pass against a relief-erosion description); verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-02/record-task2.json`, raw `.gsd/tdd-evidence/67-02/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `7c50b206c` — descends from RED; Task 2 verify command exits 0: 47 watercolor tests, package check exit 0, package build exit 0, app 12 passed, app tsc exit 0; final Task 1 re-run 11 files, 287 passed, check exit 0.
- **Semantic assessment:** every RED failure was a planned exact-literal source/help pin against not-yet-written text (no import, syntax, setup or fixture faults); the numeric mirror and preserved flag tests passed by construction in both RED runs; no pre-existing test regressed (only pins updated to the new law text, never loosened).
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 7 modified/created files found on disk.
- All 4 task commits found in HEAD ancestry: `2a482522c`, `ec69309ae`, `17965048e`, `7c50b206c`.
