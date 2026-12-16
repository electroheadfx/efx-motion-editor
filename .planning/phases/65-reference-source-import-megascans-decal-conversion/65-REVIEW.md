---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-16T11:11:08Z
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

**Reviewed:** 2026-12-16T11:11:08Z
**Depth:** deep
**Files Reviewed:** 1
**Status:** issues_found

## Summary

Deep adversarial re-review of `app/src-tauri/src/services/decal_conversion.rs` (3952 lines) at HEAD `ee77dd27a`, covering the commits since `diff_base 363b5e0c2` (`98e7dd991` CR-09 fix: `output_prefix` returns `Result`, `is_safe_file_component`, the output parent check, and the new regression test `unsafe_output_prefix_fallback_fails_closed_before_any_write` at lines 1935-1974). All 63 tests in `services::decal_conversion::tests` pass (`cargo test --lib services::decal_conversion::tests`).

The prior **CR-09** (output paths escaping the pack folder through unvalidated `pack.id`/`resolution`) is **verified fixed**: `is_safe_file_component` (308-314) rejects empty/whitespace, `.`, `..`, `/`, `\`, `\0`, `:`, and leading dots; `output_prefix` (316-341) validates both the basecolor stem and the id/resolution fallback and `output_prefix(&pack)?` runs at line 1257 before any staging write; all seven destinations go through `output_file` (1300-1309), which re-checks the parent equals `pack_folder`. CR-09 is not re-reported.

However, the output-path confinement still has a **Critical data-loss hole inside the pack folder**: nothing checks that a computed output destination is distinct from a pack source file. Untrusted pack JSON whose row URI resolves to one of the derived output names (or to the JSON path itself) makes the conversion overwrite the source during finalize, move the new output into `original_quixel_files` as if it were the original, delete the backed-up original in `commit_staged`, and return success with a persisted map path that no longer exists.

The still-present prior findings are re-reported with current line numbers: WR-15, WR-17, WR-20, WR-21 (necessity), and IN-04, IN-06, IN-07, IN-08, IN-09. The previously fixed ones (WR-06, WR-07, WR-13, CR-04, CR-05, IN-05) are verified fixed and not re-reported.

Cross-file call-chain tracing covered `commands/decal_conversion.rs` (`convert_decal_pack`, `DecalCancelRegistry`, `folder_identity_key`), `models/project.rs` (`MceDecalSet`/`MceDecalMaps`), and the TS consumers (`mceDecalSets.ts`, `physicPaintBridge.ts` `importDecals`/`decalFolderMatchKey`, `decalConversion.ts`). No structural-findings payload or external-reviewer evidence was provided; the necessity rubric was read.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied.

## Critical Issues

### CR-10: Output destination colliding with a pack source file destroys the original and returns success with a dangling map path

**File:** `app/src-tauri/src/services/decal_conversion.rs:1225-1257, 1300-1311, 1384-1395` (destruction at `:639-658, :712-724, :826-865`; persisted path at `:1414-1416, :1424-1447`)
**Issue:** `sources` (1225-1248) is the JSON plus every path returned by `resolve_map_path`, and `preflight_originals_move` (1250) only checks that each source's destination inside `original_quixel_files` is free. Nothing checks that an output destination (`{prefix}_Diffuse.webp`, `{prefix}_Specular.webp`, ..., `{prefix}_Diffuse_thumb.webp`) is distinct from a source path. Because the pack JSON is untrusted (T-65-01) and `resolve_map_path` accepts any existing file at `json_parent.join(uri)` (343-351), a pack whose basecolor is `x_Basecolor.png` (prefix `x`, 316-341) and whose specular row URI is `x_Diffuse.webp` (or whose JSON file itself is named `x_Diffuse.webp`) passes every check. Trace: (1) `sources` contains `<pack>/x_Diffuse.webp`; (2) `preflight_originals_move` accepts it because `original_quixel_files/x_Diffuse.webp` does not exist; (3) specular is staged from it while it is still intact (1327-1346); (4) `finalize_staged` for the Diffuse destination (index 0, 1384-1389) sees the existing file, renames the original source to a hidden `.x_Diffuse.webp.<uuid>.bak`, and renames the new Diffuse WebP into `<pack>/x_Diffuse.webp` (639-658, 675-683); (5) `complete_after_finalize` (1395) runs `move_originals_with` (826-865), which reads the now-overwritten `<pack>/x_Diffuse.webp` — the new Diffuse output — and moves it into `original_quixel_files/x_Diffuse.webp`; (6) `commit_staged` deletes the `.bak` containing the user's original file (712-724). The call returns `converted: true`, `maps.diffuse.path` records `<pack>/x_Diffuse.webp`, which no longer exists (the Diffuse output is now in `original_quixel_files`), and a subsequent D-04 re-pick fails `all_seven_outputs_exist` (1183-1194) and re-runs the conversion. The original source file is permanently deleted with no error. The CR-09 parent check at 1302 does not help because every path stays inside the pack folder.
**Fix:** Compute all seven output destinations right after `let prefix = output_prefix(&pack)?;` (line 1257) and fail closed if any destination resolves to a source (JSON or resolved map). Compare canonicalized paths so symlinks and dot segments cannot bypass the check:
```rust
let prefix = output_prefix(&pack)?;
for name in [
    "Diffuse.webp",
    "Diffuse_thumb.webp",
    "Specular.webp",
    "Gloss.webp",
    "AO.webp",
    "Normal.webp",
    "Height.webp",
] {
    let dest = pack_folder.join(format!("{prefix}_{name}"));
    let dest_key = dest.canonicalize().unwrap_or_else(|_| dest.clone());
    if sources
        .iter()
        .any(|source| source.canonicalize().unwrap_or_else(|_| source.clone()) == dest_key)
    {
        return Err(format!(
            "decal pack: output {} collides with a pack source file",
            dest.display()
        ));
    }
}
```
Add a regression test with a specular row URI equal to `{prefix}_Diffuse.webp` (and one where the JSON file name equals an output name) asserting a named error, zero writes, and the source file untouched.

## Warnings

### WR-15 (existing): Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes

**File:** `app/src-tauri/src/services/decal_conversion.rs:441-450`
**Issue:** `folder_identity_key` unconditionally applies `.to_lowercase()` on macOS and Windows (445-449). On case-sensitive APFS (user-formatted volumes such as the `/Volumes/T7` external drive) `/Volumes/T7/Packs/Foo` and `/Volumes/T7/Packs/foo` are distinct folders but produce one key: `begin_conversion` in `commands/decal_conversion.rs` refuses the second as "conversion already running in ...", and the D-04 existing-set lookup (1183-1194) can return the wrong set. `to_lowercase` is also full Unicode lowercasing, so distinct names can fold to one key beyond simple ASCII case.
**Fix:** Do not fold by platform; either compare canonicalized paths exactly, or fold only when a runtime probe of the specific folder shows the volume is case-insensitive (e.g. compare `fs::canonicalize` of the folder with the case-swapped existing sibling). At minimum restrict folding to ASCII and only when the directory exists and resolves case-insensitively.

### WR-17 (existing): `folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`

**File:** `app/src-tauri/src/services/decal_conversion.rs:1414-1416, 1424-1447, 1449` (contrast `:1420-1422`, destinations at `:1300-1311`)
**Issue:** `MceDecalSet.folder_path` uses `normalize_pack_folder(&pack_folder)` (1420-1422), while `map_path` (1414-1416) joins the raw `pack_folder` and `thumbnail_path` is the raw `thumb_dest` built at 1300-1311. A JSON picked via `/pack/./sub/../x.json` persists `/pack/./sub/../x_Diffuse.webp` map/thumbnail paths next to the normalized `folder_path: /pack`; the persisted manifest then carries non-canonical paths that disagree with `folder_path` and with the folder identity used by Rust/TS matching (`folder_identity_key` / `decalFolderMatchKey`).
**Fix:** Compute `let persisted_folder = normalize_pack_folder(&pack_folder);` once and build `map_path`, `thumbnail_path` (and the stage destinations, or verify they resolve identically) from `persisted_folder`, keeping `folder_path: persisted_folder.to_string_lossy().into_owned()`.

### WR-20 (existing): `validate_uri` accepts Windows root-relative and drive-relative URIs, escaping the pack folder on Windows

**File:** `app/src-tauri/src/services/decal_conversion.rs:141-159` (impact at `:343-380`, `:775-803`)
**Issue:** `validate_uri` rejects only `path.is_absolute() || uri.starts_with('/')` (143) and `Component::ParentDir` (146-151). On Windows, `Path::is_absolute()` is false for a root-without-prefix path (`\evil.png`) and for a prefix-without-root path (`C:evil.png`); neither starts with `/`, neither has a `ParentDir` component, and both pass validation. `PathBuf::join` replaces the base for a rooted or prefixed path (`json_parent.join("\\evil.png")` → `C:\evil.png`), so `resolve_map_path` can open a file outside the pack folder, and `preflight_originals_move` / `move_file` will then move that file into `original_quixel_files` (removing the user's original from its location). The final-segment check (152-157) also uses `uri.rsplit('/')`, missing backslash-separated Windows paths. PROJECT.md scopes the app to macOS, so this is currently latent, but the module already carries Windows-only branches (`folder_identity_key` 445, `main.rs` `windows_subsystem`, cfg `not(macos)` paths in `lib.rs`), and on a Windows build this is a path-escape/data-loss vulnerability.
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

**File:** `app/src-tauri/src/services/decal_conversion.rs:1056-1058, 1133-1137`
**Category:** necessity
**Issue:** `build_height_rgba` is private and its only production caller is `convert_pack_with_cancel` at 1361-1367, which passes `bump_luma` / `displacement_luma` decoded from `bump_path` / `displacement_path`. Those paths are `Some` only when the corresponding `ValidatedPack` row is `Some`, and `parse_pack` rejects a pack where both roles are absent at 239-241 (and any decode error propagates with `?` before `build_height_rgba` is called). The only other call is the test at line 3701, which passes `Some(&bump_gray)`. Therefore `bump.is_none() && displacement.is_none()` can never be true, so the early return at 1056-1058 is dead, and `signed_displacement` is `None` only when `displacement` is `None` (its normalization closure at 1060-1109 is `Some` whenever `displacement` is `Some`), making the `(None, None)` arm at 1133-1137 unreachable as well. Both duplicate the authoritative validation at `parse_pack:239-241`. This is provable from the repo, hence Warning per the necessity rubric.
**Fix:** Remove the duplicate validation at 1056-1058 and the `(None, None)` error arm; rely on the `parse_pack` invariant and mark the impossible arm, or make it unrepresentable:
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

**File:** `app/src-tauri/src/services/decal_conversion.rs:712-724, 923-928`
**Issue:** `commit_staged` retries a failed backup removal once and returns the remaining leftovers; `complete_after_finalize_with` prints them with `eprintln!` and still reports success / progress 100. Hidden `.{name}.{uuid}.bak` files remain in the user's pack folder with no surfaced notice and are never cleaned up later.
**Fix:** Surface the leftovers in the conversion outcome/log the caller can inspect, or retry removal on the next conversion of the same folder (or delete stale `.{prefix}_*.bak` siblings during preflight).

### IN-06 (existing): Stale `#[allow(dead_code)]` on `complete_after_finalize_with`

**File:** `app/src-tauri/src/services/decal_conversion.rs:887`
**Issue:** `complete_after_finalize_with` is called by `complete_after_finalize` at lines 875-882, so it is live code; the attribute suppresses dead-code diagnostics for the function and its `on_moved` seam even though they are used. (`move_originals` at line 807 is genuinely test-only, so its `#[allow(dead_code)]` is accurate.)
**Fix:** Remove `#[allow(dead_code)]` from line 887.

### IN-07 (existing): Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps

**File:** `app/src-tauri/src/services/decal_conversion.rs:796`
**Issue:** `let key = name.to_lowercase();` treats `A.png` and `a.png` as a duplicate pair on every platform, rejecting a valid pack whose originals contain case-distinct basenames on case-sensitive APFS/Linux. Conversely, Unicode normalization differences between names that the filesystem treats as the same (e.g. precomposed vs decomposed on macOS) are not detected by `to_lowercase` alone, so collisions can still slip through there.
**Fix:** Compare destination names using the filesystem's own semantics: exact comparison on case-sensitive volumes, case-fold only when the destination volume is verified case-insensitive at runtime, and apply Unicode NFC normalization before comparing.

### IN-08 (existing): `restore_moved_originals` silently swallows restore failures

**File:** `app/src-tauri/src/services/decal_conversion.rs:818-822`
**Issue:** `let _ = move_file(to, from);` (line 820) discards every restore error. If a restore fails after a mid-move cancel or a later move error, the user's originals stay trapped in `original_quixel_files` while the conversion only reports `CANCELLED_ERROR` or the triggering move error, with no indication that originals were left moved.
**Fix:** Have `restore_moved_originals` collect failures and return them (e.g. `Result<(), String>`), and append the restore error detail to the cancel/failure message returned to the caller; or at minimum log the failed paths with `eprintln!` before returning.

### IN-09 (existing): Empty `original_quixel_files` directory is left behind on a mid-move cancel or move failure

**File:** `app/src-tauri/src/services/decal_conversion.rs:902` (restore paths at `:911-914, :917-921`)
**Issue:** `fs::create_dir_all(originals_dir)` runs at line 902 before `move_originals_with`; if a move fails (911-914) or a cancel arrives during/after the moves (917-921), `restore_moved_originals` restores the already-moved files but the newly created (possibly empty) `original_quixel_files` directory stays behind, contradicting the "zero new files" fail-closed contract in the module docs and the `!originals_dir.exists()` assertion used in the opacity-missing test.
**Fix:** Track whether this run created `originals_dir`, and after a failed/cancelled move attempt remove it when empty (`let _ = fs::remove_dir(originals_dir);`), leaving a pre-existing directory untouched.

---

_Reviewed: 2026-12-16T11:11:08Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
