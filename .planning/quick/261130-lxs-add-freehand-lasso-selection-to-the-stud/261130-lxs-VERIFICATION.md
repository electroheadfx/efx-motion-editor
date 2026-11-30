---
phase: 261130-lxs
verified: 2026-11-30T15:18:25Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - .planning/quick/261130-lxs-add-freehand-lasso-selection-to-the-stud/261130-lxs-PLAN.md
  - .planning/quick/261130-lxs-add-freehand-lasso-selection-to-the-stud/261130-lxs-SUMMARY.md
  - app/src/components/canvas/transformHandles.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.ts
  - app/src/components/physic-paint/view/scriptStrokeLasso.test.ts
  - app/src/components/physic-paint/view/scriptStrokeLasso.ts
covered_digest: "v4:sha256:491b6ee8a05d5eeed41b8d1027de2c3c69b03a670ed0a000deb81a8dd7fd5b08"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Enter Select (A) on a frame with several painted strokes; press on empty canvas and drag a loop around some of them."
    expected: "A dashed amber loop follows the pointer; on release exactly the fully-enclosed strokes are selected."
    why_human: "Visual gesture on the real Studio surface (WKWebView pointer stream); the unit harness dispatches handlers directly and cannot prove what the artist sees."
  - test: "Loop a stroke that pokes out of the boundary, and a thin stroke hugging the loop edge from inside; then a stroke comfortably inside."
    expected: "The poking stroke and the edge-hugging thin stroke are NOT selected; the comfortably-inside stroke is selected."
    why_human: "The half-brush-size inflation law is unit-pinned on hand-computed geometry, but the artist must confirm it against real recorded brush sizes on screen."
  - test: "Shift-drag and Cmd/Ctrl-drag over enclosed strokes with an existing selection."
    expected: "Shift adds the enclosed strokes; Cmd/Ctrl toggles each enclosed stroke (selected ones drop out)."
    why_human: "Live modifier keys on the real platform; unit tests pin the captured-mode law but not the platform key state."
  - test: "Press and release under 3px on empty canvas, plain and with Shift/Cmd held."
    expected: "Plain clears the selection; Shift/Cmd keeps it (the shipped empty-click law)."
    why_human: "Real pointer event delivery for a sub-threshold click on the Studio surface."
  - test: "During a lasso drag, press Esc; also release outside the canvas (pointercancel)."
    expected: "Esc discards the loop and leaves the selection untouched; the next release commits nothing; pointercancel behaves the same."
    why_human: "Capture-phase window keyboard handling and real pointer cancellation are only observable live."
  - test: "Drag starting ON a stroke; drag a transform handle; Alt+click a stroke."
    expected: "The stroke drag still moves the selection with the shipped ghost; the handle still transforms; Alt+click still deletes."
    why_human: "Shipped gesture feel and visual ghost on the live surface; code paths are unchanged and unit-pinned."
  - test: "With the Eraser (lift) filter active, loop eraser ribbons; loop a vector stroke."
    expected: "Only fully-enclosed eraser ribbons are selected under the listed ribbon radius law; the vector stroke joins the selection."
    why_human: "Requires real eraser strokes and vector strokes on screen under the live type filter."
  - test: "Verify nothing else changed: painting, hit-testing, the stroke list, stack positions, undo history (a lasso adds NO undo entry) and the rendered artwork."
    expected: "All unchanged; a lasso release creates no undo entry."
    why_human: "Cross-surface regression check only observable by driving the Studio."
---

# Quick 261130-lxs: Freehand lasso selection on the Studio Move/Edit Select surface — Verification Report

**Task Goal:** Add freehand LASSO selection to the Studio Move/Edit (Select, A) surface — press on empty canvas, drag a freehand loop; on release, every stroke of the current edit frame whose whole visible footprint lies inside the loop joins the selection (plain replaces, Shift adds, Cmd/Ctrl toggles); drag-under-3px stays a click; a drag starting on a stroke keeps the shipped drag-move.
**Verified:** 2026-11-30T15:18:25Z
**Status:** human_needed
**Re-verification:** No — initial verification
**Mode:** quick task (no ROADMAP phase entry; must-haves from the PLAN frontmatter plus the task goal)

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | In Studio Select (A) mode, pressing on EMPTY canvas and dragging draws a dashed freehand loop; releasing selects every stroke of the current edit frame whose WHOLE visible footprint lies inside the loop — every point inflated by half the brush size, an Eraser by its listed ribbon/hit radius — honoring the active type filter, vector strokes included. | ✓ VERIFIED (live visual pending, see Human Verification) | `ScriptStrokeOverlay.tsx:366-377` arms the lasso on an empty press; `:427-433` writes the preview past the 3px threshold; `:471-492` calls `lassoSelect` once and commits once on release; `aquarelleStrokeSelection.ts:642-660` maps the shipped listing through `strokeFootprintInsideLoop` with `paintLassoRadiusPx` (size/2) / `entry.hitRadiusPx` (lift, MIN floor), every recorded point via `aquarelleStrokePointsPx`, live filter default; vector strokes included (`matchesAquarelleStrokeFilter` keys on tool only; test 86110). Passing suites: `ScriptStrokeOverlay.lasso.test.ts` (17), `aquarelleStrokeSelection.test.ts` (119). |
| 2 | Lasso modifiers match the shipped clicks: plain drag REPLACES, Shift-drag ADDS, Cmd/Ctrl-drag TOGGLES; a release that never crossed the 3px drag threshold stays a click (plain empty clear, additive empty keeps); a loop with fewer than 3 points commits nothing and leaves the selection untouched. | ✓ VERIFIED | Mode captured at pointerdown (`ScriptStrokeOverlay.tsx:346-377`; Cmd/Ctrl⇒toggle, Shift⇒add, else replace). Sub-threshold release applies the shipped click law (`:475-481`). `< LASSO_MIN_LOOP_POINTS` returns before the adapter (`:482-484`; `scriptStrokeLasso.ts:28`). Tests: "applies the click law under the threshold", "keeps the selection on a sub-threshold Shift or Cmd release", "never retargets from a modifier change after pointerdown", "commits nothing for a crossed release under the 3-point loop minimum" — all green. |
| 3 | A drag starting ON a stroke still performs the existing drag-move, and a press on a transform handle still wins; Alt+empty and the hover cursors are unchanged. | ✓ VERIFIED | Handle branch precedes the stroke hit (`ScriptStrokeOverlay.tsx:314-334`, unchanged); non-null hit arms the shipped drag gesture (`:380-397`); Alt and additive stroke branches byte-unchanged (`:338-365`). Tests: "a press ON a stroke still arms the drag-move, never the lasso" (release calls `onMoveStrokes([7],10,0)`), "Cmd/Shift stroke presses toggle/add without a gesture; Alt+stroke deletes", "Alt+empty keeps the shipped early return" — green. Hover-cursor branch unchanged (`:400-418`). |
| 4 | Esc or pointercancel during a lasso discards the loop and leaves the selection untouched; Escape is consumed by the in-flight gesture only (one Escape, one layer) and passes through untouched when no lasso is armed. | ✓ VERIFIED | Capture-phase window listener armed in `armLasso` (`ScriptStrokeOverlay.tsx:277-298`) consumes only when the gesture is current AND the preview is live, then `preventDefault` + `stopImmediatePropagation` + `discardLasso`; `discardLasso` (`:245-250`) never writes the selection; `handlePointerCancel` discards a lasso (`:519-522`); `armedLassoEscape` slot guarantees one armed listener and self-removal of orphans (`:144-150`, `:281`). Tests: consumes Escape/clears/no commit, non-Escape pass-through, sub-threshold pass-through + self-disarm, orphan self-removal, stale-listener replacement, pointercancel discard — green. |
| 5 | Selection only: no script mutation, no engine call, no AQTL/cache/stack/hit-test change. The ONLY selection write happens on pointerup (one commit), and the in-drag loop preview is a display-only signal read by the overlay leaf alone. | ✓ VERIFIED | Drag path writes only `setScriptStrokeLasso(gesture.points)` (`ScriptStrokeOverlay.tsx:427-433`); release performs exactly one `commitScriptStrokeLassoSelection` through the shipped compare-then-write `sameSelection` (`scriptStrokeEdition.ts:418-434`); `scriptStrokeLasso` is read only at `ScriptStrokeOverlay.tsx:195` (`.value`) and `:287` (`.peek()` live-state check) — repo-wide grep shows no other reader. Lasso tests assert `onMoveStrokes`/`onDeleteStrokes` never fire from a lasso. `setScriptSelectMode(false)` clears the preview (`scriptStrokeEdition.ts:441-446`). Edition commit tests prove ONE notification per real commit. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Deferred Items

None — every must-have is met in this quick; no gap was matched to a later phase.

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/canvas/transformHandles.ts` | ONE signature widening to `readonly Point[]`, body unchanged | ✓ VERIFIED | +8/−2 lines; `pointInPolygon(point, polygon: readonly Point[])`; ray-casting body untouched; `readonly polygon` count = 1 |
| `app/src/components/physic-paint/view/scriptStrokeLasso.ts` | Pure containment law, `LASSO_MIN_LOOP_POINTS`, inflation via `distanceToSegmentPx`, closing edge included | ✓ VERIFIED | 60 lines, signal-free/Preact-free; guards on loop < 3 / empty stroke / non-finite points; `pointInPolygon(` count = 1; `sanitizeRadiusPx` maps 0/NaN to the perimeter law |
| `app/src/components/physic-paint/view/scriptStrokeEdition.ts` | `ScriptStrokeLassoMode`, preview signal with compare-then-write setter, idempotent clear, ONE commit helper, optional port member, mode-off clears preview | ✓ VERIFIED | Exactly as specified at :369-447 and :672-683; `lassoSelect?(` count = 1 |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` | Live-filter adapter over the shipped listing; paint size/2, lift listed radius; port member | ✓ VERIFIED | `lassoSelectAquarelleStrokes` :642-660; `paintLassoRadiusPx` :623-626; port `Pick` + member :726-739; `lassoSelect:` count = 1; spread reaches both Studio and watercolor consumers with zero call-site edits (`PhysicsPaintStudio.tsx:10192-10201`, `AquarelleStrokeOverlay.tsx:72-80`) |
| `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` | Lasso gesture union/arm/move/up/cancel, Esc listener, dashed preview, mount line byte-identical | ✓ VERIFIED | `ScriptLassoGesture` :123-135; arm :258-304; preview polyline `#f59e0b`/1.5/`6 4`/non-scaling/no fill :811-821; mount line :205 byte-identical; preview testid count = 1; hooks count = 0; no aquarelle listing import (`listSelectableAquarelleStrokes` = 0) |
| `app/src/components/physic-paint/view/scriptStrokeLasso.test.ts` | Convex/concave/bow-tie/boundary/inflation/degenerate + readonly signature | ✓ VERIFIED | 15 cases, hand-computed coordinates, green |
| `app/src/components/physic-paint/view/scriptStrokeEdition.test.ts` | Preview-signal and commit laws, optional port member | ✓ VERIFIED | 38 cases total (new lasso describes included), green |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts` | Adapter scope/filter/vector/lift-radius laws | ✓ VERIFIED | 119 cases total (new lasso adapter describe included), green |
| `app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts` | Overlay gesture paths + Esc + shipped-branch pins + source pins | ✓ VERIFIED | 17 cases, green; harness materializes vnodes without DOM and stubs `window` for Esc |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `ScriptStrokeOverlay.tsx` | `scriptStrokeEdition.ts` | Preview signal written on pointermove, cleared on release/cancel; ONE commit helper on pointerup | ✓ WIRED | `setScriptStrokeLasso(` in move (:431), `clearScriptStrokeLasso()` (:249, :474), `commitScriptStrokeLassoSelection(` (:488). Tests pin one adapter call + one commit. |
| `ScriptStrokeOverlay.tsx` | `aquarelleStrokeSelection.ts` | Optional port member `lassoSelect`; overlay asks for inside ids and never lists geometry | ✓ WIRED | Capability gate at :351/:360/:371; adapter implemented :737-738; carried by the port spread in both consumers (no call-site edits) |
| `aquarelleStrokeSelection.ts` | `scriptStrokeLasso.ts` | Listing entries mapped through `strokeFootprintInsideLoop`; `entry.hitRadiusPx` for lift, size/2 for paint | ✓ WIRED | `lassoSelectAquarelleStrokes` :642-660; `hitRadiusPx` verified as `liftStrokeRadiusPx` (the hit/ribbon law) at `aquarelleLiftRibbon.ts:320` |
| `scriptStrokeLasso.ts` | `canvas/transformHandles.ts` | `pointInPolygon` even-odd containment | ✓ WIRED | Import at :24; closing edge included via `(index + 1) % loopPx.length` :52-56 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `ScriptStrokeOverlay.tsx` lasso commit | `gesture.points` → `lassoSelect` result → `scriptSelectedStrokeIds` | Real pointer events → captured loop; adapter iterates the real registry via `listSelectableAquarelleStrokes` and every recorded point via `aquarelleStrokePointsPx` | Yes — adapter test records real strokes through `recordAquarelleStroke` and asserts ids | ✓ FLOWING |
| `ScriptStrokeOverlay.tsx` preview | `scriptStrokeLasso` signal | Pointermove pushes real canvas points | Yes — polyline renders the drawn points (`points` prop pinned) | ✓ FLOWING |
| Selection render | `scriptSelectedStrokeIds` | Commit helper writes the set; overlay reads it for highlights | Yes — shipped selection rendering unchanged | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Containment + edition seam + aquarelle adapter + overlay gesture | `pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeLasso.test.ts src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts` | `Test Files 4 passed (4) — Tests 189 passed (189)` | ✓ PASS |
| Shipped pin suites (overlay render + Studio pins) | `pnpm --dir app exec vitest run src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | `Test Files 2 passed (2) — Tests 564 passed (564)` (103 + 461) | ✓ PASS |
| Typecheck | `pnpm --dir app run typecheck` | `tsc --noEmit` exits 0 | ✓ PASS |
| Diff scope | `git diff --name-only bf604a477..HEAD` | exactly the 9 declared files | ✓ PASS |
| Grep baselines | readonly polygon=1, `pointInPolygon(` in lasso=1, `lassoSelect?(` in edition=1, `lassoSelect:` in aquarelle=1, preview testid in overlay=1, listing identifier in overlay=0, hooks in overlay=0 | all match the plan's EXPECT values | ✓ PASS |

### Probe Execution

N/A — no probes declared or implied for this quick (not a migration/tooling phase); the vitest suites above are the executable evidence.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261130-lxs | `261130-lxs-PLAN.md` | Freehand lasso selection on the Studio Move/Edit Select surface (selection-only, shipped listing scope, even-odd containment + half-brush inflation, pointerdown-captured modifiers, Esc/pointercancel discard) | ✓ SATISFIED | All five truths verified; 189 + 564 tests green; typecheck clean; diff confined to the 9 declared files. Quick-task IDs are not tracked in `REQUIREMENTS.md` (grep: no entry), so there are no orphaned roadmap requirements for this quick. |

### Test Quality Audit

| Test File | Linked Truth | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-------------|--------|---------|----------|-----------------|---------|
| `scriptStrokeLasso.test.ts` | 1 | 15 | 0 | No | Value (hand-computed even-odd and edge-distance geometry) | PASS |
| `scriptStrokeEdition.test.ts` (lasso describes) | 2, 5 | 4 new | 0 | No | Behavioral (effect-counter notify laws, commit laws) | PASS |
| `aquarelleStrokeSelection.test.ts` (adapter describe) | 1 | 8 new | 0 | No | Value/behavioral (real recorded strokes, filter/frame/deleted/vector/radius) | PASS |
| `ScriptStrokeOverlay.lasso.test.ts` | 1-5 | 17 | 0 | No | Behavioral (handler dispatch + rendered props + source pins) | PASS |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0 (no test writes expected values). **Insufficient assertions:** 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers in any of the 9 changed files; no empty implementations; no hardcoded mock data on a rendering path | — | None |

### Decision Coverage

Skipped — the quick task directory has no CONTEXT.md and therefore no `<decisions>` block.

### Human Verification Required

The project's "no done before live UAT" rule applies: the eight live rows below are the artist's acceptance gate. Everything automated is green, but the gesture is only observable live.

#### 1. Plain lasso

**Test:** Enter Select (A) on a frame with several painted strokes; press on empty canvas and drag a loop around some of them.
**Expected:** A dashed amber loop follows the pointer and, on release, exactly the fully-enclosed strokes are selected.
**Why human:** Visual gesture on the real Studio surface; the unit harness dispatches handlers directly and cannot prove what the artist sees.

#### 2. Containment / inflation law on screen

**Test:** Loop a stroke poking out of the boundary, a thin stroke hugging the loop edge from inside, and a stroke comfortably inside.
**Expected:** The poking stroke and the edge-hugging thin stroke are NOT selected; the comfortably-inside stroke is selected.
**Why human:** The half-brush-size inflation is unit-pinned on hand-computed geometry; real recorded brush sizes must be confirmed on screen.

#### 3. Shift add / Cmd toggle

**Test:** Shift-drag adds the enclosed strokes to the existing selection; Cmd/Ctrl-drag toggles each enclosed stroke.
**Expected:** Selected ones drop out under Cmd/Ctrl; Shift only adds.
**Why human:** Live platform modifier state.

#### 4. Sub-threshold click

**Test:** A press-and-release under 3px on empty canvas, plain, and with Shift/Cmd held.
**Expected:** Plain clears; Shift/Cmd keeps the selection.
**Why human:** Real pointer delivery on the Studio surface.

#### 5. Esc / pointercancel

**Test:** Esc during the drag; also release outside the canvas (pointercancel).
**Expected:** The loop is discarded and the selection is untouched; the next release commits nothing.
**Why human:** Capture-phase window keyboard handling and real pointer cancellation are only observable live.

#### 6. Shipped gestures untouched

**Test:** A drag that starts ON a stroke; a handle drag; Alt+click on a stroke.
**Expected:** The stroke drag moves the selection (shipped ghost); the handle transforms; Alt+click deletes.
**Why human:** Feel and visual ghost on the live surface (code paths are unchanged and unit-pinned).

#### 7. Filter + vector

**Test:** With the Eraser (lift) filter active, loop eraser ribbons; loop a vector stroke.
**Expected:** Only fully-enclosed eraser ribbons join (listed ribbon radius law); the vector stroke joins the selection.
**Why human:** Requires real eraser and vector strokes under the live type filter.

#### 8. Nothing else changed

**Test:** Painting, hit-testing, the stroke list, stack positions, undo history (a lasso adds NO undo entry), rendered artwork.
**Expected:** All unchanged.
**Why human:** Cross-surface regression check only observable by driving the Studio.

### Gaps Summary

No gaps. Every must-have is implemented, wired and unit-proven on the current tree: the containment law (reused even-odd `pointInPolygon` + half-brush inflation, closing edge included), the listing-scoped aquarelle adapter (frame/deleted/live-filter, vector included, lift listed radius vs paint size/2), the shared preview/commit seam (one display-only signal, one compare-then-write commit), and the overlay gesture (pointerdown-captured modifiers, 3px click fallback, 3-point minimum, Esc/pointercancel discard, drag-on-stroke untouched, capability-gated on `port.lassoSelect`). 189 + 564 tests green, typecheck clean, diff exactly the 9 declared files, no debt markers. Status is `human_needed` solely because the eight live UAT rows are the artist's (project rule: no done before live UAT).

---

_Verified: 2026-11-30T15:18:25Z_
_Verifier: Claude (gsd-verifier)_
