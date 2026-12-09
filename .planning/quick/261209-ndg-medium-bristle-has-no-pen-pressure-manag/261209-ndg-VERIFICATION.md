---
phase: 261209-ndg
verified: 2026-12-09T16:28:41Z
status: human_needed
score: 5/6 must-haves verified
covered_files: [".claude/skills/efx-studio-paint/SKILL.md", ".planning/quick/261209-ndg-medium-bristle-has-no-pen-pressure-manag/261209-ndg-PLAN.md", ".planning/quick/261209-ndg-medium-bristle-has-no-pen-pressure-manag/261209-ndg-SUMMARY.md", "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx", "app/src/components/physic-paint/engine/aquarelleFootprint.test.ts", "app/src/components/physic-paint/engine/aquarelleFootprint.ts", "app/src/components/physic-paint/view/MediumSettingsPanel.tsx", "app/src/components/physic-paint/view/RightPanelLightTab.tsx", "app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts", "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/bristles.ts", "packages/efx-watercolor/src/playground/engineTraceSpacing.test.ts", "packages/efx-watercolor/src/playground/index.ts", "packages/efx-watercolor/src/playground/solidMotif.test.ts", "packages/efx-watercolor/src/playground/solidTuning.test.ts"]
covered_digest: "v4:sha256:1145ae9f7e741b41de5ebf0e64216f99a17e9e7c6c72e49382b5716a53d122b4"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Full Studio relaunch with a Solid Bristle stroke: open Render > Brush & tip and read the row order"
    expected: "Pressure size is the FIRST row of the section (above Tip blur), runs 0..100 linearly"
    why_human: "The rendered panel, its scroll state and the live slider feel are artist-side visual UAT; node suites only pin the source shape"
  - test: "Leave Pressure size at 0 and paint the same Solid Bristle stroke as the previous build"
    expected: "Painting is byte-identical to the previous build"
    why_human: "Pixel identity on the rendered surface is not observable from the suite; unit pins prove solidPressureFactor returns exactly 1 at 0 but the painted result is visual"
  - test: "Set Pressure size to 50 and paint light versus full-pressure strokes"
    expected: "Light strokes taper visibly while full-pressure strokes match the Size-set base; the motif character (broken hair lanes, dry edge) is preserved"
    why_human: "The taper-versus-motif judgement is a look decision for the artist, live in Studio with a real pen"
  - test: "Set Pressure size to 100 and touch the canvas at zero pressure"
    expected: "The footprint approaches the minimum without a hang or an error (the dab floors hold)"
    why_human: "Runtime safety at the extreme needs real pen input in the live engine; unit pins exercise the factor-0 value but not the live dab loop"
  - test: "Hover the pen and compare the cursor ring with the painted stroke at a non-zero row value"
    expected: "The ring shrinks with the row at hover pressure and matches the painted footprint; live stroke = committed stroke on pen-up; undo is one step"
    why_human: "Ring-versus-stamp parity and undo behavior are live-surface observations"
  - test: "Tune-then-bake follow-up: pick the value to bake"
    expected: "The artist picks the value; until then the default stays 0 and nothing is serialized"
    why_human: "An artist product decision, deferred to a follow-up quick by design (D-4/G-3)"
---

# Phase 261209-ndg: Medium / Solid Bristle Pen-Pressure Management — Verification Report

**Phase Goal:** Medium/Bristle has no pen pressure management on brush size; add it and maybe a Render tab option for the pressure variation from the base value (the artist's request, 2026-12-09)
**Verified:** 2026-12-09T16:28:41Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Render > Brush & tip shows a fourth row, Pressure size, FIRST in the section (above Tip blur), a LINEAR SliderStepper 0..100 (step 1, precision 0, default 0) whose bounds come from SOLID_TUNING_BANDS.pressureSize and whose value rides the existing aquarelleSolidTuning signal — no new state, no record field | ✓ VERIFIED | `app/src/components/physic-paint/view/RightPanelLightTab.tsx:101-115` — row directly under `RuleSectionHeader text="Brush & tip"`, `label`/`ariaLabel` "Pressure size", `value={aquarelleSolidTuning.value.pressureSize}`, `onChange={(value) => setAquarelleSolidTuning({ pressureSize: value })}`, all four bounds from `SOLID_TUNING_BANDS.pressureSize`, `disabled={props.disabled}`, no `onCommit`. Band `{min 0, max 100, step 1, precision 0}` at `packages/efx-watercolor/src/playground/bristles.ts:509`; default 0 at `:472` (`SOLID_PRESSURE_SIZE = 0`, `:450`); signal initialised from a spread copy of `DEFAULT_SOLID_TUNING` (`aquarelleRecordState.ts:306`). No record field: grep shows `aquarelleSolidTuning` is read only by this panel, `MediumSettingsPanel` (read-only rows) and `AquarelleCanvasLayer` |
| 2 | With the row at its shipped default 0 the engine footprint is byte-identical: solidPressureFactor returns exactly 1, so every existing session and every other response paints exactly as at HEAD (the preset's pressureSize exponent stays 0, the concentration and film stay pressure-free, the sampler/motif law is untouched) | ✓ VERIFIED | `solidPressureFactor` early-returns exactly 1 when v === 0 (`bristles.ts:532`) and for every non-`bristle-solid` id (`:530`); `x * 1` is exact in IEEE. Preset exponent `pressureSize: 0` untouched (`brushes.ts:745`). Engine diff vs quick base `4e60fd7a7` is only the import + the last-factor multiply — the conc gate `solidFilm ? 1 : 0.4 + 0.6 * pr` still greps exactly 1 and is pinned by test. Tests: `solidTuning.test.ts` law pin `toBe(1)` at pressures 0 / 0.4 / 1; `aquarelleFootprint.test.ts` byte-identical default pins |
| 3 | For bristle-solid only, at amount v (0..100) and pen pressure p the footprint is base · (1 − (v/100)·(1 − p)): full pressure always paints the Size-set base, lighter pressure tapers by up to v percent; the factor is exactly 1 for every other response id, so no response double-counts its own pressureSize exponent | ✓ VERIFIED | `solidPressureFactor` implemented exactly at `bristles.ts:529-535` with clamp01 guards. Value-level pins: 50 → 0.5 @0, 0.7 @0.4, exactly 1 @1; 100 → 0.4 @0.4; inert ids (`round`, `bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-chalk`, `bristle-fiber-soft`, `pen`) all exactly 1. Engine pins through the REAL `setSolidTuning`: v=50 → shipped × 0.7 @0.4, base @1; bristle-round keeps its own exponent literal at v=100 (`solidTuning.test.ts:316-352`) |
| 4 | The cursor ring uses the SAME exported factor the engine uses (one law, two consumers): the ring's radius is the local brush-law radius times solidPressureFactor(brush.id, pressureSize, pressure), with the water branch's ×1.3 composed on top; omitting the input keeps the shipped ring | ✓ VERIFIED | `aquarelleFootprint.ts:21` imports the package-root helper; `:183-187` multiplies it LAST into the local brush radius; `:190` composes water ×1.3 after it; `input.pressureSize ?? 0` keeps the omitted input shipped. `AquarelleCanvasLayer.tsx:197` feeds `aquarelleSolidTuning.value.pressureSize`. One-law pin: ring equals the shipped footprint × the package export `solidPressureFactor` for four (amount, pressure) pairs (`aquarelleFootprint.test.ts:447-463`); the mock spreads the actual module, so it resolves to the real function |
| 5 | The law is live-only session memory: Engine.setSolidTuning auto-covers the new key through the band loop, the app setter clamps it through the same table, the per-tick feed reaches the engine, and nothing serializes it or feeds the bake engine — the artist picks a value in Studio UAT and a follow-up quick bakes it | ✓ VERIFIED | `Engine.setSolidTuning` iterates `SOLID_TUNING_BANDS` (`Engine.ts:2547-2563`), test pins clamp 150→100 + one redraw + same-value no-op. `setAquarelleSolidTuning` iterates the same table (`aquarelleRecordState.ts:314-328`). Per-tick feed: `engine.setSolidTuning(aquarelleSolidTuning.value)` (`AquarelleCanvasLayer.tsx:369`, pre-existing hnq machinery carrying the new key). Grep: the signal is referenced only by the two panel files and the canvas layer; no persistence path, no bake-path reference — the bake engine never receives the bag |
| 6 | Studio live UAT is PENDING (human_needed, user-side): row present first in Brush & tip; 0 unchanged; 50 tapers light strokes while preserving the motif character; 100 safe at zero pressure (dab floors, no hang); ring matches the painted footprint; live stroke = committed stroke on pen-up; undo one step | ? UNCERTAIN (human_needed) | Not observable from a node suite — recorded as PENDING in the SUMMARY (six human_needed rows). Per the project rule (no done before live UAT), this truth is never claimed as passed here; see Human Verification Required |

**Score:** 5/6 truths verified (0 present, behavior-unverified — truth 6 is the pending live UAT, not a code-behavior gap)

### Advisory (New Scope, Unevidenced)

None — initial verification (Step 7 found no blockers; the debt-marker scan is clean).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/bristles.ts` | Pressure-size constants, interface key, default, band row, exported law | ✓ VERIFIED | `SOLID_PRESSURE_SIZE=0` :450, `SOLID_PRESSURE_SIZE_MAX=100` :454, `pressureSize: number` :417, defaults :472, band :509, `solidPressureFactor` :529-535 (49 additive lines; no deletions) |
| `packages/efx-watercolor/src/playground/Engine.ts` | Multiply factor LAST in brushRadius | ✓ VERIFIED | Import :50; multiply :3555 as the last factor; full quick diff is import + reformat + factor — conc/film/shaders/uniforms untouched |
| `packages/efx-watercolor/src/playground/index.ts` | Package-root export | ✓ VERIFIED | `export { DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS, solidPressureFactor } from './bristles'` :29 |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | 14-key bag + factor/engine laws | ✓ VERIFIED | 34 tests pass (9 new in the "Pressure size law" section); shape/keys/defaults/bands at :40-155; law pins :266-364 |
| `packages/efx-watercolor/src/playground/solidMotif.test.ts` | Scoped comment only; preset pins unchanged | ✓ VERIFIED | 9 tests pass; four preset pins intact :257-260; false claim "already ignores pressure and speed elsewhere" gone (grep 0) |
| `app/src/components/physic-paint/view/RightPanelLightTab.tsx` | Pressure size row first in Brush & tip | ✓ VERIFIED | :101-115; section comment rewritten to the four-row law |
| `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` | 7/7/3 counts, band literal, ordering | ✓ VERIFIED | 14 tests pass; `<SliderStepper` 7 :241, `onChange={` 7 :378, `onCommit={` 3 :374, band literal :295, first-row ordering :301-311 |
| `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` | Light-tab count 6 → 7 | ✓ VERIFIED | 11 tests pass; `toHaveLength(7)` :348 |
| `app/src/components/physic-paint/engine/aquarelleFootprint.ts` | Optional pressureSize + shared-helper multiply | ✓ VERIFIED | Input field :55-61, multiply :185-187, header law extended :9-12; water ×1.3 after :190 |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | Cursor passes the live bag value | ✓ VERIFIED | :196-197 two-line addition |
| `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` | Cursor-mirror pins | ✓ VERIFIED | 28 tests pass; default-inert, taper, inert ids/pen/lift, water composition, one-law :379-464 |
| `.claude/skills/efx-studio-paint/SKILL.md` | Artist decision, 14-value bag, four-row section | ✓ VERIFIED | :420-430 decision + law; :504-510 `SolidTuning` (14 values) and "Pressure size first"; old prohibitions gone (grep gates 0/0/0/2/1) |
| `packages/efx-watercolor/src/playground/engineTraceSpacing.test.ts` | Harness seeds solidTuning (deviation, Rule 3) | ✓ VERIFIED | Imports `DEFAULT_SOLID_TUNING` :33; seeds and stores the seed :140/:177; suite green in the full run |
| `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` | ROW_LABELS Record completeness (deviation, Rule 3) | ✓ VERIFIED | `pressureSize: 'Pressure size'` :51 — label only, the row's home is Render |
| `.planning/quick/261209-ndg-.../261209-ndg-SUMMARY.md` | SUMMARY with pending UAT rows | ✓ VERIFIED | Present (untracked; orchestrator commits docs after verification); six human_needed UAT rows at :215-224 |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `Engine.ts` | `bristles.ts` | `Engine.brushRadius` multiplies by `solidPressureFactor(b.id, this.solidTuning.pressureSize, pr)` — exactly 1 for every id but bristle-solid | ✓ WIRED | `Engine.ts:3555`, factor last after `· sizeMult · 0.8`; structural test pin :354-359 |
| `RightPanelLightTab.tsx` | `aquarelleRecordState.ts` | Row reads `aquarelleSolidTuning.value.pressureSize`, commits `setAquarelleSolidTuning({ pressureSize: value })` — the finite-guarded, band-clamped, compare-then-write setter | ✓ WIRED | `RightPanelLightTab.tsx:106-107`; setter loops the band table `aquarelleRecordState.ts:314-328` (pre-existing, unedited) |
| `AquarelleCanvasLayer.tsx` | `index.ts` (package root) | Cursor passes `pressureSize` into `aquarelleFootprintFor`, whose radius multiplies the package-root `solidPressureFactor` | ✓ WIRED | Feed `AquarelleCanvasLayer.tsx:197`; import `aquarelleFootprint.ts:21`; multiply `:187`; export `index.ts:29` |
| `AquarelleCanvasLayer.tsx` | `Engine.ts` | Per-tick `engine.setSolidTuning(aquarelleSolidTuning.value)` feed carries the new key through the band loop | ✓ WIRED | `AquarelleCanvasLayer.tsx:369` (pre-existing hnq feed; band loop auto-covers the key); engine-side clamp/redraw pinned in `solidTuning.test.ts:334-341` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `RightPanelLightTab.tsx` | `aquarelleSolidTuning.value.pressureSize` | User-driven SliderStepper → `setAquarelleSolidTuning` → signal | Yes — the row displays the live signal, commits on every move | ✓ FLOWING |
| `Engine.brushRadius` | `this.solidTuning.pressureSize` | Per-tick `engine.setSolidTuning(aquarelleSolidTuning.value)` from the real signal | Yes — same bag the panel writes; not a static literal | ✓ FLOWING |
| `AquarelleBrushCursor` | `pressureSize` input | `aquarelleSolidTuning.value.pressureSize` read on every cursor pass | Yes — live signal, not hardcoded | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full engine suite (incl. solidTuning 34, solidMotif 9, engineTraceSpacing, medium-engine probe harness 235) | `pnpm --dir packages/efx-watercolor exec vitest run` | 51 files, 1366 passed / 8 skipped | ✓ PASS |
| Package typecheck + build | `pnpm --dir packages/efx-watercolor run check` / `run build` | tsc clean; DTS+JS emitted | ✓ PASS |
| App typecheck | `pnpm --dir app run typecheck` | tsc --noEmit clean | ✓ PASS |
| Focused app suites (panel single-home 14, module-gate 11, footprint 28) | `pnpm --dir app exec vitest run <3 files>` | 53 passed | ✓ PASS |
| Full app suite | `pnpm --dir app exec vitest run` | 10258 passed, 4 failed — all four pre-existing (see note below) | ✓ PASS (this quick's files green) |
| Grep count gates (all 15 from the plan) | Engine `solidPressureFactor`=2, bristles `pressureSize`=3, conc literal=1, solidMotif claim=0, light-tab label=1, `toHaveLength(6)`=0/0, index helper=1, footprint helper=2, cursor line=1, skill 0/0/0/2/1 | All match expected | ✓ PASS |

**Pre-existing app-suite failures (out of scope, proven pre-quick):** 4 failures in 3 files — `studioScriptSnapshotCodec.test.ts`, `studioScriptSnapshotController.test.ts` (WR-12 AQTL fixture drift, provenance `236a5583e`) and `brushGroupMedium.test.ts` (Pen record `sizePx` 10→12, provenance `b528e6f5db`). Both provenance commits verified as ancestors of the quick base `4e60fd7a7`; none of the three failing test files is touched by this quick's diff. This reproduces the SUMMARY's 10258/4 claim and `deferred-items.md` exactly.

### Probe Execution

N/A — this quick declares no probes (no `probe-*.sh` referenced in PLAN/SUMMARY; not a migration/tooling phase). The package's unrelated `probe/medium-engine/harness.test.ts` ran green as part of the full engine suite.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261209-ndg (D1) | PLAN frontmatter | The one exported factor law + engine multiply, conc gate untouched | ✓ SATISFIED | `bristles.ts:529-535`, `Engine.ts:3555`; 9 law tests + structural pins green |
| 261209-ndg (D2) | PLAN frontmatter | Render > Brush & tip Pressure size row first, linear, signal-fed, no onCommit | ✓ SATISFIED | `RightPanelLightTab.tsx:101-115`; panel suites 7/7/3 + band literal + ordering green |
| 261209-ndg (D3) | PLAN frontmatter | Cursor ring reads the SAME package helper; water ×1.3 after; pen/lift untouched | ✓ SATISFIED | `aquarelleFootprint.ts:185-190`, `AquarelleCanvasLayer.tsx:197`; one-law pin green |
| 261209-ndg (D4) | PLAN frontmatter | Paint skill documents the artist decision, 14-value bag, four-row Render section | ✓ SATISFIED | `SKILL.md:420-430`, `:504-510`; all doc grep gates match |
| 261209-ndg (D5) | PLAN frontmatter | Studio live UAT (artist) + tune-then-bake | ? NEEDS HUMAN | Six PENDING UAT rows in the SUMMARY; nothing claimed as passed |

No orphaned requirements: the quick is not mapped in `.planning/REQUIREMENTS.md` (quick tasks live outside the roadmap; the plan's requirement id is the quick id itself).

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `solidTuning.test.ts` (Pressure size law section) | 261209-ndg | 9 | 0 | No — expectations are mathematical literals (0.5/0.7/0.4, exactly 1) and preset-built literals | Value (toBe / toBeCloseTo 12 digits) | PASS |
| `solidMotif.test.ts` | 261209-ndg | 9 | 0 | No — preset pins | Value (toBe) | PASS |
| `physicsPaintRightPanelPaperSingleHome.test.ts` | 261209-ndg | 14 | 0 | No — source-shape pins | Value (lengths, index ordering, toEqual band) | PASS |
| `physicsPaintRightPanelModuleGate.test.ts` | 261209-ndg | 11 | 0 | No — source-shape pins | Value (toHaveLength) | PASS |
| `aquarelleFootprint.test.ts` (cursor mirror section) | 261209-ndg | 6 | 0 | Intentional one-law equivalence pin (ring == shipped × package export) alongside literal taper pins (0.7/0.4 times the shipped literal, exact 0 at zero pressure) | Value (toBe / toBeCloseTo 10 digits) | PASS |

**Disabled tests on requirements:** 0 (grep for skip/xit/todo across all five files: none).
**Circular patterns detected:** 0 — the one-law pin compares against the package export by design (equivalence, not correctness oracle); correctness pins use independent mathematical literals.
**Insufficient assertions:** 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX` in any of the 14 modified implementation files | — | — |
| — | — | No stub patterns (empty returns, placeholder text, hardcoded empty props) in the touched sources; the two `solidPressureFactor` early returns are the intended law | — | — |

### Human Verification Required

### 1. Pressure size row presence and linearity

**Test:** Full Studio relaunch with a Solid Bristle stroke; open Render > Brush & tip.
**Expected:** Pressure size is the first row (above Tip blur) and runs 0..100 linearly.
**Why human:** Rendered layout, scroll state and slider feel are visual UAT; suites pin only the source shape.

### 2. Default 0 is byte-identical

**Test:** With the row at 0, paint the same Solid Bristle stroke as the previous build.
**Expected:** Painting is byte-identical to the previous build.
**Why human:** Pixel identity on the rendered surface; the unit pins prove the factor is exactly 1, not the painted result.

### 3. 50 tapers light strokes, preserves the motif

**Test:** Set the row to 50; paint light versus full-pressure strokes.
**Expected:** Light strokes taper visibly; full-pressure strokes match the Size-set base; broken hair lanes / dry edge preserved.
**Why human:** A look judgement for the artist with a real pen.

### 4. 100 is safe at zero pressure

**Test:** Set the row to 100; touch the canvas at zero pressure.
**Expected:** The footprint approaches the minimum without a hang or an error (the dab floors hold).
**Why human:** Runtime safety at the extreme in the live engine.

### 5. Ring matches the painted footprint; parity; undo

**Test:** Hover the pen at a non-zero row value and compare the cursor ring with the painted stroke; pen-up; undo once.
**Expected:** The ring shrinks with the row at hover pressure and matches the painted footprint; live stroke = committed stroke on pen-up; undo is one step.
**Why human:** Live-surface observations.

### 6. Tune-then-bake follow-up

**Test:** The artist picks the value to bake.
**Expected:** Until then the default stays 0 and nothing is serialized.
**Why human:** Artist product decision, deferred to a follow-up quick by design (D-4/G-3).

### Decision Coverage

Skipped — no CONTEXT.md exists for this quick task.

### Gaps Summary

None. Every automated must-have is implemented, wired, and evidenced at value level: the one `solidPressureFactor` law (exactly 1 at the shipped default 0 and for every non-`bristle-solid` id; `1 − (v/100)(1 − p)` otherwise), the last-position multiply in `Engine.brushRadius`, the Render-tab Pressure size row first in Brush & tip, the cursor mirror through the same package export, and the live-only signal plumbing — all with matching grep gates, 1366 green package tests, 53 green focused app tests and clean typechecks/builds. The only open item is the artist's live Studio UAT (including the tune-then-bake follow-up), which the project rule requires to remain PENDING — hence `human_needed`, never `passed`.

---

_Verified: 2026-12-09T16:28:41Z_
_Verifier: Claude (gsd-verifier)_
