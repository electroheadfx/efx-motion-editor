---
spike: 007
idea: acrylic-fiber-relief
name: emboss-fiber-lanes
type: standard
validates: "Given an acrylic bristle stroke with Fibers line 70 and Emboss 5, when the relief thickness deposit is multiplied by the film's own fiberLane (line arm), then the display's 5-tap emboss lights a per-bristle groove on every drawn thread, measurably above the same stroke at Fiber 0 and above the shipped law, without speckle, and with fibers-0 / emboss-0 / watercolor byte-identity"
verdict: INVALIDATED ✗ (the look) / law correct and safe, visually inert
related: [002, 006]
tags: [webgl2, acrylic, fibers, emboss, relief, bristles, phase-64, v2.2.0, spike-007]
---

# Spike 007: Emboss on Fiber lanes — acrylic bristle relief coupling

## What This Validates

The artist's ask (2026-12-01): in the Studio's acrylic medium the Fibers section draws
per-bristle pigment lanes, but the emboss does not show them. The competitor's look has
**every drawn bristle thread as a sculpted impasto groove with its own highlight/shadow**.
The candidate law couples the two: the relief deposit (today `uAmount · gather.coverage`)
is multiplied by the film's own `fiberLane` — the same per-bristle field that thins the
film — so a lane is also a shallower groove.

The spike answers, in risk order: (Q1) does relief × fiberLane read as embossed threads;
(Q4) what artifacts appear across brush sizes and lights; (Q2) which Fiber arms may feed
relief; (Q3) automatic coupling vs a separate Fiber-relief control; (Q5) identity, parity
and determinism.

**Verdict: the law is correct at the relief field — but it is invisible on screen.** The
grooves do follow the drawn lane (lane-scale correlation −0.54), yet the emboss's visible
lit energy is *slightly lower* than the shipped law (0.92× at 256 px, 0.69× at Emboss 20).
The relief field is already at its maximum per-bristle contrast from the thresholded
coverage; a factor ≤ 1 can only redistribute that budget, never add to it.

**The artist's reference (2026-11-30) arrived after the first verdict and closes the
question.** It shows ~13 wide, glossy ribbons across a 161 px stroke (pitch ≈ 12 px) with a
luma range of 221/255 (near-white specular highlights on dark paint). The engine's Fibers
draw ~68–256 fine lanes at 1–2 px with a diffuse emboss of p95 ≈ 9/255. The gap is the
brush/clump model and the gloss law, not the relief coupling — a 6–10× thread-scale gap and
a 20× highlight-contrast gap that no factor on the same lane can close. The competitor look
needs a coarser thread model, a real relief depth and the sheen gate. See `VERDICT.md` for
the decision, the exact minimal law, the arm rule, the artifact list and the proposed next
steps.

## Research

No external library: the repo's own laws. The stack read, in order:

| Layer | Where | What it decides |
|---|---|---|
| `fiberLane(nearest, alongPx)` | `playground/shaders.ts:1407-1412` | the film's per-bristle lane: `(1 − line·(1−hLine)) · (1 − cell·(1−hCell))`; the value arm is a separate flat-band level shift |
| the gather's fiber arms | `shaders.ts:1695-1712` | scale `cA/cB` only; **the cover/coverage is deliberately untouched** (the 2026-11-28 transparency bug) |
| the deposit's S | `shaders.ts:1879` | `uScatter · a · fiberLane(...)` — one film factor, so the lane is thinner paint of the same colour |
| `bristleReliefFS` | `shaders.ts:1938-1951` (base) | `o0 = vec4(uAmount · gather.coverage)`; additive per dab (`Engine.bristleReliefPass`), also written to `layerRelief` when an Edge layer is open |
| the display emboss | `shaders.ts:2949-2982` | one-texel 5-tap central difference on `relief`; `uReliefBump 1`, `EMBOSS_GAIN 2.3`, `EMBOSS_SHADE_MAX 1.5`; a Blinn sheen gated by `smoothstep(0.05, 0.35, c)` |
| the layer merge | `shaders.ts:2160-2162, 2342-2355` | `relief_out = relief_S + aEff · relief_L`, `aEff = lateralWeight(edgeFade) · cover_L`; the live display reads the same expression |

Competing approaches considered for the coupling:

| # | Law | Why considered | Outcome |
|---|---|---|---|
| A | `relief · fiberLane` (the brief's candidate) | the lane is a "thinner film of the same colour"; the same field should be a groove | correct but inert — factor ≤ 1, bounded by the shipped relief amplitude |
| B | `relief · mix(1, fiberLane, gain)` | test whether attenuation depth is the missing lever (gain sweeps 0.5→2) | inert; gain 2 only moves contrast into the clamped floor |
| C | normalised contrast `1 + gain·(lane − meanLane)` ("separate Fiber relief row") | restore the mean thickness and deepen the ridge/groove contrast beyond the coverage budget | restores the amplitude but the **visible** shade energy stays 0.336 (shipped 0.336); no visible gain |
| D | line vs line+cells vs +value | the minimal-arm rule | line only preserves the most relief; cells/value only thin it further |

## The Reference

`reference/brush-emboss.png` (923 × 421, the artist's 2026-11-30 competitor screenshot) is
measured by `probe/measure-reference.mjs` (macOS `sips` → 32-bit BMP → direct pixel parse;
the prompt's headless probe cannot decode the PNG before `--dump-dom`, so the measurement
lives outside it). `results/reference.json` carries the numbers:

| Stroke | bbox | luma p5 / p50 / p95 | range | ribbons across | pitch |
|---|---|---|---|---|---|
| deep blue + yellow pickup | 684 × 161 | 31 / 69 / **252** | **221** | **~13** | **≈12 px** |
| magenta | 681 × 134 | 93 / 144 / 253 | 160 | ~13 (fine gloss counted ~31) | ≈4–12 px |

The highlights are **specular — near-white on dark paint** — and each ribbon runs
continuously along the stroke, wavy, with its own bright crest and dark groove. Our
recreation at the reference's stroke scale (512², 168 px brush, Body 85, Emboss 5) is in
`results/refscene-baseline.png` / `refscene-candidate.png`: same pigment family, same stroke
height, but the engine's threads are ~1.1 px and the emboss's p95 delta is ≈9/255. The
`results/contact-sheet.html` shows the reference above the recreation at the same display
width.

## How to Run

```bash
# identity (dual engine, 512²): the neutral gate — run this before trusting any number
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate identity

# Q1: shipped vs coupled vs no-fibers control (1536², 256 px brush, Body 85)
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs \
  --gate q1 --sizePx 256 --sheet 1536 --body 85

# artifacts: 64/256/1024 px × default/raking light × arms 0/3
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate ladder --sheet 1536 --body 85

# arm rule and parameterisation
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate arms --sizePx 256 --sheet 1536 --body 85
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate gain --sizePx 256 --sheet 1536 --body 85

# stroke-layer parity (sheet path vs layer merge at edgeFade ≈ 0)
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate parity --sizePx 256 --sheet 1024 --body 85

# the reference-matched recreation (blue + yellow pickup + magenta), 512²
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate scene --engine baseline  --sheet 512 --sizePx 168 --body 85 --scene refscene
node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs --gate scene --engine candidate --sheet 512 --sizePx 168 --body 85 --scene refscene

# measure the artist's reference (outside the browser: sips -> BMP -> pixels)
node .planning/spikes/007-emboss-fiber-lanes/probe/measure-reference.mjs
```

`results/contact-sheet.html` collects the crops and both recreations; the artist's
competitor screenshot (2026-11-30) was not available at the time of writing — the
reference row is deliberately open (see `reference/`).

The workbench is a throwaway copy of `packages/efx-watercolor/src` with two files
patched; the patch is preserved in `patches/{shaders,Engine}.diff` against base commit
`bca75ee07`. The copy itself is gitignored per the conventions.

## What to Expect

- **Identity** (512², candidate vs baseline): fibers 0, fibers 0 with the contrast arm,
  emboss 0 and a watercolor stroke are all byte-identical. The law is active at fibers 70
  (digests differ) and deterministic (two runs identical).
- **Q1** (256 px, 1536², Body 85, Emboss 5): the coupled relief is visibly *thinner* (mean
  0.0167 → 0.0089) and the emboss's visible energy *drops* ~8 % (shade energy 0.336 →
  0.309; mean |shade| 2.515 → 2.506 /255). The lane-scale correlation between the film's
  drawn lane and the groove factor is **−0.54** — the grooves follow the thread, but the
  screen change is below the JND (the ×8 difference image is nearly black).
- **Ladder**: lane 1.12 / 1.92 / 6.00 px; shade energy ×0.93 / 0.92 / 1.00 (default) and
  ×0.91 / 0.89 / 1.00 (raking); sign-flip rate unchanged or slightly lower. No speckle
  or moiré is introduced.
- **Arms**: line only preserves the most relief (peak 0.0311, shade energy 0.314); adding
  cells (0.0263 / 0.309) and value (0.0259 / 0.304) only thins it. Along-stroke high-pass
  is likewise highest for line only (0.0014 vs 0.0012).
- **Gain**: automatic 0.309, contrast base 0.55 at gain 1/2/3 → 0.336/0.337/0.338; the
  shipped is 0.336. A decoupled contrast restores the amplitude but not the visible lit
  energy.
- **Parity**: the layer path's relief is the sheet path's × 0.9256 — exactly the Body-85
  `cover_L`; the normalised lane structure is × 1.0000. The merge weights thickness by
  `layerAEff`, exactly like the film.

## Observability

Every run reports: digests (transparent, white, relief), relief peak, measured stroke
width and bristle count (⇒ lane width), relief metrics (mean, across/along high-pass,
range, lane autocorrelation), and the emboss's own lit term (shaded − flat) with mean,
p95, max, texel energy, sign-flip rate and the relief↔shade gradient correlation. The
influence of the *drawn lane* is isolated by high-passing the fibers-on minus fibers-off
signature (its raw global shift is 28/255, which would otherwise swamp the lane).

## Investigation Trail

1. **The first alignment metric was wrong.** Ranking texels on the raw film-lane
   signature attributed the body-vs-rim trend to "lanes" and gave a contradictory sign.
   The fix was to high-pass the signature per column (radius 4) before ranking; the
   deciles then showed the factor falling from ~0.69 to ~0.52 as the film gets lighter,
   and the pooled lane-scale correlation settled at −0.54. Recorded because a future
   reader will hit the same trap: the fiber lane is a 5/255 modulation on a 28/255 shift.
2. **The relief is not flat today.** The `q1-relief-fields.png` panels show the shipped
   relief as a rich per-bristle mottle (the thresholded coverage), and the lane factor as
   a gentle horizontal modulation on top. The premise "the emboss is flat across those
   lanes" is true only in the sense that the *fiber* pattern is absent; the relief itself
   is already maximally thristy. This is why the multiplicative law cannot win.
3. **The contrast arm was tested to isolate "is it just amplitude?"** Base 0.55 + gain up
   to 3 restores the peak (0.0519 vs shipped 0.0476) and grows the normalised range
   (1.88× vs 1.50×), yet the visible shade energy stays 0.338 vs 0.336 — the lit term is
   dominated by the film's transmittance, not the relief amplitude alone.
4. **Emboss 20 (diagnostic, above the UI band of 5)** confirmed the ceiling is structural:
   the coupled shade energy is 0.686× the shipped and 0.48× the no-fibers control. The
   Fibers section itself already costs the emboss 20–34 % of its visible amplitude
   (texel energy ×0.80, mean |shade| ×0.66 at 256 px, Emboss 5).
5. **The spec sheen never fires at these relief depths.** `specGate = smoothstep(0.05,
   0.35, c)`; the delivered relief peaks are 0.0476 (256 px, Emboss 5) and 0.0057
   (1024 px) and 0.0897 on the recreation. The sheen is a thickness-gated crest blob, not
   a thread outline, and at the shipped band it is ~0 on all measured strokes.
6. **The two acrylic presets share one physics record.** `bristle-acrylic` and
   `bristle-impasto-hard` spread the same `ACRYLIC_RESPONSE_PHYSICS`; with explicit
   stroke params they render identically. The law's result is therefore
   response-independent; the presets differ only in their default bag (and the impasto's
   texture tip, which the probe does not load).
7. **The reference's thread period needed two methods.** The across-profile
   autocorrelation of the whole stroke is smeared by the wavy ribbons and reports a
   first local max at 32 px, which is the second harmonic; the direct per-column ridge
   count is stable: ~13 ribbons over 161 px → pitch ≈ 12 px. The magenta stroke's gloss
   adds fine maxima, so its raw count (~31) overstates the ribbons — the blue is the
   clean measurement. Recorded so a future reader does not quote the 32-px harmonic.
8. **The artist's moiré is the Fiber warp, not the coupling (isolation A–D).** With the
   displacement on (`fiberWarp 85`), the film's along-stroke energy is 3.33; with warp 0,
   same fibers, 2.07; with warp 0 and cells 0, 1.74; with no fibers, 2.58 (paper). The
   perlin displacement of the 1–2 px lattice makes the lanes wander and interfere at
   display scale. The `Fiber warp` row already exposes the control (0 removes it); the
   shipped acrylic default is 85. The coupling inherits the wavy lanes via `g.nearest`
   but does not create the moiré. Crops: `results/moire-{A,B,C,D}-strokes.png`.

## Results

| Gate | Bar | Measured | Verdict |
|---|---|---|---|
| Identity, fibers 0 | byte-identical | `e5ed3557` both, automatic and contrast arm | PASS ✓ |
| Identity, emboss 0 | byte-identical | `5f0ad053` both | PASS ✓ |
| Identity, watercolor | byte-identical | `1b269174` both | PASS ✓ |
| Law active | digests differ at fibers 70 | `73c5e10f` vs `dce8fb60` | PASS ✓ |
| Determinism | two runs identical | `dce8fb60` twice | PASS ✓ |
| Q1 field | groove on the drawn lane | lane-scale corr **−0.54**; factor 0.52–0.56 on the light lanes vs 0.62–0.69 on the dark side | PASS ✓ |
| Q1 display | measurable lit delta | shade energy ×0.919, mean \|shade\| ×0.996; ×8 diff image near-black | FAIL ✗ |
| Q1 delta vs Fiber 0 | the added law is a delta | 2.506 vs 2.515 (shipped) vs 3.831 (no fibers) | negligible |
| Reference, thread scale | match the competitor | competitor ~13 ribbons / 161 px (pitch ≈ 12 px); engine ~68–256 lanes / 70–490 px (≈1–2 px) | FAIL (structural) |
| Reference, highlight contrast | match the competitor | competitor luma range 221/255 (specular); engine emboss p95 ≈ 9/255, max ≈ 33/255 | FAIL (structural) |
| Moiré isolation (film) | displacement is the source | film along-stroke energy: warp 85 → 3.33; warp 0 → 2.07; warp 0 + cells 0 → 1.74; no fibers → 2.58 | warp is the source (pre-existing) |
| Ladder, no artifacts | no speckle/moiré growth | sign-flip 0.187→0.172 (64), 0.149→0.136 (256), 0.114→0.113 (1024); shade energy 0.92–1.00× | PASS ✓ (no new artifacts) |
| Arm rule | line only | line 0.314; +cells 0.309; +value 0.304; alongHP 0.0014/0.0012/0.0012 | line only |
| Parameterisation | a decoupled row helps | contrast 0.336–0.338 vs automatic 0.309 vs shipped 0.336 | no visible gain |
| Parity | law survives the layer merge | layer/sheet mean 0.9256 (the Body-85 cover); norm structure ×1.0000 | PASS ✓ |
| Above-band diagnostic (Emboss 20) | coupling can add energy | coupled 0.4438 vs shipped 0.647 vs control 0.9205 | FAIL ✗ |

## Limitations

- **The reference comparison is scale-only, not an engine-matched reproduction.** The
  competitor is a different brush model (few wide ribbons with specular gloss); the
  recreation matches the stroke height, pigments and the yellow pickup, not the ribbon
  model. The measured gap (thread pitch 1–2 px vs ≈12 px; highlight range 9/255 vs
  221/255) is therefore a *design* gap, not a bug in the recreation.
- The probe's strokes carry **no texture tip** (`textureId` absent), so the impasto
  preset's charcoal tip is not exercised. A textured tip adds coverage structure and can
  only make the relief noisier — the negative result stands, but the quick's UAT should
  include the real textured presets.
- The sheet is 1536² (measurements) / 1024² (recreation). Lane width is a brush-width /
  bristle-count property (`count = round(clamp(2·halfWidthPx/1.1, 40, 256))`), so the
  measured 1.1–2.7 px lanes are representative; only a much larger brush reaches the
  6-px lane (and there the per-dab relief collapses to a peak of 0.0057).
- The visible-shade metrics read an 8-bit `MODE.transparent` readback; sub-1/255 differences
  are below the quantisation and are reported as such (the ×8 difference image makes
  them visible).
- No cost/timing gate: the candidate adds two `hash21` calls per relief fragment — no new
  fetch, pass, target or draw. Cost is unmeasurable against the 5-nearest gather and is
  declared, not measured.
- The live-compositor path before the stroke-layer merge is not driven here (the adapter
  commits at stroke end); the workbench proves the relief law and the merge formula, and
  names the pointer/bake lifecycle rows in the verdict for the implementation quick, in
  the spike-006 idiom.
