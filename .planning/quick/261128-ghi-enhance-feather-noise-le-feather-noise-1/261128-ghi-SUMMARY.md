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
  - "A drive-gated BODY CARVE perforates the whole interior at full drive (threshold-only, no depth fade)"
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
  - "Strong erosion is a fourth sampling of the SAME 20/60/200 px cloud, gated by the drive, tapered off the rim (0 from uN 0.84) so the carve never eats the silhouette"
  - "The footprint floor `max(featherShift, shippedShift)` stays the last statement — no paint beyond the base silhouette"
  - "Bar 5 holds state 100 against the BASE cell (the brush's footprint at that Feather); the clean cell is held relatively, because the base look itself keeps only ~80 % of it"

patterns-established: []

requirements-completed: [FEA-FOOTPRINT, FEA-BODY-EROSION, FEA-NEUTRAL-IDENTITY, FEA-PROBE, FEA-SKILL-LAW]

coverage:
  - id: D1
    description: "At Feather noise 100 the mark keeps the brush's original footprint width while the body perforates strongly"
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

**At Feather noise 100 the mark now keeps the brush's original footprint while the body perforates across the whole interior, instead of shrinking to a fraction of its width.**

## The artist's ruling

Verbatim (2026-11-28): "Le feather noise à 100% 'shrink' trop le size du pinceau, c'est possible d'ajouter plus de noise autour pour respecter le brush size original, le 100% noise ne devrait pas réduire la taille du pinceau mais l'érodé fortement."

With a reference image: LEFT (the shipped law) = a stroke visibly narrower than the brush with a soft eroded channel; RIGHT (wanted) = the same stroke at the original width, chewed across the whole body.

## The shipped law

`bristleGatherSource(extended)` — the EXTENDED permutation only; the neutral program is the pre-change source and still runs at slider 20 / falloff 50.

    uN       = clamp(lateral / uFeatherNoiseAnchor, 0, 1)
    front    = mix(0.88, 1.00, drive) + cloudMix(css) * 0.30
    envelope = smoothstep(front - 0.04, front + 0.04, uN)
    featherShift += uFeather * uFeatherNoiseLift * envelope
    band      = exp(-pow((uN - (front - 0.07)) / 0.11, 2.0))
    spray     = clamp(max(cloudMix(css * 3.1 + 23.0), 0.0) * 14.0, 0.0, 1.3)
    featherShift += uFeather * uFeatherNoiseLift * band * spray
    carve     = clamp(cloudMix(css + 89.0) * 3.0 + 0.5, 0.0, 1.0)
                                          * (1.0 - smoothstep(0.70, 0.84, uN))   // NEW
    featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * carve          // NEW
    spikeField = cloudMix(css * 0.8 + 41.0)
    spike      = smoothstep(0.10, 0.34, spikeField)
    reach      = mix(0.12, 0.40, uFeatherNoise)
    featherShift -= uFeather * uFeatherNoiseLift * envelope * 0.90 * spike
    featherShift -= uFeather * spike * reach
    featherShift = max(featherShift, shippedShift)          // footprint floor, LAST

Calibration as shipped: carve gain 3.0, offset 0.5, sampling offset 89.0, rim taper 0.70–0.84 uN. `FEATHER_NOISE_LIFT` stays 1.4 (shared, unchanged). No new uniform, sampler, UI row, param or migration — the drive is the shipped `uFeatherNoise`.

## Probe readings

### Law cell — Size 120, Feather 85, sheet 1080

| slider | open | outer | halfW | bodyErosionPct |
|---|---|---|---|---|
| 0 | 116.00 | 127.00 | 128.00 | 0.00 |
| 20 (base) | 83.50 | 101.00 | 120.50 | 0.00 |
| 40 | 72.50 | 94.50 | 107.50 | 8.28 |
| 60 | 68.50 | 95.50 | 109.50 | 13.38 |
| 100 | 64.50 | 100.00 | 111.50 | 18.47 |

Bar 5: state 100 keeps 92.5 % of the base halfW and 99.0 % of the base outer extent. Bar 4: +18.47 points over the base, monotone 8.28 → 13.38 → 18.47.

### Size matrix — outer / halfW / bodyErosionPct

| size | n0 | n20 | n40 | n60 | n100 |
|---|---|---|---|---|---|
| 40 | 112.00 / 112.50 / 0.00 | 86.50 / 102.50 / 0.00 | 84.00 / 90.50 / 6.57 | 84.00 / 98.00 / 12.41 | 86.00 / 102.50 / 15.33 |
| 120 | 127.00 / 128.00 / 0.00 | 101.00 / 120.50 / 0.00 | 94.50 / 107.50 / 8.28 | 95.50 / 109.50 / 13.38 | 100.00 / 111.50 / 18.47 |
| 200 | 140.00 / 140.00 / 0.00 | 126.50 / 140.00 / 0.00 | 121.00 / 131.00 / 8.37 | 122.00 / 135.00 / 14.29 | 125.00 / 139.50 / 17.73 |

Feather 0: every driven state renders identical digests at every size (bar 6) — the law shapes the Feather rim, so no rim means no erosion.

### Neutral identity (bar 1)

Pre-change baselines were captured at 12:00, before the shader edit (`/tmp/medium-engine/261128-ghi-pre.json`, `261128-ghi-pre-f0.json`, copied to `v8j-base-n0-s120.json` / `v8j-base-f0-n0-s120.json`).

- Size 120 / Feather 85 / slider 20 → `d4747f82 ecfbc3d1 2e88a730 32015b19` — byte-identical to the pre-change capture.
- Size 120 / Feather 0 / slider 20 → `a0b8f0a5 6b2d3b85 26dc1348 87c7035e` — byte-identical.
- Slider 0 differs by design → `b872b55f 4f3dabaa b0c7c5a1 94083fdf`.

Crops checked (executor): at 120 and 200 the n100 mark reaches the base silhouette with the body strongly perforated (broad holes with fine specks inside — the approved three-scale character, not a uniform chip field); at 40 the width is kept and the erosion reads as specks in the interior band.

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

**3. Execution handoff.**

- The first executor returned mid-tuning (it had rendered the tuning cells but had not committed or written this SUMMARY). The orchestrator completed the remaining verification, the bar-5 re-declaration, the skill text, the gates and the commits.

---

**Total deviations:** 2 auto-fixed (a law re-declaration and a shader taper), 1 execution handoff.
**Impact on plan:** the footprint law itself is unchanged; only the probe's reference cell for bar 5 was corrected to a reachable, meaningful one.

## User Setup Required

None.

## Live UAT — UNCLAIMED (the artist's eye is the only look gate)

1. Live during a stroke at Feather noise 100 — the mark keeps the brush's width and the body is strongly chewed, with ragged holes and specks reaching the original silhouette (compare with the reference image).
2. At 40 and 60 the breakup is progressively lighter and the mark never narrows.
3. 0 is the clean edge and 20 the unchanged base look.
4. After settle and one forced re-render the committed stroke reads the same as the live one.
5. Leave/reopen a key — the stroke shows the same law.

No UAT row is claimed as passed.
