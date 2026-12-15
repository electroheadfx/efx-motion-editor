---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 10
subsystem: decal-cancellation-timeout
tags: [rust, tauri, decal-conversion, cancellation, pending-registry, timeout, bridge, tdd]
requires:
  - phase: 65-02
    provides: "decal pack converter with staged outputs, originals move and the skip/cancel/determinism contract"
  - phase: 65-05
    provides: "decal bridge branch, importDecals port into imageStore decal sets and library refs"
  - phase: 65-08
    provides: "rollback-safe re-conversion with backups and non-destructive originals move"
provides:
  - "pending-aware Rust DecalCancelRegistry (active flags + pending set) and registered clear_decal_conversion_cancels command"
  - "bridge importDecals loop break on DECAL_CONVERSION_CANCELLED_ERROR with finally clearDecalConversionCancels(paths)"
  - "kind-aware requestImageImport timeout: 0 ms for decal, 15 000 ms for image with clearTimeout/unlisten cleanup"
  - "DECAL_CONVERSION_CANCELLED_ERROR shared TS literal pinned against the Rust pub(crate) CANCELLED_ERROR declaration"
affects: []
actuals:
  tokens: 5553
  tasks: 2
  commits: 4
plan_head_before: 5358cafa7dd30ab2f26b4d088d5d91527e88fed0
plan_head_after: bb41a06b019825d8d8884f3aef6bf794ed1e4054
tech-stack:
  added: []
  patterns:
    - "Cancellation registry: a OnceLock<Mutex<DecalCancelRegistry>> holds active HashMap<String, Arc<AtomicBool>> plus pending HashSet<String>; pure helpers take &mut DecalCancelRegistry so tests use a fresh local registry"
    - "begin_conversion consumes a pending cancel once (pending.remove -> None) before registering any active flag; clear_pending_cancels removes only named pending paths and never touches active flags"
    - "importDecals breaks the loop without pushing an error when outcome.error equals DECAL_CONVERSION_CANCELLED_ERROR and awaits clearDecalConversionCancels(paths) in finally, ignoring its failures"
    - "requestImageImport keys the fixed 15 s deadline on kind: timeoutMs = kind === 'decal' ? 0 : 15_000, arming setTimeout only when timeoutMs > 0"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
    - app/src-tauri/src/commands/decal_conversion.rs
    - app/src-tauri/src/lib.rs
    - app/src/lib/decalConversion.ts
    - app/src/lib/decalConversion.test.ts
    - app/src/lib/physicPaintBridge.ts
    - app/src/lib/physicPaintBridge.test.ts
key-decisions:
  - "CANCELLED_ERROR is promoted to pub(crate) with its literal unchanged ('decal conversion cancelled') so the command layer can return it and the TS test can pin the exact Rust declaration via readFileSync."
  - "DecalCancelRegistry helpers are free functions taking &mut DecalCancelRegistry so unit tests exercise a fresh local registry per test; requests route through the OnceLock<Mutex<...>> singleton used by the Tauri commands."
  - "Pending cancel is consumed exactly once: a queued cancel makes begin_conversion return None without inserting an active flag, and convert_decal_pack returns the service CANCELLED_ERROR before calling convert_pack_with_cancel."
  - "clear_decal_conversion_cancels takes paths: Vec<String> and is registered in generate_handler immediately after cancel_decal_conversion; the TS wrapper spreads paths ([...paths]) before invoke so the array passed to the command is a copy."
  - "importDecals ignores clearDecalConversionCancels failures in finally so batch cleanup never masks the refs/errors result or the thrown-error null return; non-cancel failures keep the path-prefixed error and continue."
  - "requestImageImport leaves the fixed deadline for image requests at 15 000 ms and arms no timer for kind decal so a long conversion resolves only from its result event."
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "Queued decal cancels are recorded for unregistered paths, consumed once by begin_conversion without running the converter, and cleared only by name without touching active flags"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_conversion_consumes_a_pending_cancel_once"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::request_cancel_records_a_pending_cancel_for_an_unregistered_path"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::clear_pending_cancels_removes_only_named_paths_and_never_clears_active_flags"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::begin_registers_a_false_active_flag_and_finish_removes_it"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/commands/decal_conversion.rs#commands::decal_conversion::tests::request_cancel_sets_an_active_flag_true_and_does_not_add_to_pending"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (51 passed)"
        status: pass
      - kind: unit
        ref: "cargo check --manifest-path app/src-tauri/Cargo.toml"
        status: pass
    human_judgment: false
  - id: D2
    description: "importDecals breaks the loop on the cancelled error with no per-file error, keeps converted refs, still records non-cancel failures and clears pending cancels for the full batch on success, failure and throw"
    requirement: PROJ-02
    verification:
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
    human_judgment: false
  - id: D3
    description: "requestImageImport arms no timer for kind decal and resolves from its result event while image requests keep the 15 000 ms timeout with clearTimeout and unlisten cleanup"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT TIMEOUT: decal arms no timer and resolves from its result; image arms 15000 ms, times out and clears the timer"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT: requestImageImport forwards kind decal and defaults to image"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts (216 passed, 1 skipped)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D4
    description: "DECAL_CONVERSION_CANCELLED_ERROR equals 'decal conversion cancelled' and matches the Rust pub(crate) CANCELLED_ERROR declaration; clearDecalConversionCancels invokes clear_decal_conversion_cancels with a copied paths array and maps rejections"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#DECAL_CONVERSION_CANCELLED_ERROR (Phase 65 CR-02 shared cancelled literal) > equals decal conversion cancelled and matches the Rust CANCELLED_ERROR declaration"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#clearDecalConversionCancels (Phase 65 CR-02 pending cancel clear seam) > invokes clear_decal_conversion_cancels with a copied paths array and maps rejections"
        status: pass
    human_judgment: false
duration: 6min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 10: Decal Cancel Pending Registry, Bridge Loop Break and Kind-Aware Timeout Summary

**A queued decal cancel now reaches unregistered packs through a pending-cancel registry, the bridge stops converting on the cancelled error and clears pending cancels for the whole batch in finally, and decal import requests no longer carry the fixed 15 s timeout while image requests keep it**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-15T13:23:40Z
- **Completed:** 2026-12-15T13:30:13Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- `app/src-tauri/src/commands/decal_conversion.rs`: replaced the inline `cancel_flags` map with a `OnceLock<Mutex<DecalCancelRegistry>>` holding `active: HashMap<String, Arc<AtomicBool>>` and `pending: HashSet<String>`, plus pure helpers `begin_conversion` (consumes a pending cancel once, returns `None`), `finish_conversion`, `request_cancel` (flags active paths true, records unregistered paths in pending) and `clear_pending_cancels` (removes only named pending paths, never touches active flags). `convert_decal_pack` returns the service `CANCELLED_ERROR` before running the converter when a pending cancel is consumed, and always calls `finish_conversion` afterwards; `cancel_decal_conversion` records pending cancels; new `clear_decal_conversion_cancels(paths: Vec<String>)` command is registered in `app/src-tauri/src/lib.rs` immediately after `cancel_decal_conversion`.
- `app/src-tauri/src/services/decal_conversion.rs`: `CANCELLED_ERROR` promoted to `pub(crate)` with the literal `decal conversion cancelled` unchanged.
- `app/src/lib/decalConversion.ts`: exports `DECAL_CONVERSION_CANCELLED_ERROR` (`decal conversion cancelled`) and `clearDecalConversionCancels(paths)` invoking `clear_decal_conversion_cancels` with a copied `[...paths]` array through `safeInvoke`.
- `app/src/lib/physicPaintBridge.ts`: `importDecals` breaks the loop without pushing an error when `outcome.error === DECAL_CONVERSION_CANCELLED_ERROR` (other failures keep the path-prefixed error and continue), awaits `clearDecalConversionCancels(paths)` in a new `finally` ignoring failures on every exit including throws; `requestImageImport` computes `timeoutMs = kind === 'decal' ? 0 : 15_000` and only arms `window.setTimeout` when `timeoutMs > 0`, keeping the finally `clearTimeout` and `unlisten`.
- Tests: six Rust unit tests in `commands::decal_conversion::tests` using a fresh local registry per test; cross-language literal pin and clear-wrapper tests in `decalConversion.test.ts`; four `importDecals` rows and a `REQUEST IMPORT TIMEOUT` row in the 65-05 bridge describe. `cargo test ... decal_conversion` (51 passed), `cargo check` exit 0, vitest (216 passed, 1 skipped), `tsc --noEmit` exit 0.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Rust pending-cancel registry and clear command for queued decal packs** - `22716bf61` (test)
2. **Task 1 (GREEN): Rust pending-cancel registry and clear command for queued decal packs** - `4023d087e` (fix)
3. **Task 2 (RED): Bridge loop break, batch cancel clear and kind-aware request timeout** - `7a41a590d` (test)
4. **Task 2 (GREEN): Bridge loop break, batch cancel clear and kind-aware request timeout** - `bb41a06b0` (fix)

**Plan metadata:** final `docs(65-10)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - `pub(crate)` `CANCELLED_ERROR` with unchanged literal.
- `app/src-tauri/src/commands/decal_conversion.rs` - `DecalCancelRegistry`, `begin_conversion`, `finish_conversion`, `request_cancel`, `clear_pending_cancels`, pending-aware `convert_decal_pack`/`cancel_decal_conversion`, new `clear_decal_conversion_cancels` command, and the cfg(test) registry test module.
- `app/src-tauri/src/lib.rs` - `clear_decal_conversion_cancels` registered in `generate_handler` after `cancel_decal_conversion`.
- `app/src/lib/decalConversion.ts` - `DECAL_CONVERSION_CANCELLED_ERROR` constant and `clearDecalConversionCancels(paths)` wrapper.
- `app/src/lib/decalConversion.test.ts` - cross-language cancelled literal test (reads the Rust source) and clear-wrapper invoke/copy/error tests.
- `app/src/lib/physicPaintBridge.ts` - `importDecals` cancellation break and finally batch clear; kind-aware `timeoutMs` in `requestImageImport`.
- `app/src/lib/physicPaintBridge.test.ts` - extended decalConversion mock (`clearDecalConversionCancelsMock` + cancelled literal), reset/re-arm in the 65-05 beforeEach, four importDecals rows and the `REQUEST IMPORT TIMEOUT` row.

## Decisions Made

- Promoted `CANCELLED_ERROR` to `pub(crate)` with its literal unchanged so the command layer returns the service literal and the TS test pins the exact `pub(crate) const CANCELLED_ERROR: &str = "decal conversion cancelled";` declaration by reading the Rust source.
- Kept the registry helpers as free functions over `&mut DecalCancelRegistry` so unit tests use a fresh local registry per test while Tauri commands share the `OnceLock<Mutex<...>>` singleton.
- Made `begin_conversion` consume a pending cancel exactly once (`pending.remove` first, return `None`), so `convert_decal_pack` returns the cancelled error without calling `convert_pack_with_cancel` and a retried conversion registers a fresh false active flag.
- Registered `clear_decal_conversion_cancels(paths: Vec<String>)` immediately after `cancel_decal_conversion` and copied the paths array in the TS wrapper (`[...paths]`) so the invoke payload never aliases the caller's array.
- Ignored `clearDecalConversionCancels` failures in the `importDecals` finally so batch cleanup cannot mask the result or the null return from a thrown conversion; non-cancel conversion failures still keep the `${filePath}: ${error}` message and continue.
- Keyed the request timeout on kind (`timeoutMs = kind === 'decal' ? 0 : 15_000`) instead of changing the listener lifetime: a decal request arms no timer and resolves only from its result event while image requests keep the exact 15 000 ms deadline and cleanup.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Task 2 RED first captured vitest with `--reporter=tap-flat`; the strict TAP parser in `check tdd-red-evidence` rejected the report (`Malformed TAP`) because the new assertion messages span lines and vitest's YAML diagnostic block repeats unindented lines. Re-ran the same RED state with `--reporter=junit --outputFile=.gsd/tdd-evidence/65-10/task2-red-junit.xml`; the classifier accepted `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-10/task2-red.json`). The TAP capture remains at `.gsd/tdd-evidence/65-10/task2-red-tap.txt` for reference.
- Task 1 RED for Rust compiled cleanly by adding a skeleton `DecalCancelRegistry` with a no-op `clear_pending_cancels` stub reproducing the old behavior (65-08 stub precedent), so the new tests failed on their planned assertions rather than a compile error; GREEN replaced the stub with the real pending logic.
- Task 2 RED for TS added the `DECAL_CONVERSION_CANCELLED_ERROR` constant and a no-op `clearDecalConversionCancels` stub so the new tests loaded and failed on their planned assertions; GREEN replaced the stub with the real `safeInvoke` wrapper.

## TDD Gate Compliance

- **Task 1 RED:** `22716bf61` (`test(65-10): add failing pending-cancel registry tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101; 51 tests, 49 passed, 2 failed; target test `commands::decal_conversion::tests::begin_conversion_consumes_a_pending_cancel_once` failed asserting the pending cancel was consumed once (src/commands/decal_conversion.rs:149:9); classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-10/task1-red.json`, raw `.gsd/tdd-evidence/65-10/task1-red-cargo.txt`, adapted XML `.gsd/tdd-evidence/65-10/task1-red.xml`).
- **Task 1 GREEN:** `4023d087e` (`fix(65-10): honor queued decal cancels with pending registry and clear command`) — descends from the RED commit; `cargo test ... decal_conversion` 51 passed; `cargo check` exit 0.
- **Task 2 RED:** `7a41a590d` (`test(65-10): add failing decal cancel loop, batch clear and timeout tests`) — `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts` exit 1; 217 tests, 210 passed, 6 failed, 1 skipped; target test `IMPORT DECALS PORT: a cancelled first outcome breaks the loop with no errors and clears every requested path` failed because the old loop continued past the cancelled outcome and never called the clear; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-10/task2-red.json`, raw `.gsd/tdd-evidence/65-10/task2-red-junit.xml`).
- **Task 2 GREEN:** `bb41a06b0` (`fix(65-10): break decal import loop on cancel, clear pending cancels and drop decal timeout`) — descends from the RED commit; vitest 216 passed, 1 skipped; `tsc --noEmit` exit 0.
- **Semantic assessment:** Task 1 failures were planned assertions where the skeleton reproduced today's inline-flag behavior (pending cancel ignored, clear a no-op); 49 existing decal_conversion tests and the four invariant command tests passed. Task 2 failures were the six new rows against the stub/old code: clear wrapper never invokes, importDecals continues after cancel and never clears the batch, and the decal request still arms the 15 s timer. No import, syntax, setup or fixture faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-34 mitigated by the cancellation loop break without an error entry and the finally `clearDecalConversionCancels(paths)` on success, failure and throw with bridge tests; T-65-35 mitigated by `timeoutMs = 0` for kind decal (no timer armed) while image requests keep 15 000 ms with `clearTimeout`/`unlisten`, verified with setTimeout/clearTimeout spies; T-65-36 mitigated by pending cancels recorded only for unregistered paths, consumed once in `begin_conversion`, removed only by name via `clear_decal_conversion_cancels`, with clear never touching active flags; T-65-SC no dependency added.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All Phase 65 gap-closure plans (65-09 and 65-10) are complete: decal cancellation reaches queued packs, the bridge stops on a cancelled outcome and clears pending cancels per batch, and decal import requests no longer time out at 15 s.
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (51 passed), `cargo check --manifest-path app/src-tauri/Cargo.toml` (exit 0), `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts` (216 passed, 1 skipped), `pnpm --filter efx-motion-editor exec tsc --noEmit` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src-tauri/src/services/decal_conversion.rs` found on disk.
- `app/src-tauri/src/commands/decal_conversion.rs` found on disk.
- `app/src-tauri/src/lib.rs` found on disk.
- `app/src/lib/decalConversion.ts` found on disk.
- `app/src/lib/decalConversion.test.ts` found on disk.
- `app/src/lib/physicPaintBridge.ts` found on disk.
- `app/src/lib/physicPaintBridge.test.ts` found on disk.
- `65-10-SUMMARY.md` found on disk.
- All 4 task commits found in HEAD ancestry: `22716bf61`, `4023d087e`, `7a41a590d`, `bb41a06b0`.
