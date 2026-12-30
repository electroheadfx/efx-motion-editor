---
name: efx-studio-script-transactions
description: Studio Script library + referenced-action transaction discipline for EFX Motion Editor — the prepare/commit/settle/acknowledge protocol for deleting, detaching or playing a Roto Script referenced by Rails, committed-restart recovery law, and the Studio-realm bridge laws (launch identity seeding, ref-based launch-context reads, Rust serde round-trip completeness, post-settle document sync to the main realm, base64 bytes transport, TS↔Rust canonical-hash parity). Load before touching the Scripts panel, useRotoScriptLibraryController / physicsPaintRotoScriptLibrary / useRotoPlayScriptController, applyCommittedReferencedActionDeletion, recoverBeforeAvailability, registerPhysicPaintStudioLaunchAuthority, Play Script staging, or the native launch context. Keywords: script library, efx-roto-script, delete script, Keep Rails, Delete Script and Rails, action transaction, .action-transactions, tombstone, retained artifact, recovery-required, Action transaction recovery required before ordinary scan, payload bytes is malformed, Committed recovery settlement failed, unresolved-precedence, committed-restart recovery, acceptPresentationDrift, content revision vs project equality, physicalRevision, expectedRevision, Play Script, Group Regenerate, Group update was not dispatched, physical revision became stale before staging, document sync, efxPaintVersion, physicPaintVersion, launch context, launchContextRef, scriptLibraryAuthority, Studio realm.
---

# EFX Studio Script Transactions — script library, Rail references, committed-restart recovery

Applies to the Studio Script library (`efx-roto-script`), Rails referencing a
Script (group placements / `loopClips`), and the transactional lifecycle that
deletes, detaches or plays them. These rules are standards; each one exists
because its violation caused a real live-UAT incident (quick 261230-gft).

Owners: `app/src/lib/ipc.ts`, `app/src/lib/physicPaintBridge.ts`,
`app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts`,
`app/src/components/physic-paint/hooks/useRotoScriptLibraryController.ts`,
`app/src/components/physic-paint/hooks/useRotoPhysicalEditCoordinator.ts`,
`app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.tsx`,
`app/src/components/physic-paint/PhysicsPaintStudio.tsx`,
`app/src-tauri/src/services/script_library.rs`, `app/src-tauri/src/lib.rs`.

## 1. The transaction protocol (one-screen map)

Deleting a Script referenced by Rails is a durable transaction, never a raw
file delete:

1. **prepare** — Rust validates and writes `scripts/.action-transactions/active-<token>.json` + `tombstone-<token>.efx-roto-script.json` + the retained artifact.
2. **commit** — `committed-<token>.json` (target document, impact, authority).
3. **settle** (Studio realm) — `proposePhysicPaintRotoActionGroupLifecycle` → `applyCommittedReferencedActionDeletion` → `replaceRotoPhysicalDocument`.
4. **acknowledge** — Rust cleans the transaction files (tombstone / active / committed).

A failed settle leaves `active` + `committed` on disk. From then on the Rust
scan fails closed — **"Action transaction recovery required before ordinary
scan"** — and the Scripts panel shows "Scripts are unavailable until the
pending Script change is recovered." Nothing is lost: the retained artifact
holds the Script. Startup recovery (`recoverBeforeAvailability`): discover →
recovery lease (`projectContextId:layerId:trackId:generation:owner`) →
recover → propose → settle with `acceptPresentationDrift: true` and the
authority re-anchored to the CURRENT launch identity → acknowledge → release
→ scan.

## 2. IPC byte + hash boundary

- Runtime `Uint8Array` document bytes cross the Tauri JSON boundary as
  canonical base64 through `toTransportPayload(request)` at the single prepare
  invoke (`app/src/lib/ipc.ts`); identity correlation always reads the
  ORIGINAL untransformed request (identity fields are plain strings).
- Rust `canonical_records` mirrors the TS carrier terms byte-for-byte: a
  `media` member wins over `bytes` (`m<enc(relativePath)><enc(digest)>;` vs
  `d<base64>;`); missing media fields fail closed ("payload media is
  malformed"). TS↔Rust canonical-hash parity is test-enforced
  (`rail_motion_canonical_parity`) — never regenerate the golden fixture to
  make a change pass.

## 3. Studio realm laws (fresh JS realm)

- The Studio webview IS a fresh realm: `activeLaunchOperationByLayer` and
  `projectStore.projectContextId` start empty. Seed them with
  `registerPhysicPaintStudioLaunchAuthority(context)` — FIRST statement of
  `onSettledLaunchContext`, from the SETTLED context — plus a boot fallback in
  `main.tsx` built from the native FLAT URL params (`operationId`, `layerId`,
  `projectContextId`); the native URL never carries the `?context=` envelope.
- Settle-time callers run synchronously after `setLaunchContext` but BEFORE
  the re-render: controller ports (`getLaunchContext`, `peekLaunchContext`,
  the document-sync flush layerId) read `launchContextRef.current`, never the
  render-state closure.
- Rust launch structs (`PhysicsPaintLaunchContext` /
  `PhysicsPaintProjectContext`) have no `deny_unknown_fields`: any context
  member not declared (serde rename) silently drops on the native path
  (`physic-paint:launch` event + `get_physics_paint_launch_context` invoke).
  Adding a TS launch-context member means adding the Rust field + a
  round-trip test (`projectId`, `scriptLibraryAuthority` family).

## 4. Committed-restart recovery law (presentation drift)

- Two hashes: the CONTENT revision (`physical-…` — canonical hash of
  realKeyRecords, interpolation, loopClips, incomingInterpolationBreakKeyIds,
  groupOverrideRecords, railMotions) and the project-equality hash
  (`project-…` — includes presentation: cursorAppFrame, selectedKeyId).
- `acceptPresentationDrift: true` (passed by recovery) relaxes: the live-doc
  project-equality anchor → content revision; AND the target-vs-proposal
  equality → CONTENT only. Why: the proposal is rebuilt from the drifted live
  document and inherits its cursor/selection, while the committed target
  carries commit-time presentation. Stored-target self-consistency
  (`target.revision`, target project hash, `selectedGroupId`), impact and
  cleanup checks stay strict. The settle installs the committed target —
  presentation resets to commit-time state.
- Cleanup-key selection drift is invisible to byte equality (the proposal
  nulls cleanup selections). The real test is cursor drift or a selection on
  a SURVIVING key.
- Gate ordering: in `updateProjectContext` the
  `referencedActionDeletion.recoverBeforeAvailability` gate runs BEFORE the
  `lastAutoHydratedKey` hydration pin; `ensureRecovery` success resets
  `lastAutoHydratedKey = null` so the scan re-runs after a late recovery
  (`ensureRecovery` itself is memoized per context key).

## 5. Post-settle document sync law

- `replaceRotoPhysicalDocument` bumps `physicPaintVersion` ONLY; the
  Studio→main document-sync push arms on `efxPaintVersion`. After ANY
  referenced-action settle (normal delete, recovery — BEFORE acknowledge,
  history replay) call the `publishDocumentSync` port:
  `documentSyncDirty.value = true; await flushDocumentSyncRef.current();`
  (the flush reads `launchContextRef.current?.layerId`).
- The main realm's mirror is the authority source (`getPhysicPaintRotoAuthority`);
  its listener awaits `awaitPendingPhysicPaintRuntimeMirror()` before
  answering. Play Script / Group Regenerate staging compares
  `publication.expectedRevision` (main-realm authority) against the live
  Studio revision — a stale mirror fails the gate ("physical revision became
  stale before staging" → "Group update was not dispatched."). Never relax
  the gate; refresh the authority instead.

## 6. Scripts panel UI laws

- The delete confirmation is a root-app modal: `ScriptConfirmationOverlay`
  portals `createPortal(overlay, document.body)` (inline vnode when `document`
  is undefined — node harness); overlay fixed inset-0 grid-centred, z-index
  72 (above play-script dialog 70, below brush/texture menus 80); card width
  `min(440px, calc(100% - 48px))`, max-height `min(520px, calc(100vh - 48px))`,
  `overflow-y auto`.
- Recovery failure surfaces in the Scripts panel state ("Scripts are
  unavailable until the pending Script change is recovered. <error>") — never
  mask it with the key-busy template.

## Evidence map (quick 261230-gft)

- `app/src/lib/ipc.ts` — `toTransportPayload(request)` wrap at the prepare invoke.
- `app/src/lib/physicPaintBridge.ts` — `registerPhysicPaintStudioLaunchAuthority`, `applyCommittedReferencedActionDeletion` (`acceptPresentationDrift`), authority listener await.
- `app/src/components/physic-paint/hooks/useRotoScriptLibraryController.ts` — `recoverBeforeAvailability`, `publishDocumentSync` call sites.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts` — recovery gate ordering, `ensureRecovery` memo + `lastAutoHydratedKey` reset.
- `app/src-tauri/src/services/script_library.rs` — `canonical_records` media branch, `recover_prepared_transactions_before_scan`.
- `app/src-tauri/src/lib.rs` — `PhysicsPaintProjectContext.script_library_authority`.
- `.planning/quick/261230-gft-studio-script-issue-when-delete-a-script/261230-gft-SUMMARY.md` — full incident record + follow-ups 1-5.
