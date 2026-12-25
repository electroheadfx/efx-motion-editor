---
name: efx-paint-decal-relief
description: EFX paint decal relief and the thickness-domain laws (Phase 67; quick 261222-fhh/sdc/tgt/vo7, 261223-nih, 261225-gdd) — decal Relief depth (reliefDepth, Height-map deposit into the R16F thickness field), decal normal-detail target (depositDecalNormal, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN), AO map (DECAL_STAMP_AO), linear-light shade fold (captureReliefShadeFrame / reliefShade mode 5, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_SATURATION), thickness-gated display tooth law (toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS 0.008, reliefTooth), relief grain leveling laws (MEDIUM_BURIAL_THICKNESS + burialThickFor, visRelief / visColorFn / paintedWeight / evalBase, LEVEL_BASE 0.85 / REPLACE_KEEP_BASE 0.92, levelRadiusPx, uBurialOn, liveReliefEq, bristleReliefUnifiedFS, tooth-burial v3 probe), thickness pressure taper (reliefTaper, RELIEF_TAPER_LOW 0.28 / RELIEF_TAPER_P_LO 0.25 / RELIEF_TAPER_P_HI 0.60, reliefPress, row 9), pressure-thickness gain (reliefPressure 0..100, Pressure thickness row, thicknessGain, RELIEF_PRESSURE_DEFAULT, uReliefPressure, row 9), paper-level emboss split (uPaperEmboss, setPaperEmboss, Paper tab "Paper emboss", Pen 1B 0, row 10), Medium edge-thickness ridge (reliefEdge 0..100, Edge thickness row, 8 Medium presets 20, RIDGE_GLSL, RIDGE_GAIN 128.0, RIDGE_WIDTH 0.18, TILT_ASYMMETRY 0.8, RIDGE_PRESS_POW 2, RIDGE_BASE_SPLIT 0.25, ridgePress, ridgeBasePress, uRidgeAmount, tiltAcross, row 11), water dilution law (reliefDilute, RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5, wet footprint, row 12), UAT round-1 display law (uPaperFond, fondComp, paperFondAligned, row 8), relief erosion (reliefDig), the ghost relief preview, and the 16-texture-unit display budget. Load before touching decal relief depth, normal/AO maps, the shade fold, the ghost preview, relief erosion, the tooth gate, the grain leveling laws, the pressure taper, the pressure-thickness gain, the edge ridge, the water dilution law, the paper emboss split, the UAT round-1 display law, or any display shader sampler list.
---

# EFX Paint — decal relief, the shade fold and the texture budget (Phase 67)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Reference: `references/decal-relief.md` (seams,
constants, formulas, tests, UAT history). Photo placements themselves:
`Skill("efx-paint-photo-placement")`. Light + emboss: `Skill("efx-paint-emboss-light")`.
Auto-color / colour reference: `Skill("efx-paint-auto-color")`.

## Relief depth — the switch

`reliefDepth` is a per-placement display preference, 0..1, default **0.2**
(20 %, quick 261219-p9u; the store's new-track default and the controller's
no-track fallback agree). It lives on the `PhotoReferenceTrack`
(`setPhotoReferenceReliefDepth`, fail-closed, no undo/revision bump), rides
the `AquarellePhotoEvent` (AQTL v10+; a v9 photo decodes depth 1), and the
modal's Compositing row sits after Opacity (`reliefDepthAvailable` gates a
non-decal source with the "Relief depth needs a decal with a Height map"
tooltip). The canonical photo display encoder carries it (save/sync
fingerprint rotation). Depth **0 is the exact neutral** of every relief
effect (Height, Normal, AO): no deposit, byte-identical frame.

## The bake deposit — both the engine's thickness field

`depositPhotoRelief` (the `AquarelleBakeOptions` hook, called per turn after
the strokes) → `createDecalReliefDepositSeam(adapter, size, decalSets)` →
per placement with maps (the decal set manifest):
`resolveDecalHeightUrl` → `loadDecalHeightBitmap` →
`rasterizeDecalReliefPlacement` (same placement mapping as the diffuse
stamp) → `adapter.depositDecalRelief` → `Engine.depositDecalRelief`
(`decalReliefFS`, ADDITIVE `gl.blendFunc(ONE, ONE)` into the R16F
`relief` field). The CPU mirror is `decalReliefDeposit` in
`packages/efx-watercolor/src/playground/decalRelief.ts` — the fragment is the
GPU copy of that function:

    mask  = height.a * opacity                      (opacity mask × placement opacity)
    c     = max(0, depth * mask * height.r)          (pure deposit — no tooth term, 261220-gs6)
    out   = c  (additive)

The deposit clamps at 0 (negative runs already dug are kept). The brush
deposit (`reliefFS`) is pure thickness too (`o0 = vec4(uAmount * f)`); the
paper tooth is display-time and thickness-gated (see the tooth law below).
The same thickness field then feeds `displayFS`'s emboss block — see
`Skill("efx-paint-emboss-light")`.

**Normal detail (67-UAT normal-detail mix).** `resolveDecalNormalUrl` →
`reorientDecalNormalRaster` (mirror by a negative scale, then rotate the
vector components into the document frame — canvas θ clockwise, doc-GL y-up;
nz stays in B, mask in A) → `adapter.depositDecalNormal` →
`Engine.depositDecalNormal` → `decalNormalFS` over-blend
(SRC_ALPHA/ONE_MINUS_SRC_ALPHA; `w = mask · opacity · depth`) into the
lazily-created RG16F `decalNormal` target (outside `docTargets()`; cleared
with the sheet, carried across resize, freed with the document).
`DECAL_NORMAL_GAIN = 0.7` (0.35 at depth 1.0 → 0.7 at the 0.5 default: same
crest-glint read). `DECAL_SHADE_GAIN = 8` scales ONLY the diffuse shade
normal (`nShade`); the crest glint keeps the unscaled `n`. `uDecalNormalOn`
gates the term — 0 (no raster) leaves the emboss byte-identical.

**AO / micro-shadows.** `resolveDecalAoUrl` +
`createDecalOcclusionImageLoader(decalSets)` (memoized per URL) →
`resolveOcclusionImage` in the compositor deps; the AO byte (manifest tags
it sRGB) is sRGB-decoded, raised to `DECAL_STAMP_AO = 1.25` and multiplied
in linear light, mask-gated: `factor *= 1 + (aoLin^1.25 − 1)·mask`.

## The shade fold — the decal is lit on the blank bake sheet

The display emboss (`uReliefBump`, `uLightIntensity`, `uSpecHalf`) scales
pigment transmittance, and the bake composites the decal under the sheet —
shade 1 there. So the bake captures the engine's own **relief-shade raster**
(`captureReliefShadeFrame` → `exportCanvas('reliefShade')`, mode 5: R =
round(128 + (shade − 1)·128), G = clamp01(crestGlint), B 0, A 1) in the same
adapter slot as the frame and hands it to `compositePhotoPlacements` as the
**7th argument** (only when photo placements are active on the frame; null
on posed frames like the coverage raster). `shadeStampBytes` folds it onto
the white-matted stamp in LINEAR light:

    mask   = presence byte / 255                (0 = white matte, byte-copy)
    factor = (1 + (shadeByte − 128)/128) · (1 + (DECAL_STAMP_LIGHT − 1)·mask)
    ∘ AO:  factor *= 1 + (aoLin^DECAL_STAMP_AO − 1)·mask
    stamp  = toSrgb(toLinear(stampT) · factor)
    stamp  = y + (stamp − y)·DECAL_STAMP_SATURATION      (Rec.709 luma, linear)
    out    = encode(stamp) + glintByte                   (byte-additive, clamped)

`DECAL_STAMP_LIGHT = 1.5`, `DECAL_STAMP_SATURATION = 1.06`. A texel with
`mask = 0` is copied byte-for-byte (the white matte is never lit); a flat
shade byte 128 and glint 0 are the exact neutral; alpha is copied. The fold
is applied by `combinePhotoByCoveragePixels` (primary) and
`combinePhotoUnderSheetPixels` (fallback) — both take
`(…, blendMode, presence, reliefShade, occlusion)`.

## Ghost preview — the baked look before Paint

`drawDecalReliefGhostPreview` (in `drawReferenceGhost`, before the plain
ghost) renders the CPU port of the emboss + fold on a cached canvas:
`decalReliefShadeRaster` mirrors the display shader literals
(`DECAL_PREVIEW_*`, drift-guarded by tests), `shadeStampBytes` does the fold,
the cache key covers sourceRef / transform / zoom / reliefDepth / opacity /
grade / light. Maps decode async: `decalReliefPreviewVersion` bumps when the
Height/Normal/AO loader settles and the ghost layer re-draws (the layer's
effect depends on the signal). No maps, depth 0, or a plain image → fall
through to the plain ghost (`drawReferencePlacementGraded`).

## Relief erosion — Cmd+drag digs the thickness field (67-02)

A Cmd-held (`s.smoothRelief`) stroke replaces the earlier relief-smoothing
path: `Engine.reliefDig` is the NEGATIVE deposit through `reliefFS` —
`drawRelief(-amount)` under `FUNC_ADD / ONE / ONE` (c' = c − amount·f), then
a `MAX`-equation `drawRelief(0)` pass clamps at c = 0. Same tip footprint
and dry re-threshold as the deposit (the deposit carries no tooth term since
261220-gs6). Relief ONLY: no pigment, no
water, no coverage, no sim wake; undo rides the wake-free `touch(...)` taken
first (the relief pool snapshots `this.relief`). `Emboss 0` → digAmount 0
(inert: no dab, no rng, no touch); a bristle response erodes through its
REAL coverage (`bristleReliefErode`); an open layer stroke erodes nothing on
the sheet. Shortcut help: "⌘ + drag — Erode the relief (no paint)".

## The shared thickness-gated display tooth law (67-07, 261220-gs6)

ONE GLSL helper (`TOOTH_GATE_GLSL` in `shaders.ts`): the calibration
constants `DECAL_RELIEF_TOOTH_WEIGHT` (0.25), `DECAL_RELIEF_PAPER_HEIGHT_MID`
(0.5) and `TOOTH_BURIAL_THICKNESS` (0.008 raw relief units), plus
`toothGate(above) = 1 − smoothstep(0, 1, above)` and
`toothVisibility(thickness) = toothGate(clamp(thickness / TOOTH_BURIAL_THICKNESS, 0, 1))` —
full paper tooth at thickness 0 (bare paper), exactly zero at and above
0.008 (the measured solid-film p99 0.008881; the median 0.006397 keeps
≈0.10 of the tooth). It is interpolated ONLY in `displaySource`, through
module-scope `toothHelpers`: `reliefTooth(uv, thickness) = thickness · (1 +
DECAL_RELIEF_TOOTH_WEIGHT · toothVisibility(thickness) · (paper.g − 0.5))`
wraps the four emboss taps (l, r, b, t) in both emboss arms; the centre `c`
stays the raw `texture(uRelief, uv).x`, and `reliefTooth(uv, 0) = 0` exactly.
`reliefFS` and `decalReliefFS` no longer carry the snippet (pure deposits);
the Solid surface tooth reads the same `toothVisibility(thickness)` with no
floor. TS twin: `toothGate` / `toothVisibility` / `TOOTH_BURIAL_THICKNESS`
in `toothGate.ts` (the `aboveComposite` coverage gate is removed).

## Relief grain leveling — the Medium burial and equalization laws (quick 261222-fhh)

**Law 1 — the Medium burial-thickness table.** `MEDIUM_BURIAL_THICKNESS`
(`toothGate.ts`, frozen): `bristle-round` 0.0173 · `bristle-acrylic` 0.0084 ·
`bristle-impasto-soft` 0.0250 · `bristle-impasto-hard` 0.0250 ·
`bristle-chalk` 0.0172 · `bristle-fiber-soft` 0.0040 · `bristle-solid` 0.0069 ·
`bristle-solid-paint` 0.0068; unknown / non-surface → `LEGACY_BURIAL_THICKNESS`
0.008 via `burialThickFor(id)`. T_bury rides the marker's B lane (`uMarkerBurial`
in `bristleMarkerFS` / `strokeLayerMarkerFS`: `uMarkerBurial · g.alpha`; the
marker is RGBA16F — history pool-0 sixth slot `HALF_FLOAT_RGBA`, `captureWhole`
4 channels, `uploadWhole` gl.RGBA), decoded per texel as
`solidBury = clamp(solidK.z / solidK.x, 0.004, 0.025)`.

**The leveling helpers (`TOOTH_GATE_GLSL` / `TOOTH_LEVEL_GLSL`).**
`visRelief(T, b)` = 1 − smoothstep over `(T − 0.05·b) / max(0.95·b, 1e-5)`
(closes at 1.0·b — tooth height); `visColorFn(T, b)` the same curve from
`0.25·b` over `1.20·b` (closes at 1.45·b — colour paper grain);
`paintedWeight(t, b) = smoothstep(0, 0.50·b, t)` (sampleOldMean tap weight);
`evalBase(tS, tAvgS, cov, repW, lvl, keep)` = `mix(mix(tS, tAvgS,
clamp(lvl·cov, 0, 1)), tAvgS·keep, clamp(repW, 0, 1))`, `LEVEL_BASE = 0.85`,
`REPLACE_KEEP_BASE = 0.92`; `levelRadiusPx(rStart) = clamp(rStart·0.45, 4, 20)`
frozen per stroke (`s.levelRadiusPx`, `beginLevel`). The 9-tap painted-weighted
`sampleOldMean` (0.24 centre / 0.11 axial / 0.08 diagonal) reads the old relief.

**Law 1 — display burial + deposit burial.** Display: `solidSurfC` /
`solidPaint` read `gPaper = visColorFn(T, solidBury)` and
`visC = visRelief(...)` frozen ONCE at the centre texel (8 taps share it);
`paperColourVis` / the centred `paperTint` and the gran block (`gPaperGran`,
TS template — neutral bytes untouched). Deposit: `SOLID_HEIGHT`
(`bristleGatherSource` surface only) encloses ONE `if (uBurialOn > 0.5)` gate —
`buryFromFilm = smoothstep(0.05·b, b, tPrev)` (`uReliefRead` / `uHasReliefRead`),
`buryPress = smoothstep(0.25, 0.60, uPressure)`, `buryGain = clamp(uReliefPressure,
0, 1)`, `buryFromPress = (buryGain <= 0.5 ? 2·buryGain·buryPress : buryPress +
(2·buryGain − 1)(1 − buryPress)) · interiorMask` (quick 261225-gdd: the burial
ramp rides the thickness gain; `uReliefPressure` declared once in
`SOLID_GATHER_UNIFORMS` — surface gather only — and bound in `bindGather` from
`clamp(this.params.reliefPressure, 0, 1)`; `interiorMask` outside the gain),
`bury = max(...)`, `height = mix(paperH, 0.5, max(rimClean, bury))`;
`uBurialOn = isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0`
(`burialOn()`), `uSolidBurialThick = burialThickFor(id)`.

**Law 2 — the layer path.** `levelActive = reliefAmount >= 0 && burialOn()`
removes the per-dab `bristleReliefErode`; `strokeLayerReliefFS` evaluates
`evalBase` on both arms behind `uLevelActive` (uniforms `uBurialThick,
uLevelBase, uKeepBase, uLevelRadiusPx, uLevelActive`; `uMarker` on unit 3)
through the shared `bindStrokeLayerRelief`; the live equalized field
`liveReliefEq` (`refreshLiveReliefEq`, scissored) binds on unit 7 (the `uRelief`
slot) for the surface-layer display program ONLY — the 16-unit sampler budget
stands, no 17th sampler; merge pass 4 `strokeLayerMarkerFS` writes the B lane
through `uSolidLiveBurial`.

**Law 2 — the direct path (unified MRT).** `beginLevel` snapshots `relief` →
`reliefStart` and zeroes the previous direct stroke's `strokeFilm` bbox; per dab
the stamp blits `relief → reliefRead` and `strokeFilm → strokeFilmRead` over the
dab rect BEFORE the ink pass, then ONE no-blend MRT draw of
`bristleReliefUnifiedFS` (helper `bristleReliefUnifiedSource`; base + four
surface permutations) into `unifiedFBO` (attachment 0 = `relief.tex[0]`, 1 =
`strokeFilm.tex[0]`): `target = a * uCoverTarget * g.alpha`, `dBase =
evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase) − evalBase(tS,
tAvgS, prevCov, prevRepW, ...)` (never reads `tCur` — ∂dBase/∂tCur === 0),
`oRelief = max(0, tCur + dBase + uAmount·a)`, `oStrokeFilm = (newCov, newRepW)`.
Units 5/6/7 = `uStrokeFilmRead` / `uReliefStart` / `uMarker`; unit 13
`uReliefRead` binds: layer+burial → `liveReliefEq`, direct → `reliefRead`,
else `reliefRead` — NEVER the relief draw target (Chrome's static feedback
check drops the draw when `uReliefRead` aliases the target). Transient targets
`reliefStart`, `reliefRead`, `strokeFilm`, `strokeFilmRead`, `liveReliefEq`
join `docTargets()` (resize / dispose / wipe for free). Probe gate:
`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
--scenario tooth-burial` (v3 rows 1-12: rows 1-7 grain leveling, row 8 the
UAT round-1 screen-correlation diagnostics, row 9 the pressure taper sweep,
row 10 `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) +
`compare.mjs neutral-identity` PASS.

## The thickness pressure taper — pressure sets the paint thickness (quick 261222-sdc)

`reliefTaper(p) = 0.28 * smoothstep(0.25, 0.60, p) + 0.72 * smoothstep(0.60, 1.0, p)`
(`toothGate.ts`, the ONE pressure authority, TS twin of the gather ramp):
`RELIEF_TAPER_LOW = 0.28`, `RELIEF_TAPER_P_LO = 0.25`, `RELIEF_TAPER_P_HI = 0.60`,
`RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW` — 0 below p = 0.25 (a light pen
lays no thickness: bare paper keeps its grain), 0.28 exactly at p = 0.60 (the
T_bury anchor), 1 exactly at p >= 1 (full-press thickness unchanged —
`reliefTaper(1) === 1`). Engine `reliefAmount` uses
`reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` and
`P.emboss * amount * RELIEF_GAIN * reliefPress` at both sites (the normal
deposit and the smoothRelief dig branch); `EMBOSS_PRESS_FLOOR` / the old
`embossPress` pressure floor is deleted. The pigment conc law
`(solidFilm ? 1 : 0.4 + 0.6 * pr)` stays untouched, and the solid arms
(`SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`) stay pressure-free. The
gather's `SOLID_HEIGHT` `buryFromPress` shares the same anchors and rides the
same gain: `buryPress = smoothstep(0.25, 0.60, uPressure)`, `buryGain =
clamp(uReliefPressure, 0, 1)`, `buryFromPress = (buryGain <= 0.5 ?
2·buryGain·buryPress : buryPress + (2·buryGain − 1)(1 − buryPress)) *
interiorMask` (quick 261225-gdd; `interiorMask` outside the gain; gain 0 → 0
burial whatever the contact pressure, 0.5 → bit-identical to the ramp, 1 →
`interiorMask`; `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` —
surface gather only — and bound in `bindGather` from
`clamp(this.params.reliefPressure, 0, 1)`). `uPressure` is the
contact pressure (`bristleContactPressure`), so a bristle response with a
speed/pressure link (every surface brush except `bristle-solid`, which pins
pressureLink/speedLink 0) sees the shaped value there. Probe row 9
(`toothBurialV3`: `TOOTH_BURIAL_V3_TAPER_PRESSURES` 0.05..1.0,
`TOOTH_BURIAL_V3_TAPER_BRUSHES` bristle-acrylic + bristle-impasto-hard,
`TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE` 0.2, thresholds `row9: { lowVis:
0.85, highVis: 0.05 }`) runs on the COLD paper pin before row 8.

## The pressure-thickness gain — reliefPressure owns how pressure adds thickness (quick 261225-gdd)

Canonical `reliefPressure` 0..100 (default 50; `params.ts`
`clamp01(num(p.reliefPressure, d.reliefPressure) / 100)` → Engine
`Params.reliefPressure` 0..1; `MediumParamKey`, the watercolor record derives
50, the acrylic record states 50; the eight Medium surface preset bags and
Pen 1B carry **50**, a legacy bag without the key resolves to 50). The Paint
tab's Relief group carries the 'Pressure thickness' row after Edge thickness
(`{ key: 'reliefPressure', label: 'Pressure thickness', group: 'relief', paint:
BRISTLE_MEDIA }` — acrylic paint context only, 0..100 step 1; the top bar and
the Render tab carry none). The law is `thicknessGain(t, r)` in `toothGate.ts`
(`RELIEF_PRESSURE_DEFAULT = 0.5`): `t = clamp01(t)`; non-finite t → r;
`t <= 0.5 -> 2t·r`; `t >= 0.5 -> r + (2t − 1)(1 − r)`. Anchors: 0 → 0
whatever the pressure, 25 → 0.5·R, 50 → R bit-for-bit (today's look), 75 →
0.5 + 0.5·R, 100 → exactly 1 whatever the pressure. Both Engine `reliefAmount`
sites wrap the effective base press — brush: `reliefPress =
thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)` (`basePress =
bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`); smoothRelief
dig: `thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`; solid
responses (R = 1) read 0 → 0, 25 → 0.5, 50 → 1, 75 → 1, 100 → 1. `reliefTaper`
stays the ONE deposit pressure authority. The ridge is exempt via
`uRidgeAmount` (see the ridge section); the positive deposit gate
`reliefAmount > 0 || (bristle && ridgeAmount > 0)` keeps the ridge drawing at
gain 0. Play-script record/replay rides `AQUARELLE_GLOBAL_KEYS` +
`stored.params` (old bags fall back to 50). Pins: `pressureThickness.test.ts`,
`toothGate.test.ts`, `solidMarker.test.ts`, `relief.test.ts`, `params.test.ts`,
`mediums.test.ts`, `brushes.test.ts`, app `aquarelleParamVisibility.test.ts`,
`mediumSelection.test.ts`, `aquarelleBrushDefaults.test.ts`.

## The Medium edge-thickness ridge — a raised lip at the stroke border (quick 261222-vo7)

`reliefEdge` is the canonical Medium edge-thickness key, 0..100 (default 0;
`params.ts` `clamp01(num(p.reliefEdge, d.reliefEdge) / 100)` → Engine 0..1;
`MediumParamKey`, the watercolor/acrylic records carry 0; the eight Medium
surface preset bags carry **20**, Pen 1B carries **0**; app
`aquarelleRecordState.ts` mirrors `reliefReplace` at all five sites —
interface, `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` 0, both
bag-apply sites — and the Paint tab's Relief group carries the 'Edge thickness'
row beside Emboss (`AQUARELLE_PARAM_ROWS` entry `{ key: 'reliefEdge', label:
'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }` — acrylic paint
context only, 0..100 step 1 through the GlobalSlider defaults; the artist UAT
revision 2026-12-23 moved it out of the Render tab's Brush & tip section —
`RightPanelLightTab.tsx` now carries Replace alone; the top bar carries none)).
`RIDGE_GLSL` in `shaders.ts` (constants through `glslFloat`, TS twins in
`toothGate.ts`): `RIDGE_GAIN = 128.0`, `RIDGE_WIDTH = 0.18`, `TILT_ASYMMETRY =
0.8`, `RIDGE_PRESS_POW = 2` (plus the TS-only `RIDGE_BASE_SPLIT = 0.25`):

    ridgeEdge(across, a, tiltAcross):
      band = smoothstep(1.0 - RIDGE_WIDTH, 1.0, abs(across))
      side = clamp(1.0 + TILT_ASYMMETRY * tiltAcross * sign(across), 0.0, 2.0)
      return band * a * side
    ridgePress(p) = pow(clamp(p, 0.0, 1.0), RIDGE_PRESS_POW)
    edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e     e = ridgeEdge(across, a, uTiltAcross)

The edge term sits ON TOP of the gather's coverage `a`, never replaces it:
`bristleReliefFS` writes `o0 = vec4(uAmount * a + edgeTerm)`; the unified
source writes `oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm),
…)`; the surface permutations inherit both via the `BRISTLE_GATHER` replace and
`Gathered` is never widened. `across` is the dab's across axis
(`dot(rp, uAxis) / uRadius` unified, `q.x` in `bristleReliefFS`). The band is
multiplied by the gather's masked coverage `a`: the lip is **tip-aware** — zero
where the tip mask is 0 (`a <= 1e-3` discards), so the knife / imported tip
draws a jagged-contour lip and **no per-dab rings** are ever painted (the base
`a` stays untouched; the tilt factor multiplies ONLY `edgeTerm`).
**Pressure split (quick 261222-vo7 artist UAT revision 2026-12-23).** The
artist asked for the global thickness to be LESS pressure-sensitive than the
edge ("la pression gère l'épaisseur générale mais aussi l'épaisseur du bord …
la sensibilité à la pression de l'épaisseur global moins forte que celle des
bords"). The edge rides `ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW =
2)` (TS twin `ridgePress`, NaN → 0), fed the AUTHORED stroke pressure through
its own uniform `uEdgePress` — never the gather's `uPressure`, which is the
contact pressure (`contactPr = bristleContactPressure(...)`) and
ACRYLIC_RESPONSE_PHYSICS pins pressureLink 0 / speedLink 0 on all eight Medium
presets, so it sits at 1 across the probe band and `ridgePress(uPressure)`
would be inert. The base keeps `reliefTaper` with a gentle edge split above
`RELIEF_TAPER_P_HI` (0.60): TS twin `ridgeBasePress(p, reliefEdge)` returns
`reliefTaper(p)` bit-for-bit when `reliefEdge <= 0` or `p <= P_HI`, else
`reliefTaper(p) * (1 − RIDGE_BASE_SPLIT * clamp01(reliefEdge) *
smoothstep(P_HI, 1, clamp01(p)))` (`RIDGE_BASE_SPLIT = 0.25` → at reliefEdge
100 the full-pressure base is 0.75 of `reliefTaper`); Engine `basePress =
bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`, then `reliefPress
= thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)` and `ridgeAmount
= solidFilm ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN : P.emboss * amount
* RELIEF_GAIN * basePress` (quick 261225-gdd: the ridge rides the PRE-GAIN
`ridgeAmount` — `uRidgeAmount` replaces `uAmount` inside `edgeTerm`, so
`ridgePress` is the only exempt pressure curve; at default 50 `ridgeAmount ===
reliefAmount` bit-for-bit); `reliefTaper` itself is untouched (the solidDig
path keeps it, wrapped in the same `thicknessGain`). **reliefEdge 0 is the exact
identity** (`ridgePress` multiplies by 0, `ridgeBasePress` = `reliefTaper`:
`edgeTerm = 0`, existing digests byte-identical). **Tilt law.** Every
sample records its raw tilt (`s.tiltX = q.tx`, `s.tiltY = q.ty`; carried on
`HeldDab`); the stamp snapshots `dabTiltX/dabTiltY` and `bindGather` binds
`uTiltAcross = tiltAcross(dabTiltX, dabTiltY, −sin(angle), cos(angle))` against
the dab's `uAxis` right after `uAxis`. `toothGate.ts` twins:
`tiltMagnitude(tx, ty) = 0` at `hypot <= TILT_THRESHOLD_DEG` (12) else
`min(1, hypot / TILT_MAG_REFERENCE)` (60) — the same 12° threshold as
`s.azimuth = atan2(−ty, tx)`; `tiltAcross(tx, ty, axisX, axisY) = mag * ((tx/m)
* axisX + (−ty/m) * axisY)` (tilt direction `(tx, −ty)/m`, the `s.azimuth`
convention). No tilt (vertical pen, mouse, ≤ 12°) → `uTiltAcross = 0` → factor
1 on both sides; tilted → the leaning side (`sign(across) = sign(uTiltAcross)`)
scales up to `1 + TILT_ASYMMETRY = 1.8`, the opposite side down to `0.2`
(clamped 0..2), flipping with the tilt direction. Engine: `uReliefEdge =
P.reliefEdge`, `uEdgePress = clamp(pr, 0, 1)` and `uRidgeAmount = ridgeAmount`
at the direct unified
(`directLevel`) and `bristleReliefPass(..., P.reliefEdge, clamp(pr, 0, 1), ridgeAmount)`
(non-direct / layer path: `bristleReliefPass` → `layerRelief` when a layer is
open, merge pass 3 `strokeLayerReliefFS`, `liveReliefEq`) sites;
`bristleReliefErode` binds `uReliefEdge = 0`, `uEdgePress = 0` and
`uRidgeAmount = 0`; the positive deposit gate is `reliefAmount > 0 || (bristle
&& ridgeAmount > 0)` so a positive-emboss bristle stroke still draws the ridge
at gain 0; the smoothRelief dig (`reliefDig` / `drawRelief`) and watercolor
`reliefFS` never carry the ridge. Probe **row 11** (edge-ridge, COLD paper between row 10 and
row 8 of `tooth-burial`): ladder (`bristle-acrylic` + `bristle-impasto-hard`,
p 0.5 / 1, reliefEdge 0 / 50 / 100 — band-weighted edge mean T minus interior,
monotone; the interior arms also pin the base split — `(ridgeBasePress(p,
e/100) − reliefTaper(p)) / reliefTaper(p)` on the l0 interior mean within
`splitTol` 0.02), pressure ramp (p = 0 contrast 0; p = 1 positive),
**pressure split** (l100 contrast at p = 0.5 vs p = 1 on acrylic and
impasto-hard: `nonCollapse` contrast(p=1) >= contrast(p=0.5) with rise >
`monotoneTol`, `positiveBoth` contrast(p=0.5) > `contrastTol`), study tip
(mask-0 texels ridge 0; mask > 0 ridge positive, paired rises base-corrected
by `ridgeBaseScale100 = ridgeBasePress(1, 1) / reliefTaper(1)` = 0.75), tilt
arms (ty 0 / 20 / 40 / 60 / −40, tx ±40, ty 8 below threshold: symmetric,
favored side, monotone in |ty|, flip, arithmetic ratio vs `(1 + A·|t|)/(1 −
A·|t|)` — measured in the burial-free linear regime with `reliefReplace: 0`),
replay (identical T), layer parity (max|dT| = 0, live = committed). Capture
`ridge` carries `pressPow: RIDGE_PRESS_POW, baseSplit: RIDGE_BASE_SPLIT`. Pins:
`edgeRidge.test.ts`, `harness.test.ts` row 11, app Row pins.

**Ridge height calibration (revision 2, artist UAT 2026-12-23).** The artist
reported the lip does not read higher than the flow at Edge thickness 100
("the edge have not higher height than the flow"). `RIDGE_GAIN` raised 2.0 →
128.0 (TS constant only; `RIDGE_GLSL` interpolates via `glslFloat`). The
response is strongly sub-linear — the rim band's own thickness feeds the
gather's deposit-burial feedback (`buryFromFilm = smoothstep(0.05·b, b,
tPrev)` raises the threshold as the band thickens), so the rim deposit
saturates near its burial thickness. Probe row 11 l100 weighted
edge-vs-interior contrast (p = 0.5 / p = 1) by gain: 2.0 → acrylic 0.016 /
0.265, impasto-hard 0.048 / 0.256; 24 → 0.178 / 0.383, 0.169 / 0.270; 64 →
0.367 / 0.495, 0.214 / 0.274; 96 → 0.466 / 0.562, 0.235 / 0.276; **128 →
0.547 / 0.624 acrylic, 0.250 / 0.278 impasto-hard** (chosen; impasto-hard is
on its plateau — its interior is already 0.083 thick and its rim band buried;
the extrapolated pressureSplit crossover is ~190, and at 128 the tightest rise
is 0.028 vs monotoneTol 1e-3). `RIDGE_PRESS_POW` unchanged 2; `reliefEdge` 0
identity byte-identical; rows 1-10 digests unchanged; row 11 captures a
`lateralProfile` diagnostic (12 bins of 0.1 over |across| < 1.2, mid-body mean
T, recorded only).

## The water dilution law — the wet tools erode thickness on their wet footprint (quick 261223-nih)

The wet tools thin the paint's OWN relief field where they lay their wet
stamp. The law (`toothGate.ts` TS twin; no GLSL — the erode reuses
`drawRelief`):

    dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX)    // non-finite -> 0
    relief <- relief * (1 - dilute * m(x))   drawn through drawRelief under ZERO / ONE_MINUS_SRC_COLOR (reliefErode)

`RELIEF_DILUTE_GAIN = 0.25`, `RELIEF_DILUTE_MAX = 0.5` (starting values
calibrated once on probe row 12 + live UAT — never retuned to force a probe
pass). `reliefDilute(wetAmount)` clamps to [0, 0.5]. `wetAmount` is the exact
amount handed to `brushWet`: the Water tool's `amp` and the watercolor
brush's `wet`; `m(x)` is the wet stamp's own footprint (same radius, angle,
grain, grainThr and round). `brushWet` writes the wet field only — the dilute
is an ADDITIONAL `this.reliefErode(x, y, r, angle, dilute, grain, grainThr,
round)` drawn AFTER `brushWet` inside the same stamp rect (`touch` extent
1.5). Undo rides `brushWet`'s touch rect (one Cmd+Z restores both; no new
touch). `drawRelief` / `reliefErode` carry a trailing `round: number = 0`
argument forwarded to `bindFootprint` (every other caller byte-identical):
the watercolor brush passes its `b.wetRound` with the wet radius
`dr * (1 + 0.12 * b.wetRound)`; the Water tool passes
`Math.max(b.wetRound, 0.3)` with `dr`. Gate: the Water tool case, and in the
brush case `brushGroupOf(b) === 'watercolor'` — the eight Medium surface
responses and Pen 1B (group `'acrylic'`) never dilute; dilute 0 draws
nothing (byte-identical). The layer path is not involved (a sheet-path draw
on the shared relief target); replay/live parity holds because the erode
rides `eachDab` in the shared stamp path. Probe row 12 `water-dilute` (COLD
paper between row 11 and row 8 of `tooth-burial`): the Medium control
(`bristle-acrylic`, p 1, reliefEdge 50) digest equals row 11's ladder
level-50 arm; the watercolor-brush and Water-tool arms drop the overlap mean
T while T outside the water footprint stays unchanged; water-amount monotone
(20 -> 80) for both tools; Water tool pressure monotone (0.4 -> 1.0); Pen 1B
identity; replay digest equality. Capture `dilute` carries
`gain: RELIEF_DILUTE_GAIN, max: RELIEF_DILUTE_MAX`. Pins:
`toothGate.test.ts`, `relief.test.ts`, `edgeRidge.test.ts` (`brushGroupOf`),
`harness.test.ts` row 12.

## Paper emboss — decoupled from the brush Emboss (quick 261222-tgt)

The paper tooth and the paint relief are TWO amplitudes. `uPaperEmboss` is a
surface-only uniform (declared once in both surface variants, never in
`displayFS` / `displayLayerFS`), default 0.3, bound per draw by
`Engine.setPaperEmboss` (clamp 0..2, non-finite → 0.3, compare-then-write with
redraw; `getPaperEmboss()` reads it) after the `uPaperFond` bind. The
per-stroke `solidAmp` (marker G lane / max(R, 1e-5), the brush Emboss) scales
the PAINT relief ONLY: the T term of `solidSurfC`, `solidPaint`, the study
shade (hue tint), occlusion and glint. The paper tooth rides `uPaperEmboss`:

    solidSurfC:  amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC
    paperCol:    paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));

At solidAmp 1 / uPaperEmboss 1 the law is bit-identical to the pre-split
arithmetic. The deliberate identity change is Emboss 0: the paint relief is
flat (solidAmp 0) while the paper tooth still shows at `uPaperEmboss` (0.3
default). The deposit and gather are untouched (`reliefAmount` keeps `P.emboss
* amount * RELIEF_GAIN * reliefPress`; SOLID_HEIGHT burial and the gather
untouched by the split) and Pen 1B (`pen` preset) is byte-unchanged — it is NOT a
surface response, never reads `uPaperEmboss`, so its paper emboss is 0 (the
neutral arm with `reliefTooth`). The per-document Paper tab "Paper emboss"
SliderStepper (0..2, default 0.3, mixed-case label) rides the
grainStrength / grainScale seam end-to-end: `paperEmboss` on the
BackgroundFallback paper arm and PhysicPaintRotoBackgroundMetadata (normalized
to 0.3), FALLBACK_PAPER_KEYS, the 3 roto validators in lockstep, studio settings
default 0.3, store `setPaperEmboss`, Studio handler, `buildRotoBackgroundMetadata`,
document revision term, live `getPaperEmboss` → `Engine.setPaperEmboss`, bake
paper + play script renderer + roto frame draw. The aquarelle bake fingerprint
carries `|emb:${paperEmboss ?? 0.3}` (a one-time cache rotation; the digits
name the law above). Probe row 10 `emboss-paper-invariance` proves the split: the
held-field twin (one real field, solidAmp swept 0 / 0.5 / 1.0) shows the
paper-tooth terms invariant and the paint term scaling, and real-sheet Emboss
0 / 1 / 2 records solidAmp and deposit calibration (T scales with Emboss, so
tooth equality is NOT asserted across levels). Pins: `paperEmboss.test.ts`,
`solidMarker.test.ts`, `solidTuning.test.ts`, `relief.test.ts`, `harness.test.ts`
row 10.

## The UAT round-1 Studio-screen display law (quick 261222-fhh UAT round 1)

The Studio screen composites the DOM fond layer × the tracks group with CSS
`mix-blend-mode: multiply` — the DOM fond IS the engine's own paperSheet at
texture coefficient 1 (the DOM fond, onion and flatten paint on the document
paper seed). The live (mode 4) and capture (mode 2) display surface modes
return BEFORE the Law 1 paper section, so on the Studio screen the surface's
displayed transmittance would be multiplied by the DOM paper a second time.
`uPaperFond` (surface-only uniform, 1 = the DOM fond underneath is this
engine's own paperSheet) + `fondComp` (modes 4 / 2 when `uPaperFond > 0.5`):
`lit = min(targetSrb / max(fondSrb, vec3(1e-4)), vec3(1.0))` with
`targetSrb = toSRGB(fromSRGB(lit) * paperColourT(paper, uPaperTint, gPaper))`
and `fondSrb = toSRGB(paperColourT(paper, uPaperTint, 1.0))` — the surface
display pre-compensates the live transmittance against the aligned DOM fond
(multiply can never brighten past the fond). The neutral gate reads
`&& uPaperFond < 0.5` (`neutralGate`) so the flag-off path stays
byte-identical. Engine: `paperFondAligned` (default false), `setPaperFondAligned`
/ `getPaperFondAligned`, bound in `drawDisplay` (`uPaperFond`); the
`engineAdapter` `paperFondAligned` option sets it on a created engine (never
on an injected engine). Probe row 8 records `corrScreenPaperLuma`
(`toothBurialV3CorrMasked`) as Studio-screen emulation evidence — NOT a gate;
it switches the engine to TONED paper and runs AFTER rows 1-7 and row 9 (COLD
paper).

## The 16-texture-unit budget (paint regression, 67-UAT-2)

A fragment shader S using more than `MAX_TEXTURE_IMAGE_UNITS` (16) samplers
fails at LINK — `GL.program` throws inside `Engine.drawDisplay` on the first
live stroke and the paint render loop dies (strokes still recorded, nothing
renders — the 2026-12-19 "I cannot paint anymore" regression). The four
display variants carry: `displayFS` 11, `displayLayerFS` 15,
`displaySurfaceFS` 12, `displaySurfaceLayerFS` 16. The surface+layer variant
is the one that omits `uDecalNormal` (`const decalNormalDetail = !(layer &&
surface)`): it is live-only and a live engine carries no decal normal
(deposits are bake-only) — keeping its sampler took the program to 17 and
broke the first live Medium stroke (`solidPick` is true once a marker is on
the sheet, so EVERY later live stroke draws through it). `decalNormal.test.ts`
pins the four counts ≤ 16. Any new sampler in a display variant MUST bump a
count down or live in a variant that can afford it — never add a 17th.

## Seams and files

| Concern | File |
| --- | --- |
| Decal relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`; display tooth calibration consumed by shaders.ts) |
| Relief grain leveling (261222-fhh) + thickness pressure taper (261222-sdc) + pressure-thickness gain (261225-gdd) | `toothGate.ts` (`MEDIUM_BURIAL_THICKNESS`, `LEGACY_BURIAL_THICKNESS` 0.008, `burialThickFor`, `LEVEL_BASE` 0.85, `REPLACE_KEEP_BASE` 0.92, `LEVEL_RADIUS_FACTOR` 0.45 / `_MIN_PX` 4 / `_MAX_PX` 20, `levelRadiusPx`, `evalBase` + `visRelief` / `visColorFn` / `paintedWeight` TS twins, `reliefTaper` + `RELIEF_TAPER_LOW` 0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI` 0.60 / `RELIEF_TAPER_HIGH`, `thicknessGain` + `RELIEF_PRESSURE_DEFAULT` 0.5), `shaders.ts` (`TOOTH_LEVEL_GLSL`, `sampleOldMeanGLSL`, `bristleReliefUnifiedSource` / `bristleReliefUnifiedFS` + four surface permutations, `SOLID_HEIGHT` burial (`buryPress` / `buryGain` / `buryFromPress` through `uReliefPressure` — `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS`, surface gather only), `uBurialOn`, `uLevelActive`, `strokeLayerReliefFS`, `strokeLayerMarkerFS` B lane, `uPaperFond` + `fondComp` + `neutralGate`), `Engine.ts` (marker RGBA16F B lane, `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both `reliefAmount` sites, `bindGather` `gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1))`, `liveReliefEq`, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`, `unifiedFBO`, `bindStrokeLayerRelief`, `bindGather` unit 13 `uReliefRead`, `refreshLiveReliefEq`, `directLevelActive`, `paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned`, `uPaperFond` bind in `drawDisplay`), `params.ts` (`reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100)`, default 50), `mediums.ts` (`MediumParamKey` `'reliefPressure'`, watercolor derives 50, acrylic 50), `brushes.ts` (8 Medium presets + Pen 1B `reliefPressure: 50`), app `view/aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` 50, both bag-apply sites), `view/aquarelleParamVisibility.ts` (`Pressure thickness` row in the Relief group after Edge thickness, `BRISTLE_MEDIA`), `adapter/engineAdapter.ts` (`paperFondAligned` option — created engines only); paper emboss (261222-tgt): `uPaperEmboss` uniform + `solidSurfC` paper term + `paperCol` correction form in `shaders.ts`, `setPaperEmboss` / `getPaperEmboss` in `Engine.ts`, `paperEmboss` option / paper pass-through in `engineAdapter.ts`, `|emb:` in `aquarelleBake.ts`; tests `toothGate.test.ts`, `pressureThickness.test.ts`, `relief.test.ts`, `solidMarker.test.ts`, `solidMotif.test.ts`, `scattering.test.ts`, `paperEmboss.test.ts`, app `aquarelleParamVisibility.test.ts` / `AquarelleGlobalsPanel.test.ts` / `mediumSelection.test.ts` / `aquarelleBrushDefaults.test.ts`; probe scene `tooth-burial` (`probe/medium-engine/probe.ts` v3 rows 1-12: row 8 `corrScreenPaperLuma` UAT round-1 diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) |
| Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab Relief row artist UAT revision 2026-12-23; ridge height revision 2 2026-12-23 — `RIDGE_GAIN` 128.0; ridge exemption quick 261225-gdd) | `toothGate.ts` (`RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `RIDGE_PRESS_POW` 2, `RIDGE_BASE_SPLIT` 0.25, TS twins `tiltMagnitude`, `tiltAcross`, `ridgePress`, `ridgeBasePress`), `shaders.ts` (`RIDGE_GLSL` + `ridgeEdge(across, a, tiltAcross)` + `ridgePress`, `uReliefEdge`, `uEdgePress` (authored stroke pressure), `uTiltAcross`, `uRidgeAmount` (the pre-gain `ridgeAmount`, ridge exempt from the pressure gain), `edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e` in `bristleReliefFS` + `bristleReliefUnifiedFS` + the four surface permutations, `strokeLayerReliefFS` layer path), `Engine.ts` (`Params.reliefEdge` default 0, `DEFAULT_PARAMS` `reliefEdge: 0`, `basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`, `ridgeAmount` + `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)`, the widened positive gate `reliefAmount > 0 || (bristle && ridgeAmount > 0)`, `dabTiltX` / `dabTiltY` + `s.tiltX` / `s.tiltY` recording, `s.azimuth = atan2(-ty, tx)`, `bindGather` `uTiltAcross`, `uReliefEdge` + `uEdgePress = clamp(pr, 0, 1)` + `uRidgeAmount` binds — direct unified path, `bristleReliefPass(..., reliefEdge, edgePress, ridgeAmount)`, `bristleReliefErode` `uReliefEdge` 0 / `uEdgePress` 0 / `uRidgeAmount` 0), `params.ts` (`reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100)`), `mediums.ts` (`MediumParamKey` `'reliefEdge'`, watercolor derives the default, acrylic 0), `brushes.ts` (8 Medium surface presets `reliefEdge: 20`, Pen 1B `reliefEdge: 0`); app `view/aquarelleRecordState.ts` (interface + `AQUARELLE_GLOBAL_KEYS` + `DEFAULT_AQUARELLE_PARAMS` + bag-apply sites), `view/aquarelleParamVisibility.ts` (`AQUARELLE_PARAM_ROWS` `{ key: 'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }` — Paint tab Relief group beside Emboss, acrylic paint context only, 0..100 step 1; `RightPanelLightTab.tsx` Render tab carries Replace alone), `view/AquarelleGlobalsPanel.tsx` (GlobalSlider rendering); tests `edgeRidge.test.ts` (constants, shader literals, Engine plumbing, params/mediums/brushes pins), `pressureThickness.test.ts` (uRidgeAmount binds + edgeTerm), `harness.test.ts` (row 11 pin), `aquarelleParamVisibility.test.ts`, `AquarelleGlobalsPanel.test.ts`, `physicsPaintRightPanelPaperSingleHome.test.ts`; probe row 11 `edge-ridge` (`TOOTH_BURIAL_V3_RIDGE_*`, `THRESHOLDS.row11`, ladder interiorSplit + pressureSplit arms, capture `ridge` `pressPow` / `baseSplit`) |
| Water dilution law (quick 261223-nih — the wet tools erode thickness on their wet footprint) | `toothGate.ts` (`RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5, `reliefDilute(wetAmount)` = `clamp(GAIN * wetAmount, 0, MAX)`, non-finite -> 0), `brushes.ts` (`brushGroupOf(preset: Pick<BrushPreset, 'group'>)`), `Engine.ts` (brush case after `brushWet`: `if (wet > 0 && brushGroupOf(b) === 'watercolor') this.reliefErode(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, reliefDilute(wet), dryness, grainThr, b.wetRound)`; water case after `brushWet`: `const dilute = reliefDilute(amp); if (dilute > 0) this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3))`; `drawRelief` / `reliefErode` trailing `round: number = 0` forwarded to `bindFootprint`; one touch via `brushWet`'s `touch(stampRect(..., 1.5))`), tests `toothGate.test.ts`, `relief.test.ts`, `edgeRidge.test.ts` (`brushGroupOf`), `harness.test.ts` (row 12 pin); probe row 12 `water-dilute` (`TOOTH_BURIAL_V3_DILUTE_*`, `THRESHOLDS.row12`, Medium control digest = row 11 ladder level-50 arm, watercolor-brush / Water-tool overlap drop + outside identity, water-amount monotone 20 -> 80, Water tool pressure monotone 0.4 -> 1.0, Pen 1B identity, replay, capture `dilute` `gain` / `max`) |
| Shaders | `shaders.ts` (`TOOTH_GATE_GLSL` / `toothHelpers` / `reliefTooth` (display only), `reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade`, mode 5 `reliefShade`, `decalNormalDetail`) |
| Engine deposits + shade capture | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` target lifecycle, `exportCanvas('reliefShade')`, `reliefDig`, `bristleReliefErode`) |
| Adapter seams | `adapter/engineAdapter.ts` (`depositDecalRelief`, `depositDecalNormal`, `captureReliefShadeFrame`) |
| Bake photo hook / shade arg | `packages/efx-watercolor/src/bake/aquarelleBake.ts` (`depositPhotoRelief`, `compositePhotoPlacements(..., coverage, reliefShade)`, `poseFrame` nulls both) |
| App relief raster + normal re-orient | `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` |
| App relief URLs / AO loader / deposit seam | `roto/physicsPaintDecalReliefBake.ts` (`resolveDecalHeightUrl`, `resolveDecalNormalUrl`, `resolveDecalAoUrl`, `createDecalOcclusionImageLoader`, `createDecalReliefDepositor`, `createDecalReliefDepositSeam`) |
| Fold + compositor | `roto/physicsPaintPhotoPlacementBake.ts` (`shadeStampBytes`, `combinePhotoUnderSheetPixels`, `combinePhotoByCoveragePixels`, `createAquarellePhotoCompositor`, `compositePhotoPlacements` wiring, `resolveOcclusionImage`) |
| Ghost relief preview (CPU port + cache) | `roto/physicsPaintDecalReliefPreview.ts` (`decalReliefShadeRaster`, `renderDecalReliefPreviewPixels`), `view/physicsPaintDecalReliefPreview.ts` (`getDecalReliefPreviewCanvas`, `drawDecalReliefGhostPreview`, `decalReliefPreviewVersion`) |
| Relief depth UI/wiring | `PhysicsPaintPhotoReferenceDialog.tsx` (Compositing row), `view/physicsPaintPhotoReferenceController.ts`, `stores/efxPaintStore.ts` (`setPhotoReferenceReliefDepth`), `view/aquarelleRecordState.ts` (forward), `physicsPaintRotoScriptSchema.ts`, `scriptTimelineCodec.ts` (v10 `reliefDepth`, v12 grade) |
| Bakes / Play wiring | `roto/physicsPaintRotoPlayScriptController.ts` (`resolveOcclusionImage`, `depositPhotoRelief` in Play + Apply bakes) |

## Gates

- `pnpm --dir packages/efx-watercolor exec vitest run src/playground/decalRelief.test.ts src/playground/decalReliefEngine.test.ts src/playground/decalNormal.test.ts src/playground/toothGate.test.ts src/playground/edgeRidge.test.ts src/playground/relief.test.ts src/playground/emboss.test.ts src/playground/pressureThickness.test.ts src/bake/aquarelleBake.photoEvent.test.ts`
- `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts src/components/physic-paint/roto/physicsPaintDecalReliefPreview.test.ts src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`
- after package `src` edits: rebuild (`pnpm --dir packages/efx-watercolor run build`)
- any sampler addition: the `decalNormal.test.ts` 16-unit budget pin must still pass (counts 11 / 15 / 12 / 16)
- relief grain leveling + thickness pressure taper + pressure-thickness gain + paper emboss + edge thickness ridge + water dilution law: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (v3 rows 1-12: row 8 `corrScreenPaperLuma` diagnostics, row 9 pressure taper sweep, row 10 `emboss-paper-invariance` held-field twin + real-sheet calibration, row 11 `edge-ridge` ladder / interiorSplit + pressureSplit arms / pressure ramp / study tip / tilt / replay / layer parity, row 12 `water-dilute` Medium control digest = row 11 ladder level-50 arm / watercolor-brush + Water-tool overlap drop + outside identity / water-amount monotone 20 -> 80 / Water tool pressure monotone 0.4 -> 1.0 / Pen 1B identity / replay) + `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` PASS; pins in `toothGate.test.ts` (burial table, constants, helper literals, TS twins, `reliefTaper` + `RELIEF_TAPER_*` numerics, `thicknessGain` numerics + `RELIEF_PRESSURE_DEFAULT`, `RELIEF_DILUTE_GAIN` 0.25 / `RELIEF_DILUTE_MAX` 0.5 / `reliefDilute` numerics, `RIDGE_GAIN` / `RIDGE_WIDTH` / `TILT_ASYMMETRY` / `TILT_THRESHOLD_DEG` / `TILT_MAG_REFERENCE` / `RIDGE_PRESS_POW` / `RIDGE_BASE_SPLIT`, `tiltMagnitude` / `tiltAcross` / `ridgePress` / `ridgeBasePress` twins), `pressureThickness.test.ts` (shader `uRidgeAmount` + `edgeTerm`, gather burial `buryPress` / `buryGain` / `buryFromPress` + `uReliefPressure` once in `SOLID_GATHER_UNIFORMS` (surface gather only; neutral / extended lack it), Engine source pins — Params `reliefPressure`, both `reliefAmount` sites, widened gate, three `uRidgeAmount` binds, `bindGather` `uReliefPressure` bind — and the params/mediums/brushes plumbing pins), `edgeRidge.test.ts` (`RIDGE_GLSL` + `ridgeEdge` + `ridgePress`, `uReliefEdge` / `uEdgePress` / `uTiltAcross` / `uRidgeAmount`, `edgeTerm` with `ridgePress(uEdgePress)` in both relief mains + surface permutations, Engine bind sites — direct unified `uEdgePress = clamp(pr, 0, 1)` + `uRidgeAmount`, `bristleReliefPass` forwarding, `bristleReliefErode` 0 — `Params.reliefEdge` default 0, params `/ 100` canonical mapping, `MediumParamKey` + record defaults, `brushGroupOf(preset)` accepts a `Pick<BrushPreset, 'group'>`, 8 Medium brush presets `reliefEdge: 20` vs Pen 1B 0), `harness.test.ts` (row 11 presence, pressureSplit arm strings, capture `pressPow` / `baseSplit`; row 12 presence, capture order `row7, row9, row10, row11, row12, row8`, toothGate dilute import pins, dilute constants block), `relief.test.ts` (Law 2 layer + direct path, `reliefTaper`, `basePress` + `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)`, the widened positive gate, the brush gate `brushGroupOf(b) === 'watercolor'` after `brushWet`, Water tool `Math.max(b.wetRound, 0.3)`, the erode after `brushWet` inside the same touch rect, `drawRelief` / `reliefErode` trailing `round` arg), `solidMarker.test.ts` (burial gate incl. the gained `buryPress` / `buryGain` / `buryFromPress` through `uReliefPressure` and `uReliefRead`, RGBA16F marker, binds incl. `uReliefPressure`, `uPaperFond`/`fondComp`, `uPaperEmboss`), `solidMotif.test.ts` (`: P.emboss * amount * RELIEF_GAIN * reliefPress;`), `paperEmboss.test.ts` (split literals, uniform once per surface variant, float32 identity, `setPaperEmboss` clamps), `scattering.test.ts` / `coverageLifecycle.test.ts` / `underlayPickup.test.ts` (targets, docTargets order, 21 allocations); app pins `aquarelleParamVisibility.test.ts` (Edge thickness + Pressure thickness rows in the Paint tab Relief group beside Emboss, acrylic paint context only), `AquarelleGlobalsPanel.test.ts` (0..100 band, Relief group order Emboss then Edge thickness then Pressure thickness, watercolor never renders it), `physicsPaintRightPanelPaperSingleHome.test.ts` (the Render tab no longer carries Edge thickness — Replace alone), `mediumSelection.test.ts` / `aquarelleBrushDefaults.test.ts` / `aquarelleRecordState.sessionMemory.test.ts` / `brushGroupMedium.test.ts` / `aquarelleToolFamily.test.ts` (`reliefEdge` + `reliefPressure` in the record + bags + preset defaults, play-script snapshot 50 / 75, legacy mapped to engine 0.5)
- live UAT row naming the surface (live / committed / re-render), with a decal that has a Height map, at depth 100 % and depth 0
