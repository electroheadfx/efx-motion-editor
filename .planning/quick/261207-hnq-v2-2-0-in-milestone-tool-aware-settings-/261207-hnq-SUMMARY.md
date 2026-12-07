---
phase: 261207-hnq
plan: 01
subsystem: studio-paint-settings
tags: [preact-signals, glsl-uniforms, solid-bristle, settings-sheet, tuning-panel, tdd]

# Dependency graph
requires:
  - phase: 261206-gjh
    provides: the blended Solid Bristle surface law (marker sheet + study display)
  - phase: 261206-q3u
    provides: the phase-free study sampler (stroke-anchored tip motif)
provides:
  - tool-aware floating Settings sheet (Watercolor → BrushResponsePanel, Brush → Medium panel)
  - SolidTuning bag + SOLID_TUNING_BANDS + DEFAULT_SOLID_TUNING exported from the package root
  - seven surface calibration uniforms + three bag-driven sampler binds
  - MediumSettingsPanel with the ten scope rows in three sections
affects: [future bake of tuned values into the bristles.ts constants]

# Actuals (#2632) — same scale as the plan estimate (chars/4 over the realized diff).
actuals:
  tokens: 20500
  tasks: 3
  commits: 6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Uniform-delivered display calibration: constants ship as surface-program uniforms bound per draw from an engine tuning bag (no shader recompile per slider tick)"
    - "One band table (SOLID_TUNING_BANDS) consumed by the panel sliders and BOTH clamp sites (app setter + engine setter)"
    - "Compare-then-write signals with lazy-copy allocation avoidance; redraw only on a real change"

key-files:
  created:
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts
    - .planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/deferred-items.md
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts

key-decisions:
  - "D-1: keep the pinned outer activeModule guard and branch INSIDE it on aquarelleActiveTool (activeModule is a single-member union; the real tool is the aquarelle signal)"
  - "D-2: deliver the seven display constants as SURFACE-program uniforms bound from an engine tuning bag — defaults reproduce the shipped look, neutral display permutations stay byte-identical, no shader recompile"
  - "D-4: one band table; the two tip-alpha bands are disjoint (lo ≤ 0.04, hi ≥ 0.05) and the gather bind guards hi ≥ lo + 1e-3"
  - "D-5: session memory as a signal + clamped compare-then-write setter; no switch path writes it; DEFAULT_SOLID_TUNING stays the recoverable defaults bag"
  - "D-7: live tuning only — the re-render/bake path keeps starting from DEFAULT_SOLID_TUNING this quick (documented limitation, no UAT re-render row)"

patterns-established:
  - "Calibration as uniforms: bristles.ts constants are the defaults, the engine bag is live state, shaders read uniforms"
  - "Prototype-backed engine test harness (Object.create(WatercolorEngine.prototype)) for bag/seam logic without a WebGL context"

requirements-completed: [261207-hnq]

coverage:
  - id: D1
    description: "Tool-aware Settings sheet: Watercolor tool shows the unchanged BrushResponsePanel; Brush tool shows the Medium panel; water/pen/lift render neither"
    requirement: "261207-hnq"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx#the tool-aware Settings sheet"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts#quick 261207-hnq: the sheet body branches on aquarelleActiveTool"
        status: pass
    human_judgment: true
    rationale: "Live Studio surface — the user-side UAT row (Watercolor Settings unchanged; Brush Settings shows the Medium panel) must confirm the visible sheet."
  - id: D2
    description: "Ten tuning rows in three sections (Surface law / Study sampler / Paper terms), each band-driven and commit-safe"
    requirement: "261207-hnq"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx#the Medium panel full layout"
        status: pass
    human_judgment: true
    rationale: "Panel layout and live re-render of the Solid Bristle surface are visual judgments reserved for Studio UAT."
  - id: D3
    description: "All ten values delivered to the surface (seven uniforms + three bag-driven sampler binds) with defaults byte-identical to the shipped look and neutral programs untouched"
    requirement: "261207-hnq"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts#all ten tuning values reach the surface"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Session memory: a tuned bag survives watercolor↔brush crossings and tip picks; DEFAULT_SOLID_TUNING is never mutated"
    requirement: "261207-hnq"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts#session memory"
        status: pass
    human_judgment: false
  - id: D5
    description: "Gates: package check + full engine suite green; app typecheck green; full app suite — 4 pre-existing red files documented in deferred-items.md, everything this quick touches green"
    verification:
      - kind: other
        ref: "pnpm --dir app exec vitest run (10249 passed / 5 pre-existing failed)"
        status: fail
      - kind: other
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (1339 passed)"
        status: pass
    human_judgment: true
    rationale: "The full app suite carries pre-existing failures unrelated to this quick (deferred-items.md, each proven pre-quick); the verifier must rul on the gate."

duration: ~25min
completed: 2026-12-07
status: complete
---

# Quick 261207-hnq Summary: tool-aware Settings sheet + Solid Bristle Medium tuning panel

**The floating Settings sheet is now tool-aware, and the Brush tool's sheet exposes the Solid Bristle's ten baked tuning values as live controls — surface calibration ships as uniforms bound from an engine bag, so a slider move repaints the display with no shader recompile and the default render stays byte-identical.**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-12-07 (session)
- **Completed:** 2026-12-07
- **Tasks:** 3 (all `tdd="true"`: RED + GREEN each)
- **Files modified:** 14 (+ SUMMARY and deferred-items docs)

## Accomplishments

- `SolidTuning` bag, `DEFAULT_SOLID_TUNING` and `SOLID_TUNING_BANDS` exported from the package root; the app and the engine both initialize from COPIES and neither mutates the defaults bag.
- The seven display calibration constants (film scale, relief units, shade lift, cavity, gloss, paper depth, body grain) became SURFACE-program uniforms consumed in the study helpers; the three sampler values (along stretch, tip alpha low/high) bind from the bag in the gather, with the alphaHi ≥ alphaLo + 1e-3 guard. Neutral `displayFS`/`displayLayerFS` still declare none of them.
- `Engine.setSolidTuning` clamps every key to the one band table, finite-guards, compare-writes with a lazy copy, and calls `redraw()` only on a real change (a 60 fps caller proposing the same bag is free).
- The Settings sheet branches on `aquarelleActiveTool` INSIDE the pinned `activeModule` guard: watercolor → unchanged `BrushResponsePanel`, brush → the ten-row `MediumSettingsPanel`, water/pen/lift → nothing.
- `aquarelleSolidTuning` signal + `setAquarelleSolidTuning` give the tuned values session memory exactly like the watercolor multipliers; `applyLiveConfig` feeds the engine every rAF tick.

## The ten values (default / band / step)

| Section | Key | Label | Default | Band | Step |
|---------|-----|-------|---------|------|------|
| Surface law | filmScale | Film scale | 0.8 | 0.2–2 | 0.01 |
| Surface law | reliefUnits | Relief height | 30 | 5–60 | 1 |
| Surface law | shadeLift | Shade lift | 0.5 | 0–1.2 | 0.01 |
| Surface law | cavity | Cavity | 0.035 | 0–0.15 | 0.005 |
| Surface law | gloss | Gloss | 0.03 | 0–0.15 | 0.005 |
| Study sampler | alongStretch | Along stretch | 150 | 20–400 | 5 |
| Study sampler | alphaLo | Tip alpha low | 0.005 | 0.001–0.04 | 0.001 |
| Study sampler | alphaHi | Tip alpha high | 0.22 | 0.05–0.5 | 0.005 |
| Paper terms | paperDepth | Paper depth | 0.4 | 0–1 | 0.01 |
| Paper terms | bodyGrain | Body grain | 0.11 | 0–0.5 | 0.01 |

Defaults equal the `bristles.ts` calibration constants (`SOLID_ALONG_STRETCH = 150` replaces the engine's former local `TIP_ALONG_STRETCH`).

## Task Commits

Each task committed atomically (TDD: test → feat):

1. **Task 1: Film-scale tracer — tuning API exports, engine bag + setter, film-scale uniform, tool-aware sheet + first row** — `01dc20057` (test) → `1bf61bf30` (feat)
2. **Task 2: All ten values delivered — six more surface uniforms, bag-driven gather binds, carried pins updated** — `b1d18ebc4` (test) → `2be49162d` (feat)
3. **Task 3: Ten-row three-section panel, tool-gate and session-memory pins, full gates** — `3a1de20d6` (test) → `6c34ec2a1` (feat)

Measured: `plan_head_before: 1d998de491d71c30d935b6afc2633e363a769c46` → `plan_head_after: 6c34ec2a1d053a286d17f3042f5581ad54b95999`, `commits: 6`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — `SolidTuning`, `SOLID_ALONG_STRETCH`, `DEFAULT_SOLID_TUNING` (frozen), `SOLID_TUNING_BANDS`; header rule rewritten to the uniform-delivery law
- `packages/efx-watercolor/src/playground/shaders.ts` — seven `uSolid*` declarations on the surface programs; solidPaint/solidSurf/studyShade/glint read uniforms; compile-time calibration imports reduced to the tooth band, shade band and normal steepness
- `packages/efx-watercolor/src/playground/Engine.ts` — `solidTuning` bag (copy init), `setSolidTuning` (clamp/compare/lazy-copy/redraw-on-change), seven surface binds, three bag-driven gather binds, local `TIP_ALONG_STRETCH` and alpha-constant imports removed
- `packages/efx-watercolor/src/playground/index.ts` — root exports for the bag, bands and types
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` — 23 tests: defaults/bands, uniform delivery, engine setter semantics, session memory
- `packages/efx-watercolor/src/playground/solidMarker.test.ts`, `engineTipIdentity.test.ts` — carried pins moved to the uniform delivery without weakening any neutral-identity pin
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `aquarelleSolidTuning` + clamped compare-then-write `setAquarelleSolidTuning`
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` — ten rows in three sections, one band table, `data-testid="solid-tuning-<key>"`
- `app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx` (+ `.test.tsx.test.ts` launcher) — 10 render tests
- `app/src/components/physic-paint/view/RightPanelSettingsTab.tsx` — nested tool branch inside the kept `activeModule` guard
- `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` — tool-gate source-scan pins
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — `engine.setSolidTuning(aquarelleSolidTuning.value)` in `applyLiveConfig`
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts` — package-root mock gains the new tuning exports

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Package-root mock missing the new tuning exports (apply-bake suite)**
- **Found during:** Task 3 (full-gate run)
- **Issue:** `physicsPaintRotoPlayScriptApplyBake.test.ts` fully mocks `@efxlab/efx-watercolor`; the task-1 import of `DEFAULT_SOLID_TUNING` in `aquarelleRecordState` made the mock proxy throw at module init (whole file failed to load).
- **Fix:** Added `DEFAULT_SOLID_TUNING: {}` and `SOLID_TUNING_BANDS: {}` to the mock factory.
- **Files modified:** app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts
- **Verification:** the suite passes (14 tests)
- **Committed in:** `6c34ec2a1` (Task 3 GREEN)

**2. [Rule 3 - Blocking] One-line launcher for the `.test.tsx` render suite**
- **Found during:** Task 1 (app test wiring)
- **Issue:** the app vitest include is `src/**/*.test.ts` — a `.test.tsx` file is invisible to `vitest run`.
- **Fix:** added `MediumSettingsPanel.test.tsx.test.ts` importing the `.test.tsx` (repo idiom).
- **Files modified:** app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts
- **Committed in:** `01dc20057` (Task 1 RED)

---

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking)
**Impact on plan:** Both are harness plumbing; no scope creep, no behavior change.

## Live-only limitation (D-7) and the recovery path

- **D-7:** tuning is LIVE only. The bake/re-render path (PhysicsPaintStudio → roto play-script renderer → engineAdapter) still starts from `DEFAULT_SOLID_TUNING`; a re-render does not carry the tuned bag. The quick's UAT has no re-render row.
- **Bake-into-defaults when the panel is removed:** copy the final values from `DEFAULT_SOLID_TUNING` (or this SUMMARY's table) into the `bristles.ts` constants — `SOLID_FILM_SCALE`, `SOLID_RELIEF_UNITS`, `SOLID_SHADE_LIFT`, `SOLID_CAVITY`, `SOLID_GLOSS`, `SOLID_PAPER_DEPTH`, `SOLID_BODY_GRAIN`, `SOLID_ALONG_STRETCH`, `SOLID_TIP_ALPHA_LO`, `SOLID_TIP_ALPHA_HI`. `DEFAULT_SOLID_TUNING` is never mutated at runtime, so it remains the recovery source of truth.

## Studio UAT checklist — PENDING (user-side; nothing marked passed)

| # | Row | How to verify |
|---|-----|---------------|
| 1 | Watercolor Settings unchanged | Watercolor tool → open Settings sheet → the unchanged BrushResponsePanel with its eight multipliers renders (no Medium rows) |
| 2 | Brush Settings shows the Medium panel | Brush tool → open Settings sheet → Surface law / Study sampler / Paper terms with ten rows |
| 3 | A Surface row re-renders live | Paint a bristle-solid stroke, move Film scale (or Relief height) → the display repaints on the next frame with no re-stroke |
| 4 | Values survive a response/tool switch | Tune a value, switch to Watercolor (or another response) and back to Brush → the tuned value is still there for the session |

## Issues Encountered

- **Pre-existing full-app-suite red (out of scope):** 4 files / 5 tests fail independently of this quick — `aquarelleBrushCatalog` (manifest 24 vs expected 23, since `222a973c1`), `studioScriptSnapshotCodec` + `studioScriptSnapshotController` (AQTL red pins from `236a5583e`, app-only graph), `brushGroupMedium` (Pen `sizePx` 10→12 since `b528e6f5db`). Proofs in `deferred-items.md`. A one-off `physicPaintBridge` realm timeout passed on re-run (flaky under load).
- Package `check` + full engine suite (50 files / 1339 tests) and app typecheck are green; all settings/tuning suites this quick touches are green.

## Next Phase Readiness

- The tuning API is live and removable: deleting `MediumSettingsPanel` + the `'brush'` branch restores the previous sheet with the defaults intact.
- A future quick can thread the bag through bake and bake final values into the constants (see recovery path above).

---

*Quick: 261207-hnq*
*Completed: 2026-12-07*

## Self-Check: PASSED

- FOUND: packages/efx-watercolor/src/playground/solidTuning.test.ts
- FOUND: app/src/components/physic-paint/view/MediumSettingsPanel.tsx
- FOUND: app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
- FOUND: app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts
- FOUND: .planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/deferred-items.md
- FOUND: .planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-SUMMARY.md
- FOUND: 01dc20057 (Task 1 RED), 1bf61bf30 (Task 1 GREEN), b1d18ebc4 (Task 2 RED), 2be49162d (Task 2 GREEN), 3a1de20d6 (Task 3 RED), 6c34ec2a1 (Task 3 GREEN) — all ancestors of HEAD
