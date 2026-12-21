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
paper tooth from `paper.g` (`toothVisibility(thickness)` — normalized film
gate since quick 261221-vac: `toothGate(clamp(thickness / filmRef /
TOOTH_BURIAL_FRACTION, 0, 1))` with `filmRef` from `MEDIUM_FILM_REFERENCE`
(`uToothFilmRef`) and `TOOTH_BURIAL_FRACTION` 0.5; raw
`TOOTH_BURIAL_THICKNESS` 0.008 fallback; no deposit gate, no body-grain floor
since 261220-gs6), the hybrid preset amplitudes (relief, shade lift, cavity,
gloss, soft diffuse normals — the `SOLID_*` constants) and paper depth. The
gather is paper-free (261221-vac law 1): `SOLID_HEIGHT = '  float height =
0.5;'`, no `uPaper` / `uSolidToothLo` / `uSolidToothHi` in
`SOLID_GATHER_UNIFORMS` / `bindGather`. The resulting `solidSurf` is relative
(law 3): `amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth *
toothVisibility(thickness) * (tooth − 0.5))` — the paper tooth modulates
around the paint's own relief and can never out-shout it
(`SOLID_PAPER_RELIEF_WEIGHT` is the fallback lever if dominance fails).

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

**The manual Replace law (quick 261220-owk ceiling law; per-dab drive 261221-fte
retired by 261221-vac).** The Medium-only `Replace` row lives in the Render
tab's Brush & tip section (canonical `reliefReplace` 0..100, default **0** on
the eight Medium preset bags; hidden in the Watercolor context and for the
Water/Lift tools; the top bar carries no Replace row). `toEngineParams` maps
the canonical amount to the engine ceiling (canonical/100 clamped 0..1) and
every dab's erode level is `const replace = P.reliefReplace` — manual only;
the per-dab lightness drive (`replaceDrive`, `replaceSpeed`, `speedDrive`,
`REPLACE_SPEED_*`) is removed, so stacking is additive at the default 0. The
unified law is `c' = c·(1 − λ·a) + a·reliefAmount`: the existing erode
primitives (`bristleReliefErode` / `reliefErode`, blend ZERO /
ONE_MINUS_SRC_COLOR, amount = replace) draw BEFORE the deposit inside `if
(reliefAmount > 0)`; replace = 0 skips the erode draw entirely (byte-identical
additive deposit). Layer path per texel: `layerFilm` / `motionFilm` attachment
0 is RG — `.x` cover, `.y` the replace-weight numerator `λ·cover`;
`bristleCoverLayerFS` binds `uReplaceW` and writes
`o0 = vec4(target, uReplaceW * target, 0.0, a)` under the existing ONE /
ONE_MINUS_SRC_ALPHA blend; `strokeLayerMotionFilmFS` mirrors the lane through
`replaceB = mlbFieldY(uCoverR, uv)` (17-tap average on `.y`). The committed
weight is `layerReplaceW(uv) = clamp(lateralWeight(uEdgeFade) *
slbReplaceW(uCoverL, uv), 0, 1)` in `STROKE_LAYER_ALPHA` (16-tap `slbReplaceW`,
the slbCover kernel on `.y`); both `strokeLayerReliefFS` arms and the live
`reliefAt` read `(1.0 - layerReplaceW(uv))` / `(1.0 - layerReplaceW)` — live =
committed = re-render. The scalar `uLayerReplace` uniform and its Engine binds
are retired; undo rides the dab's own touch; the 16-texture-unit display
sampler budget (11/15/12/16) is unchanged; no new shader, target or sampler;
probe scene `relief-replace-pair` (pair rows + layer pair ordering + switch
digest; no pen ramp, no speed sweep); default 0 identity holds on every
committed baseline.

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
