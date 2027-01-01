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

**Emboss is a PER-STROKE amplitude (quick 261220-ibm) — paint relief only (quick 261222-tgt).** The RG16F marker is
the ONE amplitude store: R = the union law weight, G = the gain-weighted
numerator written at paint time (`bristleMarkerFS` per dab; the layer commit's
merge pass 4 `strokeLayerMarkerFS` via `uMarkerGain`, both fed by
`surfaceGain()` = clamped Emboss / `SOLID_EMBOSS_REFERENCE`). The display
computes `solidAmp = solidK.y / max(solidM, 1e-5)` per texel (the layer arm
unions the live gain via `uSolidLiveGain`) and applies it ONCE per texel to the
PAINT relief only — the T term of `solidSurfC`, `solidPaint`, the study shade
(hue tint), occlusion and glint. The paper tooth is PAPER-LEVEL: `uPaperEmboss`
(surface-only uniform, default 0.3, bound per draw by `Engine.setPaperEmboss`,
clamp 0..2, non-finite → 0.3, compare-then-write with redraw; `getPaperEmboss()`
reads it) carries the `solidSurfC` paper term and the `paperCol` 0.035 tooth
component through the correction form:

    solidSurfC:  return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;
    paperCol:    paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));

Gain 0 (Emboss 0 or a negative Emboss clamped to 0) → the paint relief is
flat (shade 1) while the paper tooth still shows at `uPaperEmboss` (0.3
default); the solid film still deposits at the fixed `SOLID_EMBOSS_REFERENCE`;
each stroke keeps the Emboss row it was painted with, and no response applies
Emboss twice. Pen 1B is NOT a surface response and never reads `uPaperEmboss` —
its paper emboss is 0 (neutral arm, `reliefTooth`). At solidAmp 1 /
uPaperEmboss 1 the display law is bit-identical to the pre-split
arithmetic. The per-document Paper tab "Paper emboss" SliderStepper (0..2,
default 0.3, mixed-case label) feeds `uPaperEmboss` through the grainStrength /
grainScale seam (`paperEmboss` on the document fallback + roto metadata,
normalized to 0.3); the aquarelle bake fingerprint carries `|emb:${paperEmboss
?? 0.3}` (one-time cache rotation); probe row 10 `emboss-paper-invariance`
proves the split on a held-field twin and records real-sheet calibration
(T2/T1 ~ 2 deposit calibration — tooth equality is NOT asserted across levels).
A flat / intensity-0 / zero-thickness texel stays exactly shipped.

**The progressive Replace law (quick 261220-owk, per-dab drive quick
261221-fte).** The Medium-only `Replace` row lives in the Render tab's Brush &
tip section (canonical `reliefReplace` 0..100, default 100 on the eight Medium
preset bags; hidden in the Watercolor context and for the Water/Lift tools; the
top bar carries no Replace row). `toEngineParams` maps the canonical amount to
the engine ceiling (canonical/100 clamped 0..1) and every dab's erode level is
`replace = P.reliefReplace * s.replaceDrive` — the per-dab lightness drive: on
a pen sample `s.replaceDrive = 1 − clamp(q.p, 0, 1)` (inverted: light touch
replaces, full pressure stacks); on a pressureless pointer the dedicated
~0.15 s `replaceSpeed` EMA (`REPLACE_SPEED_SMOOTHING = 1 / 0.15`, factor
`1 − exp(−sdt·SMOOTHING)` in (0, 1), starting at 0 so the landing dab is
additive) feeds `speedDrive(speed) = clamp((speed − 1.0) / (4.0 − 1.0), 0, 1)`
(start anchors LO 1.0 / HI 4.0 doc-heights/s: slow additive, fast replaces).
The drive never reads `simPressure`, `sizePr` or `s.speed`; `HeldDab` snapshots
`replaceDrive`. The unified law is `c' = c·(1 − λ·a) + a·reliefAmount`: the
existing erode primitives (`bristleReliefErode` / `reliefErode`, blend ZERO /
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
probe scene `relief-replace-pair` (pair rows + pen ramp + speed sweep); default
0 identity holds on every committed baseline.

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

**The relief crest light (quick 270101-kz9).** ONE additive lift on the
surface display arm so the Medium surface relief reads on dark and
same-colour paint: `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) *
RELIEF_CREST_GAIN`, computed inside the `uFlat < 0.5 && solidW > 0.0` study
block right after `studyShadeC`; the surface arm declares `float crestLift =
0.0;` beside `crestGlint` (after `nSurf`) and applies it at the transmittance
on the surface permutations only, right after `lit += vec3(crestGlint);`: `if
(crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98,
0.94), vec3(1.0));`. `RELIEF_CREST_GAIN = 4.0` lives in `bristles.ts` beside
the `SOLID_*` calibration constants (calibration start 2.0, probe-tuned on
the ladder 2.0 → 2.5 → 3.0 → 4.0; `glslFloat`-interpolated; no new sampler,
no new uniform). Zero guarantees: exact 0 at the flat field (studyShade 1 →
studyShadeC 1 → max(…, 0) 0) and on the shadow side (studyShadeC < 1);
scales through studyShadeC (Intensity, Shade lift), solidAmp (Emboss — gain 0
renders the paint relief flat), solidW (marker union weight) and the uFlat
guard; bounded `min(lit, vec3(1.0))`. Surface-only + neutral byte identity:
the apply is embedded at the TOP of the existing `fondComp` surface template
literal — the neutral fallback stays the same `: '';` (ten fragments, eight
fragment names and the 11/15/12/16 sampler budget unchanged; neutral
displayFS / displayLayerFS bytes identical, neutral forbidden token
`crestLift`). The mode-4 surface guard reads `if (shade == 1.0 && crestGlint
== 0.0 && uPaperFond < 0.5 && crestLift == 0.0){` (the neutral guard stays
`if (shade == 1.0 && crestGlint == 0.0){`); the surface arm's paper-path
`litLinear` shortcut reads `shade == 1.0 && crestGlint == 0.0 && crestLift ==
0.0` (review WR-01 — the neutral arm's `litLinear` stays byte-identical), so
the crest lift always flows through `lit` / `fromSRGB(lit)` (live = committed);
the mode-5
`reliefShade` export is NOT widened (`clamp(crestGlint, 0.0, 1.0)`). No UI
row — the existing `Shade lift` row is the master. Probe scene
`relief-crest` (six rows: `darkCrestContrast`, `lightControl`, `flatNeutral`,
`embossZero`, `replayDigest`, `liveVsCommitted`; recalibrated bars
`crestLiftMin` 0.03 + `crestMaxLiftMin` 0.3 — measured 0.0371 / 0.3383 at
gain 4.0 — and `nearPaperLumaMin` 0.7 excluding near-paper fringe texels from
the light-pigment clip count).

**The relief grain leveling laws (quick 261222-fhh).** The marker is now an
RGBA16F four-lane target (history pool-0 sixth slot `HALF_FLOAT_RGBA`,
`captureWhole` 4 channels, `uploadWhole` gl.RGBA): R = union law weight, G =
gain-weighted numerator, B = the Medium burial thickness (T_bury =
`burialThickFor(brush.id)` — `MEDIUM_BURIAL_THICKNESS` in `toothGate.ts`:
bristle-round 0.0173, acrylic 0.0084, impasto-soft / impasto-hard 0.0250,
chalk 0.0172, fiber-soft 0.0040, solid 0.0069, solid-paint 0.0068; legacy
0.008). `uMarkerBurial` writes the B lane (`bristleMarkerFS` per dab; merge
pass 4 `strokeLayerMarkerFS`; three binds), the layer display arm unions the
open stroke's live burial via `uSolidLiveBurial`,
`solidBury = clamp(solidK.z / solidK.x, 0.004, 0.025)`. Law 1: the surface
tooth reads `visRelief(T, solidBury)` / `visColorFn(T, solidBury)` (centre
`visC` frozen across the 8 taps), the deposit burial lives in `SOLID_HEIGHT`
under ONE `uBurialOn > 0.5` gate (`uHasReliefRead`, `uSolidBurialThick,
uReliefRead`, `uReliefPressure`; `burialOn() = isSurfaceBristleResponse &&
emboss > 0 && reliefReplace > 0`), `buryPress = smoothstep(0.25, 0.60,
uPressure)`, `buryGain = clamp(uReliefPressure, 0, 1)`, `buryFromPress =
(buryGain <= 0.5 ? 2·buryGain·buryPress : buryPress + (2·buryGain − 1)(1 −
buryPress)) · interiorMask` (quick 261222-sdc — the contact pressure ramp
shares the taper anchors; quick 261225-gdd — the ramp rides the thickness
gain: `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` (surface
gather only), bound in `bindGather` from `clamp(this.params.reliefPressure,
0, 1)`; gain 0 → 0 burial whatever the contact pressure, 0.5 → bit-identical
to the ramp, 1 → `interiorMask`; `interiorMask` outside the gain). Law 2
(equalization): `evalBase(tS, tAvgS, cov, repW,
lvl, keep)` with `LEVEL_BASE` 0.85 / `REPLACE_KEEP_BASE` 0.92 and the frozen
per-stroke `levelRadiusPx = clamp(rStart · 0.45, 4, 20)`. Layer path:
`strokeLayerReliefFS` behind `uLevelActive` + `uBurialThick` / `uLevelBase` /
`uKeepBase` / `uLevelRadiusPx` (shared `bindStrokeLayerRelief`), `liveReliefEq`
bound on **unit 7** (the `uRelief` slot) for the surface-layer display program
only — the 16-unit sampler budget stands (no 17th sampler). Direct path:
`beginLevel` snapshots `relief → reliefStart`; per-dab rect copies
`relief → reliefRead` and `strokeFilm → strokeFilmRead`; one no-blend MRT draw
of `bristleReliefUnifiedFS` into `unifiedFBO` (attachment 0 = relief, 1 =
strokeFilm) with `uCoverTarget`, `uStrokeFilmRead` (unit 5), `uReliefStart`
(unit 6), `uMarker` (unit 7), telescoping `dBase = evalBase(new) −
evalBase(prev)` that never reads `tCur`. Transient targets `reliefStart`,
`reliefRead`, `strokeFilm`, `strokeFilmRead`, `liveReliefEq` live in
`docTargets()` (resize / dispose / wipe free). Unit 13 `uReliefRead` binds
layer+burial → `liveReliefEq`, direct → `reliefRead`, else `reliefRead` —
NEVER the relief draw target (Chrome's static feedback check drops the draw).

**The thickness pressure taper (quick 261222-sdc).** `reliefTaper(p) = 0.28 *
smoothstep(0.25, 0.60, p) + 0.72 * smoothstep(0.60, 1.0, p)` (`toothGate.ts`;
`RELIEF_TAPER_LOW` 0.28, `RELIEF_TAPER_P_LO` 0.25, `RELIEF_TAPER_P_HI` 0.60,
`RELIEF_TAPER_HIGH` = 1 − LOW): 0 below p = 0.25, 0.28 at p = 0.60, 1 at
p = 1. Engine `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 :
basePress)` replaces the old pressure floor at both `reliefAmount` sites
(normal deposit + smoothRelief dig `thicknessGain(P.reliefPressure, solidDig ?
1 : reliefTaper(pr))`), where `basePress = bristle ? ridgeBasePress(pr,
P.reliefEdge) : reliefTaper(pr)`; the conc law and the pressure-free solid
arms are untouched. Probe row 9 sweeps [0.05, 0.1, 0.25, 0.4, 0.6, 0.8, 1.0]
on bristle-acrylic and bristle-impasto-hard plus a two-light-stroke stack
(p = 0.2) on COLD paper before row 8.

**The pressure-thickness gain (quick 261225-gdd).** Canonical `reliefPressure`
0..100 (Paint tab Relief group `Pressure thickness` row after Edge thickness,
acrylic paint context only, `{ key: 'reliefPressure', label: 'Pressure
thickness', group: 'relief', paint: BRISTLE_MEDIA }`; the 8 Medium presets and
Pen 1B default 50, legacy 50) → `Params.reliefPressure` 0..1 (`clamp01(canonical
/ 100)`); `thicknessGain(t, r)` in `toothGate.ts` (`RELIEF_PRESSURE_DEFAULT`
0.5): `t <= 0.5 → 2t·r`; `t >= 0.5 → r + (2t − 1)(1 − r)`; anchors 0 → 0,
25 → 0.5 R, 50 → R bit-for-bit, 75 → 0.5 + 0.5 R, 100 → exactly 1; non-finite
t → r. Solid responses read `r = 1`. The `SOLID_HEIGHT` gather burial ramp
rides the gain through `uReliefPressure` (see Law 1 above). The edge-thickness
ridge is exempt: `uRidgeAmount` carries the pre-gain `ridgeAmount` and
replaces `uAmount` inside `edgeTerm`; the positive deposit gate widens to
`reliefAmount > 0 || (bristle && ridgeAmount > 0)`. Tests:
`pressureThickness.test.ts`, `toothGate.test.ts`, `solidMarker.test.ts`.

**The UAT round-1 Studio-screen display law.** The Studio composites the DOM
fond (the engine's own paperSheet at texture coefficient 1) × the tracks
group with CSS `mix-blend-mode: multiply`. Modes 4 / 2 return BEFORE the Law 1
paper section, so the surface display pre-compensates against the aligned DOM
fond: `uPaperFond` (surface-only uniform) + `fondComp` (when `uPaperFond >
0.5`, `lit = min(targetSrb / max(fondSrb, 1e-4), vec3(1.0))`); `neutralGate`
reads `&& uPaperFond < 0.5` (quick 270101-kz9: the surface arm adds `&&
crestLift == 0.0` for the relief crest light — the neutral guard is
unchanged and the neutral display bytes stay identical). Engine
`paperFondAligned` (default false),
`setPaperFondAligned` / `getPaperFondAligned`, `uPaperFond` bound in
`drawDisplay`; `engineAdapter` `paperFondAligned` option (created engines
only). Probe row 8 records `corrScreenPaperLuma` as diagnostics on TONED
paper (NOT a gate).

**The Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab
Relief row artist UAT revision 2026-12-23; ridge exemption quick 261225-gdd).**
A raised relief lip at the stroke
border, asymmetric with pen tilt — surface responses only. The canonical
`reliefEdge` 0..100 key (Paint tab Relief group `Edge thickness` row beside
Emboss — `aquarelleParamVisibility.ts` `AQUARELLE_PARAM_ROWS` `{ key:
'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }`,
acrylic paint context only, 0..100 step 1 via the GlobalSlider defaults,
canonical writer `setAquarelleParam('reliefEdge', ...)` /
`commitAquarelleSelectionParam`; the Render tab's Brush & tip section now
carries Replace alone — `RightPanelLightTab.tsx` — and the top bar carries no
`reliefEdge` slider): defaults 20 on the eight Medium surface brush presets
(`brushes.ts`), 0 on Pen 1B (not a surface response) and the legacy records
(`mediums.ts`); `params.ts` maps it to `Params.reliefEdge` 0..1
(`clamp01(canonical / 100)`). The law (`RIDGE_GLSL`, constants + TS twins in
`toothGate.ts`):

    RIDGE_GAIN 128.0 · RIDGE_WIDTH 0.18 · TILT_ASYMMETRY 0.8
    TILT_THRESHOLD_DEG 12 · TILT_MAG_REFERENCE 60
    RIDGE_PRESS_POW 2 · RIDGE_BASE_SPLIT 0.25

    ridgeEdge(across, a, tiltAcross)
      = smoothstep(1 − RIDGE_WIDTH, 1, |across|) * a * clamp(1 + TILT_ASYMMETRY * tiltAcross * sign(across), 0, 2)
    ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW)
    edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e

**Pressure split:** `ridgePress(p) = pow(clamp(p, 0, 1), 2)` (TS twin
`ridgePress`, NaN → 0) scales ONLY the edge and is fed the AUTHORED stroke
pressure through `uEdgePress` — never the gather's `uPressure` (that is the
contact pressure `contactPr = bristleContactPressure(...)`, pinned at 1 by
Medium's pressureLink 0 across all eight presets, so `ridgePress(uPressure)`
would be inert). The base keeps `reliefTaper` with a gentle edge split above
`RELIEF_TAPER_P_HI` (0.60): TS twin `ridgeBasePress(p, reliefEdge)` returns
`reliefTaper(p)` bit-for-bit when `reliefEdge <= 0` or `p <= P_HI`, else
`reliefTaper(p) * (1 − RIDGE_BASE_SPLIT * clamp01(reliefEdge) *
smoothstep(P_HI, 1, clamp01(p)))`; Engine `basePress = bristle ?
ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`, `reliefPress =
thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)` — `reliefTaper`
itself is untouched (the smoothRelief dig keeps it). `ridgeAmount = solidFilm ?
SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN : P.emboss * amount * RELIEF_GAIN
* basePress` is the PRE-GAIN deposit the ridge rides through `uRidgeAmount`
(exempt from the pressure gain — at the default `P.reliefPressure` 0.5
`ridgeAmount === reliefAmount` bit-for-bit; the widened positive gate
`reliefAmount > 0 || (bristle && ridgeAmount > 0)` keeps the ridge drawing at
Pressure thickness 0). `reliefEdge` 0 → `ridgePress` × 0
and `ridgeBasePress` = `reliefTaper` → the deposit is byte-identical
(identity). `across = dot(rp, uAxis) / uRadius`; the band tracks the masked
coverage `a` (tip-aware silhouette — the knife/imported tip's lip follows its
jagged contour, no per-dab rings). Three deposit paths carry it: the direct
unified path (`bristleReliefUnifiedFS`: `oRelief = vec4(max(0, tCur + dBase +
uAmount * a + edgeTerm), 0, 0, 1)`), the historical relief (`bristleReliefFS`:
`o0 = vec4(uAmount * a + edgeTerm)`) + the four surface permutations (inherit
via the `BRISTLE_GATHER` replace; `Gathered` is NOT widened), and the layer
path (`bristleReliefPass(..., P.reliefEdge, clamp(pr, 0, 1), ridgeAmount)` →
`layerRelief` → merge pass 3 `strokeLayerReliefFS` + `liveReliefEq`;
live = committed).
Engine binds `uReliefEdge = P.reliefEdge`, `uEdgePress = clamp(pr, 0, 1)` and
`uRidgeAmount = ridgeAmount` at the direct unified path; `bristleReliefPass`
forwards both trailing params; `bristleReliefErode` binds `uReliefEdge` 0,
`uEdgePress` 0 and `uRidgeAmount` 0 and the `smoothRelief` dig (`reliefDig`)
never carries it.
Tilt law: the recorded pen sample tilt `tx` / `ty` (`s.tiltX` / `s.tiltY`
always recorded in `processInput`; `s.azimuth = atan2(−ty, tx)` updates above
hypot 12; `HeldDab.tiltX` / `.tiltY`, snapshotted at `stamp` into `dabTiltX` /
`dabTiltY`); `bindGather` binds `uTiltAcross = tiltAcross(dabTiltX, dabTiltY,
−sin(angle), cos(angle))` right after `uAxis`. TS twins: `tiltMagnitude(tx,
ty) = m <= 12 ? 0 : min(1, m / 60)`, `tiltAcross(tx, ty, axisX, axisY) = mag *
((tx / m) * axisX + (−ty / m) * axisY)`. No tilt → `uTiltAcross` 0 → symmetric;
a tilted pen favours the leaning side (side 1.8 vs 0.2, ratio 9 at ±1, clamped
0..2).

Probe gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
tooth-burial --scenario tooth-burial` (v3 rows 1-12: rows 1-7 grain leveling,
row 8 `corrScreenPaperLuma` diagnostics, row 9 pressure taper sweep, row 10
`emboss-paper-invariance` held-field twin + real-sheet calibration, row 11
`edge-ridge` ladder + interiorSplit base-split pins / pressure ramp /
pressureSplit contrast p=0.5 vs p=1 non-collapse / study tip / tilt / replay /
layer parity, row 12 `water-dilute`) + `compare.mjs neutral-identity` PASS.
Medium relief crest light gate (quick 270101-kz9): `node
packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-crest
--scenario relief-crest` (six rows: darkCrestContrast, lightControl,
flatNeutral, embossZero, replayDigest, liveVsCommitted) + `compare.mjs
relief-crest` PASS.

**Ridge height calibration (revision 2, artist UAT 2026-12-23):** `RIDGE_GAIN`
2.0 → 128.0 (rim height; probe row 11 l100 contrast p = 1: acrylic 0.265 →
0.624, impasto-hard 0.256 → 0.278 on its burial plateau). The response is
sub-linear because the rim band's own thickness feeds the gather burial
feedback (`buryFromFilm`); `RIDGE_PRESS_POW` unchanged 2, pressureSplit
monotone retained (rises 0.077 / 0.028 vs monotoneTol 1e-3).

**The water dilution law (quick 261223-nih).** The wet tools — the Water
tool and watercolor-group brush strokes (`brushGroupOf(b) === 'watercolor'`) —
erode the paint's own relief on their own wet footprint:
`dilute = clamp(RELIEF_DILUTE_GAIN 0.25 * wetAmount, 0, RELIEF_DILUTE_MAX
0.5)` (`reliefDilute` in `toothGate.ts`, non-finite → 0), `relief ← relief *
(1 − dilute * m(x))` drawn through `drawRelief` under ZERO /
ONE_MINUS_SRC_COLOR (`reliefErode`) AFTER `brushWet` inside the same stamp
rect (one Cmd+Z restores both; no new touch). `m(x)` is the wet stamp's own
footprint (radius, angle, grain, grainThr, round) — `drawRelief` / `reliefErode`
carry a trailing `round` argument (default 0; watercolor brush `b.wetRound`,
Water tool `Math.max(b.wetRound, 0.3)`). The 8 Medium surface responses and
Pen 1B (group `'acrylic'`) never dilute; dilute 0 draws nothing
(byte-identical). The layer path is not involved; replay/live parity rides
`eachDab`. Probe row 12 `water-dilute` (COLD paper between row 11 and row 8):
Medium control digest equals row 11's level-50 arm; watercolor-brush and
Water-tool arms drop the overlap mean T with T outside the footprint
unchanged; water-amount monotone (20 → 80) for both tools; Water tool pressure
monotone (0.4 → 1.0); Pen 1B identity; replay digest equality.

**The §4.2 run value-jitter bands (quick 261223-pep).** `makeBristles` narrows
only the two coloured run-reflectance bands: 18 % of runs dark
`m = 0.94 + rng() * 0.05` (0.94–0.99, was 0.80–0.92), 12 % light
`m = 1.02 + rng() * 0.04` (1.02–1.06, was 1.04–1.12); the neutral `else` band
`m = 0.96 + rng() * 0.08` (0.96–1.04), the value-pick thresholds 0.18 / 0.3,
the ±4 % per-fibre jitter (`valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)`)
and the exact RNG draw order/count (6 per run header — one multiplier draw in
all three bands — 8 per bristle) are unchanged. Only the reflectance
multiplier moves: the bristle geometry is identical (same draws), and the T
field / coverage laws are untouched. `Engine.beginBristles` still applies the
multiplier as the flat absorbance offset `level = -Math.log(vj)` through
`LEVEL_COEFFS`; the `shaders.ts` carrier refill `float level = -log(state.w)`
is untouched. Pinned in `bristles.test.ts` (scripted-header band ranges +
boundaries, per-fibre jitter, draw count, geometry-neutrality across bands,
source literals). Probe `tooth-burial`: every row verdict and every reading
outside row 8 unchanged from the pre-change capture (row 12.pass true, replay
/ layer parity equal); `digestPigment`, `digestWhite`, `digestTransparent`,
the `row7.reliefReplaceZero` pigment / ink digests, `digestPaper` (mode 1
renders the paint — `litLinear * paperCol`) and `digestRelief` (a tiny
colour-gated pickup drift: the carrier's `samePaint` liftGate reads the canvas
coefficients, which carry the value-jitter `level`, so `pickup → load →`
gather coverage nudges the relief deposit `uAmount * a`) re-baselined; row 8
screen / T diagnostics recorded. The standalone study sources in
`spike-findings-efx-motion-editor` keep the original study values (historical
copies — never edit).
