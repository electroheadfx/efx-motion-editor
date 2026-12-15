---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-15T17:46:11Z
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
covered_digest: "v4:sha256:e5403c207a6134ec33c26d1f21a0a6d84427a91e6e5124e3a5258b342581485f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 47/49
  gaps_closed:
    - "Review finding WR-14 (warning): request_cancel early return dropped a batch-scoped pending cancel when the path is active under another batch — fixed in 3758add80; request_cancel now returns only after flagging an active conversion it owns and otherwise falls through to the batches[id] pending insertion, and the regression test cancel_for_a_queued_batch_path_active_under_another_batch_records_pending passes"
  gaps_remaining:
    - "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place (WR-18 residual: pending is a single-owner map, so a second live batch's cancel for the same path overwrites the first batch's pending cancel and the first batch's conversion starts uncancelled)"
    - "65-03 T03.4: Cancel during conversion ... after success the Diffuse tile is auto-selected and one Confirm sets the reference source (WR-18 residual: a cancel for a queued path in one batch can be overwritten by another live batch's cancel for the same path, so the cancelled conversion still starts; WR-16 caveat)"
    - "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure (WR-18)"
    - "65-15 truth 1: Batch-scoped pending cancel contract (WR-18: the single-owner pending slot is not isolated per batch id — another live batch's cancel overwrites a pending cancel for the same path)"
  regressions:
    - "Review finding WR-18 (warning): second batch-scoped cancel overwrites another live batch's pending cancel for the same path"
    - "Review finding WR-19 (warning): impossible orphan-batch branch in clear_pending_cancels and stale doc comment"
    - "Review finding WR-15 (warning): platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes (open, unchanged)"
    - "Review finding WR-16 (warning): WR-10 picker abort guard does not cover the post-import/refresh awaits (open, unchanged)"
    - "Review finding WR-17 (warning): folder_path is normalized but persisted map and thumbnail paths keep the raw pack_folder (open, unchanged)"
    - "Review finding IN-11 (info): dead clear_decal_conversion_cancels machinery and stale doc comment (open, unchanged)"
    - "Review finding IN-12 (info): duplicate finishDecalConversionBatch on the emit-rejection path (open, unchanged)"
    - "Review finding IN-13 (info): stale doc comment on cancel_decal_conversion promises a pending cancel it never records"
    - "Review finding IN-10 (info): a panic inside conversion leaks the active path and folder entries in the global registry"
gaps:
  - truth: "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place; on success the pack JSON and its map files move into original_quixel_files inside the pack folder"
    status: failed
    reason: "WR-14 is closed by 3758add80 (request_cancel :95-113 now returns early only after flagging an active conversion it owns; a batch-scoped cancel for a registered queued path falls through to the pending insertion; regression test cancel_for_a_queued_batch_path_active_under_another_batch_records_pending passes). Residual WR-18 (warning): pending is a single-owner HashMap<String, u64> and request_cancel inserts unconditionally (:108). With path P registered in live batches A and B, request_cancel(P, Some(A)) records pending[P]=A and request_cancel(P, Some(B)) overwrites it with pending[P]=B; begin_conversion(P, ..., Some(A)) then sees pending.get(P) != Some(&A) (:53) and starts A's conversion uncancelled — the cancelled pack converts, writes outputs and moves originals into original_quixel_files. IN-06..IN-13 informational."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "pending (:19) is a single-owner HashMap<String, u64>; request_cancel inserts unconditionally at :108, overwriting another live batch's pending cancel for the same path"
    missing:
      - "Keep every pending owner per path (e.g. pending: HashMap<String, HashSet<u64>>); request_cancel inserts the calling batch id, begin_conversion consumes only the calling batch's pending owner (Ok(None) when present), and finish_batch removes only its own batch's pending owners"
      - "Add a regression test: register P in batches A and B; request_cancel(P, Some(A)) then request_cancel(P, Some(B)); both A's and B's begin_conversion (while queued) return Ok(None) (cancelled), with pending entries cleaned per batch"
  - truth: "65-03 T03.4: Cancel during conversion calls cancelDecalImport for the active paths, keeps the picker open at idle, unsubscribes, and ignores the cancelled outcome; after success the Diffuse tile is auto-selected and one Confirm sets the reference source"
    status: failed
    reason: "WR-14 is closed; picker cancel flow tests c11..c18 and 533 picker+Studio tests pass. Residual WR-18: a cancel for a batch's queued path P can be overwritten by another live batch's cancel for the same P, so the first batch's conversion still starts uncancelled after the overwrite. Caveat WR-16: the post-import/refresh awaits at 331-355 use conversionRun?.cancelled (null without a json run) and the non-reference branch has no attempt/open guard."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "single-owner pending overwrite at :108 loses the earlier batch's batch-scoped cancel"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "WR-16 caveat: post-import/refresh awaits at 331-355 are not guarded by the attempt token"
    missing:
      - "Make pending cancels per-batch (same fix as the T02.5 gap)"
      - "Add the WR-18 regression test (two live batches cancel the same path; both queued conversions start cancelled)"
  - truth: "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    status: failed
    reason: "WR-14 closed. Residual WR-18: a cancel overwritten for a queued path lets the earlier batch's conversion start uncancelled and move originals after a cancel. WR-15/WR-17 caveats (case folding on case-sensitive volumes; raw map/thumbnail path spellings) remain separate normalized-identity warnings."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "single-owner pending overwrite at :108 loses a live batch's pending cancel"
    missing:
      - "Replace the single-owner pending map with a per-batch pending-owner set so a second batch's cancel cannot erase another batch's pending cancel"
  - truth: "65-15 truth 1: Every decal batch registration returns a unique positive batch id (first id 1, strictly increasing); registration, pending cancels, cancel and finish are scoped to that id so an old batch's finish never removes a new batch's registration and a late cancel from an old batch never cancels a new batch's conversion (CR-08, PROJ-02)."
    status: failed
    reason: "WR-14 closed: request_cancel now falls through to the batches[id] pending insertion when active is owned by another batch or legacy None (:95-113; regression test passes). Unique increasing ids, id-scoped finish, old-batch finish/cancel isolation and unregistered-batch refusal remain verified. Residual WR-18: pending is a single-owner path->batch-id map (:19), so a second live batch's cancel for the same path overwrites the first batch's pending cancel (:108); the earlier batch's begin_conversion no longer consumes its pending cancel and starts uncancelled — pending cancels are not isolated per batch id."
    artifacts:
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "pending (:19) stores a single owner per path; request_cancel overwrites it at :108, so two live batches cancelling the same path lose the first batch's pending cancel"
    missing:
      - "Store all pending owners per path (path -> set of batch ids) and consume/clean only the calling batch's owner in begin_conversion/finish_batch"
      - "Add the WR-18 regression test (two live batches cancel the same path; each batch's queued begin_conversion returns Ok(None))"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-15T17:46:11Z
**Status:** gaps_found
**Re-verification:** Yes — after the WR-14 gap-closure commit 3758add80

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth. The 49-truth baseline is unchanged; the gap-closure plan contracts (65-08/09/10 and 65-11/12/13/14 verified previously and regression-checked this round; 65-15 re-verified this round) are listed separately below.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2). Picker auto-selects the first decal id (`BackgroundAssetPickerView.tsx:341-343`); picker/Studio tests pass. WR-18 residual cross-batch cancel loss is tracked in T02.5/T03.4; caveat WR-16 |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP with A=opacity luma, per-map color_space recorded verbatim, normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; Rust tests pass (80 `decal_conversion` tests). Caveat WR-17 |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge matches existing decal_set through `decalFolderMatchKey`; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests. Note WR-04 (Windows paths; app is macOS-only) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet` (`services/decal_conversion.rs:1285-1320`) |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | basecolor/opacity stage; `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts:49-59` (sends `batchId: batchId ?? null`) + tests; registered in `lib.rs:964` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path` (`services/decal_conversion.rs:273`); `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` |
| T01.5 | Malformed/incomplete pack fails closed with named error naming role or path, writes nothing | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME; `lib.rs:964-970` registers all seven decal commands |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; `repick_with_dot_segment_existing_folder_path_skips_conversion`; caveat WR-15 |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `decal_conversion.rs` per-map stage; round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max abs deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5` (`services/decal_conversion.rs:45-54`); `build_height_rgba` (`:955`) |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100` |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✗ FAILED | WR-14 closed by 3758add80 (`request_cancel` :95-113 falls through to pending insertion; regression test passes; cancel boundary tests pass). Residual WR-18: `pending` (:19) is a single-owner `HashMap<String, u64>`; `request_cancel` inserts unconditionally (:108), so a second live batch's cancel for path P overwrites the first batch's pending cancel; the first batch's `begin_conversion` (:53) then starts P uncancelled, writes outputs and moves originals. IN-06..IN-13 informational |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100 (`progress_callback_sees_monotonic_ladder_ending_at_100`); `cancel_from_progress_callback_after_first_stage...`. Cross-batch WR-18 tracked in T02.5/T03.4 |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` selection handlers + passing r/h/c picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; view keeps role=progressbar/aria-valuenow/percent width; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for the active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✗ FAILED | WR-14 closed (picker cancel flow tests c11..c18 pass; 533 picker+Studio tests pass). Residual WR-18: a cancel for a batch's queued path P can be overwritten by another live batch's cancel for the same P, so the first batch's conversion still starts uncancelled. Caveat WR-16: post-import/refresh awaits lack the attempt/open guard |
| T03.5 | Total-failure decal import throws joined errors → status error, selects nothing; partial multi-pack result auto-selects first decal id, returns idle | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288`; picker tests for error and partial branch |
| T03.6 | Reference gallery lists one Diffuse tile per pack (thumbnail/name from manifest ref through assetUrl); JSON only reference dialog routed kind reference; source facts filename via imageStore.getById | ✓ VERIFIED | `buildGalleryEntries`; `resolveFilename`; picker + Studio tests |
| T03.7 | Existing saved multi-ref photoReference sequences still render; setPhotoReferenceSource accepts sequence refs; hydrate enumerates every sourceFrameRefs | ✓ VERIFIED | `physicPaintStore.test.ts` sequence tests |
| T03.8 | Audio single-select and image multi-select behavior unchanged | ✓ VERIFIED | Picker tests (audio/image modes) |
| T04.1 | Launch loads manifest decal refs into imageStore after project images, same launchLibrary with decalRefs to both hydrations; reopened doc naming decal Diffuse registers content | ✓ VERIFIED | `usePhysicsPaintLaunchIntegration.ts` + tests |
| T04.2 | resolveReferenceSourceAssetUrls order: imageStore project_path → fallback decalRef source_path → fallback image projectDir join; unknown ref [] | ✓ VERIFIED | `physicPaintStore.ts` + tests |
| T04.3 | Missing decal absolute Diffuse file → missing decode-failed verdict null no throw; absent ref → asset-not-found verdict null | ✓ VERIFIED | `physicPaintStore.test.ts` missing-state tests |
| T04.4 | Fail-closed decal_sets reader rejects non-array, non-record, malformed maps, non-string paths/color_space, relative paths, non-positive/non-integer dims, empty id/name, unknown keys | ✓ VERIFIED | `app/src/lib/mceDecalSets.ts` + 32 passing tests |
| T04.5 | Save/reopen keeps decal_sets absolute paths byte-equal with no projectRoot join; updateProjectPaths leaves decal paths untouched; no image bytes | ✓ VERIFIED | `projectStore.test.ts` decal tests; `project_io.rs` round-trip tests |
| T04.6 | Rust serde deserializes absent decal_sets as empty vec, omits key when empty, round-trips absolute paths byte-equal | ✓ VERIFIED | `models/project.rs`; `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip` |
| T05.1 | Both result guards accept optional decalRefs validated by total isMceLibraryImageRef; reject unknown/malformed ref before store | ✓ VERIFIED | `types/physicPaint.ts` + tests |
| T05.2 | Bridge library branch returns decalRefs; import decal branch mirrors audio (missing port/thrown/null → ok false named error; success ok true images [] errors verbatim decalRefs) | ✓ VERIFIED | `physicPaintBridge.ts` + `physicPaintBridge.test.ts` tests |
| T05.3 | importDecals rejects non-.json named error, resolves pack folder, passes existing decal_set for folder, adds converted set to imageStore, returns refs | ✓ VERIFIED | `physicPaintBridge.ts:2965-2999` resolves folder via `resolveDecalPackFolder`, matches via `decalFolderMatchKey`, passes `batchId ?? null`; tests pass (WR-03/WR-15 caveats) |
| T05.4 | imageStore decalSets/libraryDecalRefs signals; idempotent addDecalSet; toMceLibraryDecalRefs; validating loadFromLibraryDecalRefs; getById decal branch; reset clears both | ✓ VERIFIED | `imageStore.ts` + tests |
| T05.5 | requestImageImport forwards kind image \| audio \| decal (default image) | ✓ VERIFIED | `physicPaintBridge.ts:3199-3203, 3249-3255` + tests |
| T06.1 | hydrateReferenceSourceImagesFromLibrary resolves fallback decalRef via assetUrl(source_path) after getById before fallback join; getById synthetic resolves source_path as project_path | ✓ VERIFIED | `physicPaintStore.ts` + tests |
| T06.2 | Picker lists images first then one Diffuse tile per decal ref; JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id | ✓ VERIFIED | Picker tests; CR-03 closed; CR-08 closed; caveats WR-18 (cancel loss) and WR-16 |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12266-12324` + tests; importDecalPacks passes batchId and finishes batch in finally |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result loads refs returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288` + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets; updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs`, `types/project.ts`; cargo check exit 0 |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes |

**Score:** 47/49 baseline truths verified (0 present, behavior-unverified); 2 failed (T02.5, T03.4).

### Gap-Closure Plan Contract (65-08, 65-09, 65-10)

Regression-checked this round (unchanged code; Rust `decal_conversion` 80 tests and targeted vitest 830 tests pass; `tsc --noEmit` and `cargo check` exit 0).

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| G08-1 | A failure or cancel after outputs were finalized restores every pre-existing output byte-for-byte and removes only outputs this run created, leaving no temp or backup files and every original unmoved | ✓ VERIFIED | `complete_after_finalize_with` cancel checks (`services/decal_conversion.rs:828, 850`); `move_originals_with` (`:766, 792`); cancel boundary tests pass; caveats WR-15/WR-18 |
| G08-2 | A successful re-conversion replaces all seven outputs with the new bytes and deletes every backup it made, leaving no backup or temp files in the pack folder | ✓ VERIFIED | `commit_staged` retries a failed backup removal once (`:642-656`); tests pass |
| G08-3 | The originals preflight rejects a duplicate destination basename among the sources to move before any staging write or move, with a named duplicate-original-basename error | ✓ VERIFIED | `preflight_originals_move` (`:705-747`); test passes; caveat IN-07 |
| G08-4 | An existing file inside original_quixel_files still fails closed with the existing named collision error, and a source already inside original_quixel_files stays in place | ✓ VERIFIED | Preflight checks destination exists; skips inside sources; tests pass |
| G08-5 | move_file refuses to overwrite an existing destination with a named error, and the move rollback restores every already-moved original without ever deleting a pre-existing file | ✓ VERIFIED | `move_file` (`:678-704`); `copy_file_with_cleanup` (`:658-676`); tests pass |
| G09-1 | A Studio re-render between the start of a reference decal conversion and Cancel leaves the active run reachable: cancel flags the run, unsubscribes, calls cancelDecalImport for the converted json paths, clears the selection, sets importing false, sets status idle and keeps the picker open | ✓ VERIFIED | `activeConversionRef`; cancel (`BackgroundAssetPickerView.tsx:210-240`); c11 test passes |
| G09-2 | A cancelled conversion never refreshes the library or decal listing, never auto-selects a Diffuse tile and never shows an error status, including when cancel lands during the post-conversion refresh window or when the conversion resolves or rejects late | ✓ VERIFIED | `if (run.cancelled) return` after conversion (`:329`) and guarded refresh checks (`:333, 336, 339`); c12/c13 tests pass |
| G09-3 | Cancel during conversion clears the importing flag immediately; starting a new import sets importing true again and the stale earlier import resolving later never clears the new import's importing flag | ✓ VERIFIED | `importAttemptRef` token; outer finally token-gated (`:368-370`); tests pass |
| G09-4 | Cancel during the post-conversion refresh window does not re-issue cancelDecalImport, because the convert call already settled and a re-issued cancel would leave a stale pre-cancel in the Rust pending registry | ✓ VERIFIED | `run.conversionInFlight` set false in finally (`:326`); cancel gates on it (`:224`); tests pass |
| G09-5 | The inline conversion progressbar has a visible track, accent fill and styled text defined in physicsPaintStudio.css, and the view wraps the fill in the track element while keeping role=progressbar, aria-valuenow and the percent width binding | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; track wrapper + ARIA kept; tests pass |
| G10-1 | A cancelled conversion outcome breaks the bridge importDecals loop: queued packs are not converted, the cancellation is not recorded as a per-file error, refs already converted are kept, and clearDecalConversionCancels is awaited for every requested path in finally, including on throw | ✓ VERIFIED (mechanism superseded) | Bridge breaks on `DECAL_CONVERSION_CANCELLED_ERROR` before `errors.push` (`physicPaintBridge.ts:2986`); Studio finally finishes the batch (`PhysicsPaintStudio.tsx:12289-12296`); tests pass |
| G10-2 | cancel_decal_conversion flags an active conversion and records a pending cancel for a path not yet registered; convert_decal_pack consumes a pending cancel once and returns the named cancelled error before any conversion work; clear_decal_conversion_cancels removes only named pending entries and never clears an active flag | ✓ VERIFIED (mechanism superseded) | Legacy cancel flags active only; `cancel_decal_conversion_in_batch` records pending for registered paths; `begin_conversion` consumes owned pending once; `clear_pending_cancels` orphan-only; tests pass; caveat WR-18 |
| G10-3 | requestImageImport arms its 15 s timeout only for non-decal imports; a decal request resolves through its result event with no fixed deadline so a long conversion still returns and auto-selects the Diffuse tile | ✓ VERIFIED | `physicPaintBridge.ts:3242-3244` arms 15 000 ms only in non-decal branch; decal 60 000 ms progress watchdog (`:3197, 3220-3241`); timeout tests pass |
| G10-4 | The cancelled error literal 'decal conversion cancelled' is identical in TS and Rust, pinned by a cross-language test that reads the Rust source, and the bridge compares the outcome error to the TS constant | ✓ VERIFIED | `services/decal_conversion.rs:863` and `decalConversion.ts:8`; cross-language pin test and `cancelled_error_constant_equals_the_shared_literal` pass; bridge compares at `:2986` |

**Gap-closure truths (65-08..65-10):** 14/14 verified.

### Gap-Closure Plan Contract (65-11, 65-12, 65-13, 65-14)

Regression-checked this round (unchanged code; tests pass).

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 65-11.1 | A cancel arriving after the finalize loop restores every pre-existing output byte-for-byte, removes this run's new outputs and leaves no temp or backup files, and no original moves into original_quixel_files | ✓ VERIFIED | `complete_after_finalize_with` (`:828`) runs `cleanup_staged`; `cleanup_staged` (`:627-640`); test `cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved` passes |
| 65-11.2 | A cancel arriving during the originals move restores every already-moved original and rolls back every finalized output; a cancel arriving after all originals moved but before commit_staged restores the originals and the outputs; commit_staged is the durable commit point after which cancel is no longer accepted and progress 100 is reported | ✓ VERIFIED | `move_originals_with` (`:766, 792`); `complete_after_finalize_with` (`:844, 850-857`); cancel boundary tests pass |
| 65-11.3 | A failed copy fallback in move_file removes the partial destination it created so original_quixel_files never keeps a partial copy | ✓ VERIFIED | `copy_file_with_cleanup` (`:658-676`); test passes |
| 65-11.4 | commit_staged retries a failed backup removal once and returns the backup paths it could not remove; the conversion logs each leftover backup without failing | ✓ VERIFIED | `commit_staged` (`:642-656`); test `commit_staged_returns_backups_it_could_not_remove` passes |
| 65-11.5 | preflight_originals_move rejects duplicate destination basenames case-insensitively before any staging write or move with the named duplicate-original-basename error | ✓ VERIFIED | `:705-747`; test passes; caveat IN-07 |
| 65-12.1 | A cancel request for a path that is neither active nor registered in the current batch records nothing, and clear_decal_conversion_cancels removes each named path from both the pending set and the registered batch set without touching active flags, so a late cancel after a batch ends cannot survive and silently cancel the next import | ✓ VERIFIED (mechanism superseded) | 65-15's batch-id-scoped `finish_decal_conversion_batch` superseded the literal clear-registration clause; `request_cancel` records nothing for unregistered/finished paths (`late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start`, `late_cancel_after_batch_finish_cannot_recreate_a_pending_cancel`, `request_cancel_for_an_unregistered_path_records_no_pending` pass); `finish_batch` removes only its own batch pending; `clear_pending_cancels` orphan-only; caveat WR-18 |
| 65-12.2 | register_decal_conversion_batch registers the requested paths for the batch; the bridge awaits registerDecalConversionBatch before first convertDecalPack, fails closed on non-ok, and awaits clearDecalConversionCancels in finally without the dead catch | ✓ VERIFIED (mechanism superseded) | 65-15 moved registration to the picker/Studio: `register_decal_conversion_batch` returns the batch id (`commands/decal_conversion.rs:190-195`, `lib.rs:967`); Studio `beginDecalConversionBatch` (`PhysicsPaintStudio.tsx:12302-12306`); picker awaits it and finishes the late batch (`BackgroundAssetPickerView.tsx:285-291`); tests pass |
| 65-12.3 | Overlapping conversions of the same pack are refused: begin_conversion returns a named error when the same JSON path is already active or when another active conversion owns the same pack folder; finish_conversion removes the active entry only when the flag pointer matches | ✓ VERIFIED | `begin_conversion` (`:39-82`); `finish_conversion` (`:84-93`); tests pass; caveat WR-15 |
| 65-12.4 | The cancelled error literal stays decal conversion cancelled and the existing cancel and clear commands keep their argument and result shapes | ✓ VERIFIED | `CANCELLED_ERROR` in Rust and TS; `cancel_decal_conversion`/`clear_decal_conversion_cancels` shapes unchanged; tests pass; caveat IN-11 |
| 65-13.1 | A decal import request has a progress-driven inactivity watchdog (60 000 ms) cleared and re-armed by validated requested-path progress; expiry resolves the failed effort 'Decal conversion timed out' | ✓ VERIFIED | `DECAL_IMPORT_PROGRESS_WATCHDOG_MS = 60_000` (`physicPaintBridge.ts:3197`); `armWatchdog` (`:3223-3235`); expiry sends batch-scoped cancel for every requested path before resolving (`:3228-3233`); tests pass |
| 65-13.2 | Non-decal requests keep their fixed 15 000 ms timeout and message Image import request timed out; a decal watchdog does not reset on invalid payloads or out-of-request paths; timer/listeners released in finally | ✓ VERIFIED | Non-decal branch (`:3242-3244`); guards (`:3237-3238`); finally clears timeout/watchdog/listeners (`:3268-3273`); tests pass |
| 65-13.3 | The main-realm result emitter wraps the Tauri emitTo in try/catch so a rejected emit never throws out of the request handler, and the window CustomEvent fallback still dispatches | ✓ VERIFIED | Result emitter try/catch (`:3282-3286`); child→main request `emitTo` guarded (`:3256-3266`); tests pass |
| 65-14.1 | In the picker reference branch with json paths, the controller awaits ports.beginDecalConversionBatch with the json paths before converting/subscribing/importDecalPacks; a rejected registration falls into the outer catch and shows error status | ✓ VERIFIED | `BackgroundAssetPickerView.tsx:274-318`; tests (c14), (c15) pass |
| 65-14.2 | While registration is pending the picker is not converting, converting is false and importDecalPacks has not been called; after resolution converting appears and importDecalPacks receives the json paths; tests without the port keep passing | ✓ VERIFIED | Optional port (`:95-97`); (c14) assertions; 533 picker+Studio tests pass; (c15) covers rejection |
| 65-14.3 | PhysicsPaintStudio imports registerDecalConversionBatch and passes beginDecalConversionBatch in the referencePicker ports, awaiting registerDecalConversionBatch and throwing the result error when not ok | ✓ VERIFIED | `PhysicsPaintStudio.tsx:238, 12302-12306`; Studio wiring test passes |

**Gap-closure truths (65-11..65-14):** 15/15 verified.

### Gap-Closure Plan Contract (65-15)

Re-verified this round after commit 3758add80.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 65-15.1 | Every decal batch registration returns a unique positive batch id (first id 1, strictly increasing); registration, pending cancels, cancel and finish are scoped to that id so an old batch's finish never removes a new batch's registration and a late cancel from an old batch never cancels a new batch's conversion (CR-08, PROJ-02) | ✗ FAILED | Batch ids unique/increasing from 1 (`register_batch` :30-37); id-scoped finish (`:115-118`); WR-14 closed — `request_cancel` (:95-113) now returns only after flagging an owned active conversion and otherwise falls through to the `batches[id]` pending insertion; regression test `cancel_for_a_queued_batch_path_active_under_another_batch_records_pending` passes. Residual WR-18: `pending` (:19) is a single-owner `HashMap<String, u64>` and `request_cancel` inserts unconditionally (:108); with P registered in live batches A and B, cancel A then cancel B overwrites `pending[P]` to B, so A's `begin_conversion` (:53) does not consume it and starts P uncancelled — pending cancels are not isolated per batch id |
| 65-15.2 | Pack-folder exclusivity, existing-set lookup and MceDecalSet.folder_path use one normalized folder identity; bridge resolves via resolve_decal_pack_folder and compares with decalFolderMatchKey (WR-13) | ✓ VERIFIED | `normalize_pack_folder`/`folder_identity_key`/`pack_folder_key` (`services/decal_conversion.rs:344-392`); `active_folders` key (`commands/decal_conversion.rs:63-68`); D-04 compare; stored `folder_path` (`:1288-1290`); bridge `resolveDecalPackFolder` (`physicPaintBridge.ts:2974`) + `decalFolderMatchKey` (`:3008-3023`); tests pass; caveats WR-15/WR-17 |
| 65-15.3 | Progress milestones 15/18/90/95/98 and watchdog expiry sends a batch-scoped cancel for every requested path before resolving 'Decal conversion timed out' (WR-12) | ✓ VERIFIED | Progress calls (`services/decal_conversion.rs:1168, 1170, 1235, 1237, 1255`); ladder test passes; watchdog cancel loop (`physicPaintBridge.ts:3223-3235`); timeout tests pass |
| 65-15.4 | requestImageImport catches a rejected emitTo('main') and returns a failed result, finishing the registered batch; Studio importDecalPacks finishes its batch in finally and logs non-ok finish (WR-11) | ✓ VERIFIED | `physicPaintBridge.ts:3256-3266`; Studio `try/finally` (`PhysicsPaintStudio.tsx:12280-12297`); tests pass; caveat IN-12 |
| 65-15.5 | Cancel during beginDecalConversionBatch/openDialog awaits aborts the import; resolved registration after abort finishes the late batch and returns without creating a run; converting cancel passes the run's batch id (WR-10) | ✓ VERIFIED | Close branch (`BackgroundAssetPickerView.tsx:241-247`); guards (`:258, :286-291`); run `batchId` (`:298`); Studio ports (`:12302-12312`); tests (c16)/(c17)/(c18) pass; caveat WR-16 |

**Gap-closure truths (65-15):** 4/5 verified; 1 failed (65-15.1 on WR-18).

### Deferred Items

None. Phases 66-68 (reference placement/stamp, projection commit integrity, decal relief/paper grain) do not cover the pending-cancel overwrite or the remaining warnings; nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304): the current blocking finding WR-18 sits in `app/src-tauri/src/commands/decal_conversion.rs`, git-modified since the prior `verified:` timestamp (2026-12-15T17:24:12Z) by commit 3758add80 (17:35:13Z) — it is a regression and blocks. The other Step 7 findings (WR-15/16/17, WR-19, IN-10/11/12/13) remain non-blocking warnings/info on the same phase files; no carried-forward debt marker exists.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (caveats) | Substantive; wired; normalization + encode milestones; residual WR-15/WR-17, IN-06..IN-09 informational |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry | ⚠️ VERIFIED with Residual Defect (WR-18) | 7 commands registered in `lib.rs:964-970`; WR-14 fix at `:95-113` + regression test `:553-580`; 80 `decal_conversion` tests pass; residual: single-owner `pending: HashMap<String, u64>` (`:19`) overwritten at `:108` (WR-18); IN-10 panic-leak info |
| `app/src-tauri/src/lib.rs` | Command registration | ✓ VERIFIED | Registers all seven decal commands (`:964-970`) |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | `default` + `skip_serializing_if` |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src/types/project.ts` | Manifest wire types | ✓ VERIFIED | Mce* types |
| `app/src/types/physicPaint.ts` | Result guards + request batchId | ✓ VERIFIED | `batchId?` guard; `isMceLibraryImageRef`, decalRefs guards; tests pass |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | `convertDecalPack` sends `batchId ?? null`; `registerDecalConversionBatch`, `cancelDecalConversionInBatch`, `finishDecalConversionBatch`, `resolveDecalPackFolder`; tests pass; IN-11 info |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/registration/watchdog | ✓ VERIFIED (caveats) | `importDecals` folder resolution + batchId; decal progress watchdog; guarded `emitTo('main')`; residual WR-15, IN-12, WR-01/03/04 caveats |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four progress rules |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Picker controller + progressbar + batch id + abort guards | ✓ VERIFIED (caveats) | `ConversionRun.batchId`; guards after openDialog and beginDecalConversionBatch; late batch finish; tests c11-c18 pass; caveats WR-16, WR-02, WR-18 cancel path |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | begin/finish/cancel ports; `importDecalPacks` try/finally; WR-01/WR-05/IN-12 caveats |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | buildMceProject / hydrateFromMce |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 duplicate URL note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` with `batchId: batchId ?? null` | ✓ WIRED | Registered in `lib.rs:964`; tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `register_decal_conversion_batch` returning `Result<number>` | ✓ WIRED | Registered `lib.rs:967`; tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `cancel_decal_conversion_in_batch` and `finish_decal_conversion_batch` | ✓ WIRED | Registered `lib.rs:968-969`; picker/Studio wiring tests pass |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `resolve_decal_pack_folder` | ✓ WIRED | Registered `lib.rs:970`; bridge importDecals uses it |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | legacy `cancel_decal_conversion` / `clear_decal_conversion_cancels` | ✓ WIRED (legacy) | Shapes unchanged; clear has no production caller (IN-11); IN-13 stale doc |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` + `pack_folder_key` + `folder_identity_key` | ✓ WIRED | Service call + shared literal pin |
| `commands/decal_conversion.rs` | `lib.rs` | generate_handler all seven decal commands | ✓ WIRED | Compiles; handler list updated (`:964-970`) |
| `lib/decalConversion.ts` | Rust service | subscribe `decal-conversion-progress` | ✓ WIRED | Event payload validated; progress ladder tests pass |
| `lib/physicPaintBridge.ts` | `PhysicsPaintStudio.tsx` → main realm | `requestImageImport(paths, 'decal', batchId)` → `importDecals(paths, batchId)` → `convertDecalPack(filePath, existing, batchId ?? null)` | ✓ WIRED | `:3249-3255`, `:2965-2999`; tests pass |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | guarded `emitTo('main')` catch awaits `finishDecalConversionBatch(batchId)` | ✓ WIRED | `:3256-3266`; test passes |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | watchdog expiry cancels every requested path before resolving timeout | ✓ WIRED | `:3223-3235`; tests pass |
| `BackgroundAssetPickerView.tsx` | `PhysicsPaintStudio.tsx` | `beginDecalConversionBatch` awaited before converting/subscribing/importDecalPacks; late batch finish | ✓ WIRED | `:285-291`, Studio ports `:12302-12312`; tests c14-c18 pass |
| `BackgroundAssetPickerView.tsx` | `PhysicsPaintStudio.tsx` | `importDecalPacks(jsonPaths, batchId)` → Studio try/finally finish | ✓ WIRED | `:318`, Studio `:12280-12297`; cancel passes batch id (`:229`) |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | `referencePicker` begin/finish/cancel ports | ✓ WIRED | Import line `:238`; cancel port `:12332-12333` |
| `PhysicsPaintStudio.tsx` | main realm | `requestImageImport(paths, 'decal', batchId)` → watchdog timeout error thrown | ✓ WIRED | `:12282-12284` |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | `encode_lossless_webp` method 6 primary, method 1 retry |
| `BackgroundAssetPickerView.tsx` | `physicsPaintStudio.css` | progress classes styled by four rules | ✓ WIRED | CSS rules verified |
| `BackgroundAssetPickerView.tsx` | `lib/physicPaintBridge.ts` | importDecalPacks vs importFiles routing | ✓ WIRED | JSON → decal kind, image → importFiles |
| `PhysicsPaintStudio.tsx` | `stores/physicPaintStore.ts` | handleConfirmReferencePicker decalRefs fallback | ✓ WIRED | decalRefs passed |
| `usePhysicsPaintLaunchIntegration.ts` | `stores/imageStore.ts` | loadFromLibraryDecalRefs then both hydrations | ✓ WIRED | Load order tests pass |
| `stores/physicPaintStore.ts` | `stores/imageStore.ts` | resolveReferenceSourceAssetUrls getById + fallback decalRefs | ✓ WIRED | IN-01 duplicate URL note |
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
| Batch registration | picker `beginDecalConversionBatch(jsonPaths)` → Studio → Rust `batches[batch_id]` | IPC through typed safeInvoke | Yes | ✓ FLOWING |
| Batch id propagation | picker `run.batchId` → `importDecalPacks` → `requestImageImport` → main realm → bridge `convertDecalPack(..., batchId)` | End-to-end typed chain | Yes | ✓ FLOWING |
| Progress percent | `decal-conversion-progress` events → `status.percent` → track/fill width | Rust emit + TS listener + encode milestones | Yes | ✓ FLOWING |
| Cancel signal | `cancel()` → `cancelDecalImport(paths, batchId)` → `cancel_decal_conversion_in_batch` → `request_cancel` | UI event | Yes | ⚠️ FLOWING with defect: WR-18 — a second live batch's cancel for the same path overwrites the first batch's pending cancel |
| Watchdog timeout cancel | watchdog expiry → `cancelDecalConversionInBatch(path, batchId)` for every requested path → `request_cancel` | Timer in requestImageImport | Yes | ✓ FLOWING |
| Manifest `decal_sets` | `imageStore.toMceDecalSets()` → `buildMceProject` | store decal states | Yes | ✓ FLOWING |
| Reopen hydration | `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 duplicate URL) | ✓ FLOWING |
| Stored map/thumbnail paths | `map_path` / `thumb_dest` from raw `pack_folder` | filesystem resolution | Yes (raw spelling) | ✓ FLOWING (WR-17 caveat) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| WR-14 regression test | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib cancel_for_a_queued_batch_path_active_under_another_batch_records_pending` | 1 passed, 0 failed | ✓ PASS |
| Rust decal converter + rollback + cancel boundary + batch registry + folder identity + progress ladder + sips + determinism | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion --lib` | 80 passed, 0 failed (207 filtered out, 54.66s) | ✓ PASS |
| Targeted vitest (decalConversion, physicPaintBridge, types/physicPaint) | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts` | 3 files; 297 passed, 1 skipped (298) | ✓ PASS |
| Targeted vitest (picker, Studio) | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | 2 files; 533 passed | ✓ PASS |
| Type check | `pnpm --filter efx-motion-editor exec tsc --noEmit` | exit 0 | ✓ PASS |
| Rust check | `cargo check --manifest-path app/src-tauri/Cargo.toml` | exit 0 | ✓ PASS |
| Decision coverage gate | `gsd_run query check.decision-coverage-verify <phaseDir> 65-CONTEXT.md` | exit 0; 17/17 honored, not_honored [] | ✓ PASS |
| Diff scope since prior verification | `git diff --name-only b4b51148c..HEAD -- . ':!.planning'` | only `app/src-tauri/src/commands/decal_conversion.rs` | ✓ PASS |
| Debt-marker scan on modified file | `grep -nE "TBD\|FIXME\|XXX" app/src-tauri/src/commands/decal_conversion.rs` | none | ✓ PASS |
| Disabled test / stub scan on modified file | `grep -nE "it\.skip\|describe\.skip\|test\.skip\|#\[ignore\]\|unimplemented!\|todo!" ...` | none | ✓ PASS |
| Fingerprint | `gsd_run query verification.fingerprint <phaseDir> --files <62 files>` | exit 0; covered_digest v4:sha256:e5403c20… | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06, 65-09, 65-10, 65-12, 65-13, 65-14, 65-15 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select verified. T03.4 cancel-related truth still failed (WR-18 residual) and is tracked in gaps; WR-16 warning noted |
| PROJ-02 | 65-01..65-15 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified; residual cancel/pending defect (WR-18) is a plan-truth/prohibition failure tracked in gaps, not a core conversion failure; WR-15/WR-17 warnings noted |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-11, 65-15 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter across 65-01..65-15.

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate checks decision coverage, not behavioral correctness; WR-18 still fails specific truths and the 65-02 prohibition.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal_conversion --lib` 80 passed (includes the new WR-14 regression test); vitest 5 phase test files 830 passed, 1 skipped |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (1) at `physicPaintBridge.test.ts:4191` unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, sips dimensions, event payloads, selection state, error names, timer scheduling, id scoping) |
| Flaky | None observed in the targeted runs |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor |
| Coverage gap | No test exercises two live batches cancelling the same path and both queued `begin_conversion` calls being cancelled (WR-18); WR-15/16/17 coverage gaps unchanged |
| Verdict | PASS (with noted coverage gaps) |

### Must-Not Prohibitions

All prohibitions are verified except the 65-02 row below (WR-18). Regression-checked: no code paths in the prohibition list changed other than `commands/decal_conversion.rs` (WR-14 fix), and the full phase test suite passes.

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce | ✓ VERIFIED | Outputs written in pack folder; manifest absolute paths only |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave a partial output, a moved original or a manifest record after a cancel or failure | ✗ VIOLATED | WR-14 fixed, but WR-18: `request_cancel` inserts into the single-owner `pending` map at `commands/decal_conversion.rs:108`, so a second live batch's cancel for the same path overwrites the first batch's pending cancel; the cancelled queued pack starts uncancelled and moves originals. WR-15/WR-17 caveats |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | Duplicate basenames rejected at preflight, move_file refuses existing dst, rollback restores without deleting |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✓ VERIFIED | `run.cancelled` set on the run and checked after every await (`:329, 333, 336, 339`); c12/c13 tests pass; WR-16 caveat non-conversion imports |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✓ VERIFIED | Cancel keeps picker open at idle, unsubscribes, clears importing; WR-10 closed; caveat WR-16/WR-18 |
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
| 65-08 | Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion | ✓ VERIFIED | Single-run exclusivity and backup-aware rollback; cancel boundary tests pass; caveats WR-15, WR-18 |
| 65-08 | Never overwrite an existing file inside original_quixel_files | ✓ VERIFIED | Preflight fails closed; move_file refuses existing dst; tests pass |
| 65-08 | Never write any staging temp or renamed output when the originals preflight fails | ✓ VERIFIED | Preflight runs before any staging; tests pass |
| 65-08 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-09 | Never let a render body re-execution reset the active conversion run handle to null | ✓ VERIFIED | `useRef` holder survives re-renders; c11 test passes |
| 65-09 | Never let a cancelled conversion refresh the library, assign listings, select a tile or show an error status | ✓ VERIFIED | `run.cancelled` checks after awaits; tests pass |
| 65-09 | Never leave importing true after cancel during conversion | ✓ VERIFIED | cancel sets importing false; outer finally token-gated; tests pass |
| 65-09 | Never re-issue cancelDecalImport after the convert call has settled | ✓ VERIFIED | `conversionInFlight` false after settle gates re-issue; tests pass |
| 65-09 | Never change the role=progressbar ARIA attributes or the percent width binding | ✓ VERIFIED | role, aria-valuemin/max/now and percent width preserved; tests pass |
| 65-09 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-10 | Never record a cancelled pack as a per-file error or continue to the next queued path | ✓ VERIFIED | Bridge breaks on cancelled error before `errors.push` (`physicPaintBridge.ts:2986`); tests pass |
| 65-10 | Never leave a pending cancel registered after a batch ends | ✓ VERIFIED | Guarded dispatch + picker abort + Studio finally finish release the batch (`finish_batch` `:115-118`); tests pass |
| 65-10 | Never arm a fixed timeout for a decal import request | ✓ VERIFIED | No fixed decal deadline; 60 s progress watchdog (65-13) |
| 65-10 | Never let clear_decal_conversion_cancels clear an active cancel flag | ✓ VERIFIED | `clear_pending_cancels` only removes orphan pending (`:120-130`); registry tests pass |
| 65-10 | Never consume a pending cancel more than once | ✓ VERIFIED | `pending.remove(json_path)` (`:54`); registry tests pass |
| 65-10 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-11 | Never let a cancel after the finalize checkpoint leave originals moved, backups deleted or pre-existing outputs overwritten | ✓ VERIFIED | `complete_after_finalize_with` cancel checks + rollback; tests pass; caveats WR-14-closed/WR-18/WR-15 |
| 65-11 | Never leave a partial destination in original_quixel_files when fs::copy fails | ✓ VERIFIED | `copy_file_with_cleanup` removes dst; test passes |
| 65-11 | Never treat a cancel accepted after commit_staged as a rollback | ✓ VERIFIED | No cancel check after commit_staged (`:855-857`); success test passes |
| 65-11 | Never remove or overwrite a pre-existing output during rollback | ✓ VERIFIED | `cleanup_staged` restores backups; sentinel assertions pass; caveat WR-15 |
| 65-11 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-12 | Never retain a pending cancel for a path that is not registered in a batch or whose batch has ended | ✓ VERIFIED | Pending inserted only for `batches[id]`-registered paths (`:102-110`) and removed with its batch (`finish_batch` `:115-118`); tests pass. WR-18 is an overwritten live pending, not a retained ended-batch pending |
| 65-12 | Never let two conversions of the same pack path or pack folder run at the same time | ✓ VERIFIED | `begin_conversion` refuses active path/folder (`:58-68`); tests pass; caveat WR-15 |
| 65-12 | Never let a finished conversion remove another run's active flag | ✓ VERIFIED | `finish_conversion` `Arc::ptr_eq` (`:84-93`); test passes |
| 65-12 | Never let clear_decal_conversion_cancels clear an active flag or an active folder entry | ✓ VERIFIED | `clear_pending_cancels` orphan-only pending; test passes |
| 65-12 | Never swallow a clearDecalConversionCancels rejection with a dead catch | ✓ VERIFIED | Bridge no longer calls clear; Studio finally awaits `finishDecalConversionBatch` and logs non-ok; no dead catch exists |
| 65-12 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-13 | Never let a decal import request wait without a bounded inactivity watchdog | ✓ VERIFIED | 60 000 ms watchdog armed/re-armed on validated requested-path progress; tests pass |
| 65-13 | Never reset the decal watchdog on an invalid progress payload or a path outside the requested paths | ✓ VERIFIED | Guards at `physicPaintBridge.ts:3237-3238`; tests pass |
| 65-13 | Never change the image request 15 000 ms timeout or its error message | ✓ VERIFIED | Non-decal branch `:3242-3244`; test passes |
| 65-13 | Never let a rejected emitTo reject the request handler or skip the window fallback event | ✓ VERIFIED | Result emitter try/catch (`:3282-3286`), fallback dispatches; test passes; child→main request emitTo guarded (`:3256-3266`) |
| 65-13 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-14 | Never set converting status or call importDecalPacks before beginDecalConversionBatch resolves | ✓ VERIFIED | Await `:285` precedes converting `:306` and importDecalPacks `:318`; (c14) passes |
| 65-14 | Never call beginDecalConversionBatch without the json paths only | ✓ VERIFIED | Passes `jsonPaths` (`:270-271`, `:285`); (c14) verifies json paths only |
| 65-14 | Never ignore a non-ok registerDecalConversionBatch result in the Studio port | ✓ VERIFIED | Throws `new Error(result.error)` at `PhysicsPaintStudio.tsx:12304`; Studio wiring test passes |
| 65-14 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |
| 65-15 | Never let an unnamed clear or a legacy cancel remove a live batch's registration or record a pending cancel for a batch it does not own | ✓ VERIFIED | `clear_pending_cancels` orphan-only and never removes `batches` entries (`:120-130`; tests pass); legacy `cancel_decal_conversion` passes `None` and never records pending (`:201-206`, test); `request_cancel(Some(id))` flags only the owner matching Some(id) |
| 65-15 | Never key active_folders, the D-04 existing-set compare or MceDecalSet.folder_path on an unnormalized raw path string | ✓ VERIFIED | `active_folders` keyed by `folder_identity_key` (`:63-68`); D-04 compare uses `folder_identity_key` (`services/decal_conversion.rs:1079-1081`); `folder_path` stores normalized `:1288-1290`; tests pass; caveats WR-15/WR-17 |
| 65-15 | Never leave a decal batch registered when requestImageImport dispatch fails or when the picker aborts during the registration await | ✓ VERIFIED | Guarded emitTo catch finishes batch; picker post-registration abort finishes late batch; Studio finish port; Studio finally finishes; tests pass |
| 65-15 | Never resolve the decal watchdog timeout without sending a cancel for every requested path | ✓ VERIFIED | Timeout callback loops batch-scoped (or legacy) cancel for every path before `resolveResult`; tests pass |
| 65-15 | Never start a conversion run from a closed picker or after the attempt token was bumped | ✓ VERIFIED | Guards after `openDialog` (`:258`) and `beginDecalConversionBatch` (`:286-291`); close branch bumps `importAttemptRef` (`:246`); tests (c16)/(c17) pass |
| 65-15 | Never add a new npm, pip or cargo dependency in this phase | ✓ VERIFIED | manifests unchanged |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `commands/decal_conversion.rs` | 19, 108 | WR-18: single-owner `pending` map overwritten by another live batch's cancel for the same path (review disposition open) | 🛑 Blocker | Fails 65-15 truth 1; keeps T02.5, T03.4 and the 65-02 prohibition failed: a cancelled queued pack can still convert and move originals |
| `commands/decal_conversion.rs` | 120-130, 235-244 | WR-19: impossible orphan-batch branch in `clear_pending_cancels` and stale doc comment (review disposition open) | ⚠️ Warning | Dead legacy seam with misleading doc (same machinery as IN-11); not a must-have violation |
| `commands/decal_conversion.rs` | 197-205 | IN-13: stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records | ℹ️ Info | Misleading doc comment only |
| `commands/decal_conversion.rs` | 172-183 | IN-10: panic inside conversion leaks active path/folder entries in the global registry | ℹ️ Info | Later conversions refused until restart after an unwind |
| `services/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 368-380; 3004-3030 | WR-15: platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes | ⚠️ Warning | False exclusivity refusal or wrong existing-set match on case-sensitive volumes |
| `BackgroundAssetPickerView.tsx` | 331-355 | WR-16: picker abort guard does not cover the post-import/refresh awaits | ⚠️ Warning | Stale state write after close during image-only / non-reference imports |
| `services/decal_conversion.rs` | 1068, 1174-1176, 1279-1284, 1317 | WR-17: `folder_path` normalized but persisted map and thumbnail paths keep the raw `pack_folder` | ⚠️ Warning | Identity/path inconsistency for dot-segment/symlink JSON paths |
| `lib/decalConversion.ts` + `commands/decal_conversion.rs` + `lib.rs` | 99-104; 120-130, 235-244; 966 | IN-11: dead `clear_decal_conversion_cancels` machinery and stale doc comment | ℹ️ Info | Dead seam and misleading doc comment |
| `lib/physicPaintBridge.ts` + `PhysicsPaintStudio.tsx` | 3256-3265; 12289-12296 | IN-12: duplicate `finishDecalConversionBatch` on the emit-rejection path | ℹ️ Info | Harmless idempotent double IPC |
| `services/decal_conversion.rs` | `#[allow(dead_code)]` on `complete_after_finalize_with` | IN-06 stale attribute | ℹ️ Info | Misleading attribute |
| `services/decal_conversion.rs` | 705-747 | IN-07 case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps | ℹ️ Info | False preflight error on Linux; NFD collision caught later |
| `services/decal_conversion.rs` | 748-754 | IN-08 `restore_moved_originals` silently swallows restore failures | ℹ️ Info | Left-behind originals unreported |
| `services/decal_conversion.rs` | `original_quixel_files` dir on mid-move cancel | IN-09 empty `original_quixel_files` directory left behind on a mid-move cancel | ℹ️ Info | Empty folder left on cancel |
| `PhysicsPaintStudio.tsx` | 12280-12288 | WR-01 per-file decal errors discarded when any pack succeeds | ⚠️ Warning | Partial failure silent |
| `BackgroundAssetPickerView.tsx` | 283-307 | WR-02 multi-pack progress monotonic per run and sticks at 100% after the first pack | ⚠️ Warning | Misleading progress |
| `physicPaintBridge.ts` + `decal_conversion.rs` | 2970-2979 | WR-03 folder-only lookup / id-only registration | ⚠️ Warning | Stale/dropped sets |
| `mceDecalSets.ts` | 60-68 | WR-04 Windows absolute paths rejected; TS/Rust folder comparison inconsistent | ⚠️ Warning | Cross-platform only (macOS-only app) |
| `PhysicsPaintStudio.tsx` + `imageStore.ts` | 12284-12303 | WR-05 child-realm decal-ref registry batch-replaced by current batch | ⚠️ Warning | Confirm emits nothing after refresh failure |
| `physicPaintStore.ts` | 1000-1014 | IN-01 duplicate asset URL in resolver | ℹ️ Info | Redundant URL |
| `decalConversion.ts` | 60-87 | IN-02 listen failure swallowed; callback ignores disposed | ℹ️ Info | Silent no-progress |
| `types/physicPaint.ts` | 3062-3070 | IN-03 library failure results require projectDir.length > 0 | ℹ️ Info | Failure → timeout (pre-existing) |
| `BackgroundAssetPickerView.tsx` | 490, 583-589 | UI review BLOCKER: tiles mouse-only, focus lands on disabled Confirm, return focus detached (pre-existing at phase base commit) | ⚠️ Warning | Keyboard users cannot select/confirm tiles |
| `PhysicsPaintStudio.tsx` | 12452-12453 | UI review WARNING: Confirm during conversion publishes success then calls `referencePicker.cancel()` | ⚠️ Warning | Misleading success + aborted conversion |
| `physicsPaintStudio.css` + copy | 10181-10217 | UI review WARNING: dim text contrast 2.27:1, raw Diffuse basenames, `Error: ` prefix, multi-pack newlines collapse, loading state has no visual | ⚠️ Warning | UI quality |
| `commands/decal_conversion.rs` tests | tests | Coverage gap: no test exercises two live batches cancelling the same path and both queued conversions starting cancelled (WR-18), nor case-sensitive-volume folder collisions (WR-15), close-during-post-import awaits (WR-16) or canonical map/thumbnail paths (WR-17) | ⚠️ Warning | New defects uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in `app/src-tauri/src/commands/decal_conversion.rs`; no stub implementations (`unimplemented!`, `todo!`, `#[ignore]`). No dependency manifest changes. Prior findings CR-01..CR-08, WR-06..WR-14 and IN-04/IN-05 are fixed in code and tests (WR-14 closed this round by 3758add80); `65-REVIEW-DISPOSITION.md` still records all 40 rows as `open` (rows preserved by the disposition gate and not re-triaged after the edits). New findings WR-18, WR-19, IN-13 and IN-10 remain open.

### Human Verification Required

Even though overall status is `gaps_found` (precedence over human_needed), the following live UI checks remain outstanding for this UI-hinted phase:

1. **Reference picker PNG/JPEG import**
   **Test:** Open the Photo Reference picker, pick a PNG and separately an RGBA PNG/JPEG, confirm. Also close the picker while a pending image import is still running, then reopen it.
   **Expected:** Tile imports into project image library, becomes the placed reference, alpha honored; Confirm emits exactly one id; a second pick replaces the first; tap clears. After the close-during-import test, the reopened picker's listings/status must not be clobbered by the stale import (WR-16 currently allows the stale write).
   **Why human:** Visual placement, alpha appearance and live picker flow cannot be verified programmatically.

2. **Decal conversion live flow**
   **Test:** Pick a Quixel pack JSON in the reference dialog; observe conversion progress; wait for the Diffuse tile to appear and auto-select; Confirm.
   **Expected:** A styled inline progressbar (track, accent fill, percent text) is visible during conversion and progresses through the milestones (15/18/90/95/98); after success the Diffuse tile is auto-selected and one Confirm sets the reference source.
   **Why human:** Visual progressbar appearance and live picker flow cannot be verified programmatically (CSS presence and auto-select are verified in code/tests).

3. **Cancel during conversion and repeat-cancel**
   **Test:** Start a decal conversion (single and multi-pack), press Cancel while it runs; also press Cancel during the short window after confirming before the converting state appears; then re-import the same pack right after cancelling a still-running conversion and cancel the retry. Also try two overlapping cancelled imports of the same pack in quick succession (cancel both before either conversion starts).
   **Expected:** Picker returns to idle, no refresh/auto-select/error status, conversion stops, queued packs do not convert, picker never stuck importing/converting. Fixed: cancel during the registration await (WR-10); failed request dispatch releases the batch (WR-11); cancel after the post-finalize checkpoint is honored; batch ids isolate overlapping retries (CR-08); the watchdog cancels server work (WR-12); cancel for a queued path active under another batch records pending (WR-14). Expected to FAIL residual WR-18: when two live batches both cancel the same not-yet-started path, the second cancel overwrites the first batch's pending cancel and the first batch's conversion can still start uncancelled (writing outputs and moving originals).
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
   **Expected:** Pre-existing converted outputs are restored byte-for-byte and originals are never overwritten/deleted (CR-04/CR-05/WR-06/WR-07/CR-07/CR-08 closed for identical normalized folder keys); duplicate case-folded basenames are rejected up front; a failed copy leaves no partial file; dot-segment/symlink spellings resolve to one identity (WR-13 closed). Expected to FAIL edge cases: WR-15 (case-differing folders on a case-sensitive APFS volume collapse to one key); WR-17 (dot-segment/symlink JSON path stores canonical `folder_path` but raw-spelled `maps.*.path`/`thumbnail_path`).
   **Why human:** Destructive filesystem edge cases and timing.

7. **Picker keyboard and focus (pre-existing)**
   **Test:** Navigate the reference picker with the keyboard only; close it and check focus restoration.
   **Expected:** Tiles are focusable/selectable with Enter/Space, initial focus lands on a control in the picker, focus returns to the dialog opener.
   **Why human:** Visual/keyboard behavior; UI-review BLOCKER pre-dates Phase 65.

### Gaps Summary

Phase 65 delivers the full conversion pipeline and reference-import plumbing: Rust decal conversion with Diffuse/Specular/Gloss/AO/Normal/Height, colorSpace recording, OpenGL green-up storage, deterministic lossless WebP output, fail-closed parsing, dual-language manifest `decal_sets`, absolute-path library references, reopening hydration and missing state, picker single-select and one-id Confirm. All 3 requirements remain satisfied and decision coverage is 17/17. Fresh evidence this round: Rust `decal_conversion` filter 80 passed (including the new WR-14 regression test), 0 failed; targeted vitest 830 passed, 1 skipped across the 5 phase test files; `tsc --noEmit` exit 0; `cargo check` exit 0; decision coverage 17/17; fingerprint recomputed over the 62 covered files (`v4:sha256:e5403c20…`).

The gap-closure commit `3758add80` closed **WR-14**: `request_cancel` now returns early only after flagging an active conversion owned by the calling batch, and a batch-scoped cancel for a registered queued path falls through to the `batches[id]` pending insertion. The added regression test `cancel_for_a_queued_batch_path_active_under_another_batch_records_pending` exercises the A-active/B-queued scenario and passes. The full Rust `decal_conversion` suite (80 tests) and the batch-id registry tests remain green.

The phase stays `gaps_found` (baseline score 47/49) because of a new residual defect found by the post-fix review:

- WR-18 (warning, blocking): `pending` is a single-owner `HashMap<String, u64>` (`app/src-tauri/src/commands/decal_conversion.rs:19`), and `request_cancel` inserts unconditionally (`:108`). With path P registered in two live batches A and B, `request_cancel(P, Some(A))` records `pending[P] = A`, then `request_cancel(P, Some(B))` overwrites it with `pending[P] = B`. When A later calls `begin_conversion(P, ..., Some(A))`, the pending lookup sees `B` instead of `A`, so the conversion starts **uncancelled** — the cancelled pack converts, writes outputs and moves originals into `original_quixel_files`. This is the same failure class as WR-14 (and CR-06) reached through two cancels instead of one cancel plus an active conversion. It keeps 65-02 T02.5, 65-03 T03.4 and the 65-02 prohibition failed, and fails 65-15 truth 1's "pending cancels ... scoped to that id" clause. Fix: keep every pending owner per path (e.g. `pending: HashMap<String, HashSet<u64>>`), insert the calling batch id, consume only the calling batch's pending owner in `begin_conversion`, and remove only the batch's owners in `finish_batch`; add the two-live-batch cancel regression test described in the gaps frontmatter.

Non-blocking findings: WR-19 (impossible orphan-batch branch in `clear_pending_cancels` + stale doc comment), IN-13 (stale doc comment on `cancel_decal_conversion`), IN-10 (panic leaks active registry entries), plus the previously open WR-15, WR-16, WR-17, IN-11 and IN-12.

WR-18 sits in `app/src-tauri/src/commands/decal_conversion.rs`, which was git-modified after the prior `verified:` timestamp (commit 3758add80), so the convergence evidence gate (#3304) treats it as a regression and it blocks. The structured `gaps` frontmatter is ready for `/gsd-plan-phase --gaps`.

---

_Verified: 2026-12-15T17:46:11Z_
_Verifier: Claude (gsd-verifier)_
