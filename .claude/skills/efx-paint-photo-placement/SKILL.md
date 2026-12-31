---
name: efx-paint-photo-placement
description: EFX paint photo placement as a script event — the AquarellePhotoEvent payload event (kind 'photo', AQTL tag 3 / binary v12; fields blendMode, reliefDepth, colour grade), the Reference Paint handler (record placement → bake re-render, no purge), the look pipeline (stamp → colour grade → relief-shade fold shadeStampBytes with AO + presence mask → combine by coverage with blendMode), the bake photo compositor (engine dab law t_sheet x t_stamp^(1 - cover), captureCoverageFrame / combinePhotoByCoveragePixels), the commit law (plain coverage-composite — never the retired photo-under-sheet blend), per-key designation (DOCUMENT_PHOTO_DESIGNATION sentinel 0), the wireframe placeholder, delete → re-render. Keywords: photo placement, AquarellePhotoEvent, Reference Paint, photo under sheet, combinePhotoByCoveragePixels, captureCoverageFrame, reliefShade, shadeStampBytes, blendMode, reliefDepth, colour grade, applyReferenceColorGrade, AQTL v12, photoId, designation, zero-base floor, black photo holes, pow(0,0), photo reveal, photo reveal mode, aquarellePhotoRevealEnabled, hold to show photo, aquarellePhotoPeekHeld, PhysicsPaintPhotoPeekLayer, photo peek overlay, photoPrint, setPhotoBase, syncPhotoBase, resolvePhotoReferencePlacementAt, photoReferencePlacement, photoBaseReference, AquarellePhotoSourcePlacement, photoSourcePlacementSignature, printPress, uEdgePress, PRINT_PRESS_POW, PRINT_PRESS_FULL, layerStrokeActive, aEff, photoInk, photoFluid, watercolor fluid reveal, Cmd plain print, spray Cmd print, Medium print over paint, 288 px menu, AQTL v16, coverDepositPhotoFS, brushGroupOf, watercolor reveal, ForegroundBackgroundSwatch, ImagePlus, SprayCan, Image, full-opacity peek, photoRevealOpacity, photoPrintBasePlacements, photoRevealFollowOpacityPercent, photoBasePickupRaster, photoBaseOpacity, uPrintOpacity, photo opacity = brush opacity, Photo opacity, four-accordion dropdown, accordion, aria-expanded, data-open, Color accordion, Photo reveal accordion, FG thumb trigger, data-auto-color-trigger, aria-haspopup, one background, menu wrapper, PhysicsPaintAutoColorMenu, PhysicsPaintAutoColorPanels, activateAutoColorMode, autoColorSprayDisabled, AUTO_COLOR_SUB_TAB_LABELS, RightPanelColorModesTab, Color modes tablist, sidebar Color sub-tabs, data-color-mode, top-pane label follows. Detail: references/photo-placement.md (seams, files, tests, UAT). Load before touching photo placements in the script, the bake photo compositor, the colour-grade / relief look, the capture of a photo frame, or the photo-object UI. Auto-color: efx-paint-auto-color; cache → editor display: efx-paint-editor-composite.
---

# EFX Paint — photo placement as a script event

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Reference: `references/photo-placement.md` (seams,
files, tests, the 2026-12-18 UAT correction). Auto-color / colour-reference
sampling: `Skill("efx-paint-auto-color")`. Cache → editor display:
`Skill("efx-paint-editor-composite")`.

## The object

A **photo placement** is a script object, not a cache stamp: a distinguished
payload event `AquarellePhotoEvent { kind: 'photo', tick, recordedOrder,
photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth,
blendMode, reliefDepth, hue, saturation, contrast, exposure }` in
the one payload union (same shape family as Dry). It is ordered with the
strokes and Dry events by `recordedOrder` (tie: stroke → Dry → photo) and
round-trips the AQTL payload codec (tag 3, binary **v12** — the photo body
grew a blend byte (v9), `reliefDepth` (v10), hue/contrast/exposure (v11) and
`saturation` (v12); a v8 body decodes normal / depth 1, a v9 depth 1, a v10
neutral 0, a v11 saturation 0) and the timeline snapshot. The source is a
library asset (`sourceRef`) resolved at bake time;
`zoom = width / projectWidth`.

## The two write paths — both the engine's dab law

1. **Reference Paint** (the "Paint" button): `ensureAquarelleDurableBase` on
   the PRE-edit timeline → `recordAquarellePhotoPlacement({ playFrame, keyId,
   sourceRef: verdict.ref, transform: referenceTrack.transform, opacity:
   referenceTrack.opacity, projectWidth: projectCanvasWidth })` →
   `applyAquarelleTimeline(events)` (the bake re-render). No purge, no direct
   stamp, no cache upsert.
2. **Bake compositor** (`createAquarellePhotoCompositor`, the
   `compositePhotoPlacements` hook): the photo is the **BASE under the sheet**
   and a dab REPLACES it by coverage —
   `combinePhotoByCoveragePixels(sheetT, stampT, coverT, w, h)`:
   `out = toSrgb(toLinear(sheet) · toLinear(stamp)^(1 − cover/255))`, linear
   light, alpha 255. **Zero-base floor (261220-f3y):** the base byte is
   floored at `fromSRGB(1/255)` before the pow
   (`photoCoverCompositeLuts`) — an exact-zero photo byte would otherwise
   annihilate the paint (`pow(0, x) = 0` for cover < 255; GLSL `pow(0.0, 0.0)`
   undefined), leaving leaf-shaped black holes under solid acrylic. The cover
   raster is the engine's coverage field (red =
   cover byte), captured in the SAME adapter slot as the frame
   (`captureCoverageFrame` → `compositePhotoPlacements(..., coverage)`). A
   posed (`poseFrame`-deformed) frame passes `null` coverage: the
   `combinePhotoUnderSheetPixels` pigment-alpha combine
   (`sheet − min + (min/255)·stamp`) is the **fallback only**. NEVER make the
   pigment-alpha combine the primary law — it composites the photo INTO every
   dab (the artist's "premultiplied all my paint on photo", 2026-12-18 UAT).
3. **Commit** (closing Studio): plain `mergeBlend: 'coverage-composite'` —
   the SAME law as the Studio live underlay view (same zero-base floor in
   `physicsPaintRotoAlphaMerge.ts` `coverageCompositeLuts`; the live
   `displayFS` mode 4 floors too — one law, three sites). The committed base
   already carries the photo (the bake stamped it under the sheet), so the new
   dab replaces it by coverage and the photo survives only where the dab does
   not reach. The `photo-under-sheet` commit blend and its `photoStampCanvas`
   are RETIRED — never reintroduce them.
4. The Phase-66 stamp law itself is unchanged: `resolveReferenceDrawPlacement`
   → `renderReferenceStampPixels` → `composeStampPixels` (white-matted
   transmittance stamp at the placement opacity).

## The placement's look (67-UAT-2)

The compositor's per-placement stamp pipeline, in this order:
`renderReferenceStampPixels` → **colour grade** (`applyReferenceColorGrade`:
hue −180..180°, saturation −1..+1, contrast −1..+1, exposure −2..+2 EV,
neutral 0; shipped in `roto/physicsPaintReferenceColorGrade.ts`) applied to
the diffuse stamp **before** the fold → `shadeStampBytes` (the relief-shade
fold — `Skill("efx-paint-decal-relief")`) → combine by coverage with
`blendMode` (normal / screen / multiply / overlay / add; presence-masked) or
the pigment-alpha fallback. The fields are track display preferences set in
the Photo Reference modal's Compositing accordion: `opacity`, `blendMode`,
`reliefDepth` (new-track default 20 %), `hue` / `saturation` / `contrast` / `exposure`
(new-track saturation / contrast 10 %, hue / exposure 0; store setters `setPhotoReference*`, fail-closed, no undo/revision bump; a
legacy document JSON defaults every grade field to 0). The canonical photo
display encoder carries the grade so a grade-only edit rotates the save/sync
fingerprints. The ghost previews the same look (`drawReferencePlacementGraded`
for the plain ghost; `drawDecalReliefGhostPreview` for the decal relief
preview). Decal relief depth / normal / AO / the shade fold:
`Skill("efx-paint-decal-relief")`.

## Blend over the photo (quick 261227-e2b)

- The placement is the Blend's pickup canvas: on a photo frame the underlay
  base converts (the layer binds it with `basePickup = false`) and the
  pigment-free Blend dab alone selects it (`basePickupActive()`, `dabBlend`)
  — the Blend picks the photo's colours up and re-deposits them locally with
  the brush tip and relief; `photoBaseBound()` widens the Blend guard so a
  Blend runs on an untouched photo base. Pigment-bearing brushes are
  UNCHANGED on a photo frame (261220-f3y — no photo pickup).
- Bake seam: the `photoBaseRaster` bake option binds the app-supplied photo
  raster at the placement's script position through the adapter
  `setUnderlay(raster, false)` seam (cumulative active placements, cleared
  at bake start and after an ON resetSheet replay; a Blend recorded BEFORE
  the placement never picks the photo up; a missing seam fails closed) —
  live = committed. Probe `probe/medium-engine --scenario photo-blend`
  (`baselines/photo-blend.json`).
- With Ignore paint mask OFF the photo counts as the mask: `uPhotoBase`
  weights the blank-paper gate union (`cs + ba*(1-cs)`) in the 18
  gate-bearing base consumers.
- Pick path (quick 261227-ikj UAT round 2, the 67-UAT-2 amendment): the bake
  stores the photo in the sheet's transmittance (white = no pigment), so a
  painted placement's whites read alpha 0 and the pick fell through to the
  paper fond. Where the SHEET has no pigment over a painted placement, the
  1×1 picker and the Auto-color canvas source read the placement's graded
  SOURCE pixel (`createPlacementPickSampler` / `placementSampler`); paint on
  top still wins; the Auto-color Photo source reads the colour-reference
  placement source where the placement has a pixel. Law detail:
  `Skill("efx-paint-auto-color")`.

## Photo reveal mode + hold-to-peek (quick 261227-qi8; photo print 261228-fmr)

- **Photo reveal mode** — the photo-print stroke (quick 261228-fmr): the
  `aquarellePhotoRevealEnabled` session signal (default OFF, never persisted),
  reached by the bare R colour-mode cycle (`cycleColorMode` Studio action →
  `cycleAquarelleColorMode`: normal colour → Auto-color → photo reveal →
  Photo spray — 261230-7c0 UAT round 1;
  `aquarelleColorMode()` reads the active mode). While ON (active tool not lift)
  `aquarelleStrokeTool()` returns `'photoPrint'` and `aquarelleStrokeParams()`
  returns the live `aquarelleParams.value` bag unchanged
  (`PHOTO_REVEAL_BLEND_PARAMS` deleted); the engine tool `'photoPrint'`
  deposits the frame's photo-base pixel through the shipped Medium tip shape,
  pressure dynamics and relief with the authored pen-pressure print alpha —
  **full-reach pressure curve** (quick 261228-moi):
  `printPress(p) = clamp01(p / PRINT_PRESS_FULL)^PRINT_PRESS_POW` with the
  exported `PRINT_PRESS_FULL = 0.8` (`PRINT_PRESS_POW = 2`, the `ridgePress`
  precedent in `toothGate.ts`), the TS twin (`toothGate.printPress`) and the
  GLSL twin (`BRISTLE_PRINT_UNIFORMS`, `const float PRINT_PRESS_FULL` via
  `glslFloat`) sharing the constant. A firm pen press (≥ 0.8) reaches full
  print (100 % at Opacity 100), mouse/touch `simPressure` (0.9..1) prints at
  exactly 1, a light press stays faint (0.4 → 0.25, 0.2 → 0.0625), zero and
  non-finite → 0, continuous and monotone — read from the AUTHORED stroke
  pressure through `uEdgePress` (the gather's contact `uPressure` is pinned
  at 1 by `pressureLink 0`, NOT the print weight); repeated light passes
  accumulate toward opaque; replay is carried by the recorded
  `AquarellePoint.p` (no payload change; AQTL v15 then, v16 now); no pixel / no
  placement → nothing (artist ruling — no Blend fallback). Recorded identity
  AQTL v15 tool code 5 (payload codec + Roto schema fail-closed;
  `handleVectorCommit` records `tool: snap.tool`); the bake binds `setPhotoBase`
  beside `setUnderlay(raster, false)` at each stroke's cumulative
  `photoBaseBeforeStroke` snapshot; live
  `AquarelleCanvasLayer.syncPhotoBase()` is record-gated (the record gate is
  tool-based — `.tool === 'photoPrint'`, never a response/brush id, so a
  watercolor photoPrint stroke binds live and in the bake too).
- **Opacity ceiling through the stroke layer (quick 261228-moi)** —
  `layerStrokeActive(s)` admits `'photoPrint'` beside `'brush' | 'blender'`
  under the shipped gate (`!s.smoothRelief`, `edgeFade > 0 || edgeBlur > 0 ||
  motionLayerActive()`, `isBristleResponse(this.brush)`). With the layer open
  the print dab lands on the layer (`bristleLayerInk` via the print gather /
  print cover-layer variants) and the stroke-end commit merges
  `aEff = A·cover_L` (`A = 1 − clamp(edgeFade, 0, 1)`) — a strong-pressure
  pass tops out at exactly the Opacity parameter; a light press stays faint;
  repeated passes accumulate through the shipped union. The layer fallback
  marker arm (`bristleMarker`) uses the honest print marker variants
  `bristleMarkerPrintFS` / `-CornerFS` / `-OffsetFS` / `-OffsetCornerFS`
  (derived from `bristleMarkerFS` with the matching `BRISTLE_PRINT_GATHER*`,
  marker body byte-identical, no printPress factor) selected through
  `printGatherProgram` / `gatherProgram`'s print branch. Opacity 100 +
  Edge blur 0 + motion off opens no layer → the shipped direct path stays
  byte-identical.
- **Watercolor reveal (quick 261228-moi + 261228-obg)** — the `photoPrint`
  dab guard admits `brushGroupOf(this.brush) === 'watercolor'` (the 11
  watercolor presets: Round, Detail, Rigger, Flat, Hake, Filbert, Mop,
  Sponge, Spatter, Sumi, Dagger) beside the 9 Medium bristle responses
  (`isBristleResponse(this.brush)` — the 8 surface responses + Pen 1B, quick
  261230-suy, see the Pen 1B bullet below); `photoPrintBound()` applies to
  every response. A watercolor photoPrint dab
  at Body 0 deposits the photo coefficient pair **source-over** in
  absorbance-coefficient space through `photoInk` (dispatched in `eachDab`
  ahead of `brushInk`, after the `coverAmount > 0` arm): per-dab alpha
  `a = 1 − exp(−amount·m)` (amount = the dab's own ink amount, m = the
  footprint mask) — attenuate the ink by `(1 − a)` via `bodyCoverFS` (`uShape
  1`, `uAmount 1`, `uDensity amount`, blend `ZERO / ONE_MINUS_SRC_COLOR` on
  `this.ink.read`) then add the photo pair × `a` via `coverDepositPhotoFS`
  (`uAmount 1`, `uDensity amount`, blend `ONE / ONE` on `this.ink.read`,
  `uPrintA` / `uPrintB` on units 14/15 sampled at `vUv` behind the presence
  gate `step(1.0 / 255.0, texture(uPrintB, vUv).a)`, scatter lane 0). The
  accumulated alpha `1 − exp(−Σ amount·m)` is bounded at 1 — repeated passes
  converge to the photo colour, never black; **no printPress factor** on the
  watercolor path. The additive Body-0 stamp is removed (clean break —
  `drawStamp` is the shipped pigment stamp again, no photo selection, no
  uPrint binds); Body > 0 keeps `coverageDeposit` → `coverDepositPhotoFS`
  unchanged (`a = uAmount·(1 − e^(−uDensity·m))`); `bodyCoverFS` /
  `coverMaskFS` unchanged; the wet gate keeps excluding `dabPhotoPrint`
  unless the watercolor fluid reveal is armed — the normal watercolor
  photo-print press; the Cmd-held press is the plain print (next bullet); the
  watercolor context keeps no Opacity / Edge blur rows.
- **Pen 1B photo reveal (quick 261230-suy)** — the `photoPrint` dab guard now
  reads `isBristleResponse(this.brush)`: Pen 1B joins the 8 Medium surface
  responses beside the 11 watercolor presets (`SURFACE_BRISTLE_RESPONSE_IDS`
  stays the 8 surface responses — Pen 1B's `tipOffset`, `solidPressureSize`,
  burial and corner seal stay surface-only). Pen 1B runs the NEUTRAL print
  gather: `BRISTLE_PRINT_GATHER_NEUTRAL` (`BRISTLE_GATHER` + the shipped
  `BRISTLE_PRINT_UNIFORMS` — built from the EXTENDED gather because the print
  alpha reads `g.shape`, which the non-extended `BRISTLE_GATHER_NEUTRAL` does
  not compute) + the four `*PrintNeutralFS` exports
  (`bristleDepositPrintNeutralFS`, `bristleCoverPrintNeutralFS`,
  `bristleCoverLayerPrintNeutralFS`, `bristleMarkerPrintNeutralFS`, via the
  shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker`
  helpers). `printGatherNeutralProgram(which)` (lazy `gatherPrintNeutral`
  record; NO offset / corner variants) is selected by `gatherProgram`'s
  NON-surface print branch — the mirror of the surface print branch:
  `this.dabPhotoPrint && (which === 'bristleDeposit' || which ===
  'bristleCover' || which === 'bristleCoverLayer' || which ===
  'bristleMarker')` (`bristleRelief` is not print-swapped). The layer path
  (`bristleLayerInk`) gathers through this same branch (layer print variants
  covered); the surface print gathers stay byte-identical. The launch guard
  stays `photoPrintBound()` (no photo base → nothing).
- **Watercolor photo-print fluid reveal — normal press, Cmd = plain print
  (2026-12-28 UAT round 4; 2026-12-29 orb Cmd inversion)** — a WATERCOLOR
  photo-print press WITHOUT Cmd latches `photoFluid` (Engine pointerdown:
  `!e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) ===
  'watercolor'`). Cmd held at the press makes it a PLAIN print — photo pixels
  without watercolor effects, transparency per the Photo opacity and pen
  pressure (the plain-print law: the FULL-opacity photo source ×
  `printPress(uEdgePress)` × `uPrintOpacity` = the Photo opacity — see the
  2026-12-29 photo-opacity bullet). The Medium group is always plain (Cmd = same as
  normal), and Medium's Shift is the `smoothRelief` dig (Shift replaced Cmd
  for the relief dig). In `stamp` the `photoFluid` local
  (`s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor'`)
  opens the wet / dilution / splat gates: the dab pushes `brushWet` +
  `splatVelocity` (and the watercolor `reliefDilute` erosion) exactly like
  its brush, so the fluid sim advects and mixes the `photoInk` coefficients
  (the same ink field the sim carries) — the photo wash flows, bleeds and
  mixes with pigment instead of a flat deposit. `photoFluid: true` is
  recorded on the stroke (payload engine slot, present-must-be-true) and
  means "fluid reveal applied" — replay and bake read it from the record
  (no codec change); the marker is threaded `scriptBegin` 12th arg →
  `onStrokeEnd` 3rd arg → the stroke record → the adapter replay, restore,
  duplicate/copy and the Roto script guard — live = bake. AQTL **v16** adds
  the per-stroke `photoFluid` presence byte after `colorStops` (the vector
  flags byte is full — bits 0..7 — so by the version law the marker bumps
  the format; v15 and below decode without it).
- **Medium print composites over the paint + Photo spray Cmd print (orb 2,
  2026-12-29)** — the Medium (`bristleInk`) photo-print dab mirrors the
  watercolor `photoInk` parity: it attenuates only the mobile ink and ADDS the
  photo pair (`ink ← ink·(1 − a) + photo·a` through the print gather), never
  the settled pool (`if (!this.dabPhotoPrint) g.draw(this.fixed, rect)`) and
  never the coverage channel (`if (!this.dabPhotoPrint)` around the
  `bristleCover` write) — the print's ink multiplies the paint beneath
  instead of replacing it with a white-matted photo (2026-12-29: the print
  source is the FULL-opacity photo and the Photo opacity is the print alpha
  `uPrintOpacity` — see the photo-opacity = brush-opacity bullet).
  Cmd held at the press on the Photo spray brush (`this.photoSprayArmed` — the
  spray-only armed flag, `setPhotoSprayArmed(sprayEnabledForSelection)`; never
  the bag, which the dab carries too) latches `tool =
  'photoPrint'` in Engine pointerdown — a PLAIN photo print at Photo opacity ×
  pen pressure (the unified Cmd reveal across Medium and Watercolor). The
  pointerdown computes `sprayCmdPrint = e.metaKey && tool === 'brush' &&
  this.photoSprayArmed` BEFORE `tool` mutates (quick 261230-suy) — the ONE
  stroke flag that keeps the spray Cmd print on its neutral single tip; it is
  pointerdown-only and NEVER recorded (replay via `scriptBegin` → false). The
  tip loop scatters a print stroke that carries a bag unless `sprayCmdPrint`
  (`b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)`) and
  the tip colour source likewise reads `b.photoTips !== undefined &&
  !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null` —
  the spray Cmd print never samples the tip colour source (no seeded draws /
  `tipColors`; the record keeps tool photoPrint, no photoTips pair), while a
  Photo reveal + Dab brush print stroke scatters and records the
  `{ photoTips, tipColors }` pair like a brush stroke. Live `syncPhotoBase`
  binds the same photo base while the spray colour mode is armed (gate
  'spray', same placements as reveal). The Photo spray accordion carries the
  SAME shared Photo opacity row + Default reset
  (`aquarellePhotoRevealOpacity`).
- **Four-accordion Auto-color menu (quick 261229-srh; 261230-7c0)** —
  `view/PhysicsPaintAutoColorMenu.tsx` (menu-only, returns null while closed)
  mounts beside the tools-rail FG colour thumb (`ForegroundBackgroundSwatch`
  toggles `aquarelleAutoColorMenuOpen` with `data-auto-color-trigger`,
  `aria-haspopup="menu"`, `aria-expanded`; the BG square keeps its mini
  picker; the canvas action stack no longer seats an Auto-color button). The
  `.physics-paint-auto-color-menu` wrapper is positioning/width only
  (absolute, left calc(100% + 10px), top 50% translateY(-50%), z-index 80,
  width 288px) — ONE background: the **288 px** card is the single visible
  surface. The ONE
  `.physics-paint-auto-color-accordions` card (background #1a222c, border
  1px solid #2a3540, border-radius 10 px) holds four accordion roots in
  the fixed order Color | Auto color | Photo reveal | Photo spray
  (`data-accordion`, `data-open` = 'true' while expanded, summary button
  `aria-expanded`, 36 px rows 12 px/600 #7e8894 -> #ffffff when open, 12 px
  `ChevronDown` rotate 180deg, panel grid `0fr -> 1fr` 220 ms). Leads:
  `Image` #f59e0b (Auto color), `ImagePlus` #38bdf8 (Photo reveal),
  `SprayCan` #a78bfa (Photo spray) + the Color accordion's 14 px foreground
  dot and collapsed hex meta. Opening an accordion activates its mode —
  Color → `deactivateAquarelleAutoColorForManualPick`; Auto color →
  `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()`;
  Photo reveal → `setAquarellePhotoRevealEnabled(true)` only (session-only,
  never persists, stored Auto-color state untouched); Photo spray →
  `setAquarellePhotoSprayEnabled(true)` (session-only; clears reveal, turns
  Auto-color OFF + persists once when it was ON) and native-disabled when
  Photo spray is unavailable, under Lift or on a null / non-surface tip.
  The active accordion mirrors `aquarelleColorMode()` through
  `aquarelleAccordionIdForColorMode`; clicking the OPEN accordion collapses
  it (the mode stays active) through the transient
  `aquarelleAutoColorAccordionCollapsed` signal (never persisted, never
  hydrated, reset by `setAquarelleAutoColorMenuOpen(true)`); clicking another
  clears the collapse and activates its mode. Panels: Auto color (captions
  'Sample size' / 'Sample source' + equal segments active #365ed6, a
  segmented click keeps the menu open, Re-sample stepper); Color (inline
  `MiniColorPickerBody` HSV box 116 px radius 8 px + hue strip — a pick sets
  the foreground and routes through the Studio `onManualColorChange` seam);
  Photo reveal (Photo opacity row + full-width 28 px Default reset); Photo
  spray (the 261229-fu7 spray sliders — dabs, spread, size / rotation /
  opacity jitter — plus the shared Photo opacity row + Default reset). All
  SliderSteppers pass `studioBar`. The FG thumb trigger only opens/closes;
  the old moi mode switch is gone (no `role="switch"`, no checkbox input).
  The four mode panels live in the shared `view/PhysicsPaintAutoColorPanels.tsx`
  (`AutoColorPanel` / `PhotoRevealPanel` / `PhotoSprayPanel`,
  `activateAutoColorMode`, `autoColorSprayDisabled`,
  `AUTO_COLOR_SUB_TAB_LABELS`); the sidebar Color-tab sub-tab variant
  `view/RightPanelColorModesTab.tsx` renders the same panels (role=tablist
  "Color modes", four text-only labelled role=tab buttons Solid color |
  Auto color | Photo reveal | Photo spray wearing the sidebar tab chrome,
  strip 18 px / tab 20 px tall (round 7) — 261230-7c0 UAT round 1 chrome, round 2 moved the mode glyphs
  into the parent top-pane Color tab and painted the tab chrome borders
  muted white #b0b0b0 (round 4: orange tab hover removed) except the
  sub-tab variant (round 5: flat text labels, no per-tab border box, the
  selected label orange #f5a623; round 6: packed to the top — 5 px top, no
  strip hairline, 10 px under the row), no collapse, active follows
  `aquarelleAccordionIdForColorMode(aquarelleColorMode())`, click activates
  like the accordion summary, active panel only, spray tab gated) and the
  top-pane sidebar tab label + leading mode glyph follow the active sub-tab.
- **Photo opacity = brush opacity (quick 261228-qv5; 2026-12-29 law)** — the
  persisted Auto-color pref `photoRevealOpacity` (`lib/paintPreferences.ts`:
  0..100 integer percent or null = follow the compositing setup, the default;
  `normalizeAutoColorPhotoRevealOpacity` maps non-number / non-finite → null,
  else clamps 0..100 rounded); signal `aquarellePhotoRevealOpacity` +
  compare-then-write `setAquarellePhotoRevealOpacity`
  (`view/aquarelleAutoColor.ts`), hydrated by `hydrateAquarelleAutoColorOnce`
  and persisted by `persistAquarelleAutoColor`. The Photo opacity is the
  print's SOURCE-OVER WEIGHT — like the brush Opacity row — so the print
  composites over the paint: `canvas ← canvas·(1 − o·a) + photo·(o·a)`
  (`o` = the Photo opacity fraction, `a` = the print alpha). The print source
  is therefore the FULL-opacity photo, never a white-matted one: ONE shared
  pure mapping `photoPrintBasePlacements(placements)`
  (`view/aquarellePhotoSource.ts`) copies every placement (reference OR
  recorded) with `opacity = 1` (originals never mutated; the compositing
  keeps its own opacity). Engine: `setPhotoBase(source, opacity = 1)` stores
  the clamped Photo opacity (`photoBaseOpacity`) — the Medium print gather
  binds it as `uPrintOpacity` (declared in `BRISTLE_PRINT_UNIFORMS`, a factor
  in `PRINT_ALPHA`: `clamp(g.shape) * printPress(uEdgePress) * uPrintOpacity *
  presence`) and the watercolor `photoInk` / `coverageDeposit` photo arm
  weight `uAmount` by it (`a = o·(1 − exp(−amount·m))`; coverage
  `dabAmount = amount * this.photoBaseOpacity`); `setPhotoBase(null)` resets
  it to 1. Live `syncPhotoBase` (reads `aquarellePhotoRevealOpacity.value`;
  the key embeds `(photoOpacity ?? 'follow')` after height) computes
  `photoPercent = photoOpacity ?? photoRevealFollowOpacityPercent(reference,
  getRecordedAquarellePhotoEvents()) ?? 0` and calls
  `engine.setPhotoBase(builder(photoPrintBasePlacements(placements)),
  photoPercent / 100)`. Every bake path builds the full-opacity raster
  (`photoBaseRaster` → `photoBaseRasterBuilder(photoPrintBasePlacements(placements))`)
  and supplies `photoBaseOpacity(placements)` = `(override ?? follow percent)
  / 100` (read at build time — covers `photoBaseReference`, Play, Apply and
  the recovery re-render); `aquarelleBake` forwards it as `setPhotoBase`'s
  second argument at both bind sites; `photoBaseOpacity` without
  `photoBaseRaster` fails closed. The 261227-e2b Blend-over-photo pickup
  ALWAYS keeps the compositing-opacity raster through `photoBasePickupRaster`
  (`setUnderlay(pickup, false)` with the un-overridden raster while
  `setPhotoBase` gets the full-opacity print raster + opacity). NOT changed:
  ghost (`drawReferenceGhost`), placement compositor/bake
  (`combinePhotoByCoveragePixels`), H peek (`planPhotoPeekDraws`), the Photo
  Reference dialog Opacity slider, payload / AQTL (stays v16); no per-stroke
  record of the override. The Photo reveal accordion hosts the Photo opacity
  row (`SliderStepper` with `studioBar`, label "Photo opacity", ariaLabel
  "Photo reveal opacity override", 0..100 step 1 precision 0, persists on
  commit) + the full-width 28 px Default reset (returns to follow, persists,
  disabled while following; the Photo spray accordion shares the same row +
  reset); while
  following the slider shows the Studio's `photoRevealFollowOpacity` —
  `photoRevealFollowOpacityPercent` (`view/aquarellePhotoSource.ts`): the
  resolved reference placement opacity percent rounded first, else the last
  recorded placement percent rounded, else null (shown as 0).
- **Reveal photo source — the photo reference first (quick 261228-jgk)** —
  a `photoPrint` stroke's photo base is the document `photoReference` track
  first: `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)`
  (new `view/aquarellePhotoSource.ts`) yields ONE
  `AquarellePhotoSourcePlacement` (`payload/photoEvent.ts`) via the pure
  `photoReferencePlacement(track, verdict.ref, projectWidth)` — track
  transform / opacity / blendMode / reliefDepth / grade (absent grade fields
  default 0), `projectWidth` = project canvas width, `verdict.ref` from
  `physicPaintStore.getReferenceSourceFrameVerdict`; fail-closed null on a
  missing document / track / verdict or a non-positive projectWidth; the
  Visibility switch (`visibleInStudio`) NEVER gates the source. Recorded
  placements are the fallback when the reference is gone (reveal gate:
  `getRecordedAquarellePhotoEvents`; script gate:
  `getAquarellePhotoEventsBefore(last photoPrint stroke)` — never the
  committed underlay); the live `syncPhotoBase` key carries `efxPaintVersion`
  so a reference edit rebinds; every bake path binds the same base through
  the `photoBaseReference` bake option (`(frame) => placement | null`) —
  wired in `bakeAquarelleScript` / `bakeAquarelleEventsToFrame` /
  `applyAquarelleEventsToKey` from the Studio closures, re-binding on a
  changed placement signature via `photoSourcePlacementSignature` (never a
  synthetic photo event); absent a reference the shipped path is
  byte-identical.
- **Colour-source thumb** — `ForegroundBackgroundSwatch` (the rail FG/BG
  swatch) shows five colour-source states with precedence reveal > spray >
  auto > manual: manual shows the FG colour; Auto-color canvas AND photo both
  show `Image` #f59e0b (Pipette retired from the swatch); Photo reveal shows
  `ImagePlus` #38bdf8; Photo spray shows `SprayCan` #a78bfa;
  `data-color-source` names the state (manual | canvas | photo | reveal |
  spray); the FG title names the mode (manual: `Foreground color — click to
  open the Auto-color menu; press X to swap, D to reset`; canvas / photo:
  `Auto-color (canvas|photo) — click to open the Auto-color menu`; reveal:
  `Photo reveal — press R to return to paint`; spray: `Photo spray — press R
  to return to paint`). 261230-7c0: the FG square is also the Auto-color menu
  trigger (`data-auto-color-trigger`, `aria-haspopup="menu"`,
  `aria-expanded`, toggles `aquarelleAutoColorMenuOpen`, natively disabled by
  rail disabled OR `operationInFlight`); the BG square keeps its mini colour
  picker; a manual pick clears reveal via
  `deactivateAquarelleAutoColorForManualPick` without touching the persisted
  pref.
- **Hold-to-peek overlay** — `aquarellePhotoPeekHeld` (`view/aquarellePhotoPeek.ts`)
  held by bare H through `hooks/useAquarellePhotoPeek.ts` (the Alt-hold picker
  idiom: window capture keydown/keyup, release on keyup, window blur, document
  visibilitychange hidden and unmount; modifiers, repeat and field targets
  refused); `PhysicsPaintPhotoPeekLayer` shows the document photo reference
  FIRST — `resolvePhotoReferencePlacementAt(layerId, currentFrame,
  projectWidth)` regardless of the Visibility switch — else
  `getRecordedAquarellePhotoEvents()` cumulatively (never the old
  frame-anchored selector); it draws the placement(s) above the composite in
  the `.physics-paint-photo-peek` seat beside the reference ghost,
  pointer-events none, display-only — never the sheet, capture, export or
  flattened raster (D-06); per placement `resolvePhotoPeekPlacement` (zoom =
  width / projectWidth — the bake's `resolvePlacements` formula) then
  `drawReferencePlacementGraded` with `op.opacity` — `planPhotoPeekDraws`
  forces `opacity: 1`, so the peek always shows the photo at FULL opacity
  (100%) regardless of the placement's compositing opacity, and the artist
  judges the whole photo; the placement's own grade (hue / saturation /
  contrast / exposure) is unchanged; decode via
  `physicPaintStore.getReferenceSourceBytes` → `getDecodedImage` (shared
  decode-once cache — a pending decode draws nothing and re-fires on the
  physicPaintVersion / efxPaintVersion bump); inert without placements and
  during playback (`shouldDrawPhotoPeek`), `efxPaintVersion` in the effect
  deps.

## UI and lifecycle

- Studio overlay: the placement renders as a **wireframe placeholder**
  (rectangle + diagonal bar, `pointer-events: none`), never the photo.
- Strokes list: a photo-object row with its icon; selecting designates it. The
  List tab's Tool filter offers All strokes, Paint and Photo (Photo only when
  the frame has photo placements; Photo lists the photo row only), the photo
  row stays above the stroke rows under every filter and is never part of
  Select all, and the labelled Select all button selects the listed stroke
  rows so Backspace/Delete removes them.
- Photo Reference modal: collapsible colour-reference list (the placement the
  Auto-color `photo` source samples). Designation is per-key
  (`aquarellePhotoDesignation`; `DOCUMENT_PHOTO_DESIGNATION = 0` designates
  the document Photo Reference; no designation → the frame's FIRST placement).
- Delete from either list → durable base → remove → re-render; a rasterized
  key has no script and exposes nothing to delete. `rasterOneKeyCore` purges
  the script like the strokes.
- A photo frame's committed frame already contains the photo — the editor
  needs no photo logic (`Skill("efx-paint-editor-composite")`).

## Gates

- `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/roto/physicsPaintReferenceColorGrade.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts`
- `pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts src/stores/efxPaintStore.photoReference.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts` (grade fields + AQTL v12 round-trip + parser legacy default)
- `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoPeek.test.ts src/components/physic-paint/hooks/useAquarellePhotoPeek.test.ts src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts`
- `pnpm --dir packages/efx-watercolor exec vitest run src/bake src/payload`
- `pnpm --dir app exec tsc --noEmit`
- after package `src` edits: rebuild (`pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-paint-host run build`)
- live UAT row naming the surface (Studio live / committed after close / re-render)
- decal relief / shade fold / ghost preview gates: `Skill("efx-paint-decal-relief")`
