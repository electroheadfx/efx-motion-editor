---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 15
subsystem: decal-conversion-batch-scoping-folder-identity-progress
tags: [rust, tauri, webp, decal-conversion, cancellation, batch-id, folder-identity, preact, signals, tdd, vitest, cargo]
requires:
  - phase: 65-11
    provides: "Cancellation honored through the originals move and commit boundary with guarded copy cleanup"
  - phase: 65-12
    provides: "Batch-scoped pending cancels, per-pack exclusivity and the TS registerDecalConversionBatch seam"
  - phase: 65-13
    provides: "Main-realm importDecals folder resolution and the 60 000 ms decal progress watchdog"
  - phase: 65-14
    provides: "Picker beginDecalConversionBatch await before converting and the Studio registration port"
provides:
  - "Batch-id-scoped Rust DecalCancelRegistry (active flag owner, pending path -> batch, batches batch -> paths, active_folders by normalized identity, next_batch from 1) with register/cancel-in-batch/finish-batch/resolve-folder commands registered in lib.rs"
  - "Normalized pack-folder identity (canonicalize when resolvable else lexical absolute normalization, case fold only on macOS/Windows) shared by exclusivity, the D-04 existing compare, MceDecalSet.folder_path, resolve_decal_pack_folder and the bridge decalFolderMatchKey"
  - "Lossless WebP encode progress milestones 15/18 around diffuse, 90/95 around Height and 98 after finalize, and a timeout watchdog that sends batch-scoped cancels for every requested path before resolving the timeout result"
  - "requestImageImport(paths, kind?, batchId?) guarded emitTo dispatch with batch finish and conditional batchId payload; Studio importDecalPacks try/finally finish and batch-scoped cancel port"
  - "Picker open/attempt abort guards after the openDialog and beginDecalConversionBatch awaits, late-batch finish, ConversionRun.batchId and converting-cancel batch id passthrough"
affects: [65-VERIFICATION]
actuals:
  tokens: 30141
  tasks: 3
  commits: 6
plan_head_before: 2e1d4a6bd09973d6e5c7d8e938707131fc5338c8
plan_head_after: 04c0b5271336b0e7f7d5f2e42ce1b183a5e80f12
tech-stack:
  added: []
  patterns:
    - "Batch-owned cancel registry: active entries store (flag, owner batch), pending stores path -> owning batch, batches stores batch -> registered paths, active_folders is keyed by folder_identity_key; finish_batch releases only its own paths and pending entries and never touches active flags or folders"
    - "Shared normalized folder identity: normalize_pack_folder canonicalizes with fs::canonicalize when resolvable else lexically resolves . and .. and collapses separators; folder_identity_key lowercases only under cfg!(any(target_os = macos, target_os = windows)); the bridge mirrors it with exported decalFolderMatchKey over resolve_decal_pack_folder"
    - "Encode-bracketing progress milestones: 15 before and 18 after the diffuse lossless encode, 90 before and 95 after the Height lossless encode, 98 after the finalize loop; timeout cancels server work per requested path before resolving the failed result"
    - "Await abort guards in the picker: re-check open.value and importAttemptRef after openDialog and beginDecalConversionBatch, finish a late-resolved batch without creating a run, clear importing and bump the attempt token on close"
key-files:
  created: []
  modified:
    - app/src-tauri/src/commands/decal_conversion.rs
    - app/src-tauri/src/services/decal_conversion.rs
    - app/src-tauri/src/lib.rs
    - app/src/lib/decalConversion.ts
    - app/src/lib/decalConversion.test.ts
    - app/src/types/physicPaint.ts
    - app/src/types/physicPaint.test.ts
    - app/src/lib/physicPaintBridge.ts
    - app/src/lib/physicPaintBridge.test.ts
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "DecalCancelRegistry assigns strictly increasing batch ids from 1, stores active (flag, owner batch) and pending path -> batch, and scopes begin_conversion, request_cancel and finish_batch to the owning batch; finish_batch is idempotent and never touches active flags or folder ownership"
  - "Legacy clear_pending_cancels removes only orphan pending entries whose owning batch is absent, and legacy request_cancel without a batch flags any matching active conversion without recording a pending cancel"
  - "Pack-folder identity is normalized once in Rust (fs::canonicalize when resolvable, else absolute lexical normalization resolving . and .. and collapsing separators; lowercased only on macOS/Windows) and reused for active_folders, the D-04 existing-set compare, MceDecalSet.folder_path, resolve_decal_pack_folder and the bridge decalFolderMatchKey"
  - "The bridge importDecals port resolves each pack folder through resolve_decal_pack_folder and matches stored decalSets with decalFolderMatchKey; it never registers or clears a batch in the main realm"
  - "requestImageImport includes batchId in the payload only when defined, resets the decal watchdog only on valid progress for requested paths, sends cancelDecalConversionInBatch(path, batchId) for every requested path on timeout (legacy cancel when no batch), and catches a rejected emitTo by finishing the batch and returning a failed result"
  - "Progress milestones 15/18 around the diffuse encode, 90/95 around the Height encode and 98 after the finalize loop complete the ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100"
  - "The picker re-checks open.value and importAttemptRef after the openDialog and beginDecalConversionBatch awaits, clears importing and bumps the attempt token on close, finishes a late-resolved batch via finishDecalConversionBatch, stores batchId on ConversionRun and passes it to importDecalPacks and cancelDecalImport"
  - "PhysicsPaintStudio importDecalPacks wraps requestImageImport(paths, 'decal', batchId) in try/finally finishing the batch and logging 'Failed to finish decal conversion batch'; the finish port logs non-ok without throwing and cancelDecalImport falls back to legacy cancelDecalConversion when no batch id is present"
requirements-completed: [PROJ-01, PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "Every decal batch registration returns a unique positive increasing batch id and registration, pending cancels, cancel and finish are scoped to that id; an old batch finish or late cancel never removes or cancels a new batch's path, legacy clear only removes orphan pending entries, and the typed TS seam exposes the batch-scoped commands"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#register_batch_assigns_unique_increasing_ids_starting_at_one"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#finishing_an_old_batch_never_removes_a_new_batch_registration_or_cancels_its_pending"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#begin_conversion_consumes_only_a_pending_cancel_owned_by_its_batch"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#cancelDecalConversionInBatch (Phase 65 CR-08 batch-scoped cancel seam) > invokes cancel_decal_conversion_in_batch with jsonPath and batchId and maps rejections"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#finishDecalConversionBatch (Phase 65 CR-08 batch finish seam) > invokes finish_decal_conversion_batch with batchId and maps rejections"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (79 passed; cargo check exit 0)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts (297 passed, 1 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Pack-folder exclusivity, the D-04 existing-set compare, MceDecalSet.folder_path and the bridge existing-set lookup use one normalized folder identity across dot segments, repeated separators, a symlink alias and case variants gated to macOS/Windows"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#folder_identity_key_normalizes_dot_segments_and_repeated_separators"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#folder_identity_key_resolves_a_symlink_alias_to_the_same_folder"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#folder_identity_key_folds_case_only_on_macos_and_windows"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#repick_with_dot_segment_existing_folder_path_skips_conversion"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#conversion_from_a_dot_segment_json_path_stores_the_normalized_folder_path"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > decalFolderMatchKey normalizes separators and dot segments and folds case only when asked"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: matches the existing set through decalFolderMatchKey on a dot-segment stored folder_path and forwards the batch id"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#resolveDecalPackFolder (Phase 65 WR-13 normalized folder seam) > invokes resolve_decal_pack_folder with jsonPath, returns the folder and maps rejections"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (79 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A conversion emits 15/18 around the diffuse encode, 90/95 around the Height encode and 98 after the finalize loop, and the 60 000 ms watchdog timeout sends a batch-scoped cancel for every requested path (or legacy cancel without a batch) before resolving the timeout result"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#progress_callback_sees_monotonic_ladder_ending_at_100"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT TIMEOUT: decal arms a 60 000 ms progress watchdog reset only by valid requested-path progress, and timeout cancels server work; image keeps 15 000 ms"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (79 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "requestImageImport guards emitTo('main'), returns a failed 'Image import request failed: ...' result on dispatch failure after finishing the registered batch and logging non-ok finishes, forwards batchId only when defined, and the Studio importDecalPacks port finishes its batch in finally"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT DISPATCH: a rejected emitTo resolves a failed result, finishes the batch and logs a non-ok finish"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT: requestImageImport forwards kind decal and batchId on a decal request, defaults to image without batchId"
        status: pass
      - kind: unit
        ref: "app/src/types/physicPaint.test.ts#decal library ref guards (65-05, D-03, D-12, D-15, T-65-21) > accepts an optional positive-integer batchId on a decal import request and rejects invalid values"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-06 reference picker decal wiring (D-01/D-03/D-12/D-14/D-15/D-16/D-17) > wires importDecalPacks to requestImageImport(paths, 'decal', batchId) inside try/finally, throws joined errors only on a total failure, loads partial decalRefs and finishes the batch"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Cancel during the beginDecalConversionBatch await or the openDialog await aborts the import (picker closed, importing cleared, attempt token bumped), a late-resolved registration finishes its batch without creating a run, and the picker stores the batch id and passes it to importDecalPacks and cancelDecalImport"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c16) cancel during the beginDecalConversionBatch await closes the picker, clears importing and finishes the late batch without converting"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c17) cancel during the openDialog await aborts before registering a decal conversion batch"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c18) a converting cancel passes the run batch id to cancelDecalImport"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c14) awaits beginDecalConversionBatch with the json paths before converting, stores the batch id and passes it to importDecalPacks"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-06 reference picker decal wiring (D-01/D-03/D-12/D-14/D-15/D-16/D-17) > wires beginDecalConversionBatch to registerDecalConversionBatch returning the batch id and adds the finish port"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (533 passed)"
        status: pass
    human_judgment: false
duration: 18min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 15: Batch-Scoped Decal Cancellation, Normalized Folder Identity, Encode Progress and Abort-Safe Picker Registration Summary

**Batch-id-scoped Rust cancel registry with normalized pack-folder identity, lossless-encode progress milestones with timeout cancellation, guarded emitTo dispatch with batch cleanup, and abort-safe picker registration with Studio batch-id wiring**

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-15T16:40:16Z
- **Completed:** 2026-12-15T16:58:40Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments

- `DecalCancelRegistry` now assigns strictly increasing batch ids from 1 (`register_batch` / `register_decal_conversion_batch -> Result<u64, String>`), stores `active: HashMap<String, (Arc<AtomicBool>, Option<u64>)>`, `pending: HashMap<String, u64>`, `batches: HashMap<u64, HashSet<String>>`, `active_folders: HashMap<String, String>` and `next_batch`; `begin_conversion`, `request_cancel` and `finish_batch` are batch-scoped so an old batch's finish or late cancel can never remove or cancel the next batch's registration or conversion. `convert_decal_pack` takes `batch_id: Option<u64>`; new commands `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch` and `resolve_decal_pack_folder` are registered in lib.rs `generate_handler`; legacy `clear_decal_conversion_cancels` removes only orphan pending entries and legacy `cancel_decal_conversion` records no pending.
- `normalize_pack_folder` canonicalizes via `fs::canonicalize` when the folder resolves and otherwise applies an absolute lexical pass resolving `.` and `..` and collapsing separators; `folder_identity_key` lowercases only under `cfg!(any(target_os = "macos", target_os = "windows"))`. `pack_folder_key`, `active_folders`, the D-04 existing-set compare and `MceDecalSet.folder_path` all use the normalized identity, and the TS bridge resolves each pack folder through `resolve_decal_pack_folder` and matches stored `decalSets` with exported `decalFolderMatchKey`.
- `convert_pack_with_cancel` reports progress 15 before and 18 after the diffuse lossless encode, 90 before and 95 after the Height encode, and 98 after the finalize loop, completing the ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100. The bridge decal watchdog timeout (60 000 ms) now sends `cancelDecalConversionInBatch(path, batchId)` for every requested path when a batch id was supplied (else legacy `cancelDecalConversion(path)`) before resolving `Decal conversion timed out`.
- `requestImageImport(paths, kind?, batchId?)` carries `batchId` in the payload only when defined, wraps `emitTo('main', ...)` in try/catch returning `Image import request failed: ...` after finishing the batch (and logging a non-ok finish), and the wire guard `isPhysicPaintImageImportRequest` accepts only an optional safe positive integer `batchId` while still rejecting any other extra key. The bridge `importDecals` port resolves folders per path, pushes a path-prefixed error and continues on failure, matches existing sets with `decalFolderMatchKey`, passes `batchId` to `convertDecalPack`, and no longer registers or clears a batch in the main realm.
- The picker re-checks `open.value` and `importAttemptRef` after the `openDialog` and `beginDecalConversionBatch` awaits; a cancel during either await closes the picker, clears `importing`, bumps the attempt token and (for a late-resolved batch) calls `finishDecalConversionBatch(batchId)` without creating a conversion run, setting converting, subscribing or calling `importDecalPacks`. `ConversionRun` stores `batchId` and converting cancels pass it to `cancelDecalImport`. `PhysicsPaintStudio` wires batch-aware `importDecalPacks` with a try/finally batch finish, `beginDecalConversionBatch` returning `result.data`, a non-throwing `finishDecalConversionBatch` port and batch-scoped `cancelDecalImport` with legacy fallback.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Batch-scoped cancel registry, normalized pack-folder identity and encode progress milestones in Rust** - `2c2645c0c` (test)
2. **Task 1 (GREEN): Batch-scoped cancel registry, normalized pack-folder identity and encode progress milestones in Rust** - `3e51e1297` (fix)
3. **Task 2 (RED): Batch-id seams, guarded emitTo dispatch, timeout cancel and normalized folder lookup in the TS bridge and wire types** - `e23753284` (test)
4. **Task 2 (GREEN): Batch-id seams, guarded emitTo dispatch, timeout cancel and normalized folder lookup in the TS bridge and wire types** - `4626d8710` (fix)
5. **Task 3 (RED): Picker registration-abort guard with batch cleanup; Studio batch-id ports and finally finish** - `90371fe7a` (test)
6. **Task 3 (GREEN): Picker registration-abort guard with batch cleanup; Studio batch-id ports and finally finish** - `04c0b5271` (fix)

**Plan metadata:** final `docs(65-15)` commit.

## Files Created/Modified

- `app/src-tauri/src/commands/decal_conversion.rs` - batch-id-scoped `DecalCancelRegistry` (`active` owner tuples, `pending` path -> batch, `batches`, `active_folders`, `next_batch`), batch-scoped `begin_conversion`/`request_cancel`/`finish_batch`, orphan-only `clear_pending_cancels`, commands `register_decal_conversion_batch -> Result<u64, String>`, `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch`, `resolve_decal_pack_folder` and `batch_id: Option<u64>` on `convert_decal_pack`; registry and folder-identity tests.
- `app/src-tauri/src/services/decal_conversion.rs` - `normalize_pack_folder`, `folder_identity_key`, normalized `pack_folder_key` and `MceDecalSet.folder_path`, D-04 compare by identity key, progress emissions 15/18/90/95/98, updated ladder/cancel tests plus dot-segment, repeated-separator, symlink and gated case-fold tests.
- `app/src-tauri/src/lib.rs` - added `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch` and `resolve_decal_pack_folder` to `generate_handler`.
- `app/src/lib/decalConversion.ts` - `convertDecalPack(jsonPath, existing?, batchId?)` always sends `batchId: batchId ?? null`; `registerDecalConversionBatch` returns `Promise<Result<number>>`; new `cancelDecalConversionInBatch`, `finishDecalConversionBatch`, `resolveDecalPackFolder` typed wrappers.
- `app/src/lib/decalConversion.test.ts` - assertions for the batch-aware convert payload, numeric register result and the three new seam wrappers with rejection mapping.
- `app/src/types/physicPaint.ts` - `PhysicPaintImageImportRequest.batchId?: number` and `isPhysicPaintImageImportRequest` allows only an undefined or safe positive integer `batchId` alongside the existing keys.
- `app/src/types/physicPaint.test.ts` - wire-guard test accepting batchId 7/undefined and rejecting 0, -1, 1.5, '7' and null.
- `app/src/lib/physicPaintBridge.ts` - exported `decalFolderMatchKey`, per-path `resolveDecalPackFolder` folder resolution and existing-set match, widened `importDecals(paths, batchId?)`, `requestImageImport(paths, kind?, batchId?)` guarded emitTo dispatch with batch finish, conditional `batchId` payload and batch-scoped timeout cancel.
- `app/src/lib/physicPaintBridge.test.ts` - rewritten decal mocks and IMPORT DECALS PORT tests, new REQUEST IMPORT DISPATCH test, batch-id timeout and propagation assertions.
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` - `beginDecalConversionBatch -> Promise<number>`, `finishDecalConversionBatch` port, batch-aware `importDecalPacks`/`cancelDecalImport`, `ConversionRun.batchId`, open/attempt guards after both awaits, close branch clears importing and bumps the attempt token.
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` - widened `ConversionPickerPorts`, updated c14 (numeric batch id stored and forwarded) and c15, new c16/c17/c18 abort and batch-id rows, refreshed c10 source pin.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - five-name `decalConversion` import, batch-aware `importDecalPacks` with try/finally finish, `beginDecalConversionBatch` returning `result.data`, new `finishDecalConversionBatch` port, batch-scoped `cancelDecalImport` with legacy fallback.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated reference-picker source pins for the new import line, `try`/`finally` finish markers, batch-aware signatures and cancel fallback.

## Decisions Made

- `DecalCancelRegistry` assigns strictly increasing batch ids from 1 and scopes `begin_conversion`, `request_cancel` and `finish_batch` to the owning batch; `finish_batch` is idempotent and never touches active flags or folder ownership.
- Legacy `clear_pending_cancels` removes only orphan pending entries whose owning batch is absent, and legacy `request_cancel` without a batch flags any matching active conversion without recording a pending cancel.
- Pack-folder identity is normalized once in Rust (`fs::canonicalize` when resolvable, else absolute lexical normalization resolving `.` and `..` and collapsing separators; lowercased only on macOS/Windows) and reused for `active_folders`, the D-04 existing-set compare, `MceDecalSet.folder_path`, `resolve_decal_pack_folder` and the bridge `decalFolderMatchKey`.
- The bridge `importDecals` port resolves each pack folder through `resolve_decal_pack_folder` and matches stored `decalSets` with `decalFolderMatchKey`; it never registers or clears a batch in the main realm.
- `requestImageImport` includes `batchId` only when defined, resets the decal watchdog only on valid progress for requested paths, sends `cancelDecalConversionInBatch(path, batchId)` for every requested path on timeout (legacy cancel when no batch), and catches a rejected `emitTo` by finishing the batch and returning a failed result.
- Progress milestones 15/18 around the diffuse encode, 90/95 around the Height encode and 98 after the finalize loop complete the ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100.
- The picker re-checks `open.value` and `importAttemptRef` after the `openDialog` and `beginDecalConversionBatch` awaits, clears importing and bumps the attempt token on close, finishes a late-resolved batch via `finishDecalConversionBatch`, stores `batchId` on `ConversionRun` and passes it to `importDecalPacks` and `cancelDecalImport`.
- `PhysicsPaintStudio` `importDecalPacks` wraps `requestImageImport(paths, 'decal', batchId)` in try/finally finishing the batch and logging `Failed to finish decal conversion batch`; the finish port logs non-ok without throwing and `cancelDecalImport` falls back to legacy `cancelDecalConversion` when no batch id is present.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Refreshed the existing c10 picker source pin for the widened `cancelDecalImport` signature**
- **Found during:** Task 3 GREEN verification
- **Issue:** The existing c10 source-pin test in `BackgroundAssetPickerView.test.ts` asserted the exact old `cancelDecalImport?: (paths: readonly string[]) => Promise<void>;` port line; the plan-mandated widening to `(paths: readonly string[], batchId?: number)` broke that pin.
- **Fix:** Updated the c10 marker string to the new `cancelDecalImport?: (paths: readonly string[], batchId?: number) => Promise<void>;` signature.
- **Files modified:** `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts`
- **Verification:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 533 passed; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Committed in:** `04c0b5271` (Task 3 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary to keep the existing source-pin test truthful after the plan-mandated port widening. No scope creep.

## Issues Encountered

- Task 1 RED is a compile-cycle RED: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exited 101 with compile errors on the absent/changed registry and folder APIs (missing `folder_identity_key`, `normalize_pack_folder`, `finish_batch`; `pending` is a `HashSet` without `contains_key`; `active` entries are bare flags; `begin_conversion`/`request_cancel` arity). Rust has no supported report adapter in `gsd_run check tdd-red-evidence` (#4379), so the record `.gsd/tdd-evidence/65-15/task1-red.json` is the RED evidence and the plan explicitly permits a failing-to-compile RED, matching the 65-12 precedent.
- Task 2 RED full three-file run failed 19 tests (278 passed, 1 skipped), including some bridge rows that hit the un-mocked invoke path (`__TAURI_INTERNALS__`) because the old `importDecals` still called the real registration seam; the narrowed TAP record used the clean AssertionError target test `REQUEST IMPORT: requestImageImport forwards kind decal and batchId on a decal request, defaults to image without batchId` (`expected undefined to be 12`), verdict `RED_EVIDENCE_OK`.
- The pre-existing IMPORT DECALS PORT thrown test logs `Failed to convert decals: Error: ipc down` to stderr in vitest; harmless expected console output, test passes.
- `PIPESTATUS` is inaccessible in the zsh shell used here; `tsc --noEmit` exit status was captured via output redirection and `$?` instead (exit 0).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 65 gap-closure plan set complete (65-15 is the last plan, wave 8): the cross-batch and cross-spelling holes are closed at the shared roots across the Rust registry, the TS seam/bridge and the picker/Studio wiring (CR-08, WR-10, WR-11, WR-12, WR-13).
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (79 passed) and `cargo check` (exit 0); `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts` (297 passed, 1 skipped); `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (533 passed); `pnpm --filter efx-motion-editor exec tsc --noEmit` (exit 0). No blockers.
- The plan owns 0 of the phase's 5 unresolved edge rows; those stay with 65-02 (PROJ-02.adjacency/empty/ordering), 65-03 (PROJ-01.unclassified) and 65-04 (PROJ-11.unclassified).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-45 mitigated by unique batch ids and batch-scoped registration/pending/cancel/finish with orphan-only legacy clear; T-65-46 mitigated by the shared normalized folder identity (`normalize_pack_folder`, `folder_identity_key`, `resolve_decal_pack_folder`, `decalFolderMatchKey`) for exclusivity, D-04 compare, stored `folder_path` and bridge lookup; T-65-47 mitigated by the guarded `emitTo` catch finishing the batch, Studio `importDecalPacks` finally finish and non-ok finish logging; T-65-48 mitigated by the picker open/attempt abort guards after both awaits, late-batch finish and close-time importing clear plus attempt bump; T-65-49 mitigated by encode milestones 15/18/90/95/98 and the timeout sending batch-scoped cancels for every requested path before resolving; T-65-SC no dependency added.

## TDD Gate Compliance

- **Task 1 RED:** `2c2645c0c` (`test(65-15): add failing Rust batch registry, folder identity and progress tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101 compile-cycle failure on the absent batch-scoped registry, normalized folder identity and progress APIs; record `.gsd/tdd-evidence/65-15/task1-red.json`; not submitted to the classifier because Rust has no supported report adapter (#4379) and the plan explicitly permits a compile-cycle RED.
- **Task 1 GREEN:** `3e51e1297` (`fix(65-15): scope decal batches by id, normalize folder identity and add encode progress milestones`) — descends from RED; `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` 79 passed, 207 filtered out; `cargo check --manifest-path app/src-tauri/Cargo.toml` exit 0.
- **Task 2 RED:** `e23753284` (`test(65-15): add RED tests for batch-id seams, timeout cancel and folder lookup`) — full three-file run failed 19 tests (278 passed, 1 skipped); narrowed TAP record `.gsd/tdd-evidence/65-15/task2-red.json` — `./node_modules/.bin/vitest run --reporter=tap-flat -t "REQUEST IMPORT: requestImageImport forwards kind decal and batchId" src/lib/physicPaintBridge.test.ts` exit 1, target test `src/lib/physicPaintBridge.test.ts > 65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT: requestImageImport forwards kind decal and batchId on a decal request, defaults to image without batchId` (AssertionError at physicPaintBridge.test.ts:10005: expected undefined to be 12); classifier `gsd_run check tdd-red-evidence .gsd/tdd-evidence/65-15/task2-red.json --raw` verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 2 GREEN:** `4626d8710` (`fix(65-15): wire batch-id seams, guarded dispatch, timeout cancel and folder lookup`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts` 297 passed, 1 skipped; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Task 3 RED:** `90371fe7a` (`test(65-15): add RED tests for picker registration-abort guard and Studio batch-id ports`) — full pair run failed 9 tests (524 passed); narrowed TAP record `.gsd/tdd-evidence/65-15/task3-red.json` — `./node_modules/.bin/vitest run --reporter=tap-flat -t "cancel during the beginDecalConversionBatch await closes the picker" src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` exit 1, target test `src/components/physic-paint/view/BackgroundAssetPickerView.test.ts > BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c16) cancel during the beginDecalConversionBatch await closes the picker, clears importing and finishes the late batch without converting` (AssertionError at BackgroundAssetPickerView.test.ts:1419: expected true to be false); classifier verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 3 GREEN:** `04c0b5271` (`fix(65-15): guard picker registration abort and finish Studio decal batches`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 533 passed; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Semantic assessment:** Task 1 RED failed to compile on the new registry types, folder helper names and command signatures that did not exist yet (planned compile-cycle RED); Task 2 RED failed with AssertionError/TypeError inside test bodies on the missing batch-id seam, wire guard and bridge behavior with no fixture, setup or import fault; Task 3 RED failed with AssertionError inside the c16/c17/c18 and Studio source-pin bodies because the guards and ports were absent.
- **REFACTOR:** none committed (not needed).

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 13 modified files found on disk: `app/src-tauri/src/commands/decal_conversion.rs`, `app/src-tauri/src/services/decal_conversion.rs`, `app/src-tauri/src/lib.rs`, `app/src/lib/decalConversion.ts`, `app/src/lib/decalConversion.test.ts`, `app/src/types/physicPaint.ts`, `app/src/types/physicPaint.test.ts`, `app/src/lib/physicPaintBridge.ts`, `app/src/lib/physicPaintBridge.test.ts`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts`, `app/src/components/physic-paint/PhysicsPaintStudio.tsx`, `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`.
- `65-15-SUMMARY.md` found on disk.
- All 6 task commits found in HEAD ancestry: `2c2645c0c`, `3e51e1297`, `e23753284`, `4626d8710`, `90371fe7a`, `04c0b5271`.
