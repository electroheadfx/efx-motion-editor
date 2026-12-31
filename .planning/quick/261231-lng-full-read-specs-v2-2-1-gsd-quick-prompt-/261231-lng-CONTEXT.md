# Quick Task 261231-lng: Quick 23 — Studio slider themes (LED ladder + Rack knob) - Context

**Gathered:** 2026-12-31
**Status:** Ready for planning

<domain>
## Task Boundary

Implement `SPECS/v2.2.1/GSD-QUICK-PROMPT-23-studio-slider-themes-led-ladder-and-rack-knob.md` exactly
(v2.2.1, UI only — no engine / payload / AQTL / probe change):

1. `SliderStepper` gains `theme?: 'led-ladder' | 'rack-knob'`; theme absent keeps every existing
   rendering byte-identical; both themes keep the commit law, test ids, aria, mixed, disabled,
   below, dualBand labels. LED ladder = label row + LED counter (editable value input, 46×18 dark
   plate, amber mono digits) + 22 px −/+ cells + segmented strip (trough #15171a,
   n = max(8, round(railWidth/8)) segments gap 2, lit #f5a623 last #ffd166, unlit #2a2e33,
   white 2 px caret at the value) with dualBand (blue #3289cc → brush, yellow #fbbf24 →
   brush+max, caret on the active band). Rack knob = 44 px dial (270° arc ring, amber value arc,
   7 ticks, cap, white needle) + − value + row + 9.5 px label, absolute angle-grab gesture
   (pure `knobFractionFromPointer` helper + test).
2. Top bar (`TopBarSlider` + inline Eraser strength) switches to `theme="led-ladder"`; Brush size
   dual band renders as the LED ladder dual; bar height 58 unchanged.
3. Paint tab lays each section's visible sliders in 4-up rack grids (pure `rackRows` chunking
   helper; 2–4 per row = rack-knob cells gap 6 with spacers; exactly 1 = full-width LED ladder
   row) — fixed top rack Brush size · Max size · Opacity · Grain, Dab group 4 + Opacity jitter
   LED row (disabled law kept), Paint & reservoir 4, Dry speed + Lift lone LED rows, Noise 2,
   Fibers 4, Relief 3, blender pair, watercolor groups, Water tool — generically through the
   visibility selectors; the detached Paint tab mirrors it.
4. Paint-tab Max size (pressure size) control: `SolidTuning.pressureSize` 0..500 step 1, label
   Max size, same `onSolidTuningChange/Commit` pair as the top bar, gated by `surfaceBrushContext`
   (8 Medium surface responses), testid `paint-tab-max-size`, right after Brush size.
5. Scope the studio CSS overrides (4487-4524) so legacy studioBar surfaces stay identical.
   No UI/CSS contract tests; tests for chunking, knob angle, themes, Max size gate;
   tsc + vitest run green.

**SPEC revision during this run (2026-12-31):** the SPEC file was updated in-session to add
**Intent 5 / §7 Studio modals → the same themes and the sidebar's chunk law** (and the decisions
below are now written into §1 and §5 of the SPEC). Scope additions:
- Stroke settings dialog: Geometry [Opacity (when present), X, Y, Scale] + [Scale X, Scale Y,
  Rotation]; Stack Position lone → LED ladder; Curve Vertex size lone → LED ladder; List none.
- Photo Reference dialog: Geometry Width · Height · Rotation (3); Compositing [Opacity, Hue,
  Saturation, Contrast] + [Exposure, Relief depth]; Blend mode select stays a select.
- Audio modal: Timing [Position, Offset, Trim in, Trim out] (4); Sound [Gain, Fade in, Fade out]
  (3) — each fade keeps its curve `<select>` in `below`.
- Textures sheet: [Brush size, Rotation] (2; Rotation optional → lone → LED ladder).
- Settings sheet: watercolor → BrushResponsePanel 8 multipliers → [4]+[4] with `→ effective`
  below; brush → MediumSettingsPanel Surface law [Film scale, Relief height, Shade lift, Cavity] +
  [Gloss → lone LED ladder row], Study sampler [Along stretch, Tip alpha low, Tip alpha high] (3),
  Paper terms [Paper depth → lone LED ladder row].
- Motion modal: Position channel fields chunk 4/row; Keys easing untouched; Wiggle channel rows
  chunk 4/row, each cell keeps its `Global` toggle under the dial.
- Play Script dialog: Motion wiggle 4 slim steppers → ONE rack-knob row of 4; Paint timing hero
  `Frames per cycle` and Reveal timing hero `Frames` → lone LED ladder rows with − / + cells
  visible; Cycle NumericStepper, Max/Infinity switches, Colorize `Mix` range input untouched;
  hero/slim classes stay on roots; dialog skin CSS 4590-4764 byte-identical.
- Modals' chrome (headers, accordions, RuleSectionHeaders, tabs, dialog shell) untouched;
  `studioBar` leaves these call sites (theme replaces it).

</domain>

<decisions>
## Implementation Decisions

### Top-rack wiring (user decision, 2026-12-31)
- **Descriptor list prop**: the right panel / detached modal build a small descriptor list for the
  leading cells (Brush size + new Max size — each descriptor carries label, value, min, max, step,
  ariaLabel, onChange, onCommit and its testid: `paint-tab-brush-size` / `paint-tab-max-size`;
  detached keeps `detached-tab-brush-size` / `detached-tab-max-size`) and pass it down as a prop
  (through `WatercolorModuleSection` into `AquarelleGlobalsPanel`).
- `AquarelleGlobalsPanel` appends its own Opacity + Grain descriptors and renders ONE rack via
  `rackRows`.
- Writers and testids stay where they are — the panel owns layout only, no second state.
- Detached Paint tab (`PhysicsPaintDetachedTabModal`) mirrors the same top rack: Brush size (+ Max
  size when the surface gate is on) as the top rack, panel rows chunked identically (it shares
  AquarelleGlobalsPanel).

### CSS scoping (user decision, 2026-12-31)
- **Distinct themed class names**: the themed branches render their own class names (e.g.
  `slider-stepper-themed-bar` / `-value` / `-label` / `-cell` — no `slider-stepper-bar`,
  `slider-stepper-bar-studio`, `slider-stepper-value`, `slider-stepper-label`,
  `slider-stepper-label-selectable`, `slider-stepper-label-active`, `slider-stepper-cell-studio` on
  any themed node), so the studio overrides (physicsPaintStudio.css 4487-4524) and the cell chrome
  (4563-4586) cannot match them.
- Those CSS blocks stay **byte-identical** (the `cssRuleBody` assertions at
  SliderStepper.test.tsx 484-488 / 629-636 stay green) and legacy studioBar surfaces stay
  pixel-identical.
- Themed styles = inline constants + NEW themed CSS rules only (hover #365ed6, pressed #f59e0b,
  disabled 0.45, label-button reset).
- All `data-testid`s unchanged (`slider-stepper-value`, `slider-stepper-minus|plus`,
  `slider-stepper-track`, `slider-stepper-label-primary|secondary`, `slider-stepper-label-active`,
  `slider-stepper-thumb-*`, etc.).

### Claude's Discretion
- Everything else in the SPEC's "The law (requirements)" section is the contract — implement it
  exactly (palette, geometry, formulas, call sites, gates, non-goals).
- Internal module names/helpers: `aquarelleParamRack.ts` (rackRows), the pure knob helper module
  (knobFractionFromPointer), themed style constants in SliderStepper.

</decisions>

<specifics>
## Specific Ideas

Design oracle = the pen.dev mock `SPECS/v2.2.1/LEDladder-Rackknob-UI-studio.pen`, inspected
2026-12-31 via pencil MCP (read-only). Extracted geometry confirming the spec:

**LED ladder dual (Proposal C — Brush size dual cell, rail 376 px):**
- n = max(8, round(376/8)) = 47 segments; segment w = (railWidth − 6 − gap·(n−1))/n =
  (376 − 6 − 2·46)/47 = 5.9149; x starts at 3, step w+2; y 7, height 8, radius 1.5.
- Ladder rail: trough x0 y4 w376 h14 fill #15171a radius 4 stroke #0c0d0e.
- Dual sample (Brush size 100, Max size 50 on the 512 px track): blue 9 lit (8 × #3289cc +
  last #5fb2ea), yellow 5 lit (4 × #fbbf24 + last #ffd166 at i=13), unlit #2a2e33 from i=14.
  round(100/512·47)=9, round(150/512·47)=14.
- Caret: x = clamp(3 + (railWidth−6)·fraction − 1, 2, railWidth−3) → 74.27 for 100/512; y 1.5,
  w 2, h 19, #ffffff, radius 1. Dual: caret on the ACTIVE band's fraction.
- Dual label row: "Brush size" #ffffff 11 600 + counter 46×18 #131519 r3 stroke #8a5f18
  (active) digits #ffb454 "100" 11 600; "Max size" #8f99a3 11 600 + counter stroke #2e343a
  digits "50".
- Cells: 22×22 #2b2e32, border 1 px #565b61, radius [4,0,0,4] minus / [0,4,4,0] plus,
  glyph 12 px #d3dae0.

**LED ladder single (sidebar row, rail 248 px):**
- n = max(8, round(248/8)) = 31 segments; w = (248−6−60)/31 = 5.8710.
- Label row: label #a8b1ba 11 600 left + counter 46×18 right; bar row: [− 22][rail][+ 22].
- Sample: Opacity jitter 100 → 31 lit (30 × #f5a623 + last #ffd166), caret x=244;
  Dry speed 30 → caret x=74.6 (3 + 242·0.3 − 1).
- Top bar single cell rail = 86 px → n = round(86/8) = 11 (mock: Blend 15 → 1 lit amber +
  last #ffd166? No — sample shows 2 lit: #f5a623 + #ffd166: round(15/100·11)=2, last #ffd166 at i=1;
  caret x=14 = 3+80·0.15−1=14). Caret clamps at 2 when fraction 0 (Feather noise 0 → x=2).

**Rack knob cell (mock):**
- Knob frame 44×44: arc track ellipse box 4..40 (36×36) #2c3036; arc value #f5a623 from 225°
  sweep 270°·fraction; 7 scale ticks path 44×44 stroke #6e757c; cap ellipse 8.5..35.5 (27×27)
  radial gradient #565d65@0 → #2e3338@0.55 → #1d2124@1, centre (0.38, 0.30), stroke #5c636a;
  needle path 44×44 stroke #f2f6fa from centre to r 12.5 at 225°−270°·fraction.
- Value row: h 16, gap 4: "−" glyph #7b8792 12 600; value #f2f5f8 12.5 600 (editable input);
  "+" glyph #7b8792 12 600.
- Label: 9.5 px 500 #9aa1aa, centred, may wrap 2 lines inside the cell.
- Unused slots in a 2/3-item row render invisible "Cell spacer" frames (mock: Noise row has 2
  spacers, Relief row has 1) — same as the spec's spacers.
- Sections in the mock (Column 1): top fixed row 4 (Brush size, Max size, Opacity, Grain);
  Dab brush (switch row, then Dabs/Spread/Size jitter/Rotation jitter knobs, then Opacity jitter
  LED row); Paint & reservoir 4 (Pigment, Blend, Edge blur, Edge blur falloff); Drying (Dry speed
  LED row); Noise 2 (Feather noise, Feather falloff + 2 spacers); Fibers 4; Relief 3 (Emboss,
  Edge thickness, Pressure thickness + 1 spacer).

**Facts already verified in the code (2026-12-31):**
- Only physicsPaintStudio.css 4487-4524 + 4563-4586 target the slider-stepper class names; all
  other SliderStepper styling is inline → distinct themed class names fully isolate the themes.
- AquarelleGlobalsPanel mounts via WatercolorModuleSection (RightPanel paint block passes
  TipOffsetRow + Brush size SliderStepper as children; detached modal passes its Brush size);
  AquarelleGlobalsPanel renders `props.children`, then Blend strength / Dilution / Ignore paint
  mask (blender), Opacity (edgeFade, invert), Grain (granulation, hidden for blender), the Dab
  brush group, then the visibility groups map.
- PhysicsPaintRightPanel props already carry `solidTuning`, `onSolidTuningChange`,
  `onSolidTuningCommit` (145-147); the detached modal's panel object exposes the same fields.
- `surfaceBrushContext` = `activeTool === 'brush' && selectedTipId !== null &&
  SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId)` (PhysicsPaintTopBar.tsx 518).

</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-23-studio-slider-themes-led-ladder-and-rack-knob.md` — the contract
  (law, anchors, acceptance, gates).
- `SPECS/v2.2.1/LEDladder-Rackknob-UI-studio.pen` — pen.dev visual oracle (read via pencil MCP
  only; never Read/Grep the encrypted .pen).
- Anchors in the spec: SliderStepper.tsx (props 65-156, pointer handlers 630-760, ± handlers
  585-627, dualBandReadout 827-900, dualBandLabel 906-925, value input 976-1033, studioBar render
  1042-1145, studio styles 291-395); sliderStepperBands.ts (colors 28, layout 80-93, grab 103-114,
  pointer value 126-146); physicsPaintStudio.css (overrides 4487-4524, cell 4563-4586, top bar
  441-538, panel rhythm 2043-2088, right column 428); PhysicsPaintTopBar.tsx (TopBarSlider 296-331,
  Eraser 645-661, surfaceBrushContext 518, dualBand props 696-711); PhysicsPaintRightPanel.tsx
  (props 145-147, destructure 270-272, Paint block 653-692); AquarelleGlobalsPanel.tsx (GlobalSlider
  115-153, fixed rows 600-647, Dab group 661-718, groups map 720-736); TipOffsetRow.tsx (spray
  Offset 64); PhysicsPaintDetachedTabModal.tsx (382-410); aquarelleParamVisibility.ts
  (visibleAquarelleParamGroups 437-449); bristles.ts (SOLID_PRESSURE_SIZE 50, MAX 500,
  SOLID_TUNING_BANDS.pressureSize 540, SURFACE_BRISTLE_RESPONSE_IDS 551); aquarelleRecordState.ts
  (aquarelleBrushSizeBand 396, aquarellePaintSizePx 1947, aquarellePaintCanonicalFromPx 1959).

</canonical_refs>
