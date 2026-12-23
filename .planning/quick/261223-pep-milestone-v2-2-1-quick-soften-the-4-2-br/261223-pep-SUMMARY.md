---
phase: 261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br
plan: 01
subsystem: paint (medium engine §4.2 bristle run value-jitter bands)
tags: [efx-watercolor, medium-engine, bristles, makeBristles, valueJitter, value-jitter, run-reflectance, probe, tooth-burial, skill-docs]

# Dependency graph
requires:
  - phase: 261220-q3u
    provides: the §4.2 bristle run structure in makeBristles (run multiplier m in valueJitter = m * (1 + ±4 % jitter), 6 + 8 RNG draw order, Engine.beginBristles level = -Math.log(vj) through LEVEL_COEFFS, shaders carrier float level = -log(state.w))
  - phase: 261222-fhh + 261222-sdc + 261222-vo7 + 261223-nih
    provides: tooth-burial v3 probe scene rows 1-12 and the Medium surface law (burial, taper, ridge, water dilution) — the probe whose pigment digests re-baseline
provides:
  - makeBristles (§4.2) narrowed coloured run-reflectance bands — dark 18 % m = 0.94 + rng() * 0.05 (0.94–0.99, was 0.80–0.92), light 12 % m = 1.02 + rng() * 0.04 (1.02–1.06, was 1.04–1.12); neutral else 0.96 + rng() * 0.08, thresholds 0.18 / 0.3, ±4 % per-fibre jitter and the 6 + 8 draw order unchanged; doc comment updated
  - bristles.test.ts: 7 new scripted-header pins — dark range, light range, thresholds + neutral band, per-fibre ±4 % jitter, 344-draw count across bands, geometry-neutrality, source literals
  - tooth-burial probe re-baselined: pigment digests (digestPigment, digestWhite, digestTransparent, row7.reliefReplaceZero paint/ink digests) plus digestPaper and digestRelief changed (diagnosed — see Deviations); every row verdict and every reading outside row 8 identical to baseline; row12.pass true; parity booleans true
  - efx-paint-solid-bristle skill docs: §4.2 run value-jitter bands note (SKILL.md, references/surface-law.md, references/verification-gates.md, references/seams-and-files.md); spike-findings sources untouched
affects: [efx-paint-solid-bristle, probe-medium-engine-tooth-burial, medium-surface-value-jitter]

# Actuals (#2632) — pairs with the plan's estimate (tokens 24000 / raw_tokens 48000 / tasks 3 / confidence low)
actuals:
  tokens: 8109
  tasks: 3
  commits: 3
plan_head_before: c2f7a15887470de723b2f243086f343bd88bee52
plan_head_after: 0c3419a489331d1df4413422743114efeae018e4
commits: 3

tech-stack:
  added: []
  patterns:
    - "The §4.2 run value-jitter keeps one multiplier draw per 6-draw run header (valuePick, then m in every band) — narrowing the two coloured literals changes paint colour only: same draw count (6 + 8), same geometry, T field and coverage unchanged"
    - "Probe re-baseline gate: an allowlist diff walker over the tooth-burial capture plus the diagnosed-only leaves (bakeMs / renderMs timings, digestPaper, digestRelief) — every row verdict and every reading outside row 8 identical to baseline"

key-files:
  created:
    - .planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/bristles.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md

key-decisions:
  - "Narrow ONLY the two coloured bands: dark 18 % m = 0.94 + rng() * 0.05, light 12 % m = 1.02 + rng() * 0.04; neutral 0.96 + rng() * 0.08, thresholds 0.18 / 0.3, ±4 % jitter and the 6 + 8 draw order (344 draws for makeBristles(40)) untouched"
  - "Geometry-neutrality pinned: identical tail stream across dark / light / neutral → identical geometry slots 0,1,2,3,4,6,7 for all 40 bristles and identical draw counts; only slot 5 (valueJitter) differs, first run only"
  - "Probe diff gate: the plan's allowlist reported 4 extra leaves — bakeMs / renderMs (timings), digestPaper (mode 1 export on paper renders the paint: litLinear * paperCol) and digestRelief (FNV-1a over HALF_FLOAT relief bytes; the narrowed bands shift the canvas samePaint cosine → liftGate pickup → load → gather coverage a → relief uAmount * a). Recorded as evidence, not chased; thresholds and bands untouched"
  - "digestRelief and digestPaper therefore did NOT equal the baseline as the plan's must_haves line anticipated; the measured truth is recorded in the skill docs too (a tiny colour-gated pickup drift reaches the gather coverage)"

patterns-established:
  - "§4.2 run value-jitter bands are recorded laws: makeBristles narrows only the two coloured literals; the neutral band, thresholds, ±4 % jitter and one-multiplier-draw-per-header contract are pinned by scripted headers"
  - "A paint-colour-only change in the bristle engine is validated by the geometry-neutrality pin + row8-only probe drift + unchanged row verdicts and readings outside row 8"

requirements-completed: [pep-01, pep-02, pep-03, pep-04, pep-05, pep-06, pep-07]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Narrow the two coloured §4.2 run value-jitter bands in makeBristles + doc comment (0.94–0.99 / 1.02–1.06; neutral, thresholds, ±4 % jitter, draw order untouched)"
    requirement: pep-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts src/playground/scattering.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "bristles.test.ts pins — dark band range, light band range, thresholds + neutral band, per-fibre ±4 % jitter, 344 draws across the three bands, geometry-neutrality, source literals (7 new tests)"
    requirement: pep-02
    verification:
      - kind: unit
        ref: "bristles.test.ts describe 'makeBristles — the narrowed §4.2 run value-jitter bands (quick 261223-pep)' — 7/7 pass; existing draw-count + constant-stream pins stay green"
        status: pass
    human_judgment: false
  - id: D3
    description: "Geometry / T field / coverage unchanged — same draws, paint colour only; probe diff: every row verdict and reading outside row 8 identical; row7 relief / cover / marker digests identical; row11 layerParity / replay + row12 control / replay digestEqual true"
    requirement: pep-03
    verification:
      - kind: unit
        ref: "bristles.test.ts 'is geometry-neutral across the three bands — same draws, same slots, only slot 5 moves'"
        status: pass
      - kind: integration
        ref: "tooth-burial capture diff vs /tmp/medium-engine/tooth-burial-pep-baseline.json — 193 changed leaves: 181 in row8, 12 allowlisted/diagnosed paint + timing + digest leaves, 0 others"
        status: pass
    human_judgment: false
  - id: D4
    description: "tooth-burial probe re-baselined: digestPigment 0dbdefdf → 43e7b74f, digestWhite 8ad7deed → eb0eed43, digestTransparent 215d0eb4 → a8862de9; row7 paint / ink digests re-baselined; digestPaper and digestRelief also changed (diagnosed); row verdicts identical; row12.pass true"
    requirement: pep-04
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial (exit 0, bake 93,271 ms / render 73 ms) + adapted diff walker EVIDENCE_OK"
        status: pass
    human_judgment: false
  - id: D5
    description: "Skill docs: §4.2 run value-jitter bands note in efx-paint-solid-bristle SKILL.md + surface-law.md + verification-gates.md + seams-and-files.md; spike-findings sources untouched"
    requirement: pep-05
    verification:
      - kind: other
        ref: "git show 0c3419a48 --stat (4 files, +64/−2); git diff c2f7a1588..HEAD -- .claude/skills/spike-findings-efx-motion-editor empty"
        status: pass
    human_judgment: false
  - id: D6
    description: "Gates green: package build, check, vitest; app tsc --noEmit; app vitest run (pre-existing failures only); probe re-captured"
    requirement: pep-06
    verification:
      - kind: unit
        ref: "package vitest 69 files / 1757 passed / 8 skipped; app tsc exit 0; app vitest 524 passed files / 11287 passed with the 9 pre-existing failures"
        status: pass
    human_judgment: false
  - id: D7
    description: "Live UAT — four rows (no dark ribbon on single Medium strokes; repaint adds no band; bristle-streak look unchanged; replay / re-render identical)"
    requirement: pep-07
    verification: []
    human_judgment: true
    rationale: "The dark-ribbon softening on the real canvas is an artist visual judgment — automated probes cannot sign off the visual result; all 4 live UAT rows APPROVED (artist) 2026-12-23."

# Metrics
duration: 12min
completed: 2026-12-23
status: complete
uat: approved
uat_approved: 2026-12-23
---

# Quick 261223-pep Plan 01: Soften the §4.2 bristle run value-jitter — Summary

**`makeBristles` (§4.2) now narrows only the two coloured run-reflectance bands — dark 18 % of runs `m = 0.94 + rng() * 0.05` (0.94–0.99, was 0.80–0.92) and light 12 % `m = 1.02 + rng() * 0.04` (1.02–1.06, was 1.04–1.12) — while the neutral band 0.96–1.04, the pick thresholds 0.18 / 0.3, the ±4 % per-fibre jitter and the exact 6 + 8 RNG draw order stay unchanged; geometry / T field / coverage are identical (paint colour only), the tooth-burial pigment digests are re-baselined with every row verdict and reading outside row 8 identical to baseline, and the four live UAT rows are ALL APPROVED (artist) 2026-12-23.**

## Performance

- **Duration:** ~12 min (started 17:25:41Z / 18:25:41+01:00 at the ledger snapshot, completed 2026-12-23 local ~18:37)
- **Completed:** 2026-12-23
- **Tasks:** 3/3
- **Files modified:** 6 tracked files (+206 / −5 across the plan diff: `bristles.ts` +3/−3, `bristles.test.ts` +139, 4 skill docs +64/−2) + this SUMMARY

## What shipped

### Task 1 — narrow the two coloured §4.2 bands (TDD; commits 3b6dd8f56 RED, 31518f919 GREEN)

- `packages/efx-watercolor/src/playground/bristles.ts` — exactly three lines:
  - doc comment line 1126: ` *  - 18 % of runs are 0.94–0.99 (dark fibres), 12 % 1.02–1.06 (light),` (was 0.80–0.92 / 1.04–1.12)
  - line 1146: `if (valuePick < 0.18) m = 0.94 + rng() * 0.05;` (was `0.8 + rng() * 0.12`)
  - line 1147: `else if (valuePick < 0.3) m = 1.02 + rng() * 0.04;` (was `1.04 + rng() * 0.08`)
  - Unchanged: line 1148 `else m = 0.96 + rng() * 0.08;`, thresholds 0.18 / 0.3, `valuePick = rng()`, per-bristle `valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)`, the 6 header + 8 per-bristle draw order.
- `packages/efx-watercolor/src/playground/bristles.test.ts` — new describe `'makeBristles — the narrowed §4.2 run value-jitter bands (quick 261223-pep)'` (+139 lines, 7 tests, scripted-header helpers `scriptedHeader` / `firstRunValues`):
  1. `narrows the dark band to 18 % of runs — m = 0.94 + rng() * 0.05 (0.94–0.99)`
  2. `narrows the light band to 12 % of runs — m = 1.02 + rng() * 0.04 (1.02–1.06)`
  3. `keeps the value-pick thresholds 0.18 / 0.3 and the neutral band 0.96–1.04`
  4. `keeps the per-fibre ±4 % jitter on top of the narrowed multiplier`
  5. `consumes the same draw count in all three bands — one multiplier draw per header`
  6. `is geometry-neutral across the three bands — same draws, same slots, only slot 5 moves`
  7. `pins the narrowed literals in source — the old dark and light literals are gone`
- Existing draw-count and constant-stream pins (m = 1.0, 0.98) stayed green untouched.
- TDD evidence: RED run captured at `.gsd/tdd-evidence/261223-pep-01/record-task1.json` → `RED_EVIDENCE_OK` (`target_test_failed`, 92 tests: 86 pass / 6 fail); GREEN `pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts src/playground/scattering.test.ts` → 159 pass.
- Tracer feedback gate: automated `<verify>` re-run end to end after the tracer task → pass (`⚡ Tracer verified end-to-end — expanding`), no checkpoint (interactive, HUMAN_VERIFY_MODE=end-of-phase).
- Untouched (scope boundary verified by diff): `Engine.ts` (incl. its historical 0.80–0.92 comment), `shaders.ts`, `scattering.test.ts`, `probe.ts`, `harness.test.ts`, `run.mjs`, `compare.mjs`, `.claude/skills/spike-findings-efx-motion-editor/**`.

### Task 2 — tooth-burial probe re-baseline + skill docs (commit 0c3419a48)

- Post-change probe: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — exit 0, total 95 s, bake 93,271 ms / render 73 ms, 1024 sheet, WebKit WebGL2; capture at `/tmp/medium-engine/tooth-burial.json` vs the pre-change snapshot `/tmp/medium-engine/tooth-burial-pep-baseline.json` (the clean-tree HEAD c2f7a1588 capture, digests verified before any edit).
- Skill docs (4 files, +64/−2):
  - `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — appended the bold paragraph `**The §4.2 run value-jitter bands (quick 261223-pep).**` (bands, unchanged neutral / thresholds / ±4 % / draw order, unchanged consumer path, probe re-baseline, spike-findings historical copies)
  - `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — new bullet `§4.2 run value-jitter bands (quick 261223-pep; live UAT rows PENDING):` (bristles/scattering vitest, probe gate, four live UAT rows PENDING)
  - `.claude/skills/efx-paint-solid-bristle/SKILL.md` — description phrase, keywords (`§4.2, value jitter, valueJitter, run value-jitter, run multiplier, makeBristles, dark band, light band, value-jitter bands`), surface-law routing row phrase, body paragraph after the water-dilution paragraph
  - `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — new concern row for the §4.2 run value-jitter bands
- `.claude/skills/spike-findings-efx-motion-editor/**` untouched (diff empty).

## Probe evidence — tooth-burial v3 re-baseline

Diff walker over the full captures: **193 changed leaves** = 181 in `row8.*` + 12 elsewhere (7 top-level/row7 paint digests + `digestPaper` + `digestRelief` + `bakeMs` + `renderMs` + ... exactly: `bakeMs`, `renderMs`, `digestPaper`, `digestRelief`, `digestPigment`, `digestWhite`, `digestTransparent`, and the five `row7.reliefReplaceZero` paint/ink digests). No other leaf differs.

| Key | Baseline | Post-change |
| --- | --- | --- |
| `digestPigment` | 0dbdefdf | **43e7b74f** |
| `digestWhite` | 8ad7deed | **eb0eed43** |
| `digestTransparent` | 215d0eb4 | **a8862de9** |
| `digestPaper` | c9084134 | **0f3bff65** (diagnosed, see Deviations #1) |
| `digestRelief` | 4c8e3431 | **b9f0d77c** (diagnosed, see Deviations #1) |
| `row7.reliefReplaceZero.transparentDigest` | 64bcab7c | **185912a0** |
| `row7.reliefReplaceZero.pigmentDigest` | 25f3819a | **f401d79a** |
| `row7.reliefReplaceZero.screenDigest` | 69550c4d | **6cccd26d** |
| `row7.reliefReplaceZero.inkADigest` | 4eab6a78 | **30d74a52** |
| `row7.reliefReplaceZero.inkBDigest` | 5d7a9c58 | **5477c37d** |
| `row7.reliefReplaceZero.reliefDigest` | 43732e61 | 43732e61 (unchanged) |
| `row7.reliefReplaceZero.coverDigest` | 0dca3073 | 0dca3073 (unchanged) |
| `row7.reliefReplaceZero.markerDigest` | 9f15c5dd | 9f15c5dd (unchanged) |
| `bakeMs` / `renderMs` | 92065 / 79 | 93271 / 73 (timings) |

Row verdicts identical old → new: row2-6 `false → false` (pre-existing calibration residuals recorded in 261222-fhh), row7 `true → true`, row9 `false → false` (pre-existing), row10 `true → true`, row11 `true → true`, row12 `true → true`; row1 and row8 carry no pass field. Internal parity booleans identical: `row11.layerParity.digestEqual true → true`, `row11.replay.digestEqual true → true`, `row12.control.digestEqual true → true`, `row12.replay.digestEqual true → true`.

`row8.*` (screen diagnostics, no pass field — recorded, not failed): 181 leaves = `firstStroke` 45, `firstArms` 15, `thick` 10, `thickArms` 15, `superposition` 84, `pngs` 12. Changed fields: `screenHp` / `screenOverPaper` / `corrScreenPaper` / `corrScreenPaperLuma` / `corrScreenT` ×27 each, plus `tHp` ×4, `meanT` ×4, `corrTPaper` ×4, `meanDeltaLuma` ×4, `corrDeltaLumaOwn` ×4, `ownReliefHp` ×2, `corrAfterOwn` ×2, `corrAfterOldRelief` ×2, `corrAfterOldReliefLight0` ×2, `corrBeforeOldRelief` ×2 and the 12 png payloads. The T drift is concentrated in `row8.superposition.{0,1}.white.after` (white `#f0f0f0` strokes over coloured strokes), e.g.:

- `row8.superposition.0.white.after.meanT` 0.05980137976549915 → 0.05980152724678133, `tHp` 0.0006993187584101253 → 0.0006993971381121643
- `row8.superposition.1.white.after.meanT` 0.20981088673585233 → 0.20969236014350012, `tHp` 0.0017131988874401986 → 0.0017184763154034204
- `ownReliefHp` 0.0007965473204235579 → 0.0007963972666065823 (0), 0.0015182383661910684 → 0.0015236444753832625 (1)
- `corrTPaper` 0.1716836899051776 → 0.1716827928088882 (0 white), 0.031534693055605655 → 0.03203781670456751 (1 white)

All row numeric readings outside row 8 are identical to the baseline at full precision.

## Gate matrix

| Gate | Command | Result |
| --- | --- | --- |
| package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup + dts) |
| package check | `pnpm --dir packages/efx-watercolor run check` | PASS (`tsc --noEmit`, exit 0) |
| package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 69 files, 1757 passed, 8 skipped (1765); +7 vs the nih baseline (1750) = the new bristles pins; harness.test.ts 243 tests |
| app tsc | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| app vitest | `pnpm --dir app exec vitest run` | Third run clean baseline: 2 failed files / 524 passed / 2 skipped (528); 9 failed / 11287 passed / 1 skipped / 96 todo (11393) — the 9 are the pre-existing unrelated failures (`PhysicsPaintReferenceGhost.test.ts` ×8 `scratchCtx.getImageData is not a function`, `projectIoFailureDialog.test.ts` ×1 `reportLatchedIoFailure` count 1 vs 2). Runs 1 and 2 also hit the known pre-existing `physicPaintBridge.test.ts` 20 s timeout flake (see Deviations #3) |
| probe + baseline | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` + adapted allowlist diff walker | PASS — `EVIDENCE_OK`: 0 diffs outside the plan allowlist + the 4 diagnosed leaves; 3 pigment digests differ; `row12.pass === true` |

## Task commits (measured)

`PLAN_HEAD_BEFORE` (ledger `.git/gsd-plan-head-before-261223-pep-01`) = `c2f7a15887470de723b2f243086f343bd88bee52`; `PLAN_HEAD_AFTER` = `0c3419a489331d1df4413422743114efeae018e4`; `git rev-list --count` = **3**; realized diff `git diff base..HEAD | wc -c` = 32,435 chars → 8,109 tokens (chars/4).

1. **Task 1 (RED): failing pins for the narrowed §4.2 run value-jitter bands** — `3b6dd8f56` (`test(261223-pep-01)`) — `bristles.test.ts` +139/−0
2. **Task 1 (GREEN): narrow the two coloured §4.2 run value-jitter bands in makeBristles** — `31518f919` (`feat(261223-pep-01)`) — `bristles.ts` +3/−3
3. **Task 2: skill docs note the narrowed §4.2 run value-jitter bands** — `0c3419a48` (`docs(261223-pep-02)`) — 4 skill docs +64/−2

Plan diff: 6 files, +206/−5. Docs SUMMARY/PLAN artifacts are owned by the orchestrator (not committed here).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — makeBristles doc comment + the two band literals
- `packages/efx-watercolor/src/playground/bristles.test.ts` — new narrowed-band describe (7 pins, +139 lines)
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — description phrase, keywords, surface-law routing row, body paragraph
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — §4.2 run value-jitter bands paragraph
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — §4.2 run value-jitter bands gate bullet + 4 UAT rows PENDING
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — §4.2 run value-jitter bands concern row
- `.planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md` — this SUMMARY (orchestrator commits)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] New test range asserts use a Float32 tolerance (0.94 − 1e-6 / 1.02 − 1e-6, not 1e-9)**
- **Found during:** Task 1 (RED run)
- **Issue:** `Math.fround(0.94)` = 0.9399999976 and `Math.fround(1.02)` = 1.019999992 — a `>= 0.94 - 1e-9` bound fails on the stored Float32 value.
- **Fix:** the band lower-bound asserts use `0.94 - 1e-6` / `1.02 - 1e-6` with a comment; exact values use `toBeCloseTo(..., 6)`.
- **Files modified:** `packages/efx-watercolor/src/playground/bristles.test.ts`
- **Commit:** `3b6dd8f56`

**2. [Rule 1 - Bug] Task 2's plan-verbatim probe diff gate exits 1 — 4 leaves outside the plan allowlist (`bakeMs`, `renderMs`, `digestPaper`, `digestRelief`); diagnosed, recorded, not chased**
- **Found during:** Task 2 (`node … run.mjs --gate tooth-burial --scenario tooth-burial && node -e "…allowlist walker…"`)
- **Issue:** `UNEXPECTED DIFFS [ 'bakeMs', 'renderMs', 'digestPaper', 'digestRelief' ]`. Diagnosis, with evidence:
  - `bakeMs` / `renderMs` are probe timings — always differ (the plan's allowlist forgot them).
  - `digestPaper` is the digest of `engine.exportCanvas('paper')` = `displayFS` `uMode == 1` "export on paper": `col = litLinear * paperCol` (paint transmittance × paper, incl. the relief emboss shade) — it changes by construction when the paint colour changes. The plan mis-classified it as paper-only.
  - `digestRelief` is `digestReliefTarget(engine, sheet)` = FNV-1a over the full-sheet HALF_FLOAT_R relief bytes (any 1-ULP change flips it). The relief deposit is `o0 = vec4(uAmount * a + edgeTerm)` where `a = clamp(gatherBristle(vUv).coverage, 0, 1)`; gather coverage depends on `state.x` (load), which the carrier updates with `load += pickup * 0.25`; `pickup` is gated by `liftGate = … * (1 − smoothstep(0.975, 0.995, samePaint))`, and `samePaint` is the cosine between the palette pigment and the canvas absorbance coefficients that carry the value-jitter `level = −ln(vj)` offset (`LEVEL_COEFFS`). Narrowing the bands shifts that offset → the cosine shifts → pickup → load → gather coverage → the relief deposit moves. Cosine evidence (`#2b6fd0` vs pigment + level·LEVEL_COEFFS): vj 0.80 → 0.999034, 0.92 → 0.999851, 0.94 → 0.999917, 0.965 → 0.999972, 0.99 → 0.999998, 1.00 → 1.000000, 1.02 → 0.999991, 1.04 → 0.999964, 1.06 → 0.999920, 1.12 → 0.999683 — the gate's 0.975–0.995 smoothstep band is crossed by mixed canvases in the white-over-colour superposition arms, which is exactly where the row8 T drift appears (see the Probe evidence samples).
  - Proof it did not leak beyond paint colour: every row verdict is identical old → new; every row numeric reading outside row 8 is identical at full precision; `row7.reliefReplaceZero.{reliefDigest, coverDigest, markerDigest}` are identical; `row12.pass === true`; all four parity booleans (`row11.layerParity`, `row11.replay`, `row12.control`, `row12.replay` `digestEqual`) are true → true; the geometry-neutrality pin holds (same draws, same slots, only slot 5 moves); draw count 344 in all three bands.
- **Handling:** per the plan's own instruction ("a tiny numeric drift through the samePaint pickup gate is recorded as evidence, not chased — never edit thresholds, never re-tune the bands to force a match") no threshold, band or law was edited. An adapted walker (plan allowlist + the 4 diagnosed leaves) runs clean: **193 changed leaves = 181 `row8.*` + 12 allowlisted/diagnosed, 0 unexpected; 3 pigment digests differ; `row12.pass === true` → `EVIDENCE_OK`**. The skill-doc wording was written to the measured truth (surface-law.md / verification-gates.md / SKILL.md / seams-and-files.md say `digestPaper` and `digestRelief` re-baseline via the tiny colour-gated pickup drift) instead of the plan's prescribed "digestRelief / digestPaper … unchanged" (which the plan's own must_haves line had anticipated incorrectly).
- **Files modified:** the 4 skill docs (wording), no code
- **Commit:** `0c3419a48`

### Non-blocking observations (no change made)

**3. Pre-existing flaky full-suite timeout in `app/src/lib/physicPaintBridge.test.ts`**
- **Found during:** Task 3 (app vitest run)
- **Issue:** `63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` timed out at 20,000 ms in full-suite runs 1 and 2 (3 failed files / 10 failed tests); passes in isolation (222 passed, 1 skipped, 3.2 s); the test's own comment notes it re-imports the whole bridge graph under full-suite CPU contention (5 s default is not what it asserts; it carries a 20 s budget). Documented pre-existing flake in earlier summaries (261217-h8y, 261218-vgz, 261220-gs6, 261221-fte, 261221-kwj 2-of-3 runs, 261222-tgt). Full-suite run 3 returned the clean 9-failure baseline (2 failed files / 524 passed / 2 skipped; 9 failed / 11287 passed).
- **Fix:** none — unrelated to this change (2 literals in `bristles.ts`).

---

**Total deviations:** 2 auto-fixed (2 Rule 1) + 1 pre-existing flake recorded
**Impact on plan:** the code/law change matches the plan exactly (3 lines in `bristles.ts`, 7 pins in `bristles.test.ts`); the only divergence from the plan's text is the probe re-baseline scope (`digestPaper` / `digestRelief` re-baselined too — measured, diagnosed, documented) and the skill-doc wording that reflects it.

## Issues Encountered

- **Pre-existing app test failures** (not caused by this quick, same baseline as nih): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`) and `src/lib/projectIoFailureDialog.test.ts` ×1 (`autoSave.ts reportLatchedIoFailure` count 1 vs expected 2). Not fixed (scope boundary).
- **Pre-existing `physicPaintBridge.test.ts` 20 s flake** under full-suite load (see Deviations #3) — passed in isolation and the third full run was clean.
- The single test-file exact-literal pins in `bristles.test.ts` were extended (new describe) without touching any existing assertion.

## Live UAT — FOUR rows APPROVED (artist live UAT 2026-12-23)

| # | Row | Status |
| --- | --- | --- |
| 1 | Single Medium strokes on white paper (Gouache, Acrylic, Impasto hard) → no dark ribbon inside the stroke, only subtle ±4 % fibre texture | APPROVED |
| 2 | Repaint over a stroke that showed bands → no band appears | APPROVED |
| 3 | Bristle-streak look overall unchanged (no flat plastic stroke) | APPROVED |
| 4 | Replay / re-render identical | APPROVED |

## Live UAT — artist APPROVED (2026-12-23)

_All 4 rows above: artist APPROVED live in the Studio on 2026-12-23._

- Narrowed bands accepted as shipped: dark 18 % `m = 0.94 + rng() * 0.05` (0.94–0.99), light 12 % `m = 1.02 + rng() * 0.04` (1.02–1.06) — no retune.
- Commits: `3b6dd8f56`, `31518f919`, `0c3419a48` (skill docs); docs `a5d716ffd`.

## Decisions Made

- Narrow ONLY the two coloured bands (dark 18 % 0.94–0.99, light 12 % 1.02–1.06); neutral 0.96–1.04, thresholds 0.18 / 0.3, ±4 % jitter and the 6 + 8 draw order untouched; doc comment updated.
- Geometry-neutrality pinned (identical tail stream across bands → identical geometry slots and draw counts; only slot 5 differs, first run only).
- Probe re-baseline: pigment digests + `digestPaper` + `digestRelief` + 181 row8 diagnostic leaves recorded; every row verdict and every reading outside row 8 identical; thresholds and bands never re-tuned to force a match.
- Skill docs record the measured truth (including the tiny colour-gated pickup drift).

## Stub scan / Threat flags

- Stub scan: no stubs introduced (no hardcoded empty values, placeholder text or unwired data sources).
- Threat flags: none — no new network endpoint, auth path, file-access pattern or schema change; the plan threat-model mitigations are implemented and pinned: T-261223-pep-01 (only the 2 literals + comment line change; thresholds/neutral/jitter/draw order pinned; source-literal pins), T-261223-pep-02 (geometry-neutrality pin + probe diff: every row verdict/reading outside row 8 identical, row12.pass true, row7 relief/cover/marker digests identical), T-261223-pep-03 (allowlist diff walker, old → new paint digests recorded, pickup drift recorded not chased), T-261223-pep-04 (skill docs in efx-paint-solid-bristle only; spike-findings untouched; Engine.ts historical comment left), T-261223-pep-SC (no new dependencies, no installs).

## Next Phase Readiness

- Live UAT: artist APPROVED all 4 rows on 2026-12-23 (see the "Live UAT — artist APPROVED" section).

## Self-Check: PASSED

- Created files exist: `.planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md`
- Commits exist and are ancestors of HEAD: `3b6dd8f56`, `31518f919`, `0c3419a48`
- Measured commits (ledger c2f7a1588..HEAD = 3), plan_head_after `0c3419a489331d1df4413422743114efeae018e4`
- Probe diff: 0 unexpected leaves; 3 pigment digests differ; row12.pass true; `EVIDENCE_OK`
