---
phase: 261218-qrc
plan: 01
subsystem: studio-paint
tags: [studio-paint, aquarelle, auto-color, canvas-action-stack, photo-reference, dropdown, css, preact-signals]
requires: []
provides:
  - deactivateAquarelleAutoColorForManualPick() + handleManualColorChanged wrapper — every manual colour path turns Auto-color OFF and persists it; auto-color sampling and the brush-defaults sink keep the raw sink
  - aquarelleAutoColorMenuOpen signal (compare-then-write setter) for the canvas-toolbar dropdown
  - PhysicsPaintAutoColorButton — mini dropdown (toggle + 2/4/16 px + Canvas/Photo) opened from an orange-when-on icon button, closes on select/toggle, outside-click + Escape capture listeners while open
  - PhysicsPaintCanvasActionStack at canvas RIGHT-MIDDLE (top: 50%; right: 16px; translateY(-50%)) with 5 actions: Re-render, Undo/Redo, Photo reference, Auto-color, Dry
  - photoReferenceAction top-level view prop (Studio → StudioView → CanvasActionStack) driving the Photo reference camera button
  - RightPanelColorTab with no auto-color surface; track strips with no camera button
affects: [studio-paint, studio-color-palette, canvas-action-stack, aquarelle-auto-color, photo-reference, track-strip]
actuals:
  tokens: 21313
  tasks: 3
  commits: 4
plan_head_before: 9b75a32d0ad3418d6591de8c5f192db36ce98b4e
plan_head_after: 7d9f3cebceb9cd1263cf4d54d736c03be60cc245
tech-stack:
  added: []
  patterns:
    - "manual colour selection deactivates Auto-color via a single handleManualColorChanged wrapper around handleActiveColorChanged; auto-color's own sample path and brush-defaults sink keep the raw handler"
    - "canvas-toolbar mini dropdown: useRef anchor + useEffect([open]) capture pointerdown (outside-menu, data-auto-color-trigger exempt) + capture Escape (preventDefault + stopPropagation), cleanup on close — PhysicsPaintTextureMenu idiom"
    - "photoReferenceAction lifted to a top-level viewModel key (hasReference derived read-only from sourceFrameRefs.length, onOpenReference flips the existing referenceDialogOpen signal)"
    - "auto-color state + persistence stay in aquarelleAutoColor.ts under the existing paintPreferences key (no new key, no new dependency)"
key-files:
  created:
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
  modified:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx
    - app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTrackRow.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
    - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTrackRow.test.tsx
    - app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.test.ts
key-decisions:
  - "Manual colour wins: a single handleManualColorChanged(color) wrapper in PhysicsPaintStudio calls deactivateAquarelleAutoColorForManualPick() before handleActiveColorChanged(color) — routed from the Color tab, tool-rail active colour, color-pad/eyedropper pick, keyboard FG/BG swap and reset; the auto-color sample handler and registerAquarelleBrushDefaultsColorSink keep the raw handleActiveColorChanged so Auto-color never switches itself off"
  - "Auto-color menu state lives in a module signal (aquarelleAutoColorMenuOpen + compare-then-write setAquarelleAutoColorMenuOpen) beside the enabled/gridPx/source signals — no component state, no useState"
  - "PhysicsPaintAutoColorButton mounts between the Photo reference button and TopBarDryButton, inherits the stack's gated disabled state, shows is-on (orange #f59e0b / hover #fbbf24) only when Auto-color is ON; the menu opens left of the stack (right: calc(100% + 10px), vertically centred) and any select/toggle closes it"
  - "Photo reference action crosses to the view as a top-level photoReferenceAction prop ({ hasReference, onOpenReference }) instead of threading photoReference through workflow → WorkflowStrip → TrackHeaderColumn → TrackRow"
  - "Auto-color controls removed from RightPanelColorTab entirely; camera button and its CSS removed from all track strips; auto-color hydration stays at main.tsx:112"
requirements-completed: [qrc-01, qrc-02, qrc-03, qrc-04]
coverage:
  - id: D1
    description: "Manual colour selection while Auto-color is ON turns Auto-color OFF, persists OFF, and the chosen colour paints; auto-color's own sampling is untouched"
    requirement: qrc-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (deactivation + persisting tests); app/src/components/physic-paint/PhysicsPaintStudio.test.ts (handleManualColorChanged routing pins)"
        status: pass
    human_judgment: true
    rationale: "The visible outcome (chosen colour paints on the next stroke; swap/reset/eyedropper likewise; auto-color sampling unchanged) is a live Studio interaction the user verifies."
  - id: D2
    description: "Photo reference camera button sits in the canvas action stack after Undo/Redo, opens the reference dialog, shows the has-reference tint, and is gone from every track strip"
    requirement: qrc-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts (order, aria, Camera glyph, has-reference); PhysicsPaintTrackRow.test.tsx / physicsPaintTrackHeaderColumn.test.ts (negative camera pins)"
        status: pass
    human_judgment: true
    rationale: "Placement in the stack and the visual tint are layout/UX judged live in Studio."
  - id: D3
    description: "Canvas action stack moved from bottom-left to canvas right-middle, glass look and hover/focus reveal unchanged"
    requirement: qrc-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts (right-middle CSS pins: top 50%, right 16px, translateY(-50%), no bottom/left)"
        status: pass
    human_judgment: true
    rationale: "Layout positioning is live-UAT territory (no UI/CSS contract tests)."
  - id: D4
    description: "Auto-color lives only in the canvas-toolbar mini dropdown before Dry: icon button orange while ON, dropdown holds toggle + 2/4/16 px + Canvas/Photo, closes on select/toggle, Color tab renders no auto-color controls; prefs still hydrate and persist"
    requirement: qrc-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (10 tests); PhysicsPaintPalette.test.ts + aquarelleColorPicker.test.ts (Color-tab negative pins, dropdown home pins)"
        status: pass
    human_judgment: true
    rationale: "Orange icon state, dropdown placement before Dry, open/close feel and prefs rehydrate after Studio reopen are verified live by the user."
duration: 9min
completed: 2026-12-18
status: complete
---

# Quick 261218-qrc: Studio Paint UI arrangement — Summary

**Manual colour choice deactivates Auto-color (single handleManualColorChanged wrapper); the canvas action stack moved to right-middle with the Photo reference camera button after Undo/Redo and a new orange-when-on Auto-color mini dropdown before Dry; Auto-color left the Color tab and the camera left the track strips**

## Performance

- **Duration:** 9min
- **Started:** 2026-12-18T18:25:00Z
- **Completed:** 2026-12-18T18:34:00Z
- **Tasks:** 3
- **Files modified:** 18 (2 created, 16 modified)

## Accomplishments

- **Task 1 (tracer, tdd) — Auto-color deactivates on manual colour pick + menu-open signal:**
  - `aquarelleAutoColor.ts`: new `deactivateAquarelleAutoColorForManualPick()` (early-return when already OFF, else `setAquarelleAutoColorEnabled(false)` + `persistAquarelleAutoColor()`); new `aquarelleAutoColorMenuOpen = signal(false)` with compare-then-write `setAquarelleAutoColorMenuOpen`.
  - `PhysicsPaintStudio.tsx`: single `handleManualColorChanged = useCallback((color) => { deactivateAquarelleAutoColorForManualPick(); handleActiveColorChanged(color); }, [handleActiveColorChanged])`; rewired `handleAquarelleColorPick`, keyboard `swapFgBg`/`resetFgBg`, `toolRailPropsMemo.onActiveColorChanged`, `rightPanelPropsMemo.onColorChange`; left raw for `registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged)`, `handleAquarelleAutoColorSample` (`if (!aquarelleAutoColorEnabled.peek()) return;`) and `onAutoColorSample: handleAquarelleAutoColorSample,`.
  - TDD RED evidence: `.gsd/tdd-evidence/261218-qrc-01/` (`runtime-task1-red.tap`, `record-task1.json`, `runtime-task1-red.stderr`) — classifier `RED_EVIDENCE_OK` (527 tests, 523 pass, 4 fail; target test failed for the right reason).
- **Task 2 — Canvas action stack at right-middle with Photo reference + Auto-color dropdown:**
  - New `PhysicsPaintAutoColorButton.tsx` (Palette icon trigger, `data-auto-color-trigger`, `aria-haspopup`/`aria-expanded`, `is-on` class orange when ON; menu with Auto-color checkbox, 2/4/16 px segmented row, Canvas/Photo segmented row; select/toggle persists via `persistAquarelleAutoColor()` and closes; `useEffect([open])` capture pointerdown/outside + Escape listeners with cleanup).
  - `PhysicsPaintCanvasActionStack.tsx`: 5 children in order — TopBarRebakeButton, PhysicsPaintHistoryGroup, Photo reference button (Camera icon, aria-label/title `Photo reference settings`, `has-reference` tint), PhysicsPaintAutoColorButton, TopBarDryButton; all gated by the stack's `disabled`.
  - `PhysicsPaintStudioView.tsx`: new top-level `photoReferenceAction?: { hasReference: boolean; onOpenReference?: () => void }` prop (4 mentions: decl, destructure, two mount literals).
  - `PhysicsPaintStudio.tsx`: `photoReferenceAction` top-level viewModel key (`hasReference` read-only from `multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0`; `onOpenReference: () => { referenceDialogOpen.value = true; }`), removed from the `workflow` block.
  - `physicsPaintStudio.css`: `.physics-paint-canvas-action-stack` now `top: 50%; right: 16px; transform: translateY(-50%)` (glass recipe and hover/focus reveal unchanged); added `.has-reference`, auto-color button `is-on`/hover colours, anchor, menu (`right: calc(100% + 10px)`, `top: 50%`, `translateY(-50%)`, z-index 80, width 184px) and segmented gap.
- **Task 3 — Remove Auto-color from Color tab and camera from track strips:**
  - `RightPanelColorTab.tsx`: removed auto-color import block, hydration call, 3 handlers and 3 JSX blocks (counts 0 for `aquarelleAutoColor`, `Auto-color`, `persistAquarelleAutoColor`, `handleAutoColor`).
  - `PhysicsPaintTrackRow.tsx`, `physicsPaintTrackHeaderColumn.tsx`, `PhysicsPaintWorkflowStrip.tsx`: removed Camera import/button, `photoReference`/`onOpenReference`/`hasReference` props and forwarding; `physicsPaintStudio.css`: deleted 4 `.physics-paint-track-column-photo` rules; actions-cluster comment renamed.
  - Tests updated to negative pins + new-home pins: `PhysicsPaintPalette.test.ts`, `aquarelleColorPicker.test.ts`, `PhysicsPaintTrackRow.test.tsx`, `physicsPaintTrackHeaderColumn.test.ts`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Auto-color deactivates on manual colour pick + menu-open signal (tracer, tdd)** - `77914669b` (test — RED) → `651fb396b` (feat — GREEN)
2. **Task 2: Canvas action stack at right-middle with Photo reference + Auto-color dropdown** - `c019b4742` (feat)
3. **Task 3: Remove Auto-color from the Color tab and the camera from track strips** - `7d9f3cebc` (feat)

**Plan metadata:** docs commit handled by the orchestrator (Step 8) — SUMMARY/STATE not committed here.

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` — `deactivateAquarelleAutoColorForManualPick`, `aquarelleAutoColorMenuOpen` + setter, header comment
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` — deactivation + persistence + menu-open signal tests (RED)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `handleManualColorChanged` wrapper and wiring; `photoReferenceAction` viewModel key (removed from workflow block)
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — 261218-qrc routing pins + photoReferenceAction pins
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` (new) — Auto-color icon button + mini dropdown + capture listeners
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` (new) — 10 node-env tests + source/CSS pins
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx` — photo reference button, Auto-color button, order, right-middle header
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts` — 5-child order, camera glyph/aria, has-reference, right-middle CSS pins
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — `photoReferenceAction` prop + mount wiring
- `app/src/components/physic-paint/physicsPaintStudio.css` — stack right-middle, auto-reference tint, auto-color button/menu rules; track-photo rules deleted
- `app/src/components/physic-paint/view/RightPanelColorTab.tsx` — auto-color block removed
- `app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx` — photoReference/onOpenReference removed
- `app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.tsx` — photoReference/onOpenReference/hasReference removed
- `app/src/components/physic-paint/view/PhysicsPaintTrackRow.tsx` — camera button, Camera import, props removed
- `app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts` — auto-color describe replaced by Color-tab negative pin
- `app/src/components/physic-paint/view/aquarelleColorPicker.test.ts` — Auto-color home moved to PhysicsPaintAutoColorButton pins
- `app/src/components/physic-paint/view/PhysicsPaintTrackRow.test.tsx` — no-camera negative test
- `app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.test.ts` — no-camera inverted test

## Decisions Made

- Manual colour always wins: one `handleManualColorChanged` wrapper around `handleActiveColorChanged` (deactivate → sink); auto-color's sample handler and `registerAquarelleBrushDefaultsColorSink` keep the raw handler so Auto-color cannot switch itself off.
- Auto-color dropdown state is a module signal (`aquarelleAutoColorMenuOpen`), no component state and no `useState`.
- `PhysicsPaintAutoColorButton` sits between the Photo reference button and `TopBarDryButton`, inherits the stack's gated disabled state, `is-on` orange (`#f59e0b`, hover `#fbbf24`) only while ON; menu opens left of the stack (`right: calc(100% + 10px)`, vertically centred) and any select/toggle closes it.
- `photoReferenceAction` is a top-level view prop (`hasReference`, `onOpenReference`), removing the workflow → WorkflowStrip → TrackHeaderColumn → TrackRow threading.
- `role="group"` added on the moved segmented rows (`Auto-color sample size` / `Auto-color sample source`) — same accessibility semantics as the Color tab block.

## Deviations from Plan

None - plan executed exactly as written. (Header/doc comments updated to match the moved surfaces, as plan steps instructed; no behavioral deviations.)

## TDD Gate Compliance

- Task 1 (`type="tracer" tdd="true"`): RED commit `77914669b` (test) precedes GREEN commit `651fb396b` (feat); machine-classified `RED_EVIDENCE_OK` via `gsd_run check tdd-red-evidence` (`.gsd/tdd-evidence/261218-qrc-01/` — target test "turns an ON toggle off and persists once with the current grid/source" failed before the fix; 4 fails total).
- Tracer feedback gate after Task 1: interactive mode, `human_verify_mode=end-of-phase`, automated-only verify → re-ran and passed, continued without a checkpoint.
- No REFACTOR commit was needed (implementation minimal).

## Issues Encountered

None. All tests and typecheck passed on first run after each task's implementation.

## Verification gates

| Gate | Result |
|------|--------|
| Task 1 RED: targeted vitest (aquarelleAutoColor, aquarelleColorPicker, aquarelleBrushDefaults, PhysicsPaintStudio) | 4 files, 527 tests — 523 pass, 4 fail (expected RED); RED_EVIDENCE_OK |
| Task 1 GREEN: same targeted suite | 4 files, 614 passed |
| Task 2: vitest (PhysicsPaintAutoColorButton, PhysicsPaintCanvasActionStack, PhysicsPaintStudio, PhysicsPaintStudioView, PhysicsPaintTopBar, physicsPaintRightPanelModuleGate, scriptSelectionDeselect) + typecheck | 7 files, 620 passed; tsc clean |
| Task 3: full app vitest + typecheck | 514 passed \| 2 skipped (516 files), 10936 passed \| 1 skipped \| 96 todo; tsc clean |

## Count-pin baselines (after implementation)

All measured literals matched the plan's expected-after table: `deactivateAquarelleAutoColorForManualPick` 1 in `aquarelleAutoColor.ts` / 2 in `PhysicsPaintStudio.tsx`; `aquarelleAutoColorMenuOpen` 1; `handleManualColorChanged` wrapper 1; raw pins unchanged (`registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged)` 1, `if (!aquarelleAutoColorEnabled.peek()) return;` 1, `onAutoColorSample: handleAquarelleAutoColorSample,` 1); `photoReference: multiTrackRowBundle.photoReference,` 0; `photoReferenceAction: {` 1; `hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0,` 1; `photoReferenceAction` 4 in `PhysicsPaintStudioView.tsx`; `PhysicsPaintAutoColorButton` 2 and `physics-paint-canvas-photo-reference-button` 1 in the stack; all `RightPanelColorTab.tsx`, `PhysicsPaintWorkflowStrip.tsx`, `physicsPaintTrackHeaderColumn.tsx`, `PhysicsPaintTrackRow.tsx` auto-color/camera pins 0; `physicsPaintStudio.css` track-photo 0 and stack block `top: 50%` / `right: 16px` / `transform: translateY(-50%)`.

## Threat surface

No new surface — plan mitigations applied: T-261218-qrc-01 (gridPx/source literal unions + existing normalizers, deactivation persists only enabled=false via existing serialized saveQueue), T-261218-qrc-02 (every manual path through the single wrapper; sample handler and brush-defaults sink stay raw), T-261218-qrc-03 (capture listeners only while open, cleanup; Escape preventDefault/stopPropagation; trigger disabled when gated), T-261218-qrc-04 (read-only hasReference, onOpenReference only flips existing `referenceDialogOpen`), T-261218-qrc-SC (no new dependency — lucide-preact Palette/Camera already installed).

## Known Stubs

None.

## Live UAT (APPROVED 2026-12-18 — artist's live pass)

| # | Acceptance item (user-side live UAT) | Status |
|---|---|---|
| 1 | With Auto-color ON, pick a colour manually (Color tab, tool-rail active colour, color-pad/eyedropper pick, FG/BG swap, FG/BG reset) → Auto-color turns OFF and persists OFF; the chosen colour paints on the next stroke | APPROVED |
| 2 | Auto-color's own press-time sampling still paints sampled colours and never switches Auto-color off | APPROVED |
| 3 | Photo reference camera button sits in the stack right after Undo/Redo and opens the reference dialog; `has-reference` tint shows when a reference exists; no camera button remains in any track strip | APPROVED |
| 4 | Canvas action stack sits at the canvas right-middle; glass look and hover/focus reveal unchanged; zoom pill/selection untouched | APPROVED |
| 5 | Auto-color absent from the right-sidebar Color tab; mini dropdown opens from the icon button before Dry; icon orange while ON, normal while OFF; menu holds toggle + 2/4/16 px + Canvas/Photo; selecting or toggling closes the dropdown | APPROVED |
| 6 | Preferences rehydrate after closing and reopening Studio | APPROVED |

Artist approved live UAT 2026-12-18.

## Self-Check: PASSED

- Files exist: `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx`, `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — verified below.
- Commits exist and are ancestors of HEAD: `77914669b`, `651fb396b`, `c019b4742`, `7d9f3cebc` — verified below.
- Plan commits measured from ledger: `plan_head_before=9b75a32d0ad3418d6591de8c5f192db36ce98b4e`, `plan_head_after=7d9f3cebceb9cd1263cf4d54d736c03be60cc245`, `commits=4`.
