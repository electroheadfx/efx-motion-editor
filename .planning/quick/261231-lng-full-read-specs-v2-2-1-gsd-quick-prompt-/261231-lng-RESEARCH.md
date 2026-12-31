# Quick Task 261231-lng: Studio slider themes (LED ladder + Rack knob) - Research

**Researched:** 2026-12-31
**Domain:** Preact UI — shared `SliderStepper` control themes + Paint tab rack layout (Studio paint, v2.2.1, UI only)
**Confidence:** HIGH — every SPEC anchor was re-read against the working tree at HEAD `9ac6ff0b8` (one docs commit after the SPEC's `ee21e12d0`; all line anchors still match)
**Contract:** `SPECS/v2.2.1/GSD-QUICK-PROMPT-23-studio-slider-themes-led-ladder-and-rack-knob.md` (the SPEC is the law; the `.pen` mock is the visual oracle only)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Top-rack wiring (user decision, 2026-12-31)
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

#### CSS scoping (user decision, 2026-12-31)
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

### Deferred Ideas (OUT OF SCOPE)
None recorded in CONTEXT.md. The SPEC §8 "Not changed" list is the boundary: Render tab, Auto-color panels, Track / Onion / Motion sidebar tabs, PaperPicker and detached non-Paint tabs keep the legacy `studioBar` look; no dual-band rack knob; no band switcher on the sidebar Brush size; no new persisted preference; no engine/payload/codec/AQTL/probe change (baselines byte-identical).
</user_constraints>

## Project Constraints (from CLAUDE.md)

- **pnpm**, not npm (`app/` is the app directory) — installs/exec through pnpm.
- **`vitest run` only** — never Vitest watch mode. Gates per SPEC: `pnpm --dir app exec tsc --noEmit` and `pnpm --dir app exec vitest run` (config `workflow.test_command`: `pnpm --filter efx-motion-editor exec vitest run`).
- **Do not run the server** (the user runs the app for live UAT).
- **Preact + @preact/signals, never useState**; consult `efx-preact-reactivity` (narrow signal reads, no render-body signal writes, idempotent setters).
- **UI copy never uppercase** — no `text-transform: uppercase`, no ALL-CAPS source strings.
- **No UI/CSS contract tests** (memory + SPEC Gates) — the look and gesture feel are live UAT.
- GSD artifacts in English; commit docs per `commit_docs: true`.

## Summary

The whole task lives inside one shared component (`SliderStepper`) plus layout call sites. `SliderStepper` already has everything the themes need: the commit law, ± press/repeat handlers, the track pointer machinery, dual-band math, and the `studioBar` layout family. The themes are a **parallel render branch** keyed by a new `theme?: 'led-ladder' | 'rack-knob'` prop that reuses the existing handlers and pure helpers verbatim and renders distinct `slider-stepper-themed-*` class names so the legacy studio CSS (physicsPaintStudio.css 4487-4524, 4563-4586) cannot match.

**Primary recommendation:** (1) add `theme` to `SliderStepperProps` and thread it through one themed render branch (single + dual for led-ladder; dial/value/label for rack-knob) that calls the SAME `cell()`, track pointer handlers, `dualBandReadout`, `dualBandLabel` and commit helpers; leave the `!studioBar && !theme` path byte-identical. (2) Loosen the dual gate `const dual = studioBar ? dualBand : undefined;` (SliderStepper.tsx:529) to admit a theme — otherwise §4's `theme="led-ladder"` (no `studioBar`) silently drops the Brush size dual band. (3) Keep `GlobalSlider` as the per-row component (its raw vnode props `label`/`onChange` are the lookup key of ~7 existing panel tests); the rack layout wraps rows, it does not replace them with anonymous descriptor objects. (4) Treat SPEC §7 (Studio modals) as in scope per "implement the SPEC exactly" — but see Open Questions.

**Scope note (flag for planner):** the research-context Task summary and CONTEXT.md Task Boundary list items (1)–(5) (CSS scoping as item 5) and omit SPEC §7 (Studio modals). The SPEC itself (title, Intent 5, §7, Quick command item 5, Gates "modal chunking", Acceptance rows 13–18) includes them, and CONTEXT's Claude's Discretion says "Everything else in the SPEC's 'The law (requirements)' section is the contract — implement it exactly". Recommend implementing §7; if split, record the split as a follow-up.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Theme rendering + commit law (led-ladder, rack-knob) | Shared component (`app/src/components/shared/SliderStepper.tsx`) | `sliderStepperBands.ts` (pure band math) | One control, one commit law — themes are a render branch, not a new control |
| Knob angle → fraction | New pure module (e.g. `sliderStepperKnob.ts`, `knobFractionFromPointer`) | — | Pure math, unit-testable without DOM |
| 4-up chunking (`rackRows`) | New pure module `aquarelleParamRack.ts` | — | Pure function; shared by panel + modals |
| Top bar theme switch | `PhysicsPaintTopBar.tsx` (`TopBarSlider` + inline Eraser strength) | — | Call sites own `theme="led-ladder"` |
| Paint tab top rack descriptors | `PhysicsPaintRightPanel.tsx` + `PhysicsPaintDetachedTabModal.tsx` (build Brush size + Max size descriptors, gate Max size) | `WatercolorModuleSection` (pass-through prop) → `AquarelleGlobalsPanel` (append Opacity + Grain, render ONE rack) | Writers/testids stay at the owner; panel owns layout only |
| Paint tab section chunking + lone LED rows | `AquarelleGlobalsPanel.tsx` (`GlobalSlider` gets theme) | `aquarelleParamVisibility.ts` (unchanged selectors) | Visibility law untouched; chunk per section in source order |
| Studio modal chunking (§7) | Each modal file + `rackRows` | — | Same helper, same themes |

## Standard Stack

No new packages, no package change expected (SPEC Gates: "no package change expected; if a package file changes, package vitest + build too"). No Package Legitimacy Audit needed. Pure TypeScript + Preact; the constants already exist in `@efxlab/efx-watercolor` (`DEFAULT_SOLID_TUNING`, `SOLID_TUNING_BANDS`, `SURFACE_BRISTLE_RESPONSE_IDS`, `SOLID_PRESSURE_SIZE`, `SOLID_PRESSURE_SIZE_MAX`).

## Anchor Verification (working tree, 2026-12-31)

Discrete values quoted verbatim; `[VERIFIED: path:lines]`.

- **SliderStepper props** — `studioBar?: boolean;` at `app/src/components/shared/SliderStepper.tsx:145`, `dualBand?: SliderDualBandProps;` at `:153`, `id?: string;` at `:154` [VERIFIED: SliderStepper.tsx:145-155].
- **Dual gate** — `const dual = studioBar ? dualBand : undefined;` [VERIFIED: SliderStepper.tsx:529]; `const dualLayout = dual ? sliderDualBandLayout({...}) : null;` at 530-537; `const pointerSpan = dualLayout ? dualLayout.trackMax : trackSpan;` at 538 [VERIFIED: SliderStepper.tsx:529-538].
- **Track bounds** — `const trackFloor = sliderMin ?? min ?? 0;` / `const trackCeiling = sliderMax ?? max ?? Math.max(value, trackFloor + 1);` / `const trackSpan = trackCeiling - trackFloor;` [VERIFIED: SliderStepper.tsx:523-525]; `shownFraction` = `(shown − trackFloor) / span` clamped 0..1, neutral 0 when `mixed && draft===null` [VERIFIED: SliderStepper.tsx:806-813].
- **Commit gesture** — `pointerFraction` 630, `valueFromPointer` 637, `dualPointerValue` 658, `emitTrackValue` 672 (sets `lastTrackValue.current = next` when `onCommit`), `emitDualTrackValue` 685, `handleTrackPointerDown` 692 (`setPointerCapture`, `dragging.current = true`, `lastTrackValue.current = null`, `startCoalescing()`), `handleTrackPointerMove` 722, `handleTrackPointerUp` 732 (`if (onCommit && committed !== null) onCommit(committed); stopCoalescing();`) [VERIFIED: SliderStepper.tsx:630-760].
- **± cells** — `const cell = (delta: -1 | 1) => (...)` at 929; `class={studioBar ? 'slider-stepper-cell slider-stepper-cell-studio' : 'slider-stepper-cell'}` [VERIFIED: SliderStepper.tsx:934]; icons `size={12}` for studioBar [VERIFIED: SliderStepper.tsx:950-955]; `data-testid={minus ? 'slider-stepper-minus' : 'slider-stepper-plus'}` [VERIFIED: SliderStepper.tsx:943]; `onPointerDown={handlePressStart(delta)}` … at 944-948.
- **Root** — `<div id={id} class={rootClass} style={FIELD_STYLE} data-testid="slider-stepper">` [VERIFIED: SliderStepper.tsx:968]; `rootClass` = `'slider-stepper'` + mixed + `class` prop [VERIFIED: SliderStepper.tsx:815-819].
- **Legacy studioBar DOM** — bar class `'slider-stepper-bar slider-stepper-bar-studio'` [VERIFIED: SliderStepper.tsx:1045]; track keeps `data-testid="slider-stepper-track"` + `onPointerDown/Move/Up/Cancel` [VERIFIED: SliderStepper.tsx:1117-1121]; `data-testid="slider-stepper-thumb-studio"` [VERIFIED: SliderStepper.tsx:1105]; dual testids `slider-stepper-progress-dual` [1052], `slider-stepper-thumb-primary` [1066], `slider-stepper-thumb-secondary` [1083]; `below` slot `data-testid="slider-stepper-below"` [VERIFIED: SliderStepper.tsx:1147].
- **Dual label/readout** — `dualBandReadout` returns `<input … class={active ? 'slider-stepper-value slider-stepper-value-${band} slider-stepper-value-active' : …} … data-testid={slider-stepper-value-${band}}>` [VERIFIED: SliderStepper.tsx:850-863]; `dualBandLabel` returns `<button … class='slider-stepper-label slider-stepper-label-selectable slider-stepper-label-active' … aria-pressed data-testid={slider-stepper-label-${band}}>` [VERIFIED: SliderStepper.tsx:906-925].
- **Band math** — `SLIDER_DUAL_BAND_COLORS` (`primary: '#3289cc'`, `secondary: '#fbbf24'`) at `sliderStepperBands.ts:28`; `sliderDualBandLayout` 80-93 (`primaryFraction = clamp(primary,…)/trackMax`, `secondaryEndFraction = min(1, (primary+secondary)/trackMax)`); `sliderDualBandGrab` 103-114; `sliderDualBandPointerValue` 126-146 [VERIFIED: spec anchors + earlier full read].
- **CSS overrides (must stay byte-identical)** — `.physics-paint-studio .slider-stepper-bar { background: #34383b !important; }` [4487-4492]; `.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio { background: #222222 !important; }` [4494-4499]; `.physics-paint-studio .slider-stepper-value { background: #54606a !important; }` [4501-4503]; `.physics-paint-studio .slider-stepper-label { color: #a8b1ba !important; }` [4505-4507]; `.slider-stepper-label.slider-stepper-label-selectable {…}` [4513-4520]; `.slider-stepper-label-selectable.slider-stepper-label-active { color: #ffffff !important; }` [4522-4524] [VERIFIED: physicsPaintStudio.css:4487-4524]. Cell chrome `.slider-stepper-cell-studio` (`border: 1px solid #696d72`, `background: #444a4f`), `:hover:not(:disabled)` (#6f90ff/#365ed6), `:active:not(:disabled)` (#fbbf24/#f59e0b + `box-shadow: inset 0 0 0 1px rgba(251, 191, 36, 0.6), 0 0 14px rgba(245, 158, 11, 0.55)`), `:disabled { opacity: 0.45; }` [VERIFIED: physicsPaintStudio.css:4563-4586].
- **CSS test pins** — `expect(cssRuleBody('.slider-stepper-progress-studio')).toBeNull();` then `const darkTrack = cssRuleBody('.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio');` `toContain('#222222')` + `toContain('!important')` [VERIFIED: SliderStepper.test.tsx:484-488]; `cssRuleBody('.slider-stepper-cell-studio')` matches `/border:/` and `cssRuleBody('.slider-stepper-cell-studio:active:not(:disabled)')` contains `'background: #f59e0b'` + `'rgba(245, 158, 11, 0.55)'` [VERIFIED: SliderStepper.test.tsx:628-636].
- **Top bar** — `function TopBarSlider(props…)` 296-331, renders `<SliderStepper studioBar id={props.id} …>` at 316 [VERIFIED: PhysicsPaintTopBar.tsx:296-331]; `surfaceBrushContext = activeTool === 'brush' && selectedTipId !== null && SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId);` [VERIFIED: PhysicsPaintTopBar.tsx:518]; `pressureSizeBand = SOLID_TUNING_BANDS.pressureSize;` 516; Eraser strength `<SliderStepper studioBar id="physics-lift-strength" label="Eraser strength" …>` at 650-660 [VERIFIED: PhysicsPaintTopBar.tsx:645-661]; dualBand props 696-711 (`primaryValue: liveBrushSizePx`, `secondaryValue: solidTuningValue.pressureSize`, `onActiveChange`, `primaryLabel: 'Brush size'`, `secondaryLabel: 'Max size'`, writers → `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` / `onSolidTuningChange?.({ pressureSize: value })`, commits → `commitAquarelleSelectionParam('size', …)` / `onSolidTuningCommit?.({ pressureSize: value })`) [VERIFIED: PhysicsPaintTopBar.tsx:696-711].
- **Right panel** — props `solidTuning?: SolidTuning; onSolidTuningChange?: (patch: Partial<SolidTuning>) => void; onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;` [VERIFIED: PhysicsPaintRightPanel.tsx:145-147]; Paint block 653-692: `<WatercolorModuleSection>` → `<div class="paint-tab-size-opacity" data-paint-tab-size-opacity …>` → `{aquarelleActiveTool.value !== 'blender' ? (<TipOffsetRow />) : null}` → `<SliderStepper studioBar id="paint-tab-brush-size" label="Brush size" value={aquarellePaintSizePx()} step={1} min={PAINT_SIZE_MIN_PX} max={PAINT_SIZE_MAX_PX} ariaLabel="Brush size" onChange={(value) => onBrushSizeChange(aquarellePaintCanonicalFromPx(value))} onCommit={(value) => { void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value)); }} />` [VERIFIED: PhysicsPaintRightPanel.tsx:664-691].
- **Module section / panel** — `export function WatercolorModuleSection(props: { children?: ComponentChildren } = {})` renders `div.physics-paint-module-section[data-module="watercolor"] > <AquarelleGlobalsPanel>{props.children}</AquarelleGlobalsPanel>` [VERIFIED: WatercolorModuleSection.tsx:15-25]; `export function AquarelleGlobalsPanel(props: { children?: ComponentChildren } = {})` [VERIFIED: AquarelleGlobalsPanel.tsx:184-186]; `{props.children}` at 599; `GlobalSlider` 115-153 renders `div.physics-paint-option-row.aquarelle-param-row` → `<SliderStepper studioBar label value onChange={(value) => props.onChange(toStored(value))} onCommit={(value) => props.onCommit?.(toStored(value))} step={1} min max disabled ariaLabel={props.label} />` [VERIFIED: AquarelleGlobalsPanel.tsx:139-151]; fixed rows: Blend strength 600-607, Dilution 608-615, Ignore paint mask switch 619-630, Opacity (invert) 631-639, Grain (`activeTool !== 'blender'`) 640-647; Dab group 661-718; groups map 720-736 [VERIFIED: AquarelleGlobalsPanel.tsx:599-736].
- **TipOffsetRow** — spray-only `<SliderStepper studioBar id="paint-tab-tip-offset" label="Offset" value={step} … step={1} min={1} max={max} precision={0} ariaLabel="Offset" />` [VERIFIED: TipOffsetRow.tsx:63-75].
- **Detached Paint tab** — `<WatercolorModuleSection>` → `div.paint-tab-size-opacity[data-paint-tab-size-opacity]` → `<SliderStepper studioBar id="detached-tab-brush-size" label="Brush size" value={aquarellePaintSizePx()} … onChange={(value) => panel.onBrushSizeChange(aquarellePaintCanonicalFromPx(value))} onCommit=… commitAquarelleSelectionParam('size', …) />` [VERIFIED: PhysicsPaintDetachedTabModal.tsx:383-411]; `panel` is `PhysicsPaintRightPanelProps` (carries `solidTuning`, `onSolidTuningChange`, `onSolidTuningCommit`; the detached modal already passes them at 375-376).
- **Visibility law** — `visibleAquarelleParamRows(tool, mediumId)` [VERIFIED: aquarelleParamVisibility.ts:392-415]; `isAquarelleParamRowVisible(tool, mediumId, key)` [423-429]; `visibleAquarelleParamGroups` drops `fixed` rows and empty groups [VERIFIED: aquarelleParamVisibility.ts:437-449].
- **Constants** — `export const SOLID_PRESSURE_SIZE = 50;` [bristles.ts:482], `export const SOLID_PRESSURE_SIZE_MAX = 500;` [486], `pressureSize: { min: 0, max: SOLID_PRESSURE_SIZE_MAX, step: 1, precision: 0 },` [540], `SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set(['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'bristle-solid', 'bristle-solid-paint'])` [551-560]; `DEFAULT_SOLID_TUNING` includes `pressureSize: SOLID_PRESSURE_SIZE` [490-504] [VERIFIED: packages/efx-watercolor/src/playground/bristles.ts].
- **Signals** — `aquarelleActiveTool` 349, `aquarelleSelectedTipId` 350, `aquarelleSolidTuning` 385, `aquarelleBrushSizeBand` 396, `aquarellePaintSizePx()` 1947, `aquarellePaintCanonicalFromPx()` 1959 [VERIFIED: aquarelleRecordState.ts:349-396,1947-1965].
- **File-name correction:** the SPEC anchor says `AquarelleGlobalsPanel.test.tsx` — the real file is `AquarelleGlobalsPanel.test.ts` (no `x`).

## Integration Gotchas (the point of this research)

1. **Dual band dies under `theme` unless the gate widens.** `const dual = studioBar ? dualBand : undefined;` [SliderStepper.tsx:529]. §4 says `TopBarSlider` passes `theme="led-ladder"` *instead of* `studioBar`; with `dual` gated on `studioBar` the Brush size dual band AND the `pointerSpan = dualLayout.trackMax` (512) would silently vanish. §1: "A `theme` implies the Studio layout family (the `studioBar` structure)". Fix: `const dual = (studioBar || theme) ? dualBand : undefined;` (or derive `studioFamily = studioBar || theme != null`).
2. **Themed render branch must reuse the same handlers, not copies.** Bind the led-ladder strip (`data-testid="slider-stepper-track"`) to `handleTrackPointerDown/Move/Up/Cancel`; bind ± to the existing `cell()` (it already yields the press/repeat/commit handlers, the `slider-stepper-minus|plus` testids and the 12 px Minus/Plus icons when in the Studio family; the themed branch just needs the themed class + the SPEC's 22 px / radius 4 geometry). The value input keeps `commitInput`/`handleLiveInput`/blur/Enter/Escape (976-1033); mixed → neutral (no lit segment, no caret, red italic value via `MIXED_VALUE_STYLE`); `below` unchanged.
3. **Rack knob gesture contract.** The dial needs its own pointer handling but the same gesture contract as the track: `setPointerCapture`, `dragging` ref, `lastTrackValue` ref, `startCoalescing()` on down, `stopCoalescing()` + ONE `onCommit(lastTrackValue.current)` on up/cancel; `commitOnRelease`/draft and dual paths are track-only (rack-knob has no dual). Pure helper contract per SPEC: `knobFractionFromPointer(dx, dy)` → fraction on the 270° sweep (225° → 0, −45° → 1, clockwise; 90° → 0.5), bottom dead sector (−45° → 225° through 6 o'clock) snaps to the nearest end (0 or 1), within ~6 px of centre returns `null` (caller keeps the current value — no jump). Caller maps `min + fraction*(trackCeiling − trackFloor)` then `clampToStep(raw, effectiveStep, min, max)` like `valueFromPointer` (637-655), then emits via the same `emitTrackValue` path.
4. **LED-ladder fraction bounds.** Single: `fraction = (value − trackFloor) / (trackCeiling − trackFloor)` with `trackFloor = sliderMin ?? min ?? 0`, `trackCeiling = sliderMax ?? max ?? Math.max(value, trackFloor + 1)` (523-525) — reuse `shownFraction` (806-813) so `mixed` neutralizes and `commitOnRelease` draft still follows. Dual: use `dualLayout.primaryFraction` / `dualLayout.secondaryEndFraction` (sliderStepperBands.ts 80-93) — blue lit = `round(primaryFraction × n)`, yellow lit up to `round(secondaryEndFraction × n)`, caret on the active band's fraction; mixed dual also neutral. `n = max(8, round(railWidth / 8))` needs the strip's measured width: measure the strip element (ref + `getBoundingClientRect` or `ResizeObserver`) — no existing measurement utility exists in SliderStepper; `pointerFraction` (630) measures the track at pointer time only. Keep the segment count in state/ref and recompute on resize (Preact-safe: read in effect, write to signal/ref, never in render body).
5. **Theme × class-name contract vs existing tests.** Themed nodes carry NO `slider-stepper-bar|bar-studio|value|label|label-selectable|label-active|cell-studio`. Consequence: `AquarelleGlobalsPanel.test.ts:1248-1252` reads labels via `[...walk(slider)].find((node) => node.props?.class === 'slider-stepper-label')?.props?.children` and expects `'Blend strength|Dilution|Emboss|Edge thickness|Pressure thickness'` — it **will fail** once those rows are themed (Blender fixed pair + Relief rows become rack-knob/LED rows). Update that test (e.g. read the SliderStepper vnode's `label` prop). It is the only non-SliderStepper test that reads a SliderStepper internal class.
6. **Panel tests look rows up on the RAW vnode tree.** `AquarelleGlobalsPanel.test.ts` calls `walk(AquarelleGlobalsPanel())` (unmaterialized) and finds row components by `node.props?.['label'] === 'X' && typeof node.props?.['onChange'] === 'function'` (lines 780, 923, 945, 1272, 1580, 1629, 1872), then invokes `row.type(row.props)` and asserts `childrenOf(group)[0]` is the SliderStepper vnode (951, 1586, 1635) reading `props.value/min/max/onChange/onCommit`. Invariant to keep: every slider row in `AquarelleGlobalsPanel()`'s raw return must be a function-component vnode carrying `label` + `onChange` props whose invocation returns a node whose **first child is the `SliderStepper` vnode** (value/min/max/step/onChange/onCommit/ariaLabel intact). Keeping `GlobalSlider` (add a `theme` prop) as the per-row component satisfies this automatically; replacing rows with plain descriptor objects rendered by an anonymous cell component breaks these tests (incl. Opacity 937-963, Emboss 1577-1612, Edge thickness 1626-1637, Blend strength/Dilution 1269+).
7. **"No size text" test renders the panel with NO props.** `renderPanel()` = `materialize(AquarelleGlobalsPanel())`; the test at 457-465 asserts `labels.some((l) => /^size$/i.test(l))` false AND `/\bsize\b/i.test(textContent(tree))` false. So the panel must never render a Max size / Brush size row on its own — those exist ONLY from the descriptor list the right panel / detached modal pass. The panel's own appended descriptors are just Opacity + Grain (already gated by the visibility selector / `activeTool !== 'blender'`), and the themed nodes must not add visible text containing "size" (e.g. no unit suffixes).
8. **Slider count pins survive if the root keeps `data-testid="slider-stepper"`.** `AquarelleGlobalsPanel.test.ts:848-874` filters `node.props?.['data-testid'] === 'slider-stepper'` on the materialized tree and expects `GLOBAL_LABELS.length + 1` = 8 (7 group rows + Grain; Opacity is hidden for the default Watercolor medium); 904-917 expects `sliderLabels` length 8 (`sliderLabels` reads `props.label` on a host node — undefined per row today, so the check is only a length guard). `materialize` expands function components, so `SliderStepper` itself must render without throwing under the test's `preact/hooks` mock — avoid new hooks that the mock lacks (mock provides `useRef/useEffect/useState/useCallback/useMemo` only; do NOT use `useLayoutEffect`/`useId` in SliderStepper).
9. **Group order pins.** `collectOrderedLabels`/`collectLabels` (224-251) walk the materialized tree and read `props.label` / `ariaLabel` / `aria-label`; for the panel rows the visible label comes from the input's `aria-label={ariaLabel}` (and the label text node for textContent). Keep `ariaLabel` on the themed value input (and the label text in source order) so the 7-label order pin (445-455, 848-874) stays green. Headings and `data-testid="aquarelle-param-group-*"` unchanged (§5).
10. **Descriptor wiring path.** `WatercolorModuleSection` takes only `{ children?: ComponentChildren }`; add an optional second prop (e.g. `leading?: RackDescriptor[]`) forwarded into `AquarelleGlobalsPanel`. Tests call `WatercolorModuleSection()` with no args (panelSplitShell.test.tsx:111, 144, 145, 153, 168) → the prop MUST be optional with a default. Source pin `expect(source).toMatch(/<AquarelleGlobalsPanel\b/)` (187) and the no-store-imports negative scan (299 `WatercolorModuleSection.tsx must not import document/timeline stores`) must survive.
11. **Right panel surface gate needs new imports.** `PhysicsPaintRightPanel.tsx` imports from `aquarelleRecordState` today: `aquarelleActiveTool, aquarellePaintCanonicalFromPx, aquarellePaintSizePx, aquarelleParams` — it does NOT import `aquarelleSelectedTipId` (recordState:350) nor `SURFACE_BRISTLE_RESPONSE_IDS` / `SOLID_TUNING_BANDS` / `DEFAULT_SOLID_TUNING` (from `@efxlab/efx-watercolor`; the top bar already imports them). Gate to mirror verbatim: `activeTool === 'brush' && selectedTipId !== null && SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId)` (PhysicsPaintTopBar.tsx:518). Do NOT move that expression out of the top bar — the top-bar source pin counts `SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId)` exactly once (PhysicsPaintTopBar.test.ts:1817). The detached modal needs the same gate + `DEFAULT_SOLID_TUNING` fallback (`panel.solidTuning?.pressureSize ?? DEFAULT_SOLID_TUNING.pressureSize`), writing `panel.onSolidTuningChange?.({ pressureSize: value })` / `panel.onSolidTuningCommit?.({ pressureSize: value })`.
12. **`findStepper` matches `vnode.type === SliderStepper && vnode.props?.id === id`** (PhysicsPaintRightPanel.test.ts:313-320) — the descriptor-rendered Brush size cell must pass `id="paint-tab-brush-size"` through to the `SliderStepper` vnode (today's prop), and `id="paint-tab-max-size"` for Max size. The test `onCommit forwards one size patch and onChange still calls the live handler` (1325-1354) calls `findStepper(renderPanel(props), 'paint-tab-brush-size')` and invokes `onCommit(44)` / `onChange(50)`. Same for `detached-tab-brush-size` / `detached-tab-max-size` in the detached arm.
13. **Right-panel source-slice pins on the paint tab.** `panelSplitShell.test.tsx:235-264` and `physicsPaintRightPanelPaperSingleHome.test.ts:100-132` slice `PhysicsPaintRightPanel.tsx` between `effectiveToolTab === 'paint'` and `effectiveToolTab === 'background'` and assert: `paint-tab-size-opacity` present AFTER `WatercolorModuleSection`, `</WatercolorModuleSection>` closes after it; slice contains `onBrushSizeChange`, `aquarellePaintSizePx()`, `aquarellePaintCanonicalFromPx`; does NOT contain `aquarelleParams`, `onOpacityChange`, `shared-opacity`, `physics-paint-shared-block`, `data-shared-block`, `<SectionLabel text="Opacity"`, `BrushModuleSection`. Keep the `paint-tab-size-opacity` div (now the descriptor-building host) inside `<WatercolorModuleSection>…</WatercolorModuleSection>` and keep those identifier strings in that slice.
14. **Top-bar source pins & harness.** `TopBarSlider` is a non-exported local component; the top-bar test harness `childrenOf` is host-only, so tests find the `TopBarSlider` vnode by `props.id === 'physics-brush-size'` and read its props (`value/min/max/onChange/onCommit/ariaLabel/dualBand`). Pins to keep: `const updateCommit =` ×1 and `onCommit={updateCommit}` ×1 (1515-1521), `SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId)` ×1, `aquarelleBrushSizeBand.value` ×1, `setAquarelleBrushSizeBand(` ×1, `onSolidTuningChange?.({ pressureSize: value })` ×2, `onSolidTuningCommit?.({ pressureSize: value })` ×2, `dualBand:` ≥1, `physics-brush-size` ×1, `secondaryLabel: 'Max size'` ×1, `ariaLabel={pressureBandActive ? 'Max size' : 'Brush size'}` ×1 (1815-1826). No test currently asserts `theme`; to pin "TopBarSlider passes theme" either add a source pin (`body.split('theme="led-ladder"')`) or export `TopBarSlider`.
15. **§7 modal tests are mostly source-text pins + ariaLabel lookups.** `PhysicsPaintAudioModalView.test.ts:46-63` slices the source between `{/* 4.` and `{/* 4b.` and expects `<SliderStepper`, `step={1}`, `min={0}`, `value={sound.startFrame}`, `onChange={(value) => commitStartFrame(value)}`, `ariaLabel={AUDIO_POSITION_LABEL}`; `PhysicsPaintStrokeSettingsDialog.test.ts:406,687` pins `ariaLabel="Vertex size"` in source; `PhysicsPaintRailMotionModal.test.ts:101-114,340-358` counts `SliderStepper` nodes by `ariaLabel` (`['Position X', 'Position Y']`, wiggle rows); `PhysicsPaintTextureModal.test.ts:282-290,723` finds the sliders by `ariaLabel` `'Brush size — textures'` / `'Rotation — textures'`; `MediumSettingsPanel.test.tsx:105-110` materializes with `STOP_AT_SLIDER = new Set([SliderStepper])` and expects "nine tuning rows across three sections" (283). So: keep every SliderStepper's `ariaLabel`, label, min/max/step/precision, value and onChange/onCommit wiring and source order; only wrapping containers and `studioBar`→`theme` change. `PhysicsPaintPhotoReferenceDialog.test.ts:646,666,683` asserts `stepper.props.studioBar` `toBe(true)` for Opacity / Relief depth / Hue (and likely Saturation/Contrast/Exposure) — these MUST be updated to the theme when §7 lands. (`PhysicsPaintAutoColorMenu.test.ts` also asserts `studioBar` — out of scope, leave it.)
16. **Rack spacers and `below`.** §3/§5 keep `below` in the rack-knob cell (Audio fade curve selects, BrushResponsePanel `→ effective` readouts, Glow/etc.). `below` renders inside SliderStepper's root (`slider-stepper-below`), so the cell must let it flow under the dial/value/label; do not drop or move it out of the component.
17. **No dual+rack-knob call site** — document it in the prop comment (§3); `dualBand` remains meaningful only with `theme="led-ladder"` (top bar Brush size) or legacy `studioBar` (Photo Reference etc. don't use dual).
18. **Knob cells are `flex: 1 1 0; min-width: 0`** with invisible spacers for unused slots (SPEC §5) — the spacer must be a real element in the grid row (the mock: "Cell spacer" frames) for column alignment; rows are `gap: 6` and keep the `physics-paint-option-row aquarelle-param-row` wrappers and 10 px rhythm. Section headers unchanged.

## Tests at Risk (existing — update or design around)

| File | What breaks / constrains |
|---|---|
| `AquarelleGlobalsPanel.test.ts:1248-1255` | Label lookup via `class === 'slider-stepper-label'` — breaks on themed rows (must be updated; class name is locked out) |
| `AquarelleGlobalsPanel.test.ts:780,923,945,1272,1580,1629,1872` + 951/1586/1635 | Raw-vnode row lookup by `label` + `onChange`, `childrenOf(row)[0]` is SliderStepper — keep GlobalSlider-style row component |
| `AquarelleGlobalsPanel.test.ts:457-465` | Panel renders no `size` text with no descriptors — Max size only from the descriptor list |
| `AquarelleGlobalsPanel.test.ts:848-874, 904-917` | 8 `slider-stepper` testids; root testid must stay on themed nodes |
| `AquarelleGlobalsPanel.test.ts:1103-1130,1553-1571,2108-2119` | Source pins in AquarelleGlobalsPanel.tsx (strings incl. `AQUARELLE_TOOL_ORDER.map(` ×1, `toolResponses.map(` ×1, `onCommit={(value) => props.onCommit?.(toStored(value))}` ×1 — GlobalSlider's commit passthrough line must stay verbatim if GlobalSlider is edited) |
| `SliderStepper.test.tsx:484-488, 628-636` | CSS byte-identity pins — CSS blocks untouched |
| `SliderStepper.test.tsx` studioBar suite | Legacy path must stay byte-identical when `theme` absent |
| `PhysicsPaintRightPanel.test.ts:313-320, 1339-1354` | `findStepper` by `id`; `onCommit`/`onChange` on `paint-tab-brush-size` |
| `panelSplitShell.test.tsx:235-264`; `physicsPaintRightPanelPaperSingleHome.test.ts:100-132` | Paint-tab source slice pins (see gotcha 13) |
| `PhysicsPaintTopBar.test.ts:1515-1521, 1815-1826` | Source-pin counts (see gotcha 14); no `theme` pin yet |
| `PhysicsPaintPhotoReferenceDialog.test.ts:646,666,683` (and siblings ~700+) | `studioBar === true` assertions — update if §7 lands |
| `PhysicsPaintAudioModalView.test.ts:46-63` | `{/* 4.` / `{/* 4b.` source slice pins |
| `PhysicsPaintStrokeSettingsDialog.test.ts:406,687` | `ariaLabel="Vertex size"` source pins |
| `PhysicsPaintRailMotionModal.test.ts:101-114,340-358`; `PhysicsPaintTextureModal.test.ts:282-290,723`; `MediumSettingsPanel.test.tsx:105-110,283`; `BrushResponsePanel.test.ts:175-226` | SliderStepper lookups by `ariaLabel`, row counts, source pins |

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| Value commit on drag/±/typing | New emitters or commit logic | Existing `handleTrackPointer*`, `cell()`, `commitInput`, `emitTrackValue`, `commitOnRelease` draft | One commit law (one onCommit per gesture, coalescing brackets, mixed guard) is pinned by hundreds of tests |
| Dual band fractions/layout | New dual math | `sliderDualBandLayout` / `sliderDualBandGrab` / `sliderDualBandPointerValue` | Same 512 px track law; only rendering changes |
| Chunking | Inline `slice` calls everywhere | `rackRows<T>(items): T[][]` in `aquarelleParamRack.ts` | One pure helper, unit-tested once, shared by panel + modals |
| Knob angle | Inline atan2 in the component | `knobFractionFromPointer(dx, dy)` pure module | Unit-testable: 225°→0, −45°→1, 90°→0.5, dead sector snap, centre dead zone |
| Visibility | New row predicates | `visibleAquarelleParamGroups` / `isAquarelleParamRowVisible` (aquarelleParamVisibility.ts) | Paint tab and top bar must agree (§5) |

## Code Examples (load-bearing snippets)

Dual gate to widen (`app/src/components/shared/SliderStepper.tsx:527-537`):

```tsx
// quick 261221-lqu: the dual-band props engage only on the studioBar variant;
// absent (or non-studioBar) leaves every existing slider byte-identical.
const dual = studioBar ? dualBand : undefined;
const dualLayout = dual ? sliderDualBandLayout({ primaryValue: dual.primaryValue, primaryMax: dual.primaryMax, secondaryValue: dual.secondaryValue, secondaryMax: dual.secondaryMax }) : null;
const pointerSpan = dualLayout ? dualLayout.trackMax : trackSpan;
```

Theme branch shape (recommended, not from docs — derived from the existing render at 967-1152):

```tsx
// theme absent → the EXACT existing tree below (byte-identical).
// theme === 'led-ladder': label row (11 px 600 #a8b1ba / dual label buttons) + counter input
//   (46x18, radius 3, bg #131519, border #2e343a / #8a5f18 active, mono 11 600 #ffb454, right-aligned)
//   + bar row [cell(-1) 22px][strip: trough #15171a r4 + n = max(8, round(railWidth/8)) segments gap 2 inset 3 h8 y7 r1.5
//     lit=round(fraction*n): #f5a623, last #ffd166, unlit #2a2e33; dual: #3289cc/#5fb2ea then #fbbf24/#ffd166;
//     caret 2px #fff y1.5 h19 r1 at clamp(3+(railWidth-6)*fraction-1, 2, railWidth-3); mixed → none][cell(+1)].
//   The strip node carries data-testid="slider-stepper-track" and the SAME onPointerDown/Move/Up/Cancel handlers.
// theme === 'rack-knob': dial 44x44 (arc ring 2.6 #2c3036, value arc #f5a623 225°→-45°, 7 ticks r19.4..21.4 #6e757c 1.4,
//   cap d27 radial #565d65@(0.38,0.30)→#2e3338@.55→#1d2124 stroke #5c636a, needle r12.5 #f2f6fa 2.2)
//   + value row h16 gap4 (− glyph #7b8792 12 600, input 12.5 600 #f2f5f8, + glyph)
//   + label 9.5 500 #9aa1aa centred (wrap 2 lines). Dial pointerdown/move/up uses knobFractionFromPointer.
```

Knob helper contract (new pure module):

```ts
/** 270° sweep: 225° → 0, −45° → 1, clockwise. Bottom dead sector snaps to the nearest end.
 *  Within ~6 px of the centre returns null (caller keeps the current value). */
export function knobFractionFromPointer(dx: number, dy: number): number | null;
```

Descriptor shape (suggested, field names are Claude's discretion — keep `id` because tests match `props.id`):

```ts
export interface RackDescriptor {
  id: string;            // 'paint-tab-brush-size' | 'paint-tab-max-size' | 'detached-tab-brush-size' | 'detached-tab-max-size'
  label: string;
  value: number;
  min: number; max: number; step: number;
  ariaLabel: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | SPEC §7 (Studio modals) is in scope for this quick | Summary / Open Questions | Planner omits 7 modal files → SPEC not implemented "exactly"; Acceptance rows 13–18 fail UAT |
| A2 | Themed branch will reuse `cell()` and pointer handlers as-is (delta: themed classes + SPEC geometry only) | Gotchas 2 | If themed nodes need structurally different handlers, commit-law tests still pin behavior — low risk |
| A3 | Measuring the strip width for `n` needs a local ref/measure step (no existing utility) | Gotcha 4 | Segment count wrong at first paint or on resize; live UAT catches it |
| A4 | `GlobalSlider` stays the per-row component (or an equivalent component keeps `label`+`onChange` raw props and SliderStepper as first child) | Gotcha 6 | ~7 panel tests break and must be rewritten |
| A5 | Right panel/detached modal gate expression is duplicated from PhysicsPaintTopBar.tsx:518 (not extracted) | Gotcha 11 | If extracted, top-bar source pin breaks |

## Open Questions

1. **Are the Studio modals (SPEC §7) in scope for this quick?**
   - What we know: the SPEC (title, Intent 5, §7, Quick command item 5, Gates, Acceptance 13–18) includes them; the research-context Task summary and CONTEXT.md Task Boundary list items (1)–(4) + CSS only; CONTEXT's Claude's Discretion says the SPEC's law section is the contract.
   - What's unclear: whether the user wants §7 in this same quick or split (7 modal files with heavy source-text test pins: Audio, Stroke settings, Photo Reference, Textures, Settings/BrushResponse/MediumSettings, Motion, Play Script).
   - Recommendation: implement §7 (the SPEC is the law and Gates/Acceptance assume it). If the planner wants to split, record it as an explicit follow-up and expect the SPEC's UAT rows 13–18 to remain unverified.

## Validation Architecture

`workflow.nyquist_validation` is `true` in `.planning/config.json`.

| Property | Value |
|---|---|
| Framework | Vitest (vnode-materialize tests, no DOM; `vi.mock('preact/hooks')`) |
| Config file | app-level vitest config (existing) |
| Quick run command | `pnpm --dir app exec vitest run src/components/shared/SliderStepper.test.tsx` |
| Full suite command | `pnpm --dir app exec vitest run` (+ `pnpm --dir app exec tsc --noEmit`) |

| Requirement (SPEC Gates) | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| `rackRows` chunking | 5→[4,1], 4→[4], 3→[3], 1→[1], empty | unit | `vitest run …/aquarelleParamRack.test.ts` | ❌ Wave 0 (new module + test) |
| `knobFractionFromPointer` | 225°→0, −45°→1, 90°→0.5, dead-sector snap, centre dead zone → null | unit | `vitest run …/sliderStepperKnob.test.ts` | ❌ Wave 0 (new module + test) |
| SliderStepper themes | led-ladder single/dual (segment lit counts, caret band, active counter), rack-knob dial/value/label, theme absent legacy untouched | unit (extend) | `vitest run src/components/shared/SliderStepper.test.tsx` | ✅ extend |
| Paint tab Max size row | present for surface response, absent for Pen 1B / watercolor; top rack order Brush size · Max size · Opacity · Grain; lone-row theme | unit (extend) | `vitest run src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts` | ✅ extend |
| TopBarSlider theme | passes `theme="led-ladder"`, dual band still wired | unit/source pin | `vitest run …/PhysicsPaintTopBar.test.ts` | ✅ extend |
| Studio modal chunking (§7) | stroke geometry [4]+[3]/[4]+[2]; photo [3] + [4]+[2]; audio [4]+[3]; medium settings [4]+[1→Gloss LED]; brush response 8→[4]+[4]; Play Script wiggle [4], timing heroes lone LED | unit (extend per modal test) | respective modal test files | ✅ extend |
| UI/CSS contract | none (live UAT) | — | — | — |

**Wave 0 gaps:** `app/src/components/physic-paint/view/aquarelleParamRack.ts` + `.test.ts`; knob helper module (e.g. `app/src/components/shared/sliderStepperKnob.ts`) + `.test.ts`. No framework install needed.

## Security Domain

N/A — UI-only change. No auth, session, access control, crypto, storage or persistence surface touched. The only input path is the existing editable value inputs, which keep the shipped `commitStepperInput` parse + clamp (and the `mixed`/`allowOutOfRangeEntry` laws). No new network, file or eval usage.

## Sources

### Primary (HIGH confidence — read this session)
- `app/src/components/shared/SliderStepper.tsx:65-156, 520-547, 626-825, 820-930, 927-1153`
- `app/src/components/shared/sliderStepperBands.ts:28, 80-146` (earlier full read)
- `app/src/components/physic-paint/physicsPaintStudio.css:4480-4586`
- `app/src/components/shared/SliderStepper.test.tsx:465-499, 615-646`
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx:292-331, 512-531, 640-720`
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx:140-151, 648-697`
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx:110-160, 184-215, 595-743`
- `app/src/components/physic-paint/view/WatercolorModuleSection.tsx` (full)
- `app/src/components/physic-paint/view/TipOffsetRow.tsx` (full)
- `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx:375-419`
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts:390-449`
- `app/src/components/physic-paint/view/aquarelleRecordState.ts:345-399, 1940-1971`
- `packages/efx-watercolor/src/playground/bristles.ts:478-562`
- Tests: `AquarelleGlobalsPanel.test.ts:1-280, 440-500, 840-970, 1098-1138, 1226-1275, 1540-1660, 2100-2120`; `panelSplitShell.test.tsx:100-224, 225-270`; `physicsPaintRightPanelPaperSingleHome.test.ts:100-140`; `PhysicsPaintRightPanel.test.ts:308-325, 1325-1355`; `PhysicsPaintTopBar.test.ts:1490-1535, 1805-1843`; `PhysicsPaintPhotoReferenceDialog.test.ts:628-702`; greps over modal tests (studioBar, ariaLabel, source slices)
- `SPECS/v2.2.1/GSD-QUICK-PROMPT-23-studio-slider-themes-led-ladder-and-rack-knob.md` (full) and `.planning/quick/261231-lng-…/261231-lng-CONTEXT.md` (full)

## Metadata

**Confidence breakdown:**
- Anchor verification: HIGH — every line range re-read against the working tree
- Integration gotchas / test-risk map: HIGH — read from the actual test harnesses (raw-vnode lookups, source-slice pins, `findStepper`, CSS `cssRuleBody`)
- Studio modal §7 surface: MEDIUM — anchors and test patterns checked per file head/greps, not every assertion
- Geometry/palette: HIGH — SPEC is the contract; the `.pen` mock was inspected earlier via pencil MCP (CONTEXT specifics) and not re-inspected here

**Research date:** 2026-12-31
**Valid until:** 2027-01-14 (code anchors churn quickly on this repo; re-verify line numbers if HEAD moves)
