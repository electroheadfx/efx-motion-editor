---
phase: 261130-lxs
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/canvas/transformHandles.ts
  - app/src/components/physic-paint/view/scriptStrokeLasso.ts
  - app/src/components/physic-paint/view/scriptStrokeLasso.test.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
autonomous: true
requirements: [261130-lxs]
estimate:
  tokens: 34000
  raw_tokens: 68000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "In Studio Select (Move/Edit, A) mode, pressing on EMPTY canvas and dragging draws a dashed freehand loop; releasing selects every stroke of the current edit frame whose WHOLE visible footprint lies inside the loop — every point inflated by half the brush size, an Eraser by its listed ribbon/hit radius — honoring the active type filter, vector strokes included."
    - "Lasso modifiers match the shipped clicks: a plain drag REPLACES the selection, Shift-drag ADDS, Cmd/Ctrl-drag TOGGLES; a release that never crossed the 3px drag threshold stays a click (plain empty clear, additive empty keeps), and a loop with fewer than 3 points commits nothing and leaves the selection untouched."
    - "A drag starting ON a stroke still performs the existing drag-move, and a press on a transform handle still wins; Alt+empty and the hover cursors are unchanged."
    - "Esc or pointercancel during a lasso discards the loop and leaves the selection untouched; Escape is consumed by the in-flight gesture only (one Escape, one layer) and passes through untouched when no lasso is armed."
    - "Selection only: no script mutation, no engine call, no AQTL/cache/stack/hit-test change. The ONLY selection write happens on pointerup (one commit), and the in-drag loop preview is a display-only signal read by the overlay leaf alone."
  artifacts:
    - app/src/components/physic-paint/view/scriptStrokeLasso.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/view/scriptStrokeLasso.test.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
  key_links:
    - from: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      to: app/src/components/physic-paint/view/scriptStrokeEdition.ts
      via: "the lasso preview signal (set on pointermove, cleared on release/cancel) and the ONE commit helper called on pointerup — the shipped drag/transform preview pattern, never an effect"
    - from: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "the optional port member lassoSelect: the overlay asks the active module for the inside ids and never lists or resolves stroke geometry itself"
    - from: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      to: app/src/components/physic-paint/view/scriptStrokeLasso.ts
      via: "the containment law: the adapter maps the shipped listing entries (frame, non-deleted, active filter) through strokeFootprintInsideLoop, using entry.hitRadiusPx for a lift and half the recorded brush size for paint"
    - from: app/src/components/physic-paint/view/scriptStrokeLasso.ts
      to: app/src/components/canvas/transformHandles.ts
      via: "pointInPolygon (even-odd ray casting) decides containment; the one signature widening to a readonly polygon is the only change in that shared file"
---

<objective>
Add a freehand LASSO selection gesture to the Studio Move/Edit (Select, A) surface: press on EMPTY canvas, drag a freehand loop, release — every stroke of the current edit frame whose whole visible footprint lies inside the loop joins the selection under the shipped click modifiers (plain replaces, Shift adds, Cmd/Ctrl toggles).

Purpose: the shared script-edition overlay (ScriptStrokeOverlay) already ships click/Cmd/Shift selection, drag-move, transform handles and delete; the only missing gesture is the loop. The artist currently has to click strokes one by one (or Shift+A the whole frame) to pick a region.

Output: one pure containment module, one optional edition-port member plus the aquarelle adapter, and one gesture path in the shared overlay with a dashed in-drag preview and a single selection commit on release.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `app/src/components/canvas/transformHandles.ts` (ONE signature widening only)
- `app/src/components/physic-paint/view/scriptStrokeLasso.ts` (new)
- `app/src/components/physic-paint/view/scriptStrokeLasso.test.ts` (new)
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts`
- `app/src/components/physic-paint/view/scriptStrokeEdition.test.ts`
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts`
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx`
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts` (new)

Do NOT touch, for any reason:
- `PhysicsPaintStudio.tsx`, `AquarelleCanvasLayer.tsx`, `AquarelleStrokeOverlay.tsx`. The port spread (`...aquarelleScriptStrokeEditionPort`) already carries every member — after Task 2 wires `lassoSelect` there, both the Studio registration and the watercolor adapter inherit it with zero call-site edits.
- `hitTestAquarelleStroke`, `matchesAquarelleStrokeFilter`, `aquarelleStrokeTypeFilter` or its setter, stack positions, ribbons/bands, bounds, the record seam (`aquarelleRecordState.ts`), the AQTL codec, the engine, captures, caches, export.
- The inline editor's select tool, rectangle marquee, other modules, cross-frame selection (explicitly out of scope).
- The shipped overlay pins in `PhysicsPaintStudio.test.ts` must stay GREEN unchanged, notably: the exact mount-condition line `if (!selectMode && !moveArmed && drag === null && transformPreview === null) return null;` (keep it byte-identical — a lasso only arms while Select mode is on, and leaving Select clears the preview), `selectScriptStrokeAt(`, `DRAG_THRESHOLD_PX`, the pointer-capture calls, and the no-hook source pins on the overlay (the new Esc handling is an imperative gesture-scoped window listener, exactly like `usePhysicsPaintRailSetDrag`).

# Current tree facts (verified 2026-11-30, branch dev)

- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx:76` — `DRAG_THRESHOLD_PX = 3`. Gesture union at :78-101 (`ScriptDragGesture` / `ScriptTransformGesture`, `started` flips in pointermove at :292-295). `handlePointerDown` at :188; the handle hit wins over the stroke hit at :196; Alt branch at :220; Cmd/Ctrl branch at :228; Shift branch at :235; the EMPTY-hit branch at :241-246 currently calls `selectScriptStrokeAt(point, playFrame, size, props.port)` immediately at pointerdown. `handlePointerUp` at :322; `handlePointerCancel` at :353. The SVG is pointer-null; the root div owns the pointer while interactive.
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts` — `CanvasPoint` at :35; `scriptSelectedStrokeIds` at :315 with compare-then-write helpers :329-367; `setScriptSelectMode` at :369-379 (clears selection, drag and transform on OFF); `ScriptStrokeDrag` + `scriptStrokeDrag` + `setScriptStrokeDrag` + `clearScriptStrokeDrag` at :387-431 (the exact pattern to copy for the loop preview); `distanceToSegmentPx` at :485-500 (reuse it, do not re-derive); `ScriptStrokeEditionPort` at :588-610.
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` — `AQUARELLE_STROKE_FILTER_DEFAULT = 'paint'` at :137 and `aquarelleStrokeTypeFilter` at :143 (the overlay port reads it LIVE, so the lasso must too); `strokeRadiusPx` at :446 (the HIT floor — the lasso law is different, see the laws below); `listSelectableAquarelleStrokes` at :509 (frame + non-deleted + filter scoping; lift entries carry `hitRadiusPx` — the ribbon's max support — and paint entries carry decimated `pointsPx` "for rendering only"); `aquarelleStrokePointsPx` at :438 maps EVERY recorded point; `aquarelleScriptStrokeEditionPort` at :681-690.
- `app/src/components/canvas/transformHandles.ts:315-334` — `pointInPolygon(point: Point, polygon: Point[]): boolean` is the shipped even-odd ray-casting law (works for concave and self-intersecting rings; `< 3` points returns false).
- Test harness precedent: `app/src/components/physic-paint/engine/VectorPathOverlay.test.ts` materializes vnode trees with NO DOM (`materialize`/`render`/`walk`/`nodesWithTestId` at :120-180), mocks `preact/hooks` (`useRef: (initial) => ({ current: initial })`), and dispatches handlers directly; `pointerEvent(x, y, overrides)` at :220 carries `currentTarget.getBoundingClientRect` = the full canvas, a capture trio and `preventDefault` spies. Copy that small harness into the new overlay test file (do not import test files from each other).
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts` fixtures: `SHEET = { width: 400, height: 200 }` at :131, `point()`/`stroke()` at :150-190 (uv y is UP: `(1 - y) * height`), `recordAquarelleStroke(id, stroke, 'frame-key')`, `markAquarelleStrokeDeleted`, `resetAquarelleStrokeFineFilters()` in beforeEach.
- `app/src/components/physic-paint/view/scriptStrokeEdition.test.ts` — `fakePort` at :77-96 (an OPTIONAL new port member keeps it compiling), effect-counter compare-then-write tests, `afterEach` resets the module signals.

# Laws to implement (one law each, no overloading)

1. **Containment law (pure).** `strokeFootprintInsideLoop(pointsPx, radiusPx, loopPx)` is true only when: the loop has >= 3 points, the stroke has >= 1 finite point, and EVERY stroke point satisfies BOTH (a) `pointInPolygon(point, loopPx)` is true (even-odd — handles concave and self-intersecting loops), and (b) the point's distance to every loop edge (the closing edge included) is >= radiusPx. A radius of 0/absent means the centerline law (perimeter test only). One point outside → false. This is the literal "every point inflated by half the brush size" law.
2. **Radius law.** Paint stroke: radius = recorded `params['size'] / 2` (NOT the 6px hit floor — this is the visible footprint; a missing/invalid size is 0). Eraser (entry kind `lift`): radius = the listed `hitRadiusPx` (the 261029-eur ribbon max support), falling back to `MIN_STROKE_PAD_PX` only when absent.
3. **Listing law.** The lasso candidate SET comes from `listSelectableAquarelleStrokes(playFrame, size, filter)` — frame scope, deleted exclusion and the active type filter are the listing's, never re-derived. Geometry comes from the same recorded stroke's EVERY point (`aquarelleStrokePointsPx`), because the entry's `pointsPx` is decimated for rendering only and a selection decision must not miss an excursion between rendered samples.
4. **Modifier law.** Modes are captured at POINTERDOWN (`replace` plain / `add` Shift / `toggle` Cmd+Ctrl), mirroring the captured-id law ("a later change never retargets"). A release that never crossed `DRAG_THRESHOLD_PX` applies the shipped empty-click law: `replace` clears, `add`/`toggle` keep. A crossed release with fewer than 3 loop points commits NOTHING and leaves the selection untouched.
5. **One-write law.** During the drag the ONLY writes are the loop preview signal. Exactly ONE selection write happens on pointerup, through one compare-then-write helper. Esc/pointercancel discard the loop and write NOTHING to the selection.
6. **Capability law.** The overlay arms a lasso ONLY when `props.port.lassoSelect !== undefined`; absent (every existing test stub and any non-watercolor caller), the empty-press branch behaves byte-identically to today (immediate `selectScriptStrokeAt`). This is what keeps the shipped overlay tests and pins green without retargeting.

# Test rules

- `vitest run` only, never watch. Package manager is pnpm.
- Do not run the dev server or the Tauri app (the artist handles live UAT).
- Vitest collects only `.test.ts`; every verify target below is `.test.ts`.
- Typecheck: `pnpm --dir app run typecheck`. Filtered suites: `pnpm --dir app exec vitest run <paths relative to app/>`.
- TDD: for each task write the failing cases FIRST, run them, then implement. Never weaken or delete an existing pin to get green.

# Reactivity rules (efx-preact-reactivity — mandatory)

- The loop preview is a module signal in `scriptStrokeEdition.ts` with a compare-then-write setter, read ONLY by the overlay leaf — the shipped `scriptStrokeDrag` pattern. No Studio render-body read, no new effect, no component state.
- The Esc discard is an imperative window `keydown` listener registered in pointerdown and removed on release/cancel/Esc (capture phase, `preventDefault` + `stopImmediatePropagation` ONLY while a lasso is armed) — the `usePhysicsPaintRailSetDrag` pattern. The overlay's no-hook source pins must stay green.
- No signal writes in a render body; the pointer handlers are the only write sites.

# Visible copy / chrome

- The in-drag preview is ONE dashed open polyline (`data-testid="script-stroke-lasso-preview"`), color `#f59e0b` (the transform-chrome amber), `strokeWidth={1.5}`, `strokeDasharray="6 4"`, `vectorEffect="non-scaling-stroke"`, no fill. Closure is implicit at release; nothing is filled.
- No new buttons, dialogs, tooltips or copy anywhere.

# HEAD baselines (recorded 2026-11-30, branch dev; run the gates on the final tree)

- `polygon: readonly Point[]` in `transformHandles.ts`: HEAD=0 → EXPECT=1.
- `pointInPolygon(` in `scriptStrokeLasso.ts`: HEAD=0 → EXPECT=1.
- `lassoSelect?(` in `scriptStrokeEdition.ts`: HEAD=0 → EXPECT=1.
- `lassoSelect:` in `aquarelleStrokeSelection.ts`: HEAD=0 → EXPECT=1.
- `data-testid="script-stroke-lasso-preview"` in `ScriptStrokeOverlay.tsx`: HEAD=0 → EXPECT=1.
- Overlay negative pins stay 0: the aquarelle listing identifier, the three hook identifiers, all HEAD=0 EXPECT=0 (existing `PhysicsPaintStudio.test.ts` pins).
- Baseline suites (all green today): `scriptStrokeEdition.test.ts`, `aquarelleStrokeSelection.test.ts`, `VectorPathOverlay.test.ts`, `PhysicsPaintStudio.test.ts`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: The pure lasso containment law</name>
  <files>app/src/components/canvas/transformHandles.ts, app/src/components/physic-paint/view/scriptStrokeLasso.ts, app/src/components/physic-paint/view/scriptStrokeLasso.test.ts</files>
  <behavior>
    - strokeFootprintInsideLoop: a 3-point stroke well inside a convex loop with a small radius => true.
    - Concave C/U loop: a stroke with one point inside the notch (inside the bbox, OUTSIDE the polygon) => false, even when its other points are inside.
    - Self-intersecting bow-tie loop, even-odd: points in the two side lobes => true; points in the two other triangles => false (hand-computed coordinates, assertions carry the arithmetic).
    - A stroke crossing the boundary (one point outside) => false.
    - Inflation: a point inside but closer to an edge than radius => false; the same geometry with a smaller radius => true; radius 0 tests the perimeter only.
    - Degenerate: empty stroke points => false; loop with 2 points => false; a NaN point coordinate => false.
    - pointInPolygon still returns the shipped verdicts for a readonly-typed polygon argument (the widening compiles and evaluates identically).
  </behavior>
  <action>
1. RED first: create `app/src/components/physic-paint/view/scriptStrokeLasso.test.ts` with the cases above (plain vitest, no DOM, hand-written coordinates; import `pointInPolygon` from `../../canvas/transformHandles` for the readonly-signature case). Run it and confirm it fails for the missing module.

2. Widen ONE signature in `app/src/components/canvas/transformHandles.ts`: `pointInPolygon(point: Point, polygon: readonly Point[])`. Body unchanged; add a doc line saying callers may pass readonly arrays. No other edit in that file.

3. Create `app/src/components/physic-paint/view/scriptStrokeLasso.ts` — a signal-free, Preact-free geometry leaf modelled on `scriptStrokeTransform.ts` (header comment stating the laws above):
   - `export const LASSO_MIN_LOOP_POINTS = 3;`
   - `export function strokeFootprintInsideLoop(pointsPx: readonly CanvasPoint[], radiusPx: number, loopPx: readonly CanvasPoint[]): boolean` — loop guard, finite-point guard, then per point: `pointInPolygon(point, loopPx)` AND distance to every loop edge (closing edge included) >= sanitized radius. Reuse `distanceToSegmentPx` from `./scriptStrokeEdition` for the edge distance (never a second distance law). Early-exit on the first failing point.
   - Document that this is the overlay's DISPLAY-only selection geometry: no hit-test, bounds, stack or script input reads it.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeLasso.test.ts</automated>
  </verify>
  <done>The containment law is pinned for convex, concave, self-intersecting, boundary-crossing, inflated and degenerate cases; pointInPolygon accepts a readonly polygon with unchanged verdicts; typecheck is clean and the new suite is green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The shared lasso preview/commit seam and the aquarelle lasso adapter</name>
  <files>app/src/components/physic-paint/view/scriptStrokeEdition.ts, app/src/components/physic-paint/view/scriptStrokeEdition.test.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts</files>
  <behavior>
    - scriptStrokeLasso defaults null; setScriptStrokeLasso is compare-then-write on the point list (1000 identical writes notify an effect zero times; a changed point notifies once); clearScriptStrokeLasso is idempotent.
    - Leaving select mode (setScriptSelectMode(false)) clears the loop preview; a repeated OFF notifies nobody.
    - commitScriptStrokeLassoSelection(ids, mode): 'replace' sets exactly the finite deduped ids (empty => clears), 'add' unions, 'toggle' toggles each id; compare-then-write — a commit equal to the current set notifies zero times, a real change notifies exactly ONCE per commit.
    - ScriptStrokeEditionPort accepts an optional lassoSelect(loopPx, playFrame, size) => readonly number[]; the existing fakePort compiles unchanged.
    - aquarelleScriptStrokeEditionPort.lassoSelect lists through the shipped listing with the LIVE type filter: a fully-inside paint => id; a crossing stroke => excluded; a deleted stroke => excluded; another frame => excluded; filter 'lift' => erasers only; filter 'all' includes both; a recorded vector stroke (anchors) => included.
    - Lift radius law: a lift whose centre sits inside but within its listed hitRadiusPx of the boundary => excluded, while a small brush-size paint at the same centre => included. Loop with fewer than 3 points or far away => [].
  </behavior>
  <action>
1. RED first: extend `scriptStrokeEdition.test.ts` (near the drag-signal and selection-set describes) with the preview/commit cases; extend `aquarelleStrokeSelection.test.ts` (near the port/listing describes) with the adapter cases using the existing `stroke()`/`point()` fixtures and `recordAquarelleStroke`/`markAquarelleStrokeDeleted`. Run both and confirm they fail for the missing members.

2. `scriptStrokeEdition.ts`:
   - Add `export type ScriptStrokeLassoMode = 'replace' | 'add' | 'toggle';`
   - Add the loop preview beside the drag preview: `export const scriptStrokeLasso = signal<readonly CanvasPoint[] | null>(null);`, `export function setScriptStrokeLasso(next: readonly CanvasPoint[] | null): void` (compare-then-write elementwise on x/y; copy on write — the `setScriptStrokeDrag` shape) and `export function clearScriptStrokeLasso(): void`.
   - Add `export function commitScriptStrokeLassoSelection(ids: Iterable<number>, mode: ScriptStrokeLassoMode): void` next to the shipped selection helpers: build the finite id set, then replace / union / symmetric-difference per mode, and go through `sameSelection` so an unchanged result never notifies. ONE write per commit.
   - In `setScriptSelectMode`, clear the preview alongside the drag and the transform.
   - Extend `ScriptStrokeEditionPort` with `lassoSelect?(loopPx: readonly CanvasPoint[], playFrame: number, size: ScriptStrokeSize): readonly number[];` — doc: the active module's inside ids for a released loop; absent means the overlay arms no lasso and the empty press keeps the shipped click law.

3. `aquarelleStrokeSelection.ts`:
   - Add `export function lassoSelectAquarelleStrokes(loopPx: readonly CanvasPoint[], playFrame: number, size: EnginePixelSize, filter: AquarelleStrokeTypeFilter = aquarelleStrokeTypeFilter.value): number[]` — loop guard via `LASSO_MIN_LOOP_POINTS`, iterate the shipped listing, resolve each recorded stroke, use `aquarelleStrokePointsPx` (every point) and the radius law (lift => listed `hitRadiusPx` with `MIN_STROKE_PAD_PX` fallback; paint => recorded size / 2, invalid => 0), then `strokeFootprintInsideLoop`.
   - Add `lassoSelect` to `aquarelleScriptStrokeEditionPort` and to its `Pick<...>` (the Studio registration and the watercolor adapter inherit it by spread — no call-site edits).
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/scriptStrokeLasso.test.ts</automated>
  </verify>
  <done>The shared seam has one preview signal and one single-write commit helper with the shipped compare-then-write law; the aquarelle port carries lassoSelect and resolves the frame/deleted/filter/vector/lift-radius scoping; typecheck and the three suites are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: The empty-press lasso gesture, its dashed preview and the Esc discard</name>
  <files>app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx, app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts</files>
  <behavior>
    - Press on empty canvas with a port carrying lassoSelect: NO selection write at pointerdown; below 3px nothing is written; release under threshold applies the empty-click law (plain clears, Shift/Cmd keeps), and the adapter is never asked.
    - Drag past the threshold: pointermove writes only the preview signal (the polyline testid renders the drawn points); release calls lassoSelect ONCE with the loop (pointerdown point + drawn points + release point) and commits once — plain replaces, Shift adds, Cmd/Ctrl toggles; the preview clears; the move callback is never called.
    - A crossed release with fewer than 3 collected loop points commits nothing and leaves the selection untouched.
    - Esc during the drag: the window listener consumes it (preventDefault + stopImmediatePropagation), clears the preview, and the subsequent release commits nothing; a non-Escape key passes through untouched; the listener is removed on release and on cancel.
    - pointercancel discards the loop and leaves the selection untouched.
    - A press ON a stroke still arms the drag-move (release calls the move callback with the pixel delta); a Cmd/Shift press on a stroke still toggles/adds with no gesture; Alt+stroke still deletes. A port WITHOUT lassoSelect keeps the shipped empty-press behaviour byte-identically.
    - Source pins: the dashed preview testid appears once; the overlay keeps the shipped mount-condition line, the capture calls and the no-hook law.
  </behavior>
  <action>
1. RED first: create `app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts` with the harness copied from `VectorPathOverlay.test.ts` (hooks mock, `materialize`/`render`/`walk`, `pointerEvent` with the capture trio, plus a `window` stub with add/removeEventListener capture for the Esc cases — set `globalThis.window` before pressing and restore it in afterEach). Stub ports: one carrying `lassoSelect` (vi.fn returning a configured id list) with `hitTestStroke` null by default, one without `lassoSelect`, one whose `hitTestStroke` returns a stroke id. Render with `selectMode: true`. Confirm the new cases fail.

2. `ScriptStrokeOverlay.tsx`:
   - Extend the gesture union with a `ScriptLassoGesture` (kind, pointerId, captured mode, start x/y, mutable `points`, `started`, and the registered Esc handler reference). Read the preview signal at the top beside the drag/transform reads (the narrow-leaf subscription) and keep the shipped mount-condition line byte-identical.
   - In the EMPTY-hit branch of `handlePointerDown`: when the port carries `lassoSelect`, arm the lasso (mode from Cmd/Ctrl => toggle, else Shift => add, else replace; points seeded with the press point; pointer capture as today; register the capture-phase window Esc listener guarded by `typeof window !== 'undefined'`); otherwise keep the shipped immediate `selectScriptStrokeAt` call unchanged. Alt+empty and the additive stroke-hit branches keep their shipped early returns.
   - `handlePointerMove`: the shipped threshold block first; a started lasso pushes the point and writes ONLY the preview signal.
   - `handlePointerUp`: for a lasso, remove the listener, clear the preview and the gesture; under threshold apply the empty-click law with `clearScriptStrokeSelection` for replace (do not re-hit-test); otherwise push the release point, require `LASSO_MIN_LOOP_POINTS`, call `props.port.lassoSelect` once and commit with `commitScriptStrokeLassoSelection` under the captured mode.
   - `handlePointerCancel`: discard a lasso the same way (listener removed, preview cleared, no selection write).
   - Esc handler: consume ONLY while a lasso is armed (key check first, then the gesture check), then `preventDefault` + `stopImmediatePropagation`, discard the loop and remove itself.
   - Render the dashed preview polyline (the shipped svg, `data-testid="script-stroke-lasso-preview"`, `LASSO_PREVIEW_COLOR = '#f59e0b'`, width 1.5, dash `6 4`, non-scaling stroke, no fill) when the preview has at least 2 points.
   - Do not add any hook, import of the aquarelle listing or record/mutation module; the overlay stays gesture-only.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts</automated>
  </verify>
  <done>Empty-canvas drags draw the dashed loop and commit one selection under the captured modifier; Esc/pointercancel discard with the selection untouched; stroke presses keep the shipped drag-move; the lasso arms only when the port offers it; the overlay, overlay-render and Studio pin suites plus typecheck are green.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer input (client gesture) → selection geometry | untrusted coordinates drive the loop and the commit; nothing is persisted or executed |
| overlay → edition port | the overlay asks for inside ids; the module resolves frame/deleted/filter scoping and stroke geometry |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-lxs-01 | Tampering | `commitScriptStrokeLassoSelection` / lasso adapter | medium | mitigate | Selection-only: the commit touches the shared selection signal through the same compare-then-write helpers the clicks use; no script, engine, AQTL, cache or stack code path is reachable from the lasso. Tests prove the move/delete callbacks are never invoked by a lasso release. |
| T-261130-lxs-02 | Denial of service (availability) | `strokeFootprintInsideLoop` over dense strokes × dense loops | low | mitigate | Runs once per released gesture (never per frame); per-point early exit on the first failing containment, and the radius distance test short-circuits at the first edge closer than the radius. |
| T-261130-lxs-03 | Spoofing / input integrity | non-finite or degenerate pointer coordinates | low | mitigate | Non-finite stroke points fail containment; loops under 3 points commit nothing; ids are filtered finite and deduped before the one selection write. |
| T-261130-lxs-SC | Tampering | package installs | low | accept | No npm/pip/cargo install task exists in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — every changed path is one of the 9 declared files (plus the plan/summary themselves).
2. `pnpm --dir app run typecheck` — clean.
3. Targeted suites, all green:
   `pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeLasso.test.ts src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
4. Full app suite, background, run only (never watch): `pnpm --dir app exec vitest run`. If an unrelated pre-existing failure surfaces, record its exact test name in the SUMMARY and do not fix it here.
5. Grep baselines on the final tree:
   - `polygon: readonly Point[]` in transformHandles.ts = 1 [HEAD=0 EXPECT=1]
   - `pointInPolygon(` in scriptStrokeLasso.ts = 1 [HEAD=0 EXPECT=1]
   - `lassoSelect?(` in scriptStrokeEdition.ts = 1 [HEAD=0 EXPECT=1]
   - `lassoSelect:` in aquarelleStrokeSelection.ts = 1 [HEAD=0 EXPECT=1]
   - `data-testid="script-stroke-lasso-preview"` in ScriptStrokeOverlay.tsx = 1 [HEAD=0 EXPECT=1]
   - the aquarelle listing identifier in ScriptStrokeOverlay.tsx = 0 [HEAD=0 EXPECT=0]
   - `useEffect`, `useSignal`, `useState` in ScriptStrokeOverlay.tsx = 0 [HEAD=0 EXPECT=0]
6. No dev server started; no watch mode; no engine/record/mutation module imported by the overlay.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Enter Select (A) on a frame with several painted strokes; press on empty canvas and drag a loop around some of them: a dashed amber loop follows the pointer and, on release, exactly the fully-enclosed strokes are selected.
2. A stroke poking out of the loop is NOT selected; a thin stroke hugging the inside of the loop edge is NOT selected (half-brush-size inflation law); a stroke comfortably inside is selected.
3. Shift-drag adds the enclosed strokes to the existing selection; Cmd/Ctrl-drag toggles each enclosed stroke (selected ones drop out).
4. A press-and-release under 3px on empty canvas still clears (plain), and with Shift/Cmd still keeps the selection.
5. Esc during the drag discards the loop and leaves the selection untouched; the next pointer release commits nothing. Releasing outside the canvas (pointercancel) behaves the same.
6. A drag that starts ON a stroke still moves the selection (the shipped ghost); a handle drag still transforms; Alt+click on a stroke still deletes.
7. With the Eraser (lift) filter active on a frame with eraser strokes, a loop selects only fully-enclosed eraser ribbons (the listed ribbon radius law); with a vector stroke inside a loop, the vector stroke joins the selection.
8. Nothing else changes: painting, hit-testing, the stroke list, stack positions, undo history (a lasso adds NO undo entry) and the rendered artwork.
</verification>

<success_criteria>
- Studio Select gains the freehand lasso: dashed in-drag preview, one selection commit on release, plain/Shift/Cmd modifiers matching the clicks, 3px click fallback, 3-point loop minimum, Esc/pointercancel discard, drag-start-on-stroke untouched.
- Containment is the reused `pointInPolygon` even-odd law plus the half-brush-size inflation (eraser = listed ribbon radius), applied to the shipped listing's frame/deleted/filter scope with vector strokes included.
- Selection-only: no script mutation, no engine call, no AQTL/cache/stack/hit-test change, no undo entry; the preview is a display-only signal read by the overlay leaf.
- Typecheck clean; the targeted suites green; the shipped Studio pins untouched; the diff confined to the 9 declared files.
- The eight live UAT rows are handed to the artist as PENDING (per the project's "no done before UAT" rule).
</success_criteria>

<output>
Create `.planning/quick/261130-lxs-add-freehand-lasso-selection-to-the-stud/261130-lxs-SUMMARY.md` when done
</output>
