---
phase: 66-reference-placement-paint-stamp
verified: 2026-12-17T10:51:21Z
status: human_needed
score: 17/20 must-haves verified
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
  - .planning/phases/66-reference-placement-paint-stamp/66-07-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-07-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-08-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-08-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/frameScriptOwnership.test.ts
  - app/src/components/physic-paint/view/frameScriptOwnership.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
  - app/src/stores/physicPaintStore.test.ts
  - app/src/stores/physicPaintStore.ts
covered_digest: "v4:sha256:6c80a97f3ac662956e001455cf1a0e3255ccf3471e87360401f59b967e0c46eb"
behavior_unverified: 3
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 11/13 must-haves verified
  gaps_closed:
    - "Paint availability decode readiness is a gated cache read, never a render-body decode trigger: reading the reference decode state must not re-decode on every Studio render nor spin an unbounded decode/re-render loop on decode failure (efx-preact-reactivity rules 7-8; 66-06 prohibition 'Never re-decode the reference source per availability resolution') — closed by 66-07 (terminal latch, pure-read getDecodedImageStatus, tri-state resolver, gated useEffect probe)"
    - "Paint re-validates script ownership across the decode/encode awaits in both branches: an unscripted key that gains a script during the awaits is never stamped without the scripted-key confirmation and purge — closed by 66-08 (post-encode key-aware ownership re-check in both directions; the confirmation clause was superseded by D-09 direct Paint on 2026-12-17)"
    - "Key-scoped script purge leaves other-key same-frame strokes coherent: survivors keep serial continuity and the frame's script ownership stays coherent with the surviving events — closed by 66-08 (survivor-aware serial counter + key-aware hasAquarelleScriptForKey / resolveFrameScriptOwner)"
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "Terminal decode-failure latch cannot recover for re-registered same bytes and poisons every _compositorDecode consumer (66-REVIEW.md WR-01)"
    category: other
    reason: "registerReferenceSourceImage early-returns on same-bytes re-registration (physicPaintStore.ts:762-770) without clearing the incoming token's _compositorDecodeFailed latch, so a transient decode failure is permanent for the session until reset(); previewRenderer/exportRenderer and the availability reason never recover for those bytes. New-scope warning from the 2026-12-17 review; no failing test or reproducible artifact provided."
    evidence_status: "none provided"
  - finding: "Capture flush gate opens against the active track, not the capture's session track — residual 6 s stall on session/active track divergence (66-REVIEW.md WR-02)"
    category: other
    reason: "flushAquarellePixels calls flushLivePixels(appFrame) without the capture's trackId (PhysicsPaintStudio.tsx:10908), so on the documented session/active-track divergence the flush resolves a different keyId than the capture enqueued and the queued capture turn waits out the 6000 ms quiescence window. The review notes it is not a regression versus the old ordering. New-scope warning; no failing test provided."
    evidence_status: "none provided"
behavior_unverified_items:
  - truth: "After Paint the placement stays usable — transform and opacity untouched; moving the source and Painting again, or picking another image and Painting, accumulates every projection on the same current key; a second Paint reads the updated key bytes from the physical render source"
    test: "In Studio, place the reference, click Paint, move the reference (or pick another image), click Paint again; confirm the second Paint composites onto the first stamped pixels and that the reference transform/opacity controls are unchanged"
    expected: "The second stamped payload equals composeStampPixels(keyPixelsToTransmittance(previousKeyBytes), newSourcePixels, keyWidth, keyHeight, opacity) and the transform/opacity/visible values are identical before and after both Paints"
    why_human: "The node suite cannot mount Studio: the Studio tests are source-string pins (PhysicsPaintStudio.test.ts) and the pure tests only prove composeStampPixels' accumulation law. No runtime test executes the second Paint through getRotoPhysicalRenderSource -> renderReferenceStampPixels -> composeStampPixels -> encodeWebpFrame -> upsertCachedFrame."
  - truth: "Paint re-validates script ownership after the decode/encode awaits in both directions: a post-encode scripted snapshot is compared against the pre-flush scripted value after encodeWebpFrame and before the scripted branch, mismatches report \"The key's script changed — nothing changed.\" and return before any purge, CAS write or durable-base delete"
    test: "In Studio, start a Paint on a real key; while the decode/encode awaits are in flight, end a stroke on that key (or otherwise change the key's script between the pre-flush snapshot and the post-encode check) and confirm the Paint aborts with the script-changed message and leaves key bytes, script state and durable bases untouched"
    expected: "A mismatch between the pre-flush scripted snapshot and the post-encode ownership check reports \"The key's script changed — nothing changed.\" and returns before purge, CAS upsert and durable-base deletion; no state mutates"
    why_human: "The post-encode re-check is an ordering invariant across async IPC awaits; Studio cannot mount in the node suite, so only source-string pins cover the declaration, the both-direction guard and its position (66-08 D3 marked human_judgment: true)."
  - truth: "Successful Paint refreshes the displayed key base and the repaint merge base (prior deferred CR-02, fixed in-phase at 5dd16c314): the live aquarelle sheet session ends, the display/repaint base reloads from the committed stamped bytes and physicPaintVersion bumps after the CAS write, so the canvas shows the stamped key and subsequent strokes keep it"
    test: "In Studio, place the reference on a real key and click Paint; confirm the canvas immediately shows the stamped key; draw a subsequent stroke and confirm it merges over the stamped pixels; scrub/playback and re-render and confirm the stamped key persists"
    expected: "The canvas shows the stamped key right after Paint; the next stroke merges over the stamped pixels; reload/re-render keeps the stamped key"
    why_human: "Studio cannot mount in the node suite; the source pins only verify call order after upsertCachedFrame (sheet reset 11233, loadCachedRotoReferenceFrame(..., bytes) 11244, physicPaintVersion bump 11245) and do not observe the rendered result."
human_verification:
  - test: "Place the reference, Paint, move the reference (or pick another image), Paint again"
    expected: "The second Paint composites onto the first stamped pixels; transform/opacity/visible controls are unchanged"
    why_human: "Repeat accumulation through the Studio handler has no runtime test (Studio not mountable; source pins + pure-law tests only)"
  - test: "Start a Paint on a real key and end a stroke on that key during the decode/encode awaits"
    expected: "Paint aborts with \"The key's script changed — nothing changed.\" and leaves key bytes, script state and durable bases untouched"
    why_human: "Post-encode ownership re-check is an ordering invariant across awaits; only source pins cover it (66-08 D3 human_judgment: true)"
  - test: "Design a real key, click Paint, then draw a stroke and re-render"
    expected: "The canvas shows the stamped key right after Paint; the next stroke merges over the stamped pixels; reload/re-render keeps it"
    why_human: "The CR-02 display/repaint-base refresh is only source-pinned; the rendered result needs live Studio"
  - test: "With an undecodable reference source, open the Photo Reference dialog and watch Studio"
    expected: "One decode attempt, no decode/re-render spin, Paint shows \"Reference image could not be decoded\"; the button enables once a normal shared decode settles"
    why_human: "The store latch is unit-tested, but the live Studio effect/probe behavior is a UI surface (66-07 D3 human_judgment: true)"
  - test: "Open Studio -> Photo Reference dialog; inspect the full-width Paint footer button in each disabled state"
    expected: "Full-width primary Stamp button after the actions row; native disabled attribute with the locked title (no standing warning line)"
    why_human: "Visual/live surface (66-VALIDATION manual-only)"
  - test: "Paint a scripted key"
    expected: "Stamps immediately with no confirmation modal; the key's script is silently purged (D-09 superseded)"
    why_human: "Live Studio surface (66-VALIDATION manual-only; D-09 superseded 2026-12-17)"
  - test: "Zoom in/out with the ghost visible"
    expected: "The ghost matches the stamped result at any zoom"
    why_human: "Visual/live surface (66-VALIDATION manual-only)"
---

# Phase 66: Reference Placement & Paint Stamp Verification Report

**Phase Goal:** Users place the imported source with the existing reference tools — move, resize, rotate via the transform handles, transparency via the overlay opacity — with the ghost showing exactly what Paint will stamp; the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring transform, overlay opacity and image alpha, and the placement stays usable so repeated Paints accumulate on the same key — with no brush path anywhere in the flow.
**Verified:** 2026-12-17T10:51:21Z
**Status:** human_needed
**Re-verification:** Yes — after gap-closure plans 66-07 and 66-08 and the 2026-12-17 live-UAT fixes (`5dd16c314`, `5b2b457a2`, `5993d443e`, `f862132db`, `451af6bf0`)
**Branch / HEAD:** `gsd/phase-66-reference-placement-paint-stamp` at `7910b0531`

> **D-09 superseded:** the scripted-key Cancel-first confirmation was removed by commit `451af6bf0` (CONTEXT.md D-09 superseded 2026-12-17). Prior truth 10 (confirmation overlay) is replaced by truth 10 (direct Paint); the confirmation-related wording in the prior gaps is historical.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Existing reference tools place the source (handles + overlay opacity) and the ghost shows exactly what Paint will stamp — one shared placement helper and one prefiltered sampler; ghost decodes once; `shouldDrawReferenceGhost` unchanged | ✓ VERIFIED | Regression check: `PhysicsPaintReferenceGhost.ts` (92 lines) and `PhysicsPaintReferenceTransform.ts` (243 lines) unchanged since the prior pass; ghost 16 + transform 14 + stamp 27 tests pass |
| 2 | Paint footer button: full-width primary after the actions row, lucide Stamp icon + "Paint" label; Cmd/Ctrl+Enter; native `disabled` + locked title while no source | ✓ VERIFIED | Dialog 146-149/163-167/295-299 (`requestPaint`, Cmd/Ctrl+Enter gated on `!paintDisabled`, `disabled={paintDisabled}`, `title={paintReason}`, `<Stamp>`); CSS `.physics-paint-photo-reference-paint` `width: 100%` unchanged; dialog 44 tests pass |
| 3 | Paint availability resolves reactively from live state with the 12 locked reasons — tri-state decode readiness (pending → `REFERENCE_DECODE_REASON`, failed → `REFERENCE_DECODE_FAILED_REASON`, ordered after `sourceMissing` and before the cell checks); enabled only for a valid current real key; native disabled + title only, no standing warning line; call-time re-validation kept | ✓ VERIFIED | `referencePaintPresentation.ts:34-69` (failed 58, pending 59); 16 presentation tests (incl. pending/failed + precedence); dialog matrix pins 10 dialog-side reasons (638-734); Studio availability block 13027-13122; handler call-time guards 11023-11066 intact |
| 4 | Composite law and identities: shared placement; source-over at key resolution with alpha = source alpha × overlay opacity; straight alpha; transparent texels leave key pixels untouched; clipped to key bounds; opacity 0 byte-identical; same inputs ⇒ identical pixels; no Paint ⇒ key byte-identical | ✓ VERIFIED | `physicsPaintReferenceStamp.ts`: `composeStampPixels` 93-138 (`sa === 0` copies target bytes; opacity 0 `out.set(target)`), `keyPixelsToTransmittance` 153-173 (white-matte `t = c·a + 255·(1−a)`, alpha 255, added by `f862132db`); 27 stamp tests pass; 66-REVIEW.md ruled the transmittance math correct |
| 5 | Paint stamps the placed image into the current track's current key via the wired pure raster pipeline (decodeWebpFrame → resolveReferenceDrawPlacement at key zoom → renderReferenceStampPixels → keyPixelsToTransmittance → composeStampPixels → encodeWebpFrame → CAS upsert with canonical content revision) | ✓ VERIFIED | Handler 11084-11211: snapshot post-flush, `keyPixelsToTransmittance` 11141, `composeStampPixels` 11142, `encodeWebpFrame` 11143, `upsertCachedFrame(payload, ..., keyId, expectedContentRevision, trackId)` 11211 |
| 6 | Paint composes the key's current raster: pending live pixels are flushed before the key bytes and content revision are read (scripted branch must not overwrite flushed pixels; scriptless branch must not drop pending live pixels) | ✓ VERIFIED (gap closed, regression) | `await flushAquarellePixels(frame)` 11071 precedes `getRotoPhysicalRenderSource` 11084 / `keyBytes` 11090 / `getRotoPhysicalContentRevision` 11095; post-flush ownership re-resolution 11076-11080; 66-05 pins still pass |
| 7 | Scripted-key Paint completes after a flush commit: `stillValid()` validates the semantic edit target, and the purge/durable-base ordering ends with the scanned pixels written as the key payload | ✓ VERIFIED (gap closed, regression) | `stillValid()` 11104-11113 (layerId/operationId/startFrame, `stillOnTrack`, active real cell `keyId`, canonical content revision); checks 11114, 11119, 11144, 11177, 11198; durable-base deletes 11220-11223 after commit 11211 |
| 8 | Every failed guard leaves key bytes, script state and live buffers unchanged and reports an error capsule truthfully (post-purge state is never presented as "nothing changed") | ✓ VERIFIED (gap closed, regression) | Post-purge arms 11190, 11206, 11215; `paintPhase` 11029/11070/11185; catch 11251-11261; capsule reset 11247-11250 |
| 9 | Paint always targets the current track and the current key (the selected real key of the active track) — never another track's script and never an invisible track's key | ✓ VERIFIED (gap closed, regression) | `stillOnTrack()` 11045-11049 used at 11072/11109; key-scoped `purgeAquarelleFrameScript(frame, keyId)` 11181; other-key anchored events survive (`aquarelleRecordState.ts:2944-2946`); `hasAquarelleScriptForKey` key-aware (truth 17) |
| 10 | Paint is direct (D-09 superseded 2026-12-17, commit `451af6bf0`): the dialog stamps immediately with no confirmation modal; Cmd/Ctrl+Enter gated on `!paintDisabled`; a scripted key is still purged on Paint (D-08) | ✓ VERIFIED | Dialog `requestPaint` 146-149 → `onPaint?.()`; no confirmation surface (dialog 736-763 direct-Paint tests; source free of `Paint over script?`/`paintScripted`/`confirmationOpen`); scripted branch 11163-11194 intact; CONTEXT D-09 superseded |
| 11 | After Paint the placement stays usable — transform/opacity untouched; repeated Paints (moved source or another image) accumulate on the same current key; a second Paint reads the updated key bytes from the physical render source | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Pure accumulation law passes (stamp tests); handler source pins re-read `getRotoPhysicalRenderSource` per Paint (`PhysicsPaintStudio.test.ts:3115-3125`) and call no transform/opacity setter (3127-3140); no runtime test executes a second Paint through the handler — see `behavior_unverified_items` |
| 12 | No brush path: stamp module strict import allowlist; handler never reaches tip/brush/dab/deposit/watercolor-engine; `deriveMask`/tip import untouched; no RGBA tip management | ✓ VERIFIED | Contract test (5 tests) passes; phase diff `34595e6be..HEAD` (14 app files) lists no tip/brush/engine files and no dependency manifest; handler-region forbidden identifiers pass |
| 13 | Paint availability decode readiness is a gated cache read, never a render-body decode trigger: a `useEffect` gated on `referenceDialogOpen.value && referencePaintVisibleInStudio` triggers the shared decode once for the current verdict bytes, publishes `{ bytes, status }` through a `useSignal` probe, and derives `referencePaintReferenceDecode` (ready when gate off, probe status when bytes match, else pending); a failed decode latches terminally so no decode/bump/re-render loop can arm (66-06 prohibition; efx-preact-reactivity rules 7-8) | ✓ VERIFIED (gap closed) | Studio 13050-13072: gate 13050, probe 13052, gated effect 13056-13067 (`getDecodedImage` 13058, `getDecodedImageStatus` 13059, guarded probe write 13060-13062, deps include `physicPaintVersion.value` 13067), derived 13068-13072; only `getDecodedImage(` call sites in Studio are 11063 (handler closure) and 13058 (gated effect); store latch 1775/1791 → no bump; source pins 3203-3223 pass |
| 14 | Store decode failure latch: a failed token in `_compositorDecodeFailed` returns null with no re-arm and no version bump; `getDecodedImageStatus` is a pure ready/pending/failed read; `reset()` and `registerReferenceSourceImage` with new bytes clear the latch (66-07 truth 1) | ✓ VERIFIED | `physicPaintStore.ts` 644 latch, 1775 terminal early return, 1791 add, 4230 failed status, 4792 reset guard, 4831 reset clear, 767 new-bytes delete; 4 behavioral tests `physicPaintStore.test.ts:3461-3530` pass |
| 15 | 66-07 constraint: `referencePaintPresentation.ts` keeps its single `./rasterKeyPresentation` import; the handler's call-time fail-closed guard is untouched; no new dependency or CSS/layout assertion is added (66-07 truth 4) | ✓ VERIFIED | presentation import line 12 only (contract import allowlist passes); handler guard pins pass; no manifest changes in range; new tests assert source tokens/props only |
| 16 | Key-scoped purge keeps the shared frame serial counter coherent: `purgeAquarelleFrameScript` deletes `aquarelleFrameSerialCounters` for the frame only when no same-frame non-Dry event survives; surviving other-key strokes keep their serials and the next stroke continues above them (66-08 truth 1) | ✓ VERIFIED | `aquarelleRecordState.ts:2962-2965`; behavioral test `aquarelleRecordState.purge.test.ts:234` pass (records key-b then key-a, purges key-a, survivor serial untouched, next stroke above) |
| 17 | Script ownership is key-aware: `hasAquarelleScriptForKey(frame, keyId)` is true only for a non-deleted same-frame stroke unanchored or anchored to `keyId`; `resolveFrameScriptOwner` delegates to it; `hasAquarelleScriptForFrame` unchanged (66-08 truth 2) | ✓ VERIFIED | `aquarelleRecordState.ts:3572-3583`, `frameScriptOwnership.ts:34-47`; 6 new key-aware tests in `frameScriptOwnership.test.ts` (13 total) + purge tests 118/126 pass |
| 18 | The Paint handler re-evaluates script ownership after the decode/encode awaits in both directions: `postEncodeScripted` compared against the pre-flush `scripted` value after `encodeWebpFrame` and before the scripted branch; mismatch reports "The key's script changed — nothing changed." and returns before any purge, CAS write or durable-base delete; the subsumed scripted-branch pre-purge re-check is removed (66-08 truth 3) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Code 11148-11156 (declaration 11152, guard 11153-11155) before payload 11157, scripted branch 11163, purge 11181, upsert 11211; source pins `PhysicsPaintStudio.test.ts:3019-3072` pass; no runtime test exercises a script change during the awaits (66-08 D3 `human_judgment: true`) — see `behavior_unverified_items` |
| 19 | 66-08 constraint: `hasAquarelleScriptForFrame` stays unchanged for its other consumers; no dependency, CSS/layout assertion or Phase 67 scope is added; the handler region keeps its no-brush contract identifiers (66-08 truth 4) | ✓ VERIFIED | `aquarelleRecordState.ts:3554-3561` untouched; contract test passes; diff lists no manifest/CSS changes; `hasAquarelleScriptForFrame` tests unchanged (purge.test.ts 254-300) |
| 20 | Successful Paint refreshes the displayed key base and the repaint merge base (prior deferred CR-02; now fixed in-phase at `5dd16c314`): the live aquarelle sheet session ends, the display/repaint base reloads from the committed stamped bytes and `physicPaintVersion` bumps after the CAS write, so the canvas shows the stamped key and subsequent strokes keep it | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Code 11233-11246 after commit 11211 and before capsule 11250 (`aquarelleResetSheetRef.current?.()` 11233, `loadCachedRotoReferenceFrame(frame, previewBasePort, undefined, true, generation, bytes)` 11244, `physicPaintVersion.value++` 11245); source pins `PhysicsPaintStudio.test.ts:3074-3104` pass; no runtime test observes the rendered result — see `behavior_unverified_items` |

**Score:** 17/20 truths verified (3 present, behavior-unverified)

> **Note on the prior deferred item:** the prior report deferred CR-02 (displayed-base/repaint-base refresh) to Phase 67. Commit `5dd16c314` implements it in-phase; it is verified here as truth 20 (present + wired, behavior not runtime-exercised). No deferred items remain.

### Deferred Items

None — the prior deferred CR-02 item (addressed_in Phase 67) is now fixed in-phase (`5dd16c314`) and appears as truth 20.

### Advisory (New Scope, Unevidenced)

New-scope findings from the 2026-12-17 deep review (`66-REVIEW.md`, `critical: 0, warning: 2, info: 2`) with no deterministic evidence — reported, not blocking, do not revert a completed must-have. The disposition record (`66-REVIEW-DISPOSITION.md`) still lists the older-round IDs (CR-01..CR-05, IN-03) as `open` (recorded, not yet triaged); the current review confirms those were fixed by 66-07/66-08/the live-UAT fixes. IN-01 and IN-02 (info-level accuracy notes) are recorded under Anti-Patterns Found.

| # | Finding | Category | Why Advisory |
| --- | --- | --- | --- |
| 1 | WR-01: terminal decode-failure latch cannot recover for re-registered same bytes and poisons every `_compositorDecode` consumer | other | new-scope warning, no deterministic evidence; the must-have truth (66-07 truth 1) is satisfied — same-bytes recovery is an uncovered edge case |
| 2 | WR-02: capture flush gate opens against the active track, not the capture's session track — residual 6 s stall on session/active track divergence | other | new-scope warning, no deterministic evidence; review notes it is not a regression versus the old ordering |

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` | shared prefilter sampler + transmittance helper + straight-alpha compositor + key rasterizer | ✓ VERIFIED | 259 lines; `composeStampPixels` 93-138, `keyPixelsToTransmittance` 153-173, `renderReferenceStampPixels`; wired (Studio import 86, ghost import); 27 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` | shared placement helper; bounds/handles derive from it | ✓ VERIFIED | 243 lines; unchanged since prior pass; 14 tests pass |
| `app/src/components/physic-paint/view/referencePaintPresentation.ts` | ordered availability resolver + locked strings + tri-state decode | ✓ VERIFIED | 69 lines; 12 reasons; failed 58 / pending 59; single import `./rasterKeyPresentation` 12; 16 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | Paint button, shortcut, direct Paint (D-09 superseded), disabled gating | ✓ VERIFIED | 306 lines; `requestPaint` 146-149, `paintDisabled` 76, `paintReason` 143, button 295-299; no confirmation surface; 44 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` | ghost via shared placement + prefiltered sampler, decode-once | ✓ VERIFIED | 92 lines; unchanged since prior pass; 16 tests pass |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Paint handler + availability wiring + gated decode probe | ✓ VERIFIED | Handler 11022-11265; gated probe 13050-13072; post-encode re-check 11152-11156; CR-02 refresh 11233-11246 |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | key-scoped `purgeAquarelleFrameScript(frame, keyId?)` + key-aware ownership | ✓ VERIFIED | 3622 lines; survivor serial check 2962-2965; `hasAquarelleScriptForKey` 3572-3583; `hasAquarelleScriptForFrame` 3554-3561 unchanged |
| `app/src/components/physic-paint/view/frameScriptOwnership.ts` | key-aware `resolveFrameScriptOwner` | ✓ VERIFIED | 48 lines; imports `hasAquarelleScriptForKey` 20; delegation 34-47; 13 tests pass |
| `app/src/stores/physicPaintStore.ts` | terminal decode latch + pure `getDecodedImageStatus` | ✓ VERIFIED | 6507 lines; latch 644, terminal return 1775, add 1791, status 4230, reset 4792/4831, new-bytes delete 767 |
| `app/src/components/physic-paint/physicsPaintStudio.css` | full-width primary Paint button rule | ✓ VERIFIED | `.physics-paint-photo-reference-paint` `width: 100%` + `:disabled` unchanged since prior pass |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | no-brush contract | ✓ VERIFIED | 5 tests pass |
| `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | key-scoped purge + survivor serial tests | ✓ VERIFIED | 23 tests pass |
| `app/src/components/physic-paint/view/frameScriptOwnership.test.ts` | ownership predicate tests | ✓ VERIFIED | 13 tests pass (6 key-aware) |
| `app/src/stores/physicPaintStore.test.ts` | decode latch behavior tests | ✓ VERIFIED | 147 tests pass (incl. `66-07 decode failure latch and decode status` 3461-3530) |

### Key Link Verification

`verify key-links`/`verify artifacts` literal heuristics cannot see the relative imports and port-based wiring here (same as the prior pass); manual trace confirms all links are connected.

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | direct Paint: `requestPaint` → `onPaint` → `referencePaintImplRef.current` | WIRED | dialog 146-149, 163-167, 295-299; Studio bundle 13119; handler 11022 |
| PhysicsPaintStudio.tsx | useRotoFramePersistenceCoordinator.ts | `upsertCachedFrame(payload, ..., keyId, expectedContentRevision, trackId)` | WIRED | call 11211; revision 11095/11188/11196; coordinator CAS preflight |
| PhysicsPaintStudio.tsx | physicsPaintReferenceStamp.ts / webpFrameCodec.ts | `decodeWebpFrame` 11118, `keyPixelsToTransmittance` 11141, `composeStampPixels` 11142, `encodeWebpFrame` 11143 | WIRED | import 86 |
| PhysicsPaintReferenceGhost.ts | PhysicsPaintReferenceTransform.ts + physicsPaintReferenceStamp.ts | shared placement + shared sampler | WIRED | unchanged since prior pass |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | availability + disabled props | WIRED | Studio availability block 13027-13122 → bundle → dialog 76/143 |
| Studio availability block | referencePaintPresentation.ts | reactive resolver | WIRED | `resolveReferencePaintPresentation` 13077-13088; memo dep `referencePaintReferenceDecode` 13105 |
| Studio gated effect | physicPaintStore.ts | `getDecodedImage` 13058 + `getDecodedImageStatus` 13059 | WIRED | inside gated `useEffect` 13056-13067; dep `physicPaintVersion.value` 13067; only other call site 11063 (handler closure) |
| physicPaintStore.ts | referencePaintPresentation.ts | `DecodedImageStatus` union ≡ `ReferenceDecodeStatus` | WIRED | store 646 / presentation 32; no store-to-view import |
| PhysicsPaintStudio.tsx | aquarelleRecordState.ts + frameScriptOwnership.ts | `purgeAquarelleFrameScript(frame, keyId)` 11181; `resolveFrameScriptOwner` 11056 / 11076 / 11152 | WIRED | frameScriptOwnership 20/47 delegates to `hasAquarelleScriptForKey` |
| aquarelleRecordState.ts | aquarelleRecordState.purge.test.ts | survivor-serial test | WIRED | test at line 234 |
| referencePaintPresentation.ts | rasterKeyPresentation.ts | single value import | WIRED | line 12 (contract import allowlist passes) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | `paintAvailability` | Studio `referenceDialogPropsMemo` from live signals (photoReference, cell, render source, decode probe status, playback/lock switches) | Yes | ✓ FLOWING |
| PhysicsPaintReferenceGhost.ts | `image`, `placement` | `physicPaintStore.getDecodedImage(decision.verdict.bytes)`; `resolveReferenceDrawPlacement(...)` | Yes | ✓ FLOWING |
| referencePaintPresentation.ts | resolver inputs | pure function of availability inputs (incl. `referenceDecodeStatus` from the probe) | N/A (pure) | ✓ FLOWING |
| physicsPaintReferenceStamp.ts | stamp pixels | pure canvas raster + `keyPixelsToTransmittance` + pure compositor from decoded image | N/A (pure) | ✓ VERIFIED |
| PhysicsPaintStudio.tsx (Paint handler) | `verdict`, `image`, `keyBytes`, `canonicalContentRevision`, `renderSource`, `keyTransmittance` | `getReferenceSourceFrameVerdict`, `getDecodedImage`, post-flush `getRotoPhysicalRenderSource(...).renderedFrame.bytes`, `getRotoPhysicalContentRevision`, `decodeWebpFrame` | Yes (real store data, read post-flush) | ✓ FLOWING |
| PhysicsPaintStudio.tsx (availability block) | `referencePaintReferenceDecode` | probe `useSignal` written only inside the gated effect from `getDecodedImageStatus`; derived value matches probe bytes to verdict bytes | Yes (store status) | ✓ FLOWING |
| physicPaintStore.ts | `_compositorDecodeFailed` latch + `getDecodedImageStatus` | real decode promise settle (`_compositorDecode` 1775/1791); `frameLru` ready check | Yes (behavioral tests) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Phase 66 test files (10 files) | `cd app && pnpm exec vitest run` on the 10 Phase-66 test files (Studio, dialog, presentation, ghost, transform, stamp, stamp contract, purge, frameScriptOwnership, physicPaintStore) | 10 files passed, 815 tests passed (Studio 510, dialog 44, store 147, stamp 27, purge 23, presentation 16, ghost 16, transform 14, ownership 13, contract 5) | ✓ PASS |
| TypeScript | `cd app && pnpm exec tsc --noEmit` | exit 0 | ✓ PASS |
| Decision coverage | `gsd_run query check.decision-coverage-verify .planning/phases/66-reference-placement-paint-stamp .planning/phases/66-reference-placement-paint-stamp/66-CONTEXT.md` | `{ skipped: false, blocking: false, total: 17, honored: 17, not_honored: [] }` | ✓ PASS |
| Repeat Paint / post-encode ownership re-check / canvas refresh | — | Studio cannot mount in the node suite; source pins + pure-law tests only | ? SKIP (routed to `behavior_unverified_items`) |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| — | — | N/A — no probes declared or implied by PLAN/SUMMARY/validation criteria | N/A |

### Requirements Coverage

All six Phase 66 IDs are covered; none orphaned.

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| PROJ-03 | 66-01, 66-04 | Placement; preview = render: ghost shows exactly what Paint will stamp | ✓ SATISFIED | Truth 1; shared placement + prefiltered sampler; ghost/transform tests pass |
| PROJ-04 | 66-01, 66-02, 66-03, 66-05, 66-06, 66-07, 66-08 | Paint button stamps the placed image into the current track's current key image honoring transform, opacity, alpha | ✓ SATISFIED (behavior-unverified items routed to human: truths 18, 20) | Truths 2, 5-8, 10, 13, 14, 17, 18, 20; prior CR-01/CR-02/CR-03/CR-05 closed; CR-02 display refresh fixed in-phase |
| PROJ-05 | 66-01, 66-03, 66-05 | After Paint placement stays usable; repeated Paints accumulate on the same key | ? NEEDS HUMAN (truth 11 behavior-unverified; pure accumulation law passes) | `composeStampPixels` law tests pass; handler source pins; no runtime handler test |
| PROJ-06 | 66-02, 66-05, 66-06, 66-07, 66-08 | Always the current track and current key; disabled with a visible reason when no current key | ✓ SATISFIED (behavior-unverified item routed to human: truth 18) | Truth 3 (12 reasons incl. tri-state decode), truth 9 targeting, truth 17 key-aware ownership |
| PROJ-07 | 66-01, 66-03, 66-05, 66-08 | Composite law: source-over at key resolution, alpha = source alpha × opacity, straight alpha, transparent texels untouched, deterministic | ✓ SATISFIED | Truth 4; transmittance + composite tests pass; truth 16 survivor serial counter |
| PROJ-12 | 66-01, 66-03, 66-05, 66-06, 66-07, 66-08 | No brush path: no engine dab/deposit, no tip changes, no RGBA tip management | ✓ SATISFIED | Truths 12, 15, 19; contract tests pass; diff lists no tip/brush/engine files |

**Orphaned requirements:** none. All six Phase 66 IDs (PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12) appear in plan `requirements` frontmatter (66-01: PROJ-03/04/05/07/12; 66-02: PROJ-06/04; 66-03: PROJ-04/05/07/12; 66-04: PROJ-03; 66-05: PROJ-04/05/06/07/12; 66-06: PROJ-04/06/12; 66-07: PROJ-04/06/12; 66-08: PROJ-04/06/07/12) and in `REQUIREMENTS.md` mapped to Phase 66 (coverage 13/13 mapped, 0 unmapped).

### Prohibitions Check (66-07 / 66-08; prior-pass prohibitions regression-checked)

Plans declare `prohibitions` as plain strings (no per-item `verification` tier).

| Plan | Prohibition | Result | Evidence |
| --- | --- | --- | --- |
| 66-07 | Never call `physicPaintStore.getDecodedImage` (or any decode kick) from the Studio render body | ✓ HOLDS | Only `getDecodedImage(` sites are 11063 (handler closure) and 13058 (inside the gated useEffect); source pin 3203-3223 passes |
| 66-07 | Never add a new import to `referencePaintPresentation.ts` beyond `./rasterKeyPresentation` | ✓ HOLDS | Import line 12 only; contract test passes |
| 66-07 | Never weaken or change the handler's call-time fail-closed guards | ✓ HOLDS | 11023-11066 intact; Studio guard pin passes |
| 66-07, 66-08 | Never add a new npm, pip or cargo dependency | ✓ HOLDS | Diff `34595e6be..HEAD` lists no package.json / Cargo.toml |
| 66-07, 66-08 | Never assert CSS or layout in tests | ✓ HOLDS | New tests are source pins / value tests |
| 66-07, 66-08 | Never implement Phase 67/68 scope (the displayed-base / repaint-base refresh stays deferred to Phase 67) | ✓ HOLDS for 66-07/66-08 | The two plans added no Phase 67/68 scope; the later live-UAT fix `5dd16c314` implements the deferred CR-02 refresh in-phase (truth 20), deliberately after the plans |
| 66-08 | Never change the frame-only semantics of `hasAquarelleScriptForFrame` | ✓ HOLDS | `aquarelleRecordState.ts:3554-3561` untouched; its tests unchanged |
| 66-08 | Never drop the frame serial counter while same-frame non-Dry strokes survive | ✓ HOLDS | 2962-2965; behavioral test 234 passes |
| 66-08 | Never weaken the handler's call-time fail-closed guards or the purge-zero stale guard | ✓ HOLDS | 11181-11184 kept; pins 3065-3071 pass |
| prior-pass | (all 66-01..66-06 prohibitions verified in the prior pass) | ✓ HOLDS (regression) | Prior exceptions (render-body decode, WR-02 unscripted re-check, WR-01 serial counter, WR-01 ownership) are all closed; no-brush/dep/CSS/guard prohibitions re-checked via contract test and diff |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` | PROJ-04, PROJ-07 | 27 | 0 | No | Value (pixel laws incl. transmittance) | ✓ PASS |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | PROJ-12 | 5 | 0 | No | Value (import allowlist) | ✓ PASS |
| `app/src/components/physic-paint/view/referencePaintPresentation.test.ts` | PROJ-06 | 16 | 0 | No | Value (resolver, tri-state) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` | PROJ-03 | 16 | 0 | No | Value (shared placement) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.test.ts` | PROJ-03 | 14 | 0 | No | Value (placement) | ✓ PASS |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` | PROJ-04, PROJ-06 | 44 | 0 | No | Behavioral + source pins | ✓ PASS |
| `app/src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | PROJ-04 | 23 | 0 | No | Value (purge behavior incl. survivor serial) | ✓ PASS |
| `app/src/components/physic-paint/view/frameScriptOwnership.test.ts` | PROJ-04, PROJ-06 | 13 | 0 | No | Value (ownership predicate) | ✓ PASS |
| `app/src/stores/physicPaintStore.test.ts` | PROJ-04, PROJ-06 | 147 | 0 | No | Value (latch/status behavior) | ✓ PASS |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | PROJ-04, PROJ-05, PROJ-06 | 510 | 0 | No | Source-string pins only for the handler/availability | ✓ PASS (handler behavior not runtime-exercised) |

**Disabled tests on requirements:** 0 → no blocker.
**Circular patterns detected:** 0 → no blocker.
**Insufficient assertions:** 1 (Studio handler behavior is pinned by source strings; the runtime handler path and rendered result remain unexercised) → WARNING, basis for the 3 `behavior_unverified_items`.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `app/src/stores/physicPaintStore.ts` | 762-770 | Same-bytes re-registration early-returns without clearing the incoming token's decode-failure latch (66-REVIEW WR-01) | ⚠️ Warning | A transient decode failure is permanent for the session for those bytes (preview never draws; export waits 30 s then exports blank; availability stays "could not be decoded" even after re-selecting the same source). Recorded in advisory; no failing test |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 10908 | `flushLivePixels(appFrame)` passes no trackId; resolves the active track while the capture is keyed to the session track (66-REVIEW WR-02) | ⚠️ Warning | Residual 6000 ms quiescence stall on the documented session/active-track divergence; not a regression vs the old ordering. Recorded in advisory; no failing test |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 13064-13066; `PhysicsPaintStudio.test.ts` 3203 | "narrow leaf subscription, never the Studio root" comment/test title inaccurate (66-REVIEW IN-01) | ℹ️ Info | Root already reads `physicPaintVersion.value` at 11806 and the probe at 13070-13071; no functional bug (latch terminates retries) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 2074, 2136, 4029, 4973, 8470, 10503, 11312 | Frame-only `hasAquarelleScriptForFrame` remains at key-context gates (66-REVIEW IN-02) | ℹ️ Info | Disagrees with key-aware ownership on runtime-created multi-key same-frame anchors (pruned on restore/remap); no must-have truth affected |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11152-11156 | Post-encode ownership re-check covered only by source pins | ℹ️ Info | Behavior-dependent truth 18 routed to human verification |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11233-11246 | CR-02 refresh (sheet reset + reload + bump) covered only by source pins | ℹ️ Info | Behavior-dependent truth 20 routed to human verification |

Debt-marker scan (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) over the changed implementation files: **0 markers found** (the `PLACEHOLDER` hits are the pre-existing constant name `AQUARELLE_PLACEHOLDER_MAX_BYTES`). No stubs, no orphaned artifacts, no hardcoded placeholder data.

### Decision Coverage

All 17 trackable CONTEXT.md decisions are honored by shipped artifacts (`check.decision-coverage-verify` → `{ skipped: false, blocking: false, total: 17, honored: 17, not_honored: [] }`). D-09 is honored per its 2026-12-17 supersession (direct Paint).

### Human Verification Required

The following items need live Studio testing (the node suite cannot mount Studio). Items 1-3 are the behavior-unverified truths; items 4-7 are the 66-VALIDATION manual-only checks plus the 66-07 D3 live-decode check.

#### 1. Repeat Paint accumulation on the same key (truth 11)

**Test:** In Studio, place the reference, click Paint, move the reference (or pick another image), click Paint again.
**Expected:** The second Paint composites onto the first stamped pixels and the reference transform/opacity controls are unchanged.
**Why human:** The node suite cannot mount Studio; handler tests are source-string pins and the pure tests only prove `composeStampPixels`' accumulation law. No runtime test executes a second Paint through the handler.

#### 2. Post-encode script ownership re-check during the Paint awaits (truth 18)

**Test:** Start a Paint on a real key; while the decode/encode awaits are in flight, end a stroke on that key (or otherwise change the key's script between the pre-flush snapshot and the post-encode check).
**Expected:** Paint aborts with "The key's script changed — nothing changed." and leaves key bytes, script state and durable bases untouched.
**Why human:** Ordering invariant across async IPC awaits; only source pins cover the declaration, the both-direction guard and its position (66-08 D3 `human_judgment: true`).

#### 3. Displayed key base and repaint merge base refresh after a successful Paint (truth 20 / CR-02)

**Test:** Design a real key, click Paint, then draw a subsequent stroke and scrub/playback/re-render.
**Expected:** The canvas shows the stamped key right after Paint; the next stroke merges over the stamped pixels; reload/re-render keeps the stamped key.
**Why human:** The CR-02 refresh (sheet reset 11233, reload 11244, version bump 11245) is only source-pinned; the rendered result needs live Studio.

#### 4. Decode-failure latch live behavior (66-07 D3)

**Test:** With an undecodable reference source, open the Photo Reference dialog and watch Studio; then use a normal source.
**Expected:** One decode attempt, no decode/re-render spin, Paint shows "Reference image could not be decoded"; the button enables once a normal shared decode settles.
**Why human:** Store latch is unit-tested, but the live Studio effect/probe behavior is a UI surface (66-07 D3 `human_judgment: true`).

#### 5. Paint footer button appearance and native disabled titles (66-VALIDATION manual-only)

**Test:** Open Studio → Photo Reference dialog; inspect the full-width Paint footer button in each disabled state.
**Expected:** Full-width primary Stamp button after the actions row; native disabled attribute with the locked title (no standing warning line).
**Why human:** Visual/live surface.

#### 6. Scripted-key direct Paint (D-09 superseded; 66-VALIDATION manual-only)

**Test:** Paint a scripted key.
**Expected:** Stamps immediately with no confirmation modal; the key's script is silently purged.
**Why human:** Live Studio surface.

#### 7. Ghost preview = rendered stamp at any zoom (66-VALIDATION manual-only)

**Test:** Zoom in/out with the ghost visible.
**Expected:** The ghost matches the stamped result at any zoom.
**Why human:** Visual/live surface.

### Gaps Summary

No gaps remain. Gap-closure plans 66-07 and 66-08 closed all three prior gaps: (1) the render-body decode probe (prior truth 13) is replaced by a gated `useEffect` probe driven by `physicPaintVersion` with a terminal per-token decode-failure latch and a pure `getDecodedImageStatus` read, plus a distinct failed availability reason; (2) script ownership is now key-aware through `hasAquarelleScriptForKey`/`resolveFrameScriptOwner` and the Paint handler re-checks it after the encode in both directions before any purge/CAS/durable-base delete; (3) the key-scoped purge keeps the frame serial counter while same-frame non-Dry survivors remain. The prior deferred CR-02 display/repaint-base refresh is fixed in-phase (`5dd16c314`) and the D-09 confirmation was superseded by direct Paint (`451af6bf0`). All 10 Phase-66 test files (815 tests) pass, `tsc --noEmit` exits 0, decision coverage is 17/17, and no debt markers or blockers were found.

Three truths remain present-but-behavior-unverified (truths 11, 18, 20): the code is present and wired and the source pins pass, but the Studio cannot mount in the node suite and no runtime test exercises the repeat Paint path, the post-encode ownership race, or the post-Paint canvas refresh. They route to human verification (with the 66-VALIDATION manual-only checks), so the status is `human_needed` rather than `passed`. Two new-scope warnings from the 2026-12-17 deep review (WR-01 same-bytes latch recovery; WR-02 flush-gate track mismatch) have no deterministic evidence and are recorded as advisory, not gaps.

---

_Verified: 2026-12-17T10:51:21Z_
_Verifier: Claude (gsd-verifier)_
