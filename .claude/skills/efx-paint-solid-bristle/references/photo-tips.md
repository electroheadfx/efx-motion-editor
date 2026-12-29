# Photo tips — the per-stroke photoTips bag + tipColors series (quick 261229-fu7)

The Medium-side companion to Auto-color: a photo-tips stroke scatters each dab
into `count` projected tips whose pigment follows the Photo source where each
tip lands. Session-only paint control, default OFF — the shipped Medium is
untouched until the artist turns it on (neutral identity, below).

## The bag (payload)

`AquarellePhotoTips { count; spread; sizeJitter }` rides the opaque stroke
payload `engine` slot beside `tipOffset` / `solidPressureSize` / `colorStops`
(`packages/efx-watercolor/src/payload/toStudioStroke.ts`):

- `count`: integer 2..8 tips per dab (`PHOTO_TIPS_COUNT_MIN = 2`,
  `PHOTO_TIPS_COUNT_MAX = 8`).
- `spread`: finite 0..1 — the scatter-disc radius as a fraction of the dab
  radius `r` (isotropic disc, radius `spread x r` around the dab centre).
- `sizeJitter`: finite 0..1 — per-tip radius shrink, `r x (1 - sizeJitter x u)`.
- `tipColors`: the paired record series — one strict `#rrggbb` hex per emitted
  tip, 1..`PHOTO_TIPS_MAX_COLORS` (4096) entries, present iff `photoTips` is
  present (all-or-nothing pair; the codec refuses a one-sided pair).
- Gates: written only for the 8 Medium surface responses
  (`isSurfaceBristleResponse` / `isSurfaceBristleResponseId` — the same
  `SURFACE_BRISTLE_RESPONSE_IDS` set the shared engine routes), non-lift,
  toggle ON. Lift drops both keys; absent stays absent (no key invented).

Validation is fail-closed at all three boundaries, with fresh clone copies:
the payload codec (`packages/efx-watercolor/src/payload/codec.ts`,
`isValidPhotoTips` / `isValidTipColors`), the Roto script schema
(`roto/physicsPaintRotoScriptSchema.ts`), and AQTL v17
(`performance/scriptTimelineCodec.ts` — one pair presence byte after
`photoFluid`; writer fail-closed before a byte is written, reader
truncation-guarded against a colour table that runs past the body; a v16 body
decodes with both fields absent and upgrades on re-encode).

## The projected dab law (Engine.ts)

Inside `eachDab`, the per-dab prelude (`bristleTravel`, `tipOffsetDabAllowed`)
stays ONCE per dab — the tip list shares this dab's travel record
(`travel`, `travelPx`, `alongPx`):

- Bag absent → the shipped single tip `{ dx, dy, r: dr }` with **zero** rng
  draws (the neutral path is byte-identical; every existing record and probe
  baseline unchanged).
- Bag present → `count` tips, each with three seeded rng draws:
  `a = frame + rng() * 2π` (angle), `m = sqrt(rng()) * spread * dr` (radius,
  uniform in the disc), `tr = dr * (1 - sizeJitter * rng())` (radius shrink,
  never bigger than `r`). `frame = s.azimuth ?? this.tipStrokeAngle` — pen
  tilt azimuth when reported, the stable tip heading otherwise. Landing is
  aspect-corrected: `x = dx + cos(a) * m / aspect`, `y = dy + sin(a) * m`
  (`aspect = dw / dh`).
- Each tip runs a **full Medium dab** at its own `(x, y, r)` with the dab's
  angle: `carrierPass(tip.x, tip.y, tip.r, ...)` → `bristleInk(...)` →
  relief/ridge → `brushWet`. The stamp protection rect (`coverRect`) grows by
  `photoTips.spread` so the far tip is covered (zero when the bag is absent).
- Per-tip pigment: `this.pigment = basePigment; hex = b.photoTips !== undefined
  && this.tipColorSource !== null ? this.tipColorSource(tip.x, tip.y) : null;
  if (hex !== null) this.pigment = this.tipPigmentFor(hex)`, then `c` / `c0` /
  `c1` are read from `this.pigment.coeffs` per tip (they moved inside the tip
  loop). `tipPigmentFor(hex)` is a one-entry memo (`tipPigmentHex`,
  `tipPigment` — a two-colour photo allocates no Pigment per tip);
  `setTipColorSource(null)` clears the memo. `beginBristles` stays per stroke.
  A `try/finally` restores the base pigment after the tips; a null sample
  keeps the base pigment (never black).

Note the tank math: since each tip is a full carrier pass with the dab's
shared `travelPx`, a count-5 dab depletes the load reservoir 5x per dab. The
probe scene mirrors the shipped Medium record's tank shape (`load: 100`,
`dry: 70`, `refill: 0`) — the canonical Load 50 / Dry 50 ran dry before the
stroke's right half (see the probe section).

## The tip colour source seam (live vs replay)

`Engine.setTipColorSource(source | null)` is the ONE seam both arms install
(`tipColorSource` is `null` by default → every tip keeps the base pigment):

- **Live** (layer wrapper, `engine/AquarelleCanvasLayer.tsx`): the press seam
  `handleAquarellePhotoTipsPress` (on the stack pointerdown capture, beside
  `onAutoColorSample`, non-consuming) pushes the photo sampler through
  `pushAquarellePhotoTipSource` (`registerAquarellePhotoTipSourceSink` in
  `view/aquarelleRecordState.ts`). The layer wrapper **flips v**
  (`source(u, 1 - v)` — the engine tip coordinates are document uv y-up, the
  app sampler is y-down) and records one strict lowercase `#rrggbb` per
  emitted tip in emission order (`strokeTipColors.push(resolved)`, a null
  sample falls back to the stroke base colour so replay reproduces the exact
  pigment). `setTipColorSource(null)` on stroke end.
- **Replay** (`packages/efx-watercolor/src/adapter/engineAdapter.ts`):
  `resolveTipColorFeed(tipColors)` returns a closed iterator over the
  recorded series — reset at `scriptBegin`, one hex per emitted tip, **holds
  the last colour** if the feed runs short; it NEVER re-samples the photo, so
  live = committed across undo/redo, re-render, bake and Play Script. The
  adapter installs it before `scriptBegin` (`tipColors !== undefined &&
  tipColors.length > 0 ? resolveTipColorFeed(tipColors) : null`) and clears
  it in `configure`.
- **The recorded pair**: `onStrokeEnd` writes `{ photoTips, tipColors }`
  all-or-nothing (`snap.photoTips !== undefined && tipColors.length > 0`);
  `aquarelleStrokeSelection`, `physicsPaintRotoDuplicateScript` and
  `physicsPaintRotoPlayScriptController` copy the pair fresh all-or-nothing.

## The Paint-tab Photo tips group

`view/AquarelleGlobalsPanel.tsx` (`data-testid="aquarelle-param-group-photoTips"`,
`RuleSectionHeader` "Photo tips"): a session-only group (like
`aquarelleTipOffset`), shown only for the 8 Medium surface responses
(`isPhotoTipsGroupVisible` in `view/aquarelleParamVisibility.ts`):

- Toggle `Photo tips` (`aquarelle-photo-tips-toggle`) — default **OFF**;
  native-disabled when `photoTipsPhotoAvailable` is false (no photo on the
  frame: the toggle is greyed; no silent single-colour strokes).
- `Tips` 2..8 default **5**; `Spread` 0..100 % default **50 %**; `Size jitter`
  0..100 % default **40 %** — the three sliders are disabled when the toggle
  is off or no photo is available.
- State: `aquarellePhotoTips` signal + `setAquarellePhotoTips` (compare-then-
  write on all four fields; count rounds/clamps 2..8, spread/sizeJitter
  clamp 0..1, non-finite keeps the current value) in
  `view/aquarelleRecordState.ts`. Never a medium-record row, never persisted.
- `photoTipsPhotoAvailable` flows Studio → right panel → WatercolorModuleSection
  → AquarelleGlobalsPanel + detached modal (`listPhotoObjectRows(currentFrame).length
  > 0`).
- The Photo source is the Auto-color Photo source sampler: `photoSourceSampler`
  from `buildAquarellePickSource` (colour-reference chain — painted placement
  graded source pixel, else the document reference with the colour grade), one
  `readImagePixelHex` pixel per tip.

## The probe scene (`medium-engine` photo-tips)

`packages/efx-watercolor/probe/medium-engine/probe.ts` self-driving scene
`scenario === 'photo-tips'` (512 sheet, `BLENDER_SCENE_BRUSH`, stroke across
the two-colour boundary, synthetic photo source `(u) => u < 0.5 ? RED : BLUE`
in engine uv, bag `{ count: 5, spread: 0.5, sizeJitter: 0.4 }`, params
`{ ...STROKE_PARAMS, refill: 0, load: 100, dry: 70 }`). Baseline:
`baselines/photo-tips.json` recorded from `run.mjs --gate photo-tips
--scenario photo-tips` ONLY (`compare.mjs photo-tips` exits 0). Rows:

- `colourPosition` — left band (u < 0.5) red-dominant (redShare >=
  `leftRedShareMin`), right band (u > 0.5) blue-dominant (blueShare >=
  `rightBlueShareMin`), far blank rect all sums zero within `fieldZeroMax`,
  colour sums >= `leftColourMin` / `rightColourMin`; diagnostics `tipsRed` /
  `tipsBlue` / `sourceMinU` / `sourceMaxU`.
- `replayDigest` — two equal adapter replays (digestA === digestB), a counting
  engine-direct replay (digestC === digestA, `feedCalls === tipColorsLength`,
  `directReplayEquals`), and a no-bag control stroke whose digest differs
  (`noBagDiffers`) — the neutral-identity proof.
- `liveVsReplay` — the live wrapper arm (recording wrapper over the two-colour
  source): `digestsEqual`, live right rect blue-dominant, `tipColorsLength ===
  sourceCalls` (one read per emitted tip).
- `perf` — count 2..8 (fresh sheet each): per-stamp ms reported (no wall-clock
  threshold) and the deterministic photo read count `callCount === count x dabs`
  asserted for every count (`callCountOk`).

Thresholds live in the capture and are echoed in `harness.test.ts`
(`fieldZeroMax: 0.000001`, `leftRedShareMin: 0.49`, `rightBlueShareMin: 0.45`,
`leftColourMin: 3500`, `rightColourMin: 21000` — derived at about half of the
measured values, never loosened to pass).

## Neutral identity

Bag absent = zero extra rng draws, no `photoTips` / `tipColors` key on decode,
the single-tip path unchanged:
- every existing record and probe baseline stays byte-identical (`blender`,
  `neutral-identity`, `watercolor-50 --size 1080` unchanged; the baselines git
  check only allows `photo-tips.json` added).
- the default toggle is OFF — a Medium paints exactly as before.

## Seams and files

| Concern | File |
| --- | --- |
| Bag + constants | `packages/efx-watercolor/src/payload/toStudioStroke.ts` (`AquarellePhotoTips`, `PHOTO_TIPS_COUNT_MIN`, `PHOTO_TIPS_COUNT_MAX`, `PHOTO_TIPS_MAX_COLORS`, `toStudioStroke`) |
| Codec validation | `packages/efx-watercolor/src/payload/codec.ts` (`isValidPhotoTips`, `isValidTipColors`, pair present-iff, fresh clones) |
| Brush gating | `packages/efx-watercolor/src/playground/brushBridge.ts` (`normalizePhotoTips`, `resolveStrokeBrush` / `buildBrushForStroke`), `brushes.ts` (`Brush.photoTips`) |
| Projected dab + pigment | `packages/efx-watercolor/src/playground/Engine.ts` (tip loop, `setTipColorSource`, `tipPigmentFor`, `coverRect` spread) |
| Replay feed | `packages/efx-watercolor/src/adapter/engineAdapter.ts` (`resolveTipColorFeed`, configure install/clear) |
| App state + UI | `app/src/components/physic-paint/view/aquarelleRecordState.ts` (`aquarellePhotoTips`, `setAquarellePhotoTips`, `registerAquarellePhotoTipSourceSink`, `pushAquarellePhotoTipSource`), `AquarelleGlobalsPanel.tsx`, `aquarelleParamVisibility.ts` (`isPhotoTipsGroupVisible`) |
| Press seam + recording | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (`handleAquarellePhotoTipsPress`, `photoTipsPhotoAvailable`), `view/PhysicsPaintStudioView.tsx` (`onPhotoTipsPress`), `engine/AquarelleCanvasLayer.tsx` (v flip, `strokeTipColors`, all-or-nothing pair) |
| Carriers | `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`, `roto/physicsPaintRotoDuplicateScript.ts`, `roto/physicsPaintRotoPlayScriptController.ts` |
| Roto + AQTL | `roto/physicsPaintRotoScriptSchema.ts`, `performance/scriptTimelineCodec.ts` (v17) |
| Probe | `probe/medium-engine/probe.ts`, `run.mjs`, `baselines/photo-tips.json`, `harness.test.ts` (`medium-engine probe — photo-tips scenario`) |
| Tests | `payload/photoTips.test.ts`, `playground/enginePhotoTips.test.ts`, `adapter/engineAdapter.test.ts`, `view/aquarelleRecordState.photoTipsRecord.test.ts`, `view/AquarelleGlobalsPanel.test.ts`, `view/aquarelleParamVisibility.test.ts`, `view/PhysicsPaintRightPanel.test.ts`, `PhysicsPaintStudio.test.ts`, `roto/physicsPaintRotoScriptSchema.test.ts`, `performance/scriptTimelineCodec.photoTips.test.ts` |
