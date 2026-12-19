use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use serde::Serialize;
use tauri::Emitter;

use crate::models::project::MceDecalSet;
use crate::services::decal_conversion::{self, DecalConversionOutcome};

/// Phase 65 (CR-02, CR-06, CR-07, CR-08): cancel registry holding active
/// per-path (flag, owning batch id) entries, pending cancels keyed per path
/// with every owning batch id (WR-18), registered batch paths keyed by unique
/// batch id and per-folder ownership for active runs.
#[derive(Default)]
struct DecalCancelRegistry {
    active: HashMap<String, (Arc<AtomicBool>, Option<u64>)>,
    pending: HashMap<String, HashSet<u64>>,
    batches: HashMap<u64, HashSet<String>>,
    active_folders: HashMap<String, String>,
    next_batch: u64,
}

fn cancel_registry() -> &'static Mutex<DecalCancelRegistry> {
    static CANCEL_REGISTRY: OnceLock<Mutex<DecalCancelRegistry>> = OnceLock::new();
    CANCEL_REGISTRY.get_or_init(|| Mutex::new(DecalCancelRegistry::default()))
}

fn register_batch(registry: &mut DecalCancelRegistry, paths: &[String]) -> u64 {
    registry.next_batch += 1;
    let batch_id = registry.next_batch;
    registry
        .batches
        .insert(batch_id, paths.iter().cloned().collect());
    batch_id
}

fn begin_conversion(
    registry: &mut DecalCancelRegistry,
    json_path: &str,
    folder: &str,
    batch_id: Option<u64>,
) -> Result<Option<Arc<AtomicBool>>, String> {
    if let Some(id) = batch_id {
        let registered = registry
            .batches
            .get(&id)
            .is_some_and(|paths| paths.contains(json_path));
        if !registered {
            return Ok(None);
        }
        let cancelled = registry
            .pending
            .get_mut(json_path)
            .is_some_and(|owners| owners.remove(&id));
        let empty = registry
            .pending
            .get(json_path)
            .is_some_and(HashSet::is_empty);
        if empty {
            registry.pending.remove(json_path);
        }
        if cancelled {
            return Ok(None);
        }
    }
    if registry.active.contains_key(json_path) {
        return Err(format!(
            "decal pack: conversion already running for {json_path}"
        ));
    }
    let folder_key = decal_conversion::folder_identity_key(Path::new(folder));
    if registry.active_folders.contains_key(&folder_key) {
        return Err(format!(
            "decal pack: conversion already running in {folder}"
        ));
    }
    if let Some(id) = batch_id {
        if let Some(paths) = registry.batches.get_mut(&id) {
            paths.remove(json_path);
        }
    }
    let flag = Arc::new(AtomicBool::new(false));
    registry
        .active
        .insert(json_path.to_string(), (Arc::clone(&flag), batch_id));
    registry
        .active_folders
        .insert(folder_key, json_path.to_string());
    Ok(Some(flag))
}

fn finish_conversion(registry: &mut DecalCancelRegistry, json_path: &str, flag: &Arc<AtomicBool>) {
    let owns_active = registry
        .active
        .get(json_path)
        .is_some_and(|(active, _)| Arc::ptr_eq(active, flag));
    if owns_active {
        registry.active.remove(json_path);
        registry.active_folders.retain(|_, path| path != json_path);
    }
}

fn request_cancel(registry: &mut DecalCancelRegistry, json_path: &str, batch: Option<u64>) {
    if let Some((flag, owner)) = registry.active.get(json_path) {
        if batch.is_none() || *owner == batch {
            flag.store(true, Ordering::SeqCst);
            return;
        }
    }
    if let Some(id) = batch {
        if registry
            .batches
            .get(&id)
            .is_some_and(|paths| paths.contains(json_path))
        {
            registry
                .pending
                .entry(json_path.to_string())
                .or_default()
                .insert(id);
        }
    }
    // A late cancel for an unregistered path or a batch that already ended is
    // dropped instead of being remembered for the next import (CR-06).
}

fn finish_batch(registry: &mut DecalCancelRegistry, batch_id: u64) {
    registry.batches.remove(&batch_id);
    registry.pending.retain(|_, owners| {
        owners.remove(&batch_id);
        !owners.is_empty()
    });
}

fn clear_pending_cancels(registry: &mut DecalCancelRegistry, paths: &[String]) {
    let live: HashSet<u64> = registry.batches.keys().copied().collect();
    for path in paths {
        if let Some(owners) = registry.pending.get_mut(path) {
            owners.retain(|owner| live.contains(owner));
        }
    }
    registry.pending.retain(|_, owners| !owners.is_empty());
}

/// Progress payload of the `decal-conversion-progress` event (Phase 65 D-02).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DecalConversionProgress {
    pub json_path: String,
    pub percent: u32,
}

/// Convert a Quixel Megascans pack JSON into its lossy WebP (q80) decal set
/// (Phase 65 D-01 / D-13). `async` runs the decode/encode/write work on a
/// thread pool instead of the main thread.
#[tauri::command(async)]
pub fn convert_decal_pack(
    app: tauri::AppHandle,
    json_path: String,
    existing: Option<MceDecalSet>,
    batch_id: Option<u64>,
) -> Result<DecalConversionOutcome, String> {
    let folder = decal_conversion::pack_folder_key(&json_path)?;
    let flag = {
        let mut registry = cancel_registry()
            .lock()
            .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
        match begin_conversion(&mut registry, &json_path, &folder, batch_id) {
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

/// Register the paths of a batch about to be converted and return its unique
/// batch id so pending cancels are scoped to live batches (Phase 65 CR-06,
/// CR-08).
#[tauri::command(async)]
pub fn register_decal_conversion_batch(paths: Vec<String>) -> Result<u64, String> {
    let mut registry = cancel_registry()
        .lock()
        .map_err(|_| "decal conversion: cancel registry lock poisoned".to_string())?;
    Ok(register_batch(&mut registry, &paths))
}

/// Request cancellation of an in-flight conversion for this JSON path, or
/// record a pending cancel when the path is registered in the current batch
/// and has not started yet (Phase 65 D-02 / D-05, CR-02, CR-06).
#[tauri::command(async)]
pub fn cancel_decal_conversion(json_path: String) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        request_cancel(&mut registry, &json_path, None);
    }
    Ok(())
}

/// Request cancellation scoped to one batch: flag only the active conversion
/// owned by that batch and record a pending cancel only for its registered
/// paths (Phase 65 CR-08).
#[tauri::command(async)]
pub fn cancel_decal_conversion_in_batch(json_path: String, batch_id: u64) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        request_cancel(&mut registry, &json_path, Some(batch_id));
    }
    Ok(())
}

/// Release one batch's registration and pending cancels without touching
/// active flags or folder ownership; idempotent (Phase 65 CR-08).
#[tauri::command(async)]
pub fn finish_decal_conversion_batch(batch_id: u64) -> Result<(), String> {
    if let Ok(mut registry) = cancel_registry().lock() {
        finish_batch(&mut registry, batch_id);
    }
    Ok(())
}

/// Resolve a pack JSON path to its normalized pack folder (Phase 65 WR-13).
#[tauri::command(async)]
pub fn resolve_decal_pack_folder(json_path: String) -> Result<String, String> {
    decal_conversion::pack_folder_key(&json_path)
}

/// 67-UAT: undo a pack conversion on disk — restore the Quixel originals from
/// `original_quixel_files` back to the pack folder root and delete the seven
/// converted .webp outputs — so the same pack JSON can be imported again.
#[tauri::command(async)]
pub fn remove_decal_set(folder_path: String, output_paths: Vec<String>) -> Result<(), String> {
    decal_conversion::undo_conversion(&folder_path, &output_paths)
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
    use std::path::Path;

    fn folder_key(folder: &str) -> String {
        decal_conversion::folder_identity_key(Path::new(folder))
    }

    #[test]
    fn begin_registers_a_false_active_flag_and_finish_with_that_flag_removes_it() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a", None)
            .expect("a fresh path registers an active flag")
            .expect("no pending cancel is recorded");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/a.json"));
        let key = folder_key("/tmp/pack-a");
        assert_eq!(
            registry.active_folders.get(&key).map(String::as_str),
            Some("/tmp/a.json")
        );
        assert!(!registry.pending.contains_key("/tmp/a.json"));
        finish_conversion(&mut registry, "/tmp/a.json", &flag);
        assert!(!registry.active.contains_key("/tmp/a.json"));
        assert!(!registry.active_folders.contains_key(&key));
    }

    #[test]
    fn request_cancel_sets_an_active_flag_true_and_does_not_add_to_pending() {
        let mut registry = DecalCancelRegistry::default();
        let flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a", None)
            .unwrap()
            .unwrap();
        request_cancel(&mut registry, "/tmp/a.json", None);
        assert!(flag.load(Ordering::SeqCst));
        assert!(!registry.pending.contains_key("/tmp/a.json"));
    }

    #[test]
    fn request_cancel_for_an_unregistered_path_records_no_pending() {
        let mut registry = DecalCancelRegistry::default();
        request_cancel(&mut registry, "/tmp/queued.json", None);
        assert!(registry.pending.is_empty());
        assert!(registry.active.is_empty());
    }

    #[test]
    fn late_cancel_after_batch_finish_cannot_recreate_a_pending_cancel() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json", Some(batch));
        assert!(registry.pending.contains_key("/tmp/queued.json"));
        finish_batch(&mut registry, batch);
        assert!(!registry.pending.contains_key("/tmp/queued.json"));
        assert!(!registry.batches.contains_key(&batch));
        request_cancel(&mut registry, "/tmp/queued.json", Some(batch));
        assert!(
            !registry.pending.contains_key("/tmp/queued.json"),
            "a late cancel for a finished batch must be dropped"
        );
    }

    #[test]
    fn begin_conversion_consumes_a_batch_registered_pending_cancel_once() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json", Some(batch));
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(batch))
                .expect("a pending cancel is consumed as Ok(None)")
                .is_none(),
            "a pending cancel must be consumed once by begin_conversion"
        );
        assert!(!registry.pending.contains_key("/tmp/queued.json"));
        assert!(
            registry
                .batches
                .get(&batch)
                .is_some_and(|paths| paths.contains("/tmp/queued.json")),
            "the batch registration stays live until a conversion starts or the batch finishes"
        );
        assert!(registry.active.is_empty());
        let flag = begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(batch))
            .expect("a second begin_conversion registers a fresh active flag")
            .expect("no pending cancel remains");
        assert!(!flag.load(Ordering::SeqCst));
        assert!(registry.active.contains_key("/tmp/queued.json"));
        assert!(
            !registry
                .batches
                .get(&batch)
                .is_some_and(|paths| paths.contains("/tmp/queued.json")),
            "a successful begin removes the path from its batch registration"
        );
    }

    #[test]
    fn begin_conversion_refuses_an_already_active_path_with_a_named_error() {
        let mut registry = DecalCancelRegistry::default();
        let _flag = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a", None)
            .unwrap()
            .unwrap();
        let error = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a", None)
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
            None,
        )
        .unwrap()
        .unwrap();
        let error = begin_conversion(&mut registry, "/tmp/pack-a/b.json", "/tmp/pack-a", None)
            .expect_err("an overlapping conversion of the same pack folder is refused");
        assert_eq!(error, "decal pack: conversion already running in /tmp/pack-a");
        assert!(!registry.active.contains_key("/tmp/pack-a/b.json"));
        finish_conversion(&mut registry, "/tmp/pack-a/original_quixel_files/a.json", &flag);
        let second = begin_conversion(&mut registry, "/tmp/pack-a/b.json", "/tmp/pack-a", None)
            .expect("the folder is free once the first run finishes")
            .expect("no pending cancel is recorded");
        assert!(!second.load(Ordering::SeqCst));
    }

    #[test]
    fn begin_conversion_refuses_the_same_folder_through_a_dot_segment_spelling() {
        let mut registry = DecalCancelRegistry::default();
        let _flag = begin_conversion(
            &mut registry,
            "/tmp/pack-a/original_quixel_files/a.json",
            "/tmp/pack-a",
            None,
        )
        .unwrap()
        .unwrap();
        let error = begin_conversion(
            &mut registry,
            "/tmp/pack-a/b.json",
            "/tmp/pack-a/./sub/..",
            None,
        )
        .expect_err("a dot-segment spelling of the same folder is refused");
        assert_eq!(
            error,
            "decal pack: conversion already running in /tmp/pack-a/./sub/.."
        );
    }

    #[test]
    fn finish_conversion_only_removes_the_owning_flag_and_its_folder_entry() {
        let mut registry = DecalCancelRegistry::default();
        let owner = begin_conversion(&mut registry, "/tmp/a.json", "/tmp/pack-a", None)
            .unwrap()
            .unwrap();
        let other = Arc::new(AtomicBool::new(false));
        finish_conversion(&mut registry, "/tmp/a.json", &other);
        assert!(
            registry.active.contains_key("/tmp/a.json"),
            "a non-owning flag must not remove the active entry"
        );
        let key = folder_key("/tmp/pack-a");
        assert_eq!(
            registry.active_folders.get(&key).map(String::as_str),
            Some("/tmp/a.json")
        );
        finish_conversion(&mut registry, "/tmp/a.json", &owner);
        assert!(!registry.active.contains_key("/tmp/a.json"));
        assert!(!registry.active_folders.contains_key(&key));
    }

    #[test]
    fn register_batch_assigns_unique_increasing_ids_starting_at_one() {
        let mut registry = DecalCancelRegistry::default();
        let first = register_batch(&mut registry, &["/tmp/a.json".to_string()]);
        let second = register_batch(
            &mut registry,
            &["/tmp/b.json".to_string(), "/tmp/c.json".to_string()],
        );
        assert_eq!(first, 1, "the first batch id is 1");
        assert_eq!(second, 2, "batch ids strictly increase");
        assert_eq!(registry.batches.get(&first).map(HashSet::len), Some(1));
        assert!(
            registry
                .batches
                .get(&first)
                .is_some_and(|paths| paths.contains("/tmp/a.json"))
        );
        assert_eq!(registry.batches.get(&second).map(HashSet::len), Some(2));
        assert!(
            registry
                .batches
                .get(&second)
                .is_some_and(|paths| paths.contains("/tmp/c.json"))
        );
    }

    #[test]
    fn finishing_an_old_batch_never_removes_a_new_batch_registration_or_cancels_its_pending() {
        let mut registry = DecalCancelRegistry::default();
        let old = register_batch(&mut registry, &["/tmp/old.json".to_string()]);
        let new = register_batch(&mut registry, &["/tmp/new.json".to_string()]);
        request_cancel(&mut registry, "/tmp/new.json", Some(new));
        assert!(
            registry
                .pending
                .get("/tmp/new.json")
                .is_some_and(|owners| owners.contains(&new))
        );
        finish_batch(&mut registry, old);
        assert_eq!(
            registry
                .batches
                .get(&new)
                .map(|paths| paths.contains("/tmp/new.json")),
            Some(true),
            "finishing the old batch must not remove the new batch registration"
        );
        assert!(
            registry
                .pending
                .get("/tmp/new.json")
                .is_some_and(|owners| owners.contains(&new)),
            "finishing the old batch must not cancel the new batch pending"
        );
    }

    #[test]
    fn late_cancel_scoped_to_an_old_batch_never_cancels_a_new_batch_start() {
        let mut registry = DecalCancelRegistry::default();
        let old = register_batch(
            &mut registry,
            &["/tmp/pack-q/original_quixel_files/queued.json".to_string()],
        );
        finish_batch(&mut registry, old);
        let new = register_batch(
            &mut registry,
            &["/tmp/pack-q/original_quixel_files/queued.json".to_string()],
        );
        request_cancel(
            &mut registry,
            "/tmp/pack-q/original_quixel_files/queued.json",
            Some(old),
        );
        assert!(
            !registry.pending.contains_key("/tmp/pack-q/original_quixel_files/queued.json"),
            "a late cancel scoped to an old batch records no pending entry"
        );
        let flag = begin_conversion(
            &mut registry,
            "/tmp/pack-q/original_quixel_files/queued.json",
            "/tmp/pack-q",
            Some(new),
        )
        .expect("the new batch owns the path")
        .expect("no pending cancel is recorded");
        assert!(
            !flag.load(Ordering::SeqCst),
            "the new batch starts uncancelled after the old batch's late cancel"
        );
        request_cancel(
            &mut registry,
            "/tmp/pack-q/original_quixel_files/queued.json",
            Some(old),
        );
        assert!(
            !flag.load(Ordering::SeqCst),
            "an old batch's cancel must not flag the new batch's active conversion"
        );
        request_cancel(
            &mut registry,
            "/tmp/pack-q/original_quixel_files/queued.json",
            Some(new),
        );
        assert!(
            flag.load(Ordering::SeqCst),
            "the owning batch's cancel flags its active conversion"
        );
    }

    #[test]
    fn begin_conversion_consumes_only_a_pending_cancel_owned_by_its_batch() {
        let mut registry = DecalCancelRegistry::default();
        let owner = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        let other = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json", Some(owner));
        let flag = begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(other))
            .expect("the other batch has its own registration")
            .expect("the pending cancel belongs to the owner batch and is not consumed");
        assert!(!flag.load(Ordering::SeqCst));
        assert_eq!(
            registry.pending.get("/tmp/queued.json"),
            Some(&HashSet::from([owner])),
            "the pending entry owned by the other batch survives"
        );
        assert_eq!(
            registry
                .active
                .get("/tmp/queued.json")
                .map(|(_, batch)| *batch),
            Some(Some(other))
        );
        finish_batch(&mut registry, owner);
        assert!(
            !registry.pending.contains_key("/tmp/queued.json"),
            "finishing the owning batch clears its pending entry"
        );
    }

    #[test]
    fn cancel_for_a_queued_batch_path_active_under_another_batch_records_pending() {
        let mut registry = DecalCancelRegistry::default();
        let first = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        let second = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        let flag = begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(first))
            .unwrap()
            .unwrap();
        request_cancel(&mut registry, "/tmp/queued.json", Some(second));
        assert!(
            !flag.load(Ordering::SeqCst),
            "another batch's cancel must not flag the active conversion"
        );
        assert_eq!(
            registry.pending.get("/tmp/queued.json"),
            Some(&HashSet::from([second])),
            "the cancel falls through to a pending entry for its own batch"
        );
        finish_conversion(&mut registry, "/tmp/queued.json", &flag);
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(second))
                .expect("a pending cancel is consumed as Ok(None)")
                .is_none(),
            "the queued batch starts cancelled once the active batch finishes"
        );
        assert!(!registry.pending.contains_key("/tmp/queued.json"));
        assert!(registry.active.is_empty());
    }

    #[test]
    fn cancels_from_two_live_batches_on_a_queued_path_keep_both_pending_owners() {
        let mut registry = DecalCancelRegistry::default();
        let first = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        let second = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json", Some(first));
        request_cancel(&mut registry, "/tmp/queued.json", Some(second));
        assert_eq!(
            registry.pending.get("/tmp/queued.json"),
            Some(&HashSet::from([first, second])),
            "a second batch's cancel must not overwrite the first batch's pending owner"
        );
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(first))
                .expect("the first batch's pending cancel is consumed as Ok(None)")
                .is_none(),
            "the first batch's own pending cancel survives the second batch's cancel"
        );
        assert_eq!(
            registry.pending.get("/tmp/queued.json"),
            Some(&HashSet::from([second])),
            "consuming the first batch's owner leaves the second batch's owner"
        );
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(second))
                .expect("the second batch's pending cancel is consumed as Ok(None)")
                .is_none(),
            "the second batch is cancelled by its own pending owner"
        );
        assert!(!registry.pending.contains_key("/tmp/queued.json"));
        assert!(registry.active.is_empty());
    }

    #[test]
    fn begin_conversion_with_an_unregistered_or_finished_batch_id_returns_ok_none() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(999))
                .expect("an unregistered batch id is refused without error")
                .is_none()
        );
        finish_batch(&mut registry, batch);
        assert!(
            begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(batch))
                .expect("a finished batch id is refused without error")
                .is_none()
        );
        assert!(registry.active.is_empty());
        assert!(registry.active_folders.is_empty());
    }

    #[test]
    fn finish_batch_is_idempotent_and_only_removes_its_own_registration_and_pending() {
        let mut registry = DecalCancelRegistry::default();
        let first = register_batch(&mut registry, &["/tmp/a.json".to_string()]);
        let second = register_batch(
            &mut registry,
            &["/tmp/b.json".to_string(), "/tmp/shared.json".to_string()],
        );
        request_cancel(&mut registry, "/tmp/a.json", Some(first));
        request_cancel(&mut registry, "/tmp/b.json", Some(second));
        finish_batch(&mut registry, first);
        finish_batch(&mut registry, first);
        assert!(!registry.batches.contains_key(&first));
        assert!(!registry.pending.contains_key("/tmp/a.json"));
        assert_eq!(
            registry.batches.get(&second).map(HashSet::len),
            Some(2),
            "another batch's registration survives"
        );
        assert_eq!(
            registry.pending.get("/tmp/b.json"),
            Some(&HashSet::from([second]))
        );
    }

    #[test]
    fn finish_batch_never_touches_active_flags_or_folder_ownership() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(&mut registry, &["/tmp/active.json".to_string()]);
        let flag = begin_conversion(&mut registry, "/tmp/active.json", "/tmp/pack-active", Some(batch))
            .unwrap()
            .unwrap();
        finish_batch(&mut registry, batch);
        assert!(registry.active.contains_key("/tmp/active.json"));
        let key = folder_key("/tmp/pack-active");
        assert_eq!(
            registry.active_folders.get(&key).map(String::as_str),
            Some("/tmp/active.json")
        );
        assert!(!flag.load(Ordering::SeqCst));
        finish_conversion(&mut registry, "/tmp/active.json", &flag);
        assert!(!registry.active.contains_key("/tmp/active.json"));
        assert!(!registry.active_folders.contains_key(&key));
    }

    #[test]
    fn legacy_request_cancel_without_a_batch_flags_only_active_and_never_records_pending() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(&mut registry, &["/tmp/queued.json".to_string()]);
        request_cancel(&mut registry, "/tmp/queued.json", None);
        assert!(
            !registry.pending.contains_key("/tmp/queued.json"),
            "the legacy cancel never records a pending cancel"
        );
        assert!(!registry.active.contains_key("/tmp/queued.json"));
        let flag = begin_conversion(&mut registry, "/tmp/queued.json", "/tmp/pack-q", Some(batch))
            .unwrap()
            .unwrap();
        assert!(!flag.load(Ordering::SeqCst));
        request_cancel(&mut registry, "/tmp/queued.json", None);
        assert!(flag.load(Ordering::SeqCst), "the legacy cancel flags an active conversion");
        assert!(!registry.pending.contains_key("/tmp/queued.json"));
    }

    #[test]
    fn clear_pending_cancels_removes_only_orphan_pending_and_never_touches_active_flags_or_folders() {
        let mut registry = DecalCancelRegistry::default();
        let active_flag =
            begin_conversion(&mut registry, "/tmp/active.json", "/tmp/pack-active", None)
                .unwrap()
                .unwrap();
        let orphan_batch = register_batch(&mut registry, &["/tmp/pending-a.json".to_string()]);
        request_cancel(&mut registry, "/tmp/pending-a.json", Some(orphan_batch));
        let live_batch = register_batch(
            &mut registry,
            &[
                "/tmp/pending-a.json".to_string(),
                "/tmp/pending-b.json".to_string(),
            ],
        );
        request_cancel(&mut registry, "/tmp/pending-b.json", Some(live_batch));
        // Simulate a batch whose registration vanished while its pending survived.
        registry.batches.remove(&orphan_batch);
        clear_pending_cancels(
            &mut registry,
            &[
                "/tmp/pending-a.json".to_string(),
                "/tmp/pending-b.json".to_string(),
            ],
        );
        assert!(
            !registry.pending.contains_key("/tmp/pending-a.json"),
            "the orphan pending entry is removed"
        );
        assert!(
            registry.pending.contains_key("/tmp/pending-b.json"),
            "a pending entry owned by a live batch is kept"
        );
        assert!(
            registry.batches.contains_key(&live_batch),
            "a live batch registration is never removed"
        );
        assert!(
            registry
                .batches
                .get(&live_batch)
                .is_some_and(|paths| paths.contains("/tmp/pending-b.json"))
        );
        assert!(registry.active.contains_key("/tmp/active.json"));
        let key = folder_key("/tmp/pack-active");
        assert_eq!(
            registry.active_folders.get(&key).map(String::as_str),
            Some("/tmp/active.json")
        );
        assert!(!active_flag.load(Ordering::SeqCst));
    }

    #[test]
    fn clear_pending_cancels_leaves_a_live_batch_registration_able_to_take_a_pending_cancel() {
        let mut registry = DecalCancelRegistry::default();
        let batch = register_batch(
            &mut registry,
            &[
                "/tmp/pending-a.json".to_string(),
                "/tmp/pending-b.json".to_string(),
            ],
        );
        clear_pending_cancels(&mut registry, &["/tmp/pending-a.json".to_string()]);
        request_cancel(&mut registry, "/tmp/pending-b.json", Some(batch));
        assert!(registry.pending.contains_key("/tmp/pending-b.json"));
        assert!(!registry.pending.contains_key("/tmp/pending-a.json"));
        assert!(
            registry
                .batches
                .get(&batch)
                .is_some_and(|paths| paths.contains("/tmp/pending-a.json")),
            "the legacy clear must not drop the live batch registration"
        );
    }

    #[test]
    fn cancelled_error_constant_equals_the_shared_literal() {
        assert_eq!(decal_conversion::CANCELLED_ERROR, "decal conversion cancelled");
    }
}
