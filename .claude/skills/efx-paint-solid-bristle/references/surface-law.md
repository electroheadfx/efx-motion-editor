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
