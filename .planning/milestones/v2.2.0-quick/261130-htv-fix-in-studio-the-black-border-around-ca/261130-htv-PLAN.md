---
phase: 261130-htv
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts
autonomous: true
requirements: [261130-htv]
estimate:
  tokens: 15000
  raw_tokens: 30000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "Fit (Studio open, Fit press) renders today's framed presentation unchanged: the whole sheet visible and centred inside the 16-32px region mat — the clamp resolves to the same computed padding through the new mat custom property."
    - "At every absolute zoom (wheel, pinch, presets, 1:1) and while panning, no dark band frames the sheet: the viewport reaches the canvas region's edges on all four sides, so the sheet and its bound overlays clip there instead of stopping at the old padding frame."
    - "Zoom and pan laws are untouched: cursor-anchored zoom, the translate-only pan layer, the zoom percent readout, Fit/1:1/presets, middle-drag and Shift+Space pan behave exactly as shipped."
    - "Display-only: engine working size, paperTextureScale, paint bytes, captures, the sheet cache, re-render adoption and export are untouched."
    - "Floating chrome stays anchored: the zoom pill (bottom-right), the action stack (top-left), the centred apply pill, pickers and dialogs keep their canvas-region seats and stay legible over the sheet."
  artifacts:
    - app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx
      to: app/src/components/physic-paint/view/physicsPaintCanvasZoom.ts
      via: "the narrow render-body read physicsPaintCanvasZoom.isFit.value feeding the viewport's data-canvas-zoom attribute (mode flips only; no per-tick re-render)"
    - from: app/src/components/physic-paint/physicsPaintStudio.css
      to: "the canvas region padding"
      via: "--physics-paint-canvas-mat: ONE clamp value consumed by the region padding and the absolute-mode viewport breakout (width/height + negative margins)"
    - from: "the absolute-mode viewport box (region edges)"
      to: "PhysicsPaintCanvasMount's ResizeObserver container"
      via: "the measured container grows to the unpadded region in absolute mode; the break is mode-driven, never size-driven, so the measurement cannot feed back into the padding"
---

<objective>
Remove the dark padding frame around the Studio canvas while the view is zoomed: the sheet must reach the canvas region's edges at every absolute zoom, while Fit keeps today's framed presentation.

Root cause (verified in the tree, no blind CSS tweak): `.physics-paint-canvas-region` (app/src/components/physic-paint/physicsPaintStudio.css:1290-1301) is a flex-centre cell with `padding: clamp(16px, 2.4vw, 32px)` and `background: #222529`. The zoom viewport (`.physics-paint-canvas-zoom-viewport`, css:1309-1316) is `width/height: 100%` of that CONTENT box, so at every zoom the sheet is clipped 16-32px short of the region edges and the region background paints the dark band the user reported. It is padding, not letterboxing — that is why it "persists" when zooming.

Fix: while the zoom mode is absolute, the viewport breaks out of the mat (grow by twice the pad, cancel with negative margins; the region is flex-centred with symmetric padding, so the box stays centred and its border box lands exactly on the region's padding box). The trigger is the zoom MODE (`physicsPaintCanvasZoom.isFit`), never a measured size: the measured container IS the viewport box, so a size-driven trigger would oscillate (break-out grows the container, flipping the trigger back). No `:has()` dependency; the seam stays self-contained on the viewport and is display-only.

Purpose: the artist wants the paper to fill the visible area when zoomed — no black frame to work around.
Output: the viewport mode attribute + the mat variable/breakout rule + one wiring pin; no store, mount, engine or export change.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx`
- `app/src/components/physic-paint/physicsPaintStudio.css`
- `app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts`

Do NOT touch: `physicsPaintCanvasZoom.ts` (the store), `PhysicsPaintCanvasMount.tsx` (sizing/mount), `PhysicsPaintCanvasZoomPanLayer` (the narrow pan leaf), `PhysicsPaintCanvasZoomBar.tsx`, `PhysicsPaintStudioView.tsx`, the engine, the capture/cache paths, or any export/persistence path. This is a display-only layout seam — if an edit would change what the paint looks like, stop and report.

# Geometry law (why this shape is exact)

- Region: `display:flex; align-items:center; justify-content:center`, symmetric padding P = clamp(16px, 2.4vw, 32px), background #222529. No grid gap (`.physics-paint-studio` declares none) and no other wrapper padding — P is the whole band.
- Fit: viewport = 100% x 100% of the content box → a P-wide dark frame all around (intended mat).
- Absolute: viewport width `calc(100% + 2 * P)` / height same, margins `-P` → border box = content box + 2P = the region's padding box = its border box (no border) → zero band; the sheet clips at the region edges.
- Centre is invariant: symmetric padding, flex centring, symmetric negative margins → the viewport centre stays the region centre in both states. `cursorFromClient` (viewport rect centre) and `resolveCursorAnchoredPan` therefore need no change; there is no re-anchor jump at the fit→absolute transition.
- The measured container (the tracks group, absolute inset:0 of the stack = 100% of the viewport) grows by 2P in absolute mode; `hasOverflow` and Fit then measure the unpadded region — correct by construction, and feedback-free because the trigger is the MODE.

# Test rules

- `vitest run` only, never watch. Package manager is pnpm.
- Do not run the dev server or any Tauri app.
- Vitest collects only `.test.ts` — every verify target below is `.test.ts`.
- Typecheck command: `pnpm --dir app run typecheck`. Filtered suites: `pnpm --dir app exec vitest run <paths relative to app/>`.

# Reactivity rules (efx-preact-reactivity skill — mandatory)

- The `isFit.value` read lives in `PhysicsPaintCanvasZoomViewport`, a narrow leaf, NOT in `PhysicsPaintStudioView` (rule 5: a `.value` read subscribes the whole component). `isFit` is a computed boolean; `@preact/signals` notifies only when the boolean flips, so the leaf re-renders at fit↔absolute mode changes only — never per zoom tick, pan, or drag.
- No signal writes in render bodies, no new effects, no hooks added. The existing `[]`-deps effects and the pan leaf are untouched.

# Studio paint rule (efx-studio-paint skill)

This plan changes canvas chrome only. Paint output, compositing laws, live↔committed parity, capture merge, seeds and the sheet cache must not change. No probe is required for a display-only seam; the live UAT rows at the bottom are the visible-surface gate.

# HEAD baselines (recorded 2026-11-30, branch dev)

- `data-canvas-zoom` in `PhysicsPaintCanvasZoomViewport.tsx`: HEAD=0 → EXPECT=1.
- `.physics-paint-canvas-zoom-viewport[data-canvas-zoom='absolute']` in `physicsPaintStudio.css`: HEAD=0 → EXPECT=1.
- `--physics-paint-canvas-mat` in `physicsPaintStudio.css`: HEAD=0 → EXPECT=5 (declaration + padding use + width calc + height calc + margin calc; keep the identifiers out of CSS comments so the count stays exact).
- `clamp(16px, 2.4vw, 32px)` in `physicsPaintStudio.css`: HEAD=1 → EXPECT=1 (moved into the custom-property declaration, never duplicated).
- Pre-existing failure allowance (STATE.md 2026-11-30): the `aquarelleLiftEraseContract` stale pin may still fail in the full suite; no other failure is acceptable.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Break the zoomed viewport out of the canvas-region mat</name>
  <files>app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx, app/src/components/physic-paint/physicsPaintStudio.css</files>
  <action>
1. In `PhysicsPaintCanvasZoomViewport.tsx`, in the OUTER `PhysicsPaintCanvasZoomViewport` component body (before the first `useEffect`, not in `PhysicsPaintCanvasZoomPanLayer`), add one render-body read written exactly as `const zoomFit = physicsPaintCanvasZoom.isFit.value;` (the store is already imported on line 3; do NOT add any import from `@preact/signals` — a source pin in `physicsPaintHandToolWiring.test.ts` forbids it in this file).

2. Change the returned viewport div (currently `<div class="physics-paint-canvas-zoom-viewport" ref={viewportRef}>`) to carry the new attribute on the same line, written exactly as `data-canvas-zoom={zoomFit ? 'fit' : 'absolute'}` placed between the class and the ref. Keep the class literals and the ref untouched. Extend the file-top doc comment with one 261130-htv line: the attribute drives the CSS region-mat breakout; the read is a narrow leaf subscription that flips only on fit↔absolute mode changes.

3. In `physicsPaintStudio.css`, on `.physics-paint-canvas-region` (lines 1290-1301) add the custom property `--physics-paint-canvas-mat: clamp(16px, 2.4vw, 32px);` and replace the inline padding with `padding: var(--physics-paint-canvas-mat);`. Do not change `background`, the flex alignment, or any other declaration — Fit must resolve to the identical computed padding.

4. Immediately after the `.physics-paint-canvas-zoom-pan` rule (which ends near line 1321), add a rule whose selector is written exactly as `.physics-paint-canvas-zoom-viewport[data-canvas-zoom='absolute'] {` (opening brace on the same line — the test helper searches `selector + ' {'`) with exactly these three declarations: `width: calc(100% + 2 * var(--physics-paint-canvas-mat));`, `height: calc(100% + 2 * var(--physics-paint-canvas-mat));`, `margin: calc(-1 * var(--physics-paint-canvas-mat));`. Add a short comment above it stating: display-only 261130-htv; absolute zoom breaks out of the region mat so the sheet clips at the region edges; Fit keeps the mat; the break is mode-driven (never a measured-size comparison) because the measured container is the viewport box — a size-driven trigger would oscillate; the region is flex-centred with symmetric padding so the centre (and every client-rect-derived mapping) is unchanged. The comment must not contain the literal `--physics-paint-canvas-mat` token or `clamp(16px, 2.4vw, 32px)`.

5. Do NOT zero the region padding outright, do NOT use `:has()`, do NOT touch the pan leaf, the store, the mount, the zoom pill, the view, or any engine/paint/export path.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts src/components/physic-paint/view/physicsPaintCanvasZoom.test.ts src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts</automated>
  </verify>
  <done>The viewport carries `data-canvas-zoom` ('fit' on Studio open, 'absolute' after any zoom action); the CSS mat variable and the breakout rule exist with the pinned declarations; typecheck and the three existing zoom/hand suites are green; the HEAD grep gates hold (`data-canvas-zoom`=1, breakout selector=1, mat token=5, clamp literal=1).</done>
</task>

<task type="auto">
  <name>Task 2: Pin the zoomed mat seam and sweep the neighbouring suites</name>
  <files>app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts</files>
  <action>
1. Extend the existing `describe('Studio canvas zoom wiring (261104-uyv)')` in `physicsPaintCanvasZoomWiring.test.ts` with ONE new case (comment 261130-htv), reusing the file's `readFileSync` fixtures (`view`, `viewport`, `css`) and its `ruleBody` helper. Assert:
   - the viewport source contains `const zoomFit = physicsPaintCanvasZoom.isFit.value;` and the exact literal `data-canvas-zoom={zoomFit ? 'fit' : 'absolute'}`;
   - the viewport source still does NOT contain `from '@preact/signals'` (the 261105-cgl pin) and still contains `physicsPaintCanvasZoom.resetForStudioOpen();`;
   - `ruleBody(css, ".physics-paint-canvas-zoom-viewport[data-canvas-zoom='absolute']")` contains `width: calc(100% + 2 * var(--physics-paint-canvas-mat));`, `height: calc(100% + 2 * var(--physics-paint-canvas-mat));` and `margin: calc(-1 * var(--physics-paint-canvas-mat));`;
   - `ruleBody(css, '.physics-paint-canvas-region')` contains `--physics-paint-canvas-mat: clamp(16px, 2.4vw, 32px);` and `padding: var(--physics-paint-canvas-mat);` (Fit keeps the mat);
   - the breakout selector appears exactly once in the stylesheet (`css.split(...).length - 1 === 1`).
   Keep it read-only text pins (the suite is `@vitest-environment node`); do not edit the store or any other suite.

2. Run the targeted suites below. Then run the FULL app suite in the background: `pnpm --dir app exec vitest run` (never watch; it may take several minutes). The ONLY allowed failure is the documented pre-existing `aquarelleLiftEraseContract` stale pin (STATE.md 2026-11-30); fewer failures is fine; any other failing test name fails this task — report it in the SUMMARY, do not silence it.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts src/components/physic-paint/view/physicsPaintCanvasZoom.test.ts src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/layout/CanvasArea.handPan.test.ts</automated>
  </verify>
  <done>The new 261130-htv pin passes; the five neighbouring suites stay green (region-block, zoom-bar and hand-tool pins untouched); typecheck clean; the full app suite reports only the documented pre-existing `aquarelleLiftEraseContract` failure, if still present.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| user zoom/pan input → canvas viewport | pointer/wheel/gesture events drive the zoom store; no data crosses a realm boundary here |
| CSS layout → engine display | unchanged: the seam edits box geometry only; the engine's working size, backing store and paint bytes are never read or written by it |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|-----------|-----------|----------|-------------|-----------------|
| T-261130-htv-01 | Tampering | `data-canvas-zoom` attribute / region mat seam | low | accept | The attribute is derived read-only from the zoom store's own fit state; no user-controlled data crosses a boundary and no privileged path is added — a CSS-only layout change. |
| T-261130-htv-02 | Denial of service (availability) | viewport breakout ↔ ResizeObserver container measurement | low | mitigate | The break is driven by the zoom MODE (fit↔absolute), never by a measured size, so the container write cannot feed back into the padding; the pin test freezes the mode-driven shape and the fit-keeps-the-mat rule. |
| T-261130-htv-SC | Tampering | package installs | low | accept | No npm/pip/cargo install task exists in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — every changed path is one of the 3 declared files (plus the plan/summary themselves).
2. `pnpm --dir app run typecheck` — clean.
3. Targeted suites, all green:
   - `pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts src/components/physic-paint/view/physicsPaintCanvasZoom.test.ts src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/layout/CanvasArea.handPan.test.ts`
4. Full suite in the background: `pnpm --dir app exec vitest run` (run, never watch). If an unrelated pre-existing failure surfaces, record its exact name in the SUMMARY and do not fix it here — the only known allowance is `aquarelleLiftEraseContract`.
5. Grep baselines on the final tree:
   - `data-canvas-zoom` in `PhysicsPaintCanvasZoomViewport.tsx` = 1 [HEAD=0 EXPECT=1]
   - `.physics-paint-canvas-zoom-viewport[data-canvas-zoom='absolute']` in `physicsPaintStudio.css` = 1 [HEAD=0 EXPECT=1]
   - `--physics-paint-canvas-mat` in `physicsPaintStudio.css` = 5 [HEAD=0 EXPECT=5]
   - `clamp(16px, 2.4vw, 32px)` in `physicsPaintStudio.css` = 1 [HEAD=1 EXPECT=1]
6. No dev server started; no watch mode.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Studio opens on the fitted sheet: unchanged framed presentation — whole sheet visible, centred, the usual dark mat around it.
2. Zoom in with the wheel/pinch (or a preset / 1:1): the dark frame disappears — the paper reaches the canvas region's edges on all four sides; panning keeps it edge-to-edge with no band returning.
3. Press Fit: the mat returns and the whole sheet is visible again; the zoom % readout matches the framed fit.
4. While zoomed: the wheel/pinch anchor point stays under the cursor; middle-drag and Shift+Space pan still work; the zoom pill (bottom-right) and the top-left action stack stay legible over the paper; the apply pill stays centred.
5. Paint, undo/redo, a re-render and a key leave/reopen show the same paint as before (display-only change).
</verification>

<success_criteria>
- At every absolute zoom the paper fills the canvas region edge-to-edge (no dark padding frame), including while panning; Fit keeps today's mat and centred whole-sheet view.
- The seam is ONE mat custom property plus a mode-driven breakout on the viewport; the store, mount, pan leaf, zoom pill, view, engine, captures, cache and export are untouched.
- Typecheck clean; the new wiring pin and all listed suites pass; the full suite shows no new failures; the diff is confined to the 3 declared files.
- The five live UAT rows are handed to the artist as PENDING.
</success_criteria>

<output>
Create `.planning/quick/261130-htv-fix-in-studio-the-black-border-around-ca/261130-htv-SUMMARY.md` when done
</output>
