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

**67-UAT-2 law change (amended by the 261227-ikj UAT round 2 on the PICK PATH
ONLY).** 67-UAT-2: a PAINTED photo placement is canvas content, not a source —
the Photo source reads the visible composite (the painted image — grade +
decal fold + blend + opacity). UAT round 2: the bake stores the photo in the
sheet's transmittance where **white = no pigment**, so a placement's whites
are alpha 0 in the sheet and the composite fell through to the paper fond (the
artist picked the canvas colour on a white fur). Now:

- `createPlacementPickSampler(events, projectWidth, projectHeight)` — the
  painted placement's graded SOURCE pixel (the createPhotoPickSampler law)
  through `photoPixelAt(placementFromPhotoEvent(event, image.width,
  image.height, projectWidth, projectHeight))`; `placementFromPhotoEvent`
  measures the transform against `event.projectWidth` (the bake's zoom is
  invariant in normalized u/v; the height follows the current project
  aspect). `events` are the frame's placements in script order; the first
  placement with a pixel answers; a transparent pixel (alpha <
  `PICK_MIN_ALPHA`) or a point outside the rect → null. The placement's own
  colour grade (`event.hue/saturation/contrast/exposure`) is applied.
- The **1×1 picker** and the **Auto-color canvas source** pass it as
  `placementSampler`: where the SHEET (cached base + live paint + ghost)
  composite alpha < `PICK_MIN_ALPHA`, the placement source answers instead of
  the beneath composite; paint on top still wins.
- The **Auto-color Photo source** passes the colour-reference placement's
  sampler as `photoSampler` (`createPlacementPickSampler([referenceEvent], …)`)
  → the placement source wins where the placement has a pixel; elsewhere the
  visible composite answers (the canvas law). No placement as the colour
  reference (the "Document photo" row) keeps the document chain below.
- The document Photo Reference (`getReferenceSourceFrameVerdict(layerId,
  frame)`; `includeHiddenReference` lets a `visibleInStudio: false` reference
  sample — UAT 2026-12-17) — source pixel at full strength through
  `photoPixelAt`, with the track's colour grade applied
  (`readImagePixelHex(..., { hue, saturation, contrast, exposure })` from
  `document.photoReference`, absent = neutral 0). Transparent pixel
  (`alpha < PICK_MIN_ALPHA = 8`) → null.
- The visible Background clip — no grade.
- The 1×1 picker's `photoSampler` (visible-only, no `includeHiddenReference`)
  shares the document sampler.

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
  photo object — UAT round 2); no placements → null. Non-null → the
  colour-reference placement's SOURCE sampler answers the Photo source
  (261227-ikj UAT round 2; before the amendment the visible composite
  answered — 67-UAT-2); null (the "Document photo" row) leaves the document
  source chain.
- `listPhotoObjectRows(playFrame)` feeds the modal's collapsible list and the
  strokes list row.

## The press seam (PhysicsPaintStudio)

`buildAquarellePickSource()` builds, per call:
`{ paintCanvas, beneathCanvas, photoSampler, photoSourceSampler, placementSampler }` —
`photoSourceSampler = referenceEvent === null ?
createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth,
projectCanvasHeight, { includeHiddenReference: true }) :
createPlacementPickSampler([referenceEvent], projectCanvasWidth, projectCanvasHeight)`
where `referenceEvent = getColourReferencePhotoEvent(currentFrame)`, and
`placementSampler = createPlacementPickSampler(getAquarellePhotoEventsForFrame(currentFrame),
projectCanvasWidth, projectCanvasHeight)`.
Its `useCallback` deps are
`[currentFrame, projectCanvasWidth, projectCanvasHeight]`.

- `handleAquarelleColorPick(event, stack)` — the pipette (Alt / `I` latch):
  samples the visible stack (`sampleAquarelleStackColor`, passing
  `placementSampler` too), writes both colour surfaces; returns true whenever
  it owns the press.
- `handleAquarelleAutoColorSample(event, stack)` — auto-color: OFF first,
  ignores non-left button, Select mode, playback, lift/pen-eraser and vector
  pen sessions; `sampleAquarelleStackColorGrid({ stack, clientX, clientY,
  gridPx, source, paintCanvas, beneathCanvas, photoSampler, placementSampler })`;
  then active colour + foreground + live pigment.
- **Painted placement pick law** (UAT round 2, the 67-UAT-2 amendment on the
  pick path only): a painted placement's whites are transmittance white in
  the baked sheet (no pigment → alpha 0), so the composite fell through to the
  paper fond. `sampleAquarelleStackColor` / `sampleAquarelleStackColorGrid`
  now take an optional `placementSampler`: where the SHEET (cached base +
  live paint + ghost) has alpha < `PICK_MIN_ALPHA`, the placement's graded
  source pixel answers instead of the beneath composite (paint on top still
  wins). The Auto-color `photo` source gets the colour-reference placement's
  sampler as `photoSampler`, so it reads the placement source where the
  placement has a pixel. `createPlacementPickSampler(events, projectWidth,
  projectHeight)` tries the events in script order; `placementFromPhotoEvent`
  maps the event transform against `event.projectWidth` (the bake's zoom is
  invariant in normalized u/v; the matching height follows the current
  project aspect). Source transparency / outside the rect → no placement
  pixel.

## Continuous re-sample (quick 261227-ikj)

While the pen is down, Auto-color re-samples the colour every N CSS px the
pointer travels and the stroke changes colour — continuously (UAT round 2:
coalesced pointer events, per-sample live pigment, colour merge). UAT round 1
fixed the bristle carrier step law; see `uPigmentStep` below.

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
  `resamplePx > 0 && anchor !== null && Math.hypot(point.x - anchor.x, point.y - anchor.y) >= resamplePx`;
  `lerpAutoColorHex(from, to, u)` — RGB interpolation of two `#rrggbb`
  colours (u clamped 0..1, non-finite u = 0; lower-case output).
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
  anchor ref). **Coalesced events (UAT round 2)**: the seam reads
  `event.getCoalescedEvents?.() ?? []` (the engine's idiom — the browser
  coalesces pointermoves; the engine consumes every coalesced sample) and
  runs the batch loop for `k = 0..batch.length-1`: per coalesced sample,
  `autoColorResampleDue(anchor, point, resamplePx)` (anchor = last
  re-sample); on due → anchor = coalesced point, sample
  `sampleAquarelleStackColorGrid` at that point (with `placementSampler:
  frozen.placementSampler`), and the stop index carries the coalesced
  sample's index in the batch (`pushAquarelleColorStop(colour, k)` — the
  layer sink computes `samples.length + offset`, the pushed sample's own
  index).
  **Colour merge (UAT round 2)**: the sampled hex becomes the blend target
  `autoColorBlendRef = { from: current, to: hex }` (skipped when the hex
  equals the colour in effect; `from: null` adopts outright); the colour for
  this sample is `lerpAutoColorHex(from, to, hypot(point - anchor) /
  resamplePx)` — the blend length is the whole gap until the next re-sample
  (at the re-sample point u = 0 → still `from`; u reaches 1 at the next
  re-sample). **Dense stops (quick 270101-fsi)**: one colour per pointer
  sample — `setAquarelleLiveSampleColor(sample, colour)` (the WeakMap door)
  then `pushAquarelleColorStop(colour, k)` UNCONDITIONALLY on every processed
  sample (outside the colour-change guard), so the record is the per-sample
  colour series; the guard
  (`if (colour.toLowerCase() !== autoColorCurrentRef.current?.toLowerCase())`)
  keeps only the `autoColorCurrentRef` / `autoColorPendingColorRef` writes —
  no mid-stroke `pushAquarelleLivePigment` (the adopt branch drops it too;
  the press handler is the single live-pigment push, plus
  `setAquarelleLiveSampleColor(event, hex)` for the press sample). The
  palette/state write stays deferred —
  `handleAquarelleAutoColorStrokeEnd` applies `handleActiveColorChanged(
  pending)` + `paintStore.setForeground(pending)` ONCE at stroke end (a state
  write per re-sample re-renders the whole Studio mid-stroke — SPEC risk 6,
  palette colour thrash). During a stroke the layer's per-frame palette
  re-apply is gated (`if (!painting)`) so a lagging `colorRef` can never
  clobber the re-sampled pigment.
- **Per-sample live pigment (UAT round 2; quick 270101-fsi)**: `setAquarelleLiveSampleColor
  (event, hex)` / `getAquarelleLiveSampleColor(event)` (`aquarelleRecordState`)
  — a WeakMap keyed by the coalesced PointerEvent (the capture seam and the
  engine's pointermove loop iterate the same events). The layer's engine
  callback `onSamplePigment(event)` (`EngineCallbacks`; `Engine.pushSample`
  calls it and plants `pig` on the queued sample) returns
  `pigmentFromHex(hex)` or null. The press handler also calls
  `setAquarelleLiveSampleColor(event, hex)` beside the press
  `pushAquarelleLivePigment(hex)`, so the press sample carries pig = the
  press hex (the base): without it live sample 0 has pig null, sample 1's
  pigFrom is null, and the engine paints the flat base while replay ramps
  base → colour(1). The engine channel is `Sample.pig` → `advanceSample`
  (`s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null`) → `pigmentAt` — the same
  path live and scripted; live = committed byte-exact because the dense
  stops put every sample exactly on a stop. `advanceSample` runs the ONE
  261111-wd6 ramp for live and scripted samples alike (pigmentAt
  interpolates from → to across the segment) — so consecutive samples
  interpolate their colours and Re-sample 1 follows the pointer sample to
  sample. A sample without a pigment keeps the base `this.pigment` (press
  colour — the pre-ikj deposit, byte-identical). The hold-step `pigStep` /
  `pigmentStep` flag and the 12th/9th script args are RETIRED.
- **Frozen pick source** (the stroke never samples its own paint): at press
  `handleAquarelleAutoColorSample` builds `buildAquarellePickSource()` ONCE
  and freezes it in `autoColorFrozenRef` (only when `resamplePx > 0`), with
  `autoColorAnchorRef = { x: event.clientX, y: event.clientY }`, the blend
  reset and `autoColorCurrentRef = hex` (the press colour). The frozen
  `paintCanvas` snapshot is the pre-stroke sheet; DOM layers (beneath / cached
  base / ghost / photo sampler / placement sampler) composite live.
  `handleAquarelleAutoColorStrokeEnd` (view pointerup / pointercancel) clears
  the frozen source, anchor, blend and current refs — one sheet snapshot per
  stroke.
- **Stop sink** (`view/aquarelleRecordState.ts`): `registerAquarelleColorStopSink(sink)`
  (last-registration-wins, same idiom as the live pigment sink) and
  `pushAquarelleColorStop(hex, offset = 0)`. `engine/AquarelleCanvasLayer.tsx`
  registers the sink: stop index = `(samples?.length ?? 0) + offset` — the
  pushed sample's OWN index (the capture seam fires before the engine's own
  pointermove, so `samples.length` is the count already pushed — the engine
  queue suffix included — and the batch's `k`-th coalesced sample lands at
  `length + k`). UAT round 1 (2027-01-01): the Quick 10 `samples.length -
  pending` base (`pending = engine.pendingSampleCount()`) was wrong for dense
  stops — an undrained queue (a second pointermove dispatch inside one tick)
  rewound the base into the previous batch, stops went non-ascending and the
  capture guard refused the script save (`engine.colorStops`); the
  subtraction is gone. quick 270101-fsi: the sink records EVERY push (the
  same-colour skip is gone — dense stops); a same-index stop replaces the
  previous one. The recorded stroke carries `colorStops: [{ i, color }]` only
  when there is at least one stop (absent stays absent). With the merge the
  stops are the per-sample lerped colours (one per processed sample, ascending
  i).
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
- **Per-sample pigment replay — gradient law** (`resolveStrokeColorFeed`,
  `adapter/engineAdapter.ts`): pure, derived once per active stroke, returns
  `Pigment[] | null`. With `colorStops` and no vector anchors its branch is
  `sampleStopColors(stops, pts, base).map(pigmentFromHex)` (quick
  270101-fsi) — the arc-length linear sRGB gradient twin of
  `sampleVectorColors` in `vector/spine.ts`: station = sample ARC LENGTH
  (the `sampleVectorWidths` mapping), stop `i` maps to that sample's station
  clamped to [0, points.length - 1], the base colour precedes the first stop,
  the last stop colour is held, a malformed stop colour falls back to the
  base, empty stops return the base verbatim, empty points return []. The
  three guards stay: stops absent/empty → `resolveStrokeColors`; vector
  anchors defined and non-empty → `resolveStrokeColors`; null base → null.
  Dense stops (one per processed sample) put every sample exactly on a stop,
  so the feed pigment at index i equals the live colour(i) — the SAME list
  the live samples carried through `onSamplePigment`. The adapter passes each
  pigment through `scriptBegin`/`scriptMove`, and the engine's `advanceSample`
  ramps `pigFrom → pigTo` exactly as on the live path (no hold-step flag), so
  live = committed. A vector-anchor stroke or no stops keeps the 261111-wd6
  path (`resolveStrokeColors`).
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
  are kept). Blend strokes (`dabBlend`) never step. With the per-sample ramp
  the carrier steps to each ramped pigment — the Medium follows the blend.
  The probe scene `color-stops` runs with `refill: 0` (the Medium record) so
  it exercises exactly this law.
- **Probe scene** `color-stops` (`packages/efx-watercolor/probe/medium-engine/`,
  baseline `baselines/color-stops.json`): rows `segmentColour` (left red
  dominant, right blue dominant, far blank zero), `replayDigest` (two equal
  replays; a no-stops control differs), `liveVsReplay` (the live per-sample
  pigment arm — every queued sample carries its own `pig`, the 261111-wd6
  ramp, no `setPigment` swap — digest equal to the replay and the right rect
  blue-dominant). UAT round 2 re-baselined the scene (replay ramp, digest
  `ac4f7a47`; measured left red share 0.9899, right blue share 0.9984, left
  colour 5764.06, right colour 18776.51 → thresholds 0.49 / 0.5 / 2800 /
  9300; `blender`, `neutral-identity`, `watercolor-50`, `photo-blend`
  baselines byte-identical).
- **Probe scene** `watercolor-gradient` (`baselines/watercolor-gradient.json`;
  `--scenario watercolor-gradient`, default sheet 512; quick 270101-fsi): a
  `round` watercolor stroke across a red→blue gradient with 4 dense stops
  (`i` = 4, 8, 12, 16 — base `#cc2222` before the first stop, then
  `#a22b44`, `#773366`, `#4d3c88`, `#2244aa`); rows `ramp` (five columns
  strictly increasing blueShare — measured 0.0696 → 0.3358, blueSpan 0.2662,
  midpoint bracketed), `replayDigest` (two equal replays `f47566c9`; the
  no-stops control `6a1f4111` differs), `liveVsReplay` (live arm feeds
  `sampleStopColors` per queued sample's `pig` — the Studio channel, no
  `setPigment` swap — digest `f47566c9` byte-equal to the replay; mid rect
  red share 0.627 / blue share 0.373) and `stops` (count 4, indices
  [4, 8, 12, 16], colours, the 17-entry `sampleColours` series with the
  base prefix). Thresholds `{ fieldZeroMax: 0.000001, blueSpanMin: 0.13,
  rightBlueShareMin: 0.17 }` — half-margin of the measured capture.
  Watercolor wet advection (`splatVelocity`) shifts the deposited pigment
  ~0.13 uv downstream, so the mid window reads mid-ramp (blueShare > the
  first ramp column, not blue-dominant); live-vs-replay digest equality is
  exact — `neutral-identity`, `watercolor-50` and `color-stops` baselines
  stay byte-identical.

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
- 2026-12-27 (quick 261227-ikj, UAT round 2): (1) the move seam reads the
  coalesced pointer events (the engine's idiom) and the live path carries a
  per-sample pigment (`onSamplePigment` → queued sample `pig` → the 261111-wd6
  ramp) — Re-sample 1 follows the pointer sample to sample, and the hold-step
  `pigStep` flag is retired (replay aligned to the live ramp, probe
  `liveVsReplay` digest-equal); (2) the colour merge between re-samples
  (`lerpAutoColorHex`, the blend length = the gap until the next re-sample,
  a stop per colour change); (3) the painted-placement pick law (the 67-UAT-2
  amendment on the pick path only): where the sheet has no pigment over a
  painted placement the placement's graded source pixel answers
  (`createPlacementPickSampler` — `placementSampler` for the picker and the
  Auto-color canvas source; the colour-reference placement sampler for the
  Auto-color Photo source), paint on top still wins.
- 2027-01-01 (quick 270101-fsi): Quick 12 gradient law — dense `colorStops`
  (one stop per processed sample, pushed unconditionally; layer sink no
  same-colour skip), `sampleStopColors` arc-length linear sRGB interpolation
  in `resolveStrokeColorFeed`, press sample pigment
  (`setAquarelleLiveSampleColor(event, hex)`); watercolor live = committed
  byte-exact (`watercolor-gradient` probe `liveVsReplay.digestsEqual`).
  UAT round 1 `cfa642d77` (dense stop index = `samples.length + offset` —
  the `pendingSampleCount` subtraction broke strict ascent on an undrained
  queue, save refused `engine.colorStops`); UAT APPROVED (artist) 2027-01-01
  (6/6 rows).
