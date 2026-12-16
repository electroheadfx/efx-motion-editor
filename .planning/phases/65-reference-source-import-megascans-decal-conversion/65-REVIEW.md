---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-16T10:34:36Z
depth: deep
files_reviewed: 1
files_reviewed_list:
  - app/src-tauri/src/services/decal_conversion.rs
findings:
  critical: 1
  warning: 4
  info: 5
  total: 10
  necessity: 1
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-16T10:34:36Z
**Depth:** deep
**Files Reviewed:** 1
**Status:** issues_found

## Summary

Deep adversarial review of `app/src-tauri/src/services/decal_conversion.rs` (3886 lines) at HEAD `530ebfee4`, covering the 3 commits since `diff_base 88956113d` (`f63e7f79a` flat-root tier/format selection, `7e177a333` + `c1fec188f` optional decal opacity / G-65-4). Cross-file call-chain tracing covered `commands/decal_conversion.rs` (cancel registry, `pack_folder_key`/`folder_identity_key` use, `convert_pack_with_cancel` invocation), `models/project.rs` (`MceDecalSet`/`MceDecalMaps`), and the TS consumers (`physicPaintBridge.ts` `importDecals`/`decalFolderMatchKey`, `decalConversion.ts`). All 62 unit tests in `services::decal_conversion::tests` pass (`cargo test --lib services::decal_conversion::tests`).

The two new behaviors are implemented correctly: (a) opacity is `Option` through parse, path resolution, originals source list, decode/dimension check, Diffuse alpha, `stage_named_map`/`build_map_rgba`, and `build_height_rgba` (alpha 255 and all-pixel displacement normalization when absent; a listed-but-missing opacity file still fails closed before any write); (b) `select_candidate` deterministic tier selection picks the flat-root file by basename + `contentLength`, then a directly resolvable uri, then lowest tier, and the `candidates.remove(0)` fallback is safe because the bucket is non-empty.

However, the new optional-opacity change and earlier path code leave a **Critical arbitrary-file-write gap**: when the basecolor URI stem strips to empty, `output_prefix` falls back to the unvalidated `pack.id` / `resolution` strings from the untrusted pack JSON, and the resulting `pack_folder.join(...)` destinations escape the pack folder. The previously recorded open findings in this file (WR-15, WR-17, IN-04, IN-06, IN-07, IN-08, IN-09) are still present and re-reported with current line numbers; the previously-fixed ones (WR-06, WR-07, WR-13, CR-04, CR-05, IN-05) are verified fixed and not re-reported.

No structural-findings payload or external-reviewer evidence was provided; the necessity rubric was read.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings were supplied.

## Critical Issues

### CR-09: `output_prefix` fallback builds output paths from unvalidated `pack.id`/`resolution`, escaping the pack folder

**File:** `app/src-tauri/src/services/decal_conversion.rs:171-174, 308-322` (destinations at `:1281-1283, 1309, 1346, 1386-1391, 1424`; writes at `:528-571, :600-673`)
**Issue:** `parse_pack` accepts any non-empty `id` (lines 171-174: only `id.trim().is_empty()` is rejected), and `resolution_label` accepts any non-empty string or number (126-139). `output_prefix` (308-322) derives the output prefix from the basecolor URI basename stem, but when that stem strips to empty after removing the `_basecolor` suffix — e.g. a pack row `"uri": "_basecolor.png"`, which passes `validate_uri` (relative, no `ParentDir`, non-empty final segment) — it falls back to `format!("{}_{}", pack.id, resolution)` or `pack.id.clone()` with no character validation. The prefix is then joined onto the pack folder at `output_file` (`pack_folder.join(format!("{prefix}_{name}"))`, line 1281) and at `map_path` (1386-1391) / `thumb_dest` (1283, 1424). `PathBuf::join` replaces the base when the joined path is absolute, and `..` segments resolve lexically, so `pack.id = "/tmp/evil"` yields `/tmp/evil_Diffuse.webp` and `pack.id = "../../evil"` yields `<pack_folder>/../../evil_Diffuse.webp` (verified with a local Rust probe on these exact expressions). `stage_output` then creates its temp file in `dest.parent()` (which is now outside the pack folder) and `finalize_staged` renames it into place; if a file already exists at that computed path it is moved to a hidden `.bak` sibling and `commit_staged` deletes the backup (693-705). The converter therefore writes seven WebP files plus a thumbnail outside the pack folder and overwrites any pre-existing user-writable file whose name matches, and the returned `MceDecalSet` records those out-of-folder paths. `validate_uri` (141-159) exists specifically because pack JSON paths are untrusted (65-SECURITY T-65-01: "resolves only under the JSON parent"), so this is a hole in the same trust boundary.
**Fix:** Constrain the prefix to one safe path component and reject unsafe `id`/`resolution`, and assert the destination stays in `pack_folder`:
```rust
fn is_safe_file_component(part: &str) -> bool {
    !part.trim().is_empty()
        && part != "." && part != ".."
        && !part.contains(['/', '\\', '\0', ':'])
        && !part.starts_with('.')
}
```
In `output_prefix`, build the candidate prefix and return an error (e.g. `decal pack: invalid output prefix ...`) if the chosen `stripped`, `id`, or `resolution` component fails `is_safe_file_component`. Make `output_prefix` return `Result<String, String>` and propagate with `?` in `convert_pack_with_cancel` (before any staging write). Also check the destination parent before staging:
```rust
let dest = pack_folder.join(format!("{prefix}_{name}"));
if dest.parent() != Some(pack_folder.as_path()) {
    return Err(format!("decal pack: output escapes pack folder: {}", dest.display()));
}
```
Do the same check for the persisted `map_path`/`thumbnail_path` values.

## Warnings

### WR-15 (existing): Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes

**File:** `app/src-tauri/src/services/decal_conversion.rs:422-431`
**Issue:** `folder_identity_key` unconditionally applies `.to_lowercase()` on macOS and Windows. On case-sensitive APFS (user-formatted volumes such as the `/Volumes/T7` external drive) `/Volumes/T7/Packs/Foo` and `/Volumes/T7/Packs/foo` are distinct folders but produce one key: `begin_conversion` refuses the second as "conversion already running in ...", and the D-04 existing-set lookup (lines 1164-1175) can return the wrong set. `to_lowercase` is also full Unicode lowercasing, so distinct names can fold to one key beyond simple ASCII case.
**Fix:** Do not fold by platform; either compare canonicalized paths exactly, or fold only when a runtime probe of the specific folder shows the volume is case-insensitive (e.g. compare `fs::canonicalize` of the folder with the case-swapped existing sibling). At minimum restrict folding to ASCII and only when the directory exists and resolves case-insensitively.

### WR-17 (existing): `folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`

**File:** `app/src-tauri/src/services/decal_conversion.rs:1386-1391, 1424` (contrast `:1395`, destinations at `:1281-1283`)
**Issue:** `MceDecalSet.folder_path` uses `normalize_pack_folder(&pack_folder)` (1395), while `map_path` (1386-1391) joins the raw `pack_folder` and `thumbnail_path` is the raw `thumb_dest` built at 1281-1283. A JSON picked via `/pack/./sub/../x.json` persists `/pack/./sub/../x_Diffuse.webp` map/thumbnail paths next to the normalized `folder_path: /pack`; the persisted manifest then carries non-canonical paths that disagree with `folder_path` and with the folder identity used by Rust/TS matching (`folder_identity_key` / `decalFolderMatchKey`).
**Fix:** Compute `let persisted_folder = normalize_pack_folder(&pack_folder);` once and build `map_path`, `thumbnail_path` (and the stage destinations, or verify they resolve identically) from `persisted_folder`, keeping `folder_path: persisted_folder.to_string_lossy().into_owned()`.

### WR-20: `validate_uri` accepts Windows root-relative and drive-relative URIs, escaping the pack folder on Windows

**File:** `app/src-tauri/src/services/decal_conversion.rs:141-159` (impact at `:324-361`, `:756-784`)
**Issue:** `validate_uri` rejects only `path.is_absolute() || uri.starts_with('/')` and `Component::ParentDir`. On Windows, `Path::is_absolute()` is false for a root-without-prefix path (`\evil.png`) and for a prefix-without-root path (`C:evil.png`); neither starts with `/`, neither has a `ParentDir` component, and both pass validation. `PathBuf::join` replaces the base for a rooted or prefixed path (`json_parent.join("\\evil.png")` → `C:\evil.png`), so `resolve_map_path` can open a file outside the pack folder, and `preflight_originals_move` / `move_file` will then move that file into `original_quixel_files` (removing the user's original from its location). The final-segment check also uses `uri.rsplit('/')`, missing backslash-separated Windows paths. PROJECT.md scopes the app to macOS, so this is currently latent, but the module already carries Windows-only branches (`folder_identity_key` line 426, `main.rs` `windows_subsystem`, cfg `not(macos)` paths in `lib.rs`), and on a Windows build this is a path-escape/data-loss vulnerability.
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

### WR-21: Impossible-state guard — `build_height_rgba`'s "missing bump or displacement" return and `(None, None)` arm are unreachable from any caller

**File:** `app/src-tauri/src/services/decal_conversion.rs:1037-1039, 1114-1118`
**Category:** necessity
**Issue:** `build_height_rgba` is private and its only production caller is `convert_pack_with_cancel` at line 1333, which passes `bump_luma` / `displacement_luma` decoded from `bump_path` / `displacement_path`. Those paths are `Some` only when the corresponding `ValidatedPack` row is `Some`, and `parse_pack` rejects a pack where both roles are absent at lines 239-241 (and any decode error propagates with `?` before `build_height_rgba` is called). The only other call is the test at line 3635, which passes `Some(&bump_gray)`. Therefore `bump.is_none() && displacement.is_none()` can never be true, so the early return at 1037-1039 is dead, and `signed_displacement` is `None` only when `displacement` is `None` (its normalization closure is `Some` whenever `displacement` is `Some`), making the `(None, None)` arm at 1114-1118 unreachable as well. Both duplicate the authoritative validation at `parse_pack:239-241`. This is provable from the repo, hence Warning per the necessity rubric.
**Fix:** Remove the duplicate validation at 1037-1039 and the `(None, None)` error arm; rely on the `parse_pack` invariant and mark the impossible arm, or make it unrepresentable:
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

## Info

### IN-04 (existing): Leftover hidden `.bak` files from re-conversion are silently left behind (stderr log only)

**File:** `app/src-tauri/src/services/decal_conversion.rs:693-705, 903-909`
**Issue:** `commit_staged` retries a failed backup removal once and returns the remaining leftovers; `complete_after_finalize_with` prints them with `eprintln!` and still reports success / progress 100. Hidden `.{name}.{uuid}.bak` files remain in the user's pack folder with no surfaced notice and are never cleaned up later.
**Fix:** Surface the leftovers in the conversion outcome/log the caller can inspect, or retry removal on the next conversion of the same folder (or delete stale `.{prefix}_*.bak` siblings during preflight).

### IN-06 (existing): Stale `#[allow(dead_code)]` on `complete_after_finalize_with`

**File:** `app/src-tauri/src/services/decal_conversion.rs:868`
**Issue:** `complete_after_finalize_with` is called by `complete_after_finalize` at lines 856-863, so it is live code; the attribute suppresses dead-code diagnostics for the function and its `on_moved` seam even though they are used. (`move_originals` at line 788 is genuinely test-only, so its `#[allow(dead_code)]` is accurate.)
**Fix:** Remove `#[allow(dead_code)]` from line 868.

### IN-07 (existing): Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps

**File:** `app/src-tauri/src/services/decal_conversion.rs:777`
**Issue:** `let key = name.to_lowercase();` treats `A.png` and `a.png` as a duplicate pair on every platform, rejecting a valid pack whose originals contain case-distinct basenames on case-sensitive APFS/Linux. Conversely, Unicode normalization differences between names that the filesystem treats as the same (e.g. precomposed vs decomposed on macOS) are not detected by `to_lowercase` alone, so collisions can still slip through there.
**Fix:** Compare destination names using the filesystem's own semantics: exact comparison on case-sensitive volumes, case-fold only when the destination volume is verified case-insensitive at runtime, and apply Unicode NFC normalization before comparing.

### IN-08 (existing): `restore_moved_originals` silently swallows restore failures

**File:** `app/src-tauri/src/services/decal_conversion.rs:799-803`
**Issue:** `let _ = move_file(to, from);` discards every restore error. If a restore fails after a mid-move cancel or a later move error, the user's originals stay trapped in `original_quixel_files` while the conversion only reports `CANCELLED_ERROR` or the triggering move error, with no indication that originals were left moved.
**Fix:** Have `restore_moved_originals` collect failures and return them (e.g. `Result<(), String>`), and append the restore error detail to the cancel/failure message returned to the caller; or at minimum log the failed paths with `eprintln!` before returning.

### IN-09 (existing): Empty `original_quixel_files` directory is left behind on a mid-move cancel or move failure

**File:** `app/src-tauri/src/services/decal_conversion.rs:881-896`
**Issue:** `fs::create_dir_all(originals_dir)` runs at line 883 before `move_originals_with`; if a cancel arrives (lines 815/841) or a move fails, `restore_moved_originals` restores the already-moved files but the newly created (possibly empty) `original_quixel_files` directory stays behind, contradicting the "zero new files" fail-closed contract in the module docs and the `!originals_dir.exists()` assertion used in the opacity-missing test.
**Fix:** Track whether this run created `originals_dir`, and after a failed/cancelled move attempt remove it when empty (`let _ = fs::remove_dir(originals_dir);`), leaving a pre-existing directory untouched.

---

_Reviewed: 2026-12-16T10:34:36Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
