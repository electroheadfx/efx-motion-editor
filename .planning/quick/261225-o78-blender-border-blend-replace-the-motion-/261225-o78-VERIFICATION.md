---
phase: 261225-o78-blender-border-blend-replace-the-motion-
verified: 2026-12-25T17:30:44Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261225-o78-blender-border-blend-replace-the-motion-/261225-o78-PLAN.md
  - .planning/quick/261225-o78-blender-border-blend-replace-the-motion-/261225-o78-SUMMARY.md
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/blenderLaw.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
covered_digest: "v4:sha256:d18343402c0261554f0c322eb4e38d959ab7e46d122e8f465dcbefcc7d7241be"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Studio live UAT (artist): with the Blender tool on a red|blue seam at default Blend strength 50 / Dilution 50, and again at Dilution 0, stroke along the border and watch the colours blend in place."
    expected: "The stroke mixes the two colours meeting at the border (border blend in place); the result is a blend, not a hard dark smudge."
    why_human: "Visual feel of the blend strength is the artist's judgment; the probe measures overlap gain / keep band / control-band digest only."
  - test: "Studio live UAT (artist): paint a dark blob and a light/blank area, run the Blender at Blend strength 50 / Dilution 50 and at higher strengths."
    expected: "The sheet never darkens past the source pigment (no additive darkening); paint is never pushed out leaving empty paper under the stroke."
    why_human: "Perceived darkening / push-out on real strokes is a human visual judgment; the probe asserts max colour magnitude and band totals on synthetic scenes."
  - test: "Studio live UAT (artist): run the Blender over wet paint / a wet seam and over dry paint."
    expected: "Colour blends with colour; no water is added, no fluid is pushed; the tool stays in colour (Medium) mode."
    why_human: "Wet-lane behaviour on live strokes is observable only on screen; the probe asserts wet conservation + centroid shift on a fixed wet scene."
  - test: "Studio live UAT (artist): compare the Blender at default Blend strength 50 / Dilution 50 against the max Blend strength 100 / Dilution 100."
    expected: "Confirm the max-strength blend still reads as a border blend (the probe's noDarkening row measured a stroke-band colour total of 0.60x pre at 100/100 — accepted by that row's rule — while the max texel never grew)."
    why_human: "Whether the strong end of the range feels like a blend or like thinning paint away is a look judgment; the probe measures only band totals / max magnitude."
---

# Quick 261225-o78: Blender in-place border blend — Verification Report

**Phase Goal:** Replace the Blender's motion-lag smear with an in-place non-additive border blend (convex mix of the neighbourhood average of the snapshot) — colour-medium only, no water, no push, no darkening past the source — proven by a rebuilt probe and re-recorded baseline, docs rewritten, all gates green.
**Verified:** 2026-12-25T17:30:44Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | In-place border blend: snapshot C = ink.read + fixed + relief blit; mask f(vUv) = blenderFootprint(vUv, uSpread) gates attenuation AND deposit at the SAME vUv; a = carry x f; deposit adds A x a (ONE/ONE) where A is the Vogel-disk average of the snapshot (BLENDER_MIX_TAPS taps, per-dab phase from the uPoint hash, rho = uMixRadius x uRadius x uSpread x sqrt((i + 0.5)/N), uv offset vec2(cos(th) rho / uAspect, sin(th) rho)); C' = C(1 - a) + A x a; R' = R(1 - a) + RAvg x a; gated ONLY by f(vUv), no offset/transport/lag/push | ✓ VERIFIED | `shaders.ts:353-378` blenderDepositFS: `float f = blenderFootprint(vUv, uSpread)` (361) before the loop, phase (362), `const float N = ${glslFloat(BLENDER_MIX_TAPS)}` (363), `rhoMax = uMixRadius * uRadius * uSpread` (364), golden-angle loop 367-373, `a0 /= N; a1 /= N;` (374-375), `o0 = a0 * (uStrength * f)` (376-377); `blenderReliefFS` 382-402 same kernel on `uReliefSnap`, `o0 = vec4(sum * uAmount * f)` (401); atten shaders evaluate the same `blenderFootprint(vUv, uSpread)` (332, 343); no `uOffset` in either deposit shader (`blender.test.ts:330,365` pins). `Engine.ts:5527` single `rect = this.stampRect(dx,dy,dr,dw,dh,BLENDER_STAMP_EXTENT)`, relief blit 5528, blenderSnap draw 5536, ZERO/ONE_MINUS_SRC_COLOR 5539, ONE/ONE 5551, `uMixRadius` bound 5555/5563, `uStrength! = carry` 5556, `uAmount! = carry` 5564. blender.test.ts 36/36 passed; fresh probe run pass (borderBlend overlap gain 0.218, keepFrac 0.976, control digest equal; noDarkening postMax 0.701039 <= preMax 2.65267 + tol; reliefMix peakDrop 0.656463 / peakKeep 0.7794 / keepFrac 0.8853; coupled both lanes; wetMix wetKeepFrac 0.9444 / wetShift 0.0046) |
| 2 | Law constants: BLENDER_MIX_RADIUS 0.75, BLENDER_MIX_TAPS 12, BLENDER_STAMP_EXTENT 3.3; dead symbols deleted (BLENDER_LAG_FRAC, BLENDER_WATER_MAX, BLENDER_PUSH, BLENDER_DWELL_PUSH, blenderLag, blenderWet); kept: blenderWeight, BLENDER_PRESS_MIN 0.35, blenderSpread, BLENDER_DILUTE_SPREAD 0.5, blenderCarry, BLENDER_STAMP_EXTENT, clamp01. Colour-medium only: case 'blender' drops wetAmt/watercolorMode/brushWet/reliefDilute/reliefErode/splatVelocity/splatVelocityRaw and the wet/erode/push arms; dirX/dirY/lag/offX/offY/srcRect/union gone; rect = dab stampRect; snapshot blit + snap draw, attenuate-then-deposit, canWake gate, touch/protectHistory, bindBlenderFootprint, spacing/radius arms and every other tool byte-identical | ✓ VERIFIED | `blenderLaw.ts` exports exactly: BLENDER_PRESS_MIN 0.35 (57), BLENDER_DILUTE_SPREAD 0.5 (60), BLENDER_MIX_RADIUS 0.75 (67), BLENDER_MIX_TAPS 12 (70), BLENDER_STAMP_EXTENT 3.3 (80), clamp01 (83), blenderSpread (92), blenderWeight (102), blenderCarry (115) — dead names absent. `git show 3020a5d88 -- Engine.ts` has only 5 hunks: import block (now BLENDER_MIX_RADIUS, BLENDER_STAMP_EXTENT, blenderCarry, blenderSpread — lines 74-79) and the case 'blender' body (5490-5570); slice grep for brushWet/reliefDilute/reliefErode/splatVelocity/watercolorMode/dirX/dirY/offX/offY/uOffset/srcRect/union(/wetAmt/lag returns 0 matches; `bindBlenderFootprint` (5659-5665) untouched; blenderSpread/Weight/Carry bodies unchanged in the diff; only blender.json changed among baselines (git diff 6107122fb..HEAD) |
| 3 | Probe proves the border-blend law: 9 rows (blankInert, borderBlend, noDarkening, reliefMix, coupled, tipFootprint, wetMix, replay, screen); borderBlend mixes red|blue at the seam (overlap gain, keep band, byte-identical control); noDarkening postMax <= preMax + tol; reliefMix peak drops, kept, colour zero, control zero; coupled changeFrac = 1 − keepFrac with single-field arms zero; tipFootprint rim stroke passes committed gates tightened by class; wetMix mixes, conserves, no shift, dry control; replay + screen; constants/thresholds echo; baselines/blender.json pass true; compare.mjs blender exits 0 | ✓ VERIFIED | `baselines/blender.json`: pass true, verdict MEDIUM-ENGINE CAPTURED, constants {pressMin:0.35, diluteSpread:0.5, mixRadius:0.75, mixTaps:12, stampExtent:3.3}, 16 thresholds, 9 rows in order — 8 law rows pass true, screen evidence only. Re-ran the probe fresh (`node .../run.mjs --gate blender --scenario blender`, headless Chrome, exit 0): regenerated `/tmp/medium-engine/blender.json` whose rows/thresholds/constants are byte-equal to the committed baseline; `compare.mjs blender` → PASS all 12 fields equal, exit 0. Thresholds vs measured: reliefPeakDropMin 0.32 = half of 0.656463; reliefPeakKeepMin 0.75 just below measured 0.7794; coupledChangeRatioMax 1.5 (measured 1.1325, capped at committed 1.8); tipRoundHoleMax 0.13 (measured 0.1035, capped at committed 0.15); tipTexturedHoleMin 0.2 / tipHoleRatioMin 2 / tipCovRatioMin 1.2 committed floors bind (measured 0.3889 / 3.7575 / 2.199); keepFracMin 0.85, keepFracMax 1.02, wetKeepMin 0.8, wetKeepMax 1.02 held; no committed gate loosened. New helpers `blenderRectDigest` (probe.ts:10400) + `blenderRunVertical` (10198); `blenderChangeMap` is the rect-window map (10482); `blenderTransitionWidth` deleted (0 matches). Sweep calibration (reliefMix/coupled 20/50, wetMix 10/0) is the plan's allowed "value calibrated from measurement" stimulus adjustment, documented in the SUMMARY; thresholds unchanged |
| 4 | Pins and docs: blender.test.ts and harness.test.ts updated to the new truth without loosening (law numerics, kernel shader pins — no uOffset, uMixRadius uniform, tap count from BLENDER_MIX_TAPS, mask at vUv on atten AND deposit, Engine wiring without the lag/wet/watercolor arms, constants/thresholds echo); SKILL.md Blender entry rewritten to the in-place border-blend law (dated 2026-12-25 ruling, superseding SPECS §4's watercolor push clause and the smear/push law); comment-only JSDoc in params.ts and aquarelleRecordState.ts | ✓ VERIFIED | `blender.test.ts` (704 lines, 36 tests passed): constants 123-127, removed-export names 132-137, deposit shader pins 297-336 (uMixRadius, phase, rhoMax, loop bound template, th/rho/tuv, a0/a1 divide, multiply by f, footprint-before-loop ordering, no uOffset/suv), relief shader pins 338-370, `import { BLENDER_MIX_TAPS } from './blenderLaw'` 372-376, Engine import block 402-423, negative pins 454-477 and colour-medium-only 567-587, misc 589-611. `harness.test.ts` blender describe 4378-4638 (249 tests in file, all pass): 9-row list, law import names + removed names, helper list, constants/thresholds toEqual, per-row evidence, identity digest pins d2bd637a/291d4a11/6ba88334/13b8af1d, baselines dir list. SKILL.md:175-232 rewritten (supersession note line 176-179; BLENDER_MIX_RADIUS/TAPS/uMixRadius/Vogel disk lines 190-207; colour-medium only 208-210; 9-row probe 228-232); description line 3 carries BLENDER_MIX_RADIUS, BLENDER_MIX_TAPS, uMixRadius, Vogel disk, border blend, in-place mix and no BLENDER_LAG_FRAC. params.ts / aquarelleRecordState.ts diff in 3020a5d88 is JSDoc-only |
| 5 | Gates: package build + check + vitest run pass; app tsc --noEmit + vitest run pass (only 2 named pre-existing failing files); cargo brush_responses + script_library pass; probe blender, neutral-identity and watercolor-50 (--size 1080) compares exit 0; stale red-over-blue-50 baseline untouched; live UAT rows PENDING in the SUMMARY | ✓ VERIFIED | Reproduced at HEAD 2f045914a: `pnpm --dir packages/efx-watercolor run build` exit 0; `run check` exit 0; `exec vitest run` → 74 files, 1865 passed, 8 skipped; `pnpm --dir app exec tsc --noEmit` exit 0; app vitest JSON → 11418 tests, 11312 passed, 9 failed, failing files only PhysicsPaintReferenceGhost.test.ts (8) and projectIoFailureDialog.test.ts (1); cargo brush_responses 29 passed / script_library 30 passed; fresh blender probe + compare exit 0; fresh neutral-identity run + compare PASS; fresh watercolor-50 (--size 1080) run + compare PASS; red-over-blue-50 untouched (no commits to it after 6107122fb); SUMMARY.md lines 275-284 carry the four live UAT rows PENDING |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Deferred Items

None — quick task; no later milestone phase covers any item.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/blenderLaw.ts` | BLENDER_MIX_RADIUS 0.75, BLENDER_MIX_TAPS 12, BLENDER_STAMP_EXTENT 3.3, dead symbols removed, header rewritten | ✓ VERIFIED | 119 lines; exports listed above; imported by shaders.ts:25, Engine.ts:74-79, probe.ts and blender.test.ts |
| `packages/efx-watercolor/src/playground/shaders.ts` | blenderDepositFS / blenderReliefFS Vogel-disk neighbourhood-average samplers, uMixRadius, uOffset dropped; prelude + atten shaders unchanged | ✓ VERIFIED | 353-402; BLENDER_FOOTPRINT 263-309 unchanged (comment edits only at 310-345); no uOffset in the two deposit shaders |
| `packages/efx-watercolor/src/playground/Engine.ts` | case 'blender': carry + spread only, one stampRect, uMixRadius on dep/reliefDep, no watercolor arms; import block = 4 names | ✓ VERIFIED | 74-79, 5490-5570; bindBlenderFootprint 5659-5665 unchanged |
| `packages/efx-watercolor/src/playground/blender.test.ts` | law pins, kernel shader pins, Engine wiring pins, constants echo | ✓ VERIFIED | 704 lines; 36 tests passed |
| `packages/efx-watercolor/src/playground/params.ts` + `app/src/components/physic-paint/view/aquarelleRecordState.ts` | comment-only JSDoc | ✓ VERIFIED | diff in 3020a5d88 is JSDoc-only (in-place border blend, no wet push / blenderWet) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | rows blankInert, borderBlend, noDarkening, reliefMix, coupled, tipFootprint, wetMix, replay, screen; helpers blenderRectDigest + blenderRunVertical; constants echo | ✓ VERIFIED | 16190-16734; 9-row object 16703-16713; capture pass = 8 rows 16726-16733 |
| `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | re-recorded: 9 rows, constants + thresholds echo, pass true | ✓ VERIFIED | verified equal to a fresh probe run (rows/thresholds/constants byte-equal) |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | blender describe updated: 9 rows, import names, helpers, constants/thresholds equals, row evidence pins | ✓ VERIFIED | 4378-4638; 249 tests passed |
| `.claude/skills/efx-studio-paint/SKILL.md` | Blender entry + description keywords rewritten | ✓ VERIFIED | 175-232 + description line 3 |
| `.planning/quick/261225-o78-blender-border-blend-replace-the-motion-/261225-o78-SUMMARY.md` | law + measured evidence + thresholds + gates + UAT PENDING | ✓ VERIFIED | exists (untracked — orchestrator docs commit pending); UAT rows PENDING at 275-284 |

**Artifacts:** 10/10 verified

## Key Link Verification

(gsd-tools `verify.key-links` / `verify.artifacts` are not applicable to this quick plan: its `must_haves.artifacts` and `must_haves.key_links` are prose strings, not path-shaped objects — the verb reports 0 artifacts and "Source file not found (from: must be a relative file path)". Links were verified manually against the code below; the link list itself is 5/5.)

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| blenderLaw.ts BLENDER_MIX_RADIUS / BLENDER_MIX_TAPS / blenderCarry / blenderSpread | shaders.ts blenderDepositFS / blenderReliefFS + Engine case 'blender' | uMixRadius uniform; tap count template-interpolated | ✓ WIRED | `shaders.ts:25` imports BLENDER_MIX_TAPS, `${BLENDER_MIX_TAPS}` at 367/394 and `${glslFloat(BLENDER_MIX_TAPS)}` at 363/391; `Engine.ts:75,5555,5563` binds `uMixRadius` = BLENDER_MIX_RADIUS on dep and reliefDep; `5556 uStrength = carry`, `5564 uAmount = carry`, `uSpread` via bindBlenderFootprint 5542/5548/5554/5562 |
| shaders.ts BLENDER_FOOTPRINT `blenderFootprint(vUv, uSpread)` | blenderAttenFS / blenderReliefAttenFS at vUv and blenderDepositFS / blenderReliefFS at vUv | uSpread + one prelude | ✓ WIRED | `shaders.ts:332,343,361,389` all call `blenderFootprint(vUv, uSpread)`; `${BLENDER_FOOTPRINT}` interpolated in exactly 4 shaders (test at blender.test.ts:378-385); no `suv` in deposit shaders |
| Engine snapshot (blenderSnap = ink.read + fixed; reliefRead blit) over one rect = stampRect(..., BLENDER_STAMP_EXTENT) | deposit shaders sample uSnapA / uSnapB / uReliefSnap at kernel taps around vUv | BLENDER_STAMP_EXTENT 3.3 covers spread x (sqrt(2)+0.75) r = 3.25 r at spread 1.5 | ✓ WIRED | `Engine.ts:5528` relief blit; 5536 snap draw; 5557-5558 uSnapA/B = blenderSnap.tex[0]/[1]; 5565 uReliefSnap = reliefRead.tex[0]; const 80 = 3.3; probe borderBlend/reliefMix keep bands + overlap pass |
| probe.ts borderBlend / noDarkening / reliefMix / wetMix rows | baselines/blender.json thresholds + constants echo → harness.test.ts pins | measured overlap gain, keep band, control digest, max magnitude, wet conservation | ✓ WIRED | probe.ts 16241-16626 computes and gates every row; baseline equals fresh run; harness pins (4520-4605) assert each against thresholds |
| SKILL.md Blender entry | blenderLaw.ts constants + the five blender shaders | one skill law block naming the border-blend law, constants, superseded SPECS §4 clause | ✓ WIRED | SKILL.md 175-232 |

**Wiring:** 5/5 connections verified

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| probe.ts blender rows → baselines/blender.json → harness.test.ts | row evidence (`borderBlend`, `noDarkening`, `reliefMix`, `coupled`, `tipFootprint`, `wetMix`, `replay`, `screen`) | real headless-WebGL engine (`run.mjs` → probe.ts → WatercolorEngine) | Yes — fresh re-run reproduced every row exactly; compares 12/12 | ✓ FLOWING |
| Engine case 'blender' → shaders | snapshot targets `blenderSnap` / `reliefRead`, attenuated `ink.read` / `fixed` / `relief` | this.ink.read / fixed / relief (live engine state) | Yes — probe digests/pixels differ pre/post and are deterministic | ✓ FLOWING |

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Blender law + shader + Engine wiring pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts` | 36 passed | ✓ PASS |
| Medium-engine harness pins (incl. blender describe) | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 249 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 files, 1865 passed, 8 skipped | ✓ PASS |
| Package types | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 | ✓ PASS |
| App types | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App suite (only the 2 allow-listed pre-existing files fail) | `pnpm --dir app exec vitest run --reporter=json --outputFile=...` + node allow-list check | 11418 tests / 11312 passed / 9 failed = PhysicsPaintReferenceGhost.test.ts 8 + projectIoFailureDialog.test.ts 1; unexpected [] | ✓ PASS |
| Cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 29 passed | ✓ PASS |
| Cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 30 passed | ✓ PASS |

## Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| blender (fresh re-run) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` then `compare.mjs blender` | exit 0; pass true; verdict MEDIUM-ENGINE CAPTURED; 8 law rows pass true; rows/thresholds/constants byte-equal to committed baseline; compare PASS 12/12 | ✓ PASS |
| neutral-identity (fresh re-run) | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | exit 0; PASS 12/12; digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d | ✓ PASS |
| watercolor-50 (fresh re-run, --size 1080) | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` | exit 0; PASS 12/12 | ✓ PASS |

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| o78-01 | 261225-o78-PLAN.md | border-blend law in blenderLaw.ts + kernel dep/relief shaders + Engine wiring (Task 1) | ✓ SATISFIED | Truths 1-2; blender.test.ts 36/36 |
| o78-02 | 261225-o78-PLAN.md | probe borderBlend + noDarkening rows (Task 2) | ✓ SATISFIED | probe.ts 16241-16354; baseline rows pass; fresh run equal |
| o78-03 | 261225-o78-PLAN.md | probe reliefMix + coupled + tipFootprint + wetMix + replay/screen + re-recorded baseline (Task 2) | ✓ SATISFIED | probe.ts 16356-16734; baseline; compare exit 0 |
| o78-04 | 261225-o78-PLAN.md | blender.test.ts + harness.test.ts pins updated without loosening (Task 1 + 2) | ✓ SATISFIED | Truth 4; no skipped/disabled tests; thresholds not loosened |
| o78-05 | 261225-o78-PLAN.md | SKILL.md Blender entry + comment-only JSDoc (Task 1 + 3) | ✓ SATISFIED | SKILL.md 175-232 + description; JSDoc diff comment-only |
| o78-06 | 261225-o78-PLAN.md | full gates + SUMMARY with live UAT rows PENDING (Task 3) | ✓ SATISFIED (live sign-off is human) | Truth 5; SUMMARY 275-284 PENDING |

**Coverage:** 6/6 requirements satisfied (no orphaned requirements — quick task has no REQUIREMENTS.md mapping).

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `packages/efx-watercolor/src/playground/blender.test.ts` | o78-01, o78-04 | 36 | 0 | No | Value / behavioral pins (constants, shader text, Engine wiring, numerics) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` (blender describe) | o78-03, o78-04 | 249 (file) | 0 | No (pins the recorded probe baseline; the probe is re-run independently and produced the same bytes) | Value | PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker (the probe baseline is produced by the engine probe and independently re-run: fresh run == baseline)
**Insufficient assertions:** 0

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | none (TBD/FIXME/XXX/HACK/PLACEHOLDER/stub scan over all 11 changed files: 0 matches) | — | — |

**Anti-patterns:** 0 found (0 blockers, 0 warnings)

Informational observations (not findings):
- `packages/efx-watercolor/src/playground/blender.test.ts:698-703` — the pre-existing CPU-oracle test ("a blender stamp on the CPU oracle pushes water only, never pigment", deposit.ts) dates from the earlier 261225-hvk quick and was outside this plan's "every other tool untouched" scope. Not a regression of this quick (unchanged since before 6107122fb).
- The `261225-o78-SUMMARY.md` is present but untracked in git (the SUMMARY states the orchestrator owns the docs commit). Not a gap — the artifact exists as the plan requires.
- Sweep calibration: reliefMix / coupled are measured at Blend strength 20 / Dilution 50 and wetMix at 10 / 0 (at 100/100 relief keepFrac measured 0.60 and wet overlap gain ~0.0007). The plan explicitly allowed a sweep "value calibrated from measurement"; no threshold was loosened, and the default-gesture borderBlend row runs at 50/50 (keepFrac 0.976, overlap gain 0.218).
- noDarkening at 100/100 records totalKeepFrac 0.6012 (band colour total falls to 60% of pre) — accepted by that row's pass rule (postMax <= preMax + tol and total <= keepFracMax). Surfaced as a human UAT item for the max-strength feel.

## Human Verification Required

### 1. Blender border blend in place (artist live UAT)

**Test:** In Studio, paint red and blue meeting at a seam, select the Blender and stroke along the border at default Blend strength 50 / Dilution 50, then again at Dilution 0.
**Expected:** The border colours mix in place into a blend (not a hard dark smudge), at default and at dilution 0.
**Why human:** Visual feel of the border blend is the artist's call; the probe measures overlap gain (0.218), keep band (0.976) and a byte-identical control band only.

### 2. Blender never darkens (artist live UAT)

**Test:** Paint a dark blob and a light / blank area; run the Blender over it at default 50/50 and at higher Blend strength.
**Expected:** The result never darkens past the source pigment and does not look additive.
**Why human:** Perceived darkening on live strokes is a human judgment; the probe asserts postMax <= preMax + 0.01 and total <= 1.02 on synthetic scenes.

### 3. Blender never pushes paint away (artist live UAT)

**Test:** Run the Blender over paint with empty paper under / beside it.
**Expected:** Paint is never pushed out leaving empty paper under the stroke.
**Why human:** Visual push-out judgment; the probe asserts wet centroid shift 0.0046 <= 0.005 and zero read/write offset in the code.

### 4. Blender adds no water, stays in colour (Medium) mode (artist live UAT)

**Test:** Run the Blender over wet paint and over dry paint at default 50/50 and at dilution 0.
**Expected:** Colour blends with colour; no water is added, no fluid is pushed; the tool stays colour-medium only.
**Why human:** Wet-lane behaviour on live strokes is only visible on screen; the probe asserts wetKeepFrac 0.9444 in [0.8, 1.02], |wetShift| 0.0046 <= 0.005, dry control zero, and the Engine wiring pins the watercolor arms absent.

### 5. Max-strength blend feel (derived from probe noDarkening)

**Test:** Compare the Blender at default 50/50 against Blend strength 100 / Dilution 100 on painted strokes.
**Expected:** Confirm the strong end still reads as a border blend (the probe's noDarkening row measured the stroke-band colour total at 0.60x pre at 100/100, while the max texel never grew).
**Why human:** Whether the strong end feels like a blend or like thinning paint away is a look judgment the probe's band totals cannot settle.

## Gaps Summary

**No gaps found.** All five must-have truths (law, constants/wiring, probe proof, pins/docs, gates) are verified in the codebase against a fresh probe run and reproduced gates. The only remaining items are the artist's live Studio UAT rows (PENDING by design) and the max-strength observation — so the status is `human_needed`, not `passed`.

## Verification Metadata

**Verification approach:** Goal-backward (quick-task PLAN must_haves; no ROADMAP phase entry for a quick task)
**Must-haves source:** 261225-o78-PLAN.md frontmatter
**Automated checks:** 12 reproduced (build, check, package vitest, blender.test, harness.test, app tsc, app vitest allow-list, 2 cargo targets, 3 probe run+compare)
**Human checks required:** 5
**Re-verification:** No — initial verification

---

_Verified: 2026-12-25T17:30:44Z_
_Verifier: Claude (gsd-verifier)_
