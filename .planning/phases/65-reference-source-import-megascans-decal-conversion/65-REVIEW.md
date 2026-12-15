---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T17:11:09Z
depth: deep
files_reviewed: 13
files_reviewed_list:
  - app/src-tauri/src/commands/decal_conversion.rs
  - app/src-tauri/src/lib.rs
  - app/src-tauri/src/services/decal_conversion.rs
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
  - app/src/lib/decalConversion.test.ts
  - app/src/lib/decalConversion.ts
  - app/src/lib/physicPaintBridge.test.ts
  - app/src/lib/physicPaintBridge.ts
  - app/src/types/physicPaint.test.ts
  - app/src/types/physicPaint.ts
findings:
  critical: 0
  warning: 4
  info: 2
  total: 6
  necessity: 0
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T17:11:09Z
**Depth:** deep
**Files Reviewed:** 13
**Status:** issues_found

## Summary

Deep adversarial review of the 13 files changed in the Phase 65 gap-closure round (`6d6c00f4f..HEAD`, plan 65-15: CR-08 batch-identity cancellation, WR-10 picker abort during registration, WR-11 failed-dispatch batch release, WR-12 watchdog cancels Rust work, WR-13 normalized folder identity). No structural-findings payload or external-reviewer evidence was provided; every finding below comes from direct source review and cross-file call-chain tracing across the picker -> `requestImageImport` -> main-realm `applyPhysicPaintImageImportRequest` -> `importDecals` -> Rust registry/service path. The necessity rubric (`necessity-review.md`) and project Preact/async skills were read; no necessity findings were identified, and no findings are in test files.

The gap-closure changes largely land the intended fixes: batch ids are unique and scoped, the picker aborts during the registration await, the watchdog cancels Rust work, the emit-rejection path releases the batch, and folder identity is normalized on both the Rust and TS sides. No security vulnerabilities or Critical defects were found. Four Warnings remain: a cross-batch early return in `request_cancel` drops a queued batch's pending cancel, unconditional platform-based case folding can collide distinct folders on case-sensitive volumes (Rust and TS), the new picker abort guard is incomplete for the non-reference / image-only await tail, and WR-13 normalizes `folder_path` while leaving the persisted map and thumbnail paths unnormalized. Two Info items cover dead `clear_decal_conversion_cancels` machinery with a stale doc comment and a redundant double `finishDecalConversionBatch` on emit rejection.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied.

## Warnings

### WR-14: `request_cancel` early return drops a batch-scoped pending cancel when the path is active under another batch

**File:** `app/src-tauri/src/commands/decal_conversion.rs:95-113`
**Issue:** When `registry.active.get(json_path)` exists and its `owner` is a different batch (or legacy `None`), line 97's condition is false and line 100 still `return`s. The early return skips the `pending` insertion at lines 102-110 even though the requesting batch may still own a queued registration for `json_path` in `registry.batches` (a path registered in batch A and batch B, begun under A, then cancelled under B). No flag is set (correct — it belongs to A) and no `pending[json_path] = B` is recorded (incorrect). If A then finishes before B's sequential `importDecals` loop reaches that path, `begin_conversion` under B finds no pending entry and starts the conversion uncancelled — a pack the user explicitly cancelled converts and moves its originals into `original_quixel_files`.
**Fix:** Only return early when the cancel actually targets the active owner (or is legacy with no batch); otherwise fall through to the pending registration.
```rust
fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str, batch: Option<u64>) {
    if let Some((flag, owner)) = registry.active.get(json_path) {
        if batch.is_none() || *owner == batch {
            flag.store(true, Ordering::SeqCst);
            return;
        }
    }
    if let Some(id) = batch {
        if registry
            .batches
            .get(&id)
            .is_some_and(|paths| paths.contains(json_path))
        {
            registry.pending.insert(json_path.to_string(), id);
        }
    }
}
```
Add a regression test: register P in A and B, begin P under A, `request_cancel(P, Some(B))` — assert `registry.pending.get(P) == Some(&B)` and that B's later `begin_conversion` after A finishes consumes the pending and returns `Ok(None)`.

### WR-15: Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes

**File:** `app/src-tauri/src/services/decal_conversion.rs:368-380` (and `app/src/lib/physicPaintBridge.ts:3004-3023`)
**Issue:** `folder_identity_key`'s doc comment says "case-folded only on case-insensitive macOS/Windows filesystems", but the code uses `cfg!(any(target_os = "macos", target_os = "windows"))` — an OS check, not a filesystem check. On case-sensitive APFS volumes, per-directory case-sensitive NTFS directories, or WSL-mounted filesystems on Windows, `/packs/A` and `/packs/a` are distinct folders yet produce the same key. Consequences: `active_folders` exclusivity falsely rejects a legitimate concurrent conversion ("decal pack: conversion already running in ..."), and the D-04 existing-set compare (`services/decal_conversion.rs:1079-1088`) treats the two folders as equal and returns the other folder's `MceDecalSet` (skip + wrong set/lookup) when its seven outputs exist. `decalFolderMatchKey`'s `isMacOrWindowsPlatform()` (`physicPaintBridge.ts:3021-3030`) has the same unconditional fold, so the TS existing-set lookup and the Rust identity agree on the wrong answer.
**Fix:** Determine case sensitivity from the actual filesystem rather than the OS. On the Rust side, probe the target volume once (e.g., stat a case-toggled sibling or the folder's own name with flipped case and compare canonical/inode identity) and fold only when the probe confirms insensitivity; on the TS side stop folding independently — have `resolve_decal_pack_folder` (or a new command) return the identity key / fold decision from Rust so both sides share one source of truth. Update the `folder_identity_key_folds_case_only_on_macos_and_windows` and `decalFolderMatchKey` tests to probe the temp volume instead of asserting `cfg!` behavior.

### WR-16: WR-10 picker abort guard does not cover the post-import/refresh awaits

**File:** `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:331-355`
**Issue:** The abort guard added after `openDialog` (line 258) and after `beginDecalConversionBatch` (lines 286-291) is not repeated for the later awaits. In the reference branch the only guards are `conversionRun?.cancelled` (lines 329, 333, 336, 339), which is `undefined`/falsy when no `.json` was selected (`conversionRun` stays `null`) and therefore never fires; the non-reference branch (lines 347-355) has no guard at all. The Cancel button is never disabled (lines 660-662), so closing the picker while `ports.importFiles(paths, dir)` is in flight increments `importAttemptRef` and sets `open=false`, then the stale `importImages` resumes and still calls `refreshLibrary`/`refreshAudioLibrary` and writes `images`/`audioAssets`/`decalRefs`/`selectedIds`/`status` — clobbering a reopened picker's `loading`/`error` status and reloaded listings (and issuing a spurious refresh after close).
**Fix:** Guard every await continuation with the attempt token (and `open`), not just `conversionRun?.cancelled`:
```ts
const isStale = () =>
  importAttemptRef.current !== attempt || !open.value || Boolean(conversionRun?.cancelled);

if (imagePaths.length > 0) {
  if (isStale()) return;
  await ports.importFiles(imagePaths, dir);
  if (isStale()) return;
}
const nextImages = await ports.refreshLibrary();
if (isStale()) return;
images.value = nextImages;
...
// non-reference branch
if (isStale()) return;
await ports.importFiles(paths, dir);
if (isStale()) return;
if (kind === 'audio') {
  const nextAudio = await ports.refreshAudioLibrary?.() ?? [];
  if (isStale()) return;
  audioAssets.value = nextAudio;
} else {
  const nextImages = await ports.refreshLibrary();
  if (isStale()) return;
  images.value = nextImages;
}
if (isStale()) return;
status.value = { kind: 'idle' };
```
Add a picker test that closes during a pending `importFiles`/`refreshLibrary` resolution and asserts no state write occurs after the close.

### WR-17: `folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`

**File:** `app/src-tauri/src/services/decal_conversion.rs:1068, 1174-1176, 1279-1284, 1317`
**Issue:** WR-13 normalizes `MceDecalSet.folder_path` at line 1288 via `normalize_pack_folder(&pack_folder)`, but `pack_folder` itself is never normalized: `output_file` (line 1174) builds `diffuse_dest`/`thumb_dest` from the raw `resolve_pack_folder` result, `map_path` (lines 1279-1284) builds all six `maps.*.path` entries from the raw folder, and `thumbnail_path` (line 1317) is the raw `thumb_dest`. A pack imported through a dot-segment or symlink JSON path therefore persists `folder_path` as the canonical path while every map entry and `thumbnail_path` keeps the unnormalized spelling (e.g., `/packs/../pack/prefix_Diffuse.webp` or a symlink alias). This breaks the identity consistency WR-13 establishes: the stored record's folder and its asset paths disagree, and if the symlink alias is later removed/renamed the canonical `folder_path` resolves while the map/thumbnail paths break. The new `conversion_from_a_dot_segment_json_path_stores_the_normalized_folder_path` test only asserts `folder_path`.
**Fix:** Normalize once at resolution and derive every stored path from it:
```rust
let pack_folder = normalize_pack_folder(&resolve_pack_folder(&json_parent)?);
```
Then `folder_path`, all `maps.*.path`, and `thumbnail_path` are built from the canonical folder. Extend the dot-segment and symlink tests to assert every `maps.*.path` and `thumbnail_path` is canonical as well.

## Info

### IN-11: Dead `clear_decal_conversion_cancels` machinery and stale doc comment

**File:** `app/src/lib/decalConversion.ts:99-104`; `app/src-tauri/src/commands/decal_conversion.rs:120-130, 235-244`; `app/src-tauri/src/lib.rs:966`
**Issue:** `clearDecalConversionCancels` (TS) has no production caller after 65-15 moved batch teardown into `finish_decal_conversion_batch` — it is referenced only by `decalConversion.test.ts`. The Rust command `clear_decal_conversion_cancels` is registered in `lib.rs` but unreachable from production, and `clear_pending_cancels` only guards orphan `pending` entries that cannot arise through the API: `pending` is inserted only for a live registered batch and `finish_batch` removes the registration and its pending entries together under the same mutex (the unit test creates an orphan by manually removing `registry.batches` at line 651). The doc comment on lines 235-237 additionally claims it clears "batch registration recorded for paths of a finished batch", which the function never does (its own test asserts live registration survives).
**Fix:** Remove `clearDecalConversionCancels` from `decalConversion.ts` and its test block, remove `clear_pending_cancels` and the `clear_decal_conversion_cancels` command plus its `lib.rs` registration and command tests, or — if the seam is intentionally kept — correct the doc comment to state it only removes orphan pending entries owned by no live batch.

### IN-12: Duplicate `finishDecalConversionBatch` on the emit-rejection path

**File:** `app/src/lib/physicPaintBridge.ts:3256-3265`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12289-12296`
**Issue:** When `eventApi.emitTo` rejects, `requestImageImport` awaits `finishDecalConversionBatch(batchId)` at line 3262 and returns a failed result. `importDecalPacks` in `PhysicsPaintStudio.tsx` then throws on `!result.ok`, and its `finally` (lines 12292-12295) awaits `finishDecalConversionBatch(batchId)` again. Rust's `finish_batch` is idempotent so this is harmless functionally, but it performs two IPC round-trips and can emit two error logs for one failure (including a false error log if only the second call fails transiently). The batch registration owner is the Studio port (`beginDecalConversionBatch` lives there), not the bridge.
**Fix:** Let the registration owner release it: remove the `finishDecalConversionBatch` call from `requestImageImport`'s emit-rejection catch (the Studio `finally` always runs because the failed result throws in `importDecalPacks`), or keep the bridge release and have the Studio `finally` skip when the request reported it already released; adjust `physicPaintBridge.test.ts` expectations accordingly.

---

_Reviewed: 2026-12-15T17:11:09Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
