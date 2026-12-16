---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-16T14:15:26Z
status: gaps_found
score: 90/94 must-haves verified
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
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-16-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-16-SUMMARY.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-17-PLAN.md",
  ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-17-SUMMARY.md",
  "app/src-tauri/Cargo.toml",
  "app/src-tauri/src/commands/decal_conversion.rs",
  "app/src-tauri/src/commands/mod.rs",
  "app/src-tauri/src/commands/project.rs",
  "app/src-tauri/src/lib.rs",
  "app/src-tauri/src/models/project.rs",
  "app/src-tauri/src/services/decal_conversion.rs",
  "app/src-tauri/src/services/mod.rs",
  "app/src-tauri/src/services/project_io.rs",
  "app/src-tauri/tauri.conf.json",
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
  "app/src/types/project.ts"
]
covered_digest: "v4:sha256:aa49d2fb3f90d7454f95116ef60874d96886f13539e1d085760589605a847a26"
behavior_unverified: 0
overrides_applied: 0
decision_coverage:
  honored: 17
  total: 17
  not_honored: []
re_verification:
  previous_status: human_needed
  previous_score: 94/94
  gaps_closed:
    - "G-65-4 live re-UAT (the prior sole human_verification item): 65-UAT.md updated 2026-12-16T13:52:03.378Z, status complete, test 8 result pass, G-65-4 status resolved (resolved_by 65-16-PLAN.md, resolved_at 2026-12-16); the real 8K no-opacity pack now converts and one Confirm sets the reference source"
  gaps_remaining: []
  regressions:
    - "T01.2, T02.1, T02.3, P16-2 FAILED and the 65-02 prohibition 'Never make conversion lossy, order-dependent, or dependent on JSON row order for output bytes' VIOLATED: commit 516632c61 switched encode_webp to lossy WebP q80 (config.lossless = 0) superseding CONTEXT D-09 without a VERIFICATION.md override; D-09 text and the plan truths/prohibition are unchanged"
    - "CR-11 (65-REVIEW.md critical, open): encode_webp keeps config.alpha_compression = 0 in lossy mode (0 = ALPHA_NO_COMPRESSION raw alpha in libwebp), storing every non-opaque alpha plane raw (~96 MiB per 4K pack, ~384 MiB per 8K pack); the pinning test expects alpha_compression = 0 (decal_conversion.rs:4019) and asserts no size bound"
gaps:
  - truth: "The converted Diffuse is RGBA with RGB = the decoded basecolor pixels verbatim and A = the opacity luma byte, straight alpha, at source resolution, written lossless WebP beside its _Diffuse_thumb.webp thumbnail (D-06, D-09, D-11, D-14)."
    status: failed
    reason: "Commit 516632c61 switched encode_webp to lossy WebP q80 (config.lossless = 0, LOSSY_WEBP_QUALITY = 80.0 at services/decal_conversion.rs:51,489,494); decoded Diffuse/thumbnail RGB is lossy-close, not verbatim, and the output is not lossless WebP. No override exists in VERIFICATION.md, and 65-CONTEXT.md D-09 (line 46) still states 'lossless WebP ... No second lossy generation on data maps'."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "encode_webp (:486-514) sets config.lossless = 0 and config.quality = 80.0; LOSSY_WEBP_QUALITY = 80.0 at :51; Diffuse tests relaxed to assert_lossy_rgb_close (tolerance 48.0 at :1918, :2409, :2536, :2593)"
      - path: ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md"
        issue: "D-09 (line 46) still records the lossless WebP profile; the supersession lives only in the commit message and a code comment"
    missing:
      - "Record the deviation: add an overrides entry for this must-have and update 65-CONTEXT.md D-09 (and the affected plan truths/prohibition) to the lossy q80 profile; OR restore the lossless profile (config.lossless = 1, exact = 1, quality = 100.0, method = 6) in encode_webp and its tests"
  - truth: "All six converted maps exist as RGBA lossless WebP at source resolution: RGB is the decoded source map verbatim and A is the opacity luma byte, straight alpha, with RGB kept under alpha 0 (D-06, D-09)."
    status: failed
    reason: "Same lossy q80 switch: all six maps encode lossy (config.lossless = 0), RGB is lossily approximated (tests assert tolerances 8.0/12.0/48.0 via assert_lossy_rgb_close at :1720, not byte equality) and the outputs are not lossless WebP. Alpha bytes remain exact and RGB under alpha 0 is preserved in the encoder buffer (exact = 1)."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "encode_webp (:486-514) lossy q80; webp_round_trip_matches_encoder_input_for_all_seven_outputs renamed/relaxed to lossy_outputs_stay_close_to_their_encoder_input_for_all_seven_outputs (:3926)"
      - path: ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md"
        issue: "D-09 lossless profile not superseded in CONTEXT"
    missing:
      - "Accept the deviation via an override (and sync D-09/plan truths/prohibition) or restore the lossless WebP profile"
  - truth: "Each map records its JSON color_space verbatim and the pixels are not transformed; the Normal map is stored verbatim OpenGL green-up and never flipped or rescaled (D-08)."
    status: failed
    reason: "color_space is still recorded verbatim and the Normal remains OpenGL green-up never flipped/rescaled, but the Normal map is no longer stored verbatim: lossy q80 encoding alters decoded RGB (normal_map_keeps_source_bytes_in_the_encoder_buffer_and_green_up_sign :2426 checks exact source bytes only in the encoder buffer and assert_lossy_rgb_close 8.0 at :2459 on decoded pixels)."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "Normal output encoded lossy q80 (:486-514, test :2426-2459); 'stored verbatim' no longer holds for the written WebP"
    missing:
      - "Override/contract sync for the lossy q80 decision, or restore lossless encoding so Normal bytes round-trip verbatim"
  - truth: "When the pack has no opacity map, every converted map (Diffuse, Specular, Gloss, AO, Normal, Height) and the Diffuse thumbnail carry alpha 255 at every pixel; Diffuse RGB stays the source basecolor bytes verbatim and the other map RGBs stay their decoded source bytes (PROJ-02)."
    status: failed
    reason: "Alpha 255 at every pixel still holds (assert_alpha_exact), but the RGB clauses fail: lossy q80 makes decoded Diffuse and other-map RGB lossy-close to source; converts_pack_without_opacity_row_as_opaque (:2545) now asserts assert_lossy_rgb_close 48.0 at :2593 and 8.0 at :2602 instead of byte equality."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "encode_webp (:486-514) lossy q80; test :2545-2615 relaxed to tolerance bounds"
    missing:
      - "Override/contract sync for the lossy q80 decision, or restore lossless encoding"
  - truth: "65-02 prohibition: Never make conversion lossy, order-dependent, or dependent on JSON row order for output bytes."
    status: failed
    reason: "VIOLATED: commit 516632c61 makes every converted map lossy WebP q80 (config.lossless = 0). Order independence, row-order independence and byte-identical determinism still hold (two_conversions_of_identical_pack_bytes_are_byte_identical :3834 passes)."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "encode_webp :489 config.lossless = 0"
      - path: ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-02-PLAN.md"
        issue: "line 53 prohibition prohibits lossy conversion; no override or plan amendment recorded"
    missing:
      - "Record an override for the prohibition (user decision 2026-12-16, commit 516632c61) and amend the 65-02/D-09 wording, or restore lossless encoding"
  - truth: "Lossy q80 encode stores a losslessly coded alpha plane (not raw uncompressed alpha), so converted outputs stay small — CR-11 regression in the git-modified file app/src-tauri/src/services/decal_conversion.rs"
    status: failed
    reason: "encode_webp sets config.alpha_compression = 0 (:493) under a comment claiming a losslessly coded alpha plane; in libwebp alpha_compression is a boolean — 0 = ALPHA_NO_COMPRESSION (raw), 1 = losslessly compressed (libwebp-sys 0.9.6 encode.h:117-118; default preset alpha_compression = 1, alpha_quality = 100). Lossy mode honors the field, so every non-opaque alpha plane is stored raw (~96 MiB per 4K pack, ~384 MiB per 8K pack). The pinning test encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact (:4002-4040) asserts expected_config.alpha_compression = 0 (:4019) and checks only byte-exact alpha, so the regression passes CI. 65-REVIEW.md CR-11 (critical, open); the file was git-modified since the prior verified timestamp (516632c61)."
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: ":492-493 comment + config.alpha_compression = 0; :4019 expected_config.alpha_compression = 0 and :4037 misleading message"
    missing:
      - "Set config.alpha_compression = 1 and pin config.alpha_quality = 100 in encode_webp"
      - "Update the pinning test expected profile (alpha_compression = 1, alpha_quality = 100), fix its assertion message, and add an encoded-size bound assertion so a raw-alpha regression cannot pass"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-16T14:15:26Z
**Status:** gaps_found
**Re-verification:** Yes — after the G-65-4 live re-UAT completed (65-UAT.md) and the post-UAT commits 516632c61 (lossy WebP q80) + 597cfbdb2 (false-timeout fix), at HEAD 023f4ac6d

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth; `D10-CONFINE`, `SRC-DEST-DISTINCT`, `P16-*`, `P17-*` = gap-closure plan truths. This re-verification round: the prior sole human verification item (G-65-4 live re-UAT) is closed by `65-UAT.md` test 8. Two code commits landed after the prior verification (`516632c61` lossy WebP q80, `597cfbdb2` dev-profile opt-level + `backgroundThrottling`) and regressed four plan truths (T01.2, T02.1, T02.3, P16-2) plus the 65-02 lossy prohibition; the fresh review's CR-11 (raw alpha planes) is a new blocker. The remaining 90 truths are unchanged or regression-checked and remain VERIFIED. Line references are current at HEAD `023f4ac6d` unless stated.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2); picker auto-selects the first decal id; picker/Studio tests pass; UAT tests 1, 2, 7, 8 pass; caveat WR-16 |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA WebP (now lossy q80, commit 516632c61); per-map color_space recorded verbatim; normal stored OpenGL green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; opacity alpha is opacity luma when present, constant 255 when absent (G-65-4 supersedes D-03); 92 `decal_conversion`-filtered Rust tests pass (fresh). Deviation: the plan-level lossless/verbatim contract fails (T01.2, T02.1, T02.3, P16-2, 65-02 lossy prohibition) — see Gaps |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical` (`:3834`), `second_call_with_existing_decal_set_is_a_noop_and_emits_100` (`:3752`), `reconverts_when_any_of_the_seven_outputs_is_missing` (`:3787`) pass fresh; bridge matches existing decal_set through `decalFolderMatchKey`; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests; caveat WR-04 (Windows paths; app is macOS-only) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet` (`services/decal_conversion.rs:1475-1510`); 65-16 left MceDecalSet unchanged; all persisted paths built from the precomputed destinations after the collision guard passes |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✗ FAILED | Commit 516632c61 switched `encode_webp` (`:486-514`) to lossy WebP q80 (`config.lossless = 0`, `LOSSY_WEBP_QUALITY = 80.0` `:51`): Diffuse/thumbnail is no longer lossless and decoded RGB is lossy-close, not verbatim (`assert_lossy_rgb_close` tolerance 48.0 at `:1918`, `:2409`, `:2536`, `:2593`). Alpha bytes remain exact (`exact = 1`); thumbnails still 256 max side (`build_thumbnail` `:516`). No override; 65-CONTEXT D-09 still states lossless |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts:49-59` (sends `batchId: batchId ?? null`) + tests; registered in `lib.rs:964` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path` (`:351-388`); `select_candidate`/`flat_root_matches` (`:270-298`) picks the flat-root entry among tier/format variants deterministically; `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` (`:3695`), `selects_the_flat_root_entry_among_all_tier_and_format_variants` (`:1944`) pass (IN-15 note) |
| T01.5 | Malformed/incomplete pack (bad JSON, missing required role, missing map file, uri escaping the pack folder) fails closed with a named error naming role or path and writes nothing (D-03) | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests; the output-destination/source collision vector (same pack folder) is recorded as SRC-DEST-DISTINCT below (CR-10 closed by 65-17) |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME; `lib.rs:964-970` registers all seven decal commands |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100` (`:3752`); `repick_with_dot_segment_existing_folder_path_skips_conversion` (`:4207`); caveat WR-15 |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✗ FAILED | Lossy q80 like T01.2: all six maps are lossy WebP, RGB lossily approximated (tolerances 8.0/12.0/48.0 via `assert_lossy_rgb_close` `:1720`), not verbatim; alpha bytes exact; RGB under alpha 0 preserved in the encoder buffer (`exact = 1`). `webp_round_trip_matches_encoder_input_for_all_seven_outputs` was renamed/relaxed to `lossy_outputs_stay_close_to_their_encoder_input_for_all_seven_outputs` (`:3926`) |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5`; `build_height_rgba` (`:1068`); tests `height_with_both_maps_follows_the_documented_mix_formula` (`:2756`), `height_with_displacement_only_uses_normalized_displacement` (`:2835`), `height_normalizes_displacement_over_all_pixels_when_opacity_absent` (`:2623`) pass (decoded RGB compared with lossy tolerance 12.0); normalization uses opaque pixels when opacity present, all pixels when absent (G-65-4) |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✗ FAILED | color_space recorded verbatim and Normal remains OpenGL green-up never flipped/rescaled, but Normal is no longer stored verbatim: lossy q80 encoding alters decoded RGB. `normal_map_keeps_source_bytes_in_the_encoder_buffer_and_green_up_sign` (`:2426`) asserts exact source bytes only in the encoder buffer and `assert_lossy_rgb_close(..., 8.0, ...)` at `:2459` on decoded pixels |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical` (`:3834`) passes fresh (lossy q80 encoding is deterministic); `second_call_with_existing_decal_set_is_a_noop_and_emits_100` (`:3752`); candidate selection deterministic (`select_candidate` sorts tier then uri) |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✓ VERIFIED | WR-14 closed by 3758add80; WR-18 closed by 437932ee7: per-path per-batch pending owner set; regression test `cancels_from_two_live_batches_on_a_queued_path_keep_both_pending_owners` and cancel boundary tests pass; the crafted-pack collision vector is SRC-DEST-DISTINCT below (closed by 65-17); IN-06..IN-13 informational |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files` (`:3695`); `original_quixel_files` folder resolution; 65-16 omits opacity from the source list only when absent (only referenced maps move) |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100 (`progress_callback_sees_monotonic_ladder_ending_at_100` `:3812`); cross-batch cancel ownership verified via per-batch pending owner sets |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` (`:4044`) passes fresh (1 passed, 0 failed) — now encodes lossy q80; uniform output still clears the 64-byte floor via the method-1 retry (`:4073-4077`); deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` selection handlers + passing picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; view keeps role=progressbar/aria-valuenow/percent width; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for the active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✓ VERIFIED | WR-18 closed by 437932ee7; picker cancel flow tests c11..c18 pass; picker+Studio tests pass; caveat WR-16 |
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
| T06.2 | Picker lists images first then one Diffuse tile per decal ref; JSON → importDecalPacks only kind reference, rest importFiles; single-select reference and auto-select first decal id | ✓ VERIFIED | Picker tests; CR-03 closed; CR-08 closed; WR-18 closed; caveat WR-16 |
| T06.3 | Studio wires importDecalPacks → requestImageImport(paths, 'decal') loading decalRefs, refreshDecalLibrary → requestImageLibrary, JSON only in reference dialog filter, passes referencePicker.decalRefs into handleConfirmReferencePicker | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12266-12324` + tests; importDecalPacks passes batchId and finishes batch in finally |
| T06.4 | Studio importDecalPacks throws joined per-file errors when decalRefs empty + errors non-empty (status error), partial result loads refs returns ids without throwing | ✓ VERIFIED | `PhysicsPaintStudio.tsx:12280-12288` + tests |
| T06.5 | projectStore buildMceProject emits decal_sets; hydrateFromMce loads via loadFromMceDecalSets; updateProjectPaths untouched | ✓ VERIFIED | `projectStore.ts` + tests |
| T06.6 | imageStore loadFromMceDecalSets validates via readMceDecalSets before writing, batch-replaces decalSets + derived refs; toMceDecalSets returns fresh copies | ✓ VERIFIED | `imageStore.ts` + tests |
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs`, `types/project.ts` |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes (fresh 45-test vitest run) |

**Baseline truths:** 46/49 verified (0 present, behavior-unverified; 3 failed: T01.2, T02.1, T02.3).

### Closed Gap — 65-01 D-10 Pack-Folder Confinement (D10-CONFINE / CR-09)

Closed in an earlier round by `98e7dd991`; regression-checked this round (unchanged by 516632c61 except line shifts).

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| D10-CONFINE | Converted maps and the thumbnail are always written inside the pack folder; an untrusted pack JSON cannot steer an output path outside it (65-01 D-10 prohibition "files live in the pack folder"; fail-closed untrusted-input contract) | ✓ VERIFIED | `is_safe_file_component` (`:316-322`) rejects empty/whitespace, `.`, `..`, `/`, `\`, NUL, `:` and a leading `.`; `output_prefix` (`:324-349`) returns `Result<String, String>` validating both the stripped basecolor stem and the id/resolution fallback; `output_prefix(&pack)?` runs at `:1295` before any decode/staging write; every destination — Diffuse, thumbnail, four named maps, Height (`:1312-1318`, built by the `output_file` closure `:1302-1311` checking `dest.parent() == Some(pack_folder)`) — plus the six persisted `maps.*.path` values (`:1481-1506`) and `thumbnail_path` (`:1507`, from `thumb_dest`) use the same closure. Regression test `unsafe_output_prefix_fallback_fails_closed_before_any_write` (`:2038`) passes (in the fresh 92-test filter) |

### Closed Gap — 65-02 Originals Integrity / Output-vs-Source Collision (SRC-DEST-DISTINCT / CR-10)

Closed by gap-closure plan 65-17 (commits `7f9bbf379` test, `1e7d6e924` fix); regression-checked this round.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| SRC-DEST-DISTINCT | Converted output destinations never collide with a pack source file: a crafted pack JSON whose map row URI (or the JSON file name) resolves to a derived output name (`{prefix}_Diffuse.webp` and siblings) must fail closed with a named error before any write, leaving every original intact and returning no dangling map path (65-02 prohibition "Never delete or modify originals beyond moving them into original_quixel_files"; 65-02 truth "on success the pack JSON and its map files move into original_quixel_files inside the pack folder") | ✓ VERIFIED | `services/decal_conversion.rs:1295-1346`: right after `let prefix = output_prefix(&pack)?;` (`:1295`) all seven destinations are computed (`:1312-1318`), `source_keys` canonicalizes every entry of `sources` (JSON + resolved map paths) with `fs::canonicalize` and a `normalize_pack_folder` fallback (`:1320-1323`), and each destination is canonicalized and compared (`:1324-1346`) returning `decal pack: output {dest} collides with a pack source file` (`:1340-1345`). The guard runs before the first decode (`:1348`) and the first staging write (`:1378`). The precomputed destinations feed the named-map staging loop (`:1398`), the Height stage (`:1431-1434`), the persisted `map_path` fields (`:1481-1506`) and `thumbnail_path` (`:1507`). Three regression tests pass fresh: `rejects_specular_uri_colliding_with_diffuse_output` (`:2079`), `rejects_json_file_named_like_an_output` (`:2111`), `#[cfg(unix)] rejects_symlink_alias_colliding_with_output` (`:2142`). The fresh review `65-REVIEW.md` (2026-12-16T14:07:04Z) confirms CR-10 fixed and not re-reported |

### Gap-Closure Plan Contract (65-16 — UAT gap G-65-4) — Regression-Checked

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| P16-1 | A Quixel pack JSON with no opacity map row (real 72-row `xiembdz.json` shape) parses and converts end-to-end instead of failing with "decal pack: missing required map role opacity"; six converted RGBA WebP maps + Diffuse thumbnail produced; JSON plus every referenced map move into original_quixel_files | ✓ VERIFIED | `parse_pack` `let opacity = take("opacity");` (`:242`) with basecolor/specular/gloss/ao/normal still `require_role` (`:239-244`) and bump-or-displacement required; convert skips opacity path/source/decode when absent; test `converts_pack_without_opacity_row_as_opaque` (`:2545`) passes (fresh 92-test filter); UAT test 8 live re-UAT pass on the real 8K pack |
| P16-2 | With no opacity map, every converted map and the Diffuse thumbnail carry alpha 255 at every pixel; Diffuse RGB is the source basecolor bytes verbatim and the other map RGBs their decoded source bytes | ✗ FAILED | Alpha 255 at every pixel holds (`assert_alpha_exact` `:1745`; `converts_pack_without_opacity_row_as_opaque`), but the RGB clauses fail: lossy q80 encoding makes decoded RGB lossy-close to source — `:2593` asserts `assert_lossy_rgb_close(&diffuse, &basecolor, 48.0, ...)` and `:2602` `assert_lossy_rgb_close(&rgba, &source, 8.0, output_file)` instead of byte equality; `build_map_rgba`/`build_diffuse_rgba` still build exact buffers (`:1016`, `:1040`) |
| P16-3 | When opacity is absent, the Height displacement normalization (mean and max deviation) is computed over all pixels; Height RGB follows the D-07 formula with an all-opaque mask and alpha 255 | ✓ VERIFIED | `build_height_rgba` (`:1068`) opacity `None` branches iterate every pixel for mean and max deviation; test `height_normalizes_displacement_over_all_pixels_when_opacity_absent` (`:2623`) passes fresh (decoded RGB lossy tolerance 12.0) |
| P16-4 | Packs that include an opacity row are unchanged: resolved, decoded, dimension-checked and moved with the originals, its luma is the alpha channel; a present opacity row whose file is missing or dimension-mismatched still fails closed with a named error and zero new files | ✓ VERIFIED | Resolve/decode/dim-check only when `Some`; originals source includes it when `Some`; tests `opacity_row_present_but_file_missing_still_fails_closed` (`:2676`), `rejects_opacity_dimension_mismatch_and_writes_nothing` (`:2195`), `keeps_basecolor_rgb_under_zero_opacity` (`:2499`), `height_with_both_maps_follows_the_documented_mix_formula` (`:2756`), `height_with_displacement_only_uses_normalized_displacement` (`:2835`), `writes_specular_gloss_ao_and_normal_with_opacity_alpha` (`:2287`) all pass in the fresh 92-test filter (RGB compared with lossy tolerances; alpha exact) |
| P16-5 | Phase 65 D-03 is superseded: strict required roles are basecolor, specular, gloss, ao, normal (five maps) plus at least one of bump or displacement; the opacity map is optional — absent means a constant 255 opaque mask (G-65-4) | ✓ VERIFIED | `65-CONTEXT.md` D-03 optional-opacity contract and `G-65-4` marker unchanged; old strict-six wording gone |

**Plan 65-16 truths:** 4/5 verified (P16-2 failed by the lossy q80 regression).

### Gap-Closure Plan Contract (65-17 — SRC-DEST-DISTINCT / CR-10) — Regression-Checked

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| P17-1 | A crafted pack whose map row URI (or the JSON file name) resolves to a derived output name fails closed with a named collision error before any write: no output WebP, no staging temp, no original_quixel_files move, every source file stays byte-identical | ✓ VERIFIED | Guard `:1320-1346` returns `decal pack: output {dest} collides with a pack source file` before decode (`:1348`) and staging (`:1378`); tests `rejects_specular_uri_colliding_with_diffuse_output` (`:2079`) and `rejects_json_file_named_like_an_output` (`:2111`) assert `collides` + destination name + `tree_snapshot` equal + no `original_quixel_files`; both pass fresh |
| P17-2 | The collision check compares canonicalized paths on both sides, so a symlink alias or dot-segment path that resolves to an output destination is rejected the same way | ✓ VERIFIED | `source_keys` = `fs::canonicalize` with `normalize_pack_folder` fallback (`:1320-1323`); destination key = `fs::canonicalize(dest)` if it exists, else `canonical_pack_folder.join(file_name)` (`:1333-1339`); test `rejects_symlink_alias_colliding_with_output` (`:2142`) passes fresh; dot-segment parent components rejected at `validate_uri` (`:149-167`) |
| P17-3 | All seven output destinations (Diffuse, Diffuse_thumb, Specular, Gloss, AO, Normal, Height) are computed right after `output_prefix(&pack)?` and checked against every source (the JSON file and all resolved map paths) before the first decode or staging write | ✓ VERIFIED | `:1295` `output_prefix` → `:1312-1318` seven destination bindings → `:1320-1346` loop over all seven against `sources` → first decode `:1348` → first staging write `:1378`; `source_keys` built from `sources` (`:1320-1323`) |
| P17-4 | Regression tests pin a specular row URI equal to `{prefix}_Diffuse.webp`, a JSON file named like an output and a symlink alias: each asserts the named collision error, a tree_snapshot equal before and after conversion, and the colliding source bytes untouched | ✓ VERIFIED | Three tests at `:2079`, `:2111`, `:2142` assert `err.contains("collides")`, `err.contains("xflqebws_4K_Diffuse.webp")`, `tree_snapshot(&pack.dir) == before`, `!original_quixel_files.exists()`; all three pass fresh |

**Plan 65-17 truths:** 4/4 verified.

### Changes Since Prior Verification

Prior verification: `verified: 2026-12-16T12:23:00Z`, status `human_needed`, score 94/94 (then at HEAD `c75bdc729`). Implementation files touched since (by `git log --since="2026-12-16T12:23:00Z"`): `app/src-tauri/src/services/decal_conversion.rs` (516632c61), `app/src-tauri/src/commands/decal_conversion.rs` (516632c61, doc comment only), `app/src/lib/decalConversion.ts` (516632c61, doc comment only), `app/src-tauri/Cargo.toml` (597cfbdb2), `app/src-tauri/tauri.conf.json` (597cfbdb2).

- `516632c61` (2026-12-16T13:49:30Z): feat(65): encode converted decal maps as lossy WebP q80 — 3 files changed (+345/−183). Adds `LOSSY_WEBP_QUALITY: f32 = 80.0` (`:51`); `encode_webp` (`:486-514`) sets `config.lossless = 0`, `config.exact = 1`, `config.alpha_compression = 0` (CR-11), `config.quality = 80.0`, `config.method = 4`; adds `build_diffuse_rgba` (`:1016`); adds `assert_lossy_rgb_close` (`:1720`) / `assert_alpha_exact` (`:1745`); replaces `webp_round_trip_matches_encoder_input_for_all_seven_outputs` with `lossy_outputs_stay_close_to_their_encoder_input_for_all_seven_outputs` (`:3926`); adds `encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact` (`:4002`). Commit message: "Supersede D-09's lossless profile ... All seven decal outputs and the thumbnail now encode lossy WebP at quality 80 with exact RGB bytes and a losslessly coded alpha plane" (the alpha-plane claim is false per CR-11). `65-CONTEXT.md` D-09 and the plan truths/prohibition were NOT updated; no VERIFICATION.md override was recorded. **Contract regression** on T01.2, T02.1, T02.3, P16-2 and the 65-02 lossy prohibition; also introduces CR-11.
- `597cfbdb2` (2026-12-16T13:49:33Z): fix(65): stop false decal conversion timeouts on real packs — `Cargo.toml` +14 (`[profile.dev.package.libwebp-sys]`, `zune-jpeg`, `image` `opt-level = 3` for existing Cargo.lock packages, no new dependency), `tauri.conf.json:35` `"backgroundThrottling": "disabled"` (valid `BackgroundThrottlingPolicy` per 65-REVIEW.md). In-contract: removes the false 60 s watchdog timeout on real packs; breaks no truth.
- `069faee30`, `2d559fe3e`, `d25e8af06`: 65-UAT.md updates — `status: complete`, updated `2026-12-16T13:52:03.378Z`, 8 tests (7 passed, 1 issue, 0 pending); test 8 (live re-UAT of G-65-4) result `pass`; Gaps: G-65-4 `status: resolved`, `resolved_by: 65-16-PLAN.md`, `resolved_at: 2026-12-16`.
- `ef7f195ef`, `023f4ac6d`: 65-REVIEW.md (reviewed `2026-12-16T14:07:04Z` at HEAD `2d559fe3e`, depth deep, files_reviewed 5): status `issues_found` — 1 critical (CR-11), 7 warning (WR-15, WR-17, WR-20, WR-21, WR-22, WR-23, WR-24), 8 info (IN-04, IN-06, IN-07, IN-08, IN-09, IN-10, IN-14, IN-15); confirms CR-09 and CR-10 fixed and not re-reported. 65-REVIEW-DISPOSITION.md (`recorded: 2026-12-16T14:08:26.844Z`): 50 rows, all `open`.
- Fresh regression re-run: Rust `decal_conversion` filter 92 passed / 0 failed; `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` 1 passed / 0 failed; command-registry tests 22 passed / 0 failed; targeted vitest `decalConversion.test.ts` + `mceFieldContract.test.ts` 45 passed; debt-marker scan clean over all 34 implementation files; decision-coverage gate 17/17 honored; fingerprint recomputed over 68 covered files (`v4:sha256:aa49d2fb…`).

### Gap-Closure Plan Contracts (65-08 .. 65-15) — Regression-Checked

Only the encoder/test region and the configs changed since the prior verification; the re-conversion/rollback/cancel paths are untouched and their tests still pass in the fresh 92-test filter (plus 22 command-registry tests and 45 vitest tests). The 34 previously verified gap-closure truths remain verified (except that their output-pixel assertions now use the lossy tolerance helpers where they decode WebP output; alpha assertions remain exact).

| Plan | Truths | Status | Note |
| --- | --- | --- | --- |
| 65-08 | G08-1..G08-5 | ✓ VERIFIED (regression-checked) | rollback/backup/replace/duplicate-basename/move-refusal; caveat WR-15, IN-07 |
| 65-09 | G09-1..G09-5 | ✓ VERIFIED (regression-checked) | picker cancel/progressbar/importing; caveat WR-16 |
| 65-10 | G10-1..G10-4 | ✓ VERIFIED (regression-checked, mechanism superseded) | bridge cancel break, batch-scoped commands, 15 s non-decal timeout, shared cancelled literal |
| 65-11 | 65-11.1..65-11.5 | ✓ VERIFIED (regression-checked) | post-finalize cancel, mid-move rollback, copy cleanup, backup removal retry, case-insensitive duplicate preflight |
| 65-12 | 65-12.1..65-12.4 | ✓ VERIFIED (regression-checked, mechanism superseded) | late cancel scoping, batch registration, overlap refusal, literal/shapes |
| 65-13 | 65-13.1..65-13.3 | ✓ VERIFIED (regression-checked) | 60 s progress watchdog, non-decal timeout, guarded emitTo |
| 65-14 | 65-14.1..65-14.3 | ✓ VERIFIED (regression-checked) | picker awaits batch registration before converting; Studio port |
| 65-15 | 65-15.1..65-15.5 | ✓ VERIFIED (regression-checked) | batch ids, normalized folder identity, progress milestones/watchdog cancel, emit rejection finishes batch, abort-during-registration guards |

**Gap-closure truths (65-08..65-15):** 34/34 verified.

**Total:** 46 baseline + 1 D10-CONFINE + 1 SRC-DEST-DISTINCT + 4 P16 + 4 P17 + 34 gap-closure = **90/94 verified** (0 present/behavior-unverified; 4 failed: T01.2, T02.1, T02.3, P16-2; 0 overrides applied; 1 prohibition violated: 65-02 lossy; 1 new blocker: CR-11).

### Deferred Items

None. Phases 66-68 (reference placement/stamp, projection commit integrity, decal relief/paper grain) do not cover the lossy q80 deviation or CR-11; nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304): the regression findings (the lossy supersession truths and CR-11) are on files git-modified since the prior verified timestamp (`services/decal_conversion.rs` by 516632c61; `commands/decal_conversion.rs` and `lib/decalConversion.ts` doc-comment lines by 516632c61) and carry deterministic evidence (code lines, libwebp header semantics, fresh test runs, 65-REVIEW.md CR-11), so they stay blocking. No unevidenced new-scope blocker was raised; the fresh review's other new findings (WR-22/23/24, IN-14/15) are warnings/info, not blockers.

### Required Artifacts

The `verify artifacts` verb parses zero artifacts from the plans because the frontmatter stores `artifacts` as bare strings rather than objects (same as prior rounds); artifacts were verified manually at Levels 1-4 (exists, substantive, wired, data flowing).

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✓ VERIFIED (with gaps) | Exists, substantive, wired, data flowing; CR-09/CR-10 verified; 65-16 optional opacity verified (4/5; P16-2 lossy); 92 fresh decal_conversion tests pass. Deviations: `encode_webp` `:486-514` now lossy q80 (T01.2/T02.1/T02.3/P16-2 failed; 65-02 lossy prohibition violated); CR-11 open at `:493` (`alpha_compression = 0` raw alpha); pinning test `:4002-4040` encodes the wrong expected profile |
| `.planning/phases/65-.../65-CONTEXT.md` | D-03 decision text | ✓ VERIFIED | D-03 superseded 2026-12-16 by G-65-4 (optional opacity); unchanged. Note: D-09 (line 46) still states the lossless WebP profile — not superseded in CONTEXT (see gaps) |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry | ✓ VERIFIED (with warnings) | 7 commands registered in `lib.rs:964-970`; per-path per-batch pending owner set; 22 command-registry tests pass (fresh); 516632c61 changed only a doc comment; new warnings WR-22/23/24 and IN-10 |
| `app/src-tauri/src/lib.rs` | Command registration | ✓ VERIFIED | Registers all seven decal commands (`:964-970`) |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | unchanged; `default` + `skip_serializing_if` |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src-tauri/Cargo.toml` | Dev-profile opt-level entries (597cfbdb2) | ✓ VERIFIED | `[profile.dev.package.libwebp-sys]` / `zune-jpeg` / `image` `opt-level = 3` (`:51-58`); existing Cargo.lock packages only — no new dependency |
| `app/src-tauri/tauri.conf.json` | Window background throttling (597cfbdb2) | ✓ VERIFIED | `:35` `"backgroundThrottling": "disabled"`; valid `BackgroundThrottlingPolicy` per review |
| `app/src/types/project.ts` | Manifest wire types | ✓ VERIFIED | Mce* types |
| `app/src/types/physicPaint.ts` | Result guards + request batchId | ✓ VERIFIED | `batchId?` guard; `isMceLibraryImageRef`, decalRefs guards; tests pass |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | `convertDecalPack` sends `batchId ?? null`; batch register/cancel/finish + resolve folder helpers; 516632c61 changed only a doc comment; IN-11/IN-14 notes |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/registration/watchdog | ✓ VERIFIED (caveats) | `importDecals` folder resolution + batchId; decal progress watchdog; guarded `emitTo('main')`; residual WR-15, WR-23, IN-12, WR-01/03/04 caveats |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four progress rules |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Picker controller + progressbar + batch id + abort guards | ✓ VERIFIED (caveats) | `ConversionRun.batchId`; abort guards; late batch finish; tests c11-c18 pass; caveats WR-16, WR-02 |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | begin/finish/cancel ports; `importDecalPacks` try/finally; WR-01/WR-05/IN-12 caveats |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | buildMceProject / hydrateFromMce |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |
| `.planning/phases/65-.../65-UAT.md` | UAT completion | ✓ VERIFIED | `status: complete`, updated 2026-12-16T13:52:03.378Z; 8 tests, 7 passed, 1 issue (test 4, resolved), 0 pending; test 8 live re-UAT `pass`; G-65-4 resolved |
| `.planning/phases/65-.../65-17-SUMMARY.md` | Gap-closure summary | ✓ VERIFIED | Claims match code and fresh tests: 92 passed, 0 failed; TDD RED (`7f9bbf379`) / GREEN (`1e7d6e924`) commits exist in HEAD ancestry |

### Key Link Verification

The `verify key-links` verb returns 0/2 verified for the 65-17 plan because the frontmatter `key_links` lack a literal `pattern:` and cross the Rust service ↔ command ↔ model seams (same shape as prior rounds); wiring was verified manually by code tracing. All prior links remain WIRED except the 65-02 frame_codec lossless-profile link, which is now PARTIAL (trivial-payload retry only) because encode_webp no longer uses the lossless profile.

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `commands/decal_conversion.rs` (`convert_decal_pack`) | `services/decal_conversion.rs` (`convert_pack_with_cancel`) | `convert_decal_pack` calls `convert_pack_with_cancel` at `commands/decal_conversion.rs:187`; the collision guard runs inside the service before any staged write, so the command's batch registry, cancel path and result emit stay unchanged | ✓ WIRED | Call site present; service signature unchanged; 22 command tests pass |
| `services/decal_conversion.rs` (guard + precomputed destinations) | `models/project.rs` (`MceDecalSet` / `MceDecalMaps`) | `MceDecalSet.maps.*.path` (`:1481-1506`) and `thumbnail_path` (`:1507`) are built from the same seven precomputed destination bindings only after the collision guard passes, so no dangling map path can be returned | ✓ WIRED | `decal_set` built at `:1475-1510` from `diffuse_dest`..`height_dest` + `thumb_dest`; unit tests assert persisted paths |
| `services/decal_conversion.rs` (`sources`, `preflight_originals_move`) | output destinations (`output_file` / precomputed bindings) | `source_keys` (canonicalized `sources`) vs canonicalized destination keys; collision returns named error before decode/staging | ✓ WIRED (CR-10 closed) | Guard `:1295-1346`; 3 fresh regression tests pass |
| `services/decal_conversion.rs` (`is_safe_file_component`, `output_prefix`) | staging writes + persisted map/thumbnail paths | `output_prefix(&pack)?` at `:1295` before decode/staging; `output_file` closure `:1302-1311` checks `dest.parent() == pack_folder`; persisted paths `:1481-1507` use the same bindings | ✓ WIRED | CR-09 fix wired end-to-end; regression test passes |
| `services/decal_conversion.rs` | `models/project.rs` (`MceDecalSet`/`MceDecalMaps`) | Six-map MceDecalSet contract unchanged; absent opacity bakes alpha 255 into the same six WebP outputs | ✓ WIRED | `models/project.rs` untouched; six-entry MceDecalSet built at `:1475-1510`; tests pass |
| `65-CONTEXT.md` (D-03) | `services/decal_conversion.rs` | Superseded D-03 wording matches the optional-opacity contract in `parse_pack` / `convert_pack_with_cancel` | ✓ WIRED | D-03 text and code agree |
| `65-CONTEXT.md` (D-09) | `services/decal_conversion.rs` (`encode_webp`) | D-09 lossless WebP profile → code now lossy q80 (`config.lossless = 0`); not updated | ✗ NOT_WIRED | D-09 contradicts the implementation; tracked under gaps (T01.2/T02.1/T02.3/P16-2 + 65-02 prohibition) |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` / `register_decal_conversion_batch` / `cancel_decal_conversion_in_batch` / `finish_decal_conversion_batch` / `resolve_decal_pack_folder` / legacy cancel+clear | ✓ WIRED | Registered `lib.rs:964-970`; tests pass |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` + folder identity | ✓ WIRED | Service call + shared literal pin |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` / `PhysicsPaintStudio.tsx` | decal import, batch registration, watchdog cancel, emit-rejection finish, picker/Studio ports | ✓ WIRED | All prior links still wired; targeted vitest pass |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | 65-02 key link claimed the lossless WebP profile and Apple trivial-payload retry follow WebPLosslessCodec / encode_mask_webp | ⚠️ PARTIAL | Trivial-payload floor + method-1 retry remain (`:42`, `:509-511`); the lossless profile no longer follows WebPLosslessCodec (lossy q80 — see gaps) |
| `types/project.ts` ↔ `models/project.rs`, `stores/*`, `lib/mceDecalSets.ts`, `BackgroundAssetPickerView.tsx` ↔ `physicsPaintStudio.css` | — | all prior phase key links (manifest round-trip, hydration, resolver, routing, CSS progress) | ✓ WIRED | unchanged files; tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Decal set result after conversion | `decal_set` from Rust service | File decode + WebP encode of pack maps | Yes | ✓ FLOWING |
| Encoded map pixels / alpha plane | `config.lossless`, `config.exact`, `config.alpha_compression` | `encode_webp` (`:486-514`) | Yes (lossy q80 RGB; exact alpha bytes; raw alpha plane when non-opaque) | ⚠️ FLOWING (lossy deviation — gaps; CR-11 raw alpha) |
| No-opacity alpha channel | `opacity_image: Option<GrayImage>` = `None` when pack has no opacity row | Absent opacity row → constant 255 in Diffuse loop, `build_map_rgba`, `build_height_rgba` | Yes (255 constant by contract) | ✓ FLOWING |
| Height displacement normalization (no opacity) | `displacement_normalization` | `None` opacity branch iterates all W*H pixels for mean/max deviation | Yes | ✓ FLOWING |
| Output path prefix | `prefix` from `output_prefix` | Basecolor URI stem, else pack id/resolution; validated safe single component (`:316-349`), `?` propagated at `:1295`; `output_file` parent check (`:1302-1311`) | Yes | ✓ FLOWING (CR-09 closed) |
| Output destination vs pack sources | `diffuse_dest`..`height_dest` vs `sources` | destinations computed at `:1312-1318`; `source_keys` canonicalized from `sources` (`:1320-1323`); every destination canonicalized and compared (`:1324-1346`); named error before decode/staging | Yes | ✓ FLOWING (CR-10 closed) |
| Persisted map/thumbnail paths | `map_path(&diffuse_dest)` .. `map_path(&height_dest)`, `thumb_dest` | Precomputed destinations after the collision guard (`:1481-1507`) | Yes | ✓ FLOWING |
| `imageStore.decalSets` / `libraryDecalRefs` | addDecalSet from bridge importDecals | Rust `MceDecalSet` | Yes | ✓ FLOWING |
| Picker reference gallery | `buildGalleryEntries(decalRefs)` | manifest/library decal refs via assetUrl | Yes | ✓ FLOWING |
| Batch registration / batch id propagation | `run.batchId` → `importDecalPacks` → `requestImageImport` → bridge `convertDecalPack` | End-to-end typed chain | Yes | ✓ FLOWING |
| Progress percent / cancel signal / watchdog cancel | progress events, `cancelDecalImport`, watchdog | Rust emit + TS listener + encode milestones | Yes | ✓ FLOWING |
| Manifest `decal_sets` / reopen hydration | `toMceDecalSets` → `buildMceProject`; `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | store/manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 note) | ✓ FLOWING |
| Stored map/thumbnail paths | `map_path` / `thumb_dest` from raw `pack_folder` spelling | filesystem resolution | Yes (raw spelling; WR-17 caveat) | ⚠️ FLOWING (WR-17 caveat) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Rust decal converter suite | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib decal_conversion` | 92 passed, 0 failed | ✓ PASS |
| Apple ImageIO sips oracle | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` | 1 passed, 0 failed | ✓ PASS |
| Command-registry tests | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib commands::decal_conversion::tests` | 22 passed, 0 failed | ✓ PASS |
| Targeted vitest (decalConversion, mceFieldContract) | `cd app && pnpm exec vitest run src/lib/decalConversion.test.ts src/lib/mceFieldContract.test.ts` | 45 passed | ✓ PASS |
| Debt-marker / disabled-test scan (34 implementation files) | Python scan for TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER/`it.skip`/`#[ignore]`/`unimplemented!`/`todo!` | zero TBD/FIXME/XXX; only pre-existing `AQUARELLE_PLACEHOLDER_MAX_BYTES` identifier matches and one pre-existing unrelated `it.skip` at `physicPaintBridge.test.ts:4191` | ✓ PASS |
| Decision coverage gate | `node .claude/gsd-core/bin/gsd-tools.cjs check decision-coverage-verify <phaseDir> <phaseDir>/65-CONTEXT.md` | exit 0; skipped false, blocking false, 17/17 honored, not_honored [] | ✓ PASS (heuristic; D-09 drift not detected — see Decision Coverage) |
| Fingerprint | `node .claude/gsd-core/bin/gsd-tools.cjs query verification.fingerprint <phaseDir> <34 implementation files>` | exit 0; 68 covered files (34 plan/summary + 34 implementation); `v4:sha256:aa49d2fb…` (re-run matches) | ✓ PASS |
| Diff scope since prior verification | `git log --since="2026-12-16T12:23:00Z" --oneline -- <impl files>` | 516632c61 (services/decal_conversion.rs, commands/decal_conversion.rs, lib/decalConversion.ts), 597cfbdb2 (Cargo.toml, tauri.conf.json) | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06, 65-09, 65-10, 65-12, 65-13, 65-14, 65-15, 65-16 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.4, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select verified; UAT tests 1, 2, 7, 8 pass; WR-16 warning noted |
| PROJ-02 | 65-01..65-17 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity/alpha, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✓ SATISFIED (requirement wording; plan-level deviation tracked in gaps) | Literal requirement holds: R-SC2/R-SC3 verified; colorSpace recorded verbatim; OpenGL green-up normal; Height from bump+displacement; deterministic byte-identical across runs and re-run skip (`:3834`, `:3752`); library refs by path (T04.*, T06.5/T06.6); 92 Rust tests pass fresh; UAT test 8 pass. Deviation: the plan-level D-09 lossless/verbatim contract fails (T01.2, T02.1, T02.3, P16-2; 65-02 lossy prohibition violated) and CR-11 is open — see gaps |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-11, 65-15 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter across 65-01..65-17 (65-17 declares PROJ-02). The REQUIREMENTS.md traceability table still reads "Gaps Found" for PROJ-01/PROJ-02 (stale administrative row).

### Decision Coverage

Gate result (fresh this round): `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: the gate's substring heuristic matches the `D-09` mention in the `encode_webp` comment (`// exact: keep RGB bytes even where alpha is 0 (D-06/D-09)`), so it reports D-09 as honored even though D-09's lossless clause is contradicted by `config.lossless = 0`. The gate checks decision coverage, not behavioral correctness; the D-09 drift is tracked under gaps. D-09 in `65-CONTEXT.md` was not updated by 516632c61.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal_conversion` filter 92 passed / 0 failed (fresh; adds the lossy-profile tests to the prior 89); 22 command-registry tests; targeted vitest `decalConversion.test.ts` + `mceFieldContract.test.ts` 45 passed |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (1) at `physicPaintBridge.test.ts:4191` unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality for alpha, `tree_snapshot` recursive name+bytes equality, per-pixel alpha 255 assertions, sips dimensions, event payloads, selection state, error names, timer scheduling, id scoping). Note: RGB assertions for decoded WebP outputs were relaxed by 516632c61 from byte equality to tolerance bounds (`assert_lossy_rgb_close` 8.0/12.0/48.0); the alpha pinning test asserts the wrong expected profile (`alpha_compression = 0`, CR-11) and no encoded-size bound |
| Flaky | None observed in the targeted runs |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor; historical TDD RED record `.gsd/tdd-evidence/65-17/task1-red.json` classified `RED_EVIDENCE_OK` |
| Coverage gap | No encoded-size bound test catching CR-11 raw alpha; no test for WR-15, WR-16, WR-17, IN-07 or WR-20; lossy tolerance bounds are approximate rather than derived (acceptable for lossy) |
| Verdict | PASS on test quality (suite green) with a pinning-test defect: `encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact` pins `alpha_compression = 0` and its message claims lossless alpha coding that is not happening (CR-11) |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce; files live in the pack folder (D-10) | ✓ VERIFIED | CR-09 fixed by `98e7dd991`: `is_safe_file_component` + `output_prefix` `Result` + `output_file` parent check; all seven outputs and persisted paths confined to the pack folder; regression test `unsafe_output_prefix_fallback_fails_closed_before_any_write` passes (fresh) |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | No colour-space transform or rescale is baked; lossy q80 compression alters decoded RGB (tracked via T01.2 gap), thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests (note: WR-20 Windows root-/drive-relative URIs latent, macOS-only app; CR-10 collision vector closed by 65-17) |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No dependency entries added; 597cfbdb2 adds only `[profile.dev.package.libwebp-sys|zune-jpeg|image]` opt-level entries for packages already in Cargo.lock |
| 65-02 | Never leave a partial output, a moved original or a manifest record after a cancel or failure | ✓ VERIFIED | WR-14 closed by 3758add80; WR-18 closed by 437932ee7; regression test and cancel boundary tests pass; collision path fails before any write (65-17); WR-15/WR-17 caveats |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults (opacity optionality is an explicit supersession of D-03 via G-65-4, not a silent substitution) |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✗ VIOLATED | Commit 516632c61 sets `config.lossless = 0` in `encode_webp` (`services/decal_conversion.rs:489`); all seven outputs are lossy WebP q80. Order/row-order independence and byte-identical determinism still hold (`two_conversions_of_identical_pack_bytes_are_byte_identical` passes). No VERIFICATION.md override; CONTEXT D-09 still says lossless — see gaps |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | CR-10 closed by 65-17: destinations `:1312-1318` vs canonicalized `sources` `:1320-1346`; collision returns named error before decode (`:1348`) and staging (`:1378`); fresh tests assert a byte-identical `tree_snapshot` and no `original_quixel_files`; review confirms fixed |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` (`:3787`) |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged in dependency sections; Cargo.toml only dev-profile opt-level for existing packages |
| 65-03 | Never route PNG/JPEG through converter or send JSON to importFiles in reference | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` routing + tests |
| 65-03 | Never let Confirm emit more than one id | ✓ VERIFIED | `buildConfirmedReferenceIds` at most one; tests |
| 65-03 | Never list companion maps as tiles or expose hidden map paths | ✓ VERIFIED | `buildGalleryEntries` one Diffuse tile per ref; tests |
| 65-03 | Never let a cancelled conversion refresh library, select a tile or show error status | ✓ VERIFIED | `run.cancelled` checks after every await; c12/c13 tests pass; WR-16 caveat non-conversion imports |
| 65-03 | Never accept progress from non-active path or lower percent | ✓ VERIFIED | Active-path filter + monotonic guard; tests |
| 65-03 | Never close picker on cancel during conversion and never leave it stuck converting | ✓ VERIFIED | Cancel keeps picker open at idle, unsubscribes, clears importing; WR-10 and WR-18 closed; WR-16 caveat |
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
| 65-08 | Never delete or overwrite a pre-existing output or original during rollback after a failed or cancelled conversion | ✓ VERIFIED | Backup-aware rollback; cancel boundary tests pass; caveat WR-15 |
| 65-08 | Never overwrite an existing file inside original_quixel_files | ✓ VERIFIED | Preflight fails closed; move_file refuses existing dst |
| 65-08 | Never write any staging temp or renamed output when the originals preflight fails | ✓ VERIFIED | Preflight runs before any staging |
| 65-08 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-09 | Never let a render body re-execution reset the active conversion run handle | ✓ VERIFIED | `useRef` holder survives re-renders |
| 65-09 | Never let a cancelled conversion refresh/assign listings/select/show error | ✓ VERIFIED | `run.cancelled` checks after awaits |
| 65-09 | Never leave importing true after cancel during conversion | ✓ VERIFIED | cancel sets importing false; outer finally token-gated |
| 65-09 | Never re-issue cancelDecalImport after the convert call settled | ✓ VERIFIED | `conversionInFlight` gate |
| 65-09 | Never change the role=progressbar ARIA attributes or percent width binding | ✓ VERIFIED | preserved; tests pass |
| 65-09 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-10 | Never record a cancelled pack as per-file error or continue queued paths | ✓ VERIFIED | Bridge breaks on cancelled error before `errors.push` |
| 65-10 | Never leave a pending cancel registered after a batch ends | ✓ VERIFIED | finish_batch removes its own owners; tests pass |
| 65-10 | Never arm a fixed timeout for a decal import request | ✓ VERIFIED | 60 s progress watchdog (65-13) |
| 65-10 | Never let clear_decal_conversion_cancels clear an active cancel flag | ✓ VERIFIED | `clear_pending_cancels` orphan-only |
| 65-10 | Never consume a pending cancel more than once | ✓ VERIFIED | `owners.remove(&id)` consumes only calling batch's owner |
| 65-10 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-11 | Never let a cancel after the finalize checkpoint leave originals moved, backups deleted or pre-existing outputs overwritten | ✓ VERIFIED | `complete_after_finalize_with` cancel checks + rollback; caveat WR-15 |
| 65-11 | Never leave a partial destination in original_quixel_files when fs::copy fails | ✓ VERIFIED | `copy_file_with_cleanup` removes dst |
| 65-11 | Never treat a cancel accepted after commit_staged as a rollback | ✓ VERIFIED | No cancel check after commit_staged |
| 65-11 | Never remove or overwrite a pre-existing output during rollback | ✓ VERIFIED | `cleanup_staged` restores backups; caveat WR-15 |
| 65-11 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-12 | Never retain a pending cancel for a path not registered or whose batch ended | ✓ VERIFIED | per-path pending owner set; tests pass |
| 65-12 | Never let two conversions of the same pack path/folder run at once | ✓ VERIFIED | `begin_conversion` refuses active path/folder; caveat WR-15 |
| 65-12 | Never let a finished conversion remove another run's active flag | ✓ VERIFIED | `finish_conversion` `Arc::ptr_eq` |
| 65-12 | Never let clear_decal_conversion_cancels clear an active flag/folder entry | ✓ VERIFIED | `clear_pending_cancels` orphan-only |
| 65-12 | Never swallow a clearDecalConversionCancels rejection with a dead catch | ✓ VERIFIED | No dead catch; Studio finally awaits finish |
| 65-12 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-13 | Never let a decal import request wait without a bounded inactivity watchdog | ✓ VERIFIED | 60 000 ms watchdog armed/re-armed on validated progress |
| 65-13 | Never reset the decal watchdog on an invalid payload or unrequested path | ✓ VERIFIED | Guards; tests pass |
| 65-13 | Never change the image request 15 000 ms timeout or its error message | ✓ VERIFIED | Non-decal branch unchanged |
| 65-13 | Never let a rejected emitTo reject the request handler or skip window fallback | ✓ VERIFIED | Result emitter try/catch; fallback dispatches; 597cfbdb2 additionally disables backgroundThrottling on the main window so the hidden-window result emit is not suspended |
| 65-13 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-14 | Never set converting status or call importDecalPacks before batch registration resolves | ✓ VERIFIED | Await precedes converting/importDecalPacks; (c14) passes |
| 65-14 | Never call beginDecalConversionBatch without the json paths only | ✓ VERIFIED | Passes `jsonPaths`; (c14) verifies |
| 65-14 | Never ignore a non-ok registerDecalConversionBatch result in the Studio port | ✓ VERIFIED | Throws `new Error(result.error)` |
| 65-14 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-15 | Never let an unnamed clear or a legacy cancel remove a live batch's registration or record a pending cancel for a batch it does not own | ✓ VERIFIED | orphan-only clear; legacy cancel passes None; `request_cancel(Some(id))` flags only owner matching Some(id) |
| 65-15 | Never key active_folders, the D-04 compare or folder_path on an unnormalized raw path | ✓ VERIFIED | `folder_identity_key`; caveats WR-15/WR-17 |
| 65-15 | Never leave a decal batch registered when requestImageImport dispatch fails or the picker aborts during the registration await | ✓ VERIFIED | Guarded emitTo catch finishes batch; picker late-batch finish; Studio finally |
| 65-15 | Never resolve the decal watchdog timeout without sending a cancel for every requested path | ✓ VERIFIED | Timeout callback loops batch-scoped cancel for every path |
| 65-15 | Never start a conversion run from a closed picker or after the attempt token was bumped | ✓ VERIFIED | Guards after openDialog and beginDecalConversionBatch; (c16)/(c17) pass |
| 65-15 | No new dependency | ✓ VERIFIED | manifests unchanged |
| 65-16 | Never make basecolor, specular, gloss, ao or normal optional, and never drop the bump-or-displacement requirement | ✓ VERIFIED | `require_role` for the five PBR maps (`:239-244`) and bump-or-displacement requirement; only `opacity` uses bare `take("opacity")` (`:242`) |
| 65-16 | Never silently ignore an opacity row that is present but missing, unreadable or dimension-mismatched — it still fails closed before any write | ✓ VERIFIED | `resolve_map_path("opacity", ...)` on `Some`; decode + dimension check on `Some`; tests `opacity_row_present_but_file_missing_still_fails_closed` (`:2676`), `rejects_opacity_dimension_mismatch_and_writes_nothing` (`:2195`) pass |
| 65-16 | Never fabricate an opacity map file or add a phantom opacity source to the originals move; only referenced maps move | ✓ VERIFIED | Opacity source pushed only when `Some`; `converts_pack_without_opacity_row_as_opaque` asserts originals hold the JSON + referenced maps with no opacity entry; no fabricated file |
| 65-16 | Never change MceDecalSet, the decal_sets manifest key or any TS consumer — the opaque fallback is alpha 255 in the existing six WebP maps | ✓ VERIFIED | `models/project.rs` and all TS consumers unchanged since 65-16; MceDecalSet contract intact |
| 65-16 | Never add a new npm, pip or cargo dependency | ✓ VERIFIED | No dependency entries added; Cargo.toml profile only |
| 65-17 | Never delete or modify originals beyond moving them into original_quixel_files inside the pack folder | ✓ VERIFIED | Collision guard `:1295-1346` fails before decode (`:1348`) and staging (`:1378`) with `decal pack: output {dest} collides with a pack source file`; 3 fresh tests assert `tree_snapshot` equal before/after and no `original_quixel_files`; existing originals are only moved by `move_originals_with` on success |
| 65-17 | Never write converted maps or the thumbnail outside the pack folder | ✓ VERIFIED | `output_file` closure `:1302-1311` checks `dest.parent() == Some(pack_folder)`; `output_prefix` validation unchanged (`:324-349`); D10-CONFINE verified |
| 65-17 | Never leave a partial output, a moved original or a manifest record after a cancel or failure | ✓ VERIFIED | Guard runs before any write; pre-existing rollback/cancel tests still pass; collision tests assert byte-identical tree and no `original_quixel_files` |
| 65-17 | Never add a new npm, pip or cargo dependency | ✓ VERIFIED | 65-17 commits touch only `app/src-tauri/src/services/decal_conversion.rs`; dependency manifests unchanged |

**Prohibitions:** 90 total — 89 ✓ VERIFIED, 1 ✗ VIOLATED (65-02 lossy conversion prohibition).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `services/decal_conversion.rs` | 492-493; test 4002-4040 | CR-11 (new, critical, open in 65-REVIEW.md): lossy q80 sets `alpha_compression = 0` (ALPHA_NO_COMPRESSION — raw alpha plane) under a comment claiming losslessly coded alpha; raw alpha ~96 MiB per 4K pack, ~384 MiB per 8K pack for non-opaque packs; pinning test expects `alpha_compression = 0` (`:4019`) and asserts no size bound | 🛑 Blocker | Defeats the lossy size goal, regresses size for translucent packs, risks disk exhaustion; passes CI. Fix: `alpha_compression = 1`, `alpha_quality = 100`, update test expected profile + message, add encoded-size bound assertion |
| `services/decal_conversion.rs` | 486-514 | Lossy q80 supersession of D-09 not reflected in CONTEXT/plan contract; truth/prohibition failures (T01.2, T02.1, T02.3, P16-2; 65-02 lossy prohibition) | 🛑 Blocker | Contract/gap-finder must reconcile via override + D-09/plan update or restore lossless |
| `services/decal_conversion.rs` | 149-167; impact 356-380, 784-808 | WR-20 (existing warning): `validate_uri` accepts Windows root-/drive-relative URIs; on Windows `join` escapes and originals could move user files | ⚠️ Warning | Latent on macOS-only app; path escape/data loss on a Windows build |
| `services/decal_conversion.rs` | 1089-1091, 1166-1170 | WR-21 (existing warning): impossible-state guard in `build_height_rgba` (`(None, None)` arm and early error unreachable from production callers) | ⚠️ Warning | Dead defensive branch duplicating `parse_pack` bump-or-displacement check |
| `services/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 449-458; 3004-3030 | WR-15: platform-based case folding collapses distinct folders on case-sensitive volumes | ⚠️ Warning | False exclusivity refusal or wrong existing-set match on case-sensitive volumes |
| `BackgroundAssetPickerView.tsx` | 331-355 | WR-16: picker abort guard does not cover post-import/refresh awaits | ⚠️ Warning | Stale state write after close during image-only / non-reference imports |
| `services/decal_conversion.rs` | 1302-1318, 1474-1507 | WR-17: `folder_path` normalized but persisted map and thumbnail paths keep the raw `pack_folder` | ⚠️ Warning | Identity/path inconsistency for dot-segment/symlink JSON paths |
| `commands/decal_conversion.rs` | 216-220, 227-231, 237-241, 254-258 | WR-22 (new warning): cancel/finish/clear commands silently skip work on a poisoned registry mutex and still return `Ok(())` | ⚠️ Warning | After a panic while holding the registry lock, a user Cancel is acknowledged but never recorded; conversion keeps running and moves originals |
| `commands/decal_conversion.rs` | 45-52, 79-83, 170-174 | WR-23 (new warning): `begin_conversion` reports a batch-membership miss as "cancelled"; duplicate JSON path in one selection aborts the rest of the selection silently | ⚠️ Warning | Silent skipped packs on duplicate selection paths |
| `commands/decal_conversion.rs` + `lib/decalConversion.ts` | 137-145, 253-259; 100-104 | WR-24 (new warning, necessity): `clear_decal_conversion_cancels` command, `clear_pending_cancels` helper and TS export have no production callers and duplicate `finish_batch` | ⚠️ Warning | Dead API surface kept alive by command registration/tests |
| `services/decal_conversion.rs` | 721-733, 931-937 | IN-04 (existing): leftover hidden `.bak` files from re-conversion are left behind (stderr log only) | ℹ️ Info | Stray backup files in pack folder |
| `services/decal_conversion.rs` | 896-897 | IN-06 stale attribute: `#[allow(dead_code)]` on `complete_after_finalize_with` | ℹ️ Info | Misleading attribute |
| `services/decal_conversion.rs` | 805-808 | IN-07 case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps | ℹ️ Info | False preflight error on Linux; NFD collision caught later |
| `services/decal_conversion.rs` | 827-831 | IN-08 `restore_moved_originals` silently swallows restore failures | ℹ️ Info | Left-behind originals unreported |
| `services/decal_conversion.rs` | 911-929 | IN-09 empty `original_quixel_files` directory left behind on a mid-move cancel | ℹ️ Info | Empty folder left on cancel |
| `commands/decal_conversion.rs` | 187-196 | IN-10: panic inside conversion leaks active path/folder entries in the global registry | ℹ️ Info | Later conversions refused until restart after an unwind |
| `commands/decal_conversion.rs` | 137-145, 250-259 | WR-19: impossible orphan-batch branch in `clear_pending_cancels` and stale doc comment | ⚠️ Warning | Dead legacy seam with misleading doc (same machinery as IN-11/WR-24) |
| `commands/decal_conversion.rs` | 212-221 | IN-13: stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records | ℹ️ Info | Misleading doc comment only |
| `lib/decalConversion.ts` + `commands/decal_conversion.rs` + `lib.rs` | 99-104; 137-145, 250-259; 966 | IN-11: dead `clear_decal_conversion_cancels` machinery and stale doc comment | ℹ️ Info | Dead seam and misleading doc comment |
| `lib/decalConversion.ts` | 65-92 | IN-14 (new info): `subscribeDecalConversionProgress` silently swallows dynamic-import and `listen` failures | ℹ️ Info | Inline progress can stay at 0% with no diagnostic |
| `services/decal_conversion.rs` | 270-298, 351-388 | IN-15 (new info): `select_candidate` prefers the flat-root file while `resolve_map_path` prefers the tier uri path, and the direct uri path skips the `contentLength` check | ℹ️ Info | Row selection and decoded file can disagree on packs shipping both layouts |
| `lib/physicPaintBridge.ts` + `PhysicsPaintStudio.tsx` | 3256-3265; 12289-12296 | IN-12: duplicate `finishDecalConversionBatch` on the emit-rejection path | ℹ️ Info | Harmless idempotent double IPC |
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
| `services/decal_conversion.rs` tests | tests | Coverage gap: no encoded-size bound test catching CR-11; no test for WR-15, WR-16, WR-17, IN-07 or WR-20; decoded RGB assertions relaxed to tolerance bounds | ⚠️ Warning | Remaining edge cases uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` across all 34 implementation files (fresh scan; only pre-existing `AQUARELLE_PLACEHOLDER_MAX_BYTES` identifier matches in editor code, not debt markers); no stub implementations (`unimplemented!`, `todo!`, `#[ignore]`); no dependency additions (Cargo.toml changes are dev-profile opt-level entries for existing packages). Prior findings CR-01..CR-10, WR-06..WR-14 and IN-05 are fixed in code and tests. The fresh review `65-REVIEW.md` (reviewed 2026-12-16T14:07:04Z at HEAD `2d559fe3e`) reports 1 critical (CR-11), 7 warning, 8 info and confirms CR-09/CR-10 fixed. `65-REVIEW-DISPOSITION.md` (recorded 2026-12-16T14:08:26.844Z) has 50 rows, all `open`.

### Human Verification Required

None — the prior item is closed. `65-UAT.md` (`status: complete`, updated 2026-12-16T13:52:03.378Z): 8 tests — 7 passed, 1 issue (test 4, resolved), 0 pending; test 8 (live re-UAT of G-65-4 on the real 8K no-opacity pack) result `pass`; Gaps: G-65-4 `status: resolved`, `resolved_by: 65-16-PLAN.md`, `resolved_at: 2026-12-16`. Administrative note: `65-UAT.md` still has stale wording in tests 4/8 ("long lossless encodes") and Summary `issues: 1` although G-65-4 is resolved. No `<verify><human-check>` blocks exist in any plan.

### Gaps Summary

The prior hand-off was a single human verification item: the live re-UAT of G-65-4 on the real 8K no-opacity Quixel pack. That item is **closed** — `65-UAT.md` test 8 passed and G-65-4 is resolved; the 597cfbdb2 fix (main-window `backgroundThrottling: disabled`, dev-profile opt-level for `libwebp-sys`/`zune-jpeg`/`image`) removed the false 60 s watchdog timeout. All 90 other must-have truths remain verified.

Two things block goal achievement now, both introduced after the prior verification by commit `516632c61` ("encode converted decal maps as lossy WebP q80"):

1. **Lossy q80 supersession is not reflected in the contract.** The commit message says it supersedes `D-09`'s lossless profile, and the code comment records a "user decision 2026-12-16", but `65-CONTEXT.md` D-09 (line 46) still says "lossless WebP. No second lossy generation on data maps (Normal/Bump/Gloss); bit-exact determinism", the plan truths were not amended, the 65-02 prohibition "Never make conversion lossy, order-dependent, or dependent on JSON row order for output bytes" is still in effect, and `65-VERIFICATION.md` has no `overrides:` entry. Its consequence in the codebase: T01.2 (Diffuse verbatim + lossless), T02.1 (all six maps lossless + RGB verbatim), T02.3 (Normal stored verbatim), P16-2 (no-opacity RGB verbatim) fail, and the 65-02 lossy prohibition is violated. Determinism, alpha-exactness (`exact = 1`), `colorSpace` recording and the OpenGL green-up sign all still hold; all 92 Rust `decal_conversion` tests pass.
2. **CR-11 (critical, open in 65-REVIEW.md): raw alpha planes in lossy mode.** `encode_webp` sets `config.alpha_compression = 0` (`decal_conversion.rs:493`) under a comment claiming the alpha plane is losslessly coded. In libwebp `alpha_compression` is a boolean — `0` = `ALPHA_NO_COMPRESSION` (raw), `1` = losslessly compressed (`libwebp-sys 0.9.6` `encode.h:117-118`; default preset `1` with `alpha_quality = 100`). Lossy mode honors the field, so every non-opaque alpha plane is stored raw (~96 MiB per 4K pack, ~384 MiB per 8K pack), defeating the lossy size goal and risking disk exhaustion. The pinning test `encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact` (`:4002-4040`) asserts `expected_config.alpha_compression = 0` (`:4019`), checks only byte-exact alpha, and has no encoded-size bound. This file was git-modified since the prior verified timestamp, so the finding is in-contract and blocking (evidence gate #3304). Fix: `config.alpha_compression = 1; config.alpha_quality = 100;`, update the test expected profile and message, and add an encoded-size bound assertion.

**This looks intentional (lossy q80).** If the user decision stands, record an override so the contract accepts the deviation (and sync `65-CONTEXT.md` D-09 + the affected plan truths/prohibition); otherwise restore the lossless profile. Suggested override entry for VERIFICATION.md frontmatter (pending human confirmation):

```yaml
overrides:
  - must_have: "The converted Diffuse is RGBA ... written lossless WebP ... (D-06, D-09, D-11, D-14)"
    reason: "User decision 2026-12-16 (commit 516632c61): encode converted decal maps as lossy WebP q80, superseding D-09's lossless profile; alpha bytes stay exact and RGB is kept under alpha 0 (exact = 1)"
    accepted_by: "Laurent Marques"
    accepted_at: "2026-12-16T13:49:30Z"
```

(Also apply the same override to T02.1, T02.3, P16-2 and the 65-02 lossy prohibition, or amend those plan entries; D-09 wording in `65-CONTEXT.md` should be updated to reflect the lossy q80 profile.) CR-11 must be fixed regardless.

Requirements PROJ-01, PROJ-02 and PROJ-11 are all accounted for (no orphaned requirements); PROJ-02's literal requirement text does not mandate lossless, so it is satisfied on its wording with the plan-level deviation tracked above. Decision coverage is 17/17 (heuristic; D-09 drift not detected). Non-blocking findings remain open: WR-15, WR-16, WR-17, WR-20, WR-21, WR-22, WR-23, WR-24, WR-19, IN-01..IN-04, IN-06..IN-15, WR-01..WR-05 and the UI-review warnings. Fresh evidence this round: Rust decal filter 92 passed / 0 failed; sips oracle 1 passed; 22 command-registry tests passed; targeted vitest 45 passed; debt-marker scan clean over 34 implementation files; fingerprint recomputed over 68 covered files (`v4:sha256:aa49d2fb3…`).

---

_Verified: 2026-12-16T14:15:26Z_
_Verifier: Claude (gsd-verifier)_
