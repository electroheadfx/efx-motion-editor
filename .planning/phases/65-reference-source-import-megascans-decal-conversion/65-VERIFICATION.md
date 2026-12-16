---
phase: 65-reference-source-import-megascans-decal-conversion
verified: 2026-12-16T10:43:41Z
status: gaps_found
score: 88/89 must-haves verified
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
covered_digest: "v4:sha256:a671a627975fb48782b213a0aae041cd5dbdb0a02b76ec2267a6866bad958b7f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 49/49
  gaps_closed:
    - "UAT gap G-65-4 / plan 65-16: all 5 truths verified — no-opacity Quixel packs parse and convert end-to-end as opaque (alpha 255 at every pixel of the six maps + Diffuse thumbnail, full-pixel Height displacement normalization, present-but-broken opacity still fails closed before any write), and Phase 65 D-03 is superseded in 65-CONTEXT.md"
  gaps_remaining: []
  regressions: []
gaps:
  - truth: "Converted maps and thumbnail are always written inside the pack folder; an untrusted pack JSON cannot steer an output path outside it (65-01 D-10 prohibition; fail-closed untrusted-input contract)"
    status: failed
    reason: "CR-09: output_prefix falls back to unvalidated pack.id/resolution when the basecolor URI stem strips to empty (e.g. uri _basecolor.png); pack_folder.join(prefix) then escapes the pack folder on absolute or ..-containing ids and can write or overwrite files outside the pack folder (65-REVIEW.md CR-09; code trace + rustc Path::join probe)"
    artifacts:
      - path: "app/src-tauri/src/services/decal_conversion.rs"
        issue: "parse_pack accepts any non-empty id (:171-174) and resolution_label any non-empty value (:126-139); output_prefix fallback formats {id}_{resolution} or id (:308-322) into pack_folder.join at :1281, :1309, :1346, :1386-1391, :1424; stage_output/finalize_staged write and overwrite at dest.parent() (:528-571, :600-670)"
    missing:
      - "Validate output prefix components (reject empty, '.', '..', path separators, NUL, ':', and leading '.' on the stripped stem, id and resolution) and make output_prefix return Result<String, String>, propagating before any staging write"
      - "Enforce destination containment (dest.parent() == pack_folder) before stage_output and for the persisted map_path/thumbnail_path values"
      - "Add a regression test: a crafted pack with basecolor uri _basecolor.png and an absolute or ..-escaping id/resolution fails closed with a named error, writes zero files and leaves originals unmoved"
---

# Phase 65: Reference Source Import & Megascans Decal Conversion Verification Report

**Phase Goal:** The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.
**Verified:** 2026-12-16T10:43:41Z
**Status:** gaps_found
**Re-verification:** Yes — after UAT gap G-65-4 gap-closure plan 65-16 (commits 7e177a333, c1fec188f, fce7b032e) and flat-root selection fix f63e7f79a; phase review updated at HEAD 530ebfee4 (CR-09)

## Goal Achievement

### Observable Truths

Roadmap success criteria (contract) plus PLAN frontmatter truths. Prefix `R-` = ROADMAP SC; `Txx.y` = plan truth. The 49-truth baseline is unchanged; re-checked this round against HEAD after `f63e7f79a` and 65-16 (only `app/src-tauri/src/services/decal_conversion.rs` changed since the previous verification — `git diff --name-only 437932ee7..HEAD -- . ':!.planning'`). Line references below are to the current file.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| R-SC1 | Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected | ✓ VERIFIED | PNG/JPEG path, single-select, Confirm one id and RGBA alpha verified (T03.1, T03.2, T03.7, T03.8, T04.2, T06.1, T06.2); picker auto-selects the first decal id; picker/Studio tests pass; caveat WR-16 |
| R-SC2 | Importing a Quixel Megascans decal pack converts it on import into its PBR set — Diffuse (basecolor), Specular, Gloss, Opacity (alpha), AO, Normal — referenced by path, each map recording the JSON colorSpace (linearised on use), normal OpenGL green-up, one _Height from BOTH bump and displacement (single fallback) | ✓ VERIFIED | `decal_conversion.rs` stages Diffuse/Specular/Gloss/AO/Normal/Height as RGBA lossless WebP; per-map color_space recorded verbatim; normal stored verbatim green-up never flipped/rescaled; Height = equal-weight clamped mean of signed bump (2b−1) and displacement (0.306+7.0359b), recentred, single-map fallback; opacity alpha is opacity luma when present, constant 255 when absent (G-65-4 supersedes D-03); 85 `decal_conversion`-filtered Rust tests pass; caveat WR-17 |
| R-SC3 | Conversion is deterministic, pure and re-runnable: same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`, `second_call_with_existing_decal_set_is_a_noop_and_emits_100`, `reconverts_when_any_of_the_seven_outputs_is_missing`; bridge matches existing decal_set through `decalFolderMatchKey`; `addDecalSet` idempotent by id |
| R-SC4 | The source remains a library reference by absolute path (never copied into `.mce`), image bytes never enter a script, missing asset shows the existing missing state | ✓ VERIFIED | `buildMceProject` emits `decal_sets` with absolute paths byte-equal; no bytes in manifest; fail-closed reader; `resolveReferenceSourceAssetUrls` + `hydrateReferenceSourceImagesFromLibrary` missing-state tests; caveat WR-04 (Windows paths; app is macOS-only) |
| T01.1 | Converted decal_set shape: id, name, absolute folder_path/thumbnail_path, width/height, six maps entries with per-map color_space (height from bump else displacement) | ✓ VERIFIED | `parse_pack` + `convert_pack_with_cancel` build `MceDecalSet` (`services/decal_conversion.rs:1373-1426`); 65-16 left MceDecalSet unchanged |
| T01.2 | Diffuse RGBA: RGB = decoded basecolor verbatim, A = opacity luma byte, straight alpha, source resolution, lossless WebP + `_Diffuse_thumb.webp` | ✓ VERIFIED | Diffuse loop (`:1260-1272`): luma alpha when opacity present, alpha 255 when absent (G-65-4); `webp_round_trip_matches_encoder_input_for_all_seven_outputs`; thumbnails at 256 max side |
| T01.3 | `convertDecalPack` invokes registered `convert_decal_pack` through safeInvoke with camelCase args; ok false + error on rejection | ✓ VERIFIED | `app/src/lib/decalConversion.ts:49-59` (sends `batchId: batchId ?? null`) + tests; registered in `lib.rs:964` |
| T01.4 | tier_N uri resolves to flat pack-folder sibling matched by basename (contentLength checked) | ✓ VERIFIED | `resolve_map_path` (`services/decal_conversion.rs:324-361`); `select_candidate`/`flat_root_matches` (`:262-287`) picks the flat-root entry among tier/format variants deterministically; `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`, `selects_the_flat_root_entry_among_all_tier_and_format_variants` pass |
| T01.5 | Malformed/incomplete pack (bad JSON, missing required role, missing map file, uri escaping the pack folder) fails closed with a named error naming role or path and writes nothing (D-03) | ✓ VERIFIED | `parse_pack`/`validate_uri` reject missing roles, unreadable maps, dot-dot/absolute uris; tests; note: a separate vector from the untrusted `id`/`resolution` fallback is recorded as the failed D-10 confinement truth below (CR-09) |
| T01.6 | Converted webp maps/thumb resolve through asset URL path (image/webp served) and renderer invokes converter through registered handler | ✓ VERIFIED | efxasset protocol webp MIME; `lib.rs:964-970` registers all seven decal commands |
| T01.7 | Decal set record round-trips TS ↔ Rust manifest models snake_case, no field dropped | ✓ VERIFIED | `mceFieldContract.test.ts` pins; `projectStore` tests; Rust `decal_sets` round-trip tests |
| T01.8 | Re-pick same pack JSON with existing decal_set for same folder keeps same decal id and writes no files | ✓ VERIFIED | `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; `repick_with_dot_segment_existing_folder_path_skips_conversion`; caveat WR-15 |
| T02.1 | All six converted maps exist as RGBA lossless WebP at source resolution, RGB verbatim, A = opacity luma, straight alpha, RGB kept under alpha 0 | ✓ VERIFIED | `build_map_rgba` (`:988-1015`) Some zip luma / None alpha 255 (G-65-4); `stage_named_map` (`:949-963`); round-trip tests |
| T02.2 | Height formula: signed bump 2*(byte/255)−1, displacement 0.306+7.0359*(byte/255), recentred on opaque mean / max deviation, equal-weight clamped mean, single fallback, neither = named error | ✓ VERIFIED | Constants `BUMP_SIGNED_OFFSET 1.0`, `DISPLACEMENT_TRUE_OFFSET 0.306`, `DISPLACEMENT_TRUE_GAIN 7.0359`, `HEIGHT_MIX_WEIGHT 0.5`; `build_height_rgba` (`:1016-1125`); normalization uses opaque pixels when opacity present, all pixels when absent (G-65-4) |
| T02.3 | Each map records JSON color_space verbatim, pixels untransformed; Normal stored verbatim OpenGL green-up, never flipped or rescaled | ✓ VERIFIED | No pixel transform in converter; normal stage copies bytes verbatim; color_space from JSON rows |
| T02.4 | Deterministic: same pack bytes twice → byte-identical output for all seven files; re-pick with matching decal_set and all seven present → converted false, zero writes/moves | ✓ VERIFIED | `two_conversions_of_identical_pack_bytes_are_byte_identical`; `second_call_with_existing_decal_set_is_a_noop_and_emits_100`; candidate selection deterministic (`select_candidate` sorts tier then uri) |
| T02.5 | A failure or cancel leaves zero new or partial files and leaves every original in place; success moves JSON and maps into original_quixel_files | ✓ VERIFIED | WR-14 closed by 3758add80; WR-18 closed by 437932ee7: per-path per-batch pending owner set; regression test `cancels_from_two_live_batches_on_a_queued_path_keep_both_pending_owners` and cancel boundary tests pass; IN-06..IN-13 informational |
| T02.6 | Originals source list uses resolved map paths: tier_N uris move flat-root files into original_quixel_files | ✓ VERIFIED | `tier_uris_move_flat_root_jpg_files_into_original_quixel_files`; `original_quixel_files` folder resolution; 65-16 omits opacity from the source list only when absent (only referenced maps move) |
| T02.7 | Progress events keyed by jsonPath with monotonic integer percent; cancel_decal_conversion halts at next stage boundary with named cancellation error | ✓ VERIFIED | `DecalConversionProgress` camelCase; ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100 (`progress_callback_sees_monotonic_ladder_ending_at_100`); cross-batch cancel ownership verified via per-batch pending owner sets |
| T02.8 | Every output decodes in Apple ImageIO (sips success + dimensions), including a uniform single-colour map | ✓ VERIFIED | `apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map` passes; deviation ledger WINDOWS.md #138 |
| T03.1 | Reference picker single-select across images and decal refs: second pick replaces, tap clears, Confirm disabled at 0, buildConfirmedReferenceIds emits at most one id | ✓ VERIFIED | `BackgroundAssetPickerView.tsx` selection handlers + passing picker tests; `PhysicsPaintStudio.test.ts` Confirm tests |
| T03.2 | PNG/JPEG in reference picker travels unchanged through importFiles to the existing import/hydrate byte path, never converter; RGBA alpha honored | ✓ VERIFIED | Reference branch routes non-JSON to `importFiles`; Studio maps to `requestImageImport` kind image; tests |
| T03.3 | During decal conversion the picker shows an inline progressbar (role progressbar, aria-valuenow percent) while visible, driven only by active json paths, non-decreasing | ✓ VERIFIED | Four CSS rules at `physicsPaintStudio.css:10192-10217`; view keeps role=progressbar/aria-valuenow/percent width; picker tests pass |
| T03.4 | Cancel during conversion calls cancelDecalImport for the active paths, keeps picker open at idle, unsubscribes, ignores cancelled outcome; after success Diffuse auto-selected and one Confirm sets reference source | ✓ VERIFIED | WR-18 closed by 437932ee7; picker cancel flow tests c11..c18 pass; 533 picker+Studio tests pass; caveat WR-16 |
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
| T07.1 | MceProject declares decal_sets both TS and Rust; Rust `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; every Rust literal compiles with `Vec::new()` | ✓ VERIFIED | `models/project.rs`, `types/project.ts`; cargo check exit 0 |
| T07.2 | project_io.rs round-trip test whose name contains decal_sets preserves absolute folder_path/thumbnail_path/six map paths byte-equal | ✓ VERIFIED | `decal_sets` cargo tests pass |
| T07.3 | readMceDecalSet/readMceDecalSets fail closed on any malformed input, Error message names label and offending key or path | ✓ VERIFIED | `mceDecalSets.ts` + 32 tests |
| T07.4 | mceFieldContract.test.ts pins decal_sets and the four Mce* types in both languages without changing ALLOWED_ONE_LANGUAGE | ✓ VERIFIED | `mceFieldContract.test.ts` passes |

**Baseline truths:** 49/49 verified (0 present, behavior-unverified; 0 failed).

### Failed Must-Have Truth (Blocker) — 65-01 D-10 Pack-Folder Confinement (CR-09)

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| D10-CONFINE | Converted maps and the thumbnail are always written inside the pack folder; an untrusted pack JSON cannot steer an output path outside it (65-01 D-10 prohibition "files live in the pack folder"; fail-closed untrusted-input contract) | ✗ FAILED | CR-09 (see below): `output_prefix` falls back to unvalidated `pack.id`/`resolution`; `pack_folder.join(prefix...)` escapes on absolute or `..`-containing ids; seven WebP outputs + thumbnail can be written/overwritten outside the pack folder |

**Details (code trace, `app/src-tauri/src/services/decal_conversion.rs` at HEAD):**

- `parse_pack` accepts any non-empty `id` (`:171-174`: only `id.trim().is_empty()` rejected) and `resolution_label` accepts any non-empty string or number (`:126-139`).
- `validate_uri` (`:141-159`) validates map URIs, but a basecolor row with `"uri": "_basecolor.png"` passes (relative, no ParentDir, non-empty final segment); `strip_basecolor_suffix` turns the stem `_basecolor` into `""`, so `output_prefix` (`:308-322`) falls back to `format!("{}_{}", pack.id, resolution)` or `pack.id.clone()` with no character validation.
- The prefix is joined onto the pack folder at `:1281` (`output_file = |name| pack_folder.join(format!("{prefix}_{name}"))`), `:1309` (named maps), `:1346` (Height), `:1386-1391` (persisted `map_path` values) and `:1424` (`thumbnail_path`). `PathBuf::join` replaces the base when the joined part is absolute and resolves `..` lexically — a local rustc probe confirmed `pack.id = "/tmp/evil"` yields `/tmp/evil_4096x4096_Diffuse.webp` and `pack.id = "../../evil"` escapes the pack folder.
- `stage_output` (`:528-571`) creates its temp in `dest.parent()` (now outside the pack folder); `finalize_staged` (`:600-670`) renames it into place and moves any pre-existing file at that path to a hidden `.bak` (deleted by `commit_staged`). A crafted pack JSON therefore writes seven WebP files plus a thumbnail outside the pack folder, can overwrite a matching user-writable file, and persists out-of-folder paths in the returned `MceDecalSet`.
- This violates the 65-01 prohibition "Never write converted maps or the thumbnail into the project folder … files live in the pack folder (D-10)" and contradicts the 65-SECURITY T-65-01 assurance ("resolves only under the JSON parent … closed"). The updated phase review (`65-REVIEW.md`, reviewed 2026-12-16T10:34:36Z at HEAD `530ebfee4`) records it as **CR-09 (critical, open)**.
- Convergence evidence gate (#3304): the flagged file `services/decal_conversion.rs` was git-modified since the previous `verified:` timestamp (commits `f63e7f79a`, `7e177a333`, `c1fec188f`), so the blocker is in-contract and blocks unconditionally; deterministic evidence exists (phase review + code trace + Rust `Path::join` probe). The `output_prefix` fallback code itself dates from 65-01 (`233071328`) and was surfaced now by the review.

**Missing (fix scope):** reject unsafe `id`/`resolution`/prefix components (safe single path component: non-empty, not `.`/`..`, no `/ \ \0 :`, not leading `.`), make `output_prefix` return `Result<String, String>` and propagate with `?` before any staging write; assert `dest.parent() == Some(pack_folder)` for every staged and persisted output path; add a regression test with `_basecolor.png` + absolute/`..` id proving a named error, zero files written and originals unmoved.

### Gap-Closure Plan Contract (65-16 — UAT gap G-65-4)

Verified this round against HEAD (`7e177a333`, `c1fec188f`, `fce7b032e`).

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| P16-1 | A Quixel pack JSON with no opacity map row (real 72-row `xiembdz.json` shape) parses and converts end-to-end instead of failing with "decal pack: missing required map role opacity"; six converted RGBA WebP maps + Diffuse thumbnail produced; JSON plus every referenced map move into `original_quixel_files` | ✓ VERIFIED | `parse_pack` `let opacity = take("opacity");` (`:234`) with basecolor/specular/gloss/ao/normal still `require_role` (`:231-236`) and bump-or-displacement required (`:239-241`); `convert_pack_with_cancel` skips opacity path/originals source/decode when absent (`:1180-1183`, `:1216-1218`, `:1242-1255`); test `converts_pack_without_opacity_row_as_opaque` passes (fresh) |
| P16-2 | With no opacity map, every converted map (Diffuse, Specular, Gloss, AO, Normal, Height) and the Diffuse thumbnail carry alpha 255 at every pixel; Diffuse RGB is the source basecolor bytes verbatim and the other map RGBs their decoded source bytes | ✓ VERIFIED | Diffuse None branch writes 255 (`:1268-1271`); `build_map_rgba` None branch writes 255 (`:998-1011`); `build_height_rgba` alpha None → 255 (`:1096-1099`); thumbnail built from the diffuse RGBA; `converts_pack_without_opacity_row_as_opaque` asserts alpha 255 at every pixel for all seven outputs, Diffuse RGB == basecolor bytes, named-map RGB == decoded source bytes |
| P16-3 | When opacity is absent, the Height displacement normalization (mean and max deviation) is computed over all pixels; Height RGB follows the D-07 formula with an all-opaque mask and alpha 255 | ✓ VERIFIED | `build_height_rgba` opacity `None` branches iterate every pixel for mean and max deviation (`:1055-1105`); test `height_normalizes_displacement_over_all_pixels_when_opacity_absent` passes (fresh) |
| P16-4 | Packs that include an opacity row are unchanged: resolved, decoded, dimension-checked and moved with the originals, its luma is the alpha channel; a present opacity row whose file is missing or dimension-mismatched still fails closed with a named error and zero new files | ✓ VERIFIED | Resolve/decode/dim-check only when `Some` (`:1180-1183`, `:1242-1255`), originals source includes it when `Some` (`:1216-1218`); tests `opacity_row_present_but_file_missing_still_fails_closed` (fresh, 1 passed), `rejects_opacity_dimension_mismatch_and_writes_nothing`, `keeps_basecolor_rgb_under_zero_opacity`, `height_with_both_maps_follows_the_documented_mix_formula`, `height_with_displacement_only_uses_normalized_displacement`, `webp_round_trip_matches_encoder_input_for_all_seven_outputs`, `writes_specular_gloss_ao_and_normal_with_opacity_alpha` all pass |
| P16-5 | Phase 65 D-03 is superseded: strict required roles are basecolor, specular, gloss, ao, normal (five maps) plus at least one of bump or displacement; the opacity map is optional — absent means a constant 255 opaque mask (G-65-4) | ✓ VERIFIED | `65-CONTEXT.md` D-03 rewritten with the optional-opacity contract and the `G-65-4` / 2026-12-16 marker; the plan's verify grep exited 0; old strict-six wording gone |

**Plan 65-16 truths:** 5/5 verified.

### Changes Since Prior Verification (in-contract)

- `f63e7f79a` (fix): real Quixel JSON carries every tier × format variant per role (8 rows), so `parse_pack` now groups rows per role and picks one deterministically via `select_candidate`/`flat_root_matches` (`services/decal_conversion.rs:262-287`, `tier_rank` `:98-111`) — flat-root file by basename + contentLength first, else a directly resolvable tier uri, else lowest tier. Test `selects_the_flat_root_entry_among_all_tier_and_format_variants` passes (fresh). This supersedes the earlier one-row-per-role/duplicate-rejection wording of the 65-01 task text and the 65-02 `PROJ-02.ordering` assumption ("a duplicate required role is rejected rather than first-wins") for real packs; no must-have truth pinned duplicate-role rejection, and T01.4/T02.4 (flat-root resolution, determinism) remain verified.
- `7e177a333` (test RED), `c1fec188f` (fix GREEN), `fce7b032e` (docs): plan 65-16 optional opacity. `65-16-SUMMARY.md` claims match the code and fresh test results; D-03 verify grep exits 0.
- Phase artifacts updated at HEAD: `65-REVIEW.md` (reviewed 2026-12-16T10:34:36Z at `530ebfee4`; 1 critical, 4 warning, 5 info; status `issues_found`), `65-REVIEW-DISPOSITION.md` (all 43 rows `open`, 7 unparsed, including CR-09 open), `65-SECURITY.md`, `65-VALIDATION.md`, `65-UAT.md` (7 tests: 6 pass, 1 issue G-65-4 → code-fixed by 65-16, live re-UAT pending).

### Gap-Closure Plan Contracts (65-08 .. 65-15) — Regression-Checked

Only `app/src-tauri/src/services/decal_conversion.rs` changed in implementation since the prior verification (`git diff --name-only 437932ee7..HEAD -- . ':!.planning'`). The full Rust `decal_conversion` filter (85 passed, 0 failed), 22 command-registry tests, 5 targeted vitest files (830 passed, 1 skipped), `tsc --noEmit` exit 0 and `cargo check` exit 0 all pass. The 34 previously verified gap-closure truths remain verified; the 65-16 opacity edits preserve their code paths (verified by the same tests and by reading the changed diffs).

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

### Deferred Items

None. Phases 66-68 (reference placement/stamp, projection commit integrity, decal relief/paper grain) do not cover CR-09 or the remaining open warnings (WR-15/WR-16/WR-17/WR-20/WR-21, IN-04..IN-13); nothing was marked deferred.

### Advisory (New Scope, Unevidenced)

None. Re-verification ran the convergence evidence gate (#3304). CR-09 is not advisory: it is code-confirmed with deterministic evidence (updated phase review CR-09 + code trace + local Rust `Path::join` probe) and its file was git-modified since the previous verification, so the gate treats it as in-contract and blocking. The remaining findings are non-blocking warnings/info.

### Required Artifacts

The `verify artifacts` verb parses zero artifacts from the plans because the frontmatter stores `artifacts` as bare strings rather than objects (same as prior rounds); artifacts were verified manually at Levels 1-4 (exists, substantive, wired, data flowing).

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src-tauri/src/services/decal_conversion.rs` | Rust decal conversion service | ✗ FAILED (blocker CR-09) | Exists, substantive, wired, data flowing; 65-16 optional opacity verified (5/5); but CR-09 lets untrusted `id`/`resolution` steer writes outside the pack folder (`:171-174`, `:308-322`, `:1281-1424`) — violates 65-01 D-10 prohibition |
| `.planning/phases/65-.../65-CONTEXT.md` | D-03 decision text | ✓ VERIFIED | D-03 superseded 2026-12-16 by G-65-4 (optional opacity; 5 strict maps + bump-or-displacement; present-but-broken opacity fails closed); verify grep exits 0 |
| `app/src-tauri/src/commands/decal_conversion.rs` | Tauri commands + cancel registry | ✓ VERIFIED | 7 commands registered in `lib.rs:964-970`; per-path per-batch pending owner set; 22 command-registry tests pass; unchanged by 65-16 |
| `app/src-tauri/src/lib.rs` | Command registration | ✓ VERIFIED | Registers all seven decal commands (`:964-970`) |
| `app/src-tauri/src/models/project.rs` | `decal_sets` serde field | ✓ VERIFIED | unchanged by 65-16; `default` + `skip_serializing_if` |
| `app/src-tauri/src/services/project_io.rs` | Manifest round-trip | ✓ VERIFIED | Round-trip tests pass |
| `app/src-tauri/src/commands/project.rs`, mod files | Wiring | ✓ VERIFIED | Handler registered |
| `app/src/types/project.ts` | Manifest wire types | ✓ VERIFIED | Mce* types |
| `app/src/types/physicPaint.ts` | Result guards + request batchId | ✓ VERIFIED | `batchId?` guard; `isMceLibraryImageRef`, decalRefs guards; tests pass |
| `app/src/lib/decalConversion.ts` | IPC seam | ✓ VERIFIED | `convertDecalPack` sends `batchId ?? null`; batch register/cancel/finish + resolve folder helpers; IN-11 info |
| `app/src/lib/mceDecalSets.ts` | Fail-closed reader | ✓ VERIFIED | Exact-key parser; relative path rejection |
| `app/src/lib/physicPaintBridge.ts` | Import/library/cancel/registration/watchdog | ✓ VERIFIED (caveats) | `importDecals` folder resolution + batchId; decal progress watchdog; guarded `emitTo('main')`; residual WR-15, IN-12, WR-01/03/04 caveats |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Inline progressbar styles | ✓ VERIFIED | Four progress rules |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | Picker controller + progressbar + batch id + abort guards | ✓ VERIFIED (caveats) | `ConversionRun.batchId`; abort guards; late batch finish; tests c11-c18 pass; caveats WR-16, WR-02 |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | begin/finish/cancel ports; `importDecalPacks` try/finally; WR-01/WR-05/IN-12 caveats |
| `app/src/stores/imageStore.ts` | Decal signals + refs | ✓ VERIFIED | decalSets, libraryDecalRefs, addDecalSet, loadFromMceDecalSets |
| `app/src/stores/projectStore.ts` | Manifest emit/hydrate | ✓ VERIFIED | buildMceProject / hydrateFromMce |
| `app/src/stores/physicPaintStore.ts` | Hydrate + resolver | ✓ VERIFIED | Resolver order + missing state (IN-01 note) |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | Launch load | ✓ VERIFIED | Loads decal refs after images; passes to both hydrations |
| `app/src-tauri/tests/physic_paint_cache_publication.rs` | Cache publication test touch | ✓ VERIFIED | Existing harness extended |

### Key Link Verification

The `verify key-links` verb returns 0/3 verified for 65-16 because the plan frontmatter `key_links` lack a literal `pattern:` and cross the Rust service ↔ command ↔ doc seams (the verb does a literal substring check of `to` against the `from` source); wiring was verified manually by code tracing, consistent with prior rounds. The 27 previously verified links remain WIRED (no TS/Rust IPC or consumer files changed since the prior verification except `services/decal_conversion.rs`, whose public signatures are unchanged).

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `services/decal_conversion.rs` (`parse_pack`, `convert_pack_with_cancel`) | `commands/decal_conversion.rs` (`convert_decal_pack`) | `parse_pack` accepts a missing opacity row; `convert_pack_with_cancel` keeps its existing signature, so the command and IPC wire are unchanged | ✓ WIRED | Signatures unchanged; `convert_decal_pack` compiles and 22 command-registry tests pass |
| `services/decal_conversion.rs` | `models/project.rs` (`MceDecalSet`/`MceDecalMaps`) | Six-map MceDecalSet contract unchanged; absent opacity bakes alpha 255 into the same six WebP outputs | ✓ WIRED | `git diff 437932ee7..HEAD` shows `models/project.rs` untouched; six-entry MceDecalSet built at `:1373-1426`; tests pass |
| `65-CONTEXT.md` (D-03) | `services/decal_conversion.rs` | Superseded D-03 wording matches the optional-opacity contract in `parse_pack` / `convert_pack_with_cancel` | ✓ WIRED | D-03 text and code agree; verify grep exits 0 |
| `lib/decalConversion.ts` | `commands/decal_conversion.rs` | safeInvoke `convert_decal_pack` / `register_decal_conversion_batch` / `cancel_decal_conversion_in_batch` / `finish_decal_conversion_batch` / `resolve_decal_pack_folder` / legacy cancel+clear | ✓ WIRED | Registered `lib.rs:964-970`; tests pass |
| `commands/decal_conversion.rs` | `services/decal_conversion.rs` | `convert_pack_with_cancel` + `CANCELLED_ERROR` + folder identity | ✓ WIRED | Service call + shared literal pin |
| `lib/physicPaintBridge.ts` | `lib/decalConversion.ts` / `PhysicsPaintStudio.tsx` | decal import, batch registration, watchdog cancel, emit-rejection finish, picker/Studio ports | ✓ WIRED | All prior links still wired; targeted vitest 830 passed |
| `services/decal_conversion.rs` | `services/frame_codec.rs` | lossless WebP profile + trivial-payload retry | ✓ WIRED | Unchanged |
| `types/project.ts` ↔ `models/project.rs`, `stores/*`, `lib/mceDecalSets.ts`, `BackgroundAssetPickerView.tsx` ↔ `physicsPaintStudio.css` | — | all prior phase key links (manifest round-trip, hydration, resolver, routing, CSS progress) | ✓ WIRED | unchanged files; tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Decal set result after conversion | `decal_set` from Rust service | File decode + WebP encode of pack maps | Yes | ✓ FLOWING |
| No-opacity alpha channel | `opacity_image: Option<GrayImage>` = `None` when pack has no opacity row | Absent opacity row → constant 255 in Diffuse loop, `build_map_rgba`, `build_height_rgba` | Yes (255 constant by contract) | ✓ FLOWING |
| Height displacement normalization (no opacity) | `displacement_normalization` | `None` opacity branch iterates all W*H pixels for mean/max deviation | Yes | ✓ FLOWING |
| Output path prefix | `prefix` from `output_prefix` | Basecolor URI stem, else `pack.id` / `resolution` from pack JSON | Yes — but unvalidated attacker-controlled input | ✗ UNSAFE (CR-09): no containment check before `pack_folder.join` |
| `imageStore.decalSets` / `libraryDecalRefs` | addDecalSet from bridge importDecals | Rust `MceDecalSet` | Yes | ✓ FLOWING |
| Picker reference gallery | `buildGalleryEntries(decalRefs)` | manifest/library decal refs via assetUrl | Yes | ✓ FLOWING |
| Batch registration / batch id propagation | `run.batchId` → `importDecalPacks` → `requestImageImport` → bridge `convertDecalPack` | End-to-end typed chain | Yes | ✓ FLOWING |
| Progress percent / cancel signal / watchdog cancel | progress events, `cancelDecalImport`, watchdog | Rust emit + TS listener + encode milestones | Yes | ✓ FLOWING |
| Manifest `decal_sets` / reopen hydration | `toMceDecalSets` → `buildMceProject`; `project.decal_sets` → `readMceDecalSets` → `loadFromMceDecalSets` | store/manifest JSON | Yes | ✓ FLOWING |
| Reference source URL | `resolveReferenceSourceAssetUrls(ref)` | getById → fallback decalRefs → projectDir join | Yes (IN-01 note) | ✓ FLOWING |
| Stored map/thumbnail paths | `map_path` / `thumb_dest` from raw `pack_folder` | filesystem resolution | Yes (raw spelling; and CR-09 escape when prefix malicious) | ⚠️ FLOWING (WR-17 caveat; CR-09 blocker) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| 65-16 no-opacity conversion | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib converts_pack_without_opacity_row_as_opaque` | 1 passed, 0 failed (291 filtered, 9.00s) | ✓ PASS |
| 65-16 full-pixel displacement normalization | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib height_normalizes_displacement_over_all_pixels_when_opacity_absent` | 1 passed, 0 failed (291 filtered, 8.60s) | ✓ PASS |
| 65-16 present-but-missing opacity fail-closed | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib opacity_row_present_but_file_missing_still_fails_closed` | 1 passed, 0 failed (291 filtered, 0.15s) | ✓ PASS |
| f63e7f79a flat-root variant selection | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib selects_the_flat_root_entry_among_all_tier_and_format_variants` | 1 passed, 0 failed (291 filtered, 12.38s) | ✓ PASS |
| Rust decal converter suite | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib decal_conversion` | 85 passed, 0 failed (207 filtered, 63.87s) | ✓ PASS |
| Command-registry tests | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib commands::decal_conversion::tests` | 22 passed, 0 failed | ✓ PASS |
| Targeted vitest (decalConversion, physicPaintBridge, types/physicPaint, picker, Studio) | `cd app && pnpm exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | 5 files; 830 passed, 1 skipped (831) | ✓ PASS |
| Type check | `cd app && pnpm exec tsc --noEmit` | exit 0 | ✓ PASS |
| Rust check | `cargo check --manifest-path app/src-tauri/Cargo.toml` | exit 0 | ✓ PASS |
| Decision coverage gate | `node .claude/gsd-core/bin/gsd-tools.cjs check decision-coverage-verify .planning/phases/65-... .planning/phases/65-.../65-CONTEXT.md` | exit 0; skipped false, blocking false, 17/17 honored, not_honored [] | ✓ PASS |
| D-03 supersession grep | plan 65-16 verify command (opacity map is optional + G-65-4 + no old strict-six sentence) | exit 0 | ✓ PASS |
| Diff scope since prior verification | `git diff --name-only 437932ee7..HEAD -- . ':!.planning'` | only `app/src-tauri/src/services/decal_conversion.rs` | ✓ PASS |
| Debt-marker scan on modified file | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER" app/src-tauri/src/services/decal_conversion.rs` | none | ✓ PASS |
| Disabled test / stub scan on modified file | `grep -nE "it\.skip\|describe\.skip\|test\.skip\|#\[ignore\]\|unimplemented!\|todo!" app/src-tauri/src/services/decal_conversion.rs` | none | ✓ PASS |
| Fingerprint | `node .claude/gsd-core/bin/gsd-tools.cjs query verification.fingerprint <phaseDir> --files=<32 implementation files>` | exit 0; 64 covered files (32 phase plan/summary + 32 implementation); `v4:sha256:a671a627…` | ✓ PASS |
| Probe discovery | `find scripts -path '*/tests/probe-*.sh' -type f` | none | N/A |

### Probe Execution

None — no migration/tooling probe scripts are declared in the phase plans or present under `scripts/*/tests/probe-*.sh`. N/A.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| PROJ-01 | 65-03, 65-06, 65-09, 65-10, 65-12, 65-13, 65-14, 65-15, 65-16 | Pick/import PNG or JPEG as reference source through existing picker; placed image; alpha honored when RGBA | ✓ SATISFIED | T03.1, T03.2, T03.4, T03.7, T03.8, T04.2, T06.1, T06.2 verified; routing never through converter; R-SC1 auto-select verified; WR-16 warning noted |
| PROJ-02 | 65-01..65-16 | Quixel decal pack converted on import into PBR set (Diffuse, Specular, Gloss, Opacity/alpha, AO, Normal + Height), colorSpace per map, OpenGL green-up, deterministic/pure/re-runnable, library refs by path, never copied into .mce | ✗ BLOCKED (functional contract verified; blocker CR-09 open) | R-SC2, R-SC3 and T01/T02/T05/T06/T07 verified (85 decal_conversion tests pass; G-65-4/65-16 all 5 truths verified); however the 65-01 D-10 pack-folder confinement must-have is FAILED by CR-09 (untrusted `id`/`resolution` can write outputs outside the pack folder), so PROJ-02 cannot pass verification until CR-09 is fixed; WR-15/WR-17 warnings noted |
| PROJ-11 | 65-01, 65-04, 65-05, 65-06, 65-07, 65-08, 65-11, 65-15 | Source stays library reference by absolute path; image bytes never in script; missing asset shows existing missing state | ✓ SATISFIED | R-SC4, T04.*, T06.5, T06.6 verified; manifest carries absolute paths only |

**Orphaned requirements:** None. REQUIREMENTS.md maps only PROJ-01, PROJ-02, PROJ-11 to Phase 65; all three are claimed by PLAN `requirements:` frontmatter across 65-01..65-16 (65-16 declares PROJ-01, PROJ-02).

### Decision Coverage

Gate result: `skipped: false, blocking: false, total: 17, honored: 17, not_honored: []`.
Handler message: "All trackable CONTEXT.md decisions are honored by shipped artifacts."

Note: D-03 was superseded in `65-CONTEXT.md` by G-65-4 and the gate still reports 17/17 honored (the superseded decision text matches the implemented optional-opacity contract). The gate checks decision coverage, not behavioral correctness; the CR-09 blocker is a must-have prohibition failure, not a decision-coverage miss.

### Test Quality Audit

| Dimension | Result |
| --------- | ------ |
| Active tests | Rust `decal_conversion` filter 85 passed (22 command-registry tests; includes 65-16's 3 new tests and f63e7f79a's variant test); targeted vitest 5 files 830 passed, 1 skipped |
| Skipped / todo added by phase | None added; pre-existing `it.skip` (1) at `physicPaintBridge.test.ts:4191` unrelated |
| Circular tests | None found; tests exercise Rust service functions, bridge ports, stores and picker controllers |
| Assertion level | Behavioral / value assertions (byte equality, per-pixel alpha 255 assertions, sips dimensions, event payloads, selection state, error names, timer scheduling, id scoping) |
| Flaky | None observed in the targeted runs |
| Provenance | VALID for phase tests; one deviation ledger entry (WINDOWS.md #138) for the uniform-map sips payload floor; 65-16 TDD RED record `.gsd/tdd-evidence/65-16/task1-red.json` classified `RED_EVIDENCE_OK` (`target_test_failed`) — adapted JUnit from real cargo output because no cargo adapter exists |
| Coverage gap | No test exercises an unsafe/escaping output prefix (CR-09) — the missing adversarial test is part of the fix scope; no test for case-sensitive-volume folder collisions (WR-15), close-during-post-import awaits (WR-16), canonical map/thumbnail paths (WR-17), or Windows root-/drive-relative URIs (WR-20) |
| Verdict | PASS (with gaps; the suite is green on implemented behavior but does not cover the CR-09 escape vector) |

### Must-Not Prohibitions

| Plan | Prohibition | Status | Evidence |
| ---- | ----------- | ------ | -------- |
| 65-01 | Never write converted maps/thumb into project folder or copy decal media into .mce; files live in the pack folder (D-10) | ✗ FAILED | CR-09: `output_prefix` fallback uses unvalidated `id`/`resolution`; `pack_folder.join(prefix...)` can escape via absolute or `..` id (rustc probe confirmed); stage/finalize writes outside pack folder (`:1281-1424`, `:528-571`, `:600-670`) |
| 65-01 | Never bake colour-space transform or rescale source in converted Diffuse/thumbnail | ✓ VERIFIED | Diffuse at source resolution RGB verbatim; thumbnail 256 max side preview per D-14 |
| 65-01 | Never route PNG/JPEG through decal converter | ✓ VERIFIED | importDecals rejects non-.json; converter is JSON pack-only |
| 65-01 | Never accept pack with missing required role, unreadable map, dot-dot uri | ✓ VERIFIED | parse_pack / validate_uri; tests (note: WR-20 Windows root-/drive-relative URIs latent, macOS-only app) |
| 65-01 | No new npm/pip/cargo dependency | ✓ VERIFIED | No manifest changes in phase diff |
| 65-02 | Never leave a partial output, a moved original or a manifest record after a cancel or failure | ✓ VERIFIED | WR-14 closed by 3758add80; WR-18 closed by 437932ee7; regression test and cancel boundary tests pass; WR-15/WR-17 caveats |
| 65-02 | Never silently substitute missing map / default required role | ✓ VERIFIED | parse_pack named errors; no defaults (opacity optionality is an explicit supersession of D-03 via G-65-4, not a silent substitution) |
| 65-02 | Never make conversion lossy, order-dependent, or depend on JSON row order | ✓ VERIFIED | Lossless WebP profile; byte-identical tests; fixed per-role output names; deterministic candidate selection |
| 65-02 | Never delete or modify originals beyond moving into original_quixel_files | ✓ VERIFIED | Duplicate basenames rejected at preflight, move_file refuses existing dst, rollback restores without deleting |
| 65-02 | Never skip conversion when any of the seven files missing | ✓ VERIFIED | `reconverts_when_any_of_the_seven_outputs_is_missing` |
| 65-02 | No new dependency | ✓ VERIFIED | manifests unchanged |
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
| 65-13 | Never let a rejected emitTo reject the request handler or skip window fallback | ✓ VERIFIED | Result emitter try/catch; fallback dispatches |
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
| 65-16 | Never make basecolor, specular, gloss, ao or normal optional, and never drop the bump-or-displacement requirement | ✓ VERIFIED | `require_role` for the five PBR maps (`:231-236`) and `bump.is_none() && displacement.is_none()` error (`:239-241`); only `opacity` uses bare `take("opacity")` (`:234`) |
| 65-16 | Never silently ignore an opacity row that is present but missing, unreadable or dimension-mismatched — it still fails closed before any write | ✓ VERIFIED | `resolve_map_path("opacity", ...)` on `Some` (`:1180-1183`), decode + dimension check on `Some` (`:1242-1255`); tests `opacity_row_present_but_file_missing_still_fails_closed`, `rejects_opacity_dimension_mismatch_and_writes_nothing` pass |
| 65-16 | Never fabricate an opacity map file or add a phantom opacity source to the originals move; only referenced maps move | ✓ VERIFIED | Opacity source pushed only when `Some` (`:1216-1218`); `converts_pack_without_opacity_row_as_opaque` asserts originals hold the JSON + referenced maps with no opacity entry; no fabricated file |
| 65-16 | Never change MceDecalSet, the decal_sets manifest key or any TS consumer — the opaque fallback is alpha 255 in the existing six WebP maps | ✓ VERIFIED | 65-16 commits (7e177a333, c1fec188f, fce7b032e) touch only `services/decal_conversion.rs` (+ one line of `65-CONTEXT.md`); `models/project.rs` and all TS consumers unchanged; `git diff 437932ee7..HEAD -- . ':!.planning'` is only that one file |
| 65-16 | Never add a new npm, pip or cargo dependency | ✓ VERIFIED | `Cargo.toml`/`package.json` untouched in 65-16 commits (`git show --stat`) |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `services/decal_conversion.rs` | 171-174, 308-322; dests 1281-1283, 1309, 1346, 1386-1391, 1424; writes 528-571, 600-670 | **CR-09** (critical, review open): `output_prefix` fallback builds output paths from unvalidated `pack.id`/`resolution`, escaping the pack folder | 🛑 BLOCKER | Arbitrary-file-write outside the pack folder; overwrites pre-existing matching files; violates 65-01 D-10 prohibition; fails the D10-CONFINE truth |
| `services/decal_conversion.rs` | 141-159; impact 324-361, 756-784 | WR-20 (new warning): `validate_uri` accepts Windows root-/drive-relative URIs; on Windows `join` escapes and originals could move user files | ⚠️ Warning | Latent on macOS-only app; path escape/data loss on a Windows build |
| `services/decal_conversion.rs` | 1037-1039, 1114-1118 | WR-21 (new warning): impossible-state guard in `build_height_rgba` (`(None, None)` arm and early error unreachable from production callers) | ⚠️ Warning | Dead defensive branch duplicating `parse_pack:239-241` |
| `services/decal_conversion.rs` + `lib/physicPaintBridge.ts` | 368-380; 3004-3030 | WR-15: platform-based case folding collapses distinct folders on case-sensitive volumes | ⚠️ Warning | False exclusivity refusal or wrong existing-set match on case-sensitive volumes |
| `BackgroundAssetPickerView.tsx` | 331-355 | WR-16: picker abort guard does not cover post-import/refresh awaits | ⚠️ Warning | Stale state write after close during image-only / non-reference imports |
| `services/decal_conversion.rs` | 1386-1391, 1424 | WR-17: `folder_path` normalized but persisted map and thumbnail paths keep the raw `pack_folder` | ⚠️ Warning | Identity/path inconsistency for dot-segment/symlink JSON paths |
| `services/decal_conversion.rs` | ~642-656, 693-705 | IN-04 (existing): leftover hidden `.bak` files from re-conversion are left behind (stderr log only) | ℹ️ Info | Stray backup files in pack folder |
| `services/decal_conversion.rs` | `#[allow(dead_code)]` on `complete_after_finalize_with` | IN-06 stale attribute | ℹ️ Info | Misleading attribute |
| `services/decal_conversion.rs` | 705-747 | IN-07 case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps | ℹ️ Info | False preflight error on Linux; NFD collision caught later |
| `services/decal_conversion.rs` | 748-754 | IN-08 `restore_moved_originals` silently swallows restore failures | ℹ️ Info | Left-behind originals unreported |
| `services/decal_conversion.rs` | original_quixel_files dir on mid-move cancel | IN-09 empty `original_quixel_files` directory left behind on a mid-move cancel | ℹ️ Info | Empty folder left on cancel |
| `commands/decal_conversion.rs` | 137-145, 250-259 | WR-19: impossible orphan-batch branch in `clear_pending_cancels` and stale doc comment | ⚠️ Warning | Dead legacy seam with misleading doc (same machinery as IN-11) |
| `commands/decal_conversion.rs` | 212-221 | IN-13: stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records | ℹ️ Info | Misleading doc comment only |
| `commands/decal_conversion.rs` | 187-196 | IN-10: panic inside conversion leaks active path/folder entries in the global registry | ℹ️ Info | Later conversions refused until restart after an unwind |
| `lib/decalConversion.ts` + `commands/decal_conversion.rs` + `lib.rs` | 99-104; 137-145, 250-259; 966 | IN-11: dead `clear_decal_conversion_cancels` machinery and stale doc comment | ℹ️ Info | Dead seam and misleading doc comment |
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
| `services/decal_conversion.rs` tests | tests | Coverage gap: no test exercises unsafe output prefix / escaping id (CR-09), WR-15, WR-16, WR-17 or WR-20 | ⚠️ Warning | Remaining edge cases uncaught by tests |

Debt markers: zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in `app/src-tauri/src/services/decal_conversion.rs`; no stub implementations (`unimplemented!`, `todo!`, `#[ignore]`). No dependency manifest changes. Prior findings CR-01..CR-08, WR-06..WR-14 and IN-05 are fixed in code and tests. The current review `65-REVIEW.md` (reviewed 2026-12-16T10:34:36Z at HEAD `530ebfee4`) confirms the 65-16 optional-opacity change and f63e7f79a flat-root selection are implemented correctly, and raises the **CR-09 critical** plus WR-20/WR-21 (new warnings), re-reporting WR-15/WR-17/IN-04/IN-06/IN-07/IN-08/IN-09 with current line numbers. `65-REVIEW-DISPOSITION.md` records all 43 rows `open` (7 unparsed), including CR-09 `open`.

### Human Verification Required

Status is `gaps_found` (Step 9 rule 1), so the frontmatter `human_verification` list is omitted; the live UAT state is recorded here and in `65-UAT.md`.

- `65-UAT.md` (run 2026-12-15/16): 7 tests — 6 passed, 1 issue (G-65-4, test 4). The issue was the no-opacity decal pack failure (`decal pack: missing required map role opacity`); 65-16 fixes it in code and the Rust tests pass, but the live re-UAT of the real 8K no-alpha pack (`xiembdz.json`) is still pending — convert a real high-resolution pack with no opacity map in the app, confirm the Diffuse tile appears/auto-selects, the picker shows the progressbar milestones (15/18/90/95/98), no 60 s watchdog timeout, and Confirm sets the reference source.
- The prior report's 7 human verification items were superseded by the UAT run above (6 passed). The remaining known pending edge cases from the human list (WR-15 case-differing folders on a case-sensitive APFS volume, WR-17 canonical map/thumbnail paths, WR-16 close-during-post-import awaits) are unchanged.

### Gaps Summary

The UAT gap **G-65-4** is closed in code by plan 65-16: a Quixel pack JSON with no opacity map row now parses and converts end-to-end as opaque — `ValidatedPack.opacity` is `Option<ValidatedRow>` (`take("opacity")`, `services/decal_conversion.rs:234`) while basecolor/specular/gloss/ao/normal stay strict `require_role` (`:231-236`) and bump-or-displacement stays required (`:239-241`); opacity path resolution, originals source, decode and dimension check run only when `Some` (`:1180-1183`, `:1216-1218`, `:1242-1255`); every alpha site writes constant 255 when `None` (Diffuse loop `:1260-1272`, `build_map_rgba` `:998-1011`, `build_height_rgba` `:1096-1099`) and displacement normalization iterates all pixels (`:1055-1105`); a present-but-missing or dimension-mismatched opacity row still fails closed before any write; D-03 is superseded in `65-CONTEXT.md`. All 5 plan 65-16 truths verified with fresh tests (`converts_pack_without_opacity_row_as_opaque`, `height_normalizes_displacement_over_all_pixels_when_opacity_absent`, `opacity_row_present_but_file_missing_still_fails_closed`; full `decal_conversion` filter 85 passed). The `f63e7f79a` flat-root variant selection (real 80-row packs) is also verified.

However, **one blocker blocks goal achievement**: **CR-09** (critical, `65-REVIEW.md` at HEAD, open in `65-REVIEW-DISPOSITION.md`). When the basecolor URI stem strips to empty (e.g. a row `"uri": "_basecolor.png"` passes `validate_uri`), `output_prefix` (`:308-322`) falls back to the unvalidated `pack.id`/`resolution` strings; `pack_folder.join(prefix...)` at `:1281`, `:1309`, `:1346`, `:1386-1391`, `:1424` escapes the pack folder for an absolute or `..`-containing id (confirmed by a local rustc `Path::join` probe), and `stage_output`/`finalize_staged` (`:528-571`, `:600-670`) then create/modify files outside the pack folder (and can overwrite pre-existing matching files). This fails the 65-01 D-10 prohibition ("files live in the pack folder") and the derived D10-CONFINE truth and contradicts the 65-SECURITY T-65-01 assurance. The convergence evidence gate (#3304) makes it in-contract: `services/decal_conversion.rs` was git-modified since the previous `verified:` timestamp (`f63e7f79a`, `7e177a333`, `c1fec188f`) and the finding has deterministic evidence.

Fix scope: validate the output prefix as one safe path component (reject empty, `.`/`..`, `/ \ \0 :`, leading `.`) for the stripped stem, `id` and `resolution`; make `output_prefix` return `Result<String, String>` and propagate with `?` before any staging write; assert `dest.parent() == Some(pack_folder)` for every staged and persisted output path; add a regression test (`_basecolor.png` + absolute/`..` id → named error, zero files written, originals unmoved).

Non-blocking findings remain open: CR-09 aside, WR-20 (Windows root-/drive-relative URIs — latent), WR-21 (impossible-state guard), WR-15, WR-16, WR-17, WR-19, IN-01..IN-04, IN-06..IN-13, and the earlier WR-01..WR-05 and UI-review warnings. Requirements PROJ-01 and PROJ-11 are satisfied; PROJ-02's functional contract is verified but is blocked by CR-09. Decision coverage is 17/17. Fresh evidence this round: Rust decal filter 85 passed / 0 failed; 22 command-registry tests passed; targeted vitest 830 passed, 1 skipped; `tsc --noEmit` exit 0; `cargo check` exit 0; debt-marker and disabled-test scans empty; fingerprint recomputed over 64 covered files (`v4:sha256:a671a627…`).

---

_Verified: 2026-12-16T10:43:41Z_
_Verifier: Claude (gsd-verifier)_
