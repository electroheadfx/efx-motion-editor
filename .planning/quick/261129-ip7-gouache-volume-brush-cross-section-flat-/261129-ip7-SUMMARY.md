---
phase: 261129-ip7
plan: 01
status: complete
uat: failed
reverted: 0de78edf2
subsystem: studio-paint / probe
tags: [volume, bristle, cross-section, kubo-munk, edge-falloff-exponent, probe, medium-records, panel]

requires: []
provides:
  - "One brush-level volume profile P = 1 + volume·GAIN·(1 − u^e) shared by the gather film (K and S), the deposit S and the relief"
  - "Volume 0 byte-identical by branch (neutral gather program untouched; the extended one compiles only above 0)"
  - "The volume pair (0 / 50) in both medium records, the app bag (28 keys) and the acrylic panel rows (24 rows, P-A 15)"
  - "A twelve-bar volume probe driver with declared controls and measured readings"
affects: [studio-paint, edge-blur, feather-noise, medium-records, probe-medium-engine]

actuals:
  tokens: 39016
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Shared-body GLSL profile function in BOTH gather variants (the fiberLane precedent), uniform-gated at drive > 0"
    - "The ONE edgeFalloffExponent map (2^(2b−1), pow skipped at 0.5) reused as the volume depth law"
    - "Probe bars declared in the driver header; redefinitions recorded with measured justification, never fitted to a capture"

key-files:
  created:
    - packages/efx-watercolor/src/playground/volume.test.ts
    - packages/efx-watercolor/probe/medium-engine/volume.mjs
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/params.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/playground/mediums.test.ts
    - packages/efx-watercolor/src/playground/edgeBlur.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/mediumSelection.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts

key-decisions:
  - "Volume scales the film's K and S TOGETHER — never the cover: the K/S ratio keeps the hue (the fiber-lane law)"
  - "One shared volumeProfile feeds the three existing arms (gather cA/cB, deposit S, relief amount); no new composite, no schema beyond the two keys"
  - "Volume 0 and falloff-only stay byte-identical: the gate is volume > 0, so the neutral program is the pre-change source by construction"
  - "The shape bars are a film-space disjunction — 3 % of lift OR a 1e-5 absolute film floor — because the neutral↔extended codegen shift (4.5e-6) is far below the relative tolerance at the anchor kink"

requirements-completed: [261129-ip7]

coverage:
  - id: D1
    description: "Volume 0 (and falloff-only) renders byte-identically to the pre-change baseline on every capture surface"
    requirement: 261129-ip7
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/volume.test.ts; scattering.test.ts pins"
        status: pass
      - kind: other
        ref: "node packages/efx-watercolor/probe/medium-engine/volume.mjs --sweep 261129-ip7 (bar 1: 4 cells, 601 rows, vol-base digests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Core density: Volume 100 lifts the centre film ×2.0 and Volume 40 ×1.4, K and S by the SAME factor (no grey veil); the rim stays at 1"
    requirement: 261129-ip7
    verification:
      - kind: other
        ref: "volume.mjs bars 3 and 4 (v100 ×1.9952/×1.9954; v40 ×1.3979/×1.3985; rim 24 readings within 1 %)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Relief rides the same dome (rounded ridge) and Emboss never moves the film; the erode mirror removes centre-weighted"
    requirement: 261129-ip7
    verification:
      - kind: other
        ref: "volume.mjs bars 8 and 9 (centre relief ×1.9950; film 225 rows within 1 % of the two-pass control)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Cover/coverage/footprint untouched: volume 100 = volume 40 cover rows bitwise; overpaint composite keeps the density twin; Feather composition preserved"
    requirement: 261129-ip7
    verification:
      - kind: other
        ref: "volume.mjs bars 5 and 11 (PRIMARY bitwise 0 rows; over density 212 rows, 5 floor-held; feather sub-cell declared skipped)"
        status: pass
      - kind: manual_procedural
        ref: "live UAT row 4 (over blue under with Edge blur + Feather, no zebra/hue shift)"
        status: unknown
    human_judgment: true
    rationale: "The feather composition sub-cell is declared skipped (--feather is refused on bristle-line); the visual composition needs the artist's live row."
  - id: D5
    description: "A second identical pass keeps the film at the first pass's density (per-dab fixed point); relief printed, never pinned flat"
    requirement: 261129-ip7
    verification:
      - kind: other
        ref: "volume.mjs bar 10 (core 124 rows 0 beyond 1 %; linearity k 224 / s 208 rows 0 beyond 3 % against the volume-0 second pass x twin)"
        status: pass
    human_judgment: false
  - id: D6
    description: "live = committed = bake and run-to-run determinism hold at Volume > 0"
    requirement: 261129-ip7
    verification:
      - kind: other
        ref: "volume.mjs bars 7 and 12 (layer commit postFix ×1.9952/×1.9954; second run reproduces all digests and surfaces)"
        status: pass
      - kind: manual_procedural
        ref: "live UAT row 6 (Undo/Redo, leave/reopen show live = committed = bake)"
        status: unknown
    human_judgment: true
    rationale: "The probe proves committed surfaces; the live UI equality across reopen/bake is a human row."
  - id: D7
    description: "Both medium records, the app bag and the acrylic panel carry the volume pair; every count/order pin updated"
    requirement: 261129-ip7
    verification:
      - kind: unit
        ref: "mediums.test.ts, edgeBlur.test.ts, aquarelleParamVisibility.test.ts, AquarelleGlobalsPanel.test.ts, mediumSelection.test.ts, brushGroupMedium.test.ts"
        status: pass
    human_judgment: false
  - id: D8
    description: "The six live UAT rows on the Studio canvas"
    requirement: 261129-ip7
    verification: []
    human_judgment: true
    rationale: "Artist judgement on the rendered look at Volume 0/100, with Emboss, with Edge blur + Feather, second pass, Fibers and Undo/reopen."
---

# Quick 261129-ip7: Gouache volume — brush cross-section (flat ↔ rounded) Summary

**One brush-level volume profile — 1 + volume·GAIN·(1 − u^e) — shared by the gather film (K and S together), the deposit scattering and the relief, verified by a twelve-bar probe (12/12) and wired into both medium records, the app bag and the acrylic panel rows.**

## Live UAT outcome — FAILED (2026-11-29) — REVERTED

The artist tested the shipped build live and rejected the law in two readings:

1. **"The volume looks like a line in the middle, not very smooth."** The profile is built on `|across|`, which is a V with a cusp on the centre line: at falloff 50 the lift ramps linearly from the rim and creases at the centre, so the eye reads a central line instead of a rounded cross-section. The probe bars (per-row film ratios vs the JS twin) validated agreement with that V — none measured the perceived smoothness of the second derivative across the centre, so the crease could not fail a bar. A future attempt needs a cusp-free shape (a quadratic/cosine profile, or a profile smoothed across the centre line) and a probe metric that measures the centre crease (second difference across the centre row), not only per-row agreement.
2. **"With pickup it gives inversed color, very weird."** The volume factor is applied in the gather BEFORE the pickup smear; with Pickup > 0 the under's colour share arrives unscaled while the brush's own film (K and S) is scaled at the core. Research assumption A2 ("pickup dilutes the profile toward the under — accepted fibre-precedent behaviour") was exactly this interaction; it reads as an inverted colour in the core. A future attempt must either apply the profile after the smear (deposit-only) or scale the pickup reference consistently, and the UAT scene must run with Pickup on.

**Verdict:** the volume cross-section law is WITHDRAWN. Revert commit `0de78edf2` restores the code tree exactly to `6c66ab22a` (verified: `git diff 6c66ab22a -- packages app` empty). The quick keeps the full measured record, the probe driver and bars (recoverable from `eab562a9d`), and this failure analysis. The plumbing pattern (two canonical keys, the shared-body profile, the permutation gate, the four probe operands) is reusable if the shape and the pickup interaction are redesigned and re-probed with a crease metric and a pickup-on scene.

## Performance

- **Duration:** 72 min (first task commit to last; measured commit-to-commit)
- **Started:** 2026-11-29T14:33:53Z
- **Completed:** 2026-11-29T15:45:13Z
- **Tasks:** 3
- **Files modified:** 21 (2 created, 19 modified)
- **Commits:** 3 (measured: `git rev-list --count 6c66ab22a..9cdef0792`)

## Accomplishments

- The volume law: `u = clamp(|across| / BRISTLE_LAYER_EDGE, 0, 1)`, `e = 2^(2b−1)` (the ONE `edgeFalloffExponent` map, pow skipped at 0.5), `profile = 1 + volume·(1 − u^e)` — exactly 1 at the visual edge, 1 + GAIN at the centre with `BRISTLE_VOLUME_GAIN = 1`. ONE shared GLSL body (`volumeProfile`) in BOTH gather variants (the fiberLane precedent), consumed by the gather film (`g.cA / g.cB`), the deposit's S term and the relief `uAmount·a`.
- Volume 0 is byte-identical by branch: the neutral gather program is the pre-change source; the extended program compiles only at `volume > 0` or an active feather law.
- The pair `volume` / `volumeFalloff` (0 / 50) rides the canonical params, both medium records (22 keys), the app bag (28 keys), the per-stroke snapshot and the acrylic panel rows (24 rows, P-A 15) directly after the Edge-blur pair; Reset restores the pair through the record spread in one undo batch.
- A twelve-bar volume probe driver (`volume.mjs`) with declared controls: neutral identity against `/tmp/medium-engine/vol-base.json`, knob echo, core density, rim identity, cover isolation, the JS twin profile, the layer commit, the relief dome and erode mirror, second-pass film/linearity, over/feather composition and determinism.
- Measured probe operand plumbing: `--volume`, `--volume-falloff`, `--twice`, `--second-emboss` (usage, refusals, forwarding and both spread branches pinned in `harness.test.ts`; the exact-source call-shape pins at :1310/:2384/:2387/:2389 survive untouched).

## Task Commits

Each task was committed atomically:

1. **Task 1: Brush cross-section volume law (shared gather profile, three arms)** — `502814b5f` (feat)
2. **Task 2: Probe volume operands, cross-section readout, twelve-bar volume driver** — `eab562a9d` (feat)
3. **Task 3: Medium records, app bag and panel rows, every count/order pin** — `9cdef0792` (feat)

Plan ledger: `plan_head_before: 6c66ab22a7971a3f2c229ef7370ae356442d0c2b`, `plan_head_after: 9cdef07929119b350946464487602d22c1366fbe`, measured `commits: 3`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — `volumeProfile` GLSL body; uniform names; the extended-gather gate `featherLawActive() || volume > 0`.
- `packages/efx-watercolor/src/playground/shaders.ts` — the profile instantiated in both gather variants; applied to `g.cA/g.cB`; the deposit S term and the relief arm read the same profile.
- `packages/efx-watercolor/src/playground/Engine.ts` — `volume` / `volumeFalloff` in `Params`, defaults 0 / 0.5, `bindGather` uniforms (`uVolume`, `uVolumeFalloff`, clamped), `gatherProgram()` gate.
- `packages/efx-watercolor/src/playground/params.ts` — canonical keys, 0..100 `/100` mapping, NaN/Infinity guards.
- `packages/efx-watercolor/src/playground/params.test.ts`, `volume.test.ts` (new), `scattering.test.ts`, `relief.test.ts` — mapping pins, law pins, the `g.alpha` never-scaled pin, the shared-body pin.
- `packages/efx-watercolor/src/playground/mediums.ts` / `mediums.test.ts` — the pair in `MediumParamKey`, the derived watercolor record and the acrylic literal; the twenty-two-key contract.
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — record-count test name follows the 22-key record; edge-blur assertions identical.
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — volume operands (`--volume`, `--volume-falloff`), the `--twice` second-pass factory, `--second-emboss`, `scriptedRadiusPx` extraction, `volumeMetrics` / `volumeSurfaces`.
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — operand parsing/forwarding + usage.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — the Volume scene registration pins (+135 lines, 228 tests in the file).
- `packages/efx-watercolor/probe/medium-engine/volume.mjs` (new) — the twelve-bar driver; header carries every bar definition and redefinition with measured justification.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — interface fields, `AQUARELLE_GLOBAL_KEYS` (28), `DEFAULT_AQUARELLE_PARAMS`.
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — Volume / Volume falloff rows (24 rows, 23 canvas rows), acrylic only, after the Edge-blur pair.
- `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` — P_A (15), counts, row table, the Volume pair test (labels, adjacency, acrylic-only, no band/hidden/invert).
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — Reset expectations in record order, the 16 rendered acrylic labels, the live-write/restore assertions.
- `app/src/components/physic-paint/view/mediumSelection.test.ts` — 28 bag keys, sorted list.
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — 22 medium keys, the eighteen/thirteen record-only partitions, the 28-key bag message.

## Twelve bars — final definitions and measured readings

All readings below are from the final `node packages/efx-watercolor/probe/medium-engine/volume.mjs --sweep 261129-ip7` run (verdict `PASS: 21 cells rendered, twelve bars hold`).

1. **NEUTRAL** — Volume 0 at falloff 0 / 50 / 100 and the no-operand cell reproduce `/tmp/medium-engine/vol-base.json`: four PNG digests and all three surfaces' across profiles (601 rows each). **PASS 4/4 cells.** (The no-operand cell renders byte-identically even though its bag now carries the record pair 0 / 50.)
2. **KNOB ECHO** — 20 operand cells echo their requested pair; the no-operand cell carries the record pair exactly 0 / 50, never an override. **PASS.**
3. **CORE DENSITY** — v100 centre k ×1.9952 / s ×1.9954 (expected 2.0 ± 0.1); interior 208 rows, K-vs-S worst 0.070 % at o=105; excluded rows (control S < 1e-3): o=−106 (2.45e-4), −105 (5.44e-4), −104 (2.10e-4), −103 (5.09e-4), 106 (3.60e-5). v40 centre ×1.3979 / ×1.3985, worst 0.045 % at o=−8. **PASS ×2.**
4. **RIM IDENTITY** — |o| ≥ anchor: 24 nonzero readings within 1 % (worst k 0.274 % at o=−107, s 0.000 %); 752 zero-control readings stay zero. v40 worst k 0.211 %. **PASS ×2.**
5. **COVER ISOLATION** — PRIMARY: v100 vs v40 cover rows bitwise identical (0 rows differ, max |d| 0), support identical (225 rows above zero). SECONDARY: v100-f50 and v40 vs the neutral control at the declared 1e-5 permutation floor — 0 rows beyond, max |d| 6.0e-6. **PASS ×3.**
6. **PROFILE SHAPE** — per-row k AND s vs the JS twin at the exact |o + 0.5| coordinate, falloff 0 / 50 / 100; a reading passes when |ratio − twin| ≤ 3 % of (twin − 1) OR the absolute film |v100 − twin·v0| ≤ 1e-5 (the FINAL correction; full row set kept). f0: 210 rows, worst 25.910 % at o=−104 s, 2 readings held by the floor (o=−105 s |film| 3.52e-7, o=−104 s 8.23e-7). f50: 212 rows, worst 11.011 % at o=−104 s, 5 held (o=−106 k 4.47e-6, o=−106 s 2.36e-7, o=−105 s 7.64e-7, o=−104 s 6.94e-7). f100: 212 rows, worst 9.136 % at o=−106 s, 4 held (all |film| ≤ 8.10e-7). Diagnostics below the lift floor print residuals AND film deviations (largest: o=105 f0 k 1.17e-5). **PASS ×3.**
7. **LAYER COMMIT** — `--edge 50` at volume 100: postFix core k ×1.9952 / s ×1.9954 (expected 2.0 ± 0.1; radius 118.56 px, anchor 106.71 px). **PASS.**
8. **RELIEF DOME** — `--emboss 5` at volume 100 vs the emboss-5 volume-0 control: centre 0.323222 / 0.162019 = ×1.9950 (expected 2.0 ± 0.1); rim 8 nonzero readings within 2 % (worst 0.000 %); 380 zero-control rows stay zero. **PASS.**
9. **ERODE MIRROR** — `--emboss 5 --twice 1 --second-emboss −5`: centre removal delta 0.321382 vs rim max 0.000040 at o=108; film 225 rows within 1.0 % of the TWO-pass emboss-5 control (worst 0.000 %). Diagnostic against the one-pass cell: 80/225 beyond 1 %, worst 125 % at o=−125 (the one-pass cell never deposits the second pass, so the comparison is printed, not pinned). **PASS.**
10. **FILM IDEMPOTENCE** — `--twice 1` (same emboss) at volume 100: core (control cover ≥ 0.999) 124 rows, 0 beyond 1 % (worst 0.429 % at o=18); fringe PRINTED, never pinned (101 rows, 80 moved beyond 1 %, worst 125 % at o=−125); relief 0.000000 both passes, printed only. NEW linearity control (`--twice 1 --volume 0`, second pass × the row's profile twin): k 224 rows 0 beyond 3 % (worst 0.465 % at o=111), s 208 rows 0 beyond 3 % (worst 0.139 % at o=−103); below the 1e-4 delta floor printed (max 5.70e-5 k / 9.70e-5 s). **PASS ×3.**
11. **OVER / FEATHER** — `--over 1` density: 212 rows, worst 11.011 % at o=−104 s, 5 readings held by the film floor (identical to bar 6 f50 — same coordinate law); cover: PRIMARY bitwise (0 rows, max 0), SECONDARY vs neutral max 6.0e-6, v40 vs neutral max 6.0e-6, support equal. Feather sub-cell: **SKIPPED by declaration** — `--feather` is refused on bristle-line (`probe.ts:3483`) and not plumbed through `readLineOverrides`; the feather law is covered by `featherNoise.mjs` (green, below). The skip is printed with its rationale by the driver. **PASS (cover + density); SKIPPED (feather composition) as declared.**
12. **DETERMINISM** — a second run of the volume-100 gate reproduces the four digests, the three surfaces and the volume readout exactly. **PASS.**

## Checkpoint redefinitions (all declared, measured justifications)

Authorized at the first checkpoint for bars 3, 5, 6, 9, 10, 11, plus the final film-space floor for bars 6 and 11 — six redefinitions and one final correction. None relaxes a law bar; each measures the law against an honest control.

1. **(3) s==k interior check** applies only to rows whose volume-0 control S ≥ the declared 1e-3 readback floor; excluded rows print their control S (o=−106 2.45e-4, −105 5.44e-4, −104 2.10e-4, −103 5.09e-4, 106 3.60e-5). Justification: below the readback floor the ratio is quantisation, not the law; retained rows measure 0.070 % worst.
2. **(5) cover isolation**: PRIMARY is volume 100 vs volume 40 — bitwise identical cover rows over the same support (0 rows, max 0) — proving volume never touches the cover; SECONDARY is vs the neutral control at the declared neutral↔extended permutation floor 1e-5 (measured 6.0e-6, the codegen shift).
3. **(6) twin at the exact |o + 0.5| coordinate**, judged at 3 % of lift on rows with lift ≥ 0.01; the outermost rows' residuals are printed diagnostics (391 / 389 / 389 rows; largest film deviation 1.17e-5 at o=105 f0). Justification: the half-texel probe coordinate offset dominated the near-anchor rows.
4. **(6)/(11) FINAL CORRECTION — film-space disjunction (user-authorized):** a reading passes when EITHER |ratio − twin| ≤ 3 % of (twin − 1) OR |v100 − twin·v0| ≤ 1e-5 in film units, both the k and s arms, full row set. Measured justification: at o=−106 the lift is 1.128e-2, so 3 % is 3.39e-4 while the permutation codegen shift moves the film 4.5e-6 — the relative residual reads 5.39e-4 (4.8 % of lift) on a reading whose absolute error is ~75× below the relative budget. The o=−106 row passes (b) at 4.47e-6 (k) / 2.36e-7 (s); held readings are 2 / 5 / 4 at falloff 0 / 50 / 100 and 5 on the over cell; every other compared reading passes (a).
5. **(9) erode film clause** compares against a TWO-pass emboss-5 control (`--emboss 5 --twice 1 --second-emboss −5` vs `--emboss 5 --twice 1`): 0/225 rows beyond 1 %; the one-pass comparison is printed as a diagnostic (80/225 beyond, worst 125 % at o=−125) because one pass never deposits the second layer.
6. **(10) strict film equality** is confined to the saturated core (control cover ≥ 0.999) — 124 rows, 0 beyond 1 % (worst 0.429 % at o=18); the fringe delta is printed, never pinned; relief is printed, never pinned flat. NEW linearity control: the volume-100 second pass equals the volume-0 second pass × the row's profile twin within 3 % on rows above the declared 1e-4 delta floor.
7. **(11) over sub-cell** keeps the density twin at the exact |o + 0.5| coordinate (3 % of lift, lift ≥ 0.01) and the cover rows use the bar-5 formulation; the feather sub-cell is DECLARED SKIPPED with its exact rationale printed (`--feather` refused on bristle-line at `probe.ts:3483`, not plumbed; feather law covered by `featherNoise.mjs`, green).

## Gates — every result

| Gate | Result |
| --- | --- |
| Volume driver (`volume.mjs --sweep 261129-ip7`) | **PASS — 21 cells, 12/12 bars** (bar 11 feather sub-cell SKIPPED by declaration with printed rationale) |
| featherNoise driver (`--sweep 261129-ip7-fn`) | **PASS — 10 cells, six bars** (re-run after Task 3) |
| edgeBlur driver (`--sweep 261129-ip7-eb`) | **PASS — 35 combinations, nine bars** (bar h thin core film `75eda4d6` byte-identical, display 0 LSB; bar i foot −4.39 px vs −7.10 px, gain 2.71; re-run after Task 3) |
| Package suite (`pnpm --dir packages/efx-watercolor exec vitest run`) | **46 files, 1244 passed, 8 skipped** (harness.test.ts 228 tests included) |
| App suite (`pnpm --dir app exec vitest run`) | **467 passed, 2 skipped files; 9919 passed, 1 failed, 1 skipped, 96 todo** — the one failure is the PRE-EXISTING lift-erase source pin (see Deferred items), unrelated to this quick |
| App typecheck (`pnpm --dir app exec tsc --noEmit`) | **clean (exit 0)** |
| Package check (`pnpm --dir packages/efx-watercolor run check`) | **clean (exit 0)** |
| Package build (`pnpm --dir packages/efx-watercolor build`) | **success** — required because the app resolves the package's gitignored `dist/` |

## Decisions Made

- **K and S scale together; the cover never does.** The lane law from Fibers applies verbatim: scaling the film's absorbance and scattering keeps K/S (the hue) and thins the paint; scaling the cover would turn Volume into a transparency control.
- **One shared body, both variants.** `volumeProfile` lives in a shared GLSL snippet instantiated in the neutral AND extended gathers; the neutral program still compiles when no law is active, so Volume 0 is byte-identical by construction (proved by bar 1's four digest comparisons).
- **Falloff is depth, never strength.** `volumeFalloff` rides the ONE `edgeFalloffExponent` map — 0 a tight centre-heavy dome, 50 linear, 100 a broad plateau — and is inert at volume 0 (not a gate input).
- **The probe is the arbiter.** Twelve declared bars with controls; redefinitions recorded in the driver header with measured justification; no bar rewritten to fit a capture.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Bar (2)'s no-operand clause contradicted the Task 3 record**
- **Found during:** Task 3 (volume driver re-run, after the medium records gained the pair)
- **Issue:** `bristleLineParams` spreads `acrylic.params`; with Task 3 adding `volume: 0 / volumeFalloff: 50` to the record, the no-operand capture now echoes the keys, so the old clause ("writes NO volume key") was unsatisfiable by the declared schema. Exact reading: `bar (2) FAIL — the no-operand capture echoes volume keys (0 / 50)`.
- **Fix:** the provenance clause is now "the omitted operand writes no OVERRIDE": the no-operand cell must echo exactly the record pair 0 / 50 (never a requested pair), while every operand-rendered cell still must echo its operand. Header, validator and pass line updated with the measured justification. No law bar changed; bar 1 still proves the pair is render-inert (byte-identical).
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/volume.mjs`
- **Verification:** full driver re-run — 12/12 bars PASS, 21 cells, `bar (2) knob echo: PASS — 20 volume cells echo their pair; the no-operand capture carries the record pair 0 / 50 (no override)`.
- **Committed in:** `9cdef0792` (Task 3 commit)

**2. [Arithmetic correction] brushGroupMedium count comments for the Pen partition**
- **Found during:** Task 3 (count/order pin updates)
- **Issue:** the plan's instruction mapped "NINE of the twenty" → "eleven of the twenty-two" and "nine of the twenty" → "eleven". The truthful arithmetic: the Pen bag names NINE of the twenty-two medium keys (unchanged), so the record-only remainder is THIRTEEN (22 − 9), not eleven; the pre-change comment was already stale (nine of twenty).
- **Fix:** writes the truthful counts — "NINE of the twenty-two" and "thirteen of the twenty-two" — which is exactly the plan's own rule that "the helper arithmetic follows MEDIUM_KEYS" (`PEN_RECORD_ONLY_KEYS` is a filter over the 22-key list).
- **Files modified:** `app/src/components/physic-paint/view/brushGroupMedium.test.ts`
- **Verification:** the partition helpers iterate the computed key lists; the file passes (16 tests) and the bag assertion pins all 28 keys.
- **Committed in:** `9cdef0792` (Task 3 commit)

**3. [Rule 2 - Missing critical coverage] Panel Reset test now writes and asserts the volume pair**
- **Found during:** Task 3 (Reset pins)
- **Issue:** the Reset test wrote every record key before clicking Reset; leaving the pair out would have let a Reset regression on the new keys go unobserved (the JSON batch equality still covered it, but the per-key assertions carrying the diagnostic messages did not).
- **Fix:** added `setAquarelleParam('volume', 55) / ('volumeFalloff', 5)` and the two restore assertions in record order.
- **Files modified:** `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`
- **Verification:** file passes (44 tests), including the order-sensitive JSON batch equality.
- **Committed in:** `9cdef0792` (Task 3 commit)

---

**Total deviations:** 3 auto-fixed (1 bug — driver/schema consistency, 1 arithmetic correction, 1 missing critical coverage).
**Impact on plan:** none on the law or its measurements; the schema-echo redefinition is the declared Task 3 consequence, and the count correction makes the comments truthful to the keys they describe.

## Issues Encountered

- **The app suite resolves the package's built `dist/`, not its sources.** After Task 3 changed the medium records, the first full app run failed 11 tests across 3 files because the gitignored `dist/` was stale (`mediumById('acrylic').params.volume` undefined). Rebuilt the package (`pnpm --dir packages/efx-watercolor build`) and re-ran: every Task 3 file green; the only remaining failure is the pre-existing lift pin (below). The plan's battery does not list a build step; the rebuild is an environment step, not a code change.
- **One pre-existing failure in the app suite** — `aquarelleLiftEraseContract.test.ts:118` expects `onStrokeEnd(tool)` while the source has carried `onStrokeEnd(tool, smoothRelief)` since commit `1bf43b285`; present at HEAD, unrelated to this quick. Logged in `deferred-items.md`; not fixed (scope boundary).
- **One flake** — `physicPaintBridge.test.ts` "63-05 brush-tip realm channels" failed once under full-suite load (15.3 s) and passed in isolation and on the second full run. Logged in `deferred-items.md`.

## User Setup Required

None — no external service configuration required.

## Live UAT rows (artist, Studio canvas, bristle brush, Medium panel · Paint & reservoir) — FAILED 2026-11-29

1. Volume 0 on a normal stroke — visually identical to the committed build.
2. Volume 100 — the stroke core is visibly denser; on a light glaze over paper the hue is preserved (no grey veil).
3. Volume 100 + Emboss 5 — the ridge reads rounded (centre thicker), not a flat slab; a negative Emboss carves centre-weighted.
4. Volume 100 over the blue under with Edge blur and Feather on — no transparency, no zebra band, no hue shift; the mark keeps its footprint.
5. A second identical stroke at Volume 100 keeps the same dome and does not deepen the colour.
6. Fibers on — the fiber lanes ride the denser core; Undo/Redo, leave/reopen show live = committed = bake.

**Outcome:** the artist reported the core reading as a central line (not a smooth dome) and, with Pickup on, an inverted colour. The law was reverted the same day (`0de78edf2`); the rows are kept as the specification for a future cusp-free redesign with a pickup-on scene.

## Next Phase Readiness

- The law, the probe and the plumbing are in place; the panel exposes Volume and Volume falloff for the acrylic (Medium) context only, and the watercolor context is unchanged.
- The six live UAT rows above are the remaining gate before the artist signs the cross-section off.
- Deferred items (pre-existing lift pin, bridge flake) are recorded in `deferred-items.md`; neither blocks this quick.

---

_Phase: 261129-ip7_
_Completed: 2026-11-29_

## Self-Check: PASSED

- `261129-ip7-SUMMARY.md` exists at the phase directory.
- Commit `502814b5f` (Task 1) is an ancestor of HEAD.
- Commit `eab562a9d` (Task 2) is an ancestor of HEAD.
- Commit `9cdef0792` (Task 3) is an ancestor of HEAD.
- Revert `0de78edf2` restores the code tree to `6c66ab22a` (`git diff 6c66ab22a -- packages app` empty); the docs are retained.
