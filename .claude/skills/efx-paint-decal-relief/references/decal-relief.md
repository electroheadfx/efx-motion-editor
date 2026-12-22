# Decal relief — seams, constants, formulas, tests

Reference for `Skill("efx-paint-decal-relief")`.

## Seams and files

| Concern | File |
| --- | --- |
| Relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`) |
| Thickness-gated tooth law | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility`, `TOOTH_BURIAL_THICKNESS` 0.008; `aboveComposite` removed); `shaders.ts` `TOOTH_GATE_GLSL` via the display-only `toothHelpers` (`reliefTooth`) |
| Relief grain leveling (quick 261222-fhh) | `toothGate.ts` (`MEDIUM_BURIAL_THICKNESS`, `LEGACY_BURIAL_THICKNESS` 0.008, `burialThickFor`, `LEVEL_BASE` 0.85, `REPLACE_KEEP_BASE` 0.92, `LEVEL_RADIUS_FACTOR` 0.45 / `LEVEL_RADIUS_MIN_PX` 4 / `LEVEL_RADIUS_MAX_PX` 20, `levelRadiusPx`, `evalBase`, TS twins `visRelief` / `visColorFn` / `paintedWeight`); `shaders.ts` (`TOOTH_LEVEL_GLSL`, `sampleOldMeanGLSL`, `bristleReliefUnifiedSource` / `bristleReliefUnifiedFS` + four surface permutations, `SOLID_HEIGHT` burial under `uBurialOn`, `strokeLayerReliefFS` `uLevelActive`, `strokeLayerMarkerFS` B lane); `Engine.ts` (marker B lane `uMarkerBurial` / `uSolidLiveBurial`, `liveReliefEq` unit 7, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`, `unifiedFBO`, `bindStrokeLayerRelief`, `bindGather` unit 13 `uReliefRead`, `refreshLiveReliefEq`, `directLevelActive`, `directStrokeRect`) |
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
? texture(uReliefRead, uv).r : 0`), `buryFromPress = smoothstep(0.65, 0.95,
uPressure) · interiorMask`, `bury = max(buryFromFilm, buryFromPress)`,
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

Probe gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
tooth-burial --scenario tooth-burial` (v3 rows 1-7: replace baseline, single
p = 1.0 stroke 8 Medium, accumulation p = 0.25, cross scene, no self-smoothing,
telescoping & parity, identity & regression) + `node
packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`
PASS. Live UAT rows 1-13 (spec section 9) PENDING.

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
- `packages/efx-watercolor/src/playground/toothGate.test.ts`, `relief.test.ts` — the shared thickness-gated display tooth law (`toothGate`, `toothVisibility`, pure deposits), the relief grain leveling pins (MEDIUM_BURIAL_THICKNESS 8 ids, LEVEL_BASE / REPLACE_KEEP_BASE, levelRadiusPx clamp, helper literals, TS twins, Law 2 layer + direct path).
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
