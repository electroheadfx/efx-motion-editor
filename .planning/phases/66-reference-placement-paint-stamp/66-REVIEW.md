---
phase: 66-reference-placement-paint-stamp
reviewed: 2026-12-17T10:42:28Z
depth: deep
files_reviewed: 14
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
  - app/src/stores/physicPaintStore.test.ts
  - app/src/stores/physicPaintStore.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/frameScriptOwnership.test.ts
  - app/src/components/physic-paint/view/frameScriptOwnership.ts
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
  necessity: 0
status: issues_found
---

# Phase 66: Code Review Report

**Reviewed:** 2026-12-17T10:42:28Z
**Depth:** deep
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Deep adversarial review of the 14 Phase 66 files in the 66-07/66-08 gap-closure range (`diff_base 8bf8ed6f7543c6e21d436a54c30f0fd2a8b22211`; 13 files changed across the 66-07/66-08 commits, `physicsPaintReferenceStampContract.test.ts` unchanged in the range and still reviewed). Call chains were traced into the store (`physicPaintStore.ts`, `frameLru`, `webpFrameCodec`), the persistence coordinator (`useRotoFramePersistenceCoordinator.ts`), the live-pixel transactions and finalization queue (`rotoLivePixelCacheTransactions.ts`, `finalizationQueue.ts`), the aquarelle canvas layer (`AquarelleCanvasLayer.tsx`), the reference controller (`useRotoReferenceController.ts`), and the decode consumers (`previewRenderer.ts`, `exportRenderer.ts`, `projectStore.ts`).

The prior review's four findings verify into the source: CR-01 (render-body decode loop) is fixed by the terminal `_compositorDecodeFailed` latch (`physicPaintStore.ts:644,1775,1791`), the pure-read `getDecodedImageStatus` (`:4227-4232`), the gated probe effect (`PhysicsPaintStudio.tsx:13056-13067`), and the distinct failed reason (`referencePaintPresentation.ts:37,58`); CR-02 (success arm never reloads) is fixed by the sheet reset (`PhysicsPaintStudio.tsx:11233`), the displayed/merge-base reload (`:11239-11246`), and the version bump, mirroring the Apply (`:2468-2481`) and lift (`:9099-9113`) precedents; WR-01 (serial counter + frame-only ownership) is fixed by the survivor check (`aquarelleRecordState.ts:2962-2966`) and the key-aware `hasAquarelleScriptForKey`/`resolveFrameScriptOwner` (`aquarelleRecordState.ts:3572-3583`, `frameScriptOwnership.ts:34-48`); WR-02 (unscripted post-encode ownership) is fixed by the post-encode re-check in both directions (`PhysicsPaintStudio.tsx:11152-11156`), with the subsumed pre-purge guard removed. The white-matte transmittance encoding (`keyPixelsToTransmittance`), the straight-alpha source-over compose, the removal of the scripted-key confirmation modal (hooks all precede the early return; Cmd/Ctrl+Enter gated on `!paintDisabled`), the probe's loop termination (guarded probe write, terminal latch, `physicPaintVersion` dep), the key-scoped purge (backwards splice, foreign-anchor skip), and the test pins (3/2/4 ownership predicate split, availability pins, memo deps) were checked against HEAD and are correct.

Two warnings remain. The terminal decode-failure latch has no recovery path for re-registered same bytes and is global to every `_compositorDecode` consumer, including the export readiness gate that stalls 30 s and then exports the frame blank. The capture flush-gate reorder opens the gate against the document's active track while the capture is keyed to the session track, so the documented session/active-track divergence still hits the 6000 ms quiescence stall the fix claims to eliminate. Two info items: the "narrow leaf subscription, never the Studio root" comment/test claim is inaccurate (the Studio root is already subscribed to `physicPaintVersion` and reads the probe in its body), and several key-context script gates still call frame-only `hasAquarelleScriptForFrame` while the canonical ownership predicate is key-aware.

No `<structural_findings>` or `<external_reviewer_evidence>` payload was provided. The necessity rubric was read; no necessity findings (the prior impossible-state guard was removed as planned). Ruled out as non-findings: the transmittance math (`t = c·a + 255·(1−a)`, opaque alpha 255), the stamp tests' expected pixels, the success reload ordering (upsert → durable-base delete → `applyFrameModuleState` → sheet reset → reload → bump) and the loader message being overwritten by `setApplyMessage('')`, the dialog keyboard handler's `preventDefault`/`stopPropagation` and `paintDisabled` gate, the probe effect's termination on failure, the purge serial-counter bump after survivors, and test reliability (all source-count and order pins match HEAD).

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied.

## Warnings

### WR-01: Terminal decode-failure latch cannot recover for re-registered same bytes and poisons every `_compositorDecode` consumer

**File:** `app/src/stores/physicPaintStore.ts:762-770` (early return `:764`, previous-token delete `:767`; latch declaration `:644`; terminal check `:1775`; latch add `:1791`; status `:4227-4232`; reset guard `:4792`; reset clear `:4831`; test describe `app/src/stores/physicPaintStore.test.ts:3461-3530`; consumers `app/src/lib/previewRenderer.ts:279,740`; `app/src/lib/exportRenderer.ts:535,557-568,578-589`; sole reset caller `app/src/stores/projectStore.ts:1241`)

**Issue:** `_compositorDecodeFailed` is a terminal per-token latch, but `registerReferenceSourceImage` only clears the *previous* bytes' token:

```ts
const existing = _referenceSourceImages.get(sourceRef);
if (existing && buildFrameBytesToken(existing) === buildFrameBytesToken(bytes)) return;
if (existing) _compositorDecodeFailed.delete(buildFrameBytesToken(existing));
```

A same-bytes re-registration (re-import or re-hydrate of the same source bytes, or a new `sourceRef` whose bytes share the token) hits the early return at `:764` and never deletes the incoming token's latch; the `if (existing)` delete at `:767` only fires when the bytes differ. The only production clear of the Set is `_compositorDecodeFailed.clear()` inside `physicPaintStore.reset` (`:4831`), reached only from `projectStore.ts:1241` (project reset/close). So one transient decode failure — a Tauri `decodeWebpFrame` invoke rejection, a `createImageBitmap` rejection under memory pressure — is permanent for the session. Because the latch is keyed by content token and not by surface, it poisons every `_compositorDecode` consumer for those bytes:

- `previewRenderer.isPhysicPaintFrameResolved` (`previewRenderer.ts:279`) and `getPhysicPaintImageSource` (`:740`) return null forever, so the key never draws a preview;
- `exportRenderer`'s readiness gate (`exportRenderer.ts:535` `awaitPhysicPaintDecodes()`, `:578-589` re-checks): the failed token never resolves, the gate waits out the 30 s timeout (`:557-568`) and proceeds with the frame blank;
- the Photo Reference dialog's Paint availability shows "Reference image could not be decoded" (`referencePaintPresentation.ts:37,58`) with no recovery path other than closing the project — even after the user re-selects/re-imports the same source, which is the action the message invites. Re-selection runs `handleConfirmReferencePicker` → `hydrateReferenceSourceImagesFromLibrary` (`PhysicsPaintStudio.tsx:12732`, `efxPaintStore.ts:2258`) → `registerReferenceSourceImage` with the same bytes token → early return, latch intact.

The 66-07 test describe (`physicPaintStore.test.ts:3461-3530`) pins new-bytes clearing the previous token (`:3515-3529`), terminal latch (`:3477-3499`), and `reset()` clearing (`:3501-3513`), but not same-bytes recovery — the gap is uncovered.

**Fix:** Clear the incoming token's latch on every registration (bounded: a real failure re-latches on the next attempt, and the guarded probe write prevents a render loop) and bump the version so the reactive probe re-probes:

```ts
export function registerReferenceSourceImage(sourceRef: string, bytes: Uint8Array): void {
  const token = buildFrameBytesToken(bytes);
  const existing = _referenceSourceImages.get(sourceRef);
  const existingToken = existing ? buildFrameBytesToken(existing) : null;
  if (existingToken === token) {
    if (_compositorDecodeFailed.delete(token)) physicPaintVersion.value++;
    return;
  }
  if (existingToken !== null) _compositorDecodeFailed.delete(existingToken);
  _compositorDecodeFailed.delete(token);
  _referenceSourceImages.set(sourceRef, bytes);
  physicPaintVersion.value++;
}
```

If a failure should not be retried on every passive hydration, scope the latch to the registration generation (clear only for refs explicitly re-confirmed by the picker) or expose an explicit retry that evicts the token.

### WR-02: Capture flush gate opens against the active track, not the capture's session track — residual 6 s stall on session/active track divergence

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:10890-10911` (`flushLivePixels(appFrame)` `:10908`; comment claim `:10903-10907`), `:10665-10678` (capture `targetTrackId`), `:8719` (lift precedent passing explicit track); `app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts:844-856` (`trackId ?? getActiveTrackId`, `:850`), `:941-943` (`flushLivePixels(appFrame?: number, trackId?: string)`); `app/src/components/physic-paint/roto/rotoLivePixelCacheTransactions.ts:241-259` (`pending.get(key)` miss `:249-250`, `release()` in `finally` `:258`); `app/src/components/physic-paint/pilot/finalizationQueue.ts:115-138` (`waitForGate`), `:145-157` (`beginFlush`); `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:1181-1190` (`flushCapture` invoked without a track; keyed on `lastPlayFrameRef.current`)

**Issue:** The 66-07 reorder calls `flushLivePixels(appFrame)` before awaiting the capture runs so `beginFlush()` opens the flush gate (`PhysicsPaintStudio.tsx:10899-10910`). But `flushLivePixels(appFrame)` passes no `trackId`, so `resolveFrameIdentityInput` resolves `trackId ?? getActiveTrackId(layerId)` (`useRotoFramePersistenceCoordinator.ts:850`) — the document's *active* track — while the capture enqueued by `flushCapture` (`AquarelleCanvasLayer.tsx:1190`, called with no `captureTrackId`) is keyed by `targetTrackId = explicitTrackId ?? sessionTrackId ?? documentTrackId` (`PhysicsPaintStudio.tsx:10665-10670`). The divergence is a documented reachable state: the capture path logs it as `session-track-mismatch` (`:10671-10678`) and the coordinator comment calls it "the session-vs-active divergence the capture path logs" (`:847-849`). When `aquarelleSessionTrackIdRef.current` differs from `studioActiveTrackId()` (a track switch the session never followed), flush resolves a different `keyId` than the capture enqueued: `flush(identity)` hits `pending.get(key) === undefined` and returns synchronously (`rotoLivePixelCacheTransactions.ts:249-250`), releasing the gate in `finally` (`:258`) before the queued turn wakes; the turn's `waitForGate` then sees `flushDepth === 0` (`finalizationQueue.ts:117`) and waits out the full 6000 ms quiescence window (`:132`). That is the exact pre-flush stall the comment at `PhysicsPaintStudio.tsx:10903-10907` claims is eliminated. A secondary mismatch is possible because the capture key uses `lastPlayFrameRef.current` (updated only in the rAF tick, `AquarelleCanvasLayer.tsx:1185,1390-1396`) while the flush uses the caller's `appFrame` (`launch.startFrame ?? -1` at `:11040`, `currentFrame` at `:4712`); if they differ the same miss path runs. This is not a regression versus the old unconditionally-stalling order, but the fix is incomplete for a documented reachable case and the comment overstates it.

**Fix:** Pass the capture's track identity to the flush — `flushLivePixels` already accepts it (`useRotoFramePersistenceCoordinator.ts:941`; lift precedent `PhysicsPaintStudio.tsx:8719`):

```ts
// PhysicsPaintStudio.tsx — flushAquarellePixels
const captureTrackId = aquarelleSessionTrackIdRef.current ?? studioActiveTrackId();
await rotoPersistenceRef.current.flushLivePixels(appFrame, captureTrackId);
```

Prefer having `flushCapture` record the `(playFrame, trackId)` pair it actually enqueued and flushing with that exact identity, which also closes the frame-lag mismatch.

## Info

### IN-01: "Narrow leaf subscription, never the Studio root" comment and test title are inaccurate

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:13056-13067` (comment `:13064-13066`), `:13070-13071` (probe read in root body), `:11806` (root already reads `physicPaintVersion.value`); test pin `app/src/components/physic-paint/PhysicsPaintStudio.test.ts:3203-3220`

**Issue:** The effect comment says the `physicPaintVersion.value` dep is a "narrow leaf subscription, never the Studio root" and the test at `PhysicsPaintStudio.test.ts:3203` is titled "gates decode readiness behind a narrow leaf effect and never probes `getDecodedImage` in the render body". Both claims are only half true: the component is the Studio root, it already reads `physicPaintVersion.value` in its render body at `:11806` (so every decode settle/fail bump re-renders the root regardless), and `referencePaintDecodeProbe.value` is read in the root render body at `:13070-13071` (so the probe write also re-renders the root). The effect *is* gated (`referencePaintDecodeGate`), the probe write is guarded, and the latch terminates retries, so this is not a functional bug — but the comments and test title encode a false invariant and would mislead a future reviewer into believing the root is insulated from the version clock.

**Fix:** Correct the comment and test title to state what is actually true ("gated decode effect; probe published through a guarded signal; failure latched terminally by the store"), or move the probe subscription into a memoized child component that renders the dialog's paint reason so the leaf claim becomes real and the root avoids the probe-triggered re-render.

### IN-02: Frame-only `hasAquarelleScriptForFrame` remains at key-context gates alongside the key-aware ownership predicate

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:2074`, `:2136`, `:4029`, `:4973`, `:8470`, `:10503`, `:11312` (`resolveFrameScriptOwner` used at `:2087,2612,10933,11056,11076,11152`)

**Issue:** 66-08 made ownership key-aware through `resolveFrameScriptOwner(frame, cell)` / `hasAquarelleScriptForKey` and explicitly left `hasAquarelleScriptForFrame` unchanged (66-08 SUMMARY). Several gates that already hold a key or contract context still call the frame-only predicate: `watercolorMoveAvailable` (`:2074`, has `cell.appFrame` and `resolveStudioScriptCell`), the rail `rasterRailTarget.hasScript` (`:2136`, iterates `entry.keyId` at `:11312` too), `hasRecordedStrokes` (`:4029`, closes over a record with `appFrame`), the reveal-tail `ownsRecordedStrokes` (`:4973`), the lift `resolveScriptBase` lookup (`:8470`, has `record.appFrame`), and the durable-base `script-already-present` guard (`:10503`, `target.keyId` in scope). On the multi-key same-frame anchor legacy state (two keys anchored on one frame — the case the 66-08 tests construct at `frameScriptOwnership.test.ts:126-132`), these frame-only checks report a script for the wrong key, disagreeing with the handler's key-aware pre/post checks. The state is pruned on restore/remap (`aquarelleRecordState.ts:3347-3352`), so reachability is limited to runtime-created multi-key anchors, which is why this is Info rather than a warning.

**Fix:** Route the key-context gates through `resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame))` (or pass `keyId` to `hasAquarelleScriptForKey` where the key is already in hand — `:11312` `entry.keyId`, `:10503` `target.keyId`, `:8470` the record's key) so every gate agrees with the canonical key-bound predicate.

---

_Reviewed: 2026-12-17T10:42:28Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
