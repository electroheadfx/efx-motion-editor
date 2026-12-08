---
phase: 261208-h8g
plan: "01"
subsystem: ui
tags: [preact, signals, sliders, solid-bristle, watercolor, solid-tuning, tuning-panel]

# Dependency graph
requires:
  - phase: 261207-hnq
    provides: SolidTuning bag, SOLID_TUNING_BANDS (the one band table) and the Render-tab tip-sampler rows
provides:
  - Tip blur / Sampling / Motion blur rows linear over SOLID_TUNING_BANDS (0..1000 / 0..5000 / 0..1000, step 1, precision 0, defaults 0)
  - The exponential tip-slider mapping retired from bristles.ts and the package root (six helpers, two private curve functions, three UI_MAX constants)
  - solidTuning.test.ts linear-band + absence pins; the panel suite's three-row direct-mapping pins
  - The paint skill documenting the linear Render-tab mapping
affects: [64-medium-engine, v2.2.0]

# Actuals (#2632) — pairs with the plan's `estimate` (15000 tokens).
actuals:
  tokens: 6633
  tasks: 3
  commits: 6
  plan_head_before: 045acbc4914dce1913d72cf4a4175b6aa95a9531
  plan_head_after: 16c17aca13de3708ee6a91da98652d7fee4ca591

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Band-table-fed slider rows: value/onChange carry the internal value and step/min/max/precision come from SOLID_TUNING_BANDS — the track and both clamp sites share one source"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts

key-decisions:
  - "D-1: direct mapping, no new linear helper — the rows read the internal value and take their bounds from SOLID_TUNING_BANDS, the table setAquarelleSolidTuning already clamps to"
  - "D-2: app-first order (tracer row, then expansion, package retirement last) so every intermediate commit keeps the app green"
  - "D-3: SOLID_TIP_*_MAX keeps the artist's ceilings (1000 / 5000 / 1000); only the 0..100 UI-side curve and its UI_MAX constants are removed"
  - "D-4: the paint skill's Render-tab mapping lines updated in the same quick so it never documents the retired curve"
  - "D-5: the package dist is rebuilt after the export removal so app typecheck reads a fresh build"

requirements-completed: [261208-h8g]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Render > Brush & tip shows Tip blur / Sampling / Motion blur as linear sliders over their internal bands (0..1000 / 0..5000 / 0..1000, step 1, precision 0), fed from SOLID_TUNING_BANDS, defaults 0"
    requirement: 261208-h8g
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts#261208-h8g: the three tip rows map linearly over SOLID_TUNING_BANDS"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts#pins the artist's ceilings and each row's linear band"
        status: pass
    human_judgment: false
  - id: D2
    description: "The exponential helpers, private curve functions and UI_MAX constants are gone from bristles.ts and the package root; SOLID_TIP_*_MAX stays exported and pinned"
    requirement: 261208-h8g
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts#retires the exponential helpers and UI_MAX constants from module and root"
        status: pass
      - kind: other
        ref: "grep gates: bristles solidTip=0 _UI_MAX=0 tipSlider=0; barreled solidTip=0; panel solidTip=0; SKILL 0..100 exponential=0 exposes Blur=0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The paint skill documents the linear Render-tab mapping (Tip blur 0..1000, Sampling 0..5000, Motion blur 0..1000)"
    requirement: 261208-h8g
    verification:
      - kind: other
        ref: "grep gates: SKILL.md \"0..100 exponential\"=0, \"exposes Blur\"=0"
        status: pass
    human_judgment: false
  - id: D4
    description: "Studio live UAT: the three rows run 0..max linearly, the first row reads Tip blur, and painting at 0 is byte-identical to the previous build"
    verification: []
    human_judgment: true
    rationale: "Live slider feel, the visible label and paint identity in the real Studio window are artist-side UAT; node suites are blind to the rendered surface."

# Metrics
duration: 8min
completed: 2026-12-08
status: complete
---

# Phase 261208-h8g Plan 01: Tip Blur Row + Linear Sampler Rows Summary

**The Render tab's three tip-sampler rows are now Tip blur / Sampling / Motion blur — linear direct-mapped sliders over SOLID_TUNING_BANDS (0..1000 / 0..5000 / 0..1000, defaults 0) — with the exponential mapping, its exports and its pins fully retired**

## Performance

- **Duration:** ~8 min
- **Started:** 2026-12-08T11:37:41Z
- **Completed:** 2026-12-08T11:45:20Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- The Blur row is renamed Tip blur (label + ariaLabel) and reads/commits the internal `tipBlur` value directly; Sampling and Motion blur follow — every row takes step/min/max/precision from `SOLID_TUNING_BANDS`, the same table the app and engine setters clamp to.
- The exponential mapping is fully retired: `tipSliderFromUi`/`tipSliderToUi`, the six `solidTip*FromUi/*ToUi` helpers and the three `SOLID_TIP_*_UI_MAX` constants are gone from `bristles.ts` and the playground barrel; `SOLID_TIP_BLUR_MAX`/`SOLID_TIP_SAMPLE_MAX`/`SOLID_TIP_MOTION_BLUR_MAX` keep the artist's ceilings and `SOLID_TUNING_BANDS` is byte-identical.
- Pins follow the change: the panel suite carries the Tip blur label plus per-row direct-mapping and band-value pins (counts stay 6 SliderSteppers / 6 onChange / 3 onCommit); `solidTuning.test.ts` replaces the exponential-curve describe with a linear-band + absence pin on module and package root.
- The paint skill documents the linear law (Tip blur 0..1000, Sampling 0..5000, Motion blur 0..1000 over SOLID_TUNING_BANDS).
- No shader, uniform, sampler-law, band value or default changed — the removed mapping was identity at 0.

## Task Commits

Each TDD task committed RED then GREEN:

1. **Task 1: Tip blur row end-to-end** - `4bd875d11` (test/RED), `b2edf2be3` (feat/GREEN)
2. **Task 2: Sampling + Motion blur linear, skill doc** - `43c97ece9` (test/RED), `74f4e7824` (feat/GREEN)
3. **Task 3: Retire the exponential mapping in the package** - `8a3452f84` (test/RED), `16c17aca1` (feat/GREEN)

_Note: no REFACTOR commits were needed. RED evidence records (all `RED_EVIDENCE_OK`) live in the gitignored `.gsd/tdd-evidence/261208-h8g-01/`._

## Files Created/Modified

- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` - Three linear rows over SOLID_TUNING_BANDS, Tip blur label, final linear section comment, exponential imports dropped.
- `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` - Tip blur label, per-row direct-mapping triple, band-value pins, helper-call absence, stale comments corrected.
- `.claude/skills/efx-studio-paint/SKILL.md` - Render-tab mapping lines state the linear rows.
- `packages/efx-watercolor/src/playground/bristles.ts` - Exponential helpers/UI_MAX removed; comments state the linear rows; MAX ceilings and band table unchanged.
- `packages/efx-watercolor/src/playground/index.ts` - Exponential export block replaced by the SOLID_TIP_*_MAX exports.
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` - Linear-band + absence pins; cast fields and comments refreshed.

## Decisions Made

None beyond the plan's D-1..D-5 — followed the plan, including the band-table-fed direct mapping and the app-first ordering.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The first RED capture failed the classifier as `invalid_record` because `toContain`-style assertions dumped the whole panel source into the TAP diagnostics. Converted the new pins to the suite's own scalar-predicate idiom (`indexOf(...).toBeGreaterThan(-1)` and a match-count absence pin); the second run returned `RED_EVIDENCE_OK`. No production line changed because of this.
- The full app suite reports 5 failures in 4 files (`studioScriptSnapshotCodec`, `studioScriptSnapshotController`, `brushGroupMedium`, `physicPaintBridge` timeout). All are pre-existing: the same failures reproduce at the quick base `045acbc49` in a temporary worktree, the `physicPaintBridge` case is a load-only timeout that passes in isolation, and the set is documented in quick 261207-hnq. Logged in `deferred-items.md`; nothing this quick touches is red (focused app pair 24/24, package solidTuning 25/25, MediumSettingsPanel 10/10, full package suite 1345 passed).

## Verification

| Gate | Result |
|---|---|
| `pnpm --dir packages/efx-watercolor run build` | OK (fresh dist) |
| `pnpm --dir packages/efx-watercolor run check` (tsc --noEmit) | OK |
| `pnpm --dir packages/efx-watercolor exec vitest run` | 50 files, 1345 passed, 8 skipped |
| `pnpm --dir app run typecheck` | OK |
| Focused app pair (PaperSingleHome + ModuleGate) | 24 tests pass |
| MediumSettingsPanel.test.tsx | 10 tests pass |
| Grep gates (comment-filtered) | panel solidTip 12→0; bristles solidTip 6→0, _UI_MAX 9→0, tipSlider 8→0; barrel solidTip 6→0; test BRISTLES.solidTip 6→0; SKILL 0..100 exponential 1→0, exposes Blur 1→0 |
| Full app suite | 10250 passed; 5 pre-existing failures (deferred-items.md) |
| Studio UAT | PENDING (user-side) |

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The linear rows are ready for artist UAT: full Studio relaunch, confirm the three sliders travel 0..1000 / 0..5000 / 0..1000 linearly, the first row reads "Tip blur", and painting at 0 is byte-identical to the previous build.
- The pre-existing app-suite red (AQTL fixture pins, Pen bag size pin, bridge load timeout) remains out of scope; see `deferred-items.md`.

## Studio UAT (pending, user-side)

- Full Studio relaunch with a Solid Bristle stroke: Render > Brush & tip shows Tip blur / Sampling / Motion blur; each slider runs 0..1000 / 0..5000 / 0..1000 linearly.
- The first row reads "Tip blur".
- With all three rows at 0, painting is byte-identical to the previous build.

---
*Phase: 261208-h8g*
*Completed: 2026-12-08*

## Self-Check: PASSED

- SUMMARY.md and deferred-items.md exist at the quick directory
- All six task commits verified as ancestors of HEAD (`4bd875d11`, `b2edf2be3`, `43c97ece9`, `74f4e7824`, `8a3452f84`, `16c17aca1`)
