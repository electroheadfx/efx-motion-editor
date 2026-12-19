//! Phase 65: Quixel Megascans decal pack conversion (D-01, D-03..D-11, D-14).
//!
//! Parses a Megascans pack JSON, validates its map rows fail-closed, decodes
//! the basecolor and optional opacity maps, and writes the WebP PBR set
//! (Diffuse, Specular, Gloss, AO, Normal, Height) plus the
//! `_Diffuse_thumb.webp` thumbnail into the pack folder. Every map is RGBA at
//! the source resolution, encoded as lossy WebP at quality 80 (user decision
//! 2026-12-16, supersedes D-09's lossless profile): RGB is the decoded source
//! map (normal stored OpenGL green-up, never flipped or rescaled) and A is
//! the opacity luma byte as straight alpha, with RGB kept even under alpha 0
//! (`exact`). WebP codes the alpha plane losslessly, so alpha bytes stay
//! exact. The opacity map is optional (G-65-4 supersedes D-03): when the pack
//! has no opacity row, every alpha byte is a constant 255 opaque mask. The
//! returned `MceDecalSet` carries absolute paths and each JSON row's
//! `colorSpace` verbatim (recorded, never baked — D-08).
//!
//! Height asset formula (D-07):
//!   s_b = 2 * (bump_byte / 255) - BUMP_SIGNED_OFFSET          (offset 1.0)
//!   p_d = DISPLACEMENT_TRUE_OFFSET + DISPLACEMENT_TRUE_GAIN * (displacement_byte / 255)
//!         = 0.306 + 7.0359 * v
//!   opaque pixels = opacity luma byte > 0 (every pixel when opacity is absent)
//!   m_d = mean(p_d over opaque pixels)
//!   d_max = max |p_d - m_d| over opaque pixels (denominator 1.0 when 0 or no opaque pixels)
//!   s_d = clamp((p_d - m_d) / d_max, -1, 1)
//!   both maps:   s_h = clamp(HEIGHT_MIX_WEIGHT * s_b + HEIGHT_MIX_WEIGHT * s_d, -1, 1)
//!   bump only:   s_h = s_b
//!   displacement only: s_h = s_d
//!   height_byte = clamp(round((0.5 + 0.5 * s_h) * 255), 0, 255)

use crate::models::project::{MceDecalMapEntry, MceDecalMaps, MceDecalSet};
use image::imageops::FilterType;
use image::ImageReader;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

/// Payload-size floor below which libwebp took its trivial single-colour
/// shortcut (Apple ImageIO rejects it — see frame_codec.rs).
pub const TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR: usize = 64;

/// Longest side of the `_Diffuse_thumb.webp` thumbnail.
pub const THUMBNAIL_MAX_SIDE: u32 = 256;

/// Lossy WebP quality for every converted map (user decision 2026-12-16:
/// q80 for all outputs — ~5–7× smaller files and ~3× faster to encode than
/// lossless, superseding D-09's lossless profile). WebP codes the alpha plane
/// losslessly, so opacity alpha bytes stay exact.
pub const LOSSY_WEBP_QUALITY: f32 = 80.0;

/// Offset subtracted from `2 * (bump_byte / 255)` to sign the bump map around
/// its 0.5 centre (D-07).
pub const BUMP_SIGNED_OFFSET: f64 = 1.0;

/// Low end of the normalized displacement range (D-07, sample measurement).
pub const DISPLACEMENT_TRUE_OFFSET: f64 = 0.306;

/// Gain of the normalized displacement range (D-07, sample measurement).
pub const DISPLACEMENT_TRUE_GAIN: f64 = 7.0359;

/// Equal weight of each signed height source in the mixed Height asset (D-07).
pub const HEIGHT_MIX_WEIGHT: f64 = 0.5;

#[derive(Debug, Clone, Serialize)]
pub struct DecalConversionOutcome {
    pub converted: bool,
    pub decal_set: MceDecalSet,
}

#[derive(Debug, Deserialize)]
struct PackJson {
    id: Option<String>,
    #[serde(rename = "semanticTags")]
    semantic_tags: Option<SemanticTags>,
    maps: Option<Vec<PackMapRow>>,
}

#[derive(Debug, Deserialize)]
struct SemanticTags {
    name: Option<String>,
}

#[derive(Debug, Deserialize)]
struct PackMapRow {
    #[serde(rename = "type")]
    map_type: Option<String>,
    uri: Option<String>,
    #[serde(rename = "colorSpace")]
    color_space: Option<String>,
    resolution: Option<serde_json::Value>,
    #[serde(rename = "contentLength")]
    content_length: Option<u64>,
    tier: Option<serde_json::Value>,
}

struct ValidatedRow {
    uri: String,
    color_space: String,
    resolution: Option<String>,
    content_length: Option<u64>,
    tier: i64,
}

fn tier_rank(value: &Option<serde_json::Value>) -> i64 {
    match value {
        Some(serde_json::Value::Number(number)) => number.as_i64().unwrap_or(i64::MAX),
        Some(serde_json::Value::String(text)) => {
            let trimmed = text.trim();
            trimmed
                .strip_prefix("tier_")
                .unwrap_or(trimmed)
                .parse::<i64>()
                .unwrap_or(i64::MAX)
        }
        _ => i64::MAX,
    }
}

struct ValidatedPack {
    id: String,
    name: String,
    basecolor: ValidatedRow,
    specular: ValidatedRow,
    gloss: ValidatedRow,
    opacity: Option<ValidatedRow>,
    ao: ValidatedRow,
    normal: ValidatedRow,
    bump: Option<ValidatedRow>,
    displacement: Option<ValidatedRow>,
}

fn resolution_label(value: &Option<serde_json::Value>) -> Option<String> {
    match value {
        Some(serde_json::Value::String(text)) => {
            let trimmed = text.trim();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed.to_string())
            }
        }
        Some(serde_json::Value::Number(number)) => Some(number.to_string()),
        _ => None,
    }
}

fn validate_uri(role: &str, uri: &str) -> Result<(), String> {
    let path = Path::new(uri);
    if path.is_absolute() || uri.starts_with('/') {
        return Err(format!("decal pack: map {role} has an absolute uri: {uri}"));
    }
    if path
        .components()
        .any(|component| matches!(component, Component::ParentDir))
    {
        return Err(format!("decal pack: map {role} has a parent-dir uri: {uri}"));
    }
    let final_segment = uri.rsplit('/').next().unwrap_or("");
    if final_segment.is_empty() || final_segment == "." || final_segment == ".." {
        return Err(format!(
            "decal pack: map {role} has an invalid uri final segment: {uri}"
        ));
    }
    Ok(())
}

fn require_role(role: &str, value: Option<ValidatedRow>) -> Result<ValidatedRow, String> {
    value.ok_or_else(|| format!("decal pack: missing required map role {role}"))
}

fn parse_pack(json_path: &Path) -> Result<ValidatedPack, String> {
    let text = fs::read_to_string(json_path)
        .map_err(|e| format!("decal pack: cannot read {}: {e}", json_path.display()))?;
    let pack: PackJson = serde_json::from_str(&text)
        .map_err(|e| format!("decal pack: malformed JSON at {}: {e}", json_path.display()))?;

    let id = pack.id.unwrap_or_default();
    if id.trim().is_empty() {
        return Err("decal pack: missing root id".to_string());
    }
    let name = pack
        .semantic_tags
        .and_then(|tags| tags.name)
        .map(|name| name.trim().to_string())
        .filter(|name| !name.is_empty())
        .unwrap_or_else(|| id.clone());

    let raw_rows = pack
        .maps
        .ok_or_else(|| "decal pack: missing maps array".to_string())?;

    let mut role_rows: HashMap<&'static str, Vec<ValidatedRow>> = HashMap::new();
    for raw in raw_rows {
        let map_type = raw.map_type.unwrap_or_default().trim().to_string();
        if map_type.is_empty() {
            return Err("decal pack: map row has an empty type".to_string());
        }
        let uri = raw.uri.unwrap_or_default();
        if uri.trim().is_empty() {
            return Err(format!("decal pack: map {map_type} has an empty uri"));
        }
        let color_space = raw.color_space.unwrap_or_default();
        if color_space.trim().is_empty() {
            return Err(format!("decal pack: map {map_type} has an empty colorSpace"));
        }
        validate_uri(&map_type, &uri)?;

        let role = match map_type.as_str() {
            "basecolor" => Some("basecolor"),
            "specular" => Some("specular"),
            "gloss" => Some("gloss"),
            "opacity" => Some("opacity"),
            "ao" => Some("ao"),
            "normal" => Some("normal"),
            "bump" => Some("bump"),
            "displacement" => Some("displacement"),
            _ => None,
        };
        if let Some(role) = role {
            role_rows.entry(role).or_default().push(ValidatedRow {
                uri,
                color_space,
                resolution: resolution_label(&raw.resolution),
                content_length: raw.content_length,
                tier: tier_rank(&raw.tier),
            });
        }
    }

    let json_parent = json_parent_dir(json_path)?;
    let mut take = |role: &'static str| -> Option<ValidatedRow> {
        role_rows
            .remove(role)
            .map(|candidates| select_candidate(candidates, &json_parent))
    };

    let basecolor = require_role("basecolor", take("basecolor"))?;
    let specular = require_role("specular", take("specular"))?;
    let gloss = require_role("gloss", take("gloss"))?;
    let opacity = take("opacity");
    let ao = require_role("ao", take("ao"))?;
    let normal = require_role("normal", take("normal"))?;
    let bump = take("bump");
    let displacement = take("displacement");
    if bump.is_none() && displacement.is_none() {
        return Err("decal pack: missing required map role bump or displacement".to_string());
    }

    Ok(ValidatedPack {
        id,
        name,
        basecolor,
        specular,
        gloss,
        opacity,
        ao,
        normal,
        bump,
        displacement,
    })
}

/// A Quixel JSON lists every tier × format variant per map type (e.g. eight
/// `ao` rows: tiers 0..3 as EXR and JPEG). Pick one row deterministically: the
/// flat-root file the pack ships (basename + contentLength match, the tier_1
/// JPEG entry) first, then a directly resolvable tier uri, then the lowest
/// tier as the representative for a missing-map error.
fn select_candidate(mut candidates: Vec<ValidatedRow>, json_parent: &Path) -> ValidatedRow {
    candidates.sort_by(|a, b| a.tier.cmp(&b.tier).then_with(|| a.uri.cmp(&b.uri)));
    let flat_root = candidates
        .iter()
        .position(|row| flat_root_matches(row, json_parent));
    if let Some(index) = flat_root {
        return candidates.remove(index);
    }
    let direct = candidates
        .iter()
        .position(|row| json_parent.join(&row.uri).is_file());
    if let Some(index) = direct {
        return candidates.remove(index);
    }
    candidates.remove(0)
}

fn flat_root_matches(row: &ValidatedRow, json_parent: &Path) -> bool {
    let flat = json_parent.join(uri_basename(&row.uri));
    if !flat.is_file() {
        return false;
    }
    match row.content_length {
        Some(expected) => fs::metadata(&flat)
            .map(|meta| meta.len() == expected)
            .unwrap_or(false),
        None => true,
    }
}

fn uri_basename(uri: &str) -> &str {
    uri.rsplit('/').next().unwrap_or(uri)
}

fn strip_basecolor_suffix(stem: &str) -> &str {
    const SUFFIX: &[u8] = b"_basecolor";
    let bytes = stem.as_bytes();
    if bytes.len() >= SUFFIX.len()
        && bytes[bytes.len() - SUFFIX.len()..].eq_ignore_ascii_case(SUFFIX)
    {
        &stem[..stem.len() - SUFFIX.len()]
    } else {
        stem
    }
}

fn is_safe_file_component(part: &str) -> bool {
    !part.trim().is_empty()
        && part != "."
        && part != ".."
        && !part.contains(['/', '\\', '\0', ':'])
        && !part.starts_with('.')
}

fn output_prefix(pack: &ValidatedPack, basecolor_path: &Path) -> Result<String, String> {
    let stem = basecolor_path
        .file_stem()
        .and_then(|stem| stem.to_str())
        .unwrap_or("");
    let stripped = strip_basecolor_suffix(stem);
    if !stripped.trim().is_empty() {
        if !is_safe_file_component(stripped) {
            return Err(format!(
                "decal pack: invalid output prefix from basecolor uri: {stripped:?}"
            ));
        }
        return Ok(stripped.to_string());
    }
    let candidate = match pack.basecolor.resolution.as_deref() {
        Some(resolution) => format!("{}_{}", pack.id, resolution),
        None => pack.id.clone(),
    };
    if !is_safe_file_component(&candidate) {
        return Err(format!(
            "decal pack: invalid output prefix from pack id/resolution: {candidate:?}"
        ));
    }
    Ok(candidate)
}

/// Quixel Bridge exports the maps flat as `<Asset>_<Res>_<Role>.<ext>` (e.g.
/// `dusty_concrete_patch_ugcmbbycw_1K_BaseColor.jpg`) while the JSON manifest
/// keeps the API naming (`ugcmbbycw_8K_Basecolor.exr`). Fall back to the
/// pack-folder file whose stem ends with `_<role>` (ASCII case-insensitive),
/// skipping this converter's own derived `*.webp` outputs; the sorted-first
/// match keeps the pick deterministic among several candidates.
fn resolve_role_suffixed_path(role: &str, json_parent: &Path) -> Option<PathBuf> {
    let mut matches: Vec<PathBuf> = fs::read_dir(json_parent)
        .ok()?
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| path.is_file())
        .filter(|path| {
            let is_webp = path
                .extension()
                .and_then(|ext| ext.to_str())
                .is_some_and(|ext| ext.eq_ignore_ascii_case("webp"));
            !is_webp
                && path
                    .file_stem()
                    .and_then(|stem| stem.to_str())
                    .is_some_and(|stem| stem_has_role_suffix(stem, role))
        })
        .collect();
    matches.sort();
    matches.into_iter().next()
}

fn stem_has_role_suffix(stem: &str, role: &str) -> bool {
    let suffix = format!("_{role}");
    let stem_bytes = stem.as_bytes();
    let suffix_bytes = suffix.as_bytes();
    stem_bytes.len() >= suffix_bytes.len()
        && stem_bytes[stem_bytes.len() - suffix_bytes.len()..].eq_ignore_ascii_case(suffix_bytes)
}

fn resolve_map_path(
    role: &str,
    row: &ValidatedRow,
    json_parent: &Path,
) -> Result<PathBuf, String> {
    let uri_path = json_parent.join(&row.uri);
    if uri_path.is_file() {
        return Ok(uri_path);
    }

    let basename = uri_basename(&row.uri);
    let flat_path = json_parent.join(basename);
    if flat_path.is_file() {
        if let Some(expected_length) = row.content_length {
            let actual_length = fs::metadata(&flat_path)
                .map_err(|e| {
                    format!(
                        "decal pack: cannot read metadata for map {role} at {}: {e}",
                        flat_path.display()
                    )
                })?
                .len();
            if actual_length != expected_length {
                return Err(format!(
                    "decal pack: map {role} contentLength mismatch at {} (expected {expected_length}, got {actual_length})",
                    flat_path.display()
                ));
            }
        }
        return Ok(flat_path);
    }

    if let Some(suffixed_path) = resolve_role_suffixed_path(role, json_parent) {
        return Ok(suffixed_path);
    }

    Err(format!(
        "decal pack: missing map {role} at {} (also tried {} and any *_{role} file)",
        uri_path.display(),
        flat_path.display()
    ))
}

fn json_parent_dir(json_file: &Path) -> Result<PathBuf, String> {
    let parent = json_file
        .parent()
        .filter(|path| !path.as_os_str().is_empty());
    match parent {
        Some(path) if path.is_absolute() => Ok(path.to_path_buf()),
        Some(path) => std::env::current_dir()
            .map(|cwd| cwd.join(path))
            .map_err(|e| format!("decal pack: cannot resolve current directory: {e}")),
        None => std::env::current_dir()
            .map_err(|e| format!("decal pack: cannot resolve current directory: {e}")),
    }
}

fn resolve_pack_folder(json_parent: &Path) -> Result<PathBuf, String> {
    if json_parent.file_name().and_then(|name| name.to_str()) == Some("original_quixel_files") {
        return json_parent
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
            .map(|parent| parent.to_path_buf())
            .ok_or_else(|| {
                "decal pack: original_quixel_files has no parent pack folder".to_string()
            });
    }
    Ok(json_parent.to_path_buf())
}

/// Phase 65 (WR-13): normalize a pack folder before it is used as an identity.
/// `fs::canonicalize` resolves symlinks and dot segments when the folder
/// exists; otherwise an absolute lexical pass resolves `.` away, resolves `..`
/// by popping and collapses repeated separators so a folder does not have to
/// exist for identity checks.
fn normalize_pack_folder(folder: &Path) -> PathBuf {
    if let Ok(canonical) = fs::canonicalize(folder) {
        return canonical;
    }
    let absolute = if folder.is_absolute() {
        folder.to_path_buf()
    } else {
        std::env::current_dir()
            .map(|cwd| cwd.join(folder))
            .unwrap_or_else(|_| folder.to_path_buf())
    };
    let mut normalized = PathBuf::new();
    for component in absolute.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => {
                normalized.pop();
            }
            other => normalized.push(other.as_os_str()),
        }
    }
    normalized
}

/// Phase 65 (WR-13): one normalized folder identity for exclusivity, the D-04
/// existing-set compare and the stored `MceDecalSet.folder_path`; case-folded
/// only on case-insensitive macOS/Windows filesystems.
pub(crate) fn folder_identity_key(folder: &Path) -> String {
    let display = normalize_pack_folder(folder)
        .to_string_lossy()
        .into_owned();
    if cfg!(any(target_os = "macos", target_os = "windows")) {
        display.to_lowercase()
    } else {
        display
    }
}

/// Phase 65 (CR-07, WR-13): resolve a pack JSON path to the normalized pack
/// folder key used for per-folder conversion exclusivity, existing-set lookup
/// and the stored folder path.
pub(crate) fn pack_folder_key(json_path: &str) -> Result<String, String> {
    let json_file = Path::new(json_path);
    let json_parent = json_parent_dir(json_file)?;
    let pack_folder = resolve_pack_folder(&json_parent)?;
    Ok(normalize_pack_folder(&pack_folder)
        .to_string_lossy()
        .into_owned())
}

fn decode_map(path: &Path, role: &str) -> Result<image::DynamicImage, String> {
    ImageReader::open(path)
        .map_err(|e| format!("decal pack: failed to open map {role} at {}: {e}", path.display()))?
        .with_guessed_format()
        .map_err(|e| {
            format!(
                "decal pack: failed to detect format for map {role} at {}: {e}",
                path.display()
            )
        })?
        .decode()
        .map_err(|e| format!("decal pack: failed to decode map {role} at {}: {e}", path.display()))
}

fn encode_webp(rgba: &[u8], width: u32, height: u32) -> Result<Vec<u8>, String> {
    let mut config =
        webp::WebPConfig::new().map_err(|_| "failed to init WebP config".to_string())?;
    config.lossless = 0;
    // `exact`: keep RGB bytes even where alpha is 0 (D-06/D-09).
    config.exact = 1;
    // Losslessly compress the alpha plane for lossy WebP (1 = ALPHA_LOSSLESS_COMPRESSION).
    config.alpha_compression = 1;
    config.alpha_quality = 100;
    config.quality = LOSSY_WEBP_QUALITY;
    config.method = 4;

    let encoder = webp::Encoder::from_rgba(rgba, width, height);
    let encode = |config: &webp::WebPConfig| {
        encoder
            .encode_advanced(config)
            .map(|memory| memory.to_vec())
            .map_err(|e| format!("decal pack: WebP encode failed: {e:?}"))
    };

    let bytes = encode(&config)?;
    // Below the floor is libwebp's trivial single-colour stream, which Apple's
    // ImageIO decoder rejects; re-encode at method 1 once with the rest of the
    // profile unchanged (frame_codec.rs guard).
    if bytes.len() < TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR {
        config.method = 1;
        return encode(&config);
    }
    Ok(bytes)
}

fn build_thumbnail(
    rgba: Vec<u8>,
    width: u32,
    height: u32,
) -> Result<(Vec<u8>, u32, u32), String> {
    let longest_side = width.max(height);
    if longest_side <= THUMBNAIL_MAX_SIDE {
        return Ok((rgba, width, height));
    }
    let scale = THUMBNAIL_MAX_SIDE as f64 / longest_side as f64;
    let (thumb_width, thumb_height) = if width >= height {
        (
            THUMBNAIL_MAX_SIDE,
            ((height as f64) * scale).round().max(1.0) as u32,
        )
    } else {
        (
            ((width as f64) * scale).round().max(1.0) as u32,
            THUMBNAIL_MAX_SIDE,
        )
    };
    let image = image::RgbaImage::from_raw(width, height, rgba)
        .ok_or_else(|| "decal pack: invalid Diffuse buffer for thumbnail".to_string())?;
    let resized = image::imageops::resize(&image, thumb_width, thumb_height, FilterType::Triangle);
    let (resized_width, resized_height) = resized.dimensions();
    Ok((resized.into_raw(), resized_width, resized_height))
}

/// One output staged as a uuid-suffixed temp sibling in the pack folder. All
/// seven temps are written and synced before any is renamed into place, so a
/// failure or cancel leaves zero new files (D-03, D-05). When the destination
/// already exists (re-conversion), finalize moves it to a hidden `.bak`
/// sibling first so rollback can restore it byte-for-byte.
struct StagedOutput {
    temp_path: PathBuf,
    dest_path: PathBuf,
    renamed: bool,
    backup_path: Option<PathBuf>,
}

fn stage_output(dest: &Path, bytes: &[u8]) -> Result<StagedOutput, String> {
    let parent = dest
        .parent()
        .filter(|path| !path.as_os_str().is_empty())
        .ok_or_else(|| format!("decal pack: output has no parent folder: {}", dest.display()))?;
    let file_name = dest
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| format!("decal pack: invalid output file name: {}", dest.display()))?;
    let temp_path = parent.join(format!(".{file_name}.{}.tmp", uuid::Uuid::new_v4()));

    let write_result = (|| -> Result<(), String> {
        let mut temp_file = fs::File::create(&temp_path).map_err(|e| {
            format!(
                "decal pack: failed to create temp file {}: {e}",
                temp_path.display()
            )
        })?;
        temp_file.write_all(bytes).map_err(|e| {
            format!(
                "decal pack: failed to write temp file {}: {e}",
                temp_path.display()
            )
        })?;
        temp_file.sync_all().map_err(|e| {
            format!(
                "decal pack: failed to sync temp file {}: {e}",
                temp_path.display()
            )
        })?;
        Ok(())
    })();

    if let Err(error) = write_result {
        let _ = fs::remove_file(&temp_path);
        return Err(error);
    }
    Ok(StagedOutput {
        temp_path,
        dest_path: dest.to_path_buf(),
        renamed: false,
        backup_path: None,
    })
}

/// Move a pre-existing output aside to its hidden backup and restore it if the
/// new output cannot be finalized. Uses the same move idiom as `move_file`.
fn restore_backup(dest: &Path, backup: &Path) -> Result<(), String> {
    match fs::rename(backup, dest) {
        Ok(()) => Ok(()),
        Err(_) => {
            fs::copy(backup, dest).map_err(|e| {
                format!(
                    "decal pack: failed to restore backup {} to {}: {e}",
                    backup.display(),
                    dest.display()
                )
            })?;
            fs::remove_file(backup).map_err(|e| {
                format!(
                    "decal pack: failed to remove restored backup {}: {e}",
                    backup.display()
                )
            })?;
            Ok(())
        }
    }
}

/// Rename a staged temp to its final name: sync the temp file, back up any
/// pre-existing destination to a hidden sibling, rename, then sync the parent
/// directory (project_io.rs atomic-write idiom).
fn finalize_staged(staged: &mut StagedOutput) -> Result<(), String> {
    let parent = staged
        .dest_path
        .parent()
        .filter(|path| !path.as_os_str().is_empty())
        .ok_or_else(|| {
            format!(
                "decal pack: output has no parent folder: {}",
                staged.dest_path.display()
            )
        })?;
    fs::File::open(&staged.temp_path)
        .and_then(|file| file.sync_all())
        .map_err(|e| {
            format!(
                "decal pack: failed to sync temp file {}: {e}",
                staged.temp_path.display()
            )
        })?;

    if staged.dest_path.exists() {
        let file_name = staged
            .dest_path
            .file_name()
            .and_then(|name| name.to_str())
            .ok_or_else(|| {
                format!(
                    "decal pack: invalid output file name: {}",
                    staged.dest_path.display()
                )
            })?;
        let backup_path = parent.join(format!(".{file_name}.{}.bak", uuid::Uuid::new_v4()));
        fs::rename(&staged.dest_path, &backup_path).map_err(|e| {
            format!(
                "decal pack: failed to back up pre-existing output {}: {e}",
                staged.dest_path.display()
            )
        })?;
        staged.backup_path = Some(backup_path);
    }

    let restore_after_failure = |staged: &mut StagedOutput, error: String| -> String {
        if let Some(backup_path) = staged.backup_path.clone() {
            match restore_backup(&staged.dest_path, &backup_path) {
                Ok(()) => {
                    staged.backup_path = None;
                    staged.renamed = false;
                }
                Err(restore_error) => {
                    return format!("{error}; {restore_error}");
                }
            }
        }
        error
    };

    if let Err(e) = fs::rename(&staged.temp_path, &staged.dest_path) {
        let error = format!(
            "decal pack: failed to rename {} to {}: {e}",
            staged.temp_path.display(),
            staged.dest_path.display()
        );
        return Err(restore_after_failure(staged, error));
    }
    staged.renamed = true;
    if let Err(e) = fs::File::open(parent).and_then(|directory| directory.sync_all()) {
        let error = format!(
            "decal pack: failed to sync folder {}: {e}",
            parent.display()
        );
        return Err(restore_after_failure(staged, error));
    }
    Ok(())
}

/// Roll back every staged output: remove only outputs this run renamed into
/// place, remove every unfinalized temp, and restore each pre-existing output
/// from its backup. Individual IO errors are ignored, matching the old cleanup.
fn cleanup_staged(staged: &[StagedOutput]) {
    for item in staged {
        if item.renamed {
            let _ = fs::remove_file(&item.dest_path);
        } else {
            let _ = fs::remove_file(&item.temp_path);
        }
        if let Some(backup_path) = &item.backup_path {
            let _ = restore_backup(&item.dest_path, backup_path);
        }
    }
}

/// Commit a successful re-conversion: delete every backup made during finalize.
/// A backup whose removal fails is retried once and returned as a leftover.
fn commit_staged(staged: &[StagedOutput]) -> Vec<PathBuf> {
    let mut leftovers: Vec<PathBuf> = Vec::new();
    for item in staged {
        if let Some(backup_path) = &item.backup_path {
            if fs::remove_file(backup_path).is_err()
                && fs::remove_file(backup_path).is_err()
            {
                leftovers.push(backup_path.clone());
            }
        }
    }
    leftovers
}

/// Run the copy fallback and remove the partial destination when the copy
/// fails, returning the named failed-to-copy error.
fn copy_file_with_cleanup(
    src: &Path,
    dst: &Path,
    copy: impl FnOnce(&Path, &Path) -> std::io::Result<u64>,
) -> Result<(), String> {
    match copy(src, dst) {
        Ok(_) => Ok(()),
        Err(e) => {
            let _ = fs::remove_file(dst);
            Err(format!(
                "decal pack: failed to copy {} to {}: {e}",
                src.display(),
                dst.display()
            ))
        }
    }
}

/// project_io.rs move_file idiom: rename, else copy then remove. Refuses to
/// overwrite an existing destination so a move can never destroy a user file.
fn move_file(src: &Path, dst: &Path) -> Result<(), String> {
    if dst.exists() {
        return Err(format!(
            "decal pack: refusing to overwrite existing file {}",
            dst.display()
        ));
    }
    match fs::rename(src, dst) {
        Ok(()) => Ok(()),
        Err(_) => {
            copy_file_with_cleanup(src, dst, |from, to| fs::copy(from, to))?;
            if let Err(e) = fs::remove_file(src) {
                let _ = fs::remove_file(dst);
                return Err(format!(
                    "decal pack: failed to remove {} after copy: {e}",
                    src.display()
                ));
            }
            Ok(())
        }
    }
}

/// Walk the sorted source list, skip sources already inside
/// `original_quixel_files`, fail closed on an existing destination or a
/// duplicate destination file name among distinct sources, and return the
/// accepted sources to move.
fn preflight_originals_move(
    sources: &[PathBuf],
    originals_dir: &Path,
) -> Result<Vec<PathBuf>, String> {
    let mut to_move: Vec<PathBuf> = Vec::new();
    let mut destination_names: HashSet<String> = HashSet::new();
    for source in sources {
        if source.parent() == Some(originals_dir) {
            continue;
        }
        let file_name = source
            .file_name()
            .ok_or_else(|| format!("decal pack: invalid source file path: {}", source.display()))?;
        let destination = originals_dir.join(file_name);
        if destination.exists() {
            return Err(format!(
                "decal pack: original_quixel_files already contains {}",
                file_name.to_string_lossy()
            ));
        }
        let name = file_name.to_string_lossy().into_owned();
        let key = name.to_lowercase();
        if !destination_names.insert(key) {
            return Err(format!("decal pack: duplicate original basename {name}"));
        }
        to_move.push(source.clone());
    }
    Ok(to_move)
}

/// Move every accepted source into `original_quixel_files`, restoring the
/// already-moved pairs in reverse order when any move fails.
#[allow(dead_code)]
fn move_originals(
    to_move: &[PathBuf],
    originals_dir: &Path,
    cancel: Option<&AtomicBool>,
) -> Result<Vec<(PathBuf, PathBuf)>, String> {
    move_originals_with(to_move, originals_dir, cancel, &mut |_| {})
}

/// Restore already-moved originals back to their source paths in reverse
/// order, ignoring individual restore errors.
fn restore_moved_originals(moved: &[(PathBuf, PathBuf)]) {
    for (from, to) in moved.iter().rev() {
        let _ = move_file(to, from);
    }
}

/// Testable originals-move seam: same behavior as `move_originals` plus an
/// `on_moved` hook invoked with the moved count after each successful move.
fn move_originals_with(
    to_move: &[PathBuf],
    originals_dir: &Path,
    cancel: Option<&AtomicBool>,
    on_moved: &mut dyn FnMut(u32),
) -> Result<Vec<(PathBuf, PathBuf)>, String> {
    let mut moved: Vec<(PathBuf, PathBuf)> = Vec::new();
    for source in to_move {
        if is_cancelled(cancel) {
            restore_moved_originals(&moved);
            return Err(CANCELLED_ERROR.to_string());
        }
        let file_name = match source.file_name() {
            Some(file_name) => file_name,
            None => {
                restore_moved_originals(&moved);
                return Err(format!(
                    "decal pack: invalid source file path: {}",
                    source.display()
                ));
            }
        };
        let destination = originals_dir.join(file_name);
        match move_file(source, &destination) {
            Ok(()) => {
                moved.push((source.clone(), destination));
                on_moved(moved.len() as u32);
            }
            Err(error) => {
                restore_moved_originals(&moved);
                return Err(error);
            }
        }
    }
    if is_cancelled(cancel) {
        restore_moved_originals(&moved);
        return Err(CANCELLED_ERROR.to_string());
    }
    Ok(moved)
}

/// Post-finalize tail: check cancel, move originals, commit, report 100.
fn complete_after_finalize(
    staged: &[StagedOutput],
    to_move: &[PathBuf],
    originals_dir: &Path,
    cancel: Option<&AtomicBool>,
    progress: &mut Option<&mut dyn FnMut(u32)>,
) -> Result<(), String> {
    complete_after_finalize_with(
        staged,
        to_move,
        originals_dir,
        cancel,
        progress,
        &mut |_| {},
    )
}

/// Testable post-finalize seam: same as `complete_after_finalize` plus the
/// `on_moved` hook forwarded to `move_originals_with`.
#[allow(dead_code)]
fn complete_after_finalize_with(
    staged: &[StagedOutput],
    to_move: &[PathBuf],
    originals_dir: &Path,
    cancel: Option<&AtomicBool>,
    progress: &mut Option<&mut dyn FnMut(u32)>,
    on_moved: &mut dyn FnMut(u32),
) -> Result<(), String> {
    if is_cancelled(cancel) {
        cleanup_staged(staged);
        return Err(CANCELLED_ERROR.to_string());
    }
    let mut moved: Vec<(PathBuf, PathBuf)> = Vec::new();
    if !to_move.is_empty() {
        if let Err(error) = fs::create_dir_all(originals_dir) {
            cleanup_staged(staged);
            return Err(format!(
                "decal pack: failed to create {}: {error}",
                originals_dir.display()
            ));
        }
        match move_originals_with(to_move, originals_dir, cancel, on_moved) {
            Ok(moved_pairs) => moved = moved_pairs,
            Err(error) => {
                cleanup_staged(staged);
                return Err(error);
            }
        }
    }
    if is_cancelled(cancel) {
        restore_moved_originals(&moved);
        cleanup_staged(staged);
        return Err(CANCELLED_ERROR.to_string());
    }
    let leftovers = commit_staged(staged);
    for backup_path in leftovers {
        eprintln!(
            "decal pack: failed to remove backup {}",
            backup_path.display()
        );
    }
    report_progress(progress, 100);
    Ok(())
}

pub(crate) const CANCELLED_ERROR: &str = "decal conversion cancelled";

fn is_cancelled(cancel: Option<&AtomicBool>) -> bool {
    cancel
        .map(|flag| flag.load(Ordering::SeqCst))
        .unwrap_or(false)
}

fn report_progress(progress: &mut Option<&mut dyn FnMut(u32)>, percent: u32) {
    if let Some(callback) = progress.as_deref_mut() {
        callback(percent);
    }
}

fn all_seven_outputs_exist(decal_set: &MceDecalSet) -> bool {
    let entries = [
        &decal_set.maps.diffuse,
        &decal_set.maps.specular,
        &decal_set.maps.gloss,
        &decal_set.maps.ao,
        &decal_set.maps.normal,
        &decal_set.maps.height,
    ];
    entries
        .iter()
        .all(|entry| Path::new(&entry.path).is_file())
        && Path::new(&decal_set.thumbnail_path).is_file()
}

/// 67-UAT: undo a pack conversion on disk so the same pack JSON can be
/// imported again. Every file inside `original_quixel_files` moves back to
/// the pack folder root and that folder is removed, then the seven converted
/// .webp outputs are deleted. Fails closed before any mutation when an
/// output is not a direct .webp child of the pack folder, when
/// `original_quixel_files` holds a non-file entry, or when a restore
/// destination already exists. A missing pack folder, a missing
/// `original_quixel_files` and missing outputs are no-ops, so a retried
/// removal stays idempotent.
pub fn undo_conversion(folder_path: &str, output_paths: &[String]) -> Result<(), String> {
    let folder = Path::new(folder_path);
    if !folder.is_dir() {
        return Ok(());
    }
    let folder = normalize_pack_folder(folder);

    let mut validated_outputs: Vec<PathBuf> = Vec::new();
    for output in output_paths {
        let path = Path::new(output);
        let is_webp = path
            .extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("webp"));
        if !is_webp {
            return Err(format!(
                "decal pack: refusing to remove non-webp output {}",
                path.display()
            ));
        }
        let inside_folder = path
            .parent()
            .is_some_and(|parent| normalize_pack_folder(parent) == folder);
        if !inside_folder {
            return Err(format!(
                "decal pack: refusing to remove output outside pack folder: {}",
                path.display()
            ));
        }
        validated_outputs.push(path.to_path_buf());
    }

    let originals_dir = folder.join("original_quixel_files");
    let mut restore_pairs: Vec<(PathBuf, PathBuf)> = Vec::new();
    if originals_dir.exists() {
        if !originals_dir.is_dir() {
            return Err(format!(
                "decal pack: {} is not a directory",
                originals_dir.display()
            ));
        }
        let read = fs::read_dir(&originals_dir)
            .map_err(|e| format!("decal pack: cannot read {}: {e}", originals_dir.display()))?;
        let mut entries: Vec<PathBuf> = Vec::new();
        for entry in read {
            let entry = entry
                .map_err(|e| format!("decal pack: cannot read {}: {e}", originals_dir.display()))?;
            entries.push(entry.path());
        }
        entries.sort();
        let mut destination_names: HashSet<String> = HashSet::new();
        for source in entries {
            let file_name = source
                .file_name()
                .ok_or_else(|| format!("decal pack: invalid original path: {}", source.display()))?;
            if !source.is_file() {
                return Err(format!(
                    "decal pack: original_quixel_files contains unexpected entry {}",
                    source.display()
                ));
            }
            let destination = folder.join(file_name);
            if destination.exists() {
                return Err(format!(
                    "decal pack: cannot restore {}: {} already exists",
                    file_name.to_string_lossy(),
                    destination.display()
                ));
            }
            let key = file_name.to_string_lossy().to_lowercase();
            if !destination_names.insert(key) {
                return Err(format!(
                    "decal pack: duplicate original basename {}",
                    file_name.to_string_lossy()
                ));
            }
            restore_pairs.push((source, destination));
        }
    }

    let mut moved: Vec<(PathBuf, PathBuf)> = Vec::new();
    for (source, destination) in &restore_pairs {
        match move_file(source, destination) {
            Ok(()) => moved.push((source.clone(), destination.clone())),
            Err(error) => {
                restore_moved_originals(&moved);
                return Err(error);
            }
        }
    }
    if originals_dir.exists() {
        if let Err(error) = fs::remove_dir(&originals_dir) {
            restore_moved_originals(&moved);
            return Err(format!(
                "decal pack: failed to remove {}: {error}",
                originals_dir.display()
            ));
        }
    }

    for output in &validated_outputs {
        match fs::remove_file(output) {
            Ok(()) => {}
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
            Err(error) => {
                return Err(format!(
                    "decal pack: failed to remove {}: {error}",
                    output.display()
                ))
            }
        }
    }
    Ok(())
}

fn push_unique_path(paths: &mut Vec<PathBuf>, path: &Path) {
    if !paths.iter().any(|existing| existing == path) {
        paths.push(path.to_path_buf());
    }
}

fn stage_named_map(
    role: &str,
    source_path: &Path,
    opacity: Option<&image::GrayImage>,
    width: u32,
    height: u32,
    dest: &Path,
) -> Result<StagedOutput, String> {
    let source = decode_map(source_path, role)?.to_rgba8();
    let rgba = build_map_rgba(&source, opacity, role, width, height)?;
    drop(source);
    let bytes = encode_webp(&rgba, width, height)?;
    drop(rgba);
    stage_output(dest, &bytes)
}

fn dimension_mismatch(role: &str, got: (u32, u32), expected: (u32, u32)) -> String {
    format!(
        "decal pack: {role} dimensions {}x{} do not match basecolor {}x{}",
        got.0, got.1, expected.0, expected.1
    )
}

fn bump_signed(byte: u8) -> f64 {
    2.0 * (byte as f64 / 255.0) - BUMP_SIGNED_OFFSET
}

fn displacement_true(byte: u8) -> f64 {
    DISPLACEMENT_TRUE_OFFSET + DISPLACEMENT_TRUE_GAIN * (byte as f64 / 255.0)
}

fn signed_to_height_byte(signed: f64) -> u8 {
    let clamped = signed.clamp(-1.0, 1.0);
    (((0.5 + 0.5 * clamped) * 255.0).round()).clamp(0.0, 255.0) as u8
}

/// Build the Diffuse RGBA buffer at the source resolution: basecolor RGB
/// verbatim + opacity luma byte as straight alpha (255 when the pack has no
/// opacity map) (D-06, G-65-4).
fn build_diffuse_rgba(
    basecolor: &image::RgbaImage,
    opacity: Option<&image::GrayImage>,
) -> Vec<u8> {
    let (width, height) = basecolor.dimensions();
    let mut diffuse = Vec::with_capacity((width as usize) * (height as usize) * 4);
    match opacity {
        Some(opacity) => {
            for (rgb, luma) in basecolor.pixels().zip(opacity.pixels()) {
                diffuse.extend_from_slice(&[rgb[0], rgb[1], rgb[2], luma[0]]);
            }
        }
        None => {
            for rgb in basecolor.pixels() {
                diffuse.extend_from_slice(&[rgb[0], rgb[1], rgb[2], 255]);
            }
        }
    }
    diffuse
}

/// Build one PBR map RGBA at the source resolution: RGB from the decoded
/// source bytes verbatim and A from the opacity luma byte (D-06), or 255 when
/// the pack has no opacity map (G-65-4).
fn build_map_rgba(
    source: &image::RgbaImage,
    opacity: Option<&image::GrayImage>,
    role: &str,
    width: u32,
    height: u32,
) -> Result<Vec<u8>, String> {
    if source.dimensions() != (width, height) {
        return Err(dimension_mismatch(role, source.dimensions(), (width, height)));
    }
    let mut rgba = Vec::with_capacity((width as usize) * (height as usize) * 4);
    match opacity {
        Some(opacity) => {
            for (pixel, luma) in source.pixels().zip(opacity.pixels()) {
                rgba.extend_from_slice(&[pixel[0], pixel[1], pixel[2], luma[0]]);
            }
        }
        None => {
            for pixel in source.pixels() {
                rgba.extend_from_slice(&[pixel[0], pixel[1], pixel[2], 255]);
            }
        }
    }
    Ok(rgba)
}

/// Combine the optional bump and displacement luma maps into the single
/// Height asset RGBA (D-07 — formula in the module docs).
fn build_height_rgba(
    bump: Option<&image::GrayImage>,
    displacement: Option<&image::GrayImage>,
    opacity: Option<&image::GrayImage>,
    width: u32,
    height: u32,
) -> Result<Vec<u8>, String> {
    if let Some(image) = bump {
        if image.dimensions() != (width, height) {
            return Err(dimension_mismatch("bump", image.dimensions(), (width, height)));
        }
    }
    if let Some(image) = displacement {
        if image.dimensions() != (width, height) {
            return Err(dimension_mismatch(
                "displacement",
                image.dimensions(),
                (width, height),
            ));
        }
    }
    if bump.is_none() && displacement.is_none() {
        return Err("decal pack: missing required map role bump or displacement".to_string());
    }

    let displacement_normalization = displacement.map(|image| {
        let mut sum = 0.0f64;
        let mut count = 0u64;
        match opacity {
            Some(opacity) => {
                for (pixel, luma) in image.pixels().zip(opacity.pixels()) {
                    if luma[0] > 0 {
                        sum += displacement_true(pixel[0]);
                        count += 1;
                    }
                }
            }
            None => {
                for pixel in image.pixels() {
                    sum += displacement_true(pixel[0]);
                    count += 1;
                }
            }
        }
        if count == 0 {
            return (0.0f64, 1.0f64);
        }
        let mean = sum / count as f64;
        let mut max_deviation = 0.0f64;
        match opacity {
            Some(opacity) => {
                for (pixel, luma) in image.pixels().zip(opacity.pixels()) {
                    if luma[0] > 0 {
                        let deviation = (displacement_true(pixel[0]) - mean).abs();
                        if deviation > max_deviation {
                            max_deviation = deviation;
                        }
                    }
                }
            }
            None => {
                for pixel in image.pixels() {
                    let deviation = (displacement_true(pixel[0]) - mean).abs();
                    if deviation > max_deviation {
                        max_deviation = deviation;
                    }
                }
            }
        }
        if max_deviation == 0.0 {
            (mean, 1.0)
        } else {
            (mean, max_deviation)
        }
    });

    let mut rgba = Vec::with_capacity((width as usize) * (height as usize) * 4);
    for y in 0..height {
        for x in 0..width {
            let alpha = match opacity {
                Some(opacity) => opacity.get_pixel(x, y)[0],
                None => 255,
            };
            let signed_bump = bump.map(|image| bump_signed(image.get_pixel(x, y)[0]));
            let signed_displacement = match (displacement, displacement_normalization) {
                (Some(image), Some((mean, max_deviation))) => {
                    let true_value = displacement_true(image.get_pixel(x, y)[0]);
                    Some(((true_value - mean) / max_deviation).clamp(-1.0, 1.0))
                }
                _ => None,
            };
            let signed_height = match (signed_bump, signed_displacement) {
                (Some(bump_value), Some(displacement_value)) => {
                    (HEIGHT_MIX_WEIGHT * bump_value + HEIGHT_MIX_WEIGHT * displacement_value)
                        .clamp(-1.0, 1.0)
                }
                (Some(bump_value), None) => bump_value,
                (None, Some(displacement_value)) => displacement_value,
                (None, None) => {
                    return Err(
                        "decal pack: missing required map role bump or displacement".to_string(),
                    )
                }
            };
            let value = signed_to_height_byte(signed_height);
            rgba.extend_from_slice(&[value, value, value, alpha]);
        }
    }
    Ok(rgba)
}

/// 65-01 wrapper: conversion with no cancellation and no progress callback.
#[allow(dead_code)]
pub fn convert_pack(
    json_path: &str,
    existing: Option<&MceDecalSet>,
) -> Result<DecalConversionOutcome, String> {
    convert_pack_with_cancel(json_path, existing, None, None)
}

/// Convert a pack with cancellation and progress (D-02, D-03, D-04, D-05,
/// D-10). All seven output destinations are computed right after the output
/// prefix and checked against every pack source (the JSON file and each
/// resolved map path) before the first decode or staging write, so a
/// destination that resolves to a source fails closed with a named collision
/// error (CR-10, SRC-DEST-DISTINCT). All seven outputs are staged as temp
/// siblings and renamed into place only after every encode succeeded; the
/// original JSON and map files move into `original_quixel_files` only on
/// success; any failure or cancel removes every temp and renamed output and
/// leaves the originals untouched.
pub(crate) fn convert_pack_with_cancel(
    json_path: &str,
    existing: Option<&MceDecalSet>,
    cancel: Option<&AtomicBool>,
    mut progress: Option<&mut dyn FnMut(u32)>,
) -> Result<DecalConversionOutcome, String> {
    report_progress(&mut progress, 0);

    let json_file = Path::new(json_path);
    if !json_file.is_file() {
        return Err(format!("decal pack: JSON file not found: {json_path}"));
    }
    let json_parent = json_parent_dir(json_file)?;
    let pack_folder = resolve_pack_folder(&json_parent)?;

    if is_cancelled(cancel) {
        return Err(CANCELLED_ERROR.to_string());
    }

    let pack = parse_pack(json_file)?;

    // D-04: a re-pick whose existing record matches this pack folder and whose
    // six maps plus thumbnail all exist skips with zero writes and zero moves.
    if let Some(existing_set) = existing {
        if folder_identity_key(Path::new(&existing_set.folder_path))
            == folder_identity_key(&pack_folder)
            && all_seven_outputs_exist(existing_set)
        {
            report_progress(&mut progress, 100);
            return Ok(DecalConversionOutcome {
                converted: false,
                decal_set: existing_set.clone(),
            });
        }
    }

    // Resolve every required role (and any present height source) before any
    // write so an incomplete pack fails closed with zero new files (D-03).
    let basecolor_path = resolve_map_path("basecolor", &pack.basecolor, &json_parent)?;
    let opacity_path = match &pack.opacity {
        Some(row) => Some(resolve_map_path("opacity", row, &json_parent)?),
        None => None,
    };
    let specular_path = resolve_map_path("specular", &pack.specular, &json_parent)?;
    let gloss_path = resolve_map_path("gloss", &pack.gloss, &json_parent)?;
    let ao_path = resolve_map_path("ao", &pack.ao, &json_parent)?;
    let normal_path = resolve_map_path("normal", &pack.normal, &json_parent)?;
    let bump_path = match &pack.bump {
        Some(row) => Some(resolve_map_path("bump", row, &json_parent)?),
        None => None,
    };
    let displacement_path = match &pack.displacement {
        Some(row) => Some(resolve_map_path("displacement", row, &json_parent)?),
        None => None,
    };

    // Pre-flight the originals move before any staging write (D-05, D-10): the
    // source list is the JSON plus every resolved map file, deduplicated and
    // sorted by file name; a source already inside original_quixel_files stays
    // in place, and a destination collision fails closed with a named error.
    let originals_dir = pack_folder.join("original_quixel_files");
    let json_source = match json_file.file_name() {
        Some(file_name) => json_parent.join(file_name),
        None => return Err(format!("decal pack: invalid JSON path: {json_path}")),
    };
    let mut sources: Vec<PathBuf> = vec![json_source];
    for path in [
        &basecolor_path,
        &specular_path,
        &gloss_path,
        &ao_path,
        &normal_path,
    ] {
        push_unique_path(&mut sources, path);
    }
    if let Some(path) = &opacity_path {
        push_unique_path(&mut sources, path);
    }
    if let Some(path) = &bump_path {
        push_unique_path(&mut sources, path);
    }
    if let Some(path) = &displacement_path {
        push_unique_path(&mut sources, path);
    }
    sources.sort_by(|a, b| {
        a.file_name()
            .cmp(&b.file_name())
            .then_with(|| a.cmp(b))
    });

    let to_move = preflight_originals_move(&sources, &originals_dir)?;

    report_progress(&mut progress, 10);
    if is_cancelled(cancel) {
        return Err(CANCELLED_ERROR.to_string());
    }

    let prefix = output_prefix(&pack, &basecolor_path)?;

    // CR-10 (SRC-DEST-DISTINCT): compute all seven derived destinations and
    // fail closed if any of them resolves to a pack source before the first
    // decode or staging write. Both sides are canonicalized so a symlink alias
    // or dot-segment path resolves to the same file; a destination that does
    // not exist yet is compared inside the canonical pack folder.
    let output_file = |name: &str| -> Result<PathBuf, String> {
        let dest = pack_folder.join(format!("{prefix}_{name}"));
        if dest.parent() != Some(pack_folder.as_path()) {
            return Err(format!(
                "decal pack: output escapes pack folder: {}",
                dest.display()
            ));
        }
        Ok(dest)
    };
    let diffuse_dest = output_file("Diffuse.webp")?;
    let thumb_dest = output_file("Diffuse_thumb.webp")?;
    let specular_dest = output_file("Specular.webp")?;
    let gloss_dest = output_file("Gloss.webp")?;
    let ao_dest = output_file("AO.webp")?;
    let normal_dest = output_file("Normal.webp")?;
    let height_dest = output_file("Height.webp")?;
    let canonical_pack_folder = normalize_pack_folder(&pack_folder);
    let source_keys: Vec<PathBuf> = sources
        .iter()
        .map(|source| fs::canonicalize(source).unwrap_or_else(|_| normalize_pack_folder(source)))
        .collect();
    for dest in [
        &diffuse_dest,
        &thumb_dest,
        &specular_dest,
        &gloss_dest,
        &ao_dest,
        &normal_dest,
        &height_dest,
    ] {
        let dest_key = match fs::canonicalize(dest) {
            Ok(canonical) => canonical,
            Err(_) => match dest.file_name() {
                Some(file_name) => canonical_pack_folder.join(file_name),
                None => normalize_pack_folder(dest),
            },
        };
        if source_keys.contains(&dest_key) {
            return Err(format!(
                "decal pack: output {} collides with a pack source file",
                dest.display()
            ));
        }
    }

    let basecolor_image = decode_map(&basecolor_path, "basecolor")?.to_rgba8();
    let (width, height) = basecolor_image.dimensions();
    let opacity_image: Option<image::GrayImage> = match &opacity_path {
        Some(path) => {
            let image = decode_map(path, "opacity")?.to_luma8();
            if image.dimensions() != (width, height) {
                return Err(dimension_mismatch(
                    "opacity",
                    image.dimensions(),
                    (width, height),
                ));
            }
            Some(image)
        }
        None => None,
    };

    let diffuse = build_diffuse_rgba(&basecolor_image, opacity_image.as_ref());
    drop(basecolor_image);

    report_progress(&mut progress, 15);
    let diffuse_bytes = encode_webp(&diffuse, width, height)?;
    report_progress(&mut progress, 18);
    let (thumb_rgba, thumb_width, thumb_height) = build_thumbnail(diffuse, width, height)?;
    let thumb_bytes = encode_webp(&thumb_rgba, thumb_width, thumb_height)?;

    // Stage all seven outputs as temp siblings; rename only after every encode
    // succeeded (D-03, D-05).
    let mut staged: Vec<StagedOutput> = Vec::new();
    let first_stage: Result<(), String> = (|| {
        staged.push(stage_output(&diffuse_dest, &diffuse_bytes)?);
        staged.push(stage_output(&thumb_dest, &thumb_bytes)?);
        Ok(())
    })();
    if let Err(error) = first_stage {
        cleanup_staged(&staged);
        return Err(error);
    }
    report_progress(&mut progress, 20);

    for (role, source_path, dest, percent) in [
        ("specular", &specular_path, &specular_dest, 35u32),
        ("gloss", &gloss_path, &gloss_dest, 50u32),
        ("ao", &ao_path, &ao_dest, 65u32),
        ("normal", &normal_path, &normal_dest, 80u32),
    ] {
        if is_cancelled(cancel) {
            cleanup_staged(&staged);
            return Err(CANCELLED_ERROR.to_string());
        }
        match stage_named_map(role, source_path, opacity_image.as_ref(), width, height, dest) {
            Ok(item) => staged.push(item),
            Err(error) => {
                cleanup_staged(&staged);
                return Err(error);
            }
        }
        report_progress(&mut progress, percent);
    }

    if is_cancelled(cancel) {
        cleanup_staged(&staged);
        return Err(CANCELLED_ERROR.to_string());
    }
    let height_stage: Result<StagedOutput, String> = (|| {
        let bump_luma = match &bump_path {
            Some(path) => Some(decode_map(path, "bump")?.to_luma8()),
            None => None,
        };
        let displacement_luma = match &displacement_path {
            Some(path) => Some(decode_map(path, "displacement")?.to_luma8()),
            None => None,
        };
        let height_rgba = build_height_rgba(
            bump_luma.as_ref(),
            displacement_luma.as_ref(),
            opacity_image.as_ref(),
            width,
            height,
        )?;
        drop(bump_luma);
        drop(displacement_luma);
        report_progress(&mut progress, 90);
        let height_bytes = encode_webp(&height_rgba, width, height)?;
        report_progress(&mut progress, 95);
        drop(height_rgba);
        stage_output(&height_dest, &height_bytes)
    })();
    match height_stage {
        Ok(item) => staged.push(item),
        Err(error) => {
            cleanup_staged(&staged);
            return Err(error);
        }
    }

    for item in &mut staged {
        if let Err(error) = finalize_staged(item) {
            cleanup_staged(&staged);
            return Err(error);
        }
    }
    report_progress(&mut progress, 98);

    // Outputs are in place; only now move the originals (D-05, D-10). The
    // post-finalize tail honors cancellation through the originals move and
    // stops accepting cancel only at commit_staged (the durable commit point).
    complete_after_finalize(&staged, &to_move, &originals_dir, cancel, &mut progress)?;

    let ValidatedPack {
        id,
        name,
        basecolor,
        specular,
        gloss,
        ao,
        normal,
        bump,
        displacement,
        ..
    } = pack;
    let height_color_space = bump
        .as_ref()
        .map(|row| row.color_space.clone())
        .or_else(|| displacement.as_ref().map(|row| row.color_space.clone()))
        .unwrap_or_default();
    let map_path = |dest: &Path| -> String { dest.to_string_lossy().into_owned() };
    let decal_set = MceDecalSet {
        id,
        name,
        folder_path: normalize_pack_folder(&pack_folder)
            .to_string_lossy()
            .into_owned(),
        maps: MceDecalMaps {
            diffuse: MceDecalMapEntry {
                path: map_path(&diffuse_dest),
                color_space: basecolor.color_space,
            },
            specular: MceDecalMapEntry {
                path: map_path(&specular_dest),
                color_space: specular.color_space,
            },
            gloss: MceDecalMapEntry {
                path: map_path(&gloss_dest),
                color_space: gloss.color_space,
            },
            ao: MceDecalMapEntry {
                path: map_path(&ao_dest),
                color_space: ao.color_space,
            },
            normal: MceDecalMapEntry {
                path: map_path(&normal_dest),
                color_space: normal.color_space,
            },
            height: MceDecalMapEntry {
                path: map_path(&height_dest),
                color_space: height_color_space,
            },
        },
        thumbnail_path: thumb_dest.to_string_lossy().into_owned(),
        width,
        height,
    };

    Ok(DecalConversionOutcome {
        converted: true,
        decal_set,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::services::frame_codec::{FrameCodec, WebPLosslessCodec};
    use image::{GrayImage, ImageReader, Luma, Rgb, RgbImage};
    use std::fs;
    use std::path::{Path, PathBuf};

    const W: u32 = 320;
    const H: u32 = 200;

    fn base_pixel(x: u32, y: u32) -> [u8; 3] {
        [
            ((x * 7 + y * 13) % 256) as u8,
            ((x * 3 + y * 29 + 17) % 256) as u8,
            ((x + y * 11 + 41) % 256) as u8,
        ]
    }

    fn opacity_pixel(x: u32, y: u32) -> u8 {
        ((x * 5 + y * 9 + 3) % 256) as u8
    }

    struct PackDir {
        dir: PathBuf,
    }

    impl PackDir {
        fn new() -> Self {
            let dir = std::env::temp_dir()
                .join(format!("decal-conversion-{}", uuid::Uuid::new_v4()));
            fs::create_dir_all(&dir).unwrap();
            PackDir { dir }
        }

        fn json(&self) -> PathBuf {
            self.dir.join("xflqebws.json")
        }

        fn json_str(&self) -> String {
            self.json().to_string_lossy().into_owned()
        }
    }

    impl Drop for PackDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.dir);
        }
    }

    fn save_standard_maps(dir: &Path) {
        let base = RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(x, y)));
        base.save(dir.join("xflqebws_4K_Basecolor.png")).unwrap();

        let opacity = GrayImage::from_fn(W, H, |x, y| Luma([opacity_pixel(x, y)]));
        opacity.save(dir.join("xflqebws_4K_Opacity.png")).unwrap();

        for (name, seed) in [
            ("xflqebws_4K_Specular.png", 1u8),
            ("xflqebws_4K_Gloss.png", 2u8),
            ("xflqebws_4K_AO.png", 3u8),
            ("xflqebws_4K_Normal.png", 4u8),
            ("xflqebws_4K_Bump.png", 5u8),
            ("xflqebws_4K_Displacement.png", 6u8),
        ] {
            // Distinct constant B per role (seed * 40) so a swapped output map
            // is caught by the lossy RGB bound, not just by byte equality.
            let img = RgbImage::from_fn(W, H, |x, y| {
                Rgb([
                    ((x + seed as u32) % 256) as u8,
                    ((y + seed as u32) % 256) as u8,
                    seed * 40,
                ])
            });
            img.save(dir.join(name)).unwrap();
        }
    }

    fn map_row(
        dir: &Path,
        map_type: &str,
        file: &str,
        color_space: &str,
        tier_uris: bool,
    ) -> serde_json::Value {
        let uri = if tier_uris {
            format!("tier_1/{file}")
        } else {
            file.to_string()
        };
        let content_length = fs::metadata(dir.join(file)).unwrap().len();
        serde_json::json!({
            "name": map_type,
            "type": map_type,
            "uri": uri,
            "resolution": "4K",
            "mimeType": "image/png",
            "bitDepth": "8",
            "colorSpace": color_space,
            "tier": "tier_1",
            "contentLength": content_length,
        })
    }

    fn standard_rows(dir: &Path, tier_uris: bool) -> Vec<serde_json::Value> {
        vec![
            map_row(dir, "basecolor", "xflqebws_4K_Basecolor.png", "sRGB", tier_uris),
            map_row(dir, "specular", "xflqebws_4K_Specular.png", "sRGB", tier_uris),
            map_row(dir, "gloss", "xflqebws_4K_Gloss.png", "Linear", tier_uris),
            map_row(dir, "opacity", "xflqebws_4K_Opacity.png", "Linear", tier_uris),
            map_row(dir, "ao", "xflqebws_4K_AO.png", "sRGB", tier_uris),
            map_row(dir, "normal", "xflqebws_4K_Normal.png", "Linear", tier_uris),
            map_row(dir, "bump", "xflqebws_4K_Bump.png", "Linear", tier_uris),
        ]
    }

    /// A real Quixel JSON carries every tier × format variant per role: tiers
    /// 0..3 as EXR and PNG/JPEG siblings, with the flat-root pack file matching
    /// only the tier_1 entry by basename and contentLength.
    fn multi_tier_rows(dir: &Path) -> Vec<serde_json::Value> {
        let mut rows = Vec::new();
        for base in standard_rows(dir, false) {
            let map_type = base["type"].as_str().unwrap();
            let file = base["uri"].as_str().unwrap();
            let color_space = base["colorSpace"].as_str().unwrap();
            let content_length = base["contentLength"].as_u64().unwrap();
            let stem = file.strip_suffix(".png").unwrap();
            for tier in 0..=3u32 {
                rows.push(serde_json::json!({
                    "name": map_type,
                    "type": map_type,
                    "uri": format!("tier_{tier}/{stem}.exr"),
                    "resolution": "4096x4096",
                    "mimeType": "image/x-exr",
                    "colorSpace": color_space,
                    "tier": tier,
                    "contentLength": content_length + 1,
                }));
                let res_stem = match tier {
                    0 | 1 => stem.to_string(),
                    2 => stem.replace("_4K_", "_2K_"),
                    _ => stem.replace("_4K_", "_1K_"),
                };
                rows.push(serde_json::json!({
                    "name": map_type,
                    "type": map_type,
                    "uri": format!("tier_{tier}/{res_stem}.png"),
                    "resolution": "4096x4096",
                    "mimeType": "image/png",
                    "colorSpace": color_space,
                    "tier": tier,
                    "contentLength": if tier == 1 { content_length } else { content_length + 7 },
                }));
            }
        }
        rows
    }

    fn write_pack_json(json_path: &Path, rows: Vec<serde_json::Value>, name: Option<&str>) {
        let mut root = serde_json::json!({
            "id": "xflqebws",
            "maps": rows,
        });
        if let Some(name) = name {
            root["semanticTags"] = serde_json::json!({ "name": name });
        }
        fs::write(json_path, serde_json::to_string_pretty(&root).unwrap()).unwrap();
    }

    fn webp_entries(dir: &Path) -> Vec<String> {
        let mut names: Vec<String> = fs::read_dir(dir)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
            .filter(|name| name.ends_with(".webp"))
            .collect();
        names.sort();
        names
    }

    fn seven_webp_entries() -> Vec<String> {
        vec![
            "xflqebws_4K_AO.webp".to_string(),
            "xflqebws_4K_Diffuse.webp".to_string(),
            "xflqebws_4K_Diffuse_thumb.webp".to_string(),
            "xflqebws_4K_Gloss.webp".to_string(),
            "xflqebws_4K_Height.webp".to_string(),
            "xflqebws_4K_Normal.webp".to_string(),
            "xflqebws_4K_Specular.webp".to_string(),
        ]
    }

    fn decode_webp(path: &Path) -> (u32, u32, Vec<u8>) {
        WebPLosslessCodec
            .decode_rgba(&fs::read(path).unwrap())
            .unwrap_or_else(|e| panic!("{} should decode as RGBA WebP: {e}", path.display()))
    }

    /// Lossy q80 RGB drifts from the encoder input (and subsamples chroma), so
    /// end-to-end checks bound the mean absolute RGB error instead of asserting
    /// byte equality. Measured on the fixtures: ~30 on the sawtooth basecolor,
    /// ~1.5 on the smooth map ramps. Alpha is coded losslessly by WebP and is
    /// asserted byte-exact separately.
    fn assert_lossy_rgb_close(
        actual_rgba: &[u8],
        expected_rgba: &[u8],
        max_mean: f64,
        context: &str,
    ) {
        assert_eq!(actual_rgba.len(), expected_rgba.len(), "{context}: buffer length");
        let pixels = actual_rgba.len() / 4;
        assert!(pixels > 0, "{context}: empty buffer");
        let mut total = 0u64;
        for i in 0..pixels {
            for c in 0..3 {
                total += (actual_rgba[i * 4 + c] as i64 - expected_rgba[i * 4 + c] as i64)
                    .unsigned_abs();
            }
        }
        let mean = total as f64 / (pixels * 3) as f64;
        assert!(
            mean <= max_mean,
            "{context}: mean RGB error {mean:.2} exceeds the lossy q80 bound of {max_mean}"
        );
    }

    /// Assert the alpha bytes of a decoded RGBA buffer equal the expected
    /// straight alpha (WebP codes the alpha plane losslessly).
    fn assert_alpha_exact(
        actual_rgba: &[u8],
        expected_alpha: impl Fn(usize) -> u8,
        context: &str,
    ) {
        for i in 0..(actual_rgba.len() / 4) {
            assert_eq!(
                actual_rgba[i * 4 + 3],
                expected_alpha(i),
                "{context}: alpha byte at pixel {i} must stay exact"
            );
        }
    }

    fn decoded_source_rgba(path: &Path) -> (u32, u32, Vec<u8>) {
        let image = ImageReader::open(path)
            .unwrap()
            .with_guessed_format()
            .unwrap()
            .decode()
            .unwrap()
            .to_rgba8();
        (image.width(), image.height(), image.into_raw())
    }

    fn decoded_luma(path: &Path) -> Vec<u8> {
        ImageReader::open(path)
            .unwrap()
            .with_guessed_format()
            .unwrap()
            .decode()
            .unwrap()
            .to_luma8()
            .into_raw()
    }

    fn save_gray_map(path: &Path, pixel: impl Fn(u32, u32) -> u8) {
        GrayImage::from_fn(W, H, |x, y| Luma([pixel(x, y)]))
            .save(path)
            .unwrap();
    }

    fn expected_height_byte(signed: f64) -> u8 {
        (((0.5 + 0.5 * signed.clamp(-1.0, 1.0)) * 255.0).round()).clamp(0.0, 255.0) as u8
    }

    fn decoded_gray_map(path: &Path) -> GrayImage {
        ImageReader::open(path)
            .unwrap()
            .with_guessed_format()
            .unwrap()
            .decode()
            .unwrap()
            .to_luma8()
    }

    fn copy_pack_files(from: &Path, to: &Path) {
        for entry in fs::read_dir(from).unwrap() {
            let path = entry.unwrap().path();
            if path.is_file() {
                let name = path.file_name().unwrap();
                fs::copy(&path, to.join(name)).unwrap();
            }
        }
    }

    fn directory_entries(dir: &Path) -> Vec<String> {
        let mut names: Vec<String> = fs::read_dir(dir)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        names.sort();
        names
    }

    fn tree_snapshot(root: &Path) -> Vec<(String, Vec<u8>)> {
        fn walk(base: &Path, dir: &Path, out: &mut Vec<(String, Vec<u8>)>) {
            let mut entries: Vec<_> = fs::read_dir(dir)
                .unwrap()
                .map(|entry| entry.unwrap().path())
                .collect();
            entries.sort();
            for path in entries {
                let relative = path
                    .strip_prefix(base)
                    .unwrap()
                    .to_string_lossy()
                    .into_owned();
                if path.is_dir() {
                    out.push((format!("{relative}/"), Vec::new()));
                    walk(base, &path, out);
                } else {
                    out.push((relative, fs::read(&path).unwrap()));
                }
            }
        }
        let mut out = Vec::new();
        walk(root, root, &mut out);
        out.sort_by(|a, b| a.0.cmp(&b.0));
        out
    }

    #[test]
    fn converts_pack_to_diffuse_thumbnail_and_typed_decal_set() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("  Bunker Concrete Damage  "),
        );

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        assert!(outcome.converted);
        let set = &outcome.decal_set;
        assert_eq!(set.id, "xflqebws");
        assert_eq!(set.name, "Bunker Concrete Damage");
        assert_eq!(
            set.folder_path,
            fs::canonicalize(&pack.dir)
                .unwrap()
                .to_string_lossy()
                .into_owned()
        );
        assert_eq!(set.width, W);
        assert_eq!(set.height, H);

        let diffuse_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let thumb_path = pack.dir.join("xflqebws_4K_Diffuse_thumb.webp");
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
        assert_eq!(set.thumbnail_path, thumb_path.to_string_lossy().into_owned());
        assert_eq!(set.maps.diffuse.path, diffuse_path.to_string_lossy().into_owned());
        assert_eq!(set.maps.diffuse.color_space, "sRGB");
        assert_eq!(
            set.maps.specular.path,
            pack.dir.join("xflqebws_4K_Specular.webp").to_string_lossy().into_owned()
        );
        assert_eq!(set.maps.specular.color_space, "sRGB");
        assert_eq!(
            set.maps.gloss.path,
            pack.dir.join("xflqebws_4K_Gloss.webp").to_string_lossy().into_owned()
        );
        assert_eq!(set.maps.gloss.color_space, "Linear");
        assert_eq!(
            set.maps.ao.path,
            pack.dir.join("xflqebws_4K_AO.webp").to_string_lossy().into_owned()
        );
        assert_eq!(set.maps.ao.color_space, "sRGB");
        assert_eq!(
            set.maps.normal.path,
            pack.dir.join("xflqebws_4K_Normal.webp").to_string_lossy().into_owned()
        );
        assert_eq!(set.maps.normal.color_space, "Linear");
        assert_eq!(
            set.maps.height.path,
            pack.dir.join("xflqebws_4K_Height.webp").to_string_lossy().into_owned()
        );
        assert_eq!(set.maps.height.color_space, "Linear");

        let codec = WebPLosslessCodec;
        let (w, h, rgba) = codec
            .decode_rgba(&fs::read(&diffuse_path).unwrap())
            .expect("Diffuse should decode as RGBA WebP");
        assert_eq!((w, h), (W, H));
        assert_eq!(rgba.len(), (W * H * 4) as usize);
        let mut expected_diffuse = Vec::with_capacity((W * H * 4) as usize);
        for y in 0..H {
            for x in 0..W {
                let rgb = base_pixel(x, y);
                expected_diffuse.extend_from_slice(&[rgb[0], rgb[1], rgb[2], opacity_pixel(x, y)]);
            }
        }
        assert_alpha_exact(&rgba, |i| opacity_pixel((i as u32) % W, (i as u32) / W), "Diffuse");
        assert_lossy_rgb_close(&rgba, &expected_diffuse, 48.0, "Diffuse (sawtooth fixture)");

        let (tw, th, _) = codec
            .decode_rgba(&fs::read(&thumb_path).unwrap())
            .expect("thumbnail should decode as RGBA WebP");
        assert_eq!((tw, th), (256, 160));
        assert!(tw.max(th) <= THUMBNAIL_MAX_SIDE);
    }

    #[test]
    fn resolves_tier_uris_to_flat_root_siblings() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, true),
            Some("Bunker Concrete Damage"),
        );

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        assert!(outcome.converted);
        assert_eq!(outcome.decal_set.id, "xflqebws");
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn selects_the_flat_root_entry_among_all_tier_and_format_variants() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            multi_tier_rows(&pack.dir),
            Some("Bunker Concrete Damage"),
        );

        let outcome = convert_pack(&pack.json_str(), None)
            .expect("a pack listing every tier and format variant still converts");
        assert!(outcome.converted);
        assert_eq!(outcome.decal_set.id, "xflqebws");
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    /// A Quixel Bridge export ships `Dusty_Concrete_Patch_ugcmbbycw_1K_<Role>.jpg`
    /// next to the stock 8K API manifest (`ugcmbbycw_8K_Basecolor.exr`, no
    /// `tier`). The role-suffix fallback resolves every map and the output
    /// prefix follows the resolved 1K basename, not the 8K uri stem.
    #[test]
    fn resolves_bridge_export_role_suffix_files_against_the_api_manifest() {
        let pack = PackDir::new();
        RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(x, y)))
            .save(pack.dir.join("Dusty_Concrete_Patch_ugcmbbycw_1K_BaseColor.jpg"))
            .unwrap();
        GrayImage::from_fn(W, H, |x, y| Luma([opacity_pixel(x, y)]))
            .save(pack.dir.join("Dusty_Concrete_Patch_ugcmbbycw_1K_Opacity.jpg"))
            .unwrap();
        for (name, seed) in [
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Specular.jpg", 1u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Gloss.jpg", 2u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_AO.jpg", 3u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Normal.jpg", 4u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Bump.jpg", 5u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Displacement.jpg", 6u8),
            // Extra roles the manifest lists but this converter does not consume.
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Cavity.jpg", 7u8),
            ("Dusty_Concrete_Patch_ugcmbbycw_1K_Roughness.jpg", 8u8),
        ] {
            RgbImage::from_fn(W, H, |x, y| {
                Rgb([
                    ((x + seed as u32) % 256) as u8,
                    ((y + seed as u32) % 256) as u8,
                    seed * 30,
                ])
            })
            .save(pack.dir.join(name))
            .unwrap();
        }

        let mut rows = Vec::new();
        for (map_type, api_name, color_space) in [
            ("ao", "AO", "sRGB"),
            ("basecolor", "Basecolor", "sRGB"),
            ("bump", "Bump", "Linear"),
            ("cavity", "Cavity", "Linear"),
            ("displacement", "Displacement", "Linear"),
            ("gloss", "Gloss", "Linear"),
            ("normal", "Normal", "Linear"),
            ("opacity", "Opacity", "Linear"),
            ("roughness", "Roughness", "Linear"),
            ("specular", "Specular", "sRGB"),
        ] {
            for (ext, mime, content_length) in [
                ("exr", "image/x-exr", 100_000_000u64),
                ("jpg", "image/jpeg", 20_000_000u64),
            ] {
                rows.push(serde_json::json!({
                    "name": api_name,
                    "type": map_type,
                    "uri": format!("ugcmbbycw_8K_{api_name}.{ext}"),
                    "resolution": "8192x8192",
                    "mimeType": mime,
                    "colorSpace": color_space,
                    "contentLength": content_length,
                }));
            }
        }
        let root = serde_json::json!({
            "id": "ugcmbbycw",
            "highest_available_res": 8192,
            "maps": rows,
            "semanticTags": { "name": "Dusty Concrete Patch" },
        });
        fs::write(pack.json(), serde_json::to_string_pretty(&root).unwrap()).unwrap();

        let outcome = convert_pack(&pack.json_str(), None)
            .expect("a Bridge-named export resolves against the 8K API manifest");
        assert!(outcome.converted);
        assert_eq!(outcome.decal_set.id, "ugcmbbycw");
        assert_eq!(
            webp_entries(&pack.dir),
            vec![
                "Dusty_Concrete_Patch_ugcmbbycw_1K_AO.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Diffuse.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Diffuse_thumb.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Gloss.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Height.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Normal.webp".to_string(),
                "Dusty_Concrete_Patch_ugcmbbycw_1K_Specular.webp".to_string(),
            ]
        );
        assert!(
            pack.dir.join("Dusty_Concrete_Patch_ugcmbbycw_1K_Cavity.jpg").is_file()
                && pack.dir.join("Dusty_Concrete_Patch_ugcmbbycw_1K_Roughness.jpg").is_file(),
            "unconsumed extra roles stay in place"
        );
    }

    #[test]
    fn rejects_missing_required_role_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let mut rows = standard_rows(&pack.dir, false);
        rows.retain(|row| row["type"].as_str() != Some("specular"));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("specular"), "error should name the missing role: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_pack_without_bump_or_displacement() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let mut rows = standard_rows(&pack.dir, false);
        rows.retain(|row| row["type"].as_str() != Some("bump"));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(
            err.contains("bump") || err.contains("displacement"),
            "error should name bump/displacement: {err}"
        );
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_missing_map_file_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let rows = standard_rows(&pack.dir, false);
        fs::remove_file(pack.dir.join("xflqebws_4K_Normal.png")).unwrap();
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("normal"), "error should name the role: {err}");
        assert!(
            err.contains("xflqebws_4K_Normal.png"),
            "error should name the attempted path: {err}"
        );
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_malformed_json_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        fs::write(pack.json(), "{ not valid json").unwrap();

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("malformed JSON"), "error: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_dotdot_and_absolute_uris_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);

        let mut rows = standard_rows(&pack.dir, false);
        rows[0]["uri"] = serde_json::json!("tier_1/../xflqebws_4K_Basecolor.png");
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));
        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("basecolor"), "dot-dot error should name the role: {err}");
        assert!(webp_entries(&pack.dir).is_empty());

        let mut rows = standard_rows(&pack.dir, false);
        rows[0]["uri"] = serde_json::json!("/abs/xflqebws_4K_Basecolor.png");
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));
        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("basecolor"), "absolute-uri error should name the role: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn unsafe_output_prefix_fallback_fails_closed_before_any_write() {
        for id in ["/tmp/evil", "../../evil"] {
            let pack = PackDir::new();
            save_standard_maps(&pack.dir);
            let mut rows = standard_rows(&pack.dir, false);
            fs::rename(
                pack.dir.join("xflqebws_4K_Basecolor.png"),
                pack.dir.join("_basecolor.png"),
            )
            .unwrap();
            rows[0]["uri"] = serde_json::json!("_basecolor.png");
            let root = serde_json::json!({
                "id": id,
                "maps": rows,
                "semanticTags": { "name": "Evil Pack" },
            });
            fs::write(pack.json(), serde_json::to_string_pretty(&root).unwrap()).unwrap();

            let err = convert_pack(&pack.json_str(), None)
                .expect_err("an escaping id/resolution prefix is refused");
            assert!(
                err.contains("output prefix"),
                "error should name the output prefix: {err}"
            );
            assert!(
                err.contains("pack id/resolution"),
                "error should name the fallback source: {err}"
            );
            assert!(webp_entries(&pack.dir).is_empty(), "no output may be staged");
            assert!(
                pack.dir.join("_basecolor.png").is_file(),
                "the original stays in place"
            );
            assert!(
                !pack.dir.join("original_quixel_files").exists(),
                "originals are not moved on a refused prefix"
            );
        }
    }

    #[test]
    fn rejects_specular_uri_colliding_with_diffuse_output() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        fs::copy(
            pack.dir.join("xflqebws_4K_Specular.png"),
            pack.dir.join("xflqebws_4K_Diffuse.webp"),
        )
        .unwrap();
        let mut rows = standard_rows(&pack.dir, false);
        rows[1]["uri"] = serde_json::json!("xflqebws_4K_Diffuse.webp");
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None)
            .expect_err("a specular URI resolving to a derived output destination must fail closed");
        assert!(err.contains("collides"), "error should name the collision: {err}");
        assert!(
            err.contains("xflqebws_4K_Diffuse.webp"),
            "error should name the offending destination: {err}"
        );
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "a refused conversion leaves the pack tree byte-identical"
        );
        assert!(
            !pack.dir.join("original_quixel_files").exists(),
            "originals are not moved on a refused conversion"
        );
    }

    #[test]
    fn rejects_json_file_named_like_an_output() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let json_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        write_pack_json(
            &json_path,
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&json_path.to_string_lossy(), None)
            .expect_err("a JSON file named like a derived output must fail closed");
        assert!(err.contains("collides"), "error should name the collision: {err}");
        assert!(
            err.contains("xflqebws_4K_Diffuse.webp"),
            "error should name the offending destination: {err}"
        );
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "a refused conversion leaves the pack tree byte-identical"
        );
        assert!(
            !pack.dir.join("original_quixel_files").exists(),
            "originals are not moved on a refused conversion"
        );
    }

    #[cfg(unix)]
    #[test]
    fn rejects_symlink_alias_colliding_with_output() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        fs::copy(
            pack.dir.join("xflqebws_4K_Specular.png"),
            pack.dir.join("xflqebws_4K_Diffuse.webp"),
        )
        .unwrap();
        std::os::unix::fs::symlink(
            "xflqebws_4K_Diffuse.webp",
            pack.dir.join("alias_specular.png"),
        )
        .unwrap();
        let mut rows = standard_rows(&pack.dir, false);
        rows[1]["uri"] = serde_json::json!("alias_specular.png");
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None).expect_err(
            "a symlink alias resolving to a derived output destination must fail closed",
        );
        assert!(err.contains("collides"), "error should name the collision: {err}");
        assert!(
            err.contains("xflqebws_4K_Diffuse.webp"),
            "error should name the offending destination: {err}"
        );
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "a refused conversion leaves the pack tree byte-identical"
        );
        assert!(
            !pack.dir.join("original_quixel_files").exists(),
            "originals are not moved on a refused conversion"
        );
    }

    #[test]
    fn rejects_content_length_mismatch_on_flat_root_candidate() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let mut rows = standard_rows(&pack.dir, true);
        let actual = fs::metadata(pack.dir.join("xflqebws_4K_Basecolor.png")).unwrap().len();
        rows[0]["contentLength"] = serde_json::json!(actual + 1);
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("basecolor"), "error should name the role: {err}");
        assert!(err.contains("contentLength"), "error should name contentLength: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_opacity_dimension_mismatch_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let small = GrayImage::from_pixel(8, 8, Luma([128]));
        small.save(pack.dir.join("xflqebws_4K_Opacity.png")).unwrap();
        write_pack_json(&pack.json(), standard_rows(&pack.dir, false), Some("Bunker Concrete Damage"));

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("opacity"), "error should name opacity: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn uses_displacement_color_space_when_bump_absent_and_falls_back_to_id_name() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let mut rows = standard_rows(&pack.dir, false);
        rows.retain(|row| row["type"].as_str() != Some("bump"));
        rows.push(map_row(
            &pack.dir,
            "displacement",
            "xflqebws_4K_Displacement.png",
            "DisplacementLinear",
            false,
        ));
        write_pack_json(&pack.json(), rows, None);

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        assert_eq!(outcome.decal_set.name, "xflqebws");
        assert_eq!(outcome.decal_set.maps.height.color_space, "DisplacementLinear");
        assert!(pack.dir.join("xflqebws_4K_Diffuse.webp").is_file());
    }

    #[test]
    fn repick_with_existing_decal_set_skips_and_keeps_id() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let first = convert_pack(&pack.json_str(), None).expect("first conversion should succeed");
        let originals = pack.dir.join("original_quixel_files");
        let moved_json = originals.join("xflqebws.json");
        assert!(moved_json.is_file(), "the JSON should have moved with the originals");
        let diffuse_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let thumb_path = pack.dir.join("xflqebws_4K_Diffuse_thumb.webp");
        let first_diffuse = fs::read(&diffuse_path).unwrap();
        let first_thumb = fs::read(&thumb_path).unwrap();

        // Mutate the moved source so a real re-conversion would change the Diffuse bytes.
        let other = RgbImage::from_pixel(W, H, Rgb([1, 2, 3]));
        other
            .save(originals.join("xflqebws_4K_Basecolor.png"))
            .unwrap();

        let second = convert_pack(&moved_json.to_string_lossy(), Some(&first.decal_set))
            .expect("re-pick should skip instead of failing");
        assert!(!second.converted);
        assert_eq!(second.decal_set.id, first.decal_set.id);
        assert_eq!(second.decal_set.folder_path, first.decal_set.folder_path);
        assert_eq!(second.decal_set.thumbnail_path, first.decal_set.thumbnail_path);
        assert_eq!(fs::read(&diffuse_path).unwrap(), first_diffuse);
        assert_eq!(fs::read(&thumb_path).unwrap(), first_thumb);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn pack_json_inside_original_quixel_files_names_outputs_into_pack_folder() {
        let pack = PackDir::new();
        let moved = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&moved).unwrap();
        save_standard_maps(&moved);
        let rows = standard_rows(&moved, false);
        let moved_json = moved.join("xflqebws.json");
        write_pack_json(&moved_json, rows, Some("Bunker Concrete Damage"));

        let outcome = convert_pack(&moved_json.to_string_lossy(), None)
            .expect("conversion from original_quixel_files should succeed");
        assert_eq!(
            outcome.decal_set.folder_path,
            fs::canonicalize(&pack.dir)
                .unwrap()
                .to_string_lossy()
                .into_owned()
        );
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
        assert!(webp_entries(&moved).is_empty());
    }

    #[test]
    fn writes_specular_gloss_ao_and_normal_with_opacity_alpha() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let originals = pack.dir.join("original_quixel_files");
        let opacity = decoded_luma(&originals.join("xflqebws_4K_Opacity.png"));
        assert_eq!(opacity.len(), (W * H) as usize);
        for (role, source_file, output_file) in [
            ("specular", "xflqebws_4K_Specular.png", "xflqebws_4K_Specular.webp"),
            ("gloss", "xflqebws_4K_Gloss.png", "xflqebws_4K_Gloss.webp"),
            ("ao", "xflqebws_4K_AO.png", "xflqebws_4K_AO.webp"),
            ("normal", "xflqebws_4K_Normal.png", "xflqebws_4K_Normal.webp"),
        ] {
            let (source_width, source_height, source) = decoded_source_rgba(&originals.join(source_file));
            assert_eq!((source_width, source_height), (W, H));
            let (w, h, rgba) = decode_webp(&pack.dir.join(output_file));
            assert_eq!((w, h), (W, H), "{role} output dimensions");
            assert_eq!(rgba.len(), (W * H * 4) as usize);
            assert_alpha_exact(&rgba, |i| opacity[i], &format!("{role} output"));
            assert_lossy_rgb_close(&rgba, &source, 8.0, &format!("{role} lossy RGB"));
        }
    }

    #[test]
    fn build_diffuse_rgba_is_basecolor_rgb_plus_opacity_alpha_exact() {
        let basecolor =
            image::RgbaImage::from_fn(4, 3, |x, y| image::Rgba([x as u8 * 10, y as u8 * 20, 7, 255]));
        let opacity = GrayImage::from_fn(4, 3, |x, y| Luma([((x + y * 4) * 5) as u8]));

        let with_opacity = build_diffuse_rgba(&basecolor, Some(&opacity));
        for y in 0..3 {
            for x in 0..4 {
                let i = ((y * 4 + x) * 4) as usize;
                assert_eq!(&with_opacity[i..i + 3], &[x as u8 * 10, y as u8 * 20, 7]);
                assert_eq!(with_opacity[i + 3], ((x + y * 4) * 5) as u8);
            }
        }
        let opaque = build_diffuse_rgba(&basecolor, None);
        for y in 0..3 {
            for x in 0..4 {
                let i = ((y * 4 + x) * 4) as usize;
                assert_eq!(&opaque[i..i + 3], &[x as u8 * 10, y as u8 * 20, 7]);
                assert_eq!(opaque[i + 3], 255, "no opacity map means a constant 255 alpha");
            }
        }
    }

    #[test]
    fn build_map_rgba_is_source_rgb_plus_opacity_alpha_exact() {
        let source =
            image::RgbaImage::from_fn(4, 3, |x, y| image::Rgba([x as u8 * 10, y as u8 * 20, 7, 255]));
        let opacity = GrayImage::from_fn(4, 3, |x, y| Luma([((x + y * 4) * 5) as u8]));

        let with_opacity = build_map_rgba(&source, Some(&opacity), "specular", 4, 3).unwrap();
        for y in 0..3 {
            for x in 0..4 {
                let i = ((y * 4 + x) * 4) as usize;
                assert_eq!(&with_opacity[i..i + 3], &[x as u8 * 10, y as u8 * 20, 7]);
                assert_eq!(with_opacity[i + 3], ((x + y * 4) * 5) as u8);
            }
        }
        let opaque = build_map_rgba(&source, None, "specular", 4, 3).unwrap();
        for y in 0..3 {
            for x in 0..4 {
                let i = ((y * 4 + x) * 4) as usize;
                assert_eq!(&opaque[i..i + 3], &[x as u8 * 10, y as u8 * 20, 7]);
                assert_eq!(opaque[i + 3], 255);
            }
        }
    }

    #[test]
    fn decodes_jpeg_source_maps_into_lossy_outputs() {
        let pack = PackDir::new();
        RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(x, y)))
            .save(pack.dir.join("xflqebws_4K_Basecolor.jpg"))
            .unwrap();
        GrayImage::from_fn(W, H, |x, y| Luma([opacity_pixel(x, y)]))
            .save(pack.dir.join("xflqebws_4K_Opacity.jpg"))
            .unwrap();
        for (name, seed) in [
            ("xflqebws_4K_Specular.jpg", 1u8),
            ("xflqebws_4K_Gloss.jpg", 2u8),
            ("xflqebws_4K_AO.jpg", 3u8),
            ("xflqebws_4K_Normal.jpg", 4u8),
            ("xflqebws_4K_Bump.jpg", 5u8),
        ] {
            RgbImage::from_fn(W, H, |x, y| {
                Rgb([
                    ((x + seed as u32) % 256) as u8,
                    ((y + seed as u32) % 256) as u8,
                    seed * 40,
                ])
            })
            .save(pack.dir.join(name))
            .unwrap();
        }
        let rows = vec![
            map_row(&pack.dir, "basecolor", "xflqebws_4K_Basecolor.jpg", "sRGB", false),
            map_row(&pack.dir, "specular", "xflqebws_4K_Specular.jpg", "sRGB", false),
            map_row(&pack.dir, "gloss", "xflqebws_4K_Gloss.jpg", "Linear", false),
            map_row(&pack.dir, "opacity", "xflqebws_4K_Opacity.jpg", "Linear", false),
            map_row(&pack.dir, "ao", "xflqebws_4K_AO.jpg", "sRGB", false),
            map_row(&pack.dir, "normal", "xflqebws_4K_Normal.jpg", "Linear", false),
            map_row(&pack.dir, "bump", "xflqebws_4K_Bump.jpg", "Linear", false),
        ];
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        convert_pack(&pack.json_str(), None).expect("JPEG source pack should convert");

        let originals = pack.dir.join("original_quixel_files");
        let (_, _, base_rgba) = decoded_source_rgba(&originals.join("xflqebws_4K_Basecolor.jpg"));
        let opacity_luma = decoded_luma(&originals.join("xflqebws_4K_Opacity.jpg"));
        let (_, _, diffuse) = decode_webp(&pack.dir.join("xflqebws_4K_Diffuse.webp"));
        assert_alpha_exact(&diffuse, |i| opacity_luma[i], "Diffuse JPEG");
        assert_lossy_rgb_close(&diffuse, &base_rgba, 48.0, "Diffuse JPEG (sawtooth)");
        for (source_file, output_file) in [
            ("xflqebws_4K_Specular.jpg", "xflqebws_4K_Specular.webp"),
            ("xflqebws_4K_Gloss.jpg", "xflqebws_4K_Gloss.webp"),
            ("xflqebws_4K_AO.jpg", "xflqebws_4K_AO.webp"),
            ("xflqebws_4K_Normal.jpg", "xflqebws_4K_Normal.webp"),
        ] {
            let (_, _, source) = decoded_source_rgba(&originals.join(source_file));
            let (w, h, rgba) = decode_webp(&pack.dir.join(output_file));
            assert_eq!((w, h), (W, H));
            assert_alpha_exact(&rgba, |i| opacity_luma[i], output_file);
            assert_lossy_rgb_close(&rgba, &source, 8.0, output_file);
        }
        assert!(pack.dir.join("xflqebws_4K_Height.webp").is_file());
    }

    #[test]
    fn normal_map_keeps_source_bytes_in_the_encoder_buffer_and_green_up_sign() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let originals = pack.dir.join("original_quixel_files");
        let (_, _, source) = decoded_source_rgba(&originals.join("xflqebws_4K_Normal.png"));
        let opacity = decoded_gray_map(&originals.join("xflqebws_4K_Opacity.png"));
        let source_image = image::RgbaImage::from_raw(W, H, source.clone()).unwrap();
        let built = build_map_rgba(&source_image, Some(&opacity), "normal", W, H).unwrap();
        for i in 0..(W * H) as usize {
            assert_eq!(
                &built[i * 4..i * 4 + 3],
                &source[i * 4..i * 4 + 3],
                "normal RGB stored verbatim in the encoder buffer at pixel {i}"
            );
            assert_eq!(built[i * 4 + 3], opacity.as_raw()[i]);
        }
        let green_at = |bytes: &[u8], x: u32, y: u32| bytes[((y * W + x) * 4 + 1) as usize] as i32;
        let source_rise = green_at(&source, 10, 20) - green_at(&source, 10, 5);
        let built_rise = green_at(&built, 10, 20) - green_at(&built, 10, 5);
        assert!(source_rise > 0, "fixture green rises with the row");
        assert_eq!(built_rise, source_rise, "the encoder buffer keeps the green-up sign verbatim");

        let (w, h, rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Normal.webp"));
        assert_eq!((w, h), (W, H));
        assert_alpha_exact(&rgba, |i| opacity.as_raw()[i], "Normal output");
        assert_lossy_rgb_close(&rgba, &built, 8.0, "Normal lossy RGB");
    }

    #[test]
    fn rejects_specular_dimension_mismatch_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        RgbImage::from_pixel(8, 8, Rgb([10, 20, 30]))
            .save(pack.dir.join("xflqebws_4K_Specular.png"))
            .unwrap();
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("specular"), "error should name the role: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn rejects_bump_dimension_mismatch_and_writes_nothing() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        GrayImage::from_pixel(8, 8, Luma([128]))
            .save(pack.dir.join("xflqebws_4K_Bump.png"))
            .unwrap();
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("bump"), "error should name the role: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn keeps_basecolor_rgb_under_zero_opacity() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        save_gray_map(&pack.dir.join("xflqebws_4K_Opacity.png"), |x, _| {
            if x < W / 2 { 0 } else { 200 }
        });
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let originals = pack.dir.join("original_quixel_files");
        let (_, _, base_rgba) = decoded_source_rgba(&originals.join("xflqebws_4K_Basecolor.png"));
        let opacity = decoded_gray_map(&originals.join("xflqebws_4K_Opacity.png"));
        let basecolor_image = image::RgbaImage::from_raw(W, H, base_rgba).unwrap();
        let built = build_diffuse_rgba(&basecolor_image, Some(&opacity));
        for y in 0..H {
            for x in 0..W {
                let i = ((y * W + x) * 4) as usize;
                assert_eq!(
                    &built[i..i + 3],
                    &base_pixel(x, y),
                    "encoder buffer keeps RGB under alpha 0 at ({x},{y})"
                );
                assert_eq!(
                    built[i + 3],
                    if x < W / 2 { 0 } else { 200 },
                    "encoder buffer A equals opacity luma at ({x},{y})"
                );
            }
        }
        let half_alpha = |i: usize| if (i as u32) % W < W / 2 { 0 } else { 200 };
        let (_, _, diffuse) = decode_webp(&pack.dir.join("xflqebws_4K_Diffuse.webp"));
        assert_alpha_exact(&diffuse, half_alpha, "Diffuse with zero-opacity region");
        assert_lossy_rgb_close(&diffuse, &built, 48.0, "Diffuse with zero-opacity region");
        let (_, _, specular_source) =
            decoded_source_rgba(&originals.join("xflqebws_4K_Specular.png"));
        let (_, _, specular) = decode_webp(&pack.dir.join("xflqebws_4K_Specular.webp"));
        assert_alpha_exact(&specular, half_alpha, "Specular with zero-opacity region");
        assert_lossy_rgb_close(&specular, &specular_source, 8.0, "Specular with zero-opacity region");
    }

    #[test]
    fn converts_pack_without_opacity_row_as_opaque() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        fs::write(pack.dir.join("xflqebws_4K_Cavity.png"), b"ignored cavity").unwrap();
        fs::write(pack.dir.join("xflqebws_4K_Roughness.png"), b"ignored roughness").unwrap();
        let mut rows = standard_rows(&pack.dir, false);
        fs::remove_file(pack.dir.join("xflqebws_4K_Opacity.png")).unwrap();
        rows.retain(|row| row["type"].as_str() != Some("opacity"));
        rows.push(map_row(&pack.dir, "cavity", "xflqebws_4K_Cavity.png", "Linear", false));
        rows.push(map_row(
            &pack.dir,
            "roughness",
            "xflqebws_4K_Roughness.png",
            "Linear",
            false,
        ));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let outcome = convert_pack(&pack.json_str(), None)
            .expect("a pack with no opacity row should convert as opaque");
        assert!(outcome.converted);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());

        for file in [
            "xflqebws_4K_Diffuse.webp",
            "xflqebws_4K_Specular.webp",
            "xflqebws_4K_Gloss.webp",
            "xflqebws_4K_AO.webp",
            "xflqebws_4K_Normal.webp",
            "xflqebws_4K_Height.webp",
        ] {
            let (w, h, rgba) = decode_webp(&pack.dir.join(file));
            assert_eq!((w, h), (W, H), "{file} output dimensions");
            assert!(
                rgba.chunks_exact(4).all(|pixel| pixel[3] == 255),
                "{file} must carry alpha 255 at every pixel"
            );
        }
        let (tw, th, thumb_rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Diffuse_thumb.webp"));
        assert_eq!((tw, th), (256, 160));
        assert!(
            thumb_rgba.chunks_exact(4).all(|pixel| pixel[3] == 255),
            "the Diffuse thumbnail must carry alpha 255 at every pixel"
        );

        let originals = pack.dir.join("original_quixel_files");
        let (_, _, basecolor) = decoded_source_rgba(&originals.join("xflqebws_4K_Basecolor.png"));
        let (_, _, diffuse) = decode_webp(&pack.dir.join("xflqebws_4K_Diffuse.webp"));
        assert_lossy_rgb_close(&diffuse, &basecolor, 48.0, "opaque Diffuse");
        for (source_file, output_file) in [
            ("xflqebws_4K_Specular.png", "xflqebws_4K_Specular.webp"),
            ("xflqebws_4K_Gloss.png", "xflqebws_4K_Gloss.webp"),
            ("xflqebws_4K_AO.png", "xflqebws_4K_AO.webp"),
            ("xflqebws_4K_Normal.png", "xflqebws_4K_Normal.webp"),
        ] {
            let (_, _, source) = decoded_source_rgba(&originals.join(source_file));
            let (_, _, rgba) = decode_webp(&pack.dir.join(output_file));
            assert_lossy_rgb_close(&rgba, &source, 8.0, output_file);
        }

        assert_eq!(
            directory_entries(&originals),
            vec![
                "xflqebws.json".to_string(),
                "xflqebws_4K_AO.png".to_string(),
                "xflqebws_4K_Basecolor.png".to_string(),
                "xflqebws_4K_Bump.png".to_string(),
                "xflqebws_4K_Gloss.png".to_string(),
                "xflqebws_4K_Normal.png".to_string(),
                "xflqebws_4K_Specular.png".to_string(),
            ],
            "originals move carries the JSON plus every referenced map and no opacity entry"
        );
        assert!(pack.dir.join("xflqebws_4K_Cavity.png").is_file());
        assert!(pack.dir.join("xflqebws_4K_Roughness.png").is_file());
    }

    #[test]
    fn height_normalizes_displacement_over_all_pixels_when_opacity_absent() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        save_gray_map(&pack.dir.join("xflqebws_4K_Displacement.png"), |x, y| {
            ((x * 13 + y * 17 + 5) % 256) as u8
        });
        let mut rows = standard_rows(&pack.dir, false);
        fs::remove_file(pack.dir.join("xflqebws_4K_Opacity.png")).unwrap();
        rows.retain(|row| {
            row["type"].as_str() != Some("opacity") && row["type"].as_str() != Some("bump")
        });
        rows.push(map_row(
            &pack.dir,
            "displacement",
            "xflqebws_4K_Displacement.png",
            "DisplacementLinear",
            false,
        ));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        convert_pack(&pack.json_str(), None)
            .expect("a displacement-only pack with no opacity row should convert");

        let originals = pack.dir.join("original_quixel_files");
        let displacement = decoded_luma(&originals.join("xflqebws_4K_Displacement.png"));
        assert_eq!(displacement.len(), (W * H) as usize);
        let p_d = |byte: u8| 0.306 + 7.0359 * (byte as f64 / 255.0);
        let mean = displacement.iter().map(|&byte| p_d(byte)).sum::<f64>() / (W * H) as f64;
        let d_max = displacement
            .iter()
            .map(|&byte| (p_d(byte) - mean).abs())
            .fold(0.0f64, f64::max);
        let denominator = if d_max == 0.0 { 1.0 } else { d_max };

        let displacement_image = GrayImage::from_raw(W, H, displacement.clone()).unwrap();
        let expected_rgba = build_height_rgba(None, Some(&displacement_image), None, W, H).unwrap();
        for i in 0..(W * H) as usize {
            let s_d = ((p_d(displacement[i]) - mean) / denominator).clamp(-1.0, 1.0);
            let expected = expected_height_byte(s_d);
            assert_eq!(
                &expected_rgba[i * 4..i * 4 + 3],
                &[expected, expected, expected],
                "displacement-only Height encoder buffer over all pixels at pixel {i}"
            );
            assert_eq!(expected_rgba[i * 4 + 3], 255, "Height encoder buffer A = 255 at pixel {i}");
        }
        let (w, h, rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Height.webp"));
        assert_eq!((w, h), (W, H));
        assert_alpha_exact(&rgba, |_| 255, "Height (no opacity)");
        assert_lossy_rgb_close(&rgba, &expected_rgba, 12.0, "Height lossy RGB");
    }

    #[test]
    fn opacity_row_present_but_file_missing_still_fails_closed() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        fs::remove_file(pack.dir.join("xflqebws_4K_Opacity.png")).unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None)
            .expect_err("a listed opacity row with a missing file must fail closed");
        assert!(err.contains("opacity"), "error should name opacity: {err}");
        assert!(webp_entries(&pack.dir).is_empty());
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "no files written and originals unmoved"
        );
        assert!(!pack.dir.join("original_quixel_files").exists());
    }

    #[test]
    fn height_with_bump_only_maps_the_byte_table() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        save_gray_map(&pack.dir.join("xflqebws_4K_Opacity.png"), |_, _| 255);
        save_gray_map(&pack.dir.join("xflqebws_4K_Bump.png"), |x, _| {
            if x < 100 {
                0
            } else if x < 200 {
                128
            } else {
                255
            }
        });
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let originals = pack.dir.join("original_quixel_files");
        let bump = decoded_gray_map(&originals.join("xflqebws_4K_Bump.png"));
        let opacity = decoded_gray_map(&originals.join("xflqebws_4K_Opacity.png"));
        let expected_rgba = build_height_rgba(Some(&bump), None, Some(&opacity), W, H).unwrap();
        let pixel = |x: u32| {
            let i = ((10 * W + x) * 4) as usize;
            [
                expected_rgba[i],
                expected_rgba[i + 1],
                expected_rgba[i + 2],
                expected_rgba[i + 3],
            ]
        };
        assert_eq!(pixel(0), [0, 0, 0, 255]);
        assert_eq!(pixel(150), [128, 128, 128, 255]);
        assert_eq!(pixel(319), [255, 255, 255, 255]);
        for x in 0..W {
            let bump_byte = if x < 100 {
                0
            } else if x < 200 {
                128
            } else {
                255
            };
            let s_b = 2.0 * (bump_byte as f64 / 255.0) - 1.0;
            let expected = expected_height_byte(s_b);
            assert_eq!(pixel(x)[0], expected, "bump-only Height encoder buffer at x={x}");
        }
        let (w, h, rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Height.webp"));
        assert_eq!((w, h), (W, H));
        assert_alpha_exact(&rgba, |_| 255, "bump-only Height");
        assert_lossy_rgb_close(&rgba, &expected_rgba, 12.0, "bump-only Height lossy RGB");
    }

    #[test]
    fn height_with_both_maps_follows_the_documented_mix_formula() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        save_gray_map(&pack.dir.join("xflqebws_4K_Opacity.png"), |x, y| opacity_pixel(x, y));
        save_gray_map(&pack.dir.join("xflqebws_4K_Bump.png"), |x, y| {
            ((x * 3 + y * 5) % 256) as u8
        });
        save_gray_map(&pack.dir.join("xflqebws_4K_Displacement.png"), |x, y| {
            ((x * 7 + y * 11 + 17) % 256) as u8
        });
        let mut rows = standard_rows(&pack.dir, false);
        rows.push(map_row(
            &pack.dir,
            "displacement",
            "xflqebws_4K_Displacement.png",
            "Linear",
            false,
        ));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let originals = pack.dir.join("original_quixel_files");
        let opacity = decoded_luma(&originals.join("xflqebws_4K_Opacity.png"));
        let bump = decoded_luma(&originals.join("xflqebws_4K_Bump.png"));
        let displacement = decoded_luma(&originals.join("xflqebws_4K_Displacement.png"));
        assert!(opacity.iter().any(|&a| a == 0), "fixture has transparent pixels");
        assert!(opacity.iter().any(|&a| a > 0), "fixture has opaque pixels");
        let p_d = |byte: u8| 0.306 + 7.0359 * (byte as f64 / 255.0);
        let mut sum = 0.0f64;
        let mut count = 0usize;
        for (i, &byte) in displacement.iter().enumerate() {
            if opacity[i] > 0 {
                sum += p_d(byte);
                count += 1;
            }
        }
        let mean = if count > 0 { sum / count as f64 } else { 0.0 };
        let mut d_max = 0.0f64;
        for (i, &byte) in displacement.iter().enumerate() {
            if opacity[i] > 0 {
                d_max = d_max.max((p_d(byte) - mean).abs());
            }
        }
        let denominator = if d_max == 0.0 || count == 0 { 1.0 } else { d_max };

        let bump_image = GrayImage::from_raw(W, H, bump.clone()).unwrap();
        let displacement_image = GrayImage::from_raw(W, H, displacement.clone()).unwrap();
        let opacity_image = GrayImage::from_raw(W, H, opacity.clone()).unwrap();
        let expected_rgba = build_height_rgba(
            Some(&bump_image),
            Some(&displacement_image),
            Some(&opacity_image),
            W,
            H,
        )
        .unwrap();
        for i in 0..(W * H) as usize {
            let s_b = 2.0 * (bump[i] as f64 / 255.0) - 1.0;
            let s_d = ((p_d(displacement[i]) - mean) / denominator).clamp(-1.0, 1.0);
            let s_h = (0.5 * s_b + 0.5 * s_d).clamp(-1.0, 1.0);
            let expected = expected_height_byte(s_h);
            assert_eq!(
                &expected_rgba[i * 4..i * 4 + 3],
                &[expected, expected, expected],
                "Height encoder buffer RGB at pixel {i}"
            );
            assert_eq!(
                expected_rgba[i * 4 + 3], opacity[i],
                "Height encoder buffer A = opacity luma at pixel {i}"
            );
        }
        let (w, h, rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Height.webp"));
        assert_eq!((w, h), (W, H));
        assert_alpha_exact(&rgba, |i| opacity[i], "Height (both maps)");
        assert_lossy_rgb_close(&rgba, &expected_rgba, 12.0, "Height (both maps) lossy RGB");
    }

    #[test]
    fn height_with_displacement_only_uses_normalized_displacement() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        save_gray_map(&pack.dir.join("xflqebws_4K_Opacity.png"), |x, y| opacity_pixel(x, y));
        save_gray_map(&pack.dir.join("xflqebws_4K_Displacement.png"), |x, y| {
            ((x * 13 + y * 17 + 5) % 256) as u8
        });
        let mut rows = standard_rows(&pack.dir, false);
        rows.retain(|row| row["type"].as_str() != Some("bump"));
        rows.push(map_row(
            &pack.dir,
            "displacement",
            "xflqebws_4K_Displacement.png",
            "DisplacementLinear",
            false,
        ));
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        assert_eq!(outcome.decal_set.maps.height.color_space, "DisplacementLinear");

        let originals = pack.dir.join("original_quixel_files");
        let opacity = decoded_luma(&originals.join("xflqebws_4K_Opacity.png"));
        let displacement = decoded_luma(&originals.join("xflqebws_4K_Displacement.png"));
        let p_d = |byte: u8| 0.306 + 7.0359 * (byte as f64 / 255.0);
        let mut sum = 0.0f64;
        let mut count = 0usize;
        for (i, &byte) in displacement.iter().enumerate() {
            if opacity[i] > 0 {
                sum += p_d(byte);
                count += 1;
            }
        }
        let mean = if count > 0 { sum / count as f64 } else { 0.0 };
        let mut d_max = 0.0f64;
        for (i, &byte) in displacement.iter().enumerate() {
            if opacity[i] > 0 {
                d_max = d_max.max((p_d(byte) - mean).abs());
            }
        }
        let denominator = if d_max == 0.0 || count == 0 { 1.0 } else { d_max };

        let displacement_image = GrayImage::from_raw(W, H, displacement.clone()).unwrap();
        let opacity_image = GrayImage::from_raw(W, H, opacity.clone()).unwrap();
        let expected_rgba =
            build_height_rgba(None, Some(&displacement_image), Some(&opacity_image), W, H).unwrap();
        for i in 0..(W * H) as usize {
            let s_d = ((p_d(displacement[i]) - mean) / denominator).clamp(-1.0, 1.0);
            let expected = expected_height_byte(s_d);
            assert_eq!(
                &expected_rgba[i * 4..i * 4 + 3],
                &[expected, expected, expected],
                "displacement-only Height encoder buffer at pixel {i}"
            );
            assert_eq!(
                expected_rgba[i * 4 + 3], opacity[i],
                "Height encoder buffer A = opacity luma at pixel {i}"
            );
        }
        let (w, h, rgba) = decode_webp(&pack.dir.join("xflqebws_4K_Height.webp"));
        assert_eq!((w, h), (W, H));
        assert_alpha_exact(&rgba, |i| opacity[i], "displacement-only Height");
        assert_lossy_rgb_close(&rgba, &expected_rgba, 12.0, "displacement-only Height lossy RGB");
    }

    #[test]
    fn cancel_from_progress_callback_after_first_stage_leaves_zero_files_and_originals_unmoved() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let before = tree_snapshot(&pack.dir);

        let cancel = AtomicBool::new(false);
        let mut seen: Vec<u32> = Vec::new();
        let result = {
            let mut callback = |percent: u32| {
                seen.push(percent);
                if percent == 20 {
                    cancel.store(true, Ordering::SeqCst);
                }
            };
            convert_pack_with_cancel(&pack.json_str(), None, Some(&cancel), Some(&mut callback))
        };

        let err = result.expect_err("cancel after the first stage must fail");
        assert!(err.contains("cancel"), "error should name cancellation: {err}");
        assert_eq!(seen, vec![0, 10, 15, 18, 20]);
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "cancel leaves zero new files and originals in place"
        );
        assert!(webp_entries(&pack.dir).is_empty());
        assert!(!pack.dir.join("original_quixel_files").exists());
    }

    #[test]
    fn corrupt_map_returns_named_error_with_zero_new_files_and_originals_unmoved() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        fs::write(pack.dir.join("xflqebws_4K_Normal.png"), b"not an image").unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(err.contains("normal"), "error should name the role: {err}");
        assert_eq!(tree_snapshot(&pack.dir), before);
        assert!(webp_entries(&pack.dir).is_empty());
        assert!(!pack.dir.join("original_quixel_files").exists());
    }

    fn leftover_staging_names(dir: &Path) -> Vec<String> {
        directory_entries(dir)
            .into_iter()
            .filter(|name| {
                name.starts_with('.') || name.ends_with(".bak") || name.ends_with(".tmp")
            })
            .collect()
    }

    fn sentinel_output_bytes(name: &str) -> Vec<u8> {
        format!("sentinel bytes for {name}").into_bytes()
    }

    fn seed_sentinel_outputs(dir: &Path) {
        for name in seven_webp_entries() {
            fs::write(dir.join(&name), sentinel_output_bytes(&name)).unwrap();
        }
    }

    #[test]
    fn rollback_restores_preexisting_outputs_after_finalize() {
        let pack = PackDir::new();
        let dest_a = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let dest_b = pack.dir.join("xflqebws_4K_Height.webp");
        fs::write(&dest_a, b"previous diffuse bytes").unwrap();
        fs::write(&dest_b, b"previous height bytes").unwrap();

        let mut staged = Vec::new();
        staged.push(stage_output(&dest_a, b"new diffuse bytes").unwrap());
        staged.push(stage_output(&dest_b, b"new height bytes").unwrap());
        for item in &mut staged {
            finalize_staged(item).unwrap();
        }
        assert_eq!(fs::read(&dest_a).unwrap(), b"new diffuse bytes");
        assert_eq!(fs::read(&dest_b).unwrap(), b"new height bytes");

        cleanup_staged(&staged);

        assert_eq!(fs::read(&dest_a).unwrap(), b"previous diffuse bytes");
        assert_eq!(fs::read(&dest_b).unwrap(), b"previous height bytes");
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "rollback must leave no backup or temp files: {leftovers:?}"
        );
    }

    #[test]
    fn rollback_handles_partial_finalize_and_removes_unfinalized_temps() {
        let pack = PackDir::new();
        let finalized_dest = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let unfinalized_dest = pack.dir.join("xflqebws_4K_Height.webp");
        fs::write(&finalized_dest, b"previous diffuse").unwrap();
        fs::write(&unfinalized_dest, b"previous height").unwrap();

        let mut staged = Vec::new();
        staged.push(stage_output(&finalized_dest, b"new diffuse").unwrap());
        staged.push(stage_output(&unfinalized_dest, b"new height").unwrap());
        finalize_staged(&mut staged[0]).unwrap();

        cleanup_staged(&staged);

        assert_eq!(fs::read(&finalized_dest).unwrap(), b"previous diffuse");
        assert_eq!(fs::read(&unfinalized_dest).unwrap(), b"previous height");
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "partial rollback must leave no temp or backup files: {leftovers:?}"
        );
    }

    #[test]
    fn commit_staged_keeps_new_destinations_and_deletes_backups() {
        let pack = PackDir::new();
        let dest_a = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let dest_b = pack.dir.join("xflqebws_4K_Height.webp");
        fs::write(&dest_a, b"previous diffuse").unwrap();
        fs::write(&dest_b, b"previous height").unwrap();

        let mut staged = Vec::new();
        staged.push(stage_output(&dest_a, b"new diffuse").unwrap());
        staged.push(stage_output(&dest_b, b"new height").unwrap());
        for item in &mut staged {
            finalize_staged(item).unwrap();
        }
        let backups_before: Vec<String> = directory_entries(&pack.dir)
            .into_iter()
            .filter(|name| name.ends_with(".bak"))
            .collect();
        assert_eq!(
            backups_before.len(),
            2,
            "finalize must back up both pre-existing outputs: {backups_before:?}"
        );

        let leftovers = commit_staged(&staged);

        assert!(
            leftovers.is_empty(),
            "a normal commit returns no leftover backups: {leftovers:?}"
        );
        assert_eq!(fs::read(&dest_a).unwrap(), b"new diffuse");
        assert_eq!(fs::read(&dest_b).unwrap(), b"new height");
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "commit must delete every backup: {leftovers:?}"
        );
    }

    #[test]
    fn failed_reconversion_restores_preexisting_outputs_and_leaves_originals_unmoved() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        seed_sentinel_outputs(&pack.dir);
        let originals_blocker = pack.dir.join("original_quixel_files");
        fs::write(&originals_blocker, b"not a directory").unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None)
            .expect_err("a blocked originals directory must fail after finalize");

        assert!(
            err.contains("original_quixel_files"),
            "error should name the blocked originals directory: {err}"
        );
        for name in seven_webp_entries() {
            assert_eq!(
                fs::read(pack.dir.join(&name)).unwrap(),
                sentinel_output_bytes(&name),
                "{name} must be restored byte-for-byte"
            );
        }
        assert_eq!(
            fs::read(&originals_blocker).unwrap(),
            b"not a directory",
            "the pre-existing originals path must be untouched"
        );
        assert!(pack.json().is_file(), "the pack JSON must stay in place");
        assert!(
            pack.dir.join("xflqebws_4K_Basecolor.png").is_file(),
            "originals must stay in place"
        );
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "failed re-conversion must leave no backup or temp files: {leftovers:?}"
        );
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "failed re-conversion leaves the pack tree unchanged"
        );
    }

    #[test]
    fn successful_reconversion_replaces_sentinels_and_deletes_backups() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        fs::remove_file(pack.dir.join("xflqebws_4K_Displacement.png")).unwrap();
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        seed_sentinel_outputs(&pack.dir);

        let outcome = convert_pack(&pack.json_str(), None)
            .expect("re-conversion over pre-existing outputs should succeed");
        assert!(outcome.converted);

        for name in seven_webp_entries() {
            let bytes = fs::read(pack.dir.join(&name)).unwrap();
            assert_ne!(
                bytes,
                sentinel_output_bytes(&name),
                "{name} must hold the converted bytes"
            );
            decode_webp(&pack.dir.join(&name));
        }
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "successful re-conversion must leave no backup or temp files: {leftovers:?}"
        );
        assert!(pack.dir.join("original_quixel_files").is_dir());
    }

    #[test]
    fn rejects_originals_collision_before_writing_anything() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let originals = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals).unwrap();
        fs::write(originals.join("xflqebws_4K_Basecolor.png"), b"existing").unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None).unwrap_err();
        assert!(
            err.contains("original_quixel_files"),
            "error should name the collision: {err}"
        );
        assert_eq!(tree_snapshot(&pack.dir), before);
        assert!(webp_entries(&pack.dir).is_empty());
    }

    #[test]
    fn duplicate_original_basenames_fail_closed_before_any_write() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        let sub1 = pack.dir.join("sub1");
        let sub2 = pack.dir.join("sub2");
        fs::create_dir_all(&sub1).unwrap();
        fs::create_dir_all(&sub2).unwrap();
        RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(x, y)))
            .save(sub1.join("same.png"))
            .unwrap();
        RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(y, x)))
            .save(sub2.join("same.png"))
            .unwrap();

        let mut rows: Vec<serde_json::Value> = standard_rows(&pack.dir, false)
            .into_iter()
            .filter(|row| {
                row["type"].as_str() != Some("basecolor")
                    && row["type"].as_str() != Some("specular")
            })
            .collect();
        let mut basecolor = map_row(&sub1, "basecolor", "same.png", "sRGB", false);
        basecolor["uri"] = serde_json::json!("sub1/same.png");
        let mut specular = map_row(&sub2, "specular", "same.png", "sRGB", false);
        specular["uri"] = serde_json::json!("sub2/same.png");
        rows.push(basecolor);
        rows.push(specular);
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));
        let before = tree_snapshot(&pack.dir);

        let err = convert_pack(&pack.json_str(), None)
            .expect_err("duplicate original basenames must fail closed");

        assert!(
            err.contains("duplicate original basename"),
            "error should name the duplicate basename failure: {err}"
        );
        assert!(
            err.contains("same.png"),
            "error should name the duplicate file: {err}"
        );
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "no write may happen before the preflight passes"
        );
        assert!(webp_entries(&pack.dir).is_empty());
        assert!(!pack.dir.join("original_quixel_files").exists());
    }

    #[test]
    fn preflight_originals_move_rejects_duplicate_basenames_across_folders() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        let sub1 = pack.dir.join("sub1");
        let sub2 = pack.dir.join("sub2");
        fs::create_dir_all(&sub1).unwrap();
        fs::create_dir_all(&sub2).unwrap();
        let a = sub1.join("same.png");
        let b = sub2.join("same.png");
        fs::write(&a, b"a").unwrap();
        fs::write(&b, b"b").unwrap();

        let err = preflight_originals_move(&[a, b], &originals_dir)
            .expect_err("duplicate destination names must fail closed");

        assert!(err.contains("duplicate original basename"), "error: {err}");
        assert!(err.contains("same.png"), "error should name the file: {err}");
    }

    #[test]
    fn commit_staged_returns_backups_it_could_not_remove() {
        let pack = PackDir::new();
        let dest = pack.dir.join("xflqebws_4K_Diffuse.webp");
        fs::write(&dest, b"previous diffuse").unwrap();
        let mut staged = vec![stage_output(&dest, b"new diffuse").unwrap()];
        finalize_staged(&mut staged[0]).unwrap();
        let backup_path = staged[0]
            .backup_path
            .clone()
            .expect("finalize over a pre-existing output must record a backup");
        fs::remove_file(&backup_path).unwrap();
        fs::create_dir(&backup_path).unwrap();

        let leftovers = commit_staged(&staged);

        assert_eq!(
            leftovers,
            vec![backup_path.clone()],
            "a backup blocked by a directory must be returned as a leftover"
        );
        assert!(backup_path.is_dir(), "the blocking path stays untouched");
        assert_eq!(fs::read(&dest).unwrap(), b"new diffuse");

        let normal = PackDir::new();
        let normal_dest = normal.dir.join("xflqebws_4K_Diffuse.webp");
        fs::write(&normal_dest, b"previous normal").unwrap();
        let mut normal_staged = vec![stage_output(&normal_dest, b"new normal").unwrap()];
        finalize_staged(&mut normal_staged[0]).unwrap();
        assert!(
            commit_staged(&normal_staged).is_empty(),
            "a normal commit with removable backups returns an empty leftover list"
        );
        assert!(
            leftover_staging_names(&normal.dir).is_empty(),
            "a normal commit must delete every backup"
        );
    }

    #[test]
    fn preflight_originals_move_rejects_case_insensitive_duplicate_basenames() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        let sub1 = pack.dir.join("sub1");
        let sub2 = pack.dir.join("sub2");
        fs::create_dir_all(&sub1).unwrap();
        fs::create_dir_all(&sub2).unwrap();
        let lower = sub1.join("same.png");
        let upper = sub2.join("Same.png");
        fs::write(&lower, b"lower").unwrap();
        fs::write(&upper, b"upper").unwrap();

        let err = preflight_originals_move(&[lower, upper], &originals_dir)
            .expect_err("case-only duplicate basenames must fail closed");

        assert!(err.contains("duplicate original basename"), "error: {err}");
        assert!(
            err.contains("Same.png"),
            "error should name the offending mixed-case file: {err}"
        );
    }

    #[test]
    fn preflight_originals_move_skips_inside_sources_and_preserves_order() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals_dir).unwrap();
        let inside = originals_dir.join("inside.png");
        fs::write(&inside, b"inside").unwrap();
        let b = pack.dir.join("b.png");
        let a = pack.dir.join("a.png");
        fs::write(&b, b"b").unwrap();
        fs::write(&a, b"a").unwrap();

        let to_move =
            preflight_originals_move(&[inside, b.clone(), a.clone()], &originals_dir)
                .expect("a valid source list should pass preflight");

        assert_eq!(
            to_move,
            vec![b, a],
            "accepted sources keep their order; inside sources are skipped"
        );
    }

    #[test]
    fn preflight_originals_move_rejects_existing_destination() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals_dir).unwrap();
        fs::write(originals_dir.join("taken.png"), b"existing").unwrap();
        let source = pack.dir.join("taken.png");
        fs::write(&source, b"source").unwrap();

        let err = preflight_originals_move(&[source], &originals_dir)
            .expect_err("an existing destination must fail closed");

        assert!(err.contains("original_quixel_files"), "error: {err}");
        assert!(err.contains("taken.png"), "error should name the file: {err}");
    }

    #[test]
    fn move_file_refuses_to_overwrite_existing_destination() {
        let pack = PackDir::new();
        let src = pack.dir.join("source.png");
        let dst = pack.dir.join("destination.png");
        fs::write(&src, b"source bytes").unwrap();
        fs::write(&dst, b"existing destination bytes").unwrap();

        let err = move_file(&src, &dst)
            .expect_err("move_file must refuse an existing destination");

        assert!(
            err.contains("refusing to overwrite"),
            "error should name the refusal: {err}"
        );
        assert_eq!(fs::read(&dst).unwrap(), b"existing destination bytes");
        assert_eq!(fs::read(&src).unwrap(), b"source bytes");
    }

    #[test]
    fn copy_file_with_cleanup_removes_partial_destination_on_copy_error() {
        let pack = PackDir::new();
        let src = pack.dir.join("source.png");
        let dst = pack.dir.join("destination.png");
        fs::write(&src, b"source bytes").unwrap();

        let err = copy_file_with_cleanup(&src, &dst, |_src_path, dst_path| {
            fs::write(dst_path, b"partial bytes")?;
            Err(std::io::Error::new(
                std::io::ErrorKind::Other,
                "disk full",
            ))
        })
        .expect_err("a failing copy must return an error");

        assert!(err.contains("disk full"), "error should keep the io cause: {err}");
        assert!(err.contains("source.png"), "error should name src: {err}");
        assert!(err.contains("destination.png"), "error should name dst: {err}");
        assert!(
            !dst.exists(),
            "a failed copy must remove its partial destination"
        );
        assert_eq!(fs::read(&src).unwrap(), b"source bytes");
    }

    #[test]
    fn move_originals_failure_restores_already_moved_sources() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals_dir).unwrap();
        let valid = pack.dir.join("valid.png");
        let missing = pack.dir.join("missing.png");
        fs::write(&valid, b"valid original bytes").unwrap();

        let err = move_originals(&[valid.clone(), missing], &originals_dir, None)
            .expect_err("a missing source must fail the originals move");

        assert!(
            err.contains("missing"),
            "error should name the missing source: {err}"
        );
        assert_eq!(
            fs::read(&valid).unwrap(),
            b"valid original bytes",
            "the already-moved original must be restored"
        );
        assert!(
            !originals_dir.join("valid.png").exists(),
            "no partial destination may remain"
        );
        assert!(
            directory_entries(&originals_dir).is_empty(),
            "originals_dir must hold no file after rollback"
        );
    }

    fn stage_and_finalize_seven_sentinels(pack: &PackDir) -> Vec<StagedOutput> {
        seed_sentinel_outputs(&pack.dir);
        let mut staged: Vec<StagedOutput> = Vec::new();
        for name in seven_webp_entries() {
            let dest = pack.dir.join(&name);
            staged.push(
                stage_output(&dest, format!("new bytes for {name}").as_bytes()).unwrap(),
            );
        }
        for item in &mut staged {
            finalize_staged(item).unwrap();
        }
        staged
    }

    #[test]
    fn cancel_after_finalize_restores_sentinel_outputs_and_leaves_originals_unmoved() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let staged = stage_and_finalize_seven_sentinels(&pack);
        let originals_dir = pack.dir.join("original_quixel_files");
        let original = pack.dir.join("xflqebws_4K_Basecolor.png");
        let original_bytes = fs::read(&original).unwrap();
        let to_move = vec![original.clone()];
        let cancel = AtomicBool::new(true);

        let mut seen: Vec<u32> = Vec::new();
        let err = {
            let mut callback = |percent: u32| seen.push(percent);
            let mut progress: Option<&mut dyn FnMut(u32)> = Some(&mut callback);
            complete_after_finalize_with(
                &staged,
                &to_move,
                &originals_dir,
                Some(&cancel),
                &mut progress,
                &mut |_| {},
            )
            .expect_err("a cancel after finalize must fail before moving originals")
        };

        assert!(err.contains("cancel"), "error should name cancellation: {err}");
        for name in seven_webp_entries() {
            assert_eq!(
                fs::read(pack.dir.join(&name)).unwrap(),
                sentinel_output_bytes(&name),
                "{name} must be restored byte-for-byte"
            );
        }
        assert_eq!(fs::read(&original).unwrap(), original_bytes);
        assert!(
            !originals_dir.exists(),
            "no original_quixel_files directory may be created on cancel"
        );
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "cancel after finalize must leave no backup or temp files: {leftovers:?}"
        );
        assert!(
            !seen.contains(&100),
            "a cancelled conversion must not report 100: {seen:?}"
        );
    }

    #[test]
    fn cancel_before_first_move_leaves_every_original_in_place() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals_dir).unwrap();
        let a = pack.dir.join("a.png");
        let b = pack.dir.join("b.png");
        fs::write(&a, b"a bytes").unwrap();
        fs::write(&b, b"b bytes").unwrap();
        let cancel = AtomicBool::new(true);

        let err = move_originals_with(
            &[a.clone(), b.clone()],
            &originals_dir,
            Some(&cancel),
            &mut |_| {},
        )
        .expect_err("a cancel before the first move must fail");

        assert!(err.contains("cancel"), "error should name cancellation: {err}");
        assert_eq!(fs::read(&a).unwrap(), b"a bytes");
        assert_eq!(fs::read(&b).unwrap(), b"b bytes");
        assert!(
            directory_entries(&originals_dir).is_empty(),
            "no original may move after a cancel"
        );
    }

    #[test]
    fn cancel_mid_move_restores_already_moved_originals() {
        let pack = PackDir::new();
        let originals_dir = pack.dir.join("original_quixel_files");
        fs::create_dir_all(&originals_dir).unwrap();
        let first = pack.dir.join("a.png");
        let second = pack.dir.join("b.png");
        fs::write(&first, b"first bytes").unwrap();
        fs::write(&second, b"second bytes").unwrap();
        let cancel = AtomicBool::new(false);

        let err = move_originals_with(
            &[first.clone(), second.clone()],
            &originals_dir,
            Some(&cancel),
            &mut |moved| {
                if moved == 1 {
                    cancel.store(true, Ordering::SeqCst);
                }
            },
        )
        .expect_err("a cancel after the first move must fail");

        assert!(err.contains("cancel"), "error should name cancellation: {err}");
        assert_eq!(fs::read(&first).unwrap(), b"first bytes");
        assert_eq!(fs::read(&second).unwrap(), b"second bytes");
        assert!(
            directory_entries(&originals_dir).is_empty(),
            "every moved original must be restored"
        );
    }

    #[test]
    fn cancel_after_last_move_before_commit_restores_all_outputs_and_originals() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let staged = stage_and_finalize_seven_sentinels(&pack);
        let originals_dir = pack.dir.join("original_quixel_files");
        let original = pack.dir.join("xflqebws_4K_Basecolor.png");
        let original_bytes = fs::read(&original).unwrap();
        let to_move = vec![original.clone()];
        let cancel = AtomicBool::new(false);

        let mut seen: Vec<u32> = Vec::new();
        let err = {
            let mut callback = |percent: u32| seen.push(percent);
            let mut progress: Option<&mut dyn FnMut(u32)> = Some(&mut callback);
            complete_after_finalize_with(
                &staged,
                &to_move,
                &originals_dir,
                Some(&cancel),
                &mut progress,
                &mut |moved| {
                    if moved as usize == to_move.len() {
                        cancel.store(true, Ordering::SeqCst);
                    }
                },
            )
            .expect_err("a cancel after the last move must fail before commit")
        };

        assert!(err.contains("cancel"), "error should name cancellation: {err}");
        assert_eq!(fs::read(&original).unwrap(), original_bytes);
        assert!(
            directory_entries(&originals_dir).is_empty(),
            "every moved original must be restored"
        );
        for name in seven_webp_entries() {
            assert_eq!(
                fs::read(pack.dir.join(&name)).unwrap(),
                sentinel_output_bytes(&name),
                "{name} must be restored byte-for-byte"
            );
        }
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "cancel after the last move must leave no backup or temp files: {leftovers:?}"
        );
        assert!(
            !seen.contains(&100),
            "a cancelled conversion must not report 100: {seen:?}"
        );
    }

    #[test]
    fn complete_after_finalize_success_moves_originals_commits_and_reports_100() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let staged = stage_and_finalize_seven_sentinels(&pack);
        let originals_dir = pack.dir.join("original_quixel_files");
        let original = pack.dir.join("xflqebws_4K_Basecolor.png");
        let original_bytes = fs::read(&original).unwrap();
        let to_move = vec![original.clone()];

        let mut seen: Vec<u32> = Vec::new();
        {
            let mut callback = |percent: u32| seen.push(percent);
            let mut progress: Option<&mut dyn FnMut(u32)> = Some(&mut callback);
            complete_after_finalize_with(
                &staged,
                &to_move,
                &originals_dir,
                None,
                &mut progress,
                &mut |_| {},
            )
            .expect("a successful post-finalize tail should commit");
        }

        let moved = originals_dir.join("xflqebws_4K_Basecolor.png");
        assert_eq!(fs::read(&moved).unwrap(), original_bytes);
        assert!(
            !original.exists(),
            "the original must move into original_quixel_files"
        );
        for name in seven_webp_entries() {
            assert_eq!(
                fs::read(pack.dir.join(&name)).unwrap(),
                format!("new bytes for {name}").as_bytes(),
                "{name} must hold the new bytes"
            );
        }
        let leftovers = leftover_staging_names(&pack.dir);
        assert!(
            leftovers.is_empty(),
            "a successful commit must leave no backup or temp files: {leftovers:?}"
        );
        assert_eq!(seen, vec![100]);
    }

    #[test]
    fn successful_conversion_moves_json_and_maps_into_original_quixel_files() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        // The standard rows carry bump only; drop the unreferenced displacement fixture.
        fs::remove_file(pack.dir.join("xflqebws_4K_Displacement.png")).unwrap();
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        assert!(outcome.converted);

        let originals = pack.dir.join("original_quixel_files");
        assert_eq!(
            directory_entries(&originals),
            vec![
                "xflqebws.json".to_string(),
                "xflqebws_4K_AO.png".to_string(),
                "xflqebws_4K_Basecolor.png".to_string(),
                "xflqebws_4K_Bump.png".to_string(),
                "xflqebws_4K_Gloss.png".to_string(),
                "xflqebws_4K_Normal.png".to_string(),
                "xflqebws_4K_Opacity.png".to_string(),
                "xflqebws_4K_Specular.png".to_string(),
            ]
        );
        let mut root_entries = directory_entries(&pack.dir);
        root_entries.retain(|name| name != "original_quixel_files");
        assert_eq!(root_entries, seven_webp_entries());
        assert!(Path::new(&outcome.decal_set.thumbnail_path).is_file());
        assert!(Path::new(&outcome.decal_set.maps.diffuse.path).is_file());
    }

    #[test]
    fn tier_uris_move_flat_root_jpg_files_into_original_quixel_files() {
        let pack = PackDir::new();
        RgbImage::from_fn(W, H, |x, y| Rgb(base_pixel(x, y)))
            .save(pack.dir.join("xflqebws_4K_Basecolor.jpg"))
            .unwrap();
        GrayImage::from_fn(W, H, |x, y| Luma([opacity_pixel(x, y)]))
            .save(pack.dir.join("xflqebws_4K_Opacity.jpg"))
            .unwrap();
        for (name, seed) in [
            ("xflqebws_4K_Specular.jpg", 1u8),
            ("xflqebws_4K_Gloss.jpg", 2u8),
            ("xflqebws_4K_AO.jpg", 3u8),
            ("xflqebws_4K_Normal.jpg", 4u8),
            ("xflqebws_4K_Bump.jpg", 5u8),
        ] {
            RgbImage::from_fn(W, H, |x, y| {
                Rgb([
                    ((x + seed as u32) % 256) as u8,
                    ((y + seed as u32) % 256) as u8,
                    seed,
                ])
            })
            .save(pack.dir.join(name))
            .unwrap();
        }
        let rows = vec![
            map_row(&pack.dir, "basecolor", "xflqebws_4K_Basecolor.jpg", "sRGB", true),
            map_row(&pack.dir, "specular", "xflqebws_4K_Specular.jpg", "sRGB", true),
            map_row(&pack.dir, "gloss", "xflqebws_4K_Gloss.jpg", "Linear", true),
            map_row(&pack.dir, "opacity", "xflqebws_4K_Opacity.jpg", "Linear", true),
            map_row(&pack.dir, "ao", "xflqebws_4K_AO.jpg", "sRGB", true),
            map_row(&pack.dir, "normal", "xflqebws_4K_Normal.jpg", "Linear", true),
            map_row(&pack.dir, "bump", "xflqebws_4K_Bump.jpg", "Linear", true),
        ];
        write_pack_json(&pack.json(), rows, Some("Bunker Concrete Damage"));

        let outcome = convert_pack(&pack.json_str(), None).expect("tier uri pack should convert");
        assert!(outcome.converted);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
        assert!(!pack.dir.join("tier_1").exists(), "no tier_N folder is created");
        let originals = pack.dir.join("original_quixel_files");
        assert_eq!(
            directory_entries(&originals),
            vec![
                "xflqebws.json".to_string(),
                "xflqebws_4K_AO.jpg".to_string(),
                "xflqebws_4K_Basecolor.jpg".to_string(),
                "xflqebws_4K_Bump.jpg".to_string(),
                "xflqebws_4K_Gloss.jpg".to_string(),
                "xflqebws_4K_Normal.jpg".to_string(),
                "xflqebws_4K_Opacity.jpg".to_string(),
                "xflqebws_4K_Specular.jpg".to_string(),
            ]
        );
    }

    #[test]
    fn second_call_with_existing_decal_set_is_a_noop_and_emits_100() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let first = convert_pack(&pack.json_str(), None).expect("first conversion should succeed");
        let moved_json = pack.dir.join("original_quixel_files").join("xflqebws.json");
        let before = tree_snapshot(&pack.dir);

        let mut seen: Vec<u32> = Vec::new();
        let second = {
            let mut callback = |percent: u32| seen.push(percent);
            convert_pack_with_cancel(
                &moved_json.to_string_lossy(),
                Some(&first.decal_set),
                None,
                Some(&mut callback),
            )
            .expect("second call should skip")
        };

        assert!(!second.converted);
        assert_eq!(second.decal_set.id, first.decal_set.id);
        assert_eq!(seen, vec![0, 100]);
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "the skip leaves every file and directory entry unchanged"
        );
    }

    #[test]
    fn reconverts_when_any_of_the_seven_outputs_is_missing() {
        for missing in [
            "xflqebws_4K_Height.webp",
            "xflqebws_4K_Diffuse_thumb.webp",
        ] {
            let pack = PackDir::new();
            save_standard_maps(&pack.dir);
            write_pack_json(
                &pack.json(),
                standard_rows(&pack.dir, false),
                Some("Bunker Concrete Damage"),
            );
            let first = convert_pack(&pack.json_str(), None).expect("first conversion should succeed");
            let moved_json = pack.dir.join("original_quixel_files").join("xflqebws.json");
            fs::remove_file(pack.dir.join(missing)).unwrap();

            let second = convert_pack(&moved_json.to_string_lossy(), Some(&first.decal_set))
                .expect("a missing output should trigger a full conversion");
            assert!(second.converted, "missing {missing} must not skip");
            assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
            assert!(pack.dir.join(missing).is_file());
        }
    }

    #[test]
    fn progress_callback_sees_monotonic_ladder_ending_at_100() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        let mut seen: Vec<u32> = Vec::new();
        {
            let mut callback = |percent: u32| seen.push(percent);
            convert_pack_with_cancel(&pack.json_str(), None, None, Some(&mut callback))
                .expect("conversion should succeed");
        }

        assert_eq!(seen, vec![0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100]);
        assert!(seen.windows(2).all(|pair| pair[0] <= pair[1]));
        assert_eq!(seen.last().copied(), Some(100));
    }

    #[test]
    fn two_conversions_of_identical_pack_bytes_are_byte_identical() {
        let source = PackDir::new();
        save_standard_maps(&source.dir);
        write_pack_json(
            &source.json(),
            standard_rows(&source.dir, false),
            Some("Bunker Concrete Damage"),
        );

        let pack_a = PackDir::new();
        let pack_b = PackDir::new();
        copy_pack_files(&source.dir, &pack_a.dir);
        copy_pack_files(&source.dir, &pack_b.dir);

        let outcome_a =
            convert_pack(&pack_a.json_str(), None).expect("conversion A should succeed");
        let outcome_b =
            convert_pack(&pack_b.json_str(), None).expect("conversion B should succeed");
        assert!(outcome_a.converted && outcome_b.converted);

        for name in seven_webp_entries() {
            let bytes_a = fs::read(pack_a.dir.join(&name)).unwrap();
            let bytes_b = fs::read(pack_b.dir.join(&name)).unwrap();
            assert!(!bytes_a.is_empty(), "{name} should not be empty");
            assert_eq!(
                bytes_a, bytes_b,
                "{name} must be byte-identical across two conversions of the same pack bytes"
            );
        }
    }

    #[test]
    fn encoder_buffers_keep_every_source_rgb_value_including_10_and_200() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let originals = pack.dir.join("original_quixel_files");
        let opacity = decoded_gray_map(&originals.join("xflqebws_4K_Opacity.png"));

        for (source_file, output_file) in [
            ("xflqebws_4K_Basecolor.png", "xflqebws_4K_Diffuse.webp"),
            ("xflqebws_4K_Specular.png", "xflqebws_4K_Specular.webp"),
            ("xflqebws_4K_Gloss.png", "xflqebws_4K_Gloss.webp"),
            ("xflqebws_4K_AO.png", "xflqebws_4K_AO.webp"),
            ("xflqebws_4K_Normal.png", "xflqebws_4K_Normal.webp"),
        ] {
            let (_, _, source) = decoded_source_rgba(&originals.join(source_file));
            let source_image = image::RgbaImage::from_raw(W, H, source.clone()).unwrap();
            let is_diffuse = output_file.contains("Diffuse");
            let input = if is_diffuse {
                build_diffuse_rgba(&source_image, Some(&opacity))
            } else {
                build_map_rgba(&source_image, Some(&opacity), source_file, W, H).unwrap()
            };
            let mut saw_10 = false;
            let mut saw_200 = false;
            for i in 0..(W * H) as usize {
                assert_eq!(
                    &input[i * 4..i * 4 + 3],
                    &source[i * 4..i * 4 + 3],
                    "{output_file} encoder buffer RGB must equal the decoded source at pixel {i}"
                );
                for channel in &source[i * 4..i * 4 + 3] {
                    if *channel == 10 {
                        saw_10 = true;
                    }
                    if *channel == 200 {
                        saw_200 = true;
                    }
                }
            }
            assert!(
                saw_10 && saw_200,
                "{source_file} fixture should cover source values 10 and 200"
            );
            let (w, h, output) = decode_webp(&pack.dir.join(output_file));
            assert_eq!((w, h), (W, H));
            assert_lossy_rgb_close(
                &output,
                &input,
                if is_diffuse { 48.0 } else { 8.0 },
                output_file,
            );
        }
    }

    #[test]
    fn lossy_outputs_stay_close_to_their_encoder_input_for_all_seven_outputs() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let originals = pack.dir.join("original_quixel_files");
        let opacity = decoded_gray_map(&originals.join("xflqebws_4K_Opacity.png"));

        let mut expectations: Vec<(String, u32, u32, Vec<u8>, f64)> = Vec::new();

        let (_, _, basecolor) = decoded_source_rgba(&originals.join("xflqebws_4K_Basecolor.png"));
        let basecolor_image = image::RgbaImage::from_raw(W, H, basecolor).unwrap();
        let diffuse_input = build_diffuse_rgba(&basecolor_image, Some(&opacity));
        let (thumb_input, thumb_w, thumb_h) =
            build_thumbnail(diffuse_input.clone(), W, H).unwrap();
        expectations.push((
            "xflqebws_4K_Diffuse.webp".to_string(),
            W,
            H,
            diffuse_input,
            48.0,
        ));
        expectations.push((
            "xflqebws_4K_Diffuse_thumb.webp".to_string(),
            thumb_w,
            thumb_h,
            thumb_input,
            48.0,
        ));

        for (source_file, output_file) in [
            ("xflqebws_4K_Specular.png", "xflqebws_4K_Specular.webp"),
            ("xflqebws_4K_Gloss.png", "xflqebws_4K_Gloss.webp"),
            ("xflqebws_4K_AO.png", "xflqebws_4K_AO.webp"),
            ("xflqebws_4K_Normal.png", "xflqebws_4K_Normal.webp"),
        ] {
            let (_, _, source) = decoded_source_rgba(&originals.join(source_file));
            let source_image = image::RgbaImage::from_raw(W, H, source).unwrap();
            let rgba = build_map_rgba(&source_image, Some(&opacity), source_file, W, H).unwrap();
            expectations.push((output_file.to_string(), W, H, rgba, 8.0));
        }

        let bump_gray = decoded_gray_map(&originals.join("xflqebws_4K_Bump.png"));
        let height_input = build_height_rgba(Some(&bump_gray), None, Some(&opacity), W, H).unwrap();
        expectations.push((
            "xflqebws_4K_Height.webp".to_string(),
            W,
            H,
            height_input,
            12.0,
        ));

        assert_eq!(expectations.len(), 7);
        for (file_name, expected_width, expected_height, expected_rgba, bound) in expectations {
            let bytes = fs::read(pack.dir.join(&file_name)).unwrap();
            let decoded = image::load_from_memory(&bytes)
                .unwrap_or_else(|e| {
                    panic!("{file_name} should decode with image::load_from_memory: {e}")
                })
                .to_rgba8();
            assert_eq!(
                decoded.dimensions(),
                (expected_width, expected_height),
                "{file_name} decoded dimensions"
            );
            let raw = decoded.into_raw();
            assert_alpha_exact(&raw, |i| expected_rgba[i * 4 + 3], &file_name);
            assert_lossy_rgb_close(&raw, &expected_rgba, bound, &file_name);
        }
    }

    #[test]
    fn encode_webp_emits_the_lossy_q80_profile_and_keeps_alpha_byte_exact() {
        let (w, h) = (64u32, 32u32);
        let mut rgba = Vec::with_capacity((w * h * 4) as usize);
        for y in 0..h {
            for x in 0..w {
                rgba.extend_from_slice(&[
                    ((x * 7 + y * 3) % 256) as u8,
                    ((x * 5 + y * 11) % 256) as u8,
                    ((x + y * 13) % 256) as u8,
                    if (x + y) % 5 == 0 { 0 } else { 255 },
                ]);
            }
        }
        let bytes = encode_webp(&rgba, w, h).expect("lossy q80 encode should succeed");
        let mut expected_config = webp::WebPConfig::new().unwrap();
        expected_config.lossless = 0;
        expected_config.exact = 1;
        expected_config.alpha_compression = 1;
        expected_config.alpha_quality = 100;
        expected_config.quality = 80.0;
        expected_config.method = 4;
        let expected = webp::Encoder::from_rgba(&rgba, w, h)
            .encode_advanced(&expected_config)
            .unwrap()
            .to_vec();
        assert_eq!(
            bytes, expected,
            "encode_webp must emit the lossy q80 / method 4 / exact / lossless-alpha profile"
        );
        let (dw, dh, decoded) = WebPLosslessCodec
            .decode_rgba(&bytes)
            .expect("lossy q80 output must decode as RGBA WebP");
        assert_eq!((dw, dh), (w, h));
        for (i, pixel) in rgba.chunks_exact(4).enumerate() {
            assert_eq!(
                decoded[i * 4 + 3], pixel[3],
                "alpha byte at pixel {i} must stay exact — WebP codes the alpha plane losslessly"
            );
        }
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn apple_imageio_sips_accepts_all_seven_outputs_including_uniform_map() {
        use std::process::Command;

        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        // Uniform single-colour Diffuse so the trivial-payload guard is exercised.
        RgbImage::from_pixel(W, H, Rgb([120, 130, 140]))
            .save(pack.dir.join("xflqebws_4K_Basecolor.png"))
            .unwrap();
        GrayImage::from_pixel(W, H, Luma([255]))
            .save(pack.dir.join("xflqebws_4K_Opacity.png"))
            .unwrap();
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );

        convert_pack(&pack.json_str(), None).expect("conversion should succeed");

        let diffuse_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let diffuse_bytes = fs::read(&diffuse_path).unwrap();
        // A uniform map encodes as a lossy q80 stream above the trivial-payload
        // floor, so the method-1 retry never fires and the stored stream is
        // exactly the lossy q80 encode.
        let uniform_rgba: Vec<u8> = std::iter::repeat([120u8, 130, 140, 255])
            .take((W * H) as usize)
            .flatten()
            .collect();
        let expected_uniform = encode_webp(&uniform_rgba, W, H).unwrap();
        assert!(
            expected_uniform.len() >= TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR,
            "uniform lossy q80 Diffuse must clear the {TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR}-byte floor, got {}",
            expected_uniform.len()
        );
        assert_eq!(
            diffuse_bytes, expected_uniform,
            "stored uniform Diffuse must be the lossy q80 encode"
        );
        let (dw, dh, rgba) = decode_webp(&diffuse_path);
        assert_eq!((dw, dh), (W, H));
        for pixel in rgba.chunks_exact(4) {
            assert_eq!(pixel[3], 255, "uniform alpha stays exact");
            for (got, want) in pixel[..3].iter().zip([120i32, 130, 140]) {
                assert!(
                    (*got as i32 - want).abs() <= 4,
                    "uniform lossy pixel {pixel:?} drifts more than 4 from [120, 130, 140]"
                );
            }
        }

        let expected: Vec<(&str, u32, u32)> = vec![
            ("xflqebws_4K_Diffuse.webp", W, H),
            ("xflqebws_4K_Diffuse_thumb.webp", 256, 160),
            ("xflqebws_4K_Specular.webp", W, H),
            ("xflqebws_4K_Gloss.webp", W, H),
            ("xflqebws_4K_AO.webp", W, H),
            ("xflqebws_4K_Normal.webp", W, H),
            ("xflqebws_4K_Height.webp", W, H),
        ];
        for (file_name, width, height) in expected {
            let path = pack.dir.join(file_name);
            let output = match Command::new("/usr/bin/sips")
                .args(["-g", "pixelWidth", "-g", "pixelHeight"])
                .arg(&path)
                .output()
            {
                Ok(output) => output,
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                    println!("skipping sips oracle: /usr/bin/sips not found: {error}");
                    return;
                }
                Err(error) => panic!("failed to spawn sips for {file_name}: {error}"),
            };
            let stdout = String::from_utf8_lossy(&output.stdout);
            let stderr = String::from_utf8_lossy(&output.stderr);
            assert!(
                output.status.success(),
                "sips failed for {file_name}: {stdout} {stderr}"
            );
            assert!(
                stdout.contains(&format!("pixelWidth: {width}")),
                "{file_name} sips stdout missing pixelWidth {width}: {stdout}"
            );
            assert!(
                stdout.contains(&format!("pixelHeight: {height}")),
                "{file_name} sips stdout missing pixelHeight {height}: {stdout}"
            );
        }
    }

    #[test]
    fn pack_folder_key_resolves_original_quixel_files_json_to_parent_folder() {
        assert_eq!(
            pack_folder_key("/tmp/decal-pack/original_quixel_files/xflqebws.json")
                .expect("a json inside original_quixel_files resolves its parent pack folder"),
            "/tmp/decal-pack"
        );
        assert_eq!(
            pack_folder_key("/tmp/decal-pack/xflqebws.json")
                .expect("a json directly in the pack folder resolves that folder"),
            "/tmp/decal-pack"
        );
        assert_eq!(
            pack_folder_key("/tmp/decal-pack/./sub/../xflqebws.json")
                .expect("a dot-segment spelling resolves the normalized pack folder"),
            "/tmp/decal-pack"
        );
    }

    #[test]
    fn folder_identity_key_normalizes_dot_segments_and_repeated_separators() {
        let name = format!("gsd65-pack-{}", uuid::Uuid::new_v4());
        let base = format!("/tmp/{name}");
        let plain = folder_identity_key(Path::new(&base));
        assert_eq!(
            folder_identity_key(Path::new(&format!("{base}/./sub/.."))),
            plain,
            "dot segments resolve to the same folder identity"
        );
        assert_eq!(
            folder_identity_key(Path::new(&format!("/tmp//{name}///"))),
            plain,
            "repeated and trailing separators collapse to the same folder identity"
        );
        assert_eq!(
            normalize_pack_folder(Path::new(&format!("{base}/./sub/.."))),
            PathBuf::from(&base)
        );
    }

    #[cfg(unix)]
    #[test]
    fn folder_identity_key_resolves_a_symlink_alias_to_the_same_folder() {
        let base = PackDir::new();
        let alias = base.dir.join("pack-alias");
        std::os::unix::fs::symlink(&base.dir, &alias).unwrap();
        assert_eq!(
            folder_identity_key(&alias),
            folder_identity_key(&base.dir),
            "a symlink alias shares the canonical folder identity"
        );
    }

    #[test]
    fn folder_identity_key_folds_case_only_on_macos_and_windows() {
        let name = format!("gsd65-case-pack-{}", uuid::Uuid::new_v4());
        let lower = folder_identity_key(Path::new(&format!("/tmp/{name}")));
        let upper = folder_identity_key(Path::new(&format!("/tmp/{}", name.to_uppercase())));
        if cfg!(any(target_os = "macos", target_os = "windows")) {
            assert_eq!(
                lower, upper,
                "case variants share one identity on macOS/Windows"
            );
        } else {
            assert_ne!(
                lower, upper,
                "case variants stay distinct on case-sensitive platforms"
            );
        }
    }

    #[test]
    fn repick_with_dot_segment_existing_folder_path_skips_conversion() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let first = convert_pack(&pack.json_str(), None).expect("first conversion should succeed");
        let moved_json = pack.dir.join("original_quixel_files").join("xflqebws.json");
        assert!(moved_json.is_file(), "the JSON should have moved with the originals");
        let mut dotted = first.decal_set.clone();
        dotted.folder_path = format!("{}/./sub/..", first.decal_set.folder_path);
        let second = convert_pack(&moved_json.to_string_lossy(), Some(&dotted))
            .expect("a dot-segment spelling of the stored folder should still skip");
        assert!(
            !second.converted,
            "the D-04 compare uses the normalized folder identity"
        );
        assert_eq!(second.decal_set.folder_path, dotted.folder_path);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn conversion_from_a_dot_segment_json_path_stores_the_normalized_folder_path() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let pack_name = pack.dir.file_name().unwrap().to_string_lossy().into_owned();
        let dotted_json = format!(
            "{}/../{pack_name}/xflqebws.json",
            pack.dir.to_string_lossy()
        );
        let outcome = convert_pack(&dotted_json, None)
            .expect("conversion through a dot-segment json path should succeed");
        assert!(outcome.converted);
        assert_eq!(
            outcome.decal_set.folder_path,
            fs::canonicalize(&pack.dir)
                .unwrap()
                .to_string_lossy()
                .into_owned()
        );
    }

    fn set_outputs(set: &MceDecalSet) -> Vec<String> {
        vec![
            set.maps.diffuse.path.clone(),
            set.maps.specular.path.clone(),
            set.maps.gloss.path.clone(),
            set.maps.ao.path.clone(),
            set.maps.normal.path.clone(),
            set.maps.height.path.clone(),
            set.thumbnail_path.clone(),
        ]
    }

    #[test]
    fn undo_conversion_restores_the_quixel_originals_and_deletes_the_seven_webps() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        // An unconverted sibling the converter never moves (Cavity/Roughness pattern).
        fs::write(pack.dir.join("xflqebws_4K_Cavity.jpg"), b"cavity").unwrap();
        let originals_before = tree_snapshot(&pack.dir);

        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let outputs = set_outputs(&outcome.decal_set);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
        assert!(pack.dir.join("original_quixel_files").is_dir());

        undo_conversion(&outcome.decal_set.folder_path, &outputs).expect("undo should succeed");

        assert!(
            webp_entries(&pack.dir).is_empty(),
            "the seven webp outputs must be deleted"
        );
        assert!(
            !pack.dir.join("original_quixel_files").exists(),
            "original_quixel_files must be removed"
        );
        assert!(pack.json().is_file(), "the JSON must be back at the root");
        assert_eq!(
            tree_snapshot(&pack.dir),
            originals_before,
            "the pack tree must match its pre-conversion state"
        );

        let again = convert_pack(&pack.json_str(), None).expect("the pack must re-convert");
        assert!(again.converted);
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn undo_conversion_refuses_outputs_outside_the_pack_folder_without_mutating() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let mut tampered = set_outputs(&outcome.decal_set);
        tampered.push(
            pack.dir
                .parent()
                .unwrap()
                .join("elsewhere.webp")
                .to_string_lossy()
                .into_owned(),
        );
        let before = tree_snapshot(&pack.dir);

        let err = undo_conversion(&outcome.decal_set.folder_path, &tampered).unwrap_err();

        assert!(err.contains("outside pack folder"), "error: {err}");
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "a rejected undo must not mutate the pack"
        );
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn undo_conversion_refuses_non_webp_outputs() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let before = tree_snapshot(&pack.dir);
        let non_webp = pack
            .dir
            .join("xflqebws_4K_Diffuse.png")
            .to_string_lossy()
            .into_owned();

        let err = undo_conversion(&outcome.decal_set.folder_path, &[non_webp]).unwrap_err();

        assert!(err.contains("non-webp output"), "error: {err}");
        assert_eq!(tree_snapshot(&pack.dir), before);
    }

    #[test]
    fn undo_conversion_fails_closed_on_a_restore_collision_without_mutating() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let outputs = set_outputs(&outcome.decal_set);
        fs::write(pack.dir.join("xflqebws_4K_Basecolor.png"), b"new root file").unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = undo_conversion(&outcome.decal_set.folder_path, &outputs).unwrap_err();

        assert!(err.contains("already exists"), "error: {err}");
        assert_eq!(
            tree_snapshot(&pack.dir),
            before,
            "a blocked restore must not delete anything"
        );
        assert_eq!(webp_entries(&pack.dir), seven_webp_entries());
    }

    #[test]
    fn undo_conversion_rejects_unexpected_entries_in_original_quixel_files() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let outputs = set_outputs(&outcome.decal_set);
        fs::create_dir_all(pack.dir.join("original_quixel_files").join("nested")).unwrap();
        let before = tree_snapshot(&pack.dir);

        let err = undo_conversion(&outcome.decal_set.folder_path, &outputs).unwrap_err();

        assert!(err.contains("unexpected entry"), "error: {err}");
        assert_eq!(tree_snapshot(&pack.dir), before);
    }

    #[test]
    fn undo_conversion_is_idempotent_and_handles_missing_outputs_and_folders() {
        let pack = PackDir::new();
        save_standard_maps(&pack.dir);
        write_pack_json(
            &pack.json(),
            standard_rows(&pack.dir, false),
            Some("Bunker Concrete Damage"),
        );
        let outcome = convert_pack(&pack.json_str(), None).expect("conversion should succeed");
        let outputs = set_outputs(&outcome.decal_set);
        for name in seven_webp_entries() {
            fs::remove_file(pack.dir.join(&name)).unwrap();
        }

        undo_conversion(&outcome.decal_set.folder_path, &outputs)
            .expect("originals restore even when the outputs are already gone");
        assert!(!pack.dir.join("original_quixel_files").exists());
        assert!(pack.json().is_file());

        undo_conversion(&outcome.decal_set.folder_path, &outputs).expect("second undo is a no-op");
        let missing = pack.dir.join("gone").to_string_lossy().into_owned();
        undo_conversion(&missing, &outputs).expect("a missing pack folder is a no-op");
    }
}
