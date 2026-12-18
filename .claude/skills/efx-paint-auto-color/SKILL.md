---
name: efx-paint-auto-color
description: EFX Studio Auto-color — press-time colour sampling for the brush (palette toggle, 2/4/16 px grid, Canvas vs Photo sample source, persisted prefs), the photo colour-reference sampler (createPhotoPickSampler, photoPixelAt, source-image pixels not the composite, transparent photo pixel = no photo pixel), the per-key photo designation chain (aquarellePhotoDesignation map, DOCUMENT_PHOTO_DESIGNATION sentinel 0, first placement default), and the pick/pipette seam. Keywords: auto-color, auto color, autocolor, sample color at press, grid sample, 2 4 16 px, sampleAquarelleStackColorGrid, aquarelleAutoColorEnabled, aquarelleAutoColorGridPx, aquarelleAutoColorSource, canvas source, photo source, createPhotoPickSampler, photoPicker, photoSampler, designated photo, colour reference, getColourReferencePhotoEvent, aquarellePhotoPick, aquarellePhotoDesignation, pick, pipette, eyedropper, live pigment. Load before touching auto-color sampling, the photo colour reference, or the pick sampler.
---

# EFX Studio — Auto-color and the photo colour reference

Part of the `efx-studio-paint` family (load the router for the one dab law).
Reference: `references/auto-color.md` (seams, files, the linear algebra of
`photoPixelAt`, UAT history). Photo placements themselves:
`Skill("efx-paint-photo-placement")`.

## Auto-color (quick 261217-lze, UAT approved 2026-12-17)

One brush parameter that samples the colour under the pointer **at press**
(never continuously) and paints the whole stroke in it.

- **State** (`view/aquarelleAutoColor.ts`): `aquarelleAutoColorEnabled`,
  `aquarelleAutoColorGridPx` (2 | 4 | 16, default 2), `aquarelleAutoColorSource`
  ('canvas' | 'photo'). Setters compare-then-write; persisted in
  `lib/paintPreferences.ts` (`autoColorEnabled` / `autoColorGridPx` /
  `autoColorSource`); `hydrateAquarelleAutoColorOnce()` is one-shot and a
  FAILED load is not latched (next call retries).
- **Press handler** (`PhysicsPaintStudio.tsx` `handleAquarelleAutoColorSample`
  → `sampleAquarelleStackColorGrid`): OFF is the first statement (the default
  path is byte-identical — no DOM read, no export, no colour write); never
  consumes the press; writes the active colour, `paintStore.setForeground(hex)`
  and `pushAquarelleLivePigment(hex)`.
- **Source 'canvas'** — the visible stack: the DOM stack under the pointer +
  the live paint export (`exportCanvas('transparent', false)`) + the beneath
  canvas, averaged on the 2/4/16 CSS-px grid.
- **Source 'photo'** — the colour-reference sampler only: `createPhotoPickSampler`
  reads the SOURCE IMAGE pixels (not the composite, never mixed with paint or
  the overlay opacity) through the placement transform (`photoPixelAt`).
- **The colour-reference chain** (`getColourReferencePhotoEvent(playFrame)`,
  `view/aquarellePhotoDesignation.ts`):
  1. an explicit per-key designation (`aquarellePhotoDesignation`:
     keyId → photoId) wins;
  2. `DOCUMENT_PHOTO_DESIGNATION = 0` means the DOCUMENT Photo Reference was
     chosen explicitly → the sampler falls to the document Photo Reference;
  3. no designation → the frame's FIRST photo placement (the object the
     artist sees), then the document Photo Reference, then the visible
     Background (in the sampler).
- **Fail closed**: a designated placement outside its rect or on a transparent
  pixel (alpha < `PICK_MIN_ALPHA`) returns no colour — the current colour
  stays; never fall through to another placement's pixels.
- **Deps law** (2026-12-18 UAT): the pick-source closure depends on
  `[currentFrame, projectCanvasWidth, projectCanvasHeight]` — without the
  project size the sampler clamped with 1000×650 defaults and picks shifted
  off the photo.
- The photo reference decode is warmed at Studio boot so the first Photo
  press after reopen samples.

## Seams

| Concern | File |
| --- | --- |
| Auto-color state + persistence | `view/aquarelleAutoColor.ts`, `lib/paintPreferences.ts` |
| Grid sampler + stack sampling | `view/aquarelleColorPicker.ts` (`sampleAquarelleStackColorGrid`), `PhysicsPaintStudio.tsx` (`handleAquarelleAutoColorSample`) |
| Photo sampler | `view/aquarellePhotoPick.ts` (`createPhotoPickSampler`, `photoPixelAt`, `rgbaToHex`, `PICK_MIN_ALPHA`) |
| Designation | `view/aquarellePhotoDesignation.ts` |
| Palette UI | `RightPanelColorTab` (toggle, grid row, Canvas/Photo source) |
| Tests | `aquarelleAutoColor.test.ts`, `aquarellePhotoPick.test.ts`, `aquarellePhotoDesignation.test.ts`, `aquarelleColorPicker.test.ts`, `PhysicsPaintStudio.test.ts` (pick-deps pin) |
