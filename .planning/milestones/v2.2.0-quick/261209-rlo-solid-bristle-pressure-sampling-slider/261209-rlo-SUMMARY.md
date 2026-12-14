---
phase: 261209-rlo
plan: "01"
subsystem: paint-engine
tags: [solid-bristle, tip-sampler, pen-pressure, solid-tuning, render-tab, sliderstepper]

# Dependency graph
requires:
  - quick: 261209-qxd
    provides: the per-dab pen-pressure sampling law and its uTipSample bind (this quick revises its amplitude source)
  - quick: 261209-ndg
    provides: the real per-dab pen pressure source (Stroke.sizePr at the two processInput sites) the rlo law reuses
  - quick: 261207-hnq
    provides: the SolidTuning bag, band table and the ONE aquarelleSolidTuning signal
provides:
  - the INDEPENDENT Pressure sampling bag row (tipSamplePressure, band 0..5000, default 500) through SOLID_TUNING_BANDS and both clamp sites
  - the re-sourced law solidTipSampleEffective(brushId, base, samplePressure, pressure) with growth clamped to SOLID_TIP_SAMPLE_PRESSURE_MAX
  - the Render-tab "Pressure sampling" SliderStepper immediately after Sampling
  - the 15-value SolidTuning bag and the aligned efx-paint-solid-bristle skill
affects: [efx-paint-solid-bristle, studio-paint-uat, 261209-qxd]

# Actuals (#2632) — pairs with the plan's estimate on the same chars/4 scale.
actuals:
  tokens: 11968
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "ONE pure law + ONE consumer: the uTipSample bind is the law's only runtime consumer, fed from the bag row + the recorded stroke.sizePr"
    - "Both setters clamp every bag key through the ONE SOLID_TUNING_BANDS loop (no per-key wiring for the new row)"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md

key-decisions:
  - "Pressure size is size-only again: the sampling amplitude lives in the artist's own INDEPENDENT Pressure sampling row (qxd's coupling superseded)"
  - "The law's growth clamps to SOLID_TIP_SAMPLE_PRESSURE_MAX (5000), not the size ceiling; the final clamp stays SOLID_TIP_SAMPLE_MAX (10000)"
  - "Exact-base identities are byte-identical (early return, no arithmetic) at pressure 0, row 0 and every other response id"
  - "The bag is session memory: no record field; the bake starts from DEFAULT_SOLID_TUNING exactly as the Sampling row and qxd already did"

patterns-established:
  - "Sampling law: samplingEff = clamp(tipSample + tipSamplePressure * clamp01(stroke.sizePr)^2, 0, SOLID_TIP_SAMPLE_MAX), bristle-solid only"

requirements-completed: [261209-rlo]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The SolidTuning bag carries tipSamplePressure (15 keys; default 500; band 0..5000) and the ONE law composes the independent amplitude with exact-base identities"
    requirement: "261209-rlo"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts (15-key pins, exact-base / calibration / t^2 / ceilings / guards / determinism)"
        status: pass
  - id: D2
    description: "Engine.bindGather's uTipSample bind is the law's only runtime consumer, fed from this.solidTuning.tipSamplePressure and this.stroke?.sizePr ?? 0; Pressure size (brushRadius) untouched"
    requirement: "261209-rlo"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts (bindGather slice: exact bind statement, no size-row bag field)"
        status: pass
  - id: D3
    description: "Render > Brush & tip shows the INDEPENDENT Pressure sampling row (exact label, band 0..5000, default 500) immediately after Sampling; Medium panel label map complete"
    requirement: "261209-rlo"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts + physicsPaintRightPanelModuleGate.test.ts + MediumSettingsPanel.test.tsx (8-stepper layout, linear band, label/aria, ordering)"
        status: pass
      - kind: other
        ref: "pnpm --dir app run typecheck"
        status: pass
  - id: D4
    description: "The efx-paint-solid-bristle skill states the independent row and law (15-value bag, five-row Render list)"
    requirement: "261209-rlo"
    verification:
      - kind: other
        ref: "grep gates: Pressure sampling >= 3, (15 values) = 1, (14 values) = 0, 14-value = 0, SOLID_TIP_SAMPLE_PRESSURE >= 1"
        status: pass
    human_judgment: false
  - id: D5
    description: "Studio live UAT: the artist's pen-pressure sampling feel (density at full pressure, byte-identical base at row 0 / mouse, live = re-render/bake, six other responses and the cursor ring unchanged)"
    requirement: "261209-rlo"
    verification: []
    human_judgment: true
    rationale: "Pixel/feel judgment on the live Studio surface is the artist's UAT; automated suites only pin the law and the UI wiring. Never claimed as passed by the executor."

# Metrics
duration: 12min
completed: 2026-12-09
status: complete
plan_head_before: ba1d539d8a2cfe4ae32c3f9874561b961b4ed22a
plan_head_after: 57b0c1af4fac5d2310403788430fd9612bf1310c
---

# Phase 261209-rlo Plan 01: Solid Bristle Pressure sampling slider Summary

> **REVERTED 2026-12-10** — the artist judged the per-dab pen-pressure sampling feature unconvincing and not useful. The code, test, UI and skill commits of this quick were reverted (commit b6f8bc7a7); the Pressure sampling row is removed and Sampling is the flat `SolidTuning.tipSample` again. This planning artifact remains as history; the UAT rows below were never run.

**Solid Bristle gained an independent Render-tab "Pressure sampling" row (0..5000, default 500) that raised the per-dab tip sampling with real pen pressure — Sampling 1000 + 500 → 1500 effective at full pressure, byte-identical base at row 0 and with a mouse; Pressure size returned to size-only.**

## Performance

- **Duration:** 12 min (start time not captured; measured commits below)
- **Tasks:** 3
- **Files modified:** 9
- **Commits:** 3 (measured: `git rev-list --count ba1d539d..HEAD` = 3)

## Accomplishments

- `bristles.ts`: `SOLID_TIP_SAMPLE_PRESSURE = 500` / `SOLID_TIP_SAMPLE_PRESSURE_MAX = 5000`, the `tipSamplePressure` bag field (15 keys), band `{ min: 0, max: 5000, step: 1, precision: 0 }`; the ONE law re-sourced to `clamp(base + samplePressure · clamp01(pressure)², 0, SOLID_TIP_SAMPLE_MAX)` with growth clamped to the new band and the exact-base early return kept. `solidPressureRadius`, `SOLID_PRESSURE_SIZE`, `_MAX`, `pressureSize` and the dynamic-size law are untouched (Pressure size is size-only again).
- `Engine.bindGather`: the ONE `uTipSample` bind now feeds `this.solidTuning.tipSamplePressure` and `this.stroke?.sizePr ?? 0` (the SAME real per-dab pen pressure as the dynamic-size law); the sampler-rows comment names the rlo law.
- Render tab: the "Pressure sampling" SliderStepper sits immediately AFTER Sampling and BEFORE Motion blur, bound to `aquarelleSolidTuning.value.tipSamplePressure` through the generic `setAquarelleSolidTuning` / `SOLID_TUNING_BANDS` pair (no record field); `MediumSettingsPanel`'s `ROW_LABELS` stays complete.
- Pins: 15-key bag, exact-base identities at pressure 0 / row 0 / every other id, the 1000+500→1500 calibration point, the t² rise (1125 at 0.5, 1031.25 at 0.25), ceilings (6000 growth reads 5000; final 10000), guards (no NaN), determinism, and the exact bind statement; app pins for the 8-stepper layout, the new row's linear band, exact label/aria and the Sampling < Pressure sampling < Motion blur ordering.
- Skill `.claude/skills/efx-paint-solid-bristle/SKILL.md` aligned: 15-value bag, the four sampler rows (Tip blur / Sampling / Pressure sampling / Motion blur), the rlo law text and the seams.

## Task Commits

Each task was committed atomically:

1. **Task 1: constants, bag field, re-sourced law, unit pins, uTipSample bind** - `8c27b6ebb` (feat)
2. **Task 2: Render-tab "Pressure sampling" row and app pins** - `807c06a0e` (feat)
3. **Task 3: skill alignment** - `57b0c1af4` (docs)

Plan metadata (SUMMARY/PLAN) is committed by the orchestrator's docs commit, not here.

## Gate Results

### Task 1 — package suites, check, build

- Focused suites: `solidTuning.test.ts` + `solidMarker.test.ts` + `solidMotif.test.ts` → 3 files, 102 tests passed (re-run after the commit at the tracer feedback gate: same green).
- `pnpm --dir packages/efx-watercolor run check` → green (tsc --noEmit).
- `pnpm --dir packages/efx-watercolor run build` → green.

Grep gates (comment lines filtered; `HEAD → after`):

| Gate (file: pattern) | HEAD | After | Expected |
| --- | --- | --- | --- |
| bristles.ts `export function solidTipSampleEffective` | 1 | 1 | >= 1 |
| bristles.ts `export const SOLID_TIP_SAMPLE_PRESSURE = 500` | 0 | 1 | >= 1 |
| bristles.ts `tipSamplePressure: SOLID_TIP_SAMPLE_PRESSURE,` | 0 | 1 | >= 1 |
| bristles.ts `max: SOLID_TIP_SAMPLE_PRESSURE_MAX` | 0 | 1 | >= 1 |
| bristles.ts `tipSamplePressure` (interface + defaults + band) | 0 | 3 | >= 3 |
| bristles.ts `pressureSize, 0, SOLID_PRESSURE_SIZE_MAX` | 1 | 0 | == 0 |
| bristles.ts `SOLID_PRESSURE_SIZE_MAX` | 4 | 3 | >= 3 |
| Engine.ts `this.solidTuning.tipSamplePressure` | 0 | 1 | >= 1 |
| Engine.ts old bind arg (`... tipSample, this.solidTuning.pressureSize`) | 1 | 0 | == 0 |
| Engine.ts `p.u.uTipSample!` | 1 | 1 | >= 1 |
| Engine.ts `this.stroke?.sizePr ?? 0` | 2 | 2 | >= 2 |
| Engine.ts `solidPressureRadius` | 2 | 2 | >= 2 |
| Engine.ts `s.sizePr = q.p >= 0` | 2 | 2 | >= 2 |
| shaders.ts sDose clamp line | 1 | 1 | >= 1 |

### Task 2 — app suites and typecheck (after the package build)

- `physicsPaintRightPanelPaperSingleHome.test.ts` (15) + `physicsPaintRightPanelModuleGate.test.ts` (11) + `MediumSettingsPanel.test.tsx` (10) → 36 tests passed.
- `pnpm --dir app run typecheck` → green.

Grep gates (`HEAD → after`):

| Gate (file: pattern) | HEAD | After | Expected |
| --- | --- | --- | --- |
| RightPanelLightTab.tsx `label="Pressure sampling"` | 0 | 1 | >= 1 |
| RightPanelLightTab.tsx `tipSamplePressure` (value, onChange, four band props) | 0 | 6 | >= 6 |
| RightPanelLightTab.tsx `label="Sampling"` | 1 | 1 | >= 1 |
| MediumSettingsPanel.tsx `tipSamplePressure: 'Pressure sampling'` | 0 | 1 | >= 1 |
| PaperSingleHome.test.ts `tipSamplePressure` | 0 | 2 | >= 2 |
| PaperSingleHome.test.ts `toHaveLength(8)` | 0 | 2 | >= 1 |
| ModuleGate.test.ts `toHaveLength(8)` | 0 | 1 | >= 1 |
| both app suites `toHaveLength(7)` | 2 | 0 | == 0 |

### Task 3 — full sweep and skill gates

- Full engine suite: `pnpm --dir packages/efx-watercolor exec vitest run` → 53 files, 1398 passed, 8 skipped (vitest run only).
- Package `check` and `build` → green. Focused app suites (36 tests) → green. `pnpm --dir app run typecheck` → green.
- Rationale: only two app UI files changed, both covered by the focused suites plus the typecheck; the full app suite is not required for this quick.
- Skill gates (`HEAD → after`): `Pressure sampling` 0 → 8 (>= 3); `(15 values)` 0 → 1; `(14 values)` 1 → 0; `14-value` 1 → 0; `SOLID_TIP_SAMPLE_PRESSURE` 0 → 1 (>= 1); `samplePressure` 0 → 2 (>= 1); `solidTipSampleEffective` 2 → 1 (>= 1, one probe reference removed with the old law text).

## Determinism / parity note (binding)

The `uTipSample` uniform value derives ONLY from the two bag rows (`tipSample`, `tipSamplePressure`) and the RECORDED `stroke.sizePr` (set only from the raw sample `p >= 0` at the two existing processInput sites) through the existing processInput/bindGather path — no new state, no new record field, no second bind. Same stroke script + same bag → same per-dab value, live and on the bake replay. The bag is session memory: `AquarelleCanvasLayer` feeds it every tick, while the bake adapter starts from `DEFAULT_SOLID_TUNING` and feeds only `setWorkingHeight` — exactly as the Sampling row and qxd already shipped, unchanged by this quick. No new pixel probe is added: the change is a per-dab uniform VALUE whose pixel judgment is the live UAT row below; the committed tipLaw probe cells run on bristle-round, which the `'bristle-solid'` gate leaves byte-identical, and no probe baseline contains a bristle-solid capture.

## Relationship to 261209-qxd

This quick REVISES quick 261209-qxd (the dependency): qxd coupled the sampling growth to the Pressure size row (0..500 px, default 200 — only +200 sampling at full pressure, which the artist judged "very poor"). 261209-rlo supersedes that amplitude source with the artist's own INDEPENDENT Pressure sampling row (0..5000, default 500). The qxd law function, its gate, its exact-base identities and its bind remain; only the amplitude argument and its bag field moved. **The qxd sampling UAT rows are superseded by the rlo UAT rows below.** The qxd SUMMARY's UAT remains PENDING and its sampling rows should be judged through this quick's rows.

## Studio UAT (artist, user-side — PENDING, never claimed as passed)

Status: **human_needed / PENDING**. These rows are NOT verified by the executor; they are the artist's live Studio checks.

1. **PENDING** — Solid Bristle, Sampling 1000, Pressure sampling 500: light pen pressure paints near the base chip density; full pressure paints visibly denser along the chip (effective 1500).
2. **PENDING** — Pressure sampling 0: identical to today at any pen pressure and any Sampling value (byte-identical base sampling).
3. **PENDING** — Mouse / trackpad: identical to today at any rows (no pen pressure adds nothing).
4. **PENDING** — A live stroke equals its re-render/bake (force a re-render and compare; the bag at the shipped defaults, since the bag is session memory).
5. **PENDING** — The six other surface responses keep today's sampling under pen pressure.
6. **PENDING** — The hover cursor ring is unchanged (it draws the footprint, not the taps).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — the new constants, bag field, band and the re-sourced law
- `packages/efx-watercolor/src/playground/Engine.ts` — the uTipSample bind and its comment block
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` — 15-key pins and the rlo law suite
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — the exact bind statement + no size-row bag field
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — the new SliderStepper row and the section comment
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` — ROW_LABELS completeness entry
- `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` — label/count/band/ordering pins
- `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` — 8-stepper count
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — the row and law documentation

## Deviations from Plan

### Auto-fixed Issues

**1. [Process - anchor revival] Re-pinned the onChange handler count in the PaperSingleHome suite**

- **Found during:** Task 2 (the Render-tab row)
- **Issue:** The plan's context listed the SliderStepper count pins but not a second count in the same file: `physicsPaintRightPanelPaperSingleHome.test.ts` also pins `body.match(/onChange=\{/g)` at 7 (the light rows + the four tip rows). The new row adds an onChange handler, so the suite would fail without the re-pin.
- **Fix:** Updated the onChange count 7 → 8 with the rlo comment (the same rule as the stepper-count re-pins).
- **Files modified:** `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts`
- **Verification:** The focused app suite is green (15 tests).
- **Committed in:** `807c06a0e` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (a required source-scan re-pin the plan's context did not enumerate; no law/behavior change).
**Impact on plan:** None on behavior — test-pin completeness only.

## Issues Encountered

- The package suite's session-memory test imports the app's `aquarelleRecordState`, which resolves `@efxlab/efx-watercolor` from `dist`; the package was rebuilt after the source edits before the focused suites ran, so the 15-key bag was visible to that cross-workspace import.
- The executor did not capture the plan start timestamp; duration is approximated from the test-run wall clock (the ledger's commit measurement is exact: 3 commits).

## Threat Surface Scan

No new security-relevant surface: no endpoint, no auth path, no file access pattern change, no schema change. The threat register dispositions hold — the law's finite guards and both band-clamping setters are unchanged in kind (the new key rides the same generic loops), and the shader re-clamps to 0..5000.

## Known Stubs

None. The new row is fully wired to the bag and the engine; no placeholder values, no TODO/FIXME introduced.

## Self-Check

- Files exist: all 9 modified files verified on disk.
- Commits exist: `8c27b6ebb`, `807c06a0e`, `57b0c1af4` are ancestors of HEAD (`57b0c1af4`).
- Ledger: plan_head_before `ba1d539d8…`, plan_head_after `57b0c1af4…`, measured commits 3.

## Self-Check: PASSED

---

*Phase: 261209-rlo*
*Completed: 2026-12-09*
