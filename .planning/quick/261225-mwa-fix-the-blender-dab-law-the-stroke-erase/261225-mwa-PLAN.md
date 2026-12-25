---
phase: 261225-mwa-fix-the-blender-dab-law-the-stroke-erase
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/blenderLaw.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/params.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md
autonomous: true
requirements:
  - mwa-01
  - mwa-02
  - mwa-03
  - mwa-04
  - mwa-05
  - mwa-06
estimate:
  tokens: 60000
  raw_tokens: 120000
  tasks: 3
  confidence: low
assumption_delta_decision:
  primary_noun: "the blender dab law (blenderWeight / blenderCarry / the shared footprint mask)"
  decision: no-change
  rationale: "The repair changes neither the identity model nor the field set: the single dab carrier (snapshot -> attenuate -> re-deposit) keeps its noun and its lanes; dilution stops being a per-dab multiplier and becomes a uniform spread of the same mask (a numeric law change, not a singular->plural / required->optional / derived->chosen transition). Nothing is promoted or added alongside."
must_haves:
  truths:
    - "Mask at source (the erasure fix): blenderDepositFS and blenderReliefFS compute suv = vUv - uOffset FIRST and evaluate the footprint at suv (blenderFootprint(suv, uSpread)); the attenuation shaders evaluate the SAME helper at vUv with the same uSpread. A dab removes strength x f(y) from source texel y and deposits the identical amount at y + uOffset — per-dab mass is conserved for any spacing and lag. A dwell (offset 0) is now an exact identity (attenuation and re-deposit cancel), never an erase."
    - "Dilution = uniform spread of the ONE shared mask (settled candidate c2): blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD x clamp01(dilution) with BLENDER_DILUTE_SPREAD 0.5 (0 -> 1, 50 -> 1.25, 100 -> 1.5); blenderCarry(b, d, p) = blenderWeight(b, p) / blenderSpread(d)^2 is the strength of BOTH attenuation and deposit (one strength, one mask, one offset). A wider footprint at 1/spread^2 per-area weight moves the SAME load over a wider, thinner swath — the watercolor water precedent (pigment conserved, spread), K/S hue untouched (absorbance and S scale identically), never a new pigment, no S-only veil. At dilution 0 spread = 1 and blenderCarry === blenderWeight bit-exact (the tip footprint is 1:1, the brush's own geometry)."
    - "Constants: BLENDER_DILUTE_SPREAD 0.5 replaces BLENDER_DILUTE_GAIN 0.6; BLENDER_STAMP_EXTENT 1.6 -> 2.0 (covers the max footprint 1.5 r plus the 0.35 r motion lag = 1.85 r from the dab centre); BLENDER_LAG_FRAC 0.35, BLENDER_PRESS_MIN 0.35, BLENDER_WATER_MAX 0.45, BLENDER_PUSH 0.25, BLENDER_DWELL_PUSH 0.5, blenderWeight, blenderWet and blenderLag are unchanged."
    - "Probe proves smear-not-erase: smearColour runs lr and rl at blendStrength 100 / dilution 0 AND a default arm at blendStrength 50 / dilution 50; every arm shifts down-stroke and asserts keepFrac inside [keepFracMin 0.85, keepFracMax 1.02] (raised from 0.15; the upper bound says no new pigment appears); movedRelief asserts the same keep band. tipFootprint is reworked off the now-exact-identity dwell tap to a moving-stroke change-magnitude row (dilution 0): the round tip is smooth, the textured tip is holey. baselines/blender.json is re-recorded with pass true and compare.mjs blender exits 0."
    - "Pins and docs: blender.test.ts and harness.test.ts are updated to the new truth without loosening (law numerics, two-argument footprint signature + q scale line + uSpread uniform, suv-before-footprint ordering, Engine carry on both sides + uSpread through bindBlenderFootprint, thresholds/constants echo); .claude/skills/efx-studio-paint/SKILL.md's Blender entry describes the repaired law, the new constants and the probe evidence."
    - "Gates: pnpm --dir packages/efx-watercolor run build + run check + exec vitest run pass; pnpm --dir app run typecheck + exec vitest run pass (2 pre-existing unrelated failing files named in the SUMMARY); cargo brush_responses and script_library pass; probe blender compare exits 0; neutral-identity and watercolor-50 compares stay clean (identity digests unchanged); the live UAT rows stay PENDING in the SUMMARY (artist sign-off)."
  artifacts:
    - "packages/efx-watercolor/src/playground/blenderLaw.ts (blenderSpread, blenderCarry = blenderWeight / spread^2, BLENDER_DILUTE_SPREAD 0.5 replacing BLENDER_DILUTE_GAIN, BLENDER_STAMP_EXTENT 2.0, repaired header/doc comments)"
    - "packages/efx-watercolor/src/playground/params.ts + app/src/components/physic-paint/view/aquarelleRecordState.ts (dilution JSDoc rewritten from the old dilution-gain wording to the spread law; comment-only, no pins)"
    - "packages/efx-watercolor/src/playground/shaders.ts (BLENDER_FOOTPRINT: uniform float uSpread + blenderFootprint(vec2 vUv, float spread) with q /= max(spread, 0.001); blenderAttenFS / blenderReliefAttenFS call (vUv, uSpread); blenderDepositFS / blenderReliefFS compute suv first and evaluate the mask at suv)"
    - "packages/efx-watercolor/src/playground/Engine.ts (case 'blender': carry + spread from blenderLaw, attenuation uAmount = carry on atten and reliefAtten, bindBlenderFootprint(..., spread) binds uSpread on the 4 footprint programs; import block drops the weight helper, adds blenderSpread)"
    - "packages/efx-watercolor/src/playground/blender.test.ts (law pins: blenderSpread + blenderCarry numerics incl. dilution-0 identity; shader pins: signature, q scale, uSpread uniform, mask-at-source order; Engine wiring pins: carry both sides, uSpread bind, import block; BLENDER_FOOTPRINT_UNIFORMS gains uSpread)"
    - "packages/efx-watercolor/probe/medium-engine/probe.ts (thresholds keepFracMin 0.85 + keepFracMax 1.02 + default-arm floors; smearColour opts + default 50/50 arm; movedRelief keepMax; tipFootprint moving-stroke rework + change-map helper; constants echo diluteSpread / stampExtent)"
    - "packages/efx-watercolor/probe/medium-engine/baselines/blender.json (re-recorded: constants {lagFrac 0.35, pressMin 0.35, diluteSpread 0.5, waterMax 0.45, push 0.25, dwellPush 0.5, stampExtent 2.0}, new thresholds, all rows pass, keepFracs ~1 within [0.85, 1.02])"
    - "packages/efx-watercolor/probe/medium-engine/harness.test.ts (blender describe updated: import anchor BLENDER_DILUTE_SPREAD, helper list, constants/thresholds equals, smear default-arm pins, keepFrac upper bounds, tip change-map pins)"
    - ".claude/skills/efx-studio-paint/SKILL.md (Blender entry: mass-conserving mask-at-source law, dilution spread, constants list, probe evidence, keywords)"
    - ".planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md (law + decision + calibration, measured probe evidence, gate results, live UAT rows PENDING)"
  key_links:
    - from: "packages/efx-watercolor/src/playground/blenderLaw.ts blenderCarry / blenderSpread"
      to: "packages/efx-watercolor/src/playground/Engine.ts case 'blender' (atten uAmount, reliefAtten uAmount, dep uStrength, reliefDep uAmount, uSpread)"
      via: "one strength (blenderWeight / spread^2) bound on BOTH attenuation and deposit, one spread bound on all four footprint programs"
    - from: "packages/efx-watercolor/src/playground/shaders.ts BLENDER_FOOTPRINT blenderFootprint(vUv, spread)"
      to: "blenderAttenFS / blenderReliefAttenFS (at vUv) and blenderDepositFS / blenderReliefFS (at suv = vUv - uOffset)"
      via: "uSpread + the same prelude — the mask that attenuated a source texel is the mask that deposits it"
    - from: "packages/efx-watercolor/src/playground/Engine.ts case 'blender' snapshot (blenderSnap = ink.read + fixed; reliefRead blit)"
      to: "blenderDepositFS / blenderReliefFS sampled at suv = vUv - uOffset"
      via: "uOffset (motion lag) shared by colour and relief deposits on one footprint"
    - from: "packages/efx-watercolor/probe/medium-engine/probe.ts smearColour (lr, rl, default 50/50) + movedRelief"
      to: "packages/efx-watercolor/probe/medium-engine/baselines/blender.json thresholds keepFracMin 0.85 / keepFracMax 1.02"
      via: "keepFrac = post.total / pre.total band asserted per arm; harness.test.ts pins the baseline equals the thresholds"
    - from: ".claude/skills/efx-studio-paint/SKILL.md Blender entry"
      to: "packages/efx-watercolor/src/playground/blenderLaw.ts constants + the five blender shaders"
      via: "one skill law block naming the constants, the mask-at-source rule and the dilution spread"
---

<objective>
Repair the Blender dab law so the stroke SMERS instead of erasing (UAT row 1 failed: "it looks more like an eraser instead of blender"). Only the dab law is broken — seat, visibility, payload/codec, Rust guards, the probe scene and the skill doc landed with quick 261225-hvk and stay as they are.

Purpose: the delivered dab lost mass on every dab, twice over: (1) blenderDepositFS / blenderReliefFS evaluated the footprint mask at the DESTINATION vUv while sampling the snapshot one motion lag back (suv = vUv − uOffset) — the mask that attenuated a source texel was not the mask that deposited it (probe baseline keepFrac 0.2446 lr, 0.246 rl, 0.2294 relief at 100/0 — the 0.15 floor was far too low to catch it); (2) blenderCarry = w × (1 − 0.6·dilution) subtracted ~15% of the pigment per dab at the default Dilution 50. Dabs overlap ~14× per pass (round brush spacing 0.14·r), so the loss compounded: a default 50/50 sweep left ~2% of the pigment. A 1D simulation (r = 1, spacing 0.14, lag 0.35, 25 dabs over 3.57 r) put the old default at keepFrac 0.017 and the mask-at-source repair at 0.997 (dilution 0) / 0.9999 (50/50 with the spread law below).

Output: the mass-conserving dab law (mask at the source uv on both colour and relief; dilution as a uniform spread of the shared mask), the Engine wiring (carry on both sides + uSpread), the probe proof at default 50/50 and dilution 0 with raised keepFrac pins and a re-recorded baseline, the reworked tip-footprint row, updated unit/harness pins, the skill doc, and the full gates — live UAT rows PENDING.

The repaired law (settled for this plan):
- Mask at source (fix 1): in blenderDepositFS and blenderReliefFS compute vec2 suv = vUv - uOffset FIRST, then float f = blenderFootprint(suv, uSpread) — the deposited mask is the mask that attenuated the source texel. The attenuation shaders keep evaluating at vUv with the same helper and spread. A dab removes strength·f(y) from source texel y and deposits exactly that at y + uOffset: per-dab mass is conserved at any spacing/lag. A dwell (offset 0) becomes an exact identity (attenuation and re-deposit cancel) — never an erase.
- Dilution = uniform spread of the ONE shared mask (fix 2; settled candidate c2). blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD · clamp01(dilution), BLENDER_DILUTE_SPREAD = 0.5 → 1 at dilution 0, 1.25 at 50, 1.5 at 100. blenderCarry(blendStrength, dilution, pressure) = blenderWeight(blendStrength, pressure) / blenderSpread(dilution)² is the strength of BOTH attenuation and deposit. Widening the footprint scales its area by spread², so dividing the per-area weight by spread² keeps the moved load equal to the undiluted dab — a wider, thinner smear. This is the watercolor water precedent (§2: "the pigment strength drops with the dilution amount … the watercolor water model is the precedent, never a new pigment"): water spreads, pigment is conserved. Hue is untouched because every absorbance coefficient and S scale identically per texel (no K-only gray veil). At dilution 0 spread = 1 and blenderCarry === blenderWeight bit-exact — the tip footprint is 1:1, the brush's own geometry (§3 "the footprint geometry stays the brush's": the tip mask, aspect, rotation, roughness and paper grain still govern it; dilution only scales it uniformly).
- Rejected candidates (recorded for the decision log): (a) scale attenuation and deposit together without spreading — mass-conserving but dilution collapses into a second Blend-strength slider (both just scale the same weight; no distinct dilution axis); (b) lighten via the scattering S lane — adding S alone shifts K/S toward a pale/gray veil, changes hue, reads as adding white, not water; (c) spread the deposit only while the attenuation keeps the tip-narrow mask — kernel mismatch per dab; the 1D sim collapses (keep 0.035 at 50/50, 0.016 at 100/100).
- Calibration: 1D sim keepFrac — old law default 50/50: 0.017; mask-at-source + spread both sides: 0.9999 at 50/50 AND 100/100; mask-at-source only at dilution 0: 0.9967. No new pigment; no new snapshot lane (blenderSnap = ink.read + fixed, relief blit into reliefRead, S lane included as shipped); blend strength is untouched (blenderWeight stays clamp01(blendStrength) × (BLENDER_PRESS_MIN + (1 − BLENDER_PRESS_MIN) × clamp01(pressure))); BLENDER_STAMP_EXTENT 1.6 → 2.0 (max footprint 1.5·r + lag 0.35·r = 1.85·r from the dab centre; dabRect / srcRect / spanRect all read the constant, their Engine literals do not change).
- Probe proof: smearColour adds a default arm (blendStrength 50, dilution 50) beside lr/rl (100/0); every arm must shift down-stroke AND keep keepFrac inside [0.85, 1.02]; movedRelief asserts the same keep band; tipFootprint is reworked off the dwell tap (now an exact identity under mask-at-source) to a moving-stroke change-magnitude row at dilution 0.
- Not touched: seat, visibility, payload/codec, Rust guards, params, the blender snapshot target, the watercolor-mode wet/push arms.

Requirement map:
- mwa-01: mask-at-source in blenderDepositFS + blenderReliefFS (Task 1)
- mwa-02: dilution spread law (blenderLaw) + uSpread wiring through the prelude and Engine (Task 1)
- mwa-03: probe default 50/50 arm + raised keepFrac pins + re-baseline (Task 2)
- mwa-04: tipFootprint moving-stroke rework + change-map instrument (Task 2)
- mwa-05: unit + harness pins updated without loosening + skill doc (Task 1 + Task 2 + Task 3)
- mwa-06: full gates + SUMMARY with live UAT rows PENDING (Task 3)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@packages/efx-watercolor/src/playground/blenderLaw.ts
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/blender.test.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/harness.test.ts
@packages/efx-watercolor/probe/medium-engine/baselines/blender.json
@.claude/skills/efx-studio-paint/SKILL.md
@.planning/quick/261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re/261225-hvk-SUMMARY.md
@SPECS/v2.2.1/GSD-QUICK-PROMPT-03-relief-blender.md

Anchor spot-check verified at HEAD 2058049bd (branch dev) — line numbers may drift a few lines; grep the exact identifier to relocate:

- packages/efx-watercolor/src/playground/blenderLaw.ts (93 lines): header comment 1-32 (describes the old dilution law — rewrite); constants 35-53 (BLENDER_LAG_FRAC 35, BLENDER_PRESS_MIN 38, BLENDER_DILUTE_GAIN 41, BLENDER_WATER_MAX 44, BLENDER_PUSH 47, BLENDER_DWELL_PUSH 50, BLENDER_STAMP_EXTENT 53); clamp01 56-58; blenderWeight 65-68; blenderCarry 75-78; blenderWet 84-87; blenderLag 90-92.
- packages/efx-watercolor/src/playground/shaders.ts: BLENDER_FOOTPRINT 254-298 — uniform block 254-259 (`uniform float uAspect, uRadius, uTipAspect, uRound, uGrain, uGrainThr;` 255, `uniform float uRough, uJitter;` 256, `uniform float uTipRotation;` 257, `uniform vec2 uPoint, uAxis;` 258, `uniform float uTipBlur, uTipSample;` 259), helper signature 263 `float blenderFootprint(vec2 vUv){`, q build 264-266 (`q.y /= uTipAspect;` 266), tip-space rotation 269-270, discard gate 271, tip read 274-286, re-threshold 289-291, round 292-293, f 294, paper grain 295-296, return 297. blenderAttenFS 313-322 (call at 319); blenderReliefAttenFS 325-332 (call at 330); blenderDepositFS 336-348 (call 344, suv 345, o0 346, o1 347); blenderReliefFS 351-360 (call 358, o0 359).
- packages/efx-watercolor/src/playground/Engine.ts: blenderLaw import 71-82 (BLENDER_DWELL_PUSH … blenderWet; blenderWeight is at 80); case 'blender' 5493-5594 — `const w = blenderWeight(P.blendStrength, pr);` 5509, `const carry = blenderCarry(P.blendStrength, P.dilution, pr);` 5510, `const wetAmt = blenderWet(P.dilution);` 5511, spanRect 5526, dabRect 5535, srcRect 5536, `this.bindBlenderFootprint(atten, dx, dy, dr, angle, dryness, grainThr);` 5552 (reliefAtten 5558, dep 5564, reliefDep 5572), `gl.uniform1f(atten.u.uAmount!, w);` 5553, `gl.uniform1f(reliefAtten.u.uAmount!, w);` 5559, `gl.uniform1f(dep.u.uStrength!, carry);` 5566, `gl.uniform1f(reliefDep.u.uAmount!, carry);` 5574; bindBlenderFootprint 5681-5686 (`this.bindFootprint(p, x, y, r, angle, 0, grain, grainThr);` 5682, uTipBlur 5684, uTipSample 5685).
- packages/efx-watercolor/src/playground/blender.test.ts (591 lines): imports 22-34 (BLENDER_DILUTE_GAIN 23, blenderCarry 30, blenderWeight 32); uniform helpers 89-94 (BLENDER_FOOTPRINT_UNIFORMS 94); PAPER_GATE / ROTATION_FORMULA 96-97; TIP_SAMPLER_PINS 100-112; law describe 118-184 (constants 120-126; blenderWeight 129-147; blenderCarry 149-168; blenderWet 170-177; blenderLag 179-183); shader describe 190-298 (BLENDER_FOOTPRINT pins 202-222 — signature pin 213, `float f = blenderFootprint(vUv);` pins 238 / 252 / 268 / 283, `vec2 suv = vUv - uOffset;` 269, `o0 = texture(uSnapA, suv) * (uStrength * f);` 270, relief o0 284); Engine wiring describe 304-498 (import block slice 314-328, computes 359-371 — lines 361-364, spanRect 373-387, snapshot 389-407, attenuation 409-420 — w binds 413-414, deposit 422-434, bindBlenderFootprint 436-446, watercolor arms 448-473, resources 475-497).
- packages/efx-watercolor/probe/medium-engine/probe.ts: blenderLaw import 344-356 (BLENDER_DILUTE_GAIN 345, … blenderWeight 355); blenderLossMap 10449-10501 (BlenderLossMap interface ~10436-10447; holeShare 0.35 at 10459, hole rule 10492); blender scene 16140-16572 — paint/sweepEntry 16140-16172 (sweepEntry 16157-16172), thresholds 16174-16188 (keepFracMin 0.15 at 16177), blankInert 16190-16220, smearColour 16225-16252 (pass 16243-16247), movedRelief 16257-16279 (pass 16272-16278), coupled 16284-16329, tipFootprint 16331-16391 (tipArm 16335-16365, blenderTap 16350, blendStrength 100 / dilution 100 at 16352, pass 16384-16390), watercolorPush 16396-16463, replay 16465-16518, screen 16520-16538, rows 16540-16549, blenderCapture 16550-16571 (constants echo 16552-16560: diluteGain 16555, stampExtent 16559).
- packages/efx-watercolor/probe/medium-engine/harness.test.ts: blender describe 4365-4573 — BLENDER_ROWS 4368-4377; registration + law import pins 4379-4415 (import anchor 4397 `PROBE.indexOf('import {\n  BLENDER_DILUTE_GAIN,')`, names list 4400-4414); helpers + rows 4417-4452 (helper list 4418-4431); constants equals 4455-4463 (diluteGain 4458, stampExtent 4462); thresholds equals 4464-4478 (keepFracMin 4467); blankInert 4481-4493; row evidence 4495-4540 (smear 4497-4501, relief 4504-4509, coupled 4510-4520, tip 4521-4525, push 4528-4533, replay 4534-4539); baselines dir list + identity digests 4542-4572.
- packages/efx-watercolor/probe/medium-engine/baselines/blender.json: constants 24-32; thresholds 33-47; smearColour lr keepFrac 0.2446 / rl 0.246 (pre peak 50.208 / total 908.54 → post peak 7.111 / total 222.18); movedRelief keepFrac 0.2294 (total 52.57 → 12.06); coupled shifts 0.0267 / 0.0282; tipFootprint round holeFraction 0 / textured 0.7719 / covRatio 10.1005; watercolorPush wetKeepFrac 0.9421 / mixWidthGain 20; replay laneDiff all 0; screen differingBytes 357; pass true; verdict "MEDIUM-ENGINE CAPTURED".
- .claude/skills/efx-studio-paint/SKILL.md: description line 3 (Blender keywords); Blender entry ~174-205 (constants list 189-193; probe sentence ~201-205).
- The SPECS contract in force: SPECS/v2.2.1/GSD-QUICK-PROMPT-03-relief-blender.md — §2 dilution ("the pigment strength drops with the dilution amount (the watercolor water model is the precedent), never a new pigment appears"), §3 ("blendStrength and dilution modulate the smear intensity only — the footprint geometry stays the brush's"), colour + relief coupled on the same footprint and the same motion offset.

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root. pnpm only (`pnpm --dir <pkg> ...`), never npm. Never start the dev server. Never run vitest in watch mode — always `vitest run` (the app `test` script IS watch mode: never call it).
- 3 tasks, atomic commits owned by the orchestrator (do not commit yourself).
- No fenced code blocks inside <action>; describe identifiers, signatures and behavior in prose. Comment-text discipline: never write a literal a negative acceptance pin looks for verbatim inside an <action> body.
- The package `run check` (tsc) covers src/**/*.ts only — probe.ts is not type-checked by it, so probe.ts may keep its old blenderLaw import until Task 2 (vitest does not import probe.ts either; harness.test.ts only reads it as a string). Task 3's full vitest run comes after Task 2's probe update.
- Live UAT rows stay PENDING (artist sign-off) — no done before live UAT.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Mass-conserving blender dab law — blenderSpread / blenderCarry, mask-at-source deposits, uSpread wiring through the prelude and Engine</name>
  <files>
    packages/efx-watercolor/src/playground/blenderLaw.ts,
    packages/efx-watercolor/src/playground/blender.test.ts,
    packages/efx-watercolor/src/playground/shaders.ts,
    packages/efx-watercolor/src/playground/Engine.ts,
    packages/efx-watercolor/src/playground/params.ts,
    app/src/components/physic-paint/view/aquarelleRecordState.ts
  </files>
  <behavior>
    - blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD * clamp01(dilution): 0 -> 1, 0.5 -> 1.25, 1 -> 1.5; out-of-range clamps (2 -> 1.5, -1 -> 1); non-finite -> 1.
    - blenderCarry(b, 0, p) === blenderWeight(b, p) bit-exact (division by spread 1); blenderCarry(1, 1, 1) close to 1 / 2.25; blenderCarry(1, 1, 0) close to 0.35 / 2.25; blenderCarry(0.5, 0.5, 0.5) close to blenderWeight(0.5, 0.5) / 1.5625; blenderCarry(b, d, p) === blenderWeight(b, p) / (blenderSpread(d) ** 2) over a dilution grid; monotone non-increasing in dilution; non-finite dilution -> 0.
    - blenderWeight, blenderWet, blenderLag, clamp01 and BLENDER_LAG_FRAC / BLENDER_PRESS_MIN / BLENDER_WATER_MAX / BLENDER_PUSH / BLENDER_DWELL_PUSH are unchanged; BLENDER_DILUTE_SPREAD is 0.5; BLENDER_STAMP_EXTENT is 2.0.
    - blenderFootprint takes (vec2 vUv, float spread), declares uniform float uSpread in the prelude, and scales q by 1 / max(spread, 0.001) after q.y /= uTipAspect and before the tip-space rotation and the discard gate.
    - blenderDepositFS and blenderReliefFS compute vec2 suv = vUv - uOffset BEFORE the footprint, evaluate float f = blenderFootprint(suv, uSpread), and multiply the snapshot sampled at suv by the strength and f.
    - blenderAttenFS and blenderReliefAttenFS call blenderFootprint(vUv, uSpread).
    - Engine case 'blender': const carry = blenderCarry(P.blendStrength, P.dilution, pr); const spread = blenderSpread(P.dilution); attenuation uAmount is carry on both atten and reliefAtten; bindBlenderFootprint takes spread last and binds uSpread on all four footprint programs.
  </behavior>
  <action>
    Repair the Blender dab law (quick 261225-mwa): the stroke must smear, never erase. Two defects are fixed together — (1) the deposit shaders evaluated the footprint at the destination vUv while sampling the snapshot at suv = vUv - uOffset (mask/sample misaligned: every dab lost a share of the load even at dilution 0, probe keepFrac 0.2446); (2) the dilution gain subtracted 15% of the carry per dab at Dilution 50, and ~14 overlapping dabs per pass compounded both into ~2% retention. The settled dilution design is the uniform spread of the ONE shared mask (candidate c2): widening the footprint scales its area by spread^2, so dividing the per-area strength by spread^2 keeps the moved load equal to the undiluted dab — a wider, thinner smear (the watercolor water precedent: pigment conserved, spread; hue untouched because every absorbance coefficient and S scale identically).

    blenderLaw.ts:
    - Replace the BLENDER_DILUTE_GAIN constant (0.6) with BLENDER_DILUTE_SPREAD = 0.5 (dilution 100 -> spread 1.5), and raise BLENDER_STAMP_EXTENT from 1.6 to 2.0 (max footprint 1.5 r plus the 0.35 r motion lag = 1.85 r from the dab centre). Rewrite the module header comment to the repaired law: mask at the source uv, attenuation and deposit share one strength, dilution = uniform spread, no new pigment.
    - Add blenderSpread(dilution): non-finite -> 1; else 1 + BLENDER_DILUTE_SPREAD * clamp01(dilution).
    - Rewrite blenderCarry(blendStrength, dilution, pressure): non-finite dilution -> 0; else blenderWeight(blendStrength, pressure) / (blenderSpread(dilution) squared). At dilution 0 spread is 1 and the result equals blenderWeight bit-exact.
    - Keep blenderWeight, blenderWet, blenderLag, clamp01 and BLENDER_LAG_FRAC / BLENDER_PRESS_MIN / BLENDER_WATER_MAX / BLENDER_PUSH / BLENDER_DWELL_PUSH as they are; update the doc comments to the repaired law.

    shaders.ts (BLENDER_FOOTPRINT + the four footprint shaders):
    - Add a uniform float uSpread; declaration to the BLENDER_FOOTPRINT uniform block.
    - Change the helper signature to float blenderFootprint(vec2 vUv, float spread) and insert q /= max(spread, 0.001); directly after q.y /= uTipAspect; and before the tip-space rotation (so the rotation, the discard gate, the tip read, the round falloff and the paper-grain gate all use the widened q). The grain stays sampled at the vUv argument, so the deposit passing suv reads the grain at the source uv.
    - blenderAttenFS and blenderReliefAttenFS: call the helper with (vUv, uSpread).
    - blenderDepositFS: reorder main to compute vec2 suv = vUv - uOffset; FIRST, then float f = blenderFootprint(suv, uSpread); then o0 = texture(uSnapA, suv) * (uStrength * f); and o1 = texture(uSnapB, suv) * (uStrength * f); — same snapshot sample, mask now at the source uv.
    - blenderReliefFS: the same reorder — vec2 suv = vUv - uOffset; then float f = blenderFootprint(suv, uSpread); then o0 = vec4(texture(uReliefSnap, suv).r * uAmount * f);
    - Update the shader comments: mask-at-source, the deposit footprint IS the attenuated footprint, uSpread = dilution spread.

    Engine.ts (case 'blender', the blenderLaw import block, bindBlenderFootprint):
    - Import block: add blenderSpread beside blenderLag and drop the un-diluted weight helper (the Engine no longer calls it — remove the leftover import so nothing is unused).
    - In case 'blender': remove the weight computation line; keep const carry = blenderCarry(P.blendStrength, P.dilution, pr); and add const spread = blenderSpread(P.dilution); next to it.
    - Attenuation draws: bind uAmount to carry on BOTH atten and reliefAtten (the same strength the deposit binds — the mass-conserving pair; no separate weight).
    - Extend bindBlenderFootprint with a spread parameter (last) and bind gl.uniform1f(p.u.uSpread!, spread); pass spread at all four call sites (atten, reliefAtten, dep, reliefDep).
    - Keep the deposit binds on carry, and keep the spanRect / dabRect / srcRect literals (they read BLENDER_STAMP_EXTENT, now 2.0, which covers the 1.5 r footprint plus the lag). Update the case comment: mass-conserving law, the spread, still no new pigment.
    - Do not touch the snapshot, the watercolor-mode arms (brushWet / reliefDilute / reliefErode / splatVelocity / splatVelocityRaw), the inert gate, the touch/protectHistory pair or the resources.

    Doc comments (comment-only, no test pins — rewrite the stale dilution-gain wording at both sites to the spread law):
    - packages/efx-watercolor/src/playground/params.ts dilution JSDoc (~92-96): state the repaired law — dilution 0 re-deposits the moved load in full; 100 widens the shared footprint uniformly to 1.5x (blenderSpread 1 + 0.5 * dilution) with the strength scaled by 1/spread^2, a wider, thinner smear, never a new pigment. The engine maps it to the 0..1 dilution (blenderSpread / blenderCarry / blenderWet).
    - app/src/components/physic-paint/view/aquarelleRecordState.ts blendStrength / dilution JSDoc (~133-140): state that dilution widens the shared footprint uniformly (0 = the tip footprint 1:1, 100 = 1.5x spread with the per-area strength scaled by 1/spread^2) alongside the watercolor mode's wet push.

    blender.test.ts — write the failing law tests first (RED: the blenderSpread / blenderCarry numerics), then implement to GREEN, then update every moved pin to the new truth without loosening:
    - Imports: BLENDER_DILUTE_SPREAD and blenderSpread in place of the removed dilution-gain constant; add 'uSpread' to BLENDER_FOOTPRINT_UNIFORMS.
    - Constants test: BLENDER_DILUTE_SPREAD 0.5; BLENDER_STAMP_EXTENT 2.0 (the dilution-gain constant is gone — importing it would no longer compile).
    - New blenderSpread pins (the behavior list); rewrite the blenderCarry pins (dilution 0 bit-exact equals blenderWeight; dilution 1 equals weight / 2.25; dilution 0.5 equals weight / 1.5625; the grid equality with weight / spread squared; monotone; non-finite -> 0).
    - BLENDER_FOOTPRINT pins: the two-argument signature literal, the q scale line, the uSpread uniform, and that the old single-argument signature literal is no longer present.
    - Attenuation pins: the two-argument call at vUv in both atten shaders. Deposit pins: suv defined before the footprint call (an indexOf ordering pin), the two-argument call at suv, o0/o1 unchanged on suv; relief pins likewise (suv first, call at suv, o0 on suv).
    - Engine wiring pins: the import block pins blenderSpread and no longer contains the weight helper name (a not.toContain pin on that name); the computes test pins const carry = blenderCarry(...) and const spread = blenderSpread(P.dilution) (and no weight-line literal); attenuation uAmount pins become carry on both atten and reliefAtten; the bindBlenderFootprint helper pins include gl.uniform1f(p.u.uSpread!, spread); the four call literals carry the spread argument.
    - Every other pin (snapshot, deposit binds, spanRect, dabRect/srcRect, watercolor arms, resources, params, payload, deposit.ts) stays.

    NOTES: the comment-text rule — a literal a negative pin looks for must not appear verbatim in this action body; the negative pins live in the test file only. Commit boundary: Task 1 is the package core (law + shaders + Engine + unit pins); probe.ts / harness.test.ts / baseline are Task 2.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run blender && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>blenderLaw exports blenderSpread and the mass-conserving blenderCarry (dilution 0 bit-exact blenderWeight; dilution 1 = weight / 2.25); BLENDER_DILUTE_SPREAD 0.5 and BLENDER_STAMP_EXTENT 2.0; blenderFootprint takes (vUv, spread) with the q scale line and uniform float uSpread; blenderDepositFS and blenderReliefFS compute suv first and evaluate the mask at suv; the attenuation shaders call (vUv, uSpread); Engine binds carry on both sides and uSpread on the four footprint programs; blender.test.ts green and package check clean.</done>
</task>

<task type="auto">
  <name>Task 2: Probe proof at default 50/50 and dilution 0 — raised keepFrac pins, moving-stroke tip row, re-recorded baseline, harness pins</name>
  <files>
    packages/efx-watercolor/probe/medium-engine/probe.ts,
    packages/efx-watercolor/probe/medium-engine/harness.test.ts,
    packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  </files>
  <action>
    Make the probe prove the repair (tight — this is the evidence the smudge no longer erases; live UAT still steers the feel).

    probe.ts:
    1. thresholds (16174-16188): keepFracMin 0.15 -> 0.85 (a mass-conserving smear retains almost the whole load; the 1D sim gives ~0.997 at dilution 0 and ~0.9999 at default 50/50) and add keepFracMax 1.02 (no new pigment may appear). Add two thresholds for the default arm's direction floors (smearDefaultShiftMin, smearDefaultPeakShiftMin), calibrated from the measured default-arm shift: each at most half the measured value, rounded to 4 dp, never 0. Leave smearShiftMin 0.015 / peakShiftMin 0.005 / coupledShiftRatioMax 1.8 / the push thresholds as they are unless a repaired measurement genuinely lands below — then re-derive the floor from the measured value with margin (at least 2x headroom) and record the measured number in the SUMMARY; never lower a floor below the measured value to turn a row green.
    2. smearColour (16225-16252): parameterise the arm with opts: BlenderStrokeOpts = { blendStrength: 100, dilution: 0 }, read opts in the sweepEntry call, echo blendStrength and dilution in the returned row object, and add the default arm smearColour('lr', { blendStrength: 50, dilution: 50 }). Row shape { lr, rl, default, pass }, pass = lr.pass && rl.pass && default.pass. Per-arm pass: pre.total > 0, shiftCentroid >= the arm's floor (smearShiftMin for lr/rl; smearDefaultShiftMin for default), shiftPeak >= the arm's floor, keepFrac >= keepFracMin AND keepFrac <= keepFracMax. This row alone proves smear-not-erase at default Blend strength 50 / Dilution 50 AND at dilution 0.
    3. movedRelief (16257-16279): add keepFrac <= keepFracMax to its pass (the relief load is conserved too).
    4. tipFootprint rework (16331-16391): under the repaired law a dwell (offset 0) attenuates and re-deposits the same texel — an exact identity — so the old single-tap arm measures nothing. Rebuild the row around a MOVING stroke at blendStrength 100, dilution 0 (spread 1 — the brush tip's own footprint): paint the size-32 blob, apply a short horizontal blender run (a couple of dabs so the tip texture is not averaged away — a blenderRun across roughly 0.5 to 1 r), read pre and post colour magnitude, and measure the change magnitude |post - pre| / max(pre) over the core disc. Replace/augment blenderLossMap (10449-10501) with a change-map helper (e.g. blenderChangeMap(pre, post, width, height, cx, cy, coreRadius, holeShare = 0.35) returning { coreTexels, meanChange, minChange, maxChange, changeStdev, holeFraction }, holeFraction = share of core texels with change < holeShare * meanChange). Row { round, textured, holeRatio, stdevRatio, covRatio, pass } over the same probe mask TIP_PROBE_ID for the textured arm. Pass: both coreTexels > 0, round holeFraction <= tipRoundHoleMax, textured holeFraction >= tipTexturedHoleMin, holeRatio >= tipHoleRatioMin, covRatio >= tipCovRatioMin. Keep the threshold names; re-derive their values from the measured moving-stroke evidence if the separation differs (record the measured values and the chosen thresholds in the SUMMARY); never set a threshold the measured round arm violates. Fallback if the measured moving-stroke change map does not separate round from textured (round holeFraction not below textured, or the separation too small for a stable threshold): do not force a separation gate — keep tipFootprint evidence-only on the measured change-map numbers (coreTexels > 0; record round/textured holeFraction, holeRatio and covRatio in the row and baseline, no invented separation threshold) and record the unproven separation in the SUMMARY as a deviation for live UAT (UAT row 9 stays pending). Update the scene comment: state why the dwell tap is gone (exact identity under mask-at-source).
    5. constants echo (16552-16560): replace diluteGain with diluteSpread: BLENDER_DILUTE_SPREAD; stampExtent reads BLENDER_STAMP_EXTENT (2.0). In the blenderLaw import block (344-356) import BLENDER_DILUTE_SPREAD in place of the removed dilution-gain constant (keep the block's first line so the harness anchor stays the top import).

    Re-baseline (from the repo root):
    - node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender  (writes /tmp/medium-engine/blender.json; headless Chrome, real WebGL2). Inspect the printed report: all 8 rows present, rows blankInert..replay pass true, overall pass true, verdict MEDIUM-ENGINE CAPTURED; smearColour lr/rl/default and movedRelief keepFrac inside [0.85, 1.02]; tipFootprint round smooth, textured holey.
    - Copy /tmp/medium-engine/blender.json over packages/efx-watercolor/probe/medium-engine/baselines/blender.json (the script never writes baselines itself).
    - node packages/efx-watercolor/probe/medium-engine/compare.mjs blender -> exit 0 (12 fields; bakeMs timing is not compared).
    - Run the gate once more and compare again to confirm determinism.

    harness.test.ts (blender describe 4365-4573) — update every moved pin to the recorded baseline without loosening:
    - The import anchor (4397) becomes the BLENDER_DILUTE_SPREAD first line; the names list pins BLENDER_DILUTE_SPREAD (and no longer the removed constant).
    - Helper list (4418-4431): add the new change-map helper name (and drop a helper only if it was removed).
    - Constants equals (4455-4463): diluteSpread 0.5, stampExtent 2.0 (diluteGain gone).
    - Thresholds equals (4464-4478): keepFracMin 0.85, keepFracMax 1.02, the two default-arm floors, the tip thresholds as recorded.
    - smearColour evidence (4497-4501): lr/rl keepFrac between 0.85 and 1.02 and shifts >= their floors; the default arm: blendStrength 50, dilution 50 echoed, keepFrac within [0.85, 1.02], shiftCentroid >= smearDefaultShiftMin, shiftPeak >= smearDefaultPeakShiftMin.
    - movedRelief (4504-4509): keepFrac <= 1.02 as well as >= 0.85.
    - tipFootprint pins (4521-4525): read the new change-map fields (round holeFraction <= tipRoundHoleMax, textured >= tipTexturedHoleMin, covRatio >= tipCovRatioMin).
    - Keep the rows/verdict/baselines-list/identity-digest pins untouched (the baselines dir listing already contains blender.json; neutral-identity digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d unchanged; the stale red-over-blue-50 baseline is NOT edited).
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender && node packages/efx-watercolor/probe/medium-engine/compare.mjs blender && pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts</automated>
  </verify>
  <done>thresholds carry keepFracMin 0.85 and keepFracMax 1.02; smearColour has lr, rl (100/0) and default (50/50) arms all passing the keep band with a down-stroke shift; movedRelief passes the same keep band; tipFootprint is a moving-stroke change-magnitude row with the dwell tap removed whose thresholds are the recorded measured values (the round arm below the textured arm, holeRatio and covRatio above their recorded floors — all recorded in the SUMMARY beside the measured change-map numbers), or, if the measured moving-stroke arms do not separate round from textured, the row stays evidence-only and the unproven separation is recorded in the SUMMARY as a deviation for live UAT; the baseline is re-recorded with pass true and compare exits 0; harness.test.ts green with the updated pins equal to the recorded thresholds.</done>
</task>

<task type="auto">
  <name>Task 3: Skill doc, full gates and the SUMMARY with live UAT rows PENDING</name>
  <files>
    .claude/skills/efx-studio-paint/SKILL.md,
    .planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md
  </files>
  <action>
    Update the skill doc and run every gate; record the results in the SUMMARY.

    SKILL.md: rewrite the Blender entry (~174-205) to the repaired law — each dab snapshots the local sheet (blenderSnap = ink.read + fixed; relief blit into reliefRead), attenuates by strength x the footprint mask at vUv, and re-deposits the snapshot sampled at suv = vUv - uOffset scaled by strength x the SAME footprint mask evaluated at suv (mask-at-source: the mask that attenuated a source texel deposits it; per-dab mass conserved; a dwell is an identity). strength = blenderCarry(blendStrength, dilution, pressure) = blenderWeight(blendStrength, pressure) / blenderSpread(dilution)^2, used by BOTH attenuation and deposit (dilution 0 -> bit-exact blenderWeight). blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD x clamp01(dilution) widens the ONE shared footprint uniformly (uSpread in the BLENDER_FOOTPRINT prelude; the tip mask, rotation, roughness and paper grain still govern it; dilution 0 keeps the tip footprint 1:1) — dilution = a wider, thinner, watery smear over the same moved load (watercolor water precedent: pigment conserved; K/S hue untouched; never a new pigment, no S-only veil). Update the constants list: BLENDER_LAG_FRAC 0.35 / BLENDER_PRESS_MIN 0.35 / BLENDER_DILUTE_SPREAD 0.5 / BLENDER_WATER_MAX 0.45 / BLENDER_PUSH 0.25 / BLENDER_DWELL_PUSH 0.5 / BLENDER_STAMP_EXTENT 2.0. Update the probe sentence: smearColour lr/rl + default 50/50 arms keepFrac inside 0.85..1.02 with a down-stroke shift; tipFootprint is a moving-stroke change map; mask-at-source. Keep every other Blender fact (seat, visibility rows, watercolor mode, five shaders, codec slot) and keep the description keywords current (add blenderSpread, BLENDER_DILUTE_SPREAD, uSpread; retire any stale keyword you replace only if it no longer describes anything).

    Full gates (from the repo root, in this order — the app consumes the package dist/, so the build comes first):
    1. pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run
    2. pnpm --dir app run typecheck && pnpm --dir app exec vitest run — expect the two pre-existing unrelated failing files (app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts x8, app/src/lib/projectIoFailureDialog.test.ts x1) and only those: name them in the SUMMARY, do not fix.
    3. cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses and cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library
    4. Probe compare (green from Task 2): node packages/efx-watercolor/probe/medium-engine/compare.mjs blender
    5. Identity: re-run the neutral-identity and watercolor-50 gates and compare against their committed baselines — both must still pass unchanged (the blender law is not on their paths; neutral-identity digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d stay pinned). Commands: node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity; and node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50. Do NOT edit the pre-existing stale red-over-blue-50 baseline.

    Write .planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md: the repaired law and constants; the dilution decision (uniform spread of the shared mask) and its calibration (1D sim: old default 50/50 keep 0.017; mask-at-source + spread 0.9999 at 50/50 and 100/100; mask-at-source only at dilution 0: 0.9967); the SPECS §3 interpretation for live UAT confirmation — §3 says blendStrength and dilution modulate the smear intensity only and the footprint geometry stays the brush's; this plan reads dilution as a uniform scalar widening of the brush's own footprint (blenderSpread 1..1.5, q /= max(spread, 0.001); the tip mask, aspect, rotation, roughness and paper grain still govern it) rather than a change to the footprint geometry, flagged for artist confirmation in live UAT (rows 1 and 9); the files changed; the measured probe evidence (keepFracs and shifts for lr/rl 100/0, default 50/50, movedRelief, coupled; the tip change-map numbers and the measured round/textured separation; the recorded thresholds); gate results; deviations; pre-existing issues (the two app test files; any stale baseline); and the live UAT rows: "Blender UAT rows 1-12 (quick 261225-hvk) — re-UAT PENDING: the artist must confirm live that the stroke smears instead of erasing (row 1), at default Blend strength 50 / Dilution 50 and at dilution 0".
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app run typecheck && pnpm --dir app exec vitest run; cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses; cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library</automated>
  </verify>
  <done>The SKILL.md Blender entry and description keywords carry the repaired law (mask-at-source, blenderSpread / BLENDER_DILUTE_SPREAD 0.5, BLENDER_STAMP_EXTENT 2.0, uSpread, probe evidence); the package build + check + full vitest pass; app typecheck passes and app vitest is green except the two named pre-existing unrelated files; cargo brush_responses and script_library pass; probe blender, neutral-identity and watercolor-50 compares exit 0; the SUMMARY exists with the calibration, the measured evidence, the SPECS §3 spread interpretation for live UAT confirmation, the gate table and the live UAT rows PENDING.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded blender stroke params (blendStrength, dilution 0..100) -> Engine case 'blender' -> blenderCarry / blenderSpread -> shader uniforms uAmount / uStrength / uSpread | persisted param data crossing into the per-dab weights and the shared footprint scale |
| shader uniforms uSpread / uOffset -> blenderFootprint(suv, uSpread) / blenderFootprint(vUv, uSpread) | GPU float math: the mask scale, the source-uv sample and the division guard |
| probe thresholds + evidence -> baselines/blender.json -> harness.test.ts pins | probe evidence is the only automated proof the smear is not an eraser; a loosened pin could hide the regression |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261225-mwa-01 | Tampering | blenderDepositFS / blenderReliefFS mask evaluation (mask-at-source) | high | mitigate | suv = vUv - uOffset computed before the footprint; mask evaluated at suv with the same uSpread the attenuation binds at vUv; source pins pin the ordering (suv before f), the two-argument call at suv, and the attenuation call at vUv; probe keepFrac floor raised 0.15 -> 0.85 plus keepFracMax 1.02 at 100/0 and default 50/50 |
| T-261225-mwa-02 | Tampering | dilution law (blenderSpread / blenderCarry) | medium | mitigate | one strength = blenderWeight / spread^2 bound on BOTH attenuation and deposit; dilution 0 bit-exact blenderWeight; monotone non-increasing; non-finite dilution -> 0; blenderSpread non-finite -> 1; GLSL guard max(spread, 0.001) |
| T-261225-mwa-03 | Repudiation | probe thresholds and re-recorded baseline | high | mitigate | thresholds only raised or calibrated from measured evidence (default-arm floors at most half the measurement, never 0); baseline re-recorded via run.mjs and verified by compare.mjs (12 fields); harness pins constants/thresholds/evidence equal to the committed baseline; env/test digests unchanged for neutral-identity and watercolor-50 |
| T-261225-mwa-04 | Denial of service / resource | stamp rects at spread 1.5 + lag 0.35 | low | mitigate | BLENDER_STAMP_EXTENT 2.0 covers 1.5 r footprint + 0.35 r lag (1.85 r) in dabRect / srcRect / spanRect (all read the constant); same five passes per dab, no extra draw |
| T-261225-mwa-05 | Repudiation | determinism / replay parity after the repair | medium | mitigate | no new randomness or state; the replay row (digests a === b, laneDiff 0) and the screen evidence row are re-recorded in the baseline; harness pins replay equality |
| T-261225-mwa-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies; no package.json / lockfile changes permitted |
</threat_model>

<verification>
- Package: pnpm --dir packages/efx-watercolor run build, run check, exec vitest run all pass.
- Law pins: blender.test.ts — blenderSpread numerics (0 -> 1, 0.5 -> 1.25, 1 -> 1.5, clamps, non-finite -> 1), blenderCarry = blenderWeight / spread^2 (dilution 0 bit-exact, 1 -> /2.25, grid equality, monotone, non-finite -> 0), constants (BLENDER_DILUTE_SPREAD 0.5, BLENDER_STAMP_EXTENT 2.0); shader pins (two-argument signature, q scale line, uSpread uniform, suv before the footprint call in both deposits, two-argument calls in the attenuation shaders); Engine wiring pins (carry on atten and reliefAtten, carry on the deposits, uSpread through bindBlenderFootprint on the 4 programs, import block without the weight helper).
- Probe: run.mjs --gate blender --scenario blender -> 8 rows (7 pass + screen evidence), pass true, verdict MEDIUM-ENGINE CAPTURED; compare.mjs blender -> 12/12 fields; smearColour lr/rl/default keepFrac inside [0.85, 1.02] with down-stroke shifts; movedRelief keepFrac inside [0.85, 1.02]; tipFootprint round smooth / textured holey on the moving-stroke change map; constants echo diluteSpread 0.5, stampExtent 2.0.
- Identity: compare.mjs neutral-identity and compare.mjs watercolor-50 exit 0 (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d unchanged); the baselines dir listing unchanged (blender.json only); red-over-blue-50 untouched.
- App: typecheck pass; app vitest green except the two named pre-existing unrelated failing files.
- Cargo: brush_responses and script_library pass.
- SUMMARY exists with the calibration, the measured evidence, the gate table and the live UAT rows PENDING.
</verification>

<success_criteria>
- The Blender dab is mass-conserving: the deposit footprint is evaluated at the sampled source uv on both colour and relief; attenuation and deposit share one strength; the probe retains 0.85..1.02 of the pigment at 100/0, at default 50/50 and at dilution 0, with the down-stroke shift still present (smear, not erase).
- Dilution is a uniform spread of the shared mask (BLENDER_DILUTE_SPREAD 0.5, blenderCarry = blenderWeight / spread^2, dilution 0 bit-exact weight), never subtracting mass per dab; no new pigment; hue untouched; uSpread wired through the prelude and bindBlenderFootprint; BLENDER_STAMP_EXTENT 2.0.
- The probe row proves smear-not-erase at default Blend strength 50 / Dilution 50 and at dilution 0; the tip-footprint row is reworked to a moving-stroke change map (the dwell tap would now be an exact identity); the baseline is re-recorded via run.mjs and compare.mjs is clean.
- blender.test.ts and harness.test.ts pins updated without loosening; the SKILL.md Blender entry describes the repaired law and constants; all gates green; the SUMMARY records the calibration and the live UAT rows PENDING.
</success_criteria>

<assumption_delta_decision>
no-change — the repair keeps the blender's single dab carrier (snapshot -> attenuate -> re-deposit) as the identity and changes only its numeric law (mask evaluated at the source uv; dilution = uniform spread of the same mask). No second case is introduced, no field becomes optional, no derived constant becomes a chosen parameter; nothing is promoted or added alongside.
</assumption_delta_decision>

<output>
Create `.planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md` when done
</output>
