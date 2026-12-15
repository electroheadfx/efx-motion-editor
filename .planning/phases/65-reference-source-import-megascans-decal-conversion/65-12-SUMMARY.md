---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 12
subsystem: decal-conversion-batch-cancel-exclusivity-registration
tags: [rust, tauri, decal-conversion, cancellation, batch-registration, exclusivity, pointer-identity, bridge, tdd]
requires:
  - phase: 65-09
    provides: "picker conversion run holder, cancel across the post-conversion refresh window and inline progressbar"
  - phase: 65-10
    provides: "pending-aware Rust DecalCancelRegistry (active flags + pending set), clear_decal_conversion_cancels command and bridge importDecals loop break with finally clear"
  - phase: 65-11
    provides: "cancel-honoring post-finalize originals move, durable commit_staged boundary, backup-leftover handling and case-folded basename preflight"
provides:
  - "Batch-scoped Rust cancel registry: register_decal_conversion_batch registers batch paths, request_cancel records pending cancels only for registered batch paths and drops late cancels, clear_pending_cancels removes pending and batch registration without touching active flags or folders"
  - "Per-pack exclusivity: begin_conversion returns a named busy error for an active JSON path or an active pack folder key derived by pack_folder_key; finish_conversion removes the active entry and folder mapping only for the owning Arc flag pointer"
  - "TS registerDecalConversionBatch seam with a copied paths array; bridge importDecals awaits registration before converting, fails closed on a non-ok registration and awaits clearDecalConversionCancels in finally with no dead catch"
affects: [65-13, 65-14]
actuals:
  tokens: 7635
  tasks: 2
  commits: 4
plan_head_before: 77b4ab2f0b2352b842bd3341236ff5445563f134
plan_head_after: 354fa8499d1b9374e96047fcc1674fb76d90f0c7
tech-stack:
  added: []
  patterns:
    - "DecalCancelRegistry holds active (path -> flag), pending, batch_paths (paths registered for the current batch) and active_folders (folder key -> active json path), with free helpers taking &mut DecalCancelRegistry so tests use a fresh local registry"
    - "begin_conversion returns Result<Option<Arc<AtomicBool>>, String>: Ok(None) consumes a batch-registered pending cancel, Err names the active path or folder, Ok(Some(flag)) inserts the fresh false flag and folder ownership"
    - "finish_conversion removes the active entry and active_folders value only when Arc::ptr_eq matches the flag the run began with; clear_pending_cancels never touches active flags or folder ownership"
    - "pack_folder_key resolves a json path through json_parent_dir and resolve_pack_folder with no I/O so convert_decal_pack derives the folder key before locking the registry"
    - "The bridge test mock uses importOriginal to spread the real decalConversion exports while overriding convertDecalPack, clearDecalConversionCancels and registerDecalConversionBatch"
key-files:
  created: []
  modified:
    - app/src-tauri/src/commands/decal_conversion.rs
    - app/src-tauri/src/services/decal_conversion.rs
    - app/src-tauri/src/lib.rs
    - app/src/lib/decalConversion.ts
    - app/src/lib/decalConversion.test.ts
    - app/src/lib/physicPaintBridge.ts
    - app/src/lib/physicPaintBridge.test.ts
key-decisions:
  - "Pending cancels are batch-scoped: register_decal_conversion_batch inserts paths into batch_paths; request_cancel sets an active flag when the path is active, inserts pending only when batch_paths contains the path, and drops a late cancel for an unregistered or finished-batch path."
  - "clear_pending_cancels removes each named path from both pending and batch_paths and never touches active flags or active_folders, so a late cancel after a batch ends cannot survive into the next import."
  - "begin_conversion refuses an already active JSON path with 'decal pack: conversion already running for {json_path}' and a second path sharing an active folder key with 'decal pack: conversion already running in {folder_key}'; it consumes a registered pending cancel once as Ok(None), which convert_decal_pack returns as CANCELLED_ERROR."
  - "finish_conversion removes the active entry and the matching active_folders value only when the stored flag is Arc::ptr_eq to the flag passed by the calling run; a non-owning or newer flag leaves the registry unchanged."
  - "pack_folder_key is a pure service helper over json_parent_dir and resolve_pack_folder so convert_decal_pack derives the pack folder exclusivity key before locking the registry and propagates its error with ?."
  - "registerDecalConversionBatch copies the paths array ([...paths]) before safeInvoke so the caller's array is never shared by reference with the invoke args."
  - "importDecals awaits registerDecalConversionBatch(paths) before the loop, pushes 'decal batch registration failed: {error}' and returns { refs: [], errors } without converting on a non-ok result, and awaits clearDecalConversionCancels(paths) in finally with no swallowing catch."
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "Pending cancels are recorded only for paths registered in the current batch; a late cancel after clear records nothing and clear removes pending and batch registration without touching active flags or active folders"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::request_cancel_for_an_unregistered_path_records_no_pending"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::late_cancel_after_clear_cannot_recreate_a_pending_cancel"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_conversion_consumes_a_batch_registered_pending_cancel_once"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::clear_pending_cancels_removes_only_named_paths_and_never_touches_active_flags_or_folders"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::clear_pending_cancels_leaves_another_registered_path_able_to_take_a_pending_cancel"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::request_cancel_sets_an_active_flag_true_and_does_not_add_to_pending"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (65 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Overlapping conversions of the same JSON path or pack folder are refused with named errors; finish_conversion removes only the owning flag pointer's active entry and folder mapping; pack_folder_key resolves original_quixel_files JSON to its parent pack folder"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_conversion_refuses_an_already_active_path_with_a_named_error"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_conversion_refuses_a_second_path_in_an_active_folder_until_the_first_finishes"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::finish_conversion_only_removes_the_owning_flag_and_its_folder_entry"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_registers_a_false_active_flag_and_finish_with_that_flag_removes_it"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#services::decal_conversion::tests::pack_folder_key_resolves_original_quixel_files_json_to_parent_folder"
        status: pass
      - kind: unit
        ref: "cargo check --manifest-path app/src-tauri/Cargo.toml"
        status: pass
    human_judgment: false
  - id: D3
    description: "register_decal_conversion_batch is a Tauri command registered in generate_handler immediately after clear_decal_conversion_cancels and the cancelled error literal stays 'decal conversion cancelled'"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::cancelled_error_constant_equals_the_shared_literal"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/lib.rs#generate_handler decal_conversion::register_decal_conversion_batch"
        status: pass
      - kind: unit
        ref: "cargo check --manifest-path app/src-tauri/Cargo.toml"
        status: pass
    human_judgment: false
  - id: D4
    description: "registerDecalConversionBatch invokes register_decal_conversion_batch with a copied paths array and maps a rejected invoke to ok false with the error string"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#registerDecalConversionBatch (Phase 65 CR-06 batch registration seam) > invokes register_decal_conversion_batch with a copied paths array and maps rejections"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts (220 passed, 1 skipped)"
        status: pass
    human_judgment: false
  - id: D5
    description: "importDecals awaits registerDecalConversionBatch before the first conversion, fails closed on a non-ok registration with the named error and zero conversions, and awaits clearDecalConversionCancels in finally with no dead catch; existing cancel, partial, failure and thrown rows keep passing"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: registers the batch once with the same paths before the first conversion"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: a failed batch registration fails closed with the registration error and converts nothing"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: awaits the finally clear before importDecals resolves"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: a cancelled first outcome breaks the loop with no errors and clears every requested path"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: a success then a cancelled outcome keeps the first ref and stops before the third path"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: a non-cancel failure pushes the path-prefixed error and converts the next path"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: a thrown conversion returns null and still clears the batch"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: rejects non-json paths, resolves original_quixel_files folders, passes the existing set and adds each converted set"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 12: Batch-Scoped Pending Cancels, Per-Pack Exclusivity and Bridge Batch Registration Summary

**Pending decal cancels now exist only for paths registered in the active batch and late cancels are dropped, overlapping conversions of the same pack path or folder are refused with identity-checked finish, and the bridge registers each batch before converting with an awaited finally clear and no dead catch**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-15T15:20:25Z
- **Completed:** 2026-12-15T15:29:29Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- `DecalCancelRegistry` gained `batch_paths` and `active_folders`; `register_decal_conversion_batch` registers a batch, `request_cancel` records pending cancels only for registered batch paths and drops late cancels, and `clear_pending_cancels` removes pending and batch registration without touching active flags or folders.
- `begin_conversion` returns `Result<Option<Arc<AtomicBool>>, String>`, refuses an active JSON path or a second path in an active pack folder with named busy errors, consumes a registered pending cancel once as `Ok(None)`, and `finish_conversion` removes the active entry and folder mapping only when `Arc::ptr_eq` matches the run's own flag. `pack_folder_key` resolves a JSON path to its pack folder for folder exclusivity.
- `registerDecalConversionBatch(paths)` invokes `register_decal_conversion_batch` with a copied paths array; `importDecals` awaits it before the loop, fails closed on a non-ok result (`decal batch registration failed: {error}`, zero conversions), and awaits `clearDecalConversionCancels(paths)` in finally with the dead catch removed. The bridge test mock spreads the real module exports and the new/updated rows cover order, copied args, fail-closed and awaited clear.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Batch-scoped pending cancels, per-pack exclusivity and identity-checked finish in the Rust registry** - `d80bf2433` (test)
2. **Task 1 (GREEN): Batch-scoped pending cancels, per-pack exclusivity and identity-checked finish in the Rust registry** - `8b4d42c98` (fix)
3. **Task 2 (RED): TS batch registration seam, bridge register-before-convert and dead-catch removal** - `9e3c3c0dd` (test)
4. **Task 2 (GREEN): TS batch registration seam, bridge register-before-convert and dead-catch removal** - `354fa8499` (fix)

**Plan metadata:** final `docs(65-12)` commit.

## Files Created/Modified

- `app/src-tauri/src/commands/decal_conversion.rs` - `DecalCancelRegistry` with `batch_paths` and `active_folders`, `register_batch`, batch-scoped `request_cancel`, `clear_pending_cancels` over pending + batch paths, `begin_conversion` Result signature with same-path/same-folder busy errors and pending consumption, pointer-identity `finish_conversion`, `register_decal_conversion_batch` command, and 11 registry unit tests.
- `app/src-tauri/src/services/decal_conversion.rs` - `pack_folder_key` helper (over `json_parent_dir` + `resolve_pack_folder`) plus its pure resolution test.
- `app/src-tauri/src/lib.rs` - registers `decal_conversion::register_decal_conversion_batch` in `generate_handler` immediately after `clear_decal_conversion_cancels`.
- `app/src/lib/decalConversion.ts` - `registerDecalConversionBatch(paths)` wrapper around `register_decal_conversion_batch` with a copied paths array.
- `app/src/lib/decalConversion.test.ts` - CR-06 batch registration seam rows (copied args, ok result, rejection mapping).
- `app/src/lib/physicPaintBridge.ts` - imports `registerDecalConversionBatch`; `importDecals` registers the batch before the loop, fails closed on non-ok registration, and awaits `clearDecalConversionCancels(paths)` in finally with no catch.
- `app/src/lib/physicPaintBridge.test.ts` - async `importOriginal` mock spreading real `decalConversion` exports; registration order, fail-closed, awaited-clear rows and registration assertions on the existing importDecals rows.

## Decisions Made

- Pending cancels are batch-scoped: `register_decal_conversion_batch` inserts paths into `batch_paths`; `request_cancel` sets an active flag when the path is active, inserts pending only when `batch_paths` contains the path, and ignores unregistered or finished-batch paths.
- `clear_pending_cancels` removes each named path from pending and batch_paths and never touches active flags or active_folders, so a late cancel cannot survive the batch.
- `begin_conversion` refuses an active path (`decal pack: conversion already running for {json_path}`) and an active folder key (`decal pack: conversion already running in {folder_key}`); a registered pending cancel is consumed once as `Ok(None)`, which `convert_decal_pack` maps to `CANCELLED_ERROR`.
- `finish_conversion` only removes active and folder entries for the pointer-equal owning flag.
- `pack_folder_key` is pure (no I/O) and called by `convert_decal_pack` before locking the registry.
- `registerDecalConversionBatch` copies `paths` (`[...paths]`) before `safeInvoke`; `importDecals` pushes `decal batch registration failed: {error}` and returns `{ refs: [], errors }` without converting when registration is not ok, and finally awaits `clearDecalConversionCancels(paths)` with no swallowing catch.
- The bridge test mock uses async `importOriginal` to keep the real constants and guards while overriding `convertDecalPack`, `clearDecalConversionCancels` and `registerDecalConversionBatch`.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Task 1 RED was a compile failure (41 errors: missing `register_batch`, `pack_folder_key`, `batch_paths`, `active_folders`, old `begin_conversion` signature), which the plan action explicitly allows ("confirm they fail to compile or fail"). Rust has no supported `gsd_run check tdd-red-evidence` report adapter (#4379), so the RED record (`.gsd/tdd-evidence/65-12/task1-red.json`) is stored without classifier submission.
- Vitest `--reporter=tap` nested output produced multi-line YAML diagnostics that the strict TAP parser rejects (`Non-TAP data in report`, `Malformed TAP`); per the tdd.md incompatible-reporter rule, the Task 2 RED evidence was captured from a narrowed target rerun with `--reporter=tap-flat -t "registers the batch once with the same paths before the first conversion"` and passed the classifier as `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-12/task2-red.json`).

## TDD Gate Compliance

- **Task 1 RED:** `d80bf2433` (`test(65-12): add failing Rust cancel registry tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101; compile failure E0425/E0599/E0609/E0061 on the batch-scoped registry API (41 errors); record `.gsd/tdd-evidence/65-12/task1-red.json`; not submitted to the classifier because Rust has no supported report adapter (#4379) and the plan explicitly permits a compile-cycle RED.
- **Task 1 GREEN:** `8b4d42c98` (`fix(65-12): scope pending cancels to batches and refuse overlapping conversions`) — descends from RED; `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` 65 passed, 207 filtered out; `cargo check --manifest-path app/src-tauri/Cargo.toml` exit 0.
- **Task 2 RED:** `9e3c3c0dd` (`test(65-12): add failing TS batch registration and bridge tests`) — full pair run `vitest run`: 8 failed, 212 passed, 1 skipped (8 planned failures: decalConversion seam row and 7 bridge rows); classifier record `.gsd/tdd-evidence/65-12/task2-red.json` verdict `RED_EVIDENCE_OK`, target test `src/lib/physicPaintBridge.test.ts > 65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: registers the batch once with the same paths before the first conversion` (AssertionError: expected spy to be called 1 times, but got 0 times).
- **Task 2 GREEN:** `354fa8499` (`fix(65-12): register decal conversion batches before converting and drop the dead catch`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts` 220 passed, 1 skipped; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Semantic assessment:** Task 1 RED failed to compile on the new registry types/signatures that did not exist yet (planned compile-cycle RED); Task 2 RED failures were AssertionError/TypeError inside test bodies on the missing registration seam and bridge call (no fixture, setup or import fault).
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-39 mitigated by batch-scoped pending cancels, dropped late cancels and pending+batch clearing without touching active state; T-65-40 mitigated by named same-path and same-folder busy errors, `pack_folder_key` folder derivation and pointer-identity `finish_conversion`; T-65-41 mitigated by the copied-paths TS seam, awaited register-before-convert, fail-closed registration error path and the dead catch removal; T-65-SC no dependency added.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-14 (picker and Studio wiring) can await `registerDecalConversionBatch` before firing conversions on the client surface (T-65-44); 65-13 can rely on batch-scoped cancels and refusal of overlapping conversions.
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (65 passed), `cargo check --manifest-path app/src-tauri/Cargo.toml` (exit 0), `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts` (220 passed, 1 skipped), `pnpm --filter efx-motion-editor exec tsc --noEmit` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src-tauri/src/commands/decal_conversion.rs` found on disk.
- `app/src-tauri/src/services/decal_conversion.rs` found on disk.
- `app/src-tauri/src/lib.rs` found on disk.
- `app/src/lib/decalConversion.ts` found on disk.
- `app/src/lib/decalConversion.test.ts` found on disk.
- `app/src/lib/physicPaintBridge.ts` found on disk.
- `app/src/lib/physicPaintBridge.test.ts` found on disk.
- `65-12-SUMMARY.md` found on disk.
- All 4 task commits found in HEAD ancestry: `d80bf2433`, `8b4d42c98`, `9e3c3c0dd`, `354fa8499`.
