---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-15T12:22:00Z
status: gaps_found
score: 45/49 must-haves verified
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
covered_digest: "v4:sha256:75511ce6a4f837a174a5c3782a515deb3dae0617a10983fb92a7f21112c1c43e"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "Roadmap SC1: after a decal conversion the Diffuse tile is auto-selected"
    status: partial
    reason: "CR-03: requestImageImport applies an unconditional fixed 15 s timeout (physicPaintBridge.ts:3185) and resolves a failedImageImportResult with Image import request timed out; the reference listener is removed in finally while the main realm keeps converting, writing and moving originals. Any conversion that runs longer than 15 s surfaces as an error status with no auto-selected Diffuse tile. The other SC1 clauses (PNG/JPEG import, single-select, Confirm one id, RGBA alpha) passed."
    artifacts:
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "requestImageImport line 3185 hard-codes a 15_000 ms timeout for kind decal conversions; kind forwarding is correct but the timeout is not conversion-length aware"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "reference importImages finally clears activeConversion and the timeout result ends the run, so the late completion cannot auto-select the Diffuse tile"
    missing:
      - "No fixed request timeout for decal conversions (or a conversion-progress-driven deadline) so long conversions still resolve and auto-select the Diffuse tile"
      - "A timed-out request must not leave the main realm's conversion and original moves running silently"
  - truth: "65-02 T02.5: A failure or cancel leaves zero new or partial files and leaves every original in place; on success the pack JSON and its map files move into original_quixel_files inside the pack folder"
    status: failed
    reason: "CR-04: finalize_staged renames over a pre-existing output (sets renamed=true) and cleanup_staged unconditionally deletes dest_path on any later failure/cancel, destroying previously converted outputs. CR-05: the originals-move preflight checks only destination.exists() on disk, not duplicate basenames among the pack's own sources, so a later move overwrites a user original; the rollback branch removes destination when both source and destination are files and can delete a legitimate destination, so on failure the original is not left in place."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "finalize_staged (464-495) overwrites dest and sets renamed=true; cleanup_staged (497-506) deletes dest_path unconditionally"
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "originals-move preflight (779-823) and move loop/rollback (942-980) do not detect inter-source basename collisions; rollback removes destination"
    missing:
      - "Rollback of a re-conversion must preserve or restore pre-existing converted outputs instead of deleting them"
      - "Preflight must reject duplicate basenames among to_move (or stage collision-free destinations) and rollback must never delete a pre-existing user file"
  - truth: "65-03 T03.3: During a decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow the percent) while staying visible, driven only by progress payloads for the active json paths in non-decreasing order"
    status: failed
    reason: "UI review BLOCKER: the progressbar markup carries role=progressbar and aria-valuenow, and the active-path/non-decreasing filter works, but the classes physics-paint-background-picker-progress, -progress-fill and -progress-text have zero CSS rules anywhere in the app (only TSX occurrences at lines 516/524/527); the fill div carries only inline width and is 0 px tall with no track or text styling, so the progressbar is invisible."
    artifacts:
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "progressbar markup lines 512-531 uses unstyled classes; only inline width on the fill"
      - path: "app/src/components/physic-paint/physicPaintStudio.css"
        issue: "missing rules for the three progress classes (the status class exists at 10181, the progress classes do not)"
    missing:
      - "CSS for the inline progress track, fill height/colour and progress text so the progressbar is actually visible during conversion"
  - truth: "65-03 T03.4: Cancel during conversion calls cancelDecalImport for the active paths, keeps the picker open at idle, unsubscribes, and ignores the cancelled outcome; after success the Diffuse tile is auto-selected and one Confirm sets the reference source"
    status: failed
    reason: "CR-01: activeConversion is a plain local let reset on every Studio render (PhysicsPaintStudio reads referencePicker.status.value at 13151 and decalRefs.value at 13159 in the render body), so cancel() sees null and skips setting run.cancelled, unsubscribing and calling ports.cancelDecalImport; the late import resolution still refreshes, auto-selects and errors while Rust keeps converting. CR-02: for a multi-pack conversion, cancel_decal_conversion only flags a path already registered (started) in the Rust registry; queued packs are not registered, and the bridge importDecals loop continues after a cancelled pack returns ok false, so queued packs still convert and move originals while the picker stays importing. CR-03 also aborts the request after 15 s."
    artifacts:
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "activeConversion declared with let at 133-138 inside the hook; cancel() at 194-212 reads it after a re-render reset"
      - path: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
        issue: "render-body signal reads of referencePicker.status.value and decalRefs.value (13151, 13159) re-run the hook and reset activeConversion"
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "importDecals sequential loop (2961-2986) continues after a cancelled pack and starts queued packs"
      - path: "app/src-tauri/src/commands/decal_conversion.rs"
        issue: "cancel_decal_conversion sets a flag only for an already registered in-flight path (33-39, 68-75)"
    missing:
      - "Keep the active conversion run in a render-stable holder (signal/ref/store) so cancel() reaches the run, unsubscribes and calls cancelDecalImport"
      - "Cancellation must stop queued packs (bridge loop checks the cancelled run before each path; Rust must honour a pre-cancel or the bridge must stop issuing converts)"
      - "Clear the importing/active state when cancel is honoured so the picker returns to idle"
  - truth: "65-03 prohibition: Never let a cancelled conversion refresh the library, select a tile or show an error status"
    status: failed
    reason: "CR-01: because cancel() never sets run.cancelled after the activeConversion reset, the in-flight import resolution still calls refreshLibrary/refreshDecalLibrary, auto-selects selectedIds.value = [decalIds[0]] and sets status error."
    artifacts:
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "run.cancelled is never set after the activeConversion reset"
    missing:
      - "A cancelled run flag that survives renders and suppresses refresh, auto-select and error status"
  - truth: "65-03 prohibition: Never close the picker on a cancel during conversion and never leave it stuck in converting"
    status: failed
    reason: "CR-02: cancel cannot stop queued packs and the bridge importDecals loop keeps awaiting each pack, so the picker stays importing/converting until the whole queue resolves or errors."
    artifacts:
      - path: "app/src/lib/physicPaintBridge.ts"
        issue: "the sequential importDecals loop does not abort on cancel"
      - path: "app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx"
        issue: "status remains importing until the loop resolves"
    missing:
      - "Break the queued conversion loop on cancellation and return the picker to idle"
  - truth: "65-02 prohibition: Never leave a partial output, a moved original or a manifest record after a cancel or failure"
    status: failed
    reason: "CR-04 deletes pre-existing outputs during rollback of a re-conversion; CR-05 rollback can delete a destination or leave an overwritten original; CR-01/CR-02 mean a UI cancel leaves the Rust conversion running and can move originals after the user cancelled."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "cleanup_staged deletes dest_path after successful renames on later failure/cancel"
    missing:
      - "Per-file rollback that restores pre-existing outputs and originals, and a cancellation path that stops conversion before the originals-move step"
  - truth: "65-02 prohibition: Never delete or modify originals beyond moving them into original_quixel_files inside the pack folder"
    status: failed
    reason: "CR-05: duplicate basenames among pack sources pass preflight (only destination.exists() is checked) so a later move overwrites a user original; the rollback branch removes a destination file that may be a legitimate user original."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "originals preflight 779-823 misses inter-source basename duplicates; rollback 942-980 removes destination"
    missing:
      - "Fail-closed preflight on duplicate basenames and a rollback that never deletes pre-existing files"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-15T12:22:00Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✗ FAILED (partial) | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2); the auto-select-after-conversion clause fails when a conversion exceeds the fixed 15 s request timeout (CR-03, `physicPaintBridge.ts:3185`) → timeout error, no auto-select |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP with A=opacity luma, per-map color_space recorded verbatim, normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; Rust tests `writes_specular_gloss_ao_and_normal_with_opacity_alpha`, `uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name`, `decodes_jpeg_source_maps_verbatim`, `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map`. Linearise-on-use and 2c−1 normal decode are consumer-side contracts per D-08 (no baked transform; no consumer this phase by design) |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge passes existing decal_set for folder; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests (decode-failed / asset-not-found, verdict null). Note WR-04: Windows absolute paths rejected by `readAbsolutePath` (app is macOS-only per PROJECT.md) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet`; Rust tests |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | basecolor/opacity stage in `decal_conversion.rs`; `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts` + 8 passing tests; registered in `lib.rs` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path`; `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` |
| T01.5 | Malformed/incomplete pack fails closed with named error naming role or path, writes nothing | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME (pre-existing); `lib.rs` `generate_handler` registers both decal commands; bridge/Studio tests |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests pass |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; bridge passes `existing` matched by folder_path |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `decal_conversion.rs` per-map stage; round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max abs deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5`; `build_height_rgba`; Rust tests |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows (height bump else displacement) |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100` |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✗ FAILED | CR-04: `cleanup_staged` deletes pre-existing outputs overwritten by `finalize_staged` on later failure/cancel. CR-05: originals preflight misses duplicate basenames among pack sources; rollback can delete a destination. See gaps |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution in `resolve_pack_folder` |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; `progress_callback_sees_monotonic_ladder_ending_at_100`; `cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved`. (Multi-pack queue cancel is T03.4/CR-02) |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; trivial-payload retry method=1; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` 361-374 + passing r/h/c picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✗ FAILED | ARIA + active-path/non-decreasing filter verified, but the three progress CSS classes have zero rules anywhere → invisible bar (UI-review BLOCKER). See gaps |
| T03.4 | Cancel during conversion calls cancelDecalImport for active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✗ FAILED | CR-01: `activeConversion` plain `let` reset every Studio render → cancel() sees null and skips cancelled flag/unsubscribe/cancelDecalImport. CR-02: queued packs keep converting and picker stays importing. CR-03: 15 s timeout aborts. See gaps |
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
| T05.3 | importDecals rejects non-.json named error, resolves pack folder (parent or grandparent original_quixel_files), passes existing decal_set for folder, adds converted set to imageStore, returns refs | ✓ VERIFIED | `physicPaintBridge.ts` 2961-3006 + tests (WR-03 caveat: folder-only identity) |
| T05.4 | imageStore decalSets/libraryDecalRefs signals; idempotent addDecalSet; toMceLibraryDecalRefs; validating loadFromLibraryDecalRefs; getById decal branch synthetic ImportedImage project_path=source_path; reset clears both | ✓ VERIFIED | `imageStore.ts` 42-315, 424-430 + tests |
| T05.5 | requestImageImport forwards kind image \| audio \| decal (default image) | ✓ VERIFIED | `physicPaintBridge.ts` 3170-3195 (`kind: kind ?? 'image'`) + tests |
| T06.1 | hydrateReferenceSourceImagesFromLibrary resolves fallback decalRef via assetUrl(source_path) after getById before fallback join; getById synthetic resolves source_path as project_path | ✓ VERIFIED | `physicPaintStore.ts` 1026-1035 + tests |
| T06.2 | Picker lists images first then one Diffuse tile per decal ref (thumbnailUrl assetUrl(thumbnail_path), name original_filename); JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id after conversion | ✓ VERIFIED | Picker tests (tile list, routing, auto-select) — auto-select after a >15 s conversion fails per CR-03 (tracked R-SC1/T03.4) |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading result.decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker hydrate fallback | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12266-12310, 12423-12454 + tests |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result with refs loads them returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx` 12280-12288 + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets(project.decal_sets ?? []); updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` 461, 538 + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` 201-231 + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs` 39-41, `types/project.ts` 34; cargo tests compile and pass |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass (2 tests) |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes; ALLOWED_ONE_LANGUAGE pinned size 1 |

**Score:** 45/49 truths verified (0 present, behavior-unverified)

### Deferred Items

None. Phases 66-68 (placement/stamp, projection commit, relief) do not cover the decal conversion cancel, timeout, rollback or preflight defects. Per D-08, linearisation-on-use and the normal 2c−1 decode are consumer-side contracts for later projection/relief phases; no Phase 65 truth claimed their application, so nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None — initial verification, not re-verification.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (subtle defects) | 2463 lines; substantive; wired from commands; CR-04/CR-05 rollback defects |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry + progress emit | ✓ VERIFIED | 75 lines; registered in `lib.rs`; CR-02 queue-cancel gap |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | Line 39-41 default + skip_serializing_if |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, `lib.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src/types/project.ts`, `app/src/types/physicPaint.ts` | Wire types and guards | ✓ VERIFIED | Mce* types, isMceLibraryImageRef, decalRefs guards |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | safeInvoke + progress subscribe + cancel |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/timeout | ✓ VERIFIED (defects CR-02/CR-03) | Decal branch wired; sequential loop + fixed 15 s timeout are gaps |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | Lines 461, 538 |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 duplicate URL note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Reference picker controller + progressbar | ⚠️ ORPHANED WIRING DEFECT | Substantive and wired, but CR-01 activeConversion reset, CR-02 stuck import, T03.3 unstyled progressbar |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ⚠️ PARTIAL | Wired; render-body signal reads at 13151/13159 trigger CR-01; WR-01/WR-05 warnings |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` | ✓ WIRED | Registered in `lib.rs`; tests pass |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` | ✓ WIRED | Service call |
| `commands/decal_conversion.rs` | `lib.rs` | generate_handler both commands | ✓ WIRED | Compiles |
| `lib/decalConversion.ts` | Rust service | subscribe `decal-conversion-progress`, `cancel_decal_conversion` | ✓ WIRED | Event payload validated; cancel single-flight works |
| `cancel_decal_conversion` | queued/registered flags | Rust registry | ⚠️ PARTIAL | Only flags an already registered (started) path (CR-02) |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | Follows `WebPLosslessCodec` / `encode_mask_webp` |
| `BackgroundAssetPickerView.tsx` | `lib/decalConversion.ts` | subscribeConversionProgress / cancelDecalImport ports in Studio | ⚠️ PARTIAL | Ports wired; run state lost on render (CR-01) |
| `PhysicsPaintStudio.tsx` | `lib/decalConversion.ts` | referencePicker ports | ✓ WIRED | Helpers wired (CR-01 still breaks cancel) |
| `BackgroundAssetPickerView.tsx` | `lib/physicPaintBridge.ts` | importDecalPacks vs importFiles routing | ✓ WIRED | JSON → decal kind, image → importFiles |
| `PhysicsPaintStudio.tsx` | `stores/physicPaintStore.ts` | handleConfirmReferencePicker decalRefs fallback | ✓ WIRED | Line 12449 passes decalRefs |
| `usePhysicsPaintLaunchIntegration.ts` | `stores/imageStore.ts` | loadFromLibraryDecalRefs then both hydrations | ✓ WIRED | Lines 230-255 |
| `stores/physicPaintStore.ts` | `stores/imageStore.ts` | resolveReferenceSourceAssetUrls getById + fallback decalRefs | ✓ WIRED | Duplicate URL push per IN-01 |
| `stores/projectStore.ts` | `stores/imageStore.ts` | buildMceProject / hydrateFromMce | ✓ WIRED | Lines 461, 538 |
| `services/project_io.rs` | `models/project.rs` | serde round-trip `decal_sets` | ✓ WIRED | Tests pass |
| `stores/imageStore.ts` | `lib/mceDecalSets.ts` | loadFromMceDecalSets → readMceDecalSets | ✓ WIRED | Fail closed |
| `types/project.ts` | `models/project.rs` | mirror + mceFieldContract pins | ✓ WIRED | Test passes |
| `types/physicPaint.ts` | `lib/physicPaintBridge.ts` | result shapes + decal port guards | ✓ WIRED | Tests pass |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` | importDecals → convertDecalPack | ✓ WIRED | Sequential loop (CR-02) |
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
| Picker progress percent | decal-conversion-progress events → `status.percent` → inline style width | Rust emit + TS listener | Yes | ⚠️ STATIC (CSS missing — renders invisibly, T03.3) |
| Cancel signal | `cancel()` → ports.cancelDecalImport → Rust flag | UI event | Broken by CR-01 (run reset) | ✗ DISCONNECTED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Rust decal converter + sips + determinism + cancel | `cargo test --manifest-path app/src-tauri/Cargo.toml decal` | 36 passed, 0 failed (54.38s) | ✓ PASS |
| Rust decal_sets serde round-trip | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` | 2 passed, 0 failed | ✓ PASS |
| Targeted vitest trio (decal, picker, bridge, projectStore, stores, launch, types) | `pnpm --filter efx-motion-editor exec vitest run ...` (11 files) | 1110 passed, 1 failed (63-05 brush-tip timeout under cargo load; re-ran alone: 27 passed, 175 skipped in 1.27s — pre-existing flaky), 1 skipped pre-existing (`it.skip`), 9 todo pre-existing | ✓ PASS (flaky unrelated) |
| Decision coverage gate | `gsd_run query check.decision-coverage-verify .planning/phases/65-...` | exit 0, 17/17 honored, not_honored [] | ✓ PASS |
| Progressbar CSS existence | grep `physics-paint-background-picker-progress` across app | only TSX occurrences (lines 516/524/527), zero CSS rules | ✗ FAIL (T03.3) |

### Probe Execution

None — no migration/tooling probe scripts are declared or present for this phase; `scripts/*/tests/probe-*.sh` discovery yielded nothing relevant. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter |
| PROJ-02 | 65-01, 65-02, 65-03, 65-05, 65-06, 65-07 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified; conversion robust-rollback defects (CR-04/CR-05) and multi-pack cancel (CR-02) are plan-truth failures tracked in gaps, not core conversion failures |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter.

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate checks decision coverage, not behavioral correctness; the code-review findings below still fail specific truths (e.g. D-02 progress display rendered unstyled, D-17 auto-select after >15 s conversion broken).

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust decal 36 + decal_sets 2; vitest phase-targeted 11 files, 1110 pass |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (`physicPaintBridge.test.ts:4173`) and 9 `it.todo` (`projectStore.test.ts:873-887`, gl_transition) unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, sips dimensions, event payloads, selection state, error names) |
| Flaky | One pre-existing 63-05 brush-tip realm timeout under parallel cargo load; passes alone |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor |
| Verdict | PASS |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce | ✓ VERIFIED | Outputs written in pack folder; manifest absolute paths only |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave partial output, moved original or manifest record after cancel/failure | ✗ VIOLATED | CR-04 deletes pre-existing outputs; CR-05 overwrites/deletes originals; CR-01/02 UI cancel leaves Rust running |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✗ VIOLATED | CR-05 duplicate basenames overwrite user original; rollback removes destination |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✗ VIOLATED | CR-01: `run.cancelled` never set after render reset |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests (WR-02 stuck-at-100 is a display warning, not a prohibited accept) |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✗ VIOLATED | CR-02: queued packs keep loop awaiting; importing stuck |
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

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/src-tauri/src/services/decal_conversion.rs` | 464-506, 779-823, 942-980 | Rollback destroys pre-existing outputs (CR-04); originals preflight misses duplicate basenames, rollback deletes destination (CR-05) | 🛑 Blocker (review finding, disposition open) | T02.5 + two prohibitions failed; data-loss risk on re-conversion failure/cancel |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | 133-138, 194-212 | Plain `let activeConversion` reset every Studio render (CR-01) | 🛑 Blocker (review finding, disposition open) | Cancel never cancels; T03.4 + prohibition failed |
| `app/src/lib/physicPaintBridge.ts` + `commands/decal_conversion.rs` | 2961-2986, 33-39, 68-75 | Queued packs continue after cancel (CR-02) | 🛑 Blocker (review finding, disposition open) | Picker stuck importing; T03.4/prohibition failed |
| `app/src/lib/physicPaintBridge.ts` | 3185 | Fixed 15 s timeout aborts decal conversion request (CR-03) | 🛑 Blocker (review finding, disposition open) | R-SC1 auto-select fails for >15 s conversions |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | 516, 524, 527 | Progress classes unstyled (UI-review BLOCKER) | 🛑 Blocker (UI review) | T03.3 progressbar invisible |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 12280-12288 | Per-file decal errors discarded when any pack succeeds (WR-01) | ⚠️ Warning | Partial failure silent |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | 256-263 | Multi-pack progress sticks at 100% after first pack (WR-02) | ⚠️ Warning | Misleading progress |
| `app/src/lib/physicPaintBridge.ts` + `decal_conversion.rs` | 2970-2979, folder-only skip | Folder-only decal identity on lookup/skip; id-only addDecalSet (WR-03) | ⚠️ Warning | Stale/dropped sets |
| `app/src/lib/mceDecalSets.ts` | 60-68 | Windows absolute paths rejected; TS/Rust folder comparison inconsistent (WR-04) | ⚠️ Warning | Cross-platform only (macOS-only app) |
| `PhysicsPaintStudio.tsx` + `imageStore.ts` | 12284-12303, loadFromLibraryDecalRefs | Child realm decal-ref registry batch-replaced by current batch (WR-05) | ⚠️ Warning | Confirm emits nothing after refresh failure |
| `app/src/stores/physicPaintStore.ts` | 1000-1014 | Duplicate asset URL in resolveReferenceSourceAssetUrls (IN-01) | ℹ️ Info | Redundant URL |
| `app/src/lib/decalConversion.ts` | 60-87 | listen failure swallowed; callback ignores disposed (IN-02) | ℹ️ Info | Silent no-progress |
| `app/src/types/physicPaint.ts` | 3062-3070 | Library failure results require projectDir.length > 0 (IN-03) | ℹ️ Info | Failure → 15 s timeout (pre-existing) |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in phase-changed non-test files. No stub implementations (`unimplemented!`, `todo!`, `#[ignore]`, `return null;`, `=> {}`, placeholder copy) found in phase-changed files. No dependency manifest changes. All 13 code-review findings in `65-REVIEW-DISPOSITION.md` remain disposition `open`.

### Human Verification Required

Even though overall status is `gaps_found` (precedence over human_needed), the following live UI checks remain outstanding for this UI-hinted phase:

1. **Reference picker PNG/JPEG import**
   **Test:** Open the Photo Reference picker, pick a PNG and separately an RGBA PNG/JPEG, confirm.
   **Expected:** Tile imports into project image library, becomes the placed reference, alpha honored; Confirm emits exactly one id; a second pick replaces the first; tap clears.
   **Why human:** Visual placement, alpha appearance and live picker flow cannot be verified programmatically.

2. **Decal conversion live flow**
   **Test:** Pick a Quixel pack JSON in the reference dialog; observe conversion progress; wait for the Diffuse tile to appear and auto-select; Confirm.
   **Expected:** An inline progressbar is VISIBLE during conversion; after success the Diffuse tile is auto-selected and one Confirm sets the reference source.
   **Why human:** The progressbar currently has no CSS (UI-review BLOCKER, T03.3) — expected to fail visually; conversions >15 s are expected to time out (CR-03).

3. **Cancel during conversion**
   **Test:** Start a decal conversion (single and multi-pack), press Cancel while it runs.
   **Expected:** Picker returns to idle, no refresh/auto-select/error status, conversion stops, queued packs do not convert, originals untouched, picker never stuck importing/cancelling.
   **Why human:** Real-time cancellation and queue drain cannot be checked with grep; expected to FAIL per CR-01/CR-02.

4. **Long conversion**
   **Test:** Convert a real high-resolution pack that takes longer than 15 s.
   **Expected:** Conversion completes and the Diffuse tile auto-selects without a timeout error.
   **Why human:** Timing depends on real hardware/pack; expected to fail per CR-03.

5. **Reopen and missing asset**
   **Test:** Save the project, reopen, and remove one converted decal Diffuse file on disk, then reopen again.
   **Expected:** Reopened doc shows the reference from the manifest by absolute path; missing file shows the existing missing state (no crash, no fallback path).
   **Why human:** Reopen and missing-state presentation are visual.

6. **Re-conversion failure safety**
   **Test:** Re-convert a pack with pre-existing outputs after making a later stage fail (e.g. cancel mid-way), and convert a pack whose source files share a basename.
   **Expected:** Pre-existing converted outputs are preserved, user originals never overwritten/deleted.
   **Why human:** Destructive filesystem edge cases; expected to fail per CR-04/CR-05.

### Gaps Summary

Phase 65 delivered the full conversion pipeline and reference-import plumbing: Rust decal conversion with Diffuse/Specular/Gloss/AO/Normal/Height, colorSpace recording, OpenGL green-up storage, deterministic lossless WebP output, fail-closed parsing, dual-language manifest `decal_sets`, absolute-path library references, reopening hydration and missing state, picker single-select and one-id Confirm. All 3 requirements are satisfied and decision coverage is 17/17.

Four must-have truths fail, driven by open code-review findings and the UI review:
- The reference picker's conversion cancellation is non-functional (CR-01: `activeConversion` is a plain local reset every Studio render; CR-02: queued packs continue and the picker stays importing), so T03.4 and two 65-03 prohibitions fail; plus R-SC1's auto-select-after-conversion clause fails when conversion exceeds the fixed 15 s request timeout (CR-03).
- The inline conversion progressbar has no CSS at all (UI-review BLOCKER), so T03.3's visible progressbar fails even though ARIA and active-path filtering work.
- Rollback safety fails (CR-04: cleanup deletes pre-existing outputs overwritten by a re-conversion; CR-05: originals preflight misses duplicate basenames and rollback can delete a user original), so T02.5 and two 65-02 prohibitions fail.

No deferred items; nothing was re-verified (initial verification). Remaining review warnings and info findings are recorded above. The structured `gaps` frontmatter is ready for `/gsd-plan-phase --gaps`.

---

_Verified: 2026-12-15T12:22:00Z_
_Verifier: Claude (gsd-verifier)_
