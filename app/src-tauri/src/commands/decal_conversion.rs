use crate::models::project::MceDecalSet;
use crate::services::decal_conversion::{self, DecalConversionOutcome};

/// Convert a Quixel Megascans pack JSON into its lossless WebP decal set
/// (Phase 65 D-01 / D-13). `async` runs the decode/encode/write work on a
/// thread pool instead of the main thread.
#[tauri::command(async)]
pub fn convert_decal_pack(
    json_path: String,
    existing: Option<MceDecalSet>,
) -> Result<DecalConversionOutcome, String> {
    decal_conversion::convert_pack(&json_path, existing.as_ref())
}
