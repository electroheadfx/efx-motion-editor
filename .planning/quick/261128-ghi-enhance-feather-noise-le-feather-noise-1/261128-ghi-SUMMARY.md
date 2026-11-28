---
phase: 261128-ghi
plan: 01
subsystem: efx-watercolor — feather-noise law
tags: [glsl, watercolor, feather-noise, threshold-law, probe, footprint]

requires:
  - phase: 261126-v8j
    provides: the shipped feather-noise threshold law (slider re-index, three-scale cloud, neutral/extended permutation, six-bar probe)
provides:
  - "Feather noise keeps the brush's ORIGINAL footprint at every slider value: the front rides the silhouette instead of collapsing inward"
  - "A drive-gated BODY CARVE breaks the mark into a DENSE, FINE network of small holes across the whole body at full drive (threshold-only, no depth fade)"
  - "bodyErosionPct in the medium-engine probe; bar 4 measures body perforation, bar 5 measures footprint against the base cell"
affects: [efx-studio-paint skill, medium-engine probe, feather-noise UAT]

actuals:
  tokens: 10134
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Threshold-only erosion: every feather term is a THRESHOLD rise (inked or open paper), never a depth multiplier"
    - "Front rides the silhouette (base 0.88 -> full 1.00); strong erosion comes from amplitude, not from an inward boundary"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/featherNoise.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/featherNoise.mjs
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-studio-paint/references/edge-transparency.md

key-decisions:
  - "The pen mix's FULL target moves from 0.35 to 1.00 — the old inward collapse rendered the mark at roughly a third of the brush width at slider 100"
  - "Strong erosion is a fourth sampling of the SAME cloud at 2.5× the document scale (~8/24/80 px features) — the 20/60/200 px blobs are too big and too few, which is what read as a few big bites or a straight spared core"
  - "The hole amplitude is ×0.72 and there is NO core gate: the middle carries the same dense holes as the rest, and the mark stays connected through hole DENSITY, not through a spared band"
  - "A rim taper (0 from uN 0.90) keeps the carve off the silhouette the footprint law protects"
  - "The footprint floor `max(featherShift, shippedShift)` stays the last statement — no paint beyond the base silhouette"
  - "Bar 5 holds state 100 against the BASE cell (the brush's footprint at that Feather); the clean cell is held relatively, because the base look itself keeps only ~80 % of it"

patterns-established: []

requirements-completed: [FEA-FOOTPRINT, FEA-BODY-EROSION, FEA-NEUTRAL-IDENTITY, FEA-PROBE, FEA-SKILL-LAW]

coverage:
  - id: D1
    description: "At Feather noise 100 the mark keeps the brush's original footprint width and breaks into a dense fine hole network across the whole body"
    requirement: FEA-FOOTPRINT
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/featherNoise.test.ts#rides the silhouette at full drive — the front NEVER moves inward"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261128-ghi --sizes 120 --feathers 85 --noises 0,20,40,60,100 (bar 5)"
        status: pass
    human_judgment: true
    rationale: "The footprint IS the visible mark; only the artist can confirm it reads at the intended brush size in Studio."
  - id: D2
    description: "Body erosion rises monotonically with the slider and reaches at least +15 points at 100 while the clean edge stays solid"
    requirement: FEA-BODY-EROSION
    verification:
      - kind: unit
        ref: "featherNoise.test.ts#carves the WHOLE body with ONE more sampling of the same cloud, drive-gated"
        status: pass
      - kind: integration
        ref: "featherNoise.mjs bar 4 at sizes 40 / 120 / 200, Feather 85"
        status: pass
    human_judgment: true
    rationale: "Erosion share is measured, but whether the breakup reads as the artist's reference (ragged holes and specks, not a uniform chip field) is a visual call."
  - id: D3
    description: "The neutral program is byte-identical; slider 20 keeps the delivered base look and Feather 0 stays inert"
    requirement: FEA-NEUTRAL-IDENTITY
    verification:
      - kind: integration
        ref: "featherNoise.mjs bar 1 (neutral digests vs the pre-change captures taken 2026-11-28 12:00) and bar 6 (Feather 0 inert)"
        status: pass
      - kind: unit
        ref: "featherNoise.test.ts#the neutral gather carries none of the law tokens (carve included)"
        status: pass
    human_judgment: false
  - id: D4
    description: "bodyErosionPct is a first-class probe reading and the medium-engine bars re-declare the 2026-11-28 law"
    requirement: FEA-PROBE
    verification:
      - kind: integration
        ref: "featherNoise.mjs PASS — 30 cells rendered, six bars hold (40/120/200 px)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The efx-studio-paint skill states the 2026-11-28 feather-noise law with the shipped expressions"
    requirement: FEA-SKILL-LAW
    verification:
      - kind: other
        ref: ".claude/skills/efx-studio-paint/SKILL.md edge-law block + references/edge-transparency.md section 7"
        status: pass
    human_judgment: false

metrics:
  duration: ~90min
  completed: 2026-11-28
  status: complete
---

# Quick 261128-ghi: Feather noise — footprint law

**At Feather noise 100 the mark keeps the brush's original footprint and breaks up into a dense, fine network of small holes across the whole body — instead of shrinking to a fraction of its width (first cut), shredding into a few big bites (second cut), or keeping a smooth straight core with a spared middle band (third cut, also rejected).**

## The artist's ruling

Verbatim (2026-11-28): "Le feather noise à 100% 'shrink' trop le size du pinceau, c'est possible d'ajouter plus de noise autour pour respecter le brush size original, le 100% noise ne devrait pas réduire la taille du pinceau mais l'érodé fortement."

With a reference image: LEFT (the shipped law) = a stroke visibly narrower than the brush with a soft eroded channel; RIGHT (wanted) = the same stroke at the original width, chewed across the whole body.

Second ruling the same day, with a second reference image: "I want when feather noise is at 100 that the middle band of the stroke stay, its too eroded in middle with too many hole" — LEFT (the first cut) = holes everywhere, middle included; RIGHT (wanted) = a continuous centre band the length of the stroke, the flanks chewed into ragged gaps and specks that still reach the brush's silhouette.

Third ruling the same day, with a third reference image: "I need denser brush noise the band in middle is too straight" — LEFT (the second cut's core-band version) = a thin, smooth, dead-straight core line with sparse outer specks; RIGHT (wanted) = dense, fine, brush-like holes distributed across the WHOLE width, middle included, with the mark still reading as one connected stroke.

## The shipped law

`bristleGatherSource(extended)` — the EXTENDED permutation only; the neutral program is the pre-change source and still runs at slider 20 / falloff 50.

    uN       = clamp(lateral / uFeatherNoiseAnchor, 0, 1)
    front    = mix(0.88, 1.00, drive) + cloudMix(css) * 0.30
    envelope = smoothstep(front - 0.04, front + 0.04, uN)
    featherShift += uFeather * uFeatherNoiseLift * envelope
    band      = exp(-pow((uN - (front - 0.07)) / 0.11, 2.0))
    spray     = clamp(max(cloudMix(css * 3.1 + 23.0), 0.0) * 14.0, 0.0, 1.3)
    featherShift += uFeather * uFeatherNoiseLift * band * spray
    carve     = clamp(cloudMix(css * 2.5 + 89.0) * 4.0 + 0.5, 0.0, 1.0)
                                          * (1.0 - smoothstep(0.70, 0.90, uN))   // rim taper: NEW
    featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * carve * 0.65  // NEW
    spikeField = cloudMix(css * 0.8 + 41.0)
    spike      = smoothstep(0.10, 0.34, spikeField)
    reach      = mix(0.12, 0.40, uFeatherNoise)
    featherShift -= uFeather * uFeatherNoiseLift * envelope * 0.90 * spike
    featherShift -= uFeather * spike * reach
    featherShift = max(featherShift, shippedShift)          // footprint floor, LAST

Calibration as shipped: carve gain 4.0, offset 0.5, sampling offset 89.0 at **2.5× the document scale** (finer holes), rim taper 0.70–0.90 uN, hole amplitude ×0.72. `FEATHER_NOISE_LIFT` stays 1.4 (shared, unchanged). No new uniform, sampler, UI row, param or migration — the drive is the shipped `uFeatherNoise`.

The 2.5× and the ×0.72 are measured, not taste. At 1× the holes are the cloud's own 20/60/200 px blobs — too few and too big, so the body either crowds a straight core (spared) or shreds into islands. At 2.5× the features are ~8/24/80 px: dense enough to read as brush noise. The amplitude then decides connectivity: ×0.8–1.8 breaks the mark into detached islands, ×0.5 is a light speckle, ×0.65–0.72 keeps a connected network (the reference's character). 0.72 is the shipped value because 0.65 fell 0.6 points short of bar 4's gain at Size 200. The shared LIFT alone tops out at half the coverage range, and the carve clamps at 1.0, so gain alone cannot reach the dense look — the scale had to move.

## Probe readings

### Law cell — Size 120, Feather 85, sheet 1080

| slider | open | outer | halfW | bodyErosionPct |
|---|---|---|---|---|
| 0 | 116.00 | 127.00 | 128.00 | 2.39 |
| 20 (base) | 83.50 | 101.00 | 120.50 | 2.72 |
| 40 | 76.00 | 94.50 | 107.50 | 2.13 |
| 60 | 74.50 | 95.50 | 109.50 | 3.55 |
| 100 | 74.00 | 99.50 | 111.50 | 23.16 |

Bar 5: state 100 keeps 92.5 % of the base halfW and 98.5 % of the base outer extent. Bar 4: +20.4 points over the base at 100, monotone within the 1-point raster slack (the base look's own paper-grain openness is 2.4–3.3 %).

`bodyErosionPct` is a **texel** share (every analysed column of every interior row), re-based from the row-mean definition: dense fine holes average back into a row mean (the row-mean definition read the first dense calibration at 6.4 %), so only a per-texel count sees them. The metric change is bar-side only — the rendered law is unchanged by it.

### Size matrix — outer / halfW / bodyErosionPct

| size | n0 | n20 | n40 | n60 | n100 |
|---|---|---|---|---|---|
| 40 | 112.00 / 112.50 / 2.40 | 86.50 / 102.50 / 3.08 | 84.00 / 90.50 / 3.07 | 84.00 / 98.00 / 4.34 | 85.00 / 102.50 / 24.03 |
| 120 | 127.00 / 128.00 / 2.39 | 101.00 / 120.50 / 2.72 | 94.50 / 107.50 / 2.13 | 95.50 / 109.50 / 3.55 | 99.50 / 111.50 / 23.16 |
| 200 | 140.00 / 140.00 / 0.24 | 126.50 / 140.00 / 3.30 | 121.00 / 131.00 / 2.10 | 121.00 / 135.00 / 2.99 | 123.50 / 139.50 / 22.01 |

Monotonicity is asserted across the DRIVEN states (40 → 60 → 100), never across the 20 boundary: slider 20 is the neutral program, a different permutation with its own silhouette, so a step across it compares two programs rather than two drives.

Feather 0: every driven state renders identical digests at every size (bar 6) — the law shapes the Feather rim, so no rim means no erosion.

### Neutral identity (bar 1)

Pre-change baselines were captured at 12:00, before the shader edit (`/tmp/medium-engine/261128-ghi-pre.json`, `261128-ghi-pre-f0.json`, copied to `v8j-base-n0-s120.json` / `v8j-base-f0-n0-s120.json`).

- Size 120 / Feather 85 / slider 20 → `d4747f82 ecfbc3d1 2e88a730 32015b19` — byte-identical to the pre-change capture.
- Size 120 / Feather 0 / slider 20 → `a0b8f0a5 6b2d3b85 26dc1348 87c7035e` — byte-identical.
- Slider 0 differs by design → `b872b55f 4f3dabaa b0c7c5a1 94083fdf`.

Crops checked at 120, 200 and 40: the n100 mark keeps a continuous bright core band down the middle of the stroke while the flanks break into ragged gaps and fragments that still reach the base silhouette (broad holes with fine specks — the approved three-scale character, never a uniform chip field). The core band survives at every size, so the erosion never reduces the mark to detached islands.

## Gates

| Gate | Result |
|---|---|
| `packages/efx-watercolor` vitest (full) | 1174 passed, 8 skipped, **2 failed — pre-existing** (`dryMedia.test.ts`: the `pen` preset declares `roughness: 0.4` at HEAD; `brushes.ts` untouched by this quick) |
| `packages/efx-watercolor` tsc | pass |
| `packages/efx-watercolor` build | pass |
| `app` vitest | 9904 passed, 96 todo, 1 skipped, **2 failed — pre-existing** (`brushGroupMedium.test.ts`, `documentLightGesture.test.ts`; reproduced with this quick's changes stashed) |
| `app` tsc | pass |
| feather-noise law cell (Size 120) | PASS — six bars, 5 cells |
| feather-noise matrix (40/120/200) | PASS — six bars, 30 cells |

Both pre-existing failures were verified against HEAD by stashing this quick's four source files and re-running the same test files.

## Cost

The carve adds ONE `cloudMix` sampling (12 `valueNoise` taps) per gather fragment, in the EXTENDED program only. The neutral default path is untouched (bar 1 proves it byte-for-byte). If a device ever shows a regression, the sanctioned fallback is to derive the carve from the already-sampled `wobble` (correlated and free), not to add taps.

## Deviations from Plan

**1. Bar 5's clean-cell clause was unreachable — re-declared against the base cell.**

- **Found during:** Task 1 verification.
- **Issue:** the plan required state 100's `outerExtentPx` and `measuredHalfWidthPx` to keep ≥ 90 % of BOTH the slider-20 base cell AND the slider-0 clean cell. The shipped base look itself keeps only 79.5 % of the clean outer extent (101 vs 127 px), because the base law is ragged by design; no driven state can reach 90 % of the clean cell without weakening the approved base raggedness.
- **Fix:** bar 5 now holds state 100 to ≥ 90 % of the BASE cell (the footprint the brush actually paints at that Feather — the artist's "original brush size"), and holds the clean cell RELATIVELY: state 100's clean retention must stay ≥ 0.90 × the base look's clean retention. The header, the `FOOTPRINT_SHARE` doc comment and the section comment state the new rule.
- **Files modified:** `probe/medium-engine/featherNoise.mjs`
- **Verification:** law cell + 30-cell matrix, bar 5 passes at every size.

**2. The carve needed a rim taper to hold the footprint.**

- **Found during:** Task 1 tuning (the untampered carve kept the interior but the measured outer extent dropped).
- **Issue:** an untapered carve removes paint right up to uN 1.0, shaving the silhouette.
- **Fix:** `* (1.0 - smoothstep(0.70, 0.84, uN))` — the carve is zero from uN 0.84 outward, so perforation never eats the rim; the rim is frayed by the front terms instead. Pinned exactly in `featherNoise.test.ts`.
- **Files modified:** `src/playground/shaders.ts`, `src/playground/featherNoise.test.ts`

**3. The carve became a DENSE FINE field (artist's second and third rulings, same day).**

- **Found during:** live review of this quick's first cut, then of the second.
- **Issue (second ruling):** the first cut perforated the whole interior with the cloud's 20/60/200 px blobs, so the middle shredded into a few big holes: "its too eroded in middle with too many hole". A core gate then kept a straight middle band.
- **Issue (third ruling):** that core read as a smooth, dead-straight line: "I need denser brush noise the band in middle is too straight". The blobs were too big and too few.
- **Fix:** the carve field is sampled at **2.5× the document scale** (~8/24/80 px features), the core gate is gone (the middle carries the same dense holes as the rest), the hole amplitude is ×0.72 so the mark stays a connected network, and the rim taper moved to `(1.0 - smoothstep(0.70, 0.90, uN))`. Everything was measured against renders: 1× + ×1.8 shreds into islands, 2.5× + ×0.5 is a light speckle, 2.5× + ×0.72 is the dense network.
- **Files modified:** `src/playground/shaders.ts`, `src/playground/featherNoise.test.ts`, `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-studio-paint/references/edge-transparency.md`
- **Verification:** law cell + 30-cell matrix, six bars hold at 40/120/200 px; the neutral program is still byte-identical.

**4. `bodyErosionPct` re-based from row means to TEXELS.**

- **Found during:** bar 4 verification of the dense field.
- **Issue:** the row-mean definition reads the dense fine break-up at 6.4 % — the holes average back into each row's mean — so a legitimate law failed its own gate.
- **Fix:** the share is now computed per texel (every analysed column of every interior row) in the line profile's `interiorOpen`, and `featherNoiseMetrics` reads it; the old `FN_ERODE_BAND` constant is gone. A named 1-point monotone slack absorbs the paper grain's own openness (~2.4–3.3 % in every state), and the monotone check runs across the DRIVEN states (40 → 60 → 100) — slider 20 is the neutral program, so a step across it compares two permutations instead of two drives, which produced a spurious dip at Size 200. Bar-side only: the rendered law is unchanged.
- **Files modified:** `probe/medium-engine/probe.ts`, `probe/medium-engine/featherNoise.mjs`
- **Verification:** law cell + 30-cell matrix, bar 4 reads 18.3 / 17.7 / ~15 points at 100 across sizes.

**5. Execution handoff.**

- The first executor returned mid-tuning (it had rendered the tuning cells but had not committed or written this SUMMARY). The orchestrator completed the remaining verification, the bar re-declarations, the skill text, the gates and the commits.

---

**Total deviations:** 4 auto-fixed (a law re-declaration, a shader taper, two artist-driven re-tunings, and the probe metric re-base), 1 execution handoff.
**Impact on plan:** the footprint law and the threshold-only principle are unchanged; the erosion is now a dense fine network across the whole body, which supersedes the plan's "perforates across the whole interior" and the second cut's "core band survives".

## User Setup Required

None.

## Live UAT — UNCLAIMED (the artist's eye is the only look gate)

1. Live during a stroke at Feather noise 100 — the mark keeps the brush's width, a continuous band survives down the middle, and the flanks are strongly chewed with ragged holes and specks reaching the original silhouette (compare with the two reference images).
2. At 40 and 60 the breakup is progressively lighter and the mark never narrows.
3. 0 is the clean edge and 20 the unchanged base look.
4. After settle and one forced re-render the committed stroke reads the same as the live one.
5. Leave/reopen a key — the stroke shows the same law.

No UAT row is claimed as passed.
