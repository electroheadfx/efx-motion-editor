---
name: efx-paint-editor-composite
description: EFX paint cache → editor path — how a committed paint key raster (stored opaque transmittance sheet, white = no pigment) becomes the editor/export frame: physicPaintStore.getFlattenedFrame → _resolveFlattenedFrame → compositeFrame (efxPaintCompositor), the transmittance→pigment-alpha conversion predicate (shouldConvertTransmittanceTracks, transmittanceSourceToPigmentAlpha, alpha = 1 − min(t)), the post-bake paper pass gate (shouldApplyPaperPass — skipped for transmittance sheets), the paper fond multiply, the UAT round-1 Studio-screen pre-compensation (uPaperFond / fondComp / paperFondAligned — the surface display pre-compensates against the aligned DOM multiply fond; DOM fond, onion and flatten on the document paper seed), and the one flattened record consumed by the program monitor, preview and export. Keywords: editor, monitor, flattened frame, getFlattenedFrame, _resolveFlattenedFrame, compositeFrame, efxPaintCompositor, transmittance sheet, pigment alpha, rasterAlpha, transmittanceSourceToPigmentAlpha, transmittanceToAlpha, shouldConvertTransmittanceTracks, paper pass, paperPass, fond multiply, multiply, exportRenderer, previewRenderer, program monitor, committed raster, cache to editor, key payload, committed frame display, uPaperFond, fondComp, paperFondAligned, setPaperFondAligned, getPaperFondAligned, DOM fond, paper seed, corrScreenPaperLuma. Load before touching how the editor or export displays committed paint frames.
---

# EFX Paint — the cache → editor path

Part of the `efx-studio-paint` family. Reference: `references/editor-composite.md`
(seams, formula table, tests). The write side (how the committed raster is
produced and committed): `Skill("efx-paint-parity-cache")`.

## The pipeline (one seam — never a second)

1. **The cache** = the key payload: a stored WebP raster, **opaque
   transmittance** (`mode 2`, `vec4(lit, 1)`, white = no pigment; every
   stored pixel alpha 255). Studio capture merges and the bake write exactly
   this format (`Skill("efx-paint-parity-cache")`).
2. **Resolve** — `physicPaintStore.getFlattenedFrame(layerId, frame,
   includeFond?, soloTrackId)` → `_resolveFlattenedFrame(...)` (memoized by
   the flattened cache key; content frame is the identity).
3. **Composite the participating tracks** — `compositeFrame`
   (`efxPaintCompositor.ts`): track rasters drawn with their transforms,
   blend mode (`blendModeToCompositeOp`) and opacity; source-over among the
   tracks (the opaque-sheet semantics: a top watercolor masks what is below).
4. **Transmittance → pigment alpha** — only where it changes the result:
   `shouldConvertTransmittanceTracks({ contentTrackCount,
   backgroundContentAtFrame, hasFond })` is true with more than one content
   track, a background clip at the frame, or no fond. Each track raster is
   converted by `transmittanceSourceToPigmentAlpha` (`lib/rasterAlpha.ts`):
   `alpha = 1 − min(t)`, `colour = (t − min) / alpha` (memoized by source
   identity). A single track over the paper fond keeps the raw opaque sheet —
   the ONE fond multiply already renders it.
5. **Post-bake paper pass (tooth)** — `shouldApplyPaperPass` is OFF for a
   transmittance sheet (pre-fond opaque probe `isFullyOpaqueRaster`) and when
   a track was converted (`transmittanceTrackConverted`): the engine already
   bakes the paper response and the Studio live never routes through this
   pass (a second modulation = the dense-pigment speckle).
6. **Fond** — with a paper fond instruction the flattened raster is
   MULTIPLIED over the document paper (`globalCompositeOperation =
   'multiply'`, once). With no fond, no background clip and a transparent
   fallback, an opaque raster is pure transmittance → `record.transmittance`
   (multiply over the layers beneath — never source-over opaque white).
7. **One record, three consumers** — `EfxPaintFlattenedFrameRecord` (raster
   canvas + `transmittance` + `missing` + `encodeBytes`) is the single seam
   for the program monitor (`PhysicsPaintProgramMonitor`), the preview
   (`previewRenderer`) and export (`exportRenderer`).

## Why the editor matches the Studio

The Studio's tracks group multiplies (CSS `mix-blend-mode: multiply`) over
its fond layer once; the live mode-4 canvas is premultiplied pigment
(`o = (lit − min, 1 − min)`). Multiply over the paper gives `paper × lit` —
exactly the editor's `paper × transmittance`. A frame with a photo placement
needs NO editor logic: the committed raster already contains the photo (the
bake stamps it under the sheet) — the editor just displays the transmittance.

**UAT round-1 pre-compensation (quick 261222-fhh UAT round 1).** The Studio's
DOM fond IS the engine's own paperSheet at texture coefficient 1 (the DOM
fond, onion and flatten paint on the document paper seed). The surface
display modes 4 / 2 return BEFORE the paper section, so the surface display
pre-compensates its transmittance against the aligned DOM multiply fond:
`uPaperFond` (surface-only uniform) + `fondComp` (`lit = min(targetSrb /
max(fondSrb, 1e-4), 1)`, on when `uPaperFond > 0.5`), with `neutralGate`
`&& uPaperFond < 0.5`; `paperFondAligned` / `setPaperFondAligned` /
`getPaperFondAligned` on the Engine and the `engineAdapter` `paperFondAligned`
option (created engines only). Flag off = shipped output byte-identical; the
editor's multiply path is unchanged (probe row 8 records `corrScreenPaperLuma`).

## Gates

- `pnpm --dir app exec vitest run src/efx-paint/compositor src/lib/rasterAlpha.test.ts src/lib/paperPass.test.ts src/stores/physicPaintStore.test.ts src/stores/physicPaintStore.paper.test.ts`
- `pnpm --dir app exec tsc --noEmit`
- a live UAT row naming the surface (program monitor vs Studio live)
