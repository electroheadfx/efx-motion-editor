//! Phase 65: Quixel Megascans decal pack conversion (D-01, D-03..D-11, D-14).
//!
//! Parses a Megascans pack JSON, validates its map rows fail-closed, decodes
//! the basecolor and opacity maps, and writes a lossless WebP Diffuse (RGB
//! from basecolor, A = opacity luma byte, straight alpha, source resolution)
//! plus its `_Diffuse_thumb.webp` thumbnail into the pack folder. The returned
//! `MceDecalSet` carries absolute paths and each JSON row's `colorSpace`
//! verbatim (recorded, never baked — D-08).

use crate::models::project::{MceDecalMapEntry, MceDecalMaps, MceDecalSet};
use image::imageops::FilterType;
use image::ImageReader;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};

/// Payload-size floor below which libwebp took its trivial single-colour
/// shortcut (Apple ImageIO rejects it — see frame_codec.rs).
pub const TRIVIAL_SINGLE_COLOUR_PAYLOAD_FLOOR: usize = 64;

/// Longest side of the `_Diffuse_thumb.webp` thumbnail.
pub const THUMBNAIL_MAX_SIDE: u32 = 256;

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
}

struct ValidatedRow {
    uri: String,
    color_space: String,
    resolution: Option<String>,
    content_length: Option<u64>,
}

struct ValidatedPack {
    id: String,
    name: String,
    basecolor: ValidatedRow,
    specular: ValidatedRow,
    gloss: ValidatedRow,
    opacity: ValidatedRow,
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

    let mut basecolor: Option<ValidatedRow> = None;
    let mut specular: Option<ValidatedRow> = None;
    let mut gloss: Option<ValidatedRow> = None;
    let mut opacity: Option<ValidatedRow> = None;
    let mut ao: Option<ValidatedRow> = None;
    let mut normal: Option<ValidatedRow> = None;
    let mut bump: Option<ValidatedRow> = None;
    let mut displacement: Option<ValidatedRow> = None;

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

        let row = ValidatedRow {
            uri,
            color_space,
            resolution: resolution_label(&raw.resolution),
            content_length: raw.content_length,
        };

        let slot: Option<&mut Option<ValidatedRow>> = match map_type.as_str() {
            "basecolor" => Some(&mut basecolor),
            "specular" => Some(&mut specular),
            "gloss" => Some(&mut gloss),
            "opacity" => Some(&mut opacity),
            "ao" => Some(&mut ao),
            "normal" => Some(&mut normal),
            "bump" => Some(&mut bump),
            "displacement" => Some(&mut displacement),
            _ => None,
        };
        if let Some(slot) = slot {
            if slot.is_some() {
                return Err(format!("decal pack: duplicate map role {map_type}"));
            }
            *slot = Some(row);
        }
    }

    let basecolor = require_role("basecolor", basecolor)?;
    let specular = require_role("specular", specular)?;
    let gloss = require_role("gloss", gloss)?;
    let opacity = require_role("opacity", opacity)?;
    let ao = require_role("ao", ao)?;
    let normal = require_role("normal", normal)?;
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

fn output_prefix(pack: &ValidatedPack) -> String {
    let basename = uri_basename(&pack.basecolor.uri);
    let stem = Path::new(basename)
        .file_stem()
        .and_then(|stem| stem.to_str())
        .unwrap_or("");
    let stripped = strip_basecolor_suffix(stem);
    if !stripped.trim().is_empty() {
        return stripped.to_string();
    }
    match pack.basecolor.resolution.as_deref() {
        Some(resolution) => format!("{}_{}", pack.id, resolution),
        None => pack.id.clone(),
    }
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

    Err(format!(
        "decal pack: missing map {role} at {} (also tried {})",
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

fn encode_lossless_webp(rgba: &[u8], width: u32, height: u32) -> Result<Vec<u8>, String> {
    let mut config =
        webp::WebPConfig::new().map_err(|_| "failed to init WebP config".to_string())?;
    config.lossless = 1;
    // `exact`: keep RGB bytes verbatim even where alpha is 0 (D-06/D-09).
    config.exact = 1;
    config.alpha_compression = 0;
    config.quality = 100.0;
    config.method = 6;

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

/// project_io.rs atomic write idiom: uuid-suffixed temp sibling, sync_all,
/// rename, sync the parent directory; a failed write removes its temp file.
fn write_atomically(dest: &Path, bytes: &[u8]) -> Result<(), String> {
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
        fs::rename(&temp_path, dest).map_err(|e| {
            format!(
                "decal pack: failed to rename {} to {}: {e}",
                temp_path.display(),
                dest.display()
            )
        })?;
        Ok(())
    })();

    if let Err(error) = write_result {
        let _ = fs::remove_file(&temp_path);
        return Err(error);
    }

    fs::File::open(parent)
        .and_then(|directory| directory.sync_all())
        .map_err(|e| format!("decal pack: failed to sync folder {}: {e}", parent.display()))?;
    Ok(())
}

pub fn convert_pack(
    json_path: &str,
    existing: Option<&MceDecalSet>,
) -> Result<DecalConversionOutcome, String> {
    let json_file = Path::new(json_path);
    if !json_file.is_file() {
        return Err(format!("decal pack: JSON file not found: {json_path}"));
    }
    let json_parent = json_parent_dir(json_file)?;
    let pack_folder = resolve_pack_folder(&json_parent)?;

    // D-04 shape: a re-pick whose existing record matches this pack folder
    // and whose Diffuse + thumbnail both exist skips without writing.
    if let Some(existing_set) = existing {
        if Path::new(&existing_set.folder_path) == pack_folder
            && Path::new(&existing_set.maps.diffuse.path).is_file()
            && Path::new(&existing_set.thumbnail_path).is_file()
        {
            return Ok(DecalConversionOutcome {
                converted: false,
                decal_set: existing_set.clone(),
            });
        }
    }

    let pack = parse_pack(json_file)?;

    // Resolve every required role (and any present height source) before any
    // write so an incomplete pack fails closed with zero new files (D-03).
    let basecolor_path = resolve_map_path("basecolor", &pack.basecolor, &json_parent)?;
    let opacity_path = resolve_map_path("opacity", &pack.opacity, &json_parent)?;
    resolve_map_path("specular", &pack.specular, &json_parent)?;
    resolve_map_path("gloss", &pack.gloss, &json_parent)?;
    resolve_map_path("ao", &pack.ao, &json_parent)?;
    resolve_map_path("normal", &pack.normal, &json_parent)?;
    if let Some(row) = &pack.bump {
        resolve_map_path("bump", row, &json_parent)?;
    }
    if let Some(row) = &pack.displacement {
        resolve_map_path("displacement", row, &json_parent)?;
    }

    let prefix = output_prefix(&pack);

    let basecolor_image = decode_map(&basecolor_path, "basecolor")?.to_rgba8();
    let opacity_image = decode_map(&opacity_path, "opacity")?.to_luma8();
    let (width, height) = basecolor_image.dimensions();
    if opacity_image.dimensions() != (width, height) {
        return Err(format!(
            "decal pack: opacity dimensions {}x{} do not match basecolor {}x{}",
            opacity_image.width(),
            opacity_image.height(),
            width,
            height
        ));
    }

    // Diffuse RGBA: basecolor RGB verbatim + opacity luma byte as straight
    // alpha, at the source resolution (D-06, D-09).
    let mut diffuse = Vec::with_capacity((width as usize) * (height as usize) * 4);
    for (rgb, luma) in basecolor_image.pixels().zip(opacity_image.pixels()) {
        diffuse.extend_from_slice(&[rgb[0], rgb[1], rgb[2], luma[0]]);
    }

    let diffuse_bytes = encode_lossless_webp(&diffuse, width, height)?;
    let (thumb_rgba, thumb_width, thumb_height) = build_thumbnail(diffuse, width, height)?;
    let thumb_bytes = encode_lossless_webp(&thumb_rgba, thumb_width, thumb_height)?;

    let diffuse_path = pack_folder.join(format!("{prefix}_Diffuse.webp"));
    let thumb_path = pack_folder.join(format!("{prefix}_Diffuse_thumb.webp"));
    write_atomically(&diffuse_path, &diffuse_bytes)?;
    if let Err(error) = write_atomically(&thumb_path, &thumb_bytes) {
        // No partial output: the Diffuse was already renamed into place.
        let _ = fs::remove_file(&diffuse_path);
        return Err(error);
    }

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
    let map_path = |file_name: &str| {
        pack_folder
            .join(format!("{prefix}_{file_name}"))
            .to_string_lossy()
            .into_owned()
    };
    let decal_set = MceDecalSet {
        id,
        name,
        folder_path: pack_folder.to_string_lossy().into_owned(),
        maps: MceDecalMaps {
            diffuse: MceDecalMapEntry {
                path: map_path("Diffuse.webp"),
                color_space: basecolor.color_space,
            },
            specular: MceDecalMapEntry {
                path: map_path("Specular.webp"),
                color_space: specular.color_space,
            },
            gloss: MceDecalMapEntry {
                path: map_path("Gloss.webp"),
                color_space: gloss.color_space,
            },
            ao: MceDecalMapEntry {
                path: map_path("AO.webp"),
                color_space: ao.color_space,
            },
            normal: MceDecalMapEntry {
                path: map_path("Normal.webp"),
                color_space: normal.color_space,
            },
            height: MceDecalMapEntry {
                path: map_path("Height.webp"),
                color_space: height_color_space,
            },
        },
        thumbnail_path: thumb_path.to_string_lossy().into_owned(),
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
    use image::{GrayImage, Luma, Rgb, RgbImage};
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
            let img = RgbImage::from_fn(W, H, |x, y| {
                Rgb([
                    ((x + seed as u32) % 256) as u8,
                    ((y + seed as u32) % 256) as u8,
                    seed,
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
        assert_eq!(set.folder_path, pack.dir.to_string_lossy().into_owned());
        assert_eq!(set.width, W);
        assert_eq!(set.height, H);

        let diffuse_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let thumb_path = pack.dir.join("xflqebws_4K_Diffuse_thumb.webp");
        assert_eq!(
            webp_entries(&pack.dir),
            vec![
                "xflqebws_4K_Diffuse.webp".to_string(),
                "xflqebws_4K_Diffuse_thumb.webp".to_string(),
            ]
        );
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
        for y in 0..H {
            for x in 0..W {
                let i = ((y * W + x) * 4) as usize;
                assert_eq!(
                    [rgba[i], rgba[i + 1], rgba[i + 2]],
                    base_pixel(x, y),
                    "RGB verbatim at ({x},{y})"
                );
                assert_eq!(rgba[i + 3], opacity_pixel(x, y), "A = opacity luma at ({x},{y})");
            }
        }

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
        assert_eq!(
            webp_entries(&pack.dir),
            vec![
                "xflqebws_4K_Diffuse.webp".to_string(),
                "xflqebws_4K_Diffuse_thumb.webp".to_string(),
            ]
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
        let diffuse_path = pack.dir.join("xflqebws_4K_Diffuse.webp");
        let thumb_path = pack.dir.join("xflqebws_4K_Diffuse_thumb.webp");
        let first_diffuse = fs::read(&diffuse_path).unwrap();
        let first_thumb = fs::read(&thumb_path).unwrap();

        // Mutate the source so a real re-conversion would change the Diffuse bytes.
        let other = RgbImage::from_pixel(W, H, Rgb([1, 2, 3]));
        other.save(pack.dir.join("xflqebws_4K_Basecolor.png")).unwrap();

        let second = convert_pack(&pack.json_str(), Some(&first.decal_set))
            .expect("re-pick should skip instead of failing");
        assert!(!second.converted);
        assert_eq!(second.decal_set.id, first.decal_set.id);
        assert_eq!(second.decal_set.folder_path, first.decal_set.folder_path);
        assert_eq!(second.decal_set.thumbnail_path, first.decal_set.thumbnail_path);
        assert_eq!(fs::read(&diffuse_path).unwrap(), first_diffuse);
        assert_eq!(fs::read(&thumb_path).unwrap(), first_thumb);
        assert_eq!(webp_entries(&pack.dir).len(), 2);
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
        assert_eq!(outcome.decal_set.folder_path, pack.dir.to_string_lossy().into_owned());
        assert_eq!(
            webp_entries(&pack.dir),
            vec![
                "xflqebws_4K_Diffuse.webp".to_string(),
                "xflqebws_4K_Diffuse_thumb.webp".to_string(),
            ]
        );
        assert!(webp_entries(&moved).is_empty());
    }
}
