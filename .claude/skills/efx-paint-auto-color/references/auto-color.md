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

## Continuous re-sample (quick 261227-ikj)

While the pen is down, Auto-color re-samples the colour every N CSS px the
pointer travels and the stroke changes colour in segments (UAT round 1 fixed
the bristle carrier step law; see `uPigmentStep` below).

- **Prefs** (`lib/paintPreferences.ts`): `AUTO_COLOR_RESAMPLE_PX_DEFAULT = 0`
  (off = the press-only law, byte-identical), `AUTO_COLOR_RESAMPLE_PX_MAX =
  200`, `AUTO_COLOR_RESAMPLE_PX_KEY = 'autoColorResamplePx'`,
  `normalizeAutoColorResamplePx` (finite number → round clamp 0..200; bad →
  default 0). `AutoColorPreferences.resamplePx` is loaded by
  `loadAutoColorPreferences` and written by `saveAutoColorPreferences` (the
  load/save pair).
- **State** (`view/aquarelleAutoColor.ts`): `aquarelleAutoColorResamplePx`
  signal (default 0); `setAquarelleAutoColorResamplePx(next)` normalizes then
  compare-then-writes; `autoColorResampleDue(anchor, point, resamplePx)` =
  `resamplePx > 0 && anchor !== null && Math.hypot(point.x - anchor.x, point.y - anchor.y) >= resamplePx`.
  Hydration sets the signal from `prefs.resamplePx`; persistence reads it.
- **Capture seams** (`view/PhysicsPaintStudioView.tsx`): `onPointerDownCapture`
  calls `props.onAutoColorSample?.(event, stack)`; `onPointerMoveCapture`
  calls `props.onAutoColorMoveSample?.(event, stack)`; `onPointerUpCapture`
  and `onPointerCancelCapture` call `props.onAutoColorStrokeEnd?.()`. The move
  seam is a sibling of the press seam and runs BEFORE the engine's
  pointermove; it never preventDefaults, stops propagation, captures the
  pointer, or writes colour state on a null sample.
- **Studio move handler** (`PhysicsPaintStudio.tsx`
  `handleAquarelleAutoColorMoveSample`): same guard set as the press handler
  (Auto-color ON, Re-sample > 0, primary button, not Select mode, not
  playing, not lift / pen-eraser, not vector pen, stroke in flight via the
  anchor ref); `autoColorResampleDue` gates the re-sample; the anchor re-sets
  BEFORE sampling (a null sample keeps the colour and still re-anchors);
  sampling reuses the optional photo path (`frozen.photoSourceSampler`, photo
  wins where the photo has a pixel, canvas law elsewhere). On a non-null hex:
  `pushAquarelleLivePigment(hex)` + `pushAquarelleColorStop(hex)` stay
  synchronous (the ENGINE pigment swaps before the engine stamps that sample),
  while the palette/state write is deferred — `autoColorPendingColorRef`
  holds the last hex and `handleAquarelleAutoColorStrokeEnd` applies
  `handleActiveColorChanged(pending)` + `paintStore.setForeground(pending)`
  ONCE at stroke end (a state write per re-sample re-renders the whole
  Studio mid-stroke — SPEC risk 6, palette colour thrash). During a stroke
  the layer's per-frame palette re-apply is gated (`if (!painting)`) so a
  lagging `colorRef` can never clobber the re-sampled pigment.
- **Frozen pick source** (the stroke never samples its own paint): at press
  `handleAquarelleAutoColorSample` builds `buildAquarellePickSource()` ONCE
  and freezes it in `autoColorFrozenRef` (only when `resamplePx > 0`), with
  `autoColorAnchorRef = { x: event.clientX, y: event.clientY }`. The frozen
  `paintCanvas` snapshot is the pre-stroke sheet; DOM layers (beneath / cached
  base / ghost / photo sampler) composite live. `handleAquarelleAutoColorStrokeEnd`
  (view pointerup / pointercancel) clears both refs — one sheet snapshot per
  stroke.
- **Stop sink** (`view/aquarelleRecordState.ts`): `registerAquarelleColorStopSink(sink)`
  (last-registration-wins, same idiom as the live pigment sink) and
  `pushAquarelleColorStop(hex)`. `engine/AquarelleCanvasLayer.tsx` registers
  the sink: stop index = `Math.max(0, (samples?.length ?? 0) - pending)` with
  `pending = engine.pendingSampleCount()` (drained sample count at the
  re-sample); a same-colour re-sample (case-insensitive) is skipped, a
  same-index re-sample replaces the previous stop. The recorded stroke carries
  `colorStops: [{ i, color }]` only when there is at least one stop (absent
  stays absent).
- **`colorStops` validation at the three boundaries** (fail-closed: non-empty
  array, safe integer `i >= 0`, `color` `/^#[0-9a-fA-F]{6}$/`, strictly
  ascending `i`; absent stays valid):
  - payload `codec.ts` (`isValidColorStops`, `engine.colorStops`),
  - Roto `physicsPaintRotoScriptSchema.ts` (`isValidColorStops`,
    `engine.colorStops`),
  - AQTL v14 (`performance/scriptTimelineCodec.ts`): the engine block appends
    a per-stroke `colorStops` presence byte after `solidPressureSize` and
    before `pointCount` (presence 0 costs one byte and invents no key;
    presence 1 = u16 count + per stop u32 i, u8 r, u8 g, u8 b). The decoder
    reads v3..v14 (a v13 body still decodes and upgrades on re-encode) and
    refuses a presence not 0/1, a zero count, a table that runs past the body
    (`invalid-count`) and non-ascending `i`.
- **Per-sample pigment replay** (`resolveStrokeColorFeed`,
  `adapter/engineAdapter.ts`): pure, derived once per active stroke. With
  `colorStops` and no vector anchors it returns a per-sample `Pigment[]`
  (sample `i` takes the latest stop with `stop.i <= i`, else the base colour)
  plus `step = true`. The adapter passes `pigmentStep` as the 12th argument of
  `scriptBegin` / `scriptMove`, and the engine's `advanceSample` applies the
  **`pigStep` hold-step law**: `if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; } else { s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null; }`
  — a colorStops segment holds a constant pigment per sample (no 261111-wd6
  ramp), so live = committed. A vector-anchor stroke or no stops keeps the
  old path (`step: false`).
- **Bristle carrier step law** (UAT round 1, `uPigmentStep` / `bristleCarrierCoeffs`):
  the Medium (bristle) brush does not read the palette pigment per dab — its
  deposit is the reservoir's carried paint, seeded by `beginBristles` at
  stroke start and only refilled from `uPigment` at the `refill` rate. The
  shipped Medium record has **Refill 0**, so a mid-stroke `setPigment` (or
  the replay's per-sample pigment swap) never reached the deposit. Fix:
  `carrierPass` compares `this.pigment.coeffs` by VALUE against
  `bristleCarrierCoeffs` (the pigment the reservoir was last charged with,
  seeded by `beginBristles`); a change binds `uPigmentStep = 1` for that pass
  and the carrier shader then recharges `carriedA/B = uPigmentA/B + uLevelA/B
  * level` (`carriedAlpha = 1.0`; the per-bristle value jitter and the load
  are kept). Blend strokes (`dabBlend`) never step. The probe scene
  `color-stops` runs with `refill: 0` (the Medium record) so it exercises
  exactly this law.
- **Probe scene** `color-stops` (`packages/efx-watercolor/probe/medium-engine/`,
  baseline `baselines/color-stops.json`): rows `segmentColour` (left red
  dominant, right blue dominant, far blank zero), `replayDigest` (two equal
  replays; a no-stops control differs), `liveVsReplay` (scripted live pigment
  swap arm digest-equal to the replay and the right rect blue-dominant).

## Persistence (`lib/paintPreferences.ts`)

`autoColorEnabled`, `autoColorGridPx`, `autoColorSource`, `autoColorResamplePx`
(band 0..200, default 0);
`AUTO_COLOR_GRID_PX_VALUES = [2, 4, 16]`,
`AUTO_COLOR_SOURCE_VALUES = ['canvas', 'photo']`, `normalizeAutoColorGridPx`,
`normalizeAutoColorSource`, `normalizeAutoColorResamplePx`,
`loadAutoColorPreferences`, `saveAutoColorPreferences` (serialized saves).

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
- 2026-12-27 (quick 261227-ikj): continuous re-sample shipped (Re-sample row
  0..200 px, default 0 = press-only law, colorStops v14 payload + replay);
  live UAT PENDING.
- 2026-12-27 (quick 261227-ikj, UAT round 1): the bristle carrier step law
  (`uPigmentStep`) fixed the Medium brush not changing colour mid-stroke
  (Medium Refill 0 never refills — the probe scene now runs with `refill: 0`);
  the palette/state write is deferred to stroke end (palette colour thrash),
  and the layer's per-frame palette re-apply is gated while a stroke is in
  flight.
