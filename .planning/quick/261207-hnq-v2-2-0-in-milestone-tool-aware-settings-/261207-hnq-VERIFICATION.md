---
phase: 261207-hnq
verified: 2026-12-07T12:19:38Z
status: human_needed
score: 6/6 must-haves verified
covered_files: [".planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-PLAN.md", ".planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-SUMMARY.md", "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts", "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx", "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx.test.ts", "app/src/components/physic-paint/view/MediumSettingsPanel.tsx", "app/src/components/physic-paint/view/RightPanelSettingsTab.tsx", "app/src/components/physic-paint/view/aquarelleRecordState.ts", "app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/bristles.ts", "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts", "packages/efx-watercolor/src/playground/index.ts", "packages/efx-watercolor/src/playground/shaders.ts", "packages/efx-watercolor/src/playground/solidMarker.test.ts", "packages/efx-watercolor/src/playground/solidTuning.test.ts"]
covered_digest: "v4:sha256:e39b17a3997b5e46e6ef50be19e268fca4b63db6d3d458947f683b2c275b0d83"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Watercolor tool: open the Settings sheet"
    expected: "The unchanged BrushResponsePanel with its eight multipliers renders (no Medium rows)"
    why_human: "Visible sheet contents and layout are visual judgments; code pins prove the branch mount, not the rendered look"
  - test: "Brush (Medium) tool: open the Settings sheet"
    expected: "Surface law / Study sampler / Paper terms sections with the ten rows render in the floating sheet"
    why_human: "Panel layout and visual grouping are live Studio judgments"
  - test: "Paint a bristle-solid stroke, then move Film scale (or Relief height) in the Medium panel"
    expected: "The display repaints on the next frame with the new surface calibration and no re-stroke"
    why_human: "Real-time repaint on the WebGL surface cannot be exercised by the headless suites; only the redraw-on-change half is unit-proven"
  - test: "Tune a Medium value, switch to Watercolor (or another response) and back to Brush"
    expected: "The tuned value is still shown for the session"
    why_human: "End-to-end user flow through the live tool switches; the signal-level crossing is unit-proven but not the visible round-trip"
---

# Quick 261207-hnq Verification Report

**Task Goal:** v2.2.0 in-milestone — tool-aware Settings modal with a Medium (Solid Bristle) tuning panel. The Brush (Medium) tool gets its own ten-row panel in the same floating Settings sheet; the ten baked tuning constants become editable live values with session memory and a recoverable defaults bag; no change to the watercolor panel, the modal entry point, or existing brush rendering.
**Verified:** 2026-12-07T12:19:38Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Settings sheet is tool-aware (D-1): Watercolor → unchanged BrushResponsePanel; Brush → Medium panel with ten rows; water/pen/lift → neither; outer activeModule guard kept | ✓ VERIFIED | `RightPanelSettingsTab.tsx:18-36` — tool branches nested inside the kept `activeModule.value === 'watercolor'` guard; render tests (`MediumSettingsPanel.test.tsx` "the tool-aware Settings sheet", 3 cases) and source pins (`physicsPaintRightPanelModuleGate.test.ts` "quick 261207-hnq: the sheet body branches on aquarelleActiveTool…") pass; `BrushResponsePanel.tsx` and `PhysicsPaintSettingsModal.tsx` are untouched by the quick diff |
| 2 | All ten rows drive the surface live: seven uSolid* uniforms (filmScale/reliefUnits/shadeLift/cavity/gloss/paperDepth/bodyGrain) + three sampler uniforms (alongStretch/alphaLo/alphaHi); a slider move repaints the next frame | ✓ VERIFIED | `shaders.ts:2962-2968` declares the seven on the surface programs only; consumed in `solidPaint`/`solidSurf`/`studyShade`/glint (`shaders.ts:3090-3093, 3182-3183, 3272`); sampler declarations `uTipAlongStretch` (`shaders.ts:1378`) and `uTipAlphaLo/Hi` (surface gather only, `shaders.ts:1208-1209`, consumed at `1268`); Engine binds all ten from the bag (`Engine.ts:4633, 4673-4674, 5507-5513`); `solidTuning.test.ts` pins each bind; `Engine.setSolidTuning` value-change → exactly one `redraw()`, same-value → zero (behavioral test); `applyLiveConfig` feeds the bag every rAF tick (`AquarelleCanvasLayer.tsx:367`, call sites at `876`/`1349` in the live frame path). Visible repaint is UAT row 3 |
| 3 | Default tuning renders byte-identical: DEFAULT_SOLID_TUNING equals the bristles.ts constants (0.8/30/0.5/0.035/0.03/0.4/0.11/150/0.005/0.22); neutral display programs declare none of the tuning uniforms; no interpolated calibration constant remains in the surface GLSL | ✓ VERIFIED | `bristles.ts:393-404` (defaults = constants, frozen); comment-filtered count gate: 0 `glslFloat(SOLID_*)` interpolation hits in `shaders.ts`; the seven swaps are literal-for-uniform substitutions with identical default math (`git diff` inspected); `surfaceUniforms` conditional (`shaders.ts:2955-2971`) keeps `displayFS`/`displayLayerFS` free of every tuning token (asserted in `solidTuning.test.ts` and `solidMarker.test.ts`); neutral gather declares none of the display tuning uniforms |
| 4 | Tuned values survive brush/tool switches (D-5): `aquarelleSolidTuning` never written by selectAquarelleTip / selectAquarellePaintTool / response-restore; DEFAULT_SOLID_TUNING stays the recoverable defaults bag | ✓ VERIFIED | Only writers found by grep: `setAquarelleSolidTuning` (called solely from `MediumSettingsPanel.tsx:74`); signal defined `aquarelleRecordState.ts:306`; behavioral test in `solidTuning.test.ts` "session memory" drives the real `selectAquarellePaintTool('watercolor'/'brush')` and `selectAquarelleTip('round')` crossings and asserts bag identity is unchanged; defaults frozen and asserted unmutated after tuning |
| 5 | No other brush/render changes (D-7): surface programs still brush-strict, watercolor panel and non-Solid rendering untouched, live-only limitation documented | ✓ VERIFIED | Quick diff spans only the planned files + one test mock; `BrushResponsePanel.tsx`, `PhysicsPaintSettingsModal.tsx`, `SliderStepper.tsx`, `RuleSectionHeader.tsx` byte-untouched; tuning binds sit inside the pre-existing `solidPick` arm (`Engine.ts:5495-5518`), `uSolidLive` brush-strict at `5514`; study's engine-less sliders not ported (panel carries exactly the ten scope rows); SUMMARY documents the D-7 live-only limitation and the bake-into-defaults recovery path; Settings entry point still the single `brush-tab-open-settings` button (`RightPanelBrushTab.tsx:40`, pinned by the module-gate test) |
| 6 | Gates green: package build + check + vitest, app typecheck, full app vitest run | ✓ VERIFIED (scope-qualified) | Ran this pass: package `build` OK, package `check` (tsc --noEmit) OK, full engine suite 50 files / 1339 passed (8 skipped), app `typecheck` OK, focused app suites 45/45. Full app suite: 10249 passed, 5 failed in 4 files — exactly the deferred-items.md pre-existing set (failure totals and the shown `studioScriptSnapshotController`/`brushGroupMedium` failures match); each drift commit (`222a973c1`, `236a5583e`, `b528e6f5db`) is verified an ancestor of the quick base `3d68be8d8`, and the quick touches none of those files. Per the orchestrator, these pre-existing failures are not gaps of this quick |

**Score:** 6/6 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/bristles.ts` | SolidTuning, defaults, bands, SOLID_ALONG_STRETCH | ✓ VERIFIED | 10-key interface, frozen `DEFAULT_SOLID_TUNING`, one `SOLID_TUNING_BANDS` table with disjoint alpha bands (lo.max 0.04 < hi.min 0.05) |
| `packages/efx-watercolor/src/playground/shaders.ts` | Seven surface uniform declarations/consumption | ✓ VERIFIED | Surface-only block; every former interpolation replaced; compile-time imports reduced to tooth band, shade band, normal steepness |
| `packages/efx-watercolor/src/playground/Engine.ts` | Tuning bag, clamped compare-then-write setter, binds | ✓ VERIFIED | Bag copy-init at `665`; `setSolidTuning` at `2372` (finite guard, clamp, lazy copy, redraw on change); 7 display binds + 3 gather binds with `alphaHi ≥ alphaLo + 1e-3` guard |
| `packages/efx-watercolor/src/playground/index.ts` | Root exports | ✓ VERIFIED | Exports `DEFAULT_SOLID_TUNING`, `SOLID_TUNING_BANDS` + types; confirmed present in the rebuilt `dist/index.mjs`/`index.d.ts` |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | Behavior + pin suite | ✓ VERIFIED | 23 tests, all active, all pass |
| `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` | Ten rows in three sections, band-driven, commit-safe | ✓ VERIFIED | 99 lines; 3 `RuleSectionHeader` sections with 5/3/2 fields; each row reads the signal and commits via `setAquarelleSolidTuning`; no stub handlers |
| `app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx` (+ `.test.tsx.test.ts` launcher) | Render/commit tests | ✓ VERIFIED | 10 tests; exact layout-order assertion; every row's band props and clamp behavior; launcher matches the repo `*.test.ts` include idiom |
| `app/src/components/physic-paint/view/RightPanelSettingsTab.tsx` | Tool-aware sheet body | ✓ VERIFIED | Nested branches inside the kept guard; falls through to `null` |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | Signal + clamped setter | ✓ VERIFIED | `aquarelleSolidTuning` copy-init; `setAquarelleSolidTuning` finite-guards, clamps, compare-then-writes with lazy copy |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | Per-tick feed to engine | ✓ VERIFIED | `engine.setSolidTuning(aquarelleSolidTuning.value)` in `applyLiveConfig`, invoked from the live frame loop |
| `.planning/quick/.../261207-hnq-SUMMARY.md` | Value table, D-7 limitation, UAT rows | ✓ VERIFIED | Ten-value table, live-only limitation + recovery path, four pending UAT rows recorded |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `RightPanelSettingsTab.tsx` | `MediumSettingsPanel.tsx` | tool branch inside the kept activeModule guard | WIRED | `aquarelleActiveTool.value === 'brush'` mounts it as `data-module="medium"`; render test + source pins pass |
| `MediumSettingsPanel.tsx` | `aquarelleRecordState.ts` | rows read `aquarelleSolidTuning`, commit via `setAquarelleSolidTuning` | WIRED | Tested per-row: commit clamps to band; same-value commit keeps signal identity |
| `AquarelleCanvasLayer.tsx` | `Engine.ts` | `applyLiveConfig` → `engine.setSolidTuning(signal)` per rAF tick | WIRED | `AquarelleCanvasLayer.tsx:367`; engine setter is the compare gate (tested: no-op costs no redraw) |
| `Engine.ts` | `shaders.ts` | surface arm binds the seven `uSolid*` uniforms; `bindGather` binds the three sampler uniforms | WIRED | `Engine.ts:5507-5513` and `4633/4673-4674`; declarations surface-only |
| `bristles.ts` | `index.ts` → package root | `SolidTuning`, `DEFAULT_SOLID_TUNING`, `SOLID_TUNING_BANDS` re-exported | WIRED | `index.ts:27-28`; app imports resolve from the freshly built dist (typecheck green) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `MediumSettingsPanel.tsx` rows | `aquarelleSolidTuning.value[field]` | user commits via `setAquarelleSolidTuning` (clamped compare-then-write) | Yes — real session state, no static fallback | ✓ FLOWING |
| `AquarelleCanvasLayer.tsx` → engine | `aquarelleSolidTuning.value` | same signal, fed every tick | Yes | ✓ FLOWING |
| `Engine.ts` surface/gather binds | `this.solidTuning.*` | bag updated by the clamped setter from the signal | Yes — reaches uniforms; no hardcoded fallback path | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Focused engine suites (tuning defaults/bands, uniform delivery, setter semantics, session memory) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/engineTipIdentity.test.ts` | 3 files, 78 passed | ✓ PASS |
| Full engine suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 50 files, 1339 passed, 8 skipped | ✓ PASS |
| Package build + typecheck | `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check` | both exit 0; dist rebuilt with the tuning exports | ✓ PASS |
| App typecheck | `pnpm --dir app run typecheck` | exit 0 | ✓ PASS |
| Focused app suites (sheet tool gate, panel layout, settings modal, split shell) | `pnpm --dir app exec vitest run <4 launchers/files>` | 4 files, 45 passed | ✓ PASS |
| Full app suite (run once) | `pnpm --dir app exec vitest run` | 10249 passed; 5 failed in 4 documented pre-existing files (see truth 6) | ✓ PASS (scope-qualified) |
| Plan count gates (comment-filtered) | interpolated calibration constants in shaders.ts / alpha-constant refs in Engine.ts / `uSolidFilmScale` refs in Engine.ts | 0 / 0 / 1 | ✓ PASS |

### Probe Execution

N/A — no probes declared or implied for this quick.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261207-hnq | `261207-hnq-PLAN.md` | Tool-aware Settings sheet + Medium tuning panel with the ten named values, session memory, recoverable defaults, no-change constraints, package-build gate | ✓ SATISFIED | Truths 1-6 above; no REQUIREMENTS.md entry exists for quick tasks |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `solidTuning.test.ts` | 261207-hnq | 23 | 0 | No (expected values restate the scope's calibration constants; source pins are structural, behavior tested separately) | Value + behavioral | ✓ SOUND |
| `MediumSettingsPanel.test.tsx` | 261207-hnq | 10 | 0 | No | Behavioral (render materialization, commit/clamp/identity) | ✓ SOUND |
| `physicsPaintRightPanelModuleGate.test.ts` | 261207-hnq | 11 | 0 | No — source-scan pins, the repo's established idiom | Structural pin (behavior covered by the render suite) | ✓ SOUND |
| `solidMarker.test.ts`, `engineTipIdentity.test.ts` | 261207-hnq (carried pins) | 48 + 7 | 0 | No | Structural pins, neutral-identity pins intact | ✓ SOUND |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0. **Insufficient assertions:** 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None — no TBD/FIXME/XXX, no stub handlers, no hardcoded empty props in the changed files | — | The only grep hit ("WebGL2 is not available") is a legitimate error string in untouched pre-existing Engine code |

### Human Verification Required

The four Studio UAT rows recorded in the SUMMARY remain pending (user-side). These are live visual/flow judgments; per the task instruction, unperformed UAT is not a gap, so they are recorded here rather than as gaps.

#### 1. Watercolor Settings unchanged

**Test:** Watercolor tool → open the Settings sheet.
**Expected:** The unchanged BrushResponsePanel with its eight multipliers renders (no Medium rows).
**Why human:** Visual sheet contents; code pins prove the branch mount, not the rendered look.

#### 2. Brush Settings shows the Medium panel

**Test:** Brush (Medium) tool → open the Settings sheet.
**Expected:** Surface law / Study sampler / Paper terms with the ten rows render in the floating sheet.
**Why human:** Panel layout and visual grouping are live Studio judgments.

#### 3. A Surface row re-renders live

**Test:** Paint a bristle-solid stroke, then move Film scale (or Relief height).
**Expected:** The display repaints on the next frame with the new calibration, no re-stroke.
**Why human:** Real-time repaint on the WebGL surface cannot be exercised headlessly; only the redraw-on-change half is unit-proven.

#### 4. Values survive a response/tool switch

**Test:** Tune a Medium value, switch to Watercolor (or another response) and back to Brush.
**Expected:** The tuned value is still shown for the session.
**Why human:** End-to-end user flow through live switches; the signal-level crossing is unit-proven but not the visible round-trip.

### Gaps Summary

No gaps. All six must-haves are verified in the codebase with passing behavioral tests for the value, clamping, redraw-on-change, and session-memory contracts, and passing source pins for the surface-only uniform delivery. The full app suite's only red is the deferred-items.md pre-existing set (4 files / 5 tests) whose drift commits were re-verified as ancestors of the quick base and whose files the quick never touches. The four Studio UAT rows are pending user-side and drive the `human_needed` status.

---

_Verified: 2026-12-07T12:19:38Z_
_Verifier: Claude (gsd-verifier)_
