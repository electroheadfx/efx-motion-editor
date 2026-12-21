---
phase: 261221-lqu
plan: 01
subsystem: studio-ui
tags: [slider-stepper, dual-band, brush-size, pressure-size, solid-tuning, studio-topbar, solid-only, restyle, skill-docs]

# Dependency graph
requires:
  - phase: 261209-ndg
    provides: Solid Bristle dynamic size (solidPressureRadius, SOLID_PRESSURE_SIZE 50, SOLID_PRESSURE_SIZE_MAX 500, SOLID_TUNING_BANDS.pressureSize 0..500)
  - phase: 261213-tpo
    provides: the ONE Solid tuning document writer + handlers (L6) — setDocumentSolidTuning, handleDocumentSolidTuningChange, handleDocumentSolidTuningCommit, coalesceTuningGesture
  - phase: 261221-kwj
    provides: Pressure size serves the eight Medium surface responses (SURFACE_BRISTLE_RESPONSE_IDS) — this UI gate stays SOLID_RESPONSE_IDS (2 Solid ids) per contract §4
provides:
  - "Pure dual-band math module app/src/components/shared/sliderStepperBands.ts: sliderDualBandLayout (1012 px track = primaryMax + secondaryMax; blue end = size clamped; orange end = size + pressureSize clamped at 1012), sliderDualBandPointerValue (pinned option b: the switcher defines the drag target; step snap; band clamps; never NaN), SLIDER_DUAL_BAND_COLORS { primary: '#365ed6', secondary: '#f5a623' }"
  - "Package root @efxlab/efx-watercolor re-exports SOLID_RESPONSE_IDS (2 ids: bristle-solid, bristle-solid-paint) — the Solid-only top-bar gate"
  - "Shared SliderStepper optional dualBand props (SliderDualBandProps) + Size / Pressure two-state switcher (slider-stepper-band-switcher) + studioBar restyle (dark rounded track #222222, muted fill #526571, thumb #3289cc; dual fills #365ed6/#f5a623, thumbs #6f90ff/#fbbf24); absent dualBand or non-studioBar = byte-identical output and hook order (5 useRef + 1 useEffect)"
  - "Studio top-bar physics-brush-size dual-band control in the Solid response context only (activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)); Size writes onBrushSizeChange(aquarellePaintCanonicalFromPx(value)) + commitAquarelleSelectionParam('size', …); Pressure writes onSolidTuningChange / onSolidTuningCommit { pressureSize: value }; no cross-writing"
  - "aquarelleBrushSizeBand signal ('size' | 'pressure', default 'size', session-only, compare-then-write setter) — the switcher target"
  - "PhysicsPaintStudio topBar memo carries the Solid Tuning trio (solidTuning / onSolidTuningChange / onSolidTuningCommit) with aquarelleSolidTuning.value and launchContext?.layerId in deps — the same writer as the Render tab Pressure size row (two controls, one value)"
  - "Skill docs updated (efx-paint-solid-bristle references dynamic-size.md + seams-and-files.md); SUMMARY carries the 9 pending live UAT rows + the restyle look row"
affects: [SliderStepper, PhysicsPaintTopBar, PhysicsPaintStudio, aquarelleRecordState, efx-watercolor root exports]

# Actuals (#2632) — chars/4 over the realized diff (76,584 chars / 4 = 19,146; same scale as the plan's estimate.tokens 20000)
actuals:
  tokens: 19146
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 7c91eb350dbe9a4191c6ce66d87103612f91870e
plan_head_after: 089a01e09a68c794558b800f5a439fcfaae48085

tech-stack:
  added: []
  patterns:
    - "Pure band math in a framework-free leaf module (sliderStepperBands.ts imports nothing): the component only maps fractions and pointer positions — clamps and NaN guards are unit-pinned without DOM"
    - "Optional additive props on the shared SliderStepper (dualBand, the onCommit precedent quick 261111-tul): absent or non-studioBar leaves output and hook order byte-identical; the studioBar render branch uses sibling conditional expressions (no JSX fragments — fragments are function-type vnodes invisible to host-only test walks)"
    - "Solid-only scope gate reads the package-root SOLID_RESPONSE_IDS (2 ids) — never the 8-id SURFACE_BRISTLE_RESPONSE_IDS (kwj law gate stays separate, contract §4)"
    - "Two stores, one gesture = one value = one store: Size via onBrushSizeChange + commitAquarelleSelectionParam('size', …); Pressure via onSolidTuningChange / onSolidTuningCommit { pressureSize } (the L6 document writer with coalesceTuningGesture → one ledger entry per gesture)"

key-files:
  created:
    - app/src/components/shared/sliderStepperBands.ts
    - app/src/components/shared/sliderStepperBands.test.ts
  modified:
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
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

key-decisions:
  - "Pinned drag semantics = option b: the Size / Pressure switcher defines what the drag, the ± steppers and the typed value edit; a drag anywhere on the track edits the active band's value through sliderDualBandPointerValue on the layout trackMax (1012)"
  - "Track scale is primaryMax + secondaryMax (512 + 500 = 1012 px, display only); the blue end is size clamped, the orange end is size + pressureSize clamped at the track max — blue never exceeds orange, Pressure size 0 = zero-width orange band"
  - "Solid-only gate is activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId) (bristle-solid, bristle-solid-paint); the 8-id kwj surface set does NOT leak into this UI gate"
  - "The active band is a session-only UI signal (aquarelleBrushSizeBand 'size' | 'pressure', default 'size', compare-then-write) — never recorded, never persisted; no brush or tool switch writes it"
  - "The top bar Pressure band reuses the Render-tab writer pair through the topBar memo (solidTuning / onSolidTuningChange / onSolidTuningCommit) — two controls, one value; the Render tab row is unchanged"
  - "Studio SliderStepper restyle lives inline in the component (5px radius track, 2px-inset fill, 12px thumb, gutter 16px) plus one 3-class stylesheet override (.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio { background: #222222 !important; }); the 2-class shared studio rule #34383b is kept byte-identical and the old bevel rule is deleted"

patterns-established:
  - "Pure band math module with no framework imports, every input finite-or-zero guarded, never returning NaN"
  - "Shared control extension via optional props: engine-neutral slider untouched when dualBand is absent; NEW studio look pins only move with the restyle (no new look-only CSS pins beyond the updated ones)"

requirements-completed: [lqu-01, lqu-02, lqu-03, lqu-04]

coverage:
  - id: D1
    description: "Pure band math helper sliderStepperBands.ts (sliderDualBandLayout, sliderDualBandPointerValue, SLIDER_DUAL_BAND_COLORS) with the 1012 px track scale from the real constants (PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max), clamps/NaN guards, primary/secondary pointer mapping; SOLID_RESPONSE_IDS exported at the package root (2 Solid ids)"
    requirement: lqu-01
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts (1 file, 9 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts (1 file, 24 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Shared SliderStepper optional dualBand props (ignored unless studioBar), blue primary fill #365ed6 + orange secondary fill #f5a623 with thumbs #6f90ff/#fbbf24, Size/Pressure switcher (role=group, aria-pressed, disabled), pointer mapping (primary 506/1/512, secondary 496/0/500), ± steppers unchanged; studioBar restyle (track #222222, fill #526571, thumb #3289cc, hook counts 5 useRef + 1 useEffect); existing studio look pins updated; absent props byte-identical"
    requirement: lqu-02
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx (1 file, 66 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Top bar Solid-only gate (SOLID_RESPONSE_IDS.has(selectedTipId) + brush tool), active-band signal aquarelleBrushSizeBand, Pressure band writes onSolidTuningChange/Commit { pressureSize } (0..500, ariaLabel 'Pressure size'), Size band writes onBrushSizeChange(aquarellePaintCanonicalFromPx(value)) (1..512, ariaLabel 'Brush size'), switcher flips the signal, non-Solid list + Water tool keep dualBand undefined; PhysicsPaintStudio threads the Solid Tuning trio with aquarelleSolidTuning.value + launchContext?.layerId deps"
    requirement: lqu-03
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (2 files, 591 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs describe the shipped UI (dynamic-size.md paragraph, seams-and-files.md dynamic-size row); full gate matrix run (package build/check/suite, app suite, app tsc); SUMMARY records the 9 pending live UAT rows + the restyle look row"
    requirement: lqu-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build (exit 0) + run check (exit 0) + exec vitest run (67 files, 1648 passed | 8 skipped (1656))"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec vitest run (2 failed files | 524 passed | 2 skipped (528); 9 failed | 11245 passed | 1 skipped | 96 todo (11351) — all 9 in the 2 known pre-existing files; all 4 touched files green: 666 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live Studio UAT — the 9 contract Acceptance rows (dual band shows blue size + orange extra; drag semantics feel under pinned option b; Pressure size edits + Render tab agrees; switcher ± / typed; one undo per gesture per store; ceiling clamp; non-Solid / Watercolor plain control; pen pressure ring/painted footprint) + the studio slider restyle look"
    requirement: lqu-04
    verification: []
    human_judgment: true
    rationale: "Artist live visual UAT rows are user-side and pending — automation (unit pins, source pins, geometry probes on fractions) cannot judge the visible look, the restyle, or the drag feel; never claimed complete by the executor"

duration: 38min
completed: 2026-12-21
status: complete
---

# Phase 261221-lqu Plan 01: Dual-band Brush size + Pressure size SliderStepper (Solid only)

**The Studio top-bar `physics-brush-size` control is a dual-band SliderStepper in the Solid response context only — blue `#365ed6` = Brush size px (1..512), orange `#f5a623` = Pressure size px (0..500) on one 1012 px display track (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max`) — with a Size / Pressure switcher that defines the drag target (pinned option b) writing either the canonical size writer or the Render-tab Solid tuning writer pair; the studioBar SliderStepper is restyled (dark rounded track, muted fill, bright rounded thumb); every other response and Watercolor keep the plain control byte-identical.**

## Performance

- **Duration:** 38 min
- **Started:** 2026-12-21T14:38:28Z
- **Completed:** 2026-12-21T15:16:09Z
- **Tasks:** 3/3
- **Files modified:** 12 modified + 2 created (1059 insertions / 59 deletions across the 3 task commits); 1 planning artifact added (this SUMMARY)

## Accomplishments

- **Task 1 — pure band math + package-root export** (`8ee78a570`):
  - `app/src/components/shared/sliderStepperBands.ts` (new, pure module — imports nothing): `SliderBand`, `SLIDER_DUAL_BAND_COLORS = { primary: '#365ed6', secondary: '#f5a623' }`, `sliderDualBandLayout` (finite-or-zero guards, `trackMax = primaryMax + secondaryMax`, `primaryFraction`, `secondaryEndFraction = min(1, (p + s) / trackMax)`, `secondaryWidthFraction`), `sliderDualBandPointerValue` (step snap, fraction clamp 0..1, primary = snap(f * trackMax) clamped to the primary band, secondary = snap(snap(f * trackMax) − primaryClamped) clamped to the secondary band, never NaN).
  - `packages/efx-watercolor/src/playground/index.ts`: `SOLID_RESPONSE_IDS,` added to the `./bristles` export block (one comment line, literal count stays 1).
  - Tests: `sliderStepperBands.test.ts` (9 tests: 1012 track scale from the real constants, layout 10/512/50/500 → 10/1012, 60/1012, 50/1012; ceiling 512/500 → end 1, width 500/1012; secondary 0 → zero width; clamps/NaN; pointer primary 1 / 506 / 512 / step-10 510; pointer secondary 496 / 0 / 500 / secondaryMin 5 → 5; colors); `solidPressureSize.test.ts` root-export pin (`INDEX_SOURCE` contains `SOLID_RESPONSE_IDS,`, namespace import lists exactly `['bristle-solid', 'bristle-solid-paint']`).
- **Task 2 — SliderStepper dualBand props, switcher, studioBar restyle** (`45fb1563e`):
  - `SliderStepper.tsx`: exported `SliderDualBandProps` + optional `dualBand?: SliderDualBandProps`; `dual = studioBar ? dualBand : undefined`; `dualLayout` + `pointerSpan`; `valueFromPointer` routes dual sliders through `sliderDualBandPointerValue` on `rawFraction`; `handleTrackPointerDown` guard uses `pointerSpan`; the Size/Pressure switcher (`slider-stepper-band-switcher`, `role="group"`, `aria-label="Size / Pressure"`, two `slider-stepper-band-button`s with `aria-pressed`, `disabled`, active band styling in the band colour, inline `textTransform: 'none'` — see Deviations); studio bar render: primary fill (`slider-stepper-progress-primary`, `#365ed6`), secondary fill (`slider-stepper-progress-secondary`, `#f5a623`, only when width > 0), primary thumb (`slider-stepper-thumb-primary`, `#6f90ff`), secondary thumb (`slider-stepper-thumb-secondary`, `#fbbf24`, only when width > 0); single studio fill (`#526571`) + single studio thumb (`#3289cc`); non-studio branch untouched; `useRef(` 5 / `useEffect(` 1 unchanged.
  - `physicsPaintStudio.css`: added `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio { background: #222222 !important; }`; deleted the bevel rule block (old `#969696` / `#8f8f8f` / `#636363` fill) while keeping the shared `#34383b` rule and the cell chrome rule byte-identical.
  - `SliderStepper.test.tsx`: studio look pins updated (5px radius track, no hairlines, inset fill `#526571` + width calc, studio thumb `#3289cc`, cssRuleBody pins for the new 3-class rule and the removed bevel rule, mixed-selection width `'0px'`) + new `describe('dual band (quick 261221-lqu)')` with 10 tests (absent dualBand, non-studioBar ignored, dual geometry calc strings, zero secondary, switcher semantics, disabled buttons, primary pointer mapping 506/1/512 + commit, secondary 496/0/500 + commit, ± stepper). 66 tests pass.
- **Task 3 — top-bar wiring, active-band signal, Studio threading, tests, skill docs** (`089a01e09`):
  - `aquarelleRecordState.ts`: `export type AquarelleBrushSizeBand = 'size' | 'pressure'`, `export const aquarelleBrushSizeBand = signal<AquarelleBrushSizeBand>('size')`, compare-then-write `setAquarelleBrushSizeBand` (session-only, never recorded).
  - `PhysicsPaintTopBar.tsx`: imports `DEFAULT_SOLID_TUNING`, `SOLID_RESPONSE_IDS`, `SOLID_TUNING_BANDS`, `type SolidTuning`, `type SliderDualBandProps`; props gain optional `solidTuning?`, `onSolidTuningChange?`, `onSolidTuningCommit?` (doc comments brace-free); `TopBarSlider` gains `ariaLabel?` + `dualBand?` and passes `ariaLabel={props.ariaLabel ?? props.label}` plus conditional spread `dualBand` to `SliderStepper` (single `updateCommit` / `onCommit={updateCommit}` kept); body computes `solidTuningValue`, `pressureSizeBand`, `brushSizeBand`, `solidBrushContext = activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)`, `pressureBandActive`; the `physics-brush-size` call site swaps min/max/value/onChange/onCommit/ariaLabel by the active band and spreads `dualBand` (primaryLabel 'Size', secondaryLabel 'Pressure', `onActiveChange` → `setAquarelleBrushSizeBand`).
  - `PhysicsPaintStudio.tsx`: topBar memo deps tail `handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({`; factory adds `solidTuning: aquarelleSolidTuning.value,`, `onSolidTuningChange: handleDocumentSolidTuningChange,`, `onSolidTuningCommit: handleDocumentSolidTuningCommit,`.
  - Tests: `PhysicsPaintTopBar.test.ts` (6 new tests — Solid ids show the dual props with default 50 and a 120 override; Pressure band edits `onSolidTuningChange`/`onSolidTuningCommit` `{ pressureSize: 77 }` and never `onBrushSizeChange`, no throw without writers; Size band edits `onBrushSizeChange(aquarellePaintCanonicalFromPx(37))`; switcher flips `aquarelleBrushSizeBand` + setter idempotency; 9-id non-Solid list + Water tool keep `dualBand` undefined; source pins) + `doMock` block gains `aquarelleBrushSizeBand: { value: 'size' }` and `setAquarelleBrushSizeBand: vi.fn()`. `PhysicsPaintStudio.test.ts` (1 new test inside `64-09`: the topBar memo carries the Solid Tuning trio beside `onBrushSizeChange: handleBrushSizeChange`, deps contain `aquarelleSolidTuning.value` and `launchContext?.layerId`).
  - Skill docs: `dynamic-size.md` gets the "Quick 261221-lqu (UAT pending): the dual-band top-bar Brush size control (Solid only)" paragraph; `seams-and-files.md` dynamic-size row extended with the dual-band file list (both name `sliderStepperBands.ts`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Pure dual-band slider math + package-root SOLID_RESPONSE_IDS export** - `8ee78a570` (feat)
2. **Task 2: SliderStepper optional dualBand props, Size/Pressure switcher, studioBar restyle** - `45fb1563e` (feat)
3. **Task 3: Solid-only dual-band Brush size top bar, active-band signal, Studio tuning trio, skill docs** - `089a01e09` (feat)

**Plan metadata:** not committed here — the orchestrator handles the docs-artifact commit (Step 8).

Measured from the plan ledger (`$(git rev-parse --git-dir)/gsd-plan-head-before-261221-lqu-01` = `7c91eb350dbe9a4191c6ce66d87103612f91870e`): `commits: 3`, HEAD after = `089a01e09a68c794558b800f5a439fcfaae48085`.

## Files Created/Modified

- `app/src/components/shared/sliderStepperBands.ts` — NEW pure band-math module (`sliderDualBandLayout`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`, `SliderBand`, input/layout interfaces)
- `app/src/components/shared/sliderStepperBands.test.ts` — NEW 9 unit pins (1012 scale from real constants, layout, ceiling, zero secondary, clamps/NaN, pointer mapping primary/secondary, colors)
- `packages/efx-watercolor/src/playground/index.ts` — `SOLID_RESPONSE_IDS` added to the `./bristles` export block
- `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` — root-export pin (source contains `SOLID_RESPONSE_IDS,`; namespace import = the 2 Solid ids)
- `app/src/components/shared/SliderStepper.tsx` — optional `dualBand` props + `SliderDualBandProps`, Size/Pressure switcher, studioBar restyle (dual fills/thumbs, single fill/thumb, gutter builders), dual pointer mapping
- `app/src/components/shared/SliderStepper.test.tsx` — studio look pins updated to the restyle + `describe('dual band (quick 261221-lqu)')` (10 tests)
- `app/src/components/physic-paint/physicsPaintStudio.css` — 3-class dark-track rule `#222222 !important`; bevel rule block deleted
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `AquarelleBrushSizeBand`, `aquarelleBrushSizeBand` signal, `setAquarelleBrushSizeBand`
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — Solid-only `SOLID_RESPONSE_IDS` gate, dualBand props, band-swapped writers, `ariaLabel` swap, tuning trio props
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` — new dual-band describe (6 tests) + doMock additions + imports (`aquarelleBrushSizeBand`, `setAquarelleBrushSizeBand`, `aquarelleSelectedTipId`, `aquarellePaintSizePx`, `DEFAULT_SOLID_TUNING`)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — topBar memo deps `aquarelleSolidTuning.value` + `launchContext?.layerId`; factory adds `solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — `the top bar carries the Solid Tuning trio beside the brush-size writer` (inside `64-09`)
- `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` — "Quick 261221-lqu (UAT pending)" paragraph
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — dynamic-size row extended with the dual-band files

## Decisions Made

- **Pinned drag semantics — option b (the switcher defines the drag target).** With the switcher on Size, dragging anywhere on the track edits Brush size (blue end moves; orange end = size + pressureSize follows; Pressure size unchanged); with the switcher on Pressure, dragging edits Pressure size (blue part stays). One gesture = one value = one store = one undo entry. Implemented once in `sliderDualBandPointerValue` and pinned by unit tests (primary 506/1/512, secondary 496/0/500).
- **Track scale 1012 px, display only** (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max`), computed from the real constants in both the helper test and the top bar layout props.
- **Solid-only gate stays the 2-id `SOLID_RESPONSE_IDS`** (bristle-solid, bristle-solid-paint) in the brush tool only — the kwj 8-id `SURFACE_BRISTLE_RESPONSE_IDS` law gate was NOT widened into this UI control (contract §4).
- **Session-only active band signal** (`aquarelleBrushSizeBand`, `'size'` default, compare-then-write) — never recorded, never persisted, no brush/tool switch writes it.
- **Pressure band reuses the Render-tab writer pair** through the topBar memo (`solidTuning`, `onSolidTuningChange`, `onSolidTuningCommit` — the same trio the right panel carries) — two controls, one value; the Render tab row is unchanged.
- **Restyle geometry inline in the component** (5px radius track, 2px-inset fill, 12px thumb, 16px gutter) with one stylesheet override for the dark track `#222222 !important`; the shared studio slider rule `#34383b` and cell chrome rule are untouched; old bevel rule deleted.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 — CLAUDE.md-driven adjustment] Band switcher buttons need inline `textTransform: 'none'`**
- **Found during:** Task 2 (implementing the switcher)
- **Issue:** The global studio stylesheet sets `button { text-transform: uppercase; }`, which would render the Size / Pressure switcher labels ALL-CAPS, violating CLAUDE.md's UI-copy rule ("UI copy is never uppercase: no CSS `text-transform: uppercase` on labels, buttons or headings").
- **Fix:** Added `textTransform: 'none'` to `BAND_BUTTON_STYLE` in `SliderStepper.tsx` (CLAUDE.md directive takes precedence over the plan's style list; the rest of the button style matches the plan verbatim).
- **Files modified:** `app/src/components/shared/SliderStepper.tsx`
- **Verification:** `pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx` — 66 passed (switcher labels render mixed case `Size` / `Pressure`).
- **Committed in:** `45fb1563e` (Task 2 commit)

**2. [Rule 3 — Out of scope] Pre-existing app vitest failures in unrelated files**
- **Found during:** Task 3 (full app suite)
- **Issue:** `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed: `TypeError: scratchCtx.getImageData is not a function` at `physicsPaintReferenceColorGrade.ts:228`) and `app/src/lib/projectIoFailureDialog.test.ts` (1 failed: wiring pin, one `reportLatchedIoFailure` call site in `autoSave.ts`). The known flaky `physicPaintBridge.test.ts` timeout did NOT reproduce this run (passed in the full suite; isolated pair run `projectIoFailureDialog.test.ts + physicPaintBridge.test.ts` → 1 failed | 236 passed | 1 skipped (238)). All pre-existing and unrelated to this diff.
- **Fix:** Not fixed (scope boundary) — recorded here, excluded from this plan's gate judgement.
- **Files modified:** none
- **Verification:** Full suite `2 failed files | 524 passed | 2 skipped (528)`; `9 failed | 11245 passed | 1 skipped | 96 todo (11351)` — all 9 failures in those 2 known files; all 4 touched test files pass (666 tests).
- **Committed in:** not applicable (out of scope)

---

**Total deviations:** 2 documented (1 CLAUDE.md-driven inline style addition, 1 out-of-scope pre-existing failure log)
**Impact on plan:** No law or contract change. The `textTransform: 'none'` addition is the only code deviation and is required by the project's UI-copy rule.

## Gate Matrix — Commands Run and Results

| Gate | Command | Result |
| --- | --- | --- |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (dist refreshed, gitignored, not committed) |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed (67); 1648 passed | 8 skipped (1656) |
| Task 1 focused app suite | `pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts` | 1 file, 9 passed |
| Task 1 focused package pin | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts` | 1 file, 24 passed |
| Task 2 focused app suite | `pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx` | 1 file, 66 passed |
| Task 3 touched app files | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/shared/SliderStepper.test.tsx src/components/shared/sliderStepperBands.test.ts` | 4 files passed (4); 666 passed (666) |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| App suite (full) | `pnpm --dir app exec vitest run` | 2 failed files | 524 passed | 2 skipped (528); 9 failed | 11245 passed | 1 skipped | 96 todo (11351) — all 9 in the 2 known pre-existing files; touched files green |
| Pre-existing failure confirm | `pnpm --dir app exec vitest run src/lib/projectIoFailureDialog.test.ts src/lib/physicPaintBridge.test.ts` | 1 failed file | 1 passed (2); 1 failed | 236 passed | 1 skipped (238) — only projectIoFailureDialog fails; physicPaintBridge passes |

### Unit-pin evidence (the contract's pins)

- **Track scale from real constants**: `PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max === 1012` (`PAINT_SIZE_MIN_PX === 1`, `SOLID_TUNING_BANDS.pressureSize.min === 0`, max 500) in `sliderStepperBands.test.ts`.
- **Layout + pointer pins**: layout `{10, 512, 50, 500}` → `trackMax` 1012, `primaryFraction` 10/1012, `secondaryEndFraction` 60/1012, `secondaryWidthFraction` 50/1012; ceiling `{512, 512, 500, 500}` → end 1, width 500/1012; secondary 0 → width 0 and end === primary; clamps/NaN → finite, never NaN; pointer primary fraction 0 → 1, 0.5 → 506, 1 → 512, −3 → 1, 2 → 512, NaN → 1, step 10 at 0.5 → 510; pointer secondary with primaryValue 10: 0.5 → 496, 0.005 → 0, 0 → 0, NaN → 0; primaryValue 512: 0.4 → 0, 1 → 500; secondaryMin 5 at fraction 0 → 5; degenerate NaN/trackMax 0 → 0.
- **Colors**: `SLIDER_DUAL_BAND_COLORS` deep-equals `{ primary: '#365ed6', secondary: '#f5a623' }`; component uses the imported constants (no duplicated hex for the dual fills) and thumbs `#6f90ff` / `#fbbf24`, single studio fill `#526571` / thumb `#3289cc`, track `#222222`.
- **Dual geometry pins**: primary fill width `calc((100% - 16px) * ${10 / 1012} + 12px)` background `#365ed6`; secondary fill left `calc((100% - 16px) * ${10 / 1012} + 14px)` width `calc((100% - 16px) * ${50 / 1012})` background `#f5a623`; primary thumb left `calc((100% - 16px) * ${10 / 1012} + 2px)` `#6f90ff`; secondary thumb left `calc((100% - 16px) * ${60 / 1012} + 2px)` `#fbbf24`; `secondaryValue: 0` renders no secondary fill/thumb.
- **Switcher pins**: container class `slider-stepper-band-switcher`, `role="group"`, `aria-label="Size / Pressure"`, buttons `slider-stepper-band-primary` / `-secondary`, mixed-case texts `Size` / `Pressure`, active button class + `aria-pressed="true"` (other `"false"`), click → `onActiveChange('secondary')`, `disabled` disables both.
- **Pointer + stepper pins on the component**: primary pointerdown 506/1/512 → `onChange` 506/1/512 and pointerup → `onCommit(last)`; secondary pointerdown 506/0/1012 → `onChange` 496/0/500; ± stepper pointerdown → `onChange(value + 1)`.
- **Solid-only gate pins**: `bristle-solid` and `bristle-solid-paint` render `dualBand` (primaryLabel 'Size', secondaryLabel 'Pressure', primaryMin 1, primaryMax 512, secondaryMin 0, secondaryMax 500, active 'primary', primaryValue `aquarellePaintSizePx()`, secondaryValue 50 default / 120 override); the 9-id non-Solid list (`bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-impasto-hard`, `bristle-chalk`, `bristle-fiber-soft`, `pen`, `round`, `detail`) and the Water tool with a Solid tip → `dualBand === undefined`; `aquarelleBrushSizeBand === 'pressure'` with a non-Solid tip still renders min 1 / max 512 / ariaLabel 'Brush size'.
- **Two-store writer pins**: Pressure band active → `min` 0, `max` 500, `value` 120, `ariaLabel` 'Pressure size', `dualBand.active` 'secondary'; `onChange(77)` → `onSolidTuningChange({ pressureSize: 77 })` and NOT `onBrushSizeChange`; `onCommit(77)` → `onSolidTuningCommit({ pressureSize: 77 })`; absent writers never throw; Size band active → `onChange(37)` → `onBrushSizeChange(aquarellePaintCanonicalFromPx(37))`, tuning spies silent; `dualBand.onActiveChange('secondary' | 'primary')` flips `aquarelleBrushSizeBand` (`'pressure'` / `'size'`).
- **Source pins**: `SOLID_RESPONSE_IDS.has(selectedTipId)` 1; `aquarelleBrushSizeBand.value` 1; `setAquarelleBrushSizeBand(` 1; `onSolidTuningChange?.({ pressureSize: value })` 1; `onSolidTuningCommit?.({ pressureSize: value })` 1; `dualBand:` ≥1; `physics-brush-size` 1; TopBar `setAquarelleParam(` stays 11; SliderStepper `useRef(` 5 / `useEffect(` 1; Studio `aquarelleSolidTuning.value` 4; `handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({` 1.
- **Studio memo pin**: topBar block carries `solidTuning: aquarelleSolidTuning.value,`, `onSolidTuningChange: handleDocumentSolidTuningChange,`, `onSolidTuningCommit: handleDocumentSolidTuningCommit,`, `onBrushSizeChange: handleBrushSizeChange`; deps slice carries `aquarelleSolidTuning.value` and `launchContext?.layerId`.
- **Root export pin**: `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` — `INDEX_SOURCE` contains `SOLID_RESPONSE_IDS,`; namespace import `SOLID_RESPONSE_IDS` sorted = `['bristle-solid', 'bristle-solid-paint']`.

### Guardrails

- **Dynamic-size law untouched**: `solidPressureRadius`, `SOLID_TUNING_BANDS`, `DEFAULT_SOLID_TUNING`, `PAINT_SIZE_MIN_PX/MAX_PX` and `aquarellePaintCanonicalFromPx` / `aquarellePaintSizePx` are read only — no formula or range change.
- **No new store**: the active band signal is session-only UI state (never recorded); Size writes the existing canonical param writer; Pressure writes the existing Solid Tuning document writer (`coalesceTuningGesture` → one undo entry per gesture per store).
- **Non-Solid control byte-identical**: `dualBand` is spread only inside the Solid gate; absent `dualBand` (every other response, Watercolor, Water, Lift) keeps the plain 1..512 px Brush size slider and the switcher never renders.
- **Render tab Pressure size row unchanged** (two controls, one value); cursor ring / painted footprint untouched (already grow with real pen pressure).
- **No new `setAquarelleParam` call in the top bar** (count stays 11); **no new hook** in SliderStepper or top bar; **no new dependency**; `vitest run` only (never watch); no server started; no push.
- **Shared studio rule kept byte-identical** (`.physics-paint-studio .slider-stepper-bar { background: #34383b !important; }` count 1) and the cell chrome rule untouched (`.slider-stepper-cell-studio {` count 1); old bevel hexes removed from CSS and test pins.

## Pending Live UAT Rows (user-side — NOT claimed complete by automation)

Pinned semantics for rows 2/3: option b — the Size / Pressure switcher defines the drag target (dragging anywhere on the track edits the active band: Size → Brush size with the orange end following at size + pressureSize; Pressure → Pressure size with the blue part staying). The artist's live UAT confirms the feel.

| # | Scenario | Expected |
|---|---|---|
| 1 | Solid response, top bar | the Brush size control shows blue = size, orange = the extra at full pressure (size + Pressure size px) |
| 2 | Drag the blue end | edits Brush size; the orange end follows at size + pressureSize; Pressure size unchanged |
| 3 | Drag the orange end | edits Pressure size (0..500); the blue part stays; the Render tab Pressure size row shows the same value |
| 4 | Switcher Size | ± and typed value edit Brush size |
| 5 | Switcher Pressure | ± and typed value edit Pressure size |
| 6 | Undo | one undo per gesture per store (a size drag undoes the size; a pressure drag undoes the pressure) |
| 7 | Near the ceiling (size 512 / pressure 500) | the orange end clamps at 1012; both values stay in band |
| 8 | Other responses / Watercolor | the plain Brush size control — no orange band, no switcher; byte-identical |
| 9 | Pen pressure at full | the cursor ring / painted footprint matches the orange end (base + pressureSize) |
| 10 | Studio slider restyle look (dark rounded track, muted fill, bright rounded thumb) | live look confirmation against the user's reference screenshot |

## Known Stubs

None — no placeholder values, no unwired data sources.

## Threat Flags

None — no new trust boundary, endpoint, file access or schema change. The plan's threat register mitigations (T-261221-lqu-01..06, plus -SC no new dependency) are implemented and pinned: the pointer mapping clamps fraction 0..1, snaps to the step, clamps per band and to `[secondaryMin, secondaryMax]`, floor-clamps the orange end at the 1012 track max and never returns NaN (`sliderStepperBands.test.ts`); the two stores never cross-write (Pressure and Size band tests assert the other store's spy stays silent; Pressure rides the L6 writer with `coalesceTuningGesture`); the Solid gate is the 2-id package-root `SOLID_RESPONSE_IDS` with a source pin for the exact predicate and `dualBand === undefined` for the 9-id non-Solid list and the Water tool; `dualBand` is optional and ignored unless `studioBar` with hook counts pinned (5 useRef + 1 useEffect) and every existing non-studio test untouched; the dark-track override is the 3-class rule with `!important` out-ranking the kept 2-class rule; `aquarelleSolidTuning.value` and `launchContext?.layerId` are topBar memo deps and the band setter is compare-then-write from the switcher click only; no new dependency.

## Issues Encountered

- **Task 2 RED run — JSX fragments are function-type vnodes**: the shared test harness `findAll` stops at `typeof vnode.type === 'function'`, so fills/thumbs wrapped in `<>...</>` were invisible to the host-only walk. Fixed by writing the studio bar branch as sibling conditional expressions instead of fragments; re-ran green (66 passed).
- **Task 3 tsc — unused import**: the imported `setAquarelleBrushSizeBand` in `PhysicsPaintTopBar.test.ts` was unused; added explicit compare-then-write setter assertions to the switcher test; tsc exit 0.
- Pre-existing unrelated app failures in `PhysicsPaintReferenceGhost.test.ts` and `projectIoFailureDialog.test.ts`; the flaky `physicPaintBridge.test.ts` timeout did not reproduce — recorded as Deviation 2.

## Auth Gates

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Plan 261221-lqu / 01 executed; all three task commits on `gsd/phase-67-decal-relief-paper-grain`; working tree clean apart from this SUMMARY, the untracked quick dir and the pre-existing modified `67-BEADS-RECALL.md` (neither committed here — the orchestrator handles the docs-artifact commit).
- Pending: the 9 live UAT rows + the restyle look row above (artist sign-off); no code blocker.
- Deferred (out of scope): the pre-existing app test failures noted in Deviation 2.

---
*Phase: 261221-lqu*
*Completed: 2026-12-21*

## Self-Check: PASSED

- SUMMARY file exists: `.planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md` (frontmatter `status: complete`)
- Task commits are ancestors of HEAD: `8ee78a570`, `45fb1563e`, `089a01e09`
- Created files exist: `app/src/components/shared/sliderStepperBands.ts`, `app/src/components/shared/sliderStepperBands.test.ts`
- Measured: `commits: 3` from ledger `7c91eb350dbe9a4191c6ce66d87103612f91870e` to `089a01e09a68c794558b800f5a439fcfaae48085`

---

## UAT approval (2026-12-21)

**Artist UAT: APPROVED (2026-12-21)** — live Studio verification approved the
direct-drag dual-band Brush size control (commit `4ad6562a1`, artist ruling
2026-12-21): the top-bar Brush size control blends Brush size (blue thumb) and
Pressure size (yellow thumb) on one 1012 px track with two readouts (`Brush
size` + `Pressure size`); each thumb and readout edits its own store (Brush
size → canonical size writer; Pressure size → `SolidTuning.pressureSize` via
the tuning writer pair); clicking a thumb or readout activates the band for
the ± steppers; the Render tab's Pressure size row moved into this control;
the eight Medium surface responses show the dual control (Pen 1B and Watercolor
keep the plain control); the studioBar SliderStepper restyle (dark rounded
track, muted fill, blue/yellow thumbs) is approved.
