---
name: efx-paint-auto-color
description: EFX Studio Auto-color — press-time colour sampling for the brush (palette toggle, 2/4/16 px grid, Canvas vs Photo sample source, persisted prefs), the photo colour-reference law (a PAINTED photo placement is canvas content — the Photo source reads the visible composite, the painted image with grade + decal fold + blend + opacity; the document Photo Reference sampler createPhotoPickSampler, photoPixelAt, source-image pixels × the track colour grade, transparent photo pixel = no photo pixel), the per-key photo designation chain (aquarellePhotoDesignation map, DOCUMENT_PHOTO_DESIGNATION sentinel 0, first placement default), and the pick/pipette seam. Keywords: auto-color, auto color, autocolor, sample color at press, grid sample, 2 4 16 px, sampleAquarelleStackColorGrid, aquarelleAutoColorEnabled, aquarelleAutoColorGridPx, aquarelleAutoColorSource, canvas source, photo source, painted placement composite, painted image colour, createPhotoPickSampler, photoPicker, photoSampler, designated photo, colour reference, getColourReferencePhotoEvent, colour grade, hue, saturation, contrast, exposure, aquarellePhotoPick, aquarellePhotoDesignation, pick, pipette, eyedropper, live pigment, continuous re-sample, re-sample, autoColorResamplePx, autoColorResampleDue, colorStops, pushAquarelleColorStop, registerAquarelleColorStopSink, pendingSampleCount, resolveStrokeColorFeed, pigStep, uPigmentStep, bristleCarrierCoeffs, bristle carrier step, pigment step. Load before touching auto-color sampling, the photo colour reference, the pick sampler, continuous re-sample, or colorStops.
---

# EFX Studio — Auto-color and the photo colour reference

Part of the `efx-studio-paint` family (load the router for the one dab law).
Reference: `references/auto-color.md` (seams, files, the linear algebra of
`photoPixelAt`, UAT history). Photo placements themselves:
`Skill("efx-paint-photo-placement")`; the painted decal look the composite
carries: `Skill("efx-paint-decal-relief")`.

## Auto-color (quick 261217-lze, UAT approved 2026-12-17)

One brush parameter that samples the colour under the pointer **at press**
and paints the whole stroke in it. Continuous re-sample is opt-in (quick
261227-ikj, below): Re-sample 0 is the press-only law, byte-identical.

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
- **Source 'photo'** — two laws (67-UAT-2):
  - **A PAINTED photo placement is canvas content.** Its colour is the baked
    decal (colour grade + the decal relief fold + blend + opacity), so the
    Photo source reads the **visible composite** — the same law as the 1×1
    picker. `buildAquarellePickSource` passes NO photo sampler when
    `getColourReferencePhotoEvent(currentFrame) !== null`; the grid sampler
    falls through to the composite everywhere. (It used to sample the
    pre-bake source — it missed the decal fold and read ~#90572E where the
    painted image reads #B1672F.)
  - **The document Photo Reference (the ghost)** — `createPhotoPickSampler`
    reads the SOURCE IMAGE pixel through the placement transform
    (`photoPixelAt`) at full strength, with the track's colour grade applied
    (`readImagePixelHex(..., grade)`): Hue / Saturation / Contrast / Exposure,
    the same grade the ghost preview draws. Outside the rect or on a
    transparent pixel (alpha < `PICK_MIN_ALPHA`) → null. The Background clip
    has no grade.
- **The colour-reference chain** (`getColourReferencePhotoEvent(playFrame)`,
  `view/aquarellePhotoDesignation.ts`):
  1. an explicit per-key designation (`aquarellePhotoDesignation`:
     keyId → photoId) wins;
  2. `DOCUMENT_PHOTO_DESIGNATION = 0` means the DOCUMENT Photo Reference was
     chosen explicitly → the document source (graded) answers;
  3. no designation → the frame's FIRST photo placement (the painted image
     on the canvas);
  4. no placement → null → the document Photo Reference chain, then the
     visible Background (in the sampler).
- **Fail closed**: the document sampler returns no colour outside its rect or
  on a transparent pixel — the current colour stays; never fall through to
  another placement's pixels.
- **Deps law** (2026-12-18 UAT): the pick-source closure depends on
  `[currentFrame, projectCanvasWidth, projectCanvasHeight]` — without the
  project size the sampler clamped with 1000×650 defaults and picks shifted
  off the photo.
- The photo reference decode is warmed at Studio boot so the first Photo
  press after reopen samples.

## Continuous re-sample (quick 261227-ikj)

An opt-in extension of the press-only law: while the pen is down, Auto-color
re-samples the colour every N CSS px the pointer travels and the stroke
changes colour in segments.

- **Persisted pref** `autoColorResamplePx` (CSS px; 0 = OFF = the press-only
  law, byte-identical; band 0..200) in `lib/paintPreferences.ts`, hydrated and
  persisted by `view/aquarelleAutoColor.ts` (`aquarelleAutoColorResamplePx`,
  `setAquarelleAutoColorResamplePx`, `autoColorResampleDue`). UI: the
  Re-sample row in the Auto-color mini dropdown
  (`view/PhysicsPaintAutoColorButton.tsx`).
- **Pointermove capture seam** (`view/PhysicsPaintStudioView.tsx`
  `onPointerMoveCapture` → `onAutoColorMoveSample`): a sibling of
  `onAutoColorSample`, runs BEFORE the engine's pointermove, with the same
  guards (Auto-color ON, Re-sample > 0, primary button, not Select mode, not
  playing, not lift / pen-eraser, not vector pen, stroke in flight).
  Distance-gated: `autoColorResampleDue(anchor, point, resamplePx)` — fires
  every N CSS px from the last anchor; the anchor re-sets before sampling so
  a null sample keeps the colour and still re-anchors.
- **Press-frozen pick source**: the pick source is built ONCE at press and
  held frozen for the stroke (the paint canvas snapshot is the pre-stroke
  sheet) — the stroke never samples its own paint; DOM layers (beneath /
  cached base / ghost / photo sampler) composite live.
- **Successful re-sample** keeps the ENGINE side synchronous —
  `pushAquarelleLivePigment` (the live pigment sink → `engine.setPigment`) +
  `pushAquarelleColorStop` (sink registered by `registerAquarelleColorStopSink`,
  index from `engine.pendingSampleCount()`; same-index re-sample replaces the
  stop) — while the palette/state write (`handleActiveColorChanged` +
  `paintStore.setForeground`) is DEFERRED to stroke end via
  `autoColorPendingColorRef` (UAT round 1: one Studio re-render per stroke,
  not one per re-sample — SPEC risk 6, palette colour thrash). The recorded
  stroke carries optional `colorStops` only when re-sampled (absent stays
  absent).
- **Bristle carrier step law** (`uPigmentStep`, UAT round 1): the Medium
  (bristle) deposit is the reservoir's carried paint, seeded by `beginBristles`
  at stroke start and refilled from `uPigment` only at the `refill` rate — the
  shipped Medium record's **Refill 0** never refills, so a mid-stroke
  `setPigment` / per-sample pigment swap never reached the deposit. `carrierPass`
  now compares `this.pigment.coeffs` by VALUE against `bristleCarrierCoeffs`
  (seeded in `beginBristles`); a change binds `uPigmentStep = 1` for that pass
  and the carrier shader recharges `carried = pigment + level * state.w` (the
  load is untouched; Blend strokes never step).
- **Replay / bake**: `resolveStrokeColorFeed` feeds per-sample pigments
  through the adapter's per-sample pigment channel; the `pigStep` hold-step
  law (`advanceSample`: `pigFrom = pigTo = stop pigment` at a stop sample)
  keeps the colour a step, so live = committed.
- **Probe**: the `color-stops` medium-engine scene
  (`packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json`,
  run with `refill: 0` — the Medium record) proves segment colour, replay
  replayability and live-swap digest parity. The validation boundaries:
  payload `codec.ts`, Roto `physicsPaintRotoScriptSchema.ts`, AQTL v14
  (`scriptTimelineCodec.ts`).

## Seams

| Concern | File |
| --- | --- |
| Auto-color state + persistence | `view/aquarelleAutoColor.ts`, `lib/paintPreferences.ts` |
| Grid sampler + stack sampling | `view/aquarelleColorPicker.ts` (`sampleAquarelleStackColorGrid`), `PhysicsPaintStudio.tsx` (`handleAquarelleAutoColorSample`) |
| Photo sampler | `view/aquarellePhotoPick.ts` (`createPhotoPickSampler`, `photoPixelAt`, `readImagePixelHex`, `rgbaToHex`, `PICK_MIN_ALPHA`) + `roto/physicsPaintReferenceColorGrade.ts` (`applyReferenceColorGrade`) |
| Designation | `view/aquarellePhotoDesignation.ts` (`getColourReferencePhotoEvent`) |
| Palette UI | `RightPanelColorTab` (toggle, grid row, Canvas/Photo source), `PhysicsPaintAutoColorButton.tsx` (Re-sample row) |
| Continuous re-sample | `view/aquarelleAutoColor.ts` (`aquarelleAutoColorResamplePx`, `autoColorResampleDue`), `PhysicsPaintStudio.tsx` (`handleAquarelleAutoColorMoveSample`), `view/PhysicsPaintStudioView.tsx` (`onPointerMoveCapture`), `view/aquarelleRecordState.ts` (`registerAquarelleColorStopSink`, `pushAquarelleColorStop`), `engine/AquarelleCanvasLayer.tsx` (`pendingSampleCount`, `colorStops` recording) |
| `colorStops` payload + replay | `packages/efx-watercolor/src/payload/codec.ts`, `toStudioStroke.ts`, `adapter/engineAdapter.ts` (`resolveStrokeColorFeed`, `pigStep`), Roto `physicsPaintRotoScriptSchema.ts`, AQTL v14 `performance/scriptTimelineCodec.ts` |
| `color-stops` probe | `packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json` (rows `segmentColour`, `replayDigest`, `liveVsReplay`) |
| Tests | `aquarelleAutoColor.test.ts`, `aquarellePhotoPick.test.ts` (document reference sampling + grade), `aquarellePhotoDesignation.test.ts`, `aquarelleColorPicker.test.ts`, `PhysicsPaintStudio.test.ts` (pick-deps + painted-placement composite pin), `aquarelleRecordState.colorStopsRecord.test.ts`, `scriptTimelineCodec.colorStops.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `packages/efx-watercolor/src/payload/colorStops.test.ts`, `engineAdapter.test.ts` |
