---
phase: 261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph
plan: 01
subsystem: paint-engine
tags: [photo-print, photo-reveal, aqtl-v15, setPhotoBase, syncPhotoBase, colour-source-thumb, auto-color-menu, medium-engine, probe, skill-doc]

requires:
  - phase: 261227-qi8
    provides: "photo reveal mode base: aquarellePhotoRevealEnabled signal + bare R toggle, Auto-color exclusivity, the is-photo-reveal cue, hold-to-peek overlay (the reveal stroke then routed to Blend)"
  - phase: 261227-e2b
    provides: "photo placement bake: createAquarellePhotoBaseRaster, photoBaseRaster bake option, setUnderlay(raster, false) seam, photoBaseBound / uPhotoBase"
  - phase: 261217-lze
    provides: "Auto-color state: aquarelleAutoColorEnabled / GridPx / Source, persistAquarelleAutoColor"
provides:
  - "the photo-print law: engine Tool 'photoPrint' + STROKE_LABEL 'Photo print'; extended gather continuous g.shape + BRISTLE_PRINT_UNIFORMS + 4 print gathers + 12 print consumers (alpha = clamp(g.shape) * clamp(uPressure) * step(1/255, uPrintB.a)); photo-print guard (surface response + bound photo base only, no Blend fallback)"
  - "the engine photo-base channel: photoBaseTex / photoBaseTarget, convertPhotoBase, releasePhotoBasePair, photoPrintBound, setPhotoBase(source); uPrintA / uPrintB bound on texture units 14/15 in bindGather; bake seam setPhotoBase beside setUnderlay(raster, false) with the fail-closed precondition"
  - "recorded identity 'photoPrint': AquarelleTool / AQUARELLE_TOOLS append, PAYLOAD_TOOL_TO_ENGINE, ENGINE_TOOLS + CPU-oracle no-op arm, AQTL v15 tool code 5 (TOOL_NAMES[5], TOOL_CODE_BY_NAME.photoPrint = 5, v14 still readable, wire layout is v14's), Roto schema membership validation, selection metadata 'brush' + clone keeps 'photoPrint'"
  - "reveal routing: aquarelleStrokeTool() -> 'photoPrint' under reveal (lift never converted), aquarelleStrokeParams() -> the live aquarelleParams.value bag (PHOTO_REVEAL_BLEND_PARAMS deleted); handleVectorCommit records tool: snap.tool with the photo-print comment"
  - "cumulative photo-base selectors getAquarellePhotoEventsBefore(event?) / getAquarellePhotoPrintStrokesForFrame(playFrame); live AquarelleCanvasLayer.syncPhotoBase record-gated (reveal ON or the frame's recorded photoPrint strokes, never the toggle alone), cumulative payload-order placements, compare-then-write key frame:gate:revision:version:WxH, engine.setPhotoBase(null) when off"
  - "rail colour-source thumb (ForegroundBackgroundSwatch): data-color-source manual | canvas | photo | reveal; Pipette #f59e0b (Auto-color canvas), Image #f59e0b (Auto-color photo), ImagePlus #38bdf8 (Photo reveal), dark chip #1f2937, mode-specific titles; manual pick clears reveal first"
  - "Auto-color menu Photo reveal toggle row (PhysicsPaintAutoColorButton): checked === reveal, toggles toggleAquarellePhotoReveal (never persists, menu stays open); reveal ON disables the Auto-color row / grid px / source / Re-sample stepper (disabled || reveal) while the stored marks still render"
  - "three skill docs updated (efx-studio-paint, efx-paint-photo-placement, efx-paint-auto-color)"
affects: [efx-studio-paint skill, efx-paint-photo-placement skill, efx-paint-auto-color skill, packages/efx-watercolor engine/shaders/payload/adapter/bake, app physic-paint view/engine/performance/roto, app sidebar swatch]

actuals:
  tokens: 51521
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A recorded tool identity appended at the tail (AQUARELLE_TOOLS + AQTL TOOL_NAMES index 5, wire layout v14's) — fail-closed membership validation in payload codec + Roto schema, old versions still read, unknown codes fail closed"
    - "An engine photo-base channel mirroring the underlay pair (converted through baseCanvasFS into a half-float pair, bound on the free texture units 14/15) selected only under a dab flag with a guard (surface response + bound base) placed above the Blend guard"
    - "Live = committed through one cumulative payload-order placement selector shared by the bake's photoBaseBeforeStroke snapshot and the live layer, record-gated (reveal ON or the frame's recorded photoPrint strokes), compare-then-write keyed on frame + gate + strokes revision + decode clock"
    - "A colour-source thumb driven by narrow signal reads (no writes in the render body) with a data-color-source attribute for tests/UI and mode-specific titles"

key-files:
  created:
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/src/playground/edgeRidge.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.test.ts
    - packages/efx-watercolor/src/payload/codec.test.ts
    - packages/efx-watercolor/src/engine/deposit.ts
    - packages/efx-watercolor/src/engine/fluid.test.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - app/src/stores/aquarelleBrushResponses.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "Photo reveal is the photo-print tool 'photoPrint': while aquarellePhotoRevealEnabled is ON and the active tool is not lift, the recorded tool is 'photoPrint' and the Medium (surface-bristle) dab deposits the frame's photo-base pixel through the shipped tip shape, pressure dynamics and relief with the pressure alpha clamp(g.shape) * clamp(uPressure) * step(1/255, uPrintB.a); no pixel / no placement / non-surface response deposits nothing (no Blend fallback)."
  - "The photo base is the placement-only raster (createAquarellePhotoBaseRaster) fed through the new engine setPhotoBase channel (photoBaseTex / photoBaseTarget converted through baseCanvasFS; uPrintA / uPrintB on texture units 14/15; photoPrintBound = photoBaseTarget !== null) — never the committed underlay and never a sampled colour; the print guard breaks without a bound base."
  - "Live = committed: the bake binds setPhotoBase(raster) right after setUnderlay(raster, false) at each stroke's cumulative photoBaseBeforeStroke snapshot and clears at bake start / replay / legacy pre-clear; live AquarelleCanvasLayer.syncPhotoBase is record-gated (reveal ON or the frame's recorded photoPrint strokes), placements cumulative in payload order (getRecordedAquarellePhotoEvents under reveal, getAquarellePhotoEventsBefore(last frame photoPrint stroke) when replaying with reveal OFF), compare-then-write keyed frame:gate:revision:version:WxH, engine.setPhotoBase(null) when off."
  - "Recorded identity 'photoPrint': AquarelleTool + AQUARELLE_TOOLS append, PAYLOAD_TOOL_TO_ENGINE maps it, ENGINE_TOOLS + CPU-oracle no-op arm, AQTL v15 appends tool code 5 (wire layout is v14's; v14 still decodes; unknown codes fail closed); Roto schema validation stays AQUARELLE_TOOLS-membership driven; selection row reads tool 'brush' (ScriptStrokeTool not widened), clone keeps 'photoPrint'; handleVectorCommit records tool: snap.tool."
  - "Reveal routing: aquarelleStrokeTool() returns 'photoPrint' when reveal is ON and the active tool is not lift (lift never converted); aquarelleStrokeParams() returns the live aquarelleParams.value bag in every state (PHOTO_REVEAL_BLEND_PARAMS deleted)."
  - "Colour-source thumb: ForegroundBackgroundSwatch reads aquarellePhotoRevealEnabled > aquarelleAutoColorEnabled (source photo -> 'photo', else 'canvas') > manual; data-color-source names the state; Pipette #f59e0b on canvas, Image #f59e0b on photo, ImagePlus #38bdf8 on reveal, dark chip #1f2937, mode-specific titles; BG square + picker mount byte-identical; a manual pick clears reveal first via deactivateAquarelleAutoColorForManualPick (no pref write when Auto-color is off)."
  - "Auto-color menu: Photo reveal toggle row directly under the Auto-color row — checked === reveal, onChange toggleAquarellePhotoReveal (never persists, never closes the menu); while reveal is ON the Auto-color checkbox, grid px, source and Re-sample stepper carry disabled || reveal and the stored Auto-color marks still render."

patterns-established:
  - "Recorded tool identity appended at the tail of the codec (tool code 5, no wire-layout change) — membership-driven validation, old version still readable."
  - "An engine source channel mirroring the underlay pair with a dab guard above the Blend guard and a fail-closed bake seam."
  - "One cumulative payload-order selector shared by the bake snapshot and the live layer so live = committed."
  - "Colour-source thumb as narrow reads with a data attribute and zero writes in the render body."

requirements-completed: [fmr-01, fmr-02, fmr-03, fmr-04, fmr-05, fmr-06, fmr-07, fmr-08]

coverage:
  - id: D1
    description: "Photo-print engine law — Tool 'photoPrint', extended gather continuous g.shape, 4 print gathers + BRISTLE_PRINT_UNIFORMS, 12 print consumers (pressure alpha + presence gate), print guard (surface response + bound photo base only, no Blend fallback), payload/adapter/CPU-oracle tool, bake setPhotoBase seam"
    requirement: fmr-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (21 tests: shaders shape field + print gathers + 12 consumers, Engine pins, payload/adapter/CPU oracle, bake seam); packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts (setPhotoBase precondition, bind order, clear points); packages/efx-watercolor/src/payload/codec.test.ts (photoPrint round-trip, unknown refused)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That the reveal brush prints the photo's pixels back through the Medium tip shape and relief at the right pressure opacity, and deposits nothing off the photo (SPEC rows 1-4), is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D2
    description: "Photo base source + live = committed — engine setPhotoBase channel (baseCanvasFS convert pair), bake binding per stroke, cumulative selectors getAquarellePhotoEventsBefore / getAquarellePhotoPrintStrokesForFrame, record-gated live syncPhotoBase in AquarelleCanvasLayer"
    requirement: fmr-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.test.ts (getAquarellePhotoEventsBefore cumulative payload order, cross-frame included, post-stroke excluded; getAquarellePhotoPrintStrokesForFrame); app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (syncPhotoBase record-gated, key embeds gate, never getAquarellePhotoEventsForFrame / underlayUrlRef / setUnderlay, mount + tick calls)"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, leave-reopen and the Play Script bake replay the reveal stroke identically (SPEC row 7) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Recorded identity 'photoPrint' — AQTL v15 tool code 5 (TOOL_NAMES[5], TOOL_CODE_BY_NAME.photoPrint = 5, v14 readable), Roto schema membership validation, reveal routing aquarelleStrokeTool / aquarelleStrokeParams (live bag), selection metadata 'brush' + clone keeps 'photoPrint', vector-commit comment + tool: snap.tool"
    requirement: fmr-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts (+ colorStops / photo / studioScriptSnapshotCodec: version pins 14 -> 15, ['photoPrint', 5], round-trip, v14 still decodes, v16 refused, unknown tool code fails closed); app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts (photoPrint accepted, 'nope' refused 'stroke 0: engine.tool'); app/src/components/physic-paint/view/aquarelleRecordState.test.ts (reveal routing); app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts (row tool 'brush', kind paint, filter, clone); app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (handleVectorCommit slice)"
        status: pass
    human_judgment: true
    rationale: "That the recorded reveal stroke survives undo / redo, leave-reopen and the Play Script bake in the live app (SPEC row 7) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D4
    description: "Byte-identical existing records and baselines — shipped gather/consumer strings untouched, the NEUTRAL gather byte-identical, moved pins only (widened literals), probe baselines byte-identical"
    requirement: fmr-04
    verification:
      - kind: integration
        ref: "probe medium-engine compares photo-blend / blender / neutral-identity / watercolor-50 PASS (all 12 fields equal); git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines empty; photoPrint.test.ts neutral gather + shipped consumer pins"
        status: pass
    human_judgment: false
  - id: D5
    description: "Colour-source thumb (ForegroundBackgroundSwatch: data-color-source manual | canvas | photo | reveal, Pipette / Image #f59e0b, ImagePlus #38bdf8, dark chip, mode titles, BG untouched, picker opens) + manual-pick exit clears reveal first"
    requirement: fmr-05
    verification:
      - kind: unit
        ref: "app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts (8 tests: four colour-source states, precedence reveal over Auto-color, BG invariant, picker open / close, popover onColorChange); app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (deactivateAquarelleAutoColorForManualPick clears reveal first with no save when Auto-color is off; clears both and persists once when both on)"
        status: pass
    human_judgment: true
    rationale: "That the rail thumb shows the active colour source look and returns to the FG colour square after a colour pick (SPEC row 8) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D6
    description: "Auto-color menu Photo reveal toggle row — checked while reveal ON, toggles toggleAquarellePhotoReveal without persisting or closing the menu; reveal ON disables the Auto-color checkbox, grid px row, source row and Re-sample stepper (disabled || reveal) with the stored marks still rendered"
    requirement: fmr-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (quick 261228-fmr describe, 6 tests: row order, toggle without persisting / closing, reveal-ON disabled law with stored marks, reveal-OFF re-enable, open-menu-only, source pins)"
        status: pass
    human_judgment: true
    rationale: "That the Auto-color menu renders the Photo reveal toggle checked and greys out the Auto-color options while reveal is ON (SPEC row 9) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D7
    description: "Three skill docs updated — photo-print law, colour-source thumb, Auto-color menu toggle, AQTL v15"
    requirement: fmr-07
    verification:
      - kind: other
        ref: "grep keyword gates: photoPrint + setPhotoBase (efx-studio-paint), syncPhotoBase + ForegroundBackgroundSwatch (efx-paint-photo-placement), ForegroundBackgroundSwatch + ImagePlus (efx-paint-auto-color)"
        status: pass
    human_judgment: false
  - id: D8
    description: "Full gate set green (package build / check / vitest, app tsc, app vitest allow-list, 4 probe compares, baselines byte-identical, skill greps) + SUMMARY with the 10 SPEC live-UAT rows PENDING"
    requirement: fmr-08
    verification:
      - kind: integration
        ref: "Task 3 automated chain (package build/check/vitest, app tsc + vitest JSON allow-list, photo-blend / blender / neutral-identity / watercolor-50 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 10 SPEC acceptance rows are the artist's live UAT; automated gates are green and all 10 live rows are APPROVED (artist) 2026-12-28 (see the Live UAT table)."

duration: 40min
completed: 2026-12-28
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: 6a60ce0e7a5b6942251ee4ae380cd896d992fa21
commits: 3
plan_head_after: dfaeefcf71dab84e7c11aad9ea8d60af8650557f
---

# Phase 261228-fmr: Photo reveal photo-print law + colour-source thumb + Auto-color menu reveal toggle (SPECS/v2.2.1/GSD-QUICK-PROMPT-15-photo-reveal-print-colour-modes.md)

**Photo reveal stops being a Blend over the photo and becomes a photo print: a new engine tool `'photoPrint'` (AQTL v15 tool code 5) deposits the frame's photo-base pixel — the placement-only `createAquarellePhotoBaseRaster` fed through the new `setPhotoBase` channel (`uPrintA` / `uPrintB` on texture units 14/15) — through the shipped Medium tip shape, pressure dynamics and relief with the pressure alpha `clamp(g.shape) * clamp(uPressure) * step(1/255, uPrintB.a)`, depositing nothing without a photo pixel or a bound base (no Blend fallback). Live = committed through the record-gated cumulative `AquarelleCanvasLayer.syncPhotoBase` (reveal ON or the frame's recorded `photoPrint` strokes; `getAquarellePhotoEventsBefore` / `getRecordedAquarellePhotoEvents`) and the bake's `setPhotoBase` seam beside `setUnderlay(raster, false)`. The rail FG swatch shows the active colour source (`Pipette` / `Image` #f59e0b, `ImagePlus` #38bdf8, `data-color-source`), the Auto-color menu gains the Photo reveal toggle row (Auto-color options disabled while reveal is ON), and a manual colour pick clears reveal first.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-15-photo-reveal-print-colour-modes.md` (read specs v2.2.1, Quick 15).

## Performance

- **Duration:** 40 min (quick task)
- **Started:** 2026-12-28T11:35:26Z
- **Completed:** 2026-12-28T12:15:51Z
- **Tasks:** 3
- **Files changed:** 37 across the 3 task commits (2 created, 35 modified: 15 package files in Task 1, 13 app files in Task 2, 6 app files + 3 skill docs in Task 3); SUMMARY left for the orchestrator docs commit.

## The law (quick 261228-fmr)

- **§1 Photo-print engine law (Task 1).** `Engine.ts`: `Tool` gains `'photoPrint'` (STROKE_LABEL `'Photo print'`), `private dabPhotoPrint = false;` beside `dabBlend`, `this.dabPhotoPrint = s.tool === 'photoPrint';` after the dabBlend snapshot, `case 'photoPrint':` directly above `case 'blender':`, and the print guard `if (this.dabPhotoPrint && (!isSurfaceBristleResponse(this.brush) || !this.photoPrintBound())) break;` between `const blend = s.tool === 'blender';` and the Blend guard (nothing deposited without a surface-bristle response and a bound photo base — no Blend fallback). The print-eligible gates widen with `|| s.tool === 'photoPrint'`: `impressionMode`, both `bristleStroke` lines, `recordEndRadius`, the `radius()` blender arm, both `spacingFrac` ternaries; `layerStrokeActive`, `const shaped` and `const smoothRelief` stay untouched (no stroke layer; the shipped relief deposit still runs through the surface gather as the plan defines). The wet / dilute / splat / snapshot statements sit inside `if (!this.dabPhotoPrint) { ... }` wrappers (pinned literals unchanged inside) and the `bristleInk` call passes `this.dabPhotoPrint ? 0 : c1[3]!` as scatter. `shaders.ts`: the extended `bristleGatherSource` gains `float shape;`, `g.shape = 0.0;`, `g.shape = clamp(body * dryEdge * alongFade * trailSupport, 0.0, 1.0);` and `if (uTipMix > 0.0) g.shape *= tipMask(uv);` (all `${extended ? ... : ''}` — `BRISTLE_GATHER_NEUTRAL` stays byte-identical); `BRISTLE_PRINT_UNIFORMS` (`uniform sampler2D uPrintA;` / `uPrintB;`), four print gathers (`BRISTLE_PRINT_GATHER[_CORNER|_OFFSET|_OFFSET_CORNER]` = the surface gather + the uniforms) and 12 print consumers (`bristleDepositPrint*FS`, `bristleCoverPrint*FS`, `bristleCoverLayerPrint*FS`), each derived from its shipped consumer by three `.replace(..., () => ...)` callbacks: print gather, print alpha `float a = clamp(g.shape, 0.0, 1.0) * clamp(uPressure, 0.0, 1.0) * step(1.0 / 255.0, texture(uPrintB, vUv).a);`, and the deposit colour `vec4 cA = texture(uPrintA, vUv);` / `vec3 cB = texture(uPrintB, vUv).rgb;` or the cover target `float target = a;`. `Engine.ts` photo-base channel: `photoBaseTex` / `photoBaseTarget`, `photoPrintBound()`, `convertPhotoBase()` (the shipped `baseCanvasFS` convert pair), `releasePhotoBasePair()`, `setPhotoBase(source | null)` mirroring `setUnderlay` without the basePickup argument, lifecycle re-convert / release at the four doc-lifecycle sites, `destroy()` cleanup. `printGatherProgram(which)` (3 consumer families × 4 permutations, selected without `basePickupActive()`), the first statement inside the `isSurfaceBristleResponse` branch of `gatherProgram`: `if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer')) return this.printGatherProgram(which);`; `bindGather` prefixes `if (this.dabPhotoPrint) gl.uniform1f(p.u.uSmear!, 0);` and binds `uPrintA` / `uPrintB` on texture units 14/15 after the `uPhotoBase` line. `toStudioStroke.ts`: `AquarelleTool` + `AQUARELLE_TOOLS` append `'photoPrint'` (`isAquarellePaintTool` stays brush | watercolor). `engineAdapter.ts`: `PAYLOAD_TOOL_TO_ENGINE.photoPrint = 'photoPrint'`; `EngineAdapter.setPhotoBase` beside `setUnderlay`. `deposit.ts`: `ENGINE_TOOLS` appends `'photoPrint'`, the assert message lists five tools, `case 'photoPrint':` no-op arm after the blender arm. `aquarelleBake.ts`: `seams.setPhotoBase` + legacy `photoBaseSeam.setPhotoBase`; the precondition `photoBaseRaster needs the setPhotoBase adapter seam` (progressive + legacy); bind `setPhotoBase(raster)` immediately after `setUnderlay!(raster, false)`; clear `setPhotoBase(null)` at bake start, the replay clear and the legacy pre-clear.

- **§2 Photo base channel + live = committed (Task 1 + Task 2).** The print source is the placement-only raster `createAquarellePhotoBaseRaster` — never the committed underlay and never a sampled colour. Bake side: `setPhotoBase(raster)` beside `setUnderlay(raster, false)` at each stroke's cumulative `photoBaseBeforeStroke` snapshot (pre-stroke placements, cross-frame included; post-stroke excluded). Live side: `AquarelleCanvasLayer.syncPhotoBase()` sits after the `// KEY = CACHE` marker (the pinned `syncUnderlay` slice untouched) and is called at mount right after `syncUnderlay()` and in the tick right after `syncUnderlay()`. Gate derived from the record: `const gate = reveal ? 'reveal' : printStrokes.length > 0 ? 'script' : 'off';` from `getAquarellePhotoPrintStrokesForFrame(frame)` — a frame whose script holds a recorded `photoPrint` stroke keeps the channel bound after leave-reopen or reveal OFF. Compare-then-write key `frame:gate:revision:version:WxH` or `'off'`; `gate === 'off'` or no placement → `engine.setPhotoBase(null)`; placements `gate === 'reveal' ? getRecordedAquarellePhotoEvents() : getAquarellePhotoEventsBefore(printStrokes[printStrokes.length - 1]!)`; the raster built through `createAquarellePhotoBaseRaster` with `physicPaintStore.getReferenceSourceBytes` → `physicPaintStore.getDecodedImage`; paths never read `underlayUrlRef`, never call `setUnderlay`, never call `getAquarellePhotoEventsForFrame`. `aquarelleRecordState.ts`: `getAquarellePhotoEventsBefore(event?)` (payload-order photo events before an event, `indexOf` on the same `payloadTimeline` entries; no argument → `getRecordedAquarellePhotoEvents()`) and `getAquarellePhotoPrintStrokesForFrame(playFrame)` (the frame's recorded `photoPrint` strokes in payload order).

- **§3 Recorded identity — AQTL v15 tool code 5 (Task 1 + Task 2).** `scriptTimelineCodec.ts`: `SCRIPT_TIMELINE_BINARY_VERSION = 15`, `SCRIPT_TIMELINE_BINARY_READ_VERSIONS` adds 15, `TOOL_NAMES` appends `'photoPrint'` at index 5, `TOOL_CODE_BY_NAME.photoPrint = 5`; the wire layout is v14's (no presence byte, every offset pin holds); a v14-labelled body still decodes and an unknown tool code still fails closed (`invalid-tag`). Payload codec and Roto schema validate by `AQUARELLE_TOOLS` membership (no code change). `aquarelleRecordState.ts`: `PHOTO_REVEAL_BLEND_PARAMS` deleted; `aquarelleStrokeTool()` → `'photoPrint'` when reveal is ON and the active tool is not lift (else the active tool); `aquarelleStrokeParams()` returns `aquarelleParams.value` in every state. `aquarelleStrokeSelection.ts`: row metadata `const tool: ScriptStrokeTool = stroke.tool === 'photoPrint' ? 'brush' : stroke.tool;` (`ScriptStrokeTool` not widened; kind/filter already paint; `cloneAquarelleStrokeForDuplicate` keeps `tool: stroke.tool`). `AquarelleCanvasLayer.tsx`: the `handleVectorCommit` comment rewritten to the photo-print law (no `blender` in the slice); `tool: snap.tool` unchanged.

- **§4 Colour-source thumb + manual-pick exit (Task 3).** `aquarelleAutoColor.ts`: `deactivateAquarelleAutoColorForManualPick()` clears `aquarellePhotoRevealEnabled` FIRST (`if (aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);`) before the `if (!aquarelleAutoColorEnabled.peek()) return;` guard — a manual pick leaves reveal even when Auto-color is OFF (no Auto-color write, no save); when Auto-color is ON the shipped `setAquarelleAutoColorEnabled(false)` + `persistAquarelleAutoColor()` run once. `ForegroundBackgroundSwatch.tsx`: narrow reads `aquarelleAutoColorEnabled.value`, `aquarelleAutoColorSource.value`, `aquarellePhotoRevealEnabled.value`; `colorSource` precedence reveal > Auto-color (photo → 'photo', else 'canvas') else 'manual'; the FG button carries `data-color-source={colorSource}`, the FG colour square in manual, the dark chip `#1f2937` centred icon in the icon states, and a mode-specific title (`Photo reveal — press R to return to paint` in reveal; `Auto-color (canvas|photo) — ...` in Auto-color); `sourceIcon`: `Pipette` size 16 `#f59e0b` (canvas), `Image` size 16 `#f59e0b` (photo), `ImagePlus` size 16 `#38bdf8` (reveal), `aria-hidden="true"`; BG button and the `MiniColorPickerPopover` mount byte-identical.

- **§5 Auto-color menu Photo reveal toggle (Task 3).** `PhysicsPaintAutoColorButton.tsx`: a `<label class="physics-paint-onion-toggle-row">` row (`<input type="checkbox" checked={reveal} disabled={disabled} onChange={() => { toggleAquarellePhotoReveal(); }} />` + `<span>Photo reveal</span>`) inserted directly after the Auto-color checkbox label and before the grid px row; never persists (`persistAquarelleAutoColor` not called), never closes the menu (`setAquarelleAutoColorMenuOpen(false)` not called); the disabled law: Auto-color checkbox `disabled={disabled || reveal}`, grid px button `disabled={disabled || reveal}`, source button `disabled={disabled || reveal || unavailable}`, SliderStepper `disabled={disabled || reveal}` — the stored Auto-color marks still render; the trigger (class, `is-photo-reveal`, reveal title) unchanged.

- **§6 Docs (Task 3).** `.claude/skills/efx-studio-paint/SKILL.md` (photo-print law paragraph replacing the reveal Blend paragraph; keywords `photoPrint`, `setPhotoBase`, `photo base`, `ForegroundBackgroundSwatch`, `ImagePlus`), `.claude/skills/efx-paint-photo-placement/SKILL.md` (`## Photo reveal mode + hold-to-peek (quick 261227-qi8; photo print 261228-fmr)` — reveal bullet rewritten + colour-source thumb bullet + menu toggle bullet; keywords + `syncPhotoBase`, `ForegroundBackgroundSwatch`, `ImagePlus`), `.claude/skills/efx-paint-auto-color/SKILL.md` (reveal stroke is the photo-print tool, menu toggle row, rail thumb, `deactivateAquarelleAutoColorForManualPick` clears reveal first; both `AQTL v14` mentions → `AQTL v15`; Seams Photo reveal row + keywords).

## Task Commits

Each task was committed atomically:

1. **Task 1: Photo-print law end-to-end in the engine package — Tool 'photoPrint', print gather + print consumers, setPhotoBase channel, recorded payload tool, adapter + bake seam** - `313744998` (feat) — 15 files (+1092/-62)
2. **Task 2: Recorded identity + live photo-base binding — AQTL v15 tool code 5, reveal routing to photoPrint, cumulative selectors, record-gated syncPhotoBase** - `28c2aafd3` (feat) — 13 files (+457/-95)
3. **Task 3: Manual-pick exit, colour-source thumb, Auto-color menu Photo reveal toggle, skill docs** - `dfaeefcf7` (feat) — 9 files (+628/-48)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` — `Tool` + `STROKE_LABEL` `'photoPrint'`, `dabPhotoPrint` + print guard, widened brush gates, wet/dilute/splat/snapshot wrappers, scatter 0, the `photoBaseTex`/`photoBaseTarget` channel (`convertPhotoBase`, `releasePhotoBasePair`, `setPhotoBase`, `photoPrintBound`), `printGatherProgram`, gatherProgram print branch, bindGather uSmear 0 + uPrintA/uPrintB units 14/15.
- `packages/efx-watercolor/src/playground/shaders.ts` — extended gather `float shape;` + `g.shape` lines (NEUTRAL gather byte-identical), `BRISTLE_PRINT_UNIFORMS`, 4 print gathers, 12 print consumers, header comment.
- `packages/efx-watercolor/src/playground/photoPrint.test.ts` (new) — 21 tests: shaders, print consumers, Engine source pins, payload/adapter/CPU oracle, bake seam.
- `packages/efx-watercolor/src/playground/blender.test.ts` — moved pins to the 5-member Tool union / STROKE_LABEL / AQUARELLE_TOOLS / ENGINE_TOOLS / assert message / widened gates / spacingFrac; new `photoPrint` engine mapping pin.
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts`, `scattering.test.ts`, `solidMarker.test.ts` — moved pins (extended gather struct `float shape;` + semicolon count 5 → 6; bristleInk call with `this.dabPhotoPrint ? 0 : c1[3]!`; spacingFrac widened; bindTex(14/15) counts 1 → 2; surface-gate count 10 → 11).
- `packages/efx-watercolor/src/payload/toStudioStroke.ts` / `.test.ts` — `AquarelleTool` + `AQUARELLE_TOOLS` append `'photoPrint'`; 6-member pin.
- `packages/efx-watercolor/src/payload/codec.test.ts` — photoPrint round-trip + tampered unknown tool refused.
- `packages/efx-watercolor/src/engine/deposit.ts` / `fluid.test.ts` — `ENGINE_TOOLS` appends `'photoPrint'`, assert message, `case 'photoPrint':` no-op arm, sorted pin.
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — `PAYLOAD_TOOL_TO_ENGINE.photoPrint`, `EngineAdapter.setPhotoBase` interface + impl.
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` / `aquarelleBake.photoBase.test.ts` — `setPhotoBase` seam, fail-closed precondition (progressive + legacy), bind after `setUnderlay(raster, false)`, clears at the three clear points; extended tests (missing seam, bind order, clear calls, no-option, cumulative snapshot).
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` — AQTL v15 (version 15, read set + 15, `TOOL_NAMES` appends `photoPrint`, `TOOL_CODE_BY_NAME.photoPrint = 5`, doc prose); wire layout v14's.
- `scriptTimelineCodec.test.ts`, `scriptTimelineCodec.colorStops.test.ts`, `scriptTimelineCodec.photo.test.ts`, `studioScriptSnapshotCodec.test.ts` — version pins 14 → 15, tool-code list appends `['photoPrint', 5]`, photoPrint round-trip through both codecs, v14 still readable, v16 refused, unknown code fails closed.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` — photoPrint accepted / projected; unknown engine tool refused naming `stroke 0: engine.tool`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` / `.test.ts` — `PHOTO_REVEAL_BLEND_PARAMS` deleted; `aquarelleStrokeTool()` → `'photoPrint'` under reveal (lift never converted); `aquarelleStrokeParams()` → the live bag; `getAquarellePhotoEventsBefore` / `getAquarellePhotoPrintStrokesForFrame`; routing + selector tests.
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` / `.test.ts` — row metadata tool reads `'brush'` for a recorded `photoPrint` (`ScriptStrokeTool` not widened); kind/filter paint; clone keeps `'photoPrint'`.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` / `aquarelleLayerContract.test.ts` — `syncPhotoBase` (record-gated, cumulative payload order, compare-then-write, `engine.setPhotoBase`), mount + tick calls; vector-commit comment rewritten (no `blender`); contract pins.
- `app/src/stores/aquarelleBrushResponses.ts` — `saveBrushResponse` refuses the `'photoPrint'` tool (tsc fallout of the `AquarelleTool` widening; no save surface).
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` / `.test.ts` — `deactivateAquarelleAutoColorForManualPick` clears reveal first (no pref write when Auto-color OFF; persists once when ON); reveal doc block rewritten to the photo-print law; two new tests.
- `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` / `.test.ts` (new) — colour-source thumb (`data-color-source`, Pipette / Image / ImagePlus, `#1f2937` chip, mode titles, BG + picker mount untouched); 8 node-env vnode tests.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` / `.test.ts` — Photo reveal toggle row (after the Auto-color row), `toggleAquarellePhotoReveal` without persisting / closing, `disabled || reveal` law; header comment; 6 new tests.
- `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` — the photo-print law, colour-source thumb, menu toggle, AQTL v15, keywords.

## Pins moved

- `packages/efx-watercolor/src/playground/blender.test.ts` — Tool literal, STROKE_LABEL, `AQUARELLE_TOOLS`, `ENGINE_TOOLS`, assert message, `engineToolForAquarelleTool('photoPrint')` → `'photoPrint'`, the widened gates (`impressionMode`, `bristleStroke` regex, `recordEndRadius`, `spacingFrac`), `radius` blender arm; the pinned Blend guard / wet / splat / snapshot / beginBristles / carrierPass / bindGather literals stay verbatim.
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts` — extended gather struct gains `float shape;`, semicolon count 5 → 6.
- `packages/efx-watercolor/src/playground/scattering.test.ts` — the `bristleInk` call pin (two sites) and the `spacingFrac` return pin move to the widened / `this.dabPhotoPrint ? 0 : c1[3]!` literals.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — `bindTex(14,)` / `bindTex(15,)` counts 1 → 2; `isSurfaceBristleResponse(this.brush)` count 10 → 11.
- `packages/efx-watercolor/src/payload/toStudioStroke.test.ts` — `AQUARELLE_TOOLS` 6-member list.
- `packages/efx-watercolor/src/engine/fluid.test.ts` — sorted `ENGINE_TOOLS` → `['blender', 'brush', 'lift', 'photoPrint', 'water']`.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts` — version pins `14` → `15`, tool-code list appends `['photoPrint', 5]`, `StrokeSpec.tool` union adds `'photoPrint'`, version-prose comments retargeted; five `getUint16(4, true)` pins → 15.
- `scriptTimelineCodec.colorStops.test.ts` (2 version pins), `scriptTimelineCodec.photo.test.ts` (version pins, local `v14View` renamed), `studioScriptSnapshotCodec.test.ts` (current body v15, v14 labelled body still decodes, v16 refused).
- `app/src/components/physic-paint/view/aquarelleRecordState.test.ts` — the reveal-routing describe rewritten from Blend to `'photoPrint'` (live params bag; lift stays lift); new photo-base selectors describe.
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts` — metadata row for a `photoPrint` stroke reads `'brush'`; kind paint + filter; clone keeps `'photoPrint'`.
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — new syncPhotoBase contract pins (after `// KEY = CACHE`, gate expression, cumulative selectors, never `getAquarellePhotoEventsForFrame` / `underlayUrlRef` / `setUnderlay`, mount + tick); `handleVectorCommit` slice pins (`tool: snap.tool,`, comment carries `photoPrint`, no `blender`).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — appended `quick 261228-fmr Photo reveal toggle row` describe (6 tests; existing `menuButtons.length === 5` count untouched).
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` — two new `deactivateAquarelleAutoColorForManualPick` tests.

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| fmr-01 photo-print engine law (shape/relief/pressure alpha/no-photo-no-deposit/no Blend fallback) | Task 1 | `photoPrint.test.ts`; `aquarelleBake.photoBase.test.ts`; `codec.test.ts`; probe compares photo-blend / blender / neutral-identity / watercolor-50 PASS, baselines byte-identical |
| fmr-02 photo base source + live = committed (engine channel + bake seam + cumulative selectors + record-gated live syncPhotoBase) | Task 1 §8/§12 + Task 2 §4/§6 | `aquarelleBake.photoBase.test.ts`; `aquarelleRecordState.test.ts` (selectors); `aquarelleLayerContract.test.ts` (syncPhotoBase) |
| fmr-03 recorded identity (photoPrint payload + AQTL v15 + routing + selection + vector-commit record path) | Task 1 §10 + Task 2 §1-§6 | `scriptTimelineCodec*.test.ts`; `studioScriptSnapshotCodec.test.ts`; `physicsPaintRotoScriptSchema.test.ts`; `aquarelleRecordState.test.ts`; `aquarelleStrokeSelection.test.ts`; `aquarelleLayerContract.test.ts`; `blender.test.ts`; `toStudioStroke.test.ts`; `fluid.test.ts` |
| fmr-04 byte-identical existing records/baselines (shipped shaders untouched, moved pins only) | Task 1 + Task 3 gates | probe compares PASS (12/12 fields each); baselines git status empty; `photoPrint.test.ts` neutral gather + shipped consumer pins |
| fmr-05 colour-source thumb + manual-pick exit | Task 3 §1-§2 | `ForegroundBackgroundSwatch.test.ts` (8 tests); `aquarelleAutoColor.test.ts` (2 new tests) |
| fmr-06 Auto-color menu Photo reveal toggle + disabled law | Task 3 §3 | `PhysicsPaintAutoColorButton.test.ts` (6 new tests) |
| fmr-07 skill docs | Task 3 §4 | three SKILL.md keyword greps pass |
| fmr-08 gate set + SUMMARY with the 10 UAT rows PENDING | Task 3 §5-§6 | gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup ESM + DTS build success) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 78 files / 1957 passed | 8 skipped (1965) |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`); 11559 tests, 11453 passed, 9 failed all inside the two allow-listed files |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (paper 2ef0cde0 / transparent 72bd70df / white 97c0dc09 / pigment 44e9fa5b, 512x512) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | photoPrint + setPhotoBase (efx-studio-paint) / syncPhotoBase + ForegroundBackgroundSwatch (efx-paint-photo-placement) / ForegroundBackgroundSwatch + ImagePlus (efx-paint-auto-color) | PASS |
| 5 SUMMARY | this file | exists, non-empty, contains PENDING |

## Decisions Made

- Photo reveal is the photo-print tool `'photoPrint'`: while `aquarellePhotoRevealEnabled` is ON and the active tool is not lift, the recorded tool is `'photoPrint'` and the Medium (surface-bristle) dab deposits the frame's photo-base pixel through the shipped tip shape, pressure dynamics and relief with the pressure alpha `clamp(g.shape, 0, 1) * clamp(uPressure, 0, 1) * step(1/255, uPrintB.a)`; no pixel / no placement / non-surface response deposits nothing (no Blend fallback).
- The photo base is the placement-only raster (`createAquarellePhotoBaseRaster`) fed through the new engine `setPhotoBase` channel (`photoBaseTex` / `photoBaseTarget` converted through `baseCanvasFS`; `uPrintA` / `uPrintB` on texture units 14/15; `photoPrintBound()` = `photoBaseTarget !== null`) — never the committed underlay and never a sampled colour; the print guard breaks without a bound base.
- Live = committed: the bake binds `setPhotoBase(raster)` right after `setUnderlay(raster, false)` at each stroke's cumulative `photoBaseBeforeStroke` snapshot and clears at bake start / replay / legacy pre-clear; live `AquarelleCanvasLayer.syncPhotoBase` is record-gated (reveal ON or the frame's recorded `photoPrint` strokes, never the toggle alone), placements cumulative in payload order (`getRecordedAquarellePhotoEvents` under reveal, `getAquarellePhotoEventsBefore(last frame photoPrint stroke)` when replaying with reveal OFF), compare-then-write keyed `frame:gate:revision:version:WxH`, `engine.setPhotoBase(null)` when off.
- Recorded identity `'photoPrint'`: `AquarelleTool` + `AQUARELLE_TOOLS` append, `PAYLOAD_TOOL_TO_ENGINE`, `ENGINE_TOOLS` + CPU-oracle no-op arm, AQTL v15 appends tool code 5 (wire layout is v14's; v14 still decodes; unknown codes fail closed); Roto schema validation stays membership driven; selection row reads tool `'brush'` (`ScriptStrokeTool` not widened), clone keeps `'photoPrint'`; `handleVectorCommit` records `tool: snap.tool`.
- Reveal routing: `aquarelleStrokeTool()` returns `'photoPrint'` when reveal is ON and the active tool is not lift (lift never converted); `aquarelleStrokeParams()` returns the live `aquarelleParams.value` bag in every state (`PHOTO_REVEAL_BLEND_PARAMS` deleted).
- Colour-source thumb: `ForegroundBackgroundSwatch` reads reveal > Auto-color (source photo → `'photo'`, else `'canvas'`) > manual; `data-color-source` names the state; `Pipette` `#f59e0b` on canvas, `Image` `#f59e0b` on photo, `ImagePlus` `#38bdf8` on reveal, dark chip `#1f2937`, mode-specific titles; BG square + picker mount byte-identical; a manual pick clears reveal first via `deactivateAquarelleAutoColorForManualPick` (no pref write when Auto-color is off).
- Auto-color menu: Photo reveal toggle row directly under the Auto-color row — checked === reveal, `onChange` calls `toggleAquarellePhotoReveal` (never persists, never closes the menu); while reveal is ON the Auto-color checkbox, grid px, source and Re-sample stepper carry `disabled || reveal` and the stored Auto-color marks still render.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `saveBrushResponse` refuses the widened `'photoPrint'` tool**
- **Found during:** Task 2 (`tsc --noEmit` fallout after widening `AquarelleTool`)
- **Issue:** `app/src/stores/aquarelleBrushResponses.ts` `saveBrushResponse` narrowed `aquarelleActiveTool.value` into the saved-response tool family; the guard excluded only `'lift' | 'blender'`, so the widened `AquarelleTool` failed typecheck.
- **Fix:** guard became `if (tool === 'lift' || tool === 'blender' || tool === 'photoPrint') return false;` with a comment (the photo-print tool is a recorded routing identity with no save surface; the saved-response tool type stays narrow).
- **Files modified:** `app/src/stores/aquarelleBrushResponses.ts`
- **Verification:** `pnpm --dir app exec tsc --noEmit` exit 0.
- **Committed in:** `28c2aafd3` (part of Task 2 commit)

**2. [Rule 1 - Bug] Task 1 moved three extra engine test pins to the widened literals**
- **Found during:** Task 1 (full package vitest run)
- **Issue:** the new extended gather `shape` field, the widened `bristleInk` call / `spacingFrac`, the two new `bindTex(14/15)` binds and the new surface-gate branch each tripped one existing literal pin in `edgeRidge.test.ts` (struct `;` count 5 → 6 — `float shape;` added), `scattering.test.ts` (the `bristleInk` call pin ×2 and the `spacingFrac` return pin), `solidMarker.test.ts` (`bindTex(14,)` / `bindTex(15,)` count 1 → 2; `isSurfaceBristleResponse(this.brush)` count 10 → 11).
- **Fix:** moved only those pins to the new literals with comments; no other loosening; shipped gather / consumer strings untouched.
- **Files modified:** `packages/efx-watercolor/src/playground/edgeRidge.test.ts`, `packages/efx-watercolor/src/playground/scattering.test.ts`, `packages/efx-watercolor/src/playground/solidMarker.test.ts`
- **Verification:** `pnpm --dir packages/efx-watercolor exec vitest run` — 78 files / 1957 passed.
- **Committed in:** `313744998` (part of Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 Rule 3, 1 Rule 1)
**Impact on plan:** All auto-fixes necessary for correctness / typecheck. No scope creep.

## Issues Encountered

- Task 2 test fixture: the new `aquarelleStrokeSelection` metadata test for the `photoPrint` row initially reused mutation ids 10121/10122 at playFrame 953 (colliding with an existing hidden-marker test) — moved to 10131/10132 at playFrame 955 and the clone test at 956; timeline entries are read through `(entry as StudioStroke<AquarelleStrokePayload>).engine.tool` (test-only cast).
- Task 3 targeted runs: `aquarelleAutoColor.test.ts` (22 passed), `ForegroundBackgroundSwatch.test.ts` (8 passed), `PhysicsPaintAutoColorButton.test.ts` (23 passed).
- Full app vitest JSON allow-list still admits only the two pre-existing failing files (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`); 9 failed tests all inside those two files.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo placement on the frame; paint over it; toggle photo reveal (R) and brush with the Medium response | the photo's pixels come back where the brush passes — the photo, not colour pixels; the tip shape and the paint's relief are there | APPROVED |
| 2 | Light pen pressure vs full pen pressure in photo reveal | the printed photo is faint / translucent at light pressure and opaque at full pressure | APPROVED |
| 3 | Photo reveal over blank paper / far from the photo | nothing is deposited — blank stays blank | APPROVED |
| 4 | Photo reveal on a frame without a photo placement | nothing is deposited (no crash, no Blend) | APPROVED |
| 5 | Toggle photo reveal off (R again) | back to paint mode as before — the brush lays pigment again (Auto-color as it was) | APPROVED |
| 6 | While in photo reveal, switch Auto-color ON (the Auto-color button / menu) | back to paint mode — photo reveal is off | APPROVED |
| 7 | Undo / redo, leave-reopen, Play Script bake | the reveal stroke replays identically — live = committed | APPROVED |
| 8 | Rail FG/BG thumb in each colour source | manual = the FG colour square; Auto-color canvas = `Pipette` orange; Auto-color photo = `Image` orange; Photo reveal = `ImagePlus` sky; pick a colour → back to the FG colour square | APPROVED |
| 9 | Auto-color menu in photo reveal | the "Photo reveal" toggle is checked; the Auto-color row and its options are disabled; toggle it off → the menu state returns as before | APPROVED |
| 10 | Mode OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical | APPROVED |

- Live UAT status: **APPROVED** (10/10 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 10 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Superseded in part by 261228-jgk (reference-first source + printPress), 261228-moi (full-reach pressure, Opacity ceiling, mode switch, Watercolor reveal) and 261228-obg (source-over Watercolor reveal) — the photo-print law stands.

## Next Phase Readiness

- Photo reveal is the photo-print law: Tool `'photoPrint'` (AQTL v15 tool code 5), the print gather/consumers with the pressure alpha and presence gate, the `setPhotoBase` channel fed by the placement-only `createAquarellePhotoBaseRaster`, record-gated cumulative live `syncPhotoBase`, cumulative selectors shared with the bake's `photoBaseBeforeStroke` snapshot.
- The rail colour-source thumb shows the active colour source; the Auto-color menu holds the Photo reveal toggle with the reveal-gated disabled law; a manual colour pick leaves reveal without touching the persisted pref; the three skill docs are updated.
- Automated proof: package build / check / suite (78 files, 1957 passed), app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph*
*Completed: 2026-12-28 — artist UAT APPROVED 2026-12-28 (10/10 rows)*

## Self-Check: PASSED

- Created files exist: `packages/efx-watercolor/src/playground/photoPrint.test.ts`, `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts`, `.planning/quick/261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph/261228-fmr-SUMMARY.md`
- Commits are ancestors of HEAD: `313744998`, `28c2aafd3`, `dfaeefcf7` (HEAD = `dfaeefcf7`)
