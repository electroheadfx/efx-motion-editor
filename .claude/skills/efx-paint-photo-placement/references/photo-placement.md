# Photo placement — seams, files, tests, history

Reference for `Skill("efx-paint-photo-placement")`.

## Seams and files

| Concern | File |
| --- | --- |
| Payload event (`AquarellePhotoEvent`, guard, constructor) | `packages/efx-watercolor/src/payload/photoEvent.ts` — fields incl. `blendMode`, `reliefDepth`, `hue`, `saturation`, `contrast`, `exposure` |
| Payload union + ordering + codec (AQTL tag 3, binary **v12**) | `packages/efx-watercolor/src/payload/codec.ts`, `packages/efx-watercolor/src/payload/index.ts`; `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` (photo body: blend u8 v9+, reliefDepth f64 v10+, hue/contrast/exposure f64 v11+, saturation f64 v12+) |
| Record state (`recordAquarellePhotoPlacement`, `getAquarellePhotoEventsForFrame`, `remove`/`restore`) | `app/src/components/physic-paint/view/aquarelleRecordState.ts` (forwards blendMode, reliefDepth, the colour grade) |
| Bake compositor + combine laws | `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` (`combinePhotoByCoveragePixels` primary, `combinePhotoUnderSheetPixels` fallback, `createAquarellePhotoCompositor`, `shadeStampBytes` fold) |
| Colour grade math | `app/src/components/physic-paint/roto/physicsPaintReferenceColorGrade.ts` (`applyReferenceColorGrade`, `clampReferenceColorGrade`, `isNeutralReferenceColorGrade`, `drawReferencePlacementGraded`) — `Skill("efx-paint-decal-relief")` for the fold, `Skill("efx-paint-auto-color")` for the pick |
| Decal relief (Height / Normal / AO / fold / ghost preview) | `Skill("efx-paint-decal-relief")` — `physicsPaintDecalRelief.ts`, `physicsPaintDecalReliefBake.ts`, `physicsPaintDecalReliefPreview.ts` (roto + view) |
| Stamp law (Phase-66, unchanged) | `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts`, `view/PhysicsPaintReferenceTransform.ts` |
| Bake hook call sites | `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` (`createAquarellePhotoCompositor` + `depositPhotoRelief` + `resolveOcclusionImage` in Play + Apply bakes) |
| Bake photo hook + coverage/shade handoff | `packages/efx-watercolor/src/bake/aquarelleBake.ts` (`compositePhotoPlacements(frame, placements, frameIndex, width, height, coverage, reliefShade)`; `depositPhotoRelief`; `captureFrameWithCoverage(adapter, captureReliefShade)`) |
| Coverage / shade raster seams | `packages/efx-watercolor/src/adapter/engineAdapter.ts` (`captureCoverageFrame` → `engine.exportCanvas('coverage')`; `captureReliefShadeFrame` → `engine.exportCanvas('reliefShade')`, mode 5); `packages/efx-paint-host/src/script/payload.ts` + `animation/types.ts` |
| Reference Paint handler | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (`referencePaintImplRef.current`, ~11217) — records transform, opacity, blendMode, reliefDepth, hue, saturation, contrast, exposure |
| Projection / colour-grade fields (track + modal) | `stores/efxPaintStore.ts` (`setPhotoReferenceBlendMode`, `setPhotoReferenceReliefDepth`, `setPhotoReferenceHue/Saturation/Contrast/Exposure`, new-track defaults reliefDepth 0.2, saturation / contrast 0.1, hue / exposure 0); `view/physicsPaintPhotoReferenceController.ts`; `view/PhysicsPaintPhotoReferenceDialog.tsx` (`SliderStepper` studioBar rows); `efxPaintDocumentParsers.ts` (legacy default 0); `efxPaintDocumentRevision.ts` (`encodeCanonicalPhotoReferenceDisplay` carries reliefDepth + grade) |
| Designation (per-key map, sentinel, colour-reference resolver) | `app/src/components/physic-paint/view/aquarellePhotoDesignation.ts` |
| Auto-color `photo` sampler | `app/src/components/physic-paint/view/aquarellePhotoPick.ts` — `Skill("efx-paint-auto-color")` |
| Wireframe placeholder overlay | `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` (photo placeholder geometry module) |
| Strokes list row / modal list | `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx`, `strokeSettingsModel.ts`; `view/PhysicsPaintPhotoReferenceDialog.tsx` |
| Delete placement / raster purge | `PhysicsPaintStudio.tsx` (`handleDeletePhotoPlacement`, `rasterOneKeyCore`) |
| Snapshot round-trip | `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts` (photo events kept, not pruned) |
| Fallback merge (strokes + Dry + photos) | `physicsPaintRotoPlayScriptController.ts` (`mergeAquarelleEventsByRecordedOrder`) |
| Commit capture (photo frame) | `PhysicsPaintStudio.tsx` `handleAquarelleCaptureFrame` — `mergeBlend: 'coverage-composite'` |

## The laws in one place

Stamp (white-matted transmittance, placement opacity already applied):

    stampT = composeStampPixels(white, renderReferenceStampPixels(image, placementDraw), opacity)

Bake combine (PRIMARY) — the engine's dab law, linear light:

    out = toSrgb( toLinear(sheet) * toLinear(stamp) ** (1 - cover/255) )     alpha 255

    cover 255 → the sheet replaces the photo; cover 0 → the photo shows.
    Mirrors the capture merge's coverage-composite LUT law exactly
    (physicsPaintRotoAlphaMerge.ts `coverageCompositeLuts`).

Bake combine (FALLBACK, no coverage raster — posed frames / seam-less adapter):

    out = sheet - min(sheet) + (min(sheet)/255) * stamp

Commit merge (closing Studio): `coverage-composite` — `t' = t_sheet x t_base^(1 - cover)`
over the committed base (which already carries the photo). Identical to the
Studio live underlay branch (`displayFS` mode 4 `uUnderlayOn`).

## 2026-12-18 UAT — the correction (do not regress)

Two wrong turns were taken and reverted:

1. **Commit `photo-under-sheet` (first form):** `out = sheet − min + min·base`
   with the committed base acting as the photo. The base is the frame's
   PREVIOUS image (old strokes + photo): every old stroke resurfaced under
   every new dab → the editor read darker/more saturated than the Studio.
2. **Commit `photo-under-sheet` (second form):** the photo STAMP rendered at
   capture and combined under the sheet (uncombine base → coverage → combine).
   With a placement opacity near 1 the photo is fused into every dab —
   "premultiplied all my paint on photo". The same happened at re-render
   because the bake used the pigment-alpha combine as its primary law.

The shipped law: the photo is the BASE under the paint; a dab REPLACES it by
coverage — at the bake (`combinePhotoByCoveragePixels`, cover from
`captureCoverageFrame`) and at the commit (`coverage-composite`). The Studio
live view (underlay branch) already was that law.

## 2026-12-19 (67-UAT-2) — the look fields and the codec

- The event gained `blendMode` (261218-vgz, normal | screen | multiply |
  overlay | add), `reliefDepth` (67; new-track default 20 % on the track) and the
  colour grade `hue` / `saturation` / `contrast` / `exposure` (0 = neutral);
  the AQTL photo body is v12 (v9 blend byte, v10 reliefDepth, v11 grade,
  v12 saturation; older bodies decode their neutral).
- The compositor's stamp order: `renderReferenceStampPixels` →
  `applyReferenceColorGrade` (diffuse only, before the fold) →
  `shadeStampBytes` (relief fold + AO + presence) → combine by coverage with
  `blendMode`.
- The Photo Reference modal's Compositing accordion rows: Opacity, Hue,
  Saturation, Contrast, Exposure, Relief depth (Studio `SliderStepper`
  `studioBar` rows; Hue / Saturation / Contrast / Exposure 0 = neutral
  middle); all are display preferences on the track (no undo, no
  revision bump) and the canonical photo display encoder carries them.
- The bake hook receives `reliefShade` as its 7th argument and
  `depositPhotoRelief` / `resolveOcclusionImage` in its deps (see
  `Skill("efx-paint-decal-relief")`).

## Tests

- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts`
  — `combinePhotoByCoveragePixels` (cover 255 = sheet, cover 0 = photo,
  partial = linear law, alpha 255, RangeError), the compositor routes
  through the dab law when handed a coverage raster and through the
  pigment-alpha combine when not, stamp geometry/opacity, D-03 fail-closed.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` — photo
  events never reach `applyStroke`, the hook receives `(frame, placements,
  frameIndex, width, height, coverage)` (coverage = the adapter's
  `captureCoverageFrame` raster; null when absent), timeline order,
  throwing hook fails the turn.
- `app/src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts`
  — the Studio capture hands `mergeBlend: 'coverage-composite'` (twice:
  diagnostic + capture request) and the merge module keeps its named laws.
- `app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts`,
  `aquarelleRecordState.photoRoundTrip.test.ts`,
  `aquarelleRecordState.photoEvent.test.ts`, `strokeSettingsModel.photo.test.ts`,
  `aquarelleStrokeSelection.photo.test.ts`, `PhysicsPaintPhotoReferenceDialog.test.ts`.
