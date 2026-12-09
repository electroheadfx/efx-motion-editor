---
name: efx-studio-paint
description: Studio paint engine (Physic Paint / watercolor + acrylic bristle media). The shipped compositing laws — pigment replacement with coverage, the Body cliff, the per-stroke stroke layer behind ONE global Opacity (stored `edgeFade`, shown inverted 100 = opaque; the lateral Edge-transparency/falloff law is retired), the coefficient-space merge and live/committed parity, the Edge blur spatial band (4..16 reach, mask-confined min pair, product-gather commit, live = committed), the feather-noise threshold law (0 clean / 20 base / 40–100 three-scale breakup; the neutral/extended shader permutation) and the Noise panel pair (the legacy Feather row is hidden), the Fibers section (run-lattice warp plus the drawn line/cells/value lanes, 70/30 row bands, the Reset contract), the diffuse emboss with its view-fixed Blinn sheen and the artist's paint light default (125/75/2, whole degrees; the sheet grain keeps its baked 130/38 paper light), the Solid Bristle (Medium) response — the study surface law with per-pixel marker isolation and the Emboss-driven single amplitude, the three bundled study tips, the stroke-anchored study/non-study tip samplers (deterministic, pressure-invariant, live repetition/motion-blur/pre-blur rows) and the live SolidTuning panel — live-over-committed parity, KEY = CACHE (a key opens on its committed image and strokes are never replayed), the sheet cache and re-render adoption, the capture merge, per-stroke seeds, first-paint pickup parity, cache cost — plus the seams, files, verification gates and debugging discipline for any change to what the artist sees. Load before touching the aquarelle engine, its Studio layers, the key/sheet path, the capture merge, brush/mutation recording, or any medium record.
---

<context>
## What this covers

The Studio's paint surface is ONE engine (`@efxlab/efx-watercolor`, vendored
playground engine) used by every medium: watercolor washes and the acrylic
bristle brush are parameterisations of the same deposit. The app never paints
with a second engine and never composites paint outside the engine's own laws.

Two documents own the shipped behaviour:

- this skill — the application-level laws, seams and gates;
- `Skill("spike-findings-efx-motion-editor")` — the measured spike laws
  (`references/coverage-composite.md`, `references/bristle-deposit.md`) and the
  headless-Chrome measurement harness.

If a change touches "what the paint looks like", it is governed by this skill.
</context>

<the-one-law>
## The one law: a dab REPLACES pigment

`Engine.coverageDeposit` (non-bristle) and `Engine.bristleInk` (bristle/acrylic)
both composite each dab source-over INSIDE the pigment layers:

    ink   <- ink   * (1 - a) + C * a     (attenuate the settled/mobile underlayer, add the carried pigment)
    fixed <- fixed * (1 - a)             (the SAME weight on the settled pool)
    cover <- cover * (1 - a) + T * a     (T = Body's film opacity x the carried alpha)

Consequences, and they are not negotiable:

- Paint over dried paint is a REPLACEMENT weighted by the dab's coverage `a`,
  never a product of two films. Multiplying two sheets' transmittances reads
  dark and is wrong; lerping them by their own darkness alpha reads opaque and
  is wrong.
- Across a stroke the committed base survives by exactly `1 - cover`
  (the cover channel is the union of every dab's `a`).
- The display transmittance is `ink + fixed`; the display's pigment alpha is
  `1 - min(t)` (darkness only). The retired `max(darkness, cover)` alpha term
  must not come back.
- The re-bake (`aquarelleBake`, `applyAquarelleEvents`) replays the whole
  stroke script through this same law. THE REPLAY IS THE ARBITER of the look:
  first paint must render what a re-render renders.
- **Body is ORDER, and any Body above 0 moves the WHOLE deposit into this
  composite** (non-bristle): its film weight is `bodyCurve(Body) * COVER_GAIN`
  on the `body ^ 6` curve, so a low Body deposits almost nothing — Body 25 is
  a 0.05 % film and paints BLANK (the 2026-11-21 chalk regression; probe
  `probe/chalk-deposit`). A medium record either states Body 0 (additive
  deposit: watercolor, Chalk/pastel, graphite) or a visible cover (gouache 55,
  acrylic 100). Never ship a Body on the invisible cliff, pinned in
  `mediums.test.ts`.
</the-one-law>

<edge-law>
## Global Opacity, Edge blur and Noise (bristle only; Edge blur shipped 2026-11-29)

Bristle responses — every id in `BRISTLE_RESPONSE_IDS` (the Medium group:
Gouache Round, the five m70 defaults, Pen 1B and Solid Bristle; one shared
`ACRYLIC_RESPONSE_PHYSICS`, only the id/name/hint, landing bag and tip
differ) — gain two panel sections. **Paint & reservoir**: Pigment, Pickup, **Opacity**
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
sampling of that same field at the document scale. The footprint floor lets the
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

The two laws compose because the stroke-layer commit is pointwise. Detail and
measured facts: `references/edge-transparency.md`.
</edge-law>

<fibers-law>
## Fibers — the drawn bristle trellis (shipped 2026-11-28)

The acrylic paint panel gains a **Fibers** section (bristle-only, rendered
after Noise). Four rows, all 0..100 canonical through the ONE
`toEngineParams` table; all four ride `AQUARELLE_GLOBAL_KEYS` and the
per-stroke bag:

| Row | Key | Band | Default | Law |
| --- | --- | --- | --- | --- |
| Fiber warp | `fiberWarp` | 0..100 | 100 | scales `uDisplaceAmp` = `BRISTLE_DISPLACE_AMP * warp`; 100 is the shipped seeded fBm wave, 0 the straight lattice |
| Fiber line | `fiberLine` | 0..70 | 0 | continuous per-bristle absorbance lanes |
| Fiber cells | `fiberCell` | 0..30 | 0 | the pickup field's own 6-px along cells |
| Fiber value | `fiberValue` | 0..100 | 0 | per-bristle pigment-value lanes (flat-band level) |

**The ROW band is the ONE home of the band** (the Emboss 0..5 precedent): the
engine keeps the canonical /100 mapping and honours a recorded value as-is.
Rows are `paint: BRISTLE_MEDIA` (`fiberLine` max 70, `fiberCell` max 30).

**The trellis is the run lattice.** `gatherBristle` indexes the bristles by
`nearest`, derived from `acrossLookup` — the across coordinate AFTER the
seeded three-octave Perlin fBm displacement. The fiber field is a function of
that displaced index, so every lane follows the same wavy lattice the dark
run bands use:

    hLine  = hash21(vec2(float(nearest), 91.0))                        // per bristle
    hCell  = hash21(vec2(float(nearest), floor(alongPx / uSmearPeriodPx)))
    fiberLane(nearest, alongPx) = (1 − uFiberLine·(1 − hLine)) · (1 − uFiberCell·(1 − hCell))
    g.cA *= fiberLane; g.cB *= fiberLane                               // the FILM — never g.alpha
    oB = vec4(cB·a, uScatter·a·fiberLane(g.nearest, …))                // the deposit's S rides the SAME lane
    valueLevel = uFiberValue · (1 − hash21(vec2(float(nearest), 149.0))) · 0.35
    g.cA −= uLevelA·valueLevel; g.cB −= uLevelB·valueLevel             // value arm — NO clamp

**The lane scales the FILM — absorbance AND the Body scattering S — never
the cover.** `fiberLane` is ONE declaration in the gather snippet, consumed
twice: by the gather's film scaling and by `bristleDepositFS`'s scattering
write. Scaling both is not optional: the display is Kubelka-Munk and reads
the ratio K/S. A lane that scaled K alone left S at the medium's full Body
weight, so the lane's ratio dropped and the mark read as a GRAY veil (the
artist's live report, 2026-11-28). Scaling both keeps K/S (the hue) and
thins the film, so a lane reads as less paint of the SAME colour — visible
on blank paper with no under and no pickup.

**`g.alpha` — the COVER — is deliberately NOT scaled (2026-11-28, the same
day's second live report).** The cover is not the display alpha (retired
2026-11-21); it is the base-replacement weight: the cover lerp targets
`Body · g.alpha` and the capture replaces the base by `t_base^(1 − cover)`.
Scaling it let the under show through the fiber gaps and turned Fiber line
into a transparency control: a `#f9e01c` glaze at Opacity 50 over a
`#0075ff` under went DARKER instead of paler once Fiber line reached 100.
The defect is invisible on blank paper (base = 1 ⇒ `1^(1−cover) = 1`), which
is why the fiber UAT — run on paper — shipped it. The lane is a
pigment-density texture of the SAME paint, not an opacity: the stroke keeps
its full covering, the fiber contrast lives in the film's K/S. Consequences
to preserve: at Opacity 100 on bare paper the render is unchanged (the cover
never enters the over-white display), and at Opacity < 100 the lane contrast
is lane¹ — the same contrast as at Opacity 100, scaled by the opacity (the
old lane² came from the cover being lane-scaled). A pin in
`scattering.test.ts` forbids `g.alpha *= fiber` from returning.

The value arm shifts the pigment's flat-band level in the `LEVEL_COEFFS`
direction (the same direction the carrier's per-bristle value jitter uses)
and leaves density and S alone. **Never clamp the shifted coefficients per
component**: the basis legitimately carries NEGATIVE coefficients (a saturated
yellow sits at c1 ≈ −7.4 and its large positive c0 cancels it at
reconstruction). A `max(c, 0)` zeroed those terms at the smallest non-zero
value and desaturated the mark to gray (the artist's live report at Fiber
value 1); the carrier's value jitter never clamped either. Every arm is
behind a `> 0` guard and both arms 0 return exactly 1.0, so the defaults
100/0/0/0 paint the shipped mark; `fiberWarp` 0 is a straight lattice, never
a different coverage law.

**The pickup colour lanes keep NO field of their own.** The 261126-rov live
ruling stands: the smear's per-texel weight remains
`hash21(vec2(nearest, floor(alongPx / 6)))` times wet/pickup — it inherits
the lattice's wave and nothing finer. Do not add micro-displacement to the
colour blend; the Fibers arms are the brush's own deposit texture.

**Reset contract.** The four fiber keys are NOT `MediumParamKey`s.
`AquarelleGlobalsPanel.onReset` restores the active medium record and then
appends the `DEFAULT_AQUARELLE_PARAMS` fiber values — warp 100 / line 0 /
cells 0 / value 0 — to the SAME batch, so one Reset stays one undo entry. A
new fiber key must be added there with its default.

**Gates.** `params.test.ts` pins the mapping; `aquarelleParamVisibility.test.ts`
pins the `fibers` group order (after `noise`) and the 70/30 row bands;
`AquarelleGlobalsPanel.test.ts` pins the acrylic label list, the group
headings and the Reset batch (medium record + fiber defaults);
`scattering.test.ts` pins the lane's two consumers AND that the cover is not
one (`expectNotContains(g, 'g.alpha *= fiber;')`). The laws are inert at
their defaults by construction, so no committed probe baseline changes at a
fresh session; any future change to the arms themselves needs a probe scene
and a live UAT row naming the surface (live / committed / re-render). The
2026-11-28 second report's UAT rows: Fiber line 100 over a colored under at
Opacity 50 keeps the pale translucent veil (the under is replaced in the
gaps, never shown through them); the approved Opacity-100 fiber look on bare
paper is unchanged; at Opacity < 100 the fiber contrast equals the
Opacity-100 contrast scaled by the opacity (lane¹, not the old lane²).
</fibers-law>

<emboss-law>
## Emboss and its specular sheen (shipped 2026-11-28)

**Light state.** Per paint-layer document `LightSettings` in DEGREES
(`azimuth` 0..360 wrapped, `elevation` 0..90, `intensity` 0..4), render-only:
never in a stroke payload or a params snapshot. `Engine.drawDisplay` converts
once to radians and builds the Blinn half-vector. The ONE default is the
package's `DEFAULT_LIGHT = { azimuth: 125, elevation: 75, intensity: 2 }` (the
artist's paint light, 2026-12-07/08, whole degrees). It no longer reconstructs
the light `paperLightFS` bakes into the paper, `normalize(-0.5, 0.6, 0.62)`
(≈ 129.8° / 38.45°): the sheet grain keeps its own baked paper light and only
the PAINT light follows the panel — do not "align" them without a probe and an
artist decision. The Studio never retypes the triple; an absent document light
resolves to `DEFAULT_LIGHT`.

**Thickness = the emboss map.** A document R16F `relief` field, deposited
additively per dab by `reliefFS` (watercolor: the same tip mask, dry
re-threshold, jitter and paper-tooth gate as `stampFS`) or `bristleReliefFS`
(bristle: the gather's own coverage). Brush texture and paper tooth therefore
shape the relief; pigment granulation does not. The engine-side `emboss` param
is SIGNED (negative erodes through the Lift law); the acrylic-context UI row
offers 0..5 and watercolor never renders the row.

**Shading law (one source, `displaySource`).** One document texel of central
difference, fixed `RELIEF_BUMP = 1.0` (never zoom-scaled):

    litDelta  = uLightIntensity * (dot(n, L) - L.z) * uReliefBump * EMBOSS_GAIN (2.3)
    specDelta = uLightIntensity * uReliefBump * smoothstep(0.05, 0.35, c)
                * EMBOSS_SPEC_GAIN (1.0)
                * max(pow(max(dot(n, H), 0), 16) - pow(H.z, 16), 0)
    shade     = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.0, EMBOSS_SHADE_MAX (1.5))

`H = normalize(L + V)` with `V = (0,0,1)` is built ONCE per draw in
`Engine.drawDisplay` and uploaded as ONE `uniform vec3 uSpecHalf` — never
normalized per fragment. The sheen reuses the five relief taps already
sampled; it adds no fetch, sampler or texture unit. The fold happens BEFORE
the single clamp on the ONE `shade`: `displayFS` (exports, mode 0/1/2/3/4, the
amount-0 path), `displayLayerFS` (live stroke layer), the cached-base
round-trip and mode-4 alpha inherit it by construction. **Alpha is never
scaled by the light** — it derives from the unshaded `tMin`.

**Exact neutral identity.** Flat field (both pow operands are the same
evaluation), `uLightIntensity` 0, `uReliefBump` 0, `uFlat` 1 (region pick),
or zero thickness (the block is guarded by `if (c > 0.0)`) all leave the
render identical. The zero subtraction is deliberately AFTER the exponent —
a literal `max(dot(n,H) - H.z, 0)` under a 16th power is ~1e-12 and would
never render — and `pow(H.z, g)` is never precomputed on the CPU (ulp drift
would break the exact flat-field zero).

**What the sheen can be.** A pigment/transmittance LIFT (a sheen): the
multiply compositor cannot exceed the fond, so a true additive white glint is
out of scope. The highlight is brightest on thick crests (`smoothstep(0.05,
0.35, c)` keeps thin films clean of 1-texel speckle). Per-medium gloss
(watercolor matte vs acrylic gloss) is DEFERRED — the engine has no medium
identity. `EMBOSS_SPEC_*` are calibration start values the artist's live UAT
may retune; light intensity scales the diffuse AND the sheen together, so
reduce the sheen alone only through the spec constants. UAT approved live
2026-11-28 ("excellent résultat").
</emboss-law>

<solid-bristle-law>
## Solid Bristle — the Medium response (shipped 2026-12-07/08; shared engine since 2026-12-09)

`bristle-solid` is the Medium group's eighth response: `BRUSH_PRESETS` group
`acrylic` between `bristle-fiber-soft` and `pen`, id in
`BRISTLE_RESPONSE_IDS`, sharing `ACRYLIC_RESPONSE_PHYSICS`. Landing bag: size
120 px, grain 35, load 43, pickup 100, dry 26, feather noise 5 / falloff 100,
fiber warp 50 (line/cells/value 0), emboss 1, edgeBlur 0, `textureId` =
`wc/default-bristle-solid`. The preset stays PRESSURE-INVARIANT like the study
(`pressureSize` 0; the ink concentration and film are pressure-free). The
artist's 2026-12-09 decision (quick 261209-ndg, second design) adds a REAL
dynamic size on top: the Render tab's **Pressure size** row (0..500 px,
default 200) GROWS the Solid Bristle footprint with real pen pressure —
`solidPressureRadius(brushId, amount, pressure, docHeight) = (amount/2) ·
clamp01(pressure) / docHeight` — so at full pressure the painted diameter is
the Size-set base + `amount` px (10 px base + 200 → 210 px), linearly below
it; a mouse/trackpad (no pen pressure) adds exactly 0 and paints the base.
Every other response id adds 0, and the preset exponent stays 0. The engine
adds it LAST into `brushRadius` from the sample's REAL pressure (never the
simulated speed pressure); the app cursor ring reads the SAME package export
(`aquarelleFootprintFor`). The px scale is the host-fed working height
(`Engine.setWorkingHeight` — the live layer feeds `aquarelleWorkingHeight`,
the bake adapter feeds its document height, so live = committed). The
downward taper and the saturated 0..100/0..400 variants were rejected live —
low pressure must never paint below the Size-set base. Artist UAT APPROVED
2026-12-09. Never add another pressure term to the concentration or the film
without an artist decision.

**THE SHARED ENGINE RULE (quicks 261209-fze + 261209-hck, artist UAT
2026-12-09).** All SEVEN surface bristle responses — `BRISTLE_RESPONSE_IDS`
minus `pen`: bristle-round, bristle-acrylic, bristle-impasto-soft,
bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid — paint
through the ONE engine described in this section: the surface gather
permutation, the stroke-anchored tip sampler (the study arm only for the study
crops; the shared non-study arc branch for every other bound tip), the
per-texel surface marker, the Emboss-driven surface display and the three live
rows (Tip blur / Sampling / Motion blur). Routing is the closed predicate
`isSurfaceBristleResponse` (brushes.ts), derived as `BRISTLE_RESPONSE_IDS`
minus `pen`; the Engine consults it at exactly SIX sites (motionLayerActive,
mergeStrokeLayer pass 4, gatherProgram surface selection, bristleInk stamp,
drawDisplay solidPick, drawDisplay uSolidLive) and keeps the family predicate
`isBristleResponse` at three sites (edge-layer gate + the two carrier gates) —
both counts are pinned in tests. NEVER fork the gather law per brush; per-brush
identity comes from BRUSH_PRESETS (physics, tip, feather/fiber row values, its
own Emboss row as the surface amplitude). `solidFilm` alone keeps the Solid
Bristle identity law (pressure-free film + fixed `SOLID_EMBOSS_REFERENCE`
relief), and the study arm (`uTipStudyRibbon`) stays `isStudyTipTexture`-keyed
so only the three study crops sample the study branch.

**Pen 1B exception (artist decision 2026-12-09).** `pen` stays a full bristle
response (carrier, physics, relief, edge layer) but is EXCLUDED from the
surface routing: its fine-edge identity does not need the surface features,
and the shared routing measured +40 % bake on it (159 → 222 ms; 164 ms after
the exclusion, byte-identical to its shipped pre-share look). Do not re-add
`pen` to the surface set without an artist decision.

**Bundled study tips.** `wc/default-bristle-solid` (the artist's bristle-01
crop, the default), `-02` and `-03` are 512² R8 masks derived deterministically
from the artist's square crops of the spike-012 demo tip (the committed
derivation reproduces them byte-identically). Provenance: artist-authorized
crops; the redistribution licence is a release gate. Every bundled/imported
mask is a full 512² square — the study sampler reads the whole U/V square: no
used-U fraction, no stamp-aspect constant.

**The tip sampler (`STUDY_TIP_MASK`; study arm for the Solid Bristle crops
only, shared arc + rows for every surface response).** The study crops
(`uTipStudyRibbon`) sample in the STROKE's frame (`uTipStrokeAxis`), never the
brush-rotated dab frame: the dab-invariant arc `uAlongPx - qs.y*hw`, analytic
curvature (`uTipCurvature`), one tip height per `2*uTipAlongStretch`
half-widths (size-relative). U runs along the arc, V across; LOD 0 (mips would
average the porous alpha away), threshold smoothstep(0.005, 0.22) with cull
≤ 0.004, multiplied into the gather coverage. NO phase offset and NO per-dab
hash: one path / size / direction paints ONE motif at any speed or pressure.
Non-study tips on every surface response sample on the same cumulative arc
with the chip's strip orientation (x across, y along) and the recorded `uTipRotation`,
plus three live Render-tab rows: Tip blur PRE-FILTERS the chip (a mip bias
before the stamp, never a smear of applied paint; 0..1000 linear over
SOLID_TUNING_BANDS), Sampling multiplies the along-stroke repetition
(0..5000 linear over SOLID_TUNING_BANDS), Motion blur is seven MAX taps along
the arc (0..1000 linear over SOLID_TUNING_BANDS). The chip is never stretched and never
phase-shifted per dab. Every non-surface brush keeps its exact sampler programs.

**The surface law (surface responses, `displaySurfaceFS` /
`displaySurfaceLayerFS`).** A document R16F marker (NEAREST, 7th pool-0 layer,
written by every surface-response deposit from the raw gather alpha,
smear-free; carried by the sheet snapshot, undo, capture/restore and
clear/reset/resize) isolates the law PER PIXEL: the display computes the
shipped shade and the study shade and blends by the marker, so a non-surface
stroke beside a surface-response stroke keeps its shipped relief. The study term: the engine thickness mapped at
`SOLID_FILM_SCALE`, the buried paper tooth from `paper.g` (ONE tooth drives
the deposit gate AND the lit relief; the `SOLID_TOOTH_LO/HI` band keeps the
shipped threshold's mean and spread), the hybrid preset amplitudes (relief,
shade lift, cavity, gloss, soft diffuse normals — the `SOLID_*` constants),
paper depth and body grain. The **Emboss row is the ONE amplitude control**:
0 returns the shipped shade exactly, ascending rows scale the study delta;
Bristle Solid's deposit uses the fixed reference (`SOLID_EMBOSS_REFERENCE`),
every other surface response uses its own Emboss row, and no response applies
Emboss twice. A flat / intensity-0 / zero-thickness texel stays exactly
shipped.

**Live tuning (quick 261207-hnq).** `SolidTuning` (14 values) is session
memory (`aquarelleSolidTuning`): the floating Settings sheet's Medium panel
exposes Film scale / Relief height / Shade lift / Cavity / Gloss, Along
stretch / Tip alpha low / high, Paper depth / Body grain; the Render tab
exposes Pressure size first, then the three sampler rows (linear over
SOLID_TUNING_BANDS; live on every surface response, the first row scaling the
Solid Bristle footprint only — Pen 1B keeps its pre-share path).
`AquarelleCanvasLayer` feeds the bag to
`Engine.setSolidTuning` every tick; the setter compare-gates the repaint.
Defaults are the shipped calibration; the panel is a tuning surface intended to
be removed once the values are baked — it carries NO record fields, and the
watercolor panel stays watercolor-only.
</solid-bristle-law>

<parity-rules>
## Live / committed parity (shipped 2026-11-21)

1. **Per-stroke seed.** The Studio reserves the stroke's mutation id at
   pointerdown (`onStrokeWillStart`) and seeds the engine with
   `strokeRandomForMutationId(id)` before the first dab; stroke end accepts
   that reserved id (`allocateStrokeMutation(..., reservedMutationId)`). Live
   and every re-bake then share one random stream.
2. **KEY = CACHE: a key opens on its cache and strokes are NEVER replayed**
   (artist decision 2026-11-22, supersedes the live-seed replay). The
   displayed base is the key's committed cached image; the live sheet starts
   blank. A key revisited in the SAME session uploads the exact sheet it was
   left with (`Engine.captureSheet()` / `restoreSheet()`, validated by the
   frame's script signature) — an upload, never a replay. `seedAquarelleEngine`
   stays in the package for probe/parity work; the Studio layer never calls
   it. Do not reintroduce a stroke replay under any name.
3. **The underlay is the base, never stacked.** `syncUnderlay` binds `null`
   while `aquarelleSheetSeeded`; `aquarelleBaseCompositedLive = painted &&
   (underlayApplied || aquarelleSheetSeeded)`. A BLANK first-visit key binds
   the cached image as the underlay. The underlay path (`engine.setUnderlay`,
   `t' = t_sheet x t_base^(1 - cover)`, render-only) is for every non-restored
   sheet. Never bind the base under a RESTORED sheet — that counts the
   committed paint twice.
4. **Capture: export the sheet, then merge only what it does not contain.**
   Restored sheet (`aquarelleSheetSeeded`): the exported sheet ALREADY carries
   the committed paint, so the capture merges with `base: null` — the sheet
   alone is the stored result. Blank key: the ordinary capture exports the
   transparent sheet AND `exportCanvas('coverage')` in the same turn and
   merges with `mergeBlend: 'coverage-composite'`: `t' = t_sheet x
   t_base^(1 - cover)`. Roto-owned composites (Lift punches, Apply over group
   bases) keep their `pigment-alpha` law. A re-render adopts its bake engine's
   exact sheet into the live layer (`onSheet` → `adoptSheet`), so painting
   after one re-render blends and picks up with no replay and no rebake per
   stroke.
5. **Alpha is darkness.** `alpha = 1 - min(t)` in mode 4 and in
   `rasterAlpha.ts`; the coverage channel drives deposition, erode, the wet
   gate and the base-replacement weight — never display opacity.
6. **Recover the durable base BEFORE the script mutation (2026-11-30).**
   Every script edit — delete, move, appearance, transform, Apply, manual
   re-render, undo/redo — must `ensureAquarelleDurableBase` on the PRE-edit
   timeline. The recovery inverts the key payload against a bake of the
   *current* timeline (`recoverAquarelleDurableBase`), so a post-edit bake
   forges the base: the removed pigment stays in it, or — with every stroke
   gone — `hasRecordedStrokes` flips false and the whole pre-edit payload is
   PINNED as the base (`persistPin`). The publish composites `base x bake`,
   so the edit resurrects in the cache while the live sheet (the raw bake)
   shows it applied; when the recovery instead refuses after the bake, the
   adopted sheet hides strokes the rolled-back script still owns. Delete was
   the one handler that mutated first — the other five already recover before
   their begin. A base already forged and persisted cannot be told apart from
   a legitimate one; Trash/Clear on the frame drops the key's base entry so
   the next stroke re-pins.
</parity-rules>

<sheet-cache>
## Sheet cache: cost and guarded surfaces

- **Cost.** Key leave: pixel capture + one GPU readback of the sheet
  (`captureSheet`, everPainted rect). Key return (visited this session): one
  texture upload (`restoreSheet`). Key return (not visited): nothing — the
  sheet starts blank over the cached image. No stroke replay anywhere in the
  Studio.
- **Cache law.** Entries are keyed by the frame's script signature (mutation
  id + sample count per event); any script edit mismatches and the key opens
  blank over its cache. Bounded: 3 frames / 256 MB, LRU; a single sheet over
  half the budget is never cached.
- **Clocks.** A sheet stores last-touch as AGES, not stamps: a bake runs a
  virtual clock from 0, and restoring raw stamps onto the live clock would
  read as ancient (no wetness, no blend). `restoreSheet` re-stamps as
  `now - age` after its `resetSheet()` re-bases `nowSec()` to ~0.
- **Known residual.** On a first-visit key (blank sheet) the first strokes do
  not pick up the committed base; they still paint and composite correctly
  over the cached image. One manual re-render adopts the sheet and restores
  blend/pickup. The sanctioned direction for base pickup without a re-render
  is a pickup-side read of the committed cache image (shader change + UAT),
  never a replay.

Detail, reproduction scenes and pitfalls: `references/live-seed.md`.
</sheet-cache>

<debugging-discipline>
## Debugging discipline (this is the part that matters)

Before changing any compositing law:

1. **Read the engine, not the comments.** The truth is in
   `Engine.bristleInk`, `Engine.coverageDeposit`, `Engine.coverPass` and
   `shaders.ts` (`bristleDepositFS`, `bristleCoverFS`, `coverDepositFS`,
   `coverMaskFS`, `displayFS`). Comments and test pins describe whatever law
   was written when they were edited.
2. **Reproduce the re-bake through the real engine** with the probe harness
   (`packages/efx-watercolor/probe/port-comparison`: `live-pickup-*`,
   `bake-pickup-*`, the D-G touch proof; `probe/pickup-collapse`: `app-live`
   / `app-bake` / `app-seedcost`; `probe/chalk-deposit` for a blank or faint
   deposit). The repro is the acceptance target — not a screenshot
   description, not display math.
3. **Change ONE law, compare pixels again.** A law change that cannot be shown
   in the probe (or in a live UAT row naming the exact surface) is not
   verified. Source-pin/unit tests only pin the law you just wrote.
4. **Name the surface** in every handover: live during stroke, after settle,
   after move/re-bake. They must agree.
5. **First-paint parity bugs: check the SHEET, not the underlay.** Ask whether
   the key's sheet was restored this session (`aquarelleSheetSeeded`) or is
   blank over the cached image, and whether a re-render adopted its bake sheet
   (`adoptSheet`). A display-raster tap cannot reproduce the bake's pickup —
   the base must live in the sheet. NEVER "fix" the gap with a stroke replay:
   the artist's law is then violated.
6. **A blank or near-blank stroke: bisect the medium record before the brush.**
   Paint the response through `probe/chalk-deposit` with the record's own
   params, then with one key reverted at a time. The 2026-11-21 chalk blank
   was Body 25 on the Chalk record, not a brush or shader defect.

Never: start the dev server (the artist runs it), run vitest in watch mode,
push, replay committed strokes into the live engine, or touch the store's
paint paths to "make the test pass".
</debugging-discipline>

<seams-and-files>
## Seams and files

| Concern | File |
| --- | --- |
| Dab/deposit laws, coverage, exports | `packages/efx-watercolor/src/playground/Engine.ts`, `shaders.ts` |
| Display modes 2/4, underlay branch | `shaders.ts` (`displayFS`), `Engine.drawDisplay`/`render` |
| Emboss / sheen / light | `shaders.ts` (`displaySource` emboss block, `EMBOSS_GAIN`/`EMBOSS_SHADE_MAX`/`EMBOSS_SPEC_*`, `uSpecHalf`), `Engine.ts` (`DEFAULT_LIGHT`, `setLight`/`getLight`, `RELIEF_BUMP`, the `drawDisplay` half-vector), `emboss.test.ts` |
| Solid Bristle response / sampler / surface | `brushes.ts` (`bristle-solid`, `SOLID_TIP_TEXTURE_ID`, `BRISTLE_RESPONSE_IDS`, the `SOLID_*` constants, `SolidTuning`/`DEFAULT_SOLID_TUNING`/`SOLID_TUNING_BANDS`), `shaders.ts` (`STUDY_TIP_MASK`, `tipTap`, `displaySurfaceFS`/`displaySurfaceLayerFS`, the study block), `Engine.ts` (`surfaceLaw`, the marker target, `setSolidTuning`, the `drawDisplay` surface binds), `surfaceLaw.test.ts`, `solidTuning.test.ts`, `solidMotif.test.ts`, `solidMarker.test.ts` |
| Bundled study tips | `app/src/assets/brush-tips/bristle-solid{,-02,-03}.mask` + `manifest.json`, the committed derivation script, `builtinBrushTips.test.ts` |
| Medium Settings sheet (tool-aware) | `RightPanelSettingsTab.tsx` (watercolor `BrushResponsePanel` / brush-medium `MediumSettingsPanel`, null otherwise), `MediumSettingsPanel.tsx` (ten tuning rows), `RightPanelLightTab.tsx` (Blur / Sampling / Motion blur), `aquarelleRecordState.ts` (`aquarelleSolidTuning`/`setAquarelleSolidTuning`, session memory — NO record fields) |
| Replay/bake (the arbiter) | `packages/efx-watercolor/src/bake/aquarelleBake.ts`, `adapter/engineAdapter.ts` |
| Sheet cache (capture/restore, KEY = CACHE) | `playground/Engine.ts` (`captureSheet`/`restoreSheet`, last-touch ages), `AquarelleCanvasLayer.tsx` (`rememberSheet`/`takeSheet`/`restoreCachedSheet`, script signature) |
| Re-render adoption (bake sheet → live) | `bakeAquarelleEventsToFrame` (`onSheet`), `adapter.captureSheet`, `AquarelleCanvasLayer.adoptSheet`, `PhysicsPaintStudio.tsx` (`aquarelleAdoptSheetRef`) |
| Restored capture branch | `PhysicsPaintStudio.tsx` (`handleAquarelleCaptureFrame` → `base: null` while `aquarelleSheetSeeded`) |
| First-paint probe / cache cost | `packages/efx-watercolor/probe/pickup-collapse/` (`app-live`, `app-bake`, `app-seedcost`) |
| Per-stroke seed parity | `engineAdapter.ts` (`strokeRandomForMutationId`), `paintMutationLedger.ts` |
| Edge stroke layer lifecycle | `playground/Engine.ts` (`layerStrokeActive`, `ensureLayer`, `openLayer`, `commitLayer`, `discardLayer`, `mergeStrokeLayer`, `bindLayerAlpha`) |
| Global-opacity alpha / live layer display | `shaders.ts` (`LATERAL_WEIGHT` = the uniform `lateralWeight(amount)`, `STROKE_LAYER_ALPHA`, `bristleCoverLayerFS`, `strokeLayerMergeFS`, `strokeLayerCoverFS`, `strokeLayerReliefFS`, `displayLayerFS`), `bristles.ts` (`BRISTLE_LAYER_EDGE`) |
| Edge blur law (spatial band, live = committed) | `shaders.ts` (`STROKE_LAYER_BLUR`: `slbMask` reach ramp, `slbPair` = `min(mC, mT)`, `slbCover`, `slbProduct` = the blurred raw product; the four consumers — the three merge shaders + `displaySource(true)`; `displaySource(false)` free of it), `Engine.ts` (`EDGE_BLUR_RADIUS_MAX` 24, `EDGE_BLUR_REACH_MIN` 4 / `EDGE_BLUR_REACH_MAX` 16, `edgeBlurUniforms`, `layerStrokeActive` OR-gate, the expanded commit rect + `touch(expanded, false)`), `edgeBlur.test.ts` |
| Edge blur rows / records / probe | `aquarelleParamVisibility.ts` (the `paint` rows `Edge blur` / `Edge blur falloff` after Opacity), `params.ts`, `mediums.ts` (twenty keys), `aquarelleRecordState.ts`, `AquarelleGlobalsPanel.test.ts`, `probe/medium-engine/edgeBlur.mjs` (nine bars) + `probe.ts` (`--band`) + `compare.mjs --edge-blur` |
| Opacity/noise rows / records / payload | `aquarelleParamVisibility.ts` (the `edgeFade` row = **Opacity** in the `paint` group under Pickup, `invert: true`; the `noise` pair; the legacy `feather` row is `hidden: true`; the `transparency` group is retired), `aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, defaults), `params.ts`, `mediums.ts` (`edgeFalloff` is a record-only key) |
| Feather-noise threshold law / permutation | `shaders.ts` (`bristleGatherSource`, `FEATHER_CLOUD`, `FEATHER_LAW_BODY`), `bristles.ts` (`featherNoiseDrive`, `featherEdgeClean`, `edgeFalloffExponent`, `FEATHER_NOISE_NEUTRAL`, `FEATHER_NOISE_LIFT`), `Engine.ts` (`featherLawActive`, `gatherProgram`, `bindGather`) |
| Fibers trellis (warp + line / cells / value) | `shaders.ts` (`BRISTLE_GATHER`: `fiberLane` — ONE declaration consumed by the gather's film scaling AND `bristleDepositFS`'s scattering write — plus `uFiberLine` / `uFiberCell` / `uFiberValue` / `uLevelA` / `uLevelB`, the drawn-trellis block after the gather's film fade), `Engine.ts` (`Params`/`DEFAULT_PARAMS` fiber fields, `bindGather`: `uDisplaceAmp = BRISTLE_DISPLACE_AMP * params.fiberWarp` + the fiber/level binds), `bristles.ts` (`BRISTLE_DISPLACE_*`, `BRISTLE_SMEAR_PERIOD_PX`), `params.ts` (canonical fields + clamp01 mapping), `aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, defaults), `aquarelleParamVisibility.ts` (the `fibers` group: Fiber warp / line (max 70) / cells (max 30) / value), `AquarelleGlobalsPanel.tsx` (`onReset` appends the four fiber defaults) |
| Opacity probe | `probe/medium-engine/` (`edge-layer` scenario, `baselines/edge-layer-neutral.json`, `compare.mjs --edge-structural`); the retired `--falloff-sweep` cannot separate shapes under the global law |
| Feather-noise probe | `probe/medium-engine/featherNoise.mjs` — the five-state sweep (slider 0 / 20 / 40 / 60 / 100 × Feather 85 / 0) and its six bars |
| Medium records / the Body cliff | `playground/mediums.ts`, `mediums.test.ts`, probe `probe/chalk-deposit` |
| Live surface | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` |
| Committed base display | `.../engine/AquarelleCachedBaseLayer.tsx` (pigment-alpha conversion; steps aside while composited) |
| Canvas stack | `.../engine/PhysicsPaintCanvasMount.tsx` |
| Engine port (Roto/Studio boundary) | `.../engine/aquarelleEnginePort.ts` |
| Capture merge | `roto/physicsPaintRotoAlphaMerge.ts`, `hooks/useRotoFramePersistenceCoordinator.ts` |
| Capture handler, stroke end | `PhysicsPaintStudio.tsx` (`handleAquarelleCaptureFrame`, `handleAquarelleStrokeWillStart/End`) |
| Probe harness / gates | `packages/efx-watercolor/probe/port-comparison/` |

Known caveats:

- The cover channel is Body-weighted (`T = bodyAlpha x carried alpha`). At low
  Body the merge retains slightly more base than the engine's raw `1 - a`
  attenuation. If a low-Body stroke reads too blue, export the raw attenuation
  union instead of the cover channel.
- The Lift punch preview lives on the cached base canvas; with the base stepped
  aside during a live composite the preview is only visible when the live sheet
  is empty (the shipped flow). Do not "fix" this by stacking the base.
- The cache eye (`frozenCacheVisible`) disables the underlay and hides the
  cached base — both display-only. On a SEEDED (restored) sheet the committed
  paint is in the live sheet itself, so the eye hides the live canvas (CSS
  only) while keeping the selection/vector overlays: the toggle works on every
  frame state (2026-11-30). The committed paint and the seeded live sheet are
  ONE image; there is no separate base to show while it is hidden.
- **Draft owns both Watercolor view preferences (2026-11-30, artist).** Every
  GENUINE `setDraftMode` transition drives them as Preview stroke = Draft and
  the cache eye = !Draft: Draft ON HIDES the committed sheet (so the draft
  edits read on their own), Draft OFF shows it again. The forcing is one-shot:
  both controls stay clickable and a manual change wins until the next
  transition. A refused Draft leave (dirty pixels / wireframe) writes nothing,
  so it forces nothing. Wireframe ON routes through the same latch and
  therefore drives both too. Pin: `scriptStrokeEdition.test.ts` (the Draft
  laws) and `strokeSettingsModel.test.ts` (the eye/preview under Draft).
- On a first-visit key the sheet is blank over the cached image: instant, but
  the first strokes do not pick up/blend with the committed base until ONE
  manual re-render adopts the bake's sheet. That residual is by design; never
  "fix" it by replaying strokes.
- The ONE global Opacity is bristle-only, and stored `edgeFade` 0 (= Opacity
  100, the default) is a structural bypass. `edgeFalloff` is a retired record
  key — no transparency shader reads it. Lowering Opacity glazes the whole
  stroke uniformly; a lateral fade/falloff cannot be expressed by this law and
  was rejected live (the zebra band) — a new lateral control needs a new
  artist decision and a probe. The Edge blur IS that sanctioned lateral
  control: a SPATIAL band law (reach 4..16, `min` pair), never an alpha ramp.
  Do not restore the mean pair — it drags the core and reads as a whole-brush
  blur on a thin stroke (the 2026-11-29 live report). The layer is transient: capture, cache, export
  and bake are layer-blind and see only the merged sheet; undo/redo ride the
  stroke's own transaction. Layer memory is 40 B/px measured (≈160 MiB at
  2048²).
- The stroke-end merge is pointwise in coefficient space, so the layer's own
  feather noise and grain survive verbatim — any future band fit or spatial
  pre-encode would smooth them.
- The legacy Feather row is hidden on purpose: the feather-noise slider owns
  the edge raggedness (0 zeroes it, 20 = the shipped base, 20+ breaks it up).
  Do not un-hide the row or add a second edge-noise control without a new
  artist decision. Feather noise is threshold-only — never a depth fade or a
  band/reflectance mix — and the slider-20 neutral program must stay
  byte-identical to the pre-change gather.
</seams-and-files>

<gates>
## Verification gates

- `pnpm --dir packages/efx-watercolor exec vitest run` (never watch)
- `pnpm --dir app exec vitest run`
- `pnpm --dir app exec tsc --noEmit`
- first-paint probe: `probe/pickup-collapse` `app-live` vs `app-bake` at
  `--gap 20000`; FINAL PIXELS must be identical; pickup-0 control unmixed on
  both
- chalk/dry deposit: `node probe/chalk-deposit/run.mjs` — every presets
  response must report painted texels > 0 on its own medium record
- cache cost: `app-seedcost --sheet WxH --base-samples N`; record the capture
  and restore phases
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
- Emboss/sheen law: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/emboss.test.ts` — one CPU half-vector uniform, five relief
  taps reused, exact neutral identity (flat / intensity 0 / bump 0 / uFlat 1 /
  zero thickness), the fold before the clamp, alpha untouched, both display
  variants identical. Live rows approved 2026-11-28: crest sheen, thin films
  clean, live = committed, region pick hides it, intensity 0 = unlit look;
  `DEFAULT_LIGHT` 130/38/1 within one degree of the paper's baked light
- Feather-noise probe: `probe/medium-engine` five-state sweep
  (`featherNoise.mjs`) — slider 20 / falloff 50 digests byte-identical to the
  pre-change baseline, slider 0 differs by design, driven states never exceed
  the base footprint and never fall below it when clean, the core erodes
  progressively with a surviving spine, footprint ≥ 80 % of base, Feather 0
  inert
- Fibers laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/params.test.ts` (100/0/0/0 mapping) plus the app pins in
  `aquarelleParamVisibility.test.ts` (`fibers` group after `noise`, Fiber line
  max 70 / Fiber cells max 30) and `AquarelleGlobalsPanel.test.ts` (acrylic
  label list, group headings, Reset batch = medium record + fiber defaults).
  Live rows approved 2026-11-28: the four rows render in their own Fibers
  section; Fiber warp 0 straightens the lattice; each fiber arm reads on bare
  paper; Reset restores 100/0/0/0 in one undo entry
- Solid Bristle laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/surfaceLaw.test.ts src/playground/solidTuning.test.ts
  src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts` plus
  `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` on both
  sampler paths — mixed-sheet isolation, marker coverage tracks the paint
  mark, Emboss 0 exactly flat and monotone above, the 261203-h8x bars, one
  motif per path/size/direction (no phase, pressure-free), determinism. Live
  rows approved 2026-12-07/08: the study read, the bundled tips, the Medium
  panel rows repaint live (tuning is session-only, defaults remain the
  recoverable bag)
- probe scene(s) for the touched surface through the real engine
- live UAT row naming the exact surface (live / committed / re-render)

Reference detail: `references/compositing-parity.md`,
`references/edge-transparency.md`, `references/live-seed.md`.
</gates>
