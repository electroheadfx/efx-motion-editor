//! Studio saved brush-response home catalog (quick 261202-m70).
//!
//! ```text
//! root    = <home>/.config/efx-motion/brush-responses/   (machine resource)
//! index   = catalog.json                                 ({ version: 1, entries: [...] })
//! row     = one saved user response                      (resp-<uuid v4 simple>)
//! ```
//!
//! The Rust home catalog is the machine truth; the renderer store mirrors it.
//! Replace-only by construction — nothing here appends behind the catalog.

use crate::services::script_library::{atomic_write_bytes, reject_symlink};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard, OnceLock};

/// `catalog.json`'s format version.
pub const BRUSH_RESPONSES_CATALOG_VERSION: u32 = 1;

/// Upper bound on a readable `catalog.json` — a bounded parse.
const MAX_CATALOG_BYTES: u64 = 4 * 1024 * 1024;

/// Upper bound on saved rows (the wire guard's cap).
const MAX_ENTRIES: usize = 500;

/// Upper bound on a response name.
const MAX_NAME_CHARS: usize = 80;

/// Upper bound on a captured params map.
const MAX_PARAMS_KEYS: usize = 40;

/// The longest bundled texture id the wire accepts.
const MAX_TEXTURE_ID_CHARS: usize = 128;
/// The factory-response id that owns the shared preview (e.g. `bristle-round`).
const MAX_BASE_PRESET_ID_CHARS: usize = 64;

/// A saved response may bind only a tip every machine ships.
const TEXTURE_ID_PREFIX: &str = "wc/default-";

/// The tools that own a save surface (never the Eraser or the Blender).
const RESPONSE_TOOLS: [&str; 3] = ["brush", "watercolor", "water"];

/// `resp-` + 8..56 chars of `[a-z0-9-]` (the shared wire bounds).
const ID_PREFIX: &str = "resp-";

/// One saved user response. `sizePx` is the VISIBLE integer Brush size in
/// 1..512 — the renderer lands it through the ONE px law; `textureId` names a
/// bundled tip or null for procedural.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushResponseEntry {
    pub id: String,
    pub tool: String,
    pub name: String,
    pub size_px: u32,
    pub params: BTreeMap<String, f64>,
    pub texture_id: Option<String>,
    /// The factory response this snapshot was saved from (the shared preview).
    /// A legacy row without it reads as the family's landing brush.
    #[serde(default = "default_base_preset_id")]
    pub base_preset_id: String,
}

/// The capture the renderer sends for a save — the id is minted here, never
/// trusted from the wire.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushResponseDraft {
    pub tool: String,
    pub name: String,
    pub size_px: u32,
    pub params: BTreeMap<String, f64>,
    #[serde(default)]
    pub texture_id: Option<String>,
    #[serde(default = "default_base_preset_id")]
    pub base_preset_id: String,
}

fn default_base_preset_id() -> String {
    "bristle-round".to_string()
}

/// The answer to a `.mce` merge: the whole catalog plus how many rows the open
/// actually imported (0 = the project was already fully present).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrushResponsesMergeResult {
    pub entries: Vec<BrushResponseEntry>,
    pub imported: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BrushResponsesCatalog {
    #[serde(default)]
    version: u32,
    #[serde(default)]
    entries: Vec<BrushResponseEntry>,
}

impl Default for BrushResponsesCatalog {
    fn default() -> Self {
        Self {
            version: BRUSH_RESPONSES_CATALOG_VERSION,
            entries: Vec::new(),
        }
    }
}

/// The fixed home root. Derived HERE only — no command takes a path from the
/// renderer (the package/cache scope law). Mirrors `commands/config.rs`'s HOME
/// convention (not the `dirs` crate, which maps to Library/Application Support).
pub(crate) fn responses_root() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_else(|_| "/tmp".into()))
        .join(".config/efx-motion/brush-responses")
}

fn catalog_path(root: &Path) -> PathBuf {
    root.join("catalog.json")
}

fn responses_lock() -> &'static Mutex<()> {
    static RESPONSES_LOCK: OnceLock<Mutex<()>> = OnceLock::new();
    RESPONSES_LOCK.get_or_init(|| Mutex::new(()))
}

fn lock_responses() -> MutexGuard<'static, ()> {
    // A poisoned lock still serialises: every write is atomic, so nothing
    // inside the critical section leaves a half-written file behind.
    responses_lock()
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// Read `catalog.json` for a MUTATION — never for the scan.
///
/// Absent is `Ok(default)`. Present-but-unreadable is an ERROR, not an empty
/// list: every mutation rewrites the whole catalog, so degrading to empty here
/// would serialize a fresh document and drop every sibling row. A symlinked
/// catalog, a non-regular file, an oversized document and a whole-document
/// parse failure all refuse instead. The scan keeps its own deliberately
/// lenient reader below.
///
/// ROW-level policy is the scan's: a row that parses but fails [`valid_entry`],
/// and every repeated id after the first, are dropped from the in-memory
/// catalog. A mutation answer (and every rewrite) therefore never carries a
/// row the lenient scan or the renderer guard would drop — one corrupt-but-
/// parseable row can no longer freeze the Studio's saved-response list.
fn read_catalog(root: &Path) -> Result<BrushResponsesCatalog, String> {
    let path = catalog_path(root);
    reject_symlink(&path, "brush responses catalog")
        .map_err(|_| "catalog-unreadable".to_string())?;
    let metadata = match fs::metadata(&path) {
        Ok(metadata) => metadata,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            return Ok(BrushResponsesCatalog::default())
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
    let mut catalog: BrushResponsesCatalog =
        serde_json::from_slice(&bytes).map_err(|_| "catalog-unreadable".to_string())?;
    if catalog.version == 0 {
        catalog.version = BRUSH_RESPONSES_CATALOG_VERSION;
    }
    retain_valid_unique_entries(&mut catalog.entries);
    Ok(catalog)
}

fn write_catalog(root: &Path, catalog: &BrushResponsesCatalog) -> Result<(), String> {
    fs::create_dir_all(root)
        .map_err(|error| format!("could not create brush responses root: {error}"))?;
    reject_symlink(root, "brush responses root")?;
    let bytes = serde_json::to_vec_pretty(catalog)
        .map_err(|error| format!("could not serialize brush responses catalog: {error}"))?;
    atomic_write_bytes(&catalog_path(root), &bytes, true)
}

/// Read `catalog.json` for the SCAN path: every malformed or forged row is
/// dropped INDIVIDUALLY, never the whole list. A hostile catalog (symlinked,
/// oversized, unparseable) reads as empty. A repeated id keeps the first row.
fn read_catalog_entries_lenient(root: &Path) -> Vec<BrushResponseEntry> {
    let path = catalog_path(root);
    if reject_symlink(&path, "brush responses catalog").is_err() {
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
    let Ok(document) = serde_json::from_slice::<Value>(&bytes) else {
        return Vec::new();
    };
    let Some(raw_entries) = document.get("entries").and_then(Value::as_array) else {
        return Vec::new();
    };
    let mut entries: Vec<BrushResponseEntry> = Vec::new();
    for raw in raw_entries {
        let Ok(entry) = serde_json::from_value::<BrushResponseEntry>(raw.clone()) else {
            continue;
        };
        entries.push(entry);
    }
    retain_valid_unique_entries(&mut entries);
    entries
}

fn scan_at(root: &Path) -> Vec<BrushResponseEntry> {
    read_catalog_entries_lenient(root)
}

/// `resp-` + 8..56 chars of `[a-z0-9-]`. Anything else is refused before it
/// can become a catalog key or a wire id.
pub(crate) fn valid_response_id(value: &str) -> bool {
    let Some(suffix) = value.strip_prefix(ID_PREFIX) else {
        return false;
    };
    (8..=56).contains(&suffix.len())
        && suffix
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

fn new_response_id() -> String {
    format!("resp-{}", uuid::Uuid::new_v4().simple())
}

fn normalize_name(value: &str) -> Result<String, String> {
    let value = value.trim().to_string();
    if value.is_empty() || value.chars().count() > MAX_NAME_CHARS
        || value.chars().any(char::is_control)
    {
        return Err("invalid-name".to_string());
    }
    Ok(value)
}

fn validate_tool(tool: &str) -> Result<(), String> {
    if RESPONSE_TOOLS.contains(&tool) {
        Ok(())
    } else {
        Err("invalid-tool".to_string())
    }
}

fn validate_size(size_px: u32) -> Result<(), String> {
    if (1..=512).contains(&size_px) {
        Ok(())
    } else {
        Err("invalid-size".to_string())
    }
}

fn validate_params(params: &BTreeMap<String, f64>) -> Result<(), String> {
    if params.len() > MAX_PARAMS_KEYS {
        return Err("invalid-params".to_string());
    }
    if params.values().any(|value| !value.is_finite()) {
        return Err("invalid-params".to_string());
    }
    Ok(())
}

fn validate_texture(texture_id: Option<&str>) -> Result<(), String> {
    let Some(texture_id) = texture_id else {
        return Ok(());
    };
    if texture_id.len() <= MAX_TEXTURE_ID_CHARS && texture_id.starts_with(TEXTURE_ID_PREFIX) {
        Ok(())
    } else {
        Err("invalid-texture".to_string())
    }
}

fn validate_base_preset_id(value: &str) -> Result<(), String> {
    if (1..=MAX_BASE_PRESET_ID_CHARS).contains(&value.len())
        && value
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
    {
        Ok(())
    } else {
        Err("invalid-base-preset".to_string())
    }
}

/// Same-tool name comparison is trimmed and case-insensitive.
fn names_equal(a: &str, b: &str) -> bool {
    a.trim().to_lowercase() == b.trim().to_lowercase()
}

/// Fit `base + suffix` under the 80-char cap by truncating the base only.
fn fit_with_suffix(base: &str, suffix: &str) -> String {
    let max_base_chars = MAX_NAME_CHARS.saturating_sub(suffix.chars().count());
    let truncated: String = base.chars().take(max_base_chars).collect();
    format!("{}{}", truncated.trim_end(), suffix)
}

fn name_taken(entries: &[BrushResponseEntry], tool: &str, name: &str) -> bool {
    entries
        .iter()
        .any(|entry| entry.tool == tool && names_equal(&entry.name, name))
}

/// Save auto-suffixes a taken same-tool name (` 2`, ` 3`, …), truncating the
/// base so the suffixed name still fits the 80-char cap.
fn unique_name_for_save(entries: &[BrushResponseEntry], tool: &str, desired: &str) -> String {
    if !name_taken(entries, tool, desired) {
        return desired.to_string();
    }
    let mut n: u32 = 2;
    loop {
        let candidate = fit_with_suffix(desired, &format!(" {n}"));
        if !name_taken(entries, tool, &candidate) {
            return candidate;
        }
        n += 1;
    }
}

fn same_snapshot(entry: &BrushResponseEntry, draft: &BrushResponseDraft) -> bool {
    entry.tool == draft.tool
        && entry.size_px == draft.size_px
        && entry.texture_id == draft.texture_id
        && entry.base_preset_id == draft.base_preset_id
        && entry.params == draft.params
}

fn entry_from_draft(draft: BrushResponseDraft, name: String) -> BrushResponseEntry {
    BrushResponseEntry {
        id: new_response_id(),
        tool: draft.tool,
        name,
        size_px: draft.size_px,
        params: draft.params,
        texture_id: draft.texture_id,
        base_preset_id: draft.base_preset_id,
    }
}

fn valid_entry(entry: &BrushResponseEntry) -> bool {
    valid_response_id(&entry.id)
        && validate_tool(&entry.tool).is_ok()
        && normalize_name(&entry.name).is_ok()
        && validate_size(entry.size_px).is_ok()
        && validate_params(&entry.params).is_ok()
        && validate_texture(entry.texture_id.as_deref()).is_ok()
        && validate_base_preset_id(&entry.base_preset_id).is_ok()
}

/// Drop every row the lenient scan or the renderer guard would drop: an
/// invalid field and every repeated id after the first. Shared by the scan
/// and the strict mutation read so both lists are always the same subset.
fn retain_valid_unique_entries(entries: &mut Vec<BrushResponseEntry>) {
    let mut seen_ids = HashSet::new();
    entries.retain(|entry| valid_entry(entry) && seen_ids.insert(entry.id.clone()));
}

/// Save the active tool's capture. Every refusal leaves the catalog untouched.
fn save_at(root: &Path, draft: BrushResponseDraft) -> Result<Vec<BrushResponseEntry>, String> {
    validate_tool(&draft.tool)?;
    let name = normalize_name(&draft.name)?;
    validate_size(draft.size_px)?;
    validate_params(&draft.params)?;
    validate_texture(draft.texture_id.as_deref())?;
    validate_base_preset_id(&draft.base_preset_id)?;

    let mut catalog = read_catalog(root)?;
    if catalog.entries.len() >= MAX_ENTRIES {
        return Err("catalog-full".to_string());
    }
    let name = unique_name_for_save(&catalog.entries, &draft.tool, &name);
    catalog.entries.push(entry_from_draft(draft, name));
    write_catalog(root, &catalog)?;
    Ok(catalog.entries)
}

/// Rename one row. Refuses a name taken by ANOTHER same-tool row
/// (case-insensitive); a case-only rename of the row itself is allowed.
fn rename_at(root: &Path, id: &str, name: &str) -> Result<Vec<BrushResponseEntry>, String> {
    let name = normalize_name(name)?;
    let mut catalog = read_catalog(root)?;
    let Some(index) = catalog.entries.iter().position(|entry| entry.id == id) else {
        return Err("unknown-id".to_string());
    };
    let tool = catalog.entries[index].tool.clone();
    let taken = catalog
        .entries
        .iter()
        .enumerate()
        .any(|(other, entry)| other != index && entry.tool == tool && names_equal(&entry.name, &name));
    if taken {
        return Err("name-taken".to_string());
    }
    if catalog.entries[index].name == name {
        return Ok(catalog.entries);
    }
    catalog.entries[index].name = name;
    write_catalog(root, &catalog)?;
    Ok(catalog.entries)
}

/// Delete one row. A missing id is Ok and rewrites nothing.
fn delete_at(root: &Path, id: &str) -> Result<Vec<BrushResponseEntry>, String> {
    let mut catalog = read_catalog(root)?;
    let Some(index) = catalog.entries.iter().position(|entry| entry.id == id) else {
        return Ok(catalog.entries);
    };
    catalog.entries.remove(index);
    write_catalog(root, &catalog)?;
    Ok(catalog.entries)
}

/// Merge a project's `.mce` responses into the home catalog (design law 12).
///
/// Each incoming row is validated and sanitized; invalid rows are skipped
/// individually. No same-tool case-insensitive name → import with a fresh id.
/// An identical snapshot under that name → skip (re-open idempotence). Same
/// name, different content → import as `Name (imported)`, then
/// `Name (imported 2)`, …, skipping a suffixed name that already holds the
/// identical snapshot. The catalog is rewritten only when something imported.
fn merge_at(root: &Path, incoming: Vec<Value>) -> Result<BrushResponsesMergeResult, String> {
    let mut catalog = read_catalog(root)?;
    let before_len = catalog.entries.len();

    for raw in incoming {
        if catalog.entries.len() >= MAX_ENTRIES {
            break;
        }
        let Ok(draft) = serde_json::from_value::<BrushResponseDraft>(raw) else {
            continue;
        };
        let Ok(name) = normalize_name(&draft.name) else {
            continue;
        };
        if validate_tool(&draft.tool).is_err()
            || validate_size(draft.size_px).is_err()
            || validate_params(&draft.params).is_err()
            || validate_texture(draft.texture_id.as_deref()).is_err()
        {
            continue;
        }

        let base_index = catalog
            .entries
            .iter()
            .position(|entry| entry.tool == draft.tool && names_equal(&entry.name, &name));
        let Some(base_index) = base_index else {
            catalog.entries.push(entry_from_draft(draft, name));
            continue;
        };
        if same_snapshot(&catalog.entries[base_index], &draft) {
            continue;
        }

        let mut n: u32 = 1;
        loop {
            let suffix = if n == 1 {
                " (imported)".to_string()
            } else {
                format!(" (imported {n})")
            };
            let candidate = fit_with_suffix(&name, &suffix);
            let existing_index = catalog.entries.iter().position(|entry| {
                entry.tool == draft.tool && names_equal(&entry.name, &candidate)
            });
            match existing_index {
                None => {
                    catalog.entries.push(entry_from_draft(draft, candidate));
                    break;
                }
                Some(other) => {
                    if same_snapshot(&catalog.entries[other], &draft) {
                        // This exact row was imported by a previous open.
                        break;
                    }
                    n += 1;
                }
            }
        }
    }

    let imported = catalog.entries.len() - before_len;
    if imported > 0 {
        write_catalog(root, &catalog)?;
    }
    Ok(BrushResponsesMergeResult {
        entries: catalog.entries,
        imported,
    })
}

/// Scan the home catalog at app boot. Never fails: a missing or hostile
/// catalog reads as empty and malformed rows are dropped individually.
#[tauri::command(async)]
pub fn brush_responses_scan() -> Result<Vec<BrushResponseEntry>, String> {
    let _guard = lock_responses();
    Ok(scan_at(&responses_root()))
}

/// Save one captured response; returns the whole catalog on success.
#[tauri::command(async)]
pub fn brush_responses_save(entry: BrushResponseDraft) -> Result<Vec<BrushResponseEntry>, String> {
    let _guard = lock_responses();
    save_at(&responses_root(), entry)
}

/// Rename one saved response; returns the whole catalog on success.
#[tauri::command(async)]
pub fn brush_responses_rename(id: String, name: String) -> Result<Vec<BrushResponseEntry>, String> {
    let _guard = lock_responses();
    rename_at(&responses_root(), &id, &name)
}

/// Delete one saved response; returns the whole catalog on success.
#[tauri::command(async)]
pub fn brush_responses_delete(id: String) -> Result<Vec<BrushResponseEntry>, String> {
    let _guard = lock_responses();
    delete_at(&responses_root(), &id)
}

/// Import a project's saved responses into the home catalog.
#[tauri::command(async)]
pub fn brush_responses_merge(entries: Vec<Value>) -> Result<BrushResponsesMergeResult, String> {
    let _guard = lock_responses();
    merge_at(&responses_root(), entries)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{json, Value};
    use std::collections::BTreeMap;
    use std::fs;
    use std::path::PathBuf;

    fn scratch_root() -> PathBuf {
        let root = std::env::temp_dir().join(format!(
            "efx-brush-responses-test-{}",
            uuid::Uuid::new_v4()
        ));
        fs::create_dir_all(&root).expect("scratch root");
        root
    }

    fn draft(tool: &str, name: &str, size_px: u32) -> BrushResponseDraft {
        BrushResponseDraft {
            tool: tool.to_string(),
            name: name.to_string(),
            size_px,
            params: BTreeMap::from([
                ("granulation".to_string(), 44.0),
                ("load".to_string(), 60.0),
            ]),
            texture_id: Some("wc/default-wootha-017".to_string()),
            base_preset_id: "bristle-round".to_string(),
        }
    }

    fn seeded_entry(index: usize) -> BrushResponseEntry {
        BrushResponseEntry {
            id: format!("resp-seed-{index:04}"),
            tool: "brush".to_string(),
            name: format!("Seed {index}"),
            size_px: 60,
            params: BTreeMap::from([("granulation".to_string(), 44.0)]),
            texture_id: None,
            base_preset_id: "bristle-round".to_string(),
        }
    }

    fn merge_row(tool: &str, name: &str, size_px: u32) -> Value {
        json!({
            "id": "resp-ignored-0001",
            "tool": tool,
            "name": name,
            "sizePx": size_px,
            "params": { "granulation": 44 },
            "textureId": null,
        })
    }

    // -----------------------------------------------------------------------
    // Catalog read / scan
    // -----------------------------------------------------------------------

    #[test]
    fn a_missing_catalog_reads_as_empty_and_the_scan_is_empty() {
        let root = scratch_root();
        let catalog = read_catalog(&root).expect("no catalog yet is fine");
        assert_eq!(catalog.version, BRUSH_RESPONSES_CATALOG_VERSION);
        assert!(catalog.entries.is_empty());
        assert!(scan_at(&root).is_empty());
    }

    #[test]
    fn a_garbage_catalog_scans_empty() {
        let root = scratch_root();
        fs::write(catalog_path(&root), b"not json at all").expect("garbage catalog");
        assert!(scan_at(&root).is_empty());
    }

    #[test]
    fn the_scan_drops_malformed_rows_individually_and_dedupes_ids() {
        let root = scratch_root();
        let document = json!({
            "version": 1,
            "entries": [
                seeded_entry(0),
                { "id": "../escape-0001", "tool": "brush", "name": "Bad id", "sizePx": 60, "params": {}, "textureId": null },
                { "id": "resp-badtool-01", "tool": "lift", "name": "Bad tool", "sizePx": 60, "params": {}, "textureId": null },
                { "id": "resp-floatsize-1", "tool": "brush", "name": "Bad size", "sizePx": 1.5, "params": {}, "textureId": null },
                { "id": "resp-goodsib-01", "tool": "water", "name": "Sibling", "sizePx": 90, "params": {}, "textureId": null },
                { "id": "resp-seed-0000", "tool": "brush", "name": "Duplicate id", "sizePx": 70, "params": {}, "textureId": null }
            ]
        });
        fs::write(
            catalog_path(&root),
            serde_json::to_vec(&document).expect("catalog json"),
        )
        .expect("catalog");

        let entries = scan_at(&root);
        assert_eq!(entries.len(), 2);
        assert_eq!(entries[0].id, "resp-seed-0000");
        assert_eq!(entries[0].name, "Seed 0", "a duplicate id keeps the first row");
        assert_eq!(entries[1].id, "resp-goodsib-01");
    }

    fn write_catalog_with_hostile_rows(root: &Path) {
        let document = json!({
            "version": 1,
            "entries": [
                seeded_entry(0),
                { "id": "resp-badtool-01", "tool": "lift", "name": "Bad tool", "sizePx": 60, "params": {}, "textureId": null },
                { "id": "resp-seed-0000", "tool": "brush", "name": "Duplicate id", "sizePx": 70, "params": {}, "textureId": null }
            ]
        });
        fs::write(catalog_path(root), serde_json::to_vec(&document).expect("catalog json"))
            .expect("catalog");
    }

    fn assert_answer_never_carries_hostile_rows(entries: &[BrushResponseEntry]) {
        assert!(
            entries.iter().all(valid_entry),
            "a mutation answer carries only valid rows"
        );
        let mut ids = HashSet::new();
        assert!(
            entries.iter().all(|entry| ids.insert(entry.id.clone())),
            "a mutation answer carries unique ids"
        );
    }

    #[test]
    fn mutation_answers_omit_parseable_but_invalid_and_duplicate_rows() {
        let root = scratch_root();

        write_catalog_with_hostile_rows(&root);
        let entries = save_at(&root, draft("brush", "Next", 60)).expect("save");
        assert_answer_never_carries_hostile_rows(&entries);
        assert_eq!(entries.len(), 2, "the valid row and the new row; duplicate id kept once");
        assert!(entries.iter().all(|entry| entry.id != "resp-badtool-01"));

        write_catalog_with_hostile_rows(&root);
        let entries = rename_at(&root, "resp-seed-0000", "Renamed").expect("rename");
        assert_answer_never_carries_hostile_rows(&entries);
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].name, "Renamed");
        // The rewrite self-heals the file: the hostile rows are gone.
        let on_disk = scan_at(&root);
        assert_eq!(on_disk.len(), 1);
        assert_eq!(on_disk[0].name, "Renamed");

        write_catalog_with_hostile_rows(&root);
        let entries = delete_at(&root, "resp-seed-0000").expect("delete");
        assert_answer_never_carries_hostile_rows(&entries);
        assert!(entries.is_empty());

        write_catalog_with_hostile_rows(&root);
        let result = merge_at(&root, vec![merge_row("brush", "Incoming", 60)]).expect("merge");
        assert_eq!(result.imported, 1);
        assert_answer_never_carries_hostile_rows(&result.entries);
        assert_eq!(result.entries.len(), 2);
    }

    #[test]
    fn a_zero_import_merge_answers_the_filtered_catalog_without_rewriting() {
        let root = scratch_root();
        write_catalog_with_hostile_rows(&root);
        let before = fs::read(catalog_path(&root)).expect("catalog before");

        let result = merge_at(&root, Vec::new()).expect("merge nothing");
        assert_eq!(result.imported, 0);
        assert_answer_never_carries_hostile_rows(&result.entries);
        assert_eq!(result.entries.len(), 1);
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            before,
            "a zero-import merge rewrites nothing"
        );
    }

    #[test]
    fn an_oversized_catalog_is_refused_rather_than_rewritten_short() {
        let root = scratch_root();
        fs::write(catalog_path(&root), vec![b'x'; MAX_CATALOG_BYTES as usize + 1])
            .expect("oversized catalog");
        assert_eq!(
            save_at(&root, draft("brush", "Next", 60)),
            Err("catalog-too-large".to_string())
        );
        assert_eq!(
            fs::metadata(catalog_path(&root)).expect("catalog").len(),
            MAX_CATALOG_BYTES + 1,
            "the refused save must not rewrite the catalog"
        );
        assert!(scan_at(&root).is_empty(), "a hostile catalog scans empty");
    }

    #[cfg(unix)]
    #[test]
    fn a_symlinked_catalog_refuses_a_mutation_and_scans_empty() {
        let root = scratch_root();
        let elsewhere = scratch_root().join("real-catalog.json");
        fs::write(&elsewhere, br#"{ "version": 1, "entries": [] }"#).expect("real catalog");
        std::os::unix::fs::symlink(&elsewhere, catalog_path(&root)).expect("symlink catalog");

        assert_eq!(
            save_at(&root, draft("brush", "Through the link", 60)),
            Err("catalog-unreadable".to_string())
        );
        assert_eq!(
            fs::read(&elsewhere).expect("real catalog survives"),
            br#"{ "version": 1, "entries": [] }"#
        );
        assert!(scan_at(&root).is_empty(), "a hostile catalog scans empty");
    }

    // -----------------------------------------------------------------------
    // Save capture
    // -----------------------------------------------------------------------

    #[test]
    fn save_mints_a_resp_id_and_round_trips_camel_case_json() {
        let root = scratch_root();
        let entries = save_at(&root, draft("brush", "  My Gouache  ", 120)).expect("save");
        assert_eq!(entries.len(), 1);
        let saved = &entries[0];
        assert!(
            valid_response_id(&saved.id),
            "minted id '{}' must match the wire pattern",
            saved.id
        );
        assert!(saved.id.starts_with("resp-"));
        assert_eq!(saved.tool, "brush");
        assert_eq!(saved.name, "My Gouache", "the name is trimmed");
        assert_eq!(saved.size_px, 120);
        assert_eq!(saved.texture_id.as_deref(), Some("wc/default-wootha-017"));
        assert_eq!(saved.params.get("granulation"), Some(&44.0));

        // The file on disk is camelCase, exactly as the renderer reads it.
        let document: Value =
            serde_json::from_slice(&fs::read(catalog_path(&root)).expect("catalog bytes"))
                .expect("catalog json");
        assert_eq!(document["version"].as_u64(), Some(1));
        let row = &document["entries"][0];
        assert_eq!(row["sizePx"].as_u64(), Some(120));
        assert_eq!(row["textureId"].as_str(), Some("wc/default-wootha-017"));
        assert_eq!(row["params"]["granulation"].as_f64(), Some(44.0));
        assert!(row.get("size_px").is_none(), "never the snake_case field name");
        assert!(row.get("texture_id").is_none());

        // A second read sees the same entry (round trip).
        assert_eq!(
            read_catalog(&root).expect("catalog readable").entries,
            entries
        );
    }

    #[test]
    fn save_refuses_a_size_outside_the_integer_px_band() {
        let root = scratch_root();
        assert_eq!(
            save_at(&root, draft("brush", "Low", 0)),
            Err("invalid-size".to_string())
        );
        assert_eq!(
            save_at(&root, draft("brush", "High", 513)),
            Err("invalid-size".to_string())
        );
        assert!(!catalog_path(&root).exists(), "a refused save writes nothing");
        // The band edges save fine.
        save_at(&root, draft("brush", "Min", 1)).expect("1 px saves");
        save_at(&root, draft("brush", "Max", 512)).expect("512 px saves");
    }

    #[test]
    fn a_non_integer_or_missing_size_never_deserializes_as_a_draft() {
        let base = |size: Value| {
            json!({
                "tool": "brush",
                "name": "Bad size",
                "sizePx": size,
                "params": { "granulation": 44 },
                "textureId": null,
            })
        };
        for bad in [json!(1.5), json!("60"), json!(-1), json!(null)] {
            assert!(
                serde_json::from_value::<BrushResponseDraft>(base(bad.clone())).is_err(),
                "sizePx {bad} must not deserialize"
            );
        }
        let mut missing = base(json!(60));
        missing.as_object_mut().expect("object").remove("sizePx");
        assert!(serde_json::from_value::<BrushResponseDraft>(missing).is_err());
        assert!(serde_json::from_value::<BrushResponseDraft>(base(json!(60))).is_ok());
    }

    #[test]
    fn save_refuses_the_malformed_fields_with_their_own_labels() {
        let root = scratch_root();

        assert_eq!(
            save_at(&root, draft("brush", "   ", 60)),
            Err("invalid-name".to_string())
        );
        assert_eq!(
            save_at(&root, draft("brush", &"x".repeat(MAX_NAME_CHARS + 1), 60)),
            Err("invalid-name".to_string())
        );
        assert_eq!(
            save_at(&root, draft("brush", "a\u{0007}b", 60)),
            Err("invalid-name".to_string())
        );

        assert_eq!(
            save_at(&root, draft("lift", "Lift", 60)),
            Err("invalid-tool".to_string())
        );
        assert_eq!(
            save_at(&root, draft("eraser", "Eraser", 60)),
            Err("invalid-tool".to_string())
        );

        let mut too_many_params = draft("brush", "Many", 60);
        too_many_params.params = (0..MAX_PARAMS_KEYS + 1)
            .map(|index| (format!("p{index}"), index as f64))
            .collect();
        assert_eq!(
            save_at(&root, too_many_params),
            Err("invalid-params".to_string())
        );

        let mut custom_texture = draft("brush", "Custom", 60);
        custom_texture.texture_id = Some("wc/custom-0123456789abcdef".to_string());
        assert_eq!(
            save_at(&root, custom_texture),
            Err("invalid-texture".to_string())
        );

        let mut not_bundled = draft("brush", "Bare", 60);
        not_bundled.texture_id = Some("not-a-texture".to_string());
        assert_eq!(
            save_at(&root, not_bundled),
            Err("invalid-texture".to_string())
        );

        let mut long_texture = draft("brush", "Long", 60);
        long_texture.texture_id = Some(format!("wc/default-{}", "x".repeat(MAX_TEXTURE_ID_CHARS)));
        assert_eq!(
            save_at(&root, long_texture),
            Err("invalid-texture".to_string())
        );

        assert!(!catalog_path(&root).exists(), "no refusal writes a catalog");
    }

    #[test]
    fn the_base_preset_id_is_validated_and_legacy_rows_default() {
        let root = scratch_root();

        let mut path_like = draft("brush", "Bad base", 60);
        path_like.base_preset_id = "../escape".to_string();
        assert_eq!(
            save_at(&root, path_like),
            Err("invalid-base-preset".to_string())
        );

        let mut too_long = draft("brush", "Long base", 60);
        too_long.base_preset_id = "x".repeat(MAX_BASE_PRESET_ID_CHARS + 1);
        assert_eq!(
            save_at(&root, too_long),
            Err("invalid-base-preset".to_string())
        );

        let saved = save_at(&root, draft("brush", "Base", 60)).expect("a valid base saves");
        assert_eq!(saved.last().expect("row").base_preset_id, "bristle-round");

        let legacy: BrushResponseEntry = serde_json::from_value(json!({
            "id": "resp-legacy-0001",
            "tool": "brush",
            "name": "Legacy",
            "sizePx": 60,
            "params": { "granulation": 44 },
            "textureId": null,
        }))
        .expect("a legacy row without the field reads");
        assert_eq!(legacy.base_preset_id, "bristle-round");
        assert!(valid_entry(&legacy));
    }

    #[test]
    fn every_whitelisted_tool_saves() {
        let root = scratch_root();
        for tool in RESPONSE_TOOLS {
            let entries = save_at(&root, draft(tool, tool, 60)).expect("tool saves");
            assert_eq!(entries.last().expect("row").tool, tool);
        }
        assert_eq!(
            read_catalog(&root).expect("catalog readable").entries.len(),
            RESPONSE_TOOLS.len()
        );
    }

    #[test]
    fn save_suffixes_a_taken_name_within_the_same_tool_only() {
        let root = scratch_root();
        save_at(&root, draft("brush", "My Gouache", 60)).expect("first");
        let entries = save_at(&root, draft("brush", "my gouache", 70)).expect("second");
        // The suffix rides on the incoming spelling; the collision test is
        // case-insensitive, so the stored row still keeps its own label.
        assert_eq!(entries.last().expect("row").name, "my gouache 2");

        let entries = save_at(&root, draft("water", "My Gouache", 80)).expect("other tool");
        assert_eq!(
            entries.last().expect("row").name,
            "My Gouache",
            "the suffix is tool-scoped"
        );
        assert_eq!(entries.last().expect("row").tool, "water");

        let entries = save_at(&root, draft("brush", "My Gouache", 90)).expect("third");
        assert_eq!(entries.last().expect("row").name, "My Gouache 3");
    }

    #[test]
    fn a_suffixed_save_name_keeps_the_eighty_char_cap() {
        let root = scratch_root();
        let long = "y".repeat(MAX_NAME_CHARS);
        save_at(&root, draft("brush", &long, 60)).expect("first");
        let entries = save_at(&root, draft("brush", &long, 70)).expect("second");
        let suffixed = &entries.last().expect("row").name;
        assert!(suffixed.chars().count() <= MAX_NAME_CHARS);
        assert!(suffixed.ends_with(" 2"));
    }

    #[test]
    fn a_suffixed_emoji_name_stays_renderer_valid_in_code_points() {
        let root = scratch_root();
        let emoji = "😀".repeat(40);
        assert_eq!(emoji.chars().count(), 40);
        assert_eq!(
            emoji.encode_utf16().count(),
            80,
            "non-BMP names take two UTF-16 units per character"
        );

        save_at(&root, draft("brush", &emoji, 60)).expect("first");
        let entries = save_at(&root, draft("brush", &emoji, 70)).expect("second");
        let suffixed = &entries.last().expect("row").name;
        assert!(suffixed.ends_with(" 2"));
        assert_eq!(suffixed.chars().count(), 42);
        assert!(
            suffixed.chars().count() <= MAX_NAME_CHARS,
            "the renderer now counts code points, matching chars().count()"
        );
        assert!(
            suffixed.encode_utf16().count() > MAX_NAME_CHARS,
            "the suffix crosses the 80 UTF-16 units; only the shared code-point cap keeps it valid"
        );
    }

    #[test]
    fn save_refuses_when_the_catalog_holds_its_maximum() {
        let root = scratch_root();
        let entries: Vec<BrushResponseEntry> = (0..MAX_ENTRIES).map(seeded_entry).collect();
        let catalog = BrushResponsesCatalog {
            version: BRUSH_RESPONSES_CATALOG_VERSION,
            entries,
        };
        write_catalog(&root, &catalog).expect("seed catalog");
        let before = fs::read(catalog_path(&root)).expect("catalog before");
        assert_eq!(
            save_at(&root, draft("brush", "One more", 60)),
            Err("catalog-full".to_string())
        );
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            before,
            "a refused save is byte-identical"
        );
    }

    // -----------------------------------------------------------------------
    // Rename / delete
    // -----------------------------------------------------------------------

    #[test]
    fn rename_updates_the_row_and_respects_same_tool_name_taking() {
        let root = scratch_root();
        let entries = save_at(&root, draft("brush", "First", 60)).expect("first");
        let first_id = entries[0].id.clone();
        save_at(&root, draft("brush", "Second", 70)).expect("second");

        // Free name: commit.
        let entries = rename_at(&root, &first_id, "  Renamed  ").expect("rename");
        let renamed = entries.iter().find(|entry| entry.id == first_id).expect("row");
        assert_eq!(renamed.name, "Renamed");
        assert_eq!(renamed.size_px, 60, "rename touches the name only");

        // Taken by another row of the same tool (case-insensitive): refuse.
        assert_eq!(
            rename_at(&root, &first_id, "second"),
            Err("name-taken".to_string())
        );

        // A case-only rename of this row's own name is allowed.
        let entries = rename_at(&root, &first_id, "RENAMED").expect("case-only rename");
        assert_eq!(
            entries
                .iter()
                .find(|entry| entry.id == first_id)
                .expect("row")
                .name,
            "RENAMED"
        );

        // Taken by another TOOL is not a conflict.
        let second_id = entries
            .iter()
            .find(|entry| entry.name == "Second")
            .expect("second row")
            .id
            .clone();
        save_at(&root, draft("water", "Only Water", 80)).expect("other tool row");
        rename_at(&root, &second_id, "only water").expect("other-tool names never conflict");
    }

    #[test]
    fn rename_refuses_unknown_ids_and_bad_names() {
        let root = scratch_root();
        save_at(&root, draft("brush", "Kept", 60)).expect("save");
        let before = fs::read(catalog_path(&root)).expect("catalog before");
        for bad in ["resp-aaaaaaaa-1111", "nonsense"] {
            assert_eq!(
                rename_at(&root, bad, "Whatever"),
                Err("unknown-id".to_string())
            );
        }
        let id = read_catalog(&root).expect("read").entries[0].id.clone();
        assert_eq!(
            rename_at(&root, &id, "   "),
            Err("invalid-name".to_string())
        );
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            before,
            "refusals rewrite nothing"
        );
    }

    #[test]
    fn delete_removes_the_row_and_a_missing_id_rewrites_nothing() {
        let root = scratch_root();
        let entries = save_at(&root, draft("brush", "Doomed", 60)).expect("save");
        let id = entries[0].id.clone();
        let before_missing = fs::read(catalog_path(&root)).expect("catalog before");

        let entries = delete_at(&root, "resp-aaaaaaaa-1111").expect("missing id is fine");
        assert_eq!(entries.len(), 1);
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog"),
            before_missing,
            "a missing delete rewrites nothing"
        );

        let entries = delete_at(&root, &id).expect("delete");
        assert!(entries.is_empty());
        assert!(read_catalog(&root).expect("read").entries.is_empty());
        // Still idempotent on the second delete.
        delete_at(&root, &id).expect("second delete is a no-op");
    }

    #[test]
    fn every_mutation_refuses_an_unreadable_catalog_and_leaves_it_byte_identical() {
        let root = scratch_root();
        fs::write(catalog_path(&root), b"{ not json").expect("corrupt the catalog");

        assert_eq!(
            save_at(&root, draft("brush", "Next", 60)),
            Err("catalog-unreadable".to_string())
        );
        assert_eq!(
            rename_at(&root, "resp-aaaaaaaa-1111", "Renamed"),
            Err("catalog-unreadable".to_string())
        );
        assert_eq!(
            delete_at(&root, "resp-aaaaaaaa-1111"),
            Err("catalog-unreadable".to_string())
        );
        assert_eq!(
            merge_at(&root, vec![merge_row("brush", "Merged", 60)]).map(|result| result.imported),
            Err("catalog-unreadable".to_string())
        );
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog"),
            b"{ not json"
        );
    }

    // -----------------------------------------------------------------------
    // Merge (.mce project open) — design law 12
    // -----------------------------------------------------------------------

    #[test]
    fn merge_imports_fresh_rows_with_fresh_ids() {
        let root = scratch_root();
        let result = merge_at(
            &root,
            vec![
                merge_row("brush", "Incoming A", 60),
                merge_row("water", "Incoming B", 90),
            ],
        )
        .expect("merge");
        assert_eq!(result.imported, 2);
        assert_eq!(result.entries.len(), 2);
        assert!(valid_response_id(&result.entries[0].id));
        assert!(valid_response_id(&result.entries[1].id));
        assert_ne!(result.entries[0].id, result.entries[1].id);
        assert_ne!(
            result.entries[0].id, "resp-ignored-0001",
            "the incoming id is never trusted"
        );
        assert_eq!(result.entries[0].name, "Incoming A");
        assert_eq!(result.entries[1].tool, "water");
    }

    #[test]
    fn merge_skips_an_identical_snapshot_under_the_same_name() {
        let root = scratch_root();
        merge_at(&root, vec![merge_row("brush", "Same", 60)]).expect("first open");
        let before = fs::read(catalog_path(&root)).expect("catalog before");

        let result = merge_at(&root, vec![merge_row("brush", "same", 60)]).expect("re-open");
        assert_eq!(result.imported, 0);
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            before,
            "a zero-import merge writes nothing"
        );
    }

    #[test]
    fn merge_renames_a_conflict_to_imported_and_stays_idempotent() {
        let root = scratch_root();
        save_at(&root, draft("brush", "Mix", 60)).expect("local row");
        let document = vec![merge_row("brush", "Mix", 120)];

        let result = merge_at(&root, document.clone()).expect("conflict");
        assert_eq!(result.imported, 1);
        assert_eq!(result.entries.last().expect("row").name, "Mix (imported)");

        let before = fs::read(catalog_path(&root)).expect("catalog before");
        let result = merge_at(&root, document).expect("re-open");
        assert_eq!(result.imported, 0, "re-opening the same project imports nothing");
        assert_eq!(
            fs::read(catalog_path(&root)).expect("catalog after"),
            before
        );
    }

    #[test]
    fn merge_walks_the_imported_suffix_chain_for_repeated_conflicts() {
        let root = scratch_root();
        save_at(&root, draft("brush", "Mix", 60)).expect("local row");
        let document = vec![
            merge_row("brush", "Mix", 120),
            merge_row("brush", "Mix", 180),
        ];

        let result = merge_at(&root, document.clone()).expect("two conflicts");
        assert_eq!(result.imported, 2);
        assert_eq!(
            result.entries.last().expect("row").name,
            "Mix (imported 2)"
        );

        let result = merge_at(&root, document).expect("re-open");
        assert_eq!(result.imported, 0, "the suffix chain is idempotent");
        assert_eq!(result.entries.len(), 3);
    }

    #[test]
    fn merge_name_conflicts_are_tool_scoped() {
        let root = scratch_root();
        let result = merge_at(
            &root,
            vec![
                merge_row("brush", "Mix", 60),
                merge_row("water", "Mix", 90),
            ],
        )
        .expect("merge");
        assert_eq!(result.imported, 2);
        assert_eq!(result.entries[0].name, "Mix");
        assert_eq!(result.entries[1].name, "Mix");
    }

    #[test]
    fn merge_skips_invalid_rows_and_imports_their_valid_siblings() {
        let root = scratch_root();
        let too_many_params: BTreeMap<String, f64> =
            (0..MAX_PARAMS_KEYS + 1).map(|index| (format!("p{index}"), index as f64)).collect();
        let result = merge_at(
            &root,
            vec![
                json!({ "tool": "lift", "name": "Bad tool", "sizePx": 60, "params": {}, "textureId": null }),
                json!({ "tool": "brush", "name": "   ", "sizePx": 60, "params": {}, "textureId": null }),
                json!({ "tool": "brush", "name": "Bad size", "sizePx": 0, "params": {}, "textureId": null }),
                json!({ "tool": "brush", "name": "Float size", "sizePx": 1.5, "params": {}, "textureId": null }),
                json!({ "tool": "brush", "name": "Bad texture", "sizePx": 60, "params": {}, "textureId": "wc/custom-0123456789abcdef" }),
                json!({ "tool": "brush", "name": "Too many params", "sizePx": 60, "params": too_many_params, "textureId": null }),
                json!(null),
                json!("nope"),
                merge_row("brush", "Good survivor", 60),
            ],
        )
        .expect("merge");
        assert_eq!(result.imported, 1);
        assert_eq!(result.entries[0].name, "Good survivor");
    }

    #[test]
    fn a_suffixed_import_keeps_the_eighty_char_cap() {
        let root = scratch_root();
        let long = "z".repeat(MAX_NAME_CHARS);
        save_at(&root, draft("brush", &long, 60)).expect("local");
        let result = merge_at(&root, vec![merge_row("brush", &long, 90)]).expect("merge");
        assert_eq!(result.imported, 1);
        let imported = &result.entries.last().expect("row").name;
        assert!(imported.chars().count() <= MAX_NAME_CHARS);
        assert!(imported.ends_with(" (imported)"));
    }

    // -----------------------------------------------------------------------
    // Id pattern
    // -----------------------------------------------------------------------

    #[test]
    fn the_id_pattern_is_resp_plus_eight_to_fifty_six_wire_chars() {
        let long_id = format!("resp-{}", "a".repeat(56));
        for good in [
            "resp-aaaaaaaa",
            "resp-12345678",
            "resp-a1b2c3d4-e5f6",
            long_id.as_str(),
        ] {
            assert!(valid_response_id(good), "accepted: {good}");
        }
        for bad in [
            "",
            "resp-",
            "resp-aaaaaaa",
            "resp-AAAAAAA1",
            "resp-has space",
            "wc/custom-12345678",
            "resp-aaaaaaaa.",
            &format!("resp-{}", "a".repeat(57)),
        ] {
            assert!(!valid_response_id(bad), "refused: {bad}");
        }
        assert!(valid_response_id(&new_response_id()));
        assert_ne!(new_response_id(), new_response_id());
    }
}
