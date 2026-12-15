---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T15:59:06Z
depth: deep
files_reviewed: 11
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
findings:
  critical: 1
  warning: 4
  info: 5
  total: 10
  necessity: 0
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T15:59:06Z
**Depth:** deep
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Incremental deep adversarial review of the 11 files changed since the previous review commit `4039c513748b9cea4015f5e4a51ccef59ceca20d` (gap-closure plans 65-11, 65-12, 65-13, 65-14). No structural-findings payload or external-reviewer evidence was provided; every finding below comes from direct source review. The necessity rubric (`necessity-review.md`) was read; no necessity findings remain in this diff, and prior open findings tracked in `65-REVIEW-DISPOSITION.md` are not re-counted here.

The gap-closure diff closes the previous round's eight findings: WR-06 (`copy_file_with_cleanup` removes the partial destination), WR-07 (cancel is checked through the originals move and before `commit_staged` via `complete_after_finalize_with`), IN-04 (`commit_staged` returns unremovable backups), IN-05 (`preflight_originals_move` folds names with `to_lowercase`), WR-09 (dead `.catch` removed), CR-06 (batch registration command plus clear in `importDecals`), CR-07 (path and pack-folder exclusivity in `begin_conversion`, pointer-identity `finish_conversion`), and WR-08 (60 s progress-driven watchdog plus guarded main-realm result emit).

One Critical defect remains in the cancellation contract: the new batch registration has no batch identity, so the global path-keyed registry lets an overlapping retry's batch be cleared or cancelled by the previous run — the CR-06 invariant still fails across batch boundaries. Four warnings cover a cancel-during-registration race where the picker closes but the conversion still starts, stale registration/pending cancels when a request never reaches the main realm (the reverse `emitTo` is still unguarded), a watchdog that can expire during a healthy long method-6 lossless encode without cancelling the Rust work, and unnormalized path-string folder keys that undermine CR-07 exclusivity. Five info items cover registry and rollback cleanup details.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied.

## Critical Issues

### CR-08: Batch registration has no batch identity — an overlapping retry's batch is cleared or cancelled by the previous run

**File:** `app/src-tauri/src/commands/decal_conversion.rs:27-31`, `38-41`, `74-89`; `app/src/lib/physicPaintBridge.ts:2965-2969`, `2991-2993`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:219-229`
**Issue:** `register_decal_conversion_batch` inserts raw path strings into one global `batch_paths: HashSet<String>` (`commands/decal_conversion.rs:27-31`), and `request_cancel` / `clear_pending_cancels` operate on the same raw path key with no batch generation or token (`:74-89`). The registry therefore cannot tell which batch a path, a pending cancel, or a clear belongs to. The picker deliberately allows an overlapping retry after a cancel: `cancel()` sets `importing.value = false` and bumps `importAttemptRef` immediately (`BackgroundAssetPickerView.tsx:226-229`) while the old `importDecalPacks` request is still settling in the main realm, and `importDecals` only clears the batch in its `finally` (`physicPaintBridge.ts:2991-2993`). Two concrete wrong outcomes follow:

1. **Old clear wipes the new batch's registration.** The old main-realm conversion only observes the cancel flag at its next checkpoint (a map loop boundary at `services/decal_conversion.rs:1149`, or before the originals move at `:1164`, `:780`; an in-flight method-6 lossless encode can take seconds). The user cancels, reopens the dialog, and re-picks the same pack; the picker's `beginDecalConversionBatch` registers the path and the picker enters `converting`. The old conversion then sees the flag, unwinds, and its `importDecals` `finally` calls `clearDecalConversionCancels(paths)`, whose `clear_pending_cancels` removes the path from both `pending` **and `batch_paths`** (`commands/decal_conversion.rs:84-89`) — deleting the new batch's registration. A Cancel clicked during the new conversion's pre-`begin_conversion` window then calls `request_cancel`, which finds neither an active flag nor a `batch_paths` entry and silently drops it (`:74-82`). The new `convert_decal_pack` starts with a fresh false flag and runs to completion even though the user cancelled: outputs are written, originals moved, the main-realm store mutated. This violates 65-12's must-have "Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended" in the inverse direction — a live batch's registration is destroyed by a dead batch's clear.
2. **Old cancel records a pending cancel against the new batch.** `cancelDecalImport` is fire-and-forget (`BackgroundAssetPickerView.tsx:219-220`; `PhysicsPaintStudio.tsx:12315-12316`) and the Rust commands are `#[tauri::command(async)]` tasks. A cancel IPC from the old attempt that is processed after the new batch registered finds the path in `batch_paths` (no active flag yet) and inserts `pending` (`commands/decal_conversion.rs:77-78`). The new conversion's `begin_conversion` consumes that pending entry (`:38-40`) and returns `Ok(None)`; `convert_decal_pack` returns `CANCELLED_ERROR` (`:115`); the new `importDecals` breaks on the cancelled outcome with `errors: []` (`physicPaintBridge.ts:2979`) and `applyPhysicPaintImageImportRequest` reports `ok: true` (`:2882`); Studio's `importDecalPacks` only throws when `errors.length > 0` (`PhysicsPaintStudio.tsx:12285`) and resolves `{ decalIds: [] }`. The user sees a silent no-op import with no error — the same symptom CR-06 was opened to remove, now reachable across batches.

The shared global registry is also mutated by two callers per import (the picker's Studio-realm registration and the main realm's `registerDecalConversionBatch` at `physicPaintBridge.ts:2965-2969`), both landing in the same `HashSet`, which makes the lack of ownership explicit.
**Fix:** Give every registration a batch id and scope `pending`/`batch_paths`/clear/cancel to it; thread the id from the picker through the request payload into the main-realm `importDecals` instead of registering a second anonymous batch:
```rust
struct DecalCancelRegistry {
    active: HashMap<String, Arc<AtomicBool>>,
    pending: HashMap<String, u64>,          // path -> batch id that recorded the cancel
    batches: HashMap<u64, HashSet<String>>, // batch id -> registered paths
    active_folders: HashMap<String, String>,
    next_batch: u64,
}

fn register_batch(registry: &mut DecalCancelRegistry, paths: &[String]) -> u64 {
    let id = registry.next_batch;
    registry.next_batch += 1;
    registry.batches.insert(id, paths.iter().cloned().collect());
    id
}

fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str, batch: u64) {
    if let Some(flag) = registry.active.get(json_path) {
        flag.store(true, Ordering::SeqCst);
    } else if registry.batches.get(&batch).is_some_and(|paths| paths.contains(json_path)) {
        registry.pending.insert(json_path.to_string(), batch);
    }
}

fn clear_pending_cancels(registry: &mut DecalCancelRegistry, batch: u64) {
    if let Some(paths) = registry.batches.remove(&batch) {
        for path in paths {
            if registry.pending.get(&path) == Some(&batch) {
                registry.pending.remove(&path);
            }
        }
    }
}
```
`begin_conversion` should consume only a pending entry whose owning batch is still live (or tag each cancel with the batch id it applies to) and `finish_conversion`/`clear` must be idempotent per batch id. Because 65-12's must-have keeps the existing `cancel_decal_conversion` / `clear_decal_conversion_cancels` argument shapes, add batch-scoped sibling commands (e.g., `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch`) and have the new ports/request payload carry the id; `beginDecalConversionBatch` must return it and the picker stores it in `ConversionRun`. As belt-and-braces, the picker can also gate a new `importDecalPacks` start until the previous request promise settles.

## Warnings

### WR-10: Cancel during the batch-registration await closes the picker but the conversion still starts and runs uncancelled

**File:** `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:268`, `232-235`, `243`, `273-304`, `313-320`
**Issue:** The new `await ports.beginDecalConversionBatch?.(jsonPaths)` at line `268` runs while `status` is still not `converting` (it becomes `converting` at `282`) and before `activeConversionRef` is assigned (`281`). A Cancel click during that IPC await takes the non-converting branch of `cancel()` (`:232-235`), which closes the picker and resets status/selection but neither bumps `importAttemptRef` nor flags any run. When the registration promise resolves, `importImages` continues unconditionally: it creates the run, sets `activeConversionRef`, sets status to `{ kind: 'converting' }` on a closed picker, subscribes, and calls `importDecalPacks(jsonPaths)`. The conversion runs to completion with no cancel path available (`run.cancelled` is false and the picker is closed), mutates the main-realm store and moves originals, and later the continuation overwrites `selectedIds`, `decalRefs`, `status` and possibly `images` (`:313-320`) — clobbering a reopened picker's fresh `loading`/library state (if the user reopened while the conversion was running). The same missing `open.value` check exists on the pre-existing `openDialog` await at `:243`; `openPicker` at `:169` already models the guard `if (!open.value) return;`. This is a direct residual of the 65-14 plan's own statement that while registration is pending the picker is not converting, and `cancel()` has no way to target a pending registration.
**Fix:** Re-check the picker state after the registration await (and after the dialog await) and clean up the just-recorded batch when aborting; also make the close branch of `cancel()` invalidate the in-flight attempt:
```ts
await ports.beginDecalConversionBatch?.(jsonPaths);
if (!open.value || importAttemptRef.current !== attempt) {
  // Nothing was started; release the batch registered above (new port or batch id finish).
  await ports.finishDecalConversionBatch?.(jsonPaths);
  return;
}
```
```ts
// cancel(), non-converting branch
open.value = false;
selectedIds.value = [];
status.value = { kind: 'idle' };
importAttemptRef.current += 1;
```
Alternatively set a pending-run record before awaiting registration so a Cancel during the await marks it cancelled and prevents the post-await start. The cleanup call avoids leaving the batch in `batch_paths` (see WR-11).

### WR-11: Batch registration and pending cancels leak when a decal request never reaches the main realm

**File:** `app/src/lib/physicPaintBridge.ts:2965-2969`, `2991-2993`, `3221`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:219-224`; `app/src-tauri/src/commands/decal_conversion.rs:33-41`, `74-82`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12280-12288`
**Issue:** Batch registration is owned by the picker/Studio (via `beginDecalConversionBatch`, `PhysicsPaintStudio.tsx:12292-12295`), but cleanup exists only in the main-realm `importDecals` `finally` (`physicPaintBridge.ts:2991-2993`). If `requestImageImport` fails before the main handler executes, nothing clears the registration. The concrete trigger is line `3221`: `await eventApi.emitTo('main', ...)` is still unguarded (65-13 guarded only the main→Studio emit at `:3237-3241`). A rejected `emitTo` rejects out of `requestImageImport` and `importDecalPacks`, so the main listener never runs `importDecals`; the picker-registered `batch_paths` entry stays. If the user clicked Cancel while that request was settling, `cancelDecalImport` is fire-and-forget (`BackgroundAssetPickerView.tsx:219-220`) and `request_cancel` sees the path in `batch_paths` with no active flag and inserts `pending` (`commands/decal_conversion.rs:77-78`). Nothing ever calls `clear_pending_cancels`. The next import of the same pack then hits `begin_conversion`'s pending consumption (`:38-40`) → `CANCELLED_ERROR` → main loop breaks with `errors: []` (`physicPaintBridge.ts:2979`) → `applyPhysicPaintImageImportRequest` returns `ok: true` (`:2882`) → Studio's `importDecalPacks` does not throw with empty errors (`PhysicsPaintStudio.tsx:12285`) → picker settles idle having converted nothing and shown no error (a second retry works). The same leak occurs if the main listener is not installed and the watchdog times out (then a later cancel or retry interacts with stale `batch_paths`), or after the WR-10 fix bails out right after registering. Additionally, the `finally` ignores the `Result` of `clearDecalConversionCancels` (`physicPaintBridge.ts:2992`; `safeInvoke` resolves `{ ok: false, error }` rather than rejecting), so a failed clear is silent.
**Fix:** Make dispatch failure non-throwing and give the batch lifecycle a single owner that always cleans up. At minimum:
```ts
// requestImageImport, replacing the unguarded await at physicPaintBridge.ts:3221
try {
  await eventApi.emitTo('main', PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT, { operationId, paths: [...paths], kind: kind ?? 'image' });
} catch (error) {
  return failedImageImportResult(operationId, `Image import request failed: ${String(error)}`);
}
```
and call `clearDecalConversionCancels(paths)` (or the batch-id finish from CR-08) from the Studio-side `importDecalPacks`/picker path whenever the request fails before the main handler could run — e.g., in the Studio port's `finally` after `requestImageImport` settles with a dispatch error, and when the registration-abort path in WR-10 returns. With batch ids, main-side and Studio-side cleanup can both be idempotent and safe. Also inspect/log a non-ok `clearDecalConversionCancels` result instead of discarding it.

### WR-12: Progress watchdog can expire during a healthy long lossless encode and does not cancel the conversion it abandons

**File:** `app/src/lib/physicPaintBridge.ts:3178-3216`; `app/src-tauri/src/services/decal_conversion.rs:362-370`, `1015`, `1095-1208`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:293-304`
**Issue:** The 60 000 ms inactivity watchdog is reset only by `decal-conversion-progress` events whose payload passes `isDecalConversionProgress` and whose `jsonPath` is requested (`physicPaintBridge.ts:3200-3213`). The Rust converter emits only at fixed milestones — 0 (`services/decal_conversion.rs:1015`), 10 (`:1095`), 20 (`:1141`), 35/50/65/80 (one per map at `:1161`), and 100 (`:813`) — and `encode_lossless_webp` runs lossless WebP with `method = 6`, `quality = 100`, `exact = 1` (`:362-370`), libwebp's slowest lossless profile, once per full-resolution map. There is no progress event during the entire 10→20 stretch (basecolor+opacity decode, full-res diffuse encode, thumbnail build/encode, staging) nor during the 80→100 stretch (bump+displacement decode, height build, full-res height encode, staging, finalize renames, originals move, commit). A single 8K method-6 lossless encode can exceed 60 s, so the watchdog fires `Decal conversion timed out` on a healthy conversion. Worse, the watchdog only resolves the local promise (`physicPaintBridge.ts:3204-3207`); it never sends `cancel_decal_conversion`, so the main realm keeps encoding, writes outputs, moves originals into `original_quixel_files` and updates its `imageStore` for a request the picker already failed and whose result listener is removed in `finally` (`:3223-3228`). The user sees an error while files were changed and the main store registered the decal (Studio store/server divergence until a later refresh or retry, where D-04 may then skip and recover).
**Fix:** Emit progress inside the long phases so the watchdog measures real inactivity — e.g., report 15 before the diffuse encode / 18 after it, 90 before the height encode / 95 after it and 98 after the finalize loop — and lower the risk further by raising the threshold for large packs. On timeout, also cancel the server-side work for the requested paths before resolving the failed result:
```ts
const armWatchdog = () => {
  if (watchdog) window.clearTimeout(watchdog);
  watchdog = window.setTimeout(() => {
    for (const path of paths) void cancelDecalConversion(path);
    resolveResult(failedImageImportResult(operationId, 'Decal conversion timed out'));
  }, DECAL_IMPORT_PROGRESS_WATCHDOG_MS);
};
```
(Import `cancelDecalConversion` from `./decalConversion`; the command returns a `Result` and never rejects.)

### WR-13: Pack-folder exclusivity and existing-set lookup key on unnormalized path strings

**File:** `app/src-tauri/src/services/decal_conversion.rs:312-346`, `1032-1033`; `app/src-tauri/src/commands/decal_conversion.rs:47-51`, `57-59`; `app/src/lib/physicPaintBridge.ts:2975-2976`, `3003-3014`
**Issue:** `pack_folder_key` (`services/decal_conversion.rs:339-346`) returns `resolve_pack_folder(json_parent_dir(...)).to_string_lossy()` with no canonicalization or lexical component normalization, and the registry keys `active_folders` by that raw string and `active` by the raw `json_path` (`commands/decal_conversion.rs:47-59`). Two spellings of the same folder are distinct keys: macOS `/tmp/pack` vs `/private/tmp/pack` (symlink), case variants on case-insensitive APFS, `..` segments (`Path` comparison does not resolve parent dirs; `json_parent_dir` only joins relative paths to cwd at `:318-320`), repeated separators or trailing forms in the raw string map, and `to_string_lossy` maps distinct non-UTF-8 path bytes to U+FFFD (collision). Because CR-07 exclusivity is enforced purely by these string keys, two concurrent conversions of the same folder through different spellings both pass `begin_conversion` and interleave `finalize_staged`/`cleanup_staged`/`commit_staged` on the same output and `.bak` names and race on the same `original_quixel_files` — the exact corruption CR-07 exists to prevent. On the D-04 skip path, the frontend derives the folder with a naive slash split (`resolveDecalPackFolder`, `physicPaintBridge.ts:3003-3014`) and compares `set.folder_path === folder` (`:2976`), while Rust compares `Path::new(&existing_set.folder_path) == pack_folder` (`services/decal_conversion.rs:1033`), which also does not resolve symlinks, case, or `..`; an existing set can therefore be missed and the pack unnecessarily reconverted (with originals already in `original_quixel_files`, the reconversion takes the "skips inside sources" path).
**Fix:** Compute one canonical folder identity in Rust and use it everywhere: canonicalize with `fs::canonicalize(pack_folder)` when the directory resolves (the JSON exists at conversion time), falling back to component-based lexical normalization (resolve `.` and `..`, collapse separators, make absolute) when it does not; store and compare that normalized string in `active_folders`, the registry keys, and `MceDecalSet.folder_path`, and pass it through `pack_folder_key`. On the TypeScript side, avoid re-deriving folder identities with a different algorithm — normalize `resolveDecalPackFolder` with the same rules (or have the conversion/request return the canonical `folder_path` and compare against it, case-insensitively only where the filesystem is case-insensitive).

## Info

### IN-06: Stale `#[allow(dead_code)]` on `complete_after_finalize_with`

**File:** `app/src-tauri/src/services/decal_conversion.rs:769-779`
**Issue:** `complete_after_finalize_with` carries `#[allow(dead_code)]` at line `771`, but it is called from `complete_after_finalize` (`:759`), which is called from `convert_pack_with_cancel` (`:1208`) — it is reachable in non-test builds. The attribute is unnecessary and misleading (unlike `move_originals` at `:691-698`, which is genuinely test-only and needs it).
**Fix:** Delete the `#[allow(dead_code)]` line at `:771`.

### IN-07: Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps

**File:** `app/src-tauri/src/services/decal_conversion.rs:679-683`
**Issue:** Folding destination basenames with `name.to_lowercase()` unconditionally rejects `sub1/same.png` + `sub2/Same.png` even on case-sensitive filesystems (Linux ext4), where both are distinct legitimate originals — a false preflight error introduced by the IN-05 fix. Conversely, `to_lowercase` is not full Unicode case folding/normalization: names differing by Unicode normalization (`é` NFC vs NFD) on normalization-insensitive APFS are still not detected in preflight (the `move_file` `dst.exists()` refusal at `:633-638` catches them during the move and rolls back, so the result is a late, misleading error rather than corruption).
**Fix:** Keep the conservative fold if cross-platform simplicity is preferred, but document the Linux false-rejection and consider limiting the case-insensitive comparison to case-insensitive targets (`cfg!(any(target_os = "macos", target_os = "windows"))` or a filesystem probe) and normalizing Unicode (NFC) before folding when practical.

### IN-08: `restore_moved_originals` silently swallows restore failures

**File:** `app/src-tauri/src/services/decal_conversion.rs:702-706`
**Issue:** `restore_moved_originals` calls `let _ = move_file(to, from);` for every moved pair and ignores the error. If restoring an original fails (e.g., something recreated the source path, or permissions changed), the file stays under `original_quixel_files` while the caller returns only `CANCELLED_ERROR` or the original move error; the user is not told that an original was left in the staging folder, and the pack's source files appear missing from the pack folder.
**Fix:** Return the failed restore pairs (or collect them into the error string) so the caller can report exactly which originals remain under `original_quixel_files`; e.g., `fn restore_moved_originals(moved: &[(PathBuf, PathBuf)]) -> Vec<(PathBuf, PathBuf)>` and append a message naming them to the returned error.

### IN-09: Empty `original_quixel_files` directory is left behind on a mid-move cancel

**File:** `app/src-tauri/src/services/decal_conversion.rs:784-804`
**Issue:** `create_dir_all(originals_dir)` runs at `:786` before `move_originals_with`, whose first cancel check (`:718-721`) can immediately abort. A cancel arriving in that window restores all files (none moved) but leaves the newly created empty `original_quixel_files` directory. The existing cancel tests pre-create the directory (`:2768-2771`) or cancel before `create_dir_all` (`cancel_after_finalize_...`), so they do not catch it. Harmless to conversion, but it mutates the user's pack folder on a cancelled run.
**Fix:** After restoring on cancellation/rollback in `complete_after_finalize_with`, attempt `let _ = fs::remove_dir(originals_dir);` (it only removes the directory when empty), or create the directory lazily inside the first successful move.

### IN-10: A panic inside conversion leaks the active path and folder entries in the global registry

**File:** `app/src-tauri/src/commands/decal_conversion.rs:109-141`
**Issue:** `convert_decal_pack` calls `finish_conversion` only after `convert_pack_with_cancel` returns (`:137-139`). A panic while converting (e.g., inside an image decoder or an arithmetic/indexing path) unwinds past that call and leaves `active[json_path]` and `active_folders[folder_key]` in the process-global `OnceLock<Mutex<DecalCancelRegistry>>` forever. Every later conversion of that pack errors with `decal pack: conversion already running for <path>` (or `in <folder>`), and only an app restart clears it. The registry lock itself is not held during conversion, so it is not poisoned; the entries are simply never removed.
**Fix:** Make cleanup unwind-safe with a guard whose `Drop` calls `finish_conversion`:
```rust
struct ActiveConversionGuard<'a> {
    registry: &'static Mutex<DecalCancelRegistry>,
    json_path: String,
    flag: Arc<AtomicBool>,
}
impl Drop for ActiveConversionGuard<'_> {
    fn drop(&mut self) {
        if let Ok(mut registry) = self.registry.lock() {
            finish_conversion(&mut registry, &self.json_path, &self.flag);
        }
    }
}
```
Construct it right after `begin_conversion` succeeds in `convert_decal_pack` and remove the manual `finish_conversion` call.

---

_Reviewed: 2026-12-15T15:59:06Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
