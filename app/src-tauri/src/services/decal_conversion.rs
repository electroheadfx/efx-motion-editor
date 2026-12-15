//! Phase 65: Quixel Megascans decal pack conversion (D-01, D-03..D-11, D-14).
//!
//! Parses a Megascans pack JSON, validates its map rows fail-closed, decodes
//! the basecolor and opacity maps, and writes a lossless WebP Diffuse (RGB
//! from basecolor, A = opacity luma byte, straight alpha, source resolution)
//! plus its `_Diffuse_thumb.webp` thumbnail into the pack folder. The returned
//! `MceDecalSet` carries absolute paths and each JSON row's `colorSpace`
//! verbatim (recorded, never baked — D-08).

use crate::models::project::MceDecalSet;
use serde::Serialize;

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

pub fn convert_pack(
    _json_path: &str,
    _existing: Option<&MceDecalSet>,
) -> Result<DecalConversionOutcome, String> {
    Err("decal pack: not implemented".to_string())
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
