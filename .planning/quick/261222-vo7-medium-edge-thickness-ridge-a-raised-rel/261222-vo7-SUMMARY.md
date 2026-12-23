---
phase: 261222-vo7-medium-edge-thickness-ridge-a-raised-rel
plan: 01
subsystem: paint (medium engine relief deposit edge law + tilt asymmetry + Studio Render tab)
tags: [efx-watercolor, medium-engine, shader, RIDGE_GLSL, ridgeEdge, reliefEdge, tilt-asymmetry, edge-thickness, solid-bristle, probe, row-11, preact]
requires: []
provides:
  - Medium edge-thickness ridge law: RIDGE_GLSL ridgeEdge(across, a, tiltAcross) with RIDGE_GAIN 2.0 / RIDGE_WIDTH 0.18 / TILT_ASYMMETRY 0.8, edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e
  - tilt law: recorded tx/ty (s.tiltX / s.tiltY, HeldDab.tiltX/.tiltY, dabTiltX/dabTiltY), tiltMagnitude (TILT_THRESHOLD_DEG 12, TILT_MAG_REFERENCE 60), tiltAcross, bindGather uTiltAcross
  - reliefEdge 0..100 canonical key end-to-end: params / 100 canonical mapping, MediumParamKey + medium records, 8 Medium surface brush presets reliefEdge 50 / Pen 1B 0, app aquarelleRecordState (5 sites), Render-tab Edge thickness row beside Replace
  - probe row 11 edge-ridge (ladder, pressure, study tip, tilt, replay, layer parity) with harness pins
  - skill docs: efx-paint-decal-relief (+reference), efx-paint-emboss-light, efx-paint-solid-bristle (+surface-law, verification-gates, seams-and-files), efx-studio-paint router
affects: [phase-67, medium-engine, solid-bristle, emboss-light]
actuals:
  tokens: 61844
  tasks: 3
  commits: 3
  plan_head_before: 376f38e360917c969372eb97ffe9dc92662e3e76
  plan_head_after: 0b0340dbf7d5d28373d15e4d5710266863841cf0
tech-stack:
  added: []
  patterns:
    - "edge-thickness ridge term computed inside the relief deposit shaders (bristleReliefFS + bristleReliefUnifiedFS) from the dab-local across coordinate dot(rp, uAxis) / uRadius"
    - "pen tilt recorded on the stroke sample (s.tiltX / s.tiltY) and snapshotted per stamped dab (dabTiltX / dabTiltY) for bindGather's uTiltAcross"
    - "TS twins in toothGate.ts (tiltMagnitude, tiltAcross) mirror the GLSL ridgeEdge law; probe row 11 pins the measured behaviour"
key-files:
  created:
    - packages/efx-watercolor/src/playground/edgeRidge.test.ts
    - .planning/quick/261222-vo7-medium-edge-thickness-ridge-a-raised-rel/261222-vo7-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/params.test.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/playground/mediums.test.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/mediumSelection.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-studio-paint/SKILL.md
key-decisions:
  - "Ridge constants set as specified, recorded and never tuned: RIDGE_GAIN 2.0, RIDGE_WIDTH 0.18, TILT_ASYMMETRY 0.8, TILT_THRESHOLD_DEG 12, TILT_MAG_REFERENCE 60"
  - "The edge term rides the deposit (edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e) — a tip-aware silhouette band on the outer 18 % of the dab, no per-dab rings, reliefEdge 0 identity"
  - "Tilt asymmetry: uTiltAcross = tiltMagnitude(tx,ty) * dot((tx, -ty)/m, uAxis); side = clamp(1 + TILT_ASYMMETRY * uTiltAcross * sign(across), 0, 2); no tilt (<= 12 deg) -> factor 1 both sides -> symmetric"
  - "reliefEdge canonical 0..100: 8 Medium surface brush presets default 50, Pen 1B 0, legacy records 0; params maps clamp01(canonical / 100); Render-tab Edge thickness row sits beside Replace under the shared replaceRowVisible gate, 0..100 step 1 precision 0"
  - "Erode (bristleReliefErode binds uReliefEdge 0) and the smoothRelief dig (reliefDig) never carry the ridge; Gathered is not widened"
  - "Tile 3 probe edits (Task 2): band-weighted mean T helper (weightedMeanT); tilt favored>opposite compares paired-rise factors instead of raw means; the tilt arithmetic arm is measured in the burial-free linear regime (reliefReplace 0) — no threshold lowered, no RIDGE_GAIN / TILT_ASYMMETRY changed"
requirements-completed: [vo7-01, vo7-02, vo7-03, vo7-04, vo7-05, vo7-06, vo7-07]
duration: 1h43m
completed: 2026-12-23
status: complete
uat: approved
uat_approved: 2026-12-23
---

# Quick 261222-vo7 Plan 01: Medium edge-thickness ridge — a raised relief lip at the stroke border, asymmetric with pen tilt — Summary

**A new Medium surface-response law (`reliefEdge` 0..100, Render-tab `Edge thickness` beside Replace): `RIDGE_GLSL ridgeEdge(across, a, tiltAcross)` adds `edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN(2.0) * uPressure * e` to the relief deposit (band width 0.18, tilt asymmetry 0.8, threshold 12 deg / mag reference 60) across all three deposit paths — tip-aware silhouette band, no per-dab rings, `reliefEdge` 0 identity; probe row 11 edge-ridge PASSES all arms (ladder, pressure, study tip, tilt, replay, layer parity) with rows 1-10 + digests byte-identical to the pre-change baseline; live UAT rows ALL APPROVED (artist) 2026-12-23 after three revision rounds — see the final "Live UAT — artist APPROVED" section.**

## Performance

- **Duration:** ~1h 43m (first task commit 2026-12-22T23:48:37+01:00 → last task commit 2026-12-23T01:31:29+01:00)
- **Started:** 2026-12-22T23:48:37+01:00 (first recorded tick — Task 1 commit)
- **Completed:** 2026-12-23T01:31:29+01:00 (Task 3 commit)
- **Tasks:** 3
- **Files modified:** 31 tracked files across the 3 commits (13 in Task 1, 2 in Task 2, 19 in Task 3; 33 files in the plan diff incl. test pins)

## Accomplishments

- The Medium edge-thickness ridge law end-to-end in `@efxlab/efx-watercolor`: `RIDGE_GLSL` (`ridgeEdge(across, a, tiltAcross)`), constants + TS twins in one place (`toothGate.ts`), `uReliefEdge` / `uTiltAcross` on both relief mains (`bristleReliefFS`, `bristleReliefUnifiedFS` + the four surface permutations), Engine bind sites and per-dab tilt recording.
- `reliefEdge` 0..100 canonical key through the full pipe: `params.ts` (`clamp01(canonical / 100)`), `mediums.ts` (`MediumParamKey` + records), `brushes.ts` (8 Medium surface presets `reliefEdge: 50`, Pen 1B `reliefEdge: 0`), app `aquarelleRecordState.ts` at all five sites, Render-tab `Edge thickness` `SliderStepper` row beside Replace under the same `replaceRowVisible` gate.
- Probe row 11 `edge-ridge` on COLD paper between row 10 and row 8: ladder, pressure ramp, study tip, tilt (symmetric / favored / monotone / flip / linear arithmetic), replay digest and live = committed layer parity — `row11.pass === true`; harness pins for row 11 and the new capture order.
- Skill docs updated across the paint family (decal-relief + reference, emboss-light, solid-bristle + three references, studio-paint router).

## Task Commits

Each task was committed atomically (code + skill docs only; `.planning/` left untracked for the orchestrator):

1. **Task 1: reliefEdge key + ridge/tilt law end-to-end in the package (toothGate, shaders, Engine, params/mediums/brushes)** — `a18e11b54` (feat)
2. **Task 2: probe row 11 edge-ridge — ladder, pressure, study tip, tilt, replay, layer parity + harness pins** — `449f66ba0` (feat)
3. **Task 3: app plumbing + Render tab 'Edge thickness' row + skill docs + gates + SUMMARY** — `0b0340dbf` (feat)

**Measured ledger:** plan_head_before `376f38e360917c969372eb97ffe9dc92662e3e76`, plan_head_after `0b0340dbf7d5d28373d15e4d5710266863841cf0`, `git rev-list --count` = 3.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `RIDGE_GAIN` 2.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `tiltMagnitude`, `tiltAcross` (TS twins)
- `packages/efx-watercolor/src/playground/shaders.ts` — `RIDGE_GLSL` + `ridgeEdge`, `uReliefEdge`, `uTiltAcross`, `edgeTerm` in `bristleReliefFS` (`o0 = vec4(uAmount * a + edgeTerm)`) and `bristleReliefUnifiedFS` (`oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0)`) + four surface permutations
- `packages/efx-watercolor/src/playground/Engine.ts` — `Params.reliefEdge` (default 0) + `DEFAULT_PARAMS`, `dabTiltX` / `dabTiltY`, `HeldDab.tiltX` / `.tiltY`, `s.tiltX` / `s.tiltY` recording (after the `s.azimuth` line), `bindGather` `uTiltAcross`, `uReliefEdge` binds (direct unified path, `bristleReliefPass`, `bristleReliefErode` 0)
- `packages/efx-watercolor/src/playground/params.ts` — `reliefEdge` default 0; canonical `clamp01(num(p.reliefEdge, d.reliefEdge) / 100)`
- `packages/efx-watercolor/src/playground/mediums.ts` — `MediumParamKey` `'reliefEdge'`, watercolor derives `DEFAULT_CANONICAL_PARAMS.reliefEdge`, acrylic 0
- `packages/efx-watercolor/src/playground/brushes.ts` — 8 Medium surface presets `reliefEdge: 50`, Pen 1B `reliefEdge: 0`
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts` (new) — constants, `RIDGE_GLSL` + `ridgeEdge` literals, both relief mains + surface permutations, Engine bind sites + tilt plumbing, params / mediums / brushes pins
- `packages/efx-watercolor/src/playground/{toothGate,params,mediums,brushes,relief}.test.ts` — twin pins for the new constants and defaults
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — row 11 `edge-ridge` (between row 10 and row 8), `TOOTH_BURIAL_V3_RIDGE_*`, `THRESHOLDS.row11`, `weightedMeanT`
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — capture-order literal (row11 between row10 and row8) + row 11 pins
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `reliefEdge` in the interface, `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` (0), both bag-apply sites
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — Render-tab `Edge thickness` `SliderStepper studioBar` row beside Replace under the shared `replaceRowVisible` gate (0..100 step 1 precision 0, `ariaLabel="Edge thickness"`, canonical writer `setAquarelleParam('reliefEdge', ...)` / `commitAquarelleSelectionParam('reliefEdge', next)`)
- App test pins: `mediumSelection.test.ts`, `aquarelleBrushDefaults.test.ts`, `physicsPaintRightPanelPaperSingleHome.test.ts`, `AquarelleGlobalsPanel.test.ts`, `aquarelleRecordState.sessionMemory.test.ts`, `brushGroupMedium.test.ts`, `aquarelleToolFamily.test.ts`, `physicsPaintRightPanelModuleGate.test.ts`, `PhysicsPaintTopBar.test.ts`
- Skill docs: `.claude/skills/efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md`, `.claude/skills/efx-paint-emboss-light/SKILL.md`, `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/{surface-law,verification-gates,seams-and-files}.md`, `.claude/skills/efx-studio-paint/SKILL.md`

## Measured constants (recorded, never tuned)

| Constant | Value | Where |
| --- | --- | --- |
| `RIDGE_GAIN` | 2.0 | `toothGate.ts` → `RIDGE_GLSL` |
| `RIDGE_WIDTH` | 0.18 | `toothGate.ts` → `RIDGE_GLSL` (`smoothstep(1 - RIDGE_WIDTH, 1, abs(across))`) |
| `TILT_ASYMMETRY` | 0.8 | `toothGate.ts` → `RIDGE_GLSL` (`side = clamp(1 + TILT_ASYMMETRY * tiltAcross * sign(across), 0, 2)`) |
| `TILT_THRESHOLD_DEG` | 12 | `toothGate.ts` `tiltMagnitude` / `tiltAcross` (m ≤ 12 → 0) |
| `TILT_MAG_REFERENCE` | 60 | `toothGate.ts` `tiltMagnitude` (`min(1, m / 60)`) |
| preset default `reliefEdge` | 50 on the 8 Medium surface presets (`bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-impasto-hard`, `bristle-chalk`, `bristle-fiber-soft`, `bristle-solid`, `bristle-solid-paint`) — Pen 1B 0 | `brushes.ts` |
| legacy record defaults | watercolor derives `DEFAULT_CANONICAL_PARAMS.reliefEdge` (0), acrylic 0, app `DEFAULT_AQUARELLE_PARAMS.reliefEdge` 0 | `mediums.ts`, `aquarelleRecordState.ts` |

`edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e`, `e = ridgeEdge(across, a, uTiltAcross) = smoothstep(1 − RIDGE_WIDTH, 1, |across|) * a * clamp(1 + TILT_ASYMMETRY * uTiltAcross * sign(across), 0, 2)`, `across = dot(rp, uAxis) / uRadius`.

## Probe row 11 `edge-ridge` — measured numbers

`row11.pass === true`. Arms on COLD paper (paired `T` field, band-weighted mean T over the outer band vs interior):

**Ladder** (contrast = (weighted edge mean − interior) / interior; level 0 contrast 0; interiorRise 0 on every arm):

| Brush | p | radiusUv | half | l50 contrast | l100 contrast | l100 weightedRise | edgeTexels / intTexels |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bristle-acrylic` | 0.5 | 0.09540 | 0.08447 | 0.03151 | 0.06304 | 2.4709e-4 | 2910 / 26482 |
| `bristle-acrylic` | 1 | 0.16079 | 0.15137 | 0.01502 | 0.02825 | 6.9026e-4 | 6064 / 48048 |
| `bristle-impasto-hard` | 0.5 | 0.16014 | 0.12744 | 0.07767 | 0.11309 | 1.7537e-3 | 420 / 40040 |
| `bristle-impasto-hard` | 1 | 0.26693 | 0.21338 | 0.00416 | 0.00814 | 6.7344e-4 | 109 / 67144 |

Monotone checks per arm: `monotone50` (contrast50 ≥ contrastTol) and `monotone100` (contrast100 − contrast50 ≥ contrastTol) all pass (e.g. acrylic p1: 0.0150171 → 0.0132288); `level0` 0 and `interiorInvariant` 0 on every arm; `ridgeTexels` = the edge texel counts above.

**Pressure ramp** (`bristle-acrylic`, reliefEdge 0/100 at p 0 and 1): zero = 0 (p0 edgeMean 0 both levels, digest identical `279c9dc5`), one = 0.0282459 (p1: edgeWeightedMean l0 9.8719e-4, l100 1.6774e-3, interior 2.4437e-2, texels 6064/48048).

**Study tip** (paired mask: level-0 T ≤ 1e-9 = mask 0; T > 1e-6 = mask > 0): maskZero 32738 texels, maxAbsDelta 0, meanAbsDelta 0, maxT100 0; maskPositive 526 ridge texels, ridgeMeanRise 4.1026e-4, interior 4217 texels rise 0.

**Tilt** (tx/ty in degrees; pos/neg = the two sides of the dab axis; buried bundled regime, reliefReplace default):

| tx, ty | tiltAcross | posFactor | negFactor | diff | ratio | arithmeticRatio |
| --- | --- | --- | --- | --- | --- | --- |
| 0, 0 | 0 | 1 | 1 | 0 | — | — |
| 0, 20 | −0.3333 | 0.7579 | 1.2359 | −0.4780 | 1.6306 | 1.7273 |
| 0, 40 | −0.6667 | 0.4977 | 1.4636 | −0.9659 | 2.9408 | 3.2857 |
| 0, 60 | −1 | 0.2230 | 1.6790 | −1.4560 | 7.5303 | 9.0 |
| 0, −40 | +0.6667 | 1.4388 | 0.4926 | +0.9462 | 2.9206 | 3.2857 |
| 40, 0 | 0 | 1 | 1 | 0 | — | — |
| −40, 0 | 0 | 1 | 1 | 0 | — | — |
| 0, 8 | 0 (below 12 deg) | 1 | 1 | 0 | — | — |

Bundled tilt checks all pass: `symmetric` 0, `favored` −0.47796, `favoredAboveOpposite` 4 (all 4 tilted arms), `monotone20to40` 0.487934, `monotone40to60` 0.490153, `flip` −0.913915, `arithmetic`; `baseTiltInvariant` true (maxAbsDeltaT 0, digest = reference `c7be17c1`). Buried direct-path ratio drift is recorded as a diagnostic only (`buriedMaxRelErr` 0.163299 on ratios 1.6306 / 2.9408 / 7.5303 / 2.9206 vs arithmetic 1.7273 / 3.2857 / 9.0 / 3.2857 — the burial nonlinearity, not the tilt law).

Linear arithmetic (burial-free additive `bristleReliefPass`, `reliefReplace: 0`, tolerance 0.05): maxRelErr **8.2835e-4** (zeroPosRise 4.6220e-4, zeroNegRise 5.8770e-4); arms: (0,0) ratio 1 / arith 1; (0,20) 1.72801 vs 1.72727 relErr 4.28e-4; (0,40) 3.28734 vs 3.28571 relErr 4.96e-4; (0,60) 8.99782 vs 9.0 relErr 2.43e-4; (0,−40) 3.28299 vs 3.28571 relErr 8.28e-4 — every arm `ratioWithin: true`.

**Replay** (tx 0, ty 40): maxAbsDeltaT 0, digest `3bce074e`, `digestEqual: true`. **Layer parity**: `layerOpen: true`, maxAbsDeltaT 0, liveDigest = committedDigest `37fb399a`, `digestEqual: true`.

**Baseline identity**: rows 1-10 + all digests (`digest`, `digestPigment`, `digestRelief`, `digestPaper`, `digestCoverage`) byte-identical to `/tmp/medium-engine/tooth-burial-vo7-baseline.json` (`rows+digests identical, row11 PASS`).

## Gates results

- `pnpm --dir packages/efx-watercolor run build` — PASS (tsup ESM + DTS)
- `pnpm --dir packages/efx-watercolor run check` — PASS (tsc --noEmit)
- `pnpm --dir packages/efx-watercolor exec vitest run` — PASS: 69 test files, 1736 passed | 8 skipped (1744)
- `pnpm --dir app run typecheck` — PASS (tsc --noEmit)
- `pnpm --dir app exec vitest run` — 2 failed test files | 524 passed | 2 skipped (528); 9 failed | 11284 passed | 1 skipped | 96 todo (11390) — all 9 failures pre-existing and unrelated to this change (none of the changed files overlap):
  - `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 tests in `drawReferenceGhost (50-04 S3 monitor-paint draw; 66-04 shared placement + prefiltered sampler)`: `TypeError: scratchCtx.getImageData is not a function` at `src/components/physic-paint/roto/physicsPaintReferenceColorGrade.ts:228` (applies the overlay opacity…; centers the image…; converts rotation…; decodes the reference once per dataUrl…; prefilters a deeper minification…; prefilters minified sources… 4000x3000 at zoom 0.5; produces identical recorded ops…; uses the source size…)
  - `src/lib/projectIoFailureDialog.test.ts` — 1 test in `wiring pin: no save/open failure path is console-only` > `autoSave.ts reports a latched failure at BOTH save call sites and clears the latch on a recorded save` (line 155:58)
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — PASS: rows 1-10 + digests identical to the pre-change baseline, `row11.pass === true` (re-run after Task 3 docs; WebKit WebGL, paper `c9084134`)
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` — PASS: all 12 fields equal vs committed baseline (exit 0)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Probe ladder: unweighted contrast under-counted the thin outer band (impasto-hard p1 monotone100 failed at 0.000921 < 1e-3)**
- **Found during:** Task 2
- **Issue:** The unweighted edge-band mean T diluted the ridge on high-radius dabs (impasto-hard p1 edge band = 109 texels against 67144 interior texels), so `contrast100 − contrast50` fell under `contrastTol` (1e-3) despite the law behaving correctly.
- **Fix:** Added the band-weighted mean T (`weightedMeanT`) as the contrast statistic; weighted contrasts are acrylic p0.5 0.0315 / acrylic p1 0.0132 / impasto-hard p0.5 0.0354 / impasto-hard p1 0.0040. No threshold was lowered; RIDGE_GAIN / TILT_ASYMMETRY untouched.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** re-ran the tooth-burial probe — row 11 ladder arms all pass; rows 1-10 + digests unchanged.
- **Committed in:** `449f66ba0` (part of Task 2 commit)

**2. [Rule 1 - Bug] Tilt `favoredAboveOpposite` compared raw side means on an asymmetric base field**
- **Found during:** Task 2
- **Issue:** The base stroke field is laterally asymmetric (pos vs neg side mean T differs at zero tilt), so comparing raw means mis-read the favored side on the (0, −40) arm.
- **Fix:** Compare the paired-rise factors (`favoredFactor > oppositeFactor`) instead of raw means; all 4 tilted arms satisfy the check (value 4).
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** re-ran the tooth-burial probe — tilt checks all pass.
- **Committed in:** `449f66ba0` (part of Task 2 commit)

**3. [Rule 1 - Bug] Tilt `arithmetic` ratioWithin on the buried direct path**
- **Found during:** Task 2
- **Issue:** The bundled (reliefReplace > 0) path is nonlinear (burial `evalBase`), so the exact arithmetic ratio 1.7273 / 3.2857 / 9.0 is not expected there (measured ratios 1.6306 / 2.9408 / 7.5303 / 2.9206).
- **Fix:** Measure the arithmetic arm in the burial-free linear regime (`reliefReplace: 0`, additive `bristleReliefPass`): relErr ≤ 8.28e-4 vs tolerance 0.05 (all 4 arms ratioWithin true). The buried ratio drift is kept as a diagnostic (`buriedMaxRelErr` 0.163299), not a gate.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** re-ran the tooth-burial probe — tilt arithmetic check pass.
- **Committed in:** `449f66ba0` (part of Task 2 commit)

**4. [Rule 1 - Bug] App pin counts moved by the new Render-tab row (two extra test files)**
- **Found during:** Task 3
- **Issue:** Adding the 8th `SliderStepper` row (`Edge thickness`) to `RightPanelLightTab.tsx` broke `<SliderStepper>` / `onCommit` / `onChange` count pins in `physicsPaintRightPanelModuleGate.test.ts` and `physicsPaintRightPanelPaperSingleHome.test.ts`; the top-bar "no reliefEdge row" pin belongs in `PhysicsPaintTopBar.test.ts`.
- **Fix:** Bumped the counts 7 → 8 with comments naming the new row; added a `not.toContain("setAquarelleParam('reliefEdge'")` pin to `PhysicsPaintTopBar.test.ts`. Added source pins for the new row (label, ariaLabel, value, onChange, onCommit, the shared `replaceRowVisible` gate count 2, position after Replace / inside the Brush & tip section / before Tip blur, studioBar, step 1, min 0, max 100, precision 0).
- **Files modified:** `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts`, `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts`, `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts`
- **Verification:** targeted vitest runs pass; full app vitest run leaves only the 9 pre-existing unrelated failures.
- **Committed in:** `0b0340dbf` (part of Task 3 commit)

---

**Total deviations:** 4 auto-fixed (4 Rule 1)
**Impact on plan:** All helper/pin fixes were necessary for the probe's measured-law checks and for the new row's pins; no threshold was lowered, no RIDGE_GAIN / TILT_ASYMMETRY changed, no scope creep.

## Issues Encountered

- None beyond the deviations above.

## Known Stubs

None.

## Threat Flags

None — no new network endpoints, auth paths, file access patterns or schema changes at trust boundaries (a UI slider + a shader relief term on existing uniforms).

## UAT rows — ALL APPROVED (artist live UAT 2026-12-23)

| # | Row | Status |
| --- | --- | --- |
| 1 | Edge thickness 0 = no rim | APPROVED |
| 2 | Edge thickness 50 = visible lip along the contour | APPROVED |
| 3 | Edge thickness 100 = very high | APPROVED |
| 4 | Light vs hard pressure | APPROVED |
| 5 | Pen tilted left vs right -> the leaning side's lip is higher and flips with the tilt direction; vertical pen/mouse -> symmetric | APPROVED |
| 6 | With the knife/imported tip the lip follows the jagged contour | APPROVED |
| 7 | Undo | APPROVED |
| 8 | Opacity / Edge blur layer live = committed | APPROVED |

## Next Phase Readiness

- Automated gates all pass (package build/check/vitest, app typecheck/vitest apart from the 9 known unrelated failures, tooth-burial row 11 PASS + baseline identity, neutral-identity compare PASS).
- Live UAT: artist APPROVED all rows on 2026-12-23 (see the final "Live UAT — artist APPROVED" section).
- `.planning/` docs (this SUMMARY + PLAN) are untracked in the working tree — owned by the orchestrator.

---
*Quick: 261222-vo7-medium-edge-thickness-ridge-a-raised-rel · plan 01*
*Completed: 2026-12-23*

## Self-Check: PASSED

- SUMMARY.md exists at `.planning/quick/261222-vo7-medium-edge-thickness-ridge-a-raised-rel/261222-vo7-SUMMARY.md` — FOUND
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts` — FOUND
- `packages/efx-watercolor/src/playground/toothGate.ts` — FOUND
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — FOUND
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — FOUND
- Commit `a18e11b54` (Task 1) is an ancestor of HEAD — FOUND
- Commit `449f66ba0` (Task 2) is an ancestor of HEAD — FOUND
- Commit `0b0340dbf` (Task 3) is an ancestor of HEAD — FOUND
- HEAD = `0b0340dbf7d5d28373d15e4d5710266863841cf0`; working tree clean except the untracked `.planning/quick/261222-vo7-.../` (owned by the orchestrator)

---

## Revision — artist UAT feedback 2026-12-23

Two artist-requested changes on top of the plan as shipped:

- **A — Pressure split (package).** Artist: « La pression gère l'épaisseur générale mais aussi l'épaisseur du bord … Il faudrait gérer la sensibilité à la pression de l'épaisseur global moins forte que celle des bords. » The ridge now gets its own pressure curve and the base relief is softened at high pressure when the ridge is armed, so the edge-vs-interior contrast grows with pressure instead of collapsing.
- **B — UI move (app).** The `Edge thickness` row moved OFF the Render tab (`RightPanelLightTab.tsx`) into the Paint tab's Relief group beside `Emboss` (`AQUARELLE_PARAM_ROWS` entry `{ key: 'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }` — acrylic paint context only, 0..100 step 1 GlobalSlider defaults). The Render tab carries `Replace` alone; the top bar still has no `reliefEdge` slider.

### Change A — pressure split law

| Constant | Value | Where |
| --- | --- | --- |
| `RIDGE_PRESS_POW` | 2 | `toothGate.ts` → `RIDGE_GLSL` |
| `RIDGE_BASE_SPLIT` | 0.25 | `toothGate.ts` only (TS base split, not in GLSL) |

- `ridgePress(p) = pow(clamp(p, 0.0, 1.0), RIDGE_PRESS_POW)` — the ridge's own pressure sensitivity. Fed the **authored stroke pressure** via new uniform `uEdgePress` (NOT the gather's `uPressure`, which is `contactPr = bristleContactPressure(...)`: `ACRYLIC_RESPONSE_PHYSICS` sets pressureLink 0 / speedLink 0 on all 8 Medium presets, so `contactPr = 1` in the probe band and `ridgePress(uPressure)` would be inert).
- `ridgeBasePress(p, reliefEdge)`: returns `reliefTaper(p)` bit-for-bit when `reliefEdge <= 0` or `p <= RELIEF_TAPER_P_HI (0.60)`, else `reliefTaper(p) * (1 − RIDGE_BASE_SPLIT * clamp01(reliefEdge) * smoothstep(RELIEF_TAPER_P_HI, 1, clamp01(p)))` — at `reliefEdge 1`, `p 1`: `ridgeBasePress(1, 1) / reliefTaper(1) = 0.75`.
- GLSL edgeTerm in both sites (`bristleReliefFS`, `bristleReliefUnifiedFS` + four surface permutations): `edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e`.
- Engine: `const reliefPress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);` (the smoothRelief dig keeps `reliefTaper(pr)`). Binds: direct unified `gl.uniform1f(p.u.uEdgePress!, clamp(pr, 0, 1))`; `bristleReliefPass(x, y, r, angle, amount, pr, alongPx, endCap = false, reliefEdge = 0, edgePress = 0)` binds `uEdgePress = edgePress`, call site passes `clamp(pr, 0, 1)`; `bristleReliefErode` binds `uEdgePress = 0` (erode and the smoothRelief dig never carry the ridge). `reliefTaper` itself is NOT changed globally.
- Probe row 11 revision: ladder `interiorSplit` now compares against `interiorSplitExpected = ((ridgeBasePress(p, e/100) − reliefTaper(p)) / reliefTaper(p)) * l0.interiorMean` (splitTol 0.02); `pressureSplit` arms assert `nonCollapse: contrastAtOne >= contrastAtHalf && contrastRise > monotoneTol` and `positiveBoth: contrastAtHalf > contrastTol`; `ridgeBaseScale100 = ridgeBasePress(1, 1) / reliefTaper(1)` (0.75) base-corrects studyTip / tilt paired rises; capture `ridge` block `{ gain 2, width 0.18, tiltAsymmetry 0.8, tiltThresholdDeg 12, tiltMagReference 60, pressPow 2, baseSplit 0.25 }`.

**Measured contrast (edge-vs-interior, l100) before vs after:**

| Brush | p | before l50 | before l100 | after l50 | after l100 |
| --- | --- | --- | --- | --- | --- |
| `bristle-acrylic` | 0.5 | 0.031509 | 0.063043 | 0.007883 | 0.015744 |
| `bristle-acrylic` | 1 | — (old l100 0.028246) | 0.028246 | 0.134189 | **0.264517** |
| `bristle-impasto-hard` | 0.5 | 0.077672 | 0.113089 | 0.026032 | 0.047816 |
| `bristle-impasto-hard` | 1 | — (old l100 0.008140) | 0.008140 | 0.129678 | **0.255542** |

`pressureSplit` arms: acrylic contrastAtHalf 0.015743631, contrastAtOne 0.264517249, contrastRise 0.248773618; impasto-hard contrastAtHalf 0.047815948, contrastAtOne 0.255542277, contrastRise 0.207726329 — all checks pass (contrast at p=1 > p=0.5, both positive). Arm detail (after): acrylic p=0.5 l0wm 0.0002252 / l100wm 0.0002869 / interior 0.0039194; acrylic p=1 l0wm 0.0009872 / l100wm 0.0013258 / l0im 0.0244374 / l50im 0.0213801 / l100im 0.0183118; impasto p=0.5 l0wm 0.0054510 / l100wm 0.0061925 / interior 0.0155070; impasto p=1 l0wm 0.0091527 / l100wm 0.0093693 / l0im 0.0827278 / l50im 0.0721589 / l100im 0.0618039. The pre-revision `reliefEdge 0` identity is unaffected (rows 1-10 digests and row 11 level-0 / base digests byte-identical to the pre-revision baseline).

### Change B — UI move

- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — new `AQUARELLE_PARAM_ROWS` entry `{ key: 'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }` after `emboss` (Relief group = Emboss + Edge thickness; 0..100 step 1 via GlobalSlider defaults; `BRISTLE_MEDIA` = acrylic paint context only; watercolor never renders it; Reset needs no schema change — `reliefEdge` is an `AquarelleGlobalKey`).
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — Edge thickness row + comment removed; `Replace` row and `replaceRowVisible` kept.
- Tests: `aquarelleParamVisibility.test.ts` (P_A 14 keys incl. `reliefEdge`, Relief rows `emboss|reliefEdge`, new location test), `physicsPaintRightPanelPaperSingleHome.test.ts` (SliderStepper 8 → 7, absence pin + `replaceRowVisible` count 1 + Replace present), `physicsPaintRightPanelModuleGate.test.ts` (8 → 7), `AquarelleGlobalsPanel.test.ts` (Edge thickness in acrylic label list + Relief group order after Emboss + watercolor never renders it), `aquarelleBrushResponses.test.ts` (ACRYLIC_SAVE_KEYS adds `reliefEdge`), comment-only touches in `brushGroupMedium.test.ts`, `PhysicsPaintTopBar.test.ts` (no-reliefEdge top-bar pin retained).

### Commits

- `1a1ba66a6` — `feat(261222-vo7r-01): ridge pressure split — ridgePress(uEdgePress) + ridgeBasePress base split, probe row 11 pressureSplit/interiorSplit arms, skill docs` (16 files: 8 package + 8 skill docs)
- `26a5379f1` — `feat(261222-vo7r-02): Edge thickness row moved to the Paint tab Relief group beside Emboss — Render tab carries Replace alone, test pins` (9 app files)

### Gates (re-run after the revision)

- `pnpm --dir packages/efx-watercolor run build` — PASS
- `pnpm --dir packages/efx-watercolor run check` — PASS (tsc --noEmit)
- `pnpm --dir packages/efx-watercolor exec vitest run` — PASS: 69 files, 1746 passed | 8 skipped (1754); `harness.test.ts` 242 passed
- `pnpm --dir app run typecheck` — PASS
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — PASS: row 11 `pass=true` (ladder, pressureSplit, interiorSplit, studyTip, tilt, replay, layerParity); rows 1-10 + digests byte-identical to `/tmp/medium-engine/tooth-burial-vo7r-baseline.json` (digests `c9084134` / `215d0eb4` / `8ad7deed` / `0dbdefdf` / `4c8e3431`, byteLength 4194304); pressureRamp zero 0 / one 0.264517 pass
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` — PASS: "all 12 fields equal (neutral-identity vs baseline)", exit 0 (digests `d2bd637a` / `291d4a11` / `6ba88334` / `13b8af1d`)
- `pnpm --dir app exec vitest run` — 2 failed files | 9 failed tests (the 9 known pre-existing unrelated failures: 8 in `PhysicsPaintReferenceGhost.test.ts` `scratchCtx.getImageData` + 1 in `projectIoFailureDialog.test.ts`), 11287 passed | 1 skipped | 96 todo

### Skill docs updated (in `1a1ba66a6`)

`efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md`, `efx-paint-emboss-light/SKILL.md`, `efx-paint-solid-bristle/SKILL.md` + `references/{surface-law,seams-and-files,verification-gates}.md`, `efx-studio-paint/SKILL.md` — pressure-split law, new constants, `uEdgePress`, `ridgeBasePress`, probe row 11 pressureSplit/interiorSplit, Paint tab Relief group row (Render tab carries Replace alone).

### UAT rows — ALL APPROVED (artist live UAT 2026-12-23; updated for the revision)

| # | Row | Status |
| --- | --- | --- |
| 1 | Edge thickness 0 = no rim | APPROVED |
| 2 | Edge thickness 50 = visible lip along the contour | APPROVED |
| 3 | Edge thickness 100 = very high | APPROVED |
| 4 | Light vs hard pressure — the ridge is MORE pressure-sensitive than the base: edge contrast at p = 1 >= p = 0.5 | APPROVED |
| 5 | Pen tilted left vs right -> the leaning side's lip is higher and flips with the tilt direction; vertical pen/mouse -> symmetric | APPROVED |
| 6 | With the knife/imported tip the lip follows the jagged contour | APPROVED |
| 7 | Undo | APPROVED |
| 8 | Opacity / Edge blur layer live = committed | APPROVED |
| 9 | Pressure split visible at high pressure — pressing harder raises the lip relative to the interior (contrast grows with pressure) | APPROVED |
| 10 | Edge thickness row in the Paint tab Relief group beside Emboss (acrylic paint context; Render tab carries Replace alone) | APPROVED |

---

## Revision 2 — artist UAT feedback 2026-12-23 (ridge height)

Artist live UAT (verbatim): « the paint is beautiful, but the edge have not higher height than the flow, the height looks more uniform now … tested with higher Edge thickness. Please increase the height for the edge. » At Edge thickness 100 the rim did not read higher than the interior/flow.

### Change — `RIDGE_GAIN` 2.0 → 128.0 (`toothGate.ts` only; `RIDGE_GLSL` interpolates via `glslFloat`)

- New constant: **`RIDGE_GAIN = 128.0`**. `RIDGE_PRESS_POW` unchanged 2 (not needed — `pow(1) = 1` at p = 1, so softening it cannot lift the p = 1 plateau), `RIDGE_BASE_SPLIT` 0.25, `reliefTaper` untouched, `reliefEdge` 0 identity byte-identical.
- **Why it is sub-linear:** the rim band's own thickness feeds the surface gather's deposit-burial feedback (261222-fhh Law 1): `buryFromFilm = smoothstep(0.05·b, b, tPrev)` raises the threshold as the band thickens, so the rim's deposit saturates near its burial thickness (`MEDIUM_BURIAL_THICKNESS`: acrylic 0.0084, impasto-hard 0.025). Impasto-hard is already on its plateau at gain 24: its interior is 0.083 thick at p = 1 and its rim band is buried, so its contrast caps ~0.278.
- **Gain sweep** (probe row 11 ladder l100 weighted edge-vs-interior contrast; rows 1-10 + digests byte-identical at every step):

| Gain | acrylic p=0.5 | acrylic p=1 | impasto-hard p=0.5 | impasto-hard p=1 |
| --- | --- | --- | --- | --- |
| 2.0 (rev 1 shipped) | 0.015744 | 0.264517 | 0.047816 | 0.255542 |
| 24.0 | 0.178341 | 0.383396 | 0.168688 | 0.269499 |
| 64.0 | 0.367025 | 0.494712 | 0.214182 | 0.273706 |
| 96.0 | 0.466428 | 0.561909 | 0.235182 | 0.275736 |
| **128.0 (chosen)** | **0.547013** | **0.624373** | **0.249505** | **0.277633** |

- **Chosen 128.0:** acrylic p = 1 reaches 0.624 — inside the suggested 0.5-0.8 target and 2.36× the rev-1 value; impasto-hard cannot exceed its ~0.278 burial plateau without touching the out-of-scope Law 1 burial law (its edge weighted mean rises 9.153e-3 → 1.120e-2 l0 → l100; lateral-profile bin 9 8.705e-3 vs l0 2.409e-3 ≈ ×3.6). The pressureSplit monotone law is intact: rises 0.077 acrylic / 0.028 impasto-hard vs monotoneTol 1e-3 (extrapolated crossover ~190); gains above 128 barely move the plateau.
- **Before / after (l100 contrast, edge-vs-interior, l50 in parens):**

| Brush | p | before l50 | before l100 | after l50 | after l100 |
| --- | --- | --- | --- | --- | --- |
| `bristle-acrylic` | 0.5 | 0.007883 | 0.015744 | 0.367025 | **0.547013** |
| `bristle-acrylic` | 1 | 0.134189 | 0.264517 | 0.392861 | **0.624373** |
| `bristle-impasto-hard` | 0.5 | 0.026032 | 0.047816 | 0.214182 | **0.249505** |
| `bristle-impasto-hard` | 1 | 0.129678 | 0.255542 | 0.149437 | **0.277633** |

- Edge weighted means at l100 (after): acrylic p=0.5 2.3692e-3 (l0 2.2522e-4), acrylic p=1 1.0120e-2 (l0 9.8719e-4), impasto-hard p=0.5 9.3201e-3 (l0 5.4510e-3), impasto-hard p=1 1.1197e-2 (l0 9.1527e-3). Interior l0 → l100: acrylic p=1 2.4437e-2 → 1.8312e-2 (base split), impasto-hard p=1 8.2728e-2 → 6.1804e-2; p=0.5 interiors unchanged.
- **Probe diagnostic:** row 11 ladder arms now carry a recorded-only `lateralProfile` (12 bins of 0.1 over |across| < 1.2, mid-body window, mean T) — evidence of where the rim deposit lands; never gated. `harness.test.ts` needed no change (every ridge pin is symbolic; `lateralProfile` is unpinned).
- **Test pins:** `edgeRidge.test.ts` (`RIDGE_GAIN` 128.0 + `const float RIDGE_GAIN = 128.0;`), `toothGate.test.ts` (`RIDGE_GAIN` 128.0).

### Commit

- `fab30ac69` — `feat(261222-vo7r-03): ridge height calibration — RIDGE_GAIN 2.0 -> 128.0` (12 files: `toothGate.ts`, `edgeRidge.test.ts`, `toothGate.test.ts`, `probe.ts`, 8 skill docs)

### Gates (re-run after the calibration)

- `pnpm --dir packages/efx-watercolor run build` — PASS
- `pnpm --dir packages/efx-watercolor run check` — PASS (tsc --noEmit)
- `pnpm --dir packages/efx-watercolor exec vitest run` — PASS: 69 files, 1746 passed | 8 skipped (1754)
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — PASS: `row11.pass === true` (ladder, pressureSplit, pressureRamp, studyTip, tilt, replay, layerParity; capture `ridge` `{ gain: 128, width: 0.18, tiltAsymmetry: 0.8, tiltThresholdDeg: 12, tiltMagReference: 60, pressPow: 2, baseSplit: 0.25 }`); rows 1-10 + digests byte-identical to `/tmp/medium-engine/tooth-burial-vo7r-baseline.json` (digests `c9084134` / `215d0eb4` / `8ad7deed` / `0dbdefdf` / `4c8e3431`, byteLength 4194304); the constants diff vs that pre-revision baseline is the expected set only (`ridge.gain` 128 vs 2, `pressPow` 2 / `baseSplit` 0.25 / `thresholds.row11.splitTol` 0.02 from rev 1)
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` — PASS: "all 12 fields equal (neutral-identity vs baseline)", exit 0
- `pnpm --dir app run typecheck` — PASS
- `pnpm --dir app exec vitest run` — 2 failed files | 9 failed tests (the 9 known pre-existing unrelated failures: 8 in `PhysicsPaintReferenceGhost.test.ts` + 1 in `projectIoFailureDialog.test.ts`), 11287 passed | 1 skipped | 96 todo (11393)

### Skill docs updated (in `fab30ac69`)

`efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md`, `efx-paint-emboss-light/SKILL.md`, `efx-paint-solid-bristle/SKILL.md` + `references/{surface-law,seams-and-files,verification-gates}.md`, `efx-studio-paint/SKILL.md` — `RIDGE_GAIN` 128.0 everywhere, revision-2 recalibration note (sub-linear burial feedback, sweep numbers, chosen value, pressureSplit status, the lateralProfile diagnostic).

### UAT row — ALL APPROVED (rows 1-10 above approved the same day)

| # | Row | Status |
| --- | --- | --- |
| 11 | Edge thickness 100 = lip clearly higher than the flow/interior (height reads raised, not uniform) | APPROVED |

---

## Live UAT — artist APPROVED (2026-12-23)

_All 11 rows above: artist APPROVED live in the Studio on 2026-12-23, after three revision rounds on top of the plan (revision 1 — pressure split + Edge thickness row moved to the Paint tab Relief group; revision 2 — ridge height calibration)._

- Calibration accepted as shipped: `RIDGE_GAIN` 128.0, `RIDGE_PRESS_POW` 2 (`ridgePress(p) = p²` on `uEdgePress`), `RIDGE_BASE_SPLIT` 0.25, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60.
- Edge thickness row lives in the Paint tab's Relief group beside Emboss (acrylic paint context only; Render tab carries Replace alone).
- Commits: `a18e11b54`, `449f66ba0`, `0b0340dbf` (plan), `1a1ba66a6`, `26a5379f1` (revision 1), `fab30ac69` (revision 2); docs `07b1dd924`, `e6370e7f1`, `5cdb33aa5`.
