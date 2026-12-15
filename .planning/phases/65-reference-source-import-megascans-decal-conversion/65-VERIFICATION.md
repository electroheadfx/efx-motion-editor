---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-15T14:04:57Z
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
covered_digest: "v4:sha256:9bd577121c6ba75edded49ee91ccd1daf498c90b39cc7c7f3ee7a08ad9d4ffe9"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 45/49
  gaps_closed:
    - "Roadmap SC1: after a decal conversion the Diffuse tile is auto-selected (CR-03 closed — the decal request has no fixed timeout)"
    - "65-03 T03.3: inline conversion progressbar is visible (four CSS rules plus track wrapper)"
    - "65-03 prohibition: Never let a cancelled conversion refresh the library, select a tile or show an error status"
    - "65-03 prohibition: Never close the picker on a cancel during conversion and never leave it stuck in converting"
    - "65-02 prohibition: Never delete or modify originals beyond moving them into original_quixel_files inside the pack folder"
  gaps_remaining:
    - "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place (CR-07, WR-07, WR-06 residual)"
    - "65-03 T03.4: Cancel during conversion ... after success the Diffuse tile is auto-selected (CR-06, CR-07, WR-07, WR-08 residual)"
    - "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    - "65-08 truth 1: A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and leaves every original unmoved"
    - "65-08 prohibition: Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion"
    - "65-10 prohibition: Never leave a pending cancel registered after a batch ends"
  regressions: []
gaps:
  - truth: "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place; on success the pack JSON and its map files move into original_quixel_files inside the pack folder"
    status: failed
    reason: "CR-04 and CR-05 are fixed (backup-aware rollback, duplicate-basename preflight, overwrite-refusing move_file, reverse-restoring move_originals; 53 Rust decal tests pass). Residual: CR-07 overlapping conversions of the same pack overwrite the active cancel flag and interleave finalize/rollback/commit on the same outputs; WR-07 a cancel landing after the post-finalize checkpoint is ignored while originals move and backups are committed; WR-06 move_file copy fallback leaves a partial destination in original_quixel_files when fs::copy fails. IN-04 and IN-05 are informational."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "begin_conversion (24-34) overwrites an existing active flag; finish_conversion (36-38) removes whatever flag is present, including a newer run's"
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "last is_cancelled check at 1077; originals move at 1092, commit_staged at 1099 and progress 100 at 1101 run with no cancel check. move_file (596-622) leaves a partial dst when fs::copy fails. commit_staged (586-593) ignores backup removal errors; preflight_originals_move (629-657) compares basenames case-sensitively"
    missing:
      - "Refuse or serialize overlapping conversions of the same pack folder and identity-check finish_conversion against the flag it began"
      - "Re-check cancellation around move_originals and before commit_staged so a cancel never leaves originals moved or backups deleted"
      - "Remove the partial destination when fs::copy fails in move_file"
      - "Surface or retry backup removal failure in commit_staged and compare duplicate basenames case-insensitively"
  - truth: "65-03 T03.4: Cancel during conversion calls cancelDecalImport for the active paths, keeps the picker open at idle, unsubscribes, and ignores the cancelled outcome; after success the Diffuse tile is auto-selected and one Confirm sets the reference source"
    status: failed
    reason: "CR-01 (render-stable run holder), CR-02 (queued-pack cancel) and CR-03 (decal timeout) are fixed. Residual: CR-06 a late cancel after the batch pending-clear records a stale pending cancel that silently cancels the next import of that pack (no refs, no errors, ok:true, no auto-select); CR-07 overlapping conversions overwrite the active cancel flag so cancel may hit the wrong run or be ignored; WR-07 cancel after the post-finalize checkpoint still moves originals and commits; WR-08 the decal request has no bounded wait or progress watchdog and emitTo at physicPaintBridge.ts:3207 is unguarded, so a lost or rejected result event leaves the picker in converting forever."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel (40-46) records a pending cancel for any path without an active flag, including a path whose batch already ended"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "clearDecalConversionCancels is awaited once in importDecals finally (2987) and can run before a fire-and-forget cancel IPC lands; emitTo at 3207 has no try/catch; no watchdog on the decal request"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "cancel (195-229) fires ports.cancelDecalImport without awaiting; conversionInFlight only gates the picker-side re-issue, not a cancel IPC already in flight"
    missing:
      - "Do not retain a pending cancel for a path whose conversion is not queued or whose batch has ended (or reconcile pending against in-flight cancels when the batch settles)"
      - "Refuse or serialize overlapping conversions of the same pack folder and identity-check the cancel flag per run"
      - "Honor cancel before moving originals and committing outputs"
      - "Add a bounded wait or progress watchdog (or guard the result emit) so a lost or rejected decal result event cannot leave the picker stuck in converting"
  - truth: "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    status: failed
    reason: "CR-07 overlapping runs interleave finalize/rollback/commit on the same outputs; WR-07 a cancel arriving after the post-finalize checkpoint still moves originals and commits; WR-06 a failed copy fallback leaves a partial destination in original_quixel_files."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "cancel checkpoint ends at 1077; move_originals (1092) and commit_staged (1099) proceed even after a late cancel; move_file copy failure leaves dst"
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "no exclusivity per pack folder; active flag overwrite allows two runs to share outputs"
    missing:
      - "Per-pack exclusivity, cancel honored through commit, and partial-destination cleanup on failed copy"
  - truth: "65-08 truth 1: A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved"
    status: failed
    reason: "WR-07: a cancel landing after the is_cancelled check at decal_conversion.rs:1077 is ignored — originals are moved (1092), backups deleted (1099) and progress 100 reported (1101). CR-07: overlapping conversions of the same pack interleave finalize/rollback/commit on shared outputs; WR-06: a failed copy fallback leaves a partial destination in original_quixel_files."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "no cancellation check between the finalize_staged loop (1071-1076) and move_originals/commit_staged (1092-1099); shared output names with no per-folder exclusivity"
    missing:
      - "Check cancellation through the originals-move and commit steps, or define a durable commit point beyond which cancel is no longer accepted"
      - "Serialize or refuse overlapping conversions of the same pack folder"
  - truth: "65-08 prohibition: Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion"
    status: failed
    reason: "Single-run rollback restores backups correctly, but CR-07 lets two conversions of the same pack interleave finalize/rollback: cleanup_staged deletes dest_path when renamed and restore_backup overwrites whatever is at dest, so one run's rollback can delete or overwrite outputs the other run placed, including a restored pre-existing output."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "cleanup_staged (572-583) removes dest_path unconditionally for renamed outputs and restore_backup overwrites dest; no per-pack exclusivity"
    missing:
      - "Refuse or serialize overlapping conversions of the same pack folder so at most one run owns the output and backup names"
  - truth: "65-10 prohibition: Never leave a pending cancel registered after a batch ends"
    status: failed
    reason: "CR-06: request_cancel records a pending cancel for any path without an active flag; a late cancel (fire-and-forget cancel IPC landing after the bridge's finally clearDecalConversionCancels, or a cancel arriving as the batch settles) leaves a pending entry that survives the batch and silently cancels the next import of that pack (begin_conversion consumes it, convert_decal_pack returns cancelled before work, importDecals breaks with no errors, apply returns ok:true with empty refs, picker stays idle with no auto-select or error)."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel (40-46) inserts into pending for any unregistered path; clear_pending_cancels (48-52) only clears paths named by the bridge at batch end"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "clearDecalConversionCancels(paths) at 2987 races the picker's non-awaited cancelDecalImport call"
    missing:
      - "Do not leave pending cancels for paths after their batch ends (track queued paths and reject or clear late cancels, or clear pending again after in-flight cancels settle)"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-15T14:04:57Z
**Status:** gaps_found
**Re-verification:** Yes — after gap closure (plans 65-08, 65-09, 65-10)

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth. The 49-truth baseline is unchanged from the previous verification; the gap-closure plan contracts (65-08/09/10) are verified separately below.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2). CR-03 closed: `requestImageImport` sets `timeoutMs = kind === 'decal' ? 0 : 15_000` (`physicPaintBridge.ts:3179`) and arms no timer for decal; picker auto-selects the first decal id (`BackgroundAssetPickerView.tsx:307`); timeout tests and picker tests pass |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP with A=opacity luma, per-map color_space recorded verbatim, normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; Rust tests `writes_specular_gloss_ao_and_normal_with_opacity_alpha`, `uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name`, `decodes_jpeg_source_maps_verbatim`, `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map`. Linearise-on-use and 2c−1 normal decode are consumer-side contracts per D-08 (no baked transform; no consumer this phase by design) |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge passes existing decal_set for folder; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests (decode-failed / asset-not-found, verdict null). Note WR-04: Windows absolute paths rejected by `readAbsolutePath` (app is macOS-only per PROJECT.md) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet`; Rust tests |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | basecolor/opacity stage in `decal_conversion.rs`; `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts` + 8 passing tests; registered in `lib.rs` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path`; `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` |
| T01.5 | Malformed/incomplete pack fails closed with named error naming role or path, writes nothing | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME (pre-existing); `lib.rs` `generate_handler` registers the decal commands incl. `clear_decal_conversion_cancels`; bridge/Studio tests |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests pass |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; bridge passes `existing` matched by folder_path |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `decal_conversion.rs` per-map stage; round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max abs deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5`; `build_height_rgba`; Rust tests |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows (height bump else displacement) |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100` |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✗ FAILED | CR-04/CR-05 closed (backup-aware `StagedOutput`/`restore_backup` :469/:494, duplicate-basename preflight :629, overwrite-refusing `move_file` :596, reverse-restoring `move_originals` :660; 53 Rust tests pass). Residual: CR-07 overlapping conversions overwrite the active cancel flag and interleave finalize/rollback/commit; WR-07 cancel ignored after finalize checkpoint (:1077) while originals move (:1092) and commit (:1099); WR-06 `move_file` copy fallback leaks partial dst. See gaps |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution in `resolve_pack_folder` |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; `progress_callback_sees_monotonic_ladder_ending_at_100`; `cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved`. Multi-pack queue cancel closed in 65-10 (see gap-closure table) |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; trivial-payload retry method=1; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` 361-374 + passing r/h/c picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217` (container, track, accent fill, styled text); view wraps fill in `.physics-paint-background-picker-progress-track` (`BackgroundAssetPickerView.tsx:549-562`) keeping role=progressbar, aria-valuenow and percent width binding; active-path + monotonic filter unchanged; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✗ FAILED | CR-01 closed (`activeConversionRef` useRef holder :144; cancel :195-229 flags run, unsubscribes, fires cancelDecalImport, importing false, idle, keeps open); CR-02 closed (pending registry + clear command; bridge breaks on cancelled error :2974 and clears in finally :2987); CR-03 closed (no decal timeout). Residual: CR-06 stale pending cancel silently cancels the next import of that pack; CR-07 overlapping conversions overwrite the active cancel flag; WR-07 cancel ignored after finalize; WR-08 unguarded result emit/no watchdog can hang the picker in converting. See gaps |
| T03.5 | Total-failure decal import throws joined errors → status error, selects nothing; partial multi-pack result auto-selects first decal id, returns idle | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12280-12288 throws joined errors when decalRefs empty and errors non-empty; picker tests for error and partial branch |
| T03.6 | Reference gallery lists one Diffuse tile per pack (thumbnail/name from manifest ref through assetUrl); JSON only reference dialog routed kind reference; source facts filename via imageStore.getById | ✓ VERIFIED | `buildGalleryEntries` 390-410; `resolveFilename` via getById; picker + Studio tests |
| T03.7 | Existing saved multi-ref photoReference sequences still render; setPhotoReferenceSource accepts sequence refs; hydrate enumerates every sourceFrameRefs | ✓ VERIFIED | `physicPaintStore.test.ts` sequence tests |
| T03.8 | Audio single-select and image multi-select behavior unchanged | ✓ VERIFIED | Picker tests (audio/image modes) |
| T04.1 | Launch loads manifest decal refs into imageStore after project images, same launchLibrary with decalRefs to both hydrations; reopened doc naming decal Diffuse registers content | ✓ VERIFIED | `usePhysicsPaintLaunchIntegration.ts` 230-255 + tests (load order, buildLaunchLibrary) |
| T04.2 | resolveReferenceSourceAssetUrls order: imageStore project_path → fallback decalRef source_path → fallback image projectDir join; unknown ref [] | ✓ VERIFIED | `physicPaintStore.ts` 1000-1014 + tests (order, missing decal, fallback, reopen) |
| T04.3 | Missing decal absolute Diffuse file → missing decode-failed verdict null no throw; absent ref → asset-not-found verdict null | ✓ VERIFIED | `physicPaintStore.test.ts` missing-state tests; both reasons exist |
| T04.4 | Fail-closed decal_sets reader rejects non-array, non-record, malformed maps, non-string paths/color_space, relative paths, non-positive/non-integer dims, empty id/name, unknown keys at every level | ✓ VERIFIED | `app/src/lib/mceDecalSets.ts` + 32 passing tests |
| T04.5 | Save/reopen keeps decal_sets absolute paths byte-equal with no projectRoot join; updateProjectPaths leaves decal paths untouched; no image bytes | ✓ VERIFIED | `projectStore.test.ts` decal emit/hydrate/round-trip/no-remap tests; `project_io.rs` round-trip tests |
| T04.6 | Rust serde deserializes absent decal_sets as empty vec, omits key when empty, round-trips absolute paths byte-equal | ✓ VERIFIED | `models/project.rs` 39-41 (`default`, `skip_serializing_if`); `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip` passes |
| T05.1 | Both result guards accept optional decalRefs validated by total isMceLibraryImageRef (exact keys, non-empty strings, positive int dims); reject unknown/malformed ref before store | ✓ VERIFIED | `types/physicPaint.ts` 3026-3108 + tests |
| T05.2 | Bridge library branch returns decalRefs; import decal branch mirrors audio (missing port/thrown/null → ok false named error; success ok true images [] errors verbatim decalRefs) | ✓ VERIFIED | `physicPaintBridge.ts` 2808-2883 + `physicPaintBridge.test.ts` tests |
| T05.3 | importDecals rejects non-.json named error, resolves pack folder (parent or grandparent original_quixel_files), passes existing decal_set for folder, adds converted set to imageStore, returns refs | ✓ VERIFIED | `physicPaintBridge.ts` 2961-2989 + tests (WR-03 caveat: folder-only identity) |
| T05.4 | imageStore decalSets/libraryDecalRefs signals; idempotent addDecalSet; toMceLibraryDecalRefs; validating loadFromLibraryDecalRefs; getById decal branch synthetic ImportedImage project_path=source_path; reset clears both | ✓ VERIFIED | `imageStore.ts` 42-315, 424-430 + tests |
| T05.5 | requestImageImport forwards kind image \| audio \| decal (default image) | ✓ VERIFIED | `physicPaintBridge.ts` 3170-3201 (`kind: kind ?? 'image'`) + tests |
| T06.1 | hydrateReferenceSourceImagesFromLibrary resolves fallback decalRef via assetUrl(source_path) after getById before fallback join; getById synthetic resolves source_path as project_path | ✓ VERIFIED | `physicPaintStore.ts` 1026-1035 + tests |
| T06.2 | Picker lists images first then one Diffuse tile per decal ref (thumbnailUrl assetUrl(thumbnail_path), name original_filename); JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id after conversion | ✓ VERIFIED | Picker tests (tile list, routing, auto-select); CR-03 closed — the 15 s decal timeout is gone so auto-select holds after long conversions. Auto-select is still silently missed after a stale pending cancel (CR-06, tracked in T03.4) |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading result.decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker hydrate fallback | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12266-12310, 12423-12454 + tests |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result with refs loads them returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12280-12288 + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets(project.decal_sets ?? []); updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` 461, 538 + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` 201-231 + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs` 39-41, `types/project.ts` 34; cargo tests compile and pass |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes; ALLOWED_ONE_LANGUAGE pinned size 1 |

**Score:** 47/49 truths verified (0 present, behavior-unverified); 2 failed (T02.5, T03.4)

### Gap-Closure Plan Contract (65-08, 65-09, 65-10)

New gap-closure plans carry their own must-have truths and prohibitions. They are verified here against the code.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| G08-1 | A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved | ✗ FAILED | Single-run rollback works (`restore_backup` :469, `cleanup_staged` :572, byte-identical restore tests pass), but WR-07: a cancel after the `is_cancelled` check at :1077 still runs `move_originals` (:1092), `commit_staged` (:1099) and progress 100 (:1101); CR-07 overlapping runs of the same pack interleave finalize/rollback/commit; WR-06 a failed copy fallback leaves a partial destination in `original_quixel_files` |
| G08-2 | A successful re-conversion replaces all seven outputs with the new bytes and deletes every backup it made, leaving no backup or temp files in the pack folder | ✓ VERIFIED | `finalize_staged` backs up an existing dest to a hidden `.bak` (:494-554); `commit_staged` deletes every backup (:586-593); re-conversion restore/replace tests pass. Caveat IN-04: removal failure is silently ignored (`let _ = fs::remove_file`) and can leave `.bak` |
| G08-3 | The originals preflight rejects a duplicate destination basename among the sources to move before any staging write or move, with a named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` (:629-657) errors `decal pack: duplicate original basename {name}`; runs at :965 before any staging; test passes. Caveat IN-05: comparison is case-sensitive and misses case-only collisions on case-insensitive filesystems (the later `move_file` existence check still fails closed) |
| G08-4 | An existing file inside original_quixel_files still fails closed with the existing named collision error, and a source already inside original_quixel_files stays in place | ✓ VERIFIED | Preflight checks `destination.exists()` (:642-647) with the existing `original_quixel_files already contains` error and skips `source.parent() == originals_dir` (:635-637); tests pass |
| G08-5 | move_file refuses to overwrite an existing destination with a named error, and the move rollback restores every already-moved original without ever deleting a pre-existing file | ✓ VERIFIED | `move_file` (:596) checks `dst.exists()` and errors; `move_originals` (:660-687) restores moved pairs in reverse with `move_file`; tests pass. Caveat WR-06 is a partial-destination leak on failed copy, not an overwrite |
| G09-1 | A Studio re-render between the start of a reference decal conversion and Cancel leaves the active run reachable: cancel flags the run, unsubscribes, calls cancelDecalImport for the converted json paths, clears the selection, sets importing false, sets status idle and keeps the picker open | ✓ VERIFIED | `activeConversionRef` useRef holder (:144), cancel (:195-229); c11 re-render cancel test passes |
| G09-2 | A cancelled conversion never refreshes the library or decal listing, never auto-selects a Diffuse tile and never shows an error status, including when cancel lands during the post-conversion refresh window or when the conversion resolves or rejects late | ✓ VERIFIED | `if (run.cancelled) return` after each await (:294), cancelled checks around `refreshLibrary`/`refreshDecalLibrary` (:294-307), error status suppressed when cancelled; c12/c13 tests pass |
| G09-3 | Cancel during conversion clears the importing flag immediately; starting a new import sets importing true again and the stale earlier import resolving later never clears the new import's importing flag | ✓ VERIFIED | `importAttemptRef` token :145; outer finally clears importing only when the attempt token matches (:327-335); tests pass |
| G09-4 | Cancel during the post-conversion refresh window does not re-issue cancelDecalImport, because the convert call already settled and a re-issued cancel would leave a stale pre-cancel in the Rust pending registry | ✓ VERIFIED | `run.conversionInFlight` set false in the finally after the convert settles (:291); cancel calls `cancelDecalImport` only when it is true (:209); tests pass. Caveat CR-06: a fire-and-forget cancel issued while converting can still land in Rust after the bridge finally clear |
| G09-5 | The inline conversion progressbar has a visible track, accent fill and styled text defined in physicsPaintStudio.css, and the view wraps the fill in the track element while keeping role=progressbar, aria-valuenow and the percent width binding | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; track wrapper `BackgroundAssetPickerView.tsx:555-560`; ARIA :549-551 and width binding kept; tests pass |
| G10-1 | A cancelled conversion outcome breaks the bridge importDecals loop: queued packs are not converted, the cancellation is not recorded as a per-file error, refs already converted are kept, and clearDecalConversionCancels is awaited for every requested path in finally, including on throw | ✓ VERIFIED | `physicPaintBridge.ts:2974` breaks before `errors.push`; `:2987` awaits clear in finally; bridge tests pass. Caveat WR-09: `.catch` is dead on the non-rejecting safeInvoke promise |
| G10-2 | cancel_decal_conversion flags an active conversion and records a pending cancel for a path not yet registered; convert_decal_pack consumes a pending cancel once and returns the named cancelled error before any conversion work; clear_decal_conversion_cancels removes only the named pending entries and never clears an active flag | ✓ VERIFIED | `commands/decal_conversion.rs:24-50`; 6 registry unit tests pass. CR-06 shows a pending entry can outlive the batch; CR-07 shows the active flag can be overwritten |
| G10-3 | requestImageImport arms its 15 s timeout only for non-decal imports; a decal request resolves through its result event with no fixed deadline so a long conversion still returns and auto-selects the Diffuse tile | ✓ VERIFIED | `physicPaintBridge.ts:3179` `timeoutMs = kind === 'decal' ? 0 : 15_000`, timer armed only when `> 0`; timeout tests pass |
| G10-4 | The cancelled error literal 'decal conversion cancelled' is identical in TS and Rust, pinned by a cross-language test that reads the Rust source, and the bridge compares the outcome error to the TS constant | ✓ VERIFIED | `services/decal_conversion.rs:689` and `decalConversion.ts` constant; cross-language pin test in `decalConversion.test.ts`; bridge compares `DECAL_CONVERSION_CANCELLED_ERROR` at :2974; tests pass |

**Gap-closure truths:** 13/14 verified; 1 failed (G08-1).

### Deferred Items

None. Phases 66-68 (placement/stamp, projection commit, relief) do not cover the decal conversion cancel, rollback, preflight or manifest-safety defects. Per D-08, linearisation-on-use and the normal 2c−1 decode are consumer-side contracts for later projection/relief phases; no Phase 65 truth claimed their application, so nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304): every Step 7 blocker sits in a file git-modified after the prior `verified:` timestamp (2026-12-15T12:22:00Z) — `app/src-tauri/src/commands/decal_conversion.rs`, `app/src-tauri/src/services/decal_conversion.rs`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx`, `app/src/lib/physicPaintBridge.ts` — so each remains blocking and none is downgraded to advisory. No carried-forward debt marker exists.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (residual defects) | 2931 lines; substantive; wired from commands; backup-aware rollback + originals preflight substantively fixed; remaining CR-07/WR-07/WR-06/IN-04/IN-05 |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry + pending set + clear command | ✓ VERIFIED (residual defects) | 192 lines; registered in `lib.rs`; CR-06 pending leak, CR-07 active-flag overwrite |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | Lines 39-41 default + skip_serializing_if |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, `lib.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered incl. `clear_decal_conversion_cancels` |
| `app/src/types/project.ts`, `app/src/types/physicPaint.ts` | Wire types and guards | ✓ VERIFIED | Mce* types, isMceLibraryImageRef, decalRefs guards |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | safeInvoke + progress subscribe + cancel + clear; cancelled literal |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/timeout | ✓ VERIFIED (residual defects) | Loop break on cancel, finally clear, decal timeout removed; CR-06 race, WR-08 unguarded emit/no watchdog, WR-09 dead catch |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four `.physics-paint-background-picker-progress*` rules at 10192-10217 |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Reference picker controller + progressbar | ✓ VERIFIED (residual defects) | Render-stable `useRef` run holder, attempt token, refresh-window gate, styled progressbar; fire-and-forget cancel IPC is CR-06 root |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | Lines 461, 538 |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 duplicate URL note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED (unchanged this round) | Wired; WR-01/WR-05 warnings; UI-review Confirm-during-conversion warning at 12452-12453 |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` | ✓ WIRED | Registered in `lib.rs`; tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `clear_decal_conversion_cancels` with plain paths array | ✓ WIRED | `decalConversion.ts` + bridge finally; tests pass (WR-09 dead catch) |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` | ✓ WIRED | Service call + shared literal pin |
| `commands/decal_conversion.rs` | `lib.rs` | generate_handler both cancel commands | ✓ WIRED | Compiles; handler list updated |
| `lib/decalConversion.ts` | Rust service | subscribe `decal-conversion-progress`, `cancel_decal_conversion` | ✓ WIRED | Event payload validated; pending registry covered by tests (CR-06 late-cancel leak) |
| `cancel_decal_conversion` | queued/registered flags | Rust registry | ✓ WIRED | Pending set honors queued packs; CR-07 active flag overwrite; CR-06 stale pending |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | Follows `WebPLosslessCodec` / `encode_mask_webp` |
| `BackgroundAssetPickerView.tsx` | `lib/decalConversion.ts` | subscribeConversionProgress / cancelDecalImport ports in Studio | ✓ WIRED | `useRef` run holder + `conversionInFlight` gate; tests pass |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | referencePicker ports | ✓ WIRED | Helpers wired; cancel port calls `cancelDecalConversion` |
| `BackgroundAssetPickerView.tsx` | `physicsPaintStudio.css` | progress classes styled by four rules | ✓ WIRED | CSS rules 10192-10217 verified |
| `BackgroundAssetPickerView.tsx` | `lib/physicPaintBridge.ts` | importDecalPacks vs importFiles routing | ✓ WIRED | JSON → decal kind, image → importFiles |
| `PhysicsPaintStudio.tsx` | `stores/physicPaintStore.ts` | handleConfirmReferencePicker decalRefs fallback | ✓ WIRED | Line 12449 passes decalRefs |
| `usePhysicsPaintLaunchIntegration.ts` | `stores/imageStore.ts` | loadFromLibraryDecalRefs then both hydrations | ✓ WIRED | Lines 230-255 |
| `stores/physicPaintStore.ts` | `stores/imageStore.ts` | resolveReferenceSourceAssetUrls getById + fallback decalRefs | ✓ WIRED | Duplicate URL push per IN-01 |
| `stores/projectStore.ts` | `stores/imageStore.ts` | buildMceProject / hydrateFromMce | ✓ WIRED | Lines 461, 538 |
| `services/project_io.rs` | `models/project.rs` | serde round-trip `decal_sets` | ✓ WIRED | Tests pass |
| `stores/imageStore.ts` | `lib/mceDecalSets.ts` | loadFromMceDecalSets → readMceDecalSets | ✓ WIRED | Fail closed |
| `types/project.ts` | `models/project.rs` | mirror + mceFieldContract pins | ✓ WIRED | Test passes |
| `types/physicPaint.ts` | `lib/physicPaintBridge.ts` | result shapes + decal port guards | ✓ WIRED | Tests pass |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | importDecals → convertDecalPack, break on cancelled error, clear pending in finally | ✓ WIRED | Sequential loop with break (:2974), clear (:2987); tests pass |
| `lib/physicPaintBridge.ts` | `stores/imageStore.ts` | addDecalSet / toMceLibraryDecalRefs | ✓ WIRED | Tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Decal set result after conversion | `decal_set` from Rust service | File decode + WebP encode of pack maps | Yes | ✓ FLOWING |
| `imageStore.decalSets` / `libraryDecalRefs` | addDecalSet from bridge importDecals | Rust `MceDecalSet` | Yes | ✓ FLOWING |
| Picker reference gallery | `buildGalleryEntries(decalRefs)` | manifest/library decal refs via assetUrl | Yes | ✓ FLOWING |
| Manifest `decal_sets` | `imageStore.toMceDecalSets()` → `buildMceProject` | store decal states | Yes | ✓ FLOWING |
| Reopen hydration | `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 duplicate URL) | ✓ FLOWING |
| Picker progress percent | decal-conversion-progress events → `status.percent` → track/fill width | Rust emit + TS listener | Yes | ✓ FLOWING (styled and visible; T03.3 closed) |
| Cancel signal | `cancel()` → ports.cancelDecalImport → Rust flag/pending | UI event | Yes | ⚠️ FLOWING with defects (CR-06 stale pending, CR-07 flag overwrite, WR-07 late cancel ignored) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Rust decal converter + rollback + preflight + registry + sips + determinism | `cargo test --manifest-path app/src-tauri/Cargo.toml decal` | lib unittests 53 passed, 0 failed (205 filtered out, 53.91s); other targets 0 matched | ✓ PASS |
| Targeted vitest on phase test files (10 files: picker, Studio, bridge, transport, launch integration, decalConversion, mceDecalSets, field contract, store, projectStore) | `pnpm --filter efx-motion-editor exec vitest run ...` | 10 files passed; 1075 passed, 1 skipped pre-existing, 9 todo pre-existing (4.67s) | ✓ PASS |
| Decision coverage gate | `gsd_run query check.decision-coverage-verify .planning/phases/65-...` | exit 0; 17/17 honored, not_honored [] | ✓ PASS |
| Progressbar CSS existence | `grep -cE '^\.physics-paint-background-picker-progress(-track\|-fill\|-text)? \{' app/src/components/physic-paint/physicsPaintStudio.css` | 4 rules (10192, 10196, 10203, 10210) | ✓ PASS |
| Debt-marker scan on phase-changed non-test files | `grep -nE 'TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER\|unimplemented!\|todo!\|#\[ignore\]'` | zero matches | ✓ PASS |
| Dependency manifest change check | `git diff --name-only 2026-12-15T12:22:00Z..HEAD -- '*package.json' '*pnpm-lock.yaml' '*Cargo.toml' '*Cargo.lock'` | empty | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select now verified (CR-03 closed) |
| PROJ-02 | 65-01, 65-02, 65-03, 65-05, 65-06, 65-07, 65-08, 65-09, 65-10 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified; residual cancel/rollback/preflight defects (CR-06/CR-07/WR-06/WR-07) are plan-truth/prohibition failures tracked in gaps, not core conversion failures |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-10 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter (65-08/09/10 included).

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate checks decision coverage, not behavioral correctness; the open code-review findings still fail specific truths and prohibitions.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal` filter 53 passed (including new rollback/backup/commit, preflight, non-destructive move and pending-registry tests); vitest phase-targeted 10 files, 1075 passed |
| Skipped / todo added by phase | None added; pre-existing `it.skip` and 9 `it.todo` unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, sips dimensions, event payloads, selection state, error names) |
| Flaky | None observed in the targeted run |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor |
| Coverage gap | Single-flight only: no test exercises overlapping same-pack conversions (CR-07), cancel after the post-finalize checkpoint (WR-07), failed-copy partial destination (WR-06), or late-cancel stale pending (CR-06) |
| Verdict | PASS (with noted coverage gap) |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce | ✓ VERIFIED | Outputs written in pack folder; manifest absolute paths only |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave partial output, moved original or manifest record after cancel/failure | ✗ VIOLATED | CR-07 interleaved finalize/rollback/commit on same outputs; WR-07 cancel ignored after finalize checkpoint while originals move and backups commit; WR-06 failed copy leaves partial dst |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | CR-05 closed: duplicate basenames rejected at preflight, move_file refuses existing dst, rollback restores without deleting. Caveat WR-06 partial dst is a failed copy leak, not a deletion/modification of the original |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✓ VERIFIED | CR-01 closed: run held in `useRef`; `run.cancelled` set on the real run and checked after every await; c12/c13 tests pass |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests (WR-02 stuck-at-100 is a display warning, not a prohibited accept) |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✓ VERIFIED | CR-02 closed: cancel clears importing immediately, sets status idle, keeps picker open, unsubscribes; bridge breaks the loop and Rust pending registry drops queued packs; tests pass (WR-08 lost-result hang is not a cancel path) |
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
| 65-08 | Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion | ✗ VIOLATED | Single-run rollback restores backups, but CR-07 lets overlapping runs interleave finalize/rollback: `cleanup_staged` deletes `dest_path` and restores its own backup over whatever is there, clobbering the other run's outputs including a restored pre-existing output |
| 65-08 | Never overwrite an existing file inside original_quixel_files | ✓ VERIFIED | `preflight_originals_move` fails closed on existing destination; `move_file` refuses existing dst; tests pass (WR-06 leaks a partial new file on failed copy but does not overwrite) |
| 65-08 | Never write any staging temp or renamed output when the originals preflight fails | ✓ VERIFIED | Preflight at :965 runs before any staging (:1002+); test passes |
| 65-08 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-09 | Never let a render body re-execution reset the active conversion run handle to null | ✓ VERIFIED | `useRef` holder (:144) survives re-renders; c11 test passes |
| 65-09 | Never let a cancelled conversion refresh the library, assign listings, select a tile or show an error status | ✓ VERIFIED | `run.cancelled` checks after awaits (:286, :294), cancelled checks around refresh (:294-307); tests pass |
| 65-09 | Never leave importing true after cancel during conversion | ✓ VERIFIED | cancel sets `importing.value = false`; outer finally token-gated; tests pass |
| 65-09 | Never re-issue cancelDecalImport after the convert call has settled | ✓ VERIFIED | `conversionInFlight` false after settle (:291) gates re-issue (:209); tests pass (CR-06 is an in-flight cancel racing the clear, not a re-issue) |
| 65-09 | Never change the role=progressbar ARIA attributes or the percent width binding | ✓ VERIFIED | role, aria-valuemin/max/now and percent width preserved (:549-562) |
| 65-09 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-10 | Never record a cancelled pack as a per-file error or continue to the next queued path | ✓ VERIFIED | Bridge breaks on cancelled error before `errors.push` (:2974); tests pass |
| 65-10 | Never leave a pending cancel registered after a batch ends | ✗ VIOLATED | CR-06: a late cancel after the finally clear records a pending cancel for an unregistered path; it survives the batch and silently cancels the next import of that pack |
| 65-10 | Never arm a fixed timeout for a decal import request | ✓ VERIFIED | `timeoutMs = kind === 'decal' ? 0 : 15_000` (:3179); tests pass |
| 65-10 | Never let clear_decal_conversion_cancels clear an active cancel flag | ✓ VERIFIED | `clear_pending_cancels` only removes from `pending`; registry tests pass |
| 65-10 | Never consume a pending cancel more than once | ✓ VERIFIED | `pending.remove(json_path)`; registry tests pass |
| 65-10 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/src-tauri/src/commands/decal_conversion.rs` + `services/decal_conversion.rs` | 24-46; 494-619; 1077-1101 | CR-07 overlapping conversions of the same pack overwrite the active cancel flag, break cancel and interleave finalize/rollback/commit on shared outputs (review disposition open) | 🛑 Blocker | T02.5/T03.4, G08-1, two prohibitions; output/original corruption risk |
| `app/src-tauri/src/commands/decal_conversion.rs` + `lib/physicPaintBridge.ts` + `BackgroundAssetPickerView.tsx` | 40-52; 2987; 209 | CR-06 stale pending cancel survives the batch and silently cancels the next import of a pack (review disposition open) | 🛑 Blocker | T03.4, G10-2 caveat, 65-10 pending-cancel prohibition; silent no-op import |
| `app/src-tauri/src/services/decal_conversion.rs` | 1077-1101 | WR-07 cancel ignored after the post-finalize checkpoint while originals are moved and committed (review disposition open) | 🛑 Blocker | T02.5, G08-1, 65-02/65-08 prohibitions |
| `app/src-tauri/src/services/decal_conversion.rs` | 596-622 | WR-06 `move_file` copy fallback leaks a partial destination when `fs::copy` fails (review disposition open) | 🛑 Blocker (in a git-modified file since prior verified) | Leaves partial file in `original_quixel_files`; later preflight fails permanently |
| `app/src/lib/physicPaintBridge.ts` | 3173-3235 (emit 3207) | WR-08 decal import request has no bounded wait and no progress watchdog; `emitTo` unguarded (review disposition open) | ⚠️ Warning | Lost/rejected result event hangs the picker in `converting` forever |
| `app/src/lib/physicPaintBridge.ts` | 2987 | WR-09 unreachable `.catch` on non-rejecting `clearDecalConversionCancels` promise (review disposition open) | ℹ️ Info | Harmless dead catch |
| `app/src-tauri/src/services/decal_conversion.rs` | 586-593 | IN-04 `commit_staged` silently ignores backup removal failures (review disposition open) | ℹ️ Info | Hidden `.bak` files may remain |
| `app/src-tauri/src/services/decal_conversion.rs` | 629-657 | IN-05 duplicate-basename preflight is case-sensitive (review disposition open) | ℹ️ Info | Case-only collisions fail later via `move_file` existence check |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 12280-12288 | WR-01 per-file decal errors discarded when any pack succeeds (unchanged, open) | ⚠️ Warning | Partial failure silent |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | 283-307 | WR-02 multi-pack progress monotonic per run and sticks at 100% after the first pack (unchanged, open) | ⚠️ Warning | Misleading progress |
| `app/src/lib/physicPaintBridge.ts` + `decal_conversion.rs` | 2970-2979 | WR-03 folder-only lookup / id-only registration (unchanged, open) | ⚠️ Warning | Stale/dropped sets |
| `app/src/lib/mceDecalSets.ts` | 60-68 | WR-04 Windows absolute paths rejected; TS/Rust folder comparison inconsistent (unchanged, open) | ⚠️ Warning | Cross-platform only (macOS-only app) |
| `PhysicsPaintStudio.tsx` + `imageStore.ts` | 12284-12303 | WR-05 child-realm decal-ref registry batch-replaced by current batch (unchanged, open) | ⚠️ Warning | Confirm emits nothing after refresh failure |
| `app/src/stores/physicPaintStore.ts` | 1000-1014 | IN-01 duplicate asset URL in resolver (unchanged, open) | ℹ️ Info | Redundant URL |
| `app/src/lib/decalConversion.ts` | 60-87 | IN-02 listen failure swallowed; callback ignores disposed (unchanged, open) | ℹ️ Info | Silent no-progress |
| `app/src/types/physicPaint.ts` | 3062-3070 | IN-03 library failure results require projectDir.length > 0 (unchanged, open) | ℹ️ Info | Failure → timeout (pre-existing) |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | 490, 583-589 | UI review BLOCKER: tiles mouse-only, focus lands on disabled Confirm, return focus detached | ⚠️ Warning (pre-existing at phase base commit `e58305d57`, not introduced by Phase 65) | Keyboard users cannot select/confirm tiles |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 12452-12453 | UI review WARNING: Confirm during conversion publishes success then calls `referencePicker.cancel()` (converting branch) — picker stays open and conversion aborts | ⚠️ Warning | Misleading success + aborted conversion |
| `app/src/components/physic-paint/physicsPaintStudio.css` + copy | 10181-10217 | UI review WARNING: dim text contrast 2.27:1, raw Diffuse basenames, `Error: ` prefix, multi-pack newlines collapse, loading state has no visual | ⚠️ Warning | UI quality |
| `app/src-tauri/src/services/decal_conversion.rs` | tests | Coverage gap: no test exercises overlapping same-pack runs, cancel after finalize, failed-copy leak or late-cancel stale pending | ⚠️ Warning | New defects uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in phase-changed non-test files. No stub implementations (`unimplemented!`, `todo!`, `#[ignore]`, placeholder copy) found in phase-changed files. No dependency manifest changes. Prior review findings CR-01, CR-02, CR-03, CR-04, CR-05 are fixed in code and tests; `65-REVIEW-DISPOSITION.md` still records all 21 rows as `open` (rows preserved by the disposition gate and not re-triaged after the edits). New findings CR-06, CR-07, WR-06, WR-07, WR-08, WR-09, IN-04, IN-05 remain open.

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

3. **Cancel during conversion**
   **Test:** Start a decal conversion (single and multi-pack), press Cancel while it runs; then re-import the same pack; also try two overlapping conversions of the same pack.
   **Expected:** Picker returns to idle, no refresh/auto-select/error status, conversion stops, queued packs do not convert, picker never stuck importing/cancelling. Expected to FAIL: a late cancel can silently cancel the next import of the pack (CR-06); overlapping runs can break cancel or interleave outputs (CR-07); a cancel after finalize still moves originals (WR-07).
   **Why human:** Real-time cancellation, queue drain and timing windows cannot be checked with grep.

4. **Long conversion**
   **Test:** Convert a real high-resolution pack that takes longer than 15 s.
   **Expected:** Conversion completes and the Diffuse tile auto-selects without a timeout error (CR-03 closed).
   **Why human:** Timing depends on real hardware/pack.

5. **Reopen and missing asset**
   **Test:** Save the project, reopen, and remove one converted decal Diffuse file on disk, then reopen again.
   **Expected:** Reopened doc shows the reference from the manifest by absolute path; missing file shows the existing missing state (no crash, no fallback path).
   **Why human:** Reopen and missing-state presentation are visual.

6. **Re-conversion failure safety**
   **Test:** Re-convert a pack with pre-existing outputs after making a later stage fail (e.g. cancel after outputs are finalized), convert a pack whose source files share a basename, and simulate a failed copy fallback.
   **Expected:** Pre-existing converted outputs are restored byte-for-byte and originals never overwritten/deleted (CR-04/CR-05 closed). Expected to FAIL: a cancel landing after finalize still moves originals and commits (WR-07); a failed copy can leave a partial file in `original_quixel_files` (WR-06); overlapping conversions can corrupt outputs (CR-07).
   **Why human:** Destructive filesystem edge cases and timing.

7. **Picker keyboard and focus (pre-existing)**
   **Test:** Navigate the reference picker with the keyboard only; close it and check focus restoration.
   **Expected:** Tiles are focusable/selectable with Enter/Space, initial focus lands on a control in the picker, focus returns to the dialog opener.
   **Why human:** Visual/keyboard behavior; UI-review BLOCKER pre-dates Phase 65 (present at base commit `e58305d57`).

### Gaps Summary

Phase 65 still delivers the full conversion pipeline and reference-import plumbing: Rust decal conversion with Diffuse/Specular/Gloss/AO/Normal/Height, colorSpace recording, OpenGL green-up storage, deterministic lossless WebP output, fail-closed parsing, dual-language manifest `decal_sets`, absolute-path library references, reopening hydration and missing state, picker single-select and one-id Confirm. All 3 requirements remain satisfied and decision coverage is 17/17.

The gap-closure round (65-08, 65-09, 65-10) closed the previous blockers:
- CR-01 (render-stable run holder), CR-02 (queued-pack cancel via pending registry + bridge loop break + picker cancelled checks) and CR-03 (no fixed decal timeout) — R-SC1 and the two 65-03 prohibitions closed.
- CR-04 (backup-aware rollback) and CR-05 (duplicate-basename preflight, overwrite-refusing move_file, reverse-restoring move_originals) — the 65-02 originals prohibition closed.
- The progressbar is now styled (four CSS rules + track wrapper) — T03.3 closed.

Residual open code-review findings on the gap-closure changes keep the phase at `gaps_found` (score 47/49, gap-closure truths 13/14):
- CR-06: a stale pending cancel survives the batch and silently cancels the next import of the pack — violates the 65-10 pending-cancel prohibition and keeps T03.4 failed.
- CR-07: overlapping conversions of the same pack overwrite the active cancel flag and interleave finalize/rollback/commit on shared outputs — keeps T02.5/T03.4 failed and violates 65-08 truth 1 plus the 65-08 rollback prohibition.
- WR-07: cancel after the post-finalize checkpoint is ignored while originals are moved and committed — keeps T02.5 failed and violates 65-08 truth 1 and the 65-02 partial/moved-original prohibition.
- WR-06: `move_file` copy fallback leaks a partial destination on `fs::copy` failure — keeps T02.5 failed and violates the 65-02 partial-output prohibition.
- WR-08: decal import request has no bounded wait/watchdog and the result emit is unguarded — a warning that can hang the picker in `converting`.

All four blocking files were git-modified after the prior verification timestamp, so the convergence evidence gate keeps them blocking (no advisory items). Remaining review warnings/info findings are recorded above. The structured `gaps` frontmatter is ready for `/gsd-plan-phase --gaps`.

---

_Verified: 2026-12-15T14:04:57Z_
_Verifier: Claude (gsd-verifier)_
