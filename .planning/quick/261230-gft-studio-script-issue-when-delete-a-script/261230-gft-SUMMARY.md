---
phase: 261230-gft-studio-script-issue-when-delete-a-script
plan: 01
subsystem: ui
tags: [script-library, ipc, transport, base64, canonical-hash, rust, portal, modal, studio]

requires:
  - phase: 52.1
    provides: "toTransportPayload/fromTransportPayload JSON byte hop (webpBytes.ts) + Rust canonical_records base64 bytes law"
  - phase: 52.2
    provides: "FrameMediaReference media carrier + TS encodeCanonicalRecordPayloadTerm media branch"

provides:
  - "scriptLibraryPrepareActionTransaction (app/src/lib/ipc.ts) invokes with { authority, request: toTransportPayload(request) } so runtime Uint8Array document bytes cross the Tauri JSON boundary as canonical base64; identity correlation still reads the original request — unblocks both delete choices for a Rail-referencing Script and the undo/redo replay prepare"
  - "Rust canonical_records media carrier term m + canonical_string(relativePath) + canonical_string(digest) + ';' mirroring TS encodeCanonicalRecordPayloadTerm's media branch (media wins; base64 bytes branch unchanged; golden fixture still green)"
  - "ScriptConfirmationOverlay (PhysicsPaintScriptsPanel.tsx) portals a fixed inset-0 grid-centred overlay (.physics-paint-script-confirmation-overlay, z-index 72, backdrop rgba(0,0,0,.24)) to document.body; node harness fallback returns the overlay vnode inline"
  - "listening card CSS: .physics-paint-script-confirmation is a centred card (width min(440px, calc(100% - 48px)), max-height min(520px, calc(100vh - 48px)), overflow-y auto)"
  - "tests: ipc.scriptLibraryTransaction bytes-carrying prepare case; PhysicsPaintScriptsPanel overlay + portal source pins; Rust canonical_physical_hash_accepts_media_reference_records"
affects: [app/src/lib/ipc.ts, app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx, app/src/components/physic-paint/physicsPaintStudio.css, app/src-tauri/src/services/script_library.rs]

actuals:
  tokens: 52000
  basis: touched
  tasks: 3
  commits: 3
  plan_head_before: 76c70f6c78f0cb591ee2ddf4b4df72656916a71c
  plan_head_after: 9d3e24b68c90b0c736b57f3f1d6bbdce5d92d12c

tech-stack:
  added: []
  patterns:
    - "IPC JSON byte hop: toTransportPayload(request) at the single prepare invoke site — correlation keeps the ORIGINAL untransformed request"
    - "Rust canonical_records mirrors the TS record payload carrier term (media m...; wins over bytes d...;), fail-closed on malformed media"
    - "Root-app modal: private overlay helper component returns createPortal(overlay, document.body) when document exists, else the overlay vnode inline (node vitest harness sees the dialog as children)"

key-files:
  created: []
  modified:
    - app/src/lib/ipc.ts
    - app/src/lib/ipc.scriptLibraryTransaction.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
    - app/src-tauri/src/services/script_library.rs

key-decisions:
  - "toTransportPayload(request) at the one prepare invoke site (covers prepareReferencedActionDeletion and createReferencedActionHistoryReplayOrchestrator); matchesTransactionIdentity still compares the original request's plain-string identity fields (261230-gft-01)."
  - "Rust media branch: a present `media` member wins over `bytes` (TS parity); missing relativePath/digest fails closed with 'Target physical document payload media is malformed'; base64 bytes branch byte-for-byte unchanged; golden fixture untouched (261230-gft-02)."
  - "ScriptConfirmationOverlay guards typeof document === 'undefined' so the node harness still walks the dialog inline; the live app portals the overlay to document.body; z-index 72 (above play-script dialog 70, below brush/texture menus 80) (261230-gft-02)."
  - "No new dependency, no persisted format/schema change, no new test files or describe blocks."

patterns-established:
  - "Tauri JSON byte boundary: runtime document payloads cross invoke through toTransportPayload; Rust canonical_records reads base64 bytes or a media reference, never index objects"

requirements-completed: []

coverage:
  - id: D1
    description: "Prepare request transports runtime Uint8Array document bytes as canonical base64 at the IPC boundary (toTransportPayload) while the original request stays untouched and correlation still uses it"
    verification:
      - kind: unit
        ref: "app/src/lib/ipc.scriptLibraryTransaction.test.ts#transports the physical document bytes as base64 for the prepare command while correlating the original request"
        status: pass
      - kind: other
        ref: "pnpm --filter efx-motion-editor run typecheck"
        status: pass
    human_judgment: false
  - id: D2
    description: "Rust canonical_records hashes media-reference (reference-only) payloads with the TS-identical m + canonical_string(relativePath) + canonical_string(digest) + ';' term; base64 bytes branch unchanged; golden fixture parity green"
    verification:
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library#canonical_physical_hash_accepts_media_reference_records (34 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Delete-script confirmation is a root-app modal: ScriptConfirmationOverlay portals a fixed inset-0 grid-centred overlay to document.body; card CSS = width min(440px, calc(100% - 48px)), max-height min(520px, calc(100vh - 48px)), overflow-y auto; dialog markup, Escape/Tab trap, focus open/restore, copy and button routing unchanged"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts (62 passed; overlay + centred-card CSS pins, portal source pins, dialog vnode count 1)"
        status: pass
      - kind: other
        ref: "pnpm --filter efx-motion-editor run typecheck"
        status: pass
    human_judgment: true
    rationale: "Visual centering of the dialog over the Studio window and focus/Escape behavior in the live app are live-UAT territory — APPROVED (artist) live UAT 2026-12-30 (4/4 rows)."
  - id: D4
    description: "Both delete choices for a Rail-referencing Script complete without the red 'Target physical document payload bytes is malformed' banner ('Keep Rails' detaches Rails; 'Delete Script and Rails' removes Script + referencing Rails); Cancel/Escape close and restore focus; unreferenced Script still deletes via the compact card"
    verification: []
    human_judgment: true
    rationale: "Requires the artist's live app session (screenshots) — APPROVED (artist) live UAT 2026-12-30 (4/4 rows)."

duration: 4min
completed: 2026-12-30
status: complete
---

# Phase 261230-gft Plan 01: Studio Script delete — base64 bytes transport + centered confirmation Summary

**Deleting a Rail-referencing Script now succeeds for both choices — the prepare request crosses Tauri JSON with base64 bytes (and Rust hashes media-reference records) — and the confirmation is a portaled root-app modal centred over the Studio window**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-30T10:58:00Z (approx)
- **Completed:** 2026-12-30T11:02:00Z (approx)
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments
- `scriptLibraryPrepareActionTransaction` (app/src/lib/ipc.ts) now invokes with `{ authority, request: toTransportPayload(request) }` — Uint8Array document `bytes` cross the Tauri JSON boundary as canonical base64 strings instead of `{"0":82,...}` index objects; `matchesTransactionIdentity` keeps reading the original untransformed request. One site covers the referenced-deletion prepare and the undo/redo replay prepare.
- Rust `canonical_records` (app/src-tauri/src/services/script_library.rs) gained the TS-parity media carrier term `m<enc(relativePath)><enc(digest)>;` (media wins over bytes; missing media fields fail closed with 'Target physical document payload media is malformed'); the base64 bytes branch is byte-for-byte unchanged and the golden fixture parity tests stay green.
- `ScriptConfirmationOverlay` (private helper in PhysicsPaintScriptsPanel.tsx) wraps the untouched dialog in `.physics-paint-script-confirmation-overlay` and returns `createPortal(overlay, document.body)` in the app (inline vnode when `document` is undefined for the node harness); CSS turns the card into a centred modal (width min(440px, calc(100% - 48px)), max-height min(520px, calc(100vh - 48px)), overflow-y auto) at z-index 72 with the rgba(0, 0, 0, .24) backdrop.
- Tests: new bytes-carrying prepare case in `ipc.scriptLibraryTransaction.test.ts` (wire base64, original untouched, prepared result resolves); PhysicsPaintScriptsPanel test pins replaced the old `max-height: calc(100% - 52px)` regex with the overlay + centred-card law and assert the portal site; new Rust `canonical_physical_hash_accepts_media_reference_records`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Transport-encode the prepare request (base64 bytes) at the IPC boundary + bytes-carrying IPC test** - `181120879` (fix)
2. **Task 2: Delete-script confirmation -> root-app window-centered modal (portal + overlay CSS + test law)** - `ba9993159` (fix)
3. **Task 3: Rust canonical_records media carrier parity (reference-only records hash instead of failing)** - `9d3e24b68` (fix)

## Files Created/Modified
- `app/src/lib/ipc.ts` - `toTransportPayload` import; prepare invoke wraps the request (comment cites the JSON byte hop); correlation unchanged
- `app/src/lib/ipc.scriptLibraryTransaction.test.ts` - imports `testWebpBytes`/`bytesToBase64`; new bytes-carrying prepare test
- `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx` - `createPortal` import, private `ScriptConfirmationOverlay`, dialog wrapped under the `{confirmation ? (` ternary
- `app/src/components/physic-paint/physicsPaintStudio.css` - `.physics-paint-script-confirmation-overlay` rule + multi-line centred `.physics-paint-script-confirmation` card rule (line 3466 replaced)
- `app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts` - new overlay + card CSS law assertions; portal assertions + renamed scroll-area it
- `app/src-tauri/src/services/script_library.rs` - `canonical_records` payload term (media branch) + `canonical_physical_hash_accepts_media_reference_records` test

## Decisions Made
- `toTransportPayload(request)` at the single prepare invoke; identity correlation reads the original request (identity fields are plain strings, unaffected by the transport copy).
- Rust media branch mirrors the TS encoder: `media` present wins over `bytes`, `relativePath`+`digest` missing => 'payload media is malformed', bytes branch untouched, golden fixture not regenerated.
- `ScriptConfirmationOverlay` keeps the `typeof document === 'undefined'` inline fallback so the node test harness still finds the dialog vnode; real app portals to `document.body`; z-index 72 matches the clear-confirm overlay family.
- Dialog markup, Escape-to-cancel (idle only), Tab trap, focus open/restore to the triggering row trash, copy and button routing stay byte-identical.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Verification

- `pnpm --filter efx-motion-editor exec vitest run src/lib/ipc.scriptLibraryTransaction.test.ts src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts` — green (15 + 62 tests).
- Related suites also run green: `useRotoScriptLibraryController.test.ts` (14) and `physicsPaintRotoScriptLibrary.test.ts` (49) — 140 tests total across the 4 files.
- `pnpm --filter efx-motion-editor run typecheck` — clean.
- `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` — 34 passed (incl. `rail_motion_canonical_parity` and the new media test).
- `grep -n "toTransportPayload(request)" app/src/lib/ipc.ts` — line 235 (the single transport wrap).
- `grep -n "createPortal(overlay, document.body)" app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx` — line 43.
- `grep -n "physics-paint-script-confirmation-overlay" app/src/components/physic-paint/physicsPaintStudio.css` — line 3469.
- `grep -n "canonical_string(relative_path)" app/src-tauri/src/services/script_library.rs` — line 1399.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist: "All UAT Approbated").

- Deleting a Script referenced by Rails opens the confirmation centered in the Studio window over a dimmed backdrop (not squeezed in the right panel column). — APPROVED
- "Keep Rails" completes: Rails become detached, timeline space kept; no red "Target physical document payload bytes is malformed" banner. — APPROVED
- "Delete Script and Rails" completes: Script and referencing Rails removed; occupied timeline ranges freed; no red banner. — APPROVED
- Cancel / Escape close the dialog and restore focus to the row trash; a Script not referenced by Rails still deletes via the compact Delete Script card. — APPROVED

- Live UAT status: **APPROVED** (4/4 rows) — artist live UAT 2026-12-30; follow-up rounds 1-5 approved in the same session.

## Next Phase Readiness
- Live-approved — artist UAT APPROVED 2026-12-30 (4/4 rows + follow-up rounds 1-5); automated gates stay green.
- No follow-up engineering has been identified; all five live-UAT follow-up rounds landed and were approved.

## Follow-up fix — Studio realm settle 'stale' (same day, live UAT round 1)

Fixing the transport let prepare+commit succeed, which exposed a deeper realm bug: the Studio webview is a fresh realm that never runs `openPhysicsPaintWindow`, so its `activeLaunchOperationByLayer` map and `projectStore.projectContextId` were unseeded — `applyCommittedReferencedActionDeletion` returned 'stale' after the Rust commit (committed-<token>.json + tombstone left on disk, no acknowledged receipt; the dialog went recovery-required and the timeline capsule masked the status with the key-busy template "Finish the current key action before using key tools.").

- `registerPhysicPaintStudioLaunchAuthority` (physicPaintBridge.ts) seeds `activeLaunchOperationByLayer` + `projectStore.projectContextId` from the URL launch context; called at Studio boot in main.tsx before render.
- `recoverBeforeAvailability` (useRotoScriptLibraryController.ts) adopts a discovered committed transaction under the CURRENT launch identity (settle authority re-anchored to the current projectContextId + launchOperationId; recovery lease acquired under the current projectContextId) so committed restart recovery can pass the stale guard.
- `createNativeReferencedActionDeletionPorts` (getPhysicalDocument/acquireLease) + recovery's current-document lookup resolve the LIVE active track (efxPaint store) with the launch-snapshot fallback, matching the settle's `getEfxPaintDocument(...).activeTrackId`.
- Test: physicsPaintBridge.test.ts — 'settles a committed referenced Action deletion in a Studio realm seeded from the launch context (quick 261230-gft follow-up)' (stale before seeding → settles after).
- Verified: typecheck clean; physicPaintBridge.test.ts + useRotoScriptLibraryController.test.ts + physicsPaintRotoScriptLibrary.test.ts — 286 passed | 1 skipped.
- Artist live-UAT: APPROVED (artist) 2026-12-30 — both delete choices and the automatic committed-transaction recovery on the next Studio open verified live.

## Follow-up fix 2 — committed-recovery presentation drift (same day, live UAT round 2)

On the stuck project, recovery still failed closed: the pre-delete document had `selectedKeyId: null` (recorded `expectedPhysicalHash` project-5901-f066e052), but the project was later SAVED with key 50d93a11 selected (project-5937-e8b2c2e3). The CONTENT revision still matches (physical-5708-145d4e04) and the proposal from the drifted doc reproduces the committed target byte-for-byte — only a presentation field drifted after the failed settle. The strict project-equality anchor rejected it, `ensureRecovery` returned false, and the Scripts panel rendered the empty state ("No project Scripts yet.") because the scan never re-ran (the 3 other scripts are intact on disk).

- `applyCommittedReferencedActionDeletion` input gains `acceptPresentationDrift?: boolean`: relaxes ONLY the project-equality anchors to the content-revision anchor (expectedPhysicalRevision still required; target/impact/cleanup checks unchanged — the produced target must still reproduce the committed target exactly).
- `recoverBeforeAvailability` passes `acceptPresentationDrift: true`.
- Test: physicsPaintBridge.test.ts — 'accepts presentation drift for a committed deletion settlement only when flagged (quick 261230-gft follow-up)' (stale without flag → settles with flag; selection fixed on a cleanup key at the cursor frame).
- Verified: typecheck clean; 3 suites — 287 passed | 1 skipped.

---
*Phase: 261230-gft-studio-script-issue-when-delete-a-script*
*Completed: 2026-12-30 — live UAT APPROVED (artist) 2026-12-30*

## Self-Check: PASSED

- Files: all 6 deliverable files exist (ipc.ts, ipc.scriptLibraryTransaction.test.ts, PhysicsPaintScriptsPanel.tsx, physicsPaintStudio.css, PhysicsPaintScriptsPanel.test.ts, script_library.rs) + this SUMMARY.
- Commits: 181120879, ba9993159, 9d3e24b68 are ancestors of HEAD.
- Coverage block: validated via `gsd_run query uat.classify-coverage`.
- Measured: `git rev-list --count 76c70f6c7..HEAD` = 3 commits (plan_head_before 76c70f6c7…, plan_head_after 9d3e24b68…).

## Follow-up fix 3 — launch context lost on the Studio realm (same day, live UAT round 4)

On the still-stuck project, Studio relaunch showed the Rust scan guard error **"Action transaction recovery required before ordinary scan"** and no scripts listed — the startup recovery (discover → recover → settle → acknowledge) never ran. Root-cause chain confirmed by code reading:

- **Stale render closure in the Scripts controller ports** — `PhysicsPaintStudio.tsx` passed `getLaunchContext: () => launchContext` (render-state closure) into `useRotoScriptLibraryController` / `useRotoPlayScriptController` / `usePhysicsPaintLaunchIntegration`. `onSettledLaunchContext` → `updateProjectContext(context)` runs synchronously after `setLaunchContext(...)` but BEFORE the re-render, so the port still saw the previous value (null at boot): the `referencedActionDeletion.recoverBeforeAvailability` adapter gate resolved through `getLaunchContext()?.project?.scriptLibraryAuthority` to undefined, `ensureRecovery` was skipped, `lastAutoHydratedKey = contextKey`, and the scan hit the Rust guard. All three ports now read `launchContextRef.current` (the ref is already written synchronously inside the `setLaunchContext` functional updater).
- **Rust `PhysicsPaintProjectContext` dropped `scriptLibraryAuthority`** — the struct (no `deny_unknown_fields`) declared name/saved/contextId/projectId only, so serde silently stripped the opaque capability from the native launch path (the `physic-paint:launch` event and `get_physics_paint_launch_context` invoke). Field added with `#[serde(rename = "scriptLibraryAuthority", ...)]`; round-trip test added (`physics_paint_launch_context_round_trips_the_script_library_authority`). Same defect family as the documented `projectId` fix (quick-261023-l35).
- **Dead boot seeding in `main.tsx`** — `registerPhysicPaintStudioLaunchAuthority(parsePhysicsPaintLaunchContext(window.location))` parsed to null on the native URL, which carries FLAT params (`?operationId=…&layerId=…&projectContextId=…`), not the browser `?context=<json>` envelope. `main.tsx` now falls back to an identity seed built from the flat params, and `registerPhysicPaintStudioLaunchAuthority` accepts a widened `PhysicPaintStudioLaunchAuthoritySeed` type. `onSettledLaunchContext` ALSO re-seeds `activeLaunchOperationByLayer` + `projectStore.projectContextId` from the real settled context (the two keys the recovery settle's stale guard validates against).
- **Recovery gate behind the hydration pin** — `updateProjectContext` returned on `lastAutoHydratedKey === contextKey` BEFORE the recovery gate, so a later context update carrying the authority never recovered (and after a late recovery the post-recovery scan would be skipped). The gate now runs before the pin, and `ensureRecovery`'s success branch resets `lastAutoHydratedKey = null` so the scan re-runs after a late recovery (the memoized `lastRecoveredContextKey` short-circuit is untouched).

Tests: Studio source pins (ref-based `getLaunchContext`/`peekLaunchContext` ports, `registerPhysicPaintStudioLaunchAuthority(context)` ordering inside `onSettledLaunchContext`) + `physicsPaintRotoScriptLibrary.test.ts` — 'runs the recovery gate on a later context update after a gate-less first pass (quick 261230-gft follow-up 3)'.

Verification:
- `pnpm --filter efx-motion-editor run typecheck` — clean.
- `vitest run` on physicsPaintRotoScriptLibrary / useRotoScriptLibraryController / PhysicsPaintStudio / physicPaintBridge / main / physicsPaintLaunchContext suites — 6 files, 843 passed | 1 skipped.
- `cargo test --manifest-path app/src-tauri/Cargo.toml --lib physics_paint_launch` — 7 passed (incl. the new authority round-trip).
- Artist live UAT: APPROVED (artist) 2026-12-30 — recovery runs on Studio open and the 3 scripts list.

## Follow-up fix 4 — target equality on content under presentation drift (same day, live UAT round 4)

Live UAT reported **"Scripts are unavailable until the pending Script change is recovered. Committed recovery settlement failed: unresolved-precedence"** — recovery now reaches the settle but fails closed there. Root cause: `applyCommittedReferencedActionDeletion` rebuilds the proposal from the LIVE document (`input.before`), and `buildLifecycleProposal` spreads `...document`, so the proposal inherits the drifted cursor / selection from the live document, while the committed target carries commit-time presentation. The live content revision equals the recorded expected content revision (that gate passed and the proposal's content is byte-identical to the target's content), but the target-vs-proposal byte-equality checks (project hash / selected cursor / full serialization) include presentation and rejected the legitimate drift. The earlier drift test only drifted a selection onto a CLEANUP key — the proposal nulls cleanup selections, so the drift vanished before the byte compare; cursor drift and a selection on a SURVIVING key were never covered.

- `applyCommittedReferencedActionDeletion` (physicPaintBridge.ts): under `acceptPresentationDrift`, the target-vs-proposal equality is now the content-revision anchor (`committed.target.physicalRevision === directionTarget.physicalRevision`); the project-hash / cursor / serialization comparison only applies when the flag is off. The stored target's self-consistency checks (`target.revision` / project hash / `selectedGroupId`) stay strict, and the settle installs the committed target document via `replaceRotoPhysicalDocument` — resetting presentation to the commit-time state (the intended recovery outcome). `acceptPresentationDrift` doc comment updated.
- Test: physicsPaintBridge.test.ts — 'accepts presentation drift beyond cleanup selections when settling a committed deletion (quick 261230-gft follow-up 4)' (cursor moved to a surviving key's frame + that key selected; strict → stale, flagged → settles and installs the committed target).

Verification:
- `pnpm --filter efx-motion-editor run typecheck` — clean.
- `vitest run` on physicPaintBridge (226 tests), useRotoScriptLibraryController + physicsPaintRotoScriptLibrary (64 tests) — all passed | 1 skipped (pre-existing).
- Artist live UAT: APPROVED (artist) 2026-12-30 — the committed recovery settles and the scripts list.

## Follow-up fix 5 — Play Script stale revision after committed-recovery settle (same day, live UAT round 5)

The committed-restart recovery settle now succeeds and installs the committed target document in the Studio (live state: revision `physical-3130-6b33f248`, 7 real keys on appFrames 0..6, 0 loop clips, cursor 7, no selection, 3 remaining scripts listed). Playing a Script then fails with the dialog's "Group update was not dispatched." + "Cancel" and the diagnostic `[PhysicsPaintStudio] physical edit: – "Play Script physical validation failed: Play Script physical revision became stale before staging."` — the coordinator's staging gate (`useRotoPhysicalEditCoordinator.ts` L2377-2400) compares `generatedPublicationInput.expectedRevision !== expectedRevision`, and the two sides came from different realms:

- **Live side** — `expectedRevision` is recomputed at staging from the Studio realm's live store (`useRotoPhysicalEditCoordinator.ts` L2128-2135), i.e. the post-settle revision.
- **Authority side** — `generatedPublicationInput.expectedRevision` is `publication.expectedRevision` (`useRotoPlayScriptController.ts` L157), the main realm's `physicalRevision` answered by `getPhysicPaintRotoAuthority` (`physicPaintBridge.ts` L936-943, returned at L985) from the MAIN realm's mirror store.
- **Root cause** — the settle (`applyCommittedReferencedActionDeletion`, `physicPaintBridge.ts` L2795) calls `physicPaintStore.replaceRotoPhysicalDocument(...)` in the Studio realm only. That bumps `physicPaintVersion` (via `bumpTrackRevision`) but NOT `efxPaintVersion` (`efxPaintStore.ts` L64), and the child document-sync push (`PhysicsPaintStudio.tsx` L12847-12850) arms on `efxPaintVersion.value` only — so no document sync is ever sent, the main realm's mirror keeps the pre-delete revision, and every generated publication (Play Script and Group Regenerate share the `isGeneratedPublication` gate) fails the stale check. `formatPhysicalCommitFailure('Group update', settlement)` (`useRotoPlayScriptController.ts` L337-355) turns the refused settlement into "Group update was not dispatched.".

Fix (the stale guard stays strict; the authority answer is refreshed instead):

- `RotoScriptLibraryControllerPorts` (`physicsPaintRotoScriptLibrary.ts`) gains optional `publishDocumentSync?: () => void | Promise<void>`.
- `createNativeReferencedActionDeletionPorts` (`useRotoScriptLibraryController.ts`) calls it after every successful settle: the normal delete settle, `recoverBeforeAvailability` (awaited before the acknowledge so the acknowledged transaction survives a reload and the parent mirror carries the committed revision first), and the `replayHistory` settle.
- `PhysicsPaintStudio.tsx` wires `publishDocumentSync` in the `useRotoScriptLibraryController` ports to `documentSyncDirty.value = true; await flushDocumentSyncRef.current();` (same shape as the workflow-strip prop); `flushDocumentSyncRef.current` now reads `launchContextRef.current?.layerId` instead of the render-state `launchContext` closure (settle-time callers can run before the re-render; follow-up 3 law).
- `installPhysicPaintRotoAuthorityListener` (`physicPaintBridge.ts`, Tauri + postMessage paths) awaits `awaitPendingPhysicPaintRuntimeMirror()` before answering, so an authority request racing a just-pushed document sync answers from the post-mirror store (same law as `applyPhysicPaintRotoPhysicalMap`).

Tests:
- `useRotoPhysicalEditCoordinator.test.ts` — 'refuses the pre-replacement authority revision and stages against the replaced document revision' (harness `replaceDocument`, which models `replaceRotoPhysicalDocument`: stale authority revision → `false` + exact diagnostic + nothing dispatched; fresh revision → staged and pending).
- `physicPaintBridge.test.ts` — 're-reads the physical revision after a committed deletion settle replaces the document so Play Script stages with the fresh revision (quick 261230-gft follow-up 5)' (real-store settle via `applyCommittedReferencedActionDeletion`; captured pre-settle authority revision ≠ live revision, `efxPaintVersion` unchanged, fresh `getPhysicPaintRotoAuthority` equals the live document revision).
- `useRotoScriptLibraryController.test.ts` — source pins for the three `publishDocumentSync` call sites (order relative to the ok check, the acknowledge, and `return { ok: true }`).
- `PhysicsPaintStudio.test.ts` — pins for the ports `publishDocumentSync` wiring and the close-flush `launchContextRef.current?.layerId` read.

Verification:
- `pnpm --filter efx-motion-editor run typecheck` — clean.
- `vitest run` on useRotoPhysicalEditCoordinator / useRotoPlayScriptController / PhysicsPaintPlayScriptDialog / physicPaintBridge / physicPaintPlayScriptBridge / useRotoScriptLibraryController / physicsPaintRotoScriptLibrary / PhysicsPaintStudio / physicsPaintRotoPlayScriptController — 9 files, 1376 passed | 1 skipped (pre-existing).
- Artist live UAT: APPROVED (artist) 2026-12-30 — Play Script stages against the committed revision without "Group update was not dispatched."
