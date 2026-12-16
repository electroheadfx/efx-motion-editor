---
phase: 66-reference-placement-paint-stamp
reviewed: 2026-12-16T18:22:14Z
depth: deep
files_reviewed: 8
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
findings:
  critical: 2
  warning: 2
  info: 0
  total: 4
  necessity: 0
status: issues_found
---

# Phase 66: Code Review Report

**Reviewed:** 2026-12-16T18:22:14Z
**Depth:** deep
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Deep adversarial review of the 8 Phase 66 files in the 66-05/66-06 gap-closure range (`diff_base eeee6fc12c0a7cd440085e05fb16b214de935dfd`): key-scoped `purgeAquarelleFrameScript`, semantic re-validation of the reference Paint handler, decode-readiness in the Paint availability matrix, and `paintDisabled` gating of the scripted-key confirmation. Call chains were traced into the store (`physicPaintStore.ts`, `frameLru.ts`, `webpFrameCodec.ts`), the snapshot controller (`studioScriptSnapshotController.ts`), script ownership (`frameScriptOwnership.ts`), and the decode effects (`PhysicsPaintReferenceGhostLayer.tsx`, `PhysicsPaintReferenceTransformHandles.tsx`).

The prior review's 66-05/66-06 fixes verify into the source: `stillOnTrack`/`stillValid` semantic re-validation (CR-01), cross-track guards and key-scoped purge (CR-02), honest post-purge copy + post-commit durable-base deletes + snapshot persist (CR-03), flush-first key snapshot (CR-05), decode readiness in the resolver (WR-01), thrown-message preservation and phase-specific catch copy (WR-02), capsule reset (IN-01), non-null launch assertion (IN-02), and confirmation gating on `paintDisabled` with a behavioral test (IN-03). The pure resolver and its tests are correct.

Two critical defects remain in the reviewed files. The 66-06 availability wiring introduces a render-body decode probe in the Studio root that has no termination condition on decode failure and runs un-gated by dialog visibility (CR-01, new). The prior CR-04 — the success arm never reloads the displayed key base or the repaint merge base — is still present in the Paint success arm; the planning artifacts explicitly defer it to Phase 67 and 66-REVIEW-DISPOSITION still lists it open, so it is re-reported here as CR-02 (carry-over of prior CR-04). Warnings cover the key-scoped purge clearing the shared frame serial counter while other-key same-frame strokes survive (WR-01, new) and the unscripted handler branch missing the post-encode script-ownership re-check that the scripted branch has (WR-02, new).

No `<structural_findings>` or `<external_reviewer_evidence>` payload was provided. The necessity rubric was read; no necessity findings (the prior impossible-state guard, IN-02, was removed as planned). Ruled out as non-findings: the dialog's hook order after moving the controller above the early return (all hooks precede the `if (!open || !layerId) return null`), the confirmation reset effect's dependency list (it already closes on `paintDisabled`, script, key, and `open` changes and the derived `confirmationOpen` hides synchronously), `currentFrame` vs `launch.startFrame` divergence (both derive from `launchContext.startFrame`, Studio 1371), and the resolver precedence order (matches its documented contract and tests).

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied.

## Critical Issues

### CR-01: Render-body decode readiness probe in the Studio root spins an unbounded decode/re-render loop on decode failure and decodes un-gated

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12999-13000` (memo dep `:13045`; subscription `:11767`; store `app/src/stores/physicPaintStore.ts:1756-1787`; test pin `app/src/components/physic-paint/PhysicsPaintStudio.test.ts:3095-3101`)
**Issue:** 66-06 added a decode call to the Studio root render body:
```ts
const referencePaintReferenceDecoded = referencePaintSourceVerdict !== null
  && physicPaintStore.getDecodedImage(referencePaintSourceVerdict.bytes) !== null;
```
`getDecodedImage` → `_compositorDecode` (`physicPaintStore.ts:1756-1787`) on an LRU miss starts an async decode and returns `null`; on failure the `catch` deliberately leaves the token uncached ("so a later query retries", `:1775-1778`) and the `finally` **always** runs `physicPaintVersion.value++` (`:1779-1783`). The Studio root is already subscribed to `physicPaintVersion` through the `canvasStackPropsMemo` dep array (`PhysicsPaintStudio.tsx:11767`, evaluated in the render body). Trace of a failed decode: render calls `getDecodedImage` → miss (token was uncached; the loading entry is deleted in `finally` before the bump) → new async decode starts → rejects → `physicPaintVersion.value++` → Studio re-renders → `getDecodedImage` misses again → decode again → reject → bump → render… There is no termination condition; each failed decode schedules another full Studio-root render plus another Rust decode attempt (and a `decode.fail` counter increment). This is the render-loop/decode-storm failure class the `efx-preact-reactivity` skill (rules 7 and 8) requires to be prevented with a written termination condition and gating; the codebase's own consumers (`PhysicsPaintReferenceGhostLayer.tsx:52-57`, `PhysicsPaintReferenceTransformHandles.tsx:240-280`) deliberately call `getDecodedImage` inside narrow leaf effects with the comment "narrow leaf subscription, never the Studio root".
The probe is also un-gated: it runs for every Studio render whenever a source is registered, regardless of `referenceDialogOpen`, `visibleInStudio`, cell kind, or playing state — the availability block is computed unconditionally. `getReferenceSourceFrameVerdict` resolves every frame (source index clamped, `physicPaintStore.ts:2354-2362`), so merely scrubbing or re-rendering the Studio decodes the current frame's reference image even with the dialog closed and the reference hidden ("never decode for a surface that renders nothing"), competing with key frames for the shared 512 MB `frameLru` (any eviction re-arms a decode on the next render). The 66-06 SUMMARY claim "shared getDecodedImage cache (no per-render decode)" is inaccurate: this is a per-render probe that re-decodes on every miss (eviction included) and re-decodes forever on failure. On a permanent failure the availability matrix also has no failure input, so the button stays disabled with the false reason "Reference image is still decoding" (`referencePaintPresentation.ts:34, 55`). The source pin at `PhysicsPaintStudio.test.ts:3095-3096` codifies the anti-pattern verbatim and will need updating with the fix.
**Fix:** Take the probe out of the Studio root render body, gate it on the surface that consumes it, and make failure terminal until the source changes:
```ts
// physicPaintStore.ts — latch failed tokens so a reactive probe cannot re-arm a retry loop
const _compositorDecodeFailed = new Set<string>(); // keyed by buildFrameBytesToken(bytes)
// in _compositorDecode catch: _compositorDecodeFailed.add(token); return null;
// at the top of _compositorDecode: if (_compositorDecodeFailed.has(token)) return null;
// clear the token's entry when registerReferenceSourceImage stores different bytes
// (or expose `getDecodedImageStatus(bytes): 'ready' | 'pending' | 'failed'`)

// PhysicsPaintStudio.tsx — derive readiness in a narrow leaf effect, not in render:
// compute `referencePaintReferenceDecoded` inside an effect (or the dialog controller)
// subscribed to physicPaintVersion, only while referenceDialogOpen.value
// && referencePaintVisibleInStudio, reading getDecodedImage there (the
// PhysicsPaintReferenceTransformHandles.tsx:260-280 pattern), publish the boolean
// through a signal/state; feed it into the resolver and memo deps as today.
// Add a failed reason ('Reference image could not be decoded') to the matrix so a
// permanent failure is not labelled "still decoding".
```
Update the pins at `PhysicsPaintStudio.test.ts:3095-3101` to assert the gated/leaf placement and the failure latch, not the render-body expression.

### CR-02: Successful Paint still never refreshes the displayed key base or the repaint merge base (carry-over of prior CR-04)

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11203-11211` (commit at `:11194`; compare Apply `:2464-2481`, lift `:9099-9113`; `reconcileCurrentFrame` `:3416-3468`)
**Issue:** The success arm runs only `applyFrameModuleState(frame)`, clears the error capsule, and publishes "Painted to key":
```ts
if (scripted) {
  aquarelleDurableBaseByKeyRef.current.delete(keyId);
  aquarelleRecoveredBaseKeyIdsRef.current.delete(keyId);
}
applyFrameModuleState(frame);
setLastError(null);
setApplyMessage('');
setApplyStatus('idle');
publishOperationResult('Painted to key');
```
It never reloads `cachedRotoReferenceUrl` (the `AquarelleCachedBaseLayer` display base from `canvasStack`) nor `cachedRotoRepaintBaseFrame` (the next live stroke's capture merge base), and never bumps `physicPaintVersion`. After a successful Paint the canvas keeps showing the pre-stamp key while the cache stores the stamped key; the next live stroke merges over the stale `cachedRotoRepaintBaseFrame` and its committed frame overwrites the stamp — the stamp disappears visually and then from the cache. The scripted branch's pre-commit reload (`:11151-11159`) restores the *pre-stamp* base and is never repeated after the commit. Apply (`:2464-2481`, "a cache-only publish never reaches the display … Force the same content-token reconcile") and lift (`:9099-9113`) both carry this reload for exactly this reason.
Status note: this is the previous review's CR-04. The 66-05/66-06 changes do not touch it; `66-05-SUMMARY.md:241` states CR-04 "remains owned by Phase 67 as planned", and `66-VERIFICATION.md` records it deferred, yet the defect is still live in the reviewed file and `66-REVIEW-DISPOSITION.md` still lists it open — Paint remains shipping-broken until it lands.
**Fix:** After the commit succeeds and the owner is refreshed, mirror Apply/lift using the committed `bytes` as `explicitBytes`:
```ts
applyFrameModuleState(frame);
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
(`bytes` is in scope from `:11131`; mirror the lift's `explicitBytes` argument form at `:9104-9111`.) Add a source pin asserting the reload + version bump after the commit and a behavioral/live-UAT check that the stamp survives the next stroke.

## Warnings

### WR-01: Key-scoped purge unconditionally clears the shared frame serial counter when other-key same-frame strokes survive, and leaves the frame script-owned

**File:** `app/src/components/physic-paint/view/aquarelleRecordState.ts:2933-2958` (`aquarelleFrameSerialCounters.delete(frame)` at `:2955`; serial contract `:1793-1811`; usage `aquarelleStrokeSelection.ts:550`) — with handler `PhysicsPaintStudio.tsx:11050-11051, 11164-11170`
**Issue:** The new key-scoped path explicitly keeps same-frame events anchored to another keyId (`:2940-2943`, codified by the new tests at `aquarelleRecordState.purge.test.ts:149-233`), but when `removed > 0` it unconditionally deletes the frame's serial counter:
```ts
if (removed === 0) return 0;
aquarelleFrameSerialCounters.delete(frame);
```
Surviving strokes keep their `aquarelleStrokeSerials` entries (only removed mutationIds are deleted at `:2949`), so the next stroke recorded on the frame restarts at serial 1. If a survivor holds serial 1 (e.g., key-b recorded first, key-a second, then key-a purged), the next stroke receives a duplicate serial 1; in the test's own ordering (key-a serial 1 removed, key-b serial 2 survives) the next stroke gets serial 1 below the survivor's badge 2. Both violate the documented contract at `:1793-1799` ("Per edit frame and never reused — a deleted stroke keeps its number, so the survivors never renumber").
The ownership check is also frame-only: `resolveFrameScriptOwner` → `hasAquarelleScriptForFrame` (`frameScriptOwnership.ts`, `aquarelleRecordState.ts:3544-3551`) is true for any non-Dry same-frame event. With a surviving other-key event, the handler's `purgeAquarelleFrameScript(frame, keyId)` returns > 0, then `applyFrameModuleState(frame)` (`:11169`) still resolves a script owner and `persistAfterPurge()` (`:11170`) prunes the other-key stroke from the persisted snapshot while it remains live in session — and the confirmation copy "This key carries a script" was triggered by another key's strokes. If every same-frame event belongs to another keyId, the key-scoped purge returns 0 and the handler reports "The key's script changed — nothing changed." (`:11165`), which is false — the key has no script; the key-scoped filter simply removed nothing.
Reachability caveat: normal Studio flows keep one live key per frame and restore prunes anchors to the live key (`pruneWatercolorEventsToLiveKeys`, `studioScriptSnapshotController.ts:357-399`, with a non-null `getLiveKeyIds` whenever the snapshot identity is bound, `PhysicsPaintStudio.tsx:1463-1468`), so multi-anchor same-frame events arise mainly via legacy/test construction or the no-identity restore path. Within that state, however, the function and its new tests' own contract are violated.
**Fix:** Only drop the counter when no same-frame non-Dry strokes survive, and keep script ownership coherent:
```ts
if (removed === 0) return 0;
const hasSameFrameSurvivors = payloadTimeline.some(
  (event) => !isAquarelleDryEvent(event) && event.playFrame === frame,
);
if (!hasSameFrameSurvivors) aquarelleFrameSerialCounters.delete(frame);
bumpAquarelleStrokesRevision();
return removed;
```
Add a test recording key-b then key-a, purging key-a, and asserting the survivor's serial is untouched and the next stroke continues above it. Separately, make the handler's scripted/ownership decision key-aware (or treat same-frame events of another key as a distinct pre-condition instead of reusing the "script changed" copy) so the purge/prepare arms cannot disagree about whether the frame is scripted.

### WR-02: Unscripted Paint never re-checks script ownership after the decode/encode awaits

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11050-11051, 11071-11075, 11113-11142, 11180-11194` (interactivity: `:2771`, `:11018`, recording `:9537`; scripted branch re-check `:11143`)
**Issue:** `scripted` is snapshotted pre-flush (`:11051`) and re-checked once immediately after `flushAquarellePixels` (`:11071-11075`). The handler then awaits `decodeWebpFrame` (`:11113`), composes, awaits `encodeWebpFrame` (`:11131`), and branches on the stale `scripted` (`:11142`). The scripted branch re-checks ownership right before the purge (`:11143`), but the unscripted (`scripted === false`) branch has no ownership re-check anywhere between the encode and the commit (`:11180-11194`). The Studio stays interactive during Paint: the handler sets only `referencePaintInFlightRef` (re-entry guard, `:11018`), not the mutation lock, and `rotoInputDisabled` depends on `mutationLocked` (`:2771`). A stroke ended during the Rust IPC awaits records immediately via `recordAquarelleStrokeWhenEnabled` (`:9537`) and does not rotate `getRotoPhysicalContentRevision` (the raster revision, `physicPaintStore.ts:5625-5629`) until a capture commits, so `stillValid()` cannot see a recorded-but-not-yet-captured script. Result in that window: the stamp is committed onto a key that now carries a script — no "Paint over script?" confirmation, no purge, and a success message while the script and the stamped raster disagree. The window is narrow (one decode + one encode round-trip), but the asymmetry is structural: the scripted branch guards post-encode ownership, the scriptless branch does not.
**Fix:** Re-evaluate ownership after the encode for both directions and compare against the pre-flush value:
```ts
const currentScripted = resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame)) !== null;
if (currentScripted !== scripted) {
  reportFailure("The key's script changed — nothing changed.");
  return;
}
if (scripted) { ... }
```
This subsumes the `:11143` re-check. Update the 66-05 source pins in `PhysicsPaintStudio.test.ts` that count and position the `"The key's script changed — nothing changed."` occurrences.

---

_Reviewed: 2026-12-16T18:22:14Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
