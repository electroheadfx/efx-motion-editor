---
phase: 261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-
verified: 2026-12-31T16:33:40Z
status: human_needed
score: 8/8 must-haves verified
covered_files:
  - .planning/quick/261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-/261231-lng-PLAN.md
  - .planning/quick/261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-/261231-lng-SUMMARY.md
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
covered_digest: "v5:sha256:c521254575fe1bd6c87e254469a3761673769f80c4f493f5e4bec6cf221d95ce"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Top bar, Medium (Gouache) context — every slider is a LED ladder (label + amber LED counter, minus [segmented strip] plus); bar height 58 px unchanged"
    expected: "LED ladder anatomy on every top-bar slider; bar stays 58 px"
    why_human: "Visual look and layout height — live UAT is the UI authority (SPEC Acceptance row 1)"
  - test: "Top bar Brush size (dual) — blue segments 0 → Brush size, yellow segments → Brush size + Max size; white caret on the active band; two counters, the active one amber-bordered; click a label to switch band"
    expected: "Dual LED ladder renders blue/yellow and the caret follows the active band; label click switches band (row 2)"
    why_human: "Visual palette/geometry and interactive band switching cannot be seen by grep"
  - test: "Top bar drag / − + / type — drag the strip = absolute as today (one commit at release, one undo); − / + press-repeat; click the counter, type a value, Enter commits, Esc cancels"
    expected: "Drag is absolute with one undo per gesture; press-repeat works; typed value commits on Enter and cancels on Esc (row 3)"
    why_human: "Pointer feel and undo behaviour in the running app"
  - test: "Paint tab, Medium (Gouache) — top row: Brush size · Max size · Opacity · Grain (4 knobs); Dab brush: Dabs · Spread · Size jitter · Rotation jitter, then Opacity jitter as a full-width LED ladder row (greyed, switch off); Paint & reservoir: Pigment · Blend · Edge blur · Edge blur falloff; Drying: Dry speed LED ladder row; Noise: Feather noise · Feather falloff; Fibers: 4 knobs; Relief: Emboss · Edge thickness · Pressure thickness"
    expected: "The rack grid matches the spec layout section by section (row 4)"
    why_human: "Visual grid layout in the live Paint tab"
  - test: "Paint tab Max size knob — 0..500 px, the same value as the top-bar Max size band — editing either moves the other (one document field, one undo per gesture)"
    expected: "Editing the Paint-tab Max size knob moves the top-bar band and vice versa; one undo per gesture (row 5)"
    why_human: "Cross-control live sync and undo behaviour"
  - test: "Paint tab with Pen 1B / Watercolor response — no Max size knob (surface gate); the rest of the tab unchanged"
    expected: "Max size knob absent for Pen 1B and Watercolor responses (row 6)"
    why_human: "Live tool-context switching"
  - test: "Knob drag (pen, mouse, trackpad) — press the dial = the value jumps to the pointer angle and follows while dragging; the bottom dead sector snaps to the nearest end; ± step; click the value to type; needle and amber arc follow"
    expected: "Absolute angle grab works with pen/mouse/trackpad; dead sector snaps; needle and arc follow the value (row 7)"
    why_human: "Physical gesture feel cannot be verified programmatically"
  - test: "Long labels — 'Pressure thickness', 'Edge blur falloff', 'Edge thickness' wrap to two centred lines inside the 68 px cell"
    expected: "Those labels wrap to two centred lines inside the cell (row 8)"
    why_human: "Text wrapping and centring is visual"
  - test: "Disabled Dab rows — knob cells and the lone LED ladder row grey identically; clicking does nothing"
    expected: "Uniform greyed disabled look; clicks no-op (row 9)"
    why_human: "Visual disabled styling and no-op click behaviour"
  - test: "Other contexts — Watercolor medium (Flow · Bleed · Edges = 3 knobs…), Water tool, Blender (Blend strength · Dilution knobs + Ignore paint mask switch), Eraser (Lift = LED ladder row) follow the same chunk law"
    expected: "Every context follows the same chunk law (row 10)"
    why_human: "Live context-by-context visual check"
  - test: "Detached Paint tab — same themes and grid as the sidebar"
    expected: "Detached tab mirrors the sidebar themes/grid (row 11)"
    why_human: "Detached-window live visual check"
  - test: "Other studioBar surfaces (Render tab, Auto-color panels, Track / Onion / Motion sidebar tabs, PaperPicker) — unchanged legacy look, byte-identical"
    expected: "Legacy surfaces look unchanged (row 12)"
    why_human: "Visual regression check on surfaces that must not change"
  - test: "Stroke settings dialog — Geometry tab: rack rows Opacity · X · Y · Scale, then Scale X · Scale Y · Rotation; Stack tab Position and Curve tab Vertex size = LED ladder rows"
    expected: "Rack rows and LED ladder rows as listed (row 13)"
    why_human: "Live modal visual check"
  - test: "Photo Reference dialog — Geometry: Width · Height · Rotation (3 knobs); Compositing: Opacity · Hue · Saturation · Contrast, then Exposure · Relief depth"
    expected: "Geometry 3 knobs; Compositing [4] + [2] (row 14)"
    why_human: "Live modal visual check"
  - test: "Audio modal — Timing: Position · Offset · Trim in · Trim out (4 knobs); Sound: Gain · Fade in · Fade out (3 knobs) — the fade curve selects stay under their cells"
    expected: "Timing [4]; Sound [3] with curve selects under the cells (row 15)"
    why_human: "Live modal visual check"
  - test: "Textures sheet · Settings sheet — Textures: Brush size · Rotation (2 knobs); Settings (brush): Surface law 4 knobs + Gloss LED ladder row, Study sampler 3 knobs, Paper terms = Paper depth LED ladder row; Settings (watercolor): 8 multipliers in 2 rows of 4"
    expected: "Textures [2]; Settings brush [4]+[Gloss LED] / [3] / [Paper depth LED]; watercolor [4]+[4] (row 16)"
    why_human: "Live modal visual check"
  - test: "Motion modal — Position channels chunk 4 per row; Wiggle channels chunk 4 per row, each keeping its Global toggle under the dial"
    expected: "Channels chunk 4 per row; Global toggle under each wiggle dial (row 17)"
    why_human: "Live modal visual check"
  - test: "Play Script dialog — Motion wiggle: Deformation · Position · Rotation · Scale — 4 rack knobs in one row; Timing: Frames per cycle (Paint) and Frames (Reveal) are LED ladder rows with − / + cells; the Cycle NumericStepper, the Max / Infinity switches and the Colorize Mix range input unchanged"
    expected: "One rack-knob row of 4; timing heroes as LED ladder rows with − / + cells; untouched controls stay as-is (row 18)"
    why_human: "Live dialog visual check"
---

# Phase 261231-lng: Quick 23 — Studio slider themes (LED ladder + rack knob) Verification Report

**Phase Goal:** Quick 23 — Studio slider themes: (1) SliderStepper gains `theme?: 'led-ladder' | 'rack-knob'` (theme absent byte-identical; LED ladder single+dual with editable counter, −/+ 22 px cells, segmented strip, white caret); (2) top bar → LED ladder (TopBarSlider + inline Eraser strength), Brush size dual band as LED ladder dual, bar height 58 unchanged; (3) Paint tab + detached Paint tab → 4-up rack grids via pure `rackRows` (2–4 per row = rack-knob cells gap 6 with spacers; exactly 1 = full-width LED ladder row) through the visibility selectors, fixed top rack Brush size · Max size · Opacity · Grain; (4) Paint tab Max size (pressureSize) control: SolidTuning.pressureSize 0..500 step 1, same onSolidTuningChange/Commit pair, gated by surfaceBrushContext, testid paint-tab-max-size, right after Brush size; (5) Studio modals (Stroke settings, Photo Reference, Audio, Textures, Settings, Motion, Play Script) follow the same themes + chunk law. UI only — no engine/payload/AQTL/probe change.
**Verified:** 2026-12-31T16:33:40Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | lng-01 — `SliderStepper` gains `theme?: 'led-ladder' \| 'rack-knob'`; theme absent renders today's tree; themed nodes use only `slider-stepper-themed*` tokens; legacy CSS blocks byte-identical; new themed CSS appended at EOF only | ✓ VERIFIED | `SliderStepper.tsx` `SliderTheme` export l.67, `theme?: SliderTheme` prop l.150-158; themed style constants l.448-599; root keeps `slider-stepper` + data-testid (rootClass l.1053); legacy return l.1535-1662 unchanged except extracting `valueInput('legacy')` helper; existing cssRuleBody pins `SliderStepper.test.tsx` 484-488 / 629-636 intact (test file has 0 deletions); themed-class contract test at `SliderStepper.test.tsx` ~2069 with LEGACY_TOKENS list; `physicsPaintStudio.css` 4487-4524 / 4563-4586 / 4590-4764 sha256 identical to base 9ac6ff0b8 (checked); +10 appended lines at 11344-11353 (hover #365ed6, active #f59e0b, disabled .45, knob-step reset, label-button reset) |
| 2   | lng-02 — led-ladder renders the label row (value plate 46×18 #131519 / #2e343a / #ffb454) + 22 px bar row [− 22×22][segmented strip][+ 22×22]; trough #15171a; n = max(8, round(railWidth/8)) segments gap 2; lit #f5a623 last #ffd166, unlit #2a2e33; white 2 px caret at value; dual blue #3289cc/#5fb2ea → yellow #fbbf24/#ffd166, caret on active band; mixed neutralizes; out-of-range pins; rail measured through trailing hooks after `dragBand` | ✓ VERIFIED | Branch `SliderStepper.tsx` l.1324-1422: segmentCount/segmentWidth/litCount/blueCount/yellowEnd/caretLeft formulas present with the spec constants; `dualBandReadout`/`dualBandLabel` themed variants l.1069/1156; trailing hooks l.693-716 (ref callback measures rail; guarded ResizeObserver) + cleanup effect l.742-746; tests at `SliderStepper.test.tsx` 1639+ (measured 248 px → 31 segments, caret 244 px; dual colors/caret/labels/counters; mixed neutral; out-of-range pin) all pass |
| 3   | lng-03 — rack-knob renders the 44×44 dial (arc ring #2c3036, amber value arc 225° by 270°×fraction, 7 ticks #6e757c, radial cap #565d65→#2e3338→#1d2124, needle #f2f6fa 2.2 to r 12.5) + − value + row (h 16, gap 4) + 9.5/500 #9aa1aa wrapping label; absolute angle grab via `knobFractionFromPointer` (225°→0, −45°→1, 90°→0.5, dead sector snaps, 270° tie→0, hypot<6→null); pointer capture + coalescing + one onCommit at release; ± reuse press/repeat/commit; dual gate = `studioBar \|\| theme === 'led-ladder'` | ✓ VERIFIED | Branch l.1428-1533 (dialPoint/arcPath/valueAngle/ticks/cap/needle/knob-row/label constants match spec); `sliderStepperKnob.ts` 11-17 implements the angle math; `knobValueFromPointer` l.866-873 feeds `clampToStep`; `handleKnobPointerDown/Move` l.984-998 (setPointerCapture, startCoalescing, pointerup → shared `handleTrackPointerUp`); dual gate l.728; behavioural test (`SliderStepper.test.tsx` ~2000) passes: pointerdown (22,6) → onChange 50, move (38,22) → 83, up → exactly one onCommit 83; centre no emit; disabled no emit; dualBand ignored; `sliderStepperKnob.test.ts` (39 lines) passes |
| 4   | lng-04 — `TopBarSlider` renders `SliderStepper theme="led-ladder"` (studioBar leaves the call site); inline Eraser strength (l.650) switches the same way; dualBand props unchanged (still wired); 58 px bar height / top-bar CSS untouched; source pins stay; test proves theme + dual wired | ✓ VERIFIED | `PhysicsPaintTopBar.tsx` l.316 and l.650 both `theme="led-ladder"` (0 `studioBar` left in TopBarSlider path); dualBand props l.696-706 intact (`secondaryLabel: 'Max size'`); `surfaceBrushContext` l.518 untouched; TopBar test (67 tests) asserts `theme === 'led-ladder'`, dual forwarded, Eraser strength led-ladder, 2 theme hits in source — passes |
| 5   | lng-05 — pure `aquarelleParamRack.ts` exports `rackRows` (chunk 4), `rackRowTheme` (1 → led-ladder else rack-knob), `rackSpacerCount` (4−len), `RackDescriptor`, `surfaceBrushContextFor`; Paint tab lays every visible section through it: fixed top rack Brush size + Max size + Opacity + Grain from `leading` descriptor list + panel's own descriptors rendered as ONE rack; Dab group 5 = [4] + [1] Opacity jitter LED ladder (disabled law kept); blender pair [2] (Ignore paint mask stays a switch row); every visibility group chunked independently; 2..4 = rack-knob cells gap 6 with spacers; 1 = full-width LED ladder row; row wrappers keep `physics-paint-option-row aquarelle-param-row`; detached tab mirrors with detached-tab ids; TipOffsetRow spray Offset → led-ladder | ✓ VERIFIED | `aquarelleParamRack.ts` (42 lines) exports all five; `aquarelleParamRack.test.ts` asserts 5→[4,1], 8→[4,4], 4/3/2/1/[], themes, spacers, surface gate — passes; `AquarelleGlobalsPanel.tsx`: CELL_STYLE `flex 1 1 0, minWidth 0`, RACK_ROW_STYLE gap 6, SPACER_STYLE; `chunkRowSpecs = rackRows`; `renderSliderChunk` (lone → `GlobalSlider theme="led-ladder"`, 2..4 → aquarelle-param-cell children + `rackSpacerCount` spacers `aria-hidden`); `topDescriptors = [...(props.leading ?? []), Opacity (id aquarelle-global-opacity, value GLOBAL_MAX+GLOBAL_MIN−params.edgeFade, writers onGlobalChange/Commit('edgeFade')), Grain (id aquarelle-global-grain, activeTool !== 'blender')]`; `blenderFixedRows`, `dabRows` 5, per-group chunking; `WatercolorModuleSection` passes `leading`; `PhysicsPaintRightPanel` builds leading brush-size + max-size descriptors (SliderStepper import removed); `TipOffsetRow` spray Offset `theme="led-ladder"`; `PhysicsPaintDetachedTabModal` leading `detached-tab-brush-size` + conditional `detached-tab-max-size`; tests: `AquarelleGlobalsPanel.test.ts` (81) asserts 4 top rack-knobs, 3-item rack + 1 spacer, per-group chunking, lone LED rows (Dry speed / Lift / Opacity jitter / Grain); `PhysicsPaintRightPanel.test.ts` (47) — all pass |
| 6   | lng-06 — Paint tab Max size control: descriptor `paint-tab-max-size` (label/ariaLabel 'Max size'), value `solidTuning?.pressureSize ?? DEFAULT_SOLID_TUNING.pressureSize`, band `SOLID_TUNING_BANDS.pressureSize` (0..500, step 1, precision 0), writers `onSolidTuningChange?.({ pressureSize: value })` / `onSolidTuningCommit?.({ pressureSize: value })`, gated by `surfaceBrushContextFor(activeTool, selectedTipId)` (8 SURFACE_BRISTLE_RESPONSE_IDS; Pen 1B / watercolor / water / blender / lift absent), placed right after Brush size; unit test present/absent | ✓ VERIFIED | `PhysicsPaintRightPanel.tsx` leading descriptor: id `paint-tab-max-size`, label/ariaLabel 'Max size', value `(solidTuning ?? DEFAULT_SOLID_TUNING).pressureSize`, min/max/step/precision from `SOLID_TUNING_BANDS.pressureSize` (`bristles.ts` l.540: `{min:0, max: SOLID_PRESSURE_SIZE_MAX(500), step:1, precision:0}`), `onChange onSolidTuningChange?.({pressureSize:v})`, `onCommit onSolidTuningCommit?.({pressureSize:v})`, spread only when `surfaceBrushContextFor(aquarelleActiveTool.value, aquarelleSelectedTipId.value)`; test asserts order (brush size before max size), label/ariaLabel, value 77, min 0 max 500 step 1, theme rack-knob, writers called `{pressureSize:140}` / `{pressureSize:160}`, absent for Pen 1B and watercolor tool — passes |
| 7   | lng-07 — Studio modals take the same themes + chunk law via rackRows: Stroke settings Geometry [Opacity?, X, Y, Scale] + [Scale X, Scale Y, Rotation], Stack Position and Curve Vertex size lone LED ladder rows; Photo Reference Geometry 3 + Compositing [4]+[2], blend select intact; Audio Timing [4] + Sound [3] with fade curve selects in `below`; Textures [2] (Brush size alone → LED ladder); BrushResponsePanel 8 → [4]+[4] with `→ effective` below; MediumSettingsPanel Surface law [4]+[1 Gloss LED], Study sampler [3], Paper terms [1 Paper depth LED]; Motion Position and Wiggle chunk 4 per row, Global toggle under its wiggle dial, Keys untouched; Play Script Motion wiggle 4 slim steppers → ONE rack-knob row of 4, Paint/Reveal timing heroes lone → LED ladder rows, Cycle NumericStepper / Max+Infinity / Colorize Mix untouched, hero/slim classes stay on roots, dialog skin CSS 4590-4764 byte-identical; studioBar leaves these call sites | ✓ VERIFIED | `grep studioBar` in the 8 modal files → 0 matches; `PhysicsPaintStrokeSettingsDialog.tsx` `renderStrokeSettingsRackRows` l.436-466 (rackRows/rackRowTheme/rackSpacerCount, row class `physics-paint-stroke-settings-rack-row`), geometry order opacity?, x, y, scale, scale-x, scale-y, rotation; Stack Position l.2050 `theme="led-ladder"`; AnchorWidthControl 'Vertex size' l.2156 `theme="led-ladder"`; `PhysicsPaintPhotoReferenceDialog.tsx` `renderPhotoRackRows` l.84, width/height/rotation l.298, compositing opacity/hue/saturation/contrast/exposure/relief l.363, blend-mode select intact; `PhysicsPaintAudioModalView.tsx` `renderAudioRackRows` l.147, timing l.512-581, sound l.645-698 with curve selects in `below` l.681/711; `PhysicsPaintTextureModal.tsx` `renderTextureRackRows` l.267, entries size + conditional rotation l.692-706; `BrushResponsePanel.tsx` 8 MULTIPLIER_FIELDS → rackRows [4,4], `MultiplierSlider` cell prop, `→ effective` below; `MediumSettingsPanel.tsx` SECTIONS 5→[4]+Gloss lone, Study sampler 3, Paper terms 1; `PhysicsPaintRailMotionModal.tsx` `renderRailMotionRackRows` l.125, fieldEntries l.376, wiggleEntries l.407 keeping `data-motion-wiggle-global` under dial; `PhysicsPaintPlayScriptCards.tsx` motion rack row (4 `aquarelle-param-cell` children `theme="rack-knob"` keeping `physics-paint-play-script-slim-stepper`), PaintTimingCard `physics-play-script-count` and RevealTimingCard `physics-play-script-reveal-count` `theme="led-ladder"` keeping hero class; Cycle NumericStepper/Max+Infinity/Colorize Mix untouched; dialog skin CSS 4590-4764 sha256-identical to base; modal tests (Stroke 87, PhotoRef 87, Audio 31, Texture 28, BrushResponse 11, MediumSettings launcher, RailMotion 31, PlayScript 125, settings modal 12) pass |
| 8   | Gates — `tsc --noEmit` clean; vitest run green (never watch); named unit tests exist per SPEC Gates; no UI/CSS contract tests added; no new dependency; no engine/payload/AQTL/probe change | ✓ VERIFIED | Ran `pnpm --dir app exec tsc --noEmit` → exit 0; ran the 17 linked suites (incl. the new `SliderStepper.test.tsx.test.ts` / `MediumSettingsPanel.test.tsx.test.ts` launchers) → 17 files, 1029 tests passed, exit 0; named tests found in the suites (rackRows chunking, knobFractionFromPointer, theme renders led-ladder single+dual / rack-knob / legacy, Max size gate, top rack order, lone-row theme, modal chunking, Play Script wiggle [4] + timing heroes, TopBarSlider theme); full-suite 3 failing files (10 failing tests) confirmed pre-existing and untouched by this quick (none of their source/test files are in the diff; isolated run of the 3 → 10 failed | 65 passed); `git diff --name-only 9ac6ff0b8..HEAD` lists only the 34 app/src files + planning docs — `packages/efx-watercolor` untouched, no package.json change, no probe file touched |

**Score:** 8/8 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/shared/SliderStepper.tsx` | theme prop, led-ladder + rack-knob branches, legacy untouched | ✓ VERIFIED | 1662 lines (+675); all three branches present and wired |
| `app/src/components/shared/sliderStepperKnob.ts` | pure `knobFractionFromPointer` | ✓ VERIFIED | 17 lines; import + call verified (key link 1) |
| `app/src/components/shared/sliderStepperKnob.test.ts` | angle tests | ✓ VERIFIED | 39 lines; passes |
| `app/src/components/shared/SliderStepper.test.tsx` | theme suites (+529, 0 deletions) | ✓ VERIFIED | led-ladder / rack-knob behavioural / themed-class contract suites pass |
| `app/src/components/physic-paint/view/aquarelleParamRack.ts` | rackRows / rackRowTheme / rackSpacerCount / RackDescriptor / surfaceBrushContextFor | ✓ VERIFIED | 42 lines; consumed by panel + all modals |
| `app/src/components/physic-paint/view/aquarelleParamRack.test.ts` | chunking + gate tests | ✓ VERIFIED | passes |
| `app/src/components/physic-paint/physicsPaintStudio.css` | +10 appended themed rules, anchors untouched | ✓ VERIFIED | 11344-11353 appended; 4487-4524/4563-4586/4590-4764 byte-identical |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | theme="led-ladder" ×2, dual wired | ✓ VERIFIED | l.316, l.650; dualBand 696-706 untouched |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` | theme + dual assertions | ✓ VERIFIED | 67 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | leading descriptor list (brush size + max size) | ✓ VERIFIED | SliderStepper import removed; descriptors wired to existing writers |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts` | max-size gate/order/band/writers | ✓ VERIFIED | 47 tests pass |
| `app/src/components/physic-paint/view/WatercolorModuleSection.tsx` | `leading` prop pass-through | ✓ VERIFIED | forwards `leading?: RackDescriptor[]` |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | rack rendering of top rack, dab, blender pair, all groups | ✓ VERIFIED | chunkRowSpecs/renderSliderChunk/renderDescriptorRow; Ignore paint mask stays a switch row |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | rack shape assertions | ✓ VERIFIED | 81 tests pass |
| `app/src/components/physic-paint/view/TipOffsetRow.tsx` | spray Offset → led-ladder | ✓ VERIFIED | `theme="led-ladder"` on the spray Offset slider |
| `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx` | detached top rack mirror | ✓ VERIFIED | `detached-tab-brush-size` + `detached-tab-max-size` descriptors; old studioBar removed (leftover empty wrapper IN-04, info) |
| `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` | rack rows + led-ladder rows | ✓ VERIFIED | renderStrokeSettingsRackRows; stack/vertex led-ladder |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | rack rows | ✓ VERIFIED | renderPhotoRackRows; geometry 3, compositing [4]+[2] |
| `app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx` | rack rows with below selects | ✓ VERIFIED | renderAudioRackRows; timing [4], sound [3] |
| `app/src/components/physic-paint/view/PhysicsPaintTextureModal.tsx` | rack rows | ✓ VERIFIED | renderTextureRackRows; size (+rotation); optional theme prop IN-05 (info) |
| `app/src/components/physic-paint/view/BrushResponsePanel.tsx` | 8 → [4]+[4] | ✓ VERIFIED | MultiplierSlider cell; 11 tests pass |
| `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` | SECTIONS chunked | ✓ VERIFIED | Surface law [4]+Gloss LED, Study sampler [3], Paper terms [1] |
| `app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx` | Position + Wiggle chunked | ✓ VERIFIED | renderRailMotionRackRows; Global toggle kept under wiggle dial |
| `app/src/components/physic-paint/view/PhysicsPaintPlayScriptCards.tsx` | wiggle rack row + timing hero led-ladder | ✓ VERIFIED | 4-cell rack row keeping slim class; hero counts led-ladder; others untouched |
| `.planning/quick/261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-/261231-lng-SUMMARY.md` | execution summary | ✓ VERIFIED | present; claims independently re-checked |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `app/src/components/shared/SliderStepper.tsx` | `app/src/components/shared/sliderStepperKnob.ts` | `knobFractionFromPointer` import → `knobValueFromPointer` → rack-knob pointer handlers | WIRED | import present; `knobValueFromPointer` l.866-873 calls it; used by `handleKnobPointerDown/Move` l.984-998 |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | `leading` RackDescriptor[] prop via `WatercolorModuleSection` → top rack via rackRows | WIRED | RightPanel builds `leading`; WatercolorModuleSection forwards; panel spreads `props.leading` into `topDescriptors` → renderDescriptorRow → SliderStepper |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | `app/src/components/physic-paint/view/aquarelleParamRack.ts` | `RackDescriptor` + `surfaceBrushContextFor` gating `paint-tab-max-size` | WIRED | import present; descriptor spread guarded by `surfaceBrushContextFor(aquarelleActiveTool.value, aquarelleSelectedTipId.value)`; `onSolidTuningChange/Commit` writers |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | `app/src/components/physic-paint/view/aquarelleParamRack.ts` | `rackRows` / `rackRowTheme` / `rackSpacerCount` on top rack, dab group, blender pair, every visibility group | WIRED | `chunkRowSpecs = rackRows(...)`; renderSliderChunk uses `rackRowTheme` + `rackSpacerCount` |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | `app/src/components/shared/SliderStepper.tsx` | `TopBarSlider` + inline Eraser strength pass `theme="led-ladder"` (dualBand still wired) | WIRED | l.316 and l.650 `theme="led-ladder"`; dualBand l.696-706 untouched; test pins both |
| `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` | `app/src/components/physic-paint/view/aquarelleParamRack.ts` | `rackRows` over each modal section's visible sliders | WIRED | `renderStrokeSettingsRackRows` l.436-466; same helper used by Photo Reference, Audio, Textures, BrushResponsePanel, MediumSettingsPanel, Motion, Play Script (grep confirmed imports in all) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintRightPanel.tsx` `paint-tab-max-size` descriptor | `value: (solidTuning ?? DEFAULT_SOLID_TUNING).pressureSize` | `props.solidTuning` (document field shared with the top-bar band) + `DEFAULT_SOLID_TUNING` | Yes — same field and writers as the top bar (`onSolidTuningChange/Commit`), not a static return | ✓ FLOWING |
| `AquarelleGlobalsPanel.tsx` Opacity descriptor | `GLOBAL_MAX + GLOBAL_MIN − params.edgeFade` | aquarelle params signal; writers `onGlobalChange/Commit('edgeFade')` | Yes — invert reproduces the old `GlobalSlider invert` path | ✓ FLOWING |
| `SliderStepper.tsx` led-ladder / rack-knob branches | `shownFraction` from value/dualBand props | live props from callers; drag/knob handlers emit through `emitTrackValue` | Yes — no static fallback | ✓ FLOWING |
| Modal rack rows | section entries built from live props/state per modal | same params/props as before the change; only layout changed | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Typecheck clean | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Linked suites (17 files incl. new launchers) | `pnpm --dir app exec vitest run <17 files>` | 17 files, 1029 tests passed, exit 0 | ✓ PASS |
| Rack-knob pointer gesture (down → move → up = one commit) | inside the SliderStepper suite (behavioural test) | onChange 50, onChange 83, one onCommit 83; centre/disabled no-op | ✓ PASS |
| CSS anchors byte-identical | `git show 9ac6ff0b8:app/src/components/physic-paint/physicsPaintStudio.css` line slices vs HEAD sha256 | 4487-4524 `4c0718…`, 4563-4586 `e9af51…`, 4590-4764 `baf0d4…` identical | ✓ PASS |
| No `studioBar` left in modal call sites | `grep -n "studioBar" <8 modal files>` | 0 matches | ✓ PASS |
| Pre-existing full-suite failures isolated | `vitest run` on the 3 failing files | 10 failed \| 65 passed — same failures, sources untouched by this quick (not in diff) | ✓ PASS (pre-existing, out of scope) |
| Debt markers in changed files | `git diff 9ac6ff0b8..HEAD -- app/src \| xargs grep -nE "TBD\|FIXME\|XXX"` | no matches | ✓ PASS |

### Probe Execution

N/A — no probes declared or implicated; UI-only change, `packages/efx-watercolor` untouched.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| lng-01 | PLAN | SliderStepper `theme` prop, legacy untouched, themed class namespace, CSS append-only | ✓ SATISFIED | Truth 1 |
| lng-02 | PLAN | LED ladder theme (single + dual) | ✓ SATISFIED | Truth 2 |
| lng-03 | PLAN | Rack knob theme + angle-grab helper | ✓ SATISFIED | Truth 3 |
| lng-04 | PLAN | Top bar LED ladder | ✓ SATISFIED | Truth 4 |
| lng-05 | PLAN | Paint tab rack grids + descriptor top rack + detached mirror | ✓ SATISFIED | Truth 5 |
| lng-06 | PLAN | Paint tab Max size control | ✓ SATISFIED | Truth 6 |
| lng-07 | PLAN | Studio modals themes + chunk law | ✓ SATISFIED | Truth 7 |

No orphaned requirements: all 7 IDs declared in PLAN `requirements` (quick task, no separate REQUIREMENTS.md mapping).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `physicsPaintStudio.css` | 4060, 8600 | Orphaned CSS rules (`.physics-paint-play-script-motion-grid`, `.physics-paint-audio-pair` match no element) — review IN-01 | ℹ️ Info | Dead CSS only; no rendering impact |
| `SliderStepper.tsx` | 693-716 | Dead `railElRef`; `assignRail` ref callback recreated per render (ResizeObserver teardown/recreate, no loop — signal setter equality-guarded) — review IN-02 | ℹ️ Info | Minor churn; no functional or loop risk |
| `SliderStepper.tsx` | 1460, 1504 | Duplicate SVG gradient id `slider-stepper-knob-cap` across rack-knob instances — review IN-03 | ℹ️ Info | Ids identical today; resolves to first node; would bite only if definitions diverge |
| `PhysicsPaintDetachedTabModal.tsx` | 427-431 | Leftover empty `paint-tab-size-opacity` wrapper (8 px spacer + stale marker) — review IN-04 | ℹ️ Info | Cosmetic; no test pins the detached copy |
| `PhysicsPaintTextureModal.tsx` | 303-308, 349-352 | Optional `theme?: SliderTheme` with no default on exported texture controls — review IN-05 | ℹ️ Info | Production always passes a theme; bare test calls pass |

No debt markers (TBD/FIXME/XXX), no debug artifacts, no secrets, no commented-out code in changed hunks. The 5 items above are info-level quality notes from `261231-lng-REVIEW.md`, independently re-checked and non-blocking.

### Human Verification Required

Live UAT (visual look, drag feel, disabled greying, label wrapping) — 18 items from the SPEC Acceptance table. The UI look and gesture feel cannot be verified programmatically (SPEC: "No UI/CSS contract tests — the look and the gesture feel are live UAT").

1. **Top bar LED ladder** — in Medium (Gouache) context, every top-bar slider is a LED ladder (label + amber LED counter, − [segmented strip] +); bar height stays 58 px. (row 1)
2. **Top bar Brush size dual** — blue segments 0 → Brush size, yellow segments → Brush size + Max size; white caret on the active band; two counters, the active one amber-bordered; click a label to switch band. (row 2)
3. **Top bar drag / − + / type** — drag = absolute with one commit at release and one undo; − / + press-repeat; click the counter, type a value, Enter commits, Esc cancels. (row 3)
4. **Paint tab, Medium (Gouache)** — top row 4 knobs: Brush size · Max size · Opacity · Grain; Dab brush: Dabs · Spread · Size jitter · Rotation jitter, then Opacity jitter as a full-width LED ladder row (greyed, switch off); Paint & reservoir 4; Drying: Dry speed LED ladder row; Noise 2; Fibers 4; Relief 3. (row 4)
5. **Paint tab Max size knob** — 0..500 px, same value as the top-bar Max size band — editing either moves the other (one document field, one undo per gesture). (row 5)
6. **Paint tab with Pen 1B / Watercolor response** — no Max size knob (surface gate); rest of the tab unchanged. (row 6)
7. **Knob drag (pen, mouse, trackpad)** — press the dial = value jumps to the pointer angle and follows while dragging; bottom dead sector snaps to the nearest end; ± step; click the value to type; needle and amber arc follow. (row 7)
8. **Long labels** — "Pressure thickness", "Edge blur falloff", "Edge thickness" wrap to two centred lines inside the 68 px cell. (row 8)
9. **Disabled Dab rows** — knob cells and the lone LED ladder row grey identically; clicking does nothing. (row 9)
10. **Other contexts** — Watercolor medium (Flow · Bleed · Edges = 3 knobs…), Water tool, Blender (Blend strength · Dilution knobs + Ignore paint mask switch), Eraser (Lift = LED ladder row) follow the same chunk law. (row 10)
11. **Detached Paint tab** — same themes and grid as the sidebar. (row 11)
12. **Other studioBar surfaces** (Render tab, Auto-color panels, Track / Onion / Motion sidebar tabs, PaperPicker) — unchanged legacy look. (row 12)
13. **Stroke settings dialog** — Geometry tab: rack rows Opacity · X · Y · Scale, then Scale X · Scale Y · Rotation; Stack tab Position and Curve tab Vertex size = LED ladder rows. (row 13)
14. **Photo Reference dialog** — Geometry: Width · Height · Rotation (3 knobs); Compositing: Opacity · Hue · Saturation · Contrast, then Exposure · Relief depth. (row 14)
15. **Audio modal** — Timing: Position · Offset · Trim in · Trim out (4 knobs); Sound: Gain · Fade in · Fade out (3 knobs) — the fade curve selects stay under their cells. (row 15)
16. **Textures sheet · Settings sheet** — Textures: Brush size · Rotation (2 knobs); Settings (brush): Surface law 4 knobs + Gloss LED ladder row, Study sampler 3 knobs, Paper terms = Paper depth LED ladder row; Settings (watercolor): 8 multipliers in 2 rows of 4. (row 16)
17. **Motion modal** — Position channels chunk 4 per row; Wiggle channels chunk 4 per row, each keeping its Global toggle under the dial. (row 17)
18. **Play Script dialog** — Motion wiggle: Deformation · Position · Rotation · Scale — 4 rack knobs in one row; Timing: `Frames per cycle` (Paint) and `Frames` (Reveal) are LED ladder rows with − / + cells; the Cycle NumericStepper, the Max / Infinity switches and the Colorize `Mix` range input unchanged. (row 18)

### Gaps Summary

No gaps. All 8 must-have truths (lng-01..lng-07 + Gates) are VERIFIED against the codebase; all 25 artifacts exist, are substantive and wired; all 6 key links are WIRED; the CSS anchors are byte-identical; gates pass (tsc exit 0; 17 linked suites / 1029 tests pass; the 3 full-suite failing files are pre-existing and untouched). Status is `human_needed` solely because the visual look and gesture feel of the themes are live-UAT-only (18 acceptance rows pending).

---

_Verified: 2026-12-31T16:33:40Z_
_Verifier: Claude (gsd-verifier)_
