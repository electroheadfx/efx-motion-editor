---
phase: 66-reference-placement-paint-stamp
verified: 2026-12-16T18:27:51Z
status: gaps_found
score: 11/13 must-haves verified
covered_files:
  - .planning/phases/66-reference-placement-paint-stamp/66-01-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-01-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-02-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-02-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-03-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-03-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-04-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-04-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-05-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-05-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-06-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-06-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts
  - app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/rasterKeyPresentation.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
covered_digest: "v4:sha256:7338307510e3448d6bf035caa116945911b6f38c1b78ab0d0f6e0bb99082ab99"
behavior_unverified: 1
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 7/12 must-haves verified
  gaps_closed:
    - "Paint composes the key's current raster: pending live pixels are flushed before the key bytes and content revision are read (scripted branch must not overwrite flushed pixels; scriptless branch must not drop pending live pixels)"
    - "Scripted-key Paint completes after a flush commit: stillValid() validates the semantic edit target, and the purge/durable-base ordering ends with the scanned pixels written as the key payload"
    - "Every failed guard leaves key bytes, script state and live buffers unchanged and reports an error capsule truthfully (post-purge state is never presented as 'nothing changed')"
    - "Paint always targets the current track and the current key (the selected real key of the active track) — never another track's script and never an invisible track's key"
  gaps_remaining: []
  regressions:
    - "Paint availability decode-readiness probe runs in the Studio root render body: physicPaintStore.getDecodedImage at PhysicsPaintStudio.tsx:12999-13000 starts an async decode on every LRU miss (un-gated by dialog visibility) and, because _compositorDecode leaves a failed token uncached and always bumps physicPaintVersion in finally (physicPaintStore.ts:1776-1782), a failed decode spins an unbounded decode -> bump -> re-render -> decode loop (CR-01 new in 66-REVIEW.md)"
gaps:
  - truth: "Paint availability decode readiness is a gated cache read, never a render-body decode trigger: reading the reference decode state must not re-decode on every Studio render nor spin an unbounded decode/re-render loop on decode failure (efx-preact-reactivity rules 7-8; 66-06 prohibition 'Never re-decode the reference source per availability resolution')"
    status: failed
    reason: "CR-01 (new in 66-REVIEW.md; regression introduced by 66-06 in a file git-modified after the prior verified timestamp, so it blocks unconditionally under the re-verification evidence gate). PhysicsPaintStudio.tsx:12999-13000 computes referencePaintReferenceDecoded in the Studio root render body via physicPaintStore.getDecodedImage(referencePaintSourceVerdict.bytes), un-gated by referenceDialogOpen or visibility. On an LRU miss _compositorDecode starts an async decode and its finally always bumps physicPaintVersion (physicPaintStore.ts:1780-1782); on failure the catch leaves the token uncached (1776). The Studio root is subscribed to physicPaintVersion (PhysicsPaintStudio.tsx:11767 canvasStackPropsMemo dep array) and to the probe boolean through referenceDialogPropsMemo (13045), so a failed decode produces render -> miss -> decode -> fail -> bump -> render forever, plus one un-gated decode per Studio render while the dialog is closed or the reference is hidden. The 66-06 SUMMARY claim 'shared getDecodedImage cache (no per-render decode)' is not accurate."
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "12994-13000 unconditional render-body getDecodedImage probe; 13045 memo dep; 11767 root subscribes to physicPaintVersion"
      - path: "app/src/stores/physicPaintStore.ts"
        issue: "1756-1787 _compositorDecode: miss starts a decode, failure leaves the token uncached, finally always bumps physicPaintVersion"
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
        issue: "3095-3101 source pin codifies the render-body expression"
    missing:
      - "Move the decode-readiness read out of the Studio render body into a narrow leaf/effect gated on referenceDialogOpen && visibleInStudio (the PhysicsPaintReferenceTransformHandles.tsx:260-280 pattern), publish the boolean and feed the resolver/memo deps as today"
      - "Latch failed decode tokens (or expose getDecodedImageStatus(bytes)) so a reactive probe cannot re-arm a retry loop, and add a decode-failed availability reason instead of 'Reference image is still decoding'"
      - "Update the Studio source pins at PhysicsPaintStudio.test.ts:3095-3101 to assert the gated/leaf placement and the failure latch"
  - truth: "Paint re-validates script ownership across the decode/encode awaits in both branches: an unscripted key that gains a script during the awaits is never stamped without the scripted-key confirmation and purge"
    status: partial
    reason: "WR-02 (66-REVIEW.md). scripted is snapshotted pre-flush (PhysicsPaintStudio.tsx:11051) and re-checked once immediately after the flush (11071-11075); the scripted branch re-checks ownership right before the purge (11143) but the unscripted branch has no ownership re-check between the encode (11131) and the CAS write (11194). Studio stays interactive during Paint (only referencePaintInFlightRef is set), a stroke ended during the decode/encode IPC awaits records immediately without rotating getRotoPhysicalContentRevision, so stillValid() cannot see it and the stamp commits onto a now-scripted key with no confirmation and no purge. Narrow window (one decode + one encode round trip), structural asymmetry."
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "11050-11051, 11071-11075, 11113-11142, 11180-11194: unscripted branch has no post-encode ownership re-check"
    missing:
      - "Re-evaluate resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame)) after the encode for both directions, compare against the pre-flush scripted value, and report \"The key's script changed — nothing changed.\" on mismatch (subsumes the 11143 re-check)"
      - "Update the 66-05 source pins that count and position the script-changed message occurrences"
  - truth: "Key-scoped script purge leaves other-key same-frame strokes coherent: survivors keep serial continuity and the frame's script ownership stays coherent with the surviving events"
    status: partial
    reason: "WR-01 (66-REVIEW.md). purgeAquarelleFrameScript(frame, keyId) keeps same-frame events anchored to another keyId (aquarelleRecordState.ts:2940-2943) but when removed > 0 it unconditionally deletes the frame's shared serial counter (2955), so the next stroke recorded on the frame restarts at serial 1 and can duplicate or undercut a surviving event's serial, violating the never-reused serial contract (~1793-1811). resolveFrameScriptOwner/hasAquarelleScriptForFrame is frame-only, so a surviving other-key event keeps the frame script-owned: applyFrameModuleState/persistAfterPurge treat it as scripted and a scoped purge returning 0 reports \"The key's script changed — nothing changed.\" although the key has no script. Reachability caveat: normal Studio flows keep one live key per frame, so multi-anchor same-frame events arise mainly via legacy/test construction or the no-identity restore path."
    artifacts:
      - path: "app/src/components/physic-paint/view/aquarelleRecordState.ts"
        issue: "2933-2958: aquarelleFrameSerialCounters.delete(frame) at 2955 runs even when other-key same-frame events survive; hasAquarelleScriptForFrame is frame-only"
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "11050-11051, 11164-11170: scripted decision and purge-zero copy assume frame-level script ownership"
    missing:
      - "Delete aquarelleFrameSerialCounters only when no same-frame non-Dry strokes survive; add a test recording key-b then key-a, purging key-a, asserting the survivor serial is untouched and the next stroke continues above it"
      - "Make the handler's scripted/ownership decision key-aware (or treat same-frame events of another key as a distinct precondition) so the confirmation/purge arms agree with the key-scoped purge"
deferred:
  - truth: "Successful Paint refreshes the displayed key base and the repaint merge base so the canvas shows the stamped key and subsequent strokes keep it"
    addressed_in: "Phase 67"
    evidence: "66-REVIEW.md CR-02 (carry-over of prior CR-04). Phase 67 goal: 'the stamped key image is the committed projection that reopening, re-render and subsequent strokes keep ... and the key's sheet signature/cache invalidates on Paint so live, playback and re-render agree'; SC2 'subsequent strokes keep it'; SC3 'live, playback and re-render agree on the stamped key'."
behavior_unverified_items:
  - truth: "After Paint the placement stays usable — transform and opacity untouched; moving the source and Painting again, or picking another image and Painting, accumulates every projection on the same current key; a second Paint reads the updated key bytes from the physical render source"
    test: "In Studio, place the reference, click Paint, move the reference (or pick another image), click Paint again; confirm the second Paint composites onto the first stamped pixels and that the reference transform/opacity controls are unchanged"
    expected: "The second stamped payload equals composeStampPixels(previousKeyPixels, newSourcePixels, keyWidth, keyHeight, opacity) and the transform/opacity/visible values are identical before and after both Paints"
    why_human: "The node suite cannot mount Studio: the Studio tests are source-string pins (PhysicsPaintStudio.test.ts) and the pure tests only prove composeStampPixels' accumulation law. No runtime test executes the second Paint through getRotoPhysicalRenderSource -> renderReferenceStampPixels -> composeStampPixels -> encodeWebpFrame -> upsertCachedFrame. The 66-05 semantic stillValid fix unblocks the scripted-key repeat that previously aborted; the displayed-base/repaint-base refresh after Paint is deferred to Phase 67."
---

# Phase 66: Reference Placement & Paint Stamp Verification Report

**Phase Goal:** Users place the imported source with the existing reference tools — move, resize, rotate via the transform handles, transparency via the overlay opacity — with the ghost showing exactly what Paint will stamp; the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring transform, overlay opacity and image alpha, and the placement stays usable so repeated Paints accumulate on the same key — with no brush path anywhere in the flow.
**Verified:** 2026-12-16T18:27:51Z
**Status:** gaps_found
**Re-verification:** Yes — after gap-closure plans 66-05 and 66-06
**Branch / HEAD:** `gsd/phase-66-reference-placement-paint-stamp` at `34595e6be`

> **Note (2026-12-17, pending re-verification):** D-09's Cancel-first confirmation was superseded by direct Paint (`451af6bf0`) after live UAT. Live-UAT fixes since this report: `5dd16c314` (CR-02 display/repaint-base reload), `5b2b457a2` (aquarelle sheet session reset after Paint), `f862132db` (stamp into the opaque transmittance sheet), `451af6bf0` (capture flush-gate ordering + direct Paint). References to the confirmation below (the WR-02 truth wording, human-verification items 2 and 4) are historical; the three code gaps still stand and are planned in 66-07/66-08.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Existing reference tools place the source (handles + overlay opacity) and the ghost shows exactly what Paint will stamp — one shared placement helper and one prefiltered sampler; ghost decodes once; `shouldDrawReferenceGhost` unchanged | ✓ VERIFIED | Regression check: `PhysicsPaintReferenceGhost.ts` / `PhysicsPaintReferenceTransform.ts` / `physicsPaintReferenceStamp.ts` unchanged since prior pass; ghost 16 + stamp 21 + transform 14 tests pass |
| 2 | Paint footer button: full-width primary after the actions row, lucide Stamp icon + "Paint" label; Cmd/Ctrl+Enter; native `disabled` + locked title "No source imported" while no source | ✓ VERIFIED | `PhysicsPaintPhotoReferenceDialog.tsx:394-403` button, keydown, `paintDisabled`/`paintReason`; CSS `.physics-paint-photo-reference-paint` `width: 100%` + `:disabled` at 7768-7795; dialog 55 tests pass |
| 3 | Paint availability resolves reactively from live state with the locked reasons (now 11, incl. `REFERENCE_DECODE_REASON` added by 66-06); enabled only for a valid current real key; native disabled + title only, no standing warning line; call-time re-validation kept | ✓ VERIFIED | `referencePaintPresentation.ts:50-65` ordered resolver (65 lines, only `./rasterKeyPresentation` import); Studio availability block 12988-13028; presentation 15 tests pass; handler call-time guards 11018-11061 intact. The decode-readiness wiring itself is the new regression tracked in truth 13 |
| 4 | Composite law and identities: shared placement; source-over at key resolution with alpha = source alpha × overlay opacity; straight alpha; transparent texels leave key pixels untouched; clipped to key bounds; opacity 0 byte-identical; same inputs ⇒ identical pixels; no Paint ⇒ key byte-identical | ✓ VERIFIED | Pure layer unchanged since prior pass; `physicsPaintReferenceStamp.test.ts` + `physicsPaintReferenceStampContract.test.ts` pass; the only reference-paint key write site is Studio 11194 behind the Paint action |
| 5 | Paint stamps the placed image into the current track's current key via the wired pure raster pipeline (decodeWebpFrame → resolveReferenceDrawPlacement at key zoom → renderReferenceStampPixels → composeStampPixels → encodeWebpFrame → CAS upsert with canonical content revision) | ✓ VERIFIED | Handler 11045-11212; snapshot post-flush 11079-11094; CAS upsert 11194 with `expectedContentRevision`/`keyId`/`trackId`; coordinator CAS preflight unchanged; handler pins pass |
| 6 | Paint composes the key's current raster: pending live pixels are flushed before the key bytes and content revision are read (scripted branch must not overwrite flushed pixels; scriptless branch must not drop pending live pixels) | ✓ VERIFIED (gap closed) | `await flushAquarellePixels(frame)` at 11066 precedes the post-flush snapshot: `getRotoPhysicalRenderSource` 11079, `keyBytes` 11085, `getRotoPhysicalContentRevision` 11090; post-flush script re-resolution 11071-11075. 66-05 pins assert flush → snapshot ordering |
| 7 | Scripted-key Paint completes after a flush commit: `stillValid()` validates the semantic edit target, and the purge/durable-base ordering ends with the scanned pixels written as the key payload | ✓ VERIFIED (gap closed) | `stillValid()` 11099-11108 compares layerId/operationId/startFrame, `stillOnTrack()`, active real cell `keyId`, and canonical content revision (not launch identity); `publishCurrentDocument` spreads `{ ...current, startFrame }` (coordinator 508-512) preserving operationId; checks at 11109, 11114, 11132, 11160, 11181; durable-base deletes after commit 11203-11206 |
| 8 | Every failed guard leaves key bytes, script state and live buffers unchanged and reports an error capsule truthfully (post-purge state is never presented as "nothing changed") | ✓ VERIFIED (gap closed) | Post-purge arms 11172-11174, 11187-11190, 11196-11199 report "The script was cleared but the key could not be painted."; `paintPhase` tracker 11024, 11065, 11168; catch preserves a thrown message verbatim and maps empty throws to phase-specific copy 11212-11222; capsule reset 11208-11211; post-commit durable-base delete 11203-11206; preview reload 11151-11159 still precedes purge (mirrors `rasterOneKeyCore`, pre-purge only) |
| 9 | Paint always targets the current track and the current key (the selected real key of the active track) — never another track's script and never an invisible track's key | ✓ VERIFIED (gap closed) | `stillOnTrack()` 11040-11044 checks `studioActiveTrackId()` and `aquarelleSessionTrackIdRef` after the flush (11067) and inside `stillValid` (11104); scripted branch purges via key-scoped `purgeAquarelleFrameScript(frame, keyId)` 11164; `aquarelleRecordState.ts:2933-2958` leaves other-key anchored events in the timeline. Residual coherence warnings WR-01/WR-02 in gaps 2-3 |
| 10 | Scripted-key Cancel-first confirmation: "Paint over script?" with Cancel focused first; Escape closes only the confirmation; Tab cycles; Cmd/Ctrl+Enter ignored while open; resets when paintScripted is false or target key changes; scriptless keys stamp immediately | ✓ VERIFIED | Dialog 185-272 + 55 tests pass; 66-06 adds `paintDisabled` gating: `confirmationOpen` requires `!paintDisabled`, reset effect deps include `paintDisabled` and close the latch, `confirmPaint` early-returns, confirm button natively `disabled` with no title |
| 11 | After Paint the placement stays usable — transform/opacity untouched; repeated Paints (moved source or another image) accumulate on the same current key; a second Paint reads updated key bytes from the physical render source | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Pure accumulation law passes; handler source pins re-read `getRotoPhysicalRenderSource` per Paint and call no transform/opacity setter (test file: 3112-3150 region); no runtime test executes a second Paint through the handler — see `behavior_unverified_items` |
| 12 | No brush path: stamp module strict import allowlist; handler never reaches tip/brush/dab/deposit/watercolor-engine; `deriveMask`/tip import untouched; no RGBA tip management | ✓ VERIFIED | `physicsPaintReferenceStampContract.test.ts` 5 tests pass; phase diff touches 17 reference-paint files only — no tip/brush/engine files, no dependency manifest changes |
| 13 | Paint availability decode readiness is a gated cache read, never a render-body decode trigger: reading the reference decode state must not re-decode on every Studio render nor spin an unbounded decode/re-render loop on decode failure (66-06 prohibition + efx-preact-reactivity rules 7-8) | ✗ FAILED | CR-01 (new) — `referencePaintReferenceDecoded` computed in the Studio root render body at `PhysicsPaintStudio.tsx:12999-13000` via `physicPaintStore.getDecodedImage(...)`, un-gated by dialog visibility; `_compositorDecode` (store 1756-1787) starts an async decode on every miss, leaves a failed token uncached, and always bumps `physicPaintVersion` in `finally`; the root reads `physicPaintVersion.value` at 11767 → unbounded decode/bump/re-render loop on failure. See gap 1 |

**Score:** 11/13 truths verified (1 present, behavior-unverified)

### Deferred Items

Items not yet met but explicitly addressed in later milestone phases.

| # | Item | Addressed In | Evidence |
| --- | --- | --- | --- |
| 1 | Successful Paint refreshes the displayed key base and the repaint merge base (CR-02 in 66-REVIEW.md, carry-over of prior CR-04: canvas keeps the pre-stamp image; next stroke merges over a stale `cachedRotoRepaintBaseFrame`) | Phase 67 | Phase 67 goal: "the stamped key image is the committed projection that reopening, re-render and subsequent strokes keep ... and the key's sheet signature/cache invalidates on Paint so live, playback and re-render agree"; SC2 "subsequent strokes keep it"; SC3 "live, playback and re-render agree on the stamped key" |

### Advisory (New Scope, Unevidenced)

None — all findings from the regenerated 66-REVIEW.md are in-contract: CR-01 (truth 13 / gap 1) is a regression in `PhysicsPaintStudio.tsx`, which was git-modified after the prior `verified:` timestamp (`3dccb6997`, `462233b72`, `32d21409f`), and WR-01/WR-02 (gaps 2-3) are warnings in files modified in the same round.

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` | shared prefilter sampler + straight-alpha compositor + key rasterizer | ✓ VERIFIED | 224 lines; unchanged since prior pass; wired (Studio import 84-86, ghost import) |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` | shared placement helper; bounds/handles derive from it | ✓ VERIFIED | 243 lines; unchanged; 14 tests pass |
| `app/src/components/physic-paint/view/referencePaintPresentation.ts` | ordered availability resolver + locked strings + decode readiness | ✓ VERIFIED | 65 lines; `REFERENCE_DECODE_REASON` at 34, guard at 55; single import `./rasterKeyPresentation`; 15 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | Paint button, shortcut, Cancel-first confirmation, disabled gating | ✓ VERIFIED | 410 lines; controller call before guard, `paintDisabled` gating at 96-100, reset effect, disabled confirm button; 55 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` | ghost via shared placement + prefiltered sampler, decode-once | ✓ VERIFIED | 92 lines; unchanged; 16 tests pass |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Paint handler + availability wiring | ⚠️ PARTIAL | Handler gaps closed (truths 6-9); availability block introduces the new render-body decode regression (truth 13, gap 1) |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | key-scoped `purgeAquarelleFrameScript(frame, keyId?)` | ⚠️ PARTIAL | 66-05 scope works for events; serial-counter/ownership coherence residual (WR-01, gap 3) |
| `app/src/components/physic-paint/physicsPaintStudio.css` | full-width primary Paint button rule | ✓ VERIFIED | `.physics-paint-photo-reference-paint` 7768, `:disabled` 7795 |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | no-brush contract | ✓ VERIFIED | 76 lines; 5 tests pass |
| `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | key-scoped purge tests | ✓ VERIFIED | 22 tests pass (4 new for 66-05) |

### Key Link Verification

`verify key-links` (tool) reported 0/6 verified on 66-05/66-06 with detail "Target not referenced in source" — its literal-reference heuristic cannot see port-based wiring or relative imports. Manual trace confirms all links are connected. `verify artifacts` returned total 0 for the gap-closure plans (their `artifacts` lists are plain path strings, so the query has nothing to match); manual existence/substance checks above cover them.

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | Paint button / Cmd+Enter → `onPaint` → `referencePaintImplRef.current` | WIRED | Dialog `requestPaint`/`confirmPaint` → `onPaint?.()`; Studio bundle `onPaint` 13061; handler 11017 |
| PhysicsPaintStudio.tsx | useRotoFramePersistenceCoordinator.ts | `upsertCachedFrame(payload, ..., keyId, expectedContentRevision, trackId)` | WIRED | Call 11194; revision `getRotoPhysicalContentRevision` 11090/11171/11179; coordinator CAS preflight; store `updateRotoPhysicalRealKeyPayload` |
| physicsPaintReferenceStamp.ts | webpFrameCodec.ts | handler decodes key with `decodeWebpFrame` and encodes with `encodeWebpFrame` | WIRED | 11113, 11131; stamp functions 11121-11130 |
| PhysicsPaintReferenceGhost.ts | PhysicsPaintReferenceTransform.ts + physicsPaintReferenceStamp.ts | shared placement + shared sampler | WIRED | imports 3-4; `resolveReferenceDrawPlacement` 83-90; `drawReferencePlacement` 91 |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | availability + scripted confirmation props | WIRED | Studio availability + bundle 13034-13066; dialog reads `paintAvailability`/`paintScripted`/`paintTargetKeyId` |
| Studio availability block | referencePaintPresentation.ts | reactive resolver | WIRED | `resolveReferencePaintPresentation` call 13017-13028 with all live availability primitives |
| PhysicsPaintStudio.tsx | aquarelleRecordState.ts | `purgeAquarelleFrameScript(frame, keyId)` (66-05 link) | WIRED | Import 274; call 11164; 0-result → stale report; unscoped existing callers unchanged (5096, 7996, 8005, 10952) |
| PhysicsPaintStudio.tsx | physicPaintStore.ts | post-flush `getRotoPhysicalRenderSource`/`getRotoPhysicalContentRevision` + `stillValid` re-reads (66-05 link) | WIRED | 11079, 11090, 11105, 11107, 11171, 11178-11179 |
| PhysicsPaintStudio.test.ts | PhysicsPaintStudio.tsx | 66-05/66-06 source pins over the handler/availability blocks | WIRED | New describes at test file 2914 (66-05) and the 66-02 availability pins (66-06) |
| referencePaintPresentation.ts | rasterKeyPresentation.ts | single value import `{ READY_REASON, MUTATION_REASON }` (66-06 link) | WIRED | Line 12; `REFERENCE_DECODE_REASON` is local; contract test passes |
| PhysicsPaintStudio.tsx | physicPaintStore.ts | `getReferenceSourceFrameVerdict` + `getDecodedImage` in availability block (66-06 link) | WIRED | 12994-13000; 13045 memo dep; `physicPaintVersion` subscribed at 11767 — this wiring is exactly the gap-1 regression |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | `paintAvailability.disabled` → `paintDisabled` gates confirmation/confirm button (66-06 link) | WIRED | Dialog 96-100, 101-125, 188-190, 246-256; runtime test in dialog test file |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | `paintAvailability`, `paintScripted`, `paintTargetKeyId` | Studio `referenceDialogPropsMemo` from live signals (photoReference, current cell, render source, playback/lock switches, decode readiness) | Yes | ✓ FLOWING |
| PhysicsPaintReferenceGhost.ts | `image`, `placement` | `physicPaintStore.getDecodedImage(decision.verdict.bytes)`; `resolveReferenceDrawPlacement(track.transform, image.w, image.h, zoom, canvas.w, canvas.h)` | Yes | ✓ FLOWING |
| PhysicsPaintStudio.tsx (Paint handler) | `verdict`, `image`, `keyBytes`, `canonicalContentRevision`, `renderSource` | `getReferenceSourceFrameVerdict`; `getDecodedImage`; post-flush `getRotoPhysicalRenderSource(...).renderedFrame.bytes`; `getRotoPhysicalContentRevision` | Yes (real store data, read post-flush) | ✓ FLOWING |
| referencePaintPresentation.ts | resolver inputs | pure function of availability inputs | N/A (pure) | ✓ FLOWING |
| physicsPaintReferenceStamp.ts | stamp pixels | pure canvas raster + pure compositor from decoded image | N/A (pure) | ✓ VERIFIED |
| PhysicsPaintStudio.tsx (availability block) | `referencePaintReferenceDecoded` | `physicPaintStore.getDecodedImage(verdict.bytes)` in the render body → `_compositorDecode` | Starts a decode per miss (unbounded on failure) | ✗ DISCONNECTED / REGRESSION (gap 1) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Phase 66 test files (8 files) | `cd app && pnpm exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/components/physic-paint/view/PhysicsPaintReferenceTransform.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | 8 files passed, 652 tests passed (Studio 504, dialog 55, ghost 16, presentation 15, transform 14, stamp 21, contract 5, purge 22) | ✓ PASS |
| TypeScript | `cd app && pnpm exec tsc --noEmit` | exit 0 | ✓ PASS |
| Repeat Paint handler / second-Paint accumulation at runtime | — | no runnable node harness can mount Studio; source pins + pure-law tests only | ? SKIP (routed to `behavior_unverified_items`) |
| Decode-failure loop (truth 13) | — | static trace of `getDecodedImage` → `_compositorDecode` → `physicPaintVersion` bump → render body; no mountable harness | ? SKIP (code evidence in gap 1) |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| — | — | N/A — no probes declared or implied by PLAN/SUMMARY/validation criteria | N/A |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| PROJ-03 | 66-01, 66-04 | Placement; preview = render: ghost shows exactly what Paint will stamp | ✓ SATISFIED | Truth 1; shared placement + prefiltered sampler; ghost parity tests pass |
| PROJ-04 | 66-01, 66-02, 66-03, 66-05, 66-06 | Paint button stamps the placed image into the current track's current key image honoring transform, opacity, alpha | ⚠️ PARTIAL | Core stamp path verified (truths 2, 5-8, 10; prior CR-01/CR-02/CR-03/CR-05 closed); 66-06 availability-decode wiring regression blocks clean sign-off (truth 13, gap 1) |
| PROJ-05 | 66-01, 66-03, 66-05 | After Paint placement stays usable; repeated Paints accumulate on the same key | ⚠️ PARTIAL | Pure accumulation law passes; handler repeat path is source-pin only (truth 11, PRESENT_BEHAVIOR_UNVERIFIED); scripted repeat unblocked by semantic stillValid (66-05); display/repaint-refresh gap deferred to Phase 67 |
| PROJ-06 | 66-02, 66-05, 66-06 | Always the current track and current key; disabled with a visible reason when no current key | ⚠️ PARTIAL | Targeting invariant now verified (truth 9: stillOnTrack + key-scoped purge); disabled matrix verified with 11 reasons (truth 3); decode-readiness wiring regression (truth 13, gap 1); WR-01 residual (gap 3) |
| PROJ-07 | 66-01, 66-03, 66-05 | Composite law: source-over at key resolution, alpha = source alpha × opacity, straight alpha, transparent texels untouched, deterministic | ✓ SATISFIED | Truth 4; pure tests pass; inputs now read post-flush (truth 6) |
| PROJ-12 | 66-01, 66-03, 66-05, 66-06 | No brush path: no engine dab/deposit, no tip changes, no RGBA tip management | ✓ SATISFIED | Truth 12; contract test pass; phase diff touches no tip/brush/engine files |

**Orphaned requirements:** none. All six Phase 66 IDs (PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12) appear in plan `requirements` frontmatter (66-01: PROJ-03/04/05/07/12; 66-02: PROJ-06/04; 66-03: PROJ-04/05/07/12; 66-04: PROJ-03; 66-05: PROJ-04/05/06/07/12; 66-06: PROJ-04/06/12) and in `REQUIREMENTS.md` mapped to Phase 66 (coverage 13/13 mapped, 0 unmapped).

### Prohibitions Check

Plans declare `prohibitions` as plain strings (no per-item `verification` tier); all were checked directly.

| Plan | Prohibition | Result | Evidence |
| --- | --- | --- | --- |
| 66-01..66-06 | Never add a new npm, pip or cargo dependency | ✓ HOLDS | Phase diff (`bb96894e2..HEAD`, 17 app files) touches no package.json / Cargo.toml |
| 66-01, 66-03, 66-05 | Never route through brush/tip/dab/deposit/watercolor-engine or touch tip-import/tip-management | ✓ HOLDS | Contract test (5 tests) passes; diff file list; forbidden-identifier scan |
| 66-01, 66-04 | Never re-decode/re-downscale the reference at stamp time; decode-once via `getDecodedImage` | ✓ HOLDS (stamp/ghost) | Handler 11058 and ghost 80 use `getDecodedImage`; the availability probe (gap 1) is the one violation, see 66-06 below |
| 66-01 | Never auto-fit/resize key/rescale source to fit — clipped at key bounds | ✓ HOLDS | Placement math + key-sized canvas draw |
| 66-01, 66-03, 66-05 | Never write partial state: every failed guard or contentRevision mismatch leaves key bytes, script state and live buffers unchanged; never claim "nothing changed" after the purge ran | ✓ HOLDS | 66-05 fixes: post-purge arms 11172-11174, 11187-11190, 11196-11199 report "The script was cleared but the key could not be painted."; `paintPhase` tracker; post-commit durable-base delete 11203-11206; pre-purge stale path 11151-11164 only reloads the cached pre-stamp pixels (mirrors `rasterOneKeyCore`) |
| 66-05 | Never delete durable-base markers before the CAS write commits | ✓ HOLDS | Deletes 11203-11206 after commit 11194 |
| 66-03, 66-05 | Never mutate reference transform, opacity or visible state from the paint path | ✓ HOLDS | Source pins (test file ~3124-3137); handler reads `referenceTrack` only |
| 66-01, 66-03, 66-05, 66-06 | Never use React-style state hooks; Preact signals only | ✓ HOLDS | No `useState` added; dialog uses `preact/hooks` + `@preact/signals`; 66-06 controller call moved above guard (useSignal only) |
| 66-01, 66-02, 66-04, 66-05, 66-06 | Never assert CSS or layout in tests | ✓ HOLDS | New tests assert source tokens/DOM props; dialog helper `findByClass` is a node lookup, not a CSS assertion |
| 66-02, 66-06 | Never use ARIA state instead of native disabled; never style-but-enabled; no standing warning line; never weaken call-time guards | ✓ HOLDS | `disabled={paintDisabled}`, `title={paintReason}`, `:disabled` CSS; confirm button disabled with no title; handler call-time guards 11018-11061 intact |
| 66-03, 66-05 | Never purge a script or delete durable-base markers before flush + retained-raster check + preview reload succeed | ✓ HOLDS | Order 11066 → 11147 → 11151 → 11164 → 11203; 66-05 adds key-scoped purge |
| 66-03 | Never write a Paint confirmation defaulting to destructive; Cancel first and focused | ✓ HOLDS | Dialog 225-272; Cancel first; 55 tests pass |
| 66-03, 66-05, 66-06 | Never implement Phase 67 undo/cache invalidation / CR-04 refresh or Phase 68 relief here | ✓ HOLDS | Not implemented (CR-04 deferred to Phase 67) |
| 66-04 | Never leave a second hand-rolled mapping formula in the ghost; never change `shouldDrawReferenceGhost`; never re-decode per draw | ✓ HOLDS | Ghost 92 lines, shared helpers only; 16 tests pass |
| 66-05 | Never leave partial state or claim "nothing changed" after the script purge ran | ✓ HOLDS | Post-purge copy at 11173, 11188-11190, 11197-11198; catch `'purged'` copy 11216-11217 |
| 66-05 | Never touch tip, brush, dab, deposit or watercolor-engine modules | ✓ HOLDS | Contract test + diff file list |
| 66-06 | Never weaken or change the handler's call-time fail-closed guard | ✓ HOLDS | 11057-11062 unchanged (`'The reference image is not ready — nothing changed.'`) |
| 66-06 | Never add a new import to `referencePaintPresentation.ts` beyond `./rasterKeyPresentation` | ✓ HOLDS | Only import line 12; contract test passes |
| 66-06 | Never re-decode the reference source per availability resolution — use the shared `physicPaintStore.getDecodedImage` cache | ✗ VIOLATED | The Studio availability block calls `getDecodedImage` unconditionally in the render body (12999-13000); a miss starts an async decode on every render, and a failed/evicted token is re-attempted on every render (unbounded on failure) — truth 13, gap 1 |
| 66-06 | Never add a title or a standing warning line to the confirm button or elsewhere beyond the Paint button title | ✓ HOLDS | Confirm button disabled, no title |
| 66-06 | Never re-decode per availability resolution; never assert CSS/layout; never add dependency; never implement Phase 67/68 scope | ✓ HOLDS (except the re-decode violation above) | See rows above |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` | PROJ-04, PROJ-07 | 21 | 0 | No | Value (pixel laws) | ✓ PASS |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | PROJ-12 | 5 | 0 | No | Value (import allowlist) | ✓ PASS |
| `app/src/components/physic-paint/view/referencePaintPresentation.test.ts` | PROJ-06 | 15 | 0 | No | Value (resolver) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` | PROJ-03 | 16 | 0 | No | Value (shared placement) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.test.ts` | PROJ-03 | 14 | 0 | No | Value (placement) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` | PROJ-04, PROJ-06 | 55 | 0 | No | Behavioral + source pins | ✓ PASS |
| `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | PROJ-04 | 22 | 0 | No | Value (purge behavior) | ✓ PASS |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | PROJ-04, PROJ-05, PROJ-06 | 504 | 0 | No | Source-string pins only for the handler/availability | ✓ PASS (handle behavior not runtime-exercised) |

**Disabled tests on requirements:** 0 → no blocker.
**Circular patterns detected:** 0 → no blocker.
**Insufficient assertions:** 1 (Studio handler/availability behavior is pinned by source strings; the runtime handler path remains unexercised) → WARNING, basis for truth 11 `behavior_unverified_items` and the pinned anti-pattern in truth 13.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 12999-13000 | Render-body decode probe: `getDecodedImage` in the Studio root render body, un-gated by dialog open/visibility (CR-01 new) | 🛑 Blocker | Unbounded decode/bump/re-render loop on decode failure; un-gated decode per Studio render — gap 1, truth 13 |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11767, 13045 | Root subscribed to `physicPaintVersion.value` + memo dep on the probe boolean | ⚠️ Warning | Makes the failure loop self-sustaining (gap 1) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11050-11051, 11071-11075, 11113-11194 | Unscripted branch has no post-encode script-ownership re-check (WR-02) | ⚠️ Warning | Stamp can commit onto a key that gained a script during the decode/encode awaits — gap 2 |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | 2955 | Frame serial counter deleted even when other-key same-frame strokes survive the key-scoped purge (WR-01) | ⚠️ Warning | Survivor serials can be duplicated/undercut; frame stays script-owned — gap 3 |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | 3095-3101 | Source pin codifies the render-body decode expression | ⚠️ Warning | Pins the anti-pattern; must update with the gap 1 fix |

Debt-marker scan (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` word scan) over changed files: **0 markers found** (the `PLACEHOLDER` hits are the pre-existing constant name `AQUARELLE_PLACEHOLDER_MAX_BYTES`). No stubs, no orphaned artifacts, no hardcoded placeholder data.

### Decision Coverage

All 17 trackable CONTEXT.md decisions are honored by shipped artifacts (`check.decision-coverage-verify` → `{ skipped: false, blocking: false, total: 17, honored: 17, not_honored: [] }`).

### Human Verification Required

No `human_verification` frontmatter is emitted because the status is `gaps_found` (Step 9 Rule 1 precedence). The manual-only checks from `66-VALIDATION.md` remain pending live UAT and must run after the gaps close:

1. **Paint footer button appearance and native disabled title** — Open Studio → Photo Reference dialog; confirm the full-width Stamp button and locked titles in each disabled state (including "Reference image is still decoding"). Expected: native disabled, title-only reason.
2. **Availability re-enables once the shared decode completes; confirmation closes on a live disabled flip** — Open the dialog with an undecoded source; after decode completes, confirm the button enables; open the scripted confirmation and hide the reference / set opacity 0 / start playback; confirm it closes and cannot resurrect. Expected: enabled on decode completion, confirmation closes and stays closed.
3. **Stamped key look in Studio canvas after Paint** — Place reference, click Paint; confirm key shows the placed source at overlay opacity and repeated Paints accumulate. Expected: visible stamped result (blocked by CR-04/CR-02, deferred to Phase 67) and accumulation.
4. **Scripted-key Cancel-first confirmation overlay** — Paint a scripted key; confirm "Paint over script?", Cancel focused first, Escape/Tab behavior. Expected: Cancel-first, destructive action last.
5. **Ghost preview = rendered stamp at any zoom** — Zoom in/out with ghost visible; confirm ghost matches stamped result. Expected: identical placement/sampling.
6. **Decode-failure termination** — After the gap-1 fix: with an undecodable reference source, confirm the Studio does not loop (one decode attempt / terminal failure state) and the Paint button shows an honest failure reason. Expected: no unbounded decode/re-render loop.

### Gaps Summary

Gap-closure plans 66-05 and 66-06 **closed all four prior gaps** (CR-05 flush-first composition, CR-01 semantic `stillValid`, CR-03 honest post-purge failures, CR-02 track/key targeting) plus the prior warnings/info items (WR-01 decode readiness, WR-02 message preservation, IN-01 capsule reset, IN-02 non-null launch, IN-03 confirmation gating). The handler now flushes before reading the key snapshot, validates the semantic edit target across every await, guards track switches with `stillOnTrack`, purges only the current key's script, reports honest post-purge copy, deletes durable bases only after the commit, resets the capsule, and the confirmation closes and disables when availability flips. All 8 Phase 66 test files (652 tests) and `tsc --noEmit` pass; decision coverage is 17/17; no debt markers or disabled tests.

However, the freshly regenerated deep review (`66-REVIEW.md`, 18:22Z) found that the 66-06 availability fix introduced a **new blocking regression (CR-01)**: the decode-readiness read is now a `physicPaintStore.getDecodedImage(...)` call in the Studio root render body (`PhysicsPaintStudio.tsx:12999-13000`), un-gated by dialog visibility. Because `_compositorDecode` starts an async decode on every LRU miss, leaves failed tokens uncached, and always bumps `physicPaintVersion` in `finally` (`physicPaintStore.ts:1776-1782`), and the Studio root is subscribed to `physicPaintVersion` (11767), a failed decode spins an unbounded decode → bump → re-render → decode loop; eviction or a closed dialog also re-decodes per render. This violates 66-06's prohibition ("Never re-decode the reference source per availability resolution") and efx-preact-reactivity rules 7-8. The flagged file was modified after the prior verified timestamp, so it is an in-contract regression that blocks unconditionally under the re-verification evidence gate.

Two warning-level residuals from the same review are recorded as partial gaps: **WR-02** — the unscripted branch has no post-encode script-ownership re-check, so a stroke ended during the decode/encode awaits can add a script that `stillValid()` cannot see and the stamp commits without confirmation/purge; **WR-01** — the key-scoped purge deletes the frame's shared serial counter even when other-key same-frame strokes survive (violating the never-reused serial contract) and frame-level script ownership stays true for a surviving other-key event. CR-04/CR-02 (successful Paint never refreshes the displayed key base or repaint merge base) remains deferred to Phase 67 per Step 9b.

The repeat-accumulation truth stays present-but-behavior-unverified (truth 11): Studio is not mountable in the node suite and the handler tests are source-string pins. All six requirement IDs are accounted for (none orphaned). Because Rule 1 fires (truth 13 failed with deterministic code evidence; two partial gaps), the status is `gaps_found`.

---

_Verified: 2026-12-16T18:27:51Z_
_Verifier: Claude (gsd-verifier)_
