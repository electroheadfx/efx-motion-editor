---
phase: 261128-r9p
plan: 01
status: complete
subsystem: engine
tags: [edge-blur, acrylic, stroke-layer, mass-conservation, probe-gate, measurement, film-identity]

requires:
  - quick: 261128-pfd
    provides: "the pair-symmetric mass-conserving gather, the relief-smoothing flag chain and the source-pin probe patterns"
provides:
  - "The acrylic-only Edge blur / Edge blur falloff pair in the Medium panel (Paint & reservoir, under Opacity), persisted on the Medium record (0 / 50)"
  - "One STROKE_LAYER_BLUR snippet across the live display and the three merge passes (D-02), D-05 product-form committed contributions, the OR layer gate, the blur-expanded commit rect with undo protection"
  - "The edge-blur probe scene, the --edge-blur single-capture relation and the seven-bar edgeBlur.mjs sweep driver"
  - "The M-02 film-identity instrument: coreFilmDigest / coreFilmCount / coreDisplayBytesB64 over the exact-zero rim-mask region R"
affects: [medium-engine, studio-paint-edge, probe-harness]

actuals:
  tokens: 48821
  tasks: 3
  commits: 4
plan_head_before: 0c31abcadc38ec44c5d4d11881361afe0af64351
plan_head_after: d5d6fe127bf043e036a79be19dbab74da10eb67e

tech-stack:
  added: []
  patterns:
    - "One GLSL snippet instantiated per consumer through sampler parameters (slbMask/slbPair/slbCover/slbProduct), so the merge programs and displaySource(true) share the law while displaySource(false) stays blur-free"
    - "D-05 committed-contribution law: every channel the merge commits THROUGH the blurred cover is blur(a0·channel0) — the blurred PRODUCT of the RAW weight and the RAW channel — never a product of two blurred factors; mass conservation by pair symmetry"
    - "M-02 identity surface: the FILM over R is the bar (the surface the law owns); the committed DISPLAY RGBA8 is a reading with a hard 1-LSB ceiling"
    - "Region-only capture spec (--core-radius / --core-reach / --core-margin): selects R on both captures of a comparison and changes no rendered byte"

key-files:
  created:
    - packages/efx-watercolor/src/playground/edgeBlur.test.ts
    - packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts

key-decisions:
  - "D-05 (artist, after the Task 3 measurement checkpoint): every committed contribution is blur(a0·channel0); the blurred cover aEff = blur(a0) remains the ONLY weight; the merge writes film_out = (1 − aEff)·film_S + blur(a0·channel0) directly, never dividing by aEff. Reason, measured: the per-factor gather eroded the stroke −9.9 % at blur 100 with only ~12 % reappearing as spill — a contradiction of D-04 the artist fixed in the law, never by relaxing a bar."
  - "M-01 instrument (artist-approved): bar (c)'s 0.05-darkness FOOT is the bar and the 0.05→0.95 interval is a READING (a soft base edge narrows the interval while its foot widens); bar (d)'s deep-tail sum over inward offsets d ≥ 30 is the bar and the ≥ 1-byte crossing depth is a READING (it saturates at the base edge's own width)."
  - "M-02 identity surface (artist-approved after the final sweep): the committed FILM over R — a, b, cover, relief read through the existing doc-field reader — is bar (g)'s byte-identity surface; the committed DISPLAY RGBA8 over R is a ≤ 1 LSB hard-ceiling READING. Reason, measured: the film digest is bit-identical at ALL 35 combinations while the display's shipped 5-tap uFilmBlur polish (0.35) and the emboss gradient read film one texel OUTSIDE R, where the gather legitimately differs — 1 LSB on 1–46 texels, RGB only, alpha never."
  - "No in-band retune: EDGE_BLUR_RADIUS_MAX = 24 (band 16..32) and EDGE_BLUR_REACH_MAX = 40 (band 32..64) shipped exactly as planned; every bar passed verbatim, so the retune space was never used."
  - "Scene calibration: dry 0 (a dry-70 scene caps the raw cover at uCoverTarget·g.alpha = 0.9575, the rim mask can never reach exact zero and R comes out empty), stroke size 300, edgeFade 60, sheet 512 (384 is the arithmetic minimum for the reference combination; 512 shipped)."
  - "The M-01 fallback stayed dormant: the reference combination (blur 100 / falloff 50) reports a non-empty R of 5 texels, so the exact-zero surface — not the 1e−3-margin tolerance — carries bar (g)."

requirements-completed: [261128-r9p]

coverage:
  - id: D1
    description: "The acrylic-only Edge blur / Edge blur falloff pair: canonical globals with the /100 mapping and 0 / 50 defaults, twenty medium keys, two paint rows under Opacity, persisted record values, Reset literals"
    requirement: "261128-r9p"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/params.test.ts; mediums.test.ts; app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts; AquarelleGlobalsPanel.test.ts; mediumSelection.test.ts; brushGroupMedium.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The shared STROKE_LAYER_BLUR law: four consumers, displaySource(false) blur-free, D-05 product form, OR layer gate, expanded commit rect with pre-merge undo protection, one-undo spirit"
    requirement: "261128-r9p"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/edgeBlur.test.ts; coverageLifecycle.test.ts; relief.test.ts; shaders.test.ts; harness.test.ts"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261128-r9p (seven bars PASS)"
        status: pass
    human_judgment: true
    rationale: "The look judgement — softened silhouette without a halo, falloff read as depth, live=committed without a pop, undo of the spill — is the artist's live UAT; the bars constrain the bytes, not the reading."
  - id: D3
    description: "The edge-blur probe scene, the --edge-blur single-capture relation and the M-02 film-identity instrument (coreFilmDigest, coreFilmCount, coreDisplayBytesB64)"
    requirement: "261128-r9p"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts (219 tests)"
        status: pass
      - kind: integration
        ref: "edgeBlur.mjs --sweep 261128-r9p; compare.mjs 261128-r9p-b100-f50 --edge-blur; compare.mjs 261128-r9p-c0-0 --edge-blur"
        status: pass
    human_judgment: false
  - id: D4
    description: "Watercolor untouched: the watercolor-50 baseline reproduces field for field (D-01)"
    requirement: "261128-r9p"
    verification:
      - kind: integration
        ref: "run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 + compare.mjs watercolor-50 (0 differing; 5 pre-existing missing census fields)"
        status: pass
    human_judgment: false
---

# Quick 261128-r9p: Edge blur + Edge blur falloff (acrylic)

**The acrylic Edge blur / Edge blur falloff pair ships mass-conserving by law: one STROKE_LAYER_BLUR snippet across the live and committed paths, a 35-combination seven-bar sweep all green, and the committed film bit-identical at every combination.**

The artist's request: a blur-based edge softening with a falloff control as a new Medium parameter — the rim of acrylic marks softens and spills a few pixels, while the interior coverage and colour never move and watercolor renders byte-identically.

## The shipped law

- One snippet `STROKE_LAYER_BLUR` in `packages/efx-watercolor/src/playground/shaders.ts`, instantiated through sampler parameters by exactly four consumers — `strokeLayerMergeFS`, `strokeLayerCoverFS`, `strokeLayerReliefFS` and `displaySource(true)`. `displaySource(false)` (export/bake) contains no reference.
- Helpers: `slbMask` (rim mask from the 9-tap cover mean at the reach radius: `clamp(2·(1 − mean/9), 0, 1)`; zero only when all 9 covers are exactly 1.0), `slbPair` = 0.5·(mC + mT), `slbCover` (the blurred cover — the only weight), `slbProduct` (the blurred product of RAW cover × RAW channel, vec4).
- D-05: committed contributions are `blur(a0·channel0)`; the merge writes `film_out = (1 − aEff)·film_S + blur(a0·channel0)` directly (never a division by aEff); `relief_out = relief_S + blur(a0·relief0)`. At `uBlurOn = 0` every helper returns its raw product, so Edge blur 0 is inert by branch.
- The layer opens on `edgeFade > 0 || edgeBlur > 0` (the pair 0/0 never opens it); `commitLayer` grows the rect by `ceil(layerBlurRadius()) + 1`, clamps to the sheet, and calls `touch(expanded, false)` BEFORE `mergeStrokeLayer(expanded)`, so one undo covers the spill with the fluid sim asleep.

## Performance

- **Duration:** 1h 26m commit-to-commit (2026-11-28T20:47:57 → 22:13:30 +01:00), two executor passes
- **Tasks:** 3
- **Files:** 21 source/test files changed (19 modified, 2 created), +2892/−88
- **Estimate vs actual:** 95,000 estimated tokens vs 48,821 actual (chars/4 over the realized diff); 4 commits from `plan_head_before`

## Task Commits

1. **Task 1: Data layer — two canonical globals, two medium keys, two acrylic-only rows** — `d94144e78` (feat)
2. **Task 2: Engine law — the shared stroke-layer blur, live and committed** — `d018ea73a` (feat)
3. **Task 2 fix: mass-conserving contribution blur (D-05), the artist's law revision after the measurement checkpoint** — `8c99b7c9b` (fix)
4. **Task 3: The seven-bar edge-blur sweep and the M-02 film-identity instrument** — `d5d6fe127` (feat)

## The D-05 law revision (artist decision, 2026-11-28)

The first cut blurred the cover and the film as SEPARATE factors and committed their product. The product of two blurred fields loses the covariance each factor conserved: the stroke's absorbance eroded −9.9 % at blur 100, and only ~12 % of the loss reappeared as outward spill — a direct contradiction of D-04 ("redistributes, never erodes"), which the artist chose to fix in the law rather than relax the bars.

Shipped instead: the blurred cover `aEff = blur(a0)` remains the ONLY weight (sheet attenuation, cover union, relief weight), while every channel the merge commits THROUGH that weight — ink absorbance A and B, scattering S, relief — is `blur(a0 · channel0)`, the blurred PRODUCT of the RAW weight and the RAW channel, taken by the same pair-symmetric gather and written directly (never divided by aEff, which is 0 outside the blurred cover). A normalized symmetric kernel on a single nonnegative field conserves its mass exactly and never raises its peak, so D-04 holds by construction. The seven sweep bars stayed VERBATIM.

## Instrument amendments

**M-01 (bar c/d reading-vs-bar split).** Bar (c)'s bar is the 0.05-darkness crossing of the inward profile (the FOOT), non-decreasing with amount and ≥ 2 texels beyond the blur-0 foot at blur ≥ 40, plus a strictly positive and non-decreasing spillBeyondRaw; the 0.05→0.95 peak-share interval is reported as a READING. Reason, measured: a soft base edge narrows the interval while its foot widens — the first instrument hid the real signal. Bar (d)'s bar is the deep-tail magnitude Σ|Δ| over inward offsets d ≥ 30 at blur 40, non-decreasing across the falloff sweep; the ≥ 1-byte crossing depth is a READING (it saturates at the base edge's own width, which is not the falloff's fault). The M-01 fallback (1 − 1e−3-margin region, display ceiling only) stayed dormant.

**M-02 (identity surface, artist-approved after the final sweep).** Bar (g)'s byte identity is measured on the committed FILM over R — the merge's own output (a, b, cover, relief per texel through the existing doc-field reader), which the law controls. The committed DISPLAY RGBA8 over R is a READING with a hard ceiling of 1 LSB; any texel above 1 LSB is a FAIL. Reason, measured: the film digest is bit-identical at ALL 35 combinations, while the display's shipped 5-tap `uFilmBlur` polish (0.35) and the emboss gradient read film one texel OUTSIDE R — where the gather legitimately differs — so a display byte at R moves by exactly 1 LSB on a handful of texels (1–46 per failing combination; RGB only, alpha never). A zero-mask law cannot pierce a spatial display filter; the bar measures the surface the law owns.

Implementation: `probe.ts` emits `coreFilmDigest` (FNV-1a over the a/b/cover/relief half-float bytes of every R texel, scan order), `coreFilmCount` (an integrity witness: must equal `coreRegionCount`), and `coreDisplayBytesB64` (the RGBA8 bytes in the digest's own scan order); the driver computes the max absolute byte delta between each combination's display bytes and its blur-0 comparison capture over the SAME R (each comparison renders its own blur-0 capture through the identical region-only spec — never the reference capture's region). The region spec (`--core-radius` / `--core-reach`, `--core-margin`) is unchanged and selects R without changing a rendered byte.

## Scene calibration finding

The `edge-blur` scene is a single band stroke with edgeFade FIXED at 60 (the layer is open at blur 0, so every baseline is a layer-path capture), stroke size 300, sheet 512. The first calibration attempt used dry 70; it failed because a dry value caps the raw cover at `uCoverTarget · g.alpha = 0.9575`, the rim mask `clamp(2·(1 − mean/9), 0, 1)` can then never reach exact zero, and the core-identity region R comes out EMPTY — the bar could never be non-vacuous. The scene therefore ships dry 0. 384 px is the arithmetic minimum sheet for the reference combination (blur 100 → radius 24 + falloff 50 → reach 20, plus the ±32/64-texel profile spans); 512 shipped for margin.

## Probe readings (sweep 261128-r9p, 35 combinations)

Gate names `261128-r9p-b{blur}-f{falloff}`; comparison captures `261128-r9p-c{blur}-{falloff}` (blur 0, same region spec). Log: `/tmp/r9p-sweep-m02.log`.

| blur | falloff | radius px | reach px | mass | footprintArea | foot px | spillBeyondRaw | R texels | film digest | display max LSB |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0.00 | 0.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 55568 | 1243e1f2 | 0 |
| 10 | 0 | 2.40 | 0.00 | 760568.9741 | 80186 | −18.97 | 632.00 | 13509 | 6122a398 | 1 |
| 25 | 0 | 6.00 | 0.00 | 761873.4336 | 83479 | −17.65 | 928.54 | 12447 | 6bdfc373 | 1 |
| 40 | 0 | 9.60 | 0.00 | 760220.1537 | 85365 | −15.53 | 1076.38 | 11475 | da905aa9 | 1 |
| 60 | 0 | 14.40 | 0.00 | 761300.2821 | 88796 | −13.90 | 1394.24 | 10674 | a4fbf5b4 | 1 |
| 80 | 0 | 19.20 | 0.00 | 760139.7505 | 92329 | −11.38 | 1670.08 | 9576 | cad1317c | 1 |
| 100 | 0 | 24.00 | 0.00 | 761694.7906 | 96973 | −8.55 | 2045.41 | 8465 | b7e53395 | 1 |
| 0 | 25 | 0.00 | 10.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 20843 | 93acca3f | 0 |
| 10 | 25 | 2.40 | 10.00 | 756960.5640 | 81213 | −19.07 | 828.53 | 9 | 9e39f583 | 0 |
| 25 | 25 | 6.00 | 10.00 | 760149.6664 | 84973 | −16.43 | 1307.50 | 12 | 3342f384 | 0 |
| 40 | 25 | 9.60 | 10.00 | 756246.7886 | 87498 | −15.08 | 1532.09 | 135 | ee9cec9c | 1 |
| 60 | 25 | 14.40 | 10.00 | 758663.0447 | 91127 | −13.20 | 1974.42 | 43 | 00ef9781 | 0 |
| 80 | 25 | 19.20 | 10.00 | 756410.0661 | 95025 | −10.13 | 2314.75 | 70 | ebab61de | 0 |
| 100 | 25 | 24.00 | 10.00 | 759724.8661 | 99930 | −6.78 | 2790.60 | 15 | 788252cf | 0 |
| 0 | 50 | 0.00 | 20.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 16734 | 1773c5b1 | 0 |
| 10 | 50 | 2.40 | 20.00 | 756642.0760 | 81212 | −19.08 | 850.49 | 7 | 130f99f4 | 0 |
| 25 | 50 | 6.00 | 20.00 | 759980.9880 | 84978 | −16.47 | 1346.62 | 6 | 11efb427 | 0 |
| 40 | 50 | 9.60 | 20.00 | 755788.2981 | 87480 | −15.14 | 1584.54 | 8 | f108c6bc | 0 |
| 60 | 50 | 14.40 | 20.00 | 758256.8515 | 91110 | −13.22 | 2092.76 | 10 | 79dd6b33 | 0 |
| 80 | 50 | 19.20 | 20.00 | 755790.8013 | 95031 | −10.03 | 2512.69 | 18 | e1340fc9 | 0 |
| 100 | 50 | 24.00 | 20.00 | 759411.3025 | 99944 | −6.40 | 3055.22 | 5 | 4271fac6 | 0 |
| 0 | 75 | 0.00 | 30.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 12815 | e9258de5 | 0 |
| 10 | 75 | 2.40 | 30.00 | 756488.1567 | 81223 | −19.07 | 861.36 | 7 | 05cd4d73 | 0 |
| 25 | 75 | 6.00 | 30.00 | 759893.0463 | 84971 | −16.41 | 1367.82 | 6 | 030c0529 | 0 |
| 40 | 75 | 9.60 | 30.00 | 755570.6406 | 87467 | −15.05 | 1616.72 | 2 | 10433bc4 | 0 |
| 60 | 75 | 14.40 | 30.00 | 758050.8828 | 91102 | −13.13 | 2144.27 | 5 | c1c1b41c | 0 |
| 80 | 75 | 19.20 | 30.00 | 755642.8396 | 95028 | −10.03 | 2594.26 | 3 | dfbd8452 | 0 |
| 100 | 75 | 24.00 | 30.00 | 759269.5418 | 99948 | −6.34 | 3196.69 | 0 | n/a | n/a |
| 0 | 100 | 0.00 | 40.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 9216 | 97991ece | 0 |
| 10 | 100 | 2.40 | 40.00 | 756414.7197 | 81215 | −19.08 | 864.87 | 4 | 2bc6212a | 0 |
| 25 | 100 | 6.00 | 40.00 | 759855.4234 | 84975 | −16.42 | 1375.28 | 0 | n/a | n/a |
| 40 | 100 | 9.60 | 40.00 | 755463.8092 | 87470 | −15.04 | 1630.07 | 1 | 5a281f83 | 0 |
| 60 | 100 | 14.40 | 40.00 | 757957.4531 | 91096 | −13.13 | 2169.72 | 1 | 74a390ca | 0 |
| 80 | 100 | 19.20 | 40.00 | 755457.3209 | 95029 | −9.96 | 2636.52 | 1 | 0417d8c3 | 0 |
| 100 | 100 | 24.00 | 40.00 | 759200.0349 | 99955 | −6.19 | 3263.24 | 0 | n/a | n/a |

Readings, never bars:

- 0.05→0.95 peak-share interval (texels), per falloff across the amount sweep:
  - f0: b0 30.2, b10 29.9, b25 30.1, b40 30.6, b60 33.4, b80 37.0, b100 41.7
  - f25: b0 30.2, b10 28.5, b25 29.8, b40 29.8, b60 33.8, b80 38.3, b100 43.7
  - f50: b0 30.2, b10 28.4, b25 29.7, b40 30.3, b60 34.5, b80 40.2, b100 47.4
  - f75: b0 30.2, b10 28.5, b25 29.8, b40 30.5, b60 35.1, b80 40.7, b100 48.2
  - f100: b0 30.2, b10 28.4, b25 29.7, b40 30.6, b60 35.3, b80 41.2, b100 48.7
- ≥ 1-byte crossing depth at blur 40 (texels): f0 44, f25 44, f50 46, f75 46, f100 46.
- Display max LSB is 1 at exactly seven combinations — 10-0, 25-0, 40-0, 60-0, 80-0, 100-0 and 40-25 — and 0 at every other non-empty combination. The 3 empty-R combinations (25-100, 100-75, 100-100) are recorded n/a: absent, never a pass and never a fail.
- At blur 0 the film and display digests differ across falloff values although the rendering is identical (uBlurOn = 0) — R itself is a different texel set per falloff by construction.

## Bar results (all seven PASS, verbatim)

- **(a) neutral PASS** — the post-change `edge-layer --edge 60` capture reproduces `261128-r9p-pre` field for field: 0 differing, 0 missing on all four digests, byteLength and dimensions (one pre-existing edge-layer scene invariant remains, see Gates). **Structural PASS** — `edge-layer --edge 0` allocates no layer and merges 0 times.
- **(b) knob echo PASS** — 35 combination captures carry their operands; the absent-operand capture writes no key.
- **(c) edge softening PASS** — the 0.05-darkness foot (px outward from the raw edge row), per falloff across the amount sweep:
  - f0: b0 −19.10, b10 −18.97, b25 −17.65, b40 −15.53, b60 −13.90, b80 −11.38, b100 −8.55
  - f25: b0 −19.10, b10 −19.07, b25 −16.43, b40 −15.08, b60 −13.20, b80 −10.13, b100 −6.78
  - f50: b0 −19.10, b10 −19.08, b25 −16.47, b40 −15.14, b60 −13.22, b80 −10.03, b100 −6.40
  - f75: b0 −19.10, b10 −19.07, b25 −16.41, b40 −15.05, b60 −13.13, b80 −10.03, b100 −6.34
  - f100: b0 −19.10, b10 −19.08, b25 −16.42, b40 −15.04, b60 −13.13, b80 −9.96, b100 −6.19
  - Spill is strictly positive at every blur > 0 and non-decreasing across the amount sweep.
- **(d) reach depth PASS** — blur 40 deep tail (Σ|Δ| over d ≥ 30): f0 50.96 < f25 78.14 < f50 86.09 < f75 92.75 < f100 92.82.
- **(e) mass PASS** — worst |delta mass| 0.96 % across the 35 combinations (tolerance 5 %).
- **(f) footprint PASS** — footprintArea non-decreasing across the amount sweep; the outward profile is zero past radius + 2 texels.
- **(g) core identity PASS (M-02)** — 32 non-empty R combinations: the FILM is byte-identical at every one (the bar); display max 1 LSB (ceiling 1); 3 recorded n/a (empty R). Reference blur 100 / falloff 50: 5 texels, film @ `4271fac6`, display @ `224db4a3`.

## Gate results (final tree)

- **Sweep** — `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261128-r9p`: `bars: (a) PASS | (b) PASS | (c) PASS | (d) PASS | (e) PASS | (f) PASS | (g) PASS` — 35 combinations rendered, seven bars hold.
- **Neutral pair** — `compare.mjs 261128-r9p-post --other 261128-r9p-pre`: 0 differing, 0 missing. The command's own RESULT is FAIL on the single pre-existing edge-layer scene invariant (the unreadable mid stations the tracer was built to close — both captures carry it identically); the field criterion is green and bar (a) parses it. Not a regression; documented in `deferred-items.md`.
- **Structural** — `run.mjs --gate 261128-r9p-structural --scenario edge-layer --edge 0` + `compare.mjs 261128-r9p-structural --edge-structural`: PASS — no layer allocated, 0 merges.
- **watercolor-50 (D-01)** — `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50`: 0 differing fields; 5 MISSING capture-only census fields (`opaqueExportMinAlpha`, `opaqueExportMinAlphaSurface`, `visibleAlphaMaxDelta`, `visibleAlphaSamples`, `visibleAlphaWorstAt`). Pre-existing baseline staleness: the baseline was captured at `da6ddeae` (64-17) before 64-31 added those fields to every capture, and the baseline's own note forbids regenerating it to pass a gate. No committed baseline was edited; deferred-items.md #2.
- **Package suite** — `pnpm --dir packages/efx-watercolor exec vitest run`: 45 files, 1218 passed, 8 skipped, 0 failed (re-run on the final committed tree; harness.test.ts carries 219 tests including the M-02 pins).
- **Package check** — `pnpm --dir packages/efx-watercolor run check`: exit 0.
- **App typecheck** — `pnpm --dir app exec tsc --noEmit`: exit 0.
- **App suite** — `pnpm --dir app exec vitest run`: 9918 passed, 1 failed, 1 skipped, 96 todo. The single failure is pre-existing and unrelated: `aquarelleLiftEraseContract.test.ts` pins `expect(layer).toContain('onStrokeEnd(tool)')` while quick 261128-pfd's commit `1bf43b285` shipped `onStrokeEnd(tool, smoothRelief)`. This quick's commits touch no app paint source (params/mediums/Engine/shaders/tests and the probe harness only). Out of scope per the scope boundary → `deferred-items.md` #1, with the deliberate-pin-update follow-up named.
- **Single-capture spot checks** — `compare.mjs 261128-r9p-b100-f50 --edge-blur`: PASS (`core 5 texels | film @ 4271fac6 | display @ 224db4a3`); `compare.mjs 261128-r9p-c0-0 --edge-blur`: PASS (`core 55568 texels | film @ 1243e1f2 | display @ 08b8c606`).

## Pin-update ledger (every changed pin family, updated deliberately — none weakened)

Task 1 (`d94144e78`):

- `packages/efx-watercolor/src/playground/params.test.ts` — the canonical-globals `toEqual` literal grows `edgeBlur: 0, edgeBlurFalloff: 0.5` immediately after `edgeFalloff`; mapping behavior covered by new assertions (0/40/100/250/−40 → 0/0.4/1/1/0; 50 → 0.5; missing/NaN/Infinity fall back).
- `packages/efx-watercolor/src/playground/mediums.test.ts` — `MEDIUM_KEYS` 18 → 20; the three "eighteen" literals (header, "The eighteen keys a medium may set", "carries exactly the eighteen medium keys …") grow to "twenty" with their test name; the watercolor record derives the neutral defaults (blur 0 / falloff 50) and the acrylic record states them literally.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — `RESET_EXPECTED` / `ACRYLIC_RESET_EXPECTED` carry `edgeBlur: 0, edgeBlurFalloff: 50` in record key order, plus a new round-trip assertion (set 55 / 5, Reset restores 0 / 50 from the record).
- `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` — the row-table pin "holds exactly the twenty Matrix 2 rows in order" grows to twenty-two rows (test name updated) with both new entries; the `P_A` paint-order literal gains `edgeBlur|edgeBlurFalloff` directly after `edgeFade`; the gated row-count pin "P-A 11" grows to "P-A 13" (test name updated); a new pin asserts the exact labels `Edge blur` / `Edge blur falloff`, group `paint`, `paint: ['acrylic']`, default band, the Order-after-Opacity positions, and that the watercolor `Edges` row never co-renders with the pair.
- `app/src/components/physic-paint/view/mediumSelection.test.ts` — `AQUARELLE_GLOBAL_KEYS` length pin 24 → 26 AND the sorted bag literal gains `edgeBlur` / `edgeBlurFalloff`; the test names "twenty-four canonical keys" / "keeps its twenty keys" → "twenty-six".
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — `MEDIUM_KEYS` 18 → 20; "fourteen of the eighteen" → "sixteen of the twenty"; "nine of the eighteen" → "nine of the twenty"; the "twenty medium keys" literals and comments follow.

Task 2 (`d018ea73a`):

- `packages/efx-watercolor/src/playground/coverageLifecycle.test.ts` — the exact `layerStrokeActive` return string moves to the shipped OR form (`!s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0) && …`); the commit-body pin `if (rect) this.mergeStrokeLayer(rect);` is replaced by the expanded-rect block — `const grow = Math.ceil(this.layerBlurRadius()) + 1;`, the clamped `x0`/`x1` literals, `touch(expanded, false)` strictly BEFORE `mergeStrokeLayer(expanded)`, and `mergeStrokeLayer(expanded)` exactly once; the header facts 16/merge notes follow.
- `packages/efx-watercolor/src/playground/relief.test.ts` — the `layerStrokeActive` return-string literal moves to the same OR form.
- `packages/efx-watercolor/src/playground/shaders.test.ts` — the merge-side `layerAEff` pin `return clamp(lateralWeight(uEdgeFade) * coverL, 0.0, 1.0);` → the `slbCover(uCoverL, uv)` form; the relief-union literal → `… + layerAEff(uv) * slbChannel(uReliefL, uCoverL, uv, mC)`; the display-side relief-union literal → the `slbChannel(uLayerRelief, uLayerCover, uv, slbMask(uLayerCover, uv))` form; a new provenance pin `float layerCover = clamp(slbCover(uLayerCover, uv), 0.0, 1.0);` records that the surviving display gate/`layerAeff` literals now read the BLURRED cover.
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` (NEW, 278 lines) — source pins for: the snippet defined once; exactly the four consumer sites; `displaySource(false)` blur-free; the four helpers once each with their sampler signatures; the pair form 0.5·(mC + mT); the cover-derived rim mask; the out-of-sheet drop; the `uBlurOn` early return; `layerStrokeActive`'s OR with the bristle and smoothRelief guards intact; the expanded commit rect (`grow = ceil(layerBlurRadius()) + 1`, clamp, `touch(expanded, false)` before the merge); the calibration constants inside their declared bands; the two canonical keys and the two visibility rows.

Task 2 fix — D-05 (`8c99b7c9b`), the pins updated a second time to the shipped product form:

- `packages/efx-watercolor/src/playground/shaders.test.ts` — the relief-union pin moves from `slbChannel` to the blurred PRODUCT `lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x` while the neutral-branch union literal stays pinned verbatim (`layerAEff(uv) * texture(uReliefL, uv).x`); the display mix pins `a = mix(a, layerInk, layerAeff);` / `b` / `scatter` → the `+ k * blurInk` / `+ k * blurB.rgb` / `+ k * blurB.a` forms, plus the two new pins for `blurInk` / `blurB` (`weight * (slbProduct(...) − layerCover * raw…)`); the display relief pin → the `uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, uv).x : layerAeff * …` ternary; the `mixAt` index pin follows.
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — the product-form pins (slbProduct multiplies RAW cover by RAW channel BEFORE the pair weight; no helper returns a separately blurred committed channel).

Task 3 (`d5d6fe127`):

- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — a new describe, "the edge-blur scene registration (261128-r9p)": the scenario appended LAST in both closed chains (`edge-blur` after `relief-blur`) with the message-name-before-tail pin and the existing adjacency/terminal tail pins intact; the usage line and the five-operand line; both refusal messages via the scene-allowlisted percent reader; the scene constants (dry 0 — the dry-70 finding is documented as a comment — stroke 300, edgeFade 60, sheet 512); the report-field pins (`coreFilmDigest`, `coreFilmCount`, `coreDisplayBytesB64`, the unconditional region byte buffer, `fnvBytes`, the a/b/cover/relief byte views) added to "emits the sweep readings and the additive operand echoes".

No other pins changed. No pin was widened, skipped or deleted.

## Deviations from plan

**1. [Rule 3 — environment] The watercolor-50 gate needs `--size 1080`.** The plan's verification line omits the size; the probe defaults to 256² and mismatches the 1080² committed baseline (7 differing + 5 missing). The documented 64-14 recipe renders at 1080 and reproduces the baseline field for field (0 differing; the 5 missing fields are the pre-existing 64-31 census staleness, deferred-items.md #2). No code change; the gate recipe in this SUMMARY carries the flag.

**2. Artist plan amendments (decisions, not executor deviations).** D-05 (the product-form committed contribution, superseding the per-factor gather), M-01 (the bar/reading split in bars (c)/(d)) and M-02 (film-as-bar, display ≤ 1 LSB) are recorded above with their measured reasons. All seven bars remain verbatim; no bar was relaxed; no baseline edited.

**3. No in-band retune.** `EDGE_BLUR_RADIUS_MAX = 24` (band 16..32) and `EDGE_BLUR_REACH_MAX = 40` (band 32..64) shipped exactly as planned — every bar passed on the first sweep after D-05, so the retune space was never entered.

**Scope-boundary deferrals** (recorded in `deferred-items.md`, deliberately NOT fixed here): (a) the pre-existing app-suite failure — the stale `onStrokeEnd(tool)` pin in `aquarelleLiftEraseContract.test.ts` broken by 261128-pfd's `1bf43b285`; the suggested one-line follow-up is to update the pin to the shipped two-argument literal. (b) The pre-existing `watercolor-50` baseline schema staleness (5 census fields added by 64-31 after the 64-17 capture).

## Issues encountered

- The neutral-pair `compare.mjs` exits non-zero on the pre-existing edge-layer scene invariant record while reporting 0 differing / 0 missing — bar (a) parses the field criterion, and both captures carry the invariant identically. Documented rather than suppressed.
- The first `watercolor-50` run rendered 256² and reported spurious differences; the size recipe found in 64-14-SUMMARY resolved it (documented above).
- An early harness run used the wrong path (`src/probe/…` → "No test files found"); the correct invocation is `probe/medium-engine/harness.test.ts`.

## Known stubs

None — no stubbed code, skipped new test, or unrun verify was left behind by this quick.

## Threat flags

None — the instrument writes `/tmp/medium-engine` capture JSON (region digests and base64 display bytes) and introduces no new runtime surface; the two threat-register mitigations (normalization floors / out-of-sheet drops, pinned; the `uBlurOn` early return, covered by UAT row 7) are in place.

## Live UAT rows — PASSED (UAT-APPROVED live 2026-11-29, after the 261129-fxe revision) (artist, Studio canvas, acrylic brush, Medium panel > Paint & reservoir > Edge blur / Edge blur falloff)

Approved live 2026-11-29 after 261129-fxe: rows 2 (amount) and 3 (falloff reach) were re-specified by D-06 and passed there; the other rows passed as written.

1. **Inert default** — with Edge blur 0, the canvas and every existing acrylic stroke look exactly as before; no edge change anywhere.
2. **Amount** — Edge blur 40 on a painted band softens only the silhouette; the interior coverage and colour are untouched; the edge reads as a gentle falloff, not a halo.
3. **Falloff as reach** — at Edge blur 60, sweeping Edge blur falloff from 0 to 100 goes from rim-only to a band reaching visibly deeper into the mark, monotonically, with no hard band edge.
4. **Live = committed** — the edge seen during the gesture equals the edge after stroke end, after settle, and after leaving the frame and reopening the key (then a forced re-render): no pop.
5. **Over a committed base** — a blurred stroke laid over existing paint shows no pale halo, white fringe, zebra banding or dark rim; the spill is a slight symmetric bleed of a few pixels.
6. **Undo / Redo** — one undo restores the base exactly including the spill with the wash asleep; redo re-applies it.
7. **No stall** — a long stroke at Edge blur 100 does not stall the canvas.
8. **Composition** — Opacity 50 with Edge blur 40 gives a uniform glaze with a softened edge, matching the committed result after settle.

## Next steps

- Closed UAT-APPROVED live 2026-11-29 after the 261129-fxe revision.
- Optional one-line follow-up: update the stale `onStrokeEnd(tool)` pin in `aquarelleLiftEraseContract.test.ts` to the shipped two-argument literal (deferred-items.md #1).
- The `watercolor-50` baseline stays stale-but-forbidden-to-regenerate until a deliberate baseline refresh is scheduled by its owner (deferred-items.md #2).

## Self-Check: PASSED

- Created files exist: `packages/efx-watercolor/src/playground/edgeBlur.test.ts`, `packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs` — FOUND.
- Commits are ancestors of HEAD: `d94144e78`, `d018ea73a`, `8c99b7c9b`, `d5d6fe127` — all FOUND.
- Commit count measured from `plan_head_before` (0c31abcad) to `plan_head_after` (d5d6fe127): 4.
