---
phase: 261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl
verified: 2026-12-26T22:03:19Z
status: human_needed
score: 5/6 must-haves verified
covered_files:
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-PLAN.md
  - .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/brushToolFamily.test.ts
  - app/src/components/physic-paint/view/brushToolFamily.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/engine/deposit.ts
  - packages/efx-watercolor/src/engine/fluid.test.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blendLaw.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/motionLayer.test.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
covered_digest: "v4:sha256:2be0fd0fa4774450c49095e634e1545874c85218441db4f4613f9f6a42746573"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "The Blend stroke keeps the Medium relief/edge/tip passes (Emboss, Edge thickness, Pressure thickness) and adds no water and pushes no fluid, including over wet watercolor."
    test: "In Studio, lay a wet watercolor wash or wet seam, select Blend and stroke over the wet field at Blend strength 50 / Dilution 50 (and again at Dilution 0); after the stroke inspect the wet lane and the paper state."
    expected: "No water is added and no fluid is pushed by the Blend stroke over the existing wet paint (the wet field is neither augmented nor displaced by the Blend dab); colour still blends via the convex canvas pickup."
    why_human: "The relief/edge/tip passes are behaviourally exercised by the probe reliefDeposit row, but no probe or test runs an active Blend stroke over a wet watercolor field (the blender scene's seven rows carry no wet precondition). The no-water/no-push guards are present and wired in Engine.ts (const wet = blend ? 0 : ...; splat skipped with !blend; the watercolor dilute arm gated wet > 0) and pinned by blender.test.ts; blankInert probes wet.pixels === 0 on a blank sheet only. Presence, not behaviour, for the wet-watercolor clause — SPEC live UAT row 5 is PENDING."
human_verification:
  - test: "Blend stroke along a red|blue border at Blend strength 50 / Dilution 50 (SPEC acceptance row 1)."
    expected: "The border blends through the brush mark — bristle/tip texture visible, no blur."
    why_human: "Whether the stroke reads as the Medium brush (lanes/tip) rather than a blur is the artist's look judgment; the probe measures mix gains, bounded colour and structural statistics only."
  - test: "Blend over a dark patch and beside blank paper (SPEC acceptance row 2)."
    expected: "Never darker than the source; blank paper stays blank; no paint pushed out."
    why_human: "Perceived darkening / push-out on live strokes is a human visual judgment; the probe asserts postMax <= preMax on a synthetic scene and blankInert digest equality."
  - test: "Blend with each Medium response (Acrylic, Gouache, Impasto, Chalk, …) (SPEC acceptance row 3)."
    expected: "The stroke follows the response's brush character (lanes, streaks, tip) — the brush stroke minus the colour print."
    why_human: "Whether each response's brush character reads on the live canvas is a look judgment; the probe exercises one preset (bristle-round)."
  - test: "Blend with Emboss / Edge thickness / Pressure thickness set (SPEC acceptance row 4)."
    expected: "Relief thickness is deposited along the stroke and the edge-thickness ridge appears — like the Medium brush stroke."
    why_human: "The live ridge look is a visual judgment; the probe reliefDeposit row measures deposit sum/rise and ridge contrast on a synthetic scene."
  - test: "Blend over wet watercolor paint (SPEC acceptance row 5)."
    expected: "Colour blends; no water added; no fluid pushed."
    why_human: "Live wet-lane behaviour is observable only on screen; no automated row runs an active Blend stroke over a wet watercolor field (blank-sheet wet 0 is probed, guards are source-pinned only)."
  - test: "Blend strength 0 / 100 (SPEC acceptance row 6)."
    expected: "0 = no blend; 100 = full blend."
    why_human: "The feel of both range ends is a calibration judgment; the probe exercises the law at 0.5 and the 0-inert control only."
  - test: "Dilution 0 / 100 (SPEC acceptance row 7)."
    expected: "The spread widens / thins — calibrated feel."
    why_human: "The spread feel at the range ends is a calibration judgment; the probe measures the radius ratio 1.25 at dilution 0.5 and the blendSpread formula."
  - test: "Brush response dropdown in the Blend context (SPEC acceptance row 8)."
    expected: "Lists the Medium family; picking a response keeps the Blend tool selected."
    why_human: "Live dropdown layout and pick behaviour are on screen; automated tests assert the family list and the keep-Blend seam in unit/render tests."
  - test: "Paint tab with the Blend (SPEC acceptance row 9)."
    expected: "Blend strength, Dilution + Relief rows (Emboss, Edge thickness, Pressure thickness) present; Pigment, Blend (pickup), Tip spacing mode hidden."
    why_human: "Live Paint-tab row rendering/order is on screen; automated tests assert the 5-row set and visibility law."
  - test: "Undo / redo, leave-reopen, Play Script bake (SPEC acceptance row 10)."
    expected: "One undo restores colour + relief; replay matches live."
    why_human: "Undo/redo and Play Script bake are live-app flows; the probe replay row asserts engine-level bit-identical replay only."
  - test: "Another tool afterwards — Medium / Watercolor / Water / Eraser (SPEC acceptance row 11)."
    expected: "Unchanged — every existing tool and brush baseline byte-identical."
    why_human: "The live no-regression check is user-side; neutral-identity + watercolor-50 compares and the baseline diff assert engine-level identity."
---

# Phase 261226-qeu: Blend = the pigment-free Medium brush — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-08-blend-pigment-free-medium.md` and implement it exactly — re-point the existing Blend tool at the Medium surface-bristle pipeline in pigment-free mode, delete the rejected 261225-o78 Vogel-disk blur law, keep Blend strength / Dilution mapped to the blend weight / spread, add the Medium-family Brush response dropdown + Relief rows in the Blend context, rebuild the blender probe scene and baseline, update the skill docs, and keep every other tool and brush baseline byte-identical.
**Verified:** 2026-12-26T22:03:19Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A Blend stroke executes the selected Medium surface-bristle brush stroke with palette pigment suppressed: carried colour is a convex combination of pre-stroke canvas colour, post colour magnitude never exceeds the pre-stroke maximum, and blank paper stays blank (no push, no bleach, no darkening). | ✓ VERIFIED | Fresh headless-Chrome probe run (`run.mjs --gate blender --scenario blender`, exit 0; output equal to committed baseline excluding bakeMs/renderMs): `blankInert` pass — blank sheet before === after digest `d7fc9dc5`, sums colour/relief/cover/wet all 0, wet pixels 0, allZero true; `borderBlend` pass — preMax 22.803812 → postMax 22.747482 (−0.0563, below the noDarkenTol 0.01 ceiling), column max 2350.244336 → 2298.223931, interiors red maxRel 0.000006 / blue 0.00243 (interiorRelDeltaMax 0.01), mix overlap 545.69 → 567.77 (gain 0.0405 ≥ 0.02), mixed census 1226 → 1331 (gain 0.0856 ≥ 0.05), control digest `d854bddd` before === after. Code seam: `Engine.ts:5119-5124` `case 'blender':` label before `case 'brush': {` with `const blend = s.tool === 'blender'` and the blend guard (`isSurfaceBristleResponse || P.blendStrength <= 0 || !(hasPaint || wetPeak > 0)` → break); `dabBlend` set at 5113; zero pigment seed in `beginBristles` (5889, 5907-5910); `ZERO_PIGMENT` at 6080 (carrier) and 6581 (gather); `uRefillRate` 0 in the `dabBlend` branch 6036-6044; convex lerp deposit `bristleDepositFS` unchanged; `uBlend` first-dab pickup `shaders.ts:1055` |
| 2 | blendStrength is the blend weight (0 = stroke inert — no touch, no snapshot, no draw; 100 = full) and dilution is the footprint spread (1 + 0.5 * dilution, so 100 = 1.5x the brush radius), both driving the one Medium stroke law. | ✓ VERIFIED | `blendLaw.ts` exports `BLEND_DILUTE_SPREAD = 0.5`, `clamp01`, `blendSpread` (non-finite → 1, else `1 + 0.5 * clamp01(d)`), `blendWeight` (non-finite → 0, else `clamp01(w)`); `Engine.ts:4302` `case 'blender': return this.brushRadius(pr, speed, widthFactor) * blendSpread(this.params.dilution)`; `Engine.ts:6039` carrier `uPickupRate = pickupResponse(blendWeight(this.params.blendStrength))`; `Engine.ts:6542` gather `uSmear = pickupResponse(blendWeight(this.params.blendStrength))`; `params.ts` defaults 50/50 and the `/100` mapping unchanged; `blender.test.ts` blendLaw units + params pins (31 passed); probe `borderBlend` law `{spread: 1.25, weight: 0.5}`, radius brush 0.030393 → blend 0.037992 ratio 1.25 === expected 1.25; `blankInert` control at blendStrength 0: painted sheet before === after (`34eb098e`), hasPaint true, sums colour 112941.419106 / cover 2487.378973 / wet 1.297247 unchanged |
| 3 | The Blend stroke keeps the Medium relief/edge/tip passes (Emboss, Edge thickness, Pressure thickness) and adds no water and pushes no fluid, including over wet watercolor. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Relief/edge/tip part behaviourally exercised: the shared brush passes run unchanged (`bristleReliefPass`, `uReliefEdge` / `uEdgePress` / `ridgeAmount` / `uTiltAcross`, emboss / reliefEdge / reliefPressure) and the probe `reliefDeposit` row passes — deposit sum 1715.477111 → 24348.102318 (riseFrac 14.1932 ≥ 1.01), peak 0.179321 → 2.025391, ridge on weightedMeanT 12.948826 vs interior 0.911317 → ridgeContrast 10.7658 ≥ 0.1. No-water/no-push guards present and wired: `Engine.ts:5276` `const wet = blend ? 0 : ...`, `Engine.ts:5457` `if (moving && b.water > 0 && !blend) this.splatVelocity(...)`, `Engine.ts:5448` watercolor dilute arm gated `wet > 0 && brushGroupOf(b) === 'watercolor'`; pinned by `blender.test.ts:272-280`; `blankInert` probes wet.pixels === 0 on a blank sheet. BUT no probe or test exercises an active Blend stroke over a wet watercolor field — the blender scene's 7 rows carry no wet precondition; the wet-watercolor clause rests on source presence/wiring only → see `behavior_unverified_items` and Human Verification item 5 |
| 4 | In Blend context the Brush response dropdown lists the Medium family (every non-watercolor preset) and picking one keeps Blend selected; the Paint tab shows Blend strength, Dilution and the Relief rows while Pigment, pickup Blend, Refill, viscosity, drying/noise/fibers/watercolor rows and the Tip spacing mode switch stay hidden; the Top bar shows Brush size, Blend strength and Dilution only. | ✓ VERIFIED | `brushToolFamily.ts:37-39` `if (tool === 'brush' || tool === 'blender') return brushGroupOrder.filter((group) => group !== 'watercolor')`; `aquarelleParamVisibility.ts:381-386` blender arm `(row.blender === true || row.group === 'relief') && row.hidden !== true` → 5 rows (blendStrength, dilution, emboss, reliefEdge, reliefPressure); `AquarelleGlobalsPanel.tsx:288` `responseVisible` includes `'blender'`, 289 `toolResponses = brushPresetsForTool(activeTool)` (Medium family), 465-466 re-pick includes `'blender'`, 506 pick → `pickAquarelleBrush` → `selectAquarelleTip`; `PhysicsPaintTopBar.tsx:557-565` `activeTool !== 'blender' &&` prefix on emboss/reliefEdge/reliefPressure rows, blendStrength/dilution rows unchanged 569-570; `aquarelleRecordState.ts:1487-1488` `keepBlend` keeps `'blender'` on a Medium pick (`paintToolForTip` 1303-1308 → `'brush'` for non-watercolor), 1382-1405 `selectAquarellePaintTool('blender')` landing branch. App view tests pass (156 passed; only the pre-existing allow-listed `PhysicsPaintReferenceGhost.test.ts` fails, 8 tests, untouched) |
| 5 | Recorded Blend strokes replay/bake bit-identically, and every other tool and brush baseline is byte-identical (neutral-identity and watercolor-50 probe digests unchanged). | ✓ VERIFIED | Probe `replay` row pass: a === b — transparent `a8d4e1f8`, pigment `a0da4e19`, white `dc4e06de`, paper `9f823aa7`, relief `19778ca9`, fields `cf6ad9ee`, laneDiff all 0; fresh `compare.mjs blender` PASS; fresh neutral-identity compare PASS with digests paper `d2bd637a` / transparent `291d4a11` / white `6ba88334` / pigment `13b8af1d` unchanged; fresh watercolor-50 compare PASS; `git diff --name-status aa0df5faa..HEAD` lists only `baselines/blender.json` among baseline files |
| 6 | The o78 Vogel-disk border-blend law is fully deleted (blenderLaw.ts, its five programs, the blenderSnap target, bindBlenderFootprint, the shader section) and the rebuilt blender probe scene pins border mix with bounded colour, gather structure, relief deposit + edge ridge, shared gather coverage, replay digest and screen digest. | ✓ VERIFIED | `packages/efx-watercolor/src/playground/blenderLaw.ts` absent (`ls` → No such file); grep for o78 law symbols (`blenderLaw`, `BLENDER_MIX_RADIUS`, `BLENDER_MIX_TAPS`, `BLENDER_STAMP_EXTENT`, `uMixRadius`, `uSpread`, `uOffset`, `blenderSnap`, `blenderAtten`, `blenderRelief`, `blenderDeposit`, `bindBlenderFootprint`, `Vogel`) → 0 matches in `src/`, `app/src/`, probe (only negative pins in `harness.test.ts:4409-4434` list the names to assert their absence); `allocateTargets` 22 → 21; rebuilt baseline `baselines/blender.json`: brush `bristle-round`, constants `{diluteSpread: 0.5}`, 17 thresholds, 7 rows (`blankInert`, `borderBlend`, `gatherStructure`, `reliefDeposit`, `coupled`, `replay`, `screen` — 6 law rows pass true, `screen` evidence only), `pass: true`, verdict `MEDIUM-ENGINE CAPTURED`, digests paper `1a37a3b7` / transparent `29531877` / white `1ed9fa19` / pigment `86c49bbb` / relief `6abc9dc5`; fresh run reproduces it; `gatherStructure` pass (hpRms 0.275058 ≥ 0.15, structureRatio 5.7518 ≥ 3, colVar 0.200031 ≥ 0.1, laneContrast 0.8688 ≥ 0.5); `coupled` pass (colour 8925 / relief 10399 changed, colourWithinRelief 1.0 ≥ 0.5, jaccard 0.8583); harness blender describe 6 passed |

**Score:** 5/6 truths verified (1 present, behavior-unverified)

### Deferred Items

None — quick task; no later milestone phase covers any item.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/blendLaw.ts` | BLEND_DILUTE_SPREAD 0.5, clamp01, blendSpread, blendWeight (pure, zero-import) | ✓ VERIFIED | 2202 bytes; exports all four; imported by `Engine.ts:74`, `probe.ts:344`, `blender.test.ts`, `harness.test.ts`; 31 tests + blendLaw units pass |
| `packages/efx-watercolor/src/playground/blender.test.ts` | rewritten to the pigment-free Medium law (blendLaw units, shader pins, Engine wiring, params, deposit, o78 absence) | ✓ VERIFIED | 31 tests passed (re-run in this verification) |
| `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | re-recorded: 7 rows, brush bristle-round, constants/thresholds echo, pass true | ✓ VERIFIED | equal to a fresh probe run excluding bakeMs/renderMs; compare PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | blender describe rewritten (7 rows, import pins, helper list, constants/thresholds, row evidence) | ✓ VERIFIED | blender describe 6 passed; 249 tests in file passed |
| `.claude/skills/efx-studio-paint/SKILL.md` | Blender entry + description keywords rewritten; o78 keywords dropped | ✓ VERIFIED | grep: blendSpread 5, blendWeight 3, uBlend 5, BLEND_DILUTE_SPREAD 3; o78 keywords (blenderLaw, BLENDER_MIX_RADIUS, BLENDER_MIX_TAPS, BLENDER_STAMP_EXTENT, uMixRadius, Vogel, border blend, in-place mix, uSpread, blenderSnapFS, blenderSpread, BLENDER_PRESS_MIN, BLENDER_FOOTPRINT, bindBlenderFootprint, blenderAttenFS, blenderDepositFS, blenderReliefFS, blenderCarry) → 0 matches |
| `.planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md` | law + measured evidence + gates + 11 UAT rows PENDING | ✓ VERIFIED | exists; 11 rows `| PENDING |` (lines 380-390); untracked in git (orchestrator docs commit pending — same as o78 precedent) |
| `packages/efx-watercolor/src/playground/Engine.ts` | case 'blender' seam + guard, dabBlend, 5 widened gates, zero pigment, uBlend binds, wet 0 + splat skip, o78 blender case/programs/target/footprint deleted | ✓ VERIFIED | 5113, 5119-5124, 5276, 5448, 5457, 5889, 5907-5910, 6036-6044, 6080, 6101, 6540-6545, 6581, 6591, 6632; `isSurfaceBristleResponse(this.brush)` 10 code sites (comment at 856 excluded); `isBristleResponse(this.brush)` 3 sites |
| `packages/efx-watercolor/src/playground/shaders.ts` | `uniform float uBlend;` on carrier + 3 gather consumers; wet mix, first-dab pickup, blank-paper gate, smear wet mix; gather sources byte-identical | ✓ VERIFIED | `uBlend` declarations 937, 2244, 2398, 2994; uses 1041, 1055, 2257, 2270, 2408, 2415, 3004, 3017; no o78 names |
| `packages/efx-watercolor/src/playground/params.ts` | blendStrength/dilution JSDoc to the new mapping; defaults 50/50, `/100` mapping unchanged | ✓ VERIFIED | JSDoc lines 205-206 defaults, 332-333 mapping; no o78 names |
| `packages/efx-watercolor/src/engine/deposit.ts` | blender CPU-oracle case is a no-op | ✓ VERIFIED | `case 'blender'` 425-428 comment + return (no stampWet/splatVelocity/rng); `fluid.test.ts` re-pinned (wetPixelCount 0, totalPigment 0, countPigmented 0) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | blender scene rebuilt on bristle-round with 7 rows | ✓ VERIFIED | `BLENDER_SCENE_BRUSH = 'bristle-round'` 10128; scene 16413+; 17041 brush echo; 17085 dispatch; retained `blenderMixCensus` helper (`quick 261225-hvk` 2×2 Gram decomposition) feeds the new borderBlend census — not an o78 law remnant |
| `app/src/components/physic-paint/view/brushToolFamily.ts` | `brushGroupsForTool('blender')` = non-watercolor groups | ✓ VERIFIED | lines 37-39; consumed by `AquarelleGlobalsPanel.tsx:99` (`brushPresetsForTool`/`brushGroupsForTool`) |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | blender arm = fixed pair + group 'relief' rows (5 rows) | ✓ VERIFIED | 381-386; `visibleAquarelleParamGroups('blender')` = ['relief'] |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | responseVisible includes 'blender'; re-pick includes 'blender' | ✓ VERIFIED | 288, 289, 331, 465-466, 506, 524, 560 |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | Emboss/Edge thickness/Pressure thickness rows suppressed for blend (Paint-tab-only); Blend strength/Dilution kept | ✓ VERIFIED | 557-565 `activeTool !== 'blender' &&`; 569-570 unchanged |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | selectAquarelleTip keepBlend; selectAquarellePaintTool 'blender' landing branch | ✓ VERIFIED | 1487-1488, 1382-1405; `paintToolForTip` local at 1303-1308 |

**Artifacts:** 6/6 must-have artifacts verified (16/16 artifacts in the table verified)

## Key Link Verification

`gsd_run query verify.artifacts` returned `total: 0` (`must_haves.artifacts` is a list of plain path strings, not objects — the verb reports nothing to check). `gsd_run query verify.key-links` returned `total: 5, verified: 0`, detail `Target not referenced in source` on every link because the verb greps the literal repo-relative path string in the source file while the code imports relative specifiers (`./shaders`, `./blendLaw`, `./brushToolFamily`). Both were re-checked manually against the code below; the link list is 5/5.

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `Engine.ts` | `shaders.ts` | uBlend uniform on bristleCarrierFS, bristleDepositFS, bristleCoverFS, bristleCoverLayerFS, gated by this.dabBlend set in stamp() | ✓ WIRED | `Engine.ts:5113` `this.dabBlend = s.tool === 'blender'`; 6101 carrier `gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0)`; 6591 gather `gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0)`; `shaders.ts` `uniform float uBlend;` at 937/2244/2398/2994; uses at 1041 (`wet = mix(wet, 1.0, uBlend)`), 1055 (`if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0`), 2257/2408/3004 (blank-paper gate), 2270/2415/3017 (`mix(wetAt(vUv), 1.0, uBlend)`) |
| `Engine.ts` | `blendLaw.ts` | radius() case 'blender' multiplies by blendSpread(dilution); carrierPass and bindGather pass pickupResponse(blendWeight(blendStrength)) | ✓ WIRED | import `Engine.ts:74`; 4302 `case 'blender': return this.brushRadius(...) * blendSpread(this.params.dilution)`; 6036-6044 `if (this.dabBlend)` → 6039 `uPickupRate = pickupResponse(blendWeight(this.params.blendStrength))` + `uRefillRate` 0; 6540-6545 → 6542 `uSmear = pickupResponse(blendWeight(this.params.blendStrength))`; probe borderBlend measures law `{spread: 1.25, weight: 0.5}` and radius ratio 1.25 === expected |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `app/src/components/physic-paint/view/brushToolFamily.ts` | selectAquarelleTip keeps 'blender' when paintToolForTip(nextId) === 'brush'; selectAquarellePaintTool has a 'blender' landing branch | ✓ WIRED | recordState: `paintToolForTip` 1303-1308 (non-watercolor → `'brush'`), keepBlend 1487-1488, selectAquarellePaintTool 'blender' branch 1382-1405 (crossing → `lastBrushFamilyTipId()`, `applyAquarelleMedium` + `applyAquarelleBrushDefaults`, `setAquarelleTool('blender')`). No direct import between the two files: the family law is consumed by `AquarelleGlobalsPanel.tsx:99` (`brushPresetsForTool`/`brushGroupsForTool`), 289-290 lists the Medium family for Blend, and the dropdown pick (`:506`) → `pickAquarelleBrush` (`aquarellePaintControls.ts:88`) → `selectAquarelleTip` (`:89`) keeps Blend. App view tests pass |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | blender arm returns blendStrength + dilution + group 'relief' rows; responseVisible includes 'blender' | ✓ WIRED | paramVisibility 381-386 → 5 rows (blendStrength, dilution, emboss, reliefEdge, reliefPressure); panel imports it at 93; 288 `responseVisible = activeTool === 'brush' \|\| activeTool === 'watercolor' \|\| activeTool === 'blender'`; 331 Save hidden for blender; 524 compact strip; 560 Relief rows; `PhysicsPaintTopBar.tsx:557-565` suppresses the Relief rows from the bar |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | rebuilt blender scenario recorded into baselines/blender.json and checked by run.mjs --gate blender / compare.mjs blender and harness.test.ts | ✓ WIRED | probe.ts `BLENDER_SCENE_BRUSH` 10128; scenario gate 16413; echo 17041; dispatch 17085; `run.mjs:484` accepts the blender scenario (512 default size at 605); fresh run wrote `/tmp/medium-engine/blender.json` equal to the committed baseline excluding timing; `compare.mjs blender` PASS; `harness.test.ts:4381` reads `baselines/blender.json` (blender describe 6 passed) |

**Wiring:** 5/5 connections verified

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `Engine.stamp` case 'blender' → `carrierPass` / `bindGather` → shaders | `dabBlend`, `params.blendStrength`, `params.dilution`, `ZERO_PIGMENT`, `bristleSnapshot` (`uSnapB`) | live engine params + the canvas ink snapshot / canvas colour | Yes — fresh probe: borderBlend preMax 22.803812 → postMax 22.747482, mix overlap 545.69 → 567.77, census 1226 → 1331; blank sheet digest unchanged; reliefDeposit sum 1715.477111 → 24348.102318 | ✓ FLOWING |
| `AquarelleGlobalsPanel.tsx` / `PhysicsPaintTopBar.tsx` / `aquarelleParamVisibility.ts` | `aquarelleActiveTool` signal (`'blender'`), `selectedMediumId`, `params.blendStrength` / `params.dilution` | signals + `BRUSH_PRESETS` (`brushPresetsForTool`) | Yes — app view tests: 5 visible rows (blendStrength, dilution, emboss, reliefEdge, reliefPressure), top-bar triple only, Medium-family response list | ✓ FLOWING |
| `probe.ts` blender rows → `baselines/blender.json` → `harness.test.ts` | 7 row evidence objects | real headless-WebGL2 engine run (`run.mjs`) | Yes — fresh re-run reproduced the baseline excluding timing; compare PASS | ✓ FLOWING |

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Blend law + shader + Engine wiring pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts` | 31 passed (re-run in this verification) | ✓ PASS |
| Medium-engine harness | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 249 passed in file; blender describe 6 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 files, 1860 passed, 8 skipped | ✓ PASS |
| Package types | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App types | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App view suite (Blend context) | `pnpm --dir app exec vitest run src/components/physic-paint/view` | 156 passed; only the pre-existing allow-listed `PhysicsPaintReferenceGhost.test.ts` fails (8 failed of 17) | ✓ PASS |
| o78 law symbol scan | `grep -rn -E "blenderLaw\|BLENDER_MIX_RADIUS\|BLENDER_MIX_TAPS\|BLENDER_STAMP_EXTENT\|uMixRadius\|uSpread\|uOffset\|blenderSnap\|bindBlenderFootprint\|Vogel" packages/efx-watercolor/src packages/efx-watercolor/probe app/src .claude/skills` | 0 law matches (harness.test.ts negative pins only) | ✓ PASS |
| Debt-marker scan over changed files | `git diff --name-only aa0df5faa..HEAD \| xargs grep -n -E "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER"` | 0 matches | ✓ PASS |
| SKILL.md keywords | grep blendSpread / blendWeight / uBlend / BLEND_DILUTE_SPREAD vs o78 keywords | new keywords present; o78 keywords 0 | ✓ PASS |

## Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| blender (fresh re-run) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` | exit 0; pass true; verdict MEDIUM-ENGINE CAPTURED; 6 law rows pass, screen evidence; output equal to committed baseline excluding bakeMs/renderMs; digests paper 1a37a3b7 / transparent 29531877 / white 1ed9fa19 / pigment 86c49bbb / relief 6abc9dc5; compare PASS | ✓ PASS |
| neutral-identity (fresh re-run) | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | exit 0; PASS; digests paper d2bd637a / transparent 291d4a11 / white 6ba88334 / pigment 13b8af1d unchanged | ✓ PASS |
| watercolor-50 (fresh re-run) | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` | exit 0; PASS; baseline untouched | ✓ PASS |

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| qeu-01 | 261226-qeu-PLAN.md | routing + case 'blender' seam + gate sweep + dabBlend field (Task 1) | ✓ SATISFIED | Truths 1, 6; `blender.test.ts` Engine wiring pins; `solidMarker.test.ts` surface gate 10 / family 3; `coverage.test.ts`; `relief.test.ts` |
| qeu-02 | 261226-qeu-PLAN.md | pigment-free reservoir, uBlend uniforms, convex bounded deposit, blank gate, wake gate (Task 1) | ✓ SATISFIED | Truths 1, 2; shaders.ts 937/1041/1055/2244-2270; `blender.test.ts`; probe blankInert + borderBlend |
| qeu-03 | 261226-qeu-PLAN.md | relief/edge/tip untouched, o78 blender law fully deleted, deposit.ts no-op, fluid.test.ts (Task 1) | ✓ SATISFIED | Truths 3 (relief part), 6; o78 grep clean; `deposit.ts:425-428`; `fluid.test.ts`; probe reliefDeposit |
| qeu-04 | 261226-qeu-PLAN.md | blendStrength = blend weight, dilution = spread in blendLaw.ts + radius() + carrierPass/bindGather + params.ts JSDoc (Task 1) | ✓ SATISFIED | Truth 2; probe borderBlend law + radius ratio 1.25; blendStrength 0 control inert |
| qeu-05 | 261226-qeu-PLAN.md | Top bar + Paint tab visibility, Medium-family response dropdown, selectAquarelleTip / selectAquarellePaintTool seam, app tests (Task 2) | ✓ SATISFIED | Truth 4; app view suite 156 passed |
| qeu-06 | 261226-qeu-PLAN.md | probe rebuild, baseline re-record, harness tests, parity gates (Task 3) | ✓ SATISFIED | Truths 5, 6; baseline equals fresh run; compare blender / neutral-identity / watercolor-50 PASS |
| qeu-07 | 261226-qeu-PLAN.md | SKILL.md Blender entry + keywords (Task 3) | ✓ SATISFIED | SKILL.md keywords present, o78 keywords 0 |
| qeu-08 | 261226-qeu-PLAN.md | full gate set + SUMMARY.md with the 11 SPEC UAT rows PENDING (Task 3) | ✓ SATISFIED (live sign-off is human) | Gates re-run; SUMMARY lines 380-390 carry 11 PENDING rows |

**Coverage:** 8/8 requirements satisfied (no orphaned requirements — quick task has no REQUIREMENTS.md mapping; REQUIREMENTS.md carries no qeu IDs).

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `packages/efx-watercolor/src/playground/blender.test.ts` | qeu-01, qeu-02, qeu-03, qeu-04 | 31 | 0 | No | Value / behavioural pins (blendLaw units, shader text, Engine wiring, o78 absence) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` (blender describe) | qeu-06 | 6 (249 in file) | 0 | No (pins the recorded baseline; the probe is re-run independently and reproduced the same bytes) | Value | PASS |
| app view test files (10 modified: aquarelleParamVisibility, AquarelleGlobalsPanel, PhysicsPaintTopBar, brushToolFamily, PhysicsPaintBrushMenu, WatercolorBrushLibrary, aquarellePresetSelection, aquarelleToolFamily, aquarelleBrushDefaults, brushGroupMedium) | qeu-05 | all active | 0 | No | Render/behaviour + source pins | PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker (probe baseline independently reproduced by a fresh run)
**Insufficient assertions:** 0

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | none (TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER/stub scan over all 34 changed non-planning files: 0 matches) | — | — |

**Anti-patterns:** 0 found (0 blockers, 0 warnings)

Informational observations (not findings):
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts:4409-4434` names the deleted o78 symbols inside negative pins (asserting the rebuilt probe import block no longer contains them) — intended absence pins, not remnants.
- `packages/efx-watercolor/probe/medium-engine/probe.ts:10825` keeps the `quick 261225-hvk` measurement helper `blenderMixCensus` / `blenderMixColumnSplit` (2×2 Gram pigment decomposition), reused by the rebuilt borderBlend row's mix census — a probe measurement helper, not the deleted o78 law (no Vogel/uMixRadius/uSpread/uOffset/blenderSnap anywhere in probe or harness).
- `261226-qeu-SUMMARY.md` is present but untracked in git (the SUMMARY states the orchestrator owns the docs commit) — same as the o78 precedent; artifact exists as the plan requires.
- Pre-existing app test failure: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed of 17) — allow-listed, untouched by this task.

## Human Verification Required

### 1. Blend stroke along a red|blue border (SPEC row 1)

**Test:** Paint red and blue meeting at a seam, select Blend and stroke along the border at Blend strength 50 / Dilution 50.
**Expected:** The border blends through the brush mark — bristle/tip texture visible, no blur.
**Why human:** Whether the stroke reads as the Medium brush rather than a blur is the artist's look judgment; the probe measures mix gains, bounded colour and structural statistics only.

### 2. Blend over a dark patch / beside blank paper (SPEC row 2)

**Test:** Paint a dark patch beside blank paper and run Blend over it.
**Expected:** Never darker than the source; blank paper stays blank; no paint pushed out.
**Why human:** Perceived darkening / push-out on live strokes is a human visual judgment; the probe asserts postMax <= preMax on a synthetic scene and blankInert digest equality.

### 3. Blend with each Medium response (SPEC row 3)

**Test:** Select each Medium response (Acrylic, Gouache, Impasto, Chalk, …) in the Blend context and stroke.
**Expected:** The stroke follows the response's brush character (lanes, streaks, tip) — the brush stroke minus the colour print.
**Why human:** Whether each response's brush character reads on the live canvas is a look judgment; the probe exercises one preset (bristle-round).

### 4. Blend with Emboss / Edge thickness / Pressure thickness set (SPEC row 4)

**Test:** Set Emboss / Edge thickness / Pressure thickness in the Blend context and stroke.
**Expected:** Relief thickness is deposited along the stroke and the edge-thickness ridge appears — like the Medium brush stroke.
**Why human:** The live ridge look is a visual judgment; the probe reliefDeposit row measures deposit sum/rise and ridge contrast on a synthetic scene.

### 5. Blend over wet watercolor paint (SPEC row 5)

**Test:** Lay a wet watercolor wash / wet seam and run Blend over the wet field at Blend strength 50 / Dilution 50 and at Dilution 0.
**Expected:** Colour blends; no water added; no fluid pushed.
**Why human:** Live wet-lane behaviour is observable only on screen; no automated row runs an active Blend stroke over a wet watercolor field (blank-sheet wet 0 is probed, guards are source-pinned only). This is also the ⚠️ PRESENT_BEHAVIOR_UNVERIFIED clause of must-have truth 3.

### 6. Blend strength 0 / 100 (SPEC row 6)

**Test:** Compare Blend strength 0 and 100 on a painted seam.
**Expected:** 0 = no blend; 100 = full blend.
**Why human:** The feel of both range ends is a calibration judgment; the probe exercises the law at 0.5 and the 0-inert control only.

### 7. Dilution 0 / 100 (SPEC row 7)

**Test:** Compare Dilution 0 and 100.
**Expected:** The spread widens / thins — calibrated feel.
**Why human:** The spread feel at the range ends is a calibration judgment; the probe measures the radius ratio 1.25 at dilution 0.5 and the blendSpread formula.

### 8. Brush response dropdown in the Blend context (SPEC row 8)

**Test:** Open the Paint tab Brush response dropdown with Blend selected; pick a response.
**Expected:** Lists the Medium family; picking a response keeps the Blend tool selected.
**Why human:** Live dropdown layout and pick behaviour are on screen; automated tests assert the family list and the keep-Blend seam in unit/render tests.

### 9. Paint tab with the Blend (SPEC row 9)

**Test:** Open the Paint tab with the Blend tool selected.
**Expected:** Blend strength, Dilution + Relief rows (Emboss, Edge thickness, Pressure thickness) present; Pigment, Blend (pickup), Tip spacing mode hidden.
**Why human:** Live Paint-tab row rendering/order is on screen; automated tests assert the 5-row set and visibility law.

### 10. Undo / redo, leave-reopen, Play Script bake (SPEC row 10)

**Test:** Draw a Blend stroke; undo, redo, leave/reopen, run Play Script bake.
**Expected:** One undo restores colour + relief; replay matches live.
**Why human:** Undo/redo and Play Script bake are live-app flows; the probe replay row asserts engine-level bit-identical replay only.

### 11. Another tool afterwards (SPEC row 11)

**Test:** After a Blend stroke, use Medium / Watercolor / Water / Eraser.
**Expected:** Unchanged — every existing tool and brush baseline byte-identical.
**Why human:** The live no-regression check is user-side; neutral-identity + watercolor-50 compares and the baseline diff assert engine-level identity.

## Gaps Summary

**No gaps found.** Five of the six must-have truths are verified in the codebase against fresh probe runs and reproduced tests (pigment-free pigment suppression and bounded convex deposit, blendWeight/blendSpread mapping, Blend-context visibility + pick seam, replay and baseline identity, o78 deletion + rebuilt blender probe). The sixth truth — the Medium relief/edge/tip passes plus "adds no water and pushes no fluid, including over wet watercolor" — is present and wired: the shared brush relief/edge/tip passes are behaviourally exercised by the probe `reliefDeposit` row, and the no-water/no-push guards are wired in `Engine.ts` and source-pinned by `blender.test.ts`. But no probe or test runs an active Blend stroke over a wet watercolor field, so the wet-watercolor clause is marked ⚠️ PRESENT_BEHAVIOR_UNVERIFIED (`behavior_unverified: 1`) and routed to human verification (item 5). The 11 SPEC live acceptance UAT rows remain PENDING (artist sign-off; never marked passed). The status is therefore `human_needed`, not `passed`.

## Verification Metadata

**Verification approach:** Goal-backward (quick-task PLAN must_haves; ROADMAP has no phase entry for a quick task)
**Must-haves source:** 261226-qeu-PLAN.md frontmatter (6 truths, 6 artifacts, 5 key_links)
**Automated checks:** 9 reproduced (blender.test.ts 31, harness.test.ts 249, full package vitest 1860 passed, package run check, app tsc, app view vitest 156, fresh blender probe + compare, fresh neutral-identity run + compare, fresh watercolor-50 run + compare) + o78 symbol scan, debt-marker scan, SKILL.md keyword greps
**Human checks required:** 11 (SPEC live UAT rows PENDING) + 1 behaviour-unverified truth (maps to UAT row 5)
**Re-verification:** No — initial verification

---

_Verified: 2026-12-26T22:03:19Z_
_Verifier: Claude (gsd-verifier)_
