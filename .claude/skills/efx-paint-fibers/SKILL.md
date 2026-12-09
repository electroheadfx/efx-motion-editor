---
name: efx-paint-fibers
description: EFX paint Fibers laws — the acrylic paint panel's Fibers section (Fiber warp 0..100 default 100, Fiber line 0..70, Fiber cells 0..30, Fiber value 0..100) and its drawn bristle trellis over the run lattice: fiber lanes scale the FILM (absorbance AND the Body scattering S — never the cover), the value arm shifts the flat-band level and never clamps negative basis coefficients, pickup colour lanes keep no field of their own, and the four keys are Reset extras (one undo entry). Keywords: fibers, fiber warp, fiber line, fiber cells, fiber value, bristle lanes, trellis, run lattice, fiber contrast, acrylic texture, scattering, K/S, pigment density, smear cells, level coefficients. Load before touching the fiber rows, the gather fiber arms, or the fibers panel pins.
---

# EFX Paint — Fibers (the drawn bristle trellis, shipped 2026-11-28)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline).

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

## Seams and files

| Concern | File |
| --- | --- |
| Fibers trellis (warp + line / cells / value) | `shaders.ts` (`BRISTLE_GATHER`: `fiberLane` — ONE declaration consumed by the gather's film scaling AND `bristleDepositFS`'s scattering write — plus `uFiberLine` / `uFiberCell` / `uFiberValue` / `uLevelA` / `uLevelB`, the drawn-trellis block after the gather's film fade), `Engine.ts` (`Params`/`DEFAULT_PARAMS` fiber fields, `bindGather`: `uDisplaceAmp = BRISTLE_DISPLACE_AMP * params.fiberWarp` + the fiber/level binds), `bristles.ts` (`BRISTLE_DISPLACE_*`, `BRISTLE_SMEAR_PERIOD_PX`), `params.ts` (canonical fields + clamp01 mapping), `aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, defaults), `aquarelleParamVisibility.ts` (the `fibers` group: Fiber warp / line (max 70) / cells (max 30) / value), `AquarelleGlobalsPanel.tsx` (`onReset` appends the four fiber defaults) |

## Verification gates

- Fibers laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/params.test.ts` (100/0/0/0 mapping) plus the app pins in
  `aquarelleParamVisibility.test.ts` (`fibers` group after `noise`, Fiber line
  max 70 / Fiber cells max 30) and `AquarelleGlobalsPanel.test.ts` (acrylic
  label list, group headings, Reset batch = medium record + fiber defaults).
  Live rows approved 2026-11-28: the four rows render in their own Fibers
  section; Fiber warp 0 straightens the lattice; each fiber arm reads on bare
  paper; Reset restores 100/0/0/0 in one undo entry
- The laws are inert at their defaults by construction, so no committed probe
  baseline changes at a fresh session; any future change to the arms
  themselves needs a probe scene and a live UAT row naming the surface
  (live / committed / re-render). The 2026-11-28 second report's UAT rows:
  Fiber line 100 over a colored under at Opacity 50 keeps the pale translucent
  veil (the under is replaced in the gaps, never shown through them); the
  approved Opacity-100 fiber look on bare paper is unchanged; at Opacity < 100
  the fiber contrast equals the Opacity-100 contrast scaled by the opacity
  (lane¹, not the old lane²).
