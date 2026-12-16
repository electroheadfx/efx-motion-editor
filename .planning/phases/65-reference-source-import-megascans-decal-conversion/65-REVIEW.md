---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-16T14:07:04Z
depth: deep
files_reviewed: 5
files_reviewed_list:
  - app/src-tauri/Cargo.toml
  - app/src-tauri/src/commands/decal_conversion.rs
  - app/src-tauri/src/services/decal_conversion.rs
  - app/src-tauri/tauri.conf.json
  - app/src/lib/decalConversion.ts
findings:
  critical: 1
  warning: 7
  info: 8
  total: 16
  necessity: 2
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-16T14:07:04Z
**Depth:** deep
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Deep adversarial re-review of the five phase source files since `diff_base c75bdc729`: `app/src-tauri/src/services/decal_conversion.rs` (4255 lines), `app/src-tauri/src/commands/decal_conversion.rs` (800 lines), `app/src/lib/decalConversion.ts` (129 lines), `app/src-tauri/Cargo.toml` (68 lines), and `app/src-tauri/tauri.conf.json` (47 lines) at branch HEAD `2d559fe3e`.

**New blocker CR-11**: commit `516632c61` ("encode converted decal maps as lossy WebP q80") switched `encode_webp` to `lossless = 0` while keeping `config.alpha_compression = 0` — in libwebp, alpha_compression is a boolean where 0 means `ALPHA_NO_COMPRESSION` (raw uncompressed alpha). The setting was inert in the earlier lossless profile (and was copied from the lossless `frame_codec.rs` profiles, where libwebp ignores it), but in lossy mode it stores every non-opaque alpha plane verbatim: ~96 MiB of raw alpha per 4K pack, ~384 MiB per 8K pack for packs with an opacity map. The pinning test (`encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact`, lines 4002-4040) asserts the wrong expected profile (`alpha_compression = 0`, line 4019) and only checks byte-exact alpha, so the regression passes CI.

New secondary findings: WR-22 (poisoned registry mutex silently turns cancel/finish/clear into no-ops that still return `Ok(())`), WR-23 (`begin_conversion` reports a batch-membership miss as "cancelled", so a duplicate JSON path in one selection aborts the rest of the selection), WR-24 (necessity: `clear_decal_conversion_cancels` / `clear_pending_cancels` / `clearDecalConversionCancels` are dead production surface superseded by `finish_batch`), IN-14 (progress subscription silently swallows listen failures), IN-15 (`select_candidate` and `resolve_map_path` disagree on flat-root vs uri-path preference and the direct uri path skips the contentLength check).

The prior round's still-open findings are re-verified against current line numbers and re-reported: WR-15, WR-17, WR-20, WR-21, IN-04, IN-06, IN-07, IN-08, IN-09, plus IN-10. Prior CR-09/CR-10 remain fixed and are not re-reported.

Verified clean (no finding): cross-file contract between the TS helpers and the Rust commands — all seven command names registered in `app/src-tauri/src/lib.rs:964-970` match the TS invokes, camelCase argument mapping (`jsonPath`/`batchId`), `MceDecalSet` serde shape matching `app/src/types/project.ts`, the progress payload (`DecalConversionProgress` camelCase struct vs `isDecalConversionProgress` total guard), cancel-registry state machine and its unit tests, staging/backup/rollback/commit sequencing, height formula and dimension validation, output-prefix confinement and the canonicalized SRC-DEST-DISTINCT collision guard, and the `subscribeDecalConversionProgress` disposer race. `tauri.conf.json:35` `"backgroundThrottling": "disabled"` is a valid `BackgroundThrottlingPolicy` for the tauri 2.11.5 `WindowConfig` (`deny_unknown_fields`, camelCase). The `[profile.dev.package.*]` entries in `Cargo.toml:51-58` name packages that exist in `Cargo.lock` (`libwebp-sys 0.9.6`, `zune-jpeg 0.5.12`/`0.4.21`, `image 0.25.9`). The CSP and `assetProtocol.scope` entries in `tauri.conf.json:39-43` are pre-existing (unchanged by the phase diff) and not re-litigated. No `<structural_findings>` payload or `<external_reviewer_evidence>` was provided; the necessity rubric was read.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied. Findings marked "(existing)" were reported by an earlier review round and remain present; their IDs are kept for lineage and their line numbers are updated to current HEAD.

## Critical Issues

### CR-11: Lossy q80 profile sets `alpha_compression = 0`, storing every non-opaque alpha plane raw (uncompressed)

**File:** `app/src-tauri/src/services/decal_conversion.rs:492-493` (also test `:4002-4040`)
**Issue:** `encode_webp` now encodes lossy (`config.lossless = 0`, line 489) and sets `config.alpha_compression = 0` (line 493) under a comment claiming "Best quality (losslessly coded) alpha plane". In libwebp, `alpha_compression` is not a level — it is compressed-or-not: `0` selects `ALPHA_NO_COMPRESSION` (the alpha plane is stored raw, no filter, no compression) and `1` selects losslessly compressed alpha with `alpha_quality` (default preset: `alpha_compression = 1`, `alpha_quality = 100`). In lossy mode libwebp honors this field: `alpha_enc.c` sets `ALPHA_NO_COMPRESSION` and writes `output = alpha_src; output_size = data_size` (`width * height` raw bytes). The field only enters the stream when `WebPPictureHasTransparency` is true (some alpha < 255). This setting was inert while the profile was lossless (`lossless = 1` encodes alpha inside VP8L; the value was copied from the lossless profiles in `frame_codec.rs:61,195`), but commit `516632c61` switched the profile to lossy and activated it. Every output derives its alpha from the opacity luma (`build_diffuse_rgba` 1016-1035, `build_map_rgba` 1040-1064, `build_height_rgba` 1147-1150, thumbnail downscaled from diffuse), so any pack with a real cutout opacity map — the common case — writes a raw alpha plane in all seven outputs: six full-resolution maps at 4096x4096 add ~96 MiB of uncompressed alpha per pack (6 x 16 MiB) and at 8192x8192 ~384 MiB (6 x 64 MiB), plus the <=256px thumbnail. That defeats the lossy size goal, regresses size versus the previous lossless outputs for translucent packs, and risks disk exhaustion / slow reads; opaque-only packs are unaffected (no ALPH chunk is written). Nothing catches it: `encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact` builds its expected config with `expected_config.alpha_compression = 0` (line 4019) and only asserts byte-exact alpha (which raw alpha trivially satisfies); its message at line 4037 ("WebP codes the alpha plane losslessly") describes compression that is not happening. No test asserts an encoded-size bound.
**Fix:** Set `alpha_compression = 1` (and pin `alpha_quality = 100` so alpha stays byte-exact), update the test's expected profile and message, and add a size-regression assertion so a raw-alpha regression cannot pass:
```rust
    // Losslessly coded alpha plane for lossy WebP (0 = ALPHA_NO_COMPRESSION = raw).
    config.alpha_compression = 1;
    config.alpha_quality = 100;
    config.quality = LOSSY_WEBP_QUALITY;
```
```rust
        expected_config.alpha_compression = 1;
        expected_config.alpha_quality = 100;
        ...
        assert!(
            bytes.len() < rgba.len() / 2,
            "lossy q80 output must actually compress the alpha plane"
        );
```

## Warnings

### WR-15 (existing): Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes

**File:** `app/src-tauri/src/services/decal_conversion.rs:449-458` (test `:4189-4204`)
**Issue:** `folder_identity_key` unconditionally applies `.to_lowercase()` on macOS and Windows (453-457). On case-sensitive APFS (user-formatted volumes such as an external drive) `/Volumes/T7/Packs/Foo` and `/Volumes/T7/Packs/foo` are distinct folders but produce one key: `begin_conversion` in `commands/decal_conversion.rs:73-78` refuses the second as "conversion already running in ...", and the D-04 existing-set lookup (`services/decal_conversion.rs:1221-1224`) uses the same folded key, so a re-pick from the case-distinct sibling folder can be treated as the same set. `to_lowercase` is also full Unicode lowercasing, so distinct names can fold to one key beyond simple ASCII case. The test `folder_identity_key_folds_case_only_on_macos_and_windows` (4189-4204) encodes the platform-wide assumption.
**Fix:** Do not fold by platform; either compare canonicalized paths exactly, or fold only when a runtime probe of the specific folder shows the volume is case-insensitive. At minimum restrict folding to ASCII and only when the directory exists and resolves case-insensitively.

### WR-17 (existing): `folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`

**File:** `app/src-tauri/src/services/decal_conversion.rs:1302-1318, 1474-1507`
**Issue:** `MceDecalSet.folder_path` uses `normalize_pack_folder(&pack_folder)` (1478-1480), while each `maps.*.path` is built from destinations derived from the raw `pack_folder` (`output_file` closure 1302-1311, dests 1312-1318, `map_path` 1474, entries 1482-1506) and `thumbnail_path` is the raw `thumb_dest` (1507). A JSON picked via `/pack/./sub/../x.json` persists `/pack/./sub/../x_4K_Diffuse.webp` map/thumbnail paths next to the normalized `folder_path: /pack`; the persisted manifest then carries non-canonical paths that disagree with `folder_path` and with the Rust/TS folder identity matching (`folder_identity_key` / `decalFolderMatchKey`).
**Fix:** Compute `let persisted_folder = normalize_pack_folder(&pack_folder);` once and build the destinations (or at least the persisted `map_path`/`thumbnail_path` values) from `persisted_folder`, keeping `folder_path: persisted_folder.to_string_lossy().into_owned()`.

### WR-20 (existing): `validate_uri` accepts Windows root-relative and drive-relative URIs, escaping the pack folder on Windows

**File:** `app/src-tauri/src/services/decal_conversion.rs:149-167` (impact `:356-380`, `:784-808`)
**Issue:** `validate_uri` rejects only `path.is_absolute() || uri.starts_with('/')` (151) and `Component::ParentDir` (154-158). On Windows, `Path::is_absolute()` is false for a root-without-prefix path (`\evil.png`) and for a prefix-without-root path (`C:evil.png`); neither starts with `/`, neither has a `ParentDir` component, and both pass validation. `PathBuf::join` replaces the base for a rooted or prefixed path (`json_parent.join("\\evil.png")` -> `C:\evil.png`), so `resolve_map_path` (356, 362) can open a file outside the pack folder, and `preflight_originals_move` (784-808) / `move_file` (757-778) will then move that file into `original_quixel_files` (removing the user's original from its location). The final-segment check (160-165) also uses `uri.rsplit('/')`, missing backslash-separated Windows paths. The project currently targets macOS, so this is latent, but the module already carries Windows-only branches (`folder_identity_key` 453), and on a Windows build this is a path-escape/data-loss vulnerability.
**Fix:** Reject every component that can escape the base, and derive the final segment from path components:
```rust
if path.components().any(|component| {
    matches!(
        component,
        Component::Prefix(_) | Component::RootDir | Component::ParentDir
    )
}) {
    return Err(format!("decal pack: map {role} has an escaping uri: {uri}"));
}
let final_segment = path
    .components()
    .next_back()
    .and_then(|component| match component {
        Component::Normal(part) => part.to_str(),
        _ => None,
    })
    .unwrap_or("");
if final_segment.is_empty() || final_segment == "." || final_segment == ".." {
    return Err(format!(
        "decal pack: map {role} has an invalid uri final segment: {uri}"
    ));
}
```
(The existing `uri.starts_with('/')` check becomes redundant once `RootDir` is rejected.)

### WR-21 (existing): Impossible-state guard — `build_height_rgba`'s "missing bump or displacement" return and `(None, None)` arm are unreachable from any caller

**File:** `app/src-tauri/src/services/decal_conversion.rs:1089-1091, 1166-1170`
**Category:** necessity
**Issue:** `build_height_rgba` is private and its only production caller is `convert_pack_with_cancel` at 1421-1427, which passes `bump_luma` / `displacement_luma` decoded from `bump_path` / `displacement_path`. Those paths are `Some` only when the corresponding `ValidatedPack` row is `Some`, and `parse_pack` rejects a pack where both roles are absent at 247-249 (and any decode error propagates with `?` before `build_height_rgba` is called). All six test calls (2658, 2724, 2805, 2880, 3973) pass at least one `Some`. Therefore `bump.is_none() && displacement.is_none()` can never be true, so the early return at 1089-1091 is dead, and `signed_displacement` is `None` only when `displacement` is `None` (its normalization closure at 1093-1142 is `Some` whenever `displacement` is `Some`), making the `(None, None)` arm at 1166-1170 unreachable as well. Both duplicate the authoritative validation at `parse_pack:247-249`. This is provable from the repo, hence Warning per the necessity rubric.
**Fix:** Remove the duplicate validation at 1089-1091 and the `(None, None)` error arm; rely on the `parse_pack` invariant and mark the impossible arm, or make it unrepresentable:
```rust
let signed_height = match (signed_bump, signed_displacement) {
    (Some(bump_value), Some(displacement_value)) => {
        (HEIGHT_MIX_WEIGHT * bump_value + HEIGHT_MIX_WEIGHT * displacement_value).clamp(-1.0, 1.0)
    }
    (Some(bump_value), None) => bump_value,
    (None, Some(displacement_value)) => displacement_value,
    (None, None) => unreachable!("parse_pack guarantees bump or displacement"),
};
```
Alternatively pass a non-empty enum (e.g. `enum HeightSource { Bump(GrayImage), Displacement(GrayImage), Both(GrayImage, GrayImage) }`) so the state cannot be constructed.

### WR-22: Cancel/finish/clear commands silently skip their work on a poisoned registry mutex and still return `Ok(())`

**File:** `app/src-tauri/src/commands/decal_conversion.rs:216-220, 227-231, 237-241, 254-258`
**Issue:** `cancel_decal_conversion`, `cancel_decal_conversion_in_batch`, `finish_decal_conversion_batch`, and `clear_decal_conversion_cancels` wrap the lock in `if let Ok(mut registry) = cancel_registry().lock() { ... }` and then return `Ok(())` unconditionally. If the mutex is poisoned, the body is skipped and the command reports success anyway, while `convert_decal_pack` (167-169) and `register_decal_conversion_batch` (206-208) map the same poison to `Err("decal conversion: cancel registry lock poisoned")`. Consequence: after any panic while holding the registry lock, a user Cancel is acknowledged but never recorded — the in-flight conversion keeps running, writing outputs and moving originals into `original_quixel_files` after the picker has already treated the cancellation as handled — and `finish_decal_conversion_batch` likewise leaves the batch registration/pending state in place. The mismatch is provable by inspection and the four commands disagree with the other two commands in the same module.
**Fix:** Treat poison like `register_decal_conversion_batch`, or recover the state deterministically (the registry only holds maps/atomics that stay valid after unwind):
```rust
#[tauri::command(async)]
pub fn cancel_decal_conversion(json_path: String) -> Result<(), String> {
    let mut registry = cancel_registry()
        .lock()
        .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
    request_cancel(&mut registry, &json_path, None);
    Ok(())
}
```
(or `.unwrap_or_else(|poisoned| poisoned.into_inner())` if these commands must stay infallible).

### WR-23: `begin_conversion` reports a batch-membership miss as "cancelled", aborting the rest of the selection on a duplicate path

**File:** `app/src-tauri/src/commands/decal_conversion.rs:45-52, 79-83, 170-174`
**Issue:** With `batch_id = Some(id)`, `begin_conversion` returns `Ok(None)` both when a pending cancel was recorded and when `json_path` is not in `registry.batches[id]` (45-52), and `convert_decal_pack` maps every `Ok(None)` to `Err(CANCELLED_ERROR)` (170-174). `begin_conversion` removes the path from the batch set as soon as a conversion starts (79-83). Nothing between the picker and the conversion deduplicates the selection: `BackgroundAssetPickerView.tsx:270` does `paths.filter(...)` verbatim, `isPhysicPaintImageImportRequest` (`app/src/types/physicPaint.ts:3086-3103`) accepts duplicate strings, `register_batch` (30-37) collapses duplicates into a `HashSet`, and the bridge `importDecals` loop (`physicPaintBridge.ts:2970-2990`) does `if (outcome.error === DECAL_CONVERSION_CANCELLED_ERROR) break;` (line 2986). If the selection contains the same JSON path twice — or if a path is retried in the same batch after a previous begin already consumed it — the second conversion hits `!registered` and is reported as cancelled: the loop breaks, every pack after it is silently skipped, and the import still reports success for the earlier packs with no error entry. The same conflation also mislabels an unknown/stale batch id as a user cancellation.
**Fix:** Reserve `Ok(None)` for an actual pending cancel and make a membership miss a named error (or a distinct result), and deduplicate paths before registering/looping:
```rust
if !registered {
    return Err(format!(
        "decal pack: {json_path} is not registered in conversion batch {id}"
    ));
}
```
In `importDecals`, dedupe `paths` (`const unique = [...new Set(paths)]`) before iterating so a repeated selection cannot abort the rest of the batch.

### WR-24: Already-defended-elsewhere — `clear_decal_conversion_cancels` command, `clear_pending_cancels` helper and TS export have no production callers and duplicate `finish_batch`

**File:** `app/src-tauri/src/commands/decal_conversion.rs:137-145, 253-259` (also `app/src/lib/decalConversion.ts:100-104`)
**Category:** necessity
**Issue:** Repo-wide grep finds no production caller of `clear_decal_conversion_cancels` or `clearDecalConversionCancels` — only the definitions, the registration in `app/src-tauri/src/lib.rs:966`, and tests (`commands/decal_conversion.rs:721, 774`; `app/src/lib/decalConversion.test.ts:218-235`); the production ports import only `cancelDecalConversion`, `cancelDecalConversionInBatch`, `finishDecalConversionBatch`, `registerDecalConversionBatch`, `subscribeDecalConversionProgress` (`PhysicsPaintStudio.tsx:238`, `12303-12333`; `physicPaintBridge.ts:16`). The cleanup this surface promises is already owned by `finish_batch` (129-135): when a batch ends it removes the registration and every pending-cancel owner for that batch id. Pending owners can only be inserted for a live batch id (`request_cancel` 112-124 checks `registry.batches.get(&id)` first), and `finish_batch` removes them, so the "orphan owner" pruning in `clear_pending_cancels` (138-144) is unreachable too (the same impossibility earlier recorded as WR-19). The helper's doc comment also claims it clears batch registration, which it never does (only `pending`). This is dead API surface kept alive solely by its command registration and its tests; provable from the repository, hence Warning per the necessity rubric.
**Fix:** Remove `clear_decal_conversion_cancels` (and its `lib.rs:966` registration), `clear_pending_cancels` and its two tests, and the TS export `clearDecalConversionCancels` plus its test block; `finish_decal_conversion_batch` is the single batch-release path. (Scope decision for a human; the `Category: necessity` marker keeps the default fixer scope away from tests.)

## Info

### IN-04 (existing): Leftover hidden `.bak` files from re-conversion are silently left behind (stderr log only)

**File:** `app/src-tauri/src/services/decal_conversion.rs:721-733, 931-937`
**Issue:** `commit_staged` retries a failed backup removal once and returns the remaining leftovers; `complete_after_finalize_with` prints them with `eprintln!` (931-937) and still reports success / progress 100. Hidden `.{name}.{uuid}.bak` files remain in the user's pack folder with no surfaced notice and are never cleaned up later.
**Fix:** Surface the leftovers in the conversion outcome/log the caller can inspect, or retry removal on the next conversion of the same folder (or delete stale `.{prefix}_*.bak` siblings during preflight).

### IN-06 (existing): Stale `#[allow(dead_code)]` on `complete_after_finalize_with`

**File:** `app/src-tauri/src/services/decal_conversion.rs:896-897`
**Issue:** `complete_after_finalize_with` is called by production `complete_after_finalize` at 884-891 (invoked at 1455), so it is live code; the attribute suppresses dead-code diagnostics for the function and its `on_moved` seam even though they are used. (`move_originals` at line 816 and `convert_pack` at line 1180 are genuinely test-only wrappers, so their `#[allow(dead_code)]` is accurate.)
**Fix:** Remove `#[allow(dead_code)]` from line 896.

### IN-07 (existing): Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps

**File:** `app/src-tauri/src/services/decal_conversion.rs:805-808`
**Issue:** `let key = name.to_lowercase();` (line 805) treats `A.png` and `a.png` as a duplicate pair on every platform, rejecting a valid pack whose originals contain case-distinct basenames on case-sensitive APFS/Linux. Conversely, Unicode normalization differences between names that the filesystem treats as the same (e.g. precomposed vs decomposed on macOS) are not detected by `to_lowercase` alone, so collisions can still slip through there (caught later by `move_file`'s exists refusal, not by preflight).
**Fix:** Compare destination names using the filesystem's own semantics: exact comparison on case-sensitive volumes, case-fold only when the destination volume is verified case-insensitive at runtime, and apply Unicode NFC normalization before comparing.

### IN-08 (existing): `restore_moved_originals` silently swallows restore failures

**File:** `app/src-tauri/src/services/decal_conversion.rs:827-831`
**Issue:** `let _ = move_file(to, from);` (line 829) discards every restore error. If a restore fails after a mid-move cancel or a later move error, the user's originals stay trapped in `original_quixel_files` while the conversion only reports `CANCELLED_ERROR` or the triggering move error, with no indication that originals were left moved.
**Fix:** Have `restore_moved_originals` collect failures and return them (e.g. `Result<(), String>`), and append the restore error detail to the cancel/failure message returned to the caller; or at minimum log the failed paths with `eprintln!` before returning.

### IN-09 (existing): Empty `original_quixel_files` directory is left behind on a mid-move cancel or move failure

**File:** `app/src-tauri/src/services/decal_conversion.rs:911-929`
**Issue:** `fs::create_dir_all(originals_dir)` runs at line 911 before `move_originals_with`; if a move fails (918-923) or a cancel arrives during/after the moves (926-929), `restore_moved_originals` restores the already-moved files but the newly created (possibly empty) `original_quixel_files` directory stays behind, contradicting the "zero new files" fail-closed contract in the module docs and the `original_quixel_files` absence assertions used by the failure tests.
**Fix:** Track whether this run created `originals_dir`, and after a failed/cancelled move attempt remove it when empty (`let _ = fs::remove_dir(originals_dir);`), leaving a pre-existing directory untouched.

### IN-10 (existing): A panic inside conversion leaks the active path and folder entries in the global registry

**File:** `app/src-tauri/src/commands/decal_conversion.rs:187-196`
**Issue:** The active path entry (`registry.active`) and folder ownership (`registry.active_folders`) added by `begin_conversion` are released only by the plain `finish_conversion` call after `convert_pack_with_cancel` returns (194-196). If the conversion unwinds (panic) the cleanup never runs, and if the registry mutex is poisoned at line 194 `if let Ok(...)` skips cleanup too. In either case the path and its folder stay claimed for the life of the process: every later conversion for that path returns `Err("already running")` (69-72) and any sibling JSON in the same folder is refused as `"already running in ..."` (74-78); `finish_decal_conversion_batch` never touches `active`/`active_folders` (129-135).
**Fix:** Wrap the active claim in a Drop guard so cleanup runs on every exit path, and recover poisoned locks during cleanup:
```rust
struct ActiveGuard<'a> {
    json_path: &'a str,
    flag: Arc<AtomicBool>,
}
impl Drop for ActiveGuard<'_> {
    fn drop(&mut self) {
        let mut registry = cancel_registry()
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        finish_conversion(&mut registry, self.json_path, &self.flag);
    }
}
```

### IN-14: `subscribeDecalConversionProgress` silently swallows dynamic-import and `listen` failures

**File:** `app/src/lib/decalConversion.ts:65-92`
**Issue:** `subscribeDecalConversionProgress` fires `void import('@tauri-apps/api/event').then(...)` and ends the chain with `.catch(() => undefined)` (line 83). If the dynamic import or `eventApi.listen` rejects, no listener is installed and the caller receives a disposer that is a no-op forever, with no error, log, or callback. The picker wires this as `subscribeConversionProgress` (`PhysicsPaintStudio.tsx:12331`) and relies on it for the inline progress indicator, which then stays at 0% for the whole conversion with no diagnostic. (The 60 s bridge watchdog has its own listener in `physicPaintBridge.ts`, so the conversion itself still proceeds.)
**Fix:** Surface the failure instead of swallowing it — e.g. accept an optional `onError?: (error: unknown) => void` and invoke it in the catch, or return the subscription as a `Promise<() => void>` so callers can await installation; at minimum log with `console.error('decal conversion progress subscription failed', error)`.

### IN-15: `select_candidate` prefers the flat-root file while `resolve_map_path` prefers the tier uri path, and the direct uri path skips the `contentLength` check

**File:** `app/src-tauri/src/services/decal_conversion.rs:270-298, 351-388`
**Issue:** `select_candidate` documents and implements the order "flat-root file first (basename + `contentLength` match via `flat_root_matches` 287-298), then a directly resolvable tier uri" (272-283). `resolve_map_path` resolves in the opposite order: it returns `json_parent.join(&row.uri)` whenever that file exists (356-359) without checking `row.content_length`, and only falls back to the flat-root basename with the contentLength check (362-380) when the uri path is absent. For a pack that ships both the flat-root file and a nested uri path (e.g. a partially extracted archive), the row can be chosen by the flat-root match yet conversion decodes the nested uri file, which is never validated against the declared `contentLength` and may hold different content or dimensions; if the dimensions differ the conversion fails later at the dimension check, and the flat-root match contract is silently bypassed.
**Fix:** Align selection and resolution: either have `resolve_map_path` try `flat_path` (with the contentLength check) before `uri_path`, or apply the `contentLength` check to whichever path is returned, including the direct uri path, so the row selection and the file actually decoded cannot disagree on the declared length.

---

_Reviewed: 2026-12-16T14:07:04Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
