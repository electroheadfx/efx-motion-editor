# The surface law (displaySurfaceFS / displaySurfaceLayerFS)

**The surface law (surface responses, `displaySurfaceFS` /
`displaySurfaceLayerFS`).** A document RG16F marker (NEAREST, 7th pool-0 layer,
written by every surface-response deposit: R = the union law weight from the
raw gather alpha, G = the gain-weighted numerator `uMarkerGain · g.alpha`;
smear-free; carried by the sheet snapshot, undo, capture/restore and
clear/reset/resize) isolates the law PER PIXEL: the display computes the
shipped shade and the study shade and blends by the marker, so a non-surface
stroke beside a surface-response stroke keeps its shipped relief. The study
term: the engine thickness mapped at `SOLID_FILM_SCALE`, the thickness-gated
paper tooth from `paper.g` (`toothVisibility(thickness)` — full on thin paint,
buried at `TOOTH_BURIAL_THICKNESS` 0.008; no deposit gate, no body-grain floor
since 261220-gs6), the hybrid preset amplitudes (relief, shade lift, cavity,
gloss, soft diffuse normals — the `SOLID_*` constants) and paper depth.

**Emboss is a PER-STROKE amplitude (quick 261220-ibm).** The RG16F marker is
the ONE amplitude store: R = the union law weight, G = the gain-weighted
numerator written at paint time (`bristleMarkerFS` per dab; the layer commit's
merge pass 4 `strokeLayerMarkerFS` via `uMarkerGain`, both fed by
`surfaceGain()` = clamped Emboss / `SOLID_EMBOSS_REFERENCE`). The display
computes `solidAmp = solidK.y / max(solidM, 1e-5)` per texel (the layer arm
unions the live gain via `uSolidLiveGain`) and applies it ONCE per texel
across the study block, hue tint, paper tint and glint. Gain 0 (Emboss 0 or a
negative Emboss clamped to 0) → flat study shade; the solid film still deposits
at the fixed `SOLID_EMBOSS_REFERENCE`; each stroke keeps the Emboss row it was
painted with, and no response applies Emboss twice. A flat / intensity-0 /
zero-thickness texel stays exactly shipped.

**The progressive Replace law (quick 261220-owk).** The Medium-only `Replace`
row (canonical `reliefReplace` 0..100, default 0 on every medium record and
preset bag) is the per-stroke level of the underlayer's relief: `toEngineParams`
maps the canonical amount to the engine λ (canonical/100 clamped 0..1) and the
stroke carries it into the Engine's per-stroke params. The unified law is
`c' = c·(1 − λ·a) + a·reliefAmount`: the existing erode primitives
(`bristleReliefErode` / `reliefErode`, blend ZERO / ONE_MINUS_SRC_COLOR,
amount = λ) draw BEFORE the deposit inside `if (reliefAmount > 0)`; λ = 0
skips the erode draw entirely (byte-identical additive deposit); λ = 1 planes
the underlayer through coverage a and leaves the dab's own slab. Layer path:
`bristleReliefErode` targets `layerRelief` when the layer is open; merge pass 3
`strokeLayerReliefFS` and the live `reliefAt` both compute
`relief_S·(1 − uLayerReplace·aEff) + ...` with the float uniform `uLayerReplace`
bound from `this.params.reliefReplace`; undo rides the dab's own touch; the
16-texture-unit display sampler budget (11/15/12/16) is unchanged; probe scene
`relief-replace-pair`; default 0 identity holds on every committed baseline.

**The hue tint is the study's whole-colour law (2026-12-18 UAT).** A shaded
texel's transmittance is `tSrgb * sh` — the study's own `pig * sh` — with the
per-channel power `sh = pow(shade, e)`, `e = 1 + 0.25 · chromaT · 3 · (1 − hueT)`
below shade 1, and plain `sh = shade` on crests. The Q2b form kept the darkest
channel fixed (`tMin + (tSrgb − tMin) · …`): a thin-wash alpha preservation,
but it compressed the shade on muted colours (photo brown #a6927a: −13 %
luminance; a neutral grey: exactly 0 %) while saturated colours shaded fully
(−55 %) — the artist's "auto-color strokes are flat" report. The surface
variants' mode-4 arm now re-expresses the shaded transmittance as straight
alpha (`alpha = 1 − min(lit)`, premult `lit − min(lit)`), the exact law mode 2
exports, so the tint lands live and in the cached sheet alike (the shipped
mode-4 arm never read `lit` — the hue tint only reached exports). solidW 0
texels stay byte-identical (at shade 1 the override equals the shipped
formula). The lit side stays bounded by the document light's elevation:
`studyShade = 1 + lift · (diff − L.z)` at elevation 74–75° caps the crest at
+3.6 % shade — the study reference used elevation 40°.
