---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 08
subsystem: decal-conversion-rollback-originals-preflight
tags: [rust, decal-conversion, rollback, backup, atomic-staging, originals-preflight, move-safety]
requires:
  - phase: 65-02
    provides: "decal pack converter with staged outputs, original_quixel_files move and the skip/cancel/determinism contract"
provides:
  - "Backup-aware StagedOutput: finalize moves a pre-existing output to a unique hidden .bak sibling, rollback restores it byte-for-byte, commit_staged deletes every backup after the originals move succeeds"
  - "preflight_originals_move duplicate-basename fail-closed guard run before any staging write"
  - "move_file refuses an existing destination and move_originals restores already-moved originals in reverse on failure without deleting a pre-existing file"
affects:
  - 65-10
actuals:
  tokens: 6807
  tasks: 2
  commits: 4
plan_head_before: 7371c7732727257389108cd91439f0eaf296dc87
plan_head_after: 2d613d2bc34a2cc5ca17349ea6ef1308c07ec088
tech-stack:
  added: []
  patterns:
    - "Re-conversion staging backs up an existing destination to a dot-prefixed uuid .bak sibling before renaming the new temp; rollback removes only outputs this run renamed, removes unfinalized temps and restores every backup; commit deletes backups only after the originals move succeeds"
    - "Originals preflight is a pure helper over the sorted source list (HashSet of destination file names) so duplicate basenames and existing destinations fail closed before any write"
    - "move_file refuses an existing destination with a named error and removes only its own destination copy if removing the source fails; move_originals restores moved pairs in reverse on error"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
key-decisions:
  - "StagedOutput gains backup_path: Option<PathBuf>; finalize_staged backs up an existing destination only when it exists, so fresh packs still make no backup and the failure path restores the backup and clears backup_path/renamed."
  - "restore_backup uses the project's rename-else-copy-then-remove idiom so a backup restores across platforms where rename cannot replace an existing destination."
  - "cleanup_staged takes rollback semantics for every existing call site: remove the renamed destination when this run renamed it, remove the temp when not renamed, never touch a destination this run did not replace, then restore backup_path when present."
  - "commit_staged deletes every backup_path only after the non-empty to_move block succeeds, immediately before report_progress at 100."
  - "preflight_originals_move preserves the caller's sorted order, skips sources whose parent equals original_quixel_files, keeps the unchanged 'original_quixel_files already contains' collision error, and adds a 'duplicate original basename {name}' error tracked with a HashSet."
  - "move_originals records moved (source, destination) pairs and restores them in reverse via move_file on any error; the old move-failure rollback that deleted the destination file is removed."
requirements-completed: [PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "A failed or cancelled re-conversion restores every pre-existing output byte-for-byte, removes only outputs this run created and leaves originals unmoved with no .bak or .tmp leftovers"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::rollback_restores_preexisting_outputs_after_finalize"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::rollback_handles_partial_finalize_and_removes_unfinalized_temps"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::failed_reconversion_restores_preexisting_outputs_and_leaves_originals_unmoved"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (45 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A successful re-conversion replaces all seven outputs with the converted bytes and deletes every backup"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::commit_staged_keeps_new_destinations_and_deletes_backups"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::successful_reconversion_replaces_sentinels_and_deletes_backups"
        status: pass
    human_judgment: false
  - id: D3
    description: "Duplicate destination basenames among sources to move fail closed before any staging write with a named duplicate-original-basename error"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::duplicate_original_basenames_fail_closed_before_any_write"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::preflight_originals_move_rejects_duplicate_basenames_across_folders"
        status: pass
    human_judgment: false
  - id: D4
    description: "An existing destination keeps the named collision error and a source already inside original_quixel_files is skipped in order"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::preflight_originals_move_rejects_existing_destination"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::preflight_originals_move_skips_inside_sources_and_preserves_order"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::rejects_originals_collision_before_writing_anything"
        status: pass
    human_judgment: false
  - id: D5
    description: "move_file refuses an existing destination with a named error and move_originals failure restores already-moved originals without deleting a pre-existing file"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::move_file_refuses_to_overwrite_existing_destination"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::move_originals_failure_restores_already_moved_sources"
        status: pass
      - kind: unit
        ref: "cargo check --manifest-path app/src-tauri/Cargo.toml"
        status: pass
    human_judgment: false
duration: 7min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 08: Staging Rollback, Backup Commit and Originals Move Safety Summary

**Re-conversion now fails safe: pre-existing outputs are backed up to hidden `.bak` siblings and restored byte-for-byte on any failure or cancel, committed backups are deleted only after the originals move succeeds, and the originals preflight rejects duplicate basenames while `move_file` refuses to overwrite and `move_originals` restores already-moved originals on failure**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-15T13:11:56Z
- **Completed:** 2026-12-15T13:19:10Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- `app/src-tauri/src/services/decal_conversion.rs`: `StagedOutput` gains `backup_path: Option<PathBuf>` (None in `stage_output`); `finalize_staged` syncs the temp, moves an existing destination to a unique dot-prefixed `.bak` sibling (fresh uuid) and records it, then renames the temp and syncs the parent; a temp-rename or parent-sync failure restores the backup and clears `backup_path`/`renamed` before returning the error.
- `cleanup_staged` is now a real rollback: it removes the destination only when this run renamed it, removes the temp for unfinalized items, never touches a destination this run did not replace, and restores every backup via `restore_backup` (rename, else copy-then-remove) while ignoring individual IO errors. `commit_staged` deletes every backup after the originals move block succeeds and before progress 100.
- `preflight_originals_move` factors the originals preflight out of `convert_pack_with_cancel`: it walks the sorted source list, skips sources inside `original_quixel_files`, keeps the unchanged `original_quixel_files already contains` error for an existing destination, and fails closed with `decal pack: duplicate original basename {name}` via a `HashSet` of destination names; it runs before any staging write.
- `move_file` refuses an existing destination with `decal pack: refusing to overwrite existing file {dst}`; in the copy fallback, if removing the source fails it removes the destination copy it just created before returning the error. `move_originals` records moved `(source, destination)` pairs and restores them in reverse on error; the old destination-deleting rollback branch is removed and `convert_pack_with_cancel` calls `create_dir_all` then `move_originals` inside the non-empty `to_move` block, rolling back staged outputs on either error.
- Tests added in the same module: direct rollback, partial-finalize rollback, direct backup commit, end-to-end failed re-conversion with seven sentinel outputs and blocked `original_quixel_files`, end-to-end successful re-conversion with sentinels, end-to-end duplicate-basename pack, `preflight_originals_move` duplicate/existing/inside/order rows, `move_file` refusal and `move_originals` failure rollback. All 45 `decal_conversion` tests pass and `cargo check` is clean.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Staging rollback preserves pre-existing outputs across re-conversion failure or cancel** - `594277d22` (test)
2. **Task 1 (GREEN): Staging rollback preserves pre-existing outputs across re-conversion failure or cancel** - `80b8e243c` (fix)
3. **Task 2 (RED): Originals preflight duplicate-basename guard and non-destructive move** - `91d1f3610` (test)
4. **Task 2 (GREEN): Originals preflight duplicate-basename guard and non-destructive move** - `2d613d2bc` (fix)

**Plan metadata:** final `docs(65-08)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - backup-aware `StagedOutput`/`finalize_staged`, rollback `cleanup_staged`, `commit_staged`, `restore_backup`, `preflight_originals_move`, `move_originals`, hardened `move_file`, wired into `convert_pack_with_cancel`, plus the new rollback/backup/move tests.

## Decisions Made

- `StagedOutput.backup_path` is `None` until `finalize_staged` finds an existing destination, so fresh packs behave as before and only re-conversions create backups; the backup name follows the temp idiom `.{file_name}.{uuid}.bak`.
- `restore_backup` reuses the project's rename-else-copy-then-remove idiom so restoring over a just-renamed destination works on every platform; it is used both by the `finalize_staged` failure path and `cleanup_staged`.
- `finalize_staged` clears `backup_path` and `renamed` only when restoring the backup succeeds; if restoration fails the backup path stays recorded so `cleanup_staged` can retry, and the returned error names the restore failure.
- `preflight_originals_move` preserves the caller's already-sorted order, skips sources whose parent equals `original_quixel_files`, and reports the duplicate file name in `decal pack: duplicate original basename {name}`.
- `move_originals` restores already-moved pairs in reverse with `move_file` (ignoring individual restore errors, matching the old rollback style) and never deletes a destination it did not move; the old `remove_file(&destination)` branch is removed.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Rust RED tests must compile: Task 1 RED added a minimal `commit_staged` stub and Task 2 RED added stubs for `preflight_originals_move` and `move_originals` reproducing the old inline behavior so the new tests build and fail on their planned assertions (stub-pattern precedent from 65-07); GREEN replaced the stubs with the real implementations.
- The Task 2 RED run confirmed the old duplicate-basename pack succeeded and overwrote one original (`converted: true`), matching CR-05 before the guard landed.

## TDD Gate Compliance

- **Task 1 RED:** `594277d22` (`test(65-08): add rollback, backup-commit and re-conversion restore tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101; 39 tests, 35 passed, 4 failed; target test `services::decal_conversion::tests::rollback_restores_preexisting_outputs_after_finalize` failed reading the sentinel after the old `cleanup_staged` deleted the renamed destination; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-08/task1-red.json`, raw `.gsd/tdd-evidence/65-08/task1-red-cargo.txt`).
- **Task 1 GREEN:** `80b8e243c` (`fix(65-08): restore pre-existing outputs on rollback and delete backups on success`) — descends from the RED commit; `cargo test ... decal_conversion` 39 passed; `cargo check` exit 0.
- **Task 2 RED:** `91d1f3610` (`test(65-08): add duplicate-basename preflight and non-destructive move tests`) — `cargo test ... decal_conversion` exit 101; 45 tests, 41 passed, 4 failed; target test `services::decal_conversion::tests::duplicate_original_basenames_fail_closed_before_any_write` failed because the old converter succeeded and overwrote an original; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-08/task2-red.json`, raw `.gsd/tdd-evidence/65-08/task2-red-cargo.txt`).
- **Task 2 GREEN:** `2d613d2bc` (`fix(65-08): fail closed on duplicate original basenames and make originals move non-destructive`) — descends from the RED commit; `cargo test ... decal_conversion` 45 passed; `cargo check` exit 0.
- **Semantic assessment:** Task 1 failures were planned rollback/unwrap assertions where the old cleanup deleted sentinel outputs and no backups existed; Task 2 failures were planned named-error and restore assertions where the stubs reproduced today's overwrite/naive-move behavior (two regression preflight rows already passed against the stub). No import, syntax, setup or fixture faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-29 mitigated by backup-aware finalize, rollback restore and success-time backup deletion with byte-identical restore tests; T-65-30 mitigated by duplicate-basename and existing-destination preflight, overwrite-refusing `move_file` and restore-on-failure `move_originals` with no destination deletion; T-65-SC no dependency added.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-10 (depends on 65-08) can rely on rollback-safe re-conversion and non-destructive originals moves when wiring the conversion command and picker.
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (45 passed), `cargo check --manifest-path app/src-tauri/Cargo.toml` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src-tauri/src/services/decal_conversion.rs` found on disk.
- `65-08-SUMMARY.md` found on disk.
- All 4 task commits found in HEAD ancestry: `594277d22`, `80b8e243c`, `91d1f3610`, `2d613d2bc`.
