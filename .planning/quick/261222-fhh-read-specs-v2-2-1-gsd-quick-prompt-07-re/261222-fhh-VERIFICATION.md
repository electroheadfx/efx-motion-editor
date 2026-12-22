---
phase: 261222-fhh
verified: 2026-12-22T17:01:51Z
status: gaps_found
score: 0/6 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-decal-relief/SKILL.md"
  - ".claude/skills/efx-paint-decal-relief/references/decal-relief.md"
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/seams-and-files.md"
  - ".claude/skills/efx-paint-solid-bristle/references/solid-tuning.md"
  - ".claude/skills/efx-paint-solid-bristle/references/surface-law.md"
  - ".claude/skills/efx-paint-solid-bristle/references/verification-gates.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-PLAN.md"
  - ".planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-SUMMARY.md"
  - "packages/efx-watercolor/probe/medium-engine/compare.mjs"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/probe/medium-engine/run.mjs"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/lastTouch.test.ts"
  - "packages/efx-watercolor/src/playground/lightResponse.test.ts"
  - "packages/efx-watercolor/src/playground/motionLayer.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
  - "packages/efx-watercolor/src/playground/solidTuning.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.ts"
  - "packages/efx-watercolor/src/playground/underlayPickup.test.ts"
covered_digest: "v4:sha256:6eefa72d004039934d5616475a21647206890b6447baf68628857808a6b2725e"
behavior_unverified: 1
overrides_applied: 0
gaps:
  - truth: "A thick Medium stroke reads smooth: on the study surface paper tooth shows only through each texel's own accumulated film thickness — the stroke body loses tooth while the dry rim and bare paper keep it, and the neutral (non-surface) display plus watercolor and Pen 1B renders stay byte-identical to the shipped app"
    status: failed
    reason: "Probe row 2 (single p=1.0 stroke, 8 Medium responses) pass=false in the verifier's own re-run: only bristle-round and bristle-fiber-soft pass. Five responses miss the dry-rim visRelief > 0.30 bar (impasto-soft 0.0870, impasto-hard 0.1296, chalk 0.2468, solid 0.2347, solid-paint 0.2327) and bristle-acrylic misses bodyVisRelief < 0.02 (0.02043, 0.0004 over). The neutral-identity compare passes (12/12 fields equal), so the neutral-display byte-identity clause holds; watercolor / Pen 1B stay behind the single uBurialOn=false gate."
    artifacts:
      - path: "packages/efx-watercolor/src/playground/toothGate.ts"
        issue: "MEDIUM_BURIAL_THICKNESS shipped at the spec/errata values; row 2 thresholds miss for 6 of 8 responses (measured, not silently tuned)"
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "SOLID_HEIGHT buryFromPress = smoothstep(0.65, 0.95, uPressure) * smoothstep(0.35, 0.75, body) * (1 - smoothstep(0.40, 0.78, lateral)) leaves the dry rim (lateral > 0.65) too buried on 5 responses"
      - path: "packages/efx-watercolor/probe/medium-engine/probe.ts"
        issue: "row2.rows pass=false for 6 of 8 responses in the fresh capture"
    missing:
      - "Human calibration decision on the spec constants (buryFromPress pressure ramp, the 0.40/0.78 lateral edge mask, or the per-response burial thickness) so the dry rim keeps tooth > 0.30 and the body reads < 0.02 on all 8 Medium responses — nothing tuned silently"
  - truth: "Strokes accumulate and grain fades progressively: a thin light stroke still shows paper tooth, and stacked light strokes or a heavy pen bury it — driven by the thickness already deposited (buryFromFilm) and pen pressure (buryFromPress) behind ONE gate that switches the whole burial block off when the Medium response, Emboss or Replace is off, so watercolor, Pen 1B, Replace 0 and the neutral default remain pixel-identical"
    status: failed
    reason: "Probe row 3 (accumulation p=0.25, 1/2/4/8 strokes) pass=false: meanT strictly increasing and visRelief@4 / gPaper@8 pass on all three brushes, but maxJump > 0.50 on bristle-acrylic (0.5535) and bristle-fiber-soft (0.5924) — the gPaper step from 1 to 2 strokes. Probe row 7 shows Medium reliefReplace 0 display exports differ from the pre-law baseline (transparent b5f22be7 vs d33a3e63, pigment bb13bc3b vs 218206ca, screen 12f5504a vs 93b26c01) although deposit digests are identical — the 'Replace 0 pixel-identical' clause fails. Neutral-identity PASS and the single uBurialOn gate is present (Engine.burialOn() = isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0)."
    artifacts:
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "buryFromFilm = smoothstep(0.05 * uSolidBurialThick, uSolidBurialThick, tPrev) gives a gPaper step > 0.50 between the first and second light strokes on acrylic/fiber-soft"
      - path: "packages/efx-watercolor/src/playground/toothGate.ts"
        issue: "MEDIUM_BURIAL_THICKNESS values set the film scale for buryFromFilm (spec constants)"
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "Law 1 display arms (surfaceWeight gPaper, paperColourVis gPaper, granBlock gPaperGran, solidSurfC visC) key on solidW only per spec §3; with reliefReplace 0 the marker still stamps solidW/burial and T is nonzero, so colour grain/granulation is buried in the historical path"
    missing:
      - "Calibration of the film burial ramp (or the burial-thickness table) so the per-stroke gPaper step stays <= 0.50 on all Medium responses"
      - "A contract decision on Medium reliefReplace 0 display gating: gate the Law 1 display arms on burial-active (uBurialOn) or accept display gating of the historical path"
  - truth: "Layer strokes level old relief live = committed: with a surface Medium stroke old ridges are equalized while the stroke paints and the committed sheet matches the live view (the display keeps its 16 texture units — no new sampler), and the open layer no longer erodes old relief before depositing, so the additive film keeps its own thickness"
    status: partial
    reason: "live = committed passes (row 6(c): maxDeltaT 0, screenDiff differingBytes 0, maxRGBDelta 0), the 16 texture units are kept (decalNormalDetail = !(layer && surface), no new sampler in displaySource), the layer erode is skipped under levelActive and the layer keeps its own relief (row 5(b) eroded-mask ratio 0.99219 >= 0.95). But 'old ridges are equalized' misses the probe bar: row 4 reduction 2.68% (acrylic, radiusPx 13.825) / 3.51% (impasto-hard, radiusPx 20) vs >= 65%; and row 6(b) layer-formula parity maxDeltaT 6.568e-4 > 1e-4 (cov/repW diffs 0, meanSigned -4.19e-4 systematic)."
    artifacts:
      - path: "packages/efx-watercolor/src/playground/Engine.ts"
        issue: "beginLevel freezes s.levelRadiusPx = levelRadiusPx(radiusStartPx * dh) = 13.8 px (acrylic) / 20 px (impasto-hard), far below the ~155 px painted half-extent, so the 9-tap mean ~ tS and evalBase ~ tS"
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "strokeLayerReliefFS evalBase branch implemented as specified; the small reduction is a levelRadiusPx reach decision, not an algebra error (analytic evalBase twin matches the GPU: 2.68% vs 2.73%)"
    missing:
      - "Calibration/design decision on levelRadiusPx reach (spec Risks #3 names the radius as the tunable scalar) so the old-ridge std reduction reaches >= 65%"
      - "Decision on the 1e-4 parity tolerance vs R16F accumulation rounding (~14 ulp at T ~ 0.04, systematic -4.2e-4)"
  - truth: "Direct strokes level old relief without self-smoothing: a new non-layer surface stroke over old relief levels the old ridges, keeps its own relief and thickness, telescopes (the sum of per-dab change equals the final equalized relief minus the stroke-start relief) and matches the layer formula within 1e-4 when the edge mask is neutral; the per-dab film change never reads the current relief, so the stroke's own high-frequency relief stays at >= 95% of the no-leveling baseline"
    status: failed
    reason: "No self-smoothing passes: row 5(a) structural slice (containsTCur false, readsReliefRead false, evalBaseCalls 2) and row 5(b) eroded-mask ratio 0.99219 >= 0.95. But row 4 reduction 2.68%/3.51% vs >= 65% ('levels the old ridges'), row 6(a) telescoping maxDeltaT 6.647e-4 and row 6(b) parity maxDeltaT 6.568e-4 vs <= 1e-4 (meanSigned -4.201e-4 / -4.192e-4 systematic; maxCovDiff 0, maxRepWDiff 0)."
    artifacts:
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "bristleReliefUnifiedFS dBase = evalBase(newCov,newRepW) - evalBase(prevCov,prevRepW) implemented as specified; the reduction is limited by the same levelRadiusPx reach as the layer path"
      - path: "packages/efx-watercolor/src/playground/Engine.ts"
        issue: "unified MRT draw into unifiedFBO [relief.tex[0], strokeFilm.tex[0]] no-blend with per-dab reliefRead/strokeFilmRead copies; the signed -4.2e-4 delta is consistent with R16F accumulation rounding over N dabs (ulp 3.05e-5 at T ~ 0.04, ~14 ulp)"
    missing:
      - "Same levelRadiusPx reach calibration decision as the layer path (shared root cause)"
      - "Decision on the 1e-4 telescoping/parity tolerance vs R16F accumulation precision"
  - truth: "Probe, docs and gates close the quick: the tooth-burial v3 probe on the canonical 1024 Medium sheet reports rows 1-7 (row 1 baseline captured before the law), neutral-identity and regression scenes are zero-diff, the four skill families document the law, and the SUMMARY records the measured numbers with the 13 live UAT rows all PENDING (never DONE before live UAT)"
    status: partial
    reason: "Probe v3 scene present and re-run by the verifier (exit 0, deterministic vs prior capture, fhhPresent true, lanes 4, sheet 1024, rows 1-7 present with the row-1 pre-law baseline recorded); neutral-identity compare PASS (12/12 fields equal); four skill families updated (9 files, commit 0b774ba71); SUMMARY records the measured numbers and 13 UAT rows PENDING. BUT the regression scene is NOT zero-diff: Medium reliefReplace 0 display digests differ from the pre-law baseline (transparent b5f22be7 vs d33a3e63, pigment bb13bc3b vs 218206ca, screen 12f5504a vs 93b26c01); probe row 7 pass=true checks tintDrift only (probe.ts L13349) and never compares the recorded digests to a baseline. Deposit digests (relief 43732e61, inkA 4eab6a78, inkB 5d7a9c58, cover 0dca3073, marker 9f15c5dd), paperSwatch df5d20de and paperSheet 34eeb6f2 are equal; paperTint drift 0.002348 < 0.005."
    artifacts:
      - path: "packages/efx-watercolor/probe/medium-engine/probe.ts"
        issue: "row7.pass = tintTexels > 0 && tintDrift < threshold only; the reliefReplaceZero display digests are recorded but not compared (no tooth-burial baseline committed under probe/medium-engine/baselines/)"
      - path: "packages/efx-watercolor/src/playground/shaders.ts"
        issue: "the Law 1 display arms key on solidW only per spec §3 — the §3 formula and Gates row 7 (Medium reliefReplace 0 = 0 diff) disagree at the historical path"
    missing:
      - "Resolve the contract question between spec §3 (display arms keyed on solidW) and spec Gates row 7 (Medium reliefReplace 0 must be 0 diff)"
      - "Wire the row-7 display-digest comparison against the pre-law baseline so the probe's pass flag covers Gates row 7"
behavior_unverified_items:
  - truth: "Each texel's burial thickness survives the whole sheet lifecycle: the surface marker carries the unioned surface law and the burial-thickness numerator, and undo, redo, resize, capture/restore and Clear restore the same bytes (history pool 0 allocates the marker at RGBA16F, capture reads 4 channels, upload writes 4 channels) — so two Medium responses stacked on the same sheet bury paper tooth per texel with no jump or fringe"
    test: "Paint a Medium stroke with Emboss > 0 and Replace > 0, then undo/redo, resize the sheet, capture+restore and Clear; then paint two different Medium responses over each other (e.g. Fiber soft then Impasto soft) on the same sheet"
    expected: "The RGBA16F marker's B lane restores the same bytes through undo/redo/resize/capture-restore/Clear, and the overlapped tooth buries per texel with no visible jump or fringe at the junction"
    why_human: "Presence checks and source pins prove the RGBA16F allocation, 4-channel capture/upload, 6th history-pool slot and 7-entry snapshotLayers only; no runtime test exercises the WebGL round-trip and no probe row stacks two different Medium responses — live UAT row 7 covers the visible junction"
---

# Phase 261222-fhh: Relief grain leveling (Law 1 paper-grain burial + Law 2 old-relief equalization) Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-07-relief-grain-leveling.md and implement it exactly. Scope: (1) Medium burial thickness table (MEDIUM_BURIAL_THICKNESS 8 ids, LEGACY_BURIAL_THICKNESS, burialThickFor), marker RGBA16F B lane (uMarkerBurial, uSolidLiveBurial), visRelief/visColorFn/paintedWeight/evalBase helpers, LEVEL_BASE 0.85, REPLACE_KEEP_BASE 0.92, LEVEL_RADIUS_FACTOR 0.45 / clamp 4..20 px, per-stroke levelRadiusPx; (2) Law 1 display gates (solidSurfC visC frozen at center, paperColourVis, granBlock, centered paperTint, paperCol = paperColourVis) + SOLID_HEIGHT deposit burial under ONE uBurialOn gate; (3) Law 2 layer path (skip layerRelief erode under levelActive, evalBase in strokeLayerReliefFS, liveReliefEq refresh bound on unit 7 for the surface-layer display only, pass-4 marker B, 16 texture units kept); (4) Law 2 direct path (reliefStart snapshot + strokeFilm clear at pointerdown, per-dab reliefRead/strokeFilmRead rect blits, no-blend unified MRT bristleReliefUnifiedFS, telescoping dBase, transient targets in docTargets, historical path gate off); probe tooth-burial v3 rows 1-7 + neutral identity + pins + four skill families; UAT rows 1-13.
**Verified:** 2026-12-22T17:01:51Z (HEAD `0b774ba71`, 9 commits after base `895ea8648`)
**Status:** gaps_found
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | A thick Medium stroke reads smooth: paper tooth shows only through each texel's own accumulated film thickness — the stroke body loses tooth while the dry rim and bare paper keep it, and the neutral display plus watercolor and Pen 1B renders stay byte-identical | ✗ FAILED | Code present and wired (TOOTH_LEVEL_GLSL/TOOTH_GATE_GLSL helpers, SOLID_HEIGHT uBurialOn burial, RGBA16F marker B lane, solidSurfC visC, paperColourVis, granBlock, paperCol = paperColourVis; solidMarker/relief pins green); neutral-identity compare re-run by the verifier PASS (12/12 fields, digests d2bd637a/291d4a11/6ba88334/13b8af1d = committed baseline). BUT verifier re-run of probe tooth-burial row 2 pass=false: only 2/8 Medium responses pass — dry rim visRelief misses > 0.30 on impasto-soft 0.0870, impasto-hard 0.1296, chalk 0.2468, solid 0.2347, solid-paint 0.2327; acrylic bodyVisRelief 0.02043 > 0.02 |
| 2 | Each texel's burial thickness survives the whole sheet lifecycle (marker RGBA16F, history pool 0 sixth slot HALF_FLOAT_RGBA, capture 4 channels, upload gl.RGBA; undo/redo/resize/capture/Clear restore the same bytes) so two Medium responses stacked on the same sheet bury paper tooth per texel with no jump or fringe | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Marker RGBA16F wired across the lifecycle and source-pinned: allocateTargets L1341, allocateHistory pool-0 sixth slot HALF_FLOAT_RGBA L1417, captureWhole 4 channels L2138, uploadWhole gl.RGBA L2185, resizeDocument copy L2085, snapshotLayers 7 entries L6447, docTargets include the new targets L1441 (`Engine.ts`); solidMarker.test.ts / relief.test.ts / coverageLifecycle.test.ts pins green. The runtime round-trip and the stacked-two-responses junction are not exercised by any passing behavioral test and no probe row stacks two different Medium responses — see `behavior_unverified_items` |
| 3 | Strokes accumulate and grain fades progressively (buryFromFilm + buryFromPress behind ONE gate that switches the whole burial block off when Medium response, Emboss or Replace is off, so watercolor, Pen 1B, Replace 0 and the neutral default remain pixel-identical) | ✗ FAILED | Single gate `Engine.burialOn() = isSurfaceBristleResponse(brush) && emboss > 0 && reliefReplace > 0` (L6825-6827), bound as uBurialOn in bindGather (L6014); accumulation monotonic (row 3 increasingT / nonIncreasingVis / nonIncreasingG all true; visRelief@4 0.0289 / 0.0414 / 9.6e-7 < 0.05; gPaper@8 0.0192 / 0.0304 / 0 < 0.10); neutral-identity PASS. BUT row 3 maxJump > 0.50 on acrylic 0.5535 and fiber-soft 0.5924 (gPaper 1→2 strokes); and Replace 0 display exports DIFFER from the pre-law baseline (row 7: transparent b5f22be7 vs d33a3e63, pigment bb13bc3b vs 218206ca, screen 12f5504a vs 93b26c01) although deposit digests are equal |
| 4 | Layer strokes level old relief live = committed (old ridges equalized while the stroke paints, committed = live view, 16 texture units kept; open layer no longer erodes old relief before depositing, additive film keeps its own thickness) | ✗ FAILED (partial) | live = committed PASS (row 6(c): maxDeltaT 0, screenDiff differingBytes 0, maxRGBDelta 0); 16 texture units kept (`decalNormalDetail = !(layer && surface)` `shaders.ts` L3732, no new sampler in displaySource); erode skipped under levelActive (Engine dab loop) and layer own relief kept (row 5(b) eroded-mask ratio 0.99219 ≥ 0.95); liveReliefEq refreshed via `refreshLiveReliefEq`/`bindStrokeLayerRelief` and bound on unit 7 for the surface-layer draw only (`Engine.ts` L6910-6916). BUT 'old ridges are equalized' misses the probe bar: row 4 reduction 2.682% (acrylic, radiusPx 13.825) and 3.509% (impasto-hard, radiusPx 20) vs ≥ 65%; row 6(b) layer-formula parity maxΔT 6.568e-4 > 1e-4 |
| 5 | Direct strokes level old relief without self-smoothing (levels old ridges, keeps own relief and thickness, telescopes, matches the layer formula within 1e-4 at neutral edge mask; per-dab film change never reads the current relief, own high-frequency relief ≥ 95% of baseline) | ✗ FAILED | No self-smoothing PASS: row 5(a) slice `dBase = evalBase(newCov,newRepW) - evalBase(prevCov,prevRepW)` (containsTCur false, readsReliefRead false, evalBaseCalls 2), row 5(b) eroded-mask ratio 0.99219 ≥ 0.95; unified MRT oRelief/oStrokeFilm no-blend draw wired (`Engine.ts` L4948); maxCovDiff 0, maxRepWDiff 0. BUT row 4 reduction 2.682%/3.509% vs ≥ 65% ('levels the old ridges'); row 6(a) telescoping maxΔT 6.647e-4 and row 6(b) parity maxΔT 6.568e-4 vs ≤ 1e-4 (meanSigned −4.201e-4 / −4.192e-4 systematic) |
| 6 | Probe, docs and gates close the quick: tooth-burial v3 probe on the canonical 1024 Medium sheet reports rows 1-7 (row 1 baseline captured before the law), neutral-identity and regression scenes are zero-diff, the four skill families document the law, the SUMMARY records the measured numbers with the 13 live UAT rows all PENDING | ✗ FAILED (partial) | Probe v3 present and re-run by the verifier: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` exit 0 (37.8 s) → `/tmp/medium-engine/tooth-burial.json`, fhhPresent true, lanes 4, sheet 1024, `constants` match (LEVEL_BASE 0.85, REPLACE_KEEP_BASE 0.92, 8-entry MEDIUM_BURIAL_THICKNESS, thresholds), rows 1-7 present (`row1` note/plateau/cross; pre-law baseline `/tmp/medium-engine/tooth-burial-baseline.json` exists), byte-identical to the prior capture except bakeMs/renderMs; neutral-identity compare re-run PASS (12/12 equal); 9 skill files across the four families updated (commit `0b774ba71`); SUMMARY records measured numbers and 13 UAT rows all PENDING. BUT the regression scene is NOT zero-diff: Medium reliefReplace 0 display exports differ from baseline (transparent b5f22be7 vs d33a3e63, pigment bb13bc3b vs 218206ca, screen 12f5504a vs 93b26c01); probe row 7 pass=true checks tintDrift only (`probe.ts` L13349); deposit digests, paperSwatch df5d20de and paperSheet 34eeb6f2 are equal; paperTint drift 0.002348 < 0.005 |

**Score:** 0/6 truths verified (1 present, behavior-unverified)

### Deferred Items

None — this is a quick task outside the milestone phase list; no later roadmap phase addresses the relief grain leveling gaps.

### Required Artifacts

`gsd_run query verify.artifacts` returned `{all_passed: false, passed: 0, total: 0}` (the quick PLAN lists artifacts as bare strings, not `{path}` objects) — verified manually (existence, substance, wiring):

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | exports MEDIUM_BURIAL_THICKNESS (8 ids), LEGACY_BURIAL_THICKNESS, burialThickFor, LEVEL_BASE, REPLACE_KEEP_BASE, LEVEL_RADIUS_FACTOR, LEVEL_RADIUS_MIN_PX, LEVEL_RADIUS_MAX_PX; TS twins visRelief/visColorFn/paintedWeight/evalBase (6-arg) | ✓ VERIFIED | Exports at L39-165; table round 0.0173, acrylic 0.0084, impasto-soft 0.025, impasto-hard 0.025, chalk 0.0172, fiber-soft 0.004, solid 0.0069, solid-paint 0.0068; LEGACY 0.008; LEVEL_BASE 0.85, REPLACE_KEEP_BASE 0.92; levelRadiusPx = min(20, max(4, r*0.45)); evalBase mix(tS,tAvgS,clamp01(lvl*cov)) then mix(tEq,tAvgS*keep,clamp01(repW)); toothGate.test.ts 25 tests green |
| `packages/efx-watercolor/src/playground/shaders.ts` | SOLID_HEIGHT burial under uBurialOn; SOLID_GATHER_UNIFORMS uReliefRead/uHasReliefRead/uBurialOn/uSolidBurialThick; bristleMarkerFS RGBA16F; strokeLayerMarkerFS B lane; surfaceWeight .xyz + solidBury + gPaper; solidSurfC + visC; paperColourVis; granBlock; centered tooth tint; strokeLayerReliefFS evalBase branch; bristleReliefUnifiedFS MRT | ✓ VERIFIED | TOOTH_LEVEL_GLSL L114-124 (paintedWeight, evalBase), TOOTH_GATE_GLSL L129-150 (visRelief band (T−0.05b)/0.95b, visColorFn closing at 1.45b), sampleOldMeanGLSL L166-187 (9 taps, weights 0.24/0.11×4/0.08×4, burial clamped 0.004..0.025, fallback tS), SOLID_HEIGHT L1268-1279 (uBurialOn gate, buryFromFilm smoothstep(0.05b, b, tPrev), edgeMask 1−smoothstep(0.40,0.78,lateral), interiorMask smoothstep(0.35,0.75,body)*edgeMask, buryFromPress smoothstep(0.65,0.95,uPressure)*interiorMask), marker B lane `m.z*(1-law)+uMarkerBurial*law`, PAPER_COLOUR paperColourVis, surfaceWeight solidBury + gPaper = mix(1, visColorFn(T, solidBury), solidW), solidSurfC visC computed once, granBlock template, paperColBlock = paperColourVis, strokeLayerReliefFS evalBase branch L3083-3115, bristleReliefUnifiedSource L2457-2492; pins green |
| `packages/efx-watercolor/src/playground/Engine.ts` | marker RGBA16F across the whole lifecycle; reliefStart/reliefRead/strokeFilm/strokeFilmRead/liveReliefEq targets (docTargets, NOT undo-snapshotted, snapshotLayers 7); Engine-owned unifiedFBO over [relief.tex[0], strokeFilm.tex[0]]; levelRadiusPx/directLevel frozen by beginLevel; burialThickFor binds; levelActive erode skip; bindStrokeLayerRelief helper; beginLevel blits; per-dab blits + one no-blend unified draw; unit-7 liveReliefEq bind for the surface-layer display | ✓ VERIFIED | L63 import LEVEL_BASE/REPLACE_KEEP_BASE/levelRadiusPx; L1317 liveReliefEq R16F; L1323-1326 reliefStart/reliefRead R16F, strokeFilm/strokeFilmRead RG16F; L1341 marker RGBA16F; L1366-1379 unifiedFBO build/check/delete; L1417 history pool-0 slot 6 HALF_FLOAT_RGBA; L1441 docTargets include new targets; L1841-1857 refreshLiveReliefEq; L1819-1834 bindStrokeLayerRelief; L1866-1886 beginLevel; L1952 pass-4 uMarkerBurial; L2138 captureWhole 4 ch; L2185 uploadWhole gl.RGBA; L2085 resize copy; L4881-4975 dab loop (levelActive gate, erode skip, reliefRead/strokeFilmRead blits, unified MRT no-blend draw L4948); L6001-6014 bindGather uReliefRead/uBurialOn/uSolidBurialThick; L6169-6181 + L6374 marker gain/burial binds; L6825-6827 burialOn(); L6910-6916 unit-7 liveReliefEq bind; L6985 uSolidLiveBurial; L6447 snapshotLayers 7 entries; L3782-3784 destroy unifiedFBO. Add-fix `7f7ec5098` keeps uReliefRead off draw targets when burial is off |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` + `run.mjs` + `compare.mjs` + `harness.test.ts` | tooth-burial scenario (rows 1-7) registered and pinned | ✓ VERIFIED | probe.ts tooth-burial scene + thresholds L10130-10135 + row7 L13340-13349; run.mjs L478 accepts tooth-burial, L597 default size 1024; compare.mjs L306 tooth-burial in the bristle scenario clause; harness.test.ts 36 tooth-burial references, 239 tests green; fresh verifier probe run exit 0 |
| the four skill families updated with the Law 1 burial table and Law 2 equalization law | 9 skill files across efx-paint-decal-relief (+reference), efx-paint-emboss-light, efx-paint-solid-bristle (+4 references), efx-studio-paint | ✓ VERIFIED | Commit `0b774ba71` (docs-only) touches exactly those 9 files; diffs carry the burial table, the equalization law, the uBurialOn gate, the unit-7/liveReliefEq rule and the probe gate rows |
| `.planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-SUMMARY.md` | probe numbers, gate results, UAT rows 1-13 PENDING | ✓ VERIFIED | Untracked on purpose (orchestrator commits); measured ledger, probe rows, gate results, 13-row UAT table all PENDING, open calibration notes for rows 2/3/4/6 and the row 7 contract question |

### Key Link Verification

`gsd_run query verify.key-links` reported 6/6 `verified: false` with detail "Target not referenced in source" — the verb's heuristic looks for the literal `to` path text inside the `from` file, while these are relative-import / same-module wirings. All six were verified manually against the source:

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | TOOTH_GATE_GLSL carries the four helpers (visRelief, visColorFn, paintedWeight, evalBase); sampleOldMean 9-tap helper shared by the two Law 2 shaders | WIRED | `shaders.ts` L16 imports `TOOTH_BURIAL_THICKNESS` from toothGate and interpolates it into `TOOTH_GATE_GLSL` L131; the four helpers live in `TOOTH_LEVEL_GLSL` L114-124 + `TOOTH_GATE_GLSL` L138-150; `toothGate.ts` exports the TS twins (L121-166) and `toothGate.test.ts` L195-210 pins the GLSL helper literals / L214-280 the twins; `sampleOldMeanGLSL` L166 is interpolated by `strokeLayerReliefFS` L3092 and `bristleReliefUnifiedFS` L2472 (not by toothHelpers itself — wording delta only) |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | burialThickFor(brush.id) binds uMarkerBurial at every marker write and uSolidLiveBurial / uSolidBurialThick at the display and gather; LEVEL_BASE / REPLACE_KEEP_BASE bind as uLevelBase / uKeepBase | WIRED | `Engine.ts` L1830-1833 (`uLevelBase`, `uKeepBase`, `uLevelRadiusPx`, `uLevelActive`), L1952 / L6174 / L6374 (`uMarkerBurial` = burialThickFor), L6014 (`uSolidBurialThick`), L6985 (`uSolidLiveBurial`), L4944-4946 (direct path binds) |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | the open surface layer runs strokeLayerReliefFS into liveReliefEq and drawDisplay binds it on unit 7 (uRelief) for displaySurfaceLayerFS only | WIRED | `Engine.ts` L1819-1834 bindStrokeLayerRelief, L1841-1857 refreshLiveReliefEq → strokeLayerReliefFS, L1856 draw into liveReliefEq, L6864-6867 refresh-before-read, L6910-6916 unit 7 rebound to liveReliefEq only when `surfaceLayerDraw`; `relief.test.ts` pins the unit-7 surface-layer-only bind; 16 units kept (`decalNormalDetail = !(layer && surface)` L3732) |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | direct levelActive strokes blit relief→reliefStart and per-dab relief→reliefRead / strokeFilm→strokeFilmRead, then draw bristleReliefUnifiedFS as one no-blend MRT into [relief, strokeFilm] | WIRED | `Engine.ts` L1866-1886 beginLevel (reliefStart blit + strokeFilm rect clear), per-dab blits in the dab loop L4881-4975, unified draw `g.draw({w,h,fbo: this.unifiedFBO!, ...}, dabRect!)` L4948 with `gl.disable(gl.BLEND)`, binds uStrokeFilmRead(5), uReliefStart(6), uMarker(7); `unifiedFBO` L1379 over `[relief.tex[0], strokeFilm.tex[0]]`, deleted L3782-3784; `relief.test.ts` pins the MRT source and 21 allocations |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/src/playground/toothGate.ts` | the tooth-burial scenario imports burialThickFor and MEDIUM_BURIAL_THICKNESS and evaluates the visRelief / visColorFn / paintedWeight thresholds | WIRED | `probe.ts` L311-323 imports burialThickFor, levelRadiusPx, MEDIUM_BURIAL_THICKNESS, visColorFn, visRelief from `'../../src/playground/toothGate'`; scene uses `visRelief(t, b)` L10435 / L10560 and `visColorFn(t, b)` L10436; `constants` block mirrors the shipped table and constants |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/history.ts` | the RGBA16F marker pairs positionally with pool-0's sixth format slot (HALF_FLOAT_RGBA) so History.swap / copyTile / snapshotLayers blit same-format views — no history.ts change | WIRED | `Engine.ts` L1417 formats `[HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RGBA, HALF_FLOAT_R]` (index 5 = marker RGBA16F); L6447 snapshotLayers 7 entries [inkA, inkB, wet, relief, lastTouch, marker, cover]; history.ts not in the diff; `relief.test.ts` pins the pool-0 slot |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `shaders.ts` display gates | thickness T ← `texture(uRelief, uv).x` / `uMarker.xyz` | Engine-allocated relief field + RGBA16F marker (B lane = burial numerator) | Yes (live thickness; probe row 2/3/7 measure it) | ✓ FLOWING |
| `shaders.ts` SOLID_HEIGHT deposit | `buryFromFilm` ← `uReliefRead.r` (reliefRead / liveReliefEq / relief by path) | `bindGather` unit 13 selection L6011 (layer→liveReliefEq, non-direct→relief, direct→reliefRead) + uBurialOn/uSolidBurialThick | Yes (live accumulated thickness) | ✓ FLOWING |
| `shaders.ts` `bristleReliefUnifiedFS` | `tAvgS` ← `sampleOldMean(uReliefStart, uDocSize)`; prevCov/prevRepW ← `uStrokeFilmRead` | per-dab `reliefStart`/`strokeFilmRead` blits before the unified draw (dab loop) + unifiedFBO targets | Yes (real relief + film accumulators; cov/repW diffs 0 in row 6) | ✓ FLOWING |
| `shaders.ts` `strokeLayerReliefFS` | `tAvgS` ← `sampleOldMean(uReliefS)`; `uReliefL` + `uMarker` | liveReliefEq refresh on the expanded dab rect (relief + layer relief + marker) | Yes (live; row 6(c) live=committed 0) | ✓ FLOWING |
| `Engine.ts` marker lifecycle | marker RGBA16F B lane | allocateTargets L1341 → history pool-0 slot 6 L1417 → captureWhole L2138 → uploadWhole L2185 → resize copy L2085 → snapshotLayers L6447 | Yes (present + pinned; runtime round-trip behavior-unverified — see behavior_unverified_items) | ✓ PRESENT |
| `probe.ts` tooth-burial v3 scene | row 1-7 fields | real engine strokes (p = 1.0 / 0.25), `readHalf`, export digests | Yes (fresh verifier re-run of the probe, 37.8 s, deterministic) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed, 1691 passed \| 8 skipped (1699) | ✓ PASS |
| package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 | ✓ PASS |
| package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| app typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 (empty log) | ✓ PASS |
| full app suite | `pnpm --dir app exec vitest run` | 2 failed files \| 524 passed \| 2 skipped (528); 9 failed \| 11251 passed \| 1 skipped \| 96 todo | ✓ PASS (in-scope) — the 2 failed files are the pre-existing unrelated `PhysicsPaintReferenceGhost.test.ts` (8) and `projectIoFailureDialog.test.ts` (1), neither in the diff |
| tooth-burial probe re-run (verifier process) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` | exit 0 (37.8 s); `/tmp/medium-engine/tooth-burial.json` identical to the prior capture except bakeMs/renderMs; row pass flags: row2 false, row3 false, row4 false, row5 true, row6.a false, row6.b false, row6.c true, row7 true (tint only) | ✗ FAIL (rows 2/3/4/6 assertions) |
| neutral-identity compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | exit 0 — RESULT: PASS, all 12 fields equal (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d) | ✓ PASS |
| debt-marker scan | grep `TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER` over all 26 changed non-planning files + placeholder-string scan over the changed source | clean | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| `tooth-burial` v3 (default brush bristle-acrylic, 1024 sheet) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (run by the verifier at 18:00 local, exit 0, 37.8 s) | CAPTURED: fhhPresent true, lanes 4, sheet 1024, constants match, rows 1-7 present. Row 1 recorded (plateau 0.0001939 → 0.004716 → 0.009154 → 0.017054 → 0.029487; cross old ridges intact). Row 2 FAIL (6/8 responses). Row 3 FAIL (maxJump 0.5535 / 0.5924). Row 4 FAIL (reduction 2.68% / 3.51%). Row 5 PASS (ratioEroded 0.99219). Row 6 a FAIL (6.647e-4), b FAIL (6.568e-4), c PASS (maxDeltaT 0, screenDiff 0). Row 7 probe pass=true (tint drift 0.002348 < 0.005) but display digests differ from baseline | FAILED (assertions rows 2, 3, 4, 6 a/b; row 7 regression) |
| `neutral-identity` | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` (run by the verifier) | exit 0 — RESULT: PASS — all 12 fields equal vs committed baseline | PASS |
| pre-law baseline (`tooth-burial-baseline`) | executor capture at commit `38d907f9d` (temp worktree) → `/tmp/medium-engine/tooth-burial-baseline.json` | present (fhhPresent false, lanes 2); row 7 baseline display digests d33a3e63 / 218206ca / 93b26c01; deposit digests equal to new code; paperSwatch df5d20de, paperSheet 34eeb6f2 equal | reference only |

Row 7 digest comparison (verifier-computed from the fresh JSON vs the baseline JSON):

| Field | Baseline (pre-law) | New (HEAD) | Verdict |
| --- | --- | --- | --- |
| reliefReplaceZero.transparentDigest | d33a3e63 | b5f22be7 | DIFF |
| reliefReplaceZero.pigmentDigest | 218206ca | bb13bc3b | DIFF |
| reliefReplaceZero.screenDigest | 93b26c01 | 12f5504a | DIFF |
| reliefReplaceZero.reliefDigest | 43732e61 | 43732e61 | equal |
| reliefReplaceZero.inkADigest / inkBDigest / coverDigest / markerDigest | 4eab6a78 / 5d7a9c58 / 0dca3073 / 9f15c5dd | same | equal |
| paperSwatchDigest / paperSheetDigest | df5d20de / 34eeb6f2 | same | equal |
| paperTint drift | — | 0.002348 | < 0.005 PASS |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.test.ts` | fhh-01/02/04 | 25 | 0 | none | Value + source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/relief.test.ts` | fhh-02/03 | 56 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | fhh-01 | 56 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | fhh-01 | 37 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/scattering.test.ts` | fhh-01 | 67 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/underlayPickup.test.ts` | fhh-01 | 26 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/coverageLifecycle.test.ts` | fhh-01 | 40 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/lastTouch.test.ts` | fhh-01 | 28 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/lightResponse.test.ts` | fhh-01 | 18 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/motionLayer.test.ts` | fhh-02 | 8 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | fhh-04 | 239 | 0 | none | Source pins | ✓ PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker
**Insufficient assertions:** 0 — note the changed tests are source pins (WebGL2 not available in the node test env), so they prove presence + wiring, not runtime behavior; that is why truth 2 is behavior-unverified.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| fhh-01 | 261222-fhh-01 | Task 1: Law 1 end-to-end + marker RGBA16F schema | ✗ BLOCKED | Implementation present and pinned (truth 1 code evidence) but probe row 2 fails 6 of 8 Medium responses (dry-rim bar and acrylic body bar) |
| fhh-02 | 261222-fhh-02 | Task 2: Law 2 layer path | ✗ BLOCKED | live = committed and 16-unit budget hold, but row 4 reduction 2.7%/3.5% vs ≥ 65% and row 6(b) parity 6.568e-4 > 1e-4 |
| fhh-03 | 261222-fhh-03 | Task 3: Law 2 direct path | ✗ BLOCKED | no self-smoothing holds (row 5 pass), but row 4 reduction, row 6(a) telescoping 6.647e-4 and row 6(b) parity 6.568e-4 fail the 1e-4 tolerance |
| fhh-04 | 261222-fhh-04 | Task 4: probe + docs + gates + SUMMARY | ✗ BLOCKED | probe v3 re-run, neutral-identity PASS, 4 skill families, SUMMARY + 13 PENDING UAT rows all present; the zero-diff regression clause fails at Medium reliefReplace 0 (display digests differ from baseline) |

**Orphaned requirements:** none — REQUIREMENTS.md maps no requirement to quick `261222-fhh` (quick-local IDs, all four claimed by the plan).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` markers in any of the 26 changed files (scan clean); no placeholder strings / empty stubs in the changed source | — | — |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | L13349 | row 7 `pass` predicate checks `tintDrift` only and never compares the recorded `reliefReplaceZero` display digests to a baseline; no tooth-burial baseline exists under `probe/medium-engine/baselines/` | ⚠️ Warning | The probe reports row 7 pass=true while the Gates row 7 zero-diff regression is actually failing — recorded in gap 5 |
| `packages/efx-watercolor/src/playground/shaders.ts` | L3666-3690 / L3922 / L3947-3958 | Law 1 display arms key on `solidW` only (per spec §3) so Medium `reliefReplace: 0` still buries the colour grain and granulation in the historical path (display digest DIFF) | ⚠️ Warning | The spec formula and Gates row 7 disagree at the historical path — contract question recorded in gap 5, not silently edited |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failures (8 + 1) in files NOT modified by this quick | ℹ️ Info | Same deferred-items baseline as quick 261221-vac; not a quick gap |
| `packages/efx-watercolor/src/playground/Engine.ts` | L6011 | Fix `7f7ec5098`: `uReliefRead` is never bound to a draw target when burial is off (genuine Chrome feedback-loop bug found in Task 4) | ℹ️ Info | Fixed and pinned; row 7 deposit digests show byte-identity of the historical path deposit side |

### Human Verification Required

The 13 live Studio UAT rows from the SPEC acceptance table are pending (artist sign-off). None are code gaps; they do not drive the status here (Rule 1 — failed truths — yields `gaps_found`), but they stay recorded for the artist's live UAT. The behavior-unverified truth 2 (marker lifecycle round-trip + two stacked Medium responses) is also covered by row 7 below.

| # | Scenario | Expected | Surface | Status |
| --- | --- | --- | --- | --- |
| 1 | Pen, hard pressure, Medium response, single stroke on bare paper | smooth paint — no paper grain in relief or colour; the dry edge still breaks on the tooth | Studio paint | PENDING |
| 2 | Pen, light pressure, single stroke | thin paint, paper tooth visible, same beauty as before | Studio paint | PENDING |
| 3 | Pressure ramp light → hard on one stroke | the grain fades continuously to 0 | Studio paint | PENDING |
| 4 | Light-pressure strokes stacked on the same spot | thickness accumulates, the grain fades progressively | Studio paint | PENDING |
| 5 | A new stroke crossing old relief (any pressure) | the old ridges are leveled (no mountains), thickness kept, the stroke keeps its OWN relief | Studio paint | PENDING |
| 6 | Old bump + new stroke over it, light pressure | accumulates (no light-pressure planing to 0); Replace row 0 → historical additive behaviour | Studio paint / Studio Render tab (Replace row) | PENDING |
| 7 | Two different Medium responses stacked (e.g. Fiber soft then Impasto soft) | no jump/fringe at the junction (per-texel T_bury) | Studio paint | PENDING |
| 8 | Thick stroke's feathered / sketched edge | the grain returns on the thin edge | Studio paint | PENDING |
| 9 | Bare paper | full tooth, unchanged | Studio paper | PENDING |
| 10 | Watercolor / Pen 1B | unchanged | Studio paint (watercolor / Pen 1B) | PENDING |
| 11 | Edge transparency stroke (open layer) | live = committed | Studio paint (open layer / Edge transparency) | PENDING |
| 12 | Render Replace row set to 0 | historical additive path (byte-identical) | Studio Render tab (Replace row) + Studio paint | PENDING |
| 13 | Leave/reopen + forced re-render | live = committed = export | Studio paint (re-render / reopen) | PENDING |

### Gaps Summary

The implementation follows the spec everywhere it was inspected (constants, GLSL helpers, Law 1 display + deposit gates under the single `uBurialOn` gate, RGBA16F marker lifecycle, Law 2 layer and direct equalization, unit-7 `liveReliefEq`, 16-unit budget, probe v3 scene, skill docs, SUMMARY), the package/app gates are green (package 67 files / 1691 passed; app only the 9 pre-existing failures), and the neutral-identity compare passes in the verifier's own process. **But four of the six must-have truths are FAILED by the spec's own probe gates, measured in the verifier's own probe re-run (deterministic, 37.8 s):**

1. **Row 2 (truth 1) — single-stroke display burial misses on 6 of 8 Medium responses.** Dry-rim `visRelief > 0.30` fails on impasto-soft 0.0870, impasto-hard 0.1296, chalk 0.2468, solid 0.2347, solid-paint 0.2327; acrylic `bodyVisRelief < 0.02` fails at 0.02043. Only round and fiber-soft pass.
2. **Row 3 (truth 3) — accumulation `maxJump > 0.50` on acrylic 0.5535 and fiber-soft 0.5924** (the `gPaper` drop from 1 to 2 strokes); plus the **Replace 0 display regression (truth 6)**: Medium `reliefReplace: 0` display exports differ from the pre-law baseline (transparent b5f22be7 vs d33a3e63, pigment bb13bc3b vs 218206ca, screen 12f5504a vs 93b26c01) while the deposit digests are identical. Cause: the Law 1 display arms key on `solidW` only per spec §3; the marker still stamps `solidW`/burial and T is nonzero at `reliefReplace: 0`, so the historic path's colour grain is buried — the spec formula (§3) and Gates row 7 (0 diff) disagree. The probe's row 7 `pass` checks `tintDrift` only and hides this.
3. **Row 4 (truths 4/5) — old-ridge equalization reduction 2.68% (acrylic) / 3.51% (impasto-hard) vs ≥ 65%.** The GPU matches the analytic `evalBase` twin (2.68% vs 2.73%), so the formula is implemented as specified; the per-stroke `levelRadiusPx` = clamp(0.45·radiusStartPx, 4, 20) = 13.8 px / 20 px is far below the ~155 px painted half-extent, so the 9-tap mean ≈ tS and `evalBase` ≈ tS. Spec Risks #3 names the radius as the tunable scalar.
4. **Row 6(a)/(b) (truths 4/5) — telescoping / layer-parity max|ΔT| 6.647e-4 and 6.568e-4 vs ≤ 1e-4** (systematic meanSigned −4.2e-4; cov/repW diffs 0). Consistent with R16F accumulation rounding over N dabs (ulp 3.05e-5 at T ≈ 0.04, ~14 ulp) — a precision/tolerance decision, not an algebra error.

Per the SUMMARY these are recorded as open calibration decisions (nothing tuned silently), which is honest — but the must-have truths assert the measurable outcomes, so the phase is `gaps_found` until the spec constants/tolerances are decided or the contract questions are resolved. Truth 2 is ⚠️ PRESENT_BEHAVIOR_UNVERIFIED (present + wired + pinned, lifecycle round-trip and stacked-two-responses junction not exercised by any test).

**Override suggestions:** none — the failures are threshold/contract questions to be decided by the spec owner, not intentional alternative implementations.

---

_Verified: 2026-12-22T17:01:51Z_
_Verifier: Claude (gsd-verifier)_
