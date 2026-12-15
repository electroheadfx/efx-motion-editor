---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 02
subsystem: backend-ipc
tags: [rust, tauri, serde, webp, decals, ipc, typescript, determinism, imageio]
requires: [65-01]
provides:
  - "Full Specular/Glossiness PBR lossless WebP set (Diffuse, Specular, Gloss, AO, Normal) plus thumbnail: RGB verbatim, A = opacity luma straight alpha at source resolution"
  - "Single _Height asset computed by the D-07 formula (signed bump + normalized displacement equal-weight mix, single-map fallbacks, named constants) with colorSpace from bump else displacement"
  - "Atomic uuid temp-sibling staging + finalize after every encode + cleanup; originals moved into original_quixel_files only on success with pre-flight collision checks; re-run skip"
  - "decal-conversion-progress events (ladder 0/10/20/35/50/65/80/100 keyed by jsonPath) and cancel_decal_conversion command, both registered in lib.rs"
  - "TS seam isDecalConversionProgress / subscribeDecalConversionProgress / cancelDecalConversion with Vitest coverage"
  - "Determinism (byte-identical), pixel veracity (incl. 10 and 200), WebP round-trip and macOS sips oracle tests"
affects:
  - 65-03
  - 65-04
  - 65-05
  - 65-06
  - 65-07
actuals:
  tokens: 20818
  tasks: 3
  commits: 4
plan_head_before: 105e94116cd4dd1857b4631563873f78dddd4aea
plan_head_after: 6eacb718a416428f47f76a46f5a659a4901db9e2
tech-stack:
  added: []
  patterns:
    - "Service takes Option<&AtomicBool> cancel + Option<&mut dyn FnMut(u32)> progress; the Tauri command is a thin async wrapper that emits decal-conversion-progress keyed by jsonPath"
    - "All seven outputs staged as uuid temp siblings (sync_all) and renamed only after every encode succeeds; originals move last with pre-flight collision check and rollback"
    - "Total TS progress-payload guard (exact keys jsonPath/percent, integer 0..100); dynamic event API import with a disposed flag and unlisten-once"
key-files:
  created: []
  modified:
    - app/src-tauri/src/services/decal_conversion.rs
    - app/src-tauri/src/commands/decal_conversion.rs
    - app/src-tauri/src/lib.rs
    - app/src/lib/decalConversion.ts
    - app/src/lib/decalConversion.test.ts
key-decisions:
  - "Progress ladder is emitted by the service (0, 10, 20, 35, 50, 65, 80, 100) and forwarded by the Tauri command; cancel is checked before validation, after validation, between maps and before the originals move, returning 'decal conversion cancelled'."
  - "Re-run skip fires only when existing.folder_path equals the resolved pack folder and all seven outputs exist: converted false, progress 100, zero writes and zero moves."
  - "Originals pre-flight deduplicates JSON + resolved map sources sorted by file name, leaves files already in original_quixel_files in place, and fails closed on destination collision; move_file uses rename with copy+remove fallback."
  - "Uniform-map sips test asserts the retry guard was exercised and the stored bytes equal the method-1 encode: for 320x200 libwebp method-6 is 38 B and method-1 is 44 B (still under the 64 B floor) yet sips accepts it."
  - "TS progress guard is total: exact {jsonPath, percent} keys, non-empty path, integer percent 0..100; invalid payloads are dropped; dispose unlistens exactly once including a dispose-before-listen-resolves race."
patterns-established:
  - "Atomic staged conversion: temp siblings synced and renamed only after all encodes succeed, with cleanup on every error/cancel path and originals moved last."
  - "macOS platform oracle tests spawn /usr/bin/sips and print a skip note (NotFound) rather than failing on hosts without sips."
requirements-completed: [PROJ-02]
coverage:
  - id: D1
    description: "Specular, Gloss, AO and Normal converted to lossless WebP at source resolution with RGB verbatim and A = opacity luma straight alpha, RGB kept under alpha 0; Normal stored verbatim OpenGL green-up"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::writes_specular_gloss_ao_and_normal_with_opacity_alpha"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::normal_map_is_stored_verbatim_with_green_up_sign"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::keeps_basecolor_rgb_under_zero_opacity"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::decodes_jpeg_source_maps_verbatim"
        status: pass
    human_judgment: false
  - id: D2
    description: "Single _Height asset computed by the documented D-07 formula (signed bump, normalized displacement, equal-weight clamped mix; single-map fallbacks; named constants) with colorSpace from bump else displacement"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::height_with_both_maps_follows_the_documented_mix_formula"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::height_with_bump_only_maps_the_byte_table"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::height_with_displacement_only_uses_normalized_displacement"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name"
        status: pass
    human_judgment: false
  - id: D3
    description: "Atomic staged writes and cancel leave zero new or partial files and originals in place; success moves the pack JSON and resolved maps (incl. flat-root tier URIs) into original_quixel_files with pre-flight collision rejection"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::successful_conversion_moves_json_and_maps_into_original_quixel_files"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::tier_uris_move_flat_root_jpg_files_into_original_quixel_files"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::corrupt_map_returns_named_error_with_zero_new_files_and_originals_unmoved"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::rejects_originals_collision_before_writing_anything"
        status: pass
    human_judgment: false
  - id: D4
    description: "Re-run with a matching existing decal_set and all seven outputs present returns converted false with zero writes and zero moves; any missing output reconverts"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::second_call_with_existing_decal_set_is_a_noop_and_emits_100"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::reconverts_when_any_of_the_seven_outputs_is_missing"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::repick_with_existing_decal_set_skips_and_keeps_id"
        status: pass
    human_judgment: false
  - id: D5
    description: "convert_decal_pack emits monotonic decal-conversion-progress events keyed by jsonPath and cancel_decal_conversion halts at the next stage boundary; TS guard, subscription and cancel wrapper wired"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::progress_callback_sees_monotonic_ladder_ending_at_100"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#isDecalConversionProgress (Phase 65 progress guard)"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#subscribeDecalConversionProgress (Phase 65 progress seam)"
        status: pass
      - kind: unit
        ref: "app/src/lib/decalConversion.test.ts#cancelDecalConversion (Phase 65 cancel seam)"
        status: pass
      - kind: unit
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion (34 passed; lib.rs registers both commands and cargo check is clean)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Two conversions of identical pack bytes produce byte-identical output files for all seven WebP outputs"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::two_conversions_of_identical_pack_bytes_are_byte_identical"
        status: pass
    human_judgment: false
  - id: D7
    description: "Decoded output RGB equals decoded source map bytes at values including 10 and 200 with no baked transform; WebP round-trip matches encoder input for all seven outputs"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::pixel_veracity_preserves_rgb_values_including_10_and_200"
        status: pass
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::webp_round_trip_matches_encoder_input_for_all_seven_outputs"
        status: pass
    human_judgment: false
  - id: D8
    description: "Apple ImageIO sips exits successfully with expected dimensions on all seven outputs including a uniform single-colour Diffuse served through the method-1 retry (NotFound skips)"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/decal_conversion.rs#tests::apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map"
        status: pass
    human_judgment: false
duration: 32 min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 02: Full PBR Map Set, Atomic Cancellable Staging and Determinism Gate Summary

**Megascans packs now convert to the full seven-file lossless WebP PBR set with a D-07 mixed Height asset, atomic cancellable staging and originals move, re-run skip, progress events, and byte-identical deterministic output proven against the macOS sips oracle**

## Performance

- **Duration:** 32 min
- **Started:** 2026-12-15T10:25:16Z
- **Completed:** 2026-12-15T10:58:00Z
- **Tasks:** 3
- **Files modified:** 5 (0 created, 5 modified)

## Accomplishments

- `services/decal_conversion.rs`: Specular/Gloss/AO/Normal written as lossless WebP at source resolution from decoded RGBA with R,G,B verbatim and A = opacity luma straight alpha (`exact=1` keeps RGB under alpha 0); Normal stored verbatim OpenGL green-up, never flipped or rescaled.
- Height asset: one `{prefix}_Height.webp` with the documented D-07 formula (signed bump `2*(byte/255)-1`, displacement `0.306 + 7.0359*(byte/255)` recentred on the opaque mean and divided by its max deviation, equal-weight clamped mix, single-map fallbacks, named constants `BUMP_SIGNED_OFFSET`, `DISPLACEMENT_TRUE_OFFSET`, `DISPLACEMENT_TRUE_GAIN`, `HEIGHT_MIX_WEIGHT`); colorSpace from bump else displacement.
- Atomic conversion: all seven outputs staged as uuid temp siblings, synced, and renamed only after every encode succeeds; failure/cancel cleans temps and renamed outputs and leaves originals; originals pre-flight (JSON + resolved maps, dedup, collision rejection) then moved into `original_quixel_files` on success, including flat-root `tier_N/<file>` resolution.
- Re-run skip returns `converted: false` with zero writes when `existing.folder_path` matches and all seven outputs exist; any missing output reconverts.
- Progress + cancel: `convert_pack_with_cancel` reports the ladder 0, 10, 20, 35, 50, 65, 80, 100 with cancel checks at stage boundaries (`decal conversion cancelled`); `commands/decal_conversion.rs` wraps it with the emit closure and once-cell cancel-flag registry; `convert_decal_pack` and `cancel_decal_conversion` registered in `lib.rs`.
- TS seam: `isDecalConversionProgress` total guard, `subscribeDecalConversionProgress` (dynamic event API import, disposed-flag unlisten-once), `cancelDecalConversion`; 8 Vitest tests green.
- Tests prove determinism (all seven files byte-identical across two conversions), pixel veracity including values 10 and 200, WebP round-trip against encoder input, and macOS `sips` acceptance of all seven outputs including a uniform single-colour Diffuse served through the method-1 trivial-payload retry.

## Task Commits

Each task was committed atomically:

1. **Task 1 (RED): The full PBR map set and the single _Height asset** - `1ef626744` (test)
2. **Task 1 (GREEN): The full PBR map set and the single _Height asset** - `73222a199` (feat)
3. **Task 2: Fail-closed staging, cancel, originals move, re-run skip and progress events** - `12d14f13a` (feat)
4. **Task 3: Determinism gate and Apple ImageIO oracle** - `6eacb718a` (test)

**Plan metadata:** `docs(65-02)` completion commit.

## Files Created/Modified

- `app/src-tauri/src/services/decal_conversion.rs` - full PBR map writers, Height formula, staging/finalize/cleanup, originals pre-flight + move, cancel/progress seam, re-run skip, 33 in-module tests
- `app/src-tauri/src/commands/decal_conversion.rs` - cancel-flag registry, `DecalConversionProgress` camelCase payload, `convert_decal_pack` emit wrapper, `cancel_decal_conversion`
- `app/src-tauri/src/lib.rs` - `cancel_decal_conversion` registration beside `convert_decal_pack`
- `app/src/lib/decalConversion.ts` - `DECAL_CONVERSION_PROGRESS_EVENT`, `isDecalConversionProgress`, `subscribeDecalConversionProgress`, `cancelDecalConversion`
- `app/src/lib/decalConversion.test.ts` - Vitest coverage for the progress guard, subscription lifecycle and cancel seam

## Decisions Made

- Progress ladder 0/10/20/35/50/65/80/100 is emitted by the service and forwarded by the Tauri command; cancel is checked before validation, after validation, between maps and before the originals move.
- Re-run skip requires folder equality plus all seven outputs present; otherwise the full conversion runs.
- Originals pre-flight deduplicates JSON + resolved map sources sorted by file name, skips files already inside `original_quixel_files`, fails closed on destination collision, and uses rename with copy+remove fallback for the move.
- The uniform-map sips fixture uses 320x200; the test asserts the retry guard fired (method-6 < 64 B) and that the stored bytes equal the method-1 encode rather than a floor clearance the encoder does not produce at this payload.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Uniform-map test asserted an unachievable 64-byte floor clearance**
- **Found during:** Task 3 (Determinism gate and Apple ImageIO oracle)
- **Issue:** The plan action text asked to assert the uniform-map fixture's encoded byte length is at least the 64-byte trivial-payload floor via the method-1 retry. Empirically (probe across sizes 320x200 up to 1080x1920, several colours/alphas), when the method-6 primary encode is below the floor, the method-1 retry for this minimal payload is also below it: at 320x200 uniform opaque, method-6 is 38 B and method-1 is 44 B. No size yields method-6 < 64 with method-1 >= 64 (once method-6 reaches 64 around 700x700, the retry is not triggered). `sips -g pixelWidth -g pixelHeight` exits 0 and reports 320x200 on the 44-byte retry stream, which is what the task acceptance criteria actually require.
- **Fix:** The test now asserts (a) a direct method-6 encode of the uniform RGBA is `< TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR` (guard exercised) and (b) the stored `_Diffuse.webp` bytes equal a direct method-1 encode under the same lossless profile (retry path served); the decode check and the seven-file sips dimension loop are unchanged.
- **Files modified:** app/src-tauri/src/services/decal_conversion.rs
- **Verification:** `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (34 passed), `cargo check` clean, sips loop reports exit 0 with pixelWidth 320 / pixelHeight 200 for the uniform Diffuse and expected dimensions for the other six outputs.
- **Committed in:** `6eacb718a` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** No scope creep; the retry logic is unchanged from the frame_codec.rs guard profile. Only the test's size assertion was corrected to a true invariant.

## Issues Encountered

- The prior executor was interrupted mid-Task 3 leaving task-3 tests uncommitted plus a temporary debug probe test (`probe_uniform_sizes`). Resumed by confirming tasks 1-2 commits and tests, diagnosing the failing uniform-map assertion, deleting the probe test, and committing task 3 atomically.
- The TDD RED classifier has no cargo-test adapter; RED evidence for task 1 is recorded as JUnit-XML adapted from the real cargo libtest output at `.gsd/tdd-evidence/65-02/task1-red.json` (`task1-red-cargo.txt` / `task1-red.xml`).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-03 picker can subscribe via `subscribeDecalConversionProgress` / `isDecalConversionProgress` and cancel via `cancelDecalConversion`; `convert_decal_pack` emits `decal-conversion-progress` keyed by jsonPath and honours cancellation at stage boundaries.
- All seven lossless WebP outputs and the complete `MceDecalSet` map records (absolute paths, per-row colorSpace, height colorSpace fallback) are ready for 65-04/65-05/65-07.
- Verify is green: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` (34 passed), `cargo check` clean, `vitest run src/lib/decalConversion.test.ts` (8 passed), `tsc --noEmit` clean. No blockers.

## TDD Gate Compliance

- **RED commit:** `1ef626744` (`test(65-02): add failing tests for full PBR map set and Height asset`) — new PBR/Height/staging tests added against the 65-01 two-map implementation; 13 of 22 decal tests failed on planned assertions (missing output maps, two-file listing, dimension-mismatch packs converting, missing re-run skip).
- **GREEN commit:** `73222a199` (`feat(65-02): implement full PBR map set and single Height asset`) — descends from the RED commit.
- **RED evidence:** command `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion`, exit code 101; target test `services::decal_conversion::tests::writes_specular_gloss_ao_and_normal_with_opacity_alpha`; record `.gsd/tdd-evidence/65-02/task1-red.json` (self-ignored; `reportFormat`: junit-xml adapted from real cargo libtest output; no cargo adapter exists in the classifier).
- **Semantic assessment:** every failing test executed and failed on a planned assertion for the new behavior (decode NotFound for missing maps, wrong 2-file output listing, dimension mismatch converting instead of erroring); no compile, import, syntax, fixture-setup or load faults (all 22 tests ran).
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-06 atomic staging + cleanup + pre-flight collision checks, T-65-07 async command + cancel checks at stage boundaries + bounded one-map-at-a-time buffers, T-65-08 total `isDecalConversionProgress` guard, T-65-09 folder-equality plus all-seven-existence skip condition, T-65-10 determinism/pixel/round-trip/sips tests and the 64-byte retry were all implemented as planned; no new dependencies (T-65-SC).

---

*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 5 created/modified files found on disk.
- All 4 task commits found in HEAD ancestry: `1ef626744`, `73222a199`, `12d14f13a`, `6eacb718a`.
