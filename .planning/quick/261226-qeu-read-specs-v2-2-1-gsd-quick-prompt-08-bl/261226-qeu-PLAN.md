---
phase: 261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/blendLaw.ts
  - packages/efx-watercolor/src/playground/blenderLaw.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/motionLayer.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/engine/deposit.ts
  - packages/efx-watercolor/src/engine/fluid.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/brushToolFamily.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/brushToolFamily.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
  - app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts
  - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md
autonomous: true
requirements:
  - qeu-01
  - qeu-02
  - qeu-03
  - qeu-04
  - qeu-05
  - qeu-06
  - qeu-07
  - qeu-08
estimate:
  tokens: 60000
  raw_tokens: 120000
  tasks: 3
  confidence: high
assumption_delta_decision:
  primary_noun: "the Blend tool's stroke law (the Medium surface-bristle stroke with palette pigment suppressed)"
  decision: no-change
  rationale: "The 2026-12-25 artist ruling replaces the Blender's bespoke o78 dab law with the EXISTING Medium surface-bristle stroke behind one per-dab blend switch: no second stroke stack is added, no field becomes optional, the two canonical params (blendStrength, dilution) keep their defaults and gain one named mapping (blendWeight through pickupResponse, blendSpread), and the o78 symbols are deleted outright rather than kept alongside. Existing tools, brushes and non-blend baselines stay byte-identical."
must_haves:
  truths:
    - "A Blend stroke executes the selected Medium surface-bristle brush stroke with palette pigment suppressed: carried colour is a convex combination of pre-stroke canvas colour, post colour magnitude never exceeds the pre-stroke maximum, and blank paper stays blank (no push, no bleach, no darkening)."
    - "blendStrength is the blend weight (0 = stroke inert — no touch, no snapshot, no draw; 100 = full) and dilution is the footprint spread (1 + 0.5 * dilution, so 100 = 1.5x the brush radius), both driving the one Medium stroke law."
    - "The Blend stroke keeps the Medium relief/edge/tip passes (Emboss, Edge thickness, Pressure thickness) and adds no water and pushes no fluid, including over wet watercolor."
    - "In Blend context the Brush response dropdown lists the Medium family (every non-watercolor preset) and picking one keeps Blend selected; the Paint tab shows Blend strength, Dilution and the Relief rows while Pigment, pickup Blend, Refill, viscosity, drying/noise/fibers/watercolor rows and the Tip spacing mode switch stay hidden; the Top bar shows Brush size, Blend strength and Dilution only."
    - "Recorded Blend strokes replay/bake bit-identically, and every other tool and brush baseline is byte-identical (neutral-identity and watercolor-50 probe digests unchanged)."
    - "The o78 Vogel-disk border-blend law is fully deleted (blenderLaw.ts, its five programs, the blenderSnap target, bindBlenderFootprint, the shader section) and the rebuilt blender probe scene pins border mix with bounded colour, gather structure, relief deposit + edge ridge, shared gather coverage, replay digest and screen digest."
  artifacts:
    - packages/efx-watercolor/src/playground/blendLaw.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "uBlend uniform on bristleCarrierFS, bristleDepositFS, bristleCoverFS, bristleCoverLayerFS, gated by this.dabBlend set in stamp()"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/blendLaw.ts
      via: "radius() case 'blender' multiplies by blendSpread(dilution); carrierPass and bindGather pass pickupResponse(blendWeight(blendStrength))"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/view/brushToolFamily.ts
      via: "selectAquarelleTip keeps 'blender' when paintToolForTip(nextId) === 'brush'; selectAquarellePaintTool has a 'blender' landing branch"
    - from: app/src/components/physic-paint/view/aquarelleParamVisibility.ts
      to: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      via: "blender arm returns blendStrength + dilution + group 'relief' rows; responseVisible includes 'blender'"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/baselines/blender.json
      via: "rebuilt blender scenario recorded into baselines/blender.json and checked by run.mjs --gate blender / compare.mjs blender and harness.test.ts"
---

<objective>
Replace the Blend tool's o78 Vogel-disk border-blend stroke with the selected Medium surface-bristle brush stroke with palette pigment suppressed, per SPECS/v2.2.1/GSD-QUICK-PROMPT-08-blend-pigment-free-medium.md (artist ruling 2026-12-25: the in-place border blend reads as a blur — Blend = pigment-free Medium brush).

Purpose: one stroke law for Blend. The Blend stroke runs the Medium surface-bristle stack end to end — the same carrier, gather, deposit and relief/edge/tip passes, the same load/reservoir/dry law — with palette pigment suppressed so the stroke only carries canvas colour (convex, never darker, blank stays blank, no push, no water added). The o78 border-blend law is deleted outright (clean break).

Output: new packages/efx-watercolor/src/playground/blendLaw.ts; the o78 blender law deleted from Engine/shaders/blenderLaw.ts; deposit.ts blender case made a no-op; blender.test.ts rewritten and every moved literal pin updated; app Blend-context visibility + response-pick seam; rebuilt blender probe scene, re-recorded baselines/blender.json, rewritten harness tests; SKILL.md Blender entry; full gate set green; SUMMARY.md with the 11 SPEC UAT rows PENDING.

The law (settled for this plan):
- §1 Routing — the Blend stroke runs the Medium surface-bristle stack: `case 'blender':` becomes a label directly before the unchanged `case 'brush': {` in stamp(), so the existing sliceBetween anchors ("case 'brush': {" .. "case 'water': {") keep working. First statements in the case: `const blend = s.tool === 'blender';` then `if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0))) break;` (before the unchanged smoothRelief branch, which stays brush-only). Every `s.tool === 'brush'` gate the BLEND stroke must pass is widened to `(s.tool === 'brush' || s.tool === 'blender')`: layerStrokeActive (~1703), impressionMode (~3837), processInput's bristleStroke (~4393), recordEndRadius (~4583), trace's bristleStroke (~4856). Paint-capability gates yes; water/wet gates no.
- §2 No pigment — beginBristles seeds pigment state a/b with zeros when dabBlend; carrierPass passes uRefillRate 0 and zero pigment coefficients; bindGather passes zero pigment coefficients; bristleCarrierFS declares `uniform float uBlend;` and sets `wet = mix(wet, 1.0, uBlend)` and forces pickup 1.0 on the first dab (`uBlend > 0.5 && uTravel <= 0.0` — first-dab canvas seed); deposit stays the convex lerp; the three gather consumers (bristleDepositFS, bristleCoverFS, bristleCoverLayerFS) declare `uniform float uBlend;`, smear with mix(wetAt(vUv), 1.0, uBlend) and gate `a` by the solid-paint ramp under uBlend so carried colour never lands on blank paper; bristleInk snapshots whenever dabBlend (blendStrength > 0); smear kept; load/reservoir/dry law = the brush's; the canWake gate (hasPaint || wetPeak > 0) stays. BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL source stays byte-identical.
- §3 Relief/edge/tip — the Medium's own passes run unchanged (bristleReliefPass with uReliefEdge / uEdgePress / ridgeAmount / uTiltAcross, emboss / reliefEdge / reliefPressure, replace erode, level/burial, solidPressureRadius, tip gather + SolidTuning rows). Only the gather wet argument and the deposit/cover gates change.
- §4 Controls — blendStrength is the blend weight: blendWeight(w) = clamp01(w) fed through pickupResponse into BOTH carrier uPickupRate and gather uSmear (0 = inert — the case guard breaks first so no touch/snapshot/draw/rng; 0.5 -> 0.625; 1 -> 2). Dilution is the spread: blendSpread(d) = 1 + 0.5 * clamp01(d) multiplying the brush radius in radius() case 'blender'. Do not reuse Medium's pickup/refill rows.
- §5 Visibility/seam — Top bar (Blender): Brush size, Blend strength, Dilution ONLY. Paint tab (Blender): Tool dropdown (Blend), Brush response dropdown listing the Medium family (every non-watercolor preset), compact tip picker, Brush size, Blend strength, Dilution, and the Relief group rows (Emboss, Edge thickness, Pressure thickness — shared Medium keys/values). Hidden: Pigment (load), Blend (pickup), Refill, Viscosity, drying/noise/fibers/watercolor rows, fixed Opacity/Grain rows, Tip spacing mode switch. Response pick from Blend context returns to Blend, not Medium. Render tab SolidTuning stays document-wide.
- §6 Probe/parity — blender scene rebuilt on a surface (Medium) preset; rows: blank inert; border blend along a red|blue border mixes the border with bounded colour (post colour magnitude <= pre max) and no darkening; gather structure present (lane / tip-texture structural measure — NOT an isotropic blur); relief deposit + edge-thickness ridge; colour and relief share gather coverage; replay digest equality; live screen digest. Neutral-identity and watercolor-50 baselines stay byte-identical; re-record blender.json from the run.
- §7 Docs — SKILL.md Blender entry + description keywords rewritten to the pigment-free Medium law (supersedes the o78 blur law).

Requirement map:
- qeu-01: routing + case 'blender' seam + gate sweep + dabBlend field (Task 1)
- qeu-02: pigment-free reservoir, uBlend uniforms, convex bounded deposit, blank gate, wake gate (Task 1)
- qeu-03: relief/edge/tip untouched, o78 blender law fully deleted, deposit.ts no-op, fluid.test.ts (Task 1)
- qeu-04: blendStrength = blend weight, dilution = spread in blendLaw.ts + radius() + carrierPass/bindGather + params.ts JSDoc (Task 1)
- qeu-05: Top bar + Paint tab visibility, Medium-family response dropdown, selectAquarelleTip / selectAquarellePaintTool seam, app tests (Task 2)
- qeu-06: probe rebuild, baseline re-record, harness tests, parity gates (Task 3)
- qeu-07: SKILL.md Blender entry + keywords (Task 3)
- qeu-08: full gate set + SUMMARY.md with the 11 SPEC UAT rows PENDING (Task 3)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@SPECS/v2.2.1/GSD-QUICK-PROMPT-08-blend-pigment-free-medium.md
@.planning/quick/261225-o78-blender-border-blend-replace-the-motion-/261225-o78-PLAN.md
@.planning/quick/261225-o78-blender-border-blend-replace-the-motion-/261225-o78-SUMMARY.md
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/blenderLaw.ts
@packages/efx-watercolor/src/playground/params.ts
@packages/efx-watercolor/src/playground/blender.test.ts
@packages/efx-watercolor/src/engine/deposit.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/harness.test.ts
@packages/efx-watercolor/probe/medium-engine/baselines/blender.json
@app/src/components/physic-paint/view/aquarelleParamVisibility.ts
@app/src/components/physic-paint/view/brushToolFamily.ts
@app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
@app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@.claude/skills/efx-studio-paint/SKILL.md

Anchor spot-check verified at HEAD aa0df5faa (branch dev) — line numbers may drift a few lines; grep the exact identifier to relocate:

- packages/efx-watercolor/src/playground/blenderLaw.ts (119 lines; entire file deleted by Task 1): exports BLENDER_PRESS_MIN 57, BLENDER_DILUTE_SPREAD 60, BLENDER_MIX_RADIUS 67, BLENDER_MIX_TAPS 70, BLENDER_STAMP_EXTENT 80, clamp01 83, blenderSpread 92, blenderWeight 102, blenderCarry 115.
- packages/efx-watercolor/src/playground/shaders.ts: blenderLaw import 25 (deleted); BLENDER_FOOTPRINT 263-311 and blenderSnapFS / blenderAttenFS / blenderReliefAttenFS / blenderDepositFS / blenderReliefFS ~314-400 (deleted); bristleCarrierFS 1069-1230 (uniforms 1073-1095; canvasAt 1102-1108; wetAt 1126-1132; main state 1136; 3-tap canvas 1158-1174; liftGate 1175; own2/can2/cross7/samePaint 1185-1188; liftGate *= 1195; wet 1196; touch 1202-1204; thirst 1206; pickup 1207; refill 1208; carried 1210-1212; level 1219; refill mixes 1220-1222; load 1224-1225; outputs 1227-1229); BRISTLE_GATHER header 1232-1249; gather wetAt 1911-1921 (return line 1920); smoothSmearMean 1944-1948; smearWeight 1949-1955 (`float k = uSmear * wet;` 1950); Gathered struct 2017-2023; gatherBristle 2025-2320 (coverage 2263; inked 2266-2268; filmFade 2276; g.coverage 2277; tipMask 2318); BRISTLE_GATHER = bristleGatherSource(true) 2338; BRISTLE_GATHER_NEUTRAL 2340 (source stays byte-identical); bristleDepositFS 2391-2524 (cull 2399-2402; `float a = clamp(g.coverage, 0.0, 1.0);` 2404; discard 2405; cA/cB 2410-2411; `if (uSmear > 0.0) {` 2412; smearWeight call 2417; snapB solid gate 2422-2423; smooth arm 2430-2497; samePaint 2498-2502; cA/cB mix 2503-2504; mode 1 2510-2511; mode 0 2521-2522); bristleCoverFS 2542-2572 (a 2551; target 2556; `if (uSmear > 0.0) {` 2557; smearWeight call 2558; samePaint 2564-2568; target mix 2569; o0 2571); bristleCoverLayerFS 3130-3173 (`if (uSmear > 0.0 && uSmearSmooth < 0.5) {` 3155; smearWeight call 3156; o0/o1/o2 3166-3172); bristleCarrierBaseFS derives via `.replace()` + replaceWetAt (inherits additions automatically).
- packages/efx-watercolor/src/playground/Engine.ts: `private programs: Record<string, Program>;` 842; dabTiltX/dabTiltY fields 837-838; blenderSnap field 1073; program registrations 1348-1352 (blenderSnap/blenderAtten/blenderReliefAtten/blenderDeposit/blenderRelief); allocateTargets `this.blenderSnap = g.target(...)` 1465; docTargets entry 1550; layerStrokeActive gate 1703; impressionMode 3837; smoothRelief branch 4110 (brush-only — leave); updateCursor `shaped` 4226 (cosmetic — leave); radius() case 'blender' 4320; processInput bristleStroke 4393; recordEndRadius 4583; trace bristleStroke 4856 (+ surfaceStroke 4861); spacingFrac 5115-5120 (already includes blender); stamp() 5090-5465 (`case 'brush': {` 5132; smoothRelief 5137-5158; `const b = this.brush;` 5159; bristle 5165; solidFilm 5170; beginBristles gate 5171-5174; reservoir 5176; dryness 5177; grainThr 5178; conc 5186; norm 5188; amount 5191; basePress 5228; reliefPress 5229; ridgeAmount 5230-5232; reliefAmount 5233-5235; replace 5241; coverAmount 5249; coverDensity 5255; coverRelief 5261; bristleBodyAlpha 5270-5272; contactPr 5280-5282; wet 5283; pigment c 5284; c0 5285; c1 5286; cover block 5287-5305; eachDab 5306; bristleTravel/carrierPass 5317-5328; coverAmount branch 5334; levelActive/directLevel 5342-5348; bristleInk call 5359; else-if 5360-5361; bristleTouch 5365; directLevel draw 5388-5418; else-if 5419; replace erode 5425-5429; bristleReliefPass 5431; negative 5433-5444; brushWet 5447; watercolor dilute 5455-5458; splatVelocity 5463; break 5464-5465); `case 'water': {` 5466; o78 `case 'blender': {` 5490-5570; `case 'lift': {` ~5571; bindBlenderFootprint 5659; beginBristles 5963-6032 (pigment seed a/b 6008-6016; state 6020; shape 6022; uploads/f32ToF16 6027-6031); carrierPass 6098-6198 (uPickupRate 6132; uRefillRate 6133; `const c = this.pigment.coeffs;` 6169; uPigmentA/B 6170-6171; uLevelA/B 6172-6173; uBodyFloor 6189; uBaseA/B 6193-6194; draw/swap 6196-6197); bindGather 6430-6670 (uSmear 6625; comment above it; uSmearPeriodPx 6626; uSmearCap 6627; uSmearSmooth 6631/6641; uLevelA/B 6656-6657; `const pc = this.pigment.coeffs;` 6660; uPigmentA/B 6661-6662; uBodyFloor 6667; uNow 6668; uWetSeconds 6669); bristleInk 6699-6776 (snapshot gate 6708; layer path 6713-6716; gatherProgram('bristleDeposit') 6717; marker 6763-6775); bristleSnapshot 6786-6805.
- Test pin inventory (literal-based tests that move with the code): scattering.test.ts — uPickupRate 724, uRefillRate 732, `scatteringDeposit(` count == 2 + c1 literal 673/701-709, brush slice 710/717, allocateTargets count 22 and its message 752-756 (22 -> 21 after blenderSnap is deleted), spacingFrac 872 (unchanged), wetAt return 1300, uSnapA/uSnapB uniform pins 1306-1307, smearWeight/gather 1343-1357, uSmearSmooth binds 1363-1369, 1395, uSmear guards 1430/1433/1438/1491/1502, smearWeight call 1439, `vec4 snapB = texture(uSnapB, vUv);` 1447, `uniform vec4 uPigmentA;` / `uniform vec3 uPigmentB;` 1481-1482, texture(uSnapA/uSnapB, vUv) counts 1508-1509, bristleInk slice 1700-1707 with snapshot gate 1702, uSnapA/B binds 1718-1719, uSmear literal 1721, ink slice 1749, 1826/1827. coverage.test.ts — sliceBetween 44-56 (throws when an anchor is missing), BRUSH_CASE 73 `sliceBetween(ENGINE, "case 'brush': {", "case 'water': {")`, water/blender/lift slices 286-287 (`sliceBetween(ENGINE, "case 'water': {", "case 'blender': {")` and `"case 'blender': {", "case 'lift': {"`), lift slice 290, cover block 215. relief.test.ts — water slice 565 (same `"case 'water': {", "case 'blender': {"` anchor), brush slice 481/555, smoothRelief 1004, layerStrokeActive 1024, 667/732, 919. layerStrokeActive literal is also pinned at edgeBlur.test.ts 460/463, coverageLifecycle.test.ts 585, motionLayer.test.ts 214 (the exact pinned string ends `&& s.tool === 'brush' && isBristleResponse(this.brush);` on the line after the edgeFade/motionLayer clause). solidMarker.test.ts — 1244 surface count pin `isSurfaceBristleResponse(this.brush)` == 9 (moves to 10; message 'exactly the nine surface gates [HEAD=8 EXPECT==9]') and 1245 family pin == 3 (untouched); counts run on stripComments(Engine.ts). blender.test.ts (704 lines): blenderLaw describe 121, blender shaders 215, Engine wiring 392 (import block 402, radius 425, spacingFrac 431, "case blender between water and lift" 441, carry/spread 454, touch/protect 479, snapshot 495, attenuation 514, deposits 530, bindBlenderFootprint 545, colour-medium only 567, blenderSnap allocation/docTargets 589), params 618, payload/adapter 654, deposit.ts 681. fluid.test.ts — line 10 comment, describe "tool 'blender'" 374-382, ENGINE_TOOLS 389, watercolor rejection 393-403. deposit.ts 425-434.
- packages/efx-watercolor/probe/medium-engine/probe.ts: blenderLaw import 345-353; blender helpers 10125-10230 (BLENDER_SCENE_BRUSH 'round' 10133 — a watercolor preset, must become a surface preset such as 'bristle-round'; blenderStrokeParams 10156, blenderEntry 10167, blenderRun 10187, blenderRunVertical 10198, blenderTap 10208, blenderInternals 10227, blenderWetField 10232, blenderState 10238, blenderBandRect 10244, blenderColumnMass 10255, blenderColumnProfile 10285, blenderBandRead 10326, blenderWetBandRead 10339, blenderRectSums 10357, blenderFieldDigest 10381, blenderRectDigest 10400, blenderLaneSnapshot 10419, blenderLaneDiff 10445, blenderColourMagnitude 10453, blenderChangeMap 10482, blenderMixCensus 10533, blenderMixColumnSplit 10600, blenderMixOverlap 10644); blender scene 16119-16735; scenario dispatch `if (scenario === 'blender') return` 16767; STROKE_COLOR '#2244aa', STROKE_PARAMS 383, TIP_PROBE_ID 'probe/tip-ab', readEdgeDocFields 3873.
- packages/efx-watercolor/probe/medium-engine/harness.test.ts: blender describe 4365-4596 (BLENDER_ROWS 4368-4377; registration + law import pins 4379-4415; helpers + rows 4417-4452; constants equals 4455-4463; thresholds 4464-4478; blankInert 4481-4493; row evidence 4495-4563; baselines dir list + neutral-identity digests 4565-4595 — d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d).
- packages/efx-watercolor/probe/medium-engine/baselines/blender.json: the o78 capture (447 lines at HEAD) — re-recorded wholesale by Task 3.
- app/src/components/physic-paint/view/aquarelleParamVisibility.ts: blender arm 381-383; brushToolFamily.ts: brushGroupsForTool 32-38; AquarelleGlobalsPanel.tsx: responseVisible 287 (+ comment 284-286; tool menu re-pick 464-466); PhysicsPaintTopBar.tsx: 555/559/560 (embossRowVisible / reliefEdgeRowVisible / reliefPressureRowVisible); aquarelleRecordState.ts: selectAquarelleTip 1439-1480 (rule at 1454), selectAquarellePaintTool 1336-1384, blendStrength/dilution JSDoc 133-143; app tests: aquarelleParamVisibility.test.ts, AquarelleGlobalsPanel.test.ts 1104-1210, PhysicsPaintTopBar.test.ts 575-614 + 901-912, brushToolFamily.test.ts 43/68, PhysicsPaintBrushMenu.test.ts 64, WatercolorBrushLibrary.test.ts 1249, aquarellePresetSelection.test.ts 129.
- .claude/skills/efx-studio-paint/SKILL.md: description line 3 (Blender keywords) and the Blender entry ~175-223 (o78 blur law).

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root. pnpm only (`pnpm --dir <pkg> ...`), never npm. Never start the dev server. Never run vitest in watch mode — always `vitest run` (the app `test` script IS watch mode: never call it).
- 3 tasks; atomic commits are owned by the orchestrator (do not commit yourself).
- No fenced code blocks inside <action>; describe identifiers, signatures, uniforms and behavior in prose.
- The package `run check` (tsc) covers src/**/*.ts only — probe.ts is not type-checked by it and no test imports probe.ts (harness.test.ts reads it as a string). Task 1 deletes blenderLaw.ts while probe.ts still imports it until Task 3 — do not run the full package vitest (which includes probe/medium-engine/harness.test.ts) before Task 3; Task 1 and Task 2 use targeted test paths. Task 3's full vitest run comes after the probe rebuild. The Task 1 `run build` (tsup) covers src only, so it stays green with a stale probe.ts.
- UI copy is never uppercase; no new UI surfaces in this quick. No payload/codec defaults changes (blendStrength 50 / dilution 50 stay). No new dependencies (package.json / lockfile untouched). No `useState` in app code.
- Live UAT rows stay PENDING (artist sign-off) — no done before live UAT; automated verification is not live UAT.
- The blend stroke records with tool 'blender' and its bag; replay/bake must be bit-identical (recorded strokes unchanged — the engine change only alters what new Blend strokes do; do not touch toStudioStroke.ts / engineAdapter.ts, their predicates pin brush|watercolor).
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Blend = pigment-free Medium stroke — blendLaw.ts, the case 'blender' seam + gate sweep, uBlend uniforms, o78 blender law deleted, tests rewritten</name>
  <files>
    packages/efx-watercolor/src/playground/blendLaw.ts,
    packages/efx-watercolor/src/playground/blenderLaw.ts,
    packages/efx-watercolor/src/playground/Engine.ts,
    packages/efx-watercolor/src/playground/shaders.ts,
    packages/efx-watercolor/src/playground/params.ts,
    packages/efx-watercolor/src/playground/blender.test.ts,
    packages/efx-watercolor/src/playground/scattering.test.ts,
    packages/efx-watercolor/src/playground/coverage.test.ts,
    packages/efx-watercolor/src/playground/coverageLifecycle.test.ts,
    packages/efx-watercolor/src/playground/relief.test.ts,
    packages/efx-watercolor/src/playground/motionLayer.test.ts,
    packages/efx-watercolor/src/playground/edgeBlur.test.ts,
    packages/efx-watercolor/src/playground/solidMarker.test.ts,
    packages/efx-watercolor/src/engine/deposit.ts,
    packages/efx-watercolor/src/engine/fluid.test.ts
  </files>
  <behavior>
    - blendLaw.ts exports BLEND_DILUTE_SPREAD = 0.5, clamp01, blendSpread and blendWeight: blendSpread(0) === 1, blendSpread(0.5) === 1.25, blendSpread(1) === 1.5, non-finite -> 1; blendWeight(0) === 0, blendWeight(0.5) === 0.5, blendWeight(1) === 1, non-finite -> 0, out-of-range clamps. Both take the Engine's normalised 0..1 params (params.ts divides the 0..100 sliders by 100 at mapping time).
    - Engine: a `case 'blender':` label sits directly before the unchanged `case 'brush': {` and the first statements inside the block are `const blend = s.tool === 'blender';` and the blend guard: break when blend is true and (the response is not a surface-bristle response, blendStrength <= 0, or the sheet is blank and dry — the canWake condition `this.hasPaint || this.wetPeak > 0`). The old o78 blender case is gone. The smoothRelief branch stays brush-only and is not reached by a blend stroke (smoothRelief is never set for a Blend stroke).
    - The five brush gates accept blender: layerStrokeActive holds for a blender stroke when the edge/motion layer condition holds (and is false under smoothRelief); impressionMode, processInput's bristleStroke and trace's bristleStroke are true for a blender stroke with a surface-bristle response; recordEndRadius records radii for blender. smoothRelief (4110) and updateCursor's `shaped` (4226) stay brush-only. The five gate widenings touch only the tool clause and leave every existing `isBristleResponse(this.brush)` / `isSurfaceBristleResponse(this.brush)` call byte-identical; the stamp() blend guard is one NEW `isSurfaceBristleResponse(this.brush)` site (the tenth), so the solidMarker.test.ts closed-site counts become 10 `isSurfaceBristleResponse(this.brush)` and 3 `isBristleResponse(this.brush)` and that pin moves 9 -> 10 in Task 1.
    - radius('blender', ...) === brushRadius(...) * blendSpread(dilution); spacingFrac('blender') is unchanged.
    - A blend stroke with blendStrength 0, a non-surface response or a blank dry sheet leaves the sheet untouched (guard breaks before the case body — no touch, no snapshot, no draw).
    - Over painted paper: beginBristles uploads all-zero pigment seeds (a and b rows) for the blend and keeps the state/shape rows and the count; carrierPass binds uPickupRate = pickupResponse(blendWeight(blendStrength)), uRefillRate 0, zero pigment coefficients, uBlend 1 for a blend stroke, and keeps the brush branch literals (pickupResponse(this.params.pickup), this.params.refill, this.pigment.coeffs) verbatim; bindGather binds uSmear = pickupResponse(blendWeight(blendStrength)), zero pigment coefficients and uBlend 1 for a blend stroke and keeps the brush literal verbatim. pickupResponse(blendWeight(0.5)) === 0.625, pickupResponse(blendWeight(1)) === 2.
    - bristleCarrierFS declares `uniform float uBlend;`, adds `wet = mix(wet, 1.0, uBlend);` after the wet sample and `if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0;` after the pickup line. bristleDepositFS, bristleCoverFS and bristleCoverLayerFS each declare `uniform float uBlend;` in their own appended uniform section, pass `mix(wetAt(vUv), 1.0, uBlend)` as the smearWeight wet argument, and multiply `a` by `smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0))` under `uBlend > 0.5`, followed by an `a <= 1e-3` discard. BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL stay byte-identical (no uBlend in the gather).
    - bristleInk snapshots when `this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0`.
    - engine stamp: the wet expression is 0 for a blend stroke (so no brushWet and no watercolor dilute arm draws) and the velocity splat is skipped for a blend stroke — the blend adds no water and pushes nothing.
    - o78 removed: blenderLaw.ts does not exist; Engine has no blenderLaw import, no blenderSnap field/target/docTargets entry, no bindBlenderFootprint, no o78 blender case body, no five blender program registrations; shaders.ts has no blender section and no blenderLaw import; allocateTargets allocates 21 targets (was 22) and the docTargets list no longer names blenderSnap.
    - deposit.ts case 'blender' is a no-op: stampTool(sheet, 'blender', ...) leaves wetPixelCount 0, totalPigment 0 and countPigmented 0 (no stampWet, no splatVelocity, no rng draw).
    - params.ts JSDoc for blendStrength describes blendWeight -> pickupResponse (0 = inert, 100 = full) and for dilution describes blendSpread = 1 + 0.5 * dilution (0 = 1x, 100 = 1.5x); no blenderWeight/blenderSpread/blenderCarry/blenderWet mentions; defaults stay blendStrength 50 and dilution 50; the /100 mapping is unchanged.
  </behavior>
  <action>
Per the settled law in <objective> (§1-§4, §7). Work in this order so src stays type-clean:

1. NEW packages/efx-watercolor/src/playground/blendLaw.ts — zero-import leaf module (same shape as the deleted blenderLaw.ts). Header JSDoc: the 2026-12-25 artist ruling — the Blend tool is the selected Medium surface-bristle stroke with palette pigment suppressed (quick 261226-qeu; supersedes the o78 Vogel-disk border blend). Exports: `export const BLEND_DILUTE_SPREAD = 0.5;`; `clamp01(value: number)` (non-finite or <= 0 -> 0, >= 1 -> 1); `blendSpread(dilution: number)` -> 1 + BLEND_DILUTE_SPREAD * clamp01(dilution), non-finite -> 1 (the Engine passes the normalised 0..1 dilution, so 0 -> 1, 0.5 -> 1.25, 1 -> 1.5); `blendWeight(weight: number)` -> clamp01(weight), non-finite -> 0 (the Engine passes the normalised 0..1 blendStrength: 0 -> 0, 0.5 -> 0.5, 1 -> 1).

2. DELETE packages/efx-watercolor/src/playground/blenderLaw.ts entirely.

3. packages/efx-watercolor/src/playground/shaders.ts:
   - Delete the blenderLaw import (line 25) and the whole o78 blender section: BLENDER_FOOTPRINT and the five shader template strings (blenderSnapFS, blenderAttenFS, blenderReliefAttenFS, blenderDepositFS, blenderReliefFS). Nothing later references them.
   - bristleCarrierFS: declare `uniform float uBlend;` in the uniform block (after `uniform float uBodyFloor;` ~1095). Right after the `float wet = (wetAt(pos - tapUv) + wetAt(pos) + wetAt(pos + tapUv)) * (1.0 / 3.0);` line insert `wet = mix(wet, 1.0, uBlend);`. Right after the `float pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75);` line insert `if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0;` (first-dab canvas seed — uTravel is an existing carrier uniform, 0 on the first dab). Leave the rest of the carrier untouched; bristleCarrierBaseFS is derived via .replace() and inherits both lines.
   - Do NOT touch BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL, wetAt, smearWeight, smoothSmearMean or gatherBristle — the neutral gather source stays byte-identical.
   - bristleDepositFS: add `uniform float uBlend;` in its own appended uniform section (beside `uniform int uMode;` / `uniform float uScatter;`). In main, after the existing `float a = clamp(g.coverage, 0.0, 1.0); if (a <= 1e-3) discard;` pair add the blend blank-paper gate as two statements: first `if (uBlend > 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));` then `if (a <= 1e-3) discard;`. Change the smearWeight call's wet argument from `wetAt(vUv)` to `mix(wetAt(vUv), 1.0, uBlend)` so the call reads `smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, mix(wetAt(vUv), 1.0, uBlend))`. Leave the existing `vec4 snapB = texture(uSnapB, vUv);` solid gate inside the smear block, the smooth arm, samePaint and the cA/cB mixes unchanged. uSnapB and uBodyFloor are declared in the BRISTLE_GATHER prelude — do not re-declare them.
   - bristleCoverFS and bristleCoverLayerFS: the same three edits — declare `uniform float uBlend;` in their own appended uniform section (beside `uniform float uCoverTarget;` etc.); insert the same blank-paper gate pair right after their `float a = clamp(g.coverage, 0.0, 1.0); if (a <= 1e-3) discard;`; change the smearWeight wet argument to `mix(wetAt(vUv), 1.0, uBlend)` (cover 2558, coverLayer 3156). Leave target/samePaint/o0/o1/o2 and the uSmear guards untouched.
   - Keep new comments brief and factual (no prose about what NOT to do).

4. packages/efx-watercolor/src/playground/Engine.ts:
   a) Seam + guard: in stamp(), insert a `case 'blender':` label on its own line immediately BEFORE the unchanged `case 'brush': {` line (5132) so the switch falls through. Right after the block's opening brace, before `if (s.smoothRelief)`, insert `const blend = s.tool === 'blender';` and `if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0))) break;` (P is the existing `const P = this.params;` at 5124). The guard's `isSurfaceBristleResponse(this.brush)` is a NEW site — the tenth surface-strict gate — so step 7 moves the solidMarker.test.ts count pin 9 -> 10. Leave the smoothRelief branch and everything after it in place.
   b) Per-dab flag: add `private dabBlend = false;` beside dabTiltX/dabTiltY (~837-838); in stamp() beside `this.dabTiltX = s.tiltX; this.dabTiltY = s.tiltY;` (5127-5128) add `this.dabBlend = s.tool === 'blender';`. Every stamp sets it, so beginBristles, carrierPass, bindGather, bristleInk and the gather consumers read the current dab's flag.
   c) Gate sweep — widen ONLY the tool clause; keep every isBristleResponse/isSurfaceBristleResponse call exactly as written (solidMarker.test.ts pins the closed surface-site counts — these five widenings keep the existing 9 surface / 3 family call sites byte-identical; the only new surface site is the 4a blend guard, which takes the surface count to 10): 1703 layerStrokeActive `&& s.tool === 'brush' && isBristleResponse(this.brush)` -> `&& (s.tool === 'brush' || s.tool === 'blender') && isBristleResponse(this.brush)`; 3837 impressionMode -> `s.tool === 'brush' || s.tool === 'blender'`; 4393 processInput's bristleStroke and 4856 trace's bristleStroke -> `s.tool === 'brush' || s.tool === 'blender'`; 4583 recordEndRadius -> `if (s.tool !== 'brush' && s.tool !== 'blender') return;`. Leave 4110 smoothRelief, 4226 updateCursor `shaped` and spacingFrac 5118-5119 as they are.
   d) radius(): case 'blender' (4320) becomes `return this.brushRadius(pr, speed, widthFactor) * blendSpread(this.params.dilution);`. Replace the blenderLaw import block (74-83) with an import of blendSpread and blendWeight from './blendLaw'.
   e) Wet/splat: at 5283 make `const wet = blend ? 0 : (0.25 + 0.75 * P.water) * (0.7 + 0.3 * pr) * b.water * (0.4 + 0.6 * reservoir);` (the brushWet and watercolor-dilute arms are already gated `wet > 0`); at 5463 add `&& !blend` to the splatVelocity guard. Leave the reservoir/dryness/grainThr/conc/amount/cover/relief/level/replace/tip paths untouched.
   f) beginBristles (5963-6032): inside the per-bristle loop, when `this.dabBlend` write zeros for the two pigment rows (a row 4 zeros at i*4; b row 4 zeros at i*4, alpha included) instead of the palette+jitter seed; keep the state c and shape sh rows, `makeBristles(count, this.rng)`, f32ToF16 and all uploads/swap unchanged.
   g) carrierPass (6098-6198): wrap the pickup/refill binds in a dabBlend if/else, brush literals verbatim in the else branch — if dabBlend: `gl.uniform1f(p.u.uPickupRate!, this.pickupResponse(blendWeight(this.params.blendStrength)));` and `gl.uniform1f(p.u.uRefillRate!, 0);`; else the two existing lines unchanged (this keeps scattering.test.ts' pins at 724/732 valid). Pigment: `const c = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;` with a module-level `const ZERO_PIGMENT = [0, 0, 0, 0, 0, 0, 0] as const;` (or a private readonly field) — the uPigmentA/uPigmentB binds (6170-6171) stay. Add `gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);` among the uniform1f binds (e.g. after uBodyFloor 6189).
   h) bindGather (6430-6670): the uSmear bind (6625) becomes a dabBlend if/else — dabBlend: `gl.uniform1f(p.u.uSmear!, this.pickupResponse(blendWeight(this.params.blendStrength)));`; else the existing line verbatim (keeps the scattering.test.ts 1721 pin). Pigment: `const pc = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;`. Add `gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);` beside uBodyFloor/uNow/uWetSeconds (~6667-6669). Update the comment above 6625 to say the Blend stroke replaces Pickup with the Blend strength weight.
   i) bristleInk (6708): `if (this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0) this.bristleSnapshot(rect);` — a Blend stroke always draws its pre-dab snapshot (the forced first-dab pickup and the gather smear read it); the layer path below inherits the same prologue.
   j) Delete the o78 Blender machinery: the whole `case 'blender': { ... }` block (5490-5570, through its `break; }` before `case 'lift': {`), bindBlenderFootprint (5659), the five program registrations (1348-1352), `this.blenderSnap = g.target(...)` in allocateTargets (1465), the `this.blenderSnap,` entry in docTargets (1550), the blenderSnap field (~1073), and the blenderLaw import. `programs` is a Record<string, Program>, so removing the five keys is type-safe.

5. packages/efx-watercolor/src/engine/deposit.ts: the `case 'blender':` branch (425-434) becomes a comment + `return` — no stampWet, no splatVelocity, no rng draw. Comment: the CPU oracle's Blend is a no-op (the Blend law is an engine-render law on the live sheet). Leave other cases untouched; keep imports only as tsc requires.

6. packages/efx-watercolor/src/playground/params.ts: rewrite the blendStrength and dilution JSDoc (85-101) — blendStrength is the blend weight: blendWeight -> pickupResponse drives the carrier uPickupRate and gather uSmear (0 = inert stroke, 100 = full); dilution is the footprint spread: blendSpread(dilution) = 1 + 0.5 * dilution multiplying the brush radius (0 = 1x, 100 = 1.5x). Remove every blenderWeight / blenderSpread / blenderCarry / blenderWet mention and the o78 law text. Defaults (206-208: 50 / 50) and the /100 mapping (334-335) unchanged.

7. Tests — rewrite to the new truth, never weaken a count silently, and keep count pins exact:
   - packages/efx-watercolor/src/playground/blender.test.ts — rewrite the whole file: (i) blendLaw unit tests (BLEND_DILUTE_SPREAD 0.5, blendSpread 0/0.5/1 -> 1/1.25/1.5, non-finite -> 1, blendWeight 0/0.5/1 -> 0/0.5/1, non-finite -> 0, clamp01 edges); (ii) Engine source pins — the `case 'blender':` label immediately precedes `case 'brush': {`, the `const blend` line and the exact guard text, the dabBlend assignment beside dabTilt, the five widened gates and the untouched 4110/4226 lines, radius case blender with blendSpread, wet 0 and the splat skip, the snapshot gate ternary, the carrierPass if/else (blend pickup + uRefillRate 0 + zero pigment + uBlend 1; brush literals preserved), the bindGather if/else, the beginBristles zero seed, and absence of the o78 names in Engine and shaders (blenderLaw import, the five program registrations, blenderSnap field/target/docTargets, bindBlenderFootprint, the old blender case, the shader blender section); (iii) shader pins — `uniform float uBlend;` in the carrier and in each of the three gather consumers, the wet mix line, the first-dab pickup line, the mix(wetAt(vUv), 1.0, uBlend) smearWeight argument in all three, the blank-gate ramp and the follow-up discard in all three, BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL still free of uBlend and wetAt/smearWeight unchanged; (iv) params pins — defaults 50/50, the new JSDoc concepts, no blenderCarry/blenderWeight/blenderSpread mentions in params.ts; (v) deposit.ts pins — the blender branch has no stampWet/splatVelocity and stampTool(sheet, 'blender', ...) leaves wetPixelCount 0, totalPigment 0, countPigmented 0; (vi) payload/adapter pins stay (toStudioStroke.ts and engineAdapter.ts are NOT edited — their tool 'blender' predicates are pinned by their own tests).
   - packages/efx-watercolor/src/playground/scattering.test.ts — update ONLY the moved pins: the snapshot-gate literal (~1702) to the dabBlend ternary form; the deposit texture-count pins (1508-1509): uSnapA stays 1, uSnapB goes 1 -> 2 with a comment naming the blank-paper gate; the smearWeight call literal (1439) to the mix(wetAt(vUv), 1.0, uBlend) form; the allocateTargets count 22 -> 21 and its message (add "261226-qeu deletes the Blender pre-dab snapshot pair, so 21"). Pins 724/732/1721 stay valid because the brush literals are kept verbatim in the else branches.
   - packages/efx-watercolor/src/playground/coverage.test.ts — the "untouched branches" test: the water slice end anchor becomes `case 'lift': {`; drop the blender slice and its assertion (the Blend stroke is the shared brush case, which calls coverageDeposit for non-bristle responses) and retitle to "has no coverageDeposit call in the water or lift branches"; liftCase slice unchanged.
   - packages/efx-watercolor/src/playground/relief.test.ts — line 565: the water slice end anchor becomes `case 'lift': {`.
   - The layerStrokeActive literal pinned in edgeBlur.test.ts (460/463), relief.test.ts (1024), coverageLifecycle.test.ts (585) and motionLayer.test.ts (214): change the pinned second line from `&& s.tool === 'brush' && isBristleResponse(this.brush);` to `&& (s.tool === 'brush' || s.tool === 'blender') && isBristleResponse(this.brush);` (first line unchanged).
   - packages/efx-watercolor/src/engine/fluid.test.ts — line-10 comment and the `tool 'blender'` describe (374-382): stamping 'blender' on a fresh sheet is a no-op — wetPixelCount 0, totalPigment 0, countPigmented 0; keep ENGINE_TOOLS (389) and the watercolor rejection (393-403) unchanged.
   - packages/efx-watercolor/src/playground/solidMarker.test.ts (1244-1245): the surface-gate count pin at 1244 moves 9 -> 10 — the 4a blend guard is the tenth `isSurfaceBristleResponse(this.brush)` site (the count runs on stripComments(Engine.ts)). Append one comment line above the pin naming 261226-qeu (the stamp() Blend guard: a Blend stroke only runs for a surface-bristle response), change the message to `exactly the ten surface gates [HEAD=9 EXPECT==10]` and the assertion to `toBe(10)`. The family-strict pin at 1245 (`isBristleResponse(this.brush)`, 3) stays untouched.
   - If another literal pin breaks from these edits, update the expected literal to the new law with a one-line comment naming 261226-qeu; never remove the assertion.
Do not commit yourself. Report the touched files, the verify output, and every pin you moved with its reason.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts src/playground/scattering.test.ts src/playground/coverage.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/motionLayer.test.ts src/playground/edgeBlur.test.ts src/playground/solidMarker.test.ts src/engine/fluid.test.ts && ! test -e packages/efx-watercolor/src/playground/blenderLaw.ts</automated>
  </verify>
  <done>
blendLaw.ts exists and exports BLEND_DILUTE_SPREAD 0.5, clamp01, blendSpread, blendWeight; blenderLaw.ts is gone; the package build and tsc check pass; the nine touched test files pass with the new pins (blender.test.ts fully rewritten, solidMarker.test.ts surface count pin 9 -> 10); a blend stroke runs the brush case with pigment zeroed, no wet and no splat, uBlend wired through carrier + three gather consumers, and the o78 blender programs/target/case/shader section no longer exist; params.ts and deposit.ts reflect the new law; no count pin was loosened.
  </done>
</task>
<task type="auto">
  <name>Task 2: Blend context visibility + response-pick seam — Medium-family response dropdown, Relief rows on the Paint tab, top bar keeps its three rows, response picks stay on Blend</name>
  <files>
    app/src/components/physic-paint/view/aquarelleParamVisibility.ts,
    app/src/components/physic-paint/view/brushToolFamily.ts,
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx,
    app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx,
    app/src/components/physic-paint/view/aquarelleRecordState.ts,
    app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts,
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts,
    app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts,
    app/src/components/physic-paint/view/brushToolFamily.test.ts,
    app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts,
    app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts,
    app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  </files>
  <action>
Per SPEC §5. No new UI component; change the existing selectors and seams only. All edits are Preact-signals code: compare-then-write, no useState, no render-body signal writes, copy in mixed case.

1. app/src/components/physic-paint/view/brushToolFamily.ts — brushGroupsForTool (32-38): `if (tool === 'brush' || tool === 'blender') return brushGroupOrder.filter((group) => group !== 'watercolor');` (the Blend context lists the Medium family — every non-watercolor preset; brushPresetsForTool derives from it). Update the doc comment.

2. app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx — responseVisible (287) becomes `activeTool === 'brush' || activeTool === 'watercolor' || activeTool === 'blender'`; rewrite the comment at 284-286 (the Blend context shows the Brush response dropdown for the Medium family and keeps the compact tip picker inline). In the tool menu handler (464-466) widen the re-pick medium restore to `wasActive && (id === 'brush' || id === 'watercolor' || id === 'blender')` so re-picking the active Blend tool restores a drifted Medium record to `brushGroupsForTool(id)[0]`.

3. app/src/components/physic-paint/view/aquarelleParamVisibility.ts — the blender arm (381-383) becomes `return AQUARELLE_PARAM_ROWS.filter((row) => (row.blender === true || row.group === 'relief') && row.hidden !== true);` — fixed blendStrength + dilution (both `fixed: true`) plus the Relief group rows emboss, reliefEdge, reliefPressure. `visibleAquarelleParamGroups('blender', ...)` now yields ['relief'] and the visible row count is 5. Update the doc comment at 365-370 (Blender renders its fixed pair plus the Relief group rows). Hidden rows stay hidden: load (Pigment), pickup (Blend), refill, viscosity, drying/noise/fibers/watercolor, the fixed opacity/grain rows, tip spacing mode.

4. app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx — embossRowVisible, reliefEdgeRowVisible and reliefPressureRowVisible (555/559/560) get an `activeTool !== 'blender' &&` prefix (the Relief rows are Paint-tab-only for Blend — without the prefix the widened row law would light the top bar). The blendStrengthRowVisible / dilutionRowVisible binds and the row-law calls stay (source pins in PhysicsPaintTopBar.test.ts). The Blender top bar stays exactly Brush size, Blend strength, Dilution.

5. app/src/components/physic-paint/view/aquarelleRecordState.ts:
   - Rewrite the blendStrength / dilution JSDoc (133-143) to the new law: both are the Blend tool's canonical 0..100 keys (default 50); blendStrength is the blend weight (engine blendWeight -> pickupResponse on carrier pickup + gather smear), dilution widens the shared brush footprint spread (1 + 0.5 * dilution); the Blend stroke is the pigment-free Medium stroke — no water, no push.
   - selectAquarelleTip (1439-1480): replace the tool write at 1454 (`if (nextId !== null) setAquarelleTool(paintToolForTip(nextId));`) with the Blend-preserving rule: when `nextId !== null`, compute `const picked = paintToolForTip(nextId);` then `const keepBlend = aquarelleActiveTool.value === 'blender' && picked === 'brush';` and call `setAquarelleTool(keepBlend ? 'blender' : picked);` — a Medium-family pick in Blend context keeps the Blend tool; a watercolor pick still flips to 'watercolor'; every other context is unchanged. The rule stays before the same-id early return so a re-pick also returns to Blend. (pickAquarelleBrush calls selectAquarelleTip, so this one rule covers the panel dropdown, the brush menu and the brush library.)
   - selectAquarellePaintTool (1336-1384): add a `tool === 'blender'` branch mirroring the 'brush' branch's crossing landing — compute current tip/group; crossing when the current tip is null or its group is 'watercolor', in which case land on `lastBrushFamilyTipId()` via selectAquarelleTip; otherwise remember the current pick; let `group` be the landing group (currentGroup when not crossing); when group is non-null, not 'watercolor' and (crossing || aquarelleSelectedMediumId.value !== group) call `applyAquarelleMedium(group)` then `applyAquarelleBrushDefaults(aquarelleSelectedTipId.value)`; finally `setAquarelleTool('blender')`. Keep the capture/clear calls above and the `if (outgoingTool !== tool) restoreAquarelleToolMemory(tool)` tail unchanged. Update the function's doc bullet list to describe the 'blender' landing.
   - Do NOT edit toStudioStroke.ts or engineAdapter.ts — their tool 'blender' payload predicates are pinned by their own tests.

6. App tests — update every assertion that pins the old Blender visibility/seam and add the new seam coverage:
   - aquarelleParamVisibility.test.ts: the blender key set becomes blendStrength, dilution, emboss, reliefEdge, reliefPressure (5 rows; B_KEYS and the length pins 2 -> 5); the blender-only flag assertions stay; visibleAquarelleParamGroups('blender', ...) is ['relief']; the "hides every paint/fluid row" list keeps load, pickup, refill, pigment, viscosity, drying/noise/fibers/watercolor and adds opacity/grain as still hidden.
   - AquarelleGlobalsPanel.test.ts (1104-1210): the blender now renders the Brush response dropdown (Medium-family presets) and the Relief group rows; update the label list and the source pins (responseVisible includes 'blender'; the blender arm passes row.group === 'relief'); the compact tip picker, Reset and no-Save assertions stay.
   - PhysicsPaintTopBar.test.ts (575-614, 901-912): the Blender top-bar control ids and labels are unchanged (Brush size, Blend strength, Dilution; emboss/relief-edge/relief-pressure absent) — update the source pin proving the relief rows are suppressed through the `activeTool !== 'blender'` prefix.
   - brushToolFamily.test.ts (43/68): brushGroupsForTool('blender') equals brushGroupsForTool('brush') (Medium family, no watercolor); brushPresetsForTool('blender') contains no watercolor-group preset and lists every Medium preset.
   - PhysicsPaintBrushMenu.test.ts (64), WatercolorBrushLibrary.test.ts (1249), aquarellePresetSelection.test.ts (129): each loops over ['water', 'blender', 'lift'] for a no-response/watercolor assertion — re-check each against the new law: Blend now owns the Medium family, so its expectation moves to the Medium-family rule; Water and Lift stay as they are.
   - Add coverage (aquarellePresetSelection.test.ts or aquarelleToolFamily.test.ts): (a) in Blend context, a Medium-family selectAquarelleTip keeps aquarelleActiveTool 'blender' while a watercolor tip flips to 'watercolor'; (b) selectAquarellePaintTool('blender') from a watercolor tip lands on a Medium-family tip and sets 'blender'; (c) from a Medium tip, selecting 'blender' keeps that tip.
   - Run the whole view directory (verify) and fix any other literal pin to the new truth; never delete an assertion.
Do not commit yourself. Report touched files, the verify output and each pin moved.
  </action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && rm -f /tmp/qeu-app-vitest.json && (pnpm --dir app exec vitest run src/components/physic-paint/view --reporter=json --outputFile=/tmp/qeu-app-vitest.json || true) && node -e "const r=JSON.parse(require('fs').readFileSync('/tmp/qeu-app-vitest.json','utf8'));const want=['src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts','src/lib/projectIoFailureDialog.test.ts'];const bad=r.testResults.filter(t=>t.status==='failed').map(t=>t.name.replace(/^.*\/app\//,''));const unexpected=bad.filter(f=>!want.includes(f));if(unexpected.length>0){console.error('unexpected app vitest failing files:',JSON.stringify(unexpected));process.exit(1)}console.log('app vitest: only pre-existing failures',JSON.stringify(bad))"</automated>
  </verify>
  <done>
app tsc passes; the physic-paint view test suite passes except the pre-existing PhysicsPaintReferenceGhost failure; a Blend context renders the Medium-family response dropdown and the Relief group rows on the Paint tab (5 visible rows), the Blend top bar still shows only Brush size, Blend strength and Dilution, a Medium response pick in Blend context keeps Blend selected, and selecting the Blend tool lands on a Medium-family tip.
  </done>
</task>

<task type="auto">
  <name>Task 3: Rebuild the blender probe scene + baselines/blender.json + harness pins, rewrite the SKILL.md Blender entry, run the full gate set, write SUMMARY with the 11 SPEC UAT rows PENDING</name>
  <files>
    packages/efx-watercolor/probe/medium-engine/probe.ts,
    packages/efx-watercolor/probe/medium-engine/harness.test.ts,
    packages/efx-watercolor/probe/medium-engine/baselines/blender.json,
    .claude/skills/efx-studio-paint/SKILL.md,
    .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md
  </files>
  <action>
Per SPEC §6-§7. The package build already carries the new engine (Task 1); probe.ts is read only as a string by harness.test.ts and is not covered by package tsc.

1. packages/efx-watercolor/probe/medium-engine/probe.ts:
   - Replace the blenderLaw import block (345-353) with an import of blendSpread and blendWeight from '../../src/playground/blendLaw' (keep only what the rebuilt helpers use; the BLENDER_* constants no longer exist).
   - Set BLENDER_SCENE_BRUSH (10133) to a Medium surface-bristle preset — 'bristle-round' (a SURFACE_BRISTLE_RESPONSE_IDS member; the old 'round' is a watercolor preset and the Blend guard now rejects it). Rebuild the blender helpers (10125-10230) and the blender scene (16119-16735) around the new law: a Blend stroke = the Medium stroke with pigment off. Keep the scenario dispatch (`if (scenario === 'blender') return` 16767) and the capture's record shape.
   - Probe rows per SPEC §6, each carrying measured evidence and a verdict:
     (i) blankInert — a Blend stroke on a blank sheet changes nothing (digest equality with the pre-stroke sheet; wetPixelCount 0); blendStrength 0 on a painted sheet is inert too.
     (ii) borderBlend — two bordering colour bands tinted red | blue (or the scene's established pair), one Blend stroke along their border at blendStrength 50 / dilution 50: the border mixes (seam colour moves toward the mix) with BOUNDED colour — the post-stroke colour magnitude (probe column mass over the 7 coefficients) never exceeds the pre-stroke maximum (no darkening), the band interiors keep their colour (no bleach), and a blendStrength-0 control stroke leaves the same digest.
     (iii) gatherStructure — a structural measure that proves the gather's lane / tip-texture structure is present along the stroke (per-column variance / lane run contrast — a texture that an isotropic blur cannot produce) and is materially above the blur reference; do NOT reduce this row to an isotropic blur check.
     (iv) reliefDeposit + edgeRidge — a Blend stroke on a relief-bearing sheet deposits the Medium relief and raises the edge-thickness ridge (reliefEdge on) exactly like the Medium stroke (the bristleReliefPass / ridge passes are unchanged); measure the relief column sums and the ridge height at the stroke edge.
     (v) coupled — the colour change map and the relief change map share the gather coverage (overlap of the changed regions).
     (vi) replayDigest — replaying the recorded Blend stroke (the engine's replay/bake path) produces an identical digest (bit-identical).
     (vii) screenDigest — the live render digest matches the recorded baseline screen digest.
   - Thresholds: re-derive per row class from the measured values; never loosen a threshold to pass; record the measured margin in the row evidence. Echo the new law constants the harness expects (BLEND_DILUTE_SPREAD 0.5; drop the o78 constant echo).
   - Re-record the baseline: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` writes /tmp/medium-engine/blender.json; copy that JSON over packages/efx-watercolor/probe/medium-engine/baselines/blender.json; confirm `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` exits 0. Do not touch baselines/neutral-identity.json or baselines/watercolor-50.json (their digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d must stay byte-identical).
2. packages/efx-watercolor/probe/medium-engine/harness.test.ts — rewrite the blender describe (4365-4596) to the new rows, the new law import (blendSpread / blendWeight from blendLaw), the new constants/thresholds echo and the new evidence shapes; keep the baselines dir list + neutral-identity digests block (4565-4595) intact.
3. .claude/skills/efx-studio-paint/SKILL.md — rewrite the description line 3 Blender keywords and the Blender entry (~175-223) to the pigment-free Medium law: Blend = the selected Medium surface-bristle stroke with palette pigment suppressed; the `case 'blender':` label before the brush case, the uBlend uniforms (carrier wet mix, first-dab canvas seed, gather-consumer smear wet mix, blank-paper gate), blendWeight -> pickupResponse on carrier pickup + gather smear, blendSpread in radius(), the Medium relief/edge/tip passes, no water and no splat, the o78 Vogel-disk border blend deleted. Keywords must include blendSpread, blendWeight, uBlend and BLEND_DILUTE_SPREAD, and must drop the o78 keywords (blenderLaw, BLENDER_MIX_RADIUS, BLENDER_MIX_TAPS, BLENDER_STAMP_EXTENT, etc.).
4. Full gates + SUMMARY — run the verify command below (build + check + full package vitest + app tsc + app vitest JSON allow-list + probe blender / neutral-identity / watercolor-50 gates + cargo brush_responses / script_library + SKILL.md keyword greps). Then write .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md: header (quick 261226-qeu, the SPEC path, the law), the requirement map qeu-01..qeu-08, the files touched, the pins moved, the gate outputs, and the SPEC acceptance live UAT table — all 11 rows verbatim, every status PENDING (artist sign-off) — automated verification is not live UAT, so no done before the live UAT passes.
Do not commit yourself.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit && rm -f /tmp/qeu-app-vitest.json && (pnpm --dir app exec vitest run --reporter=json --outputFile=/tmp/qeu-app-vitest.json || true) && node -e "const r=JSON.parse(require('fs').readFileSync('/tmp/qeu-app-vitest.json','utf8'));const want=['src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts','src/lib/projectIoFailureDialog.test.ts'];const bad=r.testResults.filter(t=>t.status==='failed').map(t=>t.name.replace(/^.*\/app\//,''));const unexpected=bad.filter(f=>!want.includes(f));if(unexpected.length>0){console.error('unexpected app vitest failing files:',JSON.stringify(unexpected));process.exit(1)}console.log('app vitest: only pre-existing failures',JSON.stringify(bad))" && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender && node packages/efx-watercolor/probe/medium-engine/compare.mjs blender && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50 && cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses && cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library && grep -q "blendSpread" .claude/skills/efx-studio-paint/SKILL.md && grep -q "blendWeight" .claude/skills/efx-studio-paint/SKILL.md && grep -q "uBlend" .claude/skills/efx-studio-paint/SKILL.md && test -s .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md && grep -q "PENDING" .planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md</automated>
  </verify>
  <done>
probe.ts builds the blender scene on a surface preset with the seven SPEC §6 rows; baselines/blender.json is re-recorded and compare.mjs blender exits 0; neutral-identity and watercolor-50 baselines are untouched and pass; harness.test.ts pins the new rows/constants; SKILL.md carries the pigment-free Medium Blender entry with the new keywords; the full package vitest, app tsc, app vitest allow-list and cargo tests pass; SUMMARY.md lists the 11 SPEC UAT rows PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded stroke bag (tool 'blender', blendStrength / dilution 0..100, brushId) -> Engine stamp() blend guard / blendWeight / blendSpread / radius() | persisted params and the selected Medium response cross into the Blend routing, the footprint spread and the uniform binds |
| Engine -> fragment shaders | uBlend / uSmear / uPickupRate / uRefillRate / uPigmentA,B / uSnapB cross the GL uniform boundary into bristleCarrierFS and the three gather consumers (deposit, cover, coverLayer) |
| app Blend context -> record state | the Brush response dropdown, the tool dropdown and the tip picker drive selectAquarelleTip / selectAquarellePaintTool (which tool stays selected) |
| probe thresholds + evidence -> baselines/blender.json -> harness.test.ts pins | probe evidence is the only automated proof of the Blend law; a loosened pin could hide a pigment leak, darkening or water push |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261226-qeu-01 | Tampering | pigment path on a Blend stroke — beginBristles seed, carrierPass uRefillRate/uPigmentA,B, gather uPigmentA,B | high | mitigate | beginBristles zeroes the a/b pigment rows when dabBlend; carrierPass binds uRefillRate 0 and ZERO_PIGMENT; bindGather binds ZERO_PIGMENT so samePaint is 0 and the lift gate stays open; uBlend 1 never reaches a brush stroke (dabBlend false on every brush stamp); blender.test.ts pins the zero coefficients and the uRefillRate 0 literal; probe borderBlend detects a palette tint |
| T-261226-qeu-02 | Tampering | convex carried colour / blank paper / darkening in the deposit and cover consumers | high | mitigate | carried = convex mix of pre-dab canvas samples (pickup clamp 0.75, first-dab forced pickup 1.0, smear in [0,1]); the blank gate on `a` (uSnapB solid ramp under uBlend) stops carried colour landing on blank paper; probe borderBlend asserts post colour magnitude <= pre max and band keep, blankInert asserts no change, replayDigest asserts determinism |
| T-261226-qeu-03 | Tampering | probe thresholds / baselines after the scene rebuild | high | mitigate | thresholds re-derived per row class from measured values with the margin recorded; baseline re-recorded only from a real run and checked by compare.mjs blender; harness pins constants/thresholds/evidence equal to the committed baseline; neutral-identity and watercolor-50 baselines byte-identical (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d) |
| T-261226-qeu-04 | Tampering | the five widened brush gates leaking onto water / wet arms | high | mitigate | only the tool clause widens on the five gates (existing isBristleResponse / isSurfaceBristleResponse calls stay byte-identical; the one new surface-strict site is the stamp() Blend guard — solidMarker.test.ts count pin moves 9 -> 10, family stays 3); wet = 0 for a blend stroke and the splat guard adds !blend; brushWet and the watercolor dilute arm stay gated wet > 0; smoothRelief (4110) and updateCursor shaped (4226) stay brush-only; probe checks no water added (wetPixelCount 0) |
| T-261226-qeu-05 | Tampering | app visibility / response-pick seam jumping the Blend tool to Medium | medium | mitigate | the Blend-preserving rule applies only when aquarelleActiveTool is already 'blender' and paintToolForTip(nextId) is 'brush' (a watercolor pick still flips to 'watercolor'); selectAquarellePaintTool('blender') lands on a Medium-family tip; top-bar relief rows suppressed through activeTool !== 'blender'; app tests cover Blend pick -> Blend, watercolor pick -> Watercolor, tool landing |
| T-261226-qeu-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies; package.json / lockfile / Cargo.toml untouched; no install step in any task |
</threat_model>

<verification>
- Task 1: pnpm --dir packages/efx-watercolor run build + run check pass; the nine touched package test files pass (blender.test.ts rewritten, scattering / coverage / coverageLifecycle / relief / motionLayer / edgeBlur / solidMarker / fluid pins moved); blenderLaw.ts absent.
- Task 2: pnpm --dir app exec tsc --noEmit passes; the physic-paint view vitest run passes with the allow-list (only the pre-existing PhysicsPaintReferenceGhost test file fails; projectIoFailureDialog stays in the allow-list for the full run).
- Task 3: full package vitest (74 test files: 72 src + 2 probe) passes; app vitest allow-list passes; probe gates: run.mjs --gate blender --scenario blender + compare.mjs blender exit 0 on a freshly re-recorded baseline; neutral-identity compare exits 0 with digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d unchanged; watercolor-50 (--scenario watercolor-50 --size 1080) compare exits 0; cargo test --lib brush_responses and --lib script_library pass; SKILL.md carries blendSpread / blendWeight / uBlend; SUMMARY.md exists with PENDING.
- Probe rows (SPEC §6): blankInert; borderBlend (seam mix, band keep, bounded colour — post magnitude <= pre max, blendStrength-0 control digest equal); gatherStructure (lane / tip-texture structural measure, NOT an isotropic blur); reliefDeposit + edgeRidge; coupled (colour and relief share the gather coverage); replayDigest equality; screenDigest.
- Live UAT (artist, after execution): the 11 SPEC acceptance rows — all PENDING. Automated verification is not live UAT; no done before the live UAT passes.
</verification>

<success_criteria>
- A Blend stroke runs the Medium surface-bristle stroke with palette pigment suppressed: zero pigment seed, uRefillRate 0, zero pigment coefficients on carrier and gather, uBlend 1; carrier wet mix and first-dab canvas seed; gather-consumer smear wet mix and blank-paper gate; no water and no splat; the wake gate (hasPaint || wetPeak > 0) and a blendStrength <= 0 / non-surface / blank guard.
- blendStrength is the blend weight (blendWeight -> pickupResponse on carrier uPickupRate and gather uSmear; 0 inert, 100 full), dilution is the footprint spread (blendSpread = 1 + 0.5 * dilution in radius() case 'blender'); defaults 50 / 50 unchanged.
- The five brush gates accept blender with only the tool clause widened; smoothRelief (4110) and updateCursor shaped (4226) stay brush-only; solidMarker closed-site counts are 10 surface (the stamp() blend guard is the tenth site, pinned in Task 1) / 3 family.
- The o78 blender law is fully deleted (blenderLaw.ts, five programs, blenderSnap field/target/docTargets entry, bindBlenderFootprint, the old case body, the shader blender section and import); allocateTargets count 21; deposit.ts blender case no-op; fluid.test.ts updated; params.ts JSDoc rewritten.
- App: the Blend context shows the Medium-family Brush response dropdown and the Relief group rows on the Paint tab (5 visible rows), the Blend top bar shows only Brush size, Blend strength and Dilution, a Medium response pick in Blend context keeps Blend selected, and selecting the Blend tool lands on a Medium-family tip.
- Probe: the blender scene is rebuilt on a surface preset with the seven SPEC §6 rows; baselines/blender.json re-recorded and compare.mjs blender exits 0; neutral-identity and watercolor-50 baselines byte-identical; harness.test.ts pins the new rows/constants; SKILL.md carries the pigment-free Medium Blender entry and new keywords.
- The full gate set is green and the SUMMARY lists the 11 SPEC acceptance rows PENDING.
</success_criteria>

<assumption_delta_decision>
no-change — the ruling replaces the Blender's bespoke o78 dab law with the EXISTING Medium surface-bristle stroke behind one per-dab blend switch (dabBlend -> uBlend). The identity noun (the Blend tool's stroke law), the two canonical params (blendStrength, dilution, defaults 50 / 50) and the recorded tool 'blender' stay; the Medium response family, relief keys and tip picker are reused rather than duplicated; the o78 symbols are deleted outright, not kept alongside.
</assumption_delta_decision>

<output>
Create `.planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-SUMMARY.md` when done
</output>
