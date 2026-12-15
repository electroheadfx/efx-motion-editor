use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use serde::Serialize;
use tauri::Emitter;

use crate::models::project::MceDecalSet;
use crate::services::decal_conversion::{self, DecalConversionOutcome};

fn cancel_flags() -> &'static Mutex<HashMap<String, Arc<AtomicBool>>> {
    static CANCEL_FLAGS: OnceLock<Mutex<HashMap<String, Arc<AtomicBool>>>> = OnceLock::new();
    CANCEL_FLAGS.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Progress payload of the `decal-conversion-progress` event (Phase 65 D-02).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DecalConversionProgress {
    pub json_path: String,
    pub percent: u32,
}

/// Convert a Quixel Megascans pack JSON into its lossless WebP decal set
/// (Phase 65 D-01 / D-13). `async` runs the decode/encode/write work on a
/// thread pool instead of the main thread.
#[tauri::command(async)]
pub fn convert_decal_pack(
    app: tauri::AppHandle,
    json_path: String,
    existing: Option<MceDecalSet>,
) -> Result<DecalConversionOutcome, String> {
    let flag = Arc::new(AtomicBool::new(false));
    {
        let mut registry = cancel_flags()
            .lock()
            .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
        registry.insert(json_path.clone(), Arc::clone(&flag));
    }

    let mut progress = |percent: u32| {
        let _ = app.emit(
            "decal-conversion-progress",
            DecalConversionProgress {
                json_path: json_path.clone(),
                percent,
            },
        );
    };

    let result = decal_conversion::convert_pack_with_cancel(
        &json_path,
        existing.as_ref(),
        Some(flag.as_ref()),
        Some(&mut progress),
    );

    if let Ok(mut registry) = cancel_flags().lock() {
        registry.remove(&json_path);
    }

    result
}

/// Request cancellation of an in-flight conversion for this JSON path; a
/// no-op when nothing is registered (Phase 65 D-02 / D-05).
#[tauri::command(async)]
pub fn cancel_decal_conversion(json_path: String) -> Result<(), String> {
    if let Ok(registry) = cancel_flags().lock() {
        if let Some(flag) = registry.get(&json_path) {
            flag.store(true, Ordering::SeqCst);
        }
    }
    Ok(())
}
