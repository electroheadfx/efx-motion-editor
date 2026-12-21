---
phase: 261221-lqu
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
  - app/src/components/shared/sliderStepperBands.ts
  - app/src/components/shared/sliderStepperBands.test.ts
  - app/src/components/shared/SliderStepper.tsx
  - app/src/components/shared/SliderStepper.test.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md
autonomous: true
requirements:
  - lqu-01
  - lqu-02
  - lqu-03
  - lqu-04
estimate:
  tokens: 20000
  raw_tokens: 40000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Solid context only (brush tool + `SOLID_RESPONSE_IDS.has(selectedTipId)` — `bristle-solid`, `bristle-solid-paint`): the Studio top-bar `physics-brush-size` control is a dual-band SliderStepper — blue band (`#365ed6`) = Brush size px (1..512), orange band (`#f5a623`) = the extra reach at full pen pressure (Pressure size px, 0..500) drawn from the blue end to `size + pressureSize`, both bands always visible on a track whose display scale is 1012 px (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max = 512 + 500`); the value readout on top shows the value being edited. Every other response, Watercolor and the non-brush tools render the existing plain Brush size control byte-identical (no orange band, no switcher)."
    - "A small Size / Pressure two-state switcher chooses what the drag, the ± steppers and the typed value edit. Pinned drag semantics (planner decision, spec §2): option b — the switcher defines the drag target. Size → canonical brush size 1..512 via `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` + `commitAquarelleSelectionParam('size', …)`; Pressure → `SolidTuning.pressureSize` 0..500 via `onSolidTuningChange({ pressureSize: value })` / `onSolidTuningCommit({ pressureSize: value })` (the Render tab Pressize size writer); no cross-writing; one undo entry per gesture per store."
    - "Pure band math in `app/src/components/shared/sliderStepperBands.ts` (`sliderDualBandLayout`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`): track max 1012; blue end = size clamped 1..512; orange end = size + pressureSize clamped at 1012 → pressureSize 0..500; blue never exceeds orange; Pressure size 0 → zero-width orange band; out-of-band and NaN inputs clamp, never NaN. Unit-tested."
    - "Shared `SliderStepper` gains optional `dualBand` props: absent (or non-studioBar) leaves every existing slider's output and hook order byte-identical (5 `useRef(` + 1 `useEffect(`). The studioBar visual restyle (user request, reference screenshot `/Users/lmarques/Desktop/Capture d’écran 2026-12-21 à 15.04.53.png`): dark rounded track `#222222`, muted blue-gray fill `#526571`, brighter blue rounded thumb `#3289cc`; dual bands use their own fills (`#365ed6` / `#f5a623`) and lighter thumbs (`#6f90ff` / `#fbbf24`). The existing studio look unit pins are updated; the final look is live UAT."
    - "Render tab `Pressure size` row stays (same field, same writer; two controls, one value); the cursor ring / engine footprint already grow with real pen pressure — no change; dynamic-size law, canonical Size range, SolidTuning bands untouched; no new store; no new `setAquarelleParam` call in the top bar; package root exports `SOLID_RESPONSE_IDS`; full gate matrix green (`pnpm --dir packages/efx-watercolor run build` / `run check` / `exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`); skill docs updated; SUMMARY records the contract's 9 pending live UAT rows + the restyle look row."
  artifacts:
    - app/src/components/shared/sliderStepperBands.ts
    - app/src/components/shared/sliderStepperBands.test.ts
    - app/src/components/shared/SliderStepper.tsx
    - app/src/components/shared/SliderStepper.test.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md
  key_links:
    - from: app/src/components/shared/SliderStepper.tsx
      to: app/src/components/shared/sliderStepperBands.ts
      via: "`sliderDualBandLayout` (fills/thumbs fractions) + `sliderDualBandPointerValue` (drag mapping on the layout `trackMax`) + `SLIDER_DUAL_BAND_COLORS` — pure module (no Preact/DOM imports), engaged only when `studioBar && dualBand`"
    - from: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
      to: app/src/components/shared/SliderStepper.tsx
      via: "`dualBand` prop through `TopBarSlider` only when `activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)`; the switcher callback writes the active-band signal"
    - from: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "`aquarelleBrushSizeBand.value` (read) + `setAquarelleBrushSizeBand` (switcher click) — session-only, never recorded"
    - from: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "`solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit` top-bar props — the same trio the rightPanel bundle carries; topBar memo deps include `aquarelleSolidTuning.value` and `launchContext?.layerId`"
    - from: app/src/components/physic-paint/physicsPaintStudio.css
      to: app/src/components/shared/SliderStepper.tsx
      via: "3-class `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio` dark-track (`#222222 !important`) rule; the restyle geometry (5px radius track, 2px-inset fill, 12px thumb, dual fills/thumbs) lives inline in the component"
---

<objective>
Make the Studio top-bar Brush size control (`physics-brush-size`, rendered by `PhysicsPaintTopBar`) a dual-band SliderStepper in the Solid response context — blue band = canonical Brush size (1..512 px), orange band = the extra reach at full pen pressure (Pressure size px, 0..500), both drawn on one track whose display scale is 1012 px (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max = 512 + 500`) — with a small Size / Pressure switcher that chooses the value the drag, the ± steppers and the typed value edit. Also restyle the Studio (`studioBar`) SliderStepper to the user's reference look (screenshot `/Users/lmarques/Desktop/Capture d’écran 2026-12-21 à 15.04.53.png`): dark rounded track, muted blue-gray fill from the left, brighter blue rounded thumb/segment at the right edge of the fill (dual bands use their own fills `#365ed6` / `#f5a623` and lighter thumbs).

The contract (`SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md` — implement exactly):
- §1 One control, two bands: blue `#365ed6` band = base Brush Size (0, size] px; orange `#f5a623` band = extra reach at full pen pressure (size, size + pressureSize] px; both bands always visible; value readout on top shows the value being edited.
- §2 Size / Pressure switcher: small two-state switcher chooses what drag + ± steppers + typed value edit: Size → canonical brush size 1..512 via `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))`; Pressure → `SolidTuning.pressureSize` 0..500 via the Render-tab writer `onSolidTuningChange` / `onSolidTuningCommit({ pressureSize })`. **Pinned drag semantics (planner decision): option b — the switcher defines the drag target.** With the switcher on Size, dragging anywhere on the track (blue or orange area) edits Brush size (the orange end follows at size + pressureSize, Pressure size unchanged); with the switcher on Pressure, dragging edits Pressure size (the blue part stays). One gesture = one value = one store = one undo entry.
- §3 Track scale: `PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max` = 512 + 500 = 1012 px (display only); blue end = size clamped 1..512; orange end = size + pressureSize clamped at 1012 → pressureSize 0..500; blue never exceeds orange.
- §4 Scope v1 Solid only: `SOLID_RESPONSE_IDS` (bristle-solid, bristle-solid-paint) — other responses and Watercolor keep today's plain Brush size control byte-identical.
- §5 Two stores, one undo per gesture per store: existing writers + coalescing brackets (`onBrushSizeChange` → `setAquarelleParam('size', …)`; `onSolidTuningChange/Commit` → the documented Solid tuning writer with `coalesceTuningGesture`), no cross-writing.
- §6 Shared SliderStepper gains optional dual-band props; absent props leave every existing slider byte-identical (`onCommit` precedent, quick 261111-tul).
- §7 Render tab `Pressure size` row stays (same field, same writer; two controls, one value).
- §8 The cursor ring already grows with real pen pressure — no change.

Non-goals (verbatim from the spec): no change to the dynamic-size law (`solidPressureRadius`), the canonical Size range or the SolidTuning bands; no new store; no change to the non-Solid brush size control; no server start, no watch-mode vitest, no push, no new dependency; no UI/CSS contract tests (the look is live UAT — but the existing studio style unit tests that pin the OLD look must be updated).

Planning note (single plan): quick workflow mandates one plan with 1-3 tasks. Estimate calibrated — raw projection 40000 × factor 0.5 = 20000 tokens (`estimate-calibration`: factor 0.5, sample_count 48 → confidence high), inside the smart-zone budget. Task 1 is the tracer slice: the pure band-math helper (tested first) plus the package-root `SOLID_RESPONSE_IDS` export the Solid-only gate needs — RED first. Task 2 adds the optional `dualBand` props, the switcher and the studio restyle to the shared SliderStepper (existing studio look tests updated; RED first). Task 3 wires the top bar (Solid-only gate, active-band signal, the two writers), threads the tuning trio through PhysicsPaintStudio, adds the unit pins, updates the skill docs, runs the full gate matrix and writes the SUMMARY.

Scope note (kwj contract, 2026-12-21): quick 261221-kwj extended the `solidPressureRadius` LAW to the 8 surface responses (render-time footprint growth). This UI contract's §4 explicitly keeps THIS control's gate on `SOLID_RESPONSE_IDS` (the 2 Solid ids) — do NOT widen it to the 8; Gouache/Acrylic/etc. keep today's plain Brush size control (the Render-tab Pressure size row still serves them).

Requirement map (frontmatter requirement IDs → spec sections):
- lqu-01 → §3 track scale 1012 + pure band math helper + `SOLID_RESPONSE_IDS` exported at the package root (Task 1).
- lqu-02 → §1/§2/§6 dual-band SliderStepper props, always-visible bands, Size/Pressure switcher, pinned drag semantics (option b), studio restyle (Task 2).
- lqu-03 → §4/§5/§7/§8 Solid-only gate `SOLID_RESPONSE_IDS`, active-band signal, two-store writers with one undo per gesture per store, Render row + ring untouched (Task 3).
- lqu-04 → Gates (unit pins, source pins, full gate matrix) + skill docs + SUMMARY with the 9 pending live UAT rows (Task 3).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
@.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
@.claude/skills/efx-paint-solid-bristle/references/verification-gates.md
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Pure band-math helper (`sliderStepperBands.ts`) + package-root `SOLID_RESPONSE_IDS` export</name>
  <files>app/src/components/shared/sliderStepperBands.ts, app/src/components/shared/sliderStepperBands.test.ts, packages/efx-watercolor/src/playground/index.ts, packages/efx-watercolor/src/playground/solidPressureSize.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md (lines 1-137 — full contract)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/aquarelleBrushSize.ts (lines 35-55 — `PAINT_SIZE_MIN_PX = 1`, `PAINT_SIZE_MAX_PX = 512`)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/bristles.ts (lines 480-580 — `SOLID_TUNING_BANDS` 488, the `pressureSize` band ~513 (min 0, max 500), `SURFACE_BRISTLE_RESPONSE_IDS` 524, `SOLID_RESPONSE_IDS` 539 — the 2 Solid ids)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/index.ts (lines 25-45 — the `./bristles` export block 29-35)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/solidPressureSize.test.ts (lines 1-120 — the `BRISTLES` cast, `INDEX_SOURCE`; lines 320-380 — the gate-set describes)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/shared/SliderStepper.tsx (lines 538-557 — the existing pointer-snapping idiom the helper mirrors)
  </read_first>
  <behavior>
    - RED first: create `sliderStepperBands.test.ts` BEFORE `sliderStepperBands.ts`; run `pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts` and confirm it fails on the missing module; add the root-export pin in `solidPressureSize.test.ts` and confirm it fails before the `index.ts` edit.
    - `sliderStepperBands.test.ts` — the unit pins exactly:
      - Track scale from the REAL constants: `PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max === 1012` (import `PAINT_SIZE_MAX_PX`/`PAINT_SIZE_MIN_PX` from `../physic-paint/engine/aquarelleBrushSize`, `SOLID_TUNING_BANDS` from `@efxlab/efx-watercolor`; `PAINT_SIZE_MIN_PX === 1`, `SOLID_TUNING_BANDS.pressureSize.min === 0`).
      - Layout: `sliderDualBandLayout({ primaryValue: 10, primaryMax: 512, secondaryValue: 50, secondaryMax: 500 })` → `trackMax: 1012`, `primaryFraction` closeTo `10 / 1012`, `secondaryEndFraction` closeTo `60 / 1012`, `secondaryWidthFraction` closeTo `50 / 1012`.
      - Ceiling: `{ primaryValue: 512, primaryMax: 512, secondaryValue: 500, secondaryMax: 500 }` → `secondaryEndFraction` 1, `secondaryWidthFraction` closeTo `500 / 1012`.
      - Zero secondary: `{ primaryValue: 50, primaryMax: 512, secondaryValue: 0, secondaryMax: 500 }` → `secondaryWidthFraction` 0, `secondaryEndFraction` === `primaryFraction`.
      - Clamps: primary 0 or −5 → `primaryFraction` 0; primary 9999 → closeTo `512 / 1012`; secondary NaN → 0; all-NaN input → all 0; maxes ≤ 0 → all 0 (no NaN anywhere).
      - Pointer mapping, primary (`active: 'primary'`, primaryMin 1, primaryMax 512, secondaryMin 0, secondaryMax 500, step 1): fraction 0 → 1; 0.5 → 506; 1 → 512; −3 → 1; 2 → 512; NaN → 1; step 10 at fraction 0.5 → 510.
      - Pointer mapping, secondary: `primaryValue: 10` (min 1, max 512, secondaryMin 0, secondaryMax 500): fraction 0.5 → 496; 0.005 → 0; 0 → 0; NaN → 0; `primaryValue: 512`: fraction 0.4 → 0, fraction 1 → 500; `secondaryMin: 5` with `primaryValue: 10`, fraction 0 → 5.
      - Colors: `SLIDER_DUAL_BAND_COLORS` deep-equals `{ primary: '#365ed6', secondary: '#f5a623' }`.
    - `solidPressureSize.test.ts` — add the root-export pin in the gate-set describe (near the existing `SOLID_RESPONSE_IDS` pins): `expect(INDEX_SOURCE).toContain('SOLID_RESPONSE_IDS,')` and, via a namespace import of `./index` (add `import * as rootModule from './index'` if not already imported), `expect([...rootModule.SOLID_RESPONSE_IDS].sort()).toEqual(['bristle-solid', 'bristle-solid-paint'])`. Do not weaken any existing pin.
  </behavior>
  <action>
    Create the pure band-math helper (tested first) and export `SOLID_RESPONSE_IDS` from the package root — the Solid-only gate the top bar (Task 3) reads from `@efxlab/efx-watercolor`. No Preact or DOM imports in the helper; no new dependency; `vitest run` only (never watch); never start the dev server; never push.

    1. app/src/components/shared/sliderStepperBands.ts (new; pure module — imports nothing):
       - `export type SliderBand = 'primary' | 'secondary';`
       - `export const SLIDER_DUAL_BAND_COLORS = { primary: '#365ed6', secondary: '#f5a623' } as const;` (contract §1 blue Size band / orange Pressure band).
       - `export interface SliderDualBandLayoutInput { primaryValue: number; primaryMax: number; secondaryValue: number; secondaryMax: number; }`
       - `export interface SliderDualBandLayout { trackMax: number; primaryFraction: number; secondaryEndFraction: number; secondaryWidthFraction: number; }`
       - `export function sliderDualBandLayout(input: SliderDualBandLayoutInput): SliderDualBandLayout` — every input passes through a finite-or-zero guard (non-finite → 0); maxes clamp to ≥ 0; `trackMax = primaryMax + secondaryMax`; if `trackMax <= 0` return all zeros; `p = clamp(primaryValue, 0, primaryMax)`, `s = clamp(secondaryValue, 0, secondaryMax)`; `primaryFraction = p / trackMax`; `secondaryEndFraction = Math.min(1, (p + s) / trackMax)`; `secondaryWidthFraction = Math.max(0, secondaryEndFraction - primaryFraction)`.
       - `export interface SliderDualBandPointerInput { fraction: number; active: SliderBand; primaryValue: number; primaryMin: number; primaryMax: number; secondaryMin: number; secondaryMax: number; step?: number; }`
       - `export function sliderDualBandPointerValue(input: SliderDualBandPointerInput): number` — the pinned drag mapping (option b: the switcher defines the drag target; `fraction` is the pointer position along the whole track, 0..1): `step = finite step > 0 ? step : 1`; `snap(v) = Math.round(v / step) * step`; `f = clamp(finiteOrZero(fraction), 0, 1)`; maxima sanitize to ≥ 0; `trackMax = pMax + sMax`; if `trackMax <= 0` return the sanitized min of the active band (`active === 'primary' ? primaryMin : secondaryMin`); `active === 'primary'` → `clamp(snap(f * trackMax), pLo, pHi)` with `[pLo, pHi] = [sanitized primaryMin, max(sanitized primaryMin, pMax)]`; `active === 'secondary'` → `primaryClamped = clamp(finiteOrZero(primaryValue), 0, pMax)`; `end = snap(f * trackMax)`; `delta = snap(end - primaryClamped)`; return `clamp(delta, sLo, sHi)` with `[sLo, sHi] = [sanitized secondaryMin, max(sanitized secondaryMin, sMax)]`. Never returns NaN.
       - Header comment: track scale = primaryMax + secondaryMax (1012 px for the top-bar control: 512 + 500); blue (primary) end = Brush size px; orange (secondary) band spans from the blue end to primaryValue + secondaryValue; Pressure size 0 → zero-width band; the blue end never exceeds the orange end; the switcher defines the drag target (one gesture = one value = one store).

    2. app/src/components/shared/sliderStepperBands.test.ts (new) — the unit pins exactly as described in `<behavior>`.

    3. packages/efx-watercolor/src/playground/index.ts: add `SOLID_RESPONSE_IDS,` to the `./bristles` export block (lines 29-35, the block that already exports `DEFAULT_SOLID_TUNING`, `SOLID_TUNING_BANDS`, `solidPressureRadius`, `SOLID_PRESSURE_SIZE`, `SOLID_PRESSURE_SIZE_MAX`). One comment line above it: the two Solid response ids — the top-bar dual-band UI gate (quick 261221-lqu); the Pressure size LAW gate is `SURFACE_BRISTLE_RESPONSE_IDS` (quick 261221-kwj) and stays separate. Do not repeat the literal in the comment (the count pin is 1).

    4. packages/efx-watercolor/src/playground/solidPressureSize.test.ts: add the root-export pin as described in `<behavior>`. Keep every existing pin.

    Verify: rebuild the package dist (gitignored, not committed) for the app, run the package check, the two focused test files and the app typecheck.
  </action>
  <acceptance_criteria>
    - app/src/components/shared/sliderStepperBands.ts: `export const SLIDER_DUAL_BAND_COLORS` [HEAD=error:2 EXPECT==1]; `'#365ed6'` [HEAD=error:2 EXPECT==1]; `'#f5a623'` [HEAD=error:2 EXPECT==1]; `export function sliderDualBandLayout` [HEAD=error:2 EXPECT==1]; `export function sliderDualBandPointerValue` [HEAD=error:2 EXPECT==1]; `preact` [HEAD=error:2 EXPECT==0].
    - app/src/components/shared/sliderStepperBands.test.ts: `1012` [HEAD=error:2 EXPECT>=1]; `SLIDER_DUAL_BAND_COLORS` [HEAD=error:2 EXPECT>=1].
    - packages/efx-watercolor/src/playground/index.ts: `SOLID_RESPONSE_IDS` [HEAD=0 EXPECT==1].
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts: `SOLID_RESPONSE_IDS,` [HEAD=0 EXPECT>=1].
    - Tests: `sliderStepperBands.test.ts` green (1012 track scale from the real constants; layout 10/512/50/500 → 10/1012, 60/1012, 50/1012; ceiling 512/500 → end 1, width 500/1012; secondary 0 → width 0; clamps/NaN; pointer primary 1 / 506 / 512 / step-10 510; pointer secondary 496 / 0 / 500 / secondaryMin 5 → 5; colors `#365ed6` / `#f5a623`); root `SOLID_RESPONSE_IDS` = the 2 Solid ids; `solidPressureSize.test.ts` green.
    - `pnpm --dir packages/efx-watercolor run build` exit 0; `pnpm --dir packages/efx-watercolor run check` exit 0; `pnpm --dir app exec tsc --noEmit` exit 0.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts && pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts && pnpm --dir app exec tsc --noEmit</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>`sliderDualBandLayout` and `sliderDualBandPointerValue` live in the pure `sliderStepperBands.ts` with `SLIDER_DUAL_BAND_COLORS` (`#365ed6` / `#f5a623`) and unit pins for the 1012 track scale, clamps and the primary/secondary pointer mapping; the package root exports `SOLID_RESPONSE_IDS` (2 Solid ids); package build + check + focused tests + app tsc green.</done>
</task>

<task type="tdd" tdd="true">
  <name>Task 2: SliderStepper optional `dualBand` props, Size/Pressure switcher, studioBar restyle</name>
  <files>app/src/components/shared/SliderStepper.tsx, app/src/components/shared/SliderStepper.test.tsx, app/src/components/physic-paint/physicsPaintStudio.css</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/shared/sliderStepperBands.ts (created in Task 1)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/shared/SliderStepper.tsx (lines 1-112 props; 190-360 styles; 371-446 destructure + trackSpan; 493-602 pointer handlers; 645-705 fractions + cell; 709-827 render)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/shared/SliderStepper.test.tsx (lines 57-93 `renderStepper`/`byClass`/`findAll`; lines 395-434 `styleOf`/`trackTarget`/`cellsOf`/`cssRuleBody`; lines 436-620 the studio look pins to update)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css (lines 4220-4306 — Studio SliderStepper palette, cell chrome, the bevel rule block at 4279-4287)
    - /Users/lmarques/Desktop/Capture d’écran 2026-12-21 à 15.04.53.png (the user's reference look)
  </read_first>
  <behavior>
    - RED first: edit `SliderStepper.test.tsx` BEFORE `SliderStepper.tsx`/css; run `pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx` and confirm the new pins fail (no switcher, no thumb, old studio colours).
    - Update the existing studio look pins (they pin the OLD look and must move with the restyle):
      - `renders one box with a percentage fill — no thin line, no knob` (lines 446-471): bar keeps `position: 'relative'`, `overflow: 'hidden'`; NEW `borderRadius: '5px'` and NO hairline borders (`borderTop`/`borderBottom` undefined); the fill keeps `position: 'absolute'` and now carries `left: '2px'`, `top: '2px'`, `bottom: '2px'`, `borderRadius: '3px'`; for value 50 / min 0 / max 100 the width is `` `calc((100% - 16px) * 0.5 + 12px)` ``; the fill background is `#526571`; knob and track-line stay undefined; NEW studio thumb: class `slider-stepper-thumb-studio`, `data-testid="slider-stepper-thumb-studio"`, `position: 'absolute'`, `width: '12px'`, `top: '2px'`, `bottom: '2px'`, `borderRadius: '3px'`, background `#3289cc`, left `` `calc((100% - 16px) * 0.5 + 2px)` ``. Replace the old bevel pin: `cssRuleBody('.slider-stepper-progress-studio')` is now null, and `cssRuleBody('.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio')` exists and contains `#222222` and `!important`.
      - `flanks the box with the cells` (lines 473-512): replace the hairline `toMatchObject` assertion — `styleOf(bar).borderTop` and `borderBottom` undefined, `borderRadius` `'5px'`; keep `row gap 0`, the cell corner-radius checks, `borderRightColor: 'transparent'`.
      - `neutralizes the fill for a mixed selection` (lines 606-609): width is now `'0px'`.
      - Keep untouched: `defaults off` (436-444), `keeps the readout all-selected` (550-564), `gesture parity` (566-604), `the Studio stylesheet owns the cell chrome and the pressed-orange rule` (611-619), the non-studio tests (1-405), the theme-token tests (629-682), the commit tests (684-1232).
    - NEW `describe('dual band (quick 261221-lqu)')` (after the studio describe):
      1. absent `dualBand` → NO `.slider-stepper-band-switcher`, NO `slider-stepper-band-primary`/`slider-stepper-band-secondary`; the studio single bar renders the single fill + single thumb.
      2. `dualBand` WITHOUT `studioBar` → ignored: the plain bar still renders `slider-stepper-track-line` + `slider-stepper-knob`, no switcher, no band fills/thumbs.
      3. dual geometry — render `{ studioBar: true, min: 1, max: 512, value: 10, dualBand: { primaryValue: 10, primaryMin: 1, primaryMax: 512, secondaryValue: 50, secondaryMin: 0, secondaryMax: 500, active: 'primary', onActiveChange, primaryLabel: 'Size', secondaryLabel: 'Pressure' } }`: primary fill (`slider-stepper-progress-primary`, testid `slider-stepper-progress-primary`) background `#365ed6`, width `` `calc((100% - 16px) * ${10 / 1012} + 12px)` ``; secondary fill (`slider-stepper-progress-secondary`, testid `slider-stepper-progress-secondary`) background `#f5a623`, left `` `calc((100% - 16px) * ${10 / 1012} + 14px)` ``, width `` `calc((100% - 16px) * ${50 / 1012})` ``; primary thumb (`slider-stepper-thumb-primary`, testid `slider-stepper-thumb-primary`) background `#6f90ff`, left `` `calc((100% - 16px) * ${10 / 1012} + 2px)` ``; secondary thumb (`slider-stepper-thumb-secondary`, testid `slider-stepper-thumb-secondary`) background `#fbbf24`, left `` `calc((100% - 16px) * ${60 / 1012} + 2px)` ``.
      4. `secondaryValue: 0` → NO secondary fill and NO secondary thumb; primary renders.
      5. switcher: container class `slider-stepper-band-switcher`, `role="group"`, `data-testid="slider-stepper-band-switcher"`, `aria-label="Size / Pressure"`; two buttons class `slider-stepper-band-button` with testids `slider-stepper-band-primary`/`slider-stepper-band-secondary`, texts `Size` / `Pressure`; the active band's button carries `slider-stepper-band-button-active` and `aria-pressed="true"` (the other `"false"`); clicking the secondary button calls `onActiveChange('secondary')`; `disabled: true` disables both buttons.
      6. pointer mapping — `trackTarget(1012)` (clientX == fraction × 1012). `active: 'primary'`: pointerdown clientX 506 → onChange(506); clientX 0 → onChange(1); clientX 1012 → onChange(512); pointerup → onCommit(last). `active: 'secondary'` with `primaryValue: 10`: clientX 506 → onChange(496); clientX 0 → onChange(0); clientX 1012 → onChange(500); pointerup → onCommit(last).
      7. ± steppers with dual props: pointerdown on `slider-stepper-plus` (same event shape as the existing `gesture parity` test) → onChange(value + 1) — the component's own step law on `value` is unchanged (`value` is the active band's value passed by the top bar).
  </behavior>
  <action>
    Add the optional dual-band props + switcher to the shared SliderStepper and restyle the studioBar variant — RED first. Absent `dualBand` must leave every existing slider byte-identical in output and behavior; do NOT add a hook (`useRef(` stays 5, the one `useEffect(` stays 1); no new dependency; `vitest run` only (never watch); never start the dev server; never push. The look is live-UAT territory: only the existing studio style pins that pin the old look are updated.

    1. app/src/components/shared/SliderStepper.tsx:
       a. Imports: add `import { SLIDER_DUAL_BAND_COLORS, sliderDualBandLayout, sliderDualBandPointerValue } from './sliderStepperBands';` and `import type { SliderBand } from './sliderStepperBands';`.
       b. Export the dual-band prop shape and add the optional prop to `SliderStepperProps` right after `studioBar?: boolean;`:
          - `export interface SliderDualBandProps { primaryValue: number; primaryMin: number; primaryMax: number; secondaryValue: number; secondaryMin: number; secondaryMax: number; active: SliderBand; onActiveChange: (band: SliderBand) => void; primaryLabel: string; secondaryLabel: string; primaryColor?: string; secondaryColor?: string; }`
          - `dualBand?: SliderDualBandProps;` with a doc comment: optional second value band for the studioBar variant (quick 261221-lqu) — blue band = primary value, orange band = the secondary value drawn from the primary end; the switcher picks which value the drag, the ± steppers and the typed value edit; absent = every existing slider renders and behaves byte-identical.
       c. Styles — studioBar restyle to the user's reference look:
          - `BAR_STUDIO_STYLE`: keep `...BAR_STYLE`, `position: 'relative'`, `overflow: 'hidden'`, `padding: 0`; set `borderRadius: '5px'`; DELETE the `borderTop`/`borderBottom` hairline entries and their comment (the dark rounded track background comes from the stylesheet 3-class rule).
          - `PROGRESS_STUDIO_STYLE`: replace with `{ position: 'absolute', left: '2px', top: '2px', bottom: '2px', borderRadius: '3px', background: '#526571', zIndex: 0 }` (drop the old `height: '100%'` and the old grey fill literal).
          - Add `const STUDIO_TRACK_GUTTER_PX = 16;` and the four pure string builders (module scope):
            `studioThumbLeft(fraction)` → `` `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${fraction} + 2px)` ``;
            `studioFillWidth(fraction)` → `` `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${fraction} + 12px)` ``;
            `studioSecondaryLeft(primaryFraction)` → `` `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${primaryFraction} + 14px)` ``;
            `studioSecondaryWidth(widthFraction)` → `` `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${widthFraction})` ``.
          - Add `THUMB_STUDIO_STYLE = { position: 'absolute', top: '2px', bottom: '2px', width: '12px', borderRadius: '3px', zIndex: 0 }` and `SECONDARY_FILL_STUDIO_STYLE = { position: 'absolute', top: '2px', bottom: '2px', borderRadius: '3px', zIndex: 0 }`.
          - Add colour constants `STUDIO_THUMB_COLOR = '#3289cc'` (single studio thumb), `STUDIO_PRIMARY_THUMB_COLOR = '#6f90ff'`, `STUDIO_SECONDARY_THUMB_COLOR = '#fbbf24'`. The dual band default fills come from the imported `SLIDER_DUAL_BAND_COLORS` (never duplicated as hex literals in the component).
          - Add `BAND_SWITCHER_STYLE = { display: 'inline-flex', alignItems: 'center', gap: '2px', marginLeft: 'auto', flexShrink: 0 }` and `BAND_BUTTON_STYLE = { height: '17px', padding: '0 6px', borderRadius: '3px', border: '1px solid #565d64', background: '#34383b', color: '#a8b1ba', fontSize: '10px', fontWeight: 600, lineHeight: 1, cursor: 'pointer' }`.
       d. Destructure `dualBand` in the `SliderStepper` parameter list (after `studioBar = false,`). Immediately after `const trackSpan = trackCeiling - trackFloor;` (line 446) add exactly:
          - `const dual = studioBar ? dualBand : undefined;`
          - `const dualLayout = dual ? sliderDualBandLayout({ primaryValue: dual.primaryValue, primaryMax: dual.primaryMax, secondaryValue: dual.secondaryValue, secondaryMax: dual.secondaryMax }) : null;`
          - `const pointerSpan = dualLayout ? dualLayout.trackMax : trackSpan;`
          No new hooks; do not move existing hook calls.
       e. `valueFromPointer` (line 538): after the `rawFraction` line and BEFORE the `presets` branch add:
          `if (dual && dualLayout) return sliderDualBandPointerValue({ fraction: rawFraction, active: dual.active, primaryValue: dual.primaryValue, primaryMin: dual.primaryMin, primaryMax: dual.primaryMax, secondaryMin: dual.secondaryMin, secondaryMax: dual.secondaryMax, step });`
       f. `handleTrackPointerDown` (line 571): the guard becomes `if (disabled || pointerSpan <= 0) return;`.
       g. Label row (after the `<input ... />`, line 772, still inside the label-row div): render ONLY when `dual` — a `<div class="slider-stepper-band-switcher" role="group" aria-label={`${dual.primaryLabel} / ${dual.secondaryLabel}`} data-testid="slider-stepper-band-switcher" style={BAND_SWITCHER_STYLE}>` holding two `<button type="button">` in order primary then secondary: class `slider-stepper-band-button` (+ ` slider-stepper-band-button-active` when active), `aria-pressed={band === dual.active ? 'true' : 'false'}`, `disabled={disabled}`, `data-testid` `slider-stepper-band-primary` / `slider-stepper-band-secondary`, text `dual.primaryLabel` / `dual.secondaryLabel` (mixed case), `onClick={() => dual.onActiveChange(band)}`, style `BAND_BUTTON_STYLE` plus, when active, `{ borderColor: bandColor, background: bandColor, color: band === 'primary' ? '#fff' : '#241a05' }`, plus `{ opacity: 0.45 }` when disabled. `bandColor` = the band's `primaryColor`/`secondaryColor` override or the matching `SLIDER_DUAL_BAND_COLORS` default.
       h. Studio bar render (lines 774-819) — inside the bar, before the track div:
          - when `dual && dualLayout`: (1) primary fill `<div class="slider-stepper-progress slider-stepper-progress-studio slider-stepper-progress-primary" data-testid="slider-stepper-progress-primary" style={{ ...PROGRESS_STUDIO_STYLE, background: dual.primaryColor ?? SLIDER_DUAL_BAND_COLORS.primary, width: studioFillWidth(dualLayout.primaryFraction) }} />`; (2) when `dualLayout.secondaryWidthFraction > 0` the secondary fill `<div class="slider-stepper-progress slider-stepper-progress-studio slider-stepper-progress-secondary" data-testid="slider-stepper-progress-secondary" style={{ ...SECONDARY_FILL_STUDIO_STYLE, background: dual.secondaryColor ?? SLIDER_DUAL_BAND_COLORS.secondary, left: studioSecondaryLeft(dualLayout.primaryFraction), width: studioSecondaryWidth(dualLayout.secondaryWidthFraction) }} />`; (3) primary thumb `<div class="slider-stepper-thumb-studio slider-stepper-thumb-primary" data-testid="slider-stepper-thumb-primary" style={{ ...THUMB_STUDIO_STYLE, background: STUDIO_PRIMARY_THUMB_COLOR, left: studioThumbLeft(dualLayout.primaryFraction) }} />`; (4) when `dualLayout.secondaryWidthFraction > 0` the secondary thumb `<div class="slider-stepper-thumb-studio slider-stepper-thumb-secondary" data-testid="slider-stepper-thumb-secondary" style={{ ...THUMB_STUDIO_STYLE, background: STUDIO_SECONDARY_THUMB_COLOR, left: studioThumbLeft(dualLayout.secondaryEndFraction) }} />`.
          - when `studioBar && !dual`: the existing single fill div, class `slider-stepper-progress slider-stepper-progress-studio`, style `{ ...PROGRESS_STUDIO_STYLE }` with width `neutralMixed ? '0px' : studioFillWidth(shownFraction)`, PLUS the single studio thumb (skip when `neutralMixed`): `<div class="slider-stepper-thumb-studio" data-testid="slider-stepper-thumb-studio" style={{ ...THUMB_STUDIO_STYLE, background: STUDIO_THUMB_COLOR, left: studioThumbLeft(shownFraction) }} />`.
          - non-studio branch: UNTOUCHED (same elements, same styles, same order).
          The track div keeps its handlers on the same element (fills/thumbs sit behind it at zIndex 0; the studio track is zIndex 1).
       i. Value readout, aria labels, root class, `below`, testids and the whole commit law: unchanged.

    2. app/src/components/physic-paint/physicsPaintStudio.css (lines 4220-4287):
       - After the `.physics-paint-studio .slider-stepper-bar { background: #34383b !important; }` block (line 4235) add the more specific 3-class rule:
         `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio { background: #222222 !important; }`
         with a one-line comment: quick 261221-lqu studio slider restyle — dark rounded track (the 5px radius lives inline in BAR_STUDIO_STYLE); the shared rule above still skins every other studio slider.
       - DELETE the bevel rule block at lines 4279-4287 (its comment + the `.slider-stepper-progress-studio` rule carrying `box-sizing` and the four hairline border declarations) — the fill is now a flat inset pill styled inline by the component. Do NOT touch `.physics-paint-studio .slider-stepper-bar`, the `.slider-stepper-cell-studio` rules (+ hover/active/disabled) or the play-script dialog skins.

    3. app/src/components/shared/SliderStepper.test.tsx: update the studio look pins and add the dual-band describe exactly as described in `<behavior>`.
  </action>
  <acceptance_criteria>
    - app/src/components/shared/SliderStepper.tsx: `dualBand?: SliderDualBandProps` [HEAD=0 EXPECT==1]; `SliderDualBandProps` [HEAD=0 EXPECT>=1]; `dualBand` [HEAD=0 EXPECT>=3]; `slider-stepper-band` [HEAD=0 EXPECT>=4]; `slider-stepper-thumb` [HEAD=0 EXPECT>=3]; `slider-stepper-progress-primary` [HEAD=0 EXPECT>=1]; `slider-stepper-progress-secondary` [HEAD=0 EXPECT>=1]; `SLIDER_DUAL_BAND_COLORS` [HEAD=0 EXPECT>=2]; `STUDIO_TRACK_GUTTER_PX` [HEAD=0 EXPECT>=2]; `#526571` [HEAD=0 EXPECT>=1]; `#3289cc` [HEAD=0 EXPECT>=1]; `#6f90ff` [HEAD=0 EXPECT>=1]; `#fbbf24` [HEAD=0 EXPECT>=1]; `#7B8387` [HEAD=1 EXPECT==0]; `#696d72` [HEAD=2 EXPECT==0]; `useRef(` [HEAD=5 EXPECT==5 GUARD MUTATION: hook offsets changed]; `useEffect(` [HEAD=1 EXPECT==1 GUARD MUTATION: a hook was added].
    - app/src/components/physic-paint/physicsPaintStudio.css: `#222222` [HEAD=0 EXPECT==1]; `.slider-stepper-bar-studio` [HEAD=0 EXPECT==1]; `#34383b` [HEAD=1 EXPECT==1 GUARD MUTATION: the shared studio slider rule was edited or removed]; `#969696` [HEAD=1 EXPECT==0]; `#8f8f8f` [HEAD=1 EXPECT==0]; `#636363` [HEAD=2 EXPECT==0]; `.slider-stepper-progress-studio {` [HEAD=1 EXPECT==0]; `.slider-stepper-cell-studio {` [HEAD=1 EXPECT==1 GUARD MUTATION: the cell chrome rule was edited or removed].
    - app/src/components/shared/SliderStepper.test.tsx: `#7B8387` [HEAD=1 EXPECT==0]; `#696d72` [HEAD=2 EXPECT==0]; `#969696` [HEAD=1 EXPECT==0]; `#8f8f8f` [HEAD=1 EXPECT==0]; `#636363` [HEAD=1 EXPECT==0]; `dual band` [HEAD=0 EXPECT>=1]; `slider-stepper-band-switcher` [HEAD=0 EXPECT>=1]; `slider-stepper-thumb` [HEAD=0 EXPECT>=1]; `slider-stepper-progress-primary` [HEAD=0 EXPECT>=1]; `slider-stepper-progress-secondary` [HEAD=0 EXPECT>=1]; `#526571` [HEAD=0 EXPECT>=1]; `#3289cc` [HEAD=0 EXPECT>=1]; `#6f90ff` [HEAD=0 EXPECT>=1]; `#fbbf24` [HEAD=0 EXPECT>=1]; `#365ed6` [HEAD=0 EXPECT>=1]; `#f5a623` [HEAD=0 EXPECT>=1].
    - Tests: `SliderStepper.test.tsx` green — every existing test stays valid with `dualBand` absent (non-studio untouched; studio look pins updated to the restyle), plus the dual-band describe (geometry, zero-secondary, switcher, pointer mapping primary 506/1/512 + secondary 496/0/500, ± steps).
    - `pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts src/components/shared/SliderStepper.test.tsx` exit 0; `pnpm --dir app exec tsc --noEmit` exit 0.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts src/components/shared/SliderStepper.test.tsx && pnpm --dir app exec tsc --noEmit</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>`SliderStepper` accepts optional `dualBand` props (ignored unless `studioBar`); absent = byte-identical output and hook order (5 useRef + 1 useEffect); the studioBar variant renders the restyled dark rounded track / muted fill / bright thumb and, with dual props, the blue primary band + orange secondary band with their thumbs and the Size/Pressure switcher; the pointer mapping reads `sliderDualBandPointerValue` on the layout `trackMax`; the studio CSS rules updated (dark track rule added, bevel rule deleted); focused tests + tsc green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Top-bar Solid-only dual-band wiring, active-band signal, Studio threading, pins, skill docs, gate matrix + SUMMARY</name>
  <files>app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx, app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts, .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, .planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts (lines 313-334 — the `aquarelleSolidTuning` signal next to which the active-band signal lands; lines 1560-1610 — `aquarellePaintSizePx` / `aquarellePaintCanonicalFromPx`)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx (lines 1-40 imports; 74-110 props; 271-309 `TopBarSlider`; 432-500 destructure + signals; 612-631 the brush size call site)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 3232-3304 the Solid tuning writer + handlers; 7860-7886 the topBar memo; 8288-8294 the rightPanel solid trio)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts (lines 1-116 helpers / `baseTopBarProps` / `childrenOf` / `findByAria`; 770-840 the label pins + the `doMock` block at 801-825; 1330-1376 the onCommit port test; 1450-1456 source pins)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 1083-1107 topBar memo pins; 9632-9684 the `64-09` describe + `lightRegion` + the rightPanel solid trio pin)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/bristles.ts (lines 520-545 — `SURFACE_BRISTLE_RESPONSE_IDS` vs `SOLID_RESPONSE_IDS`)
  </read_first>
  <behavior>
    - RED first: edit the two test files BEFORE the source edits; run `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` and confirm the new pins fail.
    - `PhysicsPaintTopBar.test.ts`:
      - Imports from `./aquarelleRecordState`: add `aquarelleBrushSizeBand`, `setAquarelleBrushSizeBand`, `aquarelleSelectedTipId`. Add a local `afterEach` in the new describe: `aquarelleBrushSizeBand.value = 'size'; aquarelleSelectedTipId.value = 'bristle-round'; setAquarelleTool('brush');` (restore the default tip `'bristle-round'` — do not import a default constant).
      - NEW `describe('quick 261221-lqu — dual-band Brush size (Solid only)')` with `afterEach` reset:
        - `Solid response shows the dual-band control`: for each of `'bristle-solid'`, `'bristle-solid-paint'` set `aquarelleSelectedTipId.value = id`, `setAquarelleTool('brush')`, render `baseTopBarProps()`; find the node with `id === 'physics-brush-size'` in `childrenOf(tree)`; its props carry `dualBand` with `primaryLabel: 'Size'`, `secondaryLabel: 'Pressure'`, `primaryMin: 1`, `primaryMax: 512`, `secondaryMin: 0`, `secondaryMax: 500`, `active: 'primary'`, `primaryValue === aquarellePaintSizePx()`, `secondaryValue: 50` (default bag); the node's own `min: 1`, `max: 512`, `value === aquarellePaintSizePx()`, `ariaLabel: 'Brush size'`. With `solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 }` passed in props, `dualBand.secondaryValue === 120`.
        - `Pressure band active edits Pressure size`: `aquarelleSelectedTipId.value = 'bristle-solid'`, `aquarelleBrushSizeBand.value = 'pressure'`; render with `solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 }` and `onSolidTuningChange` / `onSolidTuningCommit` spies plus `onBrushSizeChange` spy: the control node has `min: 0`, `max: 500`, `value: 120`, `ariaLabel: 'Pressure size'`, `dualBand.active: 'secondary'`; `node.props.onChange(77)` calls `onSolidTuningChange` with `{ pressureSize: 77 }` and NOT `onBrushSizeChange`; `node.props.onCommit(77)` calls `onSolidTuningCommit` with `{ pressureSize: 77 }`; with the writers absent (`baseTopBarProps()`) `onChange(77)` does not throw.
        - `Size band active edits Brush size`: Solid tip, default band `'size'`: `node.props.onChange(37)` calls `onBrushSizeChange` with `aquarellePaintCanonicalFromPx(37)` (the spies for the tuning writers NOT called); `typeof node.props.onCommit === 'function'`.
        - `switcher selection flips the active-band signal`: `node.props.dualBand.onActiveChange('secondary')` → `aquarelleBrushSizeBand.value === 'pressure'`; `onActiveChange('primary')` → `'size'`.
        - `non-Solid responses keep the plain Brush size control`: for each of `['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'pen', 'round', 'detail']` set `aquarelleSelectedTipId.value = id` and assert the `physics-brush-size` node has `props.dualBand === undefined`; with `aquarelleBrushSizeBand.value = 'pressure'` and a non-Solid tip the node still has `dualBand === undefined`, `min: 1`, `max: 512`, `ariaLabel: 'Brush size'`; `setAquarelleTool('water')` with `aquarelleSelectedTipId.value = 'bristle-solid'` → `dualBand === undefined`.
        - `source pins (dual band)`: on `stripComments(topBarSource())` — `'SOLID_RESPONSE_IDS.has(selectedTipId)'` appears once; `'aquarelleBrushSizeBand.value'` appears once; `'setAquarelleBrushSizeBand('` appears once; `'onSolidTuningChange?.({ pressureSize: value })'` appears once; `'onSolidTuningCommit?.({ pressureSize: value })'` appears once; `'dualBand:'` appears at least once; `'physics-brush-size'` appears once.
      - The `doMock('./aquarelleRecordState', ...)` block (lines 801-825) gains `aquarelleBrushSizeBand: { value: 'size' }` and `setAquarelleBrushSizeBand: vi.fn()` (the bar body reads the band unconditionally now). Keep the existing label pins (`['Brush size', 'Blend', 'Opacity', 'Feather noise', 'Emboss']` at 781) green — the default tip is `'bristle-round'` (non-Solid).
    - `PhysicsPaintStudio.test.ts`: add ONE test inside the `64-09` describe (so `lightRegion` is in scope): `it('the top bar carries the Solid Tuning trio beside the brush-size writer', ...)` — `const block = lightRegion(studio, 'const topBar = topBarPropsMemo.resolve(', 'const toolRail = toolRailPropsMemo.resolve(')`; assert the block contains `solidTuning: aquarelleSolidTuning.value,`, `onSolidTuningChange: handleDocumentSolidTuningChange,`, `onSolidTuningCommit: handleDocumentSolidTuningCommit,` and `onBrushSizeChange: handleBrushSizeChange`; `const deps = block.slice(0, block.indexOf('], () => ({'))` contains `aquarelleSolidTuning.value` and `launchContext?.layerId`.
  </behavior>
  <action>
    Wire the dual-band control into the Studio top bar (Solid only), add the active-band signal, thread the Solid tuning trio into the topBar memo, update the tests and skill docs, run the full gate matrix and write the SUMMARY — RED first. No new `setAquarelleParam` call in the top bar (count stays 11); no new hook in the top bar; no new dependency; `vitest run` only (never watch); never start the dev server; never push.

    1. app/src/components/physic-paint/view/aquarelleRecordState.ts:
       - Right after the `aquarelleSolidTuning` signal (line 323) add the active-band UI signal (what the Size/Pressure switcher edits; session-only — never recorded, never persisted):
         `export type AquarelleBrushSizeBand = 'size' | 'pressure';`
         `export const aquarelleBrushSizeBand = signal<AquarelleBrushSizeBand>('size');`
         `export function setAquarelleBrushSizeBand(band: AquarelleBrushSizeBand): void { if (aquarelleBrushSizeBand.value === band) return; aquarelleBrushSizeBand.value = band; }`
         with a short doc comment (compare-then-write like every selection signal; `'size'` default → the switcher starts on Size; no brush or tool switch writes it).

    2. app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx:
       a. Imports:
          - line 3: `import { BRUSH_PRESETS, DEFAULT_MEDIUM_ID, DEFAULT_SOLID_TUNING, SOLID_RESPONSE_IDS, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';` and `import type { SolidTuning } from '@efxlab/efx-watercolor';`
          - line 5: `import { SliderStepper, type SliderDualBandProps } from '../../shared/SliderStepper';`
          - the `./aquarelleRecordState` import block (lines 9-28): add `aquarelleBrushSizeBand` and `setAquarelleBrushSizeBand`.
       b. `PhysicsPaintTopBarProps` (lines 74-110): add three optional fields after `onRebakeScript: () => void;`:
          - `solidTuning?: SolidTuning;`
          - `onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;`
          - `onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;`
          Doc comments: quick 261221-lqu — the Solid tuning bag and the Render-tab Pressure size writer pair threaded to the top bar (the same trio the right panel carries). The doc comments inside the interface must NOT contain `{` or `}` characters (the paper single-home test slices the interface to the first closing brace; write "partial tuning patch" in prose).
       c. `TopBarSlider` (lines 277-309): props type gains `ariaLabel?: string; dualBand?: SliderDualBandProps;`; the inner `<SliderStepper studioBar ... />` receives `ariaLabel={props.ariaLabel ?? props.label}` and `{...(props.dualBand ? { dualBand: props.dualBand } : {})}`. Keep the single `const updateCommit =` and the single `onCommit={updateCommit}` (source pins at 1450-1456).
       d. Component destructure (lines 432-437): add `solidTuning`, `onSolidTuningChange`, `onSolidTuningCommit`. Body — after `const activeTool = aquarelleActiveTool.value;` (~line 485): add
          - `const solidTuningValue = solidTuning ?? DEFAULT_SOLID_TUNING;`
          - `const pressureSizeBand = SOLID_TUNING_BANDS.pressureSize;`
          - `const brushSizeBand = aquarelleBrushSizeBand.value;`
          - `const solidBrushContext = activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId);`
          - `const pressureBandActive = solidBrushContext && brushSizeBand === 'pressure';`
       e. Brush size call site (lines 618-630): keep `id="physics-brush-size"`, `label="Brush size"`, `disabled`, `class="physics-paint-topbar-size"`; swap by the active band:
          - `min={pressureBandActive ? pressureSizeBand.min : PAINT_SIZE_MIN_PX}`
          - `max={pressureBandActive ? pressureSizeBand.max : PAINT_SIZE_MAX_PX}`
          - `value={pressureBandActive ? solidTuningValue.pressureSize : liveBrushSizePx}`
          - `onChange={(value) => { if (pressureBandActive) onSolidTuningChange?.({ pressureSize: value }); else onBrushSizeChange(aquarellePaintCanonicalFromPx(value)); }}`
          - `onCommit={(value) => { if (pressureBandActive) onSolidTuningCommit?.({ pressureSize: value }); else void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value)); }}`
          - `ariaLabel={pressureBandActive ? 'Pressure size' : 'Brush size'}`
          - `{...(solidBrushContext ? { dualBand: { primaryValue: liveBrushSizePx, primaryMin: PAINT_SIZE_MIN_PX, primaryMax: PAINT_SIZE_MAX_PX, secondaryValue: solidTuningValue.pressureSize, secondaryMin: pressureSizeBand.min, secondaryMax: pressureSizeBand.max, active: pressureBandActive ? ('secondary' as const) : ('primary' as const), onActiveChange: (band: 'primary' | 'secondary') => setAquarelleBrushSizeBand(band === 'secondary' ? 'pressure' : 'size'), primaryLabel: 'Size', secondaryLabel: 'Pressure' } satisfies SliderDualBandProps } : {})}`
          Rewrite the comment above the call site by concept: the dual-band control serves ONLY the Solid response context (`SOLID_RESPONSE_IDS` — bristle-solid, bristle-solid-paint); every other response and Watercolor keep the plain 1..512 px Brush size control; the Size/Pressure switcher (pinned semantics: the switcher defines the drag target) picks which store the drag/±/typed value edits — Brush size through `onBrushSizeChange` (canonical via the one px law), Pressure size through the Render-tab writer (`onSolidTuningChange` / `onSolidTuningCommit`); both bands are always visible on the 1012 px scale (`PAINT_SIZE_MAX_PX + pressureSizeBand.max`); one gesture = one value = one store. Do NOT repeat the source-pin literals in comments.
          Do NOT add a `setAquarelleParam` call; no new hooks.

    3. app/src/components/physic-paint/PhysicsPaintStudio.tsx (topBar memo, lines 7865-7886):
       - Deps tail becomes `... rebakeScriptAvailable, handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({` (exact tail `handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({`).
       - Factory: after `onRebakeScript: () => { void handleRebakeScript(); },` add:
         `solidTuning: aquarelleSolidTuning.value,`
         `onSolidTuningChange: handleDocumentSolidTuningChange,`
         `onSolidTuningCommit: handleDocumentSolidTuningCommit,`
         with a short comment: the right panel's Solid Tuning trio (quick 261213-tpo L6) — the top-bar dual-band Pressure band reads the same bag and writes through the same document writer (two controls, one value; the Render tab row is unchanged).

    4. Tests: update `PhysicsPaintTopBar.test.ts` and `PhysicsPaintStudio.test.ts` exactly as described in `<behavior>`.

    5. Skill docs (describe the shipped UI; no incident report):
       - `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md`: append a paragraph "Quick 261221-lqu (UAT pending): the dual-band top-bar Brush size control (Solid only)". State: in the Solid response context (`SOLID_RESPONSE_IDS` — bristle-solid, bristle-solid-paint; other responses / Watercolor keep the plain Brush size control) the Studio top-bar `physics-brush-size` SliderStepper shows blue = Brush size px (1..512) and orange = the extra at full pen pressure (Pressure size px, 0..500) on one 1012 px track (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max`); the Size / Pressure switcher defines what the drag, ± steppers and typed value edit (option b): Size → canonical brush size through `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` + `commitAquarelleSelectionParam('size', …)`; Pressure → `SolidTuning.pressureSize` through `onSolidTuningChange` / `onSolidTuningCommit` (the Render tab row stays; two controls, one value); one undo entry per gesture per store; `aquarelleBrushSizeBand` is `'size' | 'pressure'`, session-only, never recorded; pure math helper `sliderStepperBands.ts` (`sliderDualBandLayout`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`); the cursor ring already grows — no change; the studioBar slider restyle (dark rounded track, muted fill, bright thumb) is live-UAT territory (pending).
       - `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md`: extend the "dynamic-size pressure law" row (line 6) with the dual-band top-bar control (quick 261221-lqu): `app/src/components/shared/sliderStepperBands.ts` (`sliderDualBandLayout`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`), `SliderStepper.tsx` (`SliderDualBandProps`, optional `dualBand` — absent = unchanged; `slider-stepper-band-switcher`), `PhysicsPaintTopBar.tsx` (`SOLID_RESPONSE_IDS` gate, `solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit`, `aquarelleBrushSizeBand` / `setAquarelleBrushSizeBand`), `aquarelleRecordState.ts` (`aquarelleBrushSizeBand`), `PhysicsPaintStudio.tsx` (topBar memo deps `aquarelleSolidTuning.value` + `launchContext?.layerId`), the package-root `SOLID_RESPONSE_IDS` export, tests `sliderStepperBands.test.ts`, `SliderStepper.test.tsx`, `PhysicsPaintTopBar.test.ts`, `PhysicsPaintStudio.test.ts`.

    6. Full gate matrix (from repo root; never watch):
       - `pnpm --dir packages/efx-watercolor run build` (gitignored dist refresh; not committed)
       - `pnpm --dir packages/efx-watercolor run check`
       - `pnpm --dir packages/efx-watercolor exec vitest run`
       - `pnpm --dir app exec vitest run`
       - `pnpm --dir app exec tsc --noEmit`
       Record the exact pass/fail counts. Known pre-existing unrelated app failures (record them in the SUMMARY if still present; do NOT edit unrelated tests): `PhysicsPaintReferenceGhost.test.ts`, `projectIoFailureDialog.test.ts`, the flaky `physicPaintBridge.test.ts` timeout. Confirm the touched app test files pass.

    7. Write `.planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md` (English, no emojis; model on the 261221-kwj SUMMARY): objective; what changed per file; the pinned drag semantics (option b); the gate matrix with exact outputs; unit-pin evidence (1012 track scale from real constants, layout + pointer pins, switcher + dual geometry pins, Solid-only gate pins for the 2 Solid ids and the non-Solid list, studio restyle pins); guardrails (dynamic-size law untouched, canonical Size range / SolidTuning bands untouched, no new store, non-Solid control byte-identical, Render row unchanged, ring unchanged, no new dependency); and a section "## Pending Live UAT Rows (user-side — NOT claimed complete by automation)" listing the contract's 9 Acceptance rows VERBATIM numbered 1..9 (1 dual band shows blue size + orange extra; 2 drag blue end edits Brush size, orange follows, Pressure size unchanged; 3 drag orange end edits Pressure size 0..500, blue stays, Render tab row shows the same value; 4 Switcher Size — ± and typed value edit Brush size; 5 Switcher Pressure — ± and typed value edit Pressure size; 6 Undo — one undo per gesture per store; 7 ceiling — orange end clamps at 1012, both values stay in band; 8 other responses / Watercolor — plain Brush size control, no orange band, no switcher, byte-identical; 9 pen pressure at full — cursor ring / painted footprint matches the orange end), plus one extra row "Studio slider restyle look (dark rounded track, muted fill, bright rounded thumb) — live look confirmation".
  </action>
  <acceptance_criteria>
    - app/src/components/physic-paint/view/aquarelleRecordState.ts: `aquarelleBrushSizeBand` [HEAD=0 EXPECT>=2]; `setAquarelleBrushSizeBand` [HEAD=0 EXPECT==1].
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx: `SOLID_RESPONSE_IDS` [HEAD=0 EXPECT>=2]; `SOLID_RESPONSE_IDS.has(selectedTipId)` [HEAD=0 EXPECT==1]; `aquarelleBrushSizeBand` [HEAD=0 EXPECT>=2]; `setAquarelleBrushSizeBand(` [HEAD=0 EXPECT==1]; `onSolidTuningChange?.({ pressureSize: value })` [HEAD=0 EXPECT==1]; `onSolidTuningCommit?.({ pressureSize: value })` [HEAD=0 EXPECT==1]; `dualBand:` [HEAD=0 EXPECT>=2]; `ariaLabel={pressureBandActive ? 'Pressure size' : 'Brush size'}` [HEAD=0 EXPECT==1]; `physics-brush-size` [HEAD=1 EXPECT==1 GUARD MUTATION: the control id changed or was duplicated]; `setAquarelleParam(` [HEAD=11 EXPECT==11 GUARD MUTATION: a new setAquarelleParam call was added to the top bar].
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx: `aquarelleSolidTuning.value` [HEAD=2 EXPECT==4]; `solidTuning: aquarelleSolidTuning.value,` [HEAD=1 EXPECT==2]; `onSolidTuningChange: handleDocumentSolidTuningChange,` [HEAD=1 EXPECT==2]; `onSolidTuningCommit: handleDocumentSolidTuningCommit,` [HEAD=1 EXPECT==2]; `handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({` [HEAD=0 EXPECT==1].
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts: `bristle-solid` [HEAD=0 EXPECT>=1]; `aquarelleBrushSizeBand` [HEAD=0 EXPECT>=2]; `aquarelleBrushSizeBand: { value: 'size' }` [HEAD=0 EXPECT==1]; `setAquarelleBrushSizeBand: vi.fn()` [HEAD=0 EXPECT==1]; `SOLID_RESPONSE_IDS.has(selectedTipId)` [HEAD=0 EXPECT>=1]; `dualBand` [HEAD=0 EXPECT>=3].
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts: `the top bar carries the Solid Tuning trio` [HEAD=0 EXPECT==1]; `aquarelleSolidTuning.value` [HEAD=2 EXPECT>=4]; `onSolidTuningChange: handleDocumentSolidTuningChange,` [HEAD=1 EXPECT==2].
    - Skill docs: `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` — `261221-lqu` [HEAD=0 EXPECT>=1], `sliderStepperBands.ts` [HEAD=0 EXPECT>=1]; `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — `261221-lqu` [HEAD=0 EXPECT>=1], `sliderStepperBands.ts` [HEAD=0 EXPECT>=1].
    - Full gate matrix green: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit` (any pre-existing unrelated app failure logged in the SUMMARY, touched files green).
    - SUMMARY exists at `.planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md` and contains the header "## Pending Live UAT Rows (user-side — NOT claimed complete by automation)" [HEAD=error:2 EXPECT==1] with the 9 contract rows numbered 1..9 plus the restyle look row; `sliderStepperBands.ts` [HEAD=error:2 EXPECT>=1].
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir app exec tsc --noEmit && grep -c "Pending Live UAT Rows" .planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md # [HEAD=error:2 EXPECT==1]</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>The top bar renders the dual-band control only for `SOLID_RESPONSE_IDS` in the brush tool; the Size/Pressure switcher drives `aquarelleBrushSizeBand`; Pressure edits go to the Render-tab writer trio (`onSolidTuningChange` / `onSolidTuningCommit`) and Size to `onBrushSizeChange`; non-Solid responses and Watercolor keep the plain control; PhysicsPaintStudio threads the tuning trio with `aquarelleSolidTuning.value` + `launchContext?.layerId` in the topBar memo deps; tests pin the gate, the two stores and the source; skill docs updated; full gate matrix green; SUMMARY written with the 9 pending live UAT rows + the restyle look row.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer sample → value writer | The dual-band drag/±/typed mapping turns pointer coordinates into a value written to one of two stores; the band math (`sliderStepperBands.ts`) clamps so no out-of-band or NaN value reaches either writer. |
| shared SliderStepper → every existing slider | The component is used by dialogs, panels and Studio rows; a regression in the absent-`dualBand` path would change every slider in the app. |
| top bar → package response set | The Solid-only gate reads `SOLID_RESPONSE_IDS` from the package root and must select exactly the 2 Solid ids (the kwj 8-id surface set must NOT leak into this UI gate). |
| Studio top bar → document store | The Pressure band writes `SolidTuning.pressureSize` through the same document writer trio the right panel uses; one gesture must stay one undo entry per store. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261221-lqu-01 | Tampering | `sliderStepperBands.ts` pointer mapping | low | mitigate | Pure module clamps the fraction to 0..1, snaps to the step, clamps to `[min, max]` per band and to `[secondaryMin, secondaryMax]` for Pressure (0..500); ceil-clamps the orange end at the 1012 track max; finite-or-zero on every input (never NaN); unit pins cover out-of-band and NaN fractions. |
| T-261221-lqu-02 | Repudiation | two stores, one undo per gesture per store | medium | mitigate | Size writes only `onBrushSizeChange` + `commitAquarelleSelectionParam('size', …)` (existing coalescing); Pressure writes only `onSolidTuningChange` / `onSolidTuningCommit` (the L6 writer with `coalesceTuningGesture` → one ledger entry per gesture); no cross-writing in the top bar — pinned by the Pressure/Size band tests (each asserts the other store's spy stays silent). |
| T-261221-lqu-03 | Tampering | Solid-context gate (`SOLID_RESPONSE_IDS`) | medium | mitigate | Gate is `activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)` reading the package-root export of the 2-id Solid set; tests pin dual props for both Solid ids, `dualBand === undefined` for the 9-id non-Solid list and for the Water tool with a Solid tip, and a source pin for the exact predicate. |
| T-261221-lqu-04 | Tampering | shared `SliderStepper` regression | medium | mitigate | `dualBand` is optional and ignored unless `studioBar`; hook counts pinned (`useRef(` 5, `useEffect(` 1); every existing non-studio test stays untouched and must stay green; the non-studio branch renders the same elements in the same order. |
| T-261221-lqu-05 | Tampering | studio CSS override shadowing the restyle | low | mitigate | The dark-track rule is the 3-class `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio` with `!important` (out-ranks the 2-class shared rule `#34383b`, which is kept byte-identical); the bevel rule is deleted; pins on both class counts and the cell-chrome rule. |
| T-261221-lqu-06 | Denial of Service | topBar memo staleness (render-loop / stale writer) | low | mitigate | `aquarelleSolidTuning.value` and `launchContext?.layerId` join the topBar memo deps so a Pressure edit or a layer switch re-resolves the bundle; the bar itself keeps narrow signal reads (active band, tip, tool); no new hook or signal write in a render body (`setAquarelleBrushSizeBand` is compare-then-write and fires from the switcher click only); `PhysicsPaintStudio.test.ts` pins the deps. |
| T-261221-lqu-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency in this quick; no install task exists; package legitimacy gate unchanged. |
</threat_model>

<verification>
Phase-level checks (Tasks 1-2 run their focused suites; Task 3 runs the full chain):

- Pure helper: `pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts` — 1012 track scale from the real constants (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max`), layout (10/512/50/500 → 10/1012, 60/1012, 50/1012), ceiling (512/500 → end 1, width 500/1012), zero secondary → zero width, clamps/NaN, pointer primary (1 / 506 / 512 / step-10 510) and secondary (496 / 0 / 500 / secondaryMin 5 → 5), `SLIDER_DUAL_BAND_COLORS` = `#365ed6` / `#f5a623`.
- Shared component: `pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx` — every existing test stays valid with `dualBand` absent (non-studio untouched; studio look pins updated to the restyle), plus the dual-band describe (geometry, zero-secondary, switcher, pointer mapping, ± steps).
- Top bar: `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` — dual props only for `SOLID_RESPONSE_IDS` (bristle-solid, bristle-solid-paint) in the brush tool; Pressure band edits write `onSolidTuningChange` / `onSolidTuningCommit` `{ pressureSize }`; Size band edits write `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))`; the switcher flips `aquarelleBrushSizeBand`; the non-Solid list + Water tool keep `dualBand` undefined; source pins.
- Studio: `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts` — the topBar memo carries the Solid Tuning trio with `aquarelleSolidTuning.value` + `launchContext?.layerId` in deps.
- Package root: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts` — `SOLID_RESPONSE_IDS` re-exported (2 Solid ids); package `run build` + `run check`.
- Full matrix: `pnpm --dir packages/efx-watercolor exec vitest run`; `pnpm --dir app exec vitest run`; `pnpm --dir app exec tsc --noEmit` — all exit 0 (pre-existing unrelated failures recorded in the SUMMARY if still present).
- Docs + SUMMARY: skill docs updated (`dynamic-size.md`, `seams-and-files.md`); SUMMARY contains the pending live UAT rows section with the 9 contract rows + the restyle look row.
- Live UAT (user-side, pending): the 9 contract Acceptance rows + the studio slider restyle look — NOT claimed complete by automation.
</verification>

<success_criteria>
- `sliderStepperBands.ts` exports `SLIDER_DUAL_BAND_COLORS` (`#365ed6` / `#f5a623`), `sliderDualBandLayout`, `sliderDualBandPointerValue`; pure (no Preact/DOM); unit-tested; track scale pin 1012 from the real constants.
- `SliderStepper` accepts optional `dualBand` (ignored unless `studioBar`); absent = byte-identical; switcher rendered only with `dualBand`; studioBar restyled (dark rounded track `#222222`, muted fill `#526571`, thumb `#3289cc`; dual fills `#365ed6` / `#f5a623` with thumbs `#6f90ff` / `#fbbf24`); hook counts unchanged (5 useRef + 1 useEffect).
- Top bar: `physics-brush-size` dual-band only when `activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)`; Size edits Brush size 1..512 via `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))`; Pressure edits `SolidTuning.pressureSize` 0..500 via `onSolidTuningChange` / `onSolidTuningCommit`; both bands always visible on the 1012 px scale; blue end ≤ 512; orange end = size + pressureSize clamped at 1012; blue never exceeds orange; Pressure size stays 0..500.
- Non-Solid responses and Watercolor: plain Brush size control (no dualBand, no switcher) — byte-identical; Render tab Pressure size row untouched; dynamic-size law, canonical Size range, SolidTuning bands untouched; no new store; no new `setAquarelleParam` call; no new dependency.
- Package root exports `SOLID_RESPONSE_IDS`; Studio threads `solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit` into the topBar memo (deps: `aquarelleSolidTuning.value`, `launchContext?.layerId`).
- Full gate matrix green; skill docs updated; SUMMARY written with the 9 pending live UAT rows + the restyle look row.
</success_criteria>

<output>
Create `.planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md` when done
</output>
