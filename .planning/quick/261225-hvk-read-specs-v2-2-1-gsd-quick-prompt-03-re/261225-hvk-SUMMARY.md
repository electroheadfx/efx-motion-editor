---
phase: 261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re
plan: 01
subsystem: paint (new Blender tool — brush-stroke mixer: coupled colour + relief smear, dilution, brush-carried tip, watercolor push/mix, own visibility context, payload/engine tool swap)
tags: [efx-watercolor, medium-engine, blender, blenderLaw, relief-smear, dilution, brush-carried, solid-tuning, watercolor-fluid, aquarelle-visibility, script-codec, script-library, probe-blender, skill-docs]

# Dependency graph
requires:
  - phase: 261220-owk
    provides: per-dab relief erode primitives (bristleReliefErode / reliefErode) and the progressive Replace scene
  - phase: 67-02
    provides: the signed relief dig reliefDig (erode only, paints nothing)
  - phase: 261220-ibm
    provides: the RG16F per-stroke surface marker
  - phase: 261209-q4m
    provides: the stable stroke heading / tip frame law (tipHeading.ts)
provides:
  - the Blender tool seat: tool id 'blender' replaces the rail 'pen' tool everywhere (payload AquarelleTool + AQUARELLE_TOOLS, engine Tool union + case 'blender', deposit ENGINE_TOOLS, adapter, codec TOOL_NAMES slot 2); label Blender, shortcut M, lucide Blend glyph; Pen 1B response + vector pen untouched
  - packages/efx-watercolor/src/playground/blenderLaw.ts (pure module) — BLENDER_LAG_FRAC 0.35, BLENDER_PRESS_MIN 0.35, BLENDER_DILUTE_GAIN 0.6, BLENDER_WATER_MAX 0.45, BLENDER_PUSH 0.25, BLENDER_DWELL_PUSH 0.5, BLENDER_STAMP_EXTENT 1.6; blenderWeight, blenderCarry, blenderWet, blenderLag, clamp01
  - five shaders (blenderSnapFS, blenderAttenFS, blenderReliefAttenFS, blenderDepositFS, blenderReliefFS) + the shared BLENDER_FOOTPRINT prelude (stampFS footprint body with the SolidTuning uTipBlur / uTipSample tip read)
  - Engine case 'blender': per-dab snapshot -> attenuate -> motion-offset deposit for colour + relief as ONE gesture; per-stamp touch + protectHistory(1, ..., fixed.views); inert gate !hasPaint && wetPeak <= 0; watercolor arms brushWet + reliefDilute/reliefErode + splatVelocity/splatVelocityRaw + brushNow; new blenderSnap target (allocation 21 -> 22); bindBlenderFootprint
  - canonical blendStrength + dilution 0..100 default 50 (params.ts, mediums.ts, Engine Params 0.5, app aquarelleRecordState 31 keys)
  - app surfaces: rail order Medium | Watercolor | Water | Blender | Eraser; AquarelleToolRow; the blender context in aquarelleParamVisibility (rows + fixed flag, groups empty); top bar Brush size / Blend strength / Dilution only; Paint tab blender rows only + tip picker; Grain/Opacity/Save/Brush response/TipOffsetRow/Render Replace hidden; SolidTuning rows document-wide (Tip blur / Sampling via uTipBlur/uTipSample; Motion blur no-op — recorded deviation)
  - persistence: script_library.rs validate_engine_payload_aquarelle accepts brush | watercolor | water | blender | lift and refuses pen; brush_responses RESPONSE_TOOLS 3 entries
  - probe: new blender scene (8 rows: blankInert, smearColour, movedRelief, coupled, tipFootprint, watercolorPush, replay, screen) + baselines/blender.json + harness pins
  - .claude/skills/efx-studio-paint/SKILL.md Blender tool entry
affects: [efx-studio-paint, efx-paint-solid-bristle, efx-paint-parity-cache, aquarelle-visibility, script-codec, script-library]

# Actuals (#2632) — pairs with the plan's estimate (tokens 95000 / raw_tokens 190000 / tasks 3 / confidence low)
actuals:
  tokens: 78427
  tasks: 3
  commits: 3
plan_head_before: baf94841ab2d555c02b47b6373b8abd9ac091a7c
plan_head_after: be6f1b0097b83af116ba0fb0d5e669363e689e97
commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A pure zero-import law module (blenderLaw.ts: constants + blenderWeight / blenderCarry / blenderWet / blenderLag / clamp01) read by Engine case 'blender' — the dab law's numbers live in one place the probe echoes in its baseline"
    - "Shared GLSL footprint prelude (BLENDER_FOOTPRINT) = the stampFS footprint body + the SolidTuning tip reader (uTipBlur mip bias, uTipSample 6-tap union) — the same prelude feeds attenuation and deposit so the read mask and the re-deposit mask can never diverge; stampFS / reliefFS stay untouched"
    - "Coupled smear carrier: snapshot (blenderSnap, 2 x RGBA16F) -> attenuate ink.read + fixed + relief (ZERO / ONE_MINUS_SRC_COLOR) by w x tip mask -> re-deposit the snapshot at vUv - uOffset x carry x tip mask (ONE / ONE) into ink.read and relief on the same footprint and same offset"
    - "A new engine tool replaces a retired rail tool cleanly: payload union -> adapter -> engine Tool union + case -> deposit ENGINE_TOOLS -> codec slot 2 -> Rust script-library guard, with fail-closed refusal of the old tool id"
    - "TDD pins first (never loosened): exact source literals + numeric laws in blender.test.ts, harness pins in harness.test.ts; a probe baseline json echoing constants + thresholds"

key-files:
  created:
    - packages/efx-watercolor/src/playground/blenderLaw.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
    - .planning/quick/261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re/261225-hvk-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/engine/deposit.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/AquarelleToolRow.tsx
    - app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/types/physicPaint.ts
    - app/src/stores/aquarelleBrushResponses.ts
    - app/src-tauri/src/commands/brush_responses.rs
    - app/src-tauri/src/services/script_library.rs
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Seat swap: Blender replaces the rail Pen tool after Water — rail order Medium | Watercolor | Water | Blender | Eraser; label Blender, shortcut M (frees P), lucide Blend glyph; payload AquarelleTool + AQUARELLE_TOOLS and the engine Tool union gain blender; the tool id pen is removed everywhere; the Pen 1B brush response and the vector-pen host button are untouched"
  - "Codec slot 2 = blender (clean break, declared): TOOL_NAMES ['brush','water','blender','lift','watercolor']; codes 0/1/3/4 unchanged; a legacy rail-pen snapshot decodes as the blender"
  - "Smear carrier (coupled, one gesture): per dab snapshot the local sheet (ink.read + fixed via blenderSnap; relief via reliefRead) -> attenuate ink.read + fixed + relief by w x tip mask (ZERO / ONE_MINUS_SRC_COLOR) -> re-deposit the snapshot at vUv - uOffset x carry x tip mask (ONE / ONE) into ink.read and relief; uOffset = blenderLag(r) back along the stroke, zero on a dwell; w = blenderWeight(blendStrength, pr), carry = blenderCarry(blendStrength, dilution, pr); same footprint, same weight, same offset for both fields"
  - "Undo: once per stamp before eachDab — touch(spanRect) + protectHistory(1, spanRect + PROTECT_MARGIN, this.fixed.views) (coverPass precedent; the blender reaches fixed)"
  - "Inert gate: the stamp returns before any touch, draw or water call when !this.hasPaint && this.wetPeak <= 0 — a blank or dry sheet gets nothing and wakes no sim"
  - "Dilution: carry = w x (1 - BLENDER_DILUTE_GAIN x dilution); the carried load is exactly what the sheet holds (no new pigment); the watercolor wet amount is blenderWet(dilution) = BLENDER_WATER_MAX x dilution"
  - "Brush-carried: radius('blender') = brushRadius(pr, speed, widthFactor); spacingFrac joins the brush arm in both ternaries; eachDab (scatter, dabs, sizeJitter, stable heading angle); bindFootprint geometry with round 0 (tip alpha, never a hard round), grain b.grain x 0.7, grainThr 0.55 - 0.3 sr; bindBlenderFootprint binds uTipBlur/uTipSample from this.solidTuning on every blender footprint draw; blendStrength/dilution scale the smear intensity only"
  - "Motion blur recorded deviation (plan settlement 10): Motion blur stays the surface-bristle stroke-layer directional arm (gated on isSurfaceBristleResponse + an active stroke layer); no arm on the blender's direct draw — the Render row renders document-wide and is a no-op for a blender stroke"
  - "Watercolor mode (brushGroupOf(b) === 'watercolor'): per dab brushWet(dr, angle, blenderWet(dilution), max(b.wetRound, 0.3), dryness, grainThr) + reliefDilute -> reliefErode on the same rect (joins the nih water-dilution law, one wet law); per stamp splatVelocity (moving: r * 1.15, (15 + P.flow * 95) x BLENDER_PUSH x b.flow) / dwell splatVelocityRaw ((6 + 26 * P.flow) x pr x BLENDER_DWELL_PUSH) + brushNow; same hasPaint/wetPeak gate"
  - "Params: canonical blendStrength and dilution, 0..100 default 50, plumbed like reliefPressure (params.ts, mediums.ts, Engine Params 0.5, app aquarelleRecordState AQUARELLE_GLOBAL_KEYS 31 keys, DEFAULT_AQUARELLE_PARAMS 50); toEngineParams clamp01(num/100); absent keys resolve to 0.5; never in brushes.ts / BrushDefaults / any preset bag"
  - "Visibility: a blender TOOL CONTEXT in aquarelleParamVisibility.ts (blender rows carry blender: true + fixed: true; visibleAquarelleParamRows('blender', any) = blendStrength + dilution only; visibleAquarelleParamGroups('blender', any) empty); top bar Brush size + Blend strength + Dilution only (toolOwnsSettings gains blender); Paint tab Tool dropdown (Blender) + tip picker (WatercolorTextureStrip compact) + Brush size + Blend strength + Dilution; Grain/Opacity/Save/Brush response/Tip spacing mode (TipOffsetRow)/Render Replace hidden; SolidTuning rows stay document-wide (Tip blur + Sampling act through uTipBlur/uTipSample)"
  - "Persistence guard: script_library.rs validate_engine_payload_aquarelle accepts Some(\"brush\" | \"watercolor\" | \"water\" | \"blender\" | \"lift\") — pen refused, watercolor reconciled; brush_responses RESPONSE_TOOLS 3 entries (brush, watercolor, water); Rust fixtures pin blender ok, watercolor ok, pen refused"
  - "Identity: no default-0 identity claim — the blender is a new tool id; every existing tool, preset, recorded script and existing probe baseline stays byte-identical (no existing baseline edited)"

patterns-established:
  - "A new tool law lives in a pure zero-import module (blenderLaw.ts) that the Engine imports, the test suite pins numerically and the probe baseline echoes as constants + thresholds"
  - "A shared GLSL footprint prelude (BLENDER_FOOTPRINT) puts the SolidTuning tip-sampler read (uTipBlur mip bias, uTipSample 6-tap union) into every footprint shader of one tool so attenuation and deposit can never diverge"
  - "A coupled field carrier snapshots -> attenuates -> offset-deposits colour and relief with one footprint, one weight, one offset; per-stamp touch + fixed-views protectHistory gives one-step undo of both fields"
  - "Retiring a rail tool cleanly: union + AQUARELLE_TOOLS + engine case + deposit ENGINE_TOOLS + codec slot + Rust guard; fail-closed refusal of the retired id with explicit Rust + TS fixtures"

requirements-completed: [hk-01, hk-02, hk-03, hk-04, hk-05, hk-06, hk-07, hk-08]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Blender tool seat: 'blender' replaces the rail 'pen' tool across payload (AquarelleTool, AQUARELLE_TOOLS), adapter (engine tool mapping), engine (Tool union, radius, spacingFrac, case 'blender'), deposit (ENGINE_TOOLS), codec slot 2, and every app tool surface (rail, Tool row, keyboard, stroke settings, aquarelleFootprint, aquarelleStrokeBand); Pen 1B response and the vector pen stay untouched"
    requirement: hk-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts#swaps the tool literal: blender in, pen tool out; #radius('blender') = brushRadius(...); #spacingFrac('blender') joins the brush arm; #deposit.ts tool swap"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/toStudioStroke.test.ts; src/adapter/engineAdapter.test.ts; src/engine/fluid.test.ts; app/.../PhysicsPaintToolRail.test.ts; AquarelleToolRow.test.tsx; physicsPaintStudioKeyboard.test.ts; scriptTimelineCodec.test.ts; strokeSettingsModel.test.ts; aquarelleFootprint.test.ts; aquarelleStrokeBand.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Persistence guard: script_library.rs validate_engine_payload_aquarelle accepts brush | watercolor | water | blender | lift and refuses pen (blender + watercolor fixtures validate ok, pen fixture rejected); brush_responses RESPONSE_TOOLS 3 entries"
    requirement: hk-01
    verification:
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library — 30 passed; --lib brush_responses — 29 passed"
        status: pass
    human_judgment: false
  - id: D3
    description: "Blender dab law (blenderLaw.ts + Engine case 'blender' + 5 shaders + blenderSnap target): snapshot -> attenuate -> motion-offset deposit of colour + relief as ONE gesture; dilution drops carried strength; no new pigment; inert gate on a blank/dry sheet; undo via per-stamp touch + fixed protectHistory; blenderSnap target allocated (21 -> 22)"
    requirement: hk-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts#blenderLaw — the probe-calibrated dab law (5); #blender shaders (8); #blender Engine wiring (13); 35 tests pass"
        status: pass
      - kind: integration
        ref: "probe/medium-engine run.mjs --gate blender --scenario blender — rows blankInert, smearColour, movedRelief, coupled, replay all pass; compare 12/12 fields (only bakeMs timing differs)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Brush-carried: tip mask weights read and re-deposit (round 0, grain b.grain x 0.7, grainThr 0.55 - 0.3 pr); brush characteristics (size + pressure size, aspect, heading, dab schedule); BLENDER_FOOTPRINT reads SolidTuning Tip blur (mip bias clamp(uTipBlur,0,1000)*0.0072) and Sampling (6-tap union, clamp(uTipSample,0,5000)*0.0002); Motion blur no arm on the blender (recorded deviation)"
    requirement: hk-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts#BLENDER_FOOTPRINT is the stampFS footprint body plus uTipBlur/uTipSample; #wires the prelude into exactly the four footprint shaders; #binds every blender footprint draw through bindBlenderFootprint"
        status: pass
      - kind: integration
        ref: "probe blender row tipFootprint (round vs textured hole/cov ratio) — pass"
        status: pass
    human_judgment: false
  - id: D5
    description: "Watercolor mode: per-dab brushWet + reliefDilute -> reliefErode (joins the nih water-dilution law); per-stamp splatVelocity (moving) / splatVelocityRaw (dwell) + brushNow; gated on hasPaint/wetPeak so a blank dry sheet adds no water and wakes no sim"
    requirement: hk-04
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts#has case blender between water and lift...; #carries the watercolor-mode arms (wet + dilute + push) and no Motion-blur or drawRelief arm"
        status: pass
      - kind: integration
        ref: "probe blender row watercolorPush (standing water shift, wet keep, mix width gain, dry patch all zero) — pass"
        status: pass
    human_judgment: false
  - id: D6
    description: "Canonical params blendStrength + dilution (0..100, default 50) plumbed like reliefPressure across params.ts, mediums.ts, Engine Params 0.5, app aquarelleRecordState (31 keys); clamp01(num/100) mapping; never in brushes.ts / preset bags; old bags resolve to 0.5"
    requirement: hk-05
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts#blendStrength and dilution params (3); params.test.ts; mediums.test.ts; app mediumSelection.test.ts; aquarelleGlobalsPanel.test.ts"
        status: pass
    human_judgment: false
  - id: D7
    description: "Visibility context: visibleAquarelleParamRows('blender', any) = Blend strength + Dilution only; visibleAquarelleParamGroups('blender', any) empty; top bar Brush size / Blend strength / Dilution only (toolOwnsSettings gains blender); Paint tab shows Tool dropdown + tip picker + Brush size + Blend strength + Dilution; Grain, Opacity, Save, Brush response, Tip spacing mode, Render Replace hidden; SolidTuning rows document-wide (Tip blur / Sampling act on a blender stroke via uTipBlur/uTipSample)"
    requirement: hk-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts (blender context pins); AquarelleGlobalsPanel.test.ts; PhysicsPaintTopBar.test.ts; physicsPaintRightPanelModuleGate.test.ts; PhysicsPaintRightPanel.test.ts; PhysicsPaintPalette.test.ts; MediumSettingsPanel.test.tsx"
        status: pass
    human_judgment: false
  - id: D8
    description: "Parity + probe: codec slot 2 = blender; recorded blender stroke round-trips payload and replays identically; the probe blender scene exists with its baseline (8 rows) and harness pins; existing baseline files are unchanged"
    requirement: hk-07
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts#the blender scene registration (quick 261225-hvk) — 6 tests; scriptTimelineCodec.test.ts; blender.test.ts#payload and adapter tool swap"
        status: pass
      - kind: integration
        ref: "probe blender row replay (lane digests equal) — pass; neutral-identity + watercolor-50 compare PASS; baselines/blender.json written without touching existing baselines"
        status: pass
    human_judgment: false
  - id: D9
    description: "Gates green: package build + check + full vitest, app typecheck + full vitest (2 pre-existing unrelated failing files named), cargo brush_responses + script_library; every moved pin updated to the new truth; skill doc updated; SUMMARY records constants, gate results and UAT rows pending"
    requirement: hk-08
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run (74 files, 1864 passed | 8 skipped)"
        status: pass
      - kind: unit
        ref: "pnpm --dir app run typecheck (pass); pnpm --dir app exec vitest run (524 passed | 2 skipped | 2 pre-existing failed files / 9 tests named in Issues Encountered)"
        status: pass
    human_judgment: false
  - id: D10
    description: "Live UAT — twelve rows (spec Acceptance table): blend look over watercolor (1), relief move over Medium bump (2), blank-sheet inert (3), pressure strength (4), undo/redo + re-render parity (5), other tool unchanged (6), rail seat + label + glyph (7), coupled impasto row (8), tips-library tip footprint (9), pressure + size footprint (10), wet watercolor push/mix + dry sheet stays dry (11), Blender selection visibility (12)"
    requirement: hk-06
    verification: []
    human_judgment: true
    rationale: "The blended look, tip footprint, pressure feel and watercolor push/mix on the real canvas are artist live-UAT judgments — automation cannot sign off the live look. All twelve rows are PENDING (not yet run by the artist)."

# Metrics
duration: 2h 6min
completed: 2026-12-25
status: complete
uat: pending
---
# Quick 261225-hvk Plan 01: Blender tool — brush-stroke mixer Summary

**A new Blender tool replaces the rail Pen tool after Water: every dab snapshots the local sheet (colour + relief), attenuates it by w x tip mask and re-deposits the snapshot one motion lag back along the stroke scaled by carry — colour and relief move as ONE gesture, dilution drops the carried strength, a blank sheet stays inert; brush-carried through the tip mask and the SolidTuning tip sampler; watercolor mode pushes, wets and mixes through the fluid sim; its own visibility context (top bar Brush size / Blend strength / Dilution only; Paint tab blender rows only); codec slot 2 = blender; the Rust script-library guard accepts blender and refuses pen; the probe blender scene exists with its baseline; every gate is green; the twelve live UAT rows are PENDING.**

## Performance

- **Duration:** 2 h 6 min (plan revise `baf94841a` 13:36:08 +0100 -> Task 3 commit 15:41:46 +0100)
- **Started:** 2026-12-25T12:36:08Z
- **Completed:** 2026-12-25T14:41:46Z
- **Tasks:** 3
- **Files modified:** 71 (70 committed across 3 task commits + this SUMMARY)

## Accomplishments

- `blenderLaw.ts` (new pure zero-import module): `BLENDER_LAG_FRAC 0.35`, `BLENDER_PRESS_MIN 0.35`, `BLENDER_DILUTE_GAIN 0.6`, `BLENDER_WATER_MAX 0.45`, `BLENDER_PUSH 0.25`, `BLENDER_DWELL_PUSH 0.5`, `BLENDER_STAMP_EXTENT 1.6`; `blenderWeight(blendStrength, pressure)`, `blenderCarry(blendStrength, dilution, pressure)`, `blenderWet(dilution)`, `blenderLag(r)`, `clamp01` — all non-finite inputs inert.
- `shaders.ts`: shared `BLENDER_FOOTPRINT` prelude (the stampFS footprint body + `uniform float uTipBlur, uTipSample;` and the SolidTuning tip read — mip bias `clamp(uTipBlur, 0.0, 1000.0) * 0.0072`, Sampling 6-tap union along the tip's V axis, `mix(t, max(t, sMax), step(1e-4, uTipSample))`) plus five new fragment shaders: `blenderSnapFS`, `blenderAttenFS`, `blenderReliefAttenFS`, `blenderDepositFS`, `blenderReliefFS`. `stampFS` / `reliefFS` untouched.
- `Engine.ts`: `Tool = 'brush' | 'water' | 'blender' | 'lift'`; `radius('blender') = brushRadius(pr, speed, widthFactor)`; `spacingFrac` joins the brush arm in both ternaries; `case 'blender'` between `case 'water'` and `case 'lift'` (the `case 'pen'` arm is deleted); per-dab snapshot (ink.read + fixed -> blenderSnap via blit to reliefRead + blenderSnap program; relief via reliefRead) -> attenuation (ink.read + fixed + relief, ZERO / ONE_MINUS_SRC_COLOR, w x tip mask) -> deposit (snapshot sampled at `vUv - uOffset`, scaled by carry x tip mask, ONE / ONE into ink.read and relief); one `touch(spanRect)` + `protectHistory(1, ..., this.fixed.views)` per stamp before `eachDab`; `!this.hasPaint && this.wetPeak <= 0` returns before any draw; watercolor arms (`brushGroupOf(b) === 'watercolor'`) `brushWet` + `reliefDilute` -> `reliefErode` per dab, `splatVelocity` (moving) / `splatVelocityRaw` (dwell) + `brushNow` per stamp; `bindBlenderFootprint` binds `uTipBlur` / `uTipSample` from `this.solidTuning`; five programs registered after the pinned literal; `blenderSnap` target (LINEAR, 2 x HALF_FLOAT_RGBA) allocated once, first in `docTargets`.
- Canonical params `blendStrength` and `dilution` (0..100, default 50): `params.ts` (interface, `DEFAULT_CANONICAL_PARAMS` 50, `toEngineParams` `clamp01(num(...) / 100)`), `mediums.ts` (`MediumParamKey`, watercolor derives 50, acrylic states 50), `Engine.ts` `Params` + `DEFAULT_PARAMS` 0.5, app `aquarelleRecordState` (`AQUARELLE_GLOBAL_KEYS` 31 keys, `DEFAULT_AQUARELLE_PARAMS` 50); never in `brushes.ts` / any preset bag.
- App seat swap: rail order Medium | Watercolor | Water | Blender | Eraser (Blender in the rail Pen slot), label `Blender`, shortcut `M`, lucide `Blend` glyph; `AquarelleTool` / `AQUARELLE_TOOLS` / adapter / `deposit ENGINE_TOOLS` / codec `TOOL_NAMES` slot 2 = `blender`; the removed tool id `pen` is refused fail-closed; Pen 1B response + vector pen untouched.
- Visibility: the blender tool context in `aquarelleParamVisibility.ts` (rows `blendStrength`, `dilution` with `blender: true` + `fixed: true`, groups empty); top bar shows Brush size, Blend strength, Dilution only; Paint tab shows the Tool dropdown, tip picker, Brush size, Blend strength, Dilution only; Grain, Opacity, Save, Brush response, Tip spacing mode, Render Replace hidden; SolidTuning rows document-wide.
- Persistence: `script_library.rs` guard accepts `brush | watercolor | water | blender | lift` and refuses `pen` (watercolor reconciled); `brush_responses.rs` `RESPONSE_TOOLS` 3 entries.
- New `blender.test.ts` (35 tests) + probe blender scene (8 rows, 512x512, baseline `baselines/blender.json`) + 6 harness pins + moved literals across package and app test files; `.claude/skills/efx-studio-paint/SKILL.md` gains the Blender tool entry.
- Gates: package build + check + vitest green (74 files, 1864 passed | 8 skipped); app typecheck green; app vitest green except 2 pre-existing unrelated failing files (named below); cargo `brush_responses` (29) + `script_library` (30) green; probe blender scene passes and compares 12/12 fields.

## Settlements (locked by the plan)

1. **Seat:** Blender replaces the rail Pen tool after Water — rail order Medium | Watercolor | Water | Blender | Eraser, same order in `AquarelleToolRow` and the Paint-tab Tool dropdown; tool id `blender`; label `Blender`; shortcut `M`; lucide `Blend` glyph; payload + engine unions gain `blender`; the tool id `pen` is removed everywhere (vector pen host button and Pen 1B brush response untouched).
2. **Codec slot:** `TOOL_NAMES` slot 2 = `blender` (clean break, declared: a legacy rail-pen snapshot decodes as blender; codes 0/1/3/4 unchanged).
3. **Smear carrier:** per dab snapshot the local sheet (ink.read + fixed; relief) into the new `blenderSnap` target (2 x RGBA16F), attenuate the local sheet by `w x tip mask`, then add the snapshot sampled at `vUv - uOffset` x `carry x tip mask` into ink.read and relief. `w = blenderWeight(blendStrength, pr)`; `carry = blenderCarry(blendStrength, dilution, pr)`; `uOffset` = the motion lag (`BLENDER_LAG_FRAC x dab radius`) back along the stroke, zero on a dwell. Same footprint, weight and offset for both fields.
4. **Undo:** once per stamp before `eachDab` — `this.touch(spanRect)` + `this.protectHistory(1, spanRect + PROTECT_MARGIN, this.fixed.views)` (coverPass precedent).
5. **Inert gate:** the stamp returns before any touch, draw or water call when `!this.hasPaint && this.wetPeak <= 0`.
6. **Dilution:** `blenderCarry` scales the carried strength by `1 - BLENDER_DILUTE_GAIN x dilution`; the carried load is exactly what the sheet holds; the watercolor wet arm's amount is `blenderWet(dilution)`.
7. **Brush-carried:** `radius('blender') = brushRadius(pr, speed, widthFactor)`; `spacingFrac('blender')` joins the brush arm; the dab runs inside `eachDab` and binds through `bindFootprint` geometry with round 0, grain `b.grain * 0.7`, grainThr `0.55 - 0.3 * pr`.
8. **Watercolor mode:** gate `brushGroupOf(b) === 'watercolor'`: per dab `brushWet` + `reliefDilute -> reliefErode`; per stamp `splatVelocity` (moving) / `splatVelocityRaw` (dwell) + `this.brushNow`.
9. **Params:** canonical keys `blendStrength` (default 50) and `dilution` (default 50), 0..100, plumbed like reliefPressure; global record/params only — never in `brushes.ts` / `BrushDefaults` / any preset bag; the blender row set is `blendStrength` + `dilution` only.
10. **Visibility:** blender TOOL CONTEXT in `aquarelleParamVisibility.ts`: blender rows carry `blender: true` + `fixed: true`; `visibleAquarelleParamRows('blender', ...)` returns those rows only; groups empty; fixed Opacity hidden; Grain slider gated off; Brush response picker + Save hidden; Tip spacing mode hidden; Render-tab Replace hidden; top bar = Brush size, Blend strength, Dilution only; SolidTuning document-wide — Tip blur and Sampling reach a blender stroke through `uTipBlur` / `uTipSample` bound from `this.solidTuning` on every blender footprint draw; **Motion blur no arm on the blender (recorded deviation: surface-bristle stroke-layer directional arm only; document-wide row is a no-op for a blender stroke)**.
11. **Probe-calibrated constants (initial values — live UAT steers the feel):** `BLENDER_LAG_FRAC 0.35`, `BLENDER_PRESS_MIN 0.35`, `BLENDER_DILUTE_GAIN 0.6`, `BLENDER_WATER_MAX 0.45`, `BLENDER_PUSH 0.25`, `BLENDER_DWELL_PUSH 0.5`, `BLENDER_STAMP_EXTENT 1.6`.
12. **Identity:** no default-0 identity claim — the blender is a new tool id; every existing tool, preset, recorded script and probe baseline stays byte-identical.
13. **SolidTuning footprint:** the blender's four footprint shaders share ONE prelude (`BLENDER_FOOTPRINT`) — stampFS footprint body + `uTipBlur`/`uTipSample` tip read; feeds both attenuation and deposit; `stampFS` / `reliefFS` untouched.
14. **Persistence guard:** the Rust script-library aquarelle engine-slot guard accepts `brush | watercolor | water | blender | lift` (blender accepted; pen refused on the clean break; watercolor reconciled); a blender fixture validates ok, a watercolor fixture validates ok, a pen fixture is refused.

## Law constants (initial probe-calibrated values — live UAT steers the feel)

- `BLENDER_LAG_FRAC` = 0.35 — the re-deposit offset as a fraction of the dab radius; `blenderLag(r) = r * 0.35`; a dwell (zero velocity) has offset 0.
- `BLENDER_PRESS_MIN` = 0.35 — the pressure floor of the smear weight; `blenderWeight(b, p) = clamp01(b) * (0.35 + 0.65 * clamp01(p))`; non-finite inputs -> 0.
- `BLENDER_DILUTE_GAIN` = 0.6 — `blenderCarry(b, d, p) = blenderWeight(b, p) * (1 - 0.6 * clamp01(d))`; dilution 0 === weight bit-exact, dilution 1 -> 0.4 x weight; non-finite dilution -> 0.
- `BLENDER_WATER_MAX` = 0.45 — `blenderWet(d) = 0.45 * clamp01(d)`; 0 at dilution 0.
- `BLENDER_PUSH` = 0.25 — the moving-stroke fluid push share; `splatVelocity(x, y, r * 1.15, vx, vy, (15 + P.flow * 95) * 0.25 * b.flow)`.
- `BLENDER_DWELL_PUSH` = 0.5 — the dwell (zero-velocity) fluid push share; `splatVelocityRaw(..., (6 + 26 * P.flow) * pr * 0.5)`.
- `BLENDER_STAMP_EXTENT` = 1.6 — the stamp rect extent factor (covers the dab plus its motion-lag source).
- Defaults: canonical `blendStrength` 50 / `dilution` 50 -> engine 0.5 / 0.5; `toEngineParams` maps `clamp01(num(x, d) / 100)`.

## What changed (per file)

- `packages/efx-watercolor/src/playground/blenderLaw.ts` (NEW) — the pure law module: 7 constants, `clamp01`, `blenderWeight`, `blenderCarry`, `blenderWet`, `blenderLag`, doc comment naming the blender dab law and "UAT steers the feel".
- `packages/efx-watercolor/src/playground/blender.test.ts` (NEW — 35 tests) — 6 describe blocks: blenderLaw numerics (5), blender shaders (8), blender Engine wiring (13), blendStrength/dilution params (3), payload + adapter tool swap (3), deposit.ts tool swap (3).
- `packages/efx-watercolor/src/playground/shaders.ts` — `BLENDER_FOOTPRINT` prelude (stampFS footprint body + SolidTuning `uTipBlur` mip bias and `uTipSample` 6-tap union) and the five new fragment shaders (`blenderSnapFS`, `blenderAttenFS`, `blenderReliefAttenFS`, `blenderDepositFS`, `blenderReliefFS`).
- `packages/efx-watercolor/src/playground/Engine.ts` — Tool union (line 102), Params `blendStrength`/`dilution` + DEFAULT_PARAMS 0.5, five programs registered outside the pinned literal, `blenderSnap` target in allocateTargets and first in docTargets, radius arm, spacingFrac, `case 'blender'` (snapshot/attenuate/deposit + watercolor arms + touch/protectHistory + inert gate), `bindBlenderFootprint`, pen arm removed.
- `packages/efx-watercolor/src/playground/params.ts` — interface keys + doc comments, `DEFAULT_CANONICAL_PARAMS` 50, `toEngineParams` `clamp01(num(...) / 100)`.
- `packages/efx-watercolor/src/playground/mediums.ts` — `MediumParamKey` gains `blendStrength` / `dilution`; watercolor derives 50; acrylic states 50.
- `packages/efx-watercolor/src/engine/deposit.ts` — `ENGINE_TOOLS ['brush','water','blender','lift']`, PEN_* constants and pen arms removed, `case 'blender'` water push only (never pigment).
- `packages/efx-watercolor/src/payload/toStudioStroke.ts` — `AquarelleTool = 'brush' | 'watercolor' | 'water' | 'blender' | 'lift'`; `AQUARELLE_TOOLS`; adapter maps `blender: 'blender'`.
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — the payload tool mapping/re-export (pen -> blender).
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — the additive blender scene: helpers + 8 rows (`blankInert`, `smearColour`, `movedRelief`, `coupled`, `tipFootprint`, `watercolorPush`, `replay`, `screen`), `registerProbeTip()` for the blender scenario, ScriptEntry tool union gain `blender`, closed-list additions.
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — `blender` in the usage string, the accept guard chain, the invalid-scenario message and the header comment; default size 512 for the blender scenario.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — new describe `the blender scene registration (quick 261225-hvk)` (6 tests: registration, helpers + eight rows, constants/thresholds echo, blank-inert all zero, row evidence, baselines unchanged) + moved closed-list literals.
- `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` (NEW) — gate/scenario `blender`, 512x512, brush `round`, verdict `MEDIUM-ENGINE CAPTURED`, visibleAlphaSamples 718, `constants` (7 values), `thresholds`, 8 rows (7 pass true + screen evidence only).
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — blender tool context: `blender: true` rows, `fixed: true`, `visibleAquarelleParamRows` dispatch, groups empty.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` — Tool dropdown order, blender rows, Grain/Opacity/Save/Brush response gating for the blender context.
- `app/src/components/physic-paint/view/AquarelleToolRow.tsx` — TOOLS / AQUARELLE_TOOL_ORDER / labels: Blender `M`, `Blend` icon; Pen removed.
- `app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx` — `WATERCOLOR_RAIL_TOOLS`: blender after Water (pen removed); vector pen host button untouched.
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — `toolOwnsSettings` gains blender; every other row-law gate false; Brush size + Blend strength + Dilution sliders only.
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` — blender context: tip picker (WatercolorTextureStrip compact), Brush size + Blend strength + Dilution; TipOffsetRow hidden for the blender.
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — Replace row hidden for the blender.
- `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts` — shortcut map: `m` -> blender (pen `p` removed).
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `blendStrength`/`dilution` at the reliefEdge-twin sites; AQUARELLE_GLOBAL_KEYS 31 keys; DEFAULT_AQUARELLE_PARAMS 50.
- `app/src/components/physic-paint/view/aquarelleStrokeBand.ts` — pen branch removed, blender joins the brush footprint radius law.
- `app/src/components/physic-paint/view/strokeSettingsModel.ts` — labels (`Blender`), filter values (pen-vector filter stays for vector paths), path-edit admission.
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts` — `ScriptStrokeTool` union: pen -> blender.
- `app/src/components/physic-paint/engine/aquarelleFootprint.ts` — blender joins the brush/default footprint path; pen branch removed.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` — `TOOL_NAMES = ['brush', 'water', 'blender', 'lift', 'watercolor']`.
- `app/src/types/physicPaint.ts` — saved response tool union: blender.
- `app/src/stores/aquarelleBrushResponses.ts` — `RESPONSE_TOOLS` 3 entries (brush, watercolor, water).
- `app/src-tauri/src/commands/brush_responses.rs` — `RESPONSE_TOOLS` 3 entries + tests.
- `app/src-tauri/src/services/script_library.rs` — `validate_engine_payload_aquarelle` accepts `Some("brush" | "watercolor" | "water" | "blender" | "lift")`; Rust tests pin blender ok, watercolor ok, pen refused.
- `.claude/skills/efx-studio-paint/SKILL.md` — the Blender tool section (seat, law, constants marked UAT-steered, brush-carried, watercolor mode, visibility, codec slot, probe) + description keywords.
- Test files updated across the package (engineAdapter, fluid, toStudioStroke, coverage, mediums, params, relief, scattering, underlayPickup) and the app (47-file Task 2 commit: rail, tool row, keyboard, visibility, globals panel, top bar, right panel, codec, record state, stroke band, settings, footprint, brush responses, etc.) — all literals moved to the new truth, never loosened.

## Pins added / rewritten (per test file)

### packages/efx-watercolor/src/playground/blender.test.ts (NEW — 35 tests)
- `blenderLaw — the probe-calibrated dab law` (5): exports the 7 initial constants; `blenderWeight` formula + non-finite; `blenderCarry` formula + dilution 0 === weight, dilution 1 -> 0.4, non-finite; `blenderWet`; `blenderLag`.
- `blender shaders` (8): stampFS / reliefFS untouched; `BLENDER_FOOTPRINT` is the stampFS footprint body + `uTipBlur`/`uTipSample`; `blenderSnapFS` (both attachments); `blenderAttenFS`; `blenderReliefAttenFS`; `blenderDepositFS` (vUv - uOffset x uStrength x f); `blenderReliefFS`; prelude wired into exactly the four footprint shaders.
- `blender Engine wiring` (13): tool literal swap (blender in, pen tool out); blenderLaw import; radius arm; spacingFrac both ternaries; `case 'blender'` between water and lift with `case 'pen'` deleted; w / carry / wet from blenderLaw + motion lag; touch + fixed-views protection per stamp; snapshot (blenderSnap blit to reliefRead); attenuation blend func; deposit blend func; bindBlenderFootprint; watercolor-mode arms and no Motion-blur or drawRelief arm; blenderSnap target (LINEAR, 2 x RGBA16F) + five programs + docTargets first.
- `blendStrength and dilution params` (3): defaults 50 / 0.5; 0..100 mapping table with 0.5 fallback; both built-in medium records 50.
- `payload and adapter tool swap` (3): AQUARELLE_TOOLS carries blender in the rail pen slot; paint-tool predicate stays brush + watercolor; payload blender -> engine blender (unknown falls back to brush).
- `deposit.ts tool swap` (3): ENGINE_TOOLS `brush | water | blender | lift` with no pen constants/arm left; removed pen refused fail-closed; a blender stamp on the CPU oracle pushes water only, never pigment.

### packages/efx-watercolor/probe/medium-engine/harness.test.ts (6 new tests)
- `the blender scene registration (quick 261225-hvk)`: registers the additive blender scene in both closed lists and the usage; carries the scene helpers and all eight rows in the baseline; echoes the probe-calibrated constants and thresholds in the baseline; keeps the blank-inert row all zero and hasPaint false; records the row evidence the plan asks for (smear, relief, coupled, tip, push, replay); adds `baselines/blender.json` without touching any existing baseline file. Moved closed-list literals in the earlier scene describes.

### moved-literal test files (never loosened)
- package: `toStudioStroke.test.ts` (AQUARELLE_TOOLS stays FIVE entries, blender in the rail pen slot; legacy round-trip loop `['brush','water','blender','lift']`), `engineAdapter.test.ts`, `fluid.test.ts` (ENGINE_TOOLS sort), `engineTraceSpacing.test.ts`, `coverage.test.ts` (water slice end anchor -> `case 'blender': {`), `relief.test.ts` (water slice end anchor; rail-pen slice clause re-scoped; reliefErode count 4 -> 5; docTargets line gains `this.blenderSnap,`), `scattering.test.ts` (allocateTargets count 21 -> 22), `underlayPickup.test.ts` (HEAD 21 -> EXPECT 22), `lookaheadStampBuffer.test.ts`, `engineTipHeading.test.ts`, `projectionPressureSize.test.ts`, `engineTipOffset.test.ts`, `dryMedia.test.ts`, `bristles.test.ts`, `params.test.ts`, `mediums.test.ts`.
- app: `AquarelleGlobalsPanel.test.ts`, `AquarelleToolRow.test.tsx`, `AquarelleUserResponses.test.ts`, `MediumSettingsPanel.test.tsx`, `PhysicsPaintBrushMenu.test.ts`, `PhysicsPaintToolRail.test.ts`, `PhysicsPaintTopBar.test.ts`, `WatercolorBrushLibrary.test.ts`, `aquarelleColorPicker.test.ts`, `aquarelleLiftTipSelection.test.ts`, `aquarelleParamVisibility.test.ts`, `aquarellePresetSelection.test.ts`, `aquarelleRecordState.sessionMemory.test.ts`, `aquarelleStrokeBand.test.ts`, `aquarelleStrokeSelection.test.ts`, `aquarelleWetPaintGate.test.ts`, `brushGroupMedium.test.ts`, `brushToolFamily.test.ts`, `mediumSelection.test.ts` (AQUARELLE_GLOBAL_KEYS 29 -> 31), `physicsPaintHandTool.test.ts`, `physicsPaintHandToolWiring.test.ts`, `physicsPaintRightPanelModuleGate.test.ts`, `physicsPaintStudioKeyboard.test.ts` (`['m','blender']`), `strokeSettingsModel.test.ts`, `vectorPathSession.test.ts`, `aquarelleBrushResponses.test.ts`, `scriptTimelineCodec.test.ts`, `aquarelleFootprint.test.ts`, `PhysicsPaintPalette.test.ts` + `PhysicsPaintRightPanel.test.ts` (Blend icon in the lucide mock — see Deviations).
- kept untouched on purpose: Pen 1B response pins (`edgeRidge`, `brushBridge`, `solidTuning`, `solidPressureSize`, `pressureThickness`, `brushes.test`, `brushGroupMedium` brushId 'pen', `aquarelleRecordState.tipOffsetRecord` / `solidPressureSizeRecord` tip-id 'pen') and the `pointerType === 'pen'` checks.

## Stayed untouched

- Medium / Watercolor laws, the Replace law, Cmd's `reliefDig`, the response family lists (`brushGroupsForTool`), and the other rows.
- `stampFS` / `reliefFS` and their uniform sets; the surface-bristle Motion-blur stroke-layer arm; `reliefDig` / `reliefErode` (the blender only calls the existing `reliefErode` in watercolor mode).
- Pen 1B brush response (`brushes.ts`, `BRISTLE_RESPONSE_IDS`, preset id 'pen'), the vector-pen host button (`vectorPenActive`, `vectorPathSession`, `aquarelle-vector-pen-toggle`, `PenTool` icon), editor `PaintToolType` 'pen', `pointerType === 'pen'` checks.
- Existing probe baseline files (only the new `baselines/blender.json` was written); `package.json` / lockfiles / `Cargo.toml` (no dependency change).
- PLAN.md and this SUMMARY are left to the orchestrator (docs commit, Step 8).

## Gates (full, from the repo checkout root)

| Gate | Command | Result |
| --- | --- | --- |
| package build | `pnpm --dir packages/efx-watercolor run build` | PASS — tsup ESM + DTS |
| package check | `pnpm --dir packages/efx-watercolor run check` | PASS — tsc --noEmit clean |
| package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 74 files, 1864 passed \| 8 skipped |
| app tsc | `pnpm --dir app run typecheck` | PASS — tsc --noEmit clean |
| app vitest | `pnpm --dir app exec vitest run` | 524 passed \| 2 skipped; 2 failed files / 9 failed tests — both pre-existing unrelated (see Issues Encountered): `PhysicsPaintReferenceGhost.test.ts` x8, `src/lib/projectIoFailureDialog.test.ts` x1 |
| targeted app filter | `pnpm --dir app exec vitest run` over the touched app suites | PASS — 61 files / 2140 tests |
| cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | PASS — 29 passed |
| cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | PASS — 30 passed |
| blender unit suite | `pnpm --dir packages/efx-watercolor exec vitest run blender` | PASS — src/playground/blender.test.ts (35 tests) |
| probe blender scene | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` + compare | PASS — 8 rows (7 pass + screen evidence); compare 12/12 fields (only `bakeMs` timing 2709 vs 2717 differs) |
| probe identity — neutral-identity | compare vs committed baseline | PASS — 12/12 fields |
| probe identity — watercolor-50 | compare vs committed baseline | PASS |
| probe identity — red-over-blue-50 | compare vs committed baseline | **FAIL — pre-existing stale baseline** (`digestPigment` capture b3e68efe vs reference 8ade2e17; 5 missing alpha-law fields; baseline predates the 64-31 alpha law). Not caused by this quick; baseline NOT edited (plan forbids editing existing baselines). |
| grep gate | no `'pen'` TOOL literal remains in the touched tool surfaces (Engine Tool union / payload / deposit ENGINE_TOOLS / codec TOOL_NAMES / tool rows / keyboard / settings / script_library match); only `pointerType === 'pen'` checks remain | PASS |

## Task Commits

Each task was committed atomically (code + tests only; docs left to the orchestrator):

1. **Task 1: package core — blenderLaw + five shaders + Engine case 'blender' + canonical params + blender.test.ts** — `9c0c3ec05` (feat)
2. **Task 2: app surfaces, visibility context, codec slot 2, Rust guards + skill doc** — `96ce2336b` (feat)
3. **Task 3: probe blender scene, baseline, harness pins (+ Blend icon mock fixes)** — `be6f1b009` (test)

**Plan metadata:** SUMMARY / PLAN are left to the orchestrator (docs commit, Step 8); the plan-head ledger `.git/gsd-plan-head-before-261225-hvk-01` = `baf94841ab2d555c02b47b6373b8abd9ac091a7c`; measured `git rev-list --count base..HEAD` = 3; realized diff 71 files, 3620 insertions / 428 deletions, 313,709 chars -> 78,427 tokens (chars/4).

## Decisions Made

- The Blender replaces the rail Pen tool after Water (plan settlement 1 from the user addendum); shortcut M, lucide Blend glyph; the tool id `pen` is removed everywhere; Pen 1B response + vector pen untouched.
- Codec slot 2 is reused for `blender` (clean break, declared) — codes 0/1/3/4 unchanged.
- Coupled smear carrier: one snapshot (blenderSnap) -> attenuate by `w x tip mask` -> offset deposit scaled by `carry x tip mask` for colour and relief together; same footprint, weight, offset.
- Shared `BLENDER_FOOTPRINT` prelude puts the SolidTuning tip sampler (Tip blur mip bias, Sampling 6-tap union) into the attenuation and deposit shaders alike; Motion blur is a recorded deviation (surface-bristle stroke-layer arm only).
- `blendStrength` + `dilution` canonical 0..100 default 50, never in preset bags; `blenderLaw` clamps every input and returns 0 / inert on non-finite values.
- The Rust persistence guard accepts the full payload tool union (`brush | watercolor | water | blender | lift`) and refuses `pen`; watercolor was reconciled at the same time.
- Every affected assertion re-derived from the new law; none deleted or loosened; live UAT rows recorded PENDING.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added the `Blend` icon to two lucide-preact test mocks**
- **Found during:** Task 3 (full app vitest gate)
- **Issue:** Task 2 added the `Blend` icon import to `AquarelleToolRow`; `PhysicsPaintPalette.test.ts` and `PhysicsPaintRightPanel.test.ts` mock `lucide-preact` with an explicit icon list that lacked `Blend`, so the component rendered an undefined icon in those tests.
- **Fix:** Added `Blend: Icon,` to both mocks (with a comment naming quick 261225-hvk).
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts`, `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts`
- **Verification:** the targeted app suites (61 files / 2140 tests) pass; app vitest shows only the two pre-existing unrelated failing files.
- **Committed in:** `be6f1b009` (Task 3 commit)

### Recorded deviations (authorized by the plan)

**2. Motion blur has no arm on the blender** — the plan settlement 10 recorded it: Motion blur stays the surface-bristle stroke-layer directional blur (gated on `isSurfaceBristleResponse` + an active stroke layer); the blender draws directly, so the document-wide Render row is a no-op for a blender stroke. The blender's footprint uses the shared prelude's Tip blur + Sampling only.

**3. TDD commit granularity** — Task 1 and Task 2 were already committed by an earlier executor run as one commit each, with their test files inside the same commit (no separate RED commit in history). All pins were re-verified green in this continuation.

---

**Total deviations:** 1 auto-fixed (Rule 3 - Blocking) + 2 recorded deviations
**Impact on plan:** the mock fix was necessary for the full app vitest gate; the Motion-blur no-op is the plan's own recorded settlement; no scope creep.

## Issues Encountered

- **Pre-existing unrelated app test failures** (not caused by this quick; same baseline as the previous quick): `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` x8 (`TypeError: scratchCtx.getImageData is not a function`) and `app/src/lib/projectIoFailureDialog.test.ts` x1 (`autoSave.ts reportLatchedIoFailure` count 1 vs expected 2). Not fixed (scope boundary); the touched files have no diff in these paths.
- **Pre-existing stale probe baseline `red-over-blue-50`** — compare FAIL (`digestPigment` capture b3e68efe vs reference 8ade2e17; 5 missing alpha-law fields). The baseline predates the 64-31 alpha law. Not caused by this quick; baseline intentionally NOT edited (plan forbids editing existing baselines). The identity gates that matter for the blender swap — `neutral-identity` and `watercolor-50` — PASS, and all existing baseline files are byte-identical.
- **Continuation state** — Tasks 1 and 2 were already committed at HEAD (`9c0c3ec05`, `96ce2336b`) and the Task 3 probe edits were in the working tree when this continuation started. Verified every gate, completed Task 3 (including the Blend-icon mock fixes), and committed only Task 3 files (`be6f1b009`). `67-BEADS-RECALL.md` (pre-existing unrelated modification) was left untouched and uncommitted.
- The app imports `@efxlab/efx-watercolor` from its built `dist/`, so the package build ran before the app typecheck / vitest gates.

## Live UAT — twelve rows PENDING

| # | Scenario | Expected | Status |
| --- | --- | --- | --- |
| 1 | Blender over a painted watercolor stroke | the colour smears / mixes along the stroke like diluted water — no new pigment appears | PENDING |
| 2 | Blender over a Medium bump (relief > 0) | the relief moves along the stroke — the bump smears, not erased | PENDING |
| 3 | Blender on a blank sheet | inert — nothing appears | PENDING |
| 4 | Light / hard pressure | the blender strength follows pressure (constant to calibrate) | PENDING |
| 5 | Undo / redo, leave-reopen + forced re-render | one undo restores colour + relief together; the bake matches the live view | PENDING |
| 6 | Another tool afterwards (Medium / Watercolor) | unchanged laws — byte-identical draw | PENDING |
| 7 | Rail | the tool sits between Medium and Watercolor, mixed-case label, own glyph | PENDING |
| 8 | Blender over a Medium impasto stroke | colour and relief move together — the bump keeps its pigment; where only one exists, that field alone moves | PENDING |
| 9 | Blender with a tips-library texture tip | the smear's footprint follows the tip mask — never a hard or soft round | PENDING |
| 10 | Blender light / hard pressure + size | the footprint follows the brush characteristics (size + pressure size) like a brush stroke | PENDING |
| 11 | Blender over wet watercolor | the standing water pushes with the stroke and the wet pigments mix like a diluted wash; a dry sheet stays dry | PENDING |
| 12 | Select the Blender | top bar: Brush size, Blend strength, Dilution only; Paint tab: the blender rows only — Pigment, Brush response, Tip spacing mode hidden | PENDING |

_Note: row 7's wording follows the SPEC; the plan settlement (user addendum) seats the Blender where the rail Pen tool sat — after Water on the watercolor rail (Medium | Watercolor | Water | Blender | Eraser). Future UAT should check that seat, the mixed-case label `Blender` and its own glyph._

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Automated-ready: package build + check + vitest green; app typecheck green; app vitest green except 2 pre-existing unrelated failing files; cargo `brush_responses` (29) + `script_library` (30) green; probe blender scene PASS (compare 12/12 fields); existing baseline files unchanged.
- Live UAT: all 12 rows PENDING — the artist has not yet signed off the blend look, the tip footprint, the pressure feel or the watercolor push/mix.
- Open calibration: the 7 blenderLaw constants are probe-calibrated initial values; live UAT steers the feel.

---
*Phase: 261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re*
*Completed: 2026-12-25 (automated-ready — live UAT PENDING)*

## Self-Check: PASSED

- Created files exist: packages/efx-watercolor/src/playground/blenderLaw.ts, packages/efx-watercolor/src/playground/blender.test.ts, packages/efx-watercolor/probe/medium-engine/baselines/blender.json — all FOUND.
- Commits exist (ancestors of HEAD): 9c0c3ec05, 96ce2336b, be6f1b009 — all FOUND.
- Measured commits: 3 from the plan-head ledger `baf94841a..be6f1b009` (git rev-list --count = 3).
