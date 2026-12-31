# Photo spray — the per-stroke photoTips bag + tipColors series (quick 261229-fu7 / 261229-m9x)

The Medium-side companion to Auto-color: a Photo spray stroke scatters each dab
into `count` projected tips whose pigment follows the Photo source where each
tip lands, with optional rotation and opacity jitter (quick 261229-m9x). Photo
spray is a paint COLOUR MODE (session-only, never persisted) — the shipped
Medium is untouched until the artist turns it on (neutral identity, below).

## The colour modes + the independent Dab brush toggle (quick 261229-m9x / 261230-llr)

The Dab brush state — the toggle plus the five photoTips slider values — is
session-only and PER RESPONSE: it is the ACTIVE response's bag, remembered in
the response session memory (`AquarelleResponseMemoryEntry.dabBrushEnabled` +
`.photoTips`, quick 261230-mz4 — see the Dab brush section) and restored on a
response or brush-tool switch; NEVER a global or cross-response toggle. A
first visit and the Paint-tab Reset land `AQUARELLE_PHOTO_TIPS_DEFAULTS`
(toggle OFF + the five defaults).

`view/aquarelleAutoColor.ts` owns the FOUR exclusive colour modes plus the
independent, session-only Dab brush toggle (quick 261230-llr — the jsj fifth
colour mode was rejected by the artist's live UAT; see the Dab brush section):

- Signals: `aquarelleAutoColorEnabled` (persisted), `aquarellePhotoRevealEnabled`
  (session-only), `aquarellePhotoSprayEnabled` (session-only) and
  `aquarelleDabBrushEnabled` (the independent toggle, session-only) — NONE of
  the session-only signals is persisted: `persistAquarelleAutoColor` keeps
  exactly the five stored keys `enabled`, `gridPx`, `source`, `resamplePx`,
  `photoRevealOpacity`. `setAquarelleDabBrushEnabled` is plain compare-then-write
  on its own signal: no colour-mode setter clears it and it clears nothing.
- `aquarelleColorMode(): 'photo' | 'spray' | 'auto' | 'normal'` — precedence
  **reveal > spray > auto** (`photo` wins when reveal is ON, then `spray`,
  then `auto`, else `normal`). The Dab brush is NOT a colour mode.
- **Paint-tab dab group lock** (quick 261230-rcz; narrowed spray-only quick
  261230-suy): the "Dab brush" group in `view/AquarelleGlobalsPanel.tsx` is
  native-disabled while the colour mode is Photo spray ONLY — the spray drives
  the dab itself (its tips are photo-coloured). In Photo reveal the dab is
  LIVE and scatters the reveal print (the dab colour-mode arm includes
  `'photo'`, below). The panel reads the three mode signals with narrow reads
  (`aquarellePhotoRevealEnabled.value`, `aquarellePhotoSprayEnabled.value`,
  `aquarelleAutoColorEnabled.value`) and derives the mode through the ONE
  pure precedence `aquarelleColorModeFrom(reveal, spray, auto)` (reveal ->
  `'photo'`; else spray -> `'spray'`; else auto -> `'auto'`; else
  `'normal'`) — `aquarelleColorMode()` delegates to it with `.peek()` reads,
  so never call `aquarelleColorMode()` in the render body (it would not
  subscribe). `const dabModeLocked = dabColorMode === 'spray'`. The switch
  and the five sliders carry `disabled` plus a row-wrapper `title` (no
  standing warning line): `Photo spray — the spray uses the dab with photo
  colour` (the reveal title is removed). The lock is display-only: the toggle
  and the five `aquarellePhotoTips` values are never written — leaving the
  mode re-enables the group with its remembered state.
- Exclusivity: Auto-color ON clears reveal and spray (before the
  compare-then-write early return); entering reveal clears spray (never writes
  stored Auto-color state); entering spray clears reveal and turns Auto-color
  OFF (+ persists once when it was ON); a manual colour pick
  (`deactivateAquarelleAutoColorForManualPick`) clears reveal and spray, turns
  Auto-color OFF (+ persists when it was ON) — and leaves the Dab brush toggle
  untouched.
- Bare R (`cycleAquarelleColorMode`): normal -> Auto-color -> photo reveal ->
  Photo spray -> normal (261230-7c0 UAT round 1: Auto-color precedes photo
  reveal). Entering Auto-color persists; leaving Auto-color to spray clears it
  and persists (the spray setter persists the auto-OFF once); entering reveal
  and leaving spray never persist. The Dab brush toggle is not cycled.
- **Four-accordion Auto-color menu** (`view/PhysicsPaintAutoColorMenu.tsx`,
  rendered inside the tools-rail FG colour thumb — `data-auto-color-trigger`,
  `aria-haspopup="menu"`, `aria-expanded`): the accordion card Color | Auto
  color | Photo reveal | Photo spray (`data-open`) lives in the shared
  `view/PhysicsPaintAutoColorPanels.tsx`, the menu-only wrapper mounts it
  inside the FG-thumb host when open. Opening an accordion activates its mode
  (`activateAutoColorMode`); opening the Photo spray accordion arms the
  session-only mode; the Photo spray accordion is native-disabled when
  `aquarellePhotoTipsAvailable` is false, the Lift tool is active or the
  selected tip is not one of the 9 Medium bristle responses
  (`isBristleResponseId` — the 8 surface responses + Pen 1B) — the same
  `autoColorSprayDisabled` gate disables the sidebar Photo spray sub-tab.
  The FG thumb cue carries
  `data-color-source` in `manual | canvas | photo | reveal | spray` — the
  spray cue's title is `Photo spray — press R to return to paint` (no dab
  cue). Clicking the open accordion collapses it (the mode stays active); the
  active accordion mirrors `aquarelleColorMode()`. The sidebar Color-tab
  sub-tab variant (`view/RightPanelColorModesTab.tsx`, `Color modes` tablist)
  hosts the same four modes: clicking a sub-tab activates its mode like the
  accordion summary; the active sub-tab follows
  `aquarelleAccordionIdForColorMode(aquarelleColorMode())`; no collapse.
- **Reference-photo availability** (`aquarellePhotoTipsAvailable`,
  `view/aquarelleRecordState.ts`): true when the key has a PAINTED photo
  placement (`listPhotoObjectRows(currentFrame).length > 0`) OR a
  frame-resolved Photo Reference placement
  (`resolvePhotoReferencePlacementAt(layerId, currentFrame, projectCanvasWidth)
  !== null`). The Studio rightPanel memo echoes it (guarded compare-then-write).
  Without a photo the Photo spray bag, the live brush binding, the snapshot
  gate and the press seam all drop to the neutral single-tip path — no silent
  single-colour tips. The Dab brush NEVER consults it (no photo requirement).
  - **Auto-color Photo source availability mirrors it** (quick 261230-rcz):
    `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` in
    `view/aquarellePhotoSource.ts` — `listPhotoObjectRows(frame).length > 0
    || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId,
    frame, projectWidth) !== null)`, fail-closed — is the ONE law shared by
    the render-body `autoColorPhotoAvailable` (-> `photoSourceAvailable` ->
    the AutoColorPanel Photo button) and the two Auto-color sampling seams
    via `effectiveAutoColorSource(requested, photoAvailable)` (`'photo'`
    downgrades to `'canvas'` only when no photo source exists). The sampler
    (`createPhotoPickSampler(..., { includeHiddenReference: true })`) is
    unchanged; a reference-only key now enables the Photo source.

## The bag (payload)

`AquarellePhotoTips { count; spread; sizeJitter; rotationJitter?; opacityJitter? }`
rides the opaque stroke payload `engine` slot beside `tipOffset` /
`solidPressureSize` / `colorStops`
(`packages/efx-watercolor/src/payload/toStudioStroke.ts`):

- `count`: integer 2..8 tips per dab (`PHOTO_TIPS_COUNT_MIN = 2`,
  `PHOTO_TIPS_COUNT_MAX = 8`). UI label: Dabs.
- `spread`: finite 0..1 — the scatter-disc radius as a fraction of the dab
  radius `r` (isotropic disc, radius `spread x r` around the dab centre).
- `sizeJitter`: finite 0..1 — per-tip radius shrink, `r x (1 - sizeJitter x u)`.
- `rotationJitter?` (quick 261229-m9x): optional; `undefined` (absent) is
  valid, otherwise a finite number within 0..1 inclusive. Absent = 0 for old
  records; a PRESENT 0 still consumes its rng draw (it differs from absent).
- `opacityJitter?` (quick 261229-m9x): the same optional law.
- `tipColors`: the paired record series — one strict `#rrggbb` hex per emitted
  tip, 1..`PHOTO_TIPS_MAX_COLORS` (4096) entries, present iff `photoTips` is
  present (all-or-nothing pair; the codec refuses a one-sided pair).
- `copyPhotoTips` preserves absent optional keys (a 3-field bag stays
  3-field — no key invented); the carriers (selection, Roto duplicate, Play
  Script controller) copy the bag through it.
- Gates: written only through ONE of two arms (never under Lift):
  - **Photo spray**: the 9 Medium bristle responses (`isBristleResponse` /
    `isBristleResponseId` — the 8 surface responses + Pen 1B, quick
    261230-suy), `aquarelleColorMode() === 'spray'` AND
    `aquarellePhotoTipsAvailable`.
  - **Dab brush** (quick 261230-llr, the independent toggle):
    `aquarelleDabBrushEnabled` ON, `aquarelleColorMode()` is `'normal'`,
    `'auto'` or `'photo'` (reveal+dab scatters the reveal print — quick
    261230-suy), non-lift, `isDabBrushResponseId(brushId, activeTool)` (9
    Medium bristle responses on the Medium tool, 11 watercolor responses on
    the Watercolor tool) — NO photo requirement.
  Lift drops both keys; absent stays absent (no key invented). The snapshot
  always records the five-field bag (`count`, `spread`, `sizeJitter`,
  `rotationJitter`, `opacityJitter`).

Validation is fail-closed at all three boundaries, with fresh clone copies:
the payload codec (`packages/efx-watercolor/src/payload/codec.ts`,
`isValidPhotoTips` / `isValidTipColors`), the Roto script schema
(`roto/physicsPaintRotoScriptSchema.ts`, optional fields validated as
undefined-or-finite 0..1 at parse and capture), and **AQTL v18**
(`performance/scriptTimelineCodec.ts`):

- One pair presence byte after `photoFluid` (offset 82 in the minimal stroke).
- Inside the pair after `sizeJitter` (offset 92..99): a **flags byte**
  (offset 100) — bit0 `rotationJitter` present, bit1 `opacityJitter` present,
  bits 2..7 must be 0 — then the optional f64s in order rotation (101..108)
  then opacity (109..116), then the colour count (u16) and the colour table.
  A no-optional pair writes only the presence byte, the count/spread/sizeJitter,
  the flags byte 0, then the colour table (the old 19 bytes + 1 flag byte).
- Writer fail-closed BEFORE any byte: non-finite / out-of-range optional
  fields are refused (`invalid-value`). Reader refuses unknown flag bits
  (`(flags & ~3) !== 0`) and non-finite / out-of-range optional f64s.
  `SCRIPT_TIMELINE_BINARY_VERSION = 18`; READ_VERSIONS 3..18. A v17 body
  (no flags byte) decodes with both fields absent and re-encodes as v18.

## The projected dab law (Engine.ts)

Inside `eachDab`, the per-dab prelude (`bristleTravel`, `tipOffsetDabAllowed`)
stays ONCE per dab — the tip list shares this dab's travel record
(`travel`, `travelPx`, `alongPx`):

- Bag absent -> the shipped single tip `{ dx, dy, r: dr, angle, bodyAlpha }`
  with **zero** rng draws (the neutral path is byte-identical; every existing
  record and probe baseline unchanged).
- Bag present -> `count` tips, each with three seeded fu7 rng draws:
  `a = frame + rng() * 2π` (angle), `m = sqrt(rng()) * spread * dr` (radius,
  uniform in the disc), `tr = dr * (1 - sizeJitter * rng())` (radius shrink,
  never bigger than `r`). `frame = s.azimuth ?? this.tipStrokeAngle` — pen
  tilt azimuth when reported, the stable tip heading otherwise. Landing is
  aspect-corrected: `x = dx + cos(a) * m / aspect`, `y = dy + sin(a) * m`
  (`aspect = dw / dh`).
- **Presence-gated jitter draws** (quick 261229-m9x): AFTER the three fu7
  draws, `rotU = rotationJitter !== undefined ? rng() : 0` then
  `opU = opacityJitter !== undefined ? rng() : 0`. Only a PRESENT field draws
  (`!== undefined`) — a 3-field bag keeps the fu7 draw order byte-identical;
  a present 0 still consumes its draw.
  - Rotation: `tipAngle = angle + (rotU - 0.5) * Math.PI * 2 * (rotationJitter ?? 0)`
    — added to the dab's angle, never the shared dab.
  - Opacity: `tipBodyAlpha = bristleBodyAlpha * (1 - (opacityJitter ?? 0) * opU)`
    — the tip's `bodyAlpha` feeds `bristleInk` and `uCoverTarget`.
- Each tip runs a **full Medium dab** at its own `(x, y, r, angle, bodyAlpha)`:
  `carrierPass(tip.x, tip.y, tip.r, tip.angle, ...)` -> `bristleInk(...)` ->
  relief/ridge -> `brushWet`. Rotation and opacity jitter ride the tip record,
  never the shared dab. The stamp protection rect (`coverRect`) grows by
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

## The default dab image (quick 261229-m9x)

When a Photo spray stroke has NO texture chip selected, `brushBridge.ts`
(`resolveStrokeBrush`) attaches the internal Built-in mask `wc/default-oil-large`
(Oil Large, generated from `SPECS/v2.2.1/1_LARGE_800x800_tip.png` into
`app/src/assets/brush-tips/oil-large.mask`, 512x512 R8 = 262144 bytes, manifest
entry `{ id: "wc/default-oil-large", name: "Oil Large", file: "oil-large.mask" }`):

- Attach gate: `photoTips !== undefined` AND the brush is a surface response
  (`isSurfaceBristleResponse(base)`) AND `textureId` is null / empty. An
  explicit texture chip wins. The bag itself attaches on the WIDER family gate
  — `isBristleResponse(base) || isWatercolorResponse(base)` (the 9 Medium
  bristle responses incl. Pen 1B + the 11 watercolor responses, quick
  261230-suy); Pen 1B keeps its OWN tip — never the surface default dab image.
- `resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID)` supplies the bytes — an
  unregistered default leaves the procedural tip (no crash). No bag -> no
  default; non-surface -> no default.
- The brush carries `textureId = PHOTO_SPRAY_DEFAULT_TEXTURE_ID` and
  `textureRotation = 0` (the GPU tip cache keys on the resolved id, exactly
  like a picked chip).
- A mask whose length differs from `TIP_MASK_BYTES` (262144) is refused by
  `resolveMask`.
- **Deliberate clean break**: an old fu7 Photo tips record (3-field bag, no
  texture chip) now picks up the oil-large default mask on reload — its look
  changes; a 3-field bag still draws in the fu7 order (no extra rng draw).

## The tip colour source seam (live vs replay)

`Engine.setTipColorSource(source | null)` is the ONE seam both arms install
(`tipColorSource` is `null` by default -> every tip keeps the base pigment):

- **Live** (layer wrapper, `engine/AquarelleCanvasLayer.tsx`): the press seam
  `handleAquarellePhotoTipsPress` (on the stack pointerdown capture, beside
  `onAutoColorSample`, non-consuming). When the independent Dab brush toggle
  is ON in normal, auto or photo colour mode (reveal+dab scatters the reveal
  print — quick 261230-suy) on a dab-capable response (not Lift) it
  pushes `pushAquarellePhotoTipSource(() => null)` — the null tip source of
  record option (a) (every tip records the stroke base colour). Otherwise in
  `spray` mode with photo availability, a non-lift tool and a Medium bristle
  response (`isBristleResponseId` — the 8 surface responses + Pen 1B) it
  pushes the photo sampler; otherwise a null source. Sources go
  through `pushAquarellePhotoTipSource` (`registerAquarellePhotoTipSourceSink`
  in `view/aquarelleRecordState.ts`). The layer wrapper **flips v**
  (`source(u, 1 - v)` — the engine tip coordinates are document uv y-up, the
  app sampler is y-down) and records one strict lowercase `#rrggbb` per
  emitted tip in emission order (`strokeTipColors.push(resolved)`, a null
  sample falls back to the stroke base colour so replay reproduces the exact
  pigment). `setTipColorSource(null)` on stroke end. `applyLiveConfig` binds
  the five-field photoTips bag when `sprayEnabledForSelection ||
  dabEnabledForSelection` (`sprayEnabledForSelection` = spray mode +
  `aquarellePhotoTipsAvailable` + `isBristleResponseId`;
  `dabEnabledForSelection` = `aquarelleDabBrushEnabled` in normal/auto/photo
  mode + non-lift + `isDabBrushResponseId`), and arms the spray-only Cmd-print
  marker `engine.setPhotoSprayArmed(sprayEnabledForSelection)`.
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
  `physicsPaintRotoPlayScriptController` copy the pair fresh all-or-nothing
  through `copyPhotoTips`.
- **The Photo source** is the Auto-color Photo source sampler
  (`photoSourceSampler` from `buildAquarellePickSource` — painted placement
  graded source pixel, else the document reference with the colour grade),
  one `readImagePixelHex` pixel per tip.

## The Photo spray accordion panel (Auto-color menu / sidebar sub-tab)

`view/PhysicsPaintAutoColorPanels.tsx` (`PhotoSprayPanel`) — the Photo spray
accordion panel (`data-accordion="spray"`, `data-open` when expanded; also
rendered by the sidebar Color-tab `RightPanelColorModesTab.tsx` sub-tab)
hosts five `SliderStepper` rows (all `studioBar`, sharing the Photo opacity
row), all 0..100 % display / 0..1 state except Dabs:

- Dabs (`count`) 2..8, default **5**.
- Spread 0..100 %, default **50 %**.
- Size jitter 0..100 %, default **40 %**.
- Rotation jitter 0..100 %, default **100 %** (`rotationJitter`).
- Opacity jitter 0..100 %, default **100 %** (`opacityJitter`).

State: `aquarellePhotoTips` signal (`AquarellePhotoTipsState`, five fields) +
`setAquarellePhotoTips` (compare-then-write on all five fields; count
rounds/clamps 2..8, the four jitters clamp 0..1, non-finite keeps the current
value) in `view/aquarelleRecordState.ts`. Never a medium-record row, never
persisted. The old Paint-tab Photo tips group (`aquarelle-param-group-photoTips`,
`isPhotoTipsGroupVisible`) is REMOVED (quick 261229-m9x); the Paint-tab
"Dab brush" group (quick 261230-llr, below) is a separate surface bound to
this same `aquarellePhotoTips` state (no photo requirement). Each slider is
disabled by the component `disabled` or the shared spray gate
`autoColorSprayDisabled(disabled)` (photo tips unavailable, Lift tool, or a
non-bristle tip selected — the 9 Medium bristle responses, the 8 surface
responses + Pen 1B, `isBristleResponseId`).

## Dab brush — the independent Paint-tab toggle (quick 261230-llr)

quick 261230-jsj shipped the Dab brush as a FIFTH exclusive colour mode; the
artist's live UAT rejected that model (quick 261230-llr). The FOUR colour modes
are restored (Solid color | Auto color | Photo reveal | Photo spray, see above)
and the Dab brush is an INDEPENDENT, session-only toggle in the Paint tab: one
switch + the five shared photo-tips sliders. It is usable while Solid color is
the colour mode (the artist's ask: choose colour with Solid color then toggle
Dab brush ON) and with Auto color. The stroke is the SAME projected multi-tip
dab as Photo spray (the five-field `photoTips` bag from the shared
`aquarellePhotoTips` state), usable with the NORMAL palette colour: NO photo
requirement (`aquarellePhotoTipsAvailable` is never consulted) and NO photo
sample — every tip keeps the stroke's base pigment (the engine's per-tip
fallback `this.pigment = basePigment`), so one dab scatters `count` tips of the
palette colour.

- **Toggle law**: `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled`
  (`view/aquarelleAutoColor.ts`, plain compare-then-write on its own signal,
  session-only, NEVER persisted — `persistAquarelleAutoColor` keeps its five
  keys). No colour-mode setter clears it, it clears nothing, and the R cycle
  (4 steps: normal → Auto color → Photo reveal → Photo spray → normal) never
  touches it.
- **Per-response memory** (quick 261230-mz4): the dab toggle + the five
  photoTips slider values ride the RESPONSE session memory, never a global
  state — `AquarelleResponseMemoryEntry` (`view/aquarelleRecordState.ts`)
  gains `dabBrushEnabled` + `photoTips`; `captureAquarelleResponseEntry`
  captures a fresh `{ ...aquarellePhotoTips.value }` bag copy;
  `aquarelleResponseEntryEqual` compares the toggle + ALL five fields;
  `restoreAquarelleResponseMemoryEntry` calls `setAquarelleDabBrushEnabled` +
  `setAquarellePhotoTips` (compare-then-write setters — an unchanged entry
  writes nothing). A response switch or a brush-tool switch therefore lands
  each response's OWN dab state. A FIRST VISIT — `selectAquarelleTip`'s
  remembered-miss branch AND `applyAquarelleBrushDefaults`'s memory-miss path
  (incl. `pickAquarelleMedium`) — lands the defaults through the ONE helper
  `resetAquarelleDabBrushDefaults()`: toggle OFF + `AQUARELLE_PHOTO_TIPS_DEFAULTS`
  (Dabs 5, Spread 50 %, Size jitter 40 %, Rotation jitter 100 %, Opacity
  jitter 100 % — the constant also feeds the `aquarellePhotoTips` signal
  initializer). The Paint-tab Reset (`resetAquarellePaintSettings`) calls the
  same helper beside the memory clears — the response is a first visit
  afterwards. NOT on the tool memory (`AquarelleToolMemoryEntry` unchanged —
  per response only). Photo spray shares the same per-response bag (its gates
  and laws unchanged).
- **Scripts keep the dab on replay** (quick 261230-mz4; the llr record option
  (a) and the spray-only `photoSprayArmed` marker unchanged): every carrier
  copies the `photoTips` + `tipColors` pair FRESH (`copyPhotoTips` +
  `[...tipColors]`, absent stays absent, no undefined-valued key) — the
  explicit-copy carriers (`aquarelleStrokeSelection`, Roto duplicate, Play
  Script controller), the AQTL v18 codec, and the wholesale `engine` spreads
  in the clipboard clone (`cloneAquarelleEventForScript` /
  `replaceClipboardFromPersisted`, `cloneEngineForScript`) and
  `withAquarelleReplayGrid` (`cloneEngine`, both return sites), which now OWN
  the bag + array instead of aliasing the source event's (quick 261230-mz4).
  The pair survives AQTL v18, the snapshot codec, duplicate, the Play Script
  fallback projection and the clipboard persisted load + Apply.
- **Gate** (all three seams read the same condition):
  `aquarelleDabBrushEnabled && (colorMode === 'normal' || colorMode === 'auto'
  || colorMode === 'photo') && not Lift && isDabBrushResponseId(brushId,
  activeTool)` — the `'photo'` arm is the reveal+dab scatter (quick 261230-suy).
- **Response gate**: `isDabBrushResponseId(brushId, tool)` (package root,
  `brushBridge.ts`) — tool `'brush'` → `isBristleResponseId` (the 9 Medium
  bristle responses: the 8 surface responses `SURFACE_BRISTLE_RESPONSE_IDS` +
  Pen 1B, quick 261230-suy); tool `'watercolor'`
  → `isWatercolorResponseId` (the 11 watercolor-group responses
  `WATERCOLOR_RESPONSE_IDS`: round, detail, rigger, flat, hake, filbert, mop,
  sponge, spatter, sumi, dagger); any other tool fails closed. Pen 1B is out of
  the watercolor family; Blend / Water / Lift stay out.
  `brushBridge.resolveStrokeBrush` attaches the bag for bristle-or-watercolor
  (`isBristleResponse(base) || isWatercolorResponse(base)`); the oil-large
  default dab image (`PHOTO_SPRAY_DEFAULT_TEXTURE_ID`) and `solidPressureSize`
  stay surface-only.
- **The three seams**:
  - Snapshot (`view/aquarelleRecordState.ts`, `buildAquarelleStrokePayload`):
    the dab arm of the `photoTips` gate (toggle ON in normal/auto/photo mode,
    non-lift, `isDabBrushResponseId`) records the shared five-field bag beside
    the Photo spray arm (spray mode + Medium bristle response + photo
    availability). No photo requirement.
  - Live (`engine/AquarelleCanvasLayer.tsx`, `applyLiveConfig`):
    `dabEnabledForSelection` mirrors the snapshot gate; `sprayEnabledForSelection`
    reads `isBristleResponseId`; the live `photoTips` binds when
    `sprayEnabledForSelection || dabEnabledForSelection`;
    `engine.setPhotoSprayArmed(sprayEnabledForSelection)` stays SPRAY-ONLY
    (unchanged) — a dab stroke never becomes a photo print.
  - Press (`PhysicsPaintStudio.tsx`, `handleAquarellePhotoTipsPress`): the dab
    gate (normal/auto/photo) pushes `pushAquarellePhotoTipSource(() => null)`
    (record option (a)); the Photo spray photo-sampler path is unchanged.
- **Engine** (quick 261230-suy: the Pen 1B + reveal+dab scatter laws): the
  Cmd-print pointerdown gate reads the spray-only marker `photoSprayArmed`
  (`setPhotoSprayArmed(armed)`, fail-closed, default false) — the layer arms
  it in `applyLiveConfig` from `sprayEnabledForSelection` (spray mode +
  `aquarellePhotoTipsAvailable` + Medium bristle response,
  `isBristleResponseId`) ONLY. The pointerdown computes `sprayCmdPrint =
  e.metaKey && tool === 'brush' && this.photoSprayArmed` BEFORE `tool` mutates
  to `'photoPrint'` — the ONE stroke flag that keeps the spray Cmd print on
  its neutral single tip; pointerdown-only, NEVER recorded (replay via
  `scriptBegin` → false). The tip loop scatters a print stroke that carries a
  bag unless `sprayCmdPrint` (`b.photoTips === undefined || (this.dabPhotoPrint
  && s.sprayCmdPrint)`) and the tip colour source likewise reads
  `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) &&
  this.tipColorSource !== null` — a reveal+dab print stroke scatters and
  records the `{ photoTips, tipColors }` pair like a brush stroke. The
  `photoPrint` dab guard admits `isBristleResponse(this.brush)` (Pen 1B) beside
  the watercolor group; Pen 1B reveal runs the NEUTRAL print gather
  (`BRISTLE_PRINT_GATHER_NEUTRAL` / `printGatherNeutralProgram` —
  `Skill("efx-paint-photo-placement")`).
  `coverRect` grows by `spread` for any bag-carrying stroke (the non-bristle
  cover pass runs per tip). The tips tuple carries `depositScale = 1 −
  opacityJitter·opU` (`tipDepositScale`, presence-gated opU draw). The
  non-bristle (watercolor) arm scales each tip's deposit by it (`tipScale =
  tip.depositScale ?? 1`, `tipAmount = amount × tipScale` into c0/c1 incl.
  `scatteringDeposit(P.body, tipAmount)`, `tipCoverDensity = coverDensity ×
  tipScale` into `coverPass` / `coverageDeposit`) while the bristle arm keeps
  `tipAmount === amount` and the `tipBodyAlpha` law byte-identical (neutral
  path scale 1).
- **Record = option (a)** — zero codec / Roto / AQTL change: the dab stroke
  records the bag + `tipColors` = the base colour repeated (one entry per
  emitted tip) through the existing present-iff pair. The dab gate's press
  seam pushes `pushAquarellePhotoTipSource(() => null)` (not Lift), and the
  layer wrapper's null-sample fallback `(hex ?? (strokeBaseColor ??
  colorRef.current)).toLowerCase()` records the stroke base colour per tip.
  Replay feeds the recorded `tipColors` series through `resolveTipColorFeed`
  (live = committed); count × dabs stays ≤ `PHOTO_TIPS_MAX_COLORS` (4096).
  quick 261230-suy: the reveal+dab print stroke records the same pair (its
  tips scatter and read the tip colour source like a brush stroke); the spray
  Cmd print (`sprayCmdPrint`) never records the pair (one neutral tip).
- **Paint-tab UI**: `view/AquarelleGlobalsPanel.tsx` renders the "Dab brush"
  group (`data-testid="aquarelle-param-group-dabBrush"`) between Grain and the
  context groups when the active tool is not Lift and
  `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)` —
  no photo requirement (the panel never reads `aquarellePhotoTipsAvailable`).
  It holds `<RuleSectionHeader text="Dab brush" />`, one `GlobalSwitch`
  (`label="Dab brush"`, `testId="aquarelle-dab-brush-toggle"`, role="switch",
  `aria-checked`, `disabled={dabModeLocked}`, `title={dabModeLockedTitle}`),
  then five `GlobalSlider` rows bound to the shared `aquarellePhotoTips`
  state: Dabs 2..8 (`PHOTO_TIPS_COUNT_MIN` .. `PHOTO_TIPS_COUNT_MAX`,
  default 5), Spread 0..100 % (default 50 %), Size jitter (default 40 %),
  Rotation jitter (default 100 %), Opacity jitter (default 100 %); the four
  jitters display `Math.round(field * 100)` and write `value / 100`; all
  five are disabled while the toggle is OFF or the colour mode locks the
  group (`disabled={!dabBrushOn || dabModeLocked}`), carry
  `title={dabModeLockedTitle}`, onChange only (write
  `setAquarellePhotoTips`). `GlobalSlider` and `GlobalSwitch` gained an
  optional `title?: string` applied to the row wrapper div (`SliderStepper`
  has no `title` prop); the lock (Photo spray ONLY — quick 261230-rcz,
  narrowed quick 261230-suy) and its exact title are in the colour-modes
  section.
  Hidden on the default context (Medium tool + null tip →
  `isDabBrushResponseId('', 'brush') === false`). The former fifth colour-mode
  surfaces are gone: no `'dab'` accordion / sub-tab / FG cue / right-panel
  glyph, no `DabBrushPanel`, `autoColorDabDisabled`, `Paintbrush` icon, or
  five-step R help (`physicsPaintShortcutsHelp.ts` names the four-mode cycle).

## The probe scene (`medium-engine` photo-tips)

`packages/efx-watercolor/probe/medium-engine/probe.ts` self-driving scene
`scenario === 'photo-tips'` (512 sheet, `BLENDER_SCENE_BRUSH`, stroke across
the two-colour boundary, synthetic photo source `(u) => u < 0.5 ? RED : BLUE`
in engine uv, neutral 3-field bag `{ count: 5, spread: 0.5, sizeJitter: 0.4 }`
— the fu7 path, now stamping the default mask — params `{ ...STROKE_PARAMS,
refill: 0, load: 100, dry: 70 }`). `run.mjs` ships the Photo spray default dab
image (`readBundledTipMask('wc/default-oil-large')`, 262144-byte guard) through
the page query `sprayMaskId` + `sprayMaskB64`; `readSprayDefaultMask` /
`registerSprayDefaultProbeMask` decode and register it before the first stroke
(loud throws: half-travelled pair, foreign id, wrong length, refused
registration), and the scene throws `photo-tips: the Photo spray dab image is
not registered` when `resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID) === null`.
Baseline: `baselines/photo-tips.json` recorded from `run.mjs --gate photo-tips
--scenario photo-tips` ONLY (`compare.mjs photo-tips` exits 0). Rows
(seven):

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
- `jitter` (quick 261229-m9x) — the optional rotationJitter / opacityJitter
  fields, deterministic equalities ONLY (no wall-clock bar): arms `base`
  (equals the colour-position arm), `rotationJitter 1`, `opacityJitter 1`,
  `both (run 1)`, `both (run 2)`, `rotationJitter 0`, `opacityJitter 0`;
  `rotationDiffers`, `opacityDiffers`, `bothDiffers`, `bothStable`,
  `bothReplayEquals` (adapter replay of the both-fields bag with its
  recorded tipColors equals the live arm), `zeroRotationDiffers`,
  `zeroOpacityDiffers`, `callCountsEqual` (every arm's `sourceCalls` equals
  base), `callsMatchLength` (`tipColors.length === sourceCalls` per arm);
  digests and right-band colour sums recorded as evidence.
- `penPrint` (quick 261230-suy) — Pen 1B photo reveal: a plain Pen 1B stroke
  (`brushId: 'pen'`, `tool: 'photoPrint'`) over a synthetic photo base
  (`engine.setPhotoBase(photoBaseCanvas, 1)` — left half red, right half blue,
  the same boundary as the source, restored with `setPhotoBase(null)` at the
  end). The live arm (engine-direct, the live queue cadence) equals the adapter
  replay digest (`digestsEqual`, `liveDigest === replayDigest`); `left` red
  share > blue share and > 0, `right` blue share > red share and > 0, `far`
  blank rect all sums zero within `fieldZeroMax` — the neutral print gather
  reveals the photo through the Pen 1B tip.
- `revealDabScatter` (quick 261230-suy) — reveal+dab: the same Pen 1B
  `photoPrint` stroke with the bag `{ count: 5, spread: 0.5, sizeJitter: 0.4 }`
  and a counting tip colour source (`() => BLENDER_MIX_RED`). `scatterDigest`
  equals the adapter replay of the recorded `{ photoTips, tipColors }` pair
  (`scatterEqualsReplay`, `replayDigest === scatterDigest`), the replay is
  stable (`replayStable`, `replayDigestB === replayDigest`) and the scatter
  differs from the bag-less single-tip stroke (`scatterDiffersFromSingle`,
  `singleDigest !== scatterDigest`); `sourceCalls > 0`,
  `tipColorsLength === sourceCalls` (one colour read per emitted tip).

Thresholds live in the capture and are echoed in `harness.test.ts`
(`fieldZeroMax: 0.000001`, `leftRedShareMin: 0.49`, `rightBlueShareMin: 0.45`,
`leftColourMin: 2380`, `rightColourMin: 13580` — re-derived at about half of
the measured capture after the dab-image look change: left red share 0.9872,
right blue share 0.9095, left colour sum 4774.06, right colour sum 27169.78;
never loosened to pass).

## Neutral identity

Bag absent = zero extra rng draws, no `photoTips` / `tipColors` key on decode,
no default dab image without a bag, the single-tip path unchanged:
- a 3-field bag draws in the fu7 order byte-identical (no optional draw);
- a bag-absent stroke is byte-identical everywhere (no default mask without a
  bag) — `blender`, `neutral-identity`, `watercolor-50 --size 1080` baselines
  stay byte-identical (the baselines git check only allows `photo-tips.json`
  changed);
- v17 AQTL bodies still decode (optional fields absent);
- the default colour mode is normal — a Medium paints exactly as before.

## Seams and files

| Concern | File |
| --- | --- |
| Colour modes + accordions | `app/src/components/physic-paint/view/aquarelleAutoColor.ts` (`aquarellePhotoSprayEnabled`, `setAquarellePhotoSprayEnabled`, `aquarelleDabBrushEnabled`, `setAquarelleDabBrushEnabled` — the independent toggle, `aquarelleColorMode` — four modes, `cycleAquarelleColorMode` — 4-step R, `aquarelleAutoColorAccordionCollapsed`, `aquarelleAccordionIdForColorMode`), `view/PhysicsPaintAutoColorMenu.tsx` (menu-only wrapper), `view/PhysicsPaintAutoColorPanels.tsx` (shared panels, `activateAutoColorMode`, `autoColorSprayDisabled`, `AutoColorPanel`, `PhotoRevealPanel`, `PhotoSprayPanel`, `AUTO_COLOR_SUB_TAB_LABELS` — four labels), `view/RightPanelColorModesTab.tsx` (sidebar Color-tab sub-tab variant, `COLOR_MODE_TAB_IDS = ['color','auto','reveal','spray']`), `view/ForegroundBackgroundSwatch.tsx` (FG thumb trigger `data-auto-color-trigger` / `data-color-source` ∈ manual\|canvas\|photo\|reveal\|spray) |
| Bag + constants | `packages/efx-watercolor/src/payload/toStudioStroke.ts` (`AquarellePhotoTips`, `copyPhotoTips`, `PHOTO_TIPS_COUNT_MIN`, `PHOTO_TIPS_COUNT_MAX`, `PHOTO_TIPS_MAX_COLORS`, `PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'`, `toStudioStroke`) |
| Codec validation | `packages/efx-watercolor/src/payload/codec.ts` (`isValidPhotoTips` optional jitter fields, `isValidTipColors`, pair present-iff, fresh clones) |
| Brush gating + default dab image | `packages/efx-watercolor/src/playground/brushBridge.ts` (`normalizePhotoTips`, default mask attach in `resolveStrokeBrush`, `isBristleResponseId`, `isWatercolorResponseId`, `isDabBrushResponseId`), `bristles.ts` (`WATERCOLOR_RESPONSE_IDS`), `brushes.ts` (`Brush.photoTips`) |
| Projected dab + pigment | `packages/efx-watercolor/src/playground/Engine.ts` (tip loop, presence-gated rotation/opacity jitter draws, `setTipColorSource`, `tipPigmentFor`, `coverRect` spread) |
| Replay feed | `packages/efx-watercolor/src/adapter/engineAdapter.ts` (`resolveTipColorFeed`, configure install/clear) |
| App state + UI | `app/src/components/physic-paint/view/aquarelleRecordState.ts` (`aquarellePhotoTips`, `setAquarellePhotoTips`, `aquarellePhotoTipsAvailable`, `registerAquarellePhotoTipSourceSink`, `pushAquarellePhotoTipSource`, `AQUARELLE_PHOTO_TIPS_DEFAULTS`, `resetAquarelleDabBrushDefaults`, the per-response dab memory — `AquarelleResponseMemoryEntry.dabBrushEnabled` + `.photoTips`), `view/AquarelleGlobalsPanel.tsx` (Paint-tab "Dab brush" group — `aquarelle-param-group-dabBrush`, `aquarelle-dab-brush-toggle`, five GlobalSliders bound to `aquarellePhotoTips`), `PhysicsPaintAutoColorPanels.tsx`, `PhysicsPaintAutoColorMenu.tsx`, `RightPanelColorModesTab.tsx` |
| Availability + press seam + recording | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (`handleAquarellePhotoTipsPress` — dab gate pushes `pushAquarellePhotoTipSource(() => null)`, photo sampler for spray, `photoTipsPhotoAvailable` memo echo), `view/PhysicsPaintStudioView.tsx` (`onPhotoTipsPress`), `engine/AquarelleCanvasLayer.tsx` (v flip, `strokeTipColors`, `applyLiveConfig` five-field bag bound when `sprayEnabledForSelection \|\| dabEnabledForSelection`, `setPhotoSprayArmed(sprayEnabledForSelection)` spray-only, all-or-nothing pair) |
| Carriers | `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`, `roto/physicsPaintRotoDuplicateScript.ts`, `roto/physicsPaintRotoPlayScriptController.ts` (`copyPhotoTips`); fresh-copy rule (quick 261230-mz4): `copyPhotoTips` + `[...tipColors]` in `cloneAquarelleEventForScript` / `replaceClipboardFromPersisted` (`roto/physicsPaintRotoScriptClipboard.ts`, `cloneEngineForScript`) and `withAquarelleReplayGrid` (`roto/aquarelleReplayGrid.ts`, `cloneEngine`, both return sites) — the copies own the bag + array |
| Roto + AQTL | `roto/physicsPaintRotoScriptSchema.ts`, `performance/scriptTimelineCodec.ts` (v18) |
| Default dab asset | `app/src/assets/brush-tips/oil-large.mask` (262144 bytes), `manifest.json` (`wc/default-oil-large` "Oil Large"), `scripts/gen-bristle-solid-mask.mjs` |
| Probe | `probe/medium-engine/probe.ts` (`readSprayDefaultMask`, `registerSprayDefaultProbeMask`, jitter row, `penPrint` / `revealDabScatter` rows with `setPhotoBase(photoBaseCanvas, 1)`), `run.mjs` (`sprayMaskId`/`sprayMaskB64`), `baselines/photo-tips.json`, `harness.test.ts` (`medium-engine probe — photo-tips scenario`) |
| Tests | `payload/photoTips.test.ts`, `playground/brushBridge.test.ts`, `playground/enginePhotoTips.test.ts`, `adapter/engineAdapter.test.ts`, `view/aquarelleAutoColor.test.ts`, `view/PhysicsPaintAutoColorMenu.test.ts`, `view/RightPanelColorModesTab.test.ts`, `view/aquarelleRecordState.photoTipsRecord.test.ts`, `view/aquarelleRecordState.sessionMemory.test.ts` (the mz4 per-response dab describe), `view/AquarelleGlobalsPanel.test.ts`, `view/aquarelleParamVisibility.test.ts`, `view/PhysicsPaintRightPanel.test.ts`, `PhysicsPaintStudio.test.ts`, `roto/physicsPaintRotoScriptSchema.test.ts`, `performance/scriptTimelineCodec.photoTips.test.ts`; mz4 round trips: `roto/physicsPaintRotoDuplicateScript.test.ts`, `roto/physicsPaintRotoPlayScriptController.test.ts`, `roto/physicsPaintRotoScriptClipboard.test.ts`, `performance/studioScriptSnapshotCodec.test.ts`, `roto/aquarelleReplayGrid.test.ts` (fresh-copy) |
