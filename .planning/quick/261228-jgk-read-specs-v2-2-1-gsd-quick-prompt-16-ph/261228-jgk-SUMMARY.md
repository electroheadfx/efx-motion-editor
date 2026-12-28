---
phase: 261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph
plan: 01
subsystem: paint-engine
tags: [photo-reveal, photo-print, photo-reference, pressure-opacity, printPress, uEdgePress, photoBaseReference, aquarellePhotoSource, switch-toggles, photo-peek, medium-engine, probe, skill-doc]

requires:
  - phase: 261228-fmr
    provides: "photo-print law: Tool 'photoPrint' (AQTL v15 tool code 5), the print gathers/consumers, PRINT_ALPHA, the setPhotoBase channel, the record-gated syncPhotoBase, the Auto-color menu Photo reveal row"
  - phase: 261227-qi8
    provides: "photo reveal mode: aquarellePhotoRevealEnabled + bare R toggle, aquarellePhotoPeekHeld + useAquarellePhotoPeek, PhysicsPaintPhotoPeekLayer"
  - phase: 261227-e2b
    provides: "photo base raster: createAquarellePhotoBaseRaster, photoBaseRaster bake option, the bake photo-base binds"
  - phase: 261217-s2u
    provides: "AquarellePhotoEvent placement + the shareable photo placement bake helpers"
  - phase: 67-UAT-2
    provides: "placement colour grade hue/saturation/contrast/exposure + reliefDepth"
provides:
  - "the authored-pressure print alpha: printPress(p) = clamp01(p)^PRINT_PRESS_POW (PRINT_PRESS_POW = 2, toothGate.ts — the ridgePress precedent), GLSL twin + uniform float uEdgePress in BRISTLE_PRINT_UNIFORMS, PRINT_ALPHA = clamp(g.shape) * printPress(uEdgePress) * step(1/255, uPrintB.a), Engine dabPhotoPrintPress snapshot from the per-sample authored pressure pr + uEdgePress bind on the dabPhotoPrint branch"
  - "the shared photo source shape: AquarellePhotoSourcePlacement (Pick of the AquarellePhotoEvent source fields) + photoSourcePlacementSignature (content signature over every source field) in payload/photoEvent.ts"
  - "the reference-first reveal photo source: photoReferencePlacement(track, sourceRef, projectWidth) + resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) in view/aquarellePhotoSource.ts (fail-closed null, visibleInStudio never gates) — ONE builder shared by live base, H peek and every bake path; recorded placements are the fallback when the reference is gone"
  - "live syncPhotoBase reference-first: resolvePhotoReferencePlacementAt first for both gates, efxPaintVersion in the compare-then-write key (reference edits rebind), recorded selectors fallback, layerId / projectWidth props threaded through PhysicsPaintCanvasMount from the Studio"
  - "the photoBaseReference bake seam: (frame) => placement | null option on aquarelleBake.ts; a photoPrint stroke binds [reference] at its startFrameOf frame else its recorded snapshot; signature-compared re-bind (never a bare count); signature recorded before the raster await (fail-soft, no retry); legacy frame-less bake rejects the option fail-closed; wired in bakeAquarelleScript / bakeAquarelleEventsToFrame / applyAquarelleEventsToKey + the three Studio closures"
  - "the reference-first H hold-to-peek: PhysicsPaintPhotoPeekLayer resolves the document photo reference first (regardless of Visibility) else getRecordedAquarellePhotoEvents() cumulatively (never the frame-anchored selector), efxPaintVersion in the effect deps; aquarellePhotoPeek helpers widened to the source shape"
  - "Auto-color dropdown switch toggles: two role=\"switch\" switches (aria-checked, track + knob + label spans reusing the photo-reference switch CSS), no checkbox input left; Auto-color switch flips + persists + closes the menu, Photo reveal switch toggles only (never persists, never closes); disabled law unchanged (disabled || reveal)"
  - "three skill docs updated (efx-studio-paint, efx-paint-photo-placement, efx-paint-auto-color)"
affects: [efx-studio-paint skill, efx-paint-photo-placement skill, efx-paint-auto-color skill, packages/efx-watercolor playground/payload/bake, app physic-paint view/engine/roto]

actuals:
  tokens: 35239
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A pure pressure-curve helper in toothGate.ts (ridgePress precedent) with a glslFloat-emitted GLSL twin declared in the consumer uniforms — one constant, never drifts; the authored point pressure (uEdgePress) weights the print alpha, the gather contact pressure stays untouched"
    - "A shared source shape (AquarellePhotoSourcePlacement = Pick of the event) + content signature (photoSourcePlacementSignature) so live base, peek and bake consume ONE builder and re-bind on content change, never a bare count"
    - "A frame-parameterized resolver seam (photoBaseReference?: (frame) => placement | null) on the bake, wired by the controller / Studio closures, with the legacy frame-less path rejecting the option fail-closed"
    - "A reference-revision key term (efxPaintVersion) in the live compare-then-write base key so document reference edits rebind the live photo base"
    - "role=\"switch\" toggles (button + aria-checked + track/knob/label spans) reusing the Photo Reference dialog switch CSS, no checkbox input, same order/labels/behaviour"

key-files:
  created:
    - app/src/components/physic-paint/view/aquarellePhotoSource.ts
    - app/src/components/physic-paint/view/aquarellePhotoSource.test.ts
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/payload/photoEvent.ts
    - packages/efx-watercolor/src/payload/photoEvent.test.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "The print alpha reads the AUTHORED stroke pressure: printPress(p) = clamp01(p)^PRINT_PRESS_POW with PRINT_PRESS_POW = 2 in toothGate.ts (the ridgePress precedent); the GLSL twin is declared in BRISTLE_PRINT_UNIFORMS (uniform float uEdgePress + printPress) and PRINT_ALPHA becomes clamp(g.shape) * printPress(uEdgePress) * step(1/255, uPrintB.a); the gather's contact uPressure stays pinned at 1 by Medium's pressureLink 0 and is not the print weight."
  - "The Engine snapshots the authored per-sample pressure (pr from pressureOf(s, q.p), non-finite -> 0, clamped to 0..1) onto dabPhotoPrintPress in stamp() and bindGather binds it to uEdgePress only on the dabPhotoPrint branch — the relief pass still binds its own uEdgePress after bindGather, and replay is carried by the recorded AquarellePoint.p (AQTL stays v15)."
  - "The reveal photo source is the document photo reference first: resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) builds ONE AquarellePhotoSourcePlacement via the pure photoReferencePlacement(track, verdict.ref, projectWidth) shared by live base, peek and bake; fail-closed null on a missing document / track / verdict / non-positive projectWidth; visibleInStudio never gates the source; recorded placements (reveal gate getRecordedAquarellePhotoEvents, script gate getAquarellePhotoEventsBefore) are the fallback when the reference is gone; no photo event is recorded or synthesized."
  - "Live = committed: syncPhotoBase resolves the reference first for both gates and adds efxPaintVersion to the compare-then-write key so reference edits rebind; the bake gains photoBaseReference?: (frame) => AquarellePhotoSourcePlacement | null — a photoPrint stroke binds [reference] at startFrameOf else its recorded snapshot, re-binds only on a changed photoSourcePlacementSignature (recorded before the raster await — fail-soft), the frame-less legacy bake rejects the option fail-closed, and the three entry points (bakeAquarelleScript / bakeAquarelleEventsToFrame / applyAquarelleEventsToKey) are wired from the controller + Studio closures."
  - "H hold-to-peek shows the same source the reveal print uses: the document photo reference first via resolvePhotoReferencePlacementAt (regardless of Visibility, the ghost's own drawReferencePlacementGraded with track opacity/transform/grade) else getRecordedAquarellePhotoEvents() cumulatively — never the old frame-anchored getAquarellePhotoEventsForFrame; efxPaintVersion in the effect deps; display-only (D-06), pointer-transparent, inert during playback unchanged."
  - "The Auto-color dropdown's two checkbox rows become role=\"switch\" switches (aria-checked, track + knob + label spans reusing .physics-paint-photo-reference-switch / -track / -knob / -label; no checkbox input left): Auto-color switch flips enabled + persists + closes the menu; Photo reveal switch calls toggleAquarellePhotoReveal (never persists, never closes); disabled law unchanged (Auto-color switch, grid px row, source row and Re-sample stepper render disabled || reveal; reveal switch disabled only by the button's own disabled prop)."

patterns-established:
  - "A pure pressure-curve helper with a glslFloat-emitted GLSL twin declared in the print uniforms — one constant, never drifts."
  - "A source-placement shape (Pick of the timeline event) + deterministic content signature shared by live base, peek and bake."
  - "A frame-parameterized resolver seam on the bake with signature-compared re-bind and a fail-closed legacy guard."
  - "A reference-revision term in the live compare-then-write base key."
  - "role=\"switch\" toggles reusing the existing switch CSS, no checkbox input, native disabled."

requirements-completed: [jgk-01, jgk-02, jgk-03, jgk-04, jgk-05, jgk-06]

coverage:
  - id: D1
    description: "Pen-pressure print opacity — printPress(p) = clamp01(p)^PRINT_PRESS_POW (PRINT_PRESS_POW = 2, toothGate.ts), GLSL twin + uniform float uEdgePress in BRISTLE_PRINT_UNIFORMS, PRINT_ALPHA = clamp(g.shape) * printPress(uEdgePress) * presence gate, Engine dabPhotoPrintPress snapshot + uEdgePress bind on the dabPhotoPrint branch; replay via recorded AquarellePoint.p (AQTL stays v15)"
    requirement: jgk-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (printPress curve tests: 0 -> 0, 1 -> 1, 0.5 -> 0.25, 0.2 -> 0.04, monotone sweep, clamp, NaN/Infinity -> 0; BRISTLE_PRINT_UNIFORMS + PRINT_ALPHA + all 12 print consumers carry printPress(uEdgePress) and never clamp(uPressure, 0.0, 1.0); Engine dabPhotoPrintPress snapshot after dabPhotoPrint, bindGather print-branch uEdgePress bind, relief pass still re-binds uEdgePress after bindGather)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That light pen pressure prints faint / translucent, repeated light passes build up toward opaque and full pressure prints 100 % in the live app (SPEC rows 5-6) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D2
    description: "Reference-first reveal photo source — AquarellePhotoSourcePlacement + photoSourcePlacementSignature (payload/photoEvent.ts), photoReferencePlacement + resolvePhotoReferencePlacementAt (view/aquarellePhotoSource.ts; fail-closed, visibleInStudio never gates), live syncPhotoBase reference-first with efxPaintVersion key term, recorded selectors fallback, layerId / projectWidth threaded from the Studio"
    requirement: jgk-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoSource.test.ts (null document / null track / null verdict / invalid projectWidth -> null; full track + verdict -> placement with sourceRef = verdict.ref, transform copied, opacity, blendMode, reliefDepth, grade, projectWidth; visibleInStudio false still resolves; absent grade fields default to 0; transform copied by value); packages/efx-watercolor/src/payload/photoEvent.test.ts (signature deterministic, changes on every source field, event satisfies AquarellePhotoSourcePlacement); app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (reference-first sync slices + ordering pin + efxPaintVersion key term)"
        status: pass
    human_judgment: true
    rationale: "That a loaded, shown photo reference prints in photo reveal with no Paint placement (and that the reference as it currently is wins over a recorded Paint placement — SPEC rows 1-4, 12) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Live = committed bake seam — photoBaseReference?: (frame) => AquarellePhotoSourcePlacement | null on aquarelleBake.ts; photoPrint stroke binds [reference] at startFrameOf else recorded snapshot; signature-compared re-bind (never a bare count); signature recorded before the raster await; legacy frame-less bake rejects the option fail-closed; wired in bakeAquarelleScript / bakeAquarelleEventsToFrame / applyAquarelleEventsToKey + the three Studio closures; physicsPaintPhotoPlacementBake / aquarellePhotoPeek helpers widened to the source shape"
    requirement: jgk-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts (7 new cases: reference placement at the stroke frame; reference wins over a recorded snapshot; resolver null -> recorded snapshot; re-bind on changed signature, no re-bind on same signature; no synthetic photo event; legacy no-frameCount bake fails closed 'photoBaseReference needs an explicit frameCount'); app/src/components/physic-paint/PhysicsPaintStudio.test.ts (three photoBaseReference closures, lift-erase ref-derived read, photoPeek layerId/projectWidth); app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts (bare source placement accepted); app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts (source placement accepted)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical (absent a reference the bake stays byte-identical)"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, leave-reopen, Apply and the Play Script bake replay the reveal stroke (reference print + pressure opacity) identically — live = committed (SPEC row 9) — is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D4
    description: "H hold-to-peek shows the photo reference first — PhysicsPaintPhotoPeekLayer resolves the document photo reference via resolvePhotoReferencePlacementAt(layerId, currentFrame, projectWidth) regardless of Visibility, else getRecordedAquarellePhotoEvents() cumulatively (never the frame-anchored selector), efxPaintVersion in the effect deps; aquarellePhotoPeek helpers widened to the source shape; display-only (D-06) unchanged"
    requirement: jgk-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts (reference-first resolver pins, reference ? [reference] : getRecordedAquarellePhotoEvents(), negative pin no getAquarellePhotoEventsForFrame, layerId / projectWidth props, efxPaintVersion effect dep, decode-cache / drawReferencePlacementGraded / shouldDrawPhotoPeek / planPhotoPeekDraws pins kept); app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts (planPhotoPeekDraws accepts the source placement)"
        status: pass
    human_judgment: true
    rationale: "That holding H shows the photo reference even with Visibility off and without any Paint placement, and shows the recorded placement(s) when the reference is gone (SPEC rows 7-8), is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D5
    description: "Auto-color dropdown switch toggles — two role=\"switch\" switches (Auto-color then Photo reveal, before the grid px row), aria-checked, track + knob + label spans reusing the photo-reference switch CSS, no checkbox input left; Auto-color switch flips + persists + closes; Photo reveal switch toggles toggleAquarellePhotoReveal (never persists, never closes); disabled law unchanged (disabled || reveal)"
    requirement: jgk-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (23 tests: switch order before 2 px, track/knob/label markup, reveal toggle without persisting / closing, reveal-ON disabled law with stored marks, reveal-OFF re-enable, renders-only-while-open, source pins incl. not.toContain('type=\"checkbox\"'))"
        status: pass
    human_judgment: true
    rationale: "That the Auto-color dropdown renders the two rows as switch toggles with the same behaviour and the Auto-color switch and options disabled while reveal is on (SPEC row 10) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D6
    description: "Docs + full gate set + SUMMARY — three skill docs carry the authored-pressure print alpha, the reference-first reveal source and the switch toggles; package build/check/full vitest, app tsc, app vitest allow-list, four probe compares, baselines byte-identical; SUMMARY with the 12 SPEC UAT rows verbatim PENDING"
    requirement: jgk-06
    verification:
      - kind: other
        ref: "grep keyword gates: printPress + uEdgePress + resolvePhotoReferencePlacementAt (efx-studio-paint), resolvePhotoReferencePlacementAt + photoBaseReference + printPress (efx-paint-photo-placement), resolvePhotoReferencePlacementAt + role=\"switch\" (efx-paint-auto-color)"
        status: pass
      - kind: integration
        ref: "Task 3 automated chain (package build/check/vitest, app tsc + vitest JSON allow-list, photo-blend / blender / neutral-identity / watercolor-50 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 12 SPEC acceptance rows are the artist's live UAT; automated gates are green and all 12 live rows are APPROVED (artist) 2026-12-28 (see the Live UAT table)."

duration: 18min
completed: 2026-12-28
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: aebe9e4d4bb3ed911d46f419adb2d33200203095
commits: 3
plan_head_after: 94b8a2d750f9d7f91f2e01c1acc802421ff4f037
---

# Phase 261228-jgk: Photo reveal × photo reference source, pen-pressure print opacity, switch toggles, H peek reference (SPECS/v2.2.1/GSD-QUICK-PROMPT-16-photo-reveal-reference-print-opacity.md)

**Photo reveal now prints the document photo reference first — no Paint placement needed: `resolvePhotoReferencePlacementAt` builds ONE `AquarellePhotoSourcePlacement` from the `photoReference` track + `getReferenceSourceFrameVerdict` (Visibility never gates; recorded placements stay the fallback; no photo event is recorded or synthesized) shared by the live `syncPhotoBase` (`efxPaintVersion` in the key), the H hold-to-peek and every bake path (the `photoBaseReference` seam on `bakeAquarelleScript` / `bakeAquarelleEventsToFrame` / `applyAquarelleEventsToKey`, signature-compared re-bind, legacy fail-closed). The print alpha reads the AUTHORED pen pressure through `uEdgePress` + the `printPress(p) = clamp01(p)^PRINT_PRESS_POW` curve (`PRINT_PRESS_POW = 2`) — light press faint, passes accumulate, full press 100 %, zero pressure nothing. The Auto-color dropdown's two rows are `role="switch"` switch toggles.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-16-photo-reveal-reference-print-opacity.md` (read specs v2.2.1, Quick 16).

## Performance

- **Duration:** 18 min (quick task)
- **Started:** 2026-12-28T14:04:16Z
- **Completed:** 2026-12-28T14:22:00Z
- **Tasks:** 3
- **Files changed:** 28 across the 3 task commits (2 created, 26 modified: 4 package files in Task 1, 16 app files + 2 new in Task 2, 6 files in Task 3 — 2 component files + 3 skill docs + 1 contract-test pin auto-fix); SUMMARY left for the orchestrator docs commit.

## The law (quick 261228-jgk)

- **§1 Pen-pressure print opacity (Task 1).** `toothGate.ts`: beside `ridgePress`, `export const PRINT_PRESS_POW = 2` and `export function printPress(p: number): number { if (!Number.isFinite(p)) return 0; return Math.pow(clamp01(p), PRINT_PRESS_POW) }` (same `clamp01` usage and non-finite → 0 guard as `ridgePress`). `shaders.ts`: imports `PRINT_PRESS_POW` beside the toothGate import; `BRISTLE_PRINT_UNIFORMS` becomes a template emitting `uniform sampler2D uPrintA;`, `uniform sampler2D uPrintB;`, `uniform float uEdgePress;`, `const float PRINT_PRESS_POW = ${glslFloat(PRINT_PRESS_POW)};` and `float printPress(float p){ return pow(clamp(p, 0.0, 1.0), PRINT_PRESS_POW); }`; `PRINT_ALPHA` becomes `float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * step(1.0 / 255.0, texture(uPrintB, vUv).a);` — the shape factor and the photo-presence gate unchanged, the contact `uPressure` factor gone; all 12 print consumers and the deposit/cover helpers keep their text (they consume the alpha `a`). `Engine.ts`: `private dabPhotoPrintPress = 0;` beside `dabPhotoPrint`; in `stamp` right after `this.dabPhotoPrint = s.tool === 'photoPrint';` the line `this.dabPhotoPrintPress = Number.isFinite(pr) ? Math.min(1, Math.max(0, pr)) : 0;` (the authored per-sample pressure `pr` from `pressureOf(s, q.p)` / the shipped `simPressure`); in `bindGather`'s `if (this.dabPhotoPrint)` branch `gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);` — NOT beside the shared `uPressure` bind (the relief pass calls `bindGather` then re-binds its own `uEdgePress`, which keeps winning there; null locations on programs without the uniform are ignored). The contact `uPressure` bind, `pressureLink 0`, the relief/ridge binds, `PRINT_COLOR`, `PRINT_TARGET`, `photoPrintDeposit`, `photoPrintCover` and every non-print gather/consumer untouched. Replay is carried by the recorded `AquarellePoint.p` — AQTL stays v15, no payload change.

- **§2 Reference-first reveal photo source (Task 2).** `payload/photoEvent.ts`: `export type AquarellePhotoSourcePlacement = Pick<AquarellePhotoEvent, 'sourceRef' | 'transform' | 'opacity' | 'projectWidth' | 'blendMode' | 'reliefDepth' | 'hue' | 'saturation' | 'contrast' | 'exposure'>` (an `AquarellePhotoEvent` is structurally assignable) and `export function photoSourcePlacementSignature(placement)` joining sourceRef, transform x/y/scaleX/scaleY/rotation, opacity, projectWidth, blendMode, reliefDepth, hue, saturation, contrast, exposure with `'|'`. NEW `view/aquarellePhotoSource.ts`: `photoReferencePlacement(track, sourceRef, projectWidth)` returns the ONE placement (`transform` copied by value, `opacity` / `blendMode` / `reliefDepth` from the track, grade `track.* ?? 0`, `projectWidth` = arg); `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)` fail-closed null when `projectWidth` is not finite or `<= 0`, `getDocument(layerId)` is missing, `document.photoReference` is null, or `physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame)` is null — else `photoReferencePlacement(track, verdict.ref, projectWidth)`; `visibleInStudio` is never read. `AquarelleCanvasLayer.tsx`: props `layerId?: string | null; projectWidth?: number;` + `layerIdRef` / `projectWidthRef` (synced beside `widthRef`); `syncPhotoBase` adds `const referenceVersion = efxPaintVersion.value; const layerId = layerIdRef.current; const projectWidth = projectWidthRef.current;`, the compare key `frame:gate:revision:version:referenceVersion:WxH` (`'off'` branch stays `'off'`), and the reference-first selection `const reference = layerId ? resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) : null; const placements = reference ? [reference] : gate === 'reveal' ? getRecordedAquarellePhotoEvents() : getAquarellePhotoEventsBefore(printStrokes[printStrokes.length - 1]!);` — the reference wins for BOTH gates, the recorded selectors remain the fallback, the frame-anchored selector is never read. `PhysicsPaintCanvasMount.tsx` forwards `layerId={props.layerId ?? null}` / `projectWidth={props.projectWidth ?? 0}` (value props); the Studio threads `layerId: mountLayerId, projectWidth: projectCanvasWidth` into the canvas mount props and `photoPeek: programMonitorLayerId ? { currentFrame, isPlaying, width: canvasWidth, height: canvasHeight, layerId: programMonitorLayerId, projectWidth: projectCanvasWidth } : null`. `physicsPaintPhotoPlacementBake.ts`: `ResolvedPlacement.placement`, `resolvePlacements` and `createAquarellePhotoBaseRaster` widened to `AquarellePhotoSourcePlacement` (type-only; the combined payload type import).

- **§3 Live = committed bake seam (Task 2).** `aquarelleBake.ts`: options gain `photoBaseReference?: (frame: number) => AquarellePhotoSourcePlacement | null` and `photoBaseRaster`'s placement parameter widens to `readonly AquarellePhotoSourcePlacement[]`; inside `bakeProgressive`: `isPhotoPrintStroke(stroke)` = `(stroke.engine as { tool?: string } | undefined)?.tool === 'photoPrint'` and `photoBaseForStroke(stroke)` returning `[reference]` when a photoPrint stroke's `options.photoBaseReference(startFrameOf.get(stroke) ?? 0)` is non-null else `photoBaseBeforeStroke.get(stroke) ?? null`; `ReplayState.photoBase` becomes `{ signature: string | null }` (initial `{ signature: null }`); `bindPhotoBase` compares `pending.map(photoSourcePlacementSignature).join('\n')` against `state.photoBase.signature` (no re-bind on the same content), records the signature BEFORE checking the raster (fail-soft, no retry), then `seams.setUnderlay!(raster, false); seams.setPhotoBase!(raster);`; the fallback-window guard also accepts `isPhotoPrintStroke(entry.stroke)`. The sibling frame-less legacy closure stays byte-identical except ONE fail-closed precondition: `if (options.photoBaseReference) { failure.record('precondition', -1, new Error('photoBaseReference needs an explicit frameCount')); return { ok: false, reason: 'failed', cause: failure.cause() }; }`. `photoBaseBeforeStroke`, `photosByFrame` / `activePhotosByFrame`, `compositePhotoPlacements`, `depositPhotoRelief` and the ON-reset clear untouched — never a synthetic photo event. `physicsPaintRotoPlayScriptController.ts`: `bakeAquarelleScript` builds `const launch = ports.getLaunchContext(); const photoBaseReference = launch ? (frame) => resolvePhotoReferencePlacementAt(launch.layerId, start + frame, launch.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH) : undefined;` and spreads `...(photoBaseReference ? { photoBaseReference } : {})` into the bake options; `bakeAquarelleEventsToFrame` and `applyAquarelleEventsToKey` input types gain the optional `photoBaseReference` field and forward it with the same spread. Studio closures: `photoBaseReference: (frame) => { const layerId = launchContext?.layerId; return layerId ? resolvePhotoReferencePlacementAt(layerId, target.appFrame + frame, projectCanvasWidth) : null; }` at the `applyAquarelleEventsToKey` caller; the same with `appFrame + frame` at the `bakeAquarelleEventsToFrame` recovery call; and the ref-derived `photoBaseReference: (frame) => resolvePhotoReferencePlacementAt(launch.layerId, plan.frame + frame, launch.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH)` at the lift-erase re-bake (reads the ref-derived `launch`, never the render-state `launchContext`). Absent a reference every shipped path is byte-identical (probe compares pass, baselines unchanged).

- **§4 H hold-to-peek reference (Task 2).** `view/aquarellePhotoPeek.ts`: `planPhotoPeekDraws` / `photoPeekColorGrade` / `resolvePhotoPeekPlacement` widened to the source shape (`readonly AquarellePhotoSourcePlacement[]` / `Pick<AquarellePhotoSourcePlacement, ...>`), header comment updated. `view/PhysicsPaintPhotoPeekLayer.tsx`: props add `readonly layerId: string | null;` and `readonly projectWidth: number;`; the effect computes `const reference = props.layerId ? resolvePhotoReferencePlacementAt(props.layerId, props.currentFrame, props.projectWidth) : null; const events = reference ? [reference] : getRecordedAquarellePhotoEvents();` (the frame-anchored selector import is gone — a negative pin asserts it), then the shipped `clearRect`, `shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)`, `planPhotoPeekDraws(events, ...)` and the `drawReferencePlacementGraded` loop (the reference placement carries opacity + grade — the ghost's own draw law); effect deps add `props.layerId`, `props.projectWidth` and `efxPaintVersion.value` beside `aquarellePhotoPeekHeld.value`, `aquarelleStrokesRevision.value`, `physicPaintVersion.value`. Display-only (D-06), `.physics-paint-photo-peek` seat, `pointer-events: none`, `aria-hidden`, inert during playback — unchanged.

- **§5 Auto-color menu switch toggles (Task 3).** `PhysicsPaintAutoColorButton.tsx`: the two `<label class="physics-paint-onion-toggle-row">` checkbox rows are replaced by two `<button type="button" role="switch" aria-checked={... ? 'true' : 'false'} class={\`physics-paint-photo-reference-switch physics-paint-auto-color-switch${on ? ' is-on' : ''}\`}>` toggles, children `<span class="physics-paint-photo-reference-switch-track" aria-hidden="true"><span class="physics-paint-photo-reference-switch-knob" /></span>` + `<span class="physics-paint-photo-reference-switch-label">Auto-color | Photo reveal</span>`, in the shipped order (Auto-color first, Photo reveal second, before the grid px row). Auto-color switch `disabled={disabled || reveal}`, `onClick` `const next = !enabled; setAquarelleAutoColorEnabled(next); persistAquarelleAutoColor(); setAquarelleAutoColorMenuOpen(false);`; Photo reveal switch `aria-checked={reveal ? 'true' : 'false'}`, `disabled={disabled}`, `onClick={() => { toggleAquarellePhotoReveal(); }}`. No `<input type="checkbox">` left; the trigger, grid px row, source row, SliderStepper and listener effect byte-identical (their `disabled || reveal` / `disabled || reveal || unavailable` expressions untouched). Header comment extended with the `quick 261228-jgk` paragraph.

- **§6 Docs + gates + SUMMARY (Task 3).** `.claude/skills/efx-studio-paint/SKILL.md` (authored pen-pressure print alpha: `printPress`, `PRINT_PRESS_POW = 2`, `uEdgePress`, the `pressureLink 0` contact-pressure note, `AquarellePoint.p` replay, AQTL v15; reference-first photo source `resolvePhotoReferencePlacementAt` / `photoReferencePlacement` / `efxPaintVersion` key term / `photoBaseReference` seam; H peek reference; `role="switch"` menu toggles), `.claude/skills/efx-paint-photo-placement/SKILL.md` (keywords `resolvePhotoReferencePlacementAt`, `photoReferencePlacement`, `photoBaseReference`, `AquarellePhotoSourcePlacement`, `photoSourcePlacementSignature`, `printPress`, `uEdgePress`, `PRINT_PRESS_POW`; the `**Reveal photo source — the photo reference first (quick 261228-jgk)**` bullet; `**Menu switch toggles**` bullet; reference-first hold-to-peek bullet), `.claude/skills/efx-paint-auto-color/SKILL.md` (keywords + `resolvePhotoReferencePlacementAt`, `photoBaseReference`, `printPress`, `uEdgePress`, `role="switch"`; the two-switch menu bullet, authored-pressure reveal-stroke sentence, hold-H reference-first sentence).

## Task Commits

Each task was committed atomically:

1. **Task 1: Pen-pressure print opacity — printPress curve → uEdgePress → PRINT_ALPHA → dabPhotoPrintPress** - `57208ed07` (feat) — 4 files (+134/-13)
2. **Task 2: Reference-first reveal photo source — live base, H peek, every bake path** - `94191b2a6` (feat) — 18 files (+885/-65)
3. **Task 3: Auto-color menu switch toggles, skill docs, stamp-contract pin** - `94b8a2d75` (feat) — 6 files (+295/-153)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `PRINT_PRESS_POW = 2` + `printPress(p)` (clamp01 ^ pow, non-finite → 0) beside `ridgePress`.
- `packages/efx-watercolor/src/playground/shaders.ts` — `PRINT_PRESS_POW` import; `BRISTLE_PRINT_UNIFORMS` template with `uniform float uEdgePress;`, the `glslFloat` exponent and the `printPress` GLSL twin; `PRINT_ALPHA` reads `printPress(uEdgePress)`; header comment.
- `packages/efx-watercolor/src/playground/Engine.ts` — `private dabPhotoPrintPress = 0;`, `this.dabPhotoPrintPress = Number.isFinite(pr) ? Math.min(1, Math.max(0, pr)) : 0;` in `stamp`, `if (this.dabPhotoPrint) gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);` in `bindGather`.
- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — moved `BRISTLE_PRINT_UNIFORMS` / `PRINT_ALPHA` / consumer pins to the `printPress(uEdgePress)` literals; new tests: `printPress` curve (0 / 1 / 0.5 / 0.2, monotone sweep, clamp, NaN / Infinity → 0), every print consumer declares `uEdgePress` + `printPress` and never `clamp(uPressure, 0.0, 1.0)`, Engine `dabPhotoPrintPress` snapshot + print-branch bind + relief-pass override order.
- `packages/efx-watercolor/src/payload/photoEvent.ts` / `.test.ts` — `AquarellePhotoSourcePlacement` + `photoSourcePlacementSignature`; signature determinism / per-field change / event assignability tests.
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` / `aquarelleBake.photoBase.test.ts` — `photoBaseReference` option, widened `photoBaseRaster` placements, `isPhotoPrintStroke` / `photoBaseForStroke`, `photoBase.signature` re-bind, fallback-window guard, legacy fail-closed precondition; 7 new tests.
- `app/src/components/physic-paint/view/aquarellePhotoSource.ts` (new) — `photoReferencePlacement` + `resolvePhotoReferencePlacementAt`.
- `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts` (new) — 150 lines: resolver null paths, full placement, Visibility ignored, grade defaults, transform by value.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` / `aquarelleLayerContract.test.ts` — `layerId` / `projectWidth` props + refs, reference-first `syncPhotoBase` with `efxPaintVersion` key term; contract pins + ordering pin.
- `app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx` — forwards `layerId` / `projectWidth`.
- `app/src/components/physic-paint/view/aquarellePhotoPeek.ts` / `.test.ts`, `PhysicsPaintPhotoPeekLayer.tsx` / `.test.ts` — source-shape helpers, reference-first peek, `efxPaintVersion` dep; pins moved.
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` / `.test.ts` — source-shape widening; bare source placement test.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — `photoBaseReference` wiring on `bakeAquarelleScript` / `bakeAquarelleEventsToFrame` / `applyAquarelleEventsToKey`.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` / `PhysicsPaintStudio.test.ts` — `layerId` / `projectWidth` threads, `photoPeek` fields, three `photoBaseReference` closures; pins.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` / `.test.ts` — the two `role="switch"` rows; test helpers `switches` / `autoColorSwitch` / `revealSwitch` / `segmentedButtons`, updated `menuButtons` count 5 → 7, 23 tests.
- `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` — the payload type import pin moved to the widened literal (auto-fix, see Deviations).
- `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` — the jgk law text and keywords.

## Pins moved

- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — `BRISTLE_PRINT_UNIFORMS` exact pin → the template (uPrintA / uPrintB / uEdgePress / `PRINT_PRESS_POW` / `printPress`), `PRINT_ALPHA` literal → `printPress(uEdgePress)` form, consumer pins, Engine-wiring pins; new curve tests.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` — widened the raster spy / source helpers for the source shape; 6 new jgk cases.
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts` — bare `AquarellePhotoSourcePlacement` case under `createAquarellePhotoBaseRaster (quick 261227-e2b)`.
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — `syncPhotoBase` reference-first pins (`referenceVersion` / `layerId` / `projectWidth` reads, `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)` line, `reference ? [reference]`, ordering pin, props + refs sync pins); existing negative pins kept.
- `app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts` / `PhysicsPaintPhotoPeekLayer.test.ts` — source-shape acceptance case; resolver-first / `reference ? [reference] : getRecordedAquarellePhotoEvents()` / negative `getAquarellePhotoEventsForFrame` / props / `efxPaintVersion.value` dep pins.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — `photoPeek` `layerId: programMonitorLayerId, projectWidth: projectCanvasWidth`, `layerId: mountLayerId, projectWidth: projectCanvasWidth`, the three `photoBaseReference:` closures (count 3; `target.appFrame + frame` / `appFrame + frame` / `plan.frame + frame`), the ref-derived lift-erase literal and the no-`launchContext?.layerId` slice pin.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — `checkboxInput` → `switches` / `autoColorSwitch` / `revealSwitch` / `segmentedButtons`; `menuButtons.length === 5` → `7`; the fmr Photo reveal describe rewritten for switch markup (6 tests); source pins moved to `role="switch"`, `aria-checked`, the switch CSS classes and `not.toContain('type="checkbox"')`.
- `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` — the payload import pin `import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload'` → the widened `import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload'` (test title updated to "placement types").

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| jgk-01 reveal photo source — reference first (track + verdict → placement; Visibility never gates; recorded fallback; no photo event) | Task 2 §2 | `aquarellePhotoSource.test.ts`; `photoEvent.test.ts`; `aquarelleLayerContract.test.ts` |
| jgk-02 live = committed bake seam (photoBaseReference across all entry points, signature re-bind, no synthetic event, legacy fail-closed) | Task 2 §3 | `aquarelleBake.photoBase.test.ts` (7 new cases); `PhysicsPaintStudio.test.ts`; `physicsPaintPhotoPlacementBake.test.ts`; probe compares PASS, baselines byte-identical |
| jgk-03 pen-pressure print opacity (printPress curve, uEdgePress GLSL twin, PRINT_ALPHA, dabPhotoPrintPress, AquarellePoint.p replay, AQTL v15) | Task 1 | `photoPrint.test.ts` (curve + consumer + Engine pins); `probe` compares PASS |
| jgk-04 Auto-color dropdown switch toggles (role="switch", track + knob + label, no checkbox, same behaviour / disabled law) | Task 3 §5 | `PhysicsPaintAutoColorButton.test.ts` (23 tests) |
| jgk-05 H peek reference (reference first regardless of Visibility, recorded placements cumulatively otherwise, efxPaintVersion dep) | Task 2 §4 | `PhysicsPaintPhotoPeekLayer.test.ts`; `aquarellePhotoPeek.test.ts` |
| jgk-06 docs + gates + SUMMARY (three SKILL.md, full gate chain, 12 UAT rows verbatim PENDING) | Task 3 §6 | gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup ESM + DTS build success) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 78 files / 1970 passed | 8 skipped (1978) |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`); 11572 tests, 11466 passed, 9 failed all inside the two allow-listed files |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (paper 2ef0cde0 / transparent 72bd70df / white 97c0dc09 / pigment 44e9fa5b, 512x512) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | printPress + uEdgePress + resolvePhotoReferencePlacementAt (efx-studio-paint) / resolvePhotoReferencePlacementAt + photoBaseReference + printPress (efx-paint-photo-placement) / resolvePhotoReferencePlacementAt + role="switch" (efx-paint-auto-color) | PASS |
| 5 SUMMARY | this file | exists, non-empty, contains PENDING |

## Decisions Made

- Pen-pressure print opacity: the print alpha reads the AUTHORED stroke pressure — `printPress(p) = clamp01(p)^PRINT_PRESS_POW` with `PRINT_PRESS_POW = 2` in `toothGate.ts` (the `ridgePress` precedent); the GLSL twin is declared in `BRISTLE_PRINT_UNIFORMS` (`uniform float uEdgePress` + `printPress`) and `PRINT_ALPHA` becomes `clamp(g.shape) * printPress(uEdgePress) * step(1/255, uPrintB.a)`; the gather's contact `uPressure` stays pinned at 1 by Medium's `pressureLink 0` and is not the print weight.
- The Engine snapshots the authored per-sample pressure (`pr` from `pressureOf(s, q.p)`, non-finite → 0, clamped 0..1) onto `dabPhotoPrintPress` in `stamp()` and `bindGather` binds it to `uEdgePress` only on the `dabPhotoPrint` branch — the relief pass still binds its own `uEdgePress` after `bindGather`; replay is carried by the recorded `AquarellePoint.p` (AQTL stays v15).
- The reveal photo source is the document photo reference first: `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)` builds ONE `AquarellePhotoSourcePlacement` via the pure `photoReferencePlacement(track, verdict.ref, projectWidth)` shared by live base, peek and bake; fail-closed null on a missing document / track / verdict / non-positive projectWidth; `visibleInStudio` never gates the source; recorded placements (reveal gate `getRecordedAquarellePhotoEvents`, script gate `getAquarellePhotoEventsBefore`) are the fallback when the reference is gone; no photo event is recorded or synthesized.
- Live = committed: `syncPhotoBase` resolves the reference first for both gates and adds `efxPaintVersion` to the compare-then-write key so reference edits rebind; the bake gains `photoBaseReference?: (frame) => AquarellePhotoSourcePlacement | null` — a `photoPrint` stroke binds `[reference]` at `startFrameOf` else its recorded snapshot, re-binds only on a changed `photoSourcePlacementSignature` (recorded before the raster await — fail-soft), the frame-less legacy bake rejects the option fail-closed, and `bakeAquarelleScript` / `bakeAquarelleEventsToFrame` / `applyAquarelleEventsToKey` are wired from the controller + Studio closures.
- H hold-to-peek shows the same source the reveal print uses: the document photo reference first via `resolvePhotoReferencePlacementAt` (regardless of Visibility, the ghost's own `drawReferencePlacementGraded` with track opacity/transform/grade) else `getRecordedAquarellePhotoEvents()` cumulatively — never the old frame-anchored `getAquarellePhotoEventsForFrame`; `efxPaintVersion` in the effect deps; display-only (D-06), pointer-transparent, inert during playback unchanged.
- The Auto-color dropdown's two checkbox rows become `role="switch"` switches (aria-checked, track + knob + label spans reusing `.physics-paint-photo-reference-switch` / `-track` / `-knob` / `-label`; no checkbox input left): Auto-color switch flips enabled + persists + closes the menu; Photo reveal switch calls `toggleAquarellePhotoReveal` (never persists, never closes); disabled law unchanged (`disabled || reveal`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stamp-contract payload import pin moved to the widened literal**
- **Found during:** Task 3 (full app vitest gate)
- **Issue:** `physicsPaintReferenceStampContract.test.ts` pinned `import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload'` in `physicsPaintPhotoPlacementBake.ts`; Task 2 widened that import to `import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload'`, so the pin failed in the full app vitest run.
- **Fix:** moved the pin to the widened literal with a `quick 261228-jgk` comment and retitled the test to "payload placement types"; no other loosening.
- **Files modified:** `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts`
- **Verification:** `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` → 7 tests pass; full app suite allow-list pass.
- **Committed in:** `94b8a2d75` (part of Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 Rule 1)
**Impact on plan:** The pin move is the expected fallout of the Task 2 source-shape widening; no scope creep.

## Issues Encountered

- Full app vitest runs (3 attempts): run 1 failed on the stamp-contract pin above (fixed, deviation 1) and one bridge timeout flake; run 2 failed only on the bridge timeout; run 3 passed with only the two pre-existing failing files. `src/lib/physicPaintBridge.test.ts`'s "63-05 brush-tip realm channels import round trip" timed out at 20000 ms under full-suite CPU contention (system load avg ~15–20) — passes standalone (`pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` → 222 passed | 1 skipped, ~3.1 s).
- `builtinBrushTips.test.ts` took 17.5 s in one run under the same load (passed).
- Task 3 targeted runs: `PhysicsPaintAutoColorButton.test.ts` (23 passed); the four other button-referencing tests (`ForegroundBackgroundSwatch.test.ts`, `aquarelleColorPicker.test.ts`, `PhysicsPaintPalette.test.ts`, `PhysicsPaintCanvasActionStack.test.ts`) → 108 passed.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo reference loaded and visible (Show reference on), nothing applied via Paint; toggle reveal (R) and brush with the Medium response | the reference photo prints where the brush passes — its pixels, the tip shape and the paint's relief — no Paint needed | APPROVED |
| 2 | Same with the reference hidden (Visibility off) | reveal still prints the reference photo | APPROVED |
| 3 | Photo reference removed (Remove photo reference) after a Paint placement was recorded | reveal prints from the recorded placement (the shipped fmr law) | APPROVED |
| 4 | Reference present + a recorded Paint placement present; move the reference / change its opacity | the reference as it is now is what prints (reveal follows the reference) | APPROVED |
| 5 | Light pen pressure vs full pen pressure in photo reveal | light = faint / translucent photo; full = opaque photo (100 % over the paint) | APPROVED |
| 6 | Repeated light-pressure passes over the same spot | the photo's opacity builds up locally, pass after pass, toward opaque | APPROVED |
| 7 | Hold H | shows the photo reference (the Show reference picture) even with Visibility off and without any Paint placement; release hides it | APPROVED |
| 8 | Hold H on a frame with a recorded placement (no reference) | shows the recorded placement(s) — the same photo source the reveal would print | APPROVED |
| 9 | Undo / redo, leave-reopen, Apply, Play Script bake | the reveal stroke (reference print + pressure opacity) replays identically — live = committed | APPROVED |
| 10 | Auto-color dropdown | the two rows are switch toggles (Auto-color + Photo reveal) — same behaviour: the reveal toggle never persists / never closes the menu; the Auto-color switch and options are disabled while reveal is on | APPROVED |
| 11 | Mode OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes) | APPROVED |
| 12 | No reference and no placement | nothing is deposited (no crash, no Blend) | APPROVED |

- Live UAT status: **APPROVED** (12/12 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 12 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Superseded in part by 261228-moi (PRINT_PRESS_FULL 0.8, the one mode switch, Opacity ceiling, Watercolor reveal) and 261228-obg (source-over Watercolor reveal) — the reference-first source, printPress, H peek and switch law stand.

## Next Phase Readiness

- Photo reveal prints the document photo reference first (Track transform/opacity/blend/relief/grade + verdict ref → `AquarellePhotoSourcePlacement`), recorded placements as the fallback, same source in the live base (`efxPaintVersion` key), the H peek and every bake path (`photoBaseReference`, signature re-bind, legacy fail-closed).
- The print alpha reads the authored pen pressure (`printPress(uEdgePress)`, `PRINT_PRESS_POW = 2`), light press faint / passes accumulate / full press 100 % / zero pressure nothing; AQTL stays v15 and the recorded `AquarellePoint.p` carries the replay.
- The Auto-color dropdown rows are `role="switch"` toggles with the shipped order, labels, persist/close behaviour and disabled law; three skill docs updated.
- Automated proof: package build / check / suite (78 files, 1970 passed), app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph*
*Completed: 2026-12-28 — artist UAT APPROVED 2026-12-28 (12/12 rows)*

## Self-Check: PASSED

- Created files exist: `app/src/components/physic-paint/view/aquarellePhotoSource.ts`, `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts`, `.planning/quick/261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph/261228-jgk-SUMMARY.md`
- Commits are ancestors of HEAD: `57208ed07`, `94191b2a6`, `94b8a2d75` (HEAD = `94b8a2d75`)
- Plan commits measured from the on-disk ledger: `aebe9e4d4bb3ed911d46f419adb2d33200203095..94b8a2d750f9d7f91f2e01c1acc802421ff4f037` = 3 commits
- Coverage block: `uat.classify-coverage` → total 6, `missing_block: false`, `errors: []`
