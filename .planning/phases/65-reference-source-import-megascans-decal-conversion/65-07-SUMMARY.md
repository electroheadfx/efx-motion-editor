---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 07
subsystem: manifest-models-reader-contract
tags: [rust, serde, typescript, mce-manifest, decal-sets, fail-closed-reader, field-contract]
requires:
  - phase: 65-01
    provides: "MceDecalSet, MceDecalMaps, MceDecalMapEntry and MceLibraryImageRef wire types in both TS and Rust"
provides:
  - "MceProject.decal_sets additive root key in TS and Rust with #[serde(default, skip_serializing_if = \"Vec::is_empty\")] and every Rust MceProject literal updated"
  - "project_io.rs round-trip pin preserving absolute folder_path, thumbnail_path and all six map paths byte-equal with no rewriting"
  - "readMceDecalSet / readMceDecalSets fail-closed reader for decal_sets[] with named errors"
  - "mceFieldContract pins for decal_sets on MceProject and the four Phase 65 Mce* wire types; ALLOWED_ONE_LANGUAGE unchanged"
affects:
  - 65-06
  - 65-04
actuals:
  tokens: 6576
  tasks: 2
  commits: 4
plan_head_before: 38685d14fa45967dd03d1c08c03b4df0bb34b416
plan_head_after: 36710083fb6aff73d2de50acd19651114d71b036
tech-stack:
  added: []
  patterns:
    - "Additive .mce root keys are declared in both TS MceProject and Rust MceProject with serde default + skip_serializing_if Vec::is_empty, so absent/empty stays omitted and serde cannot drop the key"
    - "Fail-closed exact-key reader mirrors mceAudioSourcePath.ts: plain-record guard, unknown key then missing key, absolute-path and positive-integer checks, errors always name the label and offending key or path"
    - "Serde round-trip pin compares decal_sets at the serde_json::Value level on both the saved manifest and reopened project, proving paths stay byte-equal"
key-files:
  created:
    - app/src/lib/mceDecalSets.ts
    - app/src/lib/mceDecalSets.test.ts
  modified:
    - app/src-tauri/src/models/project.rs
    - app/src-tauri/src/commands/project.rs
    - app/src-tauri/src/services/project_io.rs
    - app/src/types/project.ts
    - app/src/lib/mceFieldContract.test.ts
    - app/src-tauri/tests/physic_paint_cache_publication.rs
key-decisions:
  - "decal_sets uses #[serde(default, skip_serializing_if = \"Vec::is_empty\")] and decal_sets?: MceDecalSet[], matching audio_assets/video_assets so empty lists stay omitted and a manifest without the key parses."
  - "The Rust round-trip test asserts equality on serde_json::Value for both saved and reopened manifests, proving absolute folder_path, thumbnail_path and the six map paths stay byte-equal with no rewriting (D-10, D-13)."
  - "readMceDecalSet rejects unknown keys before missing keys at the set, maps and map-entry levels and throws Errors naming the label and the offending key or path; readMceDecalSets requires an array and labels every entry 'decal_sets[]' (D-13, D-15, T-65-27)."
  - "mceFieldContract pins decal_sets on MceProject and the four 65-01 Mce* wire types in both languages without changing ALLOWED_ONE_LANGUAGE (still only MceSequence.fps) (T-65-28)."
patterns-established:
  - "A new .mce root key lands both language declarations, every Rust MceProject struct literal and the dual-language field-contract pin in one plan; the Rust compiler flags every literal missing the field."
  - "A compile-passing Rust RED test deserializes decal_sets from a raw JSON payload and asserts on serde_json::Value so the test fails on the missing model field rather than on compilation."
requirements-completed: [PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "MceProject declares decal_sets in both TS and Rust with serde default and skip_serializing_if, and every Rust MceProject literal carries decal_sets: Vec::new()"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets (1 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D2
    description: "Save then open round-trip preserves decal_sets with absolute folder_path, thumbnail_path and six map paths byte-equal and no rewriting"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/project_io.rs#services::project_io::tests::test_decal_sets_roundtrip_preserves_absolute_paths"
        status: pass
    human_judgment: false
  - id: D3
    description: "readMceDecalSet/readMceDecalSets accept valid records and fail closed with named errors on non-record, non-array, unknown key, missing key, relative path, empty color_space, malformed maps and bad dimensions"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/mceDecalSets.test.ts#readMceDecalSet (Phase 65 D-13/D-15 fail-closed reader)"
        status: pass
      - kind: unit
        ref: "app/src/lib/mceDecalSets.test.ts#readMceDecalSets (Phase 65 D-13/D-15 manifest root reader)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/mceDecalSets.test.ts src/lib/mceFieldContract.test.ts (53 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "mceFieldContract pins decal_sets on MceProject and MceDecalSet/MceDecalMaps/MceDecalMapEntry/MceLibraryImageRef in both languages with ALLOWED_ONE_LANGUAGE unchanged"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/mceFieldContract.test.ts#Phase 65 decal-set field set (D-13 / D-15)"
        status: pass
    human_judgment: false
duration: 6min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 07: decal_sets Manifest Key, Fail-Closed Reader and Dual-Language Field Contract Summary

**MceProject persists converted decal sets under the additive `decal_sets` root key in both TS and Rust with a byte-equal serde round-trip pin, while `readMceDecalSet`/`readMceDecalSets` fail closed with named errors on every malformed shape and the field contract pins the four Phase 65 wire types**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-15T11:12:39Z
- **Completed:** 2026-12-15T11:17:55Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- `app/src-tauri/src/models/project.rs` + `app/src/types/project.ts`: `MceProject` declares `decal_sets` in both languages — Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")] pub decal_sets: Vec<MceDecalSet>` and TS `decal_sets?: MceDecalSet[]` — with `decal_sets: vec![]` added to every Rust `MceProject` literal (`commands/project.rs`, `services/project_io.rs`, `tests/physic_paint_cache_publication.rs`).
- `app/src-tauri/src/services/project_io.rs`: `test_decal_sets_roundtrip_preserves_absolute_paths` builds an `MceProject` from a raw JSON payload carrying a decal set, saves and reopens it, and asserts `decal_sets` equals the expected array at the `serde_json::Value` level on both the written manifest and the reopened project (absolute `folder_path`, `thumbnail_path` and six map paths byte-equal); `test_save_skips_empty_document_keys` also asserts an empty list is omitted.
- `app/src/lib/mceDecalSets.ts`: fail-closed `readMceDecalSet(value, label)` / `readMceDecalSets(value)` — non-record rejection, exact key sets at set/maps/map-entry levels (unknown then missing), non-empty `id`/`name`, absolute `folder_path`/`thumbnail_path`/map `path`, positive integer `width`/`height`, non-empty `color_space`, with every error naming the label and the offending key or path; `readMceDecalSets` requires an array and labels entries `decal_sets[]`.
- `app/src/lib/mceDecalSets.test.ts` + `app/src/lib/mceFieldContract.test.ts`: 22-row reader matrix (valid set, label naming, non-record, non-array, every unknown-key and missing-key case at all three levels, relative paths, empty `color_space`, wrong maps key set, bad dimensions); `decal_sets` added to the exhaustive `MceProject` key list and a Phase 65 describe block pins `MceDecalSet` (`id`, `name`, `folder_path`, `maps`, `thumbnail_path`, `width`, `height`), `MceDecalMaps` (six map keys), `MceDecalMapEntry` (`path`, `color_space`) and `MceLibraryImageRef` (seven keys) in both languages; `ALLOWED_ONE_LANGUAGE` untouched (literal snapshot still `['MceSequence.fps']`).

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): decal_sets manifest key on MceProject in both languages and serde round-trip** - `fd0a8dcd5` (test)
2. **Task 1 (GREEN): decal_sets manifest key on MceProject in both languages and serde round-trip** - `013d58892` (feat)
3. **Task 2 (RED): Fail-closed decal-set reader and dual-language field contract pins** - `3f999f3a9` (test)
4. **Task 2 (GREEN): Fail-closed decal-set reader and dual-language field contract pins** - `36710083f` (feat)

**Plan metadata:** final `docs(65-07)` commit.

## Files Created/Modified

- `app/src-tauri/src/models/project.rs` - `MceProject.decal_sets` with serde default + `skip_serializing_if = "Vec::is_empty"`
- `app/src-tauri/src/commands/project.rs` - `decal_sets: vec![]` in `project_create`
- `app/src-tauri/src/services/project_io.rs` - round-trip test, 5 struct literals gain `decal_sets: vec![]`, empty-key skip assertion
- `app/src-tauri/tests/physic_paint_cache_publication.rs` - `manifest_project()` literal gains `decal_sets: vec![]` (compile fix)
- `app/src/types/project.ts` - `MceProject.decal_sets?: MceDecalSet[]`
- `app/src/lib/mceDecalSets.ts` - fail-closed `readMceDecalSet` / `readMceDecalSets`
- `app/src/lib/mceDecalSets.test.ts` - 22-row fail-closed reader matrix
- `app/src/lib/mceFieldContract.test.ts` - `decal_sets` in exhaustive MceProject list + Phase 65 pins for the four Mce* types

## Decisions Made

- `decal_sets` uses `#[serde(default, skip_serializing_if = "Vec::is_empty")]` and `decal_sets?: MceDecalSet[]`, matching `audio_assets`/`video_assets` so empty lists stay omitted and an absent key parses.
- The Rust round-trip test asserts equality on `serde_json::Value` for both saved and reopened manifests, proving absolute `folder_path`, `thumbnail_path` and six map paths stay byte-equal with no rewriting (D-10, D-13).
- `readMceDecalSet` rejects unknown keys before missing keys at the set, maps and map-entry levels and throws Errors naming the label and the offending key or path; `readMceDecalSets` requires an array and labels every entry `decal_sets[]` (D-13, D-15, T-65-27).
- `mceFieldContract` pins `decal_sets` on `MceProject` and the four 65-01 Mce* wire types in both languages without changing `ALLOWED_ONE_LANGUAGE` (still only `MceSequence.fps`) (T-65-28).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added `decal_sets: vec![]` to the `manifest_project()` literal in the integration test**
- **Found during:** Task 1 (decal_sets manifest key on MceProject in both languages and serde round-trip)
- **Issue:** Adding `decal_sets` to `MceProject` broke compilation of `app/src-tauri/tests/physic_paint_cache_publication.rs` (`error[E0063]: missing field decal_sets in initializer of MceProject`) at the `manifest_project()` helper — a Rust `MceProject` literal not listed in the plan's file list.
- **Fix:** Added `decal_sets: vec![],` to that literal.
- **Files modified:** `app/src-tauri/tests/physic_paint_cache_publication.rs`
- **Verification:** `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` compiles and passes (1 passed); full test binaries compile.
- **Committed in:** `013d58892` (part of Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Compile correctness only — required because every Rust `MceProject` literal must name the new field. No scope creep.

## Issues Encountered

- The supplied `<project_root_pin>` guard block compared the pinned root against itself (the sentinel clause had the pinned root substituted into both sides), so running it verbatim failed with `pin-unbound` on the legitimate root. The substantive condition was verified directly before the first edit and before every commit — `git rev-parse --show-toplevel` equals `/Users/lmarques/Dev/efx-motion-editor` and branch is `gsd/phase-65-reference-source-import-megascans-decal-conversion`. No root mismatch occurred.
- Task 1 RED used a compile-passing Rust test that deserializes `decal_sets` from a raw JSON payload and asserts on `serde_json::Value`, because a struct literal would have failed to compile before the field existed; it failed with `left: None` (serde dropped the undeclared key), then passed once the field was declared.

## TDD Gate Compliance

- **Task 1 RED:** `fd0a8dcd5` (`test(65-07): add failing decal_sets manifest round-trip test`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` exit 101; target test `services::project_io::tests::test_decal_sets_roundtrip_preserves_absolute_paths` failed on `assert_eq!` of `saved.get("decal_sets")` (`left: None` vs the expected decal-set array) because serde dropped the undeclared key; classifier verdict `RED_EVIDENCE_OK` (JUnit adapted from cargo libtest, record `.gsd/tdd-evidence/65-07/task1-red.json`, raw `.gsd/tdd-evidence/65-07/task1-red-cargo.txt`).
- **Task 1 GREEN:** `013d58892` (`feat(65-07): add decal_sets manifest key to MceProject in both languages`) — descends from the RED commit; `cargo test ... decal_sets` 1 passed; `tsc --noEmit` exit 0.
- **Task 2 RED:** `3f999f3a9` (`test(65-07): add fail-closed decal-set reader matrix and field contract pins`) — `pnpm --silent --filter efx-motion-editor exec vitest run src/lib/mceDecalSets.test.ts src/lib/mceFieldContract.test.ts --reporter=tap-flat` exit 1; 53 tests collected, 33 passed, 20 failed; target test `src/lib/mceDecalSets.test.ts > readMceDecalSet (Phase 65 D-13/D-15 fail-closed reader) > rejects an unknown key on the decal set` failed on its planned assertion against a stub reader; classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-07/task2-red.json`, raw `.gsd/tdd-evidence/65-07/task2-red-tap.txt`).
- **Task 2 GREEN:** `36710083f` (`feat(65-07): implement fail-closed decal-set reader`) — descends from the RED commit; `vitest run src/lib/mceDecalSets.test.ts src/lib/mceFieldContract.test.ts` 53 passed; `tsc --noEmit` exit 0.
- **Semantic assessment:** Task 1 failure was a planned serde-drop assertion (`None`); Task 2 failures were planned named-error assertions against the RED stub reader, with the two label-only rejection rows and all 31 field-contract rows green because those types/keys already existed from 65-01/Task 1. No import, syntax, setup or fixture faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-27 exact-key fail-closed reader at set/maps/map-entry levels with named errors, T-65-28 dual-language `decal_sets` declaration plus field-contract pins and a byte-equal round-trip test, and no dependency added (T-65-SC).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-06 can emit `decal_sets` through `MceProject.decal_sets` and hydrate via `readMceDecalSets`; 65-04 reopen pins can consume the same reader and the manifest resolver.
- Verification is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` (1 passed), `vitest run src/lib/mceDecalSets.test.ts src/lib/mceFieldContract.test.ts` (53 passed), `tsc --noEmit` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 8 modified files found on disk.
- All 4 task commits found in HEAD ancestry: `fd0a8dcd5`, `013d58892`, `3f999f3a9`, `36710083f`.
