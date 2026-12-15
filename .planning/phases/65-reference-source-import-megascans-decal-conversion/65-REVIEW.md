---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T18:01:05Z
depth: deep
files_reviewed: 1
files_reviewed_list:
  - app/src-tauri/src/commands/decal_conversion.rs
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
  necessity: 1
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T18:01:05Z
**Depth:** deep
**Files Reviewed:** 1
**Status:** issues_found

## Summary

Deep adversarial review of `app/src-tauri/src/commands/decal_conversion.rs` at the WR-18 fix head (`437932ee7`). Cross-file call-chain tracing covered `services/decal_conversion.rs` (`pack_folder_key`, `folder_identity_key`, `convert_pack_with_cancel`, `CANCELLED_ERROR`), `lib.rs` command registration, and the TS batch lifecycle (`decalConversion.ts`, `physicPaintBridge.ts`, `PhysicsPaintStudio.tsx`, `BackgroundAssetPickerView.tsx`). No structural-findings payload or external-reviewer evidence was provided; the necessity rubric was read.

The WR-18 fix is correct and complete for its stated case: `pending` now maps each path to every owning batch id (`HashMap<String, HashSet<u64>>`), `request_cancel` inserts the calling batch id without overwriting another live batch's owner, `begin_conversion` consumes only the calling batch's pending owner and removes the entry only when its set becomes empty, and `finish_batch` removes only its own batch id and drops empty sets. The new regression test `cancels_from_two_live_batches_on_a_queued_path_keep_both_pending_owners` exercises the A/B double-cancel scenario, and all 22 Rust unit tests in `commands::decal_conversion::tests` pass (`cargo test --lib commands::decal_conversion::tests`). No new Critical defects, security vulnerabilities, or behavioral regressions were introduced by the fix.

The remaining findings in the file are the previously recorded open defects that the WR-18 commit did not touch: the necessity warning on the dead/impossible orphan-owner machinery in `clear_pending_cancels` (and its stale doc comment), the stale doc comment on `cancel_decal_conversion`, and the panic-safety leak of active registry entries. They are re-reported below with updated line numbers.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied. WR-18 is verified fixed and is not re-reported.

## Warnings

### WR-19: Impossible-state guard — orphan-batch branch in `clear_pending_cancels` cannot occur (and its doc claims a registration clear it does not perform)

**File:** `app/src-tauri/src/commands/decal_conversion.rs:137-145`, `250-259`
**Category:** necessity
**Issue:** Every `pending` owner is inserted only in the branch that verifies `batches[id]` contains the path (`request_cancel`, lines 112-124), and the only code that removes a `batches` entry is `finish_batch` (lines 129-135), which removes that batch id from every `pending` owner in the same locked section. No reachable path therefore leaves a `pending` owner whose batch id is absent from `registry.batches`; under the registry invariant, the `owners.retain(|owner| live.contains(owner))` filter in `clear_pending_cancels` keeps every owner and the trailing empty-set sweep removes nothing, making the command a no-op for all reachable states. The unit test at lines 738-745 reaches the branch only by mutating `registry.batches` directly. The command is also dead from production: `clear_decal_conversion_cancels` is registered at `lib.rs:966` but its TS wrapper (`decalConversion.ts:100-104`) has no production caller (only `decalConversion.test.ts`), and the doc comment at lines 250-252 claims it clears "batch registration recorded for paths of a finished batch", which the function never touches (the test at lines 783-793 asserts live registrations survive).
**Fix:** Remove `clear_pending_cancels`, the `clear_decal_conversion_cancels` command, its `lib.rs` registration, the TS wrapper and its tests. If the seam is intentionally kept, delete the impossible orphan filter, make the command remove only the given paths' pending entries per the actual contract, and correct the doc comment to state it never removes a batch registration.

## Info

### IN-13: Stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records

**File:** `app/src-tauri/src/commands/decal_conversion.rs:212-221`
**Issue:** The doc comment says the command requests cancellation "or record[s] a pending cancel when the path is registered in the current batch and has not started yet", but `cancel_decal_conversion` calls `request_cancel(&mut registry, &json_path, None)`, and the `batch.is_none()` legacy path never inserts into `pending` (it only flags an active conversion, as asserted by `legacy_request_cancel_without_a_batch_flags_only_active_and_never_records_pending` at lines 702-718). Only `cancel_decal_conversion_in_batch` records pending cancels.
**Fix:** Reword the doc comment to: "Request cancellation of an in-flight conversion for this JSON path (legacy, unscoped). Pending cancels for queued paths are recorded only by `cancel_decal_conversion_in_batch`."

### IN-10: A panic inside conversion leaks the active path and folder entries in the global registry

**File:** `app/src-tauri/src/commands/decal_conversion.rs:187-196`
**Issue:** `begin_conversion` inserts the active path and active-folder entries under `cancel_registry()` (lines 85-91), then runs `decal_conversion::convert_pack_with_cancel` at lines 187-192. Cleanup via `finish_conversion` only runs on normal return inside `if let Ok(mut registry) = cancel_registry().lock()` at lines 194-196; a panic unwinding through the conversion skips it, leaving the path and folder permanently marked active so every later conversion of that pack fails with "conversion already running" until the app restarts. The `if let Ok` also silently skips cleanup if the mutex is ever poisoned.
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

_Reviewed: 2026-12-15T18:01:05Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
