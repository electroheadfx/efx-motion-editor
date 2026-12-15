---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 01
subsystem: backend-ipc
tags: [rust, tauri, serde, webp, decals, ipc, typescript]
requires: []
provides:
  - "Rust service decal_conversion::convert_pack: fail-closed Quixel pack JSON parse, lossless WebP Diffuse (opacity as straight alpha) + thumbnail, atomic temp+rename writes, re-run guard"
  - "convert_decal_pack #[tauri::command(async)] registered in lib.rs generate_handler; mime_for_efxasset_path webp -> image/webp arm"
  - "Dual-language MceDecalMapEntry / MceDecalMaps / MceDecalSet / MceLibraryImageRef wire types in TS and Rust"
  - "TS seam convertDecalPack via safeInvoke('convert_decal_pack', { jsonPath, existing })"
affects:
  - 65-02
  - 65-04
  - 65-05
  - 65-07
actuals:
  tokens: 12369
  tasks: 1
  commits: 2
plan_head_before: 8e9f3540b893a0627f650e39b7ea86d4933ef688
plan_head_after: 233071328fd6a9453b6001bcc06fd1cff04237d3
tech-stack:
  added: []
  patterns:
    - "Fail-closed typed pack validation before any write; uri-then-flat-basename resolution with contentLength check"
    - "Atomic sibling temp + sync_all + rename + parent dir sync; rollback already-renamed Diffuse if thumbnail write fails"
    - "Lossless WebP profile (lossless/exact/alpha_compression=0/quality=100/method=6) with Apple ImageIO trivial-payload method=1 retry at 64 bytes"
key-files:
  created:
    - app/src-tauri/src/services/decal_conversion.rs
    - app/src-tauri/src/commands/decal_conversion.rs
    - app/src/lib/decalConversion.ts
    - app/src/lib/decalConversion.test.ts
  modified:
    - app/src-tauri/src/services/mod.rs
    - app/src-tauri/src/commands/mod.rs
    - app/src-tauri/src/lib.rs
    - app/src-tauri/src/models/project.rs
    - app/src/types/project.ts
key-decisions:
  - "Returned decal_set map paths are absolute (pack_folder.join), matching 65-04/65-07 validation and 65-02 follow-up."
  - "Re-run guard short-circuits when existing.folder_path equals the resolved pack folder and Diffuse+thumbnail files exist: converted false, no writes."
  - "Map colorSpace stored verbatim from JSON rows; height uses bump's colorSpace when present, else displacement's."
  - "RED evidence is the Vitest TAP report under .gsd/tdd-evidence/65-01/ (classifier has no cargo adapter); Rust in-module tests were committed in the same RED commit against a stub."
patterns-established:
  - "Tauri async command delegating to a pure service with Result<Outcome, String> and Option<MceDecalSet> existing arg"
  - "Dual-language Mce* wire types mirrored one member per line in TS and Rust"
requirements-completed: [PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "Rust service converts a fixture pack JSON to {prefix}_Diffuse.webp and {prefix}_Diffuse_thumb.webp in the pack folder; Diffuse RGBA equals basecolor RGB verbatim with A = opacity luma at source dimensions, thumbnail longest side <= 256"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::converts_pack_to_diffuse_thumbnail_and_typed_decal_set"
        status: pass
    human_judgment: false
  - id: D2
    description: "Returned decal_set carries pack root id, trimmed semanticTags.name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-row color_space (height from bump else displacement)"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::converts_pack_to_diffuse_thumbnail_and_typed_decal_set"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name"
        status: pass
    human_judgment: false
  - id: D3
    description: "Malformed or incomplete packs (missing role, missing file, malformed JSON, dot-dot/absolute uri, contentLength mismatch, opacity dimension mismatch) fail closed with named error and zero new .webp files"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_missing_required_role_and_writes_nothing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_missing_map_file_and_writes_nothing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_malformed_json_and_writes_nothing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_dotdot_and_absolute_uris_and_writes_nothing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_content_length_mismatch_on_flat_root_candidate"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_opacity_dimension_mismatch_and_writes_nothing"
        status: pass
    human_judgment: false
  - id: D4
    description: "Tier_N uris resolve via flat pack-folder basename siblings (contentLength verified); original_quixel_files JSON names outputs into the parent pack folder; re-pick with existing decal_set skips and writes nothing"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::resolves_tier_uris_to_flat_root_siblings"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::pack_json_inside_original_quixel_files_names_outputs_into_pack_folder"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::repick_with_existing_decal_set_skips_and_keeps_id"
        status: pass
    human_judgment: false
  - id: D5
    description: "convert_decal_pack Tauri command registered in lib.rs generate_handler; mime_for_efxasset_path maps webp to image/webp"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (13 passed, incl. lib.rs#mime_for_efxasset_path_serves_decal_conversion_webp)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Four Mce* decal wire types declared in both TS and Rust with identical snake_case keys, one member per line; field-diff contract stays green"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/mceFieldContract.test.ts (25 tests passed)"
        status: pass
    human_judgment: false
  - id: D7
    description: "convertDecalPack invokes convert_decal_pack through safeInvoke with camelCase args and maps rejections to ok false with the error string"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#convertDecalPack (Phase 65 decal conversion seam)"
        status: pass
    human_judgment: false
duration: 7min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 01: Megascans Decal Pack Conversion and Typed Decal Set Seam Summary

**Quixel Megascans pack JSON converts in Rust to lossless WebP Diffuse (opacity as straight alpha) plus thumbnail with fail-closed validation, a registered convert_decal_pack command, and dual-language MceDecalSet wire types over the safeInvoke seam**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-15T10:17:09Z
- **Completed:** 2026-12-15T10:24:18Z
- **Tasks:** 1
- **Files modified:** 9 (4 created, 5 modified)

## Accomplishments

- `services/decal_conversion.rs`: strict typed pack JSON validation (six required roles once each, bump or displacement, fail-closed on empty/absolute/parent-dir uris), uri-then-flat-basename resolution with contentLength verification, opacity-luma-as-alpha Diffuse at source resolution, lossless WebP encode with the Apple ImageIO trivial-payload retry, Triangle thumbnail (longest side 256), atomic temp+rename writes with Diffuse rollback on thumbnail failure, and a re-run guard returning `converted: false`.
- `commands/decal_conversion.rs` `#[tauri::command(async)] convert_decal_pack` delegating to `convert_pack`, registered in `lib.rs` `generate_handler!`; `mime_for_efxasset_path` gains the `webp -> image/webp` arm plus a MIME test.
- Dual-language `.mce` wire types `MceDecalMapEntry`, `MceDecalMaps`, `MceDecalSet`, `MceLibraryImageRef` declared in both `models/project.rs` and `types/project.ts` (one member per line, identical snake_case keys); `mceFieldContract.test.ts` stays green (25 tests).
- `decalConversion.ts` `convertDecalPack` routes through `safeInvoke('convert_decal_pack', { jsonPath, existing: existing ?? null })` with 3 Vitest tests covering args, existing passthrough, and error mapping.

## Task Commits

1. **Task 1 (RED): End-to-end decal conversion tracer** - `f32bcf823` (test)
2. **Task 1 (GREEN): End-to-end decal conversion tracer** - `233071328` (feat)

Plan metadata: final `docs(65-01)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - pack parse/validation, WebP Diffuse + thumbnail, atomic writes, re-run guard, 12 in-module tests
- `app/src-tauri/src/commands/decal_conversion.rs` - `convert_decal_pack` async Tauri command
- `app/src-tauri/src/services/mod.rs` - `pub mod decal_conversion;`
- `app/src-tauri/src/commands/mod.rs` - `pub mod decal_conversion;`
- `app/src-tauri/src/lib.rs` - command registration, webp MIME arm, MIME tests
- `app/src-tauri/src/models/project.rs` - four `Mce*` decal wire types
- `app/src/types/project.ts` - mirrored TS wire types
- `app/src/lib/decalConversion.ts` - `DecalConversionOutcome` + `convertDecalPack`
- `app/src/lib/decalConversion.test.ts` - 3 Vitest tests for the seam

## Decisions Made

- Returned `decal_set` map paths are absolute (`pack_folder.join(...)`), matching 65-04/65-07 validation and 65-02's follow-up.
- Re-run guard returns `converted: false` with the existing set and writes nothing when the existing folder matches and Diffuse + thumbnail exist.
- Per-map `color_space` is stored verbatim from the JSON rows; `height` uses the bump row's colorSpace when present, else displacement's.
- RED evidence is recorded from the Vitest TAP leg (`--reporter=tap-flat`) because the classifier supports no cargo-test adapter; Rust in-module tests were committed in the same RED commit against a stub.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- First RED evidence validation returned `INVALID_RED` (`invalid_record`: non-TAP data / malformed TAP) because a failing `toHaveBeenCalledWith` assertion emitted a multiline YAML diagnostic in TAP. Fixed by asserting `expect(invoke.mock.calls.length).toBe(1)` first so the RED failure message is single-line; re-ran Vitest and re-validated `RED_EVIDENCE_OK`.
- `MceLibraryImageRef` is declaration-only in this plan (consumed later in 65-04/65-07); annotated `#[allow(dead_code)]` so the warning does not pollute the build.

## TDD Gate Compliance

- **RED commit:** `f32bcf823` (`test(65-01): add failing tests for decal pack conversion`) — 12 Rust in-module tests and 3 Vitest tests added against stubs before implementation.
- **GREEN commit:** `233071328` (`feat(65-01): implement decal pack conversion and typed decal_set seam`) — descends from the RED commit.
- **RED evidence:** command `pnpm --silent --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts --reporter=tap-flat`, exit code 1; target test `src/lib/decalConversion.test.ts > convertDecalPack (Phase 65 decal conversion seam) > invokes convert_decal_pack with camelCase args and returns the outcome`; classifier verdict `RED_EVIDENCE_OK` (`target_test_failed`, 3 tests / 0 passed / 3 failed). Record: `.gsd/tdd-evidence/65-01/red.json` (self-ignored).
- **Semantic assessment:** all 3 Vitest tests failed on planned assertions (invoke spy called 0 times because the seam was a stub); the cargo filter ran 12 in-module Rust tests and all 12 failed on planned assertions against the stub `Err("decal pack: not implemented")` — no import, syntax, setup, or fixture faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-01 fail-closed parse/validation, T-65-02 webp MIME arm, T-65-04 dual-language model, T-65-05 atomic writes with Diffuse rollback were all implemented as planned; no new dependencies (T-65-SC).

## Next Phase Readiness

- `convert_pack(json_path, existing)` is the service entry point 65-02 extends with cancel/progress, staging, the originals move, and the remaining five map outputs; `DecalConversionOutcome` and `MceDecalSet` are ready on both sides of the seam.
- Verify is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (13 passed), `vitest run src/lib/decalConversion.test.ts` (3 passed), `tsc --noEmit` clean, `vitest run src/lib/mceFieldContract.test.ts` (25 passed). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 9 created/modified files found on disk.
- Both task commits found in HEAD ancestry: `f32bcf823`, `233071328`.

