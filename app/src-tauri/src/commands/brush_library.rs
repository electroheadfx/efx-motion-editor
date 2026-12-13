//! Machine-level brush-texture library (quick 261116-inu / spec 04).
//!
//! Textures are a MACHINE resource, not app content and not project content:
//!
//! ```text
//! root    = <home>/.config/efx-motion/brushes/   (same convention as commands/config.rs)
//! files   = <sha256>.webp                        (content-addressed, lossless, exactly 512×512)
//! index   = catalog.json                         ({ version: 1, entries: [...] })
//! row     = one per digest                       (re-importing the same bytes selects the row)
//! ```
//!
//! TRUST BOUNDARY (T-01 / T-07): the renderer sends mask BYTES and opaque
//! DIGESTS only — never a path. Every digest crossing this boundary is
//! validated as exactly 64 lower-case hex characters before it can become a
//! filename or a map key, every filename is `format!("{digest}.webp")` inside
//! the fixed HOME-derived root, and every read/write/delete rejects a symlinked
//! target. All IO is Rust-owned (the package/cache scope law).
//!
//! ATOMICITY (T-03): every `catalog.json` rewrite goes through
//! `services::script_library::atomic_write_bytes` (create-new temp, write,
//! sync, rename, parent fsync, temp cleanup). A failed write leaves the
//! previous catalog intact.
//!
//! SINGLE-FLIGHT: write / decode / rotation / delete serialise behind one
//! mutex so two imports can never interleave a catalog rewrite.

use crate::services::efx_paint_media::digest_bytes;
use crate::services::frame_codec::{
    decode_mask_webp, encode_mask_webp, parse_webp_dimensions, BRUSH_MASK_BYTES, BRUSH_MASK_EDGE,
};
use crate::services::script_library::{atomic_write_bytes, decode_base64, reject_symlink};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard, OnceLock};
use tauri::ipc::{InvokeBody, Request};

/// `catalog.json`'s format version. Independent of the AQTL binary version.
pub const BRUSH_LIBRARY_CATALOG_VERSION: u32 = 1;

/// `clones.json`'s format version (quick 261212-p1x). Independent of the
/// catalog version and of the AQTL binary version.
pub const BRUSH_LIBRARY_CLONES_VERSION: u32 = 1;

/// Upper bound on the clone rows one scan returns — the manifest is machine
/// content, so a hostile document is truncated, never trusted whole (T-02).
const MAX_CLONE_ENTRIES: usize = 4096;

/// The highest clone variant: the four flips 0..=3 (identity / H / V / HV).
const MAX_CLONE_VARIANT: u32 = 3;

/// Upper bound on a readable `catalog.json` — a bounded parse (T-06).
const MAX_CATALOG_BYTES: u64 = 4 * 1024 * 1024;

/// Upper bound on a stored mask file. A 512x512 lossless alpha WebP is a few
/// tens of KB; this keeps a swapped-in multi-GB file from being allocated whole
/// before the dimension gate can reject it. `parse_webp_dimensions` requires the
/// enclosing chunk to be wholly present, so the file is read whole — just never
/// more than this bound, and never a non-regular file.
const MAX_MASK_FILE_BYTES: u64 = 4 * 1024 * 1024;

/// Upper bound on an imported texture name (a catalog label, not a path).
const MAX_NAME_CHARS: usize = 200;

/// The projected-texture rotation is integer DEGREES in -180..180 everywhere
/// except the AQTL byte body (which owns hundredths of a degree).
pub const TEXTURE_ROTATION_MIN_DEGREES: i32 = -180;
pub const TEXTURE_ROTATION_MAX_DEGREES: i32 = 180;

/// One machine-library row. `textureRotation` is DEGREES; `rotation` is the
/// D-08 tip multiplier — different fields, never conflated.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushLibraryEntry {
    /// Content-derived id: `wc/custom-<first 12 hex of digest>`.
    pub id: String,
    pub name: String,
    /// SHA-256 of the stored WebP bytes — the file's filename stem.
    pub digest: String,
    /// Projected-texture orientation, integer DEGREES in -180..180.
    pub texture_rotation: i32,
    pub created_at: String,
    pub tip: f64,
    pub aspect: f64,
    pub rotation: f64,
    pub size_curve: f64,
    pub scatter: f64,
    pub capacity: f64,
    pub grain: f64,
    pub wet_round: f64,
}

/// One `${baseId}#vN` clone row of `clones.json` (quick 261212-p1x): the BASE
/// texture's content address, the clone file's content address, and the
/// variant digit. Clone files are plain content-addressed WebPs in the same
/// root — their bytes only ever enter the renderer through the existing
/// per-digest decode command (T-07).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushLibraryCloneEntry {
    pub base_digest: String,
    pub digest: String,
    pub variant: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BrushLibraryCatalog {
    #[serde(default)]
    version: u32,
    #[serde(default)]
    entries: Vec<BrushLibraryEntry>,
}

impl Default for BrushLibraryCatalog {
    fn default() -> Self {
        Self {
            version: BRUSH_LIBRARY_CATALOG_VERSION,
            entries: Vec::new(),
        }
    }
}

/// The whole library as the renderer boots: every well-formed catalog row plus
/// the ids whose stored file is unusable on THIS machine. A row with a missing,
/// symlinked or non-512x512 file stays listed in `entries` and its id appears in
/// `unavailable`, so the surfaces can render it degraded instead of dropping it
/// silently. The scan never fails: a missing or hostile catalog reads as empty
/// and every malformed row is dropped individually (T-06).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushLibraryScanResponse {
    pub entries: Vec<BrushLibraryEntry>,
    pub unavailable: Vec<String>,
    /// The validated `clones.json` rows (quick 261212-p1x). Always present —
    /// an absent or hostile manifest reads as an empty list.
    pub clones: Vec<BrushLibraryCloneEntry>,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushLibraryDecodeResponse {
    /// Base64 of the 262,144 mask bytes, alpha channel only.
    pub mask_base64: String,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BrushLibraryWriteBody {
    name: String,
    mask_base64: String,
}

/// The fixed library root. Derived HERE only — no command ever takes a path
/// from the renderer (T-07). Mirrors `commands/config.rs`'s HOME convention
/// (not the `dirs` crate, which maps to ~/Library/Application Support on macOS).
pub(crate) fn library_root() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_else(|_| "/tmp".into()))
        .join(".config/efx-motion/brushes")
}

fn catalog_path(root: &Path) -> PathBuf {
    root.join("catalog.json")
}

/// The clone manifest's fixed name inside the library root (T-07: never a
/// renderer-supplied path).
fn clones_path(root: &Path) -> PathBuf {
    root.join("clones.json")
}

fn mask_path(root: &Path, digest: &str) -> PathBuf {
    root.join(format!("{digest}.webp"))
}

/// Exactly 64 lower-case hex characters. Anything else is refused before it
/// becomes a filename or a map key (T-01).
pub(crate) fn valid_digest(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

fn library_lock() -> &'static Mutex<()> {
    static LIBRARY_LOCK: OnceLock<Mutex<()>> = OnceLock::new();
    LIBRARY_LOCK.get_or_init(|| Mutex::new(()))
}

fn lock_library() -> MutexGuard<'static, ()> {
    // A poisoned lock still serialises: nothing inside the critical section
    // leaves a half-written file behind (every write is atomic).
    library_lock()
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// Read `catalog.json` for a MUTATION — never for the scan.
///
/// Absent is `Ok(default)`. Present-but-unreadable is an ERROR, not an empty
/// list: every mutation rewrites the whole catalog, so degrading to empty here
/// would serialize a fresh document holding only the row being written and drop
/// every sibling's name/rotation/createdAt while orphaning its `<digest>.webp`
/// on disk. A symlinked catalog, a non-regular file (a FIFO would block, a
/// device would read unbounded), an oversized document and a whole-document
/// parse failure all refuse instead.
///
/// The scan path keeps its own deliberately-lenient reader
/// (`read_catalog_entries_lenient`): it never mutates, so dropping malformed
/// rows individually is correct there.
fn read_catalog(root: &Path) -> Result<BrushLibraryCatalog, String> {
    let path = catalog_path(root);
    reject_symlink(&path, "brush library catalog").map_err(|_| "catalog-unreadable".to_string())?;
    let metadata = match fs::metadata(&path) {
        Ok(metadata) => metadata,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            return Ok(BrushLibraryCatalog::default())
        }
        Err(_) => return Err("catalog-unreadable".to_string()),
    };
    if !metadata.is_file() {
        return Err("catalog-unreadable".to_string());
    }
    if metadata.len() > MAX_CATALOG_BYTES {
        return Err("catalog-too-large".to_string());
    }
    let bytes = fs::read(&path).map_err(|_| "catalog-unreadable".to_string())?;
    let mut catalog: BrushLibraryCatalog =
        serde_json::from_slice(&bytes).map_err(|_| "catalog-unreadable".to_string())?;
    if catalog.version == 0 {
        catalog.version = BRUSH_LIBRARY_CATALOG_VERSION;
    }
    Ok(catalog)
}

fn write_catalog(root: &Path, catalog: &BrushLibraryCatalog) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(catalog)
        .map_err(|error| format!("could not serialize brush library catalog: {error}"))?;
    atomic_write_bytes(&catalog_path(root), &bytes, true)
}

/// The `clones.json` document as this app writes it (quick 261212-p1x). Only
/// the delete cascade rewrites it today; the writer always stamps the current
/// format version.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct BrushLibraryClonesDocument {
    version: u32,
    entries: Vec<BrushLibraryCloneEntry>,
}

fn write_clones(root: &Path, entries: &[BrushLibraryCloneEntry]) -> Result<(), String> {
    let document = BrushLibraryClonesDocument {
        version: BRUSH_LIBRARY_CLONES_VERSION,
        entries: entries.to_vec(),
    };
    let bytes = serde_json::to_vec_pretty(&document)
        .map_err(|error| format!("could not serialize brush library clones: {error}"))?;
    atomic_write_bytes(&clones_path(root), &bytes, true)
}

/// Read `catalog.json` for the SCAN path: every malformed or forged row is
/// dropped INDIVIDUALLY, never the whole list (T-06). A row whose id does not
/// derive from its digest is forged and dropped; a repeated digest keeps the
/// first row, so one content address can never list twice. The byte cap keeps
/// the parse bounded.
fn read_catalog_entries_lenient(root: &Path) -> Vec<BrushLibraryEntry> {
    let path = catalog_path(root);
    // The strict reader already refuses a symlinked catalog; the lenient scan
    // matches it, and a non-regular file (a FIFO would block) reads as empty.
    if reject_symlink(&path, "brush library catalog").is_err() {
        return Vec::new();
    }
    let Ok(metadata) = fs::metadata(&path) else {
        return Vec::new();
    };
    if !metadata.is_file() || metadata.len() > MAX_CATALOG_BYTES {
        return Vec::new();
    }
    let Ok(bytes) = fs::read(&path) else {
        return Vec::new();
    };
    let Ok(document) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
        return Vec::new();
    };
    let Some(raw_entries) = document.get("entries").and_then(|value| value.as_array()) else {
        return Vec::new();
    };
    let mut entries: Vec<BrushLibraryEntry> = Vec::new();
    let mut seen_digests = std::collections::HashSet::new();
    for raw in raw_entries {
        let Ok(entry) = serde_json::from_value::<BrushLibraryEntry>(raw.clone()) else {
            continue;
        };
        if !valid_digest(&entry.digest) || entry.id != id_for_digest(&entry.digest) {
            continue;
        }
        if !seen_digests.insert(entry.digest.clone()) {
            continue;
        }
        entries.push(entry);
    }
    entries
}

/// Read `clones.json` for the SCAN path (quick 261212-p1x): same bounded,
/// lenient discipline as `read_catalog_entries_lenient` — a missing, garbage
/// or oversized manifest reads as an empty list, and every hostile row drops
/// INDIVIDUALLY while valid siblings survive (T-01 / T-02 / T-06):
///
/// - `baseDigest` and `digest` must be exactly 64 lower-case hex;
/// - `variant` must be one of 0..=3 (the four flips);
/// - the base must be one of the catalog digests the scan just accepted
///   (orphans are dropped — Q1), and each `(baseDigest, variant)` pair may
///   list once, so one variation slot can never name two files;
/// - the clone file must be a usable 512x512 WebP (regular, size-capped,
///   non-symlinked) exactly like a catalog file.
///
/// The output is capped at `MAX_CLONE_ENTRIES` rows.
fn read_clone_entries_lenient(
    root: &Path,
    base_digests: &std::collections::HashSet<String>,
) -> Vec<BrushLibraryCloneEntry> {
    let path = clones_path(root);
    // Same file-shape gate as the mask files: a symlinked manifest is refused
    // and a non-regular file (a FIFO would block the boot scan forever) reads
    // as an empty list before any open (T-261212-p1x-02).
    if reject_symlink(&path, "brush library clones").is_err() {
        return Vec::new();
    }
    let Ok(metadata) = fs::metadata(&path) else {
        return Vec::new();
    };
    if !metadata.is_file() || metadata.len() > MAX_CATALOG_BYTES {
        return Vec::new();
    }
    let Ok(bytes) = fs::read(&path) else {
        return Vec::new();
    };
    let Ok(document) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
        return Vec::new();
    };
    // An absent or unknown format version is ignored rather than partially
    // parsed — the writer (scripts/gen-tip-clones.mjs) stamps the current one.
    if document.get("version").and_then(|value| value.as_u64())
        != Some(BRUSH_LIBRARY_CLONES_VERSION as u64)
    {
        return Vec::new();
    }
    let Some(raw_entries) = document.get("entries").and_then(|value| value.as_array()) else {
        return Vec::new();
    };
    let mut entries: Vec<BrushLibraryCloneEntry> = Vec::new();
    let mut seen_slots = std::collections::HashSet::new();
    for raw in raw_entries {
        if entries.len() >= MAX_CLONE_ENTRIES {
            break;
        }
        let Ok(entry) = serde_json::from_value::<BrushLibraryCloneEntry>(raw.clone()) else {
            continue;
        };
        if !valid_digest(&entry.base_digest) || !valid_digest(&entry.digest) {
            continue;
        }
        if entry.variant > MAX_CLONE_VARIANT || !base_digests.contains(&entry.base_digest) {
            continue;
        }
        if !seen_slots.insert((entry.base_digest.clone(), entry.variant)) {
            continue;
        }
        if !library_file_is_usable(root, &entry.digest) {
            continue;
        }
        entries.push(entry);
    }
    entries
}

/// Read `clones.json` for a MUTATION (the delete cascade): the same refusal
/// discipline as `read_catalog` — a symlinked, non-regular, oversized,
/// unparseable or wrong-version manifest is an ERROR, so a rewrite can never
/// clobber rows it failed to understand. Unlike the scan it keeps every
/// structurally valid row, even one whose file or base is currently missing:
/// a delete removes exactly the target base's rows and leaves the rest alone.
fn read_clones_for_mutation(root: &Path) -> Result<Vec<BrushLibraryCloneEntry>, String> {
    let path = clones_path(root);
    reject_symlink(&path, "brush library clones").map_err(|_| "clones-unreadable".to_string())?;
    let metadata = match fs::metadata(&path) {
        Ok(metadata) => metadata,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(_) => return Err("clones-unreadable".to_string()),
    };
    if !metadata.is_file() || metadata.len() > MAX_CATALOG_BYTES {
        return Err("clones-unreadable".to_string());
    }
    let bytes = fs::read(&path).map_err(|_| "clones-unreadable".to_string())?;
    let document: serde_json::Value =
        serde_json::from_slice(&bytes).map_err(|_| "clones-unreadable".to_string())?;
    if document.get("version").and_then(|value| value.as_u64())
        != Some(BRUSH_LIBRARY_CLONES_VERSION as u64)
    {
        return Err("clones-unreadable".to_string());
    }
    let Some(raw_entries) = document.get("entries").and_then(|value| value.as_array()) else {
        return Err("clones-unreadable".to_string());
    };
    let mut entries = Vec::new();
    for raw in raw_entries {
        let Ok(entry) = serde_json::from_value::<BrushLibraryCloneEntry>(raw.clone()) else {
            continue;
        };
        if !valid_digest(&entry.base_digest) || !valid_digest(&entry.digest) {
            continue;
        }
        if entry.variant > MAX_CLONE_VARIANT {
            continue;
        }
        entries.push(entry);
    }
    Ok(entries)
}

/// Remove one `<digest>.webp` unless a SURVIVING row still references it —
/// clone files are content-addressed, so two bases can share one file. A
/// missing file is fine (the row is what must leave).
fn remove_mask_file_if_unreferenced(
    root: &Path,
    digest: &str,
    referenced: &std::collections::HashSet<String>,
) -> Result<bool, String> {
    if referenced.contains(digest) {
        return Ok(false);
    }
    let target = mask_path(root, digest);
    reject_symlink(&target, "brush library file")?;
    match fs::remove_file(&target) {
        Ok(()) => Ok(true),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(error) => Err(format!("could not remove brush library file: {error}")),
    }
}

/// True only for a regular, size-capped, non-symlinked file. `fs::metadata`
/// FOLLOWS symlinks, so the caller must run `reject_symlink` first. A FIFO or a
/// device is not a regular file and is refused here — before any `open`, which
/// on a FIFO would block the boot scan forever.
fn mask_file_is_bounded(target: &Path) -> bool {
    match fs::metadata(target) {
        Ok(metadata) => metadata.is_file() && metadata.len() <= MAX_MASK_FILE_BYTES,
        Err(_) => false,
    }
}

/// True only for a regular (non-symlinked) file within the size cap that
/// declares exactly the 512x512 mask frame. The regular-file gate runs BEFORE
/// the read: a FIFO would block the boot scan forever and a device node would
/// read unbounded (T-02).
fn library_file_is_usable(root: &Path, digest: &str) -> bool {
    let target = mask_path(root, digest);
    if reject_symlink(&target, "brush library file").is_err() {
        return false;
    }
    if !mask_file_is_bounded(&target) {
        return false;
    }
    let Ok(bytes) = fs::read(&target) else {
        return false;
    };
    parse_webp_dimensions(&bytes) == Some((BRUSH_MASK_EDGE, BRUSH_MASK_EDGE))
}

fn scan_library_at(root: &Path) -> BrushLibraryScanResponse {
    let entries = read_catalog_entries_lenient(root);
    let unavailable: Vec<String> = entries
        .iter()
        .filter(|entry| !library_file_is_usable(root, &entry.digest))
        .map(|entry| entry.id.clone())
        .collect();
    // Orphan clones (a base digest that is not a listed catalog row) drop here.
    let base_digests: std::collections::HashSet<String> =
        entries.iter().map(|entry| entry.digest.clone()).collect();
    let clones = read_clone_entries_lenient(root, &base_digests);
    BrushLibraryScanResponse {
        entries,
        unavailable,
        clones,
    }
}

fn normalize_name(value: &str) -> Result<String, String> {
    let value = value.trim().to_string();
    if value.is_empty() || value.chars().count() > MAX_NAME_CHARS || value.chars().any(char::is_control)
    {
        return Err("invalid-name".to_string());
    }
    Ok(value)
}

/// Content-derived identity law: the same bytes resolve to the same id on every
/// machine. Supersedes D-16's per-import id minting.
fn id_for_digest(digest: &str) -> String {
    format!("wc/custom-{}", &digest[..12])
}

fn new_entry(digest: &str, name: &str) -> BrushLibraryEntry {
    BrushLibraryEntry {
        id: id_for_digest(digest),
        name: name.to_string(),
        digest: digest.to_string(),
        texture_rotation: 0,
        created_at: chrono::Utc::now().to_rfc3339(),
        tip: 1.0,
        aspect: 1.0,
        rotation: 1.0,
        size_curve: 1.0,
        scatter: 1.0,
        capacity: 1.0,
        grain: 1.0,
        wet_round: 1.0,
    }
}

/// Write one 262,144-byte mask into the library at `root` and upsert its row.
///
/// Content addressing: an existing `<digest>.webp` whose bytes hash to the same
/// digest is left untouched; one that hashes differently is refused
/// (`digest-collision`) and never overwritten. Re-writing the same mask returns
/// the existing row and rewrites no catalog row.
fn write_library_entry_at(
    root: &Path,
    name: &str,
    mask_bytes: &[u8],
) -> Result<BrushLibraryEntry, String> {
    if mask_bytes.len() != BRUSH_MASK_BYTES {
        return Err(format!(
            "brush mask must be exactly {BRUSH_MASK_BYTES} bytes (512x512); got {}",
            mask_bytes.len()
        ));
    }
    let name = normalize_name(name)?;
    let webp = encode_mask_webp(mask_bytes)?;
    let digest = digest_bytes(&webp);

    fs::create_dir_all(root)
        .map_err(|error| format!("could not create brush library root: {error}"))?;
    reject_symlink(root, "brush library root")?;

    // Load the catalog BEFORE writing anything: an unreadable catalog refuses
    // the import instead of storing an orphan file next to a catalog we then
    // cannot safely rewrite.
    let mut catalog = read_catalog(root)?;

    // The collision check must run BEFORE the "row already exists" shortcut: a
    // stored file whose bytes no longer hash to its own name is a refusal even
    // when the catalog still lists that digest.
    let target = mask_path(root, &digest);
    reject_symlink(&target, "brush library file")?;
    if target.exists() {
        let existing = fs::read(&target)
            .map_err(|error| format!("could not read existing brush library file: {error}"))?;
        if digest_bytes(&existing) != digest {
            return Err("digest-collision".to_string());
        }
    }

    if let Some(existing) = catalog.entries.iter().find(|entry| entry.digest == digest) {
        return Ok(existing.clone());
    }
    if !target.exists() {
        atomic_write_bytes(&target, &webp, false)?;
    }

    let entry = new_entry(&digest, &name);
    catalog.entries.push(entry.clone());
    write_catalog(root, &catalog)?;
    Ok(entry)
}

fn decode_library_entry_at(
    root: &Path,
    digest: &str,
) -> Result<BrushLibraryDecodeResponse, String> {
    if !valid_digest(digest) {
        return Err("invalid-digest".to_string());
    }
    let target = mask_path(root, digest);
    reject_symlink(&target, "brush library file")?;
    if !mask_file_is_bounded(&target) {
        return Err("missing".to_string());
    }
    let bytes = fs::read(&target).map_err(|_| "missing".to_string())?;
    // Declared-dimension gate runs BEFORE any pixel allocation (T-02).
    let mask = decode_mask_webp(&bytes)?;
    Ok(BrushLibraryDecodeResponse {
        mask_base64: encode_base64(&mask),
        width: crate::services::frame_codec::BRUSH_MASK_EDGE,
        height: crate::services::frame_codec::BRUSH_MASK_EDGE,
    })
}

fn encode_base64(bytes: &[u8]) -> String {
    crate::commands::frame_codec::encode_base64(bytes)
}

/// Delete one library entry — the tip AND its children: remove
/// `<root>/<digest>.webp`, the matching `catalog.json` row, and every
/// `clones.json` row whose `baseDigest` is this digest, then unlink each
/// child file no surviving row references. Manifests are read BEFORE any
/// file is removed, and both are rewritten atomically.
///
/// The digest is validated BEFORE any path is built (T-01), a symlinked
/// target or manifest is refused (nothing is ever followed outside the
/// root), and a failed catalog rewrite leaves the previous `catalog.json`
/// intact and reports the failure — the row stays listed (and the next scan
/// marks it unavailable). An unreadable clones manifest refuses the whole
/// delete. Re-running a delete whose clone rewrite failed still heals: the
/// remaining child rows are found by `baseDigest` even when the base row is
/// already gone.
fn delete_library_entry_at(root: &Path, digest: &str) -> Result<(), String> {
    if !valid_digest(digest) {
        return Err("invalid-digest".to_string());
    }
    // Read both manifests BEFORE removing anything: an unreadable manifest
    // must refuse the delete outright, not destroy files and leave rows
    // behind (which would resurface as an unavailable chip after reboot).
    let mut catalog = read_catalog(root)?;
    let clones = read_clones_for_mutation(root)?;
    let (removed_clones, remaining_clones): (Vec<_>, Vec<_>) =
        clones.into_iter().partition(|row| row.base_digest == digest);

    let before = catalog.entries.len();
    catalog.entries.retain(|entry| entry.digest != digest);
    let catalog_changed = catalog.entries.len() != before;

    // A content address can back more than one row (a clone may reuse
    // another tip's bytes), so a file leaves only when NO surviving row
    // references it.
    let mut referenced: std::collections::HashSet<String> =
        catalog.entries.iter().map(|entry| entry.digest.clone()).collect();
    referenced.extend(remaining_clones.iter().map(|row| row.digest.clone()));

    remove_mask_file_if_unreferenced(root, digest, &referenced)?;
    if catalog_changed {
        write_catalog(root, &catalog)?;
    }
    if !removed_clones.is_empty() {
        write_clones(root, &remaining_clones)?;
        let mut seen = std::collections::HashSet::new();
        for row in &removed_clones {
            if seen.insert(row.digest.clone()) {
                remove_mask_file_if_unreferenced(root, &row.digest, &referenced)?;
            }
        }
    }
    Ok(())
}

/// Remove one texture from the machine library by content address.
///
/// The renderer names a DIGEST only (64 lower-case hex) — never a path. Holds
/// the same single-flight mutex as write/decode/scan so a delete can never
/// interleave a catalog rewrite with an import.
#[tauri::command(async)]
pub fn brush_library_delete(digest: String) -> Result<(), String> {
    let _guard = lock_library();
    delete_library_entry_at(&library_root(), &digest)
}

/// Encode + store one imported mask and answer with its catalog row.
#[tauri::command(async)]
pub fn brush_library_write(request: Request) -> Result<BrushLibraryEntry, String> {
    let body: BrushLibraryWriteBody = match request.body() {
        InvokeBody::Json(value) => serde_json::from_value(value.clone())
            .map_err(|error| format!("brush_library_write: invalid body: {error}"))?,
        _ => {
            return Err(
                "brush_library_write: expected a JSON body carrying {name, maskBase64}".to_string(),
            )
        }
    };
    let mask = decode_base64(&body.mask_base64)?;
    let _guard = lock_library();
    write_library_entry_at(&library_root(), &body.name, &mask)
}

/// Decode one stored mask back to its 262,144 alpha bytes.
#[tauri::command(async)]
pub fn brush_library_decode(digest: String) -> Result<BrushLibraryDecodeResponse, String> {
    let _guard = lock_library();
    decode_library_entry_at(&library_root(), &digest)
}

/// Set one row's projected-texture orientation in integer DEGREES.
///
/// The unit law: -180..180 DEGREES in the catalog and every JSON carrier; the
/// hundredths boundary lives only inside the AQTL byte body, never here. The
/// digest is validated before any path is built (T-01), and the catalog rewrite
/// is atomic — a failed write leaves the previous rotation intact. Setting the
/// value a row already holds is a no-op that rewrites nothing and returns the
/// unchanged row. Holds the same single-flight mutex as the other mutations.
fn set_rotation_at(
    root: &Path,
    digest: &str,
    texture_rotation: i32,
) -> Result<BrushLibraryEntry, String> {
    if !valid_digest(digest) {
        return Err("invalid-digest".to_string());
    }
    if !(TEXTURE_ROTATION_MIN_DEGREES..=TEXTURE_ROTATION_MAX_DEGREES).contains(&texture_rotation) {
        return Err("invalid-texture-rotation".to_string());
    }
    let mut catalog = read_catalog(root)?;
    let Some(row) = catalog.entries.iter_mut().find(|entry| entry.digest == digest) else {
        return Err("missing".to_string());
    };
    if row.texture_rotation == texture_rotation {
        return Ok(row.clone());
    }
    row.texture_rotation = texture_rotation;
    let entry = row.clone();
    write_catalog(root, &catalog)?;
    Ok(entry)
}

/// Rotate one machine-library texture by content address.
///
/// The renderer names a DIGEST only (64 lower-case hex) — never a path. Holds
/// the same single-flight mutex as write/decode/scan/delete so a rotation can
/// never interleave a catalog rewrite with an import.
#[tauri::command(async)]
pub fn brush_library_set_rotation(
    digest: String,
    texture_rotation: i32,
) -> Result<BrushLibraryEntry, String> {
    let _guard = lock_library();
    set_rotation_at(&library_root(), &digest, texture_rotation)
}

/// Scan the whole machine library at app boot. Never fails: a missing or
/// unreadable catalog reads as empty and unusable files are reported per id.
#[tauri::command(async)]
pub fn brush_library_scan() -> Result<BrushLibraryScanResponse, String> {
    let _guard = lock_library();
    Ok(scan_library_at(&library_root()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::services::frame_codec::{
        parse_webp_dimensions, BRUSH_MASK_EDGE, BRUSH_MASK_UNREADABLE, BRUSH_MASK_WRONG_SIZE,
    };

    fn probe_mask(seed: u32) -> Vec<u8> {
        let mut state = seed | 1;
        (0..BRUSH_MASK_BYTES)
            .map(|_| {
                state ^= state << 13;
                state ^= state >> 17;
                state ^= state << 5;
                (state >> 24) as u8
            })
            .collect()
    }

    fn scratch_root() -> PathBuf {
        let root = std::env::temp_dir().join(format!("efx-brush-library-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&root).expect("scratch root");
        root
    }

    #[test]
    fn write_returns_content_derived_id_and_a_512_lossless_webp() {
        let root = scratch_root();
        let mask = probe_mask(0x9e37_79b9);
        let entry = write_library_entry_at(&root, "grain.png", &mask).expect("write");

        assert_eq!(entry.digest.len(), 64);
        assert!(valid_digest(&entry.digest));
        assert_eq!(entry.id, format!("wc/custom-{}", &entry.digest[..12]));
        assert_eq!(entry.texture_rotation, 0);
        assert_eq!(entry.name, "grain.png");

        let stored = fs::read(mask_path(&root, &entry.digest)).expect("stored file");
        assert_eq!(
            parse_webp_dimensions(&stored),
            Some((BRUSH_MASK_EDGE, BRUSH_MASK_EDGE))
        );
        let decoded = decode_mask_webp(&stored).expect("lossless decode");
        assert_eq!(decoded, mask);

        let catalog = read_catalog(&root).expect("catalog readable");
        assert_eq!(catalog.version, BRUSH_LIBRARY_CATALOG_VERSION);
        assert_eq!(catalog.entries.len(), 1);
        assert_eq!(catalog.entries[0], entry);
    }

    #[test]
    fn write_refuses_a_body_that_is_not_512_squared_before_any_encode() {
        let root = scratch_root();
        assert!(write_library_entry_at(&root, "x.png", &[]).is_err());
        assert!(write_library_entry_at(&root, "x.png", &vec![0u8; BRUSH_MASK_BYTES - 1]).is_err());
        assert!(write_library_entry_at(&root, "x.png", &vec![0u8; BRUSH_MASK_BYTES + 1]).is_err());
        assert!(!catalog_path(&root).exists());
    }

    #[test]
    fn writing_the_same_bytes_twice_keeps_one_row_one_file_and_rewrites_nothing() {
        let root = scratch_root();
        let mask = probe_mask(0x2545_f491);
        let first = write_library_entry_at(&root, "first.png", &mask).expect("first write");
        let catalog_before = fs::read(catalog_path(&root)).expect("catalog before");
        let second = write_library_entry_at(&root, "second.png", &mask).expect("second write");
        let catalog_after = fs::read(catalog_path(&root)).expect("catalog after");

        assert_eq!(first, second);
        assert_eq!(first.id, second.id);
        assert_eq!(catalog_before, catalog_after);
        let catalog = read_catalog(&root).expect("catalog readable");
        assert_eq!(catalog.entries.len(), 1);
        assert_eq!(fs::read_dir(&root).expect("root listing").count(), 2); // one webp + catalog
    }

    #[test]
    fn a_digest_name_holding_different_bytes_is_refused_never_overwritten() {
        let root = scratch_root();
        let mask = probe_mask(0x1234_5678);
        let entry = write_library_entry_at(&root, "a.png", &mask).expect("first write");
        let target = mask_path(&root, &entry.digest);
        fs::write(&target, b"different bytes").expect("poison file");
        let error = write_library_entry_at(&root, "a.png", &mask).unwrap_err();
        assert_eq!(error, "digest-collision");
        assert_eq!(fs::read(&target).expect("poison survives"), b"different bytes");
    }

    #[test]
    fn an_unreadable_catalog_refuses_a_mutation_instead_of_rewriting_it_empty() {
        let root = scratch_root();
        write_library_entry_at(&root, "keep.png", &probe_mask(0x0bad_c0de)).expect("first write");
        fs::write(catalog_path(&root), b"{ not json").expect("corrupt the catalog");

        // An import must not serialize a fresh single-row catalog over the
        // unreadable one: that would drop every sibling row and orphan its file.
        let error = write_library_entry_at(&root, "next.png", &probe_mask(0x1111_2222))
            .expect_err("an unreadable catalog refuses the import");
        assert_eq!(error, "catalog-unreadable");
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog still on disk"),
            b"{ not json",
            "a refused import must leave the catalog byte-identical"
        );

        // Delete and rotation refuse for the same reason.
        let digest = "d".repeat(64);
        assert_eq!(
            delete_library_entry_at(&root, &digest).expect_err("delete refuses"),
            "catalog-unreadable"
        );
        assert_eq!(
            set_rotation_at(&root, &digest, 10).expect_err("rotation refuses"),
            "catalog-unreadable"
        );
    }

    #[test]
    fn an_oversized_catalog_is_refused_rather_than_read_as_empty() {
        let root = scratch_root();
        fs::create_dir_all(&root).expect("root");
        fs::write(catalog_path(&root), vec![b'x'; MAX_CATALOG_BYTES as usize + 1])
            .expect("oversized catalog");

        let error = write_library_entry_at(&root, "next.png", &probe_mask(0x3333_4444))
            .expect_err("an oversized catalog refuses the import");
        assert_eq!(error, "catalog-too-large");
        assert_eq!(
            fs::metadata(catalog_path(&root)).expect("catalog").len(),
            MAX_CATALOG_BYTES + 1,
            "the refused import must not rewrite the catalog"
        );
    }

    #[test]
    fn a_missing_catalog_is_not_an_error() {
        let root = scratch_root();
        assert!(read_catalog(&root).is_ok(), "no catalog yet is fine");
        assert!(read_catalog(&root).expect("empty").entries.is_empty());
    }

    #[test]
    fn decode_round_trips_the_mask_and_refuses_wrong_sizes() {
        let root = scratch_root();
        let mask = probe_mask(0x0bad_f00d);
        let entry = write_library_entry_at(&root, "r.png", &mask).expect("write");
        let decoded = decode_library_entry_at(&root, &entry.digest).expect("decode");
        assert_eq!(decoded.width, BRUSH_MASK_EDGE);
        assert_eq!(decoded.height, BRUSH_MASK_EDGE);
        assert_eq!(decode_base64(&decoded.mask_base64).expect("mask base64"), mask);

        // A 191×191 and a 193×193 WebP are both `wrong-size`.
        use crate::services::frame_codec::{FrameCodec, WebPLosslessCodec};
        for edge in [BRUSH_MASK_EDGE - 1, BRUSH_MASK_EDGE + 1] {
            let rgba = vec![0u8; (edge * edge * 4) as usize];
            let small = WebPLosslessCodec
                .encode_rgba(&rgba, edge, edge)
                .expect("edge frame encode");
            let digest = format!("{:064x}", edge);
            fs::write(mask_path(&root, &digest), &small).expect("write odd file");
            assert_eq!(
                decode_library_entry_at(&root, &digest),
                Err(BRUSH_MASK_WRONG_SIZE.to_string())
            );
        }

        // Garbage is a distinct reason, never a mask.
        let garbage_digest = format!("{:064x}", 7);
        fs::write(mask_path(&root, &garbage_digest), b"not a webp at all").expect("garbage");
        assert_eq!(
            decode_library_entry_at(&root, &garbage_digest),
            Err(BRUSH_MASK_UNREADABLE.to_string())
        );
    }

    #[test]
    fn a_digest_that_is_not_64_lower_case_hex_is_refused_before_any_path_is_built() {
        let root = scratch_root();
        for bad in [
            "",
            "abc",
            "ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789",
            "../0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcd",
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcg",
        ] {
            assert!(!valid_digest(bad));
            assert_eq!(
                decode_library_entry_at(&root, bad),
                Err("invalid-digest".to_string())
            );
        }
        assert!(valid_digest(
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
        ));
    }

    #[test]
    fn scan_tolerates_a_missing_catalog_and_returns_an_empty_library() {
        let root = scratch_root();
        let scan = scan_library_at(&root);
        assert!(scan.entries.is_empty());
        assert!(scan.unavailable.is_empty());
    }

    #[test]
    fn scan_lists_rows_whose_file_is_missing_and_marks_them_unavailable() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "gone.png", &probe_mask(0x51ed_9a01))
            .expect("write");
        fs::remove_file(mask_path(&root, &entry.digest)).expect("remove stored file");
        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![entry.clone()]);
        assert_eq!(scan.unavailable, vec![entry.id]);
    }

    #[test]
    fn scan_drops_malformed_and_forged_rows_individually_keeping_valid_siblings() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "keep.png", &probe_mask(0x0ddc_0ffe))
            .expect("write");
        let mut value: serde_json::Value =
            serde_json::from_slice(&fs::read(catalog_path(&root)).expect("catalog"))
                .expect("parse");
        let entries = value
            .get_mut("entries")
            .and_then(|array| array.as_array_mut())
            .expect("entries");
        // Malformed: every numeric field missing, so the row does not parse.
        entries.push(serde_json::json!({
            "id": "wc/custom-deadbeefdead",
            "name": "bad",
            "digest": "d".repeat(64),
        }));
        // Forged: the id does not derive from the digest.
        let mut forged = serde_json::to_value(&entry).expect("entry json");
        forged["id"] = serde_json::json!("wc/custom-000000000000");
        entries.push(forged);
        // Duplicate digest: the same content address twice keeps the first row.
        entries.push(serde_json::to_value(&entry).expect("entry json"));
        fs::write(catalog_path(&root), serde_json::to_vec(&value).expect("serialize"))
            .expect("rewrite catalog");

        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![entry]);
        assert!(scan.unavailable.is_empty());
    }

    #[test]
    fn scan_marks_a_wrong_size_webp_unavailable() {
        use crate::services::frame_codec::{FrameCodec, WebPLosslessCodec};
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "small.png", &probe_mask(0xabc0_1234))
            .expect("write");
        let edge = BRUSH_MASK_EDGE - 1;
        let rgba = vec![0u8; (edge * edge * 4) as usize];
        let small = WebPLosslessCodec
            .encode_rgba(&rgba, edge, edge)
            .expect("edge frame encode");
        fs::write(mask_path(&root, &entry.digest), &small).expect("overwrite stored file");
        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![entry.clone()]);
        assert_eq!(scan.unavailable, vec![entry.id]);
    }

    #[cfg(unix)]
    #[test]
    fn scan_marks_a_symlinked_file_unavailable() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "link.png", &probe_mask(0x5ee1_1e55))
            .expect("write");
        let target = mask_path(&root, &entry.digest);
        let elsewhere = scratch_root().join("real.webp");
        fs::rename(&target, &elsewhere).expect("move real file");
        std::os::unix::fs::symlink(&elsewhere, &target).expect("symlink stored file");
        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![entry.clone()]);
        assert_eq!(scan.unavailable, vec![entry.id]);
    }

    #[test]
    fn delete_removes_one_row_and_one_file_and_keeps_the_siblings() {
        let root = scratch_root();
        let kept = write_library_entry_at(&root, "keep.png", &probe_mask(0x1111_2222))
            .expect("keep write");
        let gone = write_library_entry_at(&root, "gone.png", &probe_mask(0x3333_4444))
            .expect("gone write");

        delete_library_entry_at(&root, &gone.digest).expect("delete");

        assert!(!mask_path(&root, &gone.digest).exists());
        assert!(mask_path(&root, &kept.digest).exists());
        let catalog = read_catalog(&root).expect("catalog readable");
        assert_eq!(catalog.entries, vec![kept]);
    }

    #[test]
    fn delete_removes_the_row_even_when_the_file_is_already_missing() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "lost.png", &probe_mask(0x5555_6666))
            .expect("write");
        fs::remove_file(mask_path(&root, &entry.digest)).expect("remove file behind the row");

        delete_library_entry_at(&root, &entry.digest).expect("delete");
        assert!(read_catalog(&root).expect("catalog readable").entries.is_empty());
    }

    #[test]
    fn delete_of_an_absent_digest_is_an_idempotent_no_op() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "once.png", &probe_mask(0x7777_8888))
            .expect("write");
        delete_library_entry_at(&root, &entry.digest).expect("first delete");
        let catalog_after_first = fs::read(catalog_path(&root)).expect("catalog");
        delete_library_entry_at(&root, &entry.digest).expect("second delete");
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog"),
            catalog_after_first
        );
    }

    #[test]
    fn delete_refuses_a_digest_that_is_not_64_lower_case_hex_before_any_path_is_built() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "safe.png", &probe_mask(0x9999_aaaa))
            .expect("write");
        for bad in [
            "",
            "abc",
            "ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789",
            "../0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcd",
        ] {
            assert_eq!(
                delete_library_entry_at(&root, bad),
                Err("invalid-digest".to_string())
            );
        }
        // Nothing was touched by a refused digest.
        assert!(mask_path(&root, &entry.digest).exists());
        assert_eq!(read_catalog(&root).expect("catalog readable").entries, vec![entry]);
    }

    #[cfg(unix)]
    #[test]
    fn delete_refuses_a_symlinked_target_and_keeps_the_row() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "linked.png", &probe_mask(0xbbbb_cccc))
            .expect("write");
        let target = mask_path(&root, &entry.digest);
        let elsewhere = scratch_root().join("real.webp");
        fs::rename(&target, &elsewhere).expect("move real file");
        std::os::unix::fs::symlink(&elsewhere, &target).expect("symlink stored file");

        let error = delete_library_entry_at(&root, &entry.digest).unwrap_err();
        assert!(error.contains("Symlinked"), "unexpected error: {error}");
        assert!(elsewhere.exists(), "the symlink target survives");
        assert_eq!(read_catalog(&root).expect("catalog readable").entries, vec![entry]);
    }

    #[cfg(unix)]
    #[test]
    fn delete_reports_a_catalog_rewrite_failure_and_keeps_the_previous_catalog() {
        use std::os::unix::fs::PermissionsExt;
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "frozen.png", &probe_mask(0xdddd_eeee))
            .expect("write");
        let catalog_before = fs::read(catalog_path(&root)).expect("catalog before");
        // The file is already gone, so the delete's unlink is a no-op; the
        // catalog rewrite into a read-only root then fails.
        fs::remove_file(mask_path(&root, &entry.digest)).expect("remove file first");
        fs::set_permissions(&root, fs::Permissions::from_mode(0o555)).expect("freeze root");

        let result = delete_library_entry_at(&root, &entry.digest);
        fs::set_permissions(&root, fs::Permissions::from_mode(0o755)).expect("thaw root");

        assert!(result.is_err(), "a failed rewrite must report, not silently pass");
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            catalog_before,
            "the previous catalog survives a failed rewrite"
        );
    }

    #[test]
    fn set_rotation_stores_exactly_the_integer_degrees_given() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "rot.png", &probe_mask(0xaaaa_1111))
            .expect("write");
        assert_eq!(entry.texture_rotation, 0);

        let rotated = set_rotation_at(&root, &entry.digest, 37).expect("rotate");
        assert_eq!(rotated.texture_rotation, 37);
        assert_eq!(rotated.id, entry.id);
        assert_eq!(rotated.digest, entry.digest);
        // The catalog holds the same integer — never hundredths (3700) and
        // never a fraction (0.37).
        let catalog = read_catalog(&root).expect("catalog readable");
        assert_eq!(catalog.entries.len(), 1);
        assert_eq!(catalog.entries[0].texture_rotation, 37);

        for degrees in [-180, -120, 0, 180] {
            set_rotation_at(&root, &entry.digest, degrees).expect("rotate again");
            assert_eq!(read_catalog(&root).expect("catalog readable").entries[0].texture_rotation, degrees);
        }
    }

    #[test]
    fn set_rotation_refuses_values_outside_integer_degrees_minus_180_to_180() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "bounds.png", &probe_mask(0xbbbb_2222))
            .expect("write");
        let catalog_before = fs::read(catalog_path(&root)).expect("catalog before");
        for bad in [-181, 181, 3700, i32::MIN, i32::MAX] {
            assert_eq!(
                set_rotation_at(&root, &entry.digest, bad),
                Err("invalid-texture-rotation".to_string())
            );
        }
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            catalog_before,
            "a refused rotation rewrites nothing"
        );
    }

    #[test]
    fn set_rotation_refuses_a_bad_digest_and_an_absent_row() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "safe-rot.png", &probe_mask(0xcccc_3333))
            .expect("write");
        for bad in [
            "",
            "abc",
            "ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789",
            "../0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcd",
        ] {
            assert!(!valid_digest(bad));
            assert_eq!(
                set_rotation_at(&root, bad, 10),
                Err("invalid-digest".to_string())
            );
        }
        let absent = "0".repeat(64);
        assert_eq!(
            set_rotation_at(&root, &absent, 10),
            Err("missing".to_string())
        );
        assert_eq!(read_catalog(&root).expect("catalog readable").entries, vec![entry]);
    }

    #[test]
    fn set_rotation_to_the_current_value_rewrites_nothing() {
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "same-rot.png", &probe_mask(0xdddd_4444))
            .expect("write");
        set_rotation_at(&root, &entry.digest, 45).expect("rotate");
        let catalog_before = fs::read(catalog_path(&root)).expect("catalog before");
        let unchanged = set_rotation_at(&root, &entry.digest, 45).expect("no-op rotate");
        assert_eq!(unchanged.texture_rotation, 45);
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            catalog_before
        );
    }

    #[test]
    fn set_rotation_keeps_the_sibling_rows_and_their_bytes() {
        let root = scratch_root();
        let kept = write_library_entry_at(&root, "kept.png", &probe_mask(0xeeee_5555))
            .expect("write");
        let rotated = write_library_entry_at(&root, "rotated.png", &probe_mask(0xffff_6666))
            .expect("write");

        set_rotation_at(&root, &rotated.digest, -90).expect("rotate");

        let catalog = read_catalog(&root).expect("catalog readable");
        assert_eq!(catalog.entries.len(), 2);
        assert_eq!(catalog.entries[0], kept);
        assert_eq!(catalog.entries[1].texture_rotation, -90);
        // Rotation never touches the stored bytes.
        assert!(mask_path(&root, &rotated.digest).exists());
    }

    #[cfg(unix)]
    #[test]
    fn set_rotation_reports_a_catalog_rewrite_failure_and_keeps_the_previous_rotation() {
        use std::os::unix::fs::PermissionsExt;
        let root = scratch_root();
        let entry = write_library_entry_at(&root, "frozen-rot.png", &probe_mask(0x1234_abcd))
            .expect("write");
        let catalog_before = fs::read(catalog_path(&root)).expect("catalog before");
        fs::set_permissions(&root, fs::Permissions::from_mode(0o555)).expect("freeze root");

        let result = set_rotation_at(&root, &entry.digest, 37);
        fs::set_permissions(&root, fs::Permissions::from_mode(0o755)).expect("thaw root");

        assert!(result.is_err(), "a failed rewrite must report, not silently pass");
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            catalog_before,
            "the previous rotation survives a failed rewrite"
        );
    }

    #[test]
    fn write_accepts_the_command_body_shape() {
        // The command's JSON body is `{ name, maskBase64 }`; the base64 decoder
        // is the shared strict one, so a malformed body is refused, not parsed.
        let mask = probe_mask(0xfeed_face);
        let body = format!(
            "{{\"name\":\"n.png\",\"maskBase64\":\"{}\"}}",
            crate::commands::frame_codec::encode_base64(&mask)
        );
        let parsed: BrushLibraryWriteBody = serde_json::from_str(&body).expect("body parse");
        assert_eq!(parsed.name, "n.png");
        assert_eq!(decode_base64(&parsed.mask_base64).expect("mask"), mask);
    }

    // -----------------------------------------------------------------
    // quick 261212-p1x / Task 2: the `clones.json` scan leg.
    //
    // Laws pinned here:
    //   1. Valid clone rows list (baseDigest / digest / variant); every
    //      hostile row drops INDIVIDUALLY — malformed JSON, non-64-hex
    //      digests, variant > 3, an orphan base, a duplicate
    //      (baseDigest, variant), and an unusable clone file (missing,
    //      wrong-size, symlinked).
    //   2. A missing, garbage or oversized clones.json reads as an empty
    //      clone list while the catalog still scans; the leg is capped at
    //      MAX_CLONE_ENTRIES rows (T-261212-p1x-02).
    //   3. Clone digests are content addresses validated exactly like catalog
    //      rows, and the manifest name is fixed inside the root (T-07).
    // -----------------------------------------------------------------

    fn write_clone_manifest(root: &Path, entries: serde_json::Value) {
        let document = serde_json::json!({
            "version": BRUSH_LIBRARY_CLONES_VERSION,
            "entries": entries,
        });
        fs::write(clones_path(root), serde_json::to_vec(&document).expect("manifest json"))
            .expect("write clones.json");
    }

    fn write_clone_webp(root: &Path, digest: &str) {
        let webp = encode_mask_webp(&probe_mask(0x0f0f_0f0f)).expect("encode clone webp");
        fs::write(mask_path(root, digest), webp).expect("write clone file");
    }

    #[test]
    fn scan_lists_valid_clone_rows_and_drops_hostile_rows_individually() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0xdead_1234)).expect("base");
        let clone_digest = "1".repeat(64);
        write_clone_webp(&root, &clone_digest);
        let missing_digest = "2".repeat(64);
        let wrong_size_digest = "3".repeat(64);
        {
            use crate::services::frame_codec::{FrameCodec, WebPLosslessCodec};
            let edge = BRUSH_MASK_EDGE - 1;
            let rgba = vec![0u8; (edge * edge * 4) as usize];
            let small = WebPLosslessCodec
                .encode_rgba(&rgba, edge, edge)
                .expect("wrong-size webp");
            fs::write(mask_path(&root, &wrong_size_digest), small).expect("write wrong-size file");
        }
        let valid = serde_json::json!({
            "baseDigest": base.digest,
            "digest": clone_digest,
            "variant": 0,
        });
        write_clone_manifest(
            &root,
            serde_json::json!([
                valid.clone(),
                // Malformed: the variant and digest are missing.
                serde_json::json!({ "baseDigest": base.digest }),
                // Upper-case base digest is not 64 lower-case hex.
                serde_json::json!({ "baseDigest": "D".repeat(64), "digest": clone_digest, "variant": 1 }),
                // A path-shaped clone digest never becomes a filename.
                serde_json::json!({ "baseDigest": base.digest, "digest": "../escape", "variant": 1 }),
                // Variant outside 0..=3.
                serde_json::json!({ "baseDigest": base.digest, "digest": clone_digest, "variant": 4 }),
                // Orphan: the base digest has no catalog row.
                serde_json::json!({ "baseDigest": "0".repeat(64), "digest": clone_digest, "variant": 0 }),
                // Duplicate (baseDigest, variant) — the first row wins.
                valid.clone(),
                // The clone file is missing.
                serde_json::json!({ "baseDigest": base.digest, "digest": missing_digest, "variant": 1 }),
                // The clone file is a wrong-size WebP.
                serde_json::json!({ "baseDigest": base.digest, "digest": wrong_size_digest, "variant": 2 }),
            ]),
        );

        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![base]);
        assert_eq!(scan.clones.len(), 1);
        assert_eq!(scan.clones[0].base_digest, scan.entries[0].digest);
        assert_eq!(scan.clones[0].digest, clone_digest);
        assert_eq!(scan.clones[0].variant, 0);
    }

    #[cfg(unix)]
    #[test]
    fn scan_drops_a_clone_row_whose_file_is_symlinked() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x4444_1111)).expect("base");
        let webp = encode_mask_webp(&probe_mask(0x5555_2222)).expect("clone webp");
        let elsewhere = scratch_root().join("real-clone.webp");
        fs::write(&elsewhere, webp).expect("real clone file");
        let link_digest = "5".repeat(64);
        std::os::unix::fs::symlink(&elsewhere, mask_path(&root, &link_digest))
            .expect("symlink clone file");
        write_clone_manifest(
            &root,
            serde_json::json!([
                serde_json::json!({ "baseDigest": base.digest, "digest": link_digest, "variant": 0 }),
            ]),
        );

        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base]);
    }

    #[cfg(unix)]
    #[test]
    fn a_symlinked_clone_manifest_reads_as_empty_while_the_catalog_scans() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x7777_1111)).expect("base");
        let clone_digest = "7".repeat(64);
        write_clone_webp(&root, &clone_digest);
        let elsewhere = scratch_root().join("real-clones.json");
        let document = serde_json::json!({
            "version": BRUSH_LIBRARY_CLONES_VERSION,
            "entries": [{ "baseDigest": base.digest, "digest": clone_digest, "variant": 0 }],
        });
        fs::write(&elsewhere, serde_json::to_vec(&document).expect("manifest json"))
            .expect("real manifest");
        std::os::unix::fs::symlink(&elsewhere, clones_path(&root)).expect("symlink manifest");

        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base]);
    }

    #[test]
    fn a_missing_garbage_or_oversized_clone_manifest_reads_as_empty_while_the_catalog_scans() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x6666_0101)).expect("base");

        // Absent manifest: no clones, catalog unaffected.
        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base.clone()]);

        // Garbage manifest: no clones, catalog unaffected.
        fs::write(clones_path(&root), b"{ definitely not json").expect("garbage manifest");
        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base.clone()]);

        // Oversized manifest: no clones, catalog unaffected.
        fs::write(clones_path(&root), vec![b'x'; MAX_CATALOG_BYTES as usize + 1])
            .expect("oversized manifest");
        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base.clone()]);

        // Unknown format version: ignored rather than partially parsed.
        let version_mismatch = serde_json::json!({
            "version": BRUSH_LIBRARY_CLONES_VERSION + 1,
            "entries": [],
        });
        fs::write(
            clones_path(&root),
            serde_json::to_vec(&version_mismatch).expect("manifest json"),
        )
        .expect("version-mismatch manifest");
        let scan = scan_library_at(&root);
        assert!(scan.clones.is_empty());
        assert_eq!(scan.entries, vec![base]);
    }

    #[test]
    fn delete_removes_the_bases_clone_rows_and_their_files() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x2468_1357)).expect("base");
        let kept = write_library_entry_at(&root, "kept.png", &probe_mask(0x1357_2468)).expect("kept");
        let clone_a = "a".repeat(64);
        let clone_b = "b".repeat(64);
        let kept_clone = "c".repeat(64);
        write_clone_webp(&root, &clone_a);
        write_clone_webp(&root, &clone_b);
        write_clone_webp(&root, &kept_clone);
        write_clone_manifest(
            &root,
            serde_json::json!([
                serde_json::json!({ "baseDigest": base.digest, "digest": clone_a, "variant": 0 }),
                serde_json::json!({ "baseDigest": base.digest, "digest": clone_b, "variant": 1 }),
                serde_json::json!({ "baseDigest": kept.digest, "digest": kept_clone, "variant": 0 }),
            ]),
        );

        delete_library_entry_at(&root, &base.digest).expect("delete");

        assert!(!mask_path(&root, &base.digest).exists());
        assert!(!mask_path(&root, &clone_a).exists());
        assert!(!mask_path(&root, &clone_b).exists());
        assert!(mask_path(&root, &kept.digest).exists());
        assert!(mask_path(&root, &kept_clone).exists());
        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![kept]);
        assert_eq!(scan.clones.len(), 1);
        assert_eq!(scan.clones[0].digest, kept_clone);
    }

    #[test]
    fn delete_keeps_a_clone_file_that_a_survivor_still_references() {
        let root = scratch_root();
        let gone = write_library_entry_at(&root, "gone.png", &probe_mask(0x0a0a_0b0b)).expect("gone");
        let kept = write_library_entry_at(&root, "kept.png", &probe_mask(0x0b0b_0a0a)).expect("kept");
        let shared = "d".repeat(64);
        write_clone_webp(&root, &shared);
        write_clone_manifest(
            &root,
            serde_json::json!([
                serde_json::json!({ "baseDigest": gone.digest, "digest": shared, "variant": 0 }),
                serde_json::json!({ "baseDigest": kept.digest, "digest": shared, "variant": 0 }),
            ]),
        );

        delete_library_entry_at(&root, &gone.digest).expect("delete");

        assert!(mask_path(&root, &shared).exists(), "the survivor's clone file stays");
        let scan = scan_library_at(&root);
        assert_eq!(scan.entries, vec![kept]);
        assert_eq!(scan.clones.len(), 1);
        assert_eq!(scan.clones[0].digest, shared);
    }

    #[test]
    fn delete_refuses_an_unreadable_clone_manifest_and_keeps_the_row_and_file() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x3141_5926)).expect("base");
        fs::write(clones_path(&root), b"{ not json").expect("garbage manifest");

        let error = delete_library_entry_at(&root, &base.digest).unwrap_err();
        assert!(error.contains("clones-unreadable"), "unexpected error: {error}");
        assert!(mask_path(&root, &base.digest).exists());
        assert_eq!(read_catalog(&root).expect("catalog").entries, vec![base]);
    }

    #[test]
    fn delete_still_removes_orphan_child_rows_when_the_base_row_is_already_gone() {
        let root = scratch_root();
        let base = write_library_entry_at(&root, "base.png", &probe_mask(0x2718_2818)).expect("base");
        let clone = "e".repeat(64);
        write_clone_webp(&root, &clone);
        write_clone_manifest(
            &root,
            serde_json::json!([
                serde_json::json!({ "baseDigest": base.digest, "digest": clone, "variant": 2 }),
            ]),
        );
        // Simulate a delete whose catalog rewrite landed but clone rewrite did not.
        let mut catalog = read_catalog(&root).expect("catalog");
        catalog.entries.clear();
        write_catalog(&root, &catalog).expect("catalog without base");
        assert!(mask_path(&root, &base.digest).exists());

        delete_library_entry_at(&root, &base.digest).expect("healing delete");

        assert!(!mask_path(&root, &base.digest).exists());
        assert!(!mask_path(&root, &clone).exists());
        assert!(read_clones_for_mutation(&root).expect("manifest").is_empty());
    }

    #[test]
    fn the_clone_leg_is_capped_at_max_clone_entries() {
        assert_eq!(MAX_CLONE_ENTRIES, 4096);
        let root = scratch_root();
        let clone_digest = "6".repeat(64);
        write_clone_webp(&root, &clone_digest);
        // More than MAX_CLONE_ENTRIES candidate rows: every synthetic base is
        // present in the digest set and claims the same (usable) clone file —
        // only (baseDigest, variant) must be unique — and the leg truncates.
        let base_count = MAX_CLONE_ENTRIES / 4 + 4;
        let mut base_digests = std::collections::HashSet::new();
        let mut rows = Vec::new();
        for base_index in 0..base_count {
            let base_digest = format!("{:064x}", base_index);
            base_digests.insert(base_digest.clone());
            for variant in 0..=MAX_CLONE_VARIANT {
                rows.push(serde_json::json!({
                    "baseDigest": base_digest,
                    "digest": clone_digest,
                    "variant": variant,
                }));
            }
        }
        write_clone_manifest(&root, serde_json::Value::Array(rows));

        let clones = read_clone_entries_lenient(&root, &base_digests);
        assert_eq!(clones.len(), MAX_CLONE_ENTRIES);
    }

    #[test]
    fn clone_digests_are_validated_like_catalog_rows_and_the_manifest_name_is_fixed() {
        for bad in [
            "",
            "abc",
            "ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789",
            "../0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcd",
        ] {
            assert!(!valid_digest(bad));
        }
        // T-07: the manifest name is fixed inside the root — no renderer path
        // ever crosses the boundary.
        assert_eq!(
            clones_path(Path::new("/fixed/root")),
            Path::new("/fixed/root/clones.json")
        );
    }
}
