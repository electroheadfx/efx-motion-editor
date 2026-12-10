---
phase: 261210-mto
plan: 01
subsystem: studio-paint-selection-ui
tags: [preact, signals, watercolor, stroke-settings, tool-filter, type-scope, tdd]

# Dependency graph
requires: []
provides:
  - strokeToolImpliedTypeFilter (model law: tool category -> type scope)
  - StrokeSettingsDialogBundle.setStrokeTypeFilter optional seam (dialog -> Studio -> setAquarelleStrokeTypeFilter)
  - Tool dropdown offers Eraser under the default paint scope and routes rows/selection/outline/hit-test scope through the shipped setter
affects: [studio paint Move/Edit sheet, watercolor stroke list, selection scope UI]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 6291
  tasks: 3
  commits: 4
  plan_head_before: 5af4a057d19c479174661cd6adacfb0cbd33512b
  plan_head_after: f4ab47e1e7a56343910240428911c9a15ee0b2d8

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Optional bundle seam gating a behavior swap: bundle.setStrokeTypeFilter === undefined keeps the legacy display-only derivation byte-identical; present routes the scope through the ONE shipped setter"
    - "TDD RED evidence persisted as machine-validated JSON under .gsd/tdd-evidence/ (gitignored), single-line TAP diagnostics only"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts

key-decisions:
  - "D-mto-01: tool options enumerate the FULL frame listing only when the seam exists; seam-less bundles keep legacy typeRows-derived options byte-identical"
  - "D-mto-02: category -> scope map: lift->lift, all->all, every paint category->paint (restores the deleted Paint | Eraser | All row through one dropdown)"
  - "D-mto-03: the dialog never imports or calls the selection setter; the write crosses the optional bundle member the Studio wires to setAquarelleStrokeTypeFilter"
  - "D-mto-04: AQUARELLE_STROKE_FILTER_DEFAULT stays 'paint'; setAquarelleSelectMode untouched; Lift Edit switch stays DERIVED"
  - "D-mto-05: gesture order seam-first -> fresh stored-tip read -> resolve tip against NEW scope rows -> write tip -> write tool"
  - "D-mto-06: Draft seam, engine/paint-law files and dependencies untouched"

patterns-established:
  - "Seam-gated options derivation: bundle.setStrokeTypeFilter === undefined ? typeRows : strokes"

requirements-completed: [261210-mto]

# Coverage metadata (#1602) — one entry per shipped deliverable.
coverage:
  - id: D1
    description: "strokeToolImpliedTypeFilter maps every tool category to its type scope (lift->lift, all->all, 10 paint categories->paint) and the bundle contract carries the optional setStrokeTypeFilter seam"
    requirement: "261210-mto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#261210-mto — the tool select type-scope law (4 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Choosing Eraser in the sheet's Tool dropdown (seam injected) flips aquarelleStrokeTypeFilter to lift, lists eraser rows, prunes the paint selection and resets the tip; paint categories flip back to paint; All tools to all"
    requirement: "261210-mto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#261210-mto — the tool select routes the type scope through the bundle seam (5 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Studio watercolor bundle wires setStrokeTypeFilter to the ONE selection setter and the source pins state the new law (seam call present, no parenthesized setter in the dialog, unfiltered listing kept)"
    requirement: "261210-mto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts + PhysicsPaintStrokeSettingsDialog.test.ts (pins) — 3 suites, 765 tests"
        status: pass
    human_judgment: false
  - id: D4
    description: "Studio live UAT: dropdown offers Eraser; selecting it lists/hits eraser strokes with matching outline; paint categories return paint rows; Tab cycle and the Eraser Edit switch stay truthful; Draft unchanged"
    requirement: "261210-mto"
    verification: []
    human_judgment: true
    rationale: "Live Studio interaction and canvas outline/hit-test agreement are visual behaviors on the artist's running app; project rule reserves Studio live UAT for the artist (never marked passed by the executor)."

# Metrics
duration: 13min
completed: 2026-12-10
status: complete
---

# Phase 261210-mto Plan 01: Move/Edit Tool Dropdown Includes Eraser Summary

**Studio watercolor Move/Edit Tool dropdown now offers Eraser (and All tools truthfully lists it), routed through a Studio bundle seam to the one shipped type-scope setter so rows, selection, outline and hit-test stay on the same filter**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-10T15:25:51Z
- **Completed:** 2026-12-10T15:38:36Z
- **Tasks:** 3 (Task 1 tdd, Task 2 tracer tdd, Task 3 auto)
- **Files modified:** 6 (+311/−24)

## Accomplishments

- New pure model law `strokeToolImpliedTypeFilter` (tool category -> type scope) and the optional `StrokeSettingsDialogBundle.setStrokeTypeFilter` seam contract.
- Dialog Tool select now enumerates every category present on the frame when the bundle carries the seam, and its onChange routes the implied scope through the seam FIRST, then re-resolves the tip against the NEW scope's rows and writes the tip/tool filters (D-mto-05).
- Studio watercolor bundle wires `setStrokeTypeFilter: setAquarelleStrokeTypeFilter,` right next to the unchanged unfiltered `listStrokes:` line — selection pruning and fine-filter reset inherit the shipped compare-then-write setter; the edition port reads the same signal live, so rows/outline/hit-test/lasso cannot disagree.
- Behavior tests prove the end-to-end path, including the bug pin (Eraser offered under the default `paint` scope), selection pruning of a paint id, and Tab-cycle truthfulness; seam-less shipped tests stayed green unmodified (legacy fallback proof).
- Guardrail pins updated to the new law; the dialog source still never contains the parenthesized selection-setter call.

## Task Commits

Each task was committed atomically (RED first, then GREEN, per TDD):

1. **Task 1 RED: failing type-scope law tests** - `effb75235` (test)
2. **Task 1 GREEN: model law + bundle seam contract** - `08e2f7b2a` (feat)
3. **Task 2: dialog routing + end-to-end behavior tests** - `b610a2945` (feat)
4. **Task 3: Studio seam wiring + source pins** - `f4ab47e1e` (feat)

**Plan metadata:** handled by the orchestrator (docs artifacts intentionally not committed by the executor).

_Note: TDD task 1 carried two commits (test -> feat); task 2 is a tracer task whose repo-wide verification ran end-to-end before Task 3 started._

## Files Created/Modified

- `app/src/components/physic-paint/view/strokeSettingsModel.ts` - `strokeToolImpliedTypeFilter` law + optional `setStrokeTypeFilter` bundle member (first optional member, before `reorderStroke`).
- `app/src/components/physic-paint/view/strokeSettingsModel.test.ts` - new model-law describe (4 tests) and the seam-routing describe (5 tests: bug pin, Eraser scope flip + prune, Medium return, All tools, Tab-cycle truthfulness). Shipped tests untouched.
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` - seam-gated tool options (`bundle.setStrokeTypeFilter === undefined ? typeRows : strokes`), rewritten onChange (seam first, fresh tip read, new-scope tip resolution), guardrail comment rewritten (WKWebView and Colors display-only sentences kept verbatim; setter named without parens).
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - import `setAquarelleStrokeTypeFilter` + `setStrokeTypeFilter: setAquarelleStrokeTypeFilter,` in the watercolor bundle factory; `listStrokes` stays unfiltered (`'all'`); Draft members untouched.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - bundle-slice pin now asserts the seam wiring and that the bundle never reads `aquarelleStrokeTypeFilter.value`; unfiltered listing/keepOpenOnEmpty/closeMoveMode pins kept.
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts` - segmented-row test comment + three new pins (seam call, seam-gated derivation, legacy derivation absent); guardrail test renamed to the seam law with all shipped pins kept unchanged.

## Commands Run

- `pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` -> 3 files passed, 765 tests passed (final Task 3 run).
- `pnpm --dir app run typecheck` -> clean (tsc --noEmit).
- TDD RED evidence validated: `gsd_run check tdd-red-evidence .gsd/tdd-evidence/261210-mto-01/red-record.json` -> RED_EVIDENCE_OK (target test `strokeToolImpliedTypeFilter` failing on assertion, distinctly named).

## Guardrail Gates (recorded; baseline HEAD = pre-plan `5af4a057d`)

| Gate | Command | Baseline (HEAD before) | Expected | Result |
|------|---------|------------------------|----------|--------|
| Direct setter absent from dialog | `grep -rnF 'setAquarelleStrokeTypeFilter(' .../PhysicsPaintStrokeSettingsDialog.tsx \| wc -l` | 0 | 0 | 0 (PASS) |
| Dialog calls the seam | `grep -cF 'bundle.setStrokeTypeFilter?.(' .../PhysicsPaintStrokeSettingsDialog.tsx` | 0 | 1 | 1 (PASS) |
| Studio wires the seam | `grep -cF 'setStrokeTypeFilter: setAquarelleStrokeTypeFilter,' .../PhysicsPaintStudio.tsx` | 0 | 1 | 1 (PASS) |

Scope checks: `aquarelleStrokeSelection.ts` byte-identical (no diff); no Draft member or Draft switch line in any diff; no package.json/lockfile change; no engine/shader/paint-law file touched; no UI/CSS contract tests added.

## Decisions Made

- D-mto-01 full-listing options gated on the seam; seam-less bundles keep the legacy typeRows derivation (shipped tests at 2837+ stayed green unmodified — the fallback proof).
- D-mto-02 category -> scope map in `strokeToolImpliedTypeFilter`; paint categories all map to `'paint'`.
- D-mto-03 the dialog calls only `bundle.setStrokeTypeFilter?.(...)`; the Studio wires the ONE shipped compare-then-write setter.
- D-mto-04 defaults untouched: `AQUARELLE_STROKE_FILTER_DEFAULT` stays `'paint'`, `setAquarelleSelectMode` untouched, the Lift Edit switch stays derived.
- D-mto-05 gesture order: seam first, then a FRESH stored-tip read, tip resolved against the NEW scope's rows, then tip and tool writes.
- D-mto-06 non-goals verified: Draft seam, engine files, dependencies all untouched.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- RED evidence validation initially returned INVALID_RED (malformed TAP): the paint-category test compared two multiline arrays, and vitest's TAP reporter emits multiline `actual`/`expected` YAML that the strict parser rejects. Rewrote the assertion as a per-value loop with single-line diagnostics (`for (const value of paintCategories) expect(strokeToolImpliedTypeFilter(value), value).toBe('paint')`); re-ran and got RED_EVIDENCE_OK. Assertions unchanged in substance.
- The RED phase temporarily carried an uncommitted stub implementation of `strokeToolImpliedTypeFilter` so the new test import would not fail at module load; the stub was replaced by the real mapping in the GREEN commit (`08e2f7b2a`) and never committed itself.

## User Setup Required

None - no external service configuration required.

## Studio Live UAT (APPROVED - artist, 2026-12-10)

1. Enter Move/Edit with the normal Select surface (Edit switch / rail) on a frame that has eraser strokes: the Tool dropdown offers Eraser (plus All tools + Medium) even though the entry scope is `paint`.
2. Choose Eraser: the list shows the eraser rows; clicking an eraser on canvas selects it and its row/outline agree; a previously selected paint stroke is deselected.
3. Choose Medium (or any paint category): the paint rows return and paint strokes select again; choose All tools: every tool lists, Eraser included.
4. Tab (while Select is on) still cycles Paint -> Eraser -> All and the dropdown follows; the Eraser tool's top-bar Edit switch reflects the `lift` scope (derived) after choosing Eraser and off after choosing a paint category.
5. The Draft switch and its settle behavior are unchanged.

## Next Phase Readiness

- Automated side is complete: focused suites and app typecheck green.
- Studio live UAT APPROVED by the artist on 2026-12-10 — the checklist above was confirmed live (Eraser offered under the default Paint scope, eraser rows selectable with matching outline, paint rows return, All tools truthful, Tab cycle and the Edit switch stay in sync, Draft unchanged). Quick closed.

---
*Phase: 261210-mto*
*Completed: 2026-12-10*

## Self-Check: PASSED

- SUMMARY.md exists at the expected path.
- All 4 task commits (effb75235, 08e2f7b2a, b610a2945, f4ab47e1e) are ancestors of HEAD.
- All 6 modified files exist on disk and are committed in the plan's commit range.
