# Quick Task 261217-lze: Auto-color — sample the canvas color at press and paint the stroke with it — Research

**Researched:** 2026-12-17
**Domain:** Studio paint — sample the visible canvas composite at pointerdown and paint the stroke with it
**Confidence:** HIGH (all claims read from the live tree this session; no external sources)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Grid unit
- Screen (CSS) px. The 2×2 / 4×4 / 16×16 grid is measured in screen pixels around the cursor, independent of zoom — matches what the artist sees under the pointer. Document-px footprint = screen px ÷ zoom.

#### Grid centre
- On the pointer: the grid is centred exactly on the press position (the first dab lands at the pointer, so the sample matches the paint location).

#### After release
- The sampled color stays on the brush (it is now the brush color) — the palette swatch keeps showing it until the next press samples a new one.

#### Persistence
- The Auto-color toggle + grid size persist in `app/src/lib/paintPreferences.ts`, alongside the other palette prefs.

### Claude's Discretion
- The grid-averaging law: pick ONE — per-layer grid average then composite, or per-pixel composite then average. The pipette's composite law (`sampleAquarelleStackColor`) is the source of truth for the visible composite bottom→top.
- UI placement/shape of the toggle + grid-size choice inside RightPanelColorTab (and both mount points: PhysicsPaintRightPanel.tsx:496 and PhysicsPaintDetachedTabModal.tsx:338).
- How the synchronous pigment is ensured before the first dab (set synchronously via the existing color flow, or verify tick ordering so `engine.setPigment` lands before the first dab) — must keep live = committed parity with no schema change.
- Exact guards wiring (same guards as the picker: primary button, not playing, not Move/Edit armed) and where in the capture-phase pointerdown the sampling runs.

### Deferred Ideas (OUT OF SCOPE)
- Scope: this quick is option 1 only (sample once at press, constant for the stroke). The continuous re-sampling mode ("change color every N px while dragging") is a separate later quick — do NOT build it.
</user_constraints>

## Summary

Auto-color is a pure wiring feature: the sampling *law* exists (the pipette in `aquarelleColorPicker.ts`), the press hook exists (`onPointerDownCapture` on the canvas stack), the color flow exists (`handleActiveColorChanged` → `setSettings.color` → `AquarelleCanvasLayer.colorRef` → per-tick `engine.setPigment`), and the palette seam exists (`RightPanelColorTab`, mounted by both the sidebar and the detached modal). Nothing needs a new package and nothing needs an engine change.

Two research findings are load-bearing. **First, the engine's own pointerdown never reads the pigment** — the first dab reads `this.pigment` inside the engine's next rAF `frame` (`processInput` → `stampScripted`), and the per-rAF `tick` that sets it can be ordered *after* `frame` (the order flips whenever a config setter calls `redraw()` inside the tick). So "verify tick ordering" is NOT a safe guarantee: the sampled pigment must be pushed onto the engine **synchronously in the press path**, before the engine's pointerdown listener completes. **Second, the entire press cost is dominated by `exportCanvas`**, which is a full-document `readPixels` + new-canvas allocation; that happens on *every* enabled press, not just an occasional eyedropper press.

**Primary recommendation:** add a grid sampler `sampleAquarelleStackColorGrid` that reuses the pipette's per-pixel composite law and averages the N² composed straight-alpha cells by alpha weight (premultiplied mean); trigger it from a **new non-consuming** `onAutoColorSample` callback in the existing capture-phase handler (after `blockPaintPointerDown`, before `onInputIntent`); push the resulting hex synchronously to the engine through an app-owned sink (mirroring `registerAquarelleBrushDefaultsColorSink`), never by widening `AquarelleEnginePort`; persist toggle + grid px through `paintPreferences.ts`, with runtime state as module-level signals.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Auto-color state (toggle, grid px) | Client state (module signals + LazyStore prefs) | — | Shared by palette UI and the Studio press handler without prop drilling |
| Grid sampling law | Client pure module (`aquarelleColorPicker.ts`) | — | Same compositing law as the pipette; all source canvases are client-side |
| Press-time trigger | Client capture-phase DOM handler (`PhysicsPaintStudioView` → `PhysicsPaintStudio`) | — | Must run before the engine's own canvas pointerdown listener |
| Synchronous pigment hand-off | Engine layer (`AquarelleCanvasLayer` sink) | Studio app-state (`aquarelleRecordState.ts`) | `engine.setPigment` is engine state the layer already owns; the sink is app-owned wiring |
| Toggle + grid UI | Client component (`RightPanelColorTab`) | — | One component, two mounts — the seam is the component itself |

## Standard Stack

No new packages. Everything needed already ships:

| Library | Version | Purpose | Why Standard |
|---|---|---|---|
| `preact` / `@preact/signals` | 11.3.0 / 2.12.0 (`app/package.json`) | signals for the shared toggle/grid state; Preact component render | Project mandate (`efx-preact-reactivity`: signals, no `useState` for shared state) |
| `@tauri-apps/plugin-store` (`LazyStore`) | existing | persist toggle + grid px in `app-config.json` | Same store the palette prefs use (`paintPreferences.ts`) |

**Package Legitimacy Audit:** N/A — no new external packages are installed by this quick.

## Architecture Patterns

### Pattern 1 — Grid sampling law (RECOMMENDED: per-pixel composite, then alpha-weighted average)

`sampleAquarelleStackColor` is the source of truth (`app/src/components/physic-paint/view/aquarelleColorPicker.ts:212-285`): it normalises the pointer through the shell rect, gathers layers bottom→top (photo wins outright; else beneath composite, cached base, live transmittance, reference ghost), folds them with straight-alpha source-over (`compositePickLayers`), and returns `null` below `PICK_MIN_ALPHA`:

```ts
// aquarelleColorPicker.ts:243-246, :284-285
const u = (input.clientX - rect.left) / rect.width;
const v = (input.clientY - rect.top) / rect.height;
if (u < 0 || u > 1 || v < 0 || v > 1) return null;
...
const composed = compositePickLayers(layers);
return composed.a < PICK_MIN_ALPHA ? null : rgbaToHex(composed);
```

`sampleCanvasAtUv` is a 1×1 read (`aquarelleColorPicker.ts:182`) — `[VERIFIED: app/src/components/physic-paint/view/aquarelleColorPicker.ts:182-188]`:

```ts
const px = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
const py = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
...
const data = context.getImageData(px, py, 1, 1).data;
```

**Pick per-pixel composite then average** (the discretion call). Straight-alpha compositing is nonlinear, so "average each layer then composite" does not commute with the pipette's law. The grid average is the **alpha-weighted (premultiplied) mean of the N² composed cells** — a transparent cell must not drag RGB toward black (`rgba` of a transparent pixel is `0,0,0,0`):

- Grid box in UV: centred on the press point, half-width = `(N/2) / rect.width` (CSS px), half-height = `(N/2) / rect.height`. Cells are `N` columns × `N` rows; for cell `(i, j)` the centre is `clientX - N/2 + i + 0.5`, `clientY - N/2 + j + 0.5`.
- Per canvas: **one `getImageData(x0, y0, bw, bh)` bounding-box read per layer** (not N² single-pixel reads), clamped to the canvas' own `width`/`height` — a layer canvas maps UV to *its own* resolution (engine export `dw×dh`, beneath raster, cached base).
- Per cell: fold the same layer order with `compositePickLayers` (transmittance layers go through `transmittancePixelToPigment` per cell — the 1×1 path's `sampleTransmittanceCanvasAtUv` does the same). A photo cell (`photoSampler(u,v)` non-null) contributes the photo hex as an opaque layer at that cell (photo-wins, matching the 1×1 law).
- Average: `sumA = Σ a`, `avgA = sumA / N²`; `avgChannel = Σ(c·a) / sumA`. `avgA < PICK_MIN_ALPHA` → `null` → keep the current brush colour (never `#000000`). Output through `rgbaToHex` (clamped, rounded, lowercase `#rrggbb` — `[VERIFIED: app/src/components/physic-paint/view/aquarelleColorPicker.ts:165-171]`: `"The ONLY color string that may reach a CSS style or the engine color ... (threat T-261030-02)"`).
- Cells outside the shell (`u`/`v` out of [0,1]) are skipped; an all-outside press returns `null`.
- Leave the 1×1 `sampleAquarelleStackColor` byte-identical. A shared `resolvePickLayerSources(...)` helper extracted from its body is fine; the 1×1 result must not change.

**Screen-px → document space (Q1):** zoom grows the shell by real CSS size and pan is a translate on an ancestor — `[VERIFIED: app/src/components/physic-paint/view/physicsPaintCanvasZoom.ts:10-13]`: `"Zoom grows the shell by REAL CSS size; the pan is a translate on an ancestor layer. A scale transform would double-scale every client-rect-derived mapping (canvasBounds, pointer ratios, the picker, the brush ring), so it is forbidden here."` So the shell's `getBoundingClientRect()` already encodes zoom and pan; `u = (clientX - rect.left) / rect.width` converts a CSS-px grid to UV with no zoom maths, and the document-px footprint `N / zoom` falls out automatically.

### Pattern 2 — Synchronous pigment before the first dab (Q3)

What the code actually does:

- The engine's pointerdown does **not** read pigment — `[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:3515-3547]`: it builds the stroke with `pigFrom: null, pigTo: null,` (`:3535`) and calls `this.pushSample(e);` (`:3544`); the queued sample carries no `pig`.
- The **first dab** happens in `processInput` on the engine's next rAF `frame` — `[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:3809-3810]`:
  ```ts
  s.pigFrom = s.pigTo = q.pig ?? null;
  this.stampScripted(s, q.x, q.y, s.pr, 0, 0, 1, 0, q.w, 1);
  ```
  With `pigFrom`/`pigTo` null, `pigmentAt` returns null (`Engine.ts:3685-3688`) and `stampScripted` falls through to `this.stamp(...)`, which reads **`this.pigment`** (`Engine.ts:3718-3721`: `"Null means no per-sample colour: the dab keeps this.pigment (the stroke's base pigment)"`).
- `setPigment` is a plain assignment — `[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:2548]`: `setPigment(p: Pigment) { this.pigment = p; }`
- The layer sets the pigment per rAF `tick` — `[VERIFIED: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:1427]`: `engine.setPigment(pigmentFromHex(colorRef.current));` — and `colorRef.current` is updated in the render body (`:686`: `colorRef.current = props.color ?? '#103c65';`), which Preact applies in the microtask after `setSettings` — i.e. after the capture handler, before the next rAF.
- **The tick-ordering race:** both the layer tick and the engine `frame` register rAF callbacks. A config setter that calls `redraw()`→`schedule()` inside the tick registers the engine's next frame *before* the tick re-registers at `:1451` (`raf = requestAnimationFrame(tick);`), flipping the order to `[frame, tick]` for as long as those setters fire — then the first dab reads the **previous** pigment. Relying on the tick is fragile; do not.

**Recommendation — set pigment synchronously in the press path.** The Studio's capture-phase stack handler runs before the engine's canvas pointerdown listener (capture descends stack → target; the picker already relies on this, `PhysicsPaintStudioView.tsx:282-284` comment: `"the picker consumes the press at the capture phase — before beginRotoFrameEdit and before the engine/stroke-overlay listeners below"`). The engine port must not grow — `[VERIFIED: app/src/components/physic-paint/engine/aquarelleEnginePort.ts:11-14]`: `"Do NOT widen this interface. Every member here is a member Roto or the Studio provably needs; anything else belongs to app-owned state (aquarelleRecordState, the cached reference frame, the durable base), never to the engine."` Use the established app-owned sink idiom instead (`aquarelleRecordState.ts:499-518`, `registerAquarelleBrushDefaultsColorSink`: last registration wins, unregister clears only if still current):

- Add `registerAquarelleLivePigmentSink((hex: string) => void)` + a `pushAquarelleLivePigment(hex)` caller to `aquarelleRecordState.ts`.
- `AquarelleCanvasLayer` registers the sink in its engine-attach path (next to `engine.setPigment(...)` at `:945`): `(hex) => engine.setPigment(pigmentFromHex(hex))`.
- The Studio's auto-color handler computes the hex, then synchronously: `handleActiveColorChanged(hex); paintStore.setForeground(hex); pushAquarelleLivePigment(hex);` — all before the event reaches the engine's pointerdown.

The recorded stroke already carries `color: colorRef.current` at stroke end (`AquarelleCanvasLayer.tsx:836`, vector commit `:733`) — Preact has rendered by pointerup, so no schema change and live = committed parity holds once the first dab's pigment is right.

### Pattern 3 — Non-consuming capture-phase seam (Q5)

The capture handler today (`[VERIFIED: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx:283-297]`):

```tsx
onPointerDownCapture={(event) => {
  if (props.onColorPick?.(event, event.currentTarget as HTMLElement)) {
    event.preventDefault(); event.stopPropagation(); return;
  }
  if (props.blockPaintPointerDown?.(event)) {
    event.preventDefault(); event.stopPropagation(); return;
  }
  props.onInputIntent?.(event);
}}
```

Add `onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;` and call `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` **after** the `blockPaintPointerDown` gate and **before** `onInputIntent` — it must NOT `preventDefault`, `stopPropagation` or return (the press still paints). Placing it after the block gate means a generated in-between press is consumed before sampling (no wasted full export, no phantom color). The picker's consumed path already returned, so picker beats auto-color when armed.

The Studio handler `handleAquarelleAutoColorSample(event, stack)` mirrors `handleAquarelleColorPick`'s plumbing (`PhysicsPaintStudio.tsx:2825-2883`: `aquarelleEnginePortRef.current?.exportCanvas('transparent', false)`, `physicPaintStore.getFlattenedFrameExcluding(...)` → `beneathCanvas` only when `record && !record.transmittance`, `createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight)`) but samples the grid. Wire `onAutoColorSample: handleAquarelleAutoColorSample` into the `canvasStack` memo props (`:11899` area) and its dependency array (`:11806`).

**Guard predicate (Q5)** — mirror the picker (`PhysicsPaintStudio.tsx:2829-2832`: `event.button !== 0`, `aquarelleSelectMode.peek()`, `isPlaying`) plus the gesture exclusions the engine resolves later:

- not enabled → return immediately (first line, before any work — Auto-color OFF is then byte-identical and costs zero);
- `event.button !== 0`;
- `aquarelleSelectMode.peek()` (Move/Edit armed) or `isPlaying`;
- lift gestures: `aquarelleActiveTool.peek() === 'lift'` or the pen eraser `event.pointerType === 'pen' && (event.buttons & 32) === 32` (same test as `AquarelleCanvasLayer.tsx:1228-1229`);
- vector host: `vectorPenActive.peek() || pathEditMutationId.peek() !== null` (`vectorPathLatches.ts:25,28`).
- every read via `.peek()` — the Studio render body must never subscribe.

### Pattern 4 — State, UI and persistence (Q5, Q6)

- **Runtime state — signals** (not `useState`; `efx-preact-reactivity` rule 2): a small module (e.g. new `aquarelleAutoColor.ts` beside the picker latches) exporting `aquarelleAutoColorEnabled = signal(false)` and `aquarelleAutoColorGridPx = signal<2 | 4 | 16>(4)`, with **compare-then-write** setters (`if (sig.peek() === next) return; sig.value = next;`) and a load helper. Validate the persisted grid px against `{2, 4, 16}` on load (a corrupted pref must never drive an unbounded N² loop) — clamp to the default otherwise.
- **Persistence** in `app/src/lib/paintPreferences.ts` via the existing `LazyStore('app-config.json')` (`paintPreferences.ts:1-3`): new `loadAutoColorPreferences` / `saveAutoColorPreferences`, same shape as the existing load/save pairs (`paintPreferences.ts:10-54`). Keys e.g. `autoColorEnabled`, `autoColorGridPx`.
- **UI inside `RightPanelColorTab`** — one component, both mounts (`PhysicsPaintRightPanel.tsx:496`, `PhysicsPaintDetachedTabModal.tsx:338`), so both get the control for free. Put the toggle + 3-way grid-size control next to the palette block (below the swatch grid / above it — planner's layout call). Reuse existing idioms: the toggle row (`RightPanelOnionMotionTabs.tsx`: `physics-paint-onion-toggle-row` + `<input type="checkbox">`), segmented buttons (`PaperPicker.tsx:93,326`: `physics-paint-segmented-row` / `physics-paint-segmented-button`). **Sentence-case copy** ("Auto-color", "2 px", "4 px", "16 px") — check the global `button { text-transform: uppercase }` rule in `physicsPaintStudio.css` and opt out on any labeled button (rule 10). Read the signal with `.value` in the component (it must re-render on change); write through the compare-then-write setter and fire `void saveAutoColorPreferences(...)`.
- **Hydration:** RightPanelColorTab's mount effect already loads prefs (`RightPanelColorTab.tsx:54-64`, `void loadRecentColors()...`); hydrate the auto-color signals there the same way. Setters are idempotent, so a remount is harmless.

### Anti-Patterns to Avoid

- **Widening `AquarelleEnginePort`** with a pigment setter — the interface says "Do NOT widen"; use the app-owned sink.
- **Relying on the rAF tick ordering** to set the first-dab pigment — order flips under `redraw()`-calling setters.
- **Unweighted straight-alpha averaging** (or per-layer average then composite) — transparent cells bias RGB to black and the composite laws do not commute.
- **Consuming the press** in the auto-color seam (`preventDefault`/`stopPropagation`/`return true`) — the stroke must still paint.
- **Sampling before the block gate or when Auto-color is OFF** — no full `exportCanvas` unless a guard-passing enabled press needs it.
- **Reading signals via `.value` inside `PhysicsPaintStudio`** — subscribe the whole tree; use `.peek()`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| Visible-composite sampling | a new compositor or second color law | the pipette's law in `aquarelleColorPicker.ts` (`compositePickLayers`, `transmittancePixelToPigment`, `rgbaToHex`, `PICK_MIN_ALPHA`) | the pipette is the source of truth; `rgbaToHex` is the normalized color boundary (T-261030-02) |
| Persistence | a new store/file | `LazyStore('app-config.json')` helpers in `paintPreferences.ts` | one prefs file shared with the palette |
| Engine pigment access | a new port method | sink registry in `aquarelleRecordState.ts` (mirror `registerAquarelleBrushDefaultsColorSink`) | port says "Do NOT widen this interface" |
| Photo-under-pointer sampling | inline pixel math | `createPhotoPickSampler(...)` (`aquarellePhotoPick.ts`) | same photo-wins placement math as the picker |

## Common Pitfalls

### Pitfall 1: First dab paints in the previous colour
**What goes wrong:** the stroke starts in the old colour, then the tick flips the pigment mid-stroke.
**Why it happens:** the first sample is consumed inside the engine's rAF and reads `this.pigment`; if the engine's `frame` is registered before the layer's `tick` (redraw-triggered flip), the tick's `setPigment` lands one frame too late.
**How to avoid:** push the pigment synchronously via the sink in the capture handler (Pattern 2).
**Warning signs:** the first stroke after a pick is stale; the second stroke is right.

### Pitfall 2: Full-document `exportCanvas` on every press
**What goes wrong:** press latency/GC while Auto-color is ON.
**Why it happens:** `exportCanvas('transparent', false)` calls `readback` (full `gl.readPixels(0, 0, dw, dh)`) and allocates a new `dw×dh` canvas + `ImageData` + row copy each call (`Engine.ts:2626-2656`, `:3458-3477`).
**How to avoid:** call it only behind the enabled + guard checks; one bounding-box `getImageData` per layer (not per cell). Accept the cost as the picker's for this quick and measure in live UAT; a bounded-rect engine read is a later optimisation.
**Warning signs:** visible pause on press on large working canvases.

### Pitfall 3: Transparent cells darken the average
**What goes wrong:** the averaged color reads near black over mostly-empty areas.
**Why it happens:** canvas transparent pixels are `0,0,0,0`; a plain RGB mean pulls toward black.
**How to avoid:** premultiplied/alpha-weighted mean; `avgA < PICK_MIN_ALPHA` → `null` → keep current colour.

### Pitfall 4: Grid mapped through the wrong rect
**What goes wrong:** the sampled region drifts at non-1:1 zoom or under pan.
**Why it happens:** mapping against the engine canvas' CSS box or dividing by zoom again.
**How to avoid:** always normalise through `.demo-canvas-shell`'s `getBoundingClientRect()` (the picker's formula); each layer canvas maps UV to its own pixel size.

### Pitfall 5: Capture-order test pins
**What goes wrong:** existing source pins break, or a new seam is placed where the pin forbids.
**Why it happens:** `PhysicsPaintStudio.test.ts:3877-3882` pins `captureStart < pickStart < intentStart`, `:3904-3907` pins `blockPaintPointerDown < onInputIntent`, and `aquarelleColorPicker.test.ts:441` pins `onColorPick: handleAquarelleColorPick`.
**How to avoid:** insert `onAutoColorSample` between block and intent; add a pin for the new position; keep the pick wiring untouched.

## Code Examples

Grid sampler skeleton (new export in `aquarelleColorPicker.ts`, reusing the module's helpers):

```ts
// Bounding-box read per layer; one composed PickRgba per cell.
function sampleCanvasGridAtUv(
  canvas: HTMLCanvasElement | null,
  u0: number, v0: number, u1: number, v1: number,
  n: number,
): Array<PickRgba | null> {
  if (!canvas) return new Array(n * n).fill(null);
  const { width, height } = canvas;
  if (!(width > 0) || !(height > 0)) return new Array(n * n).fill(null);
  const x0 = Math.min(width - 1, Math.max(0, Math.floor(u0 * width)));
  const x1 = Math.min(width - 1, Math.max(0, Math.floor(u1 * width)));
  const y0 = Math.min(height - 1, Math.max(0, Math.floor(v0 * height)));
  const y1 = Math.min(height - 1, Math.max(0, Math.floor(v1 * height)));
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return new Array(n * n).fill(null);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const data = context.getImageData(x0, y0, bw, bh).data;
    const cells: Array<PickRgba | null> = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = Math.min(bw - 1, Math.floor(((i + 0.5) / n) * bw));
      const cy = Math.min(bh - 1, Math.floor(((j + 0.5) / n) * bh));
      const o = (cy * bw + cx) * 4;
      cells.push({ r: data[o] ?? 0, g: data[o + 1] ?? 0, b: data[o + 2] ?? 0, a: (data[o + 3] ?? 0) / 255 });
    }
    return cells;
  } catch {
    return new Array(n * n).fill(null);
  }
}

// Alpha-weighted mean of the composed cells → normalized hex or null (empty sample).
function averageComposedCells(cells: Array<PickRgba | null>, total: number): string | null {
  let sa = 0, sr = 0, sg = 0, sb = 0;
  for (const c of cells) { if (!c) continue; sa += c.a; sr += c.r * c.a; sg += c.g * c.a; sb += c.b * c.a; }
  if (sa <= 0 || sa / total < PICK_MIN_ALPHA) return null;
  return rgbaToHex({ r: sr / sa, g: sg / sa, b: sb / sa, a: sa / total });
}
```

Press-time flow (Studio capture handler → sink):

```ts
const handleAquarelleAutoColorSample = useCallback((event: PointerEvent, stack: HTMLElement): void => {
  if (!aquarelleAutoColorEnabled.peek()) return;
  if (event.button !== 0) return;
  if (aquarelleSelectMode.peek()) return;
  if (isPlaying) return;
  const tool = aquarelleActiveTool.peek();
  const penEraser = event.pointerType === 'pen' && (event.buttons & 32) === 32;
  if (tool === 'lift' || penEraser) return;
  if (vectorPenActive.peek() || pathEditMutationId.peek() !== null) return;
  const hex = sampleAquarelleStackColorGrid({
    stack, clientX: event.clientX, clientY: event.clientY,
    gridPx: aquarelleAutoColorGridPx.peek(),
    paintCanvas, beneathCanvas, photoSampler,
  });
  if (hex === null) return; // empty sample → keep current colour
  handleActiveColorChanged(hex);
  paintStore.setForeground(hex);
  pushAquarelleLivePigment(hex); // synchronous engine.setPigment through the layer sink
}, [handleActiveColorChanged, isPlaying, currentFrame]);
```

Layer sink registration (mirror `registerAquarelleBrushDefaultsColorSink`, `aquarelleRecordState.ts:499-518`):

```ts
// aquarelleRecordState.ts — last registration wins; unregister only if still current
export type AquarelleLivePigmentSink = (hex: string) => void;
let livePigmentSink: AquarelleLivePigmentSink | null = null;
export function registerAquarelleLivePigmentSink(sink: AquarelleLivePigmentSink): () => void {
  livePigmentSink = sink;
  return () => { if (livePigmentSink === sink) livePigmentSink = null; };
}
export function pushAquarelleLivePigment(hex: string): void { livePigmentSink?.(hex); }

// AquarelleCanvasLayer.tsx (next to engine.setPigment at :945)
registerAquarelleLivePigmentSink((hex) => engine.setPigment(pigmentFromHex(hex)));
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Prefs keys named `autoColorEnabled` / `autoColorGridPx` | Pattern 4 | none today (no other reader); naming only |
| A2 | One live Aquarelle engine layer per Studio, so the last-wins sink targets the engine that hears the pointerdown | Pattern 2 | wrong engine pigmented if several layers mount; gate registration to the live engine in the attach effect |
| A3 | Default grid size 4×4 when nothing is persisted | Pattern 4 | cosmetic default; see Open Questions |

## Open Questions

1. **Default grid size on a fresh profile** — no value mandated. Recommendation: 4×4 (16 samples, middle of the three).
2. **Does "available on all brushes" include `water` and `pen`?** — recommended guard samples for every paint-producing tool (brush, watercolor, water, pen) and excludes `lift` / pen-eraser; confirm during live UAT.
3. **`exportCanvas` cost per enabled press** — accepted as the picker's cost for this quick; if live UAT shows a press pause, a bounded-rect engine readback is the follow-up (out of scope here).

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 2.1.9 (`app/package.json`) |
| Config file | `app/vitest.config.ts` |
| Quick run command | `pnpm --filter efx-motion-editor exec vitest run <test-file>` |
| Full suite command | `pnpm --filter efx-motion-editor exec vitest run` |

### Phase Requirements → Test Map
No requirement IDs were supplied for this quick. Behaviours to pin (tests-first — `tdd_mode: true`):

| Behaviour | Test Type | Automated Command | File Exists? |
|-----------|-----------|-------------------|--------------|
| Grid average law: per-pixel composite → alpha-weighted mean; empty sample → null; clamping; CSS-px box → UV | unit (synthetic 2D canvases) | `pnpm --filter efx-motion-editor exec vitest run aquarelleColorPicker.test.ts` | ❌ Wave 0 (extend `aquarelleColorPicker.test.ts`) |
| Capture order: auto-color seam after `blockPaintPointerDown`, before `onInputIntent`; non-consuming | source pin | same file as existing pins (`PhysicsPaintStudio.test.ts:3877-3907`) | ❌ Wave 0 (extend `PhysicsPaintStudio.test.ts`) |
| Studio wiring: `onAutoColorSample: handleAquarelleAutoColorSample`; `pushAquarelleLivePigment` after `setForeground` | source pin | `pnpm --filter efx-motion-editor exec vitest run PhysicsPaintStudio.test.ts` | ❌ Wave 0 |
| Prefs round-trip + grid-px clamp to `{2,4,16}` | unit | `pnpm --filter efx-motion-editor exec vitest run paintPreferences*.test.ts` (mock pattern as `PhysicsPaintRightPanel.test.ts:121`) | ❌ Wave 0 |
| Auto-color OFF → handler returns before `exportCanvas` (byte-identical path) | source pin | `PhysicsPaintStudio.test.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** the targeted test file(s) above
- **Per wave merge:** `pnpm --filter efx-motion-editor exec vitest run`
- **Phase gate:** full suite green + `pnpm --dir app exec tsc --noEmit` before UAT

### Wave 0 Gaps
- [ ] `aquarelleColorPicker.test.ts` — grid-law unit tests (new describe block)
- [ ] `PhysicsPaintStudio.test.ts` — capture-order pin + wiring pin
- [ ] prefs test for the new loader/saver + grid clamp
- [ ] live UAT row: Auto-color ON (2/4/16) → press over colour → stroke paints in sampled colour, palette swatch shows it; empty-area press keeps current colour; OFF unchanged

## Security Domain

`security_enforcement` is absent from `.planning/config.json` → enabled.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | local desktop app, no auth surface |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | reuse `rgbaToHex` (clamped rounded lowercase `#rrggbb`, T-261030-02); clamp persisted `gridPx` to the union `2 \| 4 \| 16` on load and in the setter |
| V6 Cryptography | no | — |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Oversized grid from tampered prefs → N² loop | Denial of Service | union validation `{2,4,16}` on load and setter; default 4 |
| Un-normalized color string reaching CSS/engine | Tampering | only `rgbaToHex` output leaves the sampler (`#rrggbb`) |

## Project Constraints (from CLAUDE.md)

- Use the project-local GSD install from `.claude/gsd-core`. **Do not run the dev server** (the artist runs it).
- Tests: **vitest run only — never watch mode**; never repeat this constraint in prompts.
- Load the Studio paint skill family before changing paint-governing code (`efx-studio-paint` router; paint-affecting changes are governed by the one dab law — no laws change here, only sampling/wiring).
- Preact + `@preact/signals` only — consult `efx-preact-reactivity` (signals over `useState` for shared state, compare-then-write setters, identity-stable deps, `.peek()` in handlers, no render-body signal writes, sentence-case UI copy).
- Beads issue tracking (`bd`), no TodoWrite/markdown TODOs; Beads artifacts committed with the work.
- Git index lock recovery: `lsof .git/index.lock` first; only a stale lock may be removed.

## Sources

### Primary (HIGH confidence)
- `app/src/components/physic-paint/view/aquarelleColorPicker.ts:100-285` — sampling law, composite helpers, conversion, `PICK_MIN_ALPHA`
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx:87-96, 283-297` — capture handler & prop types
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx:2784-2794, 2825-2883, 11806, 11899` — color sink, pick handler, canvasStack wiring
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:657, 686, 733, 836, 945, 1222-1263, 1425-1429, 1451-1453` — colorRef flow, record color, lift gate, tick pigment
- `packages/efx-watercolor/src/playground/Engine.ts:2548, 3515-3547, 3598-3629, 3685-3721, 3805-3821, 2626-2633, 3458-3477, 6547-6559` — setPigment, pointerdown, first-dab pigment read, export/readback, schedule/frame
- `app/src/components/physic-paint/engine/aquarelleEnginePort.ts:1-127` — narrow port contract ("Do NOT widen")
- `app/src/lib/paintPreferences.ts:1-54`, `app/src/components/physic-paint/view/RightPanelColorTab.tsx:1-64, 330-375`, mounts `PhysicsPaintRightPanel.tsx:496`, `PhysicsPaintDetachedTabModal.tsx:338`
- `app/src/components/physic-paint/view/physicsPaintCanvasZoom.ts:1-45` — zoom/pan model
- `app/src/components/physic-paint/view/aquarelleRecordState.ts:495-518` — sink registry idiom; `vectorPathLatches.ts:25-28`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts:3877-3907`, `aquarelleColorPicker.test.ts:441` — existing pins

### Secondary (MEDIUM confidence)
- None — no web sources consulted.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Sampling law & grid conversion: HIGH — every helper and the zoom/rect model read verbatim
- Synchronous pigment & rAF ordering: HIGH — engine source read; ordering race derived from `schedule`/rAF re-registration lines
- Guards/UI seam: HIGH — capture handler and mounts read verbatim; UI shape is a layout choice
- Perf of per-press `exportCanvas`: MEDIUM — mechanism verified, user-perceived latency unmeasured

**Research date:** 2026-12-17
**Valid until:** stable until the next Studio paint change (no expiry pressure)
