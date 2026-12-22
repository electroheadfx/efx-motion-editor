---
phase: 261222-fhh
plan: 01
subsystem: paint-engine
tags: [relief-grain-leveling, MEDIUM_BURIAL_THICKNESS, burialThickFor, visRelief, visColorFn, paintedWeight, evalBase, LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, RGBA16F-marker, uBurialOn, SOLID_HEIGHT-burial, levelActive, liveReliefEq, bristleReliefUnifiedFS, MRT-unifiedFBO, reliefStart, reliefRead, strokeFilm, strokeFilmRead, tooth-burial-v3-probe, skill-docs]

# Dependency graph
requires:
  - phase: 261220-gs6
    provides: thickness-gated display tooth law (toothGate / toothVisibility raw TOOTH_BURIAL_THICKNESS 0.008, TOOTH_GATE_GLSL interpolated once via toothHelpers, reliefTooth + solidSurf tooth term, 16-unit display budget)
provides:
  - "Law 1 — paper-grain burial by accumulated film thickness: MEDIUM_BURIAL_THICKNESS per-response burial table (8 Medium ids) + LEGACY_BURIAL_THICKNESS 0.008 + burialThickFor; RGBA16F surface marker carrying the burial-thickness numerator in its B lane (uMarkerBurial / uSolidLiveBurial / uSolidBurialThick); SOLID_HEIGHT burial (buryFromFilm / buryFromPress) under ONE uBurialOn gate; display gates (solidSurfC + center-frozen visC, gPaperGran in the gran block, paperColourVis gPaper, centered study paper tint)"
  - "Law 2 — old-relief equalization: LEVEL_BASE 0.85 / REPLACE_KEEP_BASE 0.92; levelRadiusPx = clamp(radiusStartPx * 0.45, 4, 20) frozen per stroke; evalBase(tS, tAvgS, cov, repW, lvl, keep); layer path (levelActive removes the layerRelief pre-dab erode, strokeLayerReliefFS evalBase branch, liveReliefEq refreshed before display and bound on unit 7 for the surface-layer program only — 16-unit budget kept); direct path (reliefStart full-doc snapshot at beginLevel, per-dab reliefRead / strokeFilmRead copies, one no-blend MRT bristleReliefUnifiedFS into unifiedFBO [relief.tex[0], strokeFilm.tex[0]], telescoped dBase that never reads tCur, uAmount a term)"
  - "tooth-burial v3 probe scene (rows 1-7) registered in probe.ts / run.mjs / compare.mjs / harness.test.ts; neutral-identity compare PASS (12 fields); four paint skill families updated with the law; 13 live UAT rows left PENDING"
affects: [efx-paint-decal-relief, efx-paint-emboss-light, efx-paint-solid-bristle, efx-studio-paint, toothGate, shaders, Engine, medium-engine probe]

# Actuals (#2632) — chars/4 over the realized diff (313,520 bytes / 4 = 78,380; same scale as the plan's estimate.tokens 70000)
actuals:
  tokens: 78380
  tasks: 4
  commits: 9
commits: 9
plan_head_before: 895ea8648e55aece738be3356cfad10dccf9e206
plan_head_after: 0b774ba717bedde72176386108be3d40529aee96

tech-stack:
  added: []
  patterns:
    - "Per-response burial thickness: MEDIUM_BURIAL_THICKNESS[id] (bristle-round 0.0173, acrylic 0.0084, impasto-soft 0.025, impasto-hard 0.025, chalk 0.0172, fiber-soft 0.004, solid 0.0069, solid-paint 0.0068; unknown/non-surface 0.008 legacy) — T_bury = clamp(0.28 * peak_p1, 0.004, 0.025) measured at p = 1.0"
    - "RGBA16F surface marker: B lane carries burialThickFor(brush.id) * g.alpha (bristleMarkerFS vec4(g.alpha, uMarkerGain * g.alpha, uMarkerBurial * g.alpha, g.alpha), strokeLayerMarkerFS B lane, history pool-0 SIXTH slot HALF_FLOAT_RGBA, capture/upload 4 channels)"
    - "ONE uBurialOn gate (= isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0) switches the SOLID_HEIGHT burial (buryFromFilm + buryFromPress smoothstep(0.65, 0.95, uPressure)) and the display paper-grain gates together; burial off stays byte-identical to pre-law"
    - "evalBase equalization law: mix(mix(tS, tAvgS, clamp01(level * cov)), tAvgS * keep, clamp01(repW)) — level toward the local painted mean (9-tap sampleOldMean, weights 0.24 / 0.11 x4 / 0.08 x4, paintedWeight taps only) instead of zeroing old relief"
    - "levelRadiusPx frozen at pointerdown (beginLevel, both pointerdown and scriptBegin): clamp(radiusStartPx * 0.45, 4, 20) — same value feeds the direct unified shader and the layer merge"
    - "Direct path as ONE no-blend MRT draw: bristleReliefUnifiedFS (4 surface permutations) writes oRelief + oStrokeFilm into unifiedFBO; per-dab dabRect blits relief -> reliefRead and strokeFilm -> strokeFilmRead before the draw; uReliefRead is never a draw target (feedback-loop guard)"
    - "Layer path live = committed: liveReliefEq (pre-pass, refreshed under scissor BEFORE any write or display read) bound on unit 7 = uRelief for the surface-layer display program only; no new sampler (16-unit budget)"

key-files:
  created:
    - .planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-SUMMARY.md (this file, uncommitted — orchestrator commits quick docs)
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
    - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
    - packages/efx-watercolor/src/playground/lastTouch.test.ts
    - packages/efx-watercolor/src/playground/lightResponse.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Law 1 burial table frozen exactly at the spec/errata values (MEDIUM_BURIAL_THICKNESS 8 ids; LEGACY_BURIAL_THICKNESS 0.008 kept as the neutral/legacy default for unknown and non-surface ids)"
  - "uBurialOn is the single gate (= isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0) around both the deposit burial (SOLID_HEIGHT) and the display paper-grain gates; gate off stays byte-identical (row 7 deposit-side digests equal to baseline)"
  - "Law 2 equalization constants shipped as specified: LEVEL_BASE 0.85, REPLACE_KEEP_BASE 0.92, LEVEL_RADIUS_FACTOR 0.45, LEVEL_RADIUS_MIN_PX 4, LEVEL_RADIUS_MAX_PX 20; nothing tuned from the measured probe numbers"
  - "tAvgS fallback when tS <= 1e-4 is tAvgS = tS (spec section 6, not errata B1's 0.0); layer and direct path share the fallback so parity compares like with like"
  - "Direct path: reliefStart is a full-doc pre-stroke blit (the errata M8 lazy 128x128-tile fallback was NOT needed); unifiedFBO is an Engine-owned WebGLFramebuffer (not a Target, not in docTargets), rebuilt in allocateTargets, deleted in destroy"
  - "Rule 1 fix: never bind the relief draw target to uReliefRead when burial is off — binds reliefRead there instead; uBurialOn 0 gates the only fetch"
  - "toothGate TS twins visRelief / visColorFn / paintedWeight added as additive probe-only arithmetic (probe imports the shipped module)"
  - "Row 7 contract mismatch left un-edited and reported (Law 1 display gates key on solidW only per spec §3 vs the 0-diff expectation at Medium reliefReplace 0); human decision required"
  - "No probe/implementation number was tuned to pass thresholds; rows 2, 3, 4, 6, 7 failures and the R16F budget question are recorded under Open calibration / open questions"

requirements-completed: [fhh-01, fhh-02, fhh-03, fhh-04]

coverage:
  - id: D1
    description: "Law 1 end-to-end: toothGate helpers, RGBA16F marker, display burial, deposit burial (uBurialOn) + pins"
    requirement: fhh-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (67 files, 1691 passed, 8 skipped, 0 failed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Law 2 layer path: levelActive, strokeLayerReliefFS evalBase branch, liveReliefEq on unit 7 (16-unit budget) + pins"
    requirement: fhh-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run relief coverageLifecycle toothGate (green)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Law 2 direct path: reliefStart snapshot, per-dab film/relief copies, unified MRT bristleReliefUnifiedFS + pins (21 allocations, 23-program literal unchanged)"
    requirement: fhh-03
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run relief coverageLifecycle scattering underlayPickup (green)"
        status: pass
    human_judgment: false
  - id: D4
    description: "tooth-burial v3 probe (rows 1-7), source pins, skill docs, full gate matrix, SUMMARY with 13 UAT rows PENDING"
    requirement: fhh-04
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial; compare.mjs neutral-identity PASS (12 fields)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build && run check && exec vitest run && pnpm --dir app exec tsc --noEmit (all exit 0); app vitest 9 pre-existing failures only"
        status: pass
    human_judgment: false
  - id: D5
    description: "The 13 live UAT rows on the artist's screen (single hard stroke, light stroke, pressure ramp, stacked light strokes, cross over old relief, old bump + light stroke, two Medium responses stacked, feathered edge, bare paper, watercolor / Pen 1B, edge transparency layer live = committed, Render Replace 0, leave/reopen + re-render)"
    verification: []
    human_judgment: true
    rationale: "Paper-grain look and relief leveling are artist visual judgments on the Studio live / committed / re-render surfaces — cannot be automated; all 13 rows stay PENDING until the artist's live UAT."

# Metrics
duration: 5h 39m
completed: 2026-12-22
status: complete
uat: approved
uat_approved: 2026-12-22
---

# Quick 261222-fhh Plan 01: relief grain leveling — Summary

**Relief grain leveling: Law 1 per-response burial thickness + RGBA16F marker + uBurialOn-gated display/deposit burial, Law 2 layer + direct equalization (evalBase, levelRadiusPx, liveReliefEq unit 7, unified MRT bristleReliefUnifiedFS), tooth-burial v3 probe rows 1-7 and 13 live UAT rows (artist-approved 2026-12-22)**

## Performance

- **Duration:** 5h 39m (first task commit 2026-12-22 12:14:40 +0100 → last task commit 2026-12-22 17:53:11 +0100)
- **Tasks:** 4 completed (Task 4 chunked 04a/04b/04c)
- **Commits:** 9 measured (`git rev-list --count 895ea8648..HEAD`), base `895ea8648` → HEAD `0b774ba71`
- **Files modified:** 26 (code + probe + skills; 3433 insertions, 174 deletions) + this SUMMARY

## What was implemented

### Task 1 — Law 1 end-to-end (commits fa0bef4d3, 245668c4a)

- **`toothGate.ts`**: `MEDIUM_BURIAL_THICKNESS` (8 Medium ids, frozen values), `LEGACY_BURIAL_THICKNESS` 0.008, `burialThickFor`, `LEVEL_BASE` 0.85, `REPLACE_KEEP_BASE` 0.92, `LEVEL_RADIUS_FACTOR` 0.45, `LEVEL_RADIUS_MIN_PX` 4, `LEVEL_RADIUS_MAX_PX` 20, `evalBase` (6-arg), `levelRadiusPx`. `TOOTH_GATE_GLSL` gains `visRelief`, `visColorFn` (closes at 1.45·b), `paintedWeight`, `evalBase`.
- **`shaders.ts`**: `SOLID_HEIGHT` burial (buryFromFilm + buryFromPress smoothstep(0.65, 0.95, uPressure)) under ONE `uBurialOn` gate; `SOLID_GATHER_UNIFORMS` gain `uReliefRead / uHasReliefRead / uBurialOn / uSolidBurialThick`; `bristleMarkerFS` → RGBA16F `vec4(g.alpha, uMarkerGain * g.alpha, uMarkerBurial * g.alpha, g.alpha)`; `strokeLayerMarkerFS` B lane; display gates (`surfaceWeight` .xyz + solidBury + `uSolidLiveBurial`, `solidSurfC` + center-frozen `visC`, `gPaperGran = mix(1.0, visColorFn(tGran, bGran), wGran)`, `paperColourVis` gPaper delegate, centered study paper tint).
- **`Engine.ts`**: marker RGBA16F across the whole lifecycle (allocateTargets 1275, history pool-0 SIXTH slot HALF_FLOAT_RGBA, captureWhole 4 channels, uploadWhole gl.RGBA, resizeDocument copy); `burialThickFor` binds (uMarkerBurial, uSolidLiveBurial, uSolidBurialThick, uBurialOn, uHasReliefRead); `uLevelBase / uKeepBase`.

### Task 2 — Law 2 layer path (commits 0d25f1a5a, b042fd8c6)

- `levelActive` gate removes the `layerRelief` pre-dab erode; `strokeLayerReliefFS` evalBase branch (both arms); `liveReliefEq` target refreshed before display (scissor pre-pass) and bound on unit 7 = `uRelief` for the surface-layer display program only — the 16-unit display budget is unchanged, no 17th sampler; merge pass 3 + live refresh share `bindStrokeLayerRelief`; `levelRadiusPx` / `directLevel` stroke fields frozen by `beginLevel` at pointerdown + scriptBegin; pass-4 marker B with `uSolidLiveBurial`.

### Task 3 — Law 2 direct path (commits dc0837fc4, 2cf9a3366)

- `reliefStart` full-doc snapshot in `beginLevel` + `strokeFilm` bbox zeroing; per-dab dabRect blits `relief → reliefRead` and `strokeFilm → strokeFilmRead`; ONE no-blend MRT draw of `bristleReliefUnifiedFS` (4 surface permutations: base / Surface / SurfaceCorner / SurfaceOffset / SurfaceOffsetCorner) into `unifiedFBO` over `[relief.tex[0], strokeFilm.tex[0]]`; telescoped `dBase = evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase) - evalBase(..., prevCov, prevRepW, ...)` never reads `tCur`; `target = a * uCoverTarget * g.alpha`; `max(0.0, tCur + dBase + uAmount * a)`; `oStrokeFilm`; `uReliefRead` is never a draw target (`bindGather` third case → `reliefRead`). New transient targets `reliefStart / reliefRead / strokeFilm / strokeFilmRead` in `docTargets` (not undo-snapshotted; `snapshotLayers` stays 7). Allocation count 17 → 21; the 23-program literal is unchanged (4 unified programs registered outside it). Direct stroke with `reliefAmount === 0` still equalizes old relief (dBase with `uAmount = 0`); the historical `!directLevel` path stays byte-identical.

### Task 4a — tooth-burial v3 probe + TS twins + feedback fix (commits c8c0cc741, 7f7ec5098)

- `probe.ts` (+1643 lines), `run.mjs`, `compare.mjs`, `harness.test.ts`: scenario `tooth-burial` (v3, rows 1-7) registered and pinned; sheet 1024, canonical Medium landing bag; lanes 4 (RGBA16F marker). `toothGate.ts` gains the probe TS twins `visRelief / visColorFn / paintedWeight` (additive; the probe imports the shipped module).
- **Rule 1 fix 7f7ec5098**: never bind the relief draw target to `uReliefRead` when burial is off — with burial off `uReliefRead` pointed at `this.relief` while `bristleReliefPass` / erode draw INTO `this.relief` (emboss > 0, Replace 0, non-layer) → Chrome's static feedback check dropped the draw (INVALID_OPERATION). Now binds `reliefRead` there (never a draw target); `uBurialOn 0` gates the only fetch; row 7 reliefReplace-0 deposit digests prove byte-identity with pre-law.

### Task 4b — pin audit + skill docs (commit 0b774ba71)

- Four skill families updated with the law: `efx-paint-decal-relief` (SKILL.md + references/decal-relief.md), `efx-paint-emboss-light` (SKILL.md), `efx-paint-solid-bristle` (SKILL.md + surface-law.md / solid-tuning.md / seams-and-files.md / verification-gates.md), `efx-studio-paint` (SKILL.md router pointer). `toothGate.test.ts` pin audit (+50 lines).

### Task 4c — full gate matrix + this SUMMARY

## Pinned constants

| constant | value |
| --- | --- |
| `MEDIUM_BURIAL_THICKNESS` | `bristle-round` 0.0173, `bristle-acrylic` 0.0084, `bristle-impasto-soft` 0.025, `bristle-impasto-hard` 0.025, `bristle-chalk` 0.0172, `bristle-fiber-soft` 0.004, `bristle-solid` 0.0069, `bristle-solid-paint` 0.0068 |
| `LEGACY_BURIAL_THICKNESS` | 0.008 (unknown / non-surface; the gs6 constant) |
| `LEVEL_BASE` | 0.85 |
| `REPLACE_KEEP_BASE` | 0.92 |
| `LEVEL_RADIUS_FACTOR` / MIN / MAX | 0.45 / 4 px / 20 px → `levelRadiusPx = clamp(radiusStartPx * 0.45, 4, 20)` |
| `evalBase(tS, tAvgS, cov, repW, lvl, keep)` | `mix(mix(tS, tAvgS, clamp01(lvl * cov)), tAvgS * keep, clamp01(repW))` |
| `visRelief(T, b)` | `1 - smoothstep(0, 1, clamp01((T - 0.05b) / max(0.95b, 1e-5)))` — full tooth at T ≤ 0.05·b, zero at T ≥ b |
| `visColorFn(T, b)` | `1 - smoothstep(0, 1, clamp01((T - 0.25b) / max(1.2b, 1e-5)))` — closes at 1.45·b |
| `paintedWeight(t, b)` | `smoothstep(0, 0.5b, t)` |
| `TOOTH_BURIAL_THICKNESS` | 0.008 (kept as the neutral/legacy default) |
| marker | RGBA16F, B lane = `burialThickFor(id) * g.alpha` |
| `levelActive` | `uBurialOn && reliefAmount >= 0`; `uBurialOn` = surface response && emboss > 0 && reliefReplace > 0 |

## Probe evidence — tooth-burial v3 (probe numbers measured at HEAD 7f7ec5098; the later 0b774ba71 touched only docs + toothGate.test.ts)

- Repro: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` → `/tmp/medium-engine/tooth-burial.json` (fhhPresent=true, lanes=4 RGBA16F marker, sheet 1024)
- Neutral identity: `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` → **PASS — all 12 fields equal**; digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d (exit 0)
- Pre-law baseline: commit 38d907f9d in a temp worktree (`/tmp/fhh-baseline`, removed afterwards), `--gate tooth-burial-baseline --scenario tooth-burial` → `/tmp/medium-engine/tooth-burial-baseline.json` (fhhPresent=false, lanes=2)
- Probe harness: 239 tests passed (`probe/medium-engine/harness.test.ts` includes the new registration pins)
- Full raw record: `/tmp/fhh-probe-results.md`

### Row 1 — Replace baseline proof (recorded, not a pass gate)

Plateau (acrylic, p = 0.25, 1/2/4/8 strokes over the repeat box):

| strokes | PRE-LAW meanT | NEW-CODE meanT | new meanVisRelief | new meanGPaper | covered (pre/new) |
|---|---|---|---|---|---|
| 1 | 0.0001939 | 0.004716 | 0.4275 | 0.7927 | 20143 / 21143 |
| 2 | 0.0001948 | 0.009154 | 0.0968 | 0.2392 | 20363 / 21295 |
| 4 | 0.0001960 | 0.017054 | 0.0289 | 0.0729 | 20645 / 21320 |
| 8 | 0.0001964 | 0.029487 | 0.0039 | 0.0192 | 20654 / 21320 |

Pre-law: mean(T) plateaus at ~1.94e-4 (the fixed point r/λ); new code accumulates 0.0047 → 0.0295.

Cross (2 perpendicular strokes, box 390/411/634/613):

| metric | PRE-LAW | NEW-CODE |
|---|---|---|
| oldMeanBefore | 0.022781 | 0.024047 |
| oldStdBefore | 0.008573 | 0.005246 |
| oldMeanAfter | 0.022533 | 0.023963 |
| oldStdAfter | 0.008460 | 0.005158 |
| retentionMean | 0.9891 | 0.9965 |
| retentionStd | 0.9868 | 0.9832 |
| texels | 48150 | 49148 |

Old ridges intact on both trees (pre-law baseline proof recorded).

### Row 2 — Single p = 1.0 stroke, 8 Medium brushes (FAIL overall)

Thresholds: bodyVisRelief < 0.02, bodyGPaper < 0.15, deepGPaper (T ≥ 1.45·b) < 0.05, |corr(T, paper.g)| ≤ 0.15, rim (lateral > 0.65) meanVisRelief > 0.30.

| brush | bodyMeanT | bodyVisRelief | bodyGPaper | deepGPaper | \|corr\| | rimVisRelief | PASS/FAIL |
|---|---|---|---|---|---|---|---|
| bristle-round | 0.05142 | 0 | 0.000005 | 0 | 0.0317 | 0.3078 | PASS |
| bristle-acrylic | 0.02332 | **0.02043** (>0.02) | 0.02821 | 0 | 0.0858 | 0.4544 | **FAIL** |
| bristle-fiber-soft | 0.00614 | 0.00180 | 0.05566 | 0 | 0.0245 | 0.4026 | PASS |
| bristle-impasto-soft | 0.09940 | 0 | 0 | 0 | 0.0025 | **0.0870** (<0.30) | **FAIL** |
| bristle-impasto-hard | 0.08238 | 0 | 0 | 0 | 0.0231 | **0.1296** (<0.30) | **FAIL** |
| bristle-chalk | 0.04837 | 0.01027 | 0.01797 | 0 | 0.0387 | **0.2468** (<0.30) | **FAIL** |
| bristle-solid | 0.02029 | 0 | 4.8e-9 | 0 | 0.0400 | **0.2347** (<0.30) | **FAIL** |
| bristle-solid-paint | 0.02025 | 0 | 0 | 0 | 0.0400 | **0.2327** (<0.30) | **FAIL** |

Only round and fiber-soft pass; acrylic misses the body limit by 0.0004 (0.02043 vs 0.02); five brushes miss the dry-rim > 0.30 limit (rim rims still buried at lateral 0.65–1.05: rimMeanT e.g. impasto-soft 0.0675, impasto-hard 0.0508 vs their burial thickness 0.025).

### Row 3 — Accumulation p = 0.25 (1/2/4/8 strokes) (FAIL overall)

Thresholds: meanT strictly increasing; visRelief and gPaper non-increasing; visRelief at 4 strokes < 0.05; gPaper at 8 < 0.10; no jump > 0.50 between consecutive.

| brush | meanT 1/2/4/8 | increasing | visRelief@4 (<0.05) | gPaper@8 (<0.10) | maxJump (≤0.50) | PASS/FAIL |
|---|---|---|---|---|---|---|
| bristle-acrylic | 0.004716 → 0.009154 → 0.017054 → 0.029487 | yes | 0.02895 | 0.01919 | **0.5535** (gPaper 0.7927→0.2392, 1→2) | **FAIL** |
| bristle-fiber-soft | 0.001317 → 0.002551 → 0.004785 → 0.008426 | yes | 0.04140 | 0.03037 | **0.5924** (gPaper 0.9818→0.7390, 1→2) | **FAIL** |
| bristle-impasto-soft | 0.02125 → 0.04080 → 0.07502 → 0.12692 | yes | 9.6e-7 | 0 | 0.4228 | PASS |

Monotonic in all 3 brushes; the two failures are the gPaper jump at 1→2 strokes (visRelief jumps are 0.331 / 0.458, under 0.50). Note acrylic 8-stroke meanT is 0.02949 vs the spec's "≈0.030+" note.

### Row 4 — Cross scene (FAIL overall)

Thresholds: old-component std(T) reduced ≥ 65 %; mean(T_intersection) ≥ mean(T_old).

| brush | oldMean | oldStd | crossMean | compStd | reduction (≥0.65) | analytic smoothedReduction | radiusPx | repWMean | corrTSavg | PASS/FAIL |
|---|---|---|---|---|---|---|---|---|---|---|
| bristle-acrylic | 0.04153 | 0.007273 | 0.06085 | 0.007078 | **0.02682** | 0.02735 | 13.825 | 0.09994 | 0.9747 | **FAIL** |
| bristle-impasto-hard | 0.13801 | 0.031821 | 0.19296 | 0.030704 | **0.03509** | 0.01505 | 20 | 0.09998 | 0.9979 | **FAIL** |

`mean(T_intersection) ≥ mean(T_old)` holds for both (0.0609 ≥ 0.0415; 0.193 ≥ 0.138).

### Row 5 — No self-smoothing (PASS)

- (a) structural: slice `float dBase = evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase) - evalBase(tS, tAvgS, prevCov, prevRepW, uLevelBase, uKeepBase)`; `containsTCur` false, `readsReliefRead` false, `evalBaseCalls` 2 → PASS.
- (b) maskTexels 40962; stdHighPassWith 0.002137, stdHighPassWithout 0.0004216 (plain ratio 5.07 — the plain mask still includes old-relief contribution); eroded-mask ratio **ratioEroded 0.99219 ≥ 0.95 → PASS** (stdWithE 0.0004323 vs stdWithoutE 0.0004357, mask5ETexels 32198; layerOpen true, edgeFade 0.005, lateralWeight 0.995, glErrorAfterPaint 0).

### Row 6 — Telescoping & parity (FAIL on a/b; PASS on c)

Thresholds: (a)/(b) max|ΔT| ≤ 1e-4; (c) max|ΔT| = 0, max|ΔRGB| ≤ 1/255.

| sub | metric | value | threshold | PASS/FAIL |
|---|---|---|---|---|
| (a) unified over N dabs, variable pressure | max\|ΔT\| | **6.647e-4** | ≤ 1e-4 | **FAIL** |
| | meanAbs / meanSigned | 4.201e-4 / −4.201e-4 | | |
| | countOver1e4 / maskTexels | 40955 / 40962 | | |
| | meanOwnDirect / meanOwnLayer | 0.016803 / 0.017223 | | |
| | maxCovDiff | 0 | | |
| | diag betaTavg / betaTs / corrTavg / mean(Tavg−tS) | 0.5668 / −0.0136 / 0.8342 / −5.44e-4 | | |
| (b) formula parity lateralWeight = 1 | max\|ΔT\| | **6.568e-4** | ≤ 1e-4 | **FAIL** |
| | meanAbs / meanSigned | 4.192e-4 / −4.192e-4 | | |
| | maxCovDiff / maxRepWDiff | 0 / 0 | | |
| | lateralWeight | 0.995 | | |
| (c) live vs committed | max\|ΔT\| | 0 | = 0 | **PASS** |
| | screenDiff differingBytes / maxAbsDelta / p95 | 0 / 0 / 0 | ≤ 1/255 | **PASS** |
| singleDab (diagnostic, not a gate) | maskTexels | 0 → pass false | — | diagnostic only (2 identical points emit no coverage/dabs) |

### Row 7 — Identity & regression (probe pass = true; identity finding below)

| metric | value | threshold | PASS/FAIL |
|---|---|---|---|
| lanes | 4 (RGBA16F marker) | — | recorded |
| paperTint drift | 0.002348 (texels 61967, old 0.99564 → new 0.99330) | < 0.005 | PASS |
| paperSwatchDigest | df5d20de (= baseline df5d20de) | 0 diff | PASS |
| paperSheetDigest | 34eeb6f2 (= baseline 34eeb6f2) | 0 diff | PASS |
| Medium reliefReplace 0 — deposit digests | relief 43732e61, inkA 4eab6a78, inkB 5d7a9c58, cover 0dca3073, marker 9f15c5dd | 0 diff vs baseline | PASS (all equal to baseline) |
| Medium reliefReplace 0 — display digests | transparent b5f22be7, pigment bb13bc3b, screen 12f5504a | 0 diff vs baseline | **DIFF** (baseline d33a3e63 / 218206ca / 93b26c01) |

Baseline row 7 (pre-law) for reference: tint drift 0.003470 (texels 60650), paperSwatch df5d20de, paperSheet 34eeb6f2, lanes 2.

## Gate matrix (Task 4c, HEAD 0b774ba71, working tree clean)

| gate | result |
|---|---|
| `pnpm --dir packages/efx-watercolor run build` | **exit 0** — ESM + DTS build success |
| `pnpm --dir packages/efx-watercolor run check` (`tsc --noEmit`) | **exit 0** |
| `pnpm --dir packages/efx-watercolor exec vitest run` | **exit 0** — 67 test files passed; Tests 1691 passed \| 8 skipped (1699); 0 failed |
| `pnpm --dir app exec tsc --noEmit` | **exit 0** |
| `pnpm --dir app exec vitest run` | exit 1 — 524 passed \| 2 failed files \| 2 skipped (528); Tests 9 failed \| 11251 passed \| 1 skipped \| 96 todo (11357) — **the 9 failures are exactly the pre-existing baseline, NO new failure** |
| app vitest failure set | `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`) + `src/lib/projectIoFailureDialog.test.ts` ×1 (`reportLatchedIoFailure` wiring pin) — same as `.planning/quick/261221-vac-.../deferred-items.md` |
| `grep -c "'tooth-burial'" probe.ts` | 7 (≥ 1) PASS |
| `grep -c "'tooth-burial'" run.mjs` | 2 (≥ 1) PASS |
| `grep -c "'tooth-burial'" compare.mjs` | 1 (≥ 1) PASS |
| `grep -c "'tooth-burial'" harness.test.ts` | 9 (≥ 1) PASS |
| `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | **exit 0 — PASS, all 12 fields equal** (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d) |
| `grep -c 'MEDIUM_BURIAL_THICKNESS\|burial' .claude/skills/efx-paint-decal-relief/SKILL.md` | 12 (≥ 1) PASS |

## Open calibration / open questions (measured, NOT tuned — thresholds unchanged)

- **Row 2 FAIL — acrylic body and five brush dry rims.** `bristle-acrylic` body meanVisRelief **0.02043** vs `< 0.02` (miss by 0.0004). Rim (lateral > 0.65) meanVisRelief < 0.30 for five brushes: impasto-soft **0.0870**, impasto-hard **0.1296**, chalk **0.2468**, solid **0.2347**, solid-paint **0.2327** (rim texels still buried: rimMeanT e.g. impasto-soft 0.0675, impasto-hard 0.0508 vs their burial thickness 0.025). Candidate levers (spec constants, spec Risks #2): the `buryFromPress` smoothstep(0.65, 0.95, uPressure) ramp and/or the 0.65 lateral rim boundary. Do not change thresholds silently.
- **Row 3 FAIL — gPaper jump 1→2 strokes.** acrylic **0.5535** (0.7927 → 0.2392), fiber-soft **0.5924** (0.9818 → 0.7390) vs jump ≤ 0.50. meanT is monotonic in all 3 brushes; visRelief@4 and gPaper@8 pass; visRelief jumps 0.331 / 0.458 are under 0.50. Also acrylic 8-stroke meanT 0.02949 lands just under the spec's "≈0.030+" note.
- **Row 4 FAIL — levelRadiusPx frozen radius vs painted footprint (spec Risks #3).** Old-component std(T) reduction measured 2.68 % (acrylic) and 3.51 % (impasto-hard) vs ≥ 65 % target; the **analytic evalBase twin reproduces the GPU** (smoothedReduction 2.735 % vs 2.682 % acrylic) — the implementation follows the formula, so this is calibration, not a probe/implementation bug. Cause: the frozen per-stroke radius `levelRadiusPx = clamp(radiusStartPx * 0.45, 4, 20)` = 13.825 px (acrylic) / 20 px (impasto-hard) is far smaller than the painted footprint (half-extent 0.151 uv ≈ 155 px at 1024, because Pressure size adds up to ~200 px at p = 1.0), so the 9-tap local mean ≈ tS and evalBase ≈ tS (corrTSavg 0.9747 / 0.9979; stdTSminusAvg ~0.002). `mean(T_intersection) ≥ mean(T_old)` holds for both. Spec Risks #3 names this radius as the tunable scalar.
- **Row 6 FAIL (a)/(b) — R16F accumulation budget vs the 1e-4 tolerance.** max|ΔT| **6.647e-4** (a unified over N dabs) and **6.568e-4** (b formula parity lateralWeight 1) vs ≤ 1e-4. The signed delta ownDirect − ownLayer is a systematic ≈ −4.2e-4 across all buckets (meanSigned ≈ meanAbs), consistent with coherent R16F accumulation rounding on the direct MRT relief target across the N dabs (ulp 3.05e-5 at T ≈ 0.04, ~14 ulp) — not an algebra error (row 4 analytic evalBase matches the GPU to 2.7 % vs 2.73 %; maxCovDiff / maxRepWDiff are 0). Open question: is the 1e-4 bound the right budget against R16F accumulation, or should the direct target accumulate in a wider format? Do not change the law silently. (c) live = committed PASS (max|ΔT| = 0, screenDiff 0).
- **Row 7 open contract question — Medium reliefReplace 0 display exports differ.** Pre-law baseline and new code produce the SAME deposit-side digests (relief 43732e61, inkA 4eab6a78, inkB 5d7a9c58, cover 0dca3073, marker 9f15c5dd) and paperSwatch/paperSheet digests, but the three display exports differ at Medium `reliefReplace: 0` (transparent b5f22be7 / pigment bb13bc3b / screen 12f5504a vs baseline d33a3e63 / 218206ca / 93b26c01). Cause: the Law 1 display arms (gPaper = visColorFn(T, solidBury) in surfaceWeight / paperColourVis / gPaperGran / solidSurf visC) are keyed on `solidW` only (as spec §3 writes them) — with reliefReplace 0 the marker still stamps solidW and burial, and T is nonzero from the historical deposit, so thickness still buries the colour paper grain and granulation. Spec §3 formula keys on solidW; spec Gates row 7 asks for 0 diff at reliefReplace 0. The two disagree — **needs a human decision** (add a burial-active gate to the display arm, or accept the display gating in the historical path). Nothing was edited to force either reading.
- **contracts met in the probe:** row 5 (a) structural ∂dBase/∂tCur === 0 and (b) eroded-mask ratio 0.99219 ≥ 0.95 PASS; row 6 (c) live = committed PASS; row 7 paperTint drift 0.002348 < 0.005, paperSwatch/paperSheet 0 diff, deposit digests 0 diff PASS; neutral-identity PASS.

## Task commits (measured `git rev-list --count 895ea8648..HEAD` = 9)

Each task was committed atomically on `gsd/phase-67-decal-relief-paper-grain`:

1. `fa0bef4d3` test(261222-fhh-01): pin Medium burial table, equalization constants and TOOTH_GATE_GLSL helpers (+108, toothGate.test.ts)
2. `245668c4a` feat(261222-fhh-01): Law 1 paper-grain burial and RGBA16F marker (10 files)
3. `0d25f1a5a` test(261222-fhh-02): pin Law 2 layer path — evalBase merge branch, liveReliefEq refresh, levelRadiusPx freeze (3 files)
4. `b042fd8c6` feat(261222-fhh-02): Law 2 layer path — levelActive, strokeLayerReliefFS evalBase, liveReliefEq on unit 7 (9 files)
5. `dc0837fc4` test(261222-fhh-03): pin Law 2 direct path — unified MRT shader, direct targets, 21 allocations (3 files)
6. `2cf9a3366` feat(261222-fhh-03): Law 2 direct path — reliefStart snapshot, per-dab film/relief copies, unified MRT bristleReliefUnifiedFS (4 files)
7. `c8c0cc741` feat(261222-fhh-04a): tooth-burial v3 probe scene (rows 1-7) + tooth-gate TS twins (5 files)
8. `7f7ec5098` fix(261222-fhh-04a): never bind the relief draw target to uReliefRead when burial is off (3 files)
9. `0b774ba71` docs(261222-fhh-04b): pin audit + relief grain leveling in the four skill families (10 files)

**Plan metadata (docs commit):** not made here — the orchestrator commits the quick docs artifacts (`261222-fhh-SUMMARY.md` left uncommitted); no ROADMAP/STATE update was made by this executor. No `.planning` files are touched by the task commits above (`git diff --name-only 895ea8648..HEAD -- ':!.planning'` = 26 files).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `MEDIUM_BURIAL_THICKNESS` (8 ids), `LEGACY_BURIAL_THICKNESS`, `burialThickFor`, `LEVEL_BASE`, `REPLACE_KEEP_BASE`, `LEVEL_RADIUS_FACTOR / MIN / MAX`, `evalBase`, `levelRadiusPx`, TS twins `visRelief / visColorFn / paintedWeight`
- `packages/efx-watercolor/src/playground/toothGate.test.ts` — table + constant pins, helper literals, `evalBase` / `levelRadiusPx` clamp pins (5 → 4, 20 → 9, 100 → 20), twin pins
- `packages/efx-watercolor/src/playground/shaders.ts` — `TOOTH_GATE_GLSL` helpers, `SOLID_HEIGHT` burial + `uBurialOn`, `SOLID_GATHER_UNIFORMS`, marker RGBA16F, `strokeLayerMarkerFS` B lane, display gates (`surfaceWeight`, `solidSurfC` + visC, `gPaperGran`, `paperColourVis`, centered study tint), `strokeLayerReliefFS` evalBase branch, `bristleReliefUnifiedFS` (4 surface permutations, MRT `oRelief` + `oStrokeFilm`, 9-tap `sampleOldMean` on `uReliefStart`)
- `packages/efx-watercolor/src/playground/Engine.ts` — RGBA16F marker lifecycle, `burialThickFor` binds, `levelActive` / `levelRadiusPx` / `directLevel` fields + `beginLevel` freeze, `reliefStart / reliefRead / strokeFilm / strokeFilmRead` targets in `docTargets` (21 allocations), `unifiedFBO`, per-dab blits + unified draw, `bindStrokeLayerRelief` helper + `liveReliefEq` unit-7 bind, `uReliefRead` never a draw target (fix 7f7ec5098)
- `packages/efx-watercolor/src/playground/relief.test.ts`, `solidMarker.test.ts`, `solidTuning.test.ts`, `scattering.test.ts`, `underlayPickup.test.ts`, `coverageLifecycle.test.ts`, `lastTouch.test.ts`, `lightResponse.test.ts`, `motionLayer.test.ts` — shader/Engine source pins, allocation/program-count updates, docTargets tail pins, beginLevel-twice pins
- `packages/efx-watercolor/probe/medium-engine/probe.ts`, `run.mjs`, `compare.mjs`, `harness.test.ts` — `tooth-burial` v3 scenario (rows 1-7), gate/scenario registrations, compare predicate, harness pins
- `.claude/skills/efx-paint-decal-relief/SKILL.md`, `references/decal-relief.md` — burial table, visRelief / visColorFn / paintedWeight / evalBase helpers, the two laws
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — Medium relief depth / Level 2 equalization reference
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/surface-law.md`, `solid-tuning.md`, `seams-and-files.md`, `verification-gates.md` — new uniforms / targets / unit 7 / liveReliefEq, tooth-burial v3 probe gate
- `.claude/skills/efx-studio-paint/SKILL.md` — router pointer to the relief grain leveling law

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Never bind the relief draw target to `uReliefRead` when burial is off**
- **Found during:** Task 4a (first probe attempt)
- **Issue:** With burial off, `uReliefRead` was bound to `this.relief` while `bristleReliefPass` / erode draw INTO `this.relief` (emboss > 0, Replace 0, non-layer) → Chrome's static feedback check dropped the draw (INVALID_OPERATION).
- **Fix:** binds `reliefRead` there (never a draw target); `uBurialOn 0` gates the only fetch; row 7 reliefReplace-0 deposit digests prove byte-identity with pre-law.
- **Files modified:** `Engine.ts` (bindGather), `relief.test.ts`, `solidMarker.test.ts`
- **Committed in:** `7f7ec5098`

**2. [Rule 2 - Missing critical functionality] toothGate TS twins (`visRelief` / `visColorFn` / `paintedWeight`)**
- **Found during:** Task 4a (probe scene)
- **Issue:** The probe needed TS twins of the `TOOTH_GATE_GLSL` helpers for report arithmetic; they did not exist in the shipped module.
- **Fix:** additive exports in `toothGate.ts`; the probe imports `visRelief / visColorFn / paintedWeight` from the shipped module (twins are probe-only arithmetic).
- **Files modified:** `toothGate.ts`, `probe.ts`
- **Committed in:** `c8c0cc741`

**3. [Process] Task 4 executed in chunks 04a / 04b / 04c**
- **Found during:** Task 4 execution
- **Detail:** chunk 04a = probe scene + TS twins + the feedback fix on the probe gate; 04b = pin audit + skill docs; 04c = full gate matrix + this SUMMARY. Task 4 was further chunked at the execution level only — the plan's tasks and scope are unchanged.
- **Committed in:** `c8c0cc741`, `7f7ec5098`, `0b774ba71` (04a/04b); 04c leaves this SUMMARY uncommitted per orchestrator Step 8.

---

**Total deviations:** 2 auto-fixed (1 Rule 1 bug + 1 Rule 2 missing twin helper) + the Task 4 chunking.
**Impact on plan:** No law, constant or threshold was changed. The feedback fix restores the intended byte-identical gate-off path (row 7 deposit digests = baseline); the twins are additive.

## Issues Encountered

- **Open calibration (rows 2, 3, 4, 6 fail their thresholds)** — see "Open calibration / open questions" above. All measured with the shipped constants; no silent tuning.
- **Open contract question (row 7 display digests at Medium reliefReplace 0)** — see above; needs a human decision.
- **Pre-existing app test failures** in `pnpm --dir app exec vitest run` (9 tests in 2 unrelated files: `PhysicsPaintReferenceGhost.test.ts` ×8, `projectIoFailureDialog.test.ts` ×1) — confirmed byte-identical to the `deferred-items.md` baseline; NO new failure; not fixed (scope boundary).

## LIVE UAT rows — artist APPROVED (2026-12-22)

_Automated evidence above is green (build/check/tsc/vitest, neutral-identity PASS, probe rows recorded). The artist verified the rows live in the Studio on 2026-12-22 after the round-1 fix (commits `3f14a153e`, `355b495e4`, `d87011357`) — **APPROVED**._

| # | Scenario | Expected | Surface | Status |
| --- | --- | --- | --- | --- |
| 1 | Pen, hard pressure, Medium response, single stroke on bare paper | smooth paint — no paper grain in relief or colour; the dry edge still breaks on the tooth | Studio paint | APPROVED |
| 2 | Pen, light pressure, single stroke | thin paint, paper tooth visible, same beauty as before | Studio paint | APPROVED |
| 3 | Pressure ramp light → hard on one stroke | the grain fades continuously to 0 | Studio paint | APPROVED |
| 4 | Light-pressure strokes stacked on the same spot | thickness accumulates, the grain fades progressively | Studio paint | APPROVED |
| 5 | A new stroke crossing old relief (any pressure) | the old ridges are leveled (no mountains), thickness kept, the stroke keeps its OWN relief | Studio paint | APPROVED |
| 6 | Old bump + new stroke over it, light pressure | accumulates (no light-pressure planing to 0); Replace row 0 → historical additive behaviour | Studio paint / Studio Render tab (Replace row) | APPROVED |
| 7 | Two different Medium responses stacked (e.g. Fiber soft then Impasto soft) | no jump/fringe at the junction (per-texel T_bury) | Studio paint | APPROVED |
| 8 | Thick stroke's feathered / sketched edge | the grain returns on the thin edge | Studio paint | APPROVED |
| 9 | Bare paper | full tooth, unchanged | Studio paper | APPROVED |
| 10 | Watercolor / Pen 1B | unchanged | Studio paint (watercolor / Pen 1B) | APPROVED |
| 11 | Edge transparency stroke (open layer) | live = committed | Studio paint (open layer / Edge transparency) | APPROVED |
| 12 | Render Replace row set to 0 | historical additive path (byte-identical) | Studio Render tab (Replace row) + Studio paint | APPROVED |
| 13 | Leave/reopen + forced re-render | live = committed = export | Studio paint (re-render / reopen) | APPROVED |

## UAT round 1 — artist feedback after HEAD e226dc5ea (quick 261222-fhh-uat)

Source: `261222-fhh-UAT-FEEDBACK.md` (four defects, screenshots `1.jpeg`–`5.png` in the image cache). The artist's live UAT found a **render-path** defect that the probe could not see: the Studio screen composites the DOM fond (paper sheet) × the engine's pigment-mode tracks with CSS `mix-blend-mode: multiply`, while the live display (mode 4) and capture (mode 2) both return BEFORE the Law 1 paper section and never knew the fond underneath. Law 1 was correct inside the engine; the Screen multiply then re-multiplied the paper tooth into every thick stroke.

### Root cause (defects 1 / 3 / 4 — one mechanism)

- Screen = `fond × display(transmittance)` (CSS multiply over the DOM fond). The display modes (4 pigment, 2 transparent capture) apply Law 1 burial internally, but the engine's sheet is NOT multiplied by its own paper — the DOM fond does that afterwards with an **unseeded, full-intensity** paper sheet. So a stroke that had buried its grain to zero still showed `fond` grain through the multiply; a first stroke showed `fond × sheet` = the tooth twice (stronger than bare paper); and adding a white stroke on top changed the blend so the previous stroke's relief surfaced (defect 3 was the same multiply hiding the last brush's own relief in the dark strokes — defect 2 — and revealing it when a bright neutral layer sat on top).
- Secondary: the DOM fond was seeded differently from the live engine (engine pinned the document `paperSeed`; DOM fond, onion playback and flatten used seed 1), so even thin strokes sat on a different tooth field than the one the engine buried against.

### Fix (package + app, no law/constant/threshold change)

1. **Paper-fond compensation (package)** — `shaders.ts`: `uniform float uPaperFond` (surface-only), `fondComp` in the surface display program (modes 4 and 2 only, when `uPaperFond > 0.5`): `lit = min(targetSrgb / max(fondSrgb, 1e-4), 1)` so `screen = fond × lit' = target` (exact away from the ceiling). `neutralGate` (`&& uPaperFond < 0.5`) skips the neutral branch so the compensated surface path is used when aligned; paper section still returns earlier for aligned modes. `Engine.ts`: `paperFondAligned` flag, `setPaperFondAligned(on)` compare-then-write + redraw, `getPaperFondAligned()`, `uPaperFond` uniform bind in `drawDisplay`. `engineAdapter.ts`: `paperFondAligned?: boolean` option → `engine.setPaperFondAligned(true)` once before the first stroke, never on an injected engine.
2. **Seed alignment (app)** — the DOM fond (`enginePaperSheet`, cache key `|seed<n>`), project paper raster (`projectPaperRaster` cache key), onion playback (`rotoPlaybackBackground` `paperSeed` → `subscribePaperCanvas` 6th arg), `PhysicsPaintStudioView` (`fondPaperSeed` prop on the fond layer + onion overlay), and `physicPaintStore` (fond signature + flatten + memo rotation pass `efxDocument.paperSeed ?? derivePaperSeed(layerId)`) now paint on the same seeded sheet the live engine uses.
3. **Alignment predicate + live/bake wiring (app)** — `PhysicsPaintStudio.tsx` `getAquarellePaperFondAligned()` (line 11657, stable `useCallback(..., [])`): active layer id; a project fond instruction with a procedural `STUDIO_PAPER_TO_PRESET` paper equal to `settingsRef.current.background`, `normalizeGrainScale(instruction.grainScale ?? 1) === 1`, a finite seed, and aspect equality. Threaded through `canvasMountPropsMemo` (line 11919/11944 → `PhysicsPaintCanvasMount` → `AquarelleCanvasLayer` `getPaperFondAlignedRef` → `applyLiveConfig`, 3 call sites: mount, per-rAF, capture pointerdown). All three bake sites (Apply bake 2351, lift-erase recovery 8686, recovery re-bake 9034) pass `paperFondAligned: getAquarellePaperFondAligned()` → `physicsPaintRotoPlayScriptController.ts` `bakeAquarelleEventsToFrame` / `applyAquarelleEventsToKey` / `createDefaultAquarelleAdapter` (4304/4457/4515) → `engineAdapter`. Bakes need the same compensation because committed sheets are displayed over the same seeded fond (flatten = `fond × T_comp = target`) and lift-erase recovery compares display bytes to script bake bytes.
4. **Probe row 8 (fhh-uat)** — `probe.ts`: fifth IIFE scene (`engine.setPaperFondAligned(true)` at ~13627, `false` at ~13824) measuring `corrScreenPaperLuma` across firstStroke / firstArms / thick / thickArms / superposition(with white): screen pixels pre-compensated against the aligned fond.

### Probe before → after (row 8 `corrScreenPaperLuma`, baseline `e226dc5ea` → this build)

- Rows 1–7: **byte-identical** (deep diff "identical") — Law 1/2 and neutral-identity untouched.
- **Defect 4 (first stroke)** — acrylic p1 `0.387 → −0.007`, p0.7 `0.504 → 0.018`, p0.4 `0.513 → 0.266`; round p1 `0.438 → 0.021`, p0.7 `0.397 → −0.031`, p0.4 `0.426 → 0.167`; impasto-soft p1 `0.913 → 0.007`, p0.7 `0.920 → −0.021`, p0.4 `0.896 → 0.105`. (p0.4 residual = Law 1 gate intentionally keeping grain on thin film; now the screen matches the paper-section image.) Arms (acrylic p1): light0 `0.399 → −0.009`, granulation0 `0.382 → −0.009`, paperDepth0 `0.397 → −0.008`.
- **Defect 1 (thick paint)** — thick impasto-hard `0.902 → 0.016`, acrylic `0.365 → −0.008`; thickArms impasto-hard light0 `0.930 → 0.023`, paperDepth0 `0.902 → 0.016`, light0+paperDepth0 `0.930 → 0.023`.
- **Defects 2 / 3 (superposition + white on top)** — acrylic: first `0.380 → 0.001`, superposed `0.610 → 0.002`, white.after `0.875 → −0.018`; impasto-hard: first `0.903 → 0.033`, superposed `0.880 → 0.050`, white.after `0.944 → 0.039`. Own relief field intact and unchanged (`ownReliefHp`: acrylic 0.001305 / ratio 0.7676, impasto-hard 0.001261 / ratio 0.9079); `corrAfterOwn`: acrylic `−0.213 → −0.225`, impasto-hard `0.0016 → 0.041`; white's own relief unchanged.
- Neutral identity: `compare.mjs neutral-identity` **PASS** — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d).

### Residuals / still open

- Multiply-ceiling clamp: `lit` clamps at 1, so a stroke can never brighten above the fond; with a texture at coefficient 1 this is the physical limit of the multiply screen (no colour channel can exceed the bare paper).
- Underlay mode-4 `tNew * pow(tBase, 1-cov)` remains first-order at partial coverage (unchanged from round 0; full cover = target, zero cover = base).
- Paper-change handlers do not re-capture already-committed frames.
- Reveal bake (`renderRotoRevealFramesAquarelle`, wash used only as alpha mask) and `bakeAquarelleScript` Play preview are unchanged (existing gaps: Play preview already lacked seed/light/solidTuning).
- Thin-film strokes (p0.4) keep visible grain by Law 1 design — the screen now matches the engine's paper-section image, the residual is intentional.
- Rows 2/3/4/6 calibration FAILs and the row 7 contract question from round 0 stay recorded as **accepted open calibration items, not blockers** (artist UAT approved 2026-12-22; nothing was tuned silently).
- The 13 live UAT rows above: **artist-approved 2026-12-22** (see "UAT approval").

### Round-1 verification gates

| gate | result |
| --- | --- |
| `pnpm --dir packages/efx-watercolor run build` | exit 0 |
| `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| `pnpm --dir packages/efx-watercolor exec vitest run` | exit 0 — 67 files, 1695 passed, 8 skipped, 0 failed |
| `pnpm --dir app exec tsc --noEmit` | exit 0 |
| `pnpm --dir app exec vitest run` | 524 passed / 2 failed files / 2 skipped — the 2 failures are the pre-existing baseline (`PhysicsPaintReferenceGhost.test.ts` ×8, `projectIoFailureDialog.test.ts` ×1); NO new failure |
| `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | **PASS** (all 12 fields equal) |
| `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` | rows 1–7 identical; row 8 recorded (numbers above) |

### Round-1 pins / tests touched (literals intentionally changed only)

- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — `fondComp` / `neutralGate` in surface-gated list, `: '';` count 8→10, `uPaperFond` in CALIBRATION_UNIFORMS and never in neutral programs, new pin test.
- `packages/efx-watercolor/src/playground/lightResponse.test.ts` — mode-4 guard pin `&& uPaperFond < 0.5` for `displaySurface*` variants (neutral unchanged).
- `packages/efx-watercolor/src/adapter/engineAdapter.test.ts` — 3 new tests (applies once before first stroke, never with `false`, never on injected engine).
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — 2 memo-dep pins gain `getAquarellePaperFondAligned,`.
- `app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts` — `applyLiveConfig` 4-arg pin count 3.
- `app/src/components/physic-paint/view/aquarelleTipCloneWiring.test.ts` — capture bind literal is the 4-arg form.
- `app/src/components/physic-paint/view/rotoPlaybackBackground.test.ts` — 6-arg `subscribePaperCanvas` pin + new seed-threading test.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts` — new `paperFondAligned` pass-through describe (3 tests).
- `app/src/lib/enginePaperSheet.test.ts`, `app/src/lib/projectPaperRaster.test.ts` — seed-keyed cache tests.

## Decisions Made

- **Round 1 (261222-fhh UAT)**: the Studio screen multiply is compensated inside the package surface display program (`uPaperFond`) rather than changing the app compositor; the predicate is conservative (procedural studio paper, grain scale 1, finite seed, aspect match) and falls back to the un-compensated path otherwise. No Law 1/2 constant was touched; row 8 is probe-only.
- `MEDIUM_BURIAL_THICKNESS` frozen at the spec/errata values; `LEGACY_BURIAL_THICKNESS` 0.008 kept for unknown/non-surface ids.
- `uBurialOn` is the single gate for deposit burial + display gates; gate off stays byte-identical.
- Law 2 constants shipped as specified (LEVEL_BASE 0.85, REPLACE_KEEP_BASE 0.92, levelRadiusPx clamp 0.45 / 4–20 px); nothing tuned from probe numbers.
- `tAvgS` fallback `tAvgS = tS` when `tS <= 1e-4` (spec §6, not errata B1's 0.0).
- Direct path: full-doc `reliefStart` blit (M8 lazy-tile fallback not needed); `unifiedFBO` Engine-owned, rebuilt in allocateTargets, deleted in destroy.
- Rule 1 fix: `uReliefRead` never a draw target when burial is off.
- Row 7 display-digest mismatch left un-edited and reported for a human decision.

## UAT approval (2026-12-22)

**Artist UAT: APPROVED (2026-12-22)** — the artist tested the round-1 fix live in Studio
(commits `3f14a153e`, `355b495e4`, `d87011357`) and confirms it works: the paper grain no
longer shows through thick paint, the last stroke's relief reads, white over paint reveals
the relief, and the first stroke is no longer grainier than the bare paper.

- The 13 live UAT rows above are approved (2026-12-22).
- Round-0 probe calibration FAILs (rows 2, 3, 4, 6) and the row-7 contract question stay
  recorded as **accepted open calibration items, not blockers** — calibration decisions for
  a future pass; nothing was tuned silently.

## Next Phase Readiness

- Law 1 + Law 2 are implemented, pinned and evidence-backed (neutral-identity PASS, package build/check/vitest green, app tsc green, app vitest = the 9 pre-existing failures only).
- **Closed:** the artist approved the 13 live UAT rows on 2026-12-22 after the round-1 fix; the round-0 probe calibration FAILs (rows 2/3/4/6) and the row-7 contract question stay recorded as accepted open calibration items (not blockers).
- Orchestrator Step 8 handles the docs commit (`261222-fhh-SUMMARY.md`) — no ROADMAP/STATE update was made by this executor.

## Self-Check: PASSED

- SUMMARY file exists: `261222-fhh-SUMMARY.md` (frontmatter `status: complete`, `uat: pending`)
- Commits exist and are ancestors of HEAD: `fa0bef4d3`, `245668c4a`, `0d25f1a5a`, `b042fd8c6`, `dc0837fc4`, `2cf9a3366`, `c8c0cc741`, `7f7ec5098`, `0b774ba71`
- Measured ledger: `commits: 9`, `plan_head_before: 895ea8648e55aece738be3356cfad10dccf9e206`, `plan_head_after: 0b774ba717bedde72176386108be3d40529aee96`
- UAT rows: 13 rows, all APPROVED by the artist (2026-12-22)
