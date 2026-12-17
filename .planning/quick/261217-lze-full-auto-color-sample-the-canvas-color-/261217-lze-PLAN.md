---
phase: 261217-lze
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/aquarelleColorPicker.ts
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/view/RightPanelColorTab.tsx
  - app/src/lib/paintPreferences.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/lib/paintPreferences.autoColor.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
autonomous: true
requirements:
  - lze-01
  - lze-02
  - lze-03
  - lze-04
  - lze-05
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "With Auto-color ON, pressing the canvas with a paint tool samples the visible composite under the pointer in the selected 2×2 / 4×4 / 16×16 CSS-px grid centred on the pointer, sets the brush colour to the alpha-weighted average, and the whole stroke paints in that colour until pointer release; the palette swatch and hex show the sampled colour."
    - "The sample is the visible composite bottom→top (beneath composite/paper monitors, cached base, live sheet, reference ghost; a photo layer wins in its cells) — paint already on the canvas is included; a transparent cell does not darken the average (premultiplied mean)."
    - "Grid sizes 2×2, 4×4 and 16×16 produce different averages on a two-colour boundary; the grid is measured in screen (CSS) px and cells outside the canvas are skipped (counted as transparent)."
    - "After release the sampled colour stays on the brush; an empty sample keeps the current colour (never #000000); the recorded stroke carries the sampled colour so live = committed parity holds with no stroke-payload field added."
    - "Auto-color OFF (the default) leaves painting byte-identical to today: the handler returns before any DOM read or colour write and the press is never consumed."
    - "The Auto-color toggle and grid size persist in app-config.json (`autoColorEnabled`, `autoColorGridPx`) and rehydrate on mount, shared by both palette mount points (sidebar and detached sheet)."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleColorPicker.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - app/src/lib/paintPreferences.ts
    - app/src/lib/paintPreferences.autoColor.test.ts
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "onPointerDownCapture calls props.onAutoColorSample?.(event, stack) after the blockPaintPointerDown gate and before props.onInputIntent; handleAquarelleAutoColorSample is passed as onAutoColorSample through canvasStackPropsMemo.resolve"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleColorPicker.ts
      via: "handleAquarelleAutoColorSample -> buildAquarellePickSource (shared with handleAquarelleColorPick) -> sampleAquarelleStackColorGrid({ stack, clientX, clientY, gridPx: aquarelleAutoColorGridPx.peek(), paintCanvas, beneathCanvas, photoSampler })"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      via: "pushAquarelleLivePigment(hex) -> registerAquarelleLivePigmentSink callback -> engine.setPigment(pigmentFromHex(hex)) before the first dab; unregister in cleanupRef before engine.destroy()"
    - from: app/src/components/physic-paint/view/RightPanelColorTab.tsx
      to: app/src/lib/paintPreferences.ts
      via: "toggle / grid-size buttons -> setAquarelleAutoColorEnabled / setAquarelleAutoColorGridPx + saveAutoColorPreferences; mount effect loadAutoColorPreferences -> the same setters"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "aquarelleAutoColorEnabled.peek() gates the press sample and aquarelleAutoColorGridPx.peek() sizes the grid (dispatch-time reads, never render-body subscriptions in Studio)"
---

<objective>
Implement quick 261217-lze — Auto-color: a brush parameter shown in the shared color palette (all brushes) that, when ON, samples the canvas colour under the pointer at press time on a 2×2 / 4×4 / 16×16 CSS-pixel grid centred on the pointer, sets the brush colour in real time, and paints the whole stroke in that colour until release.

Purpose: live UAT feature request after Phase 66 — the artist wants to paint with the colour under the cursor (average over a small screen-px grid) without reaching for the pipette, then keep painting in that colour.

Output: `sampleAquarelleStackColorGrid` in the picker module (same sampling law as the eyedropper), the `aquarelleAutoColor` state module, the synchronous live-pigment sink in `aquarelleRecordState` registered by `AquarelleCanvasLayer`, the non-consuming `onAutoColorSample` capture seam + Studio handler, persisted `loadAutoColorPreferences`/`saveAutoColorPreferences`, the Auto-color toggle + 2/4/16 px segmented control in `RightPanelColorTab`, tests + source pins, full app suite + tsc green, and live UAT rows handed to the user.

Locked decisions implemented (verbatim from 261217-lze-CONTEXT.md):
- Grid unit — Screen (CSS) px. The 2×2 / 4×4 / 16×16 grid is measured in screen pixels around the cursor, independent of zoom — matches what the artist sees under the pointer. Document-px footprint = screen px ÷ zoom.
- Grid centre — On the pointer: the grid is centred exactly on the press position (the first dab lands at the pointer, so the sample matches the paint location).
- After release — The sampled color stays on the brush (it is now the brush color) — the palette swatch keeps showing it until the next press samples a new one.
- Persistence — The Auto-color toggle + grid size persist in `app/src/lib/paintPreferences.ts`, alongside the other palette prefs.

Discretion calls (one pick each, documented):
- Grid-averaging law: per-cell composite bottom→top (the exact `sampleAquarelleStackColor` law — photo wins outright in its cells), then an alpha-weighted (premultiplied) mean across the N² cells; `avgA < PICK_MIN_ALPHA` → null (empty sample keeps the current colour).
- UI: inside `RightPanelColorTab` (both mount points inherit it) after the swatch grid — a `physics-paint-onion-toggle-row` checkbox labelled "Auto-color", then a `physics-paint-segmented-row` (role="group", aria-label "Auto-color sample size") with buttons "2 px" / "4 px" / "16 px" (`physics-paint-segmented-button` + `active`, aria-pressed, native `disabled={props.disabled}`). Default grid = 4 px.
- Synchronous pigment: a live-pigment sink — `registerAquarelleLivePigmentSink` / `pushAquarelleLivePigment` in `aquarelleRecordState.ts` (mirrors `registerAquarelleBrushDefaultsColorSink`), registered inside `AquarelleCanvasLayer` right after the attach-time `engine.setPigment(...)` and unregistered in `cleanupRef.current` before `engine.destroy()` — so the first dab reads the sampled pigment with no rAF-order race.
- Guards: `if (!aquarelleAutoColorEnabled.peek()) return;` first; then `event.button !== 0`, `aquarelleSelectMode.peek()`, `isPlaying`, lift tool (`aquarelleActiveTool.peek() === 'lift'`) or pen eraser end (`event.pointerType === 'pen' && (event.buttons & 32) === 32`), `vectorPathSession.vectorPenActive.peek() || vectorPathSession.pathEditMutationId.peek() !== null`. The handler returns `void` — it never consumes the press.
- Shared pick-source builder: `buildAquarellePickSource()` in Studio extracts the exportCanvas / getFlattenedFrameExcluding / createPhotoPickSampler plumbing used by `handleAquarelleColorPick` so both handlers share it and the `exportCanvas('transparent'` count pin (2) stays unchanged.

Scope: option 1 ONLY — sample once at press, constant for the stroke. Continuous re-sampling while dragging is a deferred idea — do NOT build it.

Requirement map (frontmatter requirement IDs → 261217-lze-CONTEXT.md acceptance items):
- lze-01 → acceptance 1 + 2 + 3: grid sampling law (2/4/16 screen px centred on the pointer; per-cell composite then alpha-weighted mean; empty → null) + unit tests (Task 1).
- lze-02 → acceptance 5 (persistence) + grid choice: state module signals/setters (Task 1), paintPreferences load/save + 2/4/16 segmented control + hydration (Task 2).
- lze-03 → acceptance 1 + 2 + 4 + recorded-stroke parity: non-consuming capture seam, handler guards, shared pick-source, synchronous live-pigment sink, recorded colour = sampled (Task 1).
- lze-04 → acceptance 1 (palette shows the sampled colour) + UI: RightPanelColorTab toggle + grid control shared by both mount points (Tasks 1-2).
- lze-05 → acceptance 5 (OFF → previous behaviour) + no regression: OFF early return, existing pick/capture/setPigment pins stay green, full app suite + tsc, live UAT rows (Tasks 1-3).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-CONTEXT.md
@.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-RESEARCH.md
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Press-time grid sample → live pigment → recorded colour (end-to-end tracer)</name>
  <files>app/src/components/physic-paint/view/aquarelleColorPicker.ts, app/src/components/physic-paint/view/aquarelleAutoColor.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/view/RightPanelColorTab.tsx, app/src/components/physic-paint/view/aquarelleColorPicker.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-CONTEXT.md
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-RESEARCH.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleColorPicker.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 2775-2890 and 11800-11905)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx (lines 80-110 and 280-298)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx (lines 930-960 and 1450-1495)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts (lines 498-520)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/scattering.test.ts (lines 305-325)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts (lines 188-194)
  </read_first>
  <behavior>
    - RED first: extend app/src/components/physic-paint/view/aquarelleColorPicker.test.ts before implementing (it must fail at HEAD).
    - Grid law unit tests (node env, no DOM — use fake objects cast `as unknown as HTMLCanvasElement` / `as unknown as HTMLElement`; stack stub exposes `querySelector: () => null` and `getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 })`; fake canvas exposes `width`, `height` and `getContext: () => ({ getImageData(x, y, w, h) { ...build Uint8ClampedArray(w*h*4) from a pixelAt(x,y) function... return { data }; } })`):
      - Two-colour boundary: 100×100 transmittance `paintCanvas` where x<40 is red `[255,0,0,255]` (→ pigment red a=1) and x>=40 is blue `[0,0,255,255]` (→ pigment blue a=1), no other layers; pointer `clientX=42, clientY=50`; `gridPx: 2` → `'#0000ff'`, `gridPx: 4` → `'#0000ff'`, `gridPx: 16` → `'#60009f'` (6 red columns px 34..39 + 10 blue columns px 40..49 over 16 rows → r=round(255*6/16)=96=0x60, b=round(255*10/16)=159=0x9f).
      - Premultiplied alpha weighting: 100×100 straight-alpha `beneathCanvas` where x<50 is opaque white `[255,255,255,255]` and x>=50 is transparent `[0,0,0,0]`, `paintCanvas: null`; pointer (50,50); `gridPx: 4` → `'#ffffff'` (8 opaque white cells / 8 transparent → avgA 0.5, channels stay 255; a per-channel average would give `#808080`).
      - Empty: all layers null → `null` (never `'#000000'`).
      - Photo wins: `photoSampler: () => '#123456'` with all canvases null → `'#123456'`; a malformed photo hex (`'#12'`) is ignored and falls through to the composite (→ `null` with no layers).
      - Out-of-bounds cells: full-canvas opaque transmittance red, pointer `(2, 2)`, `gridPx: 16` → `'#ff0000'` (in-bounds cells only: 10×10 of 256 → avgA ≈ 0.39 ≥ PICK_MIN_ALPHA; out-of-bounds cells counted as transparent).
      - Grid centred on pointer: the `16` boundary result above pins centring (a corner-anchored grid would read px 42..57 = 0 red → `'#0000ff'`).
    - Auto-color state tests (`./aquarelleAutoColor`): defaults `aquarelleAutoColorEnabled.peek() === false`, `aquarelleAutoColorGridPx.peek() === 4`; `normalizeAutoColorGridPx` maps anything outside `2 | 4 | 16` (undefined, 3, 99, NaN) to `4` and passes 2/4/16; `setAquarelleAutoColorEnabled` / `setAquarelleAutoColorGridPx` are compare-then-write (use the existing `countRuns` effect helper); reset both signals in `beforeEach`/`afterEach` so the suite is order-independent.
    - Wiring pins (readFileSync, repo style):
      - `PhysicsPaintStudioView.tsx` contains `onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;` and `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);`; order in raw view source: index of `if (props.blockPaintPointerDown?.(event)) {` < index of `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` < index of `props.onInputIntent?.(event);`.
      - `PhysicsPaintStudio.tsx` contains `onAutoColorSample: handleAquarelleAutoColorSample,`, `sampleAquarelleStackColorGrid(`, `pushAquarelleLivePigment(hex)`, and `if (!aquarelleAutoColorEnabled.peek()) return;` [HEAD=0 EXPECT==1 for each].
      - `aquarelleRecordState.ts` exports `registerAquarelleLivePigmentSink(` and `pushAquarelleLivePigment(` [HEAD=0 EXPECT==1 each].
      - `AquarelleCanvasLayer.tsx` contains `registerAquarelleLivePigmentSink(` and `engine.setPigment(pigmentFromHex(hex))` [HEAD=0 EXPECT==1 each].
      - `RightPanelColorTab.tsx` contains `Auto-color`, `physics-paint-onion-toggle-row`, `aquarelleAutoColorEnabled.value`, `setAquarelleAutoColorEnabled(`.
    - Existing pins must stay green unchanged: the picker import-line pin (exactly 2 import lines in aquarelleColorPicker.ts), the `onColorPick` / `handleAquarelleColorPick` pins, the pick plumbing literals in Studio, `aquarelleCoverSeamContract.test.ts:192` (`exportCanvas('transparent'` count 2 after comment strip — [HEAD=2 EXPECT==2]), `PhysicsPaintStudio.test.ts:3878-3882` and :3903-3907 capture-order pins, and `scattering.test.ts` (`setPigment(` count [HEAD=2 EXPECT==3] equals `setPigment(pigmentFromHex(` count [HEAD=2 EXPECT==3] in the layer).
  </behavior>
  <action>
Implement the tracer slice end-to-end: the press-time sampling law, the auto-color state, the non-consuming capture seam, the Studio handler, and the synchronous live-pigment sink registered by the engine layer.

1. app/src/components/physic-paint/view/aquarelleColorPicker.ts — add the grid sampling law WITHOUT adding any import line (the import-line pin requires exactly `import { computed, signal } from '@preact/signals';` and `import { exitPathEdit, exitVectorPen, pathEditMutationId } from './vectorPathLatches';`). Add local helpers plus one export:
   - `type GridCell = { u: number; v: number; inBounds: boolean }` and `function gridCells(rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number, n: number): GridCell[]`: for j 0..n-1, i 0..n-1 row-major, centre `cx = clientX - n / 2 + i + 0.5`, `cy = clientY - n / 2 + j + 0.5`, `u = (cx - rect.left) / rect.width`, `v = (cy - rect.top) / rect.height`, `inBounds = u >= 0 && u <= 1 && v >= 0 && v <= 1`.
   - `function hexToPickRgba(hex: string): PickRgba | null`: strict `/^#([0-9a-fA-F]{6})$/` parse, returns `{ r, g, b, a: 1 }` or null.
   - `function readCanvasGridAtUvs(canvas: HTMLCanvasElement | null, cells: ReadonlyArray<GridCell>, transmittance: boolean): Array<PickRgba | null>`: null/degenerate canvas → all null; map each in-bounds cell to `px = Math.min(width - 1, Math.max(0, Math.floor(u * width)))` and `py` likewise; compute the bounding box `[x0..x1] × [y0..y1]` (`bw = x1 - x0 + 1`, `bh = y1 - y0 + 1`); ONE `context.getImageData(x0, y0, bw, bh)` inside try/catch (missing context or any throw → all null, swallowed never logged — mirrors `sampleCanvasAtUv`); read each in-bounds cell at offset `((py - y0) * bw + (px - x0)) * 4`; when `transmittance` is true return `transmittancePixelToPigment(r, g, b)` (raw channels, alpha of the transmittance bitmap ignored — same as `sampleTransmittanceCanvasAtUv`), else `{ r, g, b, a: a / 255 }`.
   - `export function sampleAquarelleStackColorGrid(input: { stack: HTMLElement; clientX: number; clientY: number; gridPx: number; paintCanvas: HTMLCanvasElement | null; beneathCanvas?: HTMLCanvasElement | null; photoSampler?: ((u: number, v: number) => string | null) | null }): string | null`:
     - `shell = input.stack.querySelector<HTMLElement>('.demo-canvas-shell') ?? input.stack`; `rect = shell.getBoundingClientRect()`; `if (!(rect.width > 0) || !(rect.height > 0)) return null;`
     - `n = Number.isFinite(input.gridPx) ? Math.max(1, Math.floor(input.gridPx)) : 1`; `cells = gridCells(rect, input.clientX, input.clientY, n)`.
     - Per-cell photo: for in-bounds cells call `input.photoSampler?.(cell.u, cell.v) ?? null` and map a valid hex through `hexToPickRgba` (opaque cell, wins outright); for out-of-bounds cells null.
     - Layers in the exact `sampleAquarelleStackColor` bottom→top order, each read through `readCanvasGridAtUvs` with the same selectors: beneath = `input.beneathCanvas ? [beneathCanvas] : ['.physics-paint-fond-layer canvas', '.physics-paint-program-monitor:not(.physics-paint-program-monitor-above) canvas', '.physics-paint-program-monitor-above canvas']`; then `'.demo-canvas-shell .aquarelle-cached-base'` (straight alpha); then `input.paintCanvas` (`transmittance: true`); then `'.physics-paint-reference-ghost canvas'` (straight alpha).
     - Per cell (row-major index): skip out-of-bounds cells (they contribute 0 to `sumA` but stay in the `n * n` denominator); if the photo cell is non-null it wins outright, else `compositePickLayers([...beneathLayerCellsAtIndex, cachedBaseCell, paintCell, ghostCell])`; accumulate `sumA += cell.a`, `sumR += cell.r * cell.a`, `sumG += cell.g * cell.a`, `sumB += cell.b * cell.a`.
     - `avgA = sumA / (n * n)`; `if (!(sumA > 0) || avgA < PICK_MIN_ALPHA) return null;` → `rgbaToHex({ r: sumR / sumA, g: sumG / sumA, b: sumB / sumA, a: avgA })`.
     - Leave `sampleAquarelleStackColor` and its helpers untouched.

2. Create app/src/components/physic-paint/view/aquarelleAutoColor.ts (new; only import is `import { signal } from '@preact/signals';`):
   - `export type AutoColorGridPx = 2 | 4 | 16;`
   - `export const AUTO_COLOR_GRID_PX_VALUES: readonly AutoColorGridPx[] = [2, 4, 16];`
   - `export const AUTO_COLOR_GRID_PX_DEFAULT: AutoColorGridPx = 4;`
   - `export function normalizeAutoColorGridPx(value: unknown): AutoColorGridPx` → returns `value` when it is 2, 4 or 16, else `AUTO_COLOR_GRID_PX_DEFAULT`.
   - `export const aquarelleAutoColorEnabled = signal(false);` and `export const aquarelleAutoColorGridPx = signal<AutoColorGridPx>(AUTO_COLOR_GRID_PX_DEFAULT);`
   - compare-then-write setters: `setAquarelleAutoColorEnabled(next: boolean)` (peek check then write) and `setAquarelleAutoColorGridPx(next: AutoColorGridPx)` (normalize, peek check, write).

3. app/src/components/physic-paint/view/aquarelleRecordState.ts — beside `registerAquarelleBrushDefaultsColorSink` (after line 515) add the live-pigment sink mirroring the same idiom (last registration wins; unregister clears only if it is still the registered sink):
   - `export type AquarelleLivePigmentSink = (hex: string) => void;`
   - `let livePigmentSink: AquarelleLivePigmentSink | null = null;`
   - `export function registerAquarelleLivePigmentSink(sink: AquarelleLivePigmentSink): () => void { livePigmentSink = sink; return () => { if (livePigmentSink === sink) livePigmentSink = null; }; }`
   - `export function pushAquarelleLivePigment(hex: string): void { livePigmentSink?.(hex); }`
   (Do not import anything new in this module.)

4. app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:
   - add `registerAquarelleLivePigmentSink` to the existing `../view/aquarelleRecordState` import block (lines 59-73).
   - immediately after line 945 `engine.setPigment(pigmentFromHex(colorRef.current));` add `const unregisterLivePigmentSink = registerAquarelleLivePigmentSink((hex) => engine.setPigment(pigmentFromHex(hex)));` — the callback MUST be literally `engine.setPigment(pigmentFromHex(hex))` so `scattering.test.ts`'s factory-call count equals the `setPigment(` count.
   - inside `cleanupRef.current` (lines 1455-1487) call `unregisterLivePigmentSink();` before `engine.destroy();` (same seam-drop spirit as `onFlushCaptureReadyRef.current?.(null)`).

5. app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx:
   - add the prop after `onColorPick?: (event: PointerEvent, stack: HTMLElement) => boolean;` (line 96): `onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;`.
   - in `onPointerDownCapture` (lines 281-297) add `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` between the closing brace of the `if (props.blockPaintPointerDown?.(event)) { ... return; }` block and `props.onInputIntent?.(event);` — outside any preventDefault/stopPropagation branch (non-consuming).

6. app/src/components/physic-paint/PhysicsPaintStudio.tsx:
   - imports: add `sampleAquarelleStackColorGrid` to the existing `./view/aquarelleColorPicker` import block (lines 109-114); add `pushAquarelleLivePigment` to the existing `./view/aquarelleRecordState` import block (lines 270-286); add `import { aquarelleAutoColorEnabled, aquarelleAutoColorGridPx } from './view/aquarelleAutoColor';`.
   - extract a shared `const buildAquarellePickSource = useCallback(() => { ... }, [currentFrame]);` immediately above `handleAquarelleColorPick` (line 2825), moving the existing inline `paintCanvas` exportCanvas try/catch (lines 2832-2837) plus the `beneathCanvas` / `photoSampler` construction (lines 2843-2869) verbatim (the literal lines `const record = physicPaintStore.getFlattenedFrameExcluding(`, `beneathCanvas = record && !record.transmittance` and `createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight)` must remain byte-identical inside it) and returning `{ paintCanvas, beneathCanvas, photoSampler }`. Rewrite `handleAquarelleColorPick` to call `const { paintCanvas, beneathCanvas, photoSampler } = buildAquarellePickSource();` and keep its guards, `sampleAquarelleStackColor({ stack, clientX: event.clientX, clientY: event.clientY, paintCanvas, beneathCanvas, photoSampler })`, its `if (hex !== null) { handleActiveColorChanged(hex); paintStore.setForeground(hex); }` and `return true`; deps become `[buildAquarellePickSource, handleActiveColorChanged, isPlaying]`. Do NOT touch the snapshot `exportCanvas('transparent')` call near line 6536 and do NOT add another exportCanvas call anywhere (the stripped-comment count of `exportCanvas('transparent'` stays 2).
   - add `const handleAquarelleAutoColorSample = useCallback((event: PointerEvent, stack: HTMLElement): void => { ... }, [buildAquarellePickSource, handleActiveColorChanged, isPlaying]);` right after `handleAquarelleColorPick`, with these guards in this order, all on `.peek()`:
     1. `if (!aquarelleAutoColorEnabled.peek()) return;` (first statement)
     2. `if (event.button !== 0) return;`
     3. `if (aquarelleSelectMode.peek()) return;`
     4. `if (isPlaying) return;`
     5. `if (aquarelleActiveTool.peek() === 'lift' || (event.pointerType === 'pen' && (event.buttons & 32) === 32)) return;`
     6. `if (vectorPathSession.vectorPenActive.peek() || vectorPathSession.pathEditMutationId.peek() !== null) return;`
     then `const { paintCanvas, beneathCanvas, photoSampler } = buildAquarellePickSource();`, then `const hex = sampleAquarelleStackColorGrid({ stack, clientX: event.clientX, clientY: event.clientY, gridPx: aquarelleAutoColorGridPx.peek(), paintCanvas, beneathCanvas, photoSampler });`, then `if (hex !== null) { handleActiveColorChanged(hex); paintStore.setForeground(hex); pushAquarelleLivePigment(hex); }`. Return nothing; never call preventDefault/stopPropagation/setPointerCapture.
   - `canvasStackPropsMemo.resolve([...])` (line 11806): add `handleAquarelleAutoColorSample` right after `handleAquarelleColorPick` in the deps array; in the returned object (line 11899) add `onAutoColorSample: handleAquarelleAutoColorSample,` right after `onColorPick: handleAquarelleColorPick,`.

7. app/src/components/physic-paint/view/RightPanelColorTab.tsx (Task 1 minimal UI — the toggle only; Task 2 adds persistence + grid size):
   - add `import { aquarelleAutoColorEnabled, setAquarelleAutoColorEnabled } from './aquarelleAutoColor';` (no paintPreferences import in this task).
   - as the last sibling of the returned fragment (after the swatch-grid div), add:
     `<label class="physics-paint-onion-toggle-row"><input type="checkbox" checked={aquarelleAutoColorEnabled.value} disabled={props.disabled} onChange={(event) => setAquarelleAutoColorEnabled((event.target as HTMLInputElement).checked)} /><span>Auto-color</span></label>`
     — `.value` read in the render body subscribes; the setter is compare-then-write; native `disabled` when the palette is disabled.

8. Tests in app/src/components/physic-paint/view/aquarelleColorPicker.test.ts per `<behavior>` (add the `sampleAquarelleStackColorGrid` import to the existing `./aquarelleColorPicker` import block and the auto-color state imports from `./aquarelleAutoColor`; reset the two auto-color signals in `beforeEach`). Then run the targeted gates.
  </action>
  <acceptance_criteria>
    - `sampleAquarelleStackColorGrid` implements the locked grid unit (screen CSS px), grid centre (on the pointer), compositing law (same bottom→top order as the 1×1 pick; photo wins in its cells) and premultiplied mean; the boundary / alpha-weighting / empty / photo / out-of-bounds cases produce `'#0000ff'`, `'#0000ff'`, `'#60009f'`, `'#ffffff'`, `null`, `'#123456'`, `'#ff0000'` exactly.
    - A press with Auto-color ON samples at the capture phase BEFORE the engine's pointerdown, is non-consuming (handler returns void; the view call sits outside any preventDefault/stopPropagation branch and after the blockPaintPointerDown gate, before onInputIntent), writes `handleActiveColorChanged(hex)` + `paintStore.setForeground(hex)` + `pushAquarelleLivePigment(hex)`, and the layer's registered sink calls `engine.setPigment(pigmentFromHex(hex))` synchronously so the first dab reads the sampled pigment; the recorded stroke's `color` stays `colorRef.current` (updated from `settings.color` before stroke end) → live = committed parity, no new stroke-payload field.
    - Guards hold: Auto-color OFF returns before any DOM read or colour write; non-primary button, `aquarelleSelectMode.peek()`, `isPlaying`, lift tool, pen-eraser end, vector pen / open path edit all return before sampling.
    - Existing pins hold untouched (regression guards): aquarelleColorPicker.ts import lines exactly 2 [HEAD=2 EXPECT==2 GUARD MUTATION: adding any import line to aquarelleColorPicker.ts]; `onColorPick: handleAquarelleColorPick` pin; pick plumbing literals in Studio; `aquarelleCoverSeamContract.test.ts:192` `exportCanvas('transparent'` count [HEAD=2 EXPECT==2 GUARD MUTATION: adding a third exportCanvas('transparent' call in PhysicsPaintStudio.tsx]; `PhysicsPaintStudio.test.ts` capture-order pins [captureStart < pickStart < intentStart and blockStart < intentStart]; `scattering.test.ts` layer `setPigment(` count [HEAD=2 EXPECT==3 GUARD MUTATION: adding an unwrapped setPigment call in AquarelleCanvasLayer.tsx] and `setPigment(pigmentFromHex(` count [HEAD=2 EXPECT==3 GUARD MUTATION: removing the new sink line in AquarelleCanvasLayer.tsx].
    - RightPanelColorTab renders the "Auto-color" checkbox reading `aquarelleAutoColorEnabled.value` and natively disabled when `props.disabled`.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/scattering.test.ts</automated>
  </verify>
  <fails_when>The grid anchors at the pointer corner instead of centring on it, or measures in document px instead of screen CSS px; a transparent cell darkens the average (non-premultiplied mean); an empty sample returns `#000000`; the capture call consumes the press or sits before the block gate / after onInputIntent; a new import line lands in aquarelleColorPicker.ts; a third `exportCanvas('transparent'` call is added in Studio; a `setPigment(` call in the layer is not `setPigment(pigmentFromHex(`; the sampled colour is written without the live-pigment sink.</fails_when>
  <done>The grid sampler, auto-color state, live-pigment sink, capture seam, Studio handler and minimal Auto-color checkbox are wired; the new tests and pins are green; aquarelleCoverSeamContract, PhysicsPaintStudio and scattering tests still pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Persist Auto-color prefs + 2/4/16 px grid control in the shared palette</name>
  <files>app/src/lib/paintPreferences.ts, app/src/components/physic-paint/view/RightPanelColorTab.tsx, app/src/lib/paintPreferences.autoColor.test.ts, app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts, app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-CONTEXT.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/lib/paintPreferences.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts (lines 30-50, 115-125, beforeEach block)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts (lines 1-20, 80-95, 260-275)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PaperPicker.tsx (segmented row idiom, lines 316-340)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css (lines 621-660 and 4691-4710)
  </read_first>
  <behavior>
    - RED first: create app/src/lib/paintPreferences.autoColor.test.ts and add the UI source pins to PhysicsPaintPalette.test.ts before implementing.
    - New paintPreferences.autoColor.test.ts (first test to mock `@tauri-apps/plugin-store` in the repo — model on the `vi.hoisted` pattern of PhysicsPaintPalette.test.ts): `vi.hoisted(() => new Map<string, unknown>())` backing map + `vi.mock('@tauri-apps/plugin-store', () => ({ LazyStore: class { async get(key: string) { return backing.get(key); } async set(key: string, value: unknown) { backing.set(key, value); } } }))`.
      - empty store → `loadAutoColorPreferences()` resolves `{ enabled: false, gridPx: 4 }`.
      - round trip: `saveAutoColorPreferences({ enabled: true, gridPx: 16 })` then `loadAutoColorPreferences()` → `{ enabled: true, gridPx: 16 }` with the backing map holding keys `autoColorEnabled` and `autoColorGridPx`; 2 and 4 round-trip too.
      - clamp: stored `autoColorGridPx` of `3`, `'16'`, `null`, `99` → `4`; stored `autoColorEnabled` not strictly `true` (e.g. `'yes'`) → `false`; saving an out-of-range grid (cast) writes 4.
      - key pins: `'autoColorEnabled'` and `'autoColorGridPx'` each appear exactly once in paintPreferences.ts [HEAD=0 EXPECT==1 each].
    - UI source pins in PhysicsPaintPalette.test.ts (new `describe` reading RightPanelColorTab.tsx source): contains `loadAutoColorPreferences`, `saveAutoColorPreferences`, `AUTO_COLOR_GRID_PX_VALUES`, `aria-label="Auto-color sample size"`, `physics-paint-segmented-row`, `physics-paint-segmented-button`, `aria-pressed`, `disabled={props.disabled}`, `Auto-color`, `handleAutoColorToggle`, `handleAutoColorGridChange`.
    - Palette test mocks: PhysicsPaintRightPanel.test.ts and PhysicsPaintPalette.test.ts each mock `../../../lib/paintPreferences` as the ENTIRE module (the `mocks` object) — add `loadAutoColorPreferences` and `saveAutoColorPreferences` vi.fn entries and set `mocks.loadAutoColorPreferences.mockResolvedValue({ enabled: false, gridPx: 4 })` + `mocks.saveAutoColorPreferences.mockResolvedValue()` in the `beforeEach` (without them RightPanelColorTab's new mount-effect call throws TypeError).
  </behavior>
  <action>
Persist the Auto-color toggle and grid size alongside the other palette prefs, and add the 2/4/16 px segmented control.

1. app/src/lib/paintPreferences.ts — append after the palette prefs:
   - `export interface AutoColorPreferences { enabled: boolean; gridPx: 2 | 4 | 16; }`
   - local `function normalizeAutoColorGridPx(value: unknown): 2 | 4 | 16 { return value === 2 || value === 4 || value === 16 ? value : 4; }`
   - `export async function loadAutoColorPreferences(): Promise<AutoColorPreferences>`: `const enabled = (await store.get<boolean>('autoColorEnabled')) === true; const gridPx = normalizeAutoColorGridPx(await store.get<number>('autoColorGridPx')); return { enabled, gridPx };`
   - `export async function saveAutoColorPreferences(prefs: AutoColorPreferences): Promise<void>`: `await store.set('autoColorEnabled', prefs.enabled === true); await store.set('autoColorGridPx', normalizeAutoColorGridPx(prefs.gridPx));`
   Keys exactly `autoColorEnabled` and `autoColorGridPx`, each literal written once.

2. app/src/components/physic-paint/view/RightPanelColorTab.tsx:
   - extend the `../../../lib/paintPreferences` import with `loadAutoColorPreferences, saveAutoColorPreferences` and the `./aquarelleAutoColor` import with `AUTO_COLOR_GRID_PX_VALUES, aquarelleAutoColorGridPx, setAquarelleAutoColorGridPx, type AutoColorGridPx`.
   - in the existing mount `useEffect` (lines 54-64) add a fourth load: `void loadAutoColorPreferences().then((prefs) => { setAquarelleAutoColorEnabled(prefs.enabled); setAquarelleAutoColorGridPx(prefs.gridPx); }).catch((loadError) => console.error('Failed to load auto-color preferences', loadError));`
   - add two `useCallback` handlers: `handleAutoColorToggle(next: boolean)` → `setAquarelleAutoColorEnabled(next)` then `void saveAutoColorPreferences({ enabled: next, gridPx: aquarelleAutoColorGridPx.peek() }).catch((saveError) => console.error('Failed to save auto-color preferences', saveError))`; and `handleAutoColorGridChange(next: AutoColorGridPx)` → `setAquarelleAutoColorGridPx(next)` then `void saveAutoColorPreferences({ enabled: aquarelleAutoColorEnabled.peek(), gridPx: next }).catch(...)`.
   - point the Task 1 checkbox `onChange` at `handleAutoColorToggle((event.target as HTMLInputElement).checked)`; after the toggle label render the segmented row:
     `<div class="physics-paint-segmented-row" role="group" aria-label="Auto-color sample size">` with one `<button type="button" key={gridPx} class={\`physics-paint-segmented-button${aquarelleAutoColorGridPx.value === gridPx ? ' active' : ''}\`} aria-pressed={aquarelleAutoColorGridPx.value === gridPx} disabled={props.disabled} onClick={() => handleAutoColorGridChange(gridPx)}>{gridPx} px</button>` per entry of `AUTO_COLOR_GRID_PX_VALUES` mapped from `[2, 4, 16]`.
   - `.value` reads in the render body subscribe both mount points (sidebar `PhysicsPaintRightPanel.tsx:496` and detached `PhysicsPaintDetachedTabModal.tsx:338` render the same component with the same props — no mount-point edit and no new prop). No CSS edit: `.physics-paint-onion-toggle-row`, `.physics-paint-segmented-row`, `.physics-paint-segmented-button` already exist.

3. app/src/lib/paintPreferences.autoColor.test.ts — the new test per `<behavior>`.

4. Update the `paintPreferences` mocks + beforeEach defaults in PhysicsPaintRightPanel.test.ts and PhysicsPaintPalette.test.ts, and add the UI source pins to PhysicsPaintPalette.test.ts per `<behavior>`. Do not touch `app/src/stores/paintStore.fgBg.test.ts` (it mocks paintPreferences but never mounts RightPanelColorTab).
  </action>
  <acceptance_criteria>
    - `loadAutoColorPreferences()` returns `{ enabled: false, gridPx: 4 }` on an empty store; `saveAutoColorPreferences` + load round-trips `{ enabled: true, gridPx: 16 }` (and 2, 4) using keys `autoColorEnabled` / `autoColorGridPx`; invalid stored grid values clamp to 4 and non-`true` enabled coerces to false.
    - RightPanelColorTab hydrates both signals in its mount effect and persists on every toggle / grid click via `saveAutoColorPreferences`; both mount points show the toggle + "2 px" / "4 px" / "16 px" buttons without any mount-point edit; all three buttons and the checkbox are natively disabled when `props.disabled`.
    - Default grid is 4 px and default enabled is false; the 2/4/16 button classes and aria-pressed follow `aquarelleAutoColorGridPx.value`.
    - New test, both palette suites, PhysicsPaintRightSidebar.test.ts, aquarelleColorPicker.test.ts green.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/lib/paintPreferences.autoColor.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintPalette.test.ts src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts</automated>
  </verify>
  <fails_when>Prefs keys are renamed or the defaults change (grid default must be 4, enabled default false); an invalid stored grid is not clamped; a toggle/click writes state without persisting or a load does not hydrate; a mount point is edited to pass a new prop; the segmented buttons do not use `.physics-paint-segmented-button`; the palette tests fail because the paintPreferences mock lacks the new functions.</fails_when>
  <done>Preferences load/save with clamping, the 2/4/16 px segmented control and toggle persist through app-config.json, mocks are updated, and the new + palette tests pass.</done>
</task>

<task type="auto">
  <name>Task 3: Capture-order pins, full gates, and SUMMARY with live UAT rows</name>
  <files>app/src/components/physic-paint/PhysicsPaintStudio.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 3860-3915)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx (lines 280-298)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleColorPicker.test.ts (wiring pins)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts (lines 188-194)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/scattering.test.ts (lines 305-325)
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-CONTEXT.md
  </read_first>
  <action>
Add the capture-order pins for the auto-color seam, run the full gates, and write the SUMMARY.

1. app/src/components/physic-paint/PhysicsPaintStudio.test.ts — in the existing `'passes the pointer event from the capture listener into the Studio intent'` describe (or a new `it` right after the block-gate test) add:
   - `expect(studioView).toContain('onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;');`
   - `expect(studioView).toContain('props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);');`
   - order in raw `studioView`: `blockStart = studioView.indexOf('if (props.blockPaintPointerDown?.(event)) {')`, `autoColorStart = studioView.indexOf('props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);')`, `intentStart = studioView.indexOf('props.onInputIntent?.(event);')` → `expect(autoColorStart).toBeGreaterThan(blockStart); expect(intentStart).toBeGreaterThan(autoColorStart);`.
   - `expect(studio).toContain('onAutoColorSample: handleAquarelleAutoColorSample,');` and the handler block slice from `const handleAquarelleAutoColorSample = useCallback(` to `const handleToggleAquarellePicker = useCallback(` contains `if (!aquarelleAutoColorEnabled.peek()) return;` and contains NO preventDefault / stopPropagation / setPointerCapture token (the handler never consumes the press).
   - New literal gates carry `[HEAD=0 EXPECT==1]` baseline comments where a count is used.

2. Run the gates (vitest run only, never watch; never start the dev server):
   - `pnpm --filter efx-motion-editor exec vitest run`
   - `pnpm --filter @efxlab/efx-watercolor exec vitest run`
   - `pnpm --filter efx-motion-editor run typecheck`

3. Write `.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-SUMMARY.md` per the summary template: status, files changed, the locked decisions + discretion picks (grid-averaging law, UI placement/shape, synchronous pigment sink, guards), gates run + results, count-pin baselines, and the live UAT rows below marked pending (user-side, never claimed done by automation):
   1. Auto-color ON with 16 px over a canvas painted with two distinct colours → paint a stroke across the boundary: the stroke paints in the averaged colour, constant for the whole stroke, and the palette swatch/hex shows it.
   2. Sampling over existing paint includes that paint (visible composite) — sample on a painted stroke vs blank paper.
   3. 2 px / 4 px / 16 px on a two-colour boundary give visibly different sampled colours.
   4. Release, press elsewhere → the next stroke samples the new colour; pressing an empty/transparent area keeps the current colour (never black).
   5. Auto-color OFF → painting behaves exactly as before (no re-sampling, palette unchanged).
   6. The recorded auto-color stroke re-bakes / reloads / replays in the sampled colour.
   7. Persistence: toggle ON + 16 px, close/reopen Studio → the toggle is ON and 16 px is selected, in both the sidebar palette and the detached sheet.
  </action>
  <acceptance_criteria>
    - Capture-order pins exist: `blockStart < autoColorStart < intentStart`; the handler slice starts with the `aquarelleAutoColorEnabled.peek()` early return and carries no consumption API.
    - `pnpm --filter efx-motion-editor exec vitest run` passes; `pnpm --filter @efxlab/efx-watercolor exec vitest run` passes; `pnpm --filter efx-motion-editor run typecheck` passes.
    - SUMMARY written with gates + metrics/pin baselines and the 7 live UAT rows marked pending.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run && pnpm --filter @efxlab/efx-watercolor exec vitest run && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any unrelated suite fails because of the changes; typecheck errors; the auto-color capture call sits before the block gate or after onInputIntent; the handler consumes the press.</fails_when>
  <done>Pins added and green, full app + watercolor suites and tsc green, SUMMARY written with the live UAT rows pending.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| canvas pixels (DOM canvases + store rasters + decoded photos) → sampler → brush colour string | Press-time `getImageData` reads untrusted/unreadable canvases; the output colour flows to the engine pigment, `paintStore.setForeground`, the CSS swatch and the recorded stroke |
| palette UI → persisted auto-color prefs in app-config.json → loaded state | The toggle and grid size cross the file boundary via `LazyStore('app-config.json')`; corrupted values must not select an out-of-range grid |
| pointer event → capture-phase handler | The handler must respect the existing press gates (generated-frame block, Move/Edit, playback, lift/vector pen) and never consume the press |

## STRIDE Threat Register

Threat IDs are unique for this quick task (`T-261217-lze-*`).

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261217-lze-01 | Information disclosure / Tampering | `sampleAquarelleStackColorGrid` reading canvas pixels (`getImageData`) | medium | mitigate | Every layer read is wrapped in try/catch and yields transparent cells on any failure (mirrors `sampleCanvasAtUv` — swallowed, never logged); only the normalized `#rrggbb` leaves the module; a tainted or unreadable canvas yields a null sample, never an exception escaping the pointerdown handler |
| T-261217-lze-02 | Tampering | brush colour string flowing to `engine.setPigment`, `paintStore.setForeground`, CSS swatch, recorded stroke | medium | mitigate | Only `rgbaToHex` output (clamped, rounded, lower-case 6-digit hex) or a photo sampler value re-parsed through the strict `/^#([0-9a-fA-F]{6})$/` regex reaches the colour writes; malformed photo hex is ignored; `handleActiveColorChanged` is the single compare-then-write colour setter |
| T-261217-lze-03 | Tampering | persisted `autoColorEnabled` / `autoColorGridPx` read from `app-config.json` | medium | mitigate | Loader coerces `enabled` with `=== true` and clamps `gridPx` to `2 \| 4 \| 16` (anything else → 4); the setters re-normalize; a corrupted file cannot select an out-of-range grid |
| T-261217-lze-04 | Denial of service | 16×16 grid read at press (256 cells × layers) | low | mitigate | Grid size is bounded by the `2 \| 4 \| 16` union; each layer is read with ONE bounding-box `getImageData(x0, y0, bw, bh)` call (≤ 16×16 px bounding box), never 256 separate calls; all reads are in try/catch |
| T-261217-lze-05 | Spoofing / Elevation of privilege | sampling during blocked presses (generated-frame block, Move/Edit, playback, lift/vector pen) | low | mitigate | The capture seam sits AFTER `blockPaintPointerDown` and BEFORE `onInputIntent`; the handler returns before sampling unless `aquarelleAutoColorEnabled.peek()` and the picker guard set hold (primary button, not playing, not Move/Edit, not lift tool / pen-eraser end, not vector pen / open path edit); the handler returns void and never calls preventDefault/stopPropagation, so the press is never consumed |
| T-261217-lze-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency is introduced by this plan; the package-legitimacy gate applies — a blocking human checkpoint is required before any [ASSUMED]/[SUS] package install (none present in this plan) |
</threat_model>

<verification>
Per-task automated gates are in each `<task>`; phase-level gates:

1. Targeted pins after Task 1:
   `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
   `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/scattering.test.ts`
2. Targeted pins after Task 2:
   `pnpm --filter efx-motion-editor exec vitest run src/lib/paintPreferences.autoColor.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/view/PhysicsPaintPalette.test.ts src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts`
3. Full gates after Task 3:
   `pnpm --filter efx-motion-editor exec vitest run`
   `pnpm --filter @efxlab/efx-watercolor exec vitest run`
   `pnpm --filter efx-motion-editor run typecheck`
4. Live UAT (user-side, after execution; rows listed in Task 3 and the SUMMARY): Auto-color ON 16 px paints in the sampled average constant for the stroke; sampling over paint includes the paint; 2/4/16 differ on a two-colour boundary; release + press elsewhere resamples; empty sample keeps the colour (never black); OFF is unchanged; the recorded stroke re-bakes in the sampled colour; persistence across Studio reopen in both palette mount points.

Count-pin baselines at HEAD (raw source counts, must hold after the plan):

| Pin | Baseline |
|-----|----------|
| `aquarelleColorPicker.ts` import lines (exact array pin, aquarelleColorPicker.test.ts:423-429) | [HEAD=2 EXPECT==2] |
| `exportCanvas('transparent'` in comment-stripped PhysicsPaintStudio.tsx (aquarelleCoverSeamContract.test.ts:192) | [HEAD=2 EXPECT==2] |
| `setPigment(` in AquarelleCanvasLayer.tsx | [HEAD=2 EXPECT==3] |
| `setPigment(pigmentFromHex(` in AquarelleCanvasLayer.tsx (scattering.test.ts equality pin) | [HEAD=2 EXPECT==3] |
| `onColorPick: handleAquarelleColorPick` in PhysicsPaintStudio.tsx (aquarelleColorPicker.test.ts:441) | [HEAD=1 EXPECT==1] |
| `onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;` in PhysicsPaintStudioView.tsx (prop declaration) | [HEAD=0 EXPECT==1] |
| `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` in PhysicsPaintStudioView.tsx (capture call) | [HEAD=0 EXPECT==1] |
| `onAutoColorSample: handleAquarelleAutoColorSample,` in PhysicsPaintStudio.tsx (Studio wiring) | [HEAD=0 EXPECT==1] |
| `sampleAquarelleStackColorGrid` in aquarelleColorPicker.ts | [HEAD=0 EXPECT==1] |
| `registerAquarelleLivePigmentSink(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] |
| `pushAquarelleLivePigment(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] |
| `registerAquarelleLivePigmentSink(` in AquarelleCanvasLayer.tsx | [HEAD=0 EXPECT==1] |
| `pushAquarelleLivePigment(hex)` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] |
| `if (!aquarelleAutoColorEnabled.peek()) return;` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] |
| `'autoColorEnabled'` in paintPreferences.ts | [HEAD=0 EXPECT==1] |
| `'autoColorGridPx'` in paintPreferences.ts | [HEAD=0 EXPECT==1] |
| `aria-label="Auto-color sample size"` in RightPanelColorTab.tsx | [HEAD=0 EXPECT==1] |
| `Auto-color` in RightPanelColorTab.tsx | [HEAD=0 EXPECT==1] |

Note: the `onAutoColorSample` literal appears in PhysicsPaintStudioView.tsx twice after the plan (prop declaration + capture call), each pinned separately above; the Studio wiring literal lives in PhysicsPaintStudio.tsx and is pinned in its own row.
</verification>

<success_criteria>
- All `must_haves.truths` hold, backed by the grid-law unit tests, the state/prefs tests, and the source pins.
- Every locked decision from CONTEXT.md is implemented exactly: screen (CSS) px grid unit, grid centred on the pointer, sampled colour stays on the brush after release, toggle + grid size persisted in `app/src/lib/paintPreferences.ts`.
- Discretion picks are in place and documented in the plan/SUMMARY: premultiplied per-cell average after bottom→top composite; Auto-color row + 2/4/16 px segmented control in `RightPanelColorTab` (both mount points); synchronous live-pigment sink in `AquarelleCanvasLayer`; picker-parity guard set; shared `buildAquarellePickSource` keeping the `exportCanvas('transparent'` count at 2.
- Auto-color OFF (default) is byte-identical to today; the press is never consumed; no brush/tip/deposit law change; no vector anchors; no new stroke-payload field; no new dependency; continuous re-sampling is NOT built (deferred).
- Targeted tests, full app + watercolor suites, and tsc pass; live UAT rows are handed to the user as pending.
</success_criteria>

<output>
Create `.planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-SUMMARY.md` when done
</output>
