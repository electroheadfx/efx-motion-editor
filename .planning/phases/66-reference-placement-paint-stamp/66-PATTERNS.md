# Phase 66: Reference Placement & Paint Stamp - Pattern Map

**Mapped:** 2026-12-16
**Files analyzed:** 11 (7 modified, 4 new/indicative)
**Analogs found:** 10 / 11

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` (mod) | component | request-response | `app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx` (Raster leaf + confirmation) + self | exact |
| `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` (mod) | hook/controller | request-response | self (existing ports seam) + `app/src/components/physic-paint/view/rasterKeyPresentation.ts` | exact |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` (mod) | utility | transform | self (`transformBoundsCore` / `getReferenceBounds`) | exact |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` (mod) | utility | transform | self (`drawReferenceGhost` chain) | exact |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (mod) | provider/orchestrator | event-driven | self (`rasterOneKeyCore` / `rasterKeyImplRef` / `referenceDialog` bundle) | exact |
| `app/src/components/physic-paint/physicsPaintStudio.css` (mod) | config/style | n/a | `.physics-paint-photo-reference-import` + `.physics-paint-memory-confirmation` | exact |
| `app/src/components/physic-paint/view/referencePaintPresentation.ts` (new, indicative) | utility | transform | `app/src/components/physic-paint/view/rasterKeyPresentation.ts` | role-match |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` (new, indicative) | service | transform | partial: `PhysicsPaintReferenceGhost.ts` + `physicsPaintRotoAlphaMerge.ts` + `rotoCanvasFrames.ts` | partial |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` (mod) | test | n/a | self | exact |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (mod) | test | n/a | self | exact |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` (mod) | test | n/a | self (source-string pins L2635-2674) | exact |

## Pattern Assignments

### `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` (component, request-response)

**Analog:** `app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx` (Raster leaf: confirmation dialog + `Stamp` icon + disabled reason) and the dialog itself.

**Imports** (lines 1-8):
```tsx
import { useEffect, useRef } from 'preact/hooks';
import { Camera, Eye, EyeOff, Image, ImageUp, Lock, LockOpen, Trash2, X } from 'lucide-preact';
import {
  ...
} from './physicsPaintPhotoReferenceController';
```
Add `Stamp` from `lucide-preact` for the Paint button (D-01). `Stamp` is already imported in `PhysicsPaintWorkflowStrip.tsx` line 1:
```tsx
import { Stamp, ... } from 'lucide-preact';
```

**Props interface** (lines 42-53) — add `onPaint`, `paintDisabled`, `paintDisabledReason` (or one `paint` state object + `onPaint`) here. `PhysicsPaintStudio.test.ts` pins this interface text verbatim (L2635-2674) — update those assertions in the same change.
```tsx
interface PhysicsPaintPhotoReferenceDialogProps {
  open: boolean;
  layerId: string | null;
  ports?: PhotoReferenceControllerPorts;
  onClose: () => void;
  onImportSource: () => void;
  // NEW: paint seam (D-01/D-02/D-04/D-09)
}
```

**Modal Escape / stopPropagation pattern** (lines 141-147) — extend for Cmd/Ctrl+Enter (D-02: modal-focused only; the handler is on the dialog root so focus inside the modal is required):
```tsx
onKeyDown={(event) => {
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); handleClose(); }
}}
```
Cmd/Ctrl+Enter addition: check `(event.metaKey || event.ctrlKey) && event.key === 'Enter'` and call paint handler only when not disabled.

**Actions row to place the Paint button after** (lines 254-270):
```tsx
<div className="physics-paint-photo-reference-actions">
  ... Import / Replace + Remove buttons ...
</div>
```
D-01: full-width primary footer button, stamp icon.

**Disabled + title idiom** (D-04) — native `disabled` with explanatory `title`. Mirror `PhysicsPaintPlayScriptCards.tsx` L419-424 and `PhysicsPaintScriptsPanel.tsx` L487+:
```tsx
title={props.disabled ? props.disabledReason : undefined}
```
NOTE: the Raster leaf in `PhysicsPaintWorkflowStrip.tsx` L1472-1493 uses `aria-disabled` — do NOT copy that; D-04 requires **native `disabled`** + `title`. Locked reason strings live in CONTEXT D-04 (`No source imported`, `No key at this frame`, `Interpolated cell — select a real key`, `Reference hidden in studio`, `Overlay opacity is 0%`, playback reason).

**Cancel-first confirmation precedent** — `PhysicsPaintWorkflowStrip.tsx` `PhysicsPaintRasterKeyControl` (L1308-1506):
- Signal-in-ref latch (L1321-1327):
```tsx
if (openRef.current === null) openRef.current = signal(false);
```
- Cancel focus effect (L1353-1357): Cancel button focused synchronously on open.
- Confirmation dialog (L1408-1462): `role="dialog" aria-modal="true"`, Escape closes, Tab cycles, Cancel first (`physics-paint-memory-confirm-cancel`), confirm (`physics-paint-memory-confirm-ok destructive`), portal to `document.body` via `createPortal(dialog, document.body)` (L1503).
- Button with icon (L1472-1493): `<Stamp size={18} aria-hidden="true" />` at L1490.
- CSS classes: `.physics-paint-memory-confirmation`, `.physics-paint-memory-confirm-copy`, `.physics-paint-memory-confirm-actions`, `.physics-paint-memory-confirm-cancel`, `.physics-paint-memory-confirm-ok.destructive` (`physicsPaintStudio.css` L2540-2610).

Confirm dialog must be modal-confined (portal), opened only when the current key has an Aquarelle script (D-09).

---

### `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` (hook/controller, request-response)

**Analog:** itself (ports seam), plus `rasterKeyPresentation.ts` for the pure presentation matrix.

**Ports interface** (lines 44-57) — add paint ports here (`paintToKey` or similar), following the existing port granularity:
```ts
export interface PhotoReferenceControllerPorts {
  getDocument: () => EfxPaintDocument | null;
  setOpacity: (opacity: number) => void;
  setTransformLocked: (locked: boolean) => void;
  setVisible: (visible: boolean) => void;
  clearReference: () => void;
  resolveFilename: (sourceRef: string) => string | null;
  // NEW: paint ports
}
```

**Narrow signal read** (line 104): `efxPaintVersion.value;` — keeps reactive reads explicit. Follow with `readPaintState()` returning `{ disabled, reason }` from a pure resolver rather than inline branching, mirroring `rasterKeyPresentation.ts` composition.

**Controller return interface** (lines 65-85), `PHOTO_REFERENCE_EMPTY_SOURCE = 'No source imported'` (L88), live-read toggles (L140-150), `previewOpacity`/`commitOpacity` (L127-136), `defaultPorts` (L174-181).

No `useState` — signals only (`useSignal` draft at L127) per `efx-preact-reactivity`.

---

### `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` (utility, transform)

**Analog:** itself — THE shared geometry for stamp mapping (D-11/D-13).

**`transformBoundsCore`** (lines 34-65):
```ts
// w = baseWidth * zoom; cx = canvasWidth/2 + transform.x * zoom;
// corners scaled by scaleX/scaleY; rotation matrix applied;
// returns { corners, center, drawW, drawH }
```

**`getReferenceBounds`** (lines 72-81), `getBackgroundBounds` (lines 89-98).

Stamp must map project px → working space through the same zoom/center/rotation/scale chain (`PhysicsPaintReferenceTransformHandles.tsx` L369 calls `getReferenceBounds(transform, imageSize.value.w, imageSize.value.h, zoom, width, height)`). If a new key-space mapping helper is added here, it must derive from `transformBoundsCore` so ghost and stamp cannot drift.

---

### `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` (utility, transform)

**Analog:** itself — the draw chain the stamp's resampling/mapping must match (D-11/D-13).

**`drawReferenceGhost`** (lines 61-87):
```ts
ctx.save();
ctx.globalAlpha = track.opacity;
ctx.translate(canvas.width / 2 + track.transform.x * zoom, canvas.height / 2 + track.transform.y * zoom);
ctx.rotate(track.transform.rotation * Math.PI / 180);
ctx.scale(track.transform.scaleX, track.transform.scaleY);
ctx.drawImage(image, -w / 2, -h / 2, w, h); // w = image.width * zoom, h = image.height * zoom
ctx.restore();
```
Image from `physicPaintStore.getDecodedImage(decision.verdict.bytes)` (L72). `shouldDrawReferenceGhost` (L26-38): null track / not `visibleInStudio` / `isPlaying` / null verdict → `draw: false`.

**Phase 66 rule (D-11/D-13):** the stamp's transform mapping and resampling (prefiltered downscale + bilinear rotation) must be *shared* with this ghost so preview = render parity. Extract the shared transform mapping into a helper consumed by both `drawReferenceGhost` and the stamp module (or into `PhysicsPaintReferenceTransform.ts`), rather than duplicating the `save/translate/rotate/scale/drawImage/restore` chain.

---

### `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (provider/orchestrator, event-driven)

**Analog:** itself — the Raster purge + key-write path is the closest precedent.

**Current key resolution** (lines 2033-2052):
```ts
// currentPhysicalCell = rotoTimelineModel.currentCell.value
// currentFrameSelectionKind: 'real-key' | 'generated-interpolation' | 'empty'
// currentCellKeyId
// resolveStudioScriptCell(frame) — from getRotoPhysicalProjection(...).cells[frame]
```
`studioActiveTrackId` (lines 970-974):
```ts
getEfxPaintDocument(lc.layerId)?.activeTrackId ?? trackIdOfLaunch(lc)
```

**Operation capsule** (lines 1371-1374, use example lines 4497-4501):
```ts
const operationResult = useSignal<string | null>(null);
const publishOperationResult = (message: string) => { ... };
// e.g. publishOperationResult(copiedResult)
```
D-03: transient Studio operation capsule "Painted to key" via `publishOperationResult(...)`. Precedence in `physicsPaintWorkflowPresentation.ts` `getRotoStatusCapsuleViewModel` (L263-292): `pendingOperation → savingIndicator → operationResult → feedback → soloLine → setCopy → ambient` (`operationResult` at L268-269).

**`rasterOneKeyCore` — purge ordering contract** (lines 10919-10957): capture/flush → verify retained raster → clear engine ledger + reload → purge both script stores (`purgeAquarelleFrameScript`) → clear durable-base entries (`aquarelleDurableBaseByKeyRef`, `aquarelleRecoveredBaseKeyIdsRef`).
```ts
const scriptCell = resolveStudioScriptCell(frame);
const owner = resolveFrameScriptOwner(frame, scriptCell);
if (owner === null) return 'skipped';
try {
  await flushAquarellePixels(frame);
  if (!stillValid()) return 'stale';
  if (!findCachedRotoDisplayFrameRef.current(frame)) return 'unavailable';
  if (frame === (launchContextRef.current?.startFrame ?? -1)) {
    previewBasePort.clearPreviewBaseImage(true);
    previewBasePort.resetBackground(true);
    previewBasePort.clear();
    if (!loadCachedRotoReferenceFrame(frame, previewBasePort)) return 'reload-failed';
  }
} catch { return 'failed'; }
if (purgeAquarelleFrameScript(frame) === 0) return 'stale';
if (scriptCell?.keyId) {
  aquarelleDurableBaseByKeyRef.current.delete(scriptCell.keyId);
  aquarelleRecoveredBaseKeyIdsRef.current.delete(scriptCell.keyId);
}
return 'rastered';
```
**Guards** (lines 10959-10974): `rasterInFlightRef`, `isPhysicalMutationLocked()`, `rotoScript.applying.peek() || rotoScript.mutationLocked.peek()`, `rotoCachedPlayback.isActive`, `!readyToApply`, stale-frame check `frame !== launchContextRef.current?.startFrame`; `reportNothingChanged(msg)` sets `setLastError` / `setApplyMessage` / `setApplyStatus('error')` (L10970-10974). Outcome handling (L10981-10995) calls `finishRasterPurge([frame])`.

**`finishRasterPurge`** (lines 8014-8018):
```ts
// refresh live frame via applyFrameModuleState(liveFrame) when included
// void studioScriptSnapshot.persistAfterPurge()
```

**Existing reference dialog bundle** (lines 12767-12776) — add Paint props/handler here:
```tsx
const referenceDialog = referenceDialogPropsMemo.resolve(
  [referenceDialogOpen.value, launchContext?.layerId, efxPaintVersion.value, photoReferenceSectionPortsRef.current, referencePicker],
  () => ({
    open: referenceDialogOpen.value,
    layerId: launchContext?.layerId ?? null,
    ports: photoReferenceSectionPortsRef.current,
    onClose: () => { referenceDialogOpen.value = false; },
    onImportSource: () => referencePicker.openPicker(),
  }),
);
```
`PhysicsPaintStudioView.tsx` spreads the bundle (`{...referenceDialog}`, L690; type slot L500) — new dialog props flow without a view edit.

**Reference ports** (lines 7888-7905): `photoReferenceSectionPortsRef` (`getDocument`, `setOpacity`, `setTransformLocked` with background mutual-exclusion lock, `setVisible`, `clearReference` records `rotoMoveHistory.recordBackgroundEdit`, `resolveFilename` via `imageStore.getById(sourceRef)?.original_path`).

**View props wiring** (line 13135): `statusMessage: isPlaying ? ... : (applyStatus !== 'success' ? applyMessage : null)`, `statusIsError: applyStatus === 'error'`, `operationResult: operationResult.peek()`.

**Key write seams (in `app/src/stores/physicPaintStore.ts`):**
- `updateRotoPhysicalRealKeyPayload(layerId, trackId, keyId, expectedContentRevision, payload, diagnostics?, leaseToken?)` (L5956-5997) — compare-and-set durable payload; validates lease/revision, parse collection, replaces record map, bumps `rotoPhysicalRevision` + `bumpTrackRevision`; returns `{ok:true, changed, contentRevision}` or `{ok:false, error}`.
- `upsertRealRotoKeyFrame(layerId, trackId, frame, renderedFrame, backgroundOnly=false, diagnostics?)` (L4312-4328) — CONTEXT's chosen seam.
- `getRotoPhysicalRenderSource` (L5737+) — returns `{kind:'real', keyId, contentRevision, cacheRevision, renderedFrame}`.
- `getRotoPhysicalContentRevision` (L5625-5629), `getContentToken` (L5636-5638), `getRotoPhysicalProjection` (L5619-5623).
- `getRotoRealKeyRecords` (L5329-5333, sorted by appFrame), `getRotoRealKeyRecord` (L5362-5366), `getRotoRealKeyRecordByAppFrame` (L5372-5379).
- `getReferenceSourceFrameVerdict` (L4187-4191), `_resolveReferenceSourceImage` (L2354-2362), `getDecodedImage(bytes)` (L4203-4205) → `_compositorDecode` (L1756-1787, async LRU, returns null this tick, `physicPaintVersion.value++` in finally).
- `_decodeEfxAssetBytes` (L864-914) — 2048-px cap (D-17 carry: stamp must NOT re-downscale reference source).

---

### `app/src/components/physic-paint/physicsPaintStudio.css` (style, n/a)

**Analog:** existing photo-reference + confirmation classes.
- `.physics-paint-photo-reference-content` L7326
- `.physics-paint-photo-reference-actions` L7709-7712
- `.physics-paint-photo-reference-import` L7714-7739 (primary blue button, 30px height, radius 8)
- `.physics-paint-photo-reference-remove` L7741-7763
- Confirmation classes L2540-2610 (`.physics-paint-memory-confirmation`, `-confirm-copy`, `-confirm-actions`, `-confirm-cancel`, `-confirm-ok.destructive`)

New Paint button: full-width primary footer button (D-01) styled after `.physics-paint-photo-reference-import`; disabled state uses native `[disabled]`. No UI/CSS contract tests (project rule).

---

### `app/src/components/physic-paint/view/referencePaintPresentation.ts` (new, utility, transform)

**Analog:** `app/src/components/physic-paint/view/rasterKeyPresentation.ts` — pure availability matrix.

**Presentation shape** (L10-13):
```ts
export interface RasterKeyPresentation {
  disabled: boolean;
  reason: string;
}
```

**Resolver** (L33-41):
```ts
if (!input.ready) return ...;
if (input.playbackActive) return ...;
if (input.mutationLocked) return ...;
if (!input.hasScript) return ...;
return ENABLED;
```
Also rail variant L77-86, `formatRasterRailRunCopy` L103-124.

Phase 66 resolver `resolveReferencePaintPresentation` should return `{ disabled, reason }` from the D-04 conditions in priority order (no source → no key → interpolated → hidden → opacity 0% → playing). Pure, no signal reads; the controller composes inputs.

---

### `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` (new, service, transform)

**Analog (partial, composite reference):**

**Ghost draw chain** — `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` L61-87 (see above) — shared transform mapping + resampling parity (D-11/D-13).

**Alpha composite / premultiply** — `app/src/components/physic-paint/roto/physicsPaintRotoAlphaMerge.ts`:
- Canvas creation L100-106
- `globalCompositeOperation = 'source-over'` L223-225
- `loadCachedRotoBaseImage` premultiply law L229-236 (`createImageBitmap(..., { premultiplyAlpha: 'premultiply' })`)

**Frame encode + payload shape** — `app/src/components/physic-paint/roto/rotoCanvasFrames.ts`:
- `buildRenderedFramePayload` L167-175: `{ frameIndex: 0, appFrame, bytes, width: canvas.width, height: canvas.height }`
- `encodeCanvasAsWebp` L182-208
- `drawCanvasAtSize` L210-218

**WebP codec** — `app/src/lib/webpFrameCodec.ts`:
- `encodeCanvasAsWebp(canvas)` L126-135 (getImageData → Rust `encode_webp_frame`; never `toDataURL('image/webp')`)
- `encodeWebpFrame` L73-94, `decodeWebpFrame` L105-118

**Payload model** — `app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts`:
- `PhysicPaintRotoRealKeyPayload` L99-121
- `PhysicPaintRotoRealKeyRecord` L132-135 (`{ keyId, appFrame, kind: 'real-key', payload }`)
- `PhysicPaintRotoPhysicalRenderSource` L177-210
- `buildPhysicPaintRotoPayloadContentToken` L751-756, `requirePhysicPaintRotoInlineBytes` L771-777

**Cell / projection** — `physicsPaintRotoPhysicalResolver.ts`: `PhysicPaintRotoPhysicalCell` L244-252, `PhysicPaintRotoPhysicalTimelineProjection` L444-455.

**Script detection** — `view/frameScriptOwnership.ts` `resolveFrameScriptOwner(frame, cell)` L29-41 (`cell.kind === 'real' && keyId` + `hasAquarelleScriptForFrame(frame)`), where `hasAquarelleScriptForFrame` lives in `view/aquarelleRecordState.ts` L3534 and `purgeAquarelleFrameScript` L2927.

**Composite law (D-12):** source-over at key resolution, `alpha = source alpha × overlay opacity`, straight (non-premultiplied) alpha, transparent texels untouched, deterministic; no Paint ⇒ byte-identical key. Clip at key bounds (D-10). This module has no exact analog — see "No Analog Found".

---

### Tests

**`PhysicsPaintPhotoReferenceDialog.test.ts`** (existing) — mocks `preact/hooks` cursor runtime + `useSignal`; `createHarness(initialTrack)` L102+ simulates store setters; controller tests L194-269; view tests L271-436 (`renderDialog` L184-192, `findByLabel`, `textContent`, `childrenOf`, `fireClick`). Extend for Paint button disabled/title matrix and Cmd/Ctrl+Enter + confirmation.

**`PhysicsPaintReferenceGhost.test.ts`** (existing) — mocks `webpFrameCodec.decodeWebpFrame`; `FlatRecordingContext` L124-156 records save/translate/rotate/scale/drawImage/opacity/composite; asserts transform chain order/values, globalAlpha, source-over, zoom/center math, decode-once, rotation radians. Extend for shared stamp mapping parity.

**`PhysicsPaintStudio.test.ts`** (existing) — **source-string assertions L2635-2674** pin the exact `referenceDialog` bundle resolve call and the exact `PhysicsPaintPhotoReferenceDialogProps` interface text (`... onImportSource: () => void;\n}` and destructured params). Adding Paint props/handler to the dialog requires updating these assertions. Also render-line assertion L2508/2673.

**`PhysicsPaintStudioView.test.ts`** — counts dialog type (L137/152); likely unaffected.

## Shared Patterns

### Signals-only reactivity
**Source:** project `efx-preact-reactivity` skill; examples `physicsPaintPhotoReferenceController.ts` L104, L127; `PhysicsPaintWorkflowStrip.tsx` L1321-1327 (signal-in-ref latch)
**Apply to:** dialog, controller, new presentation module
- No `useState`. Compare-then-write setters. Narrow signal reads in leaf effects. Identity-stable effect deps. No render-body signal writes.

### Native `disabled` + explanatory `title` (D-04)
**Source:** `PhysicsPaintPlayScriptCards.tsx` L419-424, `PhysicsPaintScriptsPanel.tsx` L487+
**Apply to:** Paint button
```tsx
title={props.disabled ? props.disabledReason : undefined}
```
Do NOT use `aria-disabled` (Raster leaf uses it).

### Cancel-first confirmation (D-09)
**Source:** `PhysicsPaintWorkflowStrip.tsx` `PhysicsPaintRasterKeyControl` L1308-1506; CSS L2540-2610
**Apply to:** Paint button when current key has an Aquarelle script
- `createPortal(dialog, document.body)`, `role="dialog" aria-modal="true"`, Escape closes, Tab cycles, Cancel focused synchronously, Cancel first class `physics-paint-memory-confirm-cancel`, confirm `physics-paint-memory-confirm-ok destructive`.

### Studio operation capsule (D-03)
**Source:** `PhysicsPaintStudio.tsx` L1371-1374; `publishOperationResult`; `getRotoStatusCapsuleViewModel` L263-292
**Apply to:** Studio paint handler
```ts
publishOperationResult('Painted to key');
```
Precedence: `pendingOperation → savingIndicator → operationResult → feedback → ...`.

### Script purge ordering contract
**Source:** `PhysicsPaintStudio.tsx` `rasterOneKeyCore` L10919-10957, guards L10959-10974, `finishRasterPurge` L8014-8018
**Apply to:** scripted-key paint path (D-08: rasterize key + purge script, clear durable base)
- capture/flush → verify retained raster → clear engine ledger + reload → purge both script stores → clear durable base (`aquarelleDurableBaseByKeyRef`, `aquarelleRecoveredBaseKeyIdsRef`) → `finishRasterPurge`.
- Every pre-purge failure changes nothing.

### Shared transform mapping + resampling parity (D-11/D-13)
**Source:** `PhysicsPaintReferenceTransform.ts` `transformBoundsCore` L34-65 / `getReferenceBounds` L72-81; `PhysicsPaintReferenceGhost.ts` L61-87
**Apply to:** ghost + stamp
- Extract the shared `save/translate/rotate/scale/drawImage/restore` mapping; both must use prefiltered downscale + bilinear rotation.
- Clip stamp output at key bounds (D-10).

### WebP-lossless encode + payload shape (D-12)
**Source:** `webpFrameCodec.ts` `encodeCanvasAsWebp` L126-135; `rotoCanvasFrames.ts` `buildRenderedFramePayload` L167-175
**Apply to:** stamp output
```ts
{ frameIndex: 0, appFrame, bytes, width: canvas.width, height: canvas.height }
```
Never `toDataURL('image/webp')`. Straight alpha; `alpha = source alpha × overlay opacity`; transparent texels untouched; deterministic; no Paint ⇒ byte-identical key.

### Decode-once shared source, no re-downscale (D-17 carry)
**Source:** `physicPaintStore.ts` `getDecodedImage` L4203-4205 → `_compositorDecode` L1756-1787; `getReferenceSourceFrameVerdict` L4187-4191; `_resolveReferenceSourceImage` L2354-2362; `_decodeEfxAssetBytes` L864-914 (2048-px cap)
**Apply to:** stamp source image + ghost
- Asset bytes hydrated with 2048-px cap; stamp must NOT re-downscale.
- Shared LRU ImageBitmap; async returns null until decoded (version-clock bump).

### Fail-closed compare-and-set store writes
**Source:** `physicPaintStore.ts` `updateRotoPhysicalRealKeyPayload` L5956-5997; `efxPaintStore.ts` `_setPhotoReferenceDisplayProperty` L1252-1266
**Apply to:** key payload write
- Validate revision/lease; replace record map; bump revision; return `{ok:true, changed, contentRevision}` | `{ok:false, error}`.
- Display setters: fail-closed → no-op → immutable next → `_documents.set` → `_notifyChange`.

### In-flight / mutation guards
**Source:** `PhysicsPaintStudio.tsx` L10959-10974
**Apply to:** Studio paint handler
- `isPhysicalMutationLocked()`, `rotoScript.applying.peek() || rotoScript.mutationLocked.peek()`, `rotoCachedPlayback.isActive`, `!readyToApply`, stale launch frame check.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` (new, indicative) | service | transform | No existing prefiltered-downscale + bilinear-rotation source-over resampler module. Composite from `PhysicsPaintReferenceGhost.ts` (draw chain), `physicsPaintRotoAlphaMerge.ts` (source-over + premultiply), `rotoCanvasFrames.ts` (payload), and implement the resampler per D-11/D-12. |

(Note: `referencePaintPresentation.ts` is a role-match to `rasterKeyPresentation.ts`, not a true no-analog case.)

## Metadata

**Analog search scope:** `app/src/components/physic-paint/**` (view, roto, hooks, engine), `app/src/stores/`, `app/src/efx-paint/`, `app/src/lib/`, `app/src/types/`
**Files scanned:** ~45 candidate files across glob/grep; 30 primary analog paths verified git-tracked via `git ls-files`
**Pattern extraction date:** 2026-12-16
**Source of decisions:** `.planning/phases/66-reference-placement-paint-stamp/66-CONTEXT.md` (D-01..D-17), `SPECS/v2.2.1/image-projection-decals.md` (PROJ-01..13)
