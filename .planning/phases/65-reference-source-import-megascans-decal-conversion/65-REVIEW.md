---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T13:55:41Z
depth: deep
files_reviewed: 10
files_reviewed_list:
  - app/src-tauri/src/commands/decal_conversion.rs
  - app/src-tauri/src/lib.rs
  - app/src-tauri/src/services/decal_conversion.rs
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
  - app/src/lib/decalConversion.test.ts
  - app/src/lib/decalConversion.ts
  - app/src/lib/physicPaintBridge.test.ts
  - app/src/lib/physicPaintBridge.ts
findings:
  critical: 2
  warning: 4
  info: 2
  total: 8
  necessity: 1
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T13:55:41Z
**Depth:** deep
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Incremental deep adversarial review of the 10 files changed since the previous review commit `e280d04a82293fcf4d39619426351b9cd8fa0c2` (gap-closure plans 65-08, 65-09, 65-10). No structural-findings payload or external-reviewer evidence was provided; every finding below comes from direct source review.

The gap-closure diff addresses all five prior Critical findings (CR-01..CR-05): the conversion run and import attempt token now live in `useRef` slots, cancelled continuations are discarded after every await, the Rust cancel registry has a pending half with a registered clear command, the decal request arms no fixed timeout, rollback restores `.bak`'d pre-existing outputs, and duplicate original basenames / overwrite-refusing `move_file` are in place. The new tests (`c11`-`c13`, bridge cancel/timeout rows, Rust registry and rollback rows) exercise each fix.

Two new Critical defects remain in the cancellation contract itself: the pending-cancel lifecycle is not batch-scoped, so a cancel arriving after a batch's one-shot clear (or after a pack's convert has already settled) leaves a stale pending entry that silently cancels the next import of that pack; and two conversions of the same path can overlap after cancel-then-retry, corrupting the active-flag registry and interleaving finalize/rollback on the same output files. Four warnings cover a partial-file leak in `move_file`'s copy fallback, cancellation being ignored once `move_originals` starts, an unbounded wait with no progress watchdog, and one necessity finding (a dead `.catch` on a non-rejecting promise). Prior WR-01..WR-05 and IN-01..IN-03 remain tracked in `65-REVIEW-DISPOSITION.md` (IN-02 sits in a scoped file, `decalConversion.ts`, but that function is unchanged by this diff) and are not re-counted here.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied.

## Critical Issues

### CR-06: Stale pending cancel survives the batch and silently cancels the next import of a pack

**File:** `app/src-tauri/src/commands/decal_conversion.rs:24-52`, `71-102`; `app/src/lib/physicPaintBridge.ts:2961-2989`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:200-224`, `262-293`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12308-12309`
**Issue:** The pending half of the cancel registry is cleared exactly once per batch in `importDecals`'s `finally` (`physicPaintBridge.ts:2986-2988`), but there are two ways a `cancel_decal_conversion` command for the same path arrives after that clear; in both cases `request_cancel` (`commands/decal_conversion.rs:40-46`) sees no active flag and inserts the path into `pending`, leaving it registered after the batch ends:

1. The picker tracks only a batch-level flag: `run.conversionInFlight` stays `true` until the whole `importDecalPacks(jsonPaths)` promise settles (`BackgroundAssetPickerView.tsx:267`, cleared at `291` after `await importDecalPacks` resolves). But in the main realm the per-pack `convert_decal_pack` call settles earlier: `finish_conversion` removes the active entry (`commands/decal_conversion.rs:98-100`), then `importDecals` breaks/finishes the loop and awaits `clearDecalConversionCancels(paths)` before returning (`physicPaintBridge.ts:2982-2988`), and only afterwards does the main listener emit the result (`physicPaintBridge.ts:3204-3208`) for the picker to resolve its promise. While that round trip is in flight the picker still shows `{ kind: 'converting', percent: 100 }` (Rust emits `100` at `services/decal_conversion.rs:1101` before returning) and `run.conversionInFlight` is still `true`, so a Cancel click enters the converting branch and fires `cancelDecalImport(paths)` (`BackgroundAssetPickerView.tsx:209-214`). The batch clear has already run (it precedes the result emit), so this late cancel inserts `pending` entries that nothing will ever clear. The same window exists for a single-pack conversion and for a failed pack (status stays `converting` until the result arrives).
2. `cancelDecalImport` fires all path cancels in parallel and is not awaited by the picker (`PhysicsPaintStudio.tsx:12308-12309`; `BackgroundAssetPickerView.tsx:214`). The Rust commands are `#[tauri::command(async)]` tasks on a multi-threaded runtime, so a cancel for a queued path can be processed after the main realm's clear even if its IPC message was posted earlier.

Consequence: the next time that pack is imported, `begin_conversion` consumes the leaked pending entry (`commands/decal_conversion.rs:28-30`) and `convert_decal_pack` returns `Err(CANCELLED_ERROR)` before running (`75-77`); `importDecals` breaks on the cancelled outcome without recording an error (`physicPaintBridge.ts:2973-2974`) and returns `{ refs: [], errors: [] }`; `applyPhysicPaintImageImportRequest` reports `ok: true` (`2882`); `importDecalPacks` in Studio (`PhysicsPaintStudio.tsx:12280-12288`) only throws when `errors.length > 0`, so it resolves `{ decalIds: [] }`; the picker refreshes and settles idle having converted nothing and shown no error. The entry was consumed, so a second retry works — the user sees a silent no-op import. This directly violates 65-10's must-have "Never leave a pending cancel registered after a batch ends".
**Fix:** Scope pending cancels to a live batch instead of a global path set, so a cancel arriving after the batch closes is dropped rather than remembered:
```rust
#[derive(Default)]
struct DecalCancelRegistry {
    active: HashMap<String, Arc<AtomicBool>>,
    pending: HashSet<String>,
    /// Paths of the batch(es) currently being imported; closed by clear.
    batch_paths: HashSet<String>,
}
fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str) {
    if let Some(flag) = registry.active.get(json_path) {
        flag.store(true, Ordering::SeqCst);
    } else if registry.batch_paths.contains(json_path) {
        registry.pending.insert(json_path.to_string());
    }
    // Late cancel for a closed/finished batch: ignore instead of leaking pending.
}
```
Register the batch (e.g., a `begin_decal_batch(paths)` command called from `importDecals`, or the request `operationId` threaded through `applyPhysicPaintImageImportRequest` into `importDecals` and into cancel/clear commands) and have `clear_decal_conversion_cancels` remove the paths from both `pending` and `batch_paths`. Alternatively, move cancellation ownership into the main realm keyed by `operationId`: Studio posts `cancelImageImport(operationId)` to main; main marks the batch cancelled, stops the loop between packs, and forwards `cancel_decal_conversion` only for the currently active Rust path — then no cross-realm pending set exists to go stale. In addition, the picker should not fire a per-path cancel once the batch is already settling; a batch token would make that explicit.

### CR-07: Overlapping conversions of the same pack overwrite the active cancel flag, break cancel, and interleave finalize/rollback on the same outputs

**File:** `app/src-tauri/src/commands/decal_conversion.rs:24-38`, `71-102`; `app/src-tauri/src/services/decal_conversion.rs:572-583`, `1070-1099`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:220-224`, `231-234`
**Issue:** `cancel()` resets `importing.value = false` immediately (`BackgroundAssetPickerView.tsx:222`, required by 65-09) so the user can start a new import while the previous `convert_decal_pack` is still running in Rust. The cache of cancel checkpoints is sparse: `is_cancelled` is polled only at `services/decal_conversion.rs:896, 968, 1021, 1036, 1077` — a cancel that lands during the map decode/encode (`974-995`) or during finalize (`1070-1075`) is noticed late, and any cancel arriving after the `1077` check is never observed at all because the originals move + commit + `report_progress(100)` (`1084-1101`) have no cancel check. After a cancel, the JSON file is still at its original path (originals move only at the end), so the natural cancel-then-retry of the same pack starts a second `convert_decal_pack` for the same `json_path` while the first is still active.

Then, in `commands/decal_conversion.rs`:
- `begin_conversion` (`31-32`) unconditionally inserts the new flag, overwriting the old `Arc<AtomicBool>` in `active[path]`.
- When the old conversion returns, `finish_conversion` (`36-38`, called at `98-100`) unconditionally removes `active[path]`, deleting the **new** conversion's flag. A subsequent `request_cancel` for the new conversion finds no active entry and inserts a pending cancel that never stops the running conversion (and leaks per CR-06), so Cancel silently fails and the conversion continues to move originals and write outputs.

Concurrently, both runs operate on identical `dest_path`s for the same pack folder: each has its own uuid temp/backup, but `cleanup_staged` (`services/decal_conversion.rs:572-583`) deletes `item.dest_path` whenever its own `renamed` is true and restores its own `.bak`. The old run's rollback (e.g., triggered by the late cancel) can therefore remove the new run's just-finalized output and restore the old backup over it, and `commit_staged` (`586-592`) can delete the backup belonging to the other run. The result can be a returned `MceDecalSet` whose files were exchanged/removed or a mix of old and new maps, plus two `move_originals` passes racing on the same originals directory (`dst.exists()` refusal / rollback). The registry is also keyed only by raw `json_path`, while the actual output destination is derived from `output_prefix(&pack)` / pack folder (`services/decal_conversion.rs:972, 997`), so two JSON files resolving to the same pack folder can overlap the same outputs while both are considered distinct active entries.
**Fix:** Make `begin_conversion` refuse a second active conversion for the same path and make `finish_conversion` verify it is removing its own flag; reject overlapping pack-folder targets too:
```rust
fn begin_conversion(
    registry: &mut DecalCancelRegistry,
    json_path: &str,
) -> Result<Option<Arc<AtomicBool>>, String> {
    if registry.pending.remove(json_path) {
        return Ok(None);
    }
    if registry.active.contains_key(json_path) {
        return Err(format!("decal pack: conversion already running for {json_path}"));
    }
    let flag = Arc::new(AtomicBool::new(false));
    registry.active.insert(json_path.to_string(), Arc::clone(&flag));
    Ok(Some(flag))
}

fn finish_conversion(registry: &mut DecalCancelRegistry, json_path: &str, flag: &Arc<AtomicBool>) {
    if registry.active.get(json_path).is_some_and(|active| Arc::ptr_eq(active, flag)) {
        registry.active.remove(json_path);
    }
}
```
Propagate the busy error from `convert_decal_pack` (it becomes a per-file error in `importDecals`, so the user sees "conversion already running" and retries once the first finishes). Key exclusivity by the resolved pack folder/output prefix (or serialize conversions per folder) so two JSONs targeting one folder cannot interleave `finalize_staged`/`cleanup_staged`. On the TypeScript side, consider keeping the import button disabled for the same paths until the previous request settles, or surface the busy error instead of a silent retry.

## Warnings

### WR-06: `move_file` copy fallback leaks a partial destination when `fs::copy` fails

**File:** `app/src-tauri/src/services/decal_conversion.rs:603-621`
**Issue:** In the rename-fails copy fallback, `fs::copy(src, dst)` creates `dst` and writes into it; if it fails midway (disk full, read error, permission), `map_err(...)?` returns without removing the partially written `dst`. The caller `move_originals` restores previously moved pairs and `cleanup_staged` rolls back the outputs, but the partial file stays in `original_quixel_files`. Every later conversion of this pack then fails `preflight_originals_move`'s `destination.exists()` check (`:643-648`) with `decal pack: original_quixel_files already contains <name>` until the user manually deletes the partial file — the pack is permanently stuck. The `move_file` cleanup is only on the `remove_file(src)` failure branch (`613-619`), not on the `copy` failure branch.
**Fix:** Remove the destination created by this call when the copy fails (placement is safe because `dst.exists()` was already refused at `:597-601`):
```rust
if let Err(e) = fs::copy(src, dst) {
    let _ = fs::remove_file(dst);
    return Err(format!(
        "decal pack: failed to copy {} to {}: {e}",
        src.display(),
        dst.display()
    ));
}
```

### WR-07: Cancel is ignored after the post-finalize checkpoint while originals are moved and committed

**File:** `app/src-tauri/src/services/decal_conversion.rs:1077-1099`, `660-687`
**Issue:** The last `is_cancelled(cancel)` check is at line `1077`, immediately before the originals move. `move_originals` (`660-687`) performs no cancel check, and after it returns `commit_staged(&staged)` (`1099`) and `report_progress(100)` (`1101`) run unconditionally. A Cancel clicked while the status still shows converting (the ladder is at `80` until the very end) and landing after the `1077` check — during `move_originals` (which can fall back to copy+remove for large originals) or during `commit_staged` — is never observed: the conversion completes, moves every original into `original_quixel_files`, and returns `Ok`. The picker discards the outcome as cancelled (`BackgroundAssetPickerView.tsx:294`), so the UI returns to idle with nothing selected while the main realm has already registered the decal set and moved the files — UI and store diverge — and 65-08's must-have "A failure or cancel after outputs were finalized ... leaves ... every original unmoved" is violated.
**Fix:** Thread the cancel flag into `move_originals` and check it before each move and once after the loop; on cancellation restore the moved pairs in reverse and return `CANCELLED_ERROR`, letting the caller's `cleanup_staged` restore the outputs:
```rust
fn move_originals(
    to_move: &[PathBuf],
    originals_dir: &Path,
    cancel: Option<&AtomicBool>,
) -> Result<(), String> {
    let mut moved: Vec<(PathBuf, PathBuf)> = Vec::new();
    let restore = |moved: &[(PathBuf, PathBuf)]| {
        for (from, to) in moved.iter().rev() {
            let _ = move_file(to, from);
        }
    };
    for source in to_move {
        if is_cancelled(cancel) {
            restore(&moved);
            return Err(CANCELLED_ERROR.to_string());
        }
        // ... existing move_file + push ...
    }
    if is_cancelled(cancel) {
        restore(&moved);
        return Err(CANCELLED_ERROR.to_string());
    }
    Ok(())
}
```

### WR-08: Decal import request has no bounded wait and no progress watchdog; a lost or rejected result event hangs the picker in `converting` forever

**File:** `app/src/lib/physicPaintBridge.ts:3179`, `3185-3196`; `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:271`, `283`
**Issue:** `timeoutMs = kind === 'decal' ? 0 : 15_000` removes the fixed deadline (fixing CR-03) but puts no other bound on the request. The promise resolves only from a result event that matches `operationId` and passes `isPhysicPaintImageImportResult` (`:3185-3188`); an event that is never delivered or fails the guard leaves `requestImageImport` pending forever. Reachable loss paths: the main listener is not installed; the main listener's `emitResult` awaits `eventApi.emitTo` (`:3204-3208`) with no `try/catch`, so an `emitTo` rejection inside the async event callback produces no result and no response; the Studio-side event is dropped by the transport. Because the picker sets `status = { kind: 'converting', percent: 0 }` before awaiting and only the result resolves it (`BackgroundAssetPickerView.tsx:271-283`), the UI stays converting at 0% with no error until the user finds Cancel — and cancelling in that state re-enters the CR-06 stale-pending path because `conversionInFlight` is still true.
**Fix:** Add a progress-driven inactivity watchdog rather than a fixed total deadline: in `requestImageImport` for `kind === 'decal'`, subscribe to `decal-conversion-progress` (or pass the progress listener into the request) and reset a timer on each matching `jsonPath` progress event; on timeout resolve `failedImageImportResult(operationId, 'Decal conversion timed out')` and clean up. Also make the main-realm `emitResult` resilient: wrap `emitTo` in `try/catch` and always emit a failed result (or fall back to the window channels) so a transport failure still answers the caller.

### WR-09: Already-defended-elsewhere — unreachable `.catch` on the non-rejecting `clearDecalConversionCancels` promise

**File:** `app/src/lib/physicPaintBridge.ts:2987`
**Category:** necessity
**Issue:** `clearDecalConversionCancels` (`app/src/lib/decalConversion.ts:98-102`) is an `async` wrapper that directly returns `safeInvoke<void>(...)`, and `safeInvoke` (`app/src/lib/ipc.ts:24-31`) wraps the `invoke` call in `try/catch` and always resolves `{ ok: false, error }` — its promise cannot reject. The `.catch(() => undefined)` callback at `physicPaintBridge.ts:2987` therefore can never run; the "ignore failures" requirement is already satisfied because the bridge ignores the returned `Result`'s `ok` field. The guarded rejection state cannot occur in this stack.
**Fix:** Drop the dead handler (`await clearDecalConversionCancels(paths);`), or if the intent is to future-proof against a throwing implementation, note that contract in a comment. The failures the bridge cares about are already represented in the `Result`.

## Info

### IN-04: `commit_staged` silently ignores backup removal failures, leaving hidden `.bak` files

**File:** `app/src-tauri/src/services/decal_conversion.rs:586-592`
**Issue:** After a successful re-conversion the backups are removed with `let _ = fs::remove_file(backup_path);`. A removal failure (locked file on Windows, permissions) is silently swallowed, leaving hidden `.<name>.<uuid>.bak` files in the pack folder containing the previous outputs and violating the "no `.bak` remains after success" guarantee that the tests assert on the happy path. Outputs and originals are already committed at that point, so this is non-fatal, but the caller is told cleanup succeeded.
**Fix:** Return the names of backups that could not be removed (or log them) so the leftover is observable, e.g. `fn commit_staged(staged: &[StagedOutput]) -> Vec<PathBuf>` and report the leftovers; keep the conversion result unchanged.

### IN-05: Duplicate-basename preflight is case-sensitive and misses collisions on case-insensitive filesystems

**File:** `app/src-tauri/src/services/decal_conversion.rs:629-656`
**Issue:** `preflight_originals_move` tracks destination names in a `HashSet<String>` using the original case (`to_string_lossy`). On macOS (default case-insensitive APFS) and Windows, a pack whose sources include `sub1/same.png` and `sub2/Same.png` passes preflight (both names distinct in the set and neither destination exists yet). The converter then encodes and finalizes all seven outputs before `move_originals` fails at `move_file`'s `dst.exists()` refusal (`:597-601`) — a rollback still restores everything safely, but the user sees a misleading `refusing to overwrite existing file .../original_quixel_files/Same.png` error after the full conversion instead of the named `duplicate original basename` error, and the wasted work/re-finalize churns the pack outputs.
**Fix:** Fold destination names for the collision set (conservative across platforms):
```rust
let key = name.to_lowercase();
if !destination_names.insert(key) {
    return Err(format!("decal pack: duplicate original basename {name}"));
}
```

---

_Reviewed: 2026-12-15T13:55:41Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
