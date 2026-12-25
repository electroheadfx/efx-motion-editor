---
phase: 261225-mwa-fix-the-blender-dab-law-the-stroke-erase
verified: 2026-12-25T16:05:02Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-PLAN.md
  - .planning/quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/261225-mwa-SUMMARY.md
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/blenderLaw.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/shaders.ts
covered_digest: "v4:sha256:f4c3dfdb8089972c4e946ae2e094ffe8af341df4938f42419ea19da09ff3b399"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT 1 (re-UAT PENDING) — Blender over a painted watercolor stroke at default Blend strength 50 / Dilution 50 AND at Dilution 0"
    expected: "The colour smears / mixes along the stroke like diluted water, the paint is retained (smear, not erase), and no new pigment appears."
    why_human: "Live visual feel of the smear and dilution. The blender probe proves mass conservation (keepFrac 0.94–0.96 colour, 0.98 relief) and a down-stroke shift numerically in headless WebGL2; it cannot judge the perceived wash. This is the row that failed before the fix (the stroke erased)."
  - test: "UAT 2 (re-UAT PENDING) — Blender over a Medium bump (relief > 0)"
    expected: "The relief moves along the stroke — the bump smears, not erased."
    why_human: "Live visual confirmation of the relief smear; probe row movedRelief covers the shift numbers and keep band (0.9837)."
  - test: "UAT 3 (re-UAT PENDING) — Blender on a blank sheet"
    expected: "Inert — nothing appears."
    why_human: "Live confirmation; probe row blankInert covers zero sums and equal digests."
  - test: "UAT 4 (re-UAT PENDING) — Light / hard pressure"
    expected: "The blender strength follows pressure (constant to calibrate)."
    why_human: "Pressure feel is a live pen input not reproducible headless; the weight law is unit-pinned in blender.test.ts."
  - test: "UAT 5 (re-UAT PENDING) — Undo / redo, leave-reopen + forced re-render"
    expected: "One undo restores colour + relief together; the bake matches the live view."
    why_human: "Studio undo stack, leave-reopen and forced re-render require the running app."
  - test: "UAT 6 (re-UAT PENDING) — Another tool afterwards (Medium / Watercolor)"
    expected: "Unchanged laws — byte-identical draw."
    why_human: "Live draw comparison after the repair; probe neutral-identity and watercolor-50 compares stay green automatically."
  - test: "UAT 7 (re-UAT PENDING) — Rail"
    expected: "The tool sits between Medium and Watercolor, mixed-case label, own glyph."
    why_human: "Visual rail layout, label casing and icon appearance are live-UAT territory."
  - test: "UAT 8 (re-UAT PENDING) — Blender over a Medium impasto stroke"
    expected: "Colour and relief move together — the bump keeps its pigment; where only one exists, that field alone moves."
    why_human: "Live coupled feel; probe row coupled covers the coupling numerically (both / colourOnly / reliefOnly)."
  - test: "UAT 9 (re-UAT PENDING) — Blender with a tips-library texture tip, at Dilution 0 and with dilution > 0"
    expected: "The smear's footprint follows the tip mask — never a hard or soft round — and dilution widens the brush's own footprint uniformly (1..1.5x) rather than changing its geometry."
    why_human: "Live tip-library pick with a visual footprint check; probe row tipFootprint covers the moving-stroke change-map separation (round holeFraction 0.078 vs textured 0.3364). The §3 dilution-spread reading needs artist eye."
  - test: "UAT 10 (re-UAT PENDING) — Blender light / hard pressure + size"
    expected: "The footprint follows the brush characteristics (size + pressure size) like a brush stroke."
    why_human: "Live pressure-size feel; bindBlenderFootprint and radius plumbing are code-verified."
  - test: "UAT 11 (re-UAT PENDING) — Blender over wet watercolor"
    expected: "The standing water pushes with the stroke and the wet pigments mix like a diluted wash; a dry sheet stays dry."
    why_human: "Live watercolor-mode interaction; probe row watercolorPush covers push/mix numbers (wetShift 0.0086, mixOverlapGain 0.172) and dryPatch zeroes."
  - test: "UAT 12 (re-UAT PENDING) — Select the Blender"
    expected: "Top bar: Brush size, Blend strength, Dilution only; Paint tab: the blender rows only — Pigment, Brush response, Tip spacing mode hidden."
    why_human: "Live UI visibility; aquarelleParamVisibility.test.ts pins the visibility matrix automatically."
  - test: "SPECS §3 reading — artist confirmation of the dilution-spread interpretation"
    expected: "The artist accepts that dilution widens the brush's own footprint uniformly (blenderSpread 1..1.5, q /= max(spread, 0.001) after the tip aspect, before rotation; the tip mask, aspect, rotation, roughness and paper grain still govern it) as a scalar widening of the footprint the brush already has — not a change to the footprint geometry."
    why_human: "Product/spec interpretation flagged in the SUMMARY for live UAT confirmation (rows 1 and 9); it is a wording judgement, not a code invariant."
---

# Quick 261225-mwa: Fix the Blender dab law — Verification Report

**Phase Goal:** Fix the Blender dab law — the stroke erases instead of smearing (UAT row 1 failed). Root cause: (1) blenderDepositFS / blenderReliefFS evaluate the footprint mask at the destination vUv while sampling the snapshot one motion lag back (suv = vUv − uOffset) → per-dab mass loss even at dilution 0; (2) blenderCarry = w × (1 − 0.6·dilution) subtracts mass per dab at the default Dilution 50; (3) ~14× dab overlap compounds it. Fix: mask-at-source on colour + relief deposits, mass-conserving dilution (blenderSpread + blenderCarry = blenderWeight / spread², uSpread), raised probe keepFrac pin + re-baselined baselines/blender.json, probe proof at default 50/50 and dilution 0, updated pins + skill docs.
**Verified:** 2026-12-25T16:05:02Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Mask at source: `blenderDepositFS` / `blenderReliefFS` compute `suv = vUv - uOffset` FIRST and evaluate `blenderFootprint(suv, uSpread)`; attenuation shaders evaluate the same helper at `vUv` with the same `uSpread`; per-dab mass conserved; a dwell is an identity | ✓ VERIFIED | `shaders.ts:357-360` (deposit: `vec2 suv = vUv - uOffset;` then `float f = blenderFootprint(suv, uSpread);` then `o0/o1 = texture(uSnapA/B, suv) * (uStrength * f)`), `372-374` (relief), `329`/`340` (atten at `vUv, uSpread`), helper `270-274` (`q /= max(spread, 0.001)` after `q.y /= uTipAspect`, before rotation/discard). Pins `blender.test.ts:302-341` (suv ordering index, 2-arg call at suv). Fresh probe (real headless WebGL2) keepFrac lr 0.9597 / rl 0.9608 (100/0), default 0.9424 (50/50), relief 0.9837 — mass retained across the ~14× overlap; offset-0 cancels because the same helper+spread runs at `vUv` and `suv=vUv` |
| 2 | Dilution = uniform spread of the ONE shared mask: `blenderSpread(d) = 1 + BLENDER_DILUTE_SPREAD(0.5) * clamp01(d)` (1 / 1.25 / 1.5); `blenderCarry = blenderWeight / spread²` is the strength of BOTH attenuation and deposit (dilution 0 bit-exact weight); one strength, one mask, one offset | ✓ VERIFIED | `blenderLaw.ts:86-112` (`blenderSpread`, `blenderCarry`, `blenderWeight` unchanged at 96-99); `Engine.ts:5515-5516` computes `carry` + `spread`; `5559`/`5565` atten/reliefAtten `uAmount = carry`; `5572`/`5580` dep `uStrength` / reliefDep `uAmount = carry`; `bindBlenderFootprint` binds `uSpread` on all 4 draws (`5558/5564/5570/5578`, helper `5689-5695`). `blender.test.ts` 36/36 pass (spread numerics, carry grid = weight/spread², dilution-0 `toBe(blenderWeight(...))`, Engine wiring pins) |
| 3 | Constants: `BLENDER_DILUTE_SPREAD` 0.5 replaces `BLENDER_DILUTE_GAIN` 0.6; `BLENDER_STAMP_EXTENT` 1.6 → 2.0; `BLENDER_LAG_FRAC` 0.35, `BLENDER_PRESS_MIN` 0.35, `BLENDER_WATER_MAX` 0.45, `BLENDER_PUSH` 0.25, `BLENDER_DWELL_PUSH` 0.5, `blenderWeight`/`blenderWet`/`blenderLag` unchanged | ✓ VERIFIED | `blenderLaw.ts:53-74` exact values; `BLENDER_DILUTE_GAIN` absent from src/probe/app/skills (grep clean); baseline echoes `{lagFrac 0.35, pressMin 0.35, diluteSpread 0.5, waterMax 0.45, push 0.25, dwellPush 0.5, stampExtent 2}`; harness pins `harness.test.ts:4456-4464`; `dabRect`/`srcRect`/`spanRect` still read the constant (`Engine.ts:5532/5541/5542`) |
| 4 | Probe proves smear-not-erase: `smearColour` lr+rl (100/0) + default arm (50/50) shift down-stroke and keepFrac inside `[0.85, 1.02]`; `movedRelief` same keep band; `tipFootprint` reworked to a moving-stroke change map at dilution 0 (round smooth, textured holey); baseline re-recorded with pass true and compare exits 0 | ✓ VERIFIED | `probe.ts:16188-16205` thresholds (`keepFracMin 0.85`, `keepFracMax 1.02`, `smearDefaultShiftMin 0.01`, `smearDefaultPeakShiftMin 0.008`); `smearColour` `16246-16292` (opts + default 50/50 + shift floors + keep band); `movedRelief` `16304-16320` (keep band both sides); `tipFootprint` `16381-16439` (`blenderChangeMap` `10453-10503`, moving run, dilution 0). Fresh `run.mjs --gate blender --scenario blender` → pass true, verdict MEDIUM-ENGINE CAPTURED; lr shift 0.0682/peak 0.083/keep 0.9597, rl 0.0679/0.083/0.9608, default 0.0233/0.0166/0.9424, relief 0.0698/0.083/0.9837; tip round hole 0.078 vs textured 0.3364, holeRatio 4.3128, covRatio 2.4451; `compare.mjs blender` PASS 12/12 |
| 5 | Pins + docs: `blender.test.ts` and `harness.test.ts` updated to the new truth without loosening; SKILL.md Blender entry describes the repaired law, constants and probe evidence | ✓ VERIFIED | `blender.test.ts` 36/36 pass (imports `blenderSpread`/`BLENDER_DILUTE_SPREAD`, `uSpread` in `BLENDER_FOOTPRINT_UNIFORMS:98`, 2-arg signature + q-scale ordering `246-254`, suv-before-footprint index pins `315-318`/`335-338`, Engine import block drops weight `not.toContain('blenderWeight')`, carry both sides `471-474`, `uSpread` bind + 4 call sites `503-515`); `harness.test.ts` blender describe 6/6 pass (import anchor `BLENDER_DILUTE_SPREAD:` `4397`, helper list `blenderChangeMap`+`blenderMixOverlap`, constants/thresholds equals `4456-4482`, default arm pins `4511-4518`, keep caps, tip change-map pins `4542-4547`); SKILL.md `175-223` + description keywords `blenderSpread, BLENDER_DILUTE_SPREAD, uSpread` (line 3) |
| 6 | Gates: package build + check + vitest pass; app typecheck + vitest pass except the 2 named pre-existing files; cargo brush_responses + script_library pass; probe blender compare 0; neutral-identity + watercolor-50 compares clean (digests unchanged); live UAT rows PENDING in SUMMARY | ✓ VERIFIED | Re-ran: package check exit 0; package build pass (tsup ESM+DTS); package vitest 74 files / 1865 passed \| 8 skipped; app typecheck exit 0; app vitest 2 failed files / 9 failed tests (PhysicsPaintReferenceGhost x8, projectIoFailureDialog x1 — last touched in phases 67/66-04, not in this quick), 11312 passed \| 1 skipped \| 96 todo; cargo brush_responses 29 passed, script_library 30 passed; `compare.mjs blender` PASS 12/12 (fresh capture); neutral-identity PASS 12/12 (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d); watercolor-50 PASS 12/12 (--size 1080); SUMMARY § Live UAT rows records rows 1-12 re-UAT PENDING |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/blenderLaw.ts` | `blenderSpread`, `blenderCarry = weight / spread²`, `BLENDER_DILUTE_SPREAD` 0.5 (replaces GAIN), `BLENDER_STAMP_EXTENT` 2.0, repaired header | ✓ VERIFIED | 127 lines; `53-74` constants, `86-89` spread, `108-112` carry, `118-126` wet/lag; GAIN gone |
| `packages/efx-watercolor/src/playground/params.ts` | dilution JSDoc rewritten to spread law (comment-only) | ✓ VERIFIED | `92-99`; diff is comment-only (no code) |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | blendStrength/dilution JSDoc to spread law (comment-only) | ✓ VERIFIED | `133-140`; diff is comment-only |
| `packages/efx-watercolor/src/playground/shaders.ts` | `BLENDER_FOOTPRINT`: `uniform float uSpread`, `blenderFootprint(vUv, spread)` + q scale; attenuation at vUv; deposits suv-first at suv | ✓ VERIFIED | `260-306` prelude; `323-375` four shaders; placement after tip aspect `273-274`, before rotation `277-278` |
| `packages/efx-watercolor/src/playground/Engine.ts` | case 'blender': carry + spread, carry on atten & reliefAtten, `bindBlenderFootprint(..., spread)` ×4 binds uSpread; import drops weight helper adds blenderSpread | ✓ VERIFIED | import `74-83` (no `blenderWeight`); `5515-5516`; `5559/5565/5572/5580`; `5558/5564/5570/5578`; helper `5689-5695`; comment-only mention of `blenderWeight` at `5504` |
| `packages/efx-watercolor/src/playground/blender.test.ts` | law + shader + Engine wiring pins to the new truth, no loosening | ✓ VERIFIED | 660 lines, 36 tests pass; all changed pins are additions/strengthened (negative not.toContain pins added) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | thresholds, default arm, movedRelief cap, tipFootprint change map, constants echo | ✓ VERIFIED | `10438-10503` `BlenderChangeMap`; `10655` `blenderMixOverlap`; `16188-16205` thresholds; `16246-16292` smear; `16304-16320` relief; `16381-16439` tip; `16617`/`16621` echo `diluteSpread`/`stampExtent` |
| `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | re-recorded: constants, thresholds, all rows pass, keepFracs in band | ✓ VERIFIED | pass true, verdict MEDIUM-ENGINE CAPTURED; constants/thresholds match probe; all 7 pass rows true + screen evidence; fresh run reproduces all values; compare 12/12 |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | blender describe updated to the new truth | ✓ VERIFIED | 6 blender tests pass; import anchor, helpers, constants, thresholds, default arm, keep caps, tip change-map, overlap pins |
| `.claude/skills/efx-studio-paint/SKILL.md` | Blender entry: repaired law, constants, probe evidence, keywords | ✓ VERIFIED | `175-223` entry + line 3 keywords; constants `203-206`; probe evidence `219-223` |
| `.planning/quick/.../261225-mwa-SUMMARY.md` | law, decision, calibration, measured evidence, gates, UAT PENDING | ✓ VERIFIED | Present (untracked, orchestrator commits); includes deviations, gate table, Live UAT rows PENDING |

### Key Link Verification

`gsd-tools query verify.key-links` is not applicable to the quick-task layout; verified manually against the source.

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `blenderLaw.ts` `blenderCarry` / `blenderSpread` | `Engine.ts` case 'blender' (atten uAmount, reliefAtten uAmount, dep uStrength, reliefDep uAmount, uSpread) | one strength bound on BOTH attenuation and deposit, one spread on all four footprint programs | ✓ WIRED | `Engine.ts:5515-5516` then `5559/5565/5572/5580` all `carry`; `5558/5564/5570/5578` all `spread`; `5689-5695` binds `uSpread` |
| `shaders.ts` `BLENDER_FOOTPRINT` `blenderFootprint(vUv, spread)` | `blenderAttenFS`/`blenderReliefAttenFS` (vUv) and `blenderDepositFS`/`blenderReliefFS` (suv = vUv - uOffset) | `uSpread` + same prelude | ✓ WIRED | `329`/`340` at `vUv, uSpread`; `357-358`/`372-373` at `suv, uSpread`; same helper, same uniform |
| `Engine.ts` case 'blender' snapshot (`blenderSnap` = ink.read + fixed; reliefRead blit) | `blenderDepositFS` / `blenderReliefFS` sampled at `suv = vUv - uOffset` | `uOffset` (motion lag) shared by colour and relief on one footprint | ✓ WIRED | `Engine.ts:5544` blit; `5571-5574` uOffset/uSnapA/B; `5579-5581` uOffset/uReliefSnap |
| `probe.ts` `smearColour` (lr, rl, default 50/50) + `movedRelief` | `baselines/blender.json` thresholds `keepFracMin 0.85` / `keepFracMax 1.02` | keepFrac band asserted per arm; harness pins baseline == thresholds | ✓ WIRED | `probe.ts:16271-16276` / `16316-16317`; harness `4465-4482` equals; fresh probe passes |
| `.claude/skills/efx-studio-paint/SKILL.md` Blender entry | `blenderLaw.ts` constants + five blender shaders | one skill law block naming constants, mask-at-source, dilution spread | ✓ WIRED | SKILL.md `175-223` names constants 0.35/0.35/0.5/0.45/0.25/0.5/2.0 and the 5 shader names |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `Engine.ts` case 'blender' | `carry` / `spread` | `blenderCarry(P.blendStrength, P.dilution, pr)` / `blenderSpread(P.dilution)` from live params | Yes — real dab inputs, bound to GPU uniforms | ✓ FLOWING |
| `blenderDepositFS` / `blenderReliefFS` | `f`, snapshot sample | `blenderFootprint(suv, uSpread)` + `texture(uSnapA/B, suv)` / `texture(uReliefSnap, suv)` from the RenderTarget snapshot | Yes — real GPU read/write | ✓ FLOWING |
| `probe.ts` smear/relief/tip rows | keepFrac, shift, change map | headless WebGL2 pixel reads of the rendered targets | Yes — measured, not mocked | ✓ FLOWING |
| `baselines/blender.json` | constants/thresholds/rows | emitted from the shipped blenderLaw constants + probe thresholds | Yes — fresh run reproduces all values | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| blender law/shader/Engine pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts` | 36 passed | ✓ PASS |
| blender harness describe (baseline == pins) | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts -t blender` | 6 passed (243 filtered) | ✓ PASS |
| package tsc check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| package build | `pnpm --dir packages/efx-watercolor run build` | ESM + DTS build success | ✓ PASS |
| package full suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 files, 1865 passed \| 8 skipped | ✓ PASS |
| app typecheck | `pnpm --dir app run typecheck` | exit 0 | ✓ PASS |
| app full suite | `pnpm --dir app exec vitest run` | 2 failed files / 9 failed tests (pre-existing), 11312 passed \| 1 skipped \| 96 todo | ✗ FAIL (pre-existing only, not this quick) |
| cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 29 passed | ✓ PASS |
| cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 30 passed | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| blender gate | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` | pass true, verdict MEDIUM-ENGINE CAPTURED, total 4574 ms | ✓ PASS |
| blender compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` | PASS — all 12 fields equal | ✓ PASS |
| neutral-identity compare | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — 12/12 (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d) | ✓ PASS |
| watercolor-50 compare | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — 12/12 | ✓ PASS |

Fresh blender capture summary: `smearColour` lr 100/0 shift 0.0682 peak 0.083 keep 0.9597 pass; rl 100/0 shift 0.0679 peak 0.083 keep 0.9608 pass; default 50/50 shift 0.0233 peak 0.0166 keep 0.9424 pass; `movedRelief` 100/0 shift 0.0698 peak 0.083 keep 0.9837 pass; `tipFootprint` round hole 0.078 / textured hole 0.3364 / holeRatio 4.3128 / covRatio 2.4451 pass; `coupled` shifts 0.0682 colour / 0.0698 relief pass; `watercolorPush` wetShift 0.0086, wetKeepFrac 0.9421, mixOverlapGain 0.172, mixWidthGain 0 (recorded), dry patch zero, pass; `replay` laneDiff all 0, pass; `blankInert` pass.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| mwa-01 | plan 01 | mask-at-source in blenderDepositFS + blenderReliefFS | ✓ SATISFIED | shader source, pins, probe keepFrac 0.94–0.98 |
| mwa-02 | plan 01 | dilution spread law (blenderLaw) + uSpread wiring through prelude and Engine | ✓ SATISFIED | `blenderLaw.ts`, `shaders.ts` prelude, `Engine.ts` bind |
| mwa-03 | plan 01 | probe default 50/50 arm + raised keepFrac pins + re-baseline | ✓ SATISFIED | probe fresh run, baseline, harness pins |
| mwa-04 | plan 01 | tipFootprint moving-stroke rework + change-map instrument | ✓ SATISFIED | `blenderChangeMap` + tip row measured separation |
| mwa-05 | plan 01 | unit + harness pins updated without loosening + skill doc | ✓ SATISFIED | 36 + 6 tests pass; SKILL.md entry + keywords |
| mwa-06 | plan 01 | full gates + SUMMARY with live UAT rows PENDING | ✓ SATISFIED | gates re-run green; SUMMARY records rows 1-12 PENDING |

No orphaned requirements: the plan's `requirements` list (mwa-01..mwa-06) covers every requirement this quick claims; no REQUIREMENTS.md mapping exists for quick tasks.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — no TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER/stub markers in any modified file | — | — |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `packages/efx-watercolor/src/playground/blender.test.ts` | mwa-01, mwa-02, mwa-05 | 36 | 0 | no | Value / Behavioral (law numerics, exact shader literals, ordering pins) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` (blender describe) | mwa-03, mwa-04, mwa-05 | 6 | 0 | no (reads committed baseline + probe source; no baseline-writing from system under test) | Value (baseline equals thresholds/constants/evidence) | PASS |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0 (`writeCapture` at `harness.test.ts:979` writes temp fixtures for compare tests, not expected baselines). **Insufficient assertions:** 0.

### Human Verification Required

The twelve Blender UAT rows (quick 261225-hvk) remain re-UAT PENDING — the artist must confirm live; plus the SPECS §3 dilution-spread interpretation. See frontmatter `human_verification` for the full item list:

1. **UAT 1** — Blender over a painted watercolor stroke at default Blend strength 50 / Dilution 50 and at dilution 0: the colour smears/mixes, no erase, no new pigment.
2. **UAT 2** — Blender over a Medium bump: relief smears, not erased.
3. **UAT 3** — Blender on a blank sheet: inert.
4. **UAT 4** — Pressure follows.
5. **UAT 5** — Undo/redo, leave-reopen + forced re-render.
6. **UAT 6** — Another tool afterwards unchanged.
7. **UAT 7** — Rail seat/label/glyph.
8. **UAT 8** — Colour + relief coupled over impasto.
9. **UAT 9** — Tips-library texture tip footprint + dilution spread reading.
10. **UAT 10** — Pressure + size footprint.
11. **UAT 11** — Watercolor mode push + mix; dry stays dry.
12. **UAT 12** — Top bar / Paint tab visibility.
13. **SPECS §3 reading** — artist confirms dilution = uniform scalar widening of the brush's own footprint (1..1.5x) is acceptable as "the footprint geometry stays the brush's".

### Deviations Reviewed (recorded in SUMMARY, not gaps)

- **watercolorPush mixing gate re-derived** (`mixWidthGainMin 12` → `mixOverlapGainMin 0.08` on measured mixed-pigment overlap gain 0.172, ~2.15x headroom): measured `mixWidthGain` fell to 0 under the repair (the old 20 was the erasing cascade). The plan explicitly anticipated re-deriving a floor from the measured value with ≥2x headroom; the new measure is recorded and pinned (`harness.test.ts:4554-4555`). Accepted.
- **tipFootprint thresholds re-derived** on the moving-stroke change map (`tipRoundHoleMax 0.02→0.15`, `tipTexturedHoleMin 0.25→0.2`, `tipCovRatioMin 3→1.2`; measured round 0.078, textured 0.3364, holeRatio 4.3128, covRatio 2.4451; each ≥1.7x headroom). The old thresholds belonged to the now-removed dwell loss map (measurements not comparable) and the plan forbade a threshold the measured round arm violates (0.078 > 0.02). Accepted.
- **watercolor-50 needs `--size 1080`** (baseline is 1080x1080). Command correction, compare PASS.
- **App flake `physicPaintBridge.test.ts`** under full-suite CPU contention: did NOT reproduce in this verification run (full suite had exactly the 2 expected pre-existing failing files). No action.

### Gaps Summary

No gaps. All six automated must-have truths are verified in the codebase and re-proven by a fresh headless-WebGL2 probe run: mask-at-source in both deposit shaders, the mass-conserving dilution spread (`blenderSpread` + `blenderCarry = weight / spread²`, `uSpread` wired through the prelude and Engine on all four footprint programs), constants (`BLENDER_DILUTE_SPREAD` 0.5, `BLENDER_STAMP_EXTENT` 2.0), the raised keepFrac band [0.85, 1.02] with a measured default 50/50 arm, the reworked moving-stroke tip row, re-recorded baseline (compare 12/12), updated pins + skill doc, and all gates re-run green (package build/check/vitest, app typecheck/vitest with only the named pre-existing failures, cargo, probe blender/neutral-identity/watercolor-50 compares). Status is `human_needed` only because the twelve live Blender UAT rows remain PENDING (artist live-UAT is human and not a gap for this automated verification).

---

_Verified: 2026-12-25T16:05:02Z_
_Verifier: Claude (gsd-verifier)_
