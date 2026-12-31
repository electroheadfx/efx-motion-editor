---
phase: 261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-
plan: 01
subsystem: ui
tags: [slider-stepper, led-ladder, rack-knob, studio-modals, paint-tab, top-bar, preact-signals, css]
requires: []
provides:
  - SliderStepper theme prop led-ladder | rack-knob (theme absent renders today's tree byte-identical)
  - Pure helpers aquarelleParamRack.ts (rackRows, rackRowTheme, rackSpacerCount, RackDescriptor, surfaceBrushContextFor) and sliderStepperKnob.ts (knobFractionFromPointer)
  - Top bar LED ladder theme + Paint tab 4-up rack grid with the Paint-tab Max size descriptor top rack
  - Studio modals on the same themes and chunk law (Stroke settings, Photo Reference, Audio, Textures, BrushResponsePanel, MediumSettingsPanel, Motion, Play Script)
affects: [studio-paint, slider-theme-uat, paint-tab, studio-modals]
actuals:
  tokens: 740144
  basis: touched
  tasks: 3
  commits: 5
tech-stack:
  added: []
  patterns:
    - "Themed SliderStepper class namespace: themed nodes carry only slider-stepper-themed* tokens so the studio !important overrides and the cell chrome cannot match"
    - "Rack chunk law: rackRows (4 per row) + rackRowTheme (1 -> led-ladder, else rack-knob) + rackSpacerCount spacers; aquarelle-param-cell / aquarelle-param-spacer"
    - "Descriptor list prop: Brush size + Max size descriptors built by the right panel / detached modal, Opacity + Grain appended by AquarelleGlobalsPanel, rendered as ONE rack via rackRows"
key-files:
  created:
    - app/src/components/shared/sliderStepperKnob.ts
    - app/src/components/shared/sliderStepperKnob.test.ts
    - app/src/components/physic-paint/view/aquarelleParamRack.ts
    - app/src/components/physic-paint/view/aquarelleParamRack.test.ts
  modified:
    - app/src/components/shared/SliderStepper.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/WatercolorModuleSection.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
    - app/src/components/physic-paint/view/TipOffsetRow.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTextureModal.tsx
    - app/src/components/physic-paint/view/BrushResponsePanel.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPlayScriptCards.tsx
key-decisions:
  - "Distinct themed class names (slider-stepper-themed*) so the studio !important overrides (physicsPaintStudio.css 4487-4524) and the cell chrome (4563-4586) cannot match; legacy CSS stays byte-identical; new themed rules are appended at the END of physicsPaintStudio.css only"
  - "Descriptor list top rack: the right panel / detached modal build the Brush size + Max size descriptors; AquarelleGlobalsPanel appends Opacity + Grain and renders ONE rack via rackRows"
  - "Pure helper modules carry the law: aquarelleParamRack.ts (rackRows, rackRowTheme, rackSpacerCount, RackDescriptor, surfaceBrushContextFor) and sliderStepperKnob.ts (knobFractionFromPointer)"
  - "Dual-band widening: dualBand renders in led-ladder only (new dual gate studioBar || theme === 'led-ladder'); dualBand + rack-knob is documented as NOT a call site"
  - "Each Studio modal renders its sliders through a local renderXxxRackRows helper (RACK_ROW_STYLE / RACK_CELL_STYLE / RACK_SPACER_STYLE, aquarelle-param-cell / aquarelle-param-spacer); a chunk of 1 renders a lone led-ladder row without inline row style, 2..4 renders a flex rack row with spacers"
patterns-established:
  - "Themed SliderStepper class namespace: themed nodes carry only slider-stepper-themed* tokens, never the legacy slider-stepper-bar/value/label/cell class tokens"
  - "Rack chunk law: rackRows 4 per row; 2..4 = rack-knob cells gap 6 with spacers; exactly 1 = full-width LED ladder row"
requirements-completed: [lng-01, lng-02, lng-03, lng-04, lng-05, lng-06, lng-07]
coverage:
  - id: D1
    description: "SliderStepper `theme` prop — theme absent renders today's tree byte-identical; themed nodes carry only slider-stepper-themed* class tokens; all data-testids resolve; pinned legacy CSS blocks untouched"
    requirement: lng-01
    verification:
      - kind: unit
        ref: "app/src/components/shared/SliderStepper.test.tsx (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintSettingsModal.test.ts (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Legacy surfaces must stay pixel-identical and the themed look is judged by live UAT (SPEC acceptance rows 1-3, 12) — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D2
    description: "LED ladder theme — label row + amber LED counter, 22 px minus/plus cells, segmented strip with caret, dualBand blue/yellow runs, mixed neutralization, out-of-range pins, rail measured via trailing useRef hooks"
    requirement: lng-02
    verification:
      - kind: unit
        ref: "app/src/components/shared/SliderStepper.test.tsx (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Palette, geometry and caret look are visual; live UAT acceptance rows 1-3, 8-9 — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D3
    description: "Rack knob theme — 44 px dial (arc ring, amber value arc, 7 ticks, cap, needle), minus/value/plus row, wrapping label, absolute angle-grab gesture via knobFractionFromPointer"
    requirement: lng-03
    verification:
      - kind: unit
        ref: "app/src/components/shared/sliderStepperKnob.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/shared/SliderStepper.test.tsx (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Dial look and drag feel need pen/mouse/trackpad live UAT acceptance rows 7-9 — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D4
    description: "Top bar LED ladder — TopBarSlider and the inline Eraser strength pass theme led-ladder; Brush size dual band still wired; bar height 58 untouched"
    requirement: lng-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Live UAT acceptance rows 1-3 (top bar look, dual band, drag/type) — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D5
    description: "Paint tab 4-up rack grid through rackRows — fixed top rack, Dab group, blender pair, visibility groups chunked independently; lone LED ladder rows; detached Paint tab mirror"
    requirement: lng-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleParamRack.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Rack layout, label wrapping and disabled greying are visual; live UAT acceptance rows 4, 8-11 — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D6
    description: "Paint tab Max size descriptor paint-tab-max-size (0..500, step 1, SolidTuning.pressureSize writers, surfaceBrushContextFor gate) right after Brush size"
    requirement: lng-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Cross-control value sync and the surface gate are live UAT acceptance rows 5-6 — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
  - id: D7
    description: "Studio modals take the same themes + chunk law — Stroke settings, Photo Reference, Audio, Textures, BrushResponsePanel, MediumSettingsPanel, Motion modal, Play Script cards (wiggle [4] rack row, timing heroes LED ladder)"
    requirement: lng-07
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintTextureModal.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/BrushResponsePanel.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.test.ts (vitest run: pass)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPlayScriptDialog.test.ts (vitest run: pass)"
        status: pass
    human_judgment: true
    rationale: "Modal rack look, selects/switches/tabs untouched and Play Script hero rows are live UAT acceptance rows 13-18 — APPROVED (artist) live UAT 2026-12-31 (18/18 rows)"
duration: 43min
completed: 2026-12-31
status: complete
commits: 5
plan_head_before: 9ac6ff0b8a444fa63cbfeb3355cbcadcf1c354a5
plan_head_after: 8363a213b9f4c8681089f590d1f8a337a4d83b57
---

# Phase 261231-lng Plan 01: Studio Slider Themes — LED Ladder and Rack Knob Summary

**SliderStepper gains `theme` (led-ladder segmented strip with dual band + rack-knob 44 px dial), rackRows drives the top bar, the Paint tab 4-up grid with the new Max size descriptor, and every Studio modal (Stroke settings, Photo Reference, Audio, Textures, Settings, Motion, Play Script).**

## Performance

- **Duration:** 43 min (plan written 16:39 +0100 → last task commit 17:21 +0100)
- **Started:** 2026-12-31T15:39:00Z
- **Completed:** 2026-12-31T16:22:00Z
- **Tasks:** 3
- **Files modified:** 34 code files (+ 1 BEADS-RECALL refresh commit); SUMMARY.md left uncommitted for the orchestrator's docs commit

## Accomplishments

- `SliderStepper` `theme?: 'led-ladder' | 'rack-knob'` with distinct `slider-stepper-themed*` class names — theme absent renders today's tree byte-identical; the pinned studio CSS blocks (4487-4524, 4563-4586, 4590-4764) stay untouched and the new themed rules are appended at the end of `physicsPaintStudio.css` (single hunk at 11341+)
- Pure helper modules: `sliderStepperKnob.ts` (`knobFractionFromPointer`: 225 deg → 0, -45 deg → 1, 90 deg → 0.5, dead sector snap, centre null) and `aquarelleParamRack.ts` (`rackRows`, `rackRowTheme`, `rackSpacerCount`, `RackDescriptor`, `surfaceBrushContextFor`)
- Top bar: `TopBarSlider` and the inline Eraser strength pass `theme="led-ladder"`; the Brush size dual band renders as the LED ladder dual (dual gate = `studioBar || theme === 'led-ladder'`; dual + rack-knob is not a call site)
- Paint tab: 4-up rack grid via `rackRows` for every visible section (top rack Brush size · Max size · Opacity · Grain, Dab group, blender pair, visibility groups chunked independently, Lift lone row); `paint-tab-max-size` descriptor in the top rack gated by `surfaceBrushContextFor`; detached Paint tab mirrors the top rack
- Studio modals: the same themes + chunk law — Stroke settings Geometry 4-up racks + Stack/Vertex lone LED ladders, Photo Reference [3] + [4] + [2], Audio Timing [4] + Sound [3] with fade curve selects kept in `below`, Textures [2] / lone LED ladder, BrushResponsePanel [4] + [4], MediumSettingsPanel Surface law [4] + Gloss LED ladder / Study sampler [3] / Paper terms [1], Motion modal 4-per-row chunks with the Global toggle under its wiggle dial, Play Script wiggle 4 slim steppers in ONE rack-knob row + Paint/Reveal timing heroes LED ladder rows

## Task Commits

Each task was committed atomically:

1. **Task 1: SliderStepper `theme` prop — LED ladder (single + dual), Rack knob, pure helpers and themed CSS (lng-01..03)** — `a64401d07` (test, RED), `4066c4ab3` (feat), plus Beads hook artifact `0c0ba0ed6` (chore: BEADS-RECALL timestamp refresh, standing authority)
2. **Task 2: Top bar LED ladder + Paint tab 4-up rack grid with Max size descriptor top rack + detached mirror (lng-04..06)** — `a900e5298` (feat)
3. **Task 3: Studio modals — same themes and chunk law (lng-07) + full gate run** — `8363a213b` (feat)

**Plan metadata:** SUMMARY.md written but NOT committed (orchestrator docs commit); STATE.md / ROADMAP.md not touched (quick task)

## Files Created/Modified

Created:
- `app/src/components/shared/sliderStepperKnob.ts` — `knobFractionFromPointer(dx, dy)` pure angle helper
- `app/src/components/shared/sliderStepperKnob.test.ts` — angle map tests
- `app/src/components/physic-paint/view/aquarelleParamRack.ts` — rack chunk law + `surfaceBrushContextFor`
- `app/src/components/physic-paint/view/aquarelleParamRack.test.ts` — chunking tests

Modified (Task 1):
- `app/src/components/shared/SliderStepper.tsx` — `theme` prop, led-ladder branch (label row, LED counter, 22 px cells, segmented strip, dual runs, caret), rack-knob branch (44 px dial, minus/value/plus row, label), trailing `useRef` rail-width hooks after `dragBand`
- `app/src/components/shared/SliderStepper.test.tsx` — themed render + dual + mixed + out-of-range tests
- `app/src/components/physic-paint/physicsPaintStudio.css` — themed rules appended at the end only

Modified (Task 2):
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` (+ test) — TopBarSlider + Eraser strength `theme="led-ladder"`
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` (+ test) — leading descriptor list (Brush size + Max size)
- `app/src/components/physic-paint/view/WatercolorModuleSection.tsx` — passes the leading descriptor list
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` (+ test) — ONE top rack via `rackRows`, per-group chunking, lone LED ladder rows
- `app/src/components/physic-paint/view/TipOffsetRow.tsx` — spray Offset theme led-ladder
- `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx` — detached top rack mirror (`detached-tab-brush-size` / `detached-tab-max-size`)

Modified (Task 3):
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` (+ test) — Geometry rack `[Opacity?, X, Y, Scale]` + `[Scale X, Scale Y, Rotation]`; Stack Position and Curve Vertex size lone LED ladder rows
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` (+ test) — Geometry [3] + Compositing [4] + [2]
- `app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx` (+ test) — Timing [4] + Sound [3], fade curve selects in `below`
- `app/src/components/physic-paint/view/PhysicsPaintTextureModal.tsx` (+ test) — [Brush size, Rotation] / lone LED ladder
- `app/src/components/physic-paint/view/BrushResponsePanel.tsx` (+ test) — 8 multipliers [4] + [4] with `→ effective` below
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` (+ test.tsx) — Surface law [4] + Gloss LED ladder, Study sampler [3], Paper terms [1]
- `app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx` (+ test) — Position/Wiggle chunks of 4, Global toggle under its wiggle dial
- `app/src/components/physic-paint/view/PhysicsPaintPlayScriptCards.tsx` + `PhysicsPaintPlayScriptDialog.test.ts` — wiggle one rack-knob row of 4, timing heroes LED ladder with minus/plus cells
- `app/src/components/physic-paint/view/strokeSettingsModel.test.ts` — test-harness only (`withTraversalRefs` fresh-ref map, deviation)
- `app/src/components/physic-paint/view/aquarelleColorPicker.test.ts` — import-source pin updated to `import { SliderStepper, type SliderTheme } ...` (deviation)

Planning (uncommitted, orchestrator docs commit): `261231-lng-CONTEXT.md`, `261231-lng-PLAN.md`, `261231-lng-RESEARCH.md`, `261231-lng-SUMMARY.md` in `.planning/quick/261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-/`.

## Requirements — evidence

- **lng-01** — `SliderStepperProps.theme?: 'led-ladder' | 'rack-knob'`; theme absent renders today's tree (existing studioBar/dual-band suite and the cssRuleBody pins at SliderStepper.test.tsx 484-488 / 629-636 stay green unmodified); themed nodes carry only `slider-stepper-themed*` class tokens (source pins in the modal tests assert no `studioBar` in the dialogs); all data-testids resolve; legacy CSS blocks byte-identical; themed rules appended at 11341+ (single `@@ -11341,3 +11341,13 @@` hunk). Evidence: `SliderStepper.test.tsx`, `SliderStepper.tsx`, `physicsPaintStudio.css`.
- **lng-02** — led-ladder label row + LED counter, 22 px minus/plus cells, segmented strip (`data-testid="slider-stepper-track"`, n = max(8, round(railWidth/8))), lit #f5a623 / last #ffd166 / unlit #2a2e33, white 2 px caret, dualBand blue/yellow runs with caret on the active band, mixed neutralization, out-of-range pins, rail width via trailing `useRef` hooks after `dragBand`. Evidence: `SliderStepper.tsx` led-ladder branch, `SliderStepper.test.tsx` (led-ladder single + dual suites).
- **lng-03** — rack-knob 44 px dial + minus/value/plus row + wrapping label; `knobFractionFromPointer` in `sliderStepperKnob.ts` (225 → 0, -45 → 1, 90 → 0.5, dead sector, centre null); absolute angle grab on the dial (`data-testid="slider-stepper-track"`) feeding `clampToStep`, pointer capture, one coalescing bracket, one `onCommit` at release; dual + rack-knob documented as not a call site (dual gate `studioBar || theme === 'led-ladder'`). Evidence: `sliderStepperKnob.ts` + `.test.ts`, `SliderStepper.test.tsx` rack-knob suites.
- **lng-04** — `PhysicsPaintTopBar` `TopBarSlider` renders `SliderStepper theme="led-ladder"` (studioBar leaves the call site), inline Eraser strength switched the same way; Brush size dualBand props still wired; 58 px bar height untouched; existing source pins intact. Evidence: `PhysicsPaintTopBar.tsx`, `PhysicsPaintTopBar.test.ts`.
- **lng-05** — `aquarelleParamRack.ts` exports `rackRows` (5 → [4,1], 8 → [4,4], 1 → [1], 0 → []), `rackRowTheme` (1 → led-ladder else rack-knob), `rackSpacerCount`, `RackDescriptor`, `surfaceBrushContextFor`; Paint tab top rack (Brush size · Max size · Opacity · Grain), Dab group [4] + [1], blender pair [2], every visibility group chunked independently; lone rows = LED ladder; detached Paint tab mirrors the top rack. Evidence: `aquarelleParamRack.test.ts`, `AquarelleGlobalsPanel.test.ts`, `PhysicsPaintRightPanel.test.ts`, `WatercolorModuleSection.tsx`, `PhysicsPaintDetachedTabModal.tsx`.
- **lng-06** — `paint-tab-max-size` descriptor (label/ariaLabel 'Max size', `solidTuning?.pressureSize ?? DEFAULT_SOLID_TUNING.pressureSize`, `SOLID_TUNING_BANDS.pressureSize` 0..500 step 1, writers `onSolidTuningChange/Commit?.({ pressureSize: value })`, gated by `surfaceBrushContextFor(activeTool, selectedTipId)`) right after Brush size; tests cover present-for-surface-response and absent-for-Pen-1B/watercolor. Evidence: `AquarelleGlobalsPanel.tsx` + `.test.ts`, `PhysicsPaintRightPanel.test.ts`.
- **lng-07** — every Studio modal of SPEC §7 takes the same themes + chunk law: Stroke settings Geometry racks + Stack/Vertex lone LED ladders; Photo Reference [3] + [4] + [2]; Audio Timing [4] + Sound [3] with fade selects in `below`; Textures [2] / lone LED ladder; BrushResponsePanel [4] + [4]; MediumSettingsPanel [4] + Gloss, [3], Paper depth LED ladder; Motion modal chunks of 4 with Global under the dial, Keys untouched; Play Script wiggle ONE rack-knob row of 4, Paint/Reveal timing heroes LED ladder with minus/plus cells, Cycle NumericStepper / Max+Infinity switches / Colorize Mix untouched; hero/slim classes stay on the roots; chrome and dialog skin CSS untouched. Evidence: named 9-file run 425/425 (see Gates), source pins in each modal test.

## Gates — verbatim results

`pnpm --dir app exec tsc --noEmit` → `TSC_EXIT=0` (clean).

Named 9-file run (from the repo root):

```
 ✓ src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts (31 tests) 5ms
 ✓ src/components/physic-paint/view/PhysicsPaintRailMotionModal.test.ts (31 tests) 10ms
 ✓ src/components/physic-paint/view/physicsPaintSettingsModal.test.ts (12 tests) 3ms
 ✓ src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts (87 tests) 35ms
 ✓ src/components/physic-paint/view/BrushResponsePanel.test.ts (11 tests) 6ms
 ✓ src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts (13 tests) 6ms
 ✓ src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (87 tests) 53ms
 ✓ src/components/physic-paint/view/PhysicsPaintPlayScriptDialog.test.ts (125 tests) 78ms
 ✓ src/components/physic-paint/view/PhysicsPaintTextureModal.test.ts (28 tests) 72ms
 Test Files  9 passed (9)
      Tests  425 passed (425)
```

(`MediumSettingsPanel.test.tsx.test.ts` is the 1-line launcher that imports the `.test.tsx` vnode tests — the app vitest include only collects `*.test.ts`.)

FULL `pnpm --dir app exec vitest run` (final, after the aquarelleColorPicker pin fix):

```
 Test Files  3 failed | 535 passed | 2 skipped (540)
      Tests  10 failed | 11738 passed | 1 skipped | 96 todo (11845)
```

The 3 failing files are PRE-EXISTING and unrelated to this quick (none of their source/test files were modified by it; they failed the same way before the pin fix — pre-fix run was `4 failed | 534 passed | 2 skipped (540)` / `11 failed`):

1. `src/lib/projectIoFailureDialog.test.ts` (1 failed) — `autoSave.ts reports a latched failure at BOTH save call sites...`: `countCalls(source, 'reportLatchedIoFailure')` expected 2, received 1 (reads `src/lib/autoSave.ts`; neither file touched by this quick).
2. `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed) — `TypeError: scratchCtx.getImageData is not a function` at `physicsPaintReferenceColorGrade.ts:228` (files untouched by this quick).
3. `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` (1 failed) — `TypeError: Cannot read properties of undefined (reading 'value')` at `PhysicsPaintScriptsPanel.tsx:68` (`library.recoveryReady.value`): the test's `createLibrary()` mock predates commit `1e179ae90` (quick 261230-gft follow-up) that added the `recoveryReady` / `transactionPhase` reads; neither file touched by this quick.

The single NEW failure found by the first full run (`aquarelleColorPicker.test.ts:549` import-source pin expecting `import { SliderStepper } from ...`) was fixed (see Deviations #6); the final full run has no failure in any file this quick touched.

`git status --porcelain packages/efx-watercolor` → empty (no engine/payload/probe change).
`physicsPaintStudio.css` diff for the whole quick → append-only: one hunk `@@ -11341,3 +11341,13 @@` at the very end of the file; nothing inside 4487-4524 / 4563-4586 / 4590-4764.

## Decisions Made

- Distinct themed class names: themed SliderStepper nodes carry only `slider-stepper-themed*` tokens, so the `!important` studio overrides (4487-4524) and the cell chrome (4563-4586) cannot match — the legacy CSS blocks stay byte-identical and the legacy surfaces stay pixel-identical.
- Descriptor list top rack: the right panel / detached modal build the Brush size + Max size descriptors; `AquarelleGlobalsPanel` appends Opacity + Grain and renders ONE rack via `rackRows`; `paint-tab-brush-size` and its writers stay in place.
- Helper modules carry the law: `knobFractionFromPointer` in `sliderStepperKnob.ts`; `rackRows` / `rackRowTheme` / `rackSpacerCount` / `RackDescriptor` / `surfaceBrushContextFor` in `aquarelleParamRack.ts`; each modal renders through a local `renderXxxRackRows` helper with shared RACK_ROW_STYLE / RACK_CELL_STYLE / RACK_SPACER_STYLE.
- Dual-band widening: `dualBand` renders in led-ladder only (gate `studioBar || theme === 'led-ladder'`); `dualBand + rack-knob` is documented as not a call site.
- Rack cell classes reused across all surfaces: `aquarelle-param-cell` (flex 1 1 0, min-width 0) and `aquarelle-param-spacer` (flex 1 1 0, min-width 0, `aria-hidden="true"`); a lone chunk renders a `led-ladder` SliderStepper in its row wrapper without inline flex style.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] tsc TS2345 in PhysicsPaintPhotoReferenceDialog.test.ts**
- **Found during:** Task 3 (Photo Reference tests)
- **Issue:** `nodesOf(compositing)` argument typed `Node | undefined` failed the typecheck after the Compositing section moved into rack rows
- **Fix:** passed the narrowed `nodesOf(compositing!)`
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts`
- **Verification:** `pnpm --dir app exec tsc --noEmit` exit 0
- **Committed in:** `8363a213b`

**2. [Rule 1 - Bug] Dual led-ladder caret placement**
- **Found during:** Task 1 (SliderStepper led-ladder dual band)
- **Issue:** the caret did not follow the ACTIVE band fraction in the dual band path
- **Fix:** caret computed from the active band fraction (blue when Brush size band active, yellow for the max band)
- **Files modified:** `app/src/components/shared/SliderStepper.tsx`, `SliderStepper.test.tsx`
- **Verification:** SliderStepper dual tests green
- **Committed in:** `4066c4ab3`

**3. [Rule 3 - Blocking] sliderStepperKnob.test.ts coordinate fix**
- **Found during:** Task 1 (knob helper tests)
- **Issue:** a test coordinate did not match the 225 -> 0 / -45 -> 1 angle convention after the y-down screen mapping
- **Fix:** corrected the test coordinates
- **Files modified:** `app/src/components/shared/sliderStepperKnob.test.ts`
- **Verification:** `sliderStepperKnob.test.ts` green
- **Committed in:** `4066c4ab3`

**4. [Rule 3 - Blocking] Removed unused `RackDescriptor` import in PhysicsPaintRightPanel**
- **Found during:** Task 2
- **Issue:** unused type import broke `tsc --noEmit` (noUnusedLocals)
- **Fix:** removed the import
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx`
- **Verification:** tsc exit 0
- **Committed in:** `a900e5298`

**5. [Rule 3 - Blocking] `withTraversalRefs` ref-index collision in the stroke-settings test harnesses**
- **Found during:** Task 3 part A (after the themed led-ladder SliderStepper gained trailing `useRef` hooks)
- **Issue:** the shared `hooks.refs` map at base 1000 persisted across traversals, so a sub-tree traversal re-used foreign ref values (`railWidthRef.current` resolved to null → `.value` threw → `childrenOf` dropped the subtree), making `slider-stepper-minus` / `slider-stepper-value` lookups fail
- **Fix:** `withTraversalRefs` now swaps in a fresh `hooks.refs = new Map()` per traversal and restores it afterwards (test-harness only, no assertion changes)
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts`, `app/src/components/physic-paint/view/strokeSettingsModel.test.ts` (beyond the plan `<files>` list)
- **Verification:** PhysicsPaintStrokeSettingsDialog.test.ts 87/87, strokeSettingsModel.test.ts 241/241
- **Committed in:** `8363a213b`

**6. [Rule 1 - Bug] Stale import-source pin in aquarelleColorPicker.test.ts (NEW full-run failure)**
- **Found during:** Task 3 part J (FULL vitest run)
- **Issue:** `aquarelleColorPicker.test.ts:549` pinned the literal `import { SliderStepper } from '../../shared/SliderStepper';` in PhysicsPaintPhotoReferenceDialog.tsx; the rack theme import added the type to the same line (`import { SliderStepper, type SliderTheme } ...`, the idiom used by all 8 themed dialogs)
- **Fix:** updated the expected literal to the themed import line (with a quick comment); the pin still asserts the shared SliderStepper usage
- **Files modified:** `app/src/components/physic-paint/view/aquarelleColorPicker.test.ts` (beyond the plan `<files>` list)
- **Verification:** `aquarelleColorPicker.test.ts` 73/73; full run drops to 3 pre-existing failing files
- **Committed in:** `8363a213b`

**7. [Process note] RED-first skipped for TopBar / RightPanel / Detached modal sources**
- **Found during:** Task 2
- **Issue:** those three test additions were written against source pins that could not fail before the source edit in a meaningful isolated way
- **Fix:** tests added in the same task commit; the remaining task tests were written RED first (RailMotion 4 failed/27 passed, PlayScript 3 failed/122 passed, Stroke settings 5 failed/82 passed before implementation)
- **Committed in:** `a900e5298` / `8363a213b`

---

**Total deviations:** 6 auto-fixed (4 blocking, 2 bug) + 1 process note
**Impact on plan:** all fixes were necessary for correctness of the gates; two extra test files touched (harness fix and stale pin) — no production scope creep.

## Issues Encountered

- Preact normalizes numeric `minWidth: 0` to `'0px'` in the test environment — rack cell/spacer assertions use `Number.parseFloat(String(style.minWidth)) === 0`.
- Full-suite pre-existing failures (see Gates) remain: `projectIoFailureDialog.test.ts` (autoSave call-count pin), `PhysicsPaintReferenceGhost.test.ts` (scratchCtx.getImageData mock), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (createLibrary mock missing `recoveryReady`/`transactionPhase` added by `1e179ae90`). Out of scope for this quick — not fixed.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-31)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-31 (artist: "approbated UAT") after three live-UAT polish rounds: round 1 `ab996e401` (grey disabled progress, item separators, 3-up rows justify, rack-knob label/number polish, themed Track / Onion / Motion / Render / Paper / Auto-color tabs, no uppercase labels), round 2 `a64df89d2` (LED counter next to its label, full-height top-bar separators with more space, 12 px top pad on the Auto color / Photo reveal / Photo spray panels, Photo Reference slider padding), round 3 `4d99f0d9c` (rack-knob cap drags relatively — the ring keeps the absolute angle grab). The automated tests pin the themes, the chunk law, the knob math and the gates; live UAT is the authority.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Top bar, Medium (Gouache) context | every slider is a LED ladder — label + amber LED counter beside it (round 2), − [segmented strip] + ; a full-height separator line between settings (rounds 1-2); bar height 58 px unchanged | APPROVED |
| 2 | Top bar Brush size (dual) | blue segments 0 → Brush size, yellow segments → Brush size + Max size; white caret on the active band; two counters, the active one amber-bordered; click a label to switch band | APPROVED |
| 3 | Top bar drag / − + / type | drag the strip = absolute as today (one commit at release, one undo); − / + press-repeat; click the counter, type a value, Enter commits, Esc cancels | APPROVED |
| 4 | Paint tab, Medium (Gouache) | top row: Brush size · Max size · Opacity · Grain (4 knobs); Dab brush: Dabs · Spread · Size jitter · Rotation jitter, then Opacity jitter as a full-width LED ladder row (sliders hidden while the switch is off — round 1); Paint & reservoir: Pigment · Blend · Edge blur · Edge blur falloff; Drying: Dry speed as a LED ladder row; Noise: Feather noise · Feather falloff; Fibers: 4 knobs; Relief: Emboss · Edge thickness · Pressure thickness; separators between rack cells and 3-knob rows justified full width without a spacer (round 1) | APPROVED |
| 5 | Paint tab Max size knob | 0..500 px, the same value as the top-bar Max size band — editing either moves the other (one document field, one undo per gesture) | APPROVED |
| 6 | Paint tab with Pen 1B / Watercolor response | no Max size knob (surface gate); the rest of the tab unchanged | APPROVED |
| 7 | Knob drag (pen, mouse, trackpad) | press the central cap circle = relative horizontal drag (right increases, left decreases from the pre-press value — round 3); press the arc ring or around it = the value jumps to the pointer angle and follows while dragging; the bottom dead sector snaps to the nearest end; ± step; click the value to type; needle and amber arc follow | APPROVED |
| 8 | Long labels | “Pressure thickness”, “Edge blur falloff”, “Edge thickness” wrap to two centred lines inside the 68 px cell | APPROVED |
| 9 | Disabled Dab rows | the progress greys (lit segments / knob value arc #6e757c, last lit #9aa1aa — round 1) with the ± cells unchanged; clicking does nothing | APPROVED |
| 10 | Other contexts | Watercolor medium (Flow · Bleed · Edges = 3 knobs…), Water tool, Blender (Blend strength · Dilution knobs + Ignore paint mask switch), Eraser (Lift = LED ladder row) follow the same chunk law | APPROVED |
| 11 | Detached Paint tab | same themes and grid as the sidebar | APPROVED |
| 12 | Remaining sidebar / tab surfaces (Track, Onion, Motion, Render, Paper, Auto-color sub-tabs) | converted to the themed LED-ladder / rack-knob rows (UAT round 1); no uppercase labels anywhere (round 1) | APPROVED |
| 13 | Stroke settings dialog — Geometry tab | rack rows: Opacity · X · Y · Scale, then Scale X · Scale Y · Rotation; Stack tab Position and Curve tab Vertex size = LED ladder rows | APPROVED |
| 14 | Photo Reference dialog | Geometry: Width · Height · Rotation (3 knobs); Compositing: Opacity · Hue · Saturation · Contrast, then Exposure · Relief depth; padding above the knob rows (round 2) | APPROVED |
| 15 | Audio modal | Timing: Position · Offset · Trim in · Trim out (4 knobs); Sound: Gain · Fade in · Fade out (3 knobs) — the fade curve selects stay under their cells | APPROVED |
| 16 | Textures sheet · Settings sheet | Textures: Brush size · Rotation (2 knobs); Settings (brush): Surface law 4 knobs + Gloss LED ladder row, Study sampler 3 knobs, Paper terms = Paper depth LED ladder row; Settings (watercolor): 8 multipliers in 2 rows of 4 | APPROVED |
| 17 | Motion modal | Position channels chunk 4 per row; Wiggle channels chunk 4 per row, each keeping its Global toggle under the dial | APPROVED |
| 18 | Play Script dialog | Motion wiggle: Deformation · Position · Rotation · Scale — 4 rack knobs in one row; Timing: `Frames per cycle` (Paint) and `Frames` (Reveal) are LED ladder rows with − / + cells; the Cycle NumericStepper, the Max / Infinity switches and the Colorize `Mix` range input unchanged | APPROVED |

## Next Phase Readiness

- Artist live UAT APPROVED 2026-12-31 (18/18 rows) after three live-UAT polish rounds (`ab996e401`, `a64df89d2`, `4d99f0d9c`). The orchestrator committed this SUMMARY with STATE.md.
- Pre-existing full-suite failures are unrelated to this quick and left untouched (see Issues Encountered).

## Self-Check: PASSED

- Created files exist: `sliderStepperKnob.ts`, `sliderStepperKnob.test.ts`, `aquarelleParamRack.ts`, `aquarelleParamRack.test.ts`, `261231-lng-SUMMARY.md` — FOUND.
- Commits are ancestors of HEAD: `a64401d07`, `4066c4ab3`, `0c0ba0ed6`, `a900e5298`, `8363a213b` — FOUND.
- Coverage block: `uat.classify-coverage` exit 0, `total: 7`, `missing_block: false`, `errors: 0` (D1-D7 auto-covered pass, artist live UAT APPROVED 2026-12-31 (18/18 rows)).
