# Auto-color & photo reference — details, math, history

Reference for `Skill("efx-paint-auto-color")`.

## The photo sampler (`view/aquarellePhotoPick.ts`)

`createPhotoPickSampler(layerId, frame, projectWidth, projectHeight, { includeHiddenReference?, designatedPhoto? })`
returns `(u, v) => hex | null` in normalized sheet space (u/v over the sheet).

Placement math (`photoPixelAt(placement, u, v)`): the draw is
translate(center) → rotate(rotationDeg) → scale(scaleX, scaleY); the inverse
is un-translate → rotate(−θ) → divide by scale. `widthU`/`heightV` are the
base (unscaled) extents in u/v; a point outside the rect returns null.
`placementFromTransform(transform, imageWidth, imageHeight, projectWidth,
projectHeight)` builds the placement from an `AquarellePhotoEvent.transform`.

- A designated placement (`designatedPhoto` — usually
  `getColourReferencePhotoEvent(frame)`) IS the source: outside its rect or on
  a transparent pixel (`alpha < PICK_MIN_ALPHA = 8`) → null (fail closed,
  never another placement's pixels).
- No designated placement → the document Photo Reference
  (`getReferenceSourceFrameVerdict(layerId, frame)`; `includeHiddenReference`
  lets a `visibleInStudio: false` reference sample — UAT 2026-12-17), then
  the visible Background clip.
- The sample is the SOURCE IMAGE pixel at full strength (`rgbaToHex`), never
  the composited canvas (that returned "transparency mixed with paint",
  261030-cnq).

## Designation (`view/aquarellePhotoDesignation.ts`)

- `aquarellePhotoDesignation` signal: `ReadonlyMap<keyId, photoId>` (in-memory,
  session-only).
- `designateAquarellePhoto(keyId, photoId | null)`, `clearAquarellePhotoDesignation(photoId)`,
  `getDesignatedAquarellePhotoEvent(playFrame)`,
  `isDocumentPhotoDesignated(playFrame)`.
- `DOCUMENT_PHOTO_DESIGNATION = 0` — the modal's "Document photo" row
  designates the DOCUMENT Photo Reference explicitly (real photoIds start at
  1).
- `getColourReferencePhotoEvent(playFrame)`: explicit designation →
  designated event; document sentinel → null (document chain); otherwise the
  frame's FIRST placement (so a session reload keeps sampling the visible
  photo object — UAT round 2); no placements → null.
- `listPhotoObjectRows(playFrame)` feeds the modal's collapsible list and the
  strokes list row.

## The press seam (PhysicsPaintStudio)

`buildAquarellePickSource()` builds, per call:
`{ paintCanvas, beneathCanvas, photoSampler, photoSourceSampler }` —
`photoSourceSampler = createPhotoPickSampler(layerId, currentFrame,
projectCanvasWidth, projectCanvasHeight, { includeHiddenReference: true,
designatedPhoto: getColourReferencePhotoEvent(currentFrame) })`.
Its `useCallback` deps are
`[currentFrame, projectCanvasWidth, projectCanvasHeight]`.

- `handleAquarelleColorPick(event, stack)` — the pipette (Alt / `I` latch):
  samples the visible stack (`sampleAquarelleStackColor`), writes both colour
  surfaces; returns true whenever it owns the press.
- `handleAquarelleAutoColorSample(event, stack)` — auto-color: OFF first,
  ignores non-left button, Select mode, playback, lift/pen-eraser and vector
  pen sessions; `sampleAquarelleStackColorGrid({ stack, clientX, clientY,
  gridPx, source, paintCanvas, beneathCanvas, photoSampler })`; then active
  colour + foreground + live pigment.

## Persistence (`lib/paintPreferences.ts`)

`autoColorEnabled`, `autoColorGridPx`, `autoColorSource`;
`AUTO_COLOR_GRID_PX_VALUES = [2, 4, 16]`,
`AUTO_COLOR_SOURCE_VALUES = ['canvas', 'photo']`, `normalizeAutoColorGridPx`,
`normalizeAutoColorSource`, `loadAutoColorPreferences`,
`saveAutoColorPreferences` (serialized saves).

## UAT history

- 2026-12-17 (quick 261217-lze, APPROVED): feature shipped; follow-ups fixed
  the same day — Photo source reads a hidden Photo Reference, transparent
  photo pixel = no photo pixel, warm the reference decode at Studio boot.
- 2026-12-18: pick-source deps gained the project size (picks shifted with
  the 1000×650 defaults); "Document photo" row = `DOCUMENT_PHOTO_DESIGNATION`
  sentinel; no designation → the frame's first placement.
