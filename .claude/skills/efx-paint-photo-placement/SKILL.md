---
name: efx-paint-photo-placement
description: EFX paint photo placement as a script event (quick 261217-s2u) — the AquarellePhotoEvent payload event (kind 'photo', AQTL tag 3 / binary v12; fields blendMode, reliefDepth, colour grade hue / saturation / contrast / exposure), the Reference Paint handler (record placement → bake re-render, no purge), the photo placement's look pipeline (stamp → colour grade on the diffuse stamp → the relief-shade fold shadeStampBytes with AO + presence mask → combine by coverage with blendMode), the bake photo compositor (Phase-66 stamp law + the ENGINE DAB LAW t_sheet x t_stamp^(1 - cover) from captureCoverageFrame / combinePhotoByCoveragePixels; reliefShade 7th arg; pigment-alpha combine is only the no-coverage fallback), the commit law (plain coverage-composite — never the retired photo-under-sheet blend), per-key designation (DOCUMENT_PHOTO_DESIGNATION sentinel 0), the wireframe placeholder overlay, the strokes-list photo row, the modal colour-reference list, delete → re-render, raster purge, snapshot round-trip. Keywords: photo placement, photo object, photo event, AquarellePhotoEvent, Reference Paint, photo under sheet, photo-under-sheet, combinePhotoByCoveragePixels, combinePhotoUnderSheetPixels, captureCoverageFrame, reliefShade, shadeStampBytes, blendMode, reliefDepth, colour grade, hue, saturation, contrast, exposure, applyReferenceColorGrade, AQTL v12, stamp, photoId, designation, wireframe placeholder, photo reference paint, premultiplied on photo, zero-base floor, black photo holes, pow(0,0), coverage composite floor. Load before touching photo placements in the script, the bake photo compositor, the photo placement's colour-grade / relief look, the capture of a photo frame, or the photo-object UI.
---

# EFX Paint — photo placement as a script event

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Reference: `references/photo-placement.md` (seams,
files, tests, the 2026-12-18 UAT correction). Auto-color / colour-reference
sampling: `Skill("efx-paint-auto-color")`. Cache → editor display:
`Skill("efx-paint-editor-composite")`.

## The object

A **photo placement** is a script object, not a cache stamp: a distinguished
payload event `AquarellePhotoEvent { kind: 'photo', tick, recordedOrder,
photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth,
blendMode, reliefDepth, hue, saturation, contrast, exposure }` in
the one payload union (same shape family as Dry). It is ordered with the
strokes and Dry events by `recordedOrder` (tie: stroke → Dry → photo) and
round-trips the AQTL payload codec (tag 3, binary **v12** — the photo body
grew a blend byte (v9), `reliefDepth` (v10), hue/contrast/exposure (v11) and
`saturation` (v12); a v8 body decodes normal / depth 1, a v9 depth 1, a v10
neutral 0, a v11 saturation 0) and the timeline snapshot. The source is a
library asset (`sourceRef`) resolved at bake time;
`zoom = width / projectWidth`.

## The two write paths — both the engine's dab law

1. **Reference Paint** (the "Paint" button): `ensureAquarelleDurableBase` on
   the PRE-edit timeline → `recordAquarellePhotoPlacement({ playFrame, keyId,
   sourceRef: verdict.ref, transform: referenceTrack.transform, opacity:
   referenceTrack.opacity, projectWidth: projectCanvasWidth })` →
   `applyAquarelleTimeline(events)` (the bake re-render). No purge, no direct
   stamp, no cache upsert.
2. **Bake compositor** (`createAquarellePhotoCompositor`, the
   `compositePhotoPlacements` hook): the photo is the **BASE under the sheet**
   and a dab REPLACES it by coverage —
   `combinePhotoByCoveragePixels(sheetT, stampT, coverT, w, h)`:
   `out = toSrgb(toLinear(sheet) · toLinear(stamp)^(1 − cover/255))`, linear
   light, alpha 255. **Zero-base floor (261220-f3y):** the base byte is
   floored at `fromSRGB(1/255)` before the pow
   (`photoCoverCompositeLuts`) — an exact-zero photo byte would otherwise
   annihilate the paint (`pow(0, x) = 0` for cover < 255; GLSL `pow(0.0, 0.0)`
   undefined), leaving leaf-shaped black holes under solid acrylic. The cover
   raster is the engine's coverage field (red =
   cover byte), captured in the SAME adapter slot as the frame
   (`captureCoverageFrame` → `compositePhotoPlacements(..., coverage)`). A
   posed (`poseFrame`-deformed) frame passes `null` coverage: the
   `combinePhotoUnderSheetPixels` pigment-alpha combine
   (`sheet − min + (min/255)·stamp`) is the **fallback only**. NEVER make the
   pigment-alpha combine the primary law — it composites the photo INTO every
   dab (the artist's "premultiplied all my paint on photo", 2026-12-18 UAT).
3. **Commit** (closing Studio): plain `mergeBlend: 'coverage-composite'` —
   the SAME law as the Studio live underlay view (same zero-base floor in
   `physicsPaintRotoAlphaMerge.ts` `coverageCompositeLuts`; the live
   `displayFS` mode 4 floors too — one law, three sites). The committed base
   already carries the photo (the bake stamped it under the sheet), so the new
   dab replaces it by coverage and the photo survives only where the dab does
   not reach. The `photo-under-sheet` commit blend and its `photoStampCanvas`
   are RETIRED — never reintroduce them.
4. The Phase-66 stamp law itself is unchanged: `resolveReferenceDrawPlacement`
   → `renderReferenceStampPixels` → `composeStampPixels` (white-matted
   transmittance stamp at the placement opacity).

## The placement's look (67-UAT-2)

The compositor's per-placement stamp pipeline, in this order:
`renderReferenceStampPixels` → **colour grade** (`applyReferenceColorGrade`:
hue −180..180°, saturation −1..+1, contrast −1..+1, exposure −2..+2 EV,
neutral 0; shipped in `roto/physicsPaintReferenceColorGrade.ts`) applied to
the diffuse stamp **before** the fold → `shadeStampBytes` (the relief-shade
fold — `Skill("efx-paint-decal-relief")`) → combine by coverage with
`blendMode` (normal / screen / multiply / overlay / add; presence-masked) or
the pigment-alpha fallback. The fields are track display preferences set in
the Photo Reference modal's Compositing accordion: `opacity`, `blendMode`,
`reliefDepth` (new-track default 20 %), `hue` / `saturation` / `contrast` / `exposure`
(new-track saturation / contrast 10 %, hue / exposure 0; store setters `setPhotoReference*`, fail-closed, no undo/revision bump; a
legacy document JSON defaults every grade field to 0). The canonical photo
display encoder carries the grade so a grade-only edit rotates the save/sync
fingerprints. The ghost previews the same look (`drawReferencePlacementGraded`
for the plain ghost; `drawDecalReliefGhostPreview` for the decal relief
preview). Decal relief depth / normal / AO / the shade fold:
`Skill("efx-paint-decal-relief")`.

## UI and lifecycle

- Studio overlay: the placement renders as a **wireframe placeholder**
  (rectangle + diagonal bar, `pointer-events: none`), never the photo.
- Strokes list: a photo-object row with its icon; selecting designates it. The
  List tab's Tool filter offers All strokes, Paint and Photo (Photo only when
  the frame has photo placements; Photo lists the photo row only), the photo
  row stays above the stroke rows under every filter and is never part of
  Select all, and the labelled Select all button selects the listed stroke
  rows so Backspace/Delete removes them.
- Photo Reference modal: collapsible colour-reference list (the placement the
  Auto-color `photo` source samples). Designation is per-key
  (`aquarellePhotoDesignation`; `DOCUMENT_PHOTO_DESIGNATION = 0` designates
  the document Photo Reference; no designation → the frame's FIRST placement).
- Delete from either list → durable base → remove → re-render; a rasterized
  key has no script and exposes nothing to delete. `rasterOneKeyCore` purges
  the script like the strokes.
- A photo frame's committed frame already contains the photo — the editor
  needs no photo logic (`Skill("efx-paint-editor-composite")`).

## Gates

- `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/roto/physicsPaintReferenceColorGrade.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts`
- `pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts src/stores/efxPaintStore.photoReference.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts` (grade fields + AQTL v12 round-trip + parser legacy default)
- `pnpm --dir packages/efx-watercolor exec vitest run src/bake src/payload`
- `pnpm --dir app exec tsc --noEmit`
- after package `src` edits: rebuild (`pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-paint-host run build`)
- live UAT row naming the surface (Studio live / committed after close / re-render)
- decal relief / shade fold / ghost preview gates: `Skill("efx-paint-decal-relief")`
