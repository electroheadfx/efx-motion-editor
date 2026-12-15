use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use serde::Serialize;
use tauri::Emitter;

use crate::models::project::MceDecalSet;
use crate::services::decal_conversion::{self, DecalConversionOutcome};

/// Phase 65 (CR-02, CR-06, CR-07): cancel registry holding active per-path
/// flags, the pending cancel set scoped to paths registered in a live batch,
/// the registered batch paths and per-folder ownership for active runs.
#[derive(Default)]
struct DecalCancelRegistry {
    active: HashMap<String, Arc<AtomicBool>>,
    pending: HashSet<String>,
    batch_paths: HashSet<String>,
    active_folders: HashMap<String, String>,
}

fn cancel_registry() -> &'static Mutex<DecalCancelRegistry> {
    static CANCEL_REGISTRY: OnceLock<Mutex<DecalCancelRegistry>> = OnceLock::new();
    CANCEL_REGISTRY.get_or_init(|| Mutex::new(DecalCancelRegistry::default()))
}

fn register_batch(registry: &mut DecalCancelRegistry, paths: &[String]) {
    for path in paths {
        registry.batch_paths.insert(path.clone());
    }
}

fn begin_conversion(
    registry: &mut DecalCancelRegistry,
    json_path: &str,
    folder_key: &str,
) -> Result<Option<Arc<AtomicBool>>, String> {
    if registry.pending.remove(json_path) {
        registry.batch_paths.remove(json_path);
        return Ok(None);
    }
    if registry.active.contains_key(json_path) {
        return Err(format!(
            "decal pack: conversion already running for {json_path}"
        ));
    }
    if registry.active_folders.contains_key(folder_key) {
        return Err(format!(
            "decal pack: conversion already running in {folder_key}"
        ));
    }
    registry.batch_paths.remove(json_path);
    let flag = Arc::new(AtomicBool::new(false));
    registry
        .active
        .insert(json_path.to_string(), Arc::clone(&flag));
    registry
        .active_folders
        .insert(folder_key.to_string(), json_path.to_string());
    Ok(Some(flag))
}

fn finish_conversion(registry: &mut DecalCancelRegistry, json_path: &str, flag: &Arc<AtomicBool>) {
    let owns_active = registry
        .active
        .get(json_path)
        .is_some_and(|active| Arc::ptr_eq(active, flag));
    if owns_active {
        registry.active.remove(json_path);
        registry.active_folders.retain(|_, path| path != json_path);
    }
}

fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str) {
    if let Some(flag) = registry.active.get(json_path) {
        flag.store(true, Ordering::SeqCst);
    } else if registry.batch_paths.contains(json_path) {
        registry.pending.insert(json_path.to_string());
    }
    // A late cancel for an unregistered path or a batch that already ended is
    // dropped instead of being remembered for the next import (CR-06).
}

fn clear_pending_cancels(registry: &mut DecalCancelRegistry, paths: &[String]) {
    for path in paths {
        registry.pending.remove(path);
        registry.batch_paths.remove(path);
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
    let folder_key = decal_conversion::pack_folder_key(&json_path)?;
    let flag = {
        let mut registry = cancel_registry()
            .lock()
            .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
        match begin_conversion(&mut registry, &json_path, &folder_key) {
            Ok(Some(flag)) => flag,
            Ok(None) => return Err(decal_conversion::CANCELLED_ERROR.to_string()),
            Err(error) => return Err(error),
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
        finish_conversion(&mut registry, &json_path, &flag);
    }

    result
}

/// Register the paths of a batch about to be converted so pending cancels are
/// scoped to live batches (Phase 65 CR-06).
#[tauri::command(async)]
pub fn register_decal_conversion_batch(paths: Vec<String>) -> Result<(), String> {
    let mut registry = cancel_registry()
        .lock()
        .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
    register_batch(&mut registry, &paths);
    Ok(())
}

/// Request cancellation of an in-flight conversion for this JSON path, or
/// record a pending cancel when the path is registered in the current batch
/// and has not started yet (Phase 65 D-02 / D-05, CR-02, CR-06).
#[tauri::command(async)]
pub fn cancel_decal_conversion(json_path: String) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        request_cancel(&mut registry, &json_path);
    }
    Ok(())
}

/// Clear pending cancels and batch registration recorded for paths of a
/// finished batch without touching active cancel flags or folder ownership
/// (Phase 65 D-02 / CR-02, CR-06).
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
    fn begin_registers_a_false_active_flag_and_finish_with_that_flag_removes_it() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a")
            .expect("a fresh path registers an active flag")
            .expect("no pending cancel is recorded");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/a.json"));
        assert_eq!(
            registry.active_folders.get("/tmp/pack-a").map(String::as_str),
            Some("/tmp/a.json")
        );
        assert!(!registry.pending.contains("/tmp/a.json"));
        finish_conversion(&mut registry, "/tmp/a.json", &flag);
        assert!(!registry.active.contains_key("/tmp/a.json"));
        assert!(!registry.active_folders.contains_key("/tmp/pack-a"));
    }

    #[test]
    fn request_cancel_sets_an_active_flag_true_and_does_not_add_to_pending() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a")
            .unwrap()
            .unwrap();
        request_cancel(&mut registry, "/tmp/a.json");
        assert!(flag.load(Ordering::SeqCst));
        assert!(!registry.pending.contains("/tmp/a.json"));
    }

    #[test]
    fn request_cancel_for_an_unregistered_path_records_no_pending() {
        let mut registry = DecalCancelRegistry::default();
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(registry.pending.is_empty());
        assert!(registry.active.is_empty());
    }

    #[test]
    fn late_cancel_after_clear_cannot_recreate_a_pending_cancel() {
        let mut registry = DecalCancelRegistry::default();
        register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(registry.pending.contains("/tmp/queued.json"));
        clear_pending_cancels(&mut registry, &["/tmp/queued.json".to_string()]);
        assert!(!registry.pending.contains("/tmp/queued.json"));
        assert!(!registry.batch_paths.contains("/tmp/queued.json"));
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(
            !registry.pending.contains("/tmp/queued.json"),
            "a late cancel after the batch ended must be dropped"
        );
    }

    #[test]
    fn begin_conversion_consumes_a_batch_registered_pending_cancel_once() {
        let mut registry = DecalCancelRegistry::default();
        register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json");
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q")
                .expect("a pending cancel is consumed as Ok(None)")
                .is_none(),
            "a pending cancel must be consumed once by begin_conversion"
        );
        assert!(!registry.pending.contains("/tmp/queued.json"));
        assert!(!registry.batch_paths.contains("/tmp/queued.json"));
        assert!(registry.active.is_empty());
        let flag = begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q")
            .expect("a second begin_conversion registers a fresh active flag")
            .expect("no pending cancel remains");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/queued.json"));
    }

    #[test]
    fn begin_conversion_refuses_an_already_active_path_with_a_named_error() {
        let mut registry = DecalCancelRegistry::default();
        let _flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a")
            .unwrap()
            .unwrap();
        let error = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a")
            .expect_err("an overlapping conversion of the same path is refused");
        assert_eq!(error, "decal pack: conversion already running for /tmp/a.json");
    }

    #[test]
    fn begin_conversion_refuses_a_second_path_in_an_active_folder_until_the_first_finishes() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(
            &mut registry,
            "/tmp/pack-a/original_quixel_files/a.json",
            "/tmp/pack-a",
        )
        .unwrap()
        .unwrap();
        let error = begin_conversion(&mut registry, "/tmp/pack-a/b.json", "/tmp/pack-a")
            .expect_err("an overlapping conversion of the same pack folder is refused");
        assert_eq!(error, "decal pack: conversion already running in /tmp/pack-a");
        assert!(!registry.active.contains_key("/tmp/pack-a/b.json"));
        finish_conversion(&mut registry, "/tmp/pack-a/original_quixel_files/a.json", &flag);
        let second = begin_conversion(&mut registry, "/tmp/pack-a/b.json", "/tmp/pack-a")
            .expect("the folder is free once the first run finishes")
            .expect("no pending cancel is recorded");
        assert!(!second.load(Ordering::SeqCst));
    }

    #[test]
    fn finish_conversion_only_removes_the_owning_flag_and_its_folder_entry() {
        let mut registry = DecalCancelRegistry::default();
        let owner = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a")
            .unwrap()
            .unwrap();
        let other = Arc::new(AtomicBool::new(false));
        finish_conversion(&mut registry, "/tmp/a.json", &other);
        assert!(
            registry.active.contains_key("/tmp/a.json"),
            "a non-owning flag must not remove the active entry"
        );
        assert_eq!(
            registry.active_folders.get("/tmp/pack-a").map(String::as_str),
            Some("/tmp/a.json")
        );
        finish_conversion(&mut registry, "/tmp/a.json", &owner);
        assert!(!registry.active.contains_key("/tmp/a.json"));
        assert!(!registry.active_folders.contains_key("/tmp/pack-a"));
    }

    #[test]
    fn clear_pending_cancels_removes_only_named_paths_and_never_touches_active_flags_or_folders() {
        let mut registry = DecalCancelRegistry::default();
        let active_flag = begin_conversion(&mut registry, "/tmp/active.json", "/tmp/pack-active")
            .unwrap()
            .unwrap();
        register_batch(
            &mut registry,
            &[
                "/tmp/pending-a.json".to_string(),
                "/tmp/pending-b.json".to_string(),
            ],
        );
        request_cancel(&mut registry, "/tmp/pending-a.json");
        request_cancel(&mut registry, "/tmp/pending-b.json");
        clear_pending_cancels(&mut registry, &["/tmp/pending-a.json".to_string()]);
        assert!(!registry.pending.contains("/tmp/pending-a.json"));
        assert!(!registry.batch_paths.contains("/tmp/pending-a.json"));
        assert!(registry.pending.contains("/tmp/pending-b.json"));
        assert!(registry.batch_paths.contains("/tmp/pending-b.json"));
        assert!(registry.active.contains_key("/tmp/active.json"));
        assert_eq!(
            registry.active_folders.get("/tmp/pack-active").map(String::as_str),
            Some("/tmp/active.json")
        );
        assert!(!active_flag.load(Ordering::SeqCst));
    }

    #[test]
    fn clear_pending_cancels_leaves_another_registered_path_able_to_take_a_pending_cancel() {
        let mut registry = DecalCancelRegistry::default();
        register_batch(
            &mut registry,
            &[
                "/tmp/pending-a.json".to_string(),
                "/tmp/pending-b.json".to_string(),
            ],
        );
        clear_pending_cancels(&mut registry, &["/tmp/pending-a.json".to_string()]);
        request_cancel(&mut registry, "/tmp/pending-b.json");
        assert!(registry.pending.contains("/tmp/pending-b.json"));
        assert!(!registry.pending.contains("/tmp/pending-a.json"));
    }

    #[test]
    fn cancelled_error_constant_equals_the_shared_literal() {
        assert_eq!(decal_conversion::CANCELLED_ERROR, "decal conversion cancelled");
    }
}
