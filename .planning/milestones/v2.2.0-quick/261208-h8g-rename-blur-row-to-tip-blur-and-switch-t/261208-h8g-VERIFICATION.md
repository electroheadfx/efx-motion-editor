---
phase: 261208-h8g
verified: 2026-12-08T11:49:13Z
status: passed
score: 6/6 must-haves verified
covered_files: [".claude/skills/efx-studio-paint/SKILL.md", ".planning/quick/261208-h8g-rename-blur-row-to-tip-blur-and-switch-t/261208-h8g-PLAN.md", ".planning/quick/261208-h8g-rename-blur-row-to-tip-blur-and-switch-t/261208-h8g-SUMMARY.md", "app/src/components/physic-paint/view/RightPanelLightTab.tsx", "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts", "packages/efx-watercolor/src/playground/bristles.ts", "packages/efx-watercolor/src/playground/index.ts", "packages/efx-watercolor/src/playground/solidTuning.test.ts"]
covered_digest: "v4:sha256:0c51ed70c1eddd25235a483c18544c5a89a222855fb54865c9fd032ec0b511f9"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Full Studio relaunch with a Solid Bristle stroke; open Render > Brush & tip and drag each of the three slider tracks end to end."
    expected: "Tip blur travels 0..1000, Sampling 0..5000, Motion blur 0..1000 — linear (even travel per pixel, step 1) — and each resting default reads 0."
    why_human: "Track feel and the rendered 6-slider panel exist only in the live Studio window; the node suites pin source structure and band values, not the mounted UI."
  - test: "Read the first row of the Brush & tip section."
    expected: "The row label and accessible name read \"Tip blur\" (not \"Blur\")."
    why_human: "Visible label confirmation in the real panel is artist-side UAT by contract."
  - test: "With all three rows at 0 (defaults), paint the same Solid Bristle strokes as with the previous build and compare."
    expected: "Painting is byte-identical to the previous build — the retired 0..100 mapping was identity at 0 and no shader/uniform/sampler code changed."
    why_human: "Pixel identity of rendered paint requires the real Studio renderer; no node test exercises the GPU output."
---

# Quick 261208-h8g Verification Report

**Phase Goal:** In-milestone quick — milestone v2.2.0 (Solid Bristle / Medium engine): rename the Render > Brush & tip "Blur" row to "Tip blur", and switch all three rows (Tip blur, Sampling, Motion blur) to LINEAR sliders over their current internal bands — Tip blur 0..1000, Sampling 0..5000, Motion blur 0..1000 — defaults 0; retire the now-unused exponential mapping and its pins.
**Verified:** 2026-12-08T11:49:13Z
**Status:** passed — human UAT approved by the artist (2026-12-08)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Render > Brush & tip shows exactly three rows — Tip blur, Sampling, Motion blur — each a LINEAR SliderStepper over its internal band (0..1000 / 0..5000 / 0..1000, min 0, step 1, precision 0), fed from SOLID_TUNING_BANDS | ✓ VERIFIED | `RightPanelLightTab.tsx` lines 97-138: three `SliderStepper` rows, `step/min/max/precision={SOLID_TUNING_BANDS.<key>.<prop>}`; band rows in `bristles.ts` lines 467-469 are `{min:0, max:<MAX>, step:1, precision:0}`; `SliderStepper` track math is linear (`raw = trackFloor + rawFraction * trackSpan`, `trackFloor = min ?? 0`); pin suite green (24 app tests) |
| 2 | The row formerly labelled Blur reads Tip blur in label and ariaLabel; the three light rows and the Brush & tip header are unchanged | ✓ VERIFIED | Panel lines 101/108: `label="Tip blur"` and `ariaLabel="Tip blur"`; diff `045acbc49..HEAD` shows the Azimuth/Elevation/Intensity rows and `<RuleSectionHeader text="Brush & tip" />` untouched; label pins green |
| 3 | Defaults stay 0 and the paint is untouched: tuning keys remain 0 at HEAD defaults, no shader/uniform-bind/sampler-law/band/default change — the removed mapping was identity at 0, so a fresh session paints byte-identically | ✓ VERIFIED (code-side) | `SOLID_TIP_BLUR/SAMPLE/MOTION_BLUR = 0` and `DEFAULT_SOLID_TUNING` carry them (`bristles.ts` 412-439), untouched per diff; band rows byte-identical (comment-only diff); the quick touches only 6 files — `Engine.ts`/`shaders.ts` not among them; the removed helper was identity at 0 (`ui <= 0 → 0`, `internal <= 1 → 0`) and the new row passes 0 raw; `aquarelleSolidTuning` inits from `{...DEFAULT_SOLID_TUNING}`. The pixel-level identity is the pending Studio UAT row |
| 4 | The exponential UI mapping is fully retired: six solidTip*FromUi/*ToUi helpers, two private tipSlider* functions, three SOLID_TIP_*_UI_MAX constants gone from bristles.ts and the package root; SOLID_TIP_*_MAX stay at 1000/5000/1000 | ✓ VERIFIED | Comment-filtered grep gates all 0 (bristles solidTip 0, _UI_MAX 0, tipSlider 0; barrel solidTip 0; panel solidTip 0); repo-wide grep finds the retired names only inside the absence-pin string list; absence pin (module AND `../index`) passes; MAX constants present at 1000/5000/1000 and exported at barrel lines 31-33; rebuilt `dist/index.d.ts` carries no retired name |
| 5 | The pins follow the change: solidTuning.test.ts replaces the exponential-curve describe with a linear-band + absence pin; the panel suite carries the Tip blur label plus per-row linear pins while counts stay 6 SliderSteppers / 6 onChange / 3 onCommit | ✓ VERIFIED | `solidTuning.test.ts` 525-560: 'linear sampler rows' (ceilings + band rows + absence on module and root) — 25 tests green; `physicsPaintRightPanelPaperSingleHome.test.ts` 257-286: direct-mapping triple, band-value pins, helper-call absence; independent recount of the comment-stripped panel: 6 `<SliderStepper>`, 6 `onChange={`, 3 `onCommit={`; count pins green in both suites |
| 6 | Session memory is unchanged: one aquarelleSolidTuning signal, writes only via setAquarelleSolidTuning (finite-guarded, clamped to SOLID_TUNING_BANDS, compare-then-write); the rows emit live onChange only, no onCommit, no useState, no render-body writes | ✓ VERIFIED | `aquarelleRecordState.ts` 306-328 unchanged by the quick (not in diff): finite guard, clamp to band, compare-then-write; panel reads `aquarelleSolidTuning.value.<key>` directly and only calls `setAquarelleSolidTuning`; test pins no `useState`, no `signal(` and exactly 3 onCommit (the light rows) |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

No truth was behavior-dependent in the state-transition/cancellation sense; the only runtime claim (byte-identical painting at 0) is covered by the pending Studio UAT row, and its input equivalence at 0 is proven statically.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/components/physic-paint/view/RightPanelLightTab.tsx` | Three linear rows, Tip blur label | ✓ VERIFIED | Exists, substantive, mounted in `PhysicsPaintRightPanel.tsx` (line 471) and `PhysicsPaintDetachedTabModal.tsx` (line 365); data flows from the live signal |
| `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` | Tip blur label + per-row linear pins, counts unchanged | ✓ VERIFIED | 13 tests green; counts 6/6/3 re-measured independently |
| `.claude/skills/efx-studio-paint/SKILL.md` | Linear Render-tab mapping documented | ✓ VERIFIED | Lines 442-446 and 470 state Tip blur 0..1000 / Sampling 0..5000 / Motion blur 0..1000 linear over SOLID_TUNING_BANDS; "0..100 exponential" and "exposes Blur" both grep to 0 |
| `packages/efx-watercolor/src/playground/bristles.ts` | Exponential mapping removed; MAX ceilings + bands kept | ✓ VERIFIED | Diff is removal + comment rewording only; constants and band table byte-identical |
| `packages/efx-watercolor/src/playground/index.ts` | Retired exports gone; DEFAULT_SOLID_TUNING / SOLID_TUNING_BANDS / SolidTuning / SOLID_TIP_*_MAX stay | ✓ VERIFIED | Barrel diff shows exactly the retired names removed |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | Linear-band + absence pins | ✓ VERIFIED | 25 tests green |
| `261208-h8g-SUMMARY.md` | Exists with pending UAT rows | ✓ VERIFIED | UAT recorded pending, never claimed passed |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| RightPanelLightTab.tsx | aquarelleRecordState.ts | direct signal read + `setAquarelleSolidTuning({ <key>: value })` | ✓ WIRED | Import at lines 17-20; rows at 102-133 (`grep` tool reported "Target not referenced" — literal-path matcher blind to the `./aquarelleRecordState` relative import; manual verification governs) |
| RightPanelLightTab.tsx | bristles.ts band table | `SOLID_TUNING_BANDS` via the package root | ✓ WIRED | Import line 13 `from '@efxlab/efx-watercolor'`; barrel re-exports the table from `./bristles`; band values pinned 0..1000/0..5000/0..1000 in both suites |
| bristles.ts | index.ts barrel | retired export block removed, retained exports kept | ✓ WIRED | Barrel diff + fresh `dist/index.d.ts` (12:40) without retired names; app typecheck green against dist |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| RightPanelLightTab tip rows | `aquarelleSolidTuning.value.tipBlur/tipSample/tipMotionBlur` | signal initialized from package `DEFAULT_SOLID_TUNING` (0s), written through `setAquarelleSolidTuning` | Yes — real session state, clamped to the band table | ✓ FLOWING |
| Slider bounds | `SOLID_TUNING_BANDS.<key>.{min,max,step,precision}` | package constant table (the one clamp source) | Yes — static single-source constants by design | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Panel suites (Tip blur label, linear pins, counts 6/6/3) | `pnpm --dir app exec vitest run .../physicsPaintRightPanelPaperSingleHome.test.ts .../physicsPaintRightPanelModuleGate.test.ts` | 2 files, 24 tests passed | ✓ PASS |
| Package tuning pins (linear bands + absence) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts` | 25 tests passed | ✓ PASS |
| Other band-table consumer | `pnpm --dir app exec vitest run .../MediumSettingsPanel.test.tsx` | 10 tests passed | ✓ PASS |
| Full engine package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 50 files, 1345 passed, 8 skipped | ✓ PASS |
| App typecheck / package check | `pnpm --dir app run typecheck` / `pnpm --dir packages/efx-watercolor run check` | both clean | ✓ PASS |
| Grep gates (comment-filtered) | panel solidTip; bristles solidTip/_UI_MAX/tipSlider; barrel solidTip; test BRISTLES.solidTip; SKILL "0..100 exponential"/"exposes Blur" | all 0 as expected | ✓ PASS |
| Linear track math | inspect `SliderStepper.tsx` (`trackFloor/trackCeiling`, `raw = trackFloor + rawFraction * trackSpan`) | no exponential in the track path | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | No probe declared in PLAN/SUMMARY and no conventional `scripts/*/tests/probe-*.sh` exists | N/A | SKIP |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261208-h8g | 261208-h8g-PLAN | Rename the Blur row to Tip blur; three linear sliders over their bands; retire the exponential mapping + pins | ✓ SATISFIED (code + artist UAT 2026-12-08) | Truths 1-6; Studio UAT carried as human verification |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER, no stub returns, no hardcoded empty props in any of the 6 modified files | — | None |
| `.claude/skills/efx-studio-paint/SKILL.md` | 604 | File-map row still lists `RightPanelLightTab.tsx` as "(Blur / Sampling / Motion blur)" | ℹ️ Info | Pre-existing at base 045acbc49; the plan explicitly scoped the skill change to the two mapping statements ("leave every other skill line untouched") — no retired curve is documented |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | 159 | Test title says "exactly the twelve keys" while 13 keys are pinned | ℹ️ Info | Pre-existing at base; assertion uses `TUNING_KEYS`, behavior correct |

Pre-existing full-app-suite red (deferred, independently corroborated): the 3 runnable files named in `deferred-items.md` fail at HEAD with exactly the documented signatures (4 failures: 1 AQTL codec fixture, 2 AQTL controller WR-12, 1 Pen bag size 10→12) — none is in this quick's changed set, and the provenance commits (`236a5583e`, `b528e6f5db`) are ancestors of the quick base `045acbc49`. `physicPaintBridge.test.ts` passes in isolation (191 pass / 1 skip), corroborating the documented load-only timeout. These failures do not touch any h8g must-have.

### Human Verification Required

**Approved by the artist (Studio UAT): 2026-12-08** — all three checks below passed.

### 1. The three sliders run linearly over their full bands

**Test:** Full Studio relaunch with a Solid Bristle stroke; open Render > Brush & tip and drag each slider end to end.
**Expected:** Tip blur travels 0..1000, Sampling 0..5000, Motion blur 0..1000 — linear, step 1 — with defaults at 0.
**Why human:** Track feel and the mounted panel exist only in the live Studio window; node suites pin source structure and band values only.

### 2. The first row reads "Tip blur"

**Test:** Read the first row of the Brush & tip section.
**Expected:** Label and accessible name read "Tip blur" (not "Blur").
**Why human:** Visible label confirmation in the real panel is artist-side UAT by contract.

### 3. Painting at 0 is byte-identical

**Test:** With all three rows at 0 (defaults), paint the same Solid Bristle strokes as with the previous build and compare.
**Expected:** Byte-identical painting (the removed mapping was identity at 0; shader/uniform/sampler code untouched).
**Why human:** Pixel identity of rendered paint requires the real Studio renderer.

### Gaps Summary

No blocking gaps. All six plan must-haves are verified against the codebase: the three Render rows are renamed/direct-mapped to the shared band table, the exponential mapping and its exports are fully retired (grep gates 0, absence pin green, fresh dist), the pins follow the change with counts 6/6/3 intact, and session memory is untouched. The three Studio UAT rows the plan explicitly requires as user-side checks were approved by the artist on 2026-12-08; status is therefore `passed`. The pre-existing app-suite red documented in `deferred-items.md` was independently corroborated as unchanged by this quick and does not affect any must-have.

---

_Verified: 2026-12-08T11:49:13Z_
_Verifier: Claude (gsd-verifier)_
