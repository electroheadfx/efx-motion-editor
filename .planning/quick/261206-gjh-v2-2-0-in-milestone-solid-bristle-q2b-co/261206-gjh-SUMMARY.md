---
phase: 261206-gjh
plan: 01
subsystem: medium-engine (Solid Bristle surface + default tip + probe gates)
tags: [webgl2, glsl, per-pixel-marker, emboss-amplitude, generated-tip-mask, probe-gates, headless-chrome, vitest]

requires:
  - phase: 261206-dui
    provides: the UAT-rejected Q2 study surface (whole-sheet re-light) and its study gains/clamp
  - phase: 261206-bz1
    provides: the declared h8x tip-law-state convention and the bundled-mask operand plumbing
  - phase: 261203-h8x
    provides: the frozen anchored tip sampling (never touched)
provides:
  - the per-pixel solid-surface marker law (both deposit paths stamp the raw gather alpha; sheet lifecycle; blended display; Emboss gain)
  - the generated bundled wc/default-bristle-solid default tip
  - the Q2b gate matrix (three solid scenes plus marker/screen/region/surface/cost instruments) and a valid cost measurement
affects: [Studio paint UAT, next edge-layer gate run (edgeMemory accounting), future brush tip work]

actuals:
  tokens: 59946
  tasks: 3
  commits: 3
plan_head_before: 78037af294fec7dea9cb2832332d72f18068664f
plan_head_after: 054e6faa7aca480f0920a9e0402f894a584d77eb

tech-stack:
  added: []
  patterns:
    - "Per-pixel law marker: an R16F NEAREST single-channel sheet pair written only by the bristle-solid deposit (direct dedicated stamp; layer third-attachment law channel through a fourth union merge pass), read by a blended display permutation while the neutral permutations stay byte-identical"
    - "Blended display: neutralShade + solidW * (studyShade - neutralShade), gain = clamp(emboss,0,1)/0.02, widened study clamp [0.0, 2.0]"
    - "Cost instrument: 150-render batches, gl.finish per render + one 1x1 readPixels sync per batch, microsecond per-render reporting, and a dirty-vs-no-op draw-work control (controlValid) that must pass before a bar claim"

key-files:
  created:
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - scripts/gen-bristle-solid-mask.mjs
    - app/src/assets/brush-tips/bristle-solid.mask
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/stores/builtinBrushTips.ts
    - app/src/assets/brush-tips/manifest.json

key-decisions:
  - "Byte-exact live/committed screen equality is NOT an engine invariant: the untouched shipped bristle-round brush fails it identically through the same layer path; parity is pinned structurally instead — directMarkerDigest == layerMarkerDigest and the m=0 box identity — and the screen pair plus the shipped-brush control are recorded as evidence"
  - "The tipLaw sweep keeps the Q1 (261206-bz1) declared-state convention: the 10-key h8x class is recorded, and no tip-law file, bar or baseline is edited"
  - "The vacuous cost instrument (0.000 ms medians) was replaced under the orchestrator ruling: large batches, per-render finish plus a batch-end pixel sync, microsecond precision, and a dirty-vs-no-op control that gates any within-bar claim"

requirements-completed: [261206-gjh]

coverage:
  - id: D1
    description: "Per-pixel isolation (D-1): on a mixed sheet the pre-existing round/watercolor pair region is byte-identical before/after a Solid Bristle stroke lands, equals the fresh neutral-program twin's box, the full-sheet digest changes (the solid stroke painted), and the blended program is byte-identical to neutral at marker weight 0 (m=0 box identity)"
    requirement: 261206-gjh
    verification:
      - kind: other
        ref: "node run.mjs --gate gjh-mixed --scenario solid-mixed (1080) + --gate gjh-twin --scenario solid-twin + inline node assertion: box ce47f1c8 == ce47f1c8, twin box ce47f1c8, blended ce47f1c8, full c27c2318 != e7d8f85a"
        status: pass
    human_judgment: false
  - id: D2
    description: "Emboss amplitude: 0 = no surface response (exactly 0), 1 < 2 < 5 strictly monotone, four distinct deposits, reference look at 2"
    requirement: 261206-gjh
    verification:
      - kind: other
        ref: "four runs --scenario bristle-tip --brush bristle-solid --texture wc/default-bristle-solid --emboss 0|1|2|5 + inline node monotone assertion: meanAbsDelta 0 / 8.507691 / 10.59056 / 10.98632; four distinct digestPigment"
        status: pass
    human_judgment: false
  - id: D3
    description: "Live/committed parity, structural: the direct-path marker equals the layer-path marker for the same dabs (scoped to the stroke rect, fresh reset sheets), and committing an open solid layer changes no pixel beyond the ruled screen-reconstruction class"
    requirement: 261206-gjh
    verification:
      - kind: other
        ref: "node run.mjs --gate gjh-parity --scenario solid-parity (1080): directMarkerDigest 007e0742 == layerMarkerDigest 007e0742; m=0 identity ce47f1c8; screen pair 74253b55/b207c69a (50,660 B, max 58, p95 13) and shipped-brush control 93899ced/cd816244 (38,647 B, max 48, p95 11) recorded as evidence"
        status: pass
    human_judgment: false
  - id: D4
    description: "Default tip: with no user pick Solid Bristle paints through the generated wc/default-bristle-solid mask; the tipLaw sweep on the moved cell is recorded under the Q1 declared h8x state (BEAD-GONE and ACROSS pass where the profile exists; CONTINUITY and the s1024 collapse are the pre-declared class)"
    requirement: 261206-gjh
    verification:
      - kind: other
        ref: "node tipLaw.mjs --sweep gjh-solid-q2b-verify --brush bristle-solid --texture wc/default-bristle-solid -> /tmp/gjh-tiplaw.log (declared state, exit 1)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Existing brushes stay byte-identical (neutral-identity and watercolor-50 match their committed baselines; no baseline refreshed) and the captures are deterministic"
    requirement: 261206-gjh
    verification:
      - kind: integration
        ref: "run.mjs --gate neutral-identity + compare.mjs neutral-identity (12/12 equal); run.mjs --gate watercolor-50 --size 1080 + compare.mjs watercolor-50 (12/12 equal); compare.mjs gjh-mixed --other gjh-mixed-det (12/12 equal); git status --porcelain baselines empty; guard mutation red-then-green"
        status: pass
    human_judgment: false
  - id: D6
    description: "Display cost within the bars with a valid draw-work control: 1080² mixed median 0.174667 ms <= 8.3 ms; 2K mixed median 0.617333 ms <= 16.7 ms"
    requirement: 261206-gjh
    verification:
      - kind: other
        ref: "gjh-mixed / gjh-cost-2k costReport: batch 150 x 5 samples; controlValid true (dirty 0.1747/0.6173 ms vs no-op 0.004/0.0053 ms)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Studio UAT (a): mixed sheet — existing Medium/Watercolor strokes plus a Solid Bristle stroke shows broken, dotted bristle lanes with granular deposits; existing strokes keep their exact prior look (no whole-sheet re-light)"
    verification: []
    human_judgment: true
    rationale: "Visual judgement of the live canvas — what the paint looks like is the artist's call, never an automated pass"
  - id: D8
    description: "Studio UAT (b): Emboss 0/1/2/5 on a solid stroke — 0 flat with no surface response; 1 visibly different from 0; 2 the study reference look; 5 strongest; monotone with the paper lift responding"
    verification: []
    human_judgment: true
    rationale: "The reference look and monotone feel are visual judgements"
  - id: D9
    description: "Studio UAT (c): default tip — with no user texture pick the brush paints reference-style dotted lanes (not straight continuous stripes); a picked user texture still honors the frozen anchored sampling"
    verification: []
    human_judgment: true
    rationale: "Lane character is a visual judgement against the reference look"
  - id: D10
    description: "Studio UAT (d): undo/redo on the mixed sheet — undo of a solid stroke restores the pre-stroke look exactly; redo restores it; resize and clear stay sane"
    verification: []
    human_judgment: true
    rationale: "Interactive undo/redo/resize behaviour in the live app is the artist's UAT"

duration: 1h 2m
completed: 2026-12-06
status: complete
---

# Phase 261206-gjh Plan 01: Solid Bristle Q2b — per-pixel surface, generated default tip, gate matrix Summary

**Solid Bristle Q2b ships the per-pixel R16F law marker (both deposit paths, sheet lifecycle, blended display, Emboss-driven amplitude) and the generated wc/default-bristle-solid default tip, gated by a three-scene probe matrix whose corrected cost instrument measures 0.175 ms at 1080² and 0.617 ms at 2K.**

## Performance

- **Duration:** 1h 2m
- **Started:** 2026-12-06T11:59:42Z
- **Completed:** 2026-12-06T13:02:05Z
- **Tasks:** 3 (1 tracer + 2 auto)
- **Files modified:** 25 (2,357 insertions, 789 deletions across the plan)

## Accomplishments

- The study surface became PER-PIXEL (D-1): a ninth sheet layer (`marker`, R16F NEAREST) is written only by the bristle-solid deposit — the direct path through a dedicated `bristleMarker` stamp of the RAW gather alpha, the layer path through a third layerFilm law channel committed by a fourth `strokeLayerMarkerFS` union pass (`m_out = 1 − (1 − marker)·(1 − law)`, no edge fade). The marker rides capture/restore/clear/reset/resize and all three pool-0 history lists (six → seven entries), with `markerContent` re-derived from uploaded bytes.
- The blended display permutation mixes `neutralShade + solidW·(studyShade − neutralShade)`, gain-scaled by `clamp(emboss,0,1)/0.02` with a widened study clamp [0.0, 2.0]; the neutral permutations declare none of the new uniforms and stay byte-identical. Emboss is no longer inert: 0 is exactly flat, 1 < 2 < 5 is strictly monotone.
- The generated deterministic 512×512 R8 mask (fixed-seed PRNG, plan-only statistics, 12.27 % solid coverage, 7 lanes / 7-texel dots at integer 38/40 pitches) ships as the first manifest entry and the bristle-solid default `textureId`, through the untouched frozen 261203-h8x anchored sampling.
- A full Q2b gate matrix (solid-mixed / solid-twin / solid-parity) proves isolation, the m=0 identity, structural live↔committed parity, determinism, identity, and a now-VALID display cost with a draw-work control.

## Task Commits

Executed atomically (measured: `plan_head_before 78037af2` → `plan_head_after 054e6faa7`, 3 commits):

1. **Task 1 (tracer): Per-pixel solid-surface marker end-to-end** - `924c07f5d` (feat)
2. **Task 2: Generated default tip (generator, asset, manifest, preset, pins)** - `131f684ac` (feat)
3. **Task 3: Gate matrix for the per-pixel solid surface and generated tip** - `054e6faa7` (feat)

No plan-metadata commit: the orchestrator ruled `.planning`, STATE.md and ROADMAP.md are not committed by this executor.

## Gate Evidence (all measured this session)

### Isolation (D-1) and the m=0 identity — PASS

| Reading | 1080² | 2K |
|---|---|---|
| `isolationBoxBefore` (pair region, before solid stroke) | `ce47f1c8` | `22fc5c28` |
| `isolationBoxAfter` (after solid stroke) | `ce47f1c8` (equal) | `22fc5c28` (equal) |
| `blendedBoxDigest` (same sheet forced through the blended program, marker weight 0) | `ce47f1c8` (equal) | `22fc5c28` (equal) |
| `twinBoxDigest` (fresh neutral-program twin sheet) | `ce47f1c8` (equal) | n/a |
| `digestFullBefore` → `digestFullAfter` | `c27c2318` → `e7d8f85a` (changed: the solid stroke painted) | `7c5dd6c8` → `dd18c9ed` |
| Marker stats (`solidMarkerReport`) | paintedTexels **17,578**, mean **0.999122**, peak **1** | 64,827 / 0.99941 / 1 |
| `digestMarker` (full sheet) | `c5c9ecea` | `a8edbebe` |

The pre-existing pair region is byte-identical before/after the solid stroke and identical to the neutral-program twin's own box — the per-pixel marker isolates the law, and the blended program is exactly the neutral output at weight 0.

### Emboss monotonicity — PASS

Four `--scenario bristle-tip --brush bristle-solid --texture wc/default-bristle-solid --emboss 0|1|2|5` runs (the `--emboss` operand threads into `bristleTipScript`'s solid arm; without it the four deposits would be identical):

| Emboss | `meanAbsDelta` | `maxAbsDelta` | `p95AbsDelta` | `digestPigment` | reliefMean / reliefPeak |
|---|---|---|---|---|---|
| 0 | **0** (exact) | **0** (exact) | 0 | `bf4f0214` | 0 / 0 |
| 1 | 8.507691 | 32.737 | 29.2264 | `569dc5da` | 9.3679e-5 / 0.02913 |
| 2 | 10.59056 | 32.8814 | 30.1582 | `c8fcee5a` | 1.8736e-4 / 0.05826 |
| 5 | 10.98632 | 33.5966 | 30.9456 | `b31892a5` | 4.6840e-4 / 0.14563 |

Strictly monotone 0 < 1 < 2 < 5; four distinct pigment digests; Emboss 0 renders the shipped neutral output exactly (the study block is gain-gated).

### Live ↔ committed parity — structural bars PASS; byte-exact screen pair recorded as evidence (ruled)

- **Scoped marker pair (bar):** `directMarkerDigest` **`007e0742`** == `layerMarkerDigest` **`007e0742`** — the direct stamp and the layer's fourth-pass union carry the same raw gather alpha (body/opacity/smear-free; Edge blur 0; both measured on fresh reset sheets and scoped to the stroke rect).
- **m = 0 box identity (bar):** `blendedBoxDigest` == `isolationBoxBefore` == twin box == `ce47f1c8` (see Isolation).
- **Screen pair (EVIDENCE, not a bar):** live `74253b55` vs committed `b207c69a`; diff census 50,660 bytes, max 58, p95 13.
- **Shipped-brush control (EVIDENCE):** the untouched `bristle-round` brush through the identical open-layer path: live `93899ced` vs committed `cd816244`; 38,647 bytes, max 48, p95 11.
- **Instrument-defect note:** the plan truth's "live screen digest equals committed screen digest" clause is **not met byte-exactly** and is superseded by the orchestrator's structural parity law. Byte-exact screen equality is not an engine invariant (half-float storage + display reconstruction): the shipped brush fails the same byte-exact test by the same class of delta. The honest instruments are the two structural bars (pointwise coefficient mix; the identical union expression in `displayLayerFS` and the commit pass, pinned in `solidMarker.test.ts`) plus the recorded screen pair and shipped-brush control.

### Tip law (frozen sampling, mask-carried dots) — Q1 declared h8x state, recorded

Sweep: `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep gjh-solid-q2b-verify --brush bristle-solid --texture wc/default-bristle-solid` → exit 1 with the **pre-declared Q1 (261206-bz1) h8x sparse-mask class**; no tip-law file, bar or baseline was edited.

- **BAR-BEAD-GONE: PASS** at every cell — anchored `beadWindowPeakR` **0.0000** ≤ 0.5 (shipped arm bead 0.7902 behavior; s256 waiver printed because the shipped topPeakR 0.1281 < 0.4).
- **BAR-ACROSS: PASS where the profile exists** — behavior bands **1** / duty **8.76** (ratio **−78.0 %**); s64 bands **2** / duty **2.64** (**−57.4 %**); s256 bands **3** / duty **13.61** (**−82.5 %**); s1024 bands 0 / duty 0 is the declared collapse (**−100.0 %**).
- **BAR-CONTINUITY: declared class** — the anchored runs are shorter than the shipped arm at every cell (inherent to the frozen 261203-h8x anchored law, declared pre-change in Q1). The exact failing-key set (10 keys, from `/tmp/gjh-tiplaw.log`):
  1. behavior `tipAlongRuns.median` 0 px < committed pre-change baseline's 2 px
  2. behavior `tipAlongRuns.max` 0 px < 3 px
  3. s64 `tipAlongRuns.median` 0 px < live off's 2 px
  4. s64 `tipAlongRuns.max` 0 px < 3 px
  5. s256 `tipAlongRuns.median` 0 px < live off's 6 px
  6. s256 `tipAlongRuns.max` 0 px < live off's 208 px
  7. s1024 `tipAlongRuns.median` 0 px < live off's 15 px
  8. s1024 `tipAlongRuns.max` 0 px < live off's 142 px
  9. s1024 `tipBands 0` — the anchored across profile collapsed
  10. s1024 `tipAcrossDuty 0.00` — painted nothing
  - **The failing KEYS match the Q1 declared set exactly** (the same 8 continuity readings + the two s1024 collapse keys). The numeric comparisons differ from Q1's table because the moved cell's shipped arm now carries the NEW mask (the sweep's "off" arm is the live new-mask deposit): s64 median 2 (Q1: 1), s256 max 208 (Q1: 4), s1024 median 15 (Q1: 17) and max 142 (Q1: 48). BAR-TIP-PERIOD is UNOBSERVABLE at every cell (window < 2·L·halfW) in both eras; BAR-SHIPPED-DEFECT is n/a (non-default cell); BAR-REPLAY/BAR-IDENTITY pass.

### Existing-brush identity, determinism, guard — PASS

- `neutral-identity` vs its committed baseline: **PASS, 12/12 fields equal**.
- `watercolor-50` (1080) vs its committed baseline: **PASS, 12/12 fields equal**.
- `compare.mjs gjh-mixed --other gjh-mixed-det`: **PASS, 12/12 fields equal**.
- `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines`: **empty** before and after the whole matrix — no committed baseline refreshed.
- Guard mutation check: appending one byte to `baselines/neutral-identity.json` turns the git-status clause **red** (mutation detected); restoring from the `/tmp` backup returns it **green at rest**.

### Cost — VALID instrument, both bars PASS

The previous cost instrument was **vacuous**: 10-render samples read `[0, 0, 0.01, 0.01, 0]` ms → median 0.000 at 1080² and 2K, implausible for a full display draw. Under the orchestrator ruling it was reworked in `probe.ts`:

- **Method:** 5 samples × **batch 150** forced full display renders per scenario; each render sets `dirtyAll = true`, calls `render()` and `gl.finish()`; every batch ends with one **1×1 `readPixels`** round-trip on the default framebuffer, so the sample is a completed frame even if `finish` is only a flush; one warm-up render + sync precedes the clock.
- **Draw-work control:** the same batch with `dirtyAll = false` (`render()` early-returns). `controlValid = median(dirty) > median(no-op)`. All three report blocks carried `controlValid: true`.
- **Precision:** per-render ms at 6 decimals (µs resolution) plus integer µs; never rounded to the old 0.001 ms.

| Capture | Samples (ms) | Median | No-op control median | Work delta | Bar | Verdict |
|---|---|---|---|---|---|---|
| `gjh-mixed` @1080² | 0.174667 / 0.178 / 0.171333 / 0.174667 / 0.17 | **0.174667 ms (175 µs)** | 0.004 ms | 0.170667 ms | 8.3 ms | **PASS** (2.1 % of bar) |
| `gjh-cost-2k` @2048² | 0.683333 / 0.616 / 0.612 / 0.617333 / 0.62 | **0.617333 ms (617 µs)** | 0.005333 ms | 0.612 ms | 16.7 ms | **PASS** (3.7 % of bar) |
| `gjh-twin` @1080² (pair-only, neutral program) | 0.158 / 0.158667 / 0.154 / 0.156 / 0.152667 | 0.156 ms | 0.003333 ms | 0.152667 ms | evidence only | valid |

The dirty-vs-no-op delta proves the display draw executes (the old 0.000 readings were deferred command submission, not a skip). Cost fields remain additive and outside `compare.mjs`'s FIELDS.

## Pin Blast Radius (applied; none deleted silently)

- **`surfaceLaw.test.ts` retired into `solidMarker.test.ts`** (551 lines removed, 812 added): the neutral byte-identical pins (emboss block present in displayFS/displayLayerFS; no study tokens — token list grew `uMarker`/`uSolidGain`/`uSolidLive`/`uLayerLaw`), the generator's surface-gated-empty-fallback pin, gather tooth-gate/permutation and brush-strict binding pins, and the Solid Bristle calibration constants carried forward; the new law pinned: nine-member `LayerId` with `marker` after `lastTouch`, seven pool-0 formats with the marker SIXTH (last-touch FIFTH, cover SEVENTH and last), the travel/snapshotLayers/docTargets positions, capture/restore + re-derived `markerContent`, the two write-path laws (direct `bristleMarker` stamp `o0 = vec4(g.alpha, …)`, blend ONE/ONE_MINUS_SRC_ALPHA, never `uCoverTarget`; the merge union with no bindLayerAlpha/lateralWeight), the three-attachment layerFilm + `o2 = vec4(0.0)` clear, display picks, unit 14 (`uMarker`) / unit 15 (`uLayerLaw`, layer arm only), the ≥ 16-unit boot assert, and the retired-boolean count gate (`surfaceLaw` in Engine.ts code = 0).
- **`liveSeed.test.ts`**: both `captureSheet` return pins carry `markerContent: this.markerContent`.
- **`coverageLifecycle.test.ts`**: `LayerId` literal, formats literal, `snapshotLayers` literal, travel literal, three `toBe(6)` → `toBe(7)` with the equality chain intact, and the layerFilm allocation literal → the THREE-attachment `[HALF_FLOAT_R, HALF_FLOAT_R, HALF_FLOAT_R]`.
- **`lastTouch.test.ts`**: union/formats/snapshotLayers literals (last-touch stays FIFTH; its fourth/fifth-entry pins pass unchanged).
- **`relief.test.ts`**: `LayerId` union literal. **`scattering.test.ts`**: the exact allocateHistory formats literal, the exact snapshotLayers return literal, the comment retarget to `solidMarker.test.ts`; the cover-last `endsWith` pin passes unchanged.
- **`emboss.test.ts`**: the display bind list → `[0..15]` (units 14/15 join; the bind-collision law is pinned by the test).
- **`edgeBlur.test.ts`**: `${STROKE_LAYER_BLUR}` interpolations 4 → **5** (the fourth merge pass), `edgeBlurUniforms(` calls 4 → **5**.
- **`brushes.test.ts` + `aquarelleBrushDefaults.test.ts`**: the bristle-solid bag's `textureId` is `wc/default-bristle-solid`; the bundled-tips pin now asserts FIVE bundled tips + TWO procedural (bristle-round, bristle-acrylic); the defaults-table textureId flows through.
- **`builtinBrushTips.test.ts`**: the 22-count pins → **23** (manifest length, unique id/name sets, loaded count, mask entries, skipped list, port-call counts); the DERIVED 21-count pins → **22** (wrong-length-asset and null-answer skips); the first-entry pin is `{ id: 'wc/default-bristle-solid', name: 'Solid Bristle' }` with every Wootha pin kept as strict. **`aquarelleBrushCatalog.test.ts`** and **`brushLibrary.test.ts`**: `loaded` 22 → **23**. **`builtinBrushTips.ts`**: doc wording 22 → 23 bundled tips (22 Wootha + the generated Solid Bristle).
- **`harness.test.ts`**: the `--texture` operand pin (bristle-tip + solid-mixed + solid-parity), the two closed-list tail pins extended past edge-blur to solid-parity, the EMBOSS-threading pins (hoisted `presetEmboss`, `resolvedEmboss = embossOverride ?? presetEmboss`, widened throw message, dispatch third argument), the synthetic edgeMemory fixture at **42 B/px** (`layerFilm 2048·2048·6`, `layerBytes 2048·2048·42`, perTexel 42, MiB **168**, clampedMiB 168, 4KRaw **672**) — the targets sum 16 + 16 + 6 + 2 + 2 = 42 = layerBytes keeps `compare.mjs`'s targets-sum invariant intact — plus the new Q2b scene/instrument pins and the reworked cost-instrument pins (batch 150, readPixels sync, control).

## Edge-Layer Baseline Observation (never refreshed)

`packages/efx-watercolor/probe/medium-engine/baselines/edge-layer-neutral.json` is the layer=false capture (`edgeMemoryTargets` all zero; `edgeMemoryLayerBytes`/`perTexel`/`MiB`/`4KRawMiB` = 0) taken under the pre-change **40 B/px** accounting. This quick never re-ran the edge-layer gate and refreshed no baseline, so the file still encodes the pre-change accounting shape. A future edge-layer run with a layer allocated will now emit **42 B/px** (the +2 B/px law channel) — recorded here as an observation for that run, never silently reconciled.

## Deviations from Plan

**1. [Ruled instrument correction] Live↔committed screen equality is not a bar**
- **Found during:** Task 3 (the previous executor stopped here).
- **Issue:** the plan's truth demanded byte-exact live vs committed screen digests; the measured pair differs (50,660 bytes, max 58, p95 13) AND the untouched shipped bristle-round brush fails the same byte-exact test through the identical layer path (38,647 bytes, max 48, p95 11). Byte-exact screen equality is not an engine invariant (half-float storage + display reconstruction).
- **Resolution (orchestrator ruling, precedent-verified):** the byte-exact pair is recorded as EVIDENCE; the BARS are `directMarkerDigest === layerMarkerDigest` (`007e0742`) and the m = 0 box identity (`ce47f1c8`), both passing. The plan truth's screen-equality clause is recorded as **not met byte-exactly, superseded by the structural parity law** (pointwise coefficient mix; the same union expression in `displayLayerFS` and the commit pass, pinned).

**2. [Ruled declared state] TipLaw sweep on the moved cell**
- **Found during:** Task 3.
- **Issue:** `--brush bristle-solid --texture wc/default-bristle-solid` exits 1 with the same 10-key class (8 `tipAlongRuns` continuity readings + the 2 s1024 collapse keys) Q1 declared pre-change for the frozen 261203-h8x anchored law.
- **Resolution:** the Q1 declared-state convention is used; `tipLaw.mjs` and every bar are untouched. The failing KEYS match Q1 exactly; the numeric comparisons differ only because the moved cell's shipped arm carries the new mask (see the Tip law section).

**3. [Ruled instrument fix] The cost instrument was vacuous**
- **Found during:** Task 3 (medians 0.000 ms at 1080² and 2K from 10-render samples).
- **Issue:** `gl.finish` per render did not serialize the GPU work, and a 10-render batch stayed under the coarsened clock resolution — the reading proved nothing.
- **Fix:** `costReport` now times 5 samples × 150 renders with `dirtyAll = true`, per-render `gl.finish`, and a batch-end 1×1 `readPixels` sync; reports per-render ms at µs precision plus integer µs; and runs a dirty-vs-no-op control (`controlValid`) that must pass before any bar claim. Validated: 0.174667 ms @1080² (2.1 % of 8.3), 0.617333 ms @2K (3.7 % of 16.7), controls 0.004 / 0.005333 ms.

---

**Total deviations:** 3 (all orchestrator-ruled instrument/bar corrections; no plan code scope change)
**Impact on plan:** the shipped law is unchanged; the gates now measure what they claim to measure. No bar was tuned down and no baseline refreshed.

## Issues Encountered

- The first executor STOPPED after Tasks 1–2 because two instruments were defective (byte-exact screen pair; 0.000 ms cost) and the tip-law sweep hit the declared h8x class. The orchestrator ruled on all three; this continuation implemented the cost fix, re-ran the full Q2b matrix (all digests reproduced identically — confirming the cost block is purely additive), committed Task 3 code only, and wrote this SUMMARY.
- No auth gates, no package installs, no dev server, no watch mode, no push.

## Studio UAT — PENDING (human needed, never done)

| Row | Scenario | Status |
|---|---|---|
| (a) | Mixed sheet — existing Medium/Watercolor strokes plus a Solid Bristle stroke: broken, dotted bristle lanes with granular deposits; existing strokes keep their exact prior look (no whole-sheet re-light) | **PENDING (human_needed)** |
| (b) | Emboss 0/1/2/5 on a solid stroke: 0 flat with no surface response; 1 visibly different from 0; 2 = the study reference look; 5 = strongest; monotone, paper lift responding too | **PENDING (human_needed)** |
| (c) | Default tip: with no user texture pick the brush paints reference-style dotted lanes (not straight continuous stripes); a picked user texture still honors the frozen anchored sampling | **PENDING (human_needed)** |
| (d) | Undo/redo on the mixed sheet: undo of a solid stroke restores the pre-stroke look exactly; redo restores it; resize and clear stay sane | **PENDING (human_needed)** |

## Next Phase Readiness

- Automated gates are green: full package suite **48 files / 1,304 passed / 8 skipped** (harness.test.ts included), build green in Tasks 1–2, identity baselines untouched.
- Ready for the artist's Studio UAT rows (a)–(d); no automated gate marks them done.
- Observation for the next edge-layer gate run: edgeMemory accounting is now 42 B/px (the baseline file still encodes the 40 B/px-era shape; never refresh it silently).

## Self-Check: PASSED

- Task commits present on HEAD: `924c07f5d`, `131f684ac`, `054e6faa7` (`git merge-base --is-ancestor` each vs HEAD).
- SUMMARY.md written at `.planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md`.
- Task 3 code files committed; `.planning` files (this SUMMARY and the PLAN checker fix) intentionally uncommitted per the finish protocol.
- Measured commits (ledger `78037af294fec7dea9cb2832332d72f18068664f` → HEAD): **3**.
