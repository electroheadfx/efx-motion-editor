---
phase: 261128-ghi
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/featherNoise.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/featherNoise.mjs
  - .claude/skills/efx-studio-paint/SKILL.md
  - .claude/skills/efx-studio-paint/references/edge-transparency.md
  - .planning/quick/261128-ghi-enhance-feather-noise-le-feather-noise-1/261128-ghi-SUMMARY.md
autonomous: true
requirements: [FEA-FOOTPRINT, FEA-BODY-EROSION, FEA-NEUTRAL-IDENTITY, FEA-PROBE, FEA-SKILL-LAW]
estimate:
  tokens: 21000
  raw_tokens: 42000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "At slider 100 the painted lateral reach (measuredHalfWidthPx AND outerExtentPx) keeps at least 90 % of BOTH the slider-20 base cell and the slider-0 clean cell: the mark keeps the brush's ORIGINAL footprint width at every slider value."
    - "At slider 100 the body is perforated across the WHOLE interior — bodyErosionPct (the share of interior profile rows below half the peak) exceeds the slider-20 base by at least 15 points and rises monotonically 20 -> 40 -> 60 -> 100; slider 0 stays solid."
    - "Nothing paints beyond the base silhouette: `featherShift = max(featherShift, shippedShift)` remains the LAST statement of the noise block, so every added erosion term only removes paint."
    - "Slider 20 (the default) still renders the NEUTRAL program byte-identically: the four export digests match the pre-change captures taken before the shader edit; slider 0 stays a real, distinct clean-edge state; Feather 0 stays exactly inert."
    - "The law stays threshold-only: a texel is inked at full carried paint or open paper — no depth fade, no pale lane, no band/display-space mix — and it adds no sampler, texture unit or uniform."
    - "The erosion rides the SAME three-scale cloud (20/60/200 document px) at the document scale — no second noise source, no new noise function."
  artifacts:
    - path: packages/efx-watercolor/src/playground/shaders.ts
      provides: "the reshaped FEATHER_LAW_BODY: the pen mix whose full-drive target rides the silhouette (base target stays 0.88), the body carve term (one more cloudMix sampling, gated by the drive and clamped to 0..1), the retained envelope/band/spray/spike terms, the retained footprint floor, and comments that state the 2026-11-28 footprint law"
    - path: packages/efx-watercolor/src/playground/featherNoise.test.ts
      provides: "the pen invariant (base 0.88, full >= base, full >= 0.95), the carve pins (one expression, drive-gated, before the spikes and the floor), the neutral law-free update (carve token forbidden), and the retired-law pins removed"
    - path: packages/efx-watercolor/probe/medium-engine/probe.ts
      provides: "the bodyErosionPct readout beside openingHalfOffsetPx/outerExtentPx/measuredHalfWidthPx (interior = |offset| <= 0.66 x the engine radius)"
    - path: packages/efx-watercolor/probe/medium-engine/featherNoise.mjs
      provides: "the re-declared bars: bar 3 extent-only, bar 4 body-erosion share (EROSION_MIN_GAIN), bar 5 footprint share 0.90 vs BOTH state 20 and state 0, and the header law text"
    - path: .claude/skills/efx-studio-paint/SKILL.md
      provides: "the edge-law feather-noise paragraph rewritten to the 2026-11-28 law (silhouette front, body perforation, floor unchanged, neutral identity unchanged)"
    - path: .claude/skills/efx-studio-paint/references/edge-transparency.md
      provides: "the section 7 feather-noise gate bullet updated (body-erosion share; footprint >= 90 % vs base and clean)"
    - path: .planning/quick/261128-ghi-enhance-feather-noise-le-feather-noise-1/261128-ghi-SUMMARY.md
      provides: "the shipped law, the calibration numbers, the probe readings at 0/20/40/60/100, the matrix evidence, the gate counts and the live UAT rows as UNCLAIMED"
  key_links:
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "bristleGatherSource(true) — the ONE extended gather text feeds bristleDeposit/bristleCover/bristleRelief/bristleCoverLayer through Engine.gatherProgram, so live, committed, relief and the stroke layer inherit the law by construction; the neutral variant is generated from the same function and never carries the law"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "featherLawActive() selects the NEUTRAL programs at slider 20 / falloff 50 and the extended programs lazily otherwise — the default render stays the pre-change bytes"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/featherNoise.mjs
      via: "featherNoiseMetrics writes bodyErosionPct into the capture; the five-state bar reads it for bar 4 while bars 3/5 read outerExtentPx and measuredHalfWidthPx"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "float threshold = uGrain * (1.0 - height) - 0.25 + featherShift; then coverage vs threshold — every erosion term is a THRESHOLD rise, never a depth multiplier"
---

<objective>
Reshape the extended feather-noise gather so slider 100 gives STRONG body erosion at the ORIGINAL brush width instead of shrinking the mark: the lateral front stops moving inward and rides the silhouette, and the erosion moves into the body as threshold-amplitude perforation — ragged holes and specks distributed out to the original footprint.

Purpose: the artist's live ruling (2026-11-28, verbatim): "Le feather noise a 100% 'shrink' trop le size du pinceau, c'est possible d'ajouter plus de noise autour pour respecter le brush size original, le 100% noise ne devrait pas réduire la taille du pinceau mais l'érodé fortement." The shipped law expresses the breakup as `front = mix(0.88, 0.35, drive) + wobble` and removes paint OUTSIDE that front — so at full drive the mark renders at roughly a third of the brush width. The reference image: the SAME stroke at the original width, the paint chewed across the whole body, strong erosion, ragged holes and specks reaching the original silhouette. This supersedes the earlier "a continuous core survives, no body holes" character: the artist now asks for body perforation — but still THRESHOLD-only (full-depth specks or open paper), because a depth fade is what wrote pale lanes (the measured ENCLOSED 7.54 % / 231 px failure). The footprint floor `max(featherShift, shippedShift)` is correct and stays: the noisy mark may never paint BEYOND the base silhouette.

Output: shaders.ts (silhouette front + body carve + the new law comments), featherNoise.test.ts (the pen invariant + carve pins + retired pins removed), probe.ts (`bodyErosionPct`), featherNoise.mjs (re-declared bars), the skill's shipped-law text updated, green package gates, and a SUMMARY whose live UAT rows are UNCLAIMED — the artist's eye in Studio is the only look gate.

Design notes (decisions, with reasons):
- The fix is a RE-SHAPE of the existing `pen`/`front` expressions plus ONE new erosion term riding the SAME `cloudMix` field. No new uniform, no new sampler, no new noise function, no UI row, no param change, no migration: projects store the noise value and the law is re-evaluated.
- The front's BASE target stays 0.88 (slider just above 20 keeps the shipped rim geometry); only the FULL-drive target moves out, to the silhouette. Raising the base would change the light-breakup states the artist approved.
- The strong erosion must come from REMOVAL AMPLITUDE, not from an inward boundary: one more `cloudMix` sampling at the document scale (the approved 20/60/200 px three-scale field) raises the threshold into the coverage range across the whole interior. Threshold-only keeps the "inked or open paper" law — no pale lane.
- `FEATHER_NOISE_LIFT` (1.4) is unchanged and shared: the carve multiplies it by the drive and by a clamped field, so the amplitude range is 0..1.4 at full drive. LIFT is the LAST retune lever, not the first — it also strengthens the rim term.
- If the footprint bar ever fails, the sanctioned lever is a mild rim taper on the carve (`x (1.0 - 0.25 x uN)`), never lowering the carve globally and never moving the front back in.

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/skills/efx-studio-paint/SKILL.md
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/featherNoise.test.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/featherNoise.mjs

**Locked law (this quick; do not weaken):**
1. FULL footprint at every slider value. The front's full-drive target is the silhouette (>= 0.95 uN); the base target stays 0.88.
2. Strong erosion is AMPLITUDE / PERFORATION inside the body. Threshold-only — never a depth fade, never a body band mix, never a second noise field.
3. The footprint floor `featherShift = max(featherShift, shippedShift)` stays the LAST statement: no paint beyond the base silhouette, ever.
4. The NEUTRAL permutation stays byte-identical, and slider 20 keeps selecting it — the default render is the pre-change bytes by construction.
5. Slider semantics stay: 0 clean edge / 20 the shipped base / 40 light / 60 medium / 100 the full breakup. Only what 100 LOOKS like changes.
6. No new uniform, sampler, texture unit, UI row, medium record key or migration. The three-scale cloud (20/60/200 px) is the approved character.

**Calibration start values (the law is locked; these numbers may be retuned ONLY by the probe and the artist's live UAT):** the carve field `clamp(cloudMix(css + 89.0) * 3.0 + 0.5, 0.0, 1.0)` — gain 3.0 (band 2.0–4.0), offset 0.5 (band 0.35–0.65). Grounding: the shipped `spray` multiplies `cloudMix` by 14 to reach ~1.3, so the field's magnitude is ~0.05–0.15; a gain of ~3 spans the clamp range over the field's distribution, giving roughly half the interior perforated at full drive once `FEATHER_NOISE_LIFT` 1.4 is applied.

**Current anchors (verify by reading; line numbers drift):**
- `shaders.ts`: `FEATHER_CLOUD` ~952-983 (`cloudNoise`, `cloudMix`); `bristleGatherSource` ~997; `FEATHER_LAW_UNIFORMS` ~1000-1009 (five names); `FEATHER_LAW_BODY` ~1015-1092 — the `pen` mix ~1057, `wobble`/`front` 1058-1059, `envelope` 1064, the envelope erosion 1069, `band` 1073, `spray` 1074, the band erosion 1075, `spikeField`/`spike`/`reach` 1080-1082, the two spike subtractions 1083-1084, the floor 1090; the gather body's `featherShift` ~1434 and `threshold` ~1435; `BRISTLE_GATHER` export ~1585.
- `bristles.ts`: `FEATHER_NOISE_LIFT` 512, `FEATHER_NOISE_NEUTRAL` 522, `featherNoiseDrive` 533, `featherEdgeClean` 546, `BRISTLE_LAYER_EDGE` 290 (the `uN` anchor).
- `Engine.ts`: `gatherProgram` ~4034, `featherLawActive` ~4052, `bindGather` ~4060, the law uniform binds ~4098-4104 (`uFeatherNoise` = the DRIVE, echoed by the probe).
- `featherNoise.test.ts`: the law family ~305-348, the permutation family ~407-517, the header law ~1-33 and ~230-246.
- `probe.ts`: `featherNoiseMetrics` ~8163-8402 — the opening ~8242-8267, the pixel envelope ~8304-8357, the readout object ~8395.
- `featherNoise.mjs`: header law ~1-74, the declared bar ~85-112, bars 1-6 ~340-498; the default baselines are `/tmp/medium-engine/v8j-base-n0-s120.json` and `v8j-base-f0-s120.json`.

**Guardrails.** Do NOT start the dev server (the artist runs it). `vitest run` only, never watch. Never push. Commit only the files named per task, listing them explicitly — never `git add -A`; do not stage `.beads/` or the SUMMARY (the orchestrator owns SUMMARY/STATE commits). Do not touch `params.ts`, `mediums.ts`, `aquarelleParamVisibility.ts`, `aquarelleRecordState.ts` or any app file: the slider surface does not change. Do not regenerate any committed probe baseline: the neutral program must REPRODUCE the pre-change bytes, so a bar-1 mismatch means the permutation leaked, never that the baseline is stale.

**Baseline (2026-11-28):** `packages/efx-watercolor/probe/medium-engine` uses the system Google Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (present); each cell is a headless render through `run.mjs`.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The 2026-11-28 footprint law, end-to-end — silhouette front, body carve, re-declared probe bars</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/featherNoise.test.ts, packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/featherNoise.mjs</files>
  <read_first>packages/efx-watercolor/src/playground/shaders.ts lines 995-1100 (the generator and FEATHER_LAW_BODY verbatim) and 1425-1440 (the featherShift statement and the threshold); packages/efx-watercolor/src/playground/featherNoise.test.ts (the whole file — every exact pin that will change); packages/efx-watercolor/probe/medium-engine/probe.ts lines 8163-8402 (the metrics); packages/efx-watercolor/probe/medium-engine/featherNoise.mjs (the whole file — the bars are declared before rendering).</read_first>
  <behavior>
    Write these pins FIRST (RED against today's source), then implement until they pass:
    - The pen invariant (replaces the old exact-literal pin): a regex extracts the two operands of `float pen = mix(<base>, <full>, uFeatherNoise);` from `BRISTLE_GATHER`; assert the base operand is exactly 0.88 (the slider-20 boundary keeps the shipped rim geometry), the full operand is >= the base (the front NEVER moves inward as the drive rises — the defining law of this quick), and the full operand is >= 0.95 (it reaches the silhouette).
    - The carve: `BRISTLE_GATHER` contains exactly one `float carve = clamp(cloudMix(` expression (the fourth sampling of the ONE three-scale field); its add is `featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * carve;` (gated by the DRIVE, not the slider); it sits AFTER the band/spray add and BEFORE `float spikeField`, and the floor `featherShift = max(featherShift, shippedShift);` still follows every add and subtract (the existing index-order pins keep passing with the carve included).
    - No new noise source or uniform: `BRISTLE_GATHER` declares exactly one `float cloudNoise(` and one `float cloudMix(`; the law uniform list is still the five names (`uFeatherFalloff`, `uFeatherNoise`, `uFeatherNoiseAnchor`, `uFeatherNoiseLift`, `uFeatherEdgeClean`); `BRISTLE_GATHER_NEUTRAL` contains none of them and none of the tokens `carve` / `cloudMix`.
    - The retired-law assertions are gone: no pin asserts an inward-collapsing pen target, and no pin asserts the body stays plain.
  </behavior>
  <action>
    STEP 0 — capture the PRE-CHANGE neutral baselines BEFORE touching `shaders.ts` (the only moment they can be taken). With cwd at the checkout root, render the neutral cell twice through the real engine:
    `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-ghi-pre --scenario feather-noise --noise 20 --feather 85 --stroke-size 120 --size 1080`, then `cp /tmp/medium-engine/261128-ghi-pre.json /tmp/medium-engine/v8j-base-n0-s120.json`; then the same with `--gate 261128-ghi-pre-f0 --feather 0`, copying to `/tmp/medium-engine/v8j-base-f0-s120.json`. These are the bar-1 identity targets. If Chrome is missing or a render fails, STOP and report — never substitute the dev server (the artist runs it).

    STEP 1 — `packages/efx-watercolor/src/playground/shaders.ts`, inside `FEATHER_LAW_BODY` ONLY (the neutral variant is generated from the same function and must stay the pre-change source):
    (a) The pen: change the full-drive target of the `pen` mix from the current collapsed value to `1.00`, leaving the base target at `0.88` — the expression becomes `float pen = mix(0.88, 1.00, uFeatherNoise);`. This is the defect's root: the old target moved the front to roughly a third of the visual width, so the mark rendered narrow. At 1.00 the front rides the silhouette (uN is clamped to 1, so a front at or above 1.04 removes nothing in that column) and the three-scale wobble turns the rim ragged instead of pulling it in.
    (b) The carve, inserted AFTER the `featherShift += uFeather * uFeatherNoiseLift * band * spray;` line and BEFORE `float spikeField = ...`: `float carve = clamp(cloudMix(css + 89.0) * 3.0 + 0.5, 0.0, 1.0);` then `featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * carve;`. Use the document-scale sampling (`cloudMix(css + <offset>)`) — the SAME 20/60/200 px field at 1:1, never a new noise function and never a brush-relative scale. The offset keeps the holes independent of the front's wobble. Gain 3.0 / offset 0.5 are CALIBRATION START values (bands 2.0-4.0 and 0.35-0.65) — retune only against the probe's readings and the artist's UAT.
    (c) Comments: rewrite the noise block's comment so it states the 2026-11-28 ruling — the mark keeps the brush's original footprint; the front rides the silhouette; the strong erosion is a THRESHOLD amplitude/perforation across the WHOLE body (full-depth specks or open paper, never a depth fade, so no pale lane); the carving field is a fourth sampling of the approved three-scale cloud; the floor stays. Delete every statement the old law made that is now false ("everything inside the front stays solid", "no detached islands in the body", "the front is displaced inward as the density rises"). Do NOT restate the retired collapsed literal anywhere in the generated GLSL, including comments — the file documents the law that ships, and a retired number in a comment reads as a second source.

    STEP 2 — `packages/efx-watercolor/src/playground/featherNoise.test.ts`: write the behavior pins above FIRST and watch them fail, then keep them. Replace the retired `pen` literal pin with the invariant block; add the carve pins and the extended-only ordering pins; add `carve` to the neutral forbidden-token list; rename the "keeps the body plain (no field of holes)" test to state the new law (the body perforates by design, the footprint floor bounds it) and drop its retired assertions; update the header law comment (1-33 and 230-246) to the 2026-11-28 law with the slider table unchanged (0 clean / 20 base / 40-100 breakup).

    STEP 3 — `packages/efx-watercolor/probe/medium-engine/probe.ts`, in `featherNoiseMetrics` (~8242-8270 region for the profile readings, ~8395 for the readout object): compute and report `bodyErosionPct` — the share (0..100, two decimals) of INTERIOR across-profile rows whose mean dark sits below half the profile peak, where interior is `Math.abs(offset) / radiusPx <= FN_ERODE_BAND` with a new named constant `FN_ERODE_BAND = 0.66`. Use `radiusPx` (the engine's own radius, the same reference `variationByBand` uses), never a per-state measured width. Guard a zero-row denominator (report `null`). Add the field to the returned object beside `openingHalfOffsetPx`, `outerExtentPx`, `measuredHalfWidthPx`. Keep every existing reading for downstream comparisons.

    STEP 4 — `packages/efx-watercolor/probe/medium-engine/featherNoise.mjs`: re-DECLARE the bars BEFORE rendering (the file's own law: bars are declared here, never revised to fit a capture). Header: restate the law (silhouette front, body perforation, the 30-rule slider table unchanged; the retired inward-front wording is gone). Declare `const EROSION_MIN_GAIN = 15` (points). Bar 3: keep the "nothing beyond the base" law but only on the two EXTENT readings (`outerExtentPx`, `measuredHalfWidthPx`) — `openingHalfOffsetPx` is an erosion-shape reading now owned by bar 4, and the clean-edge (slider 0) direction stays "at or above the base". Bar 4: replace the spine/opening rule with the body-erosion share — `bodyErosionPct` non-decreasing across 20 -> 40 -> 60 -> 100, state 100 at least `EROSION_MIN_GAIN` points above state 20, and state 0 at most state 20 (the clean edge is solid); keep reading `openingHalfOffsetPx` in the per-cell console line for diagnosis but not as a verdict. Bar 5: raise `FOOTPRINT_SHARE` from 0.8 to 0.90 and hold state 100's `measuredHalfWidthPx` AND `outerExtentPx` against BOTH the slider-20 base cell AND the slider-0 clean cell (the user's exact law: at noise 100 the mark is not materially narrower than at noise 0). Bars 1 (neutral digests vs the pre-change baselines), 2 (knob echo) and 6 (Feather 0 inert) keep their rules verbatim.
    If bar 3 trips on an extent reading at 100, investigate it as a METRIC artifact (the relative `FN_OUTER_FRACTION` reference shifting with `peakDark` under perforation) and make the reading scale-free — never widen a tolerance to hide ink beyond the base.

    STEP 5 — render and read, at the law's cell: `node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi --sizes 120 --feathers 85,0 --noises 0,20,40,60,100 --sheet 1080` (the two baseline files from STEP 0 are at their default paths, so no flags are needed). Then Read the crop PNGs under `/tmp/medium-engine/261128-ghi-s120-f85-n{0,20,100}-*.png` and confirm the three visual facts: n100's silhouette reaches n20's; n100's body is visibly perforated while n0/n20 stay solid; no ink lies outside n20's silhouette. If a bar fails, retune ONLY the carve's gain/offset within the declared bands (then update the mirrored pin in the test file), or apply the documented rim taper `x (1.0 - 0.25 x uN)` if the footprint is the only failure — never weaken a bar and never move the front back in.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/featherNoise.test.ts</automated>
    <automated>node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi --sizes 120 --feathers 85,0 --noises 0,20,40,60,100 --sheet 1080</automated>
  </verify>
  <done>The extended gather carries the silhouette front and the body carve; the neutral program is byte-identical (bar 1 against the pre-change captures); the five-state sweep passes all six bars with the new bar 4 (body erosion share) and the 0.90 footprint bar 5; the n100 crop shows the mark at the base width with a strongly perforated body; the package test file is green with the invariant and carve pins.</done>
</task>

<task type="auto">
  <name>Task 2: The law across the size matrix — 40 / 120 / 200 px, Feather 0 inert, tuning record</name>
  <files>packages/efx-watercolor/probe/medium-engine/featherNoise.mjs, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/featherNoise.test.ts</files>
  <read_first>packages/efx-watercolor/probe/medium-engine/featherNoise.mjs bars 1-6 and the argument parser (sizes/feathers/noises defaults); the shipped FEATHER_LAW_BODY in packages/efx-watercolor/src/playground/shaders.ts as changed by Task 1.</read_first>
  <action>
    Run the law through the size matrix through the real engine: `node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi-matrix --sizes 40,120,200 --feathers 85,0 --noises 0,20,40,60,100 --sheet 1080`. Bar 1 applies at Size 120 only (the sweep already skips absent cells); bars 3/4/5/6 must hold at every size, and bar 6 (Feather 0 inert) proves the rim law has no rim to shape.

    Read every printed cell line and the crop PNGs at 200 px (`/tmp/medium-engine/261128-ghi-matrix-s200-f85-n{0,20,60,100}-*.png`): at 200 the three-scale field resolves all three scales, so the holes must read broad with fine specks inside them — never a uniform fine chip field (the rejected "animal fur") and never a single smooth ebb (the rejected "noodle"). At 40 the field resolves mostly the fine scale, so the erosion reads as specks inside a narrow band of the mark — the mark STILL keeps its width (bar 5 holds at 40 too).

    If a size fails bar 4's monotonicity because a tiny mark cannot resolve the broad scale, adjust ONLY the declared `EROSION_MIN_GAIN` or the metric's band (`FN_ERODE_BAND`, probe.ts) with the reason recorded — the law itself never changes per size (the scales are document-fixed by design; do not make them brush-relative). If the look needs a numeric retune of the carve, change it in `shaders.ts`, mirror the exact literal in `featherNoise.test.ts`, and re-run BOTH sweeps (261128-ghi and 261128-ghi-matrix) so the law's cell and the matrix agree. Record the final gain/offset and every matrix reading for the SUMMARY.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi-matrix --sizes 40,120,200 --feathers 85,0 --noises 0,20,40,60,100 --sheet 1080</automated>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/featherNoise.test.ts</automated>
  </verify>
  <done>The matrix sweep passes all applicable bars at 40, 120 and 200 px; Feather 0 is inert at every size and driven state; the 200 px crops show the three-scale character (broad holes with fine specks, not a uniform chip field); the final carve constants are mirrored in the test pins and both sweeps are green.</done>
</task>

<task type="auto">
  <name>Task 3: Gates, the shipped-law text, and the SUMMARY with the live UAT rows UNCLAIMED</name>
  <files>.claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-studio-paint/references/edge-transparency.md, .planning/quick/261128-ghi-enhance-feather-noise-le-feather-noise-1/261128-ghi-SUMMARY.md</files>
  <read_first>.claude/skills/efx-studio-paint/SKILL.md — the edge-law section "Feather noise — the shipped threshold law" (the paragraph carrying the `front = mix(0.88, 0.35, drive) + cloudMix(css) * 0.30` formula and the "no detachment in the body" sentence); .claude/skills/efx-studio-paint/references/edge-transparency.md lines 172-207 (the section 7 feather-noise bullet and the section 8 Noise-pair paragraph).</read_first>
  <action>
    1. Gates. With cwd at the checkout root run, in order, and fix a regression ONLY in the files this plan names: `pnpm --dir packages/efx-watercolor exec vitest run` (full package suite, never watch), `pnpm --dir packages/efx-watercolor check` (tsc --noEmit), `pnpm --dir packages/efx-watercolor build`, `pnpm --dir app exec vitest run` and `pnpm --dir app exec tsc --noEmit` (the app carries no change — these prove the slider surface and the UI tests are untouched). Long suites may run in the background; resume on success.

    2. Audit the diff: `git diff --stat` must show only `shaders.ts`, `featherNoise.test.ts`, `probe.ts`, `featherNoise.mjs` and the two skill files, and `git status --short app/src` must be empty (the UI and the param surface are untouched). No `uniform` was added to the extended gather beyond the shipped five law uniforms (pin already covers it); no committed probe baseline file changed.

    3. The shipped-law text (bounded edits only — do not rewrite other sections). In `.claude/skills/efx-studio-paint/SKILL.md`, in the edge-law "Feather noise — the shipped threshold law" paragraph: replace the formula block's front line with the new law — the pen mix's base 0.88 / full 1.00 (the front rides the silhouette at full drive), the retained wobble/envelope/band/spray/spike terms, the NEW body carve `featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * clamp(cloudMix(css + <offset>) * <gain> + <offset>, 0.0, 1.0)` with the shipped numbers, and the unchanged floor. Update the prose: the 2026-11-28 ruling (the mark keeps the original brush footprint; the strong erosion is threshold-only body perforation across the whole interior; the earlier "continuous core, no body holes" character is superseded; a depth fade is still forbidden); the neutral identity and the slider table are unchanged. In `.claude/skills/efx-studio-paint/references/edge-transparency.md`, update the section 7 feather-noise bullet to the re-declared bars (body-erosion share measured by `bodyErosionPct`; footprint >= 90 % of BOTH the base and the clean cell; slider 20 byte-identical; Feather 0 inert) noting the quick 261128-ghi SUMMARY as the anchor, and adjust the section 8 "footprint floored at the base silhouette" sentence only if it now misstates the law (the floor itself is unchanged).

    4. Write `.planning/quick/261128-ghi-enhance-feather-noise-le-feather-noise-1/261128-ghi-SUMMARY.md`: the artist's ruling verbatim, the shipped law (the expressions as shipped, with the final calibration numbers), the three-scale character note, the pre-change baseline captures and the bar-1 digests, the per-state readings at Size 120 (0/20/40/60/100: open, outer, halfW, bodyErosionPct), the matrix readings (40/120/200), the gate results with counts, the +1 `cloudMix` sampling cost note, and the live UAT rows as UNCLAIMED, each naming its surface: (1) live during a stroke at Feather noise 100 — the mark keeps the brush's width and the body is strongly chewed with ragged holes and specks reaching the original silhouette (compare with the artist's reference); (2) at 40 and 60 the breakup is progressively lighter, the mark never narrows; (3) 0 is the clean edge and 20 the unchanged base look; (4) after settle and after one forced re-render the committed stroke reads the same as the live one; (5) leave/reopen a key — the stroke shows the same law. Do NOT claim any UAT row as passed.

    5. Commit the five code/probe files and the two skill files explicitly by name (never `git add -A`, never `.beads/`, never the SUMMARY or any other `.planning` file). Never push.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run</automated>
    <automated>pnpm --dir packages/efx-watercolor check</automated>
    <automated>pnpm --dir packages/efx-watercolor build</automated>
    <automated>pnpm --dir app exec vitest run</automated>
  </verify>
  <done>Full package and app suites, package typecheck and package build all pass; the diff is confined to the five code/probe files and the two skill law files; the skill states the 2026-11-28 law with the shipped numbers; the SUMMARY records the law, readings, matrix, gate counts and the five live UAT rows as UNCLAIMED with the look explicitly not claimed as approved.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| engine params → gather uniforms | numeric slider/Feather state crosses into the shader; every operand is clamped [0,1] or a shipped constant in `Engine.bindGather` |
| shader source → GPU | the term is internal bundled source (no user-supplied shader string); the only inputs are the document coordinates and the clamped drive |
| probe harness → /tmp captures | headless-Chrome renders read back as JSON/PNG; no production surface, no network |

No new external surface: no network, no file IO in the engine, no schema/migration, no package install in scope.

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-GHI-01 | Tampering (numeric) | the carve term in `FEATHER_LAW_BODY` | low | mitigate | The term is `clamp(cloudMix(css + off) * gain + off, 0.0, 1.0)` — finite fractal of finite document coords, clamped to [0,1], multiplied by the clamped drive/uFeather and the constant LIFT; no `pow`, `max`-of-negative, or division on the new path, so the threshold cannot go NaN or negative beyond the shipped paper floor. Pinned by the carve test. |
| T-261128-GHI-02 | Denial of service (render cost) | shared extended gather (4 bristle programs) | low | accept (recorded) | The carve adds ONE `cloudMix` sampling (12 `valueNoise` taps) per gather fragment, only in the EXTENDED program — the neutral default path (slider 20 / falloff 50) is untouched. Recorded in the SUMMARY; the sanctioned fallback if a device shows a regression is to derive the carve from the already-sampled `wobble` (correlated, free) — not to add more taps. The artist's live UAT is the cost surface. |
| T-261128-GHI-03 | Tampering (footprint law) | the threshold floor and the probe bar 3 | low | mitigate | `featherShift = max(featherShift, shippedShift)` stays the last statement (pinned by index order), so no term can paint outside the base silhouette; bar 3 keeps the extent readings bounded by the base cell. A bar-3 trip is investigated as a metric artifact, never silenced by a tolerance change. |
| T-261128-GHI-SC | Tampering | npm/pip/cargo installs | high | accept | No package-manager install is in scope for this quick (shader/probe/test/doc edits only), so no legitimacy checkpoint is required. |
</threat_model>

<verification>
- Targeted law suite: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/featherNoise.test.ts` — pen invariant, carve pins, ordering/floor pins, neutral law-free pins all green.
- Law cell sweep: `node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi --sizes 120 --feathers 85,0 --noises 0,20,40,60,100 --sheet 1080` — six bars: (1) slider-20 digests byte-identical to the pre-change captures taken before the shader edit, slider 0 a real distinct state; (2) knob echo; (3) no extent beyond the base; (4) bodyErosionPct monotone 20 -> 40 -> 60 -> 100 and >= +15 points at 100, state 0 solid; (5) footprint >= 90 % of BOTH state 20 and state 0; (6) Feather 0 inert.
- Matrix sweep: the same with `--sizes 40,120,200` — bars hold at every size; the 200 px crops show broad holes with fine specks (the approved three-scale character, not a uniform chip field), 40 px keeps its width.
- Crop inspection (executor, multimodal): `/tmp/medium-engine/<gate>-s120-f85-n{0,20,100}-*.png` — n100 reaches n20's silhouette, the body is visibly perforated, no ink outside n20's silhouette.
- Full gates: package vitest (never watch), package tsc, package build, app vitest, app tsc.
- Diff discipline: only `shaders.ts`, `featherNoise.test.ts`, `probe.ts`, `featherNoise.mjs`, `SKILL.md`, `edge-transparency.md`; no app file, no param/medium/UI change, no committed baseline regenerated, nothing pushed.
- Live UAT rows (UNCLAIMED — the artist's eye is the only look gate): 100 at the original brush width with a strongly chewed body and ragged holes/specks reaching the silhouette, matching the reference; 40/60 progressively lighter without narrowing; 0 clean / 20 the unchanged base look; live = committed after settle and after one forced re-render; leave/reopen parity.
</verification>

<success_criteria>
- At Feather noise 100 the mark keeps the brush's ORIGINAL footprint width (>= 90 % of both the base cell and the clean cell) while the body erodes strongly across the whole interior (bodyErosionPct at least +15 points over the base, monotone with the slider).
- The erosion is threshold-only amplitude/perforation inside the footprint: no depth fade, no pale lane, no second noise field, no new sampler/uniform/UI row/param/migration.
- The footprint floor stays the last statement — no paint beyond the base silhouette at any slider value.
- Slider 20 still renders the pre-change neutral bytes; slider 0 stays the clean edge; Feather 0 stays inert; the 20/60/200 px three-scale character is preserved at every size.
- All gates pass and the shipped-law text in the `efx-studio-paint` skill states the new law; the SUMMARY lists the live UAT rows as UNCLAIMED with the look not yet approved.
</success_criteria>

<output>
Create `.planning/quick/261128-ghi-enhance-feather-noise-le-feather-noise-1/261128-ghi-SUMMARY.md` when done.
</output>
