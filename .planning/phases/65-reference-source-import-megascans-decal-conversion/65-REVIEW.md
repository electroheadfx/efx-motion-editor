---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T17:40:57Z
depth: deep
files_reviewed: 1
files_reviewed_list:
  - app/src-tauri/src/commands/decal_conversion.rs
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
  necessity: 1
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T17:40:57Z
**Depth:** deep
**Files Reviewed:** 1
**Status:** issues_found

## Summary

Deep adversarial review of `app/src-tauri/src/commands/decal_conversion.rs` at the WR-14 gap-closure head (`3758add80`). Cross-file call-chain tracing covered `services/decal_conversion.rs` (`pack_folder_key`, `folder_identity_key`, `convert_pack_with_cancel`), `lib.rs` command registration, and the TS callers (`decalConversion.ts`, `physicPaintBridge.ts`, `PhysicsPaintStudio.tsx`, `BackgroundAssetPickerView.tsx`) to verify the registry contract end to end. No structural-findings payload or external-reviewer evidence was provided; all findings below come from direct source review. The necessity rubric was read.

The WR-14 fix is correct for its stated case: `request_cancel` now returns early only after flagging an active conversion owned by the calling batch, and a batch-scoped cancel for a path registered in the calling batch while active under another batch falls through to the pending insertion. The added regression test exercises the A-active/B-queued scenario and the later `Ok(None)` consumption. No Critical defects or security vulnerabilities were found. Two Warnings remain in the registry: the single-owner `pending` slot silently overwrites another live batch's pending cancel for the same path (so a cancelled queued pack can still convert), and the legacy `clear_pending_cancels` machinery guards an orphan state that cannot occur through the API while carrying a stale doc comment that claims a registration clear it never performs. Two Info items cover a stale doc comment on the legacy `cancel_decal_conversion` command and a panic-safety gap that leaks active registry entries.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied.

## Warnings

### WR-18: Second batch-scoped cancel overwrites another live batch's pending cancel for the same path

**File:** `app/src-tauri/src/commands/decal_conversion.rs:19` (and `108-109`)
**Issue:** `pending` is a single-owner map (`HashMap<String, u64>`), and `request_cancel` inserts unconditionally with `registry.pending.insert(json_path.to_string(), id)`. If a path `P` is registered in two live batches A and B (the overlapping-retry scenario CR-08 explicitly supports; the existing tests register the same path in two batches), and the user cancels `P` in A and then in B, the second call overwrites `pending[P] = A` with `pending[P] = B`. When A later calls `begin_conversion(P, ..., Some(A))`, the pending lookup compares only `pending.get(P) == Some(&A)`, sees `B`, and starts A's conversion uncancelled — the pack the user cancelled still converts, writes its outputs and moves its originals into `original_quixel_files`. This is the same failure class the CR-06 / WR-14 fixes were meant to close, just reached through two cancels instead of one cancel plus an active conversion.
**Fix:** Keep every pending owner for a path, for example:
```rust
// field
pending: HashMap<String, HashSet<u64>>, // path -> batches that cancelled it

// request_cancel fall-through
if let Some(id) = batch {
    if registry
        .batches
        .get(&id)
        .is_some_and(|paths| paths.contains(json_path))
    {
        registry.pending.entry(json_path.to_string()).or_default().insert(id);
    }
}

// begin_conversion: consume only this batch's pending entry
if let Some(owners) = registry.pending.get_mut(json_path) {
    if owners.remove(&id) {
        if owners.is_empty() {
            registry.pending.remove(json_path);
        }
        return Ok(None);
    }
}

// finish_batch: drop only this batch's pending entries
registry.pending.retain(|_, owners| {
    owners.remove(&batch_id);
    !owners.is_empty()
});
```
Add a regression test: register `P` in A and B, call `request_cancel(P, Some(A))` then `request_cancel(P, Some(B))`, and assert both `begin_conversion(..., Some(A))` and `begin_conversion(..., Some(B))` return `Ok(None)` when reached while queued.

### WR-19: Impossible-state guard — orphan-batch branch in `clear_pending_cancels` cannot occur (and its doc claims a registration clear it does not perform)

**File:** `app/src-tauri/src/commands/decal_conversion.rs:120-130`, `235-244`
**Category:** necessity
**Issue:** `clear_pending_cancels` exists solely to remove `pending[path]` when its owner has no entry in `registry.batches`. That guarded state cannot be produced through the API: `pending` is only inserted at lines 102-110 inside a branch that requires `batches.get(&id).is_some_and(|paths| paths.contains(json_path))`, and `finish_batch` (lines 115-118) removes the batch entry and every pending entry owned by it together under the same mutex — no path removes a `batches` entry without also removing its pending owners. The unit test can reach the branch only by mutating the registry directly (`registry.batches.remove(&orphan_batch)` at line 680). In addition the command is dead from production: `clear_decal_conversion_cancels` is registered in `lib.rs:966`, but its TS wrapper (`decalConversion.ts:100-104`) has no production caller (only `decalConversion.test.ts`), and its doc comment at lines 235-237 claims it clears "batch registration recorded for paths of a finished batch", which the function never touches (the test at line 733 assert live registration survives).
**Fix:** Remove `clear_pending_cancels`, the `clear_decal_conversion_cancels` command, its `lib.rs` registration, the TS wrapper and its tests. If the seam is intentionally kept for compatibility, delete the impossible orphan branch, make the command remove only the given paths' pending entries owned by no live batch per the actual contract, and correct the doc comment to say it never removes a batch registration.

## Info

### IN-13: Stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records

**File:** `app/src-tauri/src/commands/decal_conversion.rs:197-205`
**Issue:** The doc comment says the command requests cancellation "or record[s] a pending cancel when the path is registered in the current batch and has not started yet", but `cancel_decal_conversion` calls `request_cancel(&mut registry, &json_path, None)`, and the `batch.is_none()` legacy path never inserts into `pending` (it only flags an active conversion; asserted by `legacy_request_cancel_without_a_batch_flags_only_active_and_never_records_pending` at lines 644-660). Only `cancel_decal_conversion_in_batch` records pending cancels.
**Fix:** Reword the doc comment to: "Request cancellation of an in-flight conversion for this JSON path (legacy, unscoped). Pending cancels for queued paths are recorded only by `cancel_decal_conversion_in_batch`."

### IN-10: A panic inside conversion leaks the active path and folder entries in the global registry

**File:** `app/src-tauri/src/commands/decal_conversion.rs:172-183`
**Issue:** `begin_conversion` inserts the active path/folder entries under `cancel_registry()`, then runs `decal_conversion::convert_pack_with_cancel`. Cleanup via `finish_conversion` only runs on normal return (lines 179-181); a panic unwinding through the conversion skips it, leaving the path and folder permanently marked active so every later conversion of that pack fails with "conversion already running" until the app restarts. The registry `active_folders` entry leaks just as badly as the active path.
**Fix:** Release through an RAII guard so cleanup runs on unwind as well:
```rust
struct ActiveConversionGuard {
    json_path: String,
    flag: Arc<AtomicBool>,
}
impl Drop for ActiveConversionGuard {
    fn drop(&mut self) {
        if let Ok(mut registry) = cancel_registry().lock() {
            finish_conversion(&mut registry, &self.json_path, &self.flag);
        }
    }
}
```
Construct the guard immediately after `begin_conversion` succeeds and remove the manual post-result cleanup block.

---

_Reviewed: 2026-12-15T17:40:57Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
