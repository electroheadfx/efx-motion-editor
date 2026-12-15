---
phase: 65-reference-source-import-megascans-decal-conversion
reviewed: 2026-12-15T12:00:00Z
depth: deep
files_reviewed: 31
files_reviewed_list:
  - app/src-tauri/src/commands/decal_conversion.rs
  - app/src-tauri/src/commands/mod.rs
  - app/src-tauri/src/commands/project.rs
  - app/src-tauri/src/lib.rs
  - app/src-tauri/src/models/project.rs
  - app/src-tauri/src/services/decal_conversion.rs
  - app/src-tauri/src/services/mod.rs
  - app/src-tauri/src/services/project_io.rs
  - app/src-tauri/tests/physic_paint_cache_publication.rs
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts
  - app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts
  - app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
  - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
  - app/src/lib/decalConversion.test.ts
  - app/src/lib/decalConversion.ts
  - app/src/lib/mceDecalSets.test.ts
  - app/src/lib/mceDecalSets.ts
  - app/src/lib/mceFieldContract.test.ts
  - app/src/lib/physicPaintBridge.test.ts
  - app/src/lib/physicPaintBridge.ts
  - app/src/stores/imageStore.ts
  - app/src/stores/physicPaintStore.test.ts
  - app/src/stores/physicPaintStore.ts
  - app/src/stores/projectStore.test.ts
  - app/src/stores/projectStore.ts
  - app/src/types/physicPaint.test.ts
  - app/src/types/physicPaint.ts
  - app/src/types/project.ts
findings:
  critical: 5
  warning: 5
  info: 3
  total: 13
  necessity: 0
status: issues_found
---

# Phase 65: Code Review Report

**Reviewed:** 2026-12-15T12:00:00Z
**Depth:** deep
**Files Reviewed:** 31
**Status:** issues_found

## Summary

Deep adversarial review of Phase 65 (reference-source import + Quixel Megascans decal conversion). No structural-findings payload or external-reviewer evidence was provided; all findings below come from direct source review.

The converter core (fail-closed `mceDecalSets.ts` parser, exact-key wire contract, lossless WebP staging, progress ladder, manifest absolute-path law) is broadly well-built, and the cross-file launch/manifest plumbing is consistent. However, the picker cancellation path is broken end-to-end by a Preact hook-local that is reset on every render (CR-01), multi-pack cancellation cannot reach queued packs (CR-02), and the fixed 15 s request timeout applies to an arbitrarily long lossless conversion (CR-03). On the Rust side, the rollback helpers can delete pre-existing outputs after a re-conversion overwrite (CR-04), and the originals-move preflight does not detect duplicate basenames inside one pack, allowing one user original to overwrite another (CR-05). Five warnings cover partial-error loss, cross-pack progress monotonicity, decal identity/upsert, Windows path handling, and a batch-only decal-ref overwrite in the child realm.

## Critical Issues

### CR-01: `activeConversion` is a plain local reset on every Studio render, so Cancel never cancels

**File:** `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:133-138` (see also `191-216`, `247-277`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12266`, `13146-13160`)
**Issue:** `activeConversion` is declared as a plain `let` inside `useBackgroundAssetPickerController`. The hook is invoked directly in `PhysicsPaintStudio`'s render body, and that render reads `referencePicker.status.value` / `referencePicker.decalRefs.value` (lines 13151 and 13159), so every signal update re-renders the Studio component and re-executes the hook body, reinitializing `activeConversion` to `null`. The first `status.value = { kind: 'converting', percent: 0 }` write (line 254) schedules such a re-render before the user can click Cancel. When `cancel()` runs (line 195), it reads `activeConversion === null`, so it skips `run.cancelled = true`, `stopConversionSubscription(run)`, and `ports.cancelDecalImport(paths)` and only sets local state to idle. The original `importImages` closure still holds its `run` object with `cancelled: false`; its `await importDecalPacks(jsonPaths)` eventually resumes, `if (run.cancelled) return` (line 277) is false, and it then refreshes the library, auto-selects `decalIds[0]`, and can write a late error — overwriting the cancelled state. The Rust conversion itself is never cancelled and keeps writing/moving files. Unit tests construct the controller once and never re-render, so they do not catch this.
**Fix:** Persist the run object in a hook-stable ref (or a signal), never a local:
```ts
import { useRef } from 'preact/hooks';
// ...
const activeConversionRef = useRef<ConversionRun | null>(null);
// in importImages:
activeConversionRef.current = run;
// in cancel():
const run = activeConversionRef.current;
activeConversionRef.current = null;
// in finally:
if (activeConversionRef.current === run) activeConversionRef.current = null;
```

### CR-02: Cancelling a multi-pack conversion does not stop queued packs and leaves the picker stuck importing

**File:** `app/src/lib/physicPaintBridge.ts:2961-2986`; `app/src-tauri/src/commands/decal_conversion.rs:68-75`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12308-12309`
**Issue:** The picker sends `cancel_decal_conversion` for every path in the batch at once, but the main-realm `importDecals` loop awaits `convertDecalPack` for one path at a time. `cancel_decal_conversion` only sets a flag if the path is already present in the Rust cancel registry, and each path registers only when its `convert_decal_pack` invocation begins (`commands/decal_conversion.rs:33-39`). Therefore all queued paths are cancelled with no-op commands before they start. The loop then treats the active pack's `CANCELLED_ERROR` as a normal `{ ok: false }` outcome (`errors.push(...); continue;`) and proceeds to convert, overwrite, and move the originals for every remaining pack. The controller's `importing` signal also stays `true` until the whole loop promise resolves, so after Cancel the UI remains busy while queued conversions run.
**Fix:** Introduce batch-level cancellation in the main realm and stop the loop. For example: maintain a cancelled-path set (or a single batch token tied to the operationId) in the import state ports; have the cancel port mark all requested paths cancelled and forward `cancel_decal_conversion` for the active one; check the token before each iteration and immediately after `await convertDecalPack`, and `break` instead of `continue` on cancellation; on the Rust side record pending cancels for paths not yet registered (or accept a `cancel_all` batch command) so a cancel arriving before registration is not lost. Return promptly on cancellation so `importImages` clears `importing`.

### CR-03: Fixed 15 s `requestImageImport` timeout aborts decal conversions that are still running

**File:** `app/src/lib/physicPaintBridge.ts:3185` (see also `3170-3195`); `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12281`
**Issue:** `requestImageImport` applies an unconditional 15 000 ms timeout to every import kind, and the new decal path routes `kind: 'decal'` through it. Decal conversion encodes seven lossless WebP maps per pack (`encode_lossless_webp`), and the dialog allows up to 64 paths (`PHYSIC_PAINT_IMAGE_IMPORT_MAX_PATHS`), so multi-pack or high-resolution selections can easily exceed 15 s. On timeout the child resolves `failedImageImportResult(..., 'Image import request timed out')` and removes its result listener in `finally`; `importDecalPacks` throws and the picker shows an error, while the main realm continues `importDecals` to completion, writes outputs, moves originals, calls `imageStore.addDecalSet`, and emits a result no one is listening for. The Rust work is never cancelled and the UI state now disagrees with the store.
**Fix:** Do not use the fixed image-import timeout for decal conversions. Either use a decal-specific request channel/async job (operationId + progress events keyed by operationId, result emitted on completion with no fixed cap), or make the timeout a progress-driven watchdog with an explicit cancel of the in-flight Rust conversion on timeout:
```ts
const timeoutMs = kind === 'decal' ? 0 : 15_000;
if (timeoutMs > 0) {
  timeout = window.setTimeout(() => resolveResult(failedImageImportResult(operationId, 'Image import request timed out')), timeoutMs);
}
```
and ensure a decal timeout, if kept, calls `cancelDecalImport` for the batch instead of silently abandoning the running conversion.

### CR-04: `cleanup_staged` deletes pre-existing outputs overwritten during re-conversion

**File:** `app/src-tauri/src/services/decal_conversion.rs:464-506`, `928-980`
**Issue:** `finalize_staged` uses `fs::rename(temp, dest)`, which overwrites an existing destination, and marks `renamed = true`. On any later failure or cancel — a subsequent output's finalize error (lines 928-933), the cancel check after finalize (lines 935-938), or any failure while moving originals (lines 942-980) — `cleanup_staged` unconditionally deletes every `dest_path` whose `renamed` flag is set. During a re-conversion (the D-04 path where at least one of the seven outputs is missing, so the skip at lines 746-755 does not trigger), the other six pre-existing outputs are overwritten by rename and then deleted by cleanup. The existing manifest record still points at those paths, leaving a broken decal set and destroying previously valid outputs. The same happens for a single pre-existing output if finalize/move fails before all outputs are in place.
**Fix:** Never treat pre-existing destinations as disposable staging artifacts. Before renaming over a destination that already exists, move it to a temporary backup and record it on `StagedOutput`; on rollback remove only newly created outputs and restore each backup, and on success delete the backups:
```rust
struct StagedOutput { /* ... */ backup_path: Option<PathBuf> }
// before finalize:
if item.dest_path.exists() {
    let backup = sibling_with_uuid(&item.dest_path, "bak");
    fs::rename(&item.dest_path, &backup)?;
    item.backup_path = Some(backup);
}
// cleanup on failure:
// remove renamed outputs, then rename backup -> dest
// cleanup on success:
// remove backup files
```
Alternatively encode all seven outputs to temps and perform the swap (and originals move) only after every precondition succeeds.

### CR-05: Originals-move preflight misses duplicate basenames among pack sources and overwrites a user original

**File:** `app/src-tauri/src/services/decal_conversion.rs:807-823`, `942-980`, `508-529`
**Issue:** The preflight loop only checks `destination.exists()` against what is already on disk in `original_quixel_files`. It never checks for collisions among the `to_move` entries themselves. If two distinct source files referenced by a pack have the same basename in different subdirectories (nested relative URIs are accepted by `resolve_map_path`), both pass preflight because the destination does not yet exist. During the move loop, the first file is moved to `original_quixel_files/<name>`; the second `move_file` calls `fs::rename(source, destination)`, which replaces the existing destination on Unix — the first user original is permanently lost. On platforms/conditions where the second rename fails, the rollback branch at lines 968-975 can also delete a legitimate destination (`if source.is_file() && destination.is_file() { remove_file(&destination) }`) that belongs to an earlier source. The comment at lines 775-778 claims a destination collision fails closed; it does not for inter-source collisions.
**Fix:** Track destination names in a set during preflight and fail closed before any move; also guard `move_file` against overwriting:
```rust
let mut destination_names = std::collections::HashSet::new();
for source in &sources {
    // ...
    let file_name = source.file_name()/* ... */;
    if !destination_names.insert(file_name.to_os_string()) {
        return Err(format!(
            "decal pack: duplicate original basename {}",
            file_name.to_string_lossy()
        ));
    }
    if destination.exists() { /* existing named error */ }
    to_move.push(source.clone());
}
```
And in `move_file` (or before calling it), refuse if `dst.exists()` instead of relying on rename's overwrite semantics.

## Warnings

### WR-01: Per-file decal conversion errors are silently discarded when any pack succeeds

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12280-12288`
**Issue:** The main handler returns `ok: true` with both `decalRefs` (for the packs that converted) and `errors` (for the packs that failed). `importDecalPacks` only throws when `decalRefs.length === 0 && result.errors.length > 0`; when one pack succeeds and another fails, `result.errors` is dropped, no error status is set, and the user is shown a clean idle picker with a partial conversion. The plan's contract explicitly requires per-file errors to remain verbatim even when a ref is produced.
**Fix:** Return both `decalIds` and `errors` from `importDecalPacks` (or throw an aggregate only for all-failed) and surface partial failures in the picker (for example an inline error/warning note or a status kind carrying a message alongside the idle gallery) instead of discarding them:
```ts
return { decalIds: decalRefs.map((ref) => ref.id), errors: result.errors };
```

### WR-02: Multi-pack progress is monotonic per run and sticks at 100% for every pack after the first

**File:** `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx:256-263`; `app/src-tauri/src/services/decal_conversion.rs:729`
**Issue:** The picker guard ignores any progress payload whose `percent` is lower than the current status percent (`if (progress.percent < status.value.percent) return;`). The Rust converter emits the ladder 0, 10, 20, ... 100 for each pack and starts each pack at 0 again. After the first pack reaches 100, every progress event for the second and later packs (0 through 80) is ignored, so the progress bar shows 100% for the entire remaining conversion. The per-pack correlation via `run.jsonPaths.has(progress.jsonPath)` confirms the events belong to the run but never distinguishes which pack is active.
**Fix:** Track progress per `jsonPath` inside the run (for example `percentByPath: Map<string, number>` and an active path order) and display either the active pack's percent reset on path change or an aggregate `(completed + currentPercent / 100) / totalPacks` value; do not compare one pack's percent against another pack's percent.

### WR-03: Decal identity handling is folder-only on lookup/skip and id-only on registration, dropping or returning stale sets

**File:** `app/src/lib/physicPaintBridge.ts:2970-2979`; `app/src-tauri/src/services/decal_conversion.rs:744-756`; `app/src/stores/imageStore.ts:165-170`
**Issue:** Three identity mismatches compound:
1. `importDecals` finds `existing` by `set.folder_path === folder` only (line 2971), and the Rust re-run skip tests only `existing_set.folder_path == pack_folder && all_seven_outputs_exist(existing_set)` (lines 746-755), never comparing `existing_set.id` with the parsed pack id. If two pack JSONs share a folder, the second pack receives the first pack's `decal_set` without conversion or any write.
2. `imageStore.addDecalSet` returns early when a set with the same `id` already exists (line 166), so a re-conversion returning updated paths/name/dimensions never updates the store record; the manifest then keeps stale data while the files on disk are new (or the reverse).
3. The returned ref is looked up from the global `toMceLibraryDecalRefs()` by id alone (line 2978). With duplicate ids (for example same asset id in two folders) it returns whichever ref sorts first, not necessarily the set just converted.
**Fix:** Make pack identity `(folder_path, id)`: pass the matched set only when `existing_set.id == pack.id` and `folder_path == pack_folder` (or pass all candidate sets for the folder and let Rust match id); change `addDecalSet` to upsert by `(folder_path, id)` (replace the existing record when the same pack is re-converted, and reject or namespace an id collision in another folder); build the returned ref directly from `outcome.data.decal_set` or filter by both id and source path.

### WR-04: Windows absolute paths are rejected by the manifest reader and are inconsistent across TS/Rust folder comparisons

**File:** `app/src/lib/mceDecalSets.ts:60-68`; `app/src/lib/physicPaintBridge.ts:2995-3006`; `app/src-tauri/src/services/decal_conversion.rs:325-336`
**Issue:** `readAbsolutePath` requires `value.startsWith('/')`, so a manifest written on Windows with `C:\...` paths fails `readMceDecalSet` on reopen with `must be an absolute path`, breaking the clean-break `.mce` round-trip on that platform. Separately, `resolveDecalPackFolder` normalizes `\` to `/` and joins with `/`, while Rust `resolve_pack_folder` returns `PathBuf` and the record's `folder_path` is serialized from `Path::display()` (backslashes on Windows). The `folder_path === folder` comparison in `importDecals` then never matches on Windows, so `existing` is always `null` and the D-04 re-run skip never triggers. The frontend code's explicit backslash normalization shows Windows paths are intended to be supported.
**Fix:** Validate absolute paths with a platform-aware helper (`/^([/\\]|[A-Za-z]:[\\/])/` or an env-aware check) while preserving the verbatim string. For comparisons, use a single path-normalization helper (normalize separators and drive-letter case) rather than raw string equality, or normalize the stored `folder_path` at creation while keeping map paths byte-equal.

### WR-05: `importDecalPacks` replaces the child realm's entire decal-ref registry with only the current batch

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12284-12287`, `12295-12303`; `app/src/stores/imageStore.ts:182-192`
**Issue:** On import success, the Studio calls `imageStore.loadFromLibraryDecalRefs(decalRefs)` with only the refs produced by this import (`importDecals` returns one ref per converted pack, not the library). `loadFromLibraryDecalRefs` is a batch replace of `libraryDecalRefs`, not a merge, so all previously loaded decal refs in the child realm (including those hydrated at launch) are discarded. Normally the subsequent `refreshDecalLibrary` reloads the full list from the main realm, but if that request fails (`!result.ok`), the fallback returns `referencePicker.decalRefs.peek()` — the pre-import listing — while `selectedIds` is set to `[decalIds[0]]` from the import result. That selected id is absent from the returned `decalRefs`, so the auto-selected tile is not in the gallery, `buildConfirmedReferenceIds` filters it out and Confirm emits nothing, and the child store's `libraryDecalRefs` remains a strict subset until the next successful refresh.
**Fix:** Keep the child registry additive or authoritative after the import: either have `applyPhysicPaintImageImportRequest` return the full `imageStore.toMceLibraryDecalRefs()` for decal imports, or merge incoming refs into `libraryDecalRefs` (upsert by id) in a dedicated method; in `refreshDecalLibrary` failure, return the merged list (existing + newly converted) rather than only the pre-import peek, and only auto-select an id known to be present in the refreshed listing.

## Info

### IN-01: Decal refs produce a duplicate asset URL in `resolveReferenceSourceAssetUrls`

**File:** `app/src/stores/physicPaintStore.ts:1000-1014` (see also `app/src/stores/imageStore.ts:307-315`, `61-72`)
**Issue:** `imageStore.getById(ref)` now falls through to `libraryDecalRefs` and `decalSets`, returning a synthetic `ImportedImage` whose `project_path` is `ref.source_path`. `resolveReferenceSourceAssetUrls` pushes `assetUrl(image.project_path)` and then, because the fallback also contains the same decal ref, pushes `assetUrl(decalRef.source_path)` again — the exact same URL twice. The hydration loop tries the same bytes twice on a decode failure and the documented ordering ("imageStore primary, then fallback") is no longer strictly increasing in information.
**Fix:** Deduplicate the returned URLs, or skip the fallback decal entry when `image` was already resolved from the decal registry:
```ts
const url = assetUrl(decalRef.source_path);
if (!urls.includes(url)) urls.push(url);
```

### IN-02: Progress subscription silently swallows listen failures and its callback ignores disposal

**File:** `app/src/lib/decalConversion.ts:60-87`
**Issue:** `subscribeDecalConversionProgress` catches and discards any rejection from the dynamic import / `eventApi.listen` (`.catch(() => undefined)`), so a failed listen means progress can never appear with no signal to the caller. The event callback itself does not check `disposed` (only the post-await install checks it); an event already queued when the disposer runs can still invoke the old listener, and the `unlisten` handle is assigned only after the async listen resolves.
**Fix:** Guard the callback with `if (disposed) return;` and report or log a listen failure (or return a promise / handle that lets the controller show best-effort progress); keep the disposed check after `listen` resolves.

### IN-03: Library failure results are rejected by the result guard, turning named errors into a 15 s timeout (pre-existing, newly load-bearing for decal refresh)

**File:** `app/src/types/physicPaint.ts:3062-3070`; see `app/src/lib/physicPaintBridge.ts:2814-2816`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:12295-12302`
**Issue:** `isPhysicPaintImageLibraryResult` requires `projectDir.length > 0` unconditionally, but `applyPhysicPaintImageLibraryRequest` returns `{ ok: false, projectDir: '', error: 'No project directory is open.' }` (and `'Invalid image library request'`) with an empty `projectDir`. `requestImageLibrary`'s listener validates every incoming payload with that guard, so those failure results are dropped and the request waits the full 15 s before resolving a generic timeout. This predates Phase 65, but `refreshDecalLibrary` now invokes `requestImageLibrary` on the post-import path and falls back to stale refs when it fails, so a named error is hidden behind a timeout.
**Fix:** Make `projectDir` validation conditional on success (`value.ok === false || (typeof value.projectDir === 'string' && value.projectDir.length > 0)`), or have the handler carry the actual `projectDir` (or omit it) consistently in both realms; then the named error reaches `refreshDecalLibrary` immediately.

---

_Reviewed: 2026-12-15T12:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
