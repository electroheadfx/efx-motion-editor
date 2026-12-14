# Phase 65: Reference Source Import & Megascans Decal Conversion - Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 24 (new + modified, incl. tests)
**Analogs found:** 22 / 24 (2 partial/no-analog listed at bottom)

> Source of file list: `65-CONTEXT.md` (D-01..D-17, canonical refs) + `SPECS/v2.2.1/image-projection-decals.md` (PROJ-01/02/11). No RESEARCH.md exists (research disabled).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/src-tauri/src/services/decal_conversion.rs` (NEW) | service | file-I/O + batch transform | `app/src-tauri/src/services/frame_codec.rs` + `services/image_pool.rs` + `services/project_io.rs` | role-match |
| `app/src-tauri/src/commands/decal_conversion.rs` (NEW) | controller (Tauri command) | request-response | `app/src-tauri/src/commands/brush_library.rs` (+ `commands/image.rs`) | role-match |
| `app/src/lib/decalConversion.ts` (NEW) | service/bridge | request-response + event-driven progress | `app/src/lib/brushLibrary.ts` + `lib/ipc.ts` + `lib/physicPaintBridge.ts` | role-match |
| `app/src/lib/mceDecalSets.ts` (NEW, name at discretion) | utility (fail-closed manifest parser) | transform | `app/src/lib/mceAudioSourcePath.ts` | exact |
| `app/src-tauri/src/services/mod.rs` | config | — | add `pub mod decal_conversion;` | exact |
| `app/src-tauri/src/commands/mod.rs` | config | — | add `pub mod decal_conversion;` | exact |
| `app/src-tauri/src/lib.rs` | config | request-response (IPC registration + efxasset protocol) | same file: `generate_handler!`, `mime_for_efxasset_path` | exact |
| `app/src/types/project.ts` | model | persisted manifest | `MceAudioAssetRef` / `MceVideoAssetRef` / `MceProject` | exact |
| `app/src-tauri/src/models/project.rs` | model (Rust mirror) | persisted manifest | `MceAudioAssetRef` + `MceProject.audio_assets` | exact |
| `app/src/stores/imageStore.ts` | store | CRUD | `audioAssets` / `videoAssets` signal block | exact |
| `app/src/stores/projectStore.ts` | store/integration | persisted manifest | `buildMceProject` + `hydrateFromMce` audio/video legs | exact |
| `app/src/lib/physicPaintBridge.ts` | bridge/service | request-response | `applyPhysicPaintImageLibraryRequest` / `applyPhysicPaintImageImportRequest` | exact |
| `app/src/types/physicPaint.ts` | model + wire guards | validation | `PhysicPaintAudioAssetRef`, `isPhysicPaintImageLibraryResult` | exact |
| `app/src/lib/ipc.ts` | bridge | request-response | `importImages` / `ipcBrushLibraryScan` wrappers | exact |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` | component + controller | request-response UI, progress | same file `kind: 'audio'` branch (single-select) | exact (self-analog) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | component wiring | request-response | `sharedPickerPorts`, `referencePicker`, `audioPicker` | exact |
| `app/src/stores/physicPaintStore.ts` | store | resolver | `hydrateReferenceSourceImagesFromLibrary` | exact |
| `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` | hook/provider | launch hydration | lines 201-226 library + hydrate legs | exact |
| `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` | controller | read-only display | `resolveFilename` port + source facts | role-match |
| `app/src/stores/efxPaintStore.ts` | store | mutation | `setPhotoReferenceSource` / `_isValidSourceRefs` | role-match (likely no change) |
| `app/src/lib/mceFieldContract.test.ts` | test | contract | existing `expectMemberKeys` blocks | exact |
| `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` | test | controller tests | existing mock-signals harness | exact |
| `app/src/lib/physicPaintBridge.test.ts` (+ `bridge/physicsPaintBridgeTransport.test.ts`) | test | handler tests | existing apply-handler tests | exact |
| `app/src/stores/projectStore.test.ts` | test | manifest round-trip | `video_assets` disk-ref pins (lines 442-612) | exact |

---

## Pattern Assignments

### `app/src-tauri/src/services/decal_conversion.rs` (NEW — service, file-I/O + transform)

**Analog A (lossless WebP one-shot encode): `app/src-tauri/src/services/frame_codec.rs`**

Imports / codec seam (lines 1-13):
```rust
pub trait FrameCodec: Send + Sync {
    fn encode_rgba(&self, rgba: &[u8], width: u32, height: u32) -> Result<Vec<u8>, String>;
    fn decode_rgba(&self, bytes: &[u8]) -> Result<(u32, u32, Vec<u8>), String>;
}
pub struct WebPLosslessCodec;
```

One-shot highest-effort lossless profile (lines 42-69, `encode_mask_webp` — the profile D-09 wants: deterministic, lossless, `exact` alpha):
```rust
let mut config = webp::WebPConfig::new().map_err(|_| "failed to init WebP config".to_string())?;
config.lossless = 1;
// `exact`: keep the RGB bytes verbatim even where alpha is 0, so the
// stored stream is the mask and nothing else.
config.exact = 1;
config.alpha_compression = 0;
config.quality = 100.0;
config.method = 6;
webp::Encoder::from_rgba(&rgba, EDGE, EDGE).encode_advanced(&config)
```
Note: the hot-path `WebPLosslessCodec::encode_rgba` (lines 187-225) uses `quality=50.0, method=0`, plus a trivial-payload retry (lines 213-222) because Apple ImageIO rejects the ~34B method-0 uniform stream. The converter is one-shot (like `encode_mask_webp`) but its output IS decoded by Apple ImageIO (`sips` oracle, D-09) — so keep the trivial-payload/Apple-decodable guard from lines 185-186, 213-222. Also reuse `parse_webp_dimensions` (lines 78-147) for tests/verification.

Decode + RGB→RGBA expand (lines 227-248) — the converter reads JPEG maps from the `image` crate (`image::ImageReader`, see below), not WebP: like `services/image_pool.rs` lines 83-88:
```rust
let img = ImageReader::open(&dest)
    .map_err(|e| format!("Failed to open image: {}", e))?
    .with_guessed_format()
    .map_err(|e| format!("Failed to detect format: {}", e))?
    .decode()
    .map_err(|e| format!("Failed to decode image: {}", e))?;
```

**Analog B (per-file fail-closed error strings): `app/src-tauri/src/services/image_pool.rs`**

Signature + validation + result seam (lines 32-63):
```rust
pub fn process_image(source_path: &str, project_dir: &str) -> Result<ImportedImage, String> {
    let source = Path::new(source_path);
    if !source.exists() { return Err(format!("File not found: {}", source_path)); }
    ...
    return Err(format!("Unsupported format: .{}. Supported: JPEG, PNG, TIFF", ext));
```
Error handling idiom throughout: `Result<T, String>` with `map_err(|e| format!("...: {}", e))` — named error strings that the picker surfaces verbatim (D-03 fail-closed). Tests live in-module at the bottom (`#[cfg(test)] mod tests`, lines 126-232) using `std::env::temp_dir().join(...)`.

**Analog C (atomic staging + directory move): `app/src-tauri/src/services/project_io.rs`**

Atomic write (temp + fsync + rename, lines 45-95):
```rust
let tmp_path = file_path.with_extension(format!("{}.tmp", ...ext));
let mut temp_file = File::create(&tmp_path)...;
temp_file.sync_all()...;
fs::rename(&tmp_path, file_path)...;
// + parent dir sync_all()
```
Move-file helper for `original_quixel_files/` (lines 175-185 — rename with cross-volume copy+delete fallback):
```rust
fn move_file(src: &Path, dst: &Path) -> Result<(), String> {
    match fs::rename(src, dst) {
        Ok(()) => Ok(()),
        Err(_) => {
            fs::copy(src, dst).map_err(|e| format!("Copy failed: {e}"))?;
            fs::remove_file(src).map_err(|e| format!("Remove after copy failed: {e}"))?;
            Ok(())
        }
    }
}
```
D-05 atomic contract: stage outputs under temp names → on success rename into place and move originals → on cancel/failure delete partial outputs and leave originals/None manifest record. The `write_atomically` helper lives in `services/efx_paint_media.rs` (grep line 333); either mirror `project_io.rs` or factor the same idiom.

Converter-specific notes (no analog exists for these — follow spec):
- JSON `maps[]` parse + `colorSpace` per map (D-08 recorded, not baked).
- PBR set: Diffuse/Specular/Gloss/AO/Normal + one `_Height` (Bump + Displacement recentred, fallback single, D-07).
- Every output is RGBA with A = decal opacity mask (straight, D-06).
- Naming from source basename + role (`xflqebws_4K_Diffuse.webp`, D-11).
- Determinism: pure function of decoded pixels; re-run detection (D-04) belongs here or in the command — decide key at planning.

---

### `app/src-tauri/src/commands/decal_conversion.rs` (NEW — Tauri command, request-response)

**Analog: `app/src-tauri/src/commands/brush_library.rs` (JSON-arg `#[tauri::command(async)]`)**

Command conventions (lines 665-700):
```rust
#[tauri::command(async)]
pub fn brush_library_delete(digest: String) -> Result<(), String> {
    let _guard = lock_library();
    delete_library_entry_at(&library_root(), &digest)
}

#[tauri::command(async)]
pub fn brush_library_write(request: Request) -> Result<BrushLibraryEntry, String> {
    let body: BrushLibraryWriteBody = match request.body() {
        InvokeBody::Json(value) => serde_json::from_value(value.clone())
            .map_err(|error| format!("brush_library_write: invalid body: {error}"))?,
        _ => return Err("brush_library_write: expected a JSON body ...".to_string()),
    };
    ...
}
```
For a path-bearing one-shot file job the simpler shape is plain JSON args like `brush_library_set_rotation(digest: String, texture_rotation: i32) -> Result<BrushLibraryEntry, String>` (lines 732-739). The `Request`/header/raw-body shape (also in `commands/studio_script_snapshot.rs` lines 10-16, `commands/frame_codec.rs` lines 50-72) is only needed when raw bytes cross the boundary — the decal converter takes a **path** (the `<id>.json`), so plain JSON args suffice.

**Heavy-work off the main thread: `app/src-tauri/src/commands/image.rs` lines 38-72** — `#[command] pub async fn import_images(...)`:
```rust
let result = tauri::async_runtime::spawn_blocking(move || {
    let mut imported = Vec::new();
    let mut errors = Vec::new();
    for path in &paths { match image_pool::process_image(path, &project_dir) { ... } }
    ImportResult { imported, errors }
})
.await
.map_err(|e| format!("Import task failed: {}", e))?;
Ok(result)
```
The decal converter is CPU-heavy (decode 9 JPEGs at 4K + 6 WebP lossless encodes, 4K each) — use `#[tauri::command(async)]` (thread pool) or `spawn_blocking` like `import_images`. Progress: emit Tauri events from the command (`app_handle.emit(...)`; precedent `lib.rs` line 589 `app_handle.emit("opened", paths)`) — D-02 wants an inline progress bar.

**Registration:**
- `app/src-tauri/src/commands/mod.rs` — add `pub mod decal_conversion;` (list at lines 1-12).
- `app/src-tauri/src/services/mod.rs` — add `pub mod decal_conversion;` (lines 1-10).
- `app/src-tauri/src/lib.rs` `generate_handler![...]` (starts ~line 930; `image::import_images` at line 961) — add the new command entries there.

---

### `app/src/lib/ipc.ts` (MODIFY — invoke wrapper)

**Analog: safeInvoke + `importImages` (lines 19-31, 1147-1150) and brush wrappers (lines 848-910):**
```ts
export type Result<T, E = string> =
  | { ok: true; data: T }
  | { ok: false; error: E };

export async function safeInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<Result<T>> {
  try {
    const data = await invoke<T>(cmd, args);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export async function importImages(paths: string[], projectDir: string): Promise<Result<ImportResult>> {
  return safeInvoke<ImportResult>('import_images', { paths, projectDir });
}
```
Add one wrapper per new command (`safeInvoke<DecalConversionResult>('convert_decal_pack', { jsonPath })` or similar); for base64 response fields follow `ipcBrushLibraryDecode` (lines 897-910, `base64ToBytes` conversion). Progress events: `@tauri-apps/api/event` `listen` (see `physicPaintBridge.ts` eventConstants/emit patterns below), not ipc.ts — or a callback param passed by the caller.

---

### `app/src/lib/decalConversion.ts` (NEW — orchestration seam)

**Analog: `app/src/lib/brushLibrary.ts` (header lines 1-27)** — the renderer's single orchestration seam over a Rust service (scan → validate → store replace → publish once). Keep the converter's TS entry minimal: call the ipc wrapper, expose a progress subscription, return the converted decal set record (or a discriminated fail result). If progress comes over the Tauri event bus, mirror the event-pair lifecycle in `physicPaintBridge.ts` (`requestImageLibrary` lines 3016-3042: `listen` → `window.setTimeout` 15 s → `emitTo` → await, `unlisten?.()` in `finally`).

**Fail-closed manifest parser `app/src/lib/mceDecalSets.ts`** — mirror `app/src/lib/mceAudioSourcePath.ts` lines 21-60:
```ts
function isPlainRecord(value: unknown): value is Record<string, unknown> { ... }
function readDeclaredSourcePath(record: unknown, label: string): string {
  if (!isPlainRecord(record)) throw new Error(`${label}: expected a record.`);
  if ('relative_path' in record) throw new Error(`${label}: retired key relative_path is not accepted; ...`);
  const sourcePath = record.source_path;
  if (typeof sourcePath !== 'string' || sourcePath.length === 0)
    throw new Error(`${label}: source_path must be a non-empty string.`);
  return sourcePath;
}
export function readMceAudioSourcePath(record: unknown, label: string): string { ... }
```
D-13 decal set record = id, absolute folder path, Diffuse + companion map paths, per-map `colorSpace`, thumbnail path — parse fail-closed exactly like the audio/video load doors.

---

### `app/src-tauri/src/models/project.rs` + `app/src/types/project.ts` (MODIFY — manifest model, dual-language)

**Analog (Rust): `MceProject.audio_assets` lines 26-35 + `MceAudioAssetRef` lines 84-92:**
```rust
#[serde(default, skip_serializing_if = "Vec::is_empty")]
pub audio_assets: Vec<MceAudioAssetRef>,
...
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MceAudioAssetRef {
    pub id: String,
    pub name: String,
    pub source_path: String,
}
```
**Analog (TS): `app/src/types/project.ts` lines 13-76 (`MceProject`), 256-270 (`MceAudioAssetRef`/`MceVideoAssetRef`):**
```ts
audio_assets?: MceAudioAssetRef[];
video_assets?: MceVideoAssetRef[];
export interface MceAudioAssetRef {
  id: string;
  name: string;
  source_path: string;
}
```
Add the new root key (e.g. `decal_sets?: MceDecalSet[]`, name at discretion — D-13) plus `MceDecalSet` (+ nested per-map `colorSpace` shape). Rules:
- Rust: `#[serde(default, skip_serializing_if = "Vec::is_empty")]`; snake_case field names unless the wire key is camelCase, in which case `#[serde(rename = "...")]` (precedent `formatVersion`, `paperSeed`).
- TS: omit-when-empty if following `brushResponses` (projectStore lines 498-503), or always-emit like `audio_assets` — pick one and mirror.
- **Rust struct literals must all gain the field** (`MceProject { ... }` at `commands/project.rs:59` and `services/project_io.rs:289, 613, 664, 720, 936`), otherwise the crate won't compile. Add a round-trip pin in `project_io.rs` (`test_save_and_open_roundtrip` lines 248+).
- Library-ref variant (D-15, `MceImageRef`-shaped with id + absolute `source_path`, NO copy) — decide whether this is a field on the decal set record or a sibling ref type; whatever you add must be declared BOTH sides and is not copied into `.mce` images.

**Field-diff contract test: `app/src/lib/mceFieldContract.test.ts`**
- Parser reads both surfaces automatically (lines 29-99).
- The exhaustive `MceProject` key list at lines 423-429 MUST gain the new key:
```ts
expectMemberKeys('MceProject', [
  'version', 'name', 'fps', 'width', 'height', 'created_at', 'modified_at',
  'sequences', 'images', 'audio_assets', 'video_assets', 'audio_tracks',
  'motion_blur', 'efx_paint_documents', 'formatVersion', 'projectId', 'efxPaint',
  'brushResponses',
]);
```
- Add a `describe('Phase 65 decal set ...')` block modeled on Phase 64 (`expectMemberKeys('MceDecalSet', [...])`, lines 463-476); if a member is declaration-class only add `#[allow(dead_code)]` like lines 432-477. Never add an `ALLOWED_ONE_LANGUAGE` entry (lines 122-124, pinned at 402-408, 439-445).

---

### `app/src/stores/imageStore.ts` (MODIFY — decal set store)

**Analog: `audioAssets` block (lines 24-28, 37, 51, 117-125, 145-149, 228-250):**
```ts
export interface AudioAsset { id: string; name: string; path: string; }
const audioAssets = signal<AudioAsset[]>([]);
addAudioAsset(asset: AudioAsset) {
  if (audioAssets.value.some((existing) => existing.id === asset.id)) return;
  audioAssets.value = [...audioAssets.value, asset];
  _markDirty?.();
},
loadFromMceAudioAssets(refs: readonly unknown[]) {
  const loaded = refs.map((ref) => {
    const sourcePath = readMceAudioSourcePath(ref, 'audio_assets[]');
    const record = ref as {id: unknown; name: unknown};
    return { id: String(record.id ?? ''), name: String(record.name ?? ''), path: sourcePath };
  });
  batch(() => { audioAssets.value = loaded; });
},
toMceAudioAssets(): MceAudioAssetRef[] {
  return audioAssets.value.map((asset) => ({ id: asset.id, name: asset.name, source_path: asset.path }));
},
```
Add `decalSets` signal + `addDecalSet` / `loadFromMceDecalSets` (fail-closed parser from `mceDecalSets.ts`) / `toMceDecalSets` / clear in `reset()` (lines 312-323), compare-then-write.
**Caution:** `loadFromMceImages` (lines 207-222) always joins `projectRoot` to `relative_path` (`project_path: `${root}/${ref.relative_path}``). A library-style decal ref carrying an absolute path must NOT go through that join — either keep it in `decalSets` with explicit absolute paths or add a separate non-joining loader. `updateProjectPaths` (lines 303-309) must never rewrite disk-reference paths (comment lines 301-302).

---

### `app/src/stores/projectStore.ts` (MODIFY — manifest emit + hydrate)

**Analog: `buildMceProject` return (lines 449-460) and `hydrateFromMce` (lines 529-534):**
```ts
images: imageStore.toMceImages(projectRoot),
audio_assets: imageStore.toMceAudioAssets(),
video_assets: imageStore.toMceVideoAssets(),
...
imageStore.loadFromMceImages(project.images, projectRoot);
imageStore.loadFromMceAudioAssets(project.audio_assets ?? []);
imageStore.loadFromMceVideoAssets(project.video_assets ?? []);
```
Add `decal_sets: imageStore.toMceDecalSets()` (or omit-when-empty spread like `brushResponses`, lines 498-503) and `imageStore.loadFromMceDecalSets(project.decal_sets ?? [])` in `hydrateFromMce`.

Test pins to copy: `app/src/stores/projectStore.test.ts` `video_assets` disk-reference block (lines 442-612: emit-verbatim, hydrate-verbatim with no projectRoot join, reader unit, dedupe pin).

---

### `app/src/lib/physicPaintBridge.ts` + `app/src/types/physicPaint.ts` (MODIFY — listing + conversion channel)

**Analog: image-library pair. Event constants (lines 148-160):**
```ts
export const PHYSIC_PAINT_IMAGE_LIBRARY_REQUEST_EVENT = 'physic-paint:image-library-request';
export const PHYSIC_PAINT_IMAGE_LIBRARY_RESULT_EVENT = 'physic-paint:image-library-result';
export const PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT = 'physic-paint:image-import-request';
export const PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT = 'physic-paint:image-import-result';
```
State ports + handler (lines 2798-2820):
```ts
export interface PhysicPaintImageLibraryStatePorts {
  readonly getImages: () => MceImageRef[];
  readonly getProjectDir: () => string;
  readonly getAudioAssets?: () => PhysicPaintAudioAssetRef[];
}
export function applyPhysicPaintImageLibraryRequest(value: unknown, state): PhysicPaintImageLibraryResult {
  const request = isPhysicPaintImageLibraryRequest(value) ? value : null;
  ...
  if (request.kind === 'audio') {
    return { operationId, ok: true, images: [], projectDir, audioAssets: state.getAudioAssets?.() ?? [] };
  }
  return { operationId, ok: true, images: state.getImages(), projectDir };
}
```
Production wiring of the optional listing (lines 3057-3071 `installPhysicPaintImageLibraryListener`):
```ts
const state: PhysicPaintImageLibraryStatePorts = {
  getImages: () => imageStore.toMceImages(projectStore.dirPath.value ?? tempProjectDir.value ?? ''),
  getProjectDir: () => projectStore.dirPath.value ?? tempProjectDir.value ?? '',
  getAudioAssets: () => imageStore.audioAssets.value.map((asset) => ({ id: asset.id, name: asset.name, sourcePath: asset.path })),
};
```
Import handler with per-kind branch (lines 2846-2883) and the disk-reference registration inside `createPhysicPaintImageImportStatePorts` (lines 2906-2933) — the closest template for a decal JSON import path:
```ts
const existing = imageStore.audioAssets.value.find((asset) => asset.path === filePath);
if (existing) { refs.push({ id: existing.id, ... }); continue; }
const asset = { id: crypto.randomUUID(), name: filename, path: filePath };
imageStore.addAudioAsset(asset);
```
Consumer request lifecycle: `requestImageLibrary` / `requestImageImport` (lines 3016-3042, 3097-3122) — 15 s timeout, `operationId` correlation, `isPhysicPaintImageLibraryResult` guard, `try/finally` unlisten.

**Wire guards (`app/src/types/physicPaint.ts`)** — note every guard uses `hasOnlyKeys` (fail-closed): adding a field to `PhysicPaintImageLibraryResult` (or a new sibling list like `decalSets`) REQUIRES updating the guard key array or every response is rejected:
```ts
export interface PhysicPaintImageLibraryResult {
  operationId: string;
  ok: boolean;
  images: MceImageRef[];
  projectDir: string;
  audioAssets?: PhysicPaintAudioAssetRef[];
  error?: string;
}
export function isPhysicPaintImageLibraryResult(value: unknown): value is PhysicPaintImageLibraryResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'images', 'projectDir', 'audioAssets', 'error'])) return false;
  ...
}
```
Also `isMceImageRef` (lines 3007-3019) uses `hasOnlyKeys` with exactly the 7 MceImageRef keys; `isGalleryKind` (lines 3021-3024) accepts only `undefined | 'image' | 'audio'` — extending `kind` or the listing shape requires updating these. New ref guard mirrors `isPhysicPaintAudioAssetRef` (lines 3026-3032). Import-request caps at lines 3060-3078 (count/length) — apply same caps to any new path payload.

---

### `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` (MODIFY — picker controller + view)

This file is its own best analog. Key sections:

Status/ports/controller (lines 30-53, 72-167):
```ts
export type BackgroundAssetPickerStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string };
export type BackgroundAssetPickerKind = 'image' | 'audio';
```
Single-select precedent (lines 104-116, `kind === 'audio'`):
```ts
if (kind === 'audio') {
  selectedIds.value = current.length === 1 && current[0] === imageId ? [] : [imageId];
  return;
}
```
Import + refresh (lines 124-150): `openDialog` → `importFiles(paths, dir)` → `refreshLibrary()` / `refreshAudioLibrary()` in place, errors to `status`.
Confirm emit (lines 189-197 `buildConfirmedAudioIds`) + view `handleConfirm` (lines 249-259) + `entries` unification (lines 263-265) + tile render (lines 302-335; thumbnail via `assetUrl(`${props.projectDir}/${image.thumbnail_relative_path}`)` line 320) + footer Confirm disabled on `props.selectedIds.length === 0` (lines 339-353).

Required changes for Phase 65:
- Reference picker becomes **single-select** (D-16) — mirror the `kind === 'audio'` branch; `buildConfirmedAudioIds` shape already emits exactly one id. Existing saved sequences still render (`sourceFrameRefs` string[] untouched).
- Import accepts `<id>.json` pack → progress state inline in the picker (D-02) → refresh → **auto-select the Diffuse tile** (D-17). Add a progress status variant (or a `progress` signal) and render a progress bar. Precedent markup in `app/src/components/physic-paint/view/WatercolorTipImportDialog.tsx` lines 148-172:
```tsx
<div role="progressbar" aria-label="Import progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} ...>
  <div style={{ width: `${percent}%`, ... }} />
</div>
```
(or the native `<progress max value>` used in `PhysicsPaintPlayScriptDialog.tsx` lines 518-528).
- Decal tile thumbnail comes from an absolute path via `assetUrl` (D-14); tile grid currently expects `projectDir/relative_path` — decal rows need an absolute path resolver (entries shape is generic `{id, name}` so adding a `thumbnailUrl` per entry is the small change).
- New ports (all optional so `image`/`audio` callers are unaffected): e.g. `convertDecalPack` or extend `importFiles` result; keep fail-closed errors (D-03) into `status.kind === 'error'`; cancel/failure returns to idle (D-05).
- Signals-only (`useSignal`/`useComputed`, no `useState`, no render-body signal writes) — see `efx-preact-reactivity`.

Test harness to extend: `BackgroundAssetPickerView.test.ts` lines 1-63 (mocks `@preact/signals` `useSignal`/`useComputed`, `createPorts`), plus source-contract `describe` blocks (lines 205, 260, 314).

---

### `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (MODIFY — picker wiring)

**Analog: `sharedPickerPorts` (lines 12232-12255), controller instances (12256-12273), confirm handlers (12386-12417, 12497-12520), render props (13109-13137).**

Ports + dialog filter (lines 12242-12253):
```ts
importFiles: async (paths: string[], _projectDir: string) => {
  const result = await requestImageImport(paths);
  if (!result.ok) throw new Error(result.error ?? 'Image import failed');
},
openDialog: async () => {
  const selected = await openNativeImageDialog({
    multiple: true,
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'tiff', 'tif', 'heic', 'heif'] }],
  });
  if (!selected) return null;
  return Array.isArray(selected) ? selected : [selected];
},
```
Audio mode differs only in kind/filter/refresh (lines 12497-12520) — reference picker's single-select + `.json` filter (D-01) follows that same split (add `'json'` for the reference picker's dialog or a separate decal-aware filter; note the same controller is shared with background picker — don't break background import).
`handleConfirmReferencePicker` (lines 12386-12417): `setPhotoReferenceSource(layerId, sortedIds)` → `rotoMoveHistory.recordBackgroundEdit(result.descriptor)` → `hydrateReferenceSourceImagesFromLibrary(accepted, pickerFallback)` → `referencePicker.cancel()`. After conversion, auto-select Diffuse + `handleConfirmReferencePicker([diffuseId])`-equivalent single id path (D-17) — Confirm stays the user's one click.
Refresh closure uses `mergeImageLibraries(result.images, studioImages)` (lines 724-728) — decal listing must flow through the same merged listing or a sibling list.
Photo reference modal source-facts filename resolver (lines 7854, 7903): `imageStore.getById(sourceRef)?.original_path` — decal Diffuse refs share the id space, so register them where `getById` or an equivalent resolver finds them.

---

### `app/src/stores/physicPaintStore.ts` (MODIFY — reference source resolver)

**Analog: `hydrateReferenceSourceImagesFromLibrary` (lines 998-1016) + `registerReferenceSourceImage` (752-758) + `_resolveReferenceSourceImage` (2335-2343) + `getReferenceSourceFrameVerdict` (4168-4172).**

Resolver to extend for library-style decal refs (absolute `source_path`, no copy, same id space):
```ts
export function hydrateReferenceSourceImagesFromLibrary(document, fallback?) {
  return hydrateReferenceSourceImages(document, {
    resolveAssetUrls: (ref) => {
      const urls: string[] = [];
      const image = imageStore.getById(ref);
      if (image) urls.push(assetUrl(image.project_path));
      if (fallback) {
        const pickerImage = fallback.images.find((candidate) => candidate.id === ref);
        if (pickerImage) urls.push(assetUrl(`${fallback.projectDir}/${pickerImage.relative_path}`));
      }
      return urls;
    },
    decodeBytes: _decodeEfxAssetBytes,
    register: registerReferenceSourceImage,
  });
}
```
Hydration tries each candidate URL until one decodes (lines 979-987) — a decal ref just supplies the absolute path URL. Missing → `missing[]` → existing missing state (PROJ-11/D-15).
`registerReferenceSourceImage` compare-before-write + bump `physicPaintVersion` (lines 752-758).
D-09 note: `_decodeEfxAssetBytes` caps at 2048 px (lines 885-900, `Math.min(1, 2048 / longest)`) — must NOT re-downscale the decal source at stamp time (carried into Phase 66; don't silently rely on the cap for decal correctness, document the flag).

---

### `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` (MODIFY — launch hydration)

**Analog lines 194-226:** launch pulls `requestImageLibrary()` then `imageStore.loadFromMceImages(library.images, library.projectDir)`, builds `launchLibrary = { images, projectDir }`, then fires `hydrateBackgroundSourceImagesFromLibrary` and `hydrateReferenceSourceImagesFromLibrary` with the fallback. Decal sets must also be loaded/available before that hydration so a reopened project resolves its decal Diffuse ref. Follow the same ordering (library load → register → hydrate) and pass the decal listing into the resolver/fallback.

---

### `app/src/stores/efxPaintStore.ts` (MODIFY? likely no change — verify)

**Analog: `setPhotoReferenceSource` (lines 1277-1334), `_isValidSourceRefs` (lines 650-653):**
```ts
function _isValidSourceRefs(refs: readonly string[]): boolean {
  return refs.length > 0 && refs.every((ref) => typeof ref === 'string' && ref.trim().length > 0);
}
```
Refs are opaque non-empty strings; a library-style decal ref id passes as-is. `_sameSourceRefs` (lines 1229-1232), revision bump + undo descriptor remain unchanged. Only touch if the ref wire shape stops being a string[].

---

### `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` (MODIFY? small)

**Analog: `resolveFilename` port + source facts (lines 44-57, 113-122):**
```ts
sourceCount: number;
filenames: string[];
// filenames = track.sourceFrameRefs.map((ref) => resolveFilename(ref)).filter(Boolean)
```
Studio's default resolver is `imageStore.getById(sourceRef)?.original_path` (PhysicsPaintStudio 7854/7903). For decal refs to show their filename in the chip tooltip, the decal ref must resolve through that lookup (or the port must learn decal sets). Chip copy `{sourceCount} image(s)` + `PhysicsPaintPhotoReferenceDialog.tsx` lines 241-252 unchanged otherwise (Phase 66 adds Paint).

---

## Shared Patterns

### 1. Dual-language .mce manifest law (TS + Rust, same change)
**Source:** `app/src/lib/mceFieldContract.test.ts` (parser lines 29-99, `expectMemberKeys` lines 154-167, exhaustive `MceProject` list lines 423-429; Rust mirror `app/src-tauri/src/models/project.rs` lines 26-35, 84-102, 432-477).
**Apply to:** `types/project.ts`, `models/project.rs`, `mceFieldContract.test.ts`, `imageStore.ts`, `projectStore.ts`.
- New root key needs `#[serde(default, skip_serializing_if = "Vec::is_empty")]` (or `Option<...>` + rename) Rust-side, TS-side optional or always-emitted, and the contract test's literal key list updated.
- Rust `MceProject { ... }` literals: `commands/project.rs:59`, `services/project_io.rs:289, 613, 664, 720, 936`.
- `#[serde(rename = "camelKey")]` when wire shape is camelCase; avoid snake_case drift (see Phase 64-21 test lines 495-502).

### 2. Disk-reference law (absolute paths, never copied)
**Source:** `app/src/lib/mceAudioSourcePath.ts` (lines 1-19, 35-60); `imageStore.ts` `loadFromMceAudioAssets`/`toMceAudioAssets` (228-250); `physicPaintBridge.ts` audio registration (2906-2933); `projectStore.test.ts` video disk-ref pins (442-612).
**Apply to:** decal set manifest record, Diffuse ref, converted output paths, thumbnail path (all absolute, verbatim, no projectRoot join, never rewritten on project move).

### 3. Fail-closed wire guards + gallery listing guards
**Source:** `app/src/types/physicPaint.ts` `isPhysicPaintImageLibraryResult` (3043-3050), `isPhysicPaintImageImportResult` (3080-3087), `isPhysicPaintAudioAssetRef` (3026-3032), `isMceImageRef` (3007-3019), caps (3060-3078).
**Apply to:** any added field/list on the library/import result or request (`hasOnlyKeys` rejects unknown keys — update the key arrays in the SAME change); new ref type gets its own total guard.

### 4. Fail-closed named errors (no partial writes)
**Source:** `image_pool.rs` (`Result<T, String>` + `map_err` naming, lines 32-55); `project_io.rs` atomic temp+rename (45-95) and `move_file` (175-185); picker `status.kind === 'error'` (`BackgroundAssetPickerView.tsx` 145-149, 268, 288-291).
**Apply to:** converter (missing/malformed JSON or map → named error, zero writes, originals unmoved — D-03), staged outputs + cancel cleanup (D-05), picker status copy.

### 5. Lossless WebP encode profile + Apple decodability
**Source:** `services/frame_codec.rs` `encode_mask_webp` (42-69, highest-effort `exact`/`lossless`/`method 6`), `WebPLosslessCodec::encode_rgba` (187-225, trivial-payload retry for Apple ImageIO), `parse_webp_dimensions` (78-147).
**Apply to:** all 6 converted maps + the Diffuse thumbnail (`.webp`, D-09/D-14). Verify with `sips` per D-09.

### 6. efxasset protocol serves absolute paths — but `.webp` is MISSING from the MIME allowlist
**Source:** `app/src-tauri/src/lib.rs` `mime_for_efxasset_path` (482-501 — has jpg/png/tiff/heic/video/audio, **no `webp`**), `resolve_efxasset_path` (517-533), `efxasset_allowed_roots` (540-559: app_data, resource, $HOME, `/Volumes`, `/tmp`, `/private`), protocol registration (761-808). `assetUrl` in `app/src/lib/ipc.ts` lines 33-40.
**Apply to:** gallery Diffuse thumbnail via `assetUrl(absolutePath)` (D-14) and any `assetUrl`-served converted map. **Must add `"webp" => Some("image/webp")` to `mime_for_efxasset_path`** or the converted `.webp` thumbnail is rejected 403 (`UnsupportedExtension`). Sample pack under `/Volumes/...` is inside the allowed roots; a pack outside them would 403.

### 7. Picker bridge pair (request/result over Tauri events)
**Source:** `physicPaintBridge.ts` event constants (148-160), lifecycle (2966-3042, 3097-3122), listeners (3044-3087, 3124-3156), state ports (2798-2803, 2833-2844, 2898-2935).
**Apply to:** decal conversion trigger (if main-realm) and listing refresh; keep `operationId` correlation + 15 s timeout + guard validation + `try/finally` unlisten. Main-realm authority: imports/conversions that write manifest/store records must run in the main realm (`applyPhysicPaintImageImportRequest` precedent, lines 2822-2883).

### 8. Signals-only Preact + progress widgets
**Source:** `BackgroundAssetPickerView.tsx` (useSignal/useComputed only; comment lines 16-18); `WatercolorTipImportDialog.tsx` lines 148-172 (`role="progressbar"` + fill div); `PhysicsPaintPlayScriptDialog.tsx` lines 518-528 (`<progress>`).
**Apply to:** picker progress bar (D-02) and single-select state (D-16). No `useState`, no render-body signal writes, identity-stable effect deps (`efx-preact-reactivity`).

### 9. Rust command + registration conventions
**Source:** `commands/brush_library.rs` (665-739), `commands/image.rs` (38-72), `commands/studio_script_snapshot.rs` (10-16, 124+), `services/efx_paint_media.rs` (write_atomically), `lib.rs` `generate_handler![]` (~930-1010), `services/mod.rs` + `commands/mod.rs`.
**Apply to:** new `decal_conversion` command module + service module + registration; `#[tauri::command(async)]` (or `spawn_blocking` for the 4K encode loop); emit progress events with `app_handle.emit(...)`.

### 10. Test conventions
- TS: `vitest run` (`app/package.json` scripts), test beside module (`*.test.ts`); controller tests mock `@preact/signals` (`BackgroundAssetPickerView.test.ts` 20-29); source-contract `readFileSync` scans used in `PhysicsPaintStudio.test.ts` / `BackgroundAssetPickerView.test.ts`; pure handler tests use injected state ports (`physicPaintBridge.test.ts`); manifest round-trip pins in `projectStore.test.ts`; Rust-text contract in `mceFieldContract.test.ts` (no Rust toolchain needed).
- Rust: `#[cfg(test)] mod tests` at bottom of the module, `std::env::temp_dir().join(format!("...-{}", uuid))` fixtures + cleanup (`frame_codec.rs` 251+, `image_pool.rs` 126-232, `efx_paint_media.rs` 906+).
- Contract/tripwire tests that will fail on the new field until updated: `mceFieldContract.test.ts`; any `hasOnlyKeys` wire-guard tests in `types/physicPaint.test.ts` (add coverage for the new guard/field).

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Megascans pack parser + Bump/Displacement Height combination inside `services/decal_conversion.rs` | service (pure transform) | transform | No Quixel/JSON `maps[]` parser exists anywhere (`grep -ri "megascans\|quixel"` hits only `SPECS/v2.2.1/`); use spec §4 table + CONTEXT specifics (Bump ~0.5-centred → `v − 0.5`; Displacement normalized → needs neutral plane + normalization; weights stay q9/Phase 68) |
| Decal pack progress event stream (converter → picker) | event-driven | pub-sub | No incremental-progress command→UI channel exists; nearest patterns are Tauri `app_handle.emit` (`lib.rs` 589) + event `listen` (`physicPaintBridge.ts` 3016-3042) and the local `<progress>` widgets (WatercolorTipImportDialog 148-172) |

---

## Metadata

**Analog search scope:** `app/src-tauri/src/{services,commands,models}`, `app/src/{lib,types,stores}`, `app/src/components/physic-paint/{view,hooks}`, `app/src/efx-paint/document`
**Files scanned:** ~40 reads/greps (anchors + analogs + tests)
**Pattern extraction date:** 2026-12-14
