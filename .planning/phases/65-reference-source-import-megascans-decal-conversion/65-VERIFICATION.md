---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-15T17:24:12Z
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
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-15-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-15-SUMMARY.md",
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
covered_digest: "v4:sha256:ecffc0344852cdb50bc8f1d5ae03a21bc1ab68ea7e067b06be6903b5d529cbeb"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 47/49
  gaps_closed:
    - "65-10 prohibition: Never leave a pending cancel registered after a batch ends (WR-11 closed: guarded emitTo('main') finishes the batch on dispatch failure, the picker aborts the registration await and finishes the late batch, Studio importDecalPacks finishes the batch in finally, and finish_batch removes only its own batch registration and pending entries; CR-08 batch ids)"
    - "65-12 truth 1 (65-12.1): A cancel request for a path that is neither active nor registered in the current batch records nothing, and a late cancel that lands after a batch ends cannot survive and silently cancel the next import (verified; the literal clear_decal_conversion_cancels-removes-batch-registration mechanism clause was deliberately superseded by 65-15's batch-id-scoped finish_decal_conversion_batch and prohibition against an unnamed clear removing a live batch registration)"
    - "65-12 prohibition: Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended (pending inserted only for batches[id]-registered paths and removed with its batch by finish_batch)"
    - "Review finding CR-08 (critical): unique strictly increasing batch ids scope registration, pending cancels, cancel and finish across batches"
    - "Review finding WR-10 (warning): picker aborts the import on cancel during the openDialog and beginDecalConversionBatch awaits, finishes the late batch, and converting cancel passes the run's batch id"
    - "Review finding WR-11 (warning): rejected emitTo('main') resolves a failed result and finishes the batch; picker registration abort finishes the late batch; Studio finally finishes the batch"
    - "Review finding WR-12 (warning): progress milestones 15/18/90/95/98 during the lossless encodes; watchdog expiry sends a batch-scoped cancel for every requested path before resolving"
    - "Review finding WR-13 (warning): normalized pack-folder identity shared by active_folders, the D-04 existing-set compare, stored folder_path and the bridge decalFolderMatchKey through resolve_decal_pack_folder"
  gaps_remaining:
    - "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place (WR-14: request_cancel early return drops a batch-scoped pending cancel when the path is active under another batch; the cancelled queued pack then converts uncancelled and moves originals)"
    - "65-03 T03.4: Cancel during conversion ... after success the Diffuse tile is auto-selected and one Confirm sets the reference source (WR-14 residual: a cancel for the queued path of a new batch is dropped while the same path is active under an older batch, so the conversion still starts after the old batch finishes)"
    - "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure (WR-14)"
    - "65-15 truth 1: Batch-scoped pending cancel contract (WR-14 early return skips the pending insertion for a registered path of batch B while that path is active under batch A)"
  regressions:
    - "Review finding WR-14 (warning): request_cancel early return drops a batch-scoped pending cancel when the path is active under another batch"
    - "Review finding WR-15 (warning): platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes"
    - "Review finding WR-16 (warning): WR-10 picker abort guard does not cover the post-import/refresh awaits"
    - "Review finding WR-17 (warning): folder_path is normalized but persisted map and thumbnail paths keep the raw pack_folder"
    - "Review finding IN-11 (info): dead clear_decal_conversion_cancels machinery and stale doc comment"
    - "Review finding IN-12 (info): duplicate finishDecalConversionBatch on the emit-rejection path"
gaps:
  - truth: "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place; on success the pack JSON and its map files move into original_quixel_files inside the pack folder"
    status: failed
    reason: "WR-07, CR-07, WR-06, CR-08 and WR-13 are closed by 65-15 (batch-id-scoped registry, picker abort guards, guarded dispatch + batch finish, watchdog cancel + encode milestones, normalized folder identity); the cancel boundary tests pass. Residual WR-14 (warning): request_cancel returns early at commands/decal_conversion.rs:96-101 whenever the path is active under any owner, so a batch-scoped cancel Some(B) for a path still registered in batches[B] while the same path is active under batch A records neither the active flag (correct) nor pending[json_path] = B (incorrect). If A finishes before B's begin_conversion, B starts the conversion uncancelled - a pack the user cancelled converts, writes outputs and moves originals into original_quixel_files. IN-06..IN-12 informational."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel (95-113) early-returns at line 100 when active.get(json_path) exists with a different or legacy owner, skipping the batches[id].contains(json_path) pending insert at 102-110"
    missing:
      - "Let request_cancel fall through to the pending insertion when active.get(json_path) is owned by another batch (or legacy None) and batches[id] contains json_path; only return early after flagging the active flag owned by the calling batch"
      - "Add a regression test: register P in batches A and B, begin P under A, request_cancel(P, Some(B)) -> pending.get(P) == Some(&B); after A finishes, begin_conversion(P, folder, Some(B)) returns Ok(None) (cancelled)"
  - truth: "65-03 T03.4: Cancel during conversion calls cancelDecalImport for the active paths, keeps the picker open at idle, unsubscribes, and ignores the cancelled outcome; after success the Diffuse tile is auto-selected and one Confirm sets the reference source"
    status: failed
    reason: "CR-06 (single-batch pending), CR-07 (exclusivity), WR-07 (cancel through commit), WR-08 (60 s progress watchdog + guarded result emit), CR-08 (batch identity), WR-10 (openDialog and beginDecalConversionBatch abort guards + late batch finish), WR-11 (dispatch-failure cleanup + Studio finally finish), WR-12 (encode milestones + watchdog cancel) and WR-13 (normalized folder identity) are closed; picker cancel flow tests c11..c18 pass. Residual WR-14: a cancel for the queued path of a new batch B is dropped while the same path is active under an older batch A, so B's conversion still starts uncancelled after A finishes. Caveat WR-16: the post-import/refresh awaits are not guarded by the attempt token."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel early return at line 100 drops the batch-scoped pending cancel for a registered path active under another batch"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "WR-16 caveat: post-import/refresh awaits at 331-355 use conversionRun?.cancelled (null without a json run) and the non-reference branch has no attempt/open guard"
    missing:
      - "Fix request_cancel to record pending[json_path] = id for the calling batch even when the path is active under another batch (same fix as the T02.5 gap)"
      - "Add the WR-14 regression test (cancel for batch B's queued path while active under A)"
  - truth: "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    status: failed
    reason: "CR-07/WR-07/WR-06/CR-08/WR-13 are closed. Residual WR-14: a cancel dropped for a queued path active under another batch lets batch B's conversion start uncancelled and move originals after a cancel. WR-15/WR-17 caveats (case folding on case-sensitive volumes; raw map/thumbnail path spellings) are separate normalized-identity warnings."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel early return at line 100 drops the pending cancel so the conversion proceeds and moves originals after a cancel"
    missing:
      - "Fall through to the pending insertion in request_cancel for a registered path when active is owned by another batch or legacy None"
  - truth: "65-15 truth 1: Every decal batch registration returns a unique positive batch id (first id 1, strictly increasing); registration, pending cancels, cancel and finish are scoped to that id so an old batch's finish never removes a new batch's registration and a late cancel from an old batch never cancels a new batch's conversion (CR-08, PROJ-02)."
    status: failed
    reason: "Unique increasing ids (register_batch 30-37), id-scoped finish_batch (115-118), old-batch finish/cancel isolation, pending ownership and unregistered-batch refusal are implemented and tested. FAILED on WR-14: 65-15's task behavior requires request_cancel(Some(id)) to set only its owned active flag and otherwise record pending[json_path] = id when batches[id] contains json_path. The implementation returns at line 100 whenever active.get(json_path) exists (even with a different owner), so a cancel for batch B's registered queued path is silently dropped while that path is active under batch A."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "request_cancel (95-113): early return at line 100 skips the pending insert (102-110) when active exists with owner != batch"
    missing:
      - "Restructure request_cancel to return early only when it flagged an active conversion it owns (batch.is_none() || owner == batch); otherwise check batches[id].contains(json_path) and record pending[json_path] = id"
      - "Regression test: register P in A and B, begin P under A, request_cancel(P, Some(B)); assert pending.get(P) == Some(&B) and that B's later begin_conversion after A finishes consumes the pending and returns Ok(None)"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-15T17:24:12Z
**Status:** gaps_found
**Re-verification:** Yes — after gap closure (plan 65-15)

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth. The 49-truth baseline is unchanged; the gap-closure plan contracts (65-08/09/10 and 65-11/12/13/14 verified previously and regression-checked this round; 65-15 verified this round) are listed separately below.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2). CR-03 closed earlier (no fixed decal deadline; 60 000 ms progress watchdog, `physicPaintBridge.ts:3197-3241`); WR-14 residual cross-batch cancel loss is tracked in T03.4. Picker auto-selects the first decal id (`BackgroundAssetPickerView.tsx:341-343`); picker/studio tests pass. Caveat WR-16: closing the picker during a pending `importFiles`/`refreshLibrary` await (no json run or non-reference branch) can still write stale state |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP with A=opacity luma, per-map color_space recorded verbatim, normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; Rust tests `writes_specular_gloss_ao_and_normal_with_opacity_alpha`, `uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name`, `decodes_jpeg_source_maps_verbatim`, `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map`. Linearise-on-use and 2c−1 normal decode are consumer-side contracts per D-08 (no baked transform; no consumer this phase by design). Caveat WR-17: map/thumbnail paths keep the raw pack_folder spelling while folder_path is canonical |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge passes existing decal_set matched through `decalFolderMatchKey`; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests (decode-failed / asset-not-found, verdict null). Note WR-04: Windows absolute paths rejected by `readAbsolutePath` (app is macOS-only per PROJECT.md) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet` (`services/decal_conversion.rs:1285-1320`); Rust tests |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | basecolor/opacity stage in `decal_conversion.rs`; `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts:49-59` (now sends `batchId: batchId ?? null`) + 8 passing tests; registered in `lib.rs` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path` (`services/decal_conversion.rs:273`); `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` |
| T01.5 | Malformed/incomplete pack fails closed with named error naming role or path, writes nothing | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME (pre-existing); `lib.rs` `generate_handler` registers all seven decal commands (`:964-970`: convert, legacy cancel, legacy clear, register batch, cancel in batch, finish batch, resolve pack folder); bridge/Studio tests |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests pass |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; `repick_with_dot_segment_existing_folder_path_skips_conversion`; bridge passes `existing` matched by folder_path. Caveat WR-15 (case folding) |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `decal_conversion.rs` per-map stage; round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max abs deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5` (`services/decal_conversion.rs:45-54`); `build_height_rgba` (`:955`); Rust tests |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows (height bump else displacement) |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100` |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✗ FAILED | WR-07/CR-07/WR-06 closed earlier; 65-15 closes CR-08 (unique increasing batch ids; id-scoped registration/pending/cancel/finish at `commands/decal_conversion.rs:30-118`) and WR-13 (`normalize_pack_folder`/`folder_identity_key`/`pack_folder_key` at `services/decal_conversion.rs:344-392`; `active_folders` key `:63-68`; stored `folder_path` `:1288-1290`). Residual WR-14: `request_cancel` (:95-113) returns at :96-101 whenever `active.get(json_path)` exists, even owned by another batch, skipping the `batches[id]` pending insert (:102-110); a cancelled queued path of batch B starts uncancelled after batch A finishes, writes outputs and moves originals. Cancel boundary tests (`cancel_before_first_move...`, `cancel_mid_move...`, `cancel_after_last_move_before_commit...`, `cancel_from_progress_callback_after_first_stage...`) pass. IN-06..IN-12 informational |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution in `resolve_pack_folder` |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; ladder now 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100 (`progress_callback_sees_monotonic_ladder_ending_at_100`); `cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved`. Pending cancels are batch-scoped (65-12/65-15); cross-batch residual WR-14 tracked in T03.4 |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; trivial-payload retry method=1; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` gallery selection handlers + passing r/h/c picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217` (container, track, accent fill, styled text); view wraps fill in `.physics-paint-background-picker-progress-track` keeping role=progressbar, aria-valuenow and percent width binding; active-path + monotonic filter unchanged; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for the active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✗ FAILED | 65-15 closes CR-08 (batch identity), WR-10 (openDialog guard `:258`, beginDecalConversionBatch guard + late batch finish `:286-291`, converting cancel passes run batch id `:229`, close branch bumps attempt `:246`), WR-11 (guarded `emitTo('main')` `physicPaintBridge.ts:3256-3266` + Studio finally finish `PhysicsPaintStudio.tsx:12289-12296`), WR-12 (progress milestones + watchdog cancel `physicPaintBridge.ts:3223-3235`), WR-13 (normalized folder identity); picker cancel flow tests c11..c18 and 533 picker+Studio tests pass. Residual WR-14: a cancel for the queued path of new batch B is dropped while the same path is active under older batch A, so B's conversion still starts after A finishes. Caveat WR-16: post-import/refresh awaits lack the attempt/open guard |
| T03.5 | Total-failure decal import throws joined errors → status error, selects nothing; partial multi-pack result auto-selects first decal id, returns idle | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288` throws joined errors when decalRefs empty and errors non-empty; picker tests for the error and partial branch |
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
| T05.3 | importDecals rejects non-.json named error, resolves pack folder (parent or grandparent original_quixel_files), passes existing decal_set for folder, adds converted set to imageStore, returns refs | ✓ VERIFIED | `physicPaintBridge.ts:2965-2999` resolves the folder through `resolveDecalPackFolder` (Rust `resolve_decal_pack_folder`), matches existing through `decalFolderMatchKey`, passes `batchId ?? null`; tests `IMPORT DECALS PORT: rejects non-json paths...`, `...matches the existing set through decalFolderMatchKey on a dot-segment stored folder_path and forwards the batch id` pass (WR-03 folder-only caveat; WR-15 case-fold caveat) |
| T05.4 | imageStore decalSets/libraryDecalRefs signals; idempotent addDecalSet; toMceLibraryDecalRefs; validating loadFromLibraryDecalRefs; getById decal branch synthetic ImportedImage project_path=source_path; reset clears both | ✓ VERIFIED | `imageStore.ts` + tests |
| T05.5 | requestImageImport forwards kind image \| audio \| decal (default image) | ✓ VERIFIED | `physicPaintBridge.ts:3199-3203, 3249-3255` (`kind ?? 'image'`, optional batchId only when defined) + tests |
| T06.1 | hydrateReferenceSourceImagesFromLibrary resolves fallback decalRef via assetUrl(source_path) after getById before fallback join; getById synthetic resolves source_path as project_path | ✓ VERIFIED | `physicPaintStore.ts` + tests |
| T06.2 | Picker lists images first then one Diffuse tile per decal ref (thumbnailUrl assetUrl(thumbnail_path), name original_filename); JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id after conversion | ✓ VERIFIED | Picker tests (tile list, routing, auto-select 341-343); CR-03 closed; CR-08 closed (batch ids) — WR-14 can still drop a cancel rather than auto-select; WR-16 caveat |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading result.decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker hydrate fallback | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12266-12324` + tests; `importDecalPacks` now passes `batchId` and finishes the batch in finally |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result with refs loads them returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288` + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets(project.decal_sets ?? []); updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs`, `types/project.ts`; cargo tests compile and pass |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes; ALLOWED_ONE_LANGUAGE pinned size 1 |

**Score:** 47/49 baseline truths verified (0 present, behavior-unverified); 2 failed (T02.5, T03.4).

### Gap-Closure Plan Contract (65-08, 65-09, 65-10)

Gap-closure plans from the earlier round carry their own must-have truths and prohibitions. Regression-checked after the 65-15 changes.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| G08-1 | A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved | ✓ VERIFIED | `complete_after_finalize_with` re-checks cancel before the originals move (`services/decal_conversion.rs:828`) and after all moves before `commit_staged` (`:850`); `move_originals_with` checks before each move (`:766`) and after the loop (`:792`) and restores moved originals in reverse (`:748-754`); `cleanup_staged` restores backups (`:627-640`); tests `cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved`, `cancel_before_first_move_leaves_every_original_in_place`, `cancel_mid_move_restores_already_moved_originals`, `cancel_after_last_move_before_commit_restores_all_outputs_and_originals` pass. Caveats WR-15 (case-fold on case-sensitive volumes), IN-08/IN-09 info |
| G08-2 | A successful re-conversion replaces all seven outputs with the new bytes and deletes every backup it made, leaving no backup or temp files in the pack folder | ✓ VERIFIED | `commit_staged` retries a failed backup removal once and returns leftovers (`:642-656`); `complete_after_finalize_with` logs each leftover backup (`:855-860`); tests `commit_staged_returns_backups_it_could_not_remove`, `complete_after_finalize_success_moves_originals_commits_and_reports_100` pass (IN-04 closed) |
| G08-3 | The originals preflight rejects a duplicate destination basename among the sources to move before any staging write or move, with a named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` folds the destination name case-insensitively (`:705-747`) and errors `decal pack: duplicate original basename {name}`; runs before staging; test `preflight_originals_move_rejects_case_insensitive_duplicate_basenames` passes. Caveat IN-07 (over-rejects on case-sensitive FS; Unicode normalization gap) |
| G08-4 | An existing file inside original_quixel_files still fails closed with the existing named collision error, and a source already inside original_quixel_files stays in place | ✓ VERIFIED | Preflight checks `destination.exists()` with the existing `original_quixel_files already contains` error and skips `source.parent() == Some(originals_dir)`; tests `preflight_originals_move_skips_inside_sources_and_preserves_order`, `preflight_originals_move_rejects_existing_destination` pass |
| G08-5 | move_file refuses to overwrite an existing destination with a named error, and the move rollback restores every already-moved original without ever deleting a pre-existing file | ✓ VERIFIED | `move_file` refuses existing dst (`:678-704`); `copy_file_with_cleanup` removes a failed copy's partial dst (`:658-676`) and move_file removes dst if removing src fails; `move_originals_with` restores moved pairs in reverse; tests `move_file_refuses_to_overwrite_existing_destination`, `copy_file_with_cleanup_removes_partial_destination_on_copy_error`, `move_originals_failure_restores_already_moved_sources` pass (WR-06 closed) |
| G09-1 | A Studio re-render between the start of a reference decal conversion and Cancel leaves the active run reachable: cancel flags the run, unsubscribes, calls cancelDecalImport for the converted json paths, clears the selection, sets importing false, sets status idle and keeps the picker open | ✓ VERIFIED | `activeConversionRef` useRef holder; cancel (`BackgroundAssetPickerView.tsx:210-240`); c11 re-render cancel test passes; converting cancel now passes `run.batchId` (`:229`) |
| G09-2 | A cancelled conversion never refreshes the library or decal listing, never auto-selects a Diffuse tile and never shows an error status, including when cancel lands during the post-conversion refresh window or when the conversion resolves or rejects late | ✓ VERIFIED | `if (run.cancelled) return` after conversion (`:329`) and guarded refresh checks (`:333, :336, :339`), cancelled checks around refresh, error status suppressed when cancelled; c12/c13 tests pass |
| G09-3 | Cancel during conversion clears the importing flag immediately; starting a new import sets importing true again and the stale earlier import resolving later never clears the new import's importing flag | ✓ VERIFIED | `importAttemptRef` token; outer finally clears importing only when the attempt token matches (`:368-370`); tests pass |
| G09-4 | Cancel during the post-conversion refresh window does not re-issue cancelDecalImport, because the convert call already settled and a re-issued cancel would leave a stale pre-cancel in the Rust pending registry | ✓ VERIFIED | `run.conversionInFlight` set false in the finally after the convert settles (`:326`); cancel calls `cancelDecalImport` only when it is true (`:224`); tests pass. CR-08 closed by batch ids |
| G09-5 | The inline conversion progressbar has a visible track, accent fill and styled text defined in physicsPaintStudio.css, and the view wraps the fill in the track element while keeping role=progressbar, aria-valuenow and the percent width binding | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; track wrapper and ARIA kept; tests pass |
| G10-1 | A cancelled conversion outcome breaks the bridge importDecals loop: queued packs are not converted, the cancellation is not recorded as a per-file error, refs already converted are kept, and clearDecalConversionCancels is awaited for every requested path in finally, including on throw | ✓ VERIFIED (mechanism superseded) | 65-15 moved batch registration/teardown out of the bridge into the picker/Studio (`beginDecalConversionBatch` + Studio `finally` `finishDecalConversionBatch`). The observable invariants hold: `importDecals` breaks on `DECAL_CONVERSION_CANCELLED_ERROR` before `errors.push` (`physicPaintBridge.ts:2986`), keeps converted refs, returns null on throw, and never registers/clears batches; Studio `importDecalPacks` finishes the batch in finally even on throw (`PhysicsPaintStudio.tsx:12289-12296`); tests `IMPORT DECALS PORT: a cancelled first outcome breaks the loop with no errors and never finishes the batch`, `... a thrown conversion returns null and never finishes the batch in the main realm`, Studio wiring test pass (WR-09 closed; WR-11 closed) |
| G10-2 | cancel_decal_conversion flags an active conversion and records a pending cancel for a path not yet registered; convert_decal_pack consumes a pending cancel once and returns the named cancelled error before any conversion work; clear_decal_conversion_cancels removes only the named pending entries and never clears an active flag | ✓ VERIFIED (mechanism superseded) | 65-12/65-15 deliberately scoped pending cancels to live batches: legacy `cancel_decal_conversion` flags any active conversion and never inserts pending (`commands/decal_conversion.rs:95-113, 201-206`; test `legacy_request_cancel_without_a_batch_flags_only_active_and_never_records_pending`); `cancel_decal_conversion_in_batch` flags the owning active flag and records pending only for paths registered in the batch; `begin_conversion` consumes a pending entry owned by its batch once and returns `Ok(None)` → `CANCELLED_ERROR` (`:53-56, 157`); `clear_pending_cancels` removes only orphan pending (`:120-130`); registry tests pass. Caveat WR-14: pending insertion is skipped when the path is active under another batch |
| G10-3 | requestImageImport arms its 15 s timeout only for non-decal imports; a decal request resolves through its result event with no fixed deadline so a long conversion still returns and auto-selects the Diffuse tile | ✓ VERIFIED | `physicPaintBridge.ts:3242-3244` arms 15 000 ms only in the non-decal branch; decal branch arms the 60 000 ms progress watchdog (`:3197, :3220-3241`) whose expiry now cancels every requested path; timeout tests pass (WR-12 closed) |
| G10-4 | The cancelled error literal 'decal conversion cancelled' is identical in TS and Rust, pinned by a cross-language test that reads the Rust source, and the bridge compares the outcome error to the TS constant | ✓ VERIFIED | `services/decal_conversion.rs:863` and `decalConversion.ts:8`; cross-language pin test in `decalConversion.test.ts` and `cancelled_error_constant_equals_the_shared_literal`; bridge compares `DECAL_CONVERSION_CANCELLED_ERROR` at `:2986`; tests pass |

**Gap-closure truths (65-08..65-10):** 14/14 verified.

### Gap-Closure Plan Contract (65-11, 65-12, 65-13, 65-14)

Gap-closure plans from the previous round — regression-checked this round.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 65-11.1 | A cancel arriving after the finalize loop restores every pre-existing output byte-for-byte, removes this run's new outputs and leaves no temp or backup files, and no original moves into original_quixel_files | ✓ VERIFIED | `complete_after_finalize_with` (:828) runs `cleanup_staged` and returns `CANCELLED_ERROR`; `cleanup_staged` (:627-640) removes renamed/temp files and restores backups; test `cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved` asserts sentinel outputs byte-equal, empty `original_quixel_files`, no leftovers, no 100 |
| 65-11.2 | A cancel arriving during the originals move restores every already-moved original and rolls back every finalized output; a cancel arriving after all originals moved but before commit_staged restores the originals and the outputs; commit_staged is the durable commit point after which cancel is no longer accepted and progress 100 is reported | ✓ VERIFIED | `move_originals_with` checks cancel before each move (:766) and after the loop (:792), restoring moved pairs; `complete_after_finalize_with` calls `cleanup_staged` on move failure (:844) and rollback+cleanup on the post-move cancel (:850-854); commit (:855-857) then progress 100 (:859); tests `cancel_before_first_move_leaves_every_original_in_place`, `cancel_mid_move_restores_already_moved_originals`, `cancel_after_last_move_before_commit_restores_all_outputs_and_originals`, `complete_after_finalize_success_moves_originals_commits_and_reports_100` pass |
| 65-11.3 | A failed copy fallback in move_file removes the partial destination it created so original_quixel_files never keeps a partial copy | ✓ VERIFIED | `copy_file_with_cleanup` (:658-676) removes dst on copy error and returns the named failed-to-copy error; `move_file` uses it for the fallback (:678-704); test `copy_file_with_cleanup_removes_partial_destination_on_copy_error` passes |
| 65-11.4 | commit_staged retries a failed backup removal once and returns the backup paths it could not remove; the conversion logs each leftover backup without failing | ✓ VERIFIED | `commit_staged` (:642-656) retries once and collects leftovers; `complete_after_finalize_with` logs each leftover via `eprintln!` (:855-860) and still succeeds; test `commit_staged_returns_backups_it_could_not_remove` passes |
| 65-11.5 | preflight_originals_move rejects duplicate destination basenames case-insensitively before any staging write or move with the named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` folds with `to_lowercase` (:705-747) and errors `decal pack: duplicate original basename {name}`; runs before staging; test `preflight_originals_move_rejects_case_insensitive_duplicate_basenames` passes. Caveat IN-07 |
| 65-12.1 | A cancel request for a path that is neither active nor registered in the current batch records nothing, and clear_decal_conversion_cancels removes each named path from both the pending set and the registered batch set without touching active flags, so a late cancel that lands after a batch ends cannot survive and silently cancel the next import of that pack | ✓ VERIFIED (mechanism superseded) | The literal clear-removes-batch-registrations clause was deliberately superseded by 65-15 (prohibition: an unnamed clear may never remove a live batch registration; `finish_decal_conversion_batch` tears down the batch and its pending entries, `finish_batch` :115-118). The observable invariant holds: `request_cancel` records nothing for an unregistered path or a finished batch (tests `late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start`, `late_cancel_after_batch_finish_cannot_recreate_a_pending_cancel`, `request_cancel_for_an_unregistered_path_records_no_pending`), `finish_batch` removes the batch's registration and pending (`finish_batch_is_idempotent_and_only_removes_its_own_registration_and_pending`), and `clear_pending_cancels` only removes orphan pending (:120-130; test `clear_pending_cancels_removes_only_orphan_pending_and_never_touches_active_flags_or_folders`). Caveat WR-14 (pending drop for a registered path active under another batch) tracked under 65-15 truth 1 / T02.5 / T03.4 |
| 65-12.2 | register_decal_conversion_batch registers the requested paths for the batch; the bridge awaits registerDecalConversionBatch before the first convertDecalPack, fails closed on a non-ok registration, and awaits clearDecalConversionCancels in finally without the dead catch | ✓ VERIFIED (mechanism superseded) | 65-15 moved registration to the picker/Studio: `register_decal_conversion_batch` returns the batch id (`commands/decal_conversion.rs:190-195`; registered `lib.rs:967`); Studio `beginDecalConversionBatch` awaits `registerDecalConversionBatch(paths)` and throws non-ok (`PhysicsPaintStudio.tsx:12302-12306`); the picker awaits it and aborts on rejection via the outer catch (`BackgroundAssetPickerView.tsx:285`, test c15); Studio `importDecalPacks` finishes the batch in finally (`:12289-12296`); tests `(c14)`, `(c15)`, Studio wiring test, `decalConversion.test.ts:243-266` pass; bridge no longer registers/clears |
| 65-12.3 | Overlapping conversions of the same pack are refused: begin_conversion returns a named error when the same JSON path is already active or when another active conversion owns the same pack folder, so at most one run owns the output and backup names; finish_conversion removes the active entry only when the flag pointer matches the flag its run began with, so a finished run never removes another run's flag | ✓ VERIFIED | `begin_conversion` (:39-82) errors `conversion already running for {json_path}` (:58-62) and `conversion already running in {folder}` (:63-68); `finish_conversion` (:84-93) removes only on `Arc::ptr_eq`; tests `begin_conversion_refuses_an_already_active_path_with_a_named_error`, `begin_conversion_refuses_a_second_path_in_an_active_folder_until_the_first_finishes`, `begin_conversion_refuses_the_same_folder_through_a_dot_segment_spelling`, `finish_conversion_only_removes_the_owning_flag_and_its_folder_entry` pass. WR-13 closed (normalized folder key); caveat WR-15 (platform case fold on case-sensitive volumes) |
| 65-12.4 | The cancelled error literal stays decal conversion cancelled and the existing cancel and clear commands keep their argument and result shapes | ✓ VERIFIED | `CANCELLED_ERROR = "decal conversion cancelled"` (`services/decal_conversion.rs:863`), TS constant matches; `cancel_decal_conversion(json_path: String) -> Result<(), String>` (:201-206) and `clear_decal_conversion_cancels(paths: Vec<String>) -> Result<(), String>` (:239-244) keep their shapes; test `cancelled_error_constant_equals_the_shared_literal` and cross-language pin pass. Caveat IN-11 (clear is dead machinery) |
| 65-13.1 | A decal import request has a progress-driven inactivity watchdog: it arms a 60 000 ms timer at start, every progress event validated by isDecalConversionProgress whose jsonPath is one of the requested paths clears and re-arms it, and when it fires the request resolves the failed result with the error Decal conversion timed out, so a lost result event cannot leave the picker stuck in converting | ✓ VERIFIED | `DECAL_IMPORT_PROGRESS_WATCHDOG_MS = 60_000` (:3197); `armWatchdog` (:3223-3235) started at :3241; listener validates `isDecalConversionProgress` and `requestedPathSet.has` before re-arming (:3236-3240); expiry sends `cancelDecalConversionInBatch(path, batchId)` for every requested path (legacy cancel without batch) before resolving `failedImageImportResult(operationId, 'Decal conversion timed out')` (:3228-3233); timeout tests pass. WR-12 closed (encode milestones 15/18/90/95/98 at `services/decal_conversion.rs:1168, 1170, 1235, 1237, 1255`) |
| 65-13.2 | Non-decal requests keep their fixed 15 000 ms timeout and message Image import request timed out; a decal watchdog does not reset on an invalid progress payload or on a progress event for a path outside the request; the timer, the progress listener and the result listener are all released in finally | ✓ VERIFIED | Non-decal branch (:3242-3244) sets 15_000 ms and `'Image import request timed out'`; guards at :3237-3238; finally clears timeout, watchdog, `progressUnlisten`, `unlisten` (:3268-3273); tests `REQUEST IMPORT TIMEOUT: decal arms ... image keeps 15 000 ms` pass |
| 65-13.3 | The main-realm result emitter wraps the Tauri emitTo in try/catch so a rejected emit never throws out of the request handler, and the window CustomEvent fallback still dispatches | ✓ VERIFIED | `installPhysicPaintImageImportListener` wraps `emitTo` in try/catch (:3282-3286) then dispatches the window CustomEvent/postMessage fallbacks; test `IMAGE IMPORT LISTENER: a rejected main-realm emitTo is caught, logged and the window CustomEvent fallback still dispatch` passes. WR-11 closed: the child→main request `emitTo` is now guarded too (:3256-3266) |
| 65-14.1 | In the picker reference branch with json paths, after the importDecalPacks availability check and before creating the conversion run, setting status converting, subscribing to progress or calling importDecalPacks, the controller awaits ports.beginDecalConversionBatch with the json paths; a rejected registration falls into the existing outer catch and shows the error status | ✓ VERIFIED | `BackgroundAssetPickerView.tsx:274-278` availability check, `:285` awaits `ports.beginDecalConversionBatch?.(jsonPaths)` before the run (`:296`), converting status (`:306`), subscription (`:307`) and `importDecalPacks` (`:318`); outer catch sets error unless cancelled (`:358-360`); tests (c14), (c15) pass |
| 65-14.2 | While the registration promise is pending the picker status is not converting, converting is false and importDecalPacks has not been called; after it resolves the converting status appears and importDecalPacks receives the json paths; existing conversion tests without the port keep passing because the port is optional | ✓ VERIFIED | Optional port `beginDecalConversionBatch?:` (`:95-97`); pending-state and post-resolve assertions in (c14); 533 picker+Studio tests pass; (c15) covers rejection |
| 65-14.3 | PhysicsPaintStudio imports registerDecalConversionBatch from decalConversion and passes beginDecalConversionBatch in the referencePicker ports, awaiting registerDecalConversionBatch and throwing the result error when not ok | ✓ VERIFIED | `PhysicsPaintStudio.tsx:238` import and `:12302-12306` port `beginDecalConversionBatch` awaiting `registerDecalConversionBatch(paths)`, throwing `new Error(result.error)` on non-ok, returning `result.data`; Studio test `wires beginDecalConversionBatch to registerDecalConversionBatch returning the batch id and adds the finish port` passes |

**Gap-closure truths (65-11..65-14):** 15/15 verified (previously 14/15; 65-12.1 closed).

### Gap-Closure Plan Contract (65-15)

New gap-closure plan verified this round.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 65-15.1 | Every decal batch registration returns a unique positive batch id (first id 1, strictly increasing); registration, pending cancels, cancel and finish are scoped to that id so an old batch's finish never removes a new batch's registration and a late cancel from an old batch never cancels a new batch's conversion (CR-08, PROJ-02). | ✗ FAILED | Batch ids are unique/increasing from 1 (`register_batch` `commands/decal_conversion.rs:30-37`, test `register_batch_assigns_unique_increasing_ids_starting_at_one`); registration/pending/cancel/finish are id-scoped (`finish_batch` :115-118; tests `finishing_an_old_batch_never_removes_a_new_batch_registration_or_cancels_its_pending`, `late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start`, `begin_conversion_consumes_only_a_pending_cancel_owned_by_its_batch`, `finish_batch_is_idempotent_and_only_removes_its_own_registration_and_pending`, `begin_conversion_with_an_unregistered_or_finished_batch_id_returns_ok_none` pass). FAILED on WR-14: `request_cancel` (:95-113) returns at :100 whenever `active.get(json_path)` exists, even when owned by a different batch, skipping the `batches[id]` pending insertion (:102-110) for a path still registered in the calling batch. The plan behavior expects `Some(id)` to set only its owned active flag, otherwise record `pending[json_path] = id` only when `batches[id]` contains the path. A cancel for batch B's queued path P is dropped while P is active under batch A; after A finishes, B's `begin_conversion` starts uncancelled |
| 65-15.2 | Pack-folder exclusivity, existing-set lookup and MceDecalSet.folder_path use one normalized folder identity: fs::canonicalize when the folder resolves, else an absolute lexical normalization resolving . and .. and collapsing separators, case-folded only on macOS/Windows; the bridge resolves the current pack folder through the Rust resolve_decal_pack_folder command and compares with decalFolderMatchKey (WR-13, PROJ-02). | ✓ VERIFIED | `normalize_pack_folder` (`services/decal_conversion.rs:344-366`), `folder_identity_key` (:371-380, lowercases only `cfg!(macos/windows)`), `pack_folder_key` (:385-392); `active_folders` keyed by `folder_identity_key` (`commands/decal_conversion.rs:63-68`); D-04 existing-set compare uses `folder_identity_key` (`services/decal_conversion.rs:1079-1081`); stored `folder_path` normalized (:1288-1290); bridge resolves via `resolveDecalPackFolder` (`physicPaintBridge.ts:2974`) and compares with `decalFolderMatchKey` (:3008-3023); tests `folder_identity_key_normalizes_dot_segments_and_repeated_separators`, `folder_identity_key_resolves_a_symlink_alias_to_the_same_folder`, `folder_identity_key_folds_case_only_on_macos_and_windows`, `repick_with_dot_segment_existing_folder_path_skips_conversion`, `conversion_from_a_dot_segment_json_path_stores_the_normalized_folder_path`, `decalFolderMatchKey normalizes separators and dot segments and folds case only when asked`, `IMPORT DECALS PORT: matches the existing set through decalFolderMatchKey on a dot-segment stored folder_path and forwards the batch id` pass. Caveats WR-15 (platform fold on case-sensitive volumes) and WR-17 (map/thumbnail paths keep raw pack_folder) |
| 65-15.3 | A conversion emits progress at 15 before and 18 after the diffuse lossless encode, 90 before and 95 after the Height lossless encode, and 98 after the finalize loop, giving the ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100; when the 60 000 ms watchdog expires it sends a batch-scoped cancel for every requested path before resolving the 'Decal conversion timed out' failed result (WR-12, PROJ-01). | ✓ VERIFIED | Progress calls at `services/decal_conversion.rs:1168` (15), `:1170` (18), `:1235` (90), `:1237` (95), `:1255` (98); ladder asserted by `progress_callback_sees_monotonic_ladder_ending_at_100`; watchdog expiry (`physicPaintBridge.ts:3223-3235`) loops `cancelDecalConversionInBatch(path, batchId)` for every requested path (legacy `cancelDecalConversion(path)` without batch) before `resolveResult(failedImageImportResult(operationId, 'Decal conversion timed out'))`; `REQUEST IMPORT TIMEOUT` tests pass |
| 65-15.4 | requestImageImport catches a rejected emitTo('main') and returns a failed 'Image import request failed: ...' result without throwing, finishing the registered batch when a batch id was supplied and logging a non-ok finish; the Studio importDecalPacks port finishes its batch in a finally and logs a non-ok finish (WR-11, PROJ-01, PROJ-02). | ✓ VERIFIED | `physicPaintBridge.ts:3256-3266`: try/catch around `emitTo('main', ...)`, awaits `finishDecalConversionBatch(batchId)` and `console.error('Failed to finish decal conversion batch', ...)` on non-ok, returns `failedImageImportResult(operationId, 'Image import request failed: ...')`; Studio `importDecalPacks` wraps `requestImageImport(paths, 'decal', batchId)` in try/finally and finishes the batch (`PhysicsPaintStudio.tsx:12280-12297`); tests `REQUEST IMPORT DISPATCH: a rejected emitTo resolves a failed result, finishes the batch and logs a non-ok finish`, Studio `/wires importDecalPacks to requestImageImport(paths, 'decal', batchId) inside try/finally ... finishes the batch/` pass; caveat IN-12 (duplicate idempotent finish on emit rejection) |
| 65-15.5 | A Cancel during the beginDecalConversionBatch await or the openDialog await aborts the import: the picker closes with importing cleared and importAttemptRef bumped, importImages re-checks open.value and the attempt token after both awaits, a resolved registration after the abort calls finishDecalConversionBatch(batchId) and returns without creating a run, setting converting, subscribing or calling importDecalPacks, and a converting cancel passes the run's batch id to cancelDecalImport (WR-10, PROJ-01). | ✓ VERIFIED | Close branch sets `importing.value = false` and bumps `importAttemptRef` (`BackgroundAssetPickerView.tsx:241-247`); guard after `openDialog` (:258); `beginDecalConversionBatch` awaited into `batchId` (:285) with post-await guard (`:286-291`) finishing the late batch via `ports.finishDecalConversionBatch` and returning before run (:296-305), converting (:306), subscribe (:307) and importDecalPacks (:318); run stores `batchId: batchId ?? null` (:298); converting cancel passes `run.batchId ?? undefined` (:229); Studio begin/finish ports (:12302-12312) and batch-scoped cancel port (:12332-12333); tests (c16), (c17), (c18), c14/c15, Studio wiring test pass. Caveat WR-16: later awaits (importFiles/refreshLibrary/refreshDecalLibrary and the non-reference branch) lack the attempt-token guard |

**Gap-closure truths (65-15):** 4/5 verified; 1 failed (65-15.1).

### Deferred Items

None. Phases 66-68 (reference placement/stamp, projection commit integrity, decal relief/paper grain) do not cover request_cancel's cross-batch pending drop or the remaining warnings; nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304): every Step 7 finding sits in a file git-modified after the prior `verified:` timestamp (2026-12-15T16:12:27Z) — the 13 files changed by the 65-15 commits (2c2645c0c, 3e51e1297, e23753284, 4626d8710, 90371fe7a, 04c0b5271): `app/src-tauri/src/commands/decal_conversion.rs`, `app/src-tauri/src/lib.rs`, `app/src-tauri/src/services/decal_conversion.rs`, `app/src/components/physic-paint/PhysicsPaintStudio.tsx`, `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx`, `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts`, `app/src/lib/decalConversion.ts`, `app/src/lib/decalConversion.test.ts`, `app/src/lib/physicPaintBridge.ts`, `app/src/lib/physicPaintBridge.test.ts`, `app/src/types/physicPaint.ts`, `app/src/types/physicPaint.test.ts` — and WR-14 extends carried-forward gaps (T02.5, T03.4, 65-02 prohibition). So each stays blocking and none is downgraded to advisory. No carried-forward debt marker exists.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (residual caveats) | Substantive; wired from commands; `normalize_pack_folder`/`folder_identity_key`/`pack_folder_key` (:344-392); encode milestones 15/18/90/95/98 (:1168, 1170, 1235, 1237, 1255); normalized `folder_path` (:1288); residual WR-15 platform case fold (:371-380), WR-17 raw map/thumbnail paths (:1174-1176, 1279-1284, 1317), IN-06 stale `#[allow(dead_code)]`, IN-07/IN-08/IN-09 informational |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry (active (flag, owner), pending keyed by batch id, batches map, active_folders, next_batch) | ✓ VERIFIED (residual defect WR-14) | 7 commands registered in `lib.rs:964-970`; `register_batch` (:30-37), `begin_conversion` (:39-82), `finish_conversion` (:84-93), `request_cancel` (:95-113 — WR-14 early return :100), `finish_batch` (:115-118), `clear_pending_cancels` (:120-130); 20 unit tests pass; IN-10 (panic leaks registry entries) |
| `app/src-tauri/src/lib.rs` | Command registration | ✓ VERIFIED | Registers `convert_decal_pack`, `cancel_decal_conversion`, `clear_decal_conversion_cancels`, `register_decal_conversion_batch`, `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch`, `resolve_decal_pack_folder` (:964-970) |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | `default` + `skip_serializing_if` |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, `lib.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src/types/project.ts` | Manifest wire types | ✓ VERIFIED | Mce* types |
| `app/src/types/physicPaint.ts` | Result guards + request batchId | ✓ VERIFIED | `PhysicPaintImageImportRequest.batchId?` accepted only as undefined or safe positive integer; `isMceLibraryImageRef`, decalRefs guards; tests pass |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED (IN-11 info) | `convertDecalPack` sends `batchId ?? null`; `registerDecalConversionBatch` returns `Result<number>`; `cancelDecalConversionInBatch`, `finishDecalConversionBatch`, `resolveDecalPackFolder`; legacy `cancelDecalConversion` and dead `clearDecalConversionCancels` kept; tests pass |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/registration/watchdog | ✓ VERIFIED (residual caveats) | `importDecals` resolves folders via `resolveDecalPackFolder`, matches existing via `decalFolderMatchKey`, passes `batchId ?? null` (:2965-2999); decal 60 s progress watchdog with cancel-on-expiry (:3220-3241); guarded `emitTo('main')` finishing the batch (:3256-3266); residual WR-15 case fold (:3021-3030), IN-12 duplicate finish (:3261-3264), WR-01/03/04 caveats |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four `.physics-paint-background-picker-progress*` rules |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Reference picker controller + progressbar + batch id + abort guards | ✓ VERIFIED (residual caveat) | `ConversionRun.batchId`; guards after openDialog (:258) and beginDecalConversionBatch (:286-291, late batch finish); close branch importing false + attempt bump (:244-246); converting cancel passes batch id (:229); tests c11-c18 pass; caveat WR-16 (later awaits unguarded :331-355), WR-02 |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | referencePicker ports: `importDecalPacks` try/finally finish (:12280-12297), `beginDecalConversionBatch` returns `result.data` (:12302-12306), finish port (:12309-12312), cancel port batch-scoped (:12332-12333); import line (:238); WR-01/WR-05/IN-12 caveats |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | buildMceProject / hydrateFromMce |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 duplicate URL note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` with `batchId: batchId ?? null` | ✓ WIRED | Registered in `lib.rs:964`; tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `register_decal_conversion_batch` returning `Result<number>` | ✓ WIRED | Registered in `lib.rs:967`; `decalConversion.test.ts:243-266`; Studio `beginDecalConversionBatch` (:12302-12306) |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `cancel_decal_conversion_in_batch` and `finish_decal_conversion_batch` | ✓ WIRED | Registered in `lib.rs:968-969`; `decalConversion.test.ts:268-311`; Studio cancel port (:12332-12333) and finally finish (:12289-12296); picker abort finish (:286-291) |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `resolve_decal_pack_folder` | ✓ WIRED | Registered in `lib.rs:970`; `decalConversion.test.ts:313-330`; bridge importDecals (:2974) |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | legacy `cancel_decal_conversion` / `clear_decal_conversion_cancels` | ✓ WIRED (legacy) | Shapes unchanged; cancel is the no-batchId fallback in Studio (:12333); clear has no production caller (IN-11) |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` + `pack_folder_key` + `folder_identity_key` | ✓ WIRED | Service call + shared literal pin; normalized folder key passed to `begin_conversion` |
| `commands/decal_conversion.rs` | `lib.rs` | generate_handler all seven decal commands | ✓ WIRED | Compiles; handler list updated (:964-970) |
| `lib/decalConversion.ts` | Rust service | subscribe `decal-conversion-progress` | ✓ WIRED | Event payload validated; progress ladder tests pass |
| `lib/physicPaintBridge.ts` | `components/physic-paint/PhysicsPaintStudio.tsx` → main realm | `requestImageImport(paths, 'decal', batchId)` payload `batchId` only when defined → `applyPhysicPaintImageImportRequest` → `importDecals(paths, batchId)` → `convertDecalPack(filePath, existing, batchId ?? null)` | ✓ WIRED | `physicPaintBridge.ts:3249-3255`, `types/physicPaint.ts` guard, `physicPaintBridge.ts:2965-2999`; tests `REQUEST IMPORT: requestImageImport forwards kind decal and batchId on a decal request, defaults to image without batchId`, `IMPORT DECAL HANDLER: forwards a valid batchId to importDecals` pass |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | guarded `emitTo('main')` catch awaits `finishDecalConversionBatch(batchId)` and logs non-ok | ✓ WIRED | `:3256-3266`; test `REQUEST IMPORT DISPATCH: a rejected emitTo resolves a failed result, finishes the batch and logs a non-ok finish` passes |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | watchdog expiry cancels every requested path before resolving timeout | ✓ WIRED | `:3223-3235`; timeout tests pass |
| `BackgroundAssetPickerView.tsx` | `PhysicsPaintStudio.tsx` | `beginDecalConversionBatch` port awaited before converting/subscribing/importDecalPacks; post-await abort calls `finishDecalConversionBatch` port | ✓ WIRED | `BackgroundAssetPickerView.tsx:285-291`; Studio ports :12302-12312; tests (c14), (c15), (c16), (c17), (c18), Studio wiring test pass |
| `BackgroundAssetPickerView.tsx` | `PhysicsPaintStudio.tsx` | `importDecalPacks(jsonPaths, batchId)` → Studio try/finally finish | ✓ WIRED | `:318`; Studio :12280-12297; cancel passes batch id (`:229`) |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | `referencePicker` begin/finish/cancel ports | ✓ WIRED | Import line :238; batch-scoped cancel with legacy fallback (:12332-12333) |
| `PhysicsPaintStudio.tsx` | main realm | `requestImageImport(paths, 'decal', batchId)` → watchdog timeout error thrown by `importDecalPacks` | ✓ WIRED | `PhysicsPaintStudio.tsx:12282-12284` throws on !ok / error; picker leaves converting with error status unless cancelled |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | `encode_lossless_webp` method 6 primary, method 1 retry; follows WebPLosslessCodec |
| `BackgroundAssetPickerView.tsx` | `physicsPaintStudio.css` | progress classes styled by four rules | ✓ WIRED | CSS rules verified |
| `BackgroundAssetPickerView.tsx` | `lib/physicPaintBridge.ts` | importDecalPacks vs importFiles routing | ✓ WIRED | JSON → decal kind, image → importFiles |
| `PhysicsPaintStudio.tsx` | `stores/physicPaintStore.ts` | handleConfirmReferencePicker decalRefs fallback | ✓ WIRED | decalRefs passed |
| `usePhysicsPaintLaunchIntegration.ts` | `stores/imageStore.ts` | loadFromLibraryDecalRefs then both hydrations | ✓ WIRED | Load order tests pass |
| `stores/physicPaintStore.ts` | `stores/imageStore.ts` | resolveReferenceSourceAssetUrls getById + fallback decalRefs | ✓ WIRED | Duplicate URL push per IN-01 |
| `stores/projectStore.ts` | `stores/imageStore.ts` | buildMceProject / hydrateFromMce | ✓ WIRED | Tests pass |
| `services/project_io.rs` | `models/project.rs` | serde round-trip `decal_sets` | ✓ WIRED | Tests pass |
| `stores/imageStore.ts` | `lib/mceDecalSets.ts` | loadFromMceDecalSets → readMceDecalSets | ✓ WIRED | Fail closed |
| `types/project.ts` | `models/project.rs` | mirror + mceFieldContract pins | ✓ WIRED | Test passes |
| `types/physicPaint.ts` | `lib/physicPaintBridge.ts` | result shapes + decal port guards + request batchId guard | ✓ WIRED | Tests pass |
| `lib/physicPaintBridge.ts` | `stores/imageStore.ts` | addDecalSet / toMceLibraryDecalRefs | ✓ WIRED | Tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Decal set result after conversion | `decal_set` from Rust service | File decode + WebP encode of pack maps | Yes | ✓ FLOWING |
| `imageStore.decalSets` / `libraryDecalRefs` | addDecalSet from bridge importDecals | Rust `MceDecalSet` | Yes | ✓ FLOWING |
| Picker reference gallery | `buildGalleryEntries(decalRefs)` | manifest/library decal refs via assetUrl | Yes | ✓ FLOWING |
| Batch registration | picker `beginDecalConversionBatch(jsonPaths)` → Studio `registerDecalConversionBatch` → Rust `batches[batch_id]` | IPC through typed safeInvoke | Yes | ✓ FLOWING (batch id on the picker run; WR-14 pending loss when active under another batch) |
| Batch id propagation | picker `run.batchId` → `importDecalPacks(jsonPaths, batchId)` → `requestImageImport` `payload.batchId` → main realm → bridge `convertDecalPack(..., batchId)` | End-to-end typed chain | Yes | ✓ FLOWING |
| Progress percent | `decal-conversion-progress` events → `status.percent` → track/fill width | Rust emit + TS listener + encode milestones | Yes | ✓ FLOWING (drives the 60 s watchdog) |
| Cancel signal | `cancel()` → `ports.cancelDecalImport(paths, batchId)` → `cancel_decal_conversion_in_batch` → `request_cancel` | UI event | Yes | ⚠️ FLOWING with defect: WR-14 early return drops pending for a registered path active under another batch |
| Watchdog timeout cancel | watchdog expiry → `cancelDecalConversionInBatch(path, batchId)` for every requested path → `request_cancel` | Timer in requestImageImport | Yes | ✓ FLOWING |
| Manifest `decal_sets` | `imageStore.toMceDecalSets()` → `buildMceProject` | store decal states | Yes | ✓ FLOWING |
| Reopen hydration | `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 duplicate URL) | ✓ FLOWING |
| Stored map/thumbnail paths | `map_path` / `thumb_dest` from raw `pack_folder` | filesystem resolution | Yes (raw spelling) | ✓ FLOWING (WR-17 caveat: raw spelling while folder_path is canonical) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Rust decal converter + rollback + cancel boundary + batch registry + folder identity + progress ladder + sips + determinism | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion` | lib unittests 79 passed, 0 failed (207 filtered out, 57.01s); other targets 0 matched | ✓ PASS |
| Targeted vitest (decalConversion, physicPaintBridge, types/physicPaint) | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts` | 3 files passed; 297 passed, 1 skipped (298) in 9.41s | ✓ PASS |
| Targeted vitest (picker, Studio) | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | 2 files passed; 533 passed in 2.92s | ✓ PASS |
| Type check | `pnpm --filter efx-motion-editor exec tsc --noEmit` | exit 0 | ✓ PASS |
| Rust check | `cargo check --manifest-path app/src-tauri/Cargo.toml` | exit 0 (0.55s) | ✓ PASS |
| Decision coverage gate | `gsd_run query check.decision-coverage-verify .planning/phases/65-... 65-CONTEXT.md` | exit 0; 17/17 honored, not_honored [] | ✓ PASS |
| Debt-marker scan on the 13 phase-changed files | `grep -nE 'TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER' ...` | zero debt markers; only pre-existing unrelated `AQUARELLE_PLACEHOLDER_MAX_BYTES` identifiers in `PhysicsPaintStudio.tsx` (not phase-related) | ✓ PASS |
| Disabled/placeholder scan on phase-changed files | `grep -nE 'unimplemented!\|todo!\|#\[ignore\]\|it\.skip\|describe\.skip\|test\.skip\|not yet implemented\|coming soon' ...` | only pre-existing `it.skip` at `physicPaintBridge.test.ts:4191` (unrelated close-native-paint-window test); no new disabled tests | ✓ PASS |
| Dependency manifest change check | `git diff --name-only 2e1d4a6bd..HEAD -- '*package.json' '*pnpm-lock.yaml' '*Cargo.toml' '*Cargo.lock'` and `git diff --name-only 490a12421..HEAD -- ...` | empty | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06, 65-09, 65-10, 65-12, 65-13, 65-14, 65-15 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select verified (CR-03 closed). T03.4 cancel-related truth still failed (WR-14 residual) and is tracked in gaps; WR-16 warning noted |
| PROJ-02 | 65-01, 65-02, 65-03, 65-04, 65-05, 65-06, 65-07, 65-08, 65-09, 65-10, 65-11, 65-12, 65-13, 65-14, 65-15 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified; residual cancel/registration defect (WR-14) is a plan-truth/prohibition failure tracked in gaps, not a core conversion failure; WR-15/WR-17 warnings noted |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-11, 65-15 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter (65-01..65-15 included).

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate checks decision coverage, not behavioral correctness; the open code-review findings still fail specific truths and prohibitions.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal_conversion` filter 79 passed (up from 65 last round; includes the 65-15 batch-id registry, old-batch finish/cancel isolation, pending ownership, unregistered/finished batch refusal, orphan-only clear, folder identity dot-segment/symlink/case tests, progress ladder 15/18/90/95/98); vitest 5 phase test files 830 passed, 1 skipped (297 + 533; includes c16/c17/c18 picker tests, Studio batch-id/finish-port test, bridge dispatch-finish and batchId forwarding tests, decalConversion batch seams, physicPaint batchId guard tests) |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (1) at `physicPaintBridge.test.ts:4191` unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, sips dimensions, event payloads, selection state, error names, timer scheduling, id scoping) |
| Flaky | None observed in the targeted runs |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor |
| Coverage gap | No test exercises request_cancel when the path is active under another batch while the calling batch has a registered pending path (WR-14); no test probes case-sensitive-volume folder collisions (WR-15); no test covers close during post-import/refresh awaits (WR-16); no test asserts canonical map/thumbnail paths for dot-segment/symlink JSON paths (WR-17) |
| Verdict | PASS (with noted coverage gaps) |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce | ✓ VERIFIED | Outputs written in pack folder; manifest absolute paths only |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave partial output, moved original or manifest record after cancel/failure | ✗ VIOLATED | CR-07/WR-07/WR-06/CR-08/WR-13 fixed; residual WR-14: request_cancel (commands/decal_conversion.rs:100) drops batch B's pending cancel for path P while P is active under batch A, so the cancelled queued pack starts uncancelled after A finishes and moves originals. WR-15/WR-17 caveats |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | Duplicate basenames rejected at preflight, move_file refuses existing dst, rollback restores without deleting; copy cleanup removes failed partial dst |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✓ VERIFIED | `run.cancelled` set on the run and checked after every await (`:329, :333, :336, :339`); c12/c13 tests pass. WR-16 caveat applies to non-conversion (image-only/non-reference) imports |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✓ VERIFIED | Cancel keeps picker open at idle, unsubscribes, clears importing immediately; WR-10 closed (cancel during registration/dialog awaits aborts and finishes the late batch); CR-08 closed (batch ids). Caveat WR-16 (close during later awaits lacks guard) |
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
| 65-08 | Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion | ✓ VERIFIED | Single-run exclusivity (`begin_conversion` :39-82) and backup-aware rollback; cancel boundary tests assert sentinel outputs restored byte-for-byte and originals restored; caveats WR-15 (platform case fold) and WR-14 (only when a cancel is dropped; the rollback itself preserves) |
| 65-08 | Never overwrite an existing file inside original_quixel_files | ✓ VERIFIED | `preflight_originals_move` fails closed on existing destination; `move_file` refuses existing dst; tests pass |
| 65-08 | Never write any staging temp or renamed output when the originals preflight fails | ✓ VERIFIED | Preflight runs before any staging; test passes |
| 65-08 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-09 | Never let a render body re-execution reset the active conversion run handle to null | ✓ VERIFIED | `useRef` holder survives re-renders; c11 test passes |
| 65-09 | Never let a cancelled conversion refresh the library, assign listings, select a tile or show an error status | ✓ VERIFIED | `run.cancelled` checks after awaits; tests pass |
| 65-09 | Never leave importing true after cancel during conversion | ✓ VERIFIED | cancel sets `importing.value = false`; outer finally token-gated; tests pass |
| 65-09 | Never re-issue cancelDecalImport after the convert call has settled | ✓ VERIFIED | `conversionInFlight` false after settle gates re-issue; tests pass |
| 65-09 | Never change the role=progressbar ARIA attributes or the percent width binding | ✓ VERIFIED | role, aria-valuemin/max/now and percent width preserved; tests pass |
| 65-09 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-10 | Never record a cancelled pack as a per-file error or continue to the next queued path | ✓ VERIFIED | Bridge breaks on cancelled error before `errors.push` (`physicPaintBridge.ts:2986`); tests pass |
| 65-10 | Never leave a pending cancel registered after a batch ends | ✓ VERIFIED | WR-11 closed: guarded `emitTo('main')` finishes the batch on dispatch failure (`physicPaintBridge.ts:3256-3266`), the picker aborts during registration and finishes the late batch (`BackgroundAssetPickerView.tsx:286-291`; Studio port `:12309-12312`), and Studio `importDecalPacks` finishes the batch in finally (`PhysicsPaintStudio.tsx:12289-12296`); `finish_batch` removes the batch's registration and every pending owned by it (`commands/decal_conversion.rs:115-118`; test `finish_batch_is_idempotent_and_only_removes_its_own_registration_and_pending`); legacy clear never touches a live pending (`:120-130`, test) |
| 65-10 | Never arm a fixed timeout for a decal import request | ✓ VERIFIED | No fixed decal deadline; bounded by the 60 s progress watchdog (65-13) |
| 65-10 | Never let clear_decal_conversion_cancels clear an active cancel flag | ✓ VERIFIED | `clear_pending_cancels` only removes orphan pending (`:120-130`); never touches active flags, folder ownership or live batches; registry tests pass |
| 65-10 | Never consume a pending cancel more than once | ✓ VERIFIED | `pending.remove(json_path)` (:54); registry tests pass |
| 65-10 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-11 | Never let a cancel after the finalize checkpoint leave originals moved, backups deleted or pre-existing outputs overwritten | ✓ VERIFIED | `complete_after_finalize_with` cancel checks + rollback; `cancel_after_finalize...`, `cancel_after_last_move_before_commit...` tests pass; caveats WR-14/WR-15 |
| 65-11 | Never leave a partial destination in original_quixel_files when fs::copy fails | ✓ VERIFIED | `copy_file_with_cleanup` removes dst; test passes |
| 65-11 | Never treat a cancel accepted after commit_staged as a rollback | ✓ VERIFIED | No cancel check after `commit_staged` (:855-857); progress 100 reported; success test passes |
| 65-11 | Never remove or overwrite a pre-existing output during rollback | ✓ VERIFIED | `cleanup_staged` restores backups; sentinel byte-for-byte assertions pass; caveat WR-15 |
| 65-11 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-12 | Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended | ✓ VERIFIED | Pending is inserted only for batches[id]-registered paths (`request_cancel` :102-110) and removed with its batch by `finish_batch` (:115-118); late cancels for a finished/unregistered batch record nothing (`late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start`, `late_cancel_after_batch_finish_cannot_recreate_a_pending_cancel`); legacy cancel never inserts pending; `clear_pending_cancels` removes only orphan pending. WR-14 is a dropped live pending, not a retained ended-batch pending |
| 65-12 | Never let two conversions of the same pack path or pack folder run at the same time | ✓ VERIFIED | `begin_conversion` refuses active path/folder (:58-68); tests pass; WR-13 closed (normalized folder key); caveat WR-15 case fold |
| 65-12 | Never let a finished conversion remove another run's active flag | ✓ VERIFIED | `finish_conversion` `Arc::ptr_eq` (:84-93); test passes |
| 65-12 | Never let clear_decal_conversion_cancels clear an active flag or an active folder entry | ✓ VERIFIED | `clear_pending_cancels` touches only orphan pending; test passes |
| 65-12 | Never swallow a clearDecalConversionCancels rejection with a dead catch | ✓ VERIFIED | Bridge no longer calls clear; Studio finally awaits `finishDecalConversionBatch` and logs non-ok results; no dead catch exists |
| 65-12 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-13 | Never let a decal import request wait without a bounded inactivity watchdog | ✓ VERIFIED | 60 000 ms watchdog armed and re-armed on validated requested-path progress; test passes; WR-12 closed (encode milestones 15/18/90/95/98; expiry cancels every requested path) |
| 65-13 | Never reset the decal watchdog on an invalid progress payload or a path outside the requested paths | ✓ VERIFIED | Guards at `physicPaintBridge.ts:3237-3238`; test passes |
| 65-13 | Never change the image request 15 000 ms timeout or its error message | ✓ VERIFIED | Non-decal branch `:3242-3244`; test passes |
| 65-13 | Never let a rejected emitTo reject the request handler or skip the window fallback event | ✓ VERIFIED | Main-realm result emitter try/catch (`:3282-3286`), fallback dispatches; test passes; child→main request emitTo now guarded too (:3256-3266) |
| 65-13 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-14 | Never set converting status or call importDecalPacks before beginDecalConversionBatch resolves | ✓ VERIFIED | Await `:285` precedes converting `:306` and importDecalPacks `:318`; (c14) passes |
| 65-14 | Never call beginDecalConversionBatch without the json paths only | ✓ VERIFIED | Passes `jsonPaths` (`:270-271`, `:285`); (c14) verifies json paths only |
| 65-14 | Never ignore a non-ok registerDecalConversionBatch result in the Studio port | ✓ VERIFIED | Throws `new Error(result.error)` at `PhysicsPaintStudio.tsx:12304`; Studio wiring test passes |
| 65-14 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-15 | Never let an unnamed clear or a legacy cancel remove a live batch's registration or record a pending cancel for a batch it does not own | ✓ VERIFIED | `clear_pending_cancels` removes only orphan pending and never removes `batches` entries (:120-130; tests `clear_pending_cancels_removes_only_orphan_pending_and_never_touches_active_flags_or_folders`, `clear_pending_cancels_leaves_a_live_batch_registration_able_to_take_a_pending_cancel`); legacy `cancel_decal_conversion` passes `None` and never records a pending cancel (`:201-206`, test `legacy_request_cancel_without_a_batch_flags_only_active_and_never_records_pending`); `request_cancel(Some(id))` flags only the owner matching Some(id) (:96-99) |
| 65-15 | Never key active_folders, the D-04 existing-set compare or MceDecalSet.folder_path on an unnormalized raw path string | ✓ VERIFIED | `active_folders` keyed by `folder_identity_key` (`commands/decal_conversion.rs:63-68`); D-04 compare uses `folder_identity_key` (`services/decal_conversion.rs:1079-1081`); `folder_path` stores `normalize_pack_folder` (:1288-1290); dot-segment/symlink/case tests pass. Caveats WR-15 (platform-based case fold) and WR-17 (map/thumbnail paths raw) |
| 65-15 | Never leave a decal batch registered when requestImageImport dispatch fails or when the picker aborts during the registration await | ✓ VERIFIED | Guarded `emitTo('main')` catch finishes the batch (`physicPaintBridge.ts:3256-3266`; test `REQUEST IMPORT DISPATCH...`); picker post-registration abort finishes the late batch (`BackgroundAssetPickerView.tsx:286-291`; (c16)); Studio finish port (`PhysicsPaintStudio.tsx:12309-12312`); Studio finally finishes (`:12289-12296`) |
| 65-15 | Never resolve the decal watchdog timeout without sending a cancel for every requested path | ✓ VERIFIED | Timeout callback loops `cancelDecalConversionInBatch(path, batchId)` (or legacy `cancelDecalConversion(path)`) for every requested path before `resolveResult` (`physicPaintBridge.ts:3225-3234`); timeout tests pass |
| 65-15 | Never start a conversion run from a closed picker or after the attempt token was bumped | ✓ VERIFIED | Guards after `openDialog` (`:258`) and after `beginDecalConversionBatch` (`:286-291`); close branch bumps `importAttemptRef` (`:246`); converting cancel bumps it (`:238`); tests (c16)/(c17) pass |
| 65-15 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `commands/decal_conversion.rs` | 95-113 (early return :100) | WR-14: `request_cancel` early return drops a batch-scoped pending cancel when the path is active under another batch (review disposition open) | 🛑 Blocker | Fails 65-15 truth 1; keeps T02.5, T03.4 and the 65-02 prohibition failed: a cancelled queued pack converts uncancelled and moves originals |
| `services/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 368-380; 3004-3030 | WR-15: platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes (review disposition open) | ⚠️ Warning | False exclusivity refusal or wrong existing-set match on case-sensitive volumes |
| `BackgroundAssetPickerView.tsx` | 331-355 | WR-16: WR-10 picker abort guard does not cover the post-import/refresh awaits (review disposition open) | ⚠️ Warning | Stale state write after close during image-only / non-reference imports |
| `services/decal_conversion.rs` | 1068, 1174-1176, 1279-1284, 1317 | WR-17: `folder_path` normalized but persisted map and thumbnail paths keep the raw `pack_folder` (review disposition open) | ⚠️ Warning | Identity/path inconsistency for dot-segment/symlink JSON paths |
| `lib/decalConversion.ts` + `commands/decal_conversion.rs` + `lib.rs` | 99-104; 120-130, 235-244; 966 | IN-11: dead `clear_decal_conversion_cancels` machinery and stale doc comment (review disposition open) | ℹ️ Info | Dead seam and misleading doc comment |
| `lib/physicPaintBridge.ts` + `PhysicsPaintStudio.tsx` | 3256-3265; 12289-12296 | IN-12: duplicate `finishDecalConversionBatch` on the emit-rejection path (review disposition open) | ℹ️ Info | Harmless idempotent double IPC |
| `services/decal_conversion.rs` | `#[allow(dead_code)]` on `complete_after_finalize_with` | IN-06 stale attribute (unchanged, open) | ℹ️ Info | Misleading attribute |
| `services/decal_conversion.rs` | 705-747 | IN-07 case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps (unchanged, open) | ℹ️ Info | False preflight error on Linux; NFD collision caught later |
| `services/decal_conversion.rs` | 748-754 | IN-08 `restore_moved_originals` silently swallows restore failures (unchanged, open) | ℹ️ Info | Left-behind originals unreported |
| `services/decal_conversion.rs` | `original_quixel_files` dir on mid-move cancel | IN-09 empty `original_quixel_files` directory left behind on a mid-move cancel (unchanged, open) | ℹ️ Info | Empty folder left on cancel |
| `commands/decal_conversion.rs` | 144-184 | IN-10 a panic inside conversion leaks the active path and folder entries in the global registry (unchanged, open) | ℹ️ Info | Later conversions refused until restart |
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
| `commands/decal_conversion.rs` tests | tests | Coverage gap: no test exercises request_cancel with an active owner from another batch and a registered pending path (WR-14), nor case-sensitive-volume folder collisions (WR-15), close-during-post-import awaits (WR-16) or canonical map/thumbnail paths on dot-segment/symlink JSON paths (WR-17) | ⚠️ Warning | New defects uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX` in the 13 phase-changed files (the `PLACEHOLDER` grep hits are the pre-existing unrelated `AQUARELLE_PLACEHOLDER_MAX_BYTES` constant in `PhysicsPaintStudio.tsx`, not a debt marker). No stub implementations (`unimplemented!`, `todo!`, `#[ignore]`, placeholder copy) found in phase-changed files. No dependency manifest changes. Prior findings CR-01..CR-08, WR-06..WR-13 and IN-04/IN-05 are fixed in code and tests (CR-06 single-batch and CR-08 cross-batch both closed); `65-REVIEW-DISPOSITION.md` still records all 37 rows as `open` (rows preserved by the disposition gate and not re-triaged after the edits). New findings WR-14, WR-15, WR-16, WR-17, IN-11 and IN-12 remain open.

### Human Verification Required

Even though overall status is `gaps_found` (precedence over human_needed), the following live UI checks remain outstanding for this UI-hinted phase:

1. **Reference picker PNG/JPEG import**
   **Test:** Open the Photo Reference picker, pick a PNG and separately an RGBA PNG/JPEG, confirm. Also close the picker while a pending image import is still running, then reopen it.
   **Expected:** Tile imports into project image library, becomes the placed reference, alpha honored; Confirm emits exactly one id; a second pick replaces the first; tap clears. After the close-during-import test, the reopened picker's listings/status must not be clobbered by the stale import (WR-16 currently allows the stale write).
   **Why human:** Visual placement, alpha appearance and live picker flow cannot be verified programmatically.

2. **Decal conversion live flow**
   **Test:** Pick a Quixel pack JSON in the reference dialog; observe conversion progress; wait for the Diffuse tile to appear and auto-select; Confirm.
   **Expected:** A styled inline progressbar (track, accent fill, percent text) is visible during conversion and progresses through the new milestones (15/18/90/95/98); after success the Diffuse tile is auto-selected and one Confirm sets the reference source.
   **Why human:** Visual progressbar appearance and live picker flow cannot be verified programmatically (CSS presence and auto-select are verified in code/tests).

3. **Cancel during conversion and during batch registration**
   **Test:** Start a decal conversion (single and multi-pack), press Cancel while it runs; also press Cancel during the short window after confirming before the converting state appears; then re-import the same pack right after cancelling a still-running conversion and cancel the retry; also try two overlapping conversions of the same pack.
   **Expected:** Picker returns to idle, no refresh/auto-select/error status, conversion stops, queued packs do not convert, picker never stuck importing/converting. Fixed this round: cancel during the registration await closes the picker and finishes the late batch (WR-10); a failed request dispatch releases the batch (WR-11); cancel after the post-finalize checkpoint is honored; batch ids isolate overlapping retries (CR-08); the watchdog cancels server work (WR-12). Expected to FAIL residual WR-14: when the retry is cancelled while the first conversion of the same path is still active in Rust, the retry's pending cancel is dropped and the retry can start uncancelled once the first finishes (writing outputs and moving originals).
   **Why human:** Real-time cancellation, queue drain and timing windows cannot be checked with grep.

4. **Long conversion**
   **Test:** Convert a real high-resolution pack whose lossless encode stages take longer than 60 s (8K).
   **Expected:** CR-03 closed: no 15 s timeout. WR-12 closed: progress at 15/18/90/95/98 during the long encodes resets the 60 s watchdog so a healthy conversion completes; if the watchdog does fire, the picker shows "Decal conversion timed out" and the Rust conversion is cancelled (no outputs/originals moved).
   **Why human:** Timing depends on real hardware/pack.

5. **Reopen and missing asset**
   **Test:** Save the project, reopen, and remove one converted decal Diffuse file on disk, then reopen again.
   **Expected:** Reopened doc shows the reference from the manifest by absolute path; missing file shows the existing missing state (no crash, no fallback path).
   **Why human:** Reopen and missing-state presentation are visual.

6. **Re-conversion and cancel boundary safety**
   **Test:** Re-convert a pack with pre-existing outputs and cancel after finalize / mid-move / after the last move; convert a pack whose sources share a case-folded basename; simulate a failed copy fallback; attempt two overlapping conversions of the same pack via a symlinked/dot-segment path spelling; try two distinct pack folders that differ only by letter case on a case-sensitive APFS volume.
   **Expected:** Pre-existing converted outputs are restored byte-for-byte and originals are never overwritten/deleted (CR-04/CR-05/WR-06/WR-07/CR-07/CR-08 closed for identical normalized folder keys); duplicate case-folded basenames are rejected up front; a failed copy leaves no partial file; dot-segment/symlink spellings of one folder resolve to one identity (WR-13 closed). Expected to FAIL edge cases: WR-15 — case-differing folders on a case-sensitive APFS volume collapse to one key (false exclusivity refusal or wrong existing-set match); WR-17 — a dot-segment/symlink JSON path stores a canonical `folder_path` but raw-spelled `maps.*.path`/`thumbnail_path`.
   **Why human:** Destructive filesystem edge cases and timing.

7. **Picker keyboard and focus (pre-existing)**
   **Test:** Navigate the reference picker with the keyboard only; close it and check focus restoration.
   **Expected:** Tiles are focusable/selectable with Enter/Space, initial focus lands on a control in the picker, focus returns to the dialog opener.
   **Why human:** Visual/keyboard behavior; UI-review BLOCKER pre-dates Phase 65 (present at base commit `e58305d57`).

### Gaps Summary

Phase 65 still delivers the full conversion pipeline and reference-import plumbing: Rust decal conversion with Diffuse/Specular/Gloss/AO/Normal/Height, colorSpace recording, OpenGL green-up storage, deterministic lossless WebP output, fail-closed parsing, dual-language manifest `decal_sets`, absolute-path library references, reopening hydration and missing state, picker single-select and one-id Confirm. All 3 requirements remain satisfied and decision coverage is 17/17. Fresh evidence this round: Rust `decal_conversion` filter 79 passed, 0 failed; targeted vitest 830 passed, 1 skipped across the 5 phase test files; `tsc --noEmit` exit 0; `cargo check` exit 0; decision coverage 17/17.

The third gap-closure round (65-15) closed the previous round's blockers:
- CR-08 (critical): batch registration now carries unique strictly increasing ids; registration, pending cancels, cancel and finish are scoped to the batch id (`register_batch`/`begin_conversion`/`request_cancel`/`finish_batch`), and the picker/Studio/request path thread the id end to end; an old batch's finish/cancel can no longer remove or cancel a new batch.
- WR-10: the picker re-checks `open` and the attempt token after `openDialog` and `beginDecalConversionBatch`, finishes a late-resolved batch and aborts before creating a run; the close branch bumps the attempt token; a converting cancel passes the run's batch id.
- WR-11: `emitTo('main')` is guarded and finishes the registered batch on rejection; Studio `importDecalPacks` finishes the batch in a finally; the picker finishes the late batch on abort.
- WR-12: lossless encode progress milestones 15/18/90/95/98 widen the watchdog coverage, and watchdog expiry sends a batch-scoped cancel for every requested path before resolving.
- WR-13: one normalized pack-folder identity (`normalize_pack_folder`/`folder_identity_key`/`pack_folder_key`) backs exclusivity, the D-04 existing-set compare, stored `folder_path` and the bridge `decalFolderMatchKey` via `resolve_decal_pack_folder`.
This closes the carried-forward gaps 65-10 prohibition, 65-12 truth 1 (65-12.1, with the literal clear-registration mechanism clause deliberately superseded by 65-15's batch-id-scoped `finish_decal_conversion_batch`) and the 65-12 prohibition. Gap-closure counts: 65-08..65-10 14/14; 65-11..65-14 15/15 (was 14/15); 65-15 4/5.

The phase stays `gaps_found` (baseline score 47/49) because of one residual defect:
- WR-14 (warning, but blocking): `request_cancel` returns early at `commands/decal_conversion.rs:100` whenever the path is active under any owner, so a batch-scoped cancel for batch B's registered queued path is dropped while that path is active under batch A. After A finishes, B's `begin_conversion` finds no pending entry and starts the conversion uncancelled — a cancelled pack converts, writes outputs and moves originals into `original_quixel_files`. This keeps 65-02 T02.5, 65-03 T03.4 and the 65-02 prohibition failed and fails 65-15 truth 1 (the plan behavior requires falling through to the `batches[id]` pending insertion when the calling batch owns the path). Fix: return early only after flagging the active flag owned by the calling batch; otherwise fall through to the pending insertion; add the regression test described in the gaps frontmatter.

Non-blocking findings from the deep review of the 65-15 diff: WR-15 (platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes), WR-16 (picker abort guard does not cover the post-import/refresh awaits), WR-17 (map/thumbnail paths keep the raw `pack_folder` while `folder_path` is normalized), IN-11 (dead `clear_decal_conversion_cancels` machinery and stale doc comment), IN-12 (duplicate idempotent `finishDecalConversionBatch` on emit rejection).

All findings sit in files git-modified after the prior verification timestamp (2026-12-15T16:12:27Z), and WR-14 extends carried-forward gaps, so the convergence evidence gate keeps them blocking (no advisory items). The structured `gaps` frontmatter is ready for `/gsd-plan-phase --gaps`.

---

_Verified: 2026-12-15T17:24:12Z_
_Verifier: Claude (gsd-verifier)_
