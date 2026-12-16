---
phase: 66-reference-placement-paint-stamp
verified: 2026-12-16T17:12:41Z
status: gaps_found
score: 7/12 must-haves verified
covered_files:
  - .planning/phases/66-reference-placement-paint-stamp/66-01-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-01-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-02-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-02-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-03-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-03-SUMMARY.md
  - .planning/phases/66-reference-placement-paint-stamp/66-04-PLAN.md
  - .planning/phases/66-reference-placement-paint-stamp/66-04-SUMMARY.md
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
  - app/src/components/physic-paint/view/rasterKeyPresentation.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  - app/src/components/physic-paint/view/referencePaintPresentation.ts
covered_digest: "v4:sha256:f9b6fc4e989d4db4b999ef59978e295baa9f4b549507e28aa215dbebf2de608f"
behavior_unverified: 1
overrides_applied: 0
gaps:
  - truth: "Paint composes the key's current raster: pending live pixels are flushed before the key bytes and content revision are read (scripted branch must not overwrite flushed pixels; scriptless branch must not drop pending live pixels)"
    status: failed
    reason: "CR-05 (still present at HEAD; disposition open). The handler reads renderSource/keyBytes (PhysicsPaintStudio.tsx:11053-11063) and canonicalContentRevision (11064-11068) and composes/encodes the stamp (11071-11085) before any flush. The scripted branch then awaits flushAquarellePixels(frame) (11099), which commits pending captures, and reads postPurgeContentRevision (11123-11128) — accepting the post-flush revision — while payload.bytes were built from the pre-flush key bytes, so the CAS write at 11141 overwrites the just-flushed pixels. The scriptless branch never flushes, so pending/in-flight capture transactions race Paint's CAS/upsert and their live pixels are silently dropped on revision mismatch (or Paint's own upsert fails)."
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "Reference-paint handler reads the key raster/revision and composes the stamp (11053-11085) before flushAquarellePixels (11099)"
    missing:
      - "Await flushAquarellePixels(frame) before reading getRotoPhysicalRenderSource/getRotoPhysicalContentRevision and composing the stamp for both branches, then re-validate the edit target and read the key bytes/revision"
      - "Or gate the scriptless branch on pending live pixels and abort/wait instead of racing capture transactions"
  - truth: "Scripted-key Paint completes after a flush commit: stillValid() validates the semantic edit target, and the purge/durable-base ordering ends with the scanned pixels written as the key payload"
    status: failed
    reason: "CR-01 (disposition open). stillValid() (PhysicsPaintStudio.tsx:11094-11098) returns false when launchContextRef.current !== launch. Every committed capture/transaction during flushAquarellePixels routes through upsertCachedFrame, which calls publishCurrentDocument on route.ok (useRotoFramePersistenceCoordinator.ts:637); publishCurrentDocument spreads a fresh launch object (508-512) and Studio's setLaunchContext writes launchContextRef.current synchronously inside the Preact updater (PhysicsPaintStudio.tsx:1056-1059). Whenever the flush commits anything — the normal scripted-key case with settling strokes — stillValid() is false and scripted Paint aborts with 'The current key changed — nothing changed.'"
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "11029, 11094-11098: stillValid() compares launch-context object identity"
      - path: "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts"
        issue: "508-512, 637: publishCurrentDocument creates a new launch object on every committed capture/transaction"
    missing:
      - "Compare semantic edit-target fields in stillValid() (layerId, operationId, startFrame, studioActiveTrackId(), aquarelleSessionTrackIdRef, live cell keyId, content revision), mirroring stillOnEditTarget at PhysicsPaintStudio.tsx:8634-8642"
  - truth: "Every failed guard leaves key bytes, script state and live buffers unchanged and reports an error capsule truthfully (post-purge state is never presented as 'nothing changed')"
    status: failed
    reason: "CR-03 (disposition open). After purgeAquarelleFrameScript(frame) (PhysicsPaintStudio.tsx:11117) and the durable-base deletes (11121-11122), four failure arms still call reportNothingChanged('... nothing changed.'): postPurgeContentRevision null (11123-11127), CAS mismatch (11130-11140), upsertCachedFrame false (11142-11145) and catch (11149-11151) — although the in-memory script is gone, durable bases are deleted, applyFrameModuleState (11146) did not run and persistAfterPurge (11147) is skipped (session/disk divergence). The preview clear/reload (11108-11116) also runs before the purge-zero check (11117), so that branch's 'nothing changed' is not true either. CR-02: a track switch during the awaits purges the incoming track's script (purgeAquarelleFrameScript is frame-keyed only, aquarelleRecordState.ts:2927-2948) and commits into the outgoing track's key. WR-02: the catch-all overwrites the specific flush-refusal message and claims nothing changed after partial commits."
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "11094-11151: purge + durable-base deletes precede the fallible CAS/upsert; failure arms report nothing changed; no track guard; catch-all replaces the flush message"
      - path: "app/src/components/physic-paint/view/aquarelleRecordState.ts"
        issue: "2927-2948: purgeAquarelleFrameScript matches only event.playFrame, with no track/key filter"
    missing:
      - "Reorder: commit the stamped payload first and run purge/durable-base deletes/applyFrameModuleState/persistAfterPurge only after the CAS commit succeeds — or, if the order is kept, persist/republish immediately after purge and never use 'nothing changed' copy once the purge has run"
      - "Preserve the thrown flush-refusal message in the catch path instead of overwriting it with 'Painting the key failed — nothing changed.'"
      - "Re-check the live edit target (studioActiveTrackId() and aquarelleSessionTrackIdRef.current, mirroring stillOnEditTarget 8634-8642) after every await and before purge/commit; scope the purge to the captured track/key or restore the snapshot on abort"
  - truth: "Paint always targets the current track and the current key (the selected real key of the active track) — never another track's script and never an invisible track's key"
    status: failed
    reason: "CR-02 (disposition open). The handler captures trackId at launch (PhysicsPaintStudio.tsx:11034) for the cell lookup and the CAS write, but the scripted branch never re-validates the active track/session after its awaits. A track switch during decode/encode/flush does not replace launchContext; stillValid() stays true, the handler clears/reloads the NEW track's live sheet (11108-11115), purges the incoming track's same-frame script via the frame-keyed purgeAquarelleFrameScript (11117), and commits the stamp into the outgoing track's key (11141 with the captured trackId)."
    artifacts:
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "11094-11098, 11108-11141: no studioActiveTrackId()/aquarelleSessionTrackIdRef re-validation after awaits"
    missing:
      - "Require studioActiveTrackId() === trackId and aquarelleSessionTrackIdRef.current in {null, trackId} after every await and before the purge/commit (mirroring stillOnEditTarget at 8634-8642)"
deferred:
  - truth: "Successful Paint refreshes the displayed key base and the repaint merge base so the canvas shows the stamped key and subsequent strokes keep it"
    addressed_in: "Phase 67"
    evidence: "CR-04 (open) is covered by Phase 67's goal — 'the stamped key image is the committed projection that reopening, re-render and subsequent strokes keep ... and the key's sheet signature/cache invalidates on Paint so live, playback and re-render agree' — SC2 ('subsequent strokes keep it') and SC3 ('live, playback and re-render agree on the stamped key'). 66-03's own prohibition also defers Phase 67 cache invalidation here."
behavior_unverified_items:
  - truth: "After Paint the placement stays usable — transform and opacity untouched; moving the source and Painting again, or picking another image and Painting, accumulates every projection on the same current key; a second Paint reads the updated key bytes from the physical render source"
    test: "In Studio, place the reference, click Paint, move the reference (or pick another image), click Paint again; confirm the second Paint composites onto the first stamped pixels and that the reference transform/opacity controls are unchanged"
    expected: "The second stamped payload equals composeStampPixels(previousKeyPixels, newSourcePixels, keyWidth, keyHeight, opacity) and the transform/opacity/visible values are identical before and after both Paints"
    why_human: "The node suite cannot mount Studio: the Studio tests are source-string pins (PhysicsPaintStudio.test.ts:2915-2950) and the pure tests only prove composeStampPixels' accumulation law. No runtime test executes the second Paint through getRotoPhysicalRenderSource -> renderReferenceStampPixels -> composeStampPixels -> encodeWebpFrame -> upsertCachedFrame. Scripted-key repeat is additionally blocked by the CR-01 failure in gaps."
---

# Phase 66: Reference Placement & Paint Stamp Verification Report

**Phase Goal:** Users place the imported source with the existing reference tools — move, resize, rotate via the transform handles, transparency via the overlay opacity — with the ghost showing exactly what Paint will stamp; the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring transform, overlay opacity and image alpha, and the placement stays usable so repeated Paints accumulate on the same key — with no brush path anywhere in the flow.
**Verified:** 2026-12-16T17:12:41Z
**Status:** gaps_found
**Re-verification:** No — initial verification (no previous VERIFICATION.md)
**Branch / HEAD:** `gsd/phase-66-reference-placement-paint-stamp` at `ddb179b99`

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Existing reference tools place the source (handles + overlay opacity) and the ghost shows exactly what Paint will stamp — one shared placement helper and one prefiltered sampler; ghost decodes once; `shouldDrawReferenceGhost` unchanged | ✓ VERIFIED | `PhysicsPaintReferenceTransform.ts:40 resolveReferenceDrawPlacement` (bounds/handles derive from it); `physicsPaintReferenceStamp.ts:54/175/211`; `PhysicsPaintReferenceGhost.ts:80-91` uses `getDecodedImage` + `resolveReferenceDrawPlacement` + `drawReferencePlacement`; 16 ghost + 21 stamp + 14 transform tests pass |
| 2 | Paint footer button: full-width primary after the actions row, lucide Stamp icon + "Paint" label; Cmd/Ctrl+Enter; native `disabled` + locked title "No source imported" while no source | ✓ VERIFIED | `PhysicsPaintPhotoReferenceDialog.tsx:394-403`, keydown 210-222; `physicsPaintStudio.css:7768-7795` (`width: 100%`, `:disabled`); dialog 54 tests pass |
| 3 | Paint availability resolves reactively from live state with the 10 exact locked reasons; enabled only for a valid current real key; native disabled + title only, no standing warning line; call-time re-validation kept | ✓ VERIFIED | `referencePaintPresentation.ts` (62 lines, ordered resolver, 8 constants + READY/MUTATION from `rasterKeyPresentation`); Studio wiring 12916-12987; dialog 394-403; presentation 14 tests pass. Warning WR-01: decode readiness is not part of the matrix (first click on an enabled button can fail) |
| 4 | Composite law and identities: shared placement; source-over at key resolution with alpha = source alpha × overlay opacity; straight alpha; transparent texels leave key pixels untouched; clipped to key bounds; opacity 0 byte-identical; same inputs ⇒ identical pixels; no Paint ⇒ key byte-identical | ✓ VERIFIED | `physicsPaintReferenceStamp.ts:93-138 composeStampPixels`, `211-224 renderReferenceStampPixels`; pure tests at `physicsPaintReferenceStamp.test.ts:138/153/288-360` pass; the only reference-paint key write site is Studio 11141 behind the Paint action; placement/ghost paths write no key bytes |
| 5 | Paint stamps the placed image into the current track's current key via the wired pure raster pipeline (decodeWebpFrame → resolveReferenceDrawPlacement at key zoom → renderReferenceStampPixels → composeStampPixels → encodeWebpFrame → CAS upsert with canonical content revision) | ✓ VERIFIED | `PhysicsPaintStudio.tsx:11053-11086`, `11141`; canonical revision `getRotoPhysicalContentRevision` 11064/11123 (not rasterRevision); coordinator CAS preflight 541-570; store `updateRotoPhysicalRealKeyPayload` 5956-5995; handler contract test passes |
| 6 | Paint composes the key's current raster: pending live pixels are flushed before the key bytes and content revision are read (scripted: no overwrite of flushed pixels; scriptless: no dropped pending live pixels) | ✗ FAILED | CR-05 — key bytes/revision read at 11053-11068 and stamp composed at 11071-11085 before `flushAquarellePixels(frame)` at 11099; scripted branch accepts the post-flush revision (11123-11128) and writes pre-flush bytes; scriptless branch never flushes |
| 7 | Scripted-key Paint completes after a flush commit: `stillValid()` validates the semantic edit target; purge/durable-base ordering ends with scanned pixels written as the key payload | ✗ FAILED | CR-01 — `stillValid()` at 11094-11098 compares launch-context object identity; `publishCurrentDocument` (coordinator 508-512, 637) spreads a fresh launch object on every flush commit; scripted Paint aborts with "The current key changed — nothing changed." |
| 8 | Every failed guard leaves key bytes, script state and live buffers unchanged and reports an error capsule truthfully (post-purge state never presented as "nothing changed") | ✗ FAILED | CR-03 — four failure arms after purge (11123-11127, 11130-11140, 11142-11145, catch 11149-11151) report "nothing changed" after the script was purged and durable bases deleted; preview clear/reload precedes the purge-zero check (11108-11117); CR-02 track switch purges another track's script; WR-02 catch-all replaces the flush-refusal message |
| 9 | Paint always targets the current track and the current key (selected real key of the active track) — never another track's script or key | ✗ FAILED | CR-02 — scripted branch never re-checks `studioActiveTrackId()` / `aquarelleSessionTrackIdRef`; `purgeAquarelleFrameScript` is frame-keyed only (`aquarelleRecordState.ts:2927-2948`); a switch during awaits purges the incoming track's script and commits into the outgoing track's key |
| 10 | Scripted-key Cancel-first confirmation: "Paint over script?" with Cancel focused first; Escape closes only the confirmation; Tab cycles; Cmd/Ctrl+Enter ignored while open; resets when `paintScripted` is false or target key changes; scriptless keys stamp immediately | ✓ VERIFIED | `PhysicsPaintPhotoReferenceDialog.tsx:86-92, 121-129, 185-203, 225-272`; dialog 54 tests + Studio confirmation pins pass. Warning IN-03: availability changes while open are not observed |
| 11 | After Paint the placement stays usable — transform/opacity untouched; repeated Paints (moved source or another image) accumulate on the same current key; a second Paint reads updated key bytes from the physical render source | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Pure accumulation law passes (`physicsPaintReferenceStamp.test.ts:212-226, 288-360`); handler source pins assert `getRotoPhysicalRenderSource` is re-read on every Paint and no transform/opacity setter is called (`PhysicsPaintStudio.test.ts:2915-2950`); no runtime test executes a second Paint through the handler |
| 12 | No brush path: stamp module strict import allowlist; handler never reaches tip/brush/dab/deposit/watercolor-engine; `deriveMask`/tip import untouched; no RGBA tip management | ✓ VERIFIED | `physicsPaintReferenceStampContract.test.ts` passes (5 tests); phase diff touches 15 reference-paint files only — no tip/brush/engine files; stamp module's only import is `import type { ReferenceDrawPlacement }` |

**Score:** 7/12 truths verified (1 present, behavior-unverified)

### Deferred Items

Items not yet met but explicitly addressed in later milestone phases.

| # | Item | Addressed In | Evidence |
| --- | --- | --- | --- |
| 1 | Successful Paint refreshes the displayed key base and the repaint merge base (CR-04: canvas keeps the pre-stamp image; next stroke merges over a stale `cachedRotoRepaintBaseFrame`) | Phase 67 | Phase 67 goal: "the stamped key image is the committed projection that reopening, re-render and subsequent strokes keep ... and the key's sheet signature/cache invalidates on Paint so live, playback and re-render agree"; SC2 "subsequent strokes keep it"; SC3 "live, playback and re-render agree on the stamped key" |

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` | shared placement-free prefilter sampler + straight-alpha compositor + key rasterizer | ✓ VERIFIED | 224 lines; exists, substantive, wired (Studio 84-86, ghost 4); pure data flow |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` | shared placement helper; bounds/handles derive from it | ✓ VERIFIED | 243 lines; `resolveReferenceDrawPlacement` at 40; `getReferenceBounds` used by handles; 14 tests pass |
| `app/src/components/physic-paint/view/referencePaintPresentation.ts` | ordered availability resolver + locked strings | ✓ VERIFIED | 62 lines; only import `./rasterKeyPresentation`; wired into Studio 12940-12950; 14 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | Paint button, shortcut, Cancel-first confirmation | ✓ VERIFIED | 408 lines; button 394-403; keydown 210-222; confirmation 225-272; 54 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` | ghost via shared placement + prefiltered sampler, decode-once | ✓ VERIFIED | 92 lines; imports at 3-4; draw at 80-91; 16 tests pass |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Paint handler + availability wiring | ✓ VERIFIED (artifact) | exists, substantive, wired, real store data flows; behavioral defects of the handler are tracked in gaps (truths 6-9) |
| `app/src/components/physic-paint/physicsPaintStudio.css` | full-width primary Paint button rule | ✓ VERIFIED | `.physics-paint-photo-reference-paint` at 7768, `:disabled` at 7795 |
| `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` | no-brush contract | ✓ VERIFIED | 76 lines; 5 tests pass |
| `app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts` | CAS commit path used by Paint | ✓ VERIFIED (existing) | unchanged by phase; `publishCurrentDocument` 508-512 and call at 637 are the CR-01 mechanism |

### Key Link Verification

`verify key-links` (tool) reported 0/3 verified with detail "Target not referenced in source" — its literal-reference heuristic cannot see port-based wiring. Manual trace confirms all three links are connected.

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | Paint button / Cmd+Enter → `onPaint` → `referencePaintImplRef.current` | WIRED | Dialog `requestPaint` 195-203 → `confirmPaint` 187-190 → `onPaint?.()`; Studio bundle `onPaint: () => { void referencePaintImplRef.current(); }` 12982; handler assigned 11017 |
| PhysicsPaintStudio.tsx | useRotoFramePersistenceCoordinator.ts | `upsertCachedFrame(payload, ..., keyId, expectedContentRevision, trackId)` with canonical revision | WIRED | Call at 11141; revision `getRotoPhysicalContentRevision` 11064/11123; coordinator CAS preflight 541-570; store `updateRotoPhysicalRealKeyPayload` 5956-5995 |
| physicsPaintReferenceStamp.ts | webpFrameCodec.ts | Studio handler decodes key with `decodeWebpFrame` and encodes stamped pixels with `encodeWebpFrame` | WIRED | `decodeWebpFrame` 11071, `encodeWebpFrame` 11085; stamp functions `renderReferenceStampPixels` 11077, `composeStampPixels` 11078 |
| PhysicsPaintReferenceGhost.ts | PhysicsPaintReferenceTransform.ts + physicsPaintReferenceStamp.ts | shared placement + shared sampler | WIRED | imports 3-4; `resolveReferenceDrawPlacement` 83-90; `drawReferencePlacement` 91 |
| PhysicsPaintPhotoReferenceDialog.tsx | PhysicsPaintStudio.tsx | availability + scripted confirmation props | WIRED | Studio 12940-12950 (availability), `paintScripted`, `paintTargetKeyId` in bundle 12956-12987; dialog 89-92, 121-126 |
| Studio availability block | referencePaintPresentation.ts | reactive resolver | WIRED | `resolveReferencePaintPresentation` call 12940-12950 with 17 memo deps incl. all live availability primitives |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| PhysicsPaintPhotoReferenceDialog.tsx | `paintAvailability`, `paintScripted`, `paintTargetKeyId` | Studio `referenceDialogPropsMemo` from live signals (photoReference, current cell, render source, playback/lock switches) | Yes | ✓ FLOWING |
| PhysicsPaintReferenceGhost.ts | `image`, `placement` | `physicPaintStore.getDecodedImage(decision.verdict.bytes)`; `resolveReferenceDrawPlacement(track.transform, image.w, image.h, zoom, canvas.w, canvas.h)` | Yes | ✓ FLOWING |
| PhysicsPaintStudio.tsx (Paint handler) | `verdict`, `image`, `keyBytes`, `canonicalContentRevision` | `getReferenceSourceFrameVerdict`; `getDecodedImage`; `getRotoPhysicalRenderSource(...).renderedFrame.bytes`; `getRotoPhysicalContentRevision` | Yes (real store data; read before flush — CR-05) | ✓ FLOWING |
| referencePaintPresentation.ts | resolver inputs | pure function of availability inputs | N/A (pure) | ✓ FLOWING |
| physicsPaintReferenceStamp.ts | stamp pixels | pure canvas raster + pure compositor from decoded image | N/A (pure) | ✓ VERIFIED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Phase 66 pure/dialog/ghost/transform/contract tests | `pnpm --filter efx-motion-editor exec vitest run <7 phase test files>` | 7 files passed, 154 tests passed | ✓ PASS |
| Studio pins suite | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts` | 1 file passed, 497 tests passed | ✓ PASS |
| Repeat Paint handler / second-Paint accumulation at runtime | — | no runnable node harness can mount Studio; source pins + pure-law tests only | ? SKIP (routed to behavior_unverified_items) |
| Scripted-key Paint end to end | — | not testable without Studio mount; static analysis shows CR-01 abort path | ? SKIP (covered by error findings) |
| Module exports of stamp/presentation | (imported by passing vitest files) | functions resolve and execute in tests | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| — | — | N/A — no probes declared or implied by PLAN/SUMMARY/validation criteria | N/A |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| PROJ-03 | 66-01, 66-04 | Placement; preview = render: ghost shows exactly what Paint will stamp | ✓ SATISFIED | Truth 1; shared placement + prefiltered sampler; ghost parity tests pass |
| PROJ-04 | 66-01, 66-02, 66-03 | Paint button stamps the placed image into the current track's current key image honoring transform, opacity, alpha | ✗ BLOCKED | Button/confirmation/wiring verified (truths 2, 5, 10) but scripted Paint aborts (CR-01), composes stale raster (CR-05), and track targeting fails under race (CR-02) — truths 6, 7, 9 |
| PROJ-05 | 66-01, 66-03 | After Paint placement stays usable; repeated Paints accumulate on the same key | ⚠️ PARTIAL | Pure accumulation law passes; handler repeat path is source-pin only (truth 11, PRESENT_BEHAVIOR_UNVERIFIED); scripted repeat blocked by CR-01; display/repaint-refresh gap CR-04 deferred to Phase 67 |
| PROJ-06 | 66-02 | Always the current track and current key; disabled with visible reason when no current key | ✗ BLOCKED | Disabled matrix + reactive wiring verified (truth 3); targeting invariant failed under async race (truth 9, CR-02) |
| PROJ-07 | 66-01, 66-03 | Composite law: source-over at key resolution, alpha = source alpha × opacity, straight alpha, transparent texels untouched, deterministic | ✓ SATISFIED | Truth 4; pure tests pass; caveat: inputs may be stale (CR-05, tracked under PROJ-04) |
| PROJ-12 | 66-01, 66-03 | No brush path: no engine dab/deposit, no tip changes, no RGBA tip management | ✓ SATISFIED | Truth 12; contract test pass; phase diff touches no tip/brush/engine files |

**Orphaned requirements:** none. All six Phase 66 IDs (PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12) appear in plan `requirements` frontmatter and in `REQUIREMENTS.md` mapped to Phase 66 (coverage 13/13 mapped, 0 unmapped).

### Prohibitions Check

Plans declare `prohibitions` as plain strings (no per-item `verification` tier); all were checked directly.

| Plan | Prohibition | Result | Evidence |
| --- | --- | --- | --- |
| 66-01/02/03/04 | Never add a new npm, pip or cargo dependency | ✓ HOLDS | Phase diff (15 files) touches no package.json / Cargo.toml |
| 66-01/03 | Never route through brush/tip/dab/deposit/watercolor-engine or touch tip-import/tip-management | ✓ HOLDS | Contract test + diff file list + forbidden-identifier scan |
| 66-01/04 | Never re-decode/re-downscale the reference at stamp time; decode-once via `getDecodedImage` | ✓ HOLDS | Handler 11048 and ghost 80 both use `getDecodedImage(verdict.bytes)` |
| 66-01 | Never auto-fit/resize key/rescale source to fit — clipped at key bounds | ✓ HOLDS | Placement math + key-sized canvas draw |
| 66-01 | Never write partial state: every failed guard or contentRevision mismatch leaves key bytes, script state and live buffers unchanged | ✗ VIOLATED | CR-03 (post-purge failure arms), CR-02 (incoming track script purged), preview clear/reload before purge-zero check |
| 66-03 | Never leave partial state on a pre-purge failure or on a stale purge result | ✗ VIOLATED | Preview clear/reload (11108-11116) runs before the purge-zero check (11117); post-purge arms leave partial state |
| 66-01/03 | Never use React-style state hooks; Preact signals only | ✓ HOLDS | No `useState` added in production code; dialog uses `preact/hooks` only |
| 66-01/02/04 | Never assert CSS or layout in tests | ✓ HOLDS | No CSS assertions added in phase tests |
| 66-02 | Never use ARIA state instead of native disabled; never style-but-enabled; no standing warning line; never weaken call-time guards | ✓ HOLDS | `disabled={paintDisabled}`, `title={paintReason}`, `:disabled` CSS; call-time guards 11018-11033 intact |
| 66-03 | Never purge a script or delete durable-base markers before flush + retained-raster check + preview reload succeed | ✓ HOLDS (literal order) | Order at 11099-11122 matches; but CR-01/CR-05 make the completion path unreachable/incorrect |
| 66-03 | Never mutate reference transform, opacity or document from the paint path | ✓ HOLDS | Source pins 2938-2950; code reads `referenceTrack.transform` only |
| 66-03 | Never write a Paint confirmation defaulting to destructive; Cancel first and focused | ✓ HOLDS | Dialog 225-272, Cancel first, 54 tests pass |
| 66-03 | Never implement Phase 67 undo/cache invalidation or Phase 68 relief here | ✓ HOLDS | Not implemented (CR-04 deferred to Phase 67) |
| 66-04 | Never leave a second hand-rolled mapping formula in the ghost; never change `shouldDrawReferenceGhost`; never re-decode per draw | ✓ HOLDS | Ghost 92 lines, shared helpers only; 16 tests pass |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 12921-12923, 12940-12950, 11047-11052 | WR-01: availability matrix ignores reference-image decode readiness (`getDecodedImage` returns null synchronously on LRU miss) | ⚠️ Warning | Paint button enabled with no title reason on first click after import/selection; click fails with "The reference image is not ready — nothing changed." |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11149-11151 | WR-02: catch-all overwrites the specific flush-refusal message and claims "nothing changed" after partial commits | ⚠️ Warning | Loses actionable flush message; false "nothing changed" after cache commits landed |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11146-11148 | IN-01: success path leaves prior error capsule (`applyStatus: 'error'`, `applyMessage`, `lastError`) untouched | ℹ️ Info | Stale error pill shown beside a successful Paint |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 11029-11030 | IN-02: impossible-state guard `if (launch === null) return;` in dialog-triggered handler | ℹ️ Info | Silent return branch resting on Preact sync dispatch semantics |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | 89-92, 121-126, 187-190, 262-269 | IN-03: scripted-key confirmation ignores availability changes while open | ℹ️ Info | Confirm button stays enabled after playback/lock/opacity-0 change; handler silently returns or errors |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | 2915-2950 and other 66 pins | Source-string pins only for Studio handler; no runtime handler test | ℹ️ Info | Behavior of the handler is not exercised in the node suite (basis for truth 11 PRESENT_BEHAVIOR_UNVERIFIED) |

Debt-marker scan (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) over added lines and changed files: **0 markers found**. No stub patterns, no orphaned artifacts, no hardcoded data.

### Decision Coverage

`gsd-tools check decision-coverage-verify .planning/phases/66-reference-placement-paint-stamp` returned `skipped: true, blocking: false, reason: "CONTEXT.md missing"` (the file exists as `66-CONTEXT.md`; the gate did not evaluate). Non-blocking.

### Human Verification Required

No `human_verification` frontmatter is emitted because the status is `gaps_found` (Step 9 Rule 1 precedence). The manual-only checks from `66-VALIDATION.md` remain pending live UAT and must run after the gaps close:

1. **Paint footer button appearance and native disabled title** — Open Studio → Photo Reference dialog; confirm full-width Stamp button and locked titles in each disabled state. Expected: native disabled, title-only reason.
2. **Stamped key look in Studio canvas after Paint** — Place reference, click Paint; confirm key shows the placed source at overlay opacity and repeated Paints accumulate. Expected: visible stamped result (blocked by CR-04, deferred to Phase 67) and accumulation.
3. **Scripted-key Cancel-first confirmation overlay** — Paint a scripted key; confirm "Paint over script?", Cancel focused first, Escape/Tab behavior. Expected: Cancel-first, destructive action last.
4. **Ghost preview = rendered stamp at any zoom** — Zoom in/out with ghost visible; confirm ghost matches stamped result. Expected: identical placement/sampling.

### Gaps Summary

The pure layers of Phase 66 are solid: the shared placement mapping, the prefiltered sampler, the straight-alpha compositor, the availability resolver with its locked labels, the Paint button and shortcut, the Cancel-first confirmation overlay, and the no-brush contract are all present, wired, tested, and match the plan and roadmap success criteria. The ghost/stamp parity (SC1), composite law (SC5), disabled matrix part of SC4, button/confirmation UX, and no-brush requirement (PROJ-12) verify cleanly.

However, the Studio Paint handler — the orchestrator that turns those pure pieces into the goal behavior — carries five unresolved critical defects from `66-REVIEW.md` (all 10 findings still `open` in `66-REVIEW-DISPOSITION.md` at HEAD):

- **CR-05** (gap 1): the handler reads the key's raster and content revision and composes/encodes the stamp before flushing pending live pixels, so the scripted branch overwrites just-flushed pixels and the scriptless branch drops pending live captures. A screenful of inputs is stale at write time.
- **CR-01** (gap 2): `stillValid()` compares launch-context object identity, which changes on every committed capture/transaction during the flush; scripted-key Paint aborts after any flush commit with "The current key changed — nothing changed."
- **CR-03** (gap 3): after the irreversible script purge and durable-base deletes, four failure arms still claim "nothing changed", skip `applyFrameModuleState`/`persistAfterPurge`, and leave session/disk script state diverged.
- **CR-02** (gaps 3 & 4): the scripted branch never re-validates the active track/session after its awaits; a track switch during the awaits purges the incoming track's script via the frame-keyed `purgeAquarelleFrameScript` and commits the stamp into the outgoing track's key.
- **CR-04** (deferred): success never refreshes the displayed key base or the repaint merge base; the canvas keeps the pre-stamp image and the next stroke overwrites the stamp. This is explicitly Phase 67 territory ("projection commit integrity ... live, playback and re-render agree"), per Step 9b.

Additionally, the repeat-accumulation truth is present and wired but has no runtime behavioral evidence (Studio is not mountable in the node suite; the handler tests are source-string pins), so it is flagged as behavior-unverified rather than verified, and warnings WR-01 (decode-readiness not in the availability matrix), WR-02 (catch-all message overwrite), IN-01, IN-02, IN-03 remain.

All six requirement IDs are accounted for (none orphaned). Because Rule 1 fires (four failed truths with deterministic code evidence), the status is `gaps_found`. The SUMMARYs' claim that "Reference Paint is complete for scripted and scriptless keys" does not hold at HEAD.

---

_Verified: 2026-12-16T17:12:41Z_
_Verifier: Claude (gsd-verifier)_
