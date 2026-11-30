---
phase: 261130-htv
plan: 01
status: complete
subsystem: ui
tags: [preact, signals, css, canvas-zoom, viewport-breakout, custom-property, source-scan-pins]

requires:
  - quick: 261104-uyv
    provides: "the Studio canvas zoom viewport/region seam — the ONE clip in the region, the translate-only pan layer and the measured-container wiring this breakout rides"
provides:
  - "Absolute zoom breaks the canvas-zoom viewport out of the canvas-region mat: width/height calc(100% + 2 * P) with -P margins, so the sheet clips at the region edges on all four sides; Fit keeps the framed mat"
  - "ONE --physics-paint-canvas-mat custom property (the clamp) consumed by the region padding and the breakout — one seam, no duplicated literal"
  - "data-canvas-zoom mode attribute derived from the zoom store's isFit computed (narrow leaf read) — the break is MODE-driven, never measured-size-driven"
affects: [studio-canvas-chrome, live-uat]

actuals:
  tokens: 1439
  tasks: 2
  commits: 2
plan_head_before: 9d8e2599d60a146a0d9f614c8eb41f917fe0e4f9
plan_head_after: 4139a2394a3557f7c062d471b64e8751c636ba01

tech-stack:
  added: []
  patterns:
    - "CSS custom property as the ONE mat authority: the region padding and the absolute-zoom breakout both consume --physics-paint-canvas-mat; the clamp literal appears exactly once"
    - "Mode-driven layout breakout: data-canvas-zoom derives from the store's isFit computed, so the break flips on fit↔absolute only and cannot oscillate with the measured container"
    - "Narrow leaf subscription: the .value read lives in the small viewport leaf, never in the Studio view; a computed boolean means no per-tick re-render"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintCanvasZoomViewport.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts

key-decisions:
  - "Breakout on the viewport, not zeroed padding: the region keeps its padding for the Fit mat; only the absolute-mode viewport grows by 2P with -P margins, so Fit resolves to the identical computed padding."
  - "Mode-driven trigger (isFit), never a measured size: the measured container IS the viewport box, so a size-driven trigger would oscillate; the break is feedback-free by construction (T-261130-htv-02)."
  - "The 261130-htv doc line names the 'canvas-zoom mode attribute' without the literal token so the viewport source baseline stays exactly 1 occurrence."

requirements-completed: [261130-htv]

coverage:
  - id: D1
    description: "At every absolute zoom (wheel, pinch, presets, 1:1) and while panning, no dark band frames the sheet — the paper reaches the canvas region's edges on all four sides"
    requirement: "261130-htv"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintCanvasZoomWiring.test.ts — 'breaks the zoomed viewport out of the canvas-region mat (261130-htv)'"
        status: pass
    human_judgment: true
    rationale: "The pins prove the breakout rule shape and the mode attribute; only the artist can see the dark band gone at every zoom and while panning."
  - id: D2
    description: "Fit keeps today's framed presentation: the whole sheet visible and centred inside the region mat via the same custom property, zoom readout unchanged"
    requirement: "261130-htv"
    verification:
      - kind: unit
        ref: "physicsPaintCanvasZoomWiring.test.ts region-rule pins (mat variable + padding) + physicsPaintCanvasZoom.test.ts (20 tests)"
        status: pass
    human_judgment: true
    rationale: "Fit's computed padding is pinned structurally; the framed look and the fit readout need the live Studio."
  - id: D3
    description: "Zoom/pan laws untouched: cursor-anchored zoom, free pan, Fit/1:1/presets, middle-drag and Shift+Space; floating chrome stays anchored and legible over the paper"
    requirement: "261130-htv"
    verification:
      - kind: unit
        ref: "physicsPaintCanvasZoom.test.ts (20) + physicsPaintHandToolWiring.test.ts (11) + CanvasArea.handPan.test.ts + PhysicsPaintCanvasActionStack.test.ts (9) + PhysicsPaintApplyProgressPill.test.ts (5)"
        status: pass
    human_judgment: true
    rationale: "Store math and wiring pins are green; the live feel of anchored zoom, pan and the chrome seats is the artist's row."
---

# Quick 261130-htv: the zoomed Studio canvas reaches the region edges

**At every absolute zoom the paper now fills the canvas region edge-to-edge — the dark padding mat is gone while zoomed or panning — while Fit keeps today's framed, centred whole-sheet presentation through the same single mat custom property.**

Display-only: no store, mount, pan-leaf, pill, view, engine, capture/cache or export change. The zoom and pan laws are byte-intact.

## What shipped

### Task 1 — `7c476c8bc`

- `PhysicsPaintCanvasZoomViewport.tsx`: one render-body read `const zoomFit = physicsPaintCanvasZoom.isFit.value;` in the OUTER component (a narrow leaf; `isFit` is a computed boolean, so it flips only on fit↔absolute mode changes). The viewport div carries `data-canvas-zoom={zoomFit ? 'fit' : 'absolute'}` between the class and the ref; the file-top doc gains the 261130-htv line. No `@preact/signals` import added (the 261105-cgl pin stays).
- `physicsPaintStudio.css`: `.physics-paint-canvas-region` declares `--physics-paint-canvas-mat: clamp(16px, 2.4vw, 32px);` and `padding: var(--physics-paint-canvas-mat);` (Fit resolves to the identical computed padding). Immediately after the `.physics-paint-canvas-zoom-pan` rule, the breakout rule `.physics-paint-canvas-zoom-viewport[data-canvas-zoom='absolute']` sets `width`/`height: calc(100% + 2 * var(--physics-paint-canvas-mat));` and `margin: calc(-1 * var(--physics-paint-canvas-mat));` — the border box lands exactly on the region's padding box, so zero band; the flex centre and every client-rect-derived mapping stay put.

### Task 2 — `4139a2394`

- `physicsPaintCanvasZoomWiring.test.ts`: ONE new case inside the existing 261104-uyv describe — the mode read + attribute literals, the no-signals-import / reset pins, the three breakout declarations, the region mat variable + padding (Fit keeps the mat), and the breakout selector appearing exactly once. Read-only text pins (`@vitest-environment node`).

## Gate results (verbatim, final tree)

1. **Diff scope** — exactly the 3 declared files: `3 files changed, 44 insertions(+), 2 deletions(-)`. No store, mount, pan leaf, zoom bar, view, engine or export path touched.
2. **Typecheck** — `pnpm --dir app run typecheck` exit 0 (after each task on the final tree).
3. **Six targeted suites** —

```
 Test Files  6 passed (6)
      Tests  64 passed (64)
```

4. **New pin runs** — `physicsPaintCanvasZoomWiring.test.ts` is 9/9 (was 8; the 261130-htv case passes).
5. **Full app suite** — `pnpm --dir app exec vitest run`:

```
 Test Files  1 failed | 470 passed | 2 skipped (473)
      Tests  1 failed | 9946 passed | 1 skipped | 96 todo (10044)
```

The one failure is the DOCUMENTED pre-existing stale pin, not from this diff (its target file is untouched — the plan-head diff names only the 3 quick files): `aquarelleLiftEraseContract.test.ts > records the ENGINE-resolved tool per stroke, never a stale carried value` (line 118). Reported, not fixed here — the plan's sole allowance.
6. **Grep baselines** — `data-canvas-zoom` in the viewport = 1 [HEAD=0 EXPECT=1]; breakout selector in the CSS = 1 [HEAD=0 EXPECT=1]; `--physics-paint-canvas-mat` in the CSS = 5 [HEAD=0 EXPECT=5]; `clamp(16px, 2.4vw, 32px)` in the CSS = 1 [HEAD=1 EXPECT=1].
7. No dev server started; `vitest run` only, never watch.

## Task Commits

1. **Task 1: break the zoomed viewport out of the canvas-region mat** — `7c476c8bc` (fix)
2. **Task 2: pin the zoomed canvas mat breakout seam** — `4139a2394` (test)

Measured: `git rev-list --count 9d8e2599d..HEAD` = 2; docs commit handled by the orchestrator, not here.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

- The first draft of the 261130-htv doc-comment line contained the literal `data-canvas-zoom` token, which pushed the viewport's source baseline to 2 against the plan's EXPECT=1; reworded to "the canvas-zoom mode attribute" before any commit. No production impact.

## Known Stubs

None — no hardcoded empty values, no placeholder copy, no unwired data sources. The breakout consumes the same mat variable the region padding uses.

## Threat Flags

None beyond the plan's register — no new network, auth, file-access or persistence surface. T-261130-htv-02 is mitigated as planned: the break is mode-driven (the wiring pin freezes the attribute shape and the fit-keeps-the-mat rule), so the measured container cannot feed back into the padding.

## Live UAT rows — PENDING the artist (NOTHING claimed passed)

1. Studio opens on the fitted sheet: unchanged framed presentation — whole sheet visible, centred, the usual dark mat around it.
2. Zoom in with the wheel/pinch (or a preset / 1:1): the dark frame disappears — the paper reaches the canvas region's edges on all four sides; panning keeps it edge-to-edge with no band returning.
3. Press Fit: the mat returns and the whole sheet is visible again; the zoom % readout matches the framed fit.
4. While zoomed: the wheel/pinch anchor point stays under the cursor; middle-drag and Shift+Space pan still work; the zoom pill (bottom-right) and the top-left action stack stay legible over the paper; the apply pill stays centred.
5. Paint, undo/redo, a re-render and a key leave/reopen show the same paint as before (display-only change).

## Self-Check: PASSED

- SUMMARY file exists on disk.
- Commits `7c476c8bc` and `4139a2394` are ancestors of HEAD.
- Plan-head diff is confined to the 3 declared files.
- Working tree carries only the untracked SUMMARY (docs commit owned by the orchestrator).
