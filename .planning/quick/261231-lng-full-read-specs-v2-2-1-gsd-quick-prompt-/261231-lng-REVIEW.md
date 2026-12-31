---
phase: 261231-lng
reviewed: 2026-12-31T16:28:00Z
depth: quick
files_reviewed: 34
files_reviewed_list:
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/BrushResponsePanel.test.ts
  - app/src/components/physic-paint/view/BrushResponsePanel.tsx
  - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
  - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx
  - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPlayScriptCards.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPlayScriptDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTextureModal.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTextureModal.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/TipOffsetRow.tsx
  - app/src/components/physic-paint/view/WatercolorModuleSection.tsx
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleParamRack.test.ts
  - app/src/components/physic-paint/view/aquarelleParamRack.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  - app/src/components/shared/SliderStepper.test.tsx
  - app/src/components/shared/SliderStepper.tsx
  - app/src/components/shared/sliderStepperKnob.test.ts
  - app/src/components/shared/sliderStepperKnob.ts
findings:
  critical: 0
  warning: 0
  info: 5
  total: 5
status: issues_found
---

# Quick 261231-lng: Code Review Report

**Reviewed:** 2026-12-31T16:28:00Z
**Depth:** quick
**Files Reviewed:** 34
**Status:** issues_found

## Summary

Quick-depth pattern review (grep-based: hardcoded secrets, dangerous functions, debug artifacts, empty catch blocks, commented-out code) over the 34 files changed by the three commits of quick 261231-lng (4066c4ab3 lng-01..03, a900e5298 lng-04..06, 8363a213b lng-07) — the Studio slider themes (`led-ladder`, `rack-knob`), the 4-up rack chunk law (`aquarelleParamRack.ts`), and the themed CSS.

No hardcoded secrets. No dangerous sinks: the only `.exec(` hit is a RegExp in `SliderStepper.test.tsx:1981` (no `eval`, `innerHTML`, `dangerouslySetInnerHTML`, `exec`/`system` calls). No `console.log`/`debugger`/`TODO`/`FIXME`/`XXX`/`HACK` in the diff (the three `console.warn` in `PhysicsPaintTextureModal.tsx` and the `console.error` in `PhysicsPaintStrokeSettingsDialog.tsx` are pre-existing error reporting, untouched by the change). No empty catch blocks. No commented-out code in the changed hunks (the CSS/TS block-comment regex hits are prose comments). No CI/CD workflow files are in scope, so the three pipeline checks do not apply. No new `text-transform: uppercase` rules and no ALL-CAPS source strings in the added lines.

All 16 changed test files were executed (`vitest run`, 1048 tests) and pass; `tsc --noEmit` in `app/` is clean (exit 0).

Extra checks beyond the quick checklist (diff-traced):

- `knobFractionFromPointer` (sliderStepperKnob.ts:11-17): screen-coordinate convention `atan2(-dy, dx)` matches the production caller (`knobValueFromPointer` passes screen dy down-positive) and the rack-knob SVG render math (`dialPoint` y = 22 − r·sin, `valueAngle = 225 − 270·fraction`). 225° → 0, 90° → 0.5, 315° → 1; the 225..315 dead sector snaps to 0/1 with 270° → 0; 6 px dead zone; continuous across the 0/360 wrap.
- `surfaceBrushContextFor` (aquarelleParamRack.ts:40-42) is identical to `PhysicsPaintTopBar.tsx:518`'s predicate; `aquarelleSelectedTipId` stores a response id in this codebase (e.g. `WatercolorTextureStrip.tsx:211` reads it as `responseId`), so `.has(selectedTipId)` against `SURFACE_BRISTLE_RESPONSE_IDS` is correct.
- `rackSpacerCount = 4 − len` is only ever called with `rackRows` chunk lengths (1..4), so it never goes negative; the `len === 1` led-ladder branch skips spacers entirely.
- SliderStepper hooks: all `useRef`s (lines 650-695) and the single `useEffect` (line 742) precede both themed early returns, so flipping `theme` cannot reorder hooks. The `railWidthRef` signal is read only inside the led-ladder branch (line 1325) and is written only inside the commit-phase ref callback — no render-body signal write (efx-preact-reactivity respected).
- Dual band engages for the led-ladder theme (`dual = studioBar || theme === 'led-ladder' ? dualBand : undefined`); no call site passes `dualBand` with `rack-knob` (rack-knob silently ignores it, as documented).
- Opacity in the new top rack reproduces the old `GlobalSlider invert` path exactly: shown = 100 − edgeFade, stored = 100 − value, min/max 0..100 as before; the group rows keep passing `invert` through `GlobalSlider`.
- Audio TIMING merge: the slip `sourceFrames` was renamed to `slipSourceFrames` so the merged IIFE does not redeclare the trim `sourceFrames`; trim/slip bounds are byte-identical to the pre-change expressions.
- The knob and the track share `valueFromFraction` (preset snapping + `clampToStep`), so a dial grab and a track drag produce identical values for the same fraction.

## Narrative Findings (AI reviewer)

No Critical or Warning findings at quick depth. Five Info-level quality items:

### Info

#### IN-01: Orphaned CSS rules for the retired audio-pair and motion-grid wrappers

**File:** `app/src/components/physic-paint/physicsPaintStudio.css:4060` (also `:8600`)
**Issue:** `.physics-paint-play-script-motion-grid` (line 4060) and `.physics-paint-audio-pair` (line 8600) now match no element: `PhysicsPaintPlayScriptCards.tsx:307` renders `.physics-paint-play-script-motion-rack-row` (the test at `PhysicsPaintPlayScriptDialog.test.ts:2874` even asserts the old class is gone from the TSX), and the audio view dropped the pair wrapper in favour of the rack rows. Both rules are dead CSS.
**Fix:** Delete the two rules (or move the intended spacing/border chrome onto the new rack-row classes if it is still wanted).

#### IN-02: led-ladder rail measurement keeps a dead ref and rebuilds its ResizeObserver on every render

**File:** `app/src/components/shared/SliderStepper.tsx:693-716`
**Issue:** `railElRef` is declared at line 693 and assigned at line 702, but never read anywhere in the file — dead state. Also, `assignRail` is a fresh closure each render; Preact releases the old ref with `null` and attaches the new one whenever the ref identity changes (`preact.mjs`: `h.ref!=v.ref` branch), so every render of a led-ladder stepper disconnects the `ResizeObserver`, constructs a new one, and runs `getBoundingClientRect()` (a forced layout read). The `railWidthRef` signal setter is equality-guarded (`if (i !== this.v)` in signals-core), so this cannot loop — it is pointless teardown/recreate churn, not a hang.
**Fix:** Give the callback a stable identity (hold it in a ref, or attach the observer in a `useEffect` keyed on the led-ladder branch) and either consume `railElRef` there or drop it.

#### IN-03: Duplicate SVG gradient id `slider-stepper-knob-cap` across rack-knob instances

**File:** `app/src/components/shared/SliderStepper.tsx:1460` (referenced at `:1504`)
**Issue:** Every rack-knob `SliderStepper` renders `<radialGradient id="slider-stepper-knob-cap">`. A rack row holds 2–4 knobs in one tree (the Paint-tab top rack renders four; `BrushResponsePanel` renders eight), so the DOM carries duplicate ids. The definitions are identical today, so `url(#slider-stepper-knob-cap)` resolves to the first node in document order and renders correctly — but duplicate ids are invalid DOM and become a rendering bug the moment the definitions differ per instance or the first instance unmounts.
**Fix:** Make the id per-instance (module counter or `useId`), or render the cap without a shared `defs` reference.

#### IN-04: Leftover empty `paint-tab-size-opacity` wrapper in the detached Paint tab

**File:** `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx:427-431`
**Issue:** The wrapper's only child (the Brush size `SliderStepper`) moved into the `leading` descriptors, so the detached tab now renders an empty `<div class="paint-tab-size-opacity" data-paint-tab-size-opacity style={... paddingBottom: 8px}>`. It survives as an 8 px spacer plus a stale marker — no test references the detached `data-paint-tab-size-opacity` (only the RightPanel copy is pinned in `panelSplitShell.test.tsx:245`).
**Fix:** Delete the empty div (express the 8 px gap via the section's own gap/margin if it is intentional), or leave a comment explaining the intentional spacer.

#### IN-05: Exported texture controls silently drop the Studio layout when `theme` is omitted

**File:** `app/src/components/physic-paint/view/PhysicsPaintTextureModal.tsx:303-308` (also `:349-352`, SliderStepper at `:317` and `:398`)
**Issue:** `TextureSizeControl` and `TextureRotationControl` previously always rendered the `studioBar` `SliderStepper`; the change replaces it with `theme={props.theme}` where `theme?: SliderTheme` is optional. A caller that omits `theme` now gets the legacy non-studio slider — the tests call both bare (`TextureSizeControl({ onBrushSizeChange })` at `PhysicsPaintTextureModal.test.ts:278`) and pass only because they inspect label/value props. Production is unaffected today because the modal's rack entries always pass a theme.
**Fix:** Default the prop (`theme = 'led-ladder'`) or make it required, matching `GlobalSlider`'s required `theme`.

---

_Reviewed: 2026-12-31T16:28:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
