---
name: efx-paint-auto-color
description: EFX Studio Auto-color — press-time colour sampling for the brush (palette toggle, 2/4/16 px grid, Canvas vs Photo sample source, persisted prefs), the photo colour-reference law (a PAINTED photo placement: where the sheet has no pigment the placement's graded SOURCE pixel answers — createPlacementPickSampler — for the picker and the Auto-color canvas source, paint on top still wins; the Auto-color Photo source reads the colour-reference placement source where the placement has a pixel; the document Photo Reference sampler createPhotoPickSampler, photoPixelAt, source-image pixels × the track colour grade, transparent photo pixel = no photo pixel), the per-key photo designation chain (aquarellePhotoDesignation map, DOCUMENT_PHOTO_DESIGNATION sentinel 0, first placement default), continuous re-sample (coalesced pointer events, per-sample live pigment, colour merge lerp, colorStops), and the pick/pipette seam. Keywords: auto-color, auto color, autocolor, sample color at press, grid sample, 2 4 16 px, sampleAquarelleStackColorGrid, aquarelleAutoColorEnabled, aquarelleAutoColorGridPx, aquarelleAutoColorSource, canvas source, photo source, painted placement composite, painted image colour, createPhotoPickSampler, createPlacementPickSampler, placementSampler, placementFromPhotoEvent, photoPicker, photoSampler, designated photo, colour reference, getColourReferencePhotoEvent, colour grade, hue, saturation, contrast, exposure, aquarellePhotoPick, aquarellePhotoDesignation, pick, pipette, eyedropper, live pigment, continuous re-sample, re-sample, autoColorResamplePx, autoColorResampleDue, coalesced events, getCoalescedEvents, onSamplePigment, setAquarelleLiveSampleColor, per-sample pigment, pigFrom, pigTo, ramp, colour merge, blend, lerpAutoColorHex, colorStops, pushAquarelleColorStop, registerAquarelleColorStopSink, pendingSampleCount, resolveStrokeColorFeed, uPigmentStep, bristleCarrierCoeffs, bristle carrier step, pigment step, photo reveal mode, aquarellePhotoRevealEnabled, cycleAquarelleColorMode, aquarelleColorMode, colour mode cycle, mode exclusivity, hold to show photo, aquarellePhotoPeekHeld, ForegroundBackgroundSwatch, ImagePlus, SprayCan, Image, 288 px menu, photoPrint, resolvePhotoReferencePlacementAt, photoBaseReference, printPress, PRINT_PRESS_FULL, uEdgePress, accordion, accordions, aria-expanded, data-open, data-accordion, Color accordion, Auto color accordion, Photo reveal accordion, Photo spray accordion, collapsed meta, FG thumb trigger, foreground thumb, data-auto-color-trigger, aria-haspopup, one background, menu wrapper, PhysicsPaintAutoColorMenu, PhysicsPaintAutoColorPanels, activateAutoColorMode, autoColorSprayDisabled, AUTO_COLOR_SUB_TAB_LABELS, RightPanelColorModesTab, Color modes tablist, sidebar Color sub-tabs, data-color-mode, top-pane label follows, MiniColorPickerBody, photoRevealOpacity, normalizeAutoColorPhotoRevealOpacity, aquarellePhotoRevealOpacity, setAquarellePhotoRevealOpacity, Photo opacity, photoRevealFollowOpacity, photoRevealFollowOpacityPercent, Default reset, photo tips, Photo tips, photo spray, Photo spray, photoTips, tipColors, rotationJitter, opacityJitter, tip colour source, four-accordion dropdown, four colour modes, Photo spray accordion, Dab brush, dab brush, dab brush toggle, aquarelle-param-group-dabBrush, aquarelle-dab-brush-toggle, AquarelleGlobalsPanel, aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled, isDabBrushResponseId, isWatercolorResponseId, WATERCOLOR_RESPONSE_IDS, photoSprayArmed, setPhotoSprayArmed, dab record gate, dab per response, per-response dab memory, response session memory, AquarelleResponseMemoryEntry, AQUARELLE_PHOTO_TIPS_DEFAULTS, resetAquarelleDabBrushDefaults, first visit dab defaults, Paint-tab Reset dab defaults, scripts keep the dab, photoTips fresh copy, autoColorPhotoSourceAvailable, effectiveAutoColorSource, Photo source availability mirrors Photo spray (painted placement OR frame-resolved Photo Reference), reference-only Auto-color Photo source, aquarelleColorModeFrom, dab group locked in Photo spray only, isBristleResponseId, Pen 1B photo reveal / spray / dab, reveal + dab scatter, sprayCmdPrint. Load before touching auto-color sampling, the photo colour reference, the pick sampler, continuous re-sample, colorStops, Photo spray, or the independent Dab brush toggle.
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
- **Source 'photo'** — the colour-reference chain (UAT round 2 amends 67-UAT-2
  on the PICK PATH ONLY):
  - **A PAINTED photo placement** — its baked colour is the decal (grade +
    decal relief fold + blend + opacity), and the bake stores it in the
    sheet's transmittance where **white = no pigment**: a placement's whites
    are alpha 0 in the sheet, so the composite falls through to the paper fond
    (the artist picked the canvas colour on a white fur, 2026-12-27). The
    amendment: where the SHEET (cached base + live paint + ghost) has no
    pigment over a painted placement, the placement's **graded SOURCE pixel**
    answers (`createPlacementPickSampler` — the `createPhotoPickSampler` law:
    source image pixel through `photoPixelAt(placementFromPhotoEvent(...))`
    with the placement's hue/saturation/contrast/exposure); **paint on top
    still wins** (a pick on pigment stays the pigment). The 1×1 picker and the
    Auto-color canvas source use it as `placementSampler` (only on a
    pigment-free sheet); the Auto-color Photo source gets the colour-reference
    placement's sampler as `photoSampler` — it reads the placement source
    where the placement has a pixel (no longer identical to Canvas). A
    transparent source pixel or a point outside the rect is no placement
    pixel → the visible composite answers. (Pre-amendment: the Photo source
    passed NO photo sampler for a painted placement and read the visible
    composite everywhere — it missed the whites; the pre-bake source had read
    ~#90572E where the painted image reads #B1672F.)
  - **The document Photo Reference (the ghost)** — `createPhotoPickSampler`
    reads the SOURCE IMAGE pixel through the placement transform
    (`photoPixelAt`) at full strength, with the track's colour grade applied
    (`readImagePixelHex(..., grade)`): Hue / Saturation / Contrast / Exposure,
    the same grade the ghost preview draws. Outside the rect or on a
    transparent pixel (alpha < `PICK_MIN_ALPHA`) → null. The Background clip
    has no grade. The explicit "Document photo" row (designation 0) keeps
    this document chain — `getColourReferencePhotoEvent` returns null.
  - **Availability mirrors Photo spray** (quick 261230-rcz): ONE helper
    `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)`
    (`view/aquarellePhotoSource.ts`) — a painted photo placement
    (`listPhotoObjectRows(frame).length > 0`) OR a frame-resolved document
    Photo Reference (`resolvePhotoReferencePlacementAt(layerId, frame,
    projectWidth) !== null`), fail-closed — is shared by the render-body
    `autoColorPhotoAvailable` (fed to `photoSourceAvailable` → the
    AutoColorPanel Photo button) and the two Auto-color sampling seams (the
    press and pointermove handlers) via
    `effectiveAutoColorSource(requested, photoAvailable)`, which downgrades
    a requested `'photo'` source to `'canvas'` only when no photo source
    exists. A reference-only key (no painted placement, the document Photo
    Reference resolving at the frame) now enables the Photo source. The
    sampler (`createPhotoPickSampler(..., { includeHiddenReference: true })`)
    and the memo dep arrays are unchanged — the render body voids
    `efxPaintVersion.value` + `aquarelleStrokesRevision.value` and
    `autoColorPhotoAvailable` was already a dep of both memos; the Photo
    spray gate (`photoTipsPhotoAvailable`) is untouched.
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
changes colour — continuously (the 261111-wd6 per-sample pigment ramp) and
blended between samples (UAT round 2: coalesced pointer events, per-sample
live pigment, colour merge; the hold-step `pigStep` flag is retired).

- **Persisted pref** `autoColorResamplePx` (CSS px; 0 = OFF = the press-only
  law, byte-identical; band 0..200) in `lib/paintPreferences.ts`, hydrated and
  persisted by `view/aquarelleAutoColor.ts` (`aquarelleAutoColorResamplePx`,
  `setAquarelleAutoColorResamplePx`, `autoColorResampleDue`,
  `lerpAutoColorHex`). UI: the Re-sample row in the Auto-color menu's Auto
  color accordion (`view/PhysicsPaintAutoColorPanels.tsx` `AutoColorPanel`,
  rendered by `view/PhysicsPaintAutoColorMenu.tsx`).
- **Pointermove capture seam** (`view/PhysicsPaintStudioView.tsx`
  `onPointerMoveCapture` → `onAutoColorMoveSample`): a sibling of
  `onAutoColorSample`, runs BEFORE the engine's pointermove, with the same
  guards (Auto-color ON, Re-sample > 0, primary button, not Select mode, not
  playing, not lift / pen-eraser, not vector pen, stroke in flight).
  UAT round 2: the seam reads the **coalesced pointer events**
  (`event.getCoalescedEvents?.() ?? []`, the engine's own idiom — the browser
  coalesces pointermoves, so the dispatched event alone ran at most once per
  frame while the engine consumed every coalesced sample) and steps each
  coalesced sample `k` in the batch: distance-gated by
  `autoColorResampleDue(anchor, point, resamplePx)` (fires every N CSS px
  from the last anchor; the anchor re-sets to the coalesced point before
  sampling so a null sample keeps the colour and still re-anchors). The stop
  index is the drained sample count PLUS `k` — the coalesced sample's index
  in the batch (`pushAquarelleColorStop(hex, k)`).
- **Press-frozen pick source**: the pick source is built ONCE at press and
  held frozen for the stroke (the paint canvas snapshot is the pre-stroke
  sheet) — the stroke never samples its own paint; DOM layers (beneath /
  cached base / ghost / photo sampler / placement sampler) composite live.
- **Colour merge (UAT round 2)**: on a re-sample the sampled hex becomes the
  blend TARGET `{ from: current, to: hex }` (skipped when the hex equals the
  colour in effect); the following samples lerp
  `lerpAutoColorHex(from, to, travelled / resamplePx)` — the blend length is
  the whole gap until the next re-sample (at the next re-sample the progress
  is 1 and a new blend starts from the then-current colour). **One colour per
  pointer sample** is pushed to the live sample door
  (`setAquarelleLiveSampleColor(sample, colour)` — a WeakMap keyed by the
  coalesced event); a `colorStops` entry (`{ i, color }`, ascending i) is
  recorded only when the colour changes (`pushAquarelleColorStop(colour, k)`
  → the layer sink `stopIndex = (samples.length - pending) + offset`). The
  palette/state write (`handleActiveColorChanged` + `paintStore.setForeground`)
  is DEFERRED to stroke end via `autoColorPendingColorRef` (UAT round 1: one
  Studio re-render per stroke — SPEC risk 6, palette colour thrash); the
  recorded stroke carries optional `colorStops` only when re-sampled (absent
  stays absent; press-only / non-continuous strokes record none).
- **Per-sample live pigment (UAT round 2)**: the layer's engine callback
  `onSamplePigment(event)` (`EngineCallbacks`, `pushSample`) reads
  `getAquarelleLiveSampleColor(event)` → `pigmentFromHex` → plants `pig` on
  the queued live sample. `advanceSample` is the ONE 261111-wd6 ramp for live
  and scripted samples alike (`s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null`)
  — consecutive samples interpolate their colours, so Re-sample 1 follows the
  pointer sample to sample. A sample without a pigment keeps the base
  `this.pigment` (the press colour — the pre-ikj deposit, byte-identical).
- **Bristle carrier step law** (`uPigmentStep`, UAT round 1): the Medium
  (bristle) deposit is the reservoir's carried paint, seeded by `beginBristles`
  at stroke start and refilled from `uPigment` only at the `refill` rate — the
  shipped Medium record's **Refill 0** never refills, so a mid-stroke
  `setPigment` / per-sample pigment swap never reached the deposit. `carrierPass`
  compares `this.pigment.coeffs` by VALUE against `bristleCarrierCoeffs`
  (seeded in `beginBristles`); a change binds `uPigmentStep = 1` for that pass
  and the carrier shader recharges `carried = pigment + level * state.w` (the
  load is untouched; Blend strokes never step). With the per-sample ramp the
  carrier steps to each ramped pigment — the Medium follows the blend.
- **Replay / bake**: `resolveStrokeColorFeed` returns the per-sample
  `Pigment[]` only (the same colours the live samples carried — the latest
  stop with `stop.i <= i`, else the base colour) and the adapter passes each
  pigment through `scriptBegin` / `scriptMove`; the engine applies the SAME
  ramp law, so live = committed. (No hold-step flag: `pigStep` /
  `pigmentStep` and the 12th/9th script args are gone.)
- **Probe**: the `color-stops` medium-engine scene
  (`packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json`,
  run with `refill: 0` — the Medium record) proves segment colour, replay
  replayability and live-vs-replay digest parity — the live arm pushes
  per-sample `pig` on its queued samples (the 261111-wd6 ramp, no
  `setPigment` swap). The validation boundaries: payload `codec.ts`, Roto
  `physicsPaintRotoScriptSchema.ts`, AQTL v15 (`scriptTimelineCodec.ts`).

## Photo spray — third accordion, shares the Photo source sampler (quick 261229-fu7 / 261229-m9x)

Photo spray (`aquarellePhotoSprayEnabled`, session-only and never persisted;
the `aquarelleColorMode()` mode `'spray'` with precedence reveal > spray > auto;
the third Auto-color dropdown accordion "Photo spray" beside Auto color | Photo
reveal — bare R cycles normal -> Auto color -> photo reveal -> Photo spray ->
normal) records the per-stroke `photoTips` bag (five fields: Dabs/count 2..8,
Spread, Size jitter, Rotation jitter, Opacity jitter) + paired `tipColors`
series — `Skill("efx-paint-solid-bristle")` `references/photo-tips.md`. It does
NOT own a sampler: it reuses the Auto-color **Photo source sampler**
(`photoSourceSampler` from `buildAquarellePickSource` — the colour-reference
chain above: a painted placement's graded source pixel where it has one, else
the document Photo Reference with the colour grade). The press seam
(`handleAquarellePhotoTipsPress`) pushes that sampler through
`pushAquarellePhotoTipSource`; the engine calls it once per emitted tip (one
`readImagePixelHex` pixel per tip), and the layer records its own `tipColors`
series (one strict `#rrggbb` per tip, v flipped to the app's y-down uv, null
sample falls back to the base colour). Replay uses `resolveTipColorFeed`, never
the sampler — the photo is never re-sampled. Reference-photo availability
(`aquarellePhotoTipsAvailable`) = a painted photo placement OR a frame-resolved
Photo Reference placement; the Photo spray accordion is native-disabled when
unavailable, under Lift or on a non-bristle tip (the 9 Medium bristle
responses — the 8 surface responses + Pen 1B, `isBristleResponseId`, quick
261230-suy). Changing the Photo source law
therefore changes both Auto-color and Photo spray.

## Dab brush — the independent Paint-tab toggle (quick 261230-llr)

quick 261230-jsj shipped the Dab brush as a FIFTH exclusive colour mode; the
artist's live UAT rejected that model (quick 261230-llr). The FOUR colour
modes are restored (Solid color | Auto color | Photo reveal | Photo spray) and
the Dab brush is an INDEPENDENT, session-only toggle in the Paint tab beside
them — one switch + the five shared photo-tips sliders — usable while Solid
color or Auto color is the colour mode
(`Skill("efx-paint-solid-bristle")` `references/photo-tips.md`, section
"Dab brush — the independent Paint-tab toggle"). The stroke is the SAME
projected multi-tip `photoTips` bag and shared `aquarellePhotoTips` state as
Photo spray, drawn in the NORMAL palette colour: NO photo requirement
(`aquarellePhotoTipsAvailable` is never consulted) and NO tip colour source —
every tip keeps the stroke's base pigment.

- `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` in
  `view/aquarelleAutoColor.ts` — plain compare-then-write on its own signal,
  session-only, NEVER persisted (`persistAquarelleAutoColor` keeps its five
  keys). No colour-mode setter clears it, it clears nothing, and the R cycle
  (4 steps: normal → Auto color → Photo reveal → Photo spray → normal) never
  touches it. `deactivateAquarelleAutoColorForManualPick` leaves it untouched.
- Per-response memory (quick 261230-mz4): the dab toggle + the five
  `aquarellePhotoTips` slider values ride the RESPONSE session memory, never a
  global state — `AquarelleResponseMemoryEntry` gains `dabBrushEnabled` +
  `photoTips` (`view/aquarelleRecordState.ts`; fresh bag copy on capture,
  `aquarelleResponseEntryEqual` compares the toggle + all five fields,
  `restoreAquarelleResponseMemoryEntry` restores through the compare-then-write
  setters). A response switch or a brush-tool switch lands each response's OWN
  dab state. A first visit (`selectAquarelleTip` remembered-miss,
  `applyAquarelleBrushDefaults` memory-miss incl. `pickAquarelleMedium`) and
  the Paint-tab Reset (`resetAquarellePaintSettings`) call ONE helper
  `resetAquarelleDabBrushDefaults()` — toggle OFF + `AQUARELLE_PHOTO_TIPS_DEFAULTS`
  (Dabs 5, Spread 50 %, Size jitter 40 %, Rotation jitter 100 %, Opacity jitter
  100 %; the constant also feeds the `aquarellePhotoTips` signal initializer).
  NOT on the tool memory (`AquarelleToolMemoryEntry` unchanged). Photo spray
  shares the same per-response bag (its gates/laws unchanged). Scripts keep
  the dab on replay — every carrier copies the `photoTips` + `tipColors` pair
  fresh (`copyPhotoTips` + `[...tipColors]`; the clipboard clone
  `cloneAquarelleEventForScript` / `replaceClipboardFromPersisted` and
  `withAquarelleReplayGrid` own the bag + array instead of aliasing the source)
  and it survives AQTL v18, the snapshot codec, duplicate, the Play Script
  fallback projection and the clipboard.
- Gate (all three seams): `aquarelleDabBrushEnabled && (colorMode === 'normal'
  || colorMode === 'auto' || colorMode === 'photo') && not Lift &&
  isDabBrushResponseId(brushId, tool)` — the 9 Medium bristle responses on the
  Medium tool (`isBristleResponseId` — the 8 surface responses + Pen 1B, quick
  261230-suy), the 11 watercolor responses on the Watercolor tool
  (`isWatercolorResponseId`), any other tool false. The `'photo'` arm is the
  reveal+dab scatter: in Photo reveal a dab stroke is a `photoPrint` stroke
  that scatters `count` tips and reads the tip colour source like a brush
  stroke (`sprayCmdPrint` is false — only the spray Cmd print is the neutral
  single tip).
- UI: the Paint-tab "Dab brush" group (`view/AquarelleGlobalsPanel.tsx`,
  `data-testid="aquarelle-param-group-dabBrush"`) — `RuleSectionHeader` "Dab
  brush", one `GlobalSwitch` (`aquarelle-dab-brush-toggle`, role="switch"),
  five `GlobalSlider` rows bound to `aquarellePhotoTips` (Dabs 2..8, Spread,
  Size jitter, Rotation jitter, Opacity jitter), disabled while OFF or the
  colour mode is Photo spray (`dabModeLocked = dabColorMode === 'spray'`;
  quick 261230-suy narrowed the lock — Photo reveal leaves the dab live),
  hidden when the active tool is Lift or the response fails
  `isDabBrushResponseId`.
  There is NO fifth accordion, NO fifth sub-tab, NO `'dab'` FG cue and NO
  right-panel color-mode glyph.
- Record gate (`aquarelleRecordState.ts` snapshot): the dab arm beside the
  Photo spray arm — toggle ON in normal/auto/photo mode, not Lift,
  `isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` — NO
  availability check. Record option (a): the dab stroke records the five-field
  bag + `tipColors` = the base colour repeated (one per emitted tip) — the
  press seam `handleAquarellePhotoTipsPress` pushes
  `pushAquarellePhotoTipSource(() => null)` for the dab gate and the layer
  wrapper's null-sample fallback records `strokeBaseColor`; zero codec / Roto /
  AQTL change; replay feeds the recorded series.
- The Cmd-print pointerdown gate reads the spray-only marker `photoSprayArmed`
  (`setPhotoSprayArmed`, armed by the layer only on spray + availability +
  Medium bristle response `isBristleResponseId`) — the Cmd print retool applies
  to the spray brush only (a dab stroke under Solid color / Auto color never
  becomes a photo print; under Photo reveal the stroke IS the reveal print and
  the dab scatters it via `{ photoTips, tipColors }` — `sprayCmdPrint` stays
  false, only the spray Cmd print is the neutral single tip).

## Photo reveal mode exclusivity + peek shortcut (quick 261227-qi8)

- `aquarellePhotoRevealEnabled` (and `aquarellePhotoSprayEnabled`, 261229-orb)
  are session-only signals beside `aquarelleAutoColorEnabled` in
  `view/aquarelleAutoColor.ts` (default OFF, never persisted —
  `persistAquarelleAutoColor` never reads them); `aquarelleDabBrushEnabled`
  (261230-llr) is an INDEPENDENT session-only toggle — NOT a colour mode, not
  cycled, cleared by nothing (see the Dab brush section). Bare R cycles the
  FOUR paint colour modes — normal → Auto-color → Photo reveal → Photo spray →
  normal — (`cycleColorMode` Studio action → `cycleAquarelleColorMode`;
  `aquarelleColorMode()` reads the active mode `photo` | `spray` | `auto` |
  `normal`, precedence reveal > spray > auto; entering Auto-color persists,
  entering reveal / spray stays session-only; entering spray clears reveal and
  turns Auto-color OFF + persists once when it was ON; turning Auto-color ON
  clears reveal and spray).
- The reveal stroke is the photo-print stroke — tool `'photoPrint'`
  (quick 261228-fmr), not the Blend: `aquarelleStrokeTool()` returns
  `'photoPrint'` (lift untouched) and the engine deposits the frame's
  photo-base pixel (`setPhotoBase`) through the Medium tip shape / pressure /
  relief with the authored pen-pressure print alpha (`uEdgePress` +
  `printPress`, `PRINT_PRESS_POW = 2`). The recorded identity is AQTL v15
  tool code 5. The reveal photo source is the document photo reference first
  (`resolvePhotoReferencePlacementAt` → one `AquarellePhotoSourcePlacement`;
  the Visibility switch never gates) with the recorded placements as the
  fallback; every bake path binds the same base via the `photoBaseReference`
  bake option (no synthetic photo event).
- **Four-accordion Auto-color menu (quick 261229-srh; 261230-7c0; 261230-llr
  restores four)** —
  `view/PhysicsPaintAutoColorMenu.tsx` (menu-only, returns null while closed)
  renders, mounted beside the tools-rail FG colour thumb, the Auto-color menu
  (`role="menu"`, aria-label "Auto-color options"). The
  `.physics-paint-auto-color-menu` wrapper is positioning/width only
  (absolute, left calc(100% + 10px), top 50% translateY(-50%), z-index 80,
  width 288px) — ONE background: the card is the single visible surface. The
  menu renders ONE
  `.physics-paint-auto-color-accordions` card (flex column, background
  #1a222c, border 1px solid #2a3540, border-radius 10 px, overflow hidden)
  holding four `.physics-paint-auto-color-accordion` roots in the fixed order
  Color | Auto color | Photo reveal | Photo spray (`data-accordion`
  = 'color' | 'auto' | 'reveal' | 'spray'; `data-open` = 'true' while
  expanded, else 'false'; sibling `border-top: 1px solid #2a3540`). Each
  summary is a
  `<button type="button" class="physics-paint-auto-color-accordion-summary">`
  (36 px row, padding 0 10 px, font-size 12 px, weight 600, color #7e8894
  -> #ffffff when open, `aria-expanded`, disabled by the component lock)
  with the label in `.physics-paint-auto-color-accordion-label` and the
  trailing 12 px `ChevronDown` (rotates 180deg when open); the panel opens on
  a CSS grid `0fr -> 1fr` 220 ms transition. Leads: Color a 14 px
  foreground-colour dot + the hex in `.physics-paint-auto-color-accordion-meta`
  while collapsed; Auto color `Image` #f59e0b; Photo reveal `ImagePlus`
  #38bdf8; Photo spray `SprayCan` #a78bfa.
  Opening an accordion activates
  its mode — Color → `deactivateAquarelleAutoColorForManualPick`; Auto color
  → `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()`;
  Photo reveal → `setAquarellePhotoRevealEnabled(true)` only (session-only,
  never persists, stored Auto-color state untouched); Photo spray →
  `setAquarellePhotoSprayEnabled(true)` (session-only, clears reveal and
  turns Auto-color OFF + persists once when it was ON; the accordion is
  native-disabled when Photo spray is unavailable, under Lift or on a null /
  non-bristle tip — the 9 Medium bristle responses, the 8 surface responses +
  Pen 1B, `isBristleResponseId`). The active accordion mirrors
  `aquarelleColorMode()`
  through `aquarelleAccordionIdForColorMode`; clicking the OPEN accordion
  collapses it (the mode stays active) through the transient
  `aquarelleAutoColorAccordionCollapsed` signal (never persisted, never
  hydrated, reset by `setAquarelleAutoColorMenuOpen(true)`); clicking another
  clears the collapse and activates its mode. Panels: Auto color — captions
  'Sample size' / 'Sample source' over the `physics-paint-auto-color-segmented-track`
  equal segments (active #365ed6; a segmented option click keeps the menu
  open), plus the Re-sample stepper (disabled only by the component
  `disabled` / source unavailable); the Photo segment is native-disabled
  with title `No photo script on this key` only when `photoSourceAvailable`
  is false — true for a painted placement OR a frame-resolved document Photo
  Reference (quick 261230-rcz: a reference-only key enables the Photo
  source); Photo reveal — the Photo opacity row +
  full-width Default reset; Photo spray — the 261229-fu7 spray sliders (dabs,
  spread, size / rotation / opacity jitter) AND — orb 2 (2026-12-29) — the
  SAME shared Photo opacity row + Default reset (Cmd + drag on the spray
  brush is a plain photo print at this opacity; the row and reset read/write
  `aquarellePhotoRevealOpacity`); Color — the
  inline `MiniColorPickerBody`
  (HSV box 116 px, radius 8 px + hue strip; a pick sets
  `paintStore.setForeground` and calls the Studio `onManualColorChange`
  seam — deactivate Auto-color + set colour). All SliderSteppers pass
  `studioBar`. The old moi mode
  switch is removed (no `role="switch"`, no checkbox input). The trigger is
  the tools-rail FG colour thumb (`ForegroundBackgroundSwatch`: the FG button
  toggles `aquarelleAutoColorMenuOpen`, `data-auto-color-trigger`,
  `aria-haspopup="menu"`, `aria-expanded`, natively disabled by rail disabled
  OR `operationInFlight`; never opens MiniColorPickerPopover — the BG square
  keeps its mini picker) and it only opens/closes the menu (2026-12-28 artist
  fix — a click never changes the paint colour mode: Photo reveal stays ON,
  Auto-color ON stays ON; the mode changes come from the accordions, the
  sidebar Color sub-tabs, bare R or a manual colour pick); bare R, shortcuts
  help and Escape / outside-click close are unchanged (while open a
  capture-phase pointerdown outside the menu, and not on the
  `data-auto-color-trigger` thumb, closes it). FG thumb `data-color-source` =
  manual | canvas | photo | reveal | spray (precedence reveal > spray >
  auto > manual); titles: `Foreground color — click to open the
  Auto-color menu; press X to swap, D to reset` / `Auto-color (canvas) —
  click to open the Auto-color menu` / `Auto-color (photo) — click to open
  the Auto-color menu` / `Photo reveal — press R to return to paint` /
  `Photo spray — press R to return to paint`.
- **Sidebar Color-tab sub-tab variant (261230-7c0)** —
  `view/RightPanelColorModesTab.tsx` (hook-free) replaces the bare
  `RightPanelColorTab` mount in the right-sidebar Color tab (and the detached
  Color-tab sheet): one `role="tablist"` "Color modes"
  (`.physics-paint-options-tabs.physics-paint-color-mode-tabs`) with four
  labelled `role="tab"` buttons in order Solid color | Auto color | Photo
  reveal | Photo spray (`data-color-mode`, `aria-selected`, `aria-label`/
  `title` = `AUTO_COLOR_SUB_TAB_LABELS`, class `physics-paint-options-tab
  physics-paint-color-mode-tab` + `active`). 261230-7c0 UAT round 1 (artist):
  the row wears the sidebar tab chrome (full-width rounded-top tabs, active
  tab connected to the panel below). Round 2: text-only — the
  mode glyphs moved into the parent top-pane Color tab
  (`PhysicsPaintRightPanel` — 14 px foreground dot
  `physics-paint-auto-color-color-dot` for Solid color, `Image` #f59e0b,
  `ImagePlus` #38bdf8, `SprayCan` #a78bfa,
  `gap: 4px` via
  `.physics-paint-tab-top-color`); the tab chrome external borders (strip
  rule + active tab outline + content card) read muted white #b0b0b0 for
  every tab group EXCEPT the sub-tab variant (keeps #696d72) — round 4: the
  round-3 orange hover tint on the tab chrome was removed. Round 5: the
  sub-tab variant drops its per-tab border box — flat text labels on the
  strip hairline, the SELECTED sub-tab label reads orange #f5a623
  (`.physics-paint-options-tab.physics-paint-color-mode-tab.active` border
  transparent + orange text). Round 6: the row packs to the top of the Color
  tab card — 5 px top (`padding-top`), no strip hairline (`border-bottom: 0`
  on `.physics-paint-color-mode-tabs`), 10 px under the row (`.physics-paint-
  options-tab-panel:has(.physics-paint-color-mode-tabs)` gap override).
  Round 7: strip height 18 px, sub-tab button height 20 px.
  No
  collapse: the active sub-tab follows
  `aquarelleAccordionIdForColorMode(aquarelleColorMode())` and clicking an
  inactive sub-tab calls `activateAutoColorMode(id)` (the accordion-summary
  activation law — clicking the active sub-tab is a no-op, no persist); the
  spray sub-tab wears `autoColorSprayDisabled(disabled)`. One
  `role="tabpanel"` (`.physics-paint-color-mode-panel`, aria-label = active
  label) renders ONLY the active panel: Solid color → `RightPanelColorTab`
  (opacity
  = aquarelle load), Auto color → `AutoColorPanel(photoSourceAvailable)`,
  Photo reveal / Photo spray → their panels (`photoRevealFollowOpacity`). The
  top-pane sidebar tab label AND its leading mode glyph follow the active
  sub-tab (Solid color | Auto
  color | Photo reveal | Photo spray — `PhysicsPaintRightPanel` render-body
  reads of
  the four mode signals, 38-11 bypass). The shared panels live in
  `view/PhysicsPaintAutoColorPanels.tsx` (`AutoColorPanel`,
  `PhotoRevealPanel`, `PhotoSprayPanel`, `activateAutoColorMode`,
  `autoColorSprayDisabled`, `AUTO_COLOR_SUB_TAB_LABELS`) — one panel
  implementation mounted in the menu and the sidebar.
- **Paint-tab dab group lock (quick 261230-rcz; narrowed spray-only quick
  261230-suy)** — the Paint tab's "Dab brush" group
  (`view/AquarelleGlobalsPanel.tsx`) is native-disabled in Photo spray ONLY
  (`dabModeLocked = dabColorMode === 'spray'`; toggle + five sliders, the
  row-wrapper title `Photo spray — the spray uses the dab with photo colour`,
  the dab state untouched — the Photo reveal arm and its title are removed:
  in Photo reveal the dab is live and scatters the reveal print). The
  precedence is the ONE `aquarelleColorModeFrom(reveal, spray, auto)` and the
  panel subscribes to the three mode signals with narrow reads. The law and
  the exact title live in `Skill("efx-paint-solid-bristle")`
  `references/photo-tips.md` (colour-modes + Dab brush sections).
- **Photo opacity row + Default reset (quick 261228-qv5)** — the Photo reveal
  accordion hosts a `SliderStepper` (with `studioBar`) label "Photo opacity",
  ariaLabel "Photo reveal opacity override", min 0, max 100, step 1,
  precision 0, disabled only by the component `disabled` prop; onChange sets
  `aquarellePhotoRevealOpacity` with no save, onCommit calls
  `persistAquarelleAutoColor`; the full-width 28 px `Default` reset button
  returns to follow (null) and persists, disabled while already following;
  the Photo spray accordion carries the SAME shared Photo opacity row +
  Default reset.
  Pref `photoRevealOpacity` (0..100 integer percent or null = follow the
  compositing setup, the default) in `lib/paintPreferences.ts` with
  `normalizeAutoColorPhotoRevealOpacity` (non-number / non-finite → null, else
  clamp 0..100 rounded); signal `aquarellePhotoRevealOpacity` +
  compare-then-write `setAquarellePhotoRevealOpacity` in
  `view/aquarelleAutoColor.ts`, hydrated by `hydrateAquarelleAutoColorOnce`
  and persisted by `persistAquarelleAutoColor`. While following the slider
  shows the Studio's `photoRevealFollowOpacity` —
  `photoRevealFollowOpacityPercent` (`view/aquarellePhotoSource.ts`): the
  resolved reference placement opacity percent rounded first, else the last
  recorded placement percent rounded, else null (shown as 0). The override
  is the print alpha — photo opacity acts like brush opacity (2026-12-29):
  the print source is the FULL-opacity photo (`photoPrintBasePlacements`)
  and the percent rides `setPhotoBase`'s opacity / the bake's
  `photoBaseOpacity` (see `Skill("efx-paint-photo-placement")`).
- The rail colour-source thumb (`ForegroundBackgroundSwatch`: the FG square
  is the colour-source thumb AND the Auto-color menu trigger — 261230-7c0:
  `data-auto-color-trigger`, `aria-haspopup="menu"`, `aria-expanded`, it
  toggles `aquarelleAutoColorMenuOpen` and never opens MiniColorPickerPopover;
  the BG square keeps its mini picker. Manual = FG square; Auto-color canvas
  OR photo = `Image` #f59e0b; Photo reveal = `ImagePlus` #38bdf8; Photo spray
  = `SprayCan` #a78bfa; precedence reveal > spray > auto > manual;
  `data-color-source` = manual | canvas | photo | reveal | spray; the
  title
  names the mode — `Photo reveal — press R to return to paint` / `Photo
  spray — press R to return to paint`).
- `deactivateAquarelleAutoColorForManualPick` also clears reveal and spray
  first (no pref write when Auto-color is OFF; when Auto-color is ON it
  persists once as before; the Dab brush toggle is left untouched).
- Turning Auto-color ON through `setAquarelleAutoColorEnabled(true)` (the
  Auto color accordion, the sidebar Auto color sub-tab, or bare R) clears the
  reveal BEFORE the compare-then-write early return, so it always returns to
  paint mode.
- While reveal is ON both Auto-color seams return early
  (`handleAquarelleAutoColorSample` after its `aquarelleAutoColorEnabled`
  guard, `handleAquarelleAutoColorMoveSample` after its guard) so no live
  pigment is pushed.
- Toggling reveal never changes the persisted `autoColorEnabled` pref (paint
  mode comes back as it was).
- The FG thumb shows Photo reveal through its `data-color-source` (`reveal`) +
  `ImagePlus` #38bdf8 glyph and the title `Photo reveal — press R to return to
  paint`; hold H shows the photo reference first then the recorded placements
  (see `Skill("efx-paint-photo-placement")`).

## Seams

| Concern | File |
| --- | --- |
| Auto-color state + persistence | `view/aquarelleAutoColor.ts`, `lib/paintPreferences.ts` |
| Grid sampler + stack sampling | `view/aquarelleColorPicker.ts` (`sampleAquarelleStackColorGrid`, `sampleAquarelleStackColor`, `placementSampler`), `PhysicsPaintStudio.tsx` (`handleAquarelleAutoColorSample`, `handleAquarelleColorPick`) |
| Photo sampler | `view/aquarellePhotoPick.ts` (`createPhotoPickSampler`, `createPlacementPickSampler`, `placementFromPhotoEvent`, `photoPixelAt`, `readImagePixelHex`, `rgbaToHex`, `PICK_MIN_ALPHA`) + `roto/physicsPaintReferenceColorGrade.ts` (`applyReferenceColorGrade`) |
| Designation | `view/aquarellePhotoDesignation.ts` (`getColourReferencePhotoEvent`) |
| Palette UI | `RightPanelColorModesTab.tsx` (sidebar Color sub-tabs: Solid color / Auto color / Photo reveal / Photo spray + the active panel), `RightPanelColorTab` (HSV picker panel), `PhysicsPaintAutoColorPanels.tsx` (shared `AutoColorPanel` — Sample size / Sample source / Re-sample row, `PhotoRevealPanel`, `PhotoSprayPanel`, `activateAutoColorMode`, `autoColorSprayDisabled`, `AUTO_COLOR_SUB_TAB_LABELS`), `PhysicsPaintAutoColorMenu.tsx` (FG-thumb four-accordion menu), `AquarelleGlobalsPanel.tsx` (Paint-tab "Dab brush" group — `aquarelle-param-group-dabBrush`, `aquarelle-dab-brush-toggle`, five `GlobalSlider` rows bound to the shared `aquarellePhotoTips` state) |
| Continuous re-sample | `view/aquarelleAutoColor.ts` (`aquarelleAutoColorResamplePx`, `autoColorResampleDue`, `lerpAutoColorHex`), `PhysicsPaintStudio.tsx` (`handleAquarelleAutoColorMoveSample`, `handleAquarelleAutoColorStrokeEnd`), `view/PhysicsPaintStudioView.tsx` (`onPointerMoveCapture`), `view/aquarelleRecordState.ts` (`registerAquarelleColorStopSink`, `pushAquarelleColorStop`, `setAquarelleLiveSampleColor`, `getAquarelleLiveSampleColor`), `engine/AquarelleCanvasLayer.tsx` (`onSamplePigment`, `pendingSampleCount`, `colorStops` recording) |
| Per-sample live pigment | `packages/efx-watercolor/src/playground/Engine.ts` (`EngineCallbacks.onSamplePigment`, `pushSample` `pig`, `advanceSample` ramp) |
| `colorStops` payload + replay | `packages/efx-watercolor/src/payload/codec.ts`, `toStudioStroke.ts`, `adapter/engineAdapter.ts` (`resolveStrokeColorFeed`), Roto `physicsPaintRotoScriptSchema.ts`, AQTL v15 `performance/scriptTimelineCodec.ts` |
| `color-stops` probe | `packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json` (rows `segmentColour`, `replayDigest`, `liveVsReplay`) |
| Tests | `aquarelleAutoColor.test.ts`, `aquarellePhotoPick.test.ts` (document reference + placement source sampling + grade), `aquarellePhotoDesignation.test.ts`, `aquarelleColorPicker.test.ts`, `PhysicsPaintStudio.test.ts` (pick-deps + painted-placement + coalesced seam pins), `aquarelleRecordState.colorStopsRecord.test.ts`, `scriptTimelineCodec.colorStops.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `packages/efx-watercolor/src/payload/colorStops.test.ts`, `engineAdapter.test.ts`, `engineScriptPigment.test.ts` |
| Photo reveal + peek | `view/aquarelleAutoColor.ts` (`aquarellePhotoRevealEnabled`, `aquarellePhotoSprayEnabled`, `aquarelleDabBrushEnabled`, `setAquarelleDabBrushEnabled` — independent session-only toggle, `cycleAquarelleColorMode`, `aquarelleColorMode`, `deactivateAquarelleAutoColorForManualPick` clears reveal / spray first, leaves the dab toggle untouched), `view/physicsPaintStudioKeyboard.ts` (`cycleColorMode`), `PhysicsPaintStudio.tsx` (`handleCycleColorMode` + the two reveal guards), `view/aquarelleRecordState.ts` (`aquarelleStrokeTool` → `'photoPrint'`, `aquarelleStrokeParams`, `getAquarellePhotoEventsBefore`, `getAquarellePhotoPrintStrokesForFrame`), `engine/AquarelleCanvasLayer.tsx` (`applyLiveConfig` + `handleVectorCommit` `tool: snap.tool` + `syncPhotoBase`, `setPhotoSprayArmed`), `PhysicsPaintAutoColorMenu.tsx` (FG-thumb four-accordion menu — 288 px positioning-only wrapper + one `.physics-paint-auto-color-accordions` card, Color | Auto color | Photo reveal | Photo spray (`aria-expanded`, `data-open`), leading `Image` / `ImagePlus` / `SprayCan` icons, `MiniColorPickerBody` (Color), full-width Default reset, spray sliders), `PhysicsPaintAutoColorPanels.tsx` (shared panels + `activateAutoColorMode`, `autoColorSprayDisabled`), `RightPanelColorModesTab.tsx` (sidebar Color sub-tabs + top-pane label follows the active sub-tab), `aquarelleAutoColor.ts` (`aquarelleAutoColorAccordionCollapsed`, `aquarelleAccordionIdForColorMode`), `ForegroundBackgroundSwatch.tsx` (colour-source thumb + FG-thumb menu trigger — `ForegroundBackgroundSwatch`, `data-auto-color-trigger`, `data-color-source`, `ImagePlus`, `SprayCan`, `Image` — Pipette retired), `view/aquarellePhotoPeek.ts` + `hooks/useAquarellePhotoPeek.ts` + `view/PhysicsPaintPhotoPeekLayer.tsx` (hold-to-peek), `photoPrint` recorded tool (AQTL v15 tool code 5) |
