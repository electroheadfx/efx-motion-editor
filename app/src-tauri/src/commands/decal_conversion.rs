use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use serde::Serialize;
use tauri::Emitter;

use crate::models::project::MceDecalSet;
use crate::services::decal_conversion::{self, DecalConversionOutcome};

/// Phase 65 (CR-02): cancel registry holding active per-path flags and the
/// pending cancel set for paths that have not started converting yet.
#[derive(Default)]
struct DecalCancelRegistry {
    active: HashMap<String, Arc<AtomicBool>>,
    pending: HashSet<String>,
}

fn cancel_registry() -> &'static Mutex<DecalCancelRegistry> {
    static CANCEL_REGISTRY: OnceLock<Mutex<DecalCancelRegistry>> = OnceLock::new();
    CANCEL_REGISTRY.get_or_init(|| Mutex::new(DecalCancelRegistry::default()))
}

fn begin_conversion(
    registry: &mut DecalCancelRegistry,
    json_path: &str,
) -> Option<Arc<AtomicBool>> {
    if registry.pending.remove(json_path) {
        return None;
    }
    let flag = Arc::new(AtomicBool::new(false));
    registry.active.insert(json_path.to_string(), Arc::clone(&flag));
    Some(flag)
}

fn finish_conversion(registry: &mut DecalCancelRegistry, json_path: &str) {
    registry.active.remove(json_path);
}

fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str) {
    if let Some(flag) = registry.active.get(json_path) {
        flag.store(true, Ordering::SeqCst);
    } else {
        registry.pending.insert(json_path.to_string());
    }
}

fn clear_pending_cancels(registry: &mut DecalCancelRegistry, paths: &[String]) {
    for path in paths {
        registry.pending.remove(path);
    }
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
    let flag = {
        let mut registry = cancel_registry()
            .lock()
            .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
        match begin_conversion(&mut registry, &json_path) {
            Some(flag) => flag,
            None => return Err(decal_conversion::CANCELLED_ERROR.to_string()),
        }
    };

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

    if let Ok(mut registry) = cancel_registry().lock() {
        finish_conversion(&mut registry, &json_path);
    }

    result
}

/// Request cancellation of an in-flight conversion for this JSON path, or
/// record a pending cancel when the path has not started yet (Phase 65
/// D-02 / D-05, CR-02).
#[tauri::command(async)]
pub fn cancel_decal_conversion(json_path: String) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        request_cancel(&mut registry, &json_path);
    }
    Ok(())
}

/// Clear pending cancels recorded for paths of a finished batch without
/// touching active cancel flags (Phase 65 D-02 / CR-02).
#[tauri::command(async)]
pub fn clear_decal_conversion_cancels(paths: Vec<String>) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        clear_pending_cancels(&mut registry, &paths);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn begin_registers_a_false_active_flag_and_finish_removes_it() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json")
            .expect("a fresh path registers an active flag");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/a.json"));
        assert!(!registry.pending.contains("/tmp/a.json"));
        finish_conversion(&mut registry, "/tmp/a.json");
        assert!(!registry.active.contains_key("/tmp/a.json"));
    }

    #[test]
    fn request_cancel_sets_an_active_flag_true_and_does_not_add_to_pending() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json").unwrap();
        request_cancel(&mut registry, "/tmp/a.json");
        assert!(flag.load(Ordering::SeqCst));
        assert!(!registry.pending.contains("/tmp/a.json"));
    }

    #[test]
    fn request_cancel_records_a_pending_cancel_for_an_unregistered_path() {
        let mut registry = DecalCancelRegistry::default();
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(registry.pending.contains("/tmp/queued.json"));
        assert!(registry.active.is_empty());
    }

    #[test]
    fn begin_conversion_consumes_a_pending_cancel_once() {
        let mut registry = DecalCancelRegistry::default();
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json").is_none(),
            "a pending cancel must be consumed once by begin_conversion"
        );
        assert!(!registry.pending.contains("/tmp/queued.json"));
        assert!(registry.active.is_empty());
        let flag = begin_conversion(&mut registry, "/tmp/queued.json")
            .expect("a second begin_conversion registers a fresh active flag");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/queued.json"));
    }

    #[test]
    fn clear_pending_cancels_removes_only_named_paths_and_never_clears_active_flags() {
        let mut registry = DecalCancelRegistry::default();
        let active_flag = begin_conversion(&mut registry, "/tmp/active.json").unwrap();
        request_cancel(&mut registry, "/tmp/pending-a.json");
        request_cancel(&mut registry, "/tmp/pending-b.json");
        clear_pending_cancels(&mut registry, &["/tmp/pending-a.json".to_string()]);
        assert!(!registry.pending.contains("/tmp/pending-a.json"));
        assert!(registry.pending.contains("/tmp/pending-b.json"));
        assert!(registry.active.contains_key("/tmp/active.json"));
        assert!(!active_flag.load(Ordering::SeqCst));
    }

    #[test]
    fn cancelled_error_constant_equals_the_shared_literal() {
        assert_eq!(decal_conversion::CANCELLED_ERROR, "decal conversion cancelled");
    }
}
