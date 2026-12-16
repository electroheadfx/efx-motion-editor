---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 17
subsystem: decal-conversion-source-collision-guard
tags: [rust, tauri, webp, decal-conversion, security, path-canonicalization, tdd, cargo]
requires:
  - phase: 65
    provides: "The six-map RGBA WebP conversion pipeline, output_prefix validation (CR-09), output_file pack-folder containment check and parse_pack validation"
  - phase: 65-16
    provides: "Optional opacity and the fail-closed conversion pipeline with staged outputs and originals move"
provides:
  - "Canonicalized output-destination-vs-source collision guard in convert_pack_with_cancel: all seven derived destinations computed right after output_prefix and compared against every pack source (JSON file plus resolved map paths) before the first decode or staging write"
  - "Named fail-closed error \"decal pack: output {dest} collides with a pack source file\" with zero output WebPs, zero staging temps, zero original_quixel_files moves and a byte-identical pack tree"
  - "Regression tests for a specular URI alias, a JSON file name alias and a unix symlink alias"
affects: [65-VERIFICATION, 66, 68]
actuals:
  tokens: 3054
  tasks: 1
  commits: 2
plan_head_before: 77de96926393d7b548e4bb2fd9e046216ee4a28b
plan_head_after: 1e7d6e9242fbf0f52d2015bdcc7d408d3e29673d
tech-stack:
  added: []
  patterns:
    - "Destination-vs-source collision guard: compute all seven derived destination paths right after output_prefix, canonicalize both sides with fs::canonicalize (normalize_pack_folder fallback for a source; canonical_pack_folder.join(file_name) for a destination that does not exist yet), and fail closed before the first decode or staging write"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
key-decisions:
  - "All seven output destinations are computed right after output_prefix(&pack)? and checked against every source (the JSON file and every resolved map path) before the first decode or staging write; the existing output_file containment check and output_prefix validation move up unchanged"
  - "Both sides are canonicalized before comparison, so a symlink alias or dot-segment path resolving to a destination is rejected the same way; a destination that does not exist yet is compared as canonical_pack_folder.join(file_name)"
  - "A collision returns Err(\"decal pack: output {dest} collides with a pack source file\") with zero writes and a byte-identical pack tree; precomputed destinations are reused for staging and persisted MceDecalSet paths"
requirements-completed: [PROJ-02]
coverage:
  - id: D1
    description: "A crafted pack whose specular row URI resolves to the derived Diffuse output (xflqebws_4K_Diffuse.webp) fails closed with the named collision error before any write: no output WebP, no staging temp, no original_quixel_files move, tree_snapshot byte-identical and the source bytes untouched"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#rejects_specular_uri_colliding_with_diffuse_output"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (89 passed, 0 failed; cargo check exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A pack JSON file named like a derived output (xflqebws_4K_Diffuse.webp) fails closed with the same named collision error and an unchanged tree_snapshot"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#rejects_json_file_named_like_an_output"
        status: pass
    human_judgment: false
  - id: D3
    description: "The destination-vs-source comparison is canonicalized on both sides: a unix symlink alias (alias_specular.png -> xflqebws_4K_Diffuse.webp) is rejected with the same collision error and an unchanged tree_snapshot"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#rejects_symlink_alias_colliding_with_output"
        status: pass
    human_judgment: false
  - id: D4
    description: "All seven output destinations are computed and checked right after output_prefix (before the first decode and the first staging write); the existing output_file containment check and output_prefix validation are unchanged and all existing decal_conversion tests stay green"
    requirement: PROJ-02
    verification:
      - kind: other
        ref: "app/src-tauri/src/services/decal_conversion.rs convert_pack_with_cancel: destinations 1279-1285, collision guard 1286-1313 before first decode 1315 and first staging write 1360; containment error 1271-1276; output_prefix 316 / is_safe_file_component 308"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml (89 passed, 0 failed; cargo check exit 0)"
        status: pass
    human_judgment: false
duration: 13min
completed: 2026-12-16
status: complete
---

# Phase 65 Plan 17: Decal Output-Source Collision Guard Summary

**Quixel decal packs whose derived output destination (Diffuse and its six siblings) resolves to a pack source — via a map-row URI, the JSON file name or a symlink alias — now fail closed with a named collision error before any write, leaving the pack tree byte-identical and closing CR-10 (SRC-DEST-DISTINCT)**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-16T11:51:20Z
- **Completed:** 2026-12-16T12:04:16Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- `convert_pack_with_cancel` now computes all seven derived outputs — `{prefix}_Diffuse.webp`, `Diffuse_thumb.webp`, `Specular.webp`, `Gloss.webp`, `AO.webp`, `Normal.webp` and `Height.webp` — right after `output_prefix(&pack)?` and compares each destination against every pack source (the JSON file plus every resolved map path, including opacity, bump and displacement) before the first decode (line 1315) and the first staging write (line 1360). On the first match it returns `Err("decal pack: output {dest} collides with a pack source file")`; zero output WebPs, zero staging temps and zero `original_quixel_files` moves are performed.
- The comparison canonicalizes both sides: sources use `fs::canonicalize` with a `normalize_pack_folder` fallback; a destination that does not exist yet is resolved as `canonical_pack_folder.join(file_name)` (or `fs::canonicalize` if present). A symlink alias or dot-segment path resolving to a derived output is rejected exactly like a direct name match.
- The existing containment check (`decal pack: output escapes pack folder`) and `output_prefix` validation are preserved unchanged; the precomputed destination bindings now feed the named-map staging loop, the Height stage and the persisted `MceDecalSet.maps.*.path` / `thumbnail_path` values so no dangling map path can be returned.
- Three regression tests pin the behavior: `rejects_specular_uri_colliding_with_diffuse_output`, `rejects_json_file_named_like_an_output` and (unix) `rejects_symlink_alias_colliding_with_output`. Each asserts the named collision error, a `tree_snapshot` of the pack folder equal before and after the call, and no `original_quixel_files` directory.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Fail closed when a decal output destination collides with a pack source** - `7f9bbf379` (test)
2. **Task 1 (GREEN): Fail closed when a decal output destination collides with a pack source** - `1e7d6e924` (fix)

**Plan metadata:** final `docs(65-17)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - seven precomputed output destination bindings after `output_prefix`, canonicalized destination-vs-source collision guard before the first decode/staging write, doc comment update for `convert_pack_with_cancel`, precomputed destinations reused in the named-map loop/Height stage/persisted map paths, and the three new collision regression tests (lines 2016-2115).

## Decisions Made

- All seven output destinations are computed right after `output_prefix(&pack)?` and checked against every source (the JSON file and all resolved map paths) before the first decode or staging write; the `output_file` containment closure and `output_prefix` validation were moved up unchanged.
- Both sides of the comparison are canonicalized (`fs::canonicalize`, `normalize_pack_folder` fallback for sources, `canonical_pack_folder.join(file_name)` for a destination that does not exist yet), so symlink and dot-segment aliases are rejected.
- A collision fails closed with `decal pack: output {dest} collides with a pack source file` and zero writes; the precomputed bindings are reused for staging and persisted paths so behavior on non-colliding packs is unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The previous executor run was interrupted after committing the TDD RED (`7f9bbf379`) and capturing the GREEN evidence (12:59 local) but before committing the GREEN implementation. The resumed run verified the RED classifier verdict (`RED_EVIDENCE_OK`, `target_test_failed`), re-ran the verify command (`cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion`: 89 passed, 0 failed, 207 filtered out; `cargo check`: exit 0), and committed the verified implementation as `1e7d6e924`.
- Rust has no supported report adapter in `gsd_run check tdd-red-evidence`, so the real cargo libtest output (`task1-red-cargo.txt`) was adapted to JUnit XML (`task1-red.xml` / `task1-red.json`, under gitignored `.gsd/tdd-evidence/65-17/`) matching the phase 65 precedent.

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-51 mitigated by computing all seven destinations right after `output_prefix` and comparing canonicalized destinations against every canonicalized source with a fail-closed named error before any decode or staging write (pinned by the three regression tests and byte-identical `tree_snapshot` assertions); T-65-SC no dependency added (`Cargo.toml` untouched).

## TDD Gate Compliance

- **Task 1 RED:** `7f9bbf379` (`test(65-17): add failing decal output-source collision tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101: 86 passed, 3 failed; the three new tests each panicked inside `expect_err` on the `Ok(converted: true)` outcome returned by the current code for the crafted packs (the exact planned defect); record `.gsd/tdd-evidence/65-17/task1-red.json` (JUnit XML adapted from the real cargo libtest output `task1-red-cargo.txt`; no cargo adapter exists in the classifier), classifier `gsd_run check tdd-red-evidence .gsd/tdd-evidence/65-17/task1-red.json --raw` verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 1 GREEN:** `1e7d6e924` (`fix(65-17): fail closed when a decal output destination collides with a pack source`) — descends from RED; `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` 89 passed, 0 failed, 207 filtered out; `cargo check --manifest-path app/src-tauri/Cargo.toml` exit 0.
- **Semantic assessment:** Task 1 RED compiled cleanly and failed inside the new test bodies on the `Ok(converted: true)` outcome the pre-fix code returns for each crafted pack (specular URI alias, JSON file name alias, symlink alias), not on fixture, setup or import faults; every existing test stayed green.
- **REFACTOR:** none committed (not needed).

---

*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-16*

## Self-Check: PASSED

- `65-17-SUMMARY.md` found on disk.
- Modified file `app/src-tauri/src/services/decal_conversion.rs` found on disk.
- Task commits found in HEAD ancestry: `7f9bbf379`, `1e7d6e924`.
