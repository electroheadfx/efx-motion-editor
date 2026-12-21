---
phase: 261221-lqu
verified: 2026-12-21T15:20:23Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-solid-bristle/references/dynamic-size.md"
  - ".claude/skills/efx-paint-solid-bristle/references/seams-and-files.md"
  - ".planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-PLAN.md"
  - ".planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/physicsPaintStudio.css"
  - "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/shared/SliderStepper.test.tsx"
  - "app/src/components/shared/SliderStepper.tsx"
  - "app/src/components/shared/sliderStepperBands.test.ts"
  - "app/src/components/shared/sliderStepperBands.ts"
  - "packages/efx-watercolor/src/playground/index.ts"
  - "packages/efx-watercolor/src/playground/solidPressureSize.test.ts"
covered_digest: "v4:sha256:b47e1455a508cf16b2df6dc129dafce03601d2381337475759a5374d218ad483"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Solid response, top bar — visible dual band"
    expected: "The Brush size control shows blue = Size px and orange = the extra at full pen pressure (size + Pressure size px)"
    why_human: "Artist live Studio visual check against the reference look — unit pins prove geometry strings, not the visible band"
  - test: "Drag the blue end (switcher on Size) — pinned option b"
    expected: "Edits Brush size; the orange end follows at size + pressureSize; Pressure size unchanged"
    why_human: "Live pointer feel; the pinned option-b semantics (the switcher defines the drag target) is confirmed by the artist's live UAT"
  - test: "Drag the orange end (switcher on Pressure)"
    expected: "Edits Pressure size (0..500); the blue part stays; the Render tab Pressure size row shows the same value"
    why_human: "Live drag + cross-control agreement in the running Studio"
  - test: "Switcher Size — ± and typed value"
    expected: "± and typed value edit Brush size"
    why_human: "Live interactive check of the switcher/steps/readout"
  - test: "Switcher Pressure — ± and typed value"
    expected: "± and typed value edit Pressure size"
    why_human: "Live interactive check of the switcher/steps/readout"
  - test: "Undo — one undo per gesture per store"
    expected: "One undo entry per gesture per store (a size drag undoes the size; a pressure drag undoes the pressure)"
    why_human: "Live undo behavior across the two stores — unit pins cover the routing and the coalescers separately, not the ledger entry end-to-end"
  - test: "Near the ceiling (size 512 / pressure 500)"
    expected: "The orange end clamps at 1012; both values stay in band"
    why_human: "Live ceiling interaction"
  - test: "Other responses / Watercolor"
    expected: "The plain Brush size control — no orange band, no switcher; byte-identical"
    why_human: "Live visual regression check on non-Solid contexts"
  - test: "Pen pressure at full — cursor ring / painted footprint"
    expected: "The cursor ring / painted footprint matches the orange end (base + pressureSize)"
    why_human: "Live canvas interaction — the ring only shows with a real pen"
  - test: "Studio slider restyle look (dark rounded track, muted fill, bright rounded thumb)"
    expected: "Live look confirmation against the user's reference screenshot (dark #222222 rounded track, #526571 fill, #3289cc thumb)"
    why_human: "Artist live visual check — no CSS contract tests per the contract (the look is live UAT)"
---

# Phase 261221-lqu: Dual-band Brush size + Pressure size SliderStepper Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-04-dual-slider-size-pressure.md and implement it exactly. Scope: dual-parameter SliderStepper — the Studio top-bar Brush size control shows blue = Size and orange = Size + Pressure size (max at full pen pressure); a Size/Pressure switcher selects what the drag/± edit; Size edits the canonical brush size (1..512), Pressure edits SolidTuning.pressureSize (0..500) via the Render writer; track max 1012; Solid context only (others unchanged); shared SliderStepper gains optional dual-band props (absent = byte-identical); the Render Pressure size row stays; one undo per gesture per store; pure band math unit-tested, no CSS tests, live UAT for the look. Additional user request: redesign the Studio SliderStepper slider to a reference screenshot.
**Verified:** 2026-12-21T15:20:23Z (HEAD `089a01e09`, 3 commits `8ee78a570`, `45fb1563e`, `089a01e09`)
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Solid context only (`activeTool === 'brush'` + `SOLID_RESPONSE_IDS.has(selectedTipId)` — bristle-solid, bristle-solid-paint): the Studio top-bar `physics-brush-size` control is a dual-band SliderStepper — blue `#365ed6` = Brush size px (1..512), orange `#f5a623` = the extra reach at full pen pressure (Pressure size px, 0..500) drawn from the blue end to `size + pressureSize`, both bands always visible on a track whose display scale is 1012 px (`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max`); the readout shows the value being edited. Every other response, Watercolor and the non-brush tools render the plain Brush size control byte-identical (no orange band, no switcher). | ✓ VERIFIED | `PhysicsPaintTopBar.tsx` L514-518 (`solidTuningValue`, `pressureSizeBand = SOLID_TUNING_BANDS.pressureSize`, `brushSizeBand = aquarelleBrushSizeBand.value`, `solidBrushContext = activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)`, `pressureBandActive`), L657-685 (`physics-brush-size` TopBarSlider, `value={pressureBandActive ? solidTuningValue.pressureSize : liveBrushSizePx}`, `dualBand` spread only under `solidBrushContext` with primaryMin 1/primaryMax 512/secondaryMin 0/secondaryMax 500/labels Size+Pressure); `SliderStepper.tsx` L547-556 (`dual = studioBar ? dualBand : undefined`, `sliderDualBandLayout`, `pointerSpan`), L942-986 (primary fill `#365ed6` / secondary fill `#f5a623` only when width > 0, primary thumb `#6f90ff`, secondary thumb `#fbbf24`), `SLIDER_DUAL_BAND_COLORS` imported (never duplicated hex); `sliderStepperBands.test.ts` track scale `PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max === 1012` from the REAL constants passes; `PhysicsPaintTopBar.test.ts` L1605-1632 (both Solid ids carry the dual props: labels Size/Pressure, min 1/max 512, min 0/max 500, active 'primary', primaryValue `aquarellePaintSizePx()`, secondaryValue 50 default and 120 override), L1699-1717 (9-id non-Solid list `bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-impasto-hard`, `bristle-chalk`, `bristle-fiber-soft`, `pen`, `round`, `detail` and the Water tool with a Solid tip → `dualBand === undefined`, min 1 / max 512 / ariaLabel 'Brush size'); `SliderStepper.test.tsx` dual-band describe (absent dualBand → no switcher/band fills/thumbs; dualBand without studioBar ignored — plain track-line+knob; geometry calc strings; zero secondary → no secondary fill/thumb) — 66 tests pass; source pins `SOLID_RESPONSE_IDS.has(selectedTipId)` 1, `physics-brush-size` 1 |
| 2 | A small Size / Pressure two-state switcher chooses what the drag, the ± steppers and the typed value edit; pinned drag semantics option b — the switcher defines the drag target. Size → canonical brush size 1..512 via `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` + `commitAquarelleSelectionParam('size', …)`; Pressure → `SolidTuning.pressureSize` 0..500 via `onSolidTuningChange({ pressureSize: value })` / `onSolidTuningCommit({ pressureSize: value })` (the Render-tab writer); no cross-writing; one undo entry per gesture per store. | ✓ VERIFIED | Switcher: `SliderStepper.tsx` L895-933 (`slider-stepper-band-switcher`, `role="group"`, `aria-label={primaryLabel / secondaryLabel}`, two `slider-stepper-band-button`s, `aria-pressed`, `disabled`, active band fill colour, `onClick → onActiveChange(band)`); pins in `SliderStepper.test.tsx` (switcher semantics + disabled; pointer mapping primary 506/1/512 with pointerup → onCommit(last), secondary 496/0/500; ± stepper onChange(value+1)). Pointer: `valueFromPointer` L648-663 routes dual sliders through `sliderDualBandPointerValue({fraction: rawFraction, active, …, step})`; `handleTrackPointerDown` guard uses `pointerSpan` (L694). Writer routing: `PhysicsPaintTopBar.tsx` L662-669 — `onChange` Pressure → `onSolidTuningChange?.({ pressureSize: value })` else `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))`; `onCommit` Pressure → `onSolidTuningCommit?.({ pressureSize: value })` else `commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value))` (unchanged from the pre-quick plain control, git diff of `089a01e09`); `PhysicsPaintTopBar.test.ts` L1634-1660 (Pressure band: min 0/max 500/value 120/ariaLabel 'Pressure size'/active 'secondary'; `onChange(77)` → `onSolidTuningChange({pressureSize:77})`, NOT `onBrushSizeChange`; `onCommit(77)` → `onSolidTuningCommit({pressureSize:77})`; absent writers never throw) and L1662-1681 (Size band: `onChange(37)` → `onBrushSizeChange(aquarellePaintCanonicalFromPx(37))`, tuning spies silent). One undo per gesture per store rests on the pre-existing gesture boundary (SliderStepper `onCommit` fires once per gesture — `a track drag emits onChange continuously and commits once at release with the gesture value`, `defers the commit to pointerup and emits exactly once`, `one ± press commits once at release`) + the coalescing writers (`coalesceTuningGesture` behavioral test `coalesces a thirty-write drag into ONE descriptor spanning the pre-gesture document`, Studio test pins the tuning commit handler records exactly once via `coalesceTuningGesture`, `commitAquarelleSelectionParam` commits one params patch per call); the end-to-end ledger entry is live UAT row 6 |
| 3 | Pure band math in `app/src/components/shared/sliderStepperBands.ts` (`sliderDualBandLayout`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`): track max 1012; blue end = size clamped; orange end = size + pressureSize clamped at 1012; pressureSize 0..500; blue never exceeds orange; Pressure size 0 → zero-width orange band; out-of-band and NaN clamp, never NaN. Unit-tested. | ✓ VERIFIED | `sliderStepperBands.ts` — 0 imports (pure), `SliderBand` L21, `SLIDER_DUAL_BAND_COLORS = { primary: '#365ed6', secondary: '#f5a623' }` L24, `sliderDualBandLayout` L61-74 (finite-or-zero guards, `trackMax = primaryMax + secondaryMax`, all-zero on degenerate, `secondaryEndFraction = min(1, (p+s)/trackMax)`, `secondaryWidthFraction = max(0, end − primary)`), `sliderDualBandPointerValue` L84-104 (step snap, fraction clamp 0..1, primary → snap(f·trackMax) clamped to primary band, secondary → snapped pointer minus primaryClamped clamped to secondary band, never NaN); `sliderStepperBands.test.ts` 9 tests pass — 1012 from real constants; layout 10/512/50/500 → trackMax 1012, 10/1012, 60/1012, 50/1012; ceiling 512/500 → end 1, width 500/1012; secondary 0 → width 0 and end === primary; clamps/NaN (−5, 9999, NaN, zero/negative maxes) all finite → zeros; pointer primary 1 / 506 / 512 / −3→1 / 2→512 / NaN→1 / step-10→510; pointer secondary 496 / 0.005→0 / 0 / NaN→0 / primaryValue 512 0.4→0, 1→500 / secondaryMin 5 → 5; degenerate → 0 finite; colors deep-equal `#365ed6`/`#f5a623` |
| 4 | Shared `SliderStepper` gains optional `dualBand` props: absent (or non-studioBar) leaves every existing slider's output and hook order byte-identical (5 `useRef(` + 1 `useEffect(`). Studio restyle — dark rounded track `#222222`, muted blue-gray fill `#526571`, brighter blue rounded thumb `#3289cc`; dual fills `#365ed6` / `#f5a623`, lighter thumbs `#6f90ff` / `#fbbf24`. Existing studio look unit pins updated; final look live UAT. | ✓ VERIFIED | `SliderDualBandProps` exported L41-54 (with optional `primaryColor`/`secondaryColor`), `dualBand?: SliderDualBandProps` L144; `dual = studioBar ? dualBand : undefined` L547; hook counts 5 `useRef(` / 1 `useEffect(` — verified equal to the pre-quick file (`git show 7c91eb350:…` counts 5/1); studio styles: `BAR_STUDIO_STYLE` L282-288 (`borderRadius: '5px'`, no borderTop/bottom), `PROGRESS_STUDIO_STYLE` L297-305 (`#526571`, left/top/bottom 2px, radius 3px), `STUDIO_TRACK_GUTTER_PX = 16` + the four calc builders L308-320, `THUMB_STUDIO_STYLE` L323-330 (12px, 2px inset, radius 3px), `STUDIO_THUMB_COLOR = '#3289cc'`, `STUDIO_PRIMARY_THUMB_COLOR = '#6f90ff'`, `STUDIO_SECONDARY_THUMB_COLOR = '#fbbf24'` L341-343; single studio fill + thumb L987-1006; non-studio branch untouched; CSS 3-class rule `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio { background: #222222 !important; }` added (count 1), bevel block deleted (`.slider-stepper-progress-studio {` 0; `#969696`/`#8f8f8f`/`#636363` 0), shared `#34383b` rule 1 and cell chrome `.slider-stepper-cell-studio {` 1 kept; old look hexes absent from the component and test; `SliderStepper.test.tsx` studio look pins updated (`#526571` 1, `#3289cc` 1, `#6f90ff` 1, `#fbbf24` 1, `#365ed6` 1, `#f5a623` 1, `#7B8387`/`#696d72` 0) and 66 tests pass (incl. every non-studio test unchanged); visible look = live UAT row 10 |
| 5 | Render tab `Pressure size` row stays (same field, same writer; two controls, one value); cursor ring / engine footprint already grow with real pen pressure — no change; dynamic-size law, canonical Size range, SolidTuning bands untouched; no new store; no new `setAquarelleParam` call in the top bar; package root exports `SOLID_RESPONSE_IDS`; full gate matrix green; skill docs updated; SUMMARY records the contract's 9 pending live UAT rows + restyle look row. | ✓ VERIFIED | `RightPanelLightTab.tsx` L127-135 Pressure size row reads `solidTuning.pressureSize` and writes `onSolidTuningChange/Commit({ pressureSize })` — file not in the quick's 14-file diff; `bristles.ts` / `aquarelleBrushSize.ts` / `RightPanelLightTab.tsx` absent from `git diff --name-only 7c91eb350..HEAD`; `aquarelleBrushSizeBand` only in `aquarelleRecordState.ts` (definition, session-only signal, compare-then-write setter L332-337) and `PhysicsPaintTopBar.tsx` (read L516, setter L681) — never in record/snapshot/serial paths; `setAquarelleParam(` top-bar count 11 = pre-quick 11; `packages/efx-watercolor/src/playground/index.ts` L38 re-exports `SOLID_RESPONSE_IDS` (count 1) with the 2-id comment; `solidPressureSize.test.ts` root-export pin L355-362 (INDEX_SOURCE contains `SOLID_RESPONSE_IDS,`; namespace import = `['bristle-solid', 'bristle-solid-paint']`) — 24 tests pass; gate matrix re-run: package build exit 0, package `run check` exit 0, package suite 67 files / 1648 passed | 8 skipped, focused app 75 + 591 passed, full app suite 2 failed | 524 passed | 2 skipped (9 failed | 11245 passed | 1 skipped | 96 todo) — the 2 failing files are pre-existing and outside the quick diff; `tsc --noEmit` exit 0; skill docs `dynamic-size.md` L47-68 and `seams-and-files.md` L6 both name `261221-lqu` and `sliderStepperBands.ts`; SUMMARY L261 `## Pending Live UAT Rows (user-side — NOT claimed complete by automation)` with rows 1..9 verbatim + restyle row 10 |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `app/src/components/shared/sliderStepperBands.ts` | Pure band-math module (no framework imports) | ✓ VERIFIED | 104 lines; 0 imports; exports `SliderBand`, `SLIDER_DUAL_BAND_COLORS`, `sliderDualBandLayout`, `sliderDualBandPointerValue`; header documents the 1012 scale + option-b semantics |
| `app/src/components/shared/sliderStepperBands.test.ts` | 9 unit pins (scale, layout, ceiling, zero, clamps/NaN, pointer primary/secondary, colors) | ✓ VERIFIED | 9 tests pass; imports the REAL `PAINT_SIZE_MAX_PX`/`PAINT_SIZE_MIN_PX` + `SOLID_TUNING_BANDS` |
| `app/src/components/shared/SliderStepper.tsx` | Optional `dualBand` props + switcher + studioBar restyle | ✓ VERIFIED | `SliderDualBandProps` + `dualBand?` + switcher (L895-933) + dual/single studio render (L942-1006); hook counts 5 `useRef(` / 1 `useEffect(`; non-studio branch untouched |
| `app/src/components/shared/SliderStepper.test.tsx` | Studio look pins updated + dual-band describe | ✓ VERIFIED | 66 tests pass; `describe('dual band (quick 261221-lqu)')` at L647 with 10 tests; updated studio pins; old hexes gone |
| `app/src/components/physic-paint/physicsPaintStudio.css` | 3-class dark-track rule added; bevel block deleted | ✓ VERIFIED | `#222222 !important` rule (1), `.slider-stepper-bar-studio` (1); bevel declarations gone; `#34383b` (1) and `.slider-stepper-cell-studio {` (1) kept |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `AquarelleBrushSizeBand` + `aquarelleBrushSizeBand` signal + compare-then-write setter | ✓ VERIFIED | L332-337; session-only, 'size' default; never in record/snapshot/serial paths |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | Solid-only gate, dualBand props, band-swapped writers, tuning trio props | ✓ VERIFIED | L514-518 gate, L656-685 call site, L124-128 props, `TopBarSlider` L306-307 + L326-327 pass-through; `setAquarelleParam(` 11 |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` | Dual-band describe (6 tests) + doMock additions + source pins | ✓ VERIFIED | 64 tests pass; `describe('quick 261221-lqu — dual-band Brush size (Solid only)')` L1592; `aquarelleBrushSizeBand: { value: 'size' }` + `setAquarelleBrushSizeBand: vi.fn()` present |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | topBar memo carries the Solid Tuning trio + deps | ✓ VERIFIED | L7865 deps tail `handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({`; L7890-7892 factory trio |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | `the top bar carries the Solid Tuning trio…` inside 64-09 | ✓ VERIFIED | L9688-9701 test; 527 tests pass |
| `packages/efx-watercolor/src/playground/index.ts` | `SOLID_RESPONSE_IDS` re-exported at the package root | ✓ VERIFIED | L38 in the `./bristles` export block (count 1) with the 2-id UI-gate comment |
| `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` | Root-export pin | ✓ VERIFIED | L355-362 pin (`INDEX_SOURCE` contains `SOLID_RESPONSE_IDS,`; root namespace = the 2 Solid ids); 24 tests pass |
| `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` | lqu paragraph describing the shipped UI | ✓ VERIFIED | L47-68 "Quick 261221-lqu (UAT pending): the dual-band top-bar Brush size control (Solid only)" |
| `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` | Dynamic-size row extended with the dual-band files | ✓ VERIFIED | L6 extended (sliderStepperBands.ts, SliderStepper.tsx dualBand, PhysicsPaintTopBar.tsx gate/writers, aquarelleRecordState.ts band, PhysicsPaintStudio.tsx memo deps, tests) |
| `.planning/quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/261221-lqu-SUMMARY.md` | Executor summary with the 9 pending live UAT rows + restyle row | ✓ VERIFIED | Present (untracked — orchestrator commit); `## Pending Live UAT Rows` L261, rows 1..10 L265-276 |

**Note:** `gsd_run query verify.artifacts` returned `{ all_passed: false, passed: 0, total: 0, artifacts: [] }` (exit 0 in this build) — the quick PLAN lists artifacts as bare path strings, not `{path}` objects — so artifact verification was performed manually (existence, substance, wiring above).

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `app/src/components/shared/SliderStepper.tsx` | `app/src/components/shared/sliderStepperBands.ts` | `sliderDualBandLayout` + `sliderDualBandPointerValue` + `SLIDER_DUAL_BAND_COLORS` — pure module, engaged only when `studioBar && dualBand` | WIRED | Imports L14-16; layout call L548-555; pointer call L652-663; colours L905-906 / L948 / L959; `dual = studioBar ? dualBand : undefined` L547 |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | `app/src/components/shared/SliderStepper.tsx` | `dualBand` prop through `TopBarSlider` only when `activeTool === 'brush' && selectedTipId !== null && SOLID_RESPONSE_IDS.has(selectedTipId)`; switcher callback writes the active-band signal | WIRED | Gate L517; spread L673-684; `SliderDualBandProps` type import; `TopBarSlider` passes `dualBand` conditionally L327 and `ariaLabel` L326 |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `aquarelleBrushSizeBand.value` (read) + `setAquarelleBrushSizeBand` (switcher click) — session-only, never recorded | WIRED | Imports L19 / L32; read L516; switcher L681; signal + setter in `aquarelleRecordState.ts` L332-337 |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit` top-bar props — the same trio the rightPanel bundle carries; topBar memo deps include `aquarelleSolidTuning.value` and `launchContext?.layerId` | WIRED | TopBar props L124-128, destructure L459-461, band writers L661-668; Studio topBar memo L7865 deps + L7890-7892 factory; Studio test pins the block |
| `app/src/components/physic-paint/physicsPaintStudio.css` | `app/src/components/shared/SliderStepper.tsx` | 3-class `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio` dark-track rule; restyle geometry inline (5px radius track, 2px-inset fill, 12px thumb, dual fills/thumbs) | WIRED | CSS rule added after the kept `#34383b` rule; inline `BAR_STUDIO_STYLE` / `PROGRESS_STUDIO_STYLE` / `THUMB_STUDIO_STYLE` / gutter builders in `SliderStepper.tsx` |

**Note:** `gsd_run query verify.key-links` returned `all_verified: false` / `detail: "Target not referenced in source"` for the 5 links — the verb looks for the literal `to` path text inside the `from` file, while these links are relative-import wirings; all five were verified manually against the source (above).

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `PhysicsPaintTopBar.tsx` `physics-brush-size` value | `pressureBandActive ? solidTuningValue.pressureSize : liveBrushSizePx` | `solidTuning` from Studio topBar memo `aquarelleSolidTuning.value` (live document tuning bag signal); `liveBrushSizePx` = `aquarellePaintSizePx()` (live aquarelle params) | Yes | ✓ FLOWING |
| `SliderStepper.tsx` dual layout fractions | `dual.primaryValue`, `dual.secondaryValue` | `liveBrushSizePx` / `solidTuningValue.pressureSize` via `sliderDualBandLayout` → `primaryFraction`, `secondaryEndFraction`, `secondaryWidthFraction` → fill widths / thumb lefts | Yes | ✓ FLOWING |
| Pressure band writer | `onSolidTuningChange` / `onSolidTuningCommit` | Studio `handleDocumentSolidTuningChange` / `handleDocumentSolidTuningCommit` (document SolidTuning writer with `coalesceTuningGesture`) | Yes | ✓ FLOWING |
| Size band writer | `onBrushSizeChange` / `commitAquarelleSelectionParam('size', …)` | Studio `handleBrushSizeChange` → `setAquarelleParam('size', value)`; release → `commitAquarelleSelectionParam('size', canonical)` | Yes | ✓ FLOWING |
| `aquarelleBrushSizeBand` signal | `'size' \| 'pressure'` | setter `setAquarelleBrushSizeBand` from the switcher click only (session-only UI state) | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Band math + shared SliderStepper (dual band, restyle pins, non-studio unchanged) | `pnpm --dir app exec vitest run src/components/shared/sliderStepperBands.test.ts src/components/shared/SliderStepper.test.tsx` | 2 files, 75 tests passed (9 + 66) | ✓ PASS |
| Package root export pin + Pressure size law pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts` | 1 file, 24 tests passed | ✓ PASS |
| Top-bar dual-band gate/writers + Studio topBar memo trio | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | 2 files, 591 tests passed (64 + 527) | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (dist refreshed) | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed (67); 1648 passed \| 8 skipped (1656) | ✓ PASS |
| Full app suite | `pnpm --dir app exec vitest run` | 2 failed \| 524 passed \| 2 skipped (528); 9 failed \| 11245 passed \| 1 skipped \| 96 todo (11351) — the 2 failing files (`PhysicsPaintReferenceGhost.test.ts`, `projectIoFailureDialog.test.ts`) are outside the quick's 14-file diff (confirmed via `git diff --name-only 7c91eb350..HEAD`) | ✓ PASS (in-scope) — pre-existing, see Anti-Patterns |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| — (none declared or available) | `find scripts -path '*/tests/probe-*.sh'` → none; no probe path in PLAN/SUMMARY/CONTRACT | No probe contract item for this UI quick (the contract's gates are vitest + tsc + live UAT) | N/A — unit pins only per contract |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| lqu-01 | 261221-lqu (Task 1) | Track scale 1012 + pure band math helper + `SOLID_RESPONSE_IDS` exported at the package root | ✓ SATISFIED | Truth 3; `sliderStepperBands.test.ts` 9 tests; `solidPressureSize.test.ts` root pin; package index L38 |
| lqu-02 | 261221-lqu (Task 2) | Dual-band SliderStepper props, always-visible bands, Size/Pressure switcher, pinned option b, studio restyle | ✓ SATISFIED | Truth 1 + Truth 4; `SliderStepper.tsx` dualBand props/switcher/render; `SliderStepper.test.tsx` 66 tests; CSS rule |
| lqu-03 | 261221-lqu (Task 3) | Solid-only gate `SOLID_RESPONSE_IDS`, active-band signal, two-store writers with one undo per gesture per store, Render row + ring untouched | ✓ SATISFIED | Truth 2 + Truth 5; `PhysicsPaintTopBar.tsx` gate/writers; `aquarelleRecordState.ts` band signal; Studio memo trio; `PhysicsPaintTopBar.test.ts` 64 tests; `PhysicsPaintStudio.test.ts` 527 tests |
| lqu-04 | 261221-lqu (Task 3) | Gates (unit pins, source pins, full gate matrix) + skill docs + SUMMARY with the 9 pending live UAT rows | ✓ SATISFIED | Truth 5; gate matrix re-run above; skill docs; SUMMARY pending section L261-276 |

**Orphaned requirements:** none — `.planning/REQUIREMENTS.md` maps no requirement ID to quick `261221-lqu` (quick-local IDs only, all four claimed by the plan).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` / "not yet implemented" / "coming soon" markers in any of the quick's touched files (scan clean) | — | — |
| `app/src/components/physic-paint/view/SliderStepper.test.tsx.test.ts` | file | Pre-existing odd 268-byte vestigial file (dated Oct 9, untouched by this quick); the real test file is `SliderStepper.test.tsx` | ℹ️ Info | Not introduced by this quick; no impact |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failures (8 + 1) in files NOT modified by this quick (outside the 14-file diff) | ℹ️ Info | Recorded in the SUMMARY as Deviation 2; not a phase gap |

### Human Verification Required

The 10 live Studio UAT rows (the contract's 9 Acceptance rows + the restyle look row) are pending (artist sign-off). None are code gaps; automation cannot judge the visible look, the pointer feel, the live undo behavior or the ring/footprint at full pen pressure.

#### 1. Solid response, top bar — visible dual band
**Test:** Studio, Solid response (bristle-solid / bristle-solid-paint), top bar Brush size control.
**Expected:** Blue = Size px and orange = the extra at full pen pressure (size + Pressure size px).
**Why human:** Artist live Studio visual check — unit pins prove geometry strings, not the visible band.

#### 2. Drag the blue end (switcher on Size) — pinned option b
**Test:** With the switcher on Size, drag the track (blue or orange area).
**Expected:** Edits Brush size; the orange end follows at size + pressureSize; Pressure size unchanged.
**Why human:** Live pointer feel; option b (the switcher defines the drag target) is confirmed by the artist.

#### 3. Drag the orange end (switcher on Pressure)
**Test:** With the switcher on Pressure, drag the track.
**Expected:** Edits Pressure size (0..500); the blue part stays; the Render tab Pressure size row shows the same value.
**Why human:** Live drag + cross-control agreement in the running Studio.

#### 4. Switcher Size — ± and typed value
**Test:** Switcher on Size; use ± and type a value.
**Expected:** Both edit Brush size.
**Why human:** Live interactive check of the switcher/steps/readout.

#### 5. Switcher Pressure — ± and typed value
**Test:** Switcher on Pressure; use ± and type a value.
**Expected:** Both edit Pressure size.
**Why human:** Live interactive check of the switcher/steps/readout.

#### 6. Undo — one undo per gesture per store
**Test:** Drag once on Size, drag once on Pressure, then undo each.
**Expected:** One undo entry per gesture per store (a size drag undoes the size; a pressure drag undoes the pressure).
**Why human:** Live undo behavior across the two stores — unit pins cover the routing and the coalescers separately, not the ledger entry end-to-end.

#### 7. Near the ceiling (size 512 / pressure 500)
**Test:** Push both values to their maxima.
**Expected:** The orange end clamps at 1012; both values stay in band.
**Why human:** Live ceiling interaction.

#### 8. Other responses / Watercolor
**Test:** Non-Solid responses and Watercolor.
**Expected:** The plain Brush size control — no orange band, no switcher; byte-identical.
**Why human:** Live visual regression check on non-Solid contexts.

#### 9. Pen pressure at full — cursor ring / painted footprint
**Test:** Full pen pressure on a Solid response.
**Expected:** The cursor ring / painted footprint matches the orange end (base + pressureSize).
**Why human:** Live canvas interaction — the ring only shows with a real pen.

#### 10. Studio slider restyle look
**Test:** Studio sliders (any studioBar SliderStepper).
**Expected:** Dark rounded track, muted blue-gray fill, bright rounded thumb — live look confirmation against the user's reference screenshot.
**Why human:** Artist live visual check — no CSS contract tests per the contract (the look is live UAT).

### Gaps Summary

No gaps. All five must-have truths, all 15 artifacts and all 5 key links were verified against the actual code at HEAD `089a01e09` (not just the SUMMARY): the pure band-math module with the 1012 px scale from the real constants and the option-b pointer mapping; the shared `SliderStepper` optional `dualBand` props (ignored unless `studioBar`, hook counts 5 `useRef(` + 1 `useEffect(` unchanged from pre-quick) with the Size/Pressure switcher and the studioBar restyle (inline geometry + the 3-class `#222222 !important` CSS rule, bevel block deleted); the Studio top-bar Solid-only gate (`SOLID_RESPONSE_IDS.has(selectedTipId)` + brush tool) with the band-swapped writers (Size → `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` + `commitAquarelleSelectionParam('size', …)`; Pressure → `onSolidTuningChange` / `onSolidTuningCommit({ pressureSize })`) and the session-only `aquarelleBrushSizeBand` signal; the Studio topBar memo carrying the Solid Tuning trio with `aquarelleSolidTuning.value` + `launchContext?.layerId` deps; the package-root `SOLID_RESPONSE_IDS` export (2 Solid ids); the Render tab Pressure size row, dynamic-size law, canonical Size range and SolidTuning bands untouched (outside the quick's 14-file diff); no new `setAquarelleParam` (11 = pre-quick 11); skill docs updated; SUMMARY carries the 9 pending live UAT rows + restyle row. Re-run gates: focused app 75 + 591 passed, focused package 24 passed, full package 67 files / 1648 passed | 8 skipped, package build + `check` exit 0, app `tsc --noEmit` exit 0, full app suite 2 failed files | 524 passed | 2 skipped (9 failed — all in the 2 pre-existing files outside the quick diff).

The phase exits as `human_needed` because the contract's 9 Acceptance rows + the studio restyle look row are live artist UAT items that remain pending.

---

_Verified: 2026-12-21T15:20:23Z_
_Verifier: Claude (gsd-verifier)_
