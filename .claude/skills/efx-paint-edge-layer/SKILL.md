---
name: efx-paint-edge-layer
description: EFX paint edge laws — the transient per-stroke layer behind ONE global Opacity (stored edgeFade, shown inverted 100 = opaque; the lateral Edge-transparency/falloff law is retired), the alpha law (aEff = A·cover_L, uniform glaze, no rim opening), the coefficient-space commit lerp with the live layer compositor (live = committed), the Edge blur spatial band (reach 4..16, mask-confined min pair, product-gather commit, byte-identical at 0), the feather-noise threshold law (0 clean / 20 shipped base / 40–100 dense fine breakup; neutral/extended shader permutation) and Feather falloff, and the photo-print photo opacity = brush-opacity law (full-opacity print source, print alpha = Photo opacity: uPrintOpacity / photoBaseOpacity / setPhotoBase(source, opacity)). Keywords: opacity, glaze, transparency, edge blur, feather noise, raggedness, stroke layer, edgeFade, edgeBlur, featherFalloff, fringe, zebra band, soft edge, bristle edge, rim, breakup, photoPrint, layerStrokeActive, photo opacity = brush opacity, uPrintOpacity, photoBaseOpacity, photoPrintBasePlacements, Photo opacity. Load before touching the bristle edge layer, Opacity, Noise rows, or their shaders.
---

# EFX Paint — edge layer, Opacity, Edge blur, Feather noise

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Reference detail: `references/edge-transparency.md`.

## Global Opacity, Edge blur and Noise (bristle only; Edge blur shipped 2026-11-29)

Bristle responses — every id in `BRISTLE_RESPONSE_IDS` (the Medium group:
Gouache, the five m70 defaults, Solid Bristle, Solid paint and Pen 1B; one shared
`ACRYLIC_RESPONSE_PHYSICS`, only the id/name/hint, landing bag and tip
differ) — gain two panel sections. **Paint & reservoir**: Pigment, Blend, **Opacity**
(`edgeFade`, 0..100, default 100). **Noise**: **Feather noise**
(`featherNoise`, 0..100, default 20) and **Feather falloff** (`featherFalloff`,
0..100, default 50). The legacy **Feather** amplitude row is HIDDEN in every
context (`hidden: true`, Emboss precedent): its key stays in
`AQUARELLE_GLOBAL_KEYS`, both medium records (Gouache 85) and the per-stroke
bag, and the engine still reads it, but the panel exposes no standalone row —
the feather-noise re-index owns that raggedness. Watercolor never sees these
rows and renders identically.

**Opacity is the display face of the stored transparency.** The key is
`edgeFade` (0 = opaque, 100 = fully transparent); the row renders and edits
OPACITY (`invert: true`) — 100 = opaque (the default), 0 = fully transparent —
and the panel maps back on change, so the stored keys, the medium records and
the engine keep the transparency semantics. The retired **Transparency**
section and **Edge falloff** row are GONE (`edgeFalloff` survives only as a
record key in both medium records, `AQUARELLE_GLOBAL_KEYS`, the per-stroke bag
and Reset; the global law reads no shape bias). The lateral fade read as a
zebra band wherever a stroke's edge crossed a contrasting under — that is why
it died.

**Stored `edgeFade` 0 (Opacity 100) is a branch, never a value.** A stroke with
`edgeFade === 0` (or a non-bristle tool) never allocates a layer and never draws
a merge — the shipped deposit renders byte-identically (`layerAllocated false`,
`mergeDraws 0`). Keep the predicate in `Engine.layerStrokeActive()`.
`layerStrokeActive` admits `'photoPrint'` beside `'brush' | 'blender'` (quick
261228-moi): the photoPrint reveal joins the stroke layer so the Opacity
parameter / Edge blur govern it, the merge `aEff = A·cover_L` (A = 1 − edgeFade)
is the ceiling.

**Photo opacity = brush opacity (2026-12-29, artist ruling).** The photo
print (Photo reveal / Photo spray Cmd print) carries its OWN opacity on the
SAME source-over law as the Opacity row: the print source is the
FULL-opacity photo (`photoPrintBasePlacements`, no white matte) and the
Photo opacity `o` (the `photoRevealOpacity` override, else the follow
percent the Photo opacity row shows) is the print alpha —

    ink ← ink · (1 − o·a) + photo · (o·a)      // o = setPhotoBase(source, opacity)

`o` is stored as `photoBaseOpacity`; the Medium print gather multiplies
`uPrintOpacity` into `PRINT_ALPHA` (the print's stroke-layer merge
`aEff = A·cover_L` composes on top, so a layered print carries brush
Opacity × Photo opacity), the watercolor `photoInk` / `coverageDeposit`
photo arm weight `uAmount` by it (`dabAmount`), and the bake forwards
`photoBaseOpacity` as `setPhotoBase`'s second argument (fail-closed without
`photoBaseRaster`). Never white-matte the print source again — an overridden
Photo opacity 33 % reads like a brush at 33 % over the paint (the paint
beneath stays at 67 %), not a pale photo replacing it. Detail:
`Skill("efx-paint-photo-placement")`.

**The stroke layer.** While a stroke with `edgeFade > 0` is live, its dabs
render into a transient LAYER instead of the sheet (lazy, 40 B/px: ink pair
RGBA16F, film [cover_L, lateral], relief, merge scratch). Inside the layer the
one-lerp runs unchanged and there is no settled `fixed` pool; the sheet's
cover, relief and last-touch are untouched by the stroke's paint. The layer
commits ONCE at stroke end, inside the stroke's undo transaction, before the
stroke is cleared. Every abandon path discards it; document recreates forget
it.

**The alpha law — ONE uniform film scale** (`LATERAL_WEIGHT` /
`STROKE_LAYER_ALPHA`):

    A     = 1 − amount          // amount = the stored edgeFade, 0..1
    aEff  = A · cover_L

Every texel of the stroke gets the same film factor: lowering Opacity glazes
the WHOLE mark uniformly — no rim opening, no interior plateau and no lateral
coordinate in the alpha. The cover pass still writes the lateral attachment
(`uLayerEdge`, `BRISTLE_LAYER_EDGE`, 0.9 of the footprint) but the shipped
alpha no longer reads it; do not build a new transparency law on that field
without a probe and an artist decision. The retired lateral law
(`A = 1 − amount·clamp(|across|/0.9, 0, 1)^e`) and its `edgeFalloff` shape
bias are not to return.

**The commit is a coefficient-space lerp, never a display-band mix.** Per
texel, over the stroke rect:

    film_out   = mix(film_sheet, film_layer, aEff)        // component-wise absorbs + S
    ink        = film_out − fixed                         // storage form
    cover_out  = 1 − (1 − cover_S) · (1 − aEff)           // the union
    relief_out = relief_S + aEff · relief_L

Two exact endpoints skip the mix (aEff ≈ 1 writes the layer raw, ≈ 0 copies the
sheet). Three passes write the sheet's WRITE halves and the rect is copied
back — never a swap. Averaging reconstructed Kubelka-Munk reflectance bands
(the retired band/Levenberg-Marquardt encoder) produced the pale lavender
fringe; no band or display-space mix may re-enter.

**Live = committed.** While a layer is open the live compositor binds
`displayLayerFS`: the SAME coefficient mix pointwise, then one display
reconstruction. Exports bind `displayFS` and never see the layer samplers, so
capture, cache and bake stay layer-blind. The merge is pointwise, so the
layer's own feather noise and grain survive verbatim.

**Layer cover ≠ sheet cover.** The layer's cover smear is suppressed: its cover
is the stroke's own film, not a pull toward the under; colour pickup rides the
layer's ink. The sheet path keeps the shipped smear arm.

**Edge blur — the stroke-layer spatial band (bristle only, UAT approved
2026-11-29).** Two paint-group rows after Opacity: **Edge blur** (`edgeBlur`,
0..100, default 0) and **Edge blur falloff** (`edgeBlurFalloff`, 0..100,
default 50). Both ARE medium-record keys (persisted like `edgeFade` and
`featherNoise`, carried by the per-stroke bag, restored by Reset through the
record spread). Edge blur 0 is a structural branch: it opens no layer by
itself, `uBlurOn` is 0, every helper returns its raw sample, and the render is
byte-identical. Blur alone opens the layer (`layerStrokeActive` is
`edgeFade > 0 || edgeBlur > 0`, same smoothRelief / brush / bristle guards).

The law is a SPATIAL redistribution of the layer film, never an alpha ramp (the
retired lateral opacity law stays dead). One `STROKE_LAYER_BLUR` snippet is
instantiated per consumer because the layer samplers are bound under different
names (`uCoverL` in the merge programs, `uLayerCover` in
`displaySource(true)`); it is consumed by the three merge shaders and
`displaySource(true)` only — `displaySource(false)` (exports/bake) carries no
reference, because the commit already wrote the blurred result into the sheet.

    reach = 4 + 12·falloff              // document texels: 4 at 0, 16 at 100
    m(p)  = clamp(2·(1 − mean9(cover, reach)), 0, 1)
    pair  = min(m(p), m(tap))           // the blur is CONFINED to the band
    radius = amount · 24                // document texels
    contribution = blur(a0 · channel0)  // D-05: the PRODUCT, never blur(a0)·blur(channel0)

`m` is a distance-to-edge proxy built from the raw cover: 1 at the silhouette
and outside, decaying to 0 about `reach` texels inward. `min` makes a zero-mask
interior exchange NOTHING with the band — the mean pair `½(mC + mT)` let a band
tap drag the core at half weight, which read as a whole-brush blur on a thin
stroke (the 2026-11-29 live report). The pairs and weights are symmetric, so
the operator is exactly mass-conserving and every output is a convex mix (no
peak rises). Every committed channel (absorbance A/B, scattering S, relief) is
the blurred raw PRODUCT; `slbCover` is the blurred raw cover and the ONE weight
(`aEff = lateralWeight · slbCover`) for the sheet attenuation and the cover
union. `blur(a0)·blur(c0)` is FORBIDDEN — it measured −9.9 % stroke absorbance
(D-05).

Falloff is DEPTH, never strength: 0 = a tight ~4-texel edge softening, 50 =
~10, 100 = ~16 with a byte-identical core. The amount sets the kernel INSIDE
that band. The commit rect grows by `ceil(radius) + 1` per side, clamped to the
sheet, and `touch(expanded, false)` runs BEFORE the merge so the spill is in
the undo snapshot without waking the sim; out-of-sheet taps are DROPPED, never
clamp-to-edge (which would duplicate the border paint).

Live = committed: `displayLayerFS` evaluates the same helpers with its own
uniforms, and the live layer block gates on the blurred cover (`> 1e-4`) so the
spill renders live too. Probe: `probe/medium-engine/edgeBlur.mjs` — nine bars
over the thick scene plus the `--band 48` thin cell: (a) neutral, (b) knob
echo, (c) foot widening, (d) deep-tail growth with falloff, (e) mass within
5 %, (f) footprint/spill, (g) core identity, (h) thin-core preservation, (i)
falloff-0 visibility. The core identity is measured on the committed FILM over
the exact-zero mask region; the display reading is over that region eroded by
one texel (the shipped 5-tap `uFilmBlur` polish reads one texel outside it) and
may never exceed 1 LSB.

**Feather noise — the shipped threshold law (UAT approved 2026-11-27;
footprint and dense-breakup laws re-shaped 2026-11-28, UAT approved).** The
slider is re-indexed around the shipped look: **0 = clean edge**, **20 = the
shipped base (default)**, 40 light, 60 medium, **100 full breakup**; linear
between anchors. In `bristles.ts`:

    featherEdgeClean(n) = smoothstep(0, 0.2, n)      // 0 at 0 -> clean; 1 from 20 up
    featherNoiseDrive(n) = clamp01((n - 0.2) / 0.8)  // 0 at 20; 1 at 100

At 0 the shipped raggedness is scaled away (`featherShift *= uFeatherEdgeClean`)
and the rim paper tooth is calmed (`rimClean`), so the mark follows the smooth
bristle silhouette. Above 20 the raggedness is fully restored and the breakup
runs. The breakup is a THRESHOLD law in the gather — a texel is inked at full
carried paint or open paper, never a paler deposit — and the mark KEEPS THE
BRUSH'S ORIGINAL FOOTPRINT at every slider value: the lateral front rides the
silhouette at full drive instead of moving inward, and the strong erosion is
a DENSE, FINE perforation across the whole body — a network of small holes
that keeps the mark connected, never a smooth straight core and never a few
big bites:

    uN       = clamp(lateral / BRISTLE_LAYER_EDGE, 0, 1)   // the SAME lateral coordinate
    front    = mix(0.88, 1.00, drive) + cloudMix(css) * 0.30
    envelope = smoothstep(front - 0.04, front + 0.04, uN)
    featherShift += uFeather * LIFT * envelope            // rim fray (no inward collapse)
    featherShift += uFeather * LIFT * band * spray        // contained fringe specks
    carve    = clamp(cloudMix(css * 2.5 + 89.0) * 4.0 + 0.5, 0.0, 1.0)
                 * (1.0 - smoothstep(0.70, 0.90, uN))     // rim taper: never the silhouette
    featherShift += uFeather * LIFT * drive * carve * 0.65 // dense fine hole network at full drive
    featherShift -= uFeather * LIFT * envelope * 0.90 * spike
    featherShift -= uFeather * spike * reach              // sparse peaks cancel erosion
    featherShift = max(featherShift, shippedShift)       // never paint beyond the base mark

`cloudMix` is THREE fixed document scales — 20 / 60 / 200 px — of a four-octave
rotated value-noise fractal, mixed 0.40 / 0.33 / 0.27; the carve is a fourth
sampling of that same field at the document scale. (The Solid Bristle corner
tip fade reuses this same `cloudMix` field on the chip's along-ends — governed
by `Skill("efx-paint-solid-bristle")`.) The footprint floor lets the
chips and the carve shape the interior but never paint beyond the base
silhouette. Gate: `uFeather > 0` (Feather 0 inert). NEVER a depth fade, a front
that moves inward with the slider (it shrank the mark and was rejected), a
single smooth erosion field (the rejected "noodle" shrink), a smooth straight
core with a spared middle band (the rejected 2026-11-28 second cut — the core
must carry the same dense holes as the rest) or a uniform fine chip field (the
rejected "animal fur"); the 3-noise mix is the approved character.

**Feather falloff** reuses the same shape language: ONE exponent map
(`edgeFalloffExponent`, `2^(2·b − 1)`, 0.5 = shipped, `pow` skipped at exactly
0.5). It shapes the rim opening only — never the noise drive and never the
global opacity alpha.

**The permutation is the identity mechanism.** `bristleGatherSource(extended)`
is the ONE generator: the NEUTRAL gather is the pre-change source; the EXTENDED
gather carries the law and its uniforms. `Engine.gatherProgram()` compiles the
extended programs LAZILY on the first draw where drive > 0, clean < 1, or
featherFalloff ≠ 0.5. At slider 20 + falloff 50 the neutral program runs, so
the default render is byte-identical to the pre-change baseline by
construction. Never make the law unconditional.

The two laws compose because the stroke-layer commit is pointwise.

## Seams and files

| Concern | File |
| --- | --- |
| Edge stroke layer lifecycle | `playground/Engine.ts` (`layerStrokeActive`, `ensureLayer`, `openLayer`, `commitLayer`, `discardLayer`, `mergeStrokeLayer`, `bindLayerAlpha`) |
| Global-opacity alpha / live layer display | `shaders.ts` (`LATERAL_WEIGHT` = the uniform `lateralWeight(amount)`, `STROKE_LAYER_ALPHA`, `bristleCoverLayerFS`, `strokeLayerMergeFS`, `strokeLayerCoverFS`, `strokeLayerReliefFS`, `displayLayerFS`), `bristles.ts` (`BRISTLE_LAYER_EDGE`) |
| Edge blur law (spatial band, live = committed) | `shaders.ts` (`STROKE_LAYER_BLUR`: `slbMask` reach ramp, `slbPair` = `min(mC, mT)`, `slbCover`, `slbProduct` = the blurred raw product; the four consumers — the three merge shaders + `displaySource(true)`; `displaySource(false)` free of it), `Engine.ts` (`EDGE_BLUR_RADIUS_MAX` 24, `EDGE_BLUR_REACH_MIN` 4 / `EDGE_BLUR_REACH_MAX` 16, `edgeBlurUniforms`, `layerStrokeActive` OR-gate, the expanded commit rect + `touch(expanded, false)`), `edgeBlur.test.ts` |
| Edge blur rows / records / probe | `aquarelleParamVisibility.ts` (the `paint` rows `Edge blur` / `Edge blur falloff` after Opacity), `params.ts`, `mediums.ts` (twenty keys), `aquarelleRecordState.ts`, `AquarelleGlobalsPanel.test.ts`, `probe/medium-engine/edgeBlur.mjs` (nine bars) + `probe.ts` (`--band`) + `compare.mjs --edge-blur` |
| Opacity/noise rows / records / payload | `aquarelleParamVisibility.ts` (the `edgeFade` row = **Opacity** in the `paint` group under Blend (row key `pickup`), `invert: true`; the `noise` pair; the legacy `feather` row is `hidden: true`; the `transparency` group is retired), `aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, defaults), `params.ts`, `mediums.ts` (`edgeFalloff` is a record-only key) |
| Feather-noise threshold law / permutation | `shaders.ts` (`bristleGatherSource`, `FEATHER_CLOUD`, `FEATHER_LAW_BODY`), `bristles.ts` (`featherNoiseDrive`, `featherEdgeClean`, `edgeFalloffExponent`, `FEATHER_NOISE_NEUTRAL`, `FEATHER_NOISE_LIFT`), `Engine.ts` (`featherLawActive`, `gatherProgram`, `bindGather`) |
| Opacity probe | `probe/medium-engine/` (`edge-layer` scenario, `baselines/edge-layer-neutral.json`, `compare.mjs --edge-structural`); the retired `--falloff-sweep` cannot separate shapes under the global law |
| Feather-noise probe | `probe/medium-engine/featherNoise.mjs` — the five-state sweep (slider 0 / 20 / 40 / 60 / 100 × Feather 85 / 0) and its six bars |

Known caveats:

- The ONE global Opacity is bristle-only, and stored `edgeFade` 0 (= Opacity
  100, the default) is a structural bypass. `edgeFalloff` is a retired record
  key — no transparency shader reads it. Lowering Opacity glazes the whole
  stroke uniformly; a lateral fade/falloff cannot be expressed by this law and
  was rejected live (the zebra band) — a new lateral control needs a new
  artist decision and a probe. The Edge blur IS that sanctioned lateral
  control: a SPATIAL band law (reach 4..16, `min` pair), never an alpha ramp.
  Do not restore the mean pair — it drags the core and reads as a whole-brush
  blur on a thin stroke (the 2026-11-29 live report). The layer is transient:
  capture, cache, export and bake are layer-blind and see only the merged
  sheet; undo/redo ride the stroke's own transaction. Layer memory is 40 B/px
  measured (≈160 MiB at 2048²).
- The stroke-end merge is pointwise in coefficient space, so the layer's own
  feather noise and grain survive verbatim — any future band fit or spatial
  pre-encode would smooth them.
- The legacy Feather row is hidden on purpose: the feather-noise slider owns
  the edge raggedness (0 zeroes it, 20 = the shipped base, 20+ breaks it up).
  Do not un-hide the row or add a second edge-noise control without a new
  artist decision. Feather noise is threshold-only — never a depth fade or a
  band/reflectance mix — and the slider-20 neutral program must stay
  byte-identical to the pre-change gather.

## Verification gates

- Opacity identity: `probe/medium-engine --gate edge-layer-neutral` +
  `compare.mjs --edge-structural` — stored-edgeFade-0 (Opacity 100) digests
  identical, `layerAllocated false`, `mergeDraws 0`
- Opacity uniformity: at stored `edgeFade > 0` the committed stroke reads ONE
  uniform alpha across its cross-section (no rim opening, no core plateau);
  the retired `--falloff-sweep` no longer separates shapes
- Opacity live rows: Opacity 100 inert (default look); ~50 glazes the whole
  mark uniformly over paper and over a committed base (no zebra band, no
  white fringe); Opacity 0 fully transparent; undo/redo one edit;
  leave/reopen + forced re-render parity
- Edge blur law: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/edgeBlur.test.ts` plus `node
  packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep <gate>` —
  NINE bars: (a) neutral byte identity + structural zero-pair, (b) knob echo,
  (c) foot widening + positive spill, (d) deep-tail growth with falloff,
  (e) mass within 5 %, (f) footprint/spill, (g) core FILM identity over the
  exact-zero region (display ≤ 1 LSB on the 1-texel-eroded reading),
  (h) thin 48 px core preservation at blur 100 / falloff 100,
  (i) falloff-0 foot ≥ 2 texels. Live rows approved 2026-11-29: falloff 0
  softens the contour, 50 a moderate band, 100 a deep band with a crisp
  middle, the 0→100 sweep widens progressively, and the previous rows
  (live = committed, over a committed base, undo/redo, no stall, Opacity 50
  composition) still hold
- Feather-noise probe: `probe/medium-engine` five-state sweep
  (`featherNoise.mjs`) — slider 20 / falloff 50 digests byte-identical to the
  pre-change baseline, slider 0 differs by design, driven states never exceed
  the base footprint and never fall below it when clean, the core erodes
  progressively with a surviving spine, footprint ≥ 80 % of base, Feather 0
  inert
