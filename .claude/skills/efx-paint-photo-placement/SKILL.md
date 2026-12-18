---
name: efx-paint-photo-placement
description: EFX paint photo placement as a script event (quick 261217-s2u) — the AquarellePhotoEvent payload event (kind 'photo', AQTL tag 3 / binary v8), the Reference Paint handler (record placement → bake re-render, no purge), the bake photo compositor (Phase-66 stamp law + the ENGINE DAB LAW t_sheet x t_stamp^(1 - cover) from captureCoverageFrame / combinePhotoByCoveragePixels; pigment-alpha combine is only the no-coverage fallback), the commit law (plain coverage-composite — never the retired photo-under-sheet blend), per-key designation (DOCUMENT_PHOTO_DESIGNATION sentinel 0), the wireframe placeholder overlay, the strokes-list photo row, the modal colour-reference list, delete → re-render, raster purge, snapshot round-trip. Keywords: photo placement, photo object, photo event, AquarellePhotoEvent, Reference Paint, photo under sheet, photo-under-sheet, combinePhotoByCoveragePixels, combinePhotoUnderSheetPixels, captureCoverageFrame, stamp, photoId, designation, wireframe placeholder, photo reference paint, premultiplied on photo. Load before touching photo placements in the script, the bake photo compositor, the capture of a photo frame, or the photo-object UI.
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
photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth }` in
the one payload union (same shape family as Dry). It is ordered with the
strokes and Dry events by `recordedOrder` (tie: stroke → Dry → photo) and
round-trips the AQTL payload codec (tag 3, binary v8) and the timeline
snapshot. The source is a library asset (`sourceRef`) resolved at bake time;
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
   light, alpha 255. The cover raster is the engine's coverage field (red =
   cover byte), captured in the SAME adapter slot as the frame
   (`captureCoverageFrame` → `compositePhotoPlacements(..., coverage)`). A
   posed (`poseFrame`-deformed) frame passes `null` coverage: the
   `combinePhotoUnderSheetPixels` pigment-alpha combine
   (`sheet − min + (min/255)·stamp`) is the **fallback only**. NEVER make the
   pigment-alpha combine the primary law — it composites the photo INTO every
   dab (the artist's "premultiplied all my paint on photo", 2026-12-18 UAT).
3. **Commit** (closing Studio): plain `mergeBlend: 'coverage-composite'` —
   the SAME law as the Studio live underlay view. The committed base already
   carries the photo (the bake stamped it under the sheet), so the new dab
   replaces it by coverage and the photo survives only where the dab does not
   reach. The `photo-under-sheet` commit blend and its `photoStampCanvas` are
   RETIRED — never reintroduce them.
4. The Phase-66 stamp law itself is unchanged: `resolveReferenceDrawPlacement`
   → `renderReferenceStampPixels` → `composeStampPixels` (white-matted
   transmittance stamp at the placement opacity).

## UI and lifecycle

- Studio overlay: the placement renders as a **wireframe placeholder**
  (rectangle + diagonal bar, `pointer-events: none`), never the photo.
- Strokes list: a photo-object row with its icon; selecting designates it.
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

- `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts`
- `pnpm --dir packages/efx-watercolor exec vitest run src/bake`
- `pnpm --dir app exec tsc --noEmit`
- after package `src` edits: rebuild (`pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-paint-host run build`)
- live UAT row naming the surface (Studio live / committed after close / re-render)
