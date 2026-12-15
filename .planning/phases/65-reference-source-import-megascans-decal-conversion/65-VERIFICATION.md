---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-15T16:12:27Z
status: gaps_found
score: 47/49 must-haves verified
covered_files: [
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-01-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-01-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-02-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-02-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-03-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-03-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-04-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-04-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-05-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-05-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-06-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-06-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-07-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-07-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-08-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-08-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-09-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-09-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-10-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-10-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-11-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-11-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-12-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-12-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-13-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-13-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-14-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-14-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-REVIEW-DISPOSITION.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-REVIEW.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-SECURITY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-UI-REVIEW.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-VALIDATION.md",
  "app/src-tauri/src/commands/decal_conversion.rs",
  "app/src-tauri/src/commands/mod.rs",
  "app/src-tauri/src/commands/project.rs",
  "app/src-tauri/src/lib.rs",
  "app/src-tauri/src/models/project.rs",
  "app/src-tauri/src/services/decal_conversion.rs",
  "app/src-tauri/src/services/mod.rs",
  "app/src-tauri/src/services/project_io.rs",
  "app/src-tauri/tests/physic_paint_cache_publication.rs",
  "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
  "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
  "app/src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts",
  "app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts",
  "app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts",
  "app/src/components/physic-paint/physicsPaintStudio.css",
  "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts",
  "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx",
  "app/src/lib/decalConversion.test.ts",
  "app/src/lib/decalConversion.ts",
  "app/src/lib/mceDecalSets.test.ts",
  "app/src/lib/mceDecalSets.ts",
  "app/src/lib/mceFieldContract.test.ts",
  "app/src/lib/physicPaintBridge.test.ts",
  "app/src/lib/physicPaintBridge.ts",
  "app/src/stores/imageStore.ts",
  "app/src/stores/physicPaintStore.test.ts",
  "app/src/stores/physicPaintStore.ts",
  "app/src/stores/projectStore.test.ts",
  "app/src/stores/projectStore.ts",
  "app/src/types/physicPaint.test.ts",
  "app/src/types/physicPaint.ts",
  "app/src/types/project.ts",
]
covered_digest: "v4:sha256:d4817686edfea7f0b406f021dc7f7a13b376d56dcd5eeda41de3f2b318b2fe25"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 47/49
  gaps_closed:
    - "65-08 truth 1: A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved (complete_after_finalize_with cancel checks, move_originals_with restore, copy_file_with_cleanup, path+folder exclusivity)"
    - "65-08 prohibition: Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion (single-run exclusivity + backup restore; WR-13 caveat)"
    - "Review finding CR-06 (single-batch path): late cancel after a batch ends records nothing; batch registration and finally clear"
    - "Review finding CR-07: overlapping conversions of the same pack path or folder refused; Arc::ptr_eq finish_conversion"
    - "Review finding WR-06: move_file copy fallback removes the partial destination"
    - "Review finding WR-07: cancel honored through the originals move and before commit_staged"
    - "Review finding WR-08: 60 s progress-driven inactivity watchdog and guarded main-realm result emit"
    - "Review finding WR-09: dead catch removed from the clearDecalConversionCancels await"
    - "Review finding IN-04: commit_staged retries backup removal and returns leftovers; conversion logs them"
    - "Review finding IN-05: duplicate destination basenames rejected case-insensitively"
  gaps_remaining:
    - "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place (CR-08 dropped cancel after stale batch clear; WR-13 unnormalized folder key residual)"
    - "65-03 T03.4: Cancel during conversion ... after success the Diffuse tile is auto-selected (CR-08 cross-batch pending/clear, WR-10 cancel-during-registration, WR-11 failed-dispatch leak, WR-12 watchdog false timeout residual)"
    - "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure (CR-08; WR-13)"
    - "65-10 prohibition: Never leave a pending cancel registered after a batch ends (WR-11 failed-request registration leak; CR-08 no batch identity)"
    - "65-12 truth 1: A cancel request for a path that is neither active nor registered in the current batch records nothing ... (CR-08 no batch identity; WR-11 registration leak)"
    - "65-12 prohibition: Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended (CR-08; WR-11)"
  regressions:
    - "Review finding CR-08 (critical): Batch registration has no batch identity — an overlapping retry's batch is cleared or cancelled by the previous run"
    - "Review finding WR-10 (warning): Cancel during the batch-registration await closes the picker but the conversion still starts and runs uncancelled"
    - "Review finding WR-11 (warning): Batch registration and pending cancels leak when a decal request never reaches the main realm"
    - "Review finding WR-12 (warning): Progress watchdog can expire during a healthy long lossless encode and does not cancel the conversion it abandons"
    - "Review finding WR-13 (warning): Pack-folder exclusivity and existing-set lookup key on unnormalized path strings"
gaps:
  - truth: "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place; on success the pack JSON and its map files move into original_quixel_files inside the pack folder"
    status: failed
    reason: "WR-07 (cancel honored through the originals move and before commit_staged), CR-07 (path + folder exclusivity in begin_conversion; Arc::ptr_eq finish_conversion) and WR-06 (copy_file_with_cleanup) are fixed; the cancel boundary tests pass. Residual: CR-08 — batch registration has no batch identity: when a retried batch overlaps a settling previous run, the previous run's finally clear_decal_conversion_cancels removes the new batch's batch_paths registration, so a Cancel clicked before the new conversion's begin_conversion is silently dropped and the conversion writes outputs and moves originals anyway. WR-13 — pack_folder_key is an unnormalized raw string, so alternate spellings of the same folder (symlink, case, ..) can bypass folder exclusivity. IN-08/IN-09 informational."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "register_batch (27-31) inserts raw paths into one global batch_paths with no batch id; request_cancel (74-82) and clear_pending_cancels (84-89) key on raw paths; active_folders keyed by raw folder string (47-59)"
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "pack_folder_key (341-346) returns resolve_pack_folder(...).to_string_lossy() with no canonicalization or normalization"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "importDecals finally (2991-2993) clears the batch's paths unconditionally, including another overlapping batch's registration"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "cancel (215-224) fires cancelDecalImport fire-and-forget; a reopened retry registers the same paths while the old request is still settling"
    missing:
      - "Give every batch registration an identity and scope pending/batch_paths/clear/cancel to it, threading the id from the picker through the request payload into importDecals"
      - "Normalize or canonicalize the pack folder identity used for exclusivity and existing-set lookup"
  - truth: "65-03 T03.4: Cancel during conversion calls cancelDecalImport for the active paths, keeps the picker open at idle, unsubscribes, and ignores the cancelled outcome; after success the Diffuse tile is auto-selected and one Confirm sets the reference source"
    status: failed
    reason: "CR-06 (single-batch late cancel dropped), CR-07 (overlap refused), WR-07 (cancel through commit) and WR-08 (60 s progress watchdog + guarded result emit) are fixed; pending and clear are scoped to batch_paths; tests pass. Residual: CR-08 (critical) — no batch identity: an old batch's clear wipes the new batch's registration so a cancel during the new conversion's pre-begin window is dropped and the conversion runs uncancelled, and an old attempt's late fire-and-forget cancel processed after the new batch registers records a pending cancel that silently cancels the next import (CANCELLED_ERROR, ok:true, errors [], no auto-select); WR-10 — cancel during the beginDecalConversionBatch await takes the non-converting close branch (no attempt bump) while importImages continues after the await, starting the conversion on a closed picker and clobbering a reopened picker; WR-11 — requestImageImport's emitTo('main') at physicPaintBridge.ts:3221 is unguarded, so a failed dispatch leaks the picker's batch registration (and a later cancel's pending entry) because importDecals finally never runs; WR-12 — the 60 s inactivity watchdog can fire during a healthy long method-6 lossless encode (no progress events 10->20 or 80->100) and does not cancel the server work it abandons."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "No batch identity on batch_paths/pending/clear (27-31, 74-89); a late old cancel matches a new batch's registration"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "beginDecalConversionBatch await at 268 has no open/attempt re-check; cancel close branch (232-235) never bumps importAttemptRef; conversion still starts after a cancel during registration"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "emitTo('main') at 3221 unguarded; clearDecalConversionCancels Result ignored at 2992; watchdog arms 60_000 ms driven only by milestone progress and resolves without cancel_decal_conversion"
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "Progress milestones (0, 10, 20, 35/50/65/80, 100) leave no event during the 10->20 and 80->100 long lossless encodes"
    missing:
      - "Add batch identity to the registration/cancel/clear registry and thread it through the picker and request payload"
      - "After the registration await re-check open/attempt and release the batch on abort; bump importAttemptRef when the close branch cancels"
      - "Guard the request emitTo at 3221 and clear the registered batch when dispatch fails before the main realm runs"
      - "Emit progress within the long encode stages and cancel server-side work when the watchdog fires"
  - truth: "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    status: failed
    reason: "CR-07/WR-07/WR-06 are fixed (single-run cancel and rollback now restore outputs and originals and clean failed copies). Residual: CR-08 — a cancel dropped after an overlapping batch's stale clear lets the conversion write outputs and move originals after a cancel; WR-13 — alternate path spellings can bypass folder exclusivity and interleave finalize/rollback."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "No batch identity — stale clear wipes a live batch's registration so its cancel is dropped"
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "pack_folder_key unnormalized raw string (341-346)"
    missing:
      - "Batch-scoped registration/cancel/clear and normalized folder keys"
  - truth: "65-10 prohibition: Never leave a pending cancel registered after a batch ends"
    status: failed
    reason: "Normal-path CR-06 is fixed (request_cancel only records pending for a batch-registered inactive path; importDecals finally awaits clear; tests late_cancel_after_clear_cannot_recreate_a_pending_cancel and request_cancel_for_an_unregistered_path_records_no_pending pass). Residual: WR-11 — when requestImageImport never reaches the main realm (unguarded emitTo('main') at physicPaintBridge.ts:3221 rejects, or no main listener), the picker's beginDecalConversionBatch registration stays in batch_paths because importDecals finally never runs; a Cancel while the failed request is settling records a pending cancel that is never cleared and silently cancels the next import of that pack. CR-08 — with no batch identity a pending cancel from an ended batch can be recorded against, or a clear can wipe, another batch's registration."
    artifacts:
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "Batch registration happens before requestImageImport; cleanup only in importDecals finally (2991-2993), which never runs when emitTo('main') at 3221 rejects"
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "batch_paths/pending have no batch id; stale registration from the failed request lets request_cancel retain a pending cancel"
    missing:
      - "Guard the request emitTo and clear the Studio/picker-registered batch on dispatch failure or registration abort"
      - "Batch-id scope pending/batch_paths/clear"
  - truth: "65-12 truth 1: A cancel request for a path that is neither active nor registered in the current batch records nothing, and clear_decal_conversion_cancels removes each named path from both the pending set and the registered batch set without touching active flags, so a late cancel that lands after a batch ends cannot survive and silently cancel the next import of that pack"
    status: failed
    reason: "The literal registry rules hold in isolation and their unit tests pass (request_cancel_for_an_unregistered_path_records_no_pending, late_cancel_after_clear_cannot_recreate_a_pending_cancel, clear_pending_cancels_removes_only_named_paths_and_never_touches_active_flags_or_folders). But there is no batch identity: (1) CR-08 — an overlapping retry registers the same paths in the same global batch_paths while the previous run's finally clear still runs; the old clear removes the new batch's registration (so a cancel is dropped), and an old attempt's late fire-and-forget cancel processed after the new registration records a pending cancel that silently cancels the next import of that pack; (2) WR-11 — a request that never reaches the main realm never clears its picker-registered batch_paths, so a later cancel retains a pending cancel that survives and silently cancels the next import."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "27-31 single global batch_paths; 74-89 raw path keying with no batch generation or token"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "2991-2993 clear of shared paths; 3221 unguarded emitTo('main') leaves the registration uncleared"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "Fire-and-forget cancelDecalImport (219-224) and immediate retry after cancel (226-229)"
    missing:
      - "Give each registration a batch id; scope pending/batch_paths/clear/cancel to it and thread the id from the picker through the request payload into importDecals"
      - "Clear the batch registration on dispatch failure or registration abort"
  - truth: "65-12 prohibition: Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended"
    status: failed
    reason: "Same residuals as 65-12 truth 1: WR-11 leaves a failed request's batch_paths registered forever (importDecals finally never runs), so a cancel during that failed request retains a pending cancel for a batch that has ended and the next import silently cancels; CR-08 lets an ended batch's late cancel record a pending cancel against a new batch's registration."
    artifacts:
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "3221 unguarded emitTo('main'); registration cleanup only in importDecals finally"
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "No batch identity in batch_paths/pending (27-31, 74-89)"
    missing:
      - "Batch-scoped registry and dispatch-failure cleanup"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-15T16:12:27Z
**Status:** gaps_found
**Re-verification:** Yes — after gap closure (plans 65-11, 65-12, 65-13, 65-14)

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth. The 49-truth baseline is unchanged; the gap-closure plan contracts (65-08/09/10 verified in the previous round; 65-11/12/13/14 verified this round) are listed separately below.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2). CR-03 closed: no fixed decal deadline; decal requests arm the 60 000 ms progress watchdog (`physicPaintBridge.ts:3181-3214`); picker auto-selects the first decal id (`BackgroundAssetPickerView.tsx:317-319`); watchdog and picker tests pass. Caveat CR-08: a cross-batch late cancel can still silently skip the conversion and auto-select (tracked in T03.4) |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP with A=opacity luma, per-map color_space recorded verbatim, normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; Rust tests `writes_specular_gloss_ao_and_normal_with_opacity_alpha`, `uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name`, `decodes_jpeg_source_maps_verbatim`, `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map`. Linearise-on-use and 2c−1 normal decode are consumer-side contracts per D-08 (no baked transform; no consumer this phase by design) |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge passes existing decal_set for folder; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests (decode-failed / asset-not-found, verdict null). Note WR-04: Windows absolute paths rejected by `readAbsolutePath` (app is macOS-only per PROJECT.md) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet`; Rust tests |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | basecolor/opacity stage in `decal_conversion.rs`; `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts` + 8 passing tests; registered in `lib.rs` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path`; `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` |
| T01.5 | Malformed/incomplete pack fails closed with named error naming role or path, writes nothing | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME (pre-existing); `lib.rs` `generate_handler` registers the decal commands incl. `clear_decal_conversion_cancels` and `register_decal_conversion_batch` (:964-967); bridge/Studio tests |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests pass |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; bridge passes `existing` matched by folder_path |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `decal_conversion.rs` per-map stage; round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max abs deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5`; `build_height_rgba`; Rust tests |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows (height bump else displacement) |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100` |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✗ FAILED | WR-07/CR-07/WR-06 closed this round: `complete_after_finalize_with` re-checks cancel before originals move (`services/decal_conversion.rs:780`) and before `commit_staged` (`:801`), `move_originals_with` checks cancel before each move (`:718`) and after the loop (`:744`) restoring moved originals, `begin_conversion` refuses an active path or folder (`commands/decal_conversion.rs:42-51`) with `Arc::ptr_eq` `finish_conversion` (`:63-72`), `copy_file_with_cleanup` removes a failed copy's partial dst (`:612-628`); cancel boundary tests pass. Residual: CR-08 — a stale batch clear drops a cancel during a retried conversion's pre-begin window so outputs are written and originals moved after a cancel; WR-13 — unnormalized folder key (`pack_folder_key`, `:341-346`) lets alternate spellings bypass exclusivity. IN-08/IN-09 informational |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution in `resolve_pack_folder` |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; `progress_callback_sees_monotonic_ladder_ending_at_100`; `cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved`. Pending cancels are now batch-scoped (65-12); cross-batch residual CR-08 tracked in T03.4 |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; trivial-payload retry method=1; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` gallery selection handlers + passing r/h/c picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217` (container, track, accent fill, styled text); view wraps fill in `.physics-paint-background-picker-progress-track` keeping role=progressbar, aria-valuenow and percent width binding; active-path + monotonic filter unchanged; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for the active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✗ FAILED | CR-06 (single-batch pending scoped to batch_paths + finally clear), CR-07 (exclusivity), WR-07 (cancel through commit) and WR-08 (60 s progress watchdog + guarded result emit) closed; picker cancel flow (run holder, keep open, unsubscribe, cancelled suppression) unchanged and tests pass. Residual: CR-08 — no batch identity: an old batch's clear wipes the new registration so a cancel in the pre-begin window is dropped and the conversion runs uncancelled, and an old late cancel silently cancels the next import (CANCELLED_ERROR, ok:true, errors [], no auto-select); WR-10 — cancel during `await beginDecalConversionBatch` (picker `:268`) closes the picker (non-converting branch `:232-235`, no attempt bump) but the conversion still starts on the closed picker; WR-11 — unguarded `emitTo('main')` (`physicPaintBridge.ts:3221`) leaks the picker batch registration/pending cancel when the request never reaches main; WR-12 — watchdog can expire during a healthy long encode and does not cancel the server work |
| T03.5 | Total-failure decal import throws joined errors → status error, selects nothing; partial multi-pack result auto-selects first decal id, returns idle | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12280-12288 throws joined errors when decalRefs empty and errors non-empty; picker tests for the error and partial branch |
| T03.6 | Reference gallery lists one Diffuse tile per pack (thumbnail/name from manifest ref through assetUrl); JSON only reference dialog routed kind reference; source facts filename via imageStore.getById | ✓ VERIFIED | `buildGalleryEntries`; `resolveFilename` via getById; picker + Studio tests |
| T03.7 | Existing saved multi-ref photoReference sequences still render; setPhotoReferenceSource accepts sequence refs; hydrate enumerates every sourceFrameRefs | ✓ VERIFIED | `physicPaintStore.test.ts` sequence tests |
| T03.8 | Audio single-select and image multi-select behavior unchanged | ✓ VERIFIED | Picker tests (audio/image modes) |
| T04.1 | Launch loads manifest decal refs into imageStore after project images, same launchLibrary with decalRefs to both hydrations; reopened doc naming decal Diffuse registers content | ✓ VERIFIED | `usePhysicsPaintLaunchIntegration.ts` + tests (load order, buildLaunchLibrary) |
| T04.2 | resolveReferenceSourceAssetUrls order: imageStore project_path → fallback decalRef source_path → fallback image projectDir join; unknown ref [] | ✓ VERIFIED | `physicPaintStore.ts` + tests (order, missing decal, fallback, reopen) |
| T04.3 | Missing decal absolute Diffuse file → missing decode-failed verdict null no throw; absent ref → asset-not-found verdict null | ✓ VERIFIED | `physicPaintStore.test.ts` missing-state tests; both reasons exist |
| T04.4 | Fail-closed decal_sets reader rejects non-array, non-record, malformed maps, non-string paths/color_space, relative paths, non-positive/non-integer dims, empty id/name, unknown keys at every level | ✓ VERIFIED | `app/src/lib/mceDecalSets.ts` + 32 passing tests |
| T04.5 | Save/reopen keeps decal_sets absolute paths byte-equal with no projectRoot join; updateProjectPaths leaves decal paths untouched; no image bytes | ✓ VERIFIED | `projectStore.test.ts` decal emit/hydrate/round-trip/no-remap tests; `project_io.rs` round-trip tests |
| T04.6 | Rust serde deserializes absent decal_sets as empty vec, omits key when empty, round-trips absolute paths byte-equal | ✓ VERIFIED | `models/project.rs` (`default`, `skip_serializing_if`); `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip` passes |
| T05.1 | Both result guards accept optional decalRefs validated by total isMceLibraryImageRef (exact keys, non-empty strings, positive int dims); reject unknown/malformed ref before store | ✓ VERIFIED | `types/physicPaint.ts` + tests |
| T05.2 | Bridge library branch returns decalRefs; import decal branch mirrors audio (missing port/thrown/null → ok false named error; success ok true images [] errors verbatim decalRefs) | ✓ VERIFIED | `physicPaintBridge.ts` + `physicPaintBridge.test.ts` tests |
| T05.3 | importDecals rejects non-.json named error, resolves pack folder (parent or grandparent original_quixel_files), passes existing decal_set for folder, adds converted set to imageStore, returns refs | ✓ VERIFIED | `physicPaintBridge.ts:2961-2993` + tests (WR-03 caveat: folder-only identity; WR-13 caveat: unnormalized lookup key) |
| T05.4 | imageStore decalSets/libraryDecalRefs signals; idempotent addDecalSet; toMceLibraryDecalRefs; validating loadFromLibraryDecalRefs; getById decal branch synthetic ImportedImage project_path=source_path; reset clears both | ✓ VERIFIED | `imageStore.ts` + tests |
| T05.5 | requestImageImport forwards kind image \| audio \| decal (default image) | ✓ VERIFIED | `physicPaintBridge.ts:3183,3221` (`kind: kind ?? 'image'`) + tests |
| T06.1 | hydrateReferenceSourceImagesFromLibrary resolves fallback decalRef via assetUrl(source_path) after getById before fallback join; getById synthetic resolves source_path as project_path | ✓ VERIFIED | `physicPaintStore.ts` + tests |
| T06.2 | Picker lists images first then one Diffuse tile per decal ref (thumbnailUrl assetUrl(thumbnail_path), name original_filename); JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id after conversion | ✓ VERIFIED | Picker tests (tile list, routing, auto-select 317-319); CR-03 closed — no fixed decal timeout. Auto-select is still silently missed after a CR-08 cross-batch stale pending cancel (tracked in T03.4) |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading result.decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker hydrate fallback | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12266-12317` + tests |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result with refs loads them returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288` + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets(project.decal_sets ?? []); updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs`, `types/project.ts`; cargo tests compile and pass |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes; ALLOWED_ONE_LANGUAGE pinned size 1 |

**Score:** 47/49 truths verified (0 present, behavior-unverified); 2 failed (T02.5, T03.4)

### Gap-Closure Plan Contract (65-08, 65-09, 65-10)

Gap-closure plans from the previous round carry their own must-have truths and prohibitions. Verified again after the 65-11..65-14 changes.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| G08-1 | A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved | ✓ VERIFIED | `complete_after_finalize_with` re-checks cancel before the originals move (`services/decal_conversion.rs:780`) and after all moves before `commit_staged` (`:801`); `move_originals_with` checks before each move (`:718`) and after the loop (`:744`) and restores moved originals in reverse (`:719`, `:745`); `cleanup_staged` restores backups (`:581-591`); tests `cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved`, `cancel_before_first_move_leaves_every_original_in_place`, `cancel_mid_move_restores_already_moved_originals`, `cancel_after_last_move_before_commit_restores_all_outputs_and_originals` pass. Caveats WR-13 (unnormalized folder key edge), IN-08/IN-09 info |
| G08-2 | A successful re-conversion replaces all seven outputs with the new bytes and deletes every backup it made, leaving no backup or temp files in the pack folder | ✓ VERIFIED | `commit_staged` retries a failed backup removal once and returns leftovers (`:596-608`); `complete_after_finalize_with` logs each leftover backup (`:807-812`); tests `commit_staged_returns_backups_it_could_not_remove`, `complete_after_finalize_success_moves_originals_commits_and_reports_100` pass (IN-04 closed) |
| G08-3 | The originals preflight rejects a duplicate destination basename among the sources to move before any staging write or move, with a named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` folds the destination name case-insensitively (`:679-683`) and errors `decal pack: duplicate original basename {name}`; runs before staging; test `preflight_originals_move_rejects_case_insensitive_duplicate_basenames` passes. Caveat IN-07 (over-rejects on case-sensitive FS; Unicode normalization gap) |
| G08-4 | An existing file inside original_quixel_files still fails closed with the existing named collision error, and a source already inside original_quixel_files stays in place | ✓ VERIFIED | Preflight checks `destination.exists()` (`:673-678`) with the existing `original_quixel_files already contains` error and skips `source.parent() == Some(originals_dir)` (`:666-668`); test `preflight_originals_move_skips_inside_sources_and_preserves_order`, `preflight_originals_move_rejects_existing_destination` pass |
| G08-5 | move_file refuses to overwrite an existing destination with a named error, and the move rollback restores every already-moved original without ever deleting a pre-existing file | ✓ VERIFIED | `move_file` refuses existing dst (`:632-638`); `copy_file_with_cleanup` removes a failed copy's partial dst (`:612-628`) and move_file removes dst if removing src fails (`:643-648`); `move_originals_with` restores moved pairs in reverse; tests `move_file_refuses_to_overwrite_existing_destination`, `copy_file_with_cleanup_removes_partial_destination_on_copy_error`, `move_originals_failure_restores_already_moved_sources` pass (WR-06 closed) |
| G09-1 | A Studio re-render between the start of a reference decal conversion and Cancel leaves the active run reachable: cancel flags the run, unsubscribes, calls cancelDecalImport for the converted json paths, clears the selection, sets importing false, sets status idle and keeps the picker open | ✓ VERIFIED | `activeConversionRef` useRef holder; cancel (`BackgroundAssetPickerView.tsx:201-235`); c11 re-render cancel test passes |
| G09-2 | A cancelled conversion never refreshes the library or decal listing, never auto-selects a Diffuse tile and never shows an error status, including when cancel lands during the post-conversion refresh window or when the conversion resolves or rejects late | ✓ VERIFIED | `if (run.cancelled) return` after awaits (`:296-315`), cancelled checks around refresh, error status suppressed when cancelled; c12/c13 tests pass |
| G09-3 | Cancel during conversion clears the importing flag immediately; starting a new import sets importing true again and the stale earlier import resolving later never clears the new import's importing flag | ✓ VERIFIED | `importAttemptRef` token; outer finally clears importing only when the attempt token matches (`:344-346`); tests pass |
| G09-4 | Cancel during the post-conversion refresh window does not re-issue cancelDecalImport, because the convert call already settled and a re-issued cancel would leave a stale pre-cancel in the Rust pending registry | ✓ VERIFIED | `run.conversionInFlight` set false in the finally after the convert settles (`:302`); cancel calls `cancelDecalImport` only when it is true (`:215`); tests pass. Caveat CR-08: an in-flight cancel from an old attempt can still land against a new batch registration (batch identity missing) |
| G09-5 | The inline conversion progressbar has a visible track, accent fill and styled text defined in physicsPaintStudio.css, and the view wraps the fill in the track element while keeping role=progressbar, aria-valuenow and the percent width binding | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; track wrapper and ARIA kept; tests pass |
| G10-1 | A cancelled conversion outcome breaks the bridge importDecals loop: queued packs are not converted, the cancellation is not recorded as a per-file error, refs already converted are kept, and clearDecalConversionCancels is awaited for every requested path in finally, including on throw | ✓ VERIFIED | `physicPaintBridge.ts:2979` breaks before `errors.push`; `:2992` awaits clear in finally with no dead catch; bridge tests `IMPORT DECALS PORT: a cancelled first outcome breaks the loop with no errors and clears every requested path`, `IMPORT DECALS PORT: a thrown conversion returns null and still clears the batch` pass (WR-09 closed; WR-11: clear Result ignored) |
| G10-2 | cancel_decal_conversion flags an active conversion and records a pending cancel for a path not yet registered; convert_decal_pack consumes a pending cancel once and returns the named cancelled error before any conversion work; clear_decal_conversion_cancels removes only the named pending entries and never clears an active flag | ✓ VERIFIED | `commands/decal_conversion.rs:33-89`: `request_cancel` flags active (`:75-76`) or inserts pending only for a batch-registered inactive path (`:77-78`); `begin_conversion` consumes pending once (`:38-40`) and returns `Ok(None)` -> `CANCELLED_ERROR` (`:115`); `clear_pending_cancels` removes pending + batch_paths only (`:84-89`); registry tests pass. Caveats CR-08 (no batch identity across overlapping batches), WR-11 (stale registration on failed dispatch) |
| G10-3 | requestImageImport arms its 15 s timeout only for non-decal imports; a decal request resolves through its result event with no fixed deadline so a long conversion still returns and auto-selects the Diffuse tile | ✓ VERIFIED | `physicPaintBridge.ts:3216` arms 15 000 ms only in the non-decal branch; decal branch arms the 60 000 ms progress watchdog (`:3200-3214`); timeout tests pass (WR-12 caveat: false timeout risk) |
| G10-4 | The cancelled error literal 'decal conversion cancelled' is identical in TS and Rust, pinned by a cross-language test that reads the Rust source, and the bridge compares the outcome error to the TS constant | ✓ VERIFIED | `services/decal_conversion.rs:817` and `decalConversion.ts` constant; cross-language pin test in `decalConversion.test.ts` and `cancelled_error_constant_equals_the_shared_literal`; bridge compares `DECAL_CONVERSION_CANCELLED_ERROR` at `:2979`; tests pass |

**Gap-closure truths (65-08..65-10):** 14/14 verified (previously 13/14; G08-1 closed).

### Gap-Closure Plan Contract (65-11, 65-12, 65-13, 65-14)

New gap-closure plans from this round — verified against the code and tests.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 65-11.1 | A cancel arriving after the finalize loop restores every pre-existing output byte-for-byte, removes this run's new outputs and leaves no temp or backup files, and no original moves into original_quixel_files | ✓ VERIFIED | `complete_after_finalize_with` (:780-783) runs `cleanup_staged` and returns `CANCELLED_ERROR`; `cleanup_staged` (:581-591) removes renamed/temp files and restores backups; test `cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved` asserts sentinel outputs byte-equal, empty `original_quixel_files`, no leftovers, no 100 |
| 65-11.2 | A cancel arriving during the originals move restores every already-moved original and rolls back every finalized output; a cancel arriving after all originals moved but before commit_staged restores the originals and the outputs; commit_staged is the durable commit point after which cancel is no longer accepted and progress 100 is reported | ✓ VERIFIED | `move_originals_with` checks cancel before each move (:718) and after the loop (:744), restoring moved pairs; `complete_after_finalize_with` calls `cleanup_staged` on move failure (:796) and rollback+cleanup on the post-move cancel (:801-805); commit (:806) then progress 100 (:813); tests `cancel_before_first_move_leaves_every_original_in_place`, `cancel_mid_move_restores_already_moved_originals`, `cancel_after_last_move_before_commit_restores_all_outputs_and_originals`, `complete_after_finalize_success_moves_originals_commits_and_reports_100` pass |
| 65-11.3 | A failed copy fallback in move_file removes the partial destination it created so original_quixel_files never keeps a partial copy | ✓ VERIFIED | `copy_file_with_cleanup` (:612-628) removes dst on copy error and returns the named failed-to-copy error; `move_file` uses it for the fallback (:642) and removes dst if removing src fails (:643-648); test `copy_file_with_cleanup_removes_partial_destination_on_copy_error` passes |
| 65-11.4 | commit_staged retries a failed backup removal once and returns the backup paths it could not remove; the conversion logs each leftover backup without failing | ✓ VERIFIED | `commit_staged` (:596-608) retries once and collects leftovers; `complete_after_finalize_with` logs each leftover via `eprintln!` (:807-812) and still succeeds; test `commit_staged_returns_backups_it_could_not_remove` passes |
| 65-11.5 | preflight_originals_move rejects duplicate destination basenames case-insensitively before any staging write or move with the named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` folds with `to_lowercase` (:679-683) and errors `decal pack: duplicate original basename {name}`; runs before staging (:1093); test `preflight_originals_move_rejects_case_insensitive_duplicate_basenames` passes. Caveat IN-07 |
| 65-12.1 | A cancel request for a path that is neither active nor registered in the current batch records nothing, and clear_decal_conversion_cancels removes each named path from both the pending set and the registered batch set without touching active flags, so a late cancel that lands after a batch ends cannot survive and silently cancel the next import of that pack | ✗ FAILED | Rules hold in isolation (tests `request_cancel_for_an_unregistered_path_records_no_pending`, `late_cancel_after_clear_cannot_recreate_a_pending_cancel`, `clear_pending_cancels_removes_only_named_paths_and_never_touches_active_flags_or_folders` pass), but CR-08: one global `batch_paths` has no batch identity — an overlapping retry's registration is wiped by the previous run's finally clear (a live cancel is dropped) and an old late cancel records a pending against the new batch (silently cancels the next import); WR-11: a request that never reaches main leaves its registration in `batch_paths`, so a later cancel retains a pending cancel that survives and silently cancels the next import |
| 65-12.2 | register_decal_conversion_batch registers the requested paths for the batch; the bridge awaits registerDecalConversionBatch before the first convertDecalPack, fails closed on a non-ok registration, and awaits clearDecalConversionCancels in finally without the dead catch | ✓ VERIFIED | Command registered in `lib.rs:967`; `registerDecalConversionBatch` in `decalConversion.ts`; bridge awaits registration at `:2965-2969` (non-ok pushes error and returns before the loop), awaits clear in finally at `:2992` with no catch; tests `IMPORT DECALS PORT: registers the batch once with the same paths before the first conversion`, `... a failed batch registration fails closed ...`, `... awaits the finally clear before importDecals resolves`, `decalConversion.test.ts:235` pass. Caveats CR-08 (no batch identity), WR-11 (no cleanup on failed dispatch) |
| 65-12.3 | Overlapping conversions of the same pack are refused: begin_conversion returns a named error when the same JSON path is already active or when another active conversion owns the same pack folder, so at most one run owns the output and backup names; finish_conversion removes the active entry only when the flag pointer matches the flag its run began with, so a finished run never removes another run's flag | ✓ VERIFIED | `begin_conversion` (:33-61) errors `conversion already running for {json_path}` (:42-46) and `conversion already running in {folder_key}` (:47-51); `finish_conversion` (:63-72) removes only on `Arc::ptr_eq`; tests `begin_conversion_refuses_an_already_active_path_with_a_named_error`, `begin_conversion_refuses_a_second_path_in_an_active_folder_until_the_first_finishes`, `finish_conversion_only_removes_the_owning_flag_and_its_folder_entry` pass. Caveat WR-13: `pack_folder_key` is unnormalized, so alternate path spellings of one folder can bypass folder exclusivity |
| 65-12.4 | The cancelled error literal stays decal conversion cancelled and the existing cancel and clear commands keep their argument and result shapes | ✓ VERIFIED | `CANCELLED_ERROR = "decal conversion cancelled"` (`services/decal_conversion.rs:817`), TS constant matches; `cancel_decal_conversion(json_path: String) -> Result<(), String>` (:159) and `clear_decal_conversion_cancels(paths: Vec<String>) -> Result<(), String>` (:170); test `cancelled_error_constant_equals_the_shared_literal` and cross-language pin pass |
| 65-13.1 | A decal import request has a progress-driven inactivity watchdog: it arms a 60 000 ms timer at start, every progress event validated by isDecalConversionProgress whose jsonPath is one of the requested paths clears and re-arms it, and when it fires the request resolves the failed result with the error Decal conversion timed out, so a lost result event cannot leave the picker stuck in converting | ✓ VERIFIED | `DECAL_IMPORT_PROGRESS_WATCHDOG_MS = 60_000` (:3181); `armWatchdog` (:3202-3208) started at :3214; listener validates `isDecalConversionProgress` and `requestedPaths.has` before re-arming (:3209-3213); timeout resolves `failedImageImportResult(operationId, 'Decal conversion timed out')`; test `REQUEST IMPORT TIMEOUT: decal arms a 60 000 ms progress watchdog ...` passes. Caveat WR-12 (a healthy long method-6 encode can exceed 60 s without a progress event; timeout does not cancel the server work) |
| 65-13.2 | Non-decal requests keep their fixed 15 000 ms timeout and message Image import request timed out; a decal watchdog does not reset on an invalid progress payload or on a progress event for a path outside the request; the timer, the progress listener and the result listener are all released in finally | ✓ VERIFIED | Non-decal branch `:3216` sets 15_000 ms and `'Image import request timed out'`; guards at `:3210-3211`; finally clears timeout, watchdog, `progressUnlisten`, `unlisten` (:3223-3228); tests `REQUEST IMPORT TIMEOUT: decal arms ... image keeps 15 000 ms` pass |
| 65-13.3 | The main-realm result emitter wraps the Tauri emitTo in try/catch so a rejected emit never throws out of the request handler, and the window CustomEvent fallback still dispatches | ✓ VERIFIED | `installPhysicPaintImageImportListener` wraps `emitTo` in try/catch (:3237-3241) then dispatches the window CustomEvent/postMessage fallbacks; test `IMAGE IMPORT LISTENER: a rejected main-realm emitTo is caught, logged and the window CustomEvent fallback still dispatches` passes. Caveat WR-11: the child→main request `emitTo` at :3221 is still unguarded |
| 65-14.1 | In the picker reference branch with json paths, after the importDecalPacks availability check and before creating the conversion run, setting status converting, subscribing to progress or calling importDecalPacks, the controller awaits ports.beginDecalConversionBatch with the json paths; a rejected registration falls into the existing outer catch and shows the error status | ✓ VERIFIED | `BackgroundAssetPickerView.tsx:259-268` awaits `ports.beginDecalConversionBatch?.(jsonPaths)` after the availability check and before the run (`:273`), converting status (`:282`), subscription (`:283`) and `importDecalPacks` (`:294`); outer catch sets error unless cancelled (`:333-336`); tests (c14), (c15) pass |
| 65-14.2 | While the registration promise is pending the picker status is not converting, converting is false and importDecalPacks has not been called; after it resolves the converting status appears and importDecalPacks receives the json paths; existing conversion tests without the port keep passing because the port is optional | ✓ VERIFIED | Optional port `beginDecalConversionBatch?:` (`:96`); pending-state and post-resolve assertions in (c14); 530 picker+Studio tests pass (751 across the four phase files); c15 covers rejection |
| 65-14.3 | PhysicsPaintStudio imports registerDecalConversionBatch from decalConversion and passes beginDecalConversionBatch in the referencePicker ports, awaiting registerDecalConversionBatch and throwing the result error when not ok | ✓ VERIFIED | `PhysicsPaintStudio.tsx:238` import and `:12292-12295` port `beginDecalConversionBatch` awaiting `registerDecalConversionBatch(paths)` and throwing `new Error(result.error)`; Studio test `wires beginDecalConversionBatch to registerDecalConversionBatch and throws a non-ok registration` passes |

**Gap-closure truths (65-11..65-14):** 14/15 verified; 1 failed (65-12.1).

### Deferred Items

None. Phases 66-68 (reference placement/stamp, projection commit integrity, decal relief/paper grain) do not cover decal conversion batch identity, registration/cancel races, registration leak on failed dispatch, the progress watchdog, or folder-key normalization. Per D-08, linearisation-on-use and the normal 2c−1 decode are consumer-side contracts for later projection/relief phases; no Phase 65 truth claimed their application, so nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304): every Step 7 blocker sits in a file git-modified after the prior `verified:` timestamp (2026-12-15T14:04:57Z) — `app/src-tauri/src/commands/decal_conversion.rs`, `app/src-tauri/src/lib.rs`, `app/src-tauri/src/services/decal_conversion.rs`, `app/src/components/physic-paint/PhysicsPaintStudio.tsx`, `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts`, `app/src/lib/decalConversion.ts`, `app/src/lib/decalConversion.test.ts`, `app/src/lib/physicPaintBridge.ts`, `app/src/lib/physicPaintBridge.test.ts` — and several (T02.5, T03.4, the two prohibitions) are carried-forward gaps. So each stays blocking and none is downgraded to advisory. No carried-forward debt marker exists.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (residual caveats) | Substantive; wired from commands; cancel-honoring `complete_after_finalize_with` and `move_originals_with`, `copy_file_with_cleanup`, `commit_staged` leftover return + logging, case-folded preflight; residual WR-13 unnormalized `pack_folder_key` (:341-346), IN-06 stale `#[allow(dead_code)]` (:771), IN-07/IN-08/IN-09 informational |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry (active flags, pending set, batch_paths, active_folders) | ✓ VERIFIED (residual defects) | 4 commands registered in `lib.rs:964-967`; `begin_conversion` path+folder exclusivity and `Arc::ptr_eq` `finish_conversion`; residual CR-08 (no batch identity in `batch_paths`/`pending`/`clear`, :27-31, :74-89), WR-11 (stale registration), IN-10 (panic leaks registry entries) |
| `app/src-tauri/src/lib.rs` | Command registration | ✓ VERIFIED | Registers `convert_decal_pack`, `cancel_decal_conversion`, `clear_decal_conversion_cancels`, `register_decal_conversion_batch` (:964-967) |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | `default` + `skip_serializing_if` |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, `lib.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src/types/project.ts`, `app/src/types/physicPaint.ts` | Wire types and guards | ✓ VERIFIED | Mce* types, isMceLibraryImageRef, decalRefs guards |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | safeInvoke + progress subscribe + cancel + clear + `registerDecalConversionBatch`; cancelled literal; tests pass |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/registration/watchdog | ✓ VERIFIED (residual defects) | `importDecals` awaits registration before loop, fails closed, breaks on cancelled, awaits clear in finally; decal 60 s progress watchdog; guarded main-realm result emit; residual WR-11 (unguarded `emitTo('main')` :3221, clear Result ignored :2992), WR-12 (watchdog false-timeout and no server cancel), WR-13 (naive folder lookup), WR-01/03/04 caveats |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four `.physics-paint-background-picker-progress*` rules |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Reference picker controller + progressbar + registration await | ✓ VERIFIED (residual defects) | Optional `beginDecalConversionBatch` awaited before run/converting/subscribe/importDecalPacks (:268); render-stable run holder, attempt token, refresh-window gate; residual WR-10 (post-await state not re-checked; close branch no attempt bump) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | `beginDecalConversionBatch` port (:12292-12295) throwing on non-ok; import line updated (:238); WR-01/WR-05 caveats |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | buildMceProject / hydrateFromMce |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 duplicate URL note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` | ✓ WIRED | Registered in `lib.rs`; tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `clear_decal_conversion_cancels` with plain paths array | ✓ WIRED | `decalConversion.ts` + bridge finally; tests pass (WR-11: Result ignored) |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `register_decal_conversion_batch` with copied paths array | ✓ WIRED | Registered in `lib.rs:967`; `decalConversion.test.ts:235`; bridge registration tests pass |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` + `pack_folder_key` | ✓ WIRED | Service call + shared literal pin; folder key passed to `begin_conversion` (WR-13 unnormalized) |
| `commands/decal_conversion.rs` | `lib.rs` | generate_handler all four decal commands | ✓ WIRED | Compiles; handler list updated (:964-967) |
| `lib/decalConversion.ts` | Rust service | subscribe `decal-conversion-progress`, `cancel_decal_conversion` | ✓ WIRED | Event payload validated; pending registry covered by tests (CR-08 cross-batch residual) |
| `cancel_decal_conversion` | queued/registered flags | Rust registry | ✓ WIRED | Pending set honors batch-registered paths (`batch_paths`); tests pass; CR-08 no batch identity, WR-11 stale registration |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | `importDecals` awaits registerDecalConversionBatch before loop, clear in finally | ✓ WIRED | `physicPaintBridge.ts:2965-2969, 2992`; IMPORT DECALS PORT tests pass; caveats CR-08, WR-11 |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | `requestImageImport` uses `DECAL_CONVERSION_PROGRESS_EVENT` + `isDecalConversionProgress` to drive the 60 s watchdog | ✓ WIRED | `:3200-3214`; REQUEST IMPORT TIMEOUT test passes; WR-12 caveat |
| `lib/physicPaintBridge.ts` | `components/physic-paint/PhysicsPaintStudio.tsx` | watchdog's `Decal conversion timed out` failed result thrown by `importDecalPacks` | ✓ WIRED | `PhysicsPaintStudio.tsx:12281-12283` throws on !ok / error; picker leaves converting with error status |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | `encode_lossless_webp` method 6 primary, method 1 retry; follows WebPLosslessCodec |
| `BackgroundAssetPickerView.tsx` | `PhysicsPaintStudio.tsx` | `beginDecalConversionBatch` port awaited before converting/subscribing/importDecalPacks | ✓ WIRED | `BackgroundAssetPickerView.tsx:268`; Studio port :12292-12295; tests (c14), (c15), Studio wiring test pass |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | `referencePicker.beginDecalConversionBatch` awaits `registerDecalConversionBatch`, throws on non-ok | ✓ WIRED | Studio test `wires beginDecalConversionBatch to registerDecalConversionBatch and throws a non-ok registration` passes |
| `BackgroundAssetPickerView.tsx` | `lib/decalConversion.ts` | subscribeConversionProgress / cancelDecalImport ports in Studio | ✓ WIRED | `useRef` run holder + `conversionInFlight` gate; tests pass |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | referencePicker ports | ✓ WIRED | Helpers wired; cancel port calls `cancelDecalConversion`; registration port wired |
| `BackgroundAssetPickerView.tsx` | `physicsPaintStudio.css` | progress classes styled by four rules | ✓ WIRED | CSS rules verified |
| `BackgroundAssetPickerView.tsx` | `lib/physicPaintBridge.ts` | importDecalPacks vs importFiles routing | ✓ WIRED | JSON → decal kind, image → importFiles |
| `PhysicsPaintStudio.tsx` | `stores/physicPaintStore.ts` | handleConfirmReferencePicker decalRefs fallback | ✓ WIRED | decalRefs passed |
| `usePhysicsPaintLaunchIntegration.ts` | `stores/imageStore.ts` | loadFromLibraryDecalRefs then both hydrations | ✓ WIRED | Load order tests pass |
| `stores/physicPaintStore.ts` | `stores/imageStore.ts` | resolveReferenceSourceAssetUrls getById + fallback decalRefs | ✓ WIRED | Duplicate URL push per IN-01 |
| `stores/projectStore.ts` | `stores/imageStore.ts` | buildMceProject / hydrateFromMce | ✓ WIRED | Tests pass |
| `services/project_io.rs` | `models/project.rs` | serde round-trip `decal_sets` | ✓ WIRED | Tests pass |
| `stores/imageStore.ts` | `lib/mceDecalSets.ts` | loadFromMceDecalSets → readMceDecalSets | ✓ WIRED | Fail closed |
| `types/project.ts` | `models/project.rs` | mirror + mceFieldContract pins | ✓ WIRED | Test passes |
| `types/physicPaint.ts` | `lib/physicPaintBridge.ts` | result shapes + decal port guards | ✓ WIRED | Tests pass |
| `lib/physicPaintBridge.ts` | `stores/imageStore.ts` | addDecalSet / toMceLibraryDecalRefs | ✓ WIRED | Tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Decal set result after conversion | `decal_set` from Rust service | File decode + WebP encode of pack maps | Yes | ✓ FLOWING |
| `imageStore.decalSets` / `libraryDecalRefs` | addDecalSet from bridge importDecals | Rust `MceDecalSet` | Yes | ✓ FLOWING |
| Picker reference gallery | `buildGalleryEntries(decalRefs)` | manifest/library decal refs via assetUrl | Yes | ✓ FLOWING |
| Batch registration | `beginDecalConversionBatch(jsonPaths)` → Rust `batch_paths` | Studio port → `register_decal_conversion_batch` | Yes | ✓ FLOWING (no batch identity CR-08; leak WR-11) |
| Manifest `decal_sets` | `imageStore.toMceDecalSets()` → `buildMceProject` | store decal states | Yes | ✓ FLOWING |
| Reopen hydration | `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 duplicate URL) | ✓ FLOWING |
| Picker progress percent | decal-conversion-progress events → `status.percent` → track/fill width | Rust emit + TS listener | Yes | ✓ FLOWING (watchdog driven by these events; WR-12 risk) |
| Cancel signal | `cancel()` → ports.cancelDecalImport → Rust flag/pending | UI event | Yes | ⚠️ FLOWING with defects (CR-08 cross-batch, WR-10 registration-await cancel, WR-11 leak) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Rust decal converter + rollback + cancel boundary + copy cleanup + preflight + registry + sips + determinism | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` | lib unittests 65 passed, 0 failed (207 filtered out, 53.11s); other targets 0 matched | ✓ PASS |
| Targeted vitest on phase test files (picker, Studio, bridge, decalConversion) | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | 4 files passed; 751 passed, 1 skipped (4.58s) | ✓ PASS |
| Type check | `pnpm --filter efx-motion-editor exec tsc --noEmit` | exit 0 | ✓ PASS |
| Decision coverage gate | `gsd_run query check.decision-coverage-verify .planning/phases/65-... 65-CONTEXT.md` | exit 0; 17/17 honored, not_honored [] | ✓ PASS |
| Debt-marker scan on phase-changed non-test files | `grep -nE 'TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER' ...` | zero phase markers; only pre-existing unrelated `AQUARELLE_PLACEHOLDER_MAX_BYTES` constant names in `PhysicsPaintStudio.tsx` (not phase-changed) | ✓ PASS |
| Deleted/disabled tests scan | `grep -nE 'unimplemented!\|todo!\|#\[ignore\]\|not yet implemented\|coming soon' ...` | zero matches | ✓ PASS |
| Dependency manifest change check | `git diff --name-only $(git log --until=2026-12-15T14:04:57Z -1 --format=%H)..HEAD -- '*package.json' '*pnpm-lock.yaml' '*Cargo.toml' '*Cargo.lock'` | empty | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06, 65-09, 65-10, 65-12, 65-13, 65-14 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select verified (CR-03 closed). T03.4 cancel-related truths remain failed (CR-08/WR-10/WR-11/WR-12) and are tracked in gaps |
| PROJ-02 | 65-01, 65-02, 65-03, 65-04, 65-05, 65-06, 65-07, 65-08, 65-09, 65-10, 65-11, 65-12, 65-13, 65-14 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified; residual cancel/registration defects (CR-08/WR-10/WR-11/WR-12/WR-13) are plan-truth/prohibition failures tracked in gaps, not core conversion failures |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-11 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter (65-01..65-14 included).

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate checks decision coverage, not behavioral correctness; the open code-review findings still fail specific truths and prohibitions.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal_conversion` filter 65 passed (incl. new originals-move cancellation, commit boundary, copy cleanup, backup leftovers, case-fold preflight, registry exclusivity/pending tests); vitest phase-targeted 4 files 751 passed (incl. c14/c15 picker registration, Studio registration port, IMPORT DECALS PORT registration/fail-closed/finally-clear, watchdog timeout, guarded result emit) |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (1) unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, sips dimensions, event payloads, selection state, error names, timer scheduling) |
| Flaky | None observed in the targeted run |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor |
| Coverage gap | No test exercises cross-batch batch identity (CR-08), cancel during the registration await (WR-10), failed request-dispatch registration leak (WR-11), watchdog expiry during a healthy long encode (WR-12), or alternate-spelling folder keys (WR-13) |
| Verdict | PASS (with noted coverage gap) |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce | ✓ VERIFIED | Outputs written in pack folder; manifest absolute paths only |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave partial output, moved original or manifest record after cancel/failure | ✗ VIOLATED | CR-07/WR-07/WR-06 fixed; residual CR-08: a stale batch clear drops a cancel so the conversion writes outputs and moves originals after a cancel; WR-13: alternate path spellings can bypass folder exclusivity |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | Duplicate basenames rejected at preflight, move_file refuses existing dst, rollback restores without deleting; copy cleanup removes failed partial dst |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✓ VERIFIED | `run.cancelled` set on the run and checked after every await; c12/c13 tests pass |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✓ VERIFIED | Cancel clears importing immediately, sets status idle, keeps picker open, unsubscribes; bridge loop break + pending registry; tests pass. WR-10 cancels during the registration await and closes the picker before converting starts (tracked separately under T03.4) |
| 65-03 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-04 | Never copy decal media into .mce or encode image bytes in manifest/script | ✓ VERIFIED | Manifest path-only; tests |
| 65-04 | Never rewrite/relativize/join projectRoot onto decal paths | ✓ VERIFIED | save/reopen/updateProjectPaths tests |
| 65-04 | Never silently drop/default malformed decal_sets entry; fail closed | ✓ VERIFIED | `readMceDecalSets` + 32 tests |
| 65-04 | Never fabricate fallback path when decal source missing; show missing state | ✓ VERIFIED | missing-state tests |
| 65-04 | Never let renderer read filesystem directly | ✓ VERIFIED | assetUrl only |
| 65-04 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-05 | Never accept decal ref with unknown key/missing field | ✓ VERIFIED | isMceLibraryImageRef exact keys; tests |
| 65-05 | Never let non-.json path enter convertDecalPack | ✓ VERIFIED | importDecals rejects non-.json |
| 65-05 | Never copy decal media into project store/.mce | ✓ VERIFIED | Store holds paths only |
| 65-05 | Never clear existing image/audio branches | ✓ VERIFIED | Existing branch tests pass |
| 65-05 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-06 | Never list companion maps as tiles or build thumb from projectDir join | ✓ VERIFIED | Picker tile tests |
| 65-06 | Never send JSON to importFiles or non-JSON to importDecalPacks | ✓ VERIFIED | Routing tests |
| 65-06 | Never relativize/join projectRoot onto decal absolute paths | ✓ VERIFIED | projectStore tests |
| 65-06 | Never let updateProjectPaths rewrite decal paths | ✓ VERIFIED | tests |
| 65-06 | Never accept malformed decal_sets entry; fail closed | ✓ VERIFIED | loadFromMceDecalSets validates first |
| 65-06 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-07 | Never add decal_sets to ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | Contract test passes |
| 65-07 | Never default/drop malformed decal_sets entry in reader | ✓ VERIFIED | Reader tests |
| 65-07 | Never rewrite/relativize decal paths in serde | ✓ VERIFIED | Round-trip tests |
| 65-07 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-08 | Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion | ✓ VERIFIED | Single-run exclusivity (`begin_conversion` path+folder) and backup-aware rollback; cancel boundary tests assert sentinel outputs restored byte-for-byte and originals restored; caveat WR-13 unnormalized folder key |
| 65-08 | Never overwrite an existing file inside original_quixel_files | ✓ VERIFIED | `preflight_originals_move` fails closed on existing destination; `move_file` refuses existing dst; tests pass |
| 65-08 | Never write any staging temp or renamed output when the originals preflight fails | ✓ VERIFIED | Preflight runs before any staging; test passes |
| 65-08 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-09 | Never let a render body re-execution reset the active conversion run handle to null | ✓ VERIFIED | `useRef` holder survives re-renders; c11 test passes |
| 65-09 | Never let a cancelled conversion refresh the library, assign listings, select a tile or show an error status | ✓ VERIFIED | `run.cancelled` checks after awaits; tests pass |
| 65-09 | Never leave importing true after cancel during conversion | ✓ VERIFIED | cancel sets `importing.value = false`; outer finally token-gated; tests pass |
| 65-09 | Never re-issue cancelDecalImport after the convert call has settled | ✓ VERIFIED | `conversionInFlight` false after settle gates re-issue; tests pass |
| 65-09 | Never change the role=progressbar ARIA attributes or the percent width binding | ✓ VERIFIED | role, aria-valuemin/max/now and percent width preserved; tests pass |
| 65-09 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-10 | Never record a cancelled pack as a per-file error or continue to the next queued path | ✓ VERIFIED | Bridge breaks on cancelled error before `errors.push`; tests pass |
| 65-10 | Never leave a pending cancel registered after a batch ends | ✗ VIOLATED | Normal-path CR-06 fixed; residual WR-11: a failed request dispatch leaves the picker-registered `batch_paths` entry and a later cancel retains a pending cancel that survives the batch and silently cancels the next import; CR-08: no batch identity lets an ended batch's cancel land against a new batch |
| 65-10 | Never arm a fixed timeout for a decal import request | ✓ VERIFIED | No fixed decal deadline; bounded by the 60 s progress watchdog (65-13) |
| 65-10 | Never let clear_decal_conversion_cancels clear an active cancel flag | ✓ VERIFIED | `clear_pending_cancels` only removes `pending` and `batch_paths`; registry tests pass. Caveat CR-08: a stale clear can remove another batch's registration |
| 65-10 | Never consume a pending cancel more than once | ✓ VERIFIED | `pending.remove(json_path)`; registry tests pass |
| 65-10 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-11 | Never let a cancel after the finalize checkpoint leave originals moved, backups deleted or pre-existing outputs overwritten | ✓ VERIFIED | `complete_after_finalize_with` cancel checks + rollback; `cancel_after_finalize...`, `cancel_after_last_move_before_commit...` tests pass; caveat WR-13 |
| 65-11 | Never leave a partial destination in original_quixel_files when fs::copy fails | ✓ VERIFIED | `copy_file_with_cleanup` removes dst; `copy_file_with_cleanup_removes_partial_destination_on_copy_error` passes |
| 65-11 | Never treat a cancel accepted after commit_staged as a rollback | ✓ VERIFIED | No cancel check after `commit_staged`; progress 100 reported; success test passes |
| 65-11 | Never remove or overwrite a pre-existing output during rollback | ✓ VERIFIED | `cleanup_staged` restores backups; sentinel byte-for-byte assertions pass; caveat WR-13 |
| 65-11 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-12 | Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended | ✗ VIOLATED | WR-11: stale registration from a failed dispatch lets a later cancel retain a pending cancel for a batch that ended; CR-08: no batch identity lets an old cancel record a pending against a new batch |
| 65-12 | Never let two conversions of the same pack path or pack folder run at the same time | ✓ VERIFIED | `begin_conversion` refuses active path/folder; tests pass; caveat WR-13 unnormalized folder key |
| 65-12 | Never let a finished conversion remove another run's active flag | ✓ VERIFIED | `finish_conversion` `Arc::ptr_eq`; test passes |
| 65-12 | Never let clear_decal_conversion_cancels clear an active flag or an active folder entry | ✓ VERIFIED | `clear_pending_cancels` touches only `pending` and `batch_paths`; test passes (CR-08: can remove another batch's registration) |
| 65-12 | Never swallow a clearDecalConversionCancels rejection with a dead catch | ✓ VERIFIED | `await clearDecalConversionCancels(paths)` in finally without catch; WR-09 closed; note WR-11: a resolved non-ok Result is ignored |
| 65-12 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-13 | Never let a decal import request wait without a bounded inactivity watchdog | ✓ VERIFIED | 60 000 ms watchdog armed and re-armed on validated requested-path progress; test passes; caveat WR-12 false timeout on long encode |
| 65-13 | Never reset the decal watchdog on an invalid progress payload or a path outside the requested paths | ✓ VERIFIED | Guards at `physicPaintBridge.ts:3210-3211`; test passes |
| 65-13 | Never change the image request 15 000 ms timeout or its error message | ✓ VERIFIED | Non-decal branch `:3216`; test passes |
| 65-13 | Never let a rejected emitTo reject the request handler or skip the window fallback event | ✓ VERIFIED | Main-realm result emitter try/catch `:3237-3241`, fallback dispatches; test passes. Caveat WR-11: the child→main request `emitTo` at `:3221` is still unguarded |
| 65-13 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-14 | Never set converting status or call importDecalPacks before beginDecalConversionBatch resolves | ✓ VERIFIED | Await `:268` precedes converting `:282` and importDecalPacks `:294`; (c14) passes |
| 65-14 | Never call beginDecalConversionBatch without the json paths only | ✓ VERIFIED | Passes `jsonPaths` (`:255`, `:268`); (c14) verifies json paths only |
| 65-14 | Never ignore a non-ok registerDecalConversionBatch result in the Studio port | ✓ VERIFIED | Throws `new Error(result.error)` at `PhysicsPaintStudio.tsx:12293-12294`; Studio wiring test passes |
| 65-14 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `commands/decal_conversion.rs` + `lib/physicPaintBridge.ts` + `BackgroundAssetPickerView.tsx` | 27-31, 38-41, 74-89; 2965-2969, 2991-2993; 219-229 | CR-08 batch registration has no batch identity — an overlapping retry's batch is cleared or cancelled by the previous run (review disposition open) | 🛑 Blocker | 65-12 truth 1, pending-cancel prohibition, T02.5/T03.4; silent no-op import or uncancelled conversion |
| `commands/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 27-31, 74-89; 2965-2969, 3221 | WR-11 batch registration and pending cancels leak when a decal request never reaches the main realm (review disposition open) | 🛑 Blocker | 65-10/65-12 pending-cancel prohibitions; next import silently cancelled |
| `BackgroundAssetPickerView.tsx` | 232-235, 268, 273-304, 313-320 | WR-10 cancel during the batch-registration await closes the picker but the conversion still starts and runs uncancelled (review disposition open) | ⚠️ Warning (regression; contributes to T03.4) | Conversion runs on a closed picker; reopened picker clobbered |
| `lib/physicPaintBridge.ts` + `services/decal_conversion.rs` | 3181-3214; 362-370, 1015, 1095-1208 | WR-12 progress watchdog can expire during a healthy long lossless encode and does not cancel the conversion it abandons (review disposition open) | ⚠️ Warning | False timeout error while outputs are written and originals moved |
| `services/decal_conversion.rs` + `commands/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 312-346; 47-59; 2975-2976, 3003-3014 | WR-13 pack-folder exclusivity and existing-set lookup key on unnormalized path strings (review disposition open) | ⚠️ Warning | Alternate path spellings bypass exclusivity and skip lookup |
| `services/decal_conversion.rs` | 771 | IN-06 stale `#[allow(dead_code)]` on `complete_after_finalize_with` (review disposition open) | ℹ️ Info | Misleading attribute |
| `services/decal_conversion.rs` | 679-683 | IN-07 case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps (review disposition open) | ℹ️ Info | False preflight error on Linux; NFD collision caught later |
| `services/decal_conversion.rs` | 702-706 | IN-08 `restore_moved_originals` silently swallows restore failures (review disposition open) | ℹ️ Info | Left-behind originals unreported |
| `services/decal_conversion.rs` | 784-804 | IN-09 empty `original_quixel_files` directory left on mid-move cancel (review disposition open) | ℹ️ Info | Empty folder left on cancel |
| `commands/decal_conversion.rs` | 109-141 | IN-10 a panic inside conversion leaks active path and folder entries in the global registry (review disposition open) | ℹ️ Info | Later conversions refused until restart |
| `PhysicsPaintStudio.tsx` | 12280-12288 | WR-01 per-file decal errors discarded when any pack succeeds (unchanged, open) | ⚠️ Warning | Partial failure silent |
| `BackgroundAssetPickerView.tsx` | 283-307 | WR-02 multi-pack progress monotonic per run and sticks at 100% after the first pack (unchanged, open) | ⚠️ Warning | Misleading progress |
| `physicPaintBridge.ts` + `decal_conversion.rs` | 2970-2979 | WR-03 folder-only lookup / id-only registration (unchanged, open) | ⚠️ Warning | Stale/dropped sets |
| `mceDecalSets.ts` | 60-68 | WR-04 Windows absolute paths rejected; TS/Rust folder comparison inconsistent (unchanged, open) | ⚠️ Warning | Cross-platform only (macOS-only app) |
| `PhysicsPaintStudio.tsx` + `imageStore.ts` | 12284-12303 | WR-05 child-realm decal-ref registry batch-replaced by current batch (unchanged, open) | ⚠️ Warning | Confirm emits nothing after refresh failure |
| `physicPaintStore.ts` | 1000-1014 | IN-01 duplicate asset URL in resolver (unchanged, open) | ℹ️ Info | Redundant URL |
| `decalConversion.ts` | 60-87 | IN-02 listen failure swallowed; callback ignores disposed (unchanged, open) | ℹ️ Info | Silent no-progress |
| `types/physicPaint.ts` | 3062-3070 | IN-03 library failure results require projectDir.length > 0 (unchanged, open) | ℹ️ Info | Failure → timeout (pre-existing) |
| `BackgroundAssetPickerView.tsx` | 490, 583-589 | UI review BLOCKER: tiles mouse-only, focus lands on disabled Confirm, return focus detached (pre-existing at phase base commit `e58305d57`, not introduced by Phase 65) | ⚠️ Warning | Keyboard users cannot select/confirm tiles |
| `PhysicsPaintStudio.tsx` | 12452-12453 | UI review WARNING: Confirm during conversion publishes success then calls `referencePicker.cancel()` | ⚠️ Warning | Misleading success + aborted conversion |
| `physicsPaintStudio.css` + copy | 10181-10217 | UI review WARNING: dim text contrast 2.27:1, raw Diffuse basenames, `Error: ` prefix, multi-pack newlines collapse, loading state has no visual | ⚠️ Warning | UI quality |
| `services/decal_conversion.rs` tests | tests | Coverage gap: no test exercises cross-batch identity, cancel during registration await, failed-dispatch leak, watchdog false timeout or alternate-spelling folder keys | ⚠️ Warning | New defects uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in phase-changed non-test files. No stub implementations (`unimplemented!`, `todo!`, `#[ignore]`, placeholder copy) found in phase-changed files. No dependency manifest changes. Prior review findings CR-01..CR-07 and WR-06..WR-09 and IN-04/IN-05 are fixed in code and tests this round (CR-06 for the single-batch path; its cross-batch invariant is reopened as CR-08); `65-REVIEW-DISPOSITION.md` still records all 31 rows as `open` (rows preserved by the disposition gate and not re-triaged after the edits). New findings CR-08, WR-10, WR-11, WR-12, WR-13, IN-06..IN-10 remain open.

### Human Verification Required

Even though overall status is `gaps_found` (precedence over human_needed), the following live UI checks remain outstanding for this UI-hinted phase:

1. **Reference picker PNG/JPEG import**
   **Test:** Open the Photo Reference picker, pick a PNG and separately an RGBA PNG/JPEG, confirm.
   **Expected:** Tile imports into project image library, becomes the placed reference, alpha honored; Confirm emits exactly one id; a second pick replaces the first; tap clears.
   **Why human:** Visual placement, alpha appearance and live picker flow cannot be verified programmatically.

2. **Decal conversion live flow**
   **Test:** Pick a Quixel pack JSON in the reference dialog; observe conversion progress; wait for the Diffuse tile to appear and auto-select; Confirm.
   **Expected:** A styled inline progressbar (track, accent fill, percent text) is visible during conversion; after success the Diffuse tile is auto-selected and one Confirm sets the reference source.
   **Why human:** Visual progressbar appearance and live picker flow cannot be verified programmatically (CSS presence and auto-select are verified in code/tests).

3. **Cancel during conversion and during batch registration**
   **Test:** Start a decal conversion (single and multi-pack), press Cancel while it runs; also press Cancel during the short window after confirming before the converting state appears; then re-import the same pack; also try two overlapping conversions of the same pack.
   **Expected:** Picker returns to idle, no refresh/auto-select/error status, conversion stops, queued packs do not convert, picker never stuck importing/converting. Expected to FAIL: an overlapping retry can leave a late cancel or stale clear that silently cancels the next import or drops a cancel (CR-08); a cancel during the registration await closes the picker while the conversion still starts (WR-10); a failed request dispatch can leave a stale registration whose later cancel silently cancels the next import (WR-11); a cancel after the post-finalize checkpoint is now honored (WR-07 closed).
   **Why human:** Real-time cancellation, queue drain and timing windows cannot be checked with grep.

4. **Long conversion**
   **Test:** Convert a real high-resolution pack that takes longer than 60 s per encode stage (8K lossless).
   **Expected:** CR-03 closed: no 15 s timeout. Expected to FAIL for a healthy conversion with a >60 s encode gap between progress milestones (WR-12): the picker shows "Decal conversion timed out" while the Rust conversion keeps running, writes outputs and moves originals.
   **Why human:** Timing depends on real hardware/pack.

5. **Reopen and missing asset**
   **Test:** Save the project, reopen, and remove one converted decal Diffuse file on disk, then reopen again.
   **Expected:** Reopened doc shows the reference from the manifest by absolute path; missing file shows the existing missing state (no crash, no fallback path).
   **Why human:** Reopen and missing-state presentation are visual.

6. **Re-conversion and cancel boundary safety**
   **Test:** Re-convert a pack with pre-existing outputs and cancel after finalize / mid-move / after the last move; convert a pack whose sources share a case-folded basename; simulate a failed copy fallback; attempt two overlapping conversions of the same pack via a symlinked/alternate path spelling.
   **Expected:** Pre-existing converted outputs are restored byte-for-byte and originals are never overwritten/deleted (CR-04/CR-05/WR-06/WR-07/CR-07 closed for identical path keys); duplicate case-folded basenames are rejected up front; a failed copy leaves no partial file. Expected to FAIL: an alternate path spelling of the same folder can bypass folder exclusivity (WR-13).
   **Why human:** Destructive filesystem edge cases and timing.

7. **Picker keyboard and focus (pre-existing)**
   **Test:** Navigate the reference picker with the keyboard only; close it and check focus restoration.
   **Expected:** Tiles are focusable/selectable with Enter/Space, initial focus lands on a control in the picker, focus returns to the dialog opener.
   **Why human:** Visual/keyboard behavior; UI-review BLOCKER pre-dates Phase 65 (present at base commit `e58305d57`).

### Gaps Summary

Phase 65 still delivers the full conversion pipeline and reference-import plumbing: Rust decal conversion with Diffuse/Specular/Gloss/AO/Normal/Height, colorSpace recording, OpenGL green-up storage, deterministic lossless WebP output, fail-closed parsing, dual-language manifest `decal_sets`, absolute-path library references, reopening hydration and missing state, picker single-select and one-id Confirm. All 3 requirements remain satisfied and decision coverage is 17/17. Fresh evidence: Rust `decal_conversion` filter 65 passed, 0 failed; targeted vitest 751 passed, 1 skipped; `tsc --noEmit` exit 0.

The second gap-closure round (65-11, 65-12, 65-13, 65-14) closed the previous round's blockers:
- WR-07 (cancel honored through the originals move and before `commit_staged`), WR-06 (partial destination removed on failed copy), IN-04 (backup removal retried and leftovers logged), IN-05 (case-insensitive duplicate basename preflight), CR-07 (path + pack-folder exclusivity and `Arc::ptr_eq` `finish_conversion`), WR-09 (dead catch removed), CR-06 for the single-batch path (batch registration + pending scoped to `batch_paths` + clear in finally), WR-08 (60 s progress-driven watchdog + guarded main-realm result emit) — G08-1 and the 65-08 rollback prohibition closed, making the 65-08/09/10 contract 14/14.

The gap-closure diff itself (65-11..65-14) introduced/left new blockers, so the phase stays `gaps_found` (baseline score 47/49; new gap-closure truths 14/15):
- CR-08 (critical): the new batch registration has no batch identity — an overlapping retry's registration is wiped by the previous run's finally clear (a cancel is silently dropped and the conversion runs uncancelled) and an old late fire-and-forget cancel records a pending against the new batch (the next import is silently cancelled with no error and no auto-select). Fails 65-12 truth 1, the 65-12 pending-cancel prohibition, keeps T02.5/T03.4 failed, violates the 65-02 partial-output prohibition and keeps the 65-10 pending-cancel prohibition violated.
- WR-11: the child→main request `emitTo` at `physicPaintBridge.ts:3221` is unguarded; a failed dispatch never runs `importDecals` finally, leaving the picker's batch registration (and a later cancel's pending entry) forever, which silently cancels the next import — violates the 65-10 and 65-12 pending-cancel prohibitions.
- WR-10: cancel during the `beginDecalConversionBatch` await takes the non-converting close branch (no attempt bump) while `importImages` continues after the await, starting the conversion on a closed picker and clobbering a reopened picker — a regression contributing to T03.4.
- WR-12: the 60 s watchdog can expire during a healthy long method-6 lossless encode (no progress events 10→20 or 80→100) and does not cancel the server work it abandons — warning on 65-13's watchdog truth.
- WR-13: `pack_folder_key` is an unnormalized raw string, so alternate spellings of the same folder (symlink, case, `..`) can bypass folder exclusivity and the existing-set lookup — warning on 65-12 truth 3 and the 65-08 rollback prohibition.
- IN-06..IN-10 informational (stale `#[allow(dead_code)]`, case-fold over-reject/Unicode gap, swallowed restore errors, empty `original_quixel_files` dir on mid-move cancel, registry leak on panic).

All five new findings sit in files git-modified after the prior verification timestamp (2026-12-15T14:04:57Z), and CR-08/WR-11 extend carried-forward gaps, so the convergence evidence gate keeps them blocking (no advisory items). The structured `gaps` frontmatter is ready for `/gsd-plan-phase --gaps`.

---

_Verified: 2026-12-15T16:12:27Z_
_Verifier: Claude (gsd-verifier)_
