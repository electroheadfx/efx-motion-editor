---
phase: 261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re
verified: 2026-12-25T14:49:49Z
status: human_needed
score: 9/9 must-haves verified
covered_files:
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re/261225-hvk-PLAN.md
  - .planning/quick/261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re/261225-hvk-SUMMARY.md
  - app/src-tauri/src/commands/brush_responses.rs
  - app/src-tauri/src/services/script_library.rs
  - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
  - app/src/components/physic-paint/engine/aquarelleFootprint.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/AquarelleToolRow.test.tsx
  - app/src/components/physic-paint/view/AquarelleToolRow.tsx
  - app/src/components/physic-paint/view/AquarelleUserResponses.test.ts
  - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
  - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/RightPanelLightTab.tsx
  - app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleLiftTipSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleWetPaintGate.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/brushToolFamily.test.ts
  - app/src/components/physic-paint/view/mediumSelection.test.ts
  - app/src/components/physic-paint/view/physicsPaintHandTool.test.ts
  - app/src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts
  - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
  - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/components/physic-paint/view/vectorPathSession.test.ts
  - app/src/stores/aquarelleBrushResponses.test.ts
  - app/src/stores/aquarelleBrushResponses.ts
  - app/src/types/physicPaint.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/engine/deposit.ts
  - packages/efx-watercolor/src/engine/fluid.test.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.test.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/blenderLaw.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
covered_digest: "v4:sha256:3c0b3173fb4e985d62d7000be5ff594c1343b965cc5f62cfe73516ee7853dbc7"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT 1 — Blender over a painted watercolor stroke"
    expected: "The colour smears / mixes along the stroke like diluted water — no new pigment appears."
    why_human: "Live visual feel of the smear and dilution. The probe covers smeared colour totals and smear direction numerically but not the perceived wash."
  - test: "UAT 2 — Blender over a Medium bump (relief > 0)"
    expected: "The relief moves along the stroke — the bump smears, not erased."
    why_human: "Live visual confirmation of the relief smear; probe row movedRelief covers the shift numbers."
  - test: "UAT 3 — Blender on a blank sheet"
    expected: "Inert — nothing appears."
    why_human: "Live confirmation; probe row blankInert covers zero sums and equal digests."
  - test: "UAT 4 — Light / hard pressure"
    expected: "The blender strength follows pressure (constant to calibrate)."
    why_human: "Pressure feel is a live pen input not reproducible headless; the weight law is unit-pinned in blenderLaw.test."
  - test: "UAT 5 — Undo / redo, leave-reopen + forced re-render"
    expected: "One undo restores colour + relief together; the bake matches the live view."
    why_human: "Studio undo stack, leave-reopen and forced re-render require the running app."
  - test: "UAT 6 — Another tool afterwards (Medium / Watercolor)"
    expected: "Unchanged laws — byte-identical draw."
    why_human: "Live draw comparison after the seat swap; probe replay row and unchanged baselines cover digests automatically."
  - test: "UAT 7 — Rail"
    expected: "The tool sits between Medium and Watercolor, mixed-case label, own glyph."
    why_human: "Visual rail layout, label casing and icon appearance are live-UAT territory."
  - test: "UAT 8 — Blender over a Medium impasto stroke"
    expected: "Colour and relief move together — the bump keeps its pigment; where only one exists, that field alone moves."
    why_human: "Live coupled feel; probe row coupled covers the coupling numerically (both / colourOnly / reliefOnly)."
  - test: "UAT 9 — Blender with a tips-library texture tip"
    expected: "The smear's footprint follows the tip mask — never a hard or soft round."
    why_human: "Live tip-library pick with a visual footprint check; probe row tipFootprint covers hole/cov ratios."
  - test: "UAT 10 — Blender light / hard pressure + size"
    expected: "The footprint follows the brush characteristics (size + pressure size) like a brush stroke."
    why_human: "Live pressure-size feel; bindBlenderFootprint and radius plumbing are code-verified."
  - test: "UAT 11 — Blender over wet watercolor"
    expected: "The standing water pushes with the stroke and the wet pigments mix like a diluted wash; a dry sheet stays dry."
    why_human: "Live watercolor-mode interaction; probe row watercolorPush covers push/mix numbers and dryPatch zeroes."
  - test: "UAT 12 — Select the Blender"
    expected: "Top bar: Brush size, Blend strength, Dilution only; Paint tab: the blender rows only — Pigment, Brush response, Tip spacing mode hidden."
    why_human: "Live UI visibility; aquarelleParamVisibility.test.ts pins the visibility matrix automatically."
---

# Phase 261225-hvk: Relief Blender Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-03-relief-blender.md and implement it exactly — a Blender tool seated in the Studio rail between Medium and Watercolor: brush-stroke mixer smearing colour like dilution with water and moving relief along the stroke (color + relief as one gesture), brush-carried tip, watercolor push/mix, own visibility context, payload + engine Tool union, probe scene + skill docs, every existing tool byte-identical.
**Verified:** 2026-12-25T14:49:49Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Seat swap: Blender replaces the rail Pen tool after Water; pen id removed from every touched surface; Pen 1B + vector pen untouched | ✓ VERIFIED | `PhysicsPaintToolRail.tsx` / `AquarelleToolRow.tsx` list Blender after Water with label "Blender", glyph, shortcut M; `physicsPaintStudioKeyboard.ts` maps 'm' → blender; pen literal gone from touched surfaces (only `pointerType === 'pen'` remains); vector pen session tests intact; rail/row tests pin the order |
| 2 | Persistence: Rust guard accepts brush\|watercolor\|water\|blender\|lift, refuses pen | ✓ VERIFIED | `app/src-tauri/src/services/script_library.rs:2825` `validate_engine_payload_aquarelle` accepts the five; tests `validate_document_accepts_blender_and_watercolor_engine_tools` + `validate_document_refuses_removed_rail_pen_engine_tool` pass (cargo script_library 30✓) |
| 3 | Dab law: snapshot → attenuate → carry/re-deposit coupled colour + relief, dwell zero offset, blank inert, undo via touch | ✓ VERIFIED | `Engine.ts` `case 'blender'` (≈5488-5707): `blenderSnap` RT, snapshot of ink.read + fixed, attenuate by w×tip mask, deposit at `vUv - uOffset` × carry, inert gate `hasPaint || wetPeak`, `protectHistory(1, ..., fixed.views)`; `blenderLaw.ts` constants 0.35/0.35/0.6/0.45/0.25/0.5/1.6; `blender.test.ts` 35✓; probe rows blankInert/smearColour/movedRelief/coupled pass |
| 4 | Brush-carried: radius/spacing/eachDab/bindFootprint round 0/grain/grThr + BLENDER_FOOTPRINT tip sampler + bindBlenderFootprint on every draw; Motion blur no-op deviation recorded | ✓ VERIFIED | `shaders.ts` BLENDER_FOOTPRINT prelude (uTipBlur/uTipSample) + 5 blender shaders; `Engine.ts` `bindBlenderFootprint` at 5681-5686, radius 4323, spacingFrac 5121-5122; Motion blur no-op recorded in SUMMARY as deviation; probe row tipFootprint pass (holeFraction/covRatio) |
| 5 | Watercolor mode arms: brushWet + reliefErode per dab, splatVelocity/brushNow per stamp | ✓ VERIFIED | `Engine.ts` blender case arms brushGroupOf(b)==='watercolor' path (brushWet, reliefDilute→reliefErode, splatVelocity/splatVelocityRaw, brushNow); probe row watercolorPush pass (wetShift 0.0086, mixWidthGain 20, dryPatch zeros); `fluid.test.ts` updated |
| 6 | Params: blendStrength + dilution 0..100 default 50, clamp01(num/100), never in presets | ✓ VERIFIED | `params.ts` / `mediums.ts`: keys, defaults 50, toEngineParams división 100; `aquarelleRecordState.ts` AQUARELLE_GLOBAL_KEYS 31 keys incl. both; preset bags not seeded with them (preset tests pass); `aquarelleBrushResponses.ts` + Rust `brush_responses.rs` RESPONSE_TOOLS stay 3 entries, saveBrushResponse refuses blender |
| 7 | Visibility: blender context — top bar Brush size/Blend strength/Dilution only; Paint tab blender rows only (groups empty); Render tab Replace hidden; TipOffset hidden | ✓ VERIFIED | `aquarelleParamVisibility.ts` blender rows fixed:true/blender:true, groups empty; `AquarelleGlobalsPanel.tsx` compact strip, Blend strength/Dilution, Grain off, Save hidden; `PhysicsPaintTopBar.tsx` toolOwnsSettings blender; `PhysicsPaintRightPanel.tsx` TipOffsetRow hidden; `RightPanelLightTab.tsx` Replace hidden; `aquarelleParamVisibility.test.ts` 36✓ |
| 8 | Parity: codec slot 2, replay round-trip, probe rows, baselines unchanged | ✓ VERIFIED | `scriptTimelineCodec.ts` TOOL_NAMES `['brush','water','blender','lift','watercolor']`, blender:2; `toStudioStroke.ts` AquarelleTool union + AQUARELLE_TOOLS 5 entries incl. blender; `engineAdapter.ts` blender→'blender'; `deposit.ts` ENGINE_TOOLS new entry; `git diff baf94841a..be6f1b009 -- baselines/` shows only `baselines/blender.json` added, existing baselines untouched; probe replay row a==b, laneDiff all 0 |
| 9 | Gates + pins + SUMMARY records constants & UAT rows 1-12 PENDING | ✓ VERIFIED | Re-ran live: vitest blender 35✓, visibility 36✓, harness blender 6✓, package vitest 74 files/1864 passed 8 skipped, app typecheck exit 0, package build exit 0, package tsc --noEmit exit 0, cargo script_library 30✓, brush_responses 29✓; SUMMARY records constants and the 12 UAT rows PENDING; skill `efx-studio-paint/SKILL.md` Blender entry present |

**Score:** 9/9 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/blenderLaw.ts` | dab-law constants + weight/carry/wet/lag functions | ✓ VERIFIED | New, 92 lines; constants `BLENDER_LAG_FRAC 0.35`, `BLENDER_PRESS_MIN 0.35`, `BLENDER_DILUTE_GAIN 0.6`, `BLENDER_WATER_MAX 0.45`, `BLENDER_PUSH 0.25`, `BLENDER_DWELL_PUSH 0.5`, `BLENDER_STAMP_EXTENT 1.6` |
| `packages/efx-watercolor/src/playground/shaders.ts` | BLENDER_FOOTPRINT + 5 blender shaders | ✓ VERIFIED | Snapshot / attenuate colour / attenuate relief / deposit colour / deposit relief present with expected ops |
| `packages/efx-watercolor/src/playground/Engine.ts` | Tool union + `case 'blender'` + programs/target + footprint binding | ✓ VERIFIED | Line 102 Tool union, 181-182 params, 214-215 defaults, 1351-1355 programs, 1468 blenderSnap target, 4323 radius, 5121-5122 spacingFrac, 5488-5707 dab case, 5681-5686 bindBlenderFootprint |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | AquarelleTool incl. blender + AQUARELLE_TOOLS 5 | ✓ VERIFIED | Union, 5-entry list, isAquarellePaintTool |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | PAYLOAD_TOOL_TO_ENGINE blender | ✓ VERIFIED | Line 219 blender:'blender' |
| `packages/efx-watercolor/src/engine/deposit.ts` | ENGINE_TOOLS + blender case | ✓ VERIFIED | ['brush','water','blender','lift'], blender = water-push only |
| `packages/efx-watercolor/src/playground/params.ts` / `mediums.ts` | blendStrength/dilution keys, defaults 50, /100 | ✓ VERIFIED | Keys, defaults and clamp01(num/100) mapping |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | blender visibility context | ✓ VERIFIED | blender rows fixed/blender, groups empty, blender arm in visibleAquarelleParamRows |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | blender UI rows | ✓ VERIFIED | Compact strip, Blend strength/Dilution, Grain off, Save hidden |
| `app/src/components/physic-paint/view/AquarelleToolRow.tsx` / `PhysicsPaintToolRail.tsx` | rail seat after Water | ✓ VERIFIED | Order + mixed-case "Blender", Blend glyph |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | toolOwnsSettings blender | ✓ VERIFIED | blender arm + isAquarelleParamRowVisible for blendStrength/dilution |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` / `RightPanelLightTab.tsx` | TipOffset / Replace hidden for blender | ✓ VERIFIED | Hidden under blender conditional |
| `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts` | 'm' → blender | ✓ VERIFIED | Key map updated |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | AQUARELLE_GLOBAL_KEYS 31 keys | ✓ VERIFIED | blendStrength + dilution in keys, defaults 50 |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | TOOL_NAMES slot 2 | ✓ VERIFIED | ['brush','water','blender','lift','watercolor'], blender:2 |
| `app/src-tauri/src/services/script_library.rs` | engine payload guard | ✓ VERIFIED | Line 2825 accepts brush\|watercolor\|water\|blender\|lift; 2 new tests |
| `app/src-tauri/src/commands/brush_responses.rs` | RESPONSE_TOOLS stays 3 | ✓ VERIFIED | `["brush","watercolor","water"]` |
| `app/src/stores/aquarelleBrushResponses.ts` | RESPONSE_TOOLS 3, refuses blender | ✓ VERIFIED | 3 entries; saveBrushResponse refuses blender |
| `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | new baseline, 8 rows | ✓ VERIFIED | blankInert, smearColour, movedRelief, coupled, tipFootprint, watercolorPush, replay pass; screen evidence digests; constants/thresholds; verdict MEDIUM-ENGINE CAPTURED |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | blender describe | ✓ VERIFIED | 6 tests |
| `packages/efx-watercolor/src/playground/blender.test.ts` | unit pins | ✓ VERIFIED | 35 tests across 6 describes |
| `.claude/skills/efx-studio-paint/SKILL.md` | Blender entry | ✓ VERIFIED | Blender tool entry present |

### Key Link Verification

`gsd-tools query verify.key-links` returned all links unverified because the PLAN's key_links are prose-shaped (multi-file "to", descriptive "from") — the heuristic could not parse them. Verified manually against the code.

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| Engine `case 'blender'` | `blenderLaw.ts` constants | direct import in Engine.ts | ✓ WIRED | Engine imports the law helpers/constants |
| `shaders.ts` BLENDER_FOOTPRINT prelude | `Engine.ts` blender program creation | template concatenation in program build | ✓ WIRED | Prelude included in the 5 blender shader builds |
| `blenderLaw.ts` | `blender.test.ts` | unit tests import the law | ✓ WIRED | 35 tests exercise weight/carry/wet/lag |
| App params `blendStrength`/`dilution` | Engine params via `toEngineParams` | params.ts mapping | ✓ WIRED | /100 clamp01 into engine param block |
| Tool selector (rail row) | Engine stroke tool `'blender'` | payload → engineAdapter → Engine stroke switch | ✓ WIRED | `toStudioStroke` → `engineAdapter` blender:'blender' → `case 'blender'` |
| Visibility matrix | TopBar / GlobalsPanel / RightPanel | `isAquarelleParamRowVisible` + `visibleAquarelleParamRows` | ✓ WIRED | Each UI surface reads the blender context |
| Codec `TOOL_NAMES` slot 2 | recorded stroke round-trip | `scriptTimelineCodec.ts` + tests | ✓ WIRED | blender stamped at 2, decode round-trip tested |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `Engine.ts` `case 'blender'` | snapshot colour/relief | `blenderSnap` RenderTarget read of ink.read + fixed | Yes — real GPU data | ✓ FLOWING |
| Engine blender dab | `blenderWeight` / `blenderCarry` / `blenderWet` | `blenderLaw.ts` functions of brush weight/params | Yes — computed from live dab inputs | ✓ FLOWING |
| `AquarelleGlobalsPanel.tsx` blendStrength/dilution sliders | record state keys | `aquarelleRecordState.ts` AQUARELLE_GLOBAL_KEYS | Yes — persisted keys wired to engine params | ✓ FLOWING |
| Probe `blender.json` rows | sums / centroids / digests | harness pixel measurement of real rendered RTs | Yes — measured in headless WebGL2 | ✓ FLOWING |
| Visibility rows | `visibleAquarelleParamRows('blender')` | `aquarelleParamVisibility.ts` | Yes — static matrix drives real UI | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Blender law unit pins | `pnpm --dir packages/efx-watercolor exec vitest run blender` | 35 passed | ✓ PASS |
| Visibility matrix pins | `pnpm --dir app exec vitest run aquarelleParamVisibility` | 36 passed | ✓ PASS |
| Probe harness blender describe | `pnpm --dir packages/efx-watercolor exec vitest run harness` (blender describe) | 6 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 files, 1864 passed, 8 skipped | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor exec tsc --noEmit` | exit 0 | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 | ✓ PASS |
| App full suite | `pnpm --dir app exec vitest run` | 524 passed, 2 skipped; 2 pre-existing unrelated failing files (9 tests: PhysicsPaintReferenceGhost, projectIoFailureDialog — last modified 2026-12-19, untouched by this quick) | ⚠️ pre-existing, not a gap |
| Cargo script_library | `cargo test --lib script_library` | 30 passed | ✓ PASS |
| Cargo brush_responses | `cargo test --lib brush_responses` | 29 passed | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| blender scene | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` | exit 0, 3958 ms; 7 non-screen rows pass (blankInert, smearColour, movedRelief, coupled, tipFootprint, watercolorPush, replay) | ✓ PASS |
| baseline compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` | "RESULT: PASS — all 12 fields equal" | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| hk-01 | plan 01 | Blender seat replaces Pen between Medium and Watercolor | ✓ SATISFIED | Rail/row order, pen removed from touched surfaces, vector pen untouched |
| hk-02 | plan 01 | Persistence guard accepts blender, refuses pen | ✓ SATISFIED | script_library.rs:2825 + 2 tests |
| hk-03 | plan 01 | Dab law: snapshot/attenuate/carry, coupled, dwell, blank inert, undo | ✓ SATISFIED | Engine.ts case 'blender' + blenderLaw.ts + blender.test.ts + probe rows |
| hk-04 | plan 01 | Brush-carried: tip sampler + footprint binding + brush characteristics | ✓ SATISFIED | BLENDER_FOOTPRINT prelude, bindBlenderFootprint, tipFootprint probe row |
| hk-05 | plan 01 | Watercolor mode push + mix | ✓ SATISFIED | brushGroupOf watercolor arm; watercolorPush probe row |
| hk-06 | plan 01 | Params blendStrength + dilution 0..100 default 50, never in presets | ✓ SATISFIED | params.ts/mediums.ts/recordState keys + defaults |
| hk-07 | plan 01 | Visibility blender context (top bar + Paint tab + Render tab Replace hidden) | ✓ SATISFIED | aquarelleParamVisibility.ts + TopBar/GlobalsPanel/RightPanel/LightTab; 36 tests |
| hk-08 | plan 01 | Parity: codec slot 2, replay, probe baselines unchanged | ✓ SATISFIED | TOOL_NAMES, replay row, baselines diff only adds blender.json |

### Anti-Patterns Found

Scanned all 71 changed implementation files (plus PLAN/SUMMARY) for TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER, disabled tests, and hardcoded-empty stubs.

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | none found | — | No debt markers, no disabled tests, no stub patterns |

Notes: `writeFileSync` in the probe harness is a synthetic compare fixture, not a circular baseline; no TODO/HACK/PLACEHOLDER comments in any touched file. Decision coverage gate: not applicable (no CONTEXT.md in phase dir).

### Test Quality Audit

- `blender.test.ts` (35), `aquarelleParamVisibility.test.ts` (36), harness blender describe (6), codec round-trip, Rust tests — all active and passing.
- No tests skipped/disabled in the linked test files.
- No circular baseline (the harness writes the candidate, `compare.mjs` compares against the committed baseline separately).

### Human Verification Required

The 12 SPEC acceptance rows are live-UAT and expected PENDING (artist live-UAT is human and not a gap for this automated verification):

1. **UAT 1 — Blender over a painted watercolor stroke** — the colour smears / mixes along the stroke like diluted water — no new pigment appears.
2. **UAT 2 — Blender over a Medium bump (relief > 0)** — the relief moves along the stroke — the bump smears, not erased.
3. **UAT 3 — Blender on a blank sheet** — inert — nothing appears.
4. **UAT 4 — Light / hard pressure** — the blender strength follows pressure (constant to calibrate).
5. **UAT 5 — Undo / redo, leave-reopen + forced re-render** — one undo restores colour + relief together; the bake matches the live view.
6. **UAT 6 — Another tool afterwards (Medium / Watercolor)** — unchanged laws — byte-identical draw.
7. **UAT 7 — Rail** — the tool sits between Medium and Watercolor, mixed-case label, own glyph.
8. **UAT 8 — Blender over a Medium impasto stroke** — colour and relief move together — the bump keeps its pigment; where only one exists, that field alone moves.
9. **UAT 9 — Blender with a tips-library texture tip** — the smear's footprint follows the tip mask — never a hard or soft round.
10. **UAT 10 — Blender light / hard pressure + size** — the footprint follows the brush characteristics (size + pressure size) like a brush stroke.
11. **UAT 11 — Blender over wet watercolor** — the standing water pushes with the stroke and the wet pigments mix like a diluted wash; a dry sheet stays dry.
12. **UAT 12 — Select the Blender** — top bar: Brush size, Blend strength, Dilution only; Paint tab: the blender rows only — Pigment, Brush response, Tip spacing mode hidden.

### Known Pre-existing Anomalies (not gaps)

- `packages/efx-watercolor/probe/medium-engine/baselines/red-over-blue-50` baseline is stale (red) from before this quick (noted in SUMMARY, not run/modified here).
- Two pre-existing unrelated app test files fail (PhysicsPaintReferenceGhost x8, projectIoFailureDialog x1; files untouched by this quick, last modified 2026-12-19).

### Gaps Summary

No gaps. All 9 must-have truths, all artifacts (levels 1-4), all 7 key links, all 8 requirements (hk-01..hk-08) are verified against the codebase. The only outstanding items are the 12 live-UAT rows, which are human verification and expected PENDING. Status is `human_needed` solely because those 12 rows exist.

---

_Verified: 2026-12-25T14:49:49Z_
_Verifier: Claude (gsd-verifier)_
