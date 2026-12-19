# Auto-color & photo reference — details, math, history

Reference for `Skill("efx-paint-auto-color")`.

## The photo sampler (`view/aquarellePhotoPick.ts`)

`createPhotoPickSampler(layerId, frame, projectWidth, projectHeight, { includeHiddenReference? })`
returns `(u, v) => hex | null` in normalized sheet space (u/v over the sheet).

Placement math (`photoPixelAt(placement, u, v)`): the draw is
translate(center) → rotate(rotationDeg) → scale(scaleX, scaleY); the inverse
is un-translate → rotate(−θ) → divide by scale. `widthU`/`heightV` are the
base (unscaled) extents in u/v; a point outside the rect returns null.
`placementFromTransform(transform, imageWidth, imageHeight, projectWidth,
projectHeight)` builds the placement from an `AquarellePhotoEvent.transform`.

**67-UAT-2 law change.** A PAINTED photo placement is canvas content, not a
source: the Photo source reads the visible composite (the painted image —
grade + decal fold + blend + opacity) and the caller passes NO photo sampler
when `getColourReferencePhotoEvent(currentFrame) !== null`. The sampler now
answers only for the document Photo Reference (the ghost) and the Background
clip:

- The document Photo Reference (`getReferenceSourceFrameVerdict(layerId,
  frame)`; `includeHiddenReference` lets a `visibleInStudio: false` reference
  sample — UAT 2026-12-17) — source pixel at full strength through
  `photoPixelAt`, with the track's colour grade applied
  (`readImagePixelHex(..., { hue, saturation, contrast, exposure })` from
  `document.photoReference`, absent = neutral 0). Transparent pixel
  (`alpha < PICK_MIN_ALPHA = 8`) → null.
- The visible Background clip — no grade.
- The 1×1 picker's `photoSampler` (visible-only, no `includeHiddenReference`)
  shares this sampler; after Paint the reference is hidden so the picker
  falls through to the composite (the painted image).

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
  photo object — UAT round 2); no placements → null. 67-UAT-2: non-null means
  a PAINTED placement owns the Photo source → the visible composite answers;
  null (the "Document photo" row) leaves the document source chain.
- `listPhotoObjectRows(playFrame)` feeds the modal's collapsible list and the
  strokes list row.

## The press seam (PhysicsPaintStudio)

`buildAquarellePickSource()` builds, per call:
`{ paintCanvas, beneathCanvas, photoSampler, photoSourceSampler }` —
`photoSourceSampler = getColourReferencePhotoEvent(currentFrame) === null ?
createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth,
projectCanvasHeight, { includeHiddenReference: true }) : null`.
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
- 2026-12-19 (67-UAT-2): the Photo source on a painted placement reads the
  visible composite (the painted image, decal fold included — #90572E
  vs #B1672F); the document source keeps its graded sample
  (`readImagePixelHex(..., grade)`); the `designatedPhoto` sampler option is
  gone.
