# Decal relief — seams, constants, formulas, tests

Reference for `Skill("efx-paint-decal-relief")`.

## Seams and files

| Concern | File |
| --- | --- |
| Relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`) |
| Thickness-gated tooth law | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility`, `TOOTH_BURIAL_THICKNESS` 0.008; `aboveComposite` removed); `shaders.ts` `TOOTH_GATE_GLSL` via the display-only `toothHelpers` (`reliefTooth`) |
| Relief grain leveling (quick 261222-fhh) + thickness pressure taper (quick 261222-sdc) | `toothGate.ts` (`MEDIUM_BURIAL_THICKNESS`, `LEGACY_BURIAL_THICKNESS` 0.008, `burialThickFor`, `LEVEL_BASE` 0.85, `REPLACE_KEEP_BASE` 0.92, `LEVEL_RADIUS_FACTOR` 0.45 / `LEVEL_RADIUS_MIN_PX` 4 / `LEVEL_RADIUS_MAX_PX` 20, `levelRadiusPx`, `evalBase`, TS twins `visRelief` / `visColorFn` / `paintedWeight`, `reliefTaper` + `RELIEF_TAPER_LOW` 0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI` 0.60 / `RELIEF_TAPER_HIGH`); `shaders.ts` (`TOOTH_LEVEL_GLSL`, `sampleOldMeanGLSL`, `bristleReliefUnifiedSource` / `bristleReliefUnifiedFS` + four surface permutations, `SOLID_HEIGHT` burial under `uBurialOn` (`buryFromPress` smoothstep(0.25, 0.60, uPressure)), `strokeLayerReliefFS` `uLevelActive`, `strokeLayerMarkerFS` B lane, `uPaperFond` + `fondComp` + `neutralGate` (UAT round-1 display law)); `Engine.ts` (marker B lane `uMarkerBurial` / `uSolidLiveBurial`, `reliefPress = reliefTaper(pr)` at both `reliefAmount` sites, `liveReliefEq` unit 7, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`, `unifiedFBO`, `bindStrokeLayerRelief`, `bindGather` unit 13 `uReliefRead`, `refreshLiveReliefEq`, `directLevelActive`, `directStrokeRect`, `paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned`, `uPaperFond` bind in `drawDisplay`); `adapter/engineAdapter.ts` (`paperFondAligned` option — created engines only, never an injected engine); paper emboss (261222-tgt): `uPaperEmboss` + `solidSurfC` paper term + `paperCol` correction form in `shaders.ts`, `setPaperEmboss` / `getPaperEmboss` in `Engine.ts`, `paperEmboss` option / paper pass-through in `adapter/engineAdapter.ts`, `|emb:` in `bake/aquarelleBake.ts`; probe `tooth-burial` v3 rows 1-12 (row 8 `corrScreenPaperLuma` diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) |
| Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab Relief row artist UAT revision 2026-12-23; ridge height revision 2 2026-12-23 — `RIDGE_GAIN` 128.0) | `toothGate.ts` (`RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `RIDGE_PRESS_POW` 2, `RIDGE_BASE_SPLIT` 0.25, TS twins `tiltMagnitude(tx, ty)`, `tiltAcross(tx, ty, axisX, axisY)`, `ridgePress(p)`, `ridgeBasePress(p, reliefEdge)`); `shaders.ts` (`RIDGE_GLSL` + `ridgeEdge(across, a, tiltAcross)` + `ridgePress`, `uReliefEdge`, `uEdgePress` (authored stroke pressure), `uTiltAcross`, `edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e` in `bristleReliefFS` + `bristleReliefUnifiedFS` + the four surface permutations; `strokeLayerReliefFS` goes through `bristleReliefPass`); `Engine.ts` (`Params.reliefEdge` default 0, `DEFAULT_PARAMS` `reliefEdge: 0`, `reliefPress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`, `dabTiltX` / `dabTiltY`, `HeldDab.tiltX` / `.tiltY`, `s.tiltX` / `s.tiltY` recording, `s.azimuth = atan2(-ty, tx)`, `bindGather` `uTiltAcross`, `uReliefEdge` + `uEdgePress = clamp(pr, 0, 1)` binds — direct unified path, `bristleReliefPass(..., reliefEdge, edgePress)`, `bristleReliefErode` 0 / 0); `params.ts` (`reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100)`); `mediums.ts` (`MediumParamKey` `'reliefEdge'`, watercolor `DEFAULT_CANONICAL_PARAMS.reliefEdge`, acrylic 0); `brushes.ts` (8 Medium surface presets `reliefEdge: 20`, Pen 1B `reliefEdge: 0`); app `view/aquarelleRecordState.ts` (interface, `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS`, both bag-apply sites), `view/aquarelleParamVisibility.ts` (`AQUARELLE_PARAM_ROWS` `{ key: 'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }` — Paint tab Relief group beside Emboss, acrylic paint context only; `RightPanelLightTab.tsx` Render tab carries Replace alone); tests `edgeRidge.test.ts`, `harness.test.ts`, `aquarelleParamVisibility.test.ts`, `AquarelleGlobalsPanel.test.ts`, `physicsPaintRightPanelPaperSingleHome.test.ts`; probe row 11 `edge-ridge` |
| Water dilution law (quick 261223-nih — the wet tools erode thickness on their wet footprint) | `toothGate.ts` (`RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5, `reliefDilute(wetAmount)` = `clamp(GAIN * wetAmount, 0, MAX)`, non-finite → 0), `brushes.ts` (`brushGroupOf(preset: Pick<BrushPreset, 'group'>)`), `Engine.ts` (brush case after `brushWet`: `if (wet > 0 && brushGroupOf(b) === 'watercolor') this.reliefErode(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, reliefDilute(wet), dryness, grainThr, b.wetRound)`; water case after `brushWet`: `const dilute = reliefDilute(amp); if (dilute > 0) this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3))`; `drawRelief` / `reliefErode` trailing `round: number = 0` forwarded to `bindFootprint`; one touch via `brushWet`'s `touch(stampRect(..., 1.5))`), tests `toothGate.test.ts`, `relief.test.ts`, `edgeRidge.test.ts` (`brushGroupOf`), `harness.test.ts` (row 12); probe row 12 `water-dilute` (`TOOTH_BURIAL_V3_DILUTE_*`, `THRESHOLDS.row12`, Medium control digest = row 11 ladder level-50 arm, watercolor-brush / Water-tool overlap drop + outside identity, water-amount monotone 20 → 80, Water tool pressure monotone 0.4 → 1.0, Pen 1B identity, replay, capture `dilute` `gain` / `max`) |
| Decal relief + normal shaders | `shaders.ts` (`reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade` / `DECAL_NORMAL_GAIN` / `DECAL_SHADE_GAIN`) |
| Engine | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` RG16F target lifecycle, `exportCanvas('reliefShade')` mode 5, `reliefDig`, `reliefErode`, `bristleReliefErode`) |
| Adapter seams | `adapter/engineAdapter.ts` (`depositDecalRelief`, `depositDecalNormal`, `captureReliefShadeFrame`) |
| Bake hook + shade handoff | `packages/efx-watercolor/src/bake/aquarelleBake.ts` (`depositPhotoRelief`, `compositePhotoPlacements(frame, placements, frameIndex, width, height, coverage, reliefShade)`, `captureFrameWithCoverage(adapter, captureReliefShade)`) |
| App relief raster / normal re-orient | `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` (`decalReliefDepthActive`, `reorientDecalNormalRaster`, `rasterizeDecalReliefPlacement`, `createDecalHeightImageLoader`) |
| App URLs / AO loader / deposit seam | `roto/physicsPaintDecalReliefBake.ts` (`resolveDecalHeightUrl`, `resolveDecalNormalUrl`, `resolveDecalAoUrl`, `createDecalOcclusionImageLoader`, `loadDecalHeightBitmap`, `createDecalReliefDepositor`, `createDecalReliefDepositSeam`) |
| Fold + compositor | `roto/physicsPaintPhotoPlacementBake.ts` (`shadeStampBytes`, `combinePhotoUnderSheetPixels`, `combinePhotoByCoveragePixels`, `createAquarellePhotoCompositor`, `resolveOcclusionImage`) |
| Ghost relief preview | `roto/physicsPaintDecalReliefPreview.ts` (`decalReliefShadeRaster`, `renderDecalReliefPreviewPixels`, `createDecalReliefPreviewMapLoader`, `DECAL_PREVIEW_*`), `view/physicsPaintDecalReliefPreview.ts` (`getDecalReliefPreviewCanvas`, `drawDecalReliefGhostPreview`, `decalReliefPreviewVersion`) |
| Relief depth UI | `view/PhysicsPaintPhotoReferenceDialog.tsx` (Compositing row after Opacity, shared Studio SliderStepper), `view/physicsPaintPhotoReferenceController.ts` (`reliefDepthPercent`, `commitReliefDepth`, default 20), `stores/efxPaintStore.ts` (`setPhotoReferenceReliefDepth`, new-track default 0.2) |
| Placement event / codec | `packages/efx-watercolor/src/payload/photoEvent.ts` (`reliefDepth`), `scriptTimelineCodec.ts` (v10 `reliefDepth`, v12 grade), `physicsPaintRotoScriptSchema.ts` (marker guard), `aquarelleRecordState.ts` (forward) |
| Bakes / Play wiring | `roto/physicsPaintRotoPlayScriptController.ts` (`resolveOcclusionImage: createDecalOcclusionImageLoader(imageStore.decalSets.value)` + `depositPhotoRelief` in Play + Apply) |

## Constants

| Constant | Value | Where |
| --- | --- | --- |
| `DECAL_RELIEF_TOOTH_WEIGHT` | 0.25 | `decalRelief.ts` / `TOOTH_GATE_GLSL` |
| `DECAL_RELIEF_PAPER_HEIGHT_MID` | 0.5 | `decalRelief.ts` / `TOOTH_GATE_GLSL` (display tooth calibration) |
| `TOOTH_BURIAL_THICKNESS` | 0.008 | `toothGate.ts` → `TOOTH_GATE_GLSL` (display tooth burial; raw relief units) |
| `DECAL_NORMAL_GAIN` | 0.7 | `decalRelief.ts` → display shader |
| `DECAL_SHADE_GAIN` | 8 | `decalRelief.ts` → display shader (`nShade` only) |
| `DECAL_STAMP_LIGHT` | 1.5 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_AO` | 1.25 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_SATURATION` | 1.06 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_PREVIEW_*` | shader mirrors | `roto/physicsPaintDecalReliefPreview.ts` (test-pinned against `shaders.ts`) |
| `DECAL_PREVIEW_MAX_EDGE` | 1024 | `roto/physicsPaintDecalReliefPreview.ts` |
| `LEVEL_BASE` | 0.85 | `toothGate.ts` → `evalBase` `uLevelBase` (261222-fhh Law 2) |
| `REPLACE_KEEP_BASE` | 0.92 | `toothGate.ts` → `evalBase` `uKeepBase` |
| `LEVEL_RADIUS_FACTOR` / `_MIN_PX` / `_MAX_PX` | 0.45 / 4 / 20 | `toothGate.ts` `levelRadiusPx` (frozen per stroke) |
| `LEGACY_BURIAL_THICKNESS` | 0.008 | `toothGate.ts` (`burialThickFor` fallback; the gs6 solid-film burial) |
| `MEDIUM_BURIAL_THICKNESS` | see the table below | `toothGate.ts` → marker B lane, `uSolidBurialThick`, `sampleOldMean` tap b |
| `RELIEF_TAPER_LOW` / `_P_LO` / `_P_HI` / `_HIGH` | 0.28 / 0.25 / 0.60 / 0.72 | `toothGate.ts` → `reliefTaper` → Engine `reliefPress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`; `SOLID_HEIGHT` `buryFromPress` shares 0.25 / 0.60 |
| `RIDGE_GAIN` | 128.0 | `toothGate.ts` → `RIDGE_GLSL` (edge-term gain, quick 261222-vo7; revision 2 calibration 2026-12-23: 2.0 → 128.0, the rim band's deposit saturates against the gather burial feedback) |
| `RIDGE_WIDTH` | 0.18 | `toothGate.ts` → `RIDGE_GLSL` (`smoothstep(1 - RIDGE_WIDTH, 1, abs(across))` band) |
| `TILT_ASYMMETRY` | 0.8 | `toothGate.ts` → `RIDGE_GLSL` (`side = clamp(1 + TILT_ASYMMETRY * tiltAcross * sign(across), 0, 2)`) |
| `TILT_THRESHOLD_DEG` | 12 | `toothGate.ts` `tiltMagnitude` / `tiltAcross` (degrees; `m <= 12 → 0`) |
| `TILT_MAG_REFERENCE` | 60 | `toothGate.ts` `tiltMagnitude` (`min(1, m / 60)`) |
| `RIDGE_PRESS_POW` | 2 | `toothGate.ts` `ridgePress` / `RIDGE_GLSL` (`pow(clamp(p, 0, 1), RIDGE_PRESS_POW)` — edge pressure exponent, quick 261222-vo7 revision) |
| `RIDGE_BASE_SPLIT` | 0.25 | `toothGate.ts` `ridgeBasePress` (TS twin only — base damping above `RELIEF_TAPER_P_HI`: `1 − 0.25 * reliefEdge * smoothstep(P_HI, 1, p)`) |
| `RELIEF_DILUTE_GAIN` | 0.25 | `toothGate.ts` `reliefDilute` (per-dab thickness dilution per unit wet amount, quick 261223-nih) |
| `RELIEF_DILUTE_MAX` | 0.5 | `toothGate.ts` `reliefDilute` (per-dab dilution ceiling) |

## Formulas

Deposit (`decalReliefFS` = `decalReliefDeposit`, pure since 261220-gs6 — no tooth term):

    mask  = height.a * opacity
    c     = max(0, depth * mask * height.r)
    out   = c  (additive)

The brush deposit (`reliefFS`) is pure too (`o0 = vec4(uAmount * f)`). The
paper tooth is display-time and thickness-gated:

    toothGate(above)      = 1 − smoothstep(0, 1, above)
    toothVisibility(thk)  = toothGate(clamp(thk / TOOTH_BURIAL_THICKNESS, 0, 1))
    reliefTooth(uv, thk)  = thk * (1 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thk) * (paper.g − DECAL_RELIEF_PAPER_HEIGHT_MID))

`reliefTooth` wraps the four emboss taps (l, r, b, t) in both emboss arms; the
centre `c` stays the raw `texture(uRelief, uv).x`; `reliefTooth(uv, 0) = 0`.
Solid surface tooth reads the same `toothVisibility(thickness)` with no floor.

Normal detail (`decalNormalFS`): `out = vec4(nrm.rg*2 − 1, 0, clamp(A * opacity * depth))`
over-blended SRC_ALPHA/ONE_MINUS_SRC_ALPHA into RG16F `decalNormal`
(`out = xy·w + dst·(1 − w)`). Re-orient
(`reorientDecalNormalRaster`):

    (mx, my) = (nx·sign(scaleX), ny·sign(scaleY))
    doc xy   = (mx·cos θ + my·sin θ, −mx·sin θ + my·cos θ)    θ = placement rotation (canvas clockwise, doc-GL y up)

Display emboss with decal detail:

    n      = normalize((l−r)·bump + dn.x, (b−t)·bump + dn.y, 1)
    nShade = normalize(((l−r)·bump + dn.x)·DECAL_SHADE_GAIN, ((b−t)·bump + dn.y)·DECAL_SHADE_GAIN, 1)   (diffuse only)
    dn     = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg · DECAL_NORMAL_GAIN : 0

The four taps `l, r, b, t` are `reliefTooth(uv, thickness)` samples (261220-gs6); the centre `c` stays raw.

Shade fold (`shadeStampBytes`):

    mask   = presence[i] / 255
    factor = (1 + (shadeByte − 128)/128) * (1 + (DECAL_STAMP_LIGHT − 1) * mask)
    AO:    factor *= 1 + (toLinear(ao/255)^DECAL_STAMP_AO − 1) * mask
    lin    = toLinear(stamp) * factor
    y      = 0.2126 r + 0.7152 g + 0.0722 b            (linear)
    sat    = y + (lin − y) * DECAL_STAMP_SATURATION
    out    = toSrgb(sat) byte + glintByte              (clamped)
    mask 0 → byte copy (white matte)

Relief-shade raster (mode 5 export): R = `floor(128 + (shade − 1)·128 + 0.5)`,
G = `clamp01(crestGlint)`, B 0, A 1.

## Relief grain leveling (quick 261222-fhh)

**Law 1 — the Medium burial-thickness table** (`MEDIUM_BURIAL_THICKNESS` in
`toothGate.ts`, frozen; T_bury = clamp(0.28·peak_p1, 0.004, 0.025) measured at
p = 1.0):

| Brush id | T_bury (raw relief units) |
| --- | --- |
| `bristle-round` | 0.0173 |
| `bristle-acrylic` | 0.0084 |
| `bristle-impasto-soft` | 0.0250 |
| `bristle-impasto-hard` | 0.0250 |
| `bristle-chalk` | 0.0172 |
| `bristle-fiber-soft` | 0.0040 |
| `bristle-solid` | 0.0069 |
| `bristle-solid-paint` | 0.0068 |
| unknown / legacy (`LEGACY_BURIAL_THICKNESS`) | 0.008 |

`burialThickFor(id)` reads the table, else 0.008. The RGBA16F surface marker
carries T_bury in its B lane (`uMarkerBurial`: `uMarkerBurial · g.alpha` in
`bristleMarkerFS` / `strokeLayerMarkerFS`; the marker is the history pool-0
sixth slot `HALF_FLOAT_RGBA`, `captureWhole` 4 channels, `uploadWhole`
gl.RGBA), decoded per texel as `solidBury = clamp(solidK.z / solidK.x, 0.004,
0.025)`; the layer display arm unions the live burial via `uSolidLiveBurial`.

**The helpers** (`TOOTH_LEVEL_GLSL` + `TOOTH_GATE_GLSL` in `shaders.ts`, TS
twins in `toothGate.ts`):

    visRelief(T, b)      = 1 − smoothstep(0, 1, clamp((T − 0.05·b) / max(0.95·b, 1e-5)))   closes at 1.0·b
    visColorFn(T, b)     = 1 − smoothstep(0, 1, clamp((T − 0.25·b) / max(1.20·b, 1e-5)))   closes at 1.45·b
    paintedWeight(t, b)  = smoothstep(0, 0.50·b, t)
    evalBase(tS, tAvgS, cov, repW, lvl, keep) = mix(mix(tS, tAvgS, clamp(lvl·cov, 0, 1)), tAvgS·keep, clamp(repW, 0, 1))
    levelRadiusPx(rStart) = clamp(rStart · 0.45, 4, 20)        frozen per stroke (s.levelRadiusPx)

`sampleOldMean(uv, rPx)` is a 9-tap painted-weighted old-relief mean (offsets
rPx / size, weights 0.24 centre / 0.11 axial ×4 / 0.08 diagonal ×4, tap weight
`paintedWeight(ti, bi)` with `bi = clamp(marker.b / marker.r, 0.004, 0.025)`
or `uBurialThick`, fallback to `tS`); one TS template instantiated twice —
layer (`uReliefS`, `uOutSize`) and direct (`uReliefStart`, `uDocSize`).

**Law 1 display burial.** `gPaper = visColorFn(T, solidBury)` and
`visC = visRelief(T, solidBury)` frozen once at the centre texel (`solidSurfC`
/ `solidPaint` share it across the 8 taps), `paperColourVis` centred paper
tint, the granulation block through `gPaperGran` (TS template — neutral bytes
untouched). **Deposit burial.** `SOLID_HEIGHT` (`bristleGatherSource`, surface
permutation only) wraps ONE `if (uBurialOn > 0.5)` gate:
`buryFromFilm = smoothstep(0.05·b, b, tPrev)` (`tPrev = (uHasReliefRead > 0.5)
? texture(uReliefRead, uv).r : 0`), `buryFromPress = smoothstep(0.25, 0.60,
uPressure) · interiorMask` (quick 261222-sdc: the ramp shares the taper's
0.25 / 0.60 anchors; `uPressure` is the contact pressure
`bristleContactPressure`), `bury = max(buryFromFilm, buryFromPress)`,
`height = mix(paperH, 0.5, max(rimClean, bury))`. `uBurialOn =
isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0` (`burialOn()`),
`uSolidBurialThick = burialThickFor(this.brush.id)`, `uHasReliefRead` 1.0.

**Law 2 — the layer path.** `levelActive = reliefAmount >= 0 && burialOn()`
skips the per-dab `bristleReliefErode`; `strokeLayerReliefFS` evaluates
`evalBase` on both arms behind `uLevelActive` (uniforms `uBurialThick,
uLevelBase, uKeepBase, uLevelRadiusPx, uLevelActive`; `uMarker` on unit 3)
bound by the shared `bindStrokeLayerRelief` (merge pass 3 +
`refreshLiveReliefEq`). `liveReliefEq` (equalized live relief, scissored
refresh) binds on unit 7 for the surface-layer display program only — the
16-unit sampler budget stands (no 17th sampler); merge pass 4
`strokeLayerMarkerFS` writes the B lane through `uSolidLiveBurial`.

**Law 2 — the direct path (unified MRT).** `beginLevel` snapshots `relief` →
`reliefStart` (full doc) and clears the previous direct stroke's `strokeFilm`
bbox (`directStrokeRect`); per dab the stamp blits `relief → reliefRead` and
`strokeFilm → strokeFilmRead` over the dab rect BEFORE the ink pass and draws
ONE no-blend MRT pass (`bristleReliefUnifiedFS`, `unifiedFBO`: attachment 0 =
`relief.tex[0]`, 1 = `strokeFilm.tex[0]`) chosen by `reliefUnifiedProgram()`
(tip offset / corner permutations):

    target     = a * uCoverTarget * g.alpha
    newCov     = prevCov * (1 − a) + target
    newRepW    = prevRepW * (1 − a) + uReplace * target
    dBase      = evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase)
               − evalBase(tS, tAvgS, prevCov, prevRepW, uLevelBase, uKeepBase)   (never reads tCur)
    oRelief    = max(0, tCur + dBase + uAmount * a)
    oStrokeFilm = (newCov, newRepW)

Units 5 / 6 / 7 = `uStrokeFilmRead` / `uReliefStart` / `uMarker`. Unit 13
`uReliefRead` binds (precedence): layer+burial → `liveReliefEq`, direct →
`reliefRead`, else `reliefRead` — never the relief draw target (Chrome's
static feedback check drops the draw when a sampler aliases the MRT target).
Transient targets `reliefStart`, `reliefRead`, `strokeFilm`, `strokeFilmRead`,
`liveReliefEq` (plus `unifiedFBO`, `directStrokeRect`) join `docTargets()` /
lifetime of the document; `snapshotLayers()` stays the 7-entry undo list.

**The thickness pressure taper (quick 261222-sdc).** The ONE pressure
authority for the relief deposit: `reliefTaper(p) = 0.28 * smoothstep(0.25,
0.60, p) + 0.72 * smoothstep(0.60, 1.0, p)` in `toothGate.ts` (constants
`RELIEF_TAPER_LOW = 0.28`, `RELIEF_TAPER_P_LO = 0.25`, `RELIEF_TAPER_P_HI =
0.60`, `RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW`):

    reliefTaper(p) = 0            p <= 0.25   (a light pen lays no thickness — bare paper keeps its grain)
                   = 0.28         p = 0.60    (the T_bury anchor, the low-pressure shelf)
                   = 1            p >= 1      (full-press thickness unchanged; reliefTaper(1) === 1)

Engine `reliefAmount` computes `const reliefPress = reliefTaper(pr);` and
`P.emboss * amount * RELIEF_GAIN * reliefPress` at both sites — the normal
deposit and the smoothRelief dig branch (`EMBOSS_PRESS_FLOOR` deleted). The
pigment conc law `(solidFilm ? 1 : 0.4 + 0.6 * pr)` and the pressure-free
solid arms (`SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`) are untouched.
The gather's `SOLID_HEIGHT` `buryFromPress` shares the 0.25 / 0.60 anchors
(see Law 1 above). Probe row 9 (`TOOTH_BURIAL_V3_TAPER_PRESSURES` = [0.05,
0.1, 0.25, 0.4, 0.6, 0.8, 1.0], `TOOTH_BURIAL_V3_TAPER_BRUSHES` =
['bristle-acrylic', 'bristle-impasto-hard'], `TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE`
= 0.2, thresholds `row9: { lowVis: 0.85, highVis: 0.05 }`) sweeps taper /
bodyMeanT / visAtMeanT / bodyMeanGPaper + the two-light-stroke stack on the
COLD paper pin.

**The paper-level emboss (quick 261222-tgt).** The paper tooth and the paint
relief are two amplitudes. `uPaperEmboss` is a surface-only uniform (declared
once in both surface variants, never in `displayFS` / `displayLayerFS`),
default `0.3`, bound per draw by `Engine.setPaperEmboss(value)` — clamp 0..2,
non-finite → 0.3, compare-then-write with redraw; `getPaperEmboss()` reads it —
after the `uPaperFond` bind. The brush Emboss (`solidAmp = marker G lane /
max(R, 1e-5)`) scales the PAINT relief ONLY: the T term of `solidSurfC`,
`solidPaint`, the study shade (hue tint), occlusion and glint. The paper tooth
rides `uPaperEmboss` — the `solidSurfC` paper term and the `paperCol` 0.035
tooth component through the correction form:

    solidSurfC:  return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;
    paperCol:    paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));

At solidAmp 1 / uPaperEmboss 1 the arithmetic is bit-identical to the
pre-split law (the correction form equals the old inner product; at solidAmp
0 the inner is `uPaperEmboss * t` exactly). The deliberate identity change is
Emboss 0: the paint relief is flat while the paper tooth still shows at
`uPaperEmboss` (0.3 default). The deposit and gather stay untouched
(`reliefAmount` keeps `P.emboss * amount * RELIEF_GAIN * reliefPress`;
SOLID_HEIGHT burial, MEDIUM_BURIAL_THICKNESS and the gather byte-unchanged) and
Pen 1B stays byte-unchanged — it is NOT a surface response, never reads
`uPaperEmboss`, so its paper emboss is 0 (neutral arm, `reliefTooth`). The
per-document Paper tab "Paper emboss" SliderStepper (0..2, default 0.3,
mixed-case label) rides the grainStrength / grainScale seam:
`paperEmboss` on `BackgroundFallback` paper arm + `PhysicPaintRotoBackgroundMetadata`
(normalized to 0.3), `FALLBACK_PAPER_KEYS`, the 3 roto validators in lockstep,
studio settings default 0.3, store `setPaperEmboss`, Studio handler,
`buildRotoBackgroundMetadata`, document revision term, live canvas getter →
`Engine.setPaperEmboss`, bake paper + play script renderer + roto frame draw +
persistence coordinator. `adapter/engineAdapter.ts` `paperEmboss` option (created
engines only) and `paper.paperEmboss` per bake; the aquarelle bake fingerprint
`aquarellePaperCacheFingerprint` carries `|emb:${paperEmboss ?? 0.3}` (one-time
cache rotation; the digits name the law above). Probe row 10
`emboss-paper-invariance`: the held-field twin (one real field, solidAmp swept
0 / 0.5 / 1.0) shows the paper-tooth terms invariant (ratio 1), the paint term
scaling 0 / 0.5 / 1, the old-law tooth term scaling (discriminator) and
identity at amp 1 / P 1; the real-sheet Emboss 0 / 1 / 2 calibration records
solidAmp ~ 0 / 0.5 / 1.0, T2/T1 ~ 2 (deposit untouched) and the tooth terms
WITHOUT asserting equality across levels (T scales with Emboss so visC(T)
differs).

**The UAT round-1 Studio-screen display law (quick 261222-fhh UAT round 1).**
The Studio screen composites the DOM fond layer × the tracks group with CSS
`mix-blend-mode: multiply` — the DOM fond IS the engine's own paperSheet at
texture coefficient 1 (the DOM fond, onion and flatten paint on the document
paper seed). The live (mode 4) and capture (mode 2) display surface modes
return BEFORE the Law 1 paper section, so the screen would multiply the
surface's transmittance by the DOM paper a second time. `uPaperFond`
(surface-only uniform) + `fondComp` (modes 4 / 2 when `uPaperFond > 0.5`):

    fondSrb   = toSRGB(paperColourT(paper, uPaperTint, 1.0))
    targetSrb = toSRGB(fromSRGB(lit) * paperColourT(paper, uPaperTint, gPaper))
    lit       = min(targetSrb / max(fondSrb, vec3(1e-4)), vec3(1.0))

— the surface display pre-compensates the live transmittance against the
aligned DOM fond (multiply can never brighten past the fond; unpainted texels
lit 1 / gPaper 1 keep lit 1 exactly). `neutralGate` reads `&& uPaperFond <
0.5` so the flag-off path stays byte-identical. Engine: `paperFondAligned`
(default false), `setPaperFondAligned` / `getPaperFondAligned`, bound in
`drawDisplay` as `uPaperFond`; `adapter/engineAdapter.ts` `paperFondAligned`
option sets it on a created engine only (never on an injected engine). Probe
row 8 records `corrScreenPaperLuma` (`toothBurialV3CorrMasked`) as
Studio-screen emulation evidence — NOT a gate; it switches the engine to
TONED paper and runs AFTER rows 1-7 and row 9 (COLD paper).

Probe gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
tooth-burial --scenario tooth-burial` (v3 rows 1-12: rows 1-7 — replace
baseline, single p = 1.0 stroke 8 Medium, accumulation p = 0.25, cross scene,
no self-smoothing, telescoping & parity, identity & regression; row 8 — UAT
round-1 Studio-screen correlation diagnostics `corrScreenPaperLuma`, recorded
NOT gated, TONED paper; row 9 — the pressure taper sweep on COLD paper before
row 8; row 10 — `emboss-paper-invariance`, held-field twin + real-sheet
calibration, COLD paper between row 9 and row 8; row 11 — `edge-ridge`,
COLD paper between row 10 and row 8; row 12 — `water-dilute`, COLD paper
between row 11 and row 8) + `node
packages/efx-watercolor/probe/medium-engine/compare.mjs
neutral-identity` PASS. Live UAT rows 1-13 (spec section 9) approved
2026-12-22 (round 1 same day).

**The Medium edge-thickness ridge (quick 261222-vo7).** A raised relief lip at
the stroke border, asymmetric with pen tilt — surface responses only. The law
(`RIDGE_GLSL` in `shaders.ts`, constants + TS twins in `toothGate.ts`):

    RIDGE_GAIN 128.0 · RIDGE_WIDTH 0.18 · TILT_ASYMMETRY 0.8
    TILT_THRESHOLD_DEG 12 · TILT_MAG_REFERENCE 60
    RIDGE_PRESS_POW 2 · RIDGE_BASE_SPLIT 0.25

    ridgeEdge(across, a, tiltAcross)
      = smoothstep(1 − RIDGE_WIDTH, 1, |across|) * a * clamp(1 + TILT_ASYMMETRY * tiltAcross * sign(across), 0, 2)
    ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW)
    edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e

`across` is the doc-space offset along the dab's `uAxis` divided by `uRadius`
(tip-aware silhouette band — the band tracks the masked coverage `a`, a
jagged/knife/imported tip follows its contour, no per-dab rings; `a <= 1e-3`
discards the fragment as usual). `e` multiplies the dab's masked coverage, so
the lip is a band on the outer 18 % of the radius on top of the deposit.
`uReliefEdge` 0 zeroes the whole term (identity).

**Pressure split (artist UAT revision 2026-12-23).** The artist asked for the
global thickness to be LESS pressure-sensitive than the edge. Two TS twins in
`toothGate.ts` (mirrored as GLSL in `RIDGE_GLSL`):

    ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW)                 NaN → 0
    ridgeBasePress(p, reliefEdge) =
      reliefEdge <= 0 || p <= RELIEF_TAPER_P_HI ? reliefTaper(p)
      : reliefTaper(p) * (1 − RIDGE_BASE_SPLIT * clamp01(reliefEdge) * smoothstep(RELIEF_TAPER_P_HI, 1, clamp01(p)))

`ridgePress` scales ONLY the edge and is fed the AUTHORED stroke pressure
through its own uniform `uEdgePress` — not the gather's `uPressure`, which is
the contact pressure (`contactPr = bristleContactPressure(...)`), and
ACRYLIC_RESPONSE_PHYSICS sets pressureLink 0 / speedLink 0 on all eight Medium
presets (contactPr = 1 across the probe band, so `ridgePress(uPressure)` would
be inert). Engine: `const reliefPress = bristle ? ridgeBasePress(pr,
P.reliefEdge) : reliefTaper(pr);` — `reliefTaper(pr)` itself is unchanged (the
smoothRelief dig keeps it); above `P_HI` = 0.60 the base is damped by up to
`RIDGE_BASE_SPLIT` = 0.25 × reliefEdge (reliefEdge 100, p 1 → 0.75 ×
reliefTaper). `reliefEdge` 0 → `ridgeBasePress` returns `reliefTaper`
bit-for-bit and `ridgePress` multiplies the edge by 0 — byte-identical
identity (probe rows 1-10 digests and row 11 level-0 digests unchanged).

Both relief mains carry it: `bristleReliefFS` (`o0 = vec4(uAmount * a +
edgeTerm)`) and `bristleReliefUnifiedFS` (`oRelief = vec4(max(0, tCur + dBase
+ uAmount * a + edgeTerm), 0, 0, 1)`) — the four surface permutations inherit
via the `BRISTLE_GATHER` replace; `Gathered` is NOT widened. Engine binds:
direct unified path `gl.uniform1f(p.u.uReliefEdge, P.reliefEdge)` +
`gl.uniform1f(p.u.uEdgePress, clamp(pr, 0, 1))`;
non-direct/layer path `bristleReliefPass(..., P.reliefEdge, clamp(pr, 0, 1))`
(new `edgePress = 0` param bound as `uEdgePress`; draws into `layerRelief` when
`layerOpen && layerRelief !== null`, marks `liveReliefDirty`, merge pass 3
`strokeLayerReliefFS` + `liveReliefEq`); `bristleReliefErode` binds
`uReliefEdge` 0 and `uEdgePress` 0; `reliefDig` / `drawRelief` / `reliefFS`
never carry it.

**The tilt law.** The recorded pen sample tilt `tx` / `ty` flows
`scriptBegin/scriptMove(tiltX, tiltY)` / `nativePen` → queue `q.tx` / `q.ty` →
`processInput` `s.tiltX = q.tx; s.tiltY = q.ty;` (always recorded, right after
the `if (Math.hypot(q.tx, q.ty) > 12) s.azimuth = Math.atan2(-q.ty, q.tx)`
line), lives on `HeldDab.tiltX` / `.tiltY` (queued hold
round-trip), and `stamp` snapshots `this.dabTiltX = s.tiltX; this.dabTiltY =
s.tiltY;`. `bindGather` computes
`uTiltAcross = tiltAcross(this.dabTiltX, this.dabTiltY, -Math.sin(angle), Math.cos(angle))`
right after `uAxis` (the across direction of the dab). TS twins in
`toothGate.ts`:

    tiltMagnitude(tx, ty) = m <= TILT_THRESHOLD_DEG ? 0 : min(1, m / TILT_MAG_REFERENCE)     (m = hypot(tx, ty) deg)
    tiltAcross(tx, ty, axisX, axisY) = mag * ((tx / m) * axisX + (−ty / m) * axisY)

No tilt (mouse / vertical pen, `m <= 12` deg) → `tiltAcross` 0 → `side` 1 →
left/right symmetric. A tilted pen leans the lip toward the tilt direction:
`side` ranges 1.8 on the favored side and 0.2 on the opposite (ratio 9 at
`tiltAcross` ±1), clamped 0..2. `reliefEdge` canonical key: `Params.reliefEdge`
0..1 (`params.ts: reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100)`,
default 0), `MediumParamKey` `'reliefEdge'` — watercolor derives
`DEFAULT_CANONICAL_PARAMS.reliefEdge` (0), acrylic 0; the 8 Medium surface
brush presets default `reliefEdge: 20`, Pen 1B `reliefEdge: 0` (not a surface
response). App: `aquarelleRecordState.ts` interface / `AQUARELLE_GLOBAL_KEYS`
/ `DEFAULT_AQUARELLE_PARAMS` (`reliefEdge: 0`) / both bag-apply sites; the
Paint tab's Relief group carries the `Edge thickness` row beside Emboss
(`aquarelleParamVisibility.ts` `AQUARELLE_PARAM_ROWS` entry `{ key:
'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA }`
— acrylic paint context only, 0..100 step 1 via the GlobalSlider defaults,
`AquarelleGlobalsPanel.tsx`), writing the canonical key through
`setAquarelleParam` / `commitAquarelleSelectionParam`. The artist UAT revision
2026-12-23 moved the row OFF the Render tab: `RightPanelLightTab.tsx` now
carries Replace alone in the Brush & tip section (`replaceRowVisible` stays for
Replace), and the top bar carries no `reliefEdge` slider.

**Probe row 11 `edge-ridge`** (`probe/medium-engine/probe.ts`,
`TOOTH_BURIAL_V3_RIDGE_BRUSHES` = ['bristle-acrylic',
'bristle-impasto-hard'], `PRESSURES` = [0.5, 1], `LEVELS` = [0, 50, 100],
`TILTS` = [0, 20, 40, 60], `TILT_ACROSS` / `TILT_ALONG` 40, `TILT_BELOW` 8,
`RIDGE_OUTER` 1.15, `THRESHOLDS.row11` = { monotoneTol 1e-3, contrastTol
1e-4, pressureZeroTol 1e-6, tiltSymTol 1e-3, tiltMonotoneTol 1e-3, replayTol
1e-9, maskZeroTol 1e-6, layerParityTol 0, splitTol 0.02 }; `LINEAR_ARITH_TOL`
0.05): the ladder (band-weighted mean T over the outer band vs interior,
contrast monotone in `reliefEdge` 0 → 50 → 100 — `weightedMeanT`; the interior
arms also pin the base split — `interiorSplitExpected = ((ridgeBasePress(p,
e/100) − reliefTaper(p)) / reliefTaper(p)) * l0.interiorMean` within
`splitTol`), the pressure sweep (p 0 = 0, p 1 rises), **the pressure split**
(l100 contrast at p = 0.5 vs p = 1: `nonCollapse` contrast(p=1) >=
contrast(p=0.5) with contrastRise > monotoneTol, `positiveBoth`
contrast(p=0.5) > contrastTol — the edge contrast must NOT collapse with
pressure), the study tip (masked zero texels 0 delta, positive mask ridge
rises, interior 0; paired rises base-corrected by `ridgeBaseScale100 =
ridgeBasePress(1, 1) / reliefTaper(1)` = 0.75), tilt (symmetric no-tilt,
favored > opposite, monotone 20 → 40 → 60, flip, arithmetic ratio in the
linear burial-free regime `reliefReplace: 0`), replay (digest) and live =
committed layer parity. The capture `ridge` block carries `pressPow:
RIDGE_PRESS_POW` and `baseSplit: RIDGE_BASE_SPLIT`.

**Ridge height calibration (revision 2, artist UAT 2026-12-23).** `RIDGE_GAIN`
raised 2.0 → 128.0 for the rim height ("the edge have not higher height than
the flow"). Strongly sub-linear response: the rim band's own thickness feeds
the gather's deposit-burial feedback (Law 1 `buryFromFilm` raises the
threshold with T), so the rim deposit saturates near its burial thickness.
Probe row 11 l100 contrast p = 0.5 / p = 1: gain 2.0 (rev 1 shipped) acrylic
0.0157 / 0.2645, impasto-hard 0.0478 / 0.2555; 24 → 0.1783 / 0.3834, 0.1687 /
0.2695; 64 → 0.3670 / 0.4947, 0.2142 / 0.2737; 96 → 0.4664 / 0.5619, 0.2352 /
0.2757; **128 → 0.5470 / 0.6244 acrylic, 0.2495 / 0.2776 impasto-hard**
(chosen; impasto-hard on its plateau; extrapolated pressureSplit crossover
~190; tightest rise 0.028 vs monotoneTol 1e-3). `RIDGE_PRESS_POW` unchanged
2; rows 1-10 digests unchanged; row 11 carries a recorded-only
`lateralProfile` (12 bins of 0.1 over |across| < 1.2, mid-body mean T).

**The water dilution law (quick 261223-nih).** The wet tools thin the paint's
OWN relief field where they lay their wet stamp — the per-dab multiplicative
thickness erode on the wet footprint (TS twin in `toothGate.ts`, no GLSL: the
erode reuses `drawRelief`):

    dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX)    // non-finite → 0
    relief ← relief * (1 − dilute * m(x))   via drawRelief under ZERO / ONE_MINUS_SRC_COLOR (reliefErode)

`RELIEF_DILUTE_GAIN = 0.25`, `RELIEF_DILUTE_MAX = 0.5` (starting values
calibrated once on probe row 12 + live UAT — never retuned to force a probe
pass). `reliefDilute(wetAmount)` clamps to [0, 0.5]. `wetAmount` is the exact
amount handed to `brushWet`: the Water tool's `amp`, the watercolor brush's
`wet`; `m(x)` is the wet stamp's own footprint (same radius, angle, grain,
grainThr and round). `brushWet` writes the wet field only — the dilute is an
ADDITIONAL `reliefErode(x, y, r, angle, dilute, grain, grainThr, round)` drawn
AFTER `brushWet` inside the same stamp rect (`touch(stampRect(..., 1.5))`).
Undo rides `brushWet`'s touch rect (one Cmd+Z restores both; no new touch).
`drawRelief` / `reliefErode` carry a trailing `round: number = 0` argument
forwarded to `bindFootprint` (every other caller byte-identical): the
watercolor brush passes `b.wetRound` with the wet radius `dr * (1 + 0.12 *
b.wetRound)`; the Water tool passes `Math.max(b.wetRound, 0.3)` with `dr`.
Gate: the Water tool case, and in the brush case `brushGroupOf(b) ===
'watercolor'` — the eight Medium surface responses and Pen 1B (group
`'acrylic'`) never dilute; dilute 0 draws nothing (byte-identical). The layer
path is not involved (a sheet-path draw on the shared relief target);
replay/live parity holds because the erode rides `eachDab` in the shared stamp
path. Probe row 12 `water-dilute` (COLD paper between row 11 and row 8): the
Medium control (`bristle-acrylic`, p 1, `reliefEdge` 50) digest equals row
11's ladder level-50 arm; the watercolor-brush (`round`, tool `brush`) and
Water-tool (`tool: 'water'`) arms drop the overlap mean T while T outside the
water footprint stays unchanged; water-amount monotone (20 → 80) for both
tools; Water tool pressure monotone (0.4 → 1.0); Pen 1B identity; replay digest
equality. Capture `dilute` carries `gain: RELIEF_DILUTE_GAIN, max:
RELIEF_DILUTE_MAX`. Pins: `toothGate.test.ts`, `relief.test.ts`,
`edgeRidge.test.ts` (`brushGroupOf`), `harness.test.ts` row 12.

## The 16-texture-unit budget

`displayFS` 11 · `displayLayerFS` 15 · `displaySurfaceFS` 12 ·
`displaySurfaceLayerFS` 16 (≤ 16) — pinned by the
"keeps every display variant inside the 16-texture-unit GPU budget
(67-UAT-2)" test. The surface+layer variant omits `uDecalNormal`
(`decalNormalDetail = !(layer && surface)`). Adding a 17th sampler fails the
WebGL LINK and `GL.program` throws inside `drawDisplay` — the live paint
render dies (stroke recorded, canvas blank; the first live Medium stroke
triggers it because `solidPick` turns true once a marker is on the sheet).

## Tests

- `packages/efx-watercolor/src/playground/decalRelief.test.ts` — constants + CPU deposit mirror.
- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts` — engine deposit parity.
- `packages/efx-watercolor/src/playground/decalNormal.test.ts` — normal-detail display text on 3 variants, surface+layer omits it, budget pin (11/15/12/16).
- `packages/efx-watercolor/src/playground/toothGate.test.ts`, `relief.test.ts` — the shared thickness-gated display tooth law (`toothGate`, `toothVisibility`, pure deposits), the relief grain leveling pins (MEDIUM_BURIAL_THICKNESS 8 ids, LEVEL_BASE / REPLACE_KEEP_BASE, levelRadiusPx clamp, helper literals, TS twins, Law 2 layer + direct path), the ridge constants + tilt twins (`RIDGE_GAIN`, `RIDGE_WIDTH`, `TILT_ASYMMETRY`, `TILT_THRESHOLD_DEG`, `TILT_MAG_REFERENCE`, `tiltMagnitude`, `tiltAcross`), the water dilution pins (`RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5, `reliefDilute` numerics, the brush gate `brushGroupOf(b) === 'watercolor'` after `brushWet`, Water tool `Math.max(b.wetRound, 0.3)`, `drawRelief` / `reliefErode` trailing `round` arg default 0, the erode after `brushWet` inside the same touch rect).
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts` — the edge-thickness ridge pins (`RIDGE_GLSL` + `ridgeEdge` + `ridgePress` literals, `uReliefEdge` / `uEdgePress` / `uTiltAcross` / edgeTerm with `ridgePress(uEdgePress)` in both relief mains + surface permutations, Engine bind sites — direct unified `uEdgePress = clamp(pr, 0, 1)`, `bristleReliefPass` forwarding, `bristleReliefErode` 0 — and tilt plumbing, `Params.reliefEdge` default 0, params `/ 100` canonical mapping, `MediumParamKey` + record defaults, `brushGroupOf(preset)` accepts a `Pick<BrushPreset, 'group'>`, 8 Medium surface presets `reliefEdge: 20` vs Pen 1B 0); `probe/medium-engine/harness.test.ts` — row 11 presence + pressureSplit / interiorSplit arm pins + capture `pressPow` / `baseSplit`, row 12 presence + capture order `row7, row9, row10, row11, row12, row8` + toothGate dilute import pins + the dilute constants block; `toothGate.test.ts` — `RIDGE_PRESS_POW` 2, `RIDGE_BASE_SPLIT` 0.25, `ridgePress` / `ridgeBasePress` identity at reliefEdge 0.
- `packages/efx-watercolor/src/playground/emboss.test.ts` — emboss unchanged neutral identities.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — surface emboss block permutations, Law 1 burial gate + RGBA16F marker + Engine binds.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` — shade capture order (deposit → shade → composite), OFF frames with active placements, reliefShade null on posed frames.
- `app/.../roto/physicsPaintDecalRelief.test.ts` — depth gate, normal re-orient math, height loader.
- `app/.../roto/physicsPaintDecalReliefBake.test.ts` — URL resolvers, AO loader, depositor normal→AO order, seam.
- `app/.../roto/physicsPaintDecalReliefPreview.test.ts` — CPU preview port, drift guard vs shader literals.
- `app/.../roto/physicsPaintPhotoPlacementBake.test.ts` — `shadeStampBytes`, AO, presence mask, compositor fold + coverage + occlusion.
- `app/.../view/PhysicsPaintReferenceGhost.test.ts` — preview routing; `decalReliefPreviewVersion` dep.
- `app/.../roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts` — Play/Apply wiring.

## UAT history (2026-12-19, all approved)

- Relief depth default 20 % (store + controller; 50 % in the 67-UAT-2 ruling, moved to 20 % by quick 261219-p9u); depth 0 exact neutral.
- Normal-detail mix: gain 0.35 → 0.7 at the 0.5 default (the constant stands after quick 261219-p9u moved the new-track default to 0.2); `DECAL_SHADE_GAIN`
  for diffuse only (specular keeps `n`).
- Fold in linear light (was a tMin-anchored transmittance fold that could
  not darken a light albedo); presence mask so the white matte is never
  lit; `DECAL_STAMP_LIGHT` 0.72 → 1.5 with AO + saturation curve.
- Ghost pre-paint bump preview (emboss + fold on the CPU).
- 16-unit regression fixed by omitting `uDecalNormal` from the live
  surface+layer display.
- Relief erosion (67-02): Cmd+drag negative-uAmount dig replaces the old
  smoothing.
