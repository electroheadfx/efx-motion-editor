---
spike: 009
idea: bristle-strand-engine
name: representation-bakeoff
type: comparison
validates: "Given a scripted acrylic stroke with N strand identities and a fixed per-stroke seed, when the deposit is carried by (a) replay-time arc strips, (b) an arc-length 1D field keyed on (across, arc) with clump identity, (c) per-strand accumulation targets, or (d) instanced strand quads, then each candidate is judged on identity across overlapping dabs, determinism, the four missing properties (load, start/end taper, merge/split, strand sheen), live/replay fit and per-dab cost"
verdict: CLOSED (2026-12-04) — per-dab gather ceiling reached; a stroke-space carrier is required (VERDICT §18). 009a approved representation (b); 009b + 009d done (density, hairs, taper; additive sheen). Step 0 refuted §11 cause 3 and replaced the scalar band gate with like-for-like stroke width + along/across anisotropy. 009c/009e superseded by spike 010
related: [007, 008, 010]
tags: [webgl2, acrylic, bristles, strands, representation, carrier, spike-009, closed]
---

# Spike 009a — Bristle-strand engine: representation bake-off

Base: dev `328d97878` (2026-12-03). Workbench copy of
`packages/efx-watercolor/src`; the main tree is untouched. No shipped change.

009a was the review stop the artist asked for (winning structure,
identity/determinism/cost, the expressibility matrix, the reference
side-by-sides). The review approved representation (b) and directed 009b +
009d: density + structured hairs + taper, and the additive strand sheen, each
with a reference side-by-side. They are delivered; 009c (scale invariance)
and 009e (packaged-build identity/parity/cost) remain.

## What this spike tests

The artist's reference (`reference/brush-emboss.png`) is real fibre paint:
separate wide ribbons with their own deposit, start/end falloff, merging and
a glossy crest. Spike 007 measured a 6–10× thread-scale and a ~20×
highlight-contrast gap against the engine's 1–2 px lanes. Spike 008
invalidated the tip-advection field for the look. This spike asks which
structure can carry **per-strand identity** through the engine's per-dab
pipeline — not whether the field can be made denser.

The four properties the field must express: per-strand load, start/end
taper, merge/split, and a strand-level highlight. The five project gates in
`VERDICT.md` are the artist's: the expressibility matrix, reference-matched
renders, controls and lineage, carrier mapping, and cost/lifecycle.

## Research

- **Rebelle 8 Pro (not 7)** ships particle bristle brushes: individual
  strands that spread, blend, pick up pigment and respond to pressure and
  colour independently; strands vary and influence one another; per-strand
  density/thickness/shape/behaviour and impasto. (Escape Motions, 2026.)
- **Krita's bristle engine** draws independent bristle trails from the tip's
  bristle map; Density changes the bristle population, Scale changes the
  spacing (a wider brush can read sparser), Random Offset perturbs each
  trail, Ink Depletion fades paint over the stroke, Soak Ink lets bristles
  pick up colours from what they touch. The engine samples the stroke into
  segments and rotates the bristles with the segment angle.
- **Gustav** ("bristle strips" in the 2026-12-02 note) could not be
  substantiated by a web search; it is not used as evidence here.
- **Prior engine evidence**: 007's post-verdict probes already painted a
  "real fibre" scene as K independent full brush strokes per ribbon
  (`results/fiberbrush.json`, `fibertaper.json`, `fibercohesion.json`,
  `fiberv04.json`): 2.4–15 s per composite stroke at 512², artist-rejected
  as separate strands/pasta. That is representation (a) in its most naive
  form, and it is why merge/ordering is a first-class gate here.

## How to run

```
node probe/run.mjs --gate neutral
node probe/run.mjs --gate refscene --flavor candidate --scene blue \
  --dry 0 --load 100 --line 0 --cell 0 \
  --strandWander 0.05 --strandWanderLen 6 --strandFill 0.86 --solid 1 --zoom 2
node probe/run.mjs --gate identity --scene blue --dry 0 --load 100 --line 0 --cell 0 \
  --strandWander 0.05 --strandWanderLen 6 --strandFill 0.86 --solid 1
node probe/run.mjs --gate cost --scene blue --dry 0 --load 100 --line 0 --cell 0
node probe/run.mjs --gate parity --scene blue --dry 0 --load 100 --line 0 --cell 0 \
  --strandWander 0.05 --strandWanderLen 6 --strandFill 0.86 --solid 1

# 009b + 009d: the exact render matrix (10 runs)
sh probe/round-009bd.sh

# build a sheet; REFUSES to write on a signature/config mismatch
node probe/make-sheet.mjs --manifest probe/sheets/009a.json
node probe/make-sheet.mjs --manifest probe/sheets/009b.json
node probe/make-sheet.mjs --manifest probe/sheets/009d.json
```

The probe bundles with esbuild and runs in headless Chrome (real WebGL2; the
2026-12-03 runs report ANGLE/Metal on the M3 Max — the earlier 009a cost
figures were SwiftShader and are labelled as such), one engine per run, paper
seed `0xc0ffee`, fixed scripts and mutation ids. Every run JSON carries its
effective config and control signature; `make-sheet.mjs` aborts unless every
arm card's signature passes (embedded and independently re-evaluated). The
reference side-by-sides are `results/side-by-side.html` (009a),
`results/side-by-side-009b.html` and `results/side-by-side-009d.html`
(self-contained, base64 crops).

## What to expect

- `neutral`: baseline vs candidate(strand off) byte-identical — acrylic
  `1379f37c / 5572b9d4 / cover f3726c85 / relief f015702d`; watercolor
  `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`.
- `refscene`: the strand field paints wide ribbons with paper valleys,
  staggered ends and merging; the baseline paints 20 fine contiguous lanes;
  the true 008 stroke-advection control paints sparse wavy noodles (paper
  0.449 blue / 0.543 pink) — the invalidation 008 measured.
- `identity`: replay byte-identical; flag-off byte-identical; a different
  per-stroke seed re-patterns the field.
- `cost`: identical draws/targets/texels; the strand field costs +34–42 %
  stroke time in SwiftShader.
- `parity`: the stroke-layer path preserves the ribbon structure (ridges
  6 @ 12.83 px both) and scales the film by the layer's own `aEff`
  (0.9657) and the relief by 0.9245. 009b: taper preserved (sheet
  0.076/0.435 → layer 0.056/0.423), mid-body paper 0/0, normalized white
  p95 1.74.
- `round-009bd` (009b): the density spawn law makes 14 clumps at 12.4 px
  (blue) and 39 at 4.3 px (pink); the valley floor makes the body solid
  (mid-body paper 0.084 → 0.000 blue, 0.000 pink); the end ratio improves
  0.284 → 0.435 blue; the hair lane changes film/height only (cover digest
  identical).
- `round-009bd` (009d): the additive glint lifts blue |shade| p95/max
  16.7/42.7 → 113/190 and luma P95 252 (reference 252); pink needs
  additive 8 (lighter pigment) for P95 223. Deposit/cover/relief digests are
  identical across the glint arms.

## Reproducing

The workbench is disposable: copy `packages/efx-watercolor/src` to
`workbench/src` at base `328d97878`, add the
`workbench/node_modules/@efxlab` symlinks to `efx-paint-host` and
`efx-spectral`, then apply `patches/shaders.diff` + `patches/Engine.diff`.
The `tip` flavor of the probe additionally imports the spike-008 workbench
copy (`008-tip-fibre-field/workbench`, gitignored) and its tracked
`probe/realmask.generated.ts`; without that copy, run the `baseline` and
`candidate` flavors only. The tip control renders are already preserved in
`results/side-by-side.html`.

## Investigation trail

1. The first render passed `--line 70 --cell 30` to the candidate too, so
   the shipped Fibers trellis modulated the strand field. Isolating Fibers
   off turned the fine lanes into the reference's wide ribbons (pitch
   12.17 px vs the reference's 12.4).
2. The first clump profile (`smoothstep(0.55,1.0)`) was too soft: the paper
   threshold cut half the core to paper. Widening the plateau to 0.92 and
   lowering the paper threshold inside the strand arm (`solid`) produced a
   solid ribbon body.
3. The per-clump wander at amplitude 0.18 pitch opened wide gaps between
   neighbours. 0.05 keeps narrow valleys and occasional merges.
4. The seed was inert: `hash21` truncates to integer cells, so a 0..1 seed
   never changes the hash. Scaling the seed into the cell
   (`floor(seed·256 + k)`) makes it re-pattern the field — a finding for
   the record.
5. The relief/sheen initially read zero because the relief and shade fields
   are bottom-up while the bbox/core came from top-down canvases. Flipping
   the GPU fields into the canvas frame restored the measurement.
6. The takeoff frontier was global; a per-clump offset staggers the end
   tips (end width ratios 0.028–0.284).
7. The raw sheet-vs-layer parity is 77/255 because the layer's `aEff`
   (Body 85 `cover_L`) scales the film; the 007 normalization gives the
   strand structure ×1.0000 with the residual concentrated on the
   partial-cover valley edges.
8. **The first tip control was mislabeled.** The 008 workbench selects its
   tip law at MODULE LOAD from the page URL (`tipmode=stroke` vs the default
   `dab`), and the 009 runner did not forward the flag. The first "008"
   render was therefore the SHIPPED dab-space tip (22 ridges @ 4.41 px,
   paper 0). The runner now forwards `tipmode=stroke&tipalong=arc&tipwrap=repeat`;
   the true control paints sparse wavy noodles (10 @ 7 px / paper 0.449
   blue; 14 @ 5.71 / paper 0.543 pink). The contact sheet is corrected,
   every run JSON echoes its effective config, and `make-sheet.mjs` aborts on
   a missing/failed signature (the arm-mismatch and hand-edited-0.9-paper
   negative tests both abort with no sheet).
9. **The reference's ribbon separation is shading, not open paper.** Its
   mid-body paper is 0.010 blue / 0.008 pink with 1–3 px bright lines; the
   009a candidate's valleys were open paper (mid-body 0.084, 7 source-px
   gaps). 009b's valley floor keeps the body continuous and moves the ribbon
   identity into the height (and 009d's light).
10. **Ridge counts depend on the window.** `measure-reference.mjs` scans the
    full crop (blue 13 @ 12.4); the engine probe scans the inset core. At
    the SAME core window the reference blue is 4 @ 24 px and pink 19 @
    4.26 px. The pink density match (4.35) is real; the blue's per-column
    count under-reads because its crest lines are intermittent.
11. **The additive glint must scale with pigment luminance.** The same gain
    lifts dark blue to P95 252 and pink only to 194; additive 8 reaches 223
    on pink. Blue at additive 8 over-brightens the body and inflates the
    paper count.
12. **Result filenames must encode every varied flag.** Two 009d arms
    (specGain 0 vs 2) silently shared a filename until specGain was added to
    the suffix; fill/wander/tap/edge/valley/end/hair/pitch are all encoded
    now.

## Results

See `VERDICT.md` (009a approved; 009b + 009d delivered). The winning
representation is **(b) the arc-length 1D field with clump identity**: all
four properties are real, merge is the analytic union of the clump profiles,
the identity is the existing bristle carrier rows, and it runs in the shipped
per-dab passes with no new target. (a)/(c)/(d) are assessed in the
expressibility matrix: (a) fails replay determinism (the along carrier
history is not in the geometry record), (c) is a storage scheme with no
sheet-space composite, and (d) passes replay determinism on paper but fakes
the merge by draw-order overdraw (the 007 pasta), so none can win the
bake-off; only (b) is rendered.

009b adds the density spawn law (`count = sizePx/pitchPx`), the valley floor
(a solid body with the ribbon identity in the height), the stronger
per-clump end stagger and the within-clump hair lane. 009d adds the
probe-only additive white glint that reaches the reference's near-white
crest on the sheet/white display. The three sheets are
`results/side-by-side.html`, `results/side-by-side-009b.html` and
`results/side-by-side-009d.html`.

## Limitations

- Only (b) is implemented. (a)/(c)/(d) are structural assessments with the
  007 composite evidence, not new renders.
- The strand seed is a probe URL value; the shipped law must derive it from
  the recorded per-stroke displacement seed (008's pattern) or a new
  recorded key.
- The per-arc load at a pixel is the last covering dab's carrier load, not
  an exact per-arc history; a monotone depletion lags by about one
  half-width. Exact history is (c)'s table.
- The additive glint reaches the reference's crest on the sheet/white
  display (modes 2/3), not in the live pigment-alpha mode 4, which keeps the
  multiplicative shade. The crest lines are also intermittent (they ride the
  height valley's flanks) vs the reference's continuous crests; a dedicated
  analytic strand normal is the remaining lever.
- The valley floor makes the default body solid; the open-valley 009a look
  (the under showing through) remains available at valley 0 but must be an
  opt-in brush mode with a UAT row over an under.
- Ridge counts depend on the measurement window (full crop vs the engine's
  inset core) and on the illumination threshold; compare pitch only within
  one window.
- The 009a cost figures are SwiftShader; the 2026-12-03 runs report
  ANGLE/Metal on the M3 Max. Re-measure the packaged build in 009e.
- The 009c size ladder (64/256/1024) is unmeasured.
- The 009a sheet was rendered before the 009b rim/hair/valley uniforms. Its
  cards are a preserved snapshot; re-running the 009a command on the current
  workbench gives the 009b rim and different valley bytes.
