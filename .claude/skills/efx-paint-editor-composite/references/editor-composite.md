# Cache → editor — seams, formulas, consumers

Reference for `Skill("efx-paint-editor-composite")` (part of the
`efx-studio-paint` family).

## Seams and files

| Concern | File |
| --- | --- |
| Flattened-frame resolution (memoized) | `app/src/stores/physicPaintStore.ts` — `getFlattenedFrame`, `getFlattenedFrameExcluding`, `getFlattenedFrameSlice`, `_resolveFlattenedFrame`, `deriveEfxPaintFlattenedCacheKey` |
| Track compositor (blend modes, transforms, opacity) | `app/src/efx-paint/compositor/efxPaintCompositor.ts` (`compositeFrame`, `blendModeToCompositeOp`) |
| Conversion predicate | `app/src/efx-paint/compositor/efxPaintPigmentAlpha.ts` (`shouldConvertTransmittanceTracks`) |
| Transmittance → pigment alpha | `app/src/lib/rasterAlpha.ts` (`isFullyOpaqueRaster`, `transmittanceToAlpha`, `transmittanceRectToPigmentAlpha`, `transmittanceSourceToPigmentAlpha` — WeakMap-memoized by source identity) |
| Paper pass (post-bake tooth) | `app/src/lib/paperPass.ts` (`shouldApplyPaperPass`, `getPaperPassTile`, `applyPaperPass`) |
| Fond / paper fond draw | `physicPaintStore.ts` (`_resolveFondSource`, `getProjectPaperCanvas`, `drawMissingRotoBackground`) |
| Consumers of the one record | `app/src/components/physic-paint/view/PhysicsPaintProgramMonitor.tsx`, `app/src/lib/previewRenderer.ts`, `app/src/lib/exportRenderer.ts` |
| Studio side (why it matches) | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (mode-4 live canvas, `setPaperFondAligned` in `applyLiveConfig`), `physicsPaintStudio.css` (`.physics-paint-tracks-group { mix-blend-mode: multiply }` once over `.physics-paint-fond-layer`), `PhysicsPaintStudio.tsx` (`getAquarellePaperFondAligned`) → `PhysicsPaintCanvasMount` → `AquarelleCanvasLayer`, `physicsPaintRotoPlayScriptController.ts` (`paperFondAligned` on the bakes); UAT round-1 pre-compensation: `uPaperFond` + `fondComp` (shaders.ts), `paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned` (Engine.ts), `engineAdapter` `paperFondAligned` option — the surface display pre-compensates against the aligned DOM multiply fond; DOM fond, onion and flatten on the document paper seed |

## The formulas

Stored key payload (the cache):

    opaque transmittance      t (white = no pigment), every pixel alpha 255   [mode 2: vec4(lit, 1)]

Pigment alpha (display law, everywhere):

    alpha  = 1 − min(t)
    colour = (t − min(t)) / alpha          (straight alpha, re-premultiplied by the consumer)

`shouldConvertTransmittanceTracks({ contentTrackCount, backgroundContentAtFrame, hasFond })`:

    contentTrackCount > 1          → convert   (inter-track source-over needs real alpha)
    backgroundContentAtFrame       → convert   (a background sits beneath the paint)
    !hasFond                       → convert   (no fond multiply downstream)

The conversion is per-composite and memoized; engine-1 frames with real alpha
are left untouched (the opaque probe fails).

`shouldApplyPaperPass` — OFF when `transmittanceSheet` (pre-fond fully-opaque
probe `isFullyOpaqueRaster`) or `transmittanceTrackConverted` (explicit
signal, because the converted raster is no longer opaque): the engine already
bakes its paper response and the Studio live never routes through this pass.

Fond: the flattened raster is MULTIPLIED over the document paper
(`globalCompositeOperation = 'multiply'` once). No fond + transparent
fallback + opaque raster → `record.transmittance = true` (multiply over the
layers beneath, never source-over opaque white).

## The record

`EfxPaintFlattenedFrameRecord` (frozen): `layerId`, `frame` (content frame),
`cacheKey`, `raster` (HTMLCanvasElement), `transmittance`, `renderedFrame`
(bytes/width/height), `encodeBytes()` (memoized WebP promise), `missing`.
Memoized per `deriveEfxPaintFlattenedCacheKey` (content revisions, motion
revisions, background clips, fond/paper/light terms, exclude set, solo,
frame).

## Parity with the Studio (by construction)

Studio live mode-4 fragment output is premultiplied pigment:

    o = (lit − min(lit),  1 − min(lit))

The Studio tracks group is CSS `mix-blend-mode: multiply` over the fond
layer once → `paper × lit` (since `premult + (1 − alpha)·paper = lit` over
the paper, with multiply-group semantics). The editor multiplies the stored
transmittance (`lit` at export, mode 2) over the paper → `paper × lit`. Same
pixels by construction; any live-vs-editor difference comes from the WRITE
side (what was committed), not from this path — fix it in
`Skill("efx-paint-parity-cache")` / `Skill("efx-paint-photo-placement")`.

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

## Tests

- `app/src/efx-paint/compositor/*.test.ts` — compositor matrix, cache, rail
  motion, pigment-alpha predicate, hide/solo, reveal leak contract.
- `app/src/lib/rasterAlpha.test.ts` — transmittance↔pigment conversions.
- `app/src/lib/paperPass*.test.ts` — tooth law, frame guard, transmittance
  gate.
- `app/src/stores/physicPaintStore.test.ts`,
  `physicPaintStore.paper.test.ts` — flattened frame resolution, paper/fond.
