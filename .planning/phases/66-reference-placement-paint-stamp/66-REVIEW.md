---
phase: 66-reference-placement-paint-stamp
reviewed: 2026-12-16T17:04:52Z
depth: deep
files_reviewed: 15
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts
  - app/src/components/physic-paint/view/rasterKeyPresentation.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
findings:
  critical: 5
  warning: 2
  info: 3
  total: 10
  necessity: 1
status: issues_found
---

# Phase 66: Code Review Report

**Reviewed:** 2026-12-16T17:04:52Z
**Depth:** deep
**Files Reviewed:** 15
**Status:** issues_found

## Summary

Deep adversarial review of the 15 Phase 66 source/test files since `diff_base bb96894e2`: the shared placement/placement-refactor (`PhysicsPaintReferenceTransform.ts`), the pure stamp module (`physicsPaintReferenceStamp.ts`), the ghost draw rewire (`PhysicsPaintReferenceGhost.ts`), the Paint availability matrix (`referencePaintPresentation.ts`, `rasterKeyPresentation.ts`), the Photo Reference dialog Paint/confirmation flow (`PhysicsPaintPhotoReferenceDialog.tsx`), the Studio Paint handler and availability/memo wiring (`PhysicsPaintStudio.tsx:11015-11154, 12912-12987`), CSS, and the unit/contract tests.

The pure layers are clean: `resolveReferenceDrawPlacement` reproduces the previous bounds math exactly, `composeStampPixels`/`selectReferencePrefilterSize` math and straight-alpha compositing verify out, the dialog's confirmation latch is target-scoped and focus-trapped, and the source-pin tests assert what they claim. The runtime integration in `PhysicsPaintStudio.tsx` does not hold up: the Paint handler races the aquarelle live-pixel pipeline on four independent axes, destroys script state before its remaining failure points, and never refreshes the display/merge base after a successful write.

- **CR-01** — scripted Paint aborts after any flush commit because `stillValid()` compares launch-context *object identity*; `publishCurrentDocument` spreads a fresh launch object on every committed capture.
- **CR-02** — `stillValid()` never checks the active track/session, so a track switch during the awaits purges the incoming track's frame script and commits the stamp into the outgoing track's key.
- **CR-03** — after the script purge and durable-base deletes, four failure arms still report "nothing changed", skip snapshot persistence and owner refresh, and leave the in-memory/disk script state diverged.
- **CR-04** — success never reloads `cachedRotoReferenceUrl` or `cachedRotoRepaintBaseFrame`; the canvas keeps the pre-stamp image and the next stroke merges over a stale base (the Apply/lift flows explicitly carry the generation-aware reload for this exact reason).
- **CR-05** — the stamp is composed from key bytes read *before* `flushAquarellePixels`; the scripted branch then writes pre-flush + stamp over the just-flushed pixels, and the non-scripted branch never flushes, racing pending live-pixel commits (dropped on revision mismatch).

Warnings cover decode readiness missing from the availability matrix (WR-01) and the catch-all overwriting the specific flush-refusal message while claiming "nothing changed" after partial commits (WR-02). Info: stale error capsule state after success (IN-01), one necessity finding (`launch === null` impossible-state guard, IN-02), and the confirmation dialog ignoring availability changes while open (IN-03). No `<structural_findings>` or `<external_reviewer_evidence>` payload was provided; the necessity rubric was read. Ruled out as non-findings: opacity clamp divergence (store clamps `setPhotoReferenceOpacity`), ghost/stamp zoom equivalence (`keyWidth / projectCanvasWidth` vs `paperTextureScale`), negative-scale draw equivalence, preact signal subscription for `referencePaintScripted` (render subscribes to `aquarelleStrokesRevision`), and the `upsertCachedFrame` argument order.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied.

## Critical Issues

### CR-01: Scripted Paint always aborts after a flush commit — `stillValid()` compares launch-context object identity

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11029, 11094-11103` (also `useRotoFramePersistenceCoordinator.ts:508-512, 637`; `PhysicsPaintStudio.tsx:1056-1059`)
**Issue:** The handler captures `const launch = launchContextRef.current;` at 11029. In the scripted branch it awaits `flushAquarellePixels(frame)` (11099) and then evaluates `stillValid()` (11094-11098), whose first check is `if (launchContextRef.current !== launch) return false;`.
`flushAquarellePixels` (10890-10906) invokes `aquarelleFlushCaptureRef.current?.()` (captures the live sheet via `handleAquarelleCaptureFrame` → `captureLivePixels` → `upsertCachedFrame`), awaits in-flight captures, and awaits `flushLivePixels(frame)`. Every committed capture/transaction goes through `upsertCachedFrame`, which on `route.ok` calls `publishCurrentDocument(layerId, launchId)` (coordinator 637). `publishCurrentDocument` calls `inputRef.current.setLaunchContext((current) => current && current.layerId === layerId && current.operationId === launchId ? { ...current, startFrame: document.cursorAppFrame } : current)` (508-512) — a **new object** every time. Studio's `setLaunchContext` writes `launchContextRef.current = next` inside the state updater (1057-1059), and Preact's `useReducer` dispatch invokes functional updaters synchronously (`app/node_modules/preact/hooks/dist/hooks.mjs`: dispatch does `var t=(f.__N||f.__)[0], r=f.t(t,n)` before `setState`), so the ref changes synchronously during the flush.
Result: whenever the flush commits any pending capture/transaction for this launch — the normal case when wet strokes are still settling, or any in-flight capture of any frame is awaited — `stillValid()` returns false and the handler reports "The current key changed — nothing changed." (11100-11102). Scripted Paint can never complete in that case. Any other launch-object refresh (e.g. `scheduleRotoStartFramePropagation`'s spread at 1163) invalidates it the same way.
**Fix:** Compare semantic edit-target fields, not object identity (and include the track checks from CR-02):
```ts
const stillValid = () => {
  const liveLaunch = launchContextRef.current;
  if (!liveLaunch) return false;
  if (liveLaunch.layerId !== layerId || liveLaunch.operationId !== launch.operationId) return false;
  if ((liveLaunch.startFrame ?? -1) !== frame) return false;
  if (studioActiveTrackId() !== trackId) return false;
  const sessionTrack = aquarelleSessionTrackIdRef.current;
  if (sessionTrack !== null && sessionTrack !== trackId) return false;
  const activeCell = physicPaintStore.getRotoPhysicalProjection(layerId, trackId)?.cells[frame];
  return activeCell !== undefined && activeCell.kind === 'real' && activeCell.keyId === keyId;
};
```

### CR-02: Track switch is not guarded — scripted Paint purges the incoming track's script and commits the stamp into the outgoing track's key

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11094-11098, 11108-11141` (compare `stillOnEditTarget` `:8634-8642`; track-switch effect `:6250-6375`; `aquarelleRecordState.ts:2927-2948`; `useRotoFramePersistenceCoordinator.ts:541-543, 590`)
**Issue:** `stillValid()` checks only launch-object identity (see CR-01) and the captured `trackId`'s projection cell (`getRotoPhysicalProjection(layerId, trackId)?.cells[frame]`, 11096-11097). It never re-checks `studioActiveTrackId()` or `aquarelleSessionTrackIdRef.current` — unlike the lift flow's `stillOnEditTarget` (8634-8642), whose comment states the document is the routing authority and the session pin lags a switch by one effect, so BOTH must agree.
The track-switch effect (6250-6375) does **not** replace `launchContext` (layerId/operationId/startFrame unchanged): it calls `resetAquarelleRecordState()` (6333), binds the incoming snapshot and asynchronously `studioScriptSnapshot.restore()` into the module-global session timeline (6341-6357), writes `aquarelleSessionTrackIdRef.current = trackId` (6365), and clears/reloads the preview (6367-6374).
During Paint's awaits (`decodeWebpFrame`/`encodeWebpFrame` 11071/11085, `flushAquarellePixels` 11099) a track switch therefore leaves `stillValid()` true. The handler then:
- clears the live sheet and reloads the preview for the NEW track's frame (11108-11115);
- calls `purgeAquarelleFrameScript(frame)` (11117), which is frame-keyed only — iterates the module-global `payloadTimeline`, matches `event.playFrame === frame`, no track/key filter (`aquarelleRecordState.ts:2927-2948`) — so it deletes the **incoming** track's restored script for the same frame;
- deletes durable bases for the outgoing `keyId` (11121-11122);
- reads the revision, passes CAS, and commits at 11141 with the captured `trackId`; the coordinator honors `expectedTrackId` (`trackId`, 541-543) and routes the write with that track (`updateOrdinaryKey` → `updateRotoPhysicalRealKeyPayload(updateLayerId, trackId, ...)` at 590), stamping the outgoing track's key while the user is on the new track.
Damage: silent script loss on the incoming track (and its live sheet cleared), plus a stamp written into an invisible track's key.
**Fix:** Re-check the live edit target after every await and before the purge, mirroring `stillOnEditTarget`:
```ts
const stillOnTrack = () => {
  if (studioActiveTrackId() !== trackId) return false;
  const sessionTrack = aquarelleSessionTrackIdRef.current;
  return sessionTrack === null || sessionTrack === trackId;
};
...
await flushAquarellePixels(frame);
if (!stillValid() || !stillOnTrack()) {
  reportNothingChanged('The current key changed — nothing changed.');
  return;
}
```
Apply the same check after the preview reload and immediately before `purgeAquarelleFrameScript(frame)` / the commit. Additionally scope the purge helper to the captured track/key (or snapshot-restore it on abort) so a race can never delete another track's script.

### CR-03: Post-purge failure arms claim "nothing changed" after irreversibly purging the script and deleting durable bases

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11117-11151` (precedent `purgeMemoryScriptFrame` `:7995-8001`)
**Issue:** After `purgeAquarelleFrameScript(frame)` (11117) and the durable-base deletes (11121-11122), four failure arms remain:
1. `postPurgeContentRevision === null` (11123-11127);
2. CAS mismatch on cell/keyId/revision (11130-11140);
3. `upsertCachedFrame` returns false (11141-11145) — e.g. route refusal, lost lease, `_validateRotoPhysicalLayerPublication` refusal, key mismatch;
4. any exception in the try block (catch 11149-11151).
All four call `reportNothingChanged('... nothing changed.')` and return. But at that point the in-memory session script is already gone (`purgeAquarelleFrameScript` spliced the events and bumped `aquarelleStrokesRevision`), the durable bases for `keyId` are deleted (11121-11122), `applyFrameModuleState(frame)` (11146) has not run so the frame's script-owner UI is stale, and `studioScriptSnapshot.persistAfterPurge()` (11147) is skipped so the durable snapshot still holds the script (session/disk divergence on reopen). The user is explicitly told nothing changed. Compare `purgeMemoryScriptFrame` (7995-8001), which calls `applyFrameModuleState` and `persistAfterPurge` immediately on purge.
Also, the preview clear/reload at 11108-11116 already cleared the live sheet and reloaded the preview before the purge's zero-removal check (11117), so even that branch's "nothing changed" is not literally true.
**Fix:** Make the purge the last fallible step, or persist/republish immediately and report truthfully. Preferred ordering:
```ts
// 1) flush + stillValid/stillOnTrack + preview reload (already before purge)
// 2) revalidate cell/keyId/revision, commit via upsertCachedFrame
// 3) only after the commit succeeds: purge, delete durable bases,
//    applyFrameModuleState(frame), persistAfterPurge
```
If the current order is kept:
```ts
if (purgeAquarelleFrameScript(frame) === 0) {
  reportNothingChanged("The key's script changed — nothing changed.");
  return;
}
applyFrameModuleState(frame);
void studioScriptSnapshot.persistAfterPurge();
aquarelleDurableBaseByKeyRef.current.delete(keyId);
aquarelleRecoveredBaseKeyIdsRef.current.delete(keyId);
...
if (!committed) {
  reportNothingChanged('The script was cleared but the key could not be painted.');
  return;
}
```
(If the order is kept, delete the durable bases only on success and never use "nothing changed" copy once the purge has run.)

### CR-04: Successful Paint never refreshes the displayed key base or the repaint merge base

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11146-11148` (compare Apply `:2464-2481`, lift `:9099-9113`, `reconcileCurrentFrame` `:3416-3468`; `useRotoReferenceController.ts:300-341, 371-375`; `useRotoPhysicalEditCoordinator.ts:1478, 1555`; `physicPaintStore.ts:199-212, 5956-6015`)
**Issue:** On success the handler only calls `applyFrameModuleState(frame)`, `void studioScriptSnapshot.persistAfterPurge()`, and `publishOperationResult('Painted to key')` (11146-11148).
The displayed key base is `cachedRotoReferenceUrl`, rendered by `AquarelleCachedBaseLayer` through `canvasStack` (memo deps at 11695, prop at 11763). It is changed only by `applyReferenceUrl` inside `loadCachedRotoReferenceFrame` (`useRotoReferenceController.ts:300-341`) or explicit `setCachedRotoReferenceUrl` setters (snapshot restore 3263/3335, port 3411, `showCachedReference` 4316; clears on nav/switch). Nothing reloads it when `rotoPhysicalRevision`/`physicPaintVersion` bump: the 1934-1947 reseed only updates `latestRotoFramesRef`, and `updateRotoPhysicalRealKeyPayload` only bumps `rotoPhysicalRevision` and `bumpTrackRevision` (which bumps `physicPaintVersion`, 199-212) with no preview URL update.
`reconcileCurrentFrame` (3416-3468) — whose own comment (3456-3460) says it is also what refreshes `cachedRotoRepaintBaseFrame`, the next stroke's live-pixel capture merge base — is invoked only from `useRotoPhysicalEditCoordinator` on `executePhysicalEdit` accept/rollback (1478, 1555), not from Paint's ordinary-key `upsertCachedFrame` route.
The scripted branch reloads the preview at 11108-11115 *before* the stamp is committed and never after. So after a successful Paint the canvas keeps showing the pre-stamp key while the cache stores the stamped key; the next live stroke merges over the stale `cachedRotoRepaintBaseFrame` (which lacks the stamp), so the produced/committed frame overwrites the stamp — it disappears visually and then from the cache. Apply (2464-2481: "aquarelle-apply-invisible: a cache-only publish never reaches the display ... Force the same content-token reconcile") and lift (9099-9113) both run the generation-aware reload + `physicPaintVersion.value++` after their cache write for this exact reason.
**Fix:** After the commit succeeds and the owner is refreshed, mirror Apply:
```ts
applyFrameModuleState(frame);
if (scripted) void studioScriptSnapshot.persistAfterPurge();
if (frame === (launchContextRef.current?.startFrame ?? -1)) {
  const generation = Math.max(
    rotoPreviewBaseContentToken(),
    previewBasePort.getAppliedPreviewBaseContentToken() ?? 0,
  );
  loadCachedRotoReferenceFrame(frame, previewBasePort, undefined, true, generation, bytes);
  physicPaintVersion.value++;
}
publishOperationResult('Painted to key');
```
Pass the committed `bytes` as `explicitBytes` (as lift does at 9110) so the exact stamped pixels are displayed and become the merge base.

### CR-05: Paint composes from a pre-flush key snapshot — scripted branch overwrites flushed pixels; non-scripted branch drops pending live pixels

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11053-11087, 11099, 11123-11141` (compare `rasterOneKeyCore` `:10923-10960`; `useRotoFramePersistenceCoordinator.ts:719, 554-570, 818-840, 941-977`; recording gate `PhysicsPaintStudio.tsx:9472-9479`; `aquarelleRecordState.ts:3037-3046`; `physicPaintStudioSelectors.ts:14-22`)
**Issue:** The handler reads `renderSource`/`keyBytes` (11053-11063) and `canonicalContentRevision` (11064-11068), then decodes, composes and encodes the stamp (11071-11085) **before any flush**.
- Scripted branch: `await flushAquarellePixels(frame)` (11099) forces the live-sheet capture (`aquarelleFlushCaptureRef.current?.()` → `captureLivePixels`) and drains in-flight captures/`flushLivePixels(frame)`. A pending capture/transaction composes the live strokes over the pre-capture base and commits through `upsertCachedFrame` (coordinator 818-840), replacing the key's `record.payload` bytes with the stroked image and bumping the content revision. The handler then reads `postPurgeContentRevision` (11123) and sets `expectedContentRevision` to it (11128) — explicitly accepting the post-flush revision — while `payload.bytes` were built from the pre-flush `keyBytes`. The commit at 11141 passes CAS and writes pre-flush raster + stamp over the just-flushed pixels, silently losing the strokes. (Today CR-01 aborts first whenever the flush commits because `publishCurrentDocument` creates a new launch object; fixing CR-01 without this reorder turns it into silent pixel loss.)
- Non-scripted branch never flushes. Pending live captures exist for scriptless keys too: script recording is a toggle (`recordsScript = scriptRecordingOn && (stroke.tool !== 'lift' || liftIsScriptOwned)` at 9472-9479; `recordAquarelleStrokeWhenEnabled` is a no-op when off, `aquarelleRecordState.ts:3037-3046`), non-script-owned lift strokes still paint pixels, and `readyToApply` (5802-5813, `physicsPaintStudioSelectors.ts:14-22`) does not gate pending captures. An in-flight/pending capture transaction records `contentRevision` at capture entry (coordinator 719) and passes it as `expectedContentRevision` on commit (718-840). If Paint's upsert lands first, the capture's preflight (`document.revision !== contentRevision`, 554-570) rejects and the live pixels are silently dropped; if the capture lands between Paint's CAS check (11130-11140) and Paint's upsert preflight, Paint's own upsert fails with "Painting the key failed". Paint also stamps over a raster that is about to change.
`rasterOneKeyCore` (10923-10960) deliberately flushes first, before reading any pixel/revision state, and then never writes pixels itself.
**Fix:** Flush before snapshotting the key raster for both branches:
```ts
// after resolving layerId/frame/trackId and the initial key guard
if (scripted) {
  // (confirmation was already handled by the dialog)
}
await flushAquarellePixels(frame);
if (!stillValid() || !stillOnTrack()) {
  reportNothingChanged('The current key changed — nothing changed.');
  return;
}
// NOW read renderSource / keyBytes and canonicalContentRevision, decode, compose, encode
const renderSource = physicPaintStore.getRotoPhysicalRenderSource(layerId, trackId, frame);
...
```
Place the scripted-only purge/durable-base-delete/preview-reload steps after the stamp work as appropriate, but the flush must precede the `getRotoPhysicalRenderSource` / `getRotoPhysicalContentRevision` reads. For scriptless keys, if flushing is intentionally skipped, gate on `hasPendingLivePixels` and await/abort instead of racing. Land CR-01 and CR-02 with this reorder.

## Warnings

### WR-01: Availability matrix ignores reference-image decode readiness — first Paint click fails on an enabled button

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11047-11052, 12921-12923, 12940-12950` (also `physicPaintStore.ts:4203-4205, 1756-1786`)
**Issue:** `referencePaintSourceMissing` only checks `physicPaintStore.getReferenceSourceFrameVerdict(layerId, currentFrame) === null` (12922-12923); it does not consider whether the source bytes are decoded. The handler resolves `physicPaintStore.getDecodedImage(verdict.bytes)` (11048), which calls `_compositorDecode` and returns `null` synchronously on an LRU miss while starting the async decode (`physicPaintStore.ts:4203-4205, 1756-1786`; the decode completion bumps `physicPaintVersion` at 1782). The matrix therefore reports Paint enabled with no title reason while the first click after importing/selecting a source (or after LRU eviction) fails with error status "The reference image is not ready — nothing changed." (11049-11051).
**Fix:** Add decode readiness to `ReferencePaintAvailabilityInput` / `resolveReferencePaintPresentation` (e.g. `referenceDecoded: boolean`, computed from the same decoded-image lookup, returning `disabledWith('Reference image is still decoding')`), and/or await a decode promise in the handler (e.g. `getDecodedImageAsync(bytes)` sharing `_compositorDecodePromises`) before continuing instead of failing on the first click.

### WR-02: Catch-all overwrites the specific flush-refusal message and claims "nothing changed" after partial commits

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:10890-10906, 11149-11151` (also `useRotoFramePersistenceCoordinator.ts:941-977`)
**Issue:** `flushAquarellePixels` sets `AQUARELLE_FLUSH_SETTLING_MESSAGE` on all three error fields and throws when the script-edit settle wait times out (10891-10896). `flushLivePixels` can throw after cache commits have already landed and after its delivery retry (coordinator 941-977). The Paint handler's `catch { reportNothingChanged('Painting the key failed — nothing changed.'); }` (11149-11151) overwrites the specific message and claims nothing changed. Two wrong outcomes: (a) the actionable "The paint is still re-baking — the flush was refused. Try again in a moment, or Re-render the key if it looks stale." message is lost; (b) when the throw follows a cache commit/delivery error, "nothing changed" is false — the key's pixels changed.
**Fix:** Preserve the thrown message and stop claiming nothing changed after a flush phase:
```ts
} catch (error) {
  const message = error instanceof Error && error.message.length > 0
    ? error.message
    : 'Painting the key failed.';
  reportNothingChanged(message);
}
```
and use phase-specific copy when the failure came from `flushAquarellePixels` (e.g. "Painting was interrupted while saving the last strokes — check the key before retrying.").

## Info

### IN-01: Success path leaves prior error capsule state (`applyStatus: 'error'`, `applyMessage`, `lastError`) untouched

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11146-11148, 13346` (precedent lift `:9114-9116`)
**Issue:** `reportNothingChanged` writes `setLastError`, `setApplyMessage`, and `setApplyStatus('error')` (11024-11028). On success the handler only calls `publishOperationResult('Painted to key')` (11148) and never clears those fields. The status capsule renders `statusMessage: ... (applyStatus !== 'success' ? applyMessage : null), statusIsError: applyStatus === 'error'` (13346), so a failed Paint followed by a successful one keeps the old error text flagged as error beside the new operation result. The lift success path resets `setApplyStatus('idle'); setLastError(null)` (9114-9116).
**Fix:** Reset the capsule on success: `setLastError(null); setApplyMessage(''); setApplyStatus('idle');` before `publishOperationResult('Painted to key')`.

### IN-02: Impossible-state guard — `if (launch === null) return;` in the dialog-triggered Paint handler

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11029-11030` (dialog `:173`; Studio `:1056-1059, 12916, 12982`)
**Category:** necessity
**Issue:** The guarded state cannot occur in this stack: the handler is reachable only through the Photo Reference dialog's `onPaint` (Studio 12982; `referencePaintImplRef` is assigned only at 11016-11017 and invoked only at 12982), the dialog returns `null` unless `open && layerId` (`PhysicsPaintPhotoReferenceDialog.tsx:173`), and `layerId` is `launchContext?.layerId ?? null` (Studio 12916). `launchContextRef.current` is written synchronously inside the state updater (`setLaunchContext` 1056-1059) and Preact's `useReducer` dispatch runs functional updaters synchronously (`app/node_modules/preact/hooks/dist/hooks.mjs`), so no dialog-rendered Paint button (click or Cmd/Ctrl+Enter) can exist while the ref is null. The check has no `await` before it and returns silently. Info per the necessity rubric because the invariant rests on Preact dispatch semantics rather than a type-level guarantee.
**Fix:** Remove the branch (or keep an invariant comment), or convert it to a dev assertion; the real stale-state cases are already covered by the call-time guards (`liveCell`, `referenceTrack`, `renderSource`).

### IN-03: Scripted-key confirmation ignores availability changes while open

**File:** `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx:89-92, 121-126, 187-190, 262-269` (handler guards `PhysicsPaintStudio.tsx:11018-11023`)
**Issue:** `confirmationOpen` derives from `confirmationOpenSignal`, `paintScripted === true`, and the target key id (89-92); the auto-close effect (121-126) resets the latch only when `!open`, `paintScripted !== true`, or the target key changes. If availability becomes disabled while the confirmation is open (playback starts, mutation lock engages, overlay opacity set to 0, reference hidden — the dialog floats with the Studio palette still interactive), the "Paint key" confirm button (262-269) is neither disabled nor re-checked: `confirmPaint` (187-190) closes the confirmation and calls `onPaint?.()`. The handler's call-time guards (11018-11023) then return silently or set an error, so the user closed the confirmation with no effect or a surprise error.
**Fix:** Include `paintDisabled` in the derived confirmation state / auto-close effect and disable the confirm button when `paintDisabled`:
```ts
if (!open || paintScripted !== true || paintDisabled
  || confirmationOpenTargetRef.current !== (paintTargetKeyId ?? null)) {
  confirmationOpenSignal.value = false;
}
```
and guard `confirmPaint` with `if (paintDisabled) return;` (compute `paintDisabled` before the effects that read it, or add the effect after it).

---

_Reviewed: 2026-12-16T17:04:52Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
