# Decal relief — seams, constants, formulas, tests

Reference for `Skill("efx-paint-decal-relief")`.

## Seams and files

| Concern | File |
| --- | --- |
| Relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`) |
| Thickness-gated tooth law | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility(thickness, filmRef)`, `TOOTH_BURIAL_THICKNESS` 0.008 raw fallback, `TOOTH_BURIAL_FRACTION` 0.5, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`; `aboveComposite` removed); `shaders.ts` `TOOTH_GATE_GLSL` via the display-only `toothHelpers` (`reliefTooth`, `paperColourVis`, `paperColour`, `granGate`, `uToothFilmRef`) |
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
| `TOOTH_BURIAL_THICKNESS` | 0.008 | `toothGate.ts` → `TOOTH_GATE_GLSL` (legacy raw gate: watercolor, Pen 1B, unknown ids; raw relief units) |
| `TOOTH_BURIAL_FRACTION` | 0.5 | `toothGate.ts` → `TOOTH_GATE_GLSL` (normalized film gate: paper tooth = 0 at film ≥ 0.5) |
| `MEDIUM_FILM_REFERENCE` | `bristle-round` 0.0705 · `bristle-acrylic` 0.02954 · `bristle-impasto-soft` 0.1331 · `bristle-impasto-hard` 0.1086 · `bristle-chalk` 0.06805 · `bristle-fiber-soft` 0.007027 · `bristle-solid` 0.02422 · `bristle-solid-paint` 0.02417 | `toothGate.ts` → `filmReferenceFor` → `Engine.setBrush` → `uToothFilmRef`; calibrated `Number((2 * medianFilm).toPrecision(4))` from a p = 1.0 single stroke, probe `tooth-burial` asserts `calibrationError <= 0.01` |
| `DECAL_NORMAL_GAIN` | 0.7 | `decalRelief.ts` → display shader |
| `DECAL_SHADE_GAIN` | 8 | `decalRelief.ts` → display shader (`nShade` only) |
| `DECAL_STAMP_LIGHT` | 1.5 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_AO` | 1.25 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_SATURATION` | 1.06 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_PREVIEW_*` | shader mirrors | `roto/physicsPaintDecalReliefPreview.ts` (test-pinned against `shaders.ts`) |
| `DECAL_PREVIEW_MAX_EDGE` | 1024 | `roto/physicsPaintDecalReliefPreview.ts` |

## Formulas

Deposit (`decalReliefFS` = `decalReliefDeposit`, pure since 261220-gs6 — no tooth term):

    mask  = height.a * opacity
    c     = max(0, depth * mask * height.r)
    out   = c  (additive)

The brush deposit (`reliefFS`) is pure too (`o0 = vec4(uAmount * f)`), and
the Solid gather is paper-free (`SOLID_HEIGHT = '  float height = 0.5;'`;
`uPaper` / `uSolidToothLo` / `uSolidToothHi` dropped from
`SOLID_GATHER_UNIFORMS` and `bindGather`). The paper tooth is display-time
and thickness-gated (v2, quick 261221-vac):

    toothGate(above)      = 1 − smoothstep(0, 1, above)
    toothVisibility(thk, filmRef > 0) = toothGate(clamp(thk / filmRef / TOOTH_BURIAL_FRACTION, 0, 1))   (UNSQUARED; film 0.25 → 0.5)
    toothVisibility(thk)              = toothGate(clamp(thk / TOOTH_BURIAL_THICKNESS, 0, 1))             (raw fallback: watercolor, Pen 1B, unknown ids)
    reliefTooth(uv, thk)  = thk * (1 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thk) * (paper.g − DECAL_RELIEF_PAPER_HEIGHT_MID))
    solidSurf             = amp * h * uSolidReliefUnits * (1 + uSolidPaperDepth * toothVisibility(thk) * (tooth − 0.5))   (relative, law 3)

`reliefTooth` wraps the four emboss taps (l, r, b, t) in both emboss arms; the
centre `c` stays the raw `texture(uRelief, uv).x`; `reliefTooth(uv, 0) = 0`.
The colour tint reads `paperColourVis(paper, base, vis)` with `paperColour`
the vis = 1.0 delegate; granulation is gated by `granGate` (layer arm takes
the MAX of `uRelief` / `uLayerRelief` visibilities); study tint gates the
same way. Solid surface tooth reads the same `toothVisibility(thickness)` with
no floor. Non-finite input fails closed to 0. bristle-solid and
bristle-solid-paint are pressure-invariant by shipped law (calibrated refs,
not used for the light/accumulation rows).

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
- `packages/efx-watercolor/src/playground/toothGate.test.ts`, `relief.test.ts`, `solidMarker.test.ts`, `solidTuning.test.ts` — the shared thickness-gated display tooth law v2 (`toothGate`, `toothVisibility(thickness, filmRef)`, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`, pure deposits, paper-free gather, relative solidSurf); probe `tooth-burial` rows in `probe/medium-engine/harness.test.ts`.
- `packages/efx-watercolor/src/playground/emboss.test.ts` — emboss unchanged neutral identities.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — surface emboss block permutations.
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
