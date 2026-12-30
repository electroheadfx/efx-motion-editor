---
phase: 261230-fum-in-studio-add-double-preview-of-brush-si
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/engine/aquarelleFootprint.ts
  - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .planning/quick/261230-fum-in-studio-add-double-preview-of-brush-si/261230-fum-SUMMARY.md
autonomous: true
requirements: [fum-01, fum-02, fum-03, fum-04]

estimate:
  tokens: 45000
  raw_tokens: 45000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "fum-01: `aquarellePressureRingFor(input, current)` in `app/src/components/physic-paint/engine/aquarelleFootprint.ts` returns the full-pressure footprint (the SAME `aquarelleFootprintFor` result at `pressure: 1, sizePressure: 1` — i.e. Brush size + Max size) ONLY in the dual-band Brush context (input.tool === 'brush' and input.tipId in SURFACE_BRISTLE_RESPONSE_IDS — the PhysicsPaintTopBar surfaceBrushContext predicate) AND only when its radiusDoc is strictly larger than `current`; null for Max size 0, an absent/zero docHeight, a full-pressure pen (rings coincide), other tools (blender/water/watercolor/lift) and non-surface tips (round/pen/null); the returned footprint keeps the current aspect/angle/rounded law."
    - "fum-02: `AquarelleBrushCursor` builds ONE `footprintInput` object (same 12 fields, same comments), computes the white `footprint` and `pressureRing = aquarellePressureRingFor(footprintInput, footprint)`, and returns a Fragment that puts `<AquarellePressureRing x={x} y={y} footprint={pressureRing} />` BEFORE the existing white-ring div (normal branch) and BEFORE the crosshair div (fallback branch); `AquarellePressureRing` (private component right after AquarelleBrushCursor) draws a single 1 px stroke `CURSOR_PRESSURE_RING_STROKE = '#4d4d4d'` (30% gray, no under-stroke) with the white ring's own geometry law (inset 1.5, rounded rect rx={height * 0.4} or ellipse, rotate(−angle rad), zIndex 50, pointerEvents none, own dims via footprintCssSize) and returns null when its own long axis < 8 px; the white ring div/svg, the crosshair branch, the heading gate (still the white footprint's radius) and PhysicsPaintStudioView are unchanged."
    - "fum-03: the CURSOR contract test in `aquarelleLayerContract.test.ts` is updated (the only old pin replaced: `const footprint = aquarelleFootprintFor({` → the hoisted `footprintInput` form) and gains positive pins for `aquarellePressureRingFor`, `AquarellePressureRing`, `CURSOR_PRESSURE_RING_STROKE`, `aquarelle-brush-cursor-pressure` and the conditional ring line; the new describe in `aquarelleFootprint.test.ts` passes; `tsc --noEmit` is clean; the full app vitest run is green except the tolerated pre-existing failures."
    - "fum-04: the three skill references (`dynamic-size.md`, `seams-and-files.md`, `verification-gates.md`) describe the double cursor preview; `261230-fum-SUMMARY.md` is written with per-requirement evidence and the artist live-UAT rows verbatim PENDING."
  artifacts:
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .planning/quick/261230-fum-in-studio-add-double-preview-of-brush-si/261230-fum-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: app/src/components/physic-paint/engine/aquarelleFootprint.ts
      via: "const pressureRing = aquarellePressureRingFor(footprintInput, footprint); then {pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null} rendered before the white ring div (and before the crosshair div) in both branches"
    - from: app/src/components/physic-paint/engine/aquarelleFootprint.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "SURFACE_BRISTLE_RESPONSE_IDS.has(input.tipId) gate (package root export) + aquarelleFootprintFor({ ...input, pressure: 1, sizePressure: 1 }) — the same one footprint law (pressureTaperFactor / solidPressureRadius / brushRadius), no retyped constants"
    - from: app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
      to: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      via: "CURSOR it source pins: footprintInput hoist, aquarellePressureRingFor call, AquarellePressureRing component, CURSOR_PRESSURE_RING_STROKE '#4d4d4d', aquarelle-brush-cursor-pressure class, the conditional ring line"
---

<objective>
Quick 261230-fum — Studio double cursor preview: the brush size in white, the pressure size (Max size reach) in 30% gray. One UI change only; no paint law change, no persisted state, no package change.

The artist's request: "In studio Add double preview of brush size/pressure size, with the brush size in white and the pressure size in 30% gray".

Study findings (where a preview already exists, how the two sizes render today):
- The ONLY brush-size preview in the Studio is the canvas cursor ring `AquarelleBrushCursor` (`app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` L213-329), mounted by `PhysicsPaintStudioView.tsx` L492-506 inside `.physics-paint-brush-ring-seat` (css L10302-10308: absolute, z-index 55, pointer-events none, overflow hidden). No other size preview exists (no CSS rules for `.aquarelle-brush-cursor` — all inline styles).
- The ring draws the engine's footprint (`aquarelleFootprintFor`): radius = `brushRadius(brush, pressure, sizeMult) + solidPressureRadius(brush.id, pressureSize, sizePressure, docHeight)`. For the eight Medium surface responses `pressureTaperFactor` = 1 (pressure-invariant base) so `diameter(p) = brushPx + maxPx·p` — on hover the white ring is exactly the Brush size, and while the pen is pressed it grows with live pen pressure (`cursorPreviewPressure` = live pressure else 0.4; `cursorSizePressure` = live pressure else 0).
- The dual-band SliderStepper (PhysicsPaintTopBar.tsx, gate `surfaceBrushContext` L518 = activeTool 'brush' + selectedTipId in SURFACE_BRISTLE_RESPONSE_IDS) shows the two numbers — Brush size (blue thumb) and Max size (yellow thumb) — with no visual preview of the reach.

The law (settled for this plan):
- §1 Pure law (fum-01): new exported `aquarellePressureRingFor(input, current)` in `aquarelleFootprint.ts` — `null` unless `input.tool === 'brush'` && `input.tipId !== null` && `SURFACE_BRISTLE_RESPONSE_IDS.has(input.tipId)` (the top bar's `surfaceBrushContext` predicate); then `const full = aquarelleFootprintFor({ ...input, pressure: 1, sizePressure: 1 })`; return `full` only when `full.radiusDoc > current.radiusDoc`, else null. Strict `>` covers every degenerate case: Max size 0, an unknown working height (docHeight 0/undefined → growth 0), a pen already at full pressure (rings coincide). Same footprint law → aspect/angle/rounded can never drift from the white ring.
- §2 Cursor render (fum-02): `AquarelleBrushCursor` hoists the inline input literal into `const footprintInput: AquarelleFootprintInput = { ... }` (same 12 fields, same comments), keeps `const footprint = aquarelleFootprintFor(footprintInput);`, then `const pressureRing = aquarellePressureRingFor(footprintInput, footprint);`. Both returns become Fragments with `{pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}` FIRST (DOM-before the white ring / crosshair at the same zIndex 50 → paints underneath). New private `AquarellePressureRing` component (same file, right after AquarelleBrushCursor): own `footprintCssSize(footprint, cursorLayerHeight)` dims, null below the 8 px long-axis floor, own absolute div centred on (x, y), `transform: rotate(-footprint.angle rad)`, class `aquarelle-brush-cursor aquarelle-brush-cursor-pressure`, svg with the same inset 1.5 geometry and rounded/ellipse branch, single 1 px stroke `CURSOR_PRESSURE_RING_STROKE = '#4d4d4d'` (30% gray = 0.3 × 255 = 77 = 0x4d), no dark under-stroke, `vectorEffect="non-scaling-stroke"`. The white ring markup, the crosshair, `cursorHeadingRadiusDoc` (white footprint only) and PhysicsPaintStudioView stay untouched.
- §3 Pins (fum-03): `aquarelleFootprint.test.ts` gains a new describe (pure law, RED first); `aquarelleLayerContract.test.ts` CURSOR it updates the one invalidated pin and adds the ring's positive pins (RED first).
- §4 Docs + gates + SUMMARY (fum-04): `dynamic-size.md`, `seams-and-files.md`, `verification-gates.md`; tsc clean; full vitest green except the tolerated pre-existing failures; SUMMARY with the artist live-UAT rows PENDING.

Purpose: the artist sees both sizes at the pointer — white = the brush size being painted now, gray = the full-pressure reach (Brush size + Max size) — so Max size becomes a visible reach without touching the slider.

Output: `aquarelleFootprintPressureRingFor`… (export `aquarellePressureRingFor` in `aquarelleFootprint.ts`), the `AquarellePressureRing` render in `AquarelleCanvasLayer.tsx`, the updated/extended pins, the three skill references, and `261230-fum-SUMMARY.md`.

Requirement map: fum-01 → Task 1; fum-02 → Task 2; fum-03 → Task 2 (pins) + Task 3 (full gates); fum-04 → Task 3.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/aquarelleFootprint.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md

Anchors verified 2026-12-30 against HEAD ebf0b2bf1 (branch dev; re-verify with a grep before editing — line numbers drift):

- `app/src/components/physic-paint/engine/aquarelleFootprint.ts` (290 lines): package import block L25-37 (includes `pressureTaperFactor`, `solidPressureRadius`, `toEngineParams`); `AquarelleFootprint` interface L40-49 (radiusDoc, aspect, angle, rounded); `AquarelleFootprintInput` L51-84 (pressureSize? L72, sizePressure? L75, docHeight? L78); `HOVER_PRESSURE = 0.4` L88; `ROUNDED_ASPECT = 0.6` L92; `brushRadius` L153-159 (`pressureTaperFactor(brush.id, pressure, brush.pressureSize)`); `aquarelleFootprintFor` L182-219 (lift arm L188-195; surface growth `solidPressureRadius(brush.id, input.pressureSize ?? 0, input.sizePressure ?? 0, input.docHeight ?? 0)` L204-211; water × 1.3 L214); `advanceCursorHeading` L231-243; `cursorPreviewPressure` L249-258 (live pressure while pen pressed else 0.4); `cursorSizePressure` L265-274 (live pressure while pen pressed else 0); `footprintCssSize` L282-290 (`width = Math.max(4, 2 * footprint.radiusDoc * layer)`, `height = Math.max(3, width * footprint.aspect)`, 0 × 0 when layer 0 / non-finite).
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (1949 lines): cursor module state L136-171 (`CURSOR_CROSSHAIR_SIZE = 23` L136; `cursorX/Y/Visible` signals L139-141; `cursorStateVersion` L150; `let cursorLayerHeight = 0` L152; lastPointer* L154-161; `cursorHeading` L170; `cursorHeadingRadiusDoc` L171); `AquarelleBrushCursor` L213-329 — early returns L216-225, `const tool = aquarelleActiveTool.value;` L227, `const selection = aquarelleBrushForActiveTool();` L233, the inline `const footprint = aquarelleFootprintFor({ ... });` literal L234-250 with the 12 fields (tool, tipId: aquarelleActiveTipId(), textureId: selection.textureId, toolOverrides: selection.toolOverrides, size: aquarelleActiveCanonicalSize(), pressure: cursorPreviewPressure(lastPointerType, lastPointerButtons, lastPointerPressure), pressureSize: aquarelleSolidTuning.value.pressureSize, sizePressure: cursorSizePressure(lastPointerType, lastPointerButtons, lastPointerPressure), docHeight: aquarelleWorkingHeight.value, moveAngle: lastPointerMoveAngle, tiltX: lastPointerTiltX, tiltY: lastPointerTiltY), heading gate L254 (`if (cursorHeadingRadiusDoc !== footprint.radiusDoc) cursorHeadingRadiusDoc = footprint.radiusDoc;`), dims L255 (`const { width, height } = footprintCssSize(footprint, cursorLayerHeight);`), `const longAxis = Math.max(width, height);` L256, crosshair branch L258-290 (returns `div.aquarelle-brush-cursor` with the 23 px crosshair svg: #111111 3 px + #ffffff 1 px lines), ring branch L292-329 (inset 1.5, innerW/innerH, `const rounded = footprint.rounded;`, `div.aquarelle-brush-cursor` with `left: ${x - width / 2}px`, `top: ${y - height / 2}px`, width/height, pointerEvents 'none', zIndex 50, `transform: rotate(${-footprint.angle}rad)`, svg viewBox `0 0 ${width} ${height}`, rounded branch `<rect ... rx={height * 0.4} ... stroke="#111111" strokeWidth={3} ...>` + `<rect ... stroke="#ffffff" strokeWidth={1} ...>`, else `<ellipse ... stroke="#111111" strokeWidth={3} ...>` + `<ellipse ... stroke="#ffffff" strokeWidth={1} ...>`, all `vectorEffect="non-scaling-stroke"`). Imports from './aquarelleFootprint' at L104-110 (advanceCursorHeading, aquarelleFootprintFor, cursorPreviewPressure, cursorSizePressure, footprintCssSize). Next sibling after the component: `type RawSample = ...` L331. Pointer handlers L1820-1908 (cursorLayerHeight measured at L1823-1825 / L1844-1845; cursorStateVersion bump at L1825 / L1898).
- `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` (625 lines): imports L11-41 — `aquarelleFootprintFor`, `cursorPreviewPressure`, `footprintCssSize`, `type AquarelleFootprint`, `type AquarelleFootprintInput` from './aquarelleFootprint' (L25-32) and `NEUTRAL_TOOL_OVERRIDES` from the package (L14-24); `type FootprintExtra` L71; `fp()` helper L73-90 (size 40, pressure 0.4, moveAngle 0, tilt 0, `...extra`); describes: 'radius law (footprint table)' L92, 'shape law' L137, 'rotation law (Engine.brushAngle)' L174, 'cursorPreviewPressure' L215, cache L228, texture L269, 'footprintCssSize' L290, 'pixel-true size law' L312, '261209-ndg dynamic Pressure size (cursor mirror)' L390-559 (`const H = 1080;` L401; linear size law L496-530), '261209-q4m cursor heading window' L566+.
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` (913 lines): sources L19-30 (`layer` = AquarelleCanvasLayer.tsx, `mount` = PhysicsPaintCanvasMount.tsx, `css` = physicsPaintStudio.css, `studio` = PhysicsPaintStudio.tsx); `countOccurrences` L32-34; CURSOR it L629-660 — pins: `'cursor: none'` (css), `'AquarelleBrushCursor'`, `'const footprint = aquarelleFootprintFor({'` (L636 — INVALIDATED by the hoist, replace), `'size: aquarelleActiveCanonicalSize(),'`, `'tipId: aquarelleActiveTipId(),'`, `'textureId: selection.textureId,'`, `'toolOverrides: selection.toolOverrides,'`, `'pressure: cursorPreviewPressure(lastPointerType, lastPointerButtons, lastPointerPressure),'`, `'tiltX: lastPointerTiltX,'`, `'tiltY: lastPointerTiltY,'`, `'const { width, height } = footprintCssSize(footprint, cursorLayerHeight);'` (stays — also occurs inside the pressure ring), `'if (!(longAxis >= 8)) {'`, `'<rect '`, `'rx={height * 0.4}'`, `'<ellipse '`, the rotate-transform template literal, `'stroke="#111111"'`, `'stroke="#ffffff"'` (all stay).
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` L518: `const surfaceBrushContext = activeTool === 'brush' && selectedTipId !== null && SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId);` and the dual-band call L679-712 (labels 'Brush size' / 'Max size') — the context the new ring mirrors. DO NOT edit this file.
- `packages/efx-watercolor/src/playground/bristles.ts`: `SURFACE_BRISTLE_RESPONSE_IDS` L551-560 (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint); `solidPressureRadius` = `(growth * p) / (2 * h)` gated on that set (0 for every other id, for amount 0, pressure 0 or h 0); `pressureTaperFactor` returns 1 for the set, `clamp01(pressure)^exponent` otherwise. Exported at the package root (`playground/index.ts` L43 → `src/index.ts` `export * from './playground'`); the app already imports `SURFACE_BRISTLE_RESPONSE_IDS` from '@efxlab/efx-watercolor' in PhysicsPaintTopBar.tsx L7. NO package change in this plan.
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` L492-506 mounts `<AquarelleBrushCursor />` in `.physics-paint-brush-ring-seat`; css L10302-10308 (absolute, z-index 55, pointer-events none, overflow hidden). No CSS rules exist for `.aquarelle-brush-cursor` or `aquarelle-brush-cursor-pressure` (inline styles only) — do not add any.
- Skill docs: `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` (113 lines; the quick 261224-j3y paragraph L92-113 is the last block — append after it; L89-90 says the cursor ring already grows with real pen pressure); `seams-and-files.md` (table rows: dynamic-size law + dual band at L6, j3y at L15 — add a new row); `verification-gates.md` (dynamic size bullet L8-38, j3y bullet L39+ — add a new bullet).

Key conventions:
- Preact + @preact/signals (efx-preact-reactivity): no `useState`; the cursor is DOM refs + module variables only; the new ring is pure render derived from reads the component already does; no new signal, no new effect, no render-body signal writes; the module helper reads no signals.
- pnpm from the repo root only: `pnpm --dir app exec tsc --noEmit`, `pnpm --dir app exec vitest run <files>` (never watch). Do NOT run the dev server — the artist runs the app.
- tsconfig `noUnusedLocals` / `noUnusedParameters` — remove dead imports; add `type AquarelleFootprint` + `type AquarelleFootprintInput` only where used.
- UI copy mixed case only (no new copy: the ring has no text). No new dependency. No package change (no `packages/efx-watercolor` edit → no package build). No persisted payload/record/preference change. No new CSS rule (inline styles like the rest of the cursor).
- No new test files and no new UI/CSS contract tests: extend the two existing pinned test files only (`aquarelleFootprint.test.ts`, the CURSOR it of `aquarelleLayerContract.test.ts`); the look (gray literal, legibility) is live-UAT territory (artist).
- Tolerated pre-existing app test failures (leave alone): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (`scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts`, and the flaky `physicPaintBridge.test.ts` 20 s timeout under full-suite load.
- Use the Write/Edit tools — never heredocs.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Pure law — aquarellePressureRingFor + its RED-first pins in aquarelleFootprint.test.ts</name>
  <files>
    app/src/components/physic-paint/engine/aquarelleFootprint.ts
    app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
  </files>
  <behavior>
    - `aquarellePressureRingFor(input, current)` with tool 'brush', tipId 'bristle-solid' (and 'bristle-round'), size 40, pressure 0.4, pressureSize 200, sizePressure 0, docHeight 1080 → non-null with `radiusDoc` = `current.radiusDoc + 200 / (2 * 1080)` (toBeCloseTo, 10 decimals) and `aspect`/`angle`/`rounded` strictly equal to `current`'s; equals the `pressure: 1, sizePressure: 1` footprint (`fp('brush', id, { pressure: 1, pressureSize: 200, sizePressure: 1, docHeight: 1080 })`) at 10 decimals.
    - Null when the reach cannot grow: `pressureSize: 0`, `pressureSize: undefined`, `docHeight: 0`, `docHeight: undefined` (current footprint built from the same input).
    - Null outside the dual-band Brush context: tool 'blender', 'water', 'watercolor', 'lift' with tipId 'bristle-solid' + pressureSize 200; tipId 'round' + pressureSize 500; tipId 'pen' + pressureSize 500; tipId null.
    - Pressed pen (pressure 0.5, sizePressure 0.5, pressureSize 200, docHeight 1080): the ring still returns the full-pressure radius (`current.radiusDoc + 100 / (2 * 1080)`, strictly greater than current); at pressure 1, sizePressure 1 it returns null (the rings coincide).
  </behavior>
  <action>
    RED first: in `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` add `aquarellePressureRingFor,` to the './aquarelleFootprint' import (after `aquarelleFootprintFor,`, L27), then add a new describe `'quick 261230-fum pressure-size preview ring (double cursor)'` immediately after the `261209-ndg dynamic Pressure size (cursor mirror)` describe (after its closing at ~L559, before the `261209-q4m cursor heading window` describe at ~L566). Inside: `const H = 1080;`; a local builder mirroring what AquarelleBrushCursor assembles — `{ tool: 'brush' as AquarelleTool, tipId: 'bristle-solid' as string | null, textureId: null, toolOverrides: NEUTRAL_TOOL_OVERRIDES, size: 40, pressure: 0.4, pressureSize: 200, sizePressure: 0, docHeight: H, moveAngle: 0, tiltX: 0, tiltY: 0, ...extra }` typed with the file's existing `FootprintExtra`; write the four `it`s from the behavior block (name each by the law it pins; use `aquarelleFootprintFor(input)` for `current` and `fp(...)` for the one-law equality). Run `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts` — it must FAIL (the export does not exist yet).

    GREEN: in `app/src/components/physic-paint/engine/aquarelleFootprint.ts`:
    A. Add `SURFACE_BRISTLE_RESPONSE_IDS,` to the existing '@efxlab/efx-watercolor' import block (L25-37, after `solidPressureRadius,`).
    B. Add, immediately after `aquarelleFootprintFor`'s closing brace (L219), the exported pure helper `export function aquarellePressureRingFor(input: AquarelleFootprintInput, current: AquarelleFootprint): AquarelleFootprint | null` whose body is exactly: `if (input.tool !== 'brush') return null;` then `if (input.tipId === null || !SURFACE_BRISTLE_RESPONSE_IDS.has(input.tipId)) return null;` then `const full = aquarelleFootprintFor({ ...input, pressure: 1, sizePressure: 1 });` then `return full.radiusDoc > current.radiusDoc ? full : null;`. Doc comment (quick 261230-fum): the pressure-size preview ring — the footprint the brush paints at FULL pen pressure (Brush size + Max size); the gate is the top bar's dual-band context (`PhysicsPaintTopBar.tsx` `surfaceBrushContext`: active tool 'brush' + a Medium surface response tip — the same `SURFACE_BRISTLE_RESPONSE_IDS`); the strict `>` makes Max size 0, an unknown working height (docHeight 0 → growth 0) and a pen already at full pressure (rings coincide) return null; the returned footprint is the SAME footprint law's own numbers — aspect/angle/rounded/radius — never retyped constants.
    C. Extend the module header banner (L1-23) with one line: quick 261230-fum — `aquarellePressureRingFor` is the full-pressure preview ring the cursor draws in 30% gray behind the white ring.
    Do not edit anything else in the file (`aquarelleFootprintFor`, `brushRadius`, `cursorPreviewPressure`, `cursorSizePressure`, `footprintCssSize` stay byte-identical). Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    aquarellePressureRingFor is exported from aquarelleFootprint.ts (dual-band Brush context gate on tool + SURFACE_BRISTLE_RESPONSE_IDS, strict-larger check, implemented with a second aquarelleFootprintFor call at pressure 1 / sizePressure 1); the new describe in aquarelleFootprint.test.ts passes (all four its); the existing footprint/cursor tests stay green; tsc --noEmit clean.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The gray pressure-size ring in AquarelleBrushCursor — AquarellePressureRing, hoisted footprint input, CURSOR contract pins</name>
  <files>
    app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  </files>
  <behavior>
    - AquarelleBrushCursor builds the footprint input once — `const footprintInput: AquarelleFootprintInput = { ... }` with the exact same 12 fields and comments — then `const footprint = aquarelleFootprintFor(footprintInput);` then `const pressureRing = aquarellePressureRingFor(footprintInput, footprint);`; the heading gate (`cursorHeadingRadiusDoc`) and the white `footprintCssSize` dims stay on the white `footprint` only.
    - Both returns become Fragments whose FIRST child is `{pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}` — before the existing white-ring div (normal branch) and before the existing crosshair div (fallback branch). When pressureRing is null the rendered output is the existing markup (a null child only).
    - `AquarellePressureRing({ x, y, footprint })` (private component, right after AquarelleBrushCursor): `const { width, height } = footprintCssSize(footprint, cursorLayerHeight);`; returns null when `!(Math.max(width, height) >= 8)`; else an absolutely-positioned div `class="aquarelle-brush-cursor aquarelle-brush-cursor-pressure"`, `aria-hidden="true"`, `left: ${x - width / 2}px`, `top: ${y - height / 2}px`, width/height px, `pointerEvents: 'none'`, `zIndex: 50`, `transform: rotate(${-footprint.angle}rad)`; svg `viewBox={0 0 ${width} ${height}}` with inset 1.5, innerW/innerH `Math.max(0, dimension - inset * 2)`, the same rounded/ellipse branch as the white ring (`footprint.rounded`; rounded → `<rect ... rx={height * 0.4}>`; else `<ellipse cx={width / 2} cy={height / 2} rx={innerW / 2} ry={innerH / 2}>`), ONE stroke — `stroke={CURSOR_PRESSURE_RING_STROKE}` `strokeWidth={1}` `fill="none"` `vectorEffect="non-scaling-stroke"`, no dark under-stroke.
    - `const CURSOR_PRESSURE_RING_STROKE = '#4d4d4d';` (30% gray — 0.3 × 255 = 77 = 0x4d) sits next to `CURSOR_CROSSHAIR_SIZE` with a one-line quick 261230-fum comment.
    - The white ring div/svg, the crosshair div, the pointer handlers, the heading window, PhysicsPaintStudioView.tsx and the CSS are untouched; the CURSOR contract test pins the new source and the one invalidated pin (`const footprint = aquarelleFootprintFor({`) is replaced by the hoisted form.
  </behavior>
  <action>
    RED first: in `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts`, CURSOR it (L629-660): replace the single assertion `expect(layer).toContain('const footprint = aquarelleFootprintFor({');` (L636) with these positive pins (add a two-line comment above them: quick 261230-fum — the 30% gray pressure-size ring behind the white brush-size ring, and the hoisted shared input):
    - `expect(layer).toContain('aquarellePressureRingFor,');`
    - `expect(layer).toContain('const footprintInput: AquarelleFootprintInput = {');`
    - `expect(layer).toContain('const footprint = aquarelleFootprintFor(footprintInput);');`
    - `expect(layer).toContain('const pressureRing = aquarellePressureRingFor(footprintInput, footprint);');`
    - `expect(layer).toContain('function AquarellePressureRing(');`
    - `expect(layer).toContain("const CURSOR_PRESSURE_RING_STROKE = '#4d4d4d';");`
    - `expect(layer).toContain('stroke={CURSOR_PRESSURE_RING_STROKE}');`
    - `expect(layer).toContain('aquarelle-brush-cursor-pressure');`
    - `expect(layer).toContain('{pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}');`
    Keep every other CURSOR assertion unchanged (cursor: none, AquarelleBrushCursor, size: aquarelleActiveCanonicalSize(), tipId: aquarelleActiveTipId(), textureId, toolOverrides, pressure: cursorPreviewPressure(...), tiltX, tiltY, the footprintCssSize line, the longAxis gate, `<rect `, rx={height * 0.4}, `<ellipse `, the rotate-transform literal, stroke="#111111", stroke="#ffffff"). Run `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — it must FAIL (none of the new strings exist yet).

    Then implement in `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`:
    A. Imports (L104-110): add `aquarellePressureRingFor,` after `aquarelleFootprintFor,`, and add `type AquarelleFootprint,` + `type AquarelleFootprintInput,` to the same import block.
    B. Next to `const CURSOR_CROSSHAIR_SIZE = 23;` (L136) add the comment `/** quick 261230-fum: the pressure-size preview ring — 30% gray (0.3 × 255 = 77 = 0x4d). */` and `const CURSOR_PRESSURE_RING_STROKE = '#4d4d4d';`.
    C. In AquarelleBrushCursor: replace the inline `const footprint = aquarelleFootprintFor({ ... });` call (L234-250) with a hoisted `const footprintInput: AquarelleFootprintInput = { ... }` carrying the exact same 12 properties in the same order with their existing comments (tool, tipId: aquarelleActiveTipId(), textureId: selection.textureId, toolOverrides: selection.toolOverrides, size: aquarelleActiveCanonicalSize(), pressure: cursorPreviewPressure(lastPointerType, lastPointerButtons, lastPointerPressure), pressureSize: aquarelleSolidTuning.value.pressureSize, sizePressure: cursorSizePressure(lastPointerType, lastPointerButtons, lastPointerPressure), docHeight: aquarelleWorkingHeight.value, moveAngle: lastPointerMoveAngle, tiltX: lastPointerTiltX, tiltY: lastPointerTiltY), followed by `const footprint = aquarelleFootprintFor(footprintInput);`, a one-line comment (quick 261230-fum: the 30% gray pressure-size ring — null outside the dual-band Brush context or when it would coincide), and `const pressureRing = aquarellePressureRingFor(footprintInput, footprint);`. The heading-gate line (`if (cursorHeadingRadiusDoc !== footprint.radiusDoc) cursorHeadingRadiusDoc = footprint.radiusDoc;`, L254) and `const { width, height } = footprintCssSize(footprint, cursorLayerHeight);` (L255) stay unchanged right after.
    D. Both returns become Fragments with the ring first: in the crosshair branch (L258-290) return `<>` + the line `{pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}` + the existing crosshair div unchanged + `</>`; in the ring branch (L292-329) return `<>` + the same conditional ring line + the existing white-ring div byte-identical + `</>`. DOM order puts the gray ring behind the white ring at the same zIndex 50.
    E. Add the private component right after AquarelleBrushCursor's closing `}` (L329, before `type RawSample`):
       `function AquarellePressureRing({ x, y, footprint }: { x: number; y: number; footprint: AquarelleFootprint }): JSX.Element | null`
       — body: `const { width, height } = footprintCssSize(footprint, cursorLayerHeight);` → `if (!(Math.max(width, height) >= 8)) return null;` → `const inset = 1.5;`, `const innerW = Math.max(0, width - inset * 2);`, `const innerH = Math.max(0, height - inset * 2);` → return the div `class="aquarelle-brush-cursor aquarelle-brush-cursor-pressure"` `aria-hidden="true"` style `{ position: 'absolute', left: `${x - width / 2}px`, top: `${y - height / 2}px`, width: `${width}px`, height: `${height}px`, pointerEvents: 'none', zIndex: 50, transform: `rotate(${-footprint.angle}rad)` }` → svg `width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', display: 'block' }}` → `{footprint.rounded ? (<rect x={inset} y={inset} width={innerW} height={innerH} rx={height * 0.4} fill="none" stroke={CURSOR_PRESSURE_RING_STROKE} strokeWidth={1} vectorEffect="non-scaling-stroke" />) : (<ellipse cx={width / 2} cy={height / 2} rx={innerW / 2} ry={innerH / 2} fill="none" stroke={CURSOR_PRESSURE_RING_STROKE} strokeWidth={1} vectorEffect="non-scaling-stroke" />)}`. Doc comment above (quick 261230-fum): the pressure-size preview ring — the full-pressure reach (Brush size + Max size) drawn in 30% gray BEHIND the white brush-size ring; same centre/angle/shape law as the white ring (`footprint.rounded` comes from the shared footprint law); skipped under the 8 px long-axis floor (a dot would not read) while the crosshair covers the white ring there; a single 30% gray stroke, no dark under-stroke.
    F. Nothing else changes: `cursorLayerHeight` stays a module `let` read at render; no new signal, no new effect, no CSS rule, no change to the white ring's div/svg markup, the crosshair div, the pointer handlers (L1820-1908), `PhysicsPaintStudioView.tsx` or `physicsPaintStudio.css`.
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleLayerContract.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    AquarelleBrushCursor hoists one footprintInput, computes the white footprint and the ring via aquarellePressureRingFor, and returns Fragments putting &lt;AquarellePressureRing&gt; before the white ring div (and before the crosshair) in both branches; AquarellePressureRing draws the single 1 px #4d4d4d ring with the white ring's shape/angle law and returns null under 8 px; the CURSOR contract pins are updated and green; the layer's other tests and tsc --noEmit are clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Skill docs (dynamic-size, seams-and-files, verification-gates) + full gate chain + SUMMARY</name>
  <files>
    .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    .planning/quick/261230-fum-in-studio-add-double-preview-of-brush-si/261230-fum-SUMMARY.md
  </files>
  <action>
    A. `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md`: append a paragraph after the quick 261224-j3y paragraph (end of file, after L113), same keyword-rich style, headed `**Quick 261230-fum (artist request 2026-12-30; live UAT rows PENDING): the double cursor preview.**` — content: in the dual-band Brush context (active tool `brush` + a Medium surface response tip — the `PhysicsPaintTopBar` `surfaceBrushContext` gate) `AquarelleBrushCursor` (`AquarelleCanvasLayer.tsx`) draws a SECOND concentric ring in 30% gray (`#4d4d4d`, module literal `CURSOR_PRESSURE_RING_STROKE`, 1 px, no under-stroke) BEHIND the white ring: the full-pressure reach — the same footprint input at `pressure: 1, sizePressure: 1`, i.e. diameter = Brush size + Max size at the working height. Pure helper `aquarellePressureRingFor(input, current)` in `aquarelleFootprint.ts`: null outside the dual-band context (blender/water/watercolor/lift, watercolor responses, Pen 1B), null when the reach cannot grow (Max size 0, docHeight 0 → growth 0), null when the rings coincide (pen at full pressure); otherwise the `aquarelleFootprintFor` result (same aspect/angle/rounded — one law, no drift). The white ring stays the live footprint (Brush size base on hover; grows with real pen pressure while pressed); only the white ring feeds the heading gate (`cursorHeadingRadiusDoc`). The gray ring is the private `AquarellePressureRing` component in `AquarelleCanvasLayer.tsx` (own absolute div, same centre/angle, z 50, DOM-before the white ring), rendered in the normal branch and around the crosshair fallback (a < 8 px white ring with a ≥ 8 px reach shows the crosshair inside the gray ring; the ring itself is skipped under the 8 px long-axis floor). Pins: `aquarelleFootprint.test.ts` (describe `quick 261230-fum pressure-size preview ring (double cursor)`) and `aquarelleLayerContract.test.ts` (CURSOR it).
    B. `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md`: add one new table row after the j3y row (L15): `| Pressure-size preview ring (quick 261230-fum) | aquarelleFootprint.ts (aquarellePressureRingFor — full-pressure ring, dual-band Brush context gate, strict-larger check), AquarelleCanvasLayer.tsx (CURSOR_PRESSURE_RING_STROKE '#4d4d4d', AquarellePressureRing, pressureRing in AquarelleBrushCursor, footprintInput hoist), tests aquarelleFootprint.test.ts (double cursor describe), aquarelleLayerContract.test.ts (CURSOR it); references/dynamic-size.md |`.
    C. `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md`: add one new bullet after the j3y bullet: `- Pressure-size preview ring (quick 261230-fum; live UAT rows PENDING): the cursor draws a second concentric ring in 30% gray (#4d4d4d) behind the white ring — the full-pressure reach (Brush size + Max size) — only in the dual-band Brush context (tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS tip) and only when strictly larger than the white footprint (Max size 0 / unknown height / full pen pressure → no ring). Pins: pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts; live rows: double ring on hover with Max size > 0 (inner white = Brush size, outer gray = reach); Max size 0 → white only; pen pressed grows the white ring to the gray ring, coalescing at full pressure; crosshair inside the gray ring when Brush size is tiny; watercolor / Pen / Blender / Lift single ring only; gray legible on the current paper/photo.`
    D. Full gate chain from the repo root: `pnpm --dir app exec tsc --noEmit`, then `pnpm --dir app exec vitest run`. Expected: green except the tolerated pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`; the flaky `physicPaintBridge.test.ts` 20 s timeout may trip under full-suite load). Fix any new failure in a file this plan touched before proceeding; do not touch unrelated failures. No package build (packages/efx-watercolor is untouched).
    E. Write `.planning/quick/261230-fum-in-studio-add-double-preview-of-brush-si/261230-fum-SUMMARY.md` in English: status, requirements fum-01..fum-04 with evidence for each, files modified, the gate results verbatim, decisions (gate = the top-bar dual-band context; 30% gray literal `#4d4d4d`; ring drawn behind the white ring; null when coalesced; ring also around the crosshair; no under-stroke; no CSS rule), and an "Artist live-UAT — PENDING" section with these rows verbatim, each marked PENDING (automated-ready until the artist's live check):
    - Hover with a Medium surface response (e.g. Gouache / Solid Bristle) and Max size > 0 → TWO concentric rings at the pointer: inner white ring = Brush size, outer 30% gray ring = the full-pressure reach (Brush size + Max size).
    - Drag Max size to 0 → the gray ring disappears (the white ring alone).
    - Press with the pen: the white ring grows with pressure toward the gray ring; at full pressure the two coincide (gray ring gone); release → white returns to Brush size and the gray ring reappears at the reach.
    - Brush size small enough for the crosshair (below 8 px) with a large Max size → the gray ring still surrounds the crosshair.
    - Watercolor / Pen / Blender / Lift tools → single white ring only (no gray ring).
    - The gray ring reads as 30% gray and stays legible over the current paper/photo (the literal `CURSOR_PRESSURE_RING_STROKE` is the single knob if not).
    - The two rings stay coaxial and share the tip's rotation/aspect (rounded and elliptical tips).
    Then run `git status` and report the changed files (do not commit unless the orchestrator asks).
  </action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run</automated>
  </verify>
  <done>
    The three skill references carry the quick 261230-fum double cursor preview; the full vitest run is green except the tolerated pre-existing files; `261230-fum-SUMMARY.md` exists with per-requirement evidence and the artist live-UAT rows marked PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer → cursor ring render (read-only) | `AquarelleBrushCursor` derives the gray ring from the signals it already reads (tool, tip, size, tuning, working height, pointer pressure); no user input is written anywhere |
| footprint law → ring geometry | `aquarellePressureRingFor` reuses `aquarelleFootprintFor` with the same input (only `pressure: 1, sizePressure: 1` pinned) — one law for engine, white ring and gray ring |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-fum-01 | Tampering | `aquarellePressureRingFor` (context gate + full-pressure radius) | low | mitigate | Reuses `aquarelleFootprintFor` with the same input (no retyped constants); gate mirrors the top bar's `surfaceBrushContext` (`tool === 'brush'` + `SURFACE_BRISTLE_RESPONSE_IDS.has(tipId)`); strict `>` (Max size 0 / unknown height / full-pressure pen → null); pinned by the new describe in `aquarelleFootprint.test.ts` |
| T-261230-fum-02 | Denial of Service | second footprint evaluation per cursor render | low | mitigate | `brushFor` is a single-entry signature cache (no procedural tip rebuild); the helper early-returns before the second `aquarelleFootprintFor` call outside the dual-band context; no new signal, no new effect (the cursor render path is otherwise unchanged) |
| T-261230-fum-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency and no install task in this plan — `package.json`, lockfiles and `Cargo.toml` are untouched; the package-legitimacy gate is not triggered |
</threat_model>

<verification>
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — green.
- `pnpm --dir app exec vitest run` — green except the tolerated pre-existing files (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`, flaky `physicPaintBridge.test.ts`).
- `grep -n "aquarellePressureRingFor\|AquarellePressureRing\|CURSOR_PRESSURE_RING_STROKE" app/src/components/physic-paint/engine/aquarelleFootprint.ts app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — definition, constant, helper call and component render sites present.
- `grep -n "surfaceBrushContext" app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — the gate the helper mirrors (file unchanged).
- Live UAT (artist, screenshots — no automated UI test): the double ring on hover with Max size > 0; no gray ring at Max size 0; white ring grows to the gray ring while pen-pressed and merges at full pressure; crosshair inside the gray ring; single ring on watercolor/Pen/Blender/Lift; 30% gray legible on the paper/photo; concentric rings with shared rotation/aspect.
</verification>

<success_criteria>
- fum-01: `aquarellePressureRingFor(input, current)` in `app/src/components/physic-paint/engine/aquarelleFootprint.ts` returns the full-pressure footprint (`pressure: 1, sizePressure: 1` via the shared `aquarelleFootprintFor`) only in the dual-band Brush context (`tool === 'brush'` + `SURFACE_BRISTLE_RESPONSE_IDS.has(tipId)`) and only when strictly larger than `current`; null for Max size 0 / unknown working height / full pen pressure / other tools / non-surface tips; same aspect/angle/rounded.
- fum-02: `AquarelleBrushCursor` draws a second concentric ring in 30% gray (`#4d4d4d`, `CURSOR_PRESSURE_RING_STROKE`, 1 px, no under-stroke) behind the white ring — same centre/angle/shape law, own dims via `footprintCssSize`, null under the 8 px long axis, rendered around the crosshair fallback too; the white ring, the heading gate and the crosshair are unchanged.
- fum-03: the two pinned test files updated/extended and green (the only old pin replaced: `const footprint = aquarelleFootprintFor({`); `tsc --noEmit` clean; full vitest run green except the tolerated pre-existing failures.
- fum-04: the three skill references updated; `261230-fum-SUMMARY.md` written with per-requirement evidence and the artist live-UAT rows PENDING.
- No new dependency, no package change, no payload/record/preference change, no new CSS rule, no dev server.
</success_criteria>

<assumption_delta_decision>
no change — display-only preview: no persisted payload/record key/preference/AQTL change; no engine law change (a pure app-side helper reusing the shared footprint law); no new dependency.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-fum-in-studio-add-double-preview-of-brush-si/261230-fum-SUMMARY.md` when done
</output>
