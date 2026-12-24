---
phase: 261224-j3y-brush-size-max-size-pressure-size-respon
plan: 01
subsystem: paint (Medium surface pressure-size law + dual-band Brush size control)
tags: [efx-watercolor, medium-engine, pressureTaperFactor, solidPressureRadius, pressure-size, max-size, dual-band-slider, SliderStepper, skill-docs]

# Dependency graph
requires:
  - phase: 261221-kwj
    provides: solidPressureRadius serves the eight Medium surface responses (SURFACE_BRISTLE_RESPONSE_IDS) and the px addition (Pressure size) stacks on the base footprint
  - phase: 261221-lqu
    provides: the dual-band top-bar Brush size SliderStepper (blue Brush size thumb + yellow band, sliderDualBandLayout / sliderDualBandGrab / sliderDualBandPointerValue in sliderStepperBands.ts)
provides:
  - pressureTaperFactor(brushId, pressure, exponent) in bristles.ts, re-exported at the package root — 1 for the eight Medium surface responses (pressure-invariant base = size[1]), clamp01(finite pressure)^exponent for every other brush; called by Engine.brushRadius, aquarelleFootprint.brushRadius and aquarelleStrokeBand.paintRadiusDocFor
  - linear size law diameter(p) = brushPx + maxPx·p and Max size 0 = exactly the Brush size at every pen pressure (all 8 surface responses); watercolor / Pen 1B keep the exponent taper
  - ONE 512 px dual-band track (trackMax = primaryMax): pinned yellow thumb at the track end, merged at 512, hidden at Max size 0; pointer mapping and grab on the 512 grid
  - the visible label 'Max size' (dual-band readout label + active-band aria-label + dead Medium settings label); field names untouched
  - re-derived pins across 7 package/app test files + rewritten/new slider and top-bar tests; efx-paint-solid-bristle skill docs updated
affects: [efx-paint-solid-bristle, slider-brush-size-control, medium-pressure-size-law]

# Actuals (#2632) — pairs with the plan's estimate (tokens 42000 / raw_tokens 84000 / tasks 3 / confidence high)
actuals:
  tokens: 26026
  tasks: 3
  commits: 5
plan_head_before: 7173b79489bc0c6a9a309f0054f995a520bb0897
plan_head_after: 5fa13bcf50f672cf85dc1fddeb34bd4fad771531
commits: 5

tech-stack:
  added: []
  patterns:
    - "ONE exported pressure-taper helper (pressureTaperFactor) consumed by the engine and both app mirrors — the three footprint mirrors cannot drift (12-decimal agreement pins)"
    - "The dual-band slider runs on ONE 512 px track (trackMax = primaryMax); the yellow end caps at 1 so the yellow thumb pins at the track end, both merge at 512, and Max size 0 hides the yellow thumb"
    - "TDD per task: pins re-derived from the new law first (RED), then the minimal law change (GREEN); label renames carry positive source pins"

key-files:
  created:
    - .planning/quick/261224-j3y-brush-size-max-size-pressure-size-respon/261224-j3y-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
    - packages/efx-watercolor/src/playground/engineTraceSpacing.test.ts
    - packages/efx-watercolor/src/playground/projectionPressureSize.test.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/shared/sliderStepperBands.ts
    - app/src/components/shared/sliderStepperBands.test.ts
    - app/src/components/shared/SliderStepper.tsx
    - app/src/components/shared/SliderStepper.test.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md

key-decisions:
  - "ONE package helper pressureTaperFactor(brushId, pressure, exponent) in bristles.ts (re-exported at the package root): returns 1 for the eight SURFACE_BRISTLE_RESPONSE_IDS and Math.pow(clamp01(finite pressure), exponent) otherwise — imported by Engine.brushRadius, aquarelleFootprint.brushRadius and aquarelleStrokeBand.paintRadiusDocFor so the three mirrors cannot drift"
  - "The surface base is pressure-invariant (size[1]), so Max size 0 = exactly the Brush size at every pressure and the px addition is the ONLY pressure-size term: diameter(p) = brushPx + maxPx·p; bristle-solid/bristle-solid-paint were exponent 0 → byte-identical; watercolor / Pen 1B keep the exponent taper"
  - "Dual-band math moves to ONE 512 px track (trackMax = primaryMax in sliderDualBandLayout and sliderDualBandPointerValue): yellow end = min(1, (primary + secondary)/512) → pinned at the track end when the sum exceeds 512, width 0 merged at 512, hidden at Max size 0; pointer mapping and grab on the 512 grid; sliderDualBandGrab logic untouched"
  - "Visible label renamed to 'Max size' (dual-band readout label + active-band aria-label + dead Medium settings label); field names pressureSize / solidPressureSize, AQTL/schema, writers and stored records untouched"
  - "Every affected assertion re-derived from the new law (exact numbers pinned), none deleted or loosened; live UAT rows recorded PENDING (automated-ready, not done until the artist approves live)"

patterns-established:
  - "The base-size pressure law is ONE exported helper (pressureTaperFactor) shared by engine, cursor footprint and stroke band — the three mirrors agree at 12 decimals"
  - "The dual-band slider scale is ONE 512 px track scaled to primaryMax; the yellow end fraction caps at 1 (pinned / merged / hidden states pinned by layout, pointer, render and drag tests)"
  - "A visible-label rename is pinned positively against the source (exact literal counts) in addition to fixture assertions"

requirements-completed: [j3y-01, j3y-02, j3y-03, j3y-04, j3y-05, j3y-06, j3y-07]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Pressure-invariant Medium surface base via ONE exported helper pressureTaperFactor (8 surface responses return 1; others keep clamp01(pressure)^exponent) called by Engine.brushRadius, aquarelleFootprint.brushRadius and aquarelleStrokeBand.paintRadiusDocFor"
    requirement: j3y-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/bristles.test.ts#pressureTaperFactor — the pressure-invariant surface base (quick 261224-j3y); packages/efx-watercolor/src/playground/solidPressureSize.test.ts#the pressure-invariant surface base (quick 261224-j3y)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Max size 0 = exactly the Brush size at every pen pressure (all 8 surface responses) and diameter(p) = brushPx + maxPx·p (10 / 40 / 130 / 310 px for 10 + 300); footprint and stroke band agree with the engine at 12 decimals; watercolor / Pen 1B keep the exponent taper"
    requirement: j3y-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/aquarelleFootprint.test.ts#every Medium surface response has a pressure-invariant base — Max size 0 is exactly the Brush size at every pressure; #linear size law — diameter(p) = brushPx + maxPx·p for Brush size 10 px + Max size 300"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts#the base of every Medium surface response is pressure-invariant — diameter(p) = brushPx + maxPx·p; packages/efx-watercolor/src/playground/solidTuning.test.ts#Gouache (bristle-round): pressure-invariant base plus the px addition — diameter(p) = brushPx + maxPx·p"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/engineTraceSpacing.test.ts (1.8066 / 0.9033 px, amountScale 1.10706, 13.23 / 8.09 / 2.35 px); packages/efx-watercolor/src/playground/projectionPressureSize.test.ts (delta 200·(1−0.2)/(2·DH) = 0.074074, ratio 1.478)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The dual-band top-bar control's yellow readout label and active-band aria-label read 'Max size' (mixed case); the blue band stays 'Brush size'; the dead Medium settings label entry reads 'Max size'"
    requirement: j3y-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts#each band writer routes to its own store — blue → Brush size, yellow → Max size; #Max size band active swaps the ± target to Max size; positive source pins (secondaryLabel: 'Max size' ×1, ariaLabel ternary ×1)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Dual-band slider on ONE 512 px track (trackMax = primaryMax): yellow thumb pinned at the track end when Brush size + Max size exceeds 512 while the blue thumb still reaches 512, both merge at 512, Max size 0 hides the yellow thumb; pointer mapping and grab on the 512 grid"
    requirement: j3y-04
    verification:
      - kind: unit
        ref: "app/src/components/shared/sliderStepperBands.test.ts + app/src/components/shared/SliderStepper.test.tsx (pinned / merged / zero render + pinned drag; 84 tests)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Watercolor responses and Pen 1B keep the preset exponent taper; BRUSH_PRESETS data, brushBridge.ts, the solidPressureRadius body and field names (pressureSize, solidPressureSize, AQTL, schema) untouched"
    requirement: j3y-05
    verification:
      - kind: unit
        ref: "bristles.test.ts#keeps the preset exponent taper for every non-surface brush; solidPressureSize.test.ts watercolor-inert test; solidTuning.test.ts round-inert test; git diff base..HEAD touches no preset / brushBridge / schema file"
        status: pass
    human_judgment: false
  - id: D6
    description: "Live = committed (engine, cursor footprint and stroke band share pressureTaperFactor) — same law in the app preview and bake; stored records and field names untouched"
    requirement: j3y-06
    verification:
      - kind: unit
        ref: "solidPressureSize.test.ts#Engine.brushRadius applies the ONE taper helper (source pin) + 12-decimal agreement pins in aquarelleFootprint.test.ts and aquarelleStrokeBand.test.ts"
        status: pass
    human_judgment: false
  - id: D7
    description: "Gates green (package build/check/vitest, app tsc/vitest; pre-existing unrelated failures named), skill docs updated, SUMMARY records changes / pins / numbers"
    requirement: j3y-07
    verification:
      - kind: unit
        ref: "package vitest 71 files / 1786 passed | 8 skipped; app tsc exit 0; app vitest baseline 2 failed files / 524 passed (pre-existing only)"
        status: pass
    human_judgment: false
  - id: D8
    description: "Live UAT — five rows recorded PENDING (linear size response 10 + 300; Max size 0 = exactly Brush size all 8; 'Max size' label + aria; 512 px dual-band pinned / merged / hidden; replay / bake identical to live and existing records keep their footprint)"
    requirement: j3y-07
    verification: []
    human_judgment: true
    rationale: "The size response, visible label and slider feel on the real canvas are artist live-UAT judgments — automation cannot sign off the live result. All five rows APPROVED (artist) 2026-12-24."

# Metrics
duration: 11min
completed: 2026-12-24
status: complete
uat: approved
uat_approved: 2026-12-24
---

# Quick 261224-j3y Plan 01: Brush size / Max size / pressure-size response — Summary

**The eight Medium surface responses now have a pressure-invariant base footprint via ONE exported package helper `pressureTaperFactor` (the base is the full-pressure `size[1]`, so `diameter(p) = brushPx + maxPx·p` — Brush size 10 + Max size 300 → 10 / 40 / 130 / 310 px at p = 0 / 0.1 / 0.4 / 1, and Max size 0 paints exactly the Brush size at every pressure); the dual-band slider runs on ONE 512 px track (`trackMax = primaryMax`) with the yellow thumb pinned at the track end when the sum exceeds 512, merged at 512 and hidden at Max size 0; the visible label reads 'Max size'; all gates green, skill docs updated, five live UAT rows ALL APPROVED (artist) 2026-12-24.**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-24T13:10:39Z
- **Completed:** 2026-12-24T13:21:27Z
- **Tasks:** 3
- **Files modified:** 24 (23 committed across 5 task commits + this SUMMARY)

## Accomplishments

- `pressureTaperFactor(brushId, pressure, exponent)` added to `bristles.ts`, re-exported at the package root and called by all three footprint mirrors (`Engine.brushRadius`, `aquarelleFootprint.brushRadius`, `aquarelleStrokeBand.paintRadiusDocFor`) — one law, no drift.
- Linear size law and Max size 0 constancy pinned for all 8 surface responses: base = `size[1]·sizeMult·0.8` at every pressure; `diameter(p) = brushPx + maxPx·p`; `bristle-solid`/`bristle-solid-paint` byte-identical (they were exponent 0).
- Dual-band math re-derived on ONE 512 px track: `trackMax = primaryMax`; pinned yellow thumb at the track end, merged at 512, hidden at Max size 0; pointer mapping and grab on the 512 grid; component logic untouched (comments only).
- Visible label renamed to 'Max size' (dual-band readout label + active-band aria-label + dead Medium settings label), mixed case; field names and stored records untouched.
- All affected test expectations re-derived from the new law (no assertion deleted or loosened); skill docs updated with the new law / track / label / quick note.

## What changed (per file)

- `packages/efx-watercolor/src/playground/bristles.ts` — new exported `pressureTaperFactor(brushId, pressure, exponent)` right after `solidPressureRadius`: `if (SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 1;` then `return Math.pow(clamp01(Number.isFinite(pressure) ? pressure : 0), exponent);`. The stacking claims in the `SOLID_PRESSURE_SIZE` and `solidPressureRadius` doc comments were rewritten (surface base pressure-invariant; the px addition is the ONLY pressure-size term). `solidPressureRadius` body and its gate line byte-identical; the module stays import-free.
- `packages/efx-watercolor/src/playground/index.ts` — `pressureTaperFactor,` re-exported from `./bristles` (after `solidPressureRadius,`) + comment line.
- `packages/efx-watercolor/src/playground/Engine.ts` — import + `const t = pressureTaperFactor(b.id, pr, b.pressureSize)` in `brushRadius` (was `Math.pow(clamp(pr, 0, 1), b.pressureSize)`); comment rewritten; return expression (including the `solidPressureRadius` term) untouched.
- `app/src/components/physic-paint/engine/aquarelleFootprint.ts` — import `pressureTaperFactor` from `@efxlab/efx-watercolor`; `const t = pressureTaperFactor(brush.id, pressure, brush.pressureSize)` in `brushRadius`; comment rewritten.
- `app/src/components/physic-paint/view/aquarelleStrokeBand.ts` — import `pressureTaperFactor`; `const t = pressureTaperFactor(brush.id, clamped, brush.pressureSize)` in `paintRadiusDocFor`; comment rewritten.
- `app/src/components/shared/sliderStepperBands.ts` — `const trackMax = primaryMax;` in `sliderDualBandLayout` and `sliderDualBandPointerValue` (was `primaryMax + secondaryMax`); header / layout / grab / pointer comments rewritten (ONE 512 px track, pinned / merged / zero semantics, pointer on the 512 grid). `sliderDualBandGrab` logic untouched; `secondaryMax` still read for the clamps.
- `app/src/components/shared/SliderStepper.tsx` — comments only (interface doc: ONE track scaled to primaryMax 512 px; dragBand yellow = Max size reach; dualPointerValue on the 512 px track; direct drag yellow = Max size). No logic change.
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — `ariaLabel={pressureBandActive ? 'Max size' : 'Brush size'}`; `secondaryLabel: 'Max size',`; comment rewritten (ONE track scaled to Brush size max 512 px, yellow thumb pins at the track end, both merge at 512). Ids, min/max, writers, `primaryLabel: 'Brush size'` and the `pressureSize` keys untouched.
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` — dead `pressureSize: 'Max size',` ROW_LABELS entry + comment (the Max size band lives in the top-bar Brush size control; labeled for Record completeness only).
- Skill docs in `.claude/skills/efx-paint-solid-bristle/` (4 files — see "Skill docs" below).

## Pins added / rewritten (per test file)

### packages/efx-watercolor/src/playground/bristles.test.ts
- new describe `'pressureTaperFactor — the pressure-invariant surface base (quick 261224-j3y)'`:
  - `'returns exactly 1 for every Medium surface response at any pressure and exponent'`
  - `'keeps the preset exponent taper for every non-surface brush'`
  - `'never returns NaN and pins the source export'` (`expectContains(SOURCE, 'export function pressureTaperFactor(')`)

### packages/efx-watercolor/src/playground/solidPressureSize.test.ts
- ROOT namespace cast adds `pressureTaperFactor`.
- new describe `'the pressure-invariant surface base (quick 261224-j3y)'`:
  - `'pressureTaperFactor is exported from bristles.ts and re-exported at the package root'`
  - `'Engine.brushRadius applies the ONE taper helper'` (source pin `pressureTaperFactor(b.id, pr, b.pressureSize)`)
  - `'Max size 0 paints exactly the Brush size at every pen pressure — all eight surface responses'` (through the REAL `Engine.brushRadius`, arm 1 sized brush `pressureSize 0`, arm 2 document `setSolidTuning({ pressureSize: 0 })`, pressure 0 / 0.1 / 0.4 / 1 → base `size[1]·SIZE_MULT_AT_HALF·0.8` at 10 decimals)
  - `'diameter(p) = brushPx + maxPx·p — Max size 300 moves the radius linearly with pressure'` (bristle-round / bristle-chalk / bristle-acrylic → `base + 300·p/(2·H)`)
- rewritten: `'bristle-round: the base is pressure-invariant — the px addition is the only pressure-size term'` (was the stale stacking claim); `'ordered footprint on the REAL Engine.brushRadius: the Gouache base is pressure-invariant and grows with the document Max size'` (was the Gouache document Pressure size stacking test, keeps its `toBeGreaterThan`); header comment stacking sentence rewritten. Watercolor-inert test (`'round'`) untouched.

### packages/efx-watercolor/src/playground/solidTuning.test.ts
- rewritten: `'Gouache (bristle-round): pressure-invariant base plus the px addition — diameter(p) = brushPx + maxPx·p'` (base + 500/(2·1080) at sizePr 1, base + 200/(2·1080) at sizePr 0.4, plus the Max size 0 arm at 0.4); header comment stacking sentence rewritten. `'round'` inert test and the source pins untouched.

### packages/efx-watercolor/src/playground/engineTraceSpacing.test.ts
- new `const BRISTLE_FULL_SIZE = 0.05`; `bristleRadius(scale)` = `BRISTLE_FULL_SIZE * sizeMult(scale) * BRISTLE_RADIUS_0_8`; header comment rewritten (old `(0.011 + (0.05 - 0.011) * 0^pressureSize)` formula gone).
- `'floors a Size 1 Bristle Round at one device pixel (widthFactor 0.5) and emits ~1 dab per device px'` (widthFrom/widthTo 0.5 → 0.9033 px floored, gaps toBeCloseTo FLOOR 12, amountScale 1.10706).
- new `'leaves a widthFactor-1 Size 1 Bristle Round on its shipped spacing (1.8066 px, above the floor)'` (expected = bristleRadius(SIZE_1)·bristleSpacingFrac(1), > 1 px, gaps 12 decimals, amountScale 1).
- water branch literal now `BRISTLE_FULL_SIZE` (×1.3, no samplingScale → 2.35 px); ROUND branch keeps `0.011`; compensation test width 0.5, `shipped = bristleRadius(SIZE_1) * 0.5 * bristleSpacingFrac(1)`, expected = FLOOR / shipped ≈ 1.10706.
- Size 30 / Size 100 test left as-is (computed expectations become 13.23 px / 8.09 px, both > 1 px); pressure-drop / zero-radius / scope pins untouched.

### packages/efx-watercolor/src/playground/projectionPressureSize.test.ts
- the fixture guard replaced: `delta = ramp.records[0].r − touchDown.records[0].r` → `toBeCloseTo((200 * (1 - 0.2)) / (2 * DH), 10)` (0.074074) + `toBeGreaterThan(0)`; the old `> touchDown * 1.5` ratio guard fails at the new ratio 1.478 and was replaced by the exact delta; comment rewritten.

### app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
- new `'linear size law — diameter(p) = brushPx + maxPx·p for Brush size 10 px + Max size 300'` (imports `responseFullPressureSize`; `canonicalFromDiameter(10, responseFullPressureSize(id, null, NEUTRAL_TOOL_OVERRIDES), H)`; `responseFullPressureSize(...) === brushOf(id).size[1]`; for [0, 10], [0.1, 40], [0.4, 130], [1, 310]: `radiusDoc` toBeCloseTo `(10 + 300·p)/(2·H)` and `diameterPx/(2·H)` at 10 decimals; ids bristle-round / bristle-chalk / bristle-acrylic).
- rewritten `'every Medium surface response has a pressure-invariant base — Max size 0 is exactly the Brush size at every pressure'` (all 8 ids, base = `size[1]·sizeMult(40)·0.8`, pressures 0 / 0.1 / 0.4 / 1, plus the mouse arm pressureSize 500 + sizePressure 0 → base); describe comment rewritten. bristle-solid tests and the round / pen / lift inert test untouched.

### app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
- new `'the base of every Medium surface response is pressure-invariant — diameter(p) = brushPx + maxPx·p'` (bristle-round / bristle-chalk, SIZE.height 1000: base constancy at 0 / 0.2 / 0.5; `paintRadiusDocFor(..., 0.4, 300) − (..., 0.4, 0)` = `(300·0.4)/(2·1000)` = 0.06 doc (60 px); same at pressure 1 = 0.15 doc (150 px); footprint agreement with `aquarelleFootprintFor` at 12 decimals for 0.2 / 0.5 / 1 with pressureSize 300).
- stale comment rewritten; bristle-solid tests untouched.

### app/src/components/shared/sliderStepperBands.test.ts (rewritten — 512-grid)
- `TRACK_MAX = PAINT_SIZE_MAX_PX` (512) and the scale test asserts 512; describe renamed `'sliderStepperBands — the dual-band track scale (quick 261221-lqu, 512 px since 261224-j3y)'`.
- `'splits the 512 px track into the blue size band and the yellow Max size reach'` — (10, 512, 50, 500) → trackMax 512, primary 10/512, end 60/512, width 50/512.
- `'pins the yellow thumb at the track end when Brush size + Max size passes 512'` — (400, 512, 300, 500) → primary 400/512, end 1, width 112/512 = 0.21875.
- `'merges both thumbs at the track end at 512 (size 512 + Max size 500)'` — end 1, width 0.
- `'a zero Max size is a zero-width yellow band starting at the blue end'`; clamps 9999 → primaryFraction 1, 0 → 0, −5 → 0, NaN secondary → width 0; all-NaN / zeroMax / negativeMax zero layouts.
- pointer on the 512 grid: `'primary (Brush size) maps the whole 512 px track onto 1..512'` (0→1, 0.5→256, 1→512, −3→1, 2→512, NaN→1, {0.5, step 10}→260); `'secondary (Max size) maps the pointer to Max size 0..500 above the primary end'` (0.5→246, 0.005→0, 0→0, NaN→0, (0.4, primaryValue 512)→0, (1, primaryValue 512)→0, 1→500, (0, primaryValue 10, secondaryMin 5)→5, (1, primaryValue 400)→112).
- grab test renamed `'coincident thumbs (Max size 0): left of the shared end grabs size, right grabs Max size'`, fractions /512 (10/512 vs 60/512; coincident 50/512); colors test `'is the artist mockup pair — blue Brush size thumb, yellow Max size thumb'`. Degenerate tests unchanged.

### app/src/components/shared/SliderStepper.test.tsx
- `trackTarget(width = 512)`; `baseDual()` `secondaryLabel: 'Max size'`; describe comment rewritten (ONE 512 px track).
- renamed/re-derived: `'draws both readouts and the blue/yellow thumbs on the 512 px track — no switcher'` (aria 'Max size', fill 60/512, blue left 10/512, yellow left 60/512); `'the active band wears the highlight — yellow thumb and Max size readout when Max size is active'`; `'a zero Max size renders no yellow thumb and the fill ends at the blue thumb'` (fill 10/512); blue drag (pointerdown 20 → 20, 256 → 256, 512 → 512, commit 512); yellow drag (100 → 90 secondary, 256 → 246, 0 → 0, 512 → 500, commit 500); coincident (5 → 5 primary, 110 → 100 secondary).
- new: `'a pinned yellow thumb sits at the track end while the blue thumb keeps its own position'` (400/300: fill fraction 1, blue 400/512, yellow left 1, yellow rendered); `'merged at 512 the yellow thumb is hidden — the fill and blue thumb sit at the track end'` (512/300: no `slider-stepper-thumb-secondary`, fill 1, blue 1); `'a pinned drag grabs the yellow thumb at the track end; the blue thumb still reaches 512'` (pointerdown 512 → secondary → onSecondaryChange(112) + commit 112; pointerdown 400 → primary → move 512 → onPrimaryChange(512) + commit 512).

### app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
- `expect(dual.secondaryLabel).toBe('Max size')`; `expect(node.props.ariaLabel).toBe('Max size')` (active Max size band); titles `'each band writer routes to its own store — blue → Brush size, yellow → Max size'` and `'Max size band active swaps the ± target to Max size'`; describe comment updated.
- positive source pins added in the `'source pins (dual band)'` test: `body.split("secondaryLabel: 'Max size'").length - 1` → 1 and `body.split("ariaLabel={pressureBandActive ? 'Max size' : 'Brush size'}").length - 1` → 1. Existing pins (writers, dualBand, physics-brush-size) untouched.

## Law numbers

- Base of every Medium surface response at every pressure: `size[1]·sizeMult·0.8` (all 8 presets share `size: [0.011, 0.05]`; `sizeMult(SIZE_1 = 1/32)` = 0.357025 → Size 1 base radius 0.014281 doc).
- `diameter(p) = brushPx + maxPx·p` → Brush size 10 + Max size 300 gives 10 / 40 / 130 / 310 px at p = 0 / 0.1 / 0.4 / 1; Max size 0 = exactly the Brush size at every pressure.
- Engine trace spacing (bristle-round = surface response, spacing 0.14, aspect 0.7): Size 1 widthFactor 1 spacing 1.8066 px (no floor, amountScale 1); widthFactor 0.5 spacing 0.9033 px (floored, amountScale 1.10706); Size 30 → 13.23 px; Size 100 (samplingScale 2) → 8.09 px; water branch (×1.3) → 2.35 px; watercolor ROUND stays 0.011 → 1.018 px.
- Projection fixture: base 0.05·3.4094·0.8 = 0.13638 doc; touch-down p=0.2 → 0.15489; ramp peak p=1 → 0.22897; ratio 1.478; exact delta 200·(1−0.2)/(2·1080) = 0.074074.
- Stroke band (height 1000): Max size 300 growth = (300·0.4)/(2·1000) = 0.06 doc (60 px) at p=0.4 and (300)/(2·1000) = 0.15 doc (150 px) at p=1.
- Dual-band (trackMax = 512): (10, 512, 50, 500) → 10/512, 60/512, width 50/512; pinned (400, 512, 300, 500) → end 1, width 112/512 (0.21875); merged (512, 512, 500, 500) → width 0; pointer on the 512 grid (primary 0.5 → 256, secondary (1, primaryValue 400) → 112); grab fractions /512.

## Stayed untouched

- `BRUSH_PRESETS` data and every preset `pressureSize` exponent; `brushes.test.ts`.
- `solidPressureRadius` body and its gate line `if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;`.
- `brushBridge.ts`; stored record keys / field names (`pressureSize`, `solidPressureSize`, AQTL, schema, `snapshotAquarelleRecord`, per-stroke recording).
- Watercolor responses (`'round'`, `'detail'`, `'flat'`…) and Pen 1B — they keep the preset exponent taper and return 0 from `solidPressureRadius`.
- Probe sources; the spike-findings skill; `SliderStepper.tsx` logic; `PhysicsPaintTopBar` ids / min / max / writers / `primaryLabel`; `MediumSettingsPanel` sections.
- No new dependencies. `.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md` (hook-modified) and the untracked quick dir were not staged by the executor.

## Gates (full, from the repo checkout root)

| Gate | Command | Result |
| --- | --- | --- |
| package build | `pnpm --dir packages/efx-watercolor run build` | PASS — tsup ESM + DTS |
| package check | `pnpm --dir packages/efx-watercolor run check` | PASS — tsc --noEmit clean |
| package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 71 files, 1786 passed \| 8 skipped (1794), 3.87 s |
| app tsc | `pnpm --dir app exec tsc --noEmit` | PASS — exit 0 |
| app vitest | `pnpm --dir app exec vitest run` | PASS baseline — clean run: 2 failed files / 524 passed / 2 skipped (528), 9 failed / 11294 passed / 1 skipped / 96 todo (11400) — the 9 are pre-existing unrelated (`PhysicsPaintReferenceGhost.test.ts` ×8 `scratchCtx.getImageData is not a function`, `projectIoFailureDialog.test.ts` ×1 `reportLatchedIoFailure` count 1 vs 2). Runs 1 and 3 also hit the known pre-existing `physicPaintBridge.test.ts` 20 s timeout flake under full-suite load (10 failed / 11293 passed); the bridge file passes in isolation (1 file, 222 passed \| 1 skipped) |

Targeted suites during the tasks: Task 1 — package 5 files 185/185 pass, app pair 79/79 pass; Task 2 — `sliderStepperBands.test.ts` + `SliderStepper.test.tsx` 84 tests pass; Task 3 — `PhysicsPaintTopBar.test.ts` and the full app suite above.

## Skill docs (`.claude/skills/efx-paint-solid-bristle/`)

- `SKILL.md` — description keywords + routing row (pressureTaperFactor, pressure-invariant Medium surface base, Max size, the 512 px dual-band top-bar control) + a new paragraph after the §4.2 paragraph: "The pressure-invariant surface base + Max size (quick 261224-j3y, artist ruling 2026-12-24; UAT rows PENDING)".
- `references/dynamic-size.md` — the 261221-kwj paragraph rewritten (pressure-invariant base via `pressureTaperFactor`, `diameter(p) = brushPx + maxPx·p`, Max size 0 = exactly Brush size, three mirrors, watercolor / Pen 1B keep the exponent taper); the 261221-lqu paragraph rewritten (ONE 512 px track, `trackMax = primaryMax`, pinned / merged / hidden, 'Max size' label); appended the bold **Quick 261224-j3y** paragraph with the four fixes and pins.
- `references/verification-gates.md` — dynamic-size bullet updated (pressure-invariant base, linear law, `'pen'` / `'round'` keep the exponent taper and still return 0); new bullet "Pressure-invariant surface base + Max size (quick 261224-j3y; live UAT rows PENDING)" with the pins, trace spacing numbers, projection delta, dual-band numbers and the 'Max size' label.
- `references/seams-and-files.md` — new concern → files row `Pressure-invariant surface base + Max size (quick 261224-j3y)` naming the code files, tests and skill references.

## Task Commits

Each task was committed atomically (TDD tasks: RED then GREEN):

1. **Task 1 (RED): one pressure-taper law pins** - `9f0800184` (test)
2. **Task 1 (GREEN): `pressureTaperFactor` + three mirror call sites** - `1c9680882` (feat)
3. **Task 2 (RED): dual-band slider pins on ONE 512 px track** - `327dd724f` (test)
4. **Task 2 (GREEN): dual-band math on ONE 512 px track** - `cd55789bd` (feat)
5. **Task 3: 'Max size' label rename + skill docs** - `5fa13bcf5` (feat)

**Plan metadata:** SUMMARY / PLAN are left to the orchestrator (docs commit, Step 8); the plan-head ledger `.git/gsd-plan-head-before-261224-j3y-01` = `7173b79489bc0c6a9a309f0054f995a520bb0897`; measured `git rev-list --count base..HEAD` = 5; realized diff 104,107 chars → 26,026 tokens (chars/4).

## Decisions Made

- ONE package helper `pressureTaperFactor(brushId, pressure, exponent)` in `bristles.ts` (re-exported at the package root) shared by `Engine.brushRadius`, `aquarelleFootprint.brushRadius` and `aquarelleStrokeBand.paintRadiusDocFor` — the three mirrors cannot drift.
- The base of the eight Medium surface responses is pressure-invariant (`size[1]`), so Max size 0 = exactly the Brush size at every pressure and the px addition is the ONLY pressure-size term; `bristle-solid` / `bristle-solid-paint` were exponent 0 → byte-identical.
- Dual-band math on ONE 512 px track (`trackMax = primaryMax`): yellow end = `min(1, (primary + secondary)/512)` → pinned at the track end, width 0 merged, hidden at Max size 0; pointer mapping and grab on the 512 grid; `sliderDualBandGrab` logic untouched.
- Visible label renamed to 'Max size'; field names, schema, writers and stored records untouched.
- Every affected assertion re-derived from the new law; none deleted or loosened; live UAT rows recorded PENDING.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- **Pre-existing unrelated app test failures** (not caused by this quick, same baseline as 261223-pep): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`) and `src/lib/projectIoFailureDialog.test.ts` ×1 (`autoSave.ts reportLatchedIoFailure` count 1 vs expected 2). Not fixed (scope boundary).
- **Pre-existing `physicPaintBridge.test.ts` 20 s timeout flake** under full-suite load (runs 1 and 3) — passes in isolation (222 passed, 1 skipped); the clean run was the baseline above.
- `SliderStepper.test.tsx` is executed through the 4-line launcher `SliderStepper.test.tsx.test.ts` (the app vitest config matches `*.test.ts` only), so the run reports that filename (71 tests) — observed, not changed.
- The plan-head ledger for this plan did not exist at session start; it was written with the pre-plan HEAD (`7173b7948`) before measuring the SUMMARY counts.

## Live UAT — FIVE rows APPROVED (artist live UAT 2026-12-24)

| # | Row | Status |
| --- | --- | --- |
| 1 | Brush size 10 + Max size 300 → light pen pressure ~10–50 px, full ~310 px (linear-ish) | APPROVED |
| 2 | Brush size 50 + Max size 0 → exactly 50 px at every pen pressure, all 8 Medium responses (no doubled variation) | APPROVED |
| 3 | Top-bar readout label + aria read "Max size", "Brush size" unchanged | APPROVED |
| 4 | Dual-band slider: yellow thumb pinned at the track end when Brush size + Max size exceeds 512 while the blue thumb still reaches 512; both merge at 512; Max size 0 hides the yellow thumb | APPROVED |
| 5 | Replay / bake identical to live; existing records keep their footprint | APPROVED |

## Live UAT — artist APPROVED (2026-12-24)

_All 5 rows above: artist APPROVED live in the Studio on 2026-12-24._

- Shipped law accepted as-is: `diameter(p) = brushPx + maxPx·p` (pressure-invariant surface base via `pressureTaperFactor`), 'Max size' label, ONE 512 px dual-band track — no retune.
- Commits: `9f0800184`, `1c9680882`, `327dd724f`, `cd55789bd`, `5fa13bcf5` (code + skill docs); docs `d61023c37`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Live UAT: artist APPROVED all 5 rows on 2026-12-24 (see the "Live UAT — artist APPROVED" section).

---
*Phase: 261224-j3y-brush-size-max-size-pressure-size-respon*
*Completed: 2026-12-24 (UAT APPROVED — artist)*

## Self-Check: PASSED

- Created files exist: SUMMARY.md, bristles.ts, index.ts, Engine.ts, aquarelleFootprint.ts, aquarelleStrokeBand.ts, sliderStepperBands.ts, PhysicsPaintTopBar.tsx, MediumSettingsPanel.tsx — all FOUND.
- Commits exist (ancestors of HEAD): 9f0800184, 1c9680882, 327dd724f, cd55789bd, 5fa13bcf5 — all FOUND.
