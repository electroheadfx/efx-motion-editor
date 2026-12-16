---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-16T12:16:10Z
depth: deep
files_reviewed: 1
files_reviewed_list:
  - app/src-tauri/src/services/decal_conversion.rs
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
  necessity: 1
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-16T12:16:10Z
**Depth:** deep
**Files Reviewed:** 1
**Status:** issues_found

## Summary

Deep adversarial re-review of `app/src-tauri/src/services/decal_conversion.rs` (4093 lines) at HEAD `e9c16965b`, covering the only source change since `diff_base e9310d7a`: `7f9bbf379` (tests) and `1e7d6e924` (65-17 fix for CR-10: output destinations are computed and checked against every pack source before any decode or staging write). All 66 tests in `services::decal_conversion::tests` pass (`cargo test --lib services::decal_conversion::tests` — 66 passed, 0 failed), including the three new collision tests (`rejects_specular_uri_colliding_with_diffuse_output`, `rejects_json_file_named_like_an_output`, `rejects_symlink_alias_colliding_with_output` at lines 2016-2115).

The prior **CR-10** (an output destination colliding with a pack source file overwrote the source, moved the new output into `original_quixel_files`, deleted the backup holding the original, and returned a dangling map path) is **verified fixed**. The seven destinations are now computed at 1279-1285 right after `output_prefix(&pack)?` (1262), the guard at 1286-1313 canonicalizes both the source keys (`fs::canonicalize` with `normalize_pack_folder` fallback) and each destination (`fs::canonicalize` when it exists, else `canonical_pack_folder.join(file_name)`), and the collision error fires before the first decode (1315) and the first staging write (1360). I probed the aliasing channels the guard is meant to close and found no bypass: symlink aliases, dot-segment spellings, case-variant names on a case-insensitive macOS volume (libc `realpath` resolves to the on-disk case), and NFC/NFD-unicode variants (libc `realpath` resolves to the on-disk normalization) all produce the same canonical key on both sides; a hard link to a pre-existing destination preserves the original in `original_quixel_files` rather than losing it. CR-10 is not re-reported.

The prior **CR-09** pack-folder confinement (`is_safe_file_component` 308-314, `output_prefix` 316-341, `output_file` containment closure 1269-1278) is likewise verified fixed and not re-reported. The still-present findings are re-reported with current line numbers: WR-15, WR-17, WR-20, WR-21 (necessity), and IN-04, IN-06, IN-07, IN-08, IN-09. No new defect was introduced by the 65-17 change: the precomputed destination bindings are reused consistently for staging, the Height stage, and the persisted `MceDecalSet` paths (1456-1489), and the progress/cancel sequence is unchanged.

Cross-file call-chain tracing covered `commands/decal_conversion.rs` (`convert_decal_pack` -> `convert_pack_with_cancel`, `begin_conversion`/`folder_identity_key`, `pack_folder_key`), `models/project.rs` (`MceDecalSet`/`MceDecalMaps`/`MceDecalMapEntry` at 431-460), and the TS contract `app/src/types/project.ts:313-321` (fields match the Rust serialized shape; no contract mismatch introduced). No structural-findings payload or external-reviewer evidence was provided; the necessity rubric was read.

## Narrative Findings (AI reviewer)

All findings below are narrative findings from direct source review; no structural findings or external evidence were supplied.

## Warnings

### WR-15 (existing): Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes

**File:** `app/src-tauri/src/services/decal_conversion.rs:441-450`
**Issue:** `folder_identity_key` unconditionally applies `.to_lowercase()` on macOS and Windows (445-449). On case-sensitive APFS (user-formatted volumes such as an external drive) `/Volumes/T7/Packs/Foo` and `/Volumes/T7/Packs/foo` are distinct folders but produce one key: `begin_conversion` in `commands/decal_conversion.rs:73-78` refuses the second as "conversion already running in ...", and the D-04 existing-set lookup (1188-1199) uses the same folded key, so a re-pick from the case-distinct sibling folder can be treated as the same set. `to_lowercase` is also full Unicode lowercasing, so distinct names can fold to one key beyond simple ASCII case. The test `folder_identity_key_folds_case_only_on_macos_and_windows` (4027-4042) encodes this platform-wide assumption.
**Fix:** Do not fold by platform; either compare canonicalized paths exactly, or fold only when a runtime probe of the specific folder shows the volume is case-insensitive. At minimum restrict folding to ASCII and only when the directory exists and resolves case-insensitively.

### WR-17 (existing): `folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`

**File:** `app/src-tauri/src/services/decal_conversion.rs:1269-1285, 1456, 1460-1489`
**Issue:** `MceDecalSet.folder_path` uses `normalize_pack_folder(&pack_folder)` (1460-1462), while each `maps.*.path` is built from destinations derived from the raw `pack_folder` (1269-1285, `map_path` at 1456, entries at 1464-1487) and `thumbnail_path` is the raw `thumb_dest` (1489). A JSON picked via `/pack/./sub/../x.json` persists `/pack/./sub/../x_4K_Diffuse.webp` map/thumbnail paths next to the normalized `folder_path: /pack`; the persisted manifest then carries non-canonical paths that disagree with `folder_path` and with the folder identity used by Rust/TS matching (`folder_identity_key` / `decalFolderMatchKey`).
**Fix:** Compute `let persisted_folder = normalize_pack_folder(&pack_folder);` once and build the destinations (or at least the persisted `map_path`/`thumbnail_path` values) from `persisted_folder`, keeping `folder_path: persisted_folder.to_string_lossy().into_owned()`.

### WR-20 (existing): `validate_uri` accepts Windows root-relative and drive-relative URIs, escaping the pack folder on Windows

**File:** `app/src-tauri/src/services/decal_conversion.rs:141-159` (impact at `:343-380`, `:775-803`)
**Issue:** `validate_uri` rejects only `path.is_absolute() || uri.starts_with('/')` (143) and `Component::ParentDir` (146-151). On Windows, `Path::is_absolute()` is false for a root-without-prefix path (`\evil.png`) and for a prefix-without-root path (`C:evil.png`); neither starts with `/`, neither has a `ParentDir` component, and both pass validation. `PathBuf::join` replaces the base for a rooted or prefixed path (`json_parent.join("\\evil.png")` -> `C:\evil.png`), so `resolve_map_path` can open a file outside the pack folder, and `preflight_originals_move` / `move_file` will then move that file into `original_quixel_files` (removing the user's original from its location). The final-segment check (152-157) also uses `uri.rsplit('/')`, missing backslash-separated Windows paths. PROJECT.md scopes the app to macOS, so this is currently latent, but the module already carries Windows-only branches (`folder_identity_key` 445, `main.rs` `windows_subsystem`, cfg `not(macos)` paths in `lib.rs`), and on a Windows build this is a path-escape/data-loss vulnerability.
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
**Issue:** `build_height_rgba` is private and its only production caller is `convert_pack_with_cancel` at 1403-1409, which passes `bump_luma` / `displacement_luma` decoded from `bump_path` / `displacement_path`. Those paths are `Some` only when the corresponding `ValidatedPack` row is `Some`, and `parse_pack` rejects a pack where both roles are absent at 239-241 (and any decode error propagates with `?` before `build_height_rgba` is called). The only other call is the test at line 3842, which passes `Some(&bump_gray)`. Therefore `bump.is_none() && displacement.is_none()` can never be true, so the early return at 1056-1058 is dead, and `signed_displacement` is `None` only when `displacement` is `None` (its normalization closure at 1060-1109 is `Some` whenever `displacement` is `Some`), making the `(None, None)` arm at 1133-1137 unreachable as well. Both duplicate the authoritative validation at `parse_pack:239-241`. This is provable from the repo, hence Warning per the necessity rubric.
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

**File:** `app/src-tauri/src/services/decal_conversion.rs:712-724, 922-928`
**Issue:** `commit_staged` retries a failed backup removal once and returns the remaining leftovers; `complete_after_finalize_with` prints them with `eprintln!` (923-928) and still reports success / progress 100. Hidden `.{name}.{uuid}.bak` files remain in the user's pack folder with no surfaced notice and are never cleaned up later.
**Fix:** Surface the leftovers in the conversion outcome/log the caller can inspect, or retry removal on the next conversion of the same folder (or delete stale `.{prefix}_*.bak` siblings during preflight).

### IN-06 (existing): Stale `#[allow(dead_code)]` on `complete_after_finalize_with`

**File:** `app/src-tauri/src/services/decal_conversion.rs:887`
**Issue:** `complete_after_finalize_with` is called by `complete_after_finalize` at 875-882 (which is called at 1437), so it is live code; the attribute suppresses dead-code diagnostics for the function and its `on_moved` seam even though they are used. (`move_originals` at line 807 is genuinely test-only, so its `#[allow(dead_code)]` is accurate.)
**Fix:** Remove `#[allow(dead_code)]` from line 887.

### IN-07 (existing): Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps

**File:** `app/src-tauri/src/services/decal_conversion.rs:796`
**Issue:** `let key = name.to_lowercase();` treats `A.png` and `a.png` as a duplicate pair on every platform, rejecting a valid pack whose originals contain case-distinct basenames on case-sensitive APFS/Linux. Conversely, Unicode normalization differences between names that the filesystem treats as the same (e.g. precomposed vs decomposed on macOS) are not detected by `to_lowercase` alone, so collisions can still slip through there (caught later by `move_file`'s exists refusal, not by preflight).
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

_Reviewed: 2026-12-16T12:16:10Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
