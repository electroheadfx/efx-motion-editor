---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 11
subsystem: decal-conversion-cancellation-cleanup-preflight
tags: [rust, decal-conversion, cancellation, rollback, copy-cleanup, backup-leftover, duplicate-basename, atomic-commit]
requires:
  - phase: 65-08
    provides: "backup-aware StagedOutput, rollback cleanup_staged, preflight_originals_move and non-destructive move_file/move_originals"
  - phase: 65-10
    provides: "convert_decal_pack command wiring with the active cancel flag and progress subscription"
provides:
  - "Cancel-honoring post-finalize tail: complete_after_finalize re-checks cancel before the originals move, threads the flag through move_originals_with (checked before each move and after the loop) restoring already-moved originals in reverse and rolling back outputs, and makes commit_staged the durable commit point after which cancel is no longer accepted and progress 100 is reported"
  - "copy_file_with_cleanup removes a partial destination when the fs::copy fallback fails; commit_staged retries a failed backup removal once and returns leftover backup paths that complete_after_finalize logs with eprintln without failing; preflight_originals_move compares duplicate basenames case-insensitively while naming the original mixed-case file"
affects:
  - 65-12
actuals:
  tokens: 5786
  tasks: 2
  commits: 4
plan_head_before: 7ba594ad03a400cb7f67e1d502f0ae36847ffd13
plan_head_after: 7f94d493e7b13bda19163c80e37629853b973854
tech-stack:
  added: []
  patterns:
    - "Test seams take an on_moved hook (move_originals_with, complete_after_finalize_with) and production wrappers pass a no-op hook, so tests toggle cancel before the first move, mid-move and after the last move deterministically"
    - "A copy helper accepts an injected FnOnce copy closure so tests can write partial bytes and fail, while move_file passes |from, to| fs::copy(from, to)"
    - "commit_staged is the durable commit point: it retries each backup removal once, returns leftovers instead of swallowing them, and cancel is no longer accepted after it runs"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
key-decisions:
  - "complete_after_finalize re-checks is_cancelled before commit_staged: on cancel it restores moved originals in reverse and calls cleanup_staged, so pre-existing outputs survive byte-for-byte and no original stays in original_quixel_files."
  - "move_originals takes Option<&AtomicBool>, checks cancel before each source move and after the loop, restores already-moved (source, destination) pairs in reverse via restore_moved_originals (ignoring individual restore errors), and returns the moved pairs on success."
  - "commit_staged is the durable commit point: once it runs, cancel is no longer accepted, backups are removed (retried once on failure) and progress 100 is reported; leftover backup paths are logged with eprintln without failing the conversion."
  - "Test seams move_originals_with and complete_after_finalize_with take an on_moved hook; production move_originals and complete_after_finalize pass a no-op hook."
  - "copy_file_with_cleanup takes a FnOnce copy closure because fs::copy's generic lifetime signature does not coerce to fn(&Path, &Path) -> io::Result<u64>; a failed copy removes its partial destination and returns the unchanged named failed-to-copy error."
  - "preflight_originals_move lowercases the destination file name as the duplicate key so same.png and Same.png collide, while the error still names the actual offending mixed-case file."
requirements-completed: [PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "A cancel arriving after the finalize loop restores every pre-existing output byte-for-byte, removes this run's new outputs, leaves no .tmp or .bak leftovers and moves no original into original_quixel_files"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (59 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A cancel before the first move, mid-move or after the last move before commit restores every already-moved original and rolls back every finalized output; commit_staged is the durable commit point after which cancel is no longer accepted and progress 100 is reported"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::cancel_before_first_move_leaves_every_original_in_place"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::cancel_mid_move_restores_already_moved_originals"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::cancel_after_last_move_before_commit_restores_all_outputs_and_originals"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::complete_after_finalize_success_moves_originals_commits_and_reports_100"
        status: pass
    human_judgment: false
  - id: D3
    description: "A failed copy fallback in move_file removes the partial destination it created so original_quixel_files never keeps a partial copy"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::copy_file_with_cleanup_removes_partial_destination_on_copy_error"
        status: pass
    human_judgment: false
  - id: D4
    description: "commit_staged retries a failed backup removal once and returns the backup paths it could not remove; the conversion logs each leftover backup without failing"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::commit_staged_returns_backups_it_could_not_remove"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::commit_staged_keeps_new_destinations_and_deletes_backups"
        status: pass
    human_judgment: false
  - id: D5
    description: "preflight_originals_move rejects duplicate destination basenames case-insensitively before any staging write or move with the named duplicate-original-basename error"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::preflight_originals_move_rejects_case_insensitive_duplicate_basenames"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::duplicate_original_basenames_fail_closed_before_any_write"
        status: pass
      - kind: unit
        ref: "cargo check --manifest-path app/src-tauri/Cargo.toml"
        status: pass
    human_judgment: false
duration: 8min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 11: Cancel-Honoring Originals Move and Commit Boundary, Copy Cleanup, Backup Leftovers and Case-Folded Preflight Summary

**Cancellation is now honored through the post-finalize originals move up to the durable `commit_staged` point, a failed copy fallback deletes its partial destination, backup removal is retried and leftover paths are reported, and duplicate original basenames compare case-insensitively**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-15T15:04:53Z
- **Completed:** 2026-12-15T15:13:48Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- `app/src-tauri/src/services/decal_conversion.rs`: `move_originals` takes `cancel: Option<&AtomicBool>` and returns the moved `(source, destination)` pairs; on cancel or a `move_file` error it restores already-moved pairs in reverse via the new `restore_moved_originals` (ignoring individual restore errors) and returns `CANCELLED_ERROR`. `move_originals_with` adds an `on_moved` hook invoked with the moved count after each successful move; production `move_originals` passes a no-op hook.
- The post-finalize tail is extracted into `complete_after_finalize` / `complete_after_finalize_with`: it re-checks `is_cancelled` first (`cleanup_staged` then `CANCELLED_ERROR`), creates `original_quixel_files` when `to_move` is non-empty, moves originals through `move_originals_with`, re-checks cancel after a successful move (`restore_moved_originals` + `cleanup_staged` + `CANCELLED_ERROR`), then runs `commit_staged` as the durable commit point and reports progress 100. `convert_pack_with_cancel` replaces its inline cancel check, `create_dir_all`, `move_originals`, `commit_staged` and progress block with one `complete_after_finalize(...)?` call.
- `move_file`'s rename-else-copy fallback goes through the new `copy_file_with_cleanup(src, dst, copy: impl FnOnce(&Path, &Path) -> io::Result<u64>)`: a failing copy removes the partial destination (`let _ = fs::remove_file(dst)`) and returns the unchanged named `decal pack: failed to copy {src} to {dst}` error.
- `commit_staged` now returns `Vec<PathBuf>` of backup paths it could not remove: each `.bak` removal is retried once before being pushed to the leftovers; `complete_after_finalize` logs each leftover with `eprintln!("decal pack: failed to remove backup ...")` and still reports success at 100.
- `preflight_originals_move` inserts the lowercased destination file name into its duplicate set, so case-only collisions (`sub1/same.png` + `sub2/Same.png`) fail closed with `decal pack: duplicate original basename {name}` naming the original mixed-case file.
- Tests added in the same module: post-finalize cancel over seven seeded sentinel outputs, cancel before the first move, mid-move cancel via the hook, cancel after the last move before commit, successful tail commit with progress 100, partial-copy cleanup, directory-blocked backup leftover, and case-insensitive duplicate preflight; `commit_staged_keeps_new_destinations_and_deletes_backups` now asserts an empty leftover vector and `move_originals_failure_restores_already_moved_sources` passes `None` for cancel. All 59 `decal_conversion` tests pass and `cargo check` is clean.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Honor cancellation through the originals move and before commit_staged** - `839136c88` (test)
2. **Task 1 (GREEN): Honor cancellation through the originals move and before commit_staged** - `b20796481` (fix)
3. **Task 2 (RED): Clean up failed move_file copies, report backup leftovers and fold duplicate basenames** - `0e6f85e25` (test)
4. **Task 2 (GREEN): Clean up failed move_file copies, report backup leftovers and fold duplicate basenames** - `7f94d493e` (fix)

**Plan metadata:** final `docs(65-11)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - cancel-aware `move_originals` / `move_originals_with` / `restore_moved_originals`, `complete_after_finalize` / `complete_after_finalize_with`, `copy_file_with_cleanup`, leftover-returning `commit_staged`, case-folded `preflight_originals_move`, wired into `convert_pack_with_cancel`, plus the new cancellation/cleanup/preflight tests.

## Decisions Made

- `complete_after_finalize` re-checks `is_cancelled` before `commit_staged`; on cancel it restores moved originals in reverse and calls `cleanup_staged`, so pre-existing outputs survive byte-for-byte and no original stays in `original_quixel_files`. `commit_staged` is the durable commit point after which cancel is not accepted.
- `move_originals` checks cancel before each source move and after the loop, restores already-moved `(source, destination)` pairs in reverse via `restore_moved_originals` ignoring individual restore errors, returns `CANCELLED_ERROR` on cancel and the moved pairs on success.
- `move_originals_with` and `complete_after_finalize_with` are test-only seams taking an `on_moved` hook so a test can flip the cancel flag mid-move or after the last move; production wrappers pass a no-op hook.
- `copy_file_with_cleanup` takes a `FnOnce` copy closure because `fs::copy`'s generic lifetime signature does not coerce to `fn(&Path, &Path) -> io::Result<u64>`; `move_file` calls it with `|from, to| fs::copy(from, to)`.
- `commit_staged` retries a failed backup removal once and returns leftover paths; `complete_after_finalize` logs each leftover with `eprintln!` and keeps the success outcome and progress 100 unchanged.
- `preflight_originals_move` uses the lowercased file name as the duplicate key while the error message still names the actual offending mixed-case file.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The working tree already carried an uncommitted partial Task 1 scaffold from an interrupted prior attempt (`move_originals_with` and `complete_after_finalize_with` seams without cancel handling). It was kept as the RED stub baseline (same stub-pattern precedent as 65-08): Task 1 RED added the cancellation tests, which compiled and failed on their planned assertions (originals moved and `Ok` returned despite the cancel flag), while `complete_after_finalize_success_moves_originals_commits_and_reports_100` already passed because the success path was present in the scaffold; GREEN replaced the scaffold with the full cancel-honoring implementation.
- Task 2 GREEN: passing `fs::copy` directly to `copy_file_with_cleanup` failed to compile (`implementation of FnOnce is not general enough`); the `move_file` call site passes a closure `|from, to| fs::copy(from, to)`.
- After `convert_pack_with_cancel` switched to `complete_after_finalize`, `move_originals` was unused in non-test code and `cargo check` warned; annotated it `#[allow(dead_code)]`, matching the existing `convert_pack` wrapper precedent. `cargo check` is clean.

## TDD Gate Compliance

- **Task 1 RED:** `839136c88` (`test(65-11): add failing cancellation tests for originals move and commit boundary`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101; 56 tests, 52 passed, 4 failed; target test `services::decal_conversion::tests::cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved` unwrapped `Ok(())` because the stub ignored the cancel flag; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-11/task1-red.json`, raw `.gsd/tdd-evidence/65-11/task1-red-cargo.txt`).
- **Task 1 GREEN:** `b20796481` (`fix(65-11): honor cancellation through originals move and commit boundary`) — descends from the RED commit; `cargo test ... decal_conversion` 56 passed; `cargo check` exit 0.
- **Task 2 RED:** `0e6f85e25` (`test(65-11): add failing copy-cleanup, backup-leftover and case-folded preflight tests`) — `cargo test ... decal_conversion` exit 101; 59 tests, 56 passed, 3 failed; target test `services::decal_conversion::tests::copy_file_with_cleanup_removes_partial_destination_on_copy_error` failed with `a failed copy must remove its partial destination`; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-11/task2-red.json`, raw `.gsd/tdd-evidence/65-11/task2-red-cargo.txt`).
- **Task 2 GREEN:** `7f94d493e` (`fix(65-11): clean failed copies, retry backups and fold duplicate basenames`) — descends from the RED commit; `cargo test ... decal_conversion` 59 passed; `cargo check` exit 0.
- **Semantic assessment:** Task 1 failures were planned assertion/unwrap failures where the seam stubs ignored cancel and moved originals; Task 2 failures were planned assertion failures where the stubs reproduced current behavior (partial destination left, empty leftovers, case-sensitive preflight). No import, syntax, setup or fixture faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-37 mitigated by cancel checks before each move, after the loop and before `commit_staged`, with reverse restore of moved originals and output rollback via `cleanup_staged`; T-65-38 mitigated by `copy_file_with_cleanup` removing partial destinations on copy failure, `commit_staged` retrying backup removal once and reporting leftovers that `complete_after_finalize` logs, and the lowercased duplicate-basename key in `preflight_originals_move`; T-65-SC no dependency added.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-12 (depends on 65-11) can rely on the durable `commit_staged` boundary, cancel-honoring originals move and case-insensitive basename preflight when adding same-pack conversion exclusivity.
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (59 passed), `cargo check --manifest-path app/src-tauri/Cargo.toml` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src-tauri/src/services/decal_conversion.rs` found on disk.
- `65-11-SUMMARY.md` found on disk.
- All 4 task commits found in HEAD ancestry: `839136c88`, `b20796481`, `0e6f85e25`, `7f94d493e`.
