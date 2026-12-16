---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 16
subsystem: decal-conversion-optional-opacity
tags: [rust, tauri, webp, decal-conversion, opacity, image-alpha, tdd, cargo]
requires:
  - phase: 65-15
    provides: "Batch-scoped cancel registry, normalized folder identity, encode progress milestones and the guarded decal conversion pipeline"
  - phase: 65
    provides: "The six-map RGBA WebP conversion pipeline, parse_pack validation and the D-03 fail-closed contract"
provides:
  - "Optional opacity map role: ValidatedPack.opacity is Option<ValidatedRow> and parse_pack accepts a pack with no opacity row (take instead of require_role)"
  - "Constant 255 opaque alpha fallback across the Diffuse RGBA loop, build_map_rgba, stage_named_map and build_height_rgba when opacity is absent"
  - "Height displacement normalization over all pixels with alpha 255 per pixel when opacity is absent; a present opacity row that is missing, unreadable or dimension-mismatched still fails closed"
  - "Superseded Phase 65 D-03 in 65-CONTEXT.md marking the opacity map optional per UAT gap G-65-4"
affects: [65-VERIFICATION, 66, 68]
actuals:
  tokens: 5411
  tasks: 2
  commits: 3
plan_head_before: 0a684a02bb94c866f98416e8c118fcc3020d4c03
plan_head_after: fce7b032ec7b185be9896d622a2ff3e8c78d66ab
tech-stack:
  added: []
  patterns:
    - "Optional map-role threading: ValidatedPack keeps Option<ValidatedRow> for opacity; opacity path resolution, originals source insertion, decode and dimension check run only when Some, and every alpha/mask consumer matches Some (zip luma alpha) vs None (constant 255)"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
    - .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md
key-decisions:
  - "The opacity map role is optional in parse_pack (take(\"opacity\") instead of require_role opacity); basecolor, specular, gloss, ao and normal stay strict and the bump-or-displacement requirement is kept"
  - "Absent opacity is a constant 255 opaque mask at every alpha site (Diffuse RGBA loop, build_map_rgba, stage_named_map, build_height_rgba) and displacement normalization covers all pixels; no opacity file is fabricated or added to the originals move"
  - "A present opacity row that is missing, unreadable or dimension-mismatched still fails closed with the existing named errors before any write; Phase 65 D-03 is superseded 2026-12-16 by UAT gap G-65-4"
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "A Quixel pack JSON with no opacity map row parses and converts end-to-end: seven WebP outputs, alpha 255 at every pixel of the six maps and the Diffuse thumbnail, Diffuse RGB equals the basecolor bytes, named-map RGB equals the decoded sources, originals move with no opacity entry"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#converts_pack_without_opacity_row_as_opaque"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (85 passed, 0 failed; cargo check exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "When opacity is absent, the Height displacement normalization (mean and max deviation) is computed over all W*H displacement pixels and every Height alpha byte is 255 following the D-07 formula"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#height_normalizes_displacement_over_all_pixels_when_opacity_absent"
        status: pass
    human_judgment: false
  - id: D3
    description: "A present opacity row whose file is missing still fails closed with a named opacity error, zero new WebPs and originals unmoved; opacity-present conversion behavior stays unchanged (alpha across maps, zero-opacity RGB retention, dimension mismatch rejection, Height mix formulas)"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#opacity_row_present_but_file_missing_still_fails_closed"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#rejects_opacity_dimension_mismatch_and_writes_nothing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#keeps_basecolor_rgb_under_zero_opacity"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#height_with_both_maps_follows_the_documented_mix_formula"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#height_with_displacement_only_uses_normalized_displacement"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#webp_round_trip_matches_encoder_input_for_all_seven_outputs"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#writes_specular_gloss_ao_and_normal_with_opacity_alpha"
        status: pass
    human_judgment: false
  - id: D4
    description: "65-CONTEXT.md D-03 records the superseded optional-opacity contract (strict five maps basecolor/specular/gloss/ao/normal plus bump-or-displacement, constant 255 opaque fallback, full-pixel displacement normalization, present-but-broken opacity fails closed) with the G-65-4 marker and 2026-12-16 date; the old strict-six-maps sentence is gone"
    requirement: PROJ-01
    verification:
      - kind: other
        ref: "grep -qF \"opacity map is optional\" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md && grep -qF \"G-65-4\" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md && ! grep -qF \"six PBR maps (basecolor, specular, gloss, opacity, ao, normal) are strict\" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md (exit 0)"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-16
status: complete
---

# Phase 65 Plan 16: Optional Decal Opacity with Constant 255 Opaque Fallback Summary

**Quixel decal packs without an opacity map row now convert end-to-end as opaque (constant 255 alpha across the six RGBA WebP maps and Diffuse thumbnail, full-pixel Height displacement normalization), with D-03 superseded and present-but-broken opacity still failing closed**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-16T10:14:51Z
- **Completed:** 2026-12-16T10:23:30Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- `parse_pack` now treats the Quixel `opacity` map role as optional (`ValidatedPack.opacity: Option<ValidatedRow>`, plain `take("opacity")` instead of `require_role`); basecolor, specular, gloss, ao and normal stay strict and the bump-or-displacement error is unchanged. A pack JSON with zero opacity rows (the real 72-row xiembdz.json shape) now parses and converts instead of failing with `decal pack: missing required map role opacity`.
- `convert_pack_with_cancel` resolves `opacity_path` only when `pack.opacity` is `Some`, pushes that path into the originals sources only when `Some`, and decodes/dimension-checks the opacity image only when `Some`. `stage_named_map`, `build_map_rgba` and `build_height_rgba` take `opacity: Option<&image::GrayImage>`; when `None`, the Diffuse RGBA loop, `build_map_rgba` and the Height alpha write a constant 255, and `build_height_rgba`'s displacement mean/max-deviation normalization iterates every pixel (keeping the `Some` path byte-identical, including the empty-opaque-set fallback and denominator rules).
- Tests pin the no-opacity conversion (`converts_pack_without_opacity_row_as_opaque`: seven WebP entries, all six maps and the thumbnail alpha 255 at every pixel, Diffuse RGB equals decoded basecolor, named-map RGB equals source bytes, originals hold the JSON plus every referenced map and no opacity entry), the full-pixel displacement normalization (`height_normalizes_displacement_over_all_pixels_when_opacity_absent`), and the present-but-missing opacity fail-closed regression (`opacity_row_present_but_file_missing_still_fails_closed`). The module header docs state opacity is optional and absence is a constant 255 opaque mask.
- Phase 65 D-03 in `65-CONTEXT.md` is superseded (2026-12-16, UAT gap G-65-4): the strict roles are the five PBR maps plus bump-or-displacement, the opacity map is optional (constant 255 opaque alpha, full-pixel displacement normalization), and a present opacity row that is missing, unreadable or dimension-mismatched still fails closed before any write.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): Make decal opacity optional end-to-end with a constant 255 opaque fallback** - `7e177a333` (test)
2. **Task 1 (GREEN): Make decal opacity optional end-to-end with a constant 255 opaque fallback** - `c1fec188f` (fix)
3. **Task 2: Supersede D-03 strict opacity wording in 65-CONTEXT.md** - `fce7b032e` (docs)

**Plan metadata:** final `docs(65-16)` commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - `ValidatedPack.opacity: Option<ValidatedRow>`, optional opacity handling in `parse_pack` and `convert_pack_with_cancel`, `Option<&image::GrayImage>` signatures and constant 255 fallbacks in `stage_named_map`/`build_map_rgba`/`build_height_rgba`, updated module header docs, three new tests and the updated round-trip `build_height_rgba(Some(&bump_gray), None, Some(&opacity), W, H)` call.
- `.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md` - D-03 rewritten with the optional-opacity contract and the G-65-4 supersession marker.

## Decisions Made

- The opacity map role is optional in `parse_pack` (`take("opacity")` instead of `require_role`); basecolor, specular, gloss, ao and normal stay strict and bump-or-displacement stays required.
- Absent opacity is a constant 255 opaque mask at every alpha site (Diffuse RGBA loop, `build_map_rgba`, `stage_named_map`, `build_height_rgba`) and displacement normalization covers all pixels; no opacity file is fabricated or added to the originals move.
- A present opacity row that is missing, unreadable or dimension-mismatched still fails closed with the existing named errors before any write; Phase 65 D-03 is superseded 2026-12-16 by UAT gap G-65-4.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The first Task 1 RED attempt failed in the test fixture (`map_row`'s `fs::metadata` unwrap) because the new tests deleted the Opacity file before calling `standard_rows`; the tests were reordered to build rows while the opacity file existed and then delete it, so the RED then failed on the planned assertion (`decal pack: missing required map role opacity`) with 83 passed, 2 failed.
- Rust has no supported report adapter in `gsd_run check tdd-red-evidence`, so the real cargo libtest output (`task1-red-cargo.txt`) was adapted to JUnit XML (`task1-red.xml` / `task1-red.json`, under gitignored `.gsd/tdd-evidence/65-16/`) matching the phase 65 precedent; the classifier returned `RED_EVIDENCE_OK` (`target_test_failed`) before the GREEN implementation.
- `PIPESTATUS` is inaccessible in the zsh shell used here; cargo check exit status was captured via output redirection (`CHECK_EXIT:0`).

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-50 mitigated by treating only an absent opacity row as opaque while keeping basecolor/specular/gloss/ao/normal `require_role` strict, keeping bump-or-displacement required, and still resolving, decoding and dimension-checking a present opacity row through the existing named-error fail-closed paths (pinned by `opacity_row_present_but_file_missing_still_fails_closed` and `rejects_opacity_dimension_mismatch_and_writes_nothing`); T-65-SC no dependency added (Cargo.toml untouched).

## TDD Gate Compliance

- **Task 1 RED:** `7e177a333` (`test(65-16): add failing no-opacity decal conversion tests`) — `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` exit 101: 83 passed, 2 failed; both new no-opacity tests failed unwrapping the planned `decal pack: missing required map role opacity` rejection from `parse_pack`; record `.gsd/tdd-evidence/65-16/task1-red.json` (JUnit XML adapted from the real cargo libtest output `task1-red-cargo.txt`; no cargo adapter exists in the classifier), classifier `gsd_run check tdd-red-evidence .gsd/tdd-evidence/65-16/task1-red.json --raw` verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 1 GREEN:** `c1fec188f` (`fix(65-16): make decal opacity optional with constant 255 opaque fallback`) — descends from RED; `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` 85 passed, 0 failed, 207 filtered out; `cargo check --manifest-path app/src-tauri/Cargo.toml` exit 0.
- **Task 2:** `fce7b032e` (`docs(65-16): supersede D-03 strict opacity wording with optional-opacity contract`) — non-TDD `type="auto"` docs task; plan verify grep command exited 0.
- **Semantic assessment:** Task 1 RED compiled cleanly and failed inside the new test bodies on the missing-role rejection from `parse_pack` (the exact planned defect), not on fixture, setup or import faults; `opacity_row_present_but_file_missing_still_fails_closed` passed pre-fix as a regression pin. All existing opacity-present tests stayed green unchanged.
- **REFACTOR:** none committed (not needed).

---

*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 2 modified files found on disk: `app/src-tauri/src/services/decal_conversion.rs`, `.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md`.
- `65-16-SUMMARY.md` found on disk.
- All 3 task commits found in HEAD ancestry: `7e177a333`, `c1fec188f`, `fce7b032e`.
