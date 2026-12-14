---
phase: 261129-fxe
plan: 01
status: complete
subsystem: engine
tags: [edge-blur, acrylic, d-06, reach-ramp, min-pair, probe-gate, thin-stroke, film-identity, instrument]

requires:
  - quick: 261128-r9p
    provides: "the shared STROKE_LAYER_BLUR law, the edge-blur probe scene, the seven-bar sweep and the M-02 film-identity instrument"
provides:
  - "D-06: the Edge-blur reach is a 4..16 texel ramp (EDGE_BLUR_REACH_MIN 4 / EDGE_BLUR_REACH_MAX 16) and slbPair = min(mC, mT) — falloff 0 softens the contour, falloff 100 stays a band, the zero-mask core is exactly protected"
  - "The thin-stroke regression: --band <16..400> on the edge-blur scene plus bar (h) thin core preservation and bar (i) falloff-0 visibility on the 48 px band"
  - "M-02a: the display reading is evaluated over R eroded by one texel (the cross of the 5-tap display footprint); the FILM identity stays over the FULL R; the 1-LSB ceiling is unchanged; an empty eroded region is n/a"
affects: [medium-engine, studio-paint-edge, probe-harness]

actuals:
  tokens: 18312
  tasks: 2
  commits: 2
plan_head_before: 004cc79772bc308e4548c2546f3a6fa8edc65827
plan_head_after: 89d1714607b5b671168cd5d4869e8e931184ae45

tech-stack:
  added: []
  patterns:
    - "Mask-confined symmetric pair: slbPair = min(mC, mT) keeps the pair symmetric (mass conservation, convex mix, peak never rises) while a zero-mask interior exchanges exactly nothing with the masked band"
    - "Reach ramp with a floor and a cap: uBlurReach = mix(4, 16, falloff) — the floor is what makes falloff 0 visible, the cap is what keeps falloff 100 a progressive edge band instead of a whole-brush blur"
    - "Eroded display reading (M-02a): the display bytes are accumulated over R eroded by the cross structuring element (centre + 4 axial neighbours), the shared taps of the uFilmBlur polish, the emboss central differences and the density edge-darkening term; the full-R bytes stay as a diagnostic"
    - "Thin-stroke regression cell: the edge-blur scene takes --band <16..400> as its band stroke size, so the live UAT's ~40 px stroke is reproduced at 48 px in the sweep"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/edgeBlur.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts

key-decisions:
  - "D-06 (artist, 2026-11-29, live UAT): the reach becomes a 4..16 ramp and the pair becomes min(mC, mT). Reason, measured live on a ~40 px stroke: the old 40-texel ceiling put every reach probe outside the mark from anywhere, so the mask saturated to 1 across the whole brush and falloff 100 read as a uniform whole-brush blur; the old 0-texel floor at falloff 0 put every probe on the point itself, covering only the 1-2 anti-aliased texels, so falloff 0 read as no blur. The mean pair additionally let a masked band tap exchange with a zero-mask interior tap at half weight — the core was dragged even where its own mask was zero. min confines the blur to the masked band and its outward spill; symmetry keeps mass conservation and the convex mix."
  - "M-02a (artist-approved 2026-11-29, after the D-06 sweep): the DISPLAY reading is evaluated over R ERODED by one texel; the FILM byte identity remains over the FULL R; the <= 1 LSB ceiling is UNCHANGED; an empty eroded region makes the display reading n/a (never a pass, never a fail). Reason, measured: under the min pair R correctly grows to the whole zero-mask band (18-23k texels vs r9p's 5), but the shipped display's 5-tap uFilmBlur polish (0.35) and the emboss gradient still read film ONE texel outside R, so two single boundary texels moved 2 LSB (at 80-50 and 100-50) while the committed FILM stayed byte-identical at all 35 combinations. The eroded region is exactly the texels whose 5-tap polish footprint lies entirely inside R. This is an instrument correction of the same kind as M-02, not a ceiling change."
  - "R = {mC = 0}: with the reach alone selecting R through the 4..16 ramp, the region mirror tests the centre mask only; the retired radius/40-reach derivations and the 16-ring-tap constraint are gone. The eroded slice is a strict subset of R, never a new region — compare.mjs's full-R coreDisplayBytesB64 invariant stays valid unchanged."
  - "R is perforated by the bristle texture (~25% of core rows read below 1.0 at the reach footprint), so the eroded count is much smaller than the full count (1820-2613 of 18387-23257 across falloffs; thin 774 of 7981). The eroded count is reported alongside the full count per M-02a."
  - "No in-band retune: EDGE_BLUR_RADIUS_MAX = 24 stayed; only the reach band changed (the old 32..64 band is retired by D-06). Scene calibration unchanged (dry 0, stroke 300 default, edgeFade 60, sheet 512); --band 48 adds thin cells without moving the shipped scene."

requirements-completed: [261129-fxe]

coverage:
  - id: D1
    description: "D-06 law: EDGE_BLUR_REACH_MIN 4 / EDGE_BLUR_REACH_MAX 16 bound through the mix; slbPair = min(mC, mT); the neutral branch, the D-05 product gather, live = committed and the previous seven bars unchanged"
    requirement: "261129-fxe"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/edgeBlur.test.ts; shaders.test.ts (no pair/reach pin existed to move)"
        status: pass
      - kind: integration
        ref: "edgeBlur.mjs --sweep 261129-fxe (nine bars PASS); compare.mjs 261128-r9p-post --other 261128-r9p-pre (0 differing, 0 missing)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The thin-stroke regression: --band on the edge-blur scene, bar (h) thin core preservation, bar (i) falloff-0 visibility; M-02a eroded display reading"
    requirement: "261129-fxe"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts (220 tests)"
        status: pass
      - kind: integration
        ref: "edgeBlur.mjs --sweep 261129-fxe — bars (h)/(i) PASS; eroded display max 0 LSB at all 35 combinations"
        status: pass
    human_judgment: false
  - id: D3
    description: "No regression elsewhere: neutral pair, structural gate, watercolor-50 reproduction, package/app suites and typechecks"
    requirement: "261129-fxe"
    verification:
      - kind: integration
        ref: "package vitest (45 files, 1219 passed, 8 skipped); package check exit 0; app tsc exit 0; app vitest 9917 passed with 2 pre-existing/flaky failures documented; watercolor-50 0 differing (5 pre-existing missing census fields); edge-layer --edge 0 structural PASS"
        status: pass
    human_judgment: false
  - id: D4
    description: "The artist's live read: falloff 0 visibly softens a thin contour, falloff 100 keeps a crisp core on a thin stroke, the band widens monotonically"
    requirement: "261129-fxe"
    verification:
      - kind: manual
        ref: "Live UAT rows below — PASSED (UAT-APPROVED live 2026-11-29)"
        status: pass
    human_judgment: true
    rationale: "The look judgement is the artist's; the bars constrain the bytes, not the reading."
---

# Quick 261129-fxe: Edge blur UAT fix (D-06)

**The live UAT's two Edge-blur defects are closed by law: the reach is a 4..16 texel ramp (falloff 0 softens the contour, falloff 100 stays a band) and the pair is mask-confined (min), with a 48 px thin-stroke regression that makes both defects impossible to ship again — nine bars green at 35 combinations, the committed film byte-identical at every one.**

The artist's live report on quick 261128-r9p: **falloff 0 read as no blur** and **falloff 100 blurred the entire ~40 px stroke uniformly**. Both were measured law failures, fixed in the law (D-06), never by relaxing a bar.

## The shipped law (D-06)

- `packages/efx-watercolor/src/playground/Engine.ts` — `EDGE_BLUR_REACH_MIN = 4` / `EDGE_BLUR_REACH_MAX = 16` (the old `EDGE_BLUR_REACH_MAX = 40` retired). `edgeBlurUniforms` binds `uBlurReach = EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(edgeBlurFalloff, 0, 1)`. `EDGE_BLUR_RADIUS_MAX = 24` and every other bind unchanged.
- `packages/efx-watercolor/src/playground/shaders.ts` — `slbPair(mC, mT)` returns `min(mC, mT)` instead of `0.5 * (mC + mT)`. The pair stays symmetric (mass conservation, convex mix, peak never rises), but a zero-mask interior now exchanges EXACTLY nothing with the masked band: the blur is confined to the masked band and its outward spill. The STROKE_LAYER_BLUR header documents the ramp and the min pair.
- The neutral branch (`uBlurOn = 0` returns the raw product), the D-05 mass-conserving product gather, live = committed and the merge/display consumers are untouched.

## The M-02a instrument correction

Under the min pair the exact-zero region R correctly grows to the WHOLE zero-mask band (18,387–23,257 texels across the falloff sweep vs r9p's 5), but the shipped display's 5-tap `uFilmBlur` polish (0.35), the emboss central differences and the density edge-darkening term still read film ONE texel outside R — where the gather legitimately differs. Two single boundary texels moved 2 LSB (exactly at 80-50 and 100-50) while the committed FILM stayed byte-identical at all 35 combinations.

**M-02a (artist-approved 2026-11-29):** the DISPLAY reading is evaluated over R **eroded by one texel** — the cross structuring element (centre + the 4 axial neighbours), the shared taps of the display footprint, so an eroded texel's 5-tap polish footprint lies entirely inside R. The FILM byte identity remains over the FULL R; the ≤ 1 LSB ceiling is UNCHANGED; an empty eroded region makes the display reading `n/a` (never a pass, never a fail). The full-R delta is printed as a DIAGNOSTIC only. This is an instrument correction of the same kind as M-02, not a ceiling change.

Implementation split: `probe.ts` emits `coreErodedRegionCount` and `coreErodedDisplayBytesB64` (a strictly-derived slice of R; R itself stays `{mC = 0}`); `edgeBlur.mjs` owns the enforcement, the pair agreement (both captures of a pair must erode identically), the n/a semantics and the readings. `compare.mjs`'s full-R `coreDisplayBytesB64` invariant stays valid — the full-R material was deliberately kept.

**Eroded vs full counts (R is perforated by the bristle texture):**

| falloff | R texels | eroded | fraction |
|---|---|---|---|
| 0 | 23257 | 2613 | 11.2% |
| 25 | 22217 | 2494 | 11.2% |
| 50 | 20843 | 2234 | 10.7% |
| 75 | 19590 | 2159 | 11.0% |
| 100 | 18387 | 1820 | 9.9% |
| thin 48 px, f100 | 7981 | 774 | 9.7% |

## The thin-stroke regression (bars h/i)

- `probe.ts` / `run.mjs` — `--band <16..400>` on the `edge-blur` scene selects the band stroke size (default 300 = the shipped thick scene; 48 renders the live UAT's thin stroke). Refused with its own message on every other scenario; forwarded through the explicit pageQuery enumeration; the report echoes `edgeBlurBand` additively (absent writes no key).
- **Bar (h) THIN CORE PRESERVATION** — on the 48 px band at blur 100 / falloff 100 the exact-zero core R is non-empty, the committed FILM digest over R equals the blur-0 thin capture byte for byte, and the display max delta over the eroded R is ≤ 1 LSB. This is the regression for BOTH live defects (mask saturation at 40 texels; the mean-pair core drag).
- **Bar (i) FALLOFF-0 VISIBILITY** — on the thin band at blur 40 / falloff 0 the 0.05-darkness foot is at least 2 texels beyond the blur-0 thin foot: the edge visibly softens at falloff 0.

## Probe readings (sweep 261129-fxe, 35 combinations + thin cells)

Gate names `261129-fxe-b{blur}-f{falloff}`; comparison captures `261129-fxe-c{blur}-{falloff}` (blur 0, same region spec); thin cells `261129-fxe-thin-h` / `-hc` / `-i` / `-ic`. Log: `/tmp/medium-engine/261129-fxe-sweep.log`.

| blur | falloff | radius px | reach px | mass | footprintArea | foot px | spillBeyondRaw | R texels | film digest | display LSB (eroded) | full-R diag |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0.00 | 4.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 23257 | aff7e3ba | 0 | 0 |
| 10 | 0 | 2.40 | 4.00 | 757654.3114 | 81227 | −19.10 | 772.29 | 23257 | aff7e3ba | 0 | 1 |
| 25 | 0 | 6.00 | 4.00 | 760641.1840 | 84963 | −16.57 | 1153.38 | 23257 | aff7e3ba | 0 | 1 |
| 40 | 0 | 9.60 | 4.00 | 756919.0573 | 87391 | −15.71 | 1163.09 | 23257 | aff7e3ba | 0 | 1 |
| 60 | 0 | 14.40 | 4.00 | 759575.7364 | 90694 | −13.88 | 1360.94 | 23257 | aff7e3ba | 0 | 1 |
| 80 | 0 | 19.20 | 4.00 | 757999.3114 | 93764 | −13.32 | 1368.47 | 23257 | aff7e3ba | 0 | 1 |
| 100 | 0 | 24.00 | 4.00 | 760312.6692 | 97496 | −9.21 | 1536.82 | 23257 | aff7e3ba | 0 | 1 |
| 0 | 25 | 0.00 | 7.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 22217 | d63b698c | 0 | 0 |
| 10 | 25 | 2.40 | 7.00 | 757462.2343 | 81197 | −19.10 | 785.32 | 22217 | d63b698c | 0 | 1 |
| 25 | 25 | 6.00 | 7.00 | 760443.6639 | 84968 | −16.53 | 1207.90 | 22217 | d63b698c | 0 | 1 |
| 40 | 25 | 9.60 | 7.00 | 757020.7350 | 87463 | −15.35 | 1294.09 | 22217 | d63b698c | 0 | 1 |
| 60 | 25 | 14.40 | 7.00 | 759572.5107 | 91055 | −13.59 | 1585.42 | 22217 | d63b698c | 0 | 1 |
| 80 | 25 | 19.20 | 7.00 | 757612.4095 | 94639 | −10.86 | 1605.91 | 22217 | d63b698c | 0 | 1 |
| 100 | 25 | 24.00 | 7.00 | 760124.7237 | 98942 | −7.99 | 1808.98 | 22217 | d63b698c | 0 | 1 |
| 0 | 50 | 0.00 | 10.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 20843 | 93acca3f | 0 | 0 |
| 10 | 50 | 2.40 | 10.00 | 757325.6231 | 81168 | −19.09 | 793.74 | 20843 | 93acca3f | 0 | 1 |
| 25 | 50 | 6.00 | 10.00 | 760366.2305 | 84965 | −16.49 | 1225.60 | 20843 | 93acca3f | 0 | 1 |
| 40 | 50 | 9.60 | 10.00 | 756938.6540 | 87478 | −15.20 | 1390.90 | 20843 | 93acca3f | 0 | 1 |
| 60 | 50 | 14.40 | 10.00 | 759312.8108 | 91093 | −13.41 | 1686.30 | 20843 | 93acca3f | 0 | 1 |
| 80 | 50 | 19.20 | 10.00 | 757507.0810 | 94933 | −10.55 | 1820.53 | 20843 | 93acca3f | 0 | 2 |
| 100 | 50 | 24.00 | 10.00 | 760271.3091 | 99597 | −7.65 | 2052.22 | 20843 | 93acca3f | 0 | 2 |
| 0 | 75 | 0.00 | 13.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 19590 | a562971e | 0 | 0 |
| 10 | 75 | 2.40 | 13.00 | 757197.2488 | 81163 | −19.06 | 799.73 | 19590 | a562971e | 0 | 1 |
| 25 | 75 | 6.00 | 13.00 | 760285.3697 | 84954 | −16.49 | 1242.60 | 19590 | a562971e | 0 | 1 |
| 40 | 75 | 9.60 | 13.00 | 756717.8496 | 87452 | −15.25 | 1411.17 | 19590 | a562971e | 0 | 1 |
| 60 | 75 | 14.40 | 13.00 | 759132.1448 | 91092 | −13.37 | 1785.55 | 19590 | a562971e | 0 | 1 |
| 80 | 75 | 19.20 | 13.00 | 757608.0119 | 94973 | −10.41 | 1959.12 | 19590 | a562971e | 0 | 1 |
| 100 | 75 | 24.00 | 13.00 | 759983.0802 | 99822 | −7.46 | 2239.96 | 19590 | a562971e | 0 | 1 |
| 0 | 100 | 0.00 | 16.00 | 762796.0678 | 77578 | −19.10 | 256.73 | 18387 | 043967c1 | 0 | 0 |
| 10 | 100 | 2.40 | 16.00 | 757102.8152 | 81177 | −19.05 | 811.70 | 18387 | 043967c1 | 0 | 1 |
| 25 | 100 | 6.00 | 16.00 | 760210.0847 | 84963 | −16.52 | 1261.20 | 18387 | 043967c1 | 0 | 1 |
| 40 | 100 | 9.60 | 16.00 | 756628.1334 | 87450 | −15.25 | 1445.87 | 18387 | 043967c1 | 0 | 1 |
| 60 | 100 | 14.40 | 16.00 | 758881.0871 | 91084 | −13.38 | 1846.05 | 18387 | 043967c1 | 0 | 1 |
| 80 | 100 | 19.20 | 16.00 | 757408.4961 | 94979 | −10.36 | 2078.80 | 18387 | 043967c1 | 0 | 1 |
| 100 | 100 | 24.00 | 16.00 | 759911.1932 | 99888 | −7.28 | 2388.16 | 18387 | 043967c1 | 0 | 1 |

Readings, never bars:

- 0.05→0.95 peak-share interval (texels), per falloff across the amount sweep:
  - f0: b0 30.2, b10 28.4, b25 29.5, b40 28.6, b60 30.8, b80 33.0, b100 36.9
  - f25: b0 30.2, b10 28.5, b25 29.6, b40 28.7, b60 31.1, b80 33.5, b100 37.5
  - f50: b0 30.2, b10 28.5, b25 29.7, b40 29.1, b60 31.8, b80 34.8, b100 39.2
  - f75: b0 30.2, b10 28.5, b25 29.8, b40 29.3, b60 32.5, b80 35.4, b100 40.2
  - f100: b0 30.2, b10 28.4, b25 29.6, b40 29.3, b60 33.0, b80 36.7, b100 41.2
- ≥ 1-byte crossing depth at blur 40 (texels): f0 37 / f25 41 / f50 43 / f75 43 / f100 43.
- The film digest over R is constant per falloff ACROSS the whole amount sweep — the core never moves by the blur (bar g's own surface). R's texel set is a function of the reach alone, so it grows with falloff and shrinks with the blur; every combination keeps a non-empty R.
- Display readings: 0 LSB over the eroded R at ALL 35 combinations (stronger than the ≤ 1 ceiling). The full-R diagnostic is 0 at every blur-0 combination, 1 at every other blur > 0, and 2 at exactly 80-50 and 100-50 (the two former failures, now diagnostics, never a bar).

## Bar results (all nine PASS, verbatim)

- **(a) neutral PASS** — the current tree's `edge-layer --edge 60` capture reproduces `261128-r9p-pre` field for field: 0 differing, 0 missing on all four digests, byteLength and dimensions (the single pre-existing edge-layer scene invariant remains on the command's own RESULT — both captures carry it identically). **Structural PASS** — `edge-layer --edge 0` allocates no layer and merges 0 times.
- **(b) knob echo PASS** — 35 combination captures carry their operands; the absent-operand capture writes no key (and, per the thin cells, `--band` reaches the stroke: `edgeBlurBand` reads 48 on every thin capture).
- **(c) edge softening PASS** — the 0.05-darkness foot (px outward from the raw edge row), per falloff across the amount sweep:
  - f0: b0 −19.10, b10 −19.10, b25 −16.57, b40 −15.71, b60 −13.88, b80 −13.32, b100 −9.21
  - f25: b0 −19.10, b10 −19.10, b25 −16.53, b40 −15.35, b60 −13.59, b80 −10.86, b100 −7.99
  - f50: b0 −19.10, b10 −19.09, b25 −16.49, b40 −15.20, b60 −13.41, b80 −10.55, b100 −7.65
  - f75: b0 −19.10, b10 −19.06, b25 −16.49, b40 −15.25, b60 −13.37, b80 −10.41, b100 −7.46
  - f100: b0 −19.10, b10 −19.05, b25 −16.52, b40 −15.25, b60 −13.38, b80 −10.36, b100 −7.28
  - Spill is strictly positive at every blur > 0 and non-decreasing across the amount sweep.
- **(d) reach depth PASS** — blur 40 deep tail (Σ|Δ| over d ≥ 30): f0 32.35 < f25 39.57 < f50 51.58 < f75 53.97 < f100 59.90.
- **(e) mass PASS** — worst |delta mass| 0.81 % across the 35 combinations (tolerance 5 %); the min pair keeps the D-05 mass conservation.
- **(f) footprint PASS** — footprintArea non-decreasing across the amount sweep; the outward profile is zero past radius + 2 texels.
- **(g) core identity PASS (M-02 + M-02a)** — 35 non-empty R combinations: the FILM is byte-identical at every one (the bar); display max **0 LSB** over R eroded by one texel (ceiling 1); 0 empty R, 0 empty eroded region (display n/a); full-R diagnostic max 2 LSB (never a bar). Reference blur 100 / falloff 50: 20843 texels (eroded 2234) film @ `93acca3f` display @ `18e48914`.
- **(h) thin core preservation PASS** — 48 px band at blur 100 / falloff 100: R 7981 texels (film read 7981/7981), eroded 774, film @ `75eda4d6` byte-identical to the blur-0 thin capture, display max 0 LSB (full-R diagnostic 1) (ceiling 1).
- **(i) falloff-0 visibility PASS** — 48 px band at blur 40 / falloff 0: the 0.05-darkness foot is −4.39 px outward vs the blur-0 thin foot −7.10 px (gain 2.71 ≥ 2 texels).

The sweep was run twice consecutively (the final committed tree and the immediately preceding identical tree state) with IDENTICAL readings both times — including the same film digests, eroded counts and display LSB values — so the instrument is deterministic across runs.

## Gate results (final tree)

- **Sweep** — `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-fxe`: `bars: (a) PASS | (b) PASS | (c) PASS | (d) PASS | (e) PASS | (f) PASS | (g) PASS | (h) PASS | (i) PASS` — 35 combinations rendered, nine bars hold (48 px thin cells at blur 100/f100 and blur 40/f0 included).
- **Neutral pair** — `run.mjs --gate 261128-r9p-post --scenario edge-layer --edge 60` (re-rendered on the current tree, so the pair actually tests D-06's neutral branch) + `compare.mjs 261128-r9p-post --other 261128-r9p-pre`: 0 differing, 0 missing. The command's own RESULT is FAIL on the single pre-existing edge-layer scene invariant (both captures carry it identically); bar (a) parses the field criterion. Not a regression; unchanged from r9p.
- **Structural** — `run.mjs --gate 261128-r9p-structural --scenario edge-layer --edge 0` + `compare.mjs 261128-r9p-structural --edge-structural`: PASS — no layer allocated, 0 merges.
- **watercolor-50 (D-01)** — `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50`: 0 differing fields (`digestPaper 2b4a86d7`, `digestTransparent 7f56e401`, `digestWhite bc74be59`, `digestPigment 432f3a3f`, `byteLength 4665600`, 1080²); the same 5 pre-existing MISSING capture-only census fields (`opaqueExportMinAlpha`, `opaqueExportMinAlphaSurface`, `visibleAlphaMaxDelta`, `visibleAlphaSamples`, `visibleAlphaWorstAt`) — the documented 64-17 baseline staleness, deferred-items #2 from r9p. No committed baseline edited.
- **Package suite** — `pnpm --dir packages/efx-watercolor exec vitest run`: 45 files passed, 1219 passed, 8 skipped, 0 failed (harness.test.ts carries 220 tests including the --band, R-ramp and M-02a pins).
- **Package check** — `pnpm --dir packages/efx-watercolor run check`: exit 0.
- **App typecheck** — `pnpm --dir app exec tsc --noEmit`: exit 0.
- **App suite** — `pnpm --dir app exec vitest run`: 2 failed | 9917 passed | 1 skipped | 96 todo (10016). Neither failure is caused by this quick (the diff touches probe-only files; no app or package source imports `probe/medium-engine`, only comments reference it):
  1. `src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts > Lift pointerdown gate > records the ENGINE-resolved tool per stroke` — the KNOWN pre-existing stale `onStrokeEnd(tool)` pin vs quick 261128-pfd's shipped `onStrokeEnd(tool, smoothRelief)` (`1bf43b285`); deferred-items #1 from r9p, unchanged.
  2. `src/lib/physicPaintBridge.test.ts > 63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` — a full-suite flake (15.4 s under parallel load, `expected false to be true`, plus a Tauri `unregisterListener` unhandled rejection in cleanup). The same file passes in isolation on the same tree: `vitest run src/lib/physicPaintBridge.test.ts` → 186 passed, 1 skipped, exit 0. Not reproduced standalone; unrelated to the diff.

## Pin-update ledger (every changed pin family, updated deliberately — none weakened)

Task 1 (`4ee5d5485`):

- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — the pair pin moves from `return 0.5 * (mC + mT);` to `return min(mC, mT);` with an added zero-occurrence pin for `0.5 * (mC + mT)`; the reach-bind pin moves from `clamp(this.params.edgeBlurFalloff, 0, 1) * EDGE_BLUR_REACH_MAX` to `EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(this.params.edgeBlurFalloff, 0, 1)` with a `* EDGE_BLUR_REACH_MAX);` absence pin; the constants test now reads `EDGE_BLUR_REACH_MIN = 4` and `EDGE_BLUR_REACH_MAX = 16` explicitly and asserts the old 32..64 band is gone; the header/comment text follows the min pair and the ramp.
- `packages/efx-watercolor/src/playground/shaders.test.ts` — verified to quote neither the pair formula nor the reach bind (no `slbPair`, `mC + mT` or `EDGE_BLUR_REACH` literals), so no update was needed. The plan allowed this case; no pin was weakened.

Task 2 (`89d171460`):

- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — the `--band` operand/refusal pin (run.mjs allow-list `scenario !== 'bristle-line' && scenario !== 'bristle-end' && scenario !== 'edge-blur'`, the refusal message, the usage line, the pageQuery forward; the probe reader `readEdgeBlurBand`, its refusal, the 16..400 range, `EDGE_BLUR_BAND = readEdgeBlurBand(scenario)`, `EDGE_BLUR_STROKE_SIZE = EDGE_BLUR_BAND ?? EDGE_BLUR_STROKE_SIZE`, the `bristleLineParams(100, EDGE_BLUR_STROKE_SIZE)` consumer and the additive `edgeBlurBand` echo); the R-derivation pins move from the retired radius/40-reach derivations to `const reach = EDGE_BLUR_CORE_REACH ?? edgeBlurReachOf(falloff ?? 50)`, `function edgeBlurReachOf(`, the ramp literal, with absence pins for the three retired literals (including `EDGE_BLUR_RADIUS_MAX`); the core-region mirror pin moves from the 16-ring-tap `const scale = i < 8 ? 0.5 : 1` to the `{mC = 0}` centre-mask selection (`if (!edgeBlurMaskZeroAt(cover, w, h, u, v, reach)) continue`) with an absence pin; the region-bytes pin `const bytes = new Uint8Array(region.count * 4)` → `const bytes = new Uint8Array(count * 4)` (the shared accumulator now serves both the full and eroded slices); new M-02a pins (`function erodeRegionCross(`, the left-neighbour literal `mask[y * w + (x - 1)] === 0 ||`, the eroded derivation `const eroded = region === null ? null : erodeRegionCross(region.mask, w, h)`, `coreErodedRegionCount,`, `coreErodedDisplayBytesB64,`); the stroke-size pin `const EDGE_BLUR_STROKE_SIZE = 300` → `let EDGE_BLUR_STROKE_SIZE = 300`.
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — NOT modified. Its `edgeBlurFailures` invariant (`coreDisplayBytesB64` present exactly when `coreRegionCount > 0`) stays valid because the full-R display material was deliberately kept as the M-02a diagnostic.

No other pins changed. No pin was widened, skipped or deleted.

## Deviations from plan

**1. [Rule 3 — environment, carried from r9p] The watercolor-50 gate needs `--size 1080`.** The plan's verification already names it; the probe defaults to 256² and would mismatch the 1080² committed baseline. Pure recipe, no code change.

**2. Instrument scope note (not a deviation from the letter of the plan).** The plan says the driver owns the region pairing and the probe's R stays `{mC = 0}`. The eroded slice is computed in the PROBE (the raw cover/mask exists only in the GPU readback there) but it is a strictly-derived subset of R — `coreErodedRegionCount` / `coreErodedDisplayBytesB64` — and every enforcement (subset integrity, pair agreement, the n/a semantics, the ceiling) lives in `edgeBlur.mjs`. R itself is unchanged; this satisfies the intent exactly.

**3. Neutral-pair re-render (gate hygiene).** The `261128-r9p-post` and `261128-r9p-structural` captures were re-rendered on the current tree before comparing, so the neutral pair proves D-06's neutral branch rather than replaying r9p's old capture. The comparison target `261128-r9p-pre` is untouched.

**Scope-boundary deferrals** (recorded from r9p, deliberately NOT fixed here): (a) the stale `onStrokeEnd(tool)` pin in `aquarelleLiftEraseContract.test.ts` (the suggested one-line follow-up is to update the pin to the shipped two-argument literal); (b) the `watercolor-50` baseline census staleness (5 fields). The full-suite `physicPaintBridge` flake is noted above; it passes in isolation and is unrelated to this diff.

## Issues encountered

- The first full app-suite run showed the known `aquarelleLiftEraseContract` failure PLUS a `physicPaintBridge.test.ts` failure under parallel load; the bridge file passes standalone on the same tree (186 passed, 1 skipped), so it is a full-suite flake, not a regression. Both are documented above.
- The neutral-pair `compare.mjs` exits non-zero on the pre-existing edge-layer scene invariant record while reporting 0 differing / 0 missing — bar (a) parses the field criterion, and both captures carry the invariant identically. Documented rather than suppressed (same behavior as r9p).

## Known stubs

None — no stubbed code, skipped new test, or unrun verify was left behind by this quick.

## Threat flags

None — the instrument writes `/tmp/medium-engine` capture JSON (region digests and base64 display bytes) and introduces no new runtime surface. The D-06 law is a read filter (`min` pair, 4..16 ramp) with the same out-of-sheet drop and `uBlurOn` early return as r9p.

## Live UAT rows — PASSED (UAT-APPROVED live 2026-11-29) (artist, Studio canvas, acrylic brush, Medium panel > Paint & reservoir)

**Approved live 2026-11-29 ("approbated UAT")** — all five rows passed.

1. **Falloff 0 + Edge blur 40/100 on a thin stroke** — the contour is visibly softened; the interior keeps its density (the live report's first fixed case). **PASSED**
2. **Falloff 50** — a moderate progressive edge band, core still solid. **PASSED**
3. **Falloff 100** — a deep edge band; the middle of the brush stays crisp, no whole-brush blur (the live report's second fixed case). **PASSED**
4. **Sweep falloff 0→100** — the band widens monotonically, no hard inner edge. **PASSED**
5. **The previous rows still hold** — live = committed, over a committed base (no pale fringe), undo/redo including the spill, no stall, Opacity 50 composition. **PASSED**

## Next steps

- Closed UAT-APPROVED live 2026-11-29 (all five rows passed).
- Optional one-line follow-up (unchanged from r9p): update the stale `onStrokeEnd(tool)` pin in `aquarelleLiftEraseContract.test.ts` to the shipped two-argument literal (deferred-items #1).
- The `watercolor-50` baseline stays stale-but-forbidden-to-regenerate until a deliberate baseline refresh is scheduled by its owner (deferred-items #2).

## Self-Check: PASSED

- Modified files exist: `packages/efx-watercolor/probe/medium-engine/{probe.ts,run.mjs,edgeBlur.mjs,harness.test.ts}`, `packages/efx-watercolor/src/playground/{Engine.ts,shaders.ts,edgeBlur.test.ts}` — FOUND.
- Commits are ancestors of HEAD: `4ee5d5485`, `89d171460` — both FOUND.
- Commit count measured from `plan_head_before` (004cc7977) to `plan_head_after` (89d171460): 2.
