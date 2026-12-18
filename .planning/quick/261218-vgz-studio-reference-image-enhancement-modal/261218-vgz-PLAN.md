---
phase: 261218-vgz
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/efx-paint/document/efxPaintDocument.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.ts
  - app/src/efx-paint/document/efxPaintDocumentRevision.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.test.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts
  - app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts
  - app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts
  - app/src/stores/efxPaintStore.ts
  - app/src/stores/efxPaintStore.photoReference.test.ts
  - app/src/stores/efxPaintStore.test.ts
  - app/src/stores/projectStore.test.ts
  - app/src/components/physic-paint/blendModeCss.ts
  - app/src/components/physic-paint/blendModeCss.test.ts
  - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
  - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts
  - app/src/testUtils/packageFixture.ts
  - app/src/lib/physicPaintBridge.launchPackBytes.test.ts
  - packages/efx-watercolor/src/payload/photoEvent.ts
  - packages/efx-watercolor/src/payload/photoEvent.test.ts
  - packages/efx-watercolor/src/payload/codec.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts
  - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
  - app/src/components/physic-paint/view/aquarellePhotoPick.test.ts
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts
  - app/src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts
  - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts
  - app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts
  - app/src/stores/physicPaintStore.ts
  - app/src/stores/physicPaintStore.test.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
autonomous: true
requirements:
  - vgz-01
  - vgz-02
  - vgz-03
  - vgz-04
  - vgz-05
  - vgz-06
  - vgz-07
estimate:
  tokens: 60000
  raw_tokens: 120000
  tasks: 3
  confidence: med
must_haves:
  truths:
    - "The Photo Reference dialog actions row is one row, left to right: Import/Replace source (blue), Paint, and Remove (only when a source exists). Paint is a compact neutral button (not full-width, not solid blue) with an orange hover/focus treatment, stays native-disabled with its title reason, and the old full-width footer Paint button is gone."
    - "In the Colour reference list the selected row (a photo placement or the Document photo default) is shown as bold orange text with no blue selection fill and no dot marker; clicking a row designates it; clicking the trash button deletes the placement."
    - "The dialog toggle row shows two toggles labelled 'Toggle Lock' and 'Toggle Visible': Toggle Lock pressed means unlocked (movable), Toggle Visible pressed means visible in studio; both use the generic toggle flavour (no green lock override)."
    - "Choosing a source turns Toggle Lock ON (unlocked) and Toggle Visible ON (visible) after setPhotoReferenceSource succeeds; if the decoded reference image is larger than the project canvas on either axis, its transform is auto-scaled once (uniform min ratio, sign/rotation preserved) after decode, only while the accepted track (id + revision) is still current, and the resize handles can enlarge it again."
    - "Painting the reference (paint handler success) turns Toggle Lock OFF (locked: setPhotoReferenceTransformLocked true), Toggle Visible OFF (hidden: setPhotoReferenceVisible false) and closes the dialog (referenceDialogOpen false), in that order, after the painted-to-key capsule is published."
    - "Below the toggles sits one accordion card with three stacked details accordions, all collapsed by default: Colour reference (conditional on photo rows, same rows/testids), Geometry (Width/Height numeric px fields + Rotation degrees committing through the controller geometry draft to setPhotoReferenceTransform; width/height disabled until a source and decoded image size exist; rotation disabled without a source), and Compositing (Blend mode select over normal/screen/multiply/overlay/add committing through setPhotoReferenceBlendMode, plus the opacity slider moved there and labelled 'Opacity')."
    - "Blend mode is a persisted display preference on PhotoReferenceTrack (document + parsers + canonical display encoding + setPhotoReferenceBlendMode, no undo/no revision bump), previewed live via mix-blend-mode on the reference ghost wrapper (shared blendModeCss map), recorded into AquarellePhotoEvent.blendMode by the Studio paint handler, carried by AQTL binary v9 (v8 readable with default normal; invalid codes fail invalid-value), validated fail-closed by the payload and schema, and applied by the bake compositor (presence-mask coverage blend; all-normal placements keep the byte-identical existing path)."
  artifacts:
    - app/src/components/physic-paint/blendModeCss.ts
    - app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts
    - app/src/efx-paint/document/efxPaintDocument.ts
    - app/src/stores/efxPaintStore.ts
    - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - packages/efx-watercolor/src/payload/photoEvent.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
  key_links:
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
      via: "referencePaintDecodeProbe imageSize -> referencePaintReferenceImageSize -> referenceDialog memo prop referenceImageSize -> Geometry Width/Height px fields"
    - from: app/src/components/physic-paint/PhysicsPaintPhotoReferenceDialog.tsx
      to: app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
      via: "previewGeometry/commitGeometry/commitBlendMode -> ports.setTransform -> setPhotoReferenceTransform / ports.setBlendMode -> setPhotoReferenceBlendMode"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts
      via: "handleConfirmReferencePicker -> fitReferenceImageIntoCanvas -> physicPaintStore.whenDecodedImage -> computeReferenceAutoFitScale -> setPhotoReferenceTransform"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
      via: "recordAquarellePhotoPlacement blendMode -> AquarellePhotoEvent.blendMode -> scriptTimelineCodec v9 -> physicsPaintPhotoPlacementBake compositor blend law"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
      via: "referenceGhost.blendMode -> ghost wrapper div style mixBlendMode: TRACK_BLEND_TO_CSS_MIX[props.referenceGhost.blendMode ?? 'normal'] (map from app/src/components/physic-paint/blendModeCss.ts)"
    - from: app/src/components/physic-paint/physicsPaintStudio.css
      to: app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
      via: "physics-paint-photo-reference-accordions / -accordion / -accordion-chevron / -accordion-body / -geometry-input / -blend-select / -paint / -ref-select[aria-pressed] classes"
---

<objective>
Quick task 261218-vgz — Studio reference image enhancement modal (Photo Reference dialog UI overhaul + geometry + blend mode):
1. Paint button: compact, neutral, orange hover, on the same row as Replace source, before the Remove (trash) button — no longer a big blue full-width button.
2. Colour reference selection: bold orange text instead of the blue pressed fill/dot.
3. Lock/Visible toggles become "Toggle Lock" and "Toggle Visible".
4. Choosing a source turns Toggle Lock and Toggle Visible ON; an image larger than the canvas is auto-fitted to the canvas (uniform, sign/rotation preserved), resizable again via the handles.
5. Painting the image turns Toggle Lock and Toggle Visible OFF and closes the dialog.
6. New accordion card (3 stacked panels, collapsed by default): Colour reference (existing rows moved in), Geometry (resize Width/Height numeric + Rotation numeric), Compositing (blend mode select with live preview + Overlay opacity moved in as "Opacity").
7. Blend mode is now a real, persisted, previewed, recorded and baked property of the reference photo placement (normal/screen/multiply/overlay/add) across document, store, Studio preview, photo event payload, AQTL binary v9, schema, and the bake compositor.

Purpose: make the Photo Reference dialog a compact, readable control surface and give the reference image real geometry and compositing controls that survive paint.
Output: PhotoReferenceTrack.blendMode plumbing, shared blendModeCss map, payload/AQTL/schema/bake blend support, auto-fit helper, dialog + controller + CSS overhaul, Studio wiring, and updated/added tests.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
Project: /Users/lmarques/Dev/efx-motion-editor (Preact + @preact/signals, NOT React; app in app/, pnpm; watercolor engine package in packages/efx-watercolor).
Roadmap: /Users/lmarques/Dev/efx-motion-editor/.planning/ROADMAP.md (Milestone v2.2.1)
CLAUDE.md rules: never start the dev server; run vitest only via `vitest run` (never watch); follow the efx-preact-reactivity rules (signals-only state in the dialog — no useState, no render-body signal writes; compare-then-write store setters; writes only in event handlers); GSD artifacts in English. Never add fenced code blocks to task actions.
Reference mockup (already inspected): /Users/lmarques/Desktop/accordeon.png — one rounded-bordered card containing stacked accordion panels separated by thin horizontal lines; label left, chevron right that rotates when expanded; collapsed by default.
User requirements (French, verbatim): "Le bouton pain bleue est horrible et trop gros, fait un hover en orange et rangle sur le meme row que replace source avant le bouton delete"; "La selection en bleue de la photo est horrible fait plutot un text qui passe en gras en orange"; "Changer le bouton unlocked/lock en Toggle Lock"; "Changer le bouton Visible/hidden en Toggle Visible"; "Quand on choisie une source d'image automatiquement Le Toggle Lock et Visible passe en On"; "Quand on Paint the image the Toggle Lock et Visible passe en off et ferme le modal"; "redimensionner l'image quand elle est plus grande que la canvas automatiquement (par exemple une image 4K dans un canvas 1K, l'image se redimensionne en mode 1K avec la possibilité de le rétablir avec les poignées d'aggrandissement)"; "New accordeon for the next existing features and the new ones (geometry, blendmode)" — (1) Colour reference toggle moves into the accordion, (2) accordion for resize options and rotation with numeric values, (3) accordion for Compositing/blendmode in paint mode with real-time preview, moving Overlay opacity under compositing in that accordion, called "Opacity".
Locked semantic decisions (do not re-litigate): Toggle Lock ON (= aria-pressed true) means UNLOCKED/movable, Toggle Lock OFF means locked; Toggle Visible ON means visibleInStudio true; selecting a source sets both ON; Paint success sets both OFF and closes the dialog.

Where things live at HEAD:
- Dialog: app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx (header drag + rememberedOffset + rightCanvasSeatOffset, opacity block with "Overlay opacity" + output + range id physics-photo-reference-opacity, toggles row with lock button class `physics-paint-photo-reference-toggle physics-paint-transform-lock-toggle` aria-label "Lock reference transform" + visible toggle aria-label "Show reference in studio", divider, source row, conditional `<details class="physics-paint-photo-reference-refs">` with `<summary>Colour reference</summary>` rows `data-testid="photo-reference-ref-${id}"` / `photo-reference-ref-delete-${id}` / `photo-reference-ref-default`, actions row `.physics-paint-photo-reference-actions` (import + conditional remove), footer Paint button `.physics-paint-photo-reference-paint` (width 100%, blue, Stamp icon + span Paint, disabled={paintDisabled} title={paintReason ?? undefined} onClick={requestPaint}), requestPaint exact string `const requestPaint = () => { if (paintDisabled) return; onPaint?.(); };`, Cmd/Ctrl+Enter handler). Keep the source free of `useState(`, `@preact/signals`, and keep the `reveal` word count at 2 (comments only).
- Controller: app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts (useSignal from '@preact/signals', ports { getDocument, setOpacity, setTransformLocked, setVisible, clearReference, resolveFilename }, defaultPorts returning { ok: false, reason: 'no-photo-reference' }, PHOTO_REFERENCE_EMPTY_SOURCE, PHOTO_REFERENCE_UNLOCKED_TOOLTIP, opacityDraft signal, previewOpacity/commitOpacity, toggleTransformLocked/toggleVisible inverting the LIVE value, removeReference).
- Document types: app/src/efx-paint/document/efxPaintDocument.ts — BlendMode union line 34 ('normal' | 'screen' | 'multiply' | 'overlay' | 'add'); PhotoReferenceTransform lines 161-167; PhotoReferenceTrack lines 179-187 (fields id, sourceFrameRefs, revision, visibleInStudio, opacity, transform, transformLocked).
- Parsers: app/src/efx-paint/document/efxPaintDocumentParsers.ts — BLEND_MODES line 111, PHOTO_REFERENCE_KEYS line 115, isBlendMode line 142, parsePhotoReferenceTrack lines 437-471 (unknown-members message line 442, transformLocked bool check lines 459-461, frozen return).
- Canonical display encoding: app/src/efx-paint/document/efxPaintDocumentRevision.ts — encodeCanonicalPhotoReferenceDisplay lines 140-153 (returns array of visible:/opacity:/locked:/x:/y:/scaleX:/scaleY:/rotation: strings joined; encodeCanonicalString already imported line 18).
- Store: app/src/stores/efxPaintStore.ts — BLEND_MODES set line 351, rejection union lines 1212-1217 ('no-document' | 'no-photo-reference' | 'invalid-source-refs' | 'invalid-opacity' | 'invalid-transform'), _setPhotoReferenceDisplayProperty lines 1252-1266 (no undo, no documentRevision bump), setPhotoReferenceSource line 1277 (new-track literal 1287-1295), setters setPhotoReferenceVisible 1337, setPhotoReferenceOpacity 1350, setPhotoReferenceTransform 1365, setPhotoReferenceTransformLocked 1379; comment lines 1203-1204.
- Blend CSS map today (local, duplicated to extract): app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx lines 20-34 comment + `const TRACK_BLEND_TO_CSS_MIX: Record<BlendMode, CSSProperties['mixBlendMode']>` with add: 'plus-lighter'; trackBlendMode prop line 49; default line 205; usage `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[trackBlendMode]` line 244. CSSProperties import line 1 still needed at line 247.
- Studio preview ghost: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx ghost wrapper lines 386-394 (div class physics-paint-reference-ghost aria-hidden style left/top/width/height wrapping PhysicsPaintReferenceGhostLayer {...props.referenceGhost}); referenceGhost prop line 154. app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx props lines 28-36 (layerId, currentFrame, isPlaying, width, height, zoom, onMissingSourceChange?); draw effect line 82 (do not touch its deps).
- Studio: app/src/components/physic-paint/PhysicsPaintStudio.tsx — efxPaintStore import lines 32-36; referenceDialogOpen signal line 915; currentFrame line 1383; projectCanvasWidth/Height lines 1892-1893; relockReferenceTransform line 7485; photoReferenceSectionPortsRef lines 7973-7990 (ports object); referencePaintImplRef.current paint handler line 11211 (referenceTrack read line 11246; recordAquarellePhotoPlacement call lines 11319-11332 with `opacity: referenceTrack.opacity, projectWidth: projectCanvasWidth,`; success tail 11344-11348 ending `publishOperationResult('Painted to key');`; handler ends at line 11361 before the comment `// quick-261101-f5v (D-01/D-06): the rail-scoped Raster run.`); stackDocument lines 11919-11921; referenceGhost object literal lines 12047-12055; handleConfirmReferencePicker lines 12809-12840 (`const result = setPhotoReferenceSource(layerId, sortedIds);`, `if (result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);`, `void hydrateReferenceSourceImagesFromLibrary(`, confirm block pinned to end at `const handleCancelReferencePicker = () => {`); hydrateReferenceSourceImagesFromLibrary lines 12833-12836; decode probe block lines 13151-13173; referenceDialog memo lines 13195-13232 (20 deps ending handleDesignatePhotoObject, handleDeletePhotoPlacement; body ends onDeletePhotoObject: handleDeletePhotoPlacement).
- Studio tests pins: app/src/components/physic-paint/PhysicsPaintStudio.test.ts — confirm handler block 1805-1827, 1953, 2061-2066 (forbids '.slice(', '.trim(', 'sourceFrameRefs' inside the confirm block slice); ports pins 2522-2526, 2533; exact memo deps + body literal string pins 2640-2676; dialog props interface pin 2680-2705; destructure pin 2708-2721; reveal word count 2724; paint handler slice pins 2733-2739 (ends at `// quick-261101-f5v (D-01/D-06): the rail-scoped Raster run.`), guards 2756-2768, ordered happy path 2790-2809 (ends `refresh` before `capsule` i.e. indexOf of publishOperationResult('Painted to key')), record payload pins 2811-2835, retired tokens 2879-2894, "never mutates the reference placement state" forbidden list 2939-2950 with ['setPhotoReferenceOpacity','setPhotoReferenceTransform','setPhotoReferenceVisible','setPhotoReferenceTransformLocked','setPhotoReferenceSource','clearPhotoReference'], handler split pins 3014, 3031-3050, 3084-3086, no useRef pins 3140-3142, "never calls setOpacity, setTransformLocked or setVisible from the paint path" 3145-3150, transform untouched regex pins 3152-3158, availability block pins 3189-3219 (exact probe signal literal, exact effect start `useEffect(() => {\n    if (!referencePaintDecodeGate || referencePaintSourceBytes === null) return;` and end `}, [referencePaintDecodeGate, referencePaintSourceBytes, physicPaintVersion.value]);`, getDecodedImage( count 1, getDecodedImageStatus( count 1, `const probe = referencePaintDecodeProbe.peek();` present, write `referencePaintDecodeProbe.value = { bytes: referencePaintSourceBytes, status };`, not contains getDecodedImage(referencePaintSourceVerdict.bytes)), paintAvailability prop pin 3252, memo dep loop 3253-3271 (15 deps lines `      ${dep},`), Paint markup pin 3288-3304 (slice class="physics-paint-photo-reference-paint" to </button> contains disabled={paintDisabled} and title={paintReason ?? undefined}, no aria-disabled/aria-pressed; rest of dialog markup has no paintReason), requestPaint + Cmd/Ctrl+Enter pin 3320-3324, ghost mount pins 2557+.
- Dialog tests: app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts — harness 42-108 (childrenOf invokes function components in try/catch so lucide icons become opaque leaves; @preact/signals mocked as useSignal fresh per render so drafts do not persist across renders; preact/hooks mocked with refs Map, effectQueue, flushEffects; helper findHostByType, findHostByTestId, findByClass, findByLabel, findPaintButton, findRootDialog, fireClick, fireKeyDown, renderDialog), makeTrack 118-129, createHarness 156-191 (ports REQUIRED), controller describe 290-365, view describe 367-532 ('Overlay opacity' 392; 'Lock reference transform' 409/417; 'Show reference in studio' + Visible/Hidden 440; Import 448; Replace source 464; Remove 479; close/X/layerId 501-531), Paint describe 534-641 (full-width/footer test 535; disabled/title 558/575; click 586; Cmd/Ctrl+Enter 600/620; Escape 630), availability matrix 643-739, direct-Paint source pins 741-785 (768: no useState(, no @preact/signals, requestPaint exact string), Colour reference describe 816-957 (position test 817 uses findHostByType details + class token physics-paint-photo-reference-refs + summary textContent 'Colour reference' + details after source; aria-pressed rows 848; clicks 870; delete 892; "renders no list" 919 uses findHostByType details; source pins 943 `<details class="physics-paint-photo-reference-refs">` and `<summary>Colour reference</summary>`), position memory 959-978 (pins `let rememberedOffset: { x: number; y: number } | null = null;`, `rememberedOffset = dragOffsetRef.current;`, `useLayoutEffect(() => {`, `document.querySelector('.physics-paint-canvas-region')`, handleClose block not containing dragOffsetRef and containing onClose();).
- CSS dialog block: app/src/components/physic-paint/physicsPaintStudio.css lines 7630-7990 — toggle base 7653-7669 (blue #3d5fb0/#1d2e4e/#cfe0ff, svg #8fb0ff), false state 7675-7683 (#3a4652/#232d38/#9aa5b1, svg #7e8894), green lock override `.physics-paint-transform-lock-toggle[aria-pressed='false']` 7688-7692 + svg 7694-7696 (DELETE), hover 7698, focus 7702, divider 7707, source row 7713, chip 7719, refs rules 7748-7872 (summary 7753-7761, marker hide 7763, ::before '▸' 7767-7773, [open] '▾' 7775-7777, list 7779-7785, row 7787, select 7792-7808, ::before dot 7810-7818, hover 7820, pressed blue #5a87ff/#2f67e8/#ffffff 7825-7829, pressed dot white 7831-7834, pressed hover 7836, focus 7840; ref-delete 7845-7872), actions row 7875-7878, import 7880-7905 (flex 1 1 0, blue #2f67e8, hover #3a75f0), remove 7907-7929 (red), paint 7934-7966 (width 100%, blue fill, hover #3a75f0, focus #5a87ff, disabled opacity .5/#111827/#6b7280).
- Watercolor payload: packages/efx-watercolor/src/payload/photoEvent.ts — AquarellePhotoEvent fields kind, tick, recordedOrder, photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth; isAquarellePhotoEvent lines 80-100; createPhotoEvent 106+ (strict named RangeErrors); clonePhotoEvent 173.
- Schema: app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts — enumerate photo ~191-201, rebuild ~291-306, isEnginePayloadAquarellePhoto 763+.
- Record state: app/src/components/physic-paint/view/aquarelleRecordState.ts — AquarellePhotoPlacementInput 3561-3568, recordAquarellePhotoPlacement 3575.
- AQTL codec: app/src/components/physic-paint/performance/scriptTimelineCodec.ts — version constants lines 158 (SCRIPT_TIMELINE_BINARY_VERSION = 8) and 167 (SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3,4,5,6,7,8])), version-law prose 121-135, encodePhoto 930-978, decodePhoto 1360-1401, event dispatch line 1469 `events.push(decodePhoto(reader))`, validateJsonEvent photo branch 1535-1588 (ends at projectWidth check 1586).
- Codec tests: app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts — header comment v8; photoEvent() 58-71 (createPhotoEvent); offsets PHOTO_KIND_OFFSET 24, X 51, SCALE_X 67, OPACITY 91, PROJECT_WIDTH 99, ONE_PHOTO_BYTE_LENGTH 107; tests pin version 8, fixture layout, v7/v8 buffer reading, invalid-tag 9, truncated, trailing bytes, invalid-value scaleX/opacity/projectWidth/NaN x, encode-time invalids, JSON baseline tests.
- Bake: app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts — imports 27-34 (allowlist pins exact specifiers: '../view/PhysicsPaintReferenceTransform', './physicsPaintReferenceStamp', type AquarellePhotoEvent from '@efxlab/efx-watercolor/payload'; body must not contain the substring 'watercolor' and no newline outside the import lines); clampByte; combinePhotoUnderSheetPixels 47-75; photoCoverCompositeLuts 88-106; combinePhotoByCoveragePixels 116-147; PhotoPlacementCompositor 150-157; ResolvedPlacement 163-167; resolvePlacements 169-191; composeStampBytes 193-212; readCoverBytes 220-252; createAquarellePhotoCompositor 262-301 (catch returns frame). Stamp law: app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts — composeStampPixels 93-138 (white-matted straight-alpha source-over; sa = sourceAlpha/255 times clamped opacity; target alpha 255; output alpha 255 — LOSES presence), renderReferenceStampPixels 246-259 (straight-alpha rgba). Allowlist tests: physicsPaintReferenceStampContract.test.ts 53-78 and physicsPaintPhotoPlacementBake.test.ts 461-466; Studio handler forbid list in contract test 88-102.
- physicPaintStore: app/src/stores/physicPaintStore.ts — _compositorDecodeLoading 635, _compositorDecodePromises Map 637, _compositorDecodeFailed 644, _compositorDecode 1768-1802 (finally deletes loading/promises and bumps physicPaintVersion), getDecodedImage 4227-4229, getDecodedImageStatus 4236-4241, getReferenceSourceFrameVerdict 4202, hydrateReferenceSourceImagesFromLibrary 1038; buildFrameBytesToken and frameLru used by the decode cache.
- Watercolor build coupling: app vite aliases '@efxlab/efx-watercolor/*' to src for tests, but app tsconfig resolves the package exports to dist declarations (dist is gitignored) — so after editing packages/efx-watercolor/src you MUST run `pnpm --filter @efxlab/efx-watercolor run build` before `pnpm --filter efx-motion-editor run typecheck`.
- Existing callers to sweep for new required fields: every createPhotoEvent caller and raw AquarellePhotoEvent literal in tests (aquarellePhotoPick, aquarelleLayerContract, aquarelleTextureParity, scriptPhotoPlaceholder, physicsPaintPhotoPlacementBake.test, physicsPaintRotoPlayScriptController.photoMerge, physicsPaintRotoScriptClipboard.photo, physicsPaintRotoScriptClipboard, physicsPaintRotoScriptLibrary, physicsPaintRotoScriptSchema.photo, studioScriptSnapshotController.photo, scriptTimelineCodec.photo, aquarelleRecordState.photoEvent, aquarelleRecordState.photoRoundTrip, packages/efx-watercolor payload/bake tests) and every typed PhotoReferenceTrack literal (makeTrack in PhysicsPaintPhotoReferenceDialog.test.ts plus any store/parser/package fixtures) — typecheck and failing tests are the sweep signal.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: PhotoReferenceTrack.blendMode + shared blendModeCss map + live ghost preview</name>
  <files>
    app/src/efx-paint/document/efxPaintDocument.ts
    app/src/efx-paint/document/efxPaintDocumentParsers.ts
    app/src/efx-paint/document/efxPaintDocumentRevision.ts
    app/src/efx-paint/document/efxPaintDocumentParsers.test.ts
    app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts
    app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts
    app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts
    app/src/stores/efxPaintStore.ts
    app/src/stores/efxPaintStore.photoReference.test.ts
    app/src/stores/efxPaintStore.test.ts
    app/src/stores/projectStore.test.ts
    app/src/components/physic-paint/blendModeCss.ts
    app/src/components/physic-paint/blendModeCss.test.ts
    app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
    app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts
    app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx
    app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts
    app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts
    app/src/testUtils/packageFixture.ts
    app/src/lib/physicPaintBridge.launchPackBytes.test.ts
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/app/src/efx-paint/document/efxPaintDocument.ts (lines 25-45, 155-190)
    /Users/lmarques/Dev/efx-motion-editor/app/src/efx-paint/document/efxPaintDocumentParsers.ts (lines 105-150, 430-475)
    /Users/lmarques/Dev/efx-motion-editor/app/src/efx-paint/document/efxPaintDocumentRevision.ts (lines 130-160)
    /Users/lmarques/Dev/efx-motion-editor/app/src/stores/efxPaintStore.ts (lines 340-360, 1195-1400)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx (lines 1-60, 195-255)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts (lines 150-200)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx (lines 1-95)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx (lines 145-160, 375-400)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 25-45, 12035-12065)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 2500-2560, 2600-2680)
  </read_first>
  <behavior>
    - PhotoReferenceTrack gains a required `blendMode: BlendMode` field; parsePhotoReferenceTrack accepts a missing blendMode (old document JSON) as 'normal', rejects an invalid value with the error message 'PhotoReferenceTrack: blendMode must be one of normal, screen, multiply, overlay, add.', and the unknown-members error lists blendMode among the expected keys.
    - encodeCanonicalPhotoReferenceDisplay includes a blendMode segment, so two tracks differing only in blendMode produce different canonical display strings.
    - setPhotoReferenceBlendMode(layerId, mode): rejects a mode not in BLEND_MODES with { ok: false, reason: 'invalid-blend-mode' } and writes nothing; rejects a missing document/track with the existing no-document/no-photo-reference reasons; writes the track with the new blendMode as a display-preference write (no undo entry, no documentRevision bump); a write with the same live blendMode is a no-op (no notify); setPhotoReferenceSource creates a new track with blendMode 'normal'.
    - blendModeCss.ts exports TRACK_BLEND_TO_CSS_MIX covering normal/screen/multiply/overlay/add with add mapped to 'plus-lighter'; PhysicsPaintCanvasMount imports it instead of declaring it; PhysicsPaintStudioView applies it as mixBlendMode on the reference ghost wrapper from props.referenceGhost.blendMode (defaulting to 'normal'); PhysicsPaintStudio passes blendMode: stackDocument?.photoReference?.blendMode ?? 'normal' in the referenceGhost object; PhysicsPaintReferenceGhostLayer accepts the optional blendMode prop and its draw-effect deps are unchanged.
  </behavior>
  <action>
    A. Document + parsers + revision + store:
    1. app/src/efx-paint/document/efxPaintDocument.ts: add `readonly blendMode: BlendMode;` to PhotoReferenceTrack (after transformLocked) and add blendMode to the PhotoReferenceTrack doc comment that lists the display-preference fields.
    2. app/src/efx-paint/document/efxPaintDocumentParsers.ts: add the literal 'blendMode' to PHOTO_REFERENCE_KEYS; extend the unknown-members error message in parsePhotoReferenceTrack (line ~442) so the expected-keys list ends with ', blendMode'; in parsePhotoReferenceTrack after the transformLocked boolean check read `const blendMode = value.blendMode === undefined ? 'normal' : value.blendMode;` then `if (!isBlendMode(blendMode)) throw new Error('PhotoReferenceTrack: blendMode must be one of normal, screen, multiply, overlay, add.');` and add blendMode to the frozen returned object.
    3. app/src/efx-paint/document/efxPaintDocumentRevision.ts: in encodeCanonicalPhotoReferenceDisplay append one more array entry `blendMode:${encodeCanonicalString(track.blendMode)}` after the rotation entry (encodeCanonicalString is already imported at line 18).
    4. app/src/stores/efxPaintStore.ts: add 'invalid-blend-mode' to the photo-reference rejection union (lines 1212-1217); in setPhotoReferenceSource add `blendMode: 'normal',` to the new-track object literal (lines 1287-1295; the replace path spreads the existing track so it already preserves blendMode); add export function setPhotoReferenceBlendMode(layerId: string, blendMode: BlendMode): PhotoReferenceDisplayResult right after setPhotoReferenceTransformLocked: when `!BLEND_MODES.has(blendMode)` return { ok: false, reason: 'invalid-blend-mode' }; otherwise call `_setPhotoReferenceDisplayProperty(layerId, (track) => ({ ...track, blendMode }), (track) => track.blendMode !== blendMode)` and return its result. Update the comment at lines 1203-1204 to mention setPhotoReferenceBlendMode. Do NOT route it through undo or documentRevision.

    B. Shared CSS blend map + live ghost preview:
    5. Create app/src/components/physic-paint/blendModeCss.ts: import type CSSProperties from 'preact' and type BlendMode from '../../efx-paint/document/efxPaintDocument'; export a single const TRACK_BLEND_TO_CSS_MIX of type Record<BlendMode, CSSProperties['mixBlendMode']> = { normal: 'normal', screen: 'screen', multiply: 'multiply', overlay: 'overlay', add: 'plus-lighter' }, carrying over the explanatory comment (plus-lighter is the CSS mapping for additive blending).
    6. app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx: delete the local TRACK_BLEND_TO_CSS_MIX declaration and its comment (lines 20-34); add `import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';`. Keep the preact CSSProperties import (still used at line 247) and the BlendMode type import (still used by the trackBlendMode prop).
    7. app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx: add `import type { BlendMode } from '../../../efx-paint/document/efxPaintDocument';` and `readonly blendMode?: BlendMode;` to the props interface with a short doc comment. Do NOT change the draw effect or its dependency array (line 82) — the blend is applied by the wrapper via CSS.
    8. app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx: add `import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';` and in the reference ghost wrapper div (lines 386-394) add `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[props.referenceGhost.blendMode ?? 'normal'],` to the inline style beside left/top/width/height.
    9. app/src/components/physic-paint/PhysicsPaintStudio.tsx: in the referenceGhost object literal (lines 12047-12055) add `blendMode: stackDocument?.photoReference?.blendMode ?? 'normal',`.

    C. Tests:
    10. New app/src/components/physic-paint/blendModeCss.test.ts: assert TRACK_BLEND_TO_CSS_MIX equals { normal: 'normal', screen: 'screen', multiply: 'multiply', overlay: 'overlay', add: 'plus-lighter' } and source-pin that PhysicsPaintCanvasMount.tsx contains `import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';` and does not contain `const TRACK_BLEND_TO_CSS_MIX`.
    11. app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts (lines 166-194): replace the local-const pin `add: 'plus-lighter',` with the import pin `import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';` plus an absence pin on `const TRACK_BLEND_TO_CSS_MIX`; keep the `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[trackBlendMode]`, `trackBlendMode?: BlendMode` and mount `mountActiveTrack?.blendMode ?? 'normal',` pins unchanged.
    12. app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts: add a readFileSync-based source-pin describe (import readFileSync from 'node:fs' and fileURLToPath from 'node:url' if not already imported): the view source contains `import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';` and `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[props.referenceGhost.blendMode ?? 'normal'],`; the ghost layer source contains `readonly blendMode?: BlendMode;`.
    13. app/src/components/physic-paint/PhysicsPaintStudio.test.ts: add a pin that `blendMode: stackDocument?.photoReference?.blendMode ?? 'normal',` appears once in the Studio source (in the referenceGhost area).
    14. app/src/efx-paint/document/efxPaintDocumentParsers.test.ts and app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts: add `blendMode: 'normal'` to the validPhotoReferenceTrack() fixture (and keep blendMode in the field-reordering object so the revision-stability assertion still holds) and to modeFreePhotoReferenceTrack() so the existing `expect(parsed).toEqual(document)` round-trips still hold against the parser default; add cases — a track JSON without blendMode parses to blendMode 'normal'; each of normal/screen/multiply/overlay/add parses through; an invalid blendMode throws the exact message; the unknown-members error mentions blendMode.
    15. app/src/stores/efxPaintStore.photoReference.test.ts: add cases — setPhotoReferenceBlendMode writes each valid mode and flips only blendMode; returns invalid-blend-mode for a bad value and writes nothing; same-value call does not notify; the write creates no undo entry and does not bump the document revision; a new source via setPhotoReferenceSource starts with blendMode 'normal'.
    16. app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts: add `blendMode: 'normal'` to the typed BASE photoReference literal (line ~57) and a canonical-display case proving a blendMode change changes the display save token / encoded canonical string.
    17. Fixture sweep: add `blendMode: 'normal'` to every typed PhotoReferenceTrack literal that typecheck flags — known targets: makeTrack in app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (lines 118-129), the photoReference track in app/src/stores/efxPaintStore.test.ts (line ~566), withPhotoTransform in app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts (line ~128), referenceDocument in app/src/stores/projectStore.test.ts (line ~728), photoReference() in app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts (line ~14), the photoReference fixture in app/src/testUtils/packageFixture.ts (line ~222), and photoReferenceWith in app/src/lib/physicPaintBridge.launchPackBytes.test.ts (line ~207); run typecheck to catch any remaining literal. JSON fixtures without blendMode still parse (default 'normal') and need no edit.
  </action>
  <acceptance_criteria>
    - PhotoReferenceTrack has a required blendMode; parsers default missing to normal, accept all five values, reject invalid ones with the pinned message and list blendMode in the unknown-key error; canonical display encoding includes blendMode.
    - efxPaintStore exports setPhotoReferenceBlendMode returning ok:false reason invalid-blend-mode on bad values, writing display-preference-only (no undo, no documentRevision bump) with same-value no-op; new tracks start normal.
    - app/src/components/physic-paint/blendModeCss.ts exists and is the single source of the BlendMode to CSS mix-blend-mode map; PhysicsPaintCanvasMount imports it with no local declaration; PhysicsPaintStudioView applies mixBlendMode on the reference ghost wrapper; PhysicsPaintStudio supplies blendMode on referenceGhost; GhostLayer accepts blendMode and its draw effect deps are untouched.
    - All new and updated tests pass; typecheck passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/blendModeCss.test.ts src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts src/components/physic-paint/view/PhysicsPaintStudioView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/bridge/documentSyncPushGuard.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts src/efx-paint/document/efxPaintDisplaySaveToken.test.ts src/efx-paint/document/efxPaintBackgroundTransform.test.ts src/stores/efxPaintStore.photoReference.test.ts src/stores/efxPaintStore.test.ts src/stores/projectStore.test.ts src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts src/lib/efxPaintPackageRoundTrip.test.ts src/lib/physicPaintBridge.test.ts src/lib/physicPaintBridge.launchPackBytes.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed test or typecheck fails; a typed PhotoReferenceTrack literal still lacks blendMode; PhysicsPaintCanvasMount still declares its own TRACK_BLEND_TO_CSS_MIX; the ghost wrapper ignores the blendMode; a blendMode write bumps undo or revision; a parser silently accepts an unknown blendMode.</fails_when>
  <done>blendMode is a persisted display preference on the reference track with a shared CSS blend map used by the Studio live preview; tests and typecheck pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Blend mode through photo event payload, AQTL v9, schema, record state and bake</name>
  <files>
    packages/efx-watercolor/src/payload/photoEvent.ts
    packages/efx-watercolor/src/payload/photoEvent.test.ts
    packages/efx-watercolor/src/payload/codec.test.ts
    packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
    app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
    app/src/components/physic-paint/view/aquarelleRecordState.ts
    app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
    app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
    app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
    app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
    app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
    app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
    app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
    app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts
    app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
    app/src/components/physic-paint/view/aquarellePhotoPick.test.ts
    app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts
    app/src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/payload/photoEvent.ts (lines 1-200)
    /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/payload/photoEvent.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts (lines 180-215, 280-315, 750-800)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts (lines 3550-3620)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/performance/scriptTimelineCodec.ts (lines 110-185, 915-1010, 1350-1420, 1450-1610)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts (whole file, 301 lines)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts (lines 95-190, 440-480)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts (lines 85-145, 240-260)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts (lines 30-110)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 11240-11365)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 2730-2840)
  </read_first>
  <behavior>
    - AquarellePhotoBlendMode = 'normal' | 'screen' | 'multiply' | 'overlay' | 'add'; AquarellePhotoEvent.blendMode is required; isAquarellePhotoEvent is false when blendMode is missing or not one of the five values; createPhotoEvent rejects a missing/invalid blendMode with a RangeError naming blendMode; clonePhotoEvent copies blendMode.
    - physicsPaintRotoScriptSchema enumerate/rebuild carry blendMode; isEnginePayloadAquarellePhoto is fail-closed on blendMode.
    - AquarellePhotoPlacementInput.blendMode is required and recordAquarellePhotoPlacement forwards it into the created event; the Studio paint handler passes blendMode: referenceTrack.blendMode in the recordAquarellePhotoPlacement call.
    - AQTL binary v9: SCRIPT_TIMELINE_BINARY_VERSION is 9, SCRIPT_TIMELINE_BINARY_READ_VERSIONS includes 9; a photo event encodes a trailing u8 blend code (0 normal, 1 screen, 2 multiply, 3 overlay, 4 add) after projectWidth (one photo is now 108 bytes); decoding a v9 photo with an unknown code fails invalid-value; decoding a v8 photo (no blend byte) yields blendMode 'normal'; v7/v8 stroke/dry buffers still read; JSON events validate blendMode membership fail-closed (missing or invalid fails json-invalid).
    - Bake: blendChannel(mode, dst, src) implements normal=src, multiply=round(dst*src/255), screen=round(255 - ((255-dst)*(255-src))/255), overlay=dst <= 127.5 ? round(2*dst*src/255) : round(255 - 2*(255-dst)*(255-src)/255), add=min(255, dst+src). With blendMode normal or a null presence mask both combine functions keep the byte-identical existing math. With another mode the coverage combine uses w = (presence/255) * (1 - cov/255) and L = Math.pow(linear(blendChannel(mode, sheet, stamp)), w) * Math.pow(linear(sheet), 1 - w) encoded back through the existing LUT; the fallback combine interpolates byte-wise `sheet + (presence/255) * (blendChannel(mode, sheet, stamp) - sheet)` clamped. Presence is derived from the straight-alpha rendered stamp: presence byte = clampByte(alpha * clampedOpacity), replicated on all four channels per pixel. All resolved placements with blendMode normal take the unchanged existing compositor path; otherwise each placement is applied in timeline order onto the running transmittance result. Presence 0 outside the photo leaves bytes identical; cov 255 lets the sheet win; multiply on white backdrop equals the stamp; screen/overlay/add on white backdrop equal white.
  </behavior>
  <action>
    A. Watercolor payload (packages/efx-watercolor/src/payload/photoEvent.ts):
    1. Add export type AquarellePhotoBlendMode = 'normal' | 'screen' | 'multiply' | 'overlay' | 'add'; add field blendMode: AquarellePhotoBlendMode to AquarellePhotoEvent; update the header comment.
    2. isAquarellePhotoEvent: add a membership check on value.blendMode against the five literals (missing or other value returns false), keeping the existing per-field checks and the no pts/brush-fields guard order.
    3. createPhotoEvent: add a strict check that blendMode is one of the five literals, throwing a RangeError whose message names blendMode and lists the five values (matching the named-RangeError style of the other fields), and write blendMode into the returned event.
    4. clonePhotoEvent: copy blendMode.

    B. Schema + record state + Studio paint handler:
    5. app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts: in the enumerate photo branch (~191-201) add `blendMode: event.blendMode,`; in the rebuild photo branch (~291-306) add `blendMode: photo.blendMode,`; in isEnginePayloadAquarellePhoto (~763+) add a fail-closed blendMode membership check against the five literals returning false otherwise.
    6. app/src/components/physic-paint/view/aquarelleRecordState.ts: add `blendMode: AquarellePhotoBlendMode` to AquarellePhotoPlacementInput (import the type from '@efxlab/efx-watercolor/payload' alongside the existing payload imports) and pass `blendMode: input.blendMode,` in recordAquarellePhotoPlacement's createPhotoEvent call.
    7. app/src/components/physic-paint/PhysicsPaintStudio.tsx: in the recordAquarellePhotoPlacement call (lines 11319-11332) add `blendMode: referenceTrack.blendMode,` right after `opacity: referenceTrack.opacity,` (do not add any forbidden token from the stamp-contract Studio handler forbid list — no 'watercolor', no 'applyDab', no 'depositDab', no 'brushTip').

    C. AQTL codec (app/src/components/physic-paint/performance/scriptTimelineCodec.ts):
    8. Bump SCRIPT_TIMELINE_BINARY_VERSION from 8 to 9 (line 158) and add 9 to SCRIPT_TIMELINE_BINARY_READ_VERSIONS (line 167); update the version-law prose (lines 121-135) to describe v9 adding the photo blend byte.
    9. Add a PHOTO_BLEND_CODES mapping and inverse: 0 normal, 1 screen, 2 multiply, 3 overlay, 4 add (type the mode from your own literal union or a local import; AquarellePhotoBlendMode comes from '@efxlab/efx-watercolor/payload' if this file already imports payload types).
    10. encodePhoto: after `writer.f64(event.projectWidth)` append `writer.u8(photoBlendCode(event.blendMode))` (throw the existing invalid-value failure if the event carries an unknown blendMode).
    11. decodePhoto(reader, version): change the signature to accept the AQTL version; for version 9 read a u8 blend code after projectWidth, mapping the five known codes and calling fail('invalid-value', ...) for any other code; for version 8 (and older) set blendMode to 'normal' without reading a byte; include blendMode in the decoded event.
    12. Dispatch (line 1469): pass `version` to decodePhoto: `events.push(decodePhoto(reader, version))`.
    13. validateJsonEvent photo branch (lines 1535-1588): after the projectWidth check add a fail-closed membership check on value.blendMode against the five literals, failing with the JSON invalid event error (the same fail code used by the other bad-field checks in that branch, e.g. json-invalid/matching existing pattern) when missing or invalid; include blendMode in the validated event. No back-compat default for JSON.

    D. Bake blend law (app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts):
    14. Respect the module allowlist: keep the existing import lines byte-identical (the exact specifiers '../view/PhysicsPaintReferenceTransform', './physicsPaintReferenceStamp' and the type import of AquarellePhotoEvent from '@efxlab/efx-watercolor/payload'); do not add new imports; do not use the lowercase token 'watercolor' anywhere in the file body; do not insert newlines outside the import lines' existing shape (keep each import on one line as at HEAD). Define the mode type via indexed access `AquarellePhotoEvent['blendMode']` (no new import).
    15. Add exported pure helper blendChannel(mode, dst, src): normal returns src; multiply returns Math.round((dst * src) / 255); screen returns Math.round(255 - ((255 - dst) * (255 - src)) / 255); overlay returns dst <= 127.5 ? Math.round((2 * dst * src) / 255) : Math.round(255 - (2 * (255 - dst) * (255 - src)) / 255); add returns Math.min(255, dst + src). (Values are already 0..255 integers or the 127.5 boundary check as written.)
    16. Extend the ResolvedPlacement to carry blendMode (taken from the placement/event, defaulting to 'normal' only if absent is impossible — the payload type requires it).
    17. Extend combinePhotoByCoveragePixels(sheetT, stampT, coverT, width, height, blendMode = 'normal', presence = null): when blendMode is 'normal' or presence is null, run the exact existing loop (byte-identical). Otherwise for each pixel i and channel offset k in 0..3: cov = coverT[i]; w = (presence[i + k] / 255) * (1 - cov / 255); blended = blendChannel(blendMode, sheetT[i + k], stampT[i + k]); L = Math.pow(sheetLinear[blended], w) * Math.pow(sheetLinear[sheetT[i + k]], 1 - w); write encode[Math.min(4095, Math.max(0, Math.round(L * 4095)))] (sheetLinear and encode from photoCoverCompositeLuts()). Alpha channel of the output keeps the existing alpha handling (255 transmittance format) — apply the same formula to the alpha offset if the existing loop writes alpha explicitly; keep the existing alpha semantics byte-identical for the normal path.
    18. Extend combinePhotoUnderSheetPixels(sheetT, stampT, width, height, blendMode = 'normal', presence = null): normal or null presence runs the existing loop byte-identical; otherwise per pixel/channel write clampByte(sheetT[i + k] + (presence[i + k] / 255) * (blendChannel(blendMode, sheetT[i + k], stampT[i + k]) - sheetT[i + k])) and keep alpha 255.
    19. Add a module-private helper composeSingleStamp(entry, width, height) returning { stampT, presence }: use the existing placement resolution + renderReferenceStampPixels to get the straight-alpha stamp pixels for the entry; build stampT by calling composeStampPixels over a white-filled rgba buffer exactly as the existing composeStampBytes path does (keeping the same opacity clamping); build presence as a Uint8Array of length width*height*4 where each pixel's four channels are clampByte(alphaByte * clampedOpacity) using the clamped opacity (0..1) of the entry. Do not change composeStampBytes or the all-normal path.
    20. In createAquarellePhotoCompositor: after resolving placements, when every resolved placement has blendMode 'normal' take the exact existing path (single stamp composition + one parse + one combine) unchanged; otherwise loop placements in timeline order starting from currentT = sheetT (the decoded sheet transmittance): for each resolved placement compute { stampT, presence } = composeSingleStamp(...) and set currentT = coverT !== null ? combinePhotoByCoveragePixels(currentT, stampT, coverT, width, height, placement.blendMode, presence) : combinePhotoUnderSheetPixels(currentT, stampT, width, height, placement.blendMode, presence); the final currentT is the composited transmittance. Keep the try/catch that returns the frame on error unchanged.

    E. Tests:
    21. packages/efx-watercolor/src/payload/photoEvent.test.ts: cover blendMode accepted for all five values, missing and invalid blendMode failing isAquarellePhotoEvent and createPhotoEvent (RangeError message mentions blendMode), clone copying blendMode; update every existing fixture to pass blendMode: 'normal'.
    22. packages/efx-watercolor/src/payload/codec.test.ts and packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts: update fixtures to include blendMode.
    23. app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts: bump version pins 8 to 9 (u16 at offset 4 and SCRIPT_TIMELINE_BINARY_VERSION); bump ONE_PHOTO_BYTE_LENGTH 107 to 108; add PHOTO_BLEND_OFFSET 107; fixture blendMode 'normal'; add a round trip per each of the five modes; add an invalid blend code (e.g. 9) case failing invalid-value; add a genuine v8 photo buffer test built by encoding v9 then trimming the trailing blend byte, decrementing the declared body length by 1 and setting the header version u16 to 8, expecting blendMode 'normal'; add JSON missing-blendMode and invalid-blendMode cases failing json-invalid; update the v7/v8 stroke/dry read test so the buffer is encoded at v9 then version-flipped (stroke/dry payloads are unchanged across versions); update the header comment to v9.
    24. app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts: makePlacement (line 126) adds blendMode: 'normal' (overrides still allow passing a mode); add tests for blendChannel on each mode (including multiply on white equals src, screen/overlay/add on white equal 255, add clamps at 255); add combinePhotoUnderSheetPixels and combinePhotoByCoveragePixels tests: normal path identical to HEAD expectations, mode normal with non-null presence identical, another mode with presence 0 identical to normal, cov 255 sheet wins, partial presence interpolates, multiply with white stamp leaves sheet unchanged; add compositor tests: all-normal placements produce the same result as before, a single screen/multiply/overlay/add placement differs in the expected direction, two placements with one non-normal apply in timeline order (the later placement blends onto the earlier composited result). Keep the allowlist pin at lines 461-466 intact.
    25. app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts: enumerate/rebuild round trip preserves blendMode; isEnginePayloadAquarellePhoto false for missing and invalid blendMode; fixture updates.
    26. app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts and aquarelleRecordState.photoRoundTrip.test.ts: add blendMode to inputs; assert the recorded event carries the given mode and survives a round trip.
    27. Sweep every createPhotoEvent caller and raw photo-event literal in the listed test files (physicsPaintPhotoPlacementBake.test.ts, physicsPaintRotoPlayScriptController.photoMerge.test.ts, physicsPaintRotoScriptClipboard.photo.test.ts, physicsPaintRotoScriptClipboard.test.ts, physicsPaintRotoScriptLibrary.test.ts, studioScriptSnapshotController.photo.test.ts, aquarellePhotoPick.test.ts, aquarelleLayerContract.test.ts, aquarelleTextureParity.test.ts, scriptPhotoPlaceholder.test.ts, scriptTimelineCodec.photo.test.ts) adding blendMode: 'normal' (or the mode under test); run typecheck and the tests to find any remaining literal.
    28. app/src/components/physic-paint/PhysicsPaintStudio.test.ts: in the record payload pin block (lines 2811-2835) add a pin that the recordAquarellePhotoPlacement call contains `blendMode: referenceTrack.blendMode,` (and keep the existing opacity/projectWidth pins).
  </action>
  <acceptance_criteria>
    - AquarellePhotoEvent requires blendMode; payload validator and creator are fail-closed; clone copies it; schema enumerate/rebuild/isEnginePayloadAquarellePhoto carry and enforce it; recordAquarellePhotoPlacement forwards it; the Studio paint handler records referenceTrack.blendMode.
    - AQTL binary v9 encodes a trailing blend byte per photo event, decodes all five modes, rejects unknown codes as invalid-value, reads v8 photo buffers as normal, keeps v7/v8 stroke/dry reading, and JSON validation is fail-closed on blendMode.
    - The bake exposes blendChannel and blend-aware combinePhotoByCoveragePixels / combinePhotoUnderSheetPixels / compositor with the presence mask, timeline-order sequential blending for non-normal placements, and byte-identical normal-path behavior; the module allowlist and no-watercolor-token pins still pass.
    - packages/efx-watercolor builds after the edit; all listed app and watercolor tests pass; app typecheck passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter @efxlab/efx-watercolor exec vitest run src/payload/photoEvent.test.ts src/payload/codec.test.ts src/bake/aquarelleBake.photoEvent.test.ts && pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts src/components/physic-paint/view/aquarellePhotoPick.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts src/components/physic-paint/engine/aquarelleTextureParity.test.ts src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed watercolor or app test fails; the watercolor build or app typecheck fails; the bake allowlist or no-watercolor-token pins fail; a v8 photo buffer fails to decode or a v9 invalid blend code is accepted; the all-normal compositor path changes output bytes; blendMode is dropped by record state, schema, codec or Studio record payload; a JSON photo event without blendMode validates.</fails_when>
  <done>blendMode flows from the Studio paint handler into the photo event, AQTL v9, schema, clipboard/library and bake, with the blend law applied and normal behavior byte-identical; tests, watercolor build and typecheck pass.</done>
</task>

<task type="auto">
  <name>Task 3: Dialog accordion overhaul, toggles, actions row, auto-fit, source/paint toggle flows and CSS</name>
  <files>
    app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
    app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts
    app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts
    app/src/stores/physicPaintStore.ts
    app/src/stores/physicPaintStore.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    app/src/components/physic-paint/physicsPaintStudio.css
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts (whole file, 181 lines)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx (whole file, 413 lines)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (whole file)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 25-45, 7480-7500, 7965-8000, 11210-11365, 12035-12065, 12800-12845, 13140-13245)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 1775-1845, 1940-1965, 2050-2075, 2500-2565, 2630-2835, 2860-2960, 3005-3165, 3185-3330)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css (lines 7625-7995)
    /Users/lmarques/Dev/efx-motion-editor/app/src/stores/physicPaintStore.ts (lines 625-650, 1760-1810, 4195-4270)
  </read_first>
  <action>
    A. Auto-fit helper + store decode wait:
    1. Create app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts exporting computeReferenceAutoFitScale(imageWidth: number, imageHeight: number, canvasWidth: number, canvasHeight: number): number | null — return null when any argument is not finite or is zero-or-less; return null when the image already fits the canvas on both axes (imageWidth not greater than canvasWidth AND imageHeight not greater than canvasHeight); otherwise return Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight). Add a header doc comment explaining uniform contain-fit of an oversized reference image.
    2. Create app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts covering: 4K into 1K (3840x2160 in 1000x1000 returns 1000/3840); 4K into tall canvas 1000x2000 returns 1000/3840; wide-only oversized 2000x500 in 1000x1000 returns 0.5; tall-only oversized 500x4000 in 1000x1000 returns 0.25; exactly fitting returns null; smaller returns null; zero/negative/NaN/Infinity inputs return null.
    3. app/src/stores/physicPaintStore.ts: right after getDecodedImage (line ~4229) add a whenDecodedImage(bytes: Uint8Array): Promise<ImageBitmap | null> method on the store object: token = buildFrameBytesToken(bytes); if frameLru.get(token) has a bitmap return Promise.resolve(bitmap); if _compositorDecodeFailed.has(token) return Promise.resolve(null); if _compositorDecodePromises.get(token) has an inflight promise return it; otherwise call _compositorDecode(bytes) and return _compositorDecodePromises.get(token) ?? Promise.resolve(null). Add tests in app/src/stores/physicPaintStore.test.ts (use the file's existing mocking patterns for decode/caches): a cached bitmap resolves immediately; a failed token resolves null; an inflight decode is joined rather than started twice; an unknown token triggers _compositorDecode and resolves with the eventual bitmap or null.

    B. Controller (app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts):
    4. Extend the type import from '../../../efx-paint/document/efxPaintDocument' with BlendMode and PhotoReferenceTransform.
    5. Ports: add setTransform: (layerId: string, transform: PhotoReferenceTransform) => the same port result shape as setOpacity/setTransformLocked, and setBlendMode: (layerId: string, blendMode: BlendMode) => the same result shape. Add defaultPorts entries returning the existing rejected default { ok: false, reason: 'no-photo-reference' }.
    6. Add a module constant DEFAULT_TRANSFORM: PhotoReferenceTransform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 } and a BLEND_MODE_VALUES literal set ['normal','screen','multiply','overlay','add'].
    7. New returned state/handlers (signals-only, useSignal; never useState):
       - transform: track?.transform ?? DEFAULT_TRANSFORM; blendMode: track?.blendMode ?? 'normal'.
       - geometryDraft: Signal of { field: 'width' | 'height' | 'rotation'; text: string } | null created with useSignal(null).
       - previewGeometry(field, text): set geometryDraft.value = { field, text }.
       - commitGeometry(field, text, imageSize?): first clear geometryDraft.value = null; trim the text and return when empty; const value = Number(trimmed), return when not Number.isFinite(value); read the LIVE transform from getDocument(layerId)?.photoReference?.transform and return when absent; for 'rotation' write setTransform(layerId, { ...current, rotation: value }) only when value differs from current.rotation; for 'width'/'height' require imageSize with positive width and height (return otherwise) and require value greater than zero (return otherwise), compute the sign from the current scaleX (width) or scaleY (height): a negative current scale stays negative, otherwise positive; the new scale is sign * value / imageSize.width (width) or sign * value / imageSize.height (height); return without writing when the new scale equals the current one; otherwise setTransform(layerId, { ...current, scaleX }) or scaleY.
       - commitBlendMode(next: BlendMode): return when next is not in BLEND_MODE_VALUES; return when next equals the LIVE track blendMode (read from getDocument(layerId)?.photoReference?.blendMode); otherwise call ports.setBlendMode(layerId, next).
    8. Keep every existing return value and behavior (opacity draft, commitOpacity, previewOpacity, toggleTransformLocked/toggleVisible invert-from-LIVE, removeReference).

    C. Dialog (app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx):
    9. Props: add `referenceImageSize?: { width: number; height: number } | null;` right after paintAvailability with a doc comment (decoded reference image pixel size; null until decoded); add referenceImageSize to the destructure right after paintAvailability. Add ChevronDown to the lucide-preact import list. Destructure transform, blendMode, geometryDraft, previewGeometry, commitGeometry, commitBlendMode from the controller. Keep the file free of useState( and '@preact/signals', and keep the reveal word count at 2.
    10. Layout order inside the content div: toggles row first (directly under the header), then the new accordion card, then the existing divider, then the source row, then the actions row. Remove the old opacity block from above the toggles and remove the footer Paint button after the actions row.
    11. Toggles row (same .physics-paint-photo-reference-toggles wrapper): first button keeps class `physics-paint-photo-reference-toggle physics-paint-transform-lock-toggle`, aria-label "Toggle Lock", text "Toggle Lock" (label + icon; keep Lock/LockOpen icon switching), aria-pressed={!transformLocked}, title={transformLocked ? undefined : PHOTO_REFERENCE_UNLOCKED_TOOLTIP}, onClick={toggleTransformLocked}. Second button keeps class physics-paint-photo-reference-toggle, aria-label "Toggle Visible", text "Toggle Visible", aria-pressed={visibleInStudio}, title={visibleInStudio ? 'Hide reference' : 'Show reference'}, Eye/EyeOff icons, onClick={toggleVisible}.
    12. Accordion card: div class="physics-paint-photo-reference-accordions" containing three details elements in order, each with class `physics-paint-photo-reference-accordion` plus a specific class and no open attribute (collapsed by default):
        a) Colour reference (conditional on the existing photoObjectFrame/photoObjectRows.length check): class also physics-paint-photo-reference-refs; summary label "Colour reference"; body div class physics-paint-photo-reference-accordion-body wrapping the existing refs-list (same rows, data-testids photo-reference-ref-${id}, photo-reference-ref-delete-${id}, photo-reference-ref-default and handlers unchanged).
        b) Geometry: class physics-paint-photo-reference-geometry; summary label "Geometry"; body holds a div class physics-paint-photo-reference-geometry with three field labels (span class physics-paint-photo-reference-geometry-label): "Width (px)", "Height (px)", "Rotation (°)" each wrapping an input type="number" class physics-paint-photo-reference-geometry-input with aria-label "Width", "Height", "Rotation". Displayed values: read geometryDraft.value once; Width value is the draft text when the draft field is 'width' (matched on previewGeometry field names 'width'/'height'/'rotation'), otherwise when referenceImageSize exists String(Math.round(Math.abs(transform.scaleX) * referenceImageSize.width)), otherwise an empty string; Height uses scaleY and referenceImageSize.height; Rotation uses String(transform.rotation) when no draft. Disabled: Width and Height when not hasSource or not referenceImageSize; Rotation when not hasSource. onInput calls previewGeometry(field, event.currentTarget.value); onBlur and Enter keydown call commitGeometry(field, event.currentTarget.value, referenceImageSize) for width/height and commitGeometry('rotation', value) for rotation.
        c) Compositing: class physics-paint-photo-reference-compositing; summary label "Compositing"; body holds a blend row div class physics-paint-photo-reference-blend-row with span class physics-paint-photo-reference-label text "Blend mode" and a select class physics-paint-photo-reference-blend-select aria-label "Blend mode" value={blendMode} disabled={!hasSource} onChange calling commitBlendMode with the selected value; options in order: value normal label Normal, screen Screen, multiply Multiply, overlay Overlay, add Add. Below the blend row, the existing opacity block moved here unchanged except its visible label span and the range input aria-label both read "Opacity" (keep id physics-photo-reference-opacity, the output %, the state classes, and the preview/commit handlers).
    13. Accordion summary markup for all three: summary element containing span class physics-paint-photo-reference-accordion-label with the label text followed by ChevronDown size 12 class physics-paint-photo-reference-accordion-chevron aria-hidden true.
    14. Actions row: children in order — existing Import button (class physics-paint-photo-reference-import, unchanged text/icon), then the Paint button moved from the footer (same class physics-paint-photo-reference-paint, Stamp icon + span "Paint", disabled={paintDisabled}, title={paintReason ?? undefined}, onClick={requestPaint} — keep it a direct button with no aria-disabled/aria-pressed), then the conditional Remove button unchanged. Keep requestPaint, the Cmd/Ctrl+Enter keydown handling, Escape, header drag, rememberedOffset and rightCanvasSeatOffset exactly as at HEAD.

    D. Studio wiring (app/src/components/physic-paint/PhysicsPaintStudio.tsx):
    15. Imports: add setPhotoReferenceTransform and setPhotoReferenceBlendMode to the efxPaintStore import (lines 32-36); add `import { computeReferenceAutoFitScale } from './view/physicsPaintReferenceAutoFit';`; ensure the PhotoReferenceTransform and BlendMode types are imported from the efxPaintDocument module used elsewhere in the file (add to the existing type import; typecheck confirms).
    16. photoReferenceSectionPortsRef (lines 7973-7990): add `setTransform: (layerId: string, transform: PhotoReferenceTransform) => setPhotoReferenceTransform(layerId, transform),` and `setBlendMode: (layerId: string, blendMode: BlendMode) => setPhotoReferenceBlendMode(layerId, blendMode),` beside the existing ports. Keep the existing setTransformLocked port using setPhotoReferenceTransformLocked(layerId, locked) and the background unlock as-is.
    17. HandleConfirmReferencePicker: keep `const result = setPhotoReferenceSource(layerId, sortedIds);` and the descriptor record; after the descriptor line add `const accepted = getEfxPaintDocument(layerId);`, then `photoReferenceSectionPortsRef.current.setTransformLocked(layerId, false);` then `photoReferenceSectionPortsRef.current.setVisible(layerId, true);`; replace the `void hydrateReferenceSourceImagesFromLibrary(` prefix with `const hydration = hydrateReferenceSourceImagesFromLibrary(`; after that call add `if (accepted) fitReferenceImageIntoCanvas(layerId, accepted, hydration);`. Declare fitReferenceImageIntoCanvas BEFORE handleConfirmReferencePicker (so it is outside the confirm-handler block that forbids '.slice(', '.trim(' and 'sourceFrameRefs'): it takes (layerId, accepted: EfxPaintDocument, hydration: Promise<unknown>) and returns void; reads accepted.photoReference and returns when absent; captures the accepted track id and revision; chains hydration.then with an async callback that reads physicPaintStore.getReferenceSourceFrameVerdict(layerId, currentFrame) (return when absent), awaits physicPaintStore.whenDecodedImage(verdict.bytes) (return when null), reads getEfxPaintDocument(layerId)?.photoReference and returns when missing or when its id/revision no longer match the captured accepted id/revision, computes computeReferenceAutoFitScale(bitmap.width, bitmap.height, projectCanvasWidth, projectCanvasHeight) and returns when null, then calls setPhotoReferenceTransform(layerId, { ...latest.transform, scaleX: latest.transform.scaleX < 0 ? -fit : fit, scaleY: latest.transform.scaleY < 0 ? -fit : fit }) — deriving each axis sign from the live transform the same way commitGeometry does, so a flipped (negative-scale) reference keeps its flip while x, y and rotation are preserved by the spread.
    18. Paint success tail: after `publishOperationResult('Painted to key');` (lines 11344-11348) add in order `setPhotoReferenceTransformLocked(layerId, true);`, `setPhotoReferenceVisible(layerId, false);`, `referenceDialogOpen.value = false;`. Do not touch the guards at the start of the handler or anything before the capsule publish.
    19. Decode probe + image size: change referencePaintDecodeProbe (lines 13151-13173) to useSignal<{ bytes: Uint8Array | null; status: ReferenceDecodeStatus; imageSize: { width: number; height: number } | null }> initialized `{ bytes: null, status: 'pending', imageSize: null }` (multi-line literal as at HEAD). Keep the effect start line and dependency line byte-identical (`useEffect(() => {\n    if (!referencePaintDecodeGate || referencePaintSourceBytes === null) return;` and `}, [referencePaintDecodeGate, referencePaintSourceBytes, physicPaintVersion.value]);`). Inside the effect keep exactly one physcPaintStore getDecodedImage call and one getDecodedImageStatus call: `const bitmap = physicPaintStore.getDecodedImage(referencePaintSourceBytes);` (this keeps the pinned getDecodedImage(referencePaintSourceBytes); substring), `const status = physicPaintStore.getDecodedImageStatus(referencePaintSourceBytes);`, then `const imageSize = bitmap ? { width: bitmap.width, height: bitmap.height } : null;`, keep `const probe = referencePaintDecodeProbe.peek();`, compare probe.bytes/status/imageSize width+height against the next values and only when changed write `referencePaintDecodeProbe.value = { bytes: referencePaintSourceBytes, status, imageSize };`.
    20. Right after the existing referencePaintSourceBytes derivation add `const referencePaintReferenceImageSize = referencePaintDecodeProbe.value.bytes === referencePaintSourceBytes ? referencePaintDecodeProbe.value.imageSize : null;`.
    21. referenceDialog memo (lines 13195-13232): add `referenceImageSize: referencePaintReferenceImageSize,` in the props object right after `paintAvailability: referencePaintAvailability,` and append `referencePaintReferenceImageSize,` to the dependency array right after `handleDeletePhotoPlacement,`.

    E. CSS (app/src/components/physic-paint/physicsPaintStudio.css):
    22. Delete the green lock override rules for `.physics-paint-transform-lock-toggle[aria-pressed='false']` and its svg rule (lines 7688-7696) so the generic toggle pressed/unpressed styling applies.
    23. Replace the old refs summary styling (lines 7753-7777: summary flex, marker hide, ::before arrow glyphs and [open] glyph) with the accordion card rules: `.physics-paint-photo-reference-accordions { display: flex; flex-direction: column; border: 1px solid #2a3540; border-radius: 10px; overflow: hidden; background: #1a222c; }`; `.physics-paint-photo-reference-accordion + .physics-paint-photo-reference-accordion { border-top: 1px solid #2a3540; }`; `.physics-paint-photo-reference-accordion > summary { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; list-style: none; cursor: pointer; color: #c6cfd8; font-size: 12px; }` with a `::-webkit-details-marker { display: none; }` rule; `.physics-paint-photo-reference-accordion-chevron { color: #7e8894; transition: transform 120ms ease; }`; `.physics-paint-photo-reference-accordion[open] .physics-paint-photo-reference-accordion-chevron { transform: rotate(180deg); }`; `.physics-paint-photo-reference-accordion-body { display: flex; flex-direction: column; gap: 8px; padding: 2px 10px 10px; }`.
    24. Colour reference rows: delete the ref-select ::before dot rules, the hover, the blue pressed rules (#5a87ff/#2f67e8/#ffffff), the pressed dot and pressed hover (lines 7810-7836). Restyle `.physics-paint-photo-reference-ref-select` as neutral text rows (transparent/near-dark background, border 1px solid #2a3540, radius 6px, text color #c6cfd8, text-align left, font-weight 400); hover background #232d38; `[aria-pressed='true']` as bold orange text: color #f5a623, font-weight 700, border-color #3a4652, background #232d38; pressed hover keeps color #f5a623; focus-visible outline 2px solid #f5a623. Keep the refs-list padding and ref-row layout intact.
    25. Geometry rules: `.physics-paint-photo-reference-geometry { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }`; `.physics-paint-photo-reference-geometry-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; }`; `.physics-paint-photo-reference-geometry-label { font-size: 10px; color: #7e8894; }`; `.physics-paint-photo-reference-geometry-input { width: 100%; min-width: 0; height: 26px; padding: 0 6px; border: 1px solid #3a4652; border-radius: 6px; background: #232d38; color: #e2e8ef; font-size: 12px; }` with focus-visible border-color #f5a623 + outline none and disabled opacity 0.5.
    26. Blend rules: `.physics-paint-photo-reference-blend-row { display: flex; align-items: center; gap: 8px; }`; `.physics-paint-photo-reference-blend-select { flex: 1 1 0; min-width: 0; height: 28px; padding: 0 6px; border: 1px solid #3a4652; border-radius: 6px; background: #232d38; color: #c6cfd8; font-size: 12px; }` with focus-visible border-color #f5a623 and disabled opacity 0.5.
    27. Paint button (replace the old full-width blue rules at lines 7934-7966): compact neutral inline button — flex: 0 0 auto; display inline-flex; align-items center; justify-content center; gap 6px; height 28px; padding 0 10px; border 1px solid #3a4652; border-radius 6px; background #232d38; color #c6cfd8; font-size 12px; cursor pointer; hover (not disabled) border-color #f5a623, background #3a2d14, color #f5a623; focus-visible outline 2px solid #f5a623 with offset 1px; disabled opacity 0.5, cursor not-allowed, color #6b7280, border-color #2a3540, background #1a222c. Remove width: 100% and the blue fill/hover/focus colors. Update the comment above the rule. Keep the import button blue with flex 1 1 0 (fits the actions row) and the remove button red as-is; the actions row keeps display flex with gap 6px.

    F. Tests — dialog + controller (app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts):
    28. Harness: makeTrack (lines 118-129) adds blendMode: 'normal'; createHarness (lines 156-191) ports object adds setTransform and setBlendMode fakes (vi.fn returning { ok: true } style result matching the existing port fakes) and returns them on the harness so tests can assert calls; add a referenceImageSize option to the render helper (default null/undefined) so geometry tests can pass a size.
    29. Update label/text pins: opacity label and range aria-label become "Opacity" (was "Overlay opacity"); lock toggle aria-label and text "Toggle Lock" with aria-pressed = !transformLocked (locked track: pressed false and no title; unlocked track: pressed true and title PHOTO_REFERENCE_UNLOCKED_TOOLTIP); visible toggle aria-label and text "Toggle Visible" (visible: pressed true + title 'Hide reference'; hidden: pressed false + title 'Show reference'). Keep the existing visible/hidden text expectations consistent with the new label.
    30. Paint tests (lines 534-641): rewrite the full-width/footer test — the actions row now holds Import/Replace source, Paint and (when a source exists) Remove in that order (flat-tree index assertions: import before paint before remove); Paint keeps Stamp icon and "Paint" text, native disabled + title reason when disabled, click invokes onPaint, Cmd/Ctrl+Enter invokes onPaint when enabled, Escape closes. Keep the availability matrix tests (lines 643-739) intact.
    31. Direct-source pins (lines 741-785): keep no useState( and no @preact/signals pins and the requestPaint exact-string pin; the paint class pin now still appears once.
    32. Colour reference tests (lines 816-957): the accordion card sits before the source row and contains the details with class physics-paint-photo-reference-refs (plus physics-paint-photo-reference-accordion); summary label "Colour reference" via physics-paint-photo-reference-accordion-label; the "renders no list" test asserts findByClass(bare, 'physics-paint-photo-reference-refs') is undefined (not findHostByType details — Geometry and Compositing details always render); update the source pins to the new accordion markup (details class including physics-paint-photo-reference-refs, summary label span, ChevronDown chevron class); keep the aria-pressed row, click designation and delete tests.
    33. Add view tests for the three accordions: all three details render collapsed (no open attribute on any details) when photo rows exist; when no photo rows exist only Geometry and Compositing render; summary labels are Colour reference / Geometry / Compositing; the accordions container precedes the source row; the Compositing details contains the Blend mode select and the Opacity range input (both after the Compositing summary and before the source row).
    34. Add geometry view tests: with referenceImageSize { width: 4000, height: 3000 } and transform scaleX 0.25, scaleY 0.25, rotation 0 the Width input value is '1000', Height '750', Rotation '0'; no source disables all three; referenceImageSize null with a source disables Width and Height but leaves Rotation enabled; typing in Width then blurring calls setTransform with scaleX = value / 4000 (e.g. '2000' gives 0.5) and preserves scaleY/rotation/sign; Rotation '90' on blur calls setTransform with rotation 90; an invalid Width entry writes nothing (note: the mocked @preact/signals returns a fresh signal per render, so assert through the input's onBlur/onKeyDown handlers rather than across rerenders).
    35. Add compositing view tests: select aria-label "Blend mode" shows the current blendMode (default 'normal') with options normal/Screen/Multiply/Overlay/Add in order; disabled when no source; changing to multiply calls setBlendMode('multiply'); same-value change writes nothing; selecting an unknown value writes nothing.
    36. Controller tests (lines 290-365): add default transform { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 } and default blendMode 'normal'; commitGeometry width/height/rotation from the live document (width '1000' with imageSize 4000x3000 sets scaleX 0.25 and preserves scaleY/rotation/x/y; height likewise; negative scale sign preserved); empty/NaN/non-positive width/value and missing imageSize for width/height cause no setTransform call; rotation commits without imageSize; a value equal to the live value writes nothing; previewGeometry sets geometryDraft text and commitGeometry clears it to null; commitBlendMode writes a different valid mode through setBlendMode, same-value writes nothing, and an unknown value writes nothing.

    G. Tests — Studio (app/src/components/physic-paint/PhysicsPaintStudio.test.ts):
    37. Confirm handler pins: add source pins `photoReferenceSectionPortsRef.current.setTransformLocked(layerId, false);`, `photoReferenceSectionPortsRef.current.setVisible(layerId, true);`, `const hydration = hydrateReferenceSourceImagesFromLibrary(`, `fitReferenceImageIntoCanvas(layerId, accepted, hydration);` each once; `fitReferenceImageIntoCanvas` declaration appears once before `const handleConfirmReferencePicker`; pin the sign-preserving fit call inside the fitReferenceImageIntoCanvas body (`scaleX: latest.transform.scaleX < 0 ? -fit : fit,` and `scaleY: latest.transform.scaleY < 0 ? -fit : fit,` each once); keep the confirm-block forbidden markers (.slice(, .trim(, sourceFrameRefs), the single setPhotoReferenceSource call-site pin, and the hydrate/images.peek/projectDir.peek pins.
    38. Paint handler pins: in the ordered happy-path test (lines 2790-2809) assert the three new lines are all after the publishOperationResult('Painted to key') call and in order setPhotoReferenceTransformLocked(layerId, true); then setPhotoReferenceVisible(layerId, false); then referenceDialogOpen.value = false; — each appearing exactly once inside the handler slice. Rewrite the "never mutates the reference placement state" test (lines 2939-2950): keep the forbidden list for setPhotoReferenceOpacity, setPhotoReferenceSource, clearPhotoReference, setPhotoReferenceBlendMode, and the call form setPhotoReferenceTransform( (with the opening paren so it does not match TransformLocked); assert the three new calls each occur once in the handler and only after the capsule publish. Keep the no-DOM-guards tests and the transform-untouched regex pins.
    39. Ports pins (lines 2522-2526): add the setTransform and setBlendMode port literal pins; keep the setPhotoReferenceTransformLocked(layerId, locked) pin.
    40. Memo / probe / props pins: update the exact memo dependency string pin (2640-2676) to append `referencePaintReferenceImageSize,` after `handleDeletePhotoPlacement,`; update the memo props literal pin to include `referenceImageSize: referencePaintReferenceImageSize,` after `paintAvailability: referencePaintAvailability,`; update the dialog props interface string pin (2680-2705) with `referenceImageSize?: { width: number; height: number } | null;` and the destructure pin (2708-2721) with `referenceImageSize,`; update the memo dep loop (3252-3271) to 16 deps including referencePaintReferenceImageSize; update the probe pins (3189-3219): new probe signal declaration literal with imageSize and initial { bytes: null, status: 'pending', imageSize: null }, new write literal `referencePaintDecodeProbe.value = { bytes: referencePaintSourceBytes, status, imageSize };`, pins for `const imageSize = bitmap ? { width: bitmap.width, height: bitmap.height } : null;` and the referencePaintReferenceImageSize derivation line, keeping the exact effect start/end lines, the single getDecodedImage/getDecodedImageStatus counts, the probe peek pin, and the absence pins (getDecodedImage(referencePaintSourceVerdict.bytes), referencePaintReferenceDecoded). Keep the reveal word count pin at 2 and the paintAvailability prop pin.
  </action>
  <acceptance_criteria>
    - computeReferenceAutoFitScale returns the uniform contain-fit ratio only for finite positive inputs whose image exceeds the canvas on at least one axis, and null otherwise; physicPaintStore.whenDecodedImage resolves cached/failed/inflight/new decodes correctly.
    - Controller exposes transform, blendMode, geometryDraft, previewGeometry, commitGeometry and commitBlendMode with sign-preserving width/height scale math, rotation commit, invalid input no-writes, equal-value no-writes and blend-mode membership validation, alongside the unchanged existing API.
    - The dialog renders toggles first, then the accordion card (Colour reference conditional, Geometry, Compositing; all collapsed by default; ChevronDown chevrons), then the source row and the actions row holding Import/Replace source, Paint (compact neutral class, native disabled + title, Cmd/Ctrl+Enter), and the conditional Remove; the opacity block lives inside Compositing labelled "Opacity"; the footer Paint button is gone; header drag, Escape, rememberedOffset and rightCanvasSeatOffset are unchanged.
    - Studio: ports carry setTransform/setBlendMode; handleConfirmReferencePicker sets Toggle Lock ON and Toggle Visible ON and kicks off the decode-wait auto-fit guarded by accepted track id + revision, preserving each scale axis' existing sign while keeping x, y and rotation; the paint success tail sets Toggle Lock OFF, Toggle Visible OFF and closes the dialog after the painted-to-key capsule; the decode probe carries imageSize and feeds referenceImageSize into the dialog memo; the paint handler records blendMode (Task 2).
    - CSS: the green lock override is removed; accordion card/summary/chevron/body rules exist; colour-ref selection is bold orange text with neutral rows (no blue fill/dot rules); geometry inputs, blend select and the compact neutral Paint button with orange hover/focus follow the specified palette; the old full-width blue paint rules are gone.
    - Dialog, controller, auto-fit, store and Studio tests pass; the full Studio vitest suite and typecheck pass.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/stores/physicPaintStore.test.ts && pnpm --filter efx-motion-editor exec vitest run && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed test or the full vitest run or typecheck fails; the Paint button is still full-width or blue or not in the actions row before Remove; colour-ref selection still renders the blue pressed fill; Toggle Lock/Visible labels or pressed semantics are wrong; choosing a source leaves either toggle OFF or does not auto-fit an oversized image; Paint success does not turn both toggles OFF or does not close the dialog; the accordions default open or Geometry/Compositing/blend controls are missing; the Studio test pins for the confirm block, paint tail, memo, probe or ports are stale.</fails_when>
  <done>The Photo Reference dialog is the compact accordion surface with Toggle Lock/Toggle Visible, orange hover Paint on the actions row, bold orange colour-ref selection, geometry and blend controls, source-choose auto-enable + auto-fit, and paint-success toggle-off + close; the full Studio test suite and typecheck pass.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Document JSON / AQTL binary → parsers, codec, schema | persisted .mce/script data is untrusted input parsed into PhotoReferenceTrack and AquarellePhotoEvent |
| Dialog numeric/blend inputs → controller → store display setters | user-entered width/height/rotation text and blend select value cross into setPhotoReferenceTransform and setPhotoReferenceBlendMode |
| Studio paint handler → photo event payload → bake compositor | reference track data (blendMode, opacity, transform) becomes a recorded event and drives baked pixel math |
| Decoded reference image size → geometry numeric fields | decoded ImageBitmap dimensions from the reference source feed the px-to-scale conversion and auto-fit |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261218-vgz-01 | Tampering | efxPaintDocumentParsers.parsePhotoReferenceTrack / efxPaintDocumentRevision | medium | mitigate | blendMode is validated against the five-literal allowlist (invalid throws) and added to PHOTO_REFERENCE_KEYS so unknown-member rejection stays fail-closed; missing legacy JSON defaults to normal; canonical encoding includes blendMode |
| T-261218-vgz-02 | Tampering | efxPaintStore.setPhotoReferenceBlendMode | low | mitigate | rejects any mode outside BLEND_MODES with invalid-blend-mode before touching the document; display-preference write only (no undo, no documentRevision bump); same-value no-op |
| T-261218-vgz-03 | Tampering | scriptTimelineCodec AQTL binary v9 / JSON validation | high | mitigate | v9 photo decode reads a bounded u8 code and fails invalid-value for any code outside 0..4; byte-length fixture updated to 108 and truncation/trailing-byte tests updated; v8 buffers read as normal; unsupported versions still refused; JSON blendMode membership is fail-closed (missing or invalid fails json-invalid) |
| T-261218-vgz-04 | Tampering | AquarellePhotoEvent payload + physicsPaintRotoScriptSchema | medium | mitigate | isAquarellePhotoEvent, createPhotoEvent, isEnginePayloadAquarellePhoto and isAquarellePhotoPlacement paths all check the five-literal blendMode membership fail-closed; no back-compat default for recorded events (old markers without blendMode are refused) |
| T-261218-vgz-05 | Tampering | physicsPaintPhotoPlacementBake blend math and compositor | medium | mitigate | blendChannel results are bounded 0..255 (multiply/screen/overlay rounded, add min-clamped); LUT lookups stay within 0..4095 and presence bytes are clampByte; final pixel writes clamp; the compositor try/catch still returns the frame on any failure; all-normal path byte-identical |
| T-261218-vgz-06 | Tampering | controller commitGeometry / computeReferenceAutoFitScale / numeric inputs | medium | mitigate | width/height/rotation text is trimmed and must parse to a finite number; width/height require a positive decoded image size and a positive value; computed scale preserves the sign; equal-value writes are skipped; auto-fit returns null for non-finite/non-positive inputs and only runs while the accepted track id + revision still match; no NaN can reach setPhotoReferenceTransform |
| T-261218-vgz-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies — ChevronDown and all icons come from the already-installed lucide-preact; the package-legitimacy gate is not triggered |
</threat_model>

<verification>
Per-task gates (cwd = repo checkout root):
- Task 1: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/blendModeCss.test.ts src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts src/components/physic-paint/view/PhysicsPaintStudioView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/bridge/documentSyncPushGuard.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts src/efx-paint/document/efxPaintDisplaySaveToken.test.ts src/efx-paint/document/efxPaintBackgroundTransform.test.ts src/stores/efxPaintStore.photoReference.test.ts src/stores/efxPaintStore.test.ts src/stores/projectStore.test.ts src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts src/lib/efxPaintPackageRoundTrip.test.ts src/lib/physicPaintBridge.test.ts src/lib/physicPaintBridge.launchPackBytes.test.ts && pnpm --filter efx-motion-editor run typecheck`
- Task 2: `pnpm --filter @efxlab/efx-watercolor exec vitest run src/payload/photoEvent.test.ts src/payload/codec.test.ts src/bake/aquarelleBake.photoEvent.test.ts && pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts src/components/physic-paint/view/aquarellePhotoPick.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts src/components/physic-paint/engine/aquarelleTextureParity.test.ts src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor run typecheck`
- Task 3: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/stores/physicPaintStore.test.ts && pnpm --filter efx-motion-editor exec vitest run && pnpm --filter efx-motion-editor run typecheck`

Count-pin baselines measured at HEAD (grep -cF per file; informational — the executable assertions live in the tests above):
| File | Literal | HEAD | Expected after |
|------|---------|------|----------------|
| PhysicsPaintPhotoReferenceDialog.tsx | referenceImageSize | 0 | >0 (prop + geometry use) |
| PhysicsPaintPhotoReferenceDialog.tsx | useState( | 0 | 0 |
| PhysicsPaintPhotoReferenceDialog.tsx | Overlay opacity | 3 | 0 (renamed Opacity) |
| PhysicsPaintPhotoReferenceDialog.tsx | Toggle Lock | 0 | >=2 (label + aria-label) |
| PhysicsPaintPhotoReferenceDialog.tsx | Toggle Visible | 0 | >=2 |
| PhysicsPaintPhotoReferenceDialog.tsx | physics-paint-photo-reference-refs | 2 | 2 (details class token) |
| physicsPaintPhotoReferenceController.ts | setBlendMode | 0 | >=2 (port + commit) |
| efxPaintDocument.ts | blendMode | 2 | 3 (field) |
| efxPaintDocumentParsers.ts | PHOTO_REFERENCE_KEYS | 2 | 2 (unchanged declaration site) |
| efxPaintDocumentParsers.ts | blendMode | 5 | >5 |
| efxPaintDocumentRevision.ts | encodeCanonicalPhotoReferenceDisplay | 2 | 2 |
| efxPaintStore.ts | setPhotoReferenceBlendMode | 0 | >=1 (export) |
| efxPaintStore.ts | invalid-opacity | 2 | 2 (unchanged; new invalid-blend-mode added) |
| physicPaintStore.ts | whenDecodedImage | 0 | >=1 |
| packages/efx-watercolor/src/payload/photoEvent.ts | blendMode | 0 | >0 |
| scriptTimelineCodec.ts | SCRIPT_TIMELINE_BINARY_VERSION = 8 | 1 | 0 (now = 9) |
| scriptTimelineCodec.ts | blendMode | 0 | >0 |
| physicsPaintPhotoPlacementBake.ts | blendMode | 0 | >0 |
| physicsPaintRotoScriptSchema.ts | blendMode | 0 | >0 |
| aquarelleRecordState.ts | blendMode | 0 | >0 |
| physicsPaintStudio.css | physics-paint-transform-lock-toggle | 2 | 0 (both HEAD hits are the green override rules step 22 deletes; the base toggle class is physics-paint-photo-reference-toggle) |
| physicsPaintStudio.css | physics-paint-photo-reference-refs | 6 | 2 (steps 23-24 replace the 4 summary rules; container rule line 7748 and refs-list rule line 7779 remain) |
| PhysicsPaintStudio.tsx | referenceImageSize | 0 | >=2 (memo prop + dialog prop) |
| PhysicsPaintStudio.tsx | referencePaintReferenceImageSize | 0 | >=2 (derived + memo dep/use) |
| PhysicsPaintStudio.tsx | setPhotoReferenceBlendMode | 0 | >=2 (import + port) |
| PhysicsPaintStudio.tsx | blendMode: referenceTrack.blendMode | 0 | 1 |
| PhysicsPaintStudio.tsx | setPhotoReferenceTransformLocked(layerId, true); | 2 | 3 (one new paint-tail call) |
| PhysicsPaintStudio.tsx | setPhotoReferenceVisible(layerId, false); | 0 | 1 |
| PhysicsPaintStudio.tsx | referenceDialogOpen.value = false; | 1 | 2 (one new paint-tail close) |
| PhysicsPaintStudio.tsx | blendMode | 2 | >2 |
| PhysicsPaintStudioView.tsx | TRACK_BLEND_TO_CSS_MIX | 0 | >=2 (import + style) |
| PhysicsPaintReferenceGhostLayer.tsx | blendMode | 0 | >=1 |
| PhysicsPaintCanvasMount.tsx | TRACK_BLEND_TO_CSS_MIX | 2 | >=2 (import + usage; local declaration deleted) |
| PhysicsPaintStudio.test.ts | blendMode | 0 | >=2 (ghost pin + record payload pin) |
</verification>

<success_criteria>
- User item 1: the Paint button is compact and neutral with an orange hover, sits on the Replace source row before the Remove button, and is no longer a full-width blue button; disabled state stays native with its reason title.
- User item 2: the selected Colour reference row renders as bold orange text (no blue selection fill/dot); clicking designates and the trash deletes as before.
- User item 3: toggles read "Toggle Lock" and "Toggle Visible" with pressed meaning unlocked / visible.
- User item 4: selecting a source turns both toggles ON and auto-fits an oversized reference image into the canvas (uniform, once, guarded by accepted track id + revision); handles can enlarge it again.
- User item 5: painting the reference turns both toggles OFF and closes the dialog after the painted-to-key capsule.
- User item 6: one accordion card with collapsed Colour reference, Geometry (Width/Height/Rotation numeric), and Compositing (Blend mode + Opacity moved in) matches the accordéon mockup (label left, rotating chevron right, thin separators).
- User item 7: blend mode is persisted on the reference track, previewed live via mix-blend-mode on the reference ghost, recorded on the photo event, carried by AQTL v9, validated fail-closed and baked with the presence-mask blend law (normal path byte-identical).
- Targeted tests per task, the full Studio vitest run and typecheck pass; watercolor package builds after Task 2; no new dependency; SUMMARY records the gates, pin baselines and the live UAT rows handed to the user (Paint button look and row placement; bold orange selected colour reference; Toggle Lock/Toggle Visible labels and pressed states; choosing a source flips both toggles ON and fits a 4K image into the canvas; painting flips both OFF and closes the dialog; accordion collapse/expand with rotating chevrons; Geometry width/height/rotation edits move the reference and keep signs; Compositing blend select previews live and bakes; Opacity lives in Compositing).
</success_criteria>

<output>
Create `.planning/quick/261218-vgz-studio-reference-image-enhancement-modal/261218-vgz-SUMMARY.md` when done
</output>
