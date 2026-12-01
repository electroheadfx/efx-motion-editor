---
phase: 261201-r9i
plan: 01
subsystem: ui
tags: [studio-paint, stroke-settings, list-filter, brush-presets, watercolor, display-only]

# Dependency graph
requires:
  - phase: 261130-k7o
    provides: the Studio family vocabulary (Medium / Medium-Vector / Emboss) and the smoothRelief marker rung
  - phase: 64-medium-engine
    provides: BrushPreset.group taxonomy (watercolor vs acrylic) on BRUSH_PRESETS
provides:
  - strokeRowFilterValue derives 'watercolor' from a brush-tool row's watercolor-group tip, with vector > emboss > watercolor-tip > raw-tool precedence
  - isWatercolorGroupTip — the fail-closed tip → preset-group classifier (private to the list model)
  - listStrokeToolOptions offers a Watercolor entry whenever a watercolor-group tip row is present
affects: [studio-paint-stroke-settings, stroke-list]

actuals:
  tokens: 2600     # chars/4 over the realized diff (10369 chars)
  tasks: 1
  commits: 1

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Display-only classification rung: the recorded payload is never rewritten; the derived category feeds only the row label, option list and row predicate"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.test.ts

key-decisions:
  - "Tip classification reads preset.group === 'watercolor' directly from a module-level BRUSH_PRESETS map; the library's group accessor is deliberately NOT used because it defaults an untagged preset to the watercolor medium"
  - "The tip rung is brush-only and sits below the emboss marker and the vector identity, so converted paths and relief strokes keep their existing categories"
  - "No existing assertion was retargeted; the fixtures' default tip 'wc/round-medium' is a tip-pack id and fails closed to Medium"

patterns-established:
  - "Fail-closed preset-group lookup: a Map built once from BRUSH_PRESETS; unknown/untagged ids classify as no group"

requirements-completed: [261201-r9i]

coverage:
  - id: D1
    description: "The pure list model files a brush-tool row with a watercolor-group tip under Watercolor with the approved precedence (vector > emboss > watercolor-tip > raw tool), brush-only, fail-closed on unknown/untagged/acrylic tips; the Tools options and row filter follow the same derivation"
    requirement: "261201-r9i"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#quick 261201-r9i the watercolor-tip family"
        status: pass
    human_judgment: false
  - id: D2
    description: "Live Studio List: the artist's wash row reads Watercolor and the ten acrylic rows read Medium; the Tools filter offers a Watercolor entry that narrows the list to the wash; Water/Pen/Eraser rows keep their labels; painting, replay, Apply, selection, overlay and export are unchanged"
    requirement: "261201-r9i"
    verification: []
    human_judgment: true
    rationale: "Visual/behavioural confirmation on the artist's saved project (v2.1.0-phase-60-2) in the packaged Studio surface — the row label and filter are UI surface a unit test cannot observe live."

# Metrics
duration: 8min
completed: 2026-12-01
status: complete
---

# Quick 261201-r9i Plan 01: Studio Paint stroke List — the watercolor-tip family

**The Stroke Settings List now derives Watercolor from a brush row's watercolor-group tip (BRUSH_PRESETS group 'watercolor'), brush-only and fail-closed, display-only — so the artist's wash reads Watercolor and the Tools filter can isolate it.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-01T18:37Z (approx.)
- **Completed:** 2026-12-01T18:44Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments

- Added the `watercolor` rung to `strokeRowFilterValue` with the approved precedence: vector/vectorDrawn > emboss (smoothRelief + tool 'brush') > watercolor-tip > raw tool. The vector branch is byte-identical to HEAD.
- Added the private `isWatercolorGroupTip(brushId)` classifier backed by a module-level Map built once from `BRUSH_PRESETS`; it reads `preset.group === 'watercolor'` strictly, so an unknown id (tip-pack, custom, deleted) or an untagged preset fails closed to the raw tool. The library's defaulting group accessor is deliberately not used.
- Extended the `Picks` of `strokeRowTypeLabel` and `listStrokeToolOptions` with `brushId`; `filterStrokeListRows` inherits the derivation unchanged, so the Tools options offer a Watercolor entry and the filter narrows to the wash rows with no dialog change.
- 6 new pinned tests plus the `strokeToolFilterLabel('watercolor') === 'Watercolor'` label pin; no existing pin retargeted (219/219 model suite green, 10,133/10,133 app suite green).

## Task Commits

Each task was committed atomically:

1. **Task 1: Classify a brush-tool row by its watercolor-group tip** - `059f02bea` (feat)

**Plan metadata:** docs commit handled by the orchestrator (SUMMARY/STATE/PLAN not committed here, per constraints).

_Note: TDD — the failing cases were written and run first (3 failures, exactly the watercolor-tip cases; 216 existing tests green), then the implementation landed and the suite went 219/219._

## Files Created/Modified

- `app/src/components/physic-paint/view/strokeSettingsModel.ts` — `BRUSH_PRESETS` import, the `BRUSH_PRESET_GROUPS_BY_ID` map, `isWatercolorGroupTip`, the restructured non-vector branch of `strokeRowFilterValue`, and the `brushId` extensions on the two Pick signatures.
- `app/src/components/physic-paint/view/strokeSettingsModel.test.ts` — `BRUSH_PRESETS` import from the main entry, the `quick 261201-r9i the watercolor-tip family` describe (precedence, brush-only guard, fail-closed, real-table loop over every watercolor-group preset, options + filtering), and the watercolor label pin on the existing dropdown-label test.

## Decisions Made

- The classification reads the preset's own optional `group` field directly (strict `=== 'watercolor'`) rather than the library's group accessor, which maps an absent group onto the default medium ('watercolor') — routing through it would misfile untagged presets. Pinned by the fail-closed test.
- A module-level `Map` built once from `BRUSH_PRESETS` instead of a per-row `find`, per the plan's preference.
- The tip rung sits after the emboss marker and after the vector branch, and applies only when `tool === 'brush'`, so Water/Pen/Watercolor/Eraser rows keep their own category even with a watercolor-group tip.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- A pre-existing working-tree modification to `.planning/phases/64-medium-engine/64-BEADS-RECALL.md` was present before this task started. It is a Beads hook artifact from another workstream, outside this quick task's scope; it was left untouched and not committed here.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Automated gates are green: typecheck clean; model suite 219/219; full app suite 477 files passed | 2 skipped, 10,133 tests passed | 1 skipped | 96 todo; grep baselines hold (BRUSH_PRESETS=5, isWatercolorGroupTip=2, 261201-r9i test marker=3); diff confined to the 2 declared files.
- Live UAT APPROVED by the artist on 2026-12-01 — all three rows pass:
  1. Saved project `v2.1.0-phase-60-2` → Studio Paint → stroke settings → List: the wash row reads Watercolor and the ten acrylic rows read Medium; the Tools filter offers a Watercolor entry that narrows the list to the wash.
  2. A frame whose tips are all acrylic or custom/deleted offers no Watercolor entry (fail closed).
  3. Water / Pen / Eraser rows keep their own labels; painting, replay, Apply, selection, the overlay and export are unchanged.

---
*Quick: 261201-r9i*
*Completed: 2026-12-01*

## Self-Check: PASSED

- FOUND: `.planning/quick/261201-r9i-studio-paint-stroke-list-show-the-waterc/261201-r9i-SUMMARY.md`
- FOUND: `059f02bea` (ancestor of HEAD)
- FOUND: `app/src/components/physic-paint/view/strokeSettingsModel.ts`
- FOUND: `app/src/components/physic-paint/view/strokeSettingsModel.test.ts`

